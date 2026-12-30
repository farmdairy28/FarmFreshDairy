'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, X } from 'lucide-react';
import { useCart } from '@/lib/context/cart-context';

const TOAST_MS = 3500;

/**
 * "Added to cart" confirmation for quick-add buttons. It shows the product, the cart
 * total and shortcuts to the cart and checkout, then hides itself (paused on hover).
 * Phones: one compact row above the floating chat button. Desktop: top right, under the header.
 */
export function CartToast() {
  const { lastAdded, dismissLastAdded, cartCount, cartSubtotal, setIsCartOpen } = useCart();
  const [paused, setPaused] = useState(false);
  // Leaving the toast restarts the countdown, so the progress bar restarts with it.
  const [resumes, setResumes] = useState(0);

  useEffect(() => {
    if (!lastAdded || paused) return;
    const timer = setTimeout(dismissLastAdded, TOAST_MS);
    return () => clearTimeout(timer);
    // dismissLastAdded is recreated on every render; the toast restarts per add (lastAdded.at)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAdded?.at, paused]);

  if (!lastAdded) return null;
  const { product, quantity, size } = lastAdded;

  return (
    <div
      key={lastAdded.at}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setResumes((n) => n + 1);
      }}
      className="toast-in fixed z-[45] left-3 right-3 bottom-[5.25rem] sm:left-auto sm:right-6 sm:bottom-auto sm:top-28 sm:w-[23rem] rounded-2xl surface-meadow border border-farm-200 shadow-[0_24px_60px_-12px_rgba(8,72,36,0.35)] overflow-hidden"
    >
      <div className="p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3">
        <div className="relative w-11 h-11 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-earth-100 shrink-0">
          {product.primary_image && (
            <Image src={product.primary_image} alt="" fill sizes="56px" className="object-cover" />
          )}
          <span className="pop-in absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-farm-600 border-2 border-white flex items-center justify-center" aria-hidden="true">
            <Check className="w-3 h-3 text-white" strokeWidth={3.5} />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-farm-700">Added to cart</p>
          <p className="font-serif font-bold text-sm text-earth-900 truncate">
            {quantity > 1 ? `${quantity} × ` : ''}
            {product.name}
            {size ? ` (${size.label})` : ''}
          </p>
          <p className="text-xs text-earth-600">
            {cartCount} {cartCount === 1 ? 'item' : 'items'} · <span className="font-semibold text-farm-900">Rs. {cartSubtotal}</span>
          </p>
        </div>

        {/* Phones: a single action in the same row */}
        <button
          type="button"
          onClick={() => {
            dismissLastAdded();
            setIsCartOpen(true);
          }}
          className="sm:hidden shrink-0 h-10 px-3.5 rounded-xl bg-farm-700 active:bg-farm-800 text-white text-xs font-bold uppercase tracking-wider"
        >
          View cart
        </button>

        <button
          type="button"
          onClick={dismissLastAdded}
          className="self-start p-1.5 -mr-1 -mt-1 rounded-full text-earth-500 hover:text-earth-900 hover:bg-earth-100 transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="hidden sm:grid px-3.5 pb-3.5 grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            dismissLastAdded();
            setIsCartOpen(true);
          }}
          className="h-10 rounded-xl border-2 border-farm-700 text-farm-800 hover:bg-farm-50 text-xs font-bold uppercase tracking-wider transition-colors"
        >
          View cart
        </button>
        <Link
          href="/checkout"
          onClick={dismissLastAdded}
          className="sheen group h-10 rounded-xl bg-farm-700 hover:bg-farm-800 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          Checkout
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Time left before the toast hides */}
      <div
        key={resumes}
        className="toast-progress h-1 bg-gradient-to-r from-farm-500 to-brand-yellow"
        style={{ '--toast-ms': `${TOAST_MS}ms`, animationPlayState: paused ? 'paused' : 'running' } as React.CSSProperties}
        aria-hidden="true"
      ></div>
    </div>
  );
}
