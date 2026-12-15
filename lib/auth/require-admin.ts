import 'server-only';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAuthorizedAdminEmail } from './admin-auth';
import { ADMIN_SESSION_COOKIE, verifySessionToken } from './session';

export interface AdminIdentity {
  id: string;
  email: string;
  role: 'admin';
  method: 'supabase' | 'password';
}

function supabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  return Boolean(url && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && !url.includes('your-project-id'));
}

/**
 * Returns the signed-in administrator, or null.
 * Accepts either a signed ADMIN_PASSWORD session cookie or a Supabase Auth session
 * whose email is whitelisted (ADMIN_EMAILS) or whose profile role is 'admin'.
 */
export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  try {
    const sessionEmail = await verifySessionToken(cookies().get(ADMIN_SESSION_COOKIE)?.value);
    if (sessionEmail && isAuthorizedAdminEmail(sessionEmail)) {
      return { id: 'admin-password-session', email: sessionEmail, role: 'admin', method: 'password' };
    }
  } catch {
    // cookies() unavailable outside a request: fall through
  }

  if (!supabaseConfigured()) return null;

  try {
    const supabase = createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const email = (user.email || '').trim().toLowerCase();
    if (isAuthorizedAdminEmail(email)) {
      return { id: user.id, email, role: 'admin', method: 'supabase' };
    }

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (profile?.role?.trim().toLowerCase() === 'admin') {
      return { id: user.id, email, role: 'admin', method: 'supabase' };
    }
  } catch {
    // treat auth errors as signed out
  }
  return null;
}

export class AdminAuthError extends Error {
  constructor() {
    super('Your admin session has expired. Please sign in again.');
    this.name = 'AdminAuthError';
  }
}

/** Throws AdminAuthError unless the request comes from a signed-in administrator. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await getAdminIdentity();
  if (!admin) throw new AdminAuthError();
  return admin;
}

/** For actions that return `{ success, error }`: null when authorised, otherwise the failure result. */
export async function adminGuard(): Promise<{ success: false; error: string } | null> {
  const admin = await getAdminIdentity();
  return admin ? null : { success: false, error: new AdminAuthError().message };
}
