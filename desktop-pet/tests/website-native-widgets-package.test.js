'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { websiteConfiguration, prepareStaging } = require('../scripts/package-mac');
const root = path.resolve(__dirname, '../..');

test('website release cannot relabel a different source release or omit its signing team', () => {
  const pkg = { version: '1.0.4', qiuqiuNativeWidgets: true };
  const config = websiteConfiguration(pkg, { version: '1.0.4', teamId: 'SUUX53KQQV', buildVersion: '1796084073' });
  assert.equal(config.nativeWidgetsEnabled, true);
  assert.equal(config.marketingVersion, '1.0.4');
  assert.equal(config.buildVersion, '1796084073');
  assert.equal(config.bundleId, 'local.xiaokun.emotionball.pet');
  assert.throws(() => websiteConfiguration(pkg, { version: '1.0.5', teamId: 'SUUX53KQQV' }), /frozen source/);
  assert.throws(() => websiteConfiguration(pkg, { version: '1.0.4' }), /team/);
  assert.throws(() => websiteConfiguration(pkg, { version: '1.0.4', teamId: 'SUUX53KQQV', buildVersion: '../bad' }), /build/);
});

test('website staging retains native widget startup metadata and same-version calendar/provider sources', t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-website-104-staging-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const before = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
  const staged = prepareStaging(root, folder, { weatherNative: false, calendarNative: false, websiteVersion: '1.0.4' });
  const pkg = JSON.parse(fs.readFileSync(path.join(staged, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '1.0.4');
  assert.equal(pkg.qiuqiuDistribution, 'website');
  assert.equal(pkg.qiuqiuReleaseProfile, 'website-current');
  assert.equal(pkg.qiuqiuNativeWidgets, true);
  assert.equal(pkg.main, 'desktop-pet/main.js');
  for (const file of ['lib/native-widget-sync.js', 'lib/native-widget-links.js', 'lib/native-widget-reload.js',
    'lib/selected-directory-access.js', 'lib/mas-installed-zcode-access.js', 'lib/mas-installed-workbuddy-access.js',
    'lib/mas-installed-codex-access.js', 'lib/system-calendar.js', 'calendar-renderer.js']) {
    const relative = path.join('desktop-pet', file);
    assert.deepEqual(fs.readFileSync(path.join(staged, relative)), fs.readFileSync(path.join(root, relative)), relative);
  }
  for (const relative of ['workbuddy-desktop-hook/plugins/qiuqiu-task-events/scripts/emit-metadata.sh',
    'zcode-desktop-hook/plugins/qiuqiu-zcode-task-events/scripts/emit-metadata.sh']) {
    const file = path.join('desktop-pet/assets', relative);
    assert.deepEqual(fs.readFileSync(path.join(staged, file)), fs.readFileSync(path.join(root, file)));
  }
  assert.equal(fs.readFileSync(path.join(root, 'package.json'), 'utf8'), before);
});
