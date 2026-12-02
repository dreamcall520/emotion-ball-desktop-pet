(() => {
  'use strict';
  const direct = window.hydration;
  const embedded = window.parent !== window;
  const listeners = new Set();
  const pending = new Map();
  const confirmationActions = new Set(['undo-confirm', 'clear-today']);
  let snapshot = null;
  let sequence = 0;
  let queue = Promise.resolve();
  let busy = false;
  let toastTimer;
  let handshake;
  let stopped = false;
  const lifetime = new AbortController();

  function notice(message) {
    if (stopped) return;
    const node = document.getElementById('settings-toast');
    if (!node) return;
    clearTimeout(toastTimer);
    node.textContent = message;
    node.hidden = !message;
    if (message) toastTimer = setTimeout(() => { node.hidden = true; }, 4000);
  }

  function receive(state) {
    if (!state || !Number.isFinite(state.total) || !/^\d{4}-\d{2}-\d{2}$/.test(state.day) || !Array.isArray(state.days)) return;
    snapshot = state;
    clearInterval(handshake);
    document.body.dataset.ready = 'true';
    document.body.dataset.readError = String(Boolean(state.readError));
    document.body.dataset.appearance = state.appearance === 'dark' ? 'dark' : 'light';
    document.body.dataset.uiTheme = state.uiTheme || 'blue';
    document.body.dataset.cardSize = ['small', 'medium', 'large'].includes(state.cardSize) ? state.cardSize : 'small';
    for (const axis of ['x', 'y']) document.documentElement.style.setProperty(`--card-offset-${axis}`,
      `${Number.isFinite(state.cardWindowOffset?.[axis]) ? state.cardWindowOffset[axis] : 0}px`);
    document.documentElement.style.colorScheme = state.appearance === 'dark' ? 'dark' : 'light';
    const status = document.getElementById('loading-state');
    if (status) {
      status.hidden = !state.readError;
      status.textContent = state.readError ? '暂时无法读取喝水记录，原记录已保留。请检查存储后重新打开。' : '';
    }
    for (const listener of listeners) listener(state);
    document.dispatchEvent(new CustomEvent('hydration:state', { detail: state }));
  }

  function relay(action, payload) {
    if (direct) return direct.action(action, payload);
    if (!embedded) return Promise.resolve({ ok: false, error: '请从球球设置中心打开。' });
    return new Promise(resolve => {
      const requestId = `hydration-${++sequence}`;
      // These requests wait for the main process confirmation dialog. Keep the
      // controls busy until it answers or this page closes, even after 15s.
      const timer = confirmationActions.has(action) ? null : setTimeout(() => {
        pending.delete(requestId);
        resolve({ ok: false, error: '保存暂未完成，请重新打开页面确认。' });
      }, 15000);
      pending.set(requestId, { resolve, timer });
      parent.postMessage({ type: 'hydration-ui-action', requestId, action, payload }, '*');
    });
  }

  function action(name, payload, options) {
    // A blur autosave stays in the same serialized queue without disabling the
    // control whose pointer-down just blurred the input before its click.
    const blocking = !(name === 'configure' && options?.background === true);
    const run = async () => {
      if (stopped || !snapshot) return { ok: false, error: '喝水记录尚未读取完成。' };
      if (blocking) {
        busy = true;
        document.dispatchEvent(new Event('hydration:busy'));
      }
      try {
        const result = await relay(name, payload);
        if (stopped) return { ok: false, cancelled: true };
        if (result?.state) receive(result.state);
        if (!result?.ok && !result?.cancelled) notice(result?.error || '操作未完成，请重试。');
        return result || { ok: false };
      } catch (_) {
        notice('操作未完成，请重新打开页面确认。');
        return { ok: false };
      } finally {
        if (blocking) {
          busy = false;
          if (!stopped) document.dispatchEvent(new Event('hydration:busy'));
        }
      }
    };
    const next = queue.then(run, run);
    queue = next.catch(() => {});
    return next;
  }

  window.HydrationUI = Object.freeze({
    getState: () => snapshot,
    isBusy: () => busy,
    action,
    notice,
    onState(callback) {
      listeners.add(callback);
      if (snapshot) callback(snapshot);
      return () => listeners.delete(callback);
    }
  });

  window.addEventListener('message', event => {
    if (event.source !== parent || !embedded || !event.data) return;
    if (event.data.type === 'hydration-ui-state') receive(event.data.state);
    if (event.data.type === 'hydration-ui-result') {
      const request = pending.get(event.data.requestId);
      if (!request) return;
      clearTimeout(request.timer);
      pending.delete(event.data.requestId);
      request.resolve(event.data.result);
    }
  }, { signal: lifetime.signal });

  let unsubscribe;
  if (direct) {
    unsubscribe = direct.onState(receive);
    direct.getState().then(receive).catch(() => notice('暂时无法读取喝水记录，请重新打开。'));
  } else if (embedded) {
    parent.postMessage({ type: 'hydration-ui-ready' }, '*');
    let attempts = 0;
    handshake = setInterval(() => {
      if (snapshot || stopped || ++attempts > 20) { clearInterval(handshake); return; }
      parent.postMessage({ type: 'hydration-ui-ready' }, '*');
    }, 500);
  } else {
    document.getElementById('loading-state').textContent = '请从球球设置中心打开喝水。';
  }
  window.addEventListener('pagehide', () => {
    stopped = true;
    clearInterval(handshake);
    clearTimeout(toastTimer);
    lifetime.abort();
    unsubscribe?.();
    for (const item of pending.values()) { clearTimeout(item.timer); item.resolve({ ok: false, cancelled: true }); }
    pending.clear();
    listeners.clear();
  }, { once: true });
})();
