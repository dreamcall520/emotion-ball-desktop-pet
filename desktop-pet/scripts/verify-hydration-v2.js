'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(read, label) {
  const until = Date.now() + 15000;
  while (Date.now() < until) {
    try { const value = await read(); if (value) return value; } catch (_) {}
    await sleep(50);
  }
  throw new Error(`等待超时：${label}`);
}

async function verifyHydration({ app, getState, act, openSettings, getSettingsWindow, getCardWindow, getBubbleWindow, menu, clearBubble }) {
  const evidence = process.env.PET_HYDRATION_EVIDENCE;
  if (!evidence || !path.isAbsolute(evidence)) throw new Error('喝水验收必须指定独立证据目录');
  fs.mkdirSync(evidence, { recursive: true });
  const report = { packaged: app.isPackaged, profile: app.getPath('userData'), checks: [] };
  const check = (label, pass) => { assert.ok(pass, label); report.checks.push(label); };
  openSettings(process.env.PET_SMOKE_HYDRATION_RESTART === '1' ? 'hydration-records' : '/hydration');
  const settings = await waitFor(() => getSettingsWindow()?.isVisible() && getSettingsWindow(), '设置窗口');
  const frame = await waitFor(() => settings.webContents.mainFrame.frames.find(frame => /hydration-ui\/panel\.html/.test(frame.url)), '喝水内页');
  await waitFor(() => frame.executeJavaScript('window.HydrationUI?.getState()'), '真实状态');
  const widget = await waitFor(() => getCardWindow()?.isVisible() && getCardWindow(), '桌面小组件');
  await waitFor(() => widget.webContents.executeJavaScript('window.HydrationUI?.getState()'), '桌面状态');
  const js = code => frame.executeJavaScript(code);
  const widgetJS = code => widget.webContents.executeJavaScript(code);
  const total = () => getState().total;
  const click = async selector => { await js(`document.querySelector(${JSON.stringify(selector)}).click()`); await sleep(120); };
  const screenshot = async (window, name) => { await sleep(200); fs.writeFileSync(path.join(evidence, name + '.png'), (await window.webContents.capturePage()).toPNG()); };
  const dataFile = path.join(app.getPath('userData'), 'hydration.json');

  if (process.env.PET_SMOKE_HYDRATION_RESTART === '1') {
    await waitFor(() => settings.webContents.executeJavaScript('document.querySelector("main").scrollTop > 100'), '冷启动直接定位喝水记录');
    check('首次打开记录页等待数据和布局后准确定位', true);
    check('重启后保留真实330mL和一条明细', total() === 330 && getState().days.at(-1).entries.length === 1);
    check('重启后组件和设置显示相同总量', await js('window.HydrationUI.getState().total === 330') && await widgetJS('window.HydrationUI.getState().total === 330'));
    fs.writeFileSync(path.join(evidence, 'restart-verification.json'), JSON.stringify(report, null, 2));
    process.stdout.write('PET_HYDRATION_RESTART_OK\n');
    return;
  }

  check('新资料从0开始且没有演示记录', total() === 0 && getState().days.every(day => day.total === 0 && day.entries.length === 0));
  check('内页和桌面共用真实初值', await js('window.HydrationUI.getState().total === 0') && await widgetJS('window.HydrationUI.getState().total === 0'));
  const point = await widgetJS('(()=>{const box=document.querySelector(".card.is-selected .add").getBoundingClientRect();return{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)}})()');
  clearBubble();
  widget.webContents.sendInputEvent({ type: 'mouseDown', x: point.x, y: point.y, button: 'left', clickCount: 1 });
  widget.webContents.sendInputEvent({ type: 'mouseUp', x: point.x, y: point.y, button: 'left', clickCount: 1 });
  await waitFor(() => total() === 250, '原生卡片点击保存');
  check('桌面加杯真实保存并同步设置', await js('window.HydrationUI.getState().total === 250') && JSON.parse(fs.readFileSync(dataFile, 'utf8')).entries.length === 1);
  const bubble = await waitFor(() => getBubbleWindow()?.isVisible() && getBubbleWindow(), '记录反馈气泡');
  await bubble.webContents.executeJavaScript('document.querySelector("[data-action=hydration-undo]").click()');
  await waitFor(() => total() === 0, '气泡撤销');
  check('气泡撤销同步全部入口', await widgetJS('window.HydrationUI.getState().total === 0') && await js('window.HydrationUI.getState().total === 0'));
  await js('(()=>{const select=document.querySelector("#cup-select");select.value="custom";select.dispatchEvent(new Event("change",{bubbles:true}));const input=document.querySelector("#cup-custom");input.value="330";input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}))})()');
  await waitFor(() => getState().cup === 330, '自定义杯量保存');
  check('自定义330mL即时保存', JSON.parse(fs.readFileSync(dataFile, 'utf8')).cup === 330);
  menu().getMenuItemById('hydration-add').click();
  await waitFor(() => total() === 330, '菜单记杯');
  const entry = getState().days.at(-1).entries[0];
  check('菜单记录含实际时间并同步组件', Number.isFinite(Date.parse(entry.at)) && /^\d{2}:\d{2}$/.test(entry.time) && await widgetJS('window.HydrationUI.getState().total === 330'));
  await click('.card.is-selected .add');
  await waitFor(() => total() === 660, '设置内预览记杯');
  check('设置内预览也写同一账本', getState().days.at(-1).entries.length === 2);
  await widgetJS('document.dispatchEvent(new Event("hydration:open-menu"));document.querySelector("[data-menu-action=undo]").click()');
  await waitFor(() => total() === 330, '组件菜单撤销');
  check('组件菜单撤销保留上一条330mL', getState().days.at(-1).entries.length === 1);
  check('稍后提醒不增加水量', act('snooze').ok && total() === 330);

  for (const shape of ['panel', 'ball', 'drop', 'glass', 'whale', 'sprout']) {
    await click(`[data-settings-tab="widget"]`);
    await click(`[data-style="${shape}"]`);
    await waitFor(() => getState().style === shape, `保存${shape}`);
    check(`${shape}切换同步真实桌面`, await widgetJS(`document.querySelector('.card.is-selected')?.dataset.shape === ${JSON.stringify(shape)}`));
  }
  check('设置配色保存成功', act('configure', { color: 'mint' }).ok);
  await waitFor(() => widgetJS('window.HydrationUI.getState().color === "mint"'), '桌面配色');
  await click('#settings-restore');
  await waitFor(() => getState().style === 'panel' && getState().cup === 250, '恢复偏好');
  check('恢复默认只重置设置且保留330mL', total() === 330 && Boolean(getState().lastId));

  await click('[data-records-type="line"]');
  check('7天折线连接7个日期及零点', await js('document.querySelectorAll(".record-point").length===7 && (document.querySelector(".record-line").getAttribute("d").match(/M/g)||[]).length===1'));
  await click('[data-records-range="30"]');
  check('30天连续日期与29个正常零日', await js('document.querySelectorAll(".record-point").length===30 && document.querySelectorAll(".record-zero-label").length===29'));
  const zeroDate = getState().days[10].date;
  await click(`[data-record-date="${zeroDate}"]`);
  check('无记录日期明细显示0且时间不伪造', await js('document.querySelector("#records-day-amount").textContent==="0" && !document.querySelector("#records-empty").hidden && document.querySelectorAll("#records-entry-list li").length===0'));
  check('历史未记录目标不会伪造达标', await js('document.querySelector("#records-day-status").textContent.includes("未记录目标")'));
  const frameIdentity = frame;
  act('add');
  await waitFor(() => js('window.HydrationUI.getState().total===580'), '外部更新');
  check('外部记杯保留选中的历史日期', await js(`document.querySelector('[data-record-date="${zeroDate}"]').getAttribute('aria-pressed')==='true'`));
  act('undo');
  await waitFor(() => total() === 330, '撤销外部检查记录');
  await sleep(2200);
  check('设置刷新不重建喝水内页', settings.webContents.mainFrame.frames.includes(frameIdentity));
  await click('[data-records-range="7"]');
  const today = getState().day;
  await click(`[data-record-date="${today}"]`);
  await js('document.querySelector("#records-panel").scrollIntoView()');
  await screenshot(settings, 'records-light');
  await settings.webContents.executeJavaScript('document.querySelector(\'[aria-label="界面外观：深色"]\').click()');
  await waitFor(() => js('document.body.dataset.appearance === "dark"'), '深色同步');
  check('深色同步设置内页与桌面', await widgetJS('document.body.dataset.appearance === "dark"'));
  await screenshot(settings, 'records-dark');
  await settings.webContents.executeJavaScript('document.querySelector(\'[aria-label="界面外观：浅色"]\').click()');
  await waitFor(() => widgetJS('document.body.dataset.appearance === "light"'), '浅色同步');
  await screenshot(widget, 'desktop-widget');
  await click('[data-settings-tab="habit"]');
  // The settings header refreshes its menu snapshot every two seconds.
  await sleep(2200);
  await settings.webContents.executeJavaScript('document.querySelector("main").scrollTo({top:0,behavior:"instant"})');
  await screenshot(settings, 'settings-light');
  clearBubble();
  check('试一下提醒走真实球球气泡', act('try-reminder').ok);
  await waitFor(() => getBubbleWindow()?.isVisible(), '真实提醒');
  await screenshot(getBubbleWindow(), 'reminder');
  await getBubbleWindow().webContents.executeJavaScript('document.querySelector("[data-action=hydration-snooze]").click()');
  check('真实稍后动作不增加总量', total() === 330);
  const disk = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  check('磁盘仅一条实际330mL，不含任何演示历史', disk.entries.length === 1 && disk.entries[0].ml === 330 && disk.entries[0].id === getState().lastId);
  fs.writeFileSync(path.join(evidence, 'electron-verification.json'), JSON.stringify(report, null, 2));
  process.stdout.write(`PET_HYDRATION_V2_OK ${report.checks.length}\n`);
}
module.exports = { verifyHydration };
