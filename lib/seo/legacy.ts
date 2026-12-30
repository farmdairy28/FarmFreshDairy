import type { Category, Product } from '@/lib/types';
import { categoryHref } from '@/lib/marketplace';

/**
 * Old URLs that Google indexed before the live catalogue replaced the demo one
 * (Search Console showed /categories/butter-ghee, /cream and /yogurt). Instead of a
 * 404, each one is sent permanently to the closest page that exists today, so
 * visitors and search engines land on a real page and the old link's value is kept.
 *
 * Only these listed slugs are redirected: any other unknown URL is still a real 404.
 * A slug that becomes a live category or product again is served normally,
 * because the redirect only runs when nothing matches.
 */
const LEGACY_CATEGORY_SLUGS: Record<string, string[]> = {
  'butter-ghee': ['ghee', 'butter'],
  yogurt: ['yogurt', 'dahi'],
  cream: ['cream', 'malai'],
  'cheese-paneer': ['paneer', 'cheese'],
};

const LEGACY_PRODUCT_SLUGS: Record<string, string[]> = {
  'pure-farm-fresh-whole-milk': ['milk'],
  'organic-low-fat-milk': ['milk'],
  'artisan-thick-farm-dahi': ['dahi', 'yogurt'],
  'grass-fed-pure-desi-ghee': ['ghee'],
  'hand-churned-salted-farm-butter': ['butter'],
  'fresh-farmhouse-paneer-block': ['paneer', 'cheese'],
  'thick-malai-cream': ['cream', 'malai'],
};

function text(...parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(' ').toLowerCase();
}

function matches(haystack: string, keywords: string[]): boolean {
  return keywords.some((k) => haystack.includes(k));
}

function categoryFor(keywords: string[], categories: Category[]): Category | undefined {
  return categories.find((c) => matches(text(c.slug, c.name), keywords));
}

/** Where an old category URL should go now, or null when it is not a known old URL. */
export function legacyCategoryTarget(slug: string, categories: Category[]): string | null {
  const keywords = LEGACY_CATEGORY_SLUGS[decodeURIComponent(slug).toLowerCase()];
  if (!keywords) return null;
  const category = categoryFor(keywords, categories);
  return category ? categoryHref(category) : '/products';
}

/** Where an old product URL should go now, or null when it is not a known old URL. */
export function legacyProductTarget(slug: string, products: Product[], categories: Category[]): string | null {
  const keywords = LEGACY_PRODUCT_SLUGS[decodeURIComponent(slug).toLowerCase()];
  if (!keywords) return null;
  const product = products.find((p) => matches(text(p.slug, p.name), keywords));
  if (product) return `/products/${product.slug}`;
  const category = categoryFor(keywords, categories);
  return category ? categoryHref(category) : '/products';
}
