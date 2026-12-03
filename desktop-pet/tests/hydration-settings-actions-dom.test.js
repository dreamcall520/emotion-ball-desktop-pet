'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

if (process.versions.electron && process.argv.includes('--hydration-settings-actions-child')) {
  const { app, BrowserWindow, session } = require('electron');
  const checkpoint = label => {
    if (process.env.PET_HYDRATION_ACTIONS_DIAGNOSTICS === '1') process.stderr.write(`[hydration-actions checkpoint] ${label}\n`);
  };
  checkpoint('child-start');
  app.setPath('userData', process.env.PET_HYDRATION_ACTIONS_DATA);
  app.setActivationPolicy('accessory');
  app.on('window-all-closed', () => {});

  app.whenReady().then(async () => {
    checkpoint('ready');
    const sourceRoot = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
    const root = path.join(sourceRoot, 'desktop-pet');
    const errors = [];
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, done) => done({ cancel: true }));
    const host = path.join(app.getPath('userData'), 'settings-host.html');
    fs.writeFileSync(host, `<!doctype html><html data-appearance="light"><head><meta charset="utf-8">
      <base href="${pathToFileURL(root + path.sep).href}"><title>喝水记录管理隔离检查</title>
      <link rel="stylesheet" href="global-settings.css"><link rel="stylesheet" href="ui-theme-purple.css"><link rel="stylesheet" href="global-hydration.css">
      <style>body{display:block;padding:0;margin:0;background:var(--canvas)}main{height:100vh;overflow:auto;padding:20px}iframe{display:block;width:100%;border:0}</style>
      <script src="global-hydration.js"></script></head><body><main><header><h1>喝水</h1><span class="description">设置中心</span></header><div id="content"></div><div id="hydration-settings-content" hidden></div></main></body></html>`);
    const win = new BrowserWindow({ width: 840, height: 1040, show: false, webPreferences: { backgroundThrottling: false } });
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    const trace = async (scope, execute, code) => {
      const label = `${scope}: ${code.replace(/\s+/g, ' ').slice(0, 100)}`;
      checkpoint(`start ${label}`);
      const result = await execute(code);
      checkpoint(`done ${label}`);
      return result;
    };
    const run = code => trace('host-js', value => win.webContents.executeJavaScript(value), code);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async (predicate, label) => {
      checkpoint(`wait ${label}`);
      const deadline = Date.now() + 5000;
      while (!await predicate()) {
        if (Date.now() >= deadline) throw new Error(`等待失败：${label}`);
        await pause(20);
      }
      checkpoint(`settled ${label}`);
    };
    const fixture = (total, lastId = total ? 'last-cup' : null, patch = {}) => {
      const day = '2026-12-01';
      const entries = total ? [{ id: lastId || 'fixture-cup', day, at: '2026-12-01T03:00:00.000Z', time: '11:00', ml: total }] : [];
      return { day, total, count: entries.length, lastId, cup: 250, goal: 2000, interval: 60, reminders: false,
        card: true, cardSize: 'small', style: 'panel', styleLabel: '整卡水面', color: 'original',
        colors: { panel: 'original', ball: 'original', drop: 'original', glass: 'original', whale: 'original', sprout: 'original' },
        readError: false, appearance: 'light', bubblesEnabled: true, days: [{ date: day, goal: 2000, total, entries }], ...patch };
    };
    checkpoint('load-file:start');
    await win.loadFile(host);
    checkpoint('load-file:done');
    await run(`window.testState=${JSON.stringify(fixture(0))}; window.calls=[]; window.notifications=[]; window.confirmationReplies=[];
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
          onHydrationState: callback => { window.pushState=state=>{window.testState=state;callback(state)};return ()=>{window.stateUnsubscribed=true}; },
          onHydrationConfirmation: callback => { window.deliverConfirmation=callback;return ()=>{window.confirmationUnsubscribed=true}; },
          hydrationConfirmReply: (id,confirmed) => { window.confirmationReplies.push({id,confirmed});return Promise.resolve(); }
        }, notify: message=>window.notifications.push(message), navigate: ()=>{}
      });window.section.show();`);
    await until(() => Promise.resolve(win.webContents.mainFrame.frames.some(frame => frame.url.includes('/hydration-ui/panel.html'))), '喝水内页加载');
    const frame = win.webContents.mainFrame.frames.find(value => value.url.includes('/hydration-ui/panel.html'));
    const inner = code => trace('frame-js', value => frame.executeJavaScript(value), code);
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
    const confirmationPacket = (id, kind = 'undo', large = false) => ({ type: 'open', id, kind,
      title: kind === 'undo' ? '撤销上一杯' : '清空今日记录',
      description: kind === 'undo' ? '将移除上一杯的饮水记录。' : '将移除今天的全部饮水记录。',
      details: kind === 'undo' ? [{ label: '记录时间', value: '今天 11:12' }, { label: '撤销杯量', value: large ? '12,345 mL' : '250 mL' }]
        : [{ label: '记录日期', value: '12月1日' }, { label: '记录数量', value: large ? '1,234 条' : '4 条' }],
      change: { label: '今日总量', before: large ? '1,234,567 mL' : '1,000 mL', after: kind === 'undo' ? large ? '1,222,222 mL' : '750 mL' : '0 mL' },
      note: kind === 'undo' ? '其他饮水记录和喝水设置将保留。' : '历史饮水记录和喝水设置将保留。',
      confirmLabel: kind === 'undo' ? '确认撤销' : '确认清空'
    });
    const deliver = packet => run(`window.deliverConfirmation(${JSON.stringify(packet)})`);
    const dialogOpen = () => run('Boolean(document.querySelector(".hydration-confirmation:modal"))');
    const openConfirmation = async packet => {
      await deliver(packet);
      await until(dialogOpen, '父页面玻璃确认弹窗');
    };
    const available = () => inner('[...document.querySelectorAll("[data-record-action]")].every(button=>!button.disabled)');
    const evidence = process.env.PET_HYDRATION_ACTIONS_EVIDENCE;
    if (evidence) fs.mkdirSync(evidence, { recursive: true });
    const geometries = [];
    const confirmationGeometries = [];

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

    // The settings parent owns the modal; its contents come only from the
    // supplied packet. No real profile, native prompt or second action is used.
    await run('window.confirm=()=>{throw new Error("不应调用系统确认")};window.notifications=[]');
    await inner('window.HydrationUI.notice("")');
    for (const width of [840, 480, 320]) {
      win.setContentSize(width, width === 320 ? 620 : 800);
      await until(() => run(`innerWidth===${width}`), '确认弹窗窗口尺寸更新');
      for (const mode of ['light', 'dark']) {
        await run(`document.documentElement.dataset.appearance=${JSON.stringify(mode)}`);
        for (const kind of ['undo', 'clear']) {
          const packet = confirmationPacket(`layout-${width}-${mode}-${kind}`, kind, width === 320);
          await openConfirmation(packet);
          const geometry = await run(`(()=>{
            const dialog=document.querySelector('.hydration-confirmation'), rect=node=>node.getBoundingClientRect().toJSON();
            const lines=node=>{const range=document.createRange();range.selectNodeContents(node);return range.getClientRects().length};
            return {width:innerWidth,height:innerHeight,rect:rect(dialog),scrollWidth:dialog.scrollWidth,clientWidth:dialog.clientWidth,
              parentOwned:dialog.parentElement===document.body,defaultCancel:document.activeElement.matches('.hydration-confirmation-cancel'),
              appearance:document.documentElement.dataset.appearance,backdropBlur:getComputedStyle(dialog,'::backdrop').backdropFilter,
              amounts:[...dialog.querySelectorAll('.hydration-confirmation-amount')].map(node=>({text:node.textContent,lines:lines(node),rect:rect(node)})),
              buttons:[...dialog.querySelectorAll('button')].map(node=>({text:node.textContent,lines:lines(node),rect:rect(node)})),
              details:[...dialog.querySelectorAll('dd')].map(node=>({text:node.textContent,lines:lines(node),rect:rect(node)})),
              title:dialog.querySelector('h2').textContent,description:dialog.querySelector('.hydration-confirmation-description').textContent};
          })()`);
          assert.equal(geometry.parentOwned, true, '弹窗属于设置中心父页面');
          assert.equal(await inner('document.querySelectorAll("dialog").length'), 0, 'iframe没有局部确认弹窗');
          assert.equal(geometry.defaultCancel, true, '取消默认聚焦');
          assert.match(geometry.backdropBlur, /blur/);
          assert.equal(geometry.title, packet.title);
          assert.equal(geometry.description, packet.description);
          assert(geometry.rect.width <= 420 && geometry.rect.left >= 15 && geometry.rect.right <= geometry.width - 15, `弹窗宽度和边距符合限制：${JSON.stringify(geometry.rect)} / ${geometry.width}`);
          assert(geometry.rect.top >= 15 && geometry.rect.bottom <= geometry.height - 15, '小窗口中完整显示');
          assert.equal(geometry.scrollWidth, geometry.clientWidth, '弹窗无横向溢出');
          for (const item of [...geometry.amounts, ...geometry.buttons, ...geometry.details]) {
            assert.equal(item.lines, 1, `${item.text}不拆字、不拆数字与单位`);
            assert(item.rect.left >= geometry.rect.left && item.rect.right <= geometry.rect.right, `${item.text}在弹窗内`);
          }
          const [cancel, confirm] = geometry.buttons;
          assert(cancel.rect.right + 6 <= confirm.rect.left || cancel.rect.bottom <= confirm.rect.top, '按钮保留间距或整项换行');
          if (width === 320 && kind === 'undo') assert(geometry.amounts[1].rect.top > geometry.amounts[0].rect.bottom, '大数字在窄窗口整项换行');
          confirmationGeometries.push({ width, mode, kind, large: width === 320, ...geometry });
          if (evidence && width !== 480) fs.writeFileSync(path.join(evidence, `confirmation-${kind}-${width}-${mode}.png`), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
          const replies = await run('window.confirmationReplies.length');
          await deliver({ type: 'close', id: packet.id });
          await until(async () => !await dialogOpen(), '主进程关闭弹窗');
          assert.equal(await run('window.confirmationReplies.length'), replies, '主进程close不再次回复');
        }
      }
    }

    win.setContentSize(840, 800);
    await until(() => run('innerWidth===840'), '键盘检查窗口尺寸更新');
    await push(fixture(500));
    await inner('document.querySelector("#undo-last-cup").focus();document.querySelector("#undo-last-cup").click()');
    await until(() => run('Boolean(window.resolveConfirmation)'), '玻璃弹窗的原动作等待');
    const actionCount = await run('window.calls.length');
    await openConfirmation(confirmationPacket('keyboard-cancel'));
    await deliver(confirmationPacket('keyboard-cancel'));
    assert.equal(await run('document.querySelectorAll(".hydration-confirmation").length'), 1, '重复open同token不创建第二个弹窗');
    await run('document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"Tab",bubbles:true,cancelable:true}))');
    assert.equal(await run('document.activeElement.matches(".hydration-confirmation-confirm")'), true);
    await run('document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"Tab",bubbles:true,cancelable:true}))');
    assert.equal(await run('document.activeElement.matches(".hydration-confirmation-cancel")'), true, 'Tab焦点循环不离开弹窗');
    await run('document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"Tab",shiftKey:true,bubbles:true,cancelable:true}))');
    assert.equal(await run('document.activeElement.matches(".hydration-confirmation-confirm")'), true, 'Shift+Tab受限在弹窗内');
    await run('document.documentElement.dataset.appearance="light"');
    const lightBackground = await run('getComputedStyle(document.querySelector(".hydration-confirmation")).backgroundImage');
    await run('document.documentElement.dataset.appearance="dark";window.section.hide();window.section.show()');
    assert.equal(await dialogOpen(), true, '同轮重新渲染和主题切换不关闭确认');
    assert.notEqual(await run('getComputedStyle(document.querySelector(".hydration-confirmation")).backgroundImage'), lightBackground, '打开时动态跟随深色主题');
    await deliver({ type: 'close', id: 'wrong-token' });
    assert.equal(await dialogOpen(), true, '过期close不关闭本次弹窗');
    const beforeEscape = await run('window.confirmationReplies.length');
    await run('document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}))');
    await until(async () => !await dialogOpen(), 'Escape取消');
    assert.deepEqual(await run('window.confirmationReplies.slice(-1)'), [{ id: 'keyboard-cancel', confirmed: false }]);
    assert.equal(await run('window.confirmationReplies.length'), beforeEscape + 1);
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(500) });
    await until(() => inner('document.activeElement.id==="undo-last-cup"'), '取消后回到触发按钮');
    assert.equal(await run('window.calls.length'), actionCount, '确认取消不另发任何action');
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true);
    assert.deepEqual(await run('window.notifications'), [], 'Escape取消静默');

    await click('#undo-last-cup');
    await until(() => run('Boolean(window.resolveConfirmation)'), '确认按钮检查');
    await openConfirmation(confirmationPacket('confirm-once'));
    const beforeConfirm = await run('window.confirmationReplies.length');
    const beforeConfirmActions = await run('window.calls.length');
    await run('(()=>{const button=document.querySelector(".hydration-confirmation-confirm");button.click();button.click()})()');
    await pause(20);
    assert.equal(await dialogOpen(), false);
    assert.equal(await run('window.confirmationReplies.length'), beforeConfirm + 1, '重复确认只回传一次');
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'confirm-once', confirmed: true });
    assert.equal(await run('window.calls.length'), beforeConfirmActions, '确认只reply本次token，不重新执行action');
    await settleConfirmation({ ok: true, state: fixture(250, 'remaining-cup') });

    await inner('window.HydrationUI.notice("")');
    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '取消按钮检查');
    await openConfirmation(confirmationPacket('cancel-once', 'clear'));
    const beforeCancel = await run('window.confirmationReplies.length');
    await run('(()=>{const button=document.querySelector(".hydration-confirmation-cancel");button.click();button.click()})()');
    await pause(20);
    assert.equal(await run('window.confirmationReplies.length'), beforeCancel + 1, '重复取消只回传一次');
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'cancel-once', confirmed: false });
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(250) });
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true);
    assert.deepEqual(await run('window.notifications'), [], '按钮取消静默');

    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), 'dialog.close检查');
    await openConfirmation(confirmationPacket('native-close', 'clear'));
    const beforeClose = await run('window.confirmationReplies.length');
    await run('document.querySelector(".hydration-confirmation").close()');
    await until(() => run(`window.confirmationReplies.length===${beforeClose + 1}`), 'DOM close回复取消');
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'native-close', confirmed: false });
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(250) });

    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '外侧取消检查');
    await openConfirmation(confirmationPacket('backdrop-cancel', 'clear'));
    await run('(()=>{const dialog=document.querySelector(".hydration-confirmation"),bounds=dialog.getBoundingClientRect();dialog.dispatchEvent(new MouseEvent("click",{clientX:bounds.left+3,clientY:bounds.top+3,bubbles:true}))})()');
    assert.equal(await dialogOpen(), true, '弹窗自身留白不当成外侧');
    const beforeBackdrop = await run('window.confirmationReplies.length');
    await run('(()=>{const dialog=document.querySelector(".hydration-confirmation"),bounds=dialog.getBoundingClientRect();dialog.dispatchEvent(new MouseEvent("click",{clientX:bounds.left-2,clientY:bounds.top-2,bubbles:true}))})()');
    assert.equal(await dialogOpen(), false, '点击外侧关闭弹窗');
    assert.equal(await run('window.confirmationReplies.length'), beforeBackdrop + 1);
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'backdrop-cancel', confirmed: false });
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(250) });

    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '离开喝水页检查');
    await openConfirmation(confirmationPacket('leave-section', 'clear'));
    await run('window.section.hide()');
    await until(async () => !await dialogOpen(), '离开喝水页取消');
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'leave-section', confirmed: false });
    await settleConfirmation({ ok: false, cancelled: true, state: fixture(250) });
    await deliver(confirmationPacket('hidden-section', 'clear'));
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'hidden-section', confirmed: false }, '隐藏页面不打开弹窗');
    await run('window.section.show()');
    const unsafe = { ...confirmationPacket('literal-content'), title: '<img src=x onerror=alert(1)>',
      description: '<script>throw 1</script>', details: [{ label: '<b>记录</b>', value: '<i>250 mL</i>' }], note: '<a href=x>保留</a>' };
    await openConfirmation(unsafe);
    assert.equal(await run('document.querySelector(".hydration-confirmation h2").textContent'), unsafe.title);
    assert.equal(await run('document.querySelectorAll(".hydration-confirmation img,.hydration-confirmation script,.hydration-confirmation b,.hydration-confirmation i,.hydration-confirmation a").length'), 0, 'packet字符串只作为文本');
    await deliver({ type: 'close', id: unsafe.id });

    await inner('window.HydrationUI.notice("")');
    await click('#clear-today-records');
    await until(() => run('Boolean(window.resolveConfirmation)'), '卸载前的待确认请求');
    await openConfirmation(confirmationPacket('pagehide-cancel', 'clear'));
    await inner('window.dispatchEvent(new PageTransitionEvent("pagehide"))');
    await until(() => inner('!window.HydrationUI.isBusy()'), 'pagehide释放待确认请求');
    assert.equal(await inner('document.querySelector("#settings-toast").hidden'), true, '页面卸载不显示失败提示');
    const beforePagehide = await run('window.confirmationReplies.length');
    await run('window.dispatchEvent(new PageTransitionEvent("pagehide"));window.dispatchEvent(new PageTransitionEvent("pagehide"))');
    assert.equal(await dialogOpen(), false);
    assert.equal(await run('window.confirmationReplies.length'), beforePagehide + 1, '父页面卸载只取消一次');
    assert.deepEqual(await run('window.confirmationReplies.at(-1)'), { id: 'pagehide-cancel', confirmed: false });
    assert.equal(await run('window.stateUnsubscribed&&window.confirmationUnsubscribed'), true, '卸载取消两个订阅');
    assert.deepEqual(await run('window.notifications'), [], '离开页面、close与卸载继续静默');
    assert.deepEqual(errors, [], '完整DOM交互无控制台错误');
    assert.equal(win.isVisible(), false, '所有检查窗口始终隐藏');
    checkpoint('all-assertions-complete');
    if (evidence) fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify({ passed: true, sourceRoot, isolatedSyntheticState: true, hiddenWindow: true,
      normalQuickUndo: true, cancellationSilent: true, confirmationWaitMs: 15200, pagehideSettled: true, parentModal: true,
      defaultCancel: true, focusTrap: true, focusRestored: true, replyOnce: true, backdropCancel: true, mainCloseDoesNotReply: true,
      noSecondAction: true, literalPacketText: true, dynamicAppearance: true, consoleErrors: errors, geometries, confirmationGeometries }, null, 2));
    checkpoint('window-destroy:start');
    win.destroy();
    checkpoint('window-destroy:done');
    process.stdout.write('PET_HYDRATION_SETTINGS_ACTIONS_OK\n');
    checkpoint('app-exit:requested');
    app.exit(0);
  }).catch(error => { process.stderr.write(error.stack + '\n'); app.exit(1); });
} else {
  const test = require('node:test');
  const runElectronFixture = require('./helpers/run-electron-fixture');
  test('喝水设置确认入口在嵌入桥中等待、父页面玻璃确认、取消静默、状态同步及浅深窄宽布局', { timeout: 90000 }, async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-actions-'));
    let outputPromise;
    t.after(async () => {
      await outputPromise?.catch(() => {});
      fs.rmSync(directory, { recursive: true, force: true });
    });
    const env = { ...process.env, PET_HYDRATION_ACTIONS_DATA: directory }; delete env.ELECTRON_RUN_AS_NODE;
    outputPromise = runElectronFixture({
      executable: require('electron'), args: [__filename, '--hydration-settings-actions-child'], env,
      timeoutMs: 85000, timeoutMessage: '隔离DOM检查超时', signal: t.signal,
      successMarker: 'PET_HYDRATION_SETTINGS_ACTIONS_OK', verifiedExitGraceMs: 500
    });
    const result = await outputPromise;
    if (result.cleanupForced) process.stderr.write('Hydration settings DOM assertions passed; reaped the fixture after Electron shutdown stalled.\n');
    assert.match(result.output, /PET_HYDRATION_SETTINGS_ACTIONS_OK/);
  });
}
