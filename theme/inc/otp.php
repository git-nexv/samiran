<?php
/**
 * ورود و ثبت‌نام با شماره موبایل و کد پیامکی.
 * کد فقط به‌صورت هش و برای ۳ دقیقه نگه داشته می‌شود. شماره تأییدشده در متای _smr_phone ذخیره می‌شود
 * (شماره‌ای که مشتری فقط در فرم نشانی نوشته، برای ورود استفاده نمی‌شود).
 */
defined('ABSPATH') || exit;

const SMR_OTP_TTL = 180;
const SMR_OTP_WAIT = 60;
const SMR_OTP_TRIES = 5;

function smr_otp_enabled() {
    $s = smr_sms_settings();
    return $s['username'] && $s['apikey'] && $s['body_otp'];
}

function smr_otp_key($phone) { return 'smr_otp_' . md5($phone . wp_salt('nonce')); }

/** محدودیت ارسال برای هر شماره (مستقل از IP) */
function smr_otp_phone_quota($phone) {
    $key = 'smr_otpq_' . md5($phone . wp_salt('nonce'));
    $row = get_transient($key);
    if (!is_array($row) || $row['reset'] <= time()) $row = ['count' => 0, 'reset' => time() + HOUR_IN_SECONDS];
    if ($row['count'] >= 5) return false;
    $row['count']++;
    set_transient($key, $row, max(1, $row['reset'] - time()));
    return true;
}

/** [وضعیت HTTP، پاسخ] */
function smr_otp_request($phone) {
    if (!smr_otp_enabled()) return [503, ['error' => 'ورود با پیامک هنوز فعال نشده است.']];
    $phone = smr_normalize_phone($phone);
    if (!smr_is_iran_mobile($phone)) return [422, ['error' => 'شماره موبایل معتبر نیست.']];
    $old = get_transient(smr_otp_key($phone));
    if (is_array($old) && $old['sent'] + SMR_OTP_WAIT > time()) return [429, ['error' => 'کد ارسال شده است. یک دقیقه بعد دوباره تلاش کنید.']];
    if (!smr_rate_hit('otpsend', 10, HOUR_IN_SECONDS)['ok'] || !smr_otp_phone_quota($phone)) return [429, ['error' => 'تعداد درخواست کد زیاد بوده است. کمی بعد دوباره تلاش کنید.']];
    $code = (string) random_int(10000, 99999);
    set_transient(smr_otp_key($phone), ['hash' => wp_hash_password($code), 'sent' => time(), 'expires' => time() + SMR_OTP_TTL, 'tries' => 0], SMR_OTP_TTL);
    if (!smr_sms_send($phone, smr_sms_settings()['body_otp'], [$code])[0]) {
        delete_transient(smr_otp_key($phone));
        return [502, ['error' => 'ارسال پیامک ناموفق بود. لطفاً دوباره تلاش کنید.']];
    }
    return [200, ['ok' => true, 'wait' => SMR_OTP_WAIT]];
}

function smr_otp_verify($phone, $code) {
    $phone = smr_normalize_phone($phone);
    $code = preg_replace('/\D/', '', smr_latin_digits((string) $code));
    $key = smr_otp_key($phone);
    $row = get_transient($key);
    if (!is_array($row) || $row['expires'] <= time()) throw new RuntimeException('کد منقضی شده است. دوباره کد بگیرید.', 410);
    if ($row['tries'] >= SMR_OTP_TRIES) throw new RuntimeException('تعداد تلاش‌ها زیاد بود. دوباره کد بگیرید.', 429);
    $row['tries']++;
    set_transient($key, $row, max(1, $row['expires'] - time()));
    if (!wp_check_password($code, $row['hash'])) throw new RuntimeException('کد وارد شده درست نیست.', 401);
    delete_transient($key); // هر کد فقط یک بار
    smr_otp_login($phone);
}

function smr_otp_login($phone) {
    $found = get_users(['meta_key' => '_smr_phone', 'meta_value' => $phone, 'number' => 1]);
    $u = $found ? $found[0] : null;
    $current = smr_account_user();
    // مشتریِ واردشده (مثلاً با گوگل) شماره‌اش را به همین حساب وصل می‌کند
    if (!$u && $current && !user_can($current, 'edit_posts')) $u = $current;
    if ($u && user_can($u, 'edit_posts')) throw new RuntimeException('مدیر سایت باید از پیشخوان وردپرس وارد شود.', 403);
    if (!$u) {
        $login = 'm' . substr($phone, 1) . '_' . wp_generate_password(4, false);
        $id = wp_insert_user(['user_login' => $login, 'user_pass' => wp_generate_password(32, true, true), 'display_name' => 'مشتری سامیران', 'role' => 'subscriber']);
        if (is_wp_error($id)) throw new RuntimeException('ساخت حساب ناموفق بود.', 500);
        $u = get_user_by('id', $id);
    }
    update_user_meta($u->ID, '_smr_phone', $phone);
    $prof = get_user_meta($u->ID, '_smr_profile', true);
    $prof = is_array($prof) ? $prof : [];
    if (empty($prof['phone'])) update_user_meta($u->ID, '_smr_profile', array_merge($prof, ['phone' => $phone]));
    wp_set_current_user($u->ID);
    wp_set_auth_cookie($u->ID, true, is_ssl());
}
