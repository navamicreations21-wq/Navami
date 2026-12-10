import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  X,
  ShieldCheck,
  Truck,
  Smartphone,
  CreditCard,
  CheckCircle2,
  MapPin,
  Copy,
  Check,
  MessageCircle,
  Loader2,
  Sparkles
} from 'lucide-react';
import { apiFetch, formatINR, buildWhatsAppOrderLink } from '../lib/api';

const INDIAN_STATES = [
  'Karnataka',
  'Maharashtra',
  'Tamil Nadu',
  'Kerala',
  'Andhra Pradesh',
  'Telangana',
  'Goa',
  'Delhi',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
  'West Bengal',
  'Other'
];

export default function CheckoutModal({
  isOpen,
  onClose,
  cart,
  settings,
  couponCode,
  onOrderSuccess
}) {
  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('navami_customer_info') || '{}');
      return {
        customerName: saved.customerName || '',
        customerPhone: saved.customerPhone || '',
        customerEmail: saved.customerEmail || '',
        shippingAddress: saved.shippingAddress || '',
        city: saved.city || '',
        state: saved.state || 'Karnataka',
        pincode: saved.pincode || '',
        occasionNote: ''
      };
    } catch {
      return {
        customerName: '',
        customerPhone: '',
        customerEmail: '',
        shippingAddress: '',
        city: '',
        state: 'Karnataka',
        pincode: '',
        occasionNote: ''
      };
    }
  });

  const [paymentMethod, setPaymentMethod] = useState(
    settings?.razorpay_enabled ? 'RAZORPAY' : 'COD'
  );
  const [quote, setQuote] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [upiRef, setUpiRef] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (!isOpen || cart.length === 0) return;
    setError('');
    apiFetch('/api/cart/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((c) => ({
          productId: c.productId,
          variantName: c.variantName,
          quantity: c.quantity
        })),
        couponCode
      })
    })
      .then(setQuote)
      .catch((err) => setError(err.message));
  }, [isOpen, cart, couponCode]);

  if (!isOpen) return null;

  function celebrate() {
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#6D1420', '#C8922A', '#F3D58D', '#1C4B33']
    });
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      localStorage.setItem('navami_customer_info', JSON.stringify(form));

      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          paymentMethod,
          couponCode,
          items: cart.map((c) => ({
            productId: c.productId,
            variantName: c.variantName,
            quantity: c.quantity
          }))
        })
      });

      const createdOrder = res.order;

      if (paymentMethod === 'RAZORPAY') {
        if (!settings?.razorpay_enabled) {
          throw new Error('Razorpay is not activated yet. Please select Cash on Delivery or Instant UPI, or configure Razorpay keys in Admin Settings.');
        }

        const rzpData = await apiFetch('/api/razorpay/create-order', {
          method: 'POST',
          body: JSON.stringify({ orderNumber: createdOrder.order_number })
        });

        if (!window.Razorpay) {
          throw new Error('Razorpay checkout script failed to load. Please check internet connection.');
        }

        await new Promise((resolve, reject) => {
          const rzp = new window.Razorpay({
            key: rzpData.keyId,
            amount: rzpData.amount,
            currency: rzpData.currency,
            name: settings?.store_name || 'Navami Satva',
            description: `Order ${createdOrder.order_number}`,
            order_id: rzpData.razorpayOrderId,
            prefill: {
              name: form.customerName,
              email: form.customerEmail,
              contact: form.customerPhone
            },
            theme: { color: '#6D1420' },
            handler: async (response) => {
              try {
                const verifyRes = await apiFetch('/api/razorpay/verify', {
                  method: 'POST',
                  body: JSON.stringify({
                    orderNumber: createdOrder.order_number,
                    ...response
                  })
                });
                setConfirmedOrder(verifyRes.order);
                celebrate();
                onOrderSuccess();
                resolve();
              } catch (err) {
                reject(err);
              }
            },
            modal: {
              ondismiss: () => reject(new Error('Razorpay payment window closed before completion.'))
            }
          });
          rzp.open();
        });
      } else {
        setConfirmedOrder(createdOrder);
        celebrate();
        onOrderSuccess();
      }
    } catch (err) {
      setError(err.message || 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitUpiRef() {
    if (!upiRef.trim() || !confirmedOrder) return;
    try {
      const res = await apiFetch(`/api/orders/${confirmedOrder.order_number}/upi-reference`, {
        method: 'POST',
        body: JSON.stringify({ upiRef })
      });
      setConfirmedOrder(res.order);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleCopyUpi() {
    navigator.clipboard?.writeText(settings?.upi_id || '7483493989@upi');
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  }

  function handleCloseAll() {
    setConfirmedOrder(null);
    setError('');
    onClose();
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleCloseAll}
          className="absolute inset-0 bg-[#1B0D0A]/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl max-h-[93vh] overflow-y-auto bg-[#FDF8F0] rounded-3xl border border-[#C8922A]/40 shadow-2xl"
        >
          {/* Top Bar */}
          <div className="sticky top-0 z-20 px-6 py-4 bg-white/95 backdrop-blur border-b border-[#C8922A]/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#1C4B33]" />
              <h2 className="font-display text-2xl font-bold text-[#2A1810]">
                {confirmedOrder ? 'Order Confirmed!' : 'Express 30-Second Checkout'}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="w-9 h-9 rounded-full hover:bg-[#FAF2E4] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {confirmedOrder ? (
            <div className="p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 220 }}
                className="w-20 h-20 rounded-full bg-[#1C4B33] text-white mx-auto flex items-center justify-center shadow-xl"
              >
                <CheckCircle2 className="w-11 h-11 text-[#F3D58D]" />
              </motion.div>

              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF2E4] border border-[#C8922A]/40 text-xs font-bold text-[#6D1420] mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#C8922A]" />
                  Thank You for Supporting Navami Creations!
                </div>
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#2A1810]">
                  Namaste, {confirmedOrder.customer_name}!
                </h3>
                <p className="text-sm text-[#5A4438] mt-1">
                  Your order <strong className="text-[#6D1420]">{confirmedOrder.order_number}</strong> has been received and saved.
                </p>
              </div>

              {/* UPI Payment Box if UPI_INTENT chosen */}
              {confirmedOrder.payment_method === 'UPI_INTENT' && confirmedOrder.payment_status === 'PENDING' && (
                <div className="bg-white rounded-2xl p-5 border-2 border-[#C8922A] text-left space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm text-[#6D1420]">Complete Your Instant UPI Payment</div>
                    <div className="font-extrabold text-lg text-[#1C4B33]">{formatINR(confirmedOrder.total_amount)}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 bg-[#FDF8F0] p-3 rounded-xl border border-[#C8922A]/30">
                    <span className="text-xs font-semibold text-[#5A4438]">UPI ID:</span>
                    <code className="font-bold text-sm text-[#2A1810]">{settings?.upi_id || '7483493989@upi'}</code>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-[#C8922A]/40 cursor-pointer"
                    >
                      {copiedUpi ? <Check className="w-3.5 h-3.5 text-[#1C4B33]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(settings?.upi_id || '7483493989@upi')}&pn=${encodeURIComponent('Navami Creations')}&am=${confirmedOrder.total_amount}&cu=INR&tn=${encodeURIComponent(confirmedOrder.order_number)}`}
                    className="block w-full text-center py-2.5 rounded-xl bg-[#1C4B33] text-white font-bold text-sm"
                  >
                    Open GPay / PhonePe / Paytm App
                  </a>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={upiRef}
                      onChange={(e) => setUpiRef(e.target.value)}
                      placeholder="Optional: Paste 12-digit UPI Ref / UTR number"
                      className="flex-1 px-3 py-2 rounded-xl border border-[#C8922A]/35 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleSubmitUpiRef}
                      className="px-4 py-2 rounded-xl bg-[#6D1420] text-white text-xs font-bold cursor-pointer"
                    >
                      Save Ref
                    </button>
                  </div>
                </div>
              )}

              {/* Order Summary Card */}
              <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/25 text-left space-y-3">
                <div className="flex flex-wrap justify-between gap-2 text-xs text-[#5A4438] border-b border-[#C8922A]/15 pb-3">
                  <span>Order ID: <strong className="text-[#2A1810]">{confirmedOrder.order_number}</strong></span>
                  <span>Payment: <strong className="text-[#1C4B33]">{confirmedOrder.payment_method} ({confirmedOrder.payment_status})</strong></span>
                </div>
                <div className="space-y-2">
                  {(confirmedOrder.items || []).map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.product_name} {item.variant_name ? `(${item.variant_name})` : ''} × {item.quantity}
                      </span>
                      <span className="font-bold">{formatINR(item.line_total)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#C8922A]/15 flex justify-between font-extrabold text-base text-[#2A1810]">
                  <span>Total</span>
                  <span>{formatINR(confirmedOrder.total_amount)}</span>
                </div>
                <div className="text-xs text-[#5A4438] pt-1">
                  Delivering to: {confirmedOrder.shipping_address}, {confirmedOrder.city}, {confirmedOrder.state} - {confirmedOrder.pincode}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href={buildWhatsAppOrderLink(confirmedOrder, settings?.whatsapp_number)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#1C4B33] hover:bg-[#143725] text-white font-bold text-sm shadow-lg"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Order Update on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCloseAll}
                  className="px-6 py-3.5 rounded-full border-2 border-[#6D1420] text-[#6D1420] font-bold text-sm hover:bg-[#6D1420]/5 cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-6 p-5 sm:p-7">
              {/* Left Form */}
              <div className="lg:col-span-7 space-y-5">
                {error && (
                  <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-semibold">
                    {error}
                  </div>
                )}

                <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/25 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#6D1420]">
                    <MapPin className="w-4 h-4" />
                    <span>1. Delivery Address</span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">Full Name *</label>
                      <input
                        required
                        type="text"
                        value={form.customerName}
                        onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                        placeholder="e.g., Ananya Sharma"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">10-Digit Mobile / WhatsApp *</label>
                      <input
                        required
                        type="tel"
                        value={form.customerPhone}
                        onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                        placeholder="e.g., 9876543210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#5A4438] mb-1">House / Flat / Street Address *</label>
                    <textarea
                      required
                      rows={2}
                      value={form.shippingAddress}
                      onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                      placeholder="Flat No, Building, Street, Landmark"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">Pincode *</label>
                      <input
                        required
                        maxLength={6}
                        value={form.pincode}
                        onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                        placeholder="560070"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">City *</label>
                      <input
                        required
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Bengaluru"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">State *</label>
                      <select
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      >
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">Email (Optional for receipt)</label>
                      <input
                        type="email"
                        value={form.customerEmail}
                        onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5A4438] mb-1">Gift / Customisation Note</label>
                      <input
                        type="text"
                        value={form.occasionNote}
                        onChange={(e) => setForm({ ...form, occasionNote: e.target.value })}
                        placeholder="e.g., Housewarming gift message"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/25 space-y-3">
                  <div className="text-sm font-bold text-[#6D1420]">2. Choose Payment Method</div>

                  <div className="space-y-2.5">
                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        paymentMethod === 'COD' ? 'border-[#6D1420] bg-[#FDF8F0]' : 'border-[#C8922A]/25 hover:border-[#C8922A]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payMethod"
                        checked={paymentMethod === 'COD'}
                        onChange={() => setPaymentMethod('COD')}
                        className="mt-1 accent-[#6D1420]"
                      />
                      <Truck className="w-5 h-5 text-[#1C4B33] shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="font-bold text-sm text-[#2A1810]">Cash on Delivery (Pay at Doorstep)</div>
                        <div className="text-xs text-[#5A4438]">Fastest 1-click confirmation. Pay cash or UPI when parcel arrives.</div>
                      </div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#1C4B33] text-white">Popular</span>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        paymentMethod === 'UPI_INTENT' ? 'border-[#6D1420] bg-[#FDF8F0]' : 'border-[#C8922A]/25 hover:border-[#C8922A]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payMethod"
                        checked={paymentMethod === 'UPI_INTENT'}
                        onChange={() => setPaymentMethod('UPI_INTENT')}
                        className="mt-1 accent-[#6D1420]"
                      />
                      <Smartphone className="w-5 h-5 text-[#6D1420] shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="font-bold text-sm text-[#2A1810]">Instant UPI (GPay / PhonePe / Paytm)</div>
                        <div className="text-xs text-[#5A4438]">Pay directly to {settings?.upi_id || '7483493989@upi'} with zero extra fee.</div>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        paymentMethod === 'RAZORPAY' ? 'border-[#6D1420] bg-[#FDF8F0]' : 'border-[#C8922A]/25 hover:border-[#C8922A]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payMethod"
                        checked={paymentMethod === 'RAZORPAY'}
                        onChange={() => setPaymentMethod('RAZORPAY')}
                        className="mt-1 accent-[#6D1420]"
                      />
                      <CreditCard className="w-5 h-5 text-[#C8922A] shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#2A1810]">Razorpay (Cards / UPI / NetBanking)</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              settings?.razorpay_enabled
                                ? 'bg-[#1C4B33]/15 text-[#1C4B33]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {settings?.razorpay_enabled ? 'Live Gateway' : 'Connect in Admin'}
                          </span>
                        </div>
                        <div className="text-xs text-[#5A4438]">
                          {settings?.razorpay_enabled
                            ? '256-bit encrypted online checkout powered by Razorpay.'
                            : 'Ready to connect: Owner can add Razorpay Key ID & Secret in Admin → Settings.'}
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Right Summary */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/25 space-y-4 sticky top-20">
                  <h3 className="font-display text-2xl font-bold text-[#2A1810]">Order Summary</h3>

                  <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1">
                    {cart.map((item) => (
                      <div key={`${item.productId}-${item.variantName}`} className="flex items-center gap-3 text-xs">
                        <img src={item.imageUrl} alt="" className="w-12 h-12 rounded-xl object-cover bg-[#FAF2E4]" />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-[#2A1810] truncate">{item.productName}</div>
                          <div className="text-[#5A4438] truncate">
                            {item.variantName} × {item.quantity}
                          </div>
                        </div>
                        <div className="font-extrabold text-[#2A1810]">{formatINR(item.unitPrice * item.quantity)}</div>
                      </div>
                    ))}
                  </div>

                  {quote && (
                    <div className="pt-3 border-t border-[#C8922A]/20 space-y-2 text-sm">
                      <div className="flex justify-between text-[#5A4438]">
                        <span>Subtotal ({quote.totalQty} items)</span>
                        <span>{formatINR(quote.subtotal)}</span>
                      </div>
                      {quote.discountAmount > 0 && (
                        <div className="flex justify-between text-[#1C4B33] font-bold">
                          <span>{quote.appliedDiscountLabel}</span>
                          <span>−{formatINR(quote.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#5A4438]">
                        <span>Courier Charges</span>
                        <span className={quote.shippingFee === 0 ? 'text-[#1C4B33] font-bold' : ''}>
                          {quote.shippingFee === 0 ? 'FREE' : formatINR(quote.shippingFee)}
                        </span>
                      </div>
                      <div className="flex justify-between text-lg font-extrabold text-[#2A1810] pt-2 border-t border-[#C8922A]/20">
                        <span>Total Payable</span>
                        <span className="text-[#6D1420]">{formatINR(quote.totalAmount)}</span>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !quote}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#6D1420] to-[#8C1B2A] hover:from-[#4E0C15] hover:to-[#6D1420] text-white font-extrabold text-base shadow-xl shadow-[#6D1420]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Confirming Order...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-[#F3D58D]" />
                        Place Order • {formatINR(quote?.totalAmount || 0)}
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-center text-[#5A4438]">
                    100% Pure Organic Guarantee • Handwritten Thank You Note included in every box.
                  </p>
                </div>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
