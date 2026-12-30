import { notFound, permanentRedirect } from 'next/navigation';
import { getCategoriesCached } from '@/lib/supabase/cached';
import { findCategoryBySlug } from '@/lib/marketplace';
import { legacyCategoryTarget } from '@/lib/seo/legacy';

/** Existence check above loading.tsx so an unknown category returns a real HTTP 404 (see products/[slug]/layout.tsx). */
export default async function CategoryLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const categories = await getCategoriesCached();
  if (!findCategoryBySlug(categories, params.slug)) {
    // Old indexed category URLs go permanently (308) to the closest live page.
    const target = legacyCategoryTarget(params.slug, categories);
    if (target) permanentRedirect(target);
    notFound();
  }
  return children;
}
