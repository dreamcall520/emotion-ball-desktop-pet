'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

if (process.versions.electron && process.argv.includes('--hydration-readout-child')) {
  const { app, BrowserWindow, ipcMain, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_READOUT_DATA);
  app.setActivationPolicy('accessory');
  app.whenReady().then(async () => {
    const root = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
    const styles = ['panel', 'ball', 'drop', 'glass', 'whale', 'sprout'];
    let state = { day: '2026-12-02', total: 0, count: 0, lastId: null, cup: 250, goal: 2000,
      interval: 60, reminders: false, card: true, cardSize: 'small', style: 'panel', color: 'original',
      colors: Object.fromEntries(styles.map(style => [style, 'original'])), appearance: 'light',
      readError: false, days: [] };
    const preload = path.join(app.getPath('userData'), 'readout-fixture.cjs');
    fs.writeFileSync(preload, `const { contextBridge, ipcRenderer } = require('electron');
      contextBridge.exposeInMainWorld('hydration', { getState:()=>ipcRenderer.invoke('fixture:get'),
        action:()=>Promise.resolve({ok:false}), onState:callback=>{
          const listener=(_event,state)=>callback(state);ipcRenderer.on('fixture:state',listener);
          return()=>ipcRenderer.removeListener('fixture:state',listener); } });`);
    ipcMain.handle('fixture:get', () => state);
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, done) => done({ cancel: true }));
    const win = new BrowserWindow({ width: 180, height: 180, show: false,
      webPreferences: { preload, backgroundThrottling: false } });
    const errors = [];
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    await win.loadFile(path.join(root, 'desktop-pet/hydration-ui/widget.html'));
    const run = code => win.webContents.executeJavaScript(code);
    const settle = () => new Promise(resolve => setTimeout(resolve, 35));
    for (let i = 0; i < 100 && !await run('Boolean(window.HydrationUI?.getState())'); i++) await settle();
    assert(await run('Boolean(window.HydrationUI?.getState())'));
    const geometries = [];
    for (const appearance of ['light', 'dark']) for (const [cardSize, edge] of Object.entries({ small: 180, medium: 216, large: 264 })) for (const style of styles) {
      win.setContentSize(edge, edge);
      // Pure rendering fixtures exercise long readouts without writing any ledger.
      for (const total of [9999999, 250, 999999999999, 250]) {
        state = { ...state, appearance, cardSize, style, total };
        win.webContents.send('fixture:state', state);
        await settle();
        const geometry = await run(`(() => { const card=document.querySelector('.card.is-selected'),value=card.querySelector('.value');
          const rect=node=>node.getBoundingClientRect().toJSON();
          const result={amount:rect(card.querySelector('.amount')),value:rect(value),unit:rect(card.querySelector('.unit')),
            text:value.textContent,fontSize:getComputedStyle(value).fontSize};
          const temporary=value.style.fontSize;value.style.removeProperty('font-size');
          result.baseFontSize=getComputedStyle(value).fontSize;if(temporary)value.style.fontSize=temporary;
          return result; })()`);
        const sample = { appearance, cardSize, style, total, ...geometry }; geometries.push(sample);
        const label = `${appearance}/${cardSize}/${style}/${total}`;
        assert(geometry.value.left >= geometry.amount.left - .5 && geometry.unit.right <= geometry.amount.right + .5, `${label}: number and unit stay inside the reading ${JSON.stringify(geometry)}`);
        assert(geometry.value.right + 1 <= geometry.unit.left, `${label}: number and unit stay separated`);
        assert.equal(geometry.text, style === 'panel' ? total.toLocaleString('en-US') : (total / 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 }), `${label}: full precision retained`);
        if (total === 250) assert.equal(geometry.fontSize, geometry.baseFontSize, `${label}: ordinary amount restores the approved font size`);
      }
    }
    assert.deepEqual(errors, []);
    if (process.env.PET_HYDRATION_READOUT_EVIDENCE) {
      fs.mkdirSync(process.env.PET_HYDRATION_READOUT_EVIDENCE, { recursive: true });
      fs.writeFileSync(path.join(process.env.PET_HYDRATION_READOUT_EVIDENCE, 'readout-report.json'), JSON.stringify({ passed: true, geometries, consoleErrors: errors }, null, 2));
    }
    win.destroy();process.stdout.write(`PET_HYDRATION_READOUT_OK cases=${geometries.length}\n`);app.exit(0);
  }).catch(error => { process.stderr.write(error.stack + '\n'); app.exit(1); });
} else {
  const test = require('node:test');
  const { spawnSync } = require('node:child_process');
  test('large hydration readouts retain units and restore ordinary font sizes in six shapes and three sizes', { timeout: 30000 }, t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-readout-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    const env = { ...process.env, PET_HYDRATION_READOUT_DATA: directory }; delete env.ELECTRON_RUN_AS_NODE;
    const result = spawnSync(require('electron'), [__filename, '--hydration-readout-child'], { env, encoding: 'utf8', timeout: 27000 });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /PET_HYDRATION_READOUT_OK cases=144/);
  });
}
