import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Shared heading row for the homepage marketplace sections. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: { href: string; label: string };
  id?: string;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 md:mb-12">
      <div className="space-y-3 max-w-2xl">
        <span className="text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">{eyebrow}</span>
        <h2 id={id} className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-earth-900">
          {title}
        </h2>
        {description && <p className="text-earth-600 text-sm sm:text-base leading-relaxed">{description}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex items-center gap-2 self-start md:self-auto text-sm font-semibold text-farm-800 hover:text-farm-900 group shrink-0"
        >
          {action.label}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
