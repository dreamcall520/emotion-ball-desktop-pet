'use strict';
const fs = require('node:fs');
const path = require('node:path');
const plist = require('plist');
const { createHash } = require('node:crypto');
const { WIDGET_EXTENSION_NAME } = require('./build-native-widgets');
const fail = code => Object.assign(new Error(code), { code });

// Local macOS unrestricted code and App Store distribution can omit a profile,
// but TestFlight always requires one (Apple TN3125). Keep that choice explicit.
function prepareWidgetDistributionSigning(config, fingerprint, { io = fs, run, parse = plist.parse, validateProfile, now = Date.now() } = {}) {
  if (!config.nativeWidgetsEnabled) return null;
  const mode = config.widgetProfileMode || 'testflight';
  if (!['testflight', 'app-store-unrestricted'].includes(mode)) throw fail('MAS_WIDGET_PROFILE_MODE_INVALID');
  const bundleId = `${config.bundleId}.widgets`, appGroup = `${config.teamId}.${config.bundleId}`;
  if (mode === 'app-store-unrestricted') {
    if (config.widgetProfile !== undefined) throw fail('MAS_WIDGET_PROFILE_MODE_CONFLICT');
    return { mode, bundleId, appGroup, profileValidated: false, testFlightProvisioningValidated: false };
  }
  const file = config.widgetProfile;
  if (typeof file !== 'string' || !path.isAbsolute(file) || /[\r\n\0]/.test(file)) throw fail('MAS_WIDGET_PROFILE_REQUIRED');
  let bytes;
  try {
    const stat = io.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size < 1 || stat.size > 4 * 1024 * 1024) throw Error();
    bytes = io.readFileSync(file);
    if (!Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > 4 * 1024 * 1024) throw Error();
  } catch { throw fail('MAS_WIDGET_PROFILE_UNAVAILABLE'); }
  let profile;
  try { profile = parse(run('security', ['cms', '-D'], { input: bytes })); }
  catch { throw fail('MAS_WIDGET_PROFILE_INVALID'); }
  if (typeof validateProfile !== 'function') throw fail('MAS_WIDGET_PROFILE_VALIDATOR_REQUIRED');
  try { validateProfile(profile, { ...config, bundleId, appGroup }, fingerprint, now); }
  catch (error) { throw fail(String(error?.code || '').startsWith('MAS_') ? 'MAS_WIDGET_' + error.code.slice(4) : 'MAS_WIDGET_PROFILE_INVALID'); }
  return { mode, bundleId, appGroup, teamId: config.teamId, profileValidated: true,
    profileBytes: bytes, profileSHA256: createHash('sha256').update(bytes).digest('hex') };
}

async function prepareNativeWidgets(root, pkg, config, build) {
  if (pkg.qiuqiuNativeWidgets !== true) return null;
  return (build || require('./build-native-widgets').buildNativeWidgets)(root, {
    bundleId: config.bundleId, teamId: config.teamId, version: config.version || config.marketingVersion,
    buildVersion: config.buildVersion, targetArch: config.arch
  });
}

function stageWidgetModule(staging, artifacts, io = fs) {
  if (!artifacts) return;
  const destination = path.join(staging, 'desktop-pet/native/widget-center.node');
  io.mkdirSync(path.dirname(destination), { recursive: true });
  io.copyFileSync(artifacts.widgetCenterPath, destination);
}

// App Store error 90632: an appex executable must match its bundle directory basename.
function widgetExecutable(extensionPath, io = fs, requireBundleMatch = true) {
  let info, executable;
  try {
    info = plist.parse(io.readFileSync(path.join(extensionPath, 'Contents/Info.plist'), 'utf8'));
    const name = info.CFBundleExecutable;
    if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[\/\\\0\r\n]/.test(name)) throw Error();
    if (requireBundleMatch && name !== path.basename(extensionPath, '.appex')) throw Error();
    executable = path.join(extensionPath, 'Contents/MacOS', name);
    const stat = io.lstatSync(executable);
    if (!stat.isFile() || stat.isSymbolicLink()) throw Error();
  } catch { throw fail('MAS_WIDGET_EXECUTABLE_INVALID'); }
  return { info, executable };
}

