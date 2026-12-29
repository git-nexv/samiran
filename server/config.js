/**
 * Central configuration, read once from environment variables (.env).
 * The OpenAI key stays on the server only — it is never sent to the browser.
 */
import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const int = (v, fallback) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  root,
  port: int(process.env.PORT, 3000),
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  isProduction: process.env.NODE_ENV === 'production',
  dataDir: path.join(root, 'data'),
  // where contact messages and demo orders are saved (gitignored)
  recordsDir: process.env.RECORDS_DIR ? path.resolve(process.env.RECORDS_DIR) : path.join(root, 'data'),
  publicDir: path.join(root, 'public'),
  openai: {
    apiKey: (process.env.OPENAI_API_KEY || '').trim(),
    chatModel: process.env.OPENAI_CHAT_MODEL || 'gpt-4.1-mini',
    // backup chat models, used only when the main one is busy or unavailable (comma separated)
    chatFallbackModels: (process.env.OPENAI_CHAT_FALLBACK_MODELS ?? 'gpt-4o-mini')
      .split(',').map(s => s.trim()).filter(Boolean),
    chatTimeoutMs: 25_000,
    imageModel: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2',
    // low | medium | high — higher costs more per image
    imageQuality: process.env.OPENAI_IMAGE_QUALITY || 'medium',
    apiBase: (process.env.OPENAI_API_BASE || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    timeoutMs: 120_000,
  },
  upload: {
    maxBytes: int(process.env.MAX_UPLOAD_MB, 8) * 1024 * 1024,
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  aiRateLimit: int(process.env.AI_RATE_LIMIT, 30),
  // AI room images per visitor (IP) per 24 hours — each image costs money once billing is on
  tryOnDailyLimit: Math.min(5, int(process.env.TRYON_DAILY_LIMIT, 5)),
  formRateLimit: int(process.env.FORM_RATE_LIMIT, 10),
  // "Sign in with Google": the OAuth client ID is public; the session secret signs login cookies
  google: { clientId: (process.env.GOOGLE_CLIENT_ID || '').trim() },
  sessionSecret: (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex'),
};
