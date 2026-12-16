'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';

export interface GalleryImage {
  src: string;
  alt: string;
}

/**
 * Product photo gallery: a framed main photo with hover zoom that follows the mouse
 * (mouse only; touch and reduced-motion visitors just see the photo), and clickable
 * thumbnails that cross-fade the main photo. The first photo is the LCP image (priority).
 */
export function ProductGallery({
  images,
  badges,
}: {
  images: GalleryImage[];
  /** Overlay chips for the top of the main photo (category, discount). */
  badges?: React.ReactNode;
}) {
  const [active, setActive] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const current = images[active] ?? images[0];

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = frameRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--zx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--zy', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    el.classList.add('is-zooming');
  };
  const onPointerLeave = () => frameRef.current?.classList.remove('is-zooming');

  return (
    <div className="space-y-4">
      {/* Framed main photo */}
      <div className="card-lux rounded-[2rem] p-2.5 sm:p-3">
        <div
          ref={frameRef}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          className="zoom-frame relative aspect-[4/3] rounded-[1.5rem] overflow-hidden card-photo-bg cursor-zoom-in"
        >
          <div className="hero-settle absolute inset-0">
            <div key={current.src} className={`absolute inset-0 ${active === 0 ? '' : 'gallery-swap'}`}>
              <Image
                src={current.src}
                alt={current.alt}
                fill
                priority={active === 0}
                className="zoom-img object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
          <span className="absolute inset-0 bg-gradient-to-t from-farm-950/25 via-transparent to-farm-950/10 pointer-events-none" aria-hidden="true"></span>
          {badges}
        </div>
      </div>

      {images.length > 1 && (
        <div className="hero-rise grid grid-cols-4 sm:grid-cols-5 gap-3" style={{ '--hero-delay': '300ms' } as React.CSSProperties}>
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-pressed={i === active}
              className={`group relative aspect-square rounded-2xl overflow-hidden card-photo-bg ring-offset-2 ring-offset-cream-100 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-farm-500 ${
                i === active
                  ? 'ring-2 ring-farm-600 shadow-[0_10px_24px_-12px_rgba(8,72,36,0.55)]'
                  : 'ring-1 ring-earth-200 opacity-75 hover:opacity-100 hover:ring-farm-300 hover:-translate-y-0.5'
              }`}
            >
              <Image
                src={img.src}
                alt=""
                fill
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
                sizes="(max-width: 1024px) 25vw, 10vw"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
