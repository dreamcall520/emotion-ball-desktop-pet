'use strict';
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { ensureVisibleBounds } = require('./window-placement');
const { CARD_SIZES } = require('./hydration');

function createHydrationWindow({ BrowserWindow, screen, getState, isSuppressed = () => false, onError = () => {} }) {
  const file = path.join(__dirname, '../hydration-ui/widget.html');
  const url = pathToFileURL(file).href;
  let window = null;
  let ready = false;
  let menuOpen = false, menuAnchor = null;
  const dimension = state => CARD_SIZES[state?.cardSize] || CARD_SIZES.small;
  function fit(bounds) {
    const restored = ensureVisibleBounds(bounds, screen.getAllDisplays(), screen.getPrimaryDisplay());
    const area = (screen.getDisplayMatching?.(restored) || screen.getPrimaryDisplay()).workArea;
    return { ...bounds,
      x: Math.max(area.x, Math.min(restored.x, area.x + area.width - bounds.width)),
      y: Math.max(area.y, Math.min(restored.y, area.y + area.height - bounds.height)) };
  }
  function sync(state = getState()) {
    if (!state || !window || window.isDestroyed()) return;
    if ((!state.card || isSuppressed()) && menuOpen) closeMenu();
    const bounds = window.getBounds(), size = dimension(state);
    const width = menuOpen ? Math.max(size, 248) : size;
    const height = menuOpen ? Math.max(size, 310) : size;
    const target = menuOpen ? fit({
      x: Math.round(menuAnchor.x + (menuAnchor.width - width) / 2),
      y: Math.round(menuAnchor.y + (menuAnchor.height - height) / 2), width, height
    }) : bounds.width !== width || bounds.height !== height ? fit({ ...bounds, width, height }) : bounds;
    if (['x', 'y', 'width', 'height'].some(key => bounds[key] !== target[key])) window.setBounds(target);
    if (ready) {
      const current = window.getBounds();
      window.webContents.send('hydration:state', { ...state, cardWindowOffset: menuOpen
        ? { x: menuAnchor.x - current.x, y: menuAnchor.y - current.y } : { x: 0, y: 0 } });
    }
    if (!state.card || isSuppressed()) window.hide();
    else if (ready) window.showInactive();
  }
  function closeMenu(notify = true) {
    if (!menuOpen) return;
    menuOpen = false;
    const anchor = menuAnchor; menuAnchor = null;
    if (!window || window.isDestroyed()) return;
    const size = dimension(getState());
    window.setBounds(fit({ ...anchor, width: size, height: size }));
    if (notify && ready) void window.webContents.executeJavaScript?.("document.dispatchEvent(new Event('hydration:close-menu'))")?.catch(onError);
  }
  function setMenuVisible(value) {
    if (typeof value !== 'boolean' || !window || window.isDestroyed() || !ready) return false;
    if (value && (!window.isVisible() || isSuppressed())) return false;
    if (value && !menuOpen) { menuAnchor = window.getBounds(); menuOpen = true; }
    else if (!value) closeMenu(false);
    sync();
    if (value) window.focus?.();
    return true;
  }
  function show() {
    if (isSuppressed() || !getState()?.card) return false;
    if (window && !window.isDestroyed()) { sync(); return true; }
    const area = screen.getPrimaryDisplay().workArea;
    const size = dimension(getState());
    const win = new BrowserWindow({
      x: area.x + 20, y: area.y + Math.max(0, area.height - size - 20), width: size, height: size,
      title: '球球 · 喝水', frame: false, transparent: true, resizable: false,
      acceptFirstMouse: true,
      fullscreenable: false, skipTaskbar: true, show: false, hasShadow: false,
      webPreferences: { preload: path.join(__dirname, '../hydration-card-preload.js'),
        contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
    });
    window = win;
    win.setHiddenInMissionControl?.(true);
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', event => event.preventDefault());
    win.webContents.on('will-attach-webview', event => event.preventDefault());
    win.webContents.on('context-menu', () => {
      if (!win.isDestroyed() && win.isVisible() && !isSuppressed()) {
        void win.webContents.executeJavaScript("document.dispatchEvent(new Event('hydration:open-menu'))").catch(onError);
      }
    });
    win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.destroy(); });
    win.on('blur', () => closeMenu());
    win.on('closed', () => { if (window === win) { window = null; ready = false; menuOpen = false; menuAnchor = null; } });
    void win.loadFile(file).then(() => {
      if (window !== win || win.isDestroyed()) return;
      ready = true;
      sync();
    }).catch(error => { if (!win.isDestroyed()) win.destroy(); onError(error); });
    return true;
  }
  return {
    show, sync, setMenuVisible,
    getWindow: () => window,
    from(event, visible = true) {
      return Boolean(window && !window.isDestroyed() && (!visible || window.isVisible()) &&
        event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame &&
        event.sender.getURL() === url);
    },
    hide() { closeMenu(); if (window && !window.isDestroyed()) window.hide(); },
    reposition() {
      if (!window || window.isDestroyed()) return;
      if (menuAnchor) {
        menuAnchor = fit({ ...menuAnchor, width: dimension(getState()), height: dimension(getState()) });
        sync();
      } else window.setBounds(fit(window.getBounds()));
    },
    destroy() { if (window && !window.isDestroyed()) window.destroy(); }
  };
}
module.exports = { createHydrationWindow };
