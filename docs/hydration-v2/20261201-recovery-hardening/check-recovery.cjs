'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const assert = require('node:assert/strict'), vm = require('node:vm');
const { EventEmitter } = require('node:events');
if (!process.versions.electron) {
  const { spawnSync } = require('node:child_process');
  const result = spawnSync(require('electron'), [__filename, ...process.argv.slice(2)], {
    stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '' }, timeout: 30000
  });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}
const { app } = require('electron');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-recovery-package-'));
fs.mkdirSync(path.join(temporary, 'electron-profile'));
app.setPath('userData', path.join(temporary, 'electron-profile'));
app.setActivationPolicy('prohibited');
const source = path.resolve(process.argv[2]);
const destination = path.resolve(process.argv[3]);
const main = fs.readFileSync(path.join(source, 'main.js'), 'utf8');
const { createHydrationWindow } = require(path.join(source, 'lib/hydration-window'));
const realSync = require(path.join(source, 'lib/native-widget-sync'));
const realReload = require(path.join(source, 'lib/native-widget-reload'));
const flush = () => new Promise(resolve => setImmediate(resolve));
const result = { source, syntheticStateOnly: true, realAppStarted: false, actualWidgetCenterCalled: false,
  workAreaCases: [], refreshCases: [] };

async function checkCard(menuOpen) {
  const display = { id: 1, workArea: { x: -800, y: 0, width: 800, height: 600 } };
  const screen = Object.assign(new EventEmitter(), {
    getAllDisplays: () => [display], getPrimaryDisplay: () => display, getDisplayMatching: () => display
  });
  class Window extends EventEmitter {
    constructor(options) {
      super(); this.bounds = { x: options.x, y: options.y, width: options.width, height: options.height };
      this.visible = false; this.destroyed = false;
      this.webContents = Object.assign(new EventEmitter(), { setWindowOpenHandler() {}, send() {} });
    }
    loadFile() { return Promise.resolve(); }
    setHiddenInMissionControl() {}
    isDestroyed() { return this.destroyed; }
    isVisible() { return this.visible; }
    getBounds() { return { ...this.bounds }; }
    setBounds(bounds) { this.bounds = { ...bounds }; }
    showInactive() { this.visible = true; }
    hide() { this.visible = false; }
    focus() {}
    destroy() { this.destroyed = true; this.emit('closed'); }
  }
  const card = createHydrationWindow({ BrowserWindow: Window, screen, getState: () => ({ card: true, cardSize: 'small' }) });
  try {
    card.show(); await flush();
    const window = card.getWindow();
    window.setBounds({ x: -220, y: 400, width: 180, height: 180 });
    if (menuOpen) assert(card.setMenuVisible(true));
    const start = main.indexOf('function registerDisplayRecovery()');
    const end = main.indexOf('\nasync function bootstrap()', start);
    assert(start > 0 && end > start);
    let bubbleCalls = 0;
    vm.runInNewContext(main.slice(start, end) + '\nregisterDisplayRecovery();', {
      screen, windowMotion: { refreshWorkArea: () => true }, hydrationCard: card,
      repositionBubble: () => bubbleCalls++, petWindow: null, shortcutWindow: null
    });
    display.workArea.height = 500;
    screen.emit('display-metrics-changed', {}, display, ['workArea']);
    const visible = window.getBounds();
    assert(visible.y >= 0 && visible.y + visible.height <= 500);
    assert.equal(window.isVisible(), true);
    assert.equal(bubbleCalls, 1);
    if (menuOpen) card.setMenuVisible(false);
    const closed = window.getBounds();
    assert.deepEqual([closed.width, closed.height], [180, 180]);
    assert(closed.y >= 0 && closed.y + closed.height <= 500);
    card.hide();
    display.workArea.height = 480;
    screen.emit('display-metrics-changed', {}, display, ['workArea']);
    assert.equal(window.isVisible(), false, 'Recovery must not reveal a hidden card');
    result.workAreaCases.push({ menuOpen, visibleBounds: visible, closedBounds: closed, hiddenStayedHidden: true });
  } finally { card.destroy(); }
}

