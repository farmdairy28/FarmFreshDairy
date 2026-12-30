import React from 'react';
import { getCategoriesCached } from '@/lib/supabase/cached';
import { categoryHref } from '@/lib/marketplace';
import { BUSINESS, SITE_URL, absoluteUrl, TARGET_CITIES } from '@/lib/seo/site';
import { DELIVERY_AREAS } from '@/lib/seo/deliveryAreas';
import { JsonLdScript } from './JsonLdScript';

/**
 * Site-wide entity graph: the business (LocalBusiness subtype) and the website.
 * Only facts that are also visible on the site are included. Opening hours,
 * postcode and ratings are deliberately omitted until verified (see docs/SEO_PLAYBOOK.md).
 */
export async function JsonLd() {
  const categories = await getCategoriesCached().catch(() => []);
  const orgId = `${SITE_URL}/#organization`;

  const business: Record<string, unknown> = {
    '@type': 'GroceryStore',
    '@id': orgId,
    name: BUSINESS.name,
    alternateName: BUSINESS.alternateNames,
    url: `${SITE_URL}/`,
    logo: absoluteUrl('/images/logo.png'),
    image: absoluteUrl('/images/farm-cow.jpg'),
    description:
      'Farm Fresh Dairy Products is an online farm products marketplace in Islamabad, Pakistan, selling fresh milk, dairy and other farm products with home delivery across Islamabad and Rawalpindi. Free delivery in Shahzad Town, I-8 and I-9.',
    telephone: BUSINESS.telephoneE164,
    email: BUSINESS.email,
    currenciesAccepted: 'PKR',
    paymentAccepted: BUSINESS.paymentAccepted,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.streetAddress,
      addressLocality: BUSINESS.locality,
      addressRegion: BUSINESS.region,
      addressCountry: BUSINESS.country,
    },
    geo: { '@type': 'GeoCoordinates', ...BUSINESS.geo },
    hasMap: BUSINESS.googleMapsUrl,
    areaServed: [
      ...TARGET_CITIES.map((city) => ({ '@type': 'City', name: city, containedInPlace: { '@type': 'Country', name: 'Pakistan' } })),
      ...DELIVERY_AREAS.map((a) => ({
        '@type': 'Place',
        name: `${a.shortName}, ${a.city}`,
        url: absoluteUrl(`/areas/${a.slug}`),
        containedInPlace: { '@type': 'City', name: a.city },
      })),
    ],
    sameAs: BUSINESS.sameAs,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: BUSINESS.telephoneE164,
      contactType: 'customer service',
      areaServed: [...TARGET_CITIES],
      availableLanguage: ['en', 'ur'],
    },
  };

  if (categories.length > 0) {
    business.hasOfferCatalog = {
      '@type': 'OfferCatalog',
      name: 'Farm products',
      itemListElement: categories.map((c) => ({
        '@type': 'OfferCatalog',
        name: c.name,
        url: absoluteUrl(categoryHref(c)),
      })),
    };
  }

  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: BUSINESS.name,
    description: 'Online farm products marketplace with home delivery in Islamabad and Rawalpindi.',
    inLanguage: 'en-PK',
    publisher: { '@id': orgId },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/products?search={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };

  return <JsonLdScript data={{ '@context': 'https://schema.org', '@graph': [business, website] }} />;
}
