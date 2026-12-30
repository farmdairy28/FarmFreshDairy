'use server';

import { adminGuard } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { Product } from '@/lib/types';
import { ProductSchema } from '@/lib/validations';
import { upsertServerProduct, deleteServerProduct } from '@/lib/supabase/products-store';
import { revalidatePath } from 'next/cache';
import { isAllowedImageUrl } from '@/lib/image-hosts';
import { checkSizeConfig } from '@/lib/sizes';

const SIZES_MIGRATION_NOTE =
  'The product was saved, but its sizes were not: the database needs one update first. In Supabase, open SQL Editor and run supabase/migrations/20261231_product_sizes.sql, then save this product again.';

function isValidUUID(str?: string | null): boolean {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
}

function extractMissingColumn(errorMessage?: string | null): string | null {
  if (!errorMessage || typeof errorMessage !== 'string') return null;
  const matchPostgrest = errorMessage.match(/Could not find the '([^']+)' column/i);
  if (matchPostgrest && matchPostgrest[1]) return matchPostgrest[1];
  const matchPostgres = errorMessage.match(/column ["']([^"']+)["'](?: of relation)? does not exist/i);
  if (matchPostgres && matchPostgres[1]) return matchPostgres[1];
  return null;
}

function isCategoryError(message?: string | null): boolean {
  const m = (message || '').toLowerCase();
  return m.includes('category_id') || (m.includes('foreign key') && m.includes('categor'));
}

/** The photo link of a product_images row: live tables use `url`, newer schemas use `image_url`. */
function imageRowUrl(row: any): string {
  return String(row?.url || row?.image_url || '');
}

/** Column named in a PostgREST "missing column" error, e.g. "column product_images.image_url does not exist". */
function missingColumnName(message?: string | null): string | null {
  if (!message) return null;
  const m =
    message.match(/column\s+(?:"?[a-z_]+"?\.)?"?([a-z_]+)"?\s+(?:of relation "[^"]+"\s+)?does not exist/i) ||
    message.match(/Could not find the '([^']+)' column/i);
  return m ? m[1] : null;
}

/**
 * Makes `primaryImage` the product's main photo. Inserts the new row before removing the old ones,
 * so a failed write never leaves the product without a photo. Works with either photo column name
 * (`url` or `image_url`) and skips optional columns the table does not have. Returns an error or null.
 */
async function syncProductImage(adminClient: any, productId: string, primaryImage: string, altText: string): Promise<string | null> {
  const cleanUrl = primaryImage.trim();
  if (!cleanUrl || !isValidUUID(productId)) return null;

  const { data: existing, error: readError } = await adminClient
    .from('product_images')
    .select('*')
    .eq('product_id', productId);
  if (readError) return readError.message;
  const rows: any[] = existing || [];
  if (rows.length === 1 && imageRowUrl(rows[0]) === cleanUrl && rows[0].is_primary !== false) return null;

  // Prefer the column the existing rows already use; otherwise start with `url` (the live schema).
  const urlColumn = rows.some((r) => r && 'image_url' in r && !('url' in r)) ? 'image_url' : 'url';
  const payload: Record<string, unknown> = {
    product_id: productId,
    [urlColumn]: cleanUrl,
    is_primary: true,
    sort_order: 0,
    alt_text: altText.slice(0, 200),
  };
  const triedUrlColumns = new Set<string>([urlColumn]);

  let insertedId: string | null = null;
  let lastError = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, error } = await adminClient.from('product_images').insert(payload).select('id').single();
    if (!error && data?.id) {
      insertedId = data.id;
      break;
    }
    lastError = error?.message || 'Could not save the image.';
    const missing = missingColumnName(lastError);
    if (missing === 'url' || missing === 'image_url') {
      const other = missing === 'url' ? 'image_url' : 'url';
      if (triedUrlColumns.has(other)) break;
      delete payload[missing];
      payload[other] = cleanUrl;
      triedUrlColumns.add(other);
    } else if (missing && missing in payload && missing !== 'product_id') {
      delete payload[missing];
    } else {
      break;
    }
  }
  if (!insertedId) return lastError;

  const { error: cleanupError } = await adminClient
    .from('product_images')
    .delete()
    .eq('product_id', productId)
    .neq('id', insertedId);
  if (cleanupError) console.error('[syncProductImage cleanup]:', cleanupError.message);
  return null;
}

