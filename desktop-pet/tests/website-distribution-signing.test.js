'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const plist = require('plist');

const modulePath = path.join(__dirname, '../scripts/website-distribution-signing.js');
const api = fs.existsSync(modulePath) ? require(modulePath) : {};
const identity = 'Developer ID Application: Qiuqiu Example (SUUX53KQQV)';
const teamId = 'SUUX53KQQV';
const fingerprint = 'A'.repeat(40);
function runner() {
  const calls = [];
  return { calls, run(command, args) {
    calls.push([command, args]);
    if (command.endsWith('/security')) return `  1) ${fingerprint} "${identity}"\n  1 valid identities found\n`;
    if (args[0] === '--find') return '/mock/' + args[1];
    if (command.endsWith('/plutil')) return JSON.stringify(plist.parse(fs.readFileSync(args.at(-1), 'utf8')));
    return '';
  } };
}

test('Developer ID预检只读取可用identity和工具，不签名或触达公证认证', () => {
  assert.equal(typeof api.preflightWebsiteDistribution, 'function', 'website signing preflight is missing');
  const f = runner();
  const result = api.preflightWebsiteDistribution({ identity, teamId, run: f.run });
  assert.equal(result.identityValidated, true);
  assert.equal(result.fingerprint, fingerprint);
  assert.equal(result.signed, false);
  assert.equal(result.notarized, false);
  assert.ok(f.calls.some(([name, args]) => name.endsWith('/security') && args.includes('find-identity')));
  assert.ok(f.calls.every(([name, args]) => !name.endsWith('/codesign') && !args.includes('submit') && !args.includes('store-credentials')));
});

test('adhoc、商店证书、开发证书或team不匹配在任何工具运行前拒绝', () => {
  assert.equal(typeof api.preflightWebsiteDistribution, 'function');
  for (const invalid of ['-', '', 'Apple Development: Example (SUUX53KQQV)', 'Apple Distribution: Example (SUUX53KQQV)', '3rd Party Mac Developer Application: Example (SUUX53KQQV)', 'Developer ID Application: Example (ZZZZZ12345)']) {
    const f = runner();
    assert.throws(() => api.preflightWebsiteDistribution({ identity: invalid, teamId, run: f.run }), { code: 'WEBSITE_DEVELOPER_ID_REQUIRED' });
    assert.equal(f.calls.length, 0);
  }
});

test('没有真实可用identity或有重名证书时拒绝，不回退临时签名', () => {
  assert.equal(typeof api.preflightWebsiteDistribution, 'function');
  for (const output of ['0 valid identities found', `1) ${fingerprint} "${identity}"\n2) ${'B'.repeat(40)} "${identity}"`]) {
    assert.throws(() => api.preflightWebsiteDistribution({ identity, teamId, run: (name, args) => name.endsWith('/security') ? output : '' }), { code: 'WEBSITE_SIGNING_IDENTITY_UNAVAILABLE' });
  }
});

