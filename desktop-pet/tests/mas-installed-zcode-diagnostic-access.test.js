'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createMasInstalledZcodeAccess } = require('../lib/mas-installed-zcode-access');

const DIAGNOSTIC_KIND = 'installed-zcode-official-account-diagnostic-v1';
const NATIVE_KIND = 'installed-zcode-official-account-v1';
async function fixture(t) {
  const root = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'zcode-diagnostic-access-'));
  t.after(() => fs.rm(root, { recursive:true, force:true }));
  const appDir = path.join(root, 'ZCode.app'), accountDir = path.join(root, '.zcode');
  await fs.mkdir(appDir); await fs.mkdir(accountDir);
  let saved = null, failSave = false;
  const picks = [], requests = [], events = [];
  const storage = {
    load: async () => structuredClone(saved),
    save: async (_, value) => {
      if (failSave) throw Object.assign(new Error('Synthetic storage failure'), { code:'GRANT_STORAGE_FAILED' });
      saved = structuredClone(value);
    },
    remove: async () => { saved = null; }
  };
  const app = { getPath:() => root };
  const dialog = { showOpenDialog:async options => {
    requests.push(options);
    const next = picks.shift();
    assert.ok(next, 'No unplanned system picker');
    return typeof next === 'function' ? next() : next;
  } };
  const pick = directory => ({ canceled:false, filePaths:[directory] });
  const grant = (directory, purpose) => ({ kind:'diagnostic-user-selected', directory, purpose });
  const pair = (directory = accountDir) => ({ kind:DIAGNOSTIC_KIND,
    app:grant(appDir, 'installed-app'), account:grant(directory, 'zcode-official-account') });
  const make = overrides => createMasInstalledZcodeAccess({ app, dialog, storage,
    home:() => root, mas:false, diagnostic:true, ...overrides });
  return { root, appDir, accountDir, app, dialog, storage, picks, requests, events, pick, pair, make,
    get saved() { return saved; }, set saved(value) { saved = structuredClone(value); },
    set failSave(value) { failSave = value; } };
}

test('explicit development mode performs both ZCode selections, commits once and restores without a picker', async t => {
  const f = await fixture(t), access = f.make();
  assert.deepEqual(await access.getStatus(), { status:'needs-authorization' });
  assert.equal(f.requests.length, 0);
  f.picks.push(f.pick(f.appDir), f.pick(f.accountDir));
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal(f.saved, null);
  assert.deepEqual(await access.ensure({ interactive:true, step:'account' }), { status:'stored', changed:true });
  assert.deepEqual(f.saved, f.pair());
  assert.ok(f.requests.every(request => request.securityScopedBookmarks !== true));
  assert.equal(f.requests[0].defaultPath, '/Applications/ZCode.app');
  assert.equal(f.requests[1].defaultPath, f.accountDir);
  const restored = f.make();
  assert.deepEqual(await restored.getStatus(), { status:'stored' });
  assert.equal(await restored.directoryAccess.withAccess('zcode', directory => directory), f.accountDir);
  const lease = await restored.installedAppAccess.acquire('zcode');
  assert.equal(lease.directory, f.appDir); lease.release(); lease.release();
  assert.equal(f.requests.length, 2);
  assert.deepEqual(await fs.readdir(f.accountDir), [], 'Authorization itself reads no account payload');
});

test('diagnostic mode never calls native scopes even when the API exists', async t => {
  const f = await fixture(t);
  f.app.startAccessingSecurityScopedResource = () => assert.fail('Diagnostic consent is not a native scope');
  f.picks.push(f.pick(f.appDir), f.pick(f.accountDir));
  assert.equal((await f.make().ensure({ interactive:true })).status, 'stored');
  assert.equal(f.saved.kind, DIAGNOSTIC_KIND);
});

test('cancel, abort and clearing staged ZCode consent never save late selections', async t => {
  const f = await fixture(t), access = f.make();
  f.picks.push(f.pick(f.appDir), { canceled:true });
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'cancelled');
  assert.equal(f.saved, null);
  access.clearPendingApp();
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'needs-app');
  const controller = new AbortController();
  f.picks.push(() => { controller.abort(); return f.pick(f.appDir); });
  await assert.rejects(access.ensure({ interactive:true, step:'app', signal:controller.signal }), { code:'CANCELLED' });
  assert.equal(f.saved, null);
  f.picks.push(() => { access.clearPendingApp(); return f.pick(f.appDir); });
  await assert.rejects(access.ensure({ interactive:true, step:'app' }), { code:'CANCELLED' });
  assert.equal(f.saved, null);
});