export async function saveProductAction(
  productData: Partial<Product>
): Promise<{ success: boolean; product?: Product; error?: string }> {
  const denied = await adminGuard();
  if (denied) return denied;

  try {
    // 1. Validate inputs
    const validated = ProductSchema.safeParse(productData);
    if (!validated.success) {
      console.error('[Product Validation Error]:', validated.error.errors);
      return {
        success: false,
        error: validated.error.errors[0]?.message || 'Invalid product data',
      };
    }

    const cleanSlug = (productData.slug || productData.name || 'product')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const primaryImage = (productData.primary_image || '').trim();
    if (!primaryImage) {
      return { success: false, error: 'Add a product photo: upload one, or paste an image link.' };
    }
    if (!isAllowedImageUrl(primaryImage)) {
      return {
        success: false,
        error: 'This image link cannot be shown in the shop. Please upload the photo instead (links from Supabase or Unsplash also work).',
      };
    }

    // Category: empty means "Uncategorized" on purpose. A chosen category must really exist in the
    // database: it used to be dropped silently, so the product stayed Uncategorized while the save
    // reported success.
    const requestedCategoryId = (productData.category_id || '').trim();
    if (requestedCategoryId && !isValidUUID(requestedCategoryId)) {
      return { success: false, error: 'The selected category no longer exists. Refresh the page and choose the category again.' };
    }
    const safeCategoryId = requestedCategoryId || null;

    const stockVal =
      productData.stock !== undefined && !isNaN(Number(productData.stock))
        ? Math.max(0, Math.round(Number(productData.stock) * 100) / 100)
        : 100;

    // Sizes (½ kg, 1 kg, custom...): checked here too, never trusted from the form as sent
    const sizeCheck = checkSizeConfig(productData.size_options, productData.unit, productData.name);
    if (sizeCheck.errors.length > 0) return { success: false, error: sizeCheck.errors[0] };
    const sizeConfig = sizeCheck.config;
    let sizesDropped = false;

    const shortDesc = (productData.short_description || (productData as any).description || '').trim();
    // Saved exactly as typed, so it can be cleared (the shop shows the short description when empty)
    const fullDesc = (productData.full_description ?? '').trim();

    if (!shortDesc) {
      return {
        success: false,
        error: 'Short description is required',
      };
    }

    const basePayload: Record<string, any> = {
      name: productData.name!.trim(),
      slug: cleanSlug,
      short_description: shortDesc,
      full_description: fullDesc,
      description: shortDesc || fullDesc,
      price: Number(productData.price),
      compare_at_price: productData.compare_at_price ? Number(productData.compare_at_price) : null,
      currency: productData.currency || 'Rs.',
      category_id: safeCategoryId,
      sku: productData.sku?.trim() || null,
      unit: productData.unit?.trim() || 'litre',
      weight_volume: productData.weight_volume?.trim() || null,
      stock: stockVal,
      is_active: productData.is_active !== undefined ? Boolean(productData.is_active) : true,
      is_featured: productData.is_featured !== undefined ? Boolean(productData.is_featured) : false,
      show_on_homepage: productData.show_on_homepage !== undefined ? Boolean(productData.show_on_homepage) : true,
      seo_title: productData.seo_title?.trim() || null,
      seo_description: productData.seo_description?.trim() || null,
      updated_at: new Date().toISOString(),
    };
    // Only written when the form sends sizes, so saving from an older form never clears them
    if (productData.size_options !== undefined) basePayload.size_options = sizeConfig;
    // Only touch availability when the form sends it (a missing field must not reset it to true)
    if (typeof productData.availability === 'boolean') basePayload.availability = productData.availability;

    let savedProductRecord: Product | null = null;
    const adminClient = createAdminClient();

    if (adminClient && safeCategoryId) {
      const { data: cat, error: catError } = await adminClient
        .from('categories')
        .select('id')
        .eq('id', safeCategoryId)
        .maybeSingle();
      if (catError) return { success: false, error: `Could not check the category: ${catError.message}` };
      if (!cat) return { success: false, error: 'The selected category no longer exists. Refresh the page and choose the category again.' };
    }

    if (adminClient) {
      const isExistingDbRecord = isValidUUID(productData.id);

      if (isExistingDbRecord) {
        // UPDATE EXISTING DB RECORD — strip unknown columns on every attempt
        let updatePayload: Record<string, any> = { ...basePayload };
        let updateError: any = null;
        const MAX_ATTEMPTS = 15;

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
          const res = await adminClient
            .from('products')
            .update(updatePayload)
            .eq('id', productData.id)
            .select()
            .single();

          if (!res.error && res.data) {
            savedProductRecord = {
              ...res.data,
              short_description: res.data.short_description || res.data.description || shortDesc,
              full_description: res.data.full_description || res.data.description || fullDesc || shortDesc,
              description: res.data.description || res.data.short_description || res.data.full_description || shortDesc,
              primary_image: primaryImage,
            };
            updateError = null;
            break;
          }

          updateError = res.error;
          const missingCol = extractMissingColumn(res.error?.message);
          if (missingCol && missingCol in updatePayload) {
            if (missingCol === 'size_options' && sizeConfig) sizesDropped = true;
            delete updatePayload[missingCol];
            continue;
          }

          break;
        }

        if (updateError || !savedProductRecord) {
          if (isCategoryError(updateError?.message)) return { success: false, error: 'The selected category no longer exists. Refresh the page and choose the category again.' };
          if (/duplicate|unique/i.test(updateError?.message || '')) {
            return { success: false, error: 'Another product already uses this page address. Change the address (slug) and save again.' };
          }
          const errMsg = updateError?.message || 'Unknown DB update error';
          console.error('[DB Product Update Error]:', errMsg);
          return { success: false, error: `Database update failed: ${errMsg}` };
        }

        const imageError = await syncProductImage(adminClient, productData.id!, primaryImage, basePayload.name);
        if (imageError) {
          return { success: false, error: `The product was saved, but its photo was not: ${imageError}. Please save again.` };
        }
      } else {
        // INSERT NEW DB RECORD — strip unknown columns on every attempt
        let insertPayload: Record<string, any> = {
          ...basePayload,
          created_at: new Date().toISOString(),
        };
        let insertError: any = null;
        const MAX_ATTEMPTS = 15; // allow stripping up to 15 unknown columns

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
          const res = await adminClient
            .from('products')
            .insert(insertPayload)
            .select()
            .single();

          if (!res.error && res.data) {
            savedProductRecord = {
              ...res.data,
              short_description: res.data.short_description || res.data.description || shortDesc,
              full_description: res.data.full_description || res.data.description || fullDesc || shortDesc,
              description: res.data.description || res.data.short_description || res.data.full_description || shortDesc,
              primary_image: primaryImage,
            };
            insertError = null;
            break;
          }

          insertError = res.error;
          const missingCol = extractMissingColumn(res.error?.message);
          if (missingCol && missingCol in insertPayload) {
            if (missingCol === 'size_options' && sizeConfig) sizesDropped = true;
            delete insertPayload[missingCol];
            continue;
          }

          // Duplicate slug → make unique and retry
          if (
            res.error?.message?.toLowerCase().includes('duplicate') ||
            res.error?.message?.toLowerCase().includes('unique')
          ) {
            insertPayload.slug = `${insertPayload.slug}-${Date.now().toString().slice(-4)}`;
            continue;
          }

          // Unrecognised error — stop retrying
          break;
        }

        if (insertError || !savedProductRecord) {
          if (isCategoryError(insertError?.message)) return { success: false, error: 'The selected category no longer exists. Refresh the page and choose the category again.' };
          const errMsg = insertError?.message || 'Unknown DB insert error';
          console.error('[DB Product Insert Error]:', errMsg);
          return { success: false, error: `Database insert failed: ${errMsg}` };
        }

        const imageError = await syncProductImage(adminClient, savedProductRecord!.id, primaryImage, basePayload.name);
        if (imageError) {
          // Return the product so the form switches to editing it: the next save then retries the photo
          upsertServerProduct(savedProductRecord!);
          return {
            success: false,
            product: savedProductRecord!,
            error: `The product was created, but its photo was not saved: ${imageError}. Please save again.`,
          };
        }
      }

    } else {
      // Supabase admin client not configured
      console.error('[Products Action]: Supabase admin client not available. Check SUPABASE_SERVICE_ROLE_KEY in .env.local');
      return { success: false, error: 'Supabase is not configured. Please check your .env.local file (SUPABASE_SERVICE_ROLE_KEY).' };
    }

    // 2. Authoritatively sync with server memory store
    if (savedProductRecord) {
      upsertServerProduct(savedProductRecord);
    }

    // 3. Invalidate Next.js cache across all storefront and admin pages
    try {
      revalidatePath('/', 'layout');
      revalidatePath('/', 'page');
      revalidatePath('/products', 'page');
      revalidatePath('/products', 'layout');
      revalidatePath('/products/[slug]', 'page');
      revalidatePath('/admin/products', 'page');
      revalidatePath('/admin', 'layout');
    } catch (revalidateErr) {
      console.warn('[revalidatePath Notice]:', revalidateErr);
    }

    // Saved without its sizes (column missing): say so, instead of reporting success
    if (sizesDropped) return { success: false, product: savedProductRecord ?? undefined, error: SIZES_MIGRATION_NOTE };

    return {
      success: true,
      product: savedProductRecord,
    };
  } catch (err: any) {
    console.error('Product action error:', err);
    return { success: false, error: err?.message || 'Failed to save product.' };
  }
}

