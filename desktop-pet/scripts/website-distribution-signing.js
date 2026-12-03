#!/usr/bin/env node
'use strict';

// Outside-App-Store signing is deliberately separate from MAS and ad-hoc builds.
// Apple: developer.apple.com/documentation/security/notarizing-macos-software-before-distribution
// Electron: github.com/electron/notarize#prerequisites (Electron >=12: allow-jit only).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const plist = require('plist');

const ENTITLEMENTS = path.resolve(__dirname, '../entitlements/website-distribution.plist');
const WIDGET_ENTITLEMENTS = path.resolve(__dirname, '../entitlements/website-widgets.plist');
const BRIDGE_ENTITLEMENTS = path.resolve(__dirname, '../entitlements/website-widget-bridge.plist');
const BUNDLE_ID = 'local.xiaokun.emotionball.pet';
const BRIDGE_PATH = 'Contents/Helpers/QiuqiuWidgetBridge';
const fail = code => Object.assign(new Error(code), { code });
function defaultRun(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 30000, maxBuffer: 16 * 1024 * 1024, ...options });
  if (result.error || result.status !== 0) throw Object.assign(fail('WEBSITE_TOOL_FAILED'), { toolOutput: (result.stdout || '') + (result.stderr || '') });
  return (result.stdout || '') + (result.stderr || '');
}
function redactDiagnostic(output) {
  return String(output || '')
    .replace(/-----BEGIN[^\n]*PRIVATE KEY-----[\s\S]*?(?:-----END[^\n]*PRIVATE KEY-----|$)/g, '[redacted private key]')
    .replace(/(?:authorization|password|secret|token|api[-_ ]?key|keychain[-_ ]?profile)\s*[:=]\s*[^\r\n]*/gi, '[redacted credential]')
    .replace(/(?:\/[^\s"']+)?AuthKey_[A-Z0-9]+\.p8/gi, '[redacted key path]').slice(0, 16000);
}
function tool(run, command, args, code, options) {
  const { preserveDiagnostic = false, ...runOptions } = options || {};
  try {
    const output = run(command, args, runOptions);
    if (output && typeof output === 'object') {
      if (typeof output.then === 'function') throw fail(code);
      if (output.status !== undefined && output.status !== 0) throw Object.assign(fail(code), { toolOutput: String(output.stdout || '') + String(output.stderr || '') });
      return String(output.stdout || '') + String(output.stderr || '');
    }
    return String(output ?? '');
  } catch (error) {
    const safe = fail(code);
    // Only opt-in validation commands can retain their diagnostic. Authentication
    // commands never opt in, so their stdout/stderr and arguments are discarded.
    if (preserveDiagnostic) {
      const diagnostic = redactDiagnostic(error?.toolOutput || String(error?.stdout || '') + String(error?.stderr || ''));
      if (diagnostic) safe.diagnostic = diagnostic;
    }
    throw safe;
  }
}
function requireIdentity(identity, teamId) {
  if (typeof teamId !== 'string' || !/^[A-Z0-9]{10}$/.test(teamId) ||
      typeof identity !== 'string' || !identity.startsWith('Developer ID Application: ') ||
      !identity.endsWith(` (${teamId})`) || /[\r\n\0]/.test(identity)) throw fail('WEBSITE_DEVELOPER_ID_REQUIRED');
}
function entitlementPolicies(teamId) {
  const group = { 'com.apple.security.application-groups': [`${teamId}.${BUNDLE_ID}`] };
  return {
    main: { 'com.apple.security.cs.allow-jit': true, 'com.apple.security.personal-information.location': true,
      'com.apple.security.personal-information.calendars': true, ...group },
    widget: { 'com.apple.security.app-sandbox': true, ...group },
    // The website parent is not sandboxed. Its short-lived bridge writes only to
    // the shared group; the MAS app-sandbox/inherit template does not apply.
    bridge: group,
    helper: { 'com.apple.security.cs.allow-jit': true },
    library: {}
  };
}
function sameEntitlements(actual, expected) {
  return actual && typeof actual === 'object' && !Array.isArray(actual) &&
    Object.keys(actual).length === Object.keys(expected).length &&
    Object.entries(expected).every(([key, value]) => JSON.stringify(actual[key]) === JSON.stringify(value));
}
function readEntitlements(entitlements, run, expected) {
  if (!fs.existsSync(entitlements) || !fs.lstatSync(entitlements).isFile()) throw fail('WEBSITE_ENTITLEMENTS_INVALID');
  let data;
  try { data = JSON.parse(tool(run, '/usr/bin/plutil', ['-convert', 'json', '-o', '-', entitlements], 'WEBSITE_ENTITLEMENTS_INVALID')); }
  catch (_) { throw fail('WEBSITE_ENTITLEMENTS_INVALID'); }
  if (!sameEntitlements(data, expected)) throw fail('WEBSITE_ENTITLEMENTS_INVALID');
  return data;
}
function preflightWebsiteDistribution({ identity, teamId, entitlements = ENTITLEMENTS, run = defaultRun } = {}) {
  requireIdentity(identity, teamId);
  const output = tool(run, '/usr/bin/security', ['find-identity', '-v', '-p', 'codesigning'], 'WEBSITE_SIGNING_IDENTITY_UNAVAILABLE');
  const found = output.split('\n').flatMap(line => {
    const match = line.match(/^\s*\d+\)\s+([a-fA-F0-9]{40})\s+"([^"]+)"\s*$/);
    return match && match[2] === identity ? [match[1].toUpperCase()] : [];
  });
  if (found.length !== 1) throw fail('WEBSITE_SIGNING_IDENTITY_UNAVAILABLE');
  for (const name of ['notarytool', 'stapler']) {
    const resolved = tool(run, '/usr/bin/xcrun', ['--find', name], 'WEBSITE_DISTRIBUTION_TOOLS_UNAVAILABLE').trim();
    if (!path.isAbsolute(resolved) || /[\r\n\0]/.test(resolved)) throw fail('WEBSITE_DISTRIBUTION_TOOLS_UNAVAILABLE');
  }
  const policies = entitlementPolicies(teamId);
  readEntitlements(entitlements, run, policies.main);
  readEntitlements(WIDGET_ENTITLEMENTS, run, policies.widget);
  readEntitlements(BRIDGE_ENTITLEMENTS, run, policies.bridge);
  return { identityValidated: true, fingerprint: found[0], teamId, entitlementsValidated: true, signed: false, notarized: false };
}

function exists(file) {
  try { fs.lstatSync(file); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}
function absolute(file, code) {
  if (typeof file !== 'string' || !path.isAbsolute(file) || /[\r\n\0]/.test(file)) throw fail(code);
  return path.resolve(file);
}
function validateApp(file) {
  const app = absolute(file, 'WEBSITE_APP_INVALID');
  if (!app.endsWith('.app') || !exists(app) || !fs.lstatSync(app).isDirectory() ||
      !fs.existsSync(path.join(app, 'Contents/Info.plist')) || !fs.existsSync(path.join(app, 'Contents/MacOS'))) throw fail('WEBSITE_APP_INVALID');
  if (fs.existsSync(path.join(app, 'Contents/_MASReceipt')) || fs.existsSync(path.join(app, 'Contents/embedded.provisionprofile'))) throw fail('WEBSITE_DARWIN_APP_REQUIRED');
  return fs.realpathSync(app);
}
function stagedDestination(source, destination, extension) {
  const output = absolute(destination, 'WEBSITE_STAGED_COPY_REQUIRED');
  if (!output.endsWith(extension) || exists(output)) throw fail('WEBSITE_STAGED_COPY_REQUIRED');
  let ancestor = path.dirname(output), suffix = [path.basename(output)];
  while (!exists(ancestor)) { suffix.unshift(path.basename(ancestor)); ancestor = path.dirname(ancestor); }
  const realDestination = path.join(fs.realpathSync(ancestor), ...suffix);
  if (realDestination === source || realDestination.startsWith(source + path.sep)) throw fail('WEBSITE_STAGED_COPY_REQUIRED');
  if (realDestination === '/Applications' || realDestination.startsWith('/Applications/')) throw fail('WEBSITE_STAGED_COPY_REQUIRED');
  return output;
}
function stripStagedSigningArtifacts(app) {
  const realApp = fs.realpathSync(app);
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        let real; try { real = fs.realpathSync(file); } catch (_) { throw fail('WEBSITE_EXTERNAL_SYMLINK'); }
        if (real !== realApp && !real.startsWith(realApp + path.sep)) throw fail('WEBSITE_EXTERNAL_SYMLINK');
      }
      if (['embedded.provisionprofile', 'embedded.mobileprovision'].includes(entry.name)) fs.rmSync(file);
      else if (entry.isDirectory() && entry.name === '_CodeSignature') fs.rmSync(file, { recursive: true });
      else if (entry.isDirectory()) walk(file);
    }
  }
  walk(app);
}
function discoverSignableCode(appPath, { run = defaultRun } = {}) {
  const realApp = validateApp(appPath), app = path.resolve(appPath), machos = [], bundles = [];
  const magic = new Set([0xfeedface, 0xcefaedfe, 0xfeedfacf, 0xcffaedfe, 0xcafebabe, 0xbebafeca, 0xcafebabf, 0xbfbafeca]);
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const file = path.join(directory, entry.name);
      if (['embedded.provisionprofile', 'embedded.mobileprovision'].includes(entry.name)) throw fail('WEBSITE_DARWIN_APP_REQUIRED');
      if (entry.isSymbolicLink()) {
        let real; try { real = fs.realpathSync(file); } catch (_) { throw fail('WEBSITE_EXTERNAL_SYMLINK'); }
        if (real !== realApp && !real.startsWith(realApp + path.sep)) throw fail('WEBSITE_EXTERNAL_SYMLINK');
      } else if (entry.isDirectory()) {
        walk(file);
        if (entry.name.endsWith('.appex')) {
          let info;
          try { info = plist.parse(fs.readFileSync(path.join(file, 'Contents/Info.plist'), 'utf8')); }
          catch (_) { throw fail('WEBSITE_WIDGET_BUNDLE_INVALID'); }
          const executable = path.join(file, 'Contents/MacOS', path.basename(file, '.appex'));
          if (info.CFBundleExecutable !== path.basename(file, '.appex') ||
              info.CFBundleIdentifier !== `${BUNDLE_ID}.widgets` ||
              info.NSExtension?.NSExtensionPointIdentifier !== 'com.apple.widgetkit-extension' ||
              !machos.some(item => item.path === executable)) throw fail('WEBSITE_WIDGET_BUNDLE_INVALID');
        }
        if (/\.(app|framework|xpc|appex|bundle)$/.test(entry.name) && machos.some(item => item.path.startsWith(file + path.sep))) bundles.push({ path: file, kind: 'bundle', runtime: /\.(app|xpc|appex)$/.test(entry.name) });
      } else if (entry.isFile() && fs.statSync(file).size >= 4) {
        const header = Buffer.alloc(4), descriptor = fs.openSync(file, 'r');
        try { fs.readSync(descriptor, header, 0, 4, 0); } finally { fs.closeSync(descriptor); }
        if (!magic.has(header.readUInt32BE())) continue;
        const type = tool(run, '/usr/bin/file', ['--brief', '--', file], 'WEBSITE_CODE_DISCOVERY_FAILED');
        if (/Mach-O/.test(type)) machos.push({ path: file, kind: 'macho', runtime: /executable/.test(type) });
      }
    }
  }
  walk(app);
  if (!machos.some(item => item.path.startsWith(path.join(app, 'Contents/MacOS') + path.sep))) throw fail('WEBSITE_APP_EXECUTABLE_MISSING');
  return [...machos, ...bundles].sort((a, b) => b.path.split(path.sep).length - a.path.split(path.sep).length || a.path.localeCompare(b.path, 'en'))
    .concat({ path: app, kind: 'bundle', runtime: true });
}
function entitlementRole(item, app) {
  if (item.path === app || path.dirname(item.path) === path.join(app, 'Contents/MacOS')) return 'main';
  if (item.path === path.join(app, BRIDGE_PATH)) return 'bridge';
  if (/\.appex$/.test(item.path) || /\.appex\/Contents\/MacOS\/[^/]+$/.test(item.path)) return 'widget';
  if (/\.(app|xpc)$/.test(item.path) || item.kind === 'macho' && item.runtime) return 'helper';
  return 'library';
}
function readSignedEntitlements(file, run) {
  const output = tool(run, '/usr/bin/codesign', ['--display', '--entitlements', ':-', file], 'WEBSITE_ENTITLEMENTS_UNVERIFIED');
  const xml = output.match(/<plist\b[\s\S]*?<\/plist>/)?.[0];
  if (!xml) {
    if (/[<>]/.test(output)) throw fail('WEBSITE_ENTITLEMENTS_UNVERIFIED');
    return {};
  }
  try { return plist.parse(xml); } catch (_) { throw fail('WEBSITE_ENTITLEMENTS_UNVERIFIED'); }
}
function checkSignature(file, { identity, teamId, run, runtime = true, deep = false, expectedEntitlements }) {
  tool(run, '/usr/bin/codesign', ['--verify', ...(deep ? ['--deep'] : []), '--strict', '--verbose=2', file], 'WEBSITE_SIGNATURE_INVALID', { preserveDiagnostic: true });
  const details = tool(run, '/usr/bin/codesign', ['--display', '--verbose=4', file], 'WEBSITE_SIGNATURE_INVALID');
  const authority = details.match(/^Authority=(.+)$/m)?.[1];
  if ((identity ? authority !== identity : !authority?.startsWith('Developer ID Application: ')) ||
      details.match(/^TeamIdentifier=(.+)$/m)?.[1] !== teamId ||
      !/^Timestamp=(?!none\s*$).+/m.test(details) ||
      runtime && !/flags=0x[0-9a-f]+\([^\n)]*runtime[^\n)]*\)/i.test(details)) throw Object.assign(fail('WEBSITE_SIGNATURE_POLICY_MISMATCH'), { diagnostic: redactDiagnostic(details) });
  if (expectedEntitlements && !sameEntitlements(readSignedEntitlements(file, run), expectedEntitlements)) throw fail('WEBSITE_ENTITLEMENTS_UNVERIFIED');
}
function signWebsiteDistributionApp({ sourceApp, destinationApp, identity, teamId,
  entitlements = ENTITLEMENTS, afterNestedSign, run = defaultRun } = {}) {
  const source = validateApp(sourceApp);
  const app = stagedDestination(source, destinationApp, '.app');
  const preflight = preflightWebsiteDistribution({ identity, teamId, entitlements, run });
  fs.mkdirSync(path.dirname(app), { recursive: true });
  tool(run, '/usr/bin/ditto', [source, app], 'WEBSITE_STAGED_COPY_FAILED');
  stripStagedSigningArtifacts(app);
  const items = discoverSignableCode(app, { run });
  const policies = entitlementPolicies(teamId);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-website-entitlements-'));
  const helperEntitlements = path.join(scratch, 'helper.plist');
  fs.writeFileSync(helperEntitlements, '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/></dict></plist>\n', { mode: 0o600 });
  try {
    for (const item of items) {
      if (item.path === app && afterNestedSign) {
        try {
          const result = afterNestedSign(app);
          if (result && typeof result.then === 'function') throw fail('WEBSITE_FINALIZER_MUST_BE_SYNCHRONOUS');
        } catch (_) { throw fail('WEBSITE_NESTED_FINALIZE_FAILED'); }
      }
      const role = entitlementRole(item, app);
      const entitlementFile = { main: entitlements, widget: WIDGET_ENTITLEMENTS, bridge: BRIDGE_ENTITLEMENTS,
        helper: helperEntitlements, library: null }[role];
      tool(run, '/usr/bin/codesign', ['--force', '--sign', preflight.fingerprint, '--options', 'runtime', '--timestamp',
        ...(entitlementFile ? ['--entitlements', entitlementFile] : []), item.path], 'WEBSITE_CODESIGN_FAILED');
      checkSignature(item.path, { identity, teamId, run, runtime: item.runtime, deep: item.path === app, expectedEntitlements: policies[role] });
    }
    return { appPath: app, signed: true, signedCodeItems: items.length, identityValidated: true,
      signatureValidated: true, notarized: false, stapled: false, gatekeeperAssessed: false };
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
}

function requireTeam(teamId) {
  if (typeof teamId !== 'string' || !/^[A-Z0-9]{10}$/.test(teamId)) throw fail('WEBSITE_TEAM_REQUIRED');
}
function validateArtifact(artifactPath, { app = true } = {}) {
  const file = absolute(artifactPath, 'WEBSITE_ARTIFACT_UNSUPPORTED');
  if (app && file.endsWith('.app')) { validateApp(file); return { file, type: 'app' }; }
  if (!file.endsWith('.dmg') || !exists(file) || !fs.lstatSync(file).isFile()) throw fail('WEBSITE_ARTIFACT_UNSUPPORTED');
  return { file, type: 'dmg' };
}
function signWebsiteDiskImage({ sourceDmg, destinationDmg, identity, teamId, run = defaultRun } = {}) {
  const { file: source } = validateArtifact(sourceDmg, { app: false });
  const destination = stagedDestination(fs.realpathSync(source), destinationDmg, '.dmg');
  const preflight = preflightWebsiteDistribution({ identity, teamId, run });
  tool(run, '/usr/bin/hdiutil', ['verify', source], 'WEBSITE_DISK_IMAGE_INVALID');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
  tool(run, '/usr/bin/codesign', ['--force', '--sign', preflight.fingerprint, '--timestamp', destination], 'WEBSITE_CODESIGN_FAILED');
  checkSignature(destination, { identity, teamId, run, runtime: false });
  return { dmgPath: destination, signed: true, signatureValidated: true, notarized: false, stapled: false, gatekeeperAssessed: false };
}
function notaryAuthentication(auth) {
  if (!auth || typeof auth !== 'object' || Array.isArray(auth)) throw fail('WEBSITE_NOTARY_AUTH_REQUIRED');
  const clean = value => typeof value === 'string' && value.length > 0 && !/[\r\n\0]/.test(value);
  if (clean(auth.keychainProfile) && Object.keys(auth).every(key => key === 'keychainProfile')) return ['--keychain-profile', auth.keychainProfile];
  if (!Object.keys(auth).every(key => ['apiKeyPath', 'keyId', 'issuer'].includes(key)) ||
      !clean(auth.apiKeyPath) || !path.isAbsolute(auth.apiKeyPath) || !/^[A-Z0-9]{10}$/.test(auth.keyId || '') ||
      auth.issuer !== undefined && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(auth.issuer)) throw fail('WEBSITE_NOTARY_AUTH_REQUIRED');
  try {
    if (!fs.lstatSync(auth.apiKeyPath).isFile()) throw fail('WEBSITE_NOTARY_AUTH_REQUIRED');
    fs.accessSync(auth.apiKeyPath, fs.constants.R_OK);
  } catch (_) { throw fail('WEBSITE_NOTARY_AUTH_REQUIRED'); }
  // The key is read only by Apple's tool; this module never reads or logs it.
  // An issuer is omitted for individual API keys (requires Xcode 26+).
  return ['--key', auth.apiKeyPath, '--key-id', auth.keyId, ...(auth.issuer ? ['--issuer', auth.issuer] : [])];
}
function parseNotaryJSON(output) {
  try {
    const value = JSON.parse(output);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw fail('WEBSITE_NOTARIZATION_RESPONSE_INVALID');
    return value;
  } catch (_) { throw fail('WEBSITE_NOTARIZATION_RESPONSE_INVALID'); }
}
function notarizeWebsiteArtifact({ artifactPath, auth, teamId, run = defaultRun } = {}) {
  const credentials = notaryAuthentication(auth);
  requireTeam(teamId);
  // This product ships a DMG. Submit only the signed outermost container.
  const { file } = validateArtifact(artifactPath, { app: false });
  checkSignature(file, { teamId, run, runtime: false });
  tool(run, '/usr/bin/hdiutil', ['verify', file], 'WEBSITE_DISK_IMAGE_INVALID');
  const response = parseNotaryJSON(tool(run, '/usr/bin/xcrun', ['notarytool', 'submit', file,
    ...credentials, '--wait', '--output-format', 'json'], 'WEBSITE_NOTARIZATION_SUBMIT_FAILED', { timeout: 45 * 60 * 1000 }));
  const id = response.id;
  if (typeof id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) throw fail('WEBSITE_NOTARIZATION_RESPONSE_INVALID');
  // Apple recommends reading the log even after Accepted; return only safe counts.
  const log = parseNotaryJSON(tool(run, '/usr/bin/xcrun', ['notarytool', 'log', id,
    ...credentials], 'WEBSITE_NOTARIZATION_LOG_FAILED', { timeout: 60000 }));
  if (response.status !== 'Accepted' || log.status !== 'Accepted' || log.jobId?.toLowerCase() !== id.toLowerCase() ||
      log.issues !== null && !Array.isArray(log.issues) ||
      Array.isArray(log.issues) && log.issues.some(issue => issue?.severity !== 'warning')) {
    throw Object.assign(fail('WEBSITE_NOTARIZATION_NOT_ACCEPTED'), { submissionId: id });
  }
  return { submissionId: id, notarized: true, notaryLogValidated: true,
    warningCount: (log.issues || []).length, stapled: false, gatekeeperAssessed: false };
}
function stapleWebsiteArtifact({ artifactPath, run = defaultRun } = {}) {
  const { file } = validateArtifact(artifactPath);
  if (file === '/Applications' || file.startsWith('/Applications/')) throw fail('WEBSITE_STAGED_COPY_REQUIRED');
  tool(run, '/usr/bin/xcrun', ['stapler', 'staple', file], 'WEBSITE_STAPLE_FAILED', { timeout: 120000 });
  tool(run, '/usr/bin/xcrun', ['stapler', 'validate', file], 'WEBSITE_STAPLE_INVALID');
  return { stapled: true, stapleValidated: true, gatekeeperAssessed: false };
}
function validateWebsiteArtifact({ artifactPath, teamId, run = defaultRun } = {}) {
  requireTeam(teamId);
  const { file, type } = validateArtifact(artifactPath);
  if (type === 'app') {
    const policies = entitlementPolicies(teamId);
    for (const item of discoverSignableCode(file, { run })) checkSignature(item.path, { teamId, run, runtime: item.runtime, deep: item.path === file,
      expectedEntitlements: policies[entitlementRole(item, file)] });
  } else {
    tool(run, '/usr/bin/hdiutil', ['verify', file], 'WEBSITE_DISK_IMAGE_INVALID');
    checkSignature(file, { teamId, run, runtime: false });
  }
  tool(run, '/usr/bin/xcrun', ['stapler', 'validate', file], 'WEBSITE_STAPLE_INVALID');
  const assessment = tool(run, '/usr/sbin/spctl', ['--assess', '--type', type === 'app' ? 'execute' : 'open',
    ...(type === 'dmg' ? ['--context', 'context:primary-signature'] : []), '--verbose=4', file], 'WEBSITE_GATEKEEPER_NOT_ACCEPTED', { preserveDiagnostic: true });
  if (!/\baccepted\b/.test(assessment) || !/^source=Notarized Developer ID\s*$/m.test(assessment)) throw Object.assign(fail('WEBSITE_GATEKEEPER_NOT_ACCEPTED'), { diagnostic: redactDiagnostic(assessment) });
  return { signatureValidated: true, stapleValidated: true, notarized: true, gatekeeperAssessed: true, gatekeeperAccepted: true };
}

const HELP = `Website distribution (Developer ID; no ad-hoc fallback)\n\n` +
  `preflight --identity <Developer ID Application: Name (TEAMID)> --team-id <TEAMID>\n` +
  `sign --execute --source-app <existing.app> --output-app <new-staged.app> --identity <identity> --team-id <TEAMID>\n` +
  `sign-dmg --execute --source-dmg <existing.dmg> --output-dmg <new.dmg> --identity <identity> --team-id <TEAMID>\n` +
  `notarize --execute --artifact <signed.dmg> --team-id <TEAMID> --notary-profile <existing-profile>\n` +
  `  or: --api-key-path <existing.p8> --key-id <KEYID> [--issuer <UUID>]\n` +
  `staple --execute --artifact <staged.app|signed.dmg>\n` +
  `validate --artifact <staged.app|signed.dmg> --team-id <TEAMID>\n\n` +
  `Default: help only. Preflight reads identities/tools only. No credentials are created.\n`;
function runCli(argv = [], { run = defaultRun, stdout = process.stdout, stderr = process.stderr } = {}) {
  try {
    if (!argv.length || argv[0] === '--help') { stdout.write(HELP); return 0; }
    const phase = argv[0];
    if (!['preflight', 'sign', 'sign-dmg', 'notarize', 'staple', 'validate'].includes(phase)) throw fail('WEBSITE_CLI_ARGUMENT_INVALID');
    if (['sign', 'sign-dmg', 'notarize', 'staple'].includes(phase) && !argv.includes('--execute')) throw fail('WEBSITE_EXECUTE_REQUIRED');
    const names = { '--identity': 'identity', '--team-id': 'teamId', '--source-app': 'sourceApp', '--output-app': 'destinationApp',
      '--source-dmg': 'sourceDmg', '--output-dmg': 'destinationDmg', '--artifact': 'artifactPath', '--entitlements': 'entitlements',
      '--notary-profile': 'keychainProfile', '--api-key-path': 'apiKeyPath', '--key-id': 'keyId', '--issuer': 'issuer' };
    const options = { run }, auth = {};
    for (let index = 1; index < argv.length; index++) {
      if (argv[index] === '--execute') continue;
      const name = names[argv[index]];
      if (!name || index + 1 >= argv.length || argv[index + 1].startsWith('--')) throw fail('WEBSITE_CLI_ARGUMENT_INVALID');
      const target = ['keychainProfile', 'apiKeyPath', 'keyId', 'issuer'].includes(name) ? auth : options;
      if (Object.hasOwn(target, name)) throw fail('WEBSITE_CLI_ARGUMENT_INVALID');
      target[name] = argv[++index];
    }
    if (Object.keys(auth).length) options.auth = auth;
    const action = { preflight: preflightWebsiteDistribution, sign: signWebsiteDistributionApp, 'sign-dmg': signWebsiteDiskImage,
      notarize: notarizeWebsiteArtifact, staple: stapleWebsiteArtifact, validate: validateWebsiteArtifact }[phase];
    stdout.write(JSON.stringify(action(options)) + '\n');
    return 0;
  } catch (error) {
    const code = typeof error?.code === 'string' && /^WEBSITE_[A-Z_]+$/.test(error.code) ? error.code : 'WEBSITE_DISTRIBUTION_FAILED';
    stderr.write(JSON.stringify({ ok: false, code, ...(error?.diagnostic ? { diagnostic: redactDiagnostic(error.diagnostic) } : {}) }) + '\n');
    return 1;
  }
}

module.exports = { ENTITLEMENTS, WIDGET_ENTITLEMENTS, BRIDGE_ENTITLEMENTS, preflightWebsiteDistribution, discoverSignableCode, signWebsiteDistributionApp,
  signWebsiteDiskImage, notarizeWebsiteArtifact, stapleWebsiteArtifact, validateWebsiteArtifact, runCli };
if (require.main === module) process.exitCode = runCli(process.argv.slice(2));
