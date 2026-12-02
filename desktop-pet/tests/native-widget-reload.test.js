'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { reloadNativeWidgetChanges, createNativeWidgetReloader, TODO_KINDS, WEATHER_KINDS, HYDRATION_KINDS } = require('../lib/native-widget-reload');
test('parent requests only the timelines affected by a successful publication', () => {
  let kinds;
  const load = () => ({ reload(value) { kinds = value; return value.length; } });
  assert.equal(reloadNativeWidgetChanges({ ok: true, todo: { changed: true }, weather: { changed: false } }, load), 6);
  assert.deepEqual(kinds, TODO_KINDS);
  assert.equal(reloadNativeWidgetChanges({ ok: true, weather: { changed: true } }, load), 2);
  assert.deepEqual(kinds, WEATHER_KINDS);
});
test('unchanged, failed or malformed reports do not load a native module or refresh timelines', () => {
  const load = () => { throw Error('must not load'); };
  for (const report of [null, {}, { ok: false, todo: { changed: true } }, { ok: true }, { ok: true, todo: { changed: 1 } }]) {
    assert.equal(reloadNativeWidgetChanges(report, load), 0);
  }
});

test('hydration publications reload only the new dedicated kind',()=>{
  let received;
  const load=()=>({reload:kinds=>(received=kinds,kinds.length)});
  assert.equal(reloadNativeWidgetChanges({ok:true,hydration:{changed:true}},load),1);
  assert.deepEqual(received,HYDRATION_KINDS);
  assert.deepEqual(received,['QiuqiuNativeHydrationWater']);
});

test('recovery: queued reports merge supported kinds and a successful flush clears them', () => {
  const calls = [];
  const reloader = createNativeWidgetReloader({ load: () => ({ reload(kinds) { calls.push(kinds); return kinds.length; } }) });
  assert.equal(reloader.queue({ ok: true, hydration: { changed: true } }), 1);
  assert.equal(reloader.queue({ ok: true, hydration: { changed: true }, todo: { changed: true } }), 7);
  assert.equal(reloader.queue({ ok: true, weather: { changed: true } }), 9);
  for (const report of [null, {}, { ok: false, todo: { changed: true } }, { ok: true, hydration: { changed: 1 } }]) {
    assert.equal(reloader.queue(report), 9, 'invalid and unchanged reports do not clear pending kinds');
  }
  assert.equal(calls.length, 0, 'queueing does not issue a native request');
  assert.equal(reloader.flush(), 9);
  assert.deepEqual(calls[0], [...HYDRATION_KINDS, ...TODO_KINDS, ...WEATHER_KINDS]);
  assert.equal(reloader.flush(), 0);
  assert.equal(calls.length, 1, 'successful kinds are not refreshed again');
});

test('recovery: native failure retains all pending kinds without exposing its error text', () => {
  const calls = [];
  let available = false;
  const reloader = createNativeWidgetReloader({ load: () => {
    if (!available) throw Error('PRIVATE NATIVE FAILURE /private/profile');
    return { reload(kinds) { calls.push(kinds); return kinds.length; } };
  } });
  reloader.queue({ ok: true, todo: { changed: true } });
  assert.throws(() => reloader.flush(), error => {
    assert.equal(error.code, 'WIDGET_RELOAD_UNAVAILABLE');
    assert.equal(String(error).includes('PRIVATE'), false);
    assert.equal(String(error).includes('/private/profile'), false);
    return true;
  });
  reloader.queue({ ok: true, hydration: { changed: true } });
  available = true;
  assert.equal(reloader.flush(), 7);
  assert.deepEqual(new Set(calls[0]), new Set([...TODO_KINDS, ...HYDRATION_KINDS]));
  assert.equal(reloader.flush(), 0);
});

test('recovery: invalid native counts retain pending work and each flush attempts it once', () => {
  const results = [undefined, null, '1', 0, -1, 0.5, 2, NaN];
  let attempts = 0, result;
  const reloader = createNativeWidgetReloader({ load: () => ({ reload() { attempts++; return result; } }) });
  reloader.queue({ ok: true, hydration: { changed: true } });
  for (result of results) assert.throws(() => reloader.flush(), { code: 'WIDGET_RELOAD_UNAVAILABLE' });
  assert.equal(attempts, results.length);
  result = 1;
  assert.equal(reloader.flush(), 1);
  assert.equal(reloader.flush(), 0);
  assert.equal(attempts, results.length + 1);
});

test('recovery: a report queued during a flush remains pending for the next flush', () => {
  let attempts = 0;
  const reloader = createNativeWidgetReloader({ load: () => ({ reload(kinds) {
    attempts++;
    if (attempts === 1) {
      reloader.queue({ ok: true, hydration: { changed: true }, weather: { changed: true } });
      assert.equal(reloader.flush(), 0, 'a nested flush cannot recurse into native reload');
    }
    return kinds.length;
  } }) });
  reloader.queue({ ok: true, hydration: { changed: true } });
  assert.equal(reloader.flush(), 1);
  assert.equal(reloader.flush(), 3, 'even a newly queued instance of the same kind is retained');
  assert.equal(reloader.flush(), 0);
  assert.equal(attempts, 2);
});