export async function deleteProductAction(
  productId: string
): Promise<{ success: boolean; error?: string; archived?: boolean }> {
  const denied = await adminGuard();
  if (denied) return denied;

  const cleanId = (productId || '').trim();
  if (!isValidUUID(cleanId)) return { success: false, error: 'Invalid product.' };

  const adminClient = createAdminClient();
  if (!adminClient) return { success: false, error: 'Database is not configured (SUPABASE_SERVICE_ROLE_KEY missing).' };

  try {
    // Keep past orders readable: their lines keep the product name and price, only the link is cleared
    const { error: unlinkError } = await adminClient.from('order_items').update({ product_id: null }).eq('product_id', cleanId);
    if (unlinkError) console.error('[deleteProduct unlink order_items]:', unlinkError.message);

    const { data: deleted, error: deleteError } = await adminClient
      .from('products')
      .delete()
      .eq('id', cleanId)
      .select('id');

    let archived = false;
    if (deleteError) {
      // Still referenced somewhere (e.g. an FK without ON DELETE): hide it from the shop instead
      const { data: hidden, error: hideError } = await adminClient
        .from('products')
        .update({ is_active: false, show_on_homepage: false, is_featured: false, updated_at: new Date().toISOString() })
        .eq('id', cleanId)
        .select('id');
      if (hideError) return { success: false, error: `Could not delete the product: ${deleteError.message}` };
      if (!hidden?.length) return { success: false, error: 'Product not found. It may already be deleted.' };
      archived = true;
    } else if (!deleted?.length) {
      return { success: false, error: 'Product not found. It may already be deleted.' };
    }

    deleteServerProduct(cleanId);
    try {
      revalidatePath('/', 'layout');
    } catch {}
    return { success: true, archived };
  } catch (err: any) {
    console.error('Delete product action exception:', err);
    return { success: false, error: err?.message || 'Failed to delete product.' };
  }
}

