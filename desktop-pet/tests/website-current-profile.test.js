'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const main = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
function flags(pkg, mas = false, argv = []) {
  const start = main.indexOf('const ACCEPTANCE_KIND =');
  const end = main.indexOf('const APP_WEBSITE =', start);
  const context = { process: { mas, platform: 'darwin', argv }, require: name => name === '../package.json' ? pkg : require(name.startsWith('./lib/') ? '../' + name.slice(2) : name) };
  return vm.runInNewContext(main.slice(start, end) + ';({managed:IS_STORE_BUILD,first:FIRST_RELEASE,acceptance:IS_ACCEPTANCE,direct:IS_DIRECT_BUILD,providers:STORE_PROVIDERS})', context);
}
test('website current profile keeps the latest unified connections without pretending to be MAS or acceptance', () => {
  const actual = flags({ qiuqiuDistribution: 'website', qiuqiuReleaseProfile: 'website-current' });
  assert.equal(actual.managed, true);
  assert.equal(actual.first, true);
  assert.equal(actual.acceptance, false);
});
test('MAS and legacy non-MAS profile decisions keep their existing behavior', () => {
  assert.equal(flags({ qiuqiuReleaseProfile: 'mas-first' }, true).first, true);
  assert.equal(flags({ qiuqiuReleaseProfile: 'mas-first' }, false).managed, false);
});
test('website with current connection UI still offers its GitHub DMG download', () => {
  const code = main.slice(main.indexOf('function aboutReleaseState('), main.indexOf('function activeChat()'));
  const fn = vm.runInNewContext(code + ';aboutReleaseState', { IS_STORE_BUILD: true, IS_APP_STORE_BUILD: false,
    aboutUpdateState: {}, getDownloadFallbacks: () => ({ browser: 'https://example.test/Qiuqiu.dmg', domestic: null }) });
  const result = fn({ currentVersion: '1.0.3', latestVersion: '1.0.4', hasUpdate: true, installer: { name: 'Qiuqiu-1.0.4-macOS-arm64.dmg' } });
  assert.equal(result.downloadAvailable, true);
  assert.equal(result.browserDownloadAvailable, true);
});
test('website about and privacy IPC stay on the website channel even with the current profile', async () => {
  const handlers = new Map(), opened = [];
  const code = main.slice(main.indexOf("  ipcMain.handle('pet:about-get'"), main.indexOf("  ipcMain.on('pet:about-close'"));
  vm.runInNewContext(code, { ipcMain: { handle: (name, fn) => handlers.set(name, fn) },
    FIRST_RELEASE: true, IS_STORE_BUILD: true, IS_APP_STORE_BUILD: false,
    fromAboutWindow: () => true, app: { getVersion: () => '1.0.4' }, APP_WEBSITE: 'https://qiuqiu.pet/', aboutUpdateState: {},
    aboutWindow: { webContents: { mainFrame: true } },
    path, __dirname: path.join(__dirname, '..'), pathToFileURL: require('node:url').pathToFileURL,
    shell: { openExternal: async url => { opened.push(url); } } });
  const about = handlers.get('pet:about-get')({});
  assert.notEqual(about.storeBuild, true);
  const url = require('node:url').pathToFileURL(path.join(__dirname, '../about.html')).href;
  const frame = {}, sender = { mainFrame: frame, getURL: () => url };
  await handlers.get('pet:about-privacy')({ sender, senderFrame: frame });
  assert.deepEqual(opened, ['https://qiuqiu.pet/privacy/']);
});
test('website current profile checks GitHub releases rather than App Store lookup', async () => {
  const code = main.slice(main.indexOf('function checkForUpdates('), main.indexOf('function scheduleUpdateCheck('));
  const calls = [], context = { IS_STORE_BUILD: true, IS_APP_STORE_BUILD: false, IS_ACCEPTANCE: false, IS_SMOKE_TEST: false,
    process: { mas: false, env: {} }, downloadFlight: null, isQuitting: false, screenLocked: false,
    settings: { autoUpdateCheck: true }, updateCheck: null, updateCheckManual: false, lastUpdateResult: null,
    lastUpdateCheckAt: 0, app: { getVersion: () => '1.0.4', getLocaleCountryCode: () => 'cn' },
    chatWindow: null, aboutUpdateState: {}, availableUpdate: null,
    checkLatestRelease: async () => { calls.push('github'); return { hasUpdate: false, latestVersion: '1.0.4' }; },
    checkMacStoreRelease: async () => { calls.push('app-store'); return { hasUpdate: false, latestVersion: '1.0.2' }; },
    refreshTrayMenu() {}, setAboutUpdate() {}, aboutReleaseState: x => x };
  const fn = vm.runInNewContext(code + ';checkForUpdates', context);
  await fn();
  assert.deepEqual(calls, ['github']);
});
test('website provider runtime uses explicit selected directory access with no sandbox API or diagnostic bypass', async t => {
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'qiuqiu-website-runtime-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const prompts = [], { createMasProviderRuntime } = require('../lib/mas-provider-runtime');
  let runtime;
  assert.doesNotThrow(() => { runtime = createMasProviderRuntime({ directDistribution: true, firstRelease: true, installedCodex: true,
    app: { getPath: () => root }, dialog: { showOpenDialog: async options => { prompts.push(options); return { canceled: true, filePaths: [] }; } } }); });
  t.after(() => runtime.close());
  assert.equal((await runtime.getState()).mode, 'website-selected-directories');
  assert.equal((await runtime.ensureDirectory('codex', { interactive: false })).status, 'needs-authorization');
  assert.equal(prompts.length, 0);
  assert.equal((await runtime.authorizeInstalledCodex('app', new AbortController().signal)).status, 'cancelled');
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].securityScopedBookmarks, undefined);
});

