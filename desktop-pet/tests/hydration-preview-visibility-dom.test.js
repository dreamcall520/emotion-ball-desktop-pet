'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

if (process.versions.electron && process.argv.includes('--hydration-preview-visibility-child')) {
  const { app, BrowserWindow, ipcMain, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_PREVIEW_DATA);
  app.setActivationPolicy('accessory');
  app.on('window-all-closed', () => {});
  const sourceRoot = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
  const root = path.join(sourceRoot, 'desktop-pet');
  const surface = process.env.PET_HYDRATION_PREVIEW_SURFACE;
  const evidence = process.env.PET_HYDRATION_PREVIEW_EVIDENCE && path.join(process.env.PET_HYDRATION_PREVIEW_EVIDENCE, surface);
  const report = { passed: false, surface, sourceRoot, syntheticLedgerOnly: true, hiddenWindow: true,
    samples: [], actions: [], ownerRequests: [], consoleErrors: [], modelErrors: [] };
  let win;
  const saveReport = () => {
    if (!evidence) return;
    fs.mkdirSync(evidence, { recursive: true });
    fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  };

  app.whenReady().then(async () => {
    const { createHydration, CARD_STYLES } = require(path.join(root, 'lib/hydration'));
    const styles = Object.keys(CARD_STYLES);
    const ledger = path.join(app.getPath('userData'), 'synthetic-hydration.json');
    const initial = { version: 2, cup: 250, goal: 2000, interval: 60, reminders: false,
      card: false, cardSize: 'medium', style: 'whale', colors: Object.fromEntries(styles.map(style => [style, 'blue'])),
      dailyGoals: { '2026-12-01': 1750, '2026-12-02': 2000 }, widgetOperations: [],
      entries: [
        { id: 'synthetic-yesterday', day: '2026-12-01', ml: 375, at: '2026-12-01T02:00:00.000Z', time: '10:00' },
        { id: 'synthetic-first', day: '2026-12-02', ml: 500, at: '2026-12-02T02:00:00.000Z', time: '10:00' },
        { id: 'synthetic-last', day: '2026-12-02', ml: 750, at: '2026-12-02T03:00:00.000Z', time: '11:00' }
      ] };
    fs.writeFileSync(ledger, JSON.stringify(initial));
    const model = createHydration(ledger, { now: () => new Date(2026, 11, 2, 12), onError: error => report.modelErrors.push(error.message) });
    let appearance = 'light', nativeWidgetAvailable = false;
    const state = () => ({ ...model.view(), days: model.history(30), appearance, nativeWidgetAvailable,
      bubblesEnabled: true, uiTheme: 'blue' });
    const saved = () => JSON.parse(fs.readFileSync(ledger, 'utf8'));
    const recordFields = value => ({ entries: value.entries, dailyGoals: value.dailyGoals, widgetOperations: value.widgetOperations });
    const originalRecords = recordFields(initial);
    const publish = () => { if (win && !win.isDestroyed()) win.webContents.send('hydration:state', state()); };
    ipcMain.handle('hydration:get-state', () => state());
    ipcMain.handle('hydration:action', (_event, action, payload) => {
      report.actions.push({ action, payload });
      // Only explicit preference actions are permitted in this rendering fixture.
      assert.equal(action, 'configure');
      const ok = model.configure(payload);
      publish();
      return { ok, state: state() };
    });
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, done) => done({ cancel: true }));
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async (predicate, label) => {
      const deadline = Date.now() + 5000;
      while (!await predicate()) {
        if (Date.now() >= deadline) throw new Error(`等待失败：${label}`);
        await pause(15);
      }
    };
    let frame, owner;
    const run = code => win.webContents.executeJavaScript(code);
    const inner = code => frame.executeJavaScript(code);
    const monitor = window => window.webContents.on('console-message', details => {
      if (details.level === 'error') report.consoleErrors.push(details.message);
    });
    if (surface === 'widget') {
      const { createHydrationWindow } = require(path.join(root, 'lib/hydration-window'));
      const display = { workArea: { x: 0, y: 25, width: 1440, height: 875 } };
      // Exercise the real window owner while preventing every native show.
      // Its requested visibility is recorded separately from DOM selection.
      class HiddenWindow extends BrowserWindow {
        constructor(options) {
          super({ ...options, webPreferences: { ...options.webPreferences, backgroundThrottling: false } });
          monitor(this);
          this.showInactive = () => { report.ownerRequests.push('showInactive'); };
          const hide = this.hide.bind(this);
          this.hide = () => { report.ownerRequests.push('hide'); hide(); };
        }
      }
      owner = createHydrationWindow({ BrowserWindow: HiddenWindow,
        screen: { getPrimaryDisplay: () => display, getAllDisplays: () => [display] }, getState: state,
        onError: error => report.consoleErrors.push(error.message) });
      assert.equal(owner.show(), false, '关闭桌面卡片时主进程不创建窗口');
      assert.equal(owner.getWindow(), null);
      assert.equal(model.configure({ card: true }), true);
      owner.show(); win = owner.getWindow();
      // Do not execute JavaScript in the constructor's transient about:blank
      // renderer while the owner's sandboxed file navigation is starting.
      await new Promise(resolve => win.webContents.once('did-finish-load', resolve));
      frame = win.webContents.mainFrame;
    } else {
      win = new BrowserWindow({ width: 840, height: 1000, show: false,
        webPreferences: { preload: path.join(root, 'hydration-card-preload.js'), backgroundThrottling: false } });
      monitor(win);
      if (surface === 'embedded') {
        const host = path.join(app.getPath('userData'), 'preview-host.html');
        fs.writeFileSync(host, `<!doctype html><html lang="zh-CN" data-appearance="light"><head><meta charset="utf-8">
          <base href="${pathToFileURL(root + path.sep).href}"><title>喝水样式预览隔离验证</title>
          <link rel="stylesheet" href="global-settings.css"><link rel="stylesheet" href="ui-theme-purple.css"><link rel="stylesheet" href="global-hydration.css">
          <style>body{display:block;padding:0;margin:0;background:var(--canvas)}main{height:100vh;padding:20px;overflow:auto}iframe{display:block;width:100%;border:0}</style>
          <script src="global-hydration.js"></script></head><body><main><h1>喝水</h1>
          <div id="content"></div><div id="hydration-settings-content" hidden></div></main></body></html>`);
        await win.loadFile(host);
        await run(`window.section=createHydrationSettingsSection({api:{hydrationGet:()=>hydration.getState(),
          hydrationAction:(action,payload)=>hydration.action(action,payload),onHydrationState:fn=>hydration.onState(fn)},notify:()=>{},navigate:()=>{}});
          window.section.show();`);
        await until(() => Promise.resolve(win.webContents.mainFrame.frames.some(value => value.url.includes('/hydration-ui/panel.html'))), '设置内页加载');
        frame = win.webContents.mainFrame.frames.find(value => value.url.includes('/hydration-ui/panel.html'));
      } else {
        await win.loadFile(path.join(root, 'hydration-ui/panel.html'));
        frame = win.webContents.mainFrame;
      }
    }
    await until(() => inner('Boolean(window.HydrationUI?.getState()&&window.HydrationView&&document.querySelector("[data-style][aria-pressed=\\"true\\"]"))'), '真实页面脚本及初始状态');
    assert.deepEqual(report.actions, [], '首次打开设置或卡片不能自动configure');
    const settle = async () => {
      const expected = state();
      await until(() => inner(`(()=>{const state=window.HydrationUI.getState();return !window.HydrationUI.isBusy()&&
        state.style===${JSON.stringify(expected.style)}&&state.card===${expected.card}&&state.appearance===${JSON.stringify(expected.appearance)}&&
        state.nativeWidgetAvailable===${expected.nativeWidgetAvailable}&&state.color===${JSON.stringify(expected.color)}})()`), '状态及动作队列同步');
    };
    const push = async patch => {
      assert.equal(model.configure(patch), true);
      const unchangedAfterDelivery = fs.readFileSync(ledger);
      const actionsBeforeDelivery = report.actions.length;
      if (surface === 'embedded') await run(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
      if (owner) owner.sync(state()); else publish();
      await settle();
      assert.equal(report.actions.length, actionsBeforeDelivery, '接收状态不能自动configure');
      assert.deepEqual(fs.readFileSync(ledger), unchangedAfterDelivery, '接收状态不能写账本');
    };
    const snapshot = async label => {
      const expected = state();
      const value = await inner(`(()=>{const cards=[...document.querySelectorAll('.widget-stage .card')];
        const current=cards.find(card=>card.dataset.shape===${JSON.stringify(expected.style)}),rect=current.getBoundingClientRect();
        const cta=document.getElementById('show-widget');
        return {mode:document.body.dataset.mode,appearance:document.body.dataset.appearance,cardEnabled:window.HydrationUI.getState().card,
          selected:cards.filter(card=>card.classList.contains('is-selected')).map(card=>card.dataset.shape),
          amount:current.querySelector('.value').textContent,unit:current.querySelector('.unit').textContent,
          waterColor:current.dataset.waterColor,visibility:getComputedStyle(current).visibility,display:getComputedStyle(current).display,
          ariaHidden:current.getAttribute('aria-hidden'),inert:current.inert,width:rect.width,height:rect.height,
          otherCardsInactive:cards.filter(card=>card!==current).every(card=>card.inert&&card.getAttribute('aria-hidden')==='true'&&getComputedStyle(card).visibility==='hidden'),
          legacyCtaVisible:Boolean(cta&&!cta.hidden&&getComputedStyle(cta).display!=='none'),
          systemInfoHidden:document.getElementById('system-widget-info').hidden,
          switchChecked:document.getElementById('widget-toggle').getAttribute('aria-checked'),
          switchLabel:document.getElementById('widget-label').textContent.trim(),
          title:document.querySelector('.preview-section-header h2').textContent.trim()};})()`);
      const sample = { label, style: expected.style, nativeWidgetAvailable, ...value };
      report.samples.push(sample);
      sample.problems = [];
      if (JSON.stringify(value.selected) !== JSON.stringify([expected.style])) sample.problems.push('当前样式未保持唯一选中');
      if (value.visibility !== 'visible' || value.display === 'none' || value.inert || value.ariaHidden !== 'false') sample.problems.push('当前样式未可见或不可交互');
      if (!value.otherCardsInactive) sample.problems.push('其它样式未保持隐藏');
      if (value.legacyCtaVisible) sample.problems.push('旧显示小组件空框仍可见');
      assert.equal(value.amount, expected.style === 'panel' ? '1,250' : '1.25', '预览显示真实合成账本水量');
      assert.equal(value.unit, expected.style === 'panel' ? 'mL' : 'L');
      assert.equal(value.waterColor, expected.colors[expected.style]);
      assert.equal(value.appearance, appearance);
      assert.equal(value.cardEnabled, expected.card);
      assert.equal(value.switchChecked, String(expected.card));
      assert.equal(value.systemInfoHidden, !nativeWidgetAvailable, '系统小组件说明只受原生能力控制');
      assert(value.width > 100 && value.height > 100, '预览保留有效尺寸');
      assert.deepEqual(recordFields(saved()), originalRecords, '显隐、样式和水色不修改记录');
      assert.equal(win.isVisible(), false, '隔离窗口始终隐藏');
      return sample;
    };
    const click = async (selector, patch) => {
      const before = report.actions.length;
      await inner(`document.querySelector(${JSON.stringify(selector)}).click()`);
      await until(() => Promise.resolve(report.actions.length === before + 1), '一次点击产生一次明确配置');
      await settle();
      assert.deepEqual(report.actions.slice(before), [{ action: 'configure', payload: patch }]);
    };

    for (const theme of ['light', 'dark']) for (const available of [false, true]) {
      appearance = theme; nativeWidgetAvailable = available;
      for (const style of styles) {
        await push({ card: false, style });
        await snapshot('card-false-current-shape');
        if (owner) {
          assert.equal(report.ownerRequests.at(-1), 'hide', '关闭桌面卡片由主进程隐藏窗口');
          assert.equal(owner.show(), false, '关闭状态不能通过重显请求重新打开');
        }
      }
      if (evidence && available) {
        fs.mkdirSync(evidence, { recursive: true });
        fs.writeFileSync(path.join(evidence, `${surface}-${theme}-card-false.png`), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
      }
      // Preserve all baseline failure samples before exercising visible controls.
      if (report.samples.some(sample => sample.problems.length)) continue;
      if (owner) {
        const previousWindow = owner.getWindow();
        await push({ card: true, style: 'whale' });
        assert.equal(report.ownerRequests.at(-1), 'showInactive', '开启桌面卡片由主进程请求重显');
        assert.equal(owner.getWindow(), previousWindow, '显隐沿用原窗口');
        await snapshot('main-owner-card-true');
        assert.deepEqual(report.actions, [], '独立卡片的状态接收不写偏好');
        continue;
      }
      assert.equal(await inner('document.querySelector(".preview-section-header h2").textContent.trim()'), '样式预览');
      assert.match(await inner('document.getElementById("widget-label").textContent'), /App/i, '开关明确指向App卡片');
      await inner('document.querySelector("[data-settings-tab=\\"widget\\"]").click()');
      const beforeToggle = saved();
      await click('#widget-toggle', { card: true });
      assert.deepEqual({ ...saved(), card: beforeToggle.card }, beforeToggle, '打开只修改card偏好');
      await snapshot('explicit-card-on');
      await click('#widget-toggle', { card: false });
      assert.deepEqual(saved(), beforeToggle, '关闭只还原card偏好');
      await snapshot('explicit-card-off');
      await click('[data-style="glass"]', { style: 'glass' });
      await click('[data-settings-color="mint"]', { color: 'mint' });
      await snapshot('settings-color-while-card-off');
      await inner('document.querySelector(".card.is-selected .water-color-trigger").click()');
      assert.equal(await inner('document.querySelector(".card.is-selected .water-palette").hidden'), false, '关闭App卡片仍可打开预览水色');
      await click('.card.is-selected [data-palette="violet"]', { color: 'violet' });
      await snapshot('preview-color-while-card-off');
      await click('[data-style="panel"]', { style: 'panel' });
      await click('[data-settings-color="peach"]', { color: 'peach' });
      await snapshot('second-shape-color-while-card-off');
      await click('[data-style="glass"]', { style: 'glass' });
      assert.equal(model.view().colors.glass, 'violet', '切回样式保留各自水色');
      assert.equal(model.view().card, false, '切样式水色不打开App卡片');
      await snapshot('restore-shape-color-while-card-off');
      if (surface === 'embedded') {
        await run('document.getElementById("content").replaceChildren(window.section.commonSection());window.section.hide()');
        assert.match(await run('document.querySelector("[data-hydration-toggle=card]").getAttribute("aria-label")'), /App/i, '常用设置开关也明确指向App卡片');
        for (const card of [true, false]) {
          const before = report.actions.length;
          await run('document.querySelector("[data-hydration-toggle=card]").click()');
          await until(() => Promise.resolve(report.actions.length === before + 1 && model.view().card === card), '常用设置仅切App卡片');
          assert.deepEqual(report.actions.slice(before), [{ action: 'configure', payload: { card } }]);
        }
        const beforeReopen = report.actions.length;
        await run('window.section.show()'); await settle();
        await snapshot('reopen-settings-card-off');
        assert.equal(report.actions.length, beforeReopen, '重开设置不自动configure');
      }
    }
    const failures = report.samples.filter(sample => sample.problems.length);
    assert.equal(failures.length, 0, `${surface}: ${failures.length} 个显隐样本失败；首个 ${JSON.stringify(failures[0])}`);
    assert.deepEqual(report.consoleErrors, []);
    assert.deepEqual(report.modelErrors, []);
    report.passed = true;
    report.ledgerEntriesPreserved = saved().entries.length;
    saveReport();
    if (owner) owner.destroy(); else win.destroy();
    process.stdout.write(`HYDRATION_PREVIEW_VISIBILITY_OK surface=${surface} samples=${report.samples.length}\n`);
    app.exit(0);
  }).catch(error => {
    report.error = error.stack;
    saveReport();
    process.stderr.write(error.stack + '\n');
    if (win && !win.isDestroyed()) win.destroy();
    app.exit(1);
  });
} else {
  const test = require('node:test');
  const { spawn } = require('node:child_process');
  for (const surface of ['panel', 'embedded', 'widget']) {
    test(`Hydration ${surface}: App card visibility stays separate from style preview and records`, { timeout: 45000 }, async t => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), `qiuqiu-hydration-preview-${surface}-`));
      t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
      const env = { ...process.env, PET_HYDRATION_PREVIEW_DATA: directory, PET_HYDRATION_PREVIEW_SURFACE: surface };
      delete env.ELECTRON_RUN_AS_NODE;
      const result = await new Promise((resolve, reject) => {
        const child = spawn(require('electron'), [__filename, '--hydration-preview-visibility-child'], { env });
        let log = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error(`Preview DOM timeout\n${log}`)); }, 40000);
        child.stdout.on('data', data => { log += data; }); child.stderr.on('data', data => { log += data; });
        child.on('error', error => { clearTimeout(timer); reject(error); });
        child.on('exit', code => { clearTimeout(timer); resolve({ code, log }); });
      });
      assert.equal(result.code, 0, result.log);
      assert.match(result.log, new RegExp(`HYDRATION_PREVIEW_VISIBILITY_OK surface=${surface}`));
    });
  }
}
