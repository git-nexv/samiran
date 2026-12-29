<?php
/**
 * منوی «سامیران» در پیشخوان: تنظیمات فروشگاه، دستیار هوشمند و به‌روزرسانی قالب.
 * کلید OpenAI در گزینه smr_openai_key (بدون autoload) یا ثابت SMR_OPENAI_API_KEY در wp-config.php نگه داشته می‌شود
 * و هیچ‌وقت در صفحه‌ها یا جاوااسکریپت سایت چاپ نمی‌شود.
 */
defined('ABSPATH') || exit;

function smr_ai_settings() {
    $o = get_option('smr_ai', []);
    $o = is_array($o) ? $o : [];
    // یک‌بار: جمنای کنار گذاشته شد؛ مدل‌های قدیمی جمنای با مدل‌های OpenAI عوض و کلید قدیمی پاک می‌شود.
    if (!get_option('smr_ai_openai_v1')) {
        foreach (['chat_model', 'fallback_models', 'image_model'] as $k) if (isset($o[$k]) && stripos((string) $o[$k], 'gemini') !== false) unset($o[$k]);
        update_option('smr_ai', $o);
        delete_option('smr_gemini_key');
        delete_option('smr_ai_models_v2');
        update_option('smr_ai_openai_v1', 1, false);
    }
    $q = $o['image_quality'] ?? 'medium';
    return [
        'chat_model' => $o['chat_model'] ?? 'gpt-4.1-mini',
        'fallback_models' => $o['fallback_models'] ?? 'gpt-4o-mini',
        'image_model' => $o['image_model'] ?? 'gpt-image-2',
        'image_quality' => in_array($q, ['low', 'medium', 'high'], true) ? $q : 'medium',
        'tryon_daily' => min(5, max(0, (int) ($o['tryon_daily'] ?? 5))),
        'ai_rate' => isset($o['ai_rate']) ? (int) $o['ai_rate'] : 20,
        'max_mb' => isset($o['max_mb']) ? (int) $o['max_mb'] : 8,
    ];
}

function smr_openai_key() {
    if (defined('SMR_OPENAI_API_KEY') && SMR_OPENAI_API_KEY) return (string) SMR_OPENAI_API_KEY;
    return (string) get_option('smr_openai_key', '');
}

add_action('admin_menu', function () {
    add_menu_page('سامیران', 'سامیران', 'manage_options', 'samiran', 'smr_store_page_html', 'dashicons-admin-home', 3);
    add_submenu_page('samiran', 'تنظیمات فروشگاه', 'تنظیمات فروشگاه', 'manage_options', 'samiran', 'smr_store_page_html');
    add_submenu_page('samiran', 'دستیار هوشمند', 'دستیار هوشمند', 'manage_options', 'samiran-ai', 'smr_ai_page_html');
});

function smr_admin_notice_from_query() {
    if (!empty($_GET['saved'])) echo '<div class="notice notice-success is-dismissible"><p>تغییرات ذخیره شد.</p></div>';
}

function smr_field($name, $label, $value, $opts = []) {
    $type = $opts['type'] ?? 'text';
    $help = $opts['help'] ?? '';
    $dir = $opts['dir'] ?? 'auto';
    echo '<tr><th scope="row"><label for="' . esc_attr($name) . '">' . esc_html($label) . '</label></th><td>';
    if ($type === 'textarea') echo '<textarea class="large-text" rows="' . (int) ($opts['rows'] ?? 4) . '" id="' . esc_attr($name) . '" name="' . esc_attr($name) . '" dir="' . $dir . '">' . esc_textarea($value) . '</textarea>';
    else echo '<input class="regular-text" type="' . esc_attr($type) . '" id="' . esc_attr($name) . '" name="' . esc_attr($name) . '" value="' . esc_attr($value) . '" dir="' . $dir . '"' . ($type === 'password' ? ' autocomplete="new-password"' : '') . '>';
    if ($help) echo '<p class="description">' . wp_kses($help, ['code' => [], 'a' => ['href' => [], 'target' => []], 'b' => []]) . '</p>';
    echo '</td></tr>';
}

