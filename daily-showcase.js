/* Small, self-contained product demos. Synthetic data remains in this page only. */
(() => {
  'use strict';
  const weekday = ['日', '一', '二', '三', '四', '五', '六'];
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const dateAt = (y,m,d) => new Date(y,m,d,12);
  const cloneDate = d => dateAt(d.getFullYear(),d.getMonth(),d.getDate());
  const today = () => cloneDate(new Date());
  const icon = name => `<svg class="ds-symbol" viewBox="0 0 24 24" aria-hidden="true">${name === 'calendar' ? '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18M8 15h.1M12 15h.1M16 15h.1M8 18h.1M12 18h.1"/>' : '<path d="M12 2C9 6 5 10 5 14a7 7 0 0 0 14 0c0-4-4-8-7-12Z"/><path d="M8 14a4 4 0 0 0 4 4"/>'}</svg>`;
  const optionsHtml = (values, chosen, unit) => values.map(n=>`<option value="${n}"${n===chosen?' selected':''}>${n.toLocaleString('zh-CN')} ${unit}</option>`).join('');

  function mountCalendar(root) {
    const state = {view:'month',selected:today()};
    root.innerHTML = `<div class="ds-window"><header class="ds-topbar"><span class="ds-title">${icon('calendar')}球球日历</span><div class="ds-segment" role="group" aria-label="日历演示视图">${[['day','日'],['week','周'],['month','月'],['year','年']].map(([key,label])=>`<button type="button" data-cal-view="${key}" aria-pressed="${key==='month'}">${label}</button>`).join('')}</div><span class="ds-sample">交互演示</span></header><div class="ds-calendar-body"><div class="ds-calendar-main"><div class="ds-calendar-toolbar"><h3 class="ds-calendar-heading" data-cal-heading></h3><div class="ds-calendar-arrows"><button class="ds-plain" type="button" data-cal-today>今天</button><button class="ds-plain ds-arrow" type="button" data-cal-step="-1" aria-label="上一页日历">‹</button><button class="ds-plain ds-arrow" type="button" data-cal-step="1" aria-label="下一页日历">›</button></div></div><div data-cal-content></div></div><aside class="ds-agenda" aria-label="演示日程"><p class="ds-agenda-date" data-cal-selected-month></p><h4 data-cal-selected-day></h4><div class="ds-agenda-label">演示日程 <span>2 项</span></div><div class="ds-event ds-event-first"><div><strong>留一点时间给自己</strong><small>10:00 – 10:30</small></div></div><div class="ds-event"><div><strong>完成今天的小目标</strong><small>15:00 – 16:00</small></div></div><p class="ds-agenda-note">试着选个日期，或切换日、周、月、年。</p></aside></div></div>`;
    const content = root.querySelector('[data-cal-content]');
    const lunarDay = date => {
      try { return new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{day:'numeric'}).format(date); } catch { return ''; }
    };
    function monthCells(monthDate, mini=false) {
      const y=monthDate.getFullYear(),m=monthDate.getMonth();
      const start=(dateAt(y,m,1).getDay()+6)%7;
      const count=new Date(y,m+1,0).getDate();
      const end=mini?Math.ceil((start+count)/7)*7:42;
      let result='';
      for(let i=0;i<end;i++) {
        const d=dateAt(y,m,i-start+1); const outside=d.getMonth()!==m;
        if(mini) { result+=`<span>${outside?'':d.getDate()}</span>`; continue; }
        const key=dayKey(d),selected=key===dayKey(state.selected);
        result+=`<button class="ds-date" type="button" data-cal-date="${key}" data-outside="${outside}" data-today="${key===dayKey(today())}" data-event="${[3,8,12,18,23].includes(d.getDate())}" aria-label="${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日" aria-pressed="${selected}"><span>${d.getDate()}</span><small>${lunarDay(d)}</small></button>`;
      }
      return result;
    }
    function render() {
      const d=state.selected,y=d.getFullYear(),m=d.getMonth();
      root.querySelectorAll('[data-cal-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.calView===state.view)));
      root.querySelector('[data-cal-heading]').textContent=state.view==='year'?`${y} 年`:`${y} 年 ${m+1} 月`;
      root.querySelector('[data-cal-selected-month]').textContent=`${m+1} 月 · 星期${weekday[d.getDay()]}`;
      root.querySelector('[data-cal-selected-day]').textContent=pad(d.getDate());
      if(state.view==='month') content.innerHTML=`<div class="ds-weekdays" aria-hidden="true">${['一','二','三','四','五','六','日'].map(w=>`<span>${w}</span>`).join('')}</div><div class="ds-month-grid" aria-label="月历日期">${monthCells(d)}</div>`;
      else if(state.view==='week') {
        const start=dateAt(y,m,d.getDate()-(d.getDay()+6)%7);
        content.innerHTML=`<div class="ds-week-view" aria-label="周历日期">${Array.from({length:7},(_,i)=>{const v=dateAt(start.getFullYear(),start.getMonth(),start.getDate()+i);return `<button class="ds-week-day" type="button" data-cal-date="${dayKey(v)}" aria-label="${v.getMonth()+1}月${v.getDate()}日" aria-pressed="${dayKey(v)===dayKey(d)}"><small>周${weekday[v.getDay()]}</small><b>${v.getDate()}</b><span class="ds-week-marker" aria-hidden="true"></span></button>`;}).join('')}</div>`;
      } else if(state.view==='year') content.innerHTML=`<div class="ds-year-grid" aria-label="选择月份">${Array.from({length:12},(_,i)=>`<button class="ds-mini-month" type="button" data-cal-month="${i}" aria-pressed="${i===m}" aria-label="${y}年${i+1}月"><strong>${i+1} 月</strong><span class="ds-mini-days" aria-hidden="true">${monthCells(dateAt(y,i,1),true)}</span></button>`).join('')}</div>`;
      else content.innerHTML='<div class="ds-day-view" aria-label="日程时间轴"><div class="ds-timeline-row"><time>10:00</time><div class="ds-timeline-card">留一点时间给自己<small>休息一下，去窗边看看。</small></div></div><div class="ds-timeline-row"><time>15:00</time><div class="ds-timeline-card">完成今天的小目标<small>一步一步，也是一种进展。</small></div></div><span class="ds-sample">示例日程，不会读取你的日历。</span></div>';
      root.dataset.calendarView=state.view;
    }
    root.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b||!root.contains(b))return;
      if(b.dataset.calView)state.view=b.dataset.calView;
      else if(b.hasAttribute('data-cal-today'))state.selected=today();
      else if(b.dataset.calStep) {
        const n=Number(b.dataset.calStep),d=state.selected;
        if(state.view==='year')state.selected=dateAt(d.getFullYear()+n,d.getMonth(),1);
        else if(state.view==='month')state.selected=dateAt(d.getFullYear(),d.getMonth()+n,1);
        else state.selected=dateAt(d.getFullYear(),d.getMonth(),d.getDate()+n*(state.view==='week'?7:1));
      } else if(b.dataset.calDate) { const [y,m,d]=b.dataset.calDate.split('-').map(Number);state.selected=dateAt(y,m-1,d); }
      else if(b.dataset.calMonth!==undefined) {state.selected=dateAt(state.selected.getFullYear(),Number(b.dataset.calMonth),1);state.view='month';}
      else return;
      const focused=b.hasAttribute('data-cal-view')||b.hasAttribute('data-cal-step')||b.hasAttribute('data-cal-today');
      render();
      if(!focused)root.querySelector(`[data-cal-date="${dayKey(state.selected)}"]`)?.focus({preventScroll:true});
    });
    render();
  }

  const styleNames={panel:'整卡水面',ball:'球球',drop:'水滴',glass:'玻璃杯',whale:'小鲸鱼',sprout:'小番茄'};
  let nextID=0;
  function waterArt(style,progress,id,mini=false) {
    const shapes={panel:'M33 29Q33 17 45 17H195Q207 17 207 29V151Q207 163 195 163H45Q33 163 33 151Z',ball:'M183 94a63 63 0 1 1-126 0 63 63 0 1 1 126 0Z',drop:'M120 20C101 48 66 75 66 111a54 54 0 0 0 108 0c0-36-35-63-54-91Z',glass:'M71 28Q120 20 169 28L160 148Q159 160 146 160H94Q81 160 80 148Z',whale:'M38 94C44 57 95 48 130 75l24 26q33 8 47-32 19 25-1 45 17 13 1 26-21-18-43-2C104 181 26 144 38 94Z',sprout:'M84 106Q120 99 156 106l-5 44q-1 13-14 13h-34q-13 0-14-13Z'};
    const shape=shapes[style],level=mini?110:163-Math.min(1,Math.max(0,progress))*139;
    const face=['ball','drop','whale'].includes(style)?`<g class="ds-eyes" fill="#344957">${style==='whale'?'<circle cx="66" cy="109" r="3.2"/>':'<ellipse cx="105" cy="99" rx="3.8" ry="6.5"/><ellipse cx="133" cy="99" rx="3.8" ry="6.5"/>'}</g>`:'';
    const plant=style==='sprout'?'<g stroke="#709c83" stroke-linecap="round" fill="none" stroke-width="3"><path d="M120 145V42m0 31-21-16m21 39 21-17"/><path d="M117 71Q87 72 86 45q24 0 31 26m7-14q-1-28 25-26 1 22-25 26" fill="#a1c8a8" stroke="none"/><circle cx="143" cy="89" r="13" fill="#ec9a86" stroke="none"/><path d="m135 78 9 4 5-7"/></g>':'';
    const extra=style==='whale'?'<path d="M101 61q-11-9-9-24m2 11q10-17 22-11" stroke="#9ed9eb" stroke-width="5" stroke-linecap="round" fill="none"/>':style==='glass'?'<path d="M86 42l5 93" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M72 28q48 10 96 0" stroke="#a8c5d7" stroke-width="1.5" fill="none"/>':'';
    return `<svg viewBox="0 0 240 180" aria-hidden="true"><defs><linearGradient id="${id}-water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#9cdcef"/><stop offset="1" stop-color="#6bafe0"/></linearGradient><radialGradient id="${id}-body" cx=".35" cy=".25" r=".8"><stop stop-color="#fffefa"/><stop offset=".65" stop-color="#edeae3"/><stop offset="1" stop-color="#c9c7c0"/></radialGradient><clipPath id="${id}-shape"><path d="${shape}"/></clipPath></defs><g class="${mini?'':'ds-floating-character'}"><path d="${shape}" fill="${style==='ball'?`url(#${id}-body)`:style==='whale'?'#c1dce7':'#d9edf333'}" stroke="${style==='ball'?'#f7f7f2':'#a4c5d7'}" stroke-width="1.4"/><g clip-path="url(#${id}-shape)"><g class="ds-water-surface" style="transform:translateY(${level}px)"><path class="ds-wave ds-wave-secondary" d="M-20 3Q20-6 60 3T140 3T220 3T300 3V190H-20Z" fill="#d6f5f6"/><path class="ds-wave" d="M-20 0Q20 10 60 0T140 0T220 0T300 0V190H-20Z" fill="url(#${id}-water)" opacity="${style==='ball'?'.78':'.86'}"/></g></g>${plant}${face}${extra}</g></svg>`;
  }
  function mountHydration(root) {
    const id=`ds-hydration-${++nextID}`;
    const state={style:'glass',goal:2000,cup:250,total:1000,added:[],range:7,chart:'bar',message:'点一杯试试，演示记录只留在当前页面。'};
    root.innerHTML=`<div class="ds-window"><header class="ds-topbar"><span class="ds-title">${icon('water')}喝水，也有小小陪伴。</span><span class="ds-sample">演示数据 · 可交互</span></header><div class="ds-hydration-body"><div class="ds-water-card"><div class="ds-water-caption"><span data-water-style-label>玻璃杯</span><span class="ds-water-check" data-water-check hidden>✓ 今日达标</span></div><p class="ds-water-amount" aria-live="polite"><span data-water-total>1,000</span><small>mL</small></p><p class="ds-water-goal" data-water-goal>每日目标 2,000 mL</p><div class="ds-water-art" data-water-art></div><div class="ds-water-controls"><button class="ds-primary" type="button" data-water-add>＋ 250 mL</button><button class="ds-secondary" type="button" data-water-undo disabled>撤销</button></div></div><div class="ds-water-options"><label class="ds-field"><span>每日目标</span><select data-water-select="goal" aria-label="演示每日喝水目标">${optionsHtml([1000,1500,2000,2500],2000,'mL')}</select></label><label class="ds-field"><span>每杯容量</span><select data-water-select="cup" aria-label="演示每杯容量">${optionsHtml([150,250,350,500],250,'mL')}</select></label><p class="ds-field-label">六款小组件</p><div class="ds-style-grid" role="group" aria-label="喝水演示样式">${Object.entries(styleNames).map(([key,name])=>`<button class="ds-style-button" type="button" data-water-style="${key}" aria-pressed="${key==='glass'}">${waterArt(key,.55,id+'-thumb-'+key,true)}<span>${name}</span></button>`).join('')}</div><p class="ds-water-status" data-water-status role="status" aria-live="polite"></p></div></div><div class="ds-trend"><div class="ds-trend-header"><h4 class="ds-trend-heading">每一杯，都看得见。</h4><div class="ds-trend-controls"><div class="ds-segment" role="group" aria-label="饮水趋势天数"><button type="button" data-water-range="7" aria-pressed="true">近 7 天</button><button type="button" data-water-range="30" aria-pressed="false">近 30 天</button></div><div class="ds-segment" role="group" aria-label="饮水趋势图形"><button type="button" data-water-chart="bar" aria-pressed="true">柱状</button><button type="button" data-water-chart="line" aria-pressed="false">折线</button></div></div></div><div data-water-chart-content></div><div class="ds-trend-footer"><span>合成数据，仅供体验</span><span data-water-average></span></div></div></div>`;
    const series=Array.from({length:29},(_,i)=>[1250,1750,1500,2000,2250,1500,1750,1000,2000,2250,1500,1750,2000][i%13]);
    function renderChart() {
      const values=[...series,state.total].slice(-state.range),max=Math.max(state.goal,...values,2500),w=600,h=124,left=13,right=587,top=12,bottom=102;
      const x=i=>left+(right-left)*(i+.5)/values.length,y=v=>bottom-v/max*(bottom-top);
      const nodes=state.chart==='bar'?values.map((v,i)=>`<rect class="ds-chart-bar" x="${x(i)-(state.range===7?13:4)}" y="${y(v)}" width="${state.range===7?26:8}" height="${bottom-y(v)}" rx="${state.range===7?5:2}"/>`).join(''):`<polyline points="${values.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--ds-blue)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="${state.range===7?3:1.8}" fill="var(--accent)"/>`).join('')}`;
      const first=dateAt(today().getFullYear(),today().getMonth(),today().getDate()-state.range+1);
      root.querySelector('[data-water-chart-content]').innerHTML=`<svg class="ds-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="近${state.range}天饮水${state.chart==='bar'?'柱状':'折线'}图，当前演示今日${state.total}毫升"><path class="ds-chart-grid" d="M0 ${y(state.goal)}H600M0 ${bottom}H600"/>${nodes}<text class="ds-chart-label" x="3" y="121">${first.getMonth()+1}/${first.getDate()}</text><text class="ds-chart-label" text-anchor="end" x="597" y="121">今天</text></svg>`;
      root.querySelector('[data-water-average]').textContent=`日均 ${Math.round(values.reduce((a,b)=>a+b,0)/values.length).toLocaleString('zh-CN')} mL`;
    }
    function render() {
      root.querySelector('[data-water-total]').textContent=state.total.toLocaleString('zh-CN');
      root.querySelector('[data-water-goal]').textContent=`每日目标 ${state.goal.toLocaleString('zh-CN')} mL`;
      root.querySelector('[data-water-style-label]').textContent=styleNames[state.style];
      root.querySelector('[data-water-check]').hidden=state.total<state.goal;
      root.querySelector('[data-water-add]').textContent=`＋ ${state.cup} mL`;
      root.querySelector('[data-water-undo]').disabled=!state.added.length;
      const art=root.querySelector('[data-water-art]');
      if(art.dataset.style!==state.style) {
        art.innerHTML=waterArt(state.style,state.total/state.goal,id+'-main');art.dataset.style=state.style;
      } else art.querySelector('.ds-water-surface').style.transform=`translateY(${163-Math.min(1,Math.max(0,state.total/state.goal))*139}px)`;
      root.querySelector('[data-water-status]').textContent=state.message;
      root.querySelectorAll('[data-water-style]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.waterStyle===state.style)));
      root.querySelectorAll('[data-water-range]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.waterRange)===state.range)));
      root.querySelectorAll('[data-water-chart]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.waterChart===state.chart)));
      root.dataset.hydrationTotal=String(state.total);root.dataset.hydrationStyle=state.style;
      renderChart();
    }
    root.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b||!root.contains(b))return;
      if(b.hasAttribute('data-water-add')) { state.added.push(state.cup);state.total+=state.cup;state.message=state.total>=state.goal?'今天的小目标，完成了。':`已记录 ${state.cup} mL，慢慢喝就好。`; }
      else if(b.hasAttribute('data-water-undo')) { if(!state.added.length)return;state.total-=state.added.pop();state.message='已撤销上一杯，其他演示记录保留。'; }
      else if(b.dataset.waterStyle) {state.style=b.dataset.waterStyle;state.message=`已切换${styleNames[state.style]}。`;}
      else if(b.dataset.waterRange)state.range=Number(b.dataset.waterRange);
      else if(b.dataset.waterChart)state.chart=b.dataset.waterChart;
      else return;
      render();
    });
    root.addEventListener('change',event=>{
      const field=event.target.dataset.waterSelect;if(!['goal','cup'].includes(field))return;
      state[field]=Number(event.target.value);state.message=field==='goal'?'每日目标已更新。':'下一杯使用新的容量。';render();
    });
    render();
  }

  const roots=[...document.querySelectorAll('[data-daily-demo]')];
  roots.forEach(root=>{
    if(root.dataset.dailyReady)return;
    if(root.dataset.dailyDemo==='calendar')mountCalendar(root);
    else if(root.dataset.dailyDemo==='hydration')mountHydration(root);
    else return;
    root.dataset.dailyReady='true';root.dataset.motion='paused';
  });
  const updateMotion=()=>roots.forEach(root=>root.dataset.motion=!document.hidden&&root.dataset.inView==='true'?'playing':'paused');
  if('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>entry.target.dataset.inView=String(entry.isIntersecting));updateMotion();},{threshold:.05});
    roots.forEach(root=>observer.observe(root));
  } else roots.forEach(root=>root.dataset.inView='true');
  document.addEventListener('visibilitychange',updateMotion);updateMotion();
})();
