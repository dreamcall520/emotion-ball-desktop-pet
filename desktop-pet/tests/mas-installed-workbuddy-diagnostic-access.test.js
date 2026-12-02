'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os');
const { createMasInstalledWorkBuddyAccess } = require('../lib/mas-installed-workbuddy-access');
const DIAGNOSTIC_KIND = 'installed-workbuddy-quota-account-diagnostic-v1';
const NATIVE_KIND = 'installed-workbuddy-quota-account-v1';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'workbuddy-diagnostic-access-'));
  t.after(() => fs.rm(root, { recursive:true, force:true }));
  const appDir = path.join(root, 'WorkBuddy.app');
  const authDir = path.join(root, 'Library/Application Support/CodeBuddyExtension/Data/Public/auth');
  await fs.mkdir(appDir); await fs.mkdir(authDir, { recursive:true });
  let saved = null, failSave = false;
  const selections = [], requests = [], scopeCalls = [];
  const storage = {
    async load(provider) { assert.equal(provider, 'workbuddy'); return structuredClone(saved); },
    async save(provider, value) { assert.equal(provider, 'workbuddy');
      if (failSave) throw Object.assign(Error('Synthetic write failure'), { code:'GRANT_STORAGE_FAILED' });
      saved = structuredClone(value);
    },
    async remove(provider) { assert.equal(provider, 'workbuddy'); saved = null; }
  };
  const app = { getPath:() => root };
  const dialog = { async showOpenDialog(options) {
    requests.push(options); assert.ok(selections.length, 'No unplanned native selection');
    const next = selections.shift(); return typeof next === 'function' ? next() : next;
  } };
  const pick = directory => ({ canceled:false, filePaths:[directory] });
  const grant = (directory, purpose) => ({ directory, purpose, kind:'diagnostic-user-selected' });
  const pair = (directory = authDir) => ({ kind:DIAGNOSTIC_KIND,
    app:grant(appDir, 'installed-app'), account:grant(directory, 'workbuddy-quota-account') });
  const make = options => createMasInstalledWorkBuddyAccess({ app, dialog, storage, mas:false, diagnostic:true,
    home:() => root, ...options });
  return { root, appDir, authDir, app, dialog, storage, selections, requests, scopeCalls, pick, pair, make,
    get saved() { return saved; }, set saved(value) { saved = structuredClone(value); },
    set failSave(value) { failSave = value; } };
}

test('explicit WorkBuddy diagnostic selections commit atomically, persist a distinct kind and restart without a picker', async t => {
  const f = await fixture(t), access = f.make();
  assert.deepEqual(await access.getStatus(), { status:'needs-authorization' });
  assert.equal(f.requests.length, 0);
  f.selections.push(f.pick(f.appDir), f.pick(f.authDir));
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal(f.saved, null);
  assert.deepEqual(await access.ensure({ interactive:true, step:'account' }), { status:'stored', changed:true });
  assert.deepEqual(f.saved, f.pair());
  assert.equal(f.requests[0].defaultPath, '/Applications/WorkBuddy.app');
  assert.equal(f.requests[1].defaultPath, f.authDir);
  assert.ok(f.requests.every(item => item.securityScopedBookmarks !== true));
  const restored = f.make();
  assert.deepEqual(await restored.getStatus(), { status:'stored' });
  for (const [port, directory] of [[restored.installedAppAccess, f.appDir], [restored.directoryAccess, f.authDir]]) {
    const lease = await port.acquire('workbuddy');
    assert.equal(lease.directory, directory); assert.equal(lease.isCurrent(), true);
    lease.release(); lease.release();
  }
  assert.equal(f.requests.length, 2);
});

test('diagnostic mode does not call a native scope API even if ordinary Electron has one', async t => {
  const f = await fixture(t);
  f.app.startAccessingSecurityScopedResource = () => assert.fail('Diagnostic mode must not claim MAS scope');
  f.selections.push(f.pick(f.appDir), f.pick(f.authDir));
  assert.equal((await f.make().ensure({ interactive:true })).status, 'stored');
  assert.equal(f.saved.kind, DIAGNOSTIC_KIND);
});

