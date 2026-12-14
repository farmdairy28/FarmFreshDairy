import { MetadataRoute } from 'next';
import { getCategories, getProducts } from '@/lib/supabase/api';
import { DELIVERY_AREAS } from '@/lib/seo/deliveryAreas';
import { CITY_SLUGS, cityHref } from '@/lib/seo/locations';
import { categoryHref, productInCategory } from '@/lib/marketplace';
import { absoluteUrl } from '@/lib/seo/site';

// Regenerate hourly so newly added or removed products show up without a redeploy.
export const revalidate = 3600;

function latest(dates: Array<string | undefined>): Date {
  const times = dates.map((d) => (d ? Date.parse(d) : NaN)).filter((t) => Number.isFinite(t));
  return times.length > 0 ? new Date(Math.max(...times)) : new Date();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const catalogueUpdated = latest(products.map((p) => p.updated_at || p.created_at));

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: catalogueUpdated, changeFrequency: 'daily', priority: 1.0 },
    { url: absoluteUrl('/products'), lastModified: catalogueUpdated, changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/delivery'), changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/process'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/contact'), changeFrequency: 'monthly', priority: 0.6 },
  ];

  const cityUrls: MetadataRoute.Sitemap = CITY_SLUGS.map((slug) => ({
    url: absoluteUrl(cityHref(slug)),
    lastModified: catalogueUpdated,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  // Categories without products are noindex, so they are left out of the sitemap.
  const categoryUrls: MetadataRoute.Sitemap = categories.flatMap((category) => {
    const items = products.filter((p) => productInCategory(p, category));
    if (items.length === 0) return [];
    return [{
      url: absoluteUrl(categoryHref(category)),
      lastModified: latest([category.updated_at, ...items.map((p) => p.updated_at || p.created_at)]),
      changeFrequency: 'daily' as const,
      priority: 0.85,
    }];
  });

  // getProducts() only returns active products, so deleted/inactive ones drop out automatically.
  const productUrls: MetadataRoute.Sitemap = products.map((p) => ({
    url: absoluteUrl(`/products/${p.slug}`),
    lastModified: latest([p.updated_at, p.created_at]),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const areaUrls: MetadataRoute.Sitemap = DELIVERY_AREAS.map((area) => ({
    url: absoluteUrl(`/areas/${area.slug}`),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [...staticRoutes, ...cityUrls, ...categoryUrls, ...productUrls, ...areaUrls];
}
