import { NextRequest, NextResponse } from 'next/server';
import {
  getAdminProductsAction,
  getAdminCategoriesAction,
  getAdminOrdersAction,
  getHomepagePromiseAdminAction,
} from '@/app/actions/admin-data';
import { getAdminReviewsAction } from '@/app/actions/reviews';
import { getAdminIdentity } from '@/lib/auth/require-admin';

/**
 * Read-only data for the admin pages, e.g. GET /api/admin/data?r=products,categories
 *
 * The pages used to load their data through server actions. In Next 14 those run one at a time
 * and are tied to client navigation, so switching admin tabs while one was in flight could leave
 * a page stuck on "Loading". Plain GET requests run in parallel and are independent of routing.
 * Every loader below performs its own admin check as well.
 */
export const dynamic = 'force-dynamic';

const LOADERS = {
  products: getAdminProductsAction,
  categories: getAdminCategoriesAction,
  orders: getAdminOrdersAction,
  reviews: getAdminReviewsAction,
  promise: getHomepagePromiseAdminAction,
} as const;

export type AdminResource = keyof typeof LOADERS;

export async function GET(request: NextRequest) {
  if (!(await getAdminIdentity())) {
    return NextResponse.json({ error: 'Your admin session has expired. Please sign in again.' }, { status: 401 });
  }

  const requested = (request.nextUrl.searchParams.get('r') || '')
    .split(',')
    .map((r) => r.trim())
    .filter((r): r is AdminResource => r in LOADERS);
  if (!requested.length) return NextResponse.json({ error: 'No data requested.' }, { status: 400 });

  const results = await Promise.all(
    requested.map(async (key) => {
      try {
        return [key, await LOADERS[key]()] as const;
      } catch (err: any) {
        return [key, { success: false, error: err?.message || `Could not load ${key}.` }] as const;
      }
    })
  );

  return NextResponse.json(Object.fromEntries(results), {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
