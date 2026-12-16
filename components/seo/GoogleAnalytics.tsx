import Script from 'next/script';

/**
 * Google Analytics 4, loaded without slowing the page down: the tiny dataLayer setup runs
 * right after hydration (so the page view is queued immediately), while the ~180 KB gtag.js
 * library is fetched only once the page has finished loading (`lazyOnload`). Client-side
 * navigations are still tracked by GA4's enhanced measurement (browser history events).
 */
export function GoogleAnalytics({ gaId }: { gaId: string }) {
  return (
    <>
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}');`}
      </Script>
      <Script id="ga-lib" strategy="lazyOnload" src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
    </>
  );
}
