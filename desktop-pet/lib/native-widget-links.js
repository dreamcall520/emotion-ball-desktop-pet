'use strict';

const HYDRATION_WIDGET_SCHEME = 'qiuqiu-hydration-development-widget';
const ACTIONS = new Set(['calendar', 'todos', 'connect-todos', 'connect-weather']);

function nativeWidgetAction(value) {
  if (typeof value !== 'string' || value.length > 256) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'qiuqiu-widget:' || url.username || url.password || url.port ||
        url.search || url.hash || !['', '/'].includes(url.pathname) || !ACTIONS.has(url.hostname)) return null;
    return url.hostname;
  } catch { return null; }
}

function hydrationWidgetAction(value, scheme = HYDRATION_WIDGET_SCHEME) {
  if (!['qiuqiu-widget', HYDRATION_WIDGET_SCHEME].includes(scheme) ||
      typeof value !== 'string' || value.length > 256 || /[\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== `${scheme}:` || url.username || url.password || url.port ||
        url.hash || !['', '/'].includes(url.pathname)) return null;
    if (url.hostname === 'hydration') return url.search ? null : { action: 'open' };
    if (url.hostname !== 'hydration-add') return null;
    const fields = [...url.searchParams.entries()];
    const operationId = url.searchParams.get('operation');
    const rawCup = url.searchParams.get('cup');
    if (fields.length !== 2 || fields.filter(([key]) => key === 'operation').length !== 1 ||
        fields.filter(([key]) => key === 'cup').length !== 1 ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(operationId || '') ||
        !/^[1-9]\d{0,3}$/.test(rawCup || '') || Number(rawCup) > 5000) return null;
    return { action: 'add', operationId, cup: Number(rawCup) };
  } catch { return null; }
}

module.exports = { nativeWidgetAction, hydrationWidgetAction, HYDRATION_WIDGET_SCHEME };
