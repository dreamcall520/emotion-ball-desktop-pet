(() => {
  'use strict';
  document.documentElement.style.background = 'transparent';
  const reminderCopy = document.querySelector('.reminder-setting > div');
  const descriptionRow = document.createElement('div');
  descriptionRow.className = 'reminder-description-row';
  reminderCopy.append(descriptionRow);
  descriptionRow.append(reminderCopy.querySelector('.setting-description'), document.querySelector('.try-reminder-row'));
  if (window.parent === window) return;
  const resize = new ResizeObserver(() => {
    const height = Math.ceil(document.querySelector('main').getBoundingClientRect().height);
    parent.postMessage({ type: 'hydration-ui-height', height }, '*');
  });
  resize.observe(document.querySelector('main'));
  window.addEventListener('pagehide', () => resize.disconnect(), { once: true });
})();
