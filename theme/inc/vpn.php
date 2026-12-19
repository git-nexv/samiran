<?php
/**
 * اتصال Gemini از طریق VPN (لینک VLESS) — برای سرورهای داخل ایران که مستقیم به گوگل وصل نمی‌شوند.
 *
 * روش کار: هسته Xray روی همین سرور اجرا می‌شود و یک پراکسی SOCKS5 فقط روی 127.0.0.1 باز می‌کند؛
 * فقط درخواست‌های سمت سرور به Gemini از این پراکسی عبور می‌کنند. لینک VLESS و کانفیگ فقط روی سرور
 * می‌مانند و هرگز به مرورگر بازدیدکننده نمی‌رسند.
 *
 * نیاز هاست: اجازه اجرای برنامه (تابع exec فعال) و افزونه cURL در PHP — روی VPS و بیشتر هاست‌های ابری هست،
 * روی بعضی هاست‌های اشتراکی بسته است.
 */
defined('ABSPATH') || exit;

function smr_vpn_link() { return (string) get_option('smr_vpn_link', ''); }
function smr_vpn_enabled() { return smr_vpn_link() !== '' && get_option('smr_vpn_on', '1') === '1'; }
function smr_vpn_port() { return (int) get_option('smr_vpn_port', 10808) ?: 10808; }

/** پوشه کاری با نام تصادفی داخل uploads (کانفیگ شامل اطلاعات سرور است، پس قابل حدس نباشد). */
function smr_vpn_dir() {
    $tag = get_option('smr_vpn_dirtag');
    if (!$tag) { $tag = wp_generate_password(20, false); update_option('smr_vpn_dirtag', $tag, false); }
    $dir = trailingslashit(wp_upload_dir()['basedir']) . 'samiran-vpn-' . $tag;
    if (!is_dir($dir)) {
        wp_mkdir_p($dir);
        @file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n");
        @file_put_contents("$dir/index.php", "<?php // silence\n");
    }
    return $dir;
}
function smr_vpn_bin() { return smr_vpn_dir() . '/xray'; }

function smr_vpn_can_exec() {
    if (!function_exists('exec')) return false;
    $off = array_map('trim', explode(',', (string) ini_get('disable_functions')));
    return !in_array('exec', $off, true) && function_exists('curl_init');
}

/** لینک vless://uuid@host:port?type=ws&security=tls&...#name را به اجزا تبدیل می‌کند. */
function smr_vpn_parse($link) {
    $link = trim($link);
    if (!preg_match('~^vless://([^@]+)@(\[[^\]]+\]|[^:/?#]+):(\d+)/?(\?[^#]*)?(#.*)?$~i', $link, $m)) {
        throw new InvalidArgumentException('لینک باید با vless:// شروع شود و شکل vless://UUID@HOST:PORT?... داشته باشد.');
    }
    $q = [];
    if (!empty($m[4])) foreach (explode('&', substr($m[4], 1)) as $pair) {
        if ($pair === '') continue;
        [$k, $v] = array_pad(explode('=', $pair, 2), 2, '');
        $q[strtolower(rawurldecode($k))] = rawurldecode($v);
    }
    $port = (int) $m[3];
    if ($port < 1 || $port > 65535) throw new InvalidArgumentException('پورت لینک نامعتبر است.');
    return [
        'id' => rawurldecode($m[1]),
        'host' => trim($m[2], '[]'),
        'port' => $port,
        'name' => isset($m[5]) ? rawurldecode(substr($m[5], 1)) : '',
        'q' => $q,
    ];
}

