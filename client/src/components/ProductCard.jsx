import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, ShoppingBag, Zap, Eye, Check } from 'lucide-react';
import { formatINR } from '../lib/api';

export default function ProductCard({ product, index, onQuickView, onAddToCart, onBuyNow }) {
  const variants = product.variants || [];
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const activeVariant = variants[selectedVariantIdx] || null;
  const displayPrice = activeVariant ? Number(activeVariant.price) : Number(product.price);
  const displayMrp = activeVariant ? Number(activeVariant.mrp || displayPrice) : Number(product.mrp);
  const discountPct = displayMrp > displayPrice ? Math.round(((displayMrp - displayPrice) / displayMrp) * 100) : 0;

  function handleAdd(e) {
    e.stopPropagation();
    onAddToCart(product, activeVariant, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }

  function handleBuy(e) {
    e.stopPropagation();
    onBuyNow(product, activeVariant, 1);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.06, 0.3) }}
      whileHover={{ y: -5 }}
      className="group bg-white rounded-3xl border border-[#C8922A]/25 hover:border-[#C8922A]/70 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
    >
      {/* Image Container */}
      <div
        onClick={() => onQuickView(product, selectedVariantIdx)}
        className="relative aspect-square bg-[#FAF2E4] overflow-hidden cursor-pointer"
      >
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          {product.badge && (
            <span className="px-2.5 py-1 rounded-full bg-[#6D1420]/95 text-[#F3D58D] text-[11px] font-bold shadow">
              {product.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span className="ml-auto px-2.5 py-1 rounded-full bg-[#1C4B33] text-white text-[11px] font-extrabold shadow">
              {discountPct}% OFF
            </span>
          )}
        </div>

        {/* Hover Quick View Pill */}
        <div className="absolute inset-x-0 bottom-3 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2A1810]/85 text-white text-xs font-semibold backdrop-blur-sm shadow-lg">
            <Eye className="w-3.5 h-3.5 text-[#F3D58D]" />
            Quick View &amp; Benefits
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        {/* Category & Rating */}
        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
          <span className="font-bold uppercase tracking-wider text-[#1C4B33]">{product.category}</span>
          <span className="inline-flex items-center gap-1 bg-[#FAF2E4] text-[#6D1420] px-2 py-0.5 rounded-full font-bold">
            <Star className="w-3 h-3 fill-[#C8922A] text-[#C8922A]" />
            {Number(product.rating || 4.9).toFixed(1)}
            <span className="text-[#5A4438] font-normal">({product.reviews_count})</span>
          </span>
        </div>

        <h3
          onClick={() => onQuickView(product, selectedVariantIdx)}
          className="font-display text-xl font-bold text-[#2A1810] leading-snug cursor-pointer group-hover:text-[#6D1420] transition-colors line-clamp-2"
        >
          {product.name}
        </h3>
        <p className="text-xs text-[#5A4438] mt-1 line-clamp-2 leading-relaxed">
          {product.short_description}
        </p>

        {/* Interactive Variant Pills */}
        {variants.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {variants.map((v, idx) => (
              <button
                key={v.name}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedVariantIdx(idx);
                }}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  idx === selectedVariantIdx
                    ? 'bg-[#6D1420] text-white border-[#6D1420] shadow-sm'
                    : 'bg-[#FDF8F0] text-[#4B362A] border-[#C8922A]/30 hover:border-[#6D1420]/50'
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        )}

        {/* Price + Urgency */}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#2A1810]">{formatINR(displayPrice)}</span>
              {displayMrp > displayPrice && (
                <span className="text-sm text-[#8A7568] line-through">{formatINR(displayMrp)}</span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-[#1C4B33]">
              {product.sold_count}+ bought
            </span>
          </div>

          {/* Dual Flipkart-style CTA Buttons */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleAdd}
              disabled={product.stock <= 0}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm border transition-all cursor-pointer ${
                justAdded
                  ? 'bg-[#1C4B33] text-white border-[#1C4B33]'
                  : 'bg-[#FDF8F0] hover:bg-[#F3D58D]/30 text-[#6D1420] border-[#6D1420]/30'
              }`}
            >
              {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>{justAdded ? 'Added!' : 'Add to Bag'}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleBuy}
              disabled={product.stock <= 0}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-[#6D1420] to-[#8C1B2A] hover:from-[#4E0C15] hover:to-[#6D1420] text-[#FDF8F0] shadow-md shadow-[#6D1420]/20 transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4 text-[#F3D58D] fill-[#F3D58D]" />
              <span>Buy Now</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
