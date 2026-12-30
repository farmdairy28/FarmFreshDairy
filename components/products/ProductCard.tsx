'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';
import { Product } from '@/lib/types';
import { AddToCartControl } from './AddToCartControl';
import { defaultSize, getSizeConfig } from '@/lib/sizes';
import { TiltCard } from '@/components/motion/TiltCard';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80';

/** "Rs." set small beside a large serif amount. */
function Price({ amount, size }: { amount: number; size: 'sm' | 'lg' }) {
  return (
    <span className="inline-flex items-baseline gap-0.5 text-farm-950">
      <span className={`${size === 'lg' ? 'text-xs' : 'text-[10px] sm:text-[11px]'} font-bold text-farm-700`}>Rs.</span>
      <span className={`font-serif font-bold tracking-tight tabular-nums ${size === 'lg' ? 'text-2xl sm:text-[1.7rem]' : 'text-lg sm:text-xl'}`}>
        {amount}
      </span>
    </span>
  );
}

/**
 * `priority` = above-the-fold card (first in a listing): preloads the image instead of lazy-loading it, for a faster LCP.
 * `isNew` = recently added by the admin (decided on the server): shows a "New" badge.
 * `compact` = dense storefront card for the homepage (grocery-store style): square photo with the
 *   Add / quantity control floating on it, so a whole row fits on the first screen.
 * Look: `.card-lux` (gradient hairline border that lights up on hover) with a framed photo.
 */
