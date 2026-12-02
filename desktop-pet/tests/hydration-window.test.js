const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { setImmediate: flush } = require('node:timers/promises');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const { createHydrationWindow } = require('../lib/hydration-window');

function fixture(load = () => Promise.resolve()) {
  const windows = [], errors = [], sent = [];
  const state = { card: true, total: 0 };
  let suppressed = false;
  const display = { workArea: { x: 0, y: 25, width: 1440, height: 875 } };
  class NativeWindow extends EventEmitter {
    constructor(options) {
      super(); this.options = options; this.bounds = { x: options.x, y: options.y, width: options.width, height: options.height };
      this.destroyed = false; this.visible = false;
      this.webContents = new EventEmitter();
      this.webContents.mainFrame = {};
      this.webContents.getURL = () => this.url;
      this.webContents.setWindowOpenHandler = handler => { this.openHandler = handler; };
      this.webContents.send = (...args) => sent.push(args);
      windows.push(this);
    }
    setHiddenInMissionControl() {}
    loadFile(file) { this.url = pathToFileURL(file).href; return load(windows.length); }
    isDestroyed() { return this.destroyed; }
    isVisible() { return this.visible; }
    showInactive() { this.visible = true; }
    hide() { this.visible = false; }
    destroy() { this.destroyed = true; this.visible = false; this.emit('closed'); }
    getBounds() { return { ...this.bounds }; }
    setBounds(bounds) { this.bounds = { ...bounds }; }
  }
  const card = createHydrationWindow({ BrowserWindow: NativeWindow,
    screen: { getPrimaryDisplay: () => display, getAllDisplays: () => [display] },
    getState: () => ({ ...state }), isSuppressed: () => suppressed, onError: error => errors.push(error) });
  return { card, windows, errors, sent, state, display, suppress(value) { suppressed = value; } };
}

