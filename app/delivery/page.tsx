import React from 'react';
import { Metadata } from 'next';
import { getDeliveryRegions } from '@/lib/supabase/api';
import { DeliverySection } from '@/components/home/DeliverySection';
import { FaqSection } from '@/components/home/FaqSection';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CITY_LOCATIONS, CITY_SLUGS, cityHref } from '@/lib/seo/locations';
import { SplitWords } from '@/components/motion/SplitWords';

export const metadata: Metadata = {
  title: 'Home Delivery Areas – Islamabad & Rawalpindi',
  description: 'Farm products and fresh milk home delivery across Islamabad & Rawalpindi. FREE delivery in Shahzad Town, Sector I-8 & I-9. Morning (6-9 AM) and evening slots daily.',
  keywords: [
    'milk home delivery islamabad',
    'fresh milk delivery islamabad timings',
    'raw milk delivery rawalpindi',
    'free milk delivery shahzad town',
    'milk delivery i-8 islamabad',
    'milk delivery i-9 islamabad',
    'milk delivery bahria town islamabad',
    'milk delivery dha islamabad',
  ],
  alternates: {
    canonical: 'https://www.farmfreshdairyproducts.com/delivery',
  },
  openGraph: {
    title: 'Fresh Milk Home Delivery Islamabad — Coverage & Timings | Farm Fresh Dairy',
    description: 'Chilled doorstep cow milk delivery in Islamabad. Free in Shahzad Town, I-8 & I-9. Morning (6-9 AM) & evening slots.',
    url: 'https://www.farmfreshdairyproducts.com/delivery',
    siteName: 'Farm Fresh Dairy Products Islamabad',
    locale: 'en_PK',
    type: 'website',
    images: [
      {
        url: 'https://www.farmfreshdairyproducts.com/images/farm-cow.jpg',
        width: 1024,
        height: 768,
        alt: 'Farm Fresh Dairy Home Delivery Islamabad Coverage',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fresh Milk Home Delivery Islamabad — Coverage & Timings | Farm Fresh Dairy',
    description: 'Chilled doorstep cow milk delivery in Islamabad. Free in Shahzad Town, I-8 & I-9. Morning (6-9 AM) & evening slots.',
    images: ['https://www.farmfreshdairyproducts.com/images/farm-cow.jpg'],
  },
};

export default async function DeliveryPage() {
  const regions = await getDeliveryRegions();

  return (
    <div className="skin skin-page pt-36 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
        <div className="max-w-3xl space-y-4">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-600 font-semibold">
            <span className="eyebrow-line shrink-0" aria-hidden="true"></span>
            FREE IN SHAHZAD TOWN, I-8 &amp; I-9 · ALL ISLAMABAD SECTORS VIA RIDER
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            <SplitWords text="Farm Products & Fresh Milk Delivery in Islamabad & Rawalpindi" />
          </h1>
          <p className="hero-rise text-earth-600 text-base sm:text-lg" style={{ '--hero-delay': '150ms' } as React.CSSProperties}>
            We deliver fresh milk, dairy and farm products directly to your door with morning and evening routes daily. Doorstep delivery is completely FREE in Shahzad Town, I-8 Sector, and I-9 Sector. For all other sectors across Islamabad (including F-6 to F-11, G-6 to G-13, E-7 to E-11, DHA, and Bahria Town), delivery is dispatched via dedicated riders.
          </p>
          <ul className="hero-rise flex flex-wrap gap-3 pt-2" style={{ '--hero-delay': '250ms' } as React.CSSProperties}>
            {CITY_SLUGS.map((slug) => (
              <li key={slug}>
                <Link
                  href={cityHref(slug)}
                  className="sheen group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-farm-800 hover:bg-farm-900 text-white text-xs font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  Farm products in {CITY_LOCATIONS[slug].name}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <DeliverySection regions={regions} />

      <div className="mt-12">
        <FaqSection />
      </div>
    </div>
  );
}
