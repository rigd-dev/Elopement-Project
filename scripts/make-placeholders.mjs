/**
 * Generates moody pine-forest PLACEHOLDER images (dusk, candlelight, gold) so the site
 * is fully designed and testable before the real photos arrive.
 *
 *   node scripts/make-placeholders.mjs            -> only creates files that do not exist yet
 *   node scripts/make-placeholders.mjs --force    -> regenerates everything
 *
 * Real photos: drop a JPG with the SAME file name into src/assets/images/ and it replaces the placeholder.
 */
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'src/assets/images');
const publicDir = join(root, 'public');
mkdirSync(outDir, { recursive: true });
const force = process.argv.includes('--force');

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES = {
  dusk:   { top: '#0b1812', mid: '#1b3a2d', low: '#4a5a3c', glow: '#d8b46a', far: '#2b4a3b', mid2: '#1a3327', near: '#0c1a13' },
  night:  { top: '#070f0b', mid: '#10231a', low: '#1d3b2f', glow: '#e3bf74', far: '#1a3327', mid2: '#112419', near: '#07100b' },
  golden: { top: '#14291f', mid: '#3a5238', low: '#a98547', glow: '#f0cf8a', far: '#52664a', mid2: '#2c4533', near: '#12241a' },
  moss:   { top: '#102219', mid: '#24483a', low: '#5c6f48', glow: '#d8b46a', far: '#3a5a49', mid2: '#1e3a2d', near: '#0e1d15' },
};

function pine(x, base, h, w) {
  const tiers = 6;
  let d = `M${x},${base - h} `;
  const left = [], right = [];
  for (let i = 1; i <= tiers; i++) {
    const y = base - h + (h * i) / tiers;
    const half = (w / 2) * (i / tiers);
    right.push(`L${x + half},${y} L${x + half * 0.55},${y - h * 0.03}`);
    left.unshift(`L${x - half * 0.55},${y - h * 0.03} L${x - half},${y}`);
  }
  d += right.join(' ') + ` L${x + w * 0.06},${base} L${x - w * 0.06},${base} ` + left.join(' ') + ' Z';
  return d;
}

function forestLayer(r, W, H, horizon, count, hMin, hMax, color, opacity = 1, blur = 0, id = 'l', keepClear = null) {
  let paths = '';
  for (let i = 0; i < count; i++) {
    let x = r() * (W + 200) - 100;
    // keep the centre of the frame clear so the motif (arch, table, couple...) stays visible
    if (keepClear && x > W * keepClear[0] && x < W * keepClear[1]) x = x < W * 0.5 ? W * keepClear[0] - r() * W * 0.12 : W * keepClear[1] + r() * W * 0.12;
    const h = hMin + r() * (hMax - hMin);
    paths += `<path d="${pine(x, horizon + h * 0.15, h, h * (0.28 + r() * 0.1))}"/>`;
  }
  return `<g fill="${color}" opacity="${opacity}" ${blur ? `filter="url(#b${id})"` : ''}>${paths}<rect x="0" y="${horizon}" width="${W}" height="${H - horizon}"/></g>` +
    (blur ? `<defs><filter id="b${id}"><feGaussianBlur stdDeviation="${blur}"/></filter></defs>` : '');
}

