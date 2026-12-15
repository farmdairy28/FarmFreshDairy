'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/lib/context/cart-context';
import { burstConfetti } from '@/lib/motion/effects';

export function ProductDetailClient({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(addedTimer.current), []);
  const { addToCart } = useCart();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
        {/* Quantity Controls */}
        <div className="flex items-center justify-between sm:justify-start border-2 border-earth-300 rounded-full bg-cream-100 p-1 shrink-0">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="p-2 rounded-full text-earth-700 hover:text-farm-800 hover:bg-farm-100 active:scale-90 transition-all duration-200"
            aria-label="Decrease quantity"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span key={quantity} className="animate-badge-pop px-5 font-serif font-bold text-lg text-earth-900 text-center min-w-[2.5rem]" aria-live="polite">
            {quantity}
          </span>
          <button
            onClick={() => setQuantity((q) => q + 1)}
            className="p-2 rounded-full text-earth-700 hover:text-farm-800 hover:bg-farm-100 active:scale-90 transition-all duration-200"
            aria-label="Increase quantity"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Add to Cart CTA */}
        <button
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 30);
            addToCart(product, quantity);
            setJustAdded(true);
            clearTimeout(addedTimer.current);
            addedTimer.current = setTimeout(() => setJustAdded(false), 1800);
          }}
          className={`sheen flex-1 inline-flex items-center justify-center gap-3 py-4 px-6 sm:px-8 rounded-full text-cream-100 font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5 active:scale-95 text-center ${
            justAdded ? 'bg-farm-600' : 'bg-farm-700 hover:bg-farm-800'
          }`}
        >
          {justAdded ? (
            <Check key="added" className="w-4 h-4 shrink-0 text-brand-yellow animate-badge-pop" strokeWidth={3} aria-hidden="true" />
          ) : (
            <ShoppingBag key="bag" className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {justAdded ? `Added ${quantity} to cart` : `Add To Cart — ${product.currency} ${product.price * quantity}`}
          </span>
        </button>
      </div>
    </div>
  );
}
