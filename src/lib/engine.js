// Calculation engine. Every tool returns { ok, error?, answer, summary, steps[], visual }.
// Runs at build time (default worked example in the HTML) and in the browser (live calculator).
import {
  bgcd, blcm, gcd, primeFactors, primeList, divisors, decimalExpansion, fmtInt, Frac,
  parseDecimalToFrac, polyTrim, polyDeg, polyMul, polyPow, polyDiv, solveLinear,
} from './math.js';
import * as V from './visuals.js';

// ------------------------------------------------------------------ html helpers
export const fr = (n, d) =>
  `<span class="frac"><span class="n">${fmtInt(n)}</span><span class="d">${fmtInt(d)}</span></span>`;
export const frHtml = (f) => (f.d === 1n ? `<span class="int">${fmtInt(f.n)}</span>` : (f.n < 0n ? '−' : '') + fr(f.n < 0n ? -f.n : f.n, f.d));
const txt = (f) => (f.d === 1n ? fmtInt(f.n) : `${fmtInt(f.n)}/${fmtInt(f.d)}`);
const mixedParts = (f) => {
  const neg = f.n < 0n;
  const n = neg ? -f.n : f.n;
  return { neg, whole: n / f.d, rem: n % f.d, d: f.d };
};
export const mixedHtml = (f) => {
  const m = mixedParts(f);
  if (m.whole === 0n || m.rem === 0n) return frHtml(f);
  return `${m.neg ? '−' : ''}<span class="int">${fmtInt(m.whole)}</span> ${fr(m.rem, m.d)}`;
};
const mixedTxt = (f) => {
  const m = mixedParts(f);
  if (m.whole === 0n || m.rem === 0n) return txt(f);
  return `${m.neg ? '-' : ''}${m.whole} ${m.rem}/${m.d}`;
};
const bad = (error) => ({ ok: false, error });

// ------------------------------------------------------------------ parsing
/** Parses "3/4", "-2", "1 1/2", "0.75", "1 1/2" into Frac. */
export function parseFrac(raw) {
  const s = String(raw ?? '').trim().replace(/−/g, '-').replace(/\s+/g, ' ');
  if (!s) throw new Error('Please fill in every box.');
  let m;
  if ((m = /^([+-]?)(\d+) (\d+)\/(\d+)$/.exec(s))) {
    if (BigInt(m[4]) === 0n) throw new Error('A denominator cannot be zero.');
    const f = new Frac(BigInt(m[2]) * BigInt(m[4]) + BigInt(m[3]), BigInt(m[4]));
    return m[1] === '-' ? f.neg() : f;
  }
  if ((m = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s))) {
    if (BigInt(m[2]) === 0n) throw new Error('A denominator cannot be zero.');
    return new Frac(BigInt(m[1]), BigInt(m[2]));
  }
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return parseDecimalToFrac(s);
  throw new Error(`"${raw}" is not a valid fraction. Try 3/4, 1 1/2 or 0.75.`);
}

function parseInts(raw, { min = 1, max = 2, limit = 1e12 } = {}) {
  const parts = String(raw ?? '').split(/[\s,;]+/).filter(Boolean);
  if (parts.length < min) throw new Error(`Enter at least ${min} whole number${min > 1 ? 's' : ''}, separated by commas.`);
  if (parts.length > max) throw new Error(`Enter no more than ${max} numbers.`);
  return parts.map((p) => {
    if (!/^\d+$/.test(p)) throw new Error(`"${p}" is not a positive whole number.`);
    const v = Number(p);
    if (v < 1) throw new Error('Use whole numbers greater than zero.');
    if (v > limit) throw new Error(`Please keep numbers below ${fmtInt(limit)}.`);
    return v;
  });
}

