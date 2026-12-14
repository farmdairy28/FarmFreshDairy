import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="pt-40 pb-24 bg-cream-100 min-h-[70vh]">
      <div className="max-w-xl mx-auto px-4 text-center space-y-5">
        <p className="text-xs font-mono uppercase tracking-widest text-farm-600 font-semibold">404</p>
        <h1 className="font-serif text-4xl font-bold text-earth-900">We couldn&rsquo;t find that page</h1>
        <p className="text-earth-600">
          The product or page may have been removed or renamed. You can browse everything we currently sell below.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/products"
            className="px-6 py-3 rounded-full bg-farm-700 text-cream-100 text-sm font-semibold hover:bg-farm-800 transition-colors"
          >
            Browse all products
          </Link>
          <Link
            href="/"
            className="px-6 py-3 rounded-full border border-earth-300 text-earth-800 text-sm font-semibold hover:bg-cream-200 transition-colors"
          >
            Go to homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
