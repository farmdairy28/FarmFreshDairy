# SEO Playbook – Farm Fresh Dairy Products

This file covers what the code cannot do on its own: account verification, Google Business Profile, facts the owner must confirm, and how to grow content without hurting rankings. It also says where each SEO setting lives in the code.

> Adding metadata and schema does not guarantee rankings, rich results or AI citations. Search engines decide. These steps make the site eligible and easy to understand.

---

## 1. Where things live in the code

| What | File |
| --- | --- |
| Site URL, brand, NAP (name/address/phone), delivery zones, private paths | `lib/seo/site.ts` |
| Business + WebSite structured data (every page) | `components/seo/JsonLd.tsx` |
| Product structured data | `components/seo/ProductJsonLd.tsx` |
| Breadcrumbs (visible + schema) | `components/seo/Breadcrumbs.tsx` |
| FAQ content (only facts published elsewhere on the site) | `lib/seo/faqs.ts`, `lib/seo/faqs-dairy.ts` |
| City pages (Islamabad, Rawalpindi) | `lib/seo/locations.ts`, `app/locations/[city]` |
| Delivery-area pages | `lib/seo/deliveryAreas.ts`, `app/areas/[slug]` |
| Category landing pages | `app/categories/[slug]` |
| Live prices for titles, price lists and Offer/AggregateOffer schema | `lib/seo/pricing.ts` |
| Old indexed URLs redirected (308) to the closest live page | `lib/seo/legacy.ts` |
| robots.txt / sitemap.xml | `app/robots.ts`, `app/sitemap.ts` |
| Verification tokens, AI-training crawler switch | `.env` (see `.env.example`, section 6) |

If the phone number, address or delivery zones change, edit `BUSINESS` in `lib/seo/site.ts`. The structured data, city pages and FAQs all read from it.

The canonical domain comes from `NEXT_PUBLIC_APP_URL`. In production, set it to the exact domain you want indexed (with or without `www`, not both). Redirect the other variant to it at the host or DNS level.

---

## 2. Google Search Console

1. Go to https://search.google.com/search-console and click **Add property**, then choose **URL prefix**. Enter the exact production URL (it must match `NEXT_PUBLIC_APP_URL`).
2. Choose **HTML tag** verification. Google shows something like `<meta name="google-site-verification" content="XXXX">`.
3. Copy only the `content` value into the hosting environment variables:
   `GOOGLE_SITE_VERIFICATION=XXXX`
4. Redeploy, then click **Verify** in Search Console.
   - Alternative: verify a **Domain property** with a DNS TXT record at your domain registrar. No code change is needed and it covers both `www` and non-`www`.
5. Go to **Sitemaps** and submit `sitemap.xml`.
6. Use **URL Inspection** on the homepage, one category page, one product page and `/locations/islamabad`, then click **Request indexing**.
7. Check again after 1–2 weeks:
   - **Pages** report. Expected exclusions are filtered URLs (`?category=`, `?sort=` canonicalised), search results (`?search=`, noindex), empty categories (noindex), cart, checkout and admin.
   - **Enhancements**: Breadcrumbs, Products / Merchant listings.
   - **Performance**: filter queries containing "islamabad" and "rawalpindi".

## 3. Bing Webmaster Tools (also feeds ChatGPT search and Copilot)

1. Go to https://www.bing.com/webmasters. The fastest route is **Import from Google Search Console** once step 2 is done.
2. Or add the site manually, choose **Meta tag**, and copy the `content` value of `msvalidate.01` into:
   `BING_SITE_VERIFICATION=XXXX`
3. Redeploy, verify, then submit `sitemap.xml` under **Sitemaps**.
4. Optional: enable **IndexNow** in Bing Webmaster Tools for faster pickup of new products.

No verification tokens are committed to the repository. They exist only in your hosting environment.

---

## 4. Google Business Profile (most important for "near me" searches in Islamabad)

The website and the Business Profile must say exactly the same thing. Inconsistent details weaken local rankings.

1. Claim or verify the profile at https://business.google.com.
2. Make these match the website (`lib/seo/site.ts`) exactly:
   - **Name:** Farm Fresh Dairy Products. Do not add keywords like "Best Milk Islamabad" to the name; Google treats that as spam.
   - **Phone:** 0310-9361932
   - **Address:** Park Road, Chak Shahzad / Shahzad Town, Islamabad. If customers do not visit the farm, set it as a **service-area business** and hide the address.
   - **Website:** the production homepage URL.