// ------------------------------------------------------------------ tool: fraction calculator
export function fractionCalc({ a, b, op }) {
  let x, y;
  try { x = parseFrac(a); y = parseFrac(b); } catch (e) { return bad(e.message); }
  const sym = { add: '+', sub: '−', mul: '×', div: '÷' }[op];
  if (!sym) return bad('Choose an operation.');
  if (op === 'div' && y.isZero()) return bad('You cannot divide by zero.');
  const steps = [];
  let res;
  const raw = (f) => f.d; void raw;
  if (op === 'add' || op === 'sub') {
    const L = blcm(x.d, y.d);
    const xn = x.n * (L / x.d), yn = y.n * (L / y.d);
    const sn = op === 'add' ? xn + yn : xn - yn;
    res = op === 'add' ? x.add(y) : x.sub(y);
    steps.push(`Write the problem: ${frHtml(x)} ${sym} ${frHtml(y)}.`);
    if (x.d === y.d) steps.push(`The denominators already match (${fmtInt(x.d)}), so ${op === 'add' ? 'add' : 'subtract'} the numerators.`);
    else steps.push(`Find a common denominator. The LCM of ${fmtInt(x.d)} and ${fmtInt(y.d)} is <strong>${fmtInt(L)}</strong>.`);
    if (x.d !== y.d) steps.push(`Rewrite each fraction over ${fmtInt(L)}: ${frHtml(x)} = ${fr(xn < 0n ? -xn : xn, L)}${xn < 0n ? ' (negative)' : ''} and ${frHtml(y)} = ${fr(yn < 0n ? -yn : yn, L)}${yn < 0n ? ' (negative)' : ''}.`);
    steps.push(`${op === 'add' ? 'Add' : 'Subtract'} the numerators: ${fmtInt(xn)} ${sym} ${fmtInt(yn)} = ${fmtInt(sn)}, so the ${op === 'add' ? 'sum' : 'difference'} is ${fr(sn < 0n ? -sn : sn, L)}${sn < 0n ? ' (negative)' : ''} before simplifying.`);
    const g = bgcd(sn, L);
    steps.push(g > 1n ? `Simplify by dividing top and bottom by the GCF, ${fmtInt(g)}: ${fr(sn < 0n ? -sn / g : sn / g, L / g)}.` : 'The fraction is already in simplest form.');
  } else if (op === 'mul') {
    res = x.mul(y);
    steps.push(`Write the problem: ${frHtml(x)} ${sym} ${frHtml(y)}.`);
    steps.push(`Multiply the numerators: ${fmtInt(x.n)} × ${fmtInt(y.n)} = ${fmtInt(x.n * y.n)}.`);
    steps.push(`Multiply the denominators: ${fmtInt(x.d)} × ${fmtInt(y.d)} = ${fmtInt(x.d * y.d)}.`);
    steps.push(`Simplify ${fr(x.n * y.n < 0n ? -(x.n * y.n) : x.n * y.n, x.d * y.d)} by the GCF to get ${frHtml(res)}.`);
  } else {
    res = x.div(y);
    steps.push(`Write the problem: ${frHtml(x)} ${sym} ${frHtml(y)}.`);
    steps.push(`Dividing by a fraction means multiplying by its reciprocal. The reciprocal of ${frHtml(y)} is ${frHtml(new Frac(y.d, y.n))}.`);
    steps.push(`Multiply: ${frHtml(x)} × ${frHtml(new Frac(y.d, y.n))} = ${frHtml(res)} after simplifying.`);
  }
  const dec = res.toNumber();
  const decText = Number.isFinite(dec) ? String(Math.round(dec * 1e8) / 1e8) : '';
  const mixed = res.d !== 1n && (res.n < 0n ? -res.n : res.n) > res.d ? mixedHtml(res) : null;
  const answer = `${frHtml(x)} ${sym} ${frHtml(y)} = <strong>${frHtml(res)}</strong>${mixed ? ` = <strong>${mixed}</strong>` : ''}`;
  const rows = [
    { label: txt(x), n: x.n < 0n ? -x.n : x.n, d: x.d },
    { label: txt(y), n: y.n < 0n ? -y.n : y.n, d: y.d, op: sym },
    { label: txt(res), n: res.n < 0n ? -res.n : res.n, d: res.d, op: '=', result: true },
  ];
  const small = rows.every((r) => Number(r.d) <= 48 && Number(r.n) <= 4 * Number(r.d)) && x.n >= 0n && y.n >= 0n;
  return {
    ok: true,
    answer,
    summary: `${txt(x)} ${sym.replace('−', '-')} ${txt(y)} = ${txt(res)}${mixed ? ` (${mixedTxt(res)})` : ''}${decText ? `, decimal ${decText}` : ''}`,
    steps,
    extra: [`Decimal: <strong>${decText}</strong>`, ...(mixed ? [`Mixed number: <strong>${mixed}</strong>`] : [])],
    visual: small ? V.fractionBars(rows, `Bar model of ${txt(x)} ${sym} ${txt(y)} = ${txt(res)}`) : V.numberLine(Math.abs(dec), txt(res)),
  };
}

// ------------------------------------------------------------------ tool: simplify
export function simplifyTool({ a }) {
  let f0, n, d;
  try {
    const s = String(a).trim();
    const m = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
    if (m) { n = BigInt(m[1]); d = BigInt(m[2]); if (d === 0n) return bad('A denominator cannot be zero.'); }
    else { f0 = parseFrac(s); n = f0.n; d = f0.d; }
  } catch (e) { return bad(e.message); }
  if (d < 0n) { n = -n; d = -d; }
  const g = bgcd(n, d);
  const rn = g === 0n ? n : n / g, rd = d / (g === 0n ? 1n : g);
  const an = n < 0n ? -n : n;
  const steps = [
    `Start with ${fr(an, d)}${n < 0n ? ' (negative)' : ''}.`,
    `Find the greatest common factor of ${fmtInt(an)} and ${fmtInt(d)}. It is <strong>${fmtInt(g)}</strong>.`,
    g === 1n ? 'The GCF is 1, so the fraction is already in simplest form.'
      : `Divide the numerator and denominator by ${fmtInt(g)}: ${fmtInt(an)} ÷ ${fmtInt(g)} = ${fmtInt(an / g)} and ${fmtInt(d)} ÷ ${fmtInt(g)} = ${fmtInt(rd)}.`,
    `Result: ${n < 0n ? '−' : ''}${fr(an / g, rd)}.`,
  ];
  const res = new Frac(rn, rd);
  const small = Number(rd) <= 24 && Number(d) <= 48 && an <= d * 4n && n >= 0n;
  return {
    ok: true,
    answer: `${fr(an, d)}${n < 0n ? '' : ''} simplifies to <strong>${frHtml(res)}</strong>`.replace(/^/, n < 0n ? '−' : ''),
    summary: `${n}/${d} simplified is ${txt(res)} (GCF ${g}).`,
    steps,
    extra: [`GCF used: <strong>${fmtInt(g)}</strong>`, `Decimal: <strong>${Math.round(res.toNumber() * 1e8) / 1e8}</strong>`],
    visual: small
      ? V.fractionBars([{ label: `${an}/${d}`, n: an, d }, { label: txt(new Frac(an, d)), n: an / g, d: d / g, op: '=', result: true }].map((r, i) => (i ? { ...r, label: `${an / g}/${rd}` } : r)), `${an}/${d} drawn as ${an / g}/${rd}`)
      : V.numberLine(Math.abs(res.toNumber()), txt(res)),
  };
}

