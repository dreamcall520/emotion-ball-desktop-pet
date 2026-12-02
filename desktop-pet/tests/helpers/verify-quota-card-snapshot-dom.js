// The input is a real main-process settings snapshot, not a hand-written menu fixture.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const DISPLAY_IDS={codex:'/codex-menu/codex-quota-visible',api:'/codex-menu/openai-api-menu/openai-api-visible',zcode:'/zcode-menu/zcode-quota-visible',workbuddy:'/workbuddy-quota-visible',balance:'/api-balance-menu/api-balance-visible'};
const READY_MARKER='READY REAL_MAIN_QUOTA_SNAPSHOT_DOM';
const SUCCESS_MARKER='PASS REAL_MAIN_QUOTA_SNAPSHOT_DOM 5 checked native controls';

// DOM assertions are the result; Electron's Cocoa shutdown is fixture cleanup.
// Some hidden macOS runs reach app.exit() but leave the native run loop alive.
function runSnapshotProcess({executable,args,env,startupTimeoutMs=10000,timeoutMs=20000,exitGraceMs=500,killGraceMs=250}){
 return new Promise((resolve,reject)=>{
  const child=require('node:child_process').spawn(executable,args,{env,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']});
  let output='',lineBuffer='',ready=false,verified=false,cleanupForced=false,finished=false,failure=null,exitTimer,killTimer;
  const stop=signal=>{if(!child.pid)return;try{if(process.platform==='win32')child.kill(signal);else process.kill(-child.pid,signal);}catch(error){if(error.code!=='ESRCH')failure ||= error;}};
  const finish=(error,value)=>{if(finished)return;finished=true;clearTimeout(startupTimer);clearTimeout(totalTimer);clearTimeout(exitTimer);clearTimeout(killTimer);stop('SIGKILL');error?reject(error):resolve(value);};
  const expire=(message,code)=>{failure=Object.assign(Error(message+'\n'+output),{code,ready});stop('SIGKILL');};
  const startupTimer=setTimeout(()=>expire('Timed out waiting for Electron readiness','QUOTA_FIXTURE_STARTUP_TIMEOUT'),startupTimeoutMs);
  const totalTimer=setTimeout(()=>expire('Timed out waiting for the verified DOM result','QUOTA_FIXTURE_RESULT_TIMEOUT'),timeoutMs);
  const append=value=>{output=(output+value).slice(-32768);};
  child.stdout.on('data',value=>{
   append(value);lineBuffer+=value;
   const lines=lineBuffer.split(/\r?\n/);lineBuffer=lines.pop();
   for(const line of lines){
    if(line===READY_MARKER){ready=true;clearTimeout(startupTimer);}
    if(line!==SUCCESS_MARKER||verified)continue;
    ready=true;verified=true;clearTimeout(startupTimer);
    exitTimer=setTimeout(()=>{
     cleanupForced=true;stop('SIGTERM');
     killTimer=setTimeout(()=>stop('SIGKILL'),killGraceMs);
    },exitGraceMs);
   }
  });
  child.stderr.on('data',append);
  child.on('error',error=>finish(error));
  child.on('exit',(code,signal)=>{
   if(failure){failure.ready=ready;return finish(failure);}
   if(code===0&&verified||verified&&cleanupForced&&['SIGTERM','SIGKILL'].includes(signal))return finish(null,{code,signal,cleanupForced});
   finish(Object.assign(Error(code===0?'Fixture exited without the verified DOM result\n'+output:'Quota snapshot fixture exited with code '+code+' signal '+signal+'\n'+output),{code:'QUOTA_FIXTURE_EXIT',ready}));
  });
 });
}
if(process.versions.electron&&process.argv.includes('--quota-snapshot-dom')){
 const {app,BrowserWindow,session}=require('electron');const file=process.argv[process.argv.indexOf('--quota-snapshot-dom')+1];const input=JSON.parse(fs.readFileSync(file,'utf8'));
 const data=path.join(path.dirname(file),'userData');fs.mkdirSync(data);app.setPath('userData',data);app.setActivationPolicy('accessory');
 app.whenReady().then(async()=>{console.log(READY_MARKER);let win;try{
 const root=process.env.PET_SETTINGS_SOURCE_ROOT||path.resolve(__dirname,'../../..');
 session.defaultSession.webRequest.onBeforeRequest((d,done)=>done({cancel:/^https?:/.test(d.url)||/\/global-settings-renderer\.js$/.test(d.url)}));
 win=new BrowserWindow({width:1080,height:820,show:false,webPreferences:{contextIsolation:false,nodeIntegration:false}});await win.loadFile(path.join(root,'desktop-pet/global-settings.html'));
 const run=code=>win.webContents.executeJavaScript(code);
 await run(`window.snapshot=${JSON.stringify({...input,initialView:'quota-cards'})};window.qiuqiuSettings={get:async()=>snapshot,act:async()=>({snapshot}),saveQuotaCards:async()=>({ok:true,config:snapshot.quotaCards,snapshot}),onNavigate(){},onPetSleepState(){return ()=>{}}};void 0`);
 await run(fs.readFileSync(path.join(root,'desktop-pet/global-settings-renderer.js'),'utf8'));
 const deadline=Date.now()+3000;while(!await run("document.querySelector('[data-settings-section=quota-cards]')!==null")){if(Date.now()>deadline)throw Error('Main snapshot did not open quota card management');await new Promise(r=>setTimeout(r,16));}
 const rows=await run(`Object.fromEntries([...document.querySelectorAll('[data-quota-card]')].map(row=>{const checkbox=[...row.querySelectorAll('input[type=checkbox]')].find(e=>e.getAttribute('aria-label')?.endsWith('显示额度卡'));return [row.dataset.quotaCard,{action:checkbox?.dataset.action,checked:checkbox?.checked,nativeChecked:checkbox?.matches(':checked')}]}))`);
 for(const [source,id]of Object.entries(DISPLAY_IDS)){assert.equal(rows[source]?.action,id,source+' uses main menu leaf');assert.equal(rows[source]?.checked,true,source+' real preference reaches DOM');assert.equal(rows[source]?.nativeChecked,true,source+' native checkbox accessibility state');}
 assert.equal(win.isVisible(),false);win.destroy();console.log(SUCCESS_MARKER);app.exit(0);
 }catch(error){console.error(error.stack);win?.destroy();app.exit(1);}});
}else{
 async function verify(snapshot,{run=runSnapshotProcess,executable,onRetry=message=>process.stderr.write(message)}={}){
  for(let attempt=0;attempt<2;attempt++){
   const dir=fs.mkdtempSync(path.join(os.tmpdir(),'quota-snapshot-dom-')),file=path.join(dir,'snapshot.json');
   try{
    fs.writeFileSync(file,JSON.stringify(snapshot),{mode:0o600});
    const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
    const result=await run({executable:executable||require('electron'),args:[__filename,'--quota-snapshot-dom',file],env});
    if(result.cleanupForced)process.stderr.write('Quota snapshot DOM assertions passed; reaped the fixture after Electron shutdown stalled.\n');
    return;
   }catch(error){
    if(attempt!==0||error.code!=='QUOTA_FIXTURE_STARTUP_TIMEOUT'||error.ready!==false)throw error;
    onRetry('Quota snapshot Electron did not reach READY; retrying once with a new isolated profile.\n');
   }finally{fs.rmSync(dir,{recursive:true,force:true});}
  }
 }
 module.exports=verify;
 module.exports.runSnapshotProcess=runSnapshotProcess;
 module.exports.verifySnapshot=verify;
}
