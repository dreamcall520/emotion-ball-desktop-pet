const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

if (process.versions.electron && process.argv.includes('--bubble-dom-child')) {
  const { app, BrowserWindow, ipcMain, session } = require('electron');
  const root = process.env.PET_BUBBLE_SOURCE_ROOT || path.resolve(__dirname, '../..');
  const { createBubbleWindow } = require(path.join(root, 'desktop-pet/lib/bubble-window'));
  const { DialogueDirector, PHRASES } = require(path.join(root, 'desktop-pet/lib/dialogue'));
  const { MOTIONS } = require(path.join(root, 'desktop-pet/lib/interaction-motion'));
  const { formatCup } = require(path.join(root, 'desktop-pet/lib/hydration'));
  const { SHAPES } = require(path.join(root, 'desktop-pet/lib/customization'));
  app.setPath('userData', process.env.PET_BUBBLE_USER_DATA);
  app.setActivationPolicy('accessory');
  app.whenReady().then(async () => {
    let controller;
    try {
      // Exercise real native bounds, page, sandbox preload and IPC without showing a desktop window.
      function HiddenWindow(options) {
        const win = new BrowserWindow(options);
        win.showInactive = () => {};
        return win;
      }
      session.defaultSession.webRequest.onBeforeRequest((details, done) => done({ cancel: /^https?:/.test(details.url) }));
      let area = { x: 0, y: 0, width: 1440, height: 900 };
      let pet = { x: 600, y: 400, width: 80, height: 80 };
      let shape = 'blob';
      const errors = [], replies = [], measurements = [], checks = [];
      controller = createBubbleWindow({ BrowserWindow: HiddenWindow,
        screen: { getDisplayMatching: () => ({ workArea: area }) },
        getPetWindow: () => ({ isDestroyed: () => false, isVisible: () => true, getBounds: () => pet }),
        getShape: () => shape,
        onError: error => errors.push(error) });
      ipcMain.on('pet:bubble-resize', (event, payload) => {
        if (event.sender !== controller.getWindow()?.webContents) return;
        measurements.push(payload);
        controller.resize(payload);
      });
      ipcMain.on('pet:bubble-reply', (event, payload) => {
        if (event.sender === controller.getWindow()?.webContents) replies.push(payload);
      });
      const run = code => controller.getWindow().webContents.executeJavaScript(code);
      const frame = () => run('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      async function until(predicate) {
        const deadline = Date.now() + 3000;
        while (!await predicate()) {
          if (Date.now() > deadline) throw new Error('Timed out waiting for real bubble page/IPC');
          await wait(10);
        }
      }
      let nextId = 1000;
      async function show(payload) {
        payload = { ...payload, id: ++nextId, durationMs: 12000 };
        controller.show(payload);
        await until(async () => {
          const win = controller.getWindow();
          return !win.webContents.isLoading() && await run(`document.getElementById('bubble').dataset.messageId === '${payload.id}'`);
        });
        await frame(); await wait(25); await frame();
        assert.equal(controller.getWindow().isVisible(), false);
        return payload;
      }
      async function configure(mode, appearance, theme = 'green') {
        controller.getWindow().webContents.send('pet:color-mode', mode, appearance, theme);
        await frame();
        assert.equal(await run('document.documentElement.dataset.appearance'), appearance);
        assert.equal(await run('document.documentElement.dataset.uiTheme'), theme);
      }
      async function layout(name, expectedButtons, allowScroll = false) {
        const value = await run(`(() => {
          const rect = e => { const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,client:e.clientWidth,scroll:e.scrollWidth,clientH:e.clientHeight,scrollH:e.scrollHeight}; };
          const bubble=document.getElementById('bubble'),message=document.getElementById('message');
          const dots=['::before','::after'].map(pseudo=>{const s=getComputedStyle(bubble,pseudo),r=bubble.getBoundingClientRect(),b=getComputedStyle(bubble);
            const w=parseFloat(s.width)+parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth),h=parseFloat(s.height)+parseFloat(s.borderTopWidth)+parseFloat(s.borderBottomWidth);
            const x=r.x+parseFloat(b.borderLeftWidth)+parseFloat(s.left),y=s.top==='auto'?r.bottom-parseFloat(b.borderBottomWidth)-parseFloat(s.bottom)-h:r.y+parseFloat(b.borderTopWidth)+parseFloat(s.top);
            return {pseudo,content:s.content,x,y,right:x+w,bottom:y+h,width:w,height:h,background:s.backgroundColor,lighting:s.backgroundImage,shadow:s.boxShadow};});
          return {width:innerWidth,height:innerHeight,bubble:rect(bubble),message:rect(message),font:getComputedStyle(message).fontSize,text:message.textContent,
            buttons:[...document.querySelectorAll('#actions button')].map(rect),dots,placement:bubble.dataset.placement};
        })()`);
        const inside = r => r.x >= -1 && r.y >= -1 && r.right <= value.width + 1 && r.bottom <= value.height + 1;
        assert.equal(value.buttons.length, expectedButtons, name);
        assert.equal(value.font, '14px', name + ': font remains readable');
        assert(inside(value.bubble) && inside(value.message), name + ': bubble/message outside native window ' + JSON.stringify(value));
        // Chromium counts centered clamp-ellipsis paint in scrollWidth. Its visible
        // boundary is the measured box; unclamped text must still fit without clipping.
        if (value.message.scrollH <= value.message.clientH) assert(value.message.scroll <= value.message.client + 1, name + ': horizontal text exceeds its box ' + JSON.stringify(value.message));
        else assert.equal(await run("getComputedStyle(document.getElementById('message')).overflowX"), 'hidden', name + ': truncated text must not paint beyond its measured box');
        if (!allowScroll) assert(value.message.scrollH <= value.message.clientH + 1 || value.message.height <= 60, name + ': text exceeds the three-line summary');
        assert.equal(await run("getComputedStyle(document.getElementById('message')).webkitLineClamp"), '3', name + ': uniform three-line limit');
        assert.equal(await run("getComputedStyle(document.getElementById('message')).overflowY"), 'hidden', name + ': no text scrollbar');
        assert.equal(await run("!!document.getElementById('bubble-details')"), false, name + ': no detail entry');
        for (const button of value.buttons) assert(inside(button) && button.scroll <= button.client + 1 && button.scrollH <= button.clientH + 1, name + ': button clipping ' + JSON.stringify(value));
        for (const dot of value.dots) assert(dot.content !== 'none' && dot.width > 0 && inside(dot), name + ': clipped cloud dot ' + JSON.stringify(value));
        assert(value.dots.every(dot => dot.lighting.includes('radial-gradient') && dot.shadow !== 'none'), name + ': both connecting dots retain dimensional lighting');
        checks.push({ name, width: value.width, height: value.height, placement: value.placement, buttons: value.buttons.length });
        return value;
      }
      const textLines = () => run(`(() => {
        const m=document.getElementById('message'),r=m.getBoundingClientRect(),t=m.firstChild,lines=[];
        for(let i=0;i<t.length;i++) {const range=document.createRange();range.setStart(t,i);range.setEnd(t,i+1);const b=range.getBoundingClientRect();
          if(b.top>=r.top+r.height||b.bottom<=r.top)continue;
          let line=lines.find(l=>Math.abs(l.y-b.top)<1);
          if(!line){line={y:b.top,left:b.left,right:b.right};lines.push(line);}
          line.left=Math.min(line.left,b.left);line.right=Math.max(line.right,b.right);
        }
        return {left:r.left,right:r.right,width:r.width,lines};
      })()`);
      const createDirector = () => new DialogueDirector({ now: 0, random: () => 0 });
      const events = Object.keys(PHRASES);
      await show(createDirector().offer('hello', 10000));
      for (const appearance of ['light', 'dark']) for (const mode of ['standard', 'accessible']) {
        await configure(mode, appearance, appearance === 'light' ? 'green' : 'blue');
        for (const event of events) {
          const payload = createDirector().offer(event, event === 'work' ? 700000 : 10000);
          assert(payload, event + ': real dialogue payload');
          await show(payload);
          assert.equal(await run("document.getElementById('message').textContent"), payload.text);
          await layout(`${mode}-${appearance}-${event}`, payload.actions.length);
        }
        for (const tone of ['normal', 'strong', 'urgent']) {
          const payload = createDirector().offerCodex({ id: 1, generation: 1, kind: 'quota', text: '额度提醒：剩余 10%，记得留意下一次刷新。', severity: tone, taskIds: ['task-one'] }, 10000);
          await show(payload);
          assert.equal(await run("document.getElementById('bubble').dataset.tone"), tone);
          await layout(`${mode}-${appearance}-codex-${tone}`, 2);
        }
        await show(createDirector().offerUpdate('123.456.789', 10000));
        await layout(`${mode}-${appearance}-update`, 2);
        if (mode === 'accessible') {
          const accessible = await run(`(() => {const s=getComputedStyle(document.getElementById('bubble'));return {background:s.backgroundColor,filter:s.backdropFilter};})()`);
          assert.match(accessible.background, /^rgb\(/, 'accessible bubble must be opaque');
          assert.equal(accessible.filter, 'none', 'accessible disables blur');
          const edges = await run(`(() => {
            const bubble = document.getElementById('bubble'), buttons = [...document.querySelectorAll('#actions button')];
            const style = e => {const s = getComputedStyle(e); return {border:s.borderColor, shadow:s.boxShadow, text:s.color, background:s.backgroundColor};};
            const contrast = (a,b) => {
              const luminance = value => value.match(/[\\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
              const x=luminance(a), y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
            };
            const primary=style(buttons[0]),secondary=style(buttons[1]);
            return {bubble:style(bubble),primary,secondary,textContrast:contrast(primary.text,primary.background),secondaryTextContrast:contrast(secondary.text,secondary.background),controlContrast:contrast(secondary.border,secondary.background)};
          })()`);
          assert.equal(edges.primary.shadow, 'none', 'primary has no duplicate inset stroke');
          assert.equal(edges.primary.border, 'rgba(0, 0, 0, 0)', 'primary fill needs no additional border');
          assert.equal(edges.secondary.shadow, 'none', 'secondary uses one border, no duplicate inset stroke');
          assert(edges.textContrast >= 4.5 && edges.secondaryTextContrast >= 4.5, 'accessible button text remains legible');
          assert(edges.controlContrast >= 3, 'secondary keeps a clear boundary');
          await show({ text: '普通对白外框轻一点。', actions: [] });
          assert.notEqual(await run("getComputedStyle(document.getElementById('bubble')).borderColor"), edges.secondary.border, 'decorative bubble border is lighter than the control boundary');
          await show(createDirector().offerUpdate('123.456.789', 10000));
          const dots = await run("['::before','::after'].map(pseudo=>getComputedStyle(document.getElementById('bubble'),pseudo).backgroundColor)");
          assert(dots.every(color => color === accessible.background), 'both cloud dots follow opaque accessible surface');
          await show({ text: '单按钮也保留主操作层级。', actions: [{ id: 'codex-dismiss', label: '知道啦' }] });
          const primary = await run("getComputedStyle(document.querySelector('#actions button')).backgroundColor");
          await show({ text: '两按钮层级。', actions: [{ id: 'again', label: '再来一次' }, { id: 'rest', label: '你歇会儿' }] });
          assert.equal(await run("getComputedStyle(document.querySelector('#actions button')).backgroundColor"), primary, 'single accessible button is primary');
          assert.notEqual(await run("getComputedStyle(document.querySelector('#actions button + button')).backgroundColor"), primary, 'accessible secondary remains distinct');
        }
      }
      await configure('standard', 'light');
      for (const motion of MOTIONS) {
        const payload = createDirector().offer({ event: 'play', motion: motion.id }, 10000);
        assert(payload, motion.id + ': real action dialogue');
        await show(payload);
        await layout('motion-' + motion.id, 2);
      }
      for (const [sheepTheme, sheepAction] of [['none','ear'],['halloween','candy'],['christmas','gift'],['spring-festival','fortune']]) {
        const payload = createDirector().offer('play', 10000, { shape: 'new-year-sheep', sheepTheme, sheepAction });
        assert(payload, sheepTheme + ': real sheep action dialogue');
        await show(payload);
        await layout('sheep-' + sheepTheme, 2);
      }
      for (const [kind, severity, taskIds] of [['waiting','normal',['one']],['completed','normal',['one','two']],['failed','urgent',['one']],['quota','strong',[]]]) {
        const payload = createDirector().offerCodex({ id: 1, generation: 1, kind, text: '任务与额度提醒保持清晰。', severity, taskIds }, 10000);
        assert(payload, kind + ': real Codex dialogue');
        await show(payload);
        await layout('codex-kind-' + kind, payload.actions.length);
      }
      const signature = () => run(`(() => {const s=getComputedStyle(document.getElementById('bubble'));return s.backgroundColor+'|'+s.backgroundImage+'|'+s.color;})()`);
      await configure('standard', 'light', 'blue'); const light = await signature();
      await configure('standard', 'dark', 'green'); const dark = await signature();
      assert.notEqual(light, dark, 'normal appearance actually changes bubble surface and text');
      for (const appearance of ['light', 'dark']) {
        const colors = [];
        for (const theme of ['green', 'blue', 'purple']) {
          await configure('standard', appearance, theme);
          await show({ text: '主题色跟随当前选择。', actions: [{ id: 'again', label: '再来一次' }, { id: 'rest', label: '你歇会儿' }] });
          colors.push(await run("getComputedStyle(document.querySelector('#actions button')).backgroundImage"));
          await layout(`theme-${theme}-${appearance}`, 2);
        }
        assert.equal(new Set(colors).size, 3, 'all three themes have distinct primary buttons');
      }
      const wc = controller.getWindow().webContents;
      wc.debugger.attach('1.3');
      wc.send('pet:color-mode', 'standard', 'system', 'green');
      await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
      await frame();
      assert.equal(await run('document.documentElement.dataset.appearance'), 'light');
      await wc.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
      await frame();
      assert.equal(await run('document.documentElement.dataset.appearance'), 'dark', 'system appearance updates live');
      wc.debugger.detach();
      await configure('standard', 'light');
      const allowed = [{ id: 'again', label: '再来一次' }, { id: 'rest', label: '你歇会儿' }, { id: 'codex-dismiss', label: '知道啦' }];
      const hydrationArtifacts = process.env.PET_HYDRATION_BUBBLE_ARTIFACT_DIR, hydrationChecks = [];
      if (hydrationArtifacts) fs.mkdirSync(hydrationArtifacts, { recursive: true });
      for (const appearance of ['light', 'dark']) for (const mode of ['standard', 'accessible']) for (const width of [224, 192]) for (const cup of [250, 1000, 1001, 1250, 5000]) {
        area = { x: 0, y: 0, width: width + 16, height: 900 };
        await configure(mode, appearance, 'blue');
        await show(createDirector().offerHydration('喝口水吗？', [
          { id: 'hydration-add', label: `记一杯 ${formatCup(cup)}` },
          { id: 'hydration-snooze', label: '10 分钟后' }
        ], 10000));
        const result = await layout(`hydration-${appearance}-${mode}-${width}-${cup}`, 2);
        const lines = await run("[...document.querySelectorAll('#actions button')].map(button=>{const range=document.createRange();range.selectNodeContents(button);return range.getClientRects().length})");
        assert.deepEqual(lines, [1, 1], '喝水按钮完整显示单行，不拆开杯量、单位或稍后提醒');
        if (width === 224 && cup !== 1001) assert(Math.abs(result.buttons[0].y - result.buttons[1].y) < 1, '常用杯量及1L、1.25L、5L的两个喝水按钮保持同排');
        hydrationChecks.push({ appearance, mode, width, cup, label: formatCup(cup), textLines: lines, sameRow: Math.abs(result.buttons[0].y - result.buttons[1].y) < 1 });
        if (hydrationArtifacts && mode === 'standard' && [250, 1250].includes(cup)) fs.writeFileSync(path.join(hydrationArtifacts, `hydration-${appearance}-${width}-${cup}.png`), (await controller.getWindow().webContents.capturePage(undefined, { stayHidden: true })).toPNG());
      }
      if (hydrationArtifacts) fs.writeFileSync(path.join(hydrationArtifacts, 'hydration-layout.json'), JSON.stringify(hydrationChecks, null, 2));
      for (const width of [224, 192]) {
        area = { x: 0, y: 0, width: width + 16, height: 900 };
        pet = { x: 70, y: 400, width: 80, height: 80 };
        for (const count of [0, 1, 2, 3]) {
          await show({ text: '忙了一会儿，要不要休息一下？', actions: allowed.slice(0, count) });
          const result = await layout(`width-${width}-actions-${count}`, count);
          assert.equal(result.width, width);
          if(count===2)assert.ok(Math.abs(result.buttons[0].y-result.buttons[1].y)<1,'two ordinary buttons stay on one row');
        }
        await show({ text: '长文案测试：' + '这段内容需要完整换行，按钮仍然清晰可见。'.repeat(8), actions: allowed.slice(0, 2).map(action => ({ ...action, label: action.label + '，稍后继续陪着你' })) });
        await layout(`width-${width}-long-text-and-labels`, 2);
      }
      area = { x: 0, y: 0, width: 208, height: 200 };
      pet = { x: 70, y: 100, width: 80, height: 80 };
      await show({ text: '示例：长文统一最多三行，操作按钮保持可见。'.repeat(15), actions: allowed.slice(0, 2) });
      const compact = await layout('short-work-area-clamps-text-and-keeps-actions', 2, true);
      assert(compact.message.scrollH > compact.message.clientH, 'long message is truncated instead of hiding actions');
      for (const theme of ['green','blue','purple']) for (const appearance of ['light','dark']) for (const mode of ['standard','accessible']) for (const width of [224,192]) {
        area = {x:0,y:0,width:width+16,height:900};
        await configure(mode,appearance,theme);
        const payload = await show({text:'布局参考·示例内容：'+ '较长说明统一展示最多三行，原有按钮保持可见。'.repeat(15),actions:allowed.slice(0,2)});
        const result = await layout(`summary-${theme}-${appearance}-${mode}-${width}`,2,true);
        assert(result.message.height <= 60 && result.message.scrollH > result.message.clientH,'long text is visibly limited to three lines');
        assert.ok(Math.abs(result.buttons[0].y-result.buttons[1].y)<1,'both buttons stay horizontal across themes');
        const justified=await textLines();assert.equal(justified.lines.length,3);
        for(const line of justified.lines)assert.ok(Math.abs(line.left-justified.left)<1&&Math.abs(line.right-justified.right)<1,'three clamped lines fill both edges');

        await run("window.summaryAction=document.querySelector('#actions button');void 0");
        controller.show({...payload,text:'短消息。'});await frame();await wait(25);await frame();
        assert.equal(await run("document.querySelector('#actions button')===summaryAction"),true,'same-id short update preserves original button');
        assert.equal(await run("document.getElementById('message').clientHeight"),20,'short text takes only one line');
        const short=await textLines();assert.ok(Math.abs((short.lines[0].left+short.lines[0].right)-(short.left+short.right))<1,'single short sentence remains centered');
        controller.show({...payload,text:'这是一段用于检查末行居中的说明。'});await frame();await wait(25);await frame();
        const natural=await textLines();assert.equal(natural.lines.length,2,'natural two-line fixture');
        const last=natural.lines.at(-1);assert.ok(last.right-last.left<natural.width-20,'natural last line is not stretched');
        assert.ok(Math.abs((last.left+last.right)-(natural.left+natural.right))<1,'natural last line stays centered');

      }
      area = { x: 0, y: 0, width: 1440, height: 900 };
      for (const x of [0, 1360]) for (const y of [0, 800]) {
        pet = { x, y, width: 80, height: 80 };
        await show({ text: '边角位置也能看清。', actions: [] });
        const result = await layout(`corner-${x}-${y}`, 0);
        assert.equal(result.placement, y === 0 ? 'below' : 'above');
      }
      for (const [index, value] of [...SHAPES, 'codex-pet'].entries()) for (const size of [60, 260]) {
        shape = value;
        pet = { x: index % 2 ? 1440-size : 0, y: size === 60 ? 0 : 900-size, width: size, height: size };
        await show({ text: '不同形态与尺寸也能轻轻说话。', actions: allowed.slice(0, 2) });
        await layout(`shape-${shape}-${size}`, 2);
      }
      shape = 'blob';
      pet = { x: 600, y: 400, width: 80, height: 80 };
      const html = '<img src=x onerror="window.injected=true">';
      await show({ text: html, actions: [{ id: 'untrusted-action', label: '不允许的操作' }] });
      assert.equal(await run("document.getElementById('message').textContent"), html);
      assert.equal(await run("document.querySelector('#message img') === null && !window.injected"), true);
      await layout('text-only-html-and-action-whitelist', 0);
      const clickPayload = await show({ text: '按钮只回应一次。', actions: allowed.slice(0, 2) });
      await run("window.originalButton=document.querySelector('#actions button');originalButton.click();originalButton.click();void 0");
      await wait(20);
      assert.deepEqual(replies, [{ id: clickPayload.id, action: 'again' }]);
      await configure('accessible', 'light');
      assert.equal(await run("getComputedStyle(document.querySelector('#actions button:disabled')).boxShadow"), 'none', 'disabled buttons do not restore duplicate strokes');
      controller.show({ ...clickPayload, text: '同一提醒更新正文。' });
      await frame(); await wait(25); await frame();
      assert.equal(await run("document.getElementById('message').textContent"), '同一提醒更新正文。');
      const stableHeight = controller.getWindow().getBounds().height;
      const beforeMeasurements = measurements.length;
      for (let i = 0; i < 4; i++) { pet.x += 10; controller.reposition(); await frame(); }
      assert.equal(await run("window.originalButton === document.querySelector('#actions button') && [...document.querySelectorAll('#actions button')].every(button => button.disabled)"), true, 'reposition preserves node and disabled state');
      assert.equal(controller.getWindow().getBounds().height, stableHeight, 'natural-height feedback converges');
      assert(measurements.length - beforeMeasurements <= 8, 'no runaway resize IPC');
      checks.push({ name: 'reply-once-stable-buttons-and-height', height: stableHeight });
      const workbuddyText=fs.readFileSync(path.join(root,'desktop-pet/main.js'),'utf8').match(/function enqueueWorkBuddyAlert\([\s\S]*?\btext:\s*'([^']+)'/)?.[1];
      assert(workbuddyText, 'current production WorkBuddy completion text is available');
      const workbuddyDirector=createDirector();
      const providerPayload=workbuddyDirector.offerProviderTask({provider:'workbuddy',id:7,generation:3,text:workbuddyText},10000);
      assert(providerPayload);
      const workbuddyPayload=await show(providerPayload);await layout('workbuddy-completion-owned-dismiss',1);
      await run("document.querySelector('#actions button[data-action=workbuddy-dismiss]').click()");
      await until(()=>replies.at(-1)?.id===workbuddyPayload.id);
      assert.deepEqual(replies.at(-1),{id:workbuddyPayload.id,action:'workbuddy-dismiss'});
      assert.deepEqual(workbuddyDirector.respond(providerPayload.id,replies.at(-1).action,10001),{command:'provider-task',provider:'workbuddy',alertId:7,generation:3});
      const workbuddyArtifacts=process.env.PET_WORKBUDDY_BUBBLE_ARTIFACT_DIR,workbuddyChecks=[];
      if(workbuddyArtifacts)fs.mkdirSync(workbuddyArtifacts,{recursive:true});
      for(const appearance of ['light','dark'])for(const skin of ['blob','cloud','new-year-sheep','codex-pet'])for(const size of [60,80,108,120,180,260]) {
        shape=skin;area={x:0,y:0,width:1440,height:900};pet={x:1440-size,y:900-size,width:size,height:size};
        await configure('standard',appearance,'blue');await show(providerPayload);
        const box=await layout(`workbuddy-${appearance}-${skin}-${size}`,1),lines=await textLines();
        assert.equal(lines.lines.length,1,'production WorkBuddy completion stays on one line for '+skin+' '+size+' '+appearance);
        assert.equal(await run("document.querySelector('#actions button').textContent"),'知道啦');
        workbuddyChecks.push({appearance,skin,size,width:box.width,height:box.height,lines:lines.lines.length,text:box.text,button:'知道啦'});
        if(workbuddyArtifacts&&skin==='new-year-sheep'&&size===108)fs.writeFileSync(path.join(workbuddyArtifacts,`workbuddy-completion-${appearance}.png`),(await controller.getWindow().webContents.capturePage(undefined,{stayHidden:true})).toPNG());
      }
      for(const appearance of ['light','dark']) {
        shape='new-year-sheep';area={x:0,y:0,width:208,height:900};pet={x:64,y:500,width:80,height:80};
        await configure('standard',appearance,'blue');await show(providerPayload);const box=await layout(`workbuddy-narrow-${appearance}`,1),lines=await textLines();
        assert.equal(lines.lines.length,1,'production completion also fits the existing 192px narrow bubble');
        workbuddyChecks.push({appearance,skin:shape,size:80,width:box.width,height:box.height,lines:lines.lines.length,text:box.text,button:'知道啦'});
        if(workbuddyArtifacts)fs.writeFileSync(path.join(workbuddyArtifacts,`workbuddy-completion-narrow-${appearance}.png`),(await controller.getWindow().webContents.capturePage(undefined,{stayHidden:true})).toPNG());
      }
      if(workbuddyArtifacts)fs.writeFileSync(path.join(workbuddyArtifacts,'report.json'),JSON.stringify({productionText:workbuddyText,realAccounts:false,windowsStayedHidden:true,checks:workbuddyChecks},null,2));
      shape='blob';area={x:0,y:0,width:1440,height:900};pet={x:600,y:400,width:80,height:80};
      const artifacts = process.env.PET_BUBBLE_ARTIFACT_DIR;
      if (artifacts) fs.mkdirSync(artifacts, { recursive: true });
        for (const appearance of ['light', 'dark']) {
          await configure('standard', appearance, 'blue');
          const shortPayload = await show({ text: '我转回来站好啦。', actions: [] });
          const compact = await layout(`compact-single-line-${appearance}`, 0);
          assert.equal(compact.height, 66, 'single-line native window follows its natural height');
          assert(compact.width < 224 && compact.width >= 80, 'short text controls native width');
          const singleLine = await textLines();
          assert.equal(singleLine.lines.length, 1);
          assert(singleLine.lines[0].left - compact.bubble.x >= 14 && singleLine.lines[0].left - compact.bubble.x <= 16,
            'horizontal space follows padding rather than the old fixed width');
          if (artifacts) fs.writeFileSync(path.join(artifacts, `native-bubble-compact-${appearance}.png`), (await controller.getWindow().webContents.capturePage(undefined, { stayHidden: true })).toPNG());
          controller.show({ ...shortPayload, text: '同一条气泡更新成长一些的内容时，仍然会恢复正常宽度并清楚地显示多行文字。' });
          await frame(); await wait(25); await frame();
          const expandedText = await layout(`same-id-long-after-short-${appearance}`, 0);
          assert.equal(expandedText.width, 224);
          assert(expandedText.height > 66);
          await show({ text: '嗯。', actions: [] });
          const tiny = await layout(`minimum-single-line-${appearance}`, 0);
          assert.equal(tiny.width, 80);
          assert.equal(tiny.height, 66);
          await show({ text: '我转回来站好啦。', actions: [] });
          area.width = 136; controller.reposition();
          await frame(); await wait(25); await frame();
          const narrow = await layout(`single-line-to-narrow-screen-${appearance}`, 0);
          assert.equal(narrow.width, 120);
          assert(narrow.height > 66, 'narrow screens may wrap the sentence');
          area.width = 1440; controller.reposition();
          await frame(); await wait(25); await frame();
          const wideAgain = await layout(`narrow-to-wide-screen-${appearance}`, 0);
          assert.equal(wideAgain.width, compact.width);
          assert.equal(wideAgain.height, 66, 'screen changes remeasure the same message');
          await show({ text: '忙了一会儿，要不要休息一下？', actions: allowed.slice(0, 2) });
          if (artifacts) fs.writeFileSync(path.join(artifacts, `native-bubble-${appearance}.png`), (await controller.getWindow().webContents.capturePage(undefined, { stayHidden: true })).toPNG());
        }
      if (artifacts) fs.writeFileSync(path.join(artifacts, 'bubble-renderer-checks.json'), JSON.stringify(checks, null, 2));
      assert.deepEqual(errors, []);
      controller.destroy();
      process.stdout.write(`BUBBLE_RENDERER_DOM_OK ${checks.length} real native layouts\n`);
      process.stdout.write('BUBBLE_RENDERER_ASSERTIONS_COMPLETE\n');
      app.exit(0);
    } catch (error) { controller?.destroy(); process.stderr.write(error.stack + '\n'); app.exit(1); }
  });
} else {
  require('node:test')('bubble cloud UI uses real native IPC, readable layouts, appearance and stable replies', { timeout: 45000 }, async t => {
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'qiuqiu-bubble-dom-'));
    try {
      const env = { ...process.env, PET_BUBBLE_USER_DATA: data }; delete env.ELECTRON_RUN_AS_NODE;
      const result = await require('./helpers/run-electron-fixture')({ executable:require('electron'),
        args:[__filename,'--bubble-dom-child'], env, signal:t.signal, timeoutMs:40000,
        successMarker:'BUBBLE_RENDERER_ASSERTIONS_COMPLETE', verifiedExitGraceMs:500 });
      assert.match(result.output, /BUBBLE_RENDERER_DOM_OK/);
      if(result.cleanupForced)console.log('Bubble DOM assertions passed; reaped only its stalled fixture.');
    } finally { fs.rmSync(data, { recursive:true, force:true }); }
  });
}
