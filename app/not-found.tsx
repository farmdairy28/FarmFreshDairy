import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { SplitWords } from '@/components/motion/SplitWords';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="relative overflow-hidden pt-40 pb-24 bg-cream-100 min-h-[70vh]">
      <div className="animate-drift absolute -top-10 left-[10%] w-80 h-80 rounded-full bg-farm-200/40 blur-3xl pointer-events-none" aria-hidden="true"></div>
      <div className="animate-drift-slow absolute bottom-0 right-[8%] w-72 h-72 rounded-full bg-brand-yellow/20 blur-3xl pointer-events-none" aria-hidden="true"></div>

      <div className="relative max-w-xl mx-auto px-4 text-center space-y-5">
        <p
          className="animate-float font-serif text-7xl sm:text-8xl font-bold leading-none bg-gradient-to-b from-farm-700 to-farm-400 bg-clip-text text-transparent select-none"
          aria-hidden="true"
        >
          404
        </p>
        <p className="hero-rise text-xs font-mono uppercase tracking-widest text-farm-600 font-semibold">Page not found</p>
        <h1 className="words-in font-serif text-4xl font-bold text-earth-900">
          <SplitWords text="We couldn’t find that page" />
        </h1>
        <p className="hero-rise text-earth-600" style={{ '--hero-delay': '120ms' } as React.CSSProperties}>
          The product or page may have been removed or renamed. You can browse everything we currently sell below.
        </p>
        <div className="hero-rise flex flex-wrap justify-center gap-3 pt-2" style={{ '--hero-delay': '220ms' } as React.CSSProperties}>
          <Link
            href="/products"
            className="sheen group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-farm-700 text-cream-100 text-sm font-semibold hover:bg-farm-800 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
          >
            Browse all products
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            href="/"
            className="px-6 py-3 rounded-full border border-earth-300 text-earth-800 text-sm font-semibold hover:bg-cream-200 transition-all duration-300 hover:-translate-y-0.5"
          >
            Go to homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
