import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getProcessSteps } from '@/lib/supabase/api';

import { Metadata } from 'next';
import { SplitWords } from '@/components/motion/SplitWords';

export const metadata: Metadata = {
  title: 'Our Milk Process – Pasture to Doorstep',
  description: 'Explore our 6-step cold-chain process: open pasture grazing, touchless milking, 4°C rapid chilling, and morning delivery across Islamabad & Rawalpindi.',
  keywords: [
    'pure milk milking process',
    'cold chain milk delivery islamabad',
    'hygienic dairy process',
    'unpasteurized fresh milk islamabad',
    'touchless automated milking pakistan',
  ],
  alternates: {
    canonical: 'https://www.farmfreshdairyproducts.com/process',
  },
  openGraph: {
    title: 'Hygienic Cow Milk Process — Pasture to Doorstep | Farm Fresh Dairy Islamabad',
    description: 'Our untouched 6-step journey preserving natural milk cream and nutrients. Morning delivery in Islamabad.',
    url: 'https://www.farmfreshdairyproducts.com/process',
    siteName: 'Farm Fresh Dairy Products Islamabad',
    locale: 'en_PK',
    type: 'website',
    images: [
      {
        url: 'https://www.farmfreshdairyproducts.com/images/dairy-cow-care.jpg',
        width: 1024,
        height: 768,
        alt: 'Hygienic Cow Milk Milking & Cold Chain Process Islamabad',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hygienic Cow Milk Process — Pasture to Doorstep | Farm Fresh Dairy Islamabad',
    description: 'Our untouched 6-step journey preserving natural milk cream and nutrients. Morning delivery in Islamabad.',
    images: ['https://www.farmfreshdairyproducts.com/images/dairy-cow-care.jpg'],
  },
};

export default async function ProcessPage() {
  const steps = await getProcessSteps();

  return (
    <div className="skin skin-page pt-36 pb-24">
      
      {/* Page Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-20 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            THE UNTOUCHED JOURNEY
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-earth-900">
            <SplitWords text="From Pasture to Pour." />
          </h1>
          <p className="hero-rise text-earth-600 text-base sm:text-lg leading-relaxed" style={{ '--hero-delay': '150ms' } as React.CSSProperties}>
            Six meticulous steps designed to preserve natural enzymes, rich cream layer, and authentic farm freshness.
          </p>
        </div>
      </div>

      {/* 6 Steps List Detailed */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 mb-24">
        {steps.map((step, idx) => (
          <div
            key={step.id}
            className={`grid grid-cols-1 lg:grid-cols-12 gap-12 items-center ${
              idx % 2 === 1 ? 'lg:flex-row-reverse' : ''
            }`}
          >
            {/* Image */}
            <div
              data-reveal={idx % 2 === 1 ? 'right' : 'left'}
              className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : 'lg:order-1'}`}
            >
              <div className="group relative aspect-[4/3] rounded-3xl overflow-hidden shadow-float border-2 border-earth-200 bg-earth-200">
                <span className="absolute top-4 left-4 z-[2] w-11 h-11 rounded-2xl bg-farm-800 text-brand-yellow font-serif font-bold text-lg flex items-center justify-center shadow-lg" aria-hidden="true">
                  {step.step_number}
                </span>
                <div data-parallax="0.09" className="absolute inset-0">
                  <Image
                    src={step.image_url}
                    alt={step.title}
                    fill
                    className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              </div>
            </div>

            {/* Content */}
            <div data-reveal="blur" className={`lg:col-span-6 space-y-6 ${idx % 2 === 1 ? 'lg:order-1' : 'lg:order-2'}`}>
              <div className="flex items-center gap-3">
                <span className="font-serif font-bold text-4xl text-farm-700">
                  Step {step.step_number}
                </span>
                <span className="grow-line h-0.5 flex-1 rounded-full bg-gradient-to-r from-farm-600 via-farm-300 to-transparent"></span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-earth-900">
                {step.title}
              </h2>

              <p className="text-earth-700 text-base leading-relaxed">
                {step.short_desc}
              </p>

              {step.detailed_desc && (
                <p className="text-earth-600 text-sm leading-relaxed p-4 rounded-2xl bg-cream-200/60 border border-earth-200/80">
                  {step.detailed_desc}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Action */}
      <div data-reveal="zoom" className="text-center">
        <Link
          href="/products"
          className="sheen group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-farm-700 hover:bg-farm-800 text-cream-100 font-bold text-sm uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
        >
          Taste The Difference — Order Products
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
        </Link>
      </div>

    </div>
  );
}
