'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createMasInstalledCodexAccess } = require('../lib/mas-installed-codex-access');
const { createMasInstalledZcodeAccess } = require('../lib/mas-installed-zcode-access');
const { createMasZcodeEventInstallation } = require('../lib/mas-zcode-event-installation');
const { createMasInstalledWorkBuddyAccess } = require('../lib/mas-installed-workbuddy-access');
const { createMasWorkBuddyTaskAccess } = require('../lib/mas-workbuddy-task-access');
const { createMasWorkBuddyEventInstallation } = require('../lib/mas-workbuddy-event-installation');
const { createMasDirectoryAccess } = require('../lib/mas-directory-access');
const { createMasCodexPetLibrary, supportsMasCodexPetLibrary } = require('../lib/mas-codex-pet-library');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'qiuqiu-direct-access-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dirs = { codexApp: path.join(root, 'ChatGPT.app'), codex: path.join(root, '.codex'),
    workbuddyApp: path.join(root, 'WorkBuddy.app'), workbuddy: path.join(root, '.workbuddy'),
    zcodeApp: path.join(root, 'ZCode.app'), zcode: path.join(root, '.zcode'),
    account: path.join(root, 'Library/Application Support/CodeBuddyExtension/Data/Public/auth'),
    pets: path.join(root, '.codex/pets') };
  for (const directory of Object.values(dirs)) fs.mkdirSync(directory, { recursive: true });
  const values = new Map(), picks = [], requests = [];
  let scopeCalls = 0;
  const app = { getPath: () => root, startAccessingSecurityScopedResource() { scopeCalls++; throw Error('Direct distribution must not open native scopes'); } };
  const dialog = { async showOpenDialog(options) { requests.push(options); assert.ok(picks.length, 'Unplanned system picker'); const pick = picks.shift(); return typeof pick === 'function' ? pick() : pick; } };
  const storage = { async load(id) { return values.get(id) || null; }, async save(id, value) { values.set(id, structuredClone(value)); }, async remove(id) { values.delete(id); } };
  const options = { app, dialog, storage, mas: false, directDistribution: true, home: () => root };
  return { root, dirs, values, picks, requests, storage, options, app, dialog,
    pick: directory => ({ canceled: false, filePaths: [directory] }), get scopeCalls() { return scopeCalls; } };
}

