'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

if (process.versions.electron && process.argv.includes('--hydration-settings-actions-child')) {
  const { app, BrowserWindow, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_ACTIONS_DATA);
  app.setActivationPolicy('accessory');
  app.on('window-all-closed', () => {});

  app.whenReady().then(async () => {
    const sourceRoot = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
    const root = path.join(sourceRoot, 'desktop-pet');
    const errors = [];
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, done) => done({ cancel: true }));
    const host = path.join(app.getPath('userData'), 'settings-host.html');
    fs.writeFileSync(host, `<!doctype html><html data-appearance="light"><head><meta charset="utf-8">
      <base href="${pathToFileURL(root + path.sep).href}"><title>喝水记录管理隔离检查</title>
      <style>*{box-sizing:border-box}body{margin:0;background:#edf2fa}main{height:100vh;overflow:auto;padding:20px}iframe{display:block;width:100%;border:0}</style>
      <script src="global-hydration.js"></script></head><body><main><div id="content"></div><div id="hydration-settings-content" hidden></div></main></body></html>`);
    const win = new BrowserWindow({ width: 840, height: 1040, show: false, webPreferences: { backgroundThrottling: false } });
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    const run = code => win.webContents.executeJavaScript(code);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async (predicate, label) => {
      const deadline = Date.now() + 5000;
      while (!await predicate()) {
        if (Date.now() >= deadline) throw new Error(`等待失败：${label}`);
        await pause(20);
      }
    };
    const fixture = (total, lastId = total ? 'last-cup' : null, patch = {}) => {
      const day = '2026-12-01';
      const entries = total ? [{ id: lastId || 'fixture-cup', day, at: '2026-12-01T03:00:00.000Z', time: '11:00', ml: total }] : [];
      return { day, total, count: entries.length, lastId, cup: 250, goal: 2000, interval: 60, reminders: false,
        card: true, cardSize: 'small', style: 'panel', styleLabel: '整卡水面', color: 'original',
        colors: { panel: 'original', ball: 'original', drop: 'original', glass: 'original', whale: 'original', sprout: 'original' },
        readError: false, appearance: 'light', bubblesEnabled: true, days: [{ date: day, goal: 2000, total, entries }], ...patch };
    };
    await win.loadFile(host);
    await run(`window.testState=${JSON.stringify(fixture(0))}; window.calls=[]; window.notifications=[];
      window.section=createHydrationSettingsSection({
        api: {
          hydrationGet: async () => window.testState,
          hydrationAction: (action,payload) => {
            window.calls.push({action,payload});
            if (['undo-confirm','clear-today'].includes(action)) return new Promise(resolve => {
              window.resolveConfirmation = result => { window.resolveConfirmation=null; resolve(result); };
            });
            return Promise.resolve({ok:true,state:window.testState});
          },
          onHydrationState: callback => { window.pushState=state=>{window.testState=state;callback(state)};return ()=>{}; }
        }, notify: message=>window.notifications.push(message), navigate: ()=>{}
      });window.section.show();`);
    await until(() => Promise.resolve(win.webContents.mainFrame.frames.some(frame => frame.url.includes('/hydration-ui/panel.html'))), '喝水内页加载');
    const frame = win.webContents.mainFrame.frames.find(value => value.url.includes('/hydration-ui/panel.html'));
    const inner = code => frame.executeJavaScript(code);
    await until(() => inner('Boolean(window.HydrationUI?.getState())'), '真实嵌入桥读取状态');
    assert.match(frame.url, /\/hydration-ui\/panel\.html\?embed=1$/);
    assert.equal(await inner('document.title'), '喝水设置');
    assert.equal(await inner('document.querySelectorAll("[data-record-action]").length'), 2);
    assert.equal(await inner('[...document.querySelectorAll("[data-record-action]")].every(button=>button.disabled&&button.getBoundingClientRect().height>0)'), true, '空日按钮常驻且禁用');
    const push = async state => {
      await run(`window.pushState(${JSON.stringify(state)})`);
      await until(() => inner(`window.HydrationUI.getState().total===${state.total}&&window.HydrationUI.getState().lastId===${JSON.stringify(state.lastId)}&&window.HydrationUI.getState().readError===${state.readError}`), '更新同步');
    };
    const click = async selector => inner(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const settleConfirmation = async result => {
      await run(`window.resolveConfirmation(${JSON.stringify(result)})`);
      await until(() => inner('!window.HydrationUI.isBusy()'), '确认结果回传');
    };
    const available = () => inner('[...document.querySelectorAll("[data-record-action]")].every(button=>!button.disabled)');
    const evidence = process.env.PET_HYDRATION_ACTIONS_EVIDENCE;
    if (evidence) fs.mkdirSync(evidence, { recursive: true });
    const geometries = [];

    await push(fixture(500));
    assert.equal(await available(), true, '有记录时两个入口可用');
    for (const width of [840, 640, 480]) {
      win.setSize(width, 1040);
      for (const mode of ['light', 'dark']) {
        await run(`document.documentElement.dataset.appearance=${JSON.stringify(mode)}`);
        await until(() => inner(`document.body.dataset.appearance===${JSON.stringify(mode)}`), '主题同步');
        await pause(60);
        const geometry = await inner(`(()=>{
          const rect=node=>node.getBoundingClientRect().toJSON();
          const group=document.querySelector('.record-actions'),column=document.querySelector('.widget-column');
          return {width:innerWidth,horizontal:document.documentElement.scrollWidth<=innerWidth,
            group:rect(group),column:rect(column),card:rect(document.querySelector('.card.is-selected')),
            buttons:[...group.querySelectorAll('button')].map(button=>{
              const range=document.createRange();range.selectNodeContents(button);
              return {text:button.textContent,rect:rect(button),lines:range.getClientRects().length};
            })};
        })()`);
        assert.equal(geometry.horizontal, true, `${width}/${mode} 无水平溢出`);
        assert(geometry.group.top >= geometry.card.bottom + 10, '新入口位于预览下方');
        for (const button of geometry.buttons) {
          assert.equal(button.lines, 1, '按钮文字不拆行');
          assert(button.rect.left >= geometry.column.left && button.rect.right <= geometry.column.right, '按钮留在左预览列');
        }
        assert(geometry.buttons[0].rect.right + 6 <= geometry.buttons[1].rect.left, '按钮之间保留清楚间距');
        geometries.push({ width, mode, ...geometry });
        if (evidence && width !== 640) fs.writeFileSync(path.join(evidence, `settings-actions-${width}-${mode}.png`), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
      }
    }

    // Existing quick undo remains direct; only the new settings entries request confirmation.
    await until(() => inner('!window.HydrationUI.isBusy()'), '布局检查后的页面空闲');
    await click('#widget-menu-toggle');
    await click('[data-menu-action="undo"]');
    await until(() => run('window.calls.length===1'), '旧快捷撤销');
    assert.equal(await run('window.calls[0].action'), 'undo', JSON.stringify(await run('window.calls')));
    await until(() => inner('!window.HydrationUI.isBusy()'), '旧快捷撤销完成');
    await inner(`window.confirm=()=>{throw new Error('设置内页不应另弹确认')};window.recordTimers=[];
      const nativeSetTimeout=window.setTimeout;window.setTimeout=(callback,delay,...args)=>{window.recordTimers.push(delay);return nativeSetTimeout(callback,delay,...args)};`);
    await inner('document.querySelector("#undo-last-cup").click();document.querySelector("#undo-last-cup").click();document.querySelector("#clear-today-records").click()');
    await until(() => run('Boolean(window.resolveConfirmation)'), '撤销确认请求');
    assert.equal(await run('window.calls.length'), 2, '忙碌及同轮重复点击只发出一次请求');
    assert.equal(await run('window.calls.at(-1).action'), 'undo-confirm');
    assert.equal(await inner('[...document.querySelectorAll("[data-record-action],.card.is-selected .add")].every(button=>button.disabled)'), true, '等待确认禁用记录入口');
    assert.equal(await inner('window.recordTimers.includes(15000)'), false, '撤销确认不使用普通保存的15秒超时');
    await pause(15200);
    assert.equal(await inner('window.HydrationUI.isBusy()'), true, '超过15秒仍等待用户确认');
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true, '等待确认不误报保存失败');
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(500) });
    assert.equal(await available(), true);
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true, '取消撤销不报错');
    assert.deepEqual(await run('window.notifications'), [], '父页面也不提示取消失败');

    await click('#undo-last-cup');
    await until(() => run('Boolean(window.resolveConfirmation)'), '再次撤销');
    await settleConfirmation({ ok: true, state: fixture(250, 'remaining-cup') });
    assert.equal(await inner('window.HydrationUI.getState().total'), 250);
    assert.equal(await inner('document.querySelector("#settings-toast").textContent'), '已撤销上一杯');
    await push(fixture(250, null));
    assert.equal(await inner('document.querySelector("#undo-last-cup").disabled&&!document.querySelector("#clear-today-records").disabled'), true, '撤销依赖lastId，清空依赖当日总量');

    await inner('window.HydrationUI.notice("");window.recordTimers=[]');
    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '清空确认请求');
    assert.equal(await run('window.calls.at(-1).action'), 'clear-today');
    assert.equal(await inner('window.recordTimers.includes(15000)'), false, '清空确认也等待主进程结果');
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(250, null) });
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true, '取消清空不提示失败');
    assert.deepEqual(await run('window.notifications'), []);

    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '失败结果检查');
    await settleConfirmation({ ok: false, error: '测试存储失败', state: fixture(250, null) });
    assert.equal(await inner('document.querySelector("#settings-toast").textContent'), '测试存储失败');
    assert.deepEqual(await run('window.notifications'), ['测试存储失败'], '真实失败继续提示');
    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '成功结果检查');
    await settleConfirmation({ ok: true, state: fixture(0) });
    assert.equal(await inner('[...document.querySelectorAll("[data-record-action]")].every(button=>button.disabled)'), true, '清空后禁用两个入口');
    assert.equal(await inner('document.querySelector("#settings-toast").textContent'), '已清空今日记录');

    await push(fixture(500, 'last-cup', { readError: true }));
    assert.equal(await inner('[...document.querySelectorAll("[data-record-action]")].every(button=>button.disabled)'), true, '读取失败时禁止操作');
    await push(fixture(500));
    assert.equal(await available(), true, '外部更新后恢复入口');
    assert.equal(await inner('(()=>{document.body.dataset.mode="widget";const hidden=document.querySelector(".record-actions").getBoundingClientRect().height===0;document.body.dataset.mode="panel";return hidden})()'), true, '浮动卡片模式不显示设置管理按钮');

    await inner('window.HydrationUI.notice("")');
    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '卸载前的待确认请求');
    await inner('window.dispatchEvent(new PageTransitionEvent("pagehide"))');
    await until(() => inner('!window.HydrationUI.isBusy()'), 'pagehide释放待确认请求');
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true, '页面卸载不显示失败提示');
    assert.deepEqual(errors, [], '完整DOM交互无控制台错误');
    assert.equal(win.isVisible(), false, '所有检查窗口始终隐藏');
    if (evidence) fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify({ passed: true, sourceRoot, isolatedSyntheticState: true, hiddenWindow: true,
      normalQuickUndo: true, cancellationSilent: true, confirmationWaitMs: 15200, pagehideSettled: true, consoleErrors: errors, geometries }, null, 2));
    win.destroy();
    process.stdout.write('PET_HYDRATION_SETTINGS_ACTIONS_OK\n');
    app.exit(0);
  }).catch(error => { process.stderr.write(error.stack + '\n'); app.exit(1); });
} else {
  const test = require('node:test');
  const { spawn } = require('node:child_process');
  test('喝水设置确认入口在嵌入桥中等待、取消静默、状态同步及浅深窄宽布局', { timeout: 60000 }, async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-actions-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    const env = { ...process.env, PET_HYDRATION_ACTIONS_DATA: directory }; delete env.ELECTRON_RUN_AS_NODE;
    const output = await new Promise((resolve, reject) => {
      const child = spawn(require('electron'), [__filename, '--hydration-settings-actions-child'], { env });
      let log = '';
      const timeout = setTimeout(() => { child.kill(); reject(new Error(`隔离DOM检查超时\n${log}`)); }, 55000);
      child.stdout.on('data', data => { log += data; });
      child.stderr.on('data', data => { log += data; });
      child.on('error', error => { clearTimeout(timeout); reject(error); });
      child.on('exit', code => { clearTimeout(timeout); code === 0 ? resolve(log) : reject(new Error(log)); });
    });
    assert.match(output, /PET_HYDRATION_SETTINGS_ACTIONS_OK/);
  });
}
