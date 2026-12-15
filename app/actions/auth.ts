'use server';

import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAuthorizedAdminEmail, isAuthorizedAdminUser } from '@/lib/auth/admin-auth';
import { getAdminIdentity } from '@/lib/auth/require-admin';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createSessionToken,
  safeStringEqual,
} from '@/lib/auth/session';

/**
 * Optional password sign-in for whitelisted admin emails, for when Supabase Auth is not
 * set up or unreachable. Only enabled when ADMIN_PASSWORD (12+ characters) is set.
 */
async function tryPasswordSession(email: string, password: string): Promise<boolean> {
  const configured = process.env.ADMIN_PASSWORD || '';
  if (configured.length < 12 || !isAuthorizedAdminEmail(email)) return false;
  if (!(await safeStringEqual(password, configured))) return false;

  const token = await createSessionToken(email);
  if (!token) return false; // no ADMIN_SESSION_SECRET / service role key to sign with

  cookies().set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ADMIN_SESSION_MAX_AGE,
    path: '/',
  });
  return true;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export async function loginAdminAction(formData: FormData): Promise<AuthResult> {
  const rawEmail = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!rawEmail || !password) {
    return { success: false, error: 'Email and password are required.' };
  }

  const email = rawEmail.trim().toLowerCase();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const isMockSupabase = !supabaseUrl || supabaseUrl.includes('your-project-id') || supabaseUrl.includes('placeholder');

  try {
    // Without Supabase configured there is no client to create (the env vars are missing)
    const supabase = isMockSupabase ? null : createServerSupabaseClient();

    // 1. Authenticate credentials against Supabase Auth
    let authUser: any = null;
    let authError: any = null;

    if (supabase) {
      try {
        const res = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        authError = res.error;
        authUser = res.data?.user;
      } catch (err: any) {
        authError = err;
      }
    }

    // Supabase not configured, or it rejected the credentials: the only alternative is the
    // ADMIN_PASSWORD sign-in. (A whitelisted email alone is never enough to get in.)
    if ((isMockSupabase || authError) && (await tryPasswordSession(email, password))) {
      return { success: true, user: { id: 'admin-password-session', email, role: 'admin' } };
    }

    if (!supabase) {
      return {
        success: false,
        error: 'Supabase Auth is not configured. Set ADMIN_PASSWORD (12+ characters) to sign in without it.',
      };
    }

    if (authError || !authUser) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`[Admin Auth] Authentication failed for ${email}:`, authError?.message || 'No user session returned');
      }
      return { success: false, error: authError?.message || 'Invalid login credentials.' };
    }
    const userEmail = (authUser.email || email).trim().toLowerCase();

    // 2. Fetch profile role from database
    let profileRole: string | null = null;
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUser.id)
        .single();
      profileRole = profileData?.role || null;
    } catch (profileFetchErr) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[Admin Auth] Profile fetch exception (ignoring if new user):', profileFetchErr);
      }
    }

    // 3. Verify Admin Authorization (Whitelist or Database Role)
    const isWhitelisted = isAuthorizedAdminEmail(userEmail);
    const hasAdminRole = profileRole?.trim().toLowerCase() === 'admin';
    const isAuthorized = isAuthorizedAdminUser(authUser, profileRole);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Admin Auth] Login check: email="${userEmail}", isWhitelisted=${isWhitelisted}, profileRole="${profileRole}", authorized=${isAuthorized}`);
    }

    if (!isAuthorized) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`[Admin Auth] Access Denied: User "${userEmail}" is neither in ADMIN_EMAILS whitelist nor assigned role="admin" in profiles.`);
      }
      await supabase.auth.signOut();
      return { success: false, error: 'Access denied: You do not have administrator permissions.' };
    }

    // 4. If user is whitelisted but doesn't have role="admin" in profiles table, sync role with admin client
    if (isWhitelisted && !hasAdminRole) {
      try {
        const adminClient = createAdminClient();
        if (adminClient) {
          await adminClient
            .from('profiles')
            .upsert({
              id: authUser.id,
              email: userEmail,
              role: 'admin',
              updated_at: new Date().toISOString(),
            }, { onConflict: 'id' });
          
          if (process.env.NODE_ENV !== 'production') {
            console.log(`[Admin Auth] Synced role='admin' into profiles for ${userEmail}`);
          }
        }
      } catch (syncErr) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[Admin Auth] Non-fatal profile role sync warning:', syncErr);
        }
      }
    }

    return {
      success: true,
      user: {
        id: authUser.id,
        email: userEmail,
        role: 'admin',
      },
    };
  } catch (err: any) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[Admin Auth] Unexpected login error:', err);
    }
    return { success: false, error: err?.message || 'Authentication server error.' };
  }
}

export async function logoutAdminAction(): Promise<{ success: boolean }> {
  try {
    cookies().delete(ADMIN_SESSION_COOKIE);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    if (url && !url.includes('your-project-id')) {
      const supabase = createServerSupabaseClient();
      await supabase.auth.signOut();
    }
    return { success: true };
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[Admin Auth] Logout error:', err);
    }
    return { success: false };
  }
}

export async function getCurrentAdminUser() {
  const admin = await getAdminIdentity();
  return admin ? { id: admin.id, email: admin.email, role: admin.role } : null;
}
