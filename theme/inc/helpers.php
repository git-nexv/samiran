<?php
/** ابزارهای کوچک مشترک (همتای server/lib/utils.js و validate.js). */
defined('ABSPATH') || exit;

function smr_e($v) {
    return htmlspecialchars((string) ($v ?? ''), ENT_QUOTES, 'UTF-8');
}

function smr_fa_digits($v) {
    return strtr((string) ($v ?? ''), ['0' => '۰', '1' => '۱', '2' => '۲', '3' => '۳', '4' => '۴', '5' => '۵', '6' => '۶', '7' => '۷', '8' => '۸', '9' => '۹']);
}

/** 68500000 → «۶۸٬۵۰۰٬۰۰۰» */
function smr_fa_num($n) {
    return smr_fa_digits(number_format((float) $n, 0, '.', '٬'));
}

function smr_price($v, $currency = 'تومان') {
    if (!$v) return 'استعلام قیمت';
    return smr_fa_num(round((float) $v)) . ' ' . $currency;
}

function smr_tel_href($phone) {
    return 'tel:' . preg_replace('/[^\d+]/', '', (string) $phone);
}

function smr_json($data) {
    return wp_json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
}

function smr_discount($price, $old) {
    if (!$old || $old <= $price) return 0;
    return (int) round((1 - $price / $old) * 100);
}

/** مسیر نسبی سایت → آدرس کامل (فایل‌های /images/… از پوشه assets قالب خوانده می‌شوند). */
function smr_asset($path) {
    $path = (string) $path;
    if ($path === '' || preg_match('#^(https?:)?//#', $path) || str_starts_with($path, 'data:')) return $path;
    return SMR_URI . '/assets/' . ltrim($path, '/');
}

function smr_url($path = '/') {
    $path = (string) $path;
    if (preg_match('#^https?://#', $path)) return $path;
    return untrailingslashit(home_url()) . ($path === '' || $path[0] !== '/' ? '/' : '') . $path;
}

function smr_latin_digits($s) {
    return strtr((string) ($s ?? ''), [
        '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
        '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
    ]);
}

function smr_normalize_phone($s) {
    $p = preg_replace('/[\s\-()]/', '', smr_latin_digits($s));
    if (str_starts_with($p, '+98')) $p = '0' . substr($p, 3);
    elseif (str_starts_with($p, '0098')) $p = '0' . substr($p, 4);
    elseif (preg_match('/^9\d{9}$/', $p)) $p = '0' . $p;
    return $p;
}

function smr_is_iran_mobile($s) {
    return (bool) preg_match('/^09\d{9}$/', smr_normalize_phone($s));
}

function smr_clean_text($s, $max) {
    $s = is_scalar($s) ? (string) $s : '';
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $s) ?? '';
    return mb_substr(trim($s), 0, $max);
}

function smr_sniff_image($bytes) {
    if (!is_string($bytes) || strlen($bytes) < 12) return null;
    if (substr($bytes, 0, 3) === "\xFF\xD8\xFF") return 'image/jpeg';
    if (substr($bytes, 0, 8) === "\x89PNG\r\n\x1A\n") return 'image/png';
    if (substr($bytes, 0, 4) === 'RIFF' && substr($bytes, 8, 4) === 'WEBP') return 'image/webp';
    return null;
}

/** سال جاری شمسی (برای فوتر). */
function smr_jalali_year() {
    $y = (int) gmdate('Y');
    $md = (int) gmdate('nd');
    return $y - ($md >= 321 ? 621 : 622);
}

/** IP بازدیدکننده (پشت پروکسی فقط اگر SMR_TRUST_PROXY در wp-config تعریف شده باشد). */
function smr_client_ip() {
    if (defined('SMR_TRUST_PROXY') && SMR_TRUST_PROXY && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        return trim(explode(',', (string) $_SERVER['HTTP_X_FORWARDED_FOR'])[0]);
    }
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

/**
 * محدودکننده ساده بر اساس IP (transient). برمی‌گرداند: ['ok'=>bool, 'remaining'=>int, 'key'=>string]
 */
function smr_rate_hit($bucket, $max, $window) {
    $key = 'smr_rl_' . $bucket . '_' . md5(smr_client_ip() . wp_salt('nonce'));
    $row = get_transient($key);
    if (!is_array($row) || $row['reset'] <= time()) $row = ['count' => 0, 'reset' => time() + $window];
    if ($row['count'] >= $max) return ['ok' => false, 'remaining' => 0, 'key' => $key];
    $row['count']++;
    set_transient($key, $row, max(1, $row['reset'] - time()));
    return ['ok' => true, 'remaining' => max(0, $max - $row['count']), 'key' => $key];
}

/** برگرداندن یک واحد سهمیه (وقتی درخواست به خطا خورد). */
function smr_rate_refund($key) {
    $row = get_transient($key);
    if (!is_array($row) || $row['count'] <= 0) return;
    $row['count']--;
    set_transient($key, $row, max(1, $row['reset'] - time()));
}
