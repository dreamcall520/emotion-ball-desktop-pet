'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runSnapshotProcess, verifySnapshot } = require('./helpers/verify-quota-card-snapshot-dom');

const marker = 'PASS REAL_MAIN_QUOTA_SNAPSHOT_DOM 5 checked native controls';
const script = source => ({ executable: process.execPath, args: ['-e', source],
  env: process.env, timeoutMs: 1500, exitGraceMs: 60, killGraceMs: 60 });

test('quota snapshot helper accepts a verified DOM result and normal fixture exit', async () => {
  const result = await runSnapshotProcess(script(`console.log(${JSON.stringify(marker)})`));
  assert.equal(result.code, 0);
  assert.equal(result.cleanupForced, false);
});

test('quota snapshot helper reaps its own fixture when shutdown stalls after the verified result', async () => {
  const result = await runSnapshotProcess(script(`console.log(${JSON.stringify(marker)}); setInterval(()=>{},1000)`));
  assert.equal(result.cleanupForced, true);
  assert.equal(result.signal, 'SIGTERM');
});

test('quota snapshot helper cannot turn an assertion failure after a marker into success', async () => {
  await assert.rejects(runSnapshotProcess(script(`console.log(${JSON.stringify(marker)}); process.exit(3)`)), /exited with code 3/);
});

test('quota snapshot helper rejects a zero exit without the exact DOM result', async () => {
  await assert.rejects(runSnapshotProcess(script(`console.log('unverified fixture output')`)), /without the verified DOM result/);
});

test('quota snapshot helper bounds a hung renderer that never reports a result', async () => {
  await assert.rejects(runSnapshotProcess(script(`console.log('READY REAL_MAIN_QUOTA_SNAPSHOT_DOM'); setInterval(()=>{},1000)`)), /Timed out waiting for the verified DOM result/);
});

test('quota snapshot helper bounds Electron startup independently of renderer work', async () => {
  const options = script(`setInterval(()=>{},1000)`);
  options.startupTimeoutMs = 150;
  await assert.rejects(runSnapshotProcess(options), /Timed out waiting for Electron readiness/);
});

test('quota snapshot helper kills a fixture that ignores graceful cleanup', async () => {
  const result = await runSnapshotProcess(script(`process.on('SIGTERM',()=>{}); console.log(${JSON.stringify(marker)}); setInterval(()=>{},1000)`));
  assert.equal(result.cleanupForced, true);
  assert.equal(result.signal, 'SIGKILL');
});

test('quota snapshot helper retries only pre-READY startup once with a new disposable profile', async () => {
  const files = [], retries = [];
  await verifySnapshot({ example:'synthetic snapshot' }, { executable:process.execPath,
    onRetry:message=>retries.push(message), run:async options=>{
      const file=options.args.at(-1);
      files.push(file);
      assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')), { example:'synthetic snapshot' });
      if(files.length===1)throw Object.assign(Error('startup did not complete'),{code:'QUOTA_FIXTURE_STARTUP_TIMEOUT',ready:false});
      assert.notEqual(path.dirname(files[0]),path.dirname(file));
      assert.equal(fs.existsSync(path.dirname(files[0])),false);
      return {cleanupForced:false};
    }});
  assert.equal(files.length,2);assert.equal(retries.length,1);
  assert(files.every(file=>!fs.existsSync(path.dirname(file))));
});

test('quota snapshot helper still fails when both isolated starts never reach READY', async () => {
  let attempts=0;const retries=[];
  await assert.rejects(verifySnapshot({}, {executable:process.execPath,onRetry:message=>retries.push(message),run:async()=>{
    attempts++;throw Object.assign(Error('startup did not complete'),{code:'QUOTA_FIXTURE_STARTUP_TIMEOUT',ready:false});
  }}), /startup did not complete/);
  assert.equal(attempts,2);assert.equal(retries.length,1);
});

test('quota snapshot helper never retries rendering, assertion or nonzero-exit failures', async () => {
  for(const error of [Object.assign(Error('startup timeout raced with READY'),{code:'QUOTA_FIXTURE_STARTUP_TIMEOUT',ready:true}),
    Object.assign(Error('rendering timed out'),{code:'QUOTA_FIXTURE_RESULT_TIMEOUT',ready:true}),
    Object.assign(Error('assertion failed'),{code:'QUOTA_FIXTURE_EXIT',ready:true}),
    Object.assign(Error('exited nonzero before ready'),{code:'QUOTA_FIXTURE_EXIT',ready:false})]){
    let attempts=0;
    await assert.rejects(verifySnapshot({}, {executable:process.execPath,onRetry:()=>assert.fail('must not retry'),run:async()=>{attempts++;throw error;}}), value=>value===error);
    assert.equal(attempts,1);
  }
});
