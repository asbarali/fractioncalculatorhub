// SVG builders for result graphics, tool explainers, guide infographics and featured images.
// All colours come from the site palette so everything matches the logo.

export const C = {
  teal: '#0F766E',
  tealDark: '#115E59',
  tealMid: '#14B8A6',
  tealLight: '#CCFBF1',
  tealBg: '#F0FDFA',
  amber: '#F59E0B',
  amberDark: '#B45309',
  amberLight: '#FEF3C7',
  ink: '#0F172A',
  mute: '#475569',
  line: '#CBD5E1',
  white: '#FFFFFF',
  red: '#B91C1C',
};

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const svg = (w, h, label, inner, cls = 'viz') =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"><title>${esc(label)}</title>${inner}</svg>`;

const text = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size || 14}" font-weight="${o.weight || 500}" fill="${o.fill || C.ink}" text-anchor="${o.anchor || 'start'}"${o.extra ? ' ' + o.extra : ''}>${esc(s)}</text>`;

/** Break a string into lines of at most `max` characters. */
export function wrapLines(s, max) {
  const words = String(s).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

const wrapText = (x, y, s, max, o = {}) => {
  const lh = o.lh || (o.size || 14) * 1.3;
  return wrapLines(s, max).map((ln, i) => text(x, y + i * lh, ln, o)).join('');
};

// -------------------------------------------------------------- fraction bars

/** rows: [{label, n, d, op?, color?}]  n/d may be improper (BigInt or Number). */
export function fractionBars(rows, title) {
  const W = 640;
  const rowH = 54;
  const H = rows.length * rowH + 20;
  let out = '';
  rows.forEach((r, i) => {
    const n = Number(r.n);
    const d = Number(r.d);
    const y = 14 + i * rowH;
    const color = r.color || (r.result ? C.amber : C.teal);
    const lightC = r.result ? C.amberLight : C.tealLight;
    const wholes = Math.min(4, Math.max(1, Math.ceil(Math.abs(n) / d)));
    const x0 = 120;
    const gap = 10;
    const bw = (W - x0 - 16 - gap * (wholes - 1)) / wholes;
    if (r.op) out += text(14, y + 26, r.op, { size: 26, weight: 700, fill: C.mute });
    out += text(r.op ? 40 : 14, y + 25, r.label, { size: 17, weight: 700, fill: C.ink });
    let remaining = Math.abs(n);
    for (let w = 0; w < wholes; w++) {
      const bx = x0 + w * (bw + gap);
      if (d <= 24) {
        const sw = bw / d;
        for (let k = 0; k < d; k++) {
          const filled = remaining > 0;
          if (filled) remaining -= 1;
          out += `<rect x="${(bx + k * sw).toFixed(2)}" y="${y}" width="${sw.toFixed(2)}" height="36" fill="${filled ? color : lightC}" stroke="#fff" stroke-width="2"/>`;
        }
      } else {
        const part = Math.max(0, Math.min(1, remaining / d));
        remaining -= d;
        out += `<rect x="${bx}" y="${y}" width="${bw}" height="36" fill="${lightC}" stroke="${C.line}"/>`;
        out += `<rect x="${bx}" y="${y}" width="${(bw * part).toFixed(2)}" height="36" fill="${color}"/>`;
      }
      out += `<rect x="${bx}" y="${y}" width="${bw}" height="36" fill="none" stroke="${C.ink}" stroke-width="1.5" rx="3"/>`;
    }
    if (Math.abs(n) / d > 4) out += text(W - 8, y + 56, 'more wholes not drawn', { size: 11, anchor: 'end', fill: C.mute });
  });
  return svg(W, H, title || 'Fraction bar model', out);
}

// -------------------------------------------------------------- pie

function pieSvgParts(n, d, cx, cy, r, color, light) {
  let out = '';
  if (d === 1) {
    out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${n >= 1 ? color : light}" stroke="${C.ink}" stroke-width="1.5"/>`;
    return out;
  }
  for (let i = 0; i < d; i++) {
    const a0 = ((-90 + (i * 360) / d) * Math.PI) / 180;
    const a1 = ((-90 + ((i + 1) * 360) / d) * Math.PI) / 180;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = 360 / d > 180 ? 1 : 0;
    out += `<path d="M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${i < n ? color : light}" stroke="#fff" stroke-width="2"/>`;
  }
  out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.ink}" stroke-width="1.5"/>`;
  return out;
}

