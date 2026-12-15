import React from 'react';
import Link from 'next/link';
import { ArrowRight, Bike, Clock, MapPin, Moon, Sun, Truck } from 'lucide-react';
import { DELIVERY_AREAS } from '@/lib/seo/deliveryAreas';
import { SectionHeading } from './SectionHeading';

const FREE_AREAS = DELIVERY_AREAS.filter((a) => a.deliveryType === 'Free Doorstep Delivery');

/** "Sector I-8 (I-8/1, I-8/2)" → "I-8/1, I-8/2"; otherwise the full area name. */
function coverage(name: string): string {
  const match = name.match(/\(([^)]+)\)/);
  return match ? match[1] : name;
}

/** Homepage band listing the free doorstep delivery areas, with rider delivery for the rest. */
export function FreeDeliveryAreas() {
  if (FREE_AREAS.length === 0) return null;

  return (
    <section
      id="free-delivery"
      aria-labelledby="free-delivery-heading"
      className="relative py-20 md:py-24 bg-gradient-to-b from-white via-farm-50/60 to-white border-t border-earth-200/70 scroll-mt-28 overflow-hidden"
    >
      <div className="absolute -top-20 left-1/3 w-[30rem] h-[30rem] rounded-full bg-emerald-200/25 blur-3xl pointer-events-none animate-drift-slow" aria-hidden="true"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="free-delivery-heading"
          eyebrow="Delivered free to your door"
          title="Free Delivery Areas"
          description="Doorstep delivery is 100% FREE in these areas, every morning and evening. All other areas of Islamabad & Rawalpindi are delivered via rider."
          action={{ href: '/delivery', label: 'All delivery areas' }}
          badge={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 border border-emerald-300/80 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-900">
              <Truck className="w-3 h-3" aria-hidden="true" />
              Rs. 0 delivery
            </span>
          }
        />

        {/* Animated delivery route */}
        <div className="relative h-8 mb-8 hidden md:block" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-farm-300"></div>
          <div className="delivery-route absolute top-0 left-0 h-8">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-farm-800 text-brand-yellow shadow-md">
              <Truck className="w-4 h-4" />
            </span>
          </div>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FREE_AREAS.map((area, i) => (
            <li key={area.slug} data-reveal style={{ '--reveal-i': i } as React.CSSProperties}>
              <Link
                href={`/areas/${area.slug}`}
                className="group relative flex flex-col h-full p-6 rounded-3xl bg-white border border-farm-200 shadow-soft hover:border-farm-400 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-12px_rgba(8,72,36,0.22)] transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none focus-visible:ring-4 focus-visible:ring-farm-500/40"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <span className="w-11 h-11 rounded-2xl bg-farm-800 text-brand-yellow flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]">
                    <MapPin className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="badge-shine inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm">
                    100% Free
                  </span>
                </div>

                <h3 className="font-serif text-xl font-bold text-earth-900 group-hover:text-farm-800 transition-colors">
                  {area.shortName}
                </h3>
                <p className="text-xs text-earth-600 mt-1 line-clamp-2">{coverage(area.name)}</p>

                <dl className="mt-4 space-y-1.5 text-xs text-earth-700">
                  <div className="flex items-center gap-2">
                    <Sun className="w-3.5 h-3.5 text-gold-500 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">Morning</dt>
                    <dd className="font-mono">{area.deliveryTimeMorning}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Moon className="w-3.5 h-3.5 text-farm-600 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">Evening</dt>
                    <dd className="font-mono">{area.deliveryTimeEvening}</dd>
                  </div>
                </dl>

                <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-farm-700">
                  Delivery details
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}

          {/* Everywhere else: rider delivery */}
          <li data-reveal style={{ '--reveal-i': FREE_AREAS.length } as React.CSSProperties}>
            <Link
              href="/delivery"
              className="group relative flex flex-col h-full p-6 rounded-3xl bg-farm-900 text-white border border-farm-700 shadow-soft hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-12px_rgba(3,38,18,0.5)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none focus-visible:ring-4 focus-visible:ring-farm-500/40"
            >
              <span className="w-11 h-11 rounded-2xl bg-white/10 text-brand-yellow flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
                <Bike className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-serif text-xl font-bold">Other Areas</h3>
              <p className="text-xs text-farm-200 mt-1 leading-relaxed">
                Bahria Town, DHA, G &amp; F sectors and the rest of Islamabad &amp; Rawalpindi are delivered via rider (charges as per rider).
              </p>
              <p className="mt-4 flex items-center gap-2 text-xs text-farm-100">
                <Clock className="w-3.5 h-3.5 text-brand-yellow shrink-0" aria-hidden="true" />
                Morning &amp; evening slots
              </p>
              <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-yellow">
                Check your area
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
