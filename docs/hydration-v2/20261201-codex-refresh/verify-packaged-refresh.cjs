'use strict';
// Exercise the final App's connection, model, preload and renderer without
// opening a real account or sending a request to Codex.
const { app, BrowserWindow, session } = require('electron');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const target = process.argv[2];
if (!target) throw Error('Pass the signed hydration App');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-codex-refresh-'));
app.setPath('userData', profile);
const bundle = path.join(target, 'Contents/Resources/app.asar/desktop-pet');
const { createCodexCompanion } = require(path.join(bundle, 'lib/codex-companion'));
const { createMasCodexConnection } = require(path.join(bundle, 'lib/mas-codex-connection'));
const { buildQuotaLabelModel } = require(path.join(bundle, 'lib/codex-quota-view'));
const { quotaLabelSize } = require(path.join(bundle, 'lib/quota-label-placement'));
let window, companion;
const fail = error => { console.error(error); process.exitCode = 1; app.exit(1); };
app.whenReady().then(async () => {
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, callback) => callback({ cancel: true }));
  const size = quotaLabelSize('compact');
  window = new BrowserWindow({ ...size, frame: false, transparent: true, show: false,
    webPreferences: { preload: path.join(bundle, 'quota-label-preload.js'), contextIsolation: true,
      sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  await window.loadFile(path.join(bundle, 'quota-label.html'));
  window.showInactive();
  const at = Date.now(), sample = remaining => ({ accountKey: 'synthetic-refresh-test',
    windows: [{ id: 'codex:secondary', windowMinutes: 10080, usedPercent: 100 - remaining,
      resetsAt: at + 86400000 }], source: 'synthetic-refresh-test', updatedAt: Date.now() });
  let read = async () => sample(94), connection;
  const rendered = [], push = snapshot => {
    const model = buildQuotaLabelModel(snapshot, { size: 'compact' }, Date.now());
    window.webContents.send('pet:quota-label', { ...model, appearance: 'light', visible: true });
  };
  companion = createCodexCompanion({
    createConnection: callbacks => (connection = createMasCodexConnection({ ...callbacks,
      readUsage: () => read(), createTasks: () => ({ read: async () => [] }) })), onChange: push });
  const inspect = async name => {
    await delay(70);
    const result = await window.webContents.executeJavaScript(`(() => {
      const card = document.querySelector('[data-state]');
      const text = document.body.innerText;
      return { state: card?.dataset.state, text, values: text.match(/\\d+%/g) || [] };
    })()`);
    rendered.push({ name, ...result }); return result;
  };
  await companion.setEnabled(true);
  assert.equal((await inspect('initial-success')).state, 'ready');
  let resolve;
  read = () => new Promise(yes => { resolve = yes; });
  const refreshing = connection.refresh({ tasks: false });
  await Promise.resolve();
  for (let i = 0; i < 5; i++) {
    const result = await inspect('background-refresh-' + i);
    assert.equal(result.state, 'ready'); assert.ok(result.values.includes('94%'));
    assert.equal(result.text.includes('正在连接'), false);
  }
  fs.writeFileSync(path.join(__dirname, 'refresh-keeps-quota.png'), (await window.webContents.capturePage()).toPNG());
  resolve(sample(93)); await refreshing;
  assert.ok((await inspect('new-success')).values.includes('93%'));
  read = async () => { throw Object.assign(new Error('synthetic timeout'), { code: 'TIMEOUT' }); };
  await connection.refresh({ tasks: false });
  assert.equal((await inspect('real-failure')).state, 'disconnected');
  read = () => new Promise(yes => { resolve = yes; });
  const retrying = connection.retry({ tasks: false }); await Promise.resolve();
  assert.equal((await inspect('real-retry')).state, 'connecting');
  resolve(sample(92)); await retrying;
  assert.ok((await inspect('retry-success')).values.includes('92%'));
  const result = { profile, app: target, syntheticData: true, realAccountAccess: false,
    realNetworkRequests: 0, actualPackagedPreloadAndRenderer: true, rendered, passed: true };
  fs.writeFileSync(path.join(__dirname, 'packaged-refresh-result.json'), JSON.stringify(result, null, 2) + '\n');
  companion.close(); window.destroy(); console.log(JSON.stringify({ passed: true, samples: rendered.length, profile })); app.quit();
}).catch(fail);
app.on('window-all-closed', () => {});
process.on('unhandledRejection', fail);
