import { notFound, permanentRedirect } from 'next/navigation';
import { getAllProductsCached, getCategoriesCached, getProductBySlugCached } from '@/lib/supabase/cached';
import { legacyProductTarget } from '@/lib/seo/legacy';

/**
 * Existence check above this segment's loading.tsx boundary. notFound() thrown
 * here runs before streaming starts, so a missing product returns a real HTTP 404
 * (inside the Suspense boundary it would be a 200 "soft 404").
 */
export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  if (!(await getProductBySlugCached(params.slug))) {
    // Old indexed product URLs go permanently (308) to the closest live page.
    const [products, categories] = await Promise.all([getAllProductsCached(), getCategoriesCached()]);
    const target = legacyProductTarget(params.slug, products, categories);
    if (target) permanentRedirect(target);
    notFound();
  }
  return children;
}
