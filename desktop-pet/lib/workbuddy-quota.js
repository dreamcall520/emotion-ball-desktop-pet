const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { runWorkBuddy } = require('./workbuddy-client');
const { watchWorkBuddyAuth } = require('./workbuddy-auth-watch');
const { errorCode, errorMessage, clearsAccount, retryDelay } = require('./workbuddy-quota-status');

function safeEnterpriseReport(value) {
  const number = n => Number.isFinite(n) && n >= 0;
  const date = n => number(n) && n <= 8640000000000000 ? n : null;
  if (value?.scope !== 'enterprise' || typeof value.unlimited !== 'boolean' || !number(value.used)) return null;
  if (value.unlimited ? value.total !== null || value.limit !== null : !number(value.total) || !number(value.limit)) return null;
  if (!value.unlimited && value.total !== Math.max(value.limit - value.used, 0)) return null;
  return { scope: 'enterprise', unlimited: value.unlimited, total: value.total, limit: value.limit, used: value.used,
    basic: null, reward: null, purchased: null, plan: '企业版',
    nextRefreshAt: date(value.nextRefreshAt), expires: [], updatedAt: date(value.updatedAt) };
}

function historyPoint(value) {
  const point = { at: value.at, total: value.total };
  for (const key of ['basic', 'reward', 'purchased', 'nextRefreshAt']) if (Number.isFinite(value[key]) && value[key] >= 0) point[key] = value[key];
  if (Array.isArray(value.expires)) point.expires = value.expires.filter(e => e && Number.isFinite(e.at) && e.at >= 0 && Number.isFinite(e.amount) && e.amount >= 0).map(e => ({ at: e.at, amount: e.amount }));
  return point;
}

