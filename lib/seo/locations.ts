import { DELIVERY_AREAS, DeliveryAreaSEO } from './deliveryAreas';
import { BUSINESS } from './site';

export type CitySlug = 'islamabad' | 'rawalpindi';

export interface CityLocation {
  slug: CitySlug;
  name: 'Islamabad' | 'Rawalpindi';
  /** Short factual summary of how delivery works in this city. */
  deliverySummary: string;
  /** Detailed area landing pages (app/areas/[slug]) in or serving this city. */
  areas: DeliveryAreaSEO[];
}

/**
 * Only the two cities the business actually serves. Facts come from the
 * published delivery coverage (lib/seo/deliveryAreas.ts and the delivery FAQ).
 */
export const CITY_LOCATIONS: Record<CitySlug, CityLocation> = {
  islamabad: {
    slug: 'islamabad',
    name: 'Islamabad',
    deliverySummary: `Our farm hub is in Chak Shahzad / Shahzad Town, Islamabad. Doorstep delivery is free in ${BUSINESS.freeDeliveryZones.join(', ')}; other Islamabad sectors and societies are delivered by rider, with charges as per rider.`,
    areas: DELIVERY_AREAS.filter((a) => a.city === 'Islamabad'),
  },
  rawalpindi: {
    slug: 'rawalpindi',
    name: 'Rawalpindi',
    deliverySummary:
      'Rawalpindi orders are delivered by our rider from the farm in Islamabad, with charges as per rider. Coverage includes Saddar, Cantt, Chaklala Scheme 3, Westridge and Bahria Town.',
    // Bahria Town spans Islamabad and Rawalpindi, so it is listed for both cities.
    areas: DELIVERY_AREAS.filter((a) => a.city === 'Rawalpindi' || a.slug === 'bahria-town-islamabad'),
  },
};

export const CITY_SLUGS = Object.keys(CITY_LOCATIONS) as CitySlug[];

export function cityHref(slug: CitySlug): string {
  return `/locations/${slug}`;
}

export function getCityForArea(area: DeliveryAreaSEO): CityLocation {
  return CITY_LOCATIONS[area.city === 'Rawalpindi' ? 'rawalpindi' : 'islamabad'];
}
