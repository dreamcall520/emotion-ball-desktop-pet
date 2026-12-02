const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

const MINUTE = 60000;
const CUPS = Object.freeze([150, 250, 350, 500]);
const GOALS = Object.freeze([0, 1000, 1500, 2000, 2500]);
const INTERVALS = Object.freeze([30, 60, 90, 120]);
const CARD_STYLES = Object.freeze({
  panel: '整卡水面', ball: '球球', drop: '水滴', glass: '玻璃杯', whale: '小鲸鱼', sprout: '小番茄'
});
const COLORS = Object.freeze(['original', 'blue', 'mint', 'violet', 'peach']);
const CARD_SIZES = Object.freeze({ small: 180, medium: 216, large: 264 });
const widgetOperation = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const LEGACY_STYLES = Object.freeze({ soft: 'panel', waterline: 'panel', ring: 'panel' });
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const plainObject = value => value !== null && typeof value === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const integer = (value, minimum, maximum) => Number.isSafeInteger(value) && value >= minimum && value <= maximum;
const defaultColors = () => Object.fromEntries(Object.keys(CARD_STYLES).map(style => [style, 'original']));

function formatCup(ml) {
  if (ml < 1000) return `${ml} mL`;
  const whole = Math.floor(ml / 1000);
  const fraction = String(ml % 1000).padStart(3, '0').replace(/0+$/, '');
  return `${whole}${fraction ? `.${fraction}` : ''} L`;
}

function checkedDate(value) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) throw new TypeError('喝水记录日期无效');
  return value;
}

function localDay(date) {
  checkedDate(date);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function normalizeDay(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, 12);
  return year >= 1000 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? localDay(date) : null;
}

function localTime(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function normalizeSaved(saved, defaults) {
  if (!plainObject(saved) || (saved.version !== undefined && ![1, 2].includes(saved.version)) ||
      !integer(saved.cup, 1, 5000) || !integer(saved.goal, 0, 20000) || !integer(saved.interval, 1, 1440) ||
      typeof saved.reminders !== 'boolean' || typeof saved.card !== 'boolean' || !Array.isArray(saved.entries)) {
    throw new Error('喝水记录格式无效');
  }
  const style = own(CARD_STYLES, saved.style) ? saved.style
    : own(LEGACY_STYLES, saved.style) ? LEGACY_STYLES[saved.style] : defaults.style;
  const colors = defaultColors();
  if (saved.style === 'ring') colors.panel = 'violet';
  if (saved.style === 'waterline') colors.panel = 'blue';
  if (saved.colors !== undefined) {
    if (!plainObject(saved.colors) || Object.entries(saved.colors).some(([key, value]) => !own(CARD_STYLES, key) || !COLORS.includes(value))) {
      throw new Error('喝水配色格式无效');
    }
    Object.assign(colors, saved.colors);
  }
  const ids = new Set();
  const widgetOperations = saved.widgetOperations ?? [];
  if (!Array.isArray(widgetOperations) || widgetOperations.length > 512 || widgetOperations.some(value => !widgetOperation(value))) {
    throw new Error('小组件操作记录格式无效');
  }
  const entries = saved.entries.map(entry => {
    const day = normalizeDay(entry?.day);
    if (!plainObject(entry) || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
        !day || !integer(entry.ml, 1, 5000) ||
        (entry.at != null && (typeof entry.at !== 'string' || !Number.isFinite(Date.parse(entry.at)))) ||
        (entry.time != null && (typeof entry.time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entry.time)))) {
      throw new Error('喝水明细格式无效');
    }
    ids.add(entry.id);
    const at = entry.at == null ? null : new Date(entry.at).toISOString();
    return { id: entry.id, day, ml: entry.ml, at, time: entry.time ?? (at ? localTime(new Date(at)) : null) };
  });
  const dailyGoals = {};
  if (saved.dailyGoals !== undefined) {
    if (!plainObject(saved.dailyGoals)) throw new Error('每日目标记录格式无效');
    for (const [key, goal] of Object.entries(saved.dailyGoals)) {
      const day = normalizeDay(key);
      if (!day || !integer(goal, 0, 20000) || (own(dailyGoals, day) && dailyGoals[day] !== goal)) {
        throw new Error('每日目标记录格式无效');
      }
      dailyGoals[day] = goal;
    }
  }
  return { version: 2, cup: saved.cup, goal: saved.goal, interval: saved.interval,
    reminders: saved.reminders, card: saved.card, cardSize: own(CARD_SIZES, saved.cardSize) ? saved.cardSize : defaults.cardSize,
    style, colors, entries, dailyGoals, widgetOperations: [...new Set(widgetOperations.map(value => value.toLowerCase()))] };
}

