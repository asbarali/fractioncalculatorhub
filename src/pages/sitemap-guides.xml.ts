import { getCollection } from 'astro:content';
import { SITE } from '../data/site.js';
export const GET = async () => {
  const guides = (await getCollection('guides')).filter((g) => g.data.pubDate <= new Date());
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${guides.map((g) => `<url><loc>${SITE.url}/${g.data.silo}/${g.id}/</loc><lastmod>${(g.data.updated || g.data.pubDate).toISOString().slice(0, 10)}</lastmod><priority>0.7</priority><image:image><image:loc>${SITE.url}/images/guides/${g.id}.png</image:loc></image:image></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
