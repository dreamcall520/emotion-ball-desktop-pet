'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const plist = require('plist');
const api = require('../scripts/package-native-widgets');

const child = { 'com.apple.security.app-sandbox': true, 'com.apple.security.inherit': true };
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-widget-package-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const app = path.join(root, 'Ball.app'), signing = path.join(root, 'signing');
  const extension = path.join(root, 'source/Widgets.appex');
  fs.mkdirSync(path.join(extension, 'Contents/MacOS'), { recursive: true });
  fs.mkdirSync(path.join(app, 'Contents'), { recursive: true }); fs.mkdirSync(signing);
  fs.writeFileSync(path.join(extension, 'Contents/MacOS/Widgets'), 'fixture widget');
  fs.writeFileSync(path.join(extension, 'Contents/Info.plist'), plist.build({ CFBundleExecutable: 'Widgets', CFBundleIdentifier: 'com.example.ball.widgets' }));
  fs.writeFileSync(path.join(app, 'Contents/Info.plist'), plist.build({ CFBundleIdentifier: 'com.example.ball',
    CFBundleURLTypes: [{ CFBundleURLName: 'existing', CFBundleURLSchemes: ['existing'] }] }));
  const helper = path.join(root, 'bridge'), config = helper + '.json';
  fs.writeFileSync(helper, 'fixture helper'); fs.writeFileSync(config, JSON.stringify({ appGroup: 'ABCDEF1234.com.example.ball' }));
  const widgetCenterPath = path.join(root, 'widget-center.node'); fs.writeFileSync(widgetCenterPath, 'fixture module');
  const artifacts = { extensionPath: extension, helperPath: helper, helperConfigPath: config,
    widgetCenterPath, appGroup: 'ABCDEF1234.com.example.ball', widgetBundleId: 'com.example.ball.widgets', urlScheme: 'qiuqiu-widget' };
  return { root, app, signing, artifacts };
}
test('old package profiles do not compile or embed native widgets implicitly', async () => {
  assert.equal(await api.prepareNativeWidgets('/unused', {}, {}, () => { throw Error('unexpected compile'); }), null);
});
test('native widget compilation uses the parent identity and the same package version/build', async () => {
  const config = { bundleId: 'com.example.ball', teamId: 'ABCDEF1234', marketingVersion: '1.0.4', buildVersion: '123', arch: 'arm64' };
  let received;
  const result = await api.prepareNativeWidgets('/root', { qiuqiuNativeWidgets: true }, config,
    (root, options) => { received = [root, options]; return { built: true }; });
  assert.deepEqual(result, { built: true });
  assert.deepEqual(received, ['/root', { bundleId: config.bundleId, teamId: config.teamId,
    version: '1.0.4', buildVersion: '123', targetArch: 'arm64' }]);
});
test('extension and helper are code, while helper config is a Resources payload', t => {
  const f = fixture(t), embedded = api.embedNativeWidgets(f.app, f.artifacts, f.signing);
  assert.equal(fs.readFileSync(path.join(embedded.extensionPath, 'Contents/MacOS/QiuqiuCalendarWidgets'), 'utf8'), 'fixture widget');
  assert.equal(fs.readFileSync(embedded.helperPath, 'utf8'), 'fixture helper');
  assert.equal(fs.statSync(embedded.helperPath).mode & 0o777, 0o755);
  assert.deepEqual(plist.parse(fs.readFileSync(embedded.entitlementsFile, 'utf8')), {
    'com.apple.security.app-sandbox': true, 'com.apple.security.application-groups': [f.artifacts.appGroup]
  });
  const info = plist.parse(fs.readFileSync(path.join(f.app, 'Contents/Info.plist'), 'utf8'));
  assert.deepEqual(info.CFBundleURLTypes.map(type => type.CFBundleURLSchemes[0]), ['existing', 'qiuqiu-widget']);
  assert.equal(embedded.configPath, path.join(f.app, 'Contents/Resources/QiuqiuWidgetBridge.json'));
  assert.equal(fs.existsSync(embedded.helperPath + '.json'), false);
  assert.equal(JSON.parse(fs.readFileSync(embedded.configPath)).appGroup, f.artifacts.appGroup);
});
test('parent native module is staged before ASAR creation and remains resolvable as an unpacked module', async t => {
  const f = fixture(t), staging = path.join(f.root, 'staging');
  api.stageWidgetModule(staging, f.artifacts);
  const archive = path.join(f.root, 'app.asar'), asar = require('@electron/asar');
  await asar.createPackageWithOptions(staging, archive, { unpack: '**/*.node' });
  assert.equal(asar.statFile(archive, 'desktop-pet/native/widget-center.node').unpacked, true);
  assert.equal(asar.extractFile(archive, 'desktop-pet/native/widget-center.node').toString(), 'fixture module');
});
test('extension gets independent sandbox rights, never the Electron child inherit template', t => {
  const f = fixture(t), e = api.embedNativeWidgets(f.app, f.artifacts, f.signing);
  for (const file of [e.extensionPath, path.join(e.extensionPath, 'Contents/MacOS/QiuqiuCalendarWidgets')]) {
    assert.equal(api.entitlementFileFor(file, f.app, 'main', 'child', e), e.entitlementsFile);
  }
  assert.equal(api.entitlementFileFor(e.helperPath, f.app, 'main', 'child', e), 'child');
  assert.equal(api.entitlementFileFor(e.extensionPath + '-other', f.app, 'main', 'child', e), 'child');
  assert.equal(api.entitlementFileFor(f.app, f.app, 'main', 'child', e), 'main');
});
test('signature readback rejects inherit on the extension and any extra entitlement', t => {
  const f = fixture(t), e = api.embedNativeWidgets(f.app, f.artifacts, f.signing), calls = [];
  const run = (command, args) => {
    calls.push([command, args]);
    return args.includes('--display') ? plist.build(args.at(-1) === e.extensionPath ? e.entitlements : child) : '';
  };
  assert.equal(api.verifyNativeWidgets(e, run, child).extensionEntitlementsValidated, true);
  assert.equal(calls.filter(([, args]) => args.includes('--verify')).length, 2);
  assert.throws(() => api.verifyNativeWidgets(e, (_command, args) => args.includes('--display') ?
    plist.build({ ...e.entitlements, 'com.apple.security.inherit': true }) : '', child), { code: 'MAS_WIDGET_ENTITLEMENTS_UNVERIFIED' });
});

