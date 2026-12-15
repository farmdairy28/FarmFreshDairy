import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, LayoutGrid, MapPin, ShoppingBasket, Sparkles, Truck, Wallet, Leaf } from 'lucide-react';
import { CategoryGroup, FARM_STAPLES, MARKETPLACE_HERO_IMAGE, stapleHref } from '@/lib/marketplace';
import { SOCIAL_LINKS } from '@/lib/constants';

const WHATSAPP_ORDER_URL = `https://wa.me/92${SOCIAL_LINKS.phoneRaw.replace(/^0/, '')}?text=${encodeURIComponent(
  'Hello Farm Fresh, I would like to place an order.'
)}`;

export function HeroSection({
  categoryGroups,
  productCount,
}: {
  categoryGroups: CategoryGroup[];
  productCount: number;
}) {
  const categoryCount = categoryGroups.length;

  const stats = [
    categoryCount > 0 && { icon: LayoutGrid, value: `${categoryCount}`, label: categoryCount === 1 ? 'Category' : 'Categories' },
    productCount > 0 && { icon: ShoppingBasket, value: `${productCount}`, label: productCount === 1 ? 'Farm Product' : 'Farm Products' },
    { icon: Truck, value: 'Free', label: 'Delivery Zones' },
    { icon: Wallet, value: 'COD', label: 'Cash on Delivery' },
  ].filter(Boolean) as Array<{ icon: typeof Truck; value: string; label: string }>;

  return (
    <section className="relative pt-36 pb-16 md:pt-44 md:pb-24 bg-gradient-to-b from-farm-50 via-white to-cream-200 overflow-hidden">
      {/* Decorative glows */}
      <div className="absolute top-24 right-0 w-96 h-96 bg-farm-300/25 rounded-full blur-3xl pointer-events-none animate-drift" aria-hidden="true"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-100/70 rounded-full blur-3xl pointer-events-none animate-drift-slow" aria-hidden="true"></div>
      {/* Faint dotted field texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35] [background-image:radial-gradient(rgba(11,83,44,0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]"
        aria-hidden="true"
      ></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">

          {/* Copy */}
          <div className="lg:col-span-7 space-y-7">
            <div className="hero-rise flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-farm-800 text-white text-xs font-mono font-bold tracking-wider uppercase shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-brand-yellow" aria-hidden="true" />
                Farm Fresh Dairy Products
              </span>
              <a
                href="#free-delivery"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-mono font-bold border border-emerald-300/80 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                FREE Delivery: Shahzad Town, I-8 &amp; I-9
              </a>
            </div>

            {/* Primary keywords: fresh cow milk, dairy products, home delivery, Islamabad, Rawalpindi */}
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold text-earth-900 tracking-tight leading-[1.15]">
              Fresh Cow Milk &amp; Dairy{' '}
              <span className="block text-farm-700 mt-1">
                <span className="hero-underline-bg box-decoration-clone">Home Delivery in Islamabad &amp; Rawalpindi</span>
              </span>
            </h1>

            <p className="hero-rise text-earth-600 text-base sm:text-lg leading-relaxed max-w-2xl" style={{ '--hero-delay': '120ms' } as React.CSSProperties}>
              Order <strong className="font-semibold text-earth-800">100% pure, lab-tested cow milk</strong>, fresh dahi,{' '}
              <strong className="font-semibold text-earth-800">desi eggs</strong> and{' '}
              <strong className="font-semibold text-earth-800">pure desi ghee</strong> online. Farm fresh with zero
              adulteration, delivered to your doorstep every morning and evening across{' '}
              <strong className="font-semibold text-earth-800">Islamabad &amp; Rawalpindi</strong>, with{' '}
              <span className="text-farm-800 font-medium">FREE home delivery in Shahzad Town, I-8 &amp; I-9</span>.
            </p>

            <div className="hero-rise flex flex-wrap items-center gap-3" style={{ '--hero-delay': '220ms' } as React.CSSProperties}>
              <Link
                href="/products"
                className="sheen group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white font-bold text-sm transition-all duration-300 shadow-md hover:shadow-[0_14px_30px_-8px_rgba(8,72,36,0.55)] hover:-translate-y-0.5"
              >
                <ShoppingBasket className="w-4 h-4 text-brand-yellow group-hover:-rotate-12 group-hover:scale-110 transition-transform duration-300" aria-hidden="true" />
                Order Fresh Milk
              </Link>
              <a
                href="#shop-by-category"
                className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-farm-50 text-farm-900 font-bold text-sm border-2 border-farm-700 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
              >
                Shop by Category
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
              </a>
            </div>

            <p className="hero-rise text-xs text-earth-600" style={{ '--hero-delay': '300ms' } as React.CSSProperties}>
              Prefer to order by chat?{' '}
              <a
                href={WHATSAPP_ORDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
              >
                Order milk on WhatsApp ({SOCIAL_LINKS.phoneDisplay})
              </a>
            </p>

            {/* Marketplace stats (counts come from the live catalogue) */}
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {stats.map(({ icon: Icon, value, label }, i) => (
                <li
                  key={label}
                  className="hero-rise group p-3 rounded-2xl bg-white/90 border border-farm-200 shadow-xs flex items-center gap-2.5 hover:border-farm-400 hover:shadow-md transition-[box-shadow,border-color] duration-300"
                  style={{ '--hero-delay': `${380 + i * 90}ms` } as React.CSSProperties}
                >
                  <div className="w-9 h-9 rounded-full bg-farm-100 text-farm-800 flex items-center justify-center shrink-0 group-hover:bg-farm-800 group-hover:text-brand-yellow transition-colors duration-300">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="leading-tight min-w-0">
                    <span className="block font-serif text-lg font-bold text-farm-950">{value}</span>
                    <span className="block text-[11px] text-earth-600 truncate">{label}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Visual: farm collage (cow + milk, dahi, desi eggs, desi ghee) */}
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-farm-300/40 via-transparent to-brand-yellow/30 blur-2xl pointer-events-none" aria-hidden="true"></div>
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-float border-4 border-white bg-white grid grid-cols-2 grid-rows-[1.7fr_1fr_1fr] gap-1.5">
              <div className="relative col-span-2 overflow-hidden rounded-t-[1.25rem] bg-farm-100">
                <Image
                  src={MARKETPLACE_HERO_IMAGE}
                  alt="Jersey dairy cow at the Farm Fresh farm that supplies pure cow milk in Islamabad"
                  fill
                  priority
                  quality={60}
                  className="object-cover object-[center_44%] hero-settle"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-farm-950/50 via-transparent to-transparent" aria-hidden="true"></div>
                <div className="animate-float absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-md border border-farm-200 flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-farm-600" aria-hidden="true" />
                  <span className="text-xs font-mono font-bold text-earth-900">Fresh from local farms</span>
                </div>
              </div>

              {FARM_STAPLES.map((staple, i) => (
                <Link
                  key={staple.key}
                  href={stapleHref(staple, categoryGroups)}
                  className={`hero-rise group relative overflow-hidden bg-farm-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-yellow ${
                    i === 2 ? 'rounded-bl-[1.25rem]' : i === 3 ? 'rounded-br-[1.25rem]' : ''
                  }`}
                  style={{ '--hero-delay': `${320 + i * 110}ms` } as React.CSSProperties}
                >
                  <Image
                    src={staple.image}
                    alt={staple.alt}
                    fill
                    quality={60}
                    className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
                    sizes="(max-width: 1024px) 50vw, 20vw"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-farm-950/80 via-farm-950/10 to-transparent group-hover:from-farm-900/85 transition-colors duration-500" aria-hidden="true"></span>
                  <span className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                    <span className="font-serif text-sm sm:text-base font-bold leading-tight drop-shadow">{staple.label}</span>
                    <span className="w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0 group-hover:bg-brand-yellow group-hover:text-farm-950 transition-colors duration-300" aria-hidden="true">
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-300" />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
