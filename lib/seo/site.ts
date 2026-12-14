import { SOCIAL_LINKS } from '@/lib/constants';

/**
 * Single source of truth for site-wide SEO values.
 *
 * Business facts below are only the ones already published on the site
 * (footer, contact page, constants). Do not add hours, postcodes, ratings or
 * other details here unless they are verified and also shown to visitors.
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.farmfreshdairyproducts.com').replace(/\/$/, '');

/** Full business name (structured data, NAP). */
export const BRAND = 'Farm Fresh Dairy Products';

/** Short brand appended to page titles by the root layout's template ("%s | Farm Fresh Dairy"). */
export const TITLE_BRAND = 'Farm Fresh Dairy';

const MAX_TITLE = 65;

/**
 * Picks the most descriptive title candidate that still fits in search results
 * once the brand suffix is added. Falls back to the shortest candidate without the brand.
 */
export function fitTitle(...candidates: string[]): { absolute: string } {
  for (const c of candidates) {
    const withBrand = `${c} | ${TITLE_BRAND}`;
    if (withBrand.length <= MAX_TITLE) return { absolute: withBrand };
  }
  const shortest = candidates.reduce((a, b) => (b.length < a.length ? b : a));
  return { absolute: shortest.length <= MAX_TITLE ? shortest : clampText(shortest, MAX_TITLE) };
}

/** Default social share image (real dimensions of public/images/farm-cow.jpg). */
export const DEFAULT_OG_IMAGE = {
  url: '/images/farm-cow.jpg',
  width: 1024,
  height: 768,
  alt: 'Farm Fresh Dairy Products – fresh farm products delivered in Islamabad & Rawalpindi',
};

/** Primary target markets. */
export const TARGET_CITIES = ['Islamabad', 'Rawalpindi'] as const;

export const BUSINESS = {
  name: BRAND,
  alternateNames: ['Farm Fresh Dairy', 'Farm Fresh Dairy Products Islamabad'],
  telephoneE164: '+92' + SOCIAL_LINKS.phoneRaw.replace(/^0/, ''),
  phoneDisplay: SOCIAL_LINKS.phoneDisplay,
  email: SOCIAL_LINKS.email,
  // Matches the address shown on /contact and in the footer.
  streetAddress: 'Park Road, Chak Shahzad / Shahzad Town',
  locality: 'Islamabad',
  region: 'Islamabad Capital Territory',
  country: 'PK',
  plusCode: SOCIAL_LINKS.plusCode,
  geo: { latitude: 33.66913, longitude: 73.13563 },
  googleMapsUrl: SOCIAL_LINKS.googleMaps,
  sameAs: [SOCIAL_LINKS.facebook, SOCIAL_LINKS.instagram],
  /** Free doorstep delivery zones (see isFreeDeliveryArea in lib/constants). */
  freeDeliveryZones: ['Shahzad Town', 'Sector I-8', 'Sector I-9'],
  /** Delivery slots as published in the site FAQ. */
  deliverySlots: { morning: '6:00 AM – 9:00 AM', evening: '4:30 PM – 7:30 PM' },
  paymentAccepted: 'Cash on Delivery',
} as const;

/** Paths that must never be crawled or indexed (also enforced by middleware/auth). */
export const PRIVATE_PATHS = ['/admin', '/api/', '/cart', '/checkout'];

export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path === '/' ? '' : path}`;
}

/** Trims text to a search-snippet friendly length without cutting words. */
export function clampText(text: string, max = 158): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Natural-language list: "A, B and C". */
export function humanList(items: string[], max = items.length): string {
  const list = items.slice(0, max);
  const more = items.length > max;
  if (list.length === 0) return '';
  if (list.length === 1) return more ? `${list[0]} and more` : list[0];
  if (more) return `${list.join(', ')} and more`;
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}

/**
 * Serialises JSON-LD safely for a <script> tag. Escapes "<" so values that come
 * from the database (product descriptions, names) can never close the script.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
