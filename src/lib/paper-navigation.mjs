/**
 * Keep ordinary browser navigation for modified clicks, files, other tabs and
 * same-document anchors. Cross-page fragments still use their native target.
 * @param {Pick<MouseEvent, 'defaultPrevented' | 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>} event
 * @param {Pick<HTMLAnchorElement, 'href' | 'target' | 'hasAttribute'>} link
 * @param {string} currentHref
 */
export function isPaperNavigation(event, link, currentHref) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if ((link.target && link.target.toLowerCase() !== '_self') || link.hasAttribute('download')) return false;

  const current = new URL(currentHref);
  const destination = new URL(link.href, current);
  if (!['http:', 'https:'].includes(destination.protocol) || destination.origin !== current.origin) return false;
  if (destination.pathname === current.pathname && destination.search === current.search) return false;
  return !/\.(?!html?$)[a-z0-9]+$/i.test(destination.pathname);
}

/**
 * Static hosts may redirect a directory URL to its trailing-slash form.
 * @param {string} requestedHref
 * @param {string} currentHref
 */
export function isSamePaperDestination(requestedHref, currentHref) {
  try {
    const requested = new URL(requestedHref);
    const current = new URL(currentHref);
    return requested.origin === current.origin && requested.search === current.search && requested.hash === current.hash &&
      requested.pathname.replace(/\/$/, '') === current.pathname.replace(/\/$/, '');
  } catch {
    return false;
  }
}