/** کانفیگ Xray: ورودی SOCKS روی 127.0.0.1 و خروجی VLESS. */
function smr_vpn_config($link, $port) {
    $v = smr_vpn_parse($link);
    $q = $v['q'];
    $net = strtolower($q['type'] ?? 'tcp');
    $net = ['splithttp' => 'xhttp', 'http' => 'xhttp', 'h2' => 'xhttp'][$net] ?? $net;
    if (!in_array($net, ['tcp', 'raw', 'ws', 'grpc', 'httpupgrade', 'xhttp', 'kcp'], true)) {
        throw new InvalidArgumentException("نوع اتصال «{$net}» پشتیبانی نمی‌شود.");
    }
    $sec = strtolower($q['security'] ?? 'none');
    if (!in_array($sec, ['tls', 'reality'], true) && !preg_match('/^(127\.|10\.|192\.168\.|localhost$)/', $v['host'])) {
        throw new InvalidArgumentException('این لینک رمزگذاری TLS یا Reality ندارد (security=none) و نسخه‌های جدید Xray آن را اجرا نمی‌کنند. یک لینک با security=tls یا reality بگذارید.');
    }
    $sni = $q['sni'] ?? ($q['host'] ?? '');
    $stream = ['network' => $net, 'security' => in_array($sec, ['tls', 'reality'], true) ? $sec : 'none'];
    $alpn = array_values(array_filter(array_map('trim', explode(',', $q['alpn'] ?? ''))));
    if ($sec === 'tls') {
        $stream['tlsSettings'] = array_filter([
            'serverName' => $sni ?: $v['host'],
            'fingerprint' => $q['fp'] ?? 'chrome',
            'alpn' => $alpn ?: null,
            // Xray 26: allowInsecure حذف شده؛ جایگزین‌ها pcs (پین گواهی) و vcn هستند
            'pinnedPeerCertSha256' => $q['pcs'] ?? null,
            'verifyPeerCertByName' => $q['vcn'] ?? null,
        ], fn($x) => $x !== null && $x !== '');
    } elseif ($sec === 'reality') {
        if (empty($q['pbk'])) throw new InvalidArgumentException('لینک Reality کلید عمومی (pbk) ندارد.');
        $stream['realitySettings'] = array_filter([
            'serverName' => $sni,
            'fingerprint' => $q['fp'] ?? 'chrome',
            'publicKey' => $q['pbk'],
            'shortId' => $q['sid'] ?? '',
            'spiderX' => $q['spx'] ?? '',
        ], fn($x) => $x !== '');
    }
    $path = $q['path'] ?? '/';
    $hostHdr = $q['host'] ?? '';
    switch ($net) {
        case 'ws':
            $stream['wsSettings'] = array_filter(['path' => $path, 'host' => $hostHdr]);
            break;
        case 'httpupgrade':
            $stream['httpupgradeSettings'] = array_filter(['path' => $path, 'host' => $hostHdr]);
            break;
        case 'xhttp':
            $stream['xhttpSettings'] = array_filter(['path' => $path, 'host' => $hostHdr, 'mode' => $q['mode'] ?? 'auto']);
            break;
        case 'grpc':
            $stream['grpcSettings'] = ['serviceName' => $q['servicename'] ?? ($q['path'] ?? ''), 'multiMode' => ($q['mode'] ?? '') === 'multi'];
            break;
        case 'kcp':
            $stream['kcpSettings'] = array_filter(['seed' => $q['seed'] ?? '']);
            break;
        default: // tcp / raw
            if (($q['headertype'] ?? '') === 'http') {
                $stream['tcpSettings'] = ['header' => ['type' => 'http', 'request' => [
                    'path' => array_map('trim', explode(',', $path)),
                    'headers' => $hostHdr ? ['Host' => array_map('trim', explode(',', $hostHdr))] : (object) [],
                ]]];
            }
    }
    $user = ['id' => $v['id'], 'encryption' => $q['encryption'] ?? 'none'];
    if (!empty($q['flow'])) $user['flow'] = $q['flow'];
    return [
        'log' => ['loglevel' => 'warning'],
        'inbounds' => [['tag' => 'in', 'listen' => '127.0.0.1', 'port' => (int) $port, 'protocol' => 'socks', 'settings' => ['auth' => 'noauth', 'udp' => false]]],
        'outbounds' => [
            ['tag' => 'vpn', 'protocol' => 'vless', 'settings' => ['vnext' => [['address' => $v['host'], 'port' => $v['port'], 'users' => [$user]]]], 'streamSettings' => $stream],
        ],
    ];
}

