import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  db,
  initDatabase,
  parseProductRow,
  getAllSettings,
  getSetting,
  setSetting,
  hashPassword
} from './db.js';
import { createAdminToken, requireAdmin, verifyAdminPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, 'uploads');
const clientDistDir = path.join(__dirname, '..', 'client', 'dist');
const publicHtmlDir = path.join(__dirname, '..', 'public_html');
const staticDir = fs.existsSync(clientDistDir) ? clientDistDir : publicHtmlDir;
fs.mkdirSync(uploadsDir, { recursive: true });

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.png').toLowerCase() || '.png';
    const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed'));
    }
  }
});

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `product-${Date.now()}`;
}

function getRazorpayConfig() {
  const keyId = getSetting('razorpay_key_id', process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = getSetting('razorpay_key_secret', process.env.RAZORPAY_KEY_SECRET || '').trim();
  const enabledSetting = getSetting('razorpay_enabled', 'false') === 'true';
  return {
    keyId,
    keySecret,
    enabled: Boolean(enabledSetting && keyId && keySecret)
  };
}

function getPublicSettings() {
  const s = getAllSettings();
  const rzp = getRazorpayConfig();
  return {
    store_name: s.store_name,
    legal_name: s.legal_name,
    tagline: s.tagline,
    email: s.email,
    whatsapp_number: s.whatsapp_number,
    display_phone: s.display_phone,
    upi_id: s.upi_id,
    manufacturing_address: s.manufacturing_address,
    office_address: s.office_address,
    free_shipping_threshold: Number(s.free_shipping_threshold || 499),
    shipping_fee: Number(s.shipping_fee || 49),
    bulk_discount_min_qty: Number(s.bulk_discount_min_qty || 5),
    bulk_discount_percent: Number(s.bulk_discount_percent || 10),
    welcome_coupon_code: s.welcome_coupon_code || 'SATVA10',
    welcome_coupon_percent: Number(s.welcome_coupon_percent || 10),
    razorpay_enabled: rzp.enabled,
    razorpay_key_id: rzp.enabled ? rzp.keyId : ''
  };
}

// ==========================================
// PUBLIC STOREFRONT API
// ==========================================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'navami-satva-api', timestamp: new Date().toISOString() });
});

app.get('/api/storefront', (_req, res) => {
  const products = db
    .prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, id DESC')
    .all()
    .map(parseProductRow);
  const testimonials = db.prepare('SELECT * FROM testimonials ORDER BY id ASC').all();
  const categories = [...new Set(products.map((p) => p.category))];
  res.json({
    settings: getPublicSettings(),
    categories,
    products,
    testimonials
  });
});

app.get('/api/products', (req, res) => {
  const { category, q } = req.query;
  let rows = db.prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, id DESC').all();
  if (category && category !== 'All') {
    rows = rows.filter((r) => r.category.toLowerCase() === String(category).toLowerCase());
  }
  if (q) {
    const term = String(q).toLowerCase();
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        r.subtitle.toLowerCase().includes(term) ||
        r.short_description.toLowerCase().includes(term)
    );
  }
  res.json(rows.map(parseProductRow));
});

app.get('/api/products/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE slug = ? AND is_active = 1').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json(parseProductRow(row));
});

