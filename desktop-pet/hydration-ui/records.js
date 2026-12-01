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
  let previousToday = null;
  let seeded = false;
  let pendingAutomaticDate = null;
  let summaryVisible = false;
  let stopped = false;
  let celebrationDate = null;
  let celebrationTimer = null;
  const automaticDays = new Set();
  const celebrationAnimations = new Set();
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const achievedBadge = byId('records-goal-achieved');
  const celebration = byId('records-celebration');

  function stopCelebration() {
    clearTimeout(celebrationTimer);
    celebrationTimer = null;
    for (const animation of celebrationAnimations) animation.cancel();
    celebrationAnimations.clear();
    celebration.replaceChildren();
    celebrationDate = null;
  }

  function celebrate() {
    stopCelebration();
    const day = selectedDay();
    if (stopped || !day?.goal || totalFor(day) < day.goal || panel.hidden || document.hidden || !summaryVisible) return false;
    byId('records-celebration-announcement').textContent = `${longDate(day.date)}饮水小目标达成啦。`;
    if (motionPreference.matches) return true;
    const badge = achievedBadge.getBoundingClientRect();
    const bounds = celebration.getBoundingClientRect();
    if (!badge.width || !bounds.width) return false;
    celebrationDate = day.date;
    const centerX = Math.max(40, Math.min(bounds.width - 40, badge.left + badge.width / 2 - bounds.left));
    const centerY = badge.top + badge.height / 2 - bounds.top;
    const dark = document.body.dataset.appearance === 'dark';
    const colors = dark ? ['#b2d6f1', '#d6c9e9', '#b6d7cf', '#e6cc9f']
      : ['#7ba7d1', '#b4a9ce', '#88b8ad', '#c7a471'];
    const animate = (node, frames, options) => {
      celebration.append(node);
      const animation = node.animate(frames, { fill: 'both', ...options });
      celebrationAnimations.add(animation);
    };
    const launch = document.createElement('span');
    launch.className = 'record-spark-launch';
    animate(launch, [
      { offset: 0, transform: `translate(${centerX}px, ${centerY + 8}px) scaleY(.25)`, opacity: 0 },
      { offset: .3, opacity: .8 },
      { offset: .8, transform: `translate(${centerX}px, ${centerY - 28}px) scaleY(1)`, opacity: .75 },
      { offset: 1, transform: `translate(${centerX}px, ${centerY - 32}px) scaleY(.2)`, opacity: 0 }
    ], { duration: 280, easing: 'cubic-bezier(.2,.6,.3,1)' });
    const ring = document.createElement('span');
    ring.className = 'record-spark-ring';
    animate(ring, [
      { transform: `translate(${centerX}px, ${centerY}px) scale(.4)`, opacity: .5 },
      { transform: `translate(${centerX}px, ${centerY}px) scale(2.4)`, opacity: 0 }
    ], { duration: 720, delay: 180, easing: 'cubic-bezier(.16,1,.3,1)' });
    // A fine launch, staggered blooms and softly falling embers stay local.
    for (let burst = 0; burst < 3; burst++) {
      const x = centerX + (burst - 1) * 35;
      const y = centerY - (burst === 1 ? 36 : 18);
      const delay = 180 + burst * 140;
      const glow = document.createElement('span');
      glow.className = 'record-spark-glow';
      animate(glow, [
        { offset: 0, transform: `translate(${x}px, ${y}px) scale(.2)`, opacity: 0 },
        { offset: .2, transform: `translate(${x}px, ${y}px) scale(1)`, opacity: .65 },
        { offset: 1, transform: `translate(${x}px, ${y}px) scale(2.4)`, opacity: 0 }
      ], { duration: 580, delay, easing: 'ease-out' });
      for (let index = 0; index < 18; index++) {
        const angle = index / 18 * Math.PI * 2 + burst * .3;
        const radius = 26 + index % 5 * 6;
        const dx = Math.cos(angle) * radius;
        const dy = Math.sin(angle) * radius;
        const spark = document.createElement('span');
        spark.className = `record-spark${index % 6 === 0 ? ' is-glint' : index % 2 === 0 ? ' is-streak' : ''}`;
        spark.style.setProperty('--spark-color', colors[(index + burst) % colors.length]);
        animate(spark, [
          { offset: 0, transform: `translate(${x}px, ${y}px) scale(.2) rotate(${angle - Math.PI / 2}rad)`, opacity: 0 },
          { offset: .06, opacity: .95 },
          { offset: .36, transform: `translate(${x + dx}px, ${y + dy}px) scale(1) rotate(${angle - Math.PI / 2}rad)`, opacity: .85 },
          { offset: .72, transform: `translate(${x + dx * 1.13}px, ${y + dy + 12}px) scale(.65) rotate(${angle}rad)`, opacity: .35 },
          { offset: 1, transform: `translate(${x + dx * 1.2}px, ${y + dy + 30}px) scale(.15) rotate(${angle + .5}rad)`, opacity: 0 }
        ], { duration: 1140 + index % 3 * 80, delay: delay + index % 2 * 18, easing: 'cubic-bezier(.18,.65,.35,1)' });
      }
    }
    celebrationTimer = setTimeout(stopCelebration, 1900);
    return true;
  }

  function playAutomaticCelebration() {
    if (pendingAutomaticDate !== todayDate || selectedDate !== todayDate || automaticDays.has(todayDate)) return;
    if (celebrate()) {
      automaticDays.add(todayDate);
      pendingAutomaticDate = null;
    }
  }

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
    byId('records-day-amount').parentElement.dataset.long = String(amount >= 100000);
    byId('records-day-goal').textContent = day.goal == null ? '未记录' : day.goal ? `${formatAmount(day.goal)} mL` : '未设置';
    const achieved = Boolean(day.goal && amount >= day.goal);
    achievedBadge.hidden = !achieved;
    achievedBadge.setAttribute('aria-label', `${longDate(day.date)}已达目标，点击庆祝`);
    achievedBadge.title = '点击庆祝一下';
    byId('records-day-status').textContent = !day.entries.length ? '暂无记录' : day.goal && !achieved ? `还差 ${formatAmount(day.goal - amount)} mL` : '';
    if (celebrationDate && (celebrationDate !== day.date || !achieved)) stopCelebration();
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
    byId('records-entry-count').textContent = `${formatAmount(day.entries.length)} 条`;
    listBody.scrollTop = previousScroll;
    detailKey = nextDetailKey;
    playAutomaticCelebration();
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
  achievedBadge.addEventListener('click', () => {
    if (celebrate() && selectedDate === todayDate) {
      automaticDays.add(todayDate);
      pendingAutomaticDate = null;
    }
  });
  const unsubscribe = ui.onState(state => {
    const today = state.days.find(day => day.date === state.day);
    const nextToday = !state.readError && today ? {
      date: state.day, goal: today.goal, total: totalFor(today), count: today.entries.length
    } : null;
    const crossed = nextToday?.goal > 0 && previousToday?.date === nextToday.date &&
      previousToday.goal === nextToday.goal && previousToday.total < nextToday.goal &&
      nextToday.total >= nextToday.goal && nextToday.count > previousToday.count && !automaticDays.has(nextToday.date);
    const achieved = nextToday?.goal > 0 && nextToday.total >= nextToday.goal;
    const firstAchievedSnapshot = !seeded && achieved;
    const arrivedAchievedDay = achieved && previousToday && previousToday.date !== nextToday.date;
    if (!nextToday || pendingAutomaticDate && (pendingAutomaticDate !== nextToday.date || !achieved ||
        previousToday?.date === nextToday.date && previousToday.goal !== nextToday.goal)) pendingAutomaticDate = null;
    // An initial achieved day or a genuine added-cup crossing waits until this
    // day's summary is visible. Goal edits and read-error recovery do not queue.
    if (crossed || firstAchievedSnapshot || arrivedAchievedDay) pendingAutomaticDate = nextToday.date;
    if (nextToday) seeded = true;
    previousToday = nextToday;
    const followToday = selectedDate === null || selectedDate === todayDate;
    todayDate = state.day;
    days = state.days;
    if (followToday) selectedDate = todayDate;
    panel.hidden = Boolean(state.readError);
    if (state.readError) stopCelebration();
    if (!state.readError) renderChart();
    if (pendingOpen && !state.readError && days.length) openRecords();
  });
  const resize = new ResizeObserver(() => {
    const width = panel.getBoundingClientRect().width;
    if (!panel.hidden && width > 0 && Math.abs(width - chartWidth) > .5) renderChart();
  });
  resize.observe(panel);
  const visibility = new IntersectionObserver(entries => {
    summaryVisible = entries[0]?.isIntersecting === true && entries[0].intersectionRatio >= .8;
    if (!summaryVisible) stopCelebration();
    else playAutomaticCelebration();
  }, { threshold: .8 });
  visibility.observe(achievedBadge);
  const onVisibilityChange = () => { if (document.hidden) stopCelebration(); else playAutomaticCelebration(); };
  document.addEventListener('visibilitychange', onVisibilityChange);
  motionPreference.addEventListener('change', stopCelebration);
  window.addEventListener('pagehide', () => {
    stopped = true;
    stopCelebration();
    unsubscribe();
    resize.disconnect();
    visibility.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    motionPreference.removeEventListener('change', stopCelebration);
  }, { once: true });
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
