const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHydration, CARD_STYLES } = require('../lib/hydration');

function setup(t, date = new Date(2026, 10, 28, 10, 12, 34)) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-v2-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'hydration.json');
  const clock = { date };
  const errors = [];
  const changes = [];
  const options = { now: () => clock.date, onError: error => errors.push(error), onChange: state => changes.push(state) };
  return { directory, file, clock, errors, changes, options, tracker: createHydration(file, options) };
}

test('真实杯量和记录时间原子保存，重启/撤销保留原始杯量', t => {
  const { tracker, file, options, clock, changes } = setup(t);
  const first = tracker.add();
  assert.equal(typeof first, 'string');
  assert.equal(tracker.configure({ cup: 375 }), true);
  clock.date = new Date(2026, 10, 28, 14, 20, 5);
  const second = tracker.add();
  assert.equal(changes.at(-1).total, 625);
  const reloaded = createHydration(file, options);
  assert.equal(reloaded.view().total, 625);
  assert.equal(reloaded.view().cup, 375);
  const entries = reloaded.history().at(-1).entries;
  assert.equal(entries[0].time, '10:12');
  assert.equal(entries[0].at, new Date(2026, 10, 28, 10, 12, 34).toISOString());
  assert.equal(entries[1].time, '14:20');
  assert.equal(reloaded.undo(first), true);
  assert.equal(reloaded.view().total, 375);
  assert.equal(reloaded.view().lastId, second);
  assert.equal(reloaded.undo(), true);
  assert.equal(reloaded.view().total, 0);
  assert.equal(reloaded.undo(), false);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['hydration.json']);
});

test('清空今日仅移除已确认的今天记录，保留昨日、日目标和全部偏好', t => {
  const { tracker, clock, file, options } = setup(t, new Date(2026, 10, 27, 10));
  tracker.configure({ goal: 1750, cup: 375, style: 'sprout', interval: 90, reminders: true });
  const yesterday = tracker.add(500);
  clock.date = new Date(2026, 10, 28, 10);
  const first = tracker.add(250), second = tracker.add(1001);
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(tracker.clearToday('2026-11-28', [first, second]), true);
  const after = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(after.entries, before.entries.filter(entry => entry.id === yesterday));
  assert.deepEqual({ ...after, entries: [] }, { ...before, entries: [] });
  assert.equal(tracker.view().total, 0);
  assert.equal(tracker.view().lastId, undefined);
  assert.equal(createHydration(file, options).history().at(-2).total, 500);
  assert.equal(tracker.history().at(-1).goal, 1750);
  assert.equal(tracker.clearToday('2026-11-28', []), false);
});

