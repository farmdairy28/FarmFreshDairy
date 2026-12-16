import React from 'react';
import { MapPin, Phone, Mail, Clock, MessageCircle, ShieldCheck, Facebook, Instagram } from 'lucide-react';
import { ContactForm } from '@/components/contact/ContactForm';
import { SOCIAL_LINKS } from '@/lib/constants';
import { LazyMapEmbed } from '@/components/ui/LazyMapEmbed';

import { Metadata } from 'next';
import { SplitWords } from '@/components/motion/SplitWords';

export const metadata: Metadata = {
  title: 'Contact Us – Order Helpline 0310-9361932',
  description: 'Order fresh milk, dairy and farm products in Islamabad & Rawalpindi. WhatsApp & phone helpline: 0310-9361932. Farm hub at Park Road, Shahzad Town, Islamabad.',
  keywords: [
    'cow milk contact number islamabad',
    'milk home delivery helpline islamabad',
    'farm fresh dairy islamabad address',
    'pure milk supplier phone number islamabad',
  ],
  alternates: {
    canonical: 'https://www.farmfreshdairyproducts.com/contact',
  },
  openGraph: {
    title: 'Contact & Milk Order Helpline (0310-9361932) | Farm Fresh Dairy Islamabad',
    description: 'Direct WhatsApp and phone ordering desk. Daily morning milk delivery in Islamabad & Rawalpindi.',
    url: 'https://www.farmfreshdairyproducts.com/contact',
    siteName: 'Farm Fresh Dairy Products Islamabad',
    locale: 'en_PK',
    type: 'website',
    images: [
      {
        url: 'https://www.farmfreshdairyproducts.com/images/logo.png',
        width: 1024,
        height: 768,
        alt: 'Farm Fresh Dairy Contact & Helpline Desk Islamabad',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact & Milk Order Helpline (0310-9361932) | Farm Fresh Dairy Islamabad',
    description: 'Direct WhatsApp and phone ordering desk. Daily morning milk delivery in Islamabad & Rawalpindi.',
    images: ['https://www.farmfreshdairyproducts.com/images/logo.png'],
  },
};

export default function ContactPage() {
  return (
    <div className="skin skin-page pt-36 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-16 space-y-4">
          <span className="hero-rise inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-farm-600 font-semibold">
            <span className="eyebrow-line" aria-hidden="true"></span>
            GET IN TOUCH & ORDER NOW
          </span>
          <h1 className="words-in font-serif text-4xl sm:text-5xl font-bold tracking-tight text-earth-900">
            <SplitWords text="Contact & Fresh Delivery Desk" />
          </h1>
          <p className="hero-rise text-earth-600 text-base sm:text-lg" style={{ '--hero-delay': '150ms' } as React.CSSProperties}>
            Ready for 100% pure, unadulterated cow milk? Contact our farm desk, send a message on WhatsApp, or schedule daily morning doorstep delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Contact Form */}
          <div className="hero-rise lg:col-span-7" style={{ '--hero-delay': '250ms' } as React.CSSProperties}>
            <ContactForm />
          </div>

          {/* Contact Details Card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="hero-rise relative overflow-hidden p-8 sm:p-10 rounded-3xl bg-farm-900 text-white space-y-6 shadow-float" style={{ '--hero-delay': '350ms' } as React.CSSProperties}>
              <div className="animate-drift-slow absolute -top-24 -right-24 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" aria-hidden="true"></div>
              <div className="flex items-center justify-between pb-3 border-b border-farm-800">
                <h3 className="font-serif text-2xl font-bold text-white">
                  Farm Desk Details
                </h3>
                <span className="inline-flex items-center gap-2 text-xs font-mono bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
                  <span className="live-dot" aria-hidden="true"></span>
                  Open Daily
                </span>
              </div>

              {/* Direct WhatsApp Action Box */}
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 space-y-2">
                <div className="text-xs font-mono uppercase text-emerald-300 font-bold flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 fill-current text-emerald-400" />
                  Instant WhatsApp Order Desk
                </div>
                <p className="text-xs text-sky-100 leading-relaxed">
                  Send your delivery address and quantity for instant order confirmation:
                </p>
                <a
                  href="https://wa.me/923109361932?text=Hello%20Farm%20Fresh%20Dairy%2C%20I%20would%20like%20to%20order%20pure%20cow%20milk."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sheen w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 mt-2"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  Chat on 0310-9361932
                </a>
              </div>

              <div className="space-y-4 text-sm text-sky-100">
                <div className="group flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:text-brand-yellow" />
                  <div>
                    <div className="font-bold text-white">Farm & Delivery Hub</div>
                    <div>Park Road / Shahzad Town, Islamabad, Pakistan</div>
                  </div>
                </div>

                <div className="group flex items-start gap-3">
                  <Phone className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:text-brand-yellow" />
                  <div>
                    <div className="font-bold text-white">Direct Helpline</div>
                    <a href="tel:03109361932" className="hover:text-white font-mono transition-colors">
                      0310 9361932 / 0310-9361932
                    </a>
                  </div>
                </div>

                <div className="group flex items-start gap-3">
                  <Mail className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:text-brand-yellow" />
                  <div>
                    <div className="font-bold text-white">Email Address</div>
                    <a href="mailto:farmfreshdairy28@gmail.com" className="hover:text-white transition-colors">
                      farmfreshdairy28@gmail.com
                    </a>
                  </div>
                </div>

                <div className="group flex items-start gap-3">
                  <Clock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 transition-transform duration-300 group-hover:scale-125 group-hover:text-brand-yellow" />
                  <div>
                    <div className="font-bold text-white">Chilled Delivery Schedule</div>
                    <div>Daily Morning &amp; Evening Delivery</div>
                  </div>
                </div>

                {/* Social Media Channels */}
                <div className="pt-3 border-t border-farm-800/80">
                  <div className="text-xs font-mono uppercase text-sky-300 font-bold mb-2.5">
                    Official Social Media Channels
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={SOCIAL_LINKS.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl bg-farm-800 hover:bg-[#1877F2] text-sky-100 hover:text-white border border-farm-700 hover:border-[#1877F2] transition-all duration-300 hover:-translate-y-0.5 text-xs font-semibold flex items-center justify-center gap-2 group shadow-xs"
                    >
                      <Facebook className="w-4 h-4 text-sky-300 group-hover:text-white transition-colors" />
                      <span>Facebook Page</span>
                    </a>
                    <a
                      href={SOCIAL_LINKS.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl bg-farm-800 hover:bg-gradient-to-r hover:from-[#833AB4] hover:via-[#FD1D1D] hover:to-[#F77737] text-sky-100 hover:text-white border border-farm-700 hover:border-transparent transition-all duration-300 hover:-translate-y-0.5 text-xs font-semibold flex items-center justify-center gap-2 group shadow-xs"
                    >
                      <Instagram className="w-4 h-4 text-sky-300 group-hover:text-white transition-colors" />
                      <span>Instagram (@farmfresh.dairy)</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-farm-800 text-xs font-mono text-sky-300/80 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Certified 100% adulterant-free pure milk with free delivery in Shahzad Town.</span>
              </div>
            </div>
          </div>

        </div>

        {/* Free OpenStreetMap & Location Section */}
        <div data-reveal="blur" className="mt-16 surface-meadow rounded-3xl p-6 sm:p-10 border border-earth-200 shadow-soft space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-earth-200">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-farm-600 font-bold">
                FARM LOCATION &amp; DISPATCH CENTER
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-earth-900 mt-1">
                Find Us on Map
              </h2>
              <p className="text-xs sm:text-sm text-earth-600 mt-0.5">
                Chak Shahzad / Shahzad Town, Islamabad • Plus Code: <strong className="font-mono text-farm-900">M49P+M78</strong>
              </p>
            </div>

            {/* Quick Map Action Links */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={SOCIAL_LINKS.googleMaps}
                target="_blank"
                rel="noopener noreferrer"
                className="sheen inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5"
              >
                <MapPin className="w-4 h-4" />
                <span>Open in Google Maps</span>
              </a>
              <a
                href={SOCIAL_LINKS.openStreetMap}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-earth-100 hover:bg-earth-200 text-earth-800 text-xs font-bold uppercase tracking-wider transition-all duration-300 border border-earth-300 hover:-translate-y-0.5"
              >
                <span>View Full OpenStreetMap</span>
              </a>
            </div>
          </div>

          {/* OpenStreetMap Free Interactive Embed Frame */}
          <LazyMapEmbed
            src={SOCIAL_LINKS.openStreetMapEmbed}
            title="Farm Fresh Dairy OpenStreetMap Location"
            containerClassName="relative w-full h-[380px] min-h-[380px] rounded-2xl overflow-hidden border border-earth-200 shadow-inner bg-earth-100 block"
          />

          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-earth-500 font-mono gap-2 pt-2">
            <div className="flex items-center gap-2 text-earth-700">
              <span className="live-dot" aria-hidden="true"></span>
              <span>Daily chilled milk delivery routes dispatched from Chak Shahzad &amp; Shahzad Town hub</span>
            </div>
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="text-earth-600 hover:text-earth-800 underline"
            >
              © OpenStreetMap contributors
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
