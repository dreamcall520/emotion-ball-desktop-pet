'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeNativeWidgetOptions } = require('../../scripts/build-native-widgets');
const options = { bundleId:'local.example.qiuqiu',teamId:'SUUX53KQQV',version:'1.0.4',buildVersion:1795434099 };
test('inherits containing app identity and version',()=>assert.deepEqual(normalizeNativeWidgetOptions(options), {...options,buildVersion:'1795434099',targetArch:'arm64',appGroup:'SUUX53KQQV.local.example.qiuqiu',widgetBundleId:'local.example.qiuqiu.widgets',urlScheme:'qiuqiu-widget'}));
test('accepts an explicit Intel target while retaining the parent identity',()=>assert.deepEqual(normalizeNativeWidgetOptions({...options,targetArch:'x64'}), {...options,buildVersion:'1795434099',targetArch:'x64',appGroup:'SUUX53KQQV.local.example.qiuqiu',widgetBundleId:'local.example.qiuqiu.widgets',urlScheme:'qiuqiu-widget'}));
for (const [key,value] of [['bundleId','../bad'],['teamId','bad'],['version','1.0'],['buildVersion','1;rm'],['targetArch','ia32'],['appGroup','OTHERTEAM0.other']]) test(`reject invalid ${key}`,()=>assert.throws(()=>normalizeNativeWidgetOptions({...options,[key]:value})));
test('compiler outputs and Info.plist use the same default extension basename under a custom root', t => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const childProcess = require('node:child_process'), plist = require('plist');
  const { buildNativeWidgets } = require('../../scripts/build-native-widgets');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu widget custom root '));
  const include = path.join(root, 'include'); fs.mkdirSync(include); fs.writeFileSync(path.join(include, 'node_api.h'), 'fixture');
  const previous = process.env.WIDGET_NODE_INCLUDE; process.env.WIDGET_NODE_INCLUDE = include;
  t.after(() => { if (previous === undefined) delete process.env.WIDGET_NODE_INCLUDE; else process.env.WIDGET_NODE_INCLUDE = previous; fs.rmSync(root, { recursive: true, force: true }); });
  const calls = [];
  t.mock.method(childProcess, 'execFileSync', (_command, args) => {
    calls.push(args);
    if (args.includes('--show-sdk-path')) return '/synthetic-sdk\n';
    const output = args.indexOf('-o');
    if (output >= 0) { fs.writeFileSync(args[output + 1], 'synthetic compiled code'); fs.chmodSync(args[output + 1], 0o755); }
    return '';
  });
  const artifact = buildNativeWidgets(root, options);
  const info = plist.parse(fs.readFileSync(path.join(artifact.extensionPath, 'Contents/Info.plist'), 'utf8'));
  assert.equal(path.basename(artifact.extensionPath), 'QiuqiuCalendarWidgets.appex');
  assert.equal(info.CFBundleExecutable, path.basename(artifact.extensionPath, '.appex'));
  assert.equal(info.CFBundleIdentifier, options.bundleId + '.widgets');
  const binary = path.join(artifact.extensionPath, 'Contents/MacOS', info.CFBundleExecutable);
  assert.equal(fs.readFileSync(binary, 'utf8'), 'synthetic compiled code');
  assert(calls.some(args => args.includes('-application-extension') && args[args.indexOf('-o') + 1] === binary));
});
