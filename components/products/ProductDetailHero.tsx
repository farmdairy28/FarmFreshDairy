import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Truck, Clock, BadgePercent, MapPin } from 'lucide-react';
import { Product } from '@/lib/types';
import { BUSINESS } from '@/lib/seo/site';
import { categoryHref } from '@/lib/marketplace';
import { CITY_LOCATIONS, CITY_SLUGS, cityHref } from '@/lib/seo/locations';
import { SplitWords } from '@/components/motion/SplitWords';
import { ProductGallery } from '@/components/products/ProductGallery';
import { ProductDetailClient } from '@/app/products/[slug]/product-detail-client';
import { getSizeConfig } from '@/lib/sizes';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=1200&q=80';

const GUARANTEES = [
  { icon: ShieldCheck, title: '100% Pure', text: 'Zero Additives', surface: 'surface-mint border-farm-200/70' },
  { icon: Truck, title: 'Chilled Fleet', text: 'Doorstep Delivery', surface: 'surface-sky border-sky-100' },
  { icon: Clock, title: 'Fresh Delivery', text: 'Morning & Evening', surface: 'surface-butter border-gold-100' },
];

/** Top of the product page: framed photo gallery beside name, price panel, purchase box and guarantees. */
export function ProductDetailHero({ product }: { product: Product }) {
  const category = product.category && product.category.slug ? product.category : null;
  const inStock = product.stock > 0;
  // Products with sizes show "From Rs. X" (cheapest size) and the list of sizes
  const sizes = getSizeConfig(product);
  const fromPrice = sizes?.options.length ? Math.min(...sizes.options.map((o) => o.price)) : null;
  const sizeSummary = sizes
    ? [...sizes.options.map((o) => o.label), ...(sizes.custom ? [`Custom (Rs. ${product.price} per ${product.unit})`] : [])].join(' · ')
    : '';
  const compareAt = product.compare_at_price ?? 0;
  const hasDiscount = !sizes && compareAt > product.price;
  const discountDiff = hasDiscount ? compareAt - product.price : 0;
  const discountPct = hasDiscount ? Math.round((1 - product.price / compareAt) * 100) : 0;

  // Main photo first, then any extra photos (duplicates removed)
  const mainAlt = `${product.name}${category ? ` – ${category.name}` : ''}`;
  const galleryImages = [{ src: product.primary_image || FALLBACK_IMAGE, alt: mainAlt }];
  (product.images ?? []).forEach((img, i) => {
    const src = img.image_url || img.url;
    if (!src || galleryImages.some((g) => g.src === src)) return;
    galleryImages.push({ src, alt: img.alt_text && img.alt_text !== product.name ? img.alt_text : `${product.name} – photo ${i + 1}` });
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start mb-24">

      {/* Media Gallery (stays in view on wide screens while the details scroll) */}
      <div className="lg:col-span-6 lg:sticky lg:top-28">
        <ProductGallery
          images={galleryImages}
          badges={
            <>
              {product.category && (
                <span className="animate-badge-pop glass-chip absolute top-4 left-4 sm:top-5 sm:left-5 z-[2] text-farm-900 text-[11px] font-mono font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full">
                  {product.category.name}
                </span>
              )}
              {hasDiscount && (
                <span className="animate-badge-pop absolute top-4 right-4 sm:top-5 sm:right-5 z-[2] bg-brand-yellow text-farm-950 text-xs font-mono font-bold px-3.5 py-1.5 rounded-full shadow-[0_6px_16px_-6px_rgba(217,119,6,0.65)] ring-1 ring-white/50">
                  −{discountPct}%
                </span>
              )}
            </>
          }
        />
      </div>

      {/* Product Info & Interactive Client Form */}
      <div className="lg:col-span-6 space-y-7">
        <div className="space-y-4">
          <div className="hero-rise flex flex-wrap items-center gap-2.5">
            {category && (
              <Link
                href={categoryHref(category)}
                className="inline-flex items-center gap-2 text-[11px] font-mono uppercase font-bold tracking-[0.18em] text-farm-700 hover:text-farm-900 transition-colors"
              >
                <span className="w-6 h-px bg-gradient-to-r from-farm-600 to-brand-yellow" aria-hidden="true"></span>
                {category.name}
              </Link>
            )}
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono uppercase font-bold px-3 py-1 rounded-full border ${
                inStock ? 'text-farm-800 bg-farm-50 border-farm-200' : 'text-earth-600 bg-earth-100 border-earth-200'
              }`}
            >
              {inStock && <span className="live-dot !w-1.5 !h-1.5" aria-hidden="true"></span>}
              {inStock ? 'In Stock Daily' : 'Out of Stock'}
            </span>
            {product.sku && <span className="ml-auto text-[11px] font-mono text-earth-400">SKU: {product.sku}</span>}
          </div>

          <h1 className="words-in font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-earth-900 leading-tight">
            <SplitWords text={product.name} />
          </h1>

          {product.short_description && product.full_description && product.short_description !== product.full_description && (
            <p className="hero-rise text-earth-600 text-base sm:text-lg leading-relaxed" style={{ '--hero-delay': '80ms' } as React.CSSProperties}>
              {product.short_description}
            </p>
          )}
        </div>

        {/* Price panel */}
        <div
          className="hero-rise relative overflow-hidden rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-white via-farm-50/70 to-gold-100/60 border border-farm-200/80 shadow-[0_14px_36px_-22px_rgba(8,72,36,0.45)]"
          style={{ '--hero-delay': '120ms' } as React.CSSProperties}
        >
          <span className="pointer-events-none absolute -top-16 -right-10 w-44 h-44 rounded-full bg-brand-yellow/20 blur-2xl" aria-hidden="true"></span>
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-earth-500 mb-1">Price</div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="inline-flex items-baseline gap-1 text-farm-950">
                  {fromPrice !== null && <span className="text-sm font-semibold text-earth-600 mr-1">From</span>}
                  <span className="text-base font-bold text-farm-700">Rs.</span>
                  <span className="font-serif text-4xl sm:text-5xl font-bold tracking-tight tabular-nums">{fromPrice ?? product.price}</span>
                </span>
                {hasDiscount && (
                  <span className="text-base text-earth-400 line-through font-mono">Rs. {product.compare_at_price}</span>
                )}
              </div>
              <div className="mt-1 text-xs text-earth-600 font-mono">
                {sizes ? (
                  sizeSummary
                ) : (
                  <>
                    per {product.unit}
                    {product.weight_volume ? ` · ${product.weight_volume}` : ''}
                  </>
                )}
              </div>
            </div>
            {hasDiscount && (
              <span className="inline-flex items-center gap-1.5 bg-farm-800 text-white text-xs font-mono font-bold px-3.5 py-2 rounded-2xl shadow-md">
                <BadgePercent className="w-4 h-4 text-brand-yellow" aria-hidden="true" />
                You save Rs. {discountDiff}
              </span>
            )}
          </div>
        </div>

        <p className="hero-rise text-earth-700 text-base leading-relaxed" style={{ '--hero-delay': '180ms' } as React.CSSProperties}>
          {product.full_description || product.short_description}
        </p>

        {/* Client Add to Cart Component */}
        <div className="hero-rise" style={{ '--hero-delay': '260ms' } as React.CSSProperties}>
          <ProductDetailClient product={product} />
        </div>

        {/* Delivery note */}
        <div
          className="hero-rise surface-sky flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl border border-sky-100 shadow-soft"
          style={{ '--hero-delay': '330ms' } as React.CSSProperties}
        >
          <span className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-farm-600 to-farm-800 text-brand-yellow flex items-center justify-center shadow-md">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="text-sm text-earth-700 leading-relaxed">
            Delivered to your door in{' '}
            {CITY_SLUGS.map((slug, i) => (
              <React.Fragment key={slug}>
                {i > 0 && ' and '}
                <Link href={cityHref(slug)} className="font-semibold text-farm-800 underline decoration-farm-300 underline-offset-2 hover:text-farm-900 hover:decoration-farm-600">
                  {CITY_LOCATIONS[slug].name}
                </Link>
              </React.Fragment>
            ))}
            . Free delivery in {BUSINESS.freeDeliveryZones.join(', ')}; cash on delivery.
          </p>
        </div>

        {/* Value Guarantees */}
        <div className="hero-rise grid grid-cols-1 sm:grid-cols-3 gap-3" style={{ '--hero-delay': '400ms' } as React.CSSProperties}>
          {GUARANTEES.map(({ icon: Icon, title, text, surface }) => (
            <div
              key={title}
              className={`group ${surface} p-4 rounded-2xl border flex items-center gap-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-farm-300 hover:shadow-[0_16px_32px_-18px_rgba(8,72,36,0.45)]`}
            >
              <span className="shrink-0 w-10 h-10 rounded-xl bg-white/90 border border-white shadow-sm text-farm-700 flex items-center justify-center transition-all duration-500 group-hover:bg-gradient-to-br group-hover:from-farm-600 group-hover:to-farm-800 group-hover:text-brand-yellow group-hover:border-transparent group-hover:rotate-[-6deg]">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="text-xs">
                <div className="font-bold text-earth-900">{title}</div>
                <div className="text-earth-600">{text}</div>
              </div>
            </div>
          ))}
        </div>

      </div>

    </div>
  );
}
