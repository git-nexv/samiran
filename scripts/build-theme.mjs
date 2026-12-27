/**
 * Copies the shared front-end (public/), the seed data (data/) and the icon set into the
 * WordPress theme folder (theme/), so the theme always looks exactly like the Node site.
 *   npm run build:theme
 * Run it after changing CSS, JS, images or icons, then commit and press «به‌روزرسانی» in WordPress.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const theme = path.join(root, 'theme');
const assets = path.join(theme, 'assets');

fs.rmSync(assets, { recursive: true, force: true });
for (const dir of ['css', 'js', 'fonts', 'images']) {
  fs.cpSync(path.join(root, 'public', dir), path.join(assets, dir), { recursive: true });
}
fs.copyFileSync(path.join(root, 'public', 'favicon.svg'), path.join(assets, 'favicon.svg'));

// Fonts: absolute /fonts/… → relative to the css folder.
const cssFile = path.join(assets, 'css', 'main.css');
fs.writeFileSync(cssFile, fs.readFileSync(cssFile, 'utf8').replaceAll('url("/fonts/', 'url("../fonts/'));

// The product filter module is shared between server and browser.
fs.mkdirSync(path.join(assets, 'js', 'shared'), { recursive: true });
fs.copyFileSync(path.join(root, 'server', 'lib', 'filter.js'), path.join(assets, 'js', 'shared', 'filter.js'));
const productsJs = path.join(assets, 'js', 'products.js');
fs.writeFileSync(productsJs, fs.readFileSync(productsJs, 'utf8').replace("'/js/shared/filter.js'", "'./shared/filter.js'"));

// Seed data used when the theme is activated for the first time.
fs.mkdirSync(path.join(theme, 'data'), { recursive: true });
for (const f of ['store.json', 'products.json', 'location.json']) fs.copyFileSync(path.join(root, 'data', f), path.join(theme, 'data', f));

// Icons → PHP array.
const { icon } = await import(path.join(root, 'server', 'views', 'icons.js'));
const src = fs.readFileSync(path.join(root, 'server', 'views', 'icons.js'), 'utf8');
const names = [...src.matchAll(/^\s{2}(\w+): '/gm)].map(m => m[1]);
const body = names.map(n => {
  const inner = icon(n).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `    '${n}' => '${inner.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}',`;
}).join('\n');
fs.writeFileSync(path.join(theme, 'inc', 'icons.php'), `<?php
/* این فایل خودکار ساخته می‌شود (scripts/build-theme.mjs) — مستقیم ویرایش نکنید. */
defined('ABSPATH') || exit;

function smr_icon($name, $cls = '') {
  static $paths = [
${body}
  ];
  $p = $paths[$name] ?? $paths['sparkles'];
  return '<svg class="icon ' . $cls . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $p . '</svg>';
}
`);
console.log('theme assets built →', path.relative(root, theme));
