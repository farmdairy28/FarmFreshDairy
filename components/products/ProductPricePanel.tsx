'use client';

import React from 'react';
import { BadgePercent } from 'lucide-react';
import { Product } from '@/lib/types';
import { getSizeConfig } from '@/lib/sizes';
import { rupees, useSelectedSize } from './SelectedSizeContext';

/**
 * Price box above the description. For products with sizes it follows the size picked in the
 * purchase box: "Rs. 4,500 for 1 kg", with the cheapest size underneath.
 */
export function ProductPricePanel({ product }: { product: Product }) {
  const selected = useSelectedSize()?.size ?? null;
  const sizes = getSizeConfig(product);

  const compareAt = product.compare_at_price ?? 0;
  const hasDiscount = !sizes && compareAt > product.price;
  const discountDiff = hasDiscount ? compareAt - product.price : 0;

  const prices = sizes ? sizes.options.map((o) => o.price) : [];
  const cheapest = prices.length > 0 ? Math.min(...prices) : null;
  const shownPrice = sizes && selected ? selected.price : product.price;

  let caption: React.ReactNode;
  if (sizes && selected) {
    const count = sizes.options.length + (sizes.custom ? 1 : 0);
    caption = (
      <>
        {count > 1 && cheapest !== null && selected.price !== cheapest && <>Sizes from {rupees(cheapest)} · </>}
        {sizes.options.length > 0 && <>{sizes.options.map((o) => o.label).join(', ')}</>}
        {sizes.custom && <>{sizes.options.length > 0 ? ' or ' : ''}any amount at {rupees(product.price)} per {product.unit}</>}
      </>
    );
  } else {
    caption = (
      <>
        per {product.unit}
        {product.weight_volume ? ` · ${product.weight_volume}` : ''}
      </>
    );
  }

  return (
    <div className="relative flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-earth-500 mb-1">Price</div>
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="inline-flex items-baseline gap-1 text-farm-950" aria-live="polite">
            <span className="text-base font-bold text-farm-700">Rs.</span>
            <span key={shownPrice} className="animate-badge-pop font-serif text-4xl sm:text-5xl font-bold tracking-tight tabular-nums">
              {shownPrice.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </span>
            {sizes && selected && (
              <span className="ml-1.5 text-base sm:text-lg font-semibold text-earth-700">for {selected.label}</span>
            )}
          </span>
          {hasDiscount && <span className="text-base text-earth-400 line-through font-mono">{rupees(compareAt)}</span>}
        </div>
        <div className="mt-1.5 text-[13px] text-earth-600">{caption}</div>
      </div>
      {hasDiscount && (
        <span className="inline-flex items-center gap-1.5 bg-farm-800 text-white text-xs font-mono font-bold px-3.5 py-2 rounded-2xl shadow-md">
          <BadgePercent className="w-4 h-4 text-brand-yellow" aria-hidden="true" />
          You save {rupees(discountDiff)}
        </span>
      )}
    </div>
  );
}
