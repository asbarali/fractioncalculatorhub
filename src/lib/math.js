// Pure math helpers. No DOM, no Astro. Used at build time and in the browser.

export const bgcd = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
export const blcm = (a, b) => (a === 0n || b === 0n ? 0n : (a / bgcd(a, b)) * b);

export const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

/** Prime factorisation of a positive integer (Number up to ~1e13). Returns [[p, exp], ...] */
export function primeFactors(n) {
  const out = [];
  let m = n;
  for (const p of [2, 3]) {
    let e = 0;
    while (m % p === 0) { m /= p; e++; }
    if (e) out.push([p, e]);
  }
  for (let p = 5; p * p <= m; p += 6) {
    for (const q of [p, p + 2]) {
      let e = 0;
      while (m % q === 0) { m /= q; e++; }
      if (e) out.push([q, e]);
    }
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

/** Flat list of prime factors with repeats, ascending. 12 -> [2,2,3] */
export function primeList(n) {
  const out = [];
  for (const [p, e] of primeFactors(n)) for (let i = 0; i < e; i++) out.push(p);
  return out;
}

export const isPrime = (n) => n > 1 && primeFactors(n).length === 1 && primeFactors(n)[0][1] === 1;

/** All positive divisors of n, ascending (n up to ~1e9 is fine). */
export function divisors(n) {
  const small = [];
  const large = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      small.push(i);
      if (i * i !== n) large.push(n / i);
    }
  }
  return small.concat(large.reverse());
}

/** Decimal expansion of n/d for positive integers (BigInt). Returns {int, nonrep, rep, remainders}. */
export function decimalExpansion(n, d, maxDigits = 60) {
  const neg = (n < 0n) !== (d < 0n) && n !== 0n;
  n = n < 0n ? -n : n;
  d = d < 0n ? -d : d;
  const int = n / d;
  let r = n % d;
  const seen = new Map();
  const digits = [];
  const rems = [];
  let repStart = -1;
  while (r !== 0n && digits.length < maxDigits) {
    const key = r.toString();
    if (seen.has(key)) { repStart = seen.get(key); break; }
    seen.set(key, digits.length);
    rems.push(r);
    r *= 10n;
    digits.push((r / d).toString());
    r %= d;
  }
  const truncated = r !== 0n && repStart < 0;
  let nonrep = digits.join('');
  let rep = '';
  if (repStart >= 0) {
    nonrep = digits.slice(0, repStart).join('');
    rep = digits.slice(repStart).join('');
  }
  return { neg, int: int.toString(), nonrep, rep, truncated, remainders: rems, digits };
}

export const fmtInt = (x) => {
  const s = x.toString();
  const neg = s[0] === '-';
  const body = neg ? s.slice(1) : s;
  return (neg ? '-' : '') + body.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

// ---------------------------------------------------------------- rationals

export class Frac {
  constructor(n, d = 1n) {
    n = BigInt(n);
    d = BigInt(d);
    if (d === 0n) throw new Error('The denominator cannot be zero.');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { return new Frac(this.n * o.d, this.d * o.n); }
  neg() { return new Frac(-this.n, this.d); }
  isZero() { return this.n === 0n; }
  eq(o) { return this.n === o.n && this.d === o.d; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`; }
}

/** Parse a decimal string like "-12.50" into a Frac. */
export function parseDecimalToFrac(str) {
  const m = /^([+-]?)(\d*)\.?(\d*)$/.exec(str.trim());
  if (!m || (m[2] === '' && m[3] === '')) throw new Error(`"${str}" is not a number.`);
  const digits = (m[2] || '0') + m[3];
  let f = new Frac(BigInt(digits), 10n ** BigInt(m[3].length));
  return m[1] === '-' ? f.neg() : f;
}

// ---------------------------------------------------------------- polynomials (coeff arrays, low -> high, of Frac)

const Z = () => new Frac(0n);
export const polyTrim = (p) => {
  const q = p.slice();
  while (q.length > 1 && q[q.length - 1].isZero()) q.pop();
  return q;
};
export const polyDeg = (p) => polyTrim(p).length - 1;
export function polyMul(a, b) {
  const out = Array.from({ length: a.length + b.length - 1 }, Z);
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] = out[i + j].add(x.mul(y)); }));
  return out;
}
export function polyPow(a, k) {
  let out = [new Frac(1n)];
  for (let i = 0; i < k; i++) out = polyMul(out, a);
  return out;
}
export function polyEval(p, x) {
  let acc = Z();
  for (let i = p.length - 1; i >= 0; i--) acc = acc.mul(x).add(p[i]);
  return acc;
}
/** Polynomial long division. Returns {q, r}. */
export function polyDiv(n, d) {
  n = polyTrim(n);
  d = polyTrim(d);
  if (d.length === 1 && d[0].isZero()) throw new Error('Division by zero polynomial.');
  let r = n.slice();
  const q = Array.from({ length: Math.max(n.length - d.length + 1, 1) }, Z);
  while (r.length >= d.length && !(r.length === 1 && r[0].isZero())) {
    const k = r.length - d.length;
    const c = r[r.length - 1].div(d[d.length - 1]);
    q[k] = c;
    for (let i = 0; i < d.length; i++) r[i + k] = r[i + k].sub(c.mul(d[i]));
    r.pop();
    if (r.length === 0) r = [Z()];
  }
  return { q: polyTrim(q), r: polyTrim(r) };
}

/** Solve a square linear system with Frac entries. Returns array of Frac or null if singular. */
export function solveLinear(A, b) {
  const n = A.length;
  const M = A.map((row, i) => row.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c;
    while (p < n && M[p][c].isZero()) p++;
    if (p === n) return null;
    [M[c], M[p]] = [M[p], M[c]];
    const pv = M[c][c];
    M[c] = M[c].map((x) => x.div(pv));
    for (let r = 0; r < n; r++) {
      if (r !== c && !M[r][c].isZero()) {
        const f = M[r][c];
        M[r] = M[r].map((x, j) => x.sub(f.mul(M[c][j])));
      }
    }
  }
  return M.map((row) => row[n]);
}
