import type { PointerEvent as ReactPointerEvent } from 'react';

/**
 * Small imperative motion effects (Web Animations API, transform/opacity only).
 * All are skipped for visitors who prefer reduced motion.
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * "Fly to cart": a round copy of the product photo arcs from the card into the header
 * cart icon (marked with `data-cart-target`), which then gives a little wiggle.
 * `source` is any element inside the product card (`data-product-card`).
 */
export function flyToCart(source: Element | null) {
  if (!source || prefersReducedMotion()) return;
  const card = source.closest('[data-product-card]');
  const img = card?.querySelector('img');
  const target = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!img || !target) return;

  const from = img.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (from.width === 0 || to.width === 0) return;

  const size = Math.min(from.width, from.height, 140);
  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - size / 2;
  const dx = to.left + to.width / 2 - (startX + size / 2);
  const dy = to.top + to.height / 2 - (startY + size / 2);

  const clone = document.createElement('img');
  clone.src = img.currentSrc || img.src;
  clone.alt = '';
  clone.setAttribute('aria-hidden', 'true');
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: 'cover',
    borderRadius: '18px',
    zIndex: '60',
    pointerEvents: 'none',
    boxShadow: '0 18px 40px -10px rgba(8, 72, 36, 0.55), 0 0 0 3px #fff',
    willChange: 'transform, opacity',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(clone);

  // A lifted arc: rise first, then swoop into the cart while shrinking and spinning slightly.
  const lift = Math.min(140, Math.abs(dy) * 0.35 + 60);
  const flight = clone.animate(
    [
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1, borderRadius: '18px' },
      { transform: `translate(0, -18px) scale(1.06) rotate(-4deg)`, opacity: 1, offset: 0.12, borderRadius: '30%' },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(0.55) rotate(-10deg)`, opacity: 1, offset: 0.55, borderRadius: '50%' },
      { transform: `translate(${dx}px, ${dy}px) scale(0.1) rotate(12deg)`, opacity: 0.4, borderRadius: '50%' },
    ],
    { duration: 850, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' }
  );

  const land = () => {
    clone.remove();
    target.animate(
      [
        { transform: 'scale(1) rotate(0deg)' },
        { transform: 'scale(1.28) rotate(-14deg)', offset: 0.3 },
        { transform: 'scale(0.92) rotate(10deg)', offset: 0.6 },
        { transform: 'scale(1.06) rotate(-4deg)', offset: 0.8 },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 600, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
    );
    // Expanding ring around the cart icon
    const ring = document.createElement('span');
    ring.setAttribute('aria-hidden', 'true');
    const r = target.getBoundingClientRect();
    Object.assign(ring.style, {
      position: 'fixed',
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      borderRadius: '9999px',
      border: '2px solid rgba(34, 197, 94, 0.7)',
      zIndex: '60',
      pointerEvents: 'none',
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(ring);
    ring
      .animate([{ transform: 'scale(0.8)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }], {
        duration: 650,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      })
      .finished.finally(() => ring.remove());
  };
  flight.finished.then(land, () => clone.remove());
}

/** Material-style ripple from the press point. The element needs position: relative + overflow: hidden. */
export function spawnRipple(event: ReactPointerEvent<HTMLElement>) {
  if (prefersReducedMotion()) return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2.2;
  const ripple = document.createElement('span');
  ripple.setAttribute('aria-hidden', 'true');
  Object.assign(ripple.style, {
    position: 'absolute',
    left: `${event.clientX - rect.left - size / 2}px`,
    top: `${event.clientY - rect.top - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '9999px',
    background: 'currentColor',
    pointerEvents: 'none',
    zIndex: '0',
  } satisfies Partial<CSSStyleDeclaration>);
  el.appendChild(ripple);
  ripple
    .animate([{ transform: 'scale(0)', opacity: 0.35 }, { transform: 'scale(1)', opacity: 0 }], {
      duration: 650,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    })
    .finished.finally(() => ripple.remove());
}