test('确认后的记录变化或跨日拒绝删除，撤销快照不能误删新一杯或昨天记录', t => {
  const { tracker, clock, file } = setup(t);
  const first = tracker.add(250);
  const day = tracker.view().day;
  const second = tracker.add(375);
  let before = fs.readFileSync(file, 'utf8');
  assert.equal(tracker.clearToday(day, [first]), false);
  assert.equal(tracker.undo(first, day), false);
  assert.equal(tracker.clearToday(day, [first, first]), false);
  assert.equal(tracker.clearToday(day, [first, 'unknown']), false);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
  assert.equal(tracker.undo(second, day), true);
  before = fs.readFileSync(file, 'utf8');
  clock.date = new Date(2026, 10, 29, 0);
  assert.equal(tracker.clearToday(day, [first]), false);
  assert.equal(tracker.undo(first, day), false);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('清空今日写入失败不改变内存、原记录或偏好，恢复存储后才能成功', t => {
  const { tracker, file, changes, errors } = setup(t);
  const id = tracker.add(375), day = tracker.view().day;
  const before = fs.readFileSync(file, 'utf8'), events = changes.length;
  fs.unlinkSync(file); fs.mkdirSync(file);
  fs.writeFileSync(path.join(file, 'do-not-touch'), 'original');
  assert.equal(tracker.clearToday(day, [id]), false);
  assert.equal(tracker.view().total, 375);
  assert.equal(changes.length, events);
  assert.equal(errors.length, 1);
  assert.equal(fs.readFileSync(path.join(file, 'do-not-touch'), 'utf8'), 'original');
  fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, before);
  assert.equal(tracker.clearToday(day, [id]), true);
  assert.equal(tracker.view().total, 0);
});

test('本地零点换日保留昨日总量和目标，空日期明确补零', t => {
  const { tracker, clock, file, options } = setup(t, new Date(2026, 11, 31, 23, 59, 59));
  tracker.configure({ goal: 1800 });
  tracker.add(375);
  clock.date = new Date(2027, 0, 1, 0, 0, 0);
  assert.equal(tracker.view().day, '2027-01-01');
  assert.equal(tracker.view().total, 0);
  assert.equal(tracker.view().lastId, undefined);
  tracker.configure({ goal: 2250 });
  const history = tracker.history(7);
  assert.deepEqual(history.map(day => day.date), ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']);
  assert.equal(history.at(-2).total, 375);
  assert.equal(history.at(-2).goal, 1800);
  assert.deepEqual(history.at(-1), { date: '2027-01-01', goal: 2250, total: 0, entries: [] });
  assert.deepEqual(history[0], { date: '2026-12-26', goal: null, total: 0, entries: [] });
  assert.equal(createHydration(file, options).history(7).at(-2).goal, 1800);
});

test('运行中没有喝水的日期也保存当天目标，历史目标不随当前设置改变', t => {
  const { tracker, clock } = setup(t);
  tracker.configure({ goal: 1750 });
  assert.equal(tracker.view().total, 0);
  clock.date = new Date(2026, 10, 29, 0, 0);
  tracker.view();
  tracker.configure({ goal: 2100 });
  clock.date = new Date(2026, 10, 30, 0, 0);
  tracker.view();
  tracker.configure({ goal: 1900 });
  assert.deepEqual(tracker.history().slice(-3).map(day => [day.date, day.total, day.goal]), [
    ['2026-11-28', 0, 1750], ['2026-11-29', 0, 2100], ['2026-11-30', 0, 1900]
  ]);
});

test('跨日目标保存临时失败后自动重试，恢复存储不漏当天目标或历史记录', t => {
  const { tracker, clock, file, errors, options } = setup(t, new Date(2026, 11, 1, 23, 59));
  tracker.configure({ goal: 1800 });
  const yesterday = tracker.add(250);
  const original = fs.readFileSync(file);
  fs.unlinkSync(file);
  fs.mkdirSync(file);
  fs.writeFileSync(path.join(file, 'do-not-touch'), 'original');
  clock.date = new Date(2026, 11, 2, 0, 0, 1);
  assert.equal(tracker.view().goal, 1800);
  assert.equal(errors.length, 1);
  assert.equal(fs.readFileSync(path.join(file, 'do-not-touch'), 'utf8'), 'original');
  fs.rmSync(file, { recursive: true });
  fs.writeFileSync(file, original);

  assert.equal(tracker.history().at(-1).goal, 1800);
  assert.equal(tracker.view().readError, false);
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(saved.dailyGoals['2026-12-02'], 1800);
  assert.deepEqual(saved.entries, JSON.parse(original).entries);
  assert.equal(tracker.history().at(-2).entries[0].id, yesterday);
  assert.equal(createHydration(file, options).history().at(-1).goal, 1800);
  assert.equal(errors.length, 1);
});

test('旧未补零日期和旧样式可迁移，不捏造历史时间和目标', t => {
  const { file, options, clock } = setup(t, new Date(2026, 0, 3, 10));
  const old = { cup: 250, goal: 1500, interval: 60, reminders: false, card: true, style: 'waterline',
    entries: [{ id: 'old-1', day: '2026-1-2', ml: 250 }] };
  fs.writeFileSync(file, JSON.stringify(old));
  const tracker = createHydration(file, options);
  assert.equal(tracker.view().style, 'panel');
  assert.equal(tracker.view().color, 'blue');
  const previous = tracker.history().at(-2);
  assert.equal(previous.date, '2026-01-02');
  assert.equal(previous.total, 250);
  assert.equal(previous.goal, null);
  assert.equal(previous.entries[0].at, null);
  assert.equal(previous.entries[0].time, null);
  assert.equal(tracker.view().total, 0);
  tracker.configure({ style: 'whale' });
  assert.equal(createHydration(file, options).history().at(-2).entries[0].time, null);
  old.style = 'ring';
  fs.writeFileSync(file, JSON.stringify(old));
  const ring = createHydration(file, options);
  assert.equal(ring.view().style, 'panel');
  assert.equal(ring.view().color, 'violet');
  delete old.style;
  fs.writeFileSync(file, JSON.stringify(old));
  assert.equal(createHydration(file, options).view().style, 'panel');
  clock.date = new Date(2026, 1, 1, 10);
  const month = tracker.history(30);
  assert.equal(month.length, 30);
  assert.equal(month[0].date, '2026-01-03');
  assert.equal(month.at(-1).date, '2026-02-01');
});

test('自定义配置严格校验，非法字段/类型不改内存或磁盘', t => {
  const { tracker, file } = setup(t);
  tracker.add();
  const before = fs.readFileSync(file, 'utf8');
  const invalid = [null, [], 'cup', { entries: [] }, { dailyGoals: {} }, { goal: -1 }, { goal: 20001 },
    { cup: 0 }, { cup: 5001 }, { cup: '250' }, { cup: 2.5 }, { interval: 0 }, { interval: 1441 },
    { interval: Infinity }, { reminders: 1 }, { card: 'yes' }, { style: '__proto__' }, { color: 'red' },
    { colors: { unknown: 'blue' } }, { colors: { panel: 'red' } }, { goal: undefined }];
  for (const patch of invalid) {
    assert.equal(tracker.configure(patch), false, JSON.stringify(patch));
    assert.equal(fs.readFileSync(file, 'utf8'), before);
  }
  for (const amount of [0, -1, 1.5, 5001, '250', NaN]) assert.equal(tracker.add(amount), null);
  assert.equal(tracker.configure({ cup: 1, goal: 0, interval: 1 }), true);
  assert.equal(tracker.add(), tracker.view().lastId);
  assert.equal(tracker.configure({ cup: 5000, goal: 20000, interval: 1440 }), true);
  assert.equal(tracker.view().total, 251);
  assert.throws(() => tracker.history(8), RangeError);
});

test('按样式保存配色，恢复默认保留喝水记录和此前每日目标', t => {
  const { tracker, clock, file, options } = setup(t);
  tracker.configure({ style: 'sprout', color: 'mint', cup: 375, goal: 1800, interval: 45, reminders: true, card: true });
  const id = tracker.add();
  tracker.configure({ style: 'whale', color: 'peach' });
  const copy = tracker.view();
  copy.colors.sprout = 'violet';
  assert.equal(tracker.view().colors.sprout, 'mint');
  clock.date = new Date(2026, 10, 29, 10);
  tracker.configure({ goal: 2400 });
  assert.equal(tracker.resetPreferences(), true);
  const after = tracker.view();
  assert.deepEqual([after.cup, after.goal, after.interval, after.reminders, after.card, after.style, after.color], [250, 2000, 60, false, false, 'panel', 'original']);
  assert.equal(tracker.history().at(-2).total, 375);
  assert.equal(tracker.history().at(-2).goal, 1800);
  assert.equal(tracker.history().at(-2).entries[0].id, id);
  const reloaded = createHydration(file, options);
  assert.equal(reloaded.history().at(-2).total, 375);
  assert.equal(reloaded.cycleStyle(), true);
  assert.equal(reloaded.view().style, Object.keys(CARD_STYLES)[1]);
});

test('当天恢复默认不删除记录，撤销仍按原来的自定义杯量', t => {
  const { tracker } = setup(t);
  tracker.configure({ cup: 375 });
  const id = tracker.add();
  tracker.resetPreferences();
  assert.equal(tracker.view().total, 375);
  assert.equal(tracker.view().lastId, id);
  assert.equal(tracker.undo(), true);
  assert.equal(tracker.view().total, 0);
});

test('桌面尺寸默认小档，旧账本补默认，三档持久化且恢复不丢记录', t => {
  const { tracker, file, options } = setup(t);
  assert.equal(tracker.view().cardSize, 'small');
  const id = tracker.add();
  for (const cardSize of ['medium', 'large', 'small']) {
    assert.equal(tracker.configure({ cardSize }), true);
    assert.equal(createHydration(file, options).view().cardSize, cardSize);
    assert.equal(tracker.view().lastId, id);
  }
  const original = fs.readFileSync(file, 'utf8');
  for (const cardSize of [0, 264, null, 'Large', '__proto__', 'huge']) {
    assert.equal(tracker.configure({ cardSize }), false);
    assert.equal(fs.readFileSync(file, 'utf8'), original);
  }
  const legacy = JSON.parse(original); delete legacy.cardSize;
  fs.writeFileSync(file, JSON.stringify(legacy));
  assert.equal(createHydration(file, options).view().cardSize, 'small');
  tracker.configure({ cardSize: 'large' }); tracker.resetPreferences();
  assert.equal(tracker.view().cardSize, 'small');
  assert.equal(tracker.view().total, 250);
});

test('系统组件动作与一杯原子保存，重送、撤销后重送和重启都不重复记水', t => {
  const { tracker, file, options } = setup(t);
  const operation = 'bce8c811-f29d-47a1-ace8-28a44730b75b';
  const first = tracker.add(250, operation);
  assert.equal(typeof first, 'string');
  assert.equal(tracker.hasWidgetOperation(operation.toUpperCase()), true);
  assert.equal(tracker.add(250, operation), null);
  const reloaded = createHydration(file, options);
  assert.equal(reloaded.add(250, operation), null);
  assert.equal(reloaded.view().total, 250);
  assert.equal(reloaded.undo(), true);
  assert.equal(createHydration(file, options).hasWidgetOperation(operation), true);
  assert.equal(reloaded.add(250, operation), null);
  assert.equal(reloaded.view().total, 0);
  assert.equal(reloaded.add(250, 'invalid-token'), null);
  const backup = fs.readFileSync(file, 'utf8');
  fs.unlinkSync(file); fs.mkdirSync(file);
  const failed = '309e0884-3bdc-460e-a915-10fd6b2f6473';
  assert.equal(reloaded.add(250, failed), null);
  assert.equal(reloaded.hasWidgetOperation(failed), false, '写失败不能先消费操作');
  fs.rmdirSync(file); fs.writeFileSync(file, backup);
  assert.equal(typeof reloaded.add(250, failed), 'string');
});

test('损坏或未来格式的文件不覆盖，不能把读取失败当作正常空记录', t => {
  const { file, options, errors } = setup(t);
  const invalidFiles = ['{broken', JSON.stringify({ version: 3 }), JSON.stringify({ cup: 250, goal: 2000, interval: 60,
    reminders: false, card: true, entries: [{ id: 'bad', day: '2026-02-30', ml: 250 }] })];
  for (const original of invalidFiles) {
    fs.writeFileSync(file, original);
    const tracker = createHydration(file, options);
    assert.equal(tracker.view().readError, true);
    assert.deepEqual(tracker.history(), []);
    assert.equal(tracker.add(), null);
    assert.equal(tracker.configure({ goal: 1500 }), false);
    assert.equal(tracker.resetPreferences(), false);
    assert.equal(tracker.due(new Date(2027, 0, 1, 10)), false);
    assert.equal(fs.readFileSync(file, 'utf8'), original);
  }
  assert.equal(errors.length, invalidFiles.length);
});

test('写入/替换失败时保持旧数据和内存，没有半条记录或残留临时文件', t => {
  const { file, tracker, errors, changes } = setup(t);
  const id = tracker.add();
  const backup = fs.readFileSync(file, 'utf8');
  const eventCount = changes.length;
  fs.unlinkSync(file);
  fs.mkdirSync(file);
  fs.writeFileSync(path.join(file, 'do-not-touch'), 'original');
  assert.equal(tracker.add(500), null);
  assert.equal(tracker.configure({ cup: 500 }), false);
  assert.equal(tracker.undo(id), false);
  assert.equal(tracker.view().total, 250);
  assert.equal(tracker.view().cup, 250);
  assert.equal(changes.length, eventCount);
  assert.equal(fs.readFileSync(path.join(file, 'do-not-touch'), 'utf8'), 'original');
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['hydration.json']);
  assert.equal(errors.length, 3);
  fs.rmSync(file, { recursive: true });
  fs.writeFileSync(file, backup);
  assert.equal(tracker.add(500) !== null, true);
  assert.equal(createHydration(file).view(new Date(2026, 10, 28)).total, 750);
});

test('稍后只触发一次，提醒按实际截止时间重排，避开夜间和已达标', t => {
  const { tracker, clock } = setup(t, new Date(2026, 10, 28, 19, 0));
  tracker.resetReminder(10, true);
  clock.date = new Date(2026, 10, 28, 19, 9, 59);
  assert.equal(tracker.due(), false);
  clock.date = new Date(2026, 10, 28, 19, 10);
  assert.equal(tracker.due(), true);
  assert.equal(tracker.due(), false);
  clock.date = new Date(2026, 10, 28, 19, 50);
  assert.equal(tracker.due(), false);
  tracker.configure({ reminders: true, interval: 30, goal: 1000 });
  tracker.add(500);
  tracker.add(500);
  clock.date = new Date(2026, 10, 28, 20, 20);
  assert.equal(tracker.due(), false);
  tracker.undo();
  clock.date = new Date(2026, 10, 28, 21, 0);
  assert.equal(tracker.due(), true);
  assert.equal(tracker.due(), false);
  clock.date = new Date(2026, 10, 28, 22, 0);
  assert.equal(tracker.due(), false);
  clock.date = new Date(2026, 10, 29, 7, 59);
  assert.equal(tracker.due(), false);
  tracker.resetReminder(1, true);
  clock.date = new Date(2026, 10, 29, 8, 0);
  assert.equal(tracker.due(), true);
});

test('不设目标可提醒，停用提醒和非法稍后参数不产生额外提醒', t => {
  const { tracker, clock } = setup(t);
  tracker.configure({ goal: 0, reminders: true, interval: 1 });
  tracker.add(5000);
  clock.date = new Date(2026, 10, 28, 10, 13, 34);
  assert.equal(tracker.due(), true);
  tracker.configure({ reminders: false });
  assert.equal(tracker.resetReminder(0, true), false);
  assert.equal(tracker.resetReminder(10, 'yes'), false);
  clock.date = new Date(2026, 10, 28, 10, 30);
  assert.equal(tracker.due(), false);
});

test('近30天逐自然日生成，跨闰年和夏令时仍连续且不丢日期', t => {
  const { file } = setup(t);
  const modulePath = path.resolve(__dirname, '../lib/hydration.js');
  const program = `
    const { createHydration } = require(${JSON.stringify(modulePath)});
    let date = new Date(2024, 2, 11, 0, 1);
    const tracker = createHydration(${JSON.stringify(file)}, { now: () => date });
    const dates = tracker.history(30).map(day => day.date);
    date = new Date(2024, 10, 4, 0, 1);
    const fall = tracker.history(7).map(day => day.date);
    console.log(JSON.stringify({ dates, fall }));
  `;
  const child = spawnSync(process.execPath, ['-e', program], { encoding: 'utf8', env: { ...process.env, TZ: 'America/New_York' } });
  assert.equal(child.status, 0, child.stderr);
  const result = JSON.parse(child.stdout);
  assert.equal(result.dates.length, 30);
  assert.equal(new Set(result.dates).size, 30);
  assert.equal(result.dates[0], '2024-02-11');
  assert.equal(result.dates.at(-1), '2024-03-11');
  assert.ok(result.dates.includes('2024-02-29'));
  assert.deepEqual(result.fall, ['2024-10-29', '2024-10-30', '2024-10-31', '2024-11-01', '2024-11-02', '2024-11-03', '2024-11-04']);
});
