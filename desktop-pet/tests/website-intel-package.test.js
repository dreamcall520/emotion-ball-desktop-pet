'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findElectronZipDir, buildPackagerOptions, websiteConfiguration, packageMac } = require('../scripts/package-mac');

test('Intel distribution chooses its own Electron archive even when an ARM archive is at the cache root', t => {
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-intel-runtime-cache-'));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  fs.writeFileSync(path.join(cache, 'electron-v43.4.1-darwin-arm64.zip'), 'arm fixture');
  assert.equal(findElectronZipDir(cache, 'x64'), null);
  const intel = path.join(cache, 'intel');
  fs.mkdirSync(intel);
  fs.writeFileSync(path.join(intel, 'electron-v43.4.1-darwin-x64.zip'), 'intel fixture');
  assert.equal(findElectronZipDir(cache, 'x64'), intel);
  assert.equal(findElectronZipDir(cache), cache);
});

test('Intel runtime and widgets share the requested architecture without changing release identity or version', () => {
  const config = websiteConfiguration({ version: '1.0.4', qiuqiuNativeWidgets: true }, {
    version: '1.0.4', teamId: 'SUUX53KQQV', buildVersion: '1796084073', targetArch: 'x64'
  });
  const options = buildPackagerOptions('/source', '/icon.icns', '/intel-cache', { targetArch: config.arch });
  assert.equal(config.arch, 'x64');
  assert.equal(options.arch, config.arch);
  assert.equal(options.platform, 'darwin');
  assert.equal(config.nativeWidgetsEnabled, true);
  assert.equal(config.marketingVersion, '1.0.4');
  assert.equal(config.bundleId, options.appBundleId);
  assert.equal(buildPackagerOptions('/source', '/icon.icns').arch, 'arm64');
});

test('unsupported or incomplete architecture requests fail before building instead of falling back to ARM', async () => {
  for (const targetArch of ['ia32', 'x86_64', 'universal', null, '']) {
    assert.throws(() => findElectronZipDir('/missing-cache', targetArch), /architecture/);
    assert.throws(() => buildPackagerOptions('/source', '/icon.icns', null, { targetArch }), /architecture/);
    await assert.rejects(packageMac('/missing-source', { website: true, targetArch }), /architecture/);
  }
  await assert.rejects(packageMac('/missing-source', { targetArch: 'x64' }), /website distribution/);
});
