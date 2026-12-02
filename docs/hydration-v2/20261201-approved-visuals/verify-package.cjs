'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const asar = require('@electron/asar');
const root = path.resolve(__dirname, '../../..');
const app = process.argv[2];
const archive = path.join(app, 'Contents/Resources/app.asar');
const staging = path.join(root, 'desktop-pet/build/hydration-dev-staging');
const failures = [];
let matched = 0, signedNative = 0;
function verify(directory, relative = '') {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const name = path.posix.join(relative, entry.name), full = path.join(directory, entry.name);
    if (entry.isDirectory()) { verify(full, name); continue; }
    if (!entry.isFile()) continue;
    if (name.endsWith('.node')) { signedNative++; continue; }
    try {
      const actual = asar.extractFile(archive, name), expected = fs.readFileSync(full);
      if (name === 'package.json') {
        const manifest = JSON.parse(expected); delete manifest.private;
        assert.deepEqual(JSON.parse(actual), manifest);
      } else assert.deepEqual(actual, expected);
      matched++;
    } catch (error) { failures.push({ file: name, error: error.message }); }
  }
}
verify(staging);
for (const relative of ['desktop-pet/main.js', 'desktop-pet/lib/hydration.js',
  'desktop-pet/hydration-ui/panel.html', 'desktop-pet/hydration-ui/widget.html',
  'desktop-pet/hydration-ui/records.css', 'desktop-pet/hydration-ui/records.js',
  'desktop-pet/hydration-ui/menu.js', 'desktop-pet/hydration-ui/embed.css',
  'desktop-pet/hydration-ui/controls.css', 'desktop-pet/hydration-ui/production.css']) {
  assert.deepEqual(asar.extractFile(archive, relative), fs.readFileSync(path.join(root, relative)));
}
execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
const build = execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleVersion', 'raw', path.join(app, 'Contents/Info.plist')], { encoding: 'utf8' }).trim();
const result = { build, asarSha256: createHash('sha256').update(fs.readFileSync(archive)).digest('hex'), stagingFilesMatched: matched,
  signedNativeModules: signedNative, failures, manifestNormalizedOnlyPrivate: true, strictSignature: true,
  reusedNativeBuild: '1795929615', releaseProfile: 'mas-first', acceptance: 'mas' };
fs.writeFileSync(path.join(__dirname, 'package-integrity.json'), JSON.stringify(result, null, 2) + '\n');
assert.deepEqual(failures, []);
console.log(JSON.stringify(result));
