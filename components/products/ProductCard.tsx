'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';
import { Product } from '@/lib/types';
import { AddToCartControl } from './AddToCartControl';
import { TiltCard } from '@/components/motion/TiltCard';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80';

/**
 * `priority` = above-the-fold card (first in a listing): preloads the image instead of lazy-loading it, for a faster LCP.
 * `isNew` = recently added by the admin (decided on the server): shows a "New" badge.
 * `compact` = dense storefront card for the homepage (grocery-store style): square photo with the
 *   Add / quantity control floating on it, so a whole row fits on the first screen.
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
  const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const discountDiff = hasDiscount ? (product.compare_at_price as number) - product.price : null;
  const href = `/products/${product.slug}`;
  const alt = `${product.name}${product.category?.name ? ` - ${product.category.name}` : ''} | Farm Fresh Islamabad`;

  if (compact) {
    return (
      <TiltCard className="h-full rounded-2xl">
      <div data-product-card className="group h-full rounded-2xl bg-white border border-farm-200/90 hover:border-farm-400 shadow-xs hover:shadow-[0_18px_40px_-14px_rgba(8,72,36,0.28)] hover:-translate-y-1 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden flex flex-col">
        <div className="relative">
          <Link
            href={href}
            className={`sheen block relative aspect-square sm:aspect-[4/3] sm:max-h-[19rem] bg-earth-100 overflow-hidden ${imageLoaded ? '' : 'img-shimmer'}`}
            tabIndex={-1}
            aria-hidden="true"
          >
            <Image
              src={product.primary_image || FALLBACK_IMAGE}
              alt={alt}
              fill
              priority={priority}
              onLoad={() => setImageLoaded(true)}
              data-loaded={imageLoaded}
              className="img-reveal object-cover group-hover:scale-110 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 210px"
            />
          </Link>

          {/* Wrappers carry the positioning: .badge-shine / .sheen set position: relative themselves */}
          {isNew && (
            <span className="absolute top-2 left-2 z-[2] pointer-events-none">
              <span className="badge-shine inline-flex items-center gap-1 bg-farm-800 text-white text-[10px] font-mono uppercase font-bold tracking-wider px-2 py-0.5 rounded-full shadow-md">
                <Sparkles className="w-3 h-3 text-brand-yellow" aria-hidden="true" />
                New
              </span>
            </span>
          )}
          {discountDiff && (
            <span className="absolute top-2 right-2 z-[2] bg-brand-yellow text-farm-950 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shadow-md pointer-events-none">
              −Rs. {discountDiff}
            </span>
          )}

          <div className="absolute bottom-2 right-2 z-[3]">
            <AddToCartControl product={product} size="sm" />
          </div>
        </div>

        <div className="p-3 flex flex-col flex-1 gap-1">
          <span className="text-[10px] sm:text-[11px] font-mono uppercase text-earth-500 truncate">
            {product.weight_volume || `Per ${product.unit || 'unit'}`}
          </span>
          <Link href={href} className="block group-hover:text-farm-800 transition-colors">
            <h3 className="font-semibold text-sm text-earth-900 leading-snug line-clamp-2 min-h-[2.5rem]">{product.name}</h3>
          </Link>
          <div className="mt-auto flex items-baseline gap-1.5 flex-wrap">
            <span className="font-serif text-base sm:text-lg font-bold text-farm-950">Rs. {product.price}</span>
            {hasDiscount && (
              <span className="text-[11px] text-earth-500 line-through font-mono">Rs. {product.compare_at_price}</span>
            )}
            <span className="text-[10px] text-earth-600 font-mono">/ {product.unit || 'unit'}</span>
          </div>
        </div>
      </div>
      </TiltCard>
    );
  }

  return (
    <TiltCard className="h-full rounded-3xl" maxTilt={4}>
    <div data-product-card className="group rounded-3xl bg-white border border-farm-200/90 hover:border-farm-400 shadow-soft hover:shadow-[0_24px_48px_-12px_rgba(8,72,36,0.22)] hover:-translate-y-1.5 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden flex flex-col justify-between h-full">
      <div className="flex flex-col flex-1">
        {/* Product Image Link */}
        <Link href={href} className={`sheen block relative aspect-[4/3] max-h-[22rem] bg-earth-100 overflow-hidden ${imageLoaded ? '' : 'img-shimmer'}`}>
          <Image
            src={product.primary_image || FALLBACK_IMAGE}
            alt={alt}
            fill
            priority={priority}
            onLoad={() => setImageLoaded(true)}
            data-loaded={imageLoaded}
            className="img-reveal object-cover group-hover:scale-110 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-farm-950/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" aria-hidden="true"></span>
          {(product.category || isNew) && (
            <span className="absolute top-3.5 left-3.5 right-24 flex flex-col items-start gap-1.5 z-[2]">
              {isNew && (
                <span className="badge-shine animate-badge-pop inline-flex items-center gap-1 bg-farm-800 text-white text-[10px] font-mono uppercase font-bold tracking-wider px-2.5 py-1 rounded-full shadow-md">
                  <Sparkles className="w-3 h-3 text-brand-yellow" aria-hidden="true" />
                  New
                </span>
              )}
              {product.category && (
                <span className="max-w-full truncate bg-white/90 backdrop-blur-md text-farm-900 text-[10px] font-mono uppercase font-bold tracking-wider px-3 py-1 rounded-full border border-farm-200 shadow-xs">
                  {product.category.name}
                </span>
              )}
            </span>
          )}
          {discountDiff && (
            <span className="absolute top-3.5 right-3.5 z-[2] bg-brand-yellow text-farm-950 text-[10px] sm:text-[11px] font-mono font-bold px-3 py-1 rounded-full shadow-md border border-yellow-400/80">
              Save Rs. {discountDiff}
            </span>
          )}
        </Link>

        {/* Content Section */}
        <div className="p-5 sm:p-6 flex flex-col flex-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase text-earth-500 truncate">
              {product.weight_volume || `Per ${product.unit}`}
            </span>
            <span className="text-[10px] font-mono font-bold text-farm-800 bg-farm-100/90 border border-farm-200 px-2 py-0.5 rounded-full shrink-0">
              {product.stock > 0 ? 'In Stock Daily' : 'Out of Stock'}
            </span>
          </div>

          <Link href={href} className="block group-hover:text-farm-800 transition-colors">
            <h3 className="font-serif text-lg sm:text-xl font-bold text-earth-900 leading-snug line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <p className="text-earth-600 text-xs sm:text-sm line-clamp-2 min-h-[2.5rem] sm:min-h-[2.75rem] leading-relaxed">
            {product.short_description || product.description || 'Fresh from the farm, honest and unadulterated.'}
          </p>
        </div>
      </div>

      {/* Footer: price and Add / quantity control */}
      <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3.5 flex items-center justify-between gap-3 border-t border-earth-100 mt-auto bg-cream-50/50">
        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-serif text-xl sm:text-2xl font-bold text-farm-950">Rs. {product.price}</span>
            {hasDiscount && (
              <span className="text-xs text-earth-600 line-through font-mono">Rs. {product.compare_at_price}</span>
            )}
          </div>
          <span className="text-[10px] text-earth-700 font-mono">/ {product.unit || 'litre'}</span>
        </div>

        <AddToCartControl product={product} />
      </div>
    </div>
    </TiltCard>
  );
}
