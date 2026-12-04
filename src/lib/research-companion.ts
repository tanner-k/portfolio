import { runwayPoint } from './research-runway-geometry';

export function initResearchCompanion(button: HTMLButtonElement): () => void {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowScreen = window.matchMedia('(max-width: 639px)');
  const companion = button.closest<HTMLElement>('.research-companion');
  const home = document.querySelector('[data-research-companion-home]');
  const masthead = document.querySelector('.research-masthead');
  const runway = document.querySelector<HTMLElement>('[data-research-runway]');
  const world = document.querySelector('.research-runway-world');
  let lastScroll = window.scrollY;
  let offset = 0;
  let direction: 'idle' | 'up' | 'down' = 'idle';
  let settleTimer: number | undefined;
  let gestureTimer: number | undefined;
  let stopped = false;

  const stationary = () => reducedMotion.matches || narrowScreen.matches;
  const setOffset = () => button.style.setProperty('--raccoon-offset', `${offset}px`);

  function dock() {
    if (stopped || !companion || !home || !masthead) return;
    const onSlope = runway?.dataset.runwayActive === 'true' && !stationary() && world;
    companion.dataset.onSlope = String(Boolean(onSlope));
    if (onSlope) {
      if (companion.parentElement !== world) world.append(companion);
      const radius = Math.max(1200, window.innerHeight * 2.3);
      const point = runwayPoint(radius * 0.14, radius);
      const angle = point.angle * Math.PI / 180;
      // The feet follow the same curved sheet; the button's small steps stay in its plane.
      const y = point.y - Math.sin(angle) * 6;
      const z = point.z + Math.cos(angle) * 6;
      companion.style.transform = `translate3d(-50%, calc(${y.toFixed(2)}px - 100%), ${z.toFixed(2)}px) rotateX(${(point.angle * 0.35).toFixed(2)}deg)`;
    } else {
      companion.style.removeProperty('transform');
      if (narrowScreen.matches) masthead.append(companion);
      else home.before(companion);
    }
  }

  function reset() {
    window.clearTimeout(settleTimer);
    window.clearTimeout(gestureTimer);
    settleTimer = gestureTimer = undefined;
    lastScroll = window.scrollY;
    offset = 0;
    direction = 'idle';
    button.dataset.state = 'idle';
    setOffset();
  }

  function onScroll() {
    const delta = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    if (document.hidden || stationary() || Math.abs(delta) <= 2) return;

    direction = delta > 0 ? 'down' : 'up';
    // A Home/End or anchor jump takes one small step inside the same lane.
    const step = Math.max(-8, Math.min(8, delta / 5));
    offset = Math.max(-22, Math.min(22, offset + step));
    setOffset();
    if (gestureTimer === undefined) button.dataset.state = direction;
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      settleTimer = undefined;
      direction = 'idle';
      if (gestureTimer === undefined) button.dataset.state = 'idle';
    }, 180);
  }

  function onClick() {
    if (document.hidden || gestureTimer !== undefined) return;
    button.dataset.state = stationary() ? 'hello' : 'hop';
    gestureTimer = window.setTimeout(() => {
      gestureTimer = undefined;
      button.dataset.state = direction;
    }, 600);
  }

  function onModeChange() {
    reset();
    dock();
  }

  const layoutObserver = new MutationObserver(dock);
  if (runway) layoutObserver.observe(runway, { attributes: true, attributeFilter: ['data-runway-active'] });

  function cleanup() {
    stopped = true;
    layoutObserver.disconnect();
    reset();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', dock);
    window.removeEventListener('pagehide', cleanup);
    document.removeEventListener('visibilitychange', reset);
    button.removeEventListener('click', onClick);
    reducedMotion.removeEventListener('change', onModeChange);
    narrowScreen.removeEventListener('change', onModeChange);
  }

  reset();
  dock();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', dock, { passive: true });
  window.addEventListener('pagehide', cleanup);
  document.addEventListener('visibilitychange', reset);
  button.addEventListener('click', onClick);
  reducedMotion.addEventListener('change', onModeChange);
  narrowScreen.addEventListener('change', onModeChange);
  return cleanup;
}
