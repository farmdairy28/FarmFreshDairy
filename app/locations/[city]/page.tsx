import React from 'react';
import { cache } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getAllProductsCached, getCategoriesCached } from '@/lib/supabase/cached';
import { groupProductsByCategory, productInCategory, selectFeaturedProducts } from '@/lib/marketplace';
import { BUSINESS, absoluteUrl, clampText, fitTitle, humanList } from '@/lib/seo/site';
import { formatRs, lowestPrice, priceText, productPriceSummary } from '@/lib/seo/pricing';
import type { Category } from '@/lib/types';
import { CITY_LOCATIONS, CitySlug, cityHref } from '@/lib/seo/locations';
import { cityFaqs } from '@/lib/seo/faqs';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { CategoryShowcase } from '@/components/home/CategoryShowcase';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { FaqSection } from '@/components/home/FaqSection';
import { SplitWords } from '@/components/motion/SplitWords';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const loadCatalogue = cache(async () => {
  const [categories, products] = await Promise.all([getCategoriesCached(), getAllProductsCached()]);
  return { categories, products };
});

function getCity(slug: string) {
  return CITY_LOCATIONS[slug as CitySlug];
}

/** "Fresh Milk, Desi Ghee & Desi Eggs" from the live categories (first `max`). */
function categoryPhrase(categories: Category[], max: number): string {
  const names = categories.slice(0, max).map((c) => c.name.trim()).filter(Boolean);
  if (names.length <= 1) return names[0] || '';
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

export async function generateMetadata({ params }: { params: { city: string } }): Promise<Metadata> {
  const city = getCity(params.city);
  if (!city) notFound(); // normally already handled by layout.tsx (real 404 status)

  const { categories, products } = await loadCatalogue();
  const url = absoluteUrl(cityHref(city.slug));
  const title = fitTitle(
    ...[3, 2, 1].map((n) => categoryPhrase(categories, n)).filter(Boolean).map((p) => `${p} Delivery in ${city.name}`),
    `Farm Products in ${city.name} – Home Delivery`
  );
  const range = categories.length > 0 ? humanList(categories.map((c) => c.name.toLowerCase()), 4) : 'fresh farm products';
  const from = lowestPrice(products);
  const fromText = from ? ` from ${formatRs(from)}` : '';
  const description = clampText(
    city.slug === 'islamabad'
      ? `Order ${range} online in Islamabad${fromText}. Free delivery in Shahzad Town, I-8 & I-9, morning or evening slots, cash on delivery.`
      : `Order ${range} online in Rawalpindi${fromText}. Home delivery in Saddar, Cantt, Westridge, Chaklala & Bahria Town. Cash on delivery.`
  );

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: title.absolute, description, url, type: 'website', images: [{ url: absoluteUrl('/images/farm-cow.jpg') }] },
    twitter: { card: 'summary_large_image', title: title.absolute, description },
  };
}

