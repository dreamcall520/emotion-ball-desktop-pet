'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const evidence = process.env.PET_HYDRATION_WIDGET_EVIDENCE || path.join(__dirname, 'ui');
const sourceRoot = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../../..');

if (process.versions.electron && process.argv.includes('--widget-settings-child')) {
  const { app, BrowserWindow, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_WIDGET_DATA);
  app.setActivationPolicy('accessory');
  app.on('window-all-closed', () => {});
  const errors = [];
  const report = { passed: false, sourceRoot, hiddenWindow: true, syntheticStateOnly: true, layouts: [], sizeAlignments: [], actions: [], consoleErrors: errors };
  let win;
  const save = () => {
    fs.mkdirSync(evidence, { recursive: true });
    fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  };

  app.whenReady().then(async () => {
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_details, done) => done({ cancel: true }));
    const root = path.join(sourceRoot, 'desktop-pet');
    const host = path.join(app.getPath('userData'), 'widget-settings-host.html');
    fs.writeFileSync(host, `<!doctype html><html lang="zh-CN" data-appearance="light"><head><meta charset="utf-8">
      <base href="${pathToFileURL(root + path.sep).href}"><title>喝水小组件设置隔离验收</title>
      <link rel="stylesheet" href="global-settings.css"><link rel="stylesheet" href="ui-theme-purple.css"><link rel="stylesheet" href="global-hydration.css">
      <style>body{display:block;padding:0;margin:0;background:var(--canvas)}main{height:100vh;padding:20px;overflow:auto;scroll-behavior:auto}iframe{display:block;width:100%;border:0}</style>
      <script src="global-hydration.js"></script></head><body><main><header><h1>喝水</h1><span class="description">设置中心</span></header>
      <div id="content"></div><div id="hydration-settings-content" hidden></div></main></body></html>`);
    win = new BrowserWindow({ width: 840, height: 1000, show: false, webPreferences: { backgroundThrottling: false } });
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    const run = code => win.webContents.executeJavaScript(code);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async (predicate, label) => {
      const deadline = Date.now() + 5000;
      while (!await predicate()) {
        if (Date.now() >= deadline) throw new Error(`等待失败：${label}`);
        await pause(15);
      }
    };
    const day = '2026-12-01';
    const entries = Array.from({ length: 16 }, (_, index) => ({ id: `synthetic-cup-${index + 1}`, day,
      at: new Date(`${day}T${String(8 + Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}:00+08:00`).toISOString(),
      time: `${String(8 + Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`, ml: 250 }));
    const initial = { day, total: 4000, count: 16, lastId: entries.at(-1).id, cup: 250, goal: 2000, interval: 60,
      reminders: false, card: true, cardSize: 'small', style: 'whale', styleLabel: '小鲸鱼', color: 'original',
      colors: { panel: 'original', ball: 'original', drop: 'original', glass: 'original', whale: 'original', sprout: 'original' },
      readError: false, appearance: 'light', uiTheme: 'blue', bubblesEnabled: true, nativeWidgetAvailable: true,
      days: [{ date: day, goal: 2000, total: 4000, entries }] };
    await win.loadFile(host);
    await run(`window.testState=${JSON.stringify(initial)};window.calls=[];window.notifications=[];
      window.section=createHydrationSettingsSection({api:{hydrationGet:async()=>window.testState,
        hydrationAction:async(action,payload)=>{
          window.calls.push({action,payload});
          if(action==='configure'){
            const next=structuredClone(window.testState),labels={panel:'整卡水面',ball:'球球',drop:'水滴',glass:'玻璃杯',whale:'小鲸鱼',sprout:'小番茄'};
            if(typeof payload?.style==='string'){next.style=payload.style;next.styleLabel=labels[next.style];next.color=next.colors[next.style];}
            if(typeof payload?.color==='string'){next.colors[next.style]=payload.color;next.color=payload.color;}
            if(typeof payload?.cardSize==='string')next.cardSize=payload.cardSize;
            window.testState=next;
          }
          return {ok:true,state:window.testState};
        },
        onHydrationState:callback=>{window.pushState=state=>{window.testState=state;callback(state)};return()=>{window.stateUnsubscribed=true}},
        onHydrationConfirmation:()=>()=>{},hydrationConfirmReply:()=>Promise.resolve()
      },notify:message=>window.notifications.push(message),navigate:()=>{}});window.section.show();`);
    await until(() => Promise.resolve(win.webContents.mainFrame.frames.some(value => value.url.includes('/hydration-ui/panel.html'))), '真实喝水内页');
    const frame = win.webContents.mainFrame.frames.find(value => value.url.includes('/hydration-ui/panel.html'));
    const inner = code => frame.executeJavaScript(code);
    const paint = async () => { await inner('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))'); };
    const click = selector => inner(`document.querySelector(${JSON.stringify(selector)}).click()`);
    await until(() => inner('Boolean(window.HydrationUI?.getState()&&document.getElementById("settings-tab-widget"))'), '合成状态与widget入口');
    await click('#settings-tab-widget');
    await until(() => inner('document.getElementById("settings-tab-widget").getAttribute("aria-selected")==="true"&&!document.getElementById("widget-panel").hidden'), '小组件标签页');
    const setNative = async available => {
      await run(`window.pushState({...window.testState,nativeWidgetAvailable:${available}})`);
      await until(() => inner(`window.HydrationUI.getState().nativeWidgetAvailable===${available}`), '原生组件合成可用状态');
    };
    const capture = async (width, appearance) => {
      const selector = width >= 620 ? '.settings-workbench' : '#settings-panel';
      const target = await inner(`document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().toJSON()`);
      await run(`(()=>{const main=document.querySelector('main'),iframe=document.getElementById('hydration-settings-frame');
        main.scrollTo({top:main.scrollTop+iframe.getBoundingClientRect().top-main.getBoundingClientRect().top+${target.top}-18,behavior:'instant'});})()`);
      await paint();
      const visible = await run(`(()=>{const main=document.querySelector('main').getBoundingClientRect(),iframe=document.getElementById('hydration-settings-frame'),frame=iframe.getBoundingClientRect(),target=iframe.contentDocument.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return {top:frame.top+target.top,bottom:frame.top+target.bottom,height:target.height,viewport:main.toJSON()};})()`);
      assert(visible.top >= visible.viewport.top - 1 && visible.bottom <= visible.viewport.bottom + 1, '截图包含完整设置面板');
      fs.mkdirSync(evidence, { recursive: true });
      const name = `widget-settings-${width}-${appearance}.png`;
      fs.writeFileSync(path.join(evidence, name), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
      return { name, target: selector, ...visible };
    };

    for (const hostWidth of [840, 480, 390]) {
      win.setContentSize(hostWidth, 1000);
      await until(() => run(`innerWidth===${hostWidth}`), '设置窗口宽度');
      for (const appearance of ['light', 'dark']) {
        await run(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
        await until(() => inner(`document.body.dataset.appearance===${JSON.stringify(appearance)}`), '设置浅深主题同步');
        await paint();
        for (const size of ['small', 'medium', 'large']) {
          await run(`window.pushState({...window.testState,cardSize:${JSON.stringify(size)}})`);
          await until(() => inner(`window.HydrationUI.getState().cardSize===${JSON.stringify(size)}`), '三档尺寸选中状态同步');
          await paint();
          const alignment = await inner(`(()=>{
            const track=document.querySelector('#widget-panel .card-size-options'),r=track.getBoundingClientRect(),style=getComputedStyle(track);
            const inner={left:r.left+parseFloat(style.borderLeftWidth)+parseFloat(style.paddingLeft),
              right:r.right-parseFloat(style.borderRightWidth)-parseFloat(style.paddingRight),
              top:r.top+parseFloat(style.borderTopWidth)+parseFloat(style.paddingTop),
              bottom:r.bottom-parseFloat(style.borderBottomWidth)-parseFloat(style.paddingBottom)};
            return {track:r.toJSON(),inner,buttons:[...track.querySelectorAll('button')].map(button=>({size:button.dataset.cardSize,
              selected:button.getAttribute('aria-pressed')==='true',rect:button.getBoundingClientRect().toJSON()}))};
          })()`);
          report.sizeAlignments.push({hostWidth,appearance,size,...alignment});
          assert.deepEqual(alignment.buttons.filter(item=>item.selected).map(item=>item.size), [size]);
          for (const item of alignment.buttons) {
            assert(item.rect.top>=alignment.inner.top-.5 && item.rect.bottom<=alignment.inner.bottom+.5,
              `${hostWidth}/${appearance}/${size}: ${item.size}选中背景应位于轨道上下内边距之内`);
            assert(item.rect.left>=alignment.inner.left-.5 && item.rect.right<=alignment.inner.right+.5, '尺寸按钮保持在轨道横向内边距内');
          }
          assert(Math.max(...alignment.buttons.map(item=>item.rect.width))-Math.min(...alignment.buttons.map(item=>item.rect.width))<1, '三档按钮等宽');
        }
        await run('window.pushState({...window.testState,cardSize:"small"})');
        await paint();
        const geometry = await inner(`(()=>{
          const rect=node=>node.getBoundingClientRect().toJSON();
          const singleLine=node=>{const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),rects=[];let text;
            while(text=walker.nextNode()){if(!text.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(text);rects.push(...range.getClientRects());}
            return rects.length>0&&Math.min(...rects.map(r=>r.bottom))>Math.max(...rects.map(r=>r.top));};
          const panel=document.getElementById('widget-panel'),styleGrid=panel.querySelector('.style-options'),colorGrid=panel.querySelector('.settings-colors'),footer=document.getElementById('system-widget-info');
          const status=document.querySelector('.card.is-selected .goal-status');
          return {frameWidth:innerWidth,horizontal:document.documentElement.scrollWidth<=innerWidth+1,panel:rect(panel),panelFits:panel.scrollWidth<=panel.clientWidth+1,
            styleGrid:rect(styleGrid),styles:[...styleGrid.querySelectorAll('button')].map(button=>({style:button.dataset.style,selected:button.getAttribute('aria-pressed'),rect:rect(button),
              thumb:rect(button.querySelector('.style-thumb')),label:rect(button.lastElementChild),text:button.lastElementChild.textContent,labelSingleLine:singleLine(button.lastElementChild)})),
            colorGrid:rect(colorGrid),colors:[...colorGrid.querySelectorAll('button')].map(button=>({color:button.dataset.settingsColor,selected:button.getAttribute('aria-pressed'),rect:rect(button),
              sample:rect(button.querySelector('.color-sample')),label:rect(button.lastElementChild),text:button.lastElementChild.textContent,labelSingleLine:singleLine(button.lastElementChild),fits:button.scrollWidth<=button.clientWidth+1})),
            toggle:rect(document.getElementById('widget-toggle')),toggleChecked:document.getElementById('widget-toggle').getAttribute('aria-checked'),size:rect(panel.querySelector('.card-size-options')),
            selectedSizes:[...panel.querySelectorAll('button[data-card-size][aria-pressed="true"]')].map(button=>button.dataset.cardSize),
            footer:{hidden:footer.hidden,rect:rect(footer),title:[...footer.querySelector('h3').childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('').trim(),
              sizes:footer.querySelector('h3 span').textContent,paragraphs:footer.querySelectorAll('p').length,instruction:footer.querySelector('p').textContent,largeIcon:footer.querySelectorAll('.system-widget-icon').length},
            previewStatus:status?{text:status.textContent,color:getComputedStyle(status).color,visible:status.getBoundingClientRect().height>0}:null};
        })()`);
        const row = { hostWidth, appearance, ...geometry };
        report.lastAttempt = row;
        assert.equal(await run('document.documentElement.scrollWidth<=innerWidth+1'), true, '父页面无横向溢出');
        assert(geometry.horizontal && geometry.panelFits, '小组件设置无横向溢出');
        assert.equal(geometry.styles.length, 6);
        assert.deepEqual(geometry.styles.filter(item => item.selected === 'true').map(item => item.style), ['whale']);
        assert(Math.max(...geometry.styles.map(item => item.rect.width)) - Math.min(...geometry.styles.map(item => item.rect.width)) <= 1, '六款tile同宽');
        assert(Math.max(...geometry.styles.map(item => item.rect.height)) - Math.min(...geometry.styles.map(item => item.rect.height)) <= 1, '六款tile同高');
        for (const item of geometry.styles) {
          assert(item.labelSingleLine, `${item.text}标签不拆字`);
          assert(item.thumb.bottom <= item.label.top + .5, `${item.text}缩略图与标签不重叠`);
          assert(item.thumb.left >= item.rect.left && item.thumb.right <= item.rect.right + 1, '缩略图留在tile内');
          assert(item.label.left >= item.rect.left && item.label.right <= item.rect.right + 1 && item.label.bottom <= item.rect.bottom + 1, '标签留在tile内');
        }
        assert.equal(geometry.colors.length, 5);
        assert.deepEqual(geometry.colors.filter(item => item.selected === 'true').map(item => item.color), ['original']);
        if (geometry.frameWidth >= 340) assert(Math.max(...geometry.colors.map(item => item.rect.top)) - Math.min(...geometry.colors.map(item => item.rect.top)) <= 1, '正常宽度五种水色同一行');
        for (const item of geometry.colors) {
          assert(item.labelSingleLine && item.fits, `${item.text}水色chip完整不拆字`);
          assert(item.rect.left >= geometry.colorGrid.left && item.rect.right <= geometry.colorGrid.right + 1, '水色chip不越出色盘');
          assert(item.sample.right + 2 <= item.label.left, '色点与名称保留间距');
          assert(item.label.right <= item.rect.right + 1 && item.label.left >= item.rect.left, '水色名称留在chip内');
        }
        assert.equal(geometry.toggleChecked, 'true');
        assert(Math.abs(geometry.toggle.right - geometry.size.right) <= 1, '桌面卡片switch与尺寸控件右缘对齐');
        assert.deepEqual(geometry.selectedSizes, ['small']);
        assert.equal(geometry.footer.hidden, false);
        assert(geometry.footer.rect.height > 0);
        assert.equal(geometry.footer.title, '添加到系统桌面');
        assert.equal(geometry.footer.sizes, '小号 · 中号');
        assert.equal(geometry.footer.paragraphs, 1);
        assert.equal(geometry.footer.instruction, '右键桌面 → 编辑小组件，搜索「球球」。');
        assert.equal(geometry.footer.largeIcon, 0);
        await setNative(false);
        row.hiddenFooter = await inner('(()=>{const node=document.getElementById("system-widget-info");return {hidden:node.hidden,display:getComputedStyle(node).display,height:node.getBoundingClientRect().height}})()');
        assert.deepEqual(row.hiddenFooter, { hidden: true, display: 'none', height: 0 }, '原生组件不可用时真正隐藏说明');
        await setNative(true);
        await paint();
        if ([840, 390].includes(hostWidth)) row.capture = await capture(hostWidth, appearance);
        report.layouts.push(row);
      }
    }
    assert.deepEqual(await run('window.calls'), [], '只切换标签/外观和合成可用性不发动作');

    const ledgerBefore = await run('JSON.stringify(window.testState.days)');
    await click('#widget-panel button[data-style="glass"]');
    await until(() => inner('window.HydrationUI.getState().style==="glass"&&!window.HydrationUI.isBusy()'), '样式选择回写');
    assert.equal(await inner('document.querySelector("#widget-panel button[data-style=glass]").getAttribute("aria-pressed")'), 'true');
    assert.equal(await inner('document.querySelector(".card.is-selected").dataset.shape'), 'glass');
    await click('#widget-panel button[data-settings-color="peach"]');
    await until(() => inner('window.HydrationUI.getState().colors.glass==="peach"&&!window.HydrationUI.isBusy()'), '水色选择回写');
    assert.equal(await inner('document.querySelector("#widget-panel button[data-settings-color=peach]").getAttribute("aria-pressed")'), 'true');
    await click('#widget-panel button[data-card-size="medium"]');
    await until(() => inner('window.HydrationUI.getState().cardSize==="medium"&&!window.HydrationUI.isBusy()'), '尺寸选择回写');
    assert.equal(await inner('document.querySelector("#widget-panel button[data-card-size=medium]").getAttribute("aria-pressed")'), 'true');
    report.actions = await run('window.calls');
    assert.deepEqual(report.actions, [{ action: 'configure', payload: { style: 'glass' } }, { action: 'configure', payload: { color: 'peach' } }, { action: 'configure', payload: { cardSize: 'medium' } }], '样式/水色/尺寸各一次且没有其它动作');
    assert.equal(await run('JSON.stringify(window.testState.days)'), ledgerBefore, '合成交互未改变账本');
    assert.equal(await inner('window.HydrationUI.getState().colors.whale'), 'original', '其它容器水色保留');
    assert.deepEqual(await run('window.notifications'), []);
    assert.deepEqual(errors, []);
    assert.equal(win.isVisible(), false);
    report.finalSelection = await inner('(()=>{const state=window.HydrationUI.getState();return {style:state.style,color:state.colors[state.style],cardSize:state.cardSize,total:state.total,count:state.count}})()');
    report.passed = true;
    save();
    win.destroy();
    process.stdout.write('PET_WIDGET_SETTINGS_OK layouts=6 actions=3\n');
    app.exit(0);
  }).catch(async error => {
    report.error = error.stack;
    save();
    if (win && !win.isDestroyed()) {
      try { fs.writeFileSync(path.join(evidence, 'failure.png'), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG()); } catch (_) {}
      win.destroy();
    }
    process.stderr.write(error.stack + '\n');
    app.exit(1);
  });
} else {
  const { spawn } = require('node:child_process');
  (async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-widget-settings-'));
    const env = { ...process.env, PET_HYDRATION_WIDGET_DATA: directory };
    delete env.ELECTRON_RUN_AS_NODE;
    let result;
    try {
      result = await new Promise((resolve, reject) => {
        const child = spawn(require('electron'), [__filename, '--widget-settings-child'], { env });
        let log = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error(`小组件设置隔离检查超时\n${log}`)); }, 55000);
        child.stdout.on('data', data => { log += data; });
        child.stderr.on('data', data => { log += data; });
        child.on('error', error => { clearTimeout(timer); reject(error); });
        child.on('exit', code => { clearTimeout(timer); resolve({ code, log }); });
      });
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
      const file = path.join(evidence, 'report.json');
      if (fs.existsSync(file)) {
        const report = JSON.parse(fs.readFileSync(file, 'utf8'));
        report.temporaryProfileRemoved = !fs.existsSync(directory);
        fs.writeFileSync(file, JSON.stringify(report, null, 2));
      }
    }
    process.stdout.write(result.log);
    process.exitCode = result.code || 0;
  })().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
}
