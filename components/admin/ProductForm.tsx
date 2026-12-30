'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderPlus,
  ImagePlus,
  Link2,
  Loader2,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Product, Category } from '@/lib/types';
import { adminLoad } from '@/lib/admin/load';
import { uploadProductImageAction } from '@/app/actions/storage';
import { saveProductAction } from '@/app/actions/products';
import { saveCategoryAction } from '@/app/actions/categories';
import { isAllowedImageUrl } from '@/lib/image-hosts';
import { SizeDraft, SizeOptionsEditor, sizeDraftErrors, sizeDraftFromProduct, sizeDraftToConfig } from '@/components/admin/SizeOptionsEditor';
import { defaultSize } from '@/lib/sizes';

const UNIT_PRESETS = [
  { label: 'Litre', value: 'litre' },
  { label: 'Kg', value: 'kg' },
  { label: 'Dozen', value: 'dozen' },
  { label: 'Half dozen', value: 'half dozen' },
  { label: 'Pack', value: 'pack' },
  { label: 'Bottle', value: 'bottle' },
  { label: 'Grams', value: 'grams' },
  { label: 'Piece', value: 'piece' },
  { label: 'Box', value: 'box' },
  { label: 'Pot / Handi', value: 'pot' },
];

const WEIGHT_VOLUME_PRESETS = ['1 Litre Glass Bottle', '1 Kg Pack', '1 Dozen Fresh Eggs', '1/2 Dozen Eggs', '500g Clay Handi', '250g Jar'];

const MAX_PHOTO_EDGE = 1600;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/**
 * Resizes a photo in the browser before upload (longest side 1600px, WebP): phone photos are
 * often 3-8 MB, which the upload limit rejects and which would slow the shop down.
 * GIFs are sent as they are (resizing would drop the animation).
 */