// Price quote / coupon preview
app.post('/api/cart/quote', (req, res) => {
  try {
    const quote = computeOrderTotals(req.body?.items || [], req.body?.couponCode || '');
    res.json(quote);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

function computeOrderTotals(items, couponCode = '') {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your cart is empty.');
  }
  const settings = getPublicSettings();
  const resolvedItems = [];
  let subtotal = 0;
  let totalQty = 0;

  const getProd = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1');

  for (const item of items) {
    const qty = Math.max(1, Math.min(100, parseInt(item.quantity, 10) || 1));
    const prodRow = getProd.get(Number(item.productId));
    if (!prodRow) {
      throw new Error(`Product #${item.productId} is no longer available.`);
    }
    const product = parseProductRow(prodRow);
    let unitPrice = product.price;
    let variantName = String(item.variantName || '').trim();

    if (product.variants.length > 0) {
      const matched = variantName
        ? product.variants.find((v) => v.name === variantName)
        : product.variants[0];
      if (matched) {
        unitPrice = Number(matched.price);
        variantName = matched.name;
      } else {
        variantName = product.variants[0].name;
        unitPrice = Number(product.variants[0].price);
      }
    }

    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    totalQty += qty;

    resolvedItems.push({
      product_id: product.id,
      product_name: product.name,
      variant_name: variantName,
      unit_price: unitPrice,
      quantity: qty,
      line_total: lineTotal,
      image_url: product.image_url
    });
  }

  // Discount rules: Bulk discount (10% for 5+ units) OR welcome coupon (SATVA10)
  let discountPercent = 0;
  let appliedDiscountLabel = '';
  const cleanCode = String(couponCode || '').trim().toUpperCase();

  if (totalQty >= settings.bulk_discount_min_qty) {
    discountPercent = settings.bulk_discount_percent;
    appliedDiscountLabel = `Bulk Blessing (${discountPercent}% Off)`;
  } else if (cleanCode && cleanCode === settings.welcome_coupon_code.toUpperCase()) {
    discountPercent = settings.welcome_coupon_percent;
    appliedDiscountLabel = `Coupon ${cleanCode} (${discountPercent}% Off)`;
  }

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= settings.free_shipping_threshold || afterDiscount === 0 ? 0 : settings.shipping_fee;
  const totalAmount = afterDiscount + shippingFee;

  return {
    items: resolvedItems,
    totalQty,
    subtotal,
    discountAmount,
    appliedDiscountLabel,
    shippingFee,
    totalAmount,
    freeShippingThreshold: settings.free_shipping_threshold
  };
}

// Create Order (COD, UPI Intent, or Razorpay)
app.post('/api/orders', (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail = '',
      shippingAddress,
      city,
      state,
      pincode,
      occasionNote = '',
      paymentMethod = 'COD',
      couponCode = '',
      items = []
    } = req.body || {};

    if (!customerName?.trim() || !customerPhone?.trim() || !shippingAddress?.trim() || !city?.trim() || !pincode?.trim()) {
      return res.status(400).json({ error: 'Please complete all required delivery details.' });
    }
    const cleanPhone = String(customerPhone).replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!/^\d{6}$/.test(String(pincode).trim())) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit pincode.' });
    }

    const quote = computeOrderTotals(items, couponCode);
    const allowedMethods = ['COD', 'UPI_INTENT', 'RAZORPAY'];
    const method = allowedMethods.includes(paymentMethod) ? paymentMethod : 'COD';

    const orderNumber = `NS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const initialPaymentStatus = method === 'COD' ? 'COD_PENDING' : 'PENDING';
    const initialOrderStatus = method === 'COD' ? 'CONFIRMED' : 'PLACED';

    db.exec('BEGIN');
    try {
      const insertOrder = db.prepare(`
        INSERT INTO orders (
          order_number, customer_name, customer_phone, customer_email,
          shipping_address, city, state, pincode, occasion_note,
          payment_method, payment_status, order_status,
          subtotal, discount_amount, shipping_fee, total_amount, coupon_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = insertOrder.run(
        orderNumber,
        customerName.trim(),
        cleanPhone.slice(-10),
        String(customerEmail).trim(),
        shippingAddress.trim(),
        city.trim(),
        String(state || 'Karnataka').trim(),
        String(pincode).trim(),
        String(occasionNote).trim(),
        method,
        initialPaymentStatus,
        initialOrderStatus,
        quote.subtotal,
        quote.discountAmount,
        quote.shippingFee,
        quote.totalAmount,
        quote.appliedDiscountLabel || String(couponCode).trim().toUpperCase()
      );

      const orderId = Number(result.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, variant_name,
          unit_price, quantity, line_total, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const updateSold = db.prepare(
        'UPDATE products SET sold_count = sold_count + ?, stock = MAX(0, stock - ?) WHERE id = ?'
      );

      for (const line of quote.items) {
        insertItem.run(
          orderId,
          line.product_id,
          line.product_name,
          line.variant_name,
          line.unit_price,
          line.quantity,
          line.line_total,
          line.image_url
        );
        updateSold.run(line.quantity, line.quantity, line.product_id);
      }

      db.exec('COMMIT');

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

      res.status(201).json({
        order: { ...createdOrder, items: orderItems },
        razorpay: getRazorpayConfig().enabled ? { enabled: true, keyId: getRazorpayConfig().keyId } : { enabled: false }
      });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    res.status(400).json({ error: err.message || 'Unable to place order' });
  }
});

