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

const MAX_IMAGES = 12;
const MAX_BYTES = 600_000;
const MAX_TOTAL_BYTES = 3_000_000;
const FETCH_TIMEOUT_MS = 4000;
/** Hard cap on the whole step: past this the email goes out with normal image links. */
const TOTAL_BUDGET_MS = 6000;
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

/**
 * URLs to try for an image, smallest first. Thumbnails are shown at 56-64px, so hosts that resize
 * on request are asked for a 160px version (a 300 KB product photo becomes ~10 KB); the original
 * URL is the fallback.
 */
function candidateUrls(raw: string): string[] {
  try {
    const url = new URL(raw);
    if (url.hostname === 'images.unsplash.com') {
      url.searchParams.set('w', '160');
      url.searchParams.set('h', '160');
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('fm', 'jpg');
      url.searchParams.set('q', '75');
      return [url.toString(), raw];
    }
    if (/\.supabase\.(co|in)$/.test(url.hostname) && url.pathname.includes('/storage/v1/object/public/')) {
      const thumb = new URL(url.toString());
      thumb.pathname = url.pathname.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
      thumb.search = '?width=160&height=160&resize=cover&quality=70';
      return [thumb.toString(), raw];
    }
    return [raw];
  } catch {
    return [raw];
  }
}

async function downloadFirst(urls: string[]): Promise<{ content: Buffer; contentType: string } | null> {
  for (const url of urls) {
    const file = await download(url);
    if (file) return file;
  }
  return null;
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

  const timedOut = new Promise<null>((resolve) => setTimeout(() => resolve(null), TOTAL_BUDGET_MS));
  const results = await Promise.race([
    Promise.all(sources.map((src) => downloadFirst(candidateUrls(unescapeAttr(src))))),
    timedOut,
  ]);
  if (!results) {
    console.warn('[Email images] Image download took too long; sending with normal image links.');
    return { html, attachments: [] };
  }

  let out = html;
  let totalBytes = 0;
  const attachments: InlineAttachment[] = [];
  results.forEach((file, i) => {
    if (!file || totalBytes + file.content.length > MAX_TOTAL_BYTES) return;
    totalBytes += file.content.length;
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
