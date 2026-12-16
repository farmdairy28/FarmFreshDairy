import 'server-only';
import { waitUntil } from '@vercel/functions';

/**
 * Runs `task` without making the visitor wait for it (e.g. sending emails after checkout).
 * On Vercel, waitUntil keeps the function alive until the task finishes; elsewhere (local
 * `next start`) the long-lived server simply lets the promise complete.
 */
export function runAfterResponse(label: string, task: () => Promise<unknown>): void {
  const promise = task().catch((err) => console.error(`[${label}]`, err));
  try {
    waitUntil(promise);
  } catch (err) {
    console.warn(`[${label}] waitUntil unavailable:`, err);
  }
}