// ------------------------------------------------------------------ tool: mixed numbers
export function mixedTool({ a, b, op, mode }) {
  if (mode === 'convert') {
    let f;
    try { f = parseFrac(a); } catch (e) { return bad(e.message); }
    const m = mixedParts(f);
    const improper = m.whole > 0n && m.rem > 0n;
    const steps = improper || m.whole > 0n
      ? [
        `Divide the numerator by the denominator: ${fmtInt(f.n < 0n ? -f.n : f.n)} ÷ ${fmtInt(f.d)} = ${fmtInt(m.whole)} remainder ${fmtInt(m.rem)}.`,
        `The quotient ${fmtInt(m.whole)} is the whole number.`,
        `The remainder ${fmtInt(m.rem)} becomes the new numerator over the same denominator ${fmtInt(f.d)}.`,
        `Result: ${mixedHtml(f)}.`,
      ]
      : ['The fraction is proper (the top is smaller than the bottom), so it has no whole-number part.', `Result: ${frHtml(f)}.`];
    return {
      ok: true,
      answer: `${frHtml(f)} as a mixed number is <strong>${mixedHtml(f)}</strong>`,
      summary: `${txt(f)} = ${mixedTxt(f)}`,
      steps,
      extra: [`Decimal: <strong>${Math.round(f.toNumber() * 1e8) / 1e8}</strong>`],
      visual: Number(f.d) <= 24 ? V.pieModel(Number(f.n < 0n ? -f.n : f.n), Number(f.d), `${txt(f)} = ${mixedTxt(f)}`) : V.numberLine(Math.abs(f.toNumber()), mixedTxt(f)),
    };
  }
  const r = fractionCalc({ a, b, op });
  if (!r.ok) return r;
  const x = parseFrac(a), y = parseFrac(b);
  const res = op === 'add' ? x.add(y) : op === 'sub' ? x.sub(y) : op === 'mul' ? x.mul(y) : x.div(y);
  const pre = [`Convert each mixed number to an improper fraction: ${mixedHtml(x)} = ${frHtml(x)} and ${mixedHtml(y)} = ${frHtml(y)}.`];
  const steps = [...pre, ...r.steps.slice(1), `Convert back to a mixed number: ${mixedHtml(res)}.`];
  return { ...r, steps, answer: r.answer.replace(/ = <strong>[^]*$/, '') + ` = <strong>${mixedHtml(res)}</strong>`, summary: `${r.summary.split(' =')[0]} = ${mixedTxt(res)}` };
}

// ------------------------------------------------------------------ tool: decimal -> fraction
export function decToFracTool({ a }) {
  const s = String(a ?? '').trim();
  let f;
  try {
    if (/\(/.test(s)) throw new Error('Type a plain decimal such as 0.375 or 2.5.');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) throw new Error(`"${s}" is not a decimal number.`);
    f = parseDecimalToFrac(s);
  } catch (e) { return bad(e.message); }
  const places = (s.split('.')[1] || '').length;
  if (places > 15) return bad('Please use 15 decimal places or fewer.');
  const digits = (s.replace(/^[+-]/, '').replace('.', '') || '0').replace(/^0+(?=\d)/, '');
  const den = 10n ** BigInt(places);
  const g = bgcd(BigInt(digits), den);
  const m = mixedParts(f);
  const steps = [
    `Count the decimal places in ${s}: there ${places === 1 ? 'is 1' : `are ${places}`}.`,
    `Write the digits over 1 followed by ${places} zero${places === 1 ? '' : 's'}: ${fr(BigInt(digits), den)}.`,
    g > 1n ? `Simplify by dividing both numbers by their GCF, ${fmtInt(g)}: ${frHtml(f.n < 0n ? f.neg() : f)}.` : 'The fraction cannot be simplified further.',
  ];
  if (m.whole > 0n && m.rem > 0n) steps.push(`As a mixed number this is ${mixedHtml(f)}.`);
  return {
    ok: true,
    answer: `${s} = <strong>${frHtml(f)}</strong>${m.whole > 0n && m.rem > 0n ? ` = <strong>${mixedHtml(f)}</strong>` : ''}`,
    summary: `${s} = ${txt(f)}${m.whole > 0n && m.rem > 0n ? ` (${mixedTxt(f)})` : ''}`,
    steps,
    extra: [`Percent: <strong>${Math.round(f.toNumber() * 1e6) / 1e4}%</strong>`],
    visual: f.d <= 100n && f.n >= 0n ? V.pieModel(Number(f.n), Number(f.d), `${s} = ${txt(f)}`) : V.numberLine(Math.abs(f.toNumber()), txt(f)),
  };
}

// ------------------------------------------------------------------ tool: fraction -> decimal
export function fracToDecTool({ a, digits = 12 }) {
  let f;
  try { f = parseFrac(a); } catch (e) { return bad(e.message); }
  const ex = decimalExpansion(f.n, f.d, 60);
  const sign = ex.neg ? '-' : '';
  let dec;
  if (ex.rep) dec = `${sign}${ex.int}.${ex.nonrep}<span class="bar">${ex.rep}</span>`;
  else dec = `${sign}${ex.int}${ex.nonrep ? '.' + ex.nonrep : ''}`;
  const plain = ex.rep ? `${sign}${ex.int}.${ex.nonrep}(${ex.rep})` : `${sign}${ex.int}${ex.nonrep ? '.' + ex.nonrep : ''}`;
  const an = f.n < 0n ? -f.n : f.n;
  const steps = [
    `Divide the numerator by the denominator: ${fmtInt(an)} ÷ ${fmtInt(f.d)}.`,
    `${fmtInt(f.d)} goes into ${fmtInt(an)} ${ex.int} time${ex.int === '1' ? '' : 's'}${ex.int === '0' ? ', so the whole part is 0' : ''}.`,
    ex.remainders.length ? `Keep dividing the remainders (multiplied by 10 each time) until the remainder is 0 or repeats.` : 'The division ends with no remainder.',
    ex.rep ? `A remainder repeated, so the digits <strong>${ex.rep}</strong> repeat forever. We write this as ${dec}.` : `The division ends, so this is a terminating decimal: <strong>${dec}</strong>.`,
  ];
  if (ex.truncated) steps.push('The expansion is very long, so it is shown to 60 digits.');
  const percent = Math.round(f.toNumber() * 1e8) / 1e6;
  return {
    ok: true,
    answer: `${frHtml(f)} = <strong>${dec}</strong>${ex.rep ? ' <span class="muted">(repeating)</span>' : ''}`,
    summary: `${txt(f)} = ${plain}${ex.rep ? ' (repeating decimal)' : ' (terminating decimal)'}`,
    steps,
    extra: [`Type: <strong>${ex.rep ? 'repeating' : 'terminating'}</strong>`, `As a percent: <strong>${percent}%</strong>`],
    visual: V.numberLine(Math.abs(f.toNumber()), plain.length > 14 ? plain.slice(0, 14) + '…' : plain),
  };
}

