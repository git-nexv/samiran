/**
 * Generates warm-toned SVG placeholder images for products, categories and page banners.
 *
 *   npm run placeholders
 *
 * - Reads data/products.json.
 * - For every product it writes 3 images (slug-1.svg … slug-3.svg) into public/images/products/
 *   only when the file does NOT already exist. So your real photos are never overwritten.
 *   Use --force to regenerate everything.
 * - These are placeholders only: replace them with real photos (jpg/webp) and update the
 *   "images" paths in data/products.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8'));

/* ---------- color helpers ---------- */
function shade(hex, percent) {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = percent < 0 ? 0 : 255;
  const p = Math.abs(percent) / 100;
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
const WOOD = '#5E3F2B';

/* ---------- furniture shapes (drawn on an 800×600 canvas, floor at y≈430) ---------- */
const shapes = {
  sofa(c) {
    return `
    <rect x="190" y="235" width="420" height="125" rx="30" fill="${shade(c, -6)}"/>
    ${[0, 1, 2].map(i => `<rect x="${206 + i * 132}" y="252" width="124" height="92" rx="22" fill="${shade(c, 8)}"/>`).join('')}
    <rect x="168" y="330" width="464" height="72" rx="20" fill="${c}"/>
    ${[0, 1, 2].map(i => `<rect x="${212 + i * 128}" y="334" width="120" height="30" rx="12" fill="${shade(c, 12)}"/>`).join('')}
    <rect x="146" y="285" width="64" height="125" rx="28" fill="${shade(c, -10)}"/>
    <rect x="590" y="285" width="64" height="125" rx="28" fill="${shade(c, -10)}"/>
    <rect x="182" y="408" width="14" height="24" rx="4" fill="${WOOD}"/>
    <rect x="604" y="408" width="14" height="24" rx="4" fill="${WOOD}"/>`;
  },
  lsofa(c) {
    return `
    <rect x="120" y="235" width="560" height="125" rx="30" fill="${shade(c, -6)}"/>
    ${[0, 1, 2, 3].map(i => `<rect x="138 " y="252" width="124" height="92" rx="22" fill="${shade(c, 8)}" transform="translate(${i * 132} 0)"/>`).join('')}
    <rect x="100" y="330" width="600" height="72" rx="20" fill="${c}"/>
    <rect x="100" y="360" width="250" height="62" rx="18" fill="${shade(c, 6)}"/>
    <rect x="660" y="285" width="60" height="125" rx="28" fill="${shade(c, -10)}"/>
    <rect x="116" y="420" width="14" height="14" rx="4" fill="${WOOD}"/>
    <rect x="330" y="420" width="14" height="14" rx="4" fill="${WOOD}"/>
    <rect x="680" y="408" width="14" height="24" rx="4" fill="${WOOD}"/>`;
  },
  bed(c) {
    const dots = [];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) dots.push(`<circle cx="${262 + k * 46 + (r % 2) * 23}" cy="${232 + r * 34}" r="4" fill="${shade(c, -18)}"/>`);
    return `
    <rect x="220" y="195" width="360" height="205" rx="26" fill="${c}"/>
    ${dots.join('')}
    <rect x="196" y="392" width="408" height="30" rx="8" fill="${shade(c, -12)}"/>
    <rect x="204" y="330" width="392" height="66" rx="14" fill="#FBF7F0"/>
    <ellipse cx="320" cy="328" rx="70" ry="22" fill="#FFFDF8"/>
    <ellipse cx="480" cy="328" rx="70" ry="22" fill="#FFFDF8"/>
    <rect x="204" y="356" width="392" height="44" rx="12" fill="${shade(c, -20)}" opacity=".85"/>
    <rect x="206" y="420" width="12" height="14" rx="3" fill="${WOOD}"/>
    <rect x="582" y="420" width="12" height="14" rx="3" fill="${WOOD}"/>`;
  },
  woodbed(c) {
    return `
    <rect x="215" y="255" width="370" height="150" rx="12" fill="${c}"/>
    ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${238 + i * 48}" y="272" width="32" height="70" rx="6" fill="${shade(c, -12)}"/>`).join('')}
    <rect x="204" y="340" width="392" height="56" rx="14" fill="#FBF7F0"/>
    <ellipse cx="320" cy="340" rx="66" ry="18" fill="#FFFDF8"/>
    <ellipse cx="480" cy="340" rx="66" ry="18" fill="#FFFDF8"/>
    <rect x="204" y="362" width="392" height="38" rx="12" fill="#D8CBB6"/>
    <rect x="196" y="398" width="408" height="18" rx="6" fill="${shade(c, -8)}"/>
    <rect x="200" y="414" width="16" height="20" rx="4" fill="${shade(c, -20)}"/>
    <rect x="584" y="414" width="16" height="20" rx="4" fill="${shade(c, -20)}"/>`;
  },
  dining(c) {
    return `
    <path d="M205 322 L222 322 L212 432 L204 432 Z" fill="${shade(c, -15)}"/>
    <path d="M578 322 L595 322 L596 432 L588 432 Z" fill="${shade(c, -15)}"/>
    <path d="M250 322 L262 322 L258 420 L252 420 Z" fill="${shade(c, -25)}"/>
    <path d="M538 322 L550 322 L548 420 L542 420 Z" fill="${shade(c, -25)}"/>
    <rect x="170" y="298" width="460" height="26" rx="8" fill="${c}"/>
    <rect x="170" y="318" width="460" height="6" rx="3" fill="${shade(c, -18)}"/>
    <path d="M385 298 C380 270 388 250 400 240 C412 250 420 270 415 298 Z" fill="#EFE6D6"/>
    <path d="M400 240 C395 215 405 195 420 185" stroke="#7B7A4F" stroke-width="3" fill="none"/>
    <ellipse cx="424" cy="186" rx="12" ry="6" fill="#7B7A4F"/>`;
  },
  coffee(c) {
    return `
    <rect x="345" y="355" width="110" height="72" rx="10" fill="${WOOD}"/>
    <ellipse cx="400" cy="358" rx="175" ry="42" fill="${shade(c, -12)}"/>
    <ellipse cx="400" cy="350" rx="175" ry="42" fill="${c}"/>
    <path d="M300 345 C340 335 360 362 420 350 S500 338 520 352" stroke="${shade(c, -10)}" stroke-width="2" fill="none" opacity=".7"/>
    <rect x="380" y="318" width="40" height="28" rx="6" fill="#B9814F"/>
    <rect x="440" y="330" width="60" height="10" rx="3" fill="#5A3A29"/>`;
  },
  armchair(c) {
    return `
    <rect x="285" y="195" width="230" height="200" rx="70" fill="${shade(c, -6)}"/>
    <rect x="300" y="320" width="200" height="70" rx="20" fill="${c}"/>
    <rect x="255" y="290" width="70" height="120" rx="35" fill="${shade(c, -12)}"/>
    <rect x="475" y="290" width="70" height="120" rx="35" fill="${shade(c, -12)}"/>
    <rect x="300" y="300" width="200" height="40" rx="18" fill="${shade(c, 10)}"/>
    <path d="M285 408 L298 408 L290 434 L282 434 Z" fill="${WOOD}"/>
    <path d="M502 408 L515 408 L518 434 L510 434 Z" fill="${WOOD}"/>`;
  },
  chair(c) {
    return `
    <path d="M320 200 Q400 175 480 200 L470 250 Q400 232 330 250 Z" fill="${WOOD}"/>
    <rect x="334" y="245" width="10" height="90" fill="${WOOD}"/>
    <rect x="456" y="245" width="10" height="90" fill="${WOOD}"/>
    <rect x="310" y="322" width="180" height="34" rx="12" fill="${c}"/>
    <rect x="318" y="350" width="164" height="10" rx="4" fill="${shade(WOOD, 10)}"/>
    <path d="M322 358 L334 358 L326 434 L318 434 Z" fill="${WOOD}"/>
    <path d="M466 358 L478 358 L482 434 L474 434 Z" fill="${WOOD}"/>
    <path d="M350 358 L358 358 L356 420 L350 420 Z" fill="${shade(WOOD, -20)}"/>
    <path d="M442 358 L450 358 L450 420 L444 420 Z" fill="${shade(WOOD, -20)}"/>`;
  },
  console(c) {
    const rattan = (x) => Array.from({ length: 9 }, (_, i) => `<line x1="${x + 10 + i * 9}" y1="312" x2="${x + 10 + i * 9}" y2="392" stroke="#C9A27A" stroke-width="3"/>`).join('');
    return `
    <rect x="230" y="262" width="340" height="146" rx="10" fill="${c}"/>
    <rect x="244" y="274" width="152" height="28" rx="5" fill="${shade(c, 8)}"/>
    <rect x="404" y="274" width="152" height="28" rx="5" fill="${shade(c, 8)}"/>
    <rect x="244" y="308" width="152" height="88" rx="5" fill="#E6D3B3"/>${rattan(244)}
    <rect x="404" y="308" width="152" height="88" rx="5" fill="#E6D3B3"/>${rattan(404)}
    <circle cx="320" cy="288" r="5" fill="#C9A45C"/><circle cx="480" cy="288" r="5" fill="#C9A45C"/>
    <rect x="244" y="406" width="12" height="28" fill="${shade(c, -20)}"/>
    <rect x="544" y="406" width="12" height="28" fill="${shade(c, -20)}"/>
    <path d="M300 262 C296 230 304 214 316 206 C328 214 336 230 332 262 Z" fill="#EFE6D6"/>
    <circle cx="480" cy="240" r="22" fill="#B9814F" opacity=".85"/>`;
  },
  tv(c) {
    return `
    <rect x="270" y="150" width="260" height="150" rx="8" fill="#2E2520"/>
    <rect x="278" y="158" width="244" height="134" rx="4" fill="#3E342D"/>
    <rect x="150" y="320" width="500" height="88" rx="10" fill="${c}"/>
    ${[0, 1, 2].map(i => `<rect x="${164 + i * 160}" y="332" width="150" height="64" rx="6" fill="${shade(c, 8)}"/><rect x="${229 + i * 160}" y="360" width="20" height="5" rx="2" fill="${shade(c, -30)}"/>`).join('')}
    <rect x="166" y="406" width="12" height="28" fill="${shade(c, -25)}"/>
    <rect x="622" y="406" width="12" height="28" fill="${shade(c, -25)}"/>
    <rect x="560" y="290" width="40" height="30" rx="4" fill="#7B7A4F"/>`;
  },
  lamp(c) {
    return `
    <ellipse cx="400" cy="200" rx="160" ry="110" fill="#FFE9C2" opacity=".35"/>
    <line x1="400" y1="232" x2="336" y2="432" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/>
    <line x1="400" y1="232" x2="464" y2="432" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/>
    <line x1="400" y1="232" x2="400" y2="428" stroke="${shade(WOOD, -20)}" stroke-width="7" stroke-linecap="round"/>
    <path d="M345 140 L455 140 L480 238 L320 238 Z" fill="${c}"/>
    <path d="M345 140 L455 140 L460 158 L340 158 Z" fill="${shade(c, 10)}"/>`;
  },
  mirror(c) {
    return `
    <path d="M300 432 L300 180 A100 100 0 0 1 500 180 L500 432 Z" fill="${c}"/>
    <path d="M316 420 L316 182 A84 84 0 0 1 484 182 L484 420 Z" fill="url(#glass)"/>
    <path d="M340 400 L440 170" stroke="#fff" stroke-width="10" opacity=".35"/>
    <path d="M370 410 L460 200" stroke="#fff" stroke-width="5" opacity=".3"/>`;
  },
};

/* which drawing to use for a product (falls back to its category) */
const slugShape = {
  'sofa-mahtab-l-shape': 'lsofa', 'bed-shabnam-wooden': 'woodbed', 'table-nilufar-coffee': 'coffee',
  'chair-bahar-dining': 'chair', 'tv-stand-dena': 'tv', 'mirror-ayeh-arched': 'mirror',
};
const categoryShape = { sofas: 'sofa', beds: 'bed', tables: 'dining', chairs: 'armchair', storage: 'console', decor: 'lamp' };

const BACKGROUNDS = [
  { wall: '#F4ECDF', wall2: '#EADCC6', floor: '#DCC7A8' },
  { wall: '#EFE3D0', wall2: '#E2D0B4', floor: '#CDB291' },
  { wall: '#F1E7DA', wall2: '#E6D6C0', floor: '#D3BC9C' },
];

function scene(inner, bg, { viewBox = '0 0 800 600', extras = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="800" height="600" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg.wall}"/><stop offset="1" stop-color="${bg.wall2}"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg.floor}"/><stop offset="1" stop-color="${shade(bg.floor, -8)}"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7F3EC"/><stop offset="1" stop-color="#CFC6B8"/></linearGradient>
    <radialGradient id="shadow"><stop offset="0" stop-color="#3B2A1E" stop-opacity=".28"/><stop offset="1" stop-color="#3B2A1E" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#wall)"/>
  <rect y="430" width="800" height="170" fill="url(#floor)"/>
  <rect y="428" width="800" height="4" fill="${shade(bg.floor, -12)}" opacity=".5"/>
  ${extras}
  <ellipse cx="400" cy="436" rx="300" ry="22" fill="url(#shadow)"/>
  ${inner}
</svg>
`;
}

