import React from 'react';
import { serializeJsonLd } from '@/lib/seo/site';

/** Renders one JSON-LD block with database-safe escaping. */
export function JsonLdScript({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
