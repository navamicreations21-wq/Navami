import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Leaf,
  HeartHandshake,
  Award,
  MapPin,
  Mail,
  Phone,
  MessageCircle,
  ShoppingBag,
  ArrowRight,
  Gift,
  SlidersHorizontal
} from 'lucide-react';
import { apiFetch, formatINR } from './lib/api';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import VideoReelsSection from './components/VideoReelsSection';
import TestimonialsSection from './components/TestimonialsSection';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import TrackOrderModal from './components/TrackOrderModal';
import AdminPortal from './components/AdminPortal';

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.hash === '#admin' || window.location.pathname === '/admin'
  );
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({});
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  // Storefront Filter State
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Cart & Modals
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('navami_satva_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [couponCode, setCouponCode] = useState('SATVA10');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [quickViewData, setQuickViewData] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  async function loadStorefront() {
    try {
      const data = await apiFetch('/api/storefront');
      setSettings(data.settings || {});
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setTestimonials(data.testimonials || []);
    } catch (err) {
      console.error('Failed to load storefront:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStorefront();
    const onHash = () => setIsAdminRoute(window.location.hash === '#admin' || window.location.pathname === '/admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    localStorage.setItem('navami_satva_cart', JSON.stringify(cart));
  }, [cart]);

  function notify(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
  }

  function addToCart(product, variant = null, qty = 1, openDrawer = false) {
    const activeVar = variant || product.variants?.[0] || null;
    const variantName = activeVar ? activeVar.name : '';
    const unitPrice = activeVar ? Number(activeVar.price) : Number(product.price);

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.variantName === variantName);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          variantName,
          unitPrice,
          quantity: qty,
          imageUrl: product.image_url
        }
      ];
    });

    if (openDrawer) {
      setCartOpen(true);
    } else {
      notify(`Added ${product.name} to Sacred Bag`);
    }
  }

  function buyNowExpress(product, variant = null, qty = 1) {
    addToCart(product, variant, qty, false);
    setCartOpen(false);
    setCheckoutOpen(true);
  }

  function updateQty(productId, variantName, nextQty) {
    if (nextQty <= 0) {
      removeItem(productId, variantName);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId && i.variantName === variantName ? { ...i, quantity: nextQty } : i
      )
    );
  }

  function removeItem(productId, variantName) {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantName === variantName)));
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.is_featured);
    return feat.length ? feat : products;
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle?.toLowerCase().includes(q) ||
          p.short_description?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'popular') list.sort((a, b) => b.sold_count - a.sold_count);
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  if (isAdminRoute) {
    return (
      <AdminPortal
        onExit={() => {
          window.location.hash = '';
          setIsAdminRoute(false);
        }}
        onStoreUpdated={loadStorefront}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF8F0]">
      {/* Quick Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1C4B33] text-white px-5 py-2.5 rounded-full shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2 border border-[#F3D58D]/40"
          >
            <Sparkles className="w-4 h-4 text-[#F3D58D]" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenTrack={() => setTrackOpen(true)}
        onOpenAdmin={() => {
          window.location.hash = '#admin';
          setIsAdminRoute(true);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        settings={settings}
      />

      <main className="flex-1">
        <HeroSection
          featuredProducts={featuredProducts}
          onSelectProduct={(p) => setQuickViewData({ product: p, variantIdx: 0 })}
          onBuyNow={(p, v) => buyNowExpress(p, v, 1)}
        />

        {/* SHOP CATALOG SECTION */}
        <section id="shop" className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#1C4B33] mb-1.5">
                <Leaf className="w-4 h-4" />
                Pure Organic Collection
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#2A1810]">
                Shop Sacred Pooja &amp; Gift Essentials
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#6D1420]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#C8922A]/35 text-xs sm:text-sm font-bold text-[#2A1810] focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="popular">Sort: Most Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-7">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#6D1420] text-[#F3D58D] shadow-md shadow-[#6D1420]/20'
                    : 'bg-white text-[#4B362A] border border-[#C8922A]/30 hover:border-[#6D1420]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-96 rounded-3xl bg-white/70 animate-pulse border border-[#C8922A]/20" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#C8922A]/30 space-y-3">
              <p className="font-display text-2xl font-bold text-[#2A1810]">No matching organic items found</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 rounded-full bg-[#6D1420] text-white text-xs font-bold cursor-pointer"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  onQuickView={(p, variantIdx) => setQuickViewData({ product: p, variantIdx })}
                  onAddToCart={(p, v, q) => addToCart(p, v, q, false)}
                  onBuyNow={(p, v, q) => buyNowExpress(p, v, q)}
                />
              ))}
            </div>
          )}
        </section>

        {/* BULK & OCCASION GIFTING BANNER */}
        <section className="py-10 px-4 sm:px-6 max-w-7xl mx-auto">
          <div className="rounded-[2rem] bg-gradient-to-r from-[#1C4B33] via-[#173E2A] to-[#265B3F] text-white p-7 sm:p-10 shadow-2xl border border-[#C8922A]/40 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3D58D]/20 text-[#F3D58D] text-xs font-bold">
                <Gift className="w-4 h-4" />
                Weddings • Housewarmings • Corporate &amp; Festival Return Gifts
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                Your Budget, Our Creativity! Customised Bulk Orders Get 10% OFF
              </h2>
              <p className="text-sm text-white/85 max-w-2xl">
                Ordering 5+ sets? Add 5 or more items to your bag for an automatic 10% discount, or chat with us directly for custom name tags, ribbon colours, and bulk pricing.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3">
              <a
                href={`https://wa.me/${settings?.whatsapp_number || '917483493989'}?text=${encodeURIComponent(
                  'Namaste Navami Creations! I would like to enquire about Bulk / Customised Gift Orders.'
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F3D58D] hover:bg-white text-[#1C4B33] font-extrabold text-sm shadow-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp for Custom Quote
              </a>
            </div>
          </div>
        </section>

        {/* VIDEO REELS SECTION */}
        <VideoReelsSection
          products={products}
          onBuyProductBySlug={(prod) => setQuickViewData({ product: prod, variantIdx: 0 })}
        />

        {/* BRAND HERITAGE & THANK YOU TOUCH */}
        <section className="py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="relative max-w-sm mx-auto">
                <div className="absolute -inset-3 rounded-full bg-[#C8922A]/25 blur-2xl" />
                <img
                  src="/assets/brand/navami-thank-you.jpg"
                  alt="Navami Creations Thank You Seal"
                  className="relative w-full rounded-full shadow-2xl border-4 border-[#C8922A]/60 animate-float-slow"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#6D1420]">
                <HeartHandshake className="w-4 h-4" />
                Spreading Tradition, One Gift at a Time
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#2A1810]">
                Rooted in Kumta Heritage, Crafted for Modern Homes
              </h2>
              <p className="text-sm sm:text-base text-[#4B362A] leading-relaxed">
                Every jar of Arishina, Kumkuma, Chandana, and Vibhuti from <strong>Navami Creations</strong> is crafted in small batches at our Kumta unit—preserving traditional purity without harsh chemicals, artificial colours, or synthetic fragrances. Every parcel leaves our Bengaluru studio with a personal handwritten thank-you note.
              </p>
              <div className="grid sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-white p-4 rounded-2xl border border-[#C8922A]/25">
                  <Award className="w-6 h-6 text-[#C8922A] mb-2" />
                  <div className="font-bold text-sm">Small-Batch Fresh</div>
                  <div className="text-xs text-[#5A4438] mt-0.5">Milled &amp; packed fresh for lasting natural aroma.</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-[#C8922A]/25">
                  <Leaf className="w-6 h-6 text-[#1C4B33] mb-2" />
                  <div className="font-bold text-sm">Eco-Conscious Jars</div>
                  <div className="text-xs text-[#5A4438] mt-0.5">Reusable glass jars &amp; breathable cotton potlis.</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-[#C8922A]/25">
                  <HeartHandshake className="w-6 h-6 text-[#6D1420] mb-2" />
                  <div className="font-bold text-sm">Personal Touch</div>
                  <div className="text-xs text-[#5A4438] mt-0.5">Customised for your budget &amp; occasion.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CUSTOMER TESTIMONIALS */}
        <TestimonialsSection testimonials={testimonials} />
      </main>

      {/* FOOTER */}
      <footer className="bg-[#2A1810] text-[#FDF8F0] pt-14 pb-24 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/assets/brand/navami-logo-main.jpg"
                alt="Navami Satva"
                className="w-12 h-12 rounded-full object-cover ring-2 ring-[#C8922A]"
              />
              <div>
                <div className="font-display text-2xl font-bold text-[#F3D58D]">
                  {settings?.store_name || 'Navami Satva'}
                </div>
                <div className="text-xs text-white/70">Sole Proprietor: {settings?.legal_name || 'Navami Creations'}</div>
              </div>
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              Pure organic pooja essentials, sacred kits, and thoughtful gifts for every occasion. Tradition, devotion, and chemical-free purity delivered across India.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs text-white/80">
            <div className="font-bold text-sm text-[#F3D58D] mb-1">Our Locations</div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#F3D58D] shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Manufacturing Unit:</strong> {settings?.manufacturing_address}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#F3D58D] shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Bengaluru Office:</strong> {settings?.office_address}
              </div>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs text-white/80">
            <div className="font-bold text-sm text-[#F3D58D] mb-1">Orders &amp; Support</div>
            <a href={`tel:${settings?.display_phone}`} className="flex items-center gap-2 hover:text-[#F3D58D]">
              <Phone className="w-4 h-4 text-[#F3D58D]" />
              {settings?.display_phone || '+91 7483493989'}
            </a>
            <a href={`mailto:${settings?.email}`} className="flex items-center gap-2 hover:text-[#F3D58D]">
              <Mail className="w-4 h-4 text-[#F3D58D]" />
              {settings?.email || 'navamicreations21@gmail.com'}
            </a>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTrackOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                Track Order
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.hash = '#admin';
                  setIsAdminRoute(true);
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#6D1420] hover:bg-[#8C1B2A] text-xs font-bold text-[#F3D58D] cursor-pointer"
              >
                Admin Login
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/55">
          <span>© {new Date().getFullYear()} {settings?.legal_name || 'Navami Creations'} ({settings?.store_name || 'Navami Satva'}). All rights reserved.</span>
          <span>Payments: COD • UPI • Razorpay Ready</span>
        </div>
      </footer>

      {/* Flipkart-Style Sticky Bottom Bag Bar when items in cart */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && !checkoutOpen && (
          <motion.div
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 z-40 sm:w-96"
          >
            <div className="bg-[#4E0C15] text-white rounded-2xl p-3.5 shadow-2xl border border-[#C8922A]/60 flex items-center justify-between gap-3">
              <div onClick={() => setCartOpen(true)} className="cursor-pointer">
                <div className="text-xs text-[#F3D58D] font-bold flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {cartCount} {cartCount === 1 ? 'Item' : 'Items'} in Bag
                </div>
                <div className="font-extrabold text-base">{formatINR(cartSubtotal)}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                >
                  View Bag
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#F3D58D] hover:bg-white text-[#4E0C15] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  Checkout <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals & Drawers */}
      <ProductModal
        product={quickViewData?.product}
        initialVariantIdx={quickViewData?.variantIdx || 0}
        onClose={() => setQuickViewData(null)}
        onAddToCart={(p, v, q) => addToCart(p, v, q, true)}
        onBuyNow={(p, v, q) => buyNowExpress(p, v, q)}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        settings={settings}
        couponCode={couponCode}
        onCouponChange={setCouponCode}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        onAddUpsell={(prod) => addToCart(prod, prod.variants?.[0], 1, false)}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        settings={settings}
        couponCode={couponCode}
        onOrderSuccess={() => {
          setCart([]);
          loadStorefront();
        }}
      />

      <TrackOrderModal isOpen={trackOpen} onClose={() => setTrackOpen(false)} />
    </div>
  );
}
