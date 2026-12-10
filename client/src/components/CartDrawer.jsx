import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingBag, Trash2, Plus, Minus, Truck, Tag, Sparkles, ArrowRight, Gift } from 'lucide-react';
import { formatINR } from '../lib/api';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  products,
  settings,
  couponCode,
  onCouponChange,
  onUpdateQty,
  onRemoveItem,
  onAddUpsell,
  onProceedCheckout
}) {
  const freeThreshold = Number(settings?.free_shipping_threshold || 499);
  const shippingFeeBase = Number(settings?.shipping_fee || 49);
  const bulkMin = Number(settings?.bulk_discount_min_qty || 5);
  const bulkPct = Number(settings?.bulk_discount_percent || 10);
  const welcomeCode = (settings?.welcome_coupon_code || 'SATVA10').toUpperCase();
  const welcomePct = Number(settings?.welcome_coupon_percent || 10);

  const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

  let discountPct = 0;
  let discountLabel = '';
  if (totalQty >= bulkMin) {
    discountPct = bulkPct;
    discountLabel = `Bulk Blessing (${bulkPct}% Off)`;
  } else if (couponCode.trim().toUpperCase() === welcomeCode && subtotal > 0) {
    discountPct = welcomePct;
    discountLabel = `${welcomeCode} Applied (${welcomePct}% Off)`;
  }

  const discountAmount = Math.round((subtotal * discountPct) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= freeThreshold || afterDiscount === 0 ? 0 : shippingFeeBase;
  const finalTotal = afterDiscount + shippingFee;

  const remainingForFreeShip = Math.max(0, freeThreshold - afterDiscount);
  const freeShipProgress = Math.min(100, Math.round((afterDiscount / freeThreshold) * 100));

  // Suggest up to 2 inexpensive add-ons not currently in cart
  const cartIds = new Set(cart.map((c) => c.productId));
  const upsells = products
    .filter((p) => !cartIds.has(p.id) && p.price <= 250)
    .slice(0, 2);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1B0D0A]/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative w-full max-w-md bg-[#FDF8F0] h-full shadow-2xl flex flex-col border-l border-[#C8922A]/40"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-[#C8922A]/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#6D1420] text-[#F3D58D] flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#2A1810] leading-none">Your Sacred Bag</h2>
                  <p className="text-xs text-[#5A4438] mt-0.5">{totalQty} {totalQty === 1 ? 'item' : 'items'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-[#FAF2E4] flex items-center justify-center text-[#2A1810] cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping & Bulk Progress */}
            {cart.length > 0 && (
              <div className="px-5 py-3 bg-[#FAF2E4] border-b border-[#C8922A]/20 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-[#1C4B33]">
                    <Truck className="w-4 h-4" />
                    {remainingForFreeShip === 0
                      ? '🎉 Unlocked FREE Pan-India Delivery!'
                      : `Add ${formatINR(remainingForFreeShip)} more for FREE Delivery`}
                  </span>
                  <span className="text-[#6D1420]">{freeShipProgress}%</span>
                </div>
                <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[#C8922A]/25">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${freeShipProgress}%` }}
                    className="h-full bg-gradient-to-r from-[#1C4B33] to-[#C8922A] rounded-full"
                  />
                </div>
                {totalQty < bulkMin ? (
                  <div className="text-[11px] text-[#6D1420] font-semibold flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5 text-[#C8922A]" />
                    Add {bulkMin - totalQty} more item{bulkMin - totalQty > 1 ? 's' : ''} to unlock automatic {bulkPct}% Bulk Discount!
                  </div>
                ) : (
                  <div className="text-[11px] text-[#1C4B33] font-bold">
                    ✨ {bulkPct}% Bulk Blessing Discount unlocked!
                  </div>
                )}
              </div>
            )}

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-14 space-y-4">
                  <div className="w-20 h-20 rounded-full bg-[#FAF2E4] border border-[#C8922A]/30 mx-auto flex items-center justify-center text-[#6D1420]">
                    <ShoppingBag className="w-9 h-9" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#2A1810]">Your bag is empty</h3>
                    <p className="text-sm text-[#5A4438] mt-1">
                      Explore pure organic Arishina, Kumkuma, Lakshmi Potlis &amp; Sacred Pooja Kits.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-3 rounded-full bg-[#6D1420] text-white font-bold text-sm shadow cursor-pointer"
                  >
                    Browse Sacred Essentials
                  </button>
                </div>
              ) : (
                <>
                  {cart.map((item) => (
                    <div
                      key={`${item.productId}-${item.variantName}`}
                      className="bg-white rounded-2xl p-3.5 border border-[#C8922A]/25 shadow-sm flex gap-3.5"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#FAF2E4]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-[#2A1810] leading-snug truncate">
                              {item.productName}
                            </h4>
                            {item.variantName && (
                              <p className="text-[11px] font-semibold text-[#6D1420] mt-0.5 truncate">
                                {item.variantName}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.variantName)}
                            className="text-[#8A7568] hover:text-red-600 p-1 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center bg-[#FDF8F0] border border-[#C8922A]/30 rounded-lg">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.variantName, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#6D1420] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-extrabold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.variantName, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#6D1420] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="font-extrabold text-sm text-[#2A1810]">
                            {formatINR(item.unitPrice * item.quantity)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* 1-Click Coupon Box */}
                  <div className="bg-white rounded-2xl p-3.5 border border-[#C8922A]/25 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#6D1420]">
                      <span className="flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5" />
                        Promo Code
                      </span>
                      {couponCode.trim().toUpperCase() !== welcomeCode && totalQty < bulkMin && (
                        <button
                          type="button"
                          onClick={() => onCouponChange(welcomeCode)}
                          className="text-[#1C4B33] underline cursor-pointer"
                        >
                          Tap to apply {welcomeCode} ({welcomePct}% off)
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => onCouponChange(e.target.value.toUpperCase())}
                        placeholder={`Enter ${welcomeCode}`}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#C8922A]/30 text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                      {couponCode && (
                        <button
                          type="button"
                          onClick={() => onCouponChange('')}
                          className="px-3 py-2 rounded-xl text-xs font-bold text-[#6D1420] bg-[#FAF2E4] cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {discountLabel && (
                      <div className="text-xs font-bold text-[#1C4B33]">✓ {discountLabel} — You save {formatINR(discountAmount)}!</div>
                    )}
                  </div>

                  {/* Quick Upsells */}
                  {upsells.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#5A4438] mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C8922A]" />
                        Complete Your Daily Pooja
                      </div>
                      <div className="space-y-2">
                        {upsells.map((u) => (
                          <div
                            key={u.id}
                            className="bg-white/90 rounded-2xl p-2.5 border border-[#C8922A]/20 flex items-center gap-3"
                          >
                            <img src={u.image_url} alt={u.name} className="w-12 h-12 rounded-xl object-cover" />
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold text-[#2A1810] truncate">{u.name}</div>
                              <div className="text-xs font-extrabold text-[#6D1420]">{formatINR(u.price)}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onAddUpsell(u)}
                              className="px-3 py-1.5 rounded-xl bg-[#1C4B33] text-white text-xs font-bold hover:bg-[#143725] cursor-pointer"
                            >
                              + Add
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Totals & Checkout CTA */}
            {cart.length > 0 && (
              <div className="p-5 bg-white border-t border-[#C8922A]/25 space-y-3 shadow-[0_-8px_30px_rgba(0,0,0,0.06)]">
                <div className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between text-[#5A4438]">
                    <span>Subtotal</span>
                    <span className="font-semibold">{formatINR(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#1C4B33] font-bold">
                      <span>{discountLabel}</span>
                      <span>−{formatINR(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5A4438]">
                    <span>Shipping</span>
                    <span className={shippingFee === 0 ? 'text-[#1C4B33] font-bold' : 'font-semibold'}>
                      {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#2A1810] pt-1.5 border-t border-[#C8922A]/20">
                    <span>Total Payable</span>
                    <span>{formatINR(finalTotal)}</span>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={onProceedCheckout}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#6D1420] to-[#8C1B2A] hover:from-[#4E0C15] hover:to-[#6D1420] text-white font-extrabold text-sm sm:text-base shadow-xl shadow-[#6D1420]/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Express Checkout</span>
                  <ArrowRight className="w-5 h-5 text-[#F3D58D]" />
                </motion.button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
