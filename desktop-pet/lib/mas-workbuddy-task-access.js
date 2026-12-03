'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {createSelectedDirectoryAccess}=require('./selected-directory-access');
const PURPOSE='workbuddy-task-metadata-v1';
const fail=code=>Object.assign(new Error(code),{code});

// Task metadata has its own consent and bookmark; account-client grants never
// supply this authority. No source database is opened by the authorization port.
function createMasWorkBuddyTaskAccess({app,dialog,storage,mas=process.mas===true,diagnostic=false,directDistribution=false,
 home=()=>process.mas===true?os.userInfo().homedir:app.getPath('home')}={}){
 if(!app||!dialog||!storage)throw new TypeError('app, dialog and storage required');
 if (directDistribution && diagnostic) throw new TypeError('Website and diagnostic directory authority must stay separate');
 const diagnosticProcess = diagnostic === true && mas !== true;
 const selectedAuthority = createSelectedDirectoryAccess({ app, mas, directDistribution });
 const authority = diagnosticProcess ? {
   supported: true, dialogOptions: {},
   matches: grant => grant?.kind === 'diagnostic-user-selected' && !Object.hasOwn(grant, 'bookmark') && !Object.hasOwn(grant, 'accessKind'),
   start: () => () => {},
   fromSelection: picked => picked?.filePaths?.length === 1 && !picked.bookmarks?.length
     ? { directory: picked.filePaths[0], kind: 'diagnostic-user-selected' } : null
 } : selectedAuthority;
 const supported = authority.supported;
 let pending=Promise.resolve(),epoch=0,selectionEpoch=0,closed=false;
 const valid=g=>g?.purpose===PURPOSE&&typeof g.directory==='string'&&path.isAbsolute(g.directory)&&
   !g.directory.includes('\0')&&path.basename(g.directory)==='.workbuddy'&&(diagnosticProcess||g.kind===undefined)&&authority.matches(g);
 async function lease(grant){
  if(!supported||closed||!valid(grant))throw fail('DIRECTORY_ACCESS_REQUIRED');
  const owner=epoch;let stop,released=false;
  try{stop=authority.start(grant);}catch{throw fail('DIRECTORY_ACCESS_REQUIRED');}
  if(typeof stop!=='function')throw fail('DIRECTORY_ACCESS_REQUIRED');
  const release=()=>{if(!released){released=true;try{stop();}catch{}}};
  try{
   const stat=await fs.lstat(grant.directory);
   if(!stat.isDirectory()||stat.isSymbolicLink()||await fs.realpath(grant.directory)!==path.resolve(grant.directory))throw fail('DIRECTORY_ACCESS_REQUIRED');
   if(owner!==epoch||closed)throw fail('CANCELLED');
  }catch(error){release();throw fail(error.code==='CANCELLED'?'CANCELLED':'DIRECTORY_ACCESS_REQUIRED');}
  return{directory:grant.directory,release,isCurrent:()=>owner===epoch&&!closed};
 }
 function ensure({interactive=false,signal}={}){
  const requested=selectionEpoch;
  const current=pending.catch(()=>{}).then(async()=>{
   const check=()=>{if(closed||signal?.aborted||requested!==selectionEpoch)throw fail('CANCELLED');};check();
   if(!supported)return{status:'unavailable'};
   const before=await storage.load('workbuddy');check();
   try{const currentLease=await lease(before);currentLease.release();check();return{status:'stored'};}catch(error){if(error.code==='CANCELLED')throw error;}
   if(!interactive)return{status:'needs-authorization'};
   const picked=await dialog.showOpenDialog({title:'授权 WorkBuddy 任务目录',buttonLabel:'允许读取任务',
    defaultPath:path.join(home(),'.workbuddy'),
    properties:['openDirectory','showHiddenFiles'],...authority.dialogOptions});check();
   if(picked?.canceled)return{status:'cancelled'};
   const selectedGrant=authority.fromSelection(picked);if(!selectedGrant)throw fail('DIRECTORY_ACCESS_REQUIRED');
   const grant={purpose:PURPOSE,...selectedGrant};
   try{const verification=await lease(grant);verification.release();}catch(error){if(error.code==='CANCELLED')throw error;return{status:'invalid-directory'};}
   check();await storage.save('workbuddy',grant);
   try{check();}catch(error){if(before)await storage.save('workbuddy',before);else await storage.remove('workbuddy');throw error;}
   epoch++;return{status:'stored'};
  });
  pending=current.then(()=>{},()=>{});return current;
 }
 return{ensure,
  async acquire(provider){
   if(provider!=='workbuddy')throw fail('INVALID_PROVIDER');const owner=epoch;await pending;
   if(owner!==epoch||closed)throw fail('CANCELLED');return lease(await storage.load('workbuddy'));
  },
  revoke(){epoch++;selectionEpoch++;const current=pending.catch(()=>{}).then(async()=>{await storage.remove('workbuddy');return{status:'needs-authorization'};});pending=current.then(()=>{},()=>{});return current;},
  clearPending(){selectionEpoch++;},
  close(){closed=true;epoch++;selectionEpoch++;}
 };
}
module.exports={createMasWorkBuddyTaskAccess};
