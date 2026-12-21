/**
 * Minimal Gemini REST client (no SDK dependency). Runs on the server only —
 * the API key is read from .env and never reaches the browser.
 */
import { config } from '../config.js';

export class AiError extends Error {
  /** @param {string} message user-facing Persian message  @param {number} status HTTP status for our API */
  constructor(message, status = 502, detail = '', retryable = false) {
    super(message);
    this.status = status;
    this.detail = detail;
    this.retryable = retryable; // Google-side overload/timeout: worth trying a backup model
  }
}

export const isAiConfigured = () => Boolean(config.gemini.apiKey);

async function callGemini(model, body, timeoutMs = config.gemini.timeoutMs) {
  if (!isAiConfigured()) {
    throw new AiError('دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً دوباره امتحان کنید یا با فروشگاه تماس بگیرید.', 503, 'GEMINI_API_KEY missing');
  }
  const url = `${config.gemini.apiBase}/models/${encodeURIComponent(model)}:generateContent`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.apiKey },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw new AiError('پاسخ سرویس هوش مصنوعی بیش از حد طول کشید. لطفاً دوباره تلاش کنید.', 504, 'timeout', true);
    throw new AiError('ارتباط با سرویس هوش مصنوعی برقرار نشد. اتصال سرور به اینترنت را بررسی کنید.', 502, err.message);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON error page */ }

  if (!res.ok) {
    const msg = json?.error?.message || text.slice(0, 300);
    const reason = JSON.stringify(json?.error?.details || '');
    console.error(`[gemini] ${model} HTTP ${res.status}: ${msg}`);
    if (res.status === 400 && /API_KEY_INVALID|API key not valid/i.test(msg + reason)) {
      throw new AiError('کلید API دستیار هوشمند نامعتبر است. مدیر سایت باید آن را بررسی کند.', 503, msg);
    }
    if (/location is not supported|FAILED_PRECONDITION/i.test(msg)) {
      throw new AiError('سرویس Gemini از محل سرور در دسترس نیست. سرور باید خارج از مناطق محدودشده میزبانی شود.', 503, msg);
    }
    if (res.status === 429 && /limit: 0\b/.test(msg)) {
      // Free-tier projects get zero quota for some models (e.g. image generation): it never resets by waiting.
      console.error(`[gemini] مدل ${model} روی پلن رایگان سهمیه ندارد. در Google AI Studio حساب پرداخت (Billing) را فعال کنید.`);
      throw new AiError('این قابلیت فعلاً در دسترس نیست. لطفاً بعداً دوباره سر بزنید یا با فروشگاه تماس بگیرید.', 503, msg, true);
    }
    if (res.status === 429) throw new AiError('ظرفیت دستیار هوشمند موقتاً پر شده است. چند دقیقه دیگر دوباره امتحان کنید.', 429, msg, true);
    if (res.status === 404) throw new AiError('مدل هوش مصنوعی تنظیم‌شده پیدا نشد. مدیر سایت باید نام مدل را در فایل .env بررسی کند.', 503, msg);
    if (res.status === 400) throw new AiError('درخواست توسط سرویس هوش مصنوعی پذیرفته نشد. اگر عکس فرستاده‌اید، عکس دیگری امتحان کنید.', 400, msg);
    if (res.status === 503 || res.status === 500) {
      throw new AiError('سرویس هوش مصنوعی در این لحظه شلوغ است. لطفاً چند لحظه دیگر دوباره امتحان کنید.', 503, msg, true);
    }
    throw new AiError('سرویس هوش مصنوعی با خطا مواجه شد. لطفاً دوباره تلاش کنید.', 502, msg);
  }
  if (!json) throw new AiError('پاسخ نامعتبر از سرویس هوش مصنوعی دریافت شد.', 502, 'invalid json');

  if (json.promptFeedback?.blockReason) {
    throw new AiError('این درخواست به دلیل قوانین ایمنی سرویس پردازش نشد. لطفاً عکس یا متن دیگری امتحان کنید.', 422, json.promptFeedback.blockReason);
  }
  return json;
}

