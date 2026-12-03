'use strict';

const { spawn } = require('node:child_process');

// A failed assertion/deadline stays failed. Cleanup only releases this fixture's
// process group and pipes so node:test can finish the file and report its error.
module.exports = function runElectronFixture({ executable, args, env, successMarker,
  timeoutMs, timeoutMessage = 'Electron fixture timeout', signal,
  killGraceMs = 250, reapTimeoutMs = 1000, verifiedExitGraceMs }) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(Object.assign(new Error('Electron fixture cancelled'), { code: 'FIXTURE_ABORTED', output: '' }));
    const child = spawn(executable, args, { env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '', stdoutLine = '', failure, finished = false, exited = false, cleaning = false;
    let verified = false, cleanupForced = false, exitCode = null, exitSignal = null;
    let deadline, verifiedExitTimer, killTimer, reapTimer;
    const stop = value => {
      if (!child.pid) return;
      try {
        if (process.platform === 'win32') child.kill(value);
        else process.kill(-child.pid, value);
      } catch (error) {
        if (error.code !== 'ESRCH') failure ||= error;
      }
    };
    const finish = error => {
      if (finished) return;
      finished = true;
      clearTimeout(deadline); clearTimeout(verifiedExitTimer); clearTimeout(killTimer); clearTimeout(reapTimer);
      signal?.removeEventListener('abort', abort);
      stop('SIGKILL');
      child.stdout.destroy(); child.stderr.destroy();
      if (!exited) child.unref();
      if (error || failure) {
        const result = error || failure;
        result.output = output;
        result.message += '\n' + output;
        reject(result);
      } else resolve({ output, code: exitCode, signal: exitSignal, cleanupForced });
    };
    const cleanup = () => {
      if (cleaning || finished) return;
      cleaning = true;
      stop('SIGTERM');
      killTimer = setTimeout(() => stop('SIGKILL'), killGraceMs);
      reapTimer = setTimeout(() => {
        failure ||= Object.assign(new Error('Electron fixture cleanup did not complete'), { code: 'FIXTURE_CLEANUP_TIMEOUT' });
        failure.cleanupTimedOut = true;
        finish(failure);
      }, reapTimeoutMs);
    };
    const fail = error => {
      if (finished || failure) return;
      failure = error;
      clearTimeout(deadline);
      cleanup();
    };
    const abort = () => fail(Object.assign(new Error('Electron fixture cancelled'), { code: 'FIXTURE_ABORTED' }));
    deadline = setTimeout(() => fail(Object.assign(new Error(timeoutMessage), { code: 'FIXTURE_TIMEOUT' })), timeoutMs);
    signal?.addEventListener('abort', abort, { once: true });
    const append = data => { output = (output + data).slice(-65536); };
    child.stdout.on('data', data => {
      append(data);
      stdoutLine += data;
      const lines = stdoutLine.split(/\r?\n/);
      stdoutLine = lines.pop().slice(-65536);
      if (verified || failure || finished || !lines.includes(successMarker)) return;
      verified = true;
      // This opt-in is only for fixtures whose exact marker follows every DOM
      // assertion. It never turns an unverified deadline or nonzero exit green.
      if (verifiedExitGraceMs !== undefined && !exited) {
        clearTimeout(deadline);
        verifiedExitTimer = setTimeout(() => {
          if (finished || failure || exited) return;
          cleanupForced = true;
          cleanup();
        }, verifiedExitGraceMs);
      }
    });
    child.stderr.on('data', append);
    child.on('error', error => finish(error));
    child.on('exit', (code, value) => {
      exited = true;
      exitCode = code; exitSignal = value;
      clearTimeout(verifiedExitTimer);
      if (code !== 0 && !(verified && cleanupForced && ['SIGTERM', 'SIGKILL'].includes(value))) {
        failure ||= Object.assign(new Error(`Electron fixture exited with code ${code} signal ${value}`), { code: 'FIXTURE_EXIT' });
      }
      // A descendant may keep inherited stdout/stderr open after root exit.
      cleanup();
    });
    child.on('close', (code, exitSignal) => {
      if (failure) return finish(failure);
      if (code !== 0 && !(verified && cleanupForced && ['SIGTERM', 'SIGKILL'].includes(exitSignal))) return finish(Object.assign(new Error(`Electron fixture exited with code ${code} signal ${exitSignal}`), { code: 'FIXTURE_EXIT' }));
      if (!verified) return finish(Object.assign(new Error('Electron fixture exited without its success marker'), { code: 'FIXTURE_RESULT_MISSING' }));
      finish();
    });
  });
};
