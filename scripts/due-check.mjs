// Used by the GitHub Action. Prints "trigger=true" when more guides are due than are live on the site.
import fs from 'node:fs';
const dir = new URL('../src/content/guides/', import.meta.url);
const now = Date.now();
let due = 0;
for (const f of fs.readdirSync(dir)) {
  const m = /^pubDate: "(.*?)"/m.exec(fs.readFileSync(new URL(f, dir), 'utf8'));
  if (m && new Date(m[1]).getTime() <= now) due++;
}
let live = -1;
try {
  const r = await fetch('https://fractioncalculatorhub.com/sitemap-guides.xml', { headers: { 'Cache-Control': 'no-cache' } });
  if (r.ok) live = ((await r.text()).match(/<url>/g) || []).length;
} catch {}
const force = process.env.FORCE === 'true';
const trigger = force || live < 0 || due > live;
console.log(`due=${due} live=${live} force=${force}`);
console.log(`trigger=${trigger}`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `trigger=${trigger}\n`);
