import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, PackageCheck, Search, CheckCircle2, Truck, Package, Clock } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';

const STEPS = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'];

export default function TrackOrderModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    setOrders([]);
    try {
      const val = query.trim();
      const param = val.toUpperCase().startsWith('NS-')
        ? `orderNumber=${encodeURIComponent(val)}`
        : `phone=${encodeURIComponent(val)}`;
      const data = await apiFetch(`/api/orders/track?${param}`);
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#1B0D0A]/70 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#FDF8F0] rounded-3xl border border-[#C8922A]/40 shadow-2xl p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <PackageCheck className="w-6 h-6 text-[#6D1420]" />
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2A1810]">Track Your Order</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2 mb-5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6D1420]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Order ID (e.g. NS-2026-...) or 10-digit Mobile Number"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#C8922A]/35 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-3 rounded-xl bg-[#6D1420] text-white font-bold text-sm hover:bg-[#4E0C15] cursor-pointer"
            >
              {loading ? 'Searching...' : 'Track'}
            </button>
          </form>

          {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">{error}</div>}

          <div className="space-y-4">
            {orders.map((order) => {
              const currentIdx = STEPS.indexOf(order.order_status);
              return (
                <div key={order.id} className="bg-white rounded-2xl p-5 border border-[#C8922A]/30 space-y-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-base text-[#6D1420]">{order.order_number}</div>
                      <div className="text-xs text-[#5A4438]">
                        Placed on {new Date(order.created_at + 'Z').toLocaleDateString('en-IN')} • {formatINR(order.total_amount)}
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#1C4B33]/10 text-[#1C4B33] text-xs font-extrabold">
                      {order.order_status}
                    </span>
                  </div>

                  {order.order_status !== 'CANCELLED' && (
                    <div className="grid grid-cols-5 gap-1 pt-2">
                      {STEPS.map((step, idx) => {
                        const done = idx <= currentIdx;
                        return (
                          <div key={step} className="text-center">
                            <div
                              className={`mx-auto w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                done ? 'bg-[#1C4B33] text-white' : 'bg-[#FAF2E4] text-[#8A7568]'
                              }`}
                            >
                              {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </div>
                            <div className={`text-[10px] mt-1 font-bold ${done ? 'text-[#1C4B33]' : 'text-[#8A7568]'}`}>
                              {step}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {order.tracking_id && (
                    <div className="p-3 rounded-xl bg-[#FDF8F0] border border-[#C8922A]/30 text-xs flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#6D1420]" />
                      <span>Courier Tracking ID: <strong>{order.tracking_id}</strong></span>
                    </div>
                  )}

                  <div className="border-t border-[#C8922A]/15 pt-3 space-y-1.5 text-xs">
                    {(order.items || []).map((i) => (
                      <div key={i.id} className="flex justify-between">
                        <span>{i.product_name} {i.variant_name ? `(${i.variant_name})` : ''} × {i.quantity}</span>
                        <span className="font-bold">{formatINR(i.line_total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
