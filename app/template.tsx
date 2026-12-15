'use client';

import { useEffect, useState } from 'react';

// True once the first page has rendered in this tab, so only client-side navigations animate
// (the very first paint stays instant and the LCP image is never delayed).
let hasNavigated = false;

/** Re-mounts on every route change: new pages glide in softly. */
export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => hasNavigated);

  useEffect(() => {
    hasNavigated = true;
  }, []);

  return <div className={animate ? 'page-enter' : undefined}>{children}</div>;
}
