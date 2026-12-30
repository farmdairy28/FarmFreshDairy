/**
 * Product sizes ("½ kg", "1 kg", "6 eggs"...). Shared by the admin form, the shop and the order
 * action, so prices and rules are the same everywhere. The browser only says which size it wants;
 * the order action looks the price up again with these same rules (prices from the database).
 *
 * Stored on products.size_options (jsonb):
 *   options  fixed sizes; the admin writes each price
 *   default  the size the "Add" buttons on product cards put in the cart
 *   custom   optional "any amount" choice, priced at the product's price per unit × amount
 * `amount` is always in the product's own unit (kg, litre, dozen...), for stock and labels.
 */

export interface SizeOption {
  id: string;
  label: string;
  amount: number;
  price: number;
}

export interface CustomSizeRule {
  min: number;
  max: number;
  step: number;
}

export interface SizeConfig {
  options: SizeOption[];
  default_id: string | null;
  custom: CustomSizeRule | null;
}

/** The size chosen for one cart line. `price` is for one pack of this size. */
export interface CartSize {
  /** An option id, or "custom". */
  id: string;
  amount: number;
  label: string;
  price: number;
}

export const CUSTOM_SIZE_ID = 'custom';
export const MAX_SIZE_OPTIONS = 8;
const MAX_AMOUNT = 1000;
const MAX_PRICE = 10_000_000;
/** Packs of one size per order line. */
export const MAX_LINE_QUANTITY = 500;

interface ProductLike {
  id: string;
  name?: string;
  price: number;
  unit?: string | null;
  size_options?: unknown;
}

// ---------------------------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------------------------

const FRACTIONS: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' };

