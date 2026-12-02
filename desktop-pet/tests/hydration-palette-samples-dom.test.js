'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

if (process.versions.electron && process.argv.includes('--hydration-palette-samples-child')) {
  const { app, BrowserWindow, ipcMain, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_PALETTE_SAMPLES_DATA);
  app.setActivationPolicy('accessory');
  app.whenReady().then(async () => {
    const root = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
    // Start with the reported shape so a regression names the user's visible mismatch.
    const styles = ['sprout', 'panel', 'ball', 'drop', 'glass', 'whale'];
    const colors = ['original', 'blue', 'mint', 'violet', 'peach'];
    let state = { day: '2026-12-02', total: 800, count: 1, lastId: 'synthetic-cup', cup: 800, goal: 8000,
      interval: 60, reminders: false, card: true, cardSize: 'large', style: 'sprout', color: 'original',
      colors: Object.fromEntries(styles.map(style => [style, 'original'])), appearance: 'light',
      readError: false, nativeWidgetAvailable: true, bubblesEnabled: true, days: [], fixtureRevision: 0 };
    const actionCalls = [];
    const preload = path.join(app.getPath('userData'), 'palette-samples-fixture.cjs');
    fs.writeFileSync(preload, `const { contextBridge, ipcRenderer } = require('electron');
      contextBridge.exposeInMainWorld('hydration', {
        getState:()=>ipcRenderer.invoke('fixture:get'),
        action:(action,payload)=>ipcRenderer.invoke('fixture:action',action,payload),
        onState:callback=>{
          const listener=(_event,state)=>callback(state);ipcRenderer.on('fixture:state',listener);
          return()=>ipcRenderer.removeListener('fixture:state',listener);
        }
      });`);
    ipcMain.handle('fixture:get', () => state);
    ipcMain.handle('fixture:action', (_event, action, payload) => {
      actionCalls.push({ action, payload });
      return { ok: false, error: 'This rendering fixture cannot save preferences or records.' };
    });
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, done) => done({ cancel: true }));
    const win = new BrowserWindow({ width: 900, height: 1000, show: false,
      webPreferences: { preload, backgroundThrottling: false } });
    const consoleErrors = [];
    win.webContents.on('console-message', details => { if (details.level === 'error') consoleErrors.push(details.message); });
    await win.loadFile(path.join(root, 'desktop-pet/hydration-ui/panel.html'));
    const run = code => win.webContents.executeJavaScript(code);
    const pause = () => new Promise(resolve => setTimeout(resolve, 20));
    const until = async predicate => {
      for (let attempt = 0; attempt < 150; attempt++) { if (await predicate()) return; await pause(); }
      throw new Error('Hydration palette fixture did not receive its synthetic state.');
    };
    await until(() => run('Boolean(window.HydrationUI?.getState())'));
    const push = async (appearance, style, color) => {
      state = { ...state, appearance, style, color, colors: { ...state.colors, [style]: color }, fixtureRevision: state.fixtureRevision + 1 };
      win.webContents.send('fixture:state', state);
      await until(() => run(`window.HydrationUI.getState().fixtureRevision===${state.fixtureRevision}`));
    };
    const readRendering = () => run(`(() => {
        const endpoints = value => {
          const matches = value.match(/rgba?\\([^)]*\\)/g) || [];
          return matches.length ? [matches[0], matches[matches.length - 1]] : [];
        };
        const card = document.querySelector('.widget-stage .card.is-selected');
        const stops = [...card.querySelectorAll('linearGradient[id^="liquid-fill-"] stop')].map(stop => getComputedStyle(stop).stopColor);
        const samples = Object.fromEntries([...document.querySelectorAll('[data-settings-color]')].map(button =>
          [button.dataset.settingsColor, endpoints(getComputedStyle(button.querySelector('.color-sample')).backgroundImage)]));
        const originalOption = card.querySelector('[data-palette="original"]');
        return {
          selectedShape: card.dataset.shape, selectedColor: card.dataset.waterColor,
          pressedColor: document.querySelector('[data-settings-color][aria-pressed="true"]')?.dataset.settingsColor,
          actualWater: [stops[0], stops[stops.length - 1]], samples,
          cardOriginalSample: endpoints(getComputedStyle(originalOption).backgroundImage),
          appearance: card.classList.contains('dark') ? 'dark' : 'light'
        };
      })()`);
    const cases = [];
    for (const appearance of ['light', 'dark']) for (const style of styles) for (const color of colors) {
      await push(appearance, style, color);
      const rendering = await readRendering();
      assert.equal(rendering.selectedShape, style);
      assert.equal(rendering.selectedColor, color);
      assert.equal(rendering.pressedColor, color);
      assert.equal(rendering.appearance, appearance);
      assert.equal(rendering.actualWater.length, 2);
      assert(rendering.actualWater.every(value => typeof value === 'string'), 'Read the actual SVG water gradient.');
      cases.push({ appearance, style, color, ...rendering });
    }
    const mismatches = [];
    for (const sample of cases) for (const color of colors) {
      // Derive the expected colors from rendered SVG water in the corresponding
      // state, so a swatch and its water cannot drift behind duplicated test maps.
      const reference = cases.find(value => value.appearance === sample.appearance && value.style === sample.style && value.color === color);
      if (JSON.stringify(sample.samples[color]) !== JSON.stringify(reference.actualWater)) {
        mismatches.push({ appearance: sample.appearance, style: sample.style, selectedColor: sample.color,
          sampleColor: color, sample: sample.samples[color], actualWater: reference.actualWater });
      }
    }
    const sprout = cases.find(value => value.style === 'sprout' && value.color === 'original' && value.appearance === 'light');
    assert.deepEqual(sprout.actualWater, ['rgb(201, 232, 217)', 'rgb(111, 159, 148)'], 'The reported original sprout water retains its established green palette.');
    const themeTransitions = [];
    for (const appearance of ['light', 'dark', 'light', 'dark']) {
      await push(appearance, 'panel', 'original');
      const rendering = await readRendering();
      themeTransitions.push({ appearance, ...rendering });
      if (JSON.stringify(rendering.samples.original) !== JSON.stringify(rendering.actualWater)) {
        mismatches.push({ appearance, style: 'panel', selectedColor: 'original', sampleColor: 'original',
          transition: true, sample: rendering.samples.original, actualWater: rendering.actualWater });
      }
    }
    assert.deepEqual(actionCalls, [], 'Appearance and shape refreshes must not send configure or record actions.');
    assert.deepEqual(consoleErrors, []);
    if (process.env.PET_HYDRATION_PALETTE_SAMPLES_EVIDENCE) {
      fs.mkdirSync(process.env.PET_HYDRATION_PALETTE_SAMPLES_EVIDENCE, { recursive: true });
      fs.writeFileSync(path.join(process.env.PET_HYDRATION_PALETTE_SAMPLES_EVIDENCE, 'palette-samples-report.json'),
        JSON.stringify({ passed: mismatches.length === 0, sourceRoot: root, cases, themeTransitions, sampleComparisons: cases.length * colors.length,
          mismatches, actionCalls, consoleErrors }, null, 2));
    }
    assert.equal(mismatches.length, 0, `Settings swatches must match the rendered water: ${JSON.stringify(mismatches[0])} (${mismatches.length} mismatches)`);
    win.destroy();
    process.stdout.write(`PET_HYDRATION_PALETTE_SAMPLES_OK cases=${cases.length} samples=${cases.length * colors.length}\n`);
    app.exit(0);
  }).catch(error => { process.stderr.write(error.stack + '\n'); app.exit(1); });
} else {
  const test = require('node:test');
  const { spawnSync } = require('node:child_process');
  test('hydration settings swatches match actual water across six shapes, five colors and light/dark appearance', { timeout: 30000 }, t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-palette-samples-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    const env = { ...process.env, PET_HYDRATION_PALETTE_SAMPLES_DATA: directory }; delete env.ELECTRON_RUN_AS_NODE;
    const result = spawnSync(require('electron'), [__filename, '--hydration-palette-samples-child'], { env, encoding: 'utf8', timeout: 27000 });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /PET_HYDRATION_PALETTE_SAMPLES_OK cases=60 samples=300/);
  });
}
