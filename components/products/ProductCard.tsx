'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, ShoppingBag, Sparkles } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/lib/context/cart-context';

/**
 * `priority` = above-the-fold card (first in a listing): preloads the image instead of lazy-loading it, for a faster LCP.
 * `isNew` = recently added by the admin (decided on the server): shows a "New" badge.
 */
export function ProductCard({
  product,
  priority = false,
  isNew = false,
}: {
  product: Product;
  priority?: boolean;
  isNew?: boolean;
}) {
  const { addToCart } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(addedTimer.current), []);

  const formattedPrice = `Rs. ${product.price}`;
  const formattedComparePrice = product.compare_at_price && product.compare_at_price > product.price
    ? `Rs. ${product.compare_at_price}`
    : null;
  const discountDiff = product.compare_at_price && product.compare_at_price > product.price
    ? product.compare_at_price - product.price
    : null;

  return (
    <div className="group rounded-3xl bg-white border border-farm-200/90 hover:border-farm-400 shadow-soft hover:shadow-[0_24px_48px_-12px_rgba(8,72,36,0.22)] hover:-translate-y-1.5 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden flex flex-col justify-between h-full">
      <div className="flex flex-col flex-1">
        {/* Product Image Link */}
        <Link
          href={`/products/${product.slug}`}
          className="sheen block relative aspect-[4/3] bg-earth-100 overflow-hidden"
        >
          <Image
            src={product.primary_image || 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80'}
            alt={`${product.name}${product.category?.name ? ` - ${product.category.name}` : ''} | Farm Fresh Islamabad`}
            fill
            priority={priority}
            className="object-cover group-hover:scale-110 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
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

          <Link href={`/products/${product.slug}`} className="block group-hover:text-farm-800 transition-colors">
            <h3 className="font-serif text-lg sm:text-xl font-bold text-earth-900 leading-snug line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <p className="text-earth-600 text-xs sm:text-sm line-clamp-2 min-h-[2.5rem] sm:min-h-[2.75rem] leading-relaxed">
            {product.short_description || product.description || 'Fresh from the farm, honest and unadulterated.'}
          </p>
        </div>
      </div>

      {/* Footer Price & Clean ADD Button Row */}
      <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3.5 flex items-center justify-between gap-3 border-t border-earth-100 mt-auto bg-cream-50/50">
        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-serif text-xl sm:text-2xl font-bold text-farm-950">
              {formattedPrice}
            </span>
            {formattedComparePrice && (
              <span className="text-xs text-earth-600 line-through font-mono">
                {formattedComparePrice}
              </span>
            )}
          </div>
          <span className="text-[10px] text-earth-700 font-mono">
            / {product.unit || 'litre'}
          </span>
        </div>

        <button
          onClick={(e) => {
            e.preventDefault();
            addToCart(product, 1);
            setJustAdded(true);
            clearTimeout(addedTimer.current);
            addedTimer.current = setTimeout(() => setJustAdded(false), 1600);
          }}
          className={`sheen inline-flex items-center justify-center gap-1.5 min-w-[5.5rem] px-4 sm:px-5 py-2.5 rounded-full active:scale-90 text-white text-xs font-mono font-bold uppercase tracking-wider transition-all duration-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5 shrink-0 ${
            justAdded ? 'bg-farm-600' : 'bg-farm-800 hover:bg-farm-900'
          }`}
          title={`Add ${product.name} to Cart`}
          aria-label={justAdded ? `${product.name} added to cart` : `Add ${product.name} to cart`}
        >
          {justAdded ? (
            <Check key="added" className="w-3.5 h-3.5 text-brand-yellow animate-badge-pop" strokeWidth={3} aria-hidden="true" />
          ) : (
            <ShoppingBag key="add" className="w-3.5 h-3.5 text-brand-yellow fill-current group-hover:rotate-[-8deg] transition-transform" aria-hidden="true" />
          )}
          <span>{justAdded ? 'Added' : 'ADD'}</span>
        </button>
      </div>
    </div>
  );
}