test('wrong paths and symlinks cannot replace grants; a valid staged App survives account mistakes', async t => {
  const f = await fixture(t), access = f.make();
  const aliasDir = path.join(f.root, 'aliases'); await fs.mkdir(aliasDir);
  const appAlias = path.join(aliasDir, 'ZCode.app'), accountAlias = path.join(aliasDir, '.zcode');
  await fs.symlink(f.appDir, appAlias); await fs.symlink(f.accountDir, accountAlias);
  f.picks.push(f.pick(appAlias), f.pick(f.appDir), f.pick(f.root), f.pick(accountAlias), f.pick(f.accountDir));
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'invalid-app');
  assert.equal((await access.ensure({ interactive:true, step:'app' })).status, 'app-authorized');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'invalid-directory');
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'invalid-directory');
  assert.equal(f.saved, null);
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'stored');
  assert.deepEqual(f.saved, f.pair());
  assert.equal(f.requests.filter(request => request.properties.includes('openFile')).length, 2);
});

test('a failed atomic save preserves the previous pair and reports no success', async t => {
  const f = await fixture(t), access = f.make();
  f.saved = f.pair(path.join(f.root, 'gone', '.zcode'));
  const before = structuredClone(f.saved);
  f.failSave = true; f.picks.push(f.pick(f.accountDir));
  await assert.rejects(access.ensure({ interactive:true, step:'account' }), { code:'GRANT_STORAGE_FAILED' });
  assert.deepEqual(f.saved, before);
  assert.equal((await access.getStatus()).status, 'needs-authorization');
  f.failSave = false; f.picks.push(f.pick(f.accountDir));
  assert.equal((await access.ensure({ interactive:true, step:'account' })).status, 'stored');
});

test('revoke invalidates active diagnostic reads immediately and cancels a late picker', async t => {
  const f = await fixture(t), access = f.make();
  f.picks.push(f.pick(f.appDir), f.pick(f.accountDir));
  await access.ensure({ interactive:true });
  const lease = await access.directoryAccess.acquire('zcode');
  const revoke = access.revoke();
  assert.equal(lease.isCurrent(), false); await revoke; lease.release();
  assert.equal(f.saved, null);
  let release, entered;
  const gate = new Promise(resolve => { entered = resolve; });
  f.picks.push(() => new Promise(resolve => { release = resolve; entered(); }));
  const pending = access.ensure({ interactive:true });
  const rejected = assert.rejects(pending, { code:'CANCELLED' }); await gate;
  const removed = access.revoke(); release(f.pick(f.appDir));
  await rejected; await removed; assert.equal(f.saved, null);
});

test('diagnostic withAccess discards data produced after revocation', async t => {
  const f = await fixture(t), access = f.make();
  f.saved = f.pair();
  let finish, entered;
  const gate = new Promise(resolve => { entered = resolve; });
  const reading = access.directoryAccess.withAccess('zcode', () => new Promise(resolve => { finish = resolve; entered(); }));
  const rejected = assert.rejects(reading, { code:'CANCELLED' });
  await gate; await access.revoke(); finish('late synthetic account data');
  await rejected; assert.equal(f.saved, null);
});

test('MAS never falls back to diagnostic grants, including diagnostic=true and missing native APIs', async t => {
  const f = await fixture(t);
  for (const overrides of [{ mas:true }, { mas:true, diagnostic:true }, { diagnostic:false }]) {
    assert.equal((await f.make(overrides).ensure({ interactive:true })).status, 'unavailable');
  }
  assert.equal(f.requests.length, 0);
  f.app.startAccessingSecurityScopedResource = bookmark => {
    f.events.push('open:' + bookmark); return () => f.events.push('stop:' + bookmark);
  };
  f.saved = f.pair();
  const native = f.make({ mas:true, diagnostic:true });
  assert.equal((await native.getStatus()).status, 'needs-authorization');
  await assert.rejects(native.directoryAccess.acquire('zcode'), { code:'DIRECTORY_ACCESS_REQUIRED' });
  f.picks.push({ ...f.pick(f.appDir), bookmarks:['app'] }, { ...f.pick(f.accountDir), bookmarks:['account'] });
  assert.equal((await native.ensure({ interactive:true })).status, 'stored');
  assert.equal(f.saved.kind, NATIVE_KIND);
  assert.ok(f.requests.every(request => request.securityScopedBookmarks === true));
  assert.equal(f.events.filter(event => event.startsWith('open:')).length,
    f.events.filter(event => event.startsWith('stop:')).length);
  assert.equal((await f.make().getStatus()).status, 'needs-authorization');
  await assert.rejects(f.make().directoryAccess.acquire('zcode'), { code:'DIRECTORY_ACCESS_REQUIRED' });
});

test('task-only purposes, foreign providers and invalid requests cannot become diagnostic account access', async t => {
  const f = await fixture(t), access = f.make();
  f.saved = f.pair(); f.saved.account.purpose = 'zcode-task-logs';
  await assert.rejects(access.directoryAccess.acquire('zcode'), { code:'DIRECTORY_ACCESS_REQUIRED' });
  assert.equal((await access.ensure()).status, 'needs-authorization');
  assert.throws(() => access.installedAppAccess.acquire('codex'), { code:'INVALID_PROVIDER' });
  assert.throws(() => access.directoryAccess.acquire('workbuddy'), { code:'INVALID_PROVIDER' });
  await assert.rejects(access.ensure({ interactive:true, step:'unknown' }), { code:'INVALID_REQUEST' });
  assert.equal(f.requests.length, 0);
});
