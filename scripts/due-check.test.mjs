// Regression tests for scripts/due-check.mjs. No network. Run:
//   node scripts/due-check.test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./due-check.mjs', import.meta.url));
const seed = JSON.parse(fs.readFileSync(new URL('../.due-state/state.json', import.meta.url), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'due-check-'));

// Frozen clocks around the real pubDates. 11 guides are due at 17:00Z on
// 29 Nov 2026 (the last is how-to-compare-fractions at 16:04Z). The next,
// how-to-convert-improper-fractions-to-mixed-numbers, is due at 05:09Z on
// 30 Nov. The one after that is due at 12:43Z the same day.
const AT_11 = '2026-11-29T17:00:00Z';
const AT_12 = '2026-11-30T05:09:00Z';
const AT_13 = '2026-11-30T12:43:00Z';

let mode = { kind: 'status', status: 403, body: '<html><title>Just a moment...</title><urlset><url><loc>https://example.test/nope/</loc></url></urlset></html>' };

const server = http.createServer((req, res) => {
  const n = Number(new URL(req.url, 'http://127.0.0.1').searchParams.get('n') || 0);
  if (mode.kind === 'sitemap') {
    const urls = Array.from({ length: n }, (_, i) => `<url><loc>https://fractioncalculatorhub.com/g/${i}/</loc></url>`).join('');
    res.writeHead(200, { 'content-type': 'application/xml' });
    res.end(`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
    return;
  }
  res.writeHead(mode.status, { 'content-type': mode.type || 'text/html' });
  res.end(mode.body || '');
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/sitemap-guides.xml`;

let failed = 0;
const simulations = [];

function check(name, cond, detail) {
  if (cond) {
    console.log(`ok ${name}`);
    return;
  }
  failed++;
  console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
}

function writeState(name, data) {
  const file = path.join(tmp, name);
  if (data === null) {
    fs.rmSync(file, { force: true });
    return file;
  }
  fs.writeFileSync(file, typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`);
  return file;
}

function run(file, env, args = []) {
  const output = path.join(tmp, `${path.basename(file)}.github-output`);
  fs.rmSync(output, { force: true });
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
      env: {
        PATH: process.env.PATH,
        DUE_STATE_PATH: file,
        SITEMAP_URL: env.SITEMAP_URL ?? base,
        DUE_NOW: env.DUE_NOW ?? '',
        FORCE: env.FORCE ?? '',
        GITHUB_OUTPUT: output,
      },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', reject);
    child.on('close', (status) => {
      resolve({
        status,
        stdout,
        stderr,
        lines: stdout.trim().split('\n'),
        output: fs.existsSync(output) ? fs.readFileSync(output, 'utf8') : '',
        state: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '',
      });
    });
  });
}

async function simulate(title, file, env, args) {
  const r = await run(file, env, args);
  simulations.push({ title, stdout: r.stdout.trim() });
  return r;
}

check('seed knownLive is 11', seed.knownLive === 11 && seed.builtForDue === undefined, JSON.stringify(seed));

// --- blocked sitemap, due equals last known live ---
{
  const file = writeState('equal.json', { knownLive: 11 });
  mode = { kind: 'status', status: 403, body: '<html>Just a moment...</html>' };
  const r = await simulate('blocked, due equals last known live', file, { DUE_NOW: AT_11, FORCE: 'false' });
  check('equal lines', r.lines[0] === 'due=11 live=11 force=false source=known sitemap=403' && r.lines[1] === 'trigger=false', r.stdout);
  check('equal does not rewrite state', JSON.parse(r.state).builtForDue === undefined && JSON.parse(r.state).knownLive === 11);
  check('equal github output', r.output === 'due=11\nlive=11\ntrigger=false\n', JSON.stringify(r.output));
}

// --- blocked sitemap, due higher than last known ---
{
  const file = writeState('higher.json', { knownLive: 11 });
  const r = await simulate('blocked, due higher than last known', file, { DUE_NOW: AT_12, FORCE: 'false' });
  check('higher lines', r.lines[0] === 'due=12 live=11 force=false source=known sitemap=403' && r.lines[1] === 'trigger=true', r.stdout);
  check('higher does not advance watermark before commit', JSON.parse(r.state).builtForDue === undefined);
  const again = await run(file, { DUE_NOW: AT_12, FORCE: 'false' });
  check('higher still triggers before commit', again.lines[1] === 'trigger=true', again.stdout);
  const committed = await run(file, { SITEMAP_URL: 'http://127.0.0.1:1/unused' }, ['--commit', '12']);
  check('commit exits 0 without a sitemap', committed.status === 0 && committed.stdout.trim() === 'committed builtForDue=12', committed.stderr + committed.stdout);
  check('commit keeps knownLive', JSON.parse(committed.state).knownLive === 11 && JSON.parse(committed.state).builtForDue === 12);
  const after = await simulate('blocked after commit, same due', file, { DUE_NOW: AT_12, FORCE: 'false' });
  check('after commit lines', after.lines[0] === 'due=12 live=12 force=false source=known sitemap=403 builtForDue=12' && after.lines[1] === 'trigger=false', after.stdout);
}

// --- cron skipped an hour: due jumped by two, sitemap still blocked ---
{
  const file = writeState('skip.json', { knownLive: 11 });
  const r = await simulate('blocked, two guides came due', file, { DUE_NOW: AT_13, FORCE: 'false' });
  check('skipped hour still triggers', r.lines[0] === 'due=13 live=11 force=false source=known sitemap=403' && r.lines[1] === 'trigger=true', r.stdout);
}

// --- force ---
{
  const file = writeState('force.json', { knownLive: 11, builtForDue: 11 });
  const r = await simulate('force with nothing new due', file, { DUE_NOW: AT_11, FORCE: 'true' });
  check('force lines', r.lines[0] === 'due=11 live=11 force=true source=known sitemap=403 builtForDue=11' && r.lines[1] === 'trigger=true', r.stdout);
  const off = await run(file, { DUE_NOW: AT_11, FORCE: 'false' });
  check('FORCE=false does not force', off.lines[1] === 'trigger=false', off.stdout);
}

// --- no last known count: do not treat the block as live=0 or live=-1 ---
{
  const file = writeState('missing.json', null);
  const r = await simulate('blocked with no state', file, { DUE_NOW: AT_11, FORCE: '' });
  check('unknown lines', r.lines[0] === 'due=11 live=unknown force=false source=unknown sitemap=403' && r.lines[1] === 'trigger=false', r.stdout);
  check('unknown did not invent a state file', r.state === '');
  const bad = writeState('bad.json', '{');
  const b = await run(bad, { DUE_NOW: AT_12, FORCE: 'false' });
  check('corrupt state is unknown', b.lines[1] === 'trigger=false' && b.lines[0].includes('live=unknown'), b.stdout);
}

// --- 403 body that contains a fake urlset must not count ---
{
  const file = writeState('fake-xml.json', { knownLive: 11 });
  mode = { kind: 'status', status: 403, body: '<html><urlset><url><loc>https://example.test/a/</loc></url></urlset></html>' };
  const r = await run(file, { DUE_NOW: AT_11, FORCE: 'false' });
  check('403 body ignored', r.lines[0] === 'due=11 live=11 force=false source=known sitemap=403' && r.lines[1] === 'trigger=false', r.stdout);
}

// --- HTTP 200 challenge page is not an empty sitemap ---
{
  const file = writeState('html200.json', { knownLive: 11 });
  mode = { kind: 'status', status: 200, type: 'text/html', body: '<html><title>Just a moment...</title><p>no urls here</p></html>' };
  const r = await run(file, { DUE_NOW: AT_11, FORCE: 'false' });
  check('200 challenge uses known', r.lines[0] === 'due=11 live=11 force=false source=known sitemap=invalid' && r.lines[1] === 'trigger=false', r.stdout);
  const bare = writeState('html200-bare.json', null);
  const b = await run(bare, { DUE_NOW: AT_12, FORCE: 'false' });
  check('200 challenge without state does not trigger', b.lines[1] === 'trigger=false' && b.lines[0].includes('live=unknown'), b.stdout);
}

// --- reachable sitemap ---
{
  mode = { kind: 'sitemap' };
  const behind = writeState('sitemap-behind.json', { knownLive: 11 });
  const r = await simulate('sitemap behind due', behind, { DUE_NOW: AT_12, FORCE: 'false', SITEMAP_URL: `${base}?n=11` });
  check('sitemap behind triggers', r.lines[0] === 'due=12 live=11 force=false source=sitemap sitemap=ok sitemapLive=11' && r.lines[1] === 'trigger=true', r.stdout);
  await run(behind, {}, ['--commit', '12']);
  const held = await run(behind, { DUE_NOW: AT_12, FORCE: 'false', SITEMAP_URL: `${base}?n=11` });
  check('stale sitemap does not rebuild hourly', held.lines[0] === 'due=12 live=12 force=false source=sitemap sitemap=ok sitemapLive=11 builtForDue=12' && held.lines[1] === 'trigger=false', held.stdout);

  const caught = writeState('sitemap-caught.json', { knownLive: 11 });
  const c = await run(caught, { DUE_NOW: AT_12, FORCE: 'false', SITEMAP_URL: `${base}?n=12` });
  check('sitemap caught up', c.lines[1] === 'trigger=false' && c.lines[0].includes('live=12') && c.lines[0].includes('sitemapLive=12'), c.stdout);

  const low = writeState('sitemap-low.json', { knownLive: 11 });
  const l = await run(low, { DUE_NOW: AT_11, FORCE: 'false', SITEMAP_URL: `${base}?n=10` });
  check('lower sitemap still publishes once', l.lines[0] === 'due=11 live=10 force=false source=sitemap sitemap=ok sitemapLive=10' && l.lines[1] === 'trigger=true', l.stdout);
  check('lower sitemap is stored', JSON.parse(l.state).knownLive === 10);
}

// --- network error uses the watermark ---
{
  const file = writeState('offline.json', { knownLive: 11, builtForDue: 11 });
  const r = await run(file, { DUE_NOW: AT_11, FORCE: 'false', SITEMAP_URL: 'http://127.0.0.1:1/sitemap-guides.xml' });
  check('connection error lines', r.lines[0] === 'due=11 live=11 force=false source=known sitemap=error builtForDue=11' && r.lines[1] === 'trigger=false', r.stdout + r.stderr);
}

// --- commit refuses to rewind and rejects junk ---
{
  const file = writeState('rewind.json', { knownLive: 11, builtForDue: 12 });
  const r = await run(file, {}, ['--commit', '11']);
  check('commit does not rewind', r.status === 0 && JSON.parse(r.state).builtForDue === 12, r.stdout);
  const bad = await run(file, {}, ['--commit', '12; curl']);
  check('commit rejects non-digits', bad.status === 1, bad.stderr);
}

server.close();
fs.rmSync(tmp, { recursive: true, force: true });

console.log('\n--- simulations ---');
for (const s of simulations) {
  console.log(`\n# ${s.title}`);
  console.log(s.stdout);
}

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log('\nall due-check tests passed');
