// Cloudflare Pages serves dist/404.html for unknown URLs. Also make /404/ resolve to the same page
// (the 404 page's canonical is /404/, noindex), so the path is never a missing folder.
import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve('dist');
const src = path.join(dist, '404.html');
if (!fs.existsSync(src)) { console.error('dist/404.html missing'); process.exit(1); }
fs.mkdirSync(path.join(dist, '404'), { recursive: true });
fs.copyFileSync(src, path.join(dist, '404', 'index.html'));
console.log('post-build: dist/404/index.html created from 404.html');
