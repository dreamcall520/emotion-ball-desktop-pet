'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

if (process.versions.electron && process.argv.includes('--hydration-layout-child')) {
  const { app, BrowserWindow, ipcMain, screen } = require('electron');
    const runtime = process.env.PET_HYDRATION_LAYOUT_APP
      ? path.join(process.env.PET_HYDRATION_LAYOUT_APP, 'Contents/Resources/app.asar/desktop-pet/lib')
      : path.resolve(__dirname, '../lib');
    const { createHydration, CARD_SIZES, CARD_STYLES } = require(path.join(runtime, 'hydration'));
    const { createHydrationWindow } = require(path.join(runtime, 'hydration-window'));
  app.whenReady().then(async () => {
    let controller, appearance = 'light';
    const tracker = createHydration(path.join(app.getPath('userData'), 'hydration.json'), {
      initialCard: true, onChange() { controller?.sync(); }
    });
    const getState = () => ({ ...tracker.view(), days: tracker.history(30), appearance });
    // Keep this isolated DOM/geometry check off the user's desktop.
    class TestWindow extends BrowserWindow { showInactive() {} isVisible() { return true; } focus() {} }
    controller = createHydrationWindow({ BrowserWindow: TestWindow, screen, getState });
    ipcMain.handle('hydration:get-state', event => controller.from(event, false) ? getState() : null);
    ipcMain.handle('hydration:action', (event, action, patch) => {
      assert(controller.from(event, false));
      const ok = action === 'configure' ? tracker.configure(patch) : action === 'add' ? Boolean(tracker.add()) : false;
      return { ok, state: getState() };
    });
    ipcMain.on('hydration:menu-visible', (event, visible) => { if (controller.from(event)) controller.setMenuVisible(visible); });
    controller.show();
    const win = controller.getWindow(), errors = [];
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    const run = code => win.webContents.executeJavaScript(code);
    const settle = () => new Promise(resolve => setTimeout(resolve, 45));
    const wait = async predicate => {
      for (let attempt = 0; attempt < 100; attempt++) { if (await predicate()) return; await settle(); }
      throw new Error('喝水布局状态等待超时');
    };
    for (let attempts = 0; attempts < 100 && !await run('Boolean(window.HydrationUI?.getState())').catch(() => false); attempts++) await settle();
    assert(await run('Boolean(window.HydrationUI?.getState())'), '真实preload完成读取');
    assert.equal(tracker.view().cardSize, 'small');
    assert(await run("!document.querySelector('.card.is-selected .water-empty-state').hidden"), '零值显示第一杯提示，仍是0mL');
    const emptyBefore = tracker.view().total;
    const menuPoint = await run("(()=>{const r=document.querySelector('#widget-menu-toggle').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
    win.webContents.sendInputEvent({type:'mouseDown',x:Math.round(menuPoint.x),y:Math.round(menuPoint.y),button:'left',clickCount:1});
    win.webContents.sendInputEvent({type:'mouseUp',x:Math.round(menuPoint.x),y:Math.round(menuPoint.y),button:'left',clickCount:1});
    await wait(() => run("!document.querySelector('#quick-menu').hidden"));
    await wait(() => win.getBounds().height === 310);
    assert.equal(tracker.view().total, emptyBefore, '真实输入点击省略号只打开菜单');
    await run("document.querySelector('#quick-menu-close').click()");
    await wait(() => win.getBounds().height === 180);
    if (process.env.PET_HYDRATION_LAYOUT_EVIDENCE) {
      fs.mkdirSync(process.env.PET_HYDRATION_LAYOUT_EVIDENCE,{recursive:true});
      fs.writeFileSync(path.join(process.env.PET_HYDRATION_LAYOUT_EVIDENCE,'panel-small-empty.png'), (await win.webContents.capturePage(undefined,{stayHidden:true})).toPNG());
    }
    tracker.add(2000);
    await new Promise(resolve => setTimeout(resolve, 1400));
    assert(await run("document.querySelector('.water-empty-state').hidden"), '记录后收起空态点缀');
    assert(await run("[...document.querySelectorAll('.card .goal')].every(goal => !goal.querySelector('.goal-status').hidden && goal.querySelector('.goal-status').textContent === '小目标达成啦')"), '达标后六种容器显示统一陪伴文案');
    tracker.configure({ goal: 3000 }); await settle();
    assert(await run("[...document.querySelectorAll('.card .goal')].every(goal => goal.querySelector('.goal-status').hidden && !goal.querySelector('.goal-number').hidden)"), '调高目标后恢复目标数值，不残留达标文案');
    tracker.configure({ goal: 2000 }); await settle();
    const evidence = process.env.PET_HYDRATION_LAYOUT_EVIDENCE;
    if (evidence) fs.mkdirSync(evidence, { recursive: true });
    for (const mode of ['light', 'dark']) {
      appearance = mode;
      for (const [cardSize, edge] of Object.entries(CARD_SIZES)) {
        tracker.configure({ cardSize });
        assert.equal(win.getBounds().width, edge);
        await wait(() => run(`innerWidth===${edge}&&innerHeight===${edge}`));
        for (const style of Object.keys(CARD_STYLES)) {
          tracker.configure({ style }); await settle();
          const geometry = await run(`(() => {
            const card=document.querySelector('.card.is-selected'), rect=n=>n.getBoundingClientRect().toJSON();
            return {viewport:[innerWidth,innerHeight],card:rect(card),heading:rect(card.querySelector('.card-heading')),
              add:rect(card.querySelector('.add')),amount:rect(card.querySelector('.amount')),goal:rect(card.querySelector('.goal')),
              character:card.dataset.shape==='ball'?rect(card.querySelector('.character')):null,
              horizontal:document.documentElement.scrollWidth<=innerWidth};
          })()`);
          assert.deepEqual(geometry.viewport, [edge, edge]);
          assert.equal(geometry.card.width, edge);
          assert(geometry.horizontal, `${mode}/${cardSize}/${style}: 无水平溢出`);
          for (const name of ['heading', 'add', 'amount', 'goal']) {
            const rect = geometry[name];
            assert(rect.x >= -1 && rect.y >= 0 && rect.right <= edge + 1 && rect.bottom <= edge + 1,
              `${mode}/${cardSize}/${style}/${name}: 控件完整在卡片内 ${JSON.stringify(rect)}`);
          }
          assert(geometry.heading.right <= geometry.add.left + 1, `${cardSize}: 标题与按钮不重叠`);
          assert(geometry.add.height >= 24 && geometry.add.width >= 60, '小档保留清楚的操作区域');
          if (cardSize !== 'large') assert(geometry.amount.bottom <= geometry.goal.top + 1, '紧凑尺寸目标另行排列');
          if (geometry.character) assert(geometry.character.top >= geometry.goal.bottom + 2, `${cardSize}: 球球不能盖住目标文字`);
          if (evidence && ['panel', 'sprout', 'whale'].includes(style)) {
            fs.writeFileSync(path.join(evidence, `${style}-${cardSize}-${mode}.png`), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
          }
        }
        const toast = await run("(()=>{window.HydrationUI.notice('10 分钟后再提醒');const n=document.querySelector('#settings-toast'),range=document.createRange();range.selectNodeContents(n);return {lines:range.getClientRects().length,rect:n.getBoundingClientRect().toJSON()}})()");
        assert.equal(toast.lines, 1, `${cardSize}: 稍后提醒提示保持单行`);
        assert(toast.rect.left >= 0 && toast.rect.right <= edge, '单行提示不超出卡片边缘');
        await run("window.HydrationUI.notice('')");
        await run("document.dispatchEvent(new Event('hydration:open-menu'))"); await settle();
        await wait(() => win.getBounds().height === 310);
        assert(await run("(()=>{const m=document.querySelector('#quick-menu'),r=m.getBoundingClientRect();return !m.hidden&&r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&m.scrollWidth<=m.clientWidth})()"), `${cardSize}: 右键菜单完整且可滚动`);
        assert(await run("(()=>{const m=document.querySelector('#quick-menu');return m.scrollHeight<=m.clientHeight+1})()"), '所有菜单项目完整展示，不被卡片高度裁切');
        if (evidence && cardSize === 'small') {
          fs.writeFileSync(path.join(evidence, `menu-${mode}.png`), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
        }
        await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
        await wait(() => win.getBounds().height === edge);
      }
    }
    const before = tracker.view().total;
    await run("document.querySelector('.card.is-selected .add').click()"); await settle();
    assert.equal(tracker.view().total, before + 250, '卡片实际按钮仍记一杯');
    await wait(() => run('!window.HydrationUI.isBusy()'));
    await run("document.dispatchEvent(new Event('hydration:open-menu'))");
    await wait(() => win.getBounds().height === 310);
    await settle();
    await run("document.querySelector('#quick-menu [data-card-size=small]').click()"); await settle();
    await wait(() => win.getBounds().width === 180).catch(async error => {
      error.message += JSON.stringify({ bounds: win.getBounds(), state: tracker.view(), ui: await run("({menu:document.body.dataset.menuOpen,size:window.HydrationUI.getState().cardSize,busy:window.HydrationUI.isBusy(),buttonDisabled:document.querySelector('#quick-menu [data-card-size=small]').disabled,hidden:document.querySelector('#quick-menu').hidden})") });
      throw error;
    });
    assert.equal(win.getBounds().width, 180, '右键菜单的小档选择即时调整原生窗口');
    assert.equal(tracker.view().total, before + 250, '切尺寸不改饮水量');
    assert.deepEqual(errors, []);
    controller.destroy();
    process.stdout.write('PET_HYDRATION_LAYOUT_OK\n'); app.quit();
  }).catch(error => { process.stderr.write(error.stack + '\n'); app.exit(1); });
} else {
  const test = require('node:test');
  const { spawnSync } = require('node:child_process');
  test('真实Electron内六种卡片适配三档浅深尺寸、菜单和记录操作', { timeout: 60000 }, t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-layout-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
    const result = spawnSync(require('electron'), [__filename, '--hydration-layout-child', '--user-data-dir=' + directory],
      { env, encoding: 'utf8', timeout: 55000 });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /PET_HYDRATION_LAYOUT_OK/);
  });
}
