import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, Heart, Sun, Award, ArrowRight } from 'lucide-react';
import { getFarmValues } from '@/lib/supabase/api';
import { FarmValues } from '@/components/home/FarmValues';

import { Metadata } from 'next';
import { SplitWords } from '@/components/motion/SplitWords';

export const metadata: Metadata = {
  title: 'About Our Farm in Chak Shahzad, Islamabad',
  description: 'Learn how Farm Fresh Dairy provides 100% pure, unadulterated cow milk in Islamabad. Ethical cattle care, natural green forage, and certified zero chemicals.',
  keywords: [
    'pure dairy farm islamabad',
    'organic cow milk farm islamabad',
    'pasture raised cows islamabad',
    'farm fresh dairy story',
    'unadulterated milk producer islamabad',
  ],
  alternates: {
    canonical: 'https://www.farmfreshdairyproducts.com/about',
  },
  openGraph: {
    title: 'About Our Pasture Dairy Farm in Islamabad | Farm Fresh Dairy',
    description: '100% pure cow milk from happy pasture-raised cows in Islamabad. Certified chemical-free dairy.',
    url: 'https://www.farmfreshdairyproducts.com/about',
    siteName: 'Farm Fresh Dairy Products Islamabad',
    locale: 'en_PK',
    type: 'website',
    images: [
      {
        url: 'https://www.farmfreshdairyproducts.com/images/dairy-cow-care.jpg',
        width: 1024,
        height: 768,
        alt: 'About Farm Fresh Dairy - Ethical Pasture Farm in Islamabad',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Our Pasture Dairy Farm in Islamabad | Farm Fresh Dairy',
    description: '100% pure cow milk from happy pasture-raised cows in Islamabad. Certified chemical-free dairy.',
    images: ['https://www.farmfreshdairyproducts.com/images/dairy-cow-care.jpg'],
  },
};

export default async function AboutPage() {
  const farmValues = await getFarmValues();

  return (
    <div className="skin skin-page pt-32 pb-24">
      
      {/* Header Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
        <div className="max-w-3xl space-y-6">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            OUR HERITAGE & PHILOSOPHY
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-earth-900 leading-tight">
            <SplitWords text="RAISED WITH CARE." /> <br />
            <SplitWords text="MADE WITH PURPOSE." start={3} />
          </h1>
          <p className="hero-rise text-earth-600 text-base sm:text-lg leading-relaxed" style={{ '--hero-delay': '150ms' } as React.CSSProperties}>
            Since 1998, we have nurtured a sanctuary where cattle graze freely, land is respected, and milk reaches families without synthetic additives or thermal over-processing.
          </p>
        </div>
      </div>

      {/* Hero Farm Photo Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div data-reveal="clip" style={{ '--reveal-i': 0 } as React.CSSProperties} className="group relative aspect-[4/3] rounded-3xl overflow-hidden shadow-soft border border-earth-200 hover:shadow-float transition-shadow duration-500">
            <div data-parallax="0.08" className="absolute inset-0">
              <Image
                src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80"
                alt="Pasture cows grazing freely in open sunshine - Farm Fresh Dairy Islamabad"
                fill
                priority
                className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>
          </div>
          <div data-reveal="clip" style={{ '--reveal-i': 1 } as React.CSSProperties} className="group relative aspect-[4/3] rounded-3xl overflow-hidden shadow-soft border border-earth-200 hover:shadow-float transition-shadow duration-500">
            <div data-parallax="0.08" className="absolute inset-0">
              <Image
                src="/images/farm-cow.jpg"
                alt="Farm Fresh pure healthy cow providing unadulterated milk in Islamabad"
                fill
                className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>
          </div>
          <div data-reveal="clip" style={{ '--reveal-i': 2 } as React.CSSProperties} className="group relative aspect-[4/3] rounded-3xl overflow-hidden shadow-soft border border-earth-200 hover:shadow-float transition-shadow duration-500">
            <div data-parallax="0.08" className="absolute inset-0">
              <Image
                src="https://images.unsplash.com/photo-1527153857715-3908f2bae5e8?auto=format&fit=crop&w=800&q=80"
                alt="Pure raw cow milk glass bottle delivered fresh in Islamabad"
                fill
                className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Story Narrative */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-24 space-y-8">
        <div data-reveal="blur" className="p-8 sm:p-12 rounded-3xl surface-mint border border-earth-200 shadow-soft space-y-6">
          <h2 className="font-serif text-3xl font-bold text-earth-900">
            Why Honest Dairy Matters
          </h2>
          <p className="text-earth-700 leading-relaxed text-base">
            Modern commercial dairy often prioritizes shelf-life extensions, heavy homogenizing, and synthetic fat adjustments over original taste and nutritional integrity. At Farm Fresh Dairy, we do things differently.
          </p>
          <p className="text-earth-700 leading-relaxed text-base">
            Our cows are fed non-GMO forage, fresh green oats, and alfalfa grown on our own fields. They drink fresh well water and rest in well-ventilated, shaded pastures. Milking takes place in hygienic, touchless facilities, and the milk is immediately chilled to 4°C within 15 minutes.
          </p>
        </div>
      </div>

      {/* Farm Values Section Component */}
      <FarmValues values={farmValues} />

      {/* Final CTA */}
      <div data-reveal="zoom" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center pt-20">
        <Link
          href="/products"
          className="sheen group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-farm-700 hover:bg-farm-800 text-cream-100 font-bold text-sm uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
        >
          Explore Our Fresh Dairy
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
        </Link>
      </div>

    </div>
  );
}
