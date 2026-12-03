'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createSelectedDirectoryAccess } = require('./selected-directory-access');
const KIND = 'installed-codex-account-client-v1';
const DIAGNOSTIC_KIND = 'installed-codex-account-client-diagnostic-v1';
const fail = code => Object.assign(new Error(code), { code });

// Separate storage from task-read grants. A single atomic save commits both
// selections, so cancellation/failure never replaces an already usable pair.
function createMasInstalledCodexAccess({ app, dialog, storage, mas = process.mas === true, diagnostic = false, directDistribution = false, home = () => process.mas === true ? os.userInfo().homedir : app.getPath('home') } = {}) {
  if (!app || !dialog || !storage) throw new TypeError('app, dialog and storage are required');
  if (directDistribution && diagnostic) throw new TypeError('Website and diagnostic directory authority must stay separate');
  const diagnosticProcess = diagnostic === true && mas !== true;
  const selectedAuthority = createSelectedDirectoryAccess({ app, mas, directDistribution });
  const authority = diagnosticProcess ? {
    supported: true, dialogOptions: {},
    matches: grant => grant?.kind === 'diagnostic-user-selected' && !Object.hasOwn(grant, 'bookmark') && !Object.hasOwn(grant, 'accessKind'),
    start: () => () => {},
    fromSelection: picked => picked?.filePaths?.length === 1 && !picked.bookmarks?.length
      ? { directory: picked.filePaths[0], kind: 'diagnostic-user-selected' } : null
  } : selectedAuthority;
  const supported = authority.supported;
  const recordKind = diagnosticProcess ? DIAGNOSTIC_KIND : KIND;
  let pending = Promise.resolve(), pendingApp, epoch = 0, selectionEpoch = 0;
  function valid(record) { return record?.kind === recordKind && record.app?.purpose === 'installed-app' && record.account?.purpose === 'codex-account-client'; }
  async function lease(grant, kind) {
    if (!supported || !authority.matches(grant) ||
      typeof grant.directory !== 'string' || !path.isAbsolute(grant.directory) || grant.directory.includes('\0') ||
      (kind === 'app' ? !['Codex.app','ChatGPT.app'].includes(path.basename(grant.directory)) : path.basename(grant.directory) !== '.codex')) throw fail('DIRECTORY_ACCESS_REQUIRED');
    let stop;
    try { stop = authority.start(grant); } catch { throw fail('DIRECTORY_ACCESS_REQUIRED'); }
    if (typeof stop !== 'function') throw fail('DIRECTORY_ACCESS_REQUIRED');
    let done = false;
    const release = () => { if (!done) { done = true; stop(); } };
    try {
      const stat = await fs.lstat(grant.directory);
      if (!stat.isDirectory() || stat.isSymbolicLink() || await fs.realpath(grant.directory) !== path.resolve(grant.directory)) throw fail('DIRECTORY_ACCESS_REQUIRED');
    } catch { release(); throw fail('DIRECTORY_ACCESS_REQUIRED'); }
    const owner = epoch;
    return { directory: grant.directory, release, isCurrent: () => owner === epoch };
  }
  async function acquire(kind) {
    const owner = epoch;
    await pending;
    if (owner !== epoch) throw fail('CANCELLED');
    const stored = await storage.load('codex');
    if (!valid(stored)) throw fail('DIRECTORY_ACCESS_REQUIRED');
    const value = await lease(stored[kind], kind);
    if (owner !== epoch) { value.release(); throw fail('CANCELLED'); }
    return value;
  }
  async function usable(grant, kind) {
    try { const value = await lease(grant, kind); value.release(); return true; } catch { return false; }
  }
  function ensure({ interactive = false, signal, step } = {}) {
    const requested = selectionEpoch;
    const current = pending.catch(() => {}).then(async () => {
      const check = () => { if (signal?.aborted || requested !== selectionEpoch) throw fail('CANCELLED'); };
      check();
      if (!supported) return { status: 'unavailable' };
      if (step !== undefined && !['app', 'account'].includes(step)) throw fail('INVALID_REQUEST');
      const before = await storage.load('codex');
      const next = valid(before) ? structuredClone(before) : { kind: recordKind };
      if (step === 'app') pendingApp = undefined;
      if (step === 'account' && pendingApp) next.app = pendingApp;
      for (const kind of ['app','account']) {
        check();
        const authorized = await usable(next[kind], kind); check();
        if (authorized) {
          if (step === 'app' && kind === 'app') return { status: 'app-authorized' };
          continue;
        }
        if (step === 'account' && kind === 'app') return { status: 'needs-app' };
        if (!interactive) return { status: 'needs-authorization' };
        const isApp = kind === 'app';
        const selected = await dialog.showOpenDialog({
          title: isApp ? '选择已安装的 ChatGPT' : '授权 Codex 账号目录',
          buttonLabel: isApp ? '允许使用此应用' : '允许使用此目录',
          defaultPath: isApp ? '/Applications/ChatGPT.app' : path.join(home(), '.codex'),
          ...(!isApp && !step ? { message:
            '官方组件可能更新目录中的日志、会话或缓存。任务日志只读同步是独立授权。' } : {}),
          properties: isApp ? ['openFile'] : ['openDirectory','showHiddenFiles'],
          ...(isApp?{filters:[{name:'应用程序',extensions:['app']}]}:{}),
          ...authority.dialogOptions
        });
        check();
        if (selected?.canceled) return { status: 'cancelled' };
        const selectedGrant = authority.fromSelection(selected);
        if (!selectedGrant) throw fail('DIRECTORY_ACCESS_REQUIRED');
        const grant = { ...selectedGrant, purpose: isApp ? 'installed-app' : 'codex-account-client' };
        let verification;
        try { verification = await lease(grant, kind); }
        catch (error) {
          if (step && error.code === 'DIRECTORY_ACCESS_REQUIRED') return { status: isApp ? 'invalid-app' : 'invalid-directory' };
          throw error;
        }
        verification.release();
        check();
        if (step === 'app') {
          pendingApp = grant;
          return { status: 'app-authorized' };
        }
        next[kind] = grant;
      }
      check();
      const changed=JSON.stringify(before)!==JSON.stringify(next);
      if (changed) {
        await storage.save('codex', next);
        try { check(); } catch (error) {
          if (before) await storage.save('codex', before); else await storage.remove('codex');
          throw error;
        }
        epoch++;
      }
      if (step === 'account') pendingApp = undefined;
      return {status:'stored',...(changed?{changed:true}:{})};
    });
    pending = current.then(() => {}, () => {});
    return current;
  }
  return { ensure,
    installedAppAccess: { acquire: provider => { if (provider !== 'codex') throw fail('INVALID_PROVIDER'); return acquire('app'); } },
    directoryAccess: { acquire: provider => { if (provider !== 'codex') throw fail('INVALID_PROVIDER'); return acquire('account'); } },
    async getStatus() { const value = await ensure(); return { status: value.status }; },
    clearPendingApp() { pendingApp = undefined; selectionEpoch++; },
    revoke() {
      epoch++; selectionEpoch++; pendingApp = undefined;
      const current=pending.catch(()=>{}).then(async()=>{await storage.remove('codex');return{status:'needs-authorization'};});
      pending=current.then(()=>{},()=>{});return current;
    }
  };
}
module.exports = { createMasInstalledCodexAccess };