test('喝水窗口隔离页面与主frame来源，隐藏状态仅允许初始读取', async t => {
  let resolveLoad;
  const f = fixture(() => new Promise(resolve => { resolveLoad = resolve; }));
  t.after(() => f.card.destroy());
  assert.equal(f.card.show(), true);
  const win = f.windows[0];
  const event = { sender: win.webContents, senderFrame: win.webContents.mainFrame };
  assert.equal(win.options.webPreferences.contextIsolation, true);
  assert.equal(win.options.webPreferences.nodeIntegration, false);
  assert.equal(win.options.webPreferences.sandbox, true);
  assert.equal(f.card.from(event), false);
  assert.equal(f.card.from(event, false), true);
  resolveLoad(); await flush();
  assert.equal(f.card.from(event), true);
  assert.equal(f.card.from({ ...event, senderFrame: {} }), false);
  assert.equal(f.card.from({ sender: { getURL: () => win.url }, senderFrame: event.senderFrame }), false);
  const originalURL = win.url; win.url = 'https://example.com';
  assert.equal(f.card.from(event), false); win.url = originalURL;
  assert.equal(win.openHandler().action, 'deny');
  for (const type of ['will-navigate', 'will-attach-webview']) {
    let prevented = false; win.webContents.emit(type, { preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
  }
  f.card.hide();
  assert.equal(f.card.from(event), false);
  assert.equal(f.card.from(event, false), true);
});

test('加载中锁屏不会重显，恢复后同步真实状态；关闭偏好保持隐藏', async t => {
  let resolveLoad;
  const f = fixture(() => new Promise(resolve => { resolveLoad = resolve; }));
  t.after(() => f.card.destroy());
  f.card.show();
  f.suppress(true); f.card.hide();
  resolveLoad(); await flush();
  assert.equal(f.windows[0].visible, false);
  f.state.total = 375;
  f.suppress(false); f.card.sync();
  assert.equal(f.windows[0].visible, true);
  assert.equal(f.sent.at(-1)[1].total, 375);
  f.state.card = false; f.card.sync();
  assert.equal(f.windows[0].visible, false);
  assert.equal(f.card.show(), false);
});

test('喝水窗口加载失败或渲染崩溃后，下次操作可重新创建', async t => {
  const f = fixture(index => index === 1 ? Promise.reject(new Error('load failed')) : Promise.resolve());
  t.after(() => f.card.destroy());
  f.card.show(); await flush();
  assert.equal(f.windows[0].destroyed, true);
  assert.equal(f.errors.length, 1);
  f.card.show(); await flush();
  assert.equal(f.windows[1].visible, true);
  f.windows[1].webContents.emit('render-process-gone');
  assert.equal(f.card.getWindow(), null);
  f.card.show(); await flush();
  assert.equal(f.windows[2].visible, true);
});

test('拔掉显示器后仅恢复喝水卡位置，仍保留所选大档尺寸', async t => {
  const f = fixture(); t.after(() => f.card.destroy());
  f.state.cardSize = 'large';
  f.card.show(); await flush();
  const win = f.windows[0];
  win.setBounds({ x: -2000, y: -1000, width: 264, height: 264 });
  f.card.reposition();
  assert.equal(win.bounds.width, 264);
  assert.equal(win.bounds.height, 264);
  assert.ok(win.bounds.x >= f.display.workArea.x);
  assert.ok(win.bounds.y >= f.display.workArea.y);
  assert.ok(win.bounds.x + win.bounds.width <= f.display.workArea.x + f.display.workArea.width);
  assert.ok(win.bounds.y + win.bounds.height <= f.display.workArea.y + f.display.workArea.height);
});

test('桌面默认小档，切换三档即时调整原窗口且不会越出屏幕', async t => {
  const f = fixture(); t.after(() => f.card.destroy());
  f.card.show(); await flush();
  const win = f.windows[0];
  assert.deepEqual([win.bounds.width, win.bounds.height], [180, 180]);
  win.setBounds({ x: 1255, y: 715, width: 180, height: 180 });
  for (const [cardSize, edge] of [['large', 264], ['medium', 216], ['small', 180]]) {
    f.state.cardSize = cardSize; f.card.sync();
    assert.equal(f.windows.length, 1, '切尺寸不重建窗口或中断当前记录');
    assert.deepEqual([win.bounds.width, win.bounds.height], [edge, edge]);
    assert.ok(win.bounds.x >= 0 && win.bounds.y >= 25);
    assert.ok(win.bounds.x + edge <= 1440 && win.bounds.y + edge <= 900);
    assert.equal(f.sent.at(-1)[1].cardSize, cardSize);
  }
  f.suppress(true); f.card.hide();
  f.state.cardSize = 'large'; f.card.sync();
  assert.equal(win.visible, false, '后台改尺寸不突破锁屏隐藏规则');
  assert.equal(win.bounds.width, 264);
  f.suppress(false); f.card.sync();
  assert.equal(win.visible, true);
});

test('小卡菜单临时扩展空间不裁切，关闭/失焦/锁屏恢复原卡尺寸和位置', async t => {
  const f = fixture(); t.after(() => f.card.destroy());
  f.card.show(); await flush();
  const win = f.windows[0], original = win.getBounds();
  assert.equal(f.card.setMenuVisible('true'), false);
  assert.equal(f.card.setMenuVisible(true), true);
  assert.deepEqual([win.bounds.width, win.bounds.height], [248, 310]);
  assert(win.bounds.y + win.bounds.height <= f.display.workArea.y + f.display.workArea.height);
  assert.equal(f.state.cardSize, undefined, '打开菜单不改偏好');
  f.card.setMenuVisible(false);
  assert.deepEqual(win.getBounds(), original);
  f.card.setMenuVisible(true); win.emit('blur');
  assert.deepEqual(win.getBounds(), original);
  f.card.setMenuVisible(true); f.suppress(true); f.card.sync();
  assert.deepEqual(win.getBounds(), original);
  assert.equal(win.visible, false);
  assert.equal(f.card.setMenuVisible(true), false);
});

test('三档菜单围绕原卡中心展开，卡片视觉位置保持且关闭复位', async t => {
  for (const [cardSize, edge] of [['small', 180], ['medium', 216], ['large', 264]]) {
    const f = fixture(); t.after(() => f.card.destroy());
    f.state.cardSize = cardSize;
    f.card.show(); await flush();
    const win = f.windows[0];
    const original = { x: 500, y: 300, width: edge, height: edge };
    win.setBounds(original);
    f.card.setMenuVisible(true);
    const expanded = win.getBounds(), offset = f.sent.at(-1)[1].cardWindowOffset;
    assert.equal(expanded.x + expanded.width / 2, original.x + edge / 2, `${cardSize}水平居中`);
    assert.equal(expanded.y + expanded.height / 2, original.y + edge / 2, `${cardSize}垂直居中`);
    assert.deepEqual({ x: expanded.x + offset.x, y: expanded.y + offset.y }, { x: original.x, y: original.y });
    f.card.setMenuVisible(false);
    assert.deepEqual(win.getBounds(), original);
    assert.deepEqual(f.sent.at(-1)[1].cardWindowOffset, { x: 0, y: 0 });
  }
});

test('边缘卡片菜单约束在屏幕内，扩窗偏移不移动卡片且关闭保持原位', async t => {
  const f = fixture(); t.after(() => f.card.destroy());
  f.card.show(); await flush();
  const win = f.windows[0], area = f.display.workArea;
  for (const [x, y] of [[0, 25], [1260, 25], [0, 720], [1260, 720]]) {
    const original = { x, y, width: 180, height: 180 };
    win.setBounds(original);
    f.card.setMenuVisible(true);
    const expanded = win.getBounds(), offset = f.sent.at(-1)[1].cardWindowOffset;
    assert(expanded.x >= area.x && expanded.y >= area.y);
    assert(expanded.x + expanded.width <= area.x + area.width);
    assert(expanded.y + expanded.height <= area.y + area.height);
    assert.deepEqual({ x: expanded.x + offset.x, y: expanded.y + offset.y }, { x, y });
    f.card.setMenuVisible(false);
    assert.deepEqual(win.getBounds(), original);
  }
});

test('喝水preload拒绝未知操作，订阅回调可解除且不泄露IPC事件', async () => {
  let bridge;
  const ipc = new EventEmitter(), invoked = [];
  ipc.invoke = (...args) => { invoked.push(args); return Promise.resolve({ ok: true }); };
  const file = path.resolve(__dirname, '../hydration-card-preload.js');
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    require(name) {
      assert.equal(name, 'electron');
      return { contextBridge: { exposeInMainWorld(name, value) { assert.equal(name, 'hydration'); bridge = value; } }, ipcRenderer: ipc };
    }
  }, { filename: file });
  assert.equal((await bridge.action('delete-records')).ok, false);
  assert.equal(invoked.length, 0);
  await bridge.action('configure', { cup: 375 });
  assert.equal(invoked[0][0], 'hydration:action');
  assert.equal(invoked[0][1], 'configure');
  assert.equal(invoked[0][2].cup, 375);
  let received = null;
  const unsubscribe = bridge.onState((...args) => { received = args; });
  ipc.emit('hydration:state', { secret: true }, { total: 375 });
  assert.deepEqual(received, [{ total: 375 }]);
  unsubscribe(); received = null;
  ipc.emit('hydration:state', {}, { total: 625 });
  assert.equal(received, null);
  assert.equal(ipc.listenerCount('hydration:state'), 0);
});