// ------------------------------------------------------------------ tool: LCM
export function lcmTool({ a }) {
  let nums;
  try { nums = parseInts(a, { min: 2, max: 6, limit: 1e9 }); } catch (e) { return bad(e.message); }
  let L = 1n;
  for (const n of nums) L = blcm(L, BigInt(n));
  const Ln = Number(L);
  if (Ln > Number.MAX_SAFE_INTEGER) return bad('The answer is too large. Try smaller numbers.');
  const facs = nums.map((n) => primeFactors(n));
  const all = new Map();
  facs.forEach((fs) => fs.forEach(([p, e]) => all.set(p, Math.max(all.get(p) || 0, e))));
  const best = [...all.entries()].sort((x, y) => x[0] - y[0]);
  const fmtF = (fs) => fs.length ? fs.map(([p, e]) => (e > 1 ? `${p}<sup>${e}</sup>` : `${p}`)).join(' × ') : '1';
  const steps = [
    ...nums.map((n, i) => `Prime factorisation of ${n}: ${n} = ${fmtF(facs[i])}.`),
    `Take the highest power of each prime: ${best.map(([p, e]) => (e > 1 ? `${p}<sup>${e}</sup>` : p)).join(', ')}.`,
    `Multiply them: ${best.map(([p, e]) => p ** e).join(' × ')} = <strong>${fmtInt(L)}</strong>.`,
  ];
  if (nums.length === 2) {
    const g = gcd(nums[0], nums[1]);
    steps.push(`Check with the formula LCM = (a × b) ÷ GCF = ${fmtInt(nums[0] * nums[1])} ÷ ${g} = ${fmtInt(L)}.`);
  }
  const visual = Ln / Math.min(...nums) <= 18 ? V.multiplesChart(nums, Ln) : V.primePowerCards(best, Ln);
  return {
    ok: true,
    answer: `LCM(${nums.join(', ')}) = <strong>${fmtInt(L)}</strong>`,
    summary: `The LCM of ${nums.join(', ')} is ${Ln}.`,
    steps,
    extra: nums.length === 2 ? [`GCF: <strong>${gcd(nums[0], nums[1])}</strong>`] : [],
    visual,
  };
}

// ------------------------------------------------------------------ tool: GCF
export function gcfTool({ a }) {
  let nums;
  try { nums = parseInts(a, { min: 2, max: 6, limit: 1e12 }); } catch (e) { return bad(e.message); }
  let g = nums[0];
  for (const n of nums) g = gcd(g, n);
  const facs = nums.map((n) => primeFactors(n));
  const common = [];
  const first = facs[0];
  first.forEach(([p, e]) => {
    const m = Math.min(...facs.map((fs) => (fs.find((q) => q[0] === p) || [0, 0])[1]));
    if (m > 0) common.push([p, m]);
  });
  const fmtF = (fs) => fs.length ? fs.map(([p, e]) => (e > 1 ? `${p}<sup>${e}</sup>` : `${p}`)).join(' × ') : '1';
  const steps = [
    ...nums.map((n, i) => `Prime factorisation of ${fmtInt(n)}: ${fmtF(facs[i])}.`),
    common.length ? `Common prime factors, each at its lowest power: ${common.map(([p, e]) => (e > 1 ? `${p}<sup>${e}</sup>` : p)).join(', ')}.` : 'The numbers share no prime factors.',
    `Multiply the shared factors: <strong>${fmtInt(g)}</strong>.`,
  ];
  if (nums.length === 2) {
    const L = blcm(BigInt(nums[0]), BigInt(nums[1]));
    steps.push(`Euclid check: GCF × LCM = ${fmtInt(g)} × ${fmtInt(L)} = ${fmtInt(BigInt(g) * L)} = ${fmtInt(nums[0])} × ${fmtInt(nums[1])}.`);
  }
  let visual;
  if (nums.length === 2 && nums.every((n) => n <= 1e6)) {
    const pl = (n) => primeList(n).map(String);
    const A = [...pl(nums[0])], B = [...pl(nums[1])];
    const cm = [];
    for (const p of [...A]) { const i = B.indexOf(p); if (i >= 0) { cm.push(p); B.splice(i, 1); A.splice(A.indexOf(p), 1); } }
    visual = V.factorVenn(nums[0], nums[1], A, B, cm, g);
  } else visual = V.chipsRow(common.length ? common.flatMap(([p, e]) => Array(e).fill(p)) : [1], 'Shared prime factors', `GCF = ${fmtInt(g)}`);
  return {
    ok: true,
    answer: `GCF(${nums.map(fmtInt).join(', ')}) = <strong>${fmtInt(g)}</strong>`,
    summary: `The GCF (also called GCD or HCF) of ${nums.join(', ')} is ${g}.`,
    steps,
    extra: nums.length === 2 ? [`LCM: <strong>${fmtInt(blcm(BigInt(nums[0]), BigInt(nums[1])))}</strong>`, `Coprime: <strong>${g === 1 ? 'yes' : 'no'}</strong>`] : [],
    visual,
  };
}

// ------------------------------------------------------------------ tool: prime factorisation
export function primeFactorTool({ a }) {
  let n;
  try { [n] = parseInts(a, { min: 1, max: 1, limit: 9e12 }); } catch (e) { return bad(e.message); }
  if (n < 2) return bad('Enter a whole number of 2 or more.');
  const fs = primeFactors(n);
  const list = primeList(n);
  const isP = fs.length === 1 && fs[0][1] === 1;
  const expo = fs.map(([p, e]) => (e > 1 ? `${p}<sup>${e}</sup>` : `${p}`)).join(' × ');
  const steps = [];
  let cur = n;
  fs.forEach(([p, e]) => { for (let i = 0; i < e; i++) { steps.push(`${fmtInt(cur)} ÷ ${p} = ${fmtInt(cur / p)}`); cur /= p; } });
  const divs = divisors(n);
  const sh = isP ? [`${n} is a prime number: its only factors are 1 and ${n}.`] : [
    `Divide ${fmtInt(n)} by the smallest prime that fits, and repeat on the quotient:`,
    ...steps.map((s) => `<span class="mono">${s}</span>`),
    `The primes used are ${list.join(' × ')} = ${fmtInt(n)}.`,
    `In exponent form: <strong>${expo}</strong>.`,
  ];
  return {
    ok: true,
    answer: isP ? `${fmtInt(n)} is <strong>prime</strong>` : `${fmtInt(n)} = <strong>${expo}</strong>`,
    summary: isP ? `${n} is a prime number.` : `${n} = ${fs.map(([p, e]) => (e > 1 ? `${p}^${e}` : p)).join(' x ')}`,
    steps: sh,
    extra: [`Number of factors: <strong>${divs.length}</strong>`, `Factors: <strong>${divs.length <= 40 ? divs.join(', ') : divs.slice(0, 40).join(', ') + '…'}</strong>`],
    visual: isP ? V.chipsRow([n], 'Prime number', `${n} has no smaller factors`) : (n <= 1e7 ? V.primeTree(n, primeList) : V.chipsRow(list, 'Prime factors', fs.map(([p, e]) => (e > 1 ? `${p}^${e}` : p)).join(' × '))),
  };
}

