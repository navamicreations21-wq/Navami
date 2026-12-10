<?php
require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function jsonOut($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $msg, int $status = 400): void {
    jsonOut(['error' => $msg], $status);
}

function readJsonBody(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string {
    $pad = strlen($data) % 4;
    if ($pad) {
        $data .= str_repeat('=', 4 - $pad);
    }
    return base64_decode(strtr($data, '-_', '+/')) ?: '';
}

function createAdminToken(string $username = 'navami-owner'): string {
    $payload = base64UrlEncode(json_encode([
        'sub' => $username,
        'iat' => time() * 1000,
        'exp' => (time() + 86400 * 7) * 1000
    ]));
    $sig = base64UrlEncode(hash_hmac('sha256', $payload, ADMIN_TOKEN_SECRET, true));
    return $payload . '.' . $sig;
}

function getBearerToken(): string {
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';
    if (!$header && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower($k) === 'authorization') {
                $header = $v;
                break;
            }
        }
    }
    if (stripos($header, 'Bearer ') === 0) {
        return trim(substr($header, 7));
    }
    return '';
}

function requireAdmin(): array {
    $token = getBearerToken();
    if (!$token || strpos($token, '.') === false) {
        jsonError('Unauthorized. Please sign in to Admin.', 401);
    }
    [$payload, $sig] = explode('.', $token, 2);
    $expected = base64UrlEncode(hash_hmac('sha256', $payload, ADMIN_TOKEN_SECRET, true));
    if (!hash_equals($expected, $sig)) {
        jsonError('Unauthorized. Invalid session.', 401);
    }
    $decoded = json_decode(base64UrlDecode($payload), true);
    if (!$decoded || ($decoded['exp'] ?? 0) < (time() * 1000)) {
        jsonError('Session expired. Please sign in again.', 401);
    }
    return $decoded;
}

function getRazorpayConfig(PDO $pdo): array {
    $keyId = trim(getSetting($pdo, 'razorpay_key_id', ''));
    $keySecret = trim(getSetting($pdo, 'razorpay_key_secret', ''));
    $enabled = getSetting($pdo, 'razorpay_enabled', 'false') === 'true';
    return [
        'keyId' => $keyId,
        'keySecret' => $keySecret,
        'enabled' => ($enabled && $keyId !== '' && $keySecret !== '')
    ];
}

function getPublicSettings(PDO $pdo): array {
    $s = getAllSettings($pdo);
    $rzp = getRazorpayConfig($pdo);
    return [
        'store_name' => $s['store_name'] ?? 'Navami Satva',
        'legal_name' => $s['legal_name'] ?? 'Navami Creations',
        'tagline' => $s['tagline'] ?? '',
        'email' => $s['email'] ?? 'navamicreations21@gmail.com',
        'whatsapp_number' => $s['whatsapp_number'] ?? '917483493989',
        'display_phone' => $s['display_phone'] ?? '+91 7483493989',
        'upi_id' => $s['upi_id'] ?? '7483493989@upi',
        'manufacturing_address' => $s['manufacturing_address'] ?? '',
        'office_address' => $s['office_address'] ?? '',
        'free_shipping_threshold' => (int)($s['free_shipping_threshold'] ?? 499),
        'shipping_fee' => (int)($s['shipping_fee'] ?? 49),
        'bulk_discount_min_qty' => (int)($s['bulk_discount_min_qty'] ?? 5),
        'bulk_discount_percent' => (int)($s['bulk_discount_percent'] ?? 10),
        'welcome_coupon_code' => $s['welcome_coupon_code'] ?? 'SATVA10',
        'welcome_coupon_percent' => (int)($s['welcome_coupon_percent'] ?? 10),
        'razorpay_enabled' => $rzp['enabled'],
        'razorpay_key_id' => $rzp['enabled'] ? $rzp['keyId'] : ''
    ];
}

