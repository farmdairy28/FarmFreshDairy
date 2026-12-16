import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, Egg, Flame, Milk } from 'lucide-react';
import { CategoryGroup, DESI_EGGS_TRAY_IMAGE, FARM_STAPLES, stapleHref } from '@/lib/marketplace';
import { SectionHeading } from './SectionHeading';

const milk = FARM_STAPLES.find((s) => s.key === 'milk')!;
const eggs = FARM_STAPLES.find((s) => s.key === 'eggs')!;
const ghee = FARM_STAPLES.find((s) => s.key === 'ghee')!;

type Spotlight = {
  id: string;
  icon: typeof Egg;
  eyebrow: string;
  title: string;
  image: string;
  alt: string;
  /** Optional small photo pinned on the main image (e.g. a glass of milk over the cow). */
  inset?: { src: string; alt: string };
  chip: string;
  staple: (typeof FARM_STAPLES)[number];
  cta: string;
  body: string[];
  points: string[];
};

const spotlights: Spotlight[] = [
  {
    id: 'pure-cow-milk',
    icon: Milk,
    eyebrow: 'Khalis gaye ka doodh, straight from our farm',
    title: 'Pure Cow Milk',
    image: '/images/farm-cow.jpg',
    alt: 'Healthy black-and-white dairy cow at the farm',
    inset: { src: milk.image.replace('w=600', 'w=400'), alt: milk.alt },
    chip: 'No water, no powder',
    staple: milk,
    cta: 'Order Cow Milk',
    body: [
      'Our pure cow milk comes from healthy, well-fed cows cared for on our own farm. It is collected fresh, chilled quickly and delivered to your door, without passing through middlemen.',
      'Nothing is added and nothing is taken out: no water, no milk powder and no preservatives, so you get thick, creamy milk with the natural malai and taste of real gaye ka doodh.',
    ],
    points: [
      'From healthy cows cared for on our own farm',
      'No water, milk powder, preservatives or chemicals',
      'Thick and creamy, with natural malai on top',
      'Delivered fresh every day, morning or evening',
    ],
  },
  {
    id: 'desi-eggs',
    icon: Egg,
    eyebrow: 'Desi anday from village hens',
    title: 'Desi Eggs',
    image: DESI_EGGS_TRAY_IMAGE,
    alt: 'Tray of fresh brown-shelled desi eggs from village hens',
    chip: 'Rich golden yolks',
    staple: eggs,
    cta: 'Order Desi Eggs',
    body: [
      'Desi eggs (desi anday) are laid by indigenous village hens that roam freely and forage naturally, instead of commercial layer hens kept in cages on factory feed.',
      'That is why they are smaller, with light-brown shells, deep-coloured yolks and the fuller, natural taste families in Pakistan grew up with.',
    ],
    points: [
      'From desi (indigenous) hens, not commercial layer farms',
      'Deep-coloured yolks and a rich, natural flavour',
      'Perfect for breakfast, halwa, baking and winter diets',
      'Delivered fresh with your milk, morning or evening',
    ],
  },
  {
    id: 'desi-ghee',
    icon: Flame,
    eyebrow: 'Khalis desi ghee, made the traditional way',
    title: 'Pure Desi Ghee',
    image: ghee.image.replace('w=600', 'w=900'),
    alt: 'Jar of golden pure desi ghee made from cow milk',
    chip: 'No vanaspati, no added colour',
    staple: ghee,
    cta: 'Order Desi Ghee',
    body: [
      'Pure desi ghee is made the traditional way: fresh cream and makhan from cow milk are slowly simmered until the milk solids separate, leaving golden, aromatic ghee.',
      'Ours is made from pure cow milk, with no vanaspati, vegetable oil or added colour, so it tastes and smells the way real desi ghee should.',
    ],
    points: [
      'Made from the cream and makhan of pure cow milk',
      'Slow-cooked for a rich aroma and natural grainy (danedar) texture',
      'No vanaspati, palm oil, preservatives or added colour',
      'For parathas, daal tarka, halwa and traditional sweets',
    ],
  },
];

