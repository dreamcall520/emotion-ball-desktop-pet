/* Calendar UI from frozen 1.0.5; images and tab controls are served by this site. */
(() => {
  'use strict';
  const base = new URL('assets/product-ui-1.0.5/calendar/', document.currentScript.src);
  const asset = name => new URL(name, base).href;
  let serial = 0;
  const labels = { calendar: '日历', menu: '菜单栏', widgets: '系统小组件' };
  for (const root of document.querySelectorAll('[data-calendar-showcase]')) {
    if (root.dataset.calendarReady === 'true') continue;
    const original = root.querySelector('figure.calendar-real-image');
    if (!original) continue;
    const id = `calendar-showcase-${++serial}`;
    const tabs = document.createElement('div');
    tabs.className = 'cs-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '日历展示');
    const panels = document.createElement('div');
    panels.className = 'cs-panels';
    const buttons = [];
    for (const [name, label] of Object.entries(labels)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = `${id}-tab-${name}`;
      button.dataset.calendarTab = name;
      button.textContent = label;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', `${id}-panel-${name}`);
      tabs.append(button);
      buttons.push(button);
      const panel = document.createElement('div');
      panel.className = `cs-panel cs-panel-${name}`;
      panel.id = `${id}-panel-${name}`;
      panel.dataset.calendarPanel = name;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', button.id);
      panels.append(panel);
    }
    const panel = name => panels.querySelector(`[data-calendar-panel="${name}"]`);
    panel('calendar').append(original);
    const makeImage = ({light, dark, width, height, title, alt, className}) => {
      const link = document.createElement('a');
      link.className = className || '';
      link.dataset.imagePreview = '';
      link.dataset.previewTitle = title;
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-label', `${title}，点击放大`);
      const image = document.createElement('img');
      image.width = width;
      image.height = height;
      image.loading = 'lazy';
      image.alt = alt;
      image.dataset.calendarLight = light;
      image.dataset.calendarDark = dark || light;
      image.src = asset(light);
      link.href = image.src;
      link.append(image);
      return link;
    };
    const menu = document.createElement('figure');
    menu.className = 'cs-menu';
    const status = document.createElement('div');
    status.className = 'cs-menu-status';
    const icon = document.createElement('img');
    icon.src = asset('calendar-iconTemplate.png');
    icon.width = 18;
    icon.height = 18;
    icon.alt = '';
    const date = document.createElement('span');
    date.textContent = '11月22日 周日';
    status.append(icon, date);
    menu.append(status, makeImage({light:'calendar-menu-light.png', dark:'calendar-menu-dark.png', width:1040, height:960, title:'球球日历 · 菜单栏样式', alt:'正式版菜单栏日历：月历、天气、日程与待办，使用示例数据'}));
    panel('menu').append(menu);
    const widgets = document.createElement('div');
    widgets.className = 'cs-widget-grid';
    widgets.append(
      makeImage({light:'../system-widgets/calendar-small-light.png', dark:'../system-widgets/calendar-small-dark.png', width:492, height:492, title:'球球日历 · 系统小组件（小）', alt:'正式版 WidgetKit 小号系统小组件：球球品牌月历，使用示例日期', className:'cs-widget cs-widget-small'}),
      makeImage({light:'../system-widgets/calendar-medium-light.png', dark:'../system-widgets/calendar-medium-dark.png', width:1032, height:492, title:'球球日历 · 系统小组件（中）', alt:'正式版 WidgetKit 中号系统小组件：球球品牌月历与日期侧栏，使用示例日期', className:'cs-widget cs-widget-medium'})
    );
    panel('widgets').append(widgets);
    root.append(tabs, panels);
    root.title = '日历界面演示';
    function activate(name, focus = false) {
      for (const button of buttons) {
        const selected = button.dataset.calendarTab === name;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        panel(button.dataset.calendarTab).hidden = !selected;
        if (selected && focus) button.focus({preventScroll:true});
      }
      root.dataset.calendarView = name;
    }
    tabs.addEventListener('click', event => {
      const button = event.target.closest('[data-calendar-tab]');
      if (button && tabs.contains(button)) activate(button.dataset.calendarTab);
    });
    tabs.addEventListener('keydown', event => {
      const button = event.target.closest('[data-calendar-tab]');
      if (!button || !tabs.contains(button)) return;
      let next;
      const index = buttons.indexOf(button);
      if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
      if (event.key === 'ArrowLeft') next = (index + buttons.length - 1) % buttons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = buttons.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      activate(buttons[next].dataset.calendarTab, true);
    });
    function syncAppearance() {
      const choice = document.documentElement.dataset.theme;
      const dark = choice === 'dark' || (!choice || choice === 'auto' || choice === 'system') && matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.calendarAppearance = dark ? 'dark' : 'light';
      for (const image of root.querySelectorAll('[data-calendar-light]')) {
        image.src = asset(dark ? image.dataset.calendarDark : image.dataset.calendarLight);
        image.closest('a').href = image.src;
      }
    }
    new MutationObserver(syncAppearance).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncAppearance);
    activate('calendar');
    syncAppearance();
    root.dataset.calendarReady = 'true';
  }
})();