function smr_vpn_alive() {
    $fp = @fsockopen('127.0.0.1', smr_vpn_port(), $en, $es, 0.6);
    if ($fp) { fclose($fp); return true; }
    return false;
}

function smr_vpn_stop() {
    $pid = (int) get_option('smr_vpn_pid', 0);
    if ($pid > 1 && smr_vpn_can_exec()) {
        // فقط اگر این pid واقعاً xray خودمان باشد
        $cmd = @file_get_contents("/proc/$pid/cmdline");
        if ($cmd === false || strpos($cmd, smr_vpn_dir()) !== false) @exec('kill ' . $pid . ' 2>/dev/null');
    }
    delete_option('smr_vpn_pid');
    usleep(300000);
}

/** اگر هسته در حال اجرا نیست، اجرایش می‌کند. خطا را با پیام فارسی برمی‌گرداند. */
function smr_vpn_start($restart = false) {
    if ($restart) smr_vpn_stop();
    if (smr_vpn_alive()) return true;
    if (!smr_vpn_can_exec()) throw new RuntimeException('هاست اجازه اجرای برنامه را نمی‌دهد (تابع exec یا cURL غیرفعال است). از پشتیبانی هاست بخواهید exec را فعال کند، یا از «پل Cloudflare» در پایین همین صفحه استفاده کنید (نیازی به exec ندارد).');
    $bin = smr_vpn_bin();
    if (!is_file($bin)) throw new RuntimeException('هسته Xray نصب نشده است. در صفحه دستیار هوشمند روی «نصب خودکار هسته» بزنید یا فایل آن را بارگذاری کنید.');
    if (!is_executable($bin)) @chmod($bin, 0755);
    $dir = smr_vpn_dir();
    $cfg = "$dir/config.json";
    file_put_contents($cfg, wp_json_encode(smr_vpn_config(smr_vpn_link(), smr_vpn_port()), JSON_UNESCAPED_SLASHES));
    @chmod($cfg, 0600);
    $out = [];
    @exec('cd ' . escapeshellarg($dir) . ' && nohup ' . escapeshellarg($bin) . ' run -c ' . escapeshellarg($cfg) . ' > ' . escapeshellarg("$dir/xray.log") . ' 2>&1 & echo $!', $out);
    $pid = (int) ($out[0] ?? 0);
    if ($pid > 1) update_option('smr_vpn_pid', $pid, false);
    for ($i = 0; $i < 25; $i++) { usleep(200000); if (smr_vpn_alive()) return true; }
    $log = trim((string) @file_get_contents("$dir/xray.log"));
    throw new RuntimeException('هسته Xray اجرا نشد. ' . ($log ? 'گزارش: ' . mb_substr($log, -400) : ''));
}

/** cURL درخواست‌های Gemini را از پراکسی محلی عبور می‌دهد. */
function smr_vpn_curl_hook($handle, $args, $url) {
    if (!empty($args['_smr_relayed']) || !smr_vpn_enabled() || smr_relay_url()) return;
    if (strpos((string) $url, 'googleapis.com') === false && empty($args['smr_vpn'])) return;
    curl_setopt($handle, CURLOPT_PROXY, '127.0.0.1:' . smr_vpn_port());
    curl_setopt($handle, CURLOPT_PROXYTYPE, CURLPROXY_SOCKS5_HOSTNAME);
}
add_action('http_api_curl', 'smr_vpn_curl_hook', 10, 3);