test('MAS stays bookmark-only and cannot downgrade or reuse a diagnostic pair', async t => {
  const f = await fixture(t); f.saved = f.pair();
  f.app.startAccessingSecurityScopedResource = bookmark => {
    f.scopeCalls.push('open:' + bookmark); return () => f.scopeCalls.push('stop:' + bookmark);
  };
  const native = f.make({ mas:true, diagnostic:true });
  assert.equal((await native.getStatus()).status, 'needs-authorization');
  await assert.rejects(native.directoryAccess.acquire('workbuddy'), { code:'DIRECTORY_ACCESS_REQUIRED' });
  f.selections.push({ ...f.pick(f.appDir), bookmarks:['app'] }, { ...f.pick(f.authDir), bookmarks:['auth'] });
  assert.equal((await native.ensure({ interactive:true })).status, 'stored');
  assert.equal(f.saved.kind, NATIVE_KIND);
  assert.equal(f.saved.app.bookmark, 'app'); assert.equal(f.saved.account.bookmark, 'auth');
  assert.ok(f.requests.every(item => item.securityScopedBookmarks === true));
  assert.equal(f.scopeCalls.filter(x => x.startsWith('open:')).length, f.scopeCalls.filter(x => x.startsWith('stop:')).length);
  assert.equal((await f.make().getStatus()).status, 'needs-authorization', 'Native consent cannot silently become diagnostic consent');
});

test('missing MAS scope support and non-opted-in Electron remain unavailable and never prompt', async t => {
  const f = await fixture(t);
  for (const options of [{ mas:true }, { mas:true, diagnostic:true }, { mas:false, diagnostic:false }]) {
    assert.equal((await f.make(options).ensure({ interactive:true })).status, 'unavailable');
  }
  assert.equal(f.requests.length, 0); assert.equal(f.saved, null);
});

test('cancel or abort cannot save a staged App and clearing pending consent prevents reuse', async t => {
  const f = await fixture(t), access = f.make();
  f.selections.push(f.pick(f.appDir), { canceled:true });
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'cancelled');
  assert.equal(f.saved, null); access.clearPendingApp();
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'needs-app');
  const controller = new AbortController();
  f.selections.push(() => { controller.abort(); return f.pick(f.appDir); });
  await assert.rejects(access.ensure({ interactive:true, step:'app', signal:controller.signal }), { code:'CANCELLED' });
  assert.equal(f.saved, null);
});

test('diagnostic choices validate directory names, real paths and reject symlinks without losing the staged App', async t => {
  const f = await fixture(t), access = f.make();
  const aliasRoot = path.join(f.root, 'alias');
  const appAlias = path.join(aliasRoot, 'WorkBuddy.app');
  const authAlias = path.join(aliasRoot, 'CodeBuddyExtension/Data/Public/auth');
  await fs.mkdir(path.dirname(authAlias), { recursive:true });
  await fs.symlink(f.appDir, appAlias); await fs.symlink(f.authDir, authAlias);
  f.selections.push(f.pick(appAlias), f.pick(f.appDir), f.pick(f.root), f.pick(authAlias), f.pick(f.authDir));
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'invalid-app');
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'invalid-directory');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'invalid-directory');
  assert.equal(f.saved, null);
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'stored');
  assert.deepEqual(f.saved, f.pair());
});

test('a failed diagnostic save preserves the prior pair and cannot report stored', async t => {
  const f = await fixture(t), access = f.make();
  f.saved = f.pair(path.join(f.root, 'removed/CodeBuddyExtension/Data/Public/auth'));
  const before = structuredClone(f.saved);
  f.failSave = true; f.selections.push(f.pick(f.authDir));
  await assert.rejects(access.ensure({ interactive:true, step:'account' }), { code:'GRANT_STORAGE_FAILED' });
  assert.deepEqual(f.saved, before);
  assert.equal((await access.getStatus()).status, 'needs-authorization');
});

test('diagnostic revoke invalidates live readers and an outstanding selection cannot commit late', async t => {
  const f = await fixture(t), access = f.make();
  f.selections.push(f.pick(f.appDir), f.pick(f.authDir)); await access.ensure({ interactive:true });
  const lease = await access.directoryAccess.acquire('workbuddy');
  assert.equal(lease.isCurrent(), true);
  const revoked = access.revoke(); assert.equal(lease.isCurrent(), false); await revoked; lease.release();
  let complete;
  f.selections.push(() => new Promise(resolve => { complete = resolve; }));
  const selection = access.ensure({ interactive:true, step:'app' });
  for (let i = 0; i < 100 && !complete; i++) await new Promise(resolve => setTimeout(resolve, 2));
  assert.equal(typeof complete, 'function');
  const nextRevoke = access.revoke(); complete(f.pick(f.appDir));
  await assert.rejects(selection, { code:'CANCELLED' }); await nextRevoke;
  assert.equal(f.saved, null);
  await assert.rejects(access.directoryAccess.acquire('workbuddy'), { code:'DIRECTORY_ACCESS_REQUIRED' });
});
