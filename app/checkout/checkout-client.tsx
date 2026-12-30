'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ShieldCheck, ArrowRight, AlertCircle, Gift } from 'lucide-react';
import { cartLineKey, useCart } from '@/lib/context/cart-context';
import { linePrice } from '@/lib/sizes';
import { DeliveryRegion, Order } from '@/lib/types';
import { submitOrderAction } from '@/app/actions/orders';
import { getActiveRewardAction } from '@/app/actions/spin';
import type { ActiveReward } from '@/lib/spin/prizes';
import { isFreeDeliveryArea } from '@/lib/constants';

export function CheckoutClient({ regions }: { regions: DeliveryRegion[] }) {
  const router = useRouter();
  const { items, cartSubtotal, clearCart } = useCart();

  const [billingPlan, setBillingPlan] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const [formData, setFormData] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    delivery_address: '',
    city: 'Islamabad',
    area_name: regions[0]?.areas[0]?.name || 'Shahzad Town (FREE Doorstep Delivery)',
    delivery_slot: 'Morning',
    delivery_notes: '',
  });

  const isFreeDelivery = isFreeDeliveryArea(formData.area_name);
  const currentDeliveryFee = isFreeDelivery ? 0 : 0; // Rider charges are collected by rider on delivery for other areas
  // Spin & Win reward won on this browser; the order action checks it again (once per phone number).
  const [reward, setReward] = useState<ActiveReward | null>(null);
  useEffect(() => {
    let cancelled = false;
    getActiveRewardAction()
      .then((r) => {
        if (!cancelled) setReward(r);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const rewardDiscount = reward?.kind === 'discount' ? Math.min(reward.amount || 0, cartSubtotal) : 0;
  const rewardFreeDelivery = reward?.kind === 'free_delivery';
  const totalPayable = cartSubtotal - rewardDiscount;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const paymentMethodLabel =
    billingPlan === 'monthly'
      ? 'Permanent Customer (Monthly Billing)'
      : billingPlan === 'weekly'
      ? 'Permanent Customer (Weekly Billing)'
      : 'Cash on Delivery (Daily)';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const orderPayload = {
        // Only ids, sizes and counts: the server looks every price up again
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          sizeId: item.size?.id ?? null,
          amount: item.size?.amount ?? null,
        })),
        customer_name: formData.customer_name,
        customer_email: formData.customer_email,
        customer_phone: formData.customer_phone,
        delivery_address: formData.delivery_address,
        city: formData.city,
        area_name: formData.area_name,
        delivery_slot: formData.delivery_slot,
        delivery_notes: formData.delivery_notes,
        payment_method: paymentMethodLabel,
      };

      const result = await submitOrderAction(orderPayload);

      if (result.success && result.order) {
        try {
          sessionStorage.setItem('ffd_last_order', JSON.stringify(result.order));
        } catch (storageErr) {
          console.warn('sessionStorage cache failed', storageErr);
        }

        clearCart();
        router.push(`/checkout/success?order=${encodeURIComponent(result.order.order_number)}`);
      } else {
        setIsSubmitting(false);
        setErrorMessage(result.error || 'Failed to place order. Please try again.');
      }
    } catch (err: any) {
      console.error('Order checkout error:', err);
      setIsSubmitting(false);
      setErrorMessage(err?.message || 'An unexpected error occurred during checkout.');
    }
  };

  if (items.length === 0) {
    return (
      <div className="hero-rise text-center py-20 surface-meadow rounded-3xl border border-earth-200 space-y-4 max-w-lg mx-auto">
        <h2 className="font-serif text-2xl font-bold text-earth-900">
          No items to checkout
        </h2>
        <p className="text-earth-600 text-sm">
          Please add fresh dairy products to your cart before proceeding.
        </p>
        <Link
          href="/products"
          className="sheen inline-block px-8 py-3.5 rounded-full bg-farm-700 hover:bg-farm-800 text-cream-100 font-bold text-xs uppercase transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <>
      {isSubmitting && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-earth-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="animate-badge-pop surface-meadow text-earth-900 rounded-3xl p-8 max-w-sm w-full mx-auto shadow-2xl border border-farm-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-full border-4 border-farm-200 border-t-farm-700 animate-spin mx-auto"></div>
            <h2 className="font-serif text-2xl font-bold text-earth-900">
              Confirming Your Order...
            </h2>
            <p className="text-earth-600 text-xs leading-relaxed">
              Dispatching order details to our farm desk and preparing your receipt.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

      {/* Form Fields */}
      <div className="lg:col-span-7 space-y-6">
        {errorMessage && (
          <div role="alert" className="hero-rise p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="hero-rise p-6 sm:p-8 rounded-3xl surface-mint border border-farm-200/70 shadow-soft transition-shadow duration-500 focus-within:shadow-[0_18px_40px_-14px_rgba(8,72,36,0.22)] focus-within:border-farm-300 space-y-6" style={{ '--hero-delay': '150ms' } as React.CSSProperties}>
          <h2 className="font-serif text-2xl font-bold text-earth-900">
            1. Contact Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                placeholder="Ahmed Khan"
                className="w-full px-4 py-3 rounded-2xl bg-cream-100 border border-earth-300 text-earth-900 text-sm transition-all duration-300 hover:border-farm-400 focus:outline-none focus:ring-2 focus:ring-farm-600 focus:bg-white focus:shadow-soft"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={formData.customer_phone}
                onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                placeholder="+92 300 1234567"
                className="w-full px-4 py-3 rounded-2xl bg-cream-100 border border-earth-300 text-earth-900 text-sm transition-all duration-300 hover:border-farm-400 focus:outline-none focus:ring-2 focus:ring-farm-600 focus:bg-white focus:shadow-soft"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
              Email Address (Optional)
            </label>
            <input
              type="email"
              value={formData.customer_email}
              onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
              placeholder="ahmed@example.com (optional)"
              className="w-full px-4 py-3 rounded-2xl bg-white border border-earth-300 text-earth-900 text-sm transition-all duration-300 hover:border-farm-400 focus:outline-none focus:ring-2 focus:ring-farm-600 focus:bg-white focus:shadow-soft"
            />
          </div>
        </div>

        <div className="hero-rise p-6 sm:p-8 rounded-3xl surface-sky border border-sky-100 shadow-soft transition-shadow duration-500 focus-within:shadow-[0_18px_40px_-14px_rgba(8,72,36,0.22)] focus-within:border-farm-300 space-y-6" style={{ '--hero-delay': '240ms' } as React.CSSProperties}>
          <h2 className="font-serif text-2xl font-bold text-earth-900">
            2. Delivery Address
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
                City
              </label>
              <input
                type="text"
                disabled
                value={formData.city}
                className="w-full px-4 py-3 rounded-2xl bg-earth-200/60 border border-earth-300 text-earth-800 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
                Delivery Area *
              </label>
              <select
                value={formData.area_name}
                onChange={(e) => setFormData({ ...formData, area_name: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-earth-300 text-earth-900 text-sm transition-all duration-300 hover:border-farm-400 focus:outline-none focus:ring-2 focus:ring-farm-600 focus:bg-white focus:shadow-soft"
              >
                {regions.map((reg) => (
                  <optgroup key={reg.id} label={reg.name}>
                    {reg.areas.map((area) => {
                      const isFree = isFreeDeliveryArea(area.name);
                      return (
                        <option key={area.id} value={area.name}>
                          {area.name} — {isFree ? 'FREE Doorstep Delivery' : 'Delivered via Rider (Rider charges apply)'}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          {/* Delivery Slot Selection: Morning or Evening (No Timing) */}
          <div>
            <label className="block text-xs font-mono uppercase text-earth-600 mb-2 font-semibold">
              Delivery Slot *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, delivery_slot: 'Morning' })}
                className={`p-4 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-2 ${
                  formData.delivery_slot === 'Morning'
                    ? 'bg-emerald-50/90 border-emerald-600 shadow-sm ring-2 ring-emerald-500/20'
                    : 'surface-card border-earth-200 hover:border-farm-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">☀️</span>
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    formData.delivery_slot === 'Morning' ? 'border-emerald-600 bg-emerald-600' : 'border-earth-300'
                  }`}>
                    {formData.delivery_slot === 'Morning' && <span className="animate-badge-pop w-1.5 h-1.5 rounded-full bg-white"></span>}
                  </span>
                </div>
                <div>
                  <div className="font-serif font-bold text-sm text-earth-900">Morning Delivery</div>
                  <div className="text-[11px] text-earth-500 font-medium">Fresh morning dispatch</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, delivery_slot: 'Evening' })}
                className={`p-4 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-2 ${
                  formData.delivery_slot === 'Evening'
                    ? 'bg-emerald-50/90 border-emerald-600 shadow-sm ring-2 ring-emerald-500/20'
                    : 'surface-card border-earth-200 hover:border-farm-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">🌙</span>
                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    formData.delivery_slot === 'Evening' ? 'border-emerald-600 bg-emerald-600' : 'border-earth-300'
                  }`}>
                    {formData.delivery_slot === 'Evening' && <span className="animate-badge-pop w-1.5 h-1.5 rounded-full bg-white"></span>}
                  </span>
                </div>
                <div>
                  <div className="font-serif font-bold text-sm text-earth-900">Evening Delivery</div>
                  <div className="text-[11px] text-earth-500 font-medium">Fresh evening dispatch</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
              Complete Street Address *
            </label>
            <textarea
              rows={3}
              required
              value={formData.delivery_address}
              onChange={(e) => setFormData({ ...formData, delivery_address: e.target.value })}
              placeholder="House #, Street #, Sector/Block, Landmark"
              className="w-full px-4 py-3 rounded-2xl bg-white border border-earth-300 text-earth-900 text-sm transition-all duration-300 hover:border-farm-400 focus:outline-none focus:ring-2 focus:ring-farm-600 focus:bg-white focus:shadow-soft"
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-earth-600 mb-1 font-semibold">
              Special Delivery Notes (Optional)
            </label>
            <input
              type="text"
              value={formData.delivery_notes}
              onChange={(e) => setFormData({ ...formData, delivery_notes: e.target.value })}
              placeholder="e.g. Leave bottle at gate or ring bell"
              className="w-full px-4 py-3 rounded-2xl bg-white border border-earth-300 text-earth-900 text-sm transition-all duration-300 hover:border-farm-400 focus:outline-none focus:ring-2 focus:ring-farm-600 focus:bg-white focus:shadow-soft"
            />
          </div>
        </div>

        <div className="hero-rise p-6 sm:p-8 rounded-3xl surface-butter border border-gold-100 shadow-soft transition-shadow duration-500 focus-within:shadow-[0_18px_40px_-14px_rgba(8,72,36,0.22)] focus-within:border-farm-300 space-y-4" style={{ '--hero-delay': '330ms' } as React.CSSProperties}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="font-serif text-2xl font-bold text-earth-900">
              3. Payment &amp; Customer Plan
            </h2>
            <span className="text-[11px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 self-start sm:self-auto">
              Choose Billing Cycle
            </span>
          </div>

          <p className="text-xs text-earth-600">
            Select your preferred billing cycle. Permanent customers enjoy uninterrupted daily morning/evening milk supply with consolidated weekly or monthly settlements.
          </p>

          <div className="space-y-3 pt-1">
            {/* 1. Daily COD */}
            <button
              type="button"
              onClick={() => setBillingPlan('daily')}
              className={`w-full p-4 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] flex items-start justify-between gap-3 ${
                billingPlan === 'daily'
                  ? 'bg-emerald-50/90 border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm'
                  : 'surface-card border-earth-200 hover:border-farm-300'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl mt-0.5">🚚</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif font-bold text-sm text-earth-900">
                      Daily Order (Cash on Delivery)
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-earth-100 text-earth-700">
                      Pay Per Delivery
                    </span>
                  </div>
                  <div className="text-xs text-earth-600 mt-0.5">
                    Pay cash to the rider on each chilled milk delivery at your doorstep.
                  </div>
                </div>
              </div>
              <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center mt-0.5 ${
                billingPlan === 'daily' ? 'border-emerald-600 bg-emerald-600' : 'border-earth-300'
              }`}>
                {billingPlan === 'daily' && <span className="w-2 h-2 rounded-full bg-white"></span>}
              </span>
            </button>

            {/* 2. Permanent Customer - Weekly */}
            <button
              type="button"
              onClick={() => setBillingPlan('weekly')}
              className={`w-full p-4 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] flex items-start justify-between gap-3 ${
                billingPlan === 'weekly'
                  ? 'bg-emerald-50/90 border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm'
                  : 'surface-card border-earth-200 hover:border-farm-300'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl mt-0.5">📅</span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-serif font-bold text-sm text-earth-900">
                      Permanent Customer (Pay Weekly)
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Weekly Billing
                    </span>
                  </div>
                  <div className="text-xs text-earth-600 mt-0.5">
                    Guaranteed daily doorstep milk delivery. Hassle-free bill settled once every 7 days.
                  </div>
                </div>
              </div>
              <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center mt-0.5 ${
                billingPlan === 'weekly' ? 'border-emerald-600 bg-emerald-600' : 'border-earth-300'
              }`}>
                {billingPlan === 'weekly' && <span className="w-2 h-2 rounded-full bg-white"></span>}
              </span>
            </button>

            {/* 3. Permanent Customer - Monthly */}
            <button
              type="button"
              onClick={() => setBillingPlan('monthly')}
              className={`w-full p-4 rounded-2xl border text-left transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] flex items-start justify-between gap-3 ${
                billingPlan === 'monthly'
                  ? 'bg-emerald-50/90 border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm'
                  : 'surface-card border-earth-200 hover:border-farm-300'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl mt-0.5">👑</span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-serif font-bold text-sm text-earth-900">
                      Permanent Customer (Pay Monthly)
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                      Most Popular • Monthly Billing
                    </span>
                  </div>
                  <div className="text-xs text-earth-600 mt-0.5">
                    Dedicated daily doorstep milk supply for regular households. Consolidated monthly payment.
                  </div>
                </div>
              </div>
              <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center mt-0.5 ${
                billingPlan === 'monthly' ? 'border-emerald-600 bg-emerald-600' : 'border-earth-300'
              }`}>
                {billingPlan === 'monthly' && <span className="w-2 h-2 rounded-full bg-white"></span>}
              </span>
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-farm-50/90 border border-farm-200 text-xs text-farm-900 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Selected Plan:</strong> {paymentMethodLabel}
            </span>
          </div>
        </div>

      </div>

      {/* Order Summary Sidebar */}
      <div className="hero-rise lg:col-span-5 p-6 sm:p-8 rounded-3xl surface-meadow border border-farm-200 shadow-soft space-y-6 sticky top-32" style={{ '--hero-delay': '250ms' } as React.CSSProperties}>
        <h2 className="font-serif font-bold text-2xl text-earth-900">
          Order Items ({items.length})
        </h2>

        <div className="space-y-4 max-h-72 overflow-y-auto pr-2">
          {items.map((item) => {
            const { product, quantity, size } = item;
            const price = linePrice(item);
            return (
            <div key={cartLineKey(item)} className="group flex items-center justify-between gap-4 py-2 border-b border-earth-200/60">
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-xl bg-earth-200 overflow-hidden shrink-0">
                  <Image src={product.primary_image || ''} alt={product.name} fill className="object-cover transition-transform duration-700 group-hover:scale-110" />
                </div>
                <div>
                  <div className="font-serif font-bold text-sm text-earth-900 leading-tight">
                    {product.name}
                  </div>
                  <div className="text-xs text-earth-500 font-mono">
                    {size ? `${size.label} · ` : ''}
                    {quantity} × {product.currency || 'Rs.'} {price}
                  </div>
                </div>
              </div>

              <div className="font-serif font-bold text-sm text-farm-900">
                {product.currency || 'Rs.'} {price * quantity}
              </div>
            </div>
            );
          })}
        </div>

        <div className="space-y-2 text-sm border-t border-earth-300/60 pt-4">
          <div className="flex justify-between text-earth-600">
            <span>Estimated Subtotal</span>
            <span className="font-mono font-semibold">Rs. {cartSubtotal}</span>
          </div>
          {rewardDiscount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Spin &amp; Win discount</span>
              <span className="font-mono font-semibold">− Rs. {rewardDiscount}</span>
            </div>
          )}
          <div className="flex justify-between text-earth-600 items-center">
            <span>Delivery</span>
            {isFreeDelivery || rewardFreeDelivery ? (
              <span key="free" className="animate-badge-pop font-mono font-bold text-emerald-600 uppercase text-xs bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                FREE Delivery
              </span>
            ) : (
              <span key="rider" className="animate-badge-pop font-mono font-bold text-amber-900 text-xs bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
                Based on Rider (Payable on delivery)
              </span>
            )}
          </div>
          <div className="flex justify-between font-serif font-bold text-2xl text-earth-900 pt-3 border-t border-earth-300">
            <span>Total Payable</span>
            <span className="text-farm-700">Rs. {totalPayable} {isFreeDelivery || rewardFreeDelivery ? '' : '+ Rider Fee'}</span>
          </div>
        </div>

        {reward && (
          <div className="animate-badge-pop flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
            <Gift className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Spin &amp; Win reward: {reward.orderText}</strong>
              <br />
              Applied to this order automatically. One reward per phone number.
            </span>
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="sheen group w-full flex items-center justify-center gap-2.5 py-4 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-sm uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-xl enabled:hover:-translate-y-0.5 active:scale-[0.98]"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Placing Order...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                <span>Confirm Order</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </button>
        </div>

        <div className="text-center text-xs font-mono text-earth-500 space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-emerald-700 font-semibold">
            <span className="live-dot shrink-0" aria-hidden="true"></span>
            {isFreeDelivery
              ? 'Direct Doorstep Chilled Delivery (100% FREE in Shahzad Town, I-8 & I-9)'
              : 'Delivered via Rider (Rider charges payable to rider on delivery)'}
          </div>
          <div>Morning &amp; Evening Delivery Routes • Cash on Delivery</div>
        </div>
      </div>
    </form>
    </>
  );
}
