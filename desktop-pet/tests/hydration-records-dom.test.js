'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

if (process.versions.electron && process.argv.includes('--hydration-records-child')) {
  const { app, BrowserWindow, session } = require('electron');
  app.setPath('userData', process.env.PET_HYDRATION_RECORDS_DATA);
  app.setActivationPolicy('accessory');
  app.on('window-all-closed', () => {});
  const sourceRoot = process.env.PET_HYDRATION_SOURCE_ROOT || path.resolve(__dirname, '../..');
  const evidence = process.env.PET_HYDRATION_RECORDS_EVIDENCE;
  const errors = [];
  const report = { passed: false, contract: 'first-visible-today-achievement', sourceRoot, hiddenWindow: true, syntheticStateOnly: true, menuRequestDelays: [], documentVisibility: [], layouts: [], checks: {}, consoleErrors: errors };
  let loadSequence = 0;
  let win;
  const saveReport = () => {
    if (!evidence) return;
    fs.mkdirSync(evidence, { recursive: true });
    fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  };

  app.whenReady().then(async () => {
    const root = path.join(sourceRoot, 'desktop-pet');
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['file://*/*', 'http://*/*', 'https://*/*'] }, (details, done) => {
      if (/^https?:/.test(details.url)) return done({ cancel: true });
      if (!/\/hydration-ui\/menu\.js(?:[?#]|$)/.test(details.url)) return done({ cancel: false });
      const delay = { load: loadSequence, url: details.url, requestedAt: Date.now(), requestedDelayMs: 100 };
      report.menuRequestDelays.push(delay);
      setTimeout(() => {
        delay.releasedAt = Date.now();
        delay.actualDelayMs = delay.releasedAt - delay.requestedAt;
        done({ cancel: false });
      }, 100);
    });
    const host = path.join(app.getPath('userData'), 'records-host.html');
    fs.writeFileSync(host, `<!doctype html><html lang="zh-CN" data-appearance="light"><head><meta charset="utf-8">
      <base href="${pathToFileURL(root + path.sep).href}"><title>喝水记录隔离 DOM 验证</title>
      <link rel="stylesheet" href="global-settings.css"><link rel="stylesheet" href="ui-theme-purple.css"><link rel="stylesheet" href="global-hydration.css">
      <style>body{display:block;padding:0;margin:0;background:var(--canvas)}main{height:100vh;padding:20px;overflow:auto;scroll-behavior:auto}iframe{display:block;width:100%;border:0}</style>
      <script src="global-hydration.js"></script></head><body><main><header><h1>喝水</h1><span class="description">设置中心</span></header>
      <div id="content"></div><div id="hydration-settings-content" hidden></div></main></body></html>`);
    win = new BrowserWindow({ width: 840, height: 1000, show: false, webPreferences: { backgroundThrottling: false } });
    win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
    const run = code => win.webContents.executeJavaScript(code);
    let frame;
    const inner = code => frame.executeJavaScript(code);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async (predicate, label, timeout = 5000) => {
      const deadline = Date.now() + timeout;
      while (!await predicate()) {
        if (Date.now() >= deadline) throw new Error(`等待失败：${label}`);
        await pause(15);
      }
    };
    const dateBack = (day, offset) => new Date(Date.parse(`${day}T12:00:00Z`) - offset * 86400000).toISOString().slice(0, 10);
    const entries = (day, count, ml = 250) => Array.from({ length: count }, (_, index) => {
      const minutes = 8 * 60 + index * 40;
      const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
      return { id: `${day}-cup-${index + 1}`, day, at: new Date(`${day}T${time}:00+08:00`).toISOString(), time, ml };
    });
    const fixture = ({ day = '2026-12-01', count = 16, goal = 20000, readError = false, appearance = 'light' } = {}) => {
      const days = Array.from({ length: 30 }, (_, index) => {
        const date = dateBack(day, 29 - index);
        const dayGoal = index === 29 ? goal : index === 28 ? 2000 : index === 27 ? 2000 : index % 9 === 0 ? 0 : index % 11 === 0 ? null : 20000;
        const records = entries(date, index === 29 ? count : index === 28 ? 0 : index === 27 ? 9 : index % 5 === 0 ? 0 : 2 + index % 5);
        return { date, goal: dayGoal, total: records.reduce((sum, item) => sum + item.ml, 0), entries: records };
      });
      const today = days.at(-1);
      return { day, total: today.total, count: today.entries.length, lastId: today.entries.at(-1)?.id || null, cup: 250, goal, interval: 60,
        reminders: false, card: true, cardSize: 'small', style: 'panel', styleLabel: '整卡水面', color: 'original',
        colors: { panel: 'original', ball: 'original', drop: 'original', glass: 'original', whale: 'original', sprout: 'original' },
        readError, appearance, uiTheme: 'blue', bubblesEnabled: true, nativeWidgetAvailable: false, days };
    };
    const load = async (state, { reveal = true } = {}) => {
      const sequence = ++loadSequence;
      await win.loadFile(host);
      await run(`window.testState=${JSON.stringify(state)};window.actionCalls=[];window.notifications=[];window.bodyCardSizeObservation=null;
        window.cardSizeScan=setInterval(()=>{
          const iframe=document.getElementById('hydration-settings-frame'),body=iframe?.contentDocument?.body,state=iframe?.contentWindow?.HydrationUI?.getState();
          if(body?.dataset.cardSize&&state){window.bodyCardSizeObservation={value:body.dataset.cardSize,stateDay:state.day,at:Date.now()};clearInterval(window.cardSizeScan);}
        },1);
        window.section=createHydrationSettingsSection({api:{hydrationGet:async()=>window.testState,
          hydrationAction:async(action,payload)=>{window.actionCalls.push({action,payload});return {ok:true,state:window.testState}},
          onHydrationState:callback=>{window.pushState=state=>{window.testState=state;callback(state)};return()=>{window.unsubscribed=true}},
          onHydrationConfirmation:()=>()=>{},hydrationConfirmReply:()=>Promise.resolve()
        },notify:message=>window.notifications.push(message),navigate:()=>{}});window.section.show();`);
      await until(() => Promise.resolve(win.webContents.mainFrame.frames.some(value => value.url.includes('/hydration-ui/panel.html'))), '记录内页加载');
      frame = win.webContents.mainFrame.frames.find(value => value.url.includes('/hydration-ui/panel.html'));
      await until(() => inner('Boolean(window.HydrationRecords?.getState().open&&window.HydrationUI?.getState())'), '真实父页面桥读取合成状态');
      const delay = report.menuRequestDelays.find(value => value.load === sequence);
      assert(delay, 'file:// menu.js 请求必须真实命中延迟拦截');
      assert(delay.actualDelayMs >= 90, `menu.js 请求确实延迟约100ms：${delay.actualDelayMs}`);
      const observation = await run('window.bodyCardSizeObservation');
      delay.bodyCardSizeBeforeRelease = observation;
      assert(observation, '父页面实际观察到body的cardSize属性与已接收状态');
      assert.equal(observation.value, 'small');
      assert.equal(observation.stateDay, state.day);
      assert(observation.at < delay.releasedAt, `状态必须先于menu.js释放：${JSON.stringify(delay)}`);
      const nativeVisibility = await inner('({hidden:document.hidden,visibilityState:document.visibilityState})');
      report.documentVisibility.push({ ...nativeVisibility, overriddenForHiddenTestWindow: nativeVisibility.hidden });
      if (nativeVisibility.hidden) await inner('Object.defineProperty(document,"hidden",{configurable:true,value:false});Object.defineProperty(document,"visibilityState",{configurable:true,value:"visible"});document.dispatchEvent(new Event("visibilitychange"))');
      await inner(`window.qaBursts=[];window.qaParticleObserver=new MutationObserver(changes=>{
        if(changes.some(change=>change.addedNodes.length))window.qaBursts.push(performance.now());
      });window.qaParticleObserver.observe(document.getElementById('records-celebration'),{childList:true});`);
      if (reveal) await showSummary();
      else { await run('document.querySelector("main").scrollTo({top:0,behavior:"instant"})'); await paint(); await pause(60); }
      assert.equal(win.isVisible(), false);
    };
    const push = async state => {
      await run(`window.pushState(${JSON.stringify(state)})`);
      await until(() => inner(`window.HydrationUI.getState().day===${JSON.stringify(state.day)}&&window.HydrationUI.getState().total===${state.total}&&window.HydrationUI.getState().goal===${state.goal}&&window.HydrationUI.getState().readError===${state.readError}`), '记录状态同步');
    };
    const click = selector => inner(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const selectDate = async date => {
      await click(`[data-record-date="${date}"]`);
      await until(() => inner(`window.HydrationRecords.getState().selectedDate===${JSON.stringify(date)}`), '点击日期联动');
    };
    const particles = () => inner('document.getElementById("records-celebration").childNodes.length');
    const bursts = () => inner('window.qaBursts.length');
    const assertStill = async label => {
      await pause(70);
      assert.equal(await particles(), 0, label);
    };
    const paint = async () => { await inner('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))'); };
    const showSummary = async () => {
      // The initial records route also posts a scroll on its next paint. Let
      // that route and iframe resize settle before exercising visible effects.
      for (let attempt = 0; attempt < 3; attempt++) {
        const top = await inner('document.querySelector(".record-day-summary").getBoundingClientRect().top');
        await run(`(()=>{const main=document.querySelector('main'),iframe=document.getElementById('hydration-settings-frame');
          main.scrollTo({top:main.scrollTop+iframe.getBoundingClientRect().top-main.getBoundingClientRect().top+${top}-200,behavior:'instant'});})()`);
        await paint();
        await pause(45);
      }
    };
    const partiallyRevealBadge = async () => {
      const badge = await inner('document.getElementById("records-goal-achieved").getBoundingClientRect().toJSON()');
      assert(badge.height > 0);
      await run(`(()=>{const main=document.querySelector('main'),iframe=document.getElementById('hydration-settings-frame'),bounds=main.getBoundingClientRect();
        main.scrollTo({top:main.scrollTop+iframe.getBoundingClientRect().top+${badge.top}-bounds.bottom+${badge.height / 2},behavior:'instant'});})()`);
      await paint();
      await pause(60);
      const ratio = await run(`(()=>{const main=document.querySelector('main').getBoundingClientRect(),iframe=document.getElementById('hydration-settings-frame'),frame=iframe.getBoundingClientRect(),badge=iframe.contentDocument.getElementById('records-goal-achieved').getBoundingClientRect();
        const top=frame.top+badge.top,bottom=top+badge.height;return Math.max(0,Math.min(main.bottom,bottom)-Math.max(main.top,top))/badge.height;})()`);
      assert(ratio > .35 && ratio < .65, `测试确实只露出约一半徽标：${ratio}`);
      report.partiallyVisibleBadgeRatio = ratio;
    };
    const capture = async name => {
      if (!evidence) return;
      fs.mkdirSync(evidence, { recursive: true });
      const top = await inner('document.getElementById("records-panel").getBoundingClientRect().top');
      await run(`(()=>{const main=document.querySelector('main'),iframe=document.getElementById('hydration-settings-frame');
        main.scrollTo({top:main.scrollTop+iframe.getBoundingClientRect().top-main.getBoundingClientRect().top+${top}-18,behavior:'instant'});})()`);
      await paint();
      fs.writeFileSync(path.join(evidence, name), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG());
    };
    const summary = () => inner(`(()=>({date:document.getElementById('records-day-title').textContent,
      amount:document.getElementById('records-day-amount').textContent,goal:document.getElementById('records-day-goal').textContent,
      count:document.getElementById('records-entry-count').textContent,status:document.getElementById('records-day-status').textContent,
      achieved:!document.getElementById('records-goal-achieved').hidden,rows:[...document.querySelectorAll('#records-entry-list li')].map(node=>node.dataset.entryId),
      empty:!document.getElementById('records-empty').hidden}))()`);
    const keyboard = async key => {
      await inner(`(()=>{const button=document.querySelector('#records-bars [aria-pressed="true"]');button.focus();button.dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(key)},bubbles:true,cancelable:true}));})()`);
    };

    const base = fixture();
    await load(base);
    assert.equal(await inner('document.getElementById("records-title").textContent'), '喝水记录', '保留主标题');
    assert.equal(await inner('document.querySelector("h3#records-trend-title").textContent'), '饮水趋势');
    assert.equal(await inner('document.querySelector("h3#records-details-title").textContent'), '单日明细');
    assert.equal(await inner('document.getElementById("records-day-title").tagName'), 'P', '选中日期保留为独立标签');
    assert.deepEqual(await inner('[...document.querySelector(".record-list-heading").children].map(node=>node.textContent.trim())'), ['时间', '饮水量'], '列表表头只含时间与饮水量');

    for (const width of [840, 640, 480, 390]) {
      win.setContentSize(width, 1000);
      await until(() => run(`innerWidth===${width}`), '记录窗口尺寸');
      for (const appearance of ['light', 'dark']) {
        await run(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
        await until(() => inner(`document.body.dataset.appearance===${JSON.stringify(appearance)}`), '记录浅深主题');
        for (const range of [7, 30]) {
          await click(`[data-records-range="${range}"]`);
          for (const chartType of ['bar', 'line']) {
            await click(`[data-records-type="${chartType}"]`);
            await selectDate(base.day);
            await paint();
            const state = await inner('window.HydrationRecords.getState()');
            assert.equal(state.range, range);
            assert.equal(state.chartType, chartType);
            assert.equal(state.days.length, range);
            assert.equal(await inner('document.querySelectorAll("#records-bars [data-record-date]").length'), range);
            const value = await summary();
            assert.match(value.date, /^12月1日/);
            assert.equal(value.amount, '4,000');
            assert.match(value.goal, /20,000/);
            assert.equal(value.count, '16 条');
            assert.match(value.status, /16,000/);
            assert.equal(value.achieved, false);
            assert.equal(value.rows.length, 16);
            assert.equal(value.rows[0], base.days.at(-1).entries.at(-1).id, '明细按最新在前');
            assert.equal(value.rows.at(-1), base.days.at(-1).entries[0].id);
            const geometry = await inner(`(()=>{
              const rect=node=>node.getBoundingClientRect().toJSON(),byId=id=>document.getElementById(id);
              const oneLine=node=>{const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let text,first,last;
                while(text=walker.nextNode()){for(let index=0;index<text.length;index++){if(!text.textContent[index].trim())continue;
                  const range=document.createRange();range.setStart(text,index);range.setEnd(text,index+1);const r=range.getBoundingClientRect();if(r.width){first??=r;last=r;}}}
                return !first||Math.min(first.bottom,last.bottom)>Math.max(first.top,last.top);};
              const panel=byId('records-panel'),trend=byId('records-trend-title'),period=byId('records-period'),legend=document.querySelector('.records-legend');
              return {width:innerWidth,horizontal:document.documentElement.scrollWidth<=innerWidth+1,panel:rect(panel),panelFits:panel.scrollWidth<=panel.clientWidth+1,
                trend:rect(trend),period:rect(period),periodRow:rect(document.querySelector('.records-period-row')),legend:rect(legend),
                summary:rect(document.querySelector('.record-day-summary')),values:['records-day-amount','records-day-goal','records-entry-count'].map(id=>({id,text:byId(id).textContent,rect:rect(byId(id)),oneLine:oneLine(byId(id))})),
                list:{scroll:document.querySelector('.record-list-body').scrollHeight,client:document.querySelector('.record-list-body').clientHeight},
                controls:[...document.querySelectorAll('[data-records-range],[data-records-type]')].map(node=>({text:node.textContent.trim(),rect:rect(node),oneLine:oneLine(node)}))};
            })()`);
            report.lastAttempt = { hostWidth: width, appearance, range, chartType, ...geometry };
            assert.equal(await run('document.documentElement.scrollWidth<=innerWidth+1'), true, '父页面无水平溢出');
            assert.equal(geometry.horizontal, true, `${width}/${appearance}/${range}/${chartType} 内页无水平溢出`);
            assert.equal(geometry.panelFits, true, '记录卡片无横向溢出');
            assert(geometry.trend.right <= geometry.period.left + 1, '趋势标题和周期按顺序排列');
            assert(Math.min(geometry.trend.bottom, geometry.period.bottom) > Math.max(geometry.trend.top, geometry.period.top), '趋势标题与周期同一行');
            assert(Math.abs(geometry.legend.right - geometry.periodRow.right) <= 2, '图例靠周期行最右');
            for (let index = 0; index < geometry.values.length; index++) {
              const item = geometry.values[index];
              assert(item.oneLine, `${item.text}数字及单位不拆行`);
              assert(item.rect.left >= geometry.summary.left && item.rect.right <= geometry.summary.right + 1, '三列数值完整留在汇总区');
              if (index && (geometry.width > 380 || index === 2)) {
                const previous = geometry.values[index - 1];
                assert(previous.rect.right <= item.rect.left + 1, '三列信息不重叠');
                assert(Math.min(previous.rect.bottom, item.rect.bottom) > Math.max(previous.rect.top, item.rect.top), '汇总三列处于同一行');
              }
            }
            if (geometry.width <= 380) assert(geometry.values[0].rect.bottom < geometry.values[1].rect.top, '窄屏总量独占一行，目标和条数留在下一行');
            for (const item of geometry.controls) assert(item.oneLine, `${item.text}控件不拆字`);
            assert(geometry.list.scroll > geometry.list.client + 100, '16条列表有独立滚动区域');
            report.layouts.push({ hostWidth: width, appearance, range, chartType, ...geometry });

            const zeroDate = dateBack(base.day, 1);
            await selectDate(zeroDate);
            const zero = await summary();
            assert.equal(zero.amount, '0');
            assert.equal(zero.count, '0 条');
            assert.equal(zero.rows.length, 0);
            assert.equal(zero.empty, true);
            assert.match(zero.status, /暂无记录/);
            assert.equal(await inner(`document.querySelector('[data-record-date="${zeroDate}"] .record-zero-label').textContent`), '0', '空日图上标0');
            if (chartType === 'line') {
              const curve = await inner('document.querySelector(".record-line").getAttribute("d")');
              const points = [...curve.matchAll(/[ML]\s*([-\d.]+)[ ,]+([-\d.]+)/g)].map(match => [Number(match[1]), Number(match[2])]);
              assert.equal((curve.match(/M/g) || []).length, 1, '折线跨空日连续');
              assert.equal(points.length, range);
              assert(Math.abs(points.at(-2)[1] - 160) < .01, '空日折线落到零轴');
            }
          }
        }
        await click('[data-records-range="7"]');
        await click('[data-records-type="bar"]');
        await selectDate(base.day);
        if ([840, 390].includes(width)) await capture(`records-${width}-${appearance}.png`);
      }
    }
    report.checks.layoutMatrix = 32;
    report.checks.emptyDaysAreZero = true;
    report.checks.zeroLineContinuous = true;
    report.recordClicksActions = await run('window.actionCalls');
    assert.deepEqual(report.recordClicksActions, [], '迟到menu.js时，记录日期/范围/图表点击也不发任何configure');
    report.checks.recordClicksDoNotConfigure = true;

    await keyboard('ArrowLeft');
    assert.equal(await inner('window.HydrationRecords.getState().selectedDate'), dateBack(base.day, 1));
    await keyboard('Home');
    assert.equal(await inner('window.HydrationRecords.getState().selectedDate'), dateBack(base.day, 6));
    await keyboard('End');
    assert.equal(await inner('window.HydrationRecords.getState().selectedDate'), base.day);
    assert.equal(await inner('document.activeElement.dataset.recordDate'), base.day, '键盘焦点跟随选中日');
    await selectDate(dateBack(base.day, 2));
    const historical = await summary();
    assert.equal(historical.amount, '2,250');
    assert.match(historical.goal, /2,000/);
    assert.equal(historical.count, '9 条');
    assert.equal(historical.achieved, true);
    assert.doesNotMatch(historical.status, /已达目标/, '达标文案只在徽标展示一次');
    await assertStill('查看历史达标日不自动播放');
    await click('[data-records-range="30"]');
    const firstAxis = await inner('document.querySelector("#records-x-axis button").dataset.axisDate');
    await click('#records-x-axis button');
    assert.equal(await inner('window.HydrationRecords.getState().selectedDate'), firstAxis, '日期轴联动明细');
    report.checks.dateClicksAndKeyboard = true;

    await selectDate(base.day);
    await inner('document.querySelector(".record-list-body").scrollTop=400');
    const listScroll = await inner('document.querySelector(".record-list-body").scrollTop');
    assert(listScroll > 0);
    await push(base);
    assert.equal(await inner('document.querySelector(".record-list-body").scrollTop'), listScroll, '相同状态保留列表滚动');
    await selectDate(dateBack(base.day, 1));
    await selectDate(base.day);
    assert.equal(await inner('document.querySelector(".record-list-body").scrollTop'), 0, '切日后列表回顶部');
    await push({ ...base, readError: true });
    assert.equal(await inner('document.getElementById("records-panel").hidden'), true, '读取失败隐藏可误认的旧记录');
    assert.equal(await inner('[...document.querySelectorAll("[data-record-action]")].every(button=>button.disabled)'), true, '读取失败禁用管理入口');
    assert.equal(await inner('document.getElementById("loading-state").hidden'), false);
    await push(base);
    await until(() => inner('!document.getElementById("records-panel").hidden'), '恢复读取后重显记录');
    report.checks.listScrollAndReadFailure = true;

    // An initial achieved day waits until its summary enters the viewport.
    // Manual replay remains local and cannot create an action or ledger entry.
    win.setContentSize(840, 600);
    await load(fixture({ count: 8, goal: 2000 }), { reveal: false });
    assert.equal((await summary()).achieved, true);
    await assertStill('首次载入已达标但汇总未可见时保持静态');
    assert.equal(await bursts(), 0);
    await partiallyRevealBadge();
    await assertStill('徽标仅露出约一半时不提前播放');
    assert.equal(await bursts(), 0);
    await showSummary();
    await until(async () => await particles() > 0, '当天已达标汇总首次可见自动庆祝');
    const initialBurst = await bursts();
    await until(async () => await particles() === 0, '首次可见自动庆祝结束', 6000);
    await showSummary();
    await assertStill('重复可见不重播初载庆祝');
    assert.equal(await bursts(), initialBurst);
    win.setContentSize(840, 1000);
    await until(() => run('innerHeight===1000'), '烟花截图窗口尺寸');
    await showSummary();
    await capture('records-achieved-840-light.png');
    await run('document.documentElement.dataset.appearance="dark"');
    await until(() => inner('document.body.dataset.appearance==="dark"'), '深色达标标签');
    await capture('records-achieved-840-dark.png');
    win.setContentSize(390, 1000);
    await until(() => run('innerWidth===390'), '窄宽达标标签窗口');
    report.achievedNarrowLayouts = [];
    for (const appearance of ['light', 'dark']) {
      await run(`document.documentElement.dataset.appearance=${JSON.stringify(appearance)}`);
      await until(() => inner(`document.body.dataset.appearance===${JSON.stringify(appearance)}`), '窄宽达标标签主题');
      await showSummary();
      const geometry = await inner(`(()=>{
        const rect=node=>node.getBoundingClientRect().toJSON(),byId=id=>document.getElementById(id);
        const oneLine=node=>{const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),rects=[];let text;
          while(text=walker.nextNode()){if(!text.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(text);rects.push(...range.getClientRects());}
          return rects.length>0&&Math.min(...rects.map(r=>r.bottom))>Math.max(...rects.map(r=>r.top));};
        const badge=byId('records-goal-achieved'),goal=byId('records-day-goal'),summary=document.querySelector('.record-day-summary'),column=document.querySelector('.record-summary-goal');
        return {frameWidth:innerWidth,summary:rect(summary),goalColumn:rect(column),goal:rect(goal),badge:rect(badge),count:rect(byId('records-entry-count')),
          goalText:goal.textContent,badgeText:badge.textContent,goalSingleLine:oneLine(goal),badgeSingleLine:oneLine(badge),
          horizontal:document.documentElement.scrollWidth<=innerWidth+1,summaryFits:summary.scrollWidth<=summary.clientWidth+1};
      })()`);
      assert.equal(geometry.badgeText.trim(), '已达目标');
      assert(geometry.goalSingleLine && geometry.badgeSingleLine, '目标值和达标标签各自不拆字');
      assert(geometry.badge.height > 0 && geometry.badge.width > 0, '窄宽达标标签实际展示');
      assert(geometry.goal.left >= geometry.goalColumn.left && geometry.goal.right <= geometry.goalColumn.right + 1, '目标值完整留在目标列');
      assert(geometry.badge.left >= geometry.goalColumn.left && geometry.badge.right <= geometry.goalColumn.right + 1, '达标标签换行后仍留在目标列');
      assert(geometry.badge.right <= geometry.count.left + 1, '达标标签不与记录数量重叠');
      assert(geometry.horizontal && geometry.summaryFits, '窄宽达标状态无水平溢出');
      report.achievedNarrowLayouts.push({ hostWidth: 390, appearance, ...geometry });
      await capture(`records-achieved-390-${appearance}.png`);
    }
    await assertStill('窄宽主题切换不重复自动庆祝');
    win.setContentSize(840, 1000);
    await until(() => run('innerWidth===840'), '还原动效截图窗口');
    await run('document.documentElement.dataset.appearance="light"');
    await until(() => inner('document.body.dataset.appearance==="light"'), '还原动效截图浅色');
    await showSummary();
    const layer = await inner('(()=>{const node=document.getElementById("records-celebration");return {pointer:getComputedStyle(node).pointerEvents,aria:node.getAttribute("aria-hidden")}})()');
    assert.deepEqual(layer, { pointer: 'none', aria: 'true' });
    assert.equal(await inner('document.getElementById("records-goal-achieved").tagName'), 'BUTTON');
    await click('#records-goal-achieved');
    await until(async () => await particles() > 0, '手动重播烟花');
    const celebrationStarted = Date.now();
    const beforeReplay = await bursts();
    assert(beforeReplay > 0);
    assert(await particles() <= 60, '局部庆祝节点数保持克制');
    assert(await inner('document.getElementById("records-celebration").getAnimations({subtree:true}).some(animation=>animation.playState==="running")'), '粒子有真实运行的动画');
    const localLayer = await inner('(()=>{const layer=document.getElementById("records-celebration").getBoundingClientRect(),panel=document.getElementById("records-panel").getBoundingClientRect();return {layer:layer.toJSON(),panel:panel.toJSON()}})()');
    assert(localLayer.layer.left >= localLayer.panel.left - 1 && localLayer.layer.right <= localLayer.panel.right + 1, '烟花层保持在记录卡片范围内');
    for (const at of [400, 650, 1100, 1600]) {
      await pause(Math.max(0, at - (Date.now() - celebrationStarted)));
      await capture(at === 650 ? 'records-celebration-light.png' : `records-celebration-${at}ms.png`);
    }
    await until(async () => await particles() === 0, '烟花结束清空', 6000);
    await click('#records-goal-achieved');
    await until(async () => await particles() > 0, '徽标允许再次手动重播');
    assert(await bursts() > beforeReplay);
    await selectDate(dateBack('2026-12-01', 1));
    await assertStill('切换日期立即清理烟花');
    assert.deepEqual(await run('window.actionCalls'), [], '手动重播不发任何账本action');
    report.checks.firstVisibleInitialAndManualReplay = true;
    report.celebrationKeyframeMs = [400, 650, 1100, 1600];

    await load(fixture({ count: 7, goal: 2000 }));
    await push(fixture({ count: 8, goal: 2000 }));
    await until(async () => await particles() > 0, '当日新增记录首次跨过目标自动庆祝');
    const firstBurst = await bursts();
    await push(fixture({ count: 8, goal: 2000 }));
    await push(fixture({ count: 8, goal: 2000 }));
    assert.equal(await bursts(), firstBurst, '重复状态不重播');
    await until(async () => await particles() === 0, '首次自动庆祝结束', 6000);
    await push(fixture({ count: 7, goal: 2000 }));
    await push(fixture({ count: 8, goal: 2000 }));
    await assertStill('撤销后再次达标不重复自动庆祝');
    assert.equal(await bursts(), firstBurst);
    await push(fixture({ count: 8, goal: 20000 }));
    assert.match((await summary()).goal, /20,000/);
    await push(fixture({ count: 8, goal: 2000 }));
    await assertStill('仅降低目标不自动庆祝');
    assert.equal(await bursts(), firstBurst);
    const nextDay = '2026-12-02';
    await push(fixture({ day: nextDay, count: 7, goal: 2000 }));
    await assertStill('换日状态本身不自动庆祝');
    await push(fixture({ day: nextDay, count: 8, goal: 2000 }));
    await until(async () => await particles() > 0, '新一天首次新增达标可再次庆祝');
    assert(await bursts() > firstBurst);
    await run('window.section.hide()');
    await until(async () => await particles() === 0, '离开喝水页清理烟花');
    await run('window.section.show("records")');
    report.checks.automaticFirstCrossingAndDayGoalBoundaries = true;

    win.setContentSize(840, 600);
    await load(fixture({ count: 7, goal: 2000 }), { reveal: false });
    await push(fixture({ count: 8, goal: 2000 }));
    await assertStill('离屏新增达标等待汇总可见');
    assert.equal(await bursts(), 0);
    await showSummary();
    await until(async () => await particles() > 0, '离屏跨线在首次可见时补上本次庆祝');
    await run('window.section.hide()');
    await until(async () => await particles() === 0, '离屏待播触发后离开立即清理');
    await run('window.section.show()');
    await showSummary();
    await assertStill('同一天重新进入不重播');
    report.checks.offscreenCrossingWaitsForVisibility = true;

    win.setContentSize(840, 1000);
    await load(fixture({ count: 7, goal: 2000 }));
    await selectDate(dateBack('2026-12-01', 2));
    await push(fixture({ count: 8, goal: 2000 }));
    await assertStill('历史查看期间不在历史明细上播放今日烟花');
    await selectDate('2026-12-01');
    await until(async () => await particles() > 0, '切回今天的可见汇总消费待播放事件');
    await until(async () => await particles() === 0, '历史查看后的今日庆祝结束', 6000);
    await click('#records-goal-achieved');
    await until(async () => await particles() > 0, '隐藏前手动播放');
    await inner('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))');
    await until(async () => await particles() === 0, '页面隐藏清理烟花');
    await inner('delete document.hidden');
    await click('#records-goal-achieved');
    await until(async () => await particles() > 0, '卸载前手动播放');
    await inner('window.dispatchEvent(new PageTransitionEvent("pagehide"))');
    await assertStill('内页卸载清理烟花');
    report.checks.historyAndVisibilityCleanup = true;

    await load(fixture({ count: 8, goal: 20000 }));
    await push(fixture({ count: 8, goal: 2000 }));
    await assertStill('当天尚未自动播放时，仅降低目标也不触发');
    await showSummary();
    await assertStill('降低目标后再次可见不补放');
    assert.equal(await bursts(), 0);
    await load(fixture({ count: 7, goal: 2000 }));
    await push(fixture({ count: 8, goal: 2000, readError: true }));
    await push(fixture({ count: 8, goal: 2000 }));
    await showSummary();
    await assertStill('读取错误恢复为已达标不补放');
    assert.equal(await bursts(), 0);
    report.checks.goalEditAndErrorRecoveryDoNotReplay = true;

    win.webContents.debugger.attach('1.3');
    await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await load(fixture({ count: 7, goal: 2000 }));
    await until(() => inner('matchMedia("(prefers-reduced-motion: reduce)").matches'), '减少动态效果真实媒体条件');
    await push(fixture({ count: 8, goal: 2000 }));
    assert.equal((await summary()).achieved, true, '减少动态效果仍显示达标状态');
    await assertStill('减少动态效果不自动创建粒子');
    await click('#records-goal-achieved');
    await assertStill('减少动态效果手动点击不创建粒子');
    assert.equal(await bursts(), 0);
    win.webContents.debugger.detach();
    report.checks.reducedMotion = true;
    assert.deepEqual(await run('window.actionCalls'), []);
    assert.deepEqual(await run('window.notifications'), []);

    // The actual size control still works. Keep it in its own fresh page so
    // earlier zero-action assertions remain strict and do not filter configure.
    await load(fixture({ count: 7, goal: 2000 }));
    await inner('document.getElementById("widget-menu-toggle").scrollIntoView({block:"center",behavior:"instant"})');
    await click('#widget-menu-toggle');
    await until(() => inner('!document.getElementById("quick-menu").hidden&&document.querySelector("button[data-card-size=medium]").getBoundingClientRect().height>0'), '真实尺寸控件可见');
    await click('button[data-card-size="medium"]');
    await until(() => inner('!window.HydrationUI.isBusy()'), '尺寸修改完成');
    await paint();
    report.sizeButtonActions = await run('window.actionCalls');
    assert.deepEqual(report.sizeButtonActions, [{ action: 'configure', payload: { cardSize: 'medium' } }], '真实尺寸按钮只发送一次对应配置');
    assert.equal(report.menuRequestDelays.length, loadSequence, '每个隔离页面均延迟menu.js');
    report.checks.bridgeStateBeforeDelayedMenu = true;
    report.checks.actualSizeButtonStillConfiguresOnce = true;
    assert.deepEqual(errors, [], '真实 DOM 交互无控制台错误');
    assert.equal(win.isVisible(), false, '检查窗口始终隐藏');
    report.passed = true;
    saveReport();
    win.destroy();
    process.stdout.write(`PET_HYDRATION_RECORDS_DOM_OK layouts=${report.layouts.length}\n`);
    app.exit(0);
  }).catch(async error => {
    report.error = error.stack;
    saveReport();
    if (evidence && win && !win.isDestroyed()) {
      try { fs.writeFileSync(path.join(evidence, 'failure.png'), (await win.webContents.capturePage(undefined, { stayHidden: true })).toPNG()); } catch (_) {}
    }
    process.stderr.write(error.stack + '\n');
    if (win && !win.isDestroyed()) win.destroy();
    app.exit(1);
  });
} else {
  const test = require('node:test');
  const { spawn } = require('node:child_process');
  test('喝水记录真实DOM：浅深布局、趋势明细联动、达标重播与首次自动庆祝边界', { timeout: 90000 }, async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-hydration-records-'));
    t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    const env = { ...process.env, PET_HYDRATION_RECORDS_DATA: directory };
    delete env.ELECTRON_RUN_AS_NODE;
    const output = await new Promise((resolve, reject) => {
      const child = spawn(require('electron'), [__filename, '--hydration-records-child'], { env });
      let log = '';
      const timer = setTimeout(() => { child.kill(); reject(new Error(`喝水记录 DOM 检查超时\n${log}`)); }, 85000);
      child.stdout.on('data', data => { log += data; });
      child.stderr.on('data', data => { log += data; });
      child.on('error', error => { clearTimeout(timer); reject(error); });
      child.on('exit', code => { clearTimeout(timer); code === 0 ? resolve(log) : reject(new Error(log)); });
    });
    assert.match(output, /PET_HYDRATION_RECORDS_DOM_OK layouts=32/);
  });
}