/** Pie model of n/d (improper allowed, up to 4 whole pies). Falls back to a 10x10 grid for big denominators. */
export function pieModel(n, d, caption) {
  n = Number(n); d = Number(d);
  if (d > 24) return percentGrid(n / d, caption);
  const pies = Math.min(4, Math.max(1, Math.ceil(n / d)));
  const W = 640, H = 230;
  const r = 78;
  const step = Math.min(190, (W - 40) / pies);
  const startX = W / 2 - ((pies - 1) * step) / 2;
  let out = '';
  let left = n;
  for (let p = 0; p < pies; p++) {
    const filled = Math.min(d, left);
    left -= d;
    out += pieSvgParts(filled, d, startX + p * step, 104, r, C.teal, C.tealLight);
  }
  out += text(W / 2, 216, caption || `${n} of ${d} equal parts shaded`, { anchor: 'middle', size: 14, fill: C.mute });
  return svg(W, H, caption || 'Pie model of the fraction', out);
}

/** 10x10 grid with `frac` (0..1+) of squares shaded. */
export function percentGrid(frac, caption) {
  const W = 640, H = 250;
  const size = 20, gap = 3;
  const total = Math.round(Math.min(frac, 1) * 100);
  const x0 = W / 2 - (10 * (size + gap)) / 2;
  let out = '';
  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const filled = i < total;
    out += `<rect x="${x0 + col * (size + gap)}" y="${6 + (9 - row) * (size + gap)}" width="${size}" height="${size}" rx="3" fill="${filled ? C.teal : C.tealLight}"/>`;
  }
  out += text(W / 2, H - 6, caption || `${(frac * 100).toFixed(frac * 100 % 1 ? 1 : 0)}% of one whole`, { anchor: 'middle', size: 14, fill: C.mute });
  return svg(W, H, caption || 'Hundred grid', out);
}

// -------------------------------------------------------------- number line

export function numberLine(value, label, wholes) {
  const W = 640, H = 120;
  const max = wholes || Math.max(1, Math.ceil(value));
  const x0 = 40, x1 = W - 40;
  const X = (v) => x0 + ((x1 - x0) * v) / max;
  let out = `<line x1="${x0}" y1="62" x2="${x1}" y2="62" stroke="${C.ink}" stroke-width="2"/>`;
  for (let i = 0; i <= max * 10; i++) {
    const big = i % 10 === 0;
    out += `<line x1="${X(i / 10)}" y1="${big ? 52 : 56}" x2="${X(i / 10)}" y2="${big ? 72 : 68}" stroke="${C.ink}" stroke-width="${big ? 2 : 1}"/>`;
    if (big) out += text(X(i / 10), 92, String(i / 10), { anchor: 'middle', size: 13, fill: C.mute });
  }
  const vx = X(Math.min(value, max));
  out += `<line x1="${vx}" y1="22" x2="${vx}" y2="62" stroke="${C.amber}" stroke-width="3"/><circle cx="${vx}" cy="62" r="8" fill="${C.amber}" stroke="${C.ink}" stroke-width="2"/>`;
  out += text(vx, 16, label, { anchor: 'middle', size: 14, weight: 700 });
  return svg(W, H, `Number line showing ${label}`, out);
}

// -------------------------------------------------------------- multiples (LCM)

/** nums: array of Numbers, L: Number lcm. Draws multiples on rows up to L. */
export function multiplesChart(nums, L) {
  const rows = nums.length;
  const W = 640;
  const H = 40 + rows * 46 + 30;
  const x0 = 70, x1 = W - 30;
  const X = (v) => x0 + ((x1 - x0) * v) / L;
  let out = '';
  nums.forEach((a, i) => {
    const y = 40 + i * 46;
    out += text(10, y + 5, String(a), { size: 16, weight: 700 });
    out += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${C.line}" stroke-width="2"/>`;
    for (let m = a; m <= L; m += a) {
      const isL = m === L;
      out += `<circle cx="${X(m)}" cy="${y}" r="${isL ? 9 : 6}" fill="${isL ? C.amber : C.teal}" stroke="${isL ? C.ink : 'none'}" stroke-width="2"/>`;
      if (nums.length * (L / a) <= 40 || isL) out += text(X(m), y - 12, String(m), { size: 11, anchor: 'middle', fill: isL ? C.ink : C.mute, weight: isL ? 700 : 500 });
    }
  });
  out += `<line x1="${X(L)}" y1="22" x2="${X(L)}" y2="${H - 34}" stroke="${C.amber}" stroke-width="2" stroke-dasharray="5 4"/>`;
  out += text(X(L), H - 12, `LCM = ${L}`, { anchor: 'end', size: 15, weight: 700, fill: C.amberDark });
  return svg(W, H, `Multiples of ${nums.join(', ')} meeting first at ${L}`, out);
}

