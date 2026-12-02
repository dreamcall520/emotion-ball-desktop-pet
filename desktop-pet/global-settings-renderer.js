(() => {
  const api = window.qiuqiuSettings;
  const $ = id => document.getElementById(id);
  // Render the original character, with its real silhouette, lighting and eyes.
  const source = window.EmotionBall.config.get('02').raw;
  window.EmotionBall.config.register({ ...source, id: '50', name: '设置页球球', group: 'custom', antics: false, anims: [], pool: [0] });
  const brandPet = window.EmotionBall.create($('brand-pet'), {
    emotion: '50', fallbackId: '50', shape: 'blob', color: '#EEEBE4', eyeColor: '#1A1A1A',
    idle: false, autostart: false, lite: false, label: '经典球球'
  });
  window.addEventListener('pagehide', () => brandPet.destroy(), { once: true });
  let feedbackTimer;
  function feedback(message) {
    clearTimeout(feedbackTimer); $('feedback').textContent = message;
    if (message) feedbackTimer = setTimeout(() => { $('feedback').textContent = ''; }, 3200);
  }
  let snapshot = null, selected = 'common', busy = false, last = '', request = 0, apiSectionRequested = false, codexTab = 'codex';
  let latestSleepState, quotaSectionRequested = false, workbuddyNotice = null, workbuddyTasksNotice = null, workbuddyNotificationsNotice = null;
  let zcodeNotice = null;
  let hydrationRecordsRequested = false;
  const hydrationSection = window.createHydrationSettingsSection?.({ api, notify: feedback, onState: state => {
    if (snapshot) { request++; snapshot.hydration = state; last = JSON.stringify(snapshot); }
  }, navigate: view => {
    selected = '/hydration'; hydrationRecordsRequested = view === 'hydration-records';
    $('search').value = ''; $('search-panel').hidden = true; $('search-toggle').setAttribute('aria-expanded', 'false');
    render(); if (!hydrationRecordsRequested) document.querySelector('main').scrollTop = 0;
  } });
  const quotaCardsView = () => 'quota-cards';
  const isApiView = view => ['api', 'openai-api', '/codex-menu/openai-api-menu'].includes(view);
  const descriptions = {
    '外观（所有窗口）': '统一设置各功能窗口的浅色或深色外观。',
    '主题色': '调整功能窗口的强调色；球球本身的颜色请到「定制球球」修改。',
    '球球尺寸': '调整桌面上球球的显示大小。',
    '保持清醒': '关闭后，球球会根据系统空闲时间自动休息。',
    '互动气泡': '控制球球的对白与互动提示。',
    '始终置顶': '让球球保持在其他窗口上方。',
    '启用 WorkBuddy 联动': '只读本机当前 WorkBuddy 登录与积分；聊天仅在你发送消息后消耗积分。',
    '启用 Codex 联动': '读取本机 Codex 任务与额度；开启时会说明读取范围并请求确认。',
    '启用 ZCode 联动': '读取本机 ZCode 套餐、额度与任务；开启时会说明读取范围并请求确认，可在聊天中选择 ZCode。',
    '显示 ZCode 额度': '独立显示 ZCode 额度卡；\n隐藏卡片不关闭 ZCode 联动。',
    '启用 API 余额监控': '从 ZCode 已配置的 API 读取账户余额；目前支持 Kimi。只查询余额，不调用模型，也不保存密钥。',
    '管理 API 账户': '打开 ZCode，在其 API 设置中新增或修改账户；球球会自动发现配置变化。',
    '显示 API 余额卡': '在一张卡内切换多个账户，分别保留余额与趋势。',
    '刷新 API 余额': '更新当前选中账户；其他已支持账户在后台定期更新。',
    '显示 API 本月费用卡': 'API 统计独立于 Codex 订阅额度，需要连接管理员 Key。',
    '自动提醒新版本': '自动检查并提醒，不会自动下载安装。',
    '定制球球': '形象、配色、透明度、启动外观与额度展示样式。',
    '快捷键设置': '查看快捷键、修改组合键和快捷入口行为。',
    '番茄钟': '设置专注与休息时长、钟面和提醒。',
    '喝水': '记录每日饮水量，设置提醒、桌面小组件并查看历史趋势。',
    '启用天气': '查询所选城市的天气预报与空气质量，关闭后停止后台刷新。',
    '显示天气卡': '与现有卡片一起排列，可排序、固定展示或收纳。',
    '天气与城市设置': '选择当前位置或固定城市，查看今天与未来7天预报。',
    '和球球聊聊': '打开聊天面板，选择模型、查看记录或继续聊天。'
  };
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  // Original 24px line icons, kept local to the settings navigation.
  const navigationIcons = {
    '和球球聊聊': ['M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z', 'M7 9h10M7 13h6'],
    '定制球球': ['M12 4a8 8 0 1 0 8 8', 'm15 4 2-2 5 5-2 2-5-5ZM15 4l-6 6-1 4 4-1 6-6'],

    '意见反馈': ['M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z', 'M8 9h8M8 13h5'],
    '天气': ['M5 16a4 4 0 0 1 1-7.9A6 6 0 0 1 18 10a3 3 0 0 1 0 6H5Z', 'M18 3v2M22 7h-2M14 3l1 2'],
    '常用设置': ['m12 3 2.6 5.6 6.1.8-4.5 4.3 1.1 6.1-5.3-3-5.3 3 1.1-6.1-4.5-4.3 6.1-.8Z'],
    '番茄钟': ['M9 3h6M12 3v3M18 7l2-2', 'M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 10v4l-2 2'],
    '日历': ['M7 3v4M17 3v4M4 9h16', 'M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z', 'M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01'],
    '喝水': ['M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12Z', 'M8 14a4 4 0 0 0 1 4'],
    '快捷键': ['M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z', 'M7 9h.01M12 9h.01M17 9h.01M7 12h.01M12 12h.01M17 12h.01M8 16h8'],
    '球球与互动': ['M8 4h8a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-5l-5 3v-4a5 5 0 0 1-3-4V9a5 5 0 0 1 5-5Z', 'M8 10h.01M16 10h.01M9 13q3 3 6 0'],
    '便签与待办': ['M7 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z', 'M8 8h8M8 12h5M8 16l2 2 5-5'],
    '球球尺寸': ['M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5', 'M9 9h6v6H9Z'],
    '贴边与显示': ['M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z', 'M8 4v16M17 9l-3 3 3 3M14 12h4'],
    '界面配色': ['M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.7 1.7 0 0 1 1.2-2.9H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z', 'M7 10h.01M10 7h.01M15 7h.01M18 10h.01'],
    'Codex': ['m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'],
    'ZCode 联动': ['m5 5h14L5 19h14', 'M5 12h14'],
    '常规设置': ['M4 6h7M15 6h5M4 12h2M10 12h10M4 18h10M18 18h2', 'M11 4v4M6 10v4M14 16v4']
  };
  function navigationIcon(label) {
    const integration = { Codex: 'codex', ZCode: 'zcode', 'ZCode 联动': 'zcode', WorkBuddy: 'workbuddy' }[label];
    if (integration) {
      const image = file => {
        const icon = el('img', '', 'nav-icon'); icon.src = `assets/integrations/${file}.png`;
        icon.alt = ''; icon.setAttribute('aria-hidden', 'true'); return icon;
      };
      if (integration !== 'codex') return image(integration);
      const icon = el('span', '', 'nav-icon nav-app-icon'); icon.setAttribute('aria-hidden', 'true');
      let [lightFile, darkFile] = snapshot?.codexIconPreference === 'app-default' ? ['codex-default', 'codex-default']
        : snapshot?.codexIconPreference === 'space-system' ? ['codex-space', 'codex-space-dark'] : ['codex', 'codex-dark'];
      if (typeof snapshot?.codexIconDark === 'boolean') lightFile = darkFile = snapshot.codexIconDark ? darkFile : lightFile;
      const light = image(lightFile), dark = image(darkFile);
      light.classList.add('codex-light-icon'); dark.classList.add('codex-dark-icon');
      icon.append(light, dark); return icon;
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'nav-icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (const data of navigationIcons[label] || navigationIcons['常规设置']) {
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', data); svg.append(path);
    }
    return svg;
  }
  const externalIds = new Set(['/chat-open', '/customize-open', '/pomodoro-open', '/about-open']);
  function groups() {
    const categories = snapshot.entries.filter(entry => entry.children).map(entry => ({
      ...entry, ...(entry.id === '/codex-menu' ? { label: 'Codex' } : {}),
      children: entry.children.filter(child => child.label !== '咩咩互动' && (!publicQuotaFunEntry() || !/\/(?:codex|zcode)-quota-fun$/.test(child.id)))
    }));
    const workbuddy = snapshot.entries.find(entry => entry.id === '/workbuddy-enabled');
    if (workbuddy) categories.push({ id: 'workbuddy-settings', label: 'WorkBuddy', children: snapshot.entries.filter(entry => /^\/workbuddy-(?:enabled|quota-visible|quota-fun)$/.test(entry.id) && (!publicQuotaFunEntry() || entry.id !== '/workbuddy-quota-fun')) });
    const weatherToggle = snapshot.entries.find(entry => entry.id === '/weather-enabled');
    const weather = snapshot.entries.filter(entry => entry === weatherToggle ||
      (entry.id === '/weather-open' && weatherToggle?.checked === true));
    if (weather.length) categories.push({ id: 'weather-settings', label: '天气', children: weather });
    const general = categories.find(entry => entry.label === '常规设置');
    if (general) categories[categories.indexOf(general)] = { ...general, children: [...general.children,
      ...snapshot.entries.filter(entry => ['/update-check', '/feedback-open'].includes(entry.id))] };
    return categories;
  }
  function externalIcon() {
    const icon = navigationIcon('常规设置');
    icon.setAttribute('class', 'external-icon');
    icon.replaceChildren();
    const path = document.createElementNS(icon.namespaceURI, 'path');
    path.setAttribute('d', 'M7 17 17 7M7 7h10v10'); icon.append(path);
    return icon;
  }
  function leaves(entry, trail = []) {
    if (entry.children?.length && entry.children.every(child => child.type === 'radio')) return [{ ...entry, type: 'select', choices: entry.children, trail }];
    if (entry.children) return entry.children.flatMap(child => leaves(child, [...trail, entry.label]));
    return [{ ...entry, trail }];
  }
  function codexStatus(entry) {
    const state = snapshot.codexStatus || {}, card = el('div', '', 'codex-status');
    card.append(el('h4', '连接与状态'));
    const values = el('dl', '', 'status-values');
    const add = (label, value) => { values.append(el('dt', label), el('dd', value)); };
    const connections = { disabled: '已关闭', connecting: '正在连接', connected: '已连接', missing: '未找到 Codex', unauthenticated: '未登录', unsupported: '暂不支持', disconnected: '未连接' };
    const date = value => Number.isFinite(value) && value >= 0 && value <= 8640000000000000
      ? new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value)) : '待更新';
    add('连接', connections[state.connection] || state.connection || '待更新');
    const quotas = Array.isArray(state.quota) ? state.quota : [];
    add('当前额度', quotas.length ? quotas.map(item => `${item.label || '额度'} ${Number.isFinite(item.remaining) && item.remaining >= 0 && item.remaining <= 100 ? `${Number(item.remaining.toFixed(1))}%` : '待更新'}`).join(' · ') : '待更新');
    add('重置时间', quotas.length ? quotas.map(item => `${item.label || '额度'} ${date(item.resetsAt)}`).join(' · ') : '待更新');
    add('上次更新', date(state.updatedAt));
    card.append(values);
    const tasks = state.tasks || {}, counts = ['active', 'waiting'].map(key => Number.isSafeInteger(tasks[key]) && tasks[key] >= 0 ? tasks[key] : '待更新');
    card.append(el('p', `本机最近任务 · 处理中 ${counts[0]} · 待确认 ${counts[1]}`, 'status-tasks'));
    const actions = el('div', '', 'status-actions');
    const all = snapshot.entries.flatMap(item => leaves(item));
    const task = all.find(item => item.id === state.taskActionId);
    const refresh = leaves(entry).find(item => item.id.endsWith('/codex-refresh'));
    for (const [item, label] of [[task, '打开任务'], [refresh, '刷新状态']]) {
      if (!item) continue;
      const button = el('button', label, 'action'); button.dataset.action = item.id;
      button.disabled = busy || !item.enabled; button.onclick = () => act(item); actions.append(button);
    }
    card.append(actions); return card;
  }
  function quotaCardSettings() {
    const section = el('section', '', 'group quota-card-settings');
    section.dataset.settingsSection = 'quota-cards';
    section.append(el('h3', '联动样式管理'), el('p', '调整各张卡的显示顺序。固定展示的卡不参与收纳，仍遵循各来源的联动与显示开关。', 'description group-intro'));
    const names = { codex: 'Codex', api: 'OpenAI API', zcode: 'ZCode', workbuddy: 'WorkBuddy', balance: 'API 余额', weather: '天气' };
    const config = snapshot.quotaCards || { order: Object.keys(names), pinned: [] };
    const displayIds = { codex: '/codex-menu/codex-quota-visible', api: '/codex-menu/openai-api-menu/openai-api-visible', zcode: '/zcode-menu/zcode-quota-visible', workbuddy: '/workbuddy-quota-visible', balance: '/api-balance-menu/api-balance-visible', weather: '/weather-visible' };
    const displayActions = snapshot.entries.flatMap(entry => leaves(entry));
    config.order.forEach((source, index) => {
      if (!names[source]) return;
      const row = el('div', '', 'row'); row.dataset.quotaCard = source; row.draggable = !busy;
      const heading = el('div', '', 'quota-card-name');
      const handle = el('span', '⠿', 'quota-card-drag-handle'); handle.setAttribute('aria-hidden', 'true'); handle.title = '拖拽调整顺序';
      heading.append(handle, el('span', names[source], 'row-title')); row.append(heading);
      let dragFromControl = false;
      row.addEventListener('pointerdown', event => { dragFromControl = Boolean(event.target.closest?.('button,input,label')); });
      row.addEventListener('dragstart', event => {
        if (busy || dragFromControl || event.target.closest?.('button,input,label')) { event.preventDefault(); return; }
        event.dataTransfer.setData('application/x-qiuqiu-quota-card', source); event.dataTransfer.effectAllowed = 'move'; row.classList.add('dragging');
      });
      row.addEventListener('dragend', () => section.querySelectorAll('.dragging,.drag-over').forEach(node => node.classList.remove('dragging', 'drag-over')));
      row.addEventListener('dragover', event => {
        if (busy || !Array.from(event.dataTransfer.types).includes('application/x-qiuqiu-quota-card')) return;
        event.preventDefault(); event.dataTransfer.dropEffect = 'move'; row.classList.add('drag-over');
      });
      row.addEventListener('dragleave', event => { if (!row.contains(event.relatedTarget)) row.classList.remove('drag-over'); });
      row.addEventListener('drop', event => {
        event.preventDefault(); row.classList.remove('drag-over');
        const moved = event.dataTransfer.getData('application/x-qiuqiu-quota-card');
        if (busy || moved === source || !config.order.includes(moved)) return;
        const order = config.order.filter(id => id !== moved); order.splice(index, 0, moved);
        saveQuotaCards({ order, pinned: [...config.pinned] });
      });
      const controls = el('div', '', 'quota-card-controls');
      for (const [label, offset] of [['上移', -1], ['下移', 1]]) {
        const button = el('button', label, 'action'); button.setAttribute('aria-label', `${names[source]}${label}`);
        button.disabled = busy || index + offset < 0 || index + offset >= config.order.length;
        button.onclick = () => { const order = [...config.order]; [order[index], order[index + offset]] = [order[index + offset], order[index]]; saveQuotaCards({ order, pinned: [...config.pinned] }); };
        controls.append(button);
      }
      const visibility = displayActions.find(item => item.id === displayIds[source]);
      const displayLabel = el('label', '', 'quota-card-pin'); const displayCheckbox = el('input'); displayCheckbox.type = 'checkbox';
      displayCheckbox.checked = visibility?.checked === true; displayCheckbox.disabled = busy || !visibility?.enabled;
      const displayText = source === 'weather' ? '显示天气卡' : '显示额度卡';
      displayCheckbox.setAttribute('aria-label', source === 'weather' ? displayText : `${names[source]}${displayText}`);
      if (visibility) displayCheckbox.dataset.action = visibility.id;
      if (!visibility?.enabled) displayLabel.title = visibility ? '请先开启该来源的联动。' : '当前来源设置暂不可用。';
      displayCheckbox.onchange = () => { if (visibility?.enabled) act(visibility); };
      displayLabel.append(displayCheckbox, document.createTextNode(displayText)); controls.append(displayLabel);
      const label = el('label', '', 'quota-card-pin'); const checkbox = el('input'); checkbox.type = 'checkbox';
      checkbox.checked = config.pinned.includes(source); checkbox.disabled = busy; checkbox.setAttribute('aria-label', `${names[source]}固定展示`);
      checkbox.onchange = () => saveQuotaCards({ order: [...config.order], pinned: checkbox.checked ? [...config.pinned, source] : config.pinned.filter(value => value !== source) });
      label.append(checkbox, document.createTextNode('固定展示')); controls.append(label); row.append(controls); section.append(row);
    });
    return section;
  }
  function publicQuotaFunEntry() { return snapshot.entries.find(entry=>entry.id === '/quota-fun-enabled'); }
  function publicQuotaFunSection(entry) {
    const section=el('section','','group');section.dataset.settingsSection='quota-fun';section.append(el('h3','额度趣味互动'));
    const row=el('div','','row'),info=el('div');info.append(el('span','启用趣味互动','row-title'),el('p','入口显示在当前最前方支持互动的卡片上。','description'));
    const button=el('button','','toggle');button.type='button';button.dataset.action=entry.id;button.setAttribute('role','switch');button.setAttribute('aria-label','额度趣味互动');button.setAttribute('aria-checked',String(entry.checked === true));button.disabled=busy || !entry.enabled;
    button.onclick=()=>act(entry);row.append(info,button);section.append(row);return section;
  }
  async function saveQuotaCards(config) {
    if (busy) return;
    busy = true; request++; feedback(''); render();
    try {
      const result = await api.saveQuotaCards(config);
      if (result?.snapshot) { snapshot = result.snapshot; if (latestSleepState !== undefined) snapshot.petSleepState = latestSleepState; }
      if (result?.config) snapshot.quotaCards = result.config;
      last = JSON.stringify(snapshot); feedback(result?.error || (result?.ok ? '额度卡设置已更新' : '保存未完成，已保留原设置。'));
    } catch (_) { feedback('保存未完成，已保留原设置。'); }
    finally { busy = false; render(); }
  }
  function render() {
    if (!snapshot) return;
    hydrationSection?.update(snapshot.hydration);
    hydrationSection?.hide();
    const focusId = document.activeElement?.dataset?.action;
    $('version').textContent = `球球 v${snapshot.version} · 本地设置`;
    const categories = groups();
    const nav = [{ id: 'common', label: '常用设置' }, ...categories.flatMap(category => {
      if (category.id === '/calendar-menu') {
        const settings = category.children.find(item => item.id === '/calendar-menu/calendar-settings' && item.actionable);
        return settings ? [{ ...settings, label: '日历', external: true }] : [];
      }
      return category.id === '/zcode-menu' ? { ...category, label: 'ZCode' } : category;
    }),
      { id: 'shortcuts', label: '快捷键' }, { id: 'quota-cards', label: '联动样式管理' }, { id: 'feedback', label: '意见反馈' },
      ...snapshot.entries.filter(entry => externalIds.has(entry.id)).map(entry => ({ ...entry,
        label: ({ '/chat-open': '和球球聊聊', '/customize-open': '定制球球' })[entry.id] || entry.label, external: true }))];
    if (!nav.some(item => item.id === selected)) selected = 'common';
    const selectView = id => {
      selected = id; if (id === '/codex-menu') codexTab = 'codex'; $('search').value = ''; $('search-panel').hidden = true;
      $('search-toggle').setAttribute('aria-expanded', 'false'); $('feedback').textContent = '';
      render(); document.querySelector('main').scrollTop = 0;
    };
    const navigationGroups = [
      ['', ['常用设置']],
      ['日常陪伴', ['球球与互动', '和球球聊聊', '便签与待办', '番茄钟', '日历', '喝水']],
      ['外观与显示', ['定制球球', '球球尺寸', '贴边与显示', '界面配色']],
      ['应用与联动', ['天气', 'Codex', 'ZCode', 'WorkBuddy', 'API 余额', '联动样式管理']],
      ['快捷与常规', ['快捷键', '常规设置', '意见反馈']]
    ];
    $('navigation').replaceChildren(...navigationGroups.map(([label, labels]) => {
      const section = el('div', '', 'nav-group');
      section.setAttribute('role', 'group'); section.setAttribute('aria-label', label || '快捷导航');
      if (label) section.append(el('div', label, 'nav-group-title'));
      for (const name of labels) {
        const item = nav.find(category => category.label === name);
        if (!item) continue;
        const button = el('button');
        button.dataset.view = item.id;
        const iconLabel = item.label;
        button.append(navigationIcon(iconLabel), el('span', item.label, 'nav-label'));
        if (item.external) { button.append(externalIcon()); button.title = '在独立窗口打开'; button.setAttribute('aria-label', `${item.label}（独立窗口）`); button.disabled = busy || !item.enabled; }
        if (selected === item.id) button.setAttribute('aria-current', 'page');
        button.onclick = () => item.external ? act(item) : selectView(item.id);
        section.append(button);
      }
      return section;
    }));
    $('about-link').disabled = busy;
    $('about-link').onclick = () => act(snapshot.entries.find(entry => entry.id === '/about-open'));
    const appearance = snapshot.entries.find(item => item.id === '/color-mode')?.children.find(item => item.id.endsWith('/color-appearance'));
    $('appearance-switch').replaceChildren(...(appearance?.children || []).map(item => {
      const button = el('button', item.label);
      button.setAttribute('aria-pressed', String(item.checked));
      button.setAttribute('aria-label', `界面外观：${item.label}`);
      button.dataset.action = `header:${item.id}`;
      button.disabled = busy || !item.enabled;
      button.onclick = () => act(item);
      return button;
    }));
    const query = $('search').value.trim().toLocaleLowerCase();
    $('section-title').textContent = query ? '搜索结果' : nav.find(item => item.id === selected).label;
    if (!query && selected === '/hydration' && hydrationSection) {
      $('empty').hidden = true;
      hydrationSection.show(hydrationRecordsRequested ? 'records' : 'settings');
      hydrationRecordsRequested = false;
      return;
    }
    const sections = [];
    let count = 0;
    const allEntries = snapshot.entries.flatMap(entry => entry.children ? entry.children : []);
    const commonGroups = [
      { id: 'common', label: '日常陪伴', children: allEntries.filter(entry => ['保持清醒', '互动气泡', '始终置顶'].includes(entry.label)) },
      { id: 'common', label: '外观与感受', children: allEntries.filter(entry => ['外观（所有窗口）', '主题色', '色弱友好（增强对比度）'].includes(entry.label)).concat(snapshot.entries.filter(entry => entry.label === '球球尺寸')) },
      { id: 'common', label: '应用偏好', children: allEntries.filter(entry => entry.label === '自动提醒新版本') }
    ];
    const shortcutApi = { ...api, saveShortcuts: async config => {
      const result = await api.saveShortcuts(config);
      request++;
      if (result?.config) { snapshot.shortcuts = result.config; last = JSON.stringify(snapshot); }
      return result;
    } };
    if (!query && selected === 'feedback') {
      $('empty').hidden = true;
      window.renderSettingsFeedback($('content'), snapshot.feedback, api); return;
    }
    if (!query && selected === 'shortcuts') {
      $('empty').hidden = true;
      window.renderSettingsShortcuts($('content'), snapshot.shortcuts, shortcutApi); return;
    }
    const interaction = categories.find(category => category.label === '球球与互动');
    const searchable = [...categories.map(category => category === interaction ? { ...category, children: [...category.children, {id:'/shortcut-panel-settings',label:'启用快捷面板与面板形态',enabled:true,actionable:true}] } : category), { id: 'shortcuts', label: '快捷键', children: snapshot.entries.filter(entry => entry.id === '/shortcut-settings') }, { id: 'windows', label: '独立功能', children: snapshot.entries.filter(entry => externalIds.has(entry.id)) }];
    const displayed = (query ? searchable : selected === 'common' ? commonGroups : categories).flatMap(category => {
      if (!['/codex-menu', '/zcode-menu', 'workbuddy-settings'].includes(category.id)) return [category];
      const apiGroup = category.id === '/codex-menu' && category.children.find(child => child.id.endsWith('/openai-api-menu'));
      const apiSections = apiGroup && (query || codexTab === 'api') ? [{ ...category, heading: 'OpenAI API', section: 'openai-api',
        introduction: 'API 费用独立于 Codex 订阅额度，按使用量单独计费；连接配置需要管理员 Key。', children: apiGroup.children }] : [];
      if (category.id === '/codex-menu' && !query && codexTab === 'api') return apiSections;
      const enable = category.children.find(child => /\/(?:codex|zcode|workbuddy)-enabled$/.test(child.id));
      if (!enable) return apiSections;
      const storeCodex = category.id === '/codex-menu' && snapshot.firstReleaseConnection;
      const storeWorkbuddy = category.id === 'workbuddy-settings' && snapshot.firstReleaseWorkbuddyConnection;
      const storeZcode = category.id === '/zcode-menu' && snapshot.firstReleaseZcodeConnection;
      if (storeCodex && !storeCodex.connected || storeWorkbuddy && !storeWorkbuddy.connected || storeZcode && !storeZcode.connected) return [];
      const sections = storeCodex || storeWorkbuddy || storeZcode ? [] : [{ ...category, heading: '启用联动', children: [enable] }];
      if (!storeCodex && !storeWorkbuddy && !storeZcode && enable.checked !== true) return sections.concat(apiSections);
      const children = category.children.filter(child => child !== enable && child !== apiGroup &&
        (!storeCodex || !/\/codex-(?:status|tasks-open|trend-open)$/.test(child.id)) &&
        (!storeZcode || !/\/zcode-(?:tasks|quota-detail|trend|refresh)$/.test(child.id)));
      if (category.id === 'workbuddy-settings') return sections.concat([
        { ...category, heading: '积分卡显示', children: children.filter(child => child.id === '/workbuddy-quota-visible') },
        ...(!storeWorkbuddy ? [{ ...category, heading: '积分趣味互动', children: children.filter(child => child.id === '/workbuddy-quota-fun') }] : [])
      ]);
      const informationHeading = storeZcode ? '额度信息' : '额度与任务信息';
      const module = child => /\/codex-task-names$/.test(child.id) ? '任务提醒'
        : /\/(?:codex|zcode)-quota-fun$/.test(child.id) ? '额度趣味互动'
        : /\/(?:codex-status|codex-tasks-open|codex-trend-open|zcode-quota-detail|zcode-trend|zcode-tasks|zcode-refresh)$/.test(child.id) ? informationHeading : '额度显示';
      return sections.concat(['任务提醒', '额度显示', '额度趣味互动', informationHeading].map(heading => ({
        ...category, heading, children: children.filter(child => module(child) === heading)
      })), apiSections);
    });
    if (snapshot.firstReleaseConnection && (query ? '启用联动 本机连接 codex 授权 解除连接'.includes(query) : selected === '/codex-menu')) {
      sections.push(storeCodexSection());
      count++;
    }
    if (snapshot.firstReleaseWorkbuddyConnection && (query ? '启用联动 本机连接 workbuddy 授权 额度 积分余额 积分 消耗统计 解除连接 任务同步 任务授权 动画提醒 聊天'.includes(query) : selected === 'workbuddy-settings')) {
      sections.push(storeWorkbuddySection());
      if (snapshot.firstReleaseWorkbuddyConnection.connected === true && snapshot.firstReleaseWorkbuddyConnection.tasks) sections.push(storeWorkbuddyTasksSection(snapshot.firstReleaseWorkbuddyConnection.tasks));
      if (snapshot.firstReleaseWorkbuddyConnection.connected === true && snapshot.firstReleaseWorkbuddyConnection.notifications) sections.push(storeWorkbuddyNotificationsSection(snapshot.firstReleaseWorkbuddyConnection.notifications));
      count++;
    }
    if (snapshot.firstReleaseZcodeConnection && (query ? '启用联动 本机连接 zcode 授权 额度 余额 趋势 任务 动画 提醒 聊天 解除连接'.includes(query) : selected === '/zcode-menu')) {
      sections.push(storeZcodeSection());
      if (snapshot.firstReleaseZcodeConnection.connected) {
        sections.push(storeZcodeCapabilitySection('tasks'),storeZcodeCapabilitySection('notifications'));
      }
      count++;
    }
    for (const category of displayed) {
      if (category.id === '/hydration' && hydrationSection) continue;
      if (!query && selected !== category.id) continue;
      const statusEntry = category.children.find(item => item.id.endsWith('/codex-status'));
      const items = category.children.filter(item => item !== statusEntry && !item.id.endsWith('/codex-tasks-open')).flatMap(item => leaves(item)).filter(item =>
        !query || [category.label, category.heading, ...item.trail, item.label, ...(item.choices || []).map(choice => choice.label), descriptions[item.label] || ''].join(' ').toLocaleLowerCase().includes(query));
      if (!items.length && !statusEntry) continue;
      count += items.length + (statusEntry ? 1 : 0);
      const section = el('section', '', 'group');
      if (category.section) section.dataset.settingsSection = category.section;
      section.append(el('h3', category.heading || (category.label === '便签与待办' ? '打开与创建' : category.label)));
      if (category.introduction) section.append(el('p', category.introduction, 'description group-intro'));
      if (category.label === '便签与待办') section.classList.add('notes-settings');
      for (const item of items) {
        const row = el('div', '', `row${item.enabled ? '' : ' unavailable'}`);
        const text = el('div'); text.append(el('div', item.label, 'row-title'));
        if (item.label === '立即睡眠') {
          const state = el('span', '', 'pet-sleep-status'); state.dataset.petSleepState = '';
          state.setAttribute('role', 'status'); state.setAttribute('aria-live', 'polite');
          state.setAttribute('aria-atomic', 'true'); updateSleepStatus(state); text.querySelector('.row-title').append(state);
        }
        const provider = item.id.startsWith('/zcode-menu/') ? 'zcode' : item.id.includes('/codex-') ? 'codex' : null;
        const providerOff = provider && snapshot.entries.find(entry => entry.id === `/${provider}-menu`)?.children.find(entry => entry.id.endsWith(`/${provider}-enabled`))?.checked === false;
        const detail = [item.trail.join(' / '), descriptions[item.label], !item.enabled && (providerOff && provider === 'codex' && snapshot.firstReleaseConnection ? '请先连接本机 Codex。' : providerOff ? `请先开启「启用 ${provider === 'zcode' ? 'ZCode' : 'Codex'} 联动」。` : '当前不可用，请先开启对应功能或满足使用条件。')].filter(Boolean).join(' · ');
        if (detail) text.append(el('p', detail, item.id.endsWith('/zcode-quota-visible') ? 'description zcode-quota-description' : 'description'));
        row.append(text);
        if (item.type === 'select') {
          const select = el('select');
          select.setAttribute('aria-label', item.label); select.dataset.action = item.id;
          select.disabled = !item.enabled || busy;
          for (const choice of item.choices) {
            const option = el('option', choice.label); option.value = choice.id;
            option.selected = choice.checked; option.disabled = !choice.enabled; select.append(option);
          }
          select.onchange = () => act(item.choices.find(choice => choice.id === select.value));
          row.append(select);
        } else if (item.actionable) {
          const choice = ['checkbox', 'radio'].includes(item.type);
          const button = el('button', choice ? '' : '打开', choice ? item.type === 'checkbox' ? 'toggle' : 'radio' : 'action');
          if (!choice && (externalIds.has(item.id) || /notes-open|openai-api-usage/.test(item.id))) { button.textContent = '打开'; button.append(externalIcon()); }
          if (!choice && /恢复|靠左|靠右|离开|隐藏|显示|睡眠|唤醒|表情|检查|刷新/.test(item.label)) button.textContent = /恢复/.test(item.label) ? '恢复位置' : /刷新/.test(item.label) ? '刷新状态' : /检查/.test(item.label) ? '检查更新' : item.label;
          if (item.id.endsWith('/zcode-refresh')) button.textContent = '刷新状态';
          button.setAttribute('aria-label', item.label);
          button.title = choice ? `${item.label}：${item.checked ? '已开启 / 已选择' : '未开启 / 未选择'}` : item.label;
          if (choice) { button.setAttribute('role', item.type === 'checkbox' ? 'switch' : 'radio'); button.setAttribute('aria-checked', String(item.checked)); }
          button.dataset.action = item.id;
          button.disabled = !item.enabled || busy;
          button.onclick = () => item.id === '/shortcut-settings' ? selectView('shortcuts') : item.id === '/shortcut-panel-settings' ? selectView(interaction.id) : act(item);
          row.append(button);
          if (category.label === '球球尺寸' && item.type === 'radio') {
            row.dataset.sizeOption = item.id;
            row.style.cursor = 'pointer';
            row.addEventListener('click', event => {
              if (!event.target.closest('button,input,select,textarea,a') && !button.disabled) button.click();
            });
          }
        }
        if (category.label === '便签与待办') {
          if (item.type === 'select') { row.classList.add('notes-preference'); text.querySelector('.row-title').textContent = '主面板默认显示'; }
          else {
            const labels = { '打开主面板': ['便签与待办', '查看、整理全部便签和待办。'], '新建便签': ['新建便签', '随手记录，支持固定在桌面。'], '添加待办': ['添加待办', '记录任务并设置提醒。'] };
            const copy = labels[item.label];
            if (copy) { text.querySelector('.row-title').textContent = copy[0]; text.append(el('p', copy[1], 'description')); }
            row.querySelector('button').textContent = item.label === '打开主面板' ? '打开面板 ↗' : '新建 ↗';
          }
        }
        section.append(row);
      }
      if (statusEntry && (!query || 'codex 状态 额度 任务 刷新'.includes(query))) section.append(codexStatus(statusEntry));
      sections.push(section);
    }
    const panel = snapshot.shortcuts && interaction && !query && selected === interaction.id ? el('div') : null;
    if (panel) { sections.push(panel); count++; }
    const notes = categories.find(category => category.label === '便签与待办');
    const behaviors = snapshot.shortcuts && notes && (!query ? selected === notes.id : '便签 待办 启动方式'.includes(query)) ? el('div') : null;
    if (behaviors) { sections.push(behaviors); count++; }
    if (!snapshot.firstRelease && !query && selected === '/codex-menu') {
      const tabs = el('div', '', 'integration-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Codex 与 OpenAI API 设置');
      for (const [id, label] of [['codex', 'Codex'], ['api', 'OpenAI API']]) {
        const button = el('button', label); button.type = 'button'; button.id = `codex-tab-${id}`;
        button.dataset.codexTab = id; button.setAttribute('role', 'tab'); button.setAttribute('aria-selected', String(codexTab === id));
        button.tabIndex = codexTab === id ? 0 : -1; button.disabled = busy;
        button.onclick = () => { codexTab = id; render(); document.querySelector('main').scrollTop = 0; document.getElementById(`codex-tab-${id}`)?.focus(); };
        button.onkeydown = event => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return; event.preventDefault(); codexTab = event.key === 'Home' ? 'codex' : event.key === 'End' ? 'api' : codexTab === 'codex' ? 'api' : 'codex'; render(); document.getElementById(`codex-tab-${codexTab}`)?.focus(); };
        tabs.append(button);
      }
      sections.unshift(tabs);
    }
    if (!query && selected === 'quota-cards') { sections.unshift(quotaCardSettings()); count++; }
    const quotaFun=publicQuotaFunEntry();
    if (quotaFun && (!query && selected === 'quota-cards' || query && '额度趣味互动 互动游戏 游戏'.includes(query))) { sections.push(publicQuotaFunSection(quotaFun)); count++; }
    if (hydrationSection && (!query && selected === 'common' || query && '喝水 饮水 喝水记录 提醒间隔 每日目标 一杯容量 桌面小组件 历史 趋势'.includes(query))) {
      const hydrationCommon = hydrationSection.commonSection(snapshot.hydration);
      if (hydrationCommon) { sections.splice(!query && sections.length ? 1 : sections.length, 0, hydrationCommon); count++; }
    }
    $('content').replaceChildren(...sections);
    if (panel) window.renderSettingsShortcuts(panel, snapshot.shortcuts, shortcutApi, 'panel');
    if (behaviors) window.renderSettingsShortcuts(behaviors, snapshot.shortcuts, shortcutApi, true);
    $('empty').hidden = count !== 0;
    if (quotaSectionRequested) { document.querySelector('main').scrollTop = 0; quotaSectionRequested = false; }
    if (apiSectionRequested) { document.querySelector('[data-settings-section="openai-api"]')?.scrollIntoView({ block: 'start' }); apiSectionRequested = false; }
    if (focusId) Array.from(document.querySelectorAll('[data-action]')).find(node => node.dataset.action === focusId)?.focus();
  }
  let codexNotice = null;
  const codexLinkTerms = [
    ['查看额度', '球球通过你选的目录，使用已登录账号查看额度。', 'Codex 可能更新该目录里的日志、会话或缓存。'],
    ['发送消息', '发送时，消息和对话上下文（问天气时可能含城市和天气摘要）会发给 OpenAI，并使用当前账号额度。']
  ];
  function storeCodexSection() {
    const state = snapshot.firstReleaseConnection;
    const section = el('section', '', state.connected === true ? 'group store-connected-group' : 'group');
    section.append(el('h3', '启用联动'));
    const row = el('div', '', state.connected === true ? 'row store-connected-row' : 'row');
    const info = el('div');
    const identity = el('div', '', 'store-codex-identity');
    const icon = el('img');
    icon.alt = ''; icon.src = 'assets/integrations/codex-default.png';
    identity.append(icon, el('span', '本机 Codex', 'row-title'));
    info.append(identity);
    if (!state.connected && (busy || state.working)) {
      const progress = el('span', '正在处理连接…', 'store-codex-progress');
      progress.setAttribute('role', 'status');
      identity.append(progress);
    } else {
      const status = el('span', state.connected ? (!state.chatReady ? '已连接 · 聊天待恢复' : '已连接') : '未连接', 'store-codex-state');
      if (state.connected) status.dataset.connected = '';
      status.setAttribute('role', 'status');
      identity.append(status);
    }
    if (!state.connected) {
      info.append(el('p', '连接后可查看 Codex 额度，也可以和球球聊天。', 'description store-codex-summary'));
    }
    row.append(info);
    const actions = el('div', '', 'store-codex-identity');
    const button = el('button', state.connected ? '解除连接' : codexNotice?.status === 'retry-connect' ? '重试连接' : '连接', state.connected ? 'action' : 'action store-codex-primary');
    button.type = 'button';
    button.dataset.action = 'store-codex-connection';
    button.disabled = busy || state.working;
    button.onclick = () => void (state.connected ? disconnectStoreCodex()
      : connectStoreCodex(codexNotice?.status === 'retry-connect' ? 'confirm' : 'app'));
    actions.append(button);
    row.append(actions);
    section.append(row);
    const visibleNotice = codexNotice || (['error','needs-authorization'].includes(state.status) && state.message ? { status:state.status, message:state.message }
      : !state.connected ? { message:'尚未连接本机 Codex。' } : null);
    if (visibleNotice) {
      const notice = el('div', '', 'store-codex-error');
      const message = el('p', visibleNotice.message, 'description');
      message.setAttribute('role', 'status');
      notice.append(message);
      if (visibleNotice.status === 'invalid-directory' && !busy) {
        const retry = el('button', '重新选择', 'action');
        retry.type = 'button';
        retry.onclick = () => void connectStoreCodex('account');
        notice.append(retry);
      }
      section.append(notice);
    }
    if (!state.connected) {
      const disclosure = el('div', '', 'store-codex-disclosure');
      disclosure.append(el('h4', '授权说明'));
      const scope = el('dl');
      for (const [label, description] of [
        ['访问范围', '访问本机 Codex 应用和你授权的账号目录。'],
        ['本地数据', 'Codex 可能更新该目录里的日志、会话或缓存。'],
        ['发送消息', '仅在你主动发送时，将消息和当前对话上下文交给 OpenAI。']
      ]) scope.append(el('dt', label), el('dd', description));
      disclosure.append(scope);
      section.append(disclosure);
    }
    return section;
  }

  function storeZcodeSection() {
    const state = snapshot.firstReleaseZcodeConnection, connected = state.connected === true;
    const section = el('section','',connected ? 'group store-connected-group' : 'group');
    section.append(el('h3','启用联动'));
    const row = el('div','',connected ? 'row store-connected-row' : 'row'), info = el('div'), identity = el('div','','store-codex-identity');
    const icon=el('img');icon.alt='';icon.src='assets/integrations/zcode.png';
    const statusText = connected && state.chat?.authorized !== true ? '额度已连接，聊天待授权'
      : state.status === 'error' ? '查询异常' : state.status === 'needs-authorization' && state.enabled ? '需重新授权'
      : state.status === 'connecting' ? '正在查询额度…' : connected ? '已连接' : '未连接';
    const status=el('span',busy?'正在处理连接…':statusText,busy?'store-codex-progress':'store-codex-state');status.setAttribute('role','status');if(connected && state.chat?.authorized === true && state.status !== 'error')status.dataset.connected='';
    identity.append(icon,el('span','本机 ZCode','row-title'),status);info.append(identity);
    if(!connected)info.append(el('p','连接后可查看额度和趋势，并使用当前账号聊天。','description store-codex-summary'));
    const button=el('button',connected?'解除连接':'连接',connected?'action':'action store-codex-primary');button.type='button';button.disabled=busy;button.dataset.action='store-zcode-connection';
    button.onclick=()=>void manageStoreZcode(connected?'disconnect':'app');row.append(info,button);section.append(row);
    const note=zcodeNotice?.message||(['error','needs-authorization'].includes(state.status)&&state.message?state.message:!connected?'尚未连接本机 ZCode。':null);
    if(note){const box=el('div','','store-codex-error'),message=el('p',note,'description');message.setAttribute('role','status');box.append(message);
      if(zcodeNotice?.status==='invalid-directory'&&!busy){const retry=el('button','重新选择','action');retry.type='button';retry.onclick=()=>void manageStoreZcode('account');box.append(retry);}
      section.append(box);}
    if (state.chat?.message && ['error','waiting-account','needs-authorization','needs-connection','account-changed'].includes(state.chat.status)) {
      const chatNotice=el('p',state.chat.message,'description');chatNotice.setAttribute('role','status');section.append(chatNotice);
    }
    if (connected && state.chat?.authorized !== true) {
      const chatRow=el('div','','row'),chatInfo=el('div');chatInfo.append(el('p','授权后可使用当前官方账号聊天。','description'));
      const chatButton=el('button','连接聊天','action');chatButton.type='button';chatButton.disabled=busy;chatButton.dataset.action='store-zcode-chat';
      chatButton.onclick=()=>void manageStoreZcode('app');chatRow.append(chatInfo,chatButton);section.append(chatRow);
    }
    if(!connected){
      const disclosure=el('div','','store-codex-disclosure'),scope=el('dl');disclosure.append(el('h4','授权说明'));
      for(const [name,description]of [['访问范围','访问你选择的 ZCode 应用和账号目录。'],['功能用途','查询官方套餐额度，使用当前官方账号聊天。'],['任务提醒','任务读取和动画提醒分别授权，可单独撤销。'],['解除连接','停止联动并撤销球球保存的本地授权。']])scope.append(el('dt',name),el('dd',description));
      disclosure.append(scope);section.append(disclosure);
    }
    return section;
  }
  function storeZcodeCapabilitySection(kind) {
    const connected=snapshot.firstReleaseZcodeConnection.connected===true,state=snapshot.firstReleaseZcodeConnection[kind]||{},tasks=kind==='tasks',authorized=tasks?connected&&state.authorized===true:state.enabled===true;
    const section=el('section','','group');section.dataset[tasks?'zcodeTasks':'zcodeNotifications']='';section.append(el('h3',tasks?'本机任务':'动画提醒'));
    const row=el('div','','row'),info=el('div'),identity=el('div','','store-codex-identity');
    const healthy=connected&&state.enabled===true&&state.connected===true&&state.status==='ready';
    const reminderStatus={'needs-authorization':'需授权','account-changed':'需重新授权','waiting-account':'待确认账号',enabling:'正在开启…',working:'正在处理…',error:'设置异常','cleanup-pending':'清理未完成'}[state.status];
    const status=el('span',tasks?(authorized?'已授权':'未授权'):reminderStatus||(healthy?'已开启':state.enabled?'待连接':'未开启'),'store-codex-state');
    status.setAttribute('role','status');if(tasks?authorized:healthy)status.dataset.connected='';identity.append(status);info.append(identity);
    info.append(el('p',tasks?'查看本机 ZCode 任务，记录可能来自其他账号。':'任务处理时显示思考动画，有新结果时提醒你。','description'));
    info.append(el('p',tasks?'只看名称、状态和更新时间，不读取聊天内容。':'确认本轮结束后再提醒，不把暂时停顿当成完成。','description'));
    const ordinaryMessages=['动画提醒尚未启用。','已启用；新任务可触发处理中和本轮回复结束提醒。','已启用；本机新任务可触发处理中，确认本轮结束后提醒。'];
    if(state.message&&(tasks?state.status==='error':!ordinaryMessages.includes(state.message))){const note=el('p',state.message,'description');note.setAttribute('role','status');info.append(note);}
    const button=el('button',state.status==='cleanup-pending'&&!tasks?'重试清理':authorized?(tasks?'撤销授权':'关闭提醒'):(tasks?'授权任务':'开启提醒'),'action');button.type='button';button.disabled=busy;button.dataset.action='store-zcode-'+kind;
    button.onclick=()=>void manageStoreZcode(tasks?(authorized?'tasks-revoke':'tasks-authorize'):(authorized||state.status==='cleanup-pending'?'notifications-disable':'notifications-enable'));
    const actions=el('div','','store-codex-identity');
    const taskEntry=tasks&&authorized?snapshot.entries.find(entry=>entry.id==='/zcode-menu')?.children.find(entry=>entry.id.endsWith('/zcode-tasks')):null;
    if(taskEntry){const view=el('button','查看任务','action');view.type='button';view.dataset.action=taskEntry.id;view.disabled=busy||!taskEntry.enabled;view.onclick=()=>void act(taskEntry);actions.append(view);}
    actions.append(button);row.append(info,actions);section.append(row);return section;
  }
  function storeZcodeNotice(result) {
    if(result?.status==='cancelled')return null;
    const messages={'invalid-app':'请选择已安装的 ZCode.app。','invalid-directory':'请选择 ZCode 账号目录，保留系统预选的位置。',
      'needs-app':'应用授权已失效，请重新连接。','busy':'球球正在处理连接，请稍后重试。',
      'unavailable':'当前运行环境不支持本机授权，请更新球球后重试。'};
    return {status:result?.status,message:messages[result?.status]||result?.message||'ZCode 连接未完成，请稍后重试。'};
  }
  async function manageStoreZcode(action) {
    if(busy)return;busy=true;request++;
    try{
      let result;
      if(action==='app'||action==='account'){
        if(action==='app'){
          if(await confirmStoreCodex('连接本机应用',['使用本机 ZCode 查询额度，并在球球中聊天。'],'允许使用此应用',{target:'ZCode',path:'本机应用'})!=='confirm')return;
          result=await api.zcodeConnection('app');
          if(result?.status!=='app-authorized'){zcodeNotice=storeZcodeNotice(result);return;}
        }
        const terms=[['本机连接','查询套餐额度，体验和付费来源分别展示。','沿用本机登录，不展示凭据，可随时断开。'],['聊天发送','你发的消息和当前对话上下文交给 ZCode 官方。','问天气时可附城市和天气摘要，会消耗套餐额度。'],['任务与提醒','默认开启本机任务和动画提醒，可分别关闭。','只读任务名称、状态和时间，不读取聊天正文。','安装提醒时另选目录，并备份原设置。']];
        if(await confirmStoreCodex('授权 ZCode 联动',[],'同意并选择目录',{terms})!=='confirm'){await api.zcodeConnection('cancel');zcodeNotice=null;return;}
        result=await api.zcodeConnection('account');
        if(result?.status!=='stored'){if(result?.status==='cancelled')await api.zcodeConnection('cancel');zcodeNotice=storeZcodeNotice(result);return;}
        action='connect';
      }else{
        const copy={disconnect:['解除 ZCode 连接？',['停止额度、聊天、任务和动画提醒，撤销本地授权。'],'解除连接'],
          'tasks-authorize':['授权 ZCode 本机任务',['复用已授权目录，只读任务名称、状态和更新时间。','这些是本机记录，不能按当前登录账号隔离。'],'同意读取任务'],
          'tasks-revoke':['撤销任务授权？',['停止读取任务，额度查询和独立动画提醒保持。'],'撤销授权'],
          'notifications-enable':['开启 ZCode 动画提醒',['在所选目录安装球球的事件脚本，备份原设置。','事件输入只在本机过滤，仅传任务标识和阶段。','不读取聊天正文；新建 ZCode 任务后生效。'],'同意并选择目录'],
          'notifications-disable':['关闭动画提醒？',['停止接收事件，移除球球添加的 Hook，保留其他设置。'],'关闭提醒']}[action];
        if(copy&&await confirmStoreCodex(...copy)!=='confirm')return;
      }
      result=await api.zcodeConnection(action);if(result?.snapshot)snapshot=result.snapshot;
      zcodeNotice=['error','partial','invalid-app','invalid-directory','needs-authorization','needs-connection','busy','unavailable'].includes(result?.status)?storeZcodeNotice(result):null;
    }catch(_){zcodeNotice=storeZcodeNotice();}
    finally{busy=false;render();void refresh();}
  }

  const workbuddyLinkTerms = [
    ['本机连接', '用所选应用和账号查询积分、消耗，并在球球中聊天。', '沿用本机登录，不复制或展示凭据，可随时断开。'],
    ['聊天发送', '你发的消息和当前对话上下文交给 WorkBuddy 官方。', '问天气时可附城市和天气摘要，聊天会消耗积分。'],
    ['任务与提醒', '默认开启，任务和提醒目录按需分别授权。', '任务只看标题、状态和未读标记，不读取正文。', '安装提醒前选择目录并备份原设置。', '事件可能含正文，本机过滤后仅传标识和阶段。']
  ];
  function storeWorkbuddySection() {
    const state = snapshot.firstReleaseWorkbuddyConnection;
    const connected = state.connected === true && state.chat?.authorized === true;
    const needsChatAuthorization = state.connected === true && !connected;
    const working = busy || state.status === 'working';
    const section = el('section', '', connected ? 'group store-connected-group' : 'group');
    section.append(el('h3', '启用联动'));
    const row = el('div', '', connected ? 'row store-connected-row' : 'row'), info = el('div'), identity = el('div', '', 'store-codex-identity');
    const icon = el('img'); icon.alt = ''; icon.src = 'assets/integrations/workbuddy.png';
    identity.append(icon, el('span', '本机 WorkBuddy', 'row-title'));
    const statusText = needsChatAuthorization ? '积分已连接，聊天待授权' : state.status === 'error' ? '查询异常' : state.status === 'needs-authorization' && state.enabled ? '需重新授权' : state.status === 'connecting' ? '正在查询积分余额…' : connected ? '已连接' : '未连接';
    const status = el('span', working ? '正在处理连接…' : statusText, working ? 'store-codex-progress' : 'store-codex-state');
    status.setAttribute('role', 'status'); if (connected) status.dataset.connected = '';
    identity.append(status); info.append(identity);
    if (!state.connected) info.append(el('p', '连接后可查看积分、消耗统计，并使用当前账号聊天。', 'description store-codex-summary'));
    if (needsChatAuthorization) info.append(el('p', '继续连接后可在球球中使用当前账号聊天。', 'description store-codex-summary'));
    row.append(info);
    const actions = el('div', '', 'store-codex-identity');
    const retry = workbuddyNotice?.status === 'retry-connect';
    const button = el('button', connected ? '解除连接' : needsChatAuthorization ? '继续连接' : retry ? '重试连接' : '连接', connected ? 'action' : 'action store-codex-primary');
    button.type = 'button'; button.dataset.action = 'store-workbuddy-connection'; button.disabled = working;
    button.onclick = () => void (connected ? disconnectStoreWorkbuddy() : connectStoreWorkbuddy(needsChatAuthorization || retry ? 'confirm' : 'app'));
    if (needsChatAuthorization) {
      const disconnect = el('button', '解除连接', 'action'); disconnect.type = 'button'; disconnect.dataset.action = 'store-workbuddy-disconnect'; disconnect.disabled = working;
      disconnect.onclick = () => void disconnectStoreWorkbuddy(); actions.append(disconnect);
    }
    actions.append(button); row.append(actions); section.append(row);
    const notice = workbuddyNotice || (state.message && (!state.connected || state.status === 'error') ? {status:state.status,message:state.message}
      : !state.connected ? {message:'尚未连接本机 WorkBuddy。'} : null);
    if (notice) {
      const box = el('div', '', 'store-codex-error'), message = el('p', notice.message, 'description'); message.setAttribute('role', 'status'); box.append(message);
      if (notice.status === 'invalid-directory' && !working) { const retryButton = el('button', '重新选择', 'action'); retryButton.type = 'button'; retryButton.onclick = () => void connectStoreWorkbuddy('account'); box.append(retryButton); }
      if (['error','needs-authorization'].includes(notice.status) && state.enabled && !working) {
        const repair = el('button', notice.status === 'needs-authorization' ? '更新授权' : '重试连接', 'action');
        repair.type = 'button'; repair.dataset.action = 'store-workbuddy-retry';
        repair.onclick = () => void connectStoreWorkbuddy(notice.status === 'needs-authorization' ? 'app' : 'confirm'); box.append(repair);
      }
      section.append(box);
    }
    if (!state.connected) {
      const disclosure = el('div', '', 'store-codex-disclosure'); disclosure.append(el('h4', '授权说明'));
      const scope = el('dl');
      for (const [label,description] of [['访问范围','访问你选择的 WorkBuddy 应用和账号目录。'],['功能用途','查询积分余额、消耗统计，并在球球中聊天。'],['发送说明','聊天内容发送给 WorkBuddy 官方，消耗当前账号积分。'],['解除连接','停止联动并撤销球球保存的本地授权。']]) scope.append(el('dt',label),el('dd',description));
      disclosure.append(scope); section.append(disclosure);
    }
    return section;
  }
  function storeWorkbuddyTasksSection(tasks) {
    const section = el('section', '', 'group'); section.dataset.workbuddyTasks = '';
    section.append(el('h3', '任务同步'));
    const row = el('div', '', 'row');
    const info = el('div'), identity = el('div', '', 'store-codex-identity');
    const status = el('span', tasks.authorized ? '已授权' : '未授权', 'store-codex-state');
    status.setAttribute('role','status'); if (tasks.authorized) status.dataset.connected = '';
    identity.append(status); info.append(identity);
    info.append(el('p','查看 WorkBuddy 任务和未读结果。','description'));
    info.append(el('p','只看任务名称、状态和是否已读，不读取聊天内容。','description'));
    const message = workbuddyTasksNotice || (tasks.status === 'error' ? tasks.message : '');
    if (message) { const note=el('p',message,'description'); note.setAttribute('role','status'); info.append(note); }
    const button=el('button',tasks.authorized ? '撤销授权' : '授权任务','action'); button.type='button'; button.dataset.action='store-workbuddy-tasks'; button.disabled=busy || tasks.status==='working';
    button.onclick=()=>void manageStoreWorkbuddyTasks(tasks.authorized === true);
    row.append(info,button); section.append(row); return section;
  }
  async function manageStoreWorkbuddyTasks(revoke = false) {
    if (busy) return;
    busy=true; request++;
    try {
      const answer = await confirmStoreCodex(revoke ? '撤销 WorkBuddy 任务授权？' : '授权 WorkBuddy 任务',
        revoke ? ['停止读取任务；积分和消耗查询保持。'] : ['只读任务标题、状态和未读标记，不读取正文。'],
        revoke ? '撤销授权' : '同意并选择目录');
      if (answer !== 'confirm') return;
      const result=await api.workbuddyConnection(revoke ? 'tasks-revoke' : 'tasks-authorize');
      if (result?.snapshot) snapshot=result.snapshot;
      if (result?.status==='cancelled') return;
      const tasks=snapshot.firstReleaseWorkbuddyConnection?.tasks;
      workbuddyTasksNotice = tasks?.authorized === !revoke || ['stored','ready','authorized','revoked','disconnected'].includes(result?.status) ? null : result?.message || '任务授权未完成，请重试。';
      if(!workbuddyTasksNotice&&workbuddyNotice?.status==='partial')workbuddyNotice=null;
    } catch (_) { workbuddyTasksNotice='任务授权未完成，请重试。'; }
    finally { busy=false; render(); void refresh(); }
  }
  function storeWorkbuddyNotificationsSection(notifications) {
    const section=el('section','','group');section.dataset.workbuddyNotifications='';section.append(el('h3','动画提醒'));
    const row=el('div','','row'),info=el('div'),status=el('span',notifications.enabled ? notifications.connected ? '已启用' : '待连接' : '未启用','store-codex-state');
    status.setAttribute('role','status');if(notifications.enabled && notifications.connected)status.dataset.connected='';info.append(status,el('p','任务处理时显示思考动画，有新结果时提醒你。','description'));
    const healthy=notifications.enabled === true && notifications.connected === true && notifications.status === 'ready';
    const message=workbuddyNotificationsNotice || (healthy && notifications.message === '已启用；新任务可触发处理中和本轮回复结束提醒。' ? '' : notifications.message);
    if(message){const note=el('p',message,'description');note.setAttribute('role','status');info.append(note);}
    const button=el('button',notifications.enabled ? '停用提醒' : '启用提醒','action');button.type='button';button.dataset.action='store-workbuddy-notifications';button.disabled=busy || notifications.status==='working';button.onclick=()=>void manageStoreWorkbuddyNotifications(notifications.enabled === true);
    row.append(info,button);section.append(row);return section;
  }
  async function manageStoreWorkbuddyNotifications(disable=false) {
    if(busy)return;busy=true;request++;
    try {
      const terms=disable ? undefined : [
        ['本机安装','在 WorkBuddy 中安装球球任务事件 Hook。'],
        ['输入处理','Hook 输入可能含正文，仅在本机过滤。','只传阶段和标识，不传正文。'],
        ['提醒范围','处理中显示思考，本轮回复完成后提示。','取消或失败不显示成功提醒。']
      ];
      const answer=await confirmStoreCodex(disable ? '停用 WorkBuddy 动画提醒？' : '启用 WorkBuddy 动画提醒',disable ? ['停止动画提醒，积分查询和任务列表保持。'] : [],disable ? '停用提醒' : '同意并安装',{terms});
      if(answer!=='confirm')return;
      const result=await api.workbuddyConnection(disable ? 'notifications-disable' : 'notifications-enable');if(result?.snapshot)snapshot=result.snapshot;
      if(result?.status==='cancelled')return;
      const state=snapshot.firstReleaseWorkbuddyConnection?.notifications;
      workbuddyNotificationsNotice=state?.enabled === !disable ? null : result?.message || '动画提醒设置未完成，请重试。';
      if(!workbuddyNotificationsNotice&&workbuddyNotice?.status==='partial')workbuddyNotice=null;
    }catch(_){workbuddyNotificationsNotice='动画提醒设置未完成，请重试。';}
    finally{busy=false;render();void refresh();}
  }
  function storeWorkbuddyNotice(result) {
    if (result?.status === 'cancelled') return null;
    const messages = {'invalid-app':'请选择已安装的 WorkBuddy.app。','invalid-directory':'请选择 WorkBuddy 账号目录，并保留系统预选的位置。','needs-app':'应用授权已失效，请重新连接。','busy':'球球正在处理连接，请稍后重试。','unavailable':'当前运行环境不支持本机授权，请更新球球后重试。'};
    return {status:result?.status,message:messages[result?.status] || result?.message || '连接未完成，请稍后重试。'};
  }
  async function connectStoreWorkbuddy(step = snapshot.firstReleaseWorkbuddyConnection?.connected === true ? 'confirm' : 'app') {
    if (busy) return;
    busy = true; request++;
    try {
      if (step === 'app') {
        if (await confirmStoreCodex('连接本机应用', ['使用本机 WorkBuddy 连接当前账号。'], '允许使用此应用', {target:'WorkBuddy',path:'本机应用'}) !== 'confirm') return;
        const app = await api.workbuddyConnection('app');
        if (app?.status !== 'app-authorized') { workbuddyNotice = storeWorkbuddyNotice(app); return; }
      }
      if (step === 'confirm' && await confirmStoreCodex('授权 WorkBuddy 联动', [], '同意并连接', {terms:workbuddyLinkTerms}) !== 'confirm') return;
      if (step === 'app' || step === 'account') {
        if (await confirmStoreCodex('授权 WorkBuddy 联动', [], '同意并选择目录', {terms:workbuddyLinkTerms}) !== 'confirm') { await api.workbuddyConnection('cancel'); workbuddyNotice = null; return; }
        const directory = await api.workbuddyConnection('account');
        if (directory?.status !== 'stored') { if (directory?.status === 'cancelled') await api.workbuddyConnection('cancel'); workbuddyNotice = storeWorkbuddyNotice(directory); return; }
      }
      workbuddyNotice = null; render();
      const result = await api.workbuddyConnection('connect');
      if (result?.snapshot) snapshot = result.snapshot;
      const state = snapshot.firstReleaseWorkbuddyConnection;
      workbuddyNotice = result?.status === 'partial' ? storeWorkbuddyNotice(result) : state?.connected === true && state.chat?.authorized === true ? null : storeWorkbuddyNotice(result);
    } catch (_) { workbuddyNotice = storeWorkbuddyNotice(); }
    finally { busy = false; render(); void refresh(); }
  }
  async function disconnectStoreWorkbuddy() {
    if (busy) return;
    busy = true; request++;
    try {
      if (await confirmStoreCodex('解除 WorkBuddy 连接？', ['停止积分查询、消耗统计和聊天。', '解除后会撤销本地授权，再次使用时需要重新连接。'], '解除连接') !== 'confirm') return;
      const result = await api.workbuddyConnection('disconnect');
      if (result?.snapshot) snapshot = result.snapshot;
      workbuddyNotice = result?.status === 'disconnected' ? null : storeWorkbuddyNotice(result);
    } catch (_) { workbuddyNotice = storeWorkbuddyNotice(); }
    finally { busy = false; render(); void refresh(); }
  }

  function confirmStoreCodex(title, paragraphs, label, { target, path, terms } = {}) {
    const dialog = el('dialog', '', 'store-codex-dialog');
    dialog.setAttribute('aria-labelledby', 'store-codex-dialog-title');
    dialog.setAttribute('aria-describedby', 'store-codex-dialog-copy');
    const heading = el('h2', title); heading.id = 'store-codex-dialog-title';
    const copy = el('div'); copy.id = 'store-codex-dialog-copy';
    copy.append(...paragraphs.map(text => el('p', text)));
    if (terms) {
      const list = el('dl', '', 'store-codex-terms');
      for (const [name, description, ...details] of terms) {
        const group = el('div');
        const body = el('dd');
        body.append(el('p', description));
        for (const detail of details) if (detail) body.append(el('p', detail, 'store-codex-term-detail'));
        group.append(el('dt', name), body);
        list.append(group);
      }
      copy.append(list);
    }
    const form = el('form'); form.method = 'dialog';
    form.append(heading, copy);
    if (target) {
      const selection = el('div', '', 'store-codex-target');
      selection.append(el('strong', target), el('small', path));
      form.append(selection);
    }
    const buttons = el('div', '', 'store-codex-buttons');
    const cancel = el('button', '取消', 'action'); cancel.value = 'cancel';
    const confirm = el('button', label, 'action store-codex-primary'); confirm.value = 'confirm';
    cancel.autofocus = true;
    buttons.append(cancel, confirm);
    form.append(buttons);
    dialog.append(form);
    document.body.append(dialog);
    return new Promise(resolve => {
      dialog.addEventListener('close', () => {
        resolve(dialog.returnValue);
        dialog.remove();
      }, { once:true });
      dialog.showModal();
    });
  }

  async function connectStoreCodex(step) {
    if (busy) return;
    busy = true;
    request++;
    try {
      if (step === 'app') {
        if (await confirmStoreCodex('连接本机应用', ['确认使用这台 Mac 上已安装的 ChatGPT。'], '允许使用此应用', { target:'ChatGPT', path:'本机应用' }) !== 'confirm') return;
        const app = await api.codexConnection('app');
        if (app?.status !== 'app-authorized') { codexNotice = storeCodexNotice(app); return; }
      }
      if (step === 'confirm' && await confirmStoreCodex('授权 Codex 联动', [], '同意并连接', { terms:codexLinkTerms }) !== 'confirm') return;
      if (step === 'app' || step === 'account') {
        if (await confirmStoreCodex('授权 Codex 联动', [], '同意并选择目录', { terms:codexLinkTerms }) !== 'confirm') {
          await api.codexConnection('cancel');
          codexNotice = null;
          return;
        }
        const directory = await api.codexConnection('account');
        if (directory?.status !== 'stored') {
          if (directory?.status === 'cancelled') await api.codexConnection('cancel');
          codexNotice = storeCodexNotice(directory);
          return;
        }
      }
      codexNotice = null;
      render();
      const result = await api.codexConnection('connect');
      if (result?.snapshot) snapshot = result.snapshot;
      codexNotice = result?.status === 'ready' ? null : storeCodexNotice(result);
    } catch (_) { codexNotice = storeCodexNotice(); }
    finally { busy = false; render(); void refresh(); }
  }

  function storeCodexNotice(result) {
    const status = result?.status;
    if (status === 'cancelled') return null;
    const messages = {
      'invalid-app':'请选择已安装的 ChatGPT.app。',
      'invalid-directory':'选错目录了。在系统窗口按 ⌘⇧G，输入 ~/.codex。',
      'needs-app':'应用授权已失效，请重新连接。',
      'unavailable':'当前运行环境不支持本机授权，请更新球球后重试。',
      'busy':'球球正在处理连接或回复，请稍后重试。'
    };
    return { status, message:messages[status] || result?.message || '操作未完成，请稍后重试。' };
  }

  async function disconnectStoreCodex() {
    if (busy) return;
    busy = true;
    request++;
    try {
      if (await confirmStoreCodex('解除 Codex 连接？', [
        '解除后，球球会撤销联动授权，停止读取 Codex 额度和发送聊天消息。',
        '再次使用时，请重新连接并授权。'
      ], '解除连接') !== 'confirm') return;
      const result = await api.codexConnection('disconnect');
      if (result?.snapshot) snapshot = result.snapshot;
      codexNotice = result?.status === 'disconnected' ? null : storeCodexNotice(result);
    } catch (_) { codexNotice = storeCodexNotice(); }
    finally { busy = false; render(); void refresh(); }
  }

  async function act(item) {
    if (busy) return;
    busy = true; request++;
    feedback(''); render();
    try {
      const result = await api.act(item.id, !item.checked);
      if (result?.snapshot) { snapshot = result.snapshot; if (latestSleepState !== undefined) snapshot.petSleepState = latestSleepState; last = JSON.stringify(snapshot); }
      feedback(result?.error || (['checkbox', 'radio'].includes(item.type) ? '设置已更新' : ''));
    } catch (_) { feedback('操作未完成，请稍后重试。'); }
    finally { busy = false; render(); }
  }
  async function refresh() {
    if (busy || document.hidden) return;
    const current = ++request;
    try {
      const value = await api.get();
      if (current !== request || busy || !value) return;
      if (latestSleepState !== undefined) value.petSleepState = latestSleepState;
      const serialized = JSON.stringify(value);
      if (last !== serialized) { const reconnect = !snapshot && value.initialView === 'codex-reconnect', authorizeTasks = !snapshot && value.initialView === 'workbuddy-tasks-authorization', authorizeChat = !snapshot && value.initialView === 'workbuddy-chat-authorization'; if (!snapshot && value.initialView === 'quota-cards') { selected = quotaCardsView(value); quotaSectionRequested = true; }
        else if (!snapshot && ['/codex-menu', 'codex-reconnect'].includes(value.initialView)) selected = '/codex-menu';
        else if (!snapshot && value.initialView === '/zcode-menu') selected = '/zcode-menu';
        else if (!snapshot && ['workbuddy-settings','/workbuddy-enabled','workbuddy-tasks-authorization','workbuddy-chat-authorization'].includes(value.initialView)) selected = 'workbuddy-settings';
        else if (!snapshot && value.initialView === 'feedback') selected = 'feedback';
        else if (!snapshot && value.initialView === 'shortcuts') selected = 'shortcuts';
        else if (!snapshot && value.initialView === '/api-balance-menu') selected = '/api-balance-menu';
        else if (!snapshot && ['/hydration', 'hydration-records'].includes(value.initialView)) { selected = '/hydration'; hydrationRecordsRequested = value.initialView === 'hydration-records'; }
        else if (!snapshot && isApiView(value.initialView)) { selected = '/codex-menu'; codexTab = 'api'; apiSectionRequested = true; } snapshot = value; last = serialized; render(); if (reconnect) void connectStoreCodex('confirm'); if (authorizeTasks) void manageStoreWorkbuddyTasks(); if (authorizeChat) void connectStoreWorkbuddy(); }
    } catch (_) { $('feedback').textContent = '暂时无法读取设置，请重新打开窗口。'; }
  }
  function setSearchOpen(open) {
    $('search-panel').hidden = !open;
    $('search-toggle').setAttribute('aria-expanded', String(open));
    if (open) $('search').focus();
    else { $('search').value = ''; render(); $('search-toggle').focus(); }
  }
  $('search-toggle').addEventListener('click', () => setSearchOpen($('search-panel').hidden));
  $('search').addEventListener('input', render);
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(true); }
    if (event.key === 'Escape' && !$('search-panel').hidden) { event.preventDefault(); setSearchOpen(false); }
  });
  api.onNavigate(view => {
    if (['/hydration', 'hydration-records'].includes(view)) {
      selected = '/hydration'; hydrationRecordsRequested = view === 'hydration-records';
      $('search').value = ''; $('search-panel').hidden = true; $('search-toggle').setAttribute('aria-expanded', 'false');
      render(); if (view === '/hydration') document.querySelector('main').scrollTop = 0;
      return;
    }
    if (['workbuddy-settings','/workbuddy-enabled','workbuddy-tasks-authorization','workbuddy-chat-authorization'].includes(view)) { selected = 'workbuddy-settings'; setSearchOpen(false); document.querySelector('main').scrollTop = 0; if(view==='workbuddy-tasks-authorization')void manageStoreWorkbuddyTasks(); if(view==='workbuddy-chat-authorization')void connectStoreWorkbuddy(); return; }
    if (view === 'codex-reconnect') {
      selected = '/codex-menu'; setSearchOpen(false); void connectStoreCodex('confirm'); return;
    }
    if (view === 'quota-cards') { selected = quotaCardsView(snapshot); quotaSectionRequested = true; apiSectionRequested = false; $('search').value = ''; $('search-panel').hidden = true; $('search-toggle').setAttribute('aria-expanded', 'false'); render(); return; }
    if (view === '/api-balance-menu') { selected = view; apiSectionRequested = false; quotaSectionRequested = false; $('search').value = ''; $('search-panel').hidden = true; $('search-toggle').setAttribute('aria-expanded', 'false'); render(); document.querySelector('main').scrollTop = 0; return; }
    if (view !== '/codex-menu' && view !== '/zcode-menu' && view !== 'shortcuts' && view !== 'feedback' && !isApiView(view)) return;
    apiSectionRequested = isApiView(view); if (apiSectionRequested) codexTab = 'api';
    selected = apiSectionRequested ? '/codex-menu' : view; $('search').value = ''; $('search-panel').hidden = true;
    $('search-toggle').setAttribute('aria-expanded', 'false');
    render(); if (view === 'shortcuts' || view === '/codex-menu' || view === '/zcode-menu') document.querySelector('main').scrollTop = 0;
  });
  function updateSleepStatus(badge) {
    const state = snapshot?.petSleepState;
    badge.dataset.state = ['awake', 'sleep'].includes(state) ? state : 'unknown';
    badge.textContent = state === 'sleep' ? '当前：睡眠' : state === 'awake' ? '当前：清醒' : '状态待更新';
  }
  const removeSleepState = api.onPetSleepState?.(state => {
    if (!['awake', 'sleep', 'unknown'].includes(state)) return;
    latestSleepState = state;
    if (!snapshot) return;
    request++;
    snapshot.petSleepState = state; last = JSON.stringify(snapshot);
    document.querySelectorAll('[data-pet-sleep-state]').forEach(updateSleepStatus);
  });
  window.addEventListener('pagehide', () => removeSleepState?.(), { once: true });
  window.addEventListener('focus', refresh);
  const timer = setInterval(refresh, 2000);
  window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
  refresh();
})();
