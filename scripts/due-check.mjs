// Hourly publish check for .github/workflows/daily-build.yml.
//
// Prints trigger=true when Cloudflare Pages should build: the run is forced,
// or more guides are due than the best known live count.
//
// A sitemap urlset updates the stored count, including downward. GitHub
// Actions is blocked by Cloudflare Bot Fight Mode (HTTP 403), and that result
// is unknown — not zero and not -1. Unknown falls back to
// .due-state/state.json (seeded in git, then refreshed by the Actions cache).
// After the deploy hook succeeds, the workflow runs
// `node scripts/due-check.mjs --commit <due>`. That watermark stays even if a
// later sitemap is stale or still blocked, so the same due count does not
// build every hour. Cron may skip or delay an hour; this compares counts,
// not a 60-minute window.
//
// DUE_NOW, SITEMAP_URL, and DUE_STATE_PATH are test hooks. The workflow does
// not set them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const guidesDir = path.join(repoRoot, 'src', 'content', 'guides');
const statePath = process.env.DUE_STATE_PATH
  ? path.resolve(process.env.DUE_STATE_PATH)
  : path.join(repoRoot, '.due-state', 'state.json');
const sitemapUrl = process.env.SITEMAP_URL || 'https://fractioncalculatorhub.com/sitemap-guides.xml';

function nowMs() {
  if (!process.env.DUE_NOW) return Date.now();
  const t = new Date(process.env.DUE_NOW).getTime();
  if (Number.isNaN(t)) {
    console.error('DUE_NOW is not a valid date');
    process.exit(1);
  }
  return t;
}

function countDue(now) {
  let due = 0;
  for (const f of fs.readdirSync(guidesDir)) {
    const text = fs.readFileSync(path.join(guidesDir, f), 'utf8');
    const m = /^pubDate: "(.*?)"/m.exec(text);
    if (m && new Date(m[1]).getTime() <= now) due++;
  }
  return due;
}

function readState(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const knownLive = Number.isInteger(data.knownLive) && data.knownLive >= 0 ? data.knownLive : null;
    const builtForDue = Number.isInteger(data.builtForDue) && data.builtForDue >= 0 ? data.builtForDue : null;
    return { knownLive, builtForDue };
  } catch {
    return { knownLive: null, builtForDue: null };
  }
}

function writeState(file, state) {
  const body = {};
  if (Number.isInteger(state.knownLive)) body.knownLive = state.knownLive;
  if (Number.isInteger(state.builtForDue)) body.builtForDue = state.builtForDue;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(body, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

function knownFloor(state) {
  const vals = [state.knownLive, state.builtForDue].filter((n) => Number.isInteger(n));
  if (!vals.length) return null;
  return Math.max(...vals);
}

if (process.argv[2] === '--commit') {
  const raw = process.argv[3];
  if (!/^\d+$/.test(raw || '')) {
    console.error('usage: node scripts/due-check.mjs --commit <dueCount>');
    process.exit(1);
  }
  const due = Number(raw);
  const state = readState(statePath);
  state.builtForDue = Math.max(state.builtForDue ?? 0, due);
  writeState(statePath, state);
  console.log(`committed builtForDue=${state.builtForDue}`);
  process.exit(0);
}

if (process.argv[2]) {
  console.error(`unknown argument: ${process.argv[2]}`);
  process.exit(1);
}

async function fetchSitemap() {
  try {
    const r = await fetch(sitemapUrl, {
      headers: { 'Cache-Control': 'no-cache', Accept: 'application/xml, text/xml, */*' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) {
      await r.body?.cancel();
      return { sitemap: String(r.status) };
    }
    const text = await r.text();
    if (text.length > 2_000_000 || !text.includes('<urlset')) return { sitemap: 'invalid' };
    return { sitemap: 'ok', live: (text.match(/<url>/g) || []).length };
  } catch {
    return { sitemap: 'error' };
  }
}

const due = countDue(nowMs());
const force = process.env.FORCE === 'true';
const state = readState(statePath);
const fetched = await fetchSitemap();

// A good sitemap updates knownLive, including downward. builtForDue stays put,
// so a count we already sent to Pages cannot fall back below that watermark
// and schedule another build every hour while the sitemap is stale or blocked.
if (fetched.sitemap === 'ok') {
  state.knownLive = fetched.live;
  writeState(statePath, state);
}

const live = knownFloor(state);
const source = fetched.sitemap === 'ok' ? 'sitemap' : live === null ? 'unknown' : 'known';
const trigger = force || (live !== null && due > live);
const liveLabel = live === null ? 'unknown' : String(live);
const builtLabel = Number.isInteger(state.builtForDue) ? ` builtForDue=${state.builtForDue}` : '';
const sitemapLiveLabel = fetched.sitemap === 'ok' ? ` sitemapLive=${fetched.live}` : '';

console.log(`due=${due} live=${liveLabel} force=${force} source=${source} sitemap=${fetched.sitemap}${sitemapLiveLabel}${builtLabel}`);
console.log(`trigger=${trigger}`);
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `due=${due}\nlive=${liveLabel}\ntrigger=${trigger}\n`,
  );
}
