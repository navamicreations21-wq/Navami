import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  LogOut,
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Search,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  AlertTriangle,
  ExternalLink,
  X
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';

const EMPTY_PRODUCT = {
  name: '',
  subtitle: '',
  category: 'Daily Pooja',
  badge: '',
  price: 200,
  mrp: 260,
  stock: 50,
  short_description: '',
  description: '',
  image_url: '/assets/products/3493.png',
  video_url: '',
  benefitsText: '100% Organic & Chemical-Free\nHandmade in Small Batches',
  contentsText: '',
  variants: [{ name: 'Standard Pack', price: 200, mrp: 260, stock: 50 }],
  is_featured: true,
  is_active: true
};

export default function AdminPortal({ onExit, onStoreUpdated }) {
  const [token, setToken] = useState(() => localStorage.getItem('navami_admin_token') || '');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  // Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [editingOrder, setEditingOrder] = useState(null);

  // Product Form Modal
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [uploadingImage, setUploadingImage] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAllAdminData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [dash, ord, prod, sett] = await Promise.all([
        apiFetch('/api/admin/dashboard'),
        apiFetch('/api/admin/orders'),
        apiFetch('/api/admin/products'),
        apiFetch('/api/admin/settings')
      ]);
      setDashboard(dash);
      setOrders(ord);
      setProducts(prod);
      setSettings(sett);
    } catch (err) {
      if (err.message.toLowerCase().includes('unauthorized')) {
        localStorage.removeItem('navami_admin_token');
        setToken('');
      } else {
        showToast(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const data = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password })
      });
      localStorage.setItem('navami_admin_token', data.token);
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setLoginError(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem('navami_admin_token');
    setToken('');
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
      setProductForm((prev) => ({ ...prev, image_url: data.url }));
      showToast('Product photo uploaded!');
    } catch (err) {
      showToast(err.message);
    } finally {
      setUploadingImage(false);
    }
  }

  function openNewProductModal() {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT);
    setProductFormOpen(true);
  }

  function openEditProductModal(p) {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name,
      subtitle: p.subtitle || '',
      category: p.category,
      badge: p.badge || '',
      price: p.price,
      mrp: p.mrp,
      stock: p.stock,
      short_description: p.short_description,
      description: p.description,
      image_url: p.image_url,
      video_url: p.video_url || '',
      benefitsText: (p.benefits || []).join('\n'),
      contentsText: (p.contents || []).join('\n'),
      variants: p.variants?.length ? p.variants : [{ name: 'Standard Pack', price: p.price, mrp: p.mrp, stock: p.stock }],
      is_featured: Boolean(p.is_featured),
      is_active: Boolean(p.is_active)
    });
    setProductFormOpen(true);
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    const payload = {
      name: productForm.name,
      subtitle: productForm.subtitle,
      category: productForm.category,
      badge: productForm.badge,
      price: Number(productForm.price),
      mrp: Number(productForm.mrp),
      stock: Number(productForm.stock),
      short_description: productForm.short_description,
      description: productForm.description || productForm.short_description,
      image_url: productForm.image_url,
      video_url: productForm.video_url,
      benefits: productForm.benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
      contents: productForm.contentsText.split('\n').map((s) => s.trim()).filter(Boolean),
      variants: productForm.variants
        .filter((v) => v.name.trim())
        .map((v) => ({
          name: v.name.trim(),
          price: Number(v.price) || Number(productForm.price),
          mrp: Number(v.mrp) || Number(productForm.mrp),
          stock: Number(v.stock) || 25
        })),
      is_featured: productForm.is_featured,
      is_active: productForm.is_active
    };

    try {
      if (editingProductId) {
        await apiFetch(`/api/admin/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showToast('Product updated successfully!');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showToast('New product added to store!');
      }
      setProductFormOpen(false);
      await loadAllAdminData();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDeleteProduct(id, name) {
    if (!window.confirm(`Delete "${name}" from your catalog?`)) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      showToast('Product deleted.');
      await loadAllAdminData();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSaveOrderUpdate(e) {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      await apiFetch(`/api/admin/orders/${editingOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          order_status: editingOrder.order_status,
          payment_status: editingOrder.payment_status,
          tracking_id: editingOrder.tracking_id,
          admin_notes: editingOrder.admin_notes
        })
      });
      showToast(`Order ${editingOrder.order_number} updated!`);
      setEditingOrder(null);
      await loadAllAdminData();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      showToast('Store & Razorpay settings saved!');
      await loadAllAdminData();
      onStoreUpdated?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#FDF8F0] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-3xl border border-[#C8922A]/40 shadow-2xl p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full overflow-hidden mx-auto ring-2 ring-[#C8922A]">
              <img src="/assets/brand/navami-logo-main.jpg" alt="" className="w-full h-full object-cover" />
            </div>
            <h1 className="font-display text-3xl font-bold text-[#6D1420]">Navami Satva Admin</h1>
            <p className="text-xs text-[#5A4438]">Manage products, view orders &amp; connect Razorpay payments</p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#5A4438] mb-1.5">Admin Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-4 py-3 rounded-xl border border-[#C8922A]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#6D1420] hover:bg-[#4E0C15] text-white font-bold text-sm shadow-lg cursor-pointer"
            >
              Sign In to Admin Portal
            </button>
          </form>

          <button
            type="button"
            onClick={onExit}
            className="w-full py-2.5 rounded-xl border border-[#C8922A]/30 text-xs font-bold text-[#5A4438] hover:bg-[#FAF2E4] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </button>
        </motion.div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderStatusFilter === 'ALL' || o.order_status === orderStatusFilter;
    const term = orderSearch.trim().toLowerCase();
    const matchesQuery =
      !term ||
      o.order_number.toLowerCase().includes(term) ||
      o.customer_name.toLowerCase().includes(term) ||
      o.customer_phone.includes(term) ||
      o.city.toLowerCase().includes(term);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-[#FAF5EC] text-[#2A1810]">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1C4B33] text-white px-5 py-3 rounded-2xl shadow-xl font-bold text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#F3D58D]" />
          {toast}
        </div>
      )}

      {/* Admin Top Header */}
      <header className="bg-[#4E0C15] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-[#F3D58D]" />
            <div>
              <div className="font-display text-xl font-bold leading-none">Navami Satva Admin</div>
              <div className="text-[11px] text-[#F3D58D]/85">Storefront &amp; Order Management</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExit}
              className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Live Store
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-full bg-[#6D1420] hover:bg-black/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-white/10">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
            { id: 'products', label: `Products (${products.length})`, icon: Package },
            { id: 'settings', label: 'Razorpay & Settings', icon: Settings }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#F3D58D] text-[#F3D58D]'
                    : 'border-transparent text-white/70 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {loading && !dashboard && (
          <div className="text-center py-12 text-sm font-semibold text-[#5A4438]">Loading dashboard data...</div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && dashboard && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-[#5A4438]">
                  <span>Total Revenue</span>
                  <IndianRupee className="w-4 h-4 text-[#1C4B33]" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#2A1810] mt-2">
                  {formatINR(dashboard.orderStats.total_revenue)}
                </div>
                <div className="text-xs text-[#1C4B33] font-semibold mt-1">
                  {dashboard.orderStats.paid_orders} online paid orders
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-[#5A4438]">
                  <span>Total Orders</span>
                  <ShoppingCart className="w-4 h-4 text-[#6D1420]" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#2A1810] mt-2">
                  {dashboard.orderStats.total_orders}
                </div>
                <div className="text-xs text-[#6D1420] font-semibold mt-1">
                  {dashboard.orderStats.pending_orders} awaiting dispatch
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-[#5A4438]">
                  <span>Active Products</span>
                  <Package className="w-4 h-4 text-[#C8922A]" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#2A1810] mt-2">
                  {dashboard.productStats.active_products}
                </div>
                <div className="text-xs text-[#5A4438] font-semibold mt-1">
                  {dashboard.productStats.total_units_sold} total units sold
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C8922A]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-[#5A4438]">
                  <span>Razorpay Gateway</span>
                  <CreditCard className="w-4 h-4 text-[#1C4B33]" />
                </div>
                <div className="text-lg font-extrabold mt-2">
                  {dashboard.razorpayConfigured ? (
                    <span className="text-[#1C4B33]">Connected &amp; Live</span>
                  ) : (
                    <span className="text-amber-700">Ready to Connect</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="text-xs text-[#6D1420] underline font-bold mt-1 cursor-pointer"
                >
                  Configure Keys →
                </button>
              </div>
            </div>

            {dashboard.productStats.low_stock_products > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-center gap-3 text-sm text-amber-900 font-semibold">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>{dashboard.productStats.low_stock_products} product(s) are running low on stock (≤ 15 units).</span>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-[#C8922A]/30 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-[#C8922A]/20 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-[#6D1420] hover:underline cursor-pointer"
                >
                  View All Orders →
                </button>
              </div>
              {dashboard.recentOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#5A4438]">
                  No customer orders yet. Place a test order on the storefront to see it appear here instantly!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#FDF8F0] text-[#5A4438] font-bold">
                      <tr>
                        <th className="p-3.5">Order ID</th>
                        <th className="p-3.5">Customer</th>
                        <th className="p-3.5">Items</th>
                        <th className="p-3.5">Total</th>
                        <th className="p-3.5">Payment</th>
                        <th className="p-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C8922A]/15">
                      {dashboard.recentOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-[#FDF8F0]/60">
                          <td className="p-3.5 font-bold text-[#6D1420]">{o.order_number}</td>
                          <td className="p-3.5">
                            <div className="font-bold">{o.customer_name}</div>
                            <div className="text-xs text-[#5A4438]">{o.customer_phone} • {o.city}</div>
                          </td>
                          <td className="p-3.5 text-xs">{(o.items || []).map((i) => `${i.product_name} ×${i.quantity}`).join(', ')}</td>
                          <td className="p-3.5 font-extrabold">{formatINR(o.total_amount)}</td>
                          <td className="p-3.5 text-xs font-semibold">{o.payment_method} ({o.payment_status})</td>
                          <td className="p-3.5">
                            <span className="px-2.5 py-1 rounded-full bg-[#1C4B33]/10 text-[#1C4B33] text-xs font-bold">
                              {o.order_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="w-4 h-4 text-[#5A4438] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order ID, Name, Phone or City..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      orderStatusFilter === st
                        ? 'bg-[#6D1420] text-white'
                        : 'bg-white border border-[#C8922A]/30 text-[#5A4438]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-[#C8922A]/25 text-sm text-[#5A4438]">
                No orders match the current filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="bg-white rounded-2xl p-5 border border-[#C8922A]/30 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-extrabold text-base text-[#6D1420]">{order.order_number}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#1C4B33]/10 text-[#1C4B33] text-xs font-extrabold">
                            {order.order_status}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FAF2E4] text-[#6D1420] text-xs font-bold">
                            {order.payment_method} • {order.payment_status}
                          </span>
                        </div>
                        <div className="text-xs text-[#5A4438] mt-1">
                          {new Date(order.created_at + 'Z').toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xl font-extrabold text-[#2A1810]">{formatINR(order.total_amount)}</div>
                          {order.discount_amount > 0 && (
                            <div className="text-[11px] text-[#1C4B33] font-semibold">Saved {formatINR(order.discount_amount)}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingOrder({ ...order })}
                          className="px-4 py-2 rounded-xl bg-[#6D1420] text-white text-xs font-bold hover:bg-[#4E0C15] cursor-pointer"
                        >
                          Manage Order
                        </button>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 pt-3 border-t border-[#C8922A]/15 text-xs">
                      <div>
                        <div className="font-bold text-[#6D1420] uppercase tracking-wider mb-1">Customer &amp; Shipping</div>
                        <div className="font-bold text-sm">{order.customer_name} • {order.customer_phone}</div>
                        <div className="text-[#4B362A] mt-0.5">
                          {order.shipping_address}, {order.city}, {order.state} - {order.pincode}
                        </div>
                        {order.occasion_note && (
                          <div className="mt-1 text-[#1C4B33] font-semibold">Gift/Note: {order.occasion_note}</div>
                        )}
                        {order.tracking_id && (
                          <div className="mt-1 font-bold">Tracking ID: {order.tracking_id}</div>
                        )}
                      </div>

                      <div>
                        <div className="font-bold text-[#6D1420] uppercase tracking-wider mb-1">Order Items</div>
                        <div className="space-y-1">
                          {(order.items || []).map((item) => (
                            <div key={item.id} className="flex justify-between">
                              <span>
                                {item.product_name} {item.variant_name ? `(${item.variant_name})` : ''} × {item.quantity}
                              </span>
                              <span className="font-bold">{formatINR(item.line_total)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-3xl font-bold">Product Catalog</h2>
                <p className="text-xs text-[#5A4438]">Add new organic products, upload photos, adjust pricing &amp; stock.</p>
              </div>
              <button
                type="button"
                onClick={openNewProductModal}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#6D1420] hover:bg-[#4E0C15] text-white text-sm font-bold shadow-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add New Product
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((p) => (
                <div key={p.id} className="bg-white rounded-3xl border border-[#C8922A]/30 overflow-hidden shadow-sm flex flex-col">
                  <div className="relative aspect-[4/3] bg-[#FAF2E4]">
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.is_active ? 'bg-[#1C4B33] text-white' : 'bg-gray-600 text-white'
                        }`}
                      >
                        {p.is_active ? 'Visible' : 'Hidden'}
                      </span>
                      {p.is_featured && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#6D1420] text-[#F3D58D] text-[11px] font-bold">
                          Featured
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="text-xs font-bold text-[#1C4B33] uppercase">{p.category}</div>
                    <h3 className="font-display text-xl font-bold mt-0.5">{p.name}</h3>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-lg font-extrabold">{formatINR(p.price)}</span>
                      {p.mrp > p.price && <span className="text-xs line-through text-[#8A7568]">{formatINR(p.mrp)}</span>}
                      <span className="ml-auto text-xs font-semibold text-[#5A4438]">Stock: {p.stock}</span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#C8922A]/15 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProductModal(p)}
                        className="flex-1 py-2 rounded-xl bg-[#FDF8F0] border border-[#C8922A]/40 text-[#6D1420] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#6D1420] hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        className="px-3 py-2 rounded-xl bg-red-50 text-red-700 hover:bg-red-600 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS & RAZORPAY TAB */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-6">
            <div className="bg-white rounded-3xl p-6 border-2 border-[#C8922A]/40 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 text-[#6D1420]">
                <CreditCard className="w-6 h-6" />
                <div>
                  <h3 className="font-display text-2xl font-bold">Razorpay Online Payment Gateway</h3>
                  <p className="text-xs text-[#5A4438]">
                    Paste your Razorpay API keys anytime to accept UPI, Credit/Debit Cards, NetBanking &amp; Wallets automatically.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#FDF8F0] border border-[#C8922A]/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.razorpay_enabled === 'true'}
                  onChange={(e) => setSettings({ ...settings, razorpay_enabled: e.target.checked ? 'true' : 'false' })}
                  className="w-4 h-4 accent-[#1C4B33]"
                />
                <span className="text-sm font-bold text-[#2A1810]">Enable Live Razorpay Checkout on Storefront</span>
              </label>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">Razorpay Key ID</label>
                  <input
                    type="text"
                    value={settings.razorpay_key_id || ''}
                    onChange={(e) => setSettings({ ...settings, razorpay_key_id: e.target.value })}
                    placeholder="rzp_live_xxxxxxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">
                    Razorpay Key Secret {settings.razorpay_key_secret_masked ? `(Saved: ${settings.razorpay_key_secret_masked})` : ''}
                  </label>
                  <input
                    type="password"
                    value={settings.razorpay_key_secret || ''}
                    onChange={(e) => setSettings({ ...settings, razorpay_key_secret: e.target.value })}
                    placeholder="Enter new secret to update"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-[#C8922A]/30 shadow-sm space-y-4">
              <h3 className="font-display text-2xl font-bold text-[#2A1810]">Storefront, Offers &amp; Contact Info</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">Store Name</label>
                  <input
                    type="text"
                    value={settings.store_name || ''}
                    onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">UPI ID (for Direct UPI)</label>
                  <input
                    type="text"
                    value={settings.upi_id || ''}
                    onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">WhatsApp Number (with 91)</label>
                  <input
                    type="text"
                    value={settings.whatsapp_number || ''}
                    onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">Support Email</label>
                  <input
                    type="email"
                    value={settings.email || ''}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">Free Shipping Threshold (₹)</label>
                  <input
                    type="number"
                    value={settings.free_shipping_threshold || '499'}
                    onChange={(e) => setSettings({ ...settings, free_shipping_threshold: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5A4438] mb-1">Welcome Coupon Code</label>
                  <input
                    type="text"
                    value={settings.welcome_coupon_code || 'SATVA10'}
                    onChange={(e) => setSettings({ ...settings, welcome_coupon_code: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Change Admin Password (optional)</label>
                <input
                  type="password"
                  value={settings.new_admin_password || ''}
                  onChange={(e) => setSettings({ ...settings, new_admin_password: e.target.value })}
                  placeholder="Leave blank to keep existing password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
                />
              </div>

              <button
                type="submit"
                className="px-7 py-3.5 rounded-full bg-[#6D1420] hover:bg-[#4E0C15] text-white font-bold text-sm shadow-lg cursor-pointer"
              >
                Save All Settings
              </button>
            </div>
          </form>
        )}
      </main>

      {/* ORDER MANAGEMENT MODAL */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={handleSaveOrderUpdate}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#C8922A]/40"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-[#6D1420]">
                Update Order {editingOrder.order_number}
              </h3>
              <button type="button" onClick={() => setEditingOrder(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Order Status</label>
                <select
                  value={editingOrder.order_status}
                  onChange={(e) => setEditingOrder({ ...editingOrder, order_status: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm bg-white"
                >
                  {['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Payment Status</label>
                <select
                  value={editingOrder.payment_status}
                  onChange={(e) => setEditingOrder({ ...editingOrder, payment_status: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm bg-white"
                >
                  {['PENDING', 'COD_PENDING', 'VERIFICATION_PENDING', 'PAID', 'FAILED'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A4438] mb-1">Courier / Tracking ID</label>
              <input
                type="text"
                value={editingOrder.tracking_id || ''}
                onChange={(e) => setEditingOrder({ ...editingOrder, tracking_id: e.target.value })}
                placeholder="e.g., DTDC-98234122"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A4438] mb-1">Internal Admin Notes</label>
              <textarea
                rows={2}
                value={editingOrder.admin_notes || ''}
                onChange={(e) => setEditingOrder({ ...editingOrder, admin_notes: e.target.value })}
                placeholder="Packed with handwritten card..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8922A]/35 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#6D1420] text-white text-xs font-bold cursor-pointer"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {productFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <form
            onSubmit={handleSaveProduct}
            className="bg-[#FDF8F0] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#C8922A]/40"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-[#6D1420]">
                {editingProductId ? 'Edit Product' : 'Add New Organic Product'}
              </h3>
              <button type="button" onClick={() => setProductFormOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Product Name *</label>
                <input
                  required
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Category *</label>
                <input
                  required
                  type="text"
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  placeholder="Sacred Kits / Daily Pooja / Aroma & Home"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={productForm.subtitle}
                  onChange={(e) => setProductForm({ ...productForm, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Highlight Badge</label>
                <input
                  type="text"
                  value={productForm.badge}
                  onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                  placeholder="e.g., Bestseller • 100% Pure"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Selling Price (₹) *</label>
                <input
                  required
                  type="number"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">MRP (₹)</label>
                <input
                  type="number"
                  value={productForm.mrp}
                  onChange={(e) => setProductForm({ ...productForm, mrp: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Stock Qty</label>
                <input
                  type="number"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
                />
              </div>
            </div>

            {/* Image Upload */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#C8922A]/30 space-y-2">
              <label className="block text-xs font-bold text-[#5A4438]">Product Photo (Upload or URL)</label>
              <div className="flex flex-wrap items-center gap-3">
                {productForm.image_url && (
                  <img src={productForm.image_url} alt="" className="w-14 h-14 rounded-xl object-cover border" />
                )}
                <input
                  type="text"
                  value={productForm.image_url}
                  onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#C8922A]/35 text-xs"
                />
                <label className="px-3.5 py-2 rounded-xl bg-[#1C4B33] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImage ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A4438] mb-1">Short Description *</label>
              <textarea
                required
                rows={2}
                value={productForm.short_description}
                onChange={(e) => setProductForm({ ...productForm, short_description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8922A]/35 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Benefits (one per line)</label>
                <textarea
                  rows={3}
                  value={productForm.benefitsText}
                  onChange={(e) => setProductForm({ ...productForm, benefitsText: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#C8922A]/35 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5A4438] mb-1">Contents Inside (one per line)</label>
                <textarea
                  rows={3}
                  value={productForm.contentsText}
                  onChange={(e) => setProductForm({ ...productForm, contentsText: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#C8922A]/35 text-xs"
                />
              </div>
            </div>

            {/* Variants */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#C8922A]/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5A4438]">Pack Variants</span>
                <button
                  type="button"
                  onClick={() =>
                    setProductForm({
                      ...productForm,
                      variants: [...productForm.variants, { name: '', price: productForm.price, mrp: productForm.mrp, stock: 30 }]
                    })
                  }
                  className="text-xs font-bold text-[#6D1420] cursor-pointer"
                >
                  + Add Variant
                </button>
              </div>
              {productForm.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    placeholder="Variant name"
                    value={v.name}
                    onChange={(e) => {
                      const next = [...productForm.variants];
                      next[idx] = { ...v, name: e.target.value };
                      setProductForm({ ...productForm, variants: next });
                    }}
                    className="col-span-6 px-2.5 py-1.5 rounded-lg border text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Price"
                    value={v.price}
                    onChange={(e) => {
                      const next = [...productForm.variants];
                      next[idx] = { ...v, price: Number(e.target.value) };
                      setProductForm({ ...productForm, variants: next });
                    }}
                    className="col-span-2 px-2 py-1.5 rounded-lg border text-xs"
                  />
                  <input
                    type="number"
                    placeholder="MRP"
                    value={v.mrp}
                    onChange={(e) => {
                      const next = [...productForm.variants];
                      next[idx] = { ...v, mrp: Number(e.target.value) };
                      setProductForm({ ...productForm, variants: next });
                    }}
                    className="col-span-2 px-2 py-1.5 rounded-lg border text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProductForm({
                        ...productForm,
                        variants: productForm.variants.filter((_, i) => i !== idx)
                      })
                    }
                    className="col-span-2 text-xs text-red-600 font-bold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-5 text-xs font-bold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.is_featured}
                  onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })}
                  className="accent-[#6D1420]"
                />
                Feature in Hero Spotlight
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.is_active}
                  onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })}
                  className="accent-[#1C4B33]"
                />
                Visible on Storefront
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductFormOpen(false)}
                className="px-5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#6D1420] text-white text-xs font-bold cursor-pointer"
              >
                {editingProductId ? 'Update Product' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
