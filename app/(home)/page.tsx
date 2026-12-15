import { cache } from 'react';
import { Metadata } from 'next';
import { getDeliveryRegions, getTestimonials, getHomepagePromise } from '@/lib/supabase/api';
import { getAllProductsCached, getCategoriesCached } from '@/lib/supabase/cached';
import { getProductUnitsSold } from '@/lib/supabase/sales';
import {
  groupProductsByCategory,
  isHomepageEligible,
  rankBestSellers,
  recentlyAddedIds,
  selectFeaturedProducts,
  selectNewArrivals,
} from '@/lib/marketplace';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { HeroSection } from '@/components/home/HeroSection';
import { BrandMarquee } from '@/components/home/BrandMarquee';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { FreeDeliveryAreas } from '@/components/home/FreeDeliveryAreas';
import { DesiEggsGheeSpotlight } from '@/components/home/DesiEggsGheeSpotlight';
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
  const homepageProducts = products.filter(isHomepageEligible);

  // New Arrivals: every product the admin adds lands here first (newest first), so it
  // shows on the homepage immediately, whether or not it is featured or has sales.
  const newArrivals = selectNewArrivals(products, 8);
  const newIds = recentlyAddedIds(products);

  // Featured: admin-starred products, topped up with products not already in New Arrivals.
  const featuredProducts = selectFeaturedProducts(products, categories, 8, new Set(newArrivals.map((p) => p.id)));

  // Best sellers come from real order history; the section is omitted until there is some.
  const bestSellers = rankBestSellers(products, unitsSold, 8);

  return (
    <div className="space-y-0">
      <ScrollReveal />

      {/* A. Hero: the whole marketplace, with live category & product counts */}
      <HeroSection categoryGroups={categoryGroups} productCount={products.length} />

      <BrandMarquee />

      {/* B. New Arrivals: the latest products added by the admin, newest first */}
      <ProductShowcase
        id="new-arrivals"
        eyebrow="Just added"
        title="New Arrivals"
        description={
          homepageProducts.length > newArrivals.length
            ? `The latest ${newArrivals.length} of ${homepageProducts.length} products on the farm, newest first.`
            : 'The latest additions to the marketplace, newest first.'
        }
        products={newArrivals}
        newIds={newIds}
        decorated
        badge={
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/90 border border-farm-200 text-[10px] font-mono font-bold uppercase tracking-wider text-farm-800 shadow-xs">
            <span className="live-dot" aria-hidden="true"></span>
            Updated live
          </span>
        }
        emptyMessage="Fresh products are being added to the marketplace. Check back soon."
        className="bg-gradient-to-b from-cream-200/70 via-white to-cream-100"
      />

      {/* Desi eggs & pure desi ghee: product content and order links */}
      <DesiEggsGheeSpotlight categoryGroups={categoryGroups} />

      {/* C. Free delivery areas (Shahzad Town, I-8, I-9) and rider delivery elsewhere */}
      <FreeDeliveryAreas />

      {/* D. Featured Products: admin-featured items spread across categories */}
      <ProductShowcase
        id="featured"
        eyebrow="Hand-picked for you"
        title="Featured Products"
        description="Favourites from across the farm, chosen from every category."
        products={featuredProducts}
        newIds={newIds}
      />

      {/* E. Shop by Category: products grouped per category with View All links */}
      <ShopByCategory categoryGroups={categoryGroups} newIds={newIds} />

      {/* F. Best Sellers, from real order history (omitted until there are orders) */}
      <ProductShowcase
        id="best-sellers"
        eyebrow="Most ordered"
        title="Best Sellers"
        description="The products our customers order most, across the whole marketplace."
        products={bestSellers}
        newIds={newIds}
        className="bg-cream-200/60"
      />

      {/* G. Why Choose Us */}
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
