import React from 'react';
import { cache } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Clock, MapPin, Wallet } from 'lucide-react';
import { getAllProductsCached, getCategoriesCached } from '@/lib/supabase/cached';
import { categoryHref, findCategoryBySlug, productInCategory, resolveCategoryImage } from '@/lib/marketplace';
import { BUSINESS, absoluteUrl, clampText, fitTitle } from '@/lib/seo/site';
import { CITY_SLUGS, CITY_LOCATIONS, cityHref } from '@/lib/seo/locations';
import { ProductCard } from '@/components/products/ProductCard';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { SplitWords } from '@/components/motion/SplitWords';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const loadCategoryPage = cache(async (slug: string) => {
  const [categories, products] = await Promise.all([getCategoriesCached(), getAllProductsCached()]);
  const category = findCategoryBySlug(categories, slug);
  if (!category) return null;
  const categoryProducts = products.filter((p) => productInCategory(p, category));
  return {
    category,
    categoryProducts,
    otherCategories: categories.filter((c) => c.id !== category.id),
    image: resolveCategoryImage(category, categoryProducts),
  };
});

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const data = await loadCategoryPage(params.slug);
  if (!data) notFound(); // normally already handled by layout.tsx (real 404 status)

  const { category, categoryProducts, image } = data;
  const url = absoluteUrl(categoryHref(category));
  const title = fitTitle(
    `${category.name} in Islamabad & Rawalpindi`,
    `${category.name} in Islamabad`,
    category.name
  );
  const description = clampText(
    `Buy ${category.name.toLowerCase()} online with home delivery in Islamabad & Rawalpindi.${
      category.description ? ` ${category.description}` : ''
    } Free delivery in Shahzad Town, I-8 & I-9. Cash on delivery.`
  );
  const ogImage = absoluteUrl(image);

  return {
    title,
    description,
    alternates: { canonical: url },
    // An empty category is a thin page: keep it out of the index until it has products.
    robots: categoryProducts.length > 0 ? undefined : { index: false, follow: true },
    openGraph: { title: title.absolute, description, url, type: 'website', images: [{ url: ogImage, alt: category.name }] },
    twitter: { card: 'summary_large_image', title: title.absolute, description, images: [ogImage] },
  };
}

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const data = await loadCategoryPage(params.slug);
  if (!data) notFound();
  const { category, categoryProducts, otherCategories } = data;
  const url = absoluteUrl(categoryHref(category));
  const count = categoryProducts.length;

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#webpage`,
    url,
    name: `${category.name} in Islamabad & Rawalpindi`,
    description: category.description || undefined,
    isPartOf: { '@id': absoluteUrl('/#website') },
    about: { '@id': absoluteUrl('/#organization') },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: count,
      itemListElement: categoryProducts.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: absoluteUrl(`/products/${p.slug}`),
        name: p.name,
      })),
    },
  };

  return (
    <div className="skin skin-page pt-36 pb-24 min-h-screen">
      <JsonLdScript data={collectionSchema} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          className="mb-8"
          items={[
            { name: 'Home', href: '/' },
            { name: 'Products', href: '/products' },
            { name: category.name, href: categoryHref(category) },
          ]}
        />

        <header className="max-w-3xl mb-12 space-y-4">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            {count > 0 ? `${count} ${count === 1 ? 'product' : 'products'}` : 'Coming soon'} · Home delivery
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            <SplitWords text={`${category.name} in Islamabad & Rawalpindi`} />
          </h1>
          {category.description && <p style={{ '--hero-delay': '120ms' } as React.CSSProperties} className="hero-rise text-earth-700 text-base sm:text-lg leading-relaxed">{category.description}</p>}
          <p className="hero-rise text-earth-600 text-sm sm:text-base leading-relaxed" style={{ '--hero-delay': '200ms' } as React.CSSProperties}>
            Order {category.name.toLowerCase()} online from {BUSINESS.name} for delivery to your door anywhere in Islamabad and
            Rawalpindi. Delivery is free in {BUSINESS.freeDeliveryZones.join(', ')}, and you pay cash on delivery.
          </p>
        </header>

        {count === 0 ? (
          <div data-reveal="zoom" className="text-center py-20 rounded-3xl surface-meadow border border-earth-200 space-y-3 mb-16">
            <h2 className="font-serif text-2xl font-bold text-earth-800">New stock is on its way</h2>
            <p className="text-earth-600 text-sm max-w-md mx-auto">
              There are no {category.name.toLowerCase()} products available right now. Browse the rest of the marketplace in the meantime.
            </p>
            <Link href="/products" className="sheen group inline-flex items-center gap-2 mt-3 px-6 py-2.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
              Browse all products <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <section aria-labelledby="category-products" className="mb-16">
            <h2 id="category-products" className="sr-only">
              {category.name} products
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {categoryProducts.map((product, idx) => (
                <li key={product.id} data-reveal style={{ '--reveal-i': idx % 3 } as React.CSSProperties}>
                  <ProductCard product={product} priority={idx === 0} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Delivery facts for this category, linking to the city pages */}
        <section data-reveal="blur" aria-labelledby="category-delivery" className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 sm:p-8 rounded-3xl surface-meadow border border-earth-200 shadow-soft mb-16">
          <div className="lg:col-span-3">
            <h2 id="category-delivery" className="font-serif text-2xl font-bold text-earth-900">
              {category.name} delivery in Islamabad &amp; Rawalpindi
            </h2>
          </div>
          <div className="group flex gap-3">
            <MapPin className="w-5 h-5 text-farm-700 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" aria-hidden="true" />
            <p className="text-sm text-earth-700 leading-relaxed">
              Free doorstep delivery in {BUSINESS.freeDeliveryZones.join(', ')}. Other areas are delivered by rider (charges as per rider).
            </p>
          </div>
          <div className="group flex gap-3">
            <Clock className="w-5 h-5 text-farm-700 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" aria-hidden="true" />
            <p className="text-sm text-earth-700 leading-relaxed">
              Choose a morning ({BUSINESS.deliverySlots.morning}) or evening ({BUSINESS.deliverySlots.evening}) slot at checkout.
            </p>
          </div>
          <div className="group flex gap-3">
            <Wallet className="w-5 h-5 text-farm-700 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" aria-hidden="true" />
            <p className="text-sm text-earth-700 leading-relaxed">
              Cash on delivery. Prefer to chat? Order on WhatsApp at {BUSINESS.phoneDisplay}.
            </p>
          </div>
          <div className="lg:col-span-3 flex flex-wrap gap-3 pt-2">
            {CITY_SLUGS.map((slug) => (
              <Link
                key={slug}
                href={cityHref(slug)}
                className="group/city inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-farm-300 text-farm-800 hover:bg-farm-800 hover:text-white hover:-translate-y-0.5 text-xs font-bold transition-all duration-300"
              >
                Farm products in {CITY_LOCATIONS[slug].name}
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/city:translate-x-1" aria-hidden="true" />
              </Link>
            ))}
            <Link href="/delivery" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-earth-300 text-earth-800 hover:bg-cream-200 text-xs font-bold transition-colors">
              All delivery areas
            </Link>
          </div>
        </section>

        {otherCategories.length > 0 && (
          <nav data-reveal="fade" aria-labelledby="other-categories">
            <h2 id="other-categories" className="font-serif text-2xl font-bold text-earth-900 mb-5">
              More from the farm
            </h2>
            <ul className="flex flex-wrap gap-2.5">
              {otherCategories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={categoryHref(c)}
                    className="inline-block px-4 py-2 rounded-full bg-cream-200/70 border border-earth-300 text-earth-800 hover:bg-farm-800 hover:text-white hover:border-farm-800 hover:-translate-y-0.5 text-xs font-semibold transition-all duration-300"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </div>
  );
}
