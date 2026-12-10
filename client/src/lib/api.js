const API_BASE = '';

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = localStorage.getItem('navami_admin_token');
  if (path.startsWith('/api/admin') && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function buildWhatsAppOrderLink(order, whatsappNumber = '917483493989') {
  const lines = [
    `🙏 *Namaste Navami Creations!*`,
    `I just placed an order on *Navami Satva*:`,
    ``,
    `*Order ID:* ${order.order_number}`,
    `*Name:* ${order.customer_name}`,
    `*Phone:* ${order.customer_phone}`,
    `*Address:* ${order.shipping_address}, ${order.city}, ${order.state} - ${order.pincode}`,
    ``,
    `*Items:*`,
    ...(order.items || []).map(
      (i) => `• ${i.product_name}${i.variant_name ? ` (${i.variant_name})` : ''} × ${i.quantity} = ${formatINR(i.line_total)}`
    ),
    ``,
    `*Total Payable:* ${formatINR(order.total_amount)} (${order.payment_method})`,
    order.occasion_note ? `*Note:* ${order.occasion_note}` : ''
  ].filter(Boolean);

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}