const partsOf = json => json?.candidates?.[0]?.content?.parts || [];

/**
 * @param {string} systemPrompt
 * @param {{role:'user'|'model', text:string}[]} messages already validated, starts with user, ends with user
 */
const cooldown = new Map();

export function fastThinking(model) {
  if (/2\.5/.test(model)) return { thinkingBudget: model.includes('pro') ? 128 : 0 };
  return { thinkingLevel: model.includes('lite') ? 'minimal' : 'low' };
}

export async function chat(systemPrompt, messages) {
  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: messages.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
  };
  // When Google reports overload or times out, try the backup models before giving up.
  const models = [...new Set([config.gemini.chatModel, ...config.gemini.chatFallbackModels])];
  // A model whose quota ran out is skipped for 30 minutes so every message doesn't wait for its error.
  const ready = models.filter(m => !(cooldown.get(m) > Date.now()));
  if (ready.length) models.splice(0, models.length, ...ready);
  let json;
  for (let i = 0; i < models.length; i++) {
    try {
      // Less "thinking" makes replies several times faster; retry plain if a model rejects it.
      const fast = { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: fastThinking(models[i]) } };
      try {
        json = await callGemini(models[i], fast, config.gemini.chatTimeoutMs);
      } catch (err) {
        if (!(err instanceof AiError) || err.status !== 400 || !/think/i.test(String(err.detail))) throw err;
        json = await callGemini(models[i], body, config.gemini.chatTimeoutMs);
      }
      break;
    } catch (err) {
      if (err instanceof AiError && (err.status === 429 || /limit: 0\b|quota/i.test(String(err.detail)))) cooldown.set(models[i], Date.now() + 30 * 60e3);
      if (!(err instanceof AiError) || !err.retryable || i === models.length - 1) throw err;
      console.warn(`[gemini] ${models[i]} busy → trying ${models[i + 1]}`);
    }
  }
  const reply = partsOf(json).filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
  if (!reply) {
    const finish = json?.candidates?.[0]?.finishReason;
    if (finish === 'SAFETY') throw new AiError('این پرسش به دلیل قوانین ایمنی پاسخ داده نشد. لطفاً سؤال دیگری بپرسید.', 422, finish);
    throw new AiError('دستیار پاسخی تولید نکرد. لطفاً سؤال را کمی متفاوت بپرسید.', 502, finish || 'empty');
  }
  return reply;
}

/**
 * @param {string} prompt
 * @param {{mimeType:string, data:Buffer}[]} images first = room photo, optional second = product reference
 * @returns {{mimeType:string, base64:string, note:string}}
 */
export async function generateRoomImage(prompt, images) {
  const json = await callGemini(config.gemini.imageModel, {
    contents: [{
      role: 'user',
      parts: [
        { text: prompt },
        ...images.map(img => ({ inlineData: { mimeType: img.mimeType, data: img.data.toString('base64') } })),
      ],
    }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], temperature: 0.4 },
  });
  const parts = partsOf(json);
  const imagePart = parts.find(p => p.inlineData?.data || p.inline_data?.data);
  if (!imagePart) {
    const finish = json?.candidates?.[0]?.finishReason;
    if (/SAFETY|PROHIBITED|IMAGE_SAFETY/.test(finish || '')) {
      throw new AiError('تصویر به دلیل قوانین ایمنی سرویس ساخته نشد. لطفاً عکس دیگری (بدون افراد) امتحان کنید.', 422, finish);
    }
    throw new AiError('سرویس هوش مصنوعی تصویری برنگرداند. لطفاً دوباره تلاش کنید یا عکس واضح‌تری بفرستید.', 502, finish || 'no image');
  }
  const inline = imagePart.inlineData || imagePart.inline_data;
  return {
    mimeType: inline.mimeType || inline.mime_type || 'image/png',
    base64: inline.data,
    note: parts.filter(p => p.text && !p.thought).map(p => p.text).join(' ').trim().slice(0, 500),
  };
}