function appFixture(t) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-website-signing-test-'));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const sourceApp = path.join(temporary, 'source/Qiuqiu.app');
  const destinationApp = path.join(temporary, 'signed/Qiuqiu.app');
  const executable = relative => {
    const file = path.join(sourceApp, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from('cffaedfe00000000000000000000000000000000000000000000000000000000', 'hex'));
    fs.chmodSync(file, 0o755);
    return file;
  };
  executable('Contents/MacOS/Qiuqiu');
  executable('Contents/Frameworks/Electron Framework.framework/Versions/A/Electron Framework');
  executable('Contents/Frameworks/Qiuqiu Helper.app/Contents/MacOS/Qiuqiu Helper');
  for (const name of ['weather-location', 'calendar-events', 'plugin-host', 'widget-center']) executable(`Contents/Resources/app.asar.unpacked/desktop-pet/native/${name}.node`);
  executable('Contents/Helpers/QiuqiuWidgetBridge');
  const widgetRelative = 'Contents/PlugIns/QiuqiuCalendarWidgets.appex';
  executable(widgetRelative + '/Contents/MacOS/QiuqiuCalendarWidgets');
  fs.writeFileSync(path.join(sourceApp, widgetRelative, 'Contents/Info.plist'), plist.build({
    CFBundleExecutable: 'QiuqiuCalendarWidgets', CFBundleIdentifier: 'local.xiaokun.emotionball.pet.widgets',
    NSExtension: { NSExtensionPointIdentifier: 'com.apple.widgetkit-extension' }
  }));
  executable('Contents/Resources/qiuqiu-codex/darwin-arm64/codex');
  executable('Contents/Resources/qiuqiu-workbuddy/runtime/node');
  fs.writeFileSync(path.join(sourceApp, 'Contents/Info.plist'), '<plist><dict/></plist>');
  const framework = path.join(sourceApp, 'Contents/Frameworks/Electron Framework.framework');
  fs.symlinkSync('A', path.join(framework, 'Versions/Current'));
  fs.symlinkSync('Versions/Current/Electron Framework', path.join(framework, 'Electron Framework'));
  const base = runner();
  const signedEntitlements = new Map();
  const f = { sourceApp, destinationApp, temporary, calls: base.calls, signedEntitlements, run(command, args) {
    if (command.endsWith('/ditto')) {
      base.calls.push([command, args]);
      fs.cpSync(args[0], args[1], { recursive: true, verbatimSymlinks: true });
      return '';
    }
    if (command.endsWith('/file')) {
      base.calls.push([command, args]);
      return /\.node$|\.framework\//.test(args.at(-1)) ? 'Mach-O 64-bit dynamically linked shared library arm64' : 'Mach-O 64-bit executable arm64';
    }
    if (command.endsWith('/codesign') && args.includes('--sign')) {
      base.calls.push([command, args]);
      const index = args.indexOf('--entitlements');
      signedEntitlements.set(args.at(-1), index >= 0 ? plist.parse(fs.readFileSync(args[index + 1], 'utf8')) : {});
      return '';
    }
    if (command.endsWith('/codesign') && args.includes('--entitlements')) {
      base.calls.push([command, args]);
      return `Executable=${args.at(-1)}\n` + plist.build(signedEntitlements.get(args.at(-1)) || {});
    }
    if (command.endsWith('/codesign') && args.includes('--display')) {
      base.calls.push([command, args]);
      return `Authority=${identity}\nTeamIdentifier=${teamId}\nCodeDirectory v=20500 flags=0x10000(runtime)\nTimestamp=Nov 21, 2026\n`;
    }
    return base.run(command, args);
  } };
  return f;
}

test('只签明确新副本，内部MachO/原生库/Helper/Framework先于外层App，所有签名有runtime和timestamp', t => {
  assert.equal(typeof api.signWebsiteDistributionApp, 'function');
  const f = appFixture(t);
  const original = fs.readFileSync(path.join(f.sourceApp, 'Contents/MacOS/Qiuqiu'));
  let hookCalled = false;
  const result = api.signWebsiteDistributionApp({ ...f, identity, teamId, afterNestedSign(app) {
    hookCalled = true;
    assert.equal(app, f.destinationApp);
    const signed = f.calls.filter(([name, args]) => name.endsWith('/codesign') && args.includes('--sign'));
    assert.ok(signed.length > 4);
    assert.ok(signed.every(([, args]) => args.at(-1) !== app));
  } });
  assert.equal(result.signed, true);
  assert.equal(result.notarized, false);
  assert.equal(hookCalled, true);
  assert.deepEqual(fs.readFileSync(path.join(f.sourceApp, 'Contents/MacOS/Qiuqiu')), original);
  const signing = f.calls.filter(([name, args]) => name.endsWith('/codesign') && args.includes('--sign'));
  assert.equal(signing.at(-1)[1].at(-1), f.destinationApp);
  for (const [, args] of signing) {
    assert.ok(args.at(-1).startsWith(f.destinationApp));
    assert.ok(!args.includes('--deep'));
    assert.ok(args.includes('--timestamp'));
    assert.equal(args[args.indexOf('--sign') + 1], fingerprint);
    assert.equal(args[args.indexOf('--options') + 1], 'runtime');
  }
  const positions = signing.map(([, args]) => args.at(-1));
  for (const item of positions) for (const parent of positions) {
    if (item.startsWith(parent + path.sep)) assert.ok(positions.indexOf(item) < positions.indexOf(parent));
  }
  assert.equal(positions.filter(file => file.endsWith('/Electron Framework')).length, 1, 'framework symlinks are not signed twice');
  assert.ok(positions.some(file => file.endsWith('weather-location.node')));
  assert.ok(f.calls.some(([name, args]) => name.endsWith('/codesign') && args.includes('--verify') && args.includes('--deep')));
});

