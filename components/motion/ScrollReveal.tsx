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

    // Everything is decided by IntersectionObserver entries (no getBoundingClientRect calls),
    // so sections with `content-visibility: auto` are never forced to lay out early.
    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const classified = new WeakSet<Element>();
    const pending: HTMLElement[] = [];
    let observer: IntersectionObserver | null = null;

    // Wait a frame so the new route's content is in the DOM.
    const frame = requestAnimationFrame(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]')).filter(
        (el) => !el.classList.contains('is-revealed') && !el.classList.contains('reveal-pending')
      );
      if (els.length === 0) return;

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target as HTMLElement;
            if (!classified.has(el)) {
              // First report: only hide what is still below the fold; anything on screen or
              // already scrolled past stays as it is. A 0×0 box means its section is skipped by
              // content-visibility (so it is off screen): that waits for its reveal too.
              classified.add(el);
              const box = entry.boundingClientRect;
              const skipped = box.width === 0 && box.height === 0;
              if (!entry.isIntersecting && (skipped || box.top >= viewportH)) {
                el.classList.add('reveal-pending');
                pending.push(el);
              } else {
                observer?.unobserve(el);
              }
              continue;
            }
            if (!entry.isIntersecting) continue;
            el.classList.add('is-revealed');
            el.classList.remove('reveal-pending');
            observer?.unobserve(el);
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0 }
      );
      for (const el of els) observer.observe(el);
    });

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      for (const el of pending) el.classList.remove('reveal-pending');
    };
  }, [pathname]);

  return null;
}
