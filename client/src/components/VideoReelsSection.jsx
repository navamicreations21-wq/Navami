import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Sparkles, ArrowRight } from 'lucide-react';

export default function VideoReelsSection({ products, onBuyProductBySlug }) {
  const [mutedMap, setMutedMap] = useState({ reel1: true, reel2: true });

  const reels = [
    {
      id: 'reel1',
      title: 'Navami Satva Sacred Kit — Real Unboxing & Purity',
      subtitle: 'See the hand-packed 7-in-1 pooja box, brass diyas & organic aroma.',
      videoUrl: '/assets/videos/1890.mp4',
      posterUrl: '/assets/products/4338.png',
      targetSlug: 'navami-satva-sacred-kit',
      badge: '7-in-1 Sacred Kit • ₹600+'
    },
    {
      id: 'reel2',
      title: 'Divine Lakshmi Potli & Festive Gifting Showcase',
      subtitle: 'Gomati Chakras, Lakshmi Coin, Bangles, Arishina & Kumkuma packed with love.',
      videoUrl: '/assets/videos/3494.mp4',
      posterUrl: '/assets/products/2023.png',
      targetSlug: 'divine-lakshmi-potli',
      badge: 'Divine Lakshmi Potli • ₹800'
    }
  ];

  const handleShop = (slug) => {
    const found = products.find((p) => p.slug === slug) || products[0];
    if (found) onBuyProductBySlug(found);
  };

  return (
    <section id="reels" className="py-14 sm:py-20 bg-gradient-to-b from-[#4E0C15] to-[#2B080D] text-[#FDF8F0] relative overflow-hidden">
      <div className="pointer-events-none absolute top-0 left-1/4 w-96 h-96 bg-[#C8922A]/15 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#F3D58D] mb-2">
              <Sparkles className="w-4 h-4" />
              See What You Receive
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">
              Purity You Can See Before You Order
            </h2>
          </div>
          <p className="text-sm text-white/75 max-w-md">
            Real studio &amp; packing reels from Navami Creations — every jar is filled fresh in small batches and wrapped with devotion.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 sm:gap-8">
          {reels.map((reel, i) => (
            <motion.div
              key={reel.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className="group relative rounded-3xl overflow-hidden bg-[#1B0609] border border-[#C8922A]/40 shadow-2xl"
            >
              <div className="relative aspect-[16/10] sm:aspect-video bg-black">
                <video
                  src={reel.videoUrl}
                  poster={reel.posterUrl}
                  autoPlay
                  loop
                  playsInline
                  muted={mutedMap[reel.id]}
                  controls
                  className="w-full h-full object-cover"
                />

                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#6D1420]/90 backdrop-blur text-[#F3D58D] text-xs font-bold border border-[#C8922A]/40">
                    {reel.badge}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setMutedMap((m) => ({ ...m, [reel.id]: !m[reel.id] }))}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur cursor-pointer"
                  aria-label="Toggle Sound"
                >
                  {mutedMap[reel.id] ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F3D58D]" />}
                </button>
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#F3D58D]">{reel.title}</h3>
                  <p className="text-xs sm:text-sm text-white/75 mt-1">{reel.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleShop(reel.targetSlug)}
                  className="shrink-0 inline-flex items-center gap-2 bg-[#F3D58D] hover:bg-white text-[#4E0C15] font-extrabold text-xs sm:text-sm px-5 py-3 rounded-full shadow-lg transition-all cursor-pointer"
                >
                  <span>Order This Set</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
