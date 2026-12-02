'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {EventEmitter} = require('node:events');
const {pathToFileURL} = require('node:url');
const {createRequire} = require('node:module');

function handler(provider, result) {
  const sourceRoot = process.env.PET_SETTINGS_SOURCE_ROOT || path.resolve(__dirname, '../..');
  const filename = path.join(sourceRoot, 'desktop-pet/main.js');
  const source = fs.readFileSync(filename, 'utf8');
  const start = source.indexOf("ipcMain.handle('pet:global-" + provider + "-connection'");
  const end = source.indexOf('\n  });', start);
  assert(start > 0 && end > start, 'Load the actual main-process IPC handler');
  const writes = [], owner = new EventEmitter();
  const settings = {workbuddyTasksEnabled:true,workbuddyNotificationsEnabled:true,zcodeTasksEnabled:true,zcodeNotificationsEnabled:true};
  const answer = async () => { if (result.throwCode) throw Object.assign(new Error('Synthetic cancellation'), {code:result.throwCode}); return {status:result.status}; };
  let callback;
  const context = {ipcMain:{handle:(_channel, fn)=>{callback=fn;}},FIRST_RELEASE:true,
    fromGlobalSettings:()=>true,path,pathToFileURL,require:createRequire(filename),__dirname:path.join(sourceRoot,'desktop-pet'),
    globalSettingsBusy:false,globalSettingsWindow:owner,AbortController,settings,settingsFile:'synthetic-settings',
    saveSettings:(_file,value)=>{writes.push(structuredClone(value));return value;},
    globalSettingsSnapshot:()=>({}),writeError:()=>{},
    workbuddyQuotaConnection:{authorizeTasks:answer},zcodeQuotaConnection:{authorizeTasks:answer},
    workbuddyNotifications:{enable:answer},zcodeNotifications:{enable:answer}};
  vm.runInNewContext(source.slice(start,end+7),context,{filename});
  const event={sender:{getURL:()=>pathToFileURL(path.join(sourceRoot,'desktop-pet/global-settings.html')).href}};
  return {run:action=>callback(event,action),writes,settings:()=>context.settings,owner};
}

for (const provider of ['workbuddy','zcode']) {
  for (const action of ['tasks-authorize','notifications-enable']) {
    test(provider+' '+action+': cancelling selection preserves existing preferences',async()=>{
      const flow=handler(provider,{status:'cancelled'});
      const result=await flow.run(action);
      assert.equal(result.status,'cancelled');
      assert.equal(flow.writes.length,0,'Cancellation cannot save an off preference');
      assert.equal(flow.settings()[provider+(action==='tasks-authorize'?'TasksEnabled':'NotificationsEnabled')],true);
      assert.equal(flow.owner.listenerCount('hide'),0);
      assert.equal(flow.owner.listenerCount('closed'),0);
    });
    test(provider+' '+action+': aborted selection is a cancellation rather than an error',async()=>{
      const flow=handler(provider,{throwCode:'CANCELLED'});
      const result=await flow.run(action);
      assert.equal(result.status,'cancelled');
      assert.equal(flow.writes.length,0);
    });
    test(provider+' '+action+': successful authorization persists the enabled preference',async()=>{
      const flow=handler(provider,{status:action==='tasks-authorize'?'stored':'ready'});
      await flow.run(action);
      assert.equal(flow.writes.length,1);
      assert.equal(flow.settings()[provider+(action==='tasks-authorize'?'TasksEnabled':'NotificationsEnabled')],true);
    });
  }
}
