'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { pathToFileURL } = require('node:url');
if (!process.versions.electron) {
  const { spawnSync } = require('node:child_process');
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-soft-badge-'));
  try {
    const env = { ...process.env, QIUQIU_BADGE_PREVIEW_DATA: data }; delete env.ELECTRON_RUN_AS_NODE;
    const result = spawnSync(require('electron'), [__filename], { env, encoding: 'utf8', timeout: 20000 });
    if (result.status !== 0) throw Error((result.stdout || '') + (result.stderr || result.error || 'Preview failed'));
    process.stdout.write(result.stdout);
  } finally { fs.rmSync(data, { recursive: true, force: true }); }
} else {
  const { app, BrowserWindow, session } = require('electron');
  app.setPath('userData', process.env.QIUQIU_BADGE_PREVIEW_DATA);
  app.setActivationPolicy('accessory');
  app.whenReady().then(async () => {
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_request, done) => done({ cancel: true }));
    const source = path.resolve(__dirname, '../../../desktop-pet');
    const host = path.join(app.getPath('userData'), 'preview.html');
    fs.writeFileSync(host, `<!doctype html><html data-appearance="light"><head><meta charset="utf-8"><base href="${pathToFileURL(source + path.sep).href}">
      <link rel="stylesheet" href="global-settings.css"><link rel="stylesheet" href="global-hydration.css">
      <style>body{display:block;margin:0;background:linear-gradient(120deg,#e7f5fd,#f9f2fa)}main{height:100vh;overflow:auto;padding:20px}iframe{display:block;width:100%;border:0}</style>
      <script src="global-hydration.js"></script></head><body><main><div id="content"></div><div id="hydration-settings-content" hidden></div></main></body></html>`);
    const win = new BrowserWindow({ width: 840, height: 600, show: false, webPreferences: { backgroundThrottling: false } });
    win.webContents.on('console-message', details => { if (details.level === 'error') console.error(details.message); });
    const run = code => win.webContents.executeJavaScript(code);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    await win.loadFile(host);
    const day = '2026-12-01';
    const entries = Array.from({ length: 16 }, (_, i) => ({ id: 'preview-' + i, day, ml: 250, time: '19:39' }));
    const state = { day, total: 4000, count: 16, lastId: 'preview-15', cup: 250, goal: 2000, interval: 60, reminders: false,
      card: true, cardSize: 'small', style: 'whale', styleLabel: '小鲸鱼', color: 'original', readError: false,
      colors: Object.fromEntries(['panel', 'ball', 'drop', 'glass', 'whale', 'sprout'].map(key => [key, 'original'])),
      appearance: 'light', uiTheme: 'blue', bubblesEnabled: true, nativeWidgetAvailable: true, days: Array.from({ length: 30 }, (_, i) => {
        const date = new Date(Date.UTC(2026, 10, 2 + i)).toISOString().slice(0, 10);
        return { date, goal: 2000, total: date === day ? 4000 : 0, entries: date === day ? entries : [] };
      }) };
    await run(`window.section=createHydrationSettingsSection({api:{hydrationGet:async()=>(${JSON.stringify(state)}),onHydrationState:()=>()=>{},
      hydrationAction:()=>{throw Error('Preview must not write records')}},notify:()=>{},navigate:()=>{}});window.section.show();`);
    let frame;
    for (let i = 0; i < 100; i++) {
      frame = win.webContents.mainFrame.frames.find(value => value.url.includes('/hydration-ui/panel.html'));
      if (frame && await frame.executeJavaScript('Boolean(window.HydrationRecords?.getState().open)')) break;
      await pause(20);
    }
    if (!frame) throw Error('Preview panel not ready');
    await frame.executeJavaScript(`(() => {
      const css=document.createElement('style');css.textContent=
        '.records-goal-achieved{gap:4px;min-height:23px;padding:2px 7px;border:1px solid transparent;border-radius:5px;color:var(--records-accent);background:color-mix(in srgb,var(--records-accent) 12%,transparent);box-shadow:none;font-size:11.5px;font-weight:500}' +
        '.records-goal-achieved:hover{filter:none;box-shadow:none;background:color-mix(in srgb,var(--records-accent) 16%,transparent)}' +
        '.records-goal-achieved circle{display:none}.records-goal-achieved path{stroke:currentColor;stroke-width:1.6}' +
        '.records-celebration{display:none}' +
        '.settings-workbench,.records-period-row,.records-chart,.records-note,.record-list-heading,.record-list-body{display:none}';
      document.head.append(css);
      document.querySelector('#records-goal-achieved path').setAttribute('d','m3 8 3.5 3.5L13 5');
    })()`);
    await pause(160);
    const detailTop = await frame.executeJavaScript('document.querySelector(".record-details").getBoundingClientRect().top');
    await run(`(()=>{const main=document.querySelector('main'),iframe=document.getElementById('hydration-settings-frame');main.scrollTop=main.scrollTop+iframe.getBoundingClientRect().top+${detailTop}-25})()`);
    await pause(100);
    const clip = await run(`(()=>{const frame=document.getElementById('hydration-settings-frame'),outer=frame.getBoundingClientRect(),detail=frame.contentDocument.querySelector('.record-details'),r=detail.getBoundingClientRect(),summary=frame.contentDocument.querySelector('.record-day-summary').getBoundingClientRect();return {x:Math.floor(outer.x+r.x-10),y:Math.floor(outer.y+r.y-12),width:Math.ceil(r.width+20),height:Math.ceil(summary.bottom-r.top+24)}})()`);
    const output = path.join(__dirname, 'preview-badge-soft.png');
    fs.writeFileSync(output, (await win.webContents.capturePage(clip, { stayHidden: true })).toPNG());
    console.log(output);
    await frame.executeJavaScript(`(() => {
      const css=document.createElement('style');css.textContent=
        '.records-panel{display:none!important}.settings-workbench{display:block!important;border:0!important;padding:20px!important;background:none!important;box-shadow:none!important}' +
        '.widget-column{border:0!important;padding:0!important}.settings-panel,.preview-section-header,.record-actions,.widget-menu-toggle{display:none!important}' +
        '.widget-stage-shell{margin-top:0!important}.card .goal-status{color:#df4773;font-weight:500}';
      document.head.append(css);
    })()`);
    await run('document.querySelector("main").scrollTop=0');
    await pause(1400);
    const cardClip = await run(`(()=>{const iframe=document.getElementById('hydration-settings-frame'),outer=iframe.getBoundingClientRect(),r=iframe.contentDocument.querySelector('.card.is-selected').getBoundingClientRect();return {x:Math.floor(outer.x+r.x-12),y:Math.floor(outer.y+r.y-12),width:Math.ceil(r.width+24),height:Math.ceil(r.height+24)}})()`);
    const cardOutput = path.join(__dirname, 'preview-card-cherry.png');
    fs.writeFileSync(cardOutput, (await win.webContents.capturePage(cardClip, { stayHidden: true })).toPNG());
    console.log(cardOutput);
    win.setContentSize(520, 740);
    await frame.executeJavaScript(`(() => {
      document.getElementById('settings-tab-widget').click();
      const css=document.createElement('style');css.textContent=
        '.widget-column{display:none!important}#settings-panel.settings-panel{display:block!important}' +
        '.settings-workbench{border:1px solid #ffffffdf!important;border-radius:18px!important;background:#ffffffa8!important;padding:20px!important}' +
        '#widget-panel .widget-setting{min-height:46px;padding-top:16px;margin:0}' +
        '#widget-panel .card-size-setting{min-height:46px;margin:0}' +
        '#widget-panel .card-size-options{width:134px;height:30px}' +
        '#widget-panel .style-setting{margin-top:18px}' +
        '#widget-panel .style-setting>legend,#widget-panel .color-setting>legend{margin-bottom:10px}' +
        '#widget-panel .style-options{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
        '#widget-panel .style-options button{height:64px;padding:7px 4px;gap:4px;border:1px solid #c8d7e64d;border-radius:10px;background:#ffffff38}' +
        '#widget-panel .style-options button[aria-pressed=true]{color:#456f8d;border-color:#b6cfe7;background:#eaf4fc}' +
        '#widget-panel .style-thumb{display:grid;place-items:center;width:52px;height:32px}' +
        '#widget-panel .style-thumb svg{width:48px;height:32px}' +
        '#widget-panel .color-setting{margin-top:18px}' +
        '#widget-panel .settings-colors{gap:5px}' +
        '#widget-panel .settings-colors button{flex-direction:row;justify-content:center;gap:5px;min-height:32px;padding:4px 3px;border:1px solid transparent;border-radius:7px;white-space:nowrap}' +
        '#widget-panel .settings-colors button[aria-pressed=true]{border-color:#c0d5e8;background:#ebf4fc}' +
        '#widget-panel .color-sample{flex:0 0 16px;width:16px;height:16px}' +
        '#system-widget-info{display:block;gap:0;margin-top:20px;padding-top:14px}' +
        '#system-widget-info .system-widget-icon{display:none}' +
        '#system-widget-info h3{display:flex;justify-content:space-between;align-items:baseline;margin:0;font-size:12px;font-weight:400}' +
        '#system-widget-info h3 span{margin:0;font-size:10.5px;color:var(--menu-muted)}' +
        '#system-widget-info p{margin:6px 0 0;font-size:10.5px;line-height:1.65;color:var(--menu-muted)}';
      document.head.append(css);
      const info=document.querySelector('#system-widget-info>div:last-child');
      const heading=document.createElement('h3');heading.textContent='添加到系统桌面';
      const support=document.createElement('span');support.textContent='小号 · 中号';heading.append(support);
      const tip=document.createElement('p');tip.textContent='右键桌面 → 编辑小组件，搜索「球球喝水开发版」。';
      info.replaceChildren(heading,tip);
    })()`);
    await run('document.querySelector("main").scrollTop=0');
    await pause(180);
    const settingsClip = await run(`(()=>{const iframe=document.getElementById('hydration-settings-frame'),outer=iframe.getBoundingClientRect(),r=iframe.contentDocument.querySelector('.settings-workbench').getBoundingClientRect();return {x:Math.floor(outer.x+r.x-8),y:Math.floor(outer.y+r.y-8),width:Math.ceil(r.width+16),height:Math.ceil(r.height+16)}})()`);
    const settingsOutput=path.join(__dirname,'preview-widget-settings.png');
    fs.writeFileSync(settingsOutput,(await win.webContents.capturePage(settingsClip,{stayHidden:true})).toPNG());
    console.log(settingsOutput);
    win.destroy(); app.exit(0);
  }).catch(error => { console.error(error); app.exit(1); });
}
