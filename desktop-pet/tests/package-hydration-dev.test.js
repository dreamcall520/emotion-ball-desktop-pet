'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const mac = require('../scripts/package-mac');
const release = require('../scripts/mas-release-profile');
const { refreshBundledManifests } = require('../scripts/package-mas-development');
const { MAS_ASAR_UNPACK } = require('../scripts/package-mas');
const { resolveBundledEventScript } = require('../lib/mas-bundled-event-script');
const asar = require('@electron/asar');

const scriptPath = path.resolve(__dirname, '../scripts/package-hydration-dev.js');
const mainPath = path.resolve(__dirname, '../main.js');
const NAME = '球球喝水开发版';
const BUNDLE_ID = 'local.xiaokun.qiuqiu.hydration-development';

function fixture(t, { profile = 'mas-first', platform = 'darwin', arch = 'arm64', outputs = 'one',
  missingPlugin = false, forbiddenProvider = null, lateProvider = false, buildError = false,
  env = {}, realStaging = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-package-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const original = JSON.stringify({ name: 'source-project', version: '1.0.4',
    qiuqiuReleaseProfile: profile, productName: '球球桌宠', dependencies: { ws: '8.22.0' } });
  fs.writeFileSync(path.join(root, 'package.json'), original);
  const privacy = path.join(root, 'desktop-pet/native/PrivacyInfo.xcprivacy');
  fs.mkdirSync(path.dirname(privacy), { recursive: true }); fs.writeFileSync(privacy, 'public privacy declaration');
  const calls = [], module = { exports: {} }; let options, staged, trimReport;
  const build = name => (directory, settings) => {
    calls.push({ name, directory, settings, include: env.PLUGIN_HOST_NODE_INCLUDE });
    if (buildError === true || buildError === name) throw Error('native build failed');
  };
  const mockRelease = { ...release,
    trimStaging(staging, config) { calls.push({ name: 'trim', config }); return release.trimStaging(staging, config); },
    trimElectronLocales(app, config) {
      calls.push({ name: 'locales', app, config });
      trimReport = { applied: true, retainedLanguages: ['Base', 'en', 'zh_CN'], removedDirectories: 2 };
      return trimReport;
    }
  };
  const modules = {
    '@electron/packager': { packager: async received => {
      options = received; staged = JSON.parse(fs.readFileSync(path.join(received.dir, 'package.json'), 'utf8'));
      calls.push({ name: 'packager' });
      if (outputs === 'none') return [];
      if (outputs === 'multiple') return ['/one', '/two'];
      if (outputs === 'invalid') return null;
      const output = path.join(received.out, 'hydration-darwin-arm64');
      if (outputs === 'missing-app') return [output];
      const app = path.join(output, NAME + '.app');
      const resources = path.join(app, 'Contents/Resources');
      fs.mkdirSync(path.join(resources, 'app.asar.unpacked/desktop-pet/native'), { recursive: true });
      for (const name of ['weather-location', 'calendar-events', 'widget-center', ...(!missingPlugin ? ['plugin-host'] : [])]) {
        fs.writeFileSync(path.join(resources, 'app.asar.unpacked/desktop-pet/native', name + '.node'), 'fixture bridge');
      }
      if (forbiddenProvider) fs.mkdirSync(path.join(resources, forbiddenProvider));
      return [output];
    } },
    './package-mac': {
      buildPackagerOptions: mac.buildPackagerOptions, findElectronZipDir: () => '/public-electron-cache',
      prepareStaging(directory, staging, settings) {
        calls.push({ name: 'staging', directory, staging, settings });
        if (realStaging) return mac.prepareStaging(path.resolve(__dirname, '../..'), staging, settings);
        fs.mkdirSync(staging, { recursive: true });
        fs.writeFileSync(path.join(staging, 'package.json'), JSON.stringify({ name: 'emotion-ball-desktop-pet',
          version: '0.0.0', main: 'desktop-pet/main.js', dependencies: { ws: '8.22.0' } }));
        for (const [provider, plugin] of [['workbuddy', 'qiuqiu-task-events'], ['zcode', 'qiuqiu-zcode-task-events']]) {
          const hooks = path.join(staging, 'desktop-pet/assets/' + provider + '-desktop-hook');
          fs.mkdirSync(path.join(hooks, 'plugins/' + plugin + '/scripts'), { recursive: true });
          fs.writeFileSync(path.join(hooks, 'unexpected-dev-file'), 'must not ship');
          fs.writeFileSync(path.join(hooks, 'plugins/' + plugin + '/scripts/emit-metadata.sh'), 'approved fixed ' + provider + ' hook');
        }
      }
    },
    './mas-release-profile': mockRelease,
    './package-mas': { MAS_ASAR_UNPACK },
    './build-weather-location': { buildWeatherLocation: build('weather') },
    './build-calendar-events': { buildCalendarEvents: build('calendar') },
    './build-plugin-host': { buildPluginHost: build('plugin') },
    './make-icon': { makeIcon: () => '/public-icon.icns' },
    './build-native-widgets': { buildNativeWidgets(directory, settings) {
      calls.push({ name: 'widgets', directory, settings });
      return { appGroup: 'SUUX53KQQV.' + BUNDLE_ID, widgetBundleId: BUNDLE_ID + '.widgets',
        urlScheme: 'qiuqiu-hydration-development-widget' };
    } },
    './package-native-widgets': {
      stageWidgetModule(staging) { calls.push({ name: 'widget-module', staging }); },
      embedNativeWidgets(app) {
        calls.push({ name: 'embed', app });
        if (lateProvider) fs.mkdirSync(path.join(app, 'Contents/Resources/qiuqiu-workbuddy'));
      }
    },
    './package-mas-development': { refreshBundledManifests(app, io, target, config) {
      calls.push({ name: 'refresh', target, config });
      return refreshBundledManifests(app, io, target, config);
    } },
    './sign-hydration-development': { signHydrationDevelopment(app, settings) {
      calls.push({ name: 'nested-sign', app, settings });
      assert.equal(fs.readFileSync(path.join(app, 'Contents/Resources/PrivacyInfo.xcprivacy'), 'utf8'), 'public privacy declaration');
      settings.afterNestedSign(app);
      calls.push({ name: 'parent-sign', app });
      return { signed: true, appGroup: settings.appGroup, installed: false, uploaded: false };
    } }
  };
  vm.runInNewContext(fs.readFileSync(scriptPath, 'utf8'), {
    module, __dirname: path.dirname(scriptPath), process: { platform, arch, env },
    require: name => Object.hasOwn(modules, name) ? modules[name] : require(name)
  }, { filename: scriptPath });
  return { root, original, calls, run: () => module.exports.packageHydration(root),
    options: () => options, staged: () => staged, locales: () => trimReport };
}

test('喝水候选沿用实际商店首版配置、裁剪和插件桥，保留独立身份与数据开关', async t => {
  const f = fixture(t), app = await f.run(), staged = f.staged(), options = f.options();
  assert.equal(staged.version, '1.0.4'); assert.equal(staged.main, 'desktop-pet/main.js');
  assert.equal(staged.productName, NAME); assert.equal(staged.hydrationPreview, true);
  assert.equal(staged.qiuqiuAcceptance, 'mas'); assert.equal(staged.qiuqiuReleaseProfile, 'mas-first');
  assert.equal(staged.qiuqiuDistribution, 'mas-candidate'); assert.equal(staged.dependencies.ws, '8.22.0');
  assert.equal(options.name, NAME); assert.equal(options.executableName, 'QiuqiuHydrationDev');
  assert.equal(options.appBundleId, BUNDLE_ID); assert.equal(options.platform, 'darwin');
  assert.equal(options.arch, 'arm64'); assert.equal(options.electronZipDir, '/public-electron-cache');
  assert.equal(options.dir, path.join(f.root, 'desktop-pet/build/hydration-dev-staging'));
  assert.equal(options.out, path.join(f.root, 'dist/hydration-dev'));
  assert.deepEqual(Array.from(options.extraResource), []);
  assert.equal(options.asar.unpack, MAS_ASAR_UNPACK);
  const staging = f.calls.find(x => x.name === 'staging');
  assert.equal(staging.settings.pluginNative, true);
  for (const name of ['weather', 'calendar', 'plugin']) assert(f.calls.findIndex(x => x.name === name) < f.calls.indexOf(staging));
  assert.equal(f.calls.find(x => x.name === 'calendar').settings.targetArch, 'arm64');
  assert.equal(f.calls.find(x => x.name === 'trim').config.releaseProfile, 'mas-first');
  const hooks = path.join(options.dir, 'desktop-pet/assets/workbuddy-desktop-hook');
  assert.equal(fs.existsSync(path.join(hooks, 'unexpected-dev-file')), false);
  assert.equal(fs.existsSync(path.join(hooks, 'plugins/qiuqiu-task-events/scripts/emit-metadata.sh')), true);
  const widgets = f.calls.find(x => x.name === 'widgets').settings;
  assert.equal(widgets.bundleId, BUNDLE_ID); assert.equal(widgets.hydrationOnly, true);
  assert.equal(widgets.version, staged.version); assert.equal(widgets.buildVersion, options.buildVersion);
  assert.equal(fs.readFileSync(path.join(f.root, 'package.json'), 'utf8'), f.original);
  const report = JSON.parse(fs.readFileSync(path.join(path.dirname(app), 'build.json'), 'utf8'));
  assert.deepEqual(report.bundledManifestRefresh, { codexFiles: 0, workbuddyFiles: 0 });
  assert.deepEqual(report.languageResources, f.locales());
  assert.equal(report.releaseProfile, 'mas-first'); assert.equal(report.bundled, false);
  assert.equal(report.codexRuntime, 'user-installed'); assert.equal(report.installedProviderAcceptance, false);
  assert.equal(report.notarized, false); assert.equal(report.published, false);
  assert(f.calls.findIndex(x => x.name === 'nested-sign') < f.calls.findIndex(x => x.name === 'refresh'));
  assert(f.calls.findIndex(x => x.name === 'refresh') < f.calls.findIndex(x => x.name === 'parent-sign'));
});

for (const [provider, plugin] of [['workbuddy', 'qiuqiu-task-events'], ['zcode', 'qiuqiu-zcode-task-events']]) {
  test('喝水打包选项将 ' + provider + ' 固定提醒脚本物理解包，保留原生模块和非目标脚本边界', async t => {
    const f = fixture(t); await f.run();
    const options = f.options(), archive = path.join(f.root, 'contract.app/Contents/Resources/app.asar');
    const nativePath = 'desktop-pet/native/contract.node', unrelatedPath = 'desktop-pet/assets/unrelated-contract.sh';
    for (const relative of [nativePath, unrelatedPath]) {
      const file = path.join(options.dir, relative);
      fs.mkdirSync(path.dirname(file), { recursive:true });
      fs.writeFileSync(file, 'synthetic contract asset', { mode:0o644 });
    }
    fs.mkdirSync(path.dirname(archive), { recursive:true });
    await asar.createPackageWithOptions(options.dir, archive, { unpack:options.asar.unpack });
    const relative = 'desktop-pet/assets/' + provider + '-desktop-hook/plugins/' + plugin + '/scripts/emit-metadata.sh';
    const physical = archive + '.unpacked/' + relative;
    assert.equal(fs.existsSync(physical), true, provider + ': runtime resolver requires a physical signed script');
    assert.equal(asar.statFile(archive, relative).unpacked, true);
    assert.deepEqual(fs.readFileSync(physical), fs.readFileSync(path.join(options.dir, relative)));
    const resolved = resolveBundledEventScript({ assetRoot:path.join(archive, 'desktop-pet/assets/' + provider + '-desktop-hook'), pluginName:plugin });
    assert.equal(resolved.path, physical);
    assert.deepEqual(resolved.bytes, fs.readFileSync(physical));
    assert.equal(asar.statFile(archive, nativePath).unpacked, true, 'Native-module unpacking remains available');
    assert.notEqual(asar.statFile(archive, unrelatedPath).unpacked, true, 'The rule must not unpack every shell script');
    assert.equal(fs.existsSync(archive + '.unpacked/' + unrelatedPath), false);
    assert.equal(fs.statSync(physical).mode & 0o111, 0, 'Packaging must not grant executable mode to a non-executable fixture');
  });
}

test('实际主进程从暂存配置进入 FIRST_RELEASE，关闭API初始化且保持喝水独立目录优先', async t => {
  const f = fixture(t); await f.run();
  const source = fs.readFileSync(mainPath, 'utf8'), localRequire = createRequire(mainPath), calls = [];
  const appPaths = { appData: '/isolated/app-data', userData: '/isolated/existing' };
  const app = { commandLine: { hasSwitch: () => false }, getPath: key => appPaths[key],
    setName: value => calls.push(['name', value]), setPath: (key, value) => { appPaths[key] = value; calls.push([key, value]); } };
  const context = vm.createContext({ process: { argv: [], mas: false }, app, path,
    fs: { mkdirSync: directory => calls.push(['mkdir', directory]) }, IS_SMOKE_TEST: false,
    initializeApiBalance() { throw Error('website API module must not initialize'); },
    require: name => name === '../package.json' ? f.staged() : localRequire(name) });
  const flags = source.slice(source.indexOf('const IS_HYDRATION_DEV ='), source.indexOf('const APP_WEBSITE ='));
  vm.runInContext(flags, context);
  for (const flag of ['IS_HYDRATION_DEV', 'IS_STORE_BUILD', 'FIRST_RELEASE', 'IS_ACCEPTANCE']) assert.equal(vm.runInContext(flag, context), true, flag);
  vm.runInContext(source.match(/if\(!FIRST_RELEASE\)initializeApiBalance\(\);/)[0], context);
  const start = source.indexOf('app.setName(IS_HYDRATION_DEV');
  const end = source.indexOf('const colorModes =', start);
  assert(end > start);
  vm.runInContext(source.slice(start, end), context);
  assert.equal(calls.find(x => x[0] === 'name')[1], NAME);
  assert.equal(appPaths.userData, path.join(appPaths.appData, NAME));
  assert.equal(appPaths.sessionData, appPaths.userData);
  assert.equal(calls.filter(x => x[0] === 'userData').length, 1, '商店候选分支不能再覆盖喝水目录');
});

test('商店实际白名单暂存包含插件桥与喝水资源，源账号资料不进入暂存树', async t => {
  const f = fixture(t, { realStaging: true });
  await f.run();
  const staging = f.options().dir;
  for (const file of ['desktop-pet/native/plugin-host.node', 'desktop-pet/native/calendar-events.node',
    'desktop-pet/native/weather-location.node', 'desktop-pet/main.js', 'desktop-pet/lib/mas-first-release.js',
    'desktop-pet/lib/mas-installed-codex.js', 'desktop-pet/lib/mas-installed-workbuddy.js',
    'desktop-pet/hydration-ui/panel.html', 'desktop-pet/hydration-ui/widget.html', 'desktop-pet/hydration-ui/production.css']) {
    assert.equal(fs.existsSync(path.join(staging, file)), true, file);
  }
  for (const privateFile of ['settings.json', 'hydration.json', 'auth.json', '.codex', '.workbuddy', 'desktop-pet/build/qiuqiu-codex']) {
    assert.equal(fs.existsSync(path.join(staging, privateFile)), false, privateFile);
  }
  const staged = JSON.parse(fs.readFileSync(path.join(staging, 'package.json'), 'utf8'));
  assert.equal(staged.qiuqiuReleaseProfile, 'mas-first'); assert.equal(staged.qiuqiuAcceptance, 'mas');
  assert.equal(staged.hydrationPreview, true);
});

test('插件桥复用构建公共headers且成功或失败都不污染调用方env', async t => {
  for (const env of [{ WEATHER_NODE_INCLUDE: '/public/weather-headers' },
    { CALENDAR_NODE_INCLUDE: '/public/calendar-headers' }, { WIDGET_NODE_INCLUDE: '/public/widget-headers' },
    { PLUGIN_HOST_NODE_INCLUDE: '/public/explicit-headers', WEATHER_NODE_INCLUDE: '/other-headers' }]) {
    for (const buildError of [false, 'plugin']) {
      const before = { ...env }, f = fixture(t, { env, buildError });
      if (buildError) await assert.rejects(f.run(), /native build failed/);
      else await f.run();
      assert.equal(f.calls.find(x => x.name === 'plugin').include,
        before.PLUGIN_HOST_NODE_INCLUDE || before.WEATHER_NODE_INCLUDE || before.CALENDAR_NODE_INCLUDE || before.WIDGET_NODE_INCLUDE);
      assert.deepEqual(env, before);
    }
  }
});

test('商店首版以外的源码和不匹配的构建架构在编译或暂存前拒绝', async t => {
  for (const options of [{ profile: 'website' }, { profile: undefined }, { platform: 'linux' }, { arch: 'x64' }]) {
    const f = fixture(t, options);
    if (options.profile === undefined && Object.hasOwn(options, 'profile')) {
      fs.writeFileSync(path.join(f.root, 'package.json'), JSON.stringify({ version: '1.0.4' }));
    }
    await assert.rejects(f.run(), /mas-first|Apple 芯片 Mac/);
    assert.equal(f.calls.length, 0);
  }
});

test('原生编译失败、缺少插件桥和不唯一输出不能进入最终签名', async t => {
  for (const options of [{ buildError: true }, { missingPlugin: true }, ...['none','multiple','invalid','missing-app'].map(outputs => ({ outputs }))]) {
    const f = fixture(t, options); await assert.rejects(f.run());
    assert.equal(f.calls.some(x => x.name === 'nested-sign'), false);
    assert.equal(f.calls.some(x => x.name === 'parent-sign'), false);
  }
});

test('实际mas-first禁止的五类第三方runtime均不能混入喝水包', async t => {
  for (const forbiddenProvider of ['qiuqiu-codex','qiuqiu-workbuddy','qiuqiu-zcode','ZCode.app','glm']) {
    const f = fixture(t, { forbiddenProvider });
    await assert.rejects(f.run(), { code: 'MAS_FIRST_BUNDLED_RUNTIME_PRESENT' });
    assert.equal(f.calls.some(x => x.name === 'nested-sign'), false);
  }
});

test('嵌套代码签完后的最终门禁仍拒绝新混入runtime，不能封父包或写成功回执', async t => {
  const f = fixture(t, { lateProvider: true });
  await assert.rejects(f.run(), { code: 'MAS_FIRST_BUNDLED_RUNTIME_PRESENT' });
  assert.equal(f.calls.some(x => x.name === 'parent-sign'), false);
  assert.equal(fs.existsSync(path.join(f.options().out, 'hydration-darwin-arm64/build.json')), false);
});
