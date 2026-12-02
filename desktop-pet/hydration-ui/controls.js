(() => {
  'use strict';

  const palettes = [
    { id: 'original', name: '原色' },
    { id: 'blue', name: '晴空蓝', colors: ['#b4e4f4', '#78bddf', '#558bbf'], foam: '#e9faff' },
    { id: 'mint', name: '青薄荷', colors: ['#c1e8df', '#83c2b4', '#55998e'], foam: '#edfff8' },
    { id: 'violet', name: '雾紫', colors: ['#dfd6f3', '#b4a0df', '#8877bb'], foam: '#f8f3ff' },
    { id: 'peach', name: '蜜桃', colors: ['#f6d8cc', '#eab6aa', '#cb8a89'], foam: '#fff6ed' }
  ];
  const originalColors = {
    panel: ['var(--full-water-start, #c4e9f9)', 'var(--full-water-end, #a8bfee)'],
    ball: ['#96daf4', '#4978bf'],
    drop: ['#b0e7f6', '#4b85bf'],
    glass: ['#b3e8fa', '#558cb8'],
    whale: ['#b3dfe8', '#568ba8'],
    sprout: ['#c9e8d9', '#6f9f94']
  };
  const properties = ['--water-start', '--water-middle', '--water-end', '--water-foam-color'];
  let opened = null;

  function closePalette(restoreFocus = false) {
    if (!opened) return;
    const { trigger, panel } = opened;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    opened = null;
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  for (const [index, card] of [...document.querySelectorAll('.card')].entries()) {
    const header = card.querySelector('header');
    const title = header?.querySelector('h2');
    const goal = card.querySelector('.goal');
    if (!header || !title || header.querySelector('.card-heading')) continue;
    if (card.dataset.shape === 'panel') {
      const empty = document.createElement('div');
      empty.className = 'water-empty-state';
      empty.hidden = true;
      empty.innerHTML = '<svg viewBox="0 0 72 55" aria-hidden="true"><ellipse cx="36" cy="46" rx="27" ry="4.5"/><ellipse cx="36" cy="46" rx="17" ry="2.4"/><path d="M36 4C33 11 24 20 24 28a12 12 0 0 0 24 0C48 20 39 11 36 4Z"/><path d="M30 23q-3 5-1 9"/></svg><p>从第一杯开始</p>';
      card.append(empty);
    }
    const defaults = originalColors[card.dataset.shape] || originalColors.ball;
    card.style.setProperty('--original-water-start', defaults[0]);
    card.style.setProperty('--original-water-end', defaults[1]);
    const heading = document.createElement('div');
    heading.className = 'card-heading';
    title.before(heading);
    heading.append(title);
    const separator = document.createElement('span');
    separator.className = 'header-divider';
    separator.setAttribute('aria-hidden', 'true');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'water-color-trigger';
    trigger.title = '更换水色';
    trigger.setAttribute('aria-label', '更换水色，当前原色');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    const dot = document.createElement('span');
    dot.className = 'current-water-color';
    dot.setAttribute('aria-hidden', 'true');
    dot.innerHTML = `<svg viewBox="0 0 24 29" aria-hidden="true">
      <defs><radialGradient id="water-drop-fill-${index}" cx="29%" cy="32%" r="78%">
        <stop offset="0%" stop-color="#f4fcff"/>
        <stop offset="25%" stop-color="var(--water-start, var(--original-water-start))"/>
        <stop offset="65%" stop-color="var(--water-middle, var(--original-water-end))"/>
        <stop offset="100%" stop-color="var(--water-end, var(--original-water-end))"/>
      </radialGradient></defs>
      <path d="M12 1.5 C10.3 5.3 3.5 12 3.5 17.4 A8.5 8.5 0 0 0 20.5 17.4 C20.5 12 13.7 5.3 12 1.5Z" fill="url(#water-drop-fill-${index})" stroke="#ffffff70" stroke-width=".7"/>
      <path d="M8.2 11.7 Q5.6 15 6.5 18" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".68"/>
    </svg>`;
    trigger.append(dot);
    const panel = document.createElement('div');
    panel.className = 'water-palette';
    panel.id = `water-palette-${index}`;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '选择水色');
    panel.hidden = true;
    trigger.setAttribute('aria-controls', panel.id);
    if (goal) {
      goal.classList.add('header-goal');
      goal.textContent = '目标 2 L';
      goal.title = '每日目标 2,000 mL';
      heading.prepend(trigger);
      heading.append(separator, goal, panel);
    } else {
      heading.prepend(trigger);
      heading.append(separator, panel);
    }
    const add = header.querySelector('.add');
    if (add) {
      add.replaceChildren();
      for (const [tag, className, text] of [['span','add-symbol','+'],['span','add-quantity','250'],['small','','mL']]) {
        const part = document.createElement(tag);
        part.className = className;
        part.textContent = text;
        add.append(part);
      }
    }

    for (const palette of palettes) {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'water-color-option';
      option.dataset.palette = palette.id;
      option.title = palette.name;
      option.setAttribute('aria-label', palette.name);
      option.setAttribute('aria-pressed', String(palette.id === 'original'));
      option.style.setProperty('--option-start', palette.colors?.[0] || defaults[0]);
      option.style.setProperty('--option-end', palette.colors?.[2] || defaults[1]);
      option.addEventListener('click', async () => {
        const result = await window.HydrationUI.action('configure', { color: palette.id });
        if (result.ok) closePalette(true);
      });
      panel.append(option);
    }

    trigger.addEventListener('click', () => {
      const wasOpen = opened?.trigger === trigger;
      closePalette();
      if (wasOpen) return;
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      opened = { trigger, panel, heading };
      panel.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    });
    panel.addEventListener('keydown', event => {
      const options = [...panel.querySelectorAll('button')];
      const position = options.indexOf(document.activeElement);
      let next;
      if (event.key === 'ArrowRight') next = (position + 1) % options.length;
      if (event.key === 'ArrowLeft') next = (position - 1 + options.length) % options.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = options.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        options[next].focus();
      }
    });
  }


  function applyState(state) {
    for (const card of document.querySelectorAll('.card')) {
      const compact = state.cardSize !== 'large';
      card.classList.toggle('compact-card', compact);
      card.classList.toggle('is-empty', card.dataset.shape === 'panel' && !state.readError && state.total === 0);
      const empty = card.querySelector('.water-empty-state');
      if (empty) empty.hidden = state.readError || state.total !== 0;
      const goal = card.querySelector('.goal');
      const heading = card.querySelector('.card-heading');
      const reading = card.querySelector('.reading');
      if (goal && heading && reading) {
        goal.classList.toggle('header-goal', !compact);
        const container = compact ? reading : heading;
        if (goal.parentElement !== container) {
          if (compact) container.append(goal);
          else heading.insertBefore(goal, heading.querySelector('.water-palette'));
        }
        heading.querySelector('.header-divider').hidden = compact;
      }
      const palette = palettes.find(item => item.id === state.colors?.[card.dataset.shape]) || palettes[0];
      properties.forEach(property => card.style.removeProperty(property));
      if (palette.colors) {
        palette.colors.forEach((color, offset) => card.style.setProperty(properties[offset], color));
        card.style.setProperty('--water-foam-color', palette.foam);
      }
      card.dataset.waterColor = palette.id;
      for (const item of card.querySelectorAll('[data-palette]')) item.setAttribute('aria-pressed', String(item.dataset.palette === palette.id));
      card.querySelector('.water-color-trigger').setAttribute('aria-label', `更换水色，当前${palette.name}`);
    }
  }

  function synchronizeSamples(state) {
    if (!state) return;
    const selectedCard = [...document.querySelectorAll('.card')].find(card => card.dataset.shape === state.style);
    if (selectedCard) {
      const original = getComputedStyle(selectedCard);
      const defaults = ['--original-water-start', '--original-water-end'].map(property => original.getPropertyValue(property).trim());
      for (const palette of palettes) {
        const sample = document.querySelector(`[data-settings-color="${palette.id}"] .color-sample`);
        const colors = palette.colors || defaults;
        if (sample) sample.style.backgroundImage = `linear-gradient(145deg, ${colors[0]}, ${colors[colors.length - 1]})`;
      }
    }
  }
  window.HydrationUI.onState(applyState);
  // Gallery applies each card's light/dark class in its state listener. Resolve
  // the original swatch after all listeners, so a theme change cannot lag.
  document.addEventListener('hydration:state', event => synchronizeSamples(event.detail));
  if (document.readyState === 'complete') synchronizeSamples(window.HydrationUI.getState());
  else document.addEventListener('DOMContentLoaded', () => synchronizeSamples(window.HydrationUI.getState()), { once: true });

  document.addEventListener('pointerdown', event => {
    if (opened && !opened.heading.contains(event.target)) closePalette();
  });
  document.addEventListener('focusin', event => {
    if (opened && !opened.heading.contains(event.target)) closePalette();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && opened) {
      event.preventDefault();
      closePalette(true);
    }
  });
})();
