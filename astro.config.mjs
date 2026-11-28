import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Change this once the real subdomain is decided (also in src/config/site.ts).
const SITE = process.env.SITE_URL ?? 'https://plata-silvestre.rg-sistemas.com';

export default defineConfig({
  site: SITE,
  output: 'static',
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
  build: { inlineStylesheets: 'auto' },
});
