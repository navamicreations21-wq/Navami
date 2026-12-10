import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'navami.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password) {
  return crypto.createHash('sha256').update(`navami-satva:${password}`).digest('hex');
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      category TEXT NOT NULL,
      badge TEXT DEFAULT '',
      price INTEGER NOT NULL,
      mrp INTEGER NOT NULL,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      benefits_json TEXT DEFAULT '[]',
      contents_json TEXT DEFAULT '[]',
      variants_json TEXT DEFAULT '[]',
      image_url TEXT NOT NULL,
      gallery_json TEXT DEFAULT '[]',
      video_url TEXT DEFAULT '',
      stock INTEGER NOT NULL DEFAULT 50,
      rating REAL NOT NULL DEFAULT 4.9,
      reviews_count INTEGER NOT NULL DEFAULT 48,
      sold_count INTEGER NOT NULL DEFAULT 120,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT DEFAULT '',
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      occasion_note TEXT DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'COD',
      payment_status TEXT NOT NULL DEFAULT 'PENDING',
      order_status TEXT NOT NULL DEFAULT 'PLACED',
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      coupon_code TEXT DEFAULT '',
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      razorpay_signature TEXT DEFAULT '',
      tracking_id TEXT DEFAULT '',
      admin_notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      variant_name TEXT DEFAULT '',
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL,
      image_url TEXT DEFAULT '',
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      location TEXT DEFAULT 'Bengaluru',
      product_name TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      quote TEXT NOT NULL,
      original_note TEXT DEFAULT '',
      screenshot_url TEXT DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  seedDefaults();
}