/**
 * Flips a product's visibility switches without re-saving the whole product
 * (re-saving re-validates every field and re-writes its images).
 */
export async function setProductFlagsAction(
  productId: string,
  flags: Partial<Pick<Product, 'is_active' | 'is_featured' | 'show_on_homepage'>>
): Promise<{ success: boolean; error?: string }> {
  const denied = await adminGuard();
  if (denied) return denied;

  const update: Record<string, boolean | string> = {};
  for (const key of ['is_active', 'is_featured', 'show_on_homepage'] as const) {
    if (typeof flags[key] === 'boolean') update[key] = flags[key] as boolean;
  }
  if (!isValidUUID(productId) || Object.keys(update).length === 0) {
    return { success: false, error: 'Invalid product update.' };
  }
  update.updated_at = new Date().toISOString();

  const adminClient = createAdminClient();
  if (!adminClient) return { success: false, error: 'Database is not configured (SUPABASE_SERVICE_ROLE_KEY missing).' };

  const { data, error } = await adminClient.from('products').update(update).eq('id', productId).select().maybeSingle();
  if (error) return { success: false, error: error.message };
  if (!data) return { success: false, error: 'Product not found. It may have been deleted.' };

  upsertServerProduct(data as Product);
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/products', 'page');
    revalidatePath('/admin/products', 'page');
  } catch {}
  return { success: true };
}