function embedNativeWidgets(appPath, artifacts, signingDirectory, io = fs, provisioning = null) {
  if (!artifacts) return null;
  const sourceExecutable = widgetExecutable(artifacts.extensionPath, io, false);
  const extensionPath = path.join(appPath, 'Contents/PlugIns', WIDGET_EXTENSION_NAME + '.appex');
  const helperPath = path.join(appPath, 'Contents/Helpers/QiuqiuWidgetBridge');
  const configPath = path.join(appPath, 'Contents/Resources/QiuqiuWidgetBridge.json');
  io.mkdirSync(path.dirname(extensionPath), { recursive: true });
  io.mkdirSync(path.dirname(helperPath), { recursive: true });
  io.mkdirSync(path.dirname(configPath), { recursive: true });
  io.cpSync(artifacts.extensionPath, extensionPath, { recursive: true, dereference: false });
  const copiedExecutable = path.join(extensionPath, 'Contents/MacOS', sourceExecutable.info.CFBundleExecutable);
  const destinationExecutable = path.join(extensionPath, 'Contents/MacOS', WIDGET_EXTENSION_NAME);
  if (copiedExecutable !== destinationExecutable) {
    if (io.existsSync(destinationExecutable)) throw fail('MAS_WIDGET_EXECUTABLE_INVALID');
    io.renameSync(copiedExecutable, destinationExecutable);
  }
  io.chmodSync(destinationExecutable, 0o755);
  io.writeFileSync(path.join(extensionPath, 'Contents/Info.plist'), plist.build({
    ...sourceExecutable.info, CFBundleExecutable: WIDGET_EXTENSION_NAME
  }));
  widgetExecutable(extensionPath, io);
  io.copyFileSync(artifacts.helperPath, helperPath);
  io.copyFileSync(artifacts.helperConfigPath, configPath);
  io.chmodSync(helperPath, 0o755);
  const infoFile = path.join(appPath, 'Contents/Info.plist');
  const info = plist.parse(io.readFileSync(infoFile, 'utf8'));
  const types = Array.isArray(info.CFBundleURLTypes) ? info.CFBundleURLTypes : [];
  info.CFBundleURLTypes = [...types.filter(type => !type.CFBundleURLSchemes?.includes(artifacts.urlScheme)), {
    CFBundleURLName: '球球系统小组件', CFBundleURLSchemes: [artifacts.urlScheme]
  }];
  io.writeFileSync(infoFile, plist.build(info));
  const entitlements = { 'com.apple.security.app-sandbox': true,
    'com.apple.security.application-groups': [artifacts.appGroup] };
  if (provisioning) {
    if (provisioning.bundleId !== artifacts.widgetBundleId || provisioning.appGroup !== artifacts.appGroup) throw fail('MAS_WIDGET_PROFILE_IDENTITY_MISMATCH');
    const profilePath = path.join(extensionPath, 'Contents/embedded.provisionprofile');
    if (provisioning.mode === 'testflight') {
      if (provisioning.profileValidated !== true || !Buffer.isBuffer(provisioning.profileBytes)) throw fail('MAS_WIDGET_PROFILE_UNVERIFIED');
      entitlements['com.apple.application-identifier'] = `${provisioning.teamId}.${artifacts.widgetBundleId}`;
      entitlements['com.apple.developer.team-identifier'] = provisioning.teamId;
      io.writeFileSync(profilePath, provisioning.profileBytes);
    } else if (provisioning.mode !== 'app-store-unrestricted' || io.existsSync(profilePath)) {
      throw fail('MAS_WIDGET_PROFILE_MODE_CONFLICT');
    }
  }
  const entitlementsFile = path.join(signingDirectory, 'widget.entitlements.plist');
  io.writeFileSync(entitlementsFile, plist.build(entitlements));
  return { extensionPath, helperPath, configPath, entitlementsFile, entitlements,
    widgetBundleId: artifacts.widgetBundleId, appGroup: artifacts.appGroup, urlScheme: artifacts.urlScheme,
    ...(provisioning ? { provisioning } : {}) };
}

function entitlementFileFor(file, appPath, mainFile, childFile, embedded) {
  if (file === appPath) return mainFile;
  if (embedded && (file === embedded.extensionPath || file.startsWith(embedded.extensionPath + path.sep))) {
    return embedded.entitlementsFile;
  }
  return childFile;
}

function verifyNativeWidgets(embedded, run, childEntitlements, parse = plist.parse, io = fs) {
  if (!embedded) return null;
  widgetExecutable(embedded.extensionPath, io);
  for (const [target, expected] of [[embedded.extensionPath, embedded.entitlements], [embedded.helperPath, childEntitlements]]) {
    run('codesign', ['--verify', '--strict', target]);
    const actual = parse(run('codesign', ['--display', '--entitlements', ':-', target]));
    if (!actual || Object.keys(actual).length !== Object.keys(expected).length ||
      Object.entries(expected).some(([key, value]) => JSON.stringify(actual[key]) !== JSON.stringify(value))) {
      throw Object.assign(new Error('Native widget signature entitlements do not match'), { code: 'MAS_WIDGET_ENTITLEMENTS_UNVERIFIED' });
    }
  }
  const provisioning = embedded.provisioning;
  if (provisioning) {
    const profilePath = path.join(embedded.extensionPath, 'Contents/embedded.provisionprofile');
    if (provisioning.mode === 'testflight') {
      let data;
      try {
        const stat = io.lstatSync(profilePath);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size < 1 || stat.size > 4 * 1024 * 1024) throw Error();
        data = io.readFileSync(profilePath);
      } catch { throw fail('MAS_WIDGET_EMBEDDED_PROFILE_UNVERIFIED'); }
      if (!Buffer.isBuffer(data) || createHash('sha256').update(data).digest('hex') !== provisioning.profileSHA256) throw fail('MAS_WIDGET_EMBEDDED_PROFILE_UNVERIFIED');
    } else if (provisioning.mode !== 'app-store-unrestricted' || io.existsSync(profilePath) ||
      Object.keys(embedded.entitlements).some(key => !['com.apple.security.app-sandbox', 'com.apple.security.application-groups'].includes(key))) {
      throw fail('MAS_WIDGET_UNRESTRICTED_ENTITLEMENTS_UNVERIFIED');
    }
  }
  return { embedded: true, widgetBundleId: embedded.widgetBundleId, appGroup: embedded.appGroup,
    extensionEntitlementsValidated: true, helperEntitlementsValidated: true, runtimeValidated: false,
    ...(provisioning ? { provisioningMode: provisioning.mode,
      extensionProfileEmbeddedAndMatched: provisioning.mode === 'testflight',
      testFlightProvisioningValidated: provisioning.mode === 'testflight' } : {}) };
}

module.exports = { widgetExecutable, prepareWidgetDistributionSigning, prepareNativeWidgets, stageWidgetModule, embedNativeWidgets, entitlementFileFor, verifyNativeWidgets };
