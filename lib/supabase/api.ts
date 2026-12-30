import { checkSizeConfig } from '@/lib/sizes';
import { Product, ProductImage, Category, FarmValue, ProcessStep, DeliveryRegion, Testimonial, HomepagePromise } from '../types';
import { INITIAL_VALUES, INITIAL_PROCESS, INITIAL_DELIVERY, INITIAL_PROMISE } from './mock-data';
import { getServerProductsStore, upsertServerProduct, getServerCategoriesStore, getServerTestimonialsStore } from './products-store';
import { createAdminClient } from './admin';
import { createBrowserClient } from '@supabase/ssr';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

const isClient = typeof window !== 'undefined';

function getDbClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (isClient && supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('your-project-id')) {
    try {
      return createBrowserClient(supabaseUrl, supabaseAnonKey);
    } catch (e) {}
  }

  try {
    const admin = createAdminClient();
    if (admin) return admin;
  } catch (e) {}

  if (supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('your-project-id')) {
    return createSupabaseClient(supabaseUrl, supabaseAnonKey);
  }
  return null;
}

// Safe helper for optional local persistence during dev mode
function getLocalFallback<T>(key: string, initial: T): T {
  if (!isClient) return initial;
  try {
    const item = localStorage.getItem(`farm_fresh_${key}`) || localStorage.getItem(`pure_pastures_${key}`);
    return item ? JSON.parse(item) : initial;
  } catch (e) {
    return initial;
  }
}

function normalizeProductRecord(p: any): Product {
  const shortDesc = p.short_description || p.description || '';
  const fullDesc = p.full_description || p.description || p.short_description || '';

  const rawImages: any[] = Array.isArray(p.images) ? p.images : [];
  const normalizedImages: ProductImage[] = rawImages.map((img) => {
    const link = img.url || img.image_url || '';
    return {
      id: img.id || `img-${Date.now()}`,
      product_id: img.product_id,
      image_url: link,
      url: link,
      is_primary: Boolean(img.is_primary),
      sort_order: img.sort_order || 1,
      alt_text: img.alt_text || p.name,
    };
  });

  const primaryFromList =
    normalizedImages.find((img) => img.is_primary)?.image_url ||
    normalizedImages[0]?.image_url;

  const resolvedImage =
    primaryFromList ||
    p.primary_image ||
    p.image_url ||
    p.url ||
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=1000&q=80';

  return {
    ...p,
    short_description: shortDesc,
    full_description: fullDesc,
    description: p.description || shortDesc || fullDesc,
    images: normalizedImages,
    primary_image: resolvedImage,
    size_options: checkSizeConfig(p.size_options, p.unit, p.name).config,
  };
}

// ---------------- PRODUCTS ----------------
export async function getProducts(options?: { categorySlug?: string; featuredOnly?: boolean; search?: string }): Promise<Product[]> {
  const normalizeSlug = (s?: string) => (s || '').toLowerCase().replace(/^\/+|\/+$/g, '').trim();
  const targetCategorySlug = options?.categorySlug && options.categorySlug !== 'all'
    ? normalizeSlug(options.categorySlug)
    : null;

  // Source of truth: Supabase DB → server memory store → empty
  const serverStore = getServerProductsStore();
  const allCategories = getServerCategoriesStore();
  const categoryMap = new Map(allCategories.map(c => [c.id, c]));

  let dbSuccess = false;
  let rawList: Product[] = [];

  try {
    const client = getDbClient();
    if (client) {
      const { data, error } = await client
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      // A configured database that errors is an error: a partial list from this server's memory would
      // look complete but silently miss products
      if (error) throw new Error(`Could not load products: ${error.message}`);
      rawList = (data as any[]).map(normalizeProductRecord);
      dbSuccess = true;
    }
  } catch (err) {
    if (getDbClient()) throw err;
    console.warn('Database getProducts fetch notice:', err);
  }

  // Only fall back to server memory store if database query failed / unreachable
  if (!dbSuccess) {
    const serverStore = getServerProductsStore();
    rawList = serverStore.map(normalizeProductRecord);
  }

  // Attach category if missing
  rawList.forEach(p => {
    if (!p.category && p.category_id && categoryMap.has(p.category_id)) {
      p.category = categoryMap.get(p.category_id);
    }
  });

  // Filter out inactive products
  let filtered = rawList.filter(p => p.is_active !== false);

  if (options?.featuredOnly) {
    filtered = filtered.filter(p => p.is_featured === true);
  }

  if (targetCategorySlug) {
    filtered = filtered.filter(p => {
      const prodCatSlug = normalizeSlug(p.category?.slug);
      const prodCatId = (p.category_id || '').trim();
      return prodCatSlug === targetCategorySlug || prodCatId === targetCategorySlug;
    });
  }

  if (options?.search) {
    const q = options.search.toLowerCase().trim();
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.short_description || '').toLowerCase().includes(q) ||
      (p.full_description || '').toLowerCase().includes(q)
    );
  }

  return filtered;
}