/** پیش از هر درخواست Gemini صدا زده می‌شود. */
function smr_vpn_prepare() {
    if (smr_relay_url() || !smr_vpn_enabled()) return;
    smr_vpn_start();
    // اطمینان از اینکه WordPress از cURL استفاده کند (فقط cURL پراکسی SOCKS دارد)
    add_filter('use_streams_transport', '__return_false');
}

/** دانلود هسته Xray از گیت‌هاب (نسخه مناسب پردازنده سرور). */
function smr_vpn_install_from_zip($zip) {
    if (!class_exists('ZipArchive')) throw new RuntimeException('افزونه ZipArchive در PHP فعال نیست؛ فایل خود xray (بدون zip) را بارگذاری کنید.');
    $z = new ZipArchive();
    if ($z->open($zip) !== true) throw new RuntimeException('فایل zip باز نشد.');
    $data = $z->getFromName('xray');
    $z->close();
    if ($data === false) throw new RuntimeException('فایل xray داخل zip پیدا نشد.');
    smr_vpn_install_bin($data);
}
function smr_vpn_install_bin($data) {
    if (substr($data, 0, 4) !== "\x7fELF") throw new RuntimeException('این فایل برنامه لینوکسی Xray نیست.');
    smr_vpn_stop();
    $bin = smr_vpn_bin();
    file_put_contents($bin, $data);
    @chmod($bin, 0755);
}
function smr_vpn_download() {
    $arch = php_uname('m');
    $asset = preg_match('/aarch64|arm64/i', $arch) ? 'Xray-linux-arm64-v8a.zip' : 'Xray-linux-64.zip';
    require_once ABSPATH . 'wp-admin/includes/file.php';
    $tmp = download_url('https://github.com/XTLS/Xray-core/releases/latest/download/' . $asset, 180);
    if (is_wp_error($tmp)) throw new RuntimeException('دانلود از گیت‌هاب ناموفق بود (' . $tmp->get_error_message() . '). فایل ' . $asset . ' را خودتان دانلود و در همین بخش بارگذاری کنید.');
    try { smr_vpn_install_from_zip($tmp); } finally { @unlink($tmp); }
}

/** آزمایش: آی‌پی و کشور خروجی از طریق VPN + دسترسی به Gemini. */
function smr_vpn_test() {
    if (smr_relay_url()) return smr_relay_test();
    smr_vpn_start();
    add_filter('use_streams_transport', '__return_false');
    $r = wp_remote_get('https://www.cloudflare.com/cdn-cgi/trace', ['timeout' => 20, 'smr_vpn' => 1]);
    if (is_wp_error($r)) throw new RuntimeException('VPN وصل نشد: ' . $r->get_error_message());
    preg_match('/^ip=(.+)$/m', wp_remote_retrieve_body($r), $ip);
    preg_match('/^loc=(.+)$/m', wp_remote_retrieve_body($r), $loc);
    $g = wp_remote_get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', ['timeout' => 20, 'headers' => ['x-goog-api-key' => smr_gemini_key()]]);
    $gs = is_wp_error($g) ? 'خطا: ' . $g->get_error_message() : 'HTTP ' . wp_remote_retrieve_response_code($g);
    return sprintf('VPN وصل است — آی‌پی خروجی %s (کشور %s). پاسخ Gemini: %s', trim($ip[1] ?? '?'), trim($loc[1] ?? '?'), $gs);
}

/* ---------- راه دوم: پل (Relay) — بدون نیاز به exec ----------
 * یک Cloudflare Worker (یا هر سرور خارج) درخواست‌های سرور به گوگل را جابه‌جا می‌کند.
 * فقط دو مقصد مجاز است (Gemini و بررسی ورود گوگل) و بدون رمز پل، هیچ درخواستی پذیرفته نمی‌شود. */
