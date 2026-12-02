'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createMasInstalledCodexAccess } = require('../lib/mas-installed-codex-access');

const DIAGNOSTIC_KIND = 'installed-codex-account-client-diagnostic-v1';
const NATIVE_KIND = 'installed-codex-account-client-v1';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'installed-diagnostic-access-'));
  t.after(() => fs.rm(root, { recursive:true, force:true }));
  const appDir = path.join(root, 'Codex.app'), accountDir = path.join(root, '.codex');
  await fs.mkdir(appDir); await fs.mkdir(accountDir);
  let saved = null, failSave = false;
  const selected = [], requests = [], events = [];
  const storage = {
    load: async () => structuredClone(saved),
    save: async (_, value) => {
      if (failSave) throw Object.assign(new Error('synthetic storage failure'), { code:'GRANT_STORAGE_FAILED' });
      saved = structuredClone(value);
    },
    remove: async () => { saved = null; }
  };
  const app = { getPath:() => root };
  const dialog = { showOpenDialog:async options => {
    requests.push(options);
    assert.ok(selected.length, 'No unplanned picker');
    const next = selected.shift();
    return typeof next === 'function' ? next() : next;
  } };
  const pick = directory => ({ canceled:false, filePaths:[directory] });
  const grant = (directory, purpose) => ({ kind:'diagnostic-user-selected', directory, purpose });
  const pair = (directory = accountDir) => ({ kind:DIAGNOSTIC_KIND,
    app:grant(appDir, 'installed-app'), account:grant(directory, 'codex-account-client') });
  const make = overrides => createMasInstalledCodexAccess({ app, dialog, storage, home:() => root,
    mas:false, diagnostic:true, ...overrides });
  return { root, appDir, accountDir, app, dialog, storage, selected, requests, events, pick, pair, make,
    get saved() { return saved; }, set saved(value) { saved = structuredClone(value); },
    set failSave(value) { failSave = value; } };
}

test('explicit diagnostic mode authorizes App and account in two steps, atomically saves and reuses the pair', async t => {
  const f = await fixture(t), access = f.make();
  assert.deepEqual(await access.getStatus(), { status:'needs-authorization' });
  assert.equal(f.requests.length, 0, 'Status reads cannot prompt');
  f.selected.push(f.pick(f.appDir), f.pick(f.accountDir));
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal(f.saved, null, 'First choice is not a durable grant');
  assert.deepEqual(await access.ensure({ interactive:true, step:'account' }), { status:'stored', changed:true });
  assert.deepEqual(f.saved, f.pair());
  assert.ok(f.requests.every(request => request.securityScopedBookmarks !== true), 'Diagnostic selection cannot request or claim native authority');
  assert.equal(f.requests[0].defaultPath, '/Applications/ChatGPT.app');
  assert.equal(f.requests[1].defaultPath, f.accountDir);
  const restored = f.make();
  assert.deepEqual(await restored.getStatus(), { status:'stored' });
  for (const port of [restored.installedAppAccess, restored.directoryAccess]) {
    const lease = await port.acquire('codex');
    assert.equal(lease.directory, port === restored.installedAppAccess ? f.appDir : f.accountDir);
    lease.release(); lease.release();
  }
  assert.equal(f.requests.length, 2);
});

test('diagnostic cancellation or an aborted choice saves nothing and clearPendingApp prevents later reuse', async t => {
  const f = await fixture(t), access = f.make();
  f.selected.push(f.pick(f.appDir), { canceled:true });
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'cancelled');
  assert.equal(f.saved, null);
  access.clearPendingApp();
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'needs-app');
  const controller = new AbortController();
  f.selected.push(() => { controller.abort(); return f.pick(f.appDir); });
  await assert.rejects(access.ensure({ interactive:true, step:'app', signal:controller.signal }), { code:'CANCELLED' });
  assert.equal(f.saved, null);
});

test('diagnostic mode validates real directories, retains a staged App across a wrong account and rejects symlink selections', async t => {
  const f = await fixture(t), access = f.make();
  const accountAlias = path.join(f.root, 'alias', '.codex');
  const appAlias = path.join(f.root, 'alias', 'Codex.app');
  await fs.mkdir(path.dirname(accountAlias));
  await fs.symlink(f.accountDir, accountAlias); await fs.symlink(f.appDir, appAlias);
  f.selected.push(f.pick(appAlias), f.pick(f.appDir), f.pick(f.root), f.pick(accountAlias), f.pick(f.accountDir));
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'invalid-app');
  assert.equal(f.saved, null);
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'invalid-directory');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'invalid-directory');
  assert.equal(f.saved, null);
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'stored');
  assert.deepEqual(f.saved, f.pair());
  assert.equal(f.requests.filter(request => request.properties.includes('openFile')).length, 2);
});

