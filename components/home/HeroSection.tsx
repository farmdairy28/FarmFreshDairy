import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, LayoutGrid, MapPin, ShoppingBasket, Sparkles, Truck, Wallet, Leaf } from 'lucide-react';
import { CategoryGroup, MARKETPLACE_HERO_IMAGE } from '@/lib/marketplace';
import { SOCIAL_LINKS } from '@/lib/constants';

const WHATSAPP_ORDER_URL = `https://wa.me/92${SOCIAL_LINKS.phoneRaw.replace(/^0/, '')}?text=${encodeURIComponent(
  'Hello Farm Fresh, I would like to place an order.'
)}`;

function describeCategories(groups: CategoryGroup[]): string {
  const names = groups.map((g) => g.category.name);
  if (names.length === 0) return 'fresh farm products';
  if (names.length === 1) return names[0];
  if (names.length <= 3) return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${names.slice(0, 3).join(', ')} and more`;
}

export function HeroSection({
  categoryGroups,
  productCount,
}: {
  categoryGroups: CategoryGroup[];
  productCount: number;
}) {
  const categoryCount = categoryGroups.length;
  const quickCategories = categoryGroups.slice(0, 4);

  const stats = [
    categoryCount > 0 && { icon: LayoutGrid, value: `${categoryCount}`, label: categoryCount === 1 ? 'Category' : 'Categories' },
    productCount > 0 && { icon: ShoppingBasket, value: `${productCount}`, label: productCount === 1 ? 'Farm Product' : 'Farm Products' },
    { icon: Truck, value: 'Free', label: 'Delivery Zones' },
    { icon: Wallet, value: 'COD', label: 'Cash on Delivery' },
  ].filter(Boolean) as Array<{ icon: typeof Truck; value: string; label: string }>;

  return (
    <section className="relative pt-36 pb-16 md:pt-44 md:pb-24 bg-gradient-to-b from-farm-50 via-white to-cream-200 overflow-hidden">
      {/* Decorative glows */}
      <div className="absolute top-24 right-0 w-96 h-96 bg-farm-300/25 rounded-full blur-3xl pointer-events-none" aria-hidden="true"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-100/70 rounded-full blur-3xl pointer-events-none" aria-hidden="true"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">

          {/* Copy */}
          <div className="lg:col-span-7 space-y-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-farm-800 text-white text-xs font-mono font-bold tracking-wider uppercase shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-brand-yellow" aria-hidden="true" />
                Farm Fresh Marketplace
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-mono font-bold border border-emerald-300/80">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                FREE Delivery: Shahzad Town, I-8 &amp; I-9
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-extrabold text-earth-900 tracking-tight leading-[1.1]">
              The whole farm,{' '}
              <span className="relative inline-block text-farm-700 sm:block sm:w-fit">
                delivered to your door.
                <span className="absolute left-0 -bottom-1 h-2 w-full rounded-full bg-brand-yellow/60 -z-10" aria-hidden="true"></span>
              </span>
            </h1>

            <p className="text-earth-600 text-base sm:text-lg leading-relaxed max-w-2xl">
              Shop {describeCategories(categoryGroups)} in one place. Sourced from trusted farms, checked for quality,
              and delivered across Islamabad &amp; Rawalpindi.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white font-bold text-sm transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                <ShoppingBasket className="w-4 h-4 text-brand-yellow" aria-hidden="true" />
                Shop Now
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-farm-50 text-farm-900 font-bold text-sm border-2 border-farm-700 transition-all hover:-translate-y-0.5"
              >
                Explore Categories
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            <p className="text-xs text-earth-600">
              Prefer to order by chat?{' '}
              <a
                href={WHATSAPP_ORDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
              >
                Order on WhatsApp ({SOCIAL_LINKS.phoneDisplay})
              </a>
            </p>

            {/* Marketplace stats (counts come from the live catalogue) */}
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {stats.map(({ icon: Icon, value, label }) => (
                <li key={label} className="p-3 rounded-2xl bg-white/90 border border-farm-200 shadow-xs flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-farm-100 text-farm-800 flex items-center justify-center shrink-0">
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

          {/* Visual */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-float border-4 border-white bg-farm-100">
              <Image
                src={MARKETPLACE_HERO_IMAGE}
                alt="Fresh farm milk in glass bottles"
                fill
                priority
                quality={60}
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-farm-950/75 via-farm-950/10 to-transparent" aria-hidden="true"></div>

              <div className="absolute top-5 left-5 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-md border border-farm-200 flex items-center gap-2">
                <Leaf className="w-4 h-4 text-farm-600" aria-hidden="true" />
                <span className="text-xs font-mono font-bold text-earth-900">Fresh from local farms</span>
              </div>

              {quickCategories.length > 0 && (
                <div className="absolute bottom-5 left-5 right-5 p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-farm-200 shadow-lg">
                  <div className="text-[11px] font-mono uppercase font-bold tracking-wider text-farm-800 mb-3">
                    Shop by aisle
                  </div>
                  <ul className="grid grid-cols-2 gap-2">
                    {quickCategories.map((group) => (
                      <li key={group.category.id}>
                        <Link
                          href={group.href}
                          className="group flex items-center gap-2 p-1.5 pr-2 rounded-xl hover:bg-farm-50 transition-colors"
                        >
                          <span className="relative w-9 h-9 rounded-lg overflow-hidden bg-farm-100 shrink-0">
                            <Image src={group.image} alt="" fill className="object-cover" sizes="36px" />
                          </span>
                          <span className="text-xs font-semibold text-earth-900 leading-tight line-clamp-2 group-hover:text-farm-800">
                            {group.category.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