function computeOrderTotals(PDO $pdo, array $items, string $couponCode = ''): array {
    if (empty($items)) {
        throw new Exception('Your cart is empty.');
    }
    $settings = getPublicSettings($pdo);
    $resolvedItems = [];
    $subtotal = 0;
    $totalQty = 0;

    $stmtProd = $pdo->prepare('SELECT * FROM products WHERE id = ? AND is_active = 1');

    foreach ($items as $item) {
        $qty = max(1, min(100, (int)($item['quantity'] ?? 1)));
        $stmtProd->execute([(int)($item['productId'] ?? 0)]);
        $prodRow = $stmtProd->fetch();
        if (!$prodRow) {
            throw new Exception('Selected product is no longer available.');
        }
        $product = parseProductRow($prodRow);
        $unitPrice = $product['price'];
        $variantName = trim((string)($item['variantName'] ?? ''));

        if (!empty($product['variants'])) {
            $matched = null;
            foreach ($product['variants'] as $v) {
                if ($variantName !== '' && ($v['name'] ?? '') === $variantName) {
                    $matched = $v;
                    break;
                }
            }
            if (!$matched) {
                $matched = $product['variants'][0];
            }
            $unitPrice = (int)$matched['price'];
            $variantName = (string)$matched['name'];
        }

        $lineTotal = $unitPrice * $qty;
        $subtotal += $lineTotal;
        $totalQty += $qty;

        $resolvedItems[] = [
            'product_id' => $product['id'],
            'product_name' => $product['name'],
            'variant_name' => $variantName,
            'unit_price' => $unitPrice,
            'quantity' => $qty,
            'line_total' => $lineTotal,
            'image_url' => $product['image_url']
        ];
    }

    $discountPercent = 0;
    $appliedDiscountLabel = '';
    $cleanCode = strtoupper(trim($couponCode));

    if ($totalQty >= $settings['bulk_discount_min_qty']) {
        $discountPercent = $settings['bulk_discount_percent'];
        $appliedDiscountLabel = "Bulk Blessing ({$discountPercent}% Off)";
    } elseif ($cleanCode !== '' && $cleanCode === strtoupper($settings['welcome_coupon_code'])) {
        $discountPercent = $settings['welcome_coupon_percent'];
        $appliedDiscountLabel = "Coupon {$cleanCode} ({$discountPercent}% Off)";
    }

    $discountAmount = (int)round(($subtotal * $discountPercent) / 100);
    $afterDiscount = max(0, $subtotal - $discountAmount);
    $shippingFee = ($afterDiscount >= $settings['free_shipping_threshold'] || $afterDiscount === 0)
        ? 0
        : $settings['shipping_fee'];
    $totalAmount = $afterDiscount + $shippingFee;

    return [
        'items' => $resolvedItems,
        'totalQty' => $totalQty,
        'subtotal' => $subtotal,
        'discountAmount' => $discountAmount,
        'appliedDiscountLabel' => $appliedDiscountLabel,
        'shippingFee' => $shippingFee,
        'totalAmount' => $totalAmount,
        'freeShippingThreshold' => $settings['free_shipping_threshold']
    ];
}

function slugify(string $str): string {
    $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $str), '-'));
    return $slug ?: ('product-' . time());
}

function attachOrderItems(PDO $pdo, array $orders): array {
    $stmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
    foreach ($orders as &$o) {
        $o['id'] = (int)$o['id'];
        $o['subtotal'] = (int)$o['subtotal'];
        $o['discount_amount'] = (int)$o['discount_amount'];
        $o['shipping_fee'] = (int)$o['shipping_fee'];
        $o['total_amount'] = (int)$o['total_amount'];
        $stmt->execute([$o['id']]);
        $o['items'] = $stmt->fetchAll();
    }
    return $orders;
}

