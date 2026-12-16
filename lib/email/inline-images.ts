if (typeof window !== 'undefined') {
  throw new Error('This module can only be used on the server side.');
}

/**
 * Many inboxes (Gmail for new senders, Outlook, YOPmail, corporate mail) block remote images
 * until the reader clicks "show images", which hid the logo and product photos. Images sent as
 * inline attachments (cid:) are part of the message itself and show straight away.
 *
 * This downloads every https image the HTML references, attaches it inline and rewrites the
 * <img src> to the cid: reference. Any image that cannot be fetched keeps its normal URL.
 */

export interface InlineAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
  contentId: string;
}

const MAX_IMAGES = 8;
const MAX_BYTES = 1_500_000;
const FETCH_TIMEOUT_MS = 5000;
const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

function unescapeAttr(value: string): string {
  return value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

/** Smaller download for hosts that resize on request (thumbnails are shown at 56-64px). */
function thumbnailUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.hostname === 'images.unsplash.com') {
      url.searchParams.set('w', '160');
      url.searchParams.set('h', '160');
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('fm', 'jpg');
      url.searchParams.set('q', '75');
    }
    return url.toString();
  } catch {
    return raw;
  }
}

async function download(url: string): Promise<{ content: Buffer; contentType: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!EXT[contentType]) return null;
    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > MAX_BYTES) return null;
    const content = Buffer.from(await res.arrayBuffer());
    if (!content.length || content.length > MAX_BYTES) return null;
    return { content, contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function inlineRemoteImages(html: string): Promise<{ html: string; attachments: InlineAttachment[] }> {
  const sources = Array.from(new Set(Array.from(html.matchAll(/<img\b[^>]*?\ssrc="(https:\/\/[^"]+)"/gi), (m) => m[1]))).slice(0, MAX_IMAGES);
  if (!sources.length) return { html, attachments: [] };

  const results = await Promise.all(sources.map((src) => download(thumbnailUrl(unescapeAttr(src)))));

  let out = html;
  const attachments: InlineAttachment[] = [];
  results.forEach((file, i) => {
    if (!file) return;
    const contentId = `img${i + 1}.farmfresh`;
    attachments.push({
      filename: `image-${i + 1}.${EXT[file.contentType]}`,
      content: file.content,
      contentType: file.contentType,
      contentId,
    });
    out = out.split(`src="${sources[i]}"`).join(`src="cid:${contentId}"`);
  });
  return { html: out, attachments };
}
