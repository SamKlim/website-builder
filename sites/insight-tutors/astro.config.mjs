import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // Canonical origin (www); keep in step with SITE_URL in src/data/site.ts.
  site: 'https://www.insighttutors.com.au',
  // One URL per page: /subjects, never /subjects/. vercel.json redirects the slash form.
  trailingSlash: 'never',
  server: {
    port: 4321,
    strictPort: true,
  },
  integrations: [
    react(),
    // Generates sitemap-index.xml + sitemap-0.xml from the built pages at every build.
    sitemap(),
  ],
});
