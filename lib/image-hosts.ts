/**
 * Image hosts the shop's optimised images (next/image) can load. Keep in sync with
 * images.remotePatterns in next.config.js. Shared by the admin form (instant feedback)
 * and saveProductAction (enforced), so a pasted link that the shop cannot show is
 * caught before it is saved.
 */
export function isAllowedImageUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url.trim());
    if (protocol !== 'https:') return false;
    return hostname === 'images.unsplash.com' || hostname.endsWith('.supabase.co') || hostname.endsWith('.supabase.in');
  } catch {
    return false;
  }
}