test('拒绝源路径、源内路径、已存在输出和输出父目录symlink回源，不覆盖现有App', t => {
  assert.equal(typeof api.signWebsiteDistributionApp, 'function');
  for (const kind of ['same', 'nested', 'existing', 'symlink-parent']) {
    const f = appFixture(t);
    let destinationApp = f.sourceApp;
    if (kind === 'nested') destinationApp = path.join(f.sourceApp, 'Nested.app');
    if (kind === 'existing') { destinationApp = f.destinationApp; fs.mkdirSync(destinationApp, { recursive: true }); }
    if (kind === 'symlink-parent') {
      fs.symlinkSync(f.sourceApp, path.join(f.temporary, 'alias'));
      destinationApp = path.join(f.temporary, 'alias/Changed.app');
    }
    assert.throws(() => api.signWebsiteDistributionApp({ ...f, destinationApp, identity, teamId }), { code: 'WEBSITE_STAGED_COPY_REQUIRED' });
    assert.ok(!f.calls.some(([name]) => name.endsWith('/ditto') || name.endsWith('/codesign')));
  }
});

test('失败即停止：不存在identity不复制；内层签名失败不签外App；不暴露工具秘密', t => {
  assert.equal(typeof api.signWebsiteDistributionApp, 'function');
  const unavailable = appFixture(t);
  assert.throws(() => api.signWebsiteDistributionApp({ ...unavailable, identity, teamId,
    run(name, args) { return name.endsWith('/security') ? '0 valid identities found' : unavailable.run(name, args); }
  }), { code: 'WEBSITE_SIGNING_IDENTITY_UNAVAILABLE' });
  assert.equal(fs.existsSync(unavailable.destinationApp), false);
  const bad = appFixture(t);
  assert.throws(() => api.signWebsiteDistributionApp({ ...bad, identity, teamId, run(name, args) {
    if (name.endsWith('/codesign') && args.includes('--sign')) throw Error('password=TOP_SECRET_PRIVATE_KEY');
    return bad.run(name, args);
  } }), error => error.code === 'WEBSITE_CODESIGN_FAILED' && !String(error).includes('TOP_SECRET'));
  assert.ok(!bad.calls.some(([name, args]) => name.endsWith('/codesign') && args.includes('--sign') && args.at(-1) === bad.destinationApp));
});

test('源内指向外部的symlink拒绝；unsafe entitlements拒绝', t => {
  assert.equal(typeof api.signWebsiteDistributionApp, 'function');
  const f = appFixture(t);
  fs.symlinkSync('/bin/sh', path.join(f.sourceApp, 'Contents/Resources/external-tool'));
  assert.throws(() => api.signWebsiteDistributionApp({ ...f, identity, teamId }), { code: 'WEBSITE_EXTERNAL_SYMLINK' });
  assert.ok(!f.calls.some(([name, args]) => name.endsWith('/codesign') && args.includes('--sign')));
  assert.throws(() => api.preflightWebsiteDistribution({ identity, teamId, run(name, args) {
    if (name.endsWith('/plutil')) return JSON.stringify({ 'com.apple.security.cs.allow-jit': true, 'com.apple.security.get-task-allow': true });
    return f.run(name, args);
  } }), { code: 'WEBSITE_ENTITLEMENTS_INVALID' });
});

test('严格验签通过仍需逐项核对DeveloperID、team、runtime和timestamp，adhoc不能冒充正式签名', t => {
  assert.equal(typeof api.signWebsiteDistributionApp, 'function');
  for (const badDetails of [
    'Signature=adhoc\nTeamIdentifier=not set\n',
    `Authority=${identity}\nTeamIdentifier=WRONG12345\nflags=0x10000(runtime)\nTimestamp=today`,
    `Authority=${identity}\nTeamIdentifier=${teamId}\nflags=0x0(none)\nTimestamp=today`,
    `Authority=${identity}\nTeamIdentifier=${teamId}\nflags=0x10000(runtime)\nSigned Time=today`
  ]) {
    const f = appFixture(t);
    assert.throws(() => api.signWebsiteDistributionApp({ ...f, identity, teamId, run(name, args) {
      return name.endsWith('/codesign') && args.includes('--verbose=4') ? badDetails : f.run(name, args);
    } }), { code: 'WEBSITE_SIGNATURE_POLICY_MISMATCH' });
  }
});

