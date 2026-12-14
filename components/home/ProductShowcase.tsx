import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Product } from '@/lib/types';
import { ProductCard } from '@/components/products/ProductCard';
import { SectionHeading } from './SectionHeading';

/**
 * A titled product grid for the homepage (Featured, Best Sellers, …).
 * On phones the row becomes a swipeable carousel; from `sm` up it is a grid.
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
}: {
  id?: string;
  eyebrow: string;
  title: string;
  description?: string;
  products: Product[];
  action?: { href: string; label: string };
  emptyMessage?: string;
  className?: string;
}) {
  // Nothing to show and no empty message requested: omit the section entirely.
  if (products.length === 0 && !emptyMessage) return null;

  const headingId = id ? `${id}-heading` : undefined;

  return (
    <section id={id} aria-labelledby={headingId} className={`py-20 md:py-24 border-t border-earth-200/70 scroll-mt-28 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading id={headingId} eyebrow={eyebrow} title={title} description={description} action={action} />

        {products.length === 0 ? (
          <div className="text-center py-14 rounded-3xl bg-white/70 border border-earth-200 space-y-4">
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
          <ul className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-3 sm:pb-0 scrollbar-none">
            {products.map((product) => (
              <li key={product.id} className="snap-start shrink-0 w-[80%] sm:w-auto">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
