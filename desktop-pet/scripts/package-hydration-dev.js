'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { packager } = require('@electron/packager');
const { prepareStaging, buildPackagerOptions, findElectronZipDir } = require('./package-mac');
const release = require('./mas-release-profile');
const { buildWeatherLocation } = require('./build-weather-location');
const { buildCalendarEvents } = require('./build-calendar-events');
const { buildPluginHost } = require('./build-plugin-host');
const { makeIcon } = require('./make-icon');
const { buildNativeWidgets } = require('./build-native-widgets');
const { stageWidgetModule, embedNativeWidgets } = require('./package-native-widgets');
const { signHydrationDevelopment } = require('./sign-hydration-development');
const { refreshBundledManifests } = require('./package-mas-development');
const { MAS_ASAR_UNPACK } = require('./package-mas');

async function packageHydration(root = path.resolve(__dirname, '../..')) {
  if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('喝水开发版需要在 Apple 芯片 Mac 上构建。');
  const original = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  if (original.qiuqiuReleaseProfile !== release.FIRST_RELEASE) throw new Error('喝水开发版必须基于 mas-first 商店版本构建。');
  const config = { releaseProfile: original.qiuqiuReleaseProfile };
  buildWeatherLocation(root);
  buildCalendarEvents(root, { targetArch: 'arm64' });
  const pluginInclude = process.env.PLUGIN_HOST_NODE_INCLUDE;
  const sharedInclude = process.env.WEATHER_NODE_INCLUDE || process.env.CALENDAR_NODE_INCLUDE || process.env.WIDGET_NODE_INCLUDE;
  try {
    if (!pluginInclude && sharedInclude) process.env.PLUGIN_HOST_NODE_INCLUDE = sharedInclude;
    buildPluginHost(root);
  } finally {
    if (pluginInclude === undefined) delete process.env.PLUGIN_HOST_NODE_INCLUDE;
    else process.env.PLUGIN_HOST_NODE_INCLUDE = pluginInclude;
  }
  const options = { ...buildPackagerOptions(root, makeIcon(root), findElectronZipDir()),
    asar: { unpack: MAS_ASAR_UNPACK },
    dir: path.join(root, 'desktop-pet/build/hydration-dev-staging'),
    out: path.join(root, 'dist/hydration-dev'),
    name: '球球喝水开发版', executableName: 'QiuqiuHydrationDev',
    appBundleId: 'local.xiaokun.qiuqiu.hydration-development',
    extraResource: release.resourceNames(config).map(name => path.join(root, 'desktop-pet/build', name)),
    buildVersion: String(Math.floor(Date.now() / 1000)) };
  const version = original.version;
  const widgets = buildNativeWidgets(root, { bundleId: options.appBundleId, teamId: 'SUUX53KQQV',
    version, buildVersion: options.buildVersion, hydrationOnly: true });
  prepareStaging(root, options.dir, { pluginNative: true });
  release.trimStaging(options.dir, config);
  stageWidgetModule(options.dir, widgets);
  const manifest = path.join(options.dir, 'package.json');
  fs.writeFileSync(manifest, JSON.stringify({ ...JSON.parse(fs.readFileSync(manifest, 'utf8')),
    productName: options.name, version, hydrationPreview: true,
    qiuqiuAcceptance: 'mas', qiuqiuDistribution: 'mas-candidate',
    qiuqiuReleaseProfile: release.FIRST_RELEASE }, null, 2) + '\n');
  const outputs = await packager(options);
  if (!Array.isArray(outputs) || outputs.length !== 1) throw new Error('未生成唯一的喝水开发版');
  const appPath = path.join(outputs[0], options.name + '.app');
  if (!fs.existsSync(appPath)) throw new Error('找不到打包后的喝水开发版');
  release.assertNoBundledProviders(appPath, config);
  const pluginPath = path.join(appPath, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/plugin-host.node');
  if (!fs.existsSync(pluginPath)) throw new Error('插件桥组件未解包。');
  const languageResources = release.trimElectronLocales(appPath, config);
  fs.copyFileSync(path.join(root, 'desktop-pet/native/PrivacyInfo.xcprivacy'),
    path.join(appPath, 'Contents/Resources/PrivacyInfo.xcprivacy'));
  const signingDirectory = path.join(root, 'desktop-pet/build/hydration-development-signing');
  fs.mkdirSync(signingDirectory, { recursive: true });
  embedNativeWidgets(appPath, widgets, signingDirectory);
  let bundledManifestRefresh;
  const signature = signHydrationDevelopment(appPath, { appGroup: widgets.appGroup,
    afterNestedSign(app) { bundledManifestRefresh = refreshBundledManifests(app, fs, 'arm64', config); } });
  fs.writeFileSync(path.join(outputs[0], 'build.json'), JSON.stringify({ appPath, version,
    buildVersion: options.buildVersion, bundleId: options.appBundleId,
    widgetBundleId: widgets.widgetBundleId, appGroup: widgets.appGroup, urlScheme: widgets.urlScheme,
    releaseProfile: config.releaseProfile, acceptance: 'mas', ...release.providerRuntimeMetadata(config),
    bundledManifestRefresh, languageResources,
    nativeHydration: true, signature, notarized: false, published: false }, null, 2) + '\n');
  return appPath;
}
if (require.main === module) packageHydration().then(result => process.stdout.write(result + '\n'))
  .catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { packageHydration };