/* ---------- تنظیمات فروشگاه ---------- */
function smr_store_page_html() {
    $s = smr_get_store();
    $a = $s['address'];
    ?>
    <div class="wrap">
        <h1>تنظیمات فروشگاه سامیران</h1>
        <?php smr_admin_notice_from_query(); ?>
        <p>این اطلاعات در هدر، نوار آدرس، فوتر، صفحه تماس، داده‌های سئو و پاسخ‌های دستیار هوشمند استفاده می‌شود.</p>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="smr_save_store">
            <?php wp_nonce_field('smr_save_store'); ?>
            <h2>اطلاعات اصلی</h2>
            <table class="form-table"><tbody>
            <?php
            smr_field('name', 'نام کوتاه', $s['name']);
            smr_field('fullName', 'نام کامل', $s['fullName']);
            smr_field('tagline', 'شعار', $s['tagline']);
            smr_field('description', 'توضیح سایت (سئو)', $s['description'], ['type' => 'textarea', 'rows' => 2]);
            smr_field('phone', 'تلفن', $s['phone'], ['dir' => 'ltr']);
            smr_field('phoneIntl', 'تلفن بین‌المللی', $s['phoneIntl'], ['dir' => 'ltr', 'help' => 'مثال: <code>+982112345678</code> (برای لینک تماس)']);
            smr_field('mobile', 'موبایل / واتس‌اپ', $s['mobile'], ['dir' => 'ltr']);
            smr_field('email', 'ایمیل', $s['email'], ['type' => 'email', 'dir' => 'ltr']);
            ?>
            </tbody></table>
            <h2>آدرس و ساعات کاری</h2>
            <table class="form-table"><tbody>
            <?php
            smr_field('address_full', 'آدرس کامل', $a['full'], ['type' => 'textarea', 'rows' => 2]);
            smr_field('address_short', 'آدرس کوتاه', $a['short']);
            smr_field('address_city', 'شهر', $a['city']);
            smr_field('address_region', 'استان', $a['region']);
            smr_field('address_postalCode', 'کد پستی', $a['postalCode'], ['dir' => 'ltr']);
            smr_field('address_lat', 'عرض جغرافیایی', $a['lat'], ['dir' => 'ltr']);
            smr_field('address_lng', 'طول جغرافیایی', $a['lng'], ['dir' => 'ltr']);
            smr_field('mapUrl', 'لینک مسیریابی (گوگل‌مپ)', $s['mapUrl'], ['dir' => 'ltr']);
            smr_field('neshanUrl', 'لینک نشان (اختیاری)', $s['neshanUrl'] ?? '', ['dir' => 'ltr']);
            smr_field('hours', 'ساعات کاری', implode("\n", array_map(fn($h) => $h['days'] . '|' . $h['time'], $s['hours'])), ['type' => 'textarea', 'rows' => 3, 'help' => 'هر خط: <code>روزها|ساعت</code> — مثال: <code>شنبه تا چهارشنبه|۱۰ تا ۲۰</code>']);
            smr_field('openingHoursSchema', 'ساعات کاری برای گوگل', implode("\n", (array) $s['openingHoursSchema']), ['type' => 'textarea', 'rows' => 2, 'dir' => 'ltr', 'help' => 'هر خط یک بازه — مثال: <code>Sa-We 10:00-20:00</code>']);
            ?>
            </tbody></table>
            <h2>شبکه‌های اجتماعی</h2>
            <table class="form-table"><tbody>
            <?php
            smr_field('social_instagram', 'اینستاگرام', $s['social']['instagram'] ?? '', ['dir' => 'ltr']);
            smr_field('social_telegram', 'تلگرام', $s['social']['telegram'] ?? '', ['dir' => 'ltr']);
            smr_field('social_whatsapp', 'واتس‌اپ', $s['social']['whatsapp'] ?? '', ['dir' => 'ltr', 'help' => 'مثال: <code>https://wa.me/989120000000</code>']);
            ?>
            </tbody></table>
            <h2>ارسال</h2>
            <table class="form-table"><tbody>
            <?php
            smr_field('freeShippingThreshold', 'سقف ارسال رایگان (تومان)', $s['freeShippingThreshold'], ['type' => 'number', 'dir' => 'ltr']);
            smr_field('shippingCost', 'هزینه ارسال (تومان)', $s['shippingCost'], ['type' => 'number', 'dir' => 'ltr']);
            ?>
            </tbody></table>
            <?php submit_button('ذخیره تنظیمات'); ?>
        </form>
    </div>
    <?php
}