export type ProductBulkPatch = Partial<Pick<Product, 'is_active' | 'is_featured' | 'show_on_homepage'>> & {
  /** A category id, or null for "Uncategorized". Leave out to keep each product's category. */
  category_id?: string | null;
};

/**
 * Updates several products at once (bulk actions and the inline category picker on the
 * products list). Checks the category really exists, and reports how many rows changed.
 */
export async function bulkUpdateProductsAction(
  productIds: string[],
  patch: ProductBulkPatch
): Promise<{ success: boolean; updated?: number; error?: string }> {
  const denied = await adminGuard();
  if (denied) return denied;

  const ids = Array.from(new Set((productIds || []).map((id) => (id || '').trim()))).filter(isValidUUID);
  if (ids.length === 0) return { success: false, error: 'Select at least one product.' };

  const update: Record<string, unknown> = {};
  for (const key of ['is_active', 'is_featured', 'show_on_homepage'] as const) {
    if (typeof patch[key] === 'boolean') update[key] = patch[key];
  }

  const adminClient = createAdminClient();
  if (!adminClient) return { success: false, error: 'Database is not configured (SUPABASE_SERVICE_ROLE_KEY missing).' };

  if (patch.category_id !== undefined) {
    const categoryId = (patch.category_id || '').trim();
    if (categoryId) {
      if (!isValidUUID(categoryId)) return { success: false, error: 'Choose a valid category.' };
      const { data: cat, error: catError } = await adminClient.from('categories').select('id').eq('id', categoryId).maybeSingle();
      if (catError) return { success: false, error: catError.message };
      if (!cat) return { success: false, error: 'That category no longer exists. Refresh the page and try again.' };
    }
    update.category_id = categoryId || null;
  }

  if (Object.keys(update).length === 0) return { success: false, error: 'Nothing to update.' };
  update.updated_at = new Date().toISOString();

  const { data, error } = await adminClient
    .from('products')
    .update(update)
    .in('id', ids)
    .select('*, category:categories(*)');
  if (error) return { success: false, error: error.message };
  if (!data?.length) return { success: false, error: 'No matching products found. They may have been deleted.' };

  for (const row of data) upsertServerProduct(row as Product);
  try {
    revalidatePath('/', 'layout');
  } catch {}
  return { success: true, updated: data.length };
}
