import { satteri } from '@astrojs/markdown-satteri';
import { sitePath } from './site-path.mjs';

/** @param {string} base */
export function markdownWithBase(base) {
  return satteri({
    features: { rawHtml: true },
    hastPlugins: [{
      name: 'site-markdown-urls',
      element: {
        filter: ['a', 'img'],
        visit(node, context) {
          const property = node.tagName === 'a' ? 'href' : 'src';
          const url = node.properties[property];
          if (typeof url === 'string') {
            const resolved = sitePath(url, base);
            if (resolved !== url) context.setProperty(node, property, resolved);
          }
        },
      },
    }],
  });
}
