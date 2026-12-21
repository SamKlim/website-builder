import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://insighttutors.com.au',
  server: {
    port: 4321,
    strictPort: true,
  },
  integrations: [
    react(),
  ],
});
