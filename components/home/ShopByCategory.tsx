import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { CategoryGroup, isHomepageEligible } from '@/lib/marketplace';
import { ProductCard } from '@/components/products/ProductCard';
import { adaptiveGridStyle } from '@/lib/ui/adaptive-grid';
import { SectionHeading } from './SectionHeading';

const PRODUCTS_PER_CATEGORY = 4;

/** "Shop by Category": products grouped under each category, with a View All link per group. */
export function ShopByCategory({
  categoryGroups,
  newIds,
}: {
  categoryGroups: CategoryGroup[];
  /** Products added recently (badged "New" on their cards). */
  newIds?: Set<string>;
}) {
  const rows = categoryGroups
    .map((group) => ({ ...group, shown: group.products.filter(isHomepageEligible).slice(0, PRODUCTS_PER_CATEGORY) }))
    .filter((row) => row.shown.length > 0);

  if (rows.length === 0) return null;

  return (
    <section id="shop-by-category" className="cv-auto skin skin-sky py-20 md:py-24 border-t border-earth-200/70 scroll-mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Fresh in every aisle"
          title="Shop by Category"
          description="A taste of what is in stock across the farm right now, grouped by category."
        />

        <div className="space-y-14 md:space-y-16">
          {rows.map(({ category, products, shown, image, href }) => (
            <section key={category.id} aria-labelledby={`cat-row-${category.id}`}>
              <div data-reveal="left" className="relative flex items-center justify-between gap-4 pb-4 mb-6 border-b border-earth-200">
                <span className="eyebrow-line absolute -bottom-px left-0 !w-24 !h-0.5" aria-hidden="true"></span>
                <div className="flex items-center gap-3 min-w-0">
                  <span className="relative w-11 h-11 rounded-2xl overflow-hidden bg-farm-100 border border-farm-200 shrink-0 ring-4 ring-farm-100/60">
                    <Image src={image} alt="" fill className="object-cover" sizes="44px" />
                  </span>
                  <div className="min-w-0">
                    <h3 id={`cat-row-${category.id}`} className="font-serif text-xl sm:text-2xl font-bold text-earth-900 truncate">
                      {category.name}
                    </h3>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-earth-600">
                      {products.length} {products.length === 1 ? 'product' : 'products'}
                    </p>
                  </div>
                </div>
                <Link
                  href={href}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-farm-300 bg-white hover:bg-farm-800 hover:text-white hover:border-farm-800 text-farm-800 text-xs font-bold transition-colors shrink-0 group"
                  aria-label={`View all ${category.name}`}
                >
                  View All
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </Link>
              </div>

              <ul className="reveal-row flex sm:grid [--grid-gap:1.25rem] lg:[--grid-gap:1.5rem] sm:[--card-min:15rem] lg:[--card-min:15.5rem] gap-[var(--grid-gap)] overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pt-2 pb-3 sm:pb-0 scrollbar-none" style={adaptiveGridStyle(shown.length)}>
                {shown.map((product, i) => (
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
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
