(() => {
  'use strict';
  const actions = new Set(['add', 'undo', 'undo-confirm', 'clear-today', 'configure', 'reset-preferences', 'snooze', 'try-reminder', 'settings', 'records', 'close']);
  const validRequestId = value => Number.isSafeInteger(value) || typeof value === 'string' && value.length > 0 && value.length <= 100;
  const formatAmount = value => Number.isFinite(value) ? value.toLocaleString('en-US') : '—';
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  window.createHydrationSettingsSection = ({ api, notify, navigate, onState }) => {
    const holder = document.getElementById('hydration-settings-content');
    const content = document.getElementById('content');
    let state = null;
    let frame = null;
    let ready = false;
    let recordsReady = false;
    let pendingRecords = false;
    let pending = false;
    let common = null;
    let read = null;
    let confirmation = null;
    let confirmationTrigger = null;
    let releaseFocus = null;
    let stopped = false;

    function replyConfirmation(id, confirmed) {
      try { Promise.resolve(api.hydrationConfirmReply?.(id, confirmed)).catch(() => {}); }
      catch (_) { /* A closing settings window may already have lost its bridge. */ }
    }
    function restoreConfirmationFocus(trigger) {
      releaseFocus?.();
      releaseFocus = null;
      if (stopped || holder.hidden || !trigger?.isConnected) return;
      const restore = () => {
        releaseFocus?.();
        releaseFocus = null;
        if (stopped || holder.hidden || confirmation || !trigger.isConnected) return;
        const target = trigger.disabled ? trigger.ownerDocument.getElementById('open-records') : trigger;
        target?.focus({ preventScroll: true });
      };
      if (!trigger.disabled) return restore();
      // Record buttons stay disabled until the original action receives its
      // result. Restore focus after that result, without starting another action.
      const doc = trigger.ownerDocument;
      let focusFrame = null;
      const settled = () => { focusFrame = requestAnimationFrame(restore); };
      doc.addEventListener('hydration:busy', settled, { once: true });
      releaseFocus = () => {
        doc.removeEventListener('hydration:busy', settled);
        if (focusFrame !== null) cancelAnimationFrame(focusFrame);
      };
    }
    function dismissConfirmation(confirmed, reply = true) {
      const current = confirmation;
      if (!current) return;
      confirmation = null;
      current.dialog.close();
      current.dialog.remove();
      restoreConfirmationFocus(current.trigger);
      if (reply) replyConfirmation(current.id, confirmed);
    }
    function receiveConfirmation(packet) {
      if (!packet || !validRequestId(packet.id)) return;
      if (packet.type === 'close') {
        if (confirmation?.id === packet.id) dismissConfirmation(false, false);
        return;
      }
      if (packet.type !== 'open' || !['undo', 'clear'].includes(packet.kind)) return;
      if (confirmation?.id === packet.id) return;
      if (confirmation) dismissConfirmation(false);
      if (stopped || holder.hidden || typeof api.hydrationConfirmReply !== 'function') {
        replyConfirmation(packet.id, false);
        return;
      }
      releaseFocus?.();
      releaseFocus = null;
      const dialog = element('dialog', '', 'hydration-confirmation');
      dialog.id = 'hydration-confirmation-dialog';
      dialog.dataset.kind = packet.kind;
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-labelledby', 'hydration-confirmation-title');
      dialog.setAttribute('aria-describedby', 'hydration-confirmation-description hydration-confirmation-note');
      const heading = element('div', '', 'hydration-confirmation-heading');
      const mark = element('span', '', 'hydration-confirmation-mark');
      mark.setAttribute('aria-hidden', 'true');
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      const drop = document.createElementNS(icon.namespaceURI, 'path');
      drop.setAttribute('d', 'M12 3c-2 3.5-6 7.5-6 11a6 6 0 0 0 12 0c0-3.5-4-7.5-6-11Z');
      const shine = document.createElementNS(icon.namespaceURI, 'path');
      shine.setAttribute('d', 'M9 13a3 3 0 0 0 3 4');
      icon.append(drop, shine); mark.append(icon);
      const title = element('h2', typeof packet.title === 'string' ? packet.title : '确认更改');
      title.id = 'hydration-confirmation-title'; heading.append(mark, title);
      const description = element('p', typeof packet.description === 'string' ? packet.description : '', 'hydration-confirmation-description');
      description.id = 'hydration-confirmation-description';
      const details = element('dl', '', 'hydration-confirmation-details');
      for (const detail of Array.isArray(packet.details) ? packet.details : []) {
        if (!detail || typeof detail.label !== 'string' || typeof detail.value !== 'string') continue;
        const row = element('div');
        row.append(element('dt', detail.label), element('dd', detail.value));
        details.append(row);
      }
      const summary = element('section', '', 'hydration-confirmation-summary');
      const change = packet.change;
      if (change && typeof change.label === 'string' && typeof change.before === 'string' && typeof change.after === 'string') {
        summary.setAttribute('aria-label', `${change.label}：${change.before} → ${change.after}`);
        const label = element('p', change.label, 'hydration-confirmation-summary-label');
        const values = element('div', '', 'hydration-confirmation-values');
        const before = element('span', change.before, 'hydration-confirmation-amount');
        const result = element('span', '', 'hydration-confirmation-result');
        const arrow = element('span', '→', 'hydration-confirmation-arrow'); arrow.setAttribute('aria-hidden', 'true');
        const after = element('span', change.after, 'hydration-confirmation-amount is-after');
        result.append(arrow, after); values.append(before, result); summary.append(label, values);
      } else summary.hidden = true;
      const note = element('p', typeof packet.note === 'string' ? packet.note : '', 'hydration-confirmation-note');
      note.id = 'hydration-confirmation-note';
      const buttons = element('div', '', 'hydration-confirmation-buttons');
      const cancel = element('button', '取消', 'hydration-confirmation-cancel');
      cancel.type = 'button'; cancel.autofocus = true;
      cancel.setAttribute('aria-label', '取消本次记录更改');
      const confirm = element('button', typeof packet.confirmLabel === 'string' ? packet.confirmLabel : '确认', 'hydration-confirmation-confirm');
      confirm.type = 'button'; confirm.setAttribute('aria-label', confirm.textContent);
      cancel.onclick = () => { if (confirmation?.dialog === dialog) dismissConfirmation(false); };
      confirm.onclick = () => { if (confirmation?.dialog === dialog) dismissConfirmation(true); };
      dialog.addEventListener('cancel', event => { event.preventDefault(); dismissConfirmation(false); });
      dialog.addEventListener('close', () => { if (confirmation?.dialog === dialog) dismissConfirmation(false); });
      dialog.addEventListener('click', event => {
        if (event.target !== dialog || confirmation?.dialog !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dismissConfirmation(false);
      });
      dialog.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.preventDefault(); event.stopPropagation(); dismissConfirmation(false); return;
        }
        if (event.key !== 'Tab') return;
        event.preventDefault(); event.stopPropagation();
        (document.activeElement === cancel ? confirm : cancel).focus();
      });
      buttons.append(cancel, confirm);
      dialog.append(heading, description, details, summary, note, buttons);
      confirmation = { id: packet.id, dialog, trigger: confirmationTrigger || document.activeElement };
      document.body.append(dialog);
      dialog.showModal();
      cancel.focus({ preventScroll: true });
    }

    function currentState() {
      return state && { ...state, appearance: document.documentElement.dataset.appearance || state.appearance,
        uiTheme: document.documentElement.dataset.uiTheme || state.uiTheme };
    }
    function post(message) { if (ready && frame?.contentWindow) frame.contentWindow.postMessage(message, '*'); }
    function openPendingRecords() {
      if (!pendingRecords || !ready || !recordsReady || holder.hidden) return;
      pendingRecords = false;
      post({ type: 'hydration-ui-navigate', view: 'records' });
    }
    function updateCommon() {
      if (!common || !state) return;
      const disabled = pending || state.readError === true;
      common.querySelector('[data-hydration-total]').textContent = state.readError ? '暂时无法读取记录' : formatAmount(state.total);
      common.querySelector('[data-hydration-unit]').hidden = state.readError === true;
      const interval = state.interval % 60 === 0 ? `${state.interval / 60} 小时` : `${state.interval} 分钟`;
      common.querySelector('[data-hydration-reminder-summary]').textContent = `每 ${interval} · 08:00 – 22:00`;
      const sizeLabel = { small: '小', medium: '中', large: '大' }[state.cardSize] || '小';
      common.querySelector('[data-hydration-widget-summary]').textContent = `${state.styleLabel || '整卡水面'} · ${sizeLabel}`;
      const goal = state.goal ? `目标 ${Number((state.goal / 1000).toFixed(3))} L` : '不设目标';
      common.querySelector('[data-hydration-target-summary]').textContent = `${goal} · 每杯 ${formatAmount(state.cup)} mL`;
      for (const button of common.querySelectorAll('[data-hydration-toggle]')) {
        button.setAttribute('aria-checked', String(state[button.dataset.hydrationToggle] === true));
        button.disabled = disabled;
      }
    }
    function update(next) {
      if (!next || typeof next !== 'object') return;
      state = next;
      updateCommon();
      post({ type: 'hydration-ui-state', state: currentState() });
    }
    function accept(next) {
      if (!next || typeof next !== 'object') return;
      onState?.(next);
      update(next);
    }
    async function refresh() {
      if (read || typeof api.hydrationGet !== 'function') return read;
      read = Promise.resolve().then(() => api.hydrationGet()).then(accept).catch(() => {
        notify('暂时无法读取喝水记录，请重新打开设置。');
      }).finally(() => { read = null; });
      return read;
    }
    async function act(action, payload) {
      if (!actions.has(action) || typeof api.hydrationAction !== 'function') return { ok: false, error: '当前操作暂不可用。', state: currentState() };
      try {
        const result = await api.hydrationAction(action, payload);
        if (result?.state) accept(result.state);
        if (result?.ok !== true && result?.cancelled !== true) notify(result?.error || '没有保存更改，请重试。');
        return result || { ok: false, error: '没有保存更改，请重试。', state: currentState() };
      } catch (_) {
        const error = '没有保存更改，请重试。'; notify(error);
        return { ok: false, error, state: currentState() };
      }
    }
    function scrollTo(top) {
      if (!frame || holder.hidden || !Number.isFinite(top)) return;
      const main = document.querySelector('main');
      main.scrollTo({ top: main.scrollTop + frame.getBoundingClientRect().top - main.getBoundingClientRect().top + Math.max(0, top) - 18,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
    function show(view) {
      if (!holder) return;
      content.hidden = true;
      holder.hidden = false;
      if (!frame) {
        frame = element('iframe'); frame.id = 'hydration-settings-frame'; frame.title = '喝水设置与记录';
        frame.src = 'hydration-ui/panel.html?embed=1';
        holder.append(frame);
      }
      if (view === 'records') pendingRecords = true;
      post({ type: 'hydration-ui-state', state: currentState() });
      openPendingRecords();
      if (!state) void refresh();
    }
    function hide() {
      content.hidden = false;
      if (holder) holder.hidden = true;
      // Settings renders briefly hide and then show this same section. Only an
      // actual navigation away cancels the dialog, not an appearance refresh.
      queueMicrotask(() => {
        if (!holder?.hidden) return;
        dismissConfirmation(false);
        releaseFocus?.();
        releaseFocus = null;
        confirmationTrigger = null;
      });
    }
    function commonSection(next) {
      if (!next && !state) return null;
      if (next) update(next);
      common = element('section', '', 'group hydration-common'); common.dataset.settingsSection = 'hydration';
      const title = element('h3', '', 'hydration-common-title'); title.append(element('span', '喝水'));
      const total = element('span', '', 'hydration-common-total');
      const value = element('span'); value.dataset.hydrationTotal = '';
      const unit = element('small', 'mL'); unit.dataset.hydrationUnit = '';
      total.append(value, unit); title.append(total); common.append(title);
      for (const [key, label, summary] of [['reminders', '球球提醒', 'reminder'], ['card', 'App 桌面卡片', 'widget']]) {
        const row = element('div', '', 'row'); const text = element('div'); text.append(element('div', label, 'row-title'));
        const description = element('p', '', 'description'); description.dataset[`hydration${summary[0].toUpperCase() + summary.slice(1)}Summary`] = ''; text.append(description);
        const button = element('button', '', 'toggle'); button.type = 'button'; button.dataset.hydrationToggle = key;
        button.setAttribute('role', 'switch'); button.setAttribute('aria-label', `喝水${label}`);
        button.onclick = async () => {
          if (pending || !state || state.readError) return;
          pending = true; updateCommon();
          try { await act('configure', { [key]: !state[key] }); }
          finally { pending = false; updateCommon(); }
        };
        row.append(text, button); common.append(row);
      }
      const footer = element('div', '', 'hydration-common-footer');
      const target = element('p', '', 'description'); target.dataset.hydrationTargetSummary = '';
      const details = element('button', '详细设置', 'hydration-details-link'); details.type = 'button'; details.setAttribute('aria-label', '打开喝水详细设置');
      const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); arrow.setAttribute('viewBox', '0 0 16 16'); arrow.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(arrow.namespaceURI, 'path'); path.setAttribute('d', 'm6 4 4 4-4 4'); arrow.append(path); details.append(arrow);
      details.onclick = () => navigate('/hydration'); footer.append(target, details); common.append(footer);
      updateCommon(); return common;
    }
    const onMessage = async event => {
      if (!frame || !frame.isConnected || event.source !== frame.contentWindow || !event.data || typeof event.data !== 'object') return;
      const message = event.data;
      if (message.type === 'hydration-ui-ready') {
        ready = true;
        if (state) post({ type: 'hydration-ui-state', state: currentState() });
        else await refresh();
        openPendingRecords();
      } else if (message.type === 'hydration-ui-records-ready') {
        recordsReady = true;
        openPendingRecords();
      } else if (message.type === 'hydration-ui-action') {
        if (holder.hidden || !validRequestId(message.requestId) || !actions.has(message.action)) return;
        if (['undo-confirm', 'clear-today'].includes(message.action)) {
          confirmationTrigger = frame.contentDocument?.querySelector(`[data-record-action="${message.action}"]`) || frame;
        }
        const result = await act(message.action, message.payload);
        post({ type: 'hydration-ui-result', requestId: message.requestId, result });
      } else if (message.type === 'hydration-ui-height') {
        if (Number.isFinite(message.height) && message.height >= 200 && message.height <= 6000) frame.style.height = `${Math.ceil(message.height)}px`;
      } else if (message.type === 'hydration-ui-records-scroll') scrollTo(message.top);
    };
    window.addEventListener('message', onMessage);
    const unsubscribe = api.onHydrationState?.(accept);
    const unsubscribeConfirmation = api.onHydrationConfirmation?.(receiveConfirmation);
    const appearance = new MutationObserver(() => post({ type: 'hydration-ui-state', state: currentState() }));
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-appearance', 'data-ui-theme'] });
    window.addEventListener('pagehide', () => {
      stopped = true;
      dismissConfirmation(false);
      releaseFocus?.();
      unsubscribe?.(); unsubscribeConfirmation?.();
      appearance.disconnect(); window.removeEventListener('message', onMessage);
    }, { once: true });
    return Object.freeze({ update, show, hide, commonSection });
  };
})();
