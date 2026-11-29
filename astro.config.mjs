import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://fractioncalculatorhub.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  devToolbar: { enabled: false },
});