add_action('admin_post_smr_save_store', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_save_store');
    $p = wp_unslash($_POST);
    $t = fn($k) => sanitize_text_field($p[$k] ?? '');
    $u = fn($k) => esc_url_raw($p[$k] ?? '');
    $store = (array) get_option('smr_store', []);
    $hours = [];
    foreach (smr_lines(sanitize_textarea_field($p['hours'] ?? '')) as $line) {
        [$d, $tm] = array_pad(array_map('trim', explode('|', $line, 2)), 2, '');
        $hours[] = ['days' => $d, 'time' => $tm];
    }
    $store = array_replace($store, [
        'name' => $t('name'), 'fullName' => $t('fullName'), 'tagline' => $t('tagline'),
        'description' => sanitize_textarea_field($p['description'] ?? ''),
        'phone' => $t('phone'), 'phoneIntl' => $t('phoneIntl'), 'mobile' => $t('mobile'), 'email' => sanitize_email($p['email'] ?? ''),
        'address' => [
            'full' => sanitize_textarea_field($p['address_full'] ?? ''), 'short' => $t('address_short'), 'city' => $t('address_city'),
            'region' => $t('address_region'), 'postalCode' => $t('address_postalCode'), 'country' => 'IR',
            'lat' => (float) ($p['address_lat'] ?? 0), 'lng' => (float) ($p['address_lng'] ?? 0),
        ],
        'mapUrl' => $u('mapUrl'), 'neshanUrl' => $u('neshanUrl'),
        'hours' => $hours,
        'openingHoursSchema' => smr_lines(sanitize_textarea_field($p['openingHoursSchema'] ?? '')),
        'social' => ['instagram' => $u('social_instagram'), 'telegram' => $u('social_telegram'), 'whatsapp' => $u('social_whatsapp')],
        'freeShippingThreshold' => max(0, (int) ($p['freeShippingThreshold'] ?? 0)),
        'shippingCost' => max(0, (int) ($p['shippingCost'] ?? 0)),
    ]);
    update_option('smr_store', $store);
    wp_safe_redirect(admin_url('admin.php?page=samiran&saved=1'));
    exit;
});

