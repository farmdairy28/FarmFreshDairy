import { notFound } from 'next/navigation';
import { getCategoriesCached } from '@/lib/supabase/cached';
import { findCategoryBySlug } from '@/lib/marketplace';

/** Existence check above loading.tsx so an unknown category returns a real HTTP 404 (see products/[slug]/layout.tsx). */
export default async function CategoryLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  if (!findCategoryBySlug(await getCategoriesCached(), params.slug)) notFound();
  return children;
}
