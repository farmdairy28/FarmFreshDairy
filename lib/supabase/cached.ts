import { cache } from 'react';
import { getCategories, getProductBySlug, getProducts } from './api';

/**
 * Request-scoped (React cache) versions of the catalogue reads, so the layout
 * (footer, site JSON-LD) and the page share one query per request.
 */
export const getCategoriesCached = cache(() => getCategories());
export const getAllProductsCached = cache(() => getProducts());
export const getProductBySlugCached = cache((slug: string) => getProductBySlug(slug));
