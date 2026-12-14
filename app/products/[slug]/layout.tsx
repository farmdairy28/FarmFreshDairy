import { notFound } from 'next/navigation';
import { getProductBySlugCached } from '@/lib/supabase/cached';

/**
 * Existence check above this segment's loading.tsx boundary. notFound() thrown
 * here runs before streaming starts, so a missing product returns a real HTTP 404
 * (inside the Suspense boundary it would be a 200 "soft 404").
 */
export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  if (!(await getProductBySlugCached(params.slug))) notFound();
  return children;
}