// Razorpay: Create Order (Live Gateway when keys are configured)
app.post('/api/razorpay/create-order', async (req, res) => {
  try {
    const { orderNumber } = req.body || {};
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(String(orderNumber || ''));
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const rzp = getRazorpayConfig();
    if (!rzp.enabled) {
      return res.status(400).json({
        configured: false,
        error: 'Razorpay API keys are not configured yet. Add Key ID & Secret in Admin → Payment Settings or switch to Cash on Delivery / UPI.'
      });
    }

    const authHeader = Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: order.total_amount * 100, // paise
        currency: 'INR',
        receipt: order.order_number,
        notes: {
          customer_name: order.customer_name,
          customer_phone: order.customer_phone
        }
      })
    });

    const data = await rzpRes.json();
    if (!rzpRes.ok) {
      return res.status(502).json({ error: data?.error?.description || 'Razorpay order creation failed' });
    }

    db.prepare("UPDATE orders SET razorpay_order_id = ?, updated_at = datetime('now') WHERE id = ?")
      .run(data.id, order.id);

    res.json({
      configured: true,
      keyId: rzp.keyId,
      razorpayOrderId: data.id,
      amount: data.amount,
      currency: data.currency,
      orderNumber: order.order_number
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Razorpay connection error' });
  }
});

// Razorpay: Verify Payment Signature
app.post('/api/razorpay/verify', (req, res) => {
  try {
    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const rzp = getRazorpayConfig();
    if (!rzp.keySecret) {
      return res.status(400).json({ error: 'Razorpay Secret not configured' });
    }
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(String(orderNumber || ''));
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const expectedSig = crypto
      .createHmac('sha256', rzp.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(String(razorpay_signature || ''));
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      db.prepare("UPDATE orders SET payment_status = 'FAILED', updated_at = datetime('now') WHERE id = ?").run(order.id);
      return res.status(400).json({ verified: false, error: 'Payment signature verification failed' });
    }

    db.prepare(`
      UPDATE orders
      SET payment_status = 'PAID',
          order_status = 'CONFIRMED',
          razorpay_order_id = ?,
          razorpay_payment_id = ?,
          razorpay_signature = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(razorpay_order_id, razorpay_payment_id, razorpay_signature, order.id);

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    res.json({ verified: true, order: { ...updated, items } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Customer: Confirm UPI intent payment reference
app.post('/api/orders/:orderNumber/upi-reference', (req, res) => {
  const { upiRef } = req.body || {};
  const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  db.prepare(`
    UPDATE orders
    SET payment_status = 'VERIFICATION_PENDING',
        order_status = 'CONFIRMED',
        razorpay_payment_id = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(String(upiRef || 'UPI-PAID').trim(), order.id);

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order: { ...updated, items } });
});

// Track Order
app.get('/api/orders/track', (req, res) => {
  const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
  const phone = String(req.query.phone || '').replace(/\D/g, '').slice(-10);

  if (!orderNumber && !phone) {
    return res.status(400).json({ error: 'Provide an Order ID or 10-digit phone number.' });
  }

  let orders = [];
  if (orderNumber) {
    const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNumber);
    if (row && (!phone || row.customer_phone === phone)) {
      orders = [row];
    }
  } else if (phone.length === 10) {
    orders = db.prepare('SELECT * FROM orders WHERE customer_phone = ? ORDER BY id DESC LIMIT 10').all(phone);
  }

  if (orders.length === 0) {
    return res.status(404).json({ error: 'No matching order found. Please check your Order ID or phone number.' });
  }

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json(orders.map((o) => ({ ...o, items: getItems.all(o.id) })));
});

