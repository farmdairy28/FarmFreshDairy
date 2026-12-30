import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { getProducts, getTestimonials } from '@/lib/supabase/api';
import { getProductBySlugCached as loadProduct } from '@/lib/supabase/cached';
import { ProductCard } from '@/components/products/ProductCard';
import { CustomerReviews } from '@/components/reviews/CustomerReviews';
import { ProductJsonLd } from '@/components/seo/ProductJsonLd';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { absoluteUrl, clampText, fitTitle } from '@/lib/seo/site';
import { categoryHref } from '@/lib/marketplace';
import { priceText, productPriceSummary } from '@/lib/seo/pricing';
import { SplitWords } from '@/components/motion/SplitWords';
import { ProductDetailHero } from '@/components/products/ProductDetailHero';


export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await loadProduct(params.slug);
  if (!product) notFound(); // normally already handled by layout.tsx (real 404 status)

  const productUrl = absoluteUrl(`/products/${product.slug}`);
  const title = fitTitle(
    `${product.name} – Delivery in Islamabad & Rawalpindi`,
    `${product.name} in Islamabad & Rawalpindi`,
    `${product.name} – Home Delivery in Islamabad`,
    `${product.name} in Islamabad`,
    product.name
  );
  const summary = productPriceSummary(product);
  const price = summary ? ` ${priceText(summary)}.` : '';
  const intro = (product.short_description || product.full_description || product.name).trim().replace(/([^.!?])$/, '$1.');
  const description = clampText(
    `${intro}${price} Order online for home delivery in Islamabad & Rawalpindi, cash on delivery.`
  );
  const image = absoluteUrl(product.primary_image || '/images/logo.png');

  return {
    title,
    description,
    alternates: { canonical: productUrl },
    openGraph: {
      title: title.absolute,
      description,
      url: productUrl,
      type: 'website',
      images: [{ url: image, alt: product.name }],
    },
    twitter: { card: 'summary_large_image', title: title.absolute, description, images: [image] },
  };
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const product = await loadProduct(params.slug);
  if (!product) notFound();

  const [allProducts, testimonials] = await Promise.all([
    getProducts(),
    getTestimonials(),
  ]);
  // Related products: same category first, then the rest of the marketplace.
  const others = allProducts.filter((p) => p.id !== product.id);
  const sameCategory = product.category_id ? others.filter((p) => p.category_id === product.category_id) : [];
  const relatedProducts = [...sameCategory, ...others.filter((p) => !sameCategory.includes(p))].slice(0, 3);
  const category = product.category && product.category.slug ? product.category : null;
  const breadcrumbs = [
    { name: 'Home', href: '/' },
    { name: 'Products', href: '/products' },
    ...(category ? [{ name: category.name, href: categoryHref(category) }] : []),
    { name: product.name, href: `/products/${product.slug}` },
  ];

  return (
    <div className="skin skin-page pt-32 pb-24 min-h-screen">
      {/* Schema.org Product & Breadcrumb Structured Data */}
      <ProductJsonLd product={product} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <Breadcrumbs items={breadcrumbs} className="mb-8" />

        <ProductDetailHero product={product} />

        {/* Customer Reviews Section */}
        <div data-reveal="blur" className="mb-20">
          <CustomerReviews
            initialReviews={testimonials}
            title="What Our Customers Say"
            subtitle="Reviews from customers across Islamabad and Rawalpindi about shopping with Farm Fresh Dairy Products."
            eyebrow="CUSTOMER REVIEWS"
          />
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="space-y-8 pt-12 border-t border-earth-200">
            <div data-reveal="blur" className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase font-bold tracking-[0.18em] text-farm-700">
                  <span className="w-6 h-px bg-gradient-to-r from-farm-600 to-brand-yellow" aria-hidden="true"></span>
                  Picked for you
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-earth-900">
                  <SplitWords text="You May Also Like" />
                </h2>
              </div>
              {category && (
                <Link href={categoryHref(category)} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-farm-800 hover:text-farm-900">
                  More {category.name}
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {relatedProducts.map((p, idx) => (
                <div key={p.id} data-reveal style={{ '--reveal-i': idx % 3 } as React.CSSProperties}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