test('default and custom source directory names obey Apple 90632 after embedding', t => {
  for (const name of ['QiuqiuCalendarWidgets', 'Custom Widget']) {
    const f = fixture(t), source = path.join(f.root, 'custom path', name + '.appex');
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.renameSync(f.artifacts.extensionPath, source);
    fs.renameSync(path.join(source, 'Contents/MacOS/Widgets'), path.join(source, 'Contents/MacOS', name));
    fs.writeFileSync(path.join(source, 'Contents/Info.plist'), plist.build({ CFBundleExecutable: name, CFBundleIdentifier: f.artifacts.widgetBundleId }));
    f.artifacts.extensionPath = source;
    const e = api.embedNativeWidgets(f.app, f.artifacts, f.signing);
    const actual = api.widgetExecutable(e.extensionPath);
    assert.equal(actual.info.CFBundleExecutable, path.basename(e.extensionPath, '.appex'));
    assert.equal(actual.info.CFBundleIdentifier, f.artifacts.widgetBundleId);
    assert.equal(fs.readFileSync(actual.executable, 'utf8'), 'fixture widget');
    assert.equal(fs.statSync(actual.executable).mode & 0o777, 0o755);
    assert.equal(plist.parse(fs.readFileSync(path.join(source, 'Contents/Info.plist'), 'utf8')).CFBundleExecutable, name);
  }
});
test('invalid executable metadata or missing/symlink code is rejected before embedding', t => {
  for (const name of ['', '..', '../escape', '/absolute', 'bad\\path', 'Missing']) {
    const f = fixture(t);
    fs.writeFileSync(path.join(f.artifacts.extensionPath, 'Contents/Info.plist'), plist.build({ CFBundleExecutable: name }));
    assert.throws(() => api.embedNativeWidgets(f.app, f.artifacts, f.signing), { code: 'MAS_WIDGET_EXECUTABLE_INVALID' });
    assert.equal(fs.existsSync(path.join(f.app, 'Contents/PlugIns')), false);
  }
  const f = fixture(t), binary = path.join(f.artifacts.extensionPath, 'Contents/MacOS/Widgets');
  fs.renameSync(binary, binary + '-real'); fs.symlinkSync('Widgets-real', binary);
  assert.throws(() => api.embedNativeWidgets(f.app, f.artifacts, f.signing), { code: 'MAS_WIDGET_EXECUTABLE_INVALID' });
});
test('signed readback rejects the real 90632 mismatch before accepting signature mocks', t => {
  const f = fixture(t), e = api.embedNativeWidgets(f.app, f.artifacts, f.signing);
  const file = path.join(e.extensionPath, 'Contents/Info.plist');
  const info = plist.parse(fs.readFileSync(file, 'utf8'));
  fs.renameSync(path.join(e.extensionPath, 'Contents/MacOS', info.CFBundleExecutable), path.join(e.extensionPath, 'Contents/MacOS/QiuqiuWidgets'));
  fs.writeFileSync(file, plist.build({ ...info, CFBundleExecutable: 'QiuqiuWidgets' }));
  assert.throws(() => api.verifyNativeWidgets(e, () => { throw Error('must fail before codesign'); }, child), { code: 'MAS_WIDGET_EXECUTABLE_INVALID' });
});
