'use client';

import React from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/lib/context/cart-context';

/**
 * One-tap add to cart, the way grocery / e-commerce stores do it:
 * "Add" puts one in the cart (with a toast, no drawer), then the button turns into a
 * − qty + stepper so the shopper can change the amount without leaving the page.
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
  const quantity = items.find((item) => item.product.id === product.id)?.quantity ?? 0;

  const isSmall = size === 'sm';
  const height = isSmall ? 'h-9' : 'h-10';

  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          addToCart(product, 1, { openDrawer: false });
        }}
        className={`sheen group/add inline-flex items-center justify-center gap-1.5 ${height} ${
          isSmall
            ? 'px-3.5 rounded-xl bg-white text-farm-800 border-2 border-farm-700 hover:bg-farm-700 hover:text-white shadow-md'
            : 'min-w-[5.5rem] px-4 sm:px-5 rounded-full bg-farm-800 hover:bg-farm-900 text-white shadow-sm hover:shadow-lg hover:-translate-y-0.5'
        } text-xs font-mono font-bold uppercase tracking-wider active:scale-90 transition-all duration-300 shrink-0 ${className}`}
        aria-label={`Add ${product.name} to cart`}
        title={`Add ${product.name} to cart`}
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
      aria-label={`${product.name} quantity in cart`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        type="button"
        onClick={() => updateQuantity(product.id, quantity - 1)}
        className={`${height} ${isSmall ? 'w-8' : 'w-9'} flex items-center justify-center hover:bg-farm-800 active:scale-90 transition-all duration-200`}
        aria-label={quantity === 1 ? `Remove ${product.name} from cart` : `Decrease ${product.name} quantity`}
      >
        <Minus className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
      </button>
      <span
        key={quantity}
        className={`value-bump ${isSmall ? 'min-w-[1.5rem]' : 'min-w-[1.75rem]'} text-center font-mono font-bold text-sm tabular-nums`}
        aria-live="polite"
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => updateQuantity(product.id, quantity + 1)}
        className={`${height} ${isSmall ? 'w-8' : 'w-9'} flex items-center justify-center hover:bg-farm-800 active:scale-90 transition-all duration-200`}
        aria-label={`Increase ${product.name} quantity`}
      >
        <Plus className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
      </button>
    </div>
  );
}