function seedDefaults() {
  const defaultSettings = {
    store_name: 'Navami Satva',
    legal_name: 'Navami Creations',
    tagline: 'Pure Organic Pooja Essentials & Sacred Gifting',
    email: 'navamicreations21@gmail.com',
    whatsapp_number: '917483493989',
    display_phone: '+91 7483493989',
    upi_id: '7483493989@upi',
    manufacturing_address: 'Jayalakshmi Bhat, W/O V.K.Bhat, Gudbally, Holegadde Post, Kumta (Uttara Kannada dist) - 581327',
    office_address: '39, 12th Cross, 22nd Main, Raghavendra Layout, Nisarga Layout, Padmanabha Nagara, Bengaluru - 560070',
    free_shipping_threshold: '499',
    shipping_fee: '49',
    bulk_discount_min_qty: '5',
    bulk_discount_percent: '10',
    welcome_coupon_code: 'SATVA10',
    welcome_coupon_percent: '10',
    razorpay_enabled: 'false',
    razorpay_key_id: process.env.RAZORPAY_KEY_ID || '',
    razorpay_key_secret: process.env.RAZORPAY_KEY_SECRET || '',
    admin_password_hash: process.env.ADMIN_PASSWORD
      ? hashPassword(process.env.ADMIN_PASSWORD)
      : '31ae28b5689e259bcb09954d036ed1cfd357168f9df3f2066cd3c6d26bf35c65',
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, String(v));
  }

  const productCount = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
  if (productCount === 0) {
    const seedProducts = [
      {
        slug: 'navami-satva-sacred-kit',
        name: 'Navami Satva Complete Sacred Kit',
        subtitle: '7-in-1 Traditional Pooja & Festive Gift Box',
        category: 'Sacred Kits',
        badge: 'Bestseller • 7-in-1 Kit',
        price: 600,
        mrp: 850,
        short_description: 'A complete sacred set containing Pure Arishina, Kumkuma, Chandana, Ashtagandha, Vibhuti, Lavancha Potli & Small Brass Diya Set.',
        description: 'Curated by Navami Creations from our Kumta & Bengaluru kitchens, the Navami Satva Kit brings together all seven auspicious daily pooja essentials in one exquisite gift-ready box. Choose between our Eco-Friendly Reusable Gift Tin or the convenient Regular Kit for your home temple, weddings, housewarmings, and festive gifting.',
        benefits_json: JSON.stringify([
          '100% Pure, Organic & Chemical-Free',
          'Includes 7 Complete Pooja Essentials',
          'Handmade in Small Batches in Kumta',
          'Ready-to-Gift Festive Ribbon Packaging',
          'Includes Handwritten Thank You Note'
        ]),
        contents_json: JSON.stringify([
          'Haldi (Pure Organic Arishina)',
          'Pure Organic Kumkuma',
          'Pure Chandana (Sandalwood Powder)',
          'Purified Ashtagandha Powder',
          'Traditional Vibhuti (Bhasma)',
          'Organic Lavancha Cotton Potli',
          'Traditional Small Brass Diya Set'
        ]),
        variants_json: JSON.stringify([
          { name: 'Plastic Kit (7 Items)', price: 600, mrp: 799, stock: 50 },
          { name: 'Eco-Friendly Reusable Tin Gift Kit', price: 850, mrp: 1099, stock: 40 }
        ]),
        image_url: '/assets/products/4338.png',
        gallery_json: JSON.stringify(['/assets/products/4338.png', '/assets/products/3493.png', '/assets/brand/navami-logo-main.jpg']),
        video_url: '/assets/videos/1890.mp4',
        stock: 90,
        rating: 4.9,
        reviews_count: 142,
        sold_count: 420,
        is_featured: 1,
        sort_order: 1
      },
      {
        slug: 'divine-lakshmi-potli',
        name: 'Divine Lakshmi Potli',
        subtitle: 'Auspicious Prosperity & Wealth Attraction Gift Set',
        category: 'Sacred Kits',
        badge: 'Festive Favorite • Free Delivery',
        price: 800,
        mrp: 999,
        short_description: 'Sacred brocade potli with Organic Arishina & Kumkuma jars, Diya set, Gomati Chakras, Lakshmi Coin, Glass Bangles & Shloka Letter.',
        description: 'Invite wealth, harmony, and Goddess Lakshmi’s divine grace into your home. Each handcrafted embroidered potli comes complete with courier delivery included and a special written letter detailing the step-by-step wealth attraction procedure and sacred Shloka. Ideal for Varamahalakshmi, Diwali, housewarmings & return gifts.',
        benefits_json: JSON.stringify([
          'Courier Charges Included Across India',
          '10% OFF Automatically on Bulk Orders (5+)',
          'Includes Step-by-Step Procedure & Shloka Letter',
          'Authentic Gomati Chakras & Ancient Lakshmi Coin',
          '100% Natural & Organic Kumkuma & Arishina'
        ]),
        contents_json: JSON.stringify([
          'Pure Organic Arishina (Turmeric) Glass Jar',
          'Pure Organic Kumkuma (Vermilion) Glass Jar',
          'Traditional Brass Diya Set',
          'Sacred Gomati Chakras',
          'Ancient Lakshmi Coin',
          'Traditional Green & Gold Glass Bangles',
          'Written Wealth Attraction Procedure & Shloka'
        ]),
        variants_json: JSON.stringify([
          { name: 'Single Sacred Potli Set', price: 800, mrp: 999, stock: 45 },
          { name: 'Twin Family Pack (2 Potlis)', price: 1520, mrp: 1998, stock: 25 },
          { name: 'Bulk Celebration Pack (5 Sets • 10% Off)', price: 3600, mrp: 4995, stock: 15 }
        ]),
        image_url: '/assets/products/2023.png',
        gallery_json: JSON.stringify(['/assets/products/2023.png', '/assets/videos/3494.mp4']),
        video_url: '/assets/videos/3494.mp4',
        stock: 85,
        rating: 5.0,
        reviews_count: 98,
        sold_count: 310,
        is_featured: 1,
        sort_order: 2
      },
      {
        slug: 'organic-arishina-kumkuma-duo',
        name: 'Organic Arishina & Kumkuma Jar Duo',
        subtitle: 'Cork-Stoppered Apothecary Jars • Chemical-Free',
        category: 'Daily Pooja',
        badge: 'Customer #1 Rated',
        price: 399,
        mrp: 499,
        short_description: 'Pure handmade Arishina (Haldi) and natural Kumkuma in keepsake glass jars. Cleanses negativity and brings auspicious fragrance.',
        description: 'Our signature duo loved by families across Bengaluru and Karnataka. Prepared without synthetic dyes, lead, or artificial chemicals in small batches so every pinch carries the authentic earthy aroma of pure turmeric and sacred kumkuma.',
        benefits_json: JSON.stringify([
          'Cleanses Negativity & Aura Protector',
          'Nazar Protection & Positive Energy',
          'Zero Synthetic Dyes or Lead Chemicals',
          'Natural Fragrance & Skin-Safe Purity',
          'Reusable Glass Jars with Gold/Cork Lids'
        ]),
        contents_json: JSON.stringify([
          'Pure Organic Arishina (Turmeric)',
          'Pure Organic Kumkuma (Vermilion)'
        ]),
        variants_json: JSON.stringify([
          { name: 'Arishina + Kumkuma Combo Jars', price: 399, mrp: 499, stock: 80 },
          { name: 'Only Organic Arishina Jar', price: 200, mrp: 260, stock: 100 },
          { name: 'Only Organic Kumkuma Jar', price: 250, mrp: 320, stock: 90 }
        ]),
        image_url: '/assets/products/2607.png',
        gallery_json: JSON.stringify(['/assets/products/2607.png', '/assets/products/4347.png']),
        video_url: '/assets/videos/1890.mp4',
        stock: 150,
        rating: 4.9,
        reviews_count: 215,
        sold_count: 680,
        is_featured: 1,
        sort_order: 3
      },
      {
        slug: 'pure-organic-chandana',
        name: 'Pure Organic Chandana (Sandalwood)',
        subtitle: '100% Pure & Natural Sandalwood • Nothing Mixed',
        category: 'Daily Pooja',
        badge: '100% Pure Wood',
        price: 250,
        mrp: 320,
        short_description: 'Finely ground pure organic sandalwood powder for daily pooja, tilak, and natural cooling skincare. Zero fillers or synthetic perfume.',
        description: 'Experience the calming, divine scent of unadulterated Chandana. Traditionally prepared for daily abhisheka, tilak, and soothing herbal face rituals. Brings serenity, mental focus, and sacred purity to your pooja space.',
        benefits_json: JSON.stringify([
          '100% Pure Sandalwood — Nothing Mixed',
          'Ideal for Daily Puja & Tilak',
          'Gentle for Natural Skin Care',
          'Brings Positivity & Calmness'
        ]),
        contents_json: JSON.stringify([
          '100% Pure Organic Chandana Powder in Glass Jar'
        ]),
        variants_json: JSON.stringify([
          { name: '1g Trial Pack (₹250/gm)', price: 250, mrp: 320, stock: 60 },
          { name: 'Pooja Essentials Jar', price: 500, mrp: 650, stock: 35 }
        ]),
        image_url: '/assets/products/2821.png',
        gallery_json: JSON.stringify(['/assets/products/2821.png', '/assets/products/3493.png']),
        video_url: '',
        stock: 95,
        rating: 4.9,
        reviews_count: 64,
        sold_count: 190,
        is_featured: 1,
        sort_order: 4
      },
      {
        slug: 'pure-organic-bhasma-vibhuti',
        name: 'Pure Organic Bhasma / Vibhuti',
        subtitle: 'Traditionally Prepared Sacred Ash for Everyday Use',
        category: 'Daily Pooja',
        badge: 'Launch Offer • 50% OFF',
        price: 100,
        mrp: 200,
        short_description: 'Sacred organic Vibhuti prepared via traditional methods with zero chemicals or added fragrance. Gentle, skin-friendly & energizing.',
        description: 'Prepared with reverence following traditional sacred methods from pure natural ingredients. Completely free from chalk, chemicals, or artificial perfumes. Promotes mental clarity, inner strength, calmness, and spiritual protection.',
        benefits_json: JSON.stringify([
          'Brings Positivity, Peace & Focus',
          'Removes Negative Energies',
          'Zero Chemicals & No Added Fragrance',
          'Gentle & Safe for Daily Skin Application'
        ]),
        contents_json: JSON.stringify([
          'Pure Organic Bhasma / Vibhuti'
        ]),
        variants_json: JSON.stringify([
          { name: 'Eco-Friendly Glass Jar', price: 100, mrp: 200, stock: 95 },
          { name: 'Normal Plastic Jar', price: 80, mrp: 160, stock: 120 }
        ]),
        image_url: '/assets/products/3456.png',
        gallery_json: JSON.stringify(['/assets/products/3456.png', '/assets/products/3493.png']),
        video_url: '',
        stock: 215,
        rating: 4.8,
        reviews_count: 87,
        sold_count: 340,
        is_featured: 1,
        sort_order: 5
      },
      {
        slug: 'premium-organic-lavancha-potli',
        name: 'Premium Organic Lavancha (Vetiver Roots)',
        subtitle: 'The Fragrance of Nature • Handcrafted Cotton Potli',
        category: 'Aroma & Home',
        badge: 'Eco-Friendly • ₹140 Only',
        price: 140,
        mrp: 199,
        short_description: 'Natural sun-dried vetiver roots packed in a breathable Navami Creations cotton potli for wardrobes, cars, rooms & dhoop rituals.',
        description: 'Replace chemical air fresheners with the grounding, cooling aroma of pure organic Lavancha (Khus/Vetiver roots). Place inside wardrobes, shoe racks, or cars; gently squeeze the potli to refresh the earthy fragrance, or burn tiny strands with dhoop.',
        benefits_json: JSON.stringify([
          '100% Natural Sun-Dried Vetiver Roots',
          'Long-Lasting Earthy Aroma for Wardrobes & Cars',
          'Reusable Breathable Cotton Potli',
          'Also Usable in Daily Dhoop / Incense'
        ]),
        contents_json: JSON.stringify([
          'Organic Lavancha Vetiver Roots in Cotton Drawstring Potli'
        ]),
        variants_json: JSON.stringify([
          { name: 'Single Cotton Potli', price: 140, mrp: 199, stock: 110 },
          { name: 'Home Refresh Pack (3 Potlis)', price: 390, mrp: 597, stock: 50 }
        ]),
        image_url: '/assets/products/4158.png',
        gallery_json: JSON.stringify(['/assets/products/4158.png']),
        video_url: '',
        stock: 160,
        rating: 4.9,
        reviews_count: 73,
        sold_count: 290,
        is_featured: 1,
        sort_order: 6
      },
      {
        slug: 'navami-arishina-champa-shashti',
        name: 'Navami Pure Organic Arishina (Haldi)',
        subtitle: 'Auspicious Kumta Harvest • Pure Turmeric Jar',
        category: 'Daily Pooja',
        badge: 'Limited Batch Purity',
        price: 200,
        mrp: 260,
        short_description: 'Pure, vibrant, chemical-free organic Arishina prized for Lord Subramanya pooja, daily rituals, and auspicious healing traditions.',
        description: 'Harvested and stone-milled with care, Navami Arishina radiates a golden hue and rich natural curcumin aroma. Traditionally used for auspicious lamp rituals, Champa Shashti prayers, wedding haldi ceremonies, and sacred daily worship.',
        benefits_json: JSON.stringify([
          '100% Pure Organic Turmeric — Zero Additives',
          'Auspicious for Daily Puja & Special Vratas',
          'Rich Natural Golden Pigment & Aroma',
          'Sealed Fresh in Premium Glass Jar'
        ]),
        contents_json: JSON.stringify([
          'Pure Organic Arishina (Turmeric) Jar'
        ]),
        variants_json: JSON.stringify([
          { name: 'Standard Glass Jar', price: 200, mrp: 260, stock: 85 },
          { name: 'Large Festive Jar', price: 380, mrp: 499, stock: 40 }
        ]),
        image_url: '/assets/products/4347.png',
        gallery_json: JSON.stringify(['/assets/products/4347.png', '/assets/products/2607.png']),
        video_url: '',
        stock: 125,
        rating: 4.9,
        reviews_count: 91,
        sold_count: 275,
        is_featured: 0,
        sort_order: 7
      },
      {
        slug: 'pooja-essentials-ashtagandha-combo',
        name: 'Ashtagandha & 5-Powder Temple Collection',
        subtitle: 'Purified & Energised Sacred Powders',
        category: 'Daily Pooja',
        badge: 'Temple Grade',
        price: 150,
        mrp: 210,
        short_description: 'Purified & energised Ashtagandha powder (₹150), or bundle all 5 sacred temple powders together for complete daily worship.',
        description: 'Crafted for devotees who cherish purity in their daily prayer routine. Choose individual Purified Ashtagandha Powder or bring home all five sacred powders (Ashtagandha, Vibhuti, Chandana, Arishina, and Kumkuma) in one value collection.',
        benefits_json: JSON.stringify([
          'Purified & Energised for Daily Pooja',
          '100% Organic & Safe for Daily Tilak',
          'Zero Chemicals or Artificial Fillers',
          'Special Discounts on Bulk & Temple Orders'
        ]),
        contents_json: JSON.stringify([
          'Purified Ashtagandha Powder (or Full 5-Powder Collection)'
        ]),
        variants_json: JSON.stringify([
          { name: 'Ashtagandha Powder (Single)', price: 150, mrp: 210, stock: 75 },
          { name: 'Complete 5-Powder Temple Combo', price: 1150, mrp: 1400, stock: 25 }
        ]),
        image_url: '/assets/products/3493.png',
        gallery_json: JSON.stringify(['/assets/products/3493.png']),
        video_url: '',
        stock: 100,
        rating: 4.9,
        reviews_count: 54,
        sold_count: 165,
        is_featured: 0,
        sort_order: 8
      }
    ];

    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, name, subtitle, category, badge, price, mrp,
        short_description, description, benefits_json, contents_json,
        variants_json, image_url, gallery_json, video_url,
        stock, rating, reviews_count, sold_count, is_featured, sort_order
      ) VALUES (
        @slug, @name, @subtitle, @category, @badge, @price, @mrp,
        @short_description, @description, @benefits_json, @contents_json,
        @variants_json, @image_url, @gallery_json, @video_url,
        @stock, @rating, @reviews_count, @sold_count, @is_featured, @sort_order
      )
    `);
    for (const p of seedProducts) {
      insertProduct.run(p);
    }
  }

  const testimonialCount = db.prepare('SELECT COUNT(*) AS cnt FROM testimonials').get().cnt;
  if (testimonialCount === 0) {
    const seedTestimonials = [
      {
        customer_name: 'Sharath Mudkani',
        location: 'Bengaluru',
        product_name: 'Organic Arishina & Kumkuma Duo',
        rating: 5,
        quote: 'The fragrance itself says a lot about the quality of the product. I also loved the tiny handwritten "Thank You" note — such a sweet and personal touch. You can really feel the care and effort behind the product.',
        original_note: 'Verified WhatsApp Review',
        screenshot_url: '/assets/testimonials/165.jpg'
      },
      {
        customer_name: 'Manjushree Vyoma',
        location: 'Bengaluru',
        product_name: 'Organic Arishina & Kumkuma',
        rating: 5,
        quote: 'The arshina and kumkuma was so good and my mom liked it very much. The packaging and the jars were so cute and beautiful. Everyone should know the value of Pure organic Arshina and Kumkuma in this era!',
        original_note: 'Verified WhatsApp Review',
        screenshot_url: '/assets/testimonials/162.jpg'
      },
      {
        customer_name: 'Bhanu P',
        location: 'Karnataka',
        product_name: 'Navami Arishina & Kumkuma',
        rating: 5,
        quote: 'Arishina-Kumkuma is not just decorative — it is our culture and tradition. Preparing it without any artificial chemicals, using pure ingredients with so much love is truly special. Pure happiness to see and pride to use!',
        original_note: 'Translated from Kannada Post',
        screenshot_url: '/assets/testimonials/156.jpg'
      },
      {
        customer_name: 'Megha Hegde',
        location: 'Karnataka',
        product_name: 'Organic Arishina & Kumkuma',
        rating: 5,
        quote: 'Ordered organic Arishina and Kumkuma from Navami Creations. The packing was lovely and the natural fragrance of both Arishina and Kumkuma was wonderful. Wishing your venture great heights!',
        original_note: 'Translated from Kannada WhatsApp',
        screenshot_url: '/assets/testimonials/159.jpg'
      },
      {
        customer_name: 'Girish Reader',
        location: 'Bengaluru',
        product_name: 'Navami Satva Gift Pack',
        rating: 5,
        quote: 'Loved the packaging and looks! Both my mom and wife tried it and loved it — especially the authentic natural fragrance.',
        original_note: 'Verified WhatsApp Review',
        screenshot_url: '/assets/testimonials/153.jpg'
      },
      {
        customer_name: 'Shilpashree Np',
        location: 'Bengaluru',
        product_name: 'Customised Gift Packs',
        rating: 5,
        quote: 'Too good! My sister got one for herself as soon as it arrived — we all liked it. Thanks for the beautiful customisation!',
        original_note: 'Verified WhatsApp Review',
        screenshot_url: '/assets/testimonials/150.jpg'
      }
    ];
    const insertTestimonial = db.prepare(`
      INSERT INTO testimonials (customer_name, location, product_name, rating, quote, original_note, screenshot_url)
      VALUES (@customer_name, @location, @product_name, @rating, @quote, @original_note, @screenshot_url)
    `);
    for (const t of seedTestimonials) {
      insertTestimonial.run(t);
    }
  }
}

export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

export function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  for (const r of rows) {
    obj[r.key] = r.value;
  }
  return obj;
}

export function parseProductRow(row) {
  if (!row) return null;
  return {
    ...row,
    benefits: safeJsonParse(row.benefits_json, []),
    contents: safeJsonParse(row.contents_json, []),
    variants: safeJsonParse(row.variants_json, []),
    gallery: safeJsonParse(row.gallery_json, []),
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active)
  };
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str || '');
  } catch {
    return fallback;
  }
}
