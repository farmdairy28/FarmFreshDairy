import { Category, Product } from '@/lib/types';

/**
 * Marketplace presentation helpers for the homepage.
 *
 * Everything here derives from the categories and products already loaded from the
 * database (or the server store fallback). Nothing in this file creates categories or
 * products; it only decides how existing records are grouped, ordered and illustrated.
 */

const unsplash = (id: string, width = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

/** Generic farm visual used when a category has no image and no product photos yet. */
export const FARM_FALLBACK_IMAGE = unsplash('1500076656116-558758c991c1');

/** Hero visual: fresh milk in glass bottles (dairy is the core range). */
export const MARKETPLACE_HERO_IMAGE = unsplash('1634141510639-d691d86f47be', 1400);

/** Farmers harvesting in the field, used in the "Why Choose Us" section. */
export const TRUSTED_FARMERS_IMAGE = unsplash('1605000797499-95a51c5269ae', 1200);

/**
 * Keyword → illustrative image. Only used when a category has neither its own
 * `image_url` nor any product photo, so a newly created category still gets a
 * relevant visual instead of a dairy photo. Order matters: first match wins.
 */
const CATEGORY_IMAGE_KEYWORDS: Array<{ pattern: RegExp; image: string }> = [
  { pattern: /honey|natural|jagger|gur|syrup/i, image: unsplash('1558642452-9d2a7deb7f62') },
  { pattern: /egg/i, image: unsplash('1582722872445-44dc5f7e3c8f') },
  { pattern: /poultry|chicken|broiler|turkey|duck/i, image: unsplash('1604503468506-a8da13d82791') },
  { pattern: /meat|mutton|beef|lamb|goat/i, image: unsplash('1607623814075-e51df1bdc82f') },
  { pattern: /fruit|mango|apple|citrus|berr|banana|orange/i, image: unsplash('1610832958506-aa56368176cf') },
  { pattern: /vegetable|veggie|greens|sabzi|herb|leaf/i, image: unsplash('1464226184884-fa280b87c399') },
  { pattern: /seed|sapling|plant|nursery/i, image: unsplash('1523348837708-15d4a09cfac2') },
  { pattern: /grain|wheat|rice|flour|atta|cereal|pulse|lentil|daal|dal/i, image: unsplash('1574323347407-f5e1ad6d020b') },
  { pattern: /feed|fodder|livestock|cattle|animal/i, image: unsplash('1500595046743-cd271d694d30') },
  { pattern: /organic/i, image: unsplash('1540420773420-3366772f4999') },
  { pattern: /ghee|butter/i, image: unsplash('1589985270826-4b7bb135bc9d') },
  { pattern: /yogurt|yoghurt|dahi|curd/i, image: unsplash('1488477181946-6428a0291777') },
  { pattern: /cheese|paneer/i, image: unsplash('1559561853-08451507cbe7') },
  { pattern: /milk|dairy|cream|malai/i, image: unsplash('1550583724-b2692b85b150') },
];

function normalizeSlug(slug?: string | null): string {
  return (slug || '').toLowerCase().replace(/^\/+|\/+$/g, '').trim();
}

/** True when the product belongs to the category (by id or slug, matching getProducts()). */
export function productInCategory(product: Product, category: Category): boolean {
  if (product.category_id && product.category_id === category.id) return true;
  if (product.category?.id && product.category.id === category.id) return true;
  const productSlug = normalizeSlug(product.category?.slug);
  return productSlug !== '' && productSlug === normalizeSlug(category.slug);
}

/** Indexable category landing page (app/categories/[slug]). */
export function categoryHref(category: Category): string {
  return `/categories/${encodeURIComponent(normalizeSlug(category.slug) || category.id)}`;
}

/** Finds an active category by slug (or id), using the same normalisation as getProducts(). */
export function findCategoryBySlug(categories: Category[], slug: string): Category | undefined {
  const target = normalizeSlug(decodeURIComponent(slug));
  return categories.find((c) => normalizeSlug(c.slug) === target || c.id === target);
}

/**
 * Photo id that normalizeProductRecord() (lib/supabase/api.ts) assigns to products
 * uploaded without an image. It is a milk photo, so it must not represent a category.
 */
const PRODUCT_PLACEHOLDER_PHOTO_ID = '1550583724-b2692b85b150';

/**
 * Category image priority: the category's own image (admin/DB) → the first real
 * product photo in that category → a keyword-matched farm visual → a generic farm visual.
 */
export function resolveCategoryImage(category: Category, categoryProducts: Product[]): string {
  if (category.image_url) return category.image_url;

  const productImage = categoryProducts
    .map((p) => p.primary_image)
    .find((img): img is string => Boolean(img) && !img!.includes(PRODUCT_PLACEHOLDER_PHOTO_ID));
  if (productImage) return productImage;

  const haystack = `${category.name} ${category.slug}`;
  const match = CATEGORY_IMAGE_KEYWORDS.find(({ pattern }) => pattern.test(haystack));
  return match?.image || FARM_FALLBACK_IMAGE;
}

export interface CategoryGroup {
  category: Category;
  /** Every active product in the category (used for counts and images). */
  products: Product[];
  image: string;
  href: string;
}

/**
 * Groups products under their categories, preserving the category sort order
 * from the database and the product order returned by getProducts().
 */
export function groupProductsByCategory(products: Product[], categories: Category[]): CategoryGroup[] {
  return categories.map((category) => {
    const categoryProducts = products.filter((p) => productInCategory(p, category));
    return {
      category,
      products: categoryProducts,
      image: resolveCategoryImage(category, categoryProducts),
      href: categoryHref(category),
    };
  });
}

/** Respects the admin "Show on homepage" toggle (defaults to visible). */
export function isHomepageEligible(product: Product): boolean {
  return product.show_on_homepage !== false && product.is_active !== false;
}

/**
 * Interleaves products category by category (round-robin) so a single large
 * category — e.g. dairy — cannot crowd out every other category.
 */
export function interleaveByCategory(products: Product[], categories: Category[], limit: number): Product[] {
  const buckets: Product[][] = categories.map((c) => products.filter((p) => productInCategory(p, c)));
  const assigned = new Set(buckets.flat().map((p) => p.id));
  const uncategorized = products.filter((p) => !assigned.has(p.id));
  if (uncategorized.length > 0) buckets.push(uncategorized);

  const result: Product[] = [];
  const seen = new Set<string>();
  let round = 0;
  while (result.length < limit) {
    let addedThisRound = false;
    for (const bucket of buckets) {
      const candidate = bucket[round];
      if (candidate && !seen.has(candidate.id)) {
        result.push(candidate);
        seen.add(candidate.id);
        addedThisRound = true;
        if (result.length >= limit) break;
      }
    }
    if (!addedThisRound) break;
    round += 1;
  }
  return result;
}

/**
 * Featured products: admin-starred products first (is_featured), topped up with
 * other homepage-eligible products, spread evenly across categories.
 */
export function selectFeaturedProducts(products: Product[], categories: Category[], limit = 8): Product[] {
  const eligible = products.filter(isHomepageEligible);
  const starred = interleaveByCategory(eligible.filter((p) => p.is_featured), categories, limit);
  if (starred.length >= limit) return starred;

  const starredIds = new Set(starred.map((p) => p.id));
  const topUp = interleaveByCategory(
    eligible.filter((p) => !starredIds.has(p.id)),
    categories,
    limit - starred.length
  );
  return [...starred, ...topUp];
}

/**
 * Ranks products by units sold. Products without sales are excluded, so the list is
 * empty when there is no order history (the caller decides the fallback).
 */
export function rankBestSellers(products: Product[], unitsSold: Record<string, number>, limit = 8): Product[] {
  return products
    .filter((p) => isHomepageEligible(p) && (unitsSold[p.id] || 0) > 0)
    .sort((a, b) => (unitsSold[b.id] || 0) - (unitsSold[a.id] || 0))
    .slice(0, limit);
}
