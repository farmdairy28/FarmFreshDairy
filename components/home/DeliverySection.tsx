'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MapPin, Clock, ArrowRight, Check } from 'lucide-react';
import { DeliveryRegion } from '@/lib/types';
import { isFreeDeliveryArea } from '@/lib/constants';

const DEFAULT_DESCRIPTION =
  'We deliver temperature-controlled, chilled milk across Islamabad daily. Doorstep delivery is 100% FREE in Shahzad Town, I-8, and I-9 Sectors; all other sectors and areas across Islamabad are delivered via rider (charges as per rider).';

export function DeliverySection({
  regions,
  description = DEFAULT_DESCRIPTION,
}: {
  regions: DeliveryRegion[];
  /** Intro copy under the heading; defaults to the original delivery-page text. */
  description?: string;
}) {
  const [selectedRegionId, setSelectedRegionId] = useState<string>(
    regions[0]?.id || ''
  );

  const activeRegion = regions.find((r) => r.id === selectedRegionId) || regions[0];

  return (
    <section id="delivery" className="cv-auto skin skin-mint skin-drift py-20 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div data-reveal="blur" className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-farm-100 text-farm-800 text-xs font-mono font-semibold uppercase border border-farm-200">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            FREE IN SHAHZAD TOWN, I-8 &amp; I-9 · OTHER AREAS VIA RIDER
          </div>

          <h2 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            Where Should We Deliver?
          </h2>

          <p className="text-earth-600 text-base sm:text-lg">
            {description}
          </p>
        </div>

        {/* Region Selector Tabs */}
        <div data-reveal className="flex flex-wrap justify-center gap-2.5 sm:gap-3 mb-10">
          {regions.map((reg) => {
            const isSelected = reg.id === selectedRegionId;
            return (
              <button
                key={reg.id}
                onClick={() => setSelectedRegionId(reg.id)}
                className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-mono font-semibold uppercase tracking-wider transition-all border ${
                  isSelected
                    ? 'bg-farm-700 text-cream-100 border-farm-700 shadow-sm'
                    : 'bg-cream-100 text-earth-700 border-earth-300 hover:bg-cream-200'
                }`}
              >
                {reg.name}
              </button>
            );
          })}
        </div>

        {/* Selected Region Area Cards */}
        {activeRegion && (
          <div className="p-6 sm:p-8 rounded-3xl surface-meadow border border-earth-200 shadow-soft max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-earth-200 gap-4 mb-6">
              <div>
                <h3 className="font-serif text-2xl font-bold text-earth-900">
                  {activeRegion.name}
                </h3>
                <span className="text-xs font-mono text-farm-700">
                  {activeRegion.areas?.length || 0} Verified Delivery Routes
                </span>
              </div>
              
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-farm-100 text-farm-800 text-xs font-mono font-semibold shrink-0">
                <Clock className="w-4 h-4 text-farm-600" />
                Morning &amp; Evening Routes
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {activeRegion.areas?.map((area) => {
                const isFree = isFreeDeliveryArea(area.name);

                return (
                  <div
                    key={area.id}
                    className="p-3.5 sm:p-4 rounded-xl surface-card border border-earth-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Check className="w-4 h-4 text-farm-700 shrink-0" />
                      <span className="text-xs sm:text-sm font-medium text-earth-800 truncate">
                        {area.name}
                      </span>
                    </div>
                    {isFree ? (
                      <span className="text-[10px] font-mono uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold shrink-0">
                        Free Delivery
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono uppercase bg-amber-100/90 text-amber-900 px-2 py-0.5 rounded font-bold shrink-0">
                        Via Rider
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-8 mt-6 border-t border-earth-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-xs text-earth-500 font-mono text-center sm:text-left">
                Don&apos;t see your area listed? Contact our farm desk for custom morning delivery.
              </span>
              <Link
                href="/products"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-farm-700 hover:bg-farm-800 text-cream-100 font-semibold text-xs uppercase tracking-wider transition-colors shadow-sm shrink-0 text-center"
              >
                Schedule Delivery
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