/* ---------- دستیار هوشمند ---------- */
function smr_ai_page_html() {
    $s = smr_get_store();
    $a = $s['assistant'];
    $ai = smr_ai_settings();
    $fromConst = defined('SMR_OPENAI_API_KEY') && SMR_OPENAI_API_KEY;
    $hasKey = smr_openai_key() !== '';
    ?>
    <div class="wrap">
        <h1>دستیار هوشمند (OpenAI)</h1>
        <?php smr_admin_notice_from_query(); ?>
        <?php if (!empty($_GET['test'])): $ok = $_GET['test'] === 'ok'; ?>
            <div class="notice notice-<?php echo $ok ? 'success' : 'error'; ?>"><p><?php echo esc_html($ok ? 'اتصال برقرار است. دستیار جواب داد: ' . get_transient('smr_ai_test_msg') : 'آزمایش ناموفق بود: ' . get_transient('smr_ai_test_msg')); ?></p></div>
        <?php endif; ?>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="smr_save_ai">
            <?php wp_nonce_field('smr_save_ai'); ?>
            <h2>اتصال</h2>
            <table class="form-table"><tbody>
            <tr><th scope="row"><label for="openai_key">کلید API اوپن‌ای‌آی (OpenAI)</label></th><td>
                <?php if ($fromConst): ?>
                    <p>کلید در <code>wp-config.php</code> (ثابت <code>SMR_OPENAI_API_KEY</code>) تعریف شده است.</p>
                <?php else: ?>
                    <input class="regular-text" type="password" id="openai_key" name="openai_key" value="" placeholder="<?php echo $hasKey ? '•••••••• (ذخیره شده — برای تغییر، کلید تازه را وارد کنید)' : 'کلید را اینجا وارد کنید'; ?>" autocomplete="new-password" dir="ltr">
                    <?php if ($hasKey): ?><label style="margin-inline-start:12px"><input type="checkbox" name="openai_key_delete" value="1"> حذف کلید</label><?php endif; ?>
                    <p class="description">کلید فقط روی سرور نگه داشته می‌شود و هرگز به مرورگر بازدیدکننده نمی‌رسد. دریافت از <a href="https://platform.openai.com/api-keys" target="_blank">platform.openai.com</a> — برای کار کردن، حساب باید اعتبار (Billing → Add credit) داشته باشد.</p>
                <?php endif; ?>
                <p><b>وضعیت:</b> <?php echo $hasKey ? '✅ کلید تنظیم شده' : '⚠️ کلید تنظیم نشده — دستیار غیرفعال است'; ?></p>
            </td></tr>
            <tr><th scope="row"><label for="google_client_id">Google Client ID</label></th><td>
                <input class="regular-text" id="google_client_id" name="google_client_id" dir="ltr" value="<?php echo esc_attr(smr_google_client_id()); ?>" placeholder="xxxx.apps.googleusercontent.com">
                <p class="description">برای «ورود با گوگل» در صفحه حساب کاربری. از Google Cloud Console → Credentials → OAuth client ID (نوع Web) بسازید و آدرس سایت را در Authorized JavaScript origins بگذارید. این شناسه عمومی است و راز نیست.</p>
            </td></tr>
            <?php smr_relay_fields_html(); ?>
            <?php
            smr_field('chat_model', 'مدل گفتگو', $ai['chat_model'], ['dir' => 'ltr']);
            smr_field('fallback_models', 'مدل‌های پشتیبان گفتگو', $ai['fallback_models'], ['dir' => 'ltr', 'help' => 'با کاما جدا کنید؛ وقتی مدل اصلی شلوغ یا در دسترس نیست استفاده می‌شوند. پیشنهاد: gpt-4.1-mini (سریع و ارزان).']);
            smr_field('image_model', 'مدل ساخت تصویر', $ai['image_model'], ['dir' => 'ltr', 'help' => 'مثلاً gpt-image-2']);
            ?>
            <tr><th scope="row"><label for="image_quality">کیفیت تصویر</label></th><td>
                <select id="image_quality" name="image_quality"><?php foreach (['low' => 'کم (ارزان‌ترین)', 'medium' => 'متوسط (پیشنهادی)', 'high' => 'بالا (گران‌تر)'] as $v => $l): ?><option value="<?php echo $v; ?>" <?php selected($ai['image_quality'], $v); ?>><?php echo $l; ?></option><?php endforeach; ?></select>
                <p class="description">هزینه هر تصویر به کیفیت بستگی دارد.</p>
            </td></tr>
            <?php
            smr_field('tryon_daily', 'سقف ساخت تصویر در ۲۴ ساعت (حداکثر ۵)', $ai['tryon_daily'], ['type' => 'number', 'dir' => 'ltr']);
            smr_field('ai_rate', 'سقف درخواست به دستیار در هر ۱۵ دقیقه', $ai['ai_rate'], ['type' => 'number', 'dir' => 'ltr']);
            smr_field('max_mb', 'حداکثر حجم عکس (مگابایت)', $ai['max_mb'], ['type' => 'number', 'dir' => 'ltr']);
            ?>
            </tbody></table>
            <h2>معرفی کسب‌وکار به دستیار</h2>
            <p>دستیار فقط همین اطلاعات (به‌علاوه اطلاعات فروشگاه و فهرست محصولات) را به مشتری می‌گوید. هر چیزی را که درست نیست اصلاح کنید.</p>
            <table class="form-table"><tbody>
            <?php
            smr_field('ai_about', 'درباره کسب‌وکار', $a['about'] ?? '', ['type' => 'textarea', 'rows' => 4]);
            smr_field('ai_customers', 'مشتریان ما', $a['customers'] ?? '', ['type' => 'textarea', 'rows' => 2]);
            smr_field('ai_strengths', 'نقاط قوت (هر خط یک مورد)', implode("\n", (array) ($a['strengths'] ?? [])), ['type' => 'textarea', 'rows' => 5]);
            smr_field('ai_services', 'خدمات (هر خط یک مورد)', implode("\n", (array) ($a['services'] ?? [])), ['type' => 'textarea', 'rows' => 4]);
            smr_field('ai_policies', 'قوانین فروش، ارسال و پرداخت (هر خط یک مورد)', implode("\n", (array) ($a['policies'] ?? [])), ['type' => 'textarea', 'rows' => 5]);
            ?>
            </tbody></table>
            <?php submit_button('ذخیره'); ?>
        </form>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="smr_test_ai">
            <?php wp_nonce_field('smr_test_ai'); ?>
            <?php submit_button('آزمایش اتصال به OpenAI', 'secondary', 'submit', false); ?>
        </form>
        <?php smr_relay_box_html(); ?>
    </div>
    <?php
}

