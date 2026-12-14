import { cache } from 'react';
import { Metadata } from 'next';
import { getDeliveryRegions, getTestimonials, getHomepagePromise } from '@/lib/supabase/api';
import { getAllProductsCached, getCategoriesCached } from '@/lib/supabase/cached';
import { getProductUnitsSold } from '@/lib/supabase/sales';
import {
  groupProductsByCategory,
  isHomepageEligible,
  rankBestSellers,
  selectFeaturedProducts,
} from '@/lib/marketplace';
import { HeroSection } from '@/components/home/HeroSection';
import { BrandMarquee } from '@/components/home/BrandMarquee';
import { CategoryShowcase } from '@/components/home/CategoryShowcase';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { ShopByCategory } from '@/components/home/ShopByCategory';
import { WhyChooseUs } from '@/components/home/WhyChooseUs';
import { DeliverySection } from '@/components/home/DeliverySection';
import { ReviewsMarquee } from '@/components/home/ReviewsMarquee';
import { OurPromise } from '@/components/home/OurPromise';
import { MilkReportSection } from '@/components/home/MilkReportSection';
import { FaqSection } from '@/components/home/FaqSection';
import { TestimonialSection } from '@/components/home/TestimonialSection';
import { FinalCTA } from '@/components/home/FinalCTA';
import { BRAND, DEFAULT_OG_IMAGE, SITE_URL, clampText } from '@/lib/seo/site';
import { DAIRY_FAQS, marketplaceFaqs } from '@/lib/seo/faqs';

export const dynamic = 'force-dynamic';
export const revalidate = 0; // Real-time dynamic fetch on request

const HOME_TITLE = 'Fresh Farm Products in Islamabad & Rawalpindi | Farm Fresh Dairy';

// Deduplicated per request: shared by generateMetadata and the page render.
const loadCatalogue = cache(async () => {
  const [products, categories] = await Promise.all([getAllProductsCached(), getCategoriesCached()]);
  return { products, categories };
});

export async function generateMetadata(): Promise<Metadata> {
  const { categories } = await loadCatalogue();
  const names = categories.slice(0, 4).map((c) => c.name);
  const range = names.length > 0 ? `${names.join(', ')}${categories.length > names.length ? ' and more' : ''}` : 'fresh farm products';
  const description = clampText(`Shop ${range} online from Farm Fresh Dairy Products, delivered to your door in Islamabad & Rawalpindi. Free delivery in Shahzad Town, I-8 & I-9. Cash on delivery.`);

  return {
    title: { absolute: HOME_TITLE },
    description,
    alternates: { canonical: SITE_URL },
    openGraph: {
      title: HOME_TITLE,
      description,
      url: SITE_URL,
      siteName: BRAND,
      locale: 'en_PK',
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: HOME_TITLE,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

export default async function HomePage() {
  const [{ products, categories }, deliveryRegions, testimonials, promiseData, unitsSold] = await Promise.all([
    loadCatalogue(),
    getDeliveryRegions(),
    getTestimonials(),
    getHomepagePromise(),
    getProductUnitsSold(),
  ]);

  const categoryGroups = groupProductsByCategory(products, categories);
  const featuredProducts = selectFeaturedProducts(products, categories, 8);

  // Best sellers come from real order history. Without any yet, show the newest
  // arrivals instead (and label them honestly) rather than repeating the featured row.
  const bestSellers = rankBestSellers(products, unitsSold, 8);
  const hasSalesData = bestSellers.length > 0;
  const featuredIds = new Set(featuredProducts.map((p) => p.id));
  const popularProducts = hasSalesData
    ? bestSellers
    : products.filter((p) => isHomepageEligible(p) && !featuredIds.has(p.id)).slice(0, 8);

  return (
    <div className="space-y-0">
      {/* A. Hero: the whole marketplace, with live category & product counts */}
      <HeroSection categoryGroups={categoryGroups} productCount={products.length} />

      <BrandMarquee />

      {/* B. Browse Categories: every active category from the database */}
      <CategoryShowcase categoryGroups={categoryGroups} />

      {/* C. Featured Products: admin-featured items spread across categories */}
      <ProductShowcase
        id="featured"
        eyebrow="Hand-picked for you"
        title="Featured Products"
        description="Favourites from across the farm, chosen from every category."
        products={featuredProducts}
        emptyMessage="Fresh products are being added to the marketplace. Check back soon."
      />

      {/* D. Shop by Category: products grouped per category with View All links */}
      <ShopByCategory categoryGroups={categoryGroups} />

      {/* E. Best Sellers (from order history) or newest arrivals */}
      <ProductShowcase
        id="best-sellers"
        eyebrow={hasSalesData ? 'Most ordered' : 'Just in'}
        title={hasSalesData ? 'Best Sellers' : 'Fresh Arrivals'}
        description={
          hasSalesData
            ? 'The products our customers order most, across the whole marketplace.'
            : 'The latest additions to the marketplace.'
        }
        products={popularProducts}
        className="bg-cream-200/60"
      />

      {/* F. Why Choose Us */}
      <WhyChooseUs />

      {/* Retained sections */}
      <DeliverySection
        regions={deliveryRegions}
        description="We deliver fresh farm products across Islamabad daily, with chilled delivery for milk and dairy. Doorstep delivery is 100% FREE in Shahzad Town, I-8, and I-9 Sectors; all other sectors and areas across Islamabad are delivered via rider (charges as per rider)."
      />

      <ReviewsMarquee reviews={testimonials} />

      {/* Brand promise (editable in Admin → Content) */}
      <OurPromise data={promiseData} />

      {/* Official lab milk quality report (#milk-report, linked from the header) */}
      <MilkReportSection />

      {/* Customer FAQs (marketplace + dairy) with FAQPage structured data */}
      <FaqSection
        id="faq"
        faqs={[...marketplaceFaqs(categories), ...DAIRY_FAQS]}
        description="Answers about our farm products, ordering and home delivery in Islamabad & Rawalpindi."
      />

      {/* Reviews slider and review submission (#reviews, linked from the footer) */}
      <TestimonialSection testimonials={testimonials} />

      <FinalCTA />
    </div>
  );
}
