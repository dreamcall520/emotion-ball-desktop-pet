(() => {
  'use strict';
  const ui = window.HydrationUI;
  const byId = id => document.getElementById(id);
  const widget = document.body.dataset.mode === 'widget';
  const quick = byId('quick-menu');
  const toggle = byId('widget-menu-toggle');
  // Electron's native drag regions follow paint order: keep this no-drag
  // control after the draggable card so the first mouse click reaches it.
  if (widget) quick.before(toggle);
  const close = byId('quick-menu-close');
  document.body.dataset.menuOpen = 'false';
  const cards = [...document.querySelectorAll('.widget-stage .card')];
  const recordActions = [...document.querySelectorAll('[data-record-action]')];
  let recordActionPending = false;
  const fields = Object.fromEntries([
    ['interval', [30, 60, 90, 120], 1440],
    ['goal', [0, 1000, 1500, 2000, 2500], 20000],
    ['cup', [150, 250, 350, 500], 5000]
  ].map(([kind, presets, maximum]) => [kind, {
    presets, maximum, active: false, dirty: false,
    input: byId(`${kind}-custom`), row: byId(`${kind}-custom-row`), error: byId(`${kind}-error`)
  }]));

  function setError(field, message = '') {
    field.error.textContent = message;
    field.error.hidden = !message;
    field.input.setCustomValidity(message);
    if (message) field.input.setAttribute('aria-invalid', 'true');
    else field.input.removeAttribute('aria-invalid');
  }

  function synchronize() {
    const state = ui.getState();
    if (!state) return;
    for (const card of cards) {
      const selected = card.dataset.shape === state.style && (widget || state.card);
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-hidden', String(!selected));
      card.inert = !selected;
    }
    byId('show-widget').hidden = widget || state.card;
    toggle.hidden = !widget && !state.card;
    byId('reminders-toggle').setAttribute('aria-checked', String(state.reminders));
    byId('widget-toggle').setAttribute('aria-checked', String(state.card));
    for (const label of document.querySelectorAll('[data-cup-label]')) label.textContent = `${state.cup} mL`;
    quick.querySelector('[data-menu-action="undo"]').hidden = !state.lastId;
    for (const [kind, field] of Object.entries(fields)) {
      if (!field.presets.includes(state[kind])) field.active = true;
      field.row.hidden = !field.active;
      if (!field.dirty) field.input.value = String(state[kind]);
      byId(`${kind}-select`).value = field.active ? 'custom' : String(state[kind]);
    }
    for (const button of document.querySelectorAll('[data-interval]')) button.setAttribute('aria-pressed', String(button.dataset.interval === 'custom' ? fields.interval.active : !fields.interval.active && +button.dataset.interval === state.interval));
    for (const button of document.querySelectorAll('[data-style]')) button.setAttribute('aria-pressed', String(button.dataset.style === state.style));
    for (const button of document.querySelectorAll('button[data-card-size]')) button.setAttribute('aria-pressed', String(button.dataset.cardSize === (state.cardSize || 'small')));
    const systemWidget = byId('system-widget-info');
    if (systemWidget) systemWidget.hidden = state.nativeWidgetAvailable !== true;
    const color = state.colors?.[state.style] || state.color || 'original';
    for (const button of document.querySelectorAll('[data-settings-color]')) button.setAttribute('aria-pressed', String(button.dataset.settingsColor === color));
    const disabled = ui.isBusy() || recordActionPending || state.readError;
    for (const control of document.querySelectorAll('.add, .water-color-option, #settings-restore, .setting-switch, .settings-panel select, .settings-panel input, [data-style], [data-settings-color], button[data-card-size], [data-interval], #show-widget, [data-menu-action="add"], [data-menu-action="undo"], [data-menu-action="snooze"]')) control.disabled = disabled;
    for (const button of recordActions) button.disabled = disabled || state.total <= 0 || (button.dataset.recordAction === 'undo-confirm' && !state.lastId);
    byId('try-reminder').disabled = disabled || state.bubblesEnabled === false;
    byId('try-reminder').title = state.bubblesEnabled === false ? '请先在常用设置开启互动气泡' : '通过球球气泡试一下喝水提醒';
    document.querySelector('main').setAttribute('aria-busy', String(ui.isBusy()));
  }

  function commit(kind, background = false) {
    const field = fields[kind];
    if (!field.active || !field.dirty) return Promise.resolve(true);
    const raw = field.input.value.trim();
    if (field.pending?.raw === raw) return field.pending.promise;
    const value = Number(raw);
    const minimum = kind === 'goal' ? 0 : 1;
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < minimum || value > field.maximum) {
      setError(field, `请输入 ${minimum}–${field.maximum.toLocaleString('en-US')} 的整数`);
      return Promise.resolve(false);
    }
    setError(field);
    const promise = ui.action('configure', { [kind]: value }, { background }).then(result => {
      if (!result.ok) return false;
      if (field.input.value.trim() === raw) field.dirty = false;
      synchronize();
      return true;
    }).finally(() => {
      if (field.pending?.promise === promise) field.pending = null;
    });
    field.pending = { raw, promise };
    return promise;
  }

  async function choose(kind, raw) {
    const field = fields[kind];
    if (raw === 'custom') {
      field.active = true;
      field.dirty = false;
      field.input.value = String(ui.getState()[kind]);
      setError(field);
      synchronize();
      field.input.focus({ preventScroll: true });
      field.input.select();
      return;
    }
    const result = await ui.action('configure', { [kind]: Number(raw) });
    if (result.ok) { field.active = false; field.dirty = false; setError(field); }
    synchronize();
  }

  function selectTab(tab, focus = false) {
    const track = document.querySelector('.settings-tabs');
    track.dataset.active = tab;
    for (const button of document.querySelectorAll('[data-settings-tab]')) {
      const selected = button.dataset.settingsTab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected && focus) button.focus();
    }
    for (const panel of document.querySelectorAll('[data-settings-panel]')) panel.hidden = panel.dataset.settingsPanel !== tab;
  }

  function setMenuVisible(visible) {
    const changed = document.body.dataset.menuOpen !== String(visible);
    document.body.dataset.menuOpen = String(visible);
    if (widget && changed) window.hydration?.menuVisible?.(visible)?.catch?.(() => {});
  }
  function closeMenu(restore = false) {
    quick.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    setMenuVisible(false);
    if (restore) toggle.focus({ preventScroll: true });
  }
  function openMenu() {
    synchronize();
    quick.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    setMenuVisible(true);
    close.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => quick.hidden ? openMenu() : closeMenu(true));
  close.addEventListener('click', () => closeMenu(true));
  document.addEventListener('hydration:open-menu', openMenu);
  document.addEventListener('hydration:close-menu', () => closeMenu());
  window.addEventListener('pagehide', () => closeMenu(), { once: true });
  for (const card of cards) card.addEventListener('contextmenu', event => { event.preventDefault(); openMenu(); });
  quick.addEventListener('click', async event => {
    const action = event.target.closest('[data-menu-action]')?.dataset.menuAction;
    if (!action) return;
    closeMenu();
    if (action === 'settings') {
      if (widget) await ui.action('settings');
      else { selectTab('habit'); byId('settings-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    } else if (action === 'records') {
      if (widget) await ui.action('records');
      else document.dispatchEvent(new Event('hydration:open-records'));
    } else if (action === 'hide') await ui.action('close');
    else {
      const result = await ui.action(action);
      if (result.ok && action === 'snooze') ui.notice('10 分钟后再提醒');
    }
  });
  quick.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const options = [...quick.querySelectorAll('button:not([hidden]):not(:disabled)')];
    if (!options.length) return;
    event.preventDefault();
    const index = options.indexOf(document.activeElement);
    options[event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
  });
  document.addEventListener('pointerdown', event => { if (!quick.hidden && !quick.contains(event.target) && !toggle.contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !quick.hidden) { event.preventDefault(); closeMenu(true); } });

  byId('reminders-toggle').addEventListener('click', () => ui.action('configure', { reminders: !ui.getState().reminders }));
  byId('widget-toggle').addEventListener('click', () => ui.action('configure', { card: !ui.getState().card }));
  byId('show-widget').addEventListener('click', () => ui.action('configure', { card: true }));
  byId('try-reminder').addEventListener('click', async () => { const result = await ui.action('try-reminder'); if (result.ok) ui.notice('已向球球发送提醒'); });
  for (const button of recordActions) button.addEventListener('click', async () => {
    const state = ui.getState();
    const action = button.dataset.recordAction;
    if (widget || recordActionPending || ui.isBusy() || !state || state.readError || state.total <= 0 || (action === 'undo-confirm' && !state.lastId)) return;
    recordActionPending = true;
    synchronize();
    try {
      const result = await ui.action(action);
      if (result.ok) ui.notice(action === 'undo-confirm' ? '已撤销上一杯' : '已清空今日记录');
    } finally {
      recordActionPending = false;
      synchronize();
    }
  });
  byId('settings-restore').addEventListener('pointerdown', event => event.preventDefault());
  byId('settings-restore').addEventListener('click', async () => {
    const result = await ui.action('reset-preferences');
    if (!result.ok) return;
    for (const field of Object.values(fields)) { field.dirty = false; field.active = false; setError(field); }
    synchronize();
    ui.notice('已恢复默认设置，喝水记录保留');
  });
  for (const [kind, field] of Object.entries(fields)) {
    byId(`${kind}-select`).addEventListener('change', event => choose(kind, event.target.value));
    field.input.addEventListener('input', () => { field.dirty = true; setError(field); });
    field.input.addEventListener('blur', () => { if (field.active && field.dirty) void commit(kind, true); });
    field.input.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); void commit(kind); }
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopPropagation();
        field.dirty = false;
        field.active = !field.presets.includes(ui.getState()[kind]);
        setError(field); synchronize();
        (field.active ? field.input : byId(`${kind}-select`)).focus({ preventScroll: true });
      }
    });
  }
  for (const button of document.querySelectorAll('[data-interval]')) button.addEventListener('click', () => choose('interval', button.dataset.interval));
  for (const button of document.querySelectorAll('[data-style]')) button.addEventListener('click', () => ui.action('configure', { style: button.dataset.style }));
  for (const button of document.querySelectorAll('button[data-card-size]')) button.addEventListener('click', () => {
    if (quick.contains(button)) closeMenu();
    void ui.action('configure', { cardSize: button.dataset.cardSize });
  });
  for (const button of document.querySelectorAll('[data-settings-color]')) button.addEventListener('click', () => ui.action('configure', { color: button.dataset.settingsColor }));
  for (const button of document.querySelectorAll('[data-settings-tab]')) {
    button.addEventListener('click', () => selectTab(button.dataset.settingsTab));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      selectTab(event.key === 'Home' ? 'habit' : event.key === 'End' ? 'widget' : button.dataset.settingsTab === 'habit' ? 'widget' : 'habit', true);
    });
  }
  ui.onState(synchronize);
  document.addEventListener('hydration:busy', synchronize);
  selectTab('habit');
})();
