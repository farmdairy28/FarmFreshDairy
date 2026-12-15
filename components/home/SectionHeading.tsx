import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SplitWords } from '@/components/motion/SplitWords';

/** Shared heading row for the homepage marketplace sections (scroll-revealed). */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  id,
  badge,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: { href: string; label: string };
  id?: string;
  /** Optional element shown next to the eyebrow (e.g. a live indicator). */
  badge?: React.ReactNode;
}) {
  return (
    <div data-reveal="blur" className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 md:mb-12">
      <div className="space-y-3 max-w-2xl">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            {eyebrow}
          </span>
          {badge}
        </div>
        <h2 id={id} className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-earth-900">
          <SplitWords text={title} />
        </h2>
        {description && <p className="text-earth-600 text-sm sm:text-base leading-relaxed">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex items-center gap-2 self-start md:self-auto pl-5 pr-4 py-2.5 rounded-full border border-farm-300 bg-white/80 text-sm font-semibold text-farm-800 hover:bg-farm-800 hover:text-white hover:border-farm-800 hover:shadow-md transition-all duration-300 group shrink-0"
        >
          {action.label}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