for (const [provider, create, appKey, accountKey, kind, purpose] of [
  ['codex', createMasInstalledCodexAccess, 'codexApp', 'codex', 'installed-codex-account-client-v1', 'codex-account-client'],
  ['workbuddy', createMasInstalledWorkBuddyAccess, 'workbuddyApp', 'account', 'installed-workbuddy-quota-account-v1', 'workbuddy-quota-account'],
  ['zcode', createMasInstalledZcodeAccess, 'zcodeApp', 'zcode', 'installed-zcode-official-account-v1', 'zcode-official-account']
]) {
  test(`website ${provider} keeps explicit two-step permission and restores direct grants without native scopes`, async t => {
    const f = fixture(t), access = create(f.options);
    assert.equal((await access.ensure()).status, 'needs-authorization');
    assert.equal(f.requests.length, 0);
    f.picks.push(f.pick(f.dirs[appKey]), f.pick(f.dirs[accountKey]));
    assert.equal((await access.ensure({ interactive: true, step: 'app' })).status, 'app-authorized');
    assert.equal(f.values.size, 0, 'First choice alone is not account permission');
    assert.equal((await access.ensure({ interactive: true, step: 'account' })).status, 'stored');
    const grant = f.values.get(provider);
    for (const part of ['app', 'account']) {
      assert.equal(grant[part].accessKind, 'direct-selected-v1');
      assert.equal(Object.hasOwn(grant[part], 'bookmark'), false);
    }
    assert.equal(f.requests.every(request => request.securityScopedBookmarks !== true), true);
    const restored = create(f.options);
    assert.equal((await restored.ensure()).status, 'stored');
    const lease = await restored.directoryAccess.acquire(provider);
    assert.equal(lease.directory, f.dirs[accountKey]); lease.release(); lease.release();
    await restored.revoke();
    await assert.rejects(restored.directoryAccess.acquire(provider), { code: 'DIRECTORY_ACCESS_REQUIRED' });
    assert.equal(f.scopeCalls, 0);
  });

  test(`website ${provider} rejects bookmark grants and cancelling account selection preserves previous state`, async t => {
    const f = fixture(t), access = create(f.options);
    f.picks.push(f.pick(f.dirs[appKey]), { canceled: true });
    assert.equal((await access.ensure({ interactive: true })).status, 'cancelled');
    assert.equal(f.values.size, 0);
    f.values.set(provider, { kind,
      app: { directory: f.dirs[appKey], bookmark: 'MAS-bookmark', purpose: 'installed-app' },
      account: { directory: f.dirs[accountKey], bookmark: 'MAS-account', purpose } });
    assert.equal((await access.ensure()).status, 'needs-authorization');
    await assert.rejects(access.directoryAccess.acquire(provider), { code: 'DIRECTORY_ACCESS_REQUIRED' });
    assert.equal(f.scopeCalls, 0);
  });

  test(`website ${provider} rejects a late selection after clear or revoke without restoring authority`, async t => {
    for (const action of ['clear', 'revoke']) {
      const f = fixture(t), access = create(f.options); let finish;
      f.picks.push(() => new Promise(resolve => { finish = resolve; }));
      const selecting = access.ensure({ interactive: true });
      await new Promise(resolve => setImmediate(resolve));
      const revoking = action === 'revoke' ? access.revoke() : (access.clearPendingApp(), Promise.resolve());
      finish(f.pick(f.dirs[appKey]));
      await assert.rejects(selecting, { code: 'CANCELLED' }); await revoking;
      assert.equal(f.values.size, 0); assert.equal(f.scopeCalls, 0);
    }
  });

  test(`website ${provider} cancellation during grant save restores previous storage atomically`, async t => {
    const f = fixture(t), controller = new AbortController();
    const before = { kind, app: { directory: f.dirs[appKey], bookmark: 'previous-MAS', purpose: 'installed-app' },
      account: { directory: f.dirs[accountKey], bookmark: 'previous-MAS-account', purpose } };
    f.values.set(provider, before);
    const save = f.storage.save;
    f.storage.save = async (...args) => { await save(...args); controller.abort(); };
    f.picks.push(f.pick(f.dirs[appKey]), f.pick(f.dirs[accountKey]));
    await assert.rejects(create(f.options).ensure({ interactive: true, signal: controller.signal }), { code: 'CANCELLED' });
    assert.deepEqual(f.values.get(provider), before); assert.equal(f.scopeCalls, 0);
  });

  test(`MAS ${provider} never accepts website-selected account permission`, async t => {
    const f = fixture(t), direct = create(f.options);
    f.picks.push(f.pick(f.dirs[appKey]), f.pick(f.dirs[accountKey]));
    await direct.ensure({ interactive: true });
    const native = create({ ...f.options, directDistribution: false, mas: true });
    assert.equal((await native.ensure()).status, 'needs-authorization');
    await assert.rejects(native.directoryAccess.acquire(provider), { code: 'DIRECTORY_ACCESS_REQUIRED' });
    assert.equal(f.scopeCalls, 0, 'A website grant is rejected before opening native scope');
  });
}

test('website task metadata permission remains independent and rejects symlink replacement', async t => {
  const f = fixture(t), access = createMasWorkBuddyTaskAccess(f.options);
  assert.equal((await access.ensure()).status, 'needs-authorization');
  f.picks.push(f.pick(f.dirs.workbuddy));
  assert.equal((await access.ensure({ interactive: true })).status, 'stored');
  assert.equal(f.values.get('workbuddy').accessKind, 'direct-selected-v1');
  assert.equal(f.requests[0].securityScopedBookmarks, undefined);
  const lease = await access.acquire('workbuddy'); lease.release();
  fs.renameSync(f.dirs.workbuddy, f.dirs.workbuddy + '-moved');
  fs.symlinkSync(f.dirs.workbuddy + '-moved', f.dirs.workbuddy);
  await assert.rejects(access.acquire('workbuddy'), { code: 'DIRECTORY_ACCESS_REQUIRED' });
  assert.equal(f.scopeCalls, 0);
});