function distributionFixture(t) {
  const f = appFixture(t);
  f.artifactPath = path.join(f.temporary, 'Qiuqiu.dmg');
  fs.writeFileSync(f.artifactPath, 'mock disk image');
  f.submissionId = '12345678-1234-1234-1234-123456789abc';
  const previousRun = f.run;
  f.run = (name, args) => {
    if (name.endsWith('/xcrun') && args[0] === 'notarytool') {
      f.calls.push([name, args]);
      if (args[1] === 'submit') return JSON.stringify({ id: f.submissionId, status: 'Accepted' });
      if (args[1] === 'log') return JSON.stringify({ jobId: f.submissionId, status: 'Accepted', issues: null });
    }
    if (name.endsWith('/spctl')) {
      f.calls.push([name, args]);
      return `${f.artifactPath}: accepted\nsource=Notarized Developer ID\n`;
    }
    return previousRun(name, args);
  };
  return f;
}

test('DMG单独复制后签名容器并验证，源包保持且不回退adhoc', t => {
  assert.equal(typeof api.signWebsiteDiskImage, 'function');
  const f = distributionFixture(t), destinationDmg = path.join(f.temporary, 'signed/Qiuqiu.dmg');
  const result = api.signWebsiteDiskImage({ ...f, sourceDmg: f.artifactPath, destinationDmg, identity, teamId });
  assert.equal(result.dmgPath, destinationDmg);
  assert.equal(result.signed, true);
  assert.equal(result.notarized, false);
  assert.equal(fs.readFileSync(f.artifactPath, 'utf8'), 'mock disk image');
  const signed = f.calls.find(([name, args]) => name.endsWith('/codesign') && args.includes('--sign'));
  assert.equal(signed[1].at(-1), destinationDmg);
  assert.ok(signed[1].includes('--timestamp'));
  assert.ok(!signed[1].includes('--deep'));
});

test('公证只用既有Keychain profile，等待Accepted并读取日志，不自动staple或创建凭据', t => {
  assert.equal(typeof api.notarizeWebsiteArtifact, 'function');
  const f = distributionFixture(t);
  const result = api.notarizeWebsiteArtifact({ ...f, teamId, auth: { keychainProfile: 'existing-profile' } });
  assert.equal(result.notarized, true);
  assert.equal(result.stapled, false);
  assert.equal(result.submissionId, f.submissionId);
  const submission = f.calls.find(([, args]) => args[0] === 'notarytool' && args[1] === 'submit')[1];
  assert.ok(submission.includes('--wait'));
  assert.ok(submission.includes('--output-format'));
  assert.equal(submission[submission.indexOf('--keychain-profile') + 1], 'existing-profile');
  assert.ok(f.calls.some(([, args]) => args[0] === 'notarytool' && args[1] === 'log'));
  assert.ok(!f.calls.find(([, args]) => args[0] === 'notarytool' && args[1] === 'log')[1].includes('--output-format'), 'log already emits JSON; use the Apple/Electron documented arguments');
  assert.ok(!f.calls.some(([, args]) => args.includes('store-credentials') || args[0] === 'stapler'));
  assert.ok(!JSON.stringify(result).includes('existing-profile'));
});