// ------------------------------------------------------------------ tool: ratio simplifier
export function ratioTool({ a }) {
  let nums;
  try { nums = parseInts(a, { min: 2, max: 5, limit: 1e12 }); } catch (e) { return bad(e.message); }
  let g = nums[0];
  nums.forEach((n) => { g = gcd(g, n); });
  const s = nums.map((n) => n / g);
  const steps = [
    `Write the ratio: ${nums.join(' : ')}.`,
    `Find the greatest common factor of all the terms: <strong>${fmtInt(g)}</strong>.`,
    g === 1 ? 'The GCF is 1, so the ratio is already in simplest form.' : `Divide each term by ${fmtInt(g)}: ${nums.map((n, i) => `${fmtInt(n)} ÷ ${fmtInt(g)} = ${fmtInt(s[i])}`).join(', ')}.`,
    `Simplest form: <strong>${s.join(' : ')}</strong>.`,
  ];
  const total = s.reduce((x, y) => x + y, 0);
  const extra = [`As fractions of the whole: <strong>${s.map((v) => `${v}/${total}`).join(', ')}</strong>`];
  if (nums.length === 2) extra.push(`First ÷ second = <strong>${Math.round((nums[0] / nums[1]) * 1e6) / 1e6}</strong>`);
  return {
    ok: true,
    answer: `${nums.join(' : ')} = <strong>${s.join(' : ')}</strong>`,
    summary: `The ratio ${nums.join(':')} simplifies to ${s.join(':')}.`,
    steps,
    extra,
    visual: V.ratioBlocks(nums, s, nums),
  };
}

// ------------------------------------------------------------------ tool: hypotenuse
const num = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6));
function surd(n) {
  if (!Number.isInteger(n) || n <= 0) return null;
  let out = 1, rest = n;
  for (const [p, e] of primeFactors(n)) { out *= p ** Math.floor(e / 2); rest /= p ** (2 * Math.floor(e / 2)); }
  if (rest === 1) return String(out);
  return out === 1 ? `√${rest}` : `${out}√${rest}`;
}
export function hypotenuseTool({ a, b, find = 'c' }) {
  const A = Number(String(a).trim()), B = Number(String(b).trim());
  if (![A, B].every((v) => Number.isFinite(v) && v > 0)) return bad('Enter two positive numbers.');
  let aa, bb, cc, steps;
  if (find === 'c') {
    aa = A; bb = B; cc = Math.sqrt(A * A + B * B);
    steps = [
      'Use the Pythagorean theorem for a right triangle: a² + b² = c².',
      `Square both legs: ${num(A)}² = ${num(A * A)} and ${num(B)}² = ${num(B * B)}.`,
      `Add them: ${num(A * A)} + ${num(B * B)} = ${num(A * A + B * B)}.`,
      `Take the square root: c = √${num(A * A + B * B)} = <strong>${num(cc)}</strong>${surd(A * A + B * B) && !Number.isInteger(cc) ? ` (exact form ${surd(Math.round(A * A + B * B))})` : ''}.`,
    ];
  } else {
    // A = hypotenuse, B = known leg -> missing leg
    if (A <= B) return bad('The hypotenuse must be longer than the other side.');
    cc = A; bb = B; aa = Math.sqrt(A * A - B * B);
    steps = [
      'Rearrange a² + b² = c² to find a leg: a² = c² − b².',
      `Square the hypotenuse and the known leg: ${num(A)}² = ${num(A * A)} and ${num(B)}² = ${num(B * B)}.`,
      `Subtract: ${num(A * A)} − ${num(B * B)} = ${num(A * A - B * B)}.`,
      `Take the square root: a = √${num(A * A - B * B)} = <strong>${num(aa)}</strong>.`,
    ];
  }
  const ans = find === 'c' ? cc : aa;
  const triple = Number.isInteger(aa) && Number.isInteger(bb) && Number.isInteger(cc);
  return {
    ok: true,
    answer: find === 'c' ? `Hypotenuse c = <strong>${num(cc)}</strong>` : `Missing leg a = <strong>${num(aa)}</strong>`,
    summary: find === 'c' ? `A right triangle with legs ${num(A)} and ${num(B)} has hypotenuse ${num(cc)}.` : `With hypotenuse ${num(A)} and leg ${num(B)}, the other leg is ${num(aa)}.`,
    steps,
    extra: [`Pythagorean triple: <strong>${triple ? 'yes' : 'no'}</strong>`, `Area: <strong>${num((aa * bb) / 2)}</strong>`, `Perimeter: <strong>${num(aa + bb + cc)}</strong>`],
    visual: V.triangle(aa, bb, cc, find === 'c' ? 'c' : 'a'),
    _ans: ans,
  };
}

