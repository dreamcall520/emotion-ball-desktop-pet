'use strict';
const { chromium } = require('/Users/owen/.npm/_npx/31e32ef8478fbf80/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const ledger = '/Users/owen/Library/Application Support/球球喝水开发版/hydration.json';
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9384');
  try {
    const settings = browser.contexts().flatMap(context => context.pages()).find(page => page.url().endsWith('/global-settings.html'));
    assert(settings);
    const frame = settings.frameLocator('#hydration-settings-frame');
    await frame.locator('[data-record-action="clear-today"]').waitFor();
    const before = digest(ledger), dialogs = [];
    for (const action of ['undo-confirm', 'clear-today']) {
      await frame.locator(`[data-record-action="${action}"]`).click();
      let cancelled;
      for (let attempt = 0; attempt < 15; attempt++) {
        try {
          cancelled = JSON.parse(execFileSync('/tmp/qiuqiu-cancel-hydration-confirmation', [], { encoding: 'utf8', timeout: 5000 }));
          break;
        } catch (error) {
          if (error.status !== 3) throw error;
          await new Promise(resolve => setTimeout(resolve, 150));
        }
      }
      assert.equal(cancelled?.cancelled, true, 'Only the native cancel button is allowed');
      const child = settings.frames().find(item => /hydration-ui\/panel\.html/.test(item.url()));
      await child.waitForFunction(() => !window.HydrationUI.isBusy());
      assert.equal(await child.evaluate(() => document.querySelector('#settings-toast').hidden), true);
      assert.equal(digest(ledger), before, 'Cancelling must not delete or rewrite real records');
      dialogs.push({ action, ...cancelled });
    }
    await settings.screenshot({ path: path.join(__dirname, 'live-settings.png') });
    const state = await settings.evaluate(() => window.qiuqiuSettings.hydrationGet());
    const result = { build: '1796095099', dialogs, ledgerByteIdentical: true, entryCount: JSON.parse(fs.readFileSync(ledger)).entries.length,
      buttons: await frame.locator('[data-record-action]').allTextContents(), settingsOpened: true,
      scope: 'Actual developer App: both native confirmation dialogs opened and cancelled; positive deletion only tested in isolated profiles',
      todayCount: state.count };
    fs.writeFileSync(path.join(__dirname, 'live-cancellation.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