const plant = `<g opacity=".9"><rect x="660" y="360" width="56" height="70" rx="8" fill="#B9814F"/>
  <path d="M688 360 C670 320 650 300 630 296 M688 360 C690 310 700 290 712 270 M688 360 C708 330 730 318 752 316" stroke="#6F7048" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="632" cy="296" rx="18" ry="9" fill="#7B7A4F" transform="rotate(-20 632 296)"/>
  <ellipse cx="712" cy="268" rx="9" ry="18" fill="#7B7A4F"/>
  <ellipse cx="752" cy="314" rx="18" ry="9" fill="#7B7A4F" transform="rotate(15 752 314)"/></g>`;
const windowLight = `<path d="M90 60 L230 60 L230 300 L90 300 Z" fill="#FFF8EC" opacity=".55"/><path d="M90 60 L230 60 L330 430 L150 430 Z" fill="#FFF8EC" opacity=".18"/>`;

function write(file, svg) {
  const full = path.join(root, 'public', file);
  if (!force && fs.existsSync(full)) return false;
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, svg);
  return true;
}

let count = 0;
for (const p of data.products) {
  const draw = shapes[slugShape[p.slug] || categoryShape[p.category] || 'sofa'];
  const colors = (p.colors && p.colors.length ? p.colors : [{ hex: '#B9814F' }]).map(c => c.hex);
  const variants = [
    scene(draw(colors[0]), BACKGROUNDS[0], { extras: windowLight }),
    scene(draw(colors[1 % colors.length]), BACKGROUNDS[1], { extras: plant }),
    scene(draw(colors[2 % colors.length]), BACKGROUNDS[2], { viewBox: '150 150 500 375' }),
  ];
  variants.forEach((svg, i) => { if (write(`images/products/${p.slug}-${i + 1}.svg`, svg)) count++; });
}