test('API key仅传现有文件路径，不读取私钥内容；认证缺失/混合时拒绝不上传', t => {
  assert.equal(typeof api.notarizeWebsiteArtifact, 'function');
  const f = distributionFixture(t), keyPath = path.join(f.temporary, 'AuthKey_EXAMPLE123.p8');
  fs.writeFileSync(keyPath, 'PRIVATE_KEY_DO_NOT_LOG', { mode: 0o600 });
  const auth = { apiKeyPath: keyPath, keyId: 'EXAMPLE123', issuer: '12345678-1234-1234-1234-123456789abc' };
  const result = api.notarizeWebsiteArtifact({ ...f, teamId, auth });
  assert.equal(result.notarized, true);
  const args = f.calls.find(([, values]) => values[0] === 'notarytool' && values[1] === 'submit')[1];
  assert.equal(args[args.indexOf('--key') + 1], keyPath);
  assert.ok(!args.includes('PRIVATE_KEY_DO_NOT_LOG'));
  assert.ok(!JSON.stringify(result).includes(keyPath));
  for (const invalid of [{}, { ...auth, keychainProfile: 'mixed' }, { appleId: 'private@example.com', password: 'SECRET' }]) {
    const rejected = distributionFixture(t);
    assert.throws(() => api.notarizeWebsiteArtifact({ ...rejected, teamId, auth: invalid }), { code: 'WEBSITE_NOTARY_AUTH_REQUIRED' });
    assert.ok(!rejected.calls.some(([, values]) => values.includes('submit')));
  }
});

test('公证拒绝Invalid/In Progress/损坏JSON/日志错误，永不误报Accepted', t => {
  assert.equal(typeof api.notarizeWebsiteArtifact, 'function');
  for (const status of ['Invalid', 'In Progress', 'bad-json', 'bad-log']) {
    const f = distributionFixture(t);
    assert.throws(() => api.notarizeWebsiteArtifact({ ...f, teamId, auth: { keychainProfile: 'profile' }, run(name, args) {
      if (args[0] === 'notarytool' && args[1] === 'submit') return status === 'bad-json' ? 'not JSON secret=DO_NOT_PRINT' : JSON.stringify({ id: f.submissionId, status: status === 'bad-log' ? 'Accepted' : status });
      if (args[0] === 'notarytool' && args[1] === 'log' && status === 'bad-log') return JSON.stringify({ jobId: f.submissionId, status: 'Accepted', issues: [{ severity: 'error', message: 'DO_NOT_PRINT' }] });
      return f.run(name, args);
    } }), error => /^WEBSITE_NOTARIZATION_/.test(error.code) && !String(error).includes('DO_NOT_PRINT'));
  }
});

test('staple只贴票并验证，不推断Gatekeeper；ZIP不能贴票', t => {
  assert.equal(typeof api.stapleWebsiteArtifact, 'function');
  const f = distributionFixture(t);
  const result = api.stapleWebsiteArtifact({ ...f });
  assert.equal(result.stapled, true);
  assert.equal(result.gatekeeperAssessed, false);
  assert.deepEqual(f.calls.filter(([, args]) => args[0] === 'stapler').map(([, args]) => args.slice(0, 2)), [['stapler', 'staple'], ['stapler', 'validate']]);
  const zip = path.join(f.temporary, 'Qiuqiu.zip'); fs.writeFileSync(zip, 'zip');
  assert.throws(() => api.stapleWebsiteArtifact({ ...f, artifactPath: zip }), { code: 'WEBSITE_ARTIFACT_UNSUPPORTED' });
});

test('最终validate必须严格验签、有效票据、Gatekeeper明确接受且来源是Notarized Developer ID', t => {
  assert.equal(typeof api.validateWebsiteArtifact, 'function');
  const f = distributionFixture(t);
  const result = api.validateWebsiteArtifact({ ...f, teamId });
  assert.equal(result.signatureValidated, true);
  assert.equal(result.stapleValidated, true);
  assert.equal(result.gatekeeperAccepted, true);
  const assessment = f.calls.find(([name]) => name.endsWith('/spctl'))[1];
  assert.equal(assessment[assessment.indexOf('--type') + 1], 'open');
  assert.ok(assessment.includes('context:primary-signature'));
  for (const output of ['rejected\nsource=no usable signature', 'accepted\nsource=User ID']) {
    assert.throws(() => api.validateWebsiteArtifact({ ...f, teamId, run(name, args) {
      return name.endsWith('/spctl') ? output : f.run(name, args);
    } }), { code: 'WEBSITE_GATEKEEPER_NOT_ACCEPTED' });
  }
});