// ------------------------------------------------------------------ tool: compare fractions
export function compareTool({ a, b }) {
  let x, y;
  try { x = parseFrac(a); y = parseFrac(b); } catch (e) { return bad(e.message); }
  const L = blcm(x.d, y.d);
  const xn = x.n * (L / x.d), yn = y.n * (L / y.d);
  const rel = xn === yn ? '=' : xn > yn ? '>' : '<';
  const word = rel === '=' ? 'equal to' : rel === '>' ? 'greater than' : 'less than';
  const steps = [
    `Compare ${frHtml(x)} and ${frHtml(y)}.`,
    x.d === y.d ? 'The denominators match, so just compare the numerators.' : `Use a common denominator. LCM(${fmtInt(x.d)}, ${fmtInt(y.d)}) = ${fmtInt(L)}.`,
    `${frHtml(x)} = ${fr(xn < 0n ? -xn : xn, L)} and ${frHtml(y)} = ${fr(yn < 0n ? -yn : yn, L)}${xn < 0n || yn < 0n ? ' (watch the signs)' : ''}.`,
    `${fmtInt(xn)} is ${xn === yn ? 'equal to' : xn > yn ? 'greater than' : 'less than'} ${fmtInt(yn)}, so ${frHtml(x)} is <strong>${word}</strong> ${frHtml(y)}.`,
  ];
  const ok = x.n >= 0n && y.n >= 0n && Number(L) <= 48;
  return {
    ok: true,
    answer: `${frHtml(x)} <strong>${rel}</strong> ${frHtml(y)}`,
    summary: `${txt(x)} is ${word} ${txt(y)}.`,
    steps,
    extra: [`Decimals: <strong>${Math.round(x.toNumber() * 1e6) / 1e6}</strong> and <strong>${Math.round(y.toNumber() * 1e6) / 1e6}</strong>`],
    visual: ok
      ? V.fractionBars([{ label: txt(x), n: x.n, d: x.d }, { label: txt(y), n: y.n, d: y.d, op: rel, result: false, color: V.C.amber }], `${txt(x)} ${rel} ${txt(y)}`)
      : V.numberLine(Math.max(Math.abs(x.toNumber()), Math.abs(y.toNumber())), `${txt(x)} ${rel} ${txt(y)}`),
  };
}

// ------------------------------------------------------------------ tool: least common denominator
export function lcdTool({ a }) {
  const parts = String(a ?? '').split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return bad('Enter at least two fractions separated by commas, such as 1/4, 5/6, 3/10.');
  if (parts.length > 6) return bad('Enter no more than 6 fractions.');
  let fs;
  try { fs = parts.map(parseFrac); } catch (e) { return bad(e.message); }
  let L = 1n;
  fs.forEach((f) => { L = blcm(L, f.d); });
  const steps = [
    `Denominators (after simplifying): ${fs.map((f) => fmtInt(f.d)).join(', ')}.`,
    `The least common multiple of these denominators is <strong>${fmtInt(L)}</strong>. That is the least common denominator (LCD).`,
    `Rewrite each fraction over ${fmtInt(L)} by multiplying top and bottom by ${L === 0n ? '' : 'the right factor'}:`,
    ...fs.map((f) => `${frHtml(f)} × ${fr(L / f.d, L / f.d)} = ${fr(f.n < 0n ? -(f.n * (L / f.d)) : f.n * (L / f.d), L)}${f.n < 0n ? ' (negative)' : ''}`),
  ];
  const Ln = Number(L);
  return {
    ok: true,
    answer: `LCD = <strong>${fmtInt(L)}</strong>`,
    summary: `The least common denominator of ${parts.join(', ')} is ${L}.`,
    steps,
    extra: [`Equivalent fractions: <strong>${fs.map((f) => `${f.n * (L / f.d)}/${L}`).join(', ')}</strong>`],
    visual: Ln <= 48 && fs.every((f) => f.n >= 0n) ? V.fractionBars(fs.map((f) => ({ label: txt(f), n: f.n * (L / f.d), d: L })), `Fractions rewritten over ${L}`) : V.primePowerCards(Object.entries(Object.fromEntries(fs.flatMap((f) => primeFactors(Number(f.d))).map(([p, e]) => [p, 0]))).map(([p]) => [Number(p), Math.max(...fs.map((f) => (primeFactors(Number(f.d)).find((q) => q[0] === Number(p)) || [0, 0])[1]))]).sort((x, y) => x[0] - y[0]), Ln),
  };
}

// ------------------------------------------------------------------ tool: partial fractions
function parseLinearPoly(s) {
  // returns [c0, c1] for "ax+b" forms; also general poly parse below
  const p = parsePoly(s);
  return p;
}
export function parsePoly(str) {
  let s = String(str).replace(/\s+/g, '').replace(/−/g, '-').replace(/\*/g, '');
  if (!s) throw new Error('Enter the polynomial.');
  if (!/^[0-9x^+\-./]+$/.test(s)) throw new Error(`I can't read "${str}". Use x, numbers, + - and ^ (for example 3x^2+5).`);
  if (s[0] !== '+' && s[0] !== '-') s = '+' + s;
  const terms = s.match(/[+-][^+-]+/g);
  if (!terms || terms.join('') !== s) throw new Error(`I can't read "${str}".`);
  const coef = [];
  for (const t of terms) {
    const sign = t[0] === '-' ? -1n : 1n;
    const body = t.slice(1);
    const m = /^(\d*\.?\d*(?:\/\d+)?)?(?:x(?:\^(\d+))?)?$/.exec(body);
    if (!m || body === '') throw new Error(`I can't read the term "${t}".`);
    const hasX = body.includes('x');
    const cs = m[1];
    let c;
    if (!cs) c = new Frac(1n);
    else if (cs.includes('/')) { const [p, q] = cs.split('/'); c = new Frac(BigInt(p), BigInt(q)); }
    else c = parseDecimalToFrac(cs);
    c = sign < 0n ? c.neg() : c;
    const deg = hasX ? (m[2] ? Number(m[2]) : 1) : 0;
    if (deg > 12) throw new Error('Degree too high.');
    while (coef.length <= deg) coef.push(new Frac(0n));
    coef[deg] = coef[deg].add(c);
  }
  return coef;
}
function polyHtml(p) {
  const t = polyTrim(p);
  const out = [];
  for (let i = t.length - 1; i >= 0; i--) {
    const c = t[i];
    if (c.isZero()) continue;
    const neg = c.n < 0n;
    const ac = neg ? c.neg() : c;
    let body;
    const one = ac.n === 1n && ac.d === 1n;
    if (i === 0) body = ac.d === 1n ? fmtInt(ac.n) : fr(ac.n, ac.d);
    else body = (one ? '' : ac.d === 1n ? fmtInt(ac.n) : fr(ac.n, ac.d)) + 'x' + (i > 1 ? `<sup>${i}</sup>` : '');
    out.push(out.length ? ` ${neg ? '−' : '+'} ${body}` : `${neg ? '−' : ''}${body}`);
  }
  return out.length ? out.join('') : '0';
}
function linHtml(f) { return `(${polyHtml(f)})`; }

