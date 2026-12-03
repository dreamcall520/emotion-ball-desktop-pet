(() => {
  'use strict';

  const panels = [...document.querySelectorAll('[data-release-panel]')];
  const links = [...document.querySelectorAll('[data-release-link]')];
  const picker = document.querySelector('[data-release-select]');
  const status = document.querySelector('[data-release-status]');
  const filters = document.querySelector('[data-platform-filter]');
  const buttons = [...document.querySelectorAll('[data-platform-filter-value]')];
  const empty = document.querySelector('[data-release-empty]');
  if (!panels.length || !picker || links.length !== panels.length) return;

  const options = [...picker.options];
  const labels = { all: '全部', macos: 'macOS', windows: 'Windows' };
  // Mixed releases belong to every platform offered by their download links.
  const platforms = new Map(panels.map(panel => [panel.id,
    new Set([...panel.querySelectorAll('.release-download')].map(downloadPlatform))
  ]));
  let platform = 'all';

  function downloadPlatform(link) {
    return /windows|\.(?:exe|msi)$/i.test(new URL(link.href).pathname) ? 'windows' : 'macos';
  }

  function matchesPlatform(id) {
    return platform === 'all' || platforms.get(id)?.has(platform);
  }

  function selectedID() {
    try { return decodeURIComponent(location.hash.slice(1)); }
    catch (_error) { return ''; }
  }

  function showVersion(id, announce = false) {
    const matching = panels.filter(panel => matchesPlatform(panel.id));
    const selected = matching.find(panel => panel.id === id) || matching[0];
    for (const panel of panels) panel.hidden = panel !== selected;
    for (const link of links) {
      link.hidden = !matchesPlatform(link.hash.slice(1));
      if (link.hash === '#' + selected?.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    picker.replaceChildren(...options.filter(option => matchesPlatform(option.value)));
    picker.disabled = !selected;
    picker.value = selected?.id || '';
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.platformFilterValue === platform));
    if (empty) empty.hidden = Boolean(selected);
    if (selected) {
      for (const group of selected.querySelectorAll('.release-download-group')) {
        const link = group.querySelector('.release-download');
        group.hidden = platform !== 'all' && downloadPlatform(link) !== platform;
      }
      for (const note of selected.querySelectorAll('[data-release-platform]')) {
        note.hidden = platform !== 'all' && note.dataset.releasePlatform !== platform;
      }
    }
    if (announce && status) status.textContent = selected
      ? labels[platform] + '，已显示 ' + selected.querySelector('h3').textContent
      : labels[platform] + '暂无更新记录';
    return selected?.id || '';
  }

  function updateLocation(id, replace = false) {
    const url = new URL(location.href);
    if (platform === 'all') url.searchParams.delete('platform');
    else url.searchParams.set('platform', platform);
    url.hash = id;
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null, '', url);
  }

  function navigate(id) {
    updateLocation(showVersion(id, true));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(link.hash.slice(1));
    });
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.dataset.platformFilterValue === platform) return;
      platform = button.dataset.platformFilterValue;
      navigate(selectedID());
    });
  }
  picker.addEventListener('change', () => navigate(picker.value));

  function restore(announce = true) {
    const requestedPlatform = new URL(location.href).searchParams.get('platform');
    platform = Object.hasOwn(labels, requestedPlatform) ? requestedPlatform : 'all';
    const requestedID = selectedID();
    const id = showVersion(requestedID, announce);
    if (location.hash && requestedID !== id) updateLocation(id, true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  window.addEventListener('hashchange', () => restore());
  window.addEventListener('popstate', () => restore());

  restore(false);
  if (filters) filters.hidden = false;
  document.documentElement.dataset.updatesReady = 'true';
})();
