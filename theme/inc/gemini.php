<?php
/** کلاینت REST جمنای — فقط سمت سرور (همتای server/lib/gemini.js). */
defined('ABSPATH') || exit;

class SMR_AI_Error extends Exception {
    public $status; public $detail; public $retryable;
    public function __construct($message, $status = 502, $detail = '', $retryable = false) {
        parent::__construct($message);
        $this->status = $status; $this->detail = (string) $detail; $this->retryable = $retryable;
    }
}

function smr_ai_configured() {
    return smr_gemini_key() !== '';
}

function smr_gemini_call($model, $body, $timeout = 90) {
    if (!smr_ai_configured()) {
        throw new SMR_AI_Error('دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً دوباره امتحان کنید یا با فروشگاه تماس بگیرید.', 503, 'GEMINI key missing');
    }
    $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent';
    $res = wp_remote_post($url, [
        'timeout' => $timeout,
        'headers' => ['Content-Type' => 'application/json', 'x-goog-api-key' => smr_gemini_key()],
        'body' => wp_json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ]);
    if (is_wp_error($res)) {
        $msg = $res->get_error_message();
        if (stripos($msg, 'timed out') !== false || stripos($msg, 'timeout') !== false) {
            throw new SMR_AI_Error('پاسخ سرویس هوش مصنوعی بیش از حد طول کشید. لطفاً دوباره تلاش کنید.', 504, 'timeout', true);
        }
        throw new SMR_AI_Error((smr_relay_url() ? 'ارتباط با سرویس هوش مصنوعی از طریق پل برقرار نشد. مدیر سایت باید پل را در «دستیار هوشمند» آزمایش کند.' : 'ارتباط با سرویس هوش مصنوعی برقرار نشد. اگر سرور در ایران است، مدیر سایت باید «پل Cloudflare» را در «دستیار هوشمند» راه بیندازد.'), 502, $msg);
    }
    $code = (int) wp_remote_retrieve_response_code($res);
    $text = (string) wp_remote_retrieve_body($res);
    $json = json_decode($text, true);

    if ($code < 200 || $code >= 300) {
        $msg = $json['error']['message'] ?? mb_substr($text, 0, 300);
        $reason = wp_json_encode($json['error']['details'] ?? '');
        error_log("[samiran gemini] $model HTTP $code: $msg");
        if ($code === 400 && preg_match('/API_KEY_INVALID|API key not valid/i', $msg . $reason)) throw new SMR_AI_Error('کلید API دستیار هوشمند نامعتبر است. مدیر سایت باید آن را بررسی کند.', 503, $msg);
        if (preg_match('/location is not supported|FAILED_PRECONDITION/i', $msg)) throw new SMR_AI_Error('سرویس Gemini از محل سرور در دسترس نیست. سرور باید خارج از مناطق محدودشده میزبانی شود.', 503, $msg);
        if ($code === 429 && preg_match('/limit: 0\b/', $msg)) {
            error_log("[samiran gemini] مدل $model روی پلن رایگان سهمیه ندارد. در Google AI Studio حساب پرداخت (Billing) را فعال کنید.");
            throw new SMR_AI_Error('این قابلیت فعلاً در دسترس نیست. لطفاً بعداً دوباره سر بزنید یا با فروشگاه تماس بگیرید.', 503, $msg, true);
        }
        if ($code === 429) throw new SMR_AI_Error('ظرفیت دستیار هوشمند موقتاً پر شده است. چند دقیقه دیگر دوباره امتحان کنید.', 429, $msg, true);
        if ($code === 404) throw new SMR_AI_Error('مدل هوش مصنوعی تنظیم‌شده پیدا نشد. مدیر سایت باید نام مدل را در «سامیران ← دستیار هوشمند» بررسی کند.', 503, $msg);
        if ($code === 400) throw new SMR_AI_Error('درخواست توسط سرویس هوش مصنوعی پذیرفته نشد. اگر عکس فرستاده‌اید، عکس دیگری امتحان کنید.', 400, $msg);
        if ($code === 503 || $code === 500) throw new SMR_AI_Error('سرویس هوش مصنوعی در این لحظه شلوغ است. لطفاً چند لحظه دیگر دوباره امتحان کنید.', 503, $msg, true);
        throw new SMR_AI_Error('سرویس هوش مصنوعی با خطا مواجه شد. لطفاً دوباره تلاش کنید.', 502, $msg);
    }
    if (!is_array($json)) throw new SMR_AI_Error('پاسخ نامعتبر از سرویس هوش مصنوعی دریافت شد.', 502, 'invalid json');
    if (!empty($json['promptFeedback']['blockReason'])) {
        throw new SMR_AI_Error('این درخواست به دلیل قوانین ایمنی سرویس پردازش نشد. لطفاً عکس یا متن دیگری امتحان کنید.', 422, $json['promptFeedback']['blockReason']);
    }
    return $json;
}

function smr_gemini_parts($json) {
    return $json['candidates'][0]['content']['parts'] ?? [];
}

