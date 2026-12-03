'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { websiteConfiguration, prepareStaging } = require('../scripts/package-mac');
const root = path.resolve(__dirname, '../..');

test('website release cannot relabel a different source release or omit its signing team', () => {
  const pkg = { version: '1.0.5', qiuqiuNativeWidgets: true };
  const config = websiteConfiguration(pkg, { version: '1.0.5', teamId: 'SUUX53KQQV', buildVersion: '1796253776' });
  assert.equal(config.nativeWidgetsEnabled, true);
  assert.equal(config.marketingVersion, '1.0.5');
  assert.equal(config.buildVersion, '1796253776');
  assert.equal(config.bundleId, 'local.xiaokun.emotionball.pet');
  assert.throws(() => websiteConfiguration(pkg, { version: '1.0.6', teamId: 'SUUX53KQQV' }), /frozen source/);
  assert.throws(() => websiteConfiguration(pkg, { version: '1.0.5' }), /team/);
  assert.throws(() => websiteConfiguration(pkg, { version: '1.0.5', teamId: 'SUUX53KQQV', buildVersion: '../bad' }), /build/);
});

test('website staging retains native widget startup metadata and same-version calendar/provider sources', t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-website-105-staging-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const before = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
  const staged = prepareStaging(root, folder, { weatherNative: false, calendarNative: false, websiteVersion: '1.0.5' });
  const pkg = JSON.parse(fs.readFileSync(path.join(staged, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '1.0.5');
  assert.equal(pkg.qiuqiuDistribution, 'website');
  assert.equal(pkg.qiuqiuReleaseProfile, 'website-current');
  assert.equal(pkg.qiuqiuNativeWidgets, true);
  assert.equal(pkg.main, 'desktop-pet/main.js');
  assert.equal(pkg.hydrationPreview, undefined);
  assert.equal(pkg.qiuqiuAcceptance, undefined);
  for (const file of ['lib/native-widget-sync.js', 'lib/native-widget-links.js', 'lib/native-widget-reload.js',
    'lib/selected-directory-access.js', 'lib/mas-installed-zcode-access.js', 'lib/mas-installed-workbuddy-access.js',
    'lib/mas-installed-codex-access.js', 'lib/system-calendar.js', 'calendar-renderer.js',
    'lib/hydration.js', 'lib/hydration-window.js', 'hydration-card-preload.js', 'global-hydration.js', 'global-hydration.css']) {
    const relative = path.join('desktop-pet', file);
    assert.deepEqual(fs.readFileSync(path.join(staged, relative)), fs.readFileSync(path.join(root, relative)), relative);
  }
  const hydrationFiles = fs.readdirSync(path.join(root, 'desktop-pet/hydration-ui')).filter(file =>
    fs.statSync(path.join(root, 'desktop-pet/hydration-ui', file)).isFile());
  assert.ok(hydrationFiles.includes('records.js') && hydrationFiles.includes('widget.html') && hydrationFiles.includes('panel.html'));
  for (const file of hydrationFiles) {
    const relative = path.join('desktop-pet/hydration-ui', file);
    assert.deepEqual(fs.readFileSync(path.join(staged, relative)), fs.readFileSync(path.join(root, relative)), relative);
  }
  for (const relative of ['workbuddy-desktop-hook/plugins/qiuqiu-task-events/scripts/emit-metadata.sh',
    'zcode-desktop-hook/plugins/qiuqiu-zcode-task-events/scripts/emit-metadata.sh']) {
    const file = path.join('desktop-pet/assets', relative);
    assert.deepEqual(fs.readFileSync(path.join(staged, file)), fs.readFileSync(path.join(root, file)));
  }
  assert.equal(fs.readFileSync(path.join(root, 'package.json'), 'utf8'), before);
});

test('both website architectures request full-mode native widgets for the approved release', async () => {
  const { prepareNativeWidgets } = require('../scripts/package-native-widgets');
  for (const targetArch of ['arm64', 'x64']) {
    const config = websiteConfiguration({ version: '1.0.5', qiuqiuNativeWidgets: true }, {
      version: '1.0.5', teamId: 'SUUX53KQQV', buildVersion: '1796253776', targetArch
    });
    let requested;
    await prepareNativeWidgets('/source', { qiuqiuNativeWidgets: true }, config, (_root, options) => { requested = options; return {}; });
    assert.equal(requested.targetArch, targetArch);
    const normalized = require('../scripts/build-native-widgets').normalizeNativeWidgetOptions(requested);
    assert.equal(normalized.hydrationOnly, false);
    assert.equal(normalized.urlScheme, 'qiuqiu-widget');
    assert.equal(normalized.version, '1.0.5');
    assert.equal(normalized.buildVersion, '1796253776');
  }
});
