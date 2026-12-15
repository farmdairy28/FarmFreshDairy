import React, { Suspense } from 'react';
import { getProducts } from '@/lib/supabase/api';
import { getCategoriesCached } from '@/lib/supabase/cached';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductFilterControls } from '@/components/products/ProductFilterControls';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';

import { Metadata } from 'next';
import Link from 'next/link';
import { absoluteUrl, clampText, DEFAULT_OG_IMAGE, humanList } from '@/lib/seo/site';
import { categoryHref, findCategoryBySlug } from '@/lib/marketplace';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { SplitWords } from '@/components/motion/SplitWords';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type ProductsSearchParams = { category?: string; search?: string; sort?: string };

const LISTING_TITLE = 'Shop Farm Products – Islamabad & Rawalpindi';

/**
 * Filter/sort/search URLs are kept out of the index as duplicates:
 * - ?category=x  → canonical points to the category landing page
 * - ?sort=…      → canonical points to /products
 * - ?search=…    → noindex, follow (internal search results)
 */
export async function generateMetadata({ searchParams }: { searchParams: ProductsSearchParams }): Promise<Metadata> {
  const categories = await getCategoriesCached();
  const names = categories.map((c) => c.name.toLowerCase());
  const description = clampText(
    `Browse and order ${names.length > 0 ? humanList(names, 5) : 'fresh farm products'} online. Home delivery across Islamabad & Rawalpindi, free in Shahzad Town, I-8 & I-9. Cash on delivery.`
  );

  const activeCategory =
    searchParams.category && searchParams.category !== 'all' ? findCategoryBySlug(categories, searchParams.category) : undefined;
  const canonical = absoluteUrl(activeCategory ? categoryHref(activeCategory) : '/products');
  const isSearch = Boolean(searchParams.search?.trim());

  return {
    title: activeCategory ? `${activeCategory.name} – Shop Online` : LISTING_TITLE,
    description,
    alternates: { canonical },
    robots: isSearch ? { index: false, follow: true } : undefined,
    openGraph: {
      title: LISTING_TITLE,
      description,
      url: absoluteUrl('/products'),
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title: LISTING_TITLE, description, images: [DEFAULT_OG_IMAGE.url] },
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: ProductsSearchParams;
}) {
  const categoryParam = searchParams.category || 'all';
  const searchQuery = searchParams.search || '';
  const sortParam = searchParams.sort || 'default';

  const categories = await getCategoriesCached();
  let products = await getProducts({
    categorySlug: categoryParam,
    search: searchQuery,
  });

  if (sortParam === 'price-low') {
    products = [...products].sort((a, b) => a.price - b.price);
  } else if (sortParam === 'price-high') {
    products = [...products].sort((a, b) => b.price - a.price);
  }

  const isUnfiltered = categoryParam === 'all' && !searchQuery && sortParam === 'default';
  const listSchema = isUnfiltered
    ? {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        url: absoluteUrl('/products'),
        name: LISTING_TITLE,
        isPartOf: { '@id': absoluteUrl('/#website') },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: absoluteUrl(`/products/${p.slug}`),
            name: p.name,
          })),
        },
      }
    : null;

  return (
    <div className="skin skin-page pt-36 pb-24 min-h-screen">
      {listSchema && <JsonLdScript data={listSchema} />}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          className="mb-8"
          items={[
            { name: 'Home', href: '/' },
            { name: 'Products', href: '/products' },
          ]}
        />

        {/* Header */}
        <div className="max-w-3xl mb-12 space-y-3">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-600 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            Home delivery · Islamabad &amp; Rawalpindi
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            <SplitWords text="Fresh Farm Products" />
          </h1>
          <p className="hero-rise text-earth-600 text-base sm:text-lg" style={{ '--hero-delay': '120ms' } as React.CSSProperties}>
            Every product on the farm in one place, delivered to your home across Islamabad and Rawalpindi in morning or evening slots. Free delivery in Shahzad Town, I-8 &amp; I-9; cash on delivery.
          </p>
          {categories.length > 0 && (
            <nav aria-label="Product categories" className="hero-rise pt-2" style={{ '--hero-delay': '220ms' } as React.CSSProperties}>
              <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link href={categoryHref(cat)} className="font-semibold text-farm-800 underline underline-offset-4 decoration-farm-300 hover:decoration-farm-800">
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        {/* Search & Filters Controls with Suspense */}
        <Suspense fallback={<div className="h-32 bg-cream-200/40 rounded-3xl animate-pulse mb-10"></div>}>
          <ProductFilterControls categories={categories} />
        </Suspense>

        {/* Product Cards Grid */}
        {products.length === 0 ? (
          <div data-reveal="zoom" className="text-center py-24 bg-cream-200/40 rounded-3xl border border-earth-200 space-y-3">
            <h2 className="font-serif text-2xl font-bold text-earth-800">
              No products found
            </h2>
            <p className="text-earth-600 text-sm max-w-sm mx-auto">
              Our fresh collection is being prepared or try adjusting your search filters.
            </p>
            <a
              href="/products"
              className="sheen inline-block mt-4 px-6 py-2.5 rounded-full bg-farm-700 hover:bg-farm-800 text-cream-100 text-xs font-semibold uppercase transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
            >
              Clear Filters
            </a>
          </div>
        ) : (
          <>
          <h2 className="sr-only">
            {searchQuery ? `Search results for “${searchQuery}”` : 'All farm products'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((product, idx) => (
              <div key={product.id} data-reveal style={{ '--reveal-i': idx % 3 } as React.CSSProperties}>
                <ProductCard product={product} priority={idx === 0} />
              </div>
            ))}
          </div>
          </>
        )}

      </div>
    </div>
  );
}
