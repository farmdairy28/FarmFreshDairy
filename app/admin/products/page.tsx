'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2, Edit, ExternalLink, Home, Plus, RefreshCw, Search, Star, Trash2, XCircle } from 'lucide-react';
import { Product } from '@/lib/types';
import { getAdminProductsAction } from '@/app/actions/admin-data';
import { deleteProductAction, setProductFlagsAction } from '@/app/actions/products';
import { AdminNotice, useNotice } from '@/components/admin/AdminNotice';

type Filter = 'all' | 'active' | 'disabled' | 'featured' | 'out-of-stock';
type Flag = 'is_active' | 'is_featured' | 'show_on_homepage';

const FILTERS: Array<{ key: Filter; label: string; test: (p: Product) => boolean }> = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'active', label: 'Active', test: (p) => p.is_active !== false },
  { key: 'disabled', label: 'Disabled', test: (p) => p.is_active === false },
  { key: 'featured', label: 'Featured', test: (p) => Boolean(p.is_featured) },
  { key: 'out-of-stock', label: 'Out of stock', test: (p) => Number(p.stock) <= 0 },
];

const FLAG_LABELS: Record<Flag, [string, string]> = {
  is_active: ['enabled', 'disabled'],
  is_featured: ['featured', 'removed from featured'],
  show_on_homepage: ['shown on the homepage', 'hidden from the homepage'],
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { notice, success, error, clear } = useNotice();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const res = await getAdminProductsAction();
    if (res.success) setProducts(res.data);
    else error(res.error);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleDelete = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setBusyId(product.id);
    const res = await deleteProductAction(product.id);
    setBusyId(null);
    if (res.success) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      success(`"${product.name}" was deleted.`);
    } else {
      error(res.error || `Could not delete "${product.name}".`);
    }
  };

  // Optimistic toggle with rollback if the server rejects it.
  const toggleFlag = async (product: Product, flag: Flag) => {
    // is_active / show_on_homepage default to on when unset; is_featured defaults to off.
    const current = flag === 'is_featured' ? Boolean(product.is_featured) : product[flag] !== false;
    const next = !current;
    setBusyId(product.id);
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, [flag]: next } : p)));
    const res = await setProductFlagsAction(product.id, { [flag]: next });
    setBusyId(null);
    if (res.success) {
      success(`"${product.name}" ${FLAG_LABELS[flag][next ? 0 : 1]}.`);
    } else {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, [flag]: product[flag] } : p)));
      error(res.error || 'Update failed.');
    }
  };

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, products.filter(f.test).length])) as Record<Filter, number>,
    [products]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const test = FILTERS.find((f) => f.key === filter)!.test;
    return products.filter(
      (p) =>
        test(p) &&
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.unit?.toLowerCase().includes(q) ||
          p.category?.name?.toLowerCase().includes(q))
    );
  }, [products, search, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Product Management</h2>
          <p className="text-xs text-slate-500 font-mono">Create, edit and organise your farm inventory</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchProducts}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </Link>
        </div>
      </div>

      <AdminNotice notice={notice} onClose={clear} />

      {/* Filters + search */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter products">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                filter === f.key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {f.label} <span className="opacity-60 font-mono">{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 border-t border-slate-100 pt-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="sr-only">Search products</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category, SKU or unit…"
            className="w-full text-xs text-slate-900 bg-transparent focus:outline-none"
          />
        </label>
      </div>

      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-slate-500 text-xs font-mono">Loading products…</div>
        ) : visible.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-slate-500 text-xs font-mono">
              {products.length === 0 ? 'No products yet.' : 'No products match this filter.'}
            </p>
            {products.length === 0 && (
              <Link href="/admin/products/new" className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline">
                <Plus className="w-3.5 h-3.5" /> Add your first product
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase font-mono">
                  <th className="py-3 px-4 font-semibold">Image</th>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Stock</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-center">Featured</th>
                  <th className="py-3 px-4 font-semibold text-center">Homepage</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {visible.map((p) => {
                  const active = p.is_active !== false;
                  const onHome = p.show_on_homepage !== false;
                  const busy = busyId === p.id;
                  const stock = Number(p.stock) || 0;
                  return (
                    <tr key={p.id} className={`hover:bg-slate-50 transition-colors ${busy ? 'opacity-60' : ''}`}>
                      <td className="py-3 px-4">
                        <div className="relative w-10 h-10 rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
                          {p.primary_image && <Image src={p.primary_image} alt="" fill sizes="40px" className="object-cover" />}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          SKU: {p.sku || 'N/A'} {p.weight_volume ? `• ${p.weight_volume}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            p.category ? 'bg-slate-100 text-slate-700' : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {p.category?.name || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>
                          {p.currency || 'Rs.'} {p.price}
                        </div>
                        <div className="text-[10px] text-emerald-700 font-mono font-semibold uppercase">per {p.unit}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-mono font-bold ${stock <= 0 ? 'text-red-600' : stock < 10 ? 'text-amber-600' : 'text-slate-800'}`}
                        >
                          {stock <= 0 ? 'Out of stock' : `${stock} ${p.unit}`}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          disabled={busy}
                          onClick={() => toggleFlag(p, 'is_active')}
                          title={active ? 'Click to hide from the shop' : 'Click to show in the shop'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold transition-colors ${
                            active ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          disabled={busy}
                          onClick={() => toggleFlag(p, 'is_featured')}
                          className={`p-1.5 rounded-lg transition-colors ${
                            p.is_featured ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-slate-500'
                          }`}
                          title={p.is_featured ? 'Remove from Featured' : 'Add to Featured'}
                          aria-pressed={Boolean(p.is_featured)}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          disabled={busy}
                          onClick={() => toggleFlag(p, 'show_on_homepage')}
                          className={`p-1.5 rounded-lg transition-colors ${
                            onHome ? 'text-emerald-600 bg-emerald-50' : 'text-slate-300 hover:text-slate-500'
                          }`}
                          title={onHome ? 'Hide from the homepage' : 'Show on the homepage'}
                          aria-pressed={onHome}
                        >
                          <Home className="w-4 h-4" />
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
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
                            onClick={() => handleDelete(p)}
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
      </div>
    </div>
  );
}
