import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Leaf, ShieldCheck, Sprout, ShoppingCart, type LucideIcon } from 'lucide-react';
import { TRUSTED_FARMERS_IMAGE } from '@/lib/marketplace';

const reasons: Array<{ icon: LucideIcon; title: string; description: string }> = [
  {
    icon: Leaf,
    title: 'Farm Freshness',
    description:
      'Products travel from the farm to your door quickly, with chilled handling for perishables, so they reach you the way they left the farm.',
  },
  {
    icon: ShieldCheck,
    title: 'Quality You Can Trust',
    description:
      'No shortcuts and no adulteration, in every category. Our milk is backed by a published laboratory report you can read for yourself.',
  },
  {
    icon: Sprout,
    title: 'Trusted Farmers',
    description:
      'Grown and raised by farmers who care for their animals and land, using honest, natural practices.',
  },
  {
    icon: ShoppingCart,
    title: 'Convenient Shopping',
    description:
      'Browse every category in one cart, pay cash on delivery, or simply order on WhatsApp. Delivery is free in Shahzad Town, I-8 & I-9.',
  },
];

export function WhyChooseUs() {
  return (
    <section id="why-choose-us" className="skin skin-pearl skin-dots py-20 md:py-28 border-t border-earth-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">

          <div data-reveal="left" className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-[4/5] rounded-3xl overflow-hidden shadow-float border-4 border-cream-200 bg-farm-100">
              <div data-parallax="0.08" className="absolute inset-0">
                <Image
                  src={TRUSTED_FARMERS_IMAGE}
                  alt="Farmers harvesting fresh produce in the field"
                  fill
                  className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              </div>
            </div>
            <div className="animate-float-slow absolute -bottom-6 right-4 sm:right-8 p-4 rounded-2xl bg-farm-900 text-cream-100 shadow-xl border border-farm-700 max-w-[15rem]">
              <div className="text-xs font-mono uppercase tracking-widest text-farm-300 mb-1">From farm to family</div>
              <p className="text-xs text-cream-200 leading-relaxed">Natural feed, honest farming and careful handling at every step.</p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div data-reveal="blur" className="space-y-3">
              <span className="inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
                <span className="eyebrow-line" aria-hidden="true"></span>
                Why choose us
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-earth-900 leading-tight">
                A farm market you can trust.
              </h2>
              <p className="text-earth-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                Whatever you put in your basket, it should be fresh, honest and easy to get. Here is how we make sure of it.
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {reasons.map(({ icon: Icon, title, description }, i) => (
                <li key={title} data-reveal style={{ '--reveal-i': i } as React.CSSProperties}>
                  <div className="group h-full p-6 rounded-3xl bg-cream-100 border border-earth-200 hover:border-farm-300 hover:bg-white hover:shadow-float hover:-translate-y-1 transition-all duration-500">
                    <div className="w-11 h-11 rounded-2xl bg-farm-800 text-white flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]">
                      <Icon className="w-5 h-5 text-brand-yellow" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-earth-900 mb-2">{title}</h3>
                    <p className="text-earth-600 text-sm leading-relaxed">{description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div data-reveal="fade" className="flex flex-wrap items-center gap-4">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-farm-800 hover:bg-farm-900 text-white font-semibold text-xs uppercase tracking-wider transition-colors shadow-sm"
              >
                Our story
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/#milk-report"
                className="inline-flex items-center gap-2 text-sm font-semibold text-farm-800 hover:text-farm-900 underline underline-offset-4"
              >
                See our milk lab report
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
