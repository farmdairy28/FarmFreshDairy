'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/lib/context/cart-context';
import { burstConfetti, spawnRipple } from '@/lib/motion/effects';
import {
  CartSize,
  CUSTOM_SIZE_ID,
  customSize,
  defaultSize,
  formatAmount,
  getSizeConfig,
  MAX_LINE_QUANTITY,
  optionSize,
  snapCustomAmount,
} from '@/lib/sizes';
import { rupees, useSelectedSize } from '@/components/products/SelectedSizeContext';

export function ProductDetailClient({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(addedTimer.current), []);
  const { addToCart } = useCart();

  // Sizes (½ kg, 1 kg, custom...). Prices shown here are checked again by the server at checkout.
  const config = useMemo(() => getSizeConfig(product), [product]);
  const initial = useMemo(() => defaultSize(product), [product]);
  const [sizeId, setSizeId] = useState<string | null>(initial?.id ?? null);
  const [customAmount, setCustomAmount] = useState<number>(config?.custom?.min ?? 1);
  const [customText, setCustomText] = useState<string>(String(config?.custom?.min ?? 1));

  const size: CartSize | null = useMemo(
    () =>
      !config
        ? null
        : sizeId === CUSTOM_SIZE_ID
          ? customSize(product, customAmount)
          : sizeId
            ? optionSize(product, sizeId)
            : null,
    [config, sizeId, customAmount, product]
  );

  // Keep the price panel above the description on the same size and price
  const setSharedSize = useSelectedSize()?.setSize;
  useEffect(() => {
    setSharedSize?.(size);
  }, [setSharedSize, size]);
  const unitPrice = size ? size.price : product.price;

  // Direction of the last change, so the number rolls up (more) or down (fewer)
  const previous = useRef(quantity);
  const direction = quantity >= previous.current ? 'up' : 'down';
  useEffect(() => {
    previous.current = quantity;
  }, [quantity]);

  const total = unitPrice * quantity;
  const stepBtn =
    'relative overflow-hidden w-11 h-11 rounded-full flex items-center justify-center text-farm-800 bg-farm-50 hover:bg-farm-700 hover:text-white active:scale-90 transition-all duration-200 disabled:opacity-40 disabled:hover:bg-farm-50 disabled:hover:text-farm-800';
  const smallStepBtn =
    'relative overflow-hidden w-9 h-9 rounded-full flex items-center justify-center text-farm-800 bg-white hover:bg-farm-700 hover:text-white active:scale-90 transition-all duration-200 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-farm-800';

  const rule = config?.custom ?? null;
  const setCustom = (value: number) => {
    if (!rule) return;
    const snapped = snapCustomAmount(rule, value);
    setCustomAmount(snapped);
    setCustomText(String(snapped));
  };
  const unitWord = (product.unit || '').toLowerCase() === 'dozen' ? 'dozen' : product.unit || 'unit';

  return (
    <div className="surface-meadow rounded-3xl p-4 sm:p-5 border border-farm-200/70 shadow-[0_18px_44px_-26px_rgba(8,72,36,0.5)] space-y-4">
      {config && (
        <div className="space-y-2.5">
          <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-earth-500">Choose size</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
            {config.options.map((o) => {
              const active = sizeId === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSizeId(o.id)}
                  className={`flex flex-col items-start min-w-[5.5rem] px-3.5 py-2 rounded-2xl border-2 text-left transition-all duration-200 active:scale-95 ${
                    active
                      ? 'border-farm-700 bg-farm-700 text-white shadow-md'
                      : 'border-farm-200 bg-white text-earth-900 hover:border-farm-500'
                  }`}
                >
                  <span className="font-bold text-sm leading-tight">{o.label}</span>
                  <span className={`text-xs font-mono ${active ? 'text-white/85' : 'text-farm-700'}`}>{rupees(o.price)}</span>
                </button>
              );
            })}
            {rule && (
              <button
                type="button"
                role="radio"
                aria-checked={sizeId === CUSTOM_SIZE_ID}
                onClick={() => setSizeId(CUSTOM_SIZE_ID)}
                className={`flex flex-col items-start min-w-[5.5rem] px-3.5 py-2 rounded-2xl border-2 border-dashed text-left transition-all duration-200 active:scale-95 ${
                  sizeId === CUSTOM_SIZE_ID
                    ? 'border-farm-700 bg-farm-700 text-white shadow-md'
                    : 'border-farm-300 bg-white text-earth-900 hover:border-farm-500'
                }`}
              >
                <span className="font-bold text-sm leading-tight">Custom</span>
                <span className={`text-xs font-mono ${sizeId === CUSTOM_SIZE_ID ? 'text-white/85' : 'text-farm-700'}`}>Your amount</span>
              </button>
            )}
          </div>

          {rule && sizeId === CUSTOM_SIZE_ID && (
            <div className="animate-badge-pop rounded-2xl bg-white/80 border border-farm-200 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustom(customAmount - rule.step)}
                  disabled={customAmount <= rule.min}
                  className={smallStepBtn}
                  aria-label="Less"
                >
                  <Minus className="relative z-[1] w-4 h-4" strokeWidth={2.5} />
                </button>
                <label className="flex items-center gap-2 rounded-full bg-farm-50 ring-1 ring-farm-200 px-3 h-9">
                  <span className="sr-only">Amount in {unitWord}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={rule.min}
                    max={rule.max}
                    step={rule.step}
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    onBlur={() => setCustom(Number(customText))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        setCustom(Number(customText));
                      }
                    }}
                    className="w-16 bg-transparent text-center font-mono font-bold text-earth-900 outline-none"
                  />
                  <span className="text-xs font-mono text-earth-600">{unitWord}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setCustom(customAmount + rule.step)}
                  disabled={customAmount >= rule.max}
                  className={smallStepBtn}
                  aria-label="More"
                >
                  <Plus className="relative z-[1] w-4 h-4" strokeWidth={2.5} />
                </button>
                <span className="ml-auto whitespace-nowrap text-sm font-bold text-farm-900">
                  {formatAmount(customAmount, product.unit, product.name)} = {size ? rupees(size.price) : '—'}
                </span>
              </div>
              <p className="text-[11px] text-earth-500 font-mono">
                From {formatAmount(rule.min, product.unit, product.name)} to {formatAmount(rule.max, product.unit, product.name)}, in steps of{' '}
                {formatAmount(rule.step, product.unit, product.name)} · {rupees(product.price)} per {unitWord}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-earth-500">{config ? 'Packs' : 'Quantity'}</span>
        <span className="text-xs font-mono text-earth-600">
          Total{' '}
          <span key={total} className="bump inline-block font-bold text-farm-900 text-sm">
            {rupees(total)}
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
            onClick={() => setQuantity((q) => Math.min(MAX_LINE_QUANTITY, q + 1))}
            disabled={quantity >= MAX_LINE_QUANTITY}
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
          disabled={Boolean(config) && !size}
          onClick={(e) => {
            if (config && !size) return;
            const r = e.currentTarget.getBoundingClientRect();
            burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 30);
            addToCart(product, quantity, { size });
            setJustAdded(true);
            clearTimeout(addedTimer.current);
            addedTimer.current = setTimeout(() => setJustAdded(false), 1800);
          }}
          className={`sheen w-full sm:w-auto sm:flex-1 shrink-0 inline-flex items-center justify-center gap-3 h-[3.25rem] px-6 sm:px-8 rounded-full text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-[0_14px_30px_-12px_rgba(8,72,36,0.7)] hover:shadow-[0_18px_36px_-12px_rgba(8,72,36,0.8)] hover:-translate-y-0.5 active:scale-95 text-center ring-1 ring-inset ring-white/15 disabled:opacity-50 ${
            justAdded ? 'bg-farm-600' : 'bg-gradient-to-r from-farm-800 via-farm-700 to-farm-600 hover:from-farm-900 hover:to-farm-700'
          }`}
        >
          {justAdded ? (
            <Check key="added" className="relative z-[1] w-4 h-4 shrink-0 text-brand-yellow animate-badge-pop" strokeWidth={3} aria-hidden="true" />
          ) : (
            <ShoppingBag key="bag" className="relative z-[1] w-4 h-4 shrink-0 text-brand-yellow" aria-hidden="true" />
          )}
          <span className="relative z-[1]" aria-live="polite">
            {justAdded
              ? `Added ${quantity}${size ? ` × ${size.label}` : ''} to cart`
              : `Add To Cart — ${rupees(total)}`}
          </span>
        </button>
      </div>
    </div>
  );
}
