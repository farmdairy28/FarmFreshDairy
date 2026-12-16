import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { CategoryGroup } from '@/lib/marketplace';
import { SectionHeading } from './SectionHeading';

function productCountLabel(count: number): string {
  if (count === 0) return 'New stock coming soon';
  return `${count} ${count === 1 ? 'product' : 'products'}`;
}

/** "Browse Categories": every active category from the database, each linking to its listing. */
export function CategoryShowcase({
  categoryGroups,
  eyebrow = 'Browse the marketplace',
  title = 'Browse Categories',
  description = 'Every aisle of the farm in one place. Pick a category to see everything available in it.',
}: {
  categoryGroups: CategoryGroup[];
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  return (
    <section id="categories" className="skin skin-mint py-20 md:py-24 scroll-mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          action={{ href: '/products', label: 'View all products' }}
        />

        {categoryGroups.length === 0 ? (
          <div data-reveal="zoom" className="text-center py-16 rounded-3xl surface-meadow border border-earth-200 space-y-4">
            <p className="text-earth-700 font-serif text-lg">Our categories are being stocked right now.</p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Browse all products
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {categoryGroups.map(({ category, products, image, href }, i) => (
              <li key={category.id} data-reveal="zoom" style={{ '--reveal-i': i } as React.CSSProperties}>
                <Link
                  href={href}
                  className="group relative flex flex-col h-full rounded-3xl overflow-hidden surface-card border border-farm-200/80 shadow-soft hover:shadow-[0_24px_48px_-12px_rgba(8,72,36,0.25)] hover:-translate-y-2 hover:border-farm-400 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none focus-visible:ring-4 focus-visible:ring-farm-500/40"
                >
                  <div className="sheen relative aspect-[4/3] overflow-hidden bg-farm-100">
                    <Image
                      src={image}
                      alt={`${category.name} at Farm Fresh`}
                      fill
                      className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
                      sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-farm-950/60 via-transparent to-transparent" aria-hidden="true"></div>
                    <span className="absolute bottom-3 left-3 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-white bg-farm-900/70 backdrop-blur-sm px-2.5 py-1 rounded-full">
                      {productCountLabel(products.length)}
                    </span>
                    <span
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 text-farm-800 flex items-center justify-center shadow-md opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                      aria-hidden="true"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col gap-1.5">
                    <h3 className="font-serif text-base sm:text-xl font-bold text-earth-900 leading-snug group-hover:text-farm-800 transition-colors">
                      {category.name}
                    </h3>
                    {category.description && (
                      <p className="hidden sm:block text-earth-600 text-sm leading-relaxed line-clamp-2">{category.description}</p>
                    )}
                    <span className="mt-auto pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-farm-700">
                      Shop now
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