test('website current retains all three released connections and isolates MAS/calendar candidates', () => {
  const pkg = { qiuqiuDistribution: 'website', qiuqiuReleaseProfile: 'website-current' };
  const website = flags(pkg);
  assert.equal(website.direct, true); assert.deepEqual(Array.from(website.providers), ['codex', 'zcode', 'workbuddy']);
  for (const actual of [flags(pkg, true), flags(pkg, false, ['--mas-candidate']), flags({ ...pkg, qiuqiuAcceptance: 'calendar' })]) {
    assert.equal(actual.direct, false);
  }
});

test('native widget synchronization requires packaged MAS or explicit website widget artifacts', () => {
  const start = main.indexOf("  if (process.platform === 'darwin' && app.isPackaged && (process.mas === true ||");
  const end = main.indexOf('  if (pendingNativeWidgetAction)', start);
  assert.ok(start >= 0 && end > start);
  function starts({ mas = false, direct = false, packaged = true, artifacts = false, hydrationDev = false } = {}) {
    let started = 0;
    vm.runInNewContext(main.slice(start, end), { process: { platform: 'darwin', mas, resourcesPath: '/synthetic/Qiuqiu.app/Contents/Resources' },
      app: { isPackaged: packaged, getPath: () => '/synthetic/userData' }, IS_DIRECT_BUILD: direct, IS_HYDRATION_DEV: hydrationDev,
      require: name => name === '../package.json' ? { qiuqiuNativeWidgets: artifacts } : {
        createNativeWidgetReloader: () => ({ queue() {}, flush() {} }),
        createNativeWidgetSync: options => {
          assert.equal(typeof options.onPublished, 'function'); assert.equal(typeof options.onRefreshed, 'function');
          return { start() { started++; } };
        } },
      powerMonitor: { on() {} } });
    return started;
  }
  assert.equal(starts({ mas: true }), 1);
  assert.equal(starts({ hydrationDev: true }), 1);
  assert.equal(starts({ direct: true, artifacts: true }), 1);
  for (const options of [{}, { direct: true }, { artifacts: true }, { direct: true, artifacts: true, packaged: false }]) assert.equal(starts(options), 0);
});