function createWorkBuddyQuota({ run = runWorkBuddy, onChange = () => {}, now = Date.now,
  schedule = setTimeout, cancel = clearTimeout, historyFile, watchAuth = watchWorkBuddyAuth } = {}) {
  const week = 7 * 24 * 3600000, limit = 2016;
  let histories = {}, historyProblem = false, historyBlocked = false;
  const prune = points => points.filter(p => p.at >= now() - week && p.at <= now()).slice(-limit);
  if (historyFile) {
    try {
      const stat = fs.lstatSync(historyFile);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16 * 1024 * 1024) throw Error();
      const stored = JSON.parse(fs.readFileSync(historyFile, 'utf8'));
      if (stored?.version !== 1 || !stored.accounts || typeof stored.accounts !== 'object' || Array.isArray(stored.accounts)) throw Error();
      for (const [key, points] of Object.entries(stored.accounts)) {
        if (!/^[a-f0-9]{64}$/.test(key) || !Array.isArray(points) || points.length > limit || points.some((p, i) =>
          !p || !Number.isSafeInteger(p.at) || p.at < 0 || !Number.isFinite(p.total) || p.total < 0 || (i && points[i - 1].at >= p.at))) throw Error();
        histories[key] = prune(points).map(historyPoint);
      }
    } catch (error) { if (!['ENOENT', 'ENOTDIR'].includes(error.code)) { histories = {}; historyProblem = historyBlocked = true; } }
  }
  function appendHistory(key, report) {
    // An unlimited allowance has no remaining-balance observation to record.
    if (!Number.isFinite(report.total)) return prune(histories[key] || []);
    const point = historyPoint({ ...report, at: now() }), at = point.at, points = prune(histories[key] || []);
    if (Number.isSafeInteger(at) && at >= 0) {
      if (points.at(-1)?.at === at) points[points.length - 1] = point;
      else points.push(point);
    }
    histories[key] = points.slice(-limit);
    for (const account of Object.keys(histories)) { histories[account] = prune(histories[account]); if (!histories[account].length) delete histories[account]; }
    if (historyFile && !historyBlocked) {
      const temporary = `${historyFile}.${randomUUID()}.tmp`;
      try {
        const content = JSON.stringify({ version: 1, accounts: histories });
        if (Buffer.byteLength(content) > 16 * 1024 * 1024) throw Error();
        fs.mkdirSync(path.dirname(historyFile), { recursive: true, mode: 0o700 });
        fs.writeFileSync(temporary, content, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
        fs.renameSync(temporary, historyFile); historyProblem = false;
      } catch (_) { try { fs.unlinkSync(temporary); } catch (_) {} historyProblem = true; }
    }
    return histories[key] || [];
  }
  const emptyState = enabled => ({ enabled, busy: false, error: null, errorCode: null, nextRetryAt: null, diagnostic: null,
    report: null, accountKey: null, stale: false, history: [], historyError: null });
  let state = emptyState(false);
  let timer = null, controller = null, generation = 0, closed = false, failures = 0;
  let unwatch = null, pendingRecovery = false, lastRecoveryAt = -Infinity;
  // Account checks and edge notices run even while idle. Exclude the week's
  // samples before cloning, while keeping the current report isolated.
  const getState = ({ includeHistory = true } = {}) =>
    structuredClone(includeHistory ? state : { ...state, history: [] });
  const notify = () => onChange(getState());
  function stop() {
    generation++;
    if (timer !== null) cancel(timer);
    timer = null;
    controller?.abort(); controller = null;
    pendingRecovery = false;
    unwatch?.(); unwatch = null;
  }
  function scheduleRefresh(delay, recovery = false) {
    if (timer !== null) cancel(timer);
    timer = null;
    state.nextRetryAt = delay !== null && state.error ? now() + delay : null;
    if (delay === null) return;
    timer = schedule(() => { timer = null; if (recovery) lastRecoveryAt = now(); void refresh(); }, delay);
    timer?.unref?.();
  }
  function queueRecovery() {
    // Restoring connectivity must not bypass an upstream rate limit.
    if (state.errorCode === 'RATE_LIMITED' && state.nextRetryAt > now()) return;
    scheduleRefresh(Math.max(500, lastRecoveryAt + 2000 - now()), true);
  }
  function recover(reason) {
    if (closed || !state.enabled || !['auth', 'resume', 'online'].includes(reason)) return;
    if (state.busy) { pendingRecovery = true; return; }
    queueRecovery();
    notify();
  }
  async function refresh() {
    if (closed || !state.enabled || state.busy) return getState();
    if (timer !== null) cancel(timer);
    timer = null;
    const current = ++generation;
    controller = new AbortController();
    state.busy = true; state.error = null; state.errorCode = null; state.nextRetryAt = null; state.diagnostic = null; notify();
    try {
      const result = await run('quota', {}, { signal: controller.signal });
      if (current !== generation) return getState();
      const report = result?.report?.scope === 'enterprise' ? safeEnterpriseReport(result.report) : result?.report;
      if (!/^[a-f0-9]{64}$/.test(result?.accountKey || '') || !report || (report.scope !== 'enterprise' && (!Number.isFinite(report.total) || report.total < 0))) {
        throw Object.assign(new Error('WorkBuddy 返回格式异常。'), { code: 'INVALID_RESPONSE' });
      }
      failures = 0;
      const history = appendHistory(result.accountKey, report);
      state = { ...state, busy: false, error: null, errorCode: null, diagnostic: null, report, accountKey: result.accountKey, stale: false, history,
        historyError: historyProblem ? '积分趋势暂时无法保存，本次余额已更新。' : null };
    } catch (error) {
      if (current !== generation) return getState();
      failures++;
      const code = errorCode(error?.code);
      const clear = clearsAccount(code) || Boolean(error?.accountKey && error.accountKey !== state.accountKey);
      const delay = retryDelay(code, failures);
      state = { ...state, busy: false, error: errorMessage(code), errorCode: code,
        diagnostic: { failureCount: failures, stage: ['quota-auth', 'quota-request', 'quota-parse', 'quota-query'].includes(error?.stage) ? error.stage : 'quota-query',
          ...(Number.isInteger(error?.httpStatus) && error.httpStatus >= 100 && error.httpStatus <= 599 ? { httpStatus: error.httpStatus } : {}),
          retryable: delay !== null, ...(delay !== null ? { retryDelayMs: delay } : {}) },
        history: clear ? [] : state.history, historyError: clear ? null : state.historyError,
        report: clear ? null : state.report, accountKey: clear ? null : state.accountKey, stale: clear ? false : Boolean(state.report) };
    }
    if (current === generation) {
      controller = null;
      scheduleRefresh(failures ? retryDelay(state.errorCode, failures) : 5 * 60000);
      if (pendingRecovery) { pendingRecovery = false; queueRecovery(); }
      notify();
    }
    return getState();
  }
  function setEnabled(enabled) {
    if (closed || state.enabled === Boolean(enabled)) return;
    stop(); failures = 0; lastRecoveryAt = -Infinity;
    state = emptyState(Boolean(enabled));
    notify();
    if (state.enabled) {
      try { unwatch = watchAuth(() => recover('auth')); } catch (_) { /* Queries still work if OS file watching is unavailable. */ }
      void refresh();
    }
  }
  function close() { stop(); closed = true; state = emptyState(false); }
  return { setEnabled, refresh, recover, getState, close };
}
module.exports = { createWorkBuddyQuota, safeEnterpriseReport };
