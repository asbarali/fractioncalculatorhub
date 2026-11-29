import { SITE, SILOS } from '../data/site.js';
import { TOOLS, toolPath } from '../data/tools.js';
export const GET = () => {
  const lm = SITE.lastReviewed;
  const urls = [
    ['/', '1.0'],
    ...Object.keys(SILOS).map((s) => [`/${s}/`, '0.8']),
    ['/guides/', '0.8'],
    ...TOOLS.filter((t) => t.slug).map((t) => [toolPath(t), '0.9']),
    ['/about/', '0.4'], ['/editorial-policy/', '0.3'], ['/author/john-j-porche/', '0.4'], ['/contact/', '0.3'],
    ['/disclaimer/', '0.2'], ['/terms/', '0.2'], ['/privacy/', '0.2'],
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `<url><loc>${SITE.url}${u}</loc><lastmod>${lm}</lastmod><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
