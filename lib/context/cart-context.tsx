'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '../types';
import { CartSize, lineKey, linePrice, MAX_LINE_QUANTITY } from '../sizes';

/** Stable id of a cart line (product + size). Use it for updateQuantity / removeFromCart. */
export function cartLineKey(item: Pick<CartItem, 'product' | 'size'>): string {
  return lineKey(item.product.id, item.size);
}

/** Drops malformed lines from storage (old versions, hand-edited storage). */
function sanitizeStoredCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((it: any) => {
    if (!it?.product?.id || typeof it.product.price !== 'number') return [];
    const quantity = Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(Number(it.quantity) || 1)));
    const s = it.size;
    const size: CartSize | null =
      s && typeof s.id === 'string' && Number.isFinite(s.amount) && Number.isFinite(s.price) && typeof s.label === 'string'
        ? { id: s.id, amount: s.amount, price: s.price, label: s.label }
        : null;
    return [{ product: it.product, quantity, ...(size ? { size } : {}) }];
  });
}

/** The most recent add, shown by the "Added to cart" toast. */
export interface LastAdded {
  product: Product;
  quantity: number;
  size?: CartSize | null;
  /** Changes on every add, so the toast restarts even for the same product. */
  at: number;
}

interface CartContextType {
  items: CartItem[];
  /**
   * Adds to the cart. By default the cart drawer opens; quick-add buttons pass
   * `{ openDrawer: false }` and get a toast instead, so shopping is not interrupted.
   */
  addToCart: (product: Product, quantity?: number, options?: { openDrawer?: boolean; size?: CartSize | null }) => void;
  lastAdded: LastAdded | null;
  dismissLastAdded: () => void;
  /** `key` is cartLineKey(item) (the product id for products without sizes). */
  removeFromCart: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<LastAdded | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const stored = localStorage.getItem('farm_fresh_cart') || localStorage.getItem('pure_pastures_cart');
      if (stored) {
        setItems(sanitizeStoredCart(JSON.parse(stored)));
      }
    } catch (e) {
      console.error('Failed to load cart from storage', e);
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      try {
        localStorage.setItem('farm_fresh_cart', JSON.stringify(items));
      } catch (e) {
        console.error('Failed to save cart to storage', e);
      }
    }
  }, [items, isMounted]);

  const addToCart = (
    product: Product,
    quantity: number = 1,
    options?: { openDrawer?: boolean; size?: CartSize | null }
  ) => {
    const size = options?.size || null;
    const key = lineKey(product.id, size);
    // Immutable update: the old code mutated the existing item, which counted the
    // quantity twice when React re-ran the updater (Strict Mode).
    setItems((prevItems) => {
      const existing = prevItems.find((item) => cartLineKey(item) === key);
      if (existing) {
        return prevItems.map((item) =>
          cartLineKey(item) === key
            ? { ...item, product, ...(size ? { size } : {}), quantity: Math.min(MAX_LINE_QUANTITY, item.quantity + quantity) }
            : item
        );
      }
      return [...prevItems, { product, quantity: Math.min(MAX_LINE_QUANTITY, quantity), ...(size ? { size } : {}) }];
    });
    if (options?.openDrawer === false) {
      setLastAdded({ product, quantity, size, at: Date.now() });
    } else {
      setIsCartOpen(true);
    }
  };

  const dismissLastAdded = () => setLastAdded(null);

  const removeFromCart = (key: string) => {
    setItems((prevItems) => prevItems.filter((item) => cartLineKey(item) !== key));
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(key);
      return;
    }
    const capped = Math.min(MAX_LINE_QUANTITY, Math.floor(quantity));
    setItems((prevItems) => prevItems.map((item) => (cartLineKey(item) === key ? { ...item, quantity: capped } : item)));
  };

  const clearCart = () => {
    setItems([]);
  };

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = items.reduce((sum, item) => sum + linePrice(item) * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        lastAdded,
        dismissLastAdded,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