export function partialTool({ num: numStr, den }) {
  let N, factors;
  try {
    N = polyTrim(parsePoly(numStr));
    const dstr = String(den).replace(/\s+/g, '').replace(/−/g, '-');
    const re = /\(([^()]+)\)(?:\^(\d+))?/g;
    factors = [];
    let consumed = 0, m;
    while ((m = re.exec(dstr))) { consumed += m[0].length; factors.push({ f: polyTrim(parsePoly(m[1])), k: m[2] ? Number(m[2]) : 1 }); }
    if (!factors.length || consumed !== dstr.replace(/\*/g, '').length) throw new Error('Write the denominator as factors in brackets, e.g. (x-1)(x+2) or (x+1)^2(x-3).');
    factors.forEach((q) => { if (polyDeg(q.f) !== 1) throw new Error('This calculator supports linear factors such as (x+2) or (2x-1), including repeated ones like (x+1)^2.'); });
    for (let i = 0; i < factors.length; i++) for (let j = i + 1; j < factors.length; j++) {
      const a = factors[i].f, b = factors[j].f;
      if (a[0].mul(b[1]).eq(b[0].mul(a[1]))) throw new Error('Two of your factors are the same. Combine them into one factor with a power, like (x+1)^2.');
    }
  } catch (e) { return bad(e.message); }
  let D = [new Frac(1n)];
  factors.forEach((q) => { D = polyMul(D, polyPow(q.f, q.k)); });
  const degD = polyDeg(D);
  if (degD > 8) return bad('Please keep the denominator to degree 8 or less.');
  if (N.length === 0 || (N.length === 1 && N[0].isZero())) return bad('The numerator cannot be zero.');
  const steps = [];
  steps.push(`Denominator factors: ${factors.map((q) => `${linHtml(q.f)}${q.k > 1 ? `<sup>${q.k}</sup>` : ''}`).join(' ')}.`);
  let quotient = [];
  let R = N;
  if (polyDeg(N) >= degD) {
    const dv = polyDiv(N, D);
    quotient = polyTrim(dv.q); R = polyTrim(dv.r);
    steps.push(`The numerator's degree (${polyDeg(N)}) is not smaller than the denominator's (${degD}), so divide first. Quotient: ${polyHtml(quotient)}; remainder: ${polyHtml(R)}.`);
  }
  // unknowns
  const unknowns = [];
  factors.forEach((q, i) => { for (let j = 1; j <= q.k; j++) unknowns.push({ i, j, name: `${String.fromCharCode(65 + unknowns.length)}` }); });
  steps.push(`Set up: ${polyHtml(R)} over the denominator equals ${unknowns.map((u) => `${fr(0n, 1n).replace(/<span class="n">0<\/span>/, `<span class="n">${u.name}</span>`).replace(/<span class="d">1<\/span>/, `<span class="d">${linHtml(factors[u.i].f)}${u.j > 1 ? `<sup>${u.j}</sup>` : ''}</span>`)}`).join(' + ')}.`);
  steps.push('Multiply both sides by the full denominator, then match the coefficients of each power of x.');
  // build columns
  const cols = unknowns.map((u) => {
    let p = [new Frac(1n)];
    factors.forEach((q, i) => { const pw = i === u.i ? q.k - u.j : q.k; if (pw > 0) p = polyMul(p, polyPow(q.f, pw)); });
    return p;
  });
  const A = [];
  const b = [];
  for (let r = 0; r < degD; r++) {
    A.push(cols.map((c) => c[r] || new Frac(0n)));
    b.push(R[r] || new Frac(0n));
  }
  const sol = solveLinear(A, b);
  if (!sol) return bad('This decomposition could not be solved. Check that the factors are distinct linear terms.');
  steps.push(`Solve the ${degD} equation${degD > 1 ? 's' : ''}: ${unknowns.map((u, i) => `${u.name} = ${frHtml(sol[i])}`).join(', ')}.`);
  const terms = [];
  unknowns.forEach((u, i) => {
    if (sol[i].isZero()) return;
    const neg = sol[i].n < 0n;
    const ac = neg ? sol[i].neg() : sol[i];
    terms.push({ neg, html: `${fr(ac.n, ac.d) === '' ? '' : ''}<span class="frac"><span class="n">${ac.d === 1n ? fmtInt(ac.n) : `${fmtInt(ac.n)}/${fmtInt(ac.d)}`}</span><span class="d">${linHtml(factors[u.i].f)}${u.j > 1 ? `<sup>${u.j}</sup>` : ''}</span></span>` });
  });
  const polyPart = quotient.length && !(quotient.length === 1 && quotient[0].isZero()) ? polyHtml(quotient) : '';
  let result = polyPart;
  terms.forEach((t, idx) => { result += (result || idx ? ` ${t.neg ? '−' : '+'} ` : t.neg ? '−' : '') + t.html; });
  steps.push(`Write the answer: <strong>${result}</strong>.`);
  const fmtLine = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  return {
    ok: true,
    answer: `${polyHtml(N)} over ${factors.map((q) => `${linHtml(q.f)}${q.k > 1 ? `<sup>${q.k}</sup>` : ''}`).join('')} = <strong>${result}</strong>`,
    summary: `Partial fraction decomposition: ${fmtLine(result)}`,
    steps,
    extra: [`Constants: <strong>${unknowns.map((u, i) => `${u.name} = ${txt(sol[i])}`).join(', ')}</strong>`],
    visual: V.equationCard([
      { t: `${fmtLine(polyHtml(N))}  ÷  ${factors.map((q) => `(${fmtLine(polyHtml(q.f))})${q.k > 1 ? '^' + q.k : ''}`).join('')}`, size: 18 },
      { t: '↓', size: 22, fill: V.C.amberDark },
      { t: `${quotient.length ? fmtLine(polyHtml(quotient)) + '  +  ' : ''}${unknowns.map((u, i) => `${txt(sol[i])} / (${fmtLine(polyHtml(factors[u.i].f))})${u.j > 1 ? '^' + u.j : ''}`).join('  +  ')}`, size: 17, fill: V.C.tealDark },
    ], 'Partial fraction decomposition'),
  };
}