function smr_relay_url() { return rtrim((string) get_option('smr_relay_url', ''), '/'); }
function smr_relay_secret() {
    $s = (string) get_option('smr_relay_secret', '');
    if (strlen($s) < 32) { $s = bin2hex(random_bytes(24)); update_option('smr_relay_secret', $s, false); }
    return $s;
}
function smr_relay_map() { return ['generativelanguage.googleapis.com' => 'gl', 'oauth2.googleapis.com' => 'oauth']; }

/** درخواست‌های وردپرس به گوگل را بی‌صدا به پل می‌فرستد. */
add_filter('pre_http_request', function ($pre, $args, $url) {
    $relay = smr_relay_url();
    if ($pre !== false || !$relay || !empty($args['_smr_relayed'])) return $pre;
    $host = strtolower((string) wp_parse_url($url, PHP_URL_HOST));
    $map = smr_relay_map();
    if (!isset($map[$host])) return $pre;
    $path = (string) wp_parse_url($url, PHP_URL_PATH);
    $q = (string) wp_parse_url($url, PHP_URL_QUERY);
    $args['_smr_relayed'] = 1;
    $args['headers'] = array_merge((array) ($args['headers'] ?? []), ['x-smr-relay' => smr_relay_secret()]);
    return wp_remote_request($relay . '/' . $map[$host] . $path . ($q !== '' ? '?' . $q : ''), $args);
}, 10, 3);

function smr_relay_test() {
    $g = wp_remote_get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', ['timeout' => 20, 'headers' => ['x-goog-api-key' => smr_gemini_key()]]);
    if (is_wp_error($g)) throw new RuntimeException('سرور به پل وصل نشد: ' . $g->get_error_message() . ' — اگر آدرس workers.dev است، در ایران معمولاً بسته است؛ یک دامنه خودتان روی Cloudflare به Worker وصل کنید.');
    $code = (int) wp_remote_retrieve_response_code($g);
    $body = (string) wp_remote_retrieve_body($g);
    if ($code === 403 && str_contains($body, 'forbidden-relay')) throw new RuntimeException('پل درخواست را رد کرد: رمز پل با کد Worker یکی نیست. کد Worker را دوباره از همین صفحه کپی و منتشر کنید.');
    if ($code === 200) return 'پل کار می‌کند و Gemini پاسخ داد (HTTP 200). ✅';
    if (str_contains($body, 'location is not supported')) throw new RuntimeException('پل وصل است ولی گوگل موقعیت سرور پل را نمی‌پذیرد (User location is not supported).');
    if ($code === 400 || $code === 403) return "پل وصل است و Gemini پاسخ داد (HTTP $code) — کلید API را بررسی کنید.";
    throw new RuntimeException("پل پاسخ غیرمنتظره داد (HTTP $code): " . mb_substr(wp_strip_all_tags($body), 0, 200));
}

/** کد آماده Cloudflare Worker با رمز همین سایت. */
function smr_relay_worker_code() {
    $secret = smr_relay_secret();
    return <<<JS
// Samiran relay — فقط Gemini و بررسی ورود گوگل
const SECRET = '$secret';
const HOSTS = { gl: 'generativelanguage.googleapis.com', oauth: 'oauth2.googleapis.com' };
export default {
  async fetch(req) {
    if (req.headers.get('x-smr-relay') !== SECRET) return new Response('forbidden-relay', { status: 403 });
    const u = new URL(req.url);
    const m = u.pathname.match(/^\/(gl|oauth)(\/.*)$/);
    if (!m) return new Response('not found', { status: 404 });
    const h = new Headers();
    for (const k of ['content-type', 'x-goog-api-key', 'accept']) if (req.headers.get(k)) h.set(k, req.headers.get(k));
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    return fetch('https://' + HOSTS[m[1]] + m[2] + u.search, { method: req.method, headers: h, body: hasBody ? await req.arrayBuffer() : undefined });
  },
};
JS;
}

/* ---------- ذخیره تنظیمات و دکمه‌های مدیریت ---------- */
function smr_vpn_back($msg, $ok) {
    set_transient('smr_vpn_msg', [$ok, $msg], 120);
    wp_safe_redirect(admin_url('admin.php?page=samiran-ai#smr-vpn'));
    exit;
}

