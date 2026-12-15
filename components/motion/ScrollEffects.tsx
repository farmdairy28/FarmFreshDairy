'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Site-wide scroll effects, mounted once in the root layout:
 * - a slim reading-progress bar along the top of the window
 * - parallax for any element marked `data-parallax="<depth>"` (fraction of the frame height it may drift, max 0.09): it drifts
 *   against the scroll direction while it is on screen. Put it on an inner wrapper
 *   inside an `overflow-hidden` frame; it is scaled up slightly so edges never show.
 * One passive scroll listener, batched into a single animation frame. Transform only.
 */
export function ScrollEffects() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targets: { el: HTMLElement; speed: number }[] = [];
    let frame = 0;

    const scan = () => {
      targets = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]')).map((el) => ({
        el,
        speed: Number.parseFloat(el.dataset.parallax || '') || 0.08,
      }));
    };

    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const viewportH = window.innerHeight;
      const max = doc.scrollHeight - viewportH;
      if (barRef.current) {
        const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        barRef.current.style.transform = `scaleX(${progress})`;
      }
      for (const { el, speed } of targets) {
        const frameEl = el.parentElement ?? el;
        const rect = frameEl.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > viewportH + 100) continue;
        // -1 as the frame enters at the bottom, 0 centred, +1 as it leaves at the top
        const travel = (viewportH + rect.height) / 2;
        const p = Math.max(-1, Math.min(1, (viewportH / 2 - (rect.top + rect.height / 2)) / travel));
        // scale(1.2) leaves 10% spare on each edge; stay inside it so no edge ever shows
        const limit = rect.height * Math.min(0.09, speed);
        const y = p * limit;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(1.2)`;
      }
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
