(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const panel = byId('records-panel');
  const ui = window.HydrationUI;
  if (!panel || document.body.dataset.mode === 'widget') return;
  const inline = true;
  const bars = byId('records-bars');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const formatAmount = value => value.toLocaleString('en-US');
  const totalFor = day => day.entries.reduce((sum, entry) => sum + entry.ml, 0);
  let days = [];
  let todayDate = null;
  let range = 7;
  let chartType = 'bar';
  let selectedDate = null;
  let scale = 3000;
  let chartWidth = 0;
  let pendingOpen = false;
  let detailKey = null;

  function calendar(key) {
    const [year, month, day] = key.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    return { month, day, weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getUTCDay()] };
  }

  function longDate(key) {
    const date = calendar(key);
    return `${date.month}月${date.day}日`;
  }

  const visibleDays = () => days.slice(-range);
  const selectedDay = () => days.find(day => day.date === selectedDate) || days.at(-1);

  function svgElement(tag, attributes) {
    const node = document.createElementNS(svgNamespace, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    return node;
  }

  function renderChart() {
    if (!days.length) return;
    chartWidth = panel.getBoundingClientRect().width;
    panel.dataset.chartType = chartType;
    const visible = visibleDays();
    if (!visible.some(day => day.date === selectedDate)) selectedDate = todayDate;
    const focusedDate = bars.contains(document.activeElement) ? document.activeElement.dataset.recordDate : null;
    scale = Math.max(2500, Math.ceil(Math.max(...visible.flatMap(day => [totalFor(day), day.goal || 0])) * 1.15 / 500) * 500);
    byId('records-period').textContent = `${longDate(visible[0].date)} – ${longDate(visible.at(-1).date)}`;
    for (const button of document.querySelectorAll('[data-records-range]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.recordsRange) === range));
    }
    for (const button of document.querySelectorAll('[data-records-type]')) button.setAttribute('aria-pressed', String(button.dataset.recordsType === chartType));
    byId('records-y-axis').replaceChildren(...[scale, scale / 2, 0].map(value => {
      const label = document.createElement('span');
      label.textContent = formatAmount(value);
      return label;
    }));
    const grid = byId('records-grid');
    grid.replaceChildren(...[0, 80, 159.5].map(y => svgElement('line', { x1: 0, x2: 600, y1: y, y2: y, class: 'grid-line' })));
    let goalPath = '';
    let segmentOpen = false;
    visible.forEach((day, index) => {
      if (!day.goal) { segmentOpen = false; return; }
      const left = index / visible.length * 600;
      const right = (index + 1) / visible.length * 600;
      const y = (1 - day.goal / scale) * 160;
      goalPath += `${segmentOpen ? 'L' : 'M'}${left.toFixed(2)} ${y.toFixed(2)}L${right.toFixed(2)} ${y.toFixed(2)}`;
      segmentOpen = true;
    });
    grid.append(svgElement('path', { d: goalPath, class: 'goal-line' }));
    let seriesPath = '';
    visible.forEach((day, index) => {
      const x = (index + .5) / visible.length * 600;
      const y = (1 - totalFor(day) / scale) * 160;
      seriesPath += `${index ? 'L' : 'M'}${x.toFixed(3)} ${y.toFixed(3)}`;
    });
    grid.append(svgElement('path', { d: seriesPath, class: 'record-line' }));
    bars.style.setProperty('--day-count', String(visible.length));
    bars.replaceChildren(...visible.map(day => {
      const total = totalFor(day);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'record-day';
      button.dataset.recordDate = day.date;
      button.style.setProperty('--bar-fill', `${total / scale * 100}%`);
      const label = `${longDate(day.date)}，${formatAmount(total)} 毫升${day.entries.length ? '' : '，暂无记录'}${day.goal == null ? '，未记录目标' : day.goal ? `，目标 ${formatAmount(day.goal)} 毫升` : '，未设目标'}`;
      button.setAttribute('aria-label', label);
      button.title = label;
      const water = document.createElement('span');
      water.className = total ? 'record-bar' : 'record-zero';
      button.append(water);
      const point = document.createElement('span');
      point.className = 'record-point';
      button.append(point);
      if (total === 0) {
        const zeroLabel = document.createElement('span');
        zeroLabel.className = 'record-zero-label';
        zeroLabel.textContent = '0';
        zeroLabel.setAttribute('aria-hidden', 'true');
        button.append(zeroLabel);
      }
      return button;
    }));
    const axis = byId('records-x-axis');
    const compact = document.querySelector('.records-plot').getBoundingClientRect().width < 360;
    const labelIndices = range === 7 ? visible.map((_, index) => index) : compact ? [0, 7, 14, 21, 29] : [0, 4, 9, 14, 19, 24, 29];
    axis.replaceChildren(...labelIndices.map(index => {
      const label = document.createElement('button');
      label.type = 'button';
      label.tabIndex = -1;
      const day = calendar(visible[index].date);
      label.textContent = `${day.month}/${day.day}`;
      label.dataset.axisDate = visible[index].date;
      label.setAttribute('aria-label', `查看${longDate(visible[index].date)}明细`);
      label.style.left = `clamp(18px, ${(index + .5) / visible.length * 100}%, calc(100% - 18px))`;
      return label;
    }));
    updateSelection();
    if (focusedDate) bars.querySelector(`[data-record-date="${focusedDate}"]`)?.focus({ preventScroll: true });
  }

  function updateSelection() {
    const visible = visibleDays();
    const day = selectedDay();
    const listBody = document.querySelector('.record-list-body');
    const nextDetailKey = JSON.stringify([day.date, day.entries.map(entry => [entry.id, entry.ml, entry.time, entry.at])]);
    const previousScroll = nextDetailKey === detailKey ? listBody.scrollTop : 0;
    for (const button of bars.children) {
      const selected = button.dataset.recordDate === selectedDate;
      button.setAttribute('aria-pressed', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    for (const label of byId('records-x-axis').children) {
      const selected = label.dataset.axisDate === selectedDate;
      label.classList.toggle('is-selected', selected);
      label.setAttribute('aria-pressed', String(selected));
    }
    const index = visible.findIndex(item => item.date === selectedDate);
    const amount = totalFor(day);
    const activeValue = byId('records-active-value');
    activeValue.style.left = `clamp(30px, ${(index + .5) / visible.length * 100}%, calc(100% - 30px))`;
    activeValue.style.bottom = `calc(${amount / scale * 100}% + ${chartType === 'line' || amount === 0 ? 10 : 5}px)`;
    activeValue.textContent = formatAmount(amount);
    const date = calendar(day.date);
    const weekday = document.createElement('span');
    weekday.className = 'records-weekday';
    weekday.textContent = date.weekday;
    byId('records-day-title').replaceChildren(document.createTextNode(longDate(day.date)), weekday);
    byId('records-day-amount').textContent = formatAmount(amount);
    const goal = day.goal == null ? '未记录目标' : day.goal ? `目标 ${formatAmount(day.goal)} mL` : '未设目标';
    const progress = !day.entries.length ? '暂无记录' : !day.goal ? `${day.entries.length} 杯` : amount >= day.goal ? '已达目标' : `距目标 ${formatAmount(day.goal - amount)} mL`;
    byId('records-day-status').textContent = `${goal} · ${progress}`;
    byId('records-entry-list').replaceChildren(...[...day.entries].reverse().map(entry => {
      const row = document.createElement('li');
      row.dataset.entryId = entry.id;
      const time = document.createElement('time');
      time.textContent = entry.time || '时间未记录';
      if (entry.at) time.dateTime = entry.at;
      const volume = document.createElement('span');
      volume.className = 'entry-volume';
      const value = document.createElement('span');
      value.className = 'entry-number';
      value.textContent = formatAmount(entry.ml);
      const unit = document.createElement('small');
      unit.className = 'entry-unit';
      unit.textContent = 'mL';
      volume.append(value, document.createTextNode(' '), unit);
      row.append(time, volume);
      return row;
    }));
    byId('records-empty').hidden = day.entries.length > 0;
    byId('records-list-heading').hidden = !inline && day.entries.length === 0;
    byId('records-entry-count').textContent = `共${day.entries.length}条`;
    listBody.scrollTop = previousScroll;
    detailKey = nextDetailKey;
  }

  function openRecords() {
    if (!days.length) { pendingOpen = true; return; }
    pendingOpen = false;
    if (byId('widget-menu-toggle').getAttribute('aria-expanded') === 'true') byId('widget-menu-toggle').click();
    panel.hidden = false;
    renderChart();
    requestAnimationFrame(() => {
      const top = panel.getBoundingClientRect().top + scrollY;
      if (window.parent !== window) {
        // The first data response can expand the page after the loading frame
        // was measured. Publish that height before asking its parent to scroll.
        parent.postMessage({ type: 'hydration-ui-height', height: Math.ceil(document.querySelector('main').getBoundingClientRect().height) }, '*');
        parent.postMessage({ type: 'hydration-ui-records-scroll', top }, '*');
      }
      else panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  byId('open-records').addEventListener('click', openRecords);
  document.addEventListener('hydration:open-records', openRecords);
  for (const button of document.querySelectorAll('[data-records-range]')) {
    button.addEventListener('click', () => { range = Number(button.dataset.recordsRange); renderChart(); });
  }
  for (const button of document.querySelectorAll('[data-records-type]')) {
    button.addEventListener('click', () => { chartType = button.dataset.recordsType; renderChart(); });
  }
  bars.addEventListener('click', event => {
    const button = event.target.closest('[data-record-date]');
    if (!button) return;
    selectedDate = button.dataset.recordDate;
    updateSelection();
  });
  byId('records-x-axis').addEventListener('click', event => {
    const button = event.target.closest('[data-axis-date]');
    if (!button) return;
    selectedDate = button.dataset.axisDate;
    updateSelection();
    bars.querySelector(`[data-record-date="${selectedDate}"]`).focus({ preventScroll: true });
  });
  bars.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const visible = visibleDays();
    const index = visible.findIndex(day => day.date === selectedDate);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? visible.length - 1
      : Math.min(visible.length - 1, Math.max(0, index + (event.key === 'ArrowRight' ? 1 : -1)));
    selectedDate = visible[next].date;
    updateSelection();
    bars.children[next].focus({ preventScroll: true });
  });
  ui.onState(state => {
    const followToday = selectedDate === null || selectedDate === todayDate;
    todayDate = state.day;
    days = state.days;
    if (followToday) selectedDate = todayDate;
    panel.hidden = Boolean(state.readError);
    if (!state.readError) renderChart();
    if (pendingOpen && !state.readError && days.length) openRecords();
  });
  const resize = new ResizeObserver(() => {
    const width = panel.getBoundingClientRect().width;
    if (!panel.hidden && width > 0 && Math.abs(width - chartWidth) > .5) renderChart();
  });
  resize.observe(panel);
  window.addEventListener('pagehide', () => resize.disconnect(), { once: true });
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'hydration-ui-navigate' || event.data.view !== 'records') return;
    openRecords();
  });
  window.HydrationRecords = Object.freeze({ getState: () => ({
    inline, open: !panel.hidden, range, chartType, selectedDate,
    days: visibleDays().map(day => ({ ...day, entries: day.entries.map(entry => ({ ...entry })) }))
  }) });
  if (window.parent !== window) parent.postMessage({ type: 'hydration-ui-records-ready' }, '*');
})();