/** از فرم ذخیره دستیار (smr_save_ai) صدا زده می‌شود. */
function smr_vpn_save_from_post($p) {
    $relay = trim((string) ($p['relay_url'] ?? ''));
    if ($relay === '') delete_option('smr_relay_url');
    elseif (preg_match('#^https://[a-z0-9.-]+(/[\w./-]*)?$#i', $relay)) update_option('smr_relay_url', rtrim($relay, '/'), false);
    else throw new RuntimeException('آدرس پل باید با https:// شروع شود، مثل https://relay.example.com');
    $old = smr_vpn_link();
    if (!empty($p['vpn_delete'])) {
        smr_vpn_stop();
        delete_option('smr_vpn_link');
        return;
    }
    update_option('smr_vpn_on', empty($p['vpn_on']) ? '0' : '1', false);
    $port = (int) ($p['vpn_port'] ?? 10808);
    if ($port >= 1024 && $port <= 65535 && $port !== smr_vpn_port()) { smr_vpn_stop(); update_option('smr_vpn_port', $port, false); }
    $link = trim(preg_replace('/\s+/', '', wp_check_invalid_utf8((string) ($p['vpn_link'] ?? ''))));
    if ($link === '') return;
    smr_vpn_config($link, smr_vpn_port()); // اعتبارسنجی — در صورت خطا Exception
    update_option('smr_vpn_link', $link, false);
    if ($link !== $old) smr_vpn_stop();
}

add_action('admin_post_smr_vpn_action', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_vpn_action');
    $do = sanitize_key($_POST['do'] ?? '');
    try {
        if ($do === 'install') { smr_vpn_download(); smr_vpn_back('هسته Xray نصب شد.', true); }
        if ($do === 'upload') {
            $f = $_FILES['xray_file'] ?? null;
            if (!$f || !empty($f['error']) || !is_uploaded_file($f['tmp_name'])) throw new RuntimeException('فایلی بارگذاری نشد.');
            if (preg_match('/\.zip$/i', $f['name'])) smr_vpn_install_from_zip($f['tmp_name']);
            else smr_vpn_install_bin(file_get_contents($f['tmp_name']));
            smr_vpn_back('هسته Xray از فایل بارگذاری‌شده نصب شد.', true);
        }
        if ($do === 'restart') { smr_vpn_start(true); smr_vpn_back('VPN دوباره راه‌اندازی شد.', true); }
        if ($do === 'stop') { smr_vpn_stop(); smr_vpn_back('VPN متوقف شد.', true); }
        if ($do === 'test') smr_vpn_back(smr_vpn_test(), true);
    } catch (Throwable $e) {
        smr_vpn_back($e->getMessage(), false);
    }
    smr_vpn_back('کار نامعتبر.', false);
});

