import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve('dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(dist);
const htmls = files.filter((f) => f.endsWith('.html'));
const exists = (u) => {
  u = u.split('#')[0].split('?')[0];
  if (!u) return true;
  const p = path.join(dist, u);
  return fs.existsSync(p) && (fs.statSync(p).isFile() || fs.existsSync(path.join(p, 'index.html')));
};
const redirects = fs.readFileSync('public/_redirects', 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/)[0]);
let problems = 0;
const bad = (m) => { problems++; console.log('PROBLEM:', m); };
const seenTitles = new Map(), seenDesc = new Map();
for (const f of htmls) {
  const rel = '/' + path.relative(dist, f).replace(/index\.html$/, '').replace(/\\/g, '/');
  const h = fs.readFileSync(f, 'utf8');
  const hNoScript = h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, (m) => (m.includes('ld+json') ? m : ''));
  if (rel === '/404.html' || rel === '/404/') { if (rel === '/404/' && !/noindex/.test(h)) bad('/404/ must be noindex'); continue; }
  const title = (/<title>(.*?)<\/title>/s.exec(h) || [])[1];
  const desc = (/<meta name="description" content="(.*?)"/s.exec(h) || [])[1];
  const canon = (/<link rel="canonical" href="(.*?)"/s.exec(h) || [])[1];
  const h1s = (h.match(/<h1[ >]/g) || []).length;
  if (!title) bad(`${rel} no title`); else { if (title.length > 70) bad(`${rel} title ${title.length} chars: ${title}`); if (seenTitles.has(title)) bad(`${rel} duplicate title with ${seenTitles.get(title)}`); seenTitles.set(title, rel); }
  if (!desc) bad(`${rel} no description`); else { if (desc.length > 165) bad(`${rel} desc ${desc.length} chars`); if (desc.length < 70) bad(`${rel} desc short ${desc.length}`); if (seenDesc.has(desc)) bad(`${rel} duplicate description`); seenDesc.set(desc, rel); }
  if (!canon || canon !== `https://fractioncalculatorhub.com${rel}`) bad(`${rel} canonical ${canon}`);
  if (h1s !== 1) bad(`${rel} has ${h1s} h1`);
  // json-ld
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) { try { JSON.parse(m[1]); } catch { bad(`${rel} invalid JSON-LD`); } }
  // links
  for (const m of hNoScript.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(u)) { if (u.startsWith('https://fractioncalculatorhub.com')) { if (!exists(u.replace('https://fractioncalculatorhub.com', '') || '/')) bad(`${rel} abs link missing ${u}`); } continue; }
    if (!u.startsWith('/')) { bad(`${rel} relative url ${u}`); continue; }
    if (redirects.includes(u)) continue;
    if (!exists(u)) bad(`${rel} broken ${u}`);
  }
  // img alt
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/ alt=/.test(m[0])) bad(`${rel} img without alt`);
  // svg accessible
  if (/class="viz[^"]*"/.test(h) && !/role="img"/.test(h)) bad(`${rel} svg without role`);
}
// sitemap check
const urls = [...[ 'sitemap-pages.xml', 'sitemap-guides.xml' ].flatMap((s) => [...fs.readFileSync(path.join(dist, s), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]))];
for (const u of urls) { if (!u.startsWith('https://fractioncalculatorhub.com/')) bad(`sitemap bad host ${u}`); else if (!exists(u.replace('https://fractioncalculatorhub.com', ''))) bad(`sitemap url not built: ${u}`); }
// every built content page should be in sitemap
const pages = htmls.map((f) => 'https://fractioncalculatorhub.com/' + path.relative(dist, f).replace(/index\.html$/, '').replace(/\\/g, '/')).filter((u) => !u.endsWith('404.html') && !u.endsWith('/404/'));
for (const p of pages) if (!urls.includes(p)) bad(`page missing from sitemap: ${p}`);
// llms.txt links
const llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8');
for (const m of llms.matchAll(/\]\((https:\/\/fractioncalculatorhub\.com[^)]*)\)/g)) if (!exists(m[1].replace('https://fractioncalculatorhub.com', ''))) bad(`llms.txt broken ${m[1]}`);
// leaked future guides
const now = new Date();
for (const f of fs.readdirSync('src/content/guides')) {
  const d = /pubDate: "(.*?)"/.exec(fs.readFileSync('src/content/guides/' + f, 'utf8'))[1];
  const fm = fs.readFileSync('src/content/guides/' + f, 'utf8');
  const silo = /silo: "(.*?)"/.exec(fm)[1];
  const id = f.replace('.md', '');
  const built = fs.existsSync(path.join(dist, silo, id, 'index.html'));
  if (new Date(d) > now && built) bad(`future guide leaked: ${id}`);
  if (new Date(d) <= now && !built) bad(`published guide missing: ${id}`);
}
const guides = htmls.filter((f) => /dist\/(fractions|factors-and-multiples|ratios-and-percentages|triangles)\/how|explained|list|differences|what-is|vs-/.test(f)).length;
console.log(`pages: ${htmls.length}, sitemap urls: ${urls.length}, problems: ${problems}`);
