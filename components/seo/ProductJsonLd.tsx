import React from 'react';
import { Product } from '@/lib/types';
import { absoluteUrl, SITE_URL, TARGET_CITIES } from '@/lib/seo/site';
import { productPriceSummary } from '@/lib/seo/pricing';
import { JsonLdScript } from './JsonLdScript';

/**
 * Product + Offer structured data generated from the live product record.
 *
 * Intentionally omitted until real data exists for them:
 * - aggregateRating / review: site reviews are store-wide, not about this product
 *   (Google requires product-specific reviews).
 * - shipping and return policies: not published on the site.
 */
export function ProductJsonLd({ product }: { product: Product }) {
  const url = absoluteUrl(`/products/${product.slug}`);

  const images = Array.from(
    new Set(
      [product.primary_image, ...(product.images || []).map((img) => img.image_url || img.url)]
        .filter((src): src is string => Boolean(src))
        .map((src) => absoluteUrl(src))
    )
  );

  const summary = productPriceSummary(product);
  const inStock = (product.stock === undefined || product.stock > 0) && product.availability !== false;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    url,
    description: product.full_description || product.short_description || undefined,
    image: images.length > 0 ? images : undefined,
    sku: product.sku || undefined,
    category: product.category?.name || undefined,
  };

  if (summary) {
    const common = {
      url,
      priceCurrency: 'PKR',
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE_URL}/#organization` },
      areaServed: TARGET_CITIES.map((name) => ({ '@type': 'City', name })),
    };
    // Products sold in several sizes (½ kg, 1 kg, custom...) list their live price range.
    schema.offers =
      summary.low === summary.high
        ? { '@type': 'Offer', price: summary.low, ...common }
        : { '@type': 'AggregateOffer', lowPrice: summary.low, highPrice: summary.high, offerCount: summary.offers, ...common };
  }

  return <JsonLdScript data={schema} />;
}
