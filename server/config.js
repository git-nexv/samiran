/**
 * Central configuration, read once from environment variables (.env).
 * The Gemini key stays on the server only — it is never sent to the browser.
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
  gemini: {
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
    chatModel: process.env.GEMINI_CHAT_MODEL || 'gemini-flash-lite-latest',
    // backup chat models, used only when the main one is overloaded (comma separated)
    chatFallbackModels: (process.env.GEMINI_CHAT_FALLBACK_MODELS ?? 'gemini-3.1-flash-lite,gemini-flash-latest,gemini-3.5-flash-lite')
      .split(',').map(s => s.trim()).filter(Boolean),
    chatTimeoutMs: 20_000,
    imageModel: process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-lite-image',
    apiBase: (process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
    timeoutMs: 90_000,
  },
  upload: {
    maxBytes: int(process.env.MAX_UPLOAD_MB, 8) * 1024 * 1024,
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  aiRateLimit: int(process.env.AI_RATE_LIMIT, 30),
  // AI room images per visitor (IP) per 24 hours — each image costs money once billing is on
  tryOnDailyLimit: int(process.env.TRYON_DAILY_LIMIT, 10),
  formRateLimit: int(process.env.FORM_RATE_LIMIT, 10),
  // "Sign in with Google": the OAuth client ID is public; the session secret signs login cookies
  google: { clientId: (process.env.GOOGLE_CLIENT_ID || '').trim() },
  sessionSecret: (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex'),
};