/** Prime-power cards for large LCMs. factors: [[p, maxExp], ...] */
export function primePowerCards(factors, L) {
  const W = 640, H = 170;
  const n = factors.length;
  const cw = Math.min(110, (W - 40) / n - 10);
  const startX = W / 2 - (n * (cw + 10) - 10) / 2;
  let out = '';
  factors.forEach(([p, e], i) => {
    const x = startX + i * (cw + 10);
    out += `<rect x="${x}" y="20" width="${cw}" height="84" rx="10" fill="${C.tealLight}" stroke="${C.teal}" stroke-width="1.5"/>`;
    out += text(x + cw / 2, 62, e > 1 ? `${p}^${e}` : String(p), { anchor: 'middle', size: 24, weight: 800, fill: C.tealDark });
    out += text(x + cw / 2, 90, e > 1 ? `${p ** e}` : '', { anchor: 'middle', size: 13, fill: C.mute });
  });
  out += text(W / 2, 140, `Multiply the highest powers: LCM = ${L.toLocaleString('en-US')}`, { anchor: 'middle', size: 16, weight: 700, fill: C.amberDark });
  return svg(W, H, `Highest prime powers multiply to LCM ${L}`, out);
}

// -------------------------------------------------------------- Venn of prime factors (GCF)

export function factorVenn(a, b, onlyA, onlyB, common, g) {
  const W = 640, H = 270;
  const r = 96;
  const cxA = 238, cxB = 402, cy = 128;
  let out = `<circle cx="${cxA}" cy="${cy}" r="${r}" fill="${C.tealLight}" fill-opacity=".75" stroke="${C.teal}" stroke-width="2"/>`;
  out += `<circle cx="${cxB}" cy="${cy}" r="${r}" fill="${C.amberLight}" fill-opacity=".75" stroke="${C.amber}" stroke-width="2"/>`;
  const chips = (arr, cx, color) =>
    arr.length
      ? arr.map((p, i) => {
          const cols = Math.min(arr.length, 3);
          const rowsN = Math.ceil(arr.length / cols);
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = cx + (col - (cols - 1) / 2) * 34;
          const y = cy + (row - (rowsN - 1) / 2) * 34;
          return `<circle cx="${x}" cy="${y}" r="15" fill="${color}"/>${text(x, y + 5, p, { anchor: 'middle', size: 14, weight: 700, fill: '#fff' })}`;
        }).join('')
      : text(cx, cy + 5, '–', { anchor: 'middle', size: 18, fill: C.mute });
  out += chips(onlyA, cxA - 60, C.teal);
  out += chips(common, (cxA + cxB) / 2, C.ink);
  out += chips(onlyB, cxB + 60, C.amberDark);
  out += text(cxA - 50, 24, String(a), { anchor: 'middle', size: 16, weight: 800 });
  out += text(cxB + 50, 24, String(b), { anchor: 'middle', size: 16, weight: 800 });
  out += text((cxA + cxB) / 2, cy + r + 36, `Shared primes multiply: GCF = ${g}`, { anchor: 'middle', size: 16, weight: 700, fill: C.amberDark });
  return svg(W, H, `Prime factors of ${a} and ${b}; shared factors give GCF ${g}`, out);
}

