import React from 'react';
import { getDeliveryRegions } from '@/lib/supabase/api';
import { CheckoutClient } from './checkout-client';
import { SplitWords } from '@/components/motion/SplitWords';

// The order action sends the confirmation emails after responding (waitUntil); give the
// function enough time to finish them even for large orders. 60s is the Vercel Hobby maximum.
export const maxDuration = 60;

export const metadata = {
  title: 'Checkout',
  description: 'Complete your farm products delivery order.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutPage() {
  const regions = await getDeliveryRegions();

  return (
    <div className="skin skin-page pt-32 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-12 space-y-3">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            FINAL STEP
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            <SplitWords text="Delivery Details & Checkout" />
          </h1>
          <p className="hero-rise text-earth-600 text-base" style={{ '--hero-delay': '120ms' } as React.CSSProperties}>
            Please provide your delivery address, preferred delivery slot, and contact details. Payment is Cash on Delivery.
          </p>
        </div>

        <CheckoutClient regions={regions} />

      </div>
    </div>
  );
}
