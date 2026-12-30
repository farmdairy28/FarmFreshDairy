'use client';

import React from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { checkSizeConfig, formatAmount, getSizeConfig, MAX_SIZE_OPTIONS } from '@/lib/sizes';

/** Editable copy of a product's sizes (strings while typing; checked with lib/sizes on save). */
export interface SizeRowDraft {
  key: string;
  id: string;
  label: string;
  amount: string;
  price: string;
}

export interface SizeDraft {
  enabled: boolean;
  rows: SizeRowDraft[];
  defaultKey: string | null;
  customEnabled: boolean;
  customMin: string;
  customMax: string;
  customStep: string;
}

let rowCounter = 0;
const newKey = () => `r${Date.now().toString(36)}${(rowCounter++).toString(36)}`;

export function emptySizeDraft(): SizeDraft {
  return { enabled: false, rows: [], defaultKey: null, customEnabled: false, customMin: '', customMax: '', customStep: '' };
}

export function sizeDraftFromProduct(p?: { id?: string; price?: number; unit?: string | null; name?: string; size_options?: unknown }): SizeDraft {
  const config = p ? getSizeConfig({ id: p.id || '', price: Number(p.price) || 0, unit: p.unit, name: p.name, size_options: p.size_options }) : null;
  if (!config) return emptySizeDraft();
  const rows = config.options.map((o) => ({ key: newKey(), id: o.id, label: o.label, amount: String(o.amount), price: String(o.price) }));
  const def = rows.find((r) => r.id === config.default_id) ?? rows[0];
  return {
    enabled: true,
    rows,
    defaultKey: def?.key ?? null,
    customEnabled: Boolean(config.custom),
    customMin: config.custom ? String(config.custom.min) : '',
    customMax: config.custom ? String(config.custom.max) : '',
    customStep: config.custom ? String(config.custom.step) : '',
  };
}

/** What the form sends to saveProductAction (null = sold per unit). */
export function sizeDraftToConfig(draft: SizeDraft): unknown {
  if (!draft.enabled) return null;
  const def = draft.rows.find((r) => r.key === draft.defaultKey);
  // New sizes use their row key as id; existing ids never change, so carts keep pointing at them
  return {
    options: draft.rows.map((r) => ({ id: r.id || r.key, label: r.label.trim(), amount: r.amount, price: r.price })),
    default_id: def ? def.id || def.key : null,
    custom: draft.customEnabled ? { min: draft.customMin, max: draft.customMax, step: draft.customStep } : null,
  };
}

/** Problems that block saving (same checks as the server), plus "add at least one size". */
export function sizeDraftErrors(draft: SizeDraft, unit: string, name: string): string[] {
  if (!draft.enabled) return [];
  const { config, errors } = checkSizeConfig(sizeDraftToConfig(draft), unit, name);
  if (!config && errors.length === 0) return ['Add at least one size, or turn on a custom amount.'];
  return errors;
}

/** Ready-made sizes for the product's unit: [amount, custom min, max, step]. */
function presetsFor(unit: string): { amounts: number[]; custom: [number, number, number] } {
  const u = unit.trim().toLowerCase();
  if (u === 'kg' || u === 'litre' || u === 'liter') return { amounts: [0.5, 1, 2], custom: [0.5, 10, 0.5] };
  if (u === 'dozen') return { amounts: [0.5, 1, 2.5], custom: [0.5, 10, 0.5] }; // 6, 12, 30 eggs; custom in 6s
  if (u === 'half dozen') return { amounts: [1, 2, 5], custom: [1, 20, 1] };
  if (['egg', 'eggs', 'piece', 'pieces', 'pcs'].includes(u)) return { amounts: [6, 12, 30], custom: [6, 120, 6] };
  if (u === 'grams' || u === 'g') return { amounts: [250, 500, 1000], custom: [250, 5000, 250] };
  return { amounts: [1, 2, 5], custom: [1, 20, 1] };
}

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 placeholder:text-slate-400';
const labelCls = 'block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1';

