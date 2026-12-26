<?php
/**
 * حساب مشتری با «ورود با گوگل» (همتای server/lib/auth.js).
 * توکن گوگل روی سرور بررسی می‌شود (در صورت تنظیم، از طریق پل Cloudflare)، سپس کاربر وردپرس با نقش «مشترک» ساخته و وارد می‌شود.
 */
defined('ABSPATH') || exit;

function smr_google_client_id() { return trim((string) get_option('smr_google_client_id', '')); }

/** کاربر وارد شده‌ای که مشتری است (مدیران از این مسیر وارد نمی‌شوند ولی حسابشان نمایش داده می‌شود). */
function smr_account_user() { $u = wp_get_current_user(); return $u && $u->ID ? $u : null; }

function smr_account_orders($uid) {
    $st = smr_order_statuses();
    $out = [];
    $q = get_posts(['post_type' => 'smr_order', 'post_status' => 'any', 'numberposts' => 50, 'meta_key' => '_smr_user', 'meta_value' => (string) $uid, 'orderby' => 'date', 'order' => 'DESC']);
    foreach ($q as $p) {
        $o = get_post_meta($p->ID, '_smr_order', true);
        if (!is_array($o)) continue;
        $s = (string) get_post_meta($p->ID, '_smr_status', true) ?: 'pending';
        $out[] = [
            'id' => $o['id'], 'date' => str_replace(' ', 'T', $o['createdAt']) . 'Z', 'total' => $o['total'],
            'count' => array_sum(array_column($o['items'], 'qty')), 'status' => $s, 'statusLabel' => $st[$s] ?? $st['pending'],
            'items' => array_map(fn($i) => ['name' => $i['name'], 'qty' => $i['qty'], 'color' => $i['color'], 'slug' => $i['slug']], $o['items']),
        ];
    }
    return $out;
}

/** ورود فقط وقتی اجباری است که دست‌کم یک روش ورود راه‌اندازی شده باشد. */
function smr_login_required() { return smr_otp_enabled() || smr_google_client_id() !== ''; }

function smr_account_me() {
    $u = smr_account_user();
    $prof = $u ? get_user_meta($u->ID, '_smr_profile', true) : null;
    return [
        'googleClientId' => smr_google_client_id() ?: null,
        'user' => $u ? ['name' => $u->display_name, 'email' => $u->user_email, 'picture' => (string) get_user_meta($u->ID, '_smr_picture', true), 'since' => $u->user_registered] : null,
        'loginRequired' => (bool) smr_login_required(),
        'otpEnabled' => (bool) smr_otp_enabled(),
        'phone' => $u ? (string) get_user_meta($u->ID, '_smr_phone', true) : '',
        'profile' => is_array($prof) && $prof ? $prof : null,
        'orders' => $u ? smr_account_orders($u->ID) : [],
    ];
}