// ------------------------------------------------------------------ tool: percentage
const nfmt = (v) => String(Math.round(v * 1e6) / 1e6);
export function percentTool({ mode, a, b }) {
  let x, y;
  try { x = parseFrac(a); y = parseFrac(b); } catch (e) { return bad(e.message); }
  const X = x.toNumber(), Y = y.toNumber();
  let answer, summary, steps, extra = [], visual, pct;
  if (mode === 'of') {
    const r = x.mul(y).div(new Frac(100n));
    answer = `${nfmt(X)}% of ${nfmt(Y)} = <strong>${nfmt(r.toNumber())}</strong>`;
    summary = `${nfmt(X)}% of ${nfmt(Y)} is ${nfmt(r.toNumber())}.`;
    steps = [`Turn the percent into a decimal: ${nfmt(X)} ÷ 100 = ${nfmt(X / 100)}.`, `Multiply by the number: ${nfmt(X / 100)} × ${nfmt(Y)} = <strong>${nfmt(r.toNumber())}</strong>.`];
    extra = [`As a fraction: <strong>${txt(x.div(new Frac(100n)))}</strong>`];
    pct = X;
  } else if (mode === 'is') {
    if (y.isZero()) return bad('The whole cannot be zero.');
    const r = x.div(y).mul(new Frac(100n));
    answer = `${nfmt(X)} is <strong>${nfmt(r.toNumber())}%</strong> of ${nfmt(Y)}`;
    summary = `${nfmt(X)} is ${nfmt(r.toNumber())}% of ${nfmt(Y)}.`;
    steps = [`Divide the part by the whole: ${nfmt(X)} ÷ ${nfmt(Y)} = ${nfmt(X / Y)}.`, `Multiply by 100: ${nfmt(X / Y)} × 100 = <strong>${nfmt(r.toNumber())}%</strong>.`];
    extra = [`As a fraction: <strong>${txt(x.div(y))}</strong>`];
    pct = r.toNumber();
  } else if (mode === 'change') {
    if (x.isZero()) return bad('The starting value cannot be zero.');
    const r = y.sub(x).div(x).mul(new Frac(100n));
    const up = r.n >= 0n;
    answer = `${nfmt(X)} to ${nfmt(Y)} is a <strong>${nfmt(Math.abs(r.toNumber()))}% ${up ? 'increase' : 'decrease'}</strong>`;
    summary = `Going from ${nfmt(X)} to ${nfmt(Y)} is a ${nfmt(Math.abs(r.toNumber()))}% ${up ? 'increase' : 'decrease'}.`;
    steps = [`Find the change: ${nfmt(Y)} − ${nfmt(X)} = ${nfmt(Y - X)}.`, `Divide by the starting value: ${nfmt(Y - X)} ÷ ${nfmt(X)} = ${nfmt((Y - X) / X)}.`, `Multiply by 100: <strong>${nfmt(r.toNumber())}%</strong>, a ${up ? 'rise' : 'fall'} of ${nfmt(Math.abs(r.toNumber()))}%.`];
    extra = [`Change: <strong>${nfmt(Y - X)}</strong>`];
    pct = Math.abs(r.toNumber());
  } else if (mode === 'whole') {
    if (y.isZero()) return bad('The percent cannot be zero.');
    const r = x.mul(new Frac(100n)).div(y);
    answer = `${nfmt(X)} is ${nfmt(Y)}% of <strong>${nfmt(r.toNumber())}</strong>`;
    summary = `${nfmt(X)} is ${nfmt(Y)}% of ${nfmt(r.toNumber())}.`;
    steps = [`Turn the percent into a decimal: ${nfmt(Y)} ÷ 100 = ${nfmt(Y / 100)}.`, `Divide the part by it: ${nfmt(X)} ÷ ${nfmt(Y / 100)} = <strong>${nfmt(r.toNumber())}</strong>.`];
    pct = Y;
  } else return bad('Choose what you want to find.');
  visual = mode === 'change'
    ? V.equationCard([{ t: `${nfmt(X)}  →  ${nfmt(Y)}`, size: 22 }, { t: mode === 'change' && Y >= X ? `+${nfmt(Math.abs(pct))}%` : `−${nfmt(Math.abs(pct))}%`, size: 30, fill: Y >= X ? V.C.tealDark : V.C.amberDark }], 'Percentage change')
    : V.percentGrid(Math.max(0, Math.min(pct / 100, 1)), `${nfmt(pct)}% shaded${pct > 100 ? ' (more than the whole)' : ''}`);
  return { ok: true, answer, summary, steps, extra, visual };
}

// ------------------------------------------------------------------ dispatcher
export function runTool(kind, input) {
  switch (kind) {
    case 'fraction': return fractionCalc(input);
    case 'simplify': return simplifyTool(input);
    case 'mixed': return mixedTool(input);
    case 'dec2frac': return decToFracTool(input);
    case 'frac2dec': return fracToDecTool(input);
    case 'lcm': return lcmTool(input);
    case 'gcf': return gcfTool(input);
    case 'prime': return primeFactorTool(input);
    case 'ratio': return ratioTool(input);
    case 'hypotenuse': return hypotenuseTool(input);
    case 'compare': return compareTool(input);
    case 'lcd': return lcdTool(input);
    case 'partial': return partialTool(input);
    case 'percent': return percentTool(input);
    default: return bad('Unknown tool.');
  }
}
export { parseLinearPoly };
