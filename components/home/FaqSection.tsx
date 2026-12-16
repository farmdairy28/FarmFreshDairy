'use client';

import React, { useId, useState } from 'react';
import { ChevronDown, HelpCircle, PhoneCall, MessageCircle } from 'lucide-react';
import { DAIRY_FAQS, type FAQItem } from '@/lib/seo/faqs-dairy';
import { serializeJsonLd } from '@/lib/seo/site';

export function FaqSection({
  includeSchema = true,
  faqs = DAIRY_FAQS,
  title = 'Frequently Asked Questions',
  description = 'Everything you need to know about fresh cow milk home delivery, purity guarantees, and service sectors in Islamabad & Rawalpindi.',
  id,
}: {
  /** Emit FAQPage JSON-LD. Only one FAQ block per page should set this. */
  includeSchema?: boolean;
  faqs?: FAQItem[];
  title?: string;
  description?: string;
  id?: string;
} = {}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const panelPrefix = useId().replace(/:/g, '');

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <section id={id} className="cv-auto skin skin-mint py-20 border-t border-earth-200/80 scroll-mt-28">
      {/* Schema.org FAQPage Structured Data */}
      {includeSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
        />
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div data-reveal="blur" className="text-center space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-farm-100 text-farm-800 text-xs font-mono font-bold tracking-wider uppercase border border-farm-200">
            <HelpCircle className="w-3.5 h-3.5 text-farm-700" />
            Hyper-Local FAQs &amp; Delivery Guide
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-earth-900">
            {title}
          </h2>
          <p className="text-earth-600 text-sm sm:text-base max-w-2xl mx-auto">
            {description}
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? 'surface-meadow border-farm-500 shadow-sm'
                    : 'surface-card border-earth-200 hover:border-earth-300'
                }`}
              >
                <h3 className="m-0">
                <button
                  type="button"
                  id={`${panelPrefix}-q-${idx}`}
                  onClick={() => toggle(idx)}
                  className="w-full py-5 px-6 text-left flex items-center justify-between gap-4 focus:outline-hidden"
                  aria-expanded={isOpen}
                  aria-controls={`${panelPrefix}-a-${idx}`}
                >
                  <span className="font-serif font-bold text-base sm:text-lg text-earth-900 pr-2">
                    {faq.question}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen ? 'bg-farm-800 text-white rotate-180' : 'bg-earth-200/70 text-earth-700'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>
                </h3>

                {/* Always in the HTML so search and answer engines can read every answer. */}
                <div
                  id={`${panelPrefix}-a-${idx}`}
                  role="region"
                  aria-labelledby={`${panelPrefix}-q-${idx}`}
                  hidden={!isOpen}
                  className="px-6 pb-6 pt-1 text-earth-700 text-sm sm:text-base leading-relaxed border-t border-earth-100"
                >
                  {faq.answer}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Help Banner */}
        <div className="mt-12 p-6 sm:p-8 rounded-3xl bg-farm-900 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
          <div>
            <h3 className="font-serif text-xl font-bold text-white mb-1">
              Have a specific question about your sector?
            </h3>
            <p className="text-xs sm:text-sm text-sky-100">
              Our farm delivery desk is ready to assist you every morning and evening.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="https://wa.me/923109361932?text=Hello%20Farm%20Fresh%20Dairy%2C%20I%20have%20a%20question%20about%20milk%20delivery."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              WhatsApp Help
            </a>
            <a
              href="tel:03109361932"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-farm-800 hover:bg-farm-700 text-sky-100 hover:text-white text-xs font-semibold uppercase tracking-wider border border-farm-700 transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-sky-300" />
              0310 9361932
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
