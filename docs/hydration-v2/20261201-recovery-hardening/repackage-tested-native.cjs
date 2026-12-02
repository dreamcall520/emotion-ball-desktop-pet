'use strict';
// Reuse only the signed hydration components; the source tree also contains
// unrelated in-progress calendar widget changes.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../../..');
const sourceApp = process.env.QIUQIU_NATIVE_SOURCE_APP;
if (!sourceApp || !fs.existsSync(sourceApp)) throw Error('Provide the verified signed hydration App as QIUQIU_NATIVE_SOURCE_APP');
execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', sourceApp]);
const config = JSON.parse(fs.readFileSync(path.join(sourceApp, 'Contents/Resources/QiuqiuWidgetBridge.json')));
if (config.hydrationOnly !== true || config.containingBundleId !== 'local.xiaokun.qiuqiu.hydration-development') throw Error('Wrong hydration component source');
const artifacts = {
  extensionPath: path.join(sourceApp, 'Contents/PlugIns/QiuqiuCalendarWidgets.appex'),
  helperPath: path.join(sourceApp, 'Contents/Helpers/QiuqiuWidgetBridge'),
  helperConfigPath: path.join(sourceApp, 'Contents/Resources/QiuqiuWidgetBridge.json'),
  widgetCenterPath: path.join(sourceApp, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/widget-center.node'),
  widgetBundleId: config.widgetBundleId, appGroup: config.appGroup, urlScheme: config.urlScheme, hydrationOnly: true
};
for (const field of ['extensionPath', 'helperPath', 'helperConfigPath', 'widgetCenterPath']) {
  if (!fs.existsSync(artifacts[field])) throw Error('Missing tested component: ' + field);
}
const nativeBuildVersion = execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleVersion', 'raw', path.join(artifacts.extensionPath, 'Contents/Info.plist')], { encoding: 'utf8' }).trim();
const sourceAsarSha256 = createHash('sha256').update(fs.readFileSync(path.join(sourceApp, 'Contents/Resources/app.asar'))).digest('hex');
const nativeBuild = require(path.join(root, 'desktop-pet/scripts/build-native-widgets'));
nativeBuild.buildNativeWidgets = (_root, options) => {
  if (!options.hydrationOnly || options.bundleId !== config.containingBundleId) throw Error('Wrong component destination');
  return artifacts;
};
require(path.join(root, 'desktop-pet/scripts/package-hydration-dev')).packageHydration(root).then(app => {
  const metadata = path.join(path.dirname(app), 'build.json');
  const result = JSON.parse(fs.readFileSync(metadata));
  result.reusedNativeBuild = nativeBuildVersion;
  result.nativeSourceAsarSha256 = sourceAsarSha256;
  result.nativeReuseReason = 'Only JavaScript work-area recovery and failed native refresh request compensation changed; reuse verified hydration-only components.';
  fs.writeFileSync(metadata, JSON.stringify(result, null, 2) + '\n');
  console.log(app);
}).catch(error => { console.error(error); process.exitCode = 1; });
