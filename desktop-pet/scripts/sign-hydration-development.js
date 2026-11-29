'use strict';

// Local Developer ID signing for the isolated hydration App. This never registers,
// installs, notarizes, launches or changes an existing application identity.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');

const TEAM_ID = 'SUUX53KQQV';
const BUNDLE_ID = 'local.xiaokun.qiuqiu.hydration-development';
const IDENTITY = `Developer ID Application: ma xiaokun (${TEAM_ID})`;
const APP_GROUP = `${TEAM_ID}.${BUNDLE_ID}`;
const URL_SCHEME = 'qiuqiu-hydration-development-widget';
const fail = code => Object.assign(new Error(code), { code });

function defaultRun(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 30000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw fail('HYDRATION_SIGNING_TOOL_FAILED');
  return (result.stdout || '') + (result.stderr || '');
}

function tool(run, command, args, code) {
  try {
    const value = run(command, args);
    if (value && typeof value.then === 'function') throw fail(code);
    if (value && typeof value === 'object') {
      if (value.status !== undefined && value.status !== 0 || value.error) throw fail(code);
      return String(value.stdout || '') + String(value.stderr || '');
    }
    return String(value ?? '');
  } catch (_) { throw fail(code); }
}

function readPlist(file, plist) {
  try { return plist.parse(fs.readFileSync(file, 'utf8')); }
  catch (_) { throw fail('HYDRATION_SIGNING_BUNDLE_INVALID'); }
}