async function preparePhoto(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('unreadable'));
      el.src = url;
    });
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (!blob || blob.type !== 'image/webp') return file;
    // Keep the original when it is already small and in a shop-friendly format
    if (scale === 1 && blob.size >= file.size && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.webp`, { type: 'image/webp' });
  } catch {
    throw new Error('This photo format cannot be opened in the browser (for example HEIC from an iPhone). Please choose a JPG or PNG photo.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The editable fields, as the form holds them (numbers stay strings while typing). */
interface FormState {
  id?: string;
  name: string;
  slug: string;
  short_description: string;
  full_description: string;
  price: string;
  compare_at_price: string;
  sku: string;
  unit: string;
  weight_volume: string;
  stock: string;
  category_id: string;
  is_active: boolean;
  is_featured: boolean;
  show_on_homepage: boolean;
  primary_image: string;
  seo_title: string;
  seo_description: string;
  sizes: SizeDraft;
}

function toFormState(p?: Product): FormState {
  const short = p?.short_description || (p as any)?.description || '';
  // The shop falls back to the short description, so a copy of it means "no full description"
  const full = p?.full_description && p.full_description !== short ? p.full_description : '';
  return {
    id: p?.id,
    name: p?.name ?? '',
    slug: p?.slug ?? '',
    short_description: short,
    full_description: full,
    price: p?.price !== undefined && p?.price !== null ? String(p.price) : '',
    compare_at_price: p?.compare_at_price ? String(p.compare_at_price) : '',
    sku: p?.sku ?? '',
    unit: p?.unit ?? 'litre',
    weight_volume: p?.weight_volume ?? '',
    stock: p?.stock !== undefined && p?.stock !== null ? String(p.stock) : '100',
    category_id: p?.category_id ?? '',
    is_active: p?.is_active !== false,
    is_featured: Boolean(p?.is_featured),
    show_on_homepage: p?.show_on_homepage !== false,
    primary_image: p?.primary_image ?? '',
    seo_title: p?.seo_title ?? '',
    seo_description: p?.seo_description ?? '',
    sizes: sizeDraftFromProduct(p),
  };
}

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 placeholder:text-slate-400';
const labelCls = 'block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1.5';

function Section({ title, description, children, aside }: { title: string; description?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border border-slate-200 shadow-sm">
      <header className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-slate-900 text-[15px]">{title}</h3>
          {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
        </div>
        {aside}
      </header>
      <div className="px-5 sm:px-6 py-5 space-y-4">{children}</div>
    </section>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex items-start justify-between gap-4 py-2.5 cursor-pointer">
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
      <span className="relative shrink-0 mt-0.5">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block w-10 h-6 rounded-full bg-slate-300 peer-checked:bg-emerald-600 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2"></span>
        <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span>
      </span>
    </label>
  );
}

function CheckRow({ ok, warn, label, hint }: { ok: boolean; warn?: boolean; label: string; hint?: string }) {
  return (
    <li className="flex items-start gap-2.5 py-1.5">
      {ok ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
      ) : warn ? (
        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <span className="min-w-0">
        <span className={`block text-[13px] font-medium ${ok ? 'text-slate-800' : 'text-slate-500'}`}>{label}</span>
        {!ok && hint && <span className={`block text-xs ${warn ? 'text-amber-700' : 'text-slate-400'}`}>{hint}</span>}
      </span>
    </li>
  );
}

export function ProductForm({ initialProduct }: { initialProduct?: Product }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addAnotherRef = useRef(false);

  const [form, setForm] = useState<FormState>(() => toFormState(initialProduct));
  // From the same state object: size rows get random keys, so a second toFormState() would differ
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(form));
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProduct?.id));
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  const [showQuickCategory, setShowQuickCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatLoading, setNewCatLoading] = useState(false);
  const [newCatError, setNewCatError] = useState('');

  const isEdit = Boolean(form.id);
  const dirty = JSON.stringify(form) !== savedSnapshot;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  // All categories, hidden ones included, so editing a product never loses its category
  const loadCategories = useCallback(async () => {
    const { categories: res } = await adminLoad(['categories']);
    if (res.success) setCategories(res.data);
    else setFormError(res.error);
    setCategoriesLoaded(true);
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Ctrl/Cmd + S saves
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const category = categories.find((c) => c.id === form.category_id);
  const categoryMissing = Boolean(form.category_id) && categoriesLoaded && !category;
  const price = Number(form.price);
  const compareAt = Number(form.compare_at_price);
  const stock = Number(form.stock);
  const priceOk = form.price !== '' && price > 0;
  const hasDiscount = priceOk && form.compare_at_price !== '' && compareAt > price;
  const discountInvalid = priceOk && form.compare_at_price !== '' && compareAt > 0 && compareAt <= price;
  const imageUrlBad = Boolean(form.primary_image) && !isAllowedImageUrl(form.primary_image);
  const previewImage = localPreview || (form.primary_image && !imageUrlBad ? form.primary_image : '');

  const sizeErrors = sizeDraftErrors(form.sizes, form.unit, form.name);
  // Card preview: products with sizes show their default size, like the shop
  const previewSize = form.sizes.enabled
    ? defaultSize({ id: form.id || 'preview', name: form.name, price: price || 0, unit: form.unit, size_options: sizeDraftToConfig(form.sizes) })
    : null;

  // Required before saving (mirrors saveProductAction)
  const readiness = [
    { ok: form.name.trim().length >= 2, label: 'Product name' },
    { ok: form.short_description.trim().length > 0, label: 'Short description' },
    { ok: priceOk, label: 'Selling price' },
    { ok: form.unit.trim().length > 0, label: 'Unit (litre, kg, dozen…)' },
    ...(form.sizes.enabled ? [{ ok: sizeErrors.length === 0, label: 'Sizes and their prices' }] : []),
    { ok: Boolean(form.primary_image) && !imageUrlBad && !uploading, label: 'Product photo' },
  ];
  const ready = readiness.every((r) => r.ok) && !categoryMissing;

  // Where the product will show up on the website (same rules as lib/marketplace.ts)
  const active = form.is_active;
  const placements = [
    { ok: active, label: 'Shop page (/products)', hint: 'Turn on "Active" to show it in the shop' },
    {
      ok: active && Boolean(category) && category?.is_active !== false,
      warn: !category || category.is_active === false,
      label: category ? `Category: ${category.name}` : 'A category section',
      hint: !category
        ? 'Uncategorized: it will not appear under any category. Choose one below.'
        : category.is_active === false
          ? 'This category is hidden from the shop'
          : 'Turn on "Active"',
    },
    { ok: active && form.show_on_homepage, label: 'Homepage storefront', hint: active ? 'Turn on "Show on homepage"' : 'Turn on "Active"' },
    {
      ok: active && form.show_on_homepage && form.is_featured,
      label: 'Featured picks (starred)',
      hint: 'Optional: turn on "Featured" to pin it there',
    },
    {
      ok: active && form.stock !== '' && stock > 0,
      warn: form.stock !== '' && stock <= 0,
      label: 'Customers can order it',
      hint: stock <= 0 ? 'Stock is 0: it shows as "Out of stock"' : 'Turn on "Active"',
    },
  ];

  const uploadPhoto = async (file: File) => {
    setUploadError('');
    setUploading(true);
    const preview = URL.createObjectURL(file);
    setLocalPreview(preview);
    try {
      const prepared = await preparePhoto(file);
      if (prepared.size > 5 * 1024 * 1024) throw new Error('This photo is still larger than 5 MB after resizing. Please choose a smaller one.');
      const data = new FormData();
      data.append('file', prepared);
      const result = await uploadProductImageAction(data);
      if (result.success && result.url) {
        set('primary_image', result.url);
        setShowUrlInput(false);
      } else {
        setUploadError(result.error || 'The photo could not be uploaded.');
      }
    } catch (err: any) {
      setUploadError(err?.message || 'The photo could not be uploaded.');
    } finally {
      setLocalPreview(null);
      URL.revokeObjectURL(preview);
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleQuickAddCategory = async () => {
    if (!newCatName.trim()) return;
    setNewCatLoading(true);
    setNewCatError('');
    const res = await saveCategoryAction({ name: newCatName.trim(), is_active: true });
    setNewCatLoading(false);
    if (res.success && res.category) {
      await loadCategories();
      set('category_id', res.category.id);
      setNewCatName('');
      setShowQuickCategory(false);
    } else {
      setNewCatError(res.error || 'Could not create the category.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const addAnother = addAnotherRef.current;
    addAnotherRef.current = false;
    if (saving || uploading) return;
    if (!ready) {
      setFormError(categoryMissing ? 'The selected category no longer exists. Choose another one.' : 'Complete the checklist on the right before saving.');
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setSaving(true);
    setFormError('');
    setSavedMessage('');
    const payload: Partial<Product> = {
      id: form.id,
      name: form.name.trim(),
      slug: slugify(form.slug || form.name),
      short_description: form.short_description.trim(),
      full_description: form.full_description.trim(),
      price,
      // A "was" price at or below the selling price is not a discount: don't save one
      compare_at_price: hasDiscount ? compareAt : null,
      currency: initialProduct?.currency || 'Rs.',
      sku: form.sku.trim(),
      unit: form.unit.trim(),
      weight_volume: form.weight_volume.trim(),
      stock: Math.max(0, Math.round((stock || 0) * 100) / 100),
      size_options: sizeDraftToConfig(form.sizes) as Product['size_options'],
      category_id: form.category_id || null,
      is_active: form.is_active,
      is_featured: form.is_featured,
      show_on_homepage: form.show_on_homepage,
      primary_image: form.primary_image.trim(),
      seo_title: form.seo_title.trim(),
      seo_description: form.seo_description.trim(),
    };

    try {
      const res = await saveProductAction(payload);
      // Even a partly failed create returns the new id: switch to editing it so a retry updates
      // the same product instead of creating a duplicate
      if (res.product?.id && !form.id) setForm((prev) => ({ ...prev, id: res.product!.id }));
      if (!res.success) {
        setFormError(res.error || 'The product could not be saved.');
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const saved = { ...form, id: res.product?.id || form.id, slug: res.product?.slug || payload.slug! };
      setSavedSnapshot(JSON.stringify(saved));
      const message = `"${payload.name}" ${isEdit ? 'updated' : 'added'}`;
      if (addAnother) {
        const fresh = toFormState();
        setForm(fresh);
        setSavedSnapshot(JSON.stringify(fresh));
        setSlugTouched(false);
        setSavedMessage(`${message}. Add the next one below.`);
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        router.push(`/admin/products?saved=${encodeURIComponent(message)}`);
        router.refresh();
      }
    } catch (err: any) {
      setFormError(err?.message || 'The product could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    if (dirty && !confirm('You have unsaved changes. Leave without saving?')) return;
    router.push('/admin/products');
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="pb-16">
      {/* Sticky action bar */}
      <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 -mt-6 px-4 sm:px-6 lg:px-8 py-3 mb-6 bg-slate-50 border-b border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={goBack}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 transition-colors"
              title="Back to products"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">{isEdit ? form.name || 'Edit product' : 'Add a new product'}</h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                {dirty ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true"></span> Unsaved changes
                  </>
                ) : isEdit ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span> All changes saved
                  </>
                ) : (
                  'Fill in the details, then save'
                )}
                <span className="hidden sm:inline text-slate-400">· Ctrl+S to save</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isEdit && form.is_active && form.slug && (
              <Link
                href={`/products/${form.slug}`}
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-400 text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> View in shop
              </Link>
            )}
            {!isEdit && (
              <button
                type="submit"
                onClick={() => (addAnotherRef.current = true)}
                disabled={saving || uploading}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-slate-400 text-xs font-semibold disabled:opacity-50"
              >
                Save &amp; add another
              </button>
            )}
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-sm transition-colors disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Save product'}
            </button>
          </div>
        </div>
      </div>

      {savedMessage && (
        <div role="status" className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{savedMessage}</span>
        </div>
      )}

      {formError && (
        <div role="alert" className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main column */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          <Section title="Product details" description="What customers see on the product card and page.">
            <div>
              <label htmlFor="pf-name" className={labelCls}>
                Product name *
              </label>
              <input
                id="pf-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((prev) => ({ ...prev, name, slug: slugTouched ? prev.slug : slugify(name) }));
                }}
                placeholder="e.g. Fresh Farm Whole Milk"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pf-slug" className={labelCls}>
                Page address
              </label>
              <div className="flex items-stretch rounded-xl border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500">
                <span className="hidden sm:flex items-center px-3 bg-slate-50 text-slate-500 text-xs font-mono border-r border-slate-200">/products/</span>
                <input
                  id="pf-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', e.target.value);
                  }}
                  onBlur={() => set('slug', slugify(form.slug || form.name))}
                  placeholder="fresh-farm-whole-milk"
                  className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono text-slate-900 focus:outline-none"
                />
              </div>
              {isEdit && initialProduct?.slug && form.slug !== initialProduct.slug && (
                <p className="mt-1.5 text-xs text-amber-700">Changing the address breaks old links to this product.</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="pf-short" className={labelCls}>
                  Short description *
                </label>
                <span className={`text-[11px] font-mono ${form.short_description.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {form.short_description.length}/160
                </span>
              </div>
              <input
                id="pf-short"
                type="text"
                value={form.short_description}
                onChange={(e) => set('short_description', e.target.value)}
                placeholder="Pure, creamy milk delivered fresh every morning."
                className={inputCls}
              />
              <p className="mt-1.5 text-xs text-slate-500">Shown on product cards. Keep it to one sentence.</p>
            </div>

            <div>
              <label htmlFor="pf-full" className={labelCls}>
                Full description
              </label>
              <textarea
                id="pf-full"
                rows={5}
                value={form.full_description}
                onChange={(e) => set('full_description', e.target.value)}
                placeholder="Where it comes from, how it is made, nutrition, storage tips…"
                className={inputCls}
              />
              <p className="mt-1.5 text-xs text-slate-500">Shown on the product page. Leave empty to use the short description.</p>
            </div>
          </Section>

          <Section title="Photo" description="Resized automatically before upload (longest side 1600px). JPG, PNG, WEBP or GIF.">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadPhoto(file);
              }}
            />
            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 items-start">
              <div className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 card-photo-bg">
                {previewImage ? (
                  <Image src={previewImage} alt="Product photo" fill unoptimized sizes="180px" className={`object-cover ${uploading ? 'opacity-60' : ''}`} />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-xs gap-1">
                    <ImagePlus className="w-7 h-7" />
                    No photo yet
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white text-xs gap-1">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Uploading…
                  </div>
                )}
                {form.primary_image && !uploading && (
                  <button
                    type="button"
                    onClick={() => set('primary_image', '')}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 text-red-600 hover:bg-red-50 shadow"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !uploading && fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file && !uploading) uploadPhoto(file);
                  }}
                  className={`flex flex-col items-center justify-center gap-1.5 px-4 py-7 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors ${
                    dragOver ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50'
                  }`}
                >
                  <Upload className="w-5 h-5 text-emerald-600" />
                  <span className="text-sm font-semibold text-slate-800">{form.primary_image ? 'Replace photo' : 'Upload a photo'}</span>
                  <span className="text-xs text-slate-500">Click or drag an image here</span>
                </div>

                {uploadError && (
                  <p className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {uploadError}
                  </p>
                )}

                {showUrlInput || (form.primary_image && imageUrlBad) ? (
                  <div>
                    <label htmlFor="pf-image-url" className={labelCls}>
                      Or paste an image link
                    </label>
                    <input
                      id="pf-image-url"
                      type="url"
                      value={form.primary_image}
                      onChange={(e) => set('primary_image', e.target.value.trim())}
                      placeholder="https://…supabase.co/… or https://images.unsplash.com/…"
                      className={`${inputCls} font-mono text-xs ${imageUrlBad ? 'border-red-400 focus:ring-red-400' : ''}`}
                    />
                    {imageUrlBad && (
                      <p className="mt-1.5 text-xs text-red-700">
                        The shop can only show photos uploaded here or links from Supabase / Unsplash. Please upload this photo instead.
                      </p>
                    )}
                  </div>
                ) : (
                  <button type="button" onClick={() => setShowUrlInput(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900">
                    <Link2 className="w-3.5 h-3.5" /> Use an image link instead
                  </button>
                )}
              </div>
            </div>
          </Section>

          <Section title="Price & stock">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="pf-price" className={labelCls}>
                  Selling price (Rs.) *
                </label>
                <input
                  id="pf-price"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  value={form.price}
                  onChange={(e) => set('price', e.target.value)}
                  placeholder="250"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="pf-compare" className={labelCls}>
                  Was price (optional)
                </label>
                <input
                  id="pf-compare"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={form.compare_at_price}
                  onChange={(e) => set('compare_at_price', e.target.value)}
                  placeholder="Leave empty for no discount"
                  className={`${inputCls} font-mono ${discountInvalid ? 'border-amber-400' : ''}`}
                />
                {hasDiscount && (
                  <p className="mt-1.5 text-xs text-emerald-700 font-semibold">
                    Shows −{Math.round((1 - price / compareAt) * 100)}% (save Rs. {compareAt - price})
                  </p>
                )}
                {discountInvalid && <p className="mt-1.5 text-xs text-amber-700">Must be higher than the selling price to show a discount.</p>}
              </div>
              <div>
                <label htmlFor="pf-stock" className={labelCls}>
                  Stock *
                </label>
                <input
                  id="pf-stock"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={form.stock}
                  onChange={(e) => set('stock', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
                {form.stock !== '' && stock <= 0 && <p className="mt-1.5 text-xs text-amber-700">Shows as &quot;Out of stock&quot;.</p>}
              </div>
            </div>

            <div>
              <label htmlFor="pf-unit" className={labelCls}>
                Sold per (unit) *
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {UNIT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => set('unit', preset.value)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      form.unit.toLowerCase() === preset.value ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input id="pf-unit" type="text" value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="Or type your own (e.g. crate)" className={inputCls} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pf-size" className={labelCls}>
                  Size / pack label
                </label>
                <input
                  id="pf-size"
                  type="text"
                  value={form.weight_volume}
                  onChange={(e) => set('weight_volume', e.target.value)}
                  placeholder="e.g. 1 Litre Glass Bottle"
                  className={inputCls}
                />
                <div className="flex flex-wrap gap-1 mt-2">
                  {WEIGHT_VOLUME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => set('weight_volume', preset)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="pf-sku" className={labelCls}>
                  SKU (optional)
                </label>
                <input id="pf-sku" type="text" value={form.sku} onChange={(e) => set('sku', e.target.value)} placeholder="Your own stock code" className={`${inputCls} font-mono`} />
              </div>
            </div>
          </Section>

          <Section
            title="Sizes (optional)"
            description={`Let customers choose ½ kg, 1 kg, 2 kg… or a custom amount. Stock is counted in ${form.unit || 'units'}.`}
          >
            <SizeOptionsEditor
              value={form.sizes}
              onChange={(next) => set('sizes', next)}
              unit={form.unit}
              productName={form.name}
              basePrice={priceOk ? price : 0}
            />
          </Section>

          <Section title="Search engines (optional)" description="Leave empty to use the product name and short description.">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="pf-seo-title" className={labelCls}>
                  SEO title
                </label>
                <span className={`text-[11px] font-mono ${form.seo_title.length > 60 ? 'text-amber-600' : 'text-slate-400'}`}>{form.seo_title.length}/60</span>
              </div>
              <input
                id="pf-seo-title"
                type="text"
                value={form.seo_title}
                onChange={(e) => set('seo_title', e.target.value)}
                placeholder={form.name ? `${form.name} | Farm Fresh Dairy` : 'Fresh Whole Milk | Farm Fresh Dairy'}
                className={inputCls}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="pf-seo-desc" className={labelCls}>
                  SEO description
                </label>
                <span className={`text-[11px] font-mono ${form.seo_description.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {form.seo_description.length}/160
                </span>
              </div>
              <textarea
                id="pf-seo-desc"
                rows={2}
                value={form.seo_description}
                onChange={(e) => set('seo_description', e.target.value)}
                placeholder={form.short_description || 'Order fresh farm milk delivered to your door in Islamabad.'}
                className={inputCls}
              />
            </div>
          </Section>
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <Section title="Category & visibility">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="pf-category" className={`${labelCls} !mb-0`}>
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickCategory(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                >
                  <FolderPlus className="w-3.5 h-3.5" /> New
                </button>
              </div>
              <select id="pf-category" value={form.category_id} onChange={(e) => set('category_id', e.target.value)} className={inputCls}>
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.is_active === false ? ' (hidden)' : ''}
                  </option>
                ))}
                {categoryMissing && <option value={form.category_id}>Deleted category: choose another</option>}
              </select>
              {categoryMissing && <p className="mt-1.5 text-xs text-red-700">This category was deleted. Choose another one.</p>}
            </div>

            <div className="divide-y divide-slate-100 -my-1">
              <Toggle checked={form.is_active} onChange={(v) => set('is_active', v)} label="Active" hint="Visible and orderable in the shop" />
              <Toggle checked={form.show_on_homepage} onChange={(v) => set('show_on_homepage', v)} label="Show on homepage" hint="Listed in the homepage storefront" />
              <Toggle checked={form.is_featured} onChange={(v) => set('is_featured', v)} label="Featured" hint="Pinned first in Featured picks" />
            </div>
          </Section>

          <Section title="Where it will appear">
            <ul className="-my-1">
              {placements.map((p) => (
                <CheckRow key={p.label} ok={p.ok} warn={p.warn} label={p.label} hint={p.hint} />
              ))}
            </ul>
          </Section>

          <Section title="Live preview" description="How the card looks in the shop.">
            <div className="card-lux rounded-[1.5rem] overflow-hidden max-w-[320px] mx-auto">
              <div className="p-2.5 pb-0">
                <div className="relative aspect-[4/3] rounded-[1.1rem] card-photo-bg overflow-hidden">
                  {previewImage && <Image src={previewImage} alt="" fill unoptimized sizes="320px" className="object-cover" />}
                  {category && (
                    <span className="absolute top-3 left-3 glass-chip max-w-[70%] truncate text-farm-900 text-[10px] font-mono uppercase font-bold tracking-wider px-3 py-1 rounded-full">
                      {category.name}
                    </span>
                  )}
                  {hasDiscount && (
                    <span className="absolute top-3 right-3 bg-brand-yellow text-farm-950 font-mono font-bold text-[11px] px-2.5 py-1 rounded-xl">
                      −{Math.round((1 - price / compareAt) * 100)}%
                    </span>
                  )}
                </div>
              </div>
              <div className="px-4 pt-3 pb-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wide text-earth-500 truncate">
                    {previewSize ? 'Sizes available' : form.weight_volume || `Per ${form.unit || 'unit'}`}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      stock > 0 ? 'text-farm-800 bg-farm-50 border-farm-200' : 'text-earth-600 bg-earth-100 border-earth-200'
                    }`}
                  >
                    {stock > 0 ? 'In Stock Daily' : 'Out of Stock'}
                  </span>
                </div>
                <p className="font-serif text-lg font-bold text-earth-900 leading-snug line-clamp-1">{form.name || 'Product name'}</p>
                <p className="text-earth-600 text-xs line-clamp-2 min-h-[2rem]">{form.short_description || 'Short description appears here.'}</p>
                <div className="flex items-baseline gap-1.5 pt-1">
                  <span className="text-xs font-bold text-farm-700">Rs.</span>
                  <span className="font-serif text-2xl font-bold text-farm-950 tabular-nums">{previewSize ? previewSize.price : priceOk ? price : '—'}</span>
                  {hasDiscount && !previewSize && <span className="text-xs text-earth-400 line-through font-mono">Rs. {compareAt}</span>}
                  <span className="text-[10px] text-earth-500 font-mono">/ {previewSize ? previewSize.label : form.unit || 'unit'}</span>
                </div>
              </div>
            </div>
          </Section>

          <Section title="Ready to save?">
            <ul className="-my-1">
              {readiness.map((r) => (
                <CheckRow key={r.label} ok={r.ok} label={r.label} hint="Required" />
              ))}
            </ul>
          </Section>
        </aside>
      </div>

      {/* Quick add category */}
      {showQuickCategory && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="qc-title">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="qc-title" className="font-bold text-slate-900 text-base flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-emerald-600" /> New category
              </h3>
              <button type="button" onClick={() => setShowQuickCategory(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            {newCatError && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{newCatError}</div>}
            <div>
              <label htmlFor="qc-name" className={labelCls}>
                Category name *
              </label>
              <input
                id="qc-name"
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickAddCategory();
                  }
                }}
                placeholder="e.g. Desi Eggs"
                className={inputCls}
                autoFocus
              />
              <p className="mt-1.5 text-xs text-slate-500">It is saved right away and selected for this product.</p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowQuickCategory(false)} className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-100">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleQuickAddCategory}
                disabled={newCatLoading || newCatName.trim().length < 2}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
              >
                {newCatLoading ? 'Creating…' : 'Create & select'}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
