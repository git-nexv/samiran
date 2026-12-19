/** Small UI helpers shared by page scripts. */
import { escapeHtml } from './catalog.js';

/**
 * Show a short notification.
 * @param {string} message plain text
 * @param {{type?: 'info'|'error', link?: {href: string, text: string}, timeout?: number}} [opts]
 */
export function toast(message, opts = {}) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast${opts.type === 'error' ? ' toast--error' : ''}`;
  el.innerHTML = `<span>${escapeHtml(message)}</span>${opts.link ? ` <a href="${escapeHtml(opts.link.href)}">${escapeHtml(opts.link.text)}</a>` : ''}`;
  region.append(el);
  while (region.children.length > 3) region.firstElementChild.remove();
  const close = () => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 320);
  };
  setTimeout(close, opts.timeout || 3600);
}

/** POST JSON and return {ok, status, data}; never throws for HTTP or network errors. */
export async function postJson(url, body) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'اتصال به اینترنت برقرار نیست. لطفاً دوباره تلاش کنید.' } };
  }
}

/** Show server-side field errors next to inputs ({fieldName: message}). */
export function showFieldErrors(form, errors = {}) {
  let first = null;
  form.querySelectorAll('[name]').forEach(input => {
    const field = input.closest('.field');
    const errEl = field?.querySelector('.field__error');
    if (!errEl) return;
    const msg = errors[input.name] || '';
    errEl.textContent = msg;
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (!errEl.id) errEl.id = `${input.id || input.name}-err`;
      input.setAttribute('aria-describedby', errEl.id);
      first ||= input;
    } else {
      input.removeAttribute('aria-invalid');
    }
  });
  first?.focus();
  return Boolean(first);
}

export const toLatinDigits = s => String(s || '')
  .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

export function normalizePhone(s) {
  let p = toLatinDigits(s).replace(/[\s\-()]/g, '');
  if (p.startsWith('+98')) p = '0' + p.slice(3);
  else if (p.startsWith('0098')) p = '0' + p.slice(4);
  else if (/^9\d{9}$/.test(p)) p = '0' + p;
  return p;
}
export const isIranMobile = s => /^09\d{9}$/.test(normalizePhone(s));