// ==========================================
// ADMIN API
// ==========================================

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (!verifyAdminPassword(password)) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }
  const token = createAdminToken('navami-owner');
  res.json({ token, storeName: getSetting('store_name', 'Navami Satva') });
});

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const orderStats = db.prepare(`
    SELECT
      COUNT(*) AS total_orders,
      COALESCE(SUM(CASE WHEN order_status != 'CANCELLED' THEN total_amount ELSE 0 END), 0) AS total_revenue,
      COALESCE(SUM(CASE WHEN order_status IN ('PLACED', 'CONFIRMED', 'PACKED') THEN 1 ELSE 0 END), 0) AS pending_orders,
      COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN 1 ELSE 0 END), 0) AS paid_orders
    FROM orders
  `).get();

  const productStats = db.prepare(`
    SELECT
      COUNT(*) AS total_products,
      COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active_products,
      COALESCE(SUM(CASE WHEN stock <= 15 AND is_active = 1 THEN 1 ELSE 0 END), 0) AS low_stock_products,
      COALESCE(SUM(sold_count), 0) AS total_units_sold
    FROM products
  `).get();

  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 8').all();
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

  res.json({
    orderStats,
    productStats,
    recentOrders: recentOrders.map((o) => ({ ...o, items: getItems.all(o.id) })),
    razorpayConfigured: getRazorpayConfig().enabled
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM products ORDER BY sort_order ASC, id DESC').all();
  res.json(rows.map(parseProductRow));
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name?.trim()) return res.status(400).json({ error: 'Product name is required.' });
    const baseSlug = slugify(body.slug || body.name);
    const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
    const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const price = Math.max(1, parseInt(body.price, 10) || 199);
    const mrp = Math.max(price, parseInt(body.mrp, 10) || price);

    const stmt = db.prepare(`
      INSERT INTO products (
        slug, name, subtitle, category, badge, price, mrp,
        short_description, description, benefits_json, contents_json,
        variants_json, image_url, gallery_json, video_url,
        stock, rating, reviews_count, sold_count, is_featured, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      finalSlug,
      body.name.trim(),
      String(body.subtitle || '').trim(),
      String(body.category || 'Daily Pooja').trim(),
      String(body.badge || '').trim(),
      price,
      mrp,
      String(body.short_description || body.name).trim(),
      String(body.description || body.short_description || body.name).trim(),
      JSON.stringify(Array.isArray(body.benefits) ? body.benefits : []),
      JSON.stringify(Array.isArray(body.contents) ? body.contents : []),
      JSON.stringify(Array.isArray(body.variants) ? body.variants : []),
      String(body.image_url || '/assets/products/3493.png').trim(),
      JSON.stringify(Array.isArray(body.gallery) ? body.gallery : [body.image_url || '/assets/products/3493.png']),
      String(body.video_url || '').trim(),
      Math.max(0, parseInt(body.stock, 10) || 50),
      Number(body.rating || 4.9),
      parseInt(body.reviews_count, 10) || 12,
      parseInt(body.sold_count, 10) || 0,
      body.is_featured ? 1 : 0,
      body.is_active === false ? 0 : 1,
      parseInt(body.sort_order, 10) || 10
    );

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(parseProductRow(created));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    const body = req.body || {};
    const price = Math.max(1, parseInt(body.price ?? existing.price, 10));
    const mrp = Math.max(price, parseInt(body.mrp ?? existing.mrp, 10));

    db.prepare(`
      UPDATE products SET
        name = ?,
        subtitle = ?,
        category = ?,
        badge = ?,
        price = ?,
        mrp = ?,
        short_description = ?,
        description = ?,
        benefits_json = ?,
        contents_json = ?,
        variants_json = ?,
        image_url = ?,
        gallery_json = ?,
        video_url = ?,
        stock = ?,
        is_featured = ?,
        is_active = ?,
        sort_order = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      String(body.name ?? existing.name).trim(),
      String(body.subtitle ?? existing.subtitle).trim(),
      String(body.category ?? existing.category).trim(),
      String(body.badge ?? existing.badge).trim(),
      price,
      mrp,
      String(body.short_description ?? existing.short_description).trim(),
      String(body.description ?? existing.description).trim(),
      Array.isArray(body.benefits) ? JSON.stringify(body.benefits) : existing.benefits_json,
      Array.isArray(body.contents) ? JSON.stringify(body.contents) : existing.contents_json,
      Array.isArray(body.variants) ? JSON.stringify(body.variants) : existing.variants_json,
      String(body.image_url ?? existing.image_url).trim(),
      Array.isArray(body.gallery) ? JSON.stringify(body.gallery) : existing.gallery_json,
      String(body.video_url ?? existing.video_url).trim(),
      Math.max(0, parseInt(body.stock ?? existing.stock, 10)),
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured,
      body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
      parseInt(body.sort_order ?? existing.sort_order, 10),
      id
    );

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.json(parseProductRow(updated));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Product not found.' });
  res.json({ deleted: true, id });
});

