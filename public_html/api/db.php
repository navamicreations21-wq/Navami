<?php
require_once __DIR__ . '/config.php';

function getDb(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    if (DB_DRIVER === 'mysql' && DB_NAME !== '') {
        $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_NAME);
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } else {
        $dataDir = dirname(SQLITE_PATH);
        if (!is_dir($dataDir)) {
            mkdir($dataDir, 0755, true);
        }
        $pdo = new PDO('sqlite:' . SQLITE_PATH, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA journal_mode = WAL;');
        $pdo->exec('PRAGMA foreign_keys = ON;');
    }

    initDatabase($pdo);
    return $pdo;
}

function isMysql(): bool {
    return DB_DRIVER === 'mysql' && DB_NAME !== '';
}

function initDatabase(PDO $pdo): void {
    static $initialized = false;
    if ($initialized) {
        return;
    }
    $initialized = true;

    $pk = isMysql() ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $textUnique = isMysql() ? 'VARCHAR(191) UNIQUE NOT NULL' : 'TEXT UNIQUE NOT NULL';
    $strKey = isMysql() ? 'VARCHAR(191) PRIMARY KEY' : 'TEXT PRIMARY KEY';

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS products (
            id $pk,
            slug $textUnique,
            name TEXT NOT NULL,
            subtitle TEXT,
            category VARCHAR(120) NOT NULL,
            badge TEXT,
            price INT NOT NULL,
            mrp INT NOT NULL,
            short_description TEXT NOT NULL,
            description TEXT NOT NULL,
            benefits_json TEXT,
            contents_json TEXT,
            variants_json TEXT,
            image_url TEXT NOT NULL,
            gallery_json TEXT,
            video_url TEXT,
            stock INT NOT NULL DEFAULT 50,
            rating DECIMAL(3,1) NOT NULL DEFAULT 4.9,
            reviews_count INT NOT NULL DEFAULT 48,
            sold_count INT NOT NULL DEFAULT 120,
            is_featured INT NOT NULL DEFAULT 0,
            is_active INT NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS orders (
            id $pk,
            order_number $textUnique,
            customer_name TEXT NOT NULL,
            customer_phone VARCHAR(30) NOT NULL,
            customer_email VARCHAR(191),
            shipping_address TEXT NOT NULL,
            city VARCHAR(120) NOT NULL,
            state VARCHAR(120) NOT NULL,
            pincode VARCHAR(20) NOT NULL,
            occasion_note TEXT,
            payment_method VARCHAR(40) NOT NULL DEFAULT 'COD',
            payment_status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
            order_status VARCHAR(40) NOT NULL DEFAULT 'PLACED',
            subtotal INT NOT NULL,
            discount_amount INT NOT NULL DEFAULT 0,
            shipping_fee INT NOT NULL DEFAULT 0,
            total_amount INT NOT NULL,
            coupon_code VARCHAR(80),
            razorpay_order_id VARCHAR(120),
            razorpay_payment_id VARCHAR(120),
            razorpay_signature VARCHAR(255),
            tracking_id VARCHAR(120),
            admin_notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS order_items (
            id $pk,
            order_id INT NOT NULL,
            product_id INT,
            product_name TEXT NOT NULL,
            variant_name TEXT,
            unit_price INT NOT NULL,
            quantity INT NOT NULL,
            line_total INT NOT NULL,
            image_url TEXT,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS testimonials (
            id $pk,
            customer_name TEXT NOT NULL,
            location VARCHAR(120) DEFAULT 'Bengaluru',
            product_name TEXT NOT NULL,
            rating INT NOT NULL DEFAULT 5,
            quote TEXT NOT NULL,
            original_note TEXT,
            screenshot_url TEXT,
            is_verified INT NOT NULL DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS settings (
            setting_key $strKey,
            setting_value TEXT NOT NULL
        );
    ");

    seedDefaults($pdo);
}

function seedDefaults(PDO $pdo): void {
    $defaultSettings = [
        'store_name' => 'Navami Satva',
        'legal_name' => 'Navami Creations',
        'tagline' => 'Pure Organic Pooja Essentials & Sacred Gifting',
        'email' => 'navamicreations21@gmail.com',
        'whatsapp_number' => '917483493989',
        'display_phone' => '+91 7483493989',
        'upi_id' => '7483493989@upi',
        'manufacturing_address' => 'Jayalakshmi Bhat, W/O V.K.Bhat, Gudbally, Holegadde Post, Kumta (Uttara Kannada dist) - 581327',
        'office_address' => '39, 12th Cross, 22nd Main, Raghavendra Layout, Nisarga Layout, Padmanabha Nagara, Bengaluru - 560070',
        'free_shipping_threshold' => '499',
        'shipping_fee' => '49',
        'bulk_discount_min_qty' => '5',
        'bulk_discount_percent' => '10',
        'welcome_coupon_code' => 'SATVA10',
        'welcome_coupon_percent' => '10',
        'razorpay_enabled' => 'false',
        'razorpay_key_id' => '',
        'razorpay_key_secret' => '',
        // Pre-hashed SHA-256 of 'navami-satva:' + admin password (no plaintext stored)
        'admin_password_hash' => '31ae28b5689e259bcb09954d036ed1cfd357168f9df3f2066cd3c6d26bf35c65',
    ];

    $sqlSetting = isMysql()
        ? 'INSERT IGNORE INTO settings (setting_key, setting_value) VALUES (?, ?)'
        : 'INSERT OR IGNORE INTO settings (setting_key, setting_value) VALUES (?, ?)';
    $stmtSetting = $pdo->prepare($sqlSetting);
    foreach ($defaultSettings as $k => $v) {
        $stmtSetting->execute([$k, (string)$v]);
    }

    $prodCount = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    if ($prodCount === 0) {
        $seedProducts = [
            [
                'slug' => 'navami-satva-sacred-kit',
                'name' => 'Navami Satva Complete Sacred Kit',
                'subtitle' => '7-in-1 Traditional Pooja & Festive Gift Box',
                'category' => 'Sacred Kits',
                'badge' => 'Bestseller • 7-in-1 Kit',
                'price' => 600,
                'mrp' => 850,
                'short_description' => 'A complete sacred set containing Pure Arishina, Kumkuma, Chandana, Ashtagandha, Vibhuti, Lavancha Potli & Small Brass Diya Set.',
                'description' => 'Curated by Navami Creations from our Kumta & Bengaluru kitchens, the Navami Satva Kit brings together all seven auspicious daily pooja essentials in one exquisite gift-ready box. Choose between our Eco-Friendly Reusable Gift Tin or the convenient Regular Kit for your home temple, weddings, housewarmings, and festive gifting.',
                'benefits_json' => json_encode([
                    '100% Pure, Organic & Chemical-Free',
                    'Includes 7 Complete Pooja Essentials',
                    'Handmade in Small Batches in Kumta',
                    'Ready-to-Gift Festive Ribbon Packaging',
                    'Includes Handwritten Thank You Note'
                ]),
                'contents_json' => json_encode([
                    'Haldi (Pure Organic Arishina)',
                    'Pure Organic Kumkuma',
                    'Pure Chandana (Sandalwood Powder)',
                    'Purified Ashtagandha Powder',
                    'Traditional Vibhuti (Bhasma)',
                    'Organic Lavancha Cotton Potli',
                    'Traditional Small Brass Diya Set'
                ]),
                'variants_json' => json_encode([
                    ['name' => 'Plastic Kit (7 Items)', 'price' => 600, 'mrp' => 799, 'stock' => 50],
                    ['name' => 'Eco-Friendly Reusable Tin Gift Kit', 'price' => 850, 'mrp' => 1099, 'stock' => 40]
                ]),
                'image_url' => '/assets/products/4338.png',
                'gallery_json' => json_encode(['/assets/products/4338.png', '/assets/products/3493.png', '/assets/brand/navami-logo-main.jpg']),
                'video_url' => '/assets/videos/1890.mp4',
                'stock' => 90,
                'rating' => 4.9,
                'reviews_count' => 142,
                'sold_count' => 420,
                'is_featured' => 1,
                'sort_order' => 1
            ],
            [
                'slug' => 'divine-lakshmi-potli',
                'name' => 'Divine Lakshmi Potli',
                'subtitle' => 'Auspicious Prosperity & Wealth Attraction Gift Set',
                'category' => 'Sacred Kits',
                'badge' => 'Festive Favorite • Free Delivery',
                'price' => 800,
                'mrp' => 999,
                'short_description' => 'Sacred brocade potli with Organic Arishina & Kumkuma jars, Diya set, Gomati Chakras, Lakshmi Coin, Glass Bangles & Shloka Letter.',
                'description' => 'Invite wealth, harmony, and Goddess Lakshmi’s divine grace into your home. Each handcrafted embroidered potli comes complete with courier delivery included and a special written letter detailing the step-by-step wealth attraction procedure and sacred Shloka. Ideal for Varamahalakshmi, Diwali, housewarmings & return gifts.',
                'benefits_json' => json_encode([
                    'Courier Charges Included Across India',
                    '10% OFF Automatically on Bulk Orders (5+)',
                    'Includes Step-by-Step Procedure & Shloka Letter',
                    'Authentic Gomati Chakras & Ancient Lakshmi Coin',
                    '100% Natural & Organic Kumkuma & Arishina'
                ]),
                'contents_json' => json_encode([
                    'Pure Organic Arishina (Turmeric) Glass Jar',
                    'Pure Organic Kumkuma (Vermilion) Glass Jar',
                    'Traditional Brass Diya Set',
                    'Sacred Gomati Chakras',
                    'Ancient Lakshmi Coin',
                    'Traditional Green & Gold Glass Bangles',
                    'Written Wealth Attraction Procedure & Shloka'
                ]),
                'variants_json' => json_encode([
                    ['name' => 'Single Sacred Potli Set', 'price' => 800, 'mrp' => 999, 'stock' => 45],
                    ['name' => 'Twin Family Pack (2 Potlis)', 'price' => 1520, 'mrp' => 1998, 'stock' => 25],
                    ['name' => 'Bulk Celebration Pack (5 Sets • 10% Off)', 'price' => 3600, 'mrp' => 4995, 'stock' => 15]
                ]),
                'image_url' => '/assets/products/2023.png',
                'gallery_json' => json_encode(['/assets/products/2023.png', '/assets/videos/3494.mp4']),
                'video_url' => '/assets/videos/3494.mp4',
                'stock' => 85,
                'rating' => 5.0,
                'reviews_count' => 98,
                'sold_count' => 310,
                'is_featured' => 1,
                'sort_order' => 2
            ],
            [
                'slug' => 'organic-arishina-kumkuma-duo',
                'name' => 'Organic Arishina & Kumkuma Jar Duo',
                'subtitle' => 'Cork-Stoppered Apothecary Jars • Chemical-Free',
                'category' => 'Daily Pooja',
                'badge' => 'Customer #1 Rated',
                'price' => 399,
                'mrp' => 499,
                'short_description' => 'Pure handmade Arishina (Haldi) and natural Kumkuma in keepsake glass jars. Cleanses negativity and brings auspicious fragrance.',
                'description' => 'Our signature duo loved by families across Bengaluru and Karnataka. Prepared without synthetic dyes, lead, or artificial chemicals in small batches so every pinch carries the authentic earthy aroma of pure turmeric and sacred kumkuma.',
                'benefits_json' => json_encode([
                    'Cleanses Negativity & Aura Protector',
                    'Nazar Protection & Positive Energy',
                    'Zero Synthetic Dyes or Lead Chemicals',
                    'Natural Fragrance & Skin-Safe Purity',
                    'Reusable Glass Jars with Gold/Cork Lids'
                ]),
                'contents_json' => json_encode([
                    'Pure Organic Arishina (Turmeric)',
                    'Pure Organic Kumkuma (Vermilion)'
                ]),
                'variants_json' => json_encode([
                    ['name' => 'Arishina + Kumkuma Combo Jars', 'price' => 399, 'mrp' => 499, 'stock' => 80],
                    ['name' => 'Only Organic Arishina Jar', 'price' => 200, 'mrp' => 260, 'stock' => 100],
                    ['name' => 'Only Organic Kumkuma Jar', 'price' => 250, 'mrp' => 320, 'stock' => 90]
                ]),
                'image_url' => '/assets/products/2607.png',
                'gallery_json' => json_encode(['/assets/products/2607.png', '/assets/products/4347.png']),
                'video_url' => '/assets/videos/1890.mp4',
                'stock' => 150,
                'rating' => 4.9,
                'reviews_count' => 215,
                'sold_count' => 680,
                'is_featured' => 1,
                'sort_order' => 3
            ],
            [
                'slug' => 'pure-organic-chandana',
                'name' => 'Pure Organic Chandana (Sandalwood)',
                'subtitle' => '100% Pure & Natural Sandalwood • Nothing Mixed',
                'category' => 'Daily Pooja',
                'badge' => '100% Pure Wood',
                'price' => 250,
                'mrp' => 320,
                'short_description' => 'Finely ground pure organic sandalwood powder for daily pooja, tilak, and natural cooling skincare. Zero fillers or synthetic perfume.',
                'description' => 'Experience the calming, divine scent of unadulterated Chandana. Traditionally prepared for daily abhisheka, tilak, and soothing herbal face rituals. Brings serenity, mental focus, and sacred purity to your pooja space.',
                'benefits_json' => json_encode([
                    '100% Pure Sandalwood — Nothing Mixed',
                    'Ideal for Daily Puja & Tilak',
                    'Gentle for Natural Skin Care',
                    'Brings Positivity & Calmness'
                ]),
                'contents_json' => json_encode(['100% Pure Organic Chandana Powder in Glass Jar']),
                'variants_json' => json_encode([
                    ['name' => '1g Trial Pack (₹250/gm)', 'price' => 250, 'mrp' => 320, 'stock' => 60],
                    ['name' => 'Pooja Essentials Jar', 'price' => 500, 'mrp' => 650, 'stock' => 35]
                ]),
                'image_url' => '/assets/products/2821.png',
                'gallery_json' => json_encode(['/assets/products/2821.png', '/assets/products/3493.png']),
                'video_url' => '',
                'stock' => 95,
                'rating' => 4.9,
                'reviews_count' => 64,
                'sold_count' => 190,
                'is_featured' => 1,
                'sort_order' => 4
            ],
            [
                'slug' => 'pure-organic-bhasma-vibhuti',
                'name' => 'Pure Organic Bhasma / Vibhuti',
                'subtitle' => 'Traditionally Prepared Sacred Ash for Everyday Use',
                'category' => 'Daily Pooja',
                'badge' => 'Launch Offer • 50% OFF',
                'price' => 100,
                'mrp' => 200,
                'short_description' => 'Sacred organic Vibhuti prepared via traditional methods with zero chemicals or added fragrance. Gentle, skin-friendly & energizing.',
                'description' => 'Prepared with reverence following traditional sacred methods from pure natural ingredients. Completely free from chalk, chemicals, or artificial perfumes. Promotes mental clarity, inner strength, calmness, and spiritual protection.',
                'benefits_json' => json_encode([
                    'Brings Positivity, Peace & Focus',
                    'Removes Negative Energies',
                    'Zero Chemicals & No Added Fragrance',
                    'Gentle & Safe for Daily Skin Application'
                ]),
                'contents_json' => json_encode(['Pure Organic Bhasma / Vibhuti']),
                'variants_json' => json_encode([
                    ['name' => 'Eco-Friendly Glass Jar', 'price' => 100, 'mrp' => 200, 'stock' => 95],
                    ['name' => 'Normal Plastic Jar', 'price' => 80, 'mrp' => 160, 'stock' => 120]
                ]),
                'image_url' => '/assets/products/3456.png',
                'gallery_json' => json_encode(['/assets/products/3456.png', '/assets/products/3493.png']),
                'video_url' => '',
                'stock' => 215,
                'rating' => 4.8,
                'reviews_count' => 87,
                'sold_count' => 340,
                'is_featured' => 1,
                'sort_order' => 5
            ],
            [
                'slug' => 'premium-organic-lavancha-potli',
                'name' => 'Premium Organic Lavancha (Vetiver Roots)',
                'subtitle' => 'The Fragrance of Nature • Handcrafted Cotton Potli',
                'category' => 'Aroma & Home',
                'badge' => 'Eco-Friendly • ₹140 Only',
                'price' => 140,
                'mrp' => 199,
                'short_description' => 'Natural sun-dried vetiver roots packed in a breathable Navami Creations cotton potli for wardrobes, cars, rooms & dhoop rituals.',
                'description' => 'Replace chemical air fresheners with the grounding, cooling aroma of pure organic Lavancha (Khus/Vetiver roots). Place inside wardrobes, shoe racks, or cars; gently squeeze the potli to refresh the earthy fragrance, or burn tiny strands with dhoop.',
                'benefits_json' => json_encode([
                    '100% Natural Sun-Dried Vetiver Roots',
                    'Long-Lasting Earthy Aroma for Wardrobes & Cars',
                    'Reusable Breathable Cotton Potli',
                    'Also Usable in Daily Dhoop / Incense'
                ]),
                'contents_json' => json_encode(['Organic Lavancha Vetiver Roots in Cotton Drawstring Potli']),
                'variants_json' => json_encode([
                    ['name' => 'Single Cotton Potli', 'price' => 140, 'mrp' => 199, 'stock' => 110],
                    ['name' => 'Home Refresh Pack (3 Potlis)', 'price' => 390, 'mrp' => 597, 'stock' => 50]
                ]),
                'image_url' => '/assets/products/4158.png',
                'gallery_json' => json_encode(['/assets/products/4158.png']),
                'video_url' => '',
                'stock' => 160,
                'rating' => 4.9,
                'reviews_count' => 73,
                'sold_count' => 290,
                'is_featured' => 1,
                'sort_order' => 6
            ],
            [
                'slug' => 'navami-arishina-champa-shashti',
                'name' => 'Navami Pure Organic Arishina (Haldi)',
                'subtitle' => 'Auspicious Kumta Harvest • Pure Turmeric Jar',
                'category' => 'Daily Pooja',
                'badge' => 'Limited Batch Purity',
                'price' => 200,
                'mrp' => 260,
                'short_description' => 'Pure, vibrant, chemical-free organic Arishina prized for Lord Subramanya pooja, daily rituals, and auspicious healing traditions.',
                'description' => 'Harvested and stone-milled with care, Navami Arishina radiates a golden hue and rich natural curcumin aroma. Traditionally used for auspicious lamp rituals, Champa Shashti prayers, wedding haldi ceremonies, and sacred daily worship.',
                'benefits_json' => json_encode([
                    '100% Pure Organic Turmeric — Zero Additives',
                    'Auspicious for Daily Puja & Special Vratas',
                    'Rich Natural Golden Pigment & Aroma',
                    'Sealed Fresh in Premium Glass Jar'
                ]),
                'contents_json' => json_encode(['Pure Organic Arishina (Turmeric) Jar']),
                'variants_json' => json_encode([
                    ['name' => 'Standard Glass Jar', 'price' => 200, 'mrp' => 260, 'stock' => 85],
                    ['name' => 'Large Festive Jar', 'price' => 380, 'mrp' => 499, 'stock' => 40]
                ]),
                'image_url' => '/assets/products/4347.png',
                'gallery_json' => json_encode(['/assets/products/4347.png', '/assets/products/2607.png']),
                'video_url' => '',
                'stock' => 125,
                'rating' => 4.9,
                'reviews_count' => 91,
                'sold_count' => 275,
                'is_featured' => 0,
                'sort_order' => 7
            ],
            [
                'slug' => 'pooja-essentials-ashtagandha-combo',
                'name' => 'Ashtagandha & 5-Powder Temple Collection',
                'subtitle' => 'Purified & Energised Sacred Powders',
                'category' => 'Daily Pooja',
                'badge' => 'Temple Grade',
                'price' => 150,
                'mrp' => 210,
                'short_description' => 'Purified & energised Ashtagandha powder (₹150), or bundle all 5 sacred temple powders together for complete daily worship.',
                'description' => 'Crafted for devotees who cherish purity in their daily prayer routine. Choose individual Purified Ashtagandha Powder or bring home all five sacred powders (Ashtagandha, Vibhuti, Chandana, Arishina, and Kumkuma) in one value collection.',
                'benefits_json' => json_encode([
                    'Purified & Energised for Daily Pooja',
                    '100% Organic & Safe for Daily Tilak',
                    'Zero Chemicals or Artificial Fillers',
                    'Special Discounts on Bulk & Temple Orders'
                ]),
                'contents_json' => json_encode(['Purified Ashtagandha Powder (or Full 5-Powder Collection)']),
                'variants_json' => json_encode([
                    ['name' => 'Ashtagandha Powder (Single)', 'price' => 150, 'mrp' => 210, 'stock' => 75],
                    ['name' => 'Complete 5-Powder Temple Combo', 'price' => 1150, 'mrp' => 1400, 'stock' => 25]
                ]),
                'image_url' => '/assets/products/3493.png',
                'gallery_json' => json_encode(['/assets/products/3493.png']),
                'video_url' => '',
                'stock' => 100,
                'rating' => 4.9,
                'reviews_count' => 54,
                'sold_count' => 165,
                'is_featured' => 0,
                'sort_order' => 8
            ]
        ];

        $insertProd = $pdo->prepare('
            INSERT INTO products (
                slug, name, subtitle, category, badge, price, mrp,
                short_description, description, benefits_json, contents_json,
                variants_json, image_url, gallery_json, video_url,
                stock, rating, reviews_count, sold_count, is_featured, sort_order
            ) VALUES (
                :slug, :name, :subtitle, :category, :badge, :price, :mrp,
                :short_description, :description, :benefits_json, :contents_json,
                :variants_json, :image_url, :gallery_json, :video_url,
                :stock, :rating, :reviews_count, :sold_count, :is_featured, :sort_order
            )
        ');
        foreach ($seedProducts as $p) {
            $insertProd->execute($p);
        }
    }

    $testCount = (int)$pdo->query('SELECT COUNT(*) FROM testimonials')->fetchColumn();
    if ($testCount === 0) {
        $seedTestimonials = [
            [
                'customer_name' => 'Sharath Mudkani',
                'location' => 'Bengaluru',
                'product_name' => 'Organic Arishina & Kumkuma Duo',
                'rating' => 5,
                'quote' => 'The fragrance itself says a lot about the quality of the product. I also loved the tiny handwritten "Thank You" note — such a sweet and personal touch. You can really feel the care and effort behind the product.',
                'original_note' => 'Verified WhatsApp Review',
                'screenshot_url' => '/assets/testimonials/165.jpg'
            ],
            [
                'customer_name' => 'Manjushree Vyoma',
                'location' => 'Bengaluru',
                'product_name' => 'Organic Arishina & Kumkuma',
                'rating' => 5,
                'quote' => 'The arshina and kumkuma was so good and my mom liked it very much. The packaging and the jars were so cute and beautiful. Everyone should know the value of Pure organic Arishina and Kumkuma in this era!',
                'original_note' => 'Verified WhatsApp Review',
                'screenshot_url' => '/assets/testimonials/162.jpg'
            ],
            [
                'customer_name' => 'Bhanu P',
                'location' => 'Karnataka',
                'product_name' => 'Navami Arishina & Kumkuma',
                'rating' => 5,
                'quote' => 'Arishina-Kumkuma is not just decorative — it is our culture and tradition. Preparing it without any artificial chemicals, using pure ingredients with so much love is truly special. Pure happiness to see and pride to use!',
                'original_note' => 'Translated from Kannada Post',
                'screenshot_url' => '/assets/testimonials/156.jpg'
            ],
            [
                'customer_name' => 'Megha Hegde',
                'location' => 'Karnataka',
                'product_name' => 'Organic Arishina & Kumkuma',
                'rating' => 5,
                'quote' => 'Ordered organic Arishina and Kumkuma from Navami Creations. The packing was lovely and the natural fragrance of both Arishina and Kumkuma was wonderful. Wishing your venture great heights!',
                'original_note' => 'Translated from Kannada WhatsApp',
                'screenshot_url' => '/assets/testimonials/159.jpg'
            ],
            [
                'customer_name' => 'Girish Reader',
                'location' => 'Bengaluru',
                'product_name' => 'Navami Satva Gift Pack',
                'rating' => 5,
                'quote' => 'Loved the packaging and looks! Both my mom and wife tried it and loved it — especially the authentic natural fragrance.',
                'original_note' => 'Verified WhatsApp Review',
                'screenshot_url' => '/assets/testimonials/153.jpg'
            ],
            [
                'customer_name' => 'Shilpashree Np',
                'location' => 'Bengaluru',
                'product_name' => 'Customised Gift Packs',
                'rating' => 5,
                'quote' => 'Too good! My sister got one for herself as soon as it arrived — we all liked it. Thanks for the beautiful customisation!',
                'original_note' => 'Verified WhatsApp Review',
                'screenshot_url' => '/assets/testimonials/150.jpg'
            ]
        ];

        $insertTest = $pdo->prepare('
            INSERT INTO testimonials (customer_name, location, product_name, rating, quote, original_note, screenshot_url)
            VALUES (:customer_name, :location, :product_name, :rating, :quote, :original_note, :screenshot_url)
        ');
        foreach ($seedTestimonials as $t) {
            $insertTest->execute($t);
        }
    }
}

function getAllSettings(PDO $pdo): array {
    $rows = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $out[$r['setting_key']] = $r['setting_value'];
    }
    return $out;
}

function getSetting(PDO $pdo, string $key, string $fallback = ''): string {
    $stmt = $pdo->prepare('SELECT setting_value FROM settings WHERE setting_key = ?');
    $stmt->execute([$key]);
    $val = $stmt->fetchColumn();
    return $val !== false ? (string)$val : $fallback;
}

function setSetting(PDO $pdo, string $key, string $value): void {
    $sql = isMysql()
        ? 'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
        : 'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value';
    $pdo->prepare($sql)->execute([$key, $value]);
}

function hashAdminPassword(string $password): string {
    return hash('sha256', 'navami-satva:' . $password);
}

function parseProductRow(?array $row): ?array {
    if (!$row) return null;
    $row['id'] = (int)$row['id'];
    $row['price'] = (int)$row['price'];
    $row['mrp'] = (int)$row['mrp'];
    $row['stock'] = (int)$row['stock'];
    $row['rating'] = (float)$row['rating'];
    $row['reviews_count'] = (int)$row['reviews_count'];
    $row['sold_count'] = (int)$row['sold_count'];
    $row['sort_order'] = (int)$row['sort_order'];
    $row['benefits'] = json_decode($row['benefits_json'] ?: '[]', true) ?: [];
    $row['contents'] = json_decode($row['contents_json'] ?: '[]', true) ?: [];
    $row['variants'] = json_decode($row['variants_json'] ?: '[]', true) ?: [];
    $row['gallery'] = json_decode($row['gallery_json'] ?: '[]', true) ?: [];
    $row['is_featured'] = (bool)$row['is_featured'];
    $row['is_active'] = (bool)$row['is_active'];
    return $row;
}
