import { getCollection } from 'astro:content';
import { SITE, SILOS } from '../data/site.js';
import { TOOLS, toolPath } from '../data/tools.js';
export const GET = async () => {
  const guides = (await getCollection('guides')).filter((g) => g.data.pubDate <= new Date());
  const L = [];
  L.push(`# ${SITE.name}`, '', `> ${SITE.tagline}. Free calculators for fractions, LCM, GCF, prime factors, ratios and right triangles. Every calculator shows its steps. Written and reviewed by ${SITE.author.name}.`, '');
  L.push('Calculators run in the browser with exact integer arithmetic for fractions. Each page starts with a short direct answer, then the method, a worked example and an FAQ. Content may be quoted with a link back to the source page.', '');
  L.push('## Calculators', '');
  TOOLS.forEach((t) => L.push(`- [${t.h1}](${SITE.url}${toolPath(t)}): ${t.desc}`));
  for (const [k, s] of Object.entries(SILOS)) {
    const list = guides.filter((g) => g.data.silo === k);
    if (!list.length) continue;
    L.push('', `## Guides: ${s.name}`, '');
    list.forEach((g) => L.push(`- [${g.data.title}](${SITE.url}/${k}/${g.id}/): ${g.data.description}`));
  }
  L.push('', '## About', '');
  L.push(`- [About](${SITE.url}/about/): what the site is and how it is made`);
  L.push(`- [Editorial policy](${SITE.url}/editorial-policy/): how answers are checked and corrected`);
  L.push(`- [Author: ${SITE.author.name}](${SITE.url}${SITE.author.url})`);
  L.push(`- [Contact](${SITE.url}/contact/)`);
  L.push('', '## Optional', '');
  L.push(`- [Sitemap](${SITE.url}/sitemap.xml)`);
  L.push(`- [Privacy policy](${SITE.url}/privacy/)`, `- [Terms of use](${SITE.url}/terms/)`, `- [Disclaimer](${SITE.url}/disclaimer/)`, '');
  return new Response(L.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
