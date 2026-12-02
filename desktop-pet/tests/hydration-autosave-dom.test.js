'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

if (process.versions.electron && process.argv.includes('--hydration-autosave-child')) {
  const { app, BrowserWindow, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_AUTOSAVE_DATA);
  app.setActivationPolicy('accessory');
  app.on('window-all-closed', () => {});
  app.whenReady().then(async () => {
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_, done) => done({ cancel: true }));
    const root = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
    const preload = path.join(app.getPath('userData'), 'autosave-preload.cjs');
    const initial = { day: '2026-12-02', total: 1000, cup: 250, goal: 2000, count: 1, lastId: 'synthetic-cup',
      interval: 60, reminders: false, card: true, cardSize: 'small', style: 'panel', color: 'original', colors: {},
      appearance: 'light', readError: false, bubblesEnabled: true,
      days: [{ date: '2026-12-02', goal: 2000, total: 1000, entries: [{ id: 'synthetic-cup', day: '2026-12-02', ml: 1000, time: '10:00' }] }] };
    fs.writeFileSync(preload, `const {contextBridge}=require('electron');
      let state=${JSON.stringify(initial)},listeners=[],calls=[],delay=0,failGoal=false;
      contextBridge.exposeInMainWorld('hydration',{
        getState:async()=>state,onState:fn=>{listeners.push(fn);return()=>{}},menuVisible:()=>{},
        action:async(action,payload)=>{calls.push({action,payload});await new Promise(resolve=>setTimeout(resolve,delay));
          if(state.readError||failGoal&&payload?.goal!==undefined)return{ok:false,error:'Synthetic save failure',state};
          if(action==='configure')state={...state,...payload};listeners.forEach(fn=>fn(state));return{ok:true,state}},
        audit:()=>({state,calls}),delay:value=>{delay=value},failGoal:value=>{failGoal=value},
        patch:value=>{state={...state,...value};listeners.forEach(fn=>fn(state))}
      });`);
    const win = new BrowserWindow({ width: 840, height: 1000, show: false,
      webPreferences: { preload, backgroundThrottling: false } });
    const errors = [];
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    const run = code => win.webContents.executeJavaScript(code);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async predicate => {
      for (let attempt = 0; attempt < 200; attempt++) { if (await predicate()) return; await pause(10); }
      throw new Error('Hydration autosave DOM check timed out');
    };
    const fresh = async (delay = 0) => {
      await win.loadFile(path.join(root, 'desktop-pet/hydration-ui/panel.html'));
      await until(() => run('Boolean(window.HydrationUI?.getState())'));
      await run(`hydration.delay(${delay})`);
    };
    const edit = value => run(`document.getElementById('goal-select').value='custom';
      document.getElementById('goal-select').dispatchEvent(new Event('change',{bubbles:true}));
      document.getElementById('goal-custom').focus();document.getElementById('goal-custom').value=${JSON.stringify(String(value))};
      document.getElementById('goal-custom').dispatchEvent(new Event('input',{bubbles:true}));`);
    const blurAndToggle = () => run(`(async()=>{
      document.getElementById('goal-custom').blur();
      // A hidden native window may lack OS focus. Dispatch the same blur
      // event explicitly; the in-flight guard also covers double dispatch.
      document.getElementById('goal-custom').dispatchEvent(new Event('blur'));
      // Mouse-down changes focus before mouse-up generates click. Let the
      // queued autosave enter its IPC wait between those two events.
      await Promise.resolve();document.getElementById('reminders-toggle').click();
    })()`);
    const checkPair = async (delay, fail = false) => {
      await fresh(delay); await edit(3500);
      if (fail) await run('hydration.failGoal(true)');
      await blurAndToggle();
      try { await until(() => run('hydration.audit().calls.length===2&&!window.HydrationUI.isBusy()')); }
      catch (error) { throw new Error(`${error.message}: ${JSON.stringify(await run('({...hydration.audit(),active:document.activeElement.id,input:document.getElementById("goal-custom").value})'))}`); }
      const result = await run('hydration.audit()');
      assert.deepEqual(result.calls, [{ action: 'configure', payload: { goal: 3500 } }, { action: 'configure', payload: { reminders: true } }]);
      assert.equal(result.state.goal, fail ? 2000 : 3500);
      assert.equal(result.state.reminders, true, 'The following click must execute after autosave');
      if (fail) assert.equal(await run('document.getElementById("goal-custom").value'), '3500', 'A failed save preserves the editable value');
    };
    for (const delay of [0, 10, 50, 180]) await checkPair(delay);
    await checkPair(50, true);

    await fresh(100); await edit(3500);
    await run(`document.getElementById('goal-custom').blur();document.getElementById('goal-custom').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      document.getElementById('goal-custom').dispatchEvent(new Event('blur'));`);
    await until(() => run('hydration.audit().state.goal===3500'));
    assert.equal(await run('hydration.audit().calls.length'), 1, 'Repeated blur/Enter deduplicates the same in-flight value');

    await fresh(80); await edit(3500); await run('document.getElementById("goal-custom").dispatchEvent(new Event("blur"))');
    await edit(3750); await run('document.getElementById("goal-custom").dispatchEvent(new Event("blur"))');
    await until(() => run('hydration.audit().state.goal===3500'));
    assert.equal(await run('document.getElementById("goal-custom").value'), '3750', 'Older response must not overwrite a new edit');
    await until(() => run('hydration.audit().state.goal===3750'));
    assert.deepEqual(await run('hydration.audit().calls.map(call=>call.payload.goal)'), [3500, 3750]);

    await fresh(); await edit(20001); await blurAndToggle();
    await until(() => run('hydration.audit().state.reminders'));
    assert.deepEqual(await run('hydration.audit().calls'), [{ action: 'configure', payload: { reminders: true } }], 'Invalid input is not submitted');
    assert.equal(await run('document.getElementById("goal-custom").getAttribute("aria-invalid")'), 'true');

    await fresh(); await run('hydration.patch({readError:true});document.getElementById("reminders-toggle").click()');
    assert.equal(await run('hydration.audit().calls.length'), 0, 'Read failure still disables writes');
    await fresh(80);
    await run('void window.HydrationUI.action("clear-today",null,{background:true})');
    assert.equal(await run('window.HydrationUI.isBusy()'), true, 'Background mode cannot weaken confirmation protection');
    await until(() => run('!window.HydrationUI.isBusy()'));
    assert.deepEqual(errors, []);
    console.log('HYDRATION_AUTOSAVE_DOM_OK delays=4 boundaries=5');
    win.destroy(); app.exit(0);
  }).catch(error => { console.error(error.stack); app.exit(1); });
} else {
  const test = require('node:test');
  const { spawn } = require('node:child_process');
  test('Hydration blur autosave preserves following click and queued input changes', async () => {
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-autosave-'));
    const env = { ...process.env, PET_HYDRATION_AUTOSAVE_DATA: data }; delete env.ELECTRON_RUN_AS_NODE;
    try {
      const result = await new Promise((resolve, reject) => {
        const child = spawn(require('electron'), [__filename, '--hydration-autosave-child'], { env }); let log = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error(`Autosave DOM timeout\n${log}`)); }, 30000);
        child.stdout.on('data', data => { log += data; }); child.stderr.on('data', data => { log += data; });
        child.on('error', error => { clearTimeout(timer); reject(error); });
        child.on('exit', code => { clearTimeout(timer); resolve({ code, log }); });
      });
      assert.equal(result.code, 0, result.log);
      assert.match(result.log, /HYDRATION_AUTOSAVE_DOM_OK delays=4 boundaries=5/);
    } finally { fs.rmSync(data, { recursive: true, force: true }); }
  });
}
