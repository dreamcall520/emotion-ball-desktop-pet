'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const runElectronFixture = require('./helpers/run-electron-fixture');

const marker = 'FIXTURE_ASSERTIONS_OK';
const options = source => ({ executable: process.execPath, args: ['-e', source], env: process.env,
  successMarker: marker, timeoutMs: 500, timeoutMessage: 'fixture deadline', killGraceMs: 50, reapTimeoutMs: 500 });
const gone = pid => { assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' }); };

test('fixture accepts only a complete success marker and natural zero exit', async () => {
  const result = await runElectronFixture(options(`console.log(${JSON.stringify(marker)})`));
  assert.match(result.output, /^FIXTURE_ASSERTIONS_OK\n$/);
  assert.equal(result.code, 0);
  assert.equal(result.cleanupForced, false);
});

test('fixture rejects zero exit without its complete success marker', async () => {
  await assert.rejects(runElectronFixture(options(`console.log('incomplete FIXTURE_ASSERTIONS_OK')`)), /without.*success marker/);
});

test('fixture preserves a nonzero failure even after a success marker', async () => {
  await assert.rejects(runElectronFixture(options(`console.log(${JSON.stringify(marker)}); process.exit(3)`)), /code 3/);
});

test('fixture timeout remains failed and reaps a child that ignores TERM', async () => {
  let failure;
  const started = Date.now();
  await assert.rejects(runElectronFixture(options(`process.on('SIGTERM',()=>{}); console.log('PID '+process.pid); console.log(${JSON.stringify(marker)}); setInterval(()=>{},1000)`)), error => {
    failure = error;
    return error.code === 'FIXTURE_TIMEOUT' && /fixture deadline/.test(error.message);
  });
  assert(Date.now() - started < 1800, 'timeout plus cleanup is bounded');
  const pid = Number(failure.output.match(/PID (\d+)/)?.[1]);
  assert(pid > 0, 'fixture started before deadline');
  gone(pid);
});

test('fixture cancellation is failed and cleans up its owned child', async () => {
  const controller = new AbortController();
  const configured = options(`process.on('SIGTERM',()=>{}); console.log('PID '+process.pid); setInterval(()=>{},1000)`);
  configured.signal = controller.signal;
  const timer = setTimeout(() => controller.abort(), 200);
  try {
    await assert.rejects(runElectronFixture(configured), error => {
      assert.equal(error.code, 'FIXTURE_ABORTED');
      const pid = Number(error.output.match(/PID (\d+)/)?.[1]);
      assert(pid > 0);
      gone(pid);
      return true;
    });
  } finally { clearTimeout(timer); }
});

test('fixture reaps descendants that retain pipes after the root exits', { skip: process.platform === 'win32' }, async () => {
  const source = `const {spawn}=require('node:child_process'); const descendant=spawn(process.execPath,['-e','process.on("SIGTERM",()=>{});setInterval(()=>{},1000)'],{stdio:'inherit'}); console.log('DESC '+descendant.pid);console.log(${JSON.stringify(marker)});setTimeout(()=>process.exit(0),100)`;
  const result = await runElectronFixture(options(source));
  const pid = Number(result.output.match(/DESC (\d+)/)?.[1]);
  assert(pid > 0);
  gone(pid);
});

test('fixture spawn failure is bounded and never treated as success', async () => {
  const configured = options('');
  configured.executable = '/qiuqiu-test-missing-executable';
  await assert.rejects(runElectronFixture(configured), { code: 'ENOENT' });
});

test('verified fixture separately bounds Cocoa cleanup after its complete stdout result', async () => {
  const configured = options(`console.log(${JSON.stringify(marker)});setInterval(()=>{},1000)`);
  configured.verifiedExitGraceMs = 60;
  const result = await runElectronFixture(configured);
  assert.equal(result.cleanupForced, true);
  assert.equal(result.code, null);
  assert.equal(result.signal, 'SIGTERM');
});

test('verified fixture accepts a success line split across stdout chunks', async () => {
  const configured = options(`process.stdout.write('FIXTURE_');setTimeout(()=>{console.log('ASSERTIONS_OK');setInterval(()=>{},1000)},20)`);
  configured.verifiedExitGraceMs = 60;
  const result = await runElectronFixture(configured);
  assert.equal(result.cleanupForced, true);
});

test('verified fixture still fails if TERM cleanup exits with a nonzero code', async () => {
  const configured = options(`process.on('SIGTERM',()=>process.exit(3));console.log(${JSON.stringify(marker)});setInterval(()=>{},1000)`);
  configured.verifiedExitGraceMs = 60;
  await assert.rejects(runElectronFixture(configured), /code 3/);
});

test('verified fixture cannot accept marker substrings, stderr markers or incomplete stdout lines', async () => {
  for (const source of [
    `console.log('prefix '+${JSON.stringify(marker)})`,
    `console.error(${JSON.stringify(marker)})`,
    `process.stdout.write(${JSON.stringify(marker)})`
  ]) {
    const configured = options(source + ';setInterval(()=>{},1000)');
    configured.verifiedExitGraceMs = 60;
    await assert.rejects(runElectronFixture(configured), { code: 'FIXTURE_TIMEOUT' });
  }
});

test('verified fixture cleanup deadline remains failed after the complete result', async () => {
  const configured = options(`process.on('SIGTERM',()=>{});console.log(${JSON.stringify(marker)});setInterval(()=>{},1000)`);
  configured.verifiedExitGraceMs = 60;
  configured.killGraceMs = 250;
  configured.reapTimeoutMs = 40;
  await assert.rejects(runElectronFixture(configured), { code: 'FIXTURE_CLEANUP_TIMEOUT' });
});