function createHydration(file, { now = () => new Date(), initialCard = false, onChange, onError } = {}) {
  const defaults = Object.freeze({ cup: 250, goal: 2000, interval: 60, reminders: false,
    card: Boolean(initialCard), cardSize: 'small', style: 'panel' });
  let state = { version: 2, ...defaults, colors: defaultColors(), entries: [], dailyGoals: {}, widgetOperations: [] };
  let readError = false;
  let nextReminder = null;
  let observedDay = null;
  try {
    state = normalizeSaved(JSON.parse(fs.readFileSync(file, 'utf8')), defaults);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      readError = true;
      onError?.(error);
    }
  }

  function currentView(date) {
    const day = localDay(date);
    const entries = state.entries.filter(entry => entry.day === day);
    return { day, cup: state.cup, goal: state.goal, interval: state.interval, reminders: state.reminders,
      card: state.card, cardSize: state.cardSize, style: state.style, styleLabel: CARD_STYLES[state.style], colors: { ...state.colors },
      color: state.colors[state.style], total: entries.reduce((sum, entry) => sum + entry.ml, 0),
      count: entries.length, lastId: entries.at(-1)?.id, readError };
  }

  let recordsRevision = 0;
  function save(next, notify = true) {
    if (readError) return false;
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
      fs.writeFileSync(temporary, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
      fs.renameSync(temporary, file);
    } catch (error) {
      try { fs.unlinkSync(temporary); } catch {}
      onError?.(error);
      return false;
    }
    if (next.entries !== state.entries) recordsRevision++;
    state = next;
    if (notify) onChange?.(currentView(now()));
    return true;
  }

  // Observe the real local calendar day once. Empty days seen while the App runs
  // retain their actual goal too; days before installation remain unknown.
  function observeToday(date = now()) {
    const day = localDay(date);
    if (day === observedDay) return;
    if (!readError && !own(state.dailyGoals, day)) {
      if (!save({ ...state, dailyGoals: { ...state.dailyGoals, [day]: state.goal } }, false)) return;
    }
    observedDay = day;
  }

  function view(date = now()) {
    observeToday();
    return currentView(date);
  }

  function schedule(minutes = state.interval, once = false, date = now()) {
    if (!integer(minutes, 1, 1440) || typeof once !== 'boolean') return false;
    checkedDate(date);
    nextReminder = !readError && (state.reminders || once) ? date.getTime() + minutes * MINUTE : null;
    return true;
  }

  function configure(patch) {
    if (!plainObject(patch)) return false;
    const allowed = ['cup', 'goal', 'interval', 'reminders', 'card', 'cardSize', 'style', 'color', 'colors'];
    if (Object.keys(patch).some(key => !allowed.includes(key)) ||
        (own(patch, 'cup') && !integer(patch.cup, 1, 5000)) ||
        (own(patch, 'goal') && !integer(patch.goal, 0, 20000)) ||
        (own(patch, 'interval') && !integer(patch.interval, 1, 1440)) ||
        ['reminders', 'card'].some(key => own(patch, key) && typeof patch[key] !== 'boolean') ||
        (own(patch, 'cardSize') && !own(CARD_SIZES, patch.cardSize)) ||
        (own(patch, 'style') && !own(CARD_STYLES, patch.style) && !own(LEGACY_STYLES, patch.style)) ||
        (own(patch, 'color') && !COLORS.includes(patch.color)) ||
        (own(patch, 'colors') && (!plainObject(patch.colors) ||
          Object.entries(patch.colors).some(([key, value]) => !own(CARD_STYLES, key) || !COLORS.includes(value))))) return false;
    const date = checkedDate(now());
    const day = localDay(date);
    const next = { ...state, colors: { ...state.colors }, dailyGoals: { ...state.dailyGoals } };
    for (const key of ['cup', 'goal', 'interval', 'reminders', 'card', 'cardSize']) if (own(patch, key)) next[key] = patch[key];
    if (own(patch, 'style')) next.style = LEGACY_STYLES[patch.style] || patch.style;
    if (own(patch, 'colors')) Object.assign(next.colors, patch.colors);
    if (own(patch, 'color')) next.colors[next.style] = patch.color;
    if (own(patch, 'goal') || !own(next.dailyGoals, day)) next.dailyGoals[day] = next.goal;
    if (!save(next)) return false;
    observedDay = day;
    if (own(patch, 'reminders') || own(patch, 'interval')) schedule();
    return true;
  }

  schedule();
  return {
    view,
    get recordsRevision() { return recordsRevision; },
    history(range = 7, date = now()) {
      if (![7, 30].includes(range)) throw new RangeError('仅支持近7天或30天');
      checkedDate(date);
      observeToday();
      if (readError) return [];
      const anchor = new Date(date);
      anchor.setHours(12, 0, 0, 0);
      return Array.from({ length: range }, (_, index) => {
        const calendarDate = new Date(anchor);
        calendarDate.setDate(anchor.getDate() - (range - 1 - index));
        const day = localDay(calendarDate);
        const entries = state.entries.filter(entry => entry.day === day).map(entry => ({ ...entry }));
        return { date: day, goal: state.dailyGoals[day] ?? null,
          total: entries.reduce((sum, entry) => sum + entry.ml, 0), entries };
      });
    },
    configure,
    cycleStyle() {
      const styles = Object.keys(CARD_STYLES);
      return configure({ style: styles[(styles.indexOf(state.style) + 1) % styles.length] });
    },
    resetPreferences() {
      return configure({ ...defaults, colors: defaultColors() });
    },
    resetReminder(minutes = state.interval, once = false) { return schedule(minutes, once); },
    due(date = now()) {
      checkedDate(date);
      if (nextReminder === null || date.getTime() < nextReminder) return false;
      schedule(state.interval, false, date);
      const { total, goal } = view(date);
      return !readError && date.getHours() >= 8 && date.getHours() < 22 && (!goal || total < goal);
    },
    hasWidgetOperation(operationId) { return widgetOperation(operationId) && state.widgetOperations.includes(operationId.toLowerCase()); },
    add(ml = state.cup, operationId) {
      if (!integer(ml, 1, 5000) || operationId !== undefined &&
          (!widgetOperation(operationId) || state.widgetOperations.includes(operationId.toLowerCase()))) return null;
      const date = checkedDate(now());
      const day = localDay(date);
      const id = randomUUID();
      const entry = { id, day, ml, at: date.toISOString(), time: localTime(date) };
      if (!save({ ...state, entries: [...state.entries, entry],
        widgetOperations: operationId ? [...state.widgetOperations, operationId.toLowerCase()].slice(-512) : state.widgetOperations,
        dailyGoals: { ...state.dailyGoals, [day]: state.goal } })) return null;
      observedDay = day;
      schedule();
      return id;
    },
    clearToday(expectedDay, expectedIds) {
      if (readError || expectedDay !== localDay(checkedDate(now())) || !Array.isArray(expectedIds) ||
          !expectedIds.length || expectedIds.some(id => typeof id !== 'string' || !id)) return false;
      const entries = state.entries.filter(entry => entry.day === expectedDay);
      if (entries.length !== expectedIds.length || entries.some((entry, index) => entry.id !== expectedIds[index])) return false;
      if (!save({ ...state, entries: state.entries.filter(entry => entry.day !== expectedDay) })) return false;
      schedule();
      return true;
    },
    undo(id = view().lastId, expectedDay) {
      if (expectedDay !== undefined && (expectedDay !== localDay(checkedDate(now())) ||
          state.entries.filter(entry => entry.day === expectedDay).at(-1)?.id !== id)) return false;
      if (typeof id !== 'string' || !id || !state.entries.some(entry => entry.id === id)) return false;
      return save({ ...state, entries: state.entries.filter(entry => entry.id !== id) });
    }
  };
}

module.exports = { createHydration, formatCup, CUPS, GOALS, INTERVALS, CARD_STYLES, CARD_SIZES, COLORS, localDay };
