(() => {
  'use strict';

  const track = document.querySelector('.settings-tabs');
  if (!track) return;
  const buttons = [...track.querySelectorAll('[data-settings-tab]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const state = { left: 0, right: 0, vl: 0, vr: 0, energy: 0, press: 0 };
  let target;
  let initialized = false;
  let active;
  let frame = 0;
  let lastTime = 0;
  let pressed = 0;
  let trackWidth = 0;
  let direction = 1;

  function measure() {
    const selected = buttons.find(button => button.dataset.settingsTab === track.dataset.active) || buttons[0];
    const bounds = track.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const button = selected.getBoundingClientRect();
    return { left: button.left - bounds.left, right: button.right - bounds.left, width: bounds.width };
  }

  function paint() {
    track.style.setProperty('--pill-x', `${state.left.toFixed(3)}px`);
    track.style.setProperty('--pill-width', `${(state.right - state.left).toFixed(3)}px`);
    track.style.setProperty('--pill-energy', state.energy.toFixed(4));
    track.style.setProperty('--pill-press', state.press.toFixed(4));
    track.style.setProperty('--pill-direction', String(direction));
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  }

  function snap() {
    stop();
    target = measure();
    if (!target) { initialized = false; return; }
    trackWidth = target.width;
    Object.assign(state, { left: target.left, right: target.right, vl: 0, vr: 0, energy: 0, press: 0 });
    initialized = true;
    active = track.dataset.active;
    track.dataset.moving = 'false';
    paint();
  }

  function wake() {
    if (!frame && initialized) frame = requestAnimationFrame(tick);
  }

  function spring(value, velocity, destination, frequency, damping, dt) {
    const acceleration = frequency * frequency * (destination - value) - 2 * damping * frequency * velocity;
    velocity += acceleration * dt;
    return [value + velocity * dt, velocity];
  }

  function tick(time) {
    frame = 0;
    if (!target || !track.getClientRects().length) { initialized = false; return; }
    const elapsed = lastTime ? Math.min((time - lastTime) / 1000, .04) : 1 / 60;
    lastTime = time;
    // The leading edge moves first; the trailing edge catches up without scaling the labels.
    const steps = Math.ceil(elapsed / (1 / 120));
    const dt = elapsed / steps;
    for (let i = 0; i < steps; i++) {
      [state.left, state.vl] = spring(state.left, state.vl, target.left, direction < 0 ? 27 : 18, direction < 0 ? 1 : .87, dt);
      [state.right, state.vr] = spring(state.right, state.vr, target.right, direction > 0 ? 27 : 18, direction > 0 ? 1 : .87, dt);
    }
    const minimumLeft = 4;
    const maximumRight = trackWidth - 4;
    if (state.left < minimumLeft) { state.left = minimumLeft; state.vl = Math.max(0, state.vl); }
    if (state.right > maximumRight) { state.right = maximumRight; state.vr = Math.min(0, state.vr); }
    const normalWidth = target.right - target.left;
    if (state.right - state.left < normalWidth * .82) {
      const center = (state.left + state.right) / 2;
      state.left = center - normalWidth * .41;
      state.right = center + normalWidth * .41;
    }
    const speed = Math.max(Math.abs(state.vl), Math.abs(state.vr));
    const stretch = Math.abs(state.right - state.left - normalWidth) / normalWidth;
    const energy = Math.min(1, Math.max(speed / 1100, stretch * 2.4));
    state.energy += (energy - state.energy) * (1 - Math.exp(-18 * elapsed));
    state.press += (pressed - state.press) * (1 - Math.exp(-30 * elapsed));
    const settled = Math.abs(state.left - target.left) < .04 && Math.abs(state.right - target.right) < .04
      && speed < .5 && state.energy < .004 && Math.abs(state.press - pressed) < .004;
    if (settled) {
      Object.assign(state, { left: target.left, right: target.right, vl: 0, vr: 0, energy: 0, press: pressed });
      track.dataset.moving = 'false';
      lastTime = 0;
    }
    paint();
    if (!settled) wake();
  }

  function select() {
    const next = measure();
    if (!next || !initialized || reduced.matches) { snap(); return; }
    if (active === track.dataset.active) return;
    active = track.dataset.active;
    direction = Math.sign(next.left + next.right - state.left - state.right) || direction;
    target = next;
    track.dataset.moving = 'true';
    wake();
  }

  function release() {
    pressed = 0;
    if (reduced.matches) { state.press = 0; paint(); }
    else wake();
  }

  const changes = new MutationObserver(select);
  changes.observe(track, { attributes: true, attributeFilter: ['data-active'] });
  const resize = new ResizeObserver(() => {
    const width = track.getBoundingClientRect().width;
    if (!width || !initialized || Math.abs(width - trackWidth) > .1) snap();
  });
  resize.observe(track);
  track.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.target.closest('[data-settings-tab]')) return;
    pressed = 1;
    if (!reduced.matches) wake();
  }, { signal: lifetime.signal });
  track.addEventListener('keydown', event => {
    if (['Enter', ' '].includes(event.key)) { pressed = 1; if (!reduced.matches) wake(); }
  }, { signal: lifetime.signal });
  for (const event of ['pointerup', 'pointercancel', 'keyup', 'blur']) {
    window.addEventListener(event, release, { signal: lifetime.signal });
  }
  reduced.addEventListener('change', snap, { signal: lifetime.signal });
  window.addEventListener('pagehide', () => { stop(); resize.disconnect(); changes.disconnect(); lifetime.abort(); }, { once: true });
  snap();
})();