// ==========================================
// ROUTER
// ==========================================
$route = trim((string)($_GET['route'] ?? ''), '/');
$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = getDb();

    // GET /api/health
    if ($method === 'GET' && $route === 'health') {
        jsonOut(['ok' => true, 'service' => 'navami-satva-php-api', 'driver' => DB_DRIVER, 'timestamp' => gmdate('c')]);
    }

    // GET /api/storefront
    if ($method === 'GET' && $route === 'storefront') {
        $rows = $pdo->query('SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, id DESC')->fetchAll();
        $products = array_map('parseProductRow', $rows);
        $testimonials = $pdo->query('SELECT * FROM testimonials ORDER BY id ASC')->fetchAll();
        $categories = array_values(array_unique(array_map(fn($p) => $p['category'], $products)));
        jsonOut([
            'settings' => getPublicSettings($pdo),
            'categories' => $categories,
            'products' => $products,
            'testimonials' => $testimonials
        ]);
    }

    // GET /api/products
    if ($method === 'GET' && $route === 'products') {
        $rows = $pdo->query('SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order ASC, id DESC')->fetchAll();
        $products = array_map('parseProductRow', $rows);
        $cat = $_GET['category'] ?? '';
        $q = strtolower(trim((string)($_GET['q'] ?? '')));
        if ($cat && $cat !== 'All') {
            $products = array_values(array_filter($products, fn($p) => strtolower($p['category']) === strtolower($cat)));
        }
        if ($q !== '') {
            $products = array_values(array_filter($products, fn($p) =>
                str_contains(strtolower($p['name']), $q) ||
                str_contains(strtolower($p['subtitle'] ?? ''), $q) ||
                str_contains(strtolower($p['short_description']), $q)
            ));
        }
        jsonOut($products);
    }

    // GET /api/products/:slug
    if ($method === 'GET' && preg_match('#^products/([^/]+)$#', $route, $m)) {
        $stmt = $pdo->prepare('SELECT * FROM products WHERE slug = ? AND is_active = 1');
        $stmt->execute([$m[1]]);
        $row = $stmt->fetch();
        if (!$row) jsonError('Product not found', 404);
        jsonOut(parseProductRow($row));
    }

    // POST /api/cart/quote
    if ($method === 'POST' && $route === 'cart/quote') {
        $body = readJsonBody();
        $quote = computeOrderTotals($pdo, $body['items'] ?? [], (string)($body['couponCode'] ?? ''));
        jsonOut($quote);
    }

    // POST /api/orders
    if ($method === 'POST' && $route === 'orders') {
        $body = readJsonBody();
        $customerName = trim((string)($body['customerName'] ?? ''));
        $customerPhone = preg_replace('/\D/', '', (string)($body['customerPhone'] ?? ''));
        $shippingAddress = trim((string)($body['shippingAddress'] ?? ''));
        $city = trim((string)($body['city'] ?? ''));
        $state = trim((string)($body['state'] ?? 'Karnataka'));
        $pincode = trim((string)($body['pincode'] ?? ''));

        if ($customerName === '' || $shippingAddress === '' || $city === '') {
            jsonError('Please complete all required delivery details.');
        }
        if (strlen($customerPhone) < 10) {
            jsonError('Please enter a valid 10-digit mobile number.');
        }
        if (!preg_match('/^\d{6}$/', $pincode)) {
            jsonError('Please enter a valid 6-digit pincode.');
        }

        $quote = computeOrderTotals($pdo, $body['items'] ?? [], (string)($body['couponCode'] ?? ''));
        $allowedMethods = ['COD', 'UPI_INTENT', 'RAZORPAY'];
        $payMethod = in_array($body['paymentMethod'] ?? 'COD', $allowedMethods, true) ? $body['paymentMethod'] : 'COD';

        $orderNumber = 'NS-' . date('Y') . '-' . random_int(100000, 999999);
        $initPayStatus = $payMethod === 'COD' ? 'COD_PENDING' : 'PENDING';
        $initOrderStatus = $payMethod === 'COD' ? 'CONFIRMED' : 'PLACED';
        $now = gmdate('Y-m-d H:i:s');

        $pdo->beginTransaction();
        try {
            $stmtOrder = $pdo->prepare('
                INSERT INTO orders (
                    order_number, customer_name, customer_phone, customer_email,
                    shipping_address, city, state, pincode, occasion_note,
                    payment_method, payment_status, order_status,
                    subtotal, discount_amount, shipping_fee, total_amount, coupon_code,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ');
            $stmtOrder->execute([
                $orderNumber,
                $customerName,
                substr($customerPhone, -10),
                trim((string)($body['customerEmail'] ?? '')),
                $shippingAddress,
                $city,
                $state ?: 'Karnataka',
                $pincode,
                trim((string)($body['occasionNote'] ?? '')),
                $payMethod,
                $initPayStatus,
                $initOrderStatus,
                $quote['subtotal'],
                $quote['discountAmount'],
                $quote['shippingFee'],
                $quote['totalAmount'],
                $quote['appliedDiscountLabel'] ?: strtoupper(trim((string)($body['couponCode'] ?? ''))),
                $now,
                $now
            ]);

            $orderId = (int)$pdo->lastInsertId();
            $stmtItem = $pdo->prepare('
                INSERT INTO order_items (
                    order_id, product_id, product_name, variant_name,
                    unit_price, quantity, line_total, image_url
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ');
            $stmtStock = $pdo->prepare(
                'UPDATE products SET sold_count = sold_count + ?, stock = CASE WHEN stock >= ? THEN stock - ? ELSE 0 END WHERE id = ?'
            );

            foreach ($quote['items'] as $line) {
                $stmtItem->execute([
                    $orderId,
                    $line['product_id'],
                    $line['product_name'],
                    $line['variant_name'],
                    $line['unit_price'],
                    $line['quantity'],
                    $line['line_total'],
                    $line['image_url']
                ]);
                $stmtStock->execute([$line['quantity'], $line['quantity'], $line['quantity'], $line['product_id']]);
            }

            $pdo->commit();

            $created = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
            $created->execute([$orderId]);
            $orderRow = attachOrderItems($pdo, [$created->fetch()])[0];
            $rzp = getRazorpayConfig($pdo);

            jsonOut([
                'order' => $orderRow,
                'razorpay' => $rzp['enabled'] ? ['enabled' => true, 'keyId' => $rzp['keyId']] : ['enabled' => false]
            ], 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    // POST /api/razorpay/create-order
    if ($method === 'POST' && $route === 'razorpay/create-order') {
        $body = readJsonBody();
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE order_number = ?');
        $stmt->execute([(string)($body['orderNumber'] ?? '')]);
        $order = $stmt->fetch();
        if (!$order) jsonError('Order not found', 404);

        $rzp = getRazorpayConfig($pdo);
        if (!$rzp['enabled']) {
            jsonOut([
                'configured' => false,
                'error' => 'Razorpay API keys are not configured yet. Add Key ID & Secret in Admin -> Razorpay & Settings.'
            ], 400);
        }

        $ch = curl_init('https://api.razorpay.com/v1/orders');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_USERPWD => $rzp['keyId'] . ':' . $rzp['keySecret'],
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_POSTFIELDS => json_encode([
                'amount' => ((int)$order['total_amount']) * 100,
                'currency' => 'INR',
                'receipt' => $order['order_number'],
                'notes' => [
                    'customer_name' => $order['customer_name'],
                    'customer_phone' => $order['customer_phone']
                ]
            ])
        ]);
        $resp = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        $data = json_decode((string)$resp, true) ?: [];
        if ($httpCode < 200 || $httpCode >= 300 || empty($data['id'])) {
            jsonError($data['error']['description'] ?? 'Razorpay order creation failed', 502);
        }

        $pdo->prepare('UPDATE orders SET razorpay_order_id = ?, updated_at = ? WHERE id = ?')
            ->execute([$data['id'], gmdate('Y-m-d H:i:s'), $order['id']]);

        jsonOut([
            'configured' => true,
            'keyId' => $rzp['keyId'],
            'razorpayOrderId' => $data['id'],
            'amount' => $data['amount'],
            'currency' => $data['currency'],
            'orderNumber' => $order['order_number']
        ]);
    }

    // POST /api/razorpay/verify
    if ($method === 'POST' && $route === 'razorpay/verify') {
        $body = readJsonBody();
        $rzp = getRazorpayConfig($pdo);
        if ($rzp['keySecret'] === '') {
            jsonError('Razorpay Secret not configured');
        }
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE order_number = ?');
        $stmt->execute([(string)($body['orderNumber'] ?? '')]);
        $order = $stmt->fetch();
        if (!$order) jsonError('Order not found', 404);

        $rzpOrderId = (string)($body['razorpay_order_id'] ?? '');
        $rzpPayId = (string)($body['razorpay_payment_id'] ?? '');
        $rzpSig = (string)($body['razorpay_signature'] ?? '');

        $expected = hash_hmac('sha256', $rzpOrderId . '|' . $rzpPayId, $rzp['keySecret']);
        if (!hash_equals($expected, $rzpSig)) {
            $pdo->prepare("UPDATE orders SET payment_status = 'FAILED', updated_at = ? WHERE id = ?")
                ->execute([gmdate('Y-m-d H:i:s'), $order['id']]);
            jsonOut(['verified' => false, 'error' => 'Payment signature verification failed'], 400);
        }

        $pdo->prepare("
            UPDATE orders SET payment_status = 'PAID', order_status = 'CONFIRMED',
            razorpay_order_id = ?, razorpay_payment_id = ?, razorpay_signature = ?, updated_at = ?
            WHERE id = ?
        ")->execute([$rzpOrderId, $rzpPayId, $rzpSig, gmdate('Y-m-d H:i:s'), $order['id']]);

        $stmt->execute([$order['order_number']]);
        $updated = attachOrderItems($pdo, [$stmt->fetch()])[0];
        jsonOut(['verified' => true, 'order' => $updated]);
    }

    // POST /api/orders/:orderNumber/upi-reference
    if ($method === 'POST' && preg_match('#^orders/([^/]+)/upi-reference$#', $route, $m)) {
        $body = readJsonBody();
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE order_number = ?');
        $stmt->execute([$m[1]]);
        $order = $stmt->fetch();
        if (!$order) jsonError('Order not found', 404);

        $ref = trim((string)($body['upiRef'] ?? 'UPI-PAID')) ?: 'UPI-PAID';
        $pdo->prepare("
            UPDATE orders SET payment_status = 'VERIFICATION_PENDING', order_status = 'CONFIRMED',
            razorpay_payment_id = ?, updated_at = ? WHERE id = ?
        ")->execute([$ref, gmdate('Y-m-d H:i:s'), $order['id']]);

        $stmt->execute([$m[1]]);
        jsonOut(['order' => attachOrderItems($pdo, [$stmt->fetch()])[0]]);
    }

    // GET /api/orders/track
    if ($method === 'GET' && $route === 'orders/track') {
        $orderNumber = strtoupper(trim((string)($_GET['orderNumber'] ?? '')));
        $phone = substr(preg_replace('/\D/', '', (string)($_GET['phone'] ?? '')), -10);
        if ($orderNumber === '' && $phone === '') {
            jsonError('Provide an Order ID or 10-digit phone number.');
        }

        $orders = [];
        if ($orderNumber !== '') {
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?');
            $stmt->execute([$orderNumber]);
            $row = $stmt->fetch();
            if ($row && ($phone === '' || $row['customer_phone'] === $phone)) {
                $orders = [$row];
            }
        } elseif (strlen($phone) === 10) {
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE customer_phone = ? ORDER BY id DESC LIMIT 10');
            $stmt->execute([$phone]);
            $orders = $stmt->fetchAll();
        }

        if (empty($orders)) {
            jsonError('No matching order found. Please check your Order ID or phone number.', 404);
        }
        jsonOut(attachOrderItems($pdo, $orders));
    }

    // ==========================================
    // ADMIN ROUTES
    // ==========================================

    // POST /api/admin/login
    if ($method === 'POST' && $route === 'admin/login') {
        $body = readJsonBody();
        $pw = (string)($body['password'] ?? '');
        $storedHash = getSetting($pdo, 'admin_password_hash', '');
        if (!hash_equals($storedHash, hashAdminPassword($pw))) {
            jsonError('Invalid admin password.', 401);
        }
        jsonOut([
            'token' => createAdminToken('navami-owner'),
            'storeName' => getSetting($pdo, 'store_name', 'Navami Satva')
        ]);
    }

    // GET /api/admin/dashboard
    if ($method === 'GET' && $route === 'admin/dashboard') {
        requireAdmin();
        $orderStats = $pdo->query("
            SELECT
                COUNT(*) AS total_orders,
                COALESCE(SUM(CASE WHEN order_status != 'CANCELLED' THEN total_amount ELSE 0 END), 0) AS total_revenue,
                COALESCE(SUM(CASE WHEN order_status IN ('PLACED', 'CONFIRMED', 'PACKED') THEN 1 ELSE 0 END), 0) AS pending_orders,
                COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN 1 ELSE 0 END), 0) AS paid_orders
            FROM orders
        ")->fetch();
        $productStats = $pdo->query('
            SELECT
                COUNT(*) AS total_products,
                COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active_products,
                COALESCE(SUM(CASE WHEN stock <= 15 AND is_active = 1 THEN 1 ELSE 0 END), 0) AS low_stock_products,
                COALESCE(SUM(sold_count), 0) AS total_units_sold
            FROM products
        ')->fetch();
        $recent = $pdo->query('SELECT * FROM orders ORDER BY id DESC LIMIT 8')->fetchAll();

        jsonOut([
            'orderStats' => array_map('intval', $orderStats),
            'productStats' => array_map('intval', $productStats),
            'recentOrders' => attachOrderItems($pdo, $recent),
            'razorpayConfigured' => getRazorpayConfig($pdo)['enabled']
        ]);
    }

    // GET /api/admin/products
    if ($method === 'GET' && $route === 'admin/products') {
        requireAdmin();
        $rows = $pdo->query('SELECT * FROM products ORDER BY sort_order ASC, id DESC')->fetchAll();
        jsonOut(array_map('parseProductRow', $rows));
    }

    // POST /api/admin/products
    if ($method === 'POST' && $route === 'admin/products') {
        requireAdmin();
        $body = readJsonBody();
        $name = trim((string)($body['name'] ?? ''));
        if ($name === '') jsonError('Product name is required.');

        $baseSlug = slugify((string)($body['slug'] ?? $name));
        $stmtChk = $pdo->prepare('SELECT id FROM products WHERE slug = ?');
        $stmtChk->execute([$baseSlug]);
        $finalSlug = $stmtChk->fetch() ? ($baseSlug . '-' . substr((string)time(), -4)) : $baseSlug;

        $price = max(1, (int)($body['price'] ?? 199));
        $mrp = max($price, (int)($body['mrp'] ?? $price));
        $img = trim((string)($body['image_url'] ?? '/assets/products/3493.png')) ?: '/assets/products/3493.png';

        $pdo->prepare('
            INSERT INTO products (
                slug, name, subtitle, category, badge, price, mrp,
                short_description, description, benefits_json, contents_json,
                variants_json, image_url, gallery_json, video_url,
                stock, rating, reviews_count, sold_count, is_featured, is_active, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ')->execute([
            $finalSlug,
            $name,
            trim((string)($body['subtitle'] ?? '')),
            trim((string)($body['category'] ?? 'Daily Pooja')),
            trim((string)($body['badge'] ?? '')),
            $price,
            $mrp,
            trim((string)($body['short_description'] ?? $name)),
            trim((string)($body['description'] ?? ($body['short_description'] ?? $name))),
            json_encode(is_array($body['benefits'] ?? null) ? $body['benefits'] : []),
            json_encode(is_array($body['contents'] ?? null) ? $body['contents'] : []),
            json_encode(is_array($body['variants'] ?? null) ? $body['variants'] : []),
            $img,
            json_encode(is_array($body['gallery'] ?? null) ? $body['gallery'] : [$img]),
            trim((string)($body['video_url'] ?? '')),
            max(0, (int)($body['stock'] ?? 50)),
            (float)($body['rating'] ?? 4.9),
            (int)($body['reviews_count'] ?? 12),
            (int)($body['sold_count'] ?? 0),
            !empty($body['is_featured']) ? 1 : 0,
            ($body['is_active'] ?? true) ? 1 : 0,
            (int)($body['sort_order'] ?? 10)
        ]);

        $newId = (int)$pdo->lastInsertId();
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $stmt->execute([$newId]);
        jsonOut(parseProductRow($stmt->fetch()), 201);
    }

    // PUT /api/admin/products/:id
    if ($method === 'PUT' && preg_match('#^admin/products/(\d+)$#', $route, $m)) {
        requireAdmin();
        $id = (int)$m[1];
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) jsonError('Product not found.', 404);

        $body = readJsonBody();
        $price = max(1, (int)($body['price'] ?? $existing['price']));
        $mrp = max($price, (int)($body['mrp'] ?? $existing['mrp']));

        $pdo->prepare('
            UPDATE products SET
                name = ?, subtitle = ?, category = ?, badge = ?, price = ?, mrp = ?,
                short_description = ?, description = ?, benefits_json = ?, contents_json = ?,
                variants_json = ?, image_url = ?, gallery_json = ?, video_url = ?,
                stock = ?, is_featured = ?, is_active = ?, sort_order = ?, updated_at = ?
            WHERE id = ?
        ')->execute([
            trim((string)($body['name'] ?? $existing['name'])),
            trim((string)($body['subtitle'] ?? $existing['subtitle'])),
            trim((string)($body['category'] ?? $existing['category'])),
            trim((string)($body['badge'] ?? $existing['badge'])),
            $price,
            $mrp,
            trim((string)($body['short_description'] ?? $existing['short_description'])),
            trim((string)($body['description'] ?? $existing['description'])),
            is_array($body['benefits'] ?? null) ? json_encode($body['benefits']) : $existing['benefits_json'],
            is_array($body['contents'] ?? null) ? json_encode($body['contents']) : $existing['contents_json'],
            is_array($body['variants'] ?? null) ? json_encode($body['variants']) : $existing['variants_json'],
            trim((string)($body['image_url'] ?? $existing['image_url'])),
            is_array($body['gallery'] ?? null) ? json_encode($body['gallery']) : $existing['gallery_json'],
            trim((string)($body['video_url'] ?? $existing['video_url'])),
            max(0, (int)($body['stock'] ?? $existing['stock'])),
            array_key_exists('is_featured', $body) ? ($body['is_featured'] ? 1 : 0) : $existing['is_featured'],
            array_key_exists('is_active', $body) ? ($body['is_active'] ? 1 : 0) : $existing['is_active'],
            (int)($body['sort_order'] ?? $existing['sort_order']),
            gmdate('Y-m-d H:i:s'),
            $id
        ]);

        $stmt->execute([$id]);
        jsonOut(parseProductRow($stmt->fetch()));
    }

    // DELETE /api/admin/products/:id
    if ($method === 'DELETE' && preg_match('#^admin/products/(\d+)$#', $route, $m)) {
        requireAdmin();
        $id = (int)$m[1];
        $stmt = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) jsonError('Product not found.', 404);
        jsonOut(['deleted' => true, 'id' => $id]);
    }

    // POST /api/admin/upload
    if ($method === 'POST' && $route === 'admin/upload') {
        requireAdmin();
        if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            jsonError('No valid file uploaded.');
        }
        if (!is_dir(UPLOADS_DIR)) {
            mkdir(UPLOADS_DIR, 0755, true);
        }
        $ext = strtolower(pathinfo($_FILES['file']['name'] ?? 'img.png', PATHINFO_EXTENSION)) ?: 'png';
        $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4'];
        if (!in_array($ext, $allowedExt, true)) {
            jsonError('Unsupported file type.');
        }
        $filename = time() . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
        $dest = UPLOADS_DIR . '/' . $filename;
        if (!move_uploaded_file($_FILES['file']['tmp_name'], $dest)) {
            jsonError('Failed to save uploaded file.', 500);
        }
        jsonOut(['url' => '/uploads/' . $filename, 'filename' => $filename]);
    }

    // GET /api/admin/orders
    if ($method === 'GET' && $route === 'admin/orders') {
        requireAdmin();
        $rows = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
        $status = $_GET['status'] ?? '';
        $q = strtolower(trim((string)($_GET['q'] ?? '')));
        if ($status && $status !== 'ALL') {
            $rows = array_values(array_filter($rows, fn($o) => $o['order_status'] === $status));
        }
        if ($q !== '') {
            $rows = array_values(array_filter($rows, fn($o) =>
                str_contains(strtolower($o['order_number']), $q) ||
                str_contains(strtolower($o['customer_name']), $q) ||
                str_contains($o['customer_phone'], $q) ||
                str_contains(strtolower($o['city']), $q)
            ));
        }
        jsonOut(attachOrderItems($pdo, $rows));
    }

    // PATCH /api/admin/orders/:id
    if ($method === 'PATCH' && preg_match('#^admin/orders/(\d+)$#', $route, $m)) {
        requireAdmin();
        $id = (int)$m[1];
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) jsonError('Order not found.', 404);

        $body = readJsonBody();
        $pdo->prepare('
            UPDATE orders SET order_status = ?, payment_status = ?, tracking_id = ?, admin_notes = ?, updated_at = ?
            WHERE id = ?
        ')->execute([
            $body['order_status'] ?? $existing['order_status'],
            $body['payment_status'] ?? $existing['payment_status'],
            array_key_exists('tracking_id', $body) ? (string)$body['tracking_id'] : $existing['tracking_id'],
            array_key_exists('admin_notes', $body) ? (string)$body['admin_notes'] : $existing['admin_notes'],
            gmdate('Y-m-d H:i:s'),
            $id
        ]);

        $stmt->execute([$id]);
        jsonOut(attachOrderItems($pdo, [$stmt->fetch()])[0]);
    }

    // GET /api/admin/settings
    if ($method === 'GET' && $route === 'admin/settings') {
        requireAdmin();
        $s = getAllSettings($pdo);
        $secret = $s['razorpay_key_secret'] ?? '';
        $masked = $secret !== '' ? (substr($secret, 0, 4) . '••••••••' . substr($secret, -4)) : '';
        unset($s['admin_password_hash']);
        $s['razorpay_key_secret_masked'] = $masked;
        $s['razorpay_key_secret'] = '';
        jsonOut($s);
    }

    // PUT /api/admin/settings
    if ($method === 'PUT' && $route === 'admin/settings') {
        requireAdmin();
        $body = readJsonBody();
        $editable = [
            'store_name', 'legal_name', 'tagline', 'email', 'whatsapp_number', 'display_phone',
            'upi_id', 'manufacturing_address', 'office_address', 'free_shipping_threshold',
            'shipping_fee', 'bulk_discount_min_qty', 'bulk_discount_percent',
            'welcome_coupon_code', 'welcome_coupon_percent', 'razorpay_enabled', 'razorpay_key_id'
        ];
        foreach ($editable as $k) {
            if (array_key_exists($k, $body)) {
                setSetting($pdo, $k, (string)$body[$k]);
            }
        }
        if (!empty($body['razorpay_key_secret']) && trim((string)$body['razorpay_key_secret']) !== '') {
            setSetting($pdo, 'razorpay_key_secret', trim((string)$body['razorpay_key_secret']));
        }
        if (!empty($body['new_admin_password']) && strlen(trim((string)$body['new_admin_password'])) >= 4) {
            setSetting($pdo, 'admin_password_hash', hashAdminPassword(trim((string)$body['new_admin_password'])));
        }
        jsonOut(['saved' => true, 'publicSettings' => getPublicSettings($pdo)]);
    }

    jsonError('Endpoint not found', 404);
} catch (Throwable $e) {
    jsonError($e->getMessage() ?: 'Server error', 500);
}