test('website directory authorization uses a purpose-specific direct grant without implicit reads or native authority', async t => {
  const f = fixture(t), access = createMasDirectoryAccess({ ...f.options, purpose: 'codex-task-logs' });
  assert.equal((await access.getStatus('codex')).status, 'needs-authorization');
  assert.equal(f.requests.length, 0);
  f.picks.push(f.pick(f.dirs.codex));
  assert.equal((await access.authorize('codex')).status, 'stored');
  assert.equal(f.values.get('codex').accessKind, 'direct-selected-v1');
  assert.equal(f.values.get('codex').permissionPurpose, 'codex-task-logs');
  assert.equal(await access.withAccess('codex', directory => directory), f.dirs.codex);
  const wrongPurpose = createMasDirectoryAccess({ ...f.options, purpose: 'plugin-installation' });
  await assert.rejects(wrongPurpose.acquire('codex'), { code: 'DIRECTORY_ACCESS_REQUIRED' });
  assert.equal(f.scopeCalls, 0);
});

test('website event install requires its own explicit grant; authorizing does not install hooks', async t => {
  const f = fixture(t), installer = createMasWorkBuddyEventInstallation({ ...f.options,
    assetRoot: path.join(__dirname, '../assets/workbuddy-desktop-hook') });
  assert.equal((await installer.ensure()).status, 'needs-authorization');
  f.picks.push(f.pick(f.dirs.workbuddy));
  assert.equal((await installer.ensure({ interactive: true })).status, 'stored');
  assert.equal(f.values.get('workbuddy').purpose, 'workbuddy-animation-hook-install-v1');
  assert.equal(f.values.get('workbuddy').accessKind, 'direct-selected-v1');
  assert.deepEqual(fs.readdirSync(f.dirs.workbuddy), []);
  await installer.revoke();
  await assert.rejects(installer.restore({ receiver: {} }), { code: 'DIRECTORY_ACCESS_REQUIRED' });
  assert.equal(f.scopeCalls, 0);
});

