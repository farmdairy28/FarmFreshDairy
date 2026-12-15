'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Scroll-reveal engine for elements marked with `data-reveal` (styles in globals.css).
 * Mounted once in the root layout; re-scans the page after every navigation.
 *
 * Progressive enhancement: content is fully visible in the server HTML. This only hides
 * (`reveal-pending`) elements that are below the fold *and* being observed, so anything
 * already on screen never flashes, nothing can get stuck invisible, there is no layout
 * shift (transform/opacity only), and no-JS / reduced-motion visitors see everything.
 *
 * Put `data-reveal` on plain wrappers, not on elements with their own hover transitions
 * (the reveal transition would override theirs).
 */
export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    let observer: IntersectionObserver | null = null;
    let pending: HTMLElement[] = [];

    // Wait a frame so the new route's content is in the DOM and laid out.
    const frame = requestAnimationFrame(() => {
      const viewportH = window.innerHeight || document.documentElement.clientHeight;
      pending = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]')).filter((el) => {
        if (el.classList.contains('is-revealed') || el.classList.contains('reveal-pending')) return false;
        return el.getBoundingClientRect().top >= viewportH; // below the fold only
      });
      if (pending.length === 0) return;

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            el.classList.add('is-revealed');
            el.classList.remove('reveal-pending');
            observer?.unobserve(el);
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0 }
      );

      for (const el of pending) {
        el.classList.add('reveal-pending');
        observer.observe(el);
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      for (const el of pending) el.classList.remove('reveal-pending');
    };
  }, [pathname]);

  return null;
}
