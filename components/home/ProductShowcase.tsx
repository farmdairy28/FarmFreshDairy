import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Product } from '@/lib/types';
import { ProductCard } from '@/components/products/ProductCard';
import { adaptiveGridStyle } from '@/lib/ui/adaptive-grid';
import { SectionHeading } from './SectionHeading';

/**
 * A titled product grid for the homepage (New Arrivals, Featured, Best Sellers, …).
 * On phones the row becomes a swipeable carousel; from `sm` up it is a grid.
 * Cards reveal with a stagger as the section scrolls into view.
 */
export function ProductShowcase({
  id,
  eyebrow,
  title,
  description,
  products,
  action = { href: '/products', label: 'View all products' },
  emptyMessage,
  className = 'bg-cream-100',
  newIds,
  badge,
  decorated = false,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  description?: string;
  products: Product[];
  action?: { href: string; label: string };
  emptyMessage?: string;
  className?: string;
  /** Products added recently (badged "New" on their cards). */
  newIds?: Set<string>;
  /** Shown beside the eyebrow, e.g. a live indicator. */
  badge?: React.ReactNode;
  /** Adds slowly drifting background glows. */
  decorated?: boolean;
}) {
  // Nothing to show and no empty message requested: omit the section entirely.
  if (products.length === 0 && !emptyMessage) return null;

  const headingId = id ? `${id}-heading` : undefined;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`relative py-20 md:py-24 border-t border-earth-200/70 scroll-mt-28 overflow-hidden ${className}`}
    >
      {decorated && (
        <>
          <div className="absolute -top-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-farm-300/20 blur-3xl pointer-events-none animate-drift" aria-hidden="true"></div>
          <div className="absolute -bottom-32 -left-24 w-[26rem] h-[26rem] rounded-full bg-gold-100/60 blur-3xl pointer-events-none animate-drift-slow" aria-hidden="true"></div>
        </>
      )}

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading id={headingId} eyebrow={eyebrow} title={title} description={description} action={action} badge={badge} />

        {products.length === 0 ? (
          <div data-reveal="zoom" className="text-center py-14 rounded-3xl bg-white/70 border border-earth-200 space-y-4">
            <p className="text-earth-700 font-serif text-lg">{emptyMessage}</p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Browse all products
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ul
            className="reveal-row flex sm:grid [--grid-gap:1.25rem] lg:[--grid-gap:1.5rem] sm:[--card-min:15rem] lg:[--card-min:15.5rem] gap-[var(--grid-gap)] overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pt-2 pb-3 sm:pb-0 scrollbar-none"
            style={adaptiveGridStyle(products.length)}
          >
            {products.map((product, i) => (
              <li
                key={product.id}
                data-reveal
                style={{ '--reveal-i': i } as React.CSSProperties}
                className="snap-start shrink-0 w-[80%] sm:w-auto"
              >
                <ProductCard product={product} isNew={newIds?.has(product.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