/** @param array $messages [['role'=>'user'|'model','text'=>...]] */
function smr_gemini_fast_thinking($model) {
    if (preg_match('/2\.5/', $model)) return ['thinkingBudget' => str_contains($model, 'pro') ? 128 : 0];
    return ['thinkingLevel' => str_contains($model, 'lite') ? 'minimal' : 'low'];
}

function smr_gemini_chat($system, $messages) {
    $ai = smr_ai_settings();
    $body = [
        'systemInstruction' => ['parts' => [['text' => $system]]],
        'contents' => array_map(fn($m) => ['role' => $m['role'], 'parts' => [['text' => $m['text']]]], $messages),
        'generationConfig' => ['temperature' => 0.7, 'maxOutputTokens' => 4096],
    ];
    $models = array_values(array_unique(array_filter(array_map('trim', array_merge([$ai['chat_model']], explode(',', $ai['fallback_models']))))));
    $json = null;
    // مدلی که سهمیه‌اش تمام شده، تا ۳۰ دقیقه کنار گذاشته می‌شود تا هر پیام منتظر خطای آن نماند.
    $ready = array_values(array_filter($models, fn($m) => !get_transient('smr_ai_cool_' . md5($m))));
    if ($ready) $models = $ready;
    foreach ($models as $i => $model) {
        try {
            // فکر کردن (thinking) مدل را کم می‌کنیم تا جواب چند برابر سریع‌تر برسد.
            $fast = $body;
            $fast['generationConfig']['thinkingConfig'] = smr_gemini_fast_thinking($model);
            try {
                $json = smr_gemini_call($model, $fast, 20);
            } catch (SMR_AI_Error $e) {
                if ($e->status !== 400 || !preg_match('/think/i', (string) $e->detail)) throw $e;
                $json = smr_gemini_call($model, $body, 20); // مدلی که این تنظیم را نمی‌پذیرد
            }
            break;
        } catch (SMR_AI_Error $e) {
            if ($e->status === 429 || ($e->status === 503 && preg_match('/limit: 0\b|quota/i', (string) $e->detail))) set_transient('smr_ai_cool_' . md5($model), 1, 30 * MINUTE_IN_SECONDS);
            if (!$e->retryable || $i === count($models) - 1) throw $e;
            error_log("[samiran gemini] $model busy → trying " . $models[$i + 1]);
        }
    }
    $reply = '';
    foreach (smr_gemini_parts($json) as $p) if (isset($p['text']) && empty($p['thought'])) $reply .= $p['text'];
    $reply = trim($reply);
    if ($reply === '') {
        $finish = $json['candidates'][0]['finishReason'] ?? '';
        if ($finish === 'SAFETY') throw new SMR_AI_Error('این پرسش به دلیل قوانین ایمنی پاسخ داده نشد. لطفاً سؤال دیگری بپرسید.', 422, $finish);
        throw new SMR_AI_Error('دستیار پاسخی تولید نکرد. لطفاً سؤال را کمی متفاوت بپرسید.', 502, $finish ?: 'empty');
    }
    return $reply;
}

/** @param array $images [['mimeType'=>..., 'data'=>bytes]] */
function smr_gemini_room_image($prompt, $images) {
    $parts = [['text' => $prompt]];
    foreach ($images as $img) $parts[] = ['inlineData' => ['mimeType' => $img['mimeType'], 'data' => base64_encode($img['data'])]];
    $json = smr_gemini_call(smr_ai_settings()['image_model'], [
        'contents' => [['role' => 'user', 'parts' => $parts]],
        'generationConfig' => ['responseModalities' => ['TEXT', 'IMAGE'], 'temperature' => 0.4],
    ], 110);
    $out = smr_gemini_parts($json);
    $imagePart = null; $note = '';
    foreach ($out as $p) {
        $inline = $p['inlineData'] ?? $p['inline_data'] ?? null;
        if (!$imagePart && !empty($inline['data'])) $imagePart = $inline;
        if (isset($p['text']) && empty($p['thought'])) $note .= ' ' . $p['text'];
    }
    if (!$imagePart) {
        $finish = $json['candidates'][0]['finishReason'] ?? '';
        if (preg_match('/SAFETY|PROHIBITED|IMAGE_SAFETY/', $finish)) throw new SMR_AI_Error('تصویر به دلیل قوانین ایمنی سرویس ساخته نشد. لطفاً عکس دیگری (بدون افراد) امتحان کنید.', 422, $finish);
        throw new SMR_AI_Error('سرویس هوش مصنوعی تصویری برنگرداند. لطفاً دوباره تلاش کنید یا عکس واضح‌تری بفرستید.', 502, $finish ?: 'no image');
    }
    return [
        'mimeType' => $imagePart['mimeType'] ?? $imagePart['mime_type'] ?? 'image/png',
        'base64' => $imagePart['data'],
        'note' => mb_substr(trim($note), 0, 500),
    ];
}
