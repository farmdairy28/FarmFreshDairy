import React from 'react';
import { cache } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getAllProductsCached, getCategoriesCached } from '@/lib/supabase/cached';
import { groupProductsByCategory, selectFeaturedProducts } from '@/lib/marketplace';
import { BUSINESS, absoluteUrl, clampText, humanList } from '@/lib/seo/site';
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

export async function generateMetadata({ params }: { params: { city: string } }): Promise<Metadata> {
  const city = getCity(params.city);
  if (!city) notFound(); // normally already handled by layout.tsx (real 404 status)

  const { categories } = await loadCatalogue();
  const url = absoluteUrl(cityHref(city.slug));
  const title = `Farm Products in ${city.name} – Home Delivery`;
  const range = categories.length > 0 ? humanList(categories.map((c) => c.name.toLowerCase()), 4) : 'fresh farm products';
  const description = clampText(
    city.slug === 'islamabad'
      ? `Order ${range} online in Islamabad. Free delivery in Shahzad Town, I-8 & I-9, morning or evening slots, cash on delivery.`
      : `Order ${range} online for home delivery in Rawalpindi, including Saddar, Cantt, Westridge and Bahria Town. Cash on delivery.`
  );

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', images: [{ url: absoluteUrl('/images/farm-cow.jpg') }] },
    twitter: { card: 'summary_large_image', title, description },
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
      ...city.areas.map((a) => ({ '@type': 'Place', name: `${a.shortName}, ${a.city}` })),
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
                <SplitWords text={`Fresh Farm Products in ${city.name}`} />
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

            <div className="hero-rise lg:col-span-5 p-6 rounded-3xl bg-white border border-farm-200 shadow-soft" style={{ '--hero-delay': '300ms' } as React.CSSProperties}>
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
                  className="group flex items-center justify-between gap-3 p-4 rounded-2xl bg-cream-50 border border-earth-200 hover:border-farm-400 hover:bg-white hover:shadow-soft hover:-translate-y-1 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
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
