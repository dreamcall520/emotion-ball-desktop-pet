/* In-memory examples. Nothing is sent to an App, account or external API. */
(() => {
 'use strict';
 const roots=[...document.querySelectorAll('[data-product-native]')];
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const titlebar=(name,extra='')=>`<div class="pn-titlebar"><span class="pn-dots" aria-hidden="true"><i></i><i></i><i></i></span><strong>${name}</strong>${extra||'<span class="pn-demo-label">交互演示</span>'}</div>`;
 const button=(text,action,cls='')=>`<button type="button" class="pn-button ${cls}" data-action="${action}">${text}</button>`;
 const avatar=new URL('assets/brand-72.webp',new URL('../',location.href)).href;
 function initNotes(root){
  const examples=()=>[{id:1,kind:'note',text:'周末去公园走走\n带上相机，记录一点小美好。',category:'生活',pinned:true,done:false,trashed:false},{id:2,kind:'todo',text:'整理今天的灵感',category:'工作',pinned:false,done:false,trashed:false},{id:3,kind:'todo',text:'给自己留一点休息时间',category:'生活',pinned:false,done:false,trashed:false}];
  let notes=examples(),filter='all',query='',selected=1,nextId=4;
  root.innerHTML=`<div class="pn-window">${titlebar('便签与待办')}<div class="pn-toolbar"><div class="pn-tabs" role="group" aria-label="筛选便签"><button type="button" data-filter="all" aria-pressed="true">全部</button><button type="button" data-filter="note" aria-pressed="false">便签</button><button type="button" data-filter="todo" aria-pressed="false">待办</button><button type="button" data-filter="trash" aria-pressed="false">回收站</button></div>${button('＋ 新建','add')}</div><div class="pn-toolbar"><input class="pn-search" type="search" placeholder="搜索示例记录" aria-label="搜索便签与待办"></div><div class="pn-notes-body"><div class="pn-notes-list"></div><div class="pn-note-desk"><div class="pn-sticky"><header><span data-note-category>桌面便签</span>${button('置顶','pin')}</header><textarea aria-label="编辑示例便签" spellcheck="false"></textarea><div class="pn-sticky-actions">${button('保存','save','pn-button-primary')}${button('移入回收站','trash')}${button('恢复记录','restore')}</div></div><p class="pn-live-status" role="status" aria-live="polite">演示记录可直接编辑。</p></div></div><div class="pn-footer">${button('体验待办提醒','remind')}${button('重置演示','reset')}</div></div>`;
  const list=root.querySelector('.pn-notes-list'),card=root.querySelector('.pn-sticky'),editor=root.querySelector('textarea'),status=root.querySelector('[role="status"]');
  function render(){
   const visible=notes.filter(n=>(filter==='trash'?n.trashed:!n.trashed&&(filter==='all'||n.kind===filter))&&n.text.toLowerCase().includes(query));
   if(!visible.some(n=>n.id===selected))selected=visible[0]?.id;
   list.innerHTML=visible.map(n=>`<div class="pn-note-item${n.id===selected?' is-selected':''}${n.done?' is-complete':''}">${n.kind==='todo'?`<input type="checkbox" data-complete="${n.id}" aria-label="完成：${escape(n.text.split('\n')[0])}" ${n.done?'checked':''} ${n.trashed?'disabled':''}>`:'<span class="pn-note-dot" aria-hidden="true"></span>'}<button class="pn-note-select" type="button" data-note="${n.id}"><strong>${escape(n.text.split('\n')[0]||'新便签')}</strong><small>${n.kind==='todo'?'待办':'便签'} · ${n.category}${n.pinned?' · 已置顶':''}</small></button></div>`).join('')||'<p class="pn-empty">这里还没有记录。</p>';
   const n=notes.find(n=>n.id===selected);card.hidden=!n;
   if(n){editor.value=n.text;card.classList.toggle('is-pinned',n.pinned);root.querySelector('[data-note-category]').textContent=n.kind==='todo'?'待办事项':'桌面便签';const pin=root.querySelector('[data-action="pin"]');pin.textContent=n.pinned?'已置顶':'置顶';pin.setAttribute('aria-pressed',String(n.pinned));root.querySelector('[data-action="trash"]').hidden=n.trashed;root.querySelector('[data-action="restore"]').hidden=!n.trashed;}
   root.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  }
  root.querySelector('input[type="search"]').addEventListener('input',e=>{query=e.target.value.toLowerCase();render();});
  root.addEventListener('change',e=>{if(e.target.matches('[data-complete]')){notes.find(n=>n.id===Number(e.target.dataset.complete)).done=e.target.checked;render();status.textContent=e.target.checked?'完成啦，收好这件小事。':'已恢复为待办。';}});
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.filter){filter=b.dataset.filter;render();return;}
   if(b.dataset.note){selected=Number(b.dataset.note);render();return;}
   const n=notes.find(n=>n.id===selected);
   switch(b.dataset.action){
    case 'add':{const item={id:nextId++,kind:filter==='todo'?'todo':'note',text:'新的小事',category:'日常',pinned:false,done:false,trashed:false};notes.unshift(item);filter=item.kind;query='';root.querySelector('input[type="search"]').value='';selected=item.id;render();editor.focus();editor.select();status.textContent='写下想记住的事。';break;}
    case 'save':if(n){n.text=editor.value.trim()||'新的小事';render();status.textContent='已更新本页演示记录。';}break;
    case 'pin':if(n){n.pinned=!n.pinned;render();status.textContent=n.pinned?'已置顶到演示桌面。':'已取消置顶。';}break;
    case 'trash':if(n){n.trashed=true;render();status.textContent='已移入回收站，可以恢复。';}break;
    case 'restore':if(n){n.trashed=false;filter=n.kind;render();status.textContent='记录已恢复。';}break;
    case 'remind':status.textContent='提醒：整理今天的灵感。忙的话，稍后再来。';card.animate?.([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{transform:'translateY(0)'}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:500});break;
    case 'reset':notes=examples();filter='all';query='';selected=1;root.querySelector('input[type="search"]').value='';render();status.textContent='演示已重置。';break;
   }
  });render();
 }
 function initQuota(root){
  const sources={codex:{name:'Codex',a:['5 小时额度',82,'%','约 2 小时后重置'],b:['周额度',68,'%','按账号周期重置'],values:[24,36,21,47,31,56,38]},zcode:{name:'ZCode',a:['套餐额度',74,'%','套餐使用情况'],b:['本周用量',26,'%','查看明细与趋势'],values:[15,26,38,25,46,30,42]},workbuddy:{name:'WorkBuddy',a:['剩余积分',1250,'分','示例套餐积分'],b:['本周消耗',350,'分','不同来源分开记录'],values:[38,22,46,31,57,28,41]}};
  let source='codex',period=7,selected=null,task='processing';
  root.innerHTML=`<div class="pn-window">${titlebar('额度与进展')}<div class="pn-toolbar"><div class="pn-tabs" role="group" aria-label="额度来源">${Object.entries(sources).map(([id,s])=>`<button type="button" data-source="${id}" aria-pressed="${id===source}">${s.name}</button>`).join('')}</div><span class="pn-demo-label">示例数据</span></div><div class="pn-quota-content"><div class="pn-quota-cards"></div><div class="pn-trend"><header><h3>消耗趋势</h3><div class="pn-tabs" role="group" aria-label="额度趋势范围"><button type="button" data-period="7" aria-pressed="true">近 7 天</button><button type="button" data-period="30" aria-pressed="false">近 30 天</button></div></header><div data-quota-chart></div><p class="pn-trend-readout" role="status">点一下柱形，看看每日消耗。</p></div><p class="pn-quota-task"><span class="pn-task-dot" aria-hidden="true"></span><span data-quota-task></span></p></div></div>`;
  function render(){const s=sources[source];
   root.querySelector('.pn-quota-cards').innerHTML=[s.a,s.b].map(([label,value,unit,note])=>`<div class="pn-quota-card"><header><span>${label}</span><span>${s.name}</span></header><div class="pn-quota-value">${value}<small>${unit}</small></div><div class="pn-meter"><span style="--progress:${unit==='%'?value:Math.min(value/20,85)}%"></span></div><p>${note}</p></div>`).join('');
   const values=Array.from({length:period},(_,i)=>s.values[i%7]+(period===30?(i*7)%13:0));const step=430/period;
   root.querySelector('[data-quota-chart]').innerHTML=`<svg viewBox="0 0 460 165" role="img" aria-label="${s.name}近${period}天消耗示例"><path d="M15 135H445" fill="none" stroke="var(--line)"/>${values.map((v,i)=>{const x=15+i*step+step*.18;return `<rect x="${x.toFixed(2)}" y="${135-v*1.65}" width="${(step*.64).toFixed(2)}" height="${v*1.65}" rx="3" fill="currentColor" opacity="${selected===i?1:.48}" tabindex="0" role="button" aria-label="第${i+1}天，示例消耗${v}${source==='workbuddy'?'分':'%'}" data-quota-day="${i}"><title>第${i+1}天：${v}${source==='workbuddy'?'分':'%'}</title></rect>`;}).join('')}<text x="15" y="157">${period} 天前</text><text x="423" y="157">今天</text></svg>`;
   root.querySelectorAll('[data-source]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.source===source)));root.querySelectorAll('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.period)===period)));
   if(selected===null)root.querySelector('.pn-trend-readout').textContent='点一下柱形，看看每日消耗。';
   root.querySelector('[data-quota-task]').textContent=s.name+(task==='processing'?' 处理中 · 球球陪你等结果':task==='completed'?' 有新结果 · 球球提醒你看看':' 结果已查看');
   const selectDay=b=>{selected=Number(b.dataset.quotaDay);root.querySelector('.pn-trend-readout').textContent=`第 ${selected+1} 天 · 示例消耗 ${values[selected]}${source==='workbuddy'?' 分':'%'}`;root.querySelectorAll('[data-quota-day]').forEach((r,i)=>r.setAttribute('opacity',i===selected?'1':'.48'));};
   root.querySelectorAll('[data-quota-day]').forEach(b=>{b.addEventListener('click',()=>selectDay(b));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectDay(b);}});});
  }
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.source){source=b.dataset.source;selected=null;render();}if(b.dataset.period){period=Number(b.dataset.period);selected=null;render();}});
  document.addEventListener('website-task-command',e=>{if(['processing','completed','viewed'].includes(e.detail?.state)){task=e.detail.state;render();document.dispatchEvent(new CustomEvent('quota-demo-task-state',{detail:{state:task}}));}});render();
 }
 function initChat(root){
  const histories={daily:[{role:'assistant',text:'今天也陪着你。想让我做个什么小动作？'}],inspiration:[{role:'user',text:'记住刚才那个灵感。'},{role:'assistant',text:'小小的想法，也值得被好好留住。'}]};
  let current='daily',image=avatar,action='',appearance={shape:'blob',bodyColor:'#eeede5',eyeColor:'#252423'},actors=[];
  root.innerHTML=`<div class="pn-window">${titlebar('球球聊天','<select class="pn-chat-source" aria-label="聊天来源演示"><option>Codex · 演示</option><option>ZCode · 演示</option><option>WorkBuddy · 演示</option></select>')}<div class="pn-chat-layout"><aside class="pn-chat-history"><span>聊天记录</span><button type="button" data-history="daily" aria-pressed="true">今天的小事</button><button type="button" data-history="inspiration" aria-pressed="false">一点灵感</button></aside><div class="pn-chat-main"><div class="pn-chat-messages" role="log" aria-label="示例聊天记录" aria-live="polite"></div><div class="pn-chat-suggestions">${button('跳一跳','jump')}${button('转个圈','spin')}${button('歇一会','sleep')}</div><form class="pn-chat-form"><input class="pn-chat-input" aria-label="聊天演示输入" placeholder="试着说：跳一跳" maxlength="200" autocomplete="off"><button class="pn-button pn-button-primary" type="submit">发送</button></form><p class="pn-chat-action" role="status">本页为动作与聊天交互演示。</p></div></div></div>`;
  function syncActors(){actors.forEach((actor,i)=>actor.setActive(i===actors.length-1&&root.dataset.demoActive==='true'));}
  function render(){
   actors.forEach(actor=>actor.destroy());actors=[];
   const messages=root.querySelector('.pn-chat-messages');messages.innerHTML=histories[current].map(m=>`<div class="pn-message" data-role="${m.role}">${m.role==='assistant'?`<span class="pn-chat-avatar" aria-label="球球"><img src="${escape(image)}" alt=""></span>`:''}<p>${escape(m.text)}</p></div>`).join('');
   if(window.QiuqiuNativePets)messages.querySelectorAll('.pn-chat-avatar').forEach(host=>actors.push(window.QiuqiuNativePets.render(host,appearance,{active:false})));
   syncActors();
   if(action){
    const spriteAction=appearance.shape==='codex-pet'?(action==='sleep'?'waiting':action==='spin'?'wave':action):appearance.shape==='new-year-sheep'?(action==='sleep'?'idle':'joy'):(action==='jump'?'hop':action==='sleep'?'idle':action);
    actors.at(-1)?.play(spriteAction);
    const last=messages.querySelectorAll('.pn-chat-avatar');if(last.length)last[last.length-1].dataset.action=action;
   }
   messages.scrollTop=messages.scrollHeight;root.querySelectorAll('[data-history]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.history===current)));
  }
  function send(text){text=text.trim();if(!text)return;action=/跳/.test(text)?'jump':/转/.test(text)?'spin':/休息|睡|歇/.test(text)?'sleep':'';const response=action==='jump'?'好呀，跳一跳！':action==='spin'?'转个圈，换个心情。':action==='sleep'?'那就一起安静一会儿。':'这是页面里的聊天演示。可以试试让我「跳一跳」或「转个圈」。';histories[current].push({role:'user',text},{role:'assistant',text:response});histories[current]=histories[current].slice(-20);render();root.querySelector('[role="status"]').textContent=action?'球球正在用小动作回应。':'演示不会连接你的账号或发送给 AI。';}
  root.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const input=root.querySelector('input');send(input.value);input.value='';});
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.history){current=b.dataset.history;action='';render();}else if(b.dataset.action)send({jump:'跳一跳',spin:'转个圈',sleep:'歇一会'}[b.dataset.action]||'');});
  document.addEventListener('qiuqiu-native-avatar',e=>{if(e.detail?.example&&e.detail.appearance){appearance={...e.detail.appearance};action='';render();}});
  new MutationObserver(syncActors).observe(root,{attributes:true,attributeFilter:['data-demo-active']});render();
 }
 for(const root of roots){root.classList.add('product-native');({notes:initNotes,quota:initQuota,chat:initChat}[root.dataset.productNative])?.(root);}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.dataset.demoActive=String(entry.isIntersecting&&!document.hidden&&!reduced.matches)),{threshold:.1});roots.forEach(root=>observer.observe(root));}
 const sync=()=>roots.forEach(root=>root.dataset.demoActive=String(!document.hidden&&!reduced.matches&&root.getBoundingClientRect().bottom>0&&root.getBoundingClientRect().top<innerHeight));
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync();
 document.documentElement.dataset.nativeProductReady='true';
})();
