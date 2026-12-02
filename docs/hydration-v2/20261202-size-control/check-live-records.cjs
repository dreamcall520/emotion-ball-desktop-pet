'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('/Users/owen/.npm/_npx/31e32ef8478fbf80/node_modules/playwright');
const evidence = __dirname;
const profile = '/Users/owen/Library/Application Support/球球喝水开发版';
const snapshot = () => Object.fromEntries(['hydration.json', 'settings.json'].map(name => {
  const data = fs.readFileSync(path.join(profile, name));
  return [name, { sha256: createHash('sha256').update(data).digest('hex'), bytes: data.length,
    ...(name === 'hydration.json' ? { entryCount: JSON.parse(data).entries.length } : {}) }];
}));
(async () => {
  const before = snapshot();
  const expected = JSON.parse(fs.readFileSync(path.join(evidence, 'immediate-pre-update-data.json')));
  for (const name of Object.keys(before)) assert.equal(before[name].sha256, expected[name].sha256, name + ': update/startup must preserve current data');
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9384');
  try {
    let page, frame;
    for (let attempt = 0; attempt < 80; attempt++) {
      page = browser.contexts().flatMap(context => context.pages()).find(item => item.url().includes('/global-settings.html'));
      frame = page?.frames().find(item => item.url().includes('/hydration-ui/panel.html'));
      if (frame && await frame.evaluate(() => Boolean(window.HydrationUI?.getState() && !document.getElementById('records-panel').hidden))) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert(frame, 'current developer settings panel loaded');
    await frame.locator('#records-panel').scrollIntoViewIfNeeded();
    const result = await frame.evaluate(() => {
      const state = window.HydrationUI.getState(), selected = window.HydrationRecords.getState().selectedDate;
      const day = state.days.find(value => value.date === selected);
      const text = id => document.getElementById(id).textContent;
      return { day: state.day, selectedDate: selected, total: day.entries.reduce((sum, entry) => sum + entry.ml, 0),
        count: day.entries.length, totalText: text('records-day-amount'), countText: text('records-entry-count'),
        goalText: text('records-day-goal'), sections: ['records-trend-title', 'records-details-title'].map(text),
        tableHeading: text('records-list-heading'), achieved: !document.getElementById('records-goal-achieved').hidden,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches };
    });
    assert.equal(result.totalText, result.total.toLocaleString('en-US'));
    assert.equal(result.countText, result.count.toLocaleString('en-US') + ' 条');
    assert.deepEqual(result.sections, ['饮水趋势', '单日明细']);
    assert.equal(result.tableHeading.replace(/\s/g, ''), '时间饮水量');
    let liveCelebration = 'not attempted: selected personal day has not reached goal';
    if (result.achieved) {
      await frame.locator('#records-goal-achieved').scrollIntoViewIfNeeded();
      await new Promise(resolve => setTimeout(resolve, 100));
      await frame.locator('#records-goal-achieved').click();
      const count = await frame.locator('#records-celebration > *').count();
      if (!result.reducedMotion) assert(count > 0, 'manual badge click creates local celebration');
      else assert.equal(count, 0, 'reduced motion keeps particles disabled');
      await new Promise(resolve => setTimeout(resolve, 350));
      await frame.locator('#records-panel').screenshot({ path: path.join(evidence, 'live-records-celebration.png') });
      await frame.waitForFunction(() => document.getElementById('records-celebration').childElementCount === 0, null, { timeout: 5000 });
      assert.equal(await frame.locator('#records-celebration > *').count(), 0, 'animation cleans up');
      liveCelebration = result.reducedMotion ? 'reduced-motion respected' : 'manual replay and cleanup passed';
    }
    await frame.locator('#records-panel').screenshot({ path: path.join(evidence, 'live-records.png') });
    const badge = await frame.evaluate(() => {
      const node=document.getElementById('records-goal-achieved'),style=getComputedStyle(node);
      return { color:style.color, background:style.backgroundColor, backgroundImage:style.backgroundImage,
        boxShadow:style.boxShadow, circleCount:node.querySelectorAll('circle').length,
        path:node.querySelector('path').getAttribute('d') };
    });
    assert.equal(badge.backgroundImage, 'none', 'badge uses the approved light surface');
    assert.equal(badge.boxShadow, 'none', 'badge has no raised shadow');
    assert.equal(badge.circleCount, 0, 'badge uses a line check');
    await frame.locator('#settings-tab-widget').click();
    await frame.locator('#settings-panel').scrollIntoViewIfNeeded();
    const widgetSettings = await frame.evaluate(() => {
      const info=document.getElementById('system-widget-info'),card=[...document.querySelectorAll('.card')].find(node=>node.getBoundingClientRect().width>0);
      const status=card.querySelector('.goal-status');
      return { heading:info.querySelector('h3').firstChild.textContent,
        support:info.querySelector('h3 span').textContent, tip:info.querySelector('p').textContent,
        available:!info.hidden, shapes:document.querySelectorAll('#widget-panel [data-style]').length,
        colors:document.querySelectorAll('#widget-panel [data-settings-color]').length,
        appearance:document.body.dataset.appearance, statusColor:getComputedStyle(status).color,
        sizeAlignment:(()=>{
          const track=document.querySelector('#widget-panel .card-size-options'),r=track.getBoundingClientRect(),s=getComputedStyle(track);
          return {bounds:{left:r.left+parseFloat(s.borderLeftWidth)+parseFloat(s.paddingLeft),
            right:r.right-parseFloat(s.borderRightWidth)-parseFloat(s.paddingRight),
            top:r.top+parseFloat(s.borderTopWidth)+parseFloat(s.paddingTop),
            bottom:r.bottom-parseFloat(s.borderBottomWidth)-parseFloat(s.paddingBottom)},
            buttons:[...track.querySelectorAll('button')].map(button=>({size:button.dataset.cardSize,
              selected:button.getAttribute('aria-pressed')==='true',rect:button.getBoundingClientRect().toJSON()}))};
        })() };
    });
    assert.equal(widgetSettings.heading, '添加到系统桌面');
    assert.equal(widgetSettings.support, '小号 · 中号');
    assert.equal(widgetSettings.shapes, 6);
    assert.equal(widgetSettings.colors, 5);
    assert.equal(widgetSettings.tip, '右键桌面 → 编辑小组件，搜索「球球」。');
    for (const item of widgetSettings.sizeAlignment.buttons) {
      const bounds=widgetSettings.sizeAlignment.bounds;
      assert(item.rect.top>=bounds.top-.5&&item.rect.bottom<=bounds.bottom+.5, 'size background stays within track vertical padding');
      assert(item.rect.left>=bounds.left-.5&&item.rect.right<=bounds.right+.5, 'size background stays within track horizontal padding');
    }
    assert.equal(widgetSettings.statusColor, widgetSettings.appearance === 'dark' ? 'rgb(255, 155, 184)' : 'rgb(223, 71, 115)');
    await frame.locator('#settings-panel').screenshot({ path:path.join(evidence,'live-widget-settings.png') });
    const after = snapshot();
    assert.deepEqual(after, before, 'no personal record or preferences changed');
    const report = { passed: true, ...result, badge, widgetSettings, liveCelebration, ledgerAndSettingsByteIdentical: true,
      personalRecordActionsPerformed: false, appBuild: JSON.parse(fs.readFileSync(path.join(evidence, 'update-receipt.json'))).build };
    fs.writeFileSync(path.join(evidence, 'live-records.json'), JSON.stringify(report, null, 2) + '\n');
    fs.writeFileSync(path.join(evidence, 'data-preserved.json'), JSON.stringify({ before, after, byteIdentical: true }, null, 2) + '\n');
    console.log(JSON.stringify(report));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
