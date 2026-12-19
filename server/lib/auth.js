/**
 * Customer accounts: "Sign in with Google" + a signed session cookie.
 * - The browser gets a Google ID token (Google Identity Services) and sends it to POST /api/auth/google.
 * - The server checks it with Google (audience = our client ID, verified e-mail, not expired),
 *   then stores the user in RECORDS_DIR/users and sets an HttpOnly cookie signed with SESSION_SECRET.
 * Nothing secret is sent to the browser: the client ID is public by design.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';

const COOKIE = 'smr_sid';
const MAX_AGE = 30 * 24 * 60 * 60; // 30 days
const usersDir = () => path.join(config.recordsDir, 'users');
const safeId = s => String(s).replace(/[^A-Za-z0-9_-]/g, '');

const sign = v => crypto.createHmac('sha256', config.sessionSecret).update(v).digest('base64url');

export function readCookie(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${config.isProduction ? '; Secure' : ''}`;
}

export function setSession(res, sub) {
  const payload = `${safeId(sub)}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  res.append('Set-Cookie', cookieHeader(`${payload}.${sign(payload)}`, MAX_AGE));
}
export function clearSession(res) { res.append('Set-Cookie', cookieHeader('', 0)); }

/** Returns the signed-in user's id (Google "sub") or null. */
export function sessionSub(req) {
  const raw = readCookie(req, COOKIE);
  const m = /^([A-Za-z0-9_-]+)\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(raw);
  if (!m) return null;
  const payload = `${m[1]}.${m[2]}`;
  const a = Buffer.from(sign(payload)), b = Buffer.from(m[3]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(m[2]) < Date.now() / 1000) return null;
  return m[1];
}

export async function getUser(sub) {
  if (!sub) return null;
  try { return JSON.parse(await fs.readFile(path.join(usersDir(), `${safeId(sub)}.json`), 'utf8')); } catch { return null; }
}
export async function saveUser(user) {
  await fs.mkdir(usersDir(), { recursive: true });
  await fs.writeFile(path.join(usersDir(), `${safeId(user.sub)}.json`), JSON.stringify(user, null, 2));
}

export class AuthError extends Error { constructor(msg, status = 401) { super(msg); this.status = status; } }

/** Checks a Google ID token with Google and returns its claims. */
export async function verifyGoogleToken(credential) {
  if (!config.google.clientId) throw new AuthError('ورود با گوگل هنوز راه‌اندازی نشده است.', 503);
  if (typeof credential !== 'string' || credential.length > 4096 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(credential)) throw new AuthError('اطلاعات ورود نامعتبر است.', 400);
  let r;
  try {
    r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { signal: AbortSignal.timeout(15000) });
  } catch {
    throw new AuthError('ارتباط سرور با گوگل برقرار نشد. لطفاً دوباره تلاش کنید.', 502);
  }
  if (!r.ok) throw new AuthError('ورود با گوگل تأیید نشد. دوباره امتحان کنید.', 401);
  const c = await r.json();
  const okIss = c.iss === 'accounts.google.com' || c.iss === 'https://accounts.google.com';
  if (!okIss || c.aud !== config.google.clientId || String(c.email_verified) !== 'true' || Number(c.exp) < Date.now() / 1000 || !c.sub) {
    throw new AuthError('ورود با گوگل تأیید نشد. دوباره امتحان کنید.', 401);
  }
  return { sub: String(c.sub), email: String(c.email || ''), name: String(c.name || ''), picture: /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(c.picture || '') ? c.picture : '' };
}
