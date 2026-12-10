import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, CheckCircle2, ShoppingBag, Zap, Minus, Plus, Package, ShieldCheck, Sparkles } from 'lucide-react';
import { formatINR } from '../lib/api';

export default function ProductModal({ product, initialVariantIdx = 0, onClose, onAddToCart, onBuyNow }) {
  const [variantIdx, setVariantIdx] = useState(initialVariantIdx);
  const [qty, setQty] = useState(1);
  const [activeMedia, setActiveMedia] = useState('');

  useEffect(() => {
    setVariantIdx(initialVariantIdx || 0);
    setQty(1);
    setActiveMedia(product?.image_url || '');
  }, [product, initialVariantIdx]);

  if (!product) return null;

  const variants = product.variants || [];
  const activeVariant = variants[variantIdx] || null;
  const price = activeVariant ? Number(activeVariant.price) : Number(product.price);
  const mrp = activeVariant ? Number(activeVariant.mrp || price) : Number(product.mrp);
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const mediaItems = [
    product.image_url,
    ...(product.gallery || []).filter((g) => g && g !== product.image_url)
  ];

  const isVideo = (url) => url?.toLowerCase().endsWith('.mp4');

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#1B0D0A]/70 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 20 }}
          className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#FDF8F0] rounded-3xl border border-[#C8922A]/40 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="sticky top-3 float-right mr-3 mt-3 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-[#6D1420] text-[#2A1810] hover:text-white flex items-center justify-center shadow-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="grid md:grid-cols-12 gap-6 p-5 sm:p-8">
            {/* Left Media Gallery */}
            <div className="md:col-span-5 space-y-3">
              <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-[#C8922A]/25 shadow-inner">
                {isVideo(activeMedia) ? (
                  <video src={activeMedia} controls autoPlay muted loop className="w-full h-full object-cover" />
                ) : (
                  <img src={activeMedia || product.image_url} alt={product.name} className="w-full h-full object-cover" />
                )}
              </div>

              {mediaItems.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {mediaItems.map((m, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveMedia(m)}
                      className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                        activeMedia === m ? 'border-[#6D1420] ring-2 ring-[#C8922A]/40' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      {isVideo(m) ? (
                        <div className="w-full h-full bg-[#6D1420] text-white text-[10px] font-bold flex items-center justify-center">
                          VIDEO
                        </div>
                      ) : (
                        <img src={m} alt="" className="w-full h-full object-cover" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Product Info */}
            <div className="md:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#1C4B33]/10 text-[#1C4B33] text-xs font-bold uppercase tracking-wider">
                  {product.category}
                </span>
                {product.badge && (
                  <span className="px-3 py-1 rounded-full bg-[#6D1420] text-[#F3D58D] text-xs font-bold">
                    {product.badge}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6D1420] bg-white px-2.5 py-1 rounded-full border border-[#C8922A]/30">
                  <Star className="w-3.5 h-3.5 fill-[#C8922A] text-[#C8922A]" />
                  {product.rating} ({product.reviews_count} reviews)
                </span>
              </div>

              <div>
                <h2 className="font-display text-3xl font-bold text-[#2A1810] leading-tight">
                  {product.name}
                </h2>
                {product.subtitle && (
                  <p className="text-sm font-semibold text-[#6D1420] mt-1">{product.subtitle}</p>
                )}
              </div>

              {/* Price */}
              <div className="flex items-baseline gap-3 bg-white p-3.5 rounded-2xl border border-[#C8922A]/25">
                <span className="text-3xl font-extrabold text-[#2A1810]">{formatINR(price)}</span>
                {mrp > price && (
                  <>
                    <span className="text-base text-[#8A7568] line-through">{formatINR(mrp)}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#1C4B33] text-white text-xs font-bold">
                      Save {discountPct}%
                    </span>
                  </>
                )}
                <span className="ml-auto text-xs font-semibold text-[#1C4B33]">In Stock • Ready to Ship</span>
              </div>

              <p className="text-sm text-[#4B362A] leading-relaxed">{product.description}</p>

              {/* Variant Selector */}
              {variants.length > 0 && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#5A4438] mb-2">
                    Select Pack / Variant
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {variants.map((v, idx) => (
                      <button
                        key={v.name}
                        type="button"
                        onClick={() => setVariantIdx(idx)}
                        className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                          idx === variantIdx
                            ? 'bg-[#6D1420] text-white border-[#6D1420] shadow-md'
                            : 'bg-white text-[#2A1810] border-[#C8922A]/35 hover:border-[#6D1420]'
                        }`}
                      >
                        {v.name} — {formatINR(v.price)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* What's Inside */}
              {product.contents?.length > 0 && (
                <div className="bg-white rounded-2xl p-4 border border-[#C8922A]/20">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6D1420] mb-2">
                    <Package className="w-4 h-4" />
                    What’s Included Inside
                  </div>
                  <ul className="grid sm:grid-cols-2 gap-1.5 text-xs text-[#3C281E]">
                    {product.contents.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C8922A] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Purity Benefits */}
              {product.benefits?.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-2">
                  {product.benefits.map((b, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs font-semibold text-[#1C4B33]">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1C4B33]" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quantity & CTA */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <div className="flex items-center bg-white border border-[#C8922A]/40 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-lg hover:bg-[#FAF2E4] flex items-center justify-center text-[#6D1420] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-extrabold text-sm">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(50, q + 1))}
                    className="w-9 h-9 rounded-lg hover:bg-[#FAF2E4] flex items-center justify-center text-[#6D1420] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, activeVariant, qty);
                    onClose();
                  }}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-bold text-sm border-2 border-[#6D1420] text-[#6D1420] hover:bg-[#6D1420]/5 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onBuyNow(product, activeVariant, qty);
                    onClose();
                  }}
                  className="flex-1 min-w-[160px] flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-bold text-sm bg-gradient-to-r from-[#6D1420] to-[#8C1B2A] text-white shadow-lg shadow-[#6D1420]/25 hover:from-[#4E0C15] hover:to-[#6D1420] transition-all cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-[#F3D58D] fill-[#F3D58D]" />
                  Buy Now • {formatINR(price * qty)}
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#5A4438]">
                <ShieldCheck className="w-4 h-4 text-[#1C4B33]" />
                <span>Order 5+ items for an automatic 10% Bulk Blessing Discount at checkout!</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
