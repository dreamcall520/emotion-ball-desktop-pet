'use strict';
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { ensureVisibleBounds } = require('./window-placement');

function createHydrationWindow({ BrowserWindow, screen, getState, isSuppressed = () => false, onError = () => {} }) {
  const file = path.join(__dirname, '../hydration-ui/widget.html');
  const url = pathToFileURL(file).href;
  let window = null;
  let ready = false;
  function sync(state = getState()) {
    if (!state || !window || window.isDestroyed()) return;
    if (ready) window.webContents.send('hydration:state', state);
    if (!state.card || isSuppressed()) window.hide();
    else if (ready) window.showInactive();
  }
  function show() {
    if (isSuppressed() || !getState()?.card) return false;
    if (window && !window.isDestroyed()) { sync(); return true; }
    const area = screen.getPrimaryDisplay().workArea;
    const win = new BrowserWindow({
      x: area.x + 20, y: area.y + Math.max(0, area.height - 284), width: 264, height: 264,
      title: '球球 · 喝水', frame: false, transparent: true, resizable: false,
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
    win.on('closed', () => { if (window === win) { window = null; ready = false; } });
    void win.loadFile(file).then(() => {
      if (window !== win || win.isDestroyed()) return;
      ready = true;
      sync();
    }).catch(error => { if (!win.isDestroyed()) win.destroy(); onError(error); });
    return true;
  }
  return {
    show, sync,
    getWindow: () => window,
    from(event, visible = true) {
      return Boolean(window && !window.isDestroyed() && (!visible || window.isVisible()) &&
        event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame &&
        event.sender.getURL() === url);
    },
    hide() { if (window && !window.isDestroyed()) window.hide(); },
    reposition() {
      if (!window || window.isDestroyed()) return;
      const bounds = window.getBounds();
      const restored = ensureVisibleBounds(bounds, screen.getAllDisplays(), screen.getPrimaryDisplay());
      const area = (screen.getDisplayMatching?.(restored) || screen.getPrimaryDisplay()).workArea;
      window.setBounds({
        x: Math.max(area.x, Math.min(restored.x, area.x + area.width - bounds.width)),
        y: Math.max(area.y, Math.min(restored.y, area.y + area.height - bounds.height)),
        width: bounds.width, height: bounds.height
      });
    },
    destroy() { if (window && !window.isDestroyed()) window.destroy(); }
  };
}
module.exports = { createHydrationWindow };
