import { runwayPanelPose, runwayPanelPositions, runwayPoint } from './research-runway-geometry';

export function initResearchRunway(root: HTMLElement): () => void {
  const panels = [...root.querySelectorAll<HTMLElement>('[data-runway-panel]')];
  const strips = [...root.querySelectorAll<HTMLElement>('[data-runway-strip]')];
  const stopLinks = [...root.querySelectorAll<HTMLAnchorElement>('[data-runway-stop]')];
  const toggle = root.querySelector<HTMLButtonElement>('[data-runway-toggle]');
  const space = document.getElementById('research-space');
  if (!panels.length || !toggle) return () => {};

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 720px)');
  let active = false;
  let flatChosen = false;
  let positions: number[] = [];
  let panelHeights: number[] = [];
  let radius = 1800;
  let frame = 0;
  let measureFrame = 0;
  let stopped = false;
  let pointerDown = false;
  let pressFrame = 0;
  let press: { panel: HTMLElement; translate: string; scale: string; transition: string } | undefined;
  let currentStop: HTMLAnchorElement | undefined;
  const stripDistances: number[] = [];
  const panelChapters = panels.map(panel => panel.closest<HTMLElement>('[data-runway-chapter]')?.dataset.runwayChapter ?? 'overview');
  let chapterBounds: { position: number; chapter: string }[] = [];
  const stops = stopLinks.flatMap(link => {
    try {
      const target = document.getElementById(decodeURIComponent(new URL(link.href, location.href).hash.slice(1)));
      const panel = target && root.contains(target) ? panelFor(target) : null;
      const index = panel ? panels.indexOf(panel) : -1;
      return index >= 0 ? [{ link, index }] : [];
    } catch { return []; }
  });
  const eligible = () => desktop.matches && !motion.matches && CSS.supports('transform-style', 'preserve-3d');
  const nearest = () => positions.reduce((best, position, index) =>
    Math.abs(position - window.scrollY) < Math.abs(positions[best] - window.scrollY) ? index : best, 0);

  function updateTimeline() {
    if (!stops.length) return;
    const index = active ? nearest() : panels.reduce((current, panel, candidate) =>
      panel.getBoundingClientRect().top <= 130 ? candidate : current, 0);
    const selected = stops.reduce((current, stop) =>
      stop.index <= index && stop.index >= current.index ? stop : current, stops[0]);
    if (selected.link === currentStop) return;
    currentStop = selected.link;
    stopLinks.forEach(link => {
      if (link === currentStop) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function draw() {
    frame = 0;
    const scrolled = String(active && window.scrollY > Math.min(positions[1] ?? window.innerHeight * 0.5, window.innerHeight * 0.5));
    if (root.dataset.runwayScrolled !== scrolled) root.dataset.runwayScrolled = scrolled;
    updateTimeline();
    const travel = active ? Math.max(0, Math.min(1, window.scrollY / ((positions.at(-1) ?? 0) + window.innerHeight * 0.9))) : 0;
    space?.style.setProperty('--star-travel', String(travel));
    if (!active) return;
    panels.forEach((panel, index) => {
      const lift = panel.matches('figure, .research-context') ? 120 : 92;
      const pose = runwayPanelPose(window.scrollY - positions[index], radius, lift, panelHeights[index]);
      panel.style.transform = `translate3d(-50%, -50%, 0) translate3d(0, ${pose.y.toFixed(2)}px, ${pose.z.toFixed(2)}px) rotateX(${pose.angle.toFixed(2)}deg)`;
      panel.style.opacity = pose.visible ? '1' : '0';
      panel.style.pointerEvents = pose.visible ? 'auto' : 'none';
    });
    strips.forEach((strip, index) => {
      const progress = window.scrollY - stripDistances[index];
      const chapter = chapterBounds.reduce((current, boundary) =>
        progress >= boundary.position ? boundary.chapter : current, 'overview');
      if (strip.dataset.runwayChapter !== chapter) strip.dataset.runwayChapter = chapter;
    });
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function measure(preservePosition = true) {
    measureFrame = 0;
    if (!active) return;
    const anchor = preservePosition && positions.length ? nearest() : -1;
    const offset = anchor >= 0 ? window.scrollY - positions[anchor] : 0;
    radius = Math.max(1200, window.innerHeight * 2.3);
    root.style.setProperty('--runway-perspective', `${Math.max(900, window.innerHeight * 1.5)}px`);
    root.style.setProperty('--runway-width', `${Math.min(1100, window.innerWidth * 0.78)}px`);
    panelHeights = panels.map(panel => panel.offsetHeight);
    positions = runwayPanelPositions(panelHeights);
    root.style.height = `${positions.at(-1)! + window.innerHeight * 0.9}px`;
    chapterBounds = [{ position: -Infinity, chapter: 'overview' }];
    panelChapters.forEach((chapter, index) => {
      if (chapter !== chapterBounds.at(-1)!.chapter) {
        chapterBounds.push({ position: index ? (positions[index - 1] + positions[index]) / 2 : 0, chapter });
      }
    });
    if (anchor >= 0) {
      const center = positions[anchor];
      const previous = positions[anchor - 1] ?? center - window.innerHeight * 2;
      const next = positions[anchor + 1] ?? center + window.innerHeight * 2;
      const boundedOffset = Math.max((previous - center) / 2, Math.min((next - center) / 2, offset));
      const top = Math.max(0, center + boundedOffset);
      if (Math.abs(top - window.scrollY) > 0.5) window.scrollTo({ top, behavior: 'instant' });
    }
    const from = -radius * 0.32;
    const step = radius * 1.55 / strips.length;
    strips.forEach((strip, index) => {
      stripDistances[index] = from + (index + 0.5) * step;
      const start = runwayPoint(from + index * step, radius);
      const end = runwayPoint(from + (index + 1) * step, radius);
      const angle = Math.atan2(start.z - end.z, start.y - end.y) * 180 / Math.PI;
      strip.style.height = `${Math.hypot(end.y - start.y, end.z - start.z) + 1.5}px`;
      strip.style.transform = `translate3d(-50%, -50%, 0) translate3d(0, ${(start.y + end.y) / 2}px, ${(start.z + end.z) / 2}px) rotateX(${angle}deg)`;
      strip.style.setProperty('--strip-tone', `${9 + index * 0.11}%`);
    });
    draw();
  }

  function requestMeasure() {
    if (active && !measureFrame) measureFrame = requestAnimationFrame(() => measure());
    else if (!active) requestDraw();
  }

  function panelFor(target: Element) {
    const containing = target.closest<HTMLElement>('[data-runway-panel]');
    return containing ?? target.querySelector<HTMLElement>('[data-runway-panel]');
  }

  function goTo(target: Element) {
    if (!active) return;
    const panel = panelFor(target);
    const index = panel ? panels.indexOf(panel) : -1;
    if (index < 0) return;
    window.scrollTo({ top: positions[index], behavior: 'instant' });
    draw();
  }

  function followHash() {
    if (!active || !location.hash) return;
    let id: string;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (target && root.contains(target)) goTo(target);
  }

  function updateMode(preserve = true) {
    const next = eligible() && !flatChosen;
    toggle!.hidden = !eligible();
    if (next === active) { draw(); return; }
    const index = active ? nearest() : panels.reduce((best, panel, candidate) =>
      Math.abs(panel.getBoundingClientRect().top - 130) < Math.abs(panels[best].getBoundingClientRect().top - 130) ? candidate : best, 0);
    active = next;
    root.dataset.runwayActive = String(active);
    toggle!.textContent = active ? 'Flat view' : '3D view';
    toggle!.setAttribute('aria-label', active ? 'Switch to flat reading view' : 'Switch to 3D runway view');
    if (active) {
      measure(false);
      if (preserve) window.scrollTo({ top: positions[index], behavior: 'instant' });
      if (!preserve) followHash();
      draw();
    } else {
      clearPointerDown();
      root.style.removeProperty('height');
      panels.forEach(panel => {
        panel.style.removeProperty('transform');
        panel.style.removeProperty('opacity');
        panel.style.removeProperty('pointer-events');
      });
      if (preserve) window.scrollTo({ top: panels[index].getBoundingClientRect().top + window.scrollY - 130, behavior: 'instant' });
      draw();
    }
  }

  function onToggle() {
    flatChosen = !flatChosen;
    updateMode();
  }

  function onMediaChange() { updateMode(); }

  function releasePress() {
    cancelAnimationFrame(pressFrame);
    pressFrame = 0;
    if (!press) return;
    for (const property of ['translate', 'scale', 'transition'] as const) {
      if (press[property]) press.panel.style.setProperty(property, press[property]);
      else press.panel.style.removeProperty(property);
    }
    press = undefined;
  }

  function onPointerDown(event: PointerEvent) {
    pointerDown = true;
    const panel = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-runway-panel]') : null;
    if (press?.panel === panel) {
      cancelAnimationFrame(pressFrame);
      pressFrame = 0;
      return;
    }
    releasePress();
    if (!active || !panel || !root.contains(panel)) return;
    const computed = window.getComputedStyle(panel);
    const translate = computed.translate;
    const scale = computed.scale;
    press = { panel, translate: panel.style.translate, scale: panel.style.scale, transition: panel.style.transition };
    // Pin the interpolated hover pose before focus changes the target's hit area.
    panel.style.transition = 'none';
    panel.style.translate = translate;
    panel.style.scale = scale;
  }

  function onPointerUp() {
    pointerDown = false;
    // Native click dispatch follows pointerup in the same event turn.
    if (press && !pressFrame) pressFrame = requestAnimationFrame(releasePress);
  }

  function clearPointerDown() {
    pointerDown = false;
    releasePress();
  }

  function onFocus(event: FocusEvent) {
    // Moving a clicked panel between pointerdown and pointerup cancels its native click.
    if (!active || pointerDown || !(event.target instanceof Element)) return;
    const panel = panelFor(event.target);
    if (!panel) return;
    const index = panels.indexOf(panel);
    // Keyboard traversal can reach every real link, including panels beyond the camera.
    if (index >= 0 && Math.abs(positions[index] - window.scrollY) > 260) goTo(panel);
  }

  function onClick(event: MouseEvent) {
    if (!active || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    let target: HTMLElement | null;
    try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch { return; }
    if (!target || !root.contains(target)) return;
    const panel = panelFor(target);
    if (!panel) return;
    event.preventDefault();
    history.pushState(null, '', url.hash);
    goTo(panel);
    if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
    panel.focus({ preventScroll: true });
  }

  const observer = new ResizeObserver(requestMeasure);
  panels.forEach(panel => observer.observe(panel));
  toggle.addEventListener('click', onToggle);
  root.addEventListener('pointerdown', onPointerDown, true);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('click', onClick);
  root.addEventListener('load', requestMeasure, true);
  window.addEventListener('scroll', requestDraw, { passive: true });
  window.addEventListener('resize', requestMeasure, { passive: true });
  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  window.addEventListener('pointerup', onPointerUp, true);
  window.addEventListener('pointercancel', clearPointerDown, true);
  window.addEventListener('keydown', clearPointerDown, true);
  motion.addEventListener('change', onMediaChange);
  desktop.addEventListener('change', onMediaChange);
  void document.fonts?.ready.then(() => { if (!stopped) requestMeasure(); });
  updateMode(false);

  return () => {
    stopped = true;
    observer.disconnect();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(measureFrame);
    releasePress();
    space?.style.removeProperty('--star-travel');
    toggle.removeEventListener('click', onToggle);
    root.removeEventListener('pointerdown', onPointerDown, true);
    root.removeEventListener('focusin', onFocus);
    root.removeEventListener('click', onClick);
    root.removeEventListener('load', requestMeasure, true);
    window.removeEventListener('scroll', requestDraw);
    window.removeEventListener('resize', requestMeasure);
    window.removeEventListener('hashchange', followHash);
    window.removeEventListener('popstate', followHash);
    window.removeEventListener('pointerup', onPointerUp, true);
    window.removeEventListener('pointercancel', clearPointerDown, true);
    window.removeEventListener('keydown', clearPointerDown, true);
    motion.removeEventListener('change', onMediaChange);
    desktop.removeEventListener('change', onMediaChange);
  };
}
