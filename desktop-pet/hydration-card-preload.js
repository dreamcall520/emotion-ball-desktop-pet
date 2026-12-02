'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const actions = new Set(['add', 'undo', 'configure', 'reset-preferences', 'snooze', 'try-reminder', 'settings', 'records', 'close']);
contextBridge.exposeInMainWorld('hydration', {
  getState: () => ipcRenderer.invoke('hydration:get-state'),
  menuVisible: visible => { if (typeof visible === 'boolean') ipcRenderer.send('hydration:menu-visible', visible); },
  action: (action, payload) => actions.has(action)
    ? ipcRenderer.invoke('hydration:action', action, payload)
    : Promise.resolve({ ok: false, error: '不支持此操作。' }),
  onState(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('hydration:state', listener);
    return () => ipcRenderer.removeListener('hydration:state', listener);
  }
});
