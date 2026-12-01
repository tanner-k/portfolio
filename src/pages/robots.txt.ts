import type { APIRoute } from 'astro';
import { sitePath } from '../lib/site-path.mjs';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Set the production site URL before generating robots.txt.');
  const sitemapURL = new URL(sitePath('/sitemap-index.xml'), site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemapURL.href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
