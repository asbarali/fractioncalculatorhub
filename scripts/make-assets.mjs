// Generates logo, favicons, OG images and guide featured images. Run: node scripts/make-assets.mjs
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { logoIcon, featuredImageSvg, C } from '../src/lib/visuals.js';
import { TOOLS } from '../src/data/tools.js';

const pub = path.resolve('public');
const w = (p, data) => { fs.mkdirSync(path.dirname(path.join(pub, p)), { recursive: true }); fs.writeFileSync(path.join(pub, p), data); };
const png = (svg, size) => sharp(Buffer.from(svg)).resize(size.w, size.h || size.w).png({ compressionLevel: 9 }).toBuffer();

// ---- icon svgs
const iconSvg = (bg = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${logoIcon(64, bg)}</svg>`;
w('favicon.svg', iconSvg(true));
w('logo-icon.svg', iconSvg(true));
// monochrome pinned tab
w('safari-pinned-tab.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M30 33 L30 11 A22 22 0 1 0 52 33 Z"/><path d="M34 29 L34 7 A22 22 0 0 1 56 29 Z"/></svg>`);

// ---- wordmark logo
const wordmark = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="128" viewBox="0 0 640 128"><g transform="translate(8 16) scale(1.5)">${logoIcon(64)}</g><text x="124" y="62" font-family="Inter, system-ui, sans-serif" font-size="40" font-weight="800" fill="${C.ink}">Fraction Calculator</text><text x="124" y="104" font-family="Inter, system-ui, sans-serif" font-size="40" font-weight="800" fill="${C.teal}">Hub</text></svg>`;
w('logo.svg', wordmark);
w('logo.png', await sharp(Buffer.from(wordmark)).resize(1280).png().toBuffer());

// ---- png favicons
const sizes = { 'favicon-16x16.png': 16, 'favicon-32x32.png': 32, 'favicon-48x48.png': 48, 'apple-touch-icon.png': 180, 'android-chrome-192x192.png': 192, 'android-chrome-512x512.png': 512, 'mstile-150x150.png': 150, 'icon-96x96.png': 96, 'icon-144x144.png': 144 };
const bufs = {};
for (const [f, s] of Object.entries(sizes)) {
  let svgStr = iconSvg(true);
  if (f === 'apple-touch-icon.png') svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${C.teal}"/>${logoIcon(64, false)}</svg>`; // iOS rounds corners itself
  bufs[f] = await png(svgStr, { w: s });
  w(f, bufs[f]);
}
// maskable: teal full-bleed, icon scaled to the safe zone
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${C.teal}"/><g transform="translate(9.6 9.6) scale(.7)">${logoIcon(64, false)}</g></svg>`;
w('maskable-icon-512x512.png', await png(mask, { w: 512 }));

// ---- ICO (16, 32, 48 PNG-embedded)
function ico(entries) {
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(entries.length, 4);
  let offset = 6 + 16 * entries.length;
  const dirs = [], data = [];
  for (const { size, buf } of entries) {
    const d = Buffer.alloc(16);
    d.writeUInt8(size >= 256 ? 0 : size, 0); d.writeUInt8(size >= 256 ? 0 : size, 1);
    d.writeUInt8(0, 2); d.writeUInt8(0, 3); d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6);
    d.writeUInt32LE(buf.length, 8); d.writeUInt32LE(offset, 12);
    offset += buf.length; dirs.push(d); data.push(buf);
  }
  return Buffer.concat([head, ...dirs, ...data]);
}
w('favicon.ico', ico([{ size: 16, buf: bufs['favicon-16x16.png'] }, { size: 32, buf: bufs['favicon-32x32.png'] }, { size: 48, buf: bufs['favicon-48x48.png'] }]));

// ---- manifests
w('site.webmanifest', JSON.stringify({
  name: 'Fraction Calculator Hub', short_name: 'FractionCalcHub', description: 'Free fraction and math calculators with step-by-step answers.',
  start_url: '/', scope: '/', display: 'standalone', background_color: '#FFFFFF', theme_color: '#0F766E',
  icons: [
    { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    { src: '/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
  ],
}, null, 2));
w('browserconfig.xml', `<?xml version="1.0" encoding="utf-8"?>\n<browserconfig><msapplication><tile><square150x150logo src="/mstile-150x150.png"/><TileColor>#0F766E</TileColor></tile></msapplication></browserconfig>\n`);

// ---- OG images
const og = async (p, opts) => w(p, await sharp(Buffer.from(featuredImageSvg(opts))).resize(1200, 630).png({ compressionLevel: 9 }).toBuffer());
await og('og/default.png', { title: 'Free Fraction Calculators with Step-by-Step Answers', kicker: 'Fraction Calculator Hub', motif: 'pie' });
for (const t of TOOLS) await og(`og/tools/${t.slug || 'home'}.png`, { title: t.h1, kicker: 'Free calculator', motif: t.motif });

// ---- guide featured images
const dir = path.resolve('src/content/guides');
let n = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
  const fm = fs.readFileSync(path.join(dir, f), 'utf8').split('---')[1];
  const get = (k) => { const m = new RegExp(`^${k}: (.*)$`, 'm').exec(fm); return m ? JSON.parse(m[1]) : undefined; };
  const id = f.replace(/\.md$/, '');
  await og(`images/guides/${id}.png`, { title: get('h1') || get('title'), kicker: get('kicker'), motif: get('motif') });
  n++;
}
console.log('assets ok; guide images:', n);