/** باکس VPN در صفحه «دستیار هوشمند». داخل فرم اصلی نیست؛ فرم‌های خودش را دارد. */
function smr_vpn_box_html() {
    $link = smr_vpn_link();
    $info = '';
    if ($link) { try { $v = smr_vpn_parse($link); $info = ($v['name'] ? $v['name'] . ' — ' : '') . $v['host'] . ':' . $v['port'] . ' · ' . ($v['q']['type'] ?? 'tcp') . ' · ' . ($v['q']['security'] ?? 'none'); } catch (Throwable $e) { $info = 'لینک نامعتبر'; } }
    $bin = is_file(smr_vpn_bin());
    $alive = $link && smr_vpn_alive();
    $exec = smr_vpn_can_exec();
    $msg = get_transient('smr_vpn_msg'); if ($msg) delete_transient('smr_vpn_msg');
    $dot = fn($ok) => '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-inline-end:6px;background:' . ($ok ? '#1f9d55' : '#d63638') . '"></span>';
    ?>
    <div id="smr-vpn" class="smr-vpn-box" style="max-width:820px;margin:24px 0;padding:20px 22px;border:1px solid #c3c4c7;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.05)">
        <h2 style="margin-top:0">🔒 اتصال Gemini از طریق VPN (VLESS)</h2>
        <p style="margin-top:0;color:#50575e">اگر سرور سایت داخل ایران است و به Gemini وصل نمی‌شود، لینک VLESS خود را اینجا بگذارید. فقط درخواست‌های سرور به گوگل از VPN عبور می‌کنند؛ بقیه سایت و بازدیدکننده‌ها دست نمی‌خورند و لینک هرگز به مرورگر نمی‌رسد.</p>
        <?php if ($msg): ?><div class="notice notice-<?php echo $msg[0] ? 'success' : 'error'; ?> inline"><p><?php echo esc_html($msg[1]); ?></p></div><?php endif; ?>
        <table class="widefat striped" style="margin:12px 0"><tbody>
            <tr><td style="width:180px">پل (بدون exec)</td><td><?php echo $dot((bool) smr_relay_url()) . (smr_relay_url() ? '<code dir="ltr">' . esc_html(smr_relay_url()) . '</code> — فعال؛ VPN استفاده نمی‌شود' : 'تنظیم نشده'); ?></td></tr>
            <tr><td>لینک VLESS</td><td><?php echo $dot((bool) $link) . esc_html($link ? $info : 'وارد نشده'); ?></td></tr>
            <tr><td>اجازه اجرای برنامه در هاست</td><td><?php echo $dot($exec) . ($exec ? 'دارد' : 'ندارد (exec یا cURL غیرفعال است)'); ?></td></tr>
            <tr><td>هسته Xray</td><td><?php echo $dot($bin) . ($bin ? 'نصب شده' : 'نصب نشده'); ?></td></tr>
            <tr><td>وضعیت تونل</td><td><?php echo $dot($alive) . ($alive ? 'فعال روی 127.0.0.1:' . smr_vpn_port() : ($link && !smr_vpn_enabled() ? 'خاموش (تیک استفاده برداشته شده)' : 'غیرفعال — با اولین درخواست یا دکمه «راه‌اندازی» روشن می‌شود')); ?></td></tr>
        </tbody></table>

        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" enctype="multipart/form-data" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <input type="hidden" name="action" value="smr_vpn_action">
            <?php wp_nonce_field('smr_vpn_action'); ?>
            <?php if (!$bin && $exec && !smr_relay_url()): ?>
                <button class="button button-primary" name="do" value="install">نصب خودکار هسته Xray</button>
            <?php endif; ?>
            <?php if (smr_relay_url()): ?>
                <button class="button button-primary" name="do" value="test">آزمایش پل و Gemini</button>
            <?php elseif ($link && $bin): ?>
                <button class="button button-primary" name="do" value="test">آزمایش VPN و Gemini</button>
                <button class="button" name="do" value="restart">راه‌اندازی دوباره</button>
                <?php if ($alive): ?><button class="button" name="do" value="stop">توقف</button><?php endif; ?>
            <?php endif; ?>
            <details style="flex-basis:100%;margin-top:6px"><summary style="cursor:pointer">گیت‌هاب باز نمی‌شود؟ فایل Xray را دستی بارگذاری کنید</summary>
                <p class="description">فایل <code dir="ltr"><?php echo esc_html(preg_match('/aarch64|arm64/i', php_uname('m')) ? 'Xray-linux-arm64-v8a.zip' : 'Xray-linux-64.zip'); ?></code> را از صفحه انتشار Xray-core در گیت‌هاب دانلود کنید و اینجا بدهید.</p>
                <input type="file" name="xray_file" accept=".zip,application/zip,application/octet-stream"> <button class="button" name="do" value="upload">بارگذاری و نصب</button>
            </details>
        </form>
        <details id="smr-relay" <?php echo !$exec || smr_relay_url() ? 'open' : ''; ?> style="margin-top:16px;padding:14px 16px;border-radius:12px;background:#f6f7f7">
            <summary style="cursor:pointer;font-weight:600">🌉 هاست اجازه exec نمی‌دهد؟ راه دوم: پل Cloudflare (رایگان، بدون نصب روی هاست)</summary>
            <ol style="line-height:2">
                <li>در <a href="https://dash.cloudflare.com" target="_blank" rel="noopener">dash.cloudflare.com</a> (با فیلترشکن) وارد شوید → <b>Workers &amp; Pages</b> → <b>Create</b> → <b>Create Worker</b> → Deploy.</li>
                <li><b>Edit code</b> را بزنید، همه کد را پاک کنید، کد زیر را بگذارید و <b>Deploy</b> کنید.</li>
                <li>چون آدرس‌های <code>workers.dev</code> از ایران معمولاً بسته‌اند: در <b>Settings → Domains &amp; Routes → Add → Custom domain</b> یک زیردامنه از دامنه خودتان (مثلاً <code dir="ltr">relay.samiran.ir</code>) بدهید. دامنه باید روی Cloudflare باشد.</li>
                <li>آن آدرس را در فیلد «آدرس پل» بالای همین صفحه بگذارید، ذخیره کنید و «آزمایش پل و Gemini» را بزنید.</li>
            </ol>
            <textarea readonly class="large-text code" rows="18" dir="ltr" onclick="this.select()"><?php echo esc_textarea(smr_relay_worker_code()); ?></textarea>
            <p class="description">رمز داخل کد مخصوص سایت شماست و فقط مدیر آن را می‌بیند؛ بدون آن، پل به کسی جواب نمی‌دهد. کلید Gemini روی سرور شما می‌ماند و فقط از پل عبور می‌کند.</p>
        </details>
    </div>
    <?php
}

