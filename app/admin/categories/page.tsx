'use client';

import React, { useState, useEffect } from 'react';
import { Layers, Plus, Save, Edit, Trash2, Eye, EyeOff, RefreshCw, X, AlertCircle, CheckCircle2, ArrowRight, Package } from 'lucide-react';
import { Category } from '@/lib/types';
import Link from 'next/link';
import { getAdminCategoriesAction, getAdminProductsAction } from '@/app/actions/admin-data';
import { saveCategoryAction, deleteCategoryAction } from '@/app/actions/categories';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [uncategorizedCount, setUncategorizedCount] = useState(0);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [slugTouched, setSlugTouched] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchCats = async () => {
    setFetching(true);
    const [res, productsRes] = await Promise.all([getAdminCategoriesAction(), getAdminProductsAction()]);
    if (res.success) setCategories(res.data);
    else setErrorMessage(res.error);
    if (productsRes.success) {
      const known = new Set((res.success ? res.data : []).map((c) => c.id));
      const counts: Record<string, number> = {};
      let none = 0;
      for (const p of productsRes.data) {
        // A product pointing at a deleted category is effectively uncategorized.
        if (p.category_id && (!res.success || known.has(p.category_id))) counts[p.category_id] = (counts[p.category_id] || 0) + 1;
        else none += 1;
      }
      setProductCounts(counts);
      setUncategorizedCount(none);
    }
    setFetching(false);
  };

  useEffect(() => {
    fetchCats();
  }, []);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory?.id && !slugTouched) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    }
  };

  const startEdit = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setSortOrder(cat.sort_order || 1);
    setIsActive(cat.is_active !== undefined ? cat.is_active : true);
    setSlugTouched(true);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setDescription('');
    setSortOrder(categories.length + 1);
    setIsActive(true);
    setSlugTouched(false);
    setErrorMessage('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const payload: Partial<Category> = {
      id: editingCategory?.id,
      name: name.trim(),
      slug: slug.trim() || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: description.trim(),
      sort_order: Number(sortOrder) || 1,
      is_active: isActive,
    };

    const res = await saveCategoryAction(payload);
    setLoading(false);

    if (res.success) {
      cancelEdit();
      setSuccessMessage(editingCategory ? `"${payload.name}" updated.` : `"${payload.name}" created. It now appears as a tab in the shop.`);
      fetchCats();
    } else {
      setErrorMessage(res.error || 'Failed to save category.');
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    if (confirm(`Delete category "${catName}"? Its products are kept but become "Uncategorized".`)) {
      setLoading(true);
      const res = await deleteCategoryAction(id);
      setLoading(false);
      if (res.success) {
        setSuccessMessage(`Category "${catName}" deleted.`);
        if (editingCategory?.id === id) cancelEdit();
        fetchCats();
      } else {
        setErrorMessage(res.error || 'Failed to delete category.');
      }
    }
  };

  const toggleActive = async (cat: Category) => {
    setErrorMessage('');
    setSuccessMessage('');
    const nextActive = cat.is_active === false;
    const res = await saveCategoryAction({ ...cat, is_active: nextActive });
    if (res.success) {
      setSuccessMessage(`"${cat.name}" is now ${nextActive ? 'visible in the shop' : 'hidden from the shop'}.`);
    } else {
      setErrorMessage(res.error || `Could not update "${cat.name}".`);
    }
    fetchCats();
  };

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 placeholder:text-slate-400';
  const labelCls = 'block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1.5';
  const totalProducts = Object.values(productCounts).reduce((a, b) => a + b, 0) + uncategorizedCount;
  const hiddenCount = categories.filter((c) => c.is_active === false).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Categories</h2>
          <p className="text-sm text-slate-500">Each active category becomes a tab on the shop page.</p>
        </div>
        <button
          onClick={fetchCats}
          disabled={fetching}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-400 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Categories', value: categories.length, tone: 'text-slate-900' },
          { label: 'Hidden', value: hiddenCount, tone: hiddenCount ? 'text-slate-500' : 'text-slate-900' },
          { label: 'Products', value: totalProducts, tone: 'text-slate-900' },
          { label: 'Uncategorized', value: uncategorizedCount, tone: uncategorizedCount ? 'text-amber-600' : 'text-slate-900' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-medium text-slate-500">{s.label}</div>
            <div className={`mt-1 text-2xl font-bold ${s.tone}`}>{fetching ? '–' : s.value}</div>
          </div>
        ))}
      </div>

      {uncategorizedCount > 0 && !fetching && (
        <Link
          href="/admin/products?category=none"
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100 transition-colors"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            {uncategorizedCount} product{uncategorizedCount === 1 ? ' is' : 's are'} not in any category, so {uncategorizedCount === 1 ? 'it only shows' : 'they only show'} under &ldquo;All&rdquo; in the shop.
          </span>
          <span className="inline-flex items-center gap-1 font-semibold shrink-0">Assign <ArrowRight className="w-4 h-4" /></span>
        </Link>
      )}

      {/* Notifications */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span className="flex-1">{errorMessage}</span>
          <button onClick={() => setErrorMessage('')} aria-label="Dismiss" className="text-red-500 hover:text-red-700"><X className="w-4 h-4" /></button>
        </div>
      )}
      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span className="flex-1">{successMessage}</span>
          <button onClick={() => setSuccessMessage('')} aria-label="Dismiss" className="text-emerald-600 hover:text-emerald-800"><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Form */}
        <form
          onSubmit={handleSubmit}
          className={`lg:col-span-5 rounded-2xl bg-white border shadow-sm lg:sticky lg:top-0 overflow-hidden ${editingCategory ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'}`}
        >
          <div className={`flex items-center justify-between px-5 py-3.5 border-b ${editingCategory ? 'bg-amber-50 border-amber-200' : 'bg-slate-50/70 border-slate-100'}`}>
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              {editingCategory ? <Edit className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-emerald-600" />}
              {editingCategory ? `Editing "${editingCategory.name}"` : 'New category'}
            </h3>
            {editingCategory && (
              <button type="button" onClick={cancelEdit} className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1">
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label htmlFor="cat-name" className={labelCls}>Name *</label>
              <input
                id="cat-name"
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Fresh Milk, Desi Ghee, Organic Eggs"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cat-slug" className={labelCls}>URL slug *</label>
              <div className="flex items-stretch rounded-xl border border-slate-300 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 overflow-hidden bg-white">
                <span className="px-3 flex items-center bg-slate-50 text-slate-400 text-xs font-mono border-r border-slate-200">/categories/</span>
                <input
                  id="cat-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'));
                  }}
                  placeholder="fresh-milk"
                  className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono text-slate-900 focus:outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1">
                <label htmlFor="cat-order" className={labelCls}>Position</label>
                <input
                  id="cat-order"
                  type="number"
                  min={1}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <p className="col-span-2 self-end pb-2.5 text-xs text-slate-500">Lower numbers appear first in the shop tabs.</p>
            </div>

            <div>
              <label htmlFor="cat-desc" className={labelCls}>Description</label>
              <textarea
                id="cat-desc"
                rows={3}
                maxLength={200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short line about what's in this category"
                className={inputCls}
              />
              <div className="mt-1 text-right text-[11px] text-slate-400">{description.length}/200</div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((v) => !v)}
              className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3 text-left hover:border-slate-300"
            >
              <span>
                <span className="block text-sm font-semibold text-slate-800">Show in shop</span>
                <span className="block text-xs text-slate-500">{isActive ? 'Visible as a tab on the shop page.' : 'Tab hidden. Its products still appear under "All".'}</span>
              </span>
              <span className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${isActive ? 'bg-emerald-600' : 'bg-slate-300'}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </span>
            </button>

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className={`w-full py-2.5 rounded-xl text-white font-semibold text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 ${
                editingCategory ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Save className="w-4 h-4" />
              {loading ? 'Saving…' : editingCategory ? 'Save changes' : 'Create category'}
            </button>
          </div>
        </form>

        {/* Existing Categories List */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              All categories
              <span className="text-xs font-medium text-slate-500">({categories.length})</span>
            </h3>
            <span className="text-[11px] text-slate-400">Sorted by position</span>
          </div>

          {fetching ? (
            <div className="divide-y divide-slate-100">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="px-5 py-4 flex items-center gap-3 animate-pulse">
                  <div className="h-9 w-9 rounded-lg bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-40 rounded bg-slate-100" />
                    <div className="h-2.5 w-64 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="py-14 text-center">
              <Layers className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="mt-2 text-sm text-slate-600">No categories yet.</p>
              <p className="text-xs text-slate-400">Create your first one with the form.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {[...categories]
                .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                .map((c) => {
                  const isCurrentEdit = editingCategory?.id === c.id;
                  const count = productCounts[c.id] || 0;
                  const hidden = c.is_active === false;
                  return (
                    <li
                      key={c.id}
                      className={`px-5 py-4 flex items-start gap-3 transition-colors ${isCurrentEdit ? 'bg-amber-50/60' : 'hover:bg-slate-50/70'}`}
                    >
                      <div className={`h-9 w-9 shrink-0 rounded-lg grid place-items-center text-xs font-bold font-mono ${hidden ? 'bg-slate-100 text-slate-400' : 'bg-emerald-50 text-emerald-700'}`}>
                        {c.sort_order || 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-semibold text-sm ${hidden ? 'text-slate-500' : 'text-slate-900'}`}>{c.name}</span>
                          {hidden && (
                            <span className="text-[10px] font-semibold uppercase tracking-wide bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">Hidden</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">/categories/{c.slug}</div>
                        {c.description && <p className="text-xs text-slate-600 mt-1 line-clamp-2">{c.description}</p>}
                        <Link
                          href={`/admin/products?category=${c.id}`}
                          className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline ${count ? 'text-emerald-700' : 'text-slate-400'}`}
                          title="Show these products"
                        >
                          <Package className="w-3.5 h-3.5" />
                          {count} product{count === 1 ? '' : 's'}
                        </Link>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => toggleActive(c)}
                          title={hidden ? 'Show in shop' : 'Hide from shop'}
                          aria-label={hidden ? `Show ${c.name} in shop` : `Hide ${c.name} from shop`}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                        >
                          {hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-emerald-600" />}
                        </button>
                        <button
                          onClick={() => startEdit(c)}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          title="Edit category"
                          aria-label={`Edit ${c.name}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(c.id, c.name)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Delete category"
                          aria-label={`Delete ${c.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
