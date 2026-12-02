'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const ports=[
 {name:'workbuddy tasks',provider:'workbuddy',purpose:'workbuddy-task-metadata-v1',create:require('../lib/mas-workbuddy-task-access').createMasWorkBuddyTaskAccess},
 {name:'workbuddy reminders',provider:'workbuddy',purpose:'workbuddy-animation-hook-install-v1',asset:'workbuddy-desktop-hook',create:require('../lib/mas-workbuddy-event-installation').createMasWorkBuddyEventInstallation},
 {name:'zcode reminders',provider:'zcode',purpose:'zcode-animation-hook-install-v1',asset:'zcode-desktop-hook',create:require('../lib/mas-zcode-event-installation').createMasZcodeEventInstallation}
];
function fixture(t,port){
 const base=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'auxiliary-diagnostic-access-')),directory=path.join(base,'.'+port.provider);fs.mkdirSync(directory);
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 let saved=null,saveError=false,afterSave=()=>{};const picks=[],requests=[],scopes=[];
 const app={getPath:()=>base,startAccessingSecurityScopedResource:bookmark=>{scopes.push('open:'+bookmark);return()=>scopes.push('stop:'+bookmark);}};
 const storage={load:async()=>structuredClone(saved),save:async(_provider,value)=>{if(saveError)throw Object.assign(Error('synthetic failure'),{code:'GRANT_STORAGE_FAILED'});saved=structuredClone(value);afterSave();},remove:async()=>{saved=null;}};
 const dialog={showOpenDialog:async options=>{requests.push(options);assert(picks.length,'No unplanned picker');const picked=picks.shift();return typeof picked==='function'?picked():picked;}};
 const make=(options={})=>port.create({app,dialog,storage,mas:false,diagnostic:true,home:()=>base,
  ...(port.asset?{assetRoot:path.join(process.env.PET_AUTHORIZATION_ASSET_ROOT||path.join(__dirname,'../assets'),port.asset)}:{}),...options});
 const grant=(dir=directory)=>({kind:'diagnostic-user-selected',purpose:port.purpose,directory:dir});
 return{base,directory,app,storage,dialog,picks,requests,scopes,make,grant,
  pick:()=>({canceled:false,filePaths:[directory]}),get saved(){return saved;},set saved(v){saved=structuredClone(v);},
  set saveError(v){saveError=v;},set afterSave(v){afterSave=v;}};
}
for(const port of ports){
 test(port.name+': explicit diagnostic selection restores only its own purpose and never claims native scopes',async t=>{
  const f=fixture(t,port),access=f.make();assert.equal((await access.ensure()).status,'needs-authorization');assert.equal(f.requests.length,0);
  f.picks.push(f.pick());assert.equal((await access.ensure({interactive:true})).status,'stored');assert.deepEqual(f.saved,f.grant());
  assert.equal(f.requests[0].securityScopedBookmarks===true,false);assert.deepEqual(f.scopes,[]);
  assert.deepEqual(fs.readdirSync(f.directory),[],'Authorization alone writes no source configuration');
  const restored=f.make();assert.equal((await restored.ensure()).status,'stored');assert.equal(f.requests.length,1);
  if(port.asset){const uninstalled=await restored.restore({receiver:{endpoint:'http://127.0.0.1:45678/'+port.provider+'/events',token:'synthetic_receiver_capability_not_a_secret_1234567890'}});assert.equal(uninstalled.status,'not-installed');}
  else {const lease=await restored.acquire(port.provider);assert.equal(lease.directory,f.directory);assert.equal(lease.isCurrent(),true);lease.release();lease.release();}
 });
 test(port.name+': cancellation, clearPending and revoke invalidate delayed diagnostic choices',async t=>{
  const f=fixture(t,port),access=f.make();f.picks.push({canceled:true});assert.equal((await access.ensure({interactive:true})).status,'cancelled');assert.equal(f.saved,null);
  for(const action of ['clearPending','revoke']){
   let finish;f.picks.push(new Promise(resolve=>{finish=resolve;}));const pending=access.ensure({interactive:true});
   await new Promise(resolve=>setImmediate(resolve));const invalidating=access[action]();finish(f.pick());
   await assert.rejects(pending,{code:'CANCELLED'});await invalidating;assert.equal(f.saved,null);
  }
 });
 test(port.name+': wrong paths, symlinks and another purpose cannot supply diagnostic authority',async t=>{
  const f=fixture(t,port),access=f.make();
  f.saved={...f.grant(),purpose:'another-purpose'};assert.equal((await access.ensure()).status,'needs-authorization');
  const before=structuredClone(f.saved),alias=path.join(f.base,'alias','.'+port.provider);fs.mkdirSync(path.dirname(alias));fs.symlinkSync(f.directory,alias);
  for(const selected of [f.base,alias]){f.picks.push({filePaths:[selected]});assert.equal((await access.ensure({interactive:true})).status,'invalid-directory');assert.deepEqual(f.saved,before);}
  assert.deepEqual(fs.readdirSync(f.directory),[]);
 });
 test(port.name+': failed or aborted grant save preserves previous authority and touches no source files',async t=>{
  const f=fixture(t,port),access=f.make(),before=f.grant(path.join(f.base,'removed','.'+port.provider));f.saved=before;
  f.saveError=true;f.picks.push(f.pick());await assert.rejects(access.ensure({interactive:true}),{code:'GRANT_STORAGE_FAILED'});assert.deepEqual(f.saved,before);
  f.saveError=false;const controller=new AbortController();f.afterSave=()=>controller.abort();f.picks.push(f.pick());
  await assert.rejects(access.ensure({interactive:true,signal:controller.signal}),{code:'CANCELLED'});assert.deepEqual(f.saved,before);assert.deepEqual(fs.readdirSync(f.directory),[]);
 });
 test(port.name+': MAS remains bookmark-only and diagnostic/native records never cross modes',async t=>{
  const f=fixture(t,port);f.saved={...f.grant(),bookmark:'must-not-promote-diagnostic'};
  const native=f.make({mas:true,diagnostic:true});assert.equal((await native.ensure()).status,'needs-authorization');assert.equal(f.requests.length,0);
  f.picks.push({...f.pick(),bookmarks:['native']});assert.equal((await native.ensure({interactive:true})).status,'stored');assert.equal(f.saved.kind,undefined);assert.equal(f.saved.bookmark,'native');
  assert.equal(f.requests[0].securityScopedBookmarks,true);assert.equal((await f.make().ensure()).status,'needs-authorization');
  assert.equal(f.scopes.filter(v=>v.startsWith('open:')).length,f.scopes.filter(v=>v.startsWith('stop:')).length);
 });
 test(port.name+': absent MAS APIs and non-opted-in Electron never open a picker',async t=>{
  const f=fixture(t,port);delete f.app.startAccessingSecurityScopedResource;
  for(const options of [{mas:true,diagnostic:true},{mas:false,diagnostic:false}])assert.equal((await f.make(options).ensure({interactive:true})).status,'unavailable');
  assert.equal(f.requests.length,0);assert.equal(f.saved,null);
 });
 if(port.asset)test(port.name+': diagnostic install, rotate and uninstall retain transaction semantics in a synthetic directory',async t=>{
  const f=fixture(t,port),access=f.make(),settings=path.join(f.directory,port.provider==='zcode'?'cli/config.json':'settings.json');
  fs.mkdirSync(path.dirname(settings),{recursive:true});const original={keep:'synthetic-unrelated-setting'};fs.writeFileSync(settings,JSON.stringify(original)+'\n');
  f.picks.push(f.pick());assert.equal((await access.ensure({interactive:true})).status,'stored');
  const receiver={endpoint:'http://127.0.0.1:45678/'+port.provider+'/events',token:'synthetic_receiver_capability_not_a_secret_1234567890'};
  assert.equal((await access.install({receiver})).status,'installed');const installed=fs.readFileSync(settings);
  assert.equal(JSON.parse(installed).keep,original.keep);assert.equal((await access.restore({receiver:{...receiver,token:'synthetic_rotated_receiver_capability_1234567890'}})).status,'installed');assert.deepEqual(fs.readFileSync(settings),installed);
  assert.equal((await access.uninstall()).status,'uninstalled');assert.deepEqual(JSON.parse(fs.readFileSync(settings)),original);
  await access.revoke();assert.equal(f.saved,null);assert.deepEqual(f.scopes,[]);
 });
}
