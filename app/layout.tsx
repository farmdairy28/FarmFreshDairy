import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import { GoogleAnalytics } from '@/components/seo/GoogleAnalytics';
import './globals.css';
import { CartProvider } from '@/lib/context/cart-context';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { CartToast } from '@/components/cart/CartToast';
import { JsonLd } from '@/components/seo/JsonLd';
import { FloatingContactWidget } from '@/components/layout/FloatingContactWidget';
import { BRAND, DEFAULT_OG_IMAGE, TITLE_BRAND } from '@/lib/seo/site';
import { ScrollReveal } from '@/components/motion/ScrollReveal';
import { ScrollEffects } from '@/components/motion/ScrollEffects';
import { PublicOnly } from '@/components/layout/PublicOnly';
import { SpinWinGate } from '@/components/promo/SpinWinGate';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
  adjustFontFallback: true,
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-serif',
  adjustFontFallback: true,
});

const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.farmfreshdairyproducts.com').replace(/\/$/, '');
const gaId = process.env.NEXT_PUBLIC_GA_ID || 'G-V4E4TE403Y';

const DEFAULT_TITLE = 'Fresh Farm Products in Islamabad & Rawalpindi | Farm Fresh Dairy';
const DEFAULT_DESCRIPTION =
  'Online farm products marketplace in Islamabad: fresh milk, dairy and more farm products delivered across Islamabad & Rawalpindi. Free delivery in Shahzad Town, I-8 & I-9.';

// Search Console / Bing verification: set these env vars with the tokens from each tool.
const verification: Metadata['verification'] = {
  ...(process.env.GOOGLE_SITE_VERIFICATION && { google: process.env.GOOGLE_SITE_VERIFICATION }),
  ...(process.env.BING_SITE_VERIFICATION && { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } }),
};

export const metadata: Metadata = {
  title: {
    template: `%s | ${TITLE_BRAND}`,
    default: DEFAULT_TITLE,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: BRAND,
  metadataBase: new URL(siteUrl),
  // No site-wide canonical: each indexable page declares its own. A root canonical
  // would be inherited by every page and point them all at the homepage.
  // Small, correctly sized icons (each listed once): 32/48px .ico, 192px PNG, 180px Apple touch icon
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32 48x48' },
      { url: '/icon.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    siteName: BRAND,
    locale: 'en_PK',
    type: 'website',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE.url],
  },
  ...(Object.keys(verification).length > 0 && { verification }),
  // Regional hints for search engines that read them (Bing); matches BUSINESS.geo in lib/seo/site.ts.
  other: {
    'geo.region': 'PK-IS',
    'geo.placename': 'Islamabad',
    'geo.position': '33.66913;73.13563',
    ICBM: '33.66913, 73.13563',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-PK" className={`scroll-smooth ${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen flex flex-col antialiased font-sans bg-cream-100 text-earth-900 selection:bg-farm-600 selection:text-white">
        {/* Without JavaScript, product photos must not stay in their "loading" blur */}
        <noscript>
          <style>{'.img-reveal{filter:none!important}.img-shimmer{animation:none!important;background-image:none!important}'}</style>
        </noscript>
        <CartProvider>
          <JsonLd />
          <PublicOnly>
            <Header />
          </PublicOnly>
          <main className="flex-1">{children}</main>
          {/* The admin panel has its own layout: no shop header, footer, cart or widgets there */}
          <PublicOnly>
            <Footer />
            <CartDrawer />
            <CartToast />
            <FloatingContactWidget />
            <ScrollReveal />
            <ScrollEffects />
            <SpinWinGate />
          </PublicOnly>
        </CartProvider>
        <GoogleAnalytics gaId={gaId} />
      </body>
    </html>
  );
}