test('website fixture event installation and removal preserve existing settings and cannot reuse task permission', async t => {
  const f = fixture(t), create = () => createMasWorkBuddyEventInstallation({ ...f.options,
    assetRoot: path.join(__dirname, '../assets/workbuddy-desktop-hook') });
  const tasks = createMasWorkBuddyTaskAccess(f.options);
  f.picks.push(f.pick(f.dirs.workbuddy)); await tasks.ensure({ interactive: true });
  const installer = create();
  assert.equal((await installer.ensure()).status, 'needs-authorization');
  const settings = path.join(f.dirs.workbuddy, 'settings.json'), original = { keep: 'fixture', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo preserve-fixture' }] }] } };
  fs.writeFileSync(settings, JSON.stringify(original));
  const receiver = { endpoint: 'http://127.0.0.1:45678/workbuddy/events', token: 'synthetic_fixture_only_not_a_live_token_0123456789' };
  await assert.rejects(installer.install({ receiver }), { code: 'DIRECTORY_ACCESS_REQUIRED' });
  f.picks.push(f.pick(f.dirs.workbuddy)); await installer.ensure({ interactive: true });
  assert.equal((await installer.install({ receiver })).status, 'installed');
  const restored = create(); assert.equal((await restored.ensure()).status, 'stored');
  assert.equal((await restored.restore({ receiver })).status, 'installed');
  assert.equal((await restored.uninstall()).status, 'uninstalled');
  assert.deepEqual(JSON.parse(fs.readFileSync(settings)), original);
  assert.equal(f.requests.length, 2); assert.equal(f.scopeCalls, 0);
});

test('website pending task selection cancellation cannot save a late grant', async t => {
  const f = fixture(t), access = createMasWorkBuddyTaskAccess(f.options);
  let finish;
  f.picks.push(() => new Promise(resolve => { finish = resolve; }));
  const selecting = access.ensure({ interactive: true });
  await new Promise(resolve => setImmediate(resolve)); access.clearPending();
  finish(f.pick(f.dirs.workbuddy));
  await assert.rejects(selecting, { code: 'CANCELLED' });
  assert.equal(f.values.size, 0); assert.equal(f.scopeCalls, 0);
});

test('website pet library explicitly selects only pets and restores selected directory without native bookmarks', async t => {
  const f = fixture(t), imports = [], stateFile = path.join(f.root, 'own/pets-grant.json');
  fs.mkdirSync(path.join(f.dirs.pets, 'fixture-pet'));
  const make = () => createMasCodexPetLibrary({ ...f.options, stateFile, store: { async importDirectory(directory) { imports.push(directory); } } });
  assert.equal(supportsMasCodexPetLibrary(f.options), true);
  const library = make(); assert.equal((await library.sync()).status, 'needs-authorization');
  assert.equal(imports.length, 0); assert.equal(f.requests.length, 0);
  f.picks.push(f.pick(f.dirs.pets));
  assert.deepEqual(await library.sync({ interactive: true }), { status: 'connected', imported: 1, skipped: 0 });
  const grant = JSON.parse(fs.readFileSync(stateFile));
  assert.equal(grant.accessKind, 'direct-selected-v1'); assert.equal(Object.hasOwn(grant, 'bookmark'), false);
  assert.equal((await make().sync()).status, 'connected');
  assert.equal(f.requests.length, 1); assert.equal(f.scopeCalls, 0);
});

for (const [provider, create, asset] of [
  ['workbuddy', createMasWorkBuddyEventInstallation, 'workbuddy-desktop-hook'],
  ['zcode', createMasZcodeEventInstallation, 'zcode-desktop-hook']
]) {
  test(`website ${provider} reminders use the bundled fixed script and write only pairing JSON`, async t => {
    const f = fixture(t), make = () => create({ ...f.options, assetRoot: path.join(__dirname, '../assets', asset) });
    const installer = make(), own = path.join(f.dirs[provider], '.qiuqiu-animation-reminders');
    assert.equal((await installer.ensure()).status, 'needs-authorization');
    f.picks.push(f.pick(f.dirs[provider])); await installer.ensure({ interactive: true });
    assert.deepEqual(fs.readdirSync(f.dirs[provider]), []);
    const receiver = { endpoint: `http://127.0.0.1:45678/${provider}/events`, token: 'synthetic_fixture_only_not_a_live_token_0123456789' };
    await installer.install({ receiver });
    const record = JSON.parse(fs.readFileSync(path.join(own, 'installation.json')));
    assert.equal(record.version, 2); assert.equal(record.scriptPath.startsWith(path.join(__dirname, '../assets', asset)), true);
    assert.equal(record.command.includes(record.scriptPath), true);
    assert.deepEqual(fs.readdirSync(own).sort(), ['installation.json', 'receiver.json']);
    const restored = make(); assert.equal((await restored.ensure()).status, 'stored');
    await restored.restore({ receiver }); await restored.uninstall();
    assert.equal(fs.existsSync(own), false); assert.equal(f.requests.length, 1); assert.equal(f.scopeCalls, 0);
  });
}

test('development, MAS, website and diagnostic directory grants cannot substitute for each other', async t => {
  const { createSelectedDirectoryAccess } = require('../lib/selected-directory-access');
  const { createDiagnosticDirectoryAccess } = require('../lib/mas-provider-runtime');
  const f = fixture(t), dev = createSelectedDirectoryAccess({ app: f.app, mas: false });
  assert.equal(dev.supported, false);
  assert.throws(() => dev.start({ directory: f.dirs.codex, bookmark: 'MAS' }), /DIRECTORY_ACCESS_REQUIRED/);
  assert.throws(() => createMasDirectoryAccess({ ...f.options, directDistribution: false }), TypeError);
  const website = createMasDirectoryAccess({ ...f.options, purpose: 'codex-task-logs' });
  f.values.set('codex', { kind: 'diagnostic-user-selected', directory: f.dirs.codex });
  assert.equal((await website.getStatus('codex')).status, 'needs-authorization');
  await assert.rejects(website.acquire('codex'), { code: 'DIRECTORY_ACCESS_REQUIRED' });
  f.picks.push(f.pick(f.dirs.codex)); await website.authorize('codex');
  const diagnostic = createDiagnosticDirectoryAccess({ ...f.options });
  assert.equal((await diagnostic.getStatus('codex')).status, 'needs-authorization');
  await assert.rejects(diagnostic.acquire('codex'), { code: 'DIRECTORY_ACCESS_REQUIRED' });
  assert.equal(f.scopeCalls, 0);
});

test('installed providers, tasks and reminder grants reject ambiguous website/diagnostic opt-ins before any picker', t => {
  const f = fixture(t);
  for (const create of [createMasInstalledCodexAccess, createMasInstalledWorkBuddyAccess, createMasInstalledZcodeAccess,
    createMasWorkBuddyTaskAccess, createMasWorkBuddyEventInstallation, createMasZcodeEventInstallation]) {
    assert.throws(() => create({ ...f.options, diagnostic: true,
      assetRoot: path.join(__dirname, '../assets/workbuddy-desktop-hook') }), /must stay separate/);
  }
  assert.equal(f.requests.length, 0); assert.equal(f.values.size, 0); assert.equal(f.scopeCalls, 0);
});
