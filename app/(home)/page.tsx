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
import { HeroSection } from '@/components/home/HeroSection';
import { HomeStorefront, StorefrontCategory } from '@/components/home/HomeStorefront';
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
import { formatRs, lowestPrice } from '@/lib/seo/pricing';

export const dynamic = 'force-dynamic';
export const revalidate = 0; // Real-time dynamic fetch on request

const HOME_TITLE = 'Fresh Farm Products in Islamabad & Rawalpindi | Farm Fresh Dairy';

// Deduplicated per request: shared by generateMetadata and the page render.
const loadCatalogue = cache(async () => {
  const [products, categories] = await Promise.all([getAllProductsCached(), getCategoriesCached()]);
  return { products, categories };
});

/** "Fresh Milk & Desi Ghee Delivery in Islamabad & Rawalpindi" from the two main live categories. */
function homeTitle(names: string[]): string {
  const lead = names.slice(0, 2).map((n) => n.trim()).filter(Boolean);
  if (lead.length === 0) return HOME_TITLE;
  const title = `${lead.join(' & ')} Delivery in Islamabad & Rawalpindi`;
  return title.length <= 65 ? title : HOME_TITLE;
}

export async function generateMetadata(): Promise<Metadata> {
  const { categories, products } = await loadCatalogue();
  const names = categories.slice(0, 4).map((c) => c.name);
  const range = names.length > 0 ? `${names.join(', ')}${categories.length > names.length ? ' and more' : ''}` : 'fresh farm products';
  const from = lowestPrice(products);
  const description = clampText(`Shop ${range} online${from ? ` from ${formatRs(from)}` : ''}, delivered to your door in Islamabad & Rawalpindi. Free delivery in Shahzad Town, I-8 & I-9. Cash on delivery.`);
  const pageTitle = homeTitle(names);

  return {
    title: { absolute: pageTitle },
    description,
    alternates: { canonical: SITE_URL },
    openGraph: {
      title: pageTitle,
      description,
      url: SITE_URL,
      siteName: BRAND,
      locale: 'en_PK',
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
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

  // Storefront (first screen): every homepage product, newest first, so a product the admin
  // adds appears at the top straight away (add one and it shows, add a second and it joins it).
  const storefrontProducts = selectNewArrivals(products, Number.MAX_SAFE_INTEGER);
  const newIds = recentlyAddedIds(products);
  const storefrontCategories: StorefrontCategory[] = categoryGroups.map((group) => ({
    id: group.category.id,
    name: group.category.name,
    image: group.image,
    href: group.href,
    productIds: group.products.filter(isHomepageEligible).map((p) => p.id),
  }));

  // Featured: admin-starred products, topped up with ones not on the storefront's first screen.
  const featuredProducts = selectFeaturedProducts(products, categories, 8, new Set(storefrontProducts.slice(0, 12).map((p) => p.id)));

  // Best sellers come from real order history; the section is omitted until there is some.
  const bestSellers = rankBestSellers(products, unitsSold, 8);

  return (
    <div className="space-y-0">
      {/* A. Compact hero banner: SEO heading + trust points, kept short so products show without scrolling */}
      {/* Hero and storefront share one soft meadow background */}
      <div className="skin skin-meadow skin-drift">
        <HeroSection categoryGroups={categoryGroups} />

        {/* B. Storefront: products with one-tap Add to cart on the first screen, category filters, newest first */}
        <HomeStorefront
          products={storefrontProducts}
          categories={storefrontCategories}
          newIds={Array.from(newIds)}
          totalCount={storefrontProducts.length}
        />
      </div>

      <BrandMarquee />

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
        className="skin-butter skin-dots"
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
