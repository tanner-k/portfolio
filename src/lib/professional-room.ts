// One panorama moves with the lamp, file links and drawers. Only this section
// contributes travel distance, so the client list and footer scroll normally.
function setupCamera(track: HTMLElement) {
  const stage = track.querySelector<HTMLElement>('.room-stage')!;
  const travel = track.querySelector<HTMLButtonElement>('.travel')!;
  const cabinet = track.querySelector<HTMLElement>('.cabinet')!;
  const objects = track.querySelectorAll<HTMLElement>('.desk, .lamp');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let start = 0;
  let distance = 0;
  let progress = 0;
  let frame = 0;

  function update() {
    frame = 0;
    if (!distance || track.hidden) return;
    const fraction = Math.max(0, Math.min(1, (scrollY - start) / distance));
    if (progress === fraction) return;
    progress = fraction;

    // Blend linear travel and smoothstep for a gentle start and finish.
    const pan = fraction * (0.35 + 0.65 * fraction * (3 - 2 * fraction));
    stage.style.setProperty('--camera-x', (pan * 100).toFixed(3) + '%');
    stage.style.setProperty('--offset', String(fraction));
    const atCabinet = fraction >= 0.5;
    if (atCabinet !== stage.classList.contains('by-cabinet')) {
      stage.classList.toggle('by-cabinet', atCabinet);
      travel.querySelector('span')!.textContent = atCabinet
        ? 'Back to Strider files'
        : 'Experience & education';
    }
    // Avoid tab stops outside the visible part of the room.
    cabinet.inert = pan < 0.22;
    objects.forEach((object) => {
      object.inert = pan > 0.88;
    });
  }

  function measure(restore = false) {
    if (track.hidden) return;
    const wasPanning = distance > 0;
    const inRoom = scrollY <= start + distance + 1;
    start = track.getBoundingClientRect().top + scrollY;
    // CSS adds travel only for the panorama. Hold the last view for the final quarter.
    distance = (track.offsetHeight - stage.offsetHeight) * 0.75;
    if (!distance) {
      cabinet.inert = false;
      objects.forEach((object) => {
        object.inert = false;
      });
      if (restore || (wasPanning && inRoom)) window.scrollTo(0, start);
      return;
    }
    if (restore || (inRoom && (!wasPanning || progress === 1))) {
      window.scrollTo(0, start + progress * distance);
    }
    progress = -1;
    update();
  }

  travel.addEventListener('click', (event) => {
    const back = progress >= 0.5;
    const keyboard = event.detail === 0;
    window.scrollTo({ top: start + (back ? 0 : distance), behavior: keyboard ? 'instant' : 'smooth' });
    if (keyboard) {
      update();
      track.querySelector<HTMLElement>(back ? '.case' : '.drawer')!.focus({ preventScroll: true });
    }
  });

  track.addEventListener('focusin', (event) => {
    const target = event.target;
    if (!distance || !(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    if (target.closest('.cabinet') && progress < 0.98) window.scrollTo(0, start + distance);
    else if (target.closest('.desk,.lamp,.case') && progress > 0.02) window.scrollTo(0, start);
    update();
  });
  window.addEventListener(
    'scroll',
    () => {
      if (distance && !frame && !track.hidden) frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
  window.addEventListener('resize', () => measure());
  window.addEventListener('pageshow', () => measure());
  reduce.addEventListener('change', () => measure());
  measure();
  return () => measure(true);
}

export function setupProfessionalRoom(room: HTMLElement) {
  const view = document.querySelector<HTMLButtonElement>('[data-room-toggle]')!;
  const track = room.querySelector<HTMLElement>('.room-track')!;
  const reader = room.querySelector<HTMLElement>('.room-files')!;
  const lamp = room.querySelector<HTMLButtonElement>('.lamp')!;
  const dialog = room.querySelector<HTMLDialogElement>('.room-dialog')!;
  const close = dialog.querySelector('button')!;
  const restoreCamera = setupCamera(track);
  const links = room.querySelectorAll<HTMLAnchorElement>('[data-file-link]');

  lamp.hidden = false;
  lamp.addEventListener('click', () => {
    const off = room.classList.toggle('unlit');
    lamp.setAttribute('aria-checked', String(!off));
    lamp.querySelector('span')!.textContent = off ? 'Turn lamp on' : 'Turn lamp off';
  });

  // Without dialog support, the five links still reach the complete text below.
  if (!dialog.showModal) return;
  view.hidden = false;
  function setReading(reading: boolean) {
    track.hidden = reading;
    reader.hidden = !reading;
    view.querySelector('span')!.textContent = reading ? 'Desk view' : 'Reading view';
  }
  function readFragment() {
    const file = document.getElementById(location.hash.slice(1));
    if (!file || !reader.contains(file)) return;
    setReading(true);
    file.scrollIntoView();
  }
  setReading(false);
  readFragment();
  window.addEventListener('hashchange', readFragment);
  view.addEventListener('click', () => {
    setReading(reader.hasAttribute('hidden'));
    if (track.hidden) {
      room.scrollIntoView();
    } else {
      if (reader.contains(document.getElementById(location.hash.slice(1)))) {
        history.replaceState(history.state, '', location.pathname + location.search);
      }
      restoreCamera();
    }
  });

  // Move the actual file, including the live record demonstration, into the
  // dialog. Restore its place in the reading order when the dialog closes.
  links.forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || dialog.open) return;
      const file = document.getElementById(link.hash.slice(1));
      if (!file || !reader.contains(file)) return;
      event.preventDefault();
      const place = document.createComment('open file');
      const drawer = link.classList.contains('drawer');
      const origin = link.getBoundingClientRect();
      dialog.style.setProperty('--x', origin.left + origin.width / 2 - innerWidth / 2 + 'px');
      dialog.style.setProperty('--y', origin.top + origin.height / 2 - innerHeight / 2 + 'px');
      dialog.classList.toggle('from-drawer', drawer);
      link.classList.add('pulled');
      close.textContent = drawer ? '← Back to cabinet' : '← Back to desk';
      dialog.querySelector('.dialogbar span')!.textContent = link.querySelector(
        drawer ? '.plate' : '.file-name',
      )!.textContent;
      file.replaceWith(place);
      dialog.append(file);
      dialog.setAttribute('aria-labelledby', file.id + '-title');
      dialog.addEventListener(
        'close',
        () => {
          place.replaceWith(file);
          dialog.removeAttribute('aria-labelledby');
          link.classList.remove('pulled');
          link.focus({ preventScroll: true });
        },
        { once: true },
      );
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      dialog.close();
    }
  });
}
