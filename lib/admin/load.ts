'use client';

import { useEffect, useRef } from 'react';
import type {
  getAdminProductsAction,
  getAdminCategoriesAction,
  getAdminOrdersAction,
  getHomepagePromiseAdminAction,
} from '@/app/actions/admin-data';
import type { getAdminReviewsAction } from '@/app/actions/reviews';

type ResultMap = {
  products: Awaited<ReturnType<typeof getAdminProductsAction>>;
  categories: Awaited<ReturnType<typeof getAdminCategoriesAction>>;
  orders: Awaited<ReturnType<typeof getAdminOrdersAction>>;
  reviews: Awaited<ReturnType<typeof getAdminReviewsAction>>;
  promise: Awaited<ReturnType<typeof getHomepagePromiseAdminAction>>;
};
export type AdminResource = keyof ResultMap;

const TIMEOUT_MS = 15000;

async function requestOnce<K extends AdminResource>(resources: K[], outer?: AbortSignal): Promise<Pick<ResultMap, K>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('timeout', 'TimeoutError')), TIMEOUT_MS);
  const onOuterAbort = () => controller.abort(outer?.reason);
  outer?.addEventListener('abort', onOuterAbort);
  try {
    const res = await fetch(`/api/admin/data?r=${resources.join(',')}`, {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller.signal,
    });
    if (res.status === 401) {
      // Session expired: send the admin to sign in again instead of showing empty pages.
      window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
      throw new Error('Your admin session has expired. Please sign in again.');
    }
    if (!res.ok) throw new Error(`The server answered ${res.status}.`);
    return (await res.json()) as Pick<ResultMap, K>;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', onOuterAbort);
  }
}

/**
 * Loads admin data. Never throws and never hangs: a slow or failed request is cut off after 15s
 * and retried once; if it still fails, every requested resource comes back as
 * `{ success: false, error }`, so the page can always leave its loading state.
 */
export async function adminLoad<K extends AdminResource>(resources: K[], signal?: AbortSignal): Promise<Pick<ResultMap, K>> {
  let lastError = 'Could not load data.';
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal?.aborted) break;
    try {
      return await requestOnce(resources, signal);
    } catch (err: any) {
      if (signal?.aborted) break;
      lastError =
        err?.name === 'TimeoutError' || err?.name === 'AbortError'
          ? 'The server took too long to answer.'
          : err?.message || lastError;
      if (/session has expired/i.test(lastError)) break;
    }
  }
  const failure = { success: false as const, data: [] as never[], error: `${lastError} Click Refresh to try again.` };
  return Object.fromEntries(resources.map((r) => [r, failure])) as unknown as Pick<ResultMap, K>;
}

/**
 * Re-runs `reload` when the admin comes back to this browser tab after a while,
 * so data edited elsewhere (or a request that failed while away) is refreshed.
 */
export function useReloadOnReturn(reload: () => void, minAwayMs = 30000) {
  const hiddenAt = useRef<number | null>(null);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now();
      } else if (hiddenAt.current !== null && Date.now() - hiddenAt.current >= minAwayMs) {
        hiddenAt.current = null;
        reloadRef.current();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [minAwayMs]);
}
