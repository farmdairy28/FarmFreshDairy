import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { absoluteUrl } from '@/lib/seo/site';
import { BreadcrumbsJsonLd } from './BreadcrumbsJsonLd';

export interface Crumb {
  name: string;
  /** Site-relative path, e.g. "/products". */
  href: string;
}

/**
 * Visible breadcrumb trail plus the matching BreadcrumbList JSON-LD, generated
 * from the same data so the markup always mirrors what visitors see.
 */
export function Breadcrumbs({ items, className = '' }: { items: Crumb[]; className?: string }) {
  return (
    <>
      <BreadcrumbsJsonLd items={items.map((c) => ({ name: c.name, item: absoluteUrl(c.href) }))} />
      <nav aria-label="Breadcrumb" className={`hero-rise ${className}`}>
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-earth-600">
          {items.map((crumb, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={crumb.href} className="flex items-center gap-1.5 min-w-0">
                {isLast ? (
                  <span aria-current="page" className="font-bold text-farm-900 truncate max-w-[16rem]">
                    {crumb.name}
                  </span>
                ) : (
                  <>
                    <Link href={crumb.href} className="inline-block py-1.5 hover:text-farm-800 transition-colors">
                      {crumb.name}
                    </Link>
                    <ChevronRight className="w-3.5 h-3.5 text-earth-400 shrink-0" aria-hidden="true" />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
