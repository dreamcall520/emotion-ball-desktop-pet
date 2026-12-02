'use strict';
const { chromium } = require('/Users/owen/.npm/_npx/31e32ef8478fbf80/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const profile = '/Users/owen/Library/Application Support/球球喝水开发版';
const app = '/Users/owen/Documents/ChatGPT/F03｜球球桌面宠物/output/喝水组件开发版-20261128/球球喝水开发版.app';
const digest = name => createHash('sha256').update(fs.readFileSync(path.join(profile, name))).digest('hex');
(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9384');
  try {
    const settings = browser.contexts().flatMap(context => context.pages()).find(page => page.url().endsWith('/global-settings.html'));
    assert(settings, 'The current developer settings page must already be open');
    const frame = settings.frameLocator('#hydration-settings-frame');
    await frame.locator('[data-record-action="clear-today"]').waitFor();
    const before = { ledger: digest('hydration.json'), settings: digest('settings.json') }, dialogs = [];
    for (const [action, title] of [['undo-confirm', '撤销上一杯'], ['clear-today', '清空今日记录']]) {
      assert.equal(await frame.locator(`[data-record-action="${action}"]`).isEnabled(), true, 'Do not create records just to test a confirmation');
      await frame.locator(`[data-record-action="${action}"]`).click();
      const modal = settings.locator('dialog.hydration-confirmation[open]');
      await modal.waitFor();
      assert.equal(await modal.locator('h2').textContent(), title);
      assert.equal(await modal.locator('.hydration-confirmation-cancel').evaluate(node => document.activeElement === node), true);
      const layout = await modal.evaluate(node => {
        const r = node.getBoundingClientRect();
        return { parentPage: node.ownerDocument === document, width: r.width, height: r.height,
          viewport: { width: innerWidth, height: innerHeight }, overflow: node.scrollWidth > node.clientWidth,
          text: node.innerText, appearance: document.documentElement.dataset.appearance };
      });
      assert.equal(layout.overflow, false);
      assert(layout.width <= layout.viewport.width && layout.height <= layout.viewport.height);
      await modal.screenshot({ path: path.join(__dirname, `live-${action}.png`) });
      if (action === 'undo-confirm') await modal.locator('.hydration-confirmation-cancel').click();
      else await settings.keyboard.press('Escape');
      await modal.waitFor({ state: 'detached' });
      const child = settings.frames().find(item => /hydration-ui\/panel\.html/.test(item.url()));
      await child.waitForFunction(() => !window.HydrationUI.isBusy());
      assert.equal(await child.evaluate(() => document.querySelector('#settings-toast').hidden), true);
      assert.equal(digest('hydration.json'), before.ledger, 'Cancel must not delete or rewrite actual records');
      assert.equal(digest('settings.json'), before.settings, 'Cancel must preserve preferences');
      dialogs.push({ action, title, cancelledBy: action === 'undo-confirm' ? '取消' : 'Escape', ...layout });
    }
    await settings.screenshot({ path: path.join(__dirname, 'live-settings.png') });
    const state = await settings.evaluate(() => window.qiuqiuSettings.hydrationGet());
    const result = {
      build: execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleVersion', 'raw', path.join(app, 'Contents/Info.plist')], { encoding: 'utf8' }).trim(),
      dialogs, ledgerByteIdentical: true, settingsByteIdentical: true,
      entryCount: JSON.parse(fs.readFileSync(path.join(profile, 'hydration.json'))).entries.length, todayCount: state.count,
      scope: 'Actual developer App opened both parent-page glass dialogs and cancelled only; positive deletion was tested exclusively with isolated fixtures'
    };
    fs.writeFileSync(path.join(__dirname, 'live-cancellation.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify(result));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
