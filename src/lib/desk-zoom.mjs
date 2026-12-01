/**
 * @param {number} viewportWidth
 * @param {number} viewportHeight
 * @param {number} worldWidth
 * @param {number} worldHeight
 */
export function fitDeskZoom(viewportWidth, viewportHeight, worldWidth, worldHeight) {
  const padding = Math.min(32, viewportWidth / 4, viewportHeight / 4);
  const widthScale = (viewportWidth - padding * 2) / worldWidth;
  const heightScale = (viewportHeight - padding * 2) / worldHeight;
  return Math.max(1, Math.floor(100 * Math.min(1, widthScale, heightScale)));
}