test('a diagnostic save failure preserves the prior durable pair and does not report success', async t => {
  const f = await fixture(t), access = f.make();
  const expired = path.join(f.root, 'removed', '.codex');
  f.saved = f.pair(expired);
  const before = structuredClone(f.saved);
  f.failSave = true; f.selected.push(f.pick(f.accountDir));
  await assert.rejects(access.ensure({ interactive:true, step:'account' }), { code:'GRANT_STORAGE_FAILED' });
  assert.deepEqual(f.saved, before);
  assert.equal((await access.getStatus()).status, 'needs-authorization');
});

test('diagnostic mode never calls a native scope API even if ordinary Electron exposes one', async t => {
  const f = await fixture(t);
  f.app.startAccessingSecurityScopedResource = () => assert.fail('Diagnostic mode must not acquire a MAS scope');
  f.selected.push(f.pick(f.appDir), f.pick(f.accountDir));
  assert.equal((await f.make().ensure({ interactive:true })).status, 'stored');
  assert.equal(f.saved.kind, DIAGNOSTIC_KIND);
});

test('native MAS remains bookmark-only even with diagnostic=true; it never accepts diagnostic grants or falls back', async t => {
  const f = await fixture(t);
  f.app.startAccessingSecurityScopedResource = bookmark => {
    f.events.push('open:' + bookmark);
    return () => f.events.push('stop:' + bookmark);
  };
  f.saved = f.pair();
  const native = f.make({ mas:true, diagnostic:true });
  assert.equal((await native.getStatus()).status, 'needs-authorization');
  await assert.rejects(native.directoryAccess.acquire('codex'), { code:'DIRECTORY_ACCESS_REQUIRED' });
  assert.equal(f.requests.length, 0);
  f.selected.push({ ...f.pick(f.appDir), bookmarks:['app'] }, { ...f.pick(f.accountDir), bookmarks:['account'] });
  assert.equal((await native.ensure({ interactive:true })).status, 'stored');
  assert.equal(f.saved.kind, NATIVE_KIND);
  assert.equal(f.saved.app.bookmark, 'app'); assert.equal(f.saved.account.bookmark, 'account');
  assert.ok(f.requests.every(request => request.securityScopedBookmarks === true));
  assert.equal(f.events.filter(event => event.startsWith('open:')).length,
    f.events.filter(event => event.startsWith('stop:')).length);
  assert.equal((await f.make().getStatus()).status, 'needs-authorization', 'Native records cannot silently become diagnostic consent');
});

test('missing native support and non-opted-in ordinary Electron remain unavailable without any picker', async t => {
  const f = await fixture(t);
  for (const options of [{ mas:true }, { mas:true, diagnostic:true }, { mas:false, diagnostic:false }]) {
    assert.equal((await f.make(options).ensure({ interactive:true })).status, 'unavailable');
  }
  assert.equal(f.requests.length, 0); assert.equal(f.saved, null);
});

test('production runtime passes its diagnostic mode to installed Codex authorization without starting any CLI', async t => {
  const f = await fixture(t);
  const { createMasProviderRuntime, createDirectoryStorage } = require('../lib/mas-provider-runtime');
  const runtime = createMasProviderRuntime({ firstRelease:true, installedCodex:true, diagnostic:true,
    app:f.app, dialog:f.dialog,
    fetch:async () => assert.fail('Authorization cannot query a real account'),
    createInstalledCodexRpc:() => assert.fail('Authorization cannot launch a CLI'),
    createManagedCodexRpc:() => assert.fail('Authorization cannot launch bundled CLI') });
  t.after(() => runtime.close());
  const signal = new AbortController().signal;
  f.selected.push(f.pick(f.appDir), f.pick(f.accountDir));
  assert.equal((await runtime.authorizeInstalledCodex('app', signal)).status, 'app-authorized');
  const storage = createDirectoryStorage(path.join(f.root, 'store-installed-codex-grants'));
  assert.equal(await storage.load('codex'), null);
  assert.equal((await runtime.authorizeInstalledCodex('account', signal)).status, 'stored');
  assert.deepEqual(await storage.load('codex'), f.pair());
  assert.equal(f.requests.length, 2);
});