function configuration(appPath, { identity, appGroup, teamId, bundleId, plist }) {
  if (teamId !== TEAM_ID || bundleId !== BUNDLE_ID || typeof identity !== 'string' ||
      !identity.startsWith('Developer ID Application: ') || !identity.endsWith(` (${teamId})`) ||
      /[\r\n\0]/.test(identity)) throw fail('HYDRATION_DEVELOPER_ID_REQUIRED');
  if (typeof appGroup !== 'string' || !appGroup.startsWith(`${teamId}.`) ||
      !/^[A-Z0-9]{10}\.[A-Za-z0-9][A-Za-z0-9.-]{1,200}$/.test(appGroup)) throw fail('HYDRATION_APP_GROUP_INVALID');
  if (typeof appPath !== 'string' || !path.isAbsolute(appPath) || !appPath.endsWith('.app') || /[\r\n\0]/.test(appPath)) {
    throw fail('HYDRATION_STAGED_APP_REQUIRED');
  }
  let app;
  try {
    if (!fs.lstatSync(appPath).isDirectory()) throw fail('invalid');
    app = fs.realpathSync(appPath);
  } catch (_) { throw fail('HYDRATION_STAGED_APP_REQUIRED'); }
  if (['/Applications', path.join(os.homedir(), 'Applications')].some(base => app === base || app.startsWith(base + path.sep)) ||
      fs.existsSync(path.join(app, 'Contents/embedded.provisionprofile')) || fs.existsSync(path.join(app, 'Contents/_MASReceipt'))) {
    throw fail('HYDRATION_STAGED_APP_REQUIRED');
  }
  const extension = path.join(app, 'Contents/PlugIns/QiuqiuCalendarWidgets.appex');
  const helper = path.join(app, 'Contents/Helpers/QiuqiuWidgetBridge');
  const widgetCenter = path.join(app, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/widget-center.node');
  const parentInfo = readPlist(path.join(app, 'Contents/Info.plist'), plist);
  const extensionInfo = readPlist(path.join(extension, 'Contents/Info.plist'), plist);
  const executable = parentInfo?.CFBundleExecutable;
  if (parentInfo?.CFBundleIdentifier !== bundleId || typeof executable !== 'string' || !executable || path.basename(executable) !== executable ||
      extensionInfo?.CFBundleIdentifier !== `${bundleId}.widgets` ||
      extensionInfo?.QiuqiuWidgetAppGroup !== appGroup || extensionInfo?.QiuqiuWidgetURLScheme !== URL_SCHEME ||
      !Array.isArray(parentInfo.CFBundleURLTypes) ||
      !parentInfo.CFBundleURLTypes.some(item => Array.isArray(item?.CFBundleURLSchemes) && item.CFBundleURLSchemes.includes(URL_SCHEME))) {
    throw fail('HYDRATION_SIGNING_IDENTITY_BINDING_INVALID');
  }
  let bridge;
  try { bridge = JSON.parse(fs.readFileSync(path.join(app, 'Contents/Resources/QiuqiuWidgetBridge.json'), 'utf8')); }
  catch (_) { throw fail('HYDRATION_SIGNING_BRIDGE_CONFIG_INVALID'); }
  if (bridge?.appGroup !== appGroup || bridge?.containingBundleId !== bundleId ||
      bridge?.widgetBundleId !== `${bundleId}.widgets` || bridge?.urlScheme !== URL_SCHEME) {
    throw fail('HYDRATION_SIGNING_BRIDGE_CONFIG_INVALID');
  }
  return { app, extension, helper, widgetCenter, mainExecutable: path.join(app, 'Contents/MacOS', executable) };
}

function discoverCode(config, run) {
  const machos = [], bundles = [];
  const magic = new Set([0xfeedface, 0xcefaedfe, 0xfeedfacf, 0xcffaedfe, 0xcafebabe, 0xbebafeca, 0xcafebabf, 0xbfbafeca]);
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const file = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        let target;
        try { target = fs.realpathSync(file); } catch (_) { throw fail('HYDRATION_EXTERNAL_CODE_SYMLINK'); }
        if (target !== config.app && !target.startsWith(config.app + path.sep)) throw fail('HYDRATION_EXTERNAL_CODE_SYMLINK');
      } else if (entry.isDirectory()) {
        walk(file);
        if (/\.(?:app|framework|xpc|appex|bundle)$/.test(entry.name) && machos.some(item => item.path.startsWith(file + path.sep))) {
          bundles.push({ path: file, kind: 'bundle' });
        }
      } else if (entry.isFile() && fs.statSync(file).size >= 4) {
        const header = Buffer.alloc(4), descriptor = fs.openSync(file, 'r');
        try { fs.readSync(descriptor, header, 0, 4, 0); } finally { fs.closeSync(descriptor); }
        if (!magic.has(header.readUInt32BE())) continue;
        const type = tool(run, '/usr/bin/file', ['--brief', '--', file], 'HYDRATION_CODE_DISCOVERY_FAILED');
        if (/Mach-O/.test(type)) machos.push({ path: file, kind: 'macho' });
      }
    }
  }
  walk(config.app);
  for (const required of [config.mainExecutable, config.helper, config.widgetCenter]) {
    if (!machos.some(item => item.path === required)) throw fail('HYDRATION_REQUIRED_CODE_MISSING');
  }
  if (!bundles.some(item => item.path === config.extension)) throw fail('HYDRATION_REQUIRED_CODE_MISSING');
  return [...machos, ...bundles].sort((a, b) => b.path.split(path.sep).length - a.path.split(path.sep).length || a.path.localeCompare(b.path, 'en'))
    .concat({ path: config.app, kind: 'bundle' });
}

function entitlementKind(file, config) {
  if (file === config.app || file === config.mainExecutable) return 'parent';
  if (file === config.extension || file.startsWith(config.extension + path.sep)) return 'extension';
  if (file === config.helper) return 'bridge';
  if (file.startsWith(path.join(config.app, 'Contents/Frameworks') + path.sep) && /\.app(?:\/|$)/.test(path.relative(config.app, file))) return 'electron';
  return 'empty';
}

function verifyTeam(file, identity, teamId, run) {
  tool(run, '/usr/bin/codesign', ['--verify', '--strict', file], 'HYDRATION_SIGNATURE_INVALID');
  const details = tool(run, '/usr/bin/codesign', ['--display', '--verbose=4', file], 'HYDRATION_SIGNATURE_INVALID');
  if (details.match(/^Authority=(.+)$/m)?.[1] !== identity || details.match(/^TeamIdentifier=(.+)$/m)?.[1] !== teamId ||
      !/flags=0x[0-9a-f]+\([^\n)]*runtime[^\n)]*\)/i.test(details)) throw fail('HYDRATION_SIGNATURE_TEAM_MISMATCH');
}

