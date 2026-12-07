import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://cthanhdev.dev',
  output: 'static',
  adapter: node({
    mode: 'standalone',
  }),
  integrations: [mdx()],
  markdown: {
    shikiConfig: {
      theme: 'github-light-high-contrast',
      wrap: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