app.post('/api/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const { status, q } = req.query;
  let rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  if (status && status !== 'ALL') {
    rows = rows.filter((o) => o.order_status === status);
  }
  if (q) {
    const term = String(q).toLowerCase();
    rows = rows.filter(
      (o) =>
        o.order_number.toLowerCase().includes(term) ||
        o.customer_name.toLowerCase().includes(term) ||
        o.customer_phone.includes(term) ||
        o.city.toLowerCase().includes(term)
    );
  }
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json(rows.map((o) => ({ ...o, items: getItems.all(o.id) })));
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Order not found.' });

  const { order_status, payment_status, tracking_id, admin_notes } = req.body || {};
  db.prepare(`
    UPDATE orders SET
      order_status = ?,
      payment_status = ?,
      tracking_id = ?,
      admin_notes = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    order_status ?? existing.order_status,
    payment_status ?? existing.payment_status,
    tracking_id !== undefined ? String(tracking_id) : existing.tracking_id,
    admin_notes !== undefined ? String(admin_notes) : existing.admin_notes,
    id
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
  res.json({ ...updated, items });
});

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  const s = getAllSettings();
  const maskedSecret = s.razorpay_key_secret
    ? `${s.razorpay_key_secret.slice(0, 4)}••••••••${s.razorpay_key_secret.slice(-4)}`
    : '';
  res.json({
    ...s,
    admin_password_hash: undefined,
    razorpay_key_secret_masked: maskedSecret,
    razorpay_key_secret: ''
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const body = req.body || {};
  const editableKeys = [
    'store_name',
    'legal_name',
    'tagline',
    'email',
    'whatsapp_number',
    'display_phone',
    'upi_id',
    'manufacturing_address',
    'office_address',
    'free_shipping_threshold',
    'shipping_fee',
    'bulk_discount_min_qty',
    'bulk_discount_percent',
    'welcome_coupon_code',
    'welcome_coupon_percent',
    'razorpay_enabled',
    'razorpay_key_id'
  ];

  for (const key of editableKeys) {
    if (body[key] !== undefined) {
      setSetting(key, String(body[key]));
    }
  }
  if (body.razorpay_key_secret && String(body.razorpay_key_secret).trim() !== '') {
    setSetting('razorpay_key_secret', String(body.razorpay_key_secret).trim());
  }
  if (body.new_admin_password && String(body.new_admin_password).trim().length >= 4) {
    setSetting('admin_password_hash', hashPassword(String(body.new_admin_password).trim()));
  }

  res.json({ saved: true, publicSettings: getPublicSettings() });
});

// Serve built React app in production (client/dist or prebuilt public_html)
if (fs.existsSync(staticDir)) {
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.includes('.htaccess') || req.path.endsWith('.php')) {
      return res.status(404).end();
    }
    next();
  });
  app.use(express.static(staticDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Navami Satva Server running on http://localhost:${PORT}`);
});
