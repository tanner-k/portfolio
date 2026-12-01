// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';
import { markdownWithBase } from './src/lib/site-markdown.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://tanner-k.github.io',
  base: '/portfolio',
  integrations: [sitemap(), {
    name: 'site-markdown-urls',
    hooks: {
      'astro:config:setup': ({ config, updateConfig }) => {
        updateConfig({ markdown: { processor: markdownWithBase(config.base) } });
      },
    },
  }],
  vite: {
    plugins: [tailwindcss()]
  }
});
