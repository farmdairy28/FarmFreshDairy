import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BadgeCheck, Clock, Leaf, MapPin, Wallet } from 'lucide-react';
import { CategoryGroup, FARM_STAPLES, MARKETPLACE_HERO_IMAGE, stapleHref } from '@/lib/marketplace';
import { SOCIAL_LINKS } from '@/lib/constants';

const WHATSAPP_ORDER_URL = `https://wa.me/92${SOCIAL_LINKS.phoneRaw.replace(/^0/, '')}?text=${encodeURIComponent(
  'Hello Farm Fresh, I would like to place an order.'
)}`;

/**
 * Compact storefront hero (e-commerce style): a short banner with the main SEO heading and
 * trust points, so the product grid right below it is visible on the first screen and
 * shoppers can add to cart without scrolling. Wide screens also get the farm visual:
 * the cow with the milk / dahi / desi eggs / desi ghee tiles.
 */
export function HeroSection({ categoryGroups }: { categoryGroups: CategoryGroup[] }) {
  const trustPoints = [
    { icon: BadgeCheck, label: 'Lab-tested pure' },
    { icon: MapPin, label: 'FREE delivery: Shahzad Town, I-8 & I-9', href: '#free-delivery' },
    { icon: Clock, label: 'Morning & evening' },
    { icon: Wallet, label: 'Cash on delivery' },
  ];

  return (
    <section className="relative pt-[5.75rem] bg-cream-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-farm-950 via-farm-900 to-farm-700 text-white shadow-float lg:grid lg:grid-cols-12 lg:min-h-[12.5rem]">
          {/* Decorative glows */}
          <div className="animate-drift absolute -top-20 -right-10 w-72 h-72 rounded-full bg-brand-yellow/15 blur-3xl pointer-events-none" aria-hidden="true"></div>
          <div className="animate-drift-slow absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" aria-hidden="true"></div>

          {/* Copy */}
          <div className="relative z-10 lg:col-span-8 p-4 sm:p-6 lg:py-5 lg:pl-8 lg:pr-4 flex flex-col justify-center gap-2.5">
            {/* Primary keywords: fresh cow milk, dairy, home delivery, Islamabad, Rawalpindi */}
            <h1 className="hero-title font-serif text-[1.45rem] leading-[1.2] sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight">
              Fresh Cow Milk &amp; Dairy{' '}
              <span className="block text-brand-yellow">Home Delivery in Islamabad &amp; Rawalpindi</span>
            </h1>

            <p className="hidden sm:block text-sm text-farm-100/90 leading-relaxed max-w-2xl">
              Order <strong className="font-semibold text-white">pure, lab-tested cow milk</strong>, fresh dahi,{' '}
              <strong className="font-semibold text-white">desi eggs</strong> and{' '}
              <strong className="font-semibold text-white">pure desi ghee</strong> online, delivered farm fresh to your door.{' '}
              <a
                href={WHATSAPP_ORDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-yellow underline underline-offset-2 hover:text-white whitespace-nowrap"
              >
                WhatsApp {SOCIAL_LINKS.phoneDisplay}
              </a>
            </p>

            {/* Trust points: one swipeable line on phones */}
            <ul className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap lg:flex-nowrap">
              {trustPoints.map(({ icon: Icon, label, href }, i) => {
                const content = (
                  <>
                    <Icon className="w-3.5 h-3.5 text-brand-yellow shrink-0" aria-hidden="true" />
                    {label}
                  </>
                );
                const chip =
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-semibold whitespace-nowrap';
                return (
                  <li
                    key={label}
                    className="hero-rise shrink-0"
                    style={{ '--hero-delay': `${200 + i * 80}ms` } as React.CSSProperties}
                  >
                    {href ? (
                      <a href={href} className={`${chip} hover:bg-white/20 transition-colors`}>
                        {content}
                      </a>
                    ) : (
                      <span className={chip}>{content}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Farm visual (wide screens): cow + milk, dahi, desi eggs, desi ghee */}
          <div className="hidden lg:block relative lg:col-span-4">
            <Image
              src={MARKETPLACE_HERO_IMAGE}
              alt="Jersey dairy cow at the Farm Fresh farm that supplies pure cow milk in Islamabad"
              fill
              quality={60}
              className="object-cover object-[center_40%] hero-settle"
              sizes="34vw"
            />
            {/* Blend the photo into the banner */}
            <div className="absolute inset-0 bg-gradient-to-r from-farm-900 via-farm-900/30 to-transparent" aria-hidden="true"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-farm-950/70 via-transparent to-transparent" aria-hidden="true"></div>

            <span className="animate-float absolute top-3 right-3 inline-flex items-center gap-1.5 bg-white/95 text-earth-900 px-2.5 py-1 rounded-full shadow-md text-[11px] font-mono font-bold">
              <Leaf className="w-3.5 h-3.5 text-farm-600" aria-hidden="true" />
              Fresh from local farms
            </span>

            <ul className="absolute bottom-3 right-3 left-6 flex justify-end gap-1.5">
              {FARM_STAPLES.map((staple, i) => (
                <li
                  key={staple.key}
                  className="hero-rise"
                  style={{ '--hero-delay': `${300 + i * 90}ms` } as React.CSSProperties}
                >
                  <Link
                    href={stapleHref(staple, categoryGroups)}
                    className="group block w-[4.25rem] text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow rounded-xl"
                  >
                    <span className="relative block w-[4.25rem] h-[4.25rem] rounded-xl overflow-hidden border-2 border-white/90 shadow-lg transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1 group-hover:scale-105">
                      <Image src={staple.image} alt={staple.alt} fill quality={60} sizes="80px" className="object-cover" />
                    </span>
                    <span className="block mt-1 text-[10px] font-bold leading-tight text-white drop-shadow">{staple.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
