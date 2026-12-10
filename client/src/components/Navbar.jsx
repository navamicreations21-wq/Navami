import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Search, PackageCheck, ShieldCheck, Menu, X, Sparkles, PhoneCall } from 'lucide-react';

export default function Navbar({
  cartCount,
  onOpenCart,
  onOpenTrack,
  onOpenAdmin,
  searchQuery,
  onSearchChange,
  settings
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40">
      {/* Top Conversion Bar */}
      <div className="bg-[#4E0C15] text-[#FDF8F0] text-xs sm:text-[13px] py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#F3D58D] shrink-0" />
            <span>
              Use code <strong className="text-[#F3D58D] underline decoration-dotted">SATVA10</strong> for 10% OFF • Free Delivery above ₹{settings?.free_shipping_threshold || 499}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-[#F3D58D]">
            <span>10% Automatic Discount on 5+ Bulk Items</span>
            <a
              href={`tel:${settings?.display_phone || '+917483493989'}`}
              className="flex items-center gap-1 hover:text-white transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              {settings?.display_phone || '+91 7483493989'}
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation */}
      <div className="bg-[#FDF8F0]/90 backdrop-blur-xl border-b border-[#C8922A]/25 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <a href="#top" className="flex items-center gap-3 group shrink-0">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden ring-2 ring-[#C8922A]/60 shadow-md group-hover:scale-105 transition-transform bg-white">
              <img
                src="/assets/brand/navami-logo-main.jpg"
                alt="Navami Creations Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#6D1420] leading-none">
                {settings?.store_name || 'Navami Satva'}
              </div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#1C4B33] font-semibold mt-0.5">
                By {settings?.legal_name || 'Navami Creations'}
              </div>
            </div>
          </a>

          {/* Flipkart-style Search Pill */}
          <div className="hidden lg:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#6D1420]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  const el = document.getElementById('shop');
                  if (el && e.target.value.length === 1) {
                    el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                placeholder="Search Arishina, Kumkuma, Lakshmi Potli, Satva Kit..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#C8922A]/35 text-sm text-[#2A1810] placeholder:text-[#2A1810]/45 focus:outline-none focus:ring-2 focus:ring-[#C8922A] shadow-inner"
              />
            </div>
          </div>

          {/* Nav Links & Actions */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-[#2A1810]">
            <a href="#shop" className="hover:text-[#6D1420] transition-colors">Shop</a>
            <a href="#reels" className="hover:text-[#6D1420] transition-colors">Purity Reels</a>
            <a href="#reviews" className="hover:text-[#6D1420] transition-colors">Reviews</a>
            <button
              type="button"
              onClick={onOpenTrack}
              className="flex items-center gap-1.5 text-[#1C4B33] hover:text-[#6D1420] transition-colors cursor-pointer"
            >
              <PackageCheck className="w-4 h-4" />
              Track Order
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-[#6D1420]/25 text-[#6D1420] hover:bg-[#6D1420]/10 transition-colors cursor-pointer"
              title="Store Admin Dashboard"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </button>
          </nav>

          {/* Bag & Mobile Menu */}
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-2 bg-[#6D1420] hover:bg-[#4E0C15] text-[#FDF8F0] px-4 py-2.5 rounded-full font-semibold text-sm shadow-lg shadow-[#6D1420]/20 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#F3D58D]" />
              <span className="hidden sm:inline">Bag</span>
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#F3D58D] text-[#4E0C15] text-xs font-extrabold"
                >
                  {cartCount}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-full border border-[#C8922A]/40 text-[#6D1420]"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-[#C8922A]/20 bg-[#FDF8F0] px-4 pb-4 space-y-3"
            >
              <div className="pt-3 relative">
                <Search className="w-4 h-4 text-[#6D1420]/60 absolute left-3.5 top-6" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search organic pooja items..."
                  className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                <a href="#shop" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-white border border-[#C8922A]/20 text-center">Shop Collection</a>
                <a href="#reels" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-white border border-[#C8922A]/20 text-center">Purity Reels</a>
                <button type="button" onClick={() => { setMobileMenuOpen(false); onOpenTrack(); }} className="p-2.5 rounded-xl bg-white border border-[#C8922A]/20 text-center text-[#1C4B33]">Track Order</button>
                <button type="button" onClick={() => { setMobileMenuOpen(false); onOpenAdmin(); }} className="p-2.5 rounded-xl bg-white border border-[#C8922A]/20 text-center text-[#6D1420]">Admin Portal</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