for (const c of data.categories) {
  const first = data.products.find(p => p.category === c.slug);
  const draw = shapes[(first && slugShape[first.slug]) || categoryShape[c.slug] || 'sofa'];
  const color = first && first.colors && first.colors[0] ? first.colors[0].hex : '#B9814F';
  if (write(`images/categories/${c.slug}.svg`, scene(draw(color), BACKGROUNDS[1], { extras: windowLight }))) count++;
}

/* hero: a full living-room composition */
const heroInner = `
  <g transform="translate(-40 0)">${shapes.sofa('#D9C7A7')}</g>
  <g transform="translate(290 20) scale(.75)">${shapes.lamp('#EFE6D6')}</g>
  <g transform="translate(70 120) scale(.82)">${shapes.coffee('#EDE4D3')}</g>`;
if (write('images/hero.svg', scene(heroInner, BACKGROUNDS[0], {
  extras: `${windowLight}<path d="M440 70 A90 90 0 0 1 620 70 L620 250 L440 250 Z" fill="#E2D0B4" opacity=".8"/><g transform="translate(-600 0)">${plant}</g>`,
}))) count++;

const aboutInner = `<g transform="translate(-90 0)">${shapes.bed('#E8DCC6')}</g><g transform="translate(260 40) scale(.7)">${shapes.lamp('#B9814F')}</g>`;
if (write('images/about.svg', scene(aboutInner, BACKGROUNDS[2], { extras: windowLight }))) count++;

console.log(`✔ ${count} placeholder image(s) written${force ? ' (forced)' : ''}.`);
