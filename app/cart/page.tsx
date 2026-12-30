'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, Trash2, Minus, Plus, ArrowRight } from 'lucide-react';
import { cartLineKey, useCart } from '@/lib/context/cart-context';
import { lineName, linePrice } from '@/lib/sizes';

export default function CartPage() {
  const { items, removeFromCart, updateQuantity, cartSubtotal, cartCount } = useCart();

  return (
    <div className="skin skin-page pt-32 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-12 space-y-3">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-700 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            YOUR DAILY SELECTION
          </span>
          <h1 className="hero-title font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            Shopping Cart (<span key={cartCount} className="value-bump">{cartCount}</span>)
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="hero-rise text-center py-20 surface-meadow rounded-3xl border border-earth-200 space-y-4 max-w-xl mx-auto" style={{ '--hero-delay': '120ms' } as React.CSSProperties}>
            <div className="animate-float w-16 h-16 rounded-full bg-cream-100 text-earth-600 mx-auto flex items-center justify-center">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-earth-900">
              Your cart is currently empty
            </h2>
            <p className="text-earth-600 text-sm max-w-sm mx-auto">
              Add fresh farm whole milk, clay-pot dahi, or pure desi ghee to start your order.
            </p>
            <Link
              href="/products"
              className="sheen inline-block px-8 py-3.5 rounded-full bg-farm-700 hover:bg-farm-800 text-cream-100 font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Cart Items List */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item, idx) => {
                const { product, quantity, size } = item;
                const key = cartLineKey(item);
                const price = linePrice(item);
                return (
                <div
                  key={key}
                  className="hero-rise group p-6 rounded-3xl surface-card border border-earth-200 shadow-soft hover:border-farm-300 hover:shadow-[0_18px_40px_-14px_rgba(8,72,36,0.2)] transition-[border-color,background-color,box-shadow] duration-500 flex flex-col sm:flex-row items-center justify-between gap-6"
                  style={{ '--hero-delay': `${120 + Math.min(idx, 6) * 70}ms` } as React.CSSProperties}
                >
                  <div className="flex items-center gap-5 w-full sm:w-auto">
                    <div className="relative w-20 h-20 rounded-2xl bg-earth-200 overflow-hidden shrink-0">
                      <Image
                        src={product.primary_image || 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=200&q=80'}
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
                      />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-serif font-bold text-lg text-earth-900">
                        {product.name}
                      </h3>
                      <div className="text-xs font-mono text-earth-700">
                        {size
                          ? `${size.label} · ${product.currency || 'Rs.'} ${price} each`
                          : `${product.currency || 'Rs.'} ${price} / ${product.unit}${product.weight_volume ? ` (${product.weight_volume})` : ''}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-6 border-t sm:border-t-0 pt-4 sm:pt-0 border-earth-200">
                    <div className="flex items-center border border-earth-300 rounded-full bg-cream-100">
                      <button
                        onClick={() => updateQuantity(key, quantity - 1)}
                        className="p-2 rounded-full hover:text-farm-700 hover:bg-farm-100 active:scale-90 transition-all duration-200"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span key={quantity} className="value-bump px-4 font-mono font-bold text-sm text-earth-900">
                        {quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(key, quantity + 1)}
                        className="p-2 rounded-full hover:text-farm-700 hover:bg-farm-100 active:scale-90 transition-all duration-200"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-right">
                      <div key={quantity} className="value-bump font-serif font-bold text-xl text-farm-900">
                        {product.currency || 'Rs.'} {price * quantity}
                      </div>
                    </div>

                    <button
                      onClick={() => removeFromCart(key)}
                      className="p-2 rounded-full text-earth-600 hover:text-red-600 hover:bg-red-50 hover:rotate-12 active:scale-90 transition-all duration-200"
                      aria-label={`Remove ${lineName(product.name, size)} from cart`}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <div className="hero-rise lg:col-span-4 lg:sticky lg:top-32 p-8 rounded-3xl surface-meadow border border-farm-200/70 shadow-soft space-y-6" style={{ '--hero-delay': '200ms' } as React.CSSProperties}>
              <h2 className="font-serif font-bold text-2xl text-earth-900">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm border-t border-b border-earth-300/60 py-4">
                <div className="flex justify-between text-earth-600">
                  <span>Subtotal</span>
                  <span key={cartSubtotal} className="value-bump font-mono font-semibold">Rs. {cartSubtotal}</span>
                </div>
                <div className="flex justify-between text-earth-600 items-center">
                  <span>Delivery Fee</span>
                  <span className="font-mono font-bold text-farm-700 uppercase text-[10px] bg-farm-100/70 px-2 py-0.5 rounded border border-farm-200">
                    FREE in Shahzad Town
                  </span>
                </div>
                <div className="flex justify-between font-serif font-bold text-xl text-earth-900 pt-2 border-t border-earth-300/40">
                  <span>Total Payable</span>
                  <span key={cartSubtotal} className="value-bump text-farm-900">Rs. {cartSubtotal}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <Link
                  href="/checkout"
                  className="sheen group w-full flex items-center justify-center gap-2 py-4 rounded-full bg-farm-600 hover:bg-farm-700 text-white font-bold text-sm uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>

                <a
                  href={`https://wa.me/923109361932?text=${encodeURIComponent(
                    `🥛 *FARM FRESH DAIRY ORDER*\n━━━━━━━━━━━━━━━━━━━━\nI would like to order:\n${items.map((it, i) => `${i + 1}. *${lineName(it.product.name, it.size)}* (Qty: ${it.quantity}) = Rs. ${linePrice(it) * it.quantity}`).join('\n')}\n━━━━━━━━━━━━━━━━━━━━\n💰 *Total:* Rs. ${cartSubtotal}\n🚚 *Delivery:* FREE in Shahzad Town & Islamabad\n\nPlease confirm delivery!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sheen w-full flex items-center justify-center gap-2 py-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5"
                >
                  Order on WhatsApp (0310-9361932)
                </a>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
