import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

const isVercel = Boolean(process.env.VERCEL);

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://cthanhdev.vercel.app',
  output: 'static',
  adapter: isVercel ? vercel() : node({ mode: 'standalone' }),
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
