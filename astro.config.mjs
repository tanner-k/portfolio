// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';
import { markdownWithBase } from './src/lib/site-markdown.mjs';
import { sitePath } from './src/lib/site-path.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://tanner-k.github.io',
  base: '/portfolio',
  integrations: [sitemap(), {
    name: 'site-base-urls',
    hooks: {
      'astro:config:setup': ({ config, updateConfig }) => {
        updateConfig({
          markdown: { processor: markdownWithBase(config.base) },
          redirects: {
            '/work': sitePath('/projects/', config.base),
            '/client-work': sitePath('/professional/', config.base),
            '/writing': sitePath('/research/', config.base),
          },
        });
      },
    },
  }],
  vite: {
    plugins: [tailwindcss()]
  }
});