export function chipsRow(items, title, note) {
  const W = 640, H = 150;
  const n = items.length;
  const cw = Math.min(64, (W - 40) / n - 8);
  const startX = W / 2 - (n * (cw + 8) - 8) / 2;
  let out = '';
  items.forEach((p, i) => {
    out += `<rect x="${startX + i * (cw + 8)}" y="24" width="${cw}" height="52" rx="10" fill="${C.teal}"/>${text(startX + i * (cw + 8) + cw / 2, 58, String(p), { anchor: 'middle', size: 20, weight: 800, fill: '#fff' })}`;
  });
  out += text(W / 2, 118, note, { anchor: 'middle', size: 16, weight: 700, fill: C.amberDark });
  return svg(W, H, title, out);
}

// -------------------------------------------------------------- factor tree

export function primeTree(n, primeListFn) {
  // Build tree: root n -> smallest prime p (leaf) and n/p (recurse)
  const nodes = [];
  const edges = [];
  let id = 0;
  const build = (v, depth, x) => {
    const me = { id: id++, v, depth, x, prime: false };
    nodes.push(me);
    const ps = primeListFn(v);
    if (ps.length === 1) { me.prime = true; return me; }
    const p = ps[0];
    const leaf = { id: id++, v: p, depth: depth + 1, x: x - 1, prime: true };
    nodes.push(leaf);
    edges.push([me, leaf]);
    const rest = build(v / p, depth + 1, x + 1);
    edges.push([me, rest]);
    return me;
  };
  build(n, 0, 0);
  const maxDepth = Math.max(...nodes.map((q) => q.depth));
  const W = 640;
  const H = 60 + (maxDepth + 1) * 62;
  const xs = nodes.map((q) => q.x);
  // spread x positions
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const span = Math.max(1, maxX - minX);
  const X = (q) => (span === 0 ? W / 2 : 120 + ((q.x - minX) / span) * (W - 240)) ;
  const Y = (q) => 34 + q.depth * 62;
  let out = '';
  edges.forEach(([a, b]) => { out += `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="${C.line}" stroke-width="2"/>`; });
  nodes.forEach((q) => {
    out += `<circle cx="${X(q)}" cy="${Y(q)}" r="22" fill="${q.prime ? C.teal : '#fff'}" stroke="${q.prime ? C.tealDark : C.ink}" stroke-width="2"/>`;
    out += text(X(q), Y(q) + 5, String(q.v), { anchor: 'middle', size: String(q.v).length > 5 ? 11 : 15, weight: 800, fill: q.prime ? '#fff' : C.ink });
  });
  return svg(W, H, `Factor tree of ${n}`, out);
}

// -------------------------------------------------------------- triangle

export function triangle(a, b, c, missing) {
  const W = 640, H = 290;
  // scale legs to fit
  const maxLeg = Math.max(a, b);
  const sc = Math.min(330 / maxLeg, 190 / Math.min(a, b) > 0 ? 190 / Math.min(a, b) : 999);
  const wpx = Math.max(90, Math.min(360, b * (200 / Math.max(a, b)) * (a >= b ? 1.6 : 1.6)));
  const bw = Math.max(110, Math.min(380, (b / Math.max(a, b)) * 330));
  const ah = Math.max(80, Math.min(200, (a / Math.max(a, b)) * 190));
  void sc; void wpx;
  const x0 = 130, y0 = 235;
  const p0 = [x0, y0], p1 = [x0 + bw, y0], p2 = [x0, y0 - ah];
  const fmt = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10000) / 10000));
  const col = (m) => (missing === m ? C.amberDark : C.ink);
  let out = `<polygon points="${p0} ${p1} ${p2}" fill="${C.tealLight}" stroke="${C.teal}" stroke-width="3" stroke-linejoin="round"/>`;
  out += `<polyline points="${x0 + 18},${y0} ${x0 + 18},${y0 - 18} ${x0},${y0 - 18}" fill="none" stroke="${C.teal}" stroke-width="2"/>`;
  out += text(x0 - 12, y0 - ah / 2, `a = ${fmt(a)}`, { anchor: 'end', size: 16, weight: 800, fill: col('a') });
  out += text(x0 + bw / 2, y0 + 30, `b = ${fmt(b)}`, { anchor: 'middle', size: 16, weight: 800, fill: col('b') });
  out += text(x0 + bw / 2 + 20, y0 - ah / 2 - 16, `c = ${fmt(c)}`, { anchor: 'start', size: 16, weight: 800, fill: col('c') });
  out += text(x0 + bw + 40, 40, 'a² + b² = c²', { anchor: 'start', size: 18, weight: 800, fill: C.tealDark });
  out += text(x0 + bw + 40, 66, `${fmt(a)}² + ${fmt(b)}² = ${fmt(c)}²`, { anchor: 'start', size: 14, fill: C.mute });
  return svg(W, H, `Right triangle with legs ${fmt(a)} and ${fmt(b)} and hypotenuse ${fmt(c)}`, out);
}

