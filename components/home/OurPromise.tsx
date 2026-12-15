'use client';

import React from 'react';
import { HomepagePromise } from '@/lib/types';

export function OurPromise({ data }: { data: HomepagePromise }) {
  return (
    <section className="skin skin-pearl skin-dots py-24 border-y border-earth-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          
          <span data-reveal="fade" className="inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            {data.eyebrow}
          </span>

          <h2 data-reveal="blur" className="font-serif text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-earth-900 leading-tight">
            {data.heading}
          </h2>

          <p data-reveal style={{ '--reveal-i': 1 } as React.CSSProperties} className="text-lg sm:text-xl md:text-2xl font-serif text-farm-800 font-medium">
            {data.subtitle}
          </p>

          <p data-reveal style={{ '--reveal-i': 2 } as React.CSSProperties} className="text-earth-600 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
            {data.description}
          </p>

          {/* Promise Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-earth-300/60">
            {data.stats.map((stat, idx) => (
              <div key={idx} data-reveal="zoom" style={{ '--reveal-i': idx } as React.CSSProperties}>
                <div className="group h-full p-6 rounded-2xl bg-cream-100/80 border border-earth-200/80 shadow-soft hover:-translate-y-1 hover:shadow-float hover:border-farm-300 transition-all duration-500">
                  <div className="font-serif text-4xl font-bold text-farm-800 mb-2 group-hover:scale-110 transition-transform duration-500">
                    {stat.number}
                  </div>
                  <div className="text-xs font-mono uppercase tracking-wider text-earth-600 font-medium">
                    {stat.label}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
