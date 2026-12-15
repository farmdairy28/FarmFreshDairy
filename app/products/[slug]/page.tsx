import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { ShieldCheck, Truck, Clock, ArrowRight } from 'lucide-react';
import { getProducts, getTestimonials } from '@/lib/supabase/api';
import { getProductBySlugCached as loadProduct } from '@/lib/supabase/cached';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductDetailClient } from './product-detail-client';
import { CustomerReviews } from '@/components/reviews/CustomerReviews';
import { ProductJsonLd } from '@/components/seo/ProductJsonLd';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { absoluteUrl, BUSINESS, clampText, fitTitle } from '@/lib/seo/site';
import { categoryHref } from '@/lib/marketplace';
import { CITY_LOCATIONS, CITY_SLUGS, cityHref } from '@/lib/seo/locations';
import { SplitWords } from '@/components/motion/SplitWords';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await loadProduct(params.slug);
  if (!product) notFound(); // normally already handled by layout.tsx (real 404 status)

  const productUrl = absoluteUrl(`/products/${product.slug}`);
  const title = fitTitle(
    `${product.name} – Home Delivery in Islamabad`,
    `${product.name} in Islamabad`,
    product.name
  );
  const unit = product.unit ? `/${product.unit}` : '';
  const description = clampText(
    `${product.short_description || product.full_description || product.name} Rs. ${product.price}${unit}. Order online for home delivery in Islamabad & Rawalpindi, cash on delivery.`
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

        {/* Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mb-24">
          
          {/* Media Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="group relative aspect-[4/3] rounded-3xl overflow-hidden border-2 border-earth-200 shadow-float bg-earth-200">
              <div className="hero-settle absolute inset-0">
              <Image
                src={product.primary_image || 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=1200&q=80'}
                alt={`${product.name}${category ? ` – ${category.name}` : ''}`}
                fill
                priority
                className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              </div>
              {product.category && (
                <span className="animate-badge-pop absolute top-6 left-6 bg-cream-100/90 backdrop-blur-md text-earth-800 text-xs font-mono font-bold uppercase tracking-wider px-4 py-1.5 rounded-full border border-earth-200 shadow-sm">
                  {product.category.name}
                </span>
              )}
            </div>

            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {product.images.map((img, i) => (
                  <div
                    key={img.id}
                    className="hero-rise group relative aspect-square rounded-2xl overflow-hidden border border-earth-300 hover:border-farm-500 transition-colors duration-300"
                    style={{ '--hero-delay': `${300 + i * 70}ms` } as React.CSSProperties}
                  >
                    <Image src={img.image_url || img.url || ''} alt={img.alt_text && img.alt_text !== product.name ? img.alt_text : `${product.name} – photo ${i + 1}`} fill className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110" sizes="(max-width: 1024px) 25vw, 12vw" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Product Info & Interactive Client Form */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-4">
              <div className="hero-rise flex items-center justify-between">
                <span className="text-xs font-mono uppercase font-bold text-farm-700 bg-farm-100 px-3 py-1 rounded-full">
                  {product.stock > 0 ? 'In Stock Daily' : 'Out of Stock'}
                </span>
                <span className="text-xs font-mono text-earth-500">SKU: {product.sku}</span>
              </div>

              <h1 className="words-in font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-earth-900 leading-tight">
                <SplitWords text={product.name} />
              </h1>

              <div className="hero-rise flex items-baseline gap-4 pt-2" style={{ '--hero-delay': '100ms' } as React.CSSProperties}>
                <span className="font-serif text-3xl sm:text-4xl font-bold text-farm-950">
                  Rs. {product.price}
                </span>
                {product.compare_at_price && product.compare_at_price > product.price && (
                  <span className="text-base text-earth-600 line-through font-mono">
                    Rs. {product.compare_at_price}
                  </span>
                )}
                <span className="text-xs text-earth-700 font-mono">
                  / {product.unit}{product.weight_volume ? ` (${product.weight_volume})` : ''}
                </span>
              </div>
            </div>

            <p className="hero-rise text-earth-700 text-base leading-relaxed border-t border-b border-earth-200/80 py-6" style={{ '--hero-delay': '180ms' } as React.CSSProperties}>
              {product.full_description || product.short_description}
            </p>

            {/* Client Add to Cart Component */}
            <div className="hero-rise" style={{ '--hero-delay': '260ms' } as React.CSSProperties}>
              <ProductDetailClient product={product} />
            </div>

            <p className="hero-rise text-sm text-earth-700 leading-relaxed" style={{ '--hero-delay': '330ms' } as React.CSSProperties}>
              Delivered to your door in{' '}
              {CITY_SLUGS.map((slug, i) => (
                <React.Fragment key={slug}>
                  {i > 0 && ' and '}
                  <Link href={cityHref(slug)} className="font-semibold text-farm-800 underline underline-offset-2 hover:text-farm-900">
                    {CITY_LOCATIONS[slug].name}
                  </Link>
                </React.Fragment>
              ))}
              . Free delivery in {BUSINESS.freeDeliveryZones.join(', ')}; cash on delivery.
            </p>

            {/* Value Guarantees */}
            <div className="hero-rise grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6" style={{ '--hero-delay': '400ms' } as React.CSSProperties}>
              <div className="p-4 rounded-2xl bg-cream-200/60 border border-earth-200 flex items-center gap-3 transition-all duration-500 hover:-translate-y-1 hover:border-farm-300 hover:bg-white hover:shadow-soft">
                <ShieldCheck className="w-5 h-5 text-farm-700 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-earth-900">100% Pure</div>
                  <div className="text-earth-600">Zero Additives</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-cream-200/60 border border-earth-200 flex items-center gap-3 transition-all duration-500 hover:-translate-y-1 hover:border-farm-300 hover:bg-white hover:shadow-soft">
                <Truck className="w-5 h-5 text-farm-700 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-earth-900">Chilled Fleet</div>
                  <div className="text-earth-600">Doorstep Delivery</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-cream-200/60 border border-earth-200 flex items-center gap-3 transition-all duration-500 hover:-translate-y-1 hover:border-farm-300 hover:bg-white hover:shadow-soft">
                <Clock className="w-5 h-5 text-farm-700 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-earth-900">Fresh Delivery</div>
                  <div className="text-earth-600">Morning &amp; Evening</div>
                </div>
              </div>
            </div>

          </div>

        </div>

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
              <h2 className="font-serif text-3xl font-bold text-earth-900">
                You May Also Like
              </h2>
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
