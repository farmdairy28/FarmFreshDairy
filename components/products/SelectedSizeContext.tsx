'use client';

import React, { createContext, useContext, useState } from 'react';
import type { CartSize } from '@/lib/sizes';

/**
 * The size picked in the purchase box (ProductDetailClient), shared with the price panel above
 * the description so both always show the same size and price.
 */
interface SelectedSizeValue {
  size: CartSize | null;
  setSize: (size: CartSize | null) => void;
}

const SelectedSizeContext = createContext<SelectedSizeValue | null>(null);

export function SelectedSizeProvider({ initial, children }: { initial: CartSize | null; children: React.ReactNode }) {
  const [size, setSize] = useState<CartSize | null>(initial);
  return <SelectedSizeContext.Provider value={{ size, setSize }}>{children}</SelectedSizeContext.Provider>;
}

/** Null outside a provider (the purchase box then works on its own). */
export function useSelectedSize(): SelectedSizeValue | null {
  return useContext(SelectedSizeContext);
}

/** "Rs. 4,500" */
export function rupees(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}
