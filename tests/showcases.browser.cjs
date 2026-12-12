// Existing Chrome/Playwright. Exercise real product flows with third-party hosts blocked.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.QIUQIU_SITE_URL||'http://127.0.0.1:8956/product/';
const out=process.env.QIUQIU_QA_OUTPUT||'/tmp/qiuqiu-native-product';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']});
 const context=await browser.newContext();
 await context.addInitScript(()=>{localStorage.setItem('umami.disabled','1');localStorage.setItem('qiuqiu.analytics.disabled','1');});
 const origin=new URL(base).origin,report={url:base,browser:'Browser plugin not available; existing Chrome / Playwright',flow:'Product -> native demos / real calendar image -> compact download',layouts:[],interactions:[],errors:[],failed:[],thirdPartyBlocked:[]};
 await context.route('**/*',route=>{const u=new URL(route.request().url());if(/^https?:$/.test(u.protocol)&&u.origin!==origin){report.thirdPartyBlocked.push(u.origin);return route.abort('blockedbyclient');}return route.continue();});
 const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('response',r=>{if(r.status()>=400)report.failed.push(r.status()+' '+r.url());});
 const root=type=>page.locator(`[data-product-native="${type}"]`);
 const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.nativeProductReady==='true'&&document.querySelector('[data-native-customize]')?.dataset.nativeReady==='true');
 async function settle(){await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.loading!=='lazy'||i.getBoundingClientRect().top<innerHeight).map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});}
 try{
  for(const theme of ['light','dark'])for(const [width,height] of [[1440,1000],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.goto(base);await page.evaluate(t=>localStorage.setItem('emotion-ball-site-theme',t),theme);await page.reload();await ready();
   assert.match(await page.title(),/球球桌宠功能介绍/);assert.equal(await page.locator('main h1').count(),1);assert.equal(await page.locator('iframe,video,vite-error-overlay,nextjs-portal').count(),0);
   for(const id of ['features','notes','calendar','hydration','codex','chat','customize','appearance','download','install']){
    const section=page.locator('#'+id);assert.equal(await section.count(),1);await section.scrollIntoViewIfNeeded();await settle();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,id+' fits '+width);
    if(['calendar','hydration','customize'].includes(id)||theme==='light'&&width===1440)await section.screenshot({path:path.join(out,`${id}-${width}-${theme}.png`),animations:'disabled'});
   }
   assert.equal(await page.locator('#calendar img').evaluate(e=>e.complete&&e.naturalWidth===1920),true);
   await page.locator('.closing-download').scrollIntoViewIfNeeded();await settle();assert.equal(await page.locator('[data-closing-pet],.closing-visual').count(),0);assert.equal(await page.locator('.closing-download').evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');
   const menu=page.locator('.closing-download [data-channel-menu]');await menu.locator('summary').click();assert.equal(await menu.locator('.download-popover a').count(),2);assert.match(await menu.locator('a[data-download-arch="x64"]').getAttribute('href'),/Qiuqiu-1\.0\.5-macOS-x64\.dmg$/);assert.match(await menu.locator('a[data-store-position]').getAttribute('href'),/apps\.apple\.com/);
   const box=await menu.locator('.download-popover').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0,'download menu fits');await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('open'),null);
   await page.screenshot({path:path.join(out,`closing-${width}-${theme}.png`),animations:'disabled'});assert.equal(await page.locator('.site-footer a').count(),1);report.layouts.push({theme,width,height,overflow:false,calendarOriginal:true,closingCompact:true});
  }
  await page.setViewportSize({width:1440,height:1000});await page.goto(base);await ready();
  const notes=root('notes');await notes.scrollIntoViewIfNeeded();await notes.locator('[data-complete]').first().check();assert.match(await notes.locator('[role="status"]').innerText(),/完成/);await notes.locator('input[type="search"]').fill('灵感');assert.equal(await notes.locator('.pn-note-item').count(),1);await notes.locator('input[type="search"]').fill('');
  await notes.locator('[data-action="add"]').click();await notes.locator('textarea').fill('记下一点新灵感');await notes.locator('[data-action="save"]').click();assert.match(await notes.locator('.pn-notes-list').innerText(),/新灵感/);await notes.locator('[data-action="pin"]').click();assert.equal(await notes.locator('[data-action="pin"]').getAttribute('aria-pressed'),'true');
  await notes.locator('[data-action="trash"]').click();await notes.locator('[data-filter="trash"]').click();assert.match(await notes.locator('textarea').inputValue(),/新灵感/);await notes.locator('[data-action="restore"]').click();assert.match(await notes.locator('.pn-notes-list').innerText(),/新灵感/);await notes.locator('[data-action="remind"]').click();assert.match(await notes.locator('[role="status"]').innerText(),/提醒/);await notes.locator('[data-action="reset"]').click();assert.equal(await notes.locator('.pn-note-item').count(),3);
  report.interactions.push('notes complete/search/create/edit/save/pin/trash/restore/remind/reset');
  const quota=root('quota');await quota.scrollIntoViewIfNeeded();await quota.locator('[data-quota-day]').first().click();assert.match(await quota.locator('.pn-trend-readout').innerText(),/24%/);await quota.locator('[data-source="workbuddy"]').click();assert.match(await quota.locator('.pn-trend-readout').innerText(),/点一下/);await quota.locator('[data-quota-day]').first().click();assert.match(await quota.locator('.pn-trend-readout').innerText(),/38 分/);
  await quota.locator('[data-period="30"]').click();assert.equal(await quota.locator('[data-quota-day]').count(),30);assert.match(await quota.locator('.pn-trend-readout').innerText(),/点一下/);await quota.locator('[data-quota-day]').first().focus();await page.keyboard.press('Enter');assert.match(await quota.locator('.pn-trend-readout').innerText(),/38 分/);
  await page.locator('.task-details > summary').click();await page.locator('[data-task-next]').click();await page.waitForFunction(()=>document.querySelector('[data-quota-task]').textContent.includes('有新结果'));await page.locator('[data-task-next]').click();await page.waitForFunction(()=>document.querySelector('[data-quota-task]').textContent.includes('已查看'));
  report.interactions.push('quota source/day/units/range/keyboard and shared task lifecycle');
  const chat=root('chat');await chat.scrollIntoViewIfNeeded();await chat.locator('[data-action="jump"]').click();assert.match(await chat.locator('.pn-chat-messages').innerText(),/好呀，跳一跳/);assert.equal(await chat.locator('.pn-chat-avatar').last().getAttribute('data-action'),'jump');
  await chat.locator('input').fill('<img src=x onerror="window.bad=1">');await chat.locator('form button').click();assert.equal(await page.evaluate(()=>window.bad),undefined);assert.ok((await chat.locator('.pn-chat-messages').innerText()).includes('<img src=x'));await chat.locator('[data-history="inspiration"]').click();assert.match(await chat.locator('.pn-chat-messages').innerText(),/小小的想法/);await chat.locator('[data-history="daily"]').click();assert.match(await chat.locator('.pn-chat-messages').innerText(),/好呀，跳一跳/);
  report.interactions.push('chat actions, safe input and history');
  for(const [id,title,width] of [['calendar','球球日历实际界面',1920],['install','首次打开球球',1600]]){
   const link=page.locator(`#${id} [data-image-preview]`);await link.scrollIntoViewIfNeeded();await link.click();const dialog=page.locator('[data-image-preview-dialog]');await dialog.waitFor({state:'visible'});assert.equal(await dialog.locator('h2').innerText(),title);assert.equal(await dialog.locator('img').evaluate(e=>e.naturalWidth),width);await page.keyboard.press('Escape');assert.equal(await dialog.isVisible(),false);assert.equal(await link.evaluate(e=>e===document.activeElement),true);
  }
  report.interactions.push('calendar/installer original pixels, preview title, Escape and focus');
  await page.locator('.feature-playground').scrollIntoViewIfNeeded();await page.locator('.feature-playground [data-motion-action="hop"]').click();assert.equal(await page.locator('.feature-playground [data-motion-action="hop"]').getAttribute('aria-pressed'),'true');await page.locator('[data-desktop-edge]').check();assert.equal(await page.locator('[data-feature-edge-notice]').isVisible(),true);await page.locator('[data-desktop-edge]').uncheck();
  await page.locator('.site-footer [data-license-open]').click();assert.equal(await page.locator('#license-dialog').evaluate(e=>e.open),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#license-dialog').evaluate(e=>e.open),false);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#hydration').scrollIntoViewIfNeeded();await page.locator('[data-water-add]').click();assert.match(await page.locator('[data-water-status]').innerText(),/已记录|完成/);report.interactions.push('original pet/edge/license and reduced-motion hydration');
  report.resources=await page.evaluate(()=>({requests:performance.getEntriesByType('resource').length,encodedBodyBytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.encodedBodySize,0)}));assert.deepEqual(report.errors,[]);assert.deepEqual(report.failed,[]);report.passed=true;
 }finally{fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
