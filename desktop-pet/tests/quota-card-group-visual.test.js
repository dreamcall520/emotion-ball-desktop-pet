const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
if(process.versions.electron&&process.argv.includes('--bar-visual-child')){
 const {app,BrowserWindow,ipcMain,session}=require('electron');app.setPath('userData',process.env.PET_BAR_VISUAL_DATA);app.setActivationPolicy('accessory');
 app.whenReady().then(async()=>{let win;try{
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,done)=>done({cancel:true}));
  const root=process.env.PET_QUOTA_GROUP_SOURCE_ROOT||path.resolve(__dirname,'../..');
  win=new BrowserWindow({width:48,height:20,show:false,frame:false,transparent:true,webPreferences:{preload:path.join(root,'desktop-pet/quota-card-group-preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}});
  await win.loadFile(path.join(root,'desktop-pet/quota-card-group.html'));const run=code=>win.webContents.executeJavaScript(code);
  win.webContents.send('pet:quota-card-group-state',{expanded:false,count:4});await run('new Promise(r=>setTimeout(r,25))');
  const model=await run(`(()=>{const b=document.getElementById('toggle'),c=document.querySelector('.capsule'),r=c.getBoundingClientRect();return {hit:[b.offsetWidth,b.offsetHeight],capsule:[r.width,r.height,r.x,r.y],text:b.textContent,label:b.getAttribute('aria-label'),expanded:b.getAttribute('aria-expanded'),hidden:c.getAttribute('aria-hidden'),background:getComputedStyle(b).backgroundColor,transition:getComputedStyle(c).transitionDuration};})()`);
  assert.deepEqual(model.hit,[48,20]);assert.deepEqual(model.capsule,[26,7,11,6.5]);assert.equal(model.text,'');assert.equal(model.hidden,'true');assert.match(model.label,/展开 4 个额度卡/);assert.equal(model.background,'rgba(0, 0, 0, 0)');assert.match(model.transition,/0.18s/);
  const events=[];ipcMain.on('pet:quota-card-group-action',(event,value)=>{if(event.sender===win.webContents)events.push(value);});
  await run("document.getElementById('toggle').click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));document.getElementById('toggle').focus()");await run('new Promise(r=>setTimeout(r,200))');
  assert.equal(await run("(()=>{const e=new PointerEvent('pointerdown',{cancelable:true});document.getElementById('toggle').dispatchEvent(e);return e.defaultPrevented})()"),true,'pointer activation cannot draw a focus outline');await run("document.getElementById('toggle').dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true}))");await run('new Promise(r=>setTimeout(r,25))');assert.deepEqual(events,['keyboard','dismiss','pointer']);assert.equal(await run("document.activeElement.id"),'toggle');
  win.webContents.send('pet:quota-card-group-state',{expanded:true,count:3});await run('new Promise(r=>setTimeout(r,25))');assert.equal(await run("document.getElementById('toggle').getAttribute('aria-expanded')"),'true');assert.match(await run("document.getElementById('toggle').getAttribute('aria-label')"),/收起 3/);assert.equal(await run("getComputedStyle(document.querySelector('.capsule')).visibility"),'hidden');win.webContents.send('pet:quota-card-group-state',{expanded:false,count:3});await run('new Promise(r=>setTimeout(r,25))');
  win.webContents.send('pet:quota-card-group-state',{expanded:false,transitioning:true,count:3});await run('new Promise(r=>setTimeout(r,25))');
  assert.equal(await run("getComputedStyle(document.querySelector('.capsule')).visibility"),'hidden','collapse capture and animation must not paint the capsule over outgoing cards');
  assert.equal(await run("document.getElementById('toggle').getAttribute('aria-expanded')"),'false','logical collapsed state stays correct while its visual is deferred');
  win.webContents.send('pet:quota-card-group-state',{expanded:false,transitioning:false,count:3});await run('new Promise(r=>setTimeout(r,25))');
  assert.equal(await run("getComputedStyle(document.querySelector('.capsule')).visibility"),'visible','settled or canceled transition restores capsule');
  assert.equal(await run("getComputedStyle(document.querySelector('.capsule')).outlineStyle"),'none','collapsed capsule has no selected border even after keyboard focus');
  const out=process.env.PET_BAR_VISUAL_ARTIFACT_DIR||'/tmp/qiuqiu-bar-visual';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'capsule-focus.png'),(await win.webContents.capturePage(undefined,{stayHidden:true})).toPNG());
  assert.equal(win.isVisible(),false);win.destroy();console.log('PASS capsule 26x7 / hit 48x20 / labels / action / focus / hidden native');app.exit(0);
 }catch(error){console.error(error);win?.destroy();app.exit(1);}});
}else test('collection capsule keeps a small centered visual and accessible native hit area',{timeout:45000},async t=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'qiuqiu-bar-visual-'));try{const env={...process.env,PET_BAR_VISUAL_DATA:data};delete env.ELECTRON_RUN_AS_NODE;
  const result=await require('./helpers/run-electron-fixture')({executable:require('electron'),args:[__filename,'--bar-visual-child'],env,
   successMarker:'PASS capsule 26x7 / hit 48x20 / labels / action / focus / hidden native',timeoutMs:40000,signal:t.signal,verifiedExitGraceMs:500});
  assert.equal(result.output.split(/\r?\n/).includes('PASS capsule 26x7 / hit 48x20 / labels / action / focus / hidden native'),true);
  console.log(JSON.stringify({fixture:'quota-card-group-visual',cleanupForced:result.cleanupForced}));
 }finally{fs.rmSync(data,{recursive:true,force:true});}
});
