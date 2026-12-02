'use strict';
const TODO_KINDS = Object.freeze(['QiuqiuNativeTodoTodayProbe', 'QiuqiuNativeTodoListProbe',
  'QiuqiuNativeNextReminderProbe', 'QiuqiuNativeAccentOverviewProbe', 'QiuqiuNativeAccentTodoProbe',
  'QiuqiuNativeCompanionPanelProbe']);
const WEATHER_KINDS = Object.freeze(['QiuqiuNativeWeatherCardProbe', 'QiuqiuNativeWeatherWeekProbe']);

const HYDRATION_KINDS = Object.freeze(['QiuqiuNativeHydrationWater']);

function changedKinds(report) {
  if (report?.ok !== true) return [];
  return [...(report.todo?.changed === true ? TODO_KINDS : []),
    ...(report.weather?.changed === true ? WEATHER_KINDS : []),
    ...(report.hydration?.changed === true ? HYDRATION_KINDS : [])];
}

function reloadNativeWidgetChanges(report, load = () => require('../native/widget-center.node')) {
  const kinds = changedKinds(report);
  return kinds.length ? load().reload(kinds) : 0;
}

function createNativeWidgetReloader({ load = () => require('../native/widget-center.node') } = {}) {
  const pending = new Set();
  let flushing = false;
  function queue(report) {
    for (const kind of changedKinds(report)) pending.add(kind);
    return pending.size;
  }
  function flush() {
    if (flushing || pending.size === 0) return 0;
    flushing = true;
    const kinds = [...pending];
    // Leave any newly queued report, including the same kind, for the next
    // drain. A failed native request restores only the attempted work.
    for (const kind of kinds) pending.delete(kind);
    try {
      const count = load().reload(kinds);
      if (!Number.isSafeInteger(count) || count !== kinds.length) throw new Error('Invalid native count');
      return count;
    } catch (_) {
      for (const kind of kinds) pending.add(kind);
      const error = new Error('Native widget refresh unavailable');
      error.code = 'WIDGET_RELOAD_UNAVAILABLE';
      throw error;
    } finally {
      flushing = false;
    }
  }
  return Object.freeze({ queue, flush });
}

module.exports = { reloadNativeWidgetChanges, createNativeWidgetReloader, TODO_KINDS, WEATHER_KINDS, HYDRATION_KINDS };