export async function getAllProductsAdmin(): Promise<Product[]> {
  const serverStore = getServerProductsStore();
  const allCategories = getServerCategoriesStore();
  const categoryMap = new Map(allCategories.map(c => [c.id, c]));

  let dbSuccess = false;
  let adminProducts: Product[] = [];

  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .order('created_at', { ascending: false });

      if (error) throw new Error(`Could not load products: ${error.message}`);
      adminProducts = (data as any[]).map(normalizeProductRecord);
      dbSuccess = true;
    }
  } catch (err) {
    if (getDbClient()) throw err;
    console.warn('Admin products DB fetch fallback:', err);
  }

  // Only fall back to server store if DB query failed / unreachable
  if (!dbSuccess) {
    const serverStore = getServerProductsStore();
    adminProducts = serverStore.map(normalizeProductRecord);
  }

  // Attach category if missing
  adminProducts.forEach(p => {
    if (!p.category && p.category_id && categoryMap.has(p.category_id)) {
      p.category = categoryMap.get(p.category_id);
    }
  });

  return adminProducts;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .eq('slug', slug)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw new Error(`Could not load the product: ${error.message}`);
      if (!data) return null; // Authoritative: product does not exist in DB
      const mapped = normalizeProductRecord(data);
      upsertServerProduct(mapped);
      return mapped;
    }
  } catch (err) {
    if (getDbClient()) throw err;
    console.warn('Product by slug DB fetch fallback:', err);
  }

  // Only fall back to server store if DB is not configured / errored
  const serverStore = getServerProductsStore();
  const found = serverStore.find(p => p.slug === slug && p.is_active !== false);
  return found ? normalizeProductRecord(found) : null;
}

export async function getProductById(id: string): Promise<Product | null> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .eq('id', id)
        .maybeSingle();

      if (error) throw new Error(`Could not load the product: ${error.message}`);
      if (!data) return null; // Authoritative: product does not exist in DB
      const mapped = normalizeProductRecord(data);
      upsertServerProduct(mapped);
      return mapped;
    }
  } catch (err) {
    if (getDbClient()) throw err;
    console.warn('Product by ID DB fetch fallback:', err);
  }

  const serverStore = getServerProductsStore();
  const found = serverStore.find(p => p.id === id);
  return found ? normalizeProductRecord(found) : null;
}

// ---------------- CATEGORIES ----------------
export async function getCategories(): Promise<Category[]> {
  const memoryCats = getServerCategoriesStore();

  try {
    const adminClient = getDbClient();
    if (adminClient) {
      let res = await adminClient
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (res.error && res.error.message?.includes('is_active')) {
        res = await adminClient
          .from('categories')
          .select('*')
          .order('sort_order', { ascending: true });
      }

      // The database is the source of truth whenever it answers (even with no rows). The memory/demo
      // list is only for running without a database: mixing it in brought deleted demo categories back
      // on every new server instance, and products saved into them silently lost their category.
      if (!res.error && Array.isArray(res.data)) {
        const dbCats = res.data.map((c: any) => ({
          ...c,
          slug: (c.slug || '').replace(/^\/+|\/+$/g, ''),
          is_active: c.is_active !== undefined ? Boolean(c.is_active) : true,
        })) as Category[];
        return dbCats.filter((c) => c.is_active !== false);
      }
    }
  } catch (err) {}

  return memoryCats
    .map(c => ({ ...c, slug: (c.slug || '').replace(/^\/+|\/+$/g, '') }))
    .filter((c) => c.is_active !== false);
}

export async function getAllCategoriesAdmin(): Promise<Category[]> {
  const memoryCats = getServerCategoriesStore();

  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const res = await adminClient
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });

      // Database only (see getCategories): never offer a category the database doesn't have
      if (!res.error && Array.isArray(res.data)) {
        return res.data.map((c: any) => ({
          ...c,
          slug: (c.slug || '').replace(/^\/+|\/+$/g, ''),
          is_active: c.is_active !== undefined ? Boolean(c.is_active) : true,
        })) as Category[];
      }
    }
  } catch (err) {}

  return memoryCats;
}

// ---------------- ORDERS ----------------
// ---------------- FARM VALUES ----------------
export async function getFarmValues(): Promise<FarmValue[]> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('farm_values')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        return data as FarmValue[];
      }
    }
  } catch (err) {}

  return getLocalFallback<FarmValue[]>('values', INITIAL_VALUES).filter(v => v.is_active);
}

// ---------------- PROCESS STEPS ----------------
export async function getProcessSteps(): Promise<ProcessStep[]> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('process_steps')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        return data as ProcessStep[];
      }
    }
  } catch (err) {}

  return getLocalFallback<ProcessStep[]>('process', INITIAL_PROCESS).filter(p => p.is_active);
}

// ---------------- DELIVERY REGIONS ----------------
export async function getDeliveryRegions(): Promise<DeliveryRegion[]> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('delivery_regions')
        .select('*, areas:delivery_areas(*)')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        return data as DeliveryRegion[];
      }
    }
  } catch (err) {}

  return getLocalFallback<DeliveryRegion[]>('delivery', INITIAL_DELIVERY);
}

// ---------------- TESTIMONIALS ----------------
export async function getTestimonials(): Promise<Testimonial[]> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('testimonials')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      // Whatever the database says is final, even none: demo reviews must not reappear when the
      // admin hides or deletes the last real one
      if (!error && Array.isArray(data)) {
        return data as Testimonial[];
      }
    }
  } catch (err) {}

  const serverStore = getServerTestimonialsStore();
  return serverStore.filter(t => t.is_active);
}

// ---------------- HOMEPAGE CMS ----------------
export async function getHomepagePromise(): Promise<HomepagePromise> {
  try {
    const adminClient = getDbClient();
    if (adminClient) {
      const { data, error } = await adminClient
        .from('homepage_sections')
        .select('content_json, title, subtitle')
        .eq('section_key', 'promise')
        .single();

      if (!error && data && data.content_json) {
        return {
          ...INITIAL_PROMISE,
          ...data.content_json,
          heading: data.title || data.content_json.heading || INITIAL_PROMISE.heading,
          subtitle: data.subtitle ?? data.content_json.subtitle ?? INITIAL_PROMISE.subtitle,
        };
      }
    }
  } catch (err) {}

  return getLocalFallback<HomepagePromise>('cms_promise', INITIAL_PROMISE);
}