export function ProductCard({
  product,
  priority = false,
  isNew = false,
  compact = false,
}: {
  product: Product;
  priority?: boolean;
  isNew?: boolean;
  compact?: boolean;
}) {
  // Photo sharpens in from a soft blur once loaded (shimmer behind it until then)
  const [imageLoaded, setImageLoaded] = useState(false);
  const compareAt = product.compare_at_price ?? 0;
  const hasDiscount = compareAt > product.price;
  const discountDiff = hasDiscount ? compareAt - product.price : null;
  const discountPct = hasDiscount ? Math.round((1 - product.price / compareAt) * 100) : 0;
  const inStock = product.stock > 0;
  const unit = product.unit || 'unit';
  // Products with sizes show the default size (what "Add" puts in the cart) and how many sizes exist
  const packSize = defaultSize(product);
  const sizeConfig = getSizeConfig(product);
  const sizeCount = sizeConfig?.options.length || 0;
  const shownPrice = packSize ? packSize.price : product.price;
  const perText = packSize ? packSize.label : unit;
  const sizeHint =
    packSize && (sizeCount > 1 || sizeConfig?.custom)
      ? `${sizeCount > 1 ? `${sizeCount} sizes` : packSize.label}${sizeConfig?.custom ? ' + custom' : ''}`
      : product.weight_volume || `Per ${unit}`;
  const href = `/products/${product.slug}`;
  const alt = `${product.name}${product.category?.name ? ` - ${product.category.name}` : ''} | Farm Fresh Islamabad`;

  const photo = (sizes: string) => (
    <Image
      src={product.primary_image || FALLBACK_IMAGE}
      alt={alt}
      fill
      priority={priority}
      onLoad={() => setImageLoaded(true)}
      data-loaded={imageLoaded}
      className="img-reveal object-cover group-hover:scale-110 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
      sizes={sizes}
    />
  );

  const newBadge = (
    <span className="badge-shine inline-flex items-center gap-1 bg-gradient-to-r from-farm-800 to-farm-600 text-white text-[10px] font-mono uppercase font-bold tracking-wider px-2 py-0.5 rounded-full shadow-[0_4px_12px_-4px_rgba(8,72,36,0.6)] ring-1 ring-white/30">
      <Sparkles className="w-3 h-3 text-brand-yellow" aria-hidden="true" />
      New
    </span>
  );

  if (compact) {
    return (
      <TiltCard className="h-full rounded-[1.25rem]">
        <div data-product-card className="card-lux group h-full rounded-[1.25rem] hover:-translate-y-1 overflow-hidden flex flex-col">
          {/* Framed photo */}
          <div className="relative p-1.5 sm:p-2 pb-0 sm:pb-0">
            <Link
              href={href}
              className={`sheen block relative aspect-square sm:aspect-[4/3] sm:max-h-[19rem] rounded-[0.9rem] card-photo-bg overflow-hidden ${imageLoaded ? '' : 'img-shimmer'}`}
              tabIndex={-1}
              aria-hidden="true"
            >
              {photo('(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 210px')}
              {/* Soft vignette so badges and the Add button read on any photo */}
              <span className="absolute inset-0 bg-gradient-to-t from-farm-950/25 via-transparent to-farm-950/10 pointer-events-none" aria-hidden="true"></span>
            </Link>

            {/* Wrappers carry the positioning: .badge-shine / .sheen set position: relative themselves */}
            {isNew && <span className="absolute top-3 left-3 sm:top-3.5 sm:left-3.5 z-[2] pointer-events-none">{newBadge}</span>}
            {discountDiff && (
              <span className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-[2] bg-brand-yellow text-farm-950 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shadow-[0_4px_12px_-4px_rgba(217,119,6,0.6)] ring-1 ring-white/50 pointer-events-none">
                −{discountPct}%
              </span>
            )}

            <div className="absolute bottom-2 right-3 sm:right-3.5 z-[3]">
              <AddToCartControl product={product} size="sm" />
            </div>
          </div>

          <div className="px-3 sm:px-3.5 pt-2.5 pb-3 flex flex-col flex-1 gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`shrink-0 w-1.5 h-1.5 rounded-full ${inStock ? 'bg-farm-500 shadow-[0_0_0_3px_rgba(34,197,94,0.18)]' : 'bg-earth-400'}`}
                aria-hidden="true"
              ></span>
              <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wide text-earth-500 truncate">
                {sizeHint}
              </span>
            </div>
            <Link href={href} className="block group-hover:text-farm-800 transition-colors">
              <h3 className="font-semibold text-sm text-earth-900 leading-snug line-clamp-2 min-h-[2.5rem]">{product.name}</h3>
            </Link>
            <div className="mt-auto pt-1 flex items-baseline gap-1.5 flex-wrap">
              <Price amount={shownPrice} size="sm" />
              {hasDiscount && !packSize && <span className="text-[11px] text-earth-400 line-through font-mono">Rs. {compareAt}</span>}
              <span className="text-[10px] text-earth-500 font-mono">/ {perText}</span>
            </div>
          </div>
        </div>
      </TiltCard>
    );
  }

  return (
    <TiltCard className="h-full rounded-[1.75rem]" maxTilt={4}>
      <div data-product-card className="card-lux group rounded-[1.75rem] hover:-translate-y-1.5 overflow-hidden flex flex-col justify-between h-full">
        <div className="flex flex-col flex-1">
          {/* Framed photo */}
          <div className="p-2.5 pb-0">
            <Link
              href={href}
              className={`sheen block relative aspect-[4/3] max-h-[22rem] rounded-[1.3rem] card-photo-bg overflow-hidden ${imageLoaded ? '' : 'img-shimmer'}`}
            >
              {photo('(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw')}
              <span className="absolute inset-0 bg-gradient-to-t from-farm-950/30 via-transparent to-farm-950/10 pointer-events-none" aria-hidden="true"></span>
              {(product.category || isNew) && (
                <span className="absolute top-3 left-3 right-24 flex flex-col items-start gap-1.5 z-[2]">
                  {isNew && <span className="animate-badge-pop">{newBadge}</span>}
                  {product.category && (
                    <span className="glass-chip max-w-full truncate text-farm-900 text-[10px] font-mono uppercase font-bold tracking-wider px-3 py-1 rounded-full">
                      {product.category.name}
                    </span>
                  )}
                </span>
              )}
              {discountDiff && (
                <span className="absolute top-3 right-3 z-[2] flex flex-col items-end gap-0.5 bg-brand-yellow text-farm-950 font-mono font-bold px-3 py-1 rounded-2xl shadow-[0_6px_16px_-6px_rgba(217,119,6,0.65)] ring-1 ring-white/50">
                  <span className="text-[11px] leading-tight">−{discountPct}%</span>
                  <span className="text-[9px] leading-tight opacity-80">Save Rs. {discountDiff}</span>
                </span>
              )}
            </Link>
          </div>

          {/* Content */}
          <div className="px-5 sm:px-6 pt-4 pb-4 flex flex-col flex-1 gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wide text-earth-500 truncate">
                {sizeHint}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full shrink-0 border ${
                  inStock ? 'text-farm-800 bg-farm-50 border-farm-200' : 'text-earth-600 bg-earth-100 border-earth-200'
                }`}
              >
                {inStock ? <span className="live-dot !w-1.5 !h-1.5" aria-hidden="true"></span> : null}
                {inStock ? 'In Stock Daily' : 'Out of Stock'}
              </span>
            </div>

            <Link href={href} className="block group-hover:text-farm-800 transition-colors">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-earth-900 leading-snug line-clamp-1">{product.name}</h3>
            </Link>

            <p className="text-earth-600 text-xs sm:text-sm line-clamp-2 min-h-[2.5rem] sm:min-h-[2.75rem] leading-relaxed">
              {product.short_description || product.description || 'Fresh from the farm, honest and unadulterated.'}
            </p>
          </div>
        </div>

        {/* Footer: price and Add / quantity control */}
        <div className="mt-auto">
          <div className="divider-fade mx-5 sm:mx-6" aria-hidden="true"></div>
          <div className="px-5 sm:px-6 pt-3.5 pb-5 sm:pb-6 flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <Price amount={shownPrice} size="lg" />
                {hasDiscount && !packSize && <span className="text-xs text-earth-400 line-through font-mono">Rs. {compareAt}</span>}
              </div>
              <span className="text-[10px] text-earth-500 font-mono">per {perText}</span>
            </div>

            <AddToCartControl product={product} />
          </div>
        </div>
      </div>
    </TiltCard>
  );
}