function nice(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

function isEggProduct(name?: string): boolean {
  return /egg|anda|ande/i.test(name || '');
}

/** "½ kg", "1.5 kg", "1 L", "6 eggs", "250 g"... for an amount in the product's unit. */
export function formatAmount(amount: number, unit?: string | null, productName?: string): string {
  const u = (unit || '').trim().toLowerCase();
  const eggs = isEggProduct(productName);
  if (u === 'dozen' || u === 'half dozen') {
    const count = amount * (u === 'dozen' ? 12 : 6);
    return `${nice(count)} ${eggs ? 'eggs' : 'pcs'}`;
  }
  if (['egg', 'eggs', 'piece', 'pieces', 'pc', 'pcs'].includes(u)) {
    return `${nice(amount)} ${u.startsWith('egg') || eggs ? 'eggs' : 'pcs'}`;
  }
  const short: Record<string, string> = { kg: 'kg', litre: 'L', liter: 'L', l: 'L', grams: 'g', gram: 'g', g: 'g', ml: 'ml' };
  const unitText = short[u] || u || 'unit';
  const frac = amount < 1 ? FRACTIONS[nice(amount)] : undefined;
  return frac ? `${frac} ${unitText}` : `${nice(amount)} ${unitText}`;
}

// ---------------------------------------------------------------------------------------------
// Reading and checking the stored settings
// ---------------------------------------------------------------------------------------------

function num(v: unknown): number {
  const n = typeof v === 'string' ? Number(v.trim()) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Checks size settings (from the admin form or the database). Returns the cleaned settings, or
 * null when the product has no sizes, plus the problems found (shown to the admin on save).
 */
export function checkSizeConfig(raw: unknown, unit?: string | null, productName?: string): { config: SizeConfig | null; errors: string[] } {
  const errors: string[] = [];
  let input: any = raw;
  if (typeof input === 'string') {
    try {
      input = JSON.parse(input);
    } catch {
      return { config: null, errors: ['Size settings could not be read.'] };
    }
  }
  if (!input || typeof input !== 'object') return { config: null, errors };

  const options: SizeOption[] = [];
  const seen = new Set<string>();
  const list: any[] = Array.isArray(input.options) ? input.options : [];
  if (list.length > MAX_SIZE_OPTIONS) errors.push(`At most ${MAX_SIZE_OPTIONS} sizes per product.`);
  list.slice(0, MAX_SIZE_OPTIONS).forEach((o, i) => {
    const amount = num(o?.amount);
    const price = num(o?.price);
    const n = i + 1;
    if (!(amount > 0 && amount <= MAX_AMOUNT)) return void errors.push(`Size ${n}: enter an amount greater than 0.`);
    if (!(price > 0 && price <= MAX_PRICE)) return void errors.push(`Size ${n}: enter a price greater than 0.`);
    let id = String(o?.id || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24);
    if (!id || id === CUSTOM_SIZE_ID || seen.has(id)) id = `s${i + 1}-${Math.round(amount * 1000)}`;
    if (seen.has(id)) return void errors.push(`Size ${n}: the same size is listed twice.`);
    seen.add(id);
    const label = String(o?.label || '').trim().slice(0, 30) || formatAmount(amount, unit, productName);
    options.push({ id, label, amount: Math.round(amount * 1000) / 1000, price: Math.round(price * 100) / 100 });
  });

  let custom: CustomSizeRule | null = null;
  const c = input.custom;
  if (c && typeof c === 'object' && c.enabled !== false) {
    const min = num(c.min);
    const max = num(c.max);
    const step = num(c.step);
    if (!(step > 0 && step <= MAX_AMOUNT)) errors.push('Custom amount: the step must be greater than 0.');
    else if (!(min > 0 && min <= MAX_AMOUNT)) errors.push('Custom amount: the minimum must be greater than 0.');
    else if (!(max >= min && max <= MAX_AMOUNT)) errors.push('Custom amount: the maximum must be at least the minimum.');
    else custom = { min: Math.round(min * 1000) / 1000, max: Math.round(max * 1000) / 1000, step: Math.round(step * 1000) / 1000 };
  }

  if (options.length === 0 && !custom) return { config: null, errors };
  const wantedDefault = String(input.default_id || '');
  const default_id = options.some((o) => o.id === wantedDefault) ? wantedDefault : options[0]?.id ?? null;
  return { config: { options, default_id, custom }, errors };
}

/** The product's size settings, or null when it is sold per unit only. */
export function getSizeConfig(product: ProductLike): SizeConfig | null {
  return checkSizeConfig(product.size_options, product.unit, product.name).config;
}

export function hasSizes(product: ProductLike): boolean {
  return getSizeConfig(product) !== null;
}

// ---------------------------------------------------------------------------------------------
// Choosing a size
// ---------------------------------------------------------------------------------------------

/** True when `amount` is allowed by the custom rule (within min/max and on a step). */
export function isValidCustomAmount(rule: CustomSizeRule, amount: number): boolean {
  if (!Number.isFinite(amount) || amount < rule.min - 1e-9 || amount > rule.max + 1e-9) return false;
  const steps = (amount - rule.min) / rule.step;
  return Math.abs(steps - Math.round(steps)) < 1e-6;
}

/** Nearest allowed custom amount (used while the shopper types). */
export function snapCustomAmount(rule: CustomSizeRule, amount: number): number {
  if (!Number.isFinite(amount)) return rule.min;
  const clamped = Math.min(rule.max, Math.max(rule.min, amount));
  const steps = Math.round((clamped - rule.min) / rule.step);
  const snapped = Math.min(rule.max, rule.min + steps * rule.step);
  return Math.round(snapped * 1000) / 1000;
}

export function customSize(product: ProductLike, amount: number): CartSize | null {
  const rule = getSizeConfig(product)?.custom;
  if (!rule || !isValidCustomAmount(rule, amount)) return null;
  const a = Math.round(amount * 1000) / 1000;
  return { id: CUSTOM_SIZE_ID, amount: a, label: formatAmount(a, product.unit, product.name), price: Math.round(Number(product.price) * a) };
}

export function optionSize(product: ProductLike, optionId: string): CartSize | null {
  const option = getSizeConfig(product)?.options.find((o) => o.id === optionId);
  return option ? { id: option.id, amount: option.amount, label: option.label, price: option.price } : null;
}

/** The size the product cards' "Add" buttons use (null for products sold per unit). */
export function defaultSize(product: ProductLike): CartSize | null {
  const config = getSizeConfig(product);
  if (!config) return null;
  if (config.default_id) {
    const chosen = optionSize(product, config.default_id);
    if (chosen) return chosen;
  }
  if (config.options[0]) return optionSize(product, config.options[0].id);
  return config.custom ? customSize(product, config.custom.min) : null;
}

/**
 * The size and price for an order line, decided from the product as stored in the database.
 * No size means the product's own price per unit (products without sizes, and carts saved earlier).
 */
export function resolveLineSize(
  product: ProductLike,
  sizeId?: string | null,
  amount?: number | null
): { ok: true; size: CartSize | null } | { ok: false } {
  if (!sizeId) return { ok: true, size: null };
  const size = sizeId === CUSTOM_SIZE_ID ? customSize(product, Number(amount)) : optionSize(product, sizeId);
  return size ? { ok: true, size } : { ok: false };
}

// ---------------------------------------------------------------------------------------------
// Cart lines
// ---------------------------------------------------------------------------------------------

/** One cart line per product + size. Lines without a size keep the plain product id as before. */
export function lineKey(productId: string, size?: Pick<CartSize, 'id' | 'amount'> | null): string {
  if (!size) return productId;
  return size.id === CUSTOM_SIZE_ID ? `${productId}::custom:${size.amount}` : `${productId}::${size.id}`;
}

/** Price of one pack on a cart line. */
export function linePrice(item: { product: { price: number }; size?: CartSize | null }): number {
  return item.size ? item.size.price : Number(item.product.price);
}

/** "Desi Ghee (½ kg)" for orders, receipts and messages. */
export function lineName(name: string, size?: Pick<CartSize, 'label'> | null): string {
  return size?.label ? `${name} (${size.label})` : name;
}
