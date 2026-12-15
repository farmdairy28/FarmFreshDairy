'use server';

import { revalidatePath } from 'next/cache';
import { adminGuard } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAllCategoriesAdmin, getAllProductsAdmin, getHomepagePromise } from '@/lib/supabase/api';
import { Category, HomepagePromise, Order, Product } from '@/lib/types';

/**
 * Admin-only reads and writes for the admin pages.
 *
 * These run on the server with the service role key, so the admin sees every record
 * (including disabled products/categories) without the browser needing any database
 * access. Each action checks the admin session first.
 */

type Result<T> = { success: true; data: T } | { success: false; error: string };

const DB_MISSING = 'Database is not configured (SUPABASE_SERVICE_ROLE_KEY missing).';

export async function getAdminProductsAction(): Promise<Result<Product[]>> {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    return { success: true, data: await getAllProductsAdmin() };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to load products.' };
  }
}

export async function getAdminCategoriesAction(): Promise<Result<Category[]>> {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    return { success: true, data: await getAllCategoriesAdmin() };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to load categories.' };
  }
}

export async function getAdminOrdersAction(): Promise<Result<Order[]>> {
  const denied = await adminGuard();
  if (denied) return denied;

  const client = createAdminClient();
  if (!client) return { success: false, error: DB_MISSING };

  const { data, error } = await client
    .from('orders')
    .select('*, items:order_items(*)')
    .order('created_at', { ascending: false });

  if (error) return { success: false, error: error.message };
  return { success: true, data: (data || []) as Order[] };
}

export async function getHomepagePromiseAdminAction(): Promise<Result<HomepagePromise>> {
  const denied = await adminGuard();
  if (denied) return denied;
  return { success: true, data: await getHomepagePromise() };
}

/** Saves the homepage "Our Promise" section and refreshes the homepage. */
export async function saveHomepagePromiseAction(promise: HomepagePromise): Promise<Result<HomepagePromise>> {
  const denied = await adminGuard();
  if (denied) return denied;

  const clean: HomepagePromise = {
    ...promise,
    eyebrow: (promise.eyebrow || '').trim(),
    heading: (promise.heading || '').trim(),
    subtitle: (promise.subtitle || '').trim(),
    description: (promise.description || '').trim(),
    stats: (promise.stats || [])
      .map((s) => ({ number: String(s.number || '').trim(), label: String(s.label || '').trim() }))
      .filter((s) => s.number || s.label)
      .slice(0, 6),
  };
  if (!clean.heading) return { success: false, error: 'The promise headline cannot be empty.' };

  const client = createAdminClient();
  if (!client) return { success: false, error: DB_MISSING };

  const { error } = await client.from('homepage_sections').upsert(
    {
      section_key: 'promise',
      title: clean.heading,
      subtitle: clean.subtitle,
      content_json: clean,
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'section_key' }
  );
  if (error) return { success: false, error: error.message };

  revalidatePath('/', 'page');
  return { success: true, data: clean };
}

export interface SystemCheck {
  label: string;
  ok: boolean;
  detail: string;
}

/** Real configuration and connectivity checks for the dashboard and Settings page. */
export async function getSystemStatusAction(): Promise<Result<SystemCheck[]>> {
  const denied = await adminGuard();
  if (denied) return denied;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const urlOk = Boolean(url) && !url.includes('your-project-id');
  const client = createAdminClient();

  let dbOk = false;
  let dbDetail = 'Not configured';
  if (client) {
    const { error } = await client.from('products').select('id', { count: 'exact', head: true });
    dbOk = !error;
    dbDetail = error ? `Query failed: ${error.message}` : 'Connected';
  }

  const resend = process.env.RESEND_API_KEY || '';
  const resendOk = Boolean(resend) && !resend.includes('your-resend-api-key');
  const secretOk = (process.env.ADMIN_SESSION_SECRET || '').length >= 32;
  const adminPassword = (process.env.ADMIN_PASSWORD || '').length >= 12;

  return {
    success: true,
    data: [
      { label: 'Supabase project URL', ok: urlOk, detail: urlOk ? 'Configured' : 'NEXT_PUBLIC_SUPABASE_URL missing' },
      { label: 'Database (service role)', ok: dbOk, detail: dbDetail },
      { label: 'Order emails (Resend)', ok: resendOk, detail: resendOk ? 'Configured' : 'RESEND_API_KEY missing: order emails are not sent' },
      {
        label: 'Session signing secret',
        ok: secretOk,
        detail: secretOk ? 'ADMIN_SESSION_SECRET set' : 'Using the service role key; set ADMIN_SESSION_SECRET (32+ chars) for a dedicated secret',
      },
      {
        label: 'Backup password sign-in',
        ok: true,
        detail: adminPassword ? 'Enabled (ADMIN_PASSWORD set)' : 'Off: admins sign in with Supabase Auth only',
      },
    ],
  };
}
