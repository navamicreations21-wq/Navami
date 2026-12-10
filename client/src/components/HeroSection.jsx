import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Leaf, ShieldCheck, Sparkles, Star, Play, Gift, Truck } from 'lucide-react';
import { formatINR } from '../lib/api';

export default function HeroSection({ featuredProducts, onSelectProduct, onBuyNow }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const spotlightList = featuredProducts.slice(0, 4);
  const current = spotlightList[activeIdx] || spotlightList[0];

  useEffect(() => {
    if (spotlightList.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % spotlightList.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [spotlightList.length]);

  return (
    <section id="top" className="relative overflow-hidden bg-gradient-to-b from-[#FDF8F0] via-[#FAF0DF] to-[#FDF8F0] pt-6 pb-12 sm:pt-12 sm:pb-16">
      {/* Animated Sacred Aura Orbs */}
      <div className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#EAB952]/20 blur-3xl animate-shimmer-glow" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#6D1420]/10 blur-3xl animate-shimmer-glow" />

      {/* Rotating Subtle Mandala Watermark */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute -right-40 top-10 w-[540px] h-[540px] opacity-[0.06]"
      >
        <svg viewBox="0 0 200 200" className="w-full h-full fill-[#6D1420]">
          {Array.from({ length: 12 }).map((_, i) => (
            <ellipse
              key={i}
              cx="100"
              cy="40"
              rx="18"
              ry="42"
              transform={`rotate(${i * 30} 100 100)`}
            />
          ))}
          <circle cx="100" cy="100" r="22" />
        </svg>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Copy & High-Converting Offer */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1C4B33]/10 border border-[#1C4B33]/25 text-[#1C4B33] text-xs sm:text-sm font-bold"
            >
              <Leaf className="w-4 h-4 text-[#1C4B33]" />
              <span>100% Pure, Handmade & Chemical-Free • Kumta & Bengaluru</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#2A1810] leading-[1.06] tracking-tight"
            >
              Bring Home{' '}
              <span className="text-[#6D1420] italic relative">
                Sacred Purity
                <svg className="absolute -bottom-1.5 left-0 w-full h-2.5 text-[#C8922A]" viewBox="0 0 200 12" preserveAspectRatio="none">
                  <path d="M2 9 Q 100 1 198 8" stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                </svg>
              </span>{' '}
              for Every Daily Pooja &amp; Blessing
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="text-base sm:text-lg text-[#4B362A] max-w-2xl leading-relaxed"
            >
              Small-batch organic <strong className="text-[#6D1420]">Arishina, Kumkuma, Chandana, Vibhuti, Ashtagandha &amp; Lavancha</strong> crafted with devotion—zero synthetic dyes, zero chemicals, packed with a handwritten thank-you note.
            </motion.p>

            {/* Primary CTA Cluster */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <a
                href="#shop"
                className="group inline-flex items-center gap-2.5 bg-gradient-to-r from-[#6D1420] to-[#8C1B2A] hover:from-[#4E0C15] hover:to-[#6D1420] text-[#FDF8F0] px-7 py-4 rounded-full font-bold text-base shadow-xl shadow-[#6D1420]/25 transition-all hover:-translate-y-0.5"
              >
                <span>Shop Sacred Essentials</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform text-[#F3D58D]" />
              </a>

              <a
                href="#reels"
                className="inline-flex items-center gap-2.5 bg-white/90 hover:bg-white text-[#6D1420] border-2 border-[#C8922A]/40 px-6 py-3.5 rounded-full font-bold text-base shadow-sm transition-all hover:-translate-y-0.5"
              >
                <span className="w-7 h-7 rounded-full bg-[#6D1420]/10 flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-[#6D1420] text-[#6D1420] ml-0.5" />
                </span>
                <span>Watch Purity Reels</span>
              </a>
            </motion.div>

            {/* Social Proof & Instant Trust Grid */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.32 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3"
            >
              <div className="bg-white/80 backdrop-blur border border-[#C8922A]/25 rounded-2xl p-3 shadow-sm">
                <div className="flex items-center gap-1 text-[#C8922A] font-bold text-sm">
                  <Star className="w-4 h-4 fill-[#C8922A]" /> 4.9 / 5.0
                </div>
                <div className="text-xs text-[#5A4438] mt-0.5">2,100+ Happy Homes</div>
              </div>
              <div className="bg-white/80 backdrop-blur border border-[#C8922A]/25 rounded-2xl p-3 shadow-sm">
                <div className="flex items-center gap-1.5 text-[#1C4B33] font-bold text-sm">
                  <ShieldCheck className="w-4 h-4" /> Zero Chemical
                </div>
                <div className="text-xs text-[#5A4438] mt-0.5">Skin &amp; Pooja Safe</div>
              </div>
              <div className="bg-white/80 backdrop-blur border border-[#C8922A]/25 rounded-2xl p-3 shadow-sm">
                <div className="flex items-center gap-1.5 text-[#6D1420] font-bold text-sm">
                  <Truck className="w-4 h-4" /> Fast Dispatch
                </div>
                <div className="text-xs text-[#5A4438] mt-0.5">COD &amp; UPI Ready</div>
              </div>
              <div className="bg-white/80 backdrop-blur border border-[#C8922A]/25 rounded-2xl p-3 shadow-sm">
                <div className="flex items-center gap-1.5 text-[#9A6814] font-bold text-sm">
                  <Gift className="w-4 h-4" /> 10% Bulk Off
                </div>
                <div className="text-xs text-[#5A4438] mt-0.5">Weddings &amp; Return Gifts</div>
              </div>
            </motion.div>
          </div>

          {/* Right Interactive Animated Spotlight Card */}
          <div className="lg:col-span-5">
            {current && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65 }}
                className="relative"
              >
                {/* Floating Glow Halo */}
                <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-[#C8922A]/35 via-[#6D1420]/20 to-[#1C4B33]/25 blur-xl" />

                <div className="relative bg-white rounded-[1.85rem] border border-[#C8922A]/40 shadow-2xl overflow-hidden p-4 sm:p-5">
                  {/* Top Pill */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D1420] text-[#F3D58D] text-xs font-bold shadow">
                      <Sparkles className="w-3.5 h-3.5" />
                      {current.badge || 'Customer Favorite'}
                    </span>
                    <span className="text-xs font-semibold text-[#1C4B33] bg-[#1C4B33]/10 px-2.5 py-1 rounded-full">
                      {current.sold_count}+ Sold
                    </span>
                  </div>

                  {/* Animated Image Swap */}
                  <div
                    onClick={() => onSelectProduct(current)}
                    className="relative aspect-square rounded-2xl overflow-hidden bg-[#FDF8F0] cursor-pointer group"
                  >
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={current.id}
                        src={current.image_url}
                        alt={current.name}
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.45 }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </AnimatePresence>

                    <div className="absolute bottom-3 left-3 right-3 bg-[#2A1810]/80 backdrop-blur-md text-white rounded-xl p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-display text-lg font-bold leading-tight truncate text-[#F3D58D]">
                          {current.name}
                        </div>
                        <div className="text-xs text-white/80 truncate">{current.subtitle}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-extrabold text-white">{formatINR(current.price)}</div>
                        {current.mrp > current.price && (
                          <div className="text-[11px] line-through text-white/60">{formatINR(current.mrp)}</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Instant Quick-Buy Bar */}
                  <div className="mt-4 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onBuyNow(current, current.variants?.[0])}
                      className="flex-1 bg-[#1C4B33] hover:bg-[#143725] text-white font-bold py-3 px-4 rounded-xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Buy Now Express</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(current)}
                      className="px-4 py-3 rounded-xl border border-[#C8922A]/40 text-[#6D1420] font-bold text-sm hover:bg-[#FDF8F0] transition-colors cursor-pointer"
                    >
                      Details
                    </button>
                  </div>

                  {/* Carousel Dots */}
                  <div className="flex items-center justify-center gap-2 mt-3.5">
                    {spotlightList.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        aria-label={`Spotlight ${item.name}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === activeIdx ? 'w-7 bg-[#6D1420]' : 'w-2 bg-[#C8922A]/40 hover:bg-[#C8922A]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Animated Trust Marquee */}
      <div className="mt-10 border-y border-[#C8922A]/25 bg-[#6D1420] text-[#F3D58D] py-3 overflow-hidden">
        <div className="animate-marquee flex items-center gap-8 text-xs sm:text-sm font-semibold tracking-wider uppercase whitespace-nowrap">
          {[1, 2].map((loop) => (
            <div key={loop} className="flex items-center gap-8 pr-8">
              <span>✦ 100% Organic &amp; Chemical-Free</span>
              <span>✦ Handmade in Small Batches in Kumta</span>
              <span>✦ Handwritten Thank You Note in Every Parcel</span>
              <span>✦ 10% OFF on Bulk Wedding &amp; Corporate Orders</span>
              <span>✦ Cash on Delivery, UPI &amp; Razorpay Ready</span>
              <span>✦ 4.9★ Loved by 2,100+ Devotees</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