// -------------------------------------------------------------- ratio blocks

export function ratioBlocks(terms, simple, original) {
  const W = 640;
  const palette = [C.teal, C.amber, C.tealMid, C.amberDark];
  const total = simple.reduce((s, v) => s + v, 0);
  let out = '';
  const H = 150;
  // Proportional bar for original
  const barW = 560, x0 = 40;
  let x = x0;
  const origTotal = original.reduce((s, v) => s + v, 0);
  original.forEach((v, i) => {
    const w = (v / origTotal) * barW;
    out += `<rect x="${x}" y="22" width="${w}" height="34" fill="${palette[i % 4]}" stroke="#fff" stroke-width="2"/>`;
    out += text(x + w / 2, 45, String(terms[i] ?? v), { anchor: 'middle', size: 15, weight: 700, fill: '#fff' });
    x += w;
  });
  out += text(x0, 78, 'Original ratio', { size: 12, fill: C.mute });
  x = x0;
  simple.forEach((v, i) => {
    const w = (v / total) * barW;
    if (total <= 24) {
      const unit = w / v;
      for (let k = 0; k < v; k++) out += `<rect x="${x + k * unit}" y="92" width="${unit}" height="34" fill="${palette[i % 4]}" stroke="#fff" stroke-width="2"/>`;
    } else {
      out += `<rect x="${x}" y="92" width="${w}" height="34" fill="${palette[i % 4]}" stroke="#fff" stroke-width="2"/>`;
    }
    out += text(x + w / 2, 117, String(v), { anchor: 'middle', size: 15, weight: 800, fill: '#fff' });
    x += w;
  });
  out += text(x0, 144, `Simplest form  ${simple.join(' : ')}`, { size: 14, weight: 700, fill: C.amberDark });
  return svg(W, 156, `Ratio ${terms.join(' : ')} simplifies to ${simple.join(' : ')}`, out);
}

// -------------------------------------------------------------- equation card (partial fractions, formulas)

export function equationCard(lines, title) {
  const W = 640;
  const H = 40 + lines.length * 38;
  let out = `<rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="14" fill="${C.tealBg}" stroke="${C.teal}" stroke-width="1.5"/>`;
  lines.forEach((ln, i) => {
    out += text(W / 2, 46 + i * 38, ln.t, { anchor: 'middle', size: ln.size || 18, weight: ln.weight || 700, fill: ln.fill || C.ink });
  });
  return svg(W, H, title || lines.map((l) => l.t).join(' '), out);
}

// -------------------------------------------------------------- tool explainer ("what you get")