test('CLI默认仅显示帮助，签名/公证/贴票必须显式execute；错误和报告不泄露认证参数', t => {
  assert.equal(typeof api.runCli, 'function');
  let output = '', errors = '';
  const capture = { stdout: { write: data => { output += data; } }, stderr: { write: data => { errors += data; } }, run: () => { throw Error('must not run'); } };
  assert.equal(api.runCli([], capture), 0);
  assert.ok(output.includes('preflight'));
  for (const phase of ['sign', 'sign-dmg', 'notarize', 'staple']) {
    errors = '';
    assert.equal(api.runCli([phase], capture), 1);
    assert.ok(errors.includes('WEBSITE_EXECUTE_REQUIRED'));
  }
  errors = '';
  assert.equal(api.runCli(['notarize', '--execute', '--password', 'PRIVATE_PASSWORD'], capture), 1);
  assert.ok(!errors.includes('PRIVATE_PASSWORD'));
  const f = distributionFixture(t); output = ''; errors = '';
  const code = api.runCli(['preflight', '--identity', identity, '--team-id', teamId], { ...capture, run: f.run });
  assert.equal(code, 0);
  assert.equal(JSON.parse(output).signed, false);
  assert.equal(errors, '');
});

test('afterNestedSign返回Promise时拒绝，不遗漏异步更新就签外App', t => {
  const f = appFixture(t);
  assert.throws(() => api.signWebsiteDistributionApp({ ...f, identity, teamId, afterNestedSign() { return Promise.resolve(); } }), { code: 'WEBSITE_NESTED_FINALIZE_FAILED' });
  assert.ok(!f.calls.some(([name, args]) => name.endsWith('/codesign') && args.includes('--sign') && args.at(-1) === f.destinationApp));
});