/** فیلدهای VPN داخل فرم اصلی تنظیمات دستیار. */
function smr_vpn_fields_html() {
    $has = smr_vpn_link() !== '';
    ?>
    <tr><th scope="row"><label for="vpn_link">لینک VPN (VLESS)</label></th><td>
        <textarea class="large-text code" rows="3" id="vpn_link" name="vpn_link" dir="ltr" autocomplete="off" spellcheck="false" placeholder="<?php echo $has ? '•••••••• (ذخیره شده — برای تغییر، لینک تازه را بگذارید)' : 'vless://UUID@server:443?type=ws&security=tls&sni=...#name'; ?>"></textarea>
        <p>
            <label><input type="checkbox" name="vpn_on" value="1" <?php checked(get_option('smr_vpn_on', '1') === '1'); ?>> اتصال به Gemini از طریق این VPN</label>
            <?php if ($has): ?><label style="margin-inline-start:14px"><input type="checkbox" name="vpn_delete" value="1"> حذف لینک</label><?php endif; ?>
        </p>
        <p><label>پورت داخلی پراکسی: <input type="number" name="vpn_port" value="<?php echo (int) smr_vpn_port(); ?>" min="1024" max="65535" style="width:90px" dir="ltr"></label></p>
        <p><label>آدرس پل (اگر هاست exec ندارد): <input class="regular-text" type="url" name="relay_url" value="<?php echo esc_attr(smr_relay_url()); ?>" placeholder="https://relay.your-domain.ir" dir="ltr"></label></p>
        <p class="description">اگر آدرس پل وارد شود، به جای VPN از پل استفاده می‌شود (راهنما در باکس پایین صفحه).</p>
        <p class="description">انواع پشتیبانی‌شده: TCP، WebSocket، gRPC، HTTPUpgrade، XHTTP با TLS یا Reality. وضعیت و دکمه آزمایش در باکس «اتصال Gemini از طریق VPN» پایین همین صفحه است.</p>
    </td></tr>
    <?php
}