export default async function CityPage({ params }: { params: { city: string } }) {
  const city = getCity(params.city);
  if (!city) notFound();

  const { categories, products } = await loadCatalogue();
  const categoryGroups = groupProductsByCategory(products, categories);
  const featured = selectFeaturedProducts(products, categories, 4);
  const faqs = cityFaqs(city.name, categories);
  const url = absoluteUrl(cityHref(city.slug));
  const categoryNames = categories.map((c) => c.name);
  const isIslamabad = city.slug === 'islamabad';
  const heading = categoryPhrase(categories, 3);

  // Live price list: same prices the shop and checkout charge, grouped by category.
  const priceRows = categories.flatMap((category) =>
    products
      .filter((p) => productInCategory(p, category))
      .map((p) => ({ product: p, category, summary: productPriceSummary(p) }))
      .filter((row): row is typeof row & { summary: NonNullable<typeof row.summary> } => row.summary !== null)
  );

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    name: `Farm products home delivery in ${city.name}`,
    serviceType: 'Farm products home delivery',
    url,
    provider: { '@id': absoluteUrl('/#organization') },
    areaServed: [
      { '@type': 'City', name: city.name, containedInPlace: { '@type': 'Country', name: 'Pakistan' } },
      ...city.areas.map((a) => ({
        '@type': 'Place',
        name: `${a.shortName}, ${city.name}`,
        url: absoluteUrl(`/areas/${a.slug}`),
        containedInPlace: { '@type': 'City', name: city.name },
      })),
    ],
    ...(categoryNames.length > 0 && {
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: `Farm products delivered in ${city.name}`,
        itemListElement: categoryGroups.map((g) => ({ '@type': 'OfferCatalog', name: g.category.name, url: absoluteUrl(g.href) })),
      },
    }),
  };

  const facts = [
    { label: 'Delivery', value: isIslamabad ? `Free in ${BUSINESS.freeDeliveryZones.join(', ')}; other areas by rider (charges as per rider)` : 'By rider from our Islamabad farm (charges as per rider)' },
    { label: 'Delivery slots', value: `Morning ${BUSINESS.deliverySlots.morning} · Evening ${BUSINESS.deliverySlots.evening}` },
    { label: 'Payment', value: 'Cash on delivery' },
    { label: 'How to order', value: `Website cart, WhatsApp or phone (${BUSINESS.phoneDisplay})` },
  ];

  return (
    <div className="skin skin-page">
      <JsonLdScript data={serviceSchema} />

      <section className="pt-36 pb-16 bg-gradient-to-b from-farm-50 via-white to-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            className="mb-8"
            items={[
              { name: 'Home', href: '/' },
              { name: 'Delivery', href: '/delivery' },
              { name: city.name, href: cityHref(city.slug) },
            ]}
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-5">
              <span className="animate-badge-pop inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-farm-800 text-white text-xs font-mono font-bold tracking-wider uppercase">
                <MapPin className="animate-float w-3.5 h-3.5 text-brand-yellow" aria-hidden="true" />
                {city.name}, Pakistan
              </span>
              <h1 className="words-in font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900 leading-tight">
                <SplitWords text={heading ? `${heading} Delivery in ${city.name}` : `Fresh Farm Products in ${city.name}`} />
              </h1>
              <p className="hero-rise text-earth-700 text-base sm:text-lg leading-relaxed" style={{ '--hero-delay': '120ms' } as React.CSSProperties}>
                {BUSINESS.name} delivers {categoryNames.length > 0 ? humanList(categoryNames) : 'fresh farm products'} to homes in {city.name}.{' '}
                {city.deliverySummary}
              </p>
              <div className="hero-rise flex flex-wrap gap-3 pt-2" style={{ '--hero-delay': '220ms' } as React.CSSProperties}>
                <Link href="/products" className="sheen group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-farm-800 hover:bg-farm-900 text-white font-bold text-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
                  Shop all products <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <a
                  href={`https://wa.me/${BUSINESS.telephoneE164.replace('+', '')}?text=${encodeURIComponent(`Hello Farm Fresh, I would like to order for delivery in ${city.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sheen inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" /> Order on WhatsApp
                </a>
              </div>
            </div>

            <div className="hero-rise lg:col-span-5 p-6 rounded-3xl surface-meadow border border-farm-200 shadow-soft" style={{ '--hero-delay': '300ms' } as React.CSSProperties}>
              <h2 className="font-serif text-xl font-bold text-earth-900 mb-4">Delivery in {city.name} at a glance</h2>
              <dl className="space-y-3">
                {facts.map((f, i) => (
                  <div key={f.label} className="hero-rise relative pl-7 text-sm" style={{ '--hero-delay': `${420 + i * 80}ms` } as React.CSSProperties}>
                    <dt className="font-semibold text-earth-900">
                      <Check className="absolute left-0 top-0.5 w-4 h-4 text-farm-700" aria-hidden="true" />
                      {f.label}
                    </dt>
                    <dd className="text-earth-700">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <CategoryShowcase
        categoryGroups={categoryGroups}
        eyebrow={`Delivered in ${city.name}`}
        title={`Farm product categories in ${city.name}`}
        description={`Everything below can be delivered to your door in ${city.name}. Choose a category to see its products and prices.`}
      />

      <ProductShowcase
        id="featured"
        eyebrow="From the farm"
        title={`Featured products for ${city.name}`}
        products={featured}
      />

      {priceRows.length > 0 && (
        <section aria-labelledby="city-prices" className="py-20 border-t border-earth-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div data-reveal="blur">
              <h2 id="city-prices" className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-earth-900 mb-3">
                {heading ? `${heading} prices in ${city.name}` : `Farm product prices in ${city.name}`}
              </h2>
              <p className="text-earth-600 text-sm sm:text-base mb-8 max-w-2xl">
                Today&apos;s prices for home delivery in {city.name}, the same as in our shop and at checkout.{' '}
                {isIslamabad ? `Delivery is free in ${humanList([...BUSINESS.freeDeliveryZones])}.` : 'Rider delivery charges are added as per rider.'}
              </p>
            </div>
            <div data-reveal className="overflow-x-auto rounded-3xl border border-earth-200 surface-card shadow-soft">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{`Farm product prices in ${city.name}`}</caption>
                <thead className="bg-farm-50 text-earth-700">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Product</th>
                    <th scope="col" className="px-5 py-3 font-semibold hidden sm:table-cell">Category</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Price</th>
                    <th scope="col" className="px-5 py-3 font-semibold hidden md:table-cell">Sizes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-100">
                  {priceRows.map(({ product, category, summary }) => (
                    <tr key={product.id} className="hover:bg-farm-50/60 transition-colors">
                      <th scope="row" className="px-5 py-3 font-semibold text-earth-900">
                        <Link href={`/products/${product.slug}`} className="hover:text-farm-800 underline-offset-4 hover:underline">
                          {product.name}
                        </Link>
                      </th>
                      <td className="px-5 py-3 text-earth-700 hidden sm:table-cell">{category.name}</td>
                      <td className="px-5 py-3 font-mono font-bold text-farm-900 whitespace-nowrap">{priceText(summary)}</td>
                      <td className="px-5 py-3 text-earth-600 hidden md:table-cell">{summary.low === summary.high ? '—' : summary.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Areas served, linking to the detailed area pages */}
      <section aria-labelledby="areas-served" className="skin skin-mint skin-dots py-20 border-t border-earth-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-reveal="blur">
          <h2 id="areas-served" className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-earth-900 mb-3">
            Areas we deliver to in {city.name}
          </h2>
          <p className="text-earth-600 text-sm sm:text-base mb-8 max-w-2xl">
            Select your area for delivery timings and charges. Not listed? Call or WhatsApp {BUSINESS.phoneDisplay} and we will confirm coverage.
          </p>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {city.areas.map((area, i) => (
              <li key={area.slug} data-reveal style={{ '--reveal-i': i % 6 } as React.CSSProperties}>
                <Link
                  href={`/areas/${area.slug}`}
                  className="group flex items-center justify-between gap-3 p-4 rounded-2xl surface-card border border-earth-200 hover:border-farm-400 hover:shadow-soft hover:-translate-y-1 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold text-earth-900 group-hover:text-farm-800 truncate">{area.shortName}</span>
                    <span className="block text-xs text-earth-600">{area.deliveryFee}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-farm-700 shrink-0 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FaqSection
        id="faq"
        faqs={faqs}
        title={`Farm product delivery in ${city.name}: FAQs`}
        description={`Quick answers about ordering and delivery in ${city.name}.`}
      />

      {/* Contact details (same NAP as the footer and contact page) */}
      <section aria-labelledby="contact-city" className="py-16 bg-farm-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div data-reveal="left" className="space-y-2">
            <h2 id="contact-city" className="font-serif text-2xl sm:text-3xl font-bold">
              Order farm products in {city.name}
            </h2>
            <p className="text-farm-100 text-sm leading-relaxed">
              {isIslamabad ? 'Farm hub' : 'Delivered from our farm hub'}: {BUSINESS.streetAddress}, {BUSINESS.locality} (Plus Code {BUSINESS.plusCode}).
            </p>
          </div>
          <div data-reveal="right" className="flex flex-wrap gap-3 md:justify-end">
            <a href={`tel:${BUSINESS.telephoneE164}`} className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5">
              <Phone className="w-4 h-4 text-brand-yellow" aria-hidden="true" /> {BUSINESS.phoneDisplay}
            </a>
            <a href={BUSINESS.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5">
              <MapPin className="w-4 h-4 text-brand-yellow" aria-hidden="true" /> Open in Google Maps
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
