const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('qiuqiuSettings', {
  submitFeedback: value => ipcRenderer.invoke('pet:feedback-submit', value),
  setAutoReport: value => ipcRenderer.invoke('pet:feedback-auto-report', value),
  saveQuotaCards: config => ipcRenderer.invoke('pet:global-quota-cards-save', config),
  saveShortcuts: config => ipcRenderer.invoke('pet:global-shortcuts-save', config),
  recordShortcuts: value => ipcRenderer.send('pet:global-shortcuts-record', value),
  get: () => ipcRenderer.invoke('pet:global-settings-get'),
  hydrationGet: () => ipcRenderer.invoke('hydration:get-state'),
  hydrationAction: (action, payload) => ipcRenderer.invoke('hydration:action', action, payload),
  hydrationConfirmReply: (id, confirmed) => ipcRenderer.send('hydration:confirmation-reply', { id, confirmed }),
  onHydrationConfirmation(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, packet) => callback(packet);
    ipcRenderer.on('hydration:confirmation', listener);
    return () => ipcRenderer.removeListener('hydration:confirmation', listener);
  },
  onHydrationState(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('hydration:state', listener);
    return () => ipcRenderer.removeListener('hydration:state', listener);
  },
  zcodeConnection: action => ipcRenderer.invoke('pet:global-zcode-connection', action),
  workbuddyConnection: action => ipcRenderer.invoke('pet:global-workbuddy-connection', action),
  codexConnection: action => ipcRenderer.invoke('pet:global-codex-connection', action),
  act: (id, checked) => ipcRenderer.invoke('pet:global-settings-action', id, checked),
  onPetSleepState(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => { if (['awake', 'sleep', 'unknown'].includes(state)) callback(state); };
    ipcRenderer.on('pet:global-settings-sleep-state', listener);
    return () => ipcRenderer.removeListener('pet:global-settings-sleep-state', listener);
  },
  onNavigate(callback) {
    const listener = (_event, view) => callback(view);
    ipcRenderer.on('pet:global-settings-navigate', listener);
    return () => ipcRenderer.removeListener('pet:global-settings-navigate', listener);
  },
  onColorMode(callback) {
    const listener = (_event, mode, appearance, theme) => callback(mode, appearance, theme);
    ipcRenderer.on('pet:color-mode', listener);
    return () => ipcRenderer.removeListener('pet:color-mode', listener);
  }
});
