<?php
/**
 * API سایت در /api/* (همان مسیرهایی که جاوااسکریپت سایت صدا می‌زند؛ همتای server/routes/api.js).
 */
defined('ABSPATH') || exit;

function smr_api_send($status, $data) {
    status_header($status);
    nocache_headers();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo wp_json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function smr_api_ai_error(SMR_AI_Error $e) {
    if ($e->detail) error_log('[samiran ai] ' . $e->status . ' ' . $e->detail);
    $msg = $e->getMessage();
    set_transient('smr_ai_last_error', ['msg' => $msg, 'detail' => mb_substr((string) $e->detail, 0, 400), 'status' => $e->status, 'at' => time()], WEEK_IN_SECONDS);
    // فقط مدیر سایت جزئیات فنی را می‌بیند تا عیب‌یابی راحت باشد.
    if ($e->detail && current_user_can('manage_options')) $msg .= ' [برای مدیر: ' . mb_substr(strtok($e->detail, "\n"), 0, 140) . ']';
    smr_api_send($e->status, ['error' => $msg]);
}

function smr_api_json_body() {
    $raw = file_get_contents('php://input', false, null, 0, 100 * 1024 + 1);
    if (strlen((string) $raw) > 100 * 1024) smr_api_send(413, ['error' => 'حجم درخواست زیاد است.']);
    $data = json_decode((string) $raw, true);
    return is_array($data) ? $data : [];
}

function smr_api_dispatch($route) {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $ai = smr_ai_settings();
    $aiLimit = fn() => smr_rate_hit('ai', max(1, $ai['ai_rate']), 15 * MINUTE_IN_SECONDS);
    $formLimit = fn() => smr_rate_hit('form', 10, 15 * MINUTE_IN_SECONDS);

    smr_account_api($route, $method);
    if ($route === 'health' && $method === 'GET') smr_api_send(200, ['ok' => true, 'ai' => smr_ai_configured()]);
    if ($route === 'catalog' && $method === 'GET') smr_api_send(200, smr_public_catalog());

    if ($route === 'chat' && $method === 'POST') {
        if (!$aiLimit()['ok']) smr_api_send(429, ['error' => 'تعداد درخواست‌های شما به دستیار زیاد بوده است. لطفاً چند دقیقه دیگر دوباره امتحان کنید.']);
        $body = smr_api_json_body();
        $raw = isset($body['messages']) && is_array($body['messages']) ? array_slice($body['messages'], -20) : [];
        if (!$raw) smr_api_send(400, ['error' => 'پیامی ارسال نشده است.']);
        $messages = [];
        foreach ($raw as $m) {
            $role = ($m['role'] ?? '') === 'model' ? 'model' : (($m['role'] ?? '') === 'user' ? 'user' : null);
            $text = smr_clean_text($m['text'] ?? '', 1000);
            if (!$role || $text === '') continue;
            $last = count($messages) - 1;
            if ($last >= 0 && $messages[$last]['role'] === $role) $messages[$last]['text'] .= "\n" . $text;
            else $messages[] = ['role' => $role, 'text' => $text];
        }
        while ($messages && $messages[0]['role'] !== 'user') array_shift($messages);
        if (!$messages || end($messages)['role'] !== 'user') smr_api_send(400, ['error' => 'لطفاً پیام خود را بنویسید.']);
        try {
            @set_time_limit(100);
            $reply = smr_ai_chat(smr_chat_system_prompt(smr_get_store(), smr_get_catalog()), $messages);
            smr_api_send(200, ['reply' => $reply]);
        } catch (SMR_AI_Error $e) {
            smr_api_ai_error($e);
        }
    }

    if ($route === 'try-on' && $method === 'POST') {
        if (!$aiLimit()['ok']) smr_api_send(429, ['error' => 'تعداد درخواست‌های شما به دستیار زیاد بوده است. لطفاً چند دقیقه دیگر دوباره امتحان کنید.']);
        $daily = max(0, $ai['tryon_daily']);
        $quota = smr_rate_hit('tryon', $daily, DAY_IN_SECONDS);
        if (!$quota['ok']) smr_api_send(429, ['error' => 'سهمیه امروز شما برای ساخت تصویر (' . smr_fa_num($daily) . ' تصویر در روز) تمام شده است. لطفاً فردا دوباره امتحان کنید یا برای مشاوره با فروشگاه تماس بگیرید.']);
        $fail = function ($status, $msg) use ($quota) {
            smr_rate_refund($quota['key']); // تلاش ناموفق از سهمیه روزانه کم نمی‌شود
            smr_api_send($status, ['error' => $msg]);
        };
        $maxBytes = $ai['max_mb'] * 1024 * 1024;
        $f = $_FILES['photo'] ?? null;
        if (!$f || ($f['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) $fail(400, 'لطفاً ابتدا عکس اتاق خود را انتخاب کنید.');
        if (in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || $f['size'] > $maxBytes) $fail(413, 'حجم عکس بیشتر از ' . smr_fa_num($ai['max_mb']) . ' مگابایت است. لطفاً عکس کوچک‌تری انتخاب کنید.');
        if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) $fail(400, 'بارگذاری عکس ناموفق بود. لطفاً دوباره تلاش کنید.');
        $bytes = (string) file_get_contents($f['tmp_name']);
        @unlink($f['tmp_name']); // عکس مشتری روی سرور نگه داشته نمی‌شود
        $type = smr_sniff_image($bytes);
        if (!$type) $fail(415, 'فایل انتخاب‌شده یک عکس معتبر JPG، PNG یا WebP نیست.');

        $product = smr_get_product(sanitize_title(wp_unslash($_POST['product'] ?? '')));
        if (!$product) $product = smr_get_product((string) wp_unslash($_POST['product'] ?? ''));
        if (!$product) $fail(400, 'محصول انتخاب‌شده پیدا نشد. لطفاً یک محصول از فهرست انتخاب کنید.');
        $colorName = (string) wp_unslash($_POST['color'] ?? '');
        $color = $product['colors'][0] ?? null;
        foreach ($product['colors'] as $c) if ($c['name'] === $colorName) $color = $c;
        $position = sanitize_key($_POST['position'] ?? 'auto');
        $notes = smr_clean_text(wp_unslash($_POST['notes'] ?? ''), 300);

        $images = [['mimeType' => $type, 'data' => $bytes]];
        $cushionSlug = (string) wp_unslash($_POST['cushion'] ?? '');
        $cushion = $cushionSlug !== '' ? smr_get_product($cushionSlug) : null;
        if ($cushionSlug !== '' && (($cushion['category'] ?? '') !== 'cushions' || !in_array($product['category'], ['sofa-beds', 'sectionals', 'lounge'], true))) {
            $fail(400, 'برای مبل یک کوسن از فهرست انتخاب کنید.');
        }
        $appendReference = static function ($item) use (&$images) {
            foreach ($item['images'] as $src) {
                $ref = smr_read_product_image($src);
                if ($ref) { $images[] = $ref; return true; }
            }
            return false;
        };
        $hasProductImage = $appendReference($product);
        $hasCushionImage = $cushion && $appendReference($cushion);
        try {
            $cat = smr_get_category($product['category']);
            $prompt = smr_tryon_prompt($product, $cat['name'] ?? '', $color, $position, $notes, $hasProductImage, $cushion, $hasCushionImage);
            $out = smr_ai_room_image($prompt, $images);
            smr_api_send(200, [
                'image' => 'data:' . $out['mimeType'] . ';base64,' . $out['base64'],
                'product' => ['slug' => $product['slug'], 'name' => $product['name']],
                'color' => $color['name'] ?? null,
                'limit' => $daily,
                'remaining' => $quota['remaining'],
            ]);
        } catch (SMR_AI_Error $e) {
            smr_rate_refund($quota['key']);
            smr_api_ai_error($e);
        }
    }

    if ($route === 'contact' && $method === 'POST') {
        $isForm = stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/x-www-form-urlencoded') !== false;
        $b = $isForm ? wp_unslash($_POST) : smr_api_json_body();
        $back = function ($q) { wp_safe_redirect(smr_url('/contact?' . $q), 303); exit; };
        if (!$formLimit()['ok']) $isForm ? $back('error=1') : smr_api_send(429, ['error' => 'تعداد ارسال‌ها زیاد بوده است. لطفاً کمی بعد دوباره تلاش کنید.']);
        if (!empty($b['website'])) $isForm ? $back('sent=1') : smr_api_send(200, ['ok' => true]); // honeypot
        $data = [
            'name' => smr_clean_text($b['name'] ?? '', 80),
            'phone' => smr_normalize_phone($b['phone'] ?? ''),
            'subject' => smr_clean_text($b['subject'] ?? '', 60),
            'message' => smr_clean_text($b['message'] ?? '', 2000),
        ];
        $errors = [];
        if (mb_strlen($data['name']) < 2) $errors['name'] = 'نام را کامل وارد کنید.';
        if (!smr_is_iran_mobile($data['phone'])) $errors['phone'] = 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).';
        if (mb_strlen($data['message']) < 5) $errors['message'] = 'متن پیام خیلی کوتاه است.';
        if ($errors) $isForm ? $back('error=1') : smr_api_send(422, ['error' => 'لطفاً خطاهای فرم را برطرف کنید.', 'errors' => $errors]);
        $data['createdAt'] = gmdate('Y-m-d H:i:s');
        $id = wp_insert_post(['post_type' => 'smr_message', 'post_status' => 'publish', 'post_title' => $data['name'] . ' — ' . ($data['subject'] ?: 'پیام')], true);
        if (is_wp_error($id)) smr_api_send(500, ['error' => 'ذخیره پیام ناموفق بود. لطفاً تماس بگیرید.']);
        update_post_meta($id, '_smr_message', $data);
        smr_notify_admin('پیام تازه از سایت: ' . $data['name'], "نام: {$data['name']}\nموبایل: {$data['phone']}\nموضوع: {$data['subject']}\n\n{$data['message']}\n\n" . admin_url('post.php?action=edit&post=' . $id));
        smr_sms_contact($data);
        $isForm ? $back('sent=1') : smr_api_send(200, ['ok' => true, 'message' => 'پیام شما دریافت شد. به‌زودی با شما تماس می‌گیریم.']);
    }

    if ($route === 'orders' && $method === 'POST') {
        if (smr_login_required() && !get_current_user_id()) smr_api_send(401, ['error' => 'برای ثبت سفارش ابتدا وارد حساب شوید.']);
        if (!$formLimit()['ok']) smr_api_send(429, ['error' => 'تعداد ارسال‌ها زیاد بوده است. لطفاً کمی بعد دوباره تلاش کنید.']);
        $store = smr_get_store();
        $b = smr_api_json_body();
        $c = is_array($b['customer'] ?? null) ? $b['customer'] : [];
        $customer = [
            'name' => smr_clean_text($c['name'] ?? '', 80),
            'phone' => smr_normalize_phone($c['phone'] ?? ''),
            'city' => smr_clean_text($c['city'] ?? '', 40),
            'postalCode' => smr_latin_digits(smr_clean_text($c['postalCode'] ?? '', 10)),
            'address' => smr_clean_text($c['address'] ?? '', 400),
            'notes' => smr_clean_text($c['notes'] ?? '', 500),
            'payment' => $c['payment'] ?? 'support',
            'email' => smr_clean_text($c['email'] ?? '', 254),
        ];
        $errors = [];
        if ($customer['payment'] !== 'support') $errors['payment'] = 'روش پرداخت معتبر نیست.';
        if ($customer['email'] !== '' && !is_email($customer['email'])) $errors['email'] = 'ایمیل معتبر نیست.';
        if (mb_strlen($customer['name']) < 2) $errors['name'] = 'نام را کامل وارد کنید.';
        if (!smr_is_iran_mobile($customer['phone'])) $errors['phone'] = 'شماره موبایل معتبر نیست.';
        if (mb_strlen($customer['city']) < 2) $errors['city'] = 'شهر را وارد کنید.';
        if (mb_strlen($customer['address']) < 10) $errors['address'] = 'نشانی را کامل‌تر بنویسید.';
        if ($customer['postalCode'] !== '' && !preg_match('/^\d{10}$/', $customer['postalCode'])) $errors['postalCode'] = 'کد پستی باید ۱۰ رقم باشد.';
        if ($errors) smr_api_send(422, ['error' => 'لطفاً خطاهای فرم را برطرف کنید.', 'errors' => $errors]);

        // قیمت‌ها همیشه روی سرور دوباره حساب می‌شوند.
        $items = [];
        foreach (array_slice(is_array($b['items'] ?? null) ? $b['items'] : [], 0, 50) as $it) {
            $p = smr_get_product((string) ($it['slug'] ?? ''));
            if (!$p) continue;
            $qty = min(10, max(1, (int) ($it['qty'] ?? 1)));
            if (!$p['inStock']) smr_api_send(409, ['error' => '«' . $p['name'] . '» در حال حاضر ناموجود است. لطفاً آن را از سبد حذف کنید.']);
            $color = $p['colors'][0]['name'] ?? null;
            foreach ($p['colors'] as $x) if ($x['name'] === ($it['color'] ?? null)) $color = $x['name'];
            $option = null;
            foreach ($p['variants'] as $v) if ($v['id'] === ($it['variant'] ?? null)) $option = $v;
            if ($p['variants'] && !$option) smr_api_send(409, ['error' => 'سایز محصول را دوباره انتخاب کنید.']);
            $price = $option ? $option['price'] : $p['price'];
            $items[] = ['slug' => $p['slug'], 'name' => $p['name'] . ($option ? ' — ' . $option['label'] : ''),
                'variant' => $option['id'] ?? null, 'color' => $color, 'qty' => $qty, 'unitPrice' => $price, 'lineTotal' => $price ? $price * $qty : null];
        }
        if (!$items) smr_api_send(400, ['error' => 'سبد خرید خالی است.']);
        $subtotal = in_array(null, array_column($items, 'lineTotal'), true) ? null : array_sum(array_column($items, 'lineTotal'));
        $shipping = $subtotal === null ? null : ($subtotal >= $store['freeShippingThreshold'] ? 0 : $store['shippingCost']);
        $orderId = 'SM-' . gmdate('ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
        $order = ['id' => $orderId, 'createdAt' => gmdate('Y-m-d H:i:s'), 'customer' => $customer, 'items' => $items, 'subtotal' => $subtotal, 'shipping' => $shipping, 'total' => $subtotal === null ? null : $subtotal + $shipping];
        $id = wp_insert_post(['post_type' => 'smr_order', 'post_status' => 'publish', 'post_title' => $orderId . ' — ' . $customer['name']], true);
        if (is_wp_error($id)) smr_api_send(500, ['error' => 'ثبت سفارش ناموفق بود. لطفاً دوباره تلاش کنید.']);
        update_post_meta($id, '_smr_order', $order);
        update_post_meta($id, '_smr_status', 'pending');
        if (get_current_user_id()) {
            update_post_meta($id, '_smr_user', (string) get_current_user_id());
            if (!current_user_can('edit_posts')) update_user_meta(get_current_user_id(), '_smr_profile', $customer);
        }
        smr_notify_admin('سفارش تازه ' . $orderId, "مشتری: {$customer['name']} — {$customer['phone']}\nمبلغ: " . smr_price($order['total']) . "\n\n" . admin_url('post.php?action=edit&post=' . $id));
        smr_sms_order($order);
        smr_api_send(201, ['ok' => true, 'orderId' => $orderId, 'total' => $order['total']]);
    }

    smr_api_send(404, ['error' => 'مسیر API پیدا نشد.']);
}

/** عکس مرجع محصول: از پوشه قالب یا کتابخانه پرونده‌های همین سایت (هرگز از سایت دیگر). */
function smr_read_product_image($src) {
    $path = '';
    if (str_starts_with($src, '/images/')) {
        $path = realpath(SMR_DIR . '/assets' . $src);
        if (!$path || !str_starts_with($path, realpath(SMR_DIR . '/assets'))) return null;
    } else {
        $up = wp_get_upload_dir();
        if (!str_starts_with($src, $up['baseurl'] . '/')) return null;
        $path = realpath($up['basedir'] . substr($src, strlen($up['baseurl'])));
        if (!$path || !str_starts_with($path, realpath($up['basedir']))) return null;
    }
    if (!is_file($path) || filesize($path) > 8 * 1024 * 1024) return null;
    $bytes = (string) file_get_contents($path);
    $type = smr_sniff_image($bytes);
    return $type ? ['mimeType' => $type, 'data' => $bytes] : null;
}

function smr_notify_admin($subject, $body) {
    $to = get_option('admin_email');
    if ($to) @wp_mail($to, $subject, $body);
}
