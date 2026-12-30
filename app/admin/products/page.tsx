'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Edit,
  ExternalLink,
  EyeOff,
  Home,
  Layers,
  Package,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Category, Product } from '@/lib/types';
import { adminLoad, useReloadOnReturn } from '@/lib/admin/load';
import { bulkUpdateProductsAction, deleteProductAction, setProductFlagsAction, type ProductBulkPatch } from '@/app/actions/products';
import { AdminNotice, useNotice } from '@/components/admin/AdminNotice';
import { getSizeConfig } from '@/lib/sizes';

/** "½ kg / 1 kg / 2 kg + custom" for products sold in sizes, else null. */
function sizesSummary(p: Product): string | null {
  const c = getSizeConfig(p);
  if (!c) return null;
  return [c.options.map((o) => o.label).join(' / '), c.custom ? 'custom' : ''].filter(Boolean).join(' + ');
}

type Status = 'all' | 'active' | 'disabled' | 'featured' | 'out-of-stock' | 'low-stock' | 'uncategorized';
type Flag = 'is_active' | 'is_featured' | 'show_on_homepage';
type Sort = 'newest' | 'name' | 'price-asc' | 'price-desc' | 'stock-asc';

const LOW_STOCK = 10;
const UNCATEGORIZED = '__none__';

const STATUS_TESTS: Record<Status, (p: Product) => boolean> = {
  all: () => true,
  active: (p) => p.is_active !== false,
  disabled: (p) => p.is_active === false,
  featured: (p) => Boolean(p.is_featured),
  'out-of-stock': (p) => (Number(p.stock) || 0) <= 0,
  'low-stock': (p) => {
    const s = Number(p.stock) || 0;
    return s > 0 && s < LOW_STOCK;
  },
  uncategorized: (p) => !p.category_id,
};

const STATUS_TABS: Array<{ key: Status; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'disabled', label: 'Disabled' },
  { key: 'featured', label: 'Featured' },
  { key: 'uncategorized', label: 'Uncategorized' },
  { key: 'low-stock', label: 'Low stock' },
  { key: 'out-of-stock', label: 'Out of stock' },
];

const FLAG_LABELS: Record<Flag, [string, string]> = {
  is_active: ['is now active in the shop', 'is now hidden from the shop'],
  is_featured: ['was added to Featured', 'was removed from Featured'],
  show_on_homepage: ['is now shown on the homepage', 'is now hidden from the homepage'],
};