function smr_google_verify($cred) {
    $cid = smr_google_client_id();
    if (!$cid) throw new RuntimeException('ورود با گوگل هنوز راه‌اندازی نشده است.', 503);
    if (!is_string($cred) || strlen($cred) > 4096 || !preg_match('/^[\w-]+\.[\w-]+\.[\w-]+$/', $cred)) throw new RuntimeException('اطلاعات ورود نامعتبر است.', 400);
    $r = wp_remote_get('https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($cred), ['timeout' => 15]);
    if (is_wp_error($r)) throw new RuntimeException('ارتباط سرور با گوگل برقرار نشد. اگر سرور در ایران است، «پل Cloudflare» را در تنظیمات دستیار هوشمند راه بیندازید.', 502);
    $c = json_decode((string) wp_remote_retrieve_body($r), true);
    $bad = new RuntimeException('ورود با گوگل تأیید نشد. دوباره امتحان کنید.', 401);
    if (wp_remote_retrieve_response_code($r) !== 200 || !is_array($c)) throw $bad;
    $iss = $c['iss'] ?? '';
    if (!in_array($iss, ['accounts.google.com', 'https://accounts.google.com'], true) || ($c['aud'] ?? '') !== $cid
        || (string) ($c['email_verified'] ?? '') !== 'true' || (int) ($c['exp'] ?? 0) < time() || empty($c['sub']) || !is_email($c['email'] ?? '')) throw $bad;
    $pic = (string) ($c['picture'] ?? '');
    return ['sub' => (string) $c['sub'], 'email' => (string) $c['email'], 'name' => smr_clean_text($c['name'] ?? '', 80), 'picture' => preg_match('#^https://[\w.-]+\.googleusercontent\.com/#', $pic) ? $pic : ''];
}

function smr_account_login($g) {
    $found = get_users(['meta_key' => '_smr_google_sub', 'meta_value' => $g['sub'], 'number' => 1]);
    $u = $found ? $found[0] : get_user_by('email', $g['email']);
    if ($u && user_can($u, 'edit_posts')) throw new RuntimeException('این ایمیل متعلق به مدیر سایت است؛ لطفاً از پیشخوان وردپرس وارد شوید.', 403);
    if (!$u) {
        $login = sanitize_user(strstr($g['email'], '@', true), true) ?: 'user';
        $base = $login; $n = 1;
        while (username_exists($login)) $login = $base . (++$n);
        $id = wp_insert_user(['user_login' => $login, 'user_email' => $g['email'], 'user_pass' => wp_generate_password(32, true, true), 'display_name' => $g['name'] ?: $login, 'first_name' => $g['name'], 'role' => 'subscriber']);
        if (is_wp_error($id)) throw new RuntimeException('ساخت حساب ناموفق بود.', 500);
        $u = get_user_by('id', $id);
    }
    update_user_meta($u->ID, '_smr_google_sub', $g['sub']);
    update_user_meta($u->ID, '_smr_picture', $g['picture']);
    wp_set_current_user($u->ID);
    wp_set_auth_cookie($u->ID, true, is_ssl());
}

/** مسیرهای /api/me و /api/auth/* ؛ اگر مسیر مربوط نباشد برمی‌گردد. */
function smr_account_api($route, $method) {
    $isPost = $method === 'POST';
    if ($route === 'me' && $method === 'GET') smr_api_send(200, smr_account_me());
    if (!in_array($route, ['auth/google', 'auth/otp/send', 'auth/otp/verify', 'auth/logout', 'me/profile'], true) || !$isPost) return;
    if (($_SERVER['HTTP_X_SMR'] ?? '') !== '1') smr_api_send(403, ['error' => 'درخواست نامعتبر.']);

    if ($route === 'auth/otp/send') {
        [$status, $data] = smr_otp_request((string) (smr_api_json_body()['phone'] ?? ''));
        smr_api_send($status, $data);
    }

    if ($route === 'auth/otp/verify') {
        if (!smr_rate_hit('otpverify', 30, 15 * MINUTE_IN_SECONDS)['ok']) smr_api_send(429, ['error' => 'تعداد تلاش‌ها زیاد بوده است. کمی بعد دوباره امتحان کنید.']);
        $b = smr_api_json_body();
        try { smr_otp_verify((string) ($b['phone'] ?? ''), (string) ($b['code'] ?? '')); }
        catch (RuntimeException $e) { smr_api_send($e->getCode() ?: 500, ['error' => $e->getMessage()]); }
        smr_api_send(200, smr_account_me());
    }

    if ($route === 'auth/google') {
        if (!smr_rate_hit('auth', 30, 15 * MINUTE_IN_SECONDS)['ok']) smr_api_send(429, ['error' => 'تعداد تلاش‌ها زیاد بوده است. کمی بعد دوباره امتحان کنید.']);
        try { smr_account_login(smr_google_verify(smr_api_json_body()['credential'] ?? null)); }
        catch (RuntimeException $e) { smr_api_send($e->getCode() ?: 401, ['error' => $e->getMessage()]); }
        smr_api_send(200, smr_account_me());
    }
    if ($route === 'auth/logout') { wp_logout(); smr_api_send(200, ['ok' => true]); }

    $u = smr_account_user();
    if (!$u) smr_api_send(401, ['error' => 'ابتدا وارد حساب شوید.']);
    if (!smr_rate_hit('form', 10, 15 * MINUTE_IN_SECONDS)['ok']) smr_api_send(429, ['error' => 'تعداد درخواست‌ها زیاد است. کمی بعد دوباره امتحان کنید.']);
    $b = smr_api_json_body();
    $p = ['name' => smr_clean_text($b['name'] ?? '', 80), 'phone' => smr_normalize_phone($b['phone'] ?? ''), 'city' => smr_clean_text($b['city'] ?? '', 40),
          'postalCode' => smr_latin_digits(smr_clean_text($b['postalCode'] ?? '', 10)), 'address' => smr_clean_text($b['address'] ?? '', 400)];
    $err = [];
    if ($p['phone'] !== '' && !smr_is_iran_mobile($p['phone'])) $err['phone'] = 'شماره موبایل معتبر نیست.';
    if ($p['postalCode'] !== '' && !preg_match('/^\d{10}$/', $p['postalCode'])) $err['postalCode'] = 'کد پستی باید ۱۰ رقم باشد.';
    if ($err) smr_api_send(422, ['error' => 'لطفاً خطاهای فرم را برطرف کنید.', 'errors' => $err]);
    update_user_meta($u->ID, '_smr_profile', $p);
    smr_api_send(200, ['ok' => true, 'profile' => $p]);
}

// مشتریان نوار مدیریت وردپرس را نبینند و به پیشخوان نروند.
add_filter('show_admin_bar', fn($show) => current_user_can('edit_posts') ? $show : false);
add_action('admin_init', function () {
    if (wp_doing_ajax() || current_user_can('edit_posts') || !is_user_logged_in()) return;
    if (str_contains($_SERVER['PHP_SELF'] ?? '', 'admin-post.php')) return;
    wp_safe_redirect(home_url('/account')); exit;
});
