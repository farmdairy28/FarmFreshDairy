'use client';

import React, { useEffect, useRef } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { Product } from '@/lib/types';
import { cartLineKey, useCart } from '@/lib/context/cart-context';
import { defaultSize } from '@/lib/sizes';
import { burstConfetti, flyToCart, spawnRipple } from '@/lib/motion/effects';

/**
 * One-tap add to cart, the way grocery / e-commerce stores do it:
 * "Add" puts one in the cart (with a toast, no drawer), then the button turns into a
 * − qty + stepper so the shopper can change the amount without leaving the page.
 *
 * Products with sizes (½ kg, 1 kg...) add their default size; the stepper changes that line.
 *
 * `size="sm"` is the compact pill used on homepage storefront cards (floats on the image);
 * `size="md"` is the footer button on regular product cards.
 */
export function AddToCartControl({
  product,
  size = 'md',
  className = '',
}: {
  product: Product;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const { items, addToCart, updateQuantity } = useCart();
  const packSize = defaultSize(product);
  const key = cartLineKey({ product, size: packSize });
  const quantity = items.find((item) => cartLineKey(item) === key)?.quantity ?? 0;
  const label = packSize ? `${product.name} (${packSize.label})` : product.name;

  // Direction of the last change, so the number rolls up (more) or down (fewer)
  const previous = useRef(quantity);
  const direction = quantity >= previous.current ? 'up' : 'down';
  useEffect(() => {
    previous.current = quantity;
  }, [quantity]);

  const isSmall = size === 'sm';
  const height = isSmall ? 'h-9' : 'h-10';

  if (quantity === 0) {
    return (
      <button
        type="button"
        onPointerDown={spawnRipple}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          burstConfetti(r.left + r.width / 2, r.top + r.height / 2);
          flyToCart(e.currentTarget);
          addToCart(product, 1, { openDrawer: false, size: packSize });
        }}
        className={`sheen group/add inline-flex items-center justify-center gap-1.5 ${height} ${
          isSmall
            ? 'px-3.5 rounded-xl bg-white text-farm-800 border-2 border-farm-700 hover:bg-farm-700 hover:text-white shadow-md'
            : 'min-w-[5.5rem] px-4 sm:px-5 rounded-full bg-farm-800 hover:bg-farm-900 text-white shadow-sm hover:shadow-lg hover:-translate-y-0.5'
        } text-xs font-mono font-bold uppercase tracking-wider active:scale-90 transition-all duration-300 shrink-0 ${className}`}
        aria-label={`Add ${label} to cart`}
        title={`Add ${label} to cart`}
      >
        {isSmall ? (
          <Plus className="w-4 h-4 transition-transform duration-300 group-hover/add:rotate-90" strokeWidth={3} aria-hidden="true" />
        ) : (
          <ShoppingBag className="w-3.5 h-3.5 text-brand-yellow fill-current" aria-hidden="true" />
        )}
        <span>Add</span>
      </button>
    );
  }

  return (
    <div
      className={`pop-in inline-flex items-center ${height} ${
        isSmall ? 'rounded-xl' : 'rounded-full'
      } bg-farm-700 text-white shadow-md overflow-hidden shrink-0 ${className}`}
      role="group"
      aria-label={`${label} quantity in cart`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        type="button"
        onPointerDown={spawnRipple}
        onClick={() => updateQuantity(key, quantity - 1)}
        className={`${height} ${isSmall ? 'w-8' : 'w-9'} relative overflow-hidden flex items-center justify-center hover:bg-farm-800 active:scale-90 transition-all duration-200`}
        aria-label={quantity === 1 ? `Remove ${label} from cart` : `Decrease ${label} quantity`}
      >
        <Minus className="relative z-[1] w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
      </button>
      <span
        key={quantity}
        className={`${direction === 'up' ? 'roll-up' : 'roll-down'} inline-block ${isSmall ? 'min-w-[1.5rem]' : 'min-w-[1.75rem]'} text-center font-mono font-bold text-sm tabular-nums`}
        aria-live="polite"
      >
        {quantity}
      </span>
      <button
        type="button"
        onPointerDown={spawnRipple}
        onClick={(e) => {
          flyToCart(e.currentTarget);
          updateQuantity(key, quantity + 1);
        }}
        className={`${height} ${isSmall ? 'w-8' : 'w-9'} relative overflow-hidden flex items-center justify-center hover:bg-farm-800 active:scale-90 transition-all duration-200`}
        aria-label={`Increase ${label} quantity`}
      >
        <Plus className="relative z-[1] w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
      </button>
    </div>
  );
}
