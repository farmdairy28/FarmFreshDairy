'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronDown, LayoutGrid } from 'lucide-react';
import { Product } from '@/lib/types';
import { ProductCard } from '@/components/products/ProductCard';

export interface StorefrontCategory {
  id: string;
  name: string;
  image: string;
  href: string;
  productIds: string[];
}

/** Cards shown before "Show more": two full rows on wide screens (6 per row). */
const PAGE_SIZE = 12;

/**
 * The homepage storefront: sits directly under the compact hero so products and their
 * Add buttons are on the first screen, like a grocery / e-commerce home page.
 * Category chips filter instantly on the page (no reload); the newest products come first,
 * so anything the admin adds shows up here straight away.
 */
export function HomeStorefront({
  products,
  categories,
  newIds,
  totalCount,
}: {
  /** Homepage-eligible products, newest first. */
  products: Product[];
  categories: StorefrontCategory[];
  newIds: string[];
  totalCount: number;
}) {
  const [active, setActive] = useState<string>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);
  // Becomes true after the first filter change: later grids fade in, the first paint does not.
  const [hasInteracted, setHasInteracted] = useState(false);

  const newSet = useMemo(() => new Set(newIds), [newIds]);
  const visibleCategories = categories.filter((c) => c.productIds.length > 0);

  const filtered = useMemo(() => {
    if (active === 'all') return products;
    const ids = new Set(categories.find((c) => c.id === active)?.productIds ?? []);
    return products.filter((p) => ids.has(p.id));
  }, [active, products, categories]);

  const shown = filtered.slice(0, limit);
  const remaining = filtered.length - shown.length;
  const activeCategory = categories.find((c) => c.id === active);

  const selectCategory = (id: string) => {
    setActive(id);
    setLimit(PAGE_SIZE);
    setHasInteracted(true);
  };

  return (
    <section id="shop" aria-labelledby="shop-heading" className="relative pt-4 sm:pt-5 pb-12 sm:pb-16 bg-cream-100 scroll-mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Title row */}
        <div className="flex items-end justify-between gap-4 mb-3">
          <div className="min-w-0">
            <h2 id="shop-heading" className="font-serif text-lg min-[380px]:text-xl sm:text-2xl font-bold text-earth-900 tracking-tight flex items-center gap-2.5 whitespace-nowrap">
              Shop Fresh Farm Products
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white border border-farm-200 text-[10px] font-mono font-bold uppercase tracking-wider text-farm-800">
                <span className="live-dot" aria-hidden="true"></span>
                Updated live
              </span>
            </h2>
            <p className="text-xs text-earth-600 mt-0.5 lg:hidden">
              Tap <strong className="font-semibold text-farm-800">+ Add</strong> to fill your cart<span className="hidden min-[400px]:inline">. Newest first</span>.
            </p>
          </div>
          <Link
            href="/products"
            className="group shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-farm-800 hover:text-farm-950"
          >
            View all{totalCount > 0 && <span className="hidden min-[400px]:inline">&nbsp;({totalCount})</span>}
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        {/* Category filter chips (scroll sideways on phones) */}
        {visibleCategories.length > 0 && (
          <div
            role="group"
            aria-label="Filter products by category"
            className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 mb-3 sm:mb-4"
          >
            <FilterChip active={active === 'all'} onClick={() => selectCategory('all')} label="All" count={products.length}>
              <span className="w-6 h-6 rounded-full bg-farm-100 text-farm-800 flex items-center justify-center" aria-hidden="true">
                <LayoutGrid className="w-3.5 h-3.5" />
              </span>
            </FilterChip>
            {visibleCategories.map((category) => (
              <FilterChip
                key={category.id}
                active={active === category.id}
                onClick={() => selectCategory(category.id)}
                label={category.name}
                count={category.productIds.length}
              >
                <span className="relative w-6 h-6 rounded-full overflow-hidden bg-earth-100 shrink-0" aria-hidden="true">
                  <Image src={category.image} alt="" fill sizes="24px" className="object-cover" />
                </span>
              </FilterChip>
            ))}
          </div>
        )}

        {/* Product grid */}
        {products.length === 0 ? (
          <div className="text-center py-12 rounded-3xl bg-white/80 border border-earth-200 space-y-4">
            <p className="text-earth-700 font-serif text-lg">Fresh products are being added to the marketplace. Check back soon.</p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Browse all products
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <ul key={active} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {shown.map((product, i) => (
                <li
                  key={product.id}
                  className={hasInteracted || i >= PAGE_SIZE ? 'card-in' : 'card-rise'}
                  style={{ '--rise-delay': `${Math.min(i % PAGE_SIZE, 11) * 40}ms` } as React.CSSProperties}
                >
                  <ProductCard product={product} compact isNew={newSet.has(product.id)} priority={i < 4} />
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              {remaining > 0 && (
                <button
                  type="button"
                  onClick={() => setLimit((n) => n + PAGE_SIZE)}
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border-2 border-farm-700 text-farm-800 hover:bg-farm-700 hover:text-white text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                >
                  Show {Math.min(remaining, PAGE_SIZE)} more
                  <ChevronDown className="w-4 h-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true" />
                </button>
              )}
              <Link
                href={activeCategory ? activeCategory.href : '/products'}
                className="sheen group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-farm-800 hover:bg-farm-900 text-white text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              >
                {activeCategory ? `All ${activeCategory.name}` : 'Browse the full shop'}
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3.5 h-9 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-300 active:scale-95 ${
        active
          ? 'bg-farm-800 border-farm-800 text-white shadow-md'
          : 'bg-white border-earth-200 text-earth-800 hover:border-farm-400 hover:text-farm-900 hover:-translate-y-0.5'
      }`}
    >
      {children}
      {label}
      <span className={`text-[10px] font-mono font-bold ${active ? 'text-brand-yellow' : 'text-earth-500'}`}>{count}</span>
    </button>
  );
}