add_action('admin_post_smr_save_ai', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_save_ai');
    $p = wp_unslash($_POST);
    $model = fn($k, $def) => preg_replace('/[^A-Za-z0-9._\-,\s]/', '', (string) ($p[$k] ?? '')) ?: $def;
    update_option('smr_ai', [
        'chat_model' => trim($model('chat_model', 'gpt-4.1-mini')),
        'fallback_models' => trim($model('fallback_models', '')),
        'image_model' => trim($model('image_model', 'gpt-image-2')),
        'image_quality' => in_array($p['image_quality'] ?? '', ['low', 'medium', 'high'], true) ? $p['image_quality'] : 'medium',
        'tryon_daily' => min(5, max(0, (int) ($p['tryon_daily'] ?? 5))),
        'ai_rate' => max(1, (int) ($p['ai_rate'] ?? 20)),
        'max_mb' => min(20, max(1, (int) ($p['max_mb'] ?? 8))),
    ]);
    if (!empty($p['openai_key_delete'])) delete_option('smr_openai_key');
    elseif (!empty($p['openai_key'])) update_option('smr_openai_key', trim(sanitize_text_field($p['openai_key'])), false);
    $gcid = trim(sanitize_text_field($p['google_client_id'] ?? ''));
    update_option('smr_google_client_id', preg_match('/^[\w.-]+\.apps\.googleusercontent\.com$/', $gcid) ? $gcid : '');
    $relayErr = '';
    try { smr_relay_save_from_post($p); } catch (Throwable $e) { $relayErr = $e->getMessage(); }

    $store = (array) get_option('smr_store', smr_store_defaults());
    $store['assistant'] = [
        'about' => sanitize_textarea_field($p['ai_about'] ?? ''),
        'customers' => sanitize_textarea_field($p['ai_customers'] ?? ''),
        'strengths' => smr_lines(sanitize_textarea_field($p['ai_strengths'] ?? '')),
        'services' => smr_lines(sanitize_textarea_field($p['ai_services'] ?? '')),
        'policies' => smr_lines(sanitize_textarea_field($p['ai_policies'] ?? '')),
    ];
    update_option('smr_store', $store);
    if ($relayErr) set_transient('smr_relay_msg', [false, 'آدرس پل ذخیره نشد: ' . $relayErr], 120);
    wp_safe_redirect(admin_url('admin.php?page=samiran-ai&saved=1' . ($relayErr ? '#smr-relay-box' : '')));
    exit;
});

add_action('admin_post_smr_test_ai', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_test_ai');
    try {
        $reply = smr_ai_chat('در یک جمله کوتاه فارسی سلام کن.', [['role' => 'user', 'text' => 'سلام']]);
        set_transient('smr_ai_test_msg', mb_substr($reply, 0, 200), 60);
        $r = 'ok';
    } catch (SMR_AI_Error $e) {
        set_transient('smr_ai_test_msg', $e->getMessage() . ($e->detail ? ' — ' . mb_substr($e->detail, 0, 200) : ''), 60);
        $r = 'fail';
    }
    wp_safe_redirect(admin_url('admin.php?page=samiran-ai&test=' . $r));
    exit;
});

/* لینک تنظیمات روی صفحه «نمایش» قالب */
add_action('admin_notices', function () {
    $screen = get_current_screen();
    if (!$screen || $screen->id !== 'themes') return;
    echo '<div class="notice notice-info"><p>قالب سامیران: محصولات از منوی «محصولات»، اطلاعات فروشگاه از «سامیران ← تنظیمات فروشگاه» و به‌روزرسانی از «سامیران ← به‌روزرسانی قالب».</p></div>';
});
