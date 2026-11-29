'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const plist = require('plist');
const { signHydrationDevelopment, TEAM_ID, BUNDLE_ID, IDENTITY, APP_GROUP, URL_SCHEME } = require('../scripts/sign-hydration-development');

function fixture(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hydration-sign-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const app = path.join(root, '球球喝水开发版.app');
  fs.mkdirSync(app);
  const realApp = fs.realpathSync(app);
  const extension = path.join(realApp, 'Contents/PlugIns/QiuqiuCalendarWidgets.appex');
  const files = {
    main: path.join(realApp, 'Contents/MacOS/QiuqiuHydrationDev'),
    extension: path.join(extension, 'Contents/MacOS/QiuqiuWidgets'),
    bridge: path.join(realApp, 'Contents/Helpers/QiuqiuWidgetBridge'),
    renderer: path.join(realApp, 'Contents/Frameworks/球球 Helper (Renderer).app/Contents/MacOS/球球 Helper (Renderer)'),
    framework: path.join(realApp, 'Contents/Frameworks/Electron Framework.framework/Versions/A/Electron Framework'),
    widgetCenter: path.join(realApp, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/widget-center.node'),
    weather: path.join(realApp, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/weather-location.node')
  };
  for (const file of Object.values(files)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from([0xcf, 0xfa, 0xed, 0xfe, 0, 0, 0, 0]));
  }
  const info = { CFBundleIdentifier: BUNDLE_ID, CFBundleExecutable: 'QiuqiuHydrationDev',
    CFBundleURLTypes: [{ CFBundleURLSchemes: [URL_SCHEME] }], NSLocationUsageDescription: 'Existing location explanation' };
  fs.writeFileSync(path.join(realApp, 'Contents/Info.plist'), plist.build(info));
  fs.writeFileSync(path.join(extension, 'Contents/Info.plist'), plist.build({ CFBundleIdentifier: BUNDLE_ID + '.widgets',
    CFBundleExecutable: 'QiuqiuWidgets', QiuqiuWidgetAppGroup: APP_GROUP, QiuqiuWidgetURLScheme: URL_SCHEME }));
  fs.writeFileSync(path.join(realApp, 'Contents/Resources/QiuqiuWidgetBridge.json'), JSON.stringify({
    schema: 1, appGroup: APP_GROUP, containingBundleId: BUNDLE_ID, widgetBundleId: BUNDLE_ID + '.widgets', urlScheme: URL_SCHEME
  }));
  fs.symlinkSync('A', path.join(realApp, 'Contents/Frameworks/Electron Framework.framework/Versions/Current'));
  const calls = [], signed = [], entitlementFiles = [];
  const fingerprints = new Map();
  const run = (command, args) => {
    const target = args.at(-1); calls.push({ command, args: [...args] });
    if (command === '/usr/bin/file') return 'Mach-O 64-bit arm64';
    if (command === '/usr/bin/security') return `  1) ${'A'.repeat(40)} "${IDENTITY}"\n  1 valid identities found\n`;
    assert.equal(command, '/usr/bin/codesign', 'only injected file/security/codesign commands are accepted');
    if (args.includes('--sign')) {
      if (options.failSign?.(target)) return { status: 1, stderr: 'synthetic signing error' };
      const file = args[args.indexOf('--entitlements') + 1];
      entitlementFiles.push(file);
      const entitlements = plist.parse(fs.readFileSync(file, 'utf8'));
      signed.push({ target, args: [...args], entitlements });
      fingerprints.set(target, entitlements);
      return '';
    }
    assert.ok(fingerprints.has(target), 'signature verification must follow signing');
    if (args.includes('--verify')) return '';
    if (args.includes('--entitlements')) {
      const rights = options.readEntitlements?.(target, fingerprints.get(target)) ?? fingerprints.get(target);
      return `Executable=${target}\n${plist.build(rights)}\n`;
    }
    assert.ok(args.includes('--display'));
    return `Executable=${target}\nAuthority=${IDENTITY}\nTeamIdentifier=${options.wrongTeam?.(target) ? 'OTHER12345' : TEAM_ID}\nCodeDirectory flags=0x10000(runtime)\n`;
  };
  return { root, app: realApp, extension, files, info, calls, signed, entitlementFiles, run };
}

test('独立喝水包逐层签名并读取权限，宿主最后签，deep只用于最终验证', t => {
  const f = fixture(t);
  let finalizerRan = false;
  const result = signHydrationDevelopment(f.app, { run: f.run, afterNestedSign(app) {
    assert.equal(app, f.app);
    assert.ok(f.signed.some(item => item.target === f.extension));
    assert.equal(f.signed.some(item => item.target === f.app), false);
    finalizerRan = true;
  } });
  assert.equal(finalizerRan, true);
  assert.equal(f.signed.at(-1).target, f.app);
  assert.ok(f.signed.findIndex(item => item.target === f.files.extension) < f.signed.findIndex(item => item.target === f.extension));
  const framework = path.join(f.app, 'Contents/Frameworks/Electron Framework.framework');
  assert.ok(f.signed.findIndex(item => item.target === f.files.framework) < f.signed.findIndex(item => item.target === framework));
  for (const item of f.signed) {
    assert.equal(item.args.includes('--deep'), false);
    assert.equal(item.args[item.args.indexOf('--sign') + 1], 'A'.repeat(40));
    assert.equal(item.args.includes('--timestamp=none'), true);
  }
  assert.deepEqual(f.calls.at(-1), { command: '/usr/bin/codesign', args: ['--verify', '--deep', '--strict', f.app] });
  assert.equal(f.calls.filter(call => call.args.includes('--deep')).length, 1);
  const rights = target => f.signed.find(item => item.target === target).entitlements;
  assert.deepEqual(rights(f.app), { 'com.apple.security.cs.allow-jit': true, 'com.apple.security.personal-information.location': true,
    'com.apple.security.application-groups': [APP_GROUP] });
  assert.deepEqual(rights(f.files.renderer), { 'com.apple.security.cs.allow-jit': true });
  const rendererWrapper = path.dirname(path.dirname(path.dirname(f.files.renderer)));
  assert.deepEqual(rights(rendererWrapper), { 'com.apple.security.cs.allow-jit': true });
  assert.deepEqual(rights(f.extension), { 'com.apple.security.app-sandbox': true, 'com.apple.security.application-groups': [APP_GROUP] });
  assert.deepEqual(rights(f.files.bridge), { 'com.apple.security.application-groups': [APP_GROUP] });
  assert.deepEqual(rights(f.files.widgetCenter), {});
  assert.ok(result.nativeModules.includes(f.files.widgetCenter));
  assert.ok(result.nativeModules.includes(f.files.weather));
  assert.equal(result.nativeModulesValidated, true);
  assert.equal(result.deepSignatureValidated, true);
  assert.equal(result.notarized, false);
  assert.equal(result.installed, false);
  assert.ok(f.entitlementFiles.every(file => !fs.existsSync(file)), 'temporary entitlements are cleaned');
  assert.equal(plist.parse(fs.readFileSync(path.join(f.app, 'Contents/Info.plist'), 'utf8')).NSLocationUsageDescription, f.info.NSLocationUsageDescription);
});

test('新ID与Group配置必须一致，拒绝其他Team或MAS包，检查阶段不签名', t => {
  const f = fixture(t);
  for (const options of [{ identity: 'Apple Development: Someone (SUUX53KQQV)' }, { teamId: 'OTHER12345' },
    { appGroup: 'OTHER12345.some.group' }, { bundleId: 'local.xiaokun.emotionball.pet' }]) {
    assert.throws(() => signHydrationDevelopment(f.app, { ...options, run: f.run }));
  }
  fs.writeFileSync(path.join(f.app, 'Contents/Resources/QiuqiuWidgetBridge.json'), JSON.stringify({ appGroup: 'SUUX53KQQV.old.main' }));
  assert.throws(() => signHydrationDevelopment(f.app, { run: f.run }), { code: 'HYDRATION_SIGNING_BRIDGE_CONFIG_INVALID' });
  fs.writeFileSync(path.join(f.app, 'Contents/embedded.provisionprofile'), 'not a developer-id app');
  assert.throws(() => signHydrationDevelopment(f.app, { run: f.run }), { code: 'HYDRATION_STAGED_APP_REQUIRED' });
  assert.equal(f.signed.length, 0);
});

test('外部代码链接或缺失unpacked原生模块在签名前终止', t => {
  const f = fixture(t);
  fs.symlinkSync(os.tmpdir(), path.join(f.app, 'Contents/Resources/external-code'));
  assert.throws(() => signHydrationDevelopment(f.app, { run: f.run }), { code: 'HYDRATION_EXTERNAL_CODE_SYMLINK' });
  fs.unlinkSync(path.join(f.app, 'Contents/Resources/external-code'));
  fs.unlinkSync(f.files.widgetCenter);
  assert.throws(() => signHydrationDevelopment(f.app, { run: f.run }), { code: 'HYDRATION_REQUIRED_CODE_MISSING' });
  assert.equal(f.signed.length, 0);
});

test('任何嵌套签名失败立即停止，不封父包，清理临时权限文件', t => {
  const f = fixture(t, { failSign: target => target.endsWith('widget-center.node') });
  assert.throws(() => signHydrationDevelopment(f.app, { run: f.run }), { code: 'HYDRATION_CODESIGN_FAILED' });
  assert.equal(f.signed.some(item => item.target === f.app), false);
  assert.equal(f.calls.some(call => call.args.includes('--deep')), false);
  assert.ok(f.entitlementFiles.every(file => !fs.existsSync(file)));
});

test('读回扩展inherit或原生模块不同Team均拒绝，不把签名命令成功当作验证通过', t => {
  const inherited = fixture(t, { readEntitlements: (target, rights) => target.endsWith('.appex')
    ? { ...rights, 'com.apple.security.inherit': true } : rights });
  assert.throws(() => signHydrationDevelopment(inherited.app, { run: inherited.run }), { code: 'HYDRATION_ENTITLEMENTS_UNVERIFIED' });
  assert.equal(inherited.signed.some(item => item.target === inherited.app), false);
  const wrongTeam = fixture(t, { wrongTeam: target => target.endsWith('widget-center.node') });
  assert.throws(() => signHydrationDevelopment(wrongTeam.app, { run: wrongTeam.run }), { code: 'HYDRATION_SIGNATURE_TEAM_MISMATCH' });
  assert.equal(wrongTeam.signed.some(item => item.target === wrongTeam.app), false);
});

test('收口回调失败或返回异步任务时不签父包，最后深度校验失败也不返回成功', t => {
  for (const callback of [() => { throw Error('synthetic finalize failure'); }, () => Promise.resolve()]) {
    const f = fixture(t);
    assert.throws(() => signHydrationDevelopment(f.app, { run: f.run, afterNestedSign: callback }), { code: 'HYDRATION_SIGNING_FINALIZER_FAILED' });
    assert.equal(f.signed.some(item => item.target === f.app), false);
  }
  const f = fixture(t);
  assert.throws(() => signHydrationDevelopment(f.app, { run(command, args) {
    if (args.includes('--deep')) return { status: 1 };
    return f.run(command, args);
  } }), { code: 'HYDRATION_DEEP_SIGNATURE_INVALID' });
});
