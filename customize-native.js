/* Public examples only. No Electron bridge, file access, AI request or App settings. */
(() => {
 'use strict';
 const base=new URL('.',document.currentScript.src), asset=p=>new URL(p,base).href;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), actors=new Set();
 let pagePaused=false;
 const defaults={shape:'blob',bodyColor:'#EEEBE4',eyeColor:'#1A1A1A',sheepTheme:'none'};
 const shapes=[['blob','经典'],['cloud','云朵'],['aurora-cloud','幻彩'],['square','方糖'],['new-year-sheep','咩咩']];
 const palettes=[['#EEEBE4','奶白'],['#1B1C20','墨黑'],['#F5D9C5','蜜桃'],['#DCE8DD','薄荷'],['#D9E5F2','晴空'],['#8B72D8','淡紫'],['#5B3BC7','暮紫']];
 const pets=[{id:'ikun',name:'ikun',file:'demos/customize/assets/demo-ikun.webp'},{id:'chunye',name:'春野',file:'demos/customize/assets/demo-chunye.webp'}];
 const petDurations=[[1680,660,660,840,840,1920],[120,120,120,120,120,120,120,220],[120,120,120,120,120,120,120,220],[140,140,140,280],[140,140,140,140,280],[140,140,140,140,140,140,140,240],[150,150,150,150,150,260],[120,120,120,120,120,220],[150,150,150,150,150,280]];
 const petActions=[['idle','待机'],['run-right','向右跑'],['run-left','向左跑'],['wave','挥手'],['jump','跳跃'],['fail','失败'],['waiting','等待'],['running','处理中'],['checking','检查']];
 const ballActions=[['idle','待机'],['hop','跳一跳'],['jelly','软乎乎'],['sway','摇一摇'],['peek','探探头'],['bow','鞠个躬'],['spin','转一圈']];
 const sheepActions=[['idle','待机'],['greet','打招呼'],['joy','开心'],['working','处理中']];
 const sheepThemes=[['none','日常'],['spring-festival','春节'],['halloween','万圣'],['christmas','圣诞']];
 const sheepSheets={"none":{"idle":{"file":"none/idle.png","columns":6,"frameCount":3,"durations":[2600,120,500]},"greet":{"file":"none/greet.png","columns":6,"frameCount":8,"durations":[450,160,180,180,160,300,200,450]},"joy":{"file":"none/joy.png","columns":6,"frameCount":8,"durations":[300,200,240,360,200,220,180,300]},"working":{"file":"none/working.png","columns":6,"frameCount":7,"durations":[800,650,850,650,800,750,500]}},"halloween":{"idle":{"file":"halloween/idle.png","columns":6,"frameCount":3,"durations":[2600,120,500]},"greet":{"file":"halloween/greet.png","columns":6,"frameCount":6,"durations":[300,220,300,190,220,350]},"joy":{"file":"halloween/joy.png","columns":6,"frameCount":7,"durations":[160,130,150,200,130,130,160]},"working":{"file":"halloween/working.png","columns":6,"frameCount":7,"durations":[720,520,420,650,120,650,520]}},"christmas":{"idle":{"file":"christmas/idle.png","columns":6,"frameCount":3,"durations":[2600,120,500]},"greet":{"file":"christmas/greet.png","columns":6,"frameCount":7,"durations":[300,200,260,500,220,180,400]},"joy":{"file":"christmas/joy.png","columns":6,"frameCount":6,"durations":[260,220,650,240,240,400]},"working":{"file":"christmas/working.png","columns":6,"frameCount":7,"durations":[720,520,420,650,120,650,520]}},"spring-festival":{"idle":{"file":"spring-festival/idle.png","columns":6,"frameCount":3,"durations":[2600,120,500]},"greet":{"file":"spring-festival/greet.png","columns":6,"frameCount":6,"durations":[300,350,420,800,450,450]},"joy":{"file":"spring-festival/joy.png","columns":6,"frameCount":6,"durations":[220,250,550,250,230,300]},"working":{"file":"spring-festival/working.png","columns":6,"frameCount":7,"durations":[450,400,450,450,120,550,300]}}};
 const images=new Map();
 function loadImage(src){if(!images.has(src))images.set(src,new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>{images.delete(src);reject(new Error('Example artwork unavailable'));};i.src=src;}));return images.get(src);}
 function label(a){return a.shape==='codex-pet'?(pets.find(p=>p.id===a.codexPetId)?.name||'示例宠物'):(shapes.find(p=>p[0]===a.shape)?.[1]||'经典');}
 function render(host,raw={},options={}){
  const a={...defaults,...raw};host.replaceChildren();host.dataset.petReady='loading';
  let enabled=options.active!==false,destroyed=false,engine=null,raf=0,image=null,start=0,previous=0,elapsed=0,frame=0,action='idle',currentSheet=null,flight=0,motionStart=0;
  const canPlay=()=>enabled&&!destroyed&&!pagePaused&&!document.hidden&&!reduced.matches;
  const isSprite=a.shape==='codex-pet'||a.shape==='new-year-sheep';
  let canvas,ctx;
  if(isSprite){canvas=document.createElement('canvas');canvas.width=a.shape==='codex-pet'?192:320;canvas.height=a.shape==='codex-pet'?208:320;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label(a));host.append(canvas);ctx=canvas.getContext('2d');}
  else if(window.EmotionBall&&window.EB_CUSTOM_SHAPES){
   engine=EmotionBall.create(host,{emotion:'50',fallbackId:'50',shape:a.shape,customShape:EB_CUSTOM_SHAPES.createShape(a),color:a.bodyColor,eyeColor:a.eyeColor,glowPinkColor:'#D05ED6',glowGoldColor:'#D0AD8A',auroraStyle:'dimensional',idle:false,autostart:false,eyeScale:1,label:label(a)+'球球预览'});
   engine.renderStatic();host.dataset.petReady='ready';
  } else {host.textContent='预览正在准备';host.dataset.petReady='error';}
  function stop(){cancelAnimationFrame(raf);raf=0;previous=0;}
  function paint(){if(!image||!ctx||!currentSheet)return;const w=canvas.width,h=canvas.height,col=frame%currentSheet.columns,row=(currentSheet.row||0)+Math.floor(frame/currentSheet.columns);ctx.clearRect(0,0,w,h);ctx.drawImage(image,col*w,row*h,w,h,0,0,w,h);canvas.dataset.action=action;canvas.dataset.frame=String(frame);}
  function tick(now){raf=0;if(!canPlay())return;if(isSprite&&currentSheet&&image){if(previous)elapsed+=Math.min(100,now-previous);previous=now;const dur=currentSheet.durations;while(elapsed>=dur[frame]){elapsed-=dur[frame];frame=(frame+1)%currentSheet.count;}paint();}
   if(engine&&action!=='idle'&&motionStart){const time=now-motionStart;if(action==='spin'){if(time>1800){action='idle';motionStart=0;}}else{const sample=window.InteractionMotion?.sampleMotion(action,time);if(sample){engine.setMotionFrame(sample);if(sample.done){action='idle';motionStart=0;engine.stopMotion();}}}}
   raf=requestAnimationFrame(tick);
  }
  function sync(){stop();if(engine){engine.setActive(canPlay());if(!canPlay()){engine.stopMotion();engine.renderStatic();}}if(reduced.matches){frame=elapsed=0;paint();}if(canPlay()&&(isSprite||motionStart))raf=requestAnimationFrame(tick);}
  function play(next='idle'){
   const allowed=a.shape==='codex-pet'?petActions:a.shape==='new-year-sheep'?sheepActions:ballActions;
   if(!allowed.some(x=>x[0]===next))return false;
   action=next;frame=elapsed=0;previous=0;motionStart=0;
   if(isSprite){
    stop();image=null;host.querySelectorAll('.cn-art-error').forEach(e=>e.remove());
    let source;
    if(a.shape==='codex-pet'){const index=petActions.findIndex(x=>x[0]===action),pet=pets.find(p=>p.id===a.codexPetId)||pets[0];currentSheet={columns:8,row:index,count:petDurations[index].length,durations:petDurations[index]};source=asset(pet.file);}
    else{const theme=sheepSheets[a.sheepTheme]?a.sheepTheme:'none',sheet=sheepSheets[theme][action];currentSheet={columns:sheet.columns,count:sheet.frameCount,durations:sheet.durations};source=asset('demos/sheep/assets/sheep/'+sheet.file);}
    const token=++flight;host.dataset.petReady='loading';loadImage(source).then(i=>{if(destroyed||token!==flight)return;image=i;host.dataset.petReady='ready';paint();sync();}).catch(()=>{if(destroyed||token!==flight)return;host.dataset.petReady='error';host.setAttribute('aria-label','示例素材暂未加载，可重新选择重试');if(host.matches('.cn-pet')){const error=document.createElement('span');error.className='cn-art-error';error.textContent='图片暂未加载，重新选择可重试。';host.append(error);}});
   }else if(engine){engine.stopMotion();engine.setEmotion('50');if(next!=='idle'&&!reduced.matches){motionStart=performance.now();if(next==='spin')engine.spin(1);}sync();}
   return true;
  }
  const controller={setActive(on){enabled=on===true;sync();},play,destroy(){destroyed=true;flight++;stop();engine?.destroy();actors.delete(controller);host.replaceChildren();},sync};
  actors.add(controller);play('idle');sync();return controller;
 }
 window.QiuqiuNativePets=Object.freeze({render});
 function syncActors(){actors.forEach(a=>a.sync());}
 reduced.addEventListener('change',syncActors);document.addEventListener('visibilitychange',syncActors);
 document.addEventListener('website-motion-pause',e=>{pagePaused=e.detail?.paused===true;syncActors();});
 function initCustomizer(root){
  root.innerHTML=`<div class="cn-workspace"><div class="cn-preview"><p class="cn-eyebrow">换个模样，还是你的球球</p><div class="cn-stage"><div class="cn-pet" data-cn-host></div></div><p class="cn-pet-name" data-cn-name>经典</p><div class="cn-playback"><label>动作<select data-cn-action aria-label="选择预览动作"></select></label><button class="cn-small-button" type="button" data-cn-replay>再播一次</button><button class="cn-small-button" type="button" data-cn-pause aria-pressed="false">暂停</button></div></div><div class="cn-settings"><div><span class="cn-field-title">选择形象</span><div class="cn-choices" role="group" aria-label="球球形象">${shapes.map(([id,name])=>`<button class="cn-choice" type="button" data-cn-shape="${id}" aria-pressed="${id==='blob'}">${name}</button>`).join('')}</div></div><div data-cn-colours><span class="cn-field-title">球体配色</span><div class="cn-palette" role="group" aria-label="球体配色">${palettes.map(([hex,name])=>`<button class="cn-color" type="button" style="--swatch:${hex}" data-cn-colour="${hex}" aria-label="${name}" aria-pressed="false"></button>`).join('')}</div></div><div data-cn-sheep hidden><span class="cn-field-title">咩咩的四季</span><div class="cn-choices" role="group" aria-label="咩咩主题">${sheepThemes.map(([id,name])=>`<button class="cn-choice" type="button" data-cn-theme="${id}" aria-pressed="false">${name}</button>`).join('')}</div></div><div><div class="cn-pet-select"><label class="cn-field-title" for="cn-example-pet">Codex 示例宠物</label><select id="cn-example-pet" data-cn-pet><option value="">选择一个示例</option>${pets.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div><p class="cn-caption">两只本站示例，可预览 9 类动作。</p></div><div><span class="cn-field-title">收藏的搭配</span><div class="cn-favourites" data-cn-favourites></div></div><div class="cn-save-row"><button class="cn-save" type="button" data-cn-save>应用到演示</button><button class="cn-quiet" type="button" data-cn-favourite>收藏搭配</button><button class="cn-quiet" type="button" data-cn-reset>恢复默认</button></div></div></div><p class="cn-status" data-cn-status role="status" aria-live="polite">可以直接点选、配色和播放动作，试试自己喜欢的模样。</p>`;
  let state={...defaults},actor,visible=false,paused=false,selectedAction='idle';
  const favourites=[{name:'薄荷奶糖',appearance:{...defaults,shape:'square',bodyColor:'#DCE8DD'}},{name:'暮色云朵',appearance:{...defaults,shape:'cloud',bodyColor:'#5B3BC7',eyeColor:'#FFFFFF'}}];
  const status=root.querySelector('[data-cn-status]'),select=root.querySelector('[data-cn-action]');
  function syncPause(){const b=root.querySelector('[data-cn-pause]');b.disabled=reduced.matches;b.textContent=reduced.matches?'已减少动态':paused?'继续':'暂停';b.setAttribute('aria-pressed',String(paused));}
  reduced.addEventListener('change',syncPause);document.addEventListener('website-motion-pause',syncPause);syncPause();
  function update(){
   actor?.destroy();actor=render(root.querySelector('[data-cn-host]'),state,{active:visible&&!paused});
   root.querySelector('[data-cn-name]').textContent=label(state);
   root.querySelectorAll('[data-cn-shape]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cnShape===state.shape)));
   root.querySelectorAll('[data-cn-colour]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cnColour===state.bodyColor)));
   root.querySelectorAll('[data-cn-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cnTheme===state.sheepTheme)));
   root.querySelector('[data-cn-colours]').hidden=['codex-pet','new-year-sheep'].includes(state.shape);
   root.querySelector('[data-cn-sheep]').hidden=state.shape!=='new-year-sheep';
   root.querySelector('[data-cn-pet]').value=state.shape==='codex-pet'?state.codexPetId:'';
   const choices=state.shape==='codex-pet'?petActions:state.shape==='new-year-sheep'?sheepActions:ballActions;
   selectedAction='idle';select.innerHTML=choices.map(([id,name])=>`<option value="${id}">${name}</option>`).join('');
  }
  function drawFavourites(){const list=root.querySelector('[data-cn-favourites]');list.replaceChildren();favourites.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='cn-favourite';b.textContent=f.name;b.addEventListener('click',()=>{state={...f.appearance};update();status.textContent=`正在预览「${f.name}」。`;});list.append(b);});}
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!root.contains(b))return;
   if(b.dataset.cnShape){state={...defaults,shape:b.dataset.cnShape};if(['cloud','aurora-cloud'].includes(state.shape)){state.bodyColor='#5B3BC7';state.eyeColor='#FFFFFF';}update();}
   if(b.dataset.cnColour){state.bodyColor=b.dataset.cnColour;state.eyeColor=state.bodyColor==='#1B1C20'?'#FFFFFF':'#1A1A1A';update();}
   if(b.dataset.cnTheme){state.sheepTheme=b.dataset.cnTheme;update();}
   if(b.hasAttribute('data-cn-replay'))actor?.play(selectedAction);
   if(b.hasAttribute('data-cn-pause')){paused=!paused;b.setAttribute('aria-pressed',String(paused));b.textContent=paused?'继续':'暂停';actor?.setActive(visible&&!paused);}
   if(b.hasAttribute('data-cn-save')){document.dispatchEvent(new CustomEvent('qiuqiu-native-avatar',{detail:{appearance:{...state},label:label(state),example:true}}));status.textContent='这套模样已应用到本页聊天头像。';}
   if(b.hasAttribute('data-cn-favourite')){if(favourites.length>=6){status.textContent='演示中最多收藏 6 套搭配。';return;}favourites.push({name:'我的搭配 '+(favourites.length-1),appearance:{...state}});drawFavourites();status.textContent='已收藏这套搭配，点击名称可以再预览。';}
   if(b.hasAttribute('data-cn-reset')){state={...defaults};update();status.textContent='已恢复经典球球。';}
  });
  root.addEventListener('change',e=>{if(e.target.matches('[data-cn-action]')){selectedAction=e.target.value;actor?.play(selectedAction);}if(e.target.matches('[data-cn-pet]')&&e.target.value){state={...defaults,shape:'codex-pet',codexPetId:e.target.value};update();}});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;actor?.setActive(visible&&!paused);},{rootMargin:'80px'}).observe(root);
  update();drawFavourites();root.dataset.nativeReady='true';
 }
 function initAppearance(root){
  root.innerHTML=`<div class="cn-appearance"><div class="cn-mini"><div class="cn-mini-header"><span class="cn-avatar" data-cn-avatar></span><strong>球球</strong><span class="cn-mini-label">聊天预览</span></div><div class="cn-message is-me">今天也想自在一点。</div><div class="cn-message">嗯，慢慢来，我陪着你。</div><div class="cn-mini-input">和球球聊聊…</div></div><div class="cn-mini"><div class="cn-quota-top"><strong>Codex</strong><small>示例额度</small></div><div class="cn-quota-value"><b>82</b><span>% 剩余</span></div><div class="cn-progress"><span></span></div><p class="cn-quota-note">5 小时额度 · 约 2 小时后重置</p><div class="cn-mini-trend" aria-label="7 天用量示例">${[38,55,44,72,59,80,48].map(n=>`<span style="--bar:${n}%"></span>`).join('')}</div></div></div>`;
  let avatar=render(root.querySelector('[data-cn-avatar]'),defaults,{active:false});
  document.addEventListener('qiuqiu-native-avatar',e=>{if(!e.detail?.example)return;avatar.destroy();avatar=render(root.querySelector('[data-cn-avatar]'),e.detail.appearance,{active:false});});
  const ap=root.closest('[data-appearance-demo]');
  if(ap){
   function controls(){ap.querySelectorAll('[data-ap-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.apTheme===ap.dataset.uiTheme)));ap.querySelectorAll('[data-ap-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.apLook===ap.dataset.look)));const check=ap.querySelector('[data-ap-contrast]');if(check)check.checked=ap.dataset.mode==='accessible';}
   ap.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.apTheme)ap.dataset.uiTheme=b.dataset.apTheme;if(b.dataset.apLook)ap.dataset.look=b.dataset.apLook;controls();});
   ap.addEventListener('change',e=>{if(e.target.matches('[data-ap-contrast]'))ap.dataset.mode=e.target.checked?'accessible':'standard';});controls();
  }
  root.dataset.nativeReady='true';
 }
 document.querySelectorAll('[data-native-customize]').forEach(initCustomizer);
 document.querySelectorAll('[data-native-appearance]').forEach(initAppearance);
})();