/** steps: [{label, value}] -> 3-card flow: input -> method -> result. */
export function flowInfographic({ title, input, method, result, note }) {
  const W = 760, H = 250;
  const cw = 210, gap = 40, x0 = (W - (3 * cw + 2 * gap)) / 2;
  const cards = [
    { h: 'YOU ENTER', t: input, c: C.tealLight, s: C.teal },
    { h: 'THE CALCULATOR', t: method, c: '#fff', s: C.line },
    { h: 'YOU GET', t: result, c: C.amberLight, s: C.amber },
  ];
  let out = text(W / 2, 28, title, { anchor: 'middle', size: 17, weight: 800 });
  cards.forEach((cd, i) => {
    const x = x0 + i * (cw + gap);
    out += `<rect x="${x}" y="48" width="${cw}" height="150" rx="14" fill="${cd.c}" stroke="${cd.s}" stroke-width="2"/>`;
    out += text(x + cw / 2, 74, cd.h, { anchor: 'middle', size: 11, weight: 800, fill: C.mute, extra: 'letter-spacing="1.5"' });
    out += wrapText(x + cw / 2, 106, cd.t, 20, { anchor: 'middle', size: 16, weight: 700, lh: 22 });
    if (i < 2) out += `<path d="M${x + cw + 8} 123 h${gap - 16} m-8 -7 l8 7 l-8 7" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  if (note) out += wrapText(W / 2, 226, note, 90, { anchor: 'middle', size: 13, fill: C.mute });
  return svg(W, H, `${title}. ${input} → ${method} → ${result}`, out, 'viz viz-wide');
}

// -------------------------------------------------------------- guide infographics

/** kind: steps | formula | compare | facts */
export function guideInfographic(spec) {
  if (!spec) return '';
  const W = 760;
  if (spec.kind === 'steps') {
    const steps = spec.steps;
    const rowH = 66;
    const H = 70 + steps.length * rowH;
    let out = text(W / 2, 34, spec.title, { anchor: 'middle', size: 19, weight: 800 });
    steps.forEach((s, i) => {
      const y = 62 + i * rowH;
      out += `<rect x="30" y="${y}" width="${W - 60}" height="${rowH - 12}" rx="12" fill="${i % 2 ? '#fff' : C.tealBg}" stroke="${C.teal}" stroke-opacity=".35"/>`;
      out += `<circle cx="64" cy="${y + (rowH - 12) / 2}" r="18" fill="${C.teal}"/>${text(64, y + (rowH - 12) / 2 + 6, String(i + 1), { anchor: 'middle', size: 17, weight: 800, fill: '#fff' })}`;
      out += wrapText(96, y + 24, s, 70, { size: 15, weight: 600, lh: 18 });
    });
    return svg(W, H, spec.title, out, 'viz viz-wide');
  }
  if (spec.kind === 'formula') {
    const parts = spec.parts || [];
    const H = 150 + parts.length * 32;
    let out = text(W / 2, 34, spec.title, { anchor: 'middle', size: 19, weight: 800 });
    out += `<rect x="60" y="54" width="${W - 120}" height="62" rx="14" fill="${C.tealBg}" stroke="${C.teal}" stroke-width="2"/>`;
    out += text(W / 2, 94, spec.formula, { anchor: 'middle', size: 26, weight: 800, fill: C.tealDark });
    parts.forEach((p, i) => {
      const y = 148 + i * 32;
      out += `<circle cx="84" cy="${y - 5}" r="6" fill="${C.amber}"/>${text(100, y, p[0], { size: 15, weight: 800 })}${text(236, y, p[1], { size: 15, fill: C.mute })}`;
    });
    if (spec.example) out = out; // example handled below in H
    return svg(W, H, spec.title, out, 'viz viz-wide');
  }
  if (spec.kind === 'compare') {
    const L = spec.left, R = spec.right;
    const n = Math.max(L.points.length, R.points.length);
    const H = 110 + n * 34;
    let out = text(W / 2, 34, spec.title, { anchor: 'middle', size: 19, weight: 800 });
    const col = (x, d, fill, stroke) => {
      let s = `<rect x="${x}" y="54" width="340" height="${H - 70}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
      s += text(x + 170, 84, d.title, { anchor: 'middle', size: 17, weight: 800, fill: stroke === C.teal ? C.tealDark : C.amberDark });
      d.points.forEach((p, i) => { s += wrapText(x + 20, 116 + i * 34, '• ' + p, 40, { size: 14, weight: 500, lh: 16 }); });
      return s;
    };
    out += col(30, L, C.tealBg, C.teal) + col(390, R, C.amberLight, C.amber);
    return svg(W, H, spec.title, out, 'viz viz-wide');
  }
  if (spec.kind === 'facts') {
    const f = spec.facts;
    const n = f.length;
    const cw = (W - 60 - (n - 1) * 16) / n;
    const H = 190;
    let out = text(W / 2, 34, spec.title, { anchor: 'middle', size: 19, weight: 800 });
    f.forEach((x, i) => {
      const px = 30 + i * (cw + 16);
      out += `<rect x="${px}" y="54" width="${cw}" height="116" rx="14" fill="${i % 2 ? C.amberLight : C.tealBg}" stroke="${i % 2 ? C.amber : C.teal}" stroke-width="2"/>`;
      out += text(px + cw / 2, 100, x[0], { anchor: 'middle', size: 28, weight: 800, fill: i % 2 ? C.amberDark : C.tealDark });
      out += wrapText(px + cw / 2, 128, x[1], Math.floor(cw / 8.5), { anchor: 'middle', size: 13, fill: C.mute, lh: 16 });
    });
    return svg(W, H, spec.title, out, 'viz viz-wide');
  }
  return '';
}

