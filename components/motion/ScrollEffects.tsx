'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Site-wide scroll effects, mounted once in the root layout:
 * - a slim reading-progress bar along the top of the window
 * - parallax for any element marked `data-parallax="<depth>"` (fraction of the frame height it may drift, max 0.09): it drifts
 *   against the scroll direction while it is on screen. Put it on an inner wrapper
 *   inside an `overflow-hidden` frame; it is scaled up slightly so edges never show.
 * - pauses looping decorations in sections that are off screen (`.is-offscreen`, see globals.css)
 * - keeps `/#section` links on target: sections use content-visibility: auto, so their real height
 *   is only known once rendered and the first jump can land short; this re-aims until layout settles
 * One passive scroll listener, batched into a single animation frame. Transform only.
 */
// Keep in sync with the `.is-offscreen …` pause rule in globals.css
const LOOPING =
  '.bubble, .ken-burns, .animate-float, .animate-float-slow, .animate-drift, .animate-drift-slow, .animate-marquee, .animate-marquee-smooth, .shine-words';

export function ScrollEffects() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);

  // Pause looping animations in sections that are scrolled out of view (runs for everyone:
  // it only ever stops motion, so it is fine with reduced-motion too)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    // Only sections that actually loop something: toggling the class restyles the whole section
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main section, main .skin, footer')).filter(
      (s) => s.querySelector(LOOPING)
    );
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle('is-offscreen', !e.isIntersecting);
      },
      { rootMargin: '200px 0px' }
    );
    sections.forEach((s) => io.observe(s));
    return () => {
      io.disconnect();
      sections.forEach((s) => s.classList.remove('is-offscreen'));
    };
  }, [pathname]);

  // Land `#hash` links on their section once the skipped (content-visibility) sections above it
  // have their real height. Waits for a streamed page to arrive; stops as soon as the reader
  // scrolls, once the position holds still, or after ~3s.
  useEffect(() => {
    let raf = 0;
    let stopAt = 0;
    let lastTop = NaN;
    let stable = 0;
    let targetId = '';

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const tick = () => {
      raf = 0;
      if (!targetId || performance.now() > stopAt) return;
      const el = document.getElementById(targetId);
      if (!el) {
        // Not streamed in yet (the route is still showing its loading state)
        raf = requestAnimationFrame(tick);
        return;
      }
      const margin = Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      const delta = el.getBoundingClientRect().top - margin;
      if (Math.abs(delta) > 2) {
        window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' });
        stable = 0;
      } else if (Math.abs(delta - lastTop) < 1 && ++stable > 8) {
        return;
      }
      lastTop = delta;
      raf = requestAnimationFrame(tick);
    };
    const settle = (hash: string = window.location.hash) => {
      targetId = decodeURIComponent(hash.slice(1));
      if (!targetId) return;
      stop();
      stopAt = performance.now() + 3000;
      lastTop = NaN;
      stable = 0;
      raf = requestAnimationFrame(tick);
    };
    // Same-page links (`/#faq` while on /) use pushState, which fires no hashchange
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href*="#"]');
      if (a instanceof HTMLAnchorElement && a.pathname === window.location.pathname && a.hash) setTimeout(() => settle(a.hash), 0);
    };
    const onHashChange = () => settle();

    settle();
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('click', onClick);
    const userScroll = { passive: true } as const;
    window.addEventListener('wheel', stop, userScroll);
    window.addEventListener('touchstart', stop, userScroll);
    window.addEventListener('keydown', stop);
    return () => {
      stop();
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('click', onClick);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
  }, [pathname]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targets: { el: HTMLElement; speed: number }[] = [];
    let frame = 0;
    // Only photos near the viewport are measured on scroll (tracked by IntersectionObserver), so
    // off-screen sections are never forced to lay out (they may use content-visibility: auto).
    const near = new Set<Element>();
    const nearObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) near.add(e.target);
          else near.delete(e.target);
        }
        request();
      },
      { rootMargin: '100px 0px' }
    );

    const scan = () => {
      targets = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]')).map((el) => ({
        el,
        speed: Number.parseFloat(el.dataset.parallax || '') || 0.08,
      }));
      targets.forEach(({ el }) => nearObserver.observe(el.parentElement ?? el));
    };

    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const viewportH = window.innerHeight;
      const max = doc.scrollHeight - viewportH;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      // Read every rect first, then write, so the writes never force a style recalc mid-loop
      const visible: { el: HTMLElement; speed: number; rect: DOMRect }[] = [];
      for (const { el, speed } of targets) {
        const frameEl = el.parentElement ?? el;
        if (!near.has(frameEl)) continue;
        const rect = frameEl.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > viewportH + 100) continue;
        visible.push({ el, speed, rect });
      }
      for (const { el, speed, rect } of visible) {
        // -1 as the frame enters at the bottom, 0 centred, +1 as it leaves at the top
        const travel = (viewportH + rect.height) / 2;
        const p = Math.max(-1, Math.min(1, (viewportH / 2 - (rect.top + rect.height / 2)) / travel));
        // scale(1.2) leaves 10% spare on each edge; stay inside it so no edge ever shows
        const limit = rect.height * Math.min(0.09, speed);
        const y = p * limit;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(1.2)`;
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Wait a frame for the new route's content
    const start = requestAnimationFrame(() => {
      scan();
      update();
    });
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);

    return () => {
      cancelAnimationFrame(start);
      cancelAnimationFrame(frame);
      nearObserver.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 h-[3px] z-[55] pointer-events-none"
    >
      <div
        ref={barRef}
        className="scroll-progress h-full w-full bg-gradient-to-r from-farm-600 via-farm-400 to-brand-yellow shadow-[0_0_8px_rgba(255,210,0,0.6)]"
      />
    </div>
  );
}