const BULK_ACTIONS: Array<{ key: string; label: string; patch: ProductBulkPatch }> = [
  { key: 'activate', label: 'Make active', patch: { is_active: true } },
  { key: 'disable', label: 'Disable (hide from shop)', patch: { is_active: false } },
  { key: 'feature', label: 'Add to Featured', patch: { is_featured: true } },
  { key: 'unfeature', label: 'Remove from Featured', patch: { is_featured: false } },
  { key: 'home-on', label: 'Show on homepage', patch: { show_on_homepage: true } },
  { key: 'home-off', label: 'Hide from homepage', patch: { show_on_homepage: false } },
];

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  active,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  tone: 'slate' | 'emerald' | 'amber' | 'red';
  active: boolean;
  onClick: () => void;
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-700',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left p-4 rounded-2xl bg-white border shadow-sm transition-colors ${active ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200 hover:border-slate-300'}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className={`p-1.5 rounded-lg ${tones[tone]}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{value}</div>
    </button>
  );
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sort, setSort] = useState<Sort>('newest');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const { notice, success, error, clear } = useNotice();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { products: productsRes, categories: categoriesRes } = await adminLoad(['products', 'categories']);
    if (productsRes.success) setProducts(productsRes.data);
    else error(productsRes.error);
    if (categoriesRes.success) setCategories(categoriesRes.data);
    else if (productsRes.success) error(categoriesRes.error);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useReloadOnReturn(fetchAll);

  useEffect(() => {
    fetchAll();
    // Message from the product form ("… added" / "… updated"), then tidy the address bar
    const params = new URLSearchParams(window.location.search);
    const saved = params.get('saved');
    if (saved) success(`${saved}.`);
    // Links from the Categories page: ?category=<id> or ?category=none
    const cat = params.get('category');
    if (cat) setCategoryFilter(cat === 'none' ? UNCATEGORIZED : cat);
    if (saved || cat) window.history.replaceState(null, '', window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchAll]);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const markBusy = (ids: string[], busy: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (busy ? next.add(id) : next.delete(id)));
      return next;
    });

  /** Applies a patch locally (optimistic), then on the server; rolls back on failure. */
  const applyPatch = async (ids: string[], patch: ProductBulkPatch, doneMessage: string) => {
    const before = new Map(products.filter((p) => ids.includes(p.id)).map((p) => [p.id, p]));
    setProducts((prev) =>
      prev.map((p) => {
        if (!ids.includes(p.id)) return p;
        const next: Product = { ...p, ...patch } as Product;
        if (patch.category_id !== undefined) {
          next.category_id = patch.category_id || undefined;
          next.category = patch.category_id ? categoryById.get(patch.category_id) : undefined;
        }
        return next;
      })
    );
    markBusy(ids, true);
    const res = await bulkUpdateProductsAction(ids, patch);
    markBusy(ids, false);
    if (res.success) {
      success(doneMessage);
      return true;
    }
    setProducts((prev) => prev.map((p) => before.get(p.id) || p));
    error(res.error || 'Update failed.');
    return false;
  };

  const toggleFlag = async (product: Product, flag: Flag) => {
    // is_active / show_on_homepage default to on when unset; is_featured defaults to off
    const current = flag === 'is_featured' ? Boolean(product.is_featured) : product[flag] !== false;
    const next = !current;
    markBusy([product.id], true);
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, [flag]: next } : p)));
    const res = await setProductFlagsAction(product.id, { [flag]: next });
    markBusy([product.id], false);
    if (res.success) {
      success(`"${product.name}" ${FLAG_LABELS[flag][next ? 0 : 1]}.`);
    } else {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, [flag]: product[flag] } : p)));
      error(res.error || 'Update failed.');
    }
  };

  const changeCategory = (product: Product, categoryId: string) => {
    const cat = categoryById.get(categoryId);
    applyPatch([product.id], { category_id: categoryId || null }, cat ? `"${product.name}" moved to ${cat.name}.` : `"${product.name}" is now uncategorized.`);
  };

  const deleteProducts = async (ids: string[]) => {
    const names = products.filter((p) => ids.includes(p.id)).map((p) => p.name);
    const question =
      ids.length === 1 ? `Delete "${names[0]}"? This cannot be undone.` : `Delete ${ids.length} products? This cannot be undone.`;
    if (!confirm(question)) return;
    markBusy(ids, true);
    let deleted = 0;
    let archived = 0;
    const failures: string[] = [];
    for (const id of ids) {
      const res = await deleteProductAction(id);
      if (res.success) {
        deleted += 1;
        if (res.archived) archived += 1;
      } else failures.push(res.error || 'Unknown error');
    }
    markBusy(ids, false);
    // On any failure reload from the database, so the list shows exactly what is still there
    if (failures.length) await fetchAll();
    else setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
    setSelected(new Set());
    if (failures.length) error(`${deleted} deleted, ${failures.length} failed: ${failures[0]}`);
    else success(`${deleted === 1 ? `"${names[0]}" was` : `${deleted} products were`} deleted${archived ? ` (${archived} kept hidden because past orders use them)` : ''}.`);
  };

  const runBulk = async (key: string) => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    setBulkBusy(true);
    if (key === 'delete') {
      await deleteProducts(ids);
    } else if (key.startsWith('cat:')) {
      const categoryId = key.slice(4);
      const cat = categoryById.get(categoryId);
      const ok = await applyPatch(ids, { category_id: categoryId === UNCATEGORIZED ? null : categoryId }, `${ids.length} product${ids.length === 1 ? '' : 's'} moved to ${cat ? cat.name : 'Uncategorized'}.`);
      if (ok) setSelected(new Set());
    } else {
      const action = BULK_ACTIONS.find((a) => a.key === key);
      if (action) {
        const ok = await applyPatch(ids, action.patch, `${action.label}: ${ids.length} product${ids.length === 1 ? '' : 's'} updated.`);
        if (ok) setSelected(new Set());
      }
    }
    setBulkBusy(false);
  };

  const counts = useMemo(
    () => Object.fromEntries((Object.keys(STATUS_TESTS) as Status[]).map((k) => [k, products.filter(STATUS_TESTS[k]).length])) as Record<Status, number>,
    [products]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!STATUS_TESTS[status](p)) return false;
      if (categoryFilter === UNCATEGORIZED && p.category_id) return false;
      if (categoryFilter !== 'all' && categoryFilter !== UNCATEGORIZED && p.category_id !== categoryFilter) return false;
      if (!q) return true;
      return [p.name, p.sku, p.unit, p.weight_volume, p.category?.name, p.slug].some((v) => (v || '').toLowerCase().includes(q));
    });
    const sorted = [...list];
    const ts = (p: Product) => (p.created_at ? Date.parse(p.created_at) || 0 : 0);
    if (sort === 'newest') sorted.sort((a, b) => ts(b) - ts(a));
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'price-asc') sorted.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === 'price-desc') sorted.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === 'stock-asc') sorted.sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
    return sorted;
  }, [products, search, status, categoryFilter, sort]);

  // Keep the selection to rows that still exist and are visible
  useEffect(() => {
    setSelected((prev) => {
      const visibleIds = new Set(visible.map((p) => p.id));
      const next = new Set(Array.from(prev).filter((id) => visibleIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [visible]);

  const allVisibleSelected = visible.length > 0 && visible.every((p) => selected.has(p.id));
  const toggleAll = () => setSelected(allVisibleSelected ? new Set() : new Set(visible.map((p) => p.id)));
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const filtersActive = Boolean(search) || status !== 'all' || categoryFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Products</h2>
          <p className="text-sm text-slate-500">Everything here is what customers see in the shop.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchAll}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-400 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add product
          </Link>
        </div>
      </div>

      <AdminNotice notice={notice} onClose={clear} />

      {/* Overview */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatCard icon={Package} label="All products" value={products.length} tone="slate" active={status === 'all'} onClick={() => setStatus('all')} />
        <StatCard icon={CheckCircle2} label="Active in shop" value={counts.active} tone="emerald" active={status === 'active'} onClick={() => setStatus('active')} />
        <StatCard icon={Layers} label="Uncategorized" value={counts.uncategorized} tone="amber" active={status === 'uncategorized'} onClick={() => setStatus('uncategorized')} />
        <StatCard icon={AlertTriangle} label={`Low stock (< ${LOW_STOCK})`} value={counts['low-stock']} tone="amber" active={status === 'low-stock'} onClick={() => setStatus('low-stock')} />
        <StatCard icon={PackageX} label="Out of stock" value={counts['out-of-stock']} tone="red" active={status === 'out-of-stock'} onClick={() => setStatus('out-of-stock')} />
      </div>

      {counts.uncategorized > 0 && status !== 'uncategorized' && (
        <button
          type="button"
          onClick={() => setStatus('uncategorized')}
          className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-left text-sm text-amber-900 hover:bg-amber-100 transition-colors"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>{counts.uncategorized}</strong> product{counts.uncategorized === 1 ? ' is' : 's are'} not in any category, so {counts.uncategorized === 1 ? 'it does' : 'they do'} not appear in the
            shop&apos;s category sections. Click to review and assign {counts.uncategorized === 1 ? 'it' : 'them'}.
          </span>
        </button>
      )}

      {/* Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm">
        <div className="flex flex-wrap gap-1.5 p-3 border-b border-slate-100" role="tablist" aria-label="Filter by status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={status === t.key}
              onClick={() => setStatus(t.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                status === t.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {t.label} <span className="opacity-60 tabular-nums">{counts[t.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col md:flex-row gap-2 p-3">
          <label className="flex-1 flex items-center gap-2 px-3 rounded-lg border border-slate-200 focus-within:ring-2 focus-within:ring-emerald-500">
            <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="sr-only">Search products</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, category, SKU, size…"
              className="w-full py-2 text-sm text-slate-900 bg-transparent focus:outline-none"
            />
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All categories</option>
            <option value={UNCATEGORIZED}>Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.is_active === false ? ' (hidden)' : ''}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 px-3 rounded-lg border border-slate-200 bg-white">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="py-2 text-sm text-slate-800 bg-transparent focus:outline-none">
              <option value="newest">Newest first</option>
              <option value="name">Name A–Z</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="stock-asc">Stock: lowest first</option>
            </select>
          </label>
          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatus('all');
                setCategoryFilter('all');
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-900 text-white shadow-lg">
          <span className="text-sm font-semibold px-1">{selected.size} selected</span>
          <select
            value=""
            disabled={bulkBusy}
            onChange={(e) => e.target.value && runBulk(e.target.value)}
            aria-label="Move selected to category"
            className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-sm focus:outline-none"
          >
            <option value="" className="text-slate-900">Move to category…</option>
            <option value={`cat:${UNCATEGORIZED}`} className="text-slate-900">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={`cat:${c.id}`} className="text-slate-900">
                {c.name}
              </option>
            ))}
          </select>
          <select
            value=""
            disabled={bulkBusy}
            onChange={(e) => e.target.value && runBulk(e.target.value)}
            aria-label="Change visibility of selected"
            className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-sm focus:outline-none"
          >
            <option value="" className="text-slate-900">Visibility…</option>
            {BULK_ACTIONS.map((a) => (
              <option key={a.key} value={a.key} className="text-slate-900">
                {a.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => runBulk('delete')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/90 hover:bg-red-500 text-sm font-semibold disabled:opacity-60"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto p-1.5 rounded-lg hover:bg-white/10" aria-label="Clear selection">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 animate-pulse">
                <div className="w-11 h-11 rounded-lg bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                  <div className="h-2.5 w-1/5 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16 px-6 space-y-3">
            <Package className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-slate-600 text-sm font-medium">{products.length === 0 ? 'No products yet.' : 'No products match these filters.'}</p>
            {products.length === 0 ? (
              <Link href="/admin/products/new" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
                <Plus className="w-4 h-4" /> Add your first product
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatus('all');
                  setCategoryFilter('all');
                }}
                className="text-sm font-semibold text-emerald-700 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="Select all shown products" className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                  </th>
                  <th className="py-3 px-3 font-semibold">Product</th>
                  <th className="py-3 px-3 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold">Price</th>
                  <th className="py-3 px-3 font-semibold">Stock</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold text-center">Featured</th>
                  <th className="py-3 px-3 font-semibold text-center">Homepage</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((p) => {
                  const active = p.is_active !== false;
                  const onHome = p.show_on_homepage !== false;
                  const busy = busyIds.has(p.id);
                  const stock = Number(p.stock) || 0;
                  const cat = p.category_id ? categoryById.get(p.category_id) || p.category : undefined;
                  const hasDiscount = Number(p.compare_at_price) > Number(p.price);
                  return (
                    <tr key={p.id} className={`transition-colors ${selected.has(p.id) ? 'bg-emerald-50/60' : 'hover:bg-slate-50'} ${busy ? 'opacity-60' : ''}`}>
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selected.has(p.id)}
                          onChange={() => toggleOne(p.id)}
                          aria-label={`Select ${p.name}`}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <Link href={`/admin/products/${p.id}/edit`} className="flex items-center gap-3 group">
                          <span className="relative w-11 h-11 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                            {p.primary_image && <Image src={p.primary_image} alt="" fill sizes="44px" className="object-cover" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold text-slate-900 group-hover:text-emerald-700 truncate max-w-[220px]">{p.name}</span>
                            <span className="block text-xs text-slate-500 truncate max-w-[220px]">
                              {sizesSummary(p) || p.weight_volume || `Per ${p.unit}`}
                              {p.sku ? ` · ${p.sku}` : ''}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={p.category_id || ''}
                          disabled={busy}
                          onChange={(e) => changeCategory(p, e.target.value)}
                          aria-label={`Category of ${p.name}`}
                          className={`max-w-[170px] px-2 py-1.5 rounded-lg border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                            cat ? 'border-slate-200 bg-white text-slate-800' : 'border-amber-300 bg-amber-50 text-amber-900'
                          }`}
                        >
                          <option value="">Uncategorized</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                              {c.is_active === false ? ' (hidden)' : ''}
                            </option>
                          ))}
                        </select>
                        {cat && cat.is_active === false && (
                          <span className="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
                            <EyeOff className="w-3 h-3" /> Category hidden
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 tabular-nums">
                          {p.currency || 'Rs.'} {p.price}
                        </div>
                        <div className="text-xs text-slate-500">
                          {hasDiscount ? <span className="line-through mr-1">Rs. {p.compare_at_price}</span> : null}per {p.unit}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                            stock <= 0 ? 'bg-red-50 text-red-700' : stock < LOW_STOCK ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {stock <= 0 ? 'Out of stock' : stock}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          disabled={busy}
                          onClick={() => toggleFlag(p, 'is_active')}
                          title={active ? 'Click to hide from the shop' : 'Click to show in the shop'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                            active ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          disabled={busy}
                          onClick={() => toggleFlag(p, 'is_featured')}
                          className={`p-1.5 rounded-lg transition-colors ${p.is_featured ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-slate-500'}`}
                          title={p.is_featured ? 'Remove from Featured' : 'Add to Featured'}
                          aria-pressed={Boolean(p.is_featured)}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          disabled={busy}
                          onClick={() => toggleFlag(p, 'show_on_homepage')}
                          className={`p-1.5 rounded-lg transition-colors ${onHome ? 'text-emerald-600 bg-emerald-50' : 'text-slate-300 hover:text-slate-500'}`}
                          title={onHome ? 'Hide from the homepage' : 'Show on the homepage'}
                          aria-pressed={onHome}
                        >
                          <Home className="w-4 h-4" />
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {active && (
                            <Link
                              href={`/products/${p.slug}`}
                              target="_blank"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                              title="View in shop"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                          )}
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            title="Edit product"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            disabled={busy}
                            onClick={() => deleteProducts([p.id])}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && visible.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            Showing {visible.length} of {products.length} product{products.length === 1 ? '' : 's'}
          </div>
        )}
      </div>
    </div>
  );
}
