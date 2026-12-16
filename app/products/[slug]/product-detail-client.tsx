'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/lib/context/cart-context';
import { burstConfetti, spawnRipple } from '@/lib/motion/effects';

export function ProductDetailClient({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(addedTimer.current), []);
  const { addToCart } = useCart();

  // Direction of the last change, so the number rolls up (more) or down (fewer)
  const previous = useRef(quantity);
  const direction = quantity >= previous.current ? 'up' : 'down';
  useEffect(() => {
    previous.current = quantity;
  }, [quantity]);

  const total = product.price * quantity;
  const stepBtn =
    'relative overflow-hidden w-11 h-11 rounded-full flex items-center justify-center text-farm-800 bg-farm-50 hover:bg-farm-700 hover:text-white active:scale-90 transition-all duration-200 disabled:opacity-40 disabled:hover:bg-farm-50 disabled:hover:text-farm-800';

  return (
    <div className="surface-meadow rounded-3xl p-4 sm:p-5 border border-farm-200/70 shadow-[0_18px_44px_-26px_rgba(8,72,36,0.5)] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-earth-500">Quantity</span>
        <span className="text-xs font-mono text-earth-600">
          Total{' '}
          <span key={total} className="bump inline-block font-bold text-farm-900 text-sm">
            Rs. {total}
          </span>
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
        {/* Quantity stepper */}
        <div className="flex items-center justify-between sm:justify-start gap-1 rounded-full surface-pill p-1 ring-1 ring-farm-200/80 shadow-[inset_0_1px_2px_rgba(3,38,18,0.06)] shrink-0">
          <button
            type="button"
            onPointerDown={spawnRipple}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className={stepBtn}
            aria-label="Decrease quantity"
          >
            <Minus className="relative z-[1] w-4 h-4" strokeWidth={2.5} />
          </button>
          <span className="overflow-hidden px-3 min-w-[3rem] text-center">
            <span
              key={quantity}
              className={`${direction === 'up' ? 'roll-up' : 'roll-down'} inline-block font-serif font-bold text-xl text-earth-900 tabular-nums`}
              aria-live="polite"
            >
              {quantity}
            </span>
          </span>
          <button
            type="button"
            onPointerDown={spawnRipple}
            onClick={() => setQuantity((q) => q + 1)}
            className={stepBtn}
            aria-label="Increase quantity"
          >
            <Plus className="relative z-[1] w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Add to Cart CTA */}
        <button
          type="button"
          onPointerDown={spawnRipple}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 30);
            addToCart(product, quantity);
            setJustAdded(true);
            clearTimeout(addedTimer.current);
            addedTimer.current = setTimeout(() => setJustAdded(false), 1800);
          }}
          className={`sheen w-full sm:w-auto sm:flex-1 shrink-0 inline-flex items-center justify-center gap-3 h-[3.25rem] px-6 sm:px-8 rounded-full text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-[0_14px_30px_-12px_rgba(8,72,36,0.7)] hover:shadow-[0_18px_36px_-12px_rgba(8,72,36,0.8)] hover:-translate-y-0.5 active:scale-95 text-center ring-1 ring-inset ring-white/15 ${
            justAdded ? 'bg-farm-600' : 'bg-gradient-to-r from-farm-800 via-farm-700 to-farm-600 hover:from-farm-900 hover:to-farm-700'
          }`}
        >
          {justAdded ? (
            <Check key="added" className="relative z-[1] w-4 h-4 shrink-0 text-brand-yellow animate-badge-pop" strokeWidth={3} aria-hidden="true" />
          ) : (
            <ShoppingBag key="bag" className="relative z-[1] w-4 h-4 shrink-0 text-brand-yellow" aria-hidden="true" />
          )}
          <span className="relative z-[1]" aria-live="polite">
            {justAdded ? `Added ${quantity} to cart` : `Add To Cart — ${product.currency || 'Rs.'} ${total}`}
          </span>
        </button>
      </div>
    </div>
  );
}