test('standalone Node和CLI等MachO executable得到最小JIT权限，库不扩权且根App保留位置权限', t => {
  const f = appFixture(t), captured = new Map();
  api.signWebsiteDistributionApp({ ...f, identity, teamId, run(name, args) {
    if (name.endsWith('/codesign') && args.includes('--sign')) {
      const index = args.indexOf('--entitlements');
      captured.set(args.at(-1), index >= 0 ? fs.readFileSync(args[index + 1], 'utf8') : null);
    }
    return f.run(name, args);
  } });
  for (const relative of ['Contents/Resources/qiuqiu-workbuddy/runtime/node', 'Contents/Resources/qiuqiu-codex/darwin-arm64/codex']) {
    const entitlements = captured.get(path.join(f.destinationApp, relative));
    assert.ok(entitlements?.includes('com.apple.security.cs.allow-jit'), `${relative} requires JIT-safe hardened runtime`);
    assert.ok(!entitlements.includes('com.apple.security.personal-information.location'));
    assert.ok(!entitlements.includes('allow-unsigned-executable-memory'));
    assert.ok(!entitlements.includes('disable-library-validation'));
  }
  assert.equal(captured.get(path.join(f.destinationApp, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/weather-location.node')), null);
  assert.ok(captured.get(f.destinationApp).includes('com.apple.security.personal-information.location'));
});

test('1.0.4签名覆盖appex wrapper和可执行文件、Bridge及全部四类node，并分别读回最小权限', t => {
  const f = appFixture(t);
  api.signWebsiteDistributionApp({ ...f, identity, teamId });
  const group = { 'com.apple.security.application-groups': [`${teamId}.local.xiaokun.emotionball.pet`] };
  const widget = { 'com.apple.security.app-sandbox': true, ...group };
  const extension = path.join(f.destinationApp, 'Contents/PlugIns/QiuqiuCalendarWidgets.appex');
  const executable = path.join(extension, 'Contents/MacOS/QiuqiuCalendarWidgets');
  assert.deepEqual(f.signedEntitlements.get(extension), widget);
  assert.deepEqual(f.signedEntitlements.get(executable), widget);
  assert.deepEqual(f.signedEntitlements.get(path.join(f.destinationApp, 'Contents/Helpers/QiuqiuWidgetBridge')), group);
  const main = { 'com.apple.security.cs.allow-jit': true, 'com.apple.security.personal-information.location': true,
    'com.apple.security.personal-information.calendars': true, ...group };
  assert.deepEqual(f.signedEntitlements.get(f.destinationApp), main);
  assert.deepEqual(f.signedEntitlements.get(path.join(f.destinationApp, 'Contents/MacOS/Qiuqiu')), main);
  for (const name of ['weather-location', 'calendar-events', 'plugin-host', 'widget-center']) {
    const file = path.join(f.destinationApp, `Contents/Resources/app.asar.unpacked/desktop-pet/native/${name}.node`);
    assert.deepEqual(f.signedEntitlements.get(file), {}, `${name} must be signed without process permissions`);
    assert.ok(f.calls.some(([command, args]) => command.endsWith('/codesign') && args.includes('--entitlements') && args.includes(':-') && args.at(-1) === file));
  }
  const signed = [...f.signedEntitlements.keys()];
  assert.ok(signed.indexOf(executable) < signed.indexOf(extension));
  assert.ok(signed.indexOf(extension) < signed.indexOf(f.destinationApp));
});

test('嵌套旧profile与CodeSignature只从staged副本移除，源包不改动；验收拒绝残留profile', t => {
  const f = appFixture(t);
  const nested = path.join(f.sourceApp, 'Contents/PlugIns/QiuqiuCalendarWidgets.appex/Contents');
  fs.mkdirSync(path.join(nested, '_CodeSignature'));
  fs.writeFileSync(path.join(nested, '_CodeSignature/CodeResources'), 'old signature resources');
  fs.writeFileSync(path.join(nested, 'embedded.provisionprofile'), 'old MAS profile');
  api.signWebsiteDistributionApp({ ...f, identity, teamId });
  assert.equal(fs.readFileSync(path.join(nested, 'embedded.provisionprofile'), 'utf8'), 'old MAS profile');
  assert.equal(fs.readFileSync(path.join(nested, '_CodeSignature/CodeResources'), 'utf8'), 'old signature resources');
  const stagedNested = path.join(f.destinationApp, path.relative(f.sourceApp, nested));
  assert.equal(fs.existsSync(path.join(stagedNested, 'embedded.provisionprofile')), false);
  assert.equal(fs.existsSync(path.join(stagedNested, '_CodeSignature')), false);
  fs.writeFileSync(path.join(stagedNested, 'embedded.mobileprovision'), 'unexpected profile');
  assert.throws(() => api.validateWebsiteArtifact({ ...f, artifactPath: f.destinationApp, teamId }), { code: 'WEBSITE_DARWIN_APP_REQUIRED' });
});

test('appex缺少MachO或bundle与可执行名称不一致时，在签名任何代码前拒绝', t => {
  for (const kind of ['missing-executable', 'wrong-name', 'wrong-bundle', 'wrong-extension-point']) {
    const f = appFixture(t);
    const folder = path.join(f.sourceApp, 'Contents/PlugIns/QiuqiuCalendarWidgets.appex/Contents');
    const info = plist.parse(fs.readFileSync(path.join(folder, 'Info.plist'), 'utf8'));
    if (kind === 'missing-executable') fs.unlinkSync(path.join(folder, 'MacOS/QiuqiuCalendarWidgets'));
    if (kind === 'wrong-name') info.CFBundleExecutable = 'OtherWidgets';
    if (kind === 'wrong-bundle') info.CFBundleIdentifier += '.unexpected';
    if (kind === 'wrong-extension-point') info.NSExtension.NSExtensionPointIdentifier = 'other';
    fs.writeFileSync(path.join(folder, 'Info.plist'), plist.build(info));
    assert.throws(() => api.signWebsiteDistributionApp({ ...f, identity, teamId }), { code: 'WEBSITE_WIDGET_BUNDLE_INVALID' });
    assert.equal(f.signedEntitlements.size, 0);
  }
});

test('签名通过也拒绝实际权限缺失、错误AppGroup或意外restricted/MAS权限', t => {
  const cases = [
    ['Contents/MacOS/Qiuqiu', value => { delete value['com.apple.security.personal-information.calendars']; }],
    ['Contents/PlugIns/QiuqiuCalendarWidgets.appex/Contents/MacOS/QiuqiuCalendarWidgets', value => { delete value['com.apple.security.app-sandbox']; }],
    ['Contents/PlugIns/QiuqiuCalendarWidgets.appex', value => { value['com.apple.security.application-groups'] = ['OTHER12345.wrong']; }],
    ['Contents/PlugIns/QiuqiuCalendarWidgets.appex', value => { value['com.apple.application-identifier'] = `${teamId}.local.xiaokun.emotionball.pet.widgets`; }],
    ['Contents/Helpers/QiuqiuWidgetBridge', value => { value['com.apple.security.inherit'] = true; }],
    ['Contents/Helpers/QiuqiuWidgetBridge', value => { value['com.apple.security.app-sandbox'] = true; }],
    ['Contents/Resources/app.asar.unpacked/desktop-pet/native/widget-center.node', value => { value['com.apple.security.cs.disable-library-validation'] = true; }]
  ];
  for (const [relative, mutate] of cases) {
    const f = appFixture(t), target = path.join(f.destinationApp, relative);
    assert.throws(() => api.signWebsiteDistributionApp({ ...f, identity, teamId, run(command, args) {
      const output = f.run(command, args);
      if (command.endsWith('/codesign') && args.includes(':-') && args.at(-1) === target) {
        const actual = structuredClone(f.signedEntitlements.get(target));
        mutate(actual);
        return plist.build(actual);
      }
      return output;
    } }), { code: 'WEBSITE_ENTITLEMENTS_UNVERIFIED' });
    assert.ok(!f.signedEntitlements.has(f.destinationApp));
  }
});

test('最终App验收逐项复核同Team及权限，不能只凭外层deep verify通过', t => {
  const f = distributionFixture(t);
  api.signWebsiteDistributionApp({ ...f, identity, teamId });
  const result = api.validateWebsiteArtifact({ ...f, artifactPath: f.destinationApp, teamId });
  assert.equal(result.gatekeeperAccepted, true);
  const bridge = path.join(f.destinationApp, 'Contents/Helpers/QiuqiuWidgetBridge');
  assert.throws(() => api.validateWebsiteArtifact({ ...f, artifactPath: f.destinationApp, teamId, run(command, args) {
    if (command.endsWith('/codesign') && args.includes('--verbose=4') && args.at(-1) === bridge) {
      return `Authority=${identity}\nTeamIdentifier=WRONG12345\nflags=0x10000(runtime)\nTimestamp=today`;
    }
    return f.run(command, args);
  } }), { code: 'WEBSITE_SIGNATURE_POLICY_MISMATCH' });
  f.signedEntitlements.set(bridge, { 'com.apple.security.app-sandbox': true, 'com.apple.security.inherit': true });
  assert.throws(() => api.validateWebsiteArtifact({ ...f, artifactPath: f.destinationApp, teamId }), { code: 'WEBSITE_ENTITLEMENTS_UNVERIFIED' });
});

test('最终Gatekeeper失败保留rejected原诊断并隐藏秘密，公证失败不回显认证工具输出', t => {
  const f = distributionFixture(t);
  assert.throws(() => api.validateWebsiteArtifact({ ...f, teamId, run(name, args) {
    if (name.endsWith('/spctl')) throw Object.assign(Error('tool failed'), { stderr: 'Qiuqiu.dmg: rejected\nsource=no usable signature\npassword=TOP_SECRET\n-----BEGIN PRIVATE KEY-----\n' + 'PRIVATE_KEY_DATA'.repeat(2000) + '\n-----END PRIVATE KEY-----\n' });
    return f.run(name, args);
  } }), error => error.code === 'WEBSITE_GATEKEEPER_NOT_ACCEPTED' &&
    error.diagnostic?.includes('rejected') && error.diagnostic.includes('source=no usable signature') && !JSON.stringify(error).includes('TOP_SECRET') && !JSON.stringify(error).includes('PRIVATE_KEY_DATA'));
  assert.throws(() => api.notarizeWebsiteArtifact({ ...f, teamId, auth: { keychainProfile: 'existing-profile' }, run(name, args) {
    if (args[0] === 'notarytool') throw Object.assign(Error('credentials rejected PRIVATE_VALUE'), { stderr: 'keychain-profile=PRIVATE_VALUE' });
    return f.run(name, args);
  } }), error => !JSON.stringify(error).includes('PRIVATE_VALUE') && error.diagnostic === undefined);
});