/** Homepage spotlight with content about pure cow milk, desi eggs and pure desi ghee. */
export function DesiEggsGheeSpotlight({ categoryGroups }: { categoryGroups: CategoryGroup[] }) {
  return (
    <section
      id="desi-eggs-ghee"
      aria-labelledby="desi-eggs-ghee-heading"
      className="cv-auto skin skin-butter skin-drift py-20 md:py-28 border-t border-earth-200/70 scroll-mt-28"
    >
      <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-gold-100/70 blur-3xl pointer-events-none animate-drift" aria-hidden="true"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="desi-eggs-ghee-heading"
          eyebrow="From the village to your kitchen"
          title="Pure Cow Milk, Desi Eggs & Desi Ghee"
          description="Kitchen essentials, the way they are meant to be: pure cow milk, real desi eggs and khalis desi ghee, delivered fresh across Islamabad & Rawalpindi."
        />

        <div className="space-y-16 md:space-y-24">
          {spotlights.map((item, index) => {
            const Icon = item.icon;
            const reversed = index % 2 === 1;
            return (
              <article
                key={item.id}
                id={item.id}
                aria-labelledby={`${item.id}-title`}
                className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center scroll-mt-28"
              >
                {/* Image */}
                <div data-reveal={reversed ? 'right' : 'left'} className={`relative ${reversed ? 'lg:order-2' : ''}`}>
                  <div className="group relative aspect-[4/3] rounded-3xl overflow-hidden shadow-float border-4 border-white bg-gold-100">
                    <div data-parallax="0.09" className="absolute inset-0">
                      <Image
                        src={item.image}
                        alt={item.alt}
                        fill
                        className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-farm-950/40 via-transparent to-transparent" aria-hidden="true"></div>
                  </div>
                  {item.inset && (
                    <div
                      className={`absolute top-4 ${reversed ? 'right-4' : 'left-4'} w-24 sm:w-32 lg:w-36 aspect-square rounded-2xl overflow-hidden border-4 border-white shadow-xl bg-white -rotate-3`}
                    >
                      <Image src={item.inset.src} alt={item.inset.alt} fill className="object-cover" sizes="(max-width: 640px) 96px, 144px" />
                    </div>
                  )}
                  <div
                    className={`animate-float-slow absolute -bottom-5 ${reversed ? 'left-5' : 'right-5'} px-4 py-2.5 rounded-2xl bg-farm-900 text-white shadow-xl border border-farm-700 flex items-center gap-2`}
                  >
                    <Icon className="w-4 h-4 text-brand-yellow" aria-hidden="true" />
                    <span className="text-xs font-mono font-bold">{item.chip}</span>
                  </div>
                </div>

                {/* Content */}
                <div data-reveal="blur" className={`space-y-5 ${reversed ? 'lg:order-1' : ''}`}>
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold-100 text-amber-900 border border-gold-500/40 text-[11px] font-mono font-bold uppercase tracking-wider">
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.eyebrow}
                  </span>
                  <h3 id={`${item.id}-title`} className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-earth-900">
                    {item.title}
                  </h3>
                  {item.body.map((paragraph) => (
                    <p key={paragraph.slice(0, 24)} className="text-earth-600 text-sm sm:text-base leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {item.points.map((point, i) => (
                      <li
                        key={point}
                        data-reveal
                        style={{ '--reveal-i': i + 1 } as React.CSSProperties}
                        className="flex items-start gap-2.5 text-sm text-earth-800"
                      >
                        <span className="mt-0.5 w-5 h-5 rounded-full bg-farm-800 text-brand-yellow flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
                        </span>
                        {point}
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2">
                    <Link
                      href={stapleHref(item.staple, categoryGroups)}
                      className="sheen group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-farm-800 hover:bg-farm-900 text-white font-bold text-sm transition-all duration-300 shadow-md hover:shadow-[0_14px_30px_-8px_rgba(8,72,36,0.55)] hover:-translate-y-0.5"
                    >
                      {item.cta}
                      <ArrowRight className="w-4 h-4 text-brand-yellow group-hover:translate-x-1 transition-transform duration-300" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
