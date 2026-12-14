import { notFound } from 'next/navigation';
import { CITY_SLUGS } from '@/lib/seo/locations';

/** Only the cities we deliver to have a page; anything else is a real HTTP 404 (see products/[slug]/layout.tsx). */
export default function CityLayout({ children, params }: { children: React.ReactNode; params: { city: string } }) {
  if (!(CITY_SLUGS as readonly string[]).includes(params.city)) notFound();
  return children;
}
