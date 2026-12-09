/**
 * Resolve a site-root path against the configured deployment base.
 * @param {string} url
 * @param {string} [base]
 */
export function sitePath(url, base = import.meta.env.BASE_URL) {
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  return `${base.replace(/\/$/, '')}${url}`;
}