function verifyEntitlements(file, expected, run, plist) {
  const output = tool(run, '/usr/bin/codesign', ['--display', '--entitlements', ':-', file], 'HYDRATION_ENTITLEMENTS_UNVERIFIED');
  const start = output.indexOf('<?xml'), end = output.lastIndexOf('</plist>');
  let actual;
  try { actual = plist.parse(output.slice(start, end + '</plist>'.length)); }
  catch (_) { throw fail('HYDRATION_ENTITLEMENTS_UNVERIFIED'); }
  if (start < 0 || end < start || !isDeepStrictEqual(actual, expected)) throw fail('HYDRATION_ENTITLEMENTS_UNVERIFIED');
}

function signHydrationDevelopment(appPath, {
  identity = IDENTITY, appGroup = APP_GROUP, teamId = TEAM_ID, bundleId = BUNDLE_ID,
  run = defaultRun, plist = require('plist'), afterNestedSign
} = {}) {
  const config = configuration(appPath, { identity, appGroup, teamId, bundleId, plist });
  const items = discoverCode(config, run);
  const available = tool(run, '/usr/bin/security', ['find-identity', '-v', '-p', 'codesigning'], 'HYDRATION_SIGNING_IDENTITY_UNAVAILABLE');
  const matches = available.split('\n').flatMap(line => {
    const match = /^\s*\d+\)\s+([a-fA-F0-9]{40})\s+"([^"]+)"\s*$/.exec(line);
    return match && match[2] === identity ? [match[1].toUpperCase()] : [];
  });
  if (matches.length !== 1) throw fail('HYDRATION_SIGNING_IDENTITY_UNAVAILABLE');
  const rights = {
    parent: { 'com.apple.security.cs.allow-jit': true, 'com.apple.security.personal-information.location': true,
      'com.apple.security.application-groups': [appGroup] },
    electron: { 'com.apple.security.cs.allow-jit': true },
    bridge: { 'com.apple.security.application-groups': [appGroup] },
    extension: { 'com.apple.security.app-sandbox': true, 'com.apple.security.application-groups': [appGroup] },
    empty: {}
  };
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-signing-'));
  const files = Object.fromEntries(Object.keys(rights).map(key => [key, path.join(scratch, key + '.plist')]));
  try {
    for (const [key, value] of Object.entries(rights)) fs.writeFileSync(files[key], plist.build(value), { mode: 0o600 });
    for (const item of items) {
      if (item.path === config.app && afterNestedSign) {
        let result;
        try { result = afterNestedSign(config.app); } catch (_) { throw fail('HYDRATION_SIGNING_FINALIZER_FAILED'); }
        if (result && typeof result.then === 'function') throw fail('HYDRATION_SIGNING_FINALIZER_FAILED');
      }
      const kind = entitlementKind(item.path, config);
      tool(run, '/usr/bin/codesign', ['--force', '--sign', matches[0], '--options', 'runtime', '--timestamp=none',
        '--entitlements', files[kind], item.path], 'HYDRATION_CODESIGN_FAILED');
      verifyTeam(item.path, identity, teamId, run);
      if (kind !== 'empty') verifyEntitlements(item.path, rights[kind], run, plist);
    }
    tool(run, '/usr/bin/codesign', ['--verify', '--deep', '--strict', config.app], 'HYDRATION_DEEP_SIGNATURE_INVALID');
    return { appPath: config.app, signed: true, teamId, appGroup, signedCodeItems: items.length,
      parentEntitlementsValidated: true, extensionEntitlementsValidated: true, bridgeEntitlementsValidated: true,
      nativeModulesValidated: true, deepSignatureValidated: true,
      nativeModules: items.filter(item => item.kind === 'macho' && item.path.endsWith('.node')).map(item => item.path),
      notarized: false, installed: false, uploaded: false };
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
}

module.exports = { signHydrationDevelopment, TEAM_ID, BUNDLE_ID, IDENTITY, APP_GROUP, URL_SCHEME };
