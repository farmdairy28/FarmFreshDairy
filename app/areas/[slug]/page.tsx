import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import {
  MapPin,
  Clock,
  ShieldCheck,
  Truck,
  ArrowRight,
  MessageCircle,
  PhoneCall,
  Sparkles,
  ChevronRight,
  Check,
} from 'lucide-react';
import { DELIVERY_AREAS, getAreaBySlug } from '@/lib/seo/deliveryAreas';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLdScript } from '@/components/seo/JsonLdScript';
import { getAllProductsCached, getCategoriesCached } from '@/lib/supabase/cached';
import { categoryHref, productInCategory } from '@/lib/marketplace';
import { formatRs, productPriceSummary } from '@/lib/seo/pricing';
import { areaFaqs } from '@/lib/seo/faqs';
import type { Category, Product } from '@/lib/types';
import { absoluteUrl, clampText, fitTitle, humanList } from '@/lib/seo/site';
import { cityHref, getCityForArea } from '@/lib/seo/locations';
import { FaqSection } from '@/components/home/FaqSection';

export const dynamic = 'force-static';
export const revalidate = 3600; // hourly ISR so category changes appear without a redeploy
// Only the listed areas exist; any other slug is a real 404 instead of an on-demand render.
export const dynamicParams = false;

export async function generateStaticParams() {
  return DELIVERY_AREAS.map((area) => ({
    slug: area.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const area = getAreaBySlug(params.slug);
  if (!area) notFound();

  const areaUrl = absoluteUrl(`/areas/${area.slug}`);
  // "Rawalpindi Cantt / Saddar" already names its city, so it is not repeated.
  const place = area.shortName.includes(area.city) ? area.shortName : `${area.shortName}, ${area.city}`;
  const title = fitTitle(
    `Fresh Milk & Farm Products Delivery in ${place}`,
    `Fresh Milk Delivery in ${place}`,
    `Milk Delivery in ${place}`,
    `Fresh Milk Delivery in ${area.shortName}`,
    `Milk Delivery in ${area.shortName}`,
    `Delivery in ${area.shortName}`
  );
  const description = clampText(
    `Fresh milk, dairy and farm products delivered to your door in ${area.shortName}, ${area.city}. ${area.deliveryFee}. Morning (${area.deliveryTimeMorning}) and evening slots, cash on delivery.`
  );

  return {
    title,
    description,
    alternates: { canonical: areaUrl },
    openGraph: { title: title.absolute, description, url: areaUrl, type: 'website', images: [{ url: absoluteUrl('/images/farm-cow.jpg'), width: 1024, height: 768 }] },
    twitter: { card: 'summary_large_image', title: title.absolute, description, images: [absoluteUrl('/images/farm-cow.jpg')] },
  };
}

/** "Pure Cow Milk: Rs. 250/litre" from the live milk product, so the page never shows an old price. */
function milkHeading(categories: Category[], products: Product[]): string {
  const milkCategories = categories.filter((c) => /milk/i.test(`${c.slug} ${c.name}`));
  const milk =
    products.find((p) => milkCategories.some((c) => productInCategory(p, c))) ||
    products.find((p) => /milk/i.test(`${p.slug} ${p.name}`));
  const summary = milk ? productPriceSummary(milk) : null;
  if (!milk || !summary) return 'Pure Cow Milk';
  if (summary.low === summary.high) return `Pure Cow Milk: ${formatRs(summary.low)}${milk.unit ? `/${milk.unit}` : ''}`;
  return `Pure Cow Milk: from ${formatRs(summary.low)}`;
}

export default async function AreaDeliveryPage({ params }: { params: { slug: string } }) {
  const area = getAreaBySlug(params.slug);
  if (!area) notFound();

  const [categories, products] = await Promise.all([getCategoriesCached(), getAllProductsCached().catch(() => [] as Product[])]);
  const city = getCityForArea(area);
  const areaUrl = absoluteUrl(`/areas/${area.slug}`);

  // Valid schema.org Service describing delivery to this area, linked to the business entity.
  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${areaUrl}#service`,
    name: `Farm products & fresh milk delivery in ${area.shortName}, ${area.city}`,
    serviceType: 'Farm products home delivery',
    url: areaUrl,
    provider: { '@id': absoluteUrl('/#organization') },
    areaServed: {
      '@type': 'Place',
      name: `${area.name}, ${area.city}`,
      containedInPlace: { '@type': 'City', name: area.city, containedInPlace: { '@type': 'Country', name: 'Pakistan' } },
    },
  };

  const otherAreas = DELIVERY_AREAS.filter((a) => a.slug !== area.slug);

  return (
    <div className="skin skin-page pt-32 pb-24 min-h-screen">
      {/* Schema.org Breadcrumb & Service Schemas */}
      <JsonLdScript data={serviceSchema} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb Trail */}
        <Breadcrumbs
          className="mb-8"
          items={[
            { name: 'Home', href: '/' },
            { name: 'Delivery', href: '/delivery' },
            { name: city.name, href: cityHref(city.slug) },
            { name: area.shortName, href: `/areas/${area.slug}` },
          ]}
        />

        {/* Hero Section for Hyper-Local Area */}
        <div className="p-8 sm:p-12 md:p-16 rounded-3xl bg-gradient-to-br from-farm-950 via-farm-900 to-farm-800 text-white shadow-float mb-16 relative overflow-hidden">
          {/* Decorative Glow */}
          <div className="animate-drift absolute top-0 right-0 w-96 h-96 bg-brand-yellow/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="animate-drift-slow absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="animate-badge-pop badge-shine inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-yellow text-farm-950 text-xs font-mono font-bold uppercase tracking-wider shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                {area.deliveryFee}
              </span>
              <span className="hero-rise inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 text-sky-100 text-xs font-mono font-semibold border border-white/20">
                <MapPin className="w-3.5 h-3.5 text-brand-yellow" />
                {area.city}, Pakistan
              </span>
            </div>

            <h1 className="hero-title font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
              Farm Products &amp; Fresh Milk Delivery in <span className="text-brand-yellow">{area.name}</span>
            </h1>

            <p className="hero-rise text-sky-100 text-base sm:text-lg leading-relaxed max-w-2xl" style={{ '--hero-delay': '150ms' } as React.CSSProperties}>
              {area.description}{' '}
              {categories.length > 0 && <>We also deliver {humanList(categories.map((c) => c.name.toLowerCase()))} to {area.shortName}, every morning and evening.</>}
            </p>

            {/* Quick CTAs */}
            <div className="hero-rise flex flex-wrap items-center gap-3 pt-4" style={{ '--hero-delay': '260ms' } as React.CSSProperties}>
              <a
                href={`https://wa.me/923109361932?text=${encodeURIComponent(`Hello Farm Fresh! I would like to place an order for delivery in ${area.name}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sheen inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                Order via WhatsApp (0310-9361932)
              </a>

              <Link
                href="/products"
                className="sheen group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-cream-100 text-earth-900 font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
              >
                Order Online
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>

              <a
                href="tel:03109361932"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-farm-800/80 hover:bg-farm-700 text-white font-semibold text-xs border border-farm-700 transition-all duration-300 hover:-translate-y-0.5"
              >
                <PhoneCall className="w-4 h-4 text-brand-yellow" />
                0310-9361932
              </a>
            </div>
          </div>
        </div>

        {/* 3 Key Operational Pillars for this Sector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          
          {/* Card 1: Delivery Schedule */}
          <div data-reveal style={{ '--reveal-i': 0 } as React.CSSProperties} className="group p-8 rounded-3xl surface-mint border border-farm-200/70 shadow-soft space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-farm-100 text-farm-800 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-rotate-6">
              <Clock className="w-6 h-6 text-farm-700" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-earth-900">
              Delivery Timings
            </h2>
            <div className="space-y-2 text-sm text-earth-700 font-mono">
              <div className="flex items-center justify-between py-1 border-b border-earth-100">
                <span className="text-earth-500">Morning Slot:</span>
                <span className="font-bold text-farm-900">{area.deliveryTimeMorning}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-earth-100">
                <span className="text-earth-500">Evening Slot:</span>
                <span className="font-bold text-farm-900">{area.deliveryTimeEvening}</span>
              </div>
            </div>
            <p className="text-xs text-earth-500">
              Freshly milked and dispatched in insulated crates so the milk arrives cold and fresh.
            </p>
          </div>

          {/* Card 2: Price & Purity Guarantee */}
          <div data-reveal style={{ '--reveal-i': 1 } as React.CSSProperties} className="group p-8 rounded-3xl surface-sky border border-sky-100 shadow-soft space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-rotate-6">
              <ShieldCheck className="w-6 h-6 text-amber-700" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-earth-900">
              {milkHeading(categories, products)}
            </h2>
            <ul className="space-y-2 text-xs text-earth-700">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>100% Negative for urea, formalin &amp; water</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Pasture-fed Holstein &amp; Jersey herd</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Natural thick cream layer (malai)</span>
              </li>
            </ul>
            <div className="pt-1 text-xs font-mono font-bold text-farm-800">
              Status: {area.deliveryType}
            </div>
          </div>

          {/* Card 3: Key Landmarks Covered */}
          <div data-reveal style={{ '--reveal-i': 2 } as React.CSSProperties} className="group p-8 rounded-3xl surface-butter border border-gold-100 shadow-soft space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-rotate-6">
              <Truck className="w-6 h-6 text-emerald-700" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-earth-900">
              Coverage Landmarks
            </h2>
            <div className="flex flex-wrap gap-2">
              {area.landmarks.map((landmark, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full bg-cream-200/80 text-earth-800 text-xs font-mono font-semibold border border-earth-300/60 transition-colors duration-300 hover:bg-farm-100 hover:border-farm-300"
                >
                  {landmark}
                </span>
              ))}
            </div>
            <p className="text-xs text-earth-500">
              Our riders deliver directly to apartments, houses, and offices in this zone.
            </p>
          </div>

        </div>

        {/* Live product categories available in this zone */}
        {categories.length > 0 && (
          <div data-reveal="blur" className="p-8 sm:p-12 rounded-3xl surface-mint border border-earth-200 shadow-soft mb-16 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-farm-700 font-bold">
                  DELIVERED IN {area.shortName.toUpperCase()}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-earth-900 mt-1">
                  Farm Products Available in {area.shortName}
                </h2>
              </div>

              <Link
                href={cityHref(city.slug)}
                className="group inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-farm-800 hover:text-farm-900 transition-colors"
              >
                All farm products in {city.name}
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {categories.map((cat, i) => (
                <li key={cat.id} data-reveal="zoom" style={{ '--reveal-i': i % 4 } as React.CSSProperties}>
                  <Link
                    href={categoryHref(cat)}
                    className="group h-full p-5 rounded-2xl surface-card border border-earth-200 shadow-xs hover:border-farm-400 hover:shadow-soft hover:-translate-y-1 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex items-center gap-3"
                  >
                    <span className="w-8 h-8 rounded-full bg-farm-800 text-white flex items-center justify-center shrink-0 font-bold text-xs transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:rotate-[360deg]" aria-hidden="true">
                      ✓
                    </span>
                    <span className="text-sm font-bold text-earth-900">{cat.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* FAQ Section */}
        <div data-reveal="fade" className="mb-16">
          <FaqSection
            faqs={areaFaqs(area, categories)}
            title={`Delivery in ${area.shortName}: FAQs`}
            description={`Delivery charges, timings and how to order in ${area.name}, ${area.city}.`}
          />
        </div>

        {/* Other Areas Navigation Grid for Internal Linking */}
        <div data-reveal="blur" className="p-8 sm:p-12 rounded-3xl surface-meadow border border-earth-200 shadow-soft space-y-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-farm-600 font-bold">
              EXPLORE ALL COVERAGE REGIONS
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-earth-900 mt-1">
              Other Delivery Areas in Islamabad &amp; Rawalpindi
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {otherAreas.map((other) => (
              <Link
                key={other.slug}
                href={`/areas/${other.slug}`}
                className="p-4 rounded-2xl surface-card hover:bg-none hover:bg-farm-50 border border-earth-200 hover:border-farm-300 hover:-translate-y-0.5 hover:shadow-soft transition-all duration-300 group flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-mono text-farm-700 font-bold uppercase">
                    {other.city} · {other.deliveryFee}
                  </div>
                  <div className="font-serif font-bold text-earth-900 group-hover:text-farm-900 text-sm mt-0.5">
                    {other.name}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-earth-500 group-hover:text-farm-700 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
