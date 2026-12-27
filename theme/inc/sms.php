<?php
/**
 * پیامک ملی پیامک (خط خدماتی اشتراکی، ارسال با پترن).
 * تنظیمات در «سامیران ← پیامک». ApiKey فقط در دیتابیس سایت می‌ماند.
 * خطای پیامک هیچ‌وقت جلوی ثبت سفارش یا پیام را نمی‌گیرد.
 */
defined('ABSPATH') || exit;

function smr_sms_settings() {
    $o = get_option('smr_sms', []);
    return array_merge(['username' => '', 'apikey' => '', 'store_mobile' => '', 'body_customer' => 0, 'body_store' => 0, 'body_contact' => 0, 'body_otp' => 0], is_array($o) ? $o : []);
}

/** ارسال یک پیامک پترن. خروجی: [موفق؟، توضیح] */
function smr_sms_send($to, $bodyId, array $args) {
    $s = smr_sms_settings();
    $to = smr_normalize_phone($to);
    if (!$s['username'] || !$s['apikey'] || !$bodyId || !smr_is_iran_mobile($to)) return [false, 'تنظیمات یا شماره موبایل کامل نیست.'];
    // «;» جداکننده متغیرهاست، پس نباید داخل مقدارها باشد
    $text = implode(';', array_map(fn($v) => trim(str_replace([';', "\r", "\n"], ' ', (string) $v)), $args));
    $r = wp_remote_post('https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber', [
        'timeout' => 8,
        'body' => ['username' => $s['username'], 'password' => $s['apikey'], 'text' => $text, 'to' => $to, 'bodyId' => (int) $bodyId],
    ]);
    if (is_wp_error($r)) $result = [false, $r->get_error_message()];
    else {
        $code = wp_remote_retrieve_response_code($r);
        $raw = (string) wp_remote_retrieve_body($r);
        $j = json_decode($raw, true);
        // موفق: یک شناسه عددی بلند (recId). عددهای کوتاه و منفی کد خطا هستند.
        $ok = $code === 200 && is_array($j) && (int) ($j['RetStatus'] ?? 0) === 1 && preg_match('/^\d{10,}$/', (string) ($j['Value'] ?? ''));
        $result = [(bool) $ok, 'HTTP ' . $code . ' — ' . mb_substr($raw, 0, 200)];
    }
    if (!$result[0]) error_log('[samiran sms] ' . $result[1]);
    return $result;
}

function smr_sms_order(array $order) {
    $s = smr_sms_settings();
    if ($s['body_customer']) smr_sms_send($order['customer']['phone'], $s['body_customer'], [$order['customer']['name'], $order['id']]);
    if ($s['body_store']) smr_sms_send($s['store_mobile'], $s['body_store'], [$order['id'], $order['total'] === null ? 'استعلام قیمت' : number_format((float) $order['total'])]);
}

function smr_sms_contact(array $data) {
    $s = smr_sms_settings();
    if ($s['body_contact']) smr_sms_send($s['store_mobile'], $s['body_contact'], [$data['name'], $data['phone']]);
}

add_action('admin_menu', function () {
    add_submenu_page('samiran', 'پیامک', 'پیامک', 'manage_options', 'samiran-sms', 'smr_sms_page_html');
}, 11);

function smr_sms_page_html() {
    $s = smr_sms_settings();
    $msg = get_transient('smr_sms_msg');
    delete_transient('smr_sms_msg');
    ?>
    <div class="wrap">
        <h1>پیامک (ملی پیامک)</h1>
        <?php smr_admin_notice_from_query(); ?>
        <?php if ($msg): ?><div class="notice notice-<?php echo $msg[0] ? 'success' : 'error'; ?>"><p><?php echo esc_html($msg[1]); ?></p></div><?php endif; ?>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="smr_save_sms">
            <?php wp_nonce_field('smr_save_sms'); ?>
            <table class="form-table"><tbody>
            <?php
            smr_field('username', 'نام کاربری پنل', $s['username'], ['dir' => 'ltr']);
            smr_field('apikey', 'ApiKey', '', ['type' => 'password', 'dir' => 'ltr', 'help' => $s['apikey'] ? 'ذخیره شده است. برای تغییر، مقدار تازه را وارد کنید.' : 'هنوز وارد نشده.']);
            smr_field('store_mobile', 'موبایل مدیر فروشگاه', $s['store_mobile'], ['dir' => 'ltr']);
            smr_field('body_customer', 'کد پترن: سفارش (برای مشتری)', $s['body_customer'] ?: '', ['type' => 'number', 'dir' => 'ltr', 'help' => '<code>{0} عزیز، سفارش شما با کد {1} ثبت شد. سامیران</code>']);
            smr_field('body_store', 'کد پترن: سفارش تازه (برای مدیر)', $s['body_store'] ?: '', ['type' => 'number', 'dir' => 'ltr', 'help' => '<code>سفارش جدید {0} به مبلغ {1} تومان</code>']);
            smr_field('body_contact', 'کد پترن: فرم تماس (اختیاری)', $s['body_contact'] ?: '', ['type' => 'number', 'dir' => 'ltr', 'help' => '<code>پیام جدید در سایت از {0} با شماره {1}</code>']);
            smr_field('body_otp', 'کد پترن: کد ورود مشتری', $s['body_otp'] ?: '', ['type' => 'number', 'dir' => 'ltr', 'help' => '<code>کد ورود شما به سامیران: {0}</code>']);
            ?>
            </tbody></table>
            <?php submit_button('ذخیره'); ?>
        </form>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="smr_test_sms">
            <?php wp_nonce_field('smr_test_sms'); ?>
            <p>پیامک آزمایشی با پترن «سفارش (برای مشتری)» به موبایل مدیر فرستاده می‌شود.</p>
            <?php submit_button('ارسال پیامک آزمایشی', 'secondary', 'submit', false); ?>
        </form>
    </div>
    <?php
}

add_action('admin_post_smr_save_sms', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_save_sms');
    $p = wp_unslash($_POST);
    $old = smr_sms_settings();
    $key = trim(sanitize_text_field($p['apikey'] ?? ''));
    update_option('smr_sms', [
        'username' => sanitize_text_field($p['username'] ?? ''),
        'apikey' => $key !== '' ? $key : $old['apikey'],
        'store_mobile' => smr_normalize_phone(sanitize_text_field($p['store_mobile'] ?? '')),
        'body_customer' => absint($p['body_customer'] ?? 0),
        'body_store' => absint($p['body_store'] ?? 0),
        'body_contact' => absint($p['body_contact'] ?? 0),
        'body_otp' => absint($p['body_otp'] ?? 0),
    ], false);
    wp_safe_redirect(admin_url('admin.php?page=samiran-sms&saved=1'));
    exit;
});

add_action('admin_post_smr_test_sms', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_test_sms');
    $s = smr_sms_settings();
    [$ok, $detail] = smr_sms_send($s['store_mobile'], $s['body_customer'], ['آزمایش', 'TEST-1']);
    set_transient('smr_sms_msg', [$ok, ($ok ? 'پیامک به سامانه تحویل شد. ' : 'ارسال ناموفق بود: ') . $detail], 60);
    wp_safe_redirect(admin_url('admin.php?page=samiran-sms'));
    exit;
});
