import type { Product } from '@/lib/types';
import { formatAmount, getSizeConfig } from '@/lib/sizes';

/**
 * Live price facts for search snippets, price lists and structured data, built from the
 * product record (the same prices the shop and checkout charge). Nothing is hard-coded.
 */
export interface PriceSummary {
  low: number;
  high: number;
  /** Number of priced choices (sizes, plus one for "custom"). 1 for products sold per unit. */
  offers: number;
  /** "per kg" for products sold per unit; size labels ("½ kg, 1 kg or custom") for sized ones. */
  detail: string;
}

export function formatRs(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-US')}`;
}

function unitText(product: Product): string {
  const unit = (product.unit || '').trim();
  return unit ? `per ${unit}` : '';
}

export function productPriceSummary(product: Product): PriceSummary | null {
  const base = Number(product.price);
  const config = getSizeConfig(product);
  if (!config) {
    if (!Number.isFinite(base) || base <= 0) return null;
    return { low: base, high: base, offers: 1, detail: unitText(product) };
  }

  // The range covers the fixed sizes; a custom amount only sets it when there are no fixed sizes
  // (otherwise "up to 10 kg" would make the range look far higher than what people usually buy).
  const prices = config.options.map((o) => o.price);
  const labels = config.options.map((o) => o.label);
  if (config.custom && Number.isFinite(base) && base > 0) {
    if (prices.length === 0) prices.push(Math.round(base * config.custom.min), Math.round(base * config.custom.max));
    labels.push(`custom ${formatAmount(config.custom.min, product.unit, product.name)}–${formatAmount(config.custom.max, product.unit, product.name)}`);
  }
  const valid = prices.filter((p) => Number.isFinite(p) && p > 0);
  if (valid.length === 0) return null;
  return {
    low: Math.min(...valid),
    high: Math.max(...valid),
    offers: config.options.length + (config.custom ? 1 : 0),
    detail: labels.join(', '),
  };
}

/** "Rs. 250 per litre" or "Rs. 1,200 – Rs. 4,800". */
export function priceText(summary: PriceSummary): string {
  if (summary.low === summary.high) return `${formatRs(summary.low)}${summary.detail ? ` ${summary.detail}` : ''}`;
  return `${formatRs(summary.low)} – ${formatRs(summary.high)}`;
}

/** Lowest live price across the products, for "from Rs. X" in descriptions. */
export function lowestPrice(products: Product[]): number | null {
  const lows = products.map((p) => productPriceSummary(p)?.low).filter((n): n is number => typeof n === 'number');
  return lows.length > 0 ? Math.min(...lows) : null;
}