function motif(kind, r, W, H, horizon, o = {}) {
  const rnd = r();
  const cx = W * (o.cx ?? 0.4 + rnd * 0.2);
  const base = o.base ? H * o.base : horizon + H * 0.12;
  const sc = o.scale ?? 1;
  const glowCircle = (x, y, rad, o = 0.9) =>
    `<circle cx="${x}" cy="${y}" r="${rad}" fill="url(#gold)" opacity="${o}"/>`;
  let s = '';
  if (kind === 'arch') {
    const aw = W * 0.26 * sc, ah = H * 0.52 * sc, top = base - ah;
    s += glowCircle(cx, base - ah * 0.5, ah * 0.9, 0.5);
    s += `<path d="M${cx - aw / 2},${base} V${top + aw / 2} A${aw / 2},${aw / 2} 0 0 1 ${cx + aw / 2},${top + aw / 2} V${base}" fill="none" stroke="#e8dcc0" stroke-opacity=".75" stroke-width="${W * 0.004}"/>`;
    for (let i = 0; i < 70; i++) {
      const t = r();
      const ang = Math.PI * t;
      const x = cx + Math.cos(Math.PI - ang) * (aw / 2) * (r() < 0.5 ? 1 : 1.04);
      const y = top + aw / 2 - Math.sin(ang) * (aw / 2);
      const col = ['#f4efe6', '#e7c4bb', '#d8b46a', '#9bb08a'][Math.floor(r() * 4)];
      s += `<circle cx="${x + (r() - 0.5) * 20}" cy="${y + (r() - 0.5) * 20}" r="${W * (0.004 + r() * 0.007)}" fill="${col}" opacity="${0.6 + r() * 0.4}"/>`;
    }
    s += `<path d="M${cx - aw * 0.1},${base} v-${ah * 0.2} a${aw * 0.045},${aw * 0.045} 0 0 1 ${aw * 0.09},0 v${ah * 0.2}z" fill="#05100a" opacity=".85"/>`;
  } else if (kind === 'couple') {
    s += glowCircle(cx, base - H * 0.2, H * 0.55, 0.65);
    const fig = (x, h, dress) =>
      `<circle cx="${x}" cy="${base - h}" r="${h * 0.085}" fill="#05100a"/><path d="M${x - h * 0.1},${base - h * 0.88} Q${x},${base - h * 0.95} ${x + h * 0.1},${base - h * 0.88} L${x + h * (dress ? 0.28 : 0.13)},${base} L${x - h * (dress ? 0.28 : 0.13)},${base} Z" fill="#05100a"/>`;
    const m = Math.min(W, H);
    s += fig(cx - m * 0.05, m * 0.26, true) + fig(cx + m * 0.05, m * 0.29, false);
  } else if (kind === 'table') {
    const ty = base - H * 0.06;
    s += glowCircle(cx, ty - H * 0.1, H * 0.6, 0.45);
    s += `<rect x="${cx - W * 0.28}" y="${ty}" width="${W * 0.56}" height="${H * 0.025}" fill="#e8dcc0" opacity=".55"/>`;
    s += `<rect x="${cx - W * 0.25}" y="${ty + H * 0.025}" width="${W * 0.5}" height="${H * 0.1}" fill="#05100a" opacity=".8"/>`;
    for (let i = 0; i < 7; i++) {
      const x = cx - W * 0.24 + (i * W * 0.48) / 6 + (r() - 0.5) * 8;
      const ch = H * (0.03 + r() * 0.05);
      s += `<rect x="${x - 3}" y="${ty - ch}" width="6" height="${ch}" fill="#f4efe6" opacity=".85"/>`;
      s += glowCircle(x, ty - ch - 6, H * 0.05, 1);
      s += `<ellipse cx="${x}" cy="${ty - ch - 8}" rx="3" ry="7" fill="#fff3cf"/>`;
    }
    for (let i = 0; i < 9; i++) {
      s += `<circle cx="${cx - W * 0.26 + r() * W * 0.52}" cy="${ty - H * 0.01}" r="${W * (0.005 + r() * 0.006)}" fill="${['#e7c4bb', '#f4efe6', '#9bb08a'][i % 3]}" opacity=".8"/>`;
    }
  } else if (kind === 'cabin') {
    const bw = W * 0.3, bh = H * 0.2, bx = cx - bw / 2, by = base - bh;
    s += glowCircle(cx, by + bh * 0.6, H * 0.5, 0.5);
    s += `<path d="M${bx - bw * 0.08},${by} L${cx},${by - bh * 0.7} L${bx + bw * 1.08},${by} Z" fill="#05100a"/>`;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#0a1a12"/>`;
    for (let i = 0; i < 2; i++) {
      const wx = bx + bw * (0.14 + i * 0.5);
      s += `<rect x="${wx}" y="${by + bh * 0.22}" width="${bw * 0.26}" height="${bh * 0.45}" fill="#f0cf8a" opacity=".92"/>`;
    }
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      s += `<circle cx="${bx - bw * 0.1 + t * bw * 1.2}" cy="${by - bh * 0.02 + Math.sin(t * Math.PI * 3) * 6}" r="3.2" fill="#fff3cf"/>`;
    }
  } else if (kind === 'lights') {
    s += glowCircle(cx, base - H * 0.25, H * 0.7, 0.3);
    for (let k = 0; k < 3; k++) {
      const y0 = base - H * (0.55 - k * 0.08);
      const x0 = -20, x1 = W + 20;
      let d = `M${x0},${y0} Q${W / 2},${y0 + H * 0.2} ${x1},${y0 - 10}`;
      s += `<path d="${d}" fill="none" stroke="#05100a" stroke-width="2" opacity=".7"/>`;
      for (let i = 0; i <= 22; i++) {
        const t = i / 22;
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (W / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + H * 0.2) + t * t * (y0 - 10);
        s += glowCircle(x, y + 8, H * 0.028, 0.95) + `<circle cx="${x}" cy="${y + 8}" r="3.5" fill="#fff3cf"/>`;
      }
    }
    s += `<path d="M${cx - W * 0.12},${base} h${W * 0.24} v-${H * 0.04} h-${W * 0.24}z" fill="#05100a" opacity=".6"/>`;
  } else if (kind === 'portrait') {
    s += glowCircle(cx, H * 0.45, H * 0.6, 0.35);
    s += `<circle cx="${W / 2}" cy="${H * 0.42}" r="${W * 0.13}" fill="#0a1a12" opacity=".9"/>`;
    s += `<path d="M${W * 0.2},${H} Q${W / 2},${H * 0.52} ${W * 0.8},${H} Z" fill="#0a1a12" opacity=".9"/>`;
  }
  return s;
}