export function SizeOptionsEditor({
  value,
  onChange,
  unit,
  productName,
  basePrice,
}: {
  value: SizeDraft;
  onChange: (next: SizeDraft) => void;
  unit: string;
  productName: string;
  /** The product's price per unit (also the price of a custom amount). */
  basePrice: number;
}) {
  const unitText = unit.trim() || 'unit';
  const update = (patch: Partial<SizeDraft>) => onChange({ ...value, ...patch });
  const updateRow = (key: string, patch: Partial<SizeRowDraft>) =>
    update({ rows: value.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) });
  const addRow = (amount?: number) => {
    if (value.rows.length >= MAX_SIZE_OPTIONS) return;
    const key = newKey();
    const row: SizeRowDraft = {
      key,
      id: '',
      label: amount ? formatAmount(amount, unit, productName) : '',
      amount: amount ? String(amount) : '',
      price: '',
    };
    update({ rows: [...value.rows, row], defaultKey: value.defaultKey ?? key });
  };
  const removeRow = (key: string) => {
    const rows = value.rows.filter((r) => r.key !== key);
    update({ rows, defaultKey: value.defaultKey === key ? rows[0]?.key ?? null : value.defaultKey });
  };
  const applyPresets = () => {
    const p = presetsFor(unit);
    const rows = p.amounts.map((a) => ({ key: newKey(), id: '', label: formatAmount(a, unit, productName), amount: String(a), price: '' }));
    const middle = rows[Math.min(1, rows.length - 1)];
    onChange({
      ...value,
      enabled: true,
      rows,
      defaultKey: middle?.key ?? null,
      customEnabled: value.customEnabled,
      customMin: value.customMin || String(p.custom[0]),
      customMax: value.customMax || String(p.custom[1]),
      customStep: value.customStep || String(p.custom[2]),
    });
  };
  const enableCustom = (on: boolean) => {
    const p = presetsFor(unit);
    update({
      customEnabled: on,
      customMin: value.customMin || String(p.custom[0]),
      customMax: value.customMax || String(p.custom[1]),
      customStep: value.customStep || String(p.custom[2]),
    });
  };

  const errors = sizeDraftErrors(value, unit, productName);
  const cMin = Number(value.customMin);
  const cMax = Number(value.customMax);
  const cStep = Number(value.customStep);
  const customReadable =
    cMin > 0 && cMax >= cMin && cStep > 0
      ? `Customers can choose ${formatAmount(cMin, unit, productName)} to ${formatAmount(cMax, unit, productName)}, in steps of ${formatAmount(cStep, unit, productName)}. Price: Rs. ${basePrice || '—'} per ${unitText} × amount.`
      : '';

  return (
    <div className="space-y-4">
      <label className="flex items-start justify-between gap-4 cursor-pointer">
        <span>
          <span className="block text-sm font-semibold text-slate-800">Sell in sizes</span>
          <span className="block text-xs text-slate-500">
            e.g. ½ kg, 1 kg, 2 kg, or 6, 12, 30 eggs. Off = sold per {unitText} at the price above.
          </span>
        </span>
        <span className="relative shrink-0 mt-0.5">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={value.enabled}
            onChange={(e) => (e.target.checked && value.rows.length === 0 && !value.customEnabled ? applyPresets() : update({ enabled: e.target.checked }))}
          />
          <span className="block w-10 h-6 rounded-full bg-slate-300 peer-checked:bg-emerald-600 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2"></span>
          <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span>
        </span>
      </label>

      {value.enabled && (
        <>
          <div className="space-y-2">
            {value.rows.length > 0 && (
              <div className="hidden sm:grid grid-cols-[2rem_1fr_7rem_7rem_2rem] gap-2 px-1">
                <span className="text-[10px] font-semibold text-slate-500 uppercase" title="Default size">Def.</span>
                <span className={labelCls}>Shown as</span>
                <span className={labelCls}>Amount ({unitText})</span>
                <span className={labelCls}>Price (Rs.)</span>
                <span></span>
              </div>
            )}
            {value.rows.map((r, i) => {
              const amount = Number(r.amount);
              const isDefault = value.defaultKey === r.key;
              return (
                <div key={r.key} className="grid grid-cols-[2rem_1fr_2rem] sm:grid-cols-[2rem_1fr_7rem_7rem_2rem] gap-2 items-center rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent p-2 sm:p-0">
                  <button
                    type="button"
                    onClick={() => update({ defaultKey: r.key })}
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${isDefault ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'}`}
                    title={isDefault ? 'Default size (added by the "Add" buttons)' : 'Make this the default size'}
                    aria-label={isDefault ? `Size ${i + 1} is the default` : `Make size ${i + 1} the default`}
                    aria-pressed={isDefault}
                  >
                    <Star className="w-4 h-4" fill={isDefault ? 'currentColor' : 'none'} />
                  </button>
                  <input
                    type="text"
                    value={r.label}
                    maxLength={30}
                    onChange={(e) => updateRow(r.key, { label: e.target.value })}
                    placeholder={amount > 0 ? formatAmount(amount, unit, productName) : 'e.g. ½ kg'}
                    className={inputCls}
                    aria-label={`Size ${i + 1} name`}
                  />
                  <button
                    type="button"
                    onClick={() => removeRow(r.key)}
                    className="sm:order-last w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50"
                    aria-label={`Remove size ${i + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={r.amount}
                    onChange={(e) => {
                      const next = e.target.value;
                      const oldAuto = Number(r.amount) > 0 ? formatAmount(Number(r.amount), unit, productName) : '';
                      // Keep the name in step with the amount unless the admin typed their own
                      const label = !r.label || r.label === oldAuto ? (Number(next) > 0 ? formatAmount(Number(next), unit, productName) : '') : r.label;
                      updateRow(r.key, { amount: next, label });
                    }}
                    placeholder={`Amount (${unitText})`}
                    className={`${inputCls} col-start-2 sm:col-start-auto font-mono`}
                    aria-label={`Size ${i + 1} amount in ${unitText}`}
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={r.price}
                    onChange={(e) => updateRow(r.key, { price: e.target.value })}
                    placeholder={amount > 0 && basePrice > 0 ? `e.g. ${Math.round(basePrice * amount)}` : 'Price'}
                    className={`${inputCls} col-start-2 sm:col-start-auto font-mono ${r.price === '' ? 'border-amber-300' : ''}`}
                    aria-label={`Size ${i + 1} price in rupees`}
                  />
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => addRow()}
                disabled={value.rows.length >= MAX_SIZE_OPTIONS}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:border-slate-500 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Add a size
              </button>
              <button
                type="button"
                onClick={applyPresets}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                title="Replaces the sizes above"
              >
                Use {presetsFor(unit).amounts.map((a) => formatAmount(a, unit, productName)).join(' / ')}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Write the price of each size. The <Star className="inline w-3 h-3 text-amber-500" fill="currentColor" /> size is what the
              &quot;Add&quot; buttons on product cards put in the cart. Amounts are in {unitText} (used for stock).
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>
                <span className="block text-sm font-semibold text-slate-800">Custom amount</span>
                <span className="block text-xs text-slate-500">Let customers type their own amount (e.g. 1.5 kg or 18 eggs).</span>
              </span>
              <input
                type="checkbox"
                checked={value.customEnabled}
                onChange={(e) => enableCustom(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
            </label>
            {value.customEnabled && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={labelCls}>Minimum</label>
                    <input type="number" inputMode="decimal" min={0} step="any" value={value.customMin} onChange={(e) => update({ customMin: e.target.value })} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className={labelCls}>Maximum</label>
                    <input type="number" inputMode="decimal" min={0} step="any" value={value.customMax} onChange={(e) => update({ customMax: e.target.value })} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className={labelCls}>Step</label>
                    <input type="number" inputMode="decimal" min={0} step="any" value={value.customStep} onChange={(e) => update({ customStep: e.target.value })} className={`${inputCls} font-mono`} />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  In {unitText}. {customReadable}
                </p>
              </>
            )}
          </div>

          {errors.length > 0 && (
            <ul className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-0.5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
