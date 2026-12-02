'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { settingsEntries } = require('../lib/global-settings');

const ACTION = '/calendar-menu/calendar-settings';
const snapshot = { version:'calendar-entry-fixture', initialView:'common', firstRelease:false, summary:[], entries:settingsEntries([
  {label:'球球与互动', submenu:[]},
  {id:'chat-open',label:'和球球聊聊',click(){}},
  {id:'notes',label:'便签与待办',submenu:[]},
  {id:'pomodoro-open',label:'番茄钟',click(){}},
  {id:'calendar-menu',label:'日历',submenu:[
    {id:'calendar-open',label:'打开日历',click(){}},
    {id:'calendar-menu-enabled',label:'常驻菜单栏',type:'checkbox',checked:false,click(){}},
    {id:'calendar-widgets',label:'桌面小组件',click(){}},
    {id:'calendar-settings',label:'日历设置',click(){}}
  ]},
  {id:'hydration',label:'喝水',submenu:[]},
  {id:'about-open',label:'关于球球',click(){}}
]) };

if (process.versions.electron && process.argv.includes('--settings-calendar-child')) {
  const { app, BrowserWindow } = require('electron');
  app.setPath('userData', process.env.PET_CALENDAR_ENTRY_DATA);
  app.whenReady().then(async () => {
    const sourceRoot = process.env.PET_SETTINGS_SOURCE_ROOT || path.resolve(__dirname, '../..');
    const preload = path.join(app.getPath('userData'), 'calendar-entry-fixture.cjs');
    fs.writeFileSync(preload, `
      window.fixtureSnapshot=${JSON.stringify(snapshot)};
      window.fixtureCalls=[];
      window.actionMode='success';
      window.qiuqiuSettings={
        get:async()=>structuredClone(window.fixtureSnapshot),
        act:async(id,checked)=>{
          window.fixtureCalls.push({id,checked});
          if(window.actionMode==='defer')return new Promise(resolve=>{window.finishCalendarAction=resolve;});
          return {snapshot:structuredClone(window.fixtureSnapshot),...(window.actionMode==='reject'?{error:'日历设置暂未打开，请重试。'}:{})};
        },
        onNavigate:callback=>{window.navigateSettingsFixture=callback;return()=>{};},
        onColorMode:()=>()=>{},onPetSleepState:()=>()=>{}
      };
    `);
    const win = new BrowserWindow({width:1080,height:820,show:false,
      webPreferences:{preload,contextIsolation:false,nodeIntegration:false,sandbox:false}});
    const consoleErrors = [];
    win.webContents.on('console-message', (_event, ...details) => {
      const [level,message] = typeof details[0] === 'object' ? [details[0].level,details[0].message] : details;
      if(level===3 || level==='error')consoleErrors.push(message);
    });
    await win.loadFile(path.join(sourceRoot,'desktop-pet/global-settings.html'));
    const run = code => win.webContents.executeJavaScript(code);
    await run(`new Promise((resolve,reject)=>{const end=Date.now()+3000;const check=()=>{if(document.querySelector('#navigation [data-view="/pomodoro-open"]'))resolve();else if(Date.now()>end)reject(Error('settings navigation did not load'));else setTimeout(check,10)};check()})`);
    const samples = [];
    for (const firstRelease of [false,true]) for (const appearance of ['light','dark']) for (const width of [720,1080]) {
      win.setSize(width,820);
      await run(`fixtureSnapshot.firstRelease=${firstRelease};fixtureSnapshot.version=${JSON.stringify(`${firstRelease}-${appearance}-${width}`)};document.documentElement.dataset.appearance=${JSON.stringify(appearance)};window.dispatchEvent(new Event('focus'));`);
      await run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const current = await run(`(()=>{
        const group=document.querySelector('#navigation [aria-label="日常陪伴"]');
        const button=group?.querySelector('[data-view=${JSON.stringify(ACTION)}]');
        const label=button?.querySelector('.nav-label'),rect=label?.getBoundingClientRect();
        return {labels:[...group.querySelectorAll('.nav-label')].map(e=>e.textContent),
          calendar:button?{label:label.textContent,aria:button.getAttribute('aria-label'),title:button.title,
            external:!!button.querySelector('.external-icon'),icon:!!button.querySelector('.nav-icon'),
            disabled:button.disabled,overflow:label.scrollWidth>label.clientWidth+1,
            left:rect.left,right:rect.right,asideRight:document.querySelector('aside').getBoundingClientRect().right}:null};
      })()`);
      assert(current.calendar, 'Calendar settings must be visible in daily companionship');
      assert.deepEqual(current.labels.slice(current.labels.indexOf('番茄钟'), current.labels.indexOf('喝水')+1),['番茄钟','日历','喝水']);
      assert.equal(current.calendar.label,'日历');assert.equal(current.calendar.aria,'日历（独立窗口）');
      assert.equal(current.calendar.title,'在独立窗口打开');
      assert(current.calendar.external && current.calendar.icon && !current.calendar.disabled);
      assert(!current.calendar.overflow && current.calendar.right<=current.calendar.asideRight);
      samples.push({firstRelease,appearance,width,...current});
    }
    const title = await run('document.getElementById("section-title").textContent');
    await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]').click()`);
    await run(`new Promise((resolve,reject)=>{const end=Date.now()+3000;const check=()=>{if(fixtureCalls.length===1&&!document.querySelector('[data-view=${JSON.stringify(ACTION)}]').disabled)resolve();else if(Date.now()>end)reject(Error('calendar settings action not completed'));else setTimeout(check,10)};check()})`);
    assert.deepEqual(await run('fixtureCalls'),[{id:ACTION,checked:true}]);
    assert.equal(await run('document.getElementById("section-title").textContent'),title,'An external action keeps the current settings page');
    await run(`window.actionMode='defer';document.querySelector('[data-view=${JSON.stringify(ACTION)}]').click();`);
    assert.equal(await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]').disabled`),true);
    await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]').click();finishCalendarAction({snapshot:structuredClone(fixtureSnapshot)});`);
    await run('new Promise(resolve=>setTimeout(resolve,20))');
    assert.equal(await run('fixtureCalls.length'),2,'A busy external button cannot dispatch twice');
    await run(`window.actionMode='reject';document.querySelector('[data-view=${JSON.stringify(ACTION)}]').click()`);
    await run('new Promise(resolve=>setTimeout(resolve,20))');
    assert.equal(await run('document.getElementById("feedback").textContent'),'日历设置暂未打开，请重试。');
    assert.equal(await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]').disabled`),false);
    await run(`fixtureSnapshot.entries.find(entry=>entry.id==='/calendar-menu').children.find(entry=>entry.id===${JSON.stringify(ACTION)}).enabled=false;fixtureSnapshot.version='calendar-disabled';window.dispatchEvent(new Event('focus'));`);
    await run('new Promise(resolve=>setTimeout(resolve,20))');
    assert.equal(await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]').disabled`),true);
    await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]').click()`);
    assert.equal(await run('fixtureCalls.length'),3,'Disabled calendar settings cannot bypass source eligibility');
    await run(`fixtureSnapshot.entries.find(entry=>entry.id==='/calendar-menu').children=fixtureSnapshot.entries.find(entry=>entry.id==='/calendar-menu').children.filter(entry=>entry.id!==${JSON.stringify(ACTION)});fixtureSnapshot.version='calendar-settings-absent';window.dispatchEvent(new Event('focus'));`);
    await run('new Promise(resolve=>setTimeout(resolve,20))');
    assert.equal(await run(`document.querySelector('[data-view=${JSON.stringify(ACTION)}]')`),null,'No inert shortcut is fabricated when the settings action is absent');
    assert.equal(await run(`document.querySelector('#navigation [data-view="/calendar-menu"]')`),null);
    assert.deepEqual(consoleErrors,[]);
    const result={passed:true,sourceRoot,samples,actions:await run('fixtureCalls'),consoleErrors,
      realCalendarRead:false,profileChanged:false};
    if(process.env.PET_CALENDAR_ENTRY_REPORT)fs.writeFileSync(process.env.PET_CALENDAR_ENTRY_REPORT,JSON.stringify(result,null,2)+'\n');
    win.destroy();process.stdout.write('CALENDAR_SETTINGS_ENTRY_OK\n');app.exit(0);
  }).catch(error=>{process.stderr.write(error.stack+'\n');app.exit(1);});
} else {
  test('settings navigation opens the existing calendar settings action in an independent window', {timeout:25000}, t => {
    const directory=fs.mkdtempSync(path.join(os.tmpdir(),'calendar-entry-dom-'));
    t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
    const env={...process.env,PET_CALENDAR_ENTRY_DATA:directory};delete env.ELECTRON_RUN_AS_NODE;
    const result=require('node:child_process').spawnSync(require('electron'),[__filename,'--settings-calendar-child'],
      {env,encoding:'utf8',timeout:20000});
    assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/CALENDAR_SETTINGS_ENTRY_OK/);
  });
}
