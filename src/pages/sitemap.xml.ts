import { SITE } from '../data/site.js';
export const GET = () => {
  const now = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<sitemap><loc>${SITE.url}/sitemap-pages.xml</loc><lastmod>${now}</lastmod></sitemap>\n<sitemap><loc>${SITE.url}/sitemap-guides.xml</loc><lastmod>${now}</lastmod></sitemap>\n</sitemapindex>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