async function checkRefresh(hydrationDevelopment) {
  const folder = path.join(temporary, hydrationDevelopment ? 'hydration' : 'store');
  const profile = path.join(folder, 'profile'), resources = path.join(folder, 'Synthetic.app/Contents/Resources');
  const helper = path.join(resources, '../Helpers/QiuqiuWidgetBridge');
  fs.mkdirSync(profile, { recursive: true }); fs.mkdirSync(resources, { recursive: true });
  fs.mkdirSync(path.dirname(helper), { recursive: true });
  fs.writeFileSync(helper, 'synthetic fixture, never executed', { mode: 0o700 });
  fs.writeFileSync(path.join(resources, 'QiuqiuWidgetBridge.json'), '{}');
  fs.writeFileSync(path.join(profile, 'hydration.json'), JSON.stringify({ version: 1, cup: 250, goal: 2000, entries: [] }));
  let publications = 0, attempts = 0, available = false, sync;
  const requested = [], errors = [], powerMonitor = new EventEmitter();
  const spawn = () => {
    publications++;
    const child = Object.assign(new EventEmitter(), { pid: 1, stdout: new EventEmitter(), stdin: new EventEmitter(), kill() {} });
    child.stdin.end = () => setImmediate(() => {
      child.stdout.emit('data', Buffer.from(JSON.stringify({ ok: true, state: 'ready', todo: { changed: !hydrationDevelopment }, weather: { changed: false }, hydration: { changed: false } })));
      child.emit('close', 0);
    });
    return child;
  };
  const load = () => {
    attempts++;
    if (!available) throw Error('synthetic /private/module failure');
    return { reload(kinds) { requested.push([...kinds]); return kinds.length; } };
  };
  const dependencies = { platform: 'darwin', release: '25.0.0', spawn,
    watch: () => Object.assign(new EventEmitter(), { close() {} }), pollMs: 1000000 };
  const start = main.indexOf("  if (process.platform === 'darwin' && app.isPackaged && (process.mas === true || IS_HYDRATION_DEV)) {");
  const end = main.indexOf('\n  if (pendingNativeWidgetAction)', start);
  assert(start > 0 && end > start);
  const context = vm.createContext({ process: { platform: 'darwin', mas: !hydrationDevelopment, resourcesPath: resources },
    app: { isPackaged: true, getPath: () => profile }, IS_HYDRATION_DEV: hydrationDevelopment,
    powerMonitor, writeError: (_context, error) => errors.push(error), require(name) {
      if (name === './lib/native-widget-reload') return { createNativeWidgetReloader: () => realReload.createNativeWidgetReloader({ load }) };
      assert.equal(name, './lib/native-widget-sync');
      return { createNativeWidgetSync(options) { sync = realSync.createNativeWidgetSync(options, dependencies); return sync; } };
    } });
  try {
    vm.runInContext('let nativeWidgetSync;\n' + main.slice(start, end), context);
    await sync.start();
    assert.equal(publications, 1);
    assert.equal(attempts, 1);
    assert.equal(requested.length, 0);
    assert.deepEqual(errors.map(error => error.code), ['REFRESH_CALLBACK']);
    assert(!JSON.stringify(errors).includes('/private/'));
    available = true;
    await sync.refresh();
    assert.equal(publications, 1, 'Retry must not republish unchanged data');
    assert.equal(attempts, 2);
    assert.deepEqual(requested[0], hydrationDevelopment ? [...realReload.HYDRATION_KINDS] : [...realReload.TODO_KINDS]);
    await sync.refresh();
    assert.equal(attempts, 2, 'Success clears pending kinds; unchanged refresh must not force a reload');
    powerMonitor.emit('resume'); await sync.refresh();
    assert.equal(attempts, 2, 'Resume must not force an already completed reload');
    result.refreshCases.push({ mode: hydrationDevelopment ? 'hydration-development' : 'store', publications, attempts, requested,
      unchangedDataNotRepublished: true, noReloadAfterSuccess: true, errorsSanitized: true });
  } finally { sync?.dispose(); }
}

app.whenReady().then(async () => {
  await checkCard(false); await checkCard(true);
  await checkRefresh(true); await checkRefresh(false);
  fs.writeFileSync(destination, JSON.stringify({ passed: true, ...result }, null, 2) + '\n');
  console.log(JSON.stringify({ passed: true, workAreaCases: result.workAreaCases.length, refreshCases: result.refreshCases.length }));
}).then(() => { fs.rmSync(temporary, { recursive: true, force: true }); app.exit(0); })
  .catch(error => { console.error(error); fs.rmSync(temporary, { recursive: true, force: true }); app.exit(1); });