3. **Service areas:** add only places you really deliver to (Islamabad, Rawalpindi, and specific sectors/societies).
4. **Primary category:** choose the closest match available, e.g. "Dairy store" or "Grocery store". Add "Dairy farm" as secondary only if it is accurate.
5. **Hours:** add real delivery and contact hours. The website deliberately does **not** publish opening hours in structured data. Once confirmed, they can be added to `components/seo/JsonLd.tsx` as `openingHoursSpecification`.
6. **Products:** add your main categories with real photos.
7. **Reviews:** ask real customers to review you on Google (for example, a link in the order-confirmation WhatsApp message). Never buy or write reviews. Reply to every review.
8. Post updates (new products, seasonal items) a few times a month.
9. Once the profile is live, copy its share link into `BUSINESS.googleMapsUrl` and, if public, add it to `BUSINESS.sameAs`.

---

## 5. Facts the owner must confirm

The SEO work did not invent any business details. However, some claims that **already existed** on the site are now more visible to search engines and AI answers. Please confirm each one, or tell the developer to remove or reword it.

| Claim | Where |
| --- | --- |
| Delivery to **Rawalpindi** (Saddar, Cantt, Westridge, Bahria Town) with "charges as per rider" | `lib/seo/deliveryAreas.ts`, `lib/seo/locations.ts`, `/locations/rawalpindi` |
| Street address "Park Road, Chak Shahzad / Shahzad Town" and the map coordinates | `lib/seo/site.ts` |
| Postcode (deliberately left out of structured data until confirmed) | — |
| Area pages now show the live milk price from the product record (no hard-coded price) | `app/areas/[slug]/page.tsx` |
| "100% Negative for urea, formalin & water", "Certified chemical-free", "Certified 100% adulterant-free". If certified, name the lab or certificate on the page; if not, reword. | area pages, `/about`, `/contact` |
| "4°C rapid chilling", "touchless milking", "non-GMO forage" | `/process`, `/about` |
| Free-delivery zones (Shahzad Town, I-8, I-9) and slots (6–9 AM, 4:30–7:30 PM) | `lib/seo/site.ts` |

`AggregateRating` and `Review` structured data were **removed**. Add them back only when they are built from genuine reviews stored in the database and shown on the same page.

---

## 6. Crawler policy (robots.txt)

`app/robots.ts` uses three groups:

- **All crawlers (`*`)** may crawl public pages, but not `/admin`, `/api/`, `/cart` or `/checkout`.
- **Search and answer engines** (Googlebot, Bingbot, Applebot, DuckDuckBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot and similar) are allowed on public pages. These bots power search results and AI answers that link back to the site.
- **AI training crawlers** (GPTBot, Google-Extended, ClaudeBot, CCBot, Applebot-Extended, meta-externalagent, Bytespider) are allowed by default. To opt out of model training without affecting search, set `BLOCK_AI_TRAINING_CRAWLERS=true` and redeploy.

robots.txt is advisory, not security. Admin pages are also protected by login and carry `noindex`. Customer data is never rendered on public pages.

---

## 7. Content plan (grow slowly, only with real information)

Publish **one useful page at a time**, written or checked by someone who knows the farm. Do not mass-generate articles or create near-identical pages for every sector. Good candidates, each answering a real customer question:

1. **"How we test our milk"**: what is tested, how often, by whom, with photos or lab reports if available. Supports the purity claims above.
2. **"Seasonal guide: what's fresh this month"**: only if you sell seasonal produce, updated when stock changes.
3. **"Desi ghee: how ours is made"**: real process, real photos, honest shelf-life and storage advice.
4. **"Delivery in Rawalpindi: how it works"**: only once Rawalpindi coverage, timings and charges are confirmed.
5. **Category descriptions**: write 2–3 factual sentences per category in **Admin → Categories**. They appear on each category page and in its meta description, and are the cheapest way to improve those pages.
6. **Product descriptions**: give each product a unique short description (origin, size, how to store). Avoid copying the same text across products.

Add a new delivery-area page (`lib/seo/deliveryAreas.ts`) only when there is something specific to say about that area, such as a different fee, slot or route.

---

## 8. Monthly checks

- Search Console → Pages: new "Not indexed" reasons? Soft 404s? (Missing products, categories and cities now return a real 404.)
- Search Console → Enhancements: any schema errors?
- Test one product page in the Rich Results Test (https://search.google.com/test/rich-results) and the Schema Markup Validator (https://validator.schema.org).
- PageSpeed Insights (https://pagespeed.web.dev) on the homepage and one product page (mobile).
- Business Profile: reply to new reviews and check that hours and phone are still correct.
- Remove or mark out of stock (in Admin) any product you no longer sell, so search results stay accurate.