function fireflies(r, W, H, n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = H * (0.25 + r() * 0.65), rad = 2 + r() * 4;
    s += `<circle cx="${x}" cy="${y}" r="${rad * 4}" fill="url(#gold)" opacity=".5"/><circle cx="${x}" cy="${y}" r="${rad * 0.6}" fill="#fff3cf"/>`;
  }
  return s;
}

function svg({ w: W, h: H, pal, seed, kind, glowX = 0.5, glowY = 0.62, label, opts }) {
  const r = rng(seed);
  const p = PALETTES[pal];
  const horizon = H * (kind === 'portrait' ? 0.72 : 0.62);
  const parts = [
    `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.top}"/><stop offset=".55" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.low}"/></linearGradient>
      <radialGradient id="gold"><stop offset="0" stop-color="${p.glow}" stop-opacity="1"/><stop offset=".35" stop-color="${p.glow}" stop-opacity=".35"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
      <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>
    </defs>`,
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>`,
    `<circle cx="${W * glowX}" cy="${H * glowY}" r="${Math.max(W, H) * 0.55}" fill="url(#gold)" opacity=".55"/>`,
    forestLayer(r, W, H, horizon * 0.86, Math.round(W / 55), H * 0.18, H * 0.34, p.far, 0.85, 3, 'a'),
    forestLayer(r, W, H, horizon * 0.95, Math.round(W / 70), H * 0.24, H * 0.46, p.mid2, 0.95, 1.2, 'b', [0.3, 0.7]),
    motif(kind, r, W, H, horizon, opts),
    fireflies(r, W, H, Math.round(W / 120)),
    forestLayer(r, W, H, H * 0.98, Math.round(W / 130), H * 0.34, H * 0.7, p.near, 1, 0, 'c', [0.22, 0.78]),
    `<rect width="${W}" height="${H}" fill="url(#vig)"/>`,
    `<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".13"/>`,
  ];
  if (label) {
    parts.push(
      `<rect x="${W * 0.12}" y="${H * 0.9}" width="${W * 0.76}" height="${H * 0.06}" rx="4" fill="#14291f" opacity=".85"/>`,
      `<text x="${W / 2}" y="${H * 0.9 + H * 0.04}" text-anchor="middle" font-family="sans-serif" font-size="${W * 0.034}" letter-spacing="3" fill="#D8B46A">${label}</text>`,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

/** name, w, h, palette, seed, motif, glowX, glowY */
const IMAGES = [
  ['hero', 2000, 1250, 'dusk', 11, 'arch', 0.8, 0.58, undefined, { cx: 0.84, scale: 0.8 }],
  ['manifesto-bg', 2000, 1250, 'night', 12, 'none', 0.3, 0.5],
  ['exp-elopement', 1200, 1500, 'golden', 21, 'arch', 0.5, 0.62],
  ['exp-propuesta', 1200, 1500, 'night', 22, 'lights', 0.5, 0.55],
  ['exp-aniversario', 1200, 1500, 'dusk', 23, 'couple', 0.5, 0.6],
  ['exp-cena', 1200, 1500, 'night', 24, 'table', 0.5, 0.65],
  ['lugar', 2000, 1250, 'moss', 31, 'cabin', 0.55, 0.5, undefined, { cx: 0.5, base: 0.56 }],
  ['contacto', 2000, 1250, 'night', 32, 'lights', 0.5, 0.6],
  ['brenda-portrait', 1000, 1250, 'moss', 41, 'portrait', 0.5, 0.5, 'FOTO DE BRENDA · REEMPLAZAR'],
  ['gallery-01', 1200, 1600, 'golden', 51, 'couple', 0.5, 0.6],
  ['gallery-02', 1600, 1100, 'night', 52, 'table', 0.5, 0.62],
  ['gallery-03', 1200, 1200, 'dusk', 53, 'arch', 0.45, 0.6],
  ['gallery-04', 1200, 1700, 'night', 54, 'lights', 0.5, 0.58],
  ['gallery-05', 1600, 1100, 'moss', 55, 'cabin', 0.5, 0.62],
  ['gallery-06', 1200, 1400, 'golden', 56, 'couple', 0.55, 0.6],
  ['gallery-07', 1200, 1200, 'night', 57, 'none', 0.5, 0.55],
  ['gallery-08', 1200, 1600, 'dusk', 58, 'arch', 0.55, 0.62],
  ['gallery-09', 1600, 1100, 'golden', 59, 'none', 0.4, 0.55],
  ['gallery-10', 1200, 1500, 'night', 60, 'table', 0.5, 0.64],
];

let made = 0;
for (const [name, w, h, pal, seed, kind, glowX, glowY, label, opts] of IMAGES) {
  const file = join(outDir, `${name}.jpg`);
  if (existsSync(file) && !force) continue;
  const markup = svg({ w, h, pal, seed, kind, glowX, glowY, label, opts });
  await sharp(Buffer.from(markup)).jpeg({ quality: 82, mozjpeg: true }).toFile(file);
  made++;
}

// Open Graph image (1200x630) — replace with a real photo + logo later.
const ogFile = join(publicDir, 'og-image.jpg');
if (!existsSync(ogFile) || force) {
  const markup = svg({ w: 1200, h: 630, pal: 'dusk', seed: 77, kind: 'arch', glowX: 0.5, glowY: 0.6 });
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><text x="600" y="300" text-anchor="middle" font-family="Georgia,serif" font-size="92" fill="#F4EFE6">Plata <tspan font-style="italic" fill="#D8B46A">Silvestre</tspan></text><text x="600" y="368" text-anchor="middle" font-family="sans-serif" font-size="26" letter-spacing="8" fill="#F4EFE6" opacity=".85">BODAS ÍNTIMAS EN EL BOSQUE</text></svg>`;
  await sharp(Buffer.from(markup)).composite([{ input: Buffer.from(text) }]).jpeg({ quality: 84, mozjpeg: true }).toFile(ogFile);
  made++;
}
console.log(`placeholders generated: ${made}`);