// -------------------------------------------------------------- brand mark + featured images

/** The logo icon: teal tile, white pie with an exploded amber quarter. */
export function logoIcon(size = 64, withBg = true) {
  const bg = withBg ? `<rect width="64" height="64" rx="15" fill="${C.teal}"/>` : '';
  return `${bg}<path d="M30 33 L30 11 A22 22 0 1 0 52 33 Z" fill="#fff"/><path d="M34 29 L34 7 A22 22 0 0 1 56 29 Z" fill="${C.amber}"/>`;
}

export const logoSvg = (size = 64) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Fraction Calculator Hub logo">${logoIcon(size)}</svg>`;

const motifShapes = {
  pie: () => `<path d="M0 0 L0 -150 A150 150 0 1 0 150 0 Z" fill="#fff"/><path d="M26 -26 L26 -176 A150 150 0 0 1 176 -26 Z" fill="${C.amber}"/>`,
  bars: () => [0, 1, 2, 3].map((i) => `<rect x="${-150 + i * 78}" y="-60" width="70" height="120" rx="8" fill="${i < 3 ? '#fff' : C.amber}"/>`).join(''),
  triangle: () => `<polygon points="-140,110 140,110 -140,-110" fill="#fff"/><polyline points="-140,70 -100,70 -100,110" fill="none" stroke="${C.teal}" stroke-width="10"/><circle cx="-140" cy="-110" r="14" fill="${C.amber}"/>`,
  factors: () => `<circle cx="-60" cy="0" r="100" fill="#fff" fill-opacity=".92"/><circle cx="60" cy="0" r="100" fill="${C.amber}" fill-opacity=".85"/>`,
  multiples: () => [0, 1, 2, 3, 4].map((i) => `<circle cx="${-140 + i * 70}" cy="${i === 4 ? 40 : -40}" r="${i === 4 ? 26 : 20}" fill="${i === 4 ? C.amber : '#fff'}"/>`).join(''),
  ratio: () => `<rect x="-150" y="-50" width="180" height="100" rx="10" fill="#fff"/><rect x="38" y="-50" width="112" height="100" rx="10" fill="${C.amber}"/>`,
  decimal: () => Array.from({ length: 25 }, (_, i) => `<rect x="${-110 + (i % 5) * 46}" y="${-110 + Math.floor(i / 5) * 46}" width="38" height="38" rx="6" fill="${i < 8 ? C.amber : '#fff'}"/>`).join(''),
};

export function featuredImageSvg({ title, kicker, motif = 'pie' }) {
  const W = 1200, H = 630;
  const lines = wrapLines(title, 21).slice(0, 4);
  const fs = lines.length > 3 ? 50 : 56;
  let out = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.tealDark}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>`;
  out += `<rect width="${W}" height="${H}" fill="url(#g)"/>`;
  out += `<circle cx="1010" cy="140" r="300" fill="#fff" fill-opacity=".05"/><circle cx="1130" cy="560" r="220" fill="#fff" fill-opacity=".05"/>`;
  out += `<g transform="translate(995 400) scale(.85)">${(motifShapes[motif] || motifShapes.pie)()}</g>`;
  out += `<g transform="translate(70 70)">${logoIcon(64)}</g>`;
  out += `<text x="152" y="116" font-family="Inter, sans-serif" font-size="30" font-weight="700" fill="#fff">Fraction Calculator Hub</text>`;
  if (kicker) out += `<text x="70" y="236" font-family="Inter, sans-serif" font-size="26" font-weight="700" fill="${C.amber}" letter-spacing="3">${esc(kicker.toUpperCase())}</text>`;
  lines.forEach((ln, i) => {
    out += `<text x="70" y="${300 + i * (fs + 10)}" font-family="Inter, sans-serif" font-size="${fs}" font-weight="800" fill="#fff">${esc(ln)}</text>`;
  });
  out += `<text x="70" y="582" font-family="Inter, sans-serif" font-size="26" font-weight="600" fill="#CCFBF1">fractioncalculatorhub.com</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}
