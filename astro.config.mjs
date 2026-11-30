import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://fractioncalculatorhub.com',
  trailingSlash: 'always',
  // The only stylesheet is ~8KB, above Vite's 4KB auto-inline limit, so 'auto'
  // left it as a render-blocking /_astro/*.css request. Inline it instead.
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
});
