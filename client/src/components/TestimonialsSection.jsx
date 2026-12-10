import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Quote, MessageCircleHeart, X, Image as ImageIcon } from 'lucide-react';

export default function TestimonialsSection({ testimonials = [] }) {
  const [previewUrl, setPreviewUrl] = useState('');

  return (
    <section id="reviews" className="py-14 sm:py-20 bg-[#FAF2E4] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1C4B33]/10 text-[#1C4B33] text-xs font-bold uppercase tracking-wider mb-3">
            <MessageCircleHeart className="w-4 h-4" />
            Real Customer Screenshots &amp; Love
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#2A1810]">
            Why Families Reorder Every Festival
          </h2>
          <p className="text-sm sm:text-base text-[#5A4438] mt-2">
            Unedited WhatsApp &amp; community feedback from devotees across Bengaluru &amp; Karnataka. Click any card to view the real chat screenshot.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t, idx) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="bg-white rounded-3xl p-6 border border-[#C8922A]/25 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1 text-[#C8922A]">
                    {Array.from({ length: t.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#C8922A]" />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-[#1C4B33] bg-[#1C4B33]/10 px-2.5 py-0.5 rounded-full">
                    {t.original_note || 'Verified Buyer'}
                  </span>
                </div>

                <Quote className="w-6 h-6 text-[#C8922A]/40 mb-2" />
                <p className="text-sm text-[#3C281E] leading-relaxed italic">“{t.quote}”</p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#C8922A]/15 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-[#2A1810]">{t.customer_name}</div>
                  <div className="text-xs text-[#6D1420] font-medium">
                    {t.product_name} • {t.location}
                  </div>
                </div>
                {t.screenshot_url && (
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(t.screenshot_url)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-[#FDF8F0] border border-[#C8922A]/40 text-[#6D1420] hover:bg-[#6D1420] hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Proof
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Screenshot Lightbox */}
      <AnimatePresence>
        {previewUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewUrl('')}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-md w-full bg-white rounded-3xl overflow-hidden shadow-2xl p-2"
            >
              <button
                type="button"
                onClick={() => setPreviewUrl('')}
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img src={previewUrl} alt="Verified Customer Testimonial" className="w-full max-h-[82vh] object-contain rounded-2xl" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
