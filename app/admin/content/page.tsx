'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FileText, Info, Plus, Save, Trash2 } from 'lucide-react';
import { HomepagePromise } from '@/lib/types';
import { saveHomepagePromiseAction } from '@/app/actions/admin-data';
import { adminLoad } from '@/lib/admin/load';
import { AdminNotice, useNotice } from '@/components/admin/AdminNotice';

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500';
const labelCls = 'block text-xs font-semibold text-slate-700 uppercase mb-1';

export default function AdminContentPage() {
  const [promise, setPromise] = useState<HomepagePromise | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const { notice, success, error, clear } = useNotice();

  const loadContent = async () => {
    setLoadFailed(false);
    const { promise: res } = await adminLoad(['promise']);
    if (res.success) setPromise(res.data);
    else {
      setLoadFailed(true);
      error(res.error);
    }
  };

  useEffect(() => {
    loadContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<HomepagePromise>) => {
    setPromise((prev) => (prev ? { ...prev, ...patch } : prev));
    setDirty(true);
  };

  const updateStat = (index: number, key: 'number' | 'label', value: string) => {
    if (!promise) return;
    update({ stats: promise.stats.map((s, i) => (i === index ? { ...s, [key]: value } : s)) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promise) return;
    setSaving(true);
    const res = await saveHomepagePromiseAction(promise);
    setSaving(false);
    if (res.success) {
      setPromise(res.data);
      setDirty(false);
      success('Saved. The "Our Promise" section on the homepage is updated.');
    } else {
      error(res.error);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Homepage Content</h2>
        <p className="text-xs text-slate-500 font-mono">Edit the homepage sections that are managed from the admin</p>
      </div>

      <AdminNotice notice={notice} onClose={clear} />

      <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs flex gap-3">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p>
            <span className="font-semibold">Products update the homepage automatically.</span> New products appear in
            &ldquo;New Arrivals&rdquo;, starred products in &ldquo;Featured&rdquo;, and each category gets its own row. Use the
            Featured and Homepage switches on the Products page to control them.
          </p>
          <p>
            The hero banner, Free Delivery Areas and Desi Eggs &amp; Ghee sections are written for search (SEO) and are
            managed in the site code, so they are not editable here.
          </p>
        </div>
      </div>

      {!promise ? (
        <div className="p-8 text-xs text-slate-500 font-mono">
          {loadFailed ? (
            <button onClick={loadContent} className="px-3 py-2 rounded-lg bg-slate-900 text-white font-semibold">
              Try again
            </button>
          ) : (
            'Loading content…'
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              &ldquo;Our Promise&rdquo; section
            </h3>
            <Link href="/" target="_blank" className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1 hover:underline">
              View homepage <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="promise-eyebrow" className={labelCls}>Eyebrow tag</label>
              <input id="promise-eyebrow" type="text" value={promise.eyebrow} onChange={(e) => update({ eyebrow: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label htmlFor="promise-heading" className={labelCls}>Headline</label>
              <input
                id="promise-heading"
                type="text"
                required
                value={promise.heading}
                onChange={(e) => update({ heading: e.target.value })}
                className={`${inputCls} font-bold`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="promise-subtitle" className={labelCls}>Subtitle</label>
            <input id="promise-subtitle" type="text" value={promise.subtitle} onChange={(e) => update({ subtitle: e.target.value })} className={inputCls} />
          </div>

          <div>
            <label htmlFor="promise-description" className={labelCls}>Description</label>
            <textarea
              id="promise-description"
              rows={3}
              value={promise.description}
              onChange={(e) => update({ description: e.target.value })}
              className={inputCls}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className={labelCls}>Stat cards (up to 6)</legend>
            {promise.stats.map((stat, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  aria-label={`Stat ${i + 1} number`}
                  type="text"
                  value={stat.number}
                  onChange={(e) => updateStat(i, 'number', e.target.value)}
                  placeholder="100%"
                  className={`${inputCls} w-28 font-bold`}
                />
                <input
                  aria-label={`Stat ${i + 1} label`}
                  type="text"
                  value={stat.label}
                  onChange={(e) => updateStat(i, 'label', e.target.value)}
                  placeholder="Lab tested purity"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => update({ stats: promise.stats.filter((_, j) => j !== i) })}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                  aria-label={`Remove stat ${i + 1}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {promise.stats.length < 6 && (
              <button
                type="button"
                onClick={() => update({ stats: [...promise.stats, { number: '', label: '' }] })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add stat
              </button>
            )}
          </fieldset>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || !dirty}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs uppercase shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            {dirty && !saving && <span className="text-[11px] text-amber-700 font-semibold">Unsaved changes</span>}
          </div>
        </form>
      )}
    </div>
  );
}
