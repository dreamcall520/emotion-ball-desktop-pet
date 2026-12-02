const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { EventEmitter } = require('node:events');
const { setImmediate: flush } = require('node:timers/promises');
const hydrationFixtureRoot = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'qiuqiu-main-hydration-'));
let hydrationFixtureSequence = 0;
test.after(() => fs.rmSync(hydrationFixtureRoot, { recursive: true, force: true }));
const UPDATE_INSTALLER = { name: 'Qiuqiu-0.3.26-macOS-arm64.dmg',
  url: 'https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/download/v0.3.26/Qiuqiu-0.3.26-macOS-arm64.dmg' };

// 真实 main、动作控制器和对白规则；替代 Electron、系统采样、磁盘设置及聊天服务边界。
async function fixture({ quotaCardPinned = ['codex','api','zcode','workbuddy'], codexEnabled = false, codexTaskNameInAlerts = false,
  codexQuotaAlwaysVisible = false, codexQuotaPeriod = 'auto', codexQuotaLabelSize = 'standard',
  codexQuotaAppearance = 'system', codexShowExtraCredits = true, bubblesEnabled = true, colorMode = 'standard', uiTheme = 'green',
  consent = async () => ({ response: 1 }), consentReady = true, openExternal = async () => {}, saveError = null, updateArch = 'arm64',
  apiBalanceAccounts = [], apiBalanceFetch = null, networkOnline = true,
  realQuotaGroupTransition = false, nativeWorkBuddyLabel = false,
  download = async (_contents, _installer, { onProgress }) => {
    onProgress({ state: 'downloading', percent: 100 });
    return { state: 'completed', path: '/fixture/Qiuqiu.dmg' };
  },
  workbuddyConsentAnswer = true, workbuddyRun = null, loadedSettings = null, notesDefaultTab = 'note', notesAppearance = 'light', nativeQuotaLabel = false, zcodeLinkFactory = null, argv = [], beforeReady = () => {}, hydrationStateFile = null, captureErrorLog = false, updateFetch = async currentVersion => ({ currentVersion,
    latestVersion: '0.3.26', hasUpdate: true,
    url: 'https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/tag/v0.3.26',
    installer: UPDATE_INSTALLER, downloadMessage: '' }) } = {}) {
  let now = 0;
  let serial = 0;
  const timers = new Map();
  const intervals = new Map();
  const windows = [];
  const saved = [];
  const commands = [];
  const connections = [];
  const preferences = [];
  const errorLogs = [];
  const groupTransition={requests:[],cancels:0,active:false,options:null,current:null};
  const weather = { enabled: false, cardVisible: true, options: null, opens: 0, detailsOpens: 0, cityOpens: 0, repositions: 0, expanded: false,
    isEnabled() { return this.enabled; }, isExpanded() { return this.enabled && this.cardVisible && this.expanded; }, isCardVisible() { return this.cardVisible; }, getState: () => ({status:'unconfigured'}),
    setEnabled(value) { this.enabled = value === true; this.options.onChange({enabled:this.enabled}); },
    setCardVisible(value) { this.cardVisible = value === true; this.options.onLayout(); }, open() { this.opens++; }, openCity() { this.cityOpens++; }, openDetails() { this.detailsOpens++; this.opens++; }, start() {},
    getWindow: () => null, getBounds: () => null, getVisibleBounds: () => null,
    getLayoutMetrics() { return this.enabled && this.cardVisible ? {width:128,height:32,inset:2}:null; },
    reposition() { this.repositions++; }, resetExpanded() { this.expanded=false; },setGroupTransitionMode() {},captureGroupTransitionFrames:async()=>[],
    setAlwaysOnTop(){},pause(){},resume(){},destroy(){} };
  const calendar = { options: null, opens: [], pauses: 0, resumes: 0, destroys: 0, weatherUpdates: 0,
    open(value = {}) { this.opens.push({ ...value }); return true; }, getWindows: () => [],
    getPreferences: () => ({ holidayReminders: true, timeReminders: true }),
    pause() { this.pauses++; }, resume() { this.resumes++; }, destroy() { this.destroys++; },
    updateWeather() { this.weatherUpdates++; },
    menu() { return { id: 'calendar-menu', label: '日历', submenu: [
      { id: 'calendar-open', label: '打开日历', click: () => this.open() },
      { id: 'calendar-widgets', label: '桌面小组件…', click: () => this.open({ page: 'widgets' }) },
      { id: 'calendar-settings', label: '日历设置…', click: () => this.open({ page: 'settings' }) }
    ] }; }
  };
  const calendarReminders = [];
  const reminderFactory = options => {
    const value = { options, starts: 0, pauses: 0, resumes: 0, disposes: 0, previews: [],
      start() { this.starts++; return Promise.resolve(false); }, pause() { this.pauses++; },
      resume() { this.resumes++; return Promise.resolve(false); }, dispose() { this.disposes++; },
      preview(kind) { this.previews.push(kind); return Promise.resolve(true); } };
    calendarReminders.push(value); return value;
  };
  const iconPreference = { value: 'codex-system', dark: false, calls: [] };
  const clipboard={writes:[],writeText(text){this.writes.push(text)}};
  const dialogs = [];
  const external = [];
  const popups = [];
  const trayMenus = [];
  const updateChecks = [];
  const downloads = [], revealed = [], consents = [];
  const balanceCalls = [], balanceWatches = [], balanceRecoveries = [], workbuddyRecoveries = [];
  let balanceReads = 0, balanceUnwatches = 0;
  const scheduleService = (callback, delay) => { const id = ++serial; timers.set(id, { callback, at: now + delay }); return id; };
  const cancelService = id => timers.delete(id);
  const net = { isOnline: () => networkOnline };
  const fixturePaths = {};
  const app = Object.assign(new EventEmitter(), { quitCalls: 0, setName() {},
    getPath: name => fixturePaths[name] || (argv.includes('--hydration-dev') && name === 'appData' ? hydrationFixtureRoot : '/fixture'),
    setPath(name, value) { fixturePaths[name] = value; },
    commandLine: { hasSwitch: name => argv.some(value => value === `--${name}` || value.startsWith(`--${name}=`)),
      getSwitchValue: name => argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3) || '' },
    requestSingleInstanceLock: () => true, whenReady: () => Promise.resolve(), setActivationPolicy() {}, getVersion: () => '0.3.25',
    quit() { this.quitCalls++; }, exit(code) { throw new Error(`unexpected exit ${code}`); } });
  const ipcMain = new EventEmitter();
  const ipcHandlers = new Map();
  ipcMain.handle = (channel, handler) => {
    assert.equal(ipcHandlers.has(channel), false, `${channel} must only be registered once`);
    ipcHandlers.set(channel, handler);
  };
  ipcMain.removeHandler = channel => ipcHandlers.delete(channel);
  const shortcutCallbacks = new Map();
  let shortcutsSuspended = false;
  const globalShortcut = {
    register(accelerator, callback) {
      if (shortcutsSuspended || shortcutCallbacks.has(accelerator)) return false;
      shortcutCallbacks.set(accelerator, callback); return true;
    },
    unregister(accelerator) { shortcutCallbacks.delete(accelerator); },
    isRegistered: accelerator => shortcutCallbacks.has(accelerator),
    setSuspended(value) { shortcutsSuspended = value; },
    isSuspended: () => shortcutsSuspended
  };
  const powerMonitor = new EventEmitter();
  const nativeTheme = Object.assign(new EventEmitter(), { shouldUseDarkColors: false });
  const display = { id: 1, bounds: { x: -800, y: 0, width: 800, height: 600 }, workArea: { x: -800, y: 0, width: 800, height: 600 } };
  const screen = Object.assign(new EventEmitter(), { getPrimaryDisplay: () => display, getAllDisplays: () => [display], getDisplayMatching: () => display,
    getCursorScreenPoint: () => ({ x: -900, y: -100 }) });
  class NativeWindow extends EventEmitter {
    static getAllWindows() { return windows.filter(win => !win.destroyed); }
    constructor(options) {
      super(); this.bounds = { x: options.x, y: options.y, width: options.width, height: options.height };
      this.options = options;
      this.visible = false; this.destroyed = false;
      this.messages = [];
      this.webContents = Object.assign(new EventEmitter(), { setWindowOpenHandler() {},
        send: (channel, packet, appearance, theme) => { if (channel === 'pet:color-mode') { this.colorAppearance = appearance; this.uiTheme = theme; } this.messages.push({ channel, packet }); if (channel === 'pet:command') commands.push(packet); } });
      windows.push(this);
      app.emit('browser-window-created', {}, this);
      NativeWindow.onConstruct?.(this);
    }
    setAlwaysOnTop() {} setVisibleOnAllWorkspaces() {} setHiddenInMissionControl() {} moveTop() {}
    getBounds() { return { ...this.bounds }; }
    getSize() { return [this.bounds.width, this.bounds.height]; }
    getContentSize() { return this.getSize(); }
    getMinimumSize() { return this.minimumSize || [this.options.minWidth || 0, this.options.minHeight || 0]; }
    setMinimumSize(width, height) { this.minimumSize = [width, height]; }
    getPosition() { return [this.bounds.x, this.bounds.y]; }
    isDestroyed() { return this.destroyed; } isVisible() { return this.visible; }
    isMinimized() { return this.minimized === true; }
    isFocused() { return this.focused === true; }
    setIgnoreMouseEvents(value) { this.ignoresMouseEvents = value; }
    setPosition(x, y, animate) { assert.equal(animate, false); Object.assign(this.bounds, { x, y }); this.emit('move'); }
    setBounds(bounds) { this.bounds = { ...bounds }; this.emit('resize'); }
    loadFile(file) {
      if (file.endsWith('/hydration-ui/widget.html')) return Promise.resolve();
      if (file.endsWith('/about.html')) queueMicrotask(() => { if (!this.destroyed) this.emit('ready-to-show'); });
      if (file.endsWith('/codex-consent.html')) {
        consents.push(this);
        if (consentReady) queueMicrotask(async () => {
          if (this.destroyed) return;
          this.emit('ready-to-show');
          const result = await consent();
          await ipcHandlers.get('pet:codex-consent-answer')({ sender: this.webContents }, result.response === 0);
        });
      }
      return { catch: handler => { this.loadFailure = handler; } };
    }
    showInactive() { this.visible = true; this.emit('show'); } show() { this.showInactive(); }
    focus() { this.focused = true; } close() { this.destroy(); } hide() { this.visible = false; this.emit('hide'); }
    destroy() { this.destroyed = true; this.visible = false; this.emit('closed'); }
  }
  NativeWindow.onConstruct = null;
  class Tray extends EventEmitter { setToolTip() {} setContextMenu(value) { trayMenus.push(value); } }
  function createNativeBubbleWindow() {
    return Object.assign(new EventEmitter(), {
      visible: false, destroyed: false, bounds: { x: -610, y: 0, width: 224, height: 118 },
      topmost: false, topmostCalls: [], movesToTop: 0,
      setAlwaysOnTop(value, level, relativeLevel = 0) { this.topmost = value; this.relativeLevel = relativeLevel; this.topmostCalls.push(value); },
      moveTop() { this.movesToTop++; },
      isDestroyed() { return this.destroyed; }, isVisible() { return this.visible; },
      getBounds() { return { ...this.bounds }; }, webContents: null
    });
  }
  let bubbleWindow = createNativeBubbleWindow();
  const bubble = { shows: [], hides: 0, moves: 0, destroys: 0,
    show(payload) { this.shows.push(payload); bubbleWindow.visible = true; },
    hide() { this.hides++; bubbleWindow.visible = false; },
    reposition() { this.moves++; }, destroy() { this.destroys++; bubbleWindow.visible = false; },
    setAlwaysOnTop(value) { bubbleWindow.setAlwaysOnTop(value); }, getWindow: () => bubbleWindow,
    replaceWindow() {
      const previous = bubbleWindow;
      previous.destroyed = true;
      bubbleWindow = createNativeBubbleWindow();
      bubbleWindow.webContents = this;
      return { previous, current: bubbleWindow };
    } };
  bubbleWindow.webContents = bubble;
  let quotaLabel = { shows: [], hides: 0, moves: 0, destroys: 0, topmost: [], visible: false,
    show(model) { this.shows.push(model); this.visible = true; }, hide() { this.hides++; this.visible = false; },
    reposition() { this.moves++; }, destroy() { this.destroys++; this.visible = false; },
    setAlwaysOnTop(value) { this.topmost.push(value); }, getWindow: () => null,
    getVisibleBounds() { return this.visible && this.shows.at(-1)?.items?.length ? { x: -600, y: 300, width: 168, height: 38 } : null; } };
  const apiLabel = { ...quotaLabel, shows: [], topmost: [] };
  const apiUsage = { options: null, refreshes: 0,
    state: { connected: false, busy: false, report: null, error: null, config: {} },
    getState() { return this.state; },
    refresh() { this.refreshes++; return Promise.resolve(this.state); },
    close() {},
    change(state) { this.state = state; this.options.onChange(state); } };
  const edgeNoticeWindow = { shows: [], visible: false,
    show(payload) { this.shows.push(payload); this.visible = true; }, hide() { this.visible = false; },
    destroy() { this.visible = false; }, reposition() {}, setAlwaysOnTop() {}, getWindow: () => null };
  const activity = { starts: 0, stops: 0, pauses: 0, resumes: 0,
    sampleNow() { this.sample({ locked: false, cursor: screen.getCursorScreenPoint(), idleSeconds: 0 }); },
    start() { this.starts++; }, stop() { this.stops++; }, pause() { this.pauses++; }, resume() { this.resumes++; } };
  let chatNativeWindow = null;
  const chatWindow = { options: null, creations: 0, shows: [], updates: [], hides: 0, destroys: 0, moves: 0,
    appearances: 0, syncAppearance() { this.appearances++; },
    show(state) {
      if (!chatNativeWindow || chatNativeWindow.destroyed) {
        chatNativeWindow = Object.assign(createNativeBubbleWindow(), { webContents: new EventEmitter() });
        this.creations++;
      }
      this.shows.push(state); chatNativeWindow.visible = true;
      this.options?.onVisibilityChange?.(true);
    },
    update(state) { this.updates.push(state); },
    hide() { this.hides++; if (chatNativeWindow) chatNativeWindow.visible = false; this.options?.onVisibilityChange?.(false); },
    destroy() { this.destroys++; if (chatNativeWindow) { chatNativeWindow.visible = false; chatNativeWindow.destroyed = true; } },
    isVisible: () => Boolean(chatNativeWindow?.visible && !chatNativeWindow.destroyed),
    getWindow: () => chatNativeWindow,
    reposition() { this.moves++; }, setAlwaysOnTop() {}
  };
  const chat = { options: null, storePaths: [], connects: 0, sends: [], selected: [], stops: 0, newChats: 0, closes: 0, ownedThreads: new Set(),
    state: { messages: [], busy: false, connection: 'idle', error: null, hasConversation: false },
    getState() { return this.state; },
    async connect() { this.connects++; return undefined; },
    async send(text) { this.sends.push(text); return { accepted: true }; },
    async stop() { this.stops++; },
    async newChat() { this.newChats++; return { accepted: true }; },
    async selectChat(id) { this.selected.push(id); return { accepted: true }; },
    close() { this.closes++; },
    ownsThread(id) { return this.ownedThreads.has(id); },
    change(state) { this.state = state; this.options.onChange(state); },
    action(action) { this.options.onAction(action); }
  };
  const workbuddyCalls = [], workbuddyRecords = new Map();
  const runWorkBuddy = async (operation, payload = {}, control = {}) => {
    workbuddyCalls.push({ operation, payload, control });
    if (operation === 'usage') throw Object.assign(new Error('USAGE_UNAVAILABLE'), {code:'USAGE_UNAVAILABLE'});
    if (operation === 'tasks') return {accountKey:'a'.repeat(64),source:'local-session-cache',observedAt:Date.now(),pendingReview:0,total:0,truncated:false,items:[]};
    if (workbuddyRun) return workbuddyRun(operation, payload, control);
    if (operation === 'quota') return { accountKey: 'a'.repeat(64), report: { total: 7400 } };
    if (operation === 'models') return { accountKey: 'a'.repeat(64), models: [{ id: 'auto', displayName: '自动' }] };
    return { accountKey: 'a'.repeat(64), text: '{"text":"WorkBuddy 回复","action":"none"}' };
  };
  const notes = { options: null, opens: [], pauses: 0, resumes: 0, closes: 0, appearances: 0,
    syncAppearance() { this.appearances++; },
    windows: { panel: null, notes: [], reminder: null }, closeAllowed: true, todos: [],
    openPanel(value) { this.opens.push(value); },
    getWindows() { return this.windows; },
    getStore() { return { getState: () => ({ todos: this.todos }) }; },
    pause() { this.pauses++; }, resume() { this.resumes++; },
    async close({ beforeCommit = () => true } = {}) { this.closes++; return this.closeAllowed && beforeCommit(); }
  };
  const realRequire = createRequire(path.resolve(__dirname, '../main.js'));
  let hydrationFile = null;
  const pomodoro = { state: { quiet: false }, getSnapshot() { return this.state; },
    change(quiet) { this.state = { quiet }; this.options.onChange(this.state); }, close() { return { ok: true }; } };
  const pomodoroWindows = { opens: 0, sync() {}, reposition() {}, hide() {}, close() {}, getPanelBounds() { return null; },
    open() { this.opens++; } };
  const context = vm.createContext({ __dirname: path.resolve(__dirname, '..'), console,
    process: { on() {}, env: {}, argv, stderr: { write(message) { if (captureErrorLog) { errorLogs.push(String(message)); return true; } throw new Error(message); } } }, performance: { now: () => now },
    Date: class extends Date { static now() { return 1800000000000 + now; } },
    setTimeout(callback, delay) { timers.set(++serial, { callback, at: now + delay }); return serial; },
    clearTimeout(id) { timers.delete(id); },
    setInterval(callback, delay) { intervals.set(++serial, { callback, delay }); return serial; },
    clearInterval(id) { intervals.delete(id); },
    require(name) {
      if (name === './lib/hydration') return { ...realRequire(name), createHydration: (_file, options) => {
        hydrationFile = hydrationStateFile || path.join(hydrationFixtureRoot, `${++hydrationFixtureSequence}.json`);
        const service = realRequire(name).createHydration(hydrationFile, {
          ...options, now: () => new Date(1800000000000 + now)
        });
        const configure = service.configure;
        service.configure = patch => configure(JSON.parse(JSON.stringify(patch)));
        return service;
      } };
      if (name === './lib/feedback-reporting') return { ...require('../lib/feedback-reporting'), createFeedbackReporting: () => ({ context: () => ({diagnostic:{}}), getState: () => ({enabled:false,pending:0}), capture() {}, setEnabled() {}, dispose() {}, submit: async () => ({}) }) };
      if (name === './lib/weather-window') return {createWeatherWindow:options=>{weather.options=options;return weather;}};
      if (name === './lib/calendar-window') return { createCalendarWindow: options => { calendar.options = options; return calendar; } };
      if (name === './lib/calendar-holiday-reminders') return { createCalendarHolidayReminders: reminderFactory };
      if (name === './lib/calendar-time-reminders') return { createCalendarTimeReminders: reminderFactory };
      if (name === 'electron') return { app, ipcMain, powerMonitor, nativeTheme, screen, globalShortcut, BrowserWindow: NativeWindow, Tray, net,
        clipboard, dialog: { showMessageBox: (...args) => { dialogs.push(args); return consent(...args); } },
        shell: { openExternal: url => { external.push(url); return openExternal(url); }, showItemInFolder: file => revealed.push(file) },
        Menu: { buildFromTemplate: value => Object.assign(value, { popup: options => popups.push({ value, options }) }) }, nativeImage: { createFromPath: () => ({ setTemplateImage() {} }) } };
      if (name === './lib/codex-icon-preference') return { createCodexIconPreference: options => {
        iconPreference.options = options;
        return { getPreference: () => iconPreference.value, getSystemDark: () => iconPreference.dark, start: () => { iconPreference.calls.push('start'); },
          pause: () => { iconPreference.calls.push('pause'); }, close: () => { iconPreference.calls.push('close'); } };
      } };
      if (name === './lib/quota-card-group-transition' && realQuotaGroupTransition) return { createQuotaCardGroupTransition: options => {
        groupTransition.options = options;
        groupTransition.errors = [];
        const overlay = groupTransition.overlay = {
          visible: false, prepared: [], events: [], pending: null,
          async warm() {},
          async prepare(value) { this.prepared.push(value); this.events.push('prepare'); },
          show() { this.visible = true; this.events.push('show'); this.onShow?.(); },
          animate(value) {
            this.events.push('animate');
            return new Promise((resolve, reject) => { this.pending = { value, resolve, reject }; });
          },
          hide() {
            this.visible = false; this.events.push('hide');
            const pending = this.pending; this.pending = null;
            pending?.reject(new Error('fixture overlay canceled'));
          },
          destroy() { this.hide(); }
        };
        const controller = realRequire(name).createQuotaCardGroupTransition({ ...options,
          createOverlay: () => overlay,
          onError: error => { groupTransition.errors.push(error); options.onError?.(error); } });
        groupTransition.finish = () => {
          const pending = overlay.pending;
          assert.ok(pending, 'the real transition must reach its animation before completion');
          overlay.pending = null; pending.resolve();
        };
        return { ...controller,
          request(input) { groupTransition.requests.push(input); groupTransition.current = input; return controller.request(input); },
          cancel() { groupTransition.cancels++; return controller.cancel(); }
        };
      } };
      if(name==='./lib/quota-card-group-transition')return {createQuotaCardGroupTransition:options=>{groupTransition.options=options;return {
        request(input){groupTransition.requests.push(input);groupTransition.current=input;groupTransition.active=true;input.prepare();return Promise.resolve({ok:true});},
        cancel(){groupTransition.cancels++;if(groupTransition.active){const input=groupTransition.current;groupTransition.active=false;options.onSettled({expanded:input.expanded,contextKey:input.contextKey,canceled:true});}},
        isActive:()=>groupTransition.active,getRetentionBounds:()=>[],warm:()=>Promise.resolve(),destroy(){groupTransition.active=false;},
        finish(){const input=groupTransition.current;groupTransition.active=false;options.onSettled({expanded:input.expanded,contextKey:input.contextKey,canceled:false});}
      };}};
      if (name === './lib/settings') return { ...realRequire(name), loadSettings: () => loadedSettings ? structuredClone(loadedSettings) : ({ size: 'tiny', x: -600, y: 100,
        quotaCardPinned, bubblesEnabled, colorMode, uiTheme, notesDefaultTab, notesAppearance, keepAwake: false, alwaysOnTop: true, codexEnabled, codexTaskNameInAlerts,
        workbuddyEnabled: false, workbuddyConsentVersion: 0, workbuddyModel: 'auto', chatProvider: 'codex',
        apiBalanceEnabled: false, apiBalanceAlwaysVisible: true, apiBalanceSelectedAccountId: '',
        codexQuotaAlwaysVisible, codexQuotaPeriod, codexQuotaLabelSize, codexQuotaAppearance, codexShowExtraCredits,
        customization: realRequire('./lib/customization').normalizeCustomization(),
        startupAppearance: realRequire('./lib/customization').normalizeCustomization().appearance }),
        saveSettings: (_file, settings) => { if (saveError) throw saveError; saved.push({ ...settings }); return settings; } };
      if (name === './lib/codex-companion') return { createCodexCompanion: options => {
        const controller = realRequire(name).createCodexCompanion({ ...options, random: () => 0, createConnection(callbacks) {
          const connection = { callbacks, closed: false, async start() {
            callbacks.onAccount({ accountKey: 'account-one' });
            callbacks.onStatus({ channel: 'quota', state: 'connected' });
            callbacks.onStatus({ channel: 'tasks', state: 'connected' });
          }, async refresh() {}, async retry() {}, close() { this.closed = true; } };
          connections.push(connection);
          return connection;
        } });
        const setPreferences = controller.setPreferences;
        controller.setPreferences = value => { preferences.push({ ...value }); return setPreferences(value); };
        return controller;
      } };
      if (name === './lib/bubble-window') return { createBubbleWindow: () => bubble };
      if (name === './lib/quota-label-window') return { createQuotaLabelWindow: options => {
        if (nativeQuotaLabel) quotaLabel = realRequire(name).createQuotaLabelWindow(options);
        else quotaLabel.options = options;
        return quotaLabel;
      } };
      if (name === './lib/app-update') return {
        checkLatestRelease: version => { updateChecks.push(version); return updateFetch(version); },
        getDownloadFallbacks: release => realRequire(name).getDownloadFallbacks(release, { platform: 'darwin', arch: updateArch }),
        downloadInstaller: (contents, installer, options) => {
          downloads.push({ contents, installer, options }); options.onProgress({ state: 'starting' });
          return Promise.resolve(download(contents, installer, options)).then(result => {
            options.onProgress(result); return result;
          });
        }
      };
      if (name === './lib/api-usage-label-window') return { createApiUsageLabelWindow: options => { apiLabel.options = options; return apiLabel; } };
      if (name === './lib/zcode-link' && zcodeLinkFactory) return { createZcodeLink: zcodeLinkFactory };
      if (name === './lib/api-usage') return { createApiUsage: options => { apiUsage.options = options; return apiUsage; } };
      if (name === './lib/edge-notice-window') return { createEdgeNoticeWindow: () => edgeNoticeWindow };
      if (name === './lib/chat-window') return { createChatWindow: options => { chatWindow.options = options; return chatWindow; } };
      if (name === './lib/chat-store') return { createChatStore: file => {
        chat.storePaths.push(file);
        if (file.endsWith('/workbuddy-chat.json')) return {
          read: () => structuredClone(workbuddyRecords.get(file) || realRequire('./lib/chat-store').emptyRecord()),
          write: value => workbuddyRecords.set(file, structuredClone(value))
        };
        return { read() { throw new Error('chat disk access is forbidden in main fixture'); },
          write() { throw new Error('chat disk access is forbidden in main fixture'); } };
      } };
      if (name === './lib/workbuddy-consent-window') return { createWorkBuddyConsent: () => ({request: async () => workbuddyConsentAnswer, cancel() {}, close() {}, isPending:()=>false, getWindow:()=>null}) };
      if (name === './lib/workbuddy-client') return { runWorkBuddy };
      if (name === './lib/workbuddy-quota') return { createWorkBuddyQuota: options => {
        const service = realRequire(name).createWorkBuddyQuota({ ...options, historyFile: undefined, watchAuth: () => () => {},
          now: () => 1800000000000 + now, schedule: scheduleService, cancel: cancelService });
        const recover = service.recover;
        service.recover = reason => { workbuddyRecoveries.push(reason); return recover(reason); };
        return service;
      } };
      if (name === './lib/api-balance') return { createApiBalance: options => {
        const service = realRequire(name).createApiBalance({ ...options, historyFile: undefined,
          readAccounts: () => { balanceReads++; return typeof apiBalanceAccounts === 'function' ? apiBalanceAccounts() : apiBalanceAccounts; },
          fetchBalance: async (entry, control) => { balanceCalls.push({ entry, control });
            return apiBalanceFetch ? apiBalanceFetch(entry, control) : { available: 44.24, cash: 40, voucher: 4.24, currency: 'CNY' }; },
          watchAccounts: callback => { balanceWatches.push(callback); return () => { balanceUnwatches++; }; },
          now: () => 1800000000000 + now, schedule: scheduleService, cancel: cancelService });
        const recover = service.recover;
        service.recover = reason => { balanceRecoveries.push(reason); return recover(reason); };
        return service;
      } };
      if (name === './lib/workbuddy-label-window' && !nativeWorkBuddyLabel) return { ...realRequire(name), createWorkBuddyLabelWindow: options => ({
        options, show(state) { this.visible = true; this.state = state; }, hide() { this.visible = false; }, reposition() {}, setAlwaysOnTop() {}, destroy() {}, getWindow: () => null
      }) };
      if (name === './lib/chat-companion') return { createChatCompanion: options => { chat.options = options; return chat; } };
      if (name === './lib/notes-companion') return { createNotesCompanion: options => { notes.options = options; return notes; } };
      if (name === './lib/pomodoro') return { createPomodoro: options => { pomodoro.options = options; return pomodoro; } };
      if (name === './lib/pomodoro-window') return { createPomodoroWindows: options => { pomodoroWindows.options = options; return pomodoroWindows; } };
      if (name === './lib/codex-chat-rpc') return { createCodexChatRpc: () => { throw new Error('real Codex process is forbidden in main fixture'); } };
      if (name === './lib/activity-monitor') return { ...realRequire(name), createActivityMonitor: options => { activity.sample = options.onSample; return activity; } };
      return realRequire(name);
    }
  });
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8'), context);
  beforeReady({ app, call: expression => vm.runInContext(expression, context) });
  await flush();
  const pet = vm.runInContext('petWindow', context);
  pet.emit('ready-to-show');
  pet.webContents.emit('did-finish-load');
  return { clipboard, weather, calendar, calendarReminders, groupTransition, pet, bubble, quotaLabel, apiLabel, apiUsage, updateChecks, downloads, revealed, consents, edgeNoticeWindow, activity, windows, windowClass: NativeWindow, commands, saved, screen, powerMonitor, app, timers, connections, preferences, errorLogs, dialogs, external, popups, trayMenus, chat, chatWindow, hydrationFile,
    iconPreference, workbuddyCalls, workbuddyRecords, balanceCalls, balanceWatches, balanceRecoveries, workbuddyRecoveries,
    get balanceReads() { return balanceReads; }, get balanceUnwatches() { return balanceUnwatches; }, setOnline(value) { networkOnline = value; },
    notes, pomodoro, pomodoroWindows, nativeTheme, call: expression => vm.runInContext(expression, context),
    pressShortcut(accelerator) { if (!shortcutsSuspended) shortcutCallbacks.get(accelerator)?.(); },
    invoke(channel, packet, sender = pet.webContents, ...args) {
      assert.ok(ipcHandlers.has(channel), `${channel} handler must be registered`);
      return Promise.resolve(ipcHandlers.get(channel)({ sender, senderFrame: sender.mainFrame }, packet, ...args));
    },
    invokeWithFrame(channel, packet, sender, senderFrame) {
      assert.ok(ipcHandlers.has(channel));
      return Promise.resolve(ipcHandlers.get(channel)({sender,senderFrame},packet));
    },
    sendWithFrame(channel, packet, sender, senderFrame = sender.mainFrame) {
      ipcMain.emit(channel, { sender, senderFrame }, packet);
    },
    send(channel, packet, sender = pet.webContents) {
      // 与实际预加载一致，默认携带当前页面代次；显式传旧值可验迟到报文。
      if (channel.startsWith('pet:codex-') && packet) packet = { pageEpoch: vm.runInContext('typeof codexPageEpoch === "number" ? codexPageEpoch : 1', context), ...packet };
      ipcMain.emit(channel, { sender }, packet);
    },
    at(time) { now = time; const queue = [...timers.values()]; timers.clear(); queue.forEach(item => item.callback()); },
    advanceTo(target) {
      while (true) {
        const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (!next || next[1].at > target) break;
        timers.delete(next[0]); now = next[1].at; next[1].callback();
      }
      now = target;
    }
  };
}

const TASK_ID = '11111111-1111-4111-8111-111111111111';

test('日历管理器接入共享待办、菜单与预览入口，并跟随锁屏和退出生命周期', async t => {
  const f = await fixture({ argv: ['--calendar-preview', '--calendar-widgets-preview'] });
  t.after(() => f.app.emit('before-quit'));
  assert.equal(f.call('calendarWindow'), f.calendar);
  assert.equal(f.calendar.options.store.getState().todos, f.notes.todos, '日历复用便签待办 store');
  assert.equal(f.calendar.options.filePath, '/fixture/calendar-preferences.json');
  assert.deepEqual(f.calendar.opens, [{}, { page: 'widgets' }]);
  assert.equal(f.call('compactMenuTemplate().some(item => item.id === "calendar-menu")'), true);
  f.call('menuTemplate().find(item => item.id === "calendar-menu").submenu.find(item => item.id === "calendar-open").click()');
  assert.equal(f.calendar.opens.length, 3);
  const updates = f.calendar.weatherUpdates;
  f.weather.setEnabled(true);
  assert.equal(f.calendar.weatherUpdates, updates + 1);
  assert.equal(f.calendar.options.getWeather().enabled, true);
  assert.equal(f.calendar.options.isSuppressed(), false);
  f.powerMonitor.emit('lock-screen');
  assert.equal(f.calendar.pauses, 1); assert.equal(f.calendar.options.isSuppressed(), true);
  f.powerMonitor.emit('unlock-screen');
  assert.equal(f.calendar.resumes, 1); assert.equal(f.calendar.options.isSuppressed(), false);
  f.app.emit('before-quit');
  assert.equal(f.calendar.destroys, 1); assert.equal(f.calendar.options.isSuppressed(), true);
});

test('日历互动的两个提醒器启动后读取实时日历设置，预览与设置变化委派到对应提醒器', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  assert.equal(f.calendarReminders.length, 2);
  const holiday = f.calendarReminders.find(item => item.options.filePath === '/fixture/calendar-holiday-reminders.json');
  const time = f.calendarReminders.find(item => item.options.filePath === '/fixture/calendar-time-reminders.json');
  assert.ok(holiday); assert.ok(time); assert.equal(holiday.starts, 1); assert.equal(time.starts, 1);
  let prefs = { holidayReminders: false, timeReminders: false, morningTime: '10:15', reminderWeekdaysOnly: false };
  f.calendar.getPreferences = () => prefs;
  assert.equal(holiday.options.isEnabled(), false); assert.equal(time.options.getPreferences(), prefs);
  prefs = { ...prefs, holidayReminders: true, timeReminders: true, morningTime: '08:30' };
  assert.equal(holiday.options.isEnabled(), true); assert.equal(time.options.getPreferences(), prefs, '不缓存首次创建时的设置');
  assert.equal(await f.calendar.options.onHolidayPreview(), true);
  assert.equal(await f.calendar.options.onTimePreview('offWork'), true);
  assert.deepEqual(holiday.previews, [undefined]); assert.deepEqual(time.previews, ['offWork']);
  const resumes = f.calendarReminders.map(item => item.resumes);
  f.calendar.options.onChange();
  assert.deepEqual(f.calendarReminders.map(item => item.resumes), resumes.map(value => value + 1));
  assert.deepEqual(f.calendarReminders.map(item => item.starts), [1, 1]);
});

test('日历互动提醒跟随锁屏解锁与一次性退出，迟到通知不能在退出后显示', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const reminders = f.calendarReminders;
  assert.ok(reminders.every(item => item.options.isSuppressed() === false));
  const pauses = reminders.map(item => item.pauses), resumes = reminders.map(item => item.resumes);
  f.powerMonitor.emit('lock-screen');
  assert.deepEqual(reminders.map(item => item.pauses), pauses.map(value => value + 1));
  assert.ok(reminders.every(item => item.options.isSuppressed() === true));
  f.powerMonitor.emit('unlock-screen');
  assert.deepEqual(reminders.map(item => item.resumes), resumes.map(value => value + 1));
  assert.ok(reminders.every(item => item.options.isSuppressed() === false));
  f.app.emit('before-quit'); f.app.emit('before-quit');
  assert.deepEqual(reminders.map(item => item.disposes), [1, 1]);
  const shown = f.bubble.shows.length, commands = f.commands.length;
  for (const reminder of reminders) {
    assert.equal(reminder.options.isSuppressed(), true);
    assert.equal(reminder.options.notify({ message: '退出后的迟到提醒', motion: 'hop' }), false);
  }
  assert.equal(f.bubble.shows.length, shown); assert.equal(f.commands.length, commands);
});

test('日历节日和早中晚提醒通过真实对白气泡出口显示原文，并发送球球动作', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const [holiday, time] = f.calendarReminders;
  const message = '早呀，今天也一起慢慢来。';
  assert.equal(holiday.options.notify({ title: '节日问候', message, motion: 'hop' }), true);
  assert.equal(f.bubble.shows.length, 1); assert.equal(f.bubble.shows[0].text, message);
  assert.equal(f.bubble.shows[0].durationMs, 8000); assert.equal(f.call('dialogue.hasBubble(performance.now())'), true);
  assert.equal(f.commands.at(-1).command, 'again'); assert.equal(f.commands.at(-1).motion, 'hop');
  assert.equal(time.options.notify({ message: '暂不覆盖上一条', motion: 'bow' }), false);
  f.call('dialogue.dismiss();hideBubble()');
  assert.equal(time.options.notify({ message: '到你设置的下班时间啦。', motion: 'bow' }), true);
  assert.equal(f.bubble.shows.at(-1).text, '到你设置的下班时间啦。'); assert.equal(f.commands.at(-1).motion, 'bow');
  assert.equal(f.external.length, 0); assert.equal(f.dialogs.length, 0);
});

test('日历互动不会替换已有用户气泡，也不推进既有对白冷却或动作', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.send('pet:say', 'hello');
  const previous = f.bubble.shows.at(-1), shows = f.bubble.shows.length, commands = f.commands.length;
  assert.ok(previous); assert.equal(f.call('dialogue.hasBubble(performance.now())'), true);
  const directAt = f.call('dialogue._lastDirectAt'), bubbleAt = f.call('dialogue._lastBubbleAt');
  for (const reminder of f.calendarReminders) {
    assert.equal(reminder.options.isSuppressed(), true);
    assert.equal(reminder.options.notify({ message: '这条应延后', motion: 'hop' }), false);
  }
  assert.equal(f.bubble.shows.length, shows); assert.equal(f.bubble.shows.at(-1).id, previous.id);
  assert.equal(f.bubble.shows.at(-1).text, previous.text); assert.equal(f.commands.length, commands);
  assert.equal(f.call('dialogue._lastDirectAt'), directAt); assert.equal(f.call('dialogue._lastBubbleAt'), bubbleAt);
});

test('关闭气泡、睡眠、锁屏、专注、隐藏或动作忙碌时日历互动延后，恢复后可正常显示', async t => {
  const scenarios = [
    ['气泡关闭', f => f.call("setCompanionSetting('bubblesEnabled',false)"), f => f.call("setCompanionSetting('bubblesEnabled',true)")],
    ['睡眠', f => f.send('pet:sleep-state', 'sleep'), f => f.send('pet:sleep-state', 'awake')],
    ['锁屏', f => f.powerMonitor.emit('lock-screen'), f => f.powerMonitor.emit('unlock-screen')],
    ['专注', f => f.pomodoro.change(true), f => f.pomodoro.change(false)],
    ['球球隐藏', f => f.pet.hide(), f => f.pet.showInactive()],
    ['动作忙碌', f => f.send('pet:motion-start', { token: 701, action: 'hop' }), f => f.call('stopMotion()')]
  ];
  for (const [label, suppress, restore] of scenarios) {
    const f = await fixture(); t.after(() => f.app.emit('before-quit')); suppress(f);
    const shows = f.bubble.shows.length, commands = f.commands.length;
    for (const reminder of f.calendarReminders) {
      assert.equal(reminder.options.isSuppressed(), true, label);
      assert.equal(reminder.options.notify({ message: '现在不要打扰', motion: 'hop' }), false, label);
    }
    assert.equal(f.bubble.shows.length, shows, label); assert.equal(f.commands.length, commands, label);
    restore(f);
    assert.equal(f.calendarReminders[0].options.isSuppressed(), false, label + '恢复');
    assert.equal(f.calendarReminders[0].options.notify({ message: '现在可以打个招呼啦', motion: 'hop' }), true, label + '恢复');
    assert.equal(f.bubble.shows.at(-1).text, '现在可以打个招呼啦');
  }
});

test('日历互动气泡显示失败时返回未投递，回滚对白占用并且不先播放动作', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const notify = f.calendarReminders[0].options.notify, show = f.bubble.show, commands = f.commands.length;
  f.bubble.show = () => { throw Error('synthetic bubble unavailable'); };
  assert.equal(notify({ message: '这次还没显示成功', motion: 'hop' }), false);
  assert.equal(f.call('dialogue.hasBubble(performance.now())'), false); assert.equal(f.commands.length, commands);
  f.bubble.show = show;
  assert.equal(notify({ message: '重试后显示成功', motion: 'hop' }), true);
  assert.equal(f.bubble.shows.at(-1).text, '重试后显示成功'); assert.equal(f.commands.at(-1).motion, 'hop');
});

test('清明一类温和节日问候只弹气泡，不触发欢快动作', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const commands = f.commands.length;
  assert.equal(f.calendarReminders[0].options.notify({ title: '清明节', message: '愿思念有所寄托，也记得照顾好自己。', motion: null }), true);
  assert.equal(f.bubble.shows.at(-1).text, '愿思念有所寄托，也记得照顾好自己。'); assert.equal(f.commands.length, commands);
});

test('显式日历预览只临时提升新气泡，隐藏后恢复原层级且不改变自动提醒', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit')); f.call('setAlwaysOnTop(false)');
  const win = f.bubble.getWindow(), focus = f.pet.focused;
  assert.equal(f.calendarReminders[0].options.notify({ message: '新的可见预览', motion: 'hop', preview: true }), true);
  assert.equal(win.topmost, true); assert.equal(win.relativeLevel, 1); assert.equal(win.movesToTop, 1); assert.equal(f.call('settings.alwaysOnTop'), false);
  assert.equal(f.pet.focused, focus); assert.equal(f.call('calendarPreviewBubble.id'), f.bubble.shows.at(-1).id);
  f.call('dialogue.dismiss();hideBubble()'); assert.equal(win.topmost, false); assert.equal(win.relativeLevel, 0); assert.equal(f.call('calendarPreviewBubble'), null);
  const moves = win.movesToTop;
  assert.equal(f.calendarReminders[1].options.notify({ message: '真正的定时提醒', motion: 'bow' }), true);
  assert.equal(win.topmost, false); assert.equal(win.movesToTop, moves, '自动提醒不继承预览临时置顶');
});

test('日历预览内部隐藏时恢复最新全局置顶选择，设置切换不让正在显示的预览掉层', async t => {
  for (const finalTopmost of [false, true]) {
    const f = await fixture(); t.after(() => f.app.emit('before-quit')); f.call('setAlwaysOnTop(false)');
    const win = f.bubble.getWindow();
    assert.equal(f.calendarReminders[0].options.notify({ message: '保持预览可见', preview: true }), true);
    f.call('setAlwaysOnTop(true)'); f.call(`setAlwaysOnTop(${finalTopmost})`);
    assert.equal(win.topmost, true); assert.equal(f.call('settings.alwaysOnTop'), finalTopmost);
    win.visible = false; win.emit('hide');
    assert.equal(win.topmost, finalTopmost); assert.equal(f.call('calendarPreviewBubble'), null);
    const moves = win.movesToTop; win.emit('show'); assert.equal(win.movesToTop, moves, '旧show不能重新提升气泡');
  }
});

test('迟到的旧hide不能降低仍可见的新预览，实际隐藏后才恢复原气泡层级', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit')); f.call('setAlwaysOnTop(false)');
  const win = f.bubble.getWindow();
  assert.equal(f.calendarReminders[0].options.notify({ message: '仍然显示的新预览', preview: true }), true);
  const id = f.bubble.shows.at(-1).id; win.emit('hide');
  assert.equal(win.topmost, true); assert.equal(win.relativeLevel, 1); assert.equal(f.call('calendarPreviewBubble.id'), id);
  win.visible = false; win.emit('hide');
  assert.equal(win.topmost, false); assert.equal(win.relativeLevel, 0); assert.equal(f.call('calendarPreviewBubble'), null);
});

test('用户新气泡替换预览时立即恢复层级，迟到原生事件不能抬升替代内容', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit')); f.call('setAlwaysOnTop(false)');
  const win = f.bubble.getWindow();
  assert.equal(f.calendarReminders[0].options.notify({ message: '即将被用户互动替换', preview: true }), true);
  const previous = f.bubble.shows.at(-1).id; f.send('pet:say', 'hello');
  assert.notEqual(f.bubble.shows.at(-1).id, previous); assert.equal(win.topmost, false); assert.equal(f.call('calendarPreviewBubble'), null);
  const moves = win.movesToTop; win.emit('show'); assert.equal(win.movesToTop, moves);
  const shown = f.bubble.shows.length, calls = win.topmostCalls.length;
  assert.equal(f.calendarReminders[1].options.notify({ message: '不得抬升已有气泡', preview: true }), false);
  assert.equal(f.bubble.shows.length, shown); assert.equal(win.topmostCalls.length, calls); assert.equal(win.movesToTop, moves);
});

test('显式预览在显示或提升层级失败时回滚，不播放动作且不遗留预览绑定', async t => {
  for (const failure of ['show', 'topmost', 'moveTop']) {
    const f = await fixture(); t.after(() => f.app.emit('before-quit')); f.call('setAlwaysOnTop(false)');
    const win = f.bubble.getWindow(), commands = f.commands.length;
    if (failure === 'show') f.bubble.show = () => { throw Error('synthetic preview show failure'); };
    if (failure === 'topmost') win.setAlwaysOnTop = function(value) { if (value) throw Error('synthetic preview layer failure'); this.topmost = value; };
    if (failure === 'moveTop') win.moveTop = () => { throw Error('synthetic preview order failure'); };
    assert.equal(f.calendarReminders[0].options.notify({ message: '失败不应消耗预览', motion: 'hop', preview: true }), false, failure);
    assert.equal(f.call('dialogue.hasBubble(performance.now())'), false, failure);
    assert.equal(f.call('calendarPreviewBubble'), null, failure); assert.equal(win.topmost, false, failure); assert.equal(f.commands.length, commands, failure);
  }
});

test('锁屏和退出都清理预览层级，旧窗口回调不能重新显示或提升气泡', async t => {
  for (const event of ['lock-screen', 'before-quit']) {
    const f = await fixture(); t.after(() => f.app.emit('before-quit')); f.call('setAlwaysOnTop(false)');
    const win = f.bubble.getWindow();
    assert.equal(f.calendarReminders[0].options.notify({ message: '即将结束的预览', preview: true }), true);
    if (event === 'lock-screen') f.powerMonitor.emit(event); else f.app.emit(event);
    assert.equal(f.call('calendarPreviewBubble'), null, event); assert.equal(win.topmost, false, event);
    const moves = win.movesToTop; win.emit('show'); assert.equal(win.movesToTop, moves, event);
  }
});

test('设置、定制、API 费用和关于窗口首次及复开均跟随当前球球，加载期间移动也生效', async () => {
  const f = await fixture();
  const primary = { x: 0, y: 24, width: 1440, height: 876 }, external = { x: 1440, y: 24, width: 1920, height: 1016 },
    left = { x: -1920, y: -300, width: 1920, height: 1040 };
  f.screen.getPrimaryDisplay = () => ({ id: 1, scaleFactor: 2, workArea: primary });
  f.screen.getDisplayMatching = rect => ({ id: rect.x < 0 ? 3 : rect.x >= 1440 ? 2 : 1,
    scaleFactor: rect.x < 0 ? 1.25 : rect.x >= 1440 ? 1 : 2,
    workArea: rect.x < 0 ? left : rect.x >= 1440 ? external : primary });
  const inside = (win, area) => {
    const b = win.getBounds();
    assert.ok(b.x >= area.x && b.y >= area.y && b.x + b.width <= area.x + area.width && b.y + b.height <= area.y + area.height);
  };
  for (const [open, variable] of [['openGlobalSettings', 'globalSettingsWindow'], ['openCustomization', 'customizationWindow'], ['openApiUsage', 'apiUsageWindow'], ['openAbout', 'aboutWindow']]) {
    f.pet.bounds = { x: 3260, y: 900, width: 80, height: 80 };
    f.call(`${open}()`);
    const win = f.call(variable); inside(win, external);
    f.pet.bounds = { x: -1800, y: -200, width: 80, height: 80 };
    win.emit('ready-to-show'); inside(win, left); assert.equal(win.isVisible(), true);
    const resized = { ...win.getBounds(), x: -900, y: 100 };
    if (win.options.resizable !== false) { resized.width += 40; resized.height += 20; }
    win.setBounds(resized); win.hide();
    f.pet.bounds = { x: 100, y: 100, width: 80, height: 80 };
    f.call(`${open}()`); assert.equal(f.call(variable), win); inside(win, primary);
    assert.equal(win.getBounds().width, resized.width); assert.equal(win.getBounds().height, resized.height);
    assert.equal(win.isVisible(), true); assert.equal(win.focused, true);
    const openedBounds = win.getBounds();
    f.pet.bounds.x = 300;
    assert.deepEqual(win.getBounds(), openedBounds, '窗口打开后仍由用户摆放');
    win.setBounds({ ...openedBounds, x: 100, y: 32 });
    f.call(`${open}()`);
    if (open === 'openAbout') assert.deepEqual(win.getBounds(), { ...openedBounds, x: 100, y: 32 }, '可见关于窗口保留用户摆放位置');
    else assert.notDeepEqual(win.getBounds(), { ...openedBounds, x: 100, y: 32 }, '同屏再次打开也随球球重新定位');
  }
});

test('番茄钟保存失败和 ZCode 任务提示归属当前球球窗口，不创建无主系统对话框', async t => {
  const { createZcodeLink } = require('../lib/zcode-link');
  let zcodeOptions;
  const f = await fixture({ zcodeLinkFactory: options => {
    zcodeOptions = options; return createZcodeLink(options);
  }, consent: async () => ({ response: 1 }) });
  t.after(() => f.app.emit('before-quit'));
  f.pet.bounds = { x: -1800, y: -200, width: 80, height: 80 };
  f.pomodoro.close = () => ({ ok: false });
  assert.equal(f.call('savePomodoroForQuit()'), false);
  assert.equal(f.dialogs.at(-1)[0], f.pet);
  assert.equal(f.dialogs.at(-1)[1].title, '番茄钟尚未保存');
  f.pomodoro.close = () => ({ ok: true });
  // Keep the task fallback deterministic and never launch an external application.
  f.call(`globalThis.originalRequire = require; require = name => name === './lib/zcode-tasks'
    ? { openZcodeTask: async () => ({ opened: false }) } : originalRequire(name)`);
  await zcodeOptions.openTask('fixture-task');
  assert.equal(f.dialogs.at(-1)[0], f.pet);
  assert.equal(f.dialogs.at(-1)[1].title, 'ZCode 任务');
  assert.equal(f.external.length, 0);
});

test('定制页原生显隐通知覆盖锁屏缺失 hide 事件、最小化及加载期间锁屏', async () => {
  const f = await fixture();
  f.call('openCustomization()');
  const editor = f.call('customizationWindow');
  const visible = () => editor.messages.filter(({ channel }) => channel === 'pet:customization-visible').at(-1)?.packet;
  editor.emit('ready-to-show');
  assert.equal(visible(), true);
  editor.focused = false;
  editor.hide = () => { editor.visible = false; }; // 原生可能不发 hide，锁屏仍须先通知停止。
  f.powerMonitor.emit('lock-screen');
  assert.equal(editor.isVisible(), false);
  assert.equal(visible(), false);
  f.powerMonitor.emit('unlock-screen');
  assert.equal(editor.isVisible(), false, '解锁不自动重开定制页');
  f.call('openCustomization()');
  assert.equal(visible(), true);
  editor.minimized = true; editor.emit('minimize');
  assert.equal(visible(), false);
  editor.minimized = false; editor.emit('restore');
  assert.equal(visible(), true);
  editor.close();
  f.call('openCustomization()');
  const loading = f.call('customizationWindow');
  f.powerMonitor.emit('lock-screen');
  loading.emit('ready-to-show');
  assert.equal(loading.isVisible(), false);
  assert.equal(loading.messages.filter(({ channel }) => channel === 'pet:customization-visible').at(-1).packet, false);
});

test('再次打开已有应用会恢复隐藏或贴边的球球，锁屏和退出时保持隐藏', async () => {
  const f = await fixture();
  f.call('hidePet()');
  assert.equal(f.pet.isVisible(), false);
  f.app.emit('activate');
  assert.equal(f.pet.isVisible(), true);
  f.call("edgeTuck.dock('left')");
  f.app.emit('activate');
  assert.equal(f.call('edgeTuck.getPresentation().mode'), 'free');
  f.powerMonitor.emit('lock-screen');
  f.pet.hide();
  f.app.emit('activate');
  assert.equal(f.pet.isVisible(), false);
  f.powerMonitor.emit('unlock-screen');
  f.app.emit('before-quit');
  f.pet.hide();
  f.app.emit('activate');
  assert.equal(f.pet.isVisible(), false);
});

test('尺寸写入失败保留当前设置、窗口与贴边状态，不广播未保存尺寸', async () => {
  for (const side of [null, 'right']) {
    const f = await fixture({ saveError: Error('SIZE_WRITE_FAILURE') });
    f.call('openCustomization()');
    const editor = f.call('customizationWindow');
    if (side) f.call(`edgeTuck.dock('${side}')`);
    const before = {
      settings: f.call('JSON.stringify(settings)'), bounds: f.pet.getBounds(),
      presentation: f.call('JSON.stringify(edgeTuck.getPresentation())'), menus: f.trayMenus.length,
      broadcasts: f.pet.messages.filter(message => message.channel === 'pet:settings').length
    };
    assert.throws(() => f.call("setPetSize('small')"), /SIZE_WRITE_FAILURE/);
    assert.equal(f.call('JSON.stringify(settings)'), before.settings);
    assert.deepEqual(f.pet.getBounds(), before.bounds);
    assert.equal(f.call('JSON.stringify(edgeTuck.getPresentation())'), before.presentation);
    assert.equal(f.trayMenus.length, before.menus);
    assert.equal(f.pet.messages.filter(message => message.channel === 'pet:settings').length, before.broadcasts);
    assert.equal(editor.messages.filter(message => message.channel === 'pet:size').length, 0);
    assert.equal(f.saved.length, 0);
  }
});

test('六档尺寸成功各写一次，保存位置与自由及左右贴边实际窗口一致', async () => {
  const { SIZES } = require('../lib/window-placement');
  for (const side of [null, 'left', 'right']) {
    const f = await fixture();
    f.call('openCustomization()');
    const editor = f.call('customizationWindow');
    if (side) f.call(`edgeTuck.dock('${side}')`);
    for (const [name, size] of Object.entries(SIZES)) {
      const count = f.saved.length;
      f.call(`setPetSize('${name}')`);
      const actual = f.pet.getBounds(), saved = f.saved.at(-1);
      assert.equal(f.saved.length, count + 1, '只执行一次尺寸持久化');
      assert.equal(saved.size, name); assert.equal(actual.width, size.width); assert.equal(actual.height, size.height);
      assert.deepEqual({ x: saved.x, y: saved.y }, { x: actual.x, y: actual.y });
      const area = f.screen.getDisplayMatching(actual).workArea;
      if (side) assert.equal(actual.x, side === 'left' ? area.x : area.x + area.width - size.width);
      assert.equal(f.pet.messages.filter(message => message.channel === 'pet:settings').at(-1).packet.size, name);
      assert.equal(editor.messages.filter(message => message.channel === 'pet:size').at(-1).packet, name);
    }
  }
});

test('所有 Codex 详情打开与关闭均触发额度卡避让和恢复，不依赖置顶层级', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  assert.equal(f.quotaLabel.options.getSuppressed(), false);
  for (const action of ['tasks', 'results', 'trend', 'opportunities', 'credits']) {
    const before = f.quotaLabel.moves;
    assert.equal(f.call(`openCodexDetails('${action}', 10080)`), true);
    assert.equal(f.quotaLabel.options.getSuppressed(), true);
    assert(f.quotaLabel.moves>=before+1, `${action} 请求打开时立即避让`);
    f.call('syncQuotaLabel(codexCompanion.getSnapshot())');
    assert.equal(f.quotaLabel.options.getSuppressed(), true, '额度刷新不取消避让');
    f.call('codexDetails.close()');await flush();
    assert.equal(f.quotaLabel.options.getSuppressed(), false);
    assert(f.quotaLabel.moves>=before+2, `${action} 关闭后恢复`);
  }
  f.app.emit('before-quit');
});

test('零窗口位移动作和对白不阻塞450ms快捷；真实位移动作仍安全阻塞', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  const center = () => { const b = f.pet.getBounds(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  f.screen.getCursorScreenPoint = center;
  const Interaction = require('../lib/interaction-motion'), Companion = require('../lib/companion-motion');
  for (const action of ['jelly', 'bow', 'spin', 'dizzy', 'turn', 'land']) {
    const motion = Companion.getMotion(action) || Interaction.getMotion(action);
    for (let ms = 0; ms <= motion.durationMs; ms += 16) {
      const frame = Companion.getMotion(action) ? Companion.sample(action, ms) : Interaction.sampleMotion(action, ms);
      assert.deepEqual(frame.window, { x: 0, y: 0 }, action + ' is stationary through its whole timeline');
    }
    f.call('shortcutWindow.close({ immediate: true }); stopMotion(); shortcutWindow.sampleCursor({ x: -10000, y: -10000 })');
    f.send('pet:motion-start', { token: 1, action });
    f.call('shortcutWindow.sampleCursor(screen.getCursorScreenPoint())');
    t.mock.timers.tick(449); assert.equal(f.call('shortcutWindow.isOpen()'), false);
    t.mock.timers.tick(1); await flush();
    assert.equal(f.call('shortcutWindow.isOpen()'), true, action + ' need not finish before shortcuts');
    assert.equal(f.call('hostMotion.action'), action, 'opening does not cancel the stationary expression');
  }
  for (const action of ['hop', 'sway', 'peek', 'nuzzle', 'stretch']) {
    f.call('shortcutWindow.close({ immediate: true }); stopMotion(); shortcutWindow.sampleCursor({ x: -10000, y: -10000 })');
    f.send('pet:motion-start', { token: 2, action });
    f.call('shortcutWindow.sampleCursor(screen.getCursorScreenPoint())');
    t.mock.timers.tick(500); await flush();
    assert.equal(f.call('shortcutWindow.isOpen()'), false, action + ' still protects a moving anchor');
  }
});

test('快捷面板至收起动效结束隐藏额度与守护入口，刷新不复活，按原条件恢复', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, bubblesEnabled: false });
  t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  f.call('edgeNotice = { tick(state) { globalThis.shortcutEdgeQuotaState = state; }, reset() {} }');
  f.call('settings.openaiApiAlwaysVisible = true; syncApiUsageLabel()');
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000,
    windows: [{ id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 42, resetsAt: 1800003600000 }] });
  assert.equal(f.quotaLabel.visible, true);
  f.call("edgeTuck.dock('left')");
  const shows = f.quotaLabel.shows.length;
  f.call('openShortcuts()'); await flush();
  assert.equal(f.call('edgeTuck.getPresentation().mode'), 'peeked', 'opening re-enters presentation sync from the tucked pet');
  assert.equal(f.quotaLabel.shows.length, shows, 'edge expansion cannot briefly reshow the card');
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.quotaLabel.options.getSuppressed(), true, 'native pending quota presentation and its guard role remain suppressed');
  assert.equal(f.call('canShowQuotaGuard()'), false);
  assert.equal(f.call('openQuotaGuard()'), false);
  assert.equal(f.call('shortcutEdgeQuotaState.quotaEnabled'), false);
  assert.equal(f.apiLabel.visible, false, 'the API card also stays clear of the shortcut items');
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000001,
    windows: [{ id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 37, resetsAt: 1800003600000 }] });
  assert.equal(f.quotaLabel.visible, false, 'background refresh cannot reshow quota while shortcuts are presenting');
  f.call('shortcutWindow.close()');
  assert.equal(f.call('shortcutWindow.isOpen()'), false);
  t.mock.timers.tick(179); f.call('syncQuotaLabel(codexCompanion.getSnapshot())');
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.apiLabel.visible, false, 'the closing animation still owns the screen');
  assert.equal(f.call('canShowQuotaGuard()'), false);
  t.mock.timers.tick(1);await flush();
  assert.equal(f.quotaLabel.visible, true);
  assert.equal(f.apiLabel.visible, true, 'API restores only after the shortcut presentation ends');
  assert.equal(f.quotaLabel.shows.at(-1).items[0].remaining, 37, 'restore uses the latest quota, not a cached card');
  assert.equal(f.quotaLabel.options.getSuppressed(), false);
  assert.equal(f.call('canShowQuotaGuard()'), true);
  assert.equal(f.call('shortcutEdgeQuotaState.quotaEnabled'), true);
  assert.equal(f.call("shortcutRegistrar.apply({ ...shortcutRegistrar.getConfig(), shape: 'list' }, () => true).ok"), true);
  f.call('openShortcuts()');
  assert.equal(f.call('shortcutWindow.getState().view'), 'list');
  assert.equal(f.quotaLabel.visible, false);
  const menu = f.call('menuTemplate()'), pomodoroIndex = menu.findIndex(item => item.id === 'pomodoro-open');
  assert.equal(menu.some(item => item.id === 'shortcut-open'), false);
  assert.equal(menu[pomodoroIndex - 1].id, 'shortcut-settings');
  assert.equal(menu[pomodoroIndex - 1].label, '快捷键设置');
  menu[pomodoroIndex - 1].click();
  assert.equal(f.call('globalSettingsInitialView'), 'shortcuts');
  assert.ok(f.call('globalSettingsWindow'));
  f.call('openShortcuts(true)');
  assert.equal(f.call('shortcutWindow.getState().view'), 'settings');
  f.call("setCodexPreference('codexQuotaAlwaysVisible', false); shortcutWindow.close()");
  t.mock.timers.tick(180);
  assert.equal(f.quotaLabel.visible, false, 'closing must respect quota being disabled while shortcuts were open');
  assert.equal(f.call('shortcutEdgeQuotaState.quotaEnabled'), false);
});

test('API card stays hidden through shortcut refresh and close, respects off/chat/lock on restore', async t => {
  t.mock.timers.enable({ apis:['setTimeout'] });
  for(const connected of [false,true]) {
    const f=await fixture();t.after(()=>f.app.emit('before-quit'));
    const load=f.windowClass.prototype.loadFile;
    f.windowClass.prototype.loadFile=function(file){return file.endsWith('/shortcuts.html')?Promise.resolve():load.call(this,file);};
    f.apiUsage.state={connected,busy:false,report:null,config:{}};
    f.call('settings.openaiApiAlwaysVisible=true;syncApiUsageLabel()');assert.equal(f.apiLabel.visible,true);
    f.call('openShortcuts()');await flush();assert.equal(f.apiLabel.visible,false);
    f.apiUsage.change({...f.apiUsage.state,busy:true});assert.equal(f.apiLabel.visible,false,'refresh cannot revive the label');
    f.call('shortcutWindow.close()');t.mock.timers.tick(179);f.call('syncApiUsageLabel()');assert.equal(f.apiLabel.visible,false);
    t.mock.timers.tick(1);await flush();assert.equal(f.apiLabel.visible,true);
    f.call('openShortcuts()');await flush();menuItem(f,'openai-api-visible').click({checked:false});f.call('shortcutWindow.close()');t.mock.timers.tick(180);
    assert.equal(f.apiLabel.visible,false,'disabled during shortcut presentation stays off');
    f.call('settings.openaiApiAlwaysVisible=true;openShortcuts()');await flush();f.powerMonitor.emit('lock-screen');
    assert.equal(f.apiLabel.visible,false);f.powerMonitor.emit('unlock-screen');await flush();assert.equal(f.apiLabel.visible,true);
    f.call('openShortcuts()');await flush();menuItem(f,'chat-open').click();t.mock.timers.tick(180);assert.equal(f.apiLabel.visible,false,'chat suppression survives shortcut closing');
  }
});

test('快捷设置与面板只收起外置额度卡，保留所有球体额度外观直到关闭结束', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000, windows: [
    { id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 74, resetsAt: 1800018000000 }
  ] });
  const effect = () => f.pet.messages.filter(item => item.channel === 'pet:quota-display').at(-1).packet;
  for (const style of ['pool', 'ring', 'duo', 'split', 'stages']) {
    f.call(`settings.quotaDisplay=QuotaDisplay.normalize({style:'${style}',showNumbers:true});syncQuotaLabel()`);
    for (const settings of [false, true]) {
      f.call(`openShortcuts(${settings})`); await flush();
      assert.equal(f.quotaLabel.visible, false);
      assert.equal(effect().config.style, style); assert.equal(effect().visible, true);
      f.call('syncQuotaLabel();shortcutWindow.close()'); t.mock.timers.tick(179);
      assert.equal(effect().visible, true, 'closing does not restore the base body');
      t.mock.timers.tick(1); assert.equal(effect().visible, true);
    }
  }
  f.call('powerMonitor.emit("lock-screen")');
  assert.equal(effect().visible, false, 'lock still removes quota effects');
});

test('设置与装扮保留额度卡实时预览，后台刷新与设置内调序立即生效',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:['codex','api']});t.after(()=>f.app.emit('before-quit'));
 f.call('settings.openaiApiAlwaysVisible=true;syncApiUsageLabel()');assert.equal(f.apiLabel.visible,true);
 f.call('openGlobalSettings()');const win=f.call('globalSettingsWindow');win.emit('ready-to-show');assert.equal(f.apiLabel.visible,true,'settings opening must preserve preview');
 f.apiUsage.change({connected:false,busy:false,report:null,config:{}});f.call('syncQuotaLabel()');assert.equal(f.apiLabel.visible,true,'refresh preserves the card while settings is open');assert.equal(f.pet.isVisible(),true);
 const result=await f.invoke('pet:global-quota-cards-save',{order:['api','codex','weather','zcode','workbuddy','balance'],pinned:['api','codex']},win.webContents);
 assert.equal(result.ok,true);assert.equal(result.config.order[0],'api');assert.equal(f.call('quotaCardGroup.getState().visible[0]'),'api','real settings IPC immediately updates presentation order');assert.equal(f.apiLabel.visible,true);
 f.call('globalSettingsWindow.hide();openCustomization()');await flush();assert.equal(f.apiLabel.visible,true,'outfit window also permits preview');
 f.call('settings.openaiApiAlwaysVisible=false;syncApiUsageLabel();customizationWindow.hide()');await new Promise(r=>setTimeout(r,5));assert.equal(f.apiLabel.visible,false,'disabled card remains disabled after the window closes');
});

test('关于首次加载被屏锁放弃显示后不会永久占有额度阻塞，解锁按当前配置恢复',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 f.call('settings.openaiApiAlwaysVisible=true;syncApiUsageLabel();openAbout()');assert.equal(f.apiLabel.visible,false);
 f.powerMonitor.emit('lock-screen');await flush();assert.equal(f.call('aboutWindow.isVisible()'),false);assert.equal(f.apiLabel.visible,false);
 f.powerMonitor.emit('unlock-screen');await flush();assert.equal(f.call('quotaPopups.isBlocked()'),false);assert.equal(f.apiLabel.visible,true);
});

test('三来源守护战立即隐藏API所有连接态及天气，刷新不复显并按偏好恢复', async t => {
  for (const source of ['codex', 'zcode', 'workbuddy']) {
    const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true});t.after(()=>f.app.emit('before-quit'));
    f.connections[0].callbacks.onQuota({updatedAt:1800000000000,windows:[{id:'codex:primary',label:'Codex',windowMinutes:300,remaining:42,resetsAt:1800003600000}]});await flush();
    const zcodeNow=Date.now();
    f.call(`settings.openaiApiAlwaysVisible=true;settings.workbuddyEnabled=true;settings.workbuddyQuotaAlwaysVisible=true;settings.zcodeEnabled=true;settings.zcodeQuotaAlwaysVisible=true;
      zcodeLink.isEnabled=()=>true;zcodeLink.isCardAvailable=()=>true;zcodeLink.getSnapshot=()=>({enabled:true,quota:{state:'connected',stale:false,updatedAt:${zcodeNow},windows:[{id:'zcode:test',label:'ZCode',remaining:80,windowMinutes:300,periodStart:${zcodeNow-1000},resetsAt:${zcodeNow+300000}}]}});`);
    f.weather.setEnabled(true);
    const reposition=f.weather.reposition.bind(f.weather);
    f.weather.reposition=()=>{reposition();f.weather.visible=f.weather.enabled&&f.weather.cardVisible&&!f.weather.options.getSuppressed();};
    for(const apiState of [{connected:false,busy:false,report:null},{connected:true,busy:true,report:null},{connected:true,busy:false,report:{updatedAt:1800000000000}}]) {
      f.apiUsage.change({...apiState,config:{}});f.weather.reposition();assert.equal(f.apiLabel.visible,true,source+' API visible before game');assert.equal(f.weather.visible,true);
      const layouts=f.weather.repositions;
      assert.equal(f.call(`openQuotaGuard('${source}')`),true,source+' opens actual guard controller');
      assert.equal(f.call('quotaGuard.isVisible()'),true,'synchronizing cards cannot close the game');
      assert.equal(f.apiLabel.visible,false,source+' hides even unconnected API immediately');
      assert(f.weather.repositions>layouts,'guard visibility immediately repositions weather');assert.equal(f.weather.visible,false);
      for(let i=0;i<3;i++){f.apiUsage.change({...apiState,config:{}});f.call('syncApiUsageLabel()');f.weather.reposition();assert.equal(f.apiLabel.visible,false,'poll/update must not reshow API');assert.equal(f.weather.visible,false);assert.equal(f.call('quotaGuard.isVisible()'),true);}
      assert.equal(f.quotaLabel.options.getSuppressed(),true,'Codex remains suppressed by the same guard');
      f.call('quotaGuard.close()');await flush();assert.equal(f.apiLabel.visible,true,'configured API restored on close');assert.equal(f.weather.visible,true,'configured weather restored on close');
    }
    assert.equal(f.call(`openQuotaGuard('${source}')`),true);f.call('settings.openaiApiAlwaysVisible=false');f.weather.setCardVisible(false);f.call('quotaGuard.close()');
    assert.equal(f.apiLabel.visible,false,'disabled API stays hidden after close');assert.equal(f.weather.visible,false,'hidden weather stays hidden after close');
  }
});

test('守护战单独天气卡不依赖收纳条变化也即时重排且关闭恢复', async t=>{
  const f=await fixture({quotaCardPinned:['weather']});t.after(()=>f.app.emit('before-quit'));
  f.call("settings.codexEnabled=true;settings.codexQuotaAlwaysVisible=true;settings.quotaDisplay={style:'ring',showNumbers:false};settings.openaiApiAlwaysVisible=false;settings.apiBalanceEnabled=false;settings.zcodeEnabled=false;settings.workbuddyEnabled=false");f.weather.setEnabled(true);
  const reposition=f.weather.reposition.bind(f.weather);f.weather.reposition=()=>{reposition();f.weather.visible=f.weather.enabled&&f.weather.cardVisible&&!f.weather.options.getSuppressed();};f.weather.reposition();
  assert.deepEqual(Array.from(f.call('quotaCardGroupInput().eligible')),['weather']);assert.equal(f.call('quotaCardGroup.getState().bar'),false);assert.equal(f.weather.visible,true);
  // A body-only quota style contributes no floating quota card. Exercise the
  // real visibility callback with an in-memory game model and only weather eligible.
  assert.equal(f.call("quotaGuard.open({state:'ready',items:[],practice:true})"),true);assert.equal(f.weather.visible,false);
  f.call('quotaGuard.close()');await flush();assert.equal(f.weather.visible,true);assert.equal(f.call('quotaCardGroup.getState().bar'),false);
});

test('守护战转快捷面板不短暂重显原生额度卡，打开被拒时恢复原显示规则', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, nativeQuotaLabel: true });
  t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000,
    windows: [{ id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 42, resetsAt: 1800003600000 }] });
  await flush();
  const label = f.quotaLabel.getWindow();
  assert.equal(label.isVisible(), true);
  const show = t.mock.method(label, 'showInactive');
  queueCodexCompletion(f);
  assert.ok(f.call('codexCompanion.getSnapshot().currentAlert'), 'stopMotion must exercise a real dismiss → onChange quota refresh');
  for (const view of ['floating', 'list', 'settings']) {
    assert.equal(f.call(`shortcutRegistrar.apply({ ...shortcutRegistrar.getConfig(), shape: '${view === 'settings' ? 'floating' : view}' }, () => true).ok`), true);
    assert.equal(f.call('openQuotaGuard()'), true);
    f.call('quotaGuard.getWindow()').webContents.emit('did-finish-load');
    assert.equal(label.isVisible(), false);
    const shows = show.mock.callCount();
    f.call(`openShortcuts(${view === 'settings'})`); await flush();
    assert.equal(show.mock.callCount(), shows, `${view}: guard close and motion cleanup must not call native quota show`);
    assert.equal(f.call('quotaGuard.isVisible()'), false);
    assert.equal(f.call('shortcutWindow.getState().view'), view);
    assert.equal(label.isVisible(), false);
    assert.equal(f.call('codexCompanion.getSnapshot().currentAlert'), null);
    f.call('shortcutWindow.close()'); t.mock.timers.tick(180);await flush();
    assert.equal(label.isVisible(), true);
  }
  assert.equal(f.call('openQuotaGuard()'), true);
  f.call('dragState = { moved: true }; openShortcuts()');
  assert.equal(f.call('shortcutWindow.isPresenting()'), false);
  assert.equal(f.call('quotaGuard.isVisible()'), false);
  await flush();assert.equal(label.isVisible(), true, 'a rejected open cannot leave a normally enabled quota card hidden');
  f.call('dragState = null');
});

test('迟到或已销毁窗口的 focus 通知不关闭快捷面板，真实其他窗口聚焦仍收起', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture();
  t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  const other = new f.windowClass({ width: 400, height: 400, title: '番茄钟' });
  other.showInactive();
  f.call('openShortcuts()'); await flush();
  const quick = f.call('shortcutWindow.getWindow()');
  assert.equal(quick.isFocused(), true);
  assert.equal(f.call('shortcutWindow.getState().focus'), false, 'the one-shot focus request is already consumed');
  f.app.emit('browser-window-focus', {}, other);
  assert.equal(f.call('shortcutWindow.isOpen()'), true, 'a late notification from a visible but unfocused window must be ignored');
  other.destroyed = true; other.focused = true;
  f.app.emit('browser-window-focus', {}, other);
  assert.equal(f.call('shortcutWindow.isOpen()'), true, 'a destroyed window cannot own focus');
  other.destroyed = false; other.focused = true; quick.focused = false;
  f.app.emit('browser-window-focus', {}, other);
  assert.equal(f.call('shortcutWindow.isOpen()'), false, 'genuine focus on another App window must still close the panel');
  t.mock.timers.tick(180);
  assert.equal(quick.isVisible(), false);
});

test('三种快捷面板展开到收起全程隐藏互动对白，关闭后只响应新事件不重播', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const view of ['floating', 'list', 'settings']) {
    const f = await fixture({ codexEnabled: true });
    t.after(() => f.app.emit('before-quit'));
    const loadFile = f.windowClass.prototype.loadFile;
    f.windowClass.prototype.loadFile = function (file) {
      return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
    };
    const generation = f.call('codexCompanion.getSnapshot().generation');
    f.send('pet:codex-availability', { generation, available: true });
    assert.ok(f.call("showDialogue('hello')"));
    assert.equal(f.bubble.getWindow().isVisible(), true);
    const shows = f.bubble.shows.length;
    const directAt = f.call('dialogue._lastDirectAt'), bubbleAt = f.call('dialogue._lastBubbleAt');
    assert.equal(f.call(`shortcutRegistrar.apply({ ...shortcutRegistrar.getConfig(), shape: '${view === 'settings' ? 'floating' : view}' }, () => true).ok`), true);
    // Hover also opens through the controller directly, bypassing openShortcuts.
    f.call(`shortcutWindow.open({ focus: false, settings: ${view === 'settings'} })`); await flush();
    assert.equal(f.call('shortcutWindow.getState().view'), view);
    assert.equal(f.bubble.getWindow().isVisible(), false, `${view}: existing greeting closes before cards appear`);
    assert.equal(f.call('dialogue.hasBubble(performance.now())'), false);
    for (const event of ['hello', 'pet', 'play', 'thought', 'work']) assert.equal(f.call(`showDialogue('${event}')`), null);
    f.send('pet:say', 'wake');
    assert.equal(f.bubble.shows.length, shows, 'approaching or clicking cards cannot open a new greeting');
    assert.equal(f.call("showUpdateBubble({ latestVersion: '9.9.9' })"), false);
    assert.equal(f.call("showBubble({ id: 'late', text: '迟到提示', actions: [], durationMs: 4000 })"), false);
    assert.equal(f.call('canPresentCodex()'), false);
    assert.equal(f.call('dialogue._lastDirectAt'), directAt);
    assert.equal(f.call('dialogue._lastBubbleAt'), bubbleAt);
    assert.equal(f.bubble.shows.length, shows);
    assert.equal(f.pomodoroWindows.options.isSuppressed(), false, 'independent Pomodoro windows remain available');
    assert.equal(f.pomodoro.options.canEncourage(), true, 'independent Pomodoro encouragement keeps its normal rule');
    f.call('shortcutWindow.close()'); t.mock.timers.tick(179);
    assert.equal(f.call("showDialogue('welcome')"), null, 'collapse animation still owns the presentation');
    assert.equal(f.call("showBubble({ id: 'closing', text: '收起中', actions: [], durationMs: 4000 })"), false);
    t.mock.timers.tick(1);
    assert.equal(f.bubble.shows.length, shows, 'closing does not replay greetings');
    assert.equal(f.call('dialogue.hasBubble(performance.now())'), false);
    assert.ok(f.call("showDialogue('welcome')"), 'a fresh later event can show normally');
    assert.equal(f.call('settings.bubblesEnabled'), true);
    f.call("openShortcutAction('chat')");
    assert.equal(f.chatWindow.isVisible(), true, 'the actual chat window still opens');
  }
});

test('快捷面板取消旧 Codex 待确认提示，关闭后迟到确认也不补播', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture({ codexEnabled: true });
  t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  const ack = queueCodexCompletion(f), shows = f.bubble.shows.length;
  f.call('shortcutWindow.open({ focus: false })'); await flush();
  assert.equal(f.call('codexCompanion.getSnapshot().currentAlert'), null);
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.bubble.shows.length, shows);
  f.call('shortcutWindow.close()'); t.mock.timers.tick(180);
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.bubble.shows.length, shows);
  assert.equal(f.call('hostMotion'), null);
});

test('快捷面板同步清除贴边悄悄话，展开期间不会重新触发', async t => {
  const f = await fixture();
  t.after(() => f.app.emit('before-quit'));
  const loadFile = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function (file) {
    return file.endsWith('/shortcuts.html') ? Promise.resolve() : loadFile.call(this, file);
  };
  f.call("dockPet('left'); edgeNoticeNow = () => 0; tickEdgeNotice(true); edgeNoticeNow = () => 90000; tickEdgeNotice(true)");
  assert.equal(f.edgeNoticeWindow.visible, true);
  assert.equal(f.edgeNoticeWindow.shows.at(-1).kind, 'text');
  const shows = f.edgeNoticeWindow.shows.length;
  f.call('openShortcuts()'); await flush();
  assert.equal(f.edgeNoticeWindow.visible, false);
  assert.equal(f.edgeNoticeWindow.shows.length, shows, 'pin expansion cannot briefly re-show an edge greeting');
  f.call('edgeNoticeNow = () => 1000000; tickEdgeNotice(true)');
  assert.equal(f.edgeNoticeWindow.visible, false);
  assert.equal(f.edgeNoticeWindow.shows.length, shows);
});

test('快捷按钮和全局绑定共用便签待办启动偏好，两种形态均保留番茄计时', async () => {
  const f = await fixture();
  f.call("shortcutWindow.action('note'); shortcutWindow.action('todo')");
  assert.deepEqual(f.notes.opens.map(value => ({ ...value })), [{ tab: 'note' }, { tab: 'todo' }], '旧配置默认打开各自面板');
  const timer = f.pomodoro.state = { status: 'focus', deadline: 1800001500000, quiet: true };
  for (const shape of ['floating', 'list']) for (const noteBehavior of ['panel', 'create']) for (const todoBehavior of ['panel', 'create']) {
    const next = { shape, noteBehavior, todoBehavior, note: 'Alt+N', todo: 'Alt+T' };
    assert.equal(f.call(`shortcutRegistrar.apply({ ...shortcutRegistrar.getConfig(), ...${JSON.stringify(next)} }, () => {}).ok`), true);
    f.notes.opens.length = 0;
    f.call("shortcutWindow.action('note'); shortcutWindow.action('todo')");
    f.pressShortcut('Alt+N'); f.pressShortcut('Alt+T');
    const expected = [{ tab: 'note', ...(noteBehavior === 'create' ? { create: true } : {}) },
      { tab: 'todo', ...(todoBehavior === 'create' ? { create: true } : {}) }];
    assert.deepEqual(f.notes.opens.map(value => ({ ...value })), [...expected, ...expected], JSON.stringify(next));
    assert.equal(f.pomodoro.state, timer);
    assert.equal(f.pomodoroWindows.opens, 0);
  }
  f.powerMonitor.emit('lock-screen');
  const count = f.notes.opens.length;
  f.call("shortcutWindow.action('note'); shortcutWindow.action('todo')");
  f.pressShortcut('Alt+N'); f.pressShortcut('Alt+T');
  assert.equal(f.notes.opens.length, count, '锁屏仍阻止快捷打开');
  f.app.emit('before-quit');
});

test('便签待办入口、独立存储、锁屏暂停与成功完成反馈接入主进程', async () => {
  const f = await fixture({ argv: ['--notes-preview'] });
  assert.equal(f.notes.options.filePath, '/fixture/notes-todos.json');
  assert.deepEqual(f.notes.options.getPetBounds(), f.pet.getBounds());
  assert.equal(f.notes.options.getDefaultTab(), 'note');
  assert.equal(f.notes.opens.length, 1, '候选预览参数自动打开主面板');
  menuItem(f, 'notes-open').click();
  menuItem(f, 'notes-new').click();
  assert.equal(f.notes.opens.length, 3);
  assert.equal(f.notes.opens.at(-1).tab, 'note');
  assert.equal(f.notes.opens.at(-1).create, true);
  menuItem(f, 'notes-todo-new').click();
  assert.equal(f.notes.opens.length, 4);
  assert.equal(f.notes.opens.at(-1).tab, 'todo');
  assert.equal(f.notes.opens.at(-1).create, true);
  f.notes.options.onComplete();
  assert.equal(f.commands.at(-1).command, 'again');
  assert.equal(f.commands.at(-1).motion, 'hop');
  f.powerMonitor.emit('lock-screen');
  assert.equal(f.notes.pauses, 1);
  const commands = f.commands.length;
  f.notes.options.onComplete();
  assert.equal(f.commands.length, commands, '锁屏不播放反馈');
  f.powerMonitor.emit('unlock-screen');
  assert.equal(f.notes.resumes, 1);
  f.app.emit('before-quit');
  assert.equal(f.notes.closes, 1);
});

test('便签拒绝关闭时保留整个 App，保存确认后才进入原有退出清理', async () => {
  const f = await fixture();
  f.notes.windows.panel = {};
  f.notes.closeAllowed = false;
  let prevented = 0;
  f.app.emit('before-quit', { preventDefault() { prevented++; } });
  await flush();
  assert.equal(prevented, 1);
  assert.equal(f.call('isQuitting'), false);
  assert.equal(f.chat.closes, 0);
  assert.equal(f.activity.stops, 0);
  assert.equal(f.app.quitCalls, 0);
  f.notes.closeAllowed = true;
  f.app.emit('before-quit', { preventDefault() { prevented++; } });
  await flush();
  assert.equal(f.chat.closes, 0, '便签保存完成仍等待取消的原生事件结束');
  f.advanceTo(0);
  assert.equal(f.app.quitCalls, 1);
  f.app.emit('before-quit', { preventDefault() { assert.fail('已经保存，不再拦截退出'); } });
  assert.equal(f.notes.closes, 2);
  assert.equal(f.chat.closes, 1);
  assert.equal(f.call('isQuitting'), true);
});

test('没有便签窗口时，待启用提醒仍经过退出确认，取消不拆除其他功能', async () => {
  const f = await fixture();
  f.notes.todos.push({ completed: false, deletedAt: null, reminderState: 'pending' });
  f.notes.closeAllowed = false;
  f.app.emit('before-quit', { preventDefault() {} });
  await flush();
  assert.equal(f.notes.closes, 1);
  assert.equal(f.chat.closes, 0);
  assert.equal(f.call('isQuitting'), false);
});

test('靠边额度胶囊沿用最新真实主周期，关闭、锁屏及重载立即撤回', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, bubblesEnabled: false });
  const emit = remaining => f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000,
    windows: [{ id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining, resetsAt: 1800003600000 },
      { id: 'codex:secondary', label: 'Codex', windowMinutes: 10080, remaining: 65, resetsAt: 1800604800000 }] });
  emit(83); f.call("dockPet('left')"); f.call('edgeNoticeNow = () => 60000; tickEdgeNotice(true)');
  assert.equal(f.edgeNoticeWindow.visible, true);
  assert.equal(f.edgeNoticeWindow.shows.at(-1).remaining, 83);
  assert.equal(f.quotaLabel.visible, false);
  emit(79); assert.equal(f.edgeNoticeWindow.shows.at(-1).remaining, 79);
  f.call("setCodexPreference('codexQuotaPeriod', 'weekly')");
  assert.equal(f.edgeNoticeWindow.shows.at(-1).period, '周额度');
  assert.equal(f.edgeNoticeWindow.shows.at(-1).remaining, 65);
  f.call("setCodexPreference('codexQuotaAlwaysVisible', false)");
  assert.equal(f.edgeNoticeWindow.visible, false);
  f.call("setCodexPreference('codexQuotaAlwaysVisible', true); edgeNoticeNow = () => 180000; tickEdgeNotice(true)");
  assert.equal(f.edgeNoticeWindow.visible, true);
  f.powerMonitor.emit('lock-screen'); assert.equal(f.edgeNoticeWindow.visible, false);
  f.powerMonitor.emit('unlock-screen');
  f.call('edgeNoticeNow = () => 300000; tickEdgeNotice(true)');
  assert.equal(f.edgeNoticeWindow.visible, true);
  f.pet.webContents.emit('did-start-loading'); assert.equal(f.edgeNoticeWindow.visible, false);
  f.call('edgeNoticeNow = () => 600000; tickEdgeNotice(true)');
  assert.equal(f.edgeNoticeWindow.visible, false);
});

test('靠边短句独立于Codex，复用活动采样且气泡开关立即生效', async () => {
  const f = await fixture({ codexEnabled: false });
  f.call("dockPet('right'); edgeNoticeNow = () => 90000");
  f.activity.sample({ locked: false, cursor: { x: -500, y: 20 } });
  assert.equal(f.edgeNoticeWindow.shows.at(-1).kind, 'text');
  assert.equal(f.edgeNoticeWindow.shows.at(-1).side, 'right');
  f.call("setCompanionSetting('bubblesEnabled', false)");
  assert.equal(f.edgeNoticeWindow.visible, false);
  f.call('hidePet(); edgeNoticeNow = () => 900000; tickEdgeNotice(true)');
  assert.equal(f.edgeNoticeWindow.visible, false);
});
function findMenuItem(template, id) {
  const queue = [...template];
  while (queue.length) {
    const item = queue.shift();
    if (item?.id === id) return item;
    if (Array.isArray(item?.submenu)) queue.push(...item.submenu);
  }
  return null;
}

function menuItem(fixtureValue, id) {
  return findMenuItem(fixtureValue.call('menuTemplate()'), id);
}

test('右键菜单保留聊天和定制直达，便签待办、球球互动各归一组', async () => {
  const f = await fixture();
  const menu = f.call('menuTemplate()');
  const top = menu.filter(item => item.type !== 'separator');
  assert.deepEqual(Array.from(top, item => item.label), [
    '设置中心', '意见反馈', '和球球聊聊', '启用 WorkBuddy 联动', '显示 WorkBuddy 积分卡', 'WorkBuddy 趣味游戏', 'API 余额', '定制球球', '专属皮肤  ✦ 定制', '便签与待办', '快捷键设置', '番茄钟', '日历', '球球与互动', '喝水', 'Codex 与 API', 'ZCode 联动',
    '贴边与显示', '球球尺寸', '界面配色', '常规设置', '关于球球', '检查更新', '退出球球'
  ]);
  const group = label => top.find(item => item.label === label).submenu.filter(item => item.type !== 'separator');
  assert.equal(top.find(item => item.id === 'chat-open').submenu, undefined);
  assert.equal(top[7].id, 'customize-open');
  assert.equal(top.find(item=>item.id==='chat-open').submenu, undefined);
  assert.equal(findMenuItem(menu, 'weather'), null);
  assert.equal(findMenuItem(menu, 'weather-open'), null);
  assert.deepEqual(Array.from(group('便签与待办'), item => item.id), ['notes-open', 'notes-new', 'notes-todo-new', 'notes-default-tab']);
  assert.deepEqual(Array.from(group('便签与待办'), item => item.label), ['打开主面板', '新建便签', '添加待办', '默认打开']);
  assert.deepEqual(Array.from(menuItem(f, 'notes-default-tab').submenu, item => [item.id, item.label, item.type, item.checked]),
    [['notes-default-note', '便签', 'radio', true], ['notes-default-todo', '待办', 'radio', false]]);
  assert.deepEqual(Array.from(group('球球与互动'), item => item.label),
    ['随机表情', '立即睡眠', '立即唤醒', '保持清醒', '互动气泡']);
  group('球球与互动')[0].click();
  assert.equal(f.commands.at(-1), 'random');
  assert.deepEqual(Array.from(group('贴边与显示'), item => item.id),
    ['edge-left', 'edge-right', 'edge-leave', 'edge-visibility']);
  assert.deepEqual(Array.from(group('常规设置'), item => item.label),
    ['始终置顶', '开机自动启动（打包后可用）', '恢复默认位置', '自动提醒新版本']);
  assert.equal(top.find(item => item.label === '球球尺寸').submenu.length, 6);
  assert.equal(top.find(item => item.label === '界面配色').id, 'color-mode');
  assert.equal(menu[0].id, 'global-settings');
  assert.equal(menu.at(-2).id, 'update-check');
  assert.equal(menu.filter(item => item.id === 'update-check').length, 1);
});

test('小宇不单独列互动入口，设置中心沿用随机表情触发动作', async () => {
  const f = await fixture();
  const original = Array.from(f.call('compactMenuTemplate()'), item => item.label || item.type);
  f.call("settings.customization.appearance.shape = 'soft-orb'");
  const menu=f.call('compactMenuTemplate()');
  assert.deepEqual(Array.from(menu,item=>item.label||item.type),original);
  const interactions=f.call('menuTemplate()').find(item=>item.label==='球球与互动');
  assert.equal(interactions.submenu.some(item=>item.label==='小宇互动'),false);
  interactions.submenu.find(item=>item.label==='随机表情').click();
  assert.equal(f.commands.at(-1),'random');
  f.call('refreshTrayMenu()');
  assert.equal(f.trayMenus.at(-1).some(item=>item.label==='小宇互动'),false);
  f.call('showPetContextMenu()');
  assert.equal(f.popups.at(-1).value.some(item=>item.label==='小宇互动'),false);
});

test('便签待办默认页保存后下次打开生效，失败恢复当前和重建菜单的单选', async () => {
  const f = await fixture({ notesDefaultTab: 'todo' }), opens = f.notes.opens.length;
  const note = menuItem(f, 'notes-default-note'); note.checked = true; note.click(note);
  assert.equal(f.saved.at(-1).notesDefaultTab, 'note');
  assert.equal(f.notes.options.getDefaultTab(), 'note');
  assert.equal(f.notes.opens.length, opens, '修改偏好不打断当前编辑窗口');
  assert.equal(findMenuItem(f.call('menuTemplate()'), 'notes-default-note').checked, true);
  const restarted = await fixture({ loadedSettings: f.saved.at(-1) });
  assert.equal(restarted.notes.options.getDefaultTab(), 'note');
  const saves = f.saved.length;
  assert.equal(f.call("setNotesDefaultTab('invalid')"), false); assert.equal(f.saved.length, saves);
  const failed = await fixture({ loadedSettings: f.saved.at(-1), saveError: Error('NOTES_DEFAULT_WRITE_FAILURE') });
  failed.call('writeError = () => {}');
  const todo = menuItem(failed, 'notes-default-todo'), refreshes = failed.trayMenus.length;
  todo.checked = true; todo.click(todo);
  assert.equal(todo.checked, false); assert.equal(failed.notes.options.getDefaultTab(), 'note');
  assert.ok(failed.trayMenus.length > refreshes);
  assert.equal(findMenuItem(failed.call('menuTemplate()'), 'notes-default-note').checked, true);
  assert.equal(findMenuItem(failed.call('menuTemplate()'), 'notes-default-todo').checked, false);
  assert.equal(failed.saved.length, 0);
});

test('便签外观跟随全局已保存选择，旧偏好不覆盖全局，系统更新和失败回滚均保持一致', async () => {
  const f = await fixture({ codexQuotaAppearance: 'light', notesAppearance: 'dark' }), opens = f.notes.opens.length;
  assert.equal(f.notes.options.getAppearance(), 'light', '旧页面偏好不能覆盖明确全局选择');
  assert.equal(f.nativeTheme.themeSource, 'light');
  const dark = menuItem(f, 'color-appearance-dark'); dark.checked = true; dark.click(dark);
  assert.equal(f.saved.at(-1).codexQuotaAppearance, 'dark');
  assert.equal(f.saved.at(-1).notesAppearance, 'dark', '旧字段兼容保留');
  assert.equal(f.nativeTheme.themeSource, 'dark');
  assert.equal(f.notes.options.getAppearance(), 'dark');
  assert.equal(f.notes.appearances, 1); assert.equal(f.notes.opens.length, opens);
  const restarted = await fixture({ loadedSettings: f.saved.at(-1) });
  assert.equal(restarted.notes.options.getAppearance(), 'dark');
  assert.equal(restarted.nativeTheme.themeSource, 'dark');
  f.call("setNotesAppearance('system')"); f.nativeTheme.shouldUseDarkColors = true;
  f.nativeTheme.emit('updated'); assert.equal(f.notes.options.getAppearance(), 'dark');
  f.nativeTheme.shouldUseDarkColors = false; f.nativeTheme.emit('updated');
  assert.equal(f.notes.options.getAppearance(), 'light');
  const syncs = f.notes.appearances; f.call("setNotesAppearance('light')");
  f.nativeTheme.emit('updated'); assert.equal(f.notes.appearances, syncs + 1);
  const saves = f.saved.length; assert.equal(f.call("setNotesAppearance('invalid')"), false);
  assert.equal(f.saved.length, saves);
  const failed = await fixture({ codexQuotaAppearance: 'dark', notesAppearance: 'light', saveError: Error('NOTES_THEME_WRITE_FAILURE') });
  failed.call('writeError = () => {}'); const light = menuItem(failed, 'color-appearance-light');
  light.checked = true; light.click(light);
  assert.equal(failed.notes.options.getAppearance(), 'dark'); assert.equal(failed.notes.appearances, 0);
  assert.equal(failed.nativeTheme.themeSource, 'dark', '失败不改变应用外观');
  assert.equal(findMenuItem(failed.call('menuTemplate()'), 'color-appearance-dark').checked, true);
  assert.equal(failed.saved.length, 0);
});

test('临时换装保留启动外观，重启后恢复用户指定外观', async () => {
  const f = await fixture();
  assert.equal(f.call("saveCustomization({ appearance: { shape: 'cloud' } }, true)"), true);
  assert.equal(f.call("saveCustomization({ appearance: { shape: 'square' } }, false)"), true);
  assert.equal(f.call('settings.customization.appearance.shape'), 'square');
  assert.equal(f.call('settings.startupAppearance.shape'), 'cloud');
  const reopened = await fixture({ loadedSettings: f.saved.at(-1) });
  assert.equal(reopened.call('settings.customization.appearance.shape'), 'cloud');
});

test('咩咩默认自动换装，保存的主题跨重启保留且不改启动形态', async t => {
  const initial = await fixture();
  t.after(() => initial.app.emit('before-quit'));
  assert.equal(initial.call('settings.customization.appearance.sheepTheme'), 'auto');
  for (const shape of ['new-year-sheep', 'cloud']) {
    for (const sheepTheme of ['auto', 'none', 'halloween', 'christmas', 'spring-festival']) {
      const f = await fixture();
      t.after(() => f.app.emit('before-quit'));
      assert.equal(f.call(`saveCustomization({appearance:{shape:'${shape}',sheepTheme:'halloween'}},true)`), true);
      const startup = f.call('JSON.stringify(settings.startupAppearance)');
      assert.equal(f.call(`saveCustomization({appearance:{shape:'new-year-sheep',sheepTheme:'${sheepTheme}'}},false)`), true);
      const reopened = await fixture({ loadedSettings: f.saved.at(-1) });
      t.after(() => reopened.app.emit('before-quit'));
      assert.equal(reopened.call('settings.customization.appearance.shape'), shape);
      assert.equal(reopened.call('settings.customization.appearance.sheepTheme'), sheepTheme);
      assert.equal(reopened.call('JSON.stringify(settings.startupAppearance)'), startup);
    }
  }
});

test('聊天菜单复用同一个面板和控制器，打开关闭不会发送或新建聊天', async () => {
  const f = await fixture();
  assert.equal(f.chatWindow.getWindow(), null);
  assert.equal(f.chat.connects, 0);
  assert.deepEqual(f.chat.storePaths, ['/fixture/chat.json']);
  const item = menuItem(f, 'chat-open');
  assert.ok(item);
  item.click();
  const firstWindow = f.chatWindow.getWindow();
  assert.equal(f.chatWindow.isVisible(), true);
  item.click();
  assert.equal(f.chatWindow.getWindow(), firstWindow);
  assert.equal(f.chatWindow.creations, 1);
  assert.equal(f.chat.connects, 2);
  assert.deepEqual(f.chat.sends, []);
  assert.equal(f.chat.newChats, 0);
  f.send('pet:chat-close', undefined, firstWindow.webContents);
  assert.equal(f.chatWindow.isVisible(), false);
  assert.equal(f.chat.closes, 0);
  item.click();
  assert.equal(f.chatWindow.getWindow(), firstWindow);
  assert.equal(f.chatWindow.creations, 1);
  assert.equal(f.chat.connects, 3);
});

test('从贴边半藏状态打开聊天时恢复完整球球，再显示聊天窗', async () => {
  const f = await fixture();
  f.call("edgeTuck.dock('right')");
  assert.equal(f.call('edgeTuck.getPresentation().mode'), 'tucked');
  menuItem(f, 'chat-open').click();
  assert.equal(f.call('edgeTuck.getPresentation().mode'), 'free');
  assert.equal(f.chatWindow.isVisible(), true);
});

test('聊天 IPC 只接受当前聊天窗口；球球和其他窗口无法读记录、发送或停止', async () => {
  const f = await fixture();
  menuItem(f, 'chat-open').click();
  const sender = f.chatWindow.getWindow().webContents;
  for (const foreign of [f.pet.webContents, {}, f.bubble]) {
    assert.equal(await f.invoke('pet:chat-get', undefined, foreign), null);
    assert.equal((await f.invoke('pet:chat-send', '伪造发送', foreign)).accepted, false);
    assert.equal((await f.invoke('pet:chat-new', undefined, foreign)).accepted, false);
    assert.equal((await f.invoke('pet:chat-select', 'past-chat', foreign)).accepted, false);
    await f.invoke('pet:chat-stop', undefined, foreign);
    f.send('pet:chat-close', undefined, foreign);
  }
  assert.deepEqual(f.chat.sends, []);
  assert.equal(f.chat.newChats, 0);
  assert.equal(f.chat.stops, 0);
  assert.equal(f.chatWindow.isVisible(), true);
  assert.equal(JSON.stringify(await f.invoke('pet:chat-get', undefined, sender)),
    JSON.stringify({ ...f.chat.state, source: 'codex', sources: [{ id: 'codex', label: 'Codex', enabled: true }, { id: 'zcode', label: 'ZCode', enabled: false }, { id: 'workbuddy', label: 'WorkBuddy', enabled: false }], sourceChanging: false, provider: 'codex', appUpdate: null }));
  assert.equal((await f.invoke('pet:chat-send', '有效消息', sender)).accepted, true);
  assert.deepEqual(f.chat.sends, ['有效消息']);
  assert.equal((await f.invoke('pet:chat-new', undefined, sender)).accepted, true);
  assert.equal(f.chat.newChats, 1);
  assert.equal((await f.invoke('pet:chat-select', 'past-chat', sender)).accepted, true);
  assert.deepEqual(f.chat.selected, ['past-chat']);
  await f.invoke('pet:chat-stop', undefined, sender);
  assert.equal(f.chat.stops, 1);
});

test('聊天面板隐藏或锁屏期间拒绝发送和新聊天，锁屏也不推送历史', async () => {
  const f = await fixture();
  menuItem(f, 'chat-open').click();
  const sender = f.chatWindow.getWindow().webContents;
  f.send('pet:chat-close', undefined, sender);
  assert.equal((await f.invoke('pet:chat-send', '隐藏时发送', sender)).accepted, false);
  assert.equal((await f.invoke('pet:chat-select', 'past-chat', sender)).accepted, false);
  assert.equal((await f.invoke('pet:chat-new', undefined, sender)).accepted, false);
  menuItem(f, 'chat-open').click();
  f.powerMonitor.emit('lock-screen');
  assert.equal(f.chatWindow.isVisible(), false);
  assert.equal(f.chat.stops, 1);
  const updateCount = f.chatWindow.updates.length;
  f.chat.change({ messages: [{ text: '假回复' }], busy: false });
  assert.equal(f.chatWindow.updates.length, updateCount);
  assert.equal(await f.invoke('pet:chat-get', undefined, sender), null);
  assert.equal((await f.invoke('pet:chat-send', '锁屏时发送', sender)).accepted, false);
  assert.equal((await f.invoke('pet:chat-select', 'past-chat', sender)).accepted, false);
  assert.equal((await f.invoke('pet:chat-new', undefined, sender)).accepted, false);
  const opens = f.chatWindow.shows.length;
  menuItem(f, 'chat-open').click();
  assert.equal(f.chatWindow.shows.length, opens);
  assert.deepEqual(f.chat.sends, []);
  assert.equal(f.chat.newChats, 0);
  f.powerMonitor.emit('unlock-screen');
  menuItem(f, 'chat-open').click();
  assert.equal((await f.invoke('pet:chat-send', '解锁后主动发送', sender)).accepted, true);
  assert.deepEqual(f.chat.sends, ['解锁后主动发送']);
});

test('聊天窗口销毁重建后拒绝旧 sender，隐藏球球也同时隐藏聊天', async () => {
  const f = await fixture();
  menuItem(f, 'chat-open').click();
  const oldSender = f.chatWindow.getWindow().webContents;
  f.chatWindow.destroy();
  assert.equal((await f.invoke('pet:chat-send', '销毁后的发送', oldSender)).accepted, false);
  menuItem(f, 'chat-open').click();
  const sender = f.chatWindow.getWindow().webContents;
  assert.notEqual(sender, oldSender);
  assert.equal((await f.invoke('pet:chat-send', '旧窗口迟到消息', oldSender)).accepted, false);
  assert.equal((await f.invoke('pet:chat-send', '当前窗口消息', sender)).accepted, true);
  f.call('hidePet()');
  assert.equal(f.pet.isVisible(), false);
  assert.equal(f.chatWindow.isVisible(), false);
  assert.equal((await f.invoke('pet:chat-send', '球球已隐藏', sender)).accepted, false);
  menuItem(f, 'chat-open').click();
  assert.equal(f.pet.isVisible(), true);
  assert.equal(f.chatWindow.isVisible(), true);
  assert.equal(f.chat.closes, 0);
});

test('聊天动作只调用现有动作白名单，隐藏、锁屏和退出后迟到动作不生效', async () => {
  const f = await fixture();
  const before = f.commands.length;
  f.chat.action('hop');
  const delivered = f.commands.slice(before);
  assert.ok(delivered.includes('wake'));
  assert.ok(delivered.some(command => command?.command === 'again' && command.motion === 'hop'));
  const acceptedCount = f.commands.length;
  f.chat.action('arbitrary-shell-command');
  assert.equal(f.commands.length, acceptedCount);
  f.chat.action('dockLeft');
  assert.equal(f.call('edgeTuck.getPresentation().mode'), 'tucked');
  assert.equal(f.call('edgeTuck.getPresentation().side'), 'left');
  f.chat.action('restore');
  assert.equal(f.call('edgeTuck.getPresentation().mode'), 'free');
  f.call('hidePet()');
  let count = f.commands.length;
  f.chat.action('hop'); f.chat.action('restore');
  assert.equal(f.commands.length, count);
  assert.equal(f.pet.isVisible(), false);
  f.call('restorePet()');
  f.powerMonitor.emit('lock-screen'); count = f.commands.length;
  f.chat.action('spin'); f.chat.action('wake');
  assert.equal(f.commands.length, count);
  f.powerMonitor.emit('unlock-screen');
  f.app.emit('before-quit'); count = f.commands.length;
  f.chat.action('hop');
  assert.equal(f.commands.length, count);
});

test('真实退出事件只清理一次聊天服务和窗口，退出后 IPC 与菜单都失效', async () => {
  const f = await fixture();
  const openItem = menuItem(f, 'chat-open');
  openItem.click();
  const sender = f.chatWindow.getWindow().webContents;
  f.app.emit('before-quit'); f.app.emit('before-quit');
  assert.equal(f.chat.closes, 1);
  assert.equal(f.chatWindow.destroys, 1);
  assert.equal(await f.invoke('pet:chat-get', undefined, sender), null);
  assert.equal((await f.invoke('pet:chat-send', '退出后发送', sender)).accepted, false);
  assert.equal((await f.invoke('pet:chat-new', undefined, sender)).accepted, false);
  const opens = f.chatWindow.shows.length, connects = f.chat.connects;
  openItem.click();
  assert.equal(f.chatWindow.shows.length, opens);
  assert.equal(f.chat.connects, connects);
  assert.deepEqual(f.chat.sends, []);
});

for (const fails of [false, true]) test(`退出等待聊天连接释放，并在下一轮事件循环继续系统退出（关闭失败=${fails}）`, async () => {
  const f = await fixture();
  let finishClose;
  f.chat.close = () => new Promise((resolve, reject) => {
    f.chat.closes++;
    finishClose = () => fails ? reject(new Error('close failed')) : resolve();
  });
  let prevented = false;
  f.app.emit('before-quit', { preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  await flush();
  assert.equal(f.app.quitCalls, 0, '连接尚未释放时不能继续退出');
  let repeatedPrevented = false;
  f.app.emit('before-quit', { preventDefault() { repeatedPrevented = true; } });
  assert.equal(repeatedPrevented, true, '重复退出不能跳过连接释放');
  assert.equal(f.chat.closes, 1);
  finishClose();
  await flush();
  assert.equal(f.app.quitCalls, 0, '微任务中不能重入尚未完成取消的原生退出事件');
  f.advanceTo(0);
  assert.equal(f.app.quitCalls, 1);
  f.app.emit('before-quit', { preventDefault() { assert.fail('清理完成后的退出不再拦截'); } });
});

test('球球自己的聊天 thread 不进入 Codex 任务状态和完成提醒', async () => {
  const f = await fixture({ codexEnabled: true });
  f.chat.ownedThreads.add(TASK_ID);
  const callbacks = f.connections[0].callbacks;
  const task = { id: TASK_ID, title: '球球自己的测试聊天', state: 'active', turnId: 'chat-turn', updatedAt: 1800000000000 };
  callbacks.onTask({ ...task, baseline: true });
  assert.equal(f.call('codexCompanion.getSnapshot().tasks.items.length'), 0);
  callbacks.onTask({ ...task, state: 'completed' });
  f.advanceTo(5000);
  assert.equal(f.call('codexCompanion.getSnapshot().tasks.items.length'), 0);
  assert.equal(f.commands.some(command => command?.command === 'codex'), false);
});

function queueCodexCompletion(f) {
  const generation = f.call('codexCompanion.getSnapshot().generation');
  f.send('pet:codex-availability', { generation, available: true });
  const callbacks = f.connections.at(-1).callbacks;
  const task = { id: TASK_ID, title: '测试任务', state: 'active', turnId: 'turn-1', updatedAt: 1800000000000 };
  callbacks.onTask({ ...task, baseline: true });
  callbacks.onTask({ ...task, state: 'completed' });
  f.advanceTo(5000);
  const pending = f.commands.findLast(command => command?.command === 'codex');
  assert.ok(pending, '须经过真实控制器合并窗口才发动作准备命令');
  return { token: 90, action: pending.motion, alertId: pending.alertId, generation: pending.generation };
}

function queueMultiCodexCompletion(f) {
  const generation = f.call('codexCompanion.getSnapshot().generation');
  f.send('pet:codex-availability', { generation, available: true });
  const callbacks = f.connections.at(-1).callbacks;
  for (const [index, id] of [TASK_ID, '22222222-2222-4222-8222-222222222222'].entries()) {
    const task = { id, title: `完成任务${index + 1}`, state: 'active', turnId: `turn-${index + 1}`, updatedAt: 1800000000000 };
    callbacks.onTask({ ...task, baseline: true });
    callbacks.onTask({ ...task, state: 'completed' });
  }
  f.advanceTo(5000);
  const pending = f.commands.findLast(command => command?.command === 'codex');
  assert.ok(pending);
  f.send('pet:codex-motion-ready', { token: 91, action: pending.motion, alertId: pending.alertId, generation: pending.generation });
  return f.bubble.shows.at(-1);
}

test('默认关闭和取消确认都零连接、零轮询，并保留原设置', async () => {
  const f = await fixture();
  assert.equal(f.connections.length, 0);
  const item = menuItem(f, 'codex-enabled');
  assert.ok(item, '菜单必须有可选开关');
  assert.equal(item.checked, false);
  const names = menuItem(f, 'codex-task-names');
  assert.equal(names.checked, false);
  assert.equal(names.enabled, false);
  assert.equal(f.call('setCodexTaskNameInAlerts(true)'), false);
  assert.equal(f.saved.length, 0);
  assert.equal(menuItem(f, 'codex-task-names').checked, false);
  assert.equal(menuItem(f, 'codex-status'), null);
  await f.call('setCodexEnabled(true)');
  assert.equal(f.dialogs.length, 0, '联动确认不再使用系统提示');
  assert.equal(f.consents.length, 1);
  const options = f.consents[0].options;
  assert.equal(options.titleBarStyle, 'hiddenInset');
  assert.equal(options.webPreferences.sandbox, true);
  assert.equal(options.parent, undefined, '确认窗口独立于小尺寸球球');
  assert.equal(f.connections.length, 0);
  assert.equal(f.saved.length, 0);
  assert.equal(f.timers.size, 0);
});

test('关于窗口复用、安全读取版本与固定官网；锁屏、外来页面和退出后无访问权', async () => {
  const f = await fixture();
  menuItem(f, 'about-open').click();
  const win = f.windows.at(-1), count = f.windows.length;
  assert.equal(win.options.titleBarStyle, 'hiddenInset');
  assert.equal(win.options.webPreferences.sandbox, true);
  assert.equal(win.options.webPreferences.contextIsolation, true);
  assert.equal(win.options.webPreferences.nodeIntegration, false);
  win.emit('ready-to-show');
  f.app.getVersion = () => '0.3.25';
  assert.equal(JSON.stringify(await f.invoke('pet:about-get', null, win.webContents)),
    JSON.stringify({ version: '0.3.25', website: 'https://qiuqiu.pet/', developer: '春野', update: { state: 'idle' } }));
  menuItem(f, 'about-open').click();
  assert.equal(f.windows.length, count);
  assert.equal(await f.invoke('pet:about-get'), null);
  assert.equal(await f.invoke('pet:about-website'), false);
  assert.equal(await f.invoke('pet:about-update'), false);
  assert.equal(await f.invoke('pet:about-release'), false);
  assert.equal(await f.invoke('pet:about-website', 'https://untrusted.invalid/', win.webContents), true);
  assert.deepEqual(f.external, ['https://qiuqiu.pet/']);
  await f.invoke('pet:about-update', null, win.webContents);
  assert.deepEqual(f.updateChecks, ['0.3.25']);
  assert.equal(f.dialogs.length, 0, '版本检查在关于页展示，不再弹原生对话框');
  assert.equal((await f.invoke('pet:about-release', 'https://untrusted.invalid/', win.webContents)).state, 'completed');
  assert.equal(f.downloads.length, 1);
  assert.deepEqual(f.downloads[0].installer, UPDATE_INSTALLER, '忽略页面传入地址，只下载已校验的官方资产');
  assert.equal(f.downloads[0].contents, win.webContents);
  assert.deepEqual(f.revealed, ['/fixture/Qiuqiu.dmg']);
  assert.deepEqual(f.external, ['https://qiuqiu.pet/'], '下载不再跳转 GitHub 页面');
  f.powerMonitor.emit('lock-screen');
  assert.equal(await f.invoke('pet:about-get', null, win.webContents), null);
  assert.equal(await f.invoke('pet:about-website', null, win.webContents), false);
  f.powerMonitor.emit('unlock-screen');
  f.send('pet:about-close', null, f.pet.webContents);
  assert.equal(win.isDestroyed(), false);
  f.send('pet:about-close', null, win.webContents);
  assert.equal(win.isDestroyed(), true);
  menuItem(f, 'about-open').click();
  const reopened = f.windows.at(-1);
  f.app.emit('before-quit');
  assert.equal(reopened.isDestroyed(), true);
  assert.equal(await f.invoke('pet:about-get', null, reopened.webContents), null);
});

test('拖动关于窗口后，检查更新、合并查询、返回结果、缓存及重复菜单入口均保留当前位置', async () => {
  let complete, requests = 0;
  const f = await fixture({ updateFetch: currentVersion => {
    if (++requests > 1) throw Error('NETWORK_FAILURE');
    return new Promise(resolve => { complete = () => resolve({ currentVersion, latestVersion: '0.3.26',
      hasUpdate: true, installer: UPDATE_INSTALLER }); });
  } });
  menuItem(f, 'about-open').click();
  const win = f.call('aboutWindow'); win.emit('ready-to-show');
  win.setPosition(-790, 5, false);
  const firstPosition = win.getBounds();
  f.pet.setPosition(-200, 110, false);
  const pending = f.invoke('pet:about-update', null, win.webContents);
  assert.deepEqual(win.getBounds(), firstPosition, '点击检查更新不得重定位');
  await flush();
  win.setPosition(-730, 85, false);
  const currentPosition = win.getBounds();
  const joined = f.call('checkForUpdates(true)');
  menuItem(f, 'about-open').click();
  assert.deepEqual(win.getBounds(), currentPosition, '检查中重复入口不得重定位');
  complete(); await pending; await joined;
  assert.deepEqual(win.getBounds(), currentPosition, '异步结果返回不得重定位');
  await f.invoke('pet:about-update', null, win.webContents);
  assert.equal(requests, 1); assert.deepEqual(win.getBounds(), currentPosition, '复用缓存不得重定位');
  f.advanceTo(60001);
  await f.invoke('pet:about-update', null, win.webContents);
  assert.equal(f.call('aboutUpdateState.state'), 'error');
  assert.deepEqual(win.getBounds(), currentPosition, '检查失败也保留当前位置');
});

test('更新手动检查可复用一分钟报告，同一新版只自动提醒一次，关闭自动后仍可手动', async () => {
  const f = await fixture({ consent: async () => ({ response: 0 }) });
  assert.ok(f.call('menuTemplate().some(item => item.id === "about-open")'));
  await f.call('checkForUpdates(true)');
  assert.deepEqual(f.updateChecks, ['0.3.25']);
  assert.equal(f.call('aboutUpdateState.state'), 'ready');
  assert.equal(f.call('aboutUpdateState.latestVersion'), '0.3.26');
  assert.equal(f.dialogs.length, 0);
  assert.equal(f.external.length, 0, '检查更新不打开网站');
  assert.equal(f.downloads.length, 0, '只有主动点击下载才获取安装包');
  await f.call('checkForUpdates(true)');
  assert.equal(f.updateChecks.length, 1);
  await f.call('checkForUpdates()');
  assert.equal(f.saved.at(-1).lastUpdateNotifiedVersion, '0.3.26');
  const about = f.call('aboutWindow');
  const count = about.messages.length;
  await f.call('checkForUpdates()');
  assert.equal(about.messages.length, count);
  f.call('setAutoUpdateCheck(false)');
  assert.equal(f.saved.at(-1).autoUpdateCheck, false);
  await f.call('checkForUpdates()');
  assert.equal(about.messages.length, count);
  await f.call('checkForUpdates(true)');
  assert.equal(about.messages.length, count + 2);
  const restarted = await fixture({ loadedSettings: f.saved.at(-1) });
  assert.equal(menuItem(restarted, 'update-auto').checked, false, '重启保留用户关闭自动提醒');
  await restarted.call('checkForUpdates()');
  assert.equal(restarted.updateChecks.length, 0);
});

test('直接下载复用同一任务，进度不被检查更新覆盖，完成后打开保存位置', async () => {
  let finish, report;
  const f = await fixture({ download: (_contents, _installer, { onProgress }) => {
    report = onProgress; return new Promise(resolve => { finish = resolve; });
  } });
  await f.call('checkForUpdates(true)');
  const about = f.call('aboutWindow');
  assert.equal(f.call('aboutUpdateState.downloadAvailable'), true);
  const first = f.invoke('pet:about-release', null, about.webContents);
  assert.equal(f.call('aboutUpdateState.download.state'), 'starting');
  report({ state: 'downloading', percent: 42 });
  assert.equal(f.call('aboutUpdateState.download.percent'), 42);
  assert.equal((await f.invoke('pet:about-release', null, about.webContents)).code, 'DOWNLOAD_BUSY', '下载中重复点击不会创建另一个任务');
  const checking = f.call('checkForUpdates(true)');
  assert.equal(f.call('aboutUpdateState.download.percent'), 42);
  assert.equal(f.downloads.length, 1); assert.equal(f.updateChecks.length, 1);
  finish({ state: 'completed', path: '/fixture/downloaded.dmg' });
  const completed = await first; assert.equal(completed.state, 'completed'); assert.equal(completed.path, undefined); await checking;
  assert.equal(f.call('aboutUpdateState.download.state'), 'completed');
  assert.equal(f.call('aboutUpdateState.download.path'), undefined, '保存路径只交给访达，不发送给关于页');
  assert.deepEqual(f.revealed, ['/fixture/downloaded.dmg']);
  assert.equal(f.call('downloadFlight'), null);
});

test('直接下载取消与失败后可重试，缺本机包和陈旧版本拒绝启动下载', async () => {
  const results = [{ state: 'cancelled', message: '已取消下载' }, { state: 'error', message: '下载失败' },
    { state: 'completed', path: '/fixture/retry.dmg' }];
  const f = await fixture({ download: async () => results.shift() });
  await f.call('checkForUpdates(true)'); const about = f.call('aboutWindow');
  for (const state of ['cancelled', 'error', 'completed']) {
    assert.equal((await f.invoke('pet:about-release', null, about.webContents)).state, state);
    assert.equal(f.call('aboutUpdateState.download.state'), state); assert.equal(f.call('downloadFlight'), null);
  }
  assert.equal(f.downloads.length, 3); assert.deepEqual(f.revealed, ['/fixture/retry.dmg']);
  about.hide(); assert.equal(await f.invoke('pet:about-release', null, about.webContents), false); about.show();
  f.powerMonitor.emit('lock-screen'); assert.equal(await f.invoke('pet:about-release', null, about.webContents), false);
  f.powerMonitor.emit('unlock-screen');
  f.call('aboutUpdateState.latestVersion = "0.3.99"');
  assert.equal((await f.invoke('pet:about-release', null, about.webContents)).code, 'VERSION_CHANGED');
  assert.equal(f.downloads.length, 3);
  const missing = await fixture({ updateFetch: async currentVersion => ({ currentVersion, latestVersion: '0.3.26', hasUpdate: true,
    installer: null, downloadMessage: '暂无 Intel Mac 安装包' }) });
  await missing.call('checkForUpdates(true)');
  assert.equal(missing.call('aboutUpdateState.downloadAvailable'), false);
  assert.equal((await missing.invoke('pet:about-release', null, missing.call('aboutWindow.webContents'))).code, 'NO_MATCHING_INSTALLER');
  assert.equal(missing.call('aboutUpdateState.download.message'), '暂无 Intel Mac 安装包');
  assert.equal(missing.downloads.length, 0); assert.equal(missing.external.length, 0);
});

test('备用下载 IPC 只打开已校验官方地址，国内入口严格匹配版本和架构', async () => {
  const release = (version = '0.4.08', arch = 'arm64') => ({ latestVersion: version, hasUpdate: true,
    installer: { name: `Qiuqiu-${version}-macOS-${arch}.dmg`,
      url: `https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/download/v${version}/Qiuqiu-${version}-macOS-${arch}.dmg` } });
  const current = release();
  const f = await fixture({ updateFetch: async () => current }); await f.call('checkForUpdates(true)');
  const about = f.call('aboutWindow');
  assert.equal(f.call('aboutUpdateState.browserDownloadAvailable'), true); assert.equal(f.call('aboutUpdateState.domesticDownloadAvailable'), true);
  assert.equal(await f.invoke('pet:about-download-alternative', 'browser'), false);
  assert.equal(await f.invoke('pet:about-download-alternative', 'https://evil.example/', about.webContents), false);
  assert.equal((await f.invoke('pet:about-download-alternative', 'browser', about.webContents)).ok, true);
  assert.equal((await f.invoke('pet:about-download-alternative', 'domestic', about.webContents)).ok, true);
  assert.deepEqual(f.external, [current.installer.url, 'https://share.weiyun.com/ZdAiD7rR']);
  about.hide(); assert.equal(await f.invoke('pet:about-download-alternative', 'browser', about.webContents), false); about.show();
  f.powerMonitor.emit('lock-screen'); assert.equal(await f.invoke('pet:about-download-alternative', 'browser', about.webContents), false);
  f.powerMonitor.emit('unlock-screen'); f.call('aboutUpdateState.latestVersion = "0.4.09"');
  assert.equal((await f.invoke('pet:about-download-alternative', 'browser', about.webContents)).ok, false); assert.equal(f.external.length, 2);
  for (const [version, arch] of [['0.4.08', 'x64'], ['0.3.13', 'x64'], ['0.4.09', 'arm64']]) {
    const other = await fixture({ updateArch: arch, updateFetch: async () => release(version, arch) });
    await other.call('checkForUpdates(true)');
    assert.equal(other.call('aboutUpdateState.browserDownloadAvailable'), true);
    assert.equal(other.call('aboutUpdateState.domesticDownloadAvailable'), false);
    assert.equal((await other.invoke('pet:about-download-alternative', 'domestic', other.call('aboutWindow.webContents'))).ok, false);
    assert.deepEqual(other.external, []);
  }
});

test('下载过程中不启动浏览器替代下载，外部打开失败返回安全提示', async () => {
  let finish;
  const f = await fixture({ download: () => new Promise(resolve => { finish = resolve; }), openExternal: async () => { throw Error('private?token=secret'); } });
  await f.call('checkForUpdates(true)'); const about = f.call('aboutWindow');
  const first = f.invoke('pet:about-release', null, about.webContents);
  assert.equal((await f.invoke('pet:about-download-alternative', 'browser', about.webContents)).ok, false); assert.deepEqual(f.external, []);
  finish({ state: 'cancelled', code: 'CANCELLED', stage: 'cancel', message: '已取消下载，可以重新下载。' });
  const result = await first; assert.equal(result.state, 'cancelled'); assert.equal(result.code, 'CANCELLED');
  f.call('globalThis.downloadErrors=[];writeError=(scope,error)=>downloadErrors.push(scope+": "+(error?.code || String(error)))');
  const fallback = await f.invoke('pet:about-download-alternative', 'browser', about.webContents);
  assert.equal(fallback.ok, false); assert.match(fallback.message, /无法打开/); assert.doesNotMatch(JSON.stringify(fallback), /private|secret|token/);
  assert.match(f.call('JSON.stringify(downloadErrors)'), /BROWSER_OPEN_FAILED/); assert.doesNotMatch(f.call('JSON.stringify(downloadErrors)'), /private|secret|token/);
});

test('下载安装包的迟到完成不在锁屏或退出后打开访达', async () => {
  for (const lifecycle of ['lock', 'quit']) {
    let finish;
    const f = await fixture({ download: () => new Promise(resolve => { finish = resolve; }) });
    await f.call('checkForUpdates(true)');
    const pending = f.invoke('pet:about-release', null, f.call('aboutWindow.webContents'));
    if (lifecycle === 'lock') f.powerMonitor.emit('lock-screen');
    else f.app.emit('before-quit');
    finish({ state: 'completed', path: '/fixture/late.dmg' });
    await pending;
    assert.deepEqual(f.revealed, [], lifecycle);
    assert.equal(f.external.length, 0); assert.equal(f.call('downloadFlight'), null);
  }
});

test('正式安装版延迟检测与六小时轮询，关闭取消定时；迟到检测不在锁屏或退出后弹窗', async () => {
  const f = await fixture({ consent: async () => ({ response: 0 }) });
  f.app.isPackaged = true;
  f.app.getLoginItemSettings = () => ({ openAtLogin: false });
  f.call('scheduleUpdateCheck()');
  f.advanceTo(29999); await flush(); assert.equal(f.updateChecks.length, 0);
  f.advanceTo(30000); await flush(); await flush();
  assert.equal(f.updateChecks.length, 1);
  f.advanceTo(30000 + 6 * 60 * 60 * 1000); await flush(); await flush();
  assert.equal(f.updateChecks.length, 2);
  assert.equal(f.call('aboutUpdateState.state'), 'ready');
  assert.equal(f.dialogs.length, 0);
  assert.equal(f.saved.at(-1).lastUpdateNotifiedVersion, '0.3.26');
  f.call('setAutoUpdateCheck(false)');
  assert.equal(f.call('updateTimer'), null);
  let complete;
  const waiting = await fixture({ updateFetch: version => new Promise(resolve => {
    complete = () => resolve({ currentVersion: version, latestVersion: '0.3.26', hasUpdate: true,
      url: 'https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/tag/v0.3.26' });
  }) });
  const first = waiting.call('checkForUpdates()');
  const second = waiting.call('checkForUpdates(true)');
  assert.equal(first, second); await flush();
  assert.equal(waiting.updateChecks.length, 1);
  waiting.powerMonitor.emit('lock-screen');
  complete(); await first;
  assert.equal(waiting.dialogs.length, 0);
  assert.equal(waiting.call('aboutUpdateState.state'), 'idle', '锁屏后的迟到查询也须解除检查中状态');
  waiting.app.emit('before-quit');
  await waiting.call('checkForUpdates(true)');
  assert.equal(waiting.dialogs.length, 0);
});

test('更新查询失败不展示旧报告为最新，错误内容不进入提示', async () => {
  let calls = 0;
  const f = await fixture({ consent: async () => ({ response: 0 }), updateFetch: async currentVersion => {
    if (++calls > 1) throw new Error('PRIVATE_NETWORK_DETAILS');
    return { currentVersion, latestVersion: currentVersion, hasUpdate: false,
      url: 'https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/tag/v0.3.25' };
  } });
  await f.call('checkForUpdates(true)');
  f.advanceTo(60001);
  await f.call('checkForUpdates(true)');
  assert.equal(f.call('aboutUpdateState.state'), 'error');
  assert.equal(f.call('aboutUpdateState.message'), '暂时无法检查更新，请检查网络后重试。');
  assert.equal(f.call('JSON.stringify(aboutUpdateState)').includes('PRIVATE_NETWORK_DETAILS'), false);
  await f.call('checkForUpdates(true)');
  assert.equal(f.call('aboutUpdateState.message'), '刚刚检查过更新，请稍等一分钟后再试。');
  assert.equal(f.updateChecks.length, 2);
});

test('桌面新版气泡只主动出现一次，可信当前按钮打开关于页，菜单标记保留', async () => {
  const f = await fixture();
  await f.call('checkForUpdates()');
  const shown = f.bubble.shows.at(-1);
  assert.equal(shown.text, '球球有新版本 0.3.26');
  assert.equal(f.call('aboutWindow'), null);
  assert.equal(f.saved.at(-1).lastUpdateNotifiedVersion, '0.3.26');
  await f.call('checkForUpdates()');
  assert.equal(f.bubble.shows.length, 1);
  f.send('pet:bubble-reply', { id: shown.id, action: 'app-update-open' }, {});
  assert.equal(f.call('aboutWindow'), null);
  f.send('pet:bubble-reply', { id: shown.id + 1, action: 'app-update-open' }, f.bubble);
  assert.equal(f.call('aboutWindow'), null);
  f.send('pet:bubble-reply', { id: shown.id, action: 'app-update-open', url: 'https://untrusted.invalid/' }, f.bubble);
  await flush();
  assert.equal(f.call('aboutWindow.isVisible()'), true);
  assert.equal(f.call('aboutUpdateState.latestVersion'), '0.3.26');
  assert.equal(f.external.length, 0);
  assert.equal(menuItem(f, 'update-check').label, '更新球球至 0.3.26');
  const menu = f.call('menuTemplate()');
  assert.equal(menu[0].id, 'update-check');
  assert.equal(menu[1].type, 'separator');
  assert.equal(menu[2].id, 'global-settings');
  assert.equal(menu.filter(item => item.id === 'update-check').length, 1);
  const count = f.windows.length;
  f.send('pet:bubble-reply', { id: shown.id, action: 'app-update-open' }, f.bubble);
  assert.equal(f.windows.length, count);
  const quiet = await fixture();
  await quiet.call('checkForUpdates()');
  const later = quiet.bubble.shows.at(-1);
  quiet.send('pet:bubble-reply', { id: later.id, action: 'app-update-dismiss' }, quiet.bubble);
  assert.equal(quiet.call('aboutWindow'), null);
  assert.equal(quiet.bubble.getWindow().isVisible(), false);
  assert.equal(menuItem(quiet, 'update-check').label, '更新球球至 0.3.26');
  const quietMenu = quiet.call('menuTemplate()');
  assert.equal(quietMenu[0].id, 'update-check');
  assert.equal(quietMenu[1].type, 'separator');
  assert.equal(quietMenu.filter(item => item.id === 'update-check').length, 1);
});

test('新版在会话内提示并保留菜单标记，失败不丢已知新版，点击入口只接受当前可见会话', async () => {
  let requests = 0;
  const f = await fixture({ updateFetch: async currentVersion => {
    if (++requests === 2) throw new Error('PRIVATE_NETWORK_DETAILS');
    return { currentVersion, latestVersion: requests === 3 ? currentVersion : '0.3.26',
      hasUpdate: requests !== 3, url: 'https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/tag/v0.3.26' };
  } });
  menuItem(f, 'chat-open').click();
  const sender = f.chatWindow.getWindow().webContents;
  assert.equal(await f.invoke('pet:chat-open-update', undefined, sender), false);
  await f.call('checkForUpdates()');
  assert.equal(f.call('aboutWindow'), null, '聊天可见时只显示会话提示，不抢开关于窗口');
  assert.equal(f.chatWindow.updates.at(-1).appUpdate.latestVersion, '0.3.26');
  assert.equal(f.saved.at(-1).lastUpdateNotifiedVersion, '0.3.26');
  assert.match(menuItem(f, 'update-check').label, /更新球球至 0\.3\.26/);
  f.chat.change({ ...f.chat.state, busy: true });
  assert.equal(f.chatWindow.updates.at(-1).appUpdate.latestVersion, '0.3.26', '流式会话状态不丢新版提示');
  assert.deepEqual(f.chat.sends, [], '版本检测不会作为消息发给模型');
  assert.equal(await f.invoke('pet:chat-open-update', 'https://untrusted.invalid/', f.pet.webContents), false);
  assert.equal(await f.invoke('pet:chat-open-update', 'https://untrusted.invalid/', sender), true);
  assert.equal(f.call('aboutUpdateState.latestVersion'), '0.3.26');
  assert.equal(f.external.length, 0, '查看更新只打开关于页，不接受传入的网址');
  f.advanceTo(60001);
  await f.call('checkForUpdates()');
  assert.match(menuItem(f, 'update-check').label, /更新球球至 0\.3\.26/);
  assert.equal((await f.invoke('pet:chat-get', undefined, sender)).appUpdate.latestVersion, '0.3.26');
  menuItem(f, 'update-check').click();
  await flush();
  assert.equal(requests, 2, '已知新版入口不依赖再次联网');
  assert.equal(f.call('aboutUpdateState.hasUpdate'), true);
  f.send('pet:chat-close', undefined, sender);
  assert.equal(await f.invoke('pet:chat-open-update', undefined, sender), false);
  menuItem(f, 'chat-open').click();
  f.advanceTo(120002);
  await f.call('checkForUpdates()');
  assert.equal((await f.invoke('pet:chat-get', undefined, sender)).appUpdate, null);
  assert.equal(menuItem(f, 'update-check').label, '检查更新');
  const currentMenu = f.call('menuTemplate()');
  assert.equal(currentMenu[0].id, 'global-settings');
  assert.equal(currentMenu.at(-2).id, 'update-check');
  assert.equal(currentMenu.filter(item => item.id === 'update-check').length, 1);
  assert.equal(f.call('aboutUpdateState.hasUpdate'), false);
  assert.equal(await f.invoke('pet:chat-open-update', undefined, sender), false);
  f.powerMonitor.emit('lock-screen');
  assert.equal(await f.invoke('pet:chat-open-update', undefined, sender), false);
});

test('API 常驻独立于套餐，失败刷新有间隔，隐藏与关闭清理', async () => {
  const f = await fixture();
  assert.equal(f.apiLabel.visible, false);
  assert.equal(f.apiUsage.refreshes, 0);
  const item = menuItem(f, 'openai-api-visible');
  assert.notEqual(item.enabled, false);
  item.click({ checked: true });
  assert.equal(f.apiLabel.visible, true);
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.saved.at(-1).openaiApiAlwaysVisible, true);
  const labelShows = f.apiLabel.shows.length;
  assert.equal(f.call("setInterfaceAppearance('dark')"), true);
  assert.equal(f.apiLabel.options.getAppearance(), 'dark');
  assert.ok(f.apiLabel.shows.length > labelShows, '全局切换立即同步独立 API 卡片');
  assert.equal(f.saved.at(-1).openaiApiAlwaysVisible, true);
  assert.equal(f.connections.length, 0);
  const failed = { connected: true, busy: false, report: null, error: '未更新', config: {} };
  f.apiUsage.change(failed);
  assert.equal(f.apiUsage.refreshes, 1);
  f.apiUsage.change(failed);
  f.call('syncApiUsageLabel()');
  assert.equal(f.apiUsage.refreshes, 1, '报告失败不能形成立即重试循环');
  f.advanceTo(300000);
  assert.equal(f.apiUsage.refreshes, 2);
  f.powerMonitor.emit('lock-screen');
  assert.equal(f.apiLabel.visible, false);
  f.advanceTo(600000);
  assert.equal(f.apiUsage.refreshes, 2, '锁屏不查询');
  f.powerMonitor.emit('unlock-screen');
  assert.equal(f.apiLabel.visible, true);
  assert.equal(f.apiUsage.refreshes, 3);
  f.pet.hide();
  assert.equal(f.apiLabel.visible, false);
  f.call('restorePet()');
  assert.equal(f.apiLabel.visible, true);
  item.click({ checked: false });
  assert.equal(f.apiLabel.visible, false);
  assert.equal(f.call('apiRefreshTimer'), null);
  f.app.emit('before-quit');
  assert.equal(f.apiLabel.destroys, 1);
});

test('ZCode follows the lowest visible Codex or API face and API layout changes trigger its reflow', async () => {
  const f = await fixture();
  f.call('zcodeLink = { moves: 0, reposition() { this.moves++; } }');
  f.apiLabel.options.onLayout();
  assert.equal(f.call('zcodeLink.moves'), 1);
  const codex = { x: 400, y: 300, width: 124, height: 28 };
  const api = { x: 400, y: 336, width: 124, height: 28 };
  f.quotaLabel.getVisibleBounds = () => codex;
  f.apiLabel.getVisibleBounds = () => api;
  assert.deepEqual(f.call('zcodeQuotaStackBounds()'), api);
  f.apiLabel.getVisibleBounds = () => null;
  assert.deepEqual(f.call('zcodeQuotaStackBounds()'), codex, 'API off restores the gap immediately below Codex');
  f.apiLabel.getVisibleBounds = () => ({ ...api, y: 240 });
  assert.deepEqual(f.call('zcodeQuotaStackBounds()'), codex, 'an API fallback above Codex does not move ZCode above the column');
  f.quotaLabel.getVisibleBounds = () => null;
  assert.equal(f.call('zcodeQuotaStackBounds().y'), 240, 'an independently visible API card also anchors ZCode');
  f.call('zcodeLink = null'); assert.doesNotThrow(() => f.apiLabel.options.onLayout());
});

test('free three-card coordination reflows once per stable size plan and retains a compact subset when a participant hides',async()=>{
  const f=await fixture();const metrics={width:128,height:32,inset:2};
  f.quotaLabel.getLayoutMetrics=()=>metrics;f.apiLabel.getLayoutMetrics=()=>metrics;
  f.call('zcodeLink={...zcodeLink,moves:0,getLayoutMetrics:()=>({width:128,height:32,inset:2}),reposition(){this.moves++;syncQuotaFreeStack();}}');
  f.call('syncQuotaFreeStack()');assert.equal(f.call('zcodeLink.moves'),1,'reentrant layout notifications do not recurse');
  f.call('syncQuotaFreeStack()');assert.equal(f.call('zcodeLink.moves'),1,'same geometry has no further reflow');
  assert.equal(f.call('quotaFreeStackPlan().placement'),'below');
  f.pet.bounds.y=500;f.call('syncQuotaFreeStack()');assert.equal(f.call('quotaFreeStackPlan().placement'),'above');
  assert.equal(f.call('zcodeLink.moves'),2);
  f.apiLabel.getLayoutMetrics=()=>null;f.call('syncQuotaFreeStack()');assert.deepEqual(Object.keys(f.call('quotaFreeStackPlan().cards')),['codex','zcode']);
  assert.equal(f.call('zcodeLink.moves'),3);f.call('syncQuotaFreeStack()');assert.equal(f.call('zcodeLink.moves'),3);
  f.apiLabel.getLayoutMetrics=()=>metrics;f.call("edgeTuck.dock('left');edgeTuck.sampleCursor({x:petWindow.getBounds().x+10,y:petWindow.getBounds().y+petWindow.getBounds().height/2})");
  const peek = f.call('quotaFreeStackPlan()');
  assert.deepEqual(Object.keys(peek.cards), ['codex','api','zcode']);
  const faces = Object.values(peek.cards).map(row => row.face);
  assert(faces.every(face => face.x === faces[0].x), 'peek consumes one shared column');
  for (let i=1;i<faces.length;i++) assert.equal(faces[i].y-faces[i-1].y-faces[i-1].height,8);
});

test('所有 Codex 设置只保留一个顶层入口并完整归入子菜单', async () => {
  const f = await fixture({ codexEnabled: true });
  const menu = f.call('menuTemplate()');
  const group = menu.find(item => item.id === 'codex-menu');
  assert.ok(group);
  assert.equal(group.label, 'Codex 与 API');
  assert.equal(JSON.stringify(menu.filter(item => String(item.id || '').startsWith('codex-')).map(item => item.id)),
    JSON.stringify(['codex-menu']));
  assert.equal(JSON.stringify(group.submenu.filter(item => item.id).map(item => item.id)), JSON.stringify([
    'codex-enabled', 'codex-task-names', 'codex-quota-visible', 'codex-quota-fun', 'codex-quota-settings', 'openai-api-menu', 'codex-trend-open', 'codex-tasks-open', 'codex-status'
  ]));
  assert.equal(group.submenu.find(item => item.id === 'codex-enabled').label, '启用 Codex 联动');
  assert.equal(group.submenu[1].type, 'separator', '总开关与依赖设置分隔');
  assert.equal(menuItem(f, 'codex-task-names').label, '任务完成提醒显示名称');
  assert.equal(menuItem(f, 'codex-quota-visible').label, '显示 Codex 额度');
  assert.equal(menuItem(f, 'codex-quota-settings').label, '经典额度卡设置');
  assert.deepEqual(Array.from(menuItem(f, 'codex-quota-settings').submenu, item => item.id),
    ['codex-extra-credits', 'codex-quota-period', 'codex-quota-label-size']);
  assert.deepEqual(Array.from(menuItem(f, 'openai-api-menu').submenu, item => item.id),
    ['openai-api-usage', 'openai-api-visible']);
  assert.equal(menuItem(f, 'openai-api-visible').label, '显示 API 本月费用卡');
  assert.equal(findMenuItem(menu, 'codex-quota-appearance'), null);
  assert.equal(findMenuItem(menu, 'notes-appearance'), null);
});

test('新额度样式停用经典卡菜单，Codex 宠物支持四种圆环且仅液态池临时回退卡片', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000, windows: [
    { id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 74, resetsAt: 1800018000000 },
    { id: 'codex:secondary', label: 'Codex', windowMinutes: 10080, remaining: 38, resetsAt: 1800604800000 }
  ] });
  f.call("settings.quotaDisplay=QuotaDisplay.normalize({style:'ring',period:'weekly',showNumbers:false});syncQuotaLabel();refreshTrayMenu()");
  const effect = () => f.pet.messages.filter(item => item.channel === 'pet:quota-display').at(-1).packet;
  assert.equal(effect().config.style, 'ring'); assert.equal(effect().visible, true);
  assert.equal(f.quotaLabel.visible, false, '数字关闭时只显示球球光环');
  for (const id of ['codex-quota-settings', 'codex-extra-credits', 'codex-quota-period', 'codex-quota-label-size',
    'codex-quota-auto', 'codex-quota-five-hour', 'codex-quota-weekly', 'codex-quota-label-standard', 'codex-quota-label-compact']) {
    assert.equal(menuItem(f, id).enabled, false, `${id} 不应修改另一个展示样式`);
  }
  assert.equal(menuItem(f, 'codex-quota-visible').enabled, true);
  const writes = f.saved.length;
  f.call(`settings.customization.appearance=normalizeAppearance({shape:'codex-pet',codexPetId:'codex-${'a'.repeat(64)}'});syncQuotaLabel();refreshTrayMenu()`);
  for (const style of ['ring', 'duo', 'split', 'stages']) {
    f.call(`settings.quotaDisplay=QuotaDisplay.normalize({style:'${style}',period:'weekly',showNumbers:false});syncQuotaLabel();refreshTrayMenu()`);
    assert.equal(effect().config.style, style, `${style} 保留 Codex 宠物圆环`);
    assert.equal(effect().visible, true); assert.equal(f.quotaLabel.visible, false, '数字关闭不额外显示经典卡');
    assert.equal(menuItem(f, 'codex-quota-settings').enabled, false);
    assert.equal(f.call('settings.quotaDisplay.style'), style);
    f.call('settings.quotaDisplay.showNumbers=true;syncQuotaLabel()');
    assert.equal(f.quotaLabel.visible, true, '数字开启时保留独立数字卡');
    assert.equal(f.quotaLabel.shows.at(-1).display, 'numbers');
  }
  f.call("settings.quotaDisplay=QuotaDisplay.normalize({style:'pool',period:'weekly',showNumbers:false});syncQuotaLabel();refreshTrayMenu()");
  assert.equal(effect().config.style, 'card'); assert.equal(f.quotaLabel.visible, true, '液态池仅用于球球，Codex 宠物显示经典卡');
  assert.equal(menuItem(f, 'codex-quota-settings').enabled, true);
  assert.equal(f.call('settings.quotaDisplay.style'), 'pool');
  f.call('openCustomization()');
  const editor = f.call('customizationWindow');
  const preview = await f.invoke('pet:customization-get', null, editor.webContents);
  assert.equal(preview.quotaDisplay.style, 'pool', '重新打开设置仍读取用户选择');
  assert.equal(preview.quotaDisplay.period, 'weekly');
  f.call("settings.customization.appearance=normalizeAppearance({shape:'classic'});syncQuotaLabel();refreshTrayMenu()");
  assert.equal(effect().config.style, 'pool'); assert.equal(effect().config.period, 'weekly');
  assert.equal(f.quotaLabel.visible, false); assert.equal(menuItem(f, 'codex-quota-settings').enabled, false);
  assert.equal(f.saved.length, writes, '有效样式回退不能覆盖持久偏好');
});

test('保存额度样式立即广播到桌面，单周套餐不显示空5h且不受旧周期设置影响', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, codexQuotaPeriod: 'fiveHour' });
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000, windows: [
    { id: 'codex:secondary', label: 'Codex', windowMinutes: 10080, remaining: 90, resetsAt: 1800604800000 }
  ] });
  assert.equal(f.call("saveCustomization(settings.customization,false,{style:'split',period:'fiveHour',showNumbers:true})"), true);
  assert.equal(f.saved.at(-1).quotaDisplay.style, 'split');
  const effect = f.pet.messages.filter(item => item.channel === 'pet:quota-display').at(-1).packet;
  assert.equal(effect.config.style, 'split'); assert.equal(effect.visible, true);
  assert.deepEqual(Array.from(f.quotaLabel.shows.at(-1).numberPeriods), ['weekly']);
  assert.equal(f.quotaLabel.shows.at(-1).items.length, 1);
  assert.equal(f.quotaLabel.shows.at(-1).items[0].remaining, 90);
  assert.equal(f.quotaLabel.options.getSize(), 'compact');
  assert.equal(f.call("saveCustomization(settings.customization,false,{style:'ring',showNumbers:false})"), true);
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.pet.messages.filter(item => item.channel === 'pet:quota-display').at(-1).packet.config.style, 'ring');
});

test('守护战打开与刷新沿用当前额度样式的周期，不被旧卡片周期切换重置', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, codexQuotaPeriod: 'weekly' });
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000, windows: [
    { id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 70, resetsAt: 1800003600000 },
    { id: 'codex:secondary', label: 'Codex', windowMinutes: 10080, remaining: 90, resetsAt: 1800604800000 }
  ] });
  f.call('quotaGuard = { close() {}, update(model) { globalThis.guardUpdated = model; }, open(model) { globalThis.guardOpened = model; return true; } }');
  for (const [style, periods] of [['ring', [300]], ['pool', [300]], ['duo', [300, 10080]], ['card', [10080]]]) {
    f.call(`settings.quotaDisplay = QuotaDisplay.normalize({style:'${style}', showNumbers:true}); syncQuotaLabel()`);
    assert.equal(f.call('openQuotaGuard()'), true);
    assert.deepEqual(JSON.parse(f.call('JSON.stringify(guardOpened.items.map(item => item.windowMinutes))')), periods);
    assert.equal(f.call('JSON.stringify(guardOpened)'), JSON.stringify(f.quotaLabel.shows.at(-1)));
    f.call('syncQuotaLabel()');
    assert.equal(f.call('JSON.stringify(guardOpened)'), f.call('JSON.stringify(guardUpdated)'));
  }
});

test('额度趣味开关默认勾选，菜单保存后启动保持关闭，保存失败保留原值', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const item = menuItem(f, 'codex-quota-fun');
  assert.equal(item.label, '额度趣味互动');
  assert.equal(item.type, 'checkbox');
  assert.equal(item.checked, true);
  item.click({ checked: false });
  assert.equal(f.saved.at(-1).codexQuotaFunEnabled, false);
  assert.equal(menuItem(f, 'codex-quota-fun').checked, false);
  assert.equal(f.call('canShowQuotaGuard()'), false);
  const restarted = await fixture({ loadedSettings: f.saved.at(-1) });
  assert.equal(menuItem(restarted, 'codex-quota-fun').checked, false);
  menuItem(restarted, 'codex-quota-fun').click({ checked: true });
  assert.equal(restarted.saved.at(-1).codexQuotaFunEnabled, true);
  const failed = await fixture({ codexEnabled: true, saveError: Error('QUOTA_FUN_WRITE_FAILURE') });
  menuItem(failed, 'codex-quota-fun').click({ checked: false });
  assert.equal(menuItem(failed, 'codex-quota-fun').checked, true);
});

test('经典卡及五种新样式都能直接切换趣味互动，保留数字显隐、周期及经典专属禁用', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, codexQuotaPeriod: 'weekly' });
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000, windows: [
    { id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 70, resetsAt: 1800003600000 },
    { id: 'codex:secondary', label: 'Codex', windowMinutes: 10080, remaining: 90, resetsAt: 1800604800000 }
  ] });
  for (const style of ['card', 'ring', 'duo', 'split', 'stages', 'pool']) for (const showNumbers of [false, true]) {
    f.call(`settings.quotaDisplay = QuotaDisplay.normalize({style:'${style}', period:'weekly', showNumbers:${showNumbers}}); syncQuotaLabel(); refreshTrayMenu()`);
    const group = menuItem(f, 'codex-menu');
    const fun = group.submenu.find(item => item.id === 'codex-quota-fun');
    assert.equal(fun?.enabled, true, `${style} 趣味开关不依赖经典卡父菜单`);
    const before = f.call('JSON.stringify(quotaLabelModel())');
    const visible = style === 'card' || showNumbers;
    fun.click({ checked: false });
    assert.equal(f.saved.at(-1).codexQuotaFunEnabled, false);
    assert.equal(f.quotaLabel.options.getGuardEntry(), false);
    assert.equal(f.call('canShowQuotaGuard()'), false);
    assert.equal(f.call('openQuotaGuard()'), false, '关闭后不能通过旧入口打开游戏');
    assert.equal(f.quotaLabel.visible, visible, `${style} 保留原数字显隐`);
    assert.equal(f.call('JSON.stringify(quotaLabelModel())'), before, '趣味开关不改当前周期和额度模型');
    assert.equal(f.call('settings.quotaDisplay.style'), style);
    assert.equal(f.call('settings.quotaDisplay.showNumbers'), showNumbers);
    assert.equal(f.quotaLabel.options.getSize(), style === 'card' ? 'standard' : 'compact');
    for (const id of ['codex-quota-settings', 'codex-extra-credits', 'codex-quota-period', 'codex-quota-label-size']) {
      assert.equal(menuItem(f, id).enabled, style === 'card', `${id} 仍仅用于经典卡`);
    }
    menuItem(f, 'codex-quota-fun').click({ checked: true });
    assert.equal(f.saved.at(-1).codexQuotaFunEnabled, true);
    assert.equal(f.quotaLabel.options.getGuardEntry(), true);
    assert.equal(f.quotaLabel.visible, visible);
    assert.equal(f.call('quotaGuard.getWindow()'), null, '恢复趣味开关不自动创建游戏');
    assert.equal(f.call('JSON.stringify(quotaLabelModel())'), before);
  }
});

test('原生 smoke 的受控闭包可精确恢复尺寸与空坐标设置且不移动窗口', async () => {
  const f = await fixture();
  const before = f.pet.getBounds();
  assert.equal(f.call("restoreSmokePetSettings({ size: 'tiny', x: null, y: null })"), true);
  assert.deepEqual(f.pet.getBounds(), before, '设置恢复闭包不能替代真实窗口恢复入口');
  assert.deepEqual({ size: f.saved.at(-1).size, x: f.saved.at(-1).x, y: f.saved.at(-1).y },
    { size: 'tiny', x: null, y: null });
  const savedCount = f.saved.length;
  assert.equal(f.call("restoreSmokePetSettings({ size: 'invalid', x: 1, y: 2 })"), false);
  assert.equal(f.saved.length, savedCount, '非法恢复值不能落盘');
});

test('任务名称开关保存成功才更新偏好和菜单，失败时完整回滚', async () => {
  const f = await fixture({ codexEnabled: true });
  const ack = queueCodexCompletion(f);
  f.send('pet:codex-motion-ready', ack);
  const shown = f.bubble.shows.at(-1);
  const commands = f.commands.length;
  const timers = f.timers.size;
  assert.equal(f.call('setCodexTaskNameInAlerts(true)'), true);
  assert.equal(f.saved.at(-1).codexTaskNameInAlerts, true);
  assert.equal(menuItem(f, 'codex-task-names').checked, true);
  const updated = f.bubble.shows.at(-1);
  assert.equal(updated.id, shown.id);
  assert.equal(updated.text, '《测试任务》有结果啦\n去看看？');
  assert.equal(f.commands.length, commands, '原位更新不应新发身体动作命令');
  assert.equal(f.timers.size, timers, '原位更新不应重启身体动作');
  assert.equal(f.call('setCodexTaskNameInAlerts(false)'), true);
  assert.equal(f.bubble.shows.at(-1).id, shown.id);
  assert.equal(f.bubble.shows.at(-1).text, '这轮有结果啦，去看看？');

  const failed = await fixture({ codexEnabled: true, saveError: new Error('PRIVATE_SETTINGS_FAILURE') });
  const failedAck = queueCodexCompletion(failed);
  failed.send('pet:codex-motion-ready', failedAck);
  const failedShown = failed.bubble.shows.at(-1);
  const beforeShows = failed.bubble.shows.length;
  assert.equal(failed.call('setCodexTaskNameInAlerts(true)'), false);
  assert.equal(menuItem(failed, 'codex-task-names').checked, false);
  assert.equal(failed.bubble.shows.length, beforeShows);
  assert.equal(failed.bubble.shows.at(-1).id, failedShown.id);
});

test('已保存的任务名称开关启动即生效', async () => {
  const f = await fixture({ codexEnabled: true, codexTaskNameInAlerts: true });
  const ack = queueCodexCompletion(f);
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.bubble.shows.at(-1).text, '《测试任务》有结果啦\n去看看？');
  assert.equal(menuItem(f, 'codex-task-names').checked, true);
});

test('已有执行中任务会同步给球球页面，结束后归零', async () => {
  const f = await fixture({ codexEnabled: true });
  const settingsPackets = () => f.pet.messages.filter(message => message.channel === 'pet:codex-settings');
  assert.equal(settingsPackets().at(-1).packet.activeTaskCount, 0);
  f.connections[0].callbacks.onTask({
    id: TASK_ID, title: '正在处理', state: 'active', turnId: 'turn-working', baseline: true
  });
  assert.equal(settingsPackets().at(-1).packet.activeTaskCount, 1);
  f.connections[0].callbacks.onTask({
    id: TASK_ID, title: '正在处理', state: 'completed', turnId: 'turn-working'
  });
  assert.equal(settingsPackets().at(-1).packet.activeTaskCount, 0);
});

test('Codex 额度菜单只在总联动开启时可操作，周期为互斥单选', async () => {
  const off = await fixture();
  const offMenu = off.call('menuTemplate()');
  assert.equal(findMenuItem(offMenu, 'codex-quota-visible').enabled, false);
  assert.equal(findMenuItem(offMenu, 'codex-quota-period').enabled, false);
  assert.equal(off.call("setCodexPreference('codexQuotaAlwaysVisible', true)"), false);
  assert.equal(off.saved.length, 0);
  for (const id of ['codex-task-names', 'codex-quota-visible', 'codex-quota-fun', 'codex-quota-settings', 'codex-extra-credits', 'codex-quota-period', 'codex-quota-label-size']) {
    assert.equal(menuItem(off, id).enabled, false, id + '依赖总联动');
  }
  for (const id of ['openai-api-menu', 'openai-api-usage', 'openai-api-visible']) {
    assert.notEqual(menuItem(off, id).enabled, false, id + '独立于Codex');
  }
  assert.equal(off.call("setCodexTaskNameInAlerts(true)"), false);
  assert.equal(off.call("setCodexPreference('codexShowExtraCredits', false)"), false);
  assert.equal(off.call("setCodexPreference('codexQuotaFunEnabled', false)"), false);
  assert.equal(off.saved.length, 0, 'disabled菜单调用仍受主进程保护');

  const f = await fixture({ codexEnabled: true, codexQuotaPeriod: 'weekly' });
  const menu = f.call('menuTemplate()');
  const visible = findMenuItem(menu, 'codex-quota-visible');
  const period = findMenuItem(menu, 'codex-quota-period');
  assert.equal(visible.checked, false);
  assert.equal(visible.enabled, true);
  assert.equal(period.enabled, true);
  assert.equal(JSON.stringify(period.submenu.filter(item => item.checked).map(item => item.id)), JSON.stringify(['codex-quota-weekly']));
  assert.equal(f.call("setCodexPreference('codexQuotaPeriod', 'fiveHour')"), true);
  assert.equal(f.saved.at(-1).codexQuotaPeriod, 'fiveHour');
  assert.deepEqual(f.preferences.at(-1), {
    taskNameInAlerts: false, quotaAlwaysVisible: false, quotaPeriod: 'fiveHour'
  });
  assert.equal(menuItem(f, 'codex-quota-period').submenu.find(item => item.checked).id, 'codex-quota-five-hour');
});

test('额度卡片大小为标准和小巧两档，只在保存成功后切换', async () => {
  const off = await fixture();
  assert.equal(menuItem(off, 'codex-quota-label-size').enabled, false);

  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const menu = menuItem(f, 'codex-quota-label-size');
  assert.equal(menu.label, '额度卡片大小');
  assert.equal(menu.submenu.find(item => item.checked).id, 'codex-quota-label-standard');
  assert.equal(f.call("setCodexPreference('codexQuotaLabelSize', 'compact')"), true);
  assert.equal(f.saved.at(-1).codexQuotaLabelSize, 'compact');
  assert.equal(menuItem(f, 'codex-quota-label-size').submenu.find(item => item.checked).id, 'codex-quota-label-compact');
  assert.ok(f.quotaLabel.shows.length > 0, '尺寸切换后应立即刷新常驻卡片');

  const failed = await fixture({ codexEnabled: true, saveError: new Error('SIZE_WRITE_FAILURE') });
  assert.equal(failed.call("setCodexPreference('codexQuotaLabelSize', 'compact')"), false);
  assert.equal(menuItem(failed, 'codex-quota-label-size').submenu.find(item => item.checked).id, 'codex-quota-label-standard');
});

test('全局外观不依赖Codex或色弱模式，旧额度调用兼容且失败不改变全局或常驻卡', async () => {
  const off = await fixture();
  assert.notEqual(menuItem(off, 'color-appearance').enabled, false);
  assert.equal(findMenuItem(off.call('menuTemplate()'), 'codex-quota-appearance'), null);
  assert.equal(off.call("setCodexPreference('codexQuotaAppearance', 'light')"), true);
  assert.equal(off.nativeTheme.themeSource, 'light'); assert.equal(off.connections.length, 0);
  for (const mode of ['standard', 'accessible']) {
    const f = await fixture({ colorMode: mode, codexEnabled: true, codexQuotaAlwaysVisible: true });
    const menu = menuItem(f, 'color-appearance');
    assert.equal(menu.label, '外观（所有窗口）');
    assert.equal(menu.submenu.find(item => item.checked).id, 'color-appearance-system');
    assert.equal(f.call("setCodexPreference('codexQuotaAppearance', 'dark')"), true);
    assert.equal(f.saved.at(-1).codexQuotaAppearance, 'dark');
    assert.equal(f.saved.at(-1).colorMode, mode);
    assert.equal(menuItem(f, 'color-appearance').submenu.find(item => item.checked).id, 'color-appearance-dark');
    assert.ok(f.quotaLabel.shows.length > 0, '外观切换应立即刷新常驻卡片');
    assert.equal(f.pet.colorAppearance, 'dark'); assert.equal(f.notes.options.getAppearance(), 'dark');
    const late = new f.windowClass({ x: 0, y: 0, width: 100, height: 100 });
    late.webContents.emit('did-finish-load'); assert.equal(late.colorAppearance, 'dark');
    assert.equal(f.call("setInterfaceAppearance('dark')"), false, '相同值不重复保存');
    const saves = f.saved.length;
    assert.equal(f.call("setInterfaceAppearance('bad')"), false); assert.equal(f.saved.length, saves);
  }
  const failed = await fixture({ codexEnabled: true, saveError: new Error('APPEARANCE_WRITE_FAILURE') });
  failed.call('writeError = () => {}');
  const shows = failed.quotaLabel.shows.length;
  assert.equal(failed.call("setCodexPreference('codexQuotaAppearance', 'light')"), false);
  assert.equal(menuItem(failed, 'color-appearance').submenu.find(item => item.checked).id, 'color-appearance-system');
  assert.equal(failed.nativeTheme.themeSource, 'system'); assert.equal(failed.quotaLabel.shows.length, shows);
});

test('额外点数默认开启，Pro/Plus 均可显示，缺失不加行，切换刷新且保存失败回滚', async () => {
  const off = await fixture();
  assert.equal(menuItem(off, 'codex-extra-credits').enabled, false);
  assert.equal(menuItem(off, 'codex-extra-credits').checked, true);
  assert.equal(menuItem(off, 'codex-extra-credits').label, '显示额外点数');
  const quota = { updatedAt: 1800000000000, planType: 'pro', credits: { hasCredits: true, unlimited: false, balance: '123.45' },
    windows: [{ id: 'codex:secondary', label: 'Codex', windowMinutes: 10080, remaining: 65, resetsAt: 1800604800000 }] };
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.connections[0].callbacks.onQuota(quota);
  assert.equal(f.quotaLabel.shows.at(-1).extraCredits.balance, '123.45');
  menuItem(f, 'codex-extra-credits').click({ checked: false });
  assert.equal(f.saved.at(-1).codexShowExtraCredits, false);
  assert.equal(menuItem(f, 'codex-extra-credits').checked, false);
  assert.equal(f.quotaLabel.shows.at(-1).extraCredits, undefined);
  menuItem(f, 'codex-extra-credits').click({ checked: true });
  assert.equal(f.quotaLabel.shows.at(-1).extraCredits.balance, '123.45');
  f.connections[0].callbacks.onQuota({ ...quota, planType: 'plus' });
  assert.equal(f.quotaLabel.shows.at(-1).extraCredits.balance, '123.45');
  f.connections[0].callbacks.onQuota({ ...quota, planType: 'plus', credits: null });
  assert.equal(f.quotaLabel.shows.at(-1).extraCredits, undefined);
  assert.equal(f.quotaLabel.shows.at(-1).items.length, 1);
  const failed = await fixture({ codexEnabled: true, saveError: new Error('CREDITS_WRITE_FAILURE') });
  assert.equal(failed.call("setCodexPreference('codexShowExtraCredits', false)"), false);
  assert.equal(menuItem(failed, 'codex-extra-credits').checked, true);
  assert.equal(failed.call('settings.codexShowExtraCredits'), true);
});

test('常驻标签按当前卡片大小构建手动周期模型', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.connections[0].callbacks.onQuota({
    updatedAt: 1800000000000,
    windows: [
      { id: 'codex:primary', label: 'Codex 5 小时', windowMinutes: 300, remaining: 61, resetsAt: 1800003600000 },
      { id: 'codex:secondary', label: 'Codex 7 天', windowMinutes: 10080, remaining: 65, resetsAt: 1800604800000 },
      { id: 'gpt-reserve:primary', label: 'Reserve 5 小时', windowMinutes: 300, remaining: 22, resetsAt: 1800003600000 },
      { id: 'gpt-reserve:secondary', label: 'Reserve 7 天', windowMinutes: 10080, remaining: 100, resetsAt: 1800604800000 },
      { id: 'GPT-5.3-Codex-Spark:secondary', label: 'Spark', windowMinutes: 10080, remaining: 100, resetsAt: 1800604800000 }
    ]
  });
  assert.equal(f.quotaLabel.shows.at(-1).items.length, 2);
  assert.equal(f.call("setCodexPreference('codexQuotaPeriod', 'weekly')"), true);
  const standardModel = f.quotaLabel.shows.at(-1);
  assert.deepEqual(standardModel.items.map(item => [item.label, item.windowMinutes, item.remaining]), [
    ['Codex', 10080, 65]
  ], '标准卡片手动选周额度时只展示所选周期');

  assert.equal(f.call("setCodexPreference('codexQuotaLabelSize', 'compact')"), true);
  const compactModel = f.quotaLabel.shows.at(-1);
  assert.deepEqual(compactModel.items.map(item => [item.label, item.windowMinutes, item.remaining]), [
    ['Codex', 10080, 65], ['Codex', 300, 61]
  ]);
});

test('Codex 额度偏好只在原子保存成功后同步，失败完整回滚', async () => {
  const f = await fixture({ codexEnabled: true, saveError: new Error('PRIVATE_WRITE') });
  assert.equal(f.call("setCodexPreference('codexQuotaAlwaysVisible', true)"), false);
  assert.equal(menuItem(f, 'codex-quota-visible').checked, false);
  assert.equal(f.quotaLabel.shows.length, 0);
  assert.equal(f.call("setCodexPreference('codexQuotaPeriod', 'invalid')"), false);
  assert.equal(menuItem(f, 'codex-quota-period').submenu.find(item => item.checked).id, 'codex-quota-auto');
});

test('额度周期单选只在保存成功后切换，失败同时回滚点击项和新菜单', async () => {
  const failed = await fixture({ codexEnabled: true, saveError: new Error('PERIOD_WRITE_FAILURE') });
  const failedMenu = failed.call('menuTemplate()');
  const failedWeekly = findMenuItem(failedMenu, 'codex-quota-period').submenu
    .find(item => item.id === 'codex-quota-weekly');
  const failedRefreshes = failed.trayMenus.length;
  failedWeekly.checked = true;
  failedWeekly.click(failedWeekly);
  assert.equal(failedWeekly.checked, false, '当次点击项要立即恢复真实旧值');
  assert.ok(failed.trayMenus.length > failedRefreshes, '保存失败也要刷新整个托盘菜单');
  const failedFreshPeriod = findMenuItem(failed.call('menuTemplate()'), 'codex-quota-period');
  assert.equal(failedFreshPeriod.submenu.find(item => item.checked).id, 'codex-quota-auto');

  const success = await fixture({ codexEnabled: true });
  const successMenu = success.call('menuTemplate()');
  const successWeekly = findMenuItem(successMenu, 'codex-quota-period').submenu
    .find(item => item.id === 'codex-quota-weekly');
  successWeekly.checked = true;
  successWeekly.click(successWeekly);
  assert.equal(success.saved.at(-1).codexQuotaPeriod, 'weekly');
  const successFreshPeriod = findMenuItem(success.call('menuTemplate()'), 'codex-quota-period');
  assert.equal(successFreshPeriod.submenu.find(item => item.checked).id, 'codex-quota-weekly');
});

test('关闭 Codex 立即销毁额度标签，重开可自动重建且重复关闭不重复销毁', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true, bubblesEnabled: false,
    consent: async () => ({ response: 0 }) });
  assert.equal(f.quotaLabel.visible, true);
  assert.ok(f.quotaLabel.shows.length > 0);
  assert.equal(f.bubble.shows.length, 0);
  assert.equal(f.call("setCodexPreference('codexQuotaAlwaysVisible', false)"), true);
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.call("setCodexPreference('codexQuotaAlwaysVisible', true)"), true);
  assert.equal(f.quotaLabel.visible, true);
  const shows = f.quotaLabel.shows.length;
  await f.call('setCodexEnabled(false)');
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.quotaLabel.destroys, 1);
  await f.call('setCodexEnabled(false)');
  assert.equal(f.quotaLabel.destroys, 1, '重复关闭不应反复销毁已释放的标签');
  await f.call('setCodexEnabled(true)');
  assert.equal(f.quotaLabel.visible, true);
  assert.ok(f.quotaLabel.shows.length > shows, '重开后 show 应自动重建标签窗口');
  f.app.emit('before-quit');
  assert.equal(f.quotaLabel.destroys, 2, '退出只销毁重建后的当前标签一次');
});

test('额度标签跟随锁屏、休眠、隐藏、窗口和显示器生命周期', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const initialMoves = f.quotaLabel.moves;
  f.pet.emit('move');
  f.pet.emit('resize');
  f.screen.emit('display-added');
  assert.ok(f.quotaLabel.moves >= initialMoves + 3);
  f.powerMonitor.emit('lock-screen');
  assert.equal(f.quotaLabel.visible, false);
  f.powerMonitor.emit('unlock-screen');
  assert.equal(f.quotaLabel.visible, true);
  f.powerMonitor.emit('suspend');
  assert.equal(f.quotaLabel.visible, false);
  f.powerMonitor.emit('resume');
  assert.equal(f.quotaLabel.visible, true);
  f.pet.hide();
  assert.equal(f.quotaLabel.visible, false);
  f.pet.showInactive();
  f.call('syncQuotaLabel(codexCompanion.getSnapshot())');
  assert.equal(f.quotaLabel.visible, true);
  f.call('setAlwaysOnTop(false)');
  assert.equal(f.quotaLabel.topmost.at(-1), false);
  f.app.emit('before-quit');
  assert.ok(f.quotaLabel.destroys > 0);
});

test('额度标签只避让实际可见气泡，气泡显隐后立即重排', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  assert.equal(f.call('quotaObstacleBounds()'), null);
  f.send('pet:say', 'hello');
  assert.equal(JSON.stringify(f.call('quotaObstacleBounds()')), JSON.stringify({ x: -610, y: 0, width: 224, height: 118 }));
  const moves = f.quotaLabel.moves;
  f.call('hideBubble()');
  assert.equal(f.call('quotaObstacleBounds()'), null);
  assert.ok(f.quotaLabel.moves > moves);
});

test('气泡延迟显示和内部自动隐藏时，额度标签都跟随原生可见性事件重排', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const win = f.bubble.getWindow();
  f.bubble.show = function showLater(payload) {
    this.shows.push(payload);
    win.visible = false;
  };
  f.call("showBubble({ id: 'delayed', text: '稍后显示', actions: [], durationMs: 1000 })");
  await flush();
  const beforeShow = f.quotaLabel.moves;
  win.visible = true;
  win.emit('show');
  assert.equal(f.quotaLabel.moves, beforeShow + 1, '真正 show 时再重排');
  const beforeHide = f.quotaLabel.moves;
  win.visible = false;
  win.emit('hide');
  assert.equal(f.quotaLabel.moves, beforeHide + 1, '气泡内部定时 hide 时也重排');
});

test('气泡可见性监听每个窗口只绑定一次，重建后旧窗口事件不影响新窗口', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const first = f.bubble.getWindow();
  f.call("showBubble({ id: 'one', text: '第一次', actions: [], durationMs: 1000 })");
  f.call("showBubble({ id: 'two', text: '第二次', actions: [], durationMs: 1000 })");
  assert.equal(first.listenerCount('show'), 1);
  assert.equal(first.listenerCount('hide'), 1);
  assert.equal(first.listenerCount('closed'), 1);

  const { current } = f.bubble.replaceWindow();
  f.call("showBubble({ id: 'three', text: '新窗口', actions: [], durationMs: 1000 })");
  assert.equal(first.listenerCount('show'), 0, '旧窗口监听需要主动解除');
  assert.equal(current.listenerCount('show'), 1);
  const moves = f.quotaLabel.moves;
  first.emit('hide');
  assert.equal(f.quotaLabel.moves, moves, '旧窗口迟到事件不得扰动新窗口布局');
  current.visible = false;
  current.emit('hide');
  assert.equal(f.quotaLabel.moves, moves + 1);
  current.emit('closed');
  assert.equal(current.listenerCount('show'), 0, '窗口关闭后不留监听');
});

test('气泡显示抛错不穿透且不绑定假窗口，错误记录再抛错也仍重排额度标签', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  let reads = 0;
  f.bubble.show = () => { throw new Error('PRIVATE_BUBBLE_SHOW'); };
  f.bubble.getWindow = () => { reads++; throw new Error('PRIVATE_FAKE_WINDOW'); };
  const moves = f.quotaLabel.moves;
  assert.doesNotThrow(() => f.send('pet:say', 'hello'));
  assert.equal(reads, 0, '显示失败不得继续读取或绑定窗口');
  assert.equal(f.call('bubbleVisibilityBinding'), null);
  assert.ok(f.quotaLabel.moves > moves);
});

test('气泡窗口读取抛错不穿透，显示后仍重排额度标签', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.bubble.getWindow = () => { throw new Error('PRIVATE_BUBBLE_WINDOW'); };
  const moves = f.quotaLabel.moves;
  assert.doesNotThrow(() => f.send('pet:say', 'hello'));
  assert.equal(f.call('bubbleVisibilityBinding'), null);
  assert.ok(f.quotaLabel.moves > moves);
});

test('气泡隐藏抛错不阻断锁屏隐藏额度标签', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  assert.equal(f.quotaLabel.visible, true);
  f.bubble.hide = () => { throw new Error('PRIVATE_BUBBLE_HIDE'); };
  assert.doesNotThrow(() => f.powerMonitor.emit('lock-screen'));
  assert.equal(f.quotaLabel.visible, false);
});

test('气泡重排抛错不阻断窗口移动事件和额度标签重排', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.bubble.reposition = () => { throw new Error('PRIVATE_BUBBLE_REPOSITION'); };
  const moves = f.quotaLabel.moves;
  assert.doesNotThrow(() => f.pet.emit('move'));
  assert.ok(f.quotaLabel.moves > moves);
});

test('气泡销毁抛错不阻断关闭窗口的监听解绑和额度标签销毁', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const win = f.bubble.getWindow();
  f.call("showBubble({ id: 'bind-before-close', text: '绑定后关闭', actions: [], durationMs: 1000 })");
  let destroys = 0;
  f.bubble.destroy = () => { destroys++; throw new Error('PRIVATE_BUBBLE_DESTROY'); };
  f.pet.destroyed = true;
  assert.doesNotThrow(() => f.pet.emit('closed'));
  assert.equal(destroys, 1);
  assert.equal(win.listenerCount('show'), 0);
  assert.equal(win.listenerCount('hide'), 0);
  assert.equal(win.listenerCount('closed'), 0);
  assert.equal(f.quotaLabel.destroys, 1);
});

test('退出时气泡销毁抛错或重入都不阻断额度标签销毁', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  let destroys = 0;
  f.bubble.destroy = () => {
    destroys++;
    if (destroys === 1) f.app.emit('before-quit');
    throw new Error('PRIVATE_REENTRANT_BUBBLE_DESTROY');
  };
  assert.doesNotThrow(() => f.app.emit('before-quit'));
  assert.equal(destroys, 1, '重入退出不得重复销毁气泡');
  assert.equal(f.quotaLabel.destroys, 1);
});

test('置顶原生调用彼此隔离，即使错误记录抛错也仍保存并刷新', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const attempts = [];
  f.pet.setAlwaysOnTop = () => { attempts.push('pet'); throw new Error('PRIVATE_PET_TOPMOST'); };
  f.bubble.setAlwaysOnTop = () => { attempts.push('bubble'); throw new Error('PRIVATE_BUBBLE_TOPMOST'); };
  f.quotaLabel.setAlwaysOnTop = value => { attempts.push(`label:${value}`); throw new Error('PRIVATE_LABEL_TOPMOST'); };
  const saves = f.saved.length;
  const refreshes = f.trayMenus.length;
  assert.doesNotThrow(() => f.call('setAlwaysOnTop(false)'));
  assert.deepEqual(attempts, ['pet', 'bubble', 'label:false']);
  assert.equal(f.saved.length, saves + 1);
  assert.equal(f.saved.at(-1).alwaysOnTop, false);
  assert.ok(f.trayMenus.length > refreshes);
});

test('退出菜单只请求系统退出，真实 before-quit 才一次性安全清理全部资源', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  assert.ok(f.timers.size > 0);
  const exitItem = f.call("menuTemplate().find(item => item.label === '退出球球')");
  exitItem.click();
  assert.equal(f.app.quitCalls, 1);
  assert.equal(f.call('isQuitting'), false, '菜单不得抢先写入退出态');
  assert.equal(f.connections.at(-1).closed, false);
  assert.equal(f.bubble.destroys, 0);
  assert.equal(f.quotaLabel.destroys, 0);

  f.app.emit('before-quit');
  assert.equal(f.call('isQuitting'), true);
  assert.equal(f.connections.at(-1).closed, true);
  assert.equal(f.timers.size, 0);
  assert.equal(f.activity.stops, 1);
  assert.equal(f.bubble.destroys, 1);
  assert.equal(f.quotaLabel.destroys, 1);
  const cleanup = { activity: f.activity.stops, bubble: f.bubble.destroys, label: f.quotaLabel.destroys };
  f.app.emit('before-quit');
  assert.deepEqual({ activity: f.activity.stops, bubble: f.bubble.destroys, label: f.quotaLabel.destroys }, cleanup,
    '重复 before-quit 不得二次伤害已清理资源');
});

test('旧球球窗口迟到的移动、缩放、隐藏和关闭事件不伤害新窗口资源', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const stale = f.call('petWindow = null; createPetWindow()');
  const current = f.call('petWindow = null; createPetWindow()');
  current.emit('ready-to-show');
  current.webContents.emit('did-finish-load');
  f.send('pet:motion-start', { token: 7, action: 'hop' }, current.webContents);
  f.send('pet:say', 'hello', current.webContents);
  const before = { moves: f.bubble.moves, hides: f.bubble.hides, destroys: f.bubble.destroys,
    labelMoves: f.quotaLabel.moves, labelHides: f.quotaLabel.hides, labelDestroys: f.quotaLabel.destroys,
    timers: f.timers.size };
  assert.doesNotThrow(() => stale.emit('move'));
  assert.doesNotThrow(() => stale.emit('resize'));
  assert.doesNotThrow(() => stale.emit('hide'));
  stale.destroyed = true;
  assert.doesNotThrow(() => stale.emit('closed'));
  assert.deepEqual({ moves: f.bubble.moves, hides: f.bubble.hides, destroys: f.bubble.destroys,
    labelMoves: f.quotaLabel.moves, labelHides: f.quotaLabel.hides, labelDestroys: f.quotaLabel.destroys,
    timers: f.timers.size }, before);
  assert.equal(f.call('petWindow') === current, true);
  assert.equal(f.call('codexPageReady'), true);
});

test('球球渲染被终止后自动重载，恢复外观及活动监测而不修改设置', async () => {
  const f = await fixture({ codexEnabled: true });
  f.call('writeError = () => {}');
  let reloads = 0;
  f.pet.webContents.reload = () => { reloads++; f.pet.webContents.emit('did-start-loading'); };
  const before = { settings: f.call('JSON.stringify(settings)'), saves: f.saved.length, starts: f.activity.starts };
  f.pet.webContents.emit('render-process-gone', {}, { reason: 'killed', exitCode: 15 });
  assert.equal(f.call('codexPageReady'), false);
  assert.equal(f.activity.stops, 1);
  f.advanceTo(999); assert.equal(reloads, 0);
  f.advanceTo(1000); assert.equal(reloads, 1);
  f.pet.webContents.emit('did-finish-load');
  assert.equal(f.call('codexPageReady'), true);
  assert.equal(f.activity.starts, before.starts + 1);
  assert.equal(f.pet.messages.filter(m => m.channel === 'pet:settings').at(-1).packet.customization.appearance.shape,
    f.call('settings.customization.appearance.shape'));
  assert.equal(f.call('JSON.stringify(settings)'), before.settings);
  assert.equal(f.saved.length, before.saves);
});

test('渲染恢复不重载已恢复、已替换、已关闭或正在退出的窗口', async () => {
  for (const state of ['recovered', 'replaced', 'closed', 'quitting']) {
    const f = await fixture(); let reloads = 0;
    f.call('writeError = () => {}');
    f.pet.webContents.reload = () => { reloads++; };
    f.pet.webContents.emit('render-process-gone', {}, { reason: 'killed', exitCode: 15 });
    if (state === 'recovered') f.pet.webContents.emit('did-finish-load');
    if (state === 'replaced') f.call('petWindow = null; createPetWindow()');
    if (state === 'closed') f.pet.destroy();
    if (state === 'quitting') f.app.emit('before-quit');
    f.advanceTo(1000);
    assert.equal(reloads, 0, state);
  }
});

test('旧球球窗口迟到的加载和渲染事件不改写新窗口就绪状态', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const stale = f.call('petWindow = null; createPetWindow()');
  const current = f.call('petWindow = null; createPetWindow()');
  current.emit('ready-to-show');
  current.webContents.emit('did-finish-load');
  stale.visible = false;
  current.visible = false;
  const starts = f.activity.starts;
  assert.doesNotThrow(() => stale.emit('ready-to-show'));
  assert.equal(stale.visible, false);
  assert.equal(current.visible, false, '旧 ready 不得错误显示新窗口');
  assert.equal(f.call('codexPageReady'), true);
  stale.webContents.emit('did-start-loading');
  assert.equal(f.call('codexPageReady'), true);
  stale.webContents.emit('did-finish-load');
  assert.equal(f.activity.starts, starts, '旧页面完成不得重启活动监测');
  assert.doesNotThrow(() => stale.webContents.emit('did-fail-load', {}, -7, 'PRIVATE_OLD_LOAD'));
  assert.doesNotThrow(() => stale.webContents.emit('render-process-gone', {}, { reason: 'PRIVATE_OLD_RENDER' }));
  assert.equal(f.call('codexPageReady'), true);
  assert.equal(f.call('petWindow') === current, true);
});

test('旧窗口 loadFile 迟到拒绝不记错或退出，新窗口仍是唯一当前窗口', async () => {
  const f = await fixture();
  const stale = f.call('petWindow = null; createPetWindow()');
  const current = f.call('petWindow = null; createPetWindow()');
  assert.equal(typeof stale.loadFailure, 'function');
  assert.doesNotThrow(() => stale.loadFailure(new Error('PRIVATE_OLD_LOAD_REJECTION')));
  assert.equal(f.call('petWindow') === current, true);
  assert.equal(f.app.quitCalls, 0);
});

test('BrowserWindow 构造器同步重入创建时后一个窗口获胜，旧候选不得覆盖', async () => {
  const f = await fixture();
  let newest = null;
  let reentered = false;
  f.windowClass.onConstruct = () => {
    if (reentered) return;
    reentered = true;
    newest = f.call('createPetWindow()');
  };
  f.call('petWindow = null');
  const returned = f.call('createPetWindow()');
  const outerCandidate = f.windows.at(-2);
  assert.equal(returned, newest);
  assert.equal(f.call('petWindow') === newest, true);
  assert.equal(outerCandidate.destroyed, true, '同步重入后外层候选必须安全作废');
});

test('重复开启只弹一个确认，关闭及退出后的迟到确认不会连接', async () => {
  for (const reason of ['off', 'quit']) {
    let approve;
    const f = await fixture({ consent: () => new Promise(resolve => { approve = resolve; }) });
    assert.equal(f.call('typeof setCodexEnabled'), 'function');
    const pending = f.call('setCodexEnabled(true)');
    await f.call('setCodexEnabled(true)');
    assert.equal(f.consents.length, 1); assert.equal(f.dialogs.length, 0);
    if (reason === 'off') await f.call('setCodexEnabled(false)'); else f.app.emit('before-quit');
    approve({ response: 0 }); await pending;
    assert.equal(f.connections.length, 0);
    assert.equal(f.saved.some(value => value.codexEnabled), false);
  }
});

test('联动确认只接受当前可见可信窗口，显示前和重复回答均无效', async () => {
  const f = await fixture({ consentReady: false, codexQuotaAppearance: 'dark', colorMode: 'accessible' });
  const pending = f.call('setCodexEnabled(true)'), win = f.consents[0];
  assert.equal(win.isVisible(), false); assert.equal(f.connections.length, 0); assert.equal(f.saved.length, 0);
  assert.equal(await f.invoke('pet:codex-consent-get', null, win.webContents), null);
  assert.equal(await f.invoke('pet:codex-consent-answer', true, win.webContents), false);
  assert.equal(await f.invoke('pet:codex-consent-answer', true), false);
  win.emit('ready-to-show'); win.webContents.emit('did-finish-load');
  assert.equal(win.colorAppearance, 'dark');
  assert.ok(win.messages.some(item => item.channel === 'pet:color-mode' && item.packet === 'accessible'));
  const info = await f.invoke('pet:codex-consent-get', null, win.webContents);
  assert.equal(info.appearance.shape, f.call('settings.customization.appearance.shape'));
  assert.equal(win.options.webPreferences.contextIsolation, true); assert.equal(win.options.webPreferences.nodeIntegration, false);
  assert.equal(await f.invoke('pet:codex-consent-answer', 'true', win.webContents), false);
  assert.equal(await f.invoke('pet:codex-consent-answer', true, win.webContents), true);
  assert.equal(await f.invoke('pet:codex-consent-answer', true, win.webContents), false);
  assert.equal(await pending, true); assert.equal(f.connections.length, 1); assert.equal(f.saved.length, 1);
  assert.equal(win.isDestroyed(), true); assert.equal(f.call('codexConsentWindow'), null);
});

test('确认窗口取消、隐藏、锁屏、休眠、退出和加载失败均取消，迟到就绪与旧 sender 不复活', async () => {
  for (const reason of ['cancel', 'close', 'hide', 'off', 'lock', 'suspend', 'quit', 'load-event', 'load-promise', 'crash', 'timeout']) {
    const f = await fixture({ consentReady: false });
    const pending = f.call('setCodexEnabled(true)'), win = f.consents[0];
    if (reason !== 'timeout') win.emit('ready-to-show');
    if (reason === 'cancel') await f.invoke('pet:codex-consent-answer', false, win.webContents);
    else if (reason === 'close') win.close();
    else if (reason === 'hide') win.hide();
    else if (reason === 'off') await f.call('setCodexEnabled(false)');
    else if (reason === 'lock') f.powerMonitor.emit('lock-screen');
    else if (reason === 'suspend') f.powerMonitor.emit('suspend');
    else if (reason === 'quit') f.app.emit('before-quit');
    else if (reason === 'load-event') win.webContents.emit('did-fail-load');
    else if (reason === 'load-promise') win.loadFailure(Error('PRIVATE_LOAD_ERROR'));
    else if (reason === 'crash') win.webContents.emit('render-process-gone');
    else f.advanceTo(30000);
    assert.equal(await pending, false, reason);
    win.emit('ready-to-show');
    assert.equal(win.isDestroyed(), true, reason); assert.equal(win.isVisible(), false, reason);
    assert.equal(await f.invoke('pet:codex-consent-answer', true, win.webContents), false, reason);
    assert.equal(await f.invoke('pet:codex-consent-get', null, win.webContents), null, reason);
    assert.equal(f.connections.length, 0, reason); assert.equal(f.saved.length, 0, reason);
    assert.equal(f.call('settings.codexEnabled'), false, reason);
    assert.equal(f.call('codexConsentFlight'), null, reason); assert.equal(f.call('codexConsentRequest'), null, reason);
    assert.equal(f.timers.size, 0, reason);
  }
});

test('旧确认窗不能回答新一轮确认，锁屏期间不创建确认窗', async () => {
  const f = await fixture({ consentReady: false });
  const first = f.call('setCodexEnabled(true)'), old = f.consents[0];
  old.close(); assert.equal(await first, false);
  const next = f.call('setCodexEnabled(true)'), current = f.consents[1];
  current.emit('ready-to-show');
  assert.equal(await f.invoke('pet:codex-consent-answer', true, old.webContents), false);
  assert.equal(current.isVisible(), true); assert.equal(f.connections.length, 0);
  await f.invoke('pet:codex-consent-answer', false, current.webContents); assert.equal(await next, false);
  f.powerMonitor.emit('lock-screen');
  assert.equal(await f.call('setCodexEnabled(true)'), false); assert.equal(f.consents.length, 2);
});

test('确认后才启用，已保存开启的重启不重复确认，关闭只清联动', async () => {
  const f = await fixture({ consent: async () => ({ response: 0 }) });
  assert.equal(f.call('typeof setCodexEnabled'), 'function');
  await f.call('setCodexEnabled(true)');
  assert.equal(f.connections.length, 1);
  assert.equal(f.saved.at(-1).codexEnabled, true);
  assert.equal(f.saved.at(-1).size, 'tiny');
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.send('pet:say', { event: 'play', motion: 'hop' });
  const ordinary = f.bubble.shows.at(-1);
  const hides = f.bubble.hides;
  await f.call('setCodexEnabled(false)');
  assert.equal(f.connections[0].closed, true);
  assert.equal(f.bubble.hides, hides);
  f.advanceTo(500);
  assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').at(-1).packet.frame.done, false);
  f.send('pet:bubble-reply', { id: ordinary.id, action: 'again' }, f.bubble);
  assert.equal(f.commands.at(-1).motion, 'hop');
  const restarted = await fixture({ codexEnabled: true });
  assert.equal(restarted.connections.length, 1);
  assert.equal(restarted.dialogs.length, 0);
  restarted.app.emit('before-quit');
  assert.equal(restarted.connections[0].closed, true);
  assert.equal(restarted.timers.size, 0);
});

test('用户开启Codex后名称提醒与额度卡一起启用；手动关闭后重启保留，关闭总开关保留子偏好', async () => {
  const f = await fixture({ consent: async () => ({ response: 0 }), codexTaskNameInAlerts: false, codexQuotaAlwaysVisible: false });
  assert.equal(menuItem(f, 'codex-task-names').checked, false, '启动保留已有明确关闭');
  assert.equal(menuItem(f, 'codex-quota-visible').checked, false);
  const saves = f.saved.length;
  assert.equal(await f.call('setCodexEnabled(true)'), true);
  assert.equal(f.saved.length, saves + 1, '三个开关一次原子保存');
  for (const key of ['codexEnabled', 'codexTaskNameInAlerts', 'codexQuotaAlwaysVisible']) assert.equal(f.saved.at(-1)[key], true);
  assert.equal(f.connections.length, 1);
  assert.deepEqual(f.preferences.at(-1), { taskNameInAlerts: true, quotaAlwaysVisible: true, quotaPeriod: 'auto' });
  assert.equal(menuItem(f, 'codex-task-names').checked, true); assert.equal(menuItem(f, 'codex-quota-visible').checked, true);
  assert.equal(f.quotaLabel.visible, true, '开启后常驻卡随真实状态同步');
  assert.equal(f.call('setCodexTaskNameInAlerts(false)'), true);
  assert.equal(f.call("setCodexPreference('codexQuotaAlwaysVisible', false)"), true);
  const manualOff = f.saved.at(-1), count = f.saved.length;
  assert.equal(await f.call('setCodexEnabled(true)'), false, '已开启不重复重设子项');
  assert.equal(f.saved.length, count);
  const restarted = await fixture({ loadedSettings: manualOff });
  assert.equal(restarted.dialogs.length, 0); assert.equal(restarted.connections.length, 1);
  assert.equal(menuItem(restarted, 'codex-task-names').checked, false);
  assert.equal(menuItem(restarted, 'codex-quota-visible').checked, false);
  assert.equal(restarted.quotaLabel.visible, false);
  await f.call('setCodexEnabled(false)');
  assert.equal(f.saved.at(-1).codexTaskNameInAlerts, false); assert.equal(f.saved.at(-1).codexQuotaAlwaysVisible, false);
  assert.equal(await f.call('setCodexEnabled(true)'), true, '用户再次开启时启用默认的两个功能');
  assert.equal(f.saved.at(-1).codexTaskNameInAlerts, true); assert.equal(f.saved.at(-1).codexQuotaAlwaysVisible, true);
  await f.call('setCodexEnabled(false)');
  assert.equal(f.saved.at(-1).codexEnabled, false);
  assert.equal(f.saved.at(-1).codexTaskNameInAlerts, true); assert.equal(f.saved.at(-1).codexQuotaAlwaysVisible, true);
});

test('开启Codex的原子保存失败回滚三个开关，不广播未保存偏好、不创建连接', async () => {
  for (const names of [false, true]) for (const quota of [false, true]) {
    const f = await fixture({ codexTaskNameInAlerts: names, codexQuotaAlwaysVisible: quota,
      consent: async () => ({ response: 0 }), saveError: new Error('ENABLE_DEFAULT_WRITE_FAILURE') });
    const prefs = f.preferences.length, shows = f.quotaLabel.shows.length;
    assert.equal(await f.call('setCodexEnabled(true)'), false);
    assert.equal(menuItem(f, 'codex-enabled').checked, false);
    assert.equal(menuItem(f, 'codex-task-names').checked, names);
    assert.equal(menuItem(f, 'codex-quota-visible').checked, quota);
    assert.equal(f.call('settings.codexEnabled'), false);
    assert.equal(f.call('settings.codexTaskNameInAlerts'), names); assert.equal(f.call('settings.codexQuotaAlwaysVisible'), quota);
    assert.equal(f.saved.length, 0); assert.equal(f.preferences.length, prefs);
    assert.equal(f.connections.length, 0); assert.equal(f.quotaLabel.shows.length, shows);
    assert.equal(f.call('codexCompanion.getSnapshot().enabled'), false);
  }
});

test('关闭时写设置失败也立即清理连接与定时器，并在关闭态显示未保存警示', async () => {
  const f = await fixture({ codexEnabled: true, saveError: new Error('ENOSPC_PRIVATE_PATH') });
  assert.equal(f.connections.length, 1);
  assert.ok(f.timers.size > 0);
  await assert.doesNotReject(f.call('setCodexEnabled(false)'));
  assert.equal(f.call('codexCompanion.getSnapshot().enabled'), false);
  assert.equal(f.connections[0].closed, true);
  assert.equal(f.timers.size, 0);
  assert.equal(f.quotaLabel.destroys, 1, '设置落盘失败也必须彻底释放额度标签');
  const menu = f.call('menuTemplate()');
  assert.equal(findMenuItem(menu, 'codex-enabled').checked, false);
  assert.equal(findMenuItem(menu, 'codex-status'), null);
  const warning = findMenuItem(menu, 'codex-preference-warning');
  assert.ok(warning, '关闭态仍须看见未保存风险');
  assert.match(warning.label, /已关闭.*未保存.*重启.*恢复/);
  assert.doesNotMatch(warning.label, /ENOSPC|PRIVATE/);
});

test('开启前设置保存失败维持关闭、零连接，警示不暴露原始错误', async () => {
  const f = await fixture({ consent: async () => ({ response: 0 }), saveError: new Error('PRIVATE_WRITE_FAILURE') });
  await assert.doesNotReject(f.call('setCodexEnabled(true)'));
  assert.equal(f.connections.length, 0);
  assert.equal(f.timers.size, 0);
  assert.equal(f.call('codexCompanion.getSnapshot().enabled'), false);
  const menu = f.call('menuTemplate()');
  assert.equal(findMenuItem(menu, 'codex-enabled').checked, false);
  const warning = findMenuItem(menu, 'codex-preference-warning');
  assert.match(warning.label, /未能保存.*保持关闭/);
  assert.doesNotMatch(warning.label, /PRIVATE/);
});

test('动作确认前无气泡，确认来自球球且仍有效后才开始原生动作', async () => {
  const f = await fixture({ codexEnabled: true });
  assert.equal(f.connections.length, 1);
  const ack = queueCodexCompletion(f);
  assert.equal(f.bubble.shows.length, 0);
  f.send('pet:codex-motion-ready', ack, {});
  assert.equal(f.bubble.shows.length, 0);
  f.send('pet:codex-availability', { generation: ack.generation, available: false });
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.bubble.shows.length, 1, '自己的动作忙碌上报不能拒绝合法确认');
  assert.equal(f.call('hostMotion.owner'), 'codex');
  const first = f.bubble.shows[0];
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.bubble.shows.length, 1, '重复确认不能重播');
  f.send('pet:bubble-reply', { id: first.id, action: 'codex-open' }, {});
  assert.equal(f.external.length, 0);
  f.send('pet:bubble-reply', { id: first.id, action: 'codex-open' }, f.bubble);
  await flush();
  assert.deepEqual(f.external, [`codex://threads/${TASK_ID}`]);
  assert.equal(f.call('codexCompanion.getSnapshot().currentAlert'), null);
  await f.call('setCodexEnabled(false)');
});

for (const reason of ['off', 'account', 'drag', 'sleep', 'hide', 'lock', 'user-motion', 'expiry']) {
  test(`${reason} 后迟到 Codex 确认不复活或误停用户动作`, async () => {
    const f = await fixture({ codexEnabled: true });
    assert.equal(f.connections.length, 1);
    const ack = queueCodexCompletion(f);
    if (reason === 'off') await f.call('setCodexEnabled(false)');
    if (reason === 'account') f.connections[0].callbacks.onAccount({ accountKey: 'account-two' });
    if (reason === 'drag') f.send('pet:drag-start', { x: 20, y: 20 });
    if (reason === 'sleep') f.call("sendCommand('sleep')");
    if (reason === 'hide') f.pet.hide();
    if (reason === 'lock') f.powerMonitor.emit('lock-screen');
    if (reason === 'user-motion') f.send('pet:motion-start', { token: 91, action: 'bow' });
    if (reason === 'expiry') f.advanceTo(13000);
    const frames = f.pet.messages.filter(item => item.channel === 'pet:motion-frame').length;
    f.send('pet:codex-motion-ready', ack);
    assert.equal(f.bubble.shows.length, 0);
    assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').length, frames);
    if (reason === 'user-motion') assert.equal(f.call('hostMotion.token'), 91);
    await f.call('setCodexEnabled(false)');
  });
}

test('旧菜单闭包在账号切换、任务移出、联动关闭后不能打开任务', async () => {
  const f = await fixture({ codexEnabled: true });
  assert.equal(f.connections.length, 1);
  queueCodexCompletion(f);
  const activeId = '33333333-3333-4333-8333-333333333333';
  f.connections[0].callbacks.onTask({ id: activeId, title: '进行中任务', state: 'active', turnId: 'active-turn', baseline: true });
  const item = menuItem(f, 'codex-status').submenu.find(item => item.id === 'codex-tasks').submenu[0];
  f.connections[0].callbacks.onTask({ id: activeId, removed: true });
  await item.click();
  assert.equal(f.external.length, 0);
  f.connections[0].callbacks.onAccount({ accountKey: 'account-two' });
  await item.click();
  assert.equal(f.external.length, 0);
  await f.call('setCodexEnabled(false)');
  await item.click();
  assert.equal(f.external.length, 0);
});

test('气泡总开关关闭只禁气泡，仍有 Codex 动作与状态菜单', async () => {
  const f = await fixture({ codexEnabled: true });
  assert.equal(f.connections.length, 1);
  f.call("setCompanionSetting('bubblesEnabled', false)");
  const ack = queueCodexCompletion(f);
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.call('hostMotion.owner'), 'codex');
  assert.equal(f.bubble.shows.length, 0);
  assert.ok(menuItem(f, 'codex-status'));
  await f.call('setCodexEnabled(false)');
});

test('页面重新加载立即撤销旧页面的可用性和待确认提醒', async () => {
  const f = await fixture({ codexEnabled: true });
  const ack = queueCodexCompletion(f);
  f.pet.webContents.emit('did-start-loading');
  f.send('pet:codex-availability', { generation: ack.generation, available: true });
  assert.equal(f.call('codexRenderer'), null);
  f.send('pet:codex-motion-ready', ack);
  assert.equal(f.bubble.shows.length, 0);
  assert.equal(f.call('codexCompanion.getSnapshot().currentAlert'), null);
  await f.call('setCodexEnabled(false)');
});

test('页面重载完成后，同连接代次的旧页面 availability 仍不可恢复门禁', async () => {
  const f = await fixture({ codexEnabled: true });
  const old = f.pet.messages.filter(item => item.channel === 'pet:codex-settings').at(-1).packet;
  f.send('pet:codex-availability', { ...old, available: true });
  f.pet.webContents.emit('did-start-loading');
  f.pet.webContents.emit('did-finish-load');
  const fresh = f.pet.messages.filter(item => item.channel === 'pet:codex-settings').at(-1).packet;
  assert.equal(fresh.generation, old.generation, '页面重载不应重连 Codex');
  assert.ok(fresh.pageEpoch > old.pageEpoch, '每次加载须有独立页面代次');
  f.send('pet:codex-availability', { ...old, available: true });
  assert.equal(f.call('codexRenderer'), null);
  f.send('pet:codex-availability', { ...fresh, available: true });
  assert.equal(f.call('codexRenderer.pageEpoch'), fresh.pageEpoch);
  await f.call('setCodexEnabled(false)');
});

test('有当前提醒的页面重载清理不能把新页面代次提前泄给旧 renderer', async () => {
  const f = await fixture({ codexEnabled: true });
  queueCodexCompletion(f);
  assert.ok(f.call('codexCompanion.getSnapshot().currentAlert'));
  const before = f.pet.messages.filter(item => item.channel === 'pet:codex-settings');
  const old = before.at(-1).packet;
  f.pet.webContents.emit('did-start-loading');
  assert.equal(f.call('codexCompanion.getSnapshot().currentAlert'), null, '清理应触发真实 controller notify');
  const during = f.pet.messages.filter(item => item.channel === 'pet:codex-settings');
  assert.equal(during.length, before.length, '未 ready 不能发送带新代次的设置');
  assert.equal(f.call('codexSentSettings.pageEpoch'), old.pageEpoch, '未发送的代次也不能标为已发');
  f.pet.webContents.emit('did-finish-load');
  const after = f.pet.messages.filter(item => item.channel === 'pet:codex-settings');
  assert.equal(after.length, before.length + 1);
  assert.ok(after.at(-1).packet.pageEpoch > old.pageEpoch);
  f.send('pet:codex-availability', { ...old, available: true });
  assert.equal(f.call('codexRenderer'), null);
  await f.call('setCodexEnabled(false)');
});

test('动作确认必须属于命令对应页面，旧页面取消不能指向新页面', async () => {
  const f = await fixture({ codexEnabled: true });
  const ack = queueCodexCompletion(f);
  const settingsPacket = f.pet.messages.filter(item => item.channel === 'pet:codex-settings').at(-1).packet;
  f.send('pet:codex-motion-ready', { ...ack, pageEpoch: settingsPacket.pageEpoch + 1 });
  assert.equal(f.bubble.shows.length, 0);
  const cancel = f.commands.findLast(command => command?.command === 'codex-cancel');
  assert.equal(cancel.pageEpoch, settingsPacket.pageEpoch + 1);
  f.send('pet:codex-motion-ready', { ...ack, pageEpoch: settingsPacket.pageEpoch });
  assert.equal(f.bubble.shows.length, 1);
  await f.call('setCodexEnabled(false)');
});

test('任务增量只更新菜单，不反复向页面发送设置', async () => {
  const f = await fixture({ codexEnabled: true });
  queueCodexCompletion(f);
  const before = f.pet.messages.filter(item => ['pet:settings', 'pet:codex-settings'].includes(item.channel)).length;
  for (const title of ['一', '二', '三']) f.connections[0].callbacks.onTask({ id: TASK_ID, title, state: 'completed', turnId: 'turn-1' });
  assert.equal(f.pet.messages.filter(item => ['pet:settings', 'pet:codex-settings'].includes(item.channel)).length, before);
  await f.call('setCodexEnabled(false)');
});

test('打开失败只给固定说明，旧代次迟到错误不污染新菜单', async () => {
  let fail;
  const f = await fixture({ codexEnabled: true, openExternal: () => new Promise((_resolve, reject) => { fail = reject; }) });
  queueCodexCompletion(f);
  const descriptor = { scope: 'menu', type: 'open-task', generation: 1, taskId: TASK_ID, url: 'https://untrusted.invalid' };
  const pending = f.call(`routeCodexAction(${JSON.stringify(descriptor)})`);
  assert.deepEqual(f.external, [`codex://threads/${TASK_ID}`]);
  f.connections[0].callbacks.onAccount({ accountKey: 'new-account' });
  fail(new Error('PRIVATE_RAW_ERROR')); await pending;
  assert.equal(f.call('codexNotice'), null);
  f.connections[0].callbacks.onTask({ id: TASK_ID, title: '新任务', state: 'active', turnId: 'next', baseline: true });
  const second = f.call(`routeCodexAction(${JSON.stringify({ ...descriptor, generation: 2 })})`);
  fail(new Error('PRIVATE_RAW_ERROR')); await second;
  assert.equal(f.call('codexNotice.text'), '无法打开 Codex，请确认已安装');
  await f.call('setCodexEnabled(false)');
});

test('多任务完成提醒只弹当前结果，点有效结果才打开并关闭提醒', async () => {
  const f = await fixture({ codexEnabled: true });
  const shown = queueMultiCodexCompletion(f);
  assert.equal(shown.actions[0].id, 'codex-results');
  f.send('pet:bubble-reply', { id: shown.id, action: 'codex-results' }, f.bubble);
  assert.equal(f.popups.length, 1);
  assert.equal(f.popups[0].value.length, 2);
  assert.equal(f.external.length, 0);
  assert.ok(f.call('codexCompanion.getSnapshot().currentAlert'), '弹菜单时不能立即关闭当前提醒');
  await f.popups[0].value[0].click();
  assert.deepEqual(f.external, [`codex://threads/${TASK_ID}`]);
  assert.equal(f.call('codexCompanion.getSnapshot().currentAlert'), null);
});

for (const reason of ['expiry', 'account', 'removed', 'off']) {
  test(`临时结果菜单在${reason}后不能打开旧任务`, async () => {
    const f = await fixture({ codexEnabled: true });
    const shown = queueMultiCodexCompletion(f);
    f.send('pet:bubble-reply', { id: shown.id, action: 'codex-results' }, f.bubble);
    assert.equal(f.popups.length, 1);
    if (reason === 'expiry') f.advanceTo(13000);
    if (reason === 'account') f.connections[0].callbacks.onAccount({ accountKey: 'account-two' });
    if (reason === 'removed') f.connections[0].callbacks.onTask({ id: TASK_ID, removed: true });
    if (reason === 'off') await f.call('setCodexEnabled(false)');
    await f.popups[0].value[0].click();
    assert.equal(f.external.length, 0);
  });
}

test('当前结果不存在时不弹窗且如实返回 false', async () => {
  const f = await fixture({ codexEnabled: true });
  const shown = queueMultiCodexCompletion(f);
  const descriptor = f.call(`dialogue.respond(${shown.id}, 'codex-results', performance.now()).descriptor`);
  f.advanceTo(13000);
  assert.equal(await f.call(`routeCodexAction(${JSON.stringify(descriptor)})`), false);
  assert.equal(f.popups.length, 0);
});

test('旧 codex-list 按钮不能再触发任何结果', async () => {
  const f = await fixture({ codexEnabled: true });
  const shown = queueMultiCodexCompletion(f);
  f.send('pet:bubble-reply', { id: shown.id, action: 'codex-list' }, f.bubble);
  assert.equal(f.popups.length, 0);
  assert.equal(f.external.length, 0);
  await f.call('setCodexEnabled(false)');
});

test('主进程校验来源和白名单，窗口帧不写设置且气泡跟随移动', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' }, {});
  f.send('pet:motion-start', { token: 0, action: 'hop' });
  f.send('pet:motion-start', { token: 1, action: '__proto__' });
  assert.equal(f.timers.size, 0);
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  assert.ok(f.timers.size > 0, '主进程必须注册受控动作入口');
  f.at(540);
  assert.ok(f.pet.bounds.y < 100);
  assert.equal(f.saved.length, 0);
  assert.ok(f.bubble.moves > 0);
  assert.equal(f.pet.messages.at(-1).channel, 'pet:motion-frame');
  f.send('pet:stop-motion');
  assert.equal(f.pet.bounds.y, 100);
});

test('实机同型workArea高度加1事件不截断bow重播，也不落盘临时位置', async () => {
  const f = await fixture();
  const display = f.screen.getPrimaryDisplay();
  f.send('pet:motion-start', { token: 10, action: 'bow' });
  f.at(844);
  display.workArea.height += 1;
  f.screen.emit('display-metrics-changed', {}, display, ['workArea']);
  assert.equal(f.timers.size, 1, '无害工作区变化不能清掉动作计时器');
  assert.equal(f.commands.includes('stop'), false);
  assert.equal(f.saved.length, 0);
  f.at(1599);
  assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').at(-1).packet.frame.done, false);
  f.at(1600);
  const frames = f.pet.messages.filter(item => item.channel === 'pet:motion-frame');
  assert.ok(frames.every(item => item.packet.token === 10 && item.packet.action === 'bow'));
  assert.equal(frames.at(-1).packet.frame.done, true);
  assert.deepEqual(f.pet.getPosition(), [-600, 100]);
});

test('锚点仍安全时工作区收缩会约束未来hop轨迹，并保持完整时长', async () => {
  const f = await fixture();
  const display = f.screen.getPrimaryDisplay();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.at(100);
  Object.assign(display.workArea, { y: 95, height: 505 });
  f.screen.emit('display-metrics-changed', {}, display, ['workArea']);
  assert.equal(f.timers.size, 1);
  for (let at = 116; at < 1800; at += 16) {
    f.at(at);
    assert.ok(f.pet.bounds.y >= 95);
    assert.ok(f.pet.bounds.y + f.pet.bounds.height <= 600);
    assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').at(-1).packet.frame.done, false);
  }
  f.at(1800);
  assert.deepEqual(f.pet.getPosition(), [-600, 100]);
  assert.equal(f.saved.length, 0);
});

for (const menuOpen of [false, true]) {
  test(`工作区收缩保留球球动作时，喝水卡${menuOpen ? '及打开的菜单' : ''}仍完整回到可见区域`, async () => {
    const f = await fixture();
    assert.equal(f.call('configureHydration({card:true})'), true);
    await flush();
    const card = f.call('hydrationCard.getWindow()');
    card.setBounds({ x: -220, y: 400, width: 180, height: 180 });
    if (menuOpen) assert.equal(f.call('hydrationCard.setMenuVisible(true)'), true);
    const ledger = fs.readFileSync(f.hydrationFile, 'utf8');
    f.send('pet:motion-start', { token: 19, action: 'bow' });
    f.at(300);
    const display = f.screen.getPrimaryDisplay();
    display.workArea.height = 500;
    f.screen.emit('display-metrics-changed', {}, display, ['workArea']);
    const visible = card.getBounds();
    assert(visible.y >= display.workArea.y && visible.y + visible.height <= 500, '喝水卡和菜单不能留在缩小后的工作区外');
    assert.equal(card.isVisible(), true);
    assert.equal(f.timers.size, 1, '恢复喝水卡不打断球球动作');
    assert.equal(f.commands.includes('stop'), false);
    assert.equal(f.saved.length, 0, '不能把球球动作中间位置写入设置');
    assert.equal(fs.readFileSync(f.hydrationFile, 'utf8'), ledger, '显示区域恢复不改饮水记录或偏好');
    if (menuOpen) {
      f.call('hydrationCard.setMenuVisible(false)');
      const closed = card.getBounds();
      assert.deepEqual([closed.width, closed.height], [180, 180]);
      assert(closed.y >= 0 && closed.y + closed.height <= 500);
    }
    f.at(1600);
    assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').at(-1).packet.frame.done, true);
  });
}

test('当前半空位置安全但原始归位锚点越界时，仍停止并按原始位置回收', async () => {
  const f = await fixture();
  f.pet.bounds.y = 520;
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.at(540);
  const old = [...f.timers.values()][0].callback;
  const display = f.screen.getPrimaryDisplay();
  display.workArea.height = 599;
  assert.ok(f.pet.bounds.y + f.pet.bounds.height <= 599);
  f.screen.emit('display-metrics-changed', {}, display, ['workArea']);
  assert.equal(f.timers.size, 0);
  assert.deepEqual(f.pet.getPosition(), [-600, 519]);
  old();
  assert.deepEqual(f.pet.getPosition(), [-600, 519]);
  assert.ok(f.commands.includes('stop'));
});

for (const change of ['identity', 'removed', 'bounds', 'scaleFactor']) {
  test(`${change}真实屏幕变化仍停止动作并回收，旧回调不会复活`, async () => {
    const f = await fixture();
    f.send('pet:motion-start', { token: 1, action: 'hop' });
    f.at(540);
    const old = [...f.timers.values()][0].callback;
    const display = f.screen.getPrimaryDisplay();
    if (change === 'identity') {
      display.id = 2;
      f.screen.emit('display-metrics-changed', {}, display, ['workArea']);
    } else if (change === 'removed') {
      const replacement = { id: 2, workArea: { x: 0, y: 0, width: 1000, height: 600 } };
      f.screen.getAllDisplays = () => [replacement];
      f.screen.getPrimaryDisplay = () => replacement;
      f.screen.getDisplayMatching = () => replacement;
      f.screen.emit('display-removed', {}, display);
      assert.ok(f.pet.bounds.x >= 0 && f.pet.bounds.x + 80 <= 1000);
    } else f.screen.emit('display-metrics-changed', {}, display, [change]);
    assert.equal(f.timers.size, 0);
    assert.ok(f.commands.includes('stop'));
    const recovered = f.pet.getBounds();
    old();
    assert.deepEqual(f.pet.getBounds(), recovered);
  });
}

test('当前窗口换屏但原始锚点仍在旧屏时，也不能继续原动作', async () => {
  const f = await fixture();
  const firstDisplay = f.screen.getPrimaryDisplay();
  const secondDisplay = { id: 2, workArea: { x: 0, y: 0, width: 1000, height: 600 } };
  f.screen.getAllDisplays = () => [firstDisplay, secondDisplay];
  f.screen.getDisplayMatching = bounds => bounds.x < 0 ? firstDisplay : secondDisplay;
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.at(540);
  f.pet.bounds.x = 200;
  f.screen.emit('display-metrics-changed', {}, firstDisplay, ['workArea']);
  assert.equal(f.timers.size, 0);
  assert.ok(f.commands.includes('stop'));
});

test('其他显示器仅workArea改变不会截断当前屏幕的安全动作，混合几何变化仍恢复', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.at(540);
  const otherDisplay = { id: 2, workArea: { x: 0, y: 0, width: 1000, height: 599 } };
  f.screen.emit('display-metrics-changed', {}, otherDisplay, ['workArea']);
  assert.equal(f.timers.size, 1);
  assert.equal(f.commands.includes('stop'), false);
  assert.equal(f.saved.length, 0);
  f.screen.emit('display-metrics-changed', {}, f.screen.getPrimaryDisplay(), ['workArea', 'bounds']);
  assert.equal(f.timers.size, 0);
  assert.ok(f.commands.includes('stop'));
});

test('没有边界夹紧的旧单击bounce保留工作区变化时停止归位的安全行为', async () => {
  const f = await fixture();
  f.send('pet:bounce');
  f.at(200);
  assert.ok(f.pet.bounds.y < 100);
  const display = f.screen.getPrimaryDisplay();
  display.workArea.height += 1;
  f.screen.emit('display-metrics-changed', {}, display, ['workArea']);
  assert.equal(f.timers.size, 0);
  assert.deepEqual(f.pet.getPosition(), [-600, 100]);
});

for (const reason of ['sleep', 'rest', 'hide', 'size', 'resize', 'display', 'lock', 'suspend', 'close', 'quit']) {
  test(`主进程${reason}路径停止动作，旧回调不再移动或发帧`, async () => {
    const f = await fixture();
    f.send('pet:motion-start', { token: 1, action: 'hop' });
    assert.ok(f.timers.size > 0);
    f.at(540);
    const old = [...f.timers.values()].map(item => item.callback);
    if (reason === 'sleep' || reason === 'rest') f.call(`sendCommand('${reason}')`);
    else if (reason === 'hide') f.pet.hide();
    else if (reason === 'size') f.call("setPetSize('small')");
    else if (reason === 'resize') f.pet.emit('resize');
    else if (reason === 'display') f.screen.emit('display-metrics-changed');
    else if (reason === 'lock') f.powerMonitor.emit('lock-screen');
    else if (reason === 'suspend') f.powerMonitor.emit('suspend');
    else if (reason === 'close') { f.pet.destroyed = true; f.pet.emit('closed'); }
    else f.app.emit('before-quit');
    const bounds = { ...f.pet.bounds };
    const count = f.pet.messages.length;
    old.forEach(callback => callback());
    assert.deepEqual(f.pet.bounds, bounds);
    assert.equal(f.pet.messages.length, count);
    assert.equal(f.timers.size, 0);
    if (reason !== 'close') assert.ok(f.commands.includes('stop') || f.commands.includes(reason));
  });
}

test('拖动在建立锚点前复原，旧动作不会拉回新位置且与单击跳互斥', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  assert.ok(f.timers.size > 0);
  f.at(540);
  const old = [...f.timers.values()][0].callback;
  f.send('pet:drag-start', { x: 20, y: 20 });
  f.send('pet:drag-move', { x: 70, y: 70 });
  assert.deepEqual(f.pet.getPosition(), [-550, 150]);
  old();
  assert.deepEqual(f.pet.getPosition(), [-550, 150]);
  f.send('pet:drag-end');
  f.send('pet:bounce');
  f.at(700);
  f.send('pet:motion-start', { token: 2, action: 'hop' });
  assert.equal(f.pet.bounds.y, 150);
  f.at(1240);
  f.send('pet:bounce');
  assert.equal(f.pet.bounds.y, 150);
  assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').at(-1).packet.frame.done, true);
});

test('从球球开始指针操作时所有存活额度卡退出键盘高亮，拒绝其它来源与无效坐标', async () => {
  const f = await fixture();
  const cards = f.call(`Object.values(quotaCardControllers()).filter(Boolean).map(card => {
    const messages = [], webContents = { isDestroyed: () => false, send: (...args) => messages.push(args) };
    const win = { isDestroyed: () => false, webContents };
    card.getWindow = () => win;
    return { messages, win };
  })`);
  assert.equal(cards.length,6);
  f.send('pet:drag-start',{x:20,y:20},{});
  f.send('pet:drag-start',{x:NaN,y:20});
  assert(cards.every(card => card.messages.length === 0));
  cards[1].win.isDestroyed = () => true;
  cards[2].win.webContents.isDestroyed = () => true;
  f.send('pet:drag-start',{x:20,y:20});
  for (const [index,card] of cards.entries()) {
    const resets = card.messages.filter(message => message[0] === 'pet:quota-card-pointer-reset');
    assert.equal(resets.length,[1,2].includes(index) ? 0 : 1);
    if(resets.length)assert.equal(resets[0].length,1,'reset has no account or motion payload');
  }
  assert.equal(f.call('dragState.moved'),false);
});

test('双击的迟到 drag-end 不能截断已经开始的新动作', async () => {
  const f = await fixture();
  f.send('pet:drag-start', { x: 20, y: 20 });
  f.send('pet:motion-start', { token: 2, action: 'peek' });
  f.at(1100);
  const before = f.pet.messages.filter(item => item.channel === 'pet:motion-frame');
  assert.equal(before.at(-1).packet.frame.done, false);

  // macOS 屏幕边缘下 pointerup 对应的 IPC 可能比双击动作开始更晚到达。
  f.send('pet:drag-end');

  assert.equal(f.timers.size, 1, '迟到的抬手不应清掉新动作计时器');
  assert.equal(f.pet.messages.filter(item => item.channel === 'pet:motion-frame').at(-1).packet.frame.done, false);
  assert.deepEqual({ x: f.saved.at(-1).x, y: f.saved.at(-1).y }, { x: -600, y: 100 },
    '落盘必须使用动作锚点，不得保存中途帧位置');
  f.at(1900);
  const frames = f.pet.messages.filter(item => item.channel === 'pet:motion-frame');
  assert.equal(frames.at(-1).packet.token, 2);
  assert.equal(frames.at(-1).packet.frame.done, true);
  assert.deepEqual(f.pet.getPosition(), [-600, 100]);
});

test('越界锚点不能被动画夹紧帧伪装成安全位置', async () => {
  const f = await fixture();
  f.pet.bounds.x = 50;
  f.send('pet:drag-start', { x: 20, y: 20 });
  f.send('pet:motion-start', { token: 3, action: 'peek' });
  f.at(1100);
  assert.deepEqual(f.pet.getPosition(), [-80, 100], '动画帧会把当前窗口暂时夹紧到屏幕内');

  f.send('pet:drag-end');

  assert.equal(f.timers.size, 0, '真实锚点越界时必须终止动作并恢复安全位置');
  const recovered = f.pet.getBounds();
  const area = f.screen.getPrimaryDisplay().workArea;
  assert.ok(recovered.x >= area.x && recovered.y >= area.y &&
    recovered.x + recovered.width <= area.x + area.width && recovered.y + recovered.height <= area.y + area.height);
  assert.deepEqual({ x: f.saved.at(-1).x, y: f.saved.at(-1).y }, { x: recovered.x, y: recovered.y });
  f.at(1900);
  assert.deepEqual(f.pet.getBounds(), recovered, '旧动作回调不得复活越界锚点');
});

test('休息作废拖动会话后，迟到 drag-end 不得覆盖已恢复的空坐标设置', async () => {
  const f = await fixture();
  f.send('pet:drag-start', { x: 20, y: 20 });
  f.send('pet:motion-start', { token: 4, action: 'peek' });
  f.call("sendCommand('rest')");
  assert.equal(f.call("restoreSmokePetSettings({ size: 'tiny', x: null, y: null })"), true);
  assert.deepEqual({ x: f.saved.at(-1).x, y: f.saved.at(-1).y }, { x: null, y: null });

  f.send('pet:drag-end');

  assert.deepEqual({ x: f.saved.at(-1).x, y: f.saved.at(-1).y }, { x: null, y: null },
    '已失效的抬手消息不能再把真实 bounds 写回设置');
  assert.equal(f.timers.size, 0);
});

test('新动作在对白冷却期会关闭错配旧泡，again传递绑定动作，关闭泡不停止动作', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.send('pet:say', { event: 'play', motion: 'hop' });
  assert.equal(f.bubble.shows.length, 1);
  const first = f.bubble.shows[0];
  f.send('pet:bubble-reply', { id: first.id, action: 'again' }, f.bubble);
  assert.equal(JSON.stringify(f.commands.at(-1)), JSON.stringify({ command: 'again', motion: 'hop' }));
  assert.ok(f.timers.size > 0);
  f.at(6000);
  f.send('pet:say', { event: 'play', motion: 'bow' });
  const previousHide = f.bubble.hides;
  f.send('pet:say', { event: 'play', motion: 'jelly' });
  assert.equal(f.bubble.hides, previousHide + 1);
});

test('hop开始100ms后真实拖起与落地链路会隐藏专属旧泡，旧按钮不能重播', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.send('pet:say', { event: 'play', motion: 'hop' });
  const first = f.bubble.shows[0];
  assert.ok(first);
  f.at(100);
  const hides = f.bubble.hides;
  f.send('pet:drag-start', { x: 20, y: 20 });
  f.send('pet:drag-move', { x: 70, y: 70 });
  f.send('pet:say', 'drag');
  assert.equal(f.bubble.shows.length, 1, '拖起新文案仍遵守冷却');
  assert.equal(f.bubble.hides, hides + 2, '动作取消和真实拖动各自隐藏气泡，旧hop文案必须同步隐藏');
  const replies = f.commands.length;
  f.send('pet:bubble-reply', { id: first.id, action: 'again' }, f.bubble);
  assert.equal(f.commands.length, replies, '旧气泡不能发出重播命令');
  f.send('pet:drag-end');
  f.send('pet:say', 'drop');
  assert.equal(f.bubble.shows.length, 1);
  assert.equal(f.timers.size, 0);
});

test('专属play的rest按钮仍停止动作并失效，不留下可重播的旧回应', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.send('pet:say', { event: 'play', motion: 'hop' });
  const first = f.bubble.shows[0];
  f.at(100);
  const hides = f.bubble.hides;
  f.send('pet:bubble-reply', { id: first.id, action: 'rest' }, f.bubble);
  assert.equal(f.commands.at(-1), 'rest');
  assert.equal(f.bubble.hides, hides + 1);
  assert.equal(f.timers.size, 0);
  const replies = f.commands.length;
  f.send('pet:bubble-reply', { id: first.id, action: 'again' }, f.bubble);
  assert.equal(f.commands.length, replies);
});

test('渲染进程关闭后，主进程停止与退出不因发送通知而抛出', async () => {
  const f = await fixture();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  f.at(540);
  f.pet.webContents.send = () => { throw new Error('renderer destroyed'); };
  assert.doesNotThrow(() => f.app.emit('before-quit'));
  assert.equal(f.timers.size, 0);
  assert.equal(f.pet.bounds.y, 100);
});

test('聊天首次可见立即同步上传动作门禁，不等待静止活动采样并保留显式聊天动作', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const samples = [];
  f.activity.sampleNow = force => {
    samples.push(force);
    f.activity.sample({ locked: false, cursor: { x: -900, y: -100 }, idleSeconds: 0 });
  };
  f.activity.sampleNow(true);
  assert.equal(f.pet.messages.filter(row => row.channel === 'pet:activity').at(-1).packet.chatVisible, false);
  samples.length = 0;
  f.call('openChat()');
  assert.equal(f.chatWindow.isVisible(), true);
  assert.deepEqual(samples, [true], 'native visible event forces a fresh packet without advancing the sampling clock');
  assert.equal(f.pet.messages.filter(row => row.channel === 'pet:activity').at(-1).packet.chatVisible, true);
  for (const motion of ['hop', 'spin', 'bow']) {
    f.call(`performChatAction('${motion}')`);
    assert.equal(f.commands.at(-1).command, 'again');
    assert.equal(f.commands.at(-1).motion, motion);
  }
  f.chatWindow.hide();
  assert.equal(samples.length, 1, 'closing keeps its existing sampling lifecycle');
  f.activity.sampleNow(true);
  assert.equal(f.pet.messages.filter(row => row.channel === 'pet:activity').at(-1).packet.chatVisible, false);
});

test('宣传菜单相邻且首次显示等待同窗口当前请求详情就绪，旧请求不能打开表单',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 for(const menu of [f.call('menuTemplate()'),f.call('compactMenuTemplate()')]){const at=menu.findIndex(item=>item.id==='customize-open');assert.equal(menu[at+1]?.id,'custom-skin-promotion');assert.equal(menu[at+1].label,'专属皮肤  ✦ 定制');}
 f.call('openCustomization({promotion:true})');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.emit('ready-to-show');assert.equal(win.isVisible(),false,'never flash the ordinary form before detail readiness');
 const token=f.call('customizationPromotion.token');f.call("ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},'stale')");assert.equal(win.isVisible(),false);f.call("ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},customizationPromotion.token)");assert.equal(win.isVisible(),true);
 const windows=f.windows.length;f.call('openCustomization({promotion:true})');assert.equal(f.windows.length,windows,'existing form is reused without reload or lost edits');assert.equal(win.messages.at(-1).channel,'pet:promotion-open');
 const latest=f.call('customizationPromotion.token');f.powerMonitor.emit('lock-screen');f.call("ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},'canceled')");assert.equal(f.call('customizationPromotion'),null,'screen lock cancels pending presentation');
});

test('宣传已就绪后快速关闭不会被迟到首载检查误判，真正未打开仍会收口',async t=>{
 for(const phase of ['before-check','false-after-ack','reject-after-ack','genuine-failure']){
  const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization({promotion:true})');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.emit('ready-to-show');let checks=0,resolveCheck,rejectCheck;
  win.webContents.executeJavaScript=()=>{checks++;return new Promise((resolve,reject)=>{resolveCheck=resolve;rejectCheck=reject;});};
  const ack=()=>f.call("ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},customizationPromotion.token)");
  if(phase==='before-check')ack();
  win.webContents.emit('did-finish-load');
  if(phase==='before-check'){assert.equal(checks,0,'a successful renderer ACK completes the first-load fallback');assert.equal(win.isDestroyed(),false);continue;}
  assert.equal(checks,1);if(phase!=='genuine-failure')ack();
  if(phase==='reject-after-ack')rejectCheck(Error('dialog was already closed'));else resolveCheck(false);
  await flush();assert.equal(win.isDestroyed(),phase==='genuine-failure',phase);
  if(phase!=='genuine-failure')assert.equal(f.call('customizationWindow'),win,'keep the form and its unsaved state after intentional modal close');
 }
});

test('隐藏窗新宣传请求不被旧hide或minimize事件取消，可见窗真正隐藏仍取消',async t=>{
 for(const lateEvent of ['hide','minimize']){
  const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization({promotion:true})');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.emit('ready-to-show');
  const ack=token=>f.call(`ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},${JSON.stringify(token)})`);
  ack(f.call('customizationPromotion.token'));win.hide();f.call('openCustomization({promotion:true})');const next=f.call('customizationPromotion.token');
  win.emit(lateEvent);assert.equal(f.call('customizationPromotion?.token'),next,'late '+lateEvent+' belongs to the previous hidden presentation');
  ack(next);assert.equal(win.isVisible(),true,'new pending request can complete after the old native notification');
  f.call('openCustomization({promotion:true})');const visibleRequest=f.call('customizationPromotion.token');win.hide();assert.equal(f.call('customizationPromotion'),null,'a genuine hide after a request from a visible window still cancels');ack(visibleRequest);assert.equal(win.isVisible(),false);
 }
});

test('新宣传ACK后的矛盾旧隐藏通知不重置播放或会话，真实隐藏最小化仍取消',async t=>{
 for(const event of ['hide','minimize']){
  const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization({promotion:true})');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.emit('ready-to-show');
  f.call("ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},customizationPromotion.token)");
  const token=f.call('customizationPromotion.token'),session=f.call('customizationSession'),broadcasts=win.messages.filter(m=>m.channel==='pet:customization-visible').length;
  win.emit(event);assert.equal(f.call('customizationPromotion?.token'),token);assert.equal(f.call('customizationSession'),session);assert.equal(win.messages.filter(m=>m.channel==='pet:customization-visible').length,broadcasts,'stale event cannot restart the renderer timeline');
  if(event==='hide')win.hide();else{win.isMinimized=()=>true;win.emit('minimize');}
  assert.equal(f.call('customizationPromotion'),null,'actual native '+event+' still cancels the presented request');
 }
});

test('隐藏待就绪宣传请求仍尊重明确隐藏球球、锁屏与关闭，旧ACK不复显',async t=>{
 for(const action of ['hidePet()','powerMonitor.emit("lock-screen")','customizationWindow.close()']){
  const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization({promotion:true})');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.emit('ready-to-show');const token=f.call('customizationPromotion.token');f.call('globalThis.oldPromotionSender=customizationWindow.webContents');
  f.call(action);assert.equal(f.call('customizationPromotion'),null,action);
  f.call(`ipcMain.emit('pet:promotion-ready',{sender:oldPromotionSender,senderFrame:oldPromotionSender.mainFrame},${JSON.stringify(token)})`);assert.equal(win.isDestroyed()||!win.isVisible(),true,'canceled intent cannot be revived by an old ACK');
 }
});

test('旧装扮窗口迟到显隐通知不能取消替代窗口的宣传请求',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization({promotion:true})');const old=f.call('customizationWindow');old.destroy();f.call('openCustomization({promotion:true})');const current=f.call('customizationWindow'),token=f.call('customizationPromotion.token'),session=f.call('customizationSession');
 for(const event of ['show','hide','minimize','restore'])old.emit(event);
 assert.equal(f.call('customizationPromotion?.token'),token);assert.equal(f.call('customizationSession'),session);assert.equal(f.call('customizationWindow'),current);
});

test('普通装扮首次加载被宣传请求接管时native ready不提前露表单，ACK只认当前请求',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.webContents.isLoading=()=>true;
 f.call('openCustomization({promotion:true})');const old=f.call('customizationPromotion.token');f.call('openCustomization({promotion:true})');win.emit('ready-to-show');assert.equal(win.isVisible(),false);
 f.call(`ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},${JSON.stringify(old)})`);assert.equal(win.isVisible(),false);
 f.call("ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},customizationPromotion.token)");assert.equal(win.isVisible(),true);
});

test('宣传首次加载被锁屏取消后，解锁后的迟到ready与旧ACK均不能自动露出原表单',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization({promotion:true})');const win=f.call('customizationWindow');win.webContents.mainFrame={};
 const old=f.call('customizationPromotion.token');f.powerMonitor.emit('lock-screen');f.powerMonitor.emit('unlock-screen');win.emit('ready-to-show');
 f.call(`ipcMain.emit('pet:promotion-ready',{sender:customizationWindow.webContents,senderFrame:customizationWindow.webContents.mainFrame},${JSON.stringify(old)})`);assert.equal(win.isVisible(),false);await flush();assert.equal(f.call('quotaPopups.isBlocked()'),false);
});

test('宣传联系仅当前可见主frame固定微信及原JPEG，保存后重验会话和授权选择',async t=>{
 const os=require('node:os'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'qiuqiu-promotion-contact-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const win=f.call('customizationWindow');win.webContents.mainFrame={};win.webContents.getURL=()=>require('node:url').pathToFileURL(path.resolve(__dirname,'../customize.html')).href;win.emit('ready-to-show');
 assert.equal((await f.invoke('pet:promotion-contact','copy')).ok,false);assert.equal((await f.invoke('pet:promotion-contact',{action:'copy',text:'injected'},win.webContents)).ok,false);
 assert.equal((await f.invoke('pet:promotion-contact','copy',win.webContents)).ok,true);assert.deepEqual(f.clipboard.writes,['ooOJBKoo']);
 const output=path.join(dir,'contact.jpg');f.call(`dialog.showSaveDialog=async()=>({canceled:false,filePath:${JSON.stringify(output)}})`);assert.equal((await f.invoke('pet:promotion-contact','save-qr',win.webContents)).ok,true);assert.deepEqual(fs.readFileSync(output),fs.readFileSync(path.resolve(__dirname,'../assets/promotion/wechat-contact-original.jpg')));
 fs.unlinkSync(output);f.call('dialog.showSaveDialog=()=>new Promise(resolve=>globalThis.finishPromotionSave=resolve)');const pending=f.invoke('pet:promotion-contact','save-qr',win.webContents);win.hide();win.show();f.call(`finishPromotionSave({canceled:false,filePath:${JSON.stringify(output)}})`);assert.equal((await pending).canceled,true);assert.equal(fs.existsSync(output),false);
 win.hide();assert.equal((await f.invoke('pet:promotion-contact','copy',win.webContents)).ok,false);
});

test('快速隐藏再恢复后，迟到的原生hide不关闭新打开的聊天', async () => {
  const f = await fixture();
  f.call('openChat()');
  f.call('hidePet()');
  f.call('restorePet()');
  f.call('openChat()');
  f.pet.emit('hide');
  assert.equal(f.pet.isVisible(), true);
  assert.equal(f.chatWindow.isVisible(), true);
  assert.notEqual(edgeSnapshot(f).mode, 'hidden');
});

test('隐藏或锁屏不启动新动作，恢复后旧帧不复活', async () => {
  const f = await fixture();
  f.pet.hide();
  f.send('pet:motion-start', { token: 1, action: 'hop' });
  assert.equal(f.timers.size, 0);
  f.pet.showInactive();
  f.powerMonitor.emit('lock-screen');
  f.send('pet:motion-start', { token: 2, action: 'hop' });
  assert.equal(f.timers.size, 0);
  f.powerMonitor.emit('unlock-screen');
  assert.equal(f.timers.size, 0);
  f.send('pet:motion-start', { token: 3, action: 'hop' });
  assert.ok(f.timers.size > 0);
});

function edgeSnapshot(f) {
  return f.pet.messages.filter(item => item.channel === 'pet:presentation').at(-1)?.packet;
}

test('边缘菜单提供靠左、靠右、离开、隐藏恢复，并且状态不写入设置', async () => {
  const f = await fixture();
  assert.ok(menuItem(f, 'edge-left'), '存在靠左收起入口');
  menuItem(f, 'edge-left').click();
  assert.equal(edgeSnapshot(f).mode, 'tucked');
  assert.equal(f.pet.bounds.x, -800);
  assert.equal(menuItem(f, 'edge-leave').enabled, true);
  menuItem(f, 'edge-visibility').click();
  assert.equal(edgeSnapshot(f).mode, 'hidden');
  assert.equal(f.pet.isVisible(), false);
  assert.equal(menuItem(f, 'edge-visibility').label, '显示球球');
  menuItem(f, 'edge-visibility').click();
  assert.equal(edgeSnapshot(f).mode, 'free');
  assert.equal(edgeSnapshot(f).side, null);
  assert.equal(f.pet.isVisible(), true);
  assert.ok(f.saved.every(value => !('edge' in value) && !('hidden' in value) && !('side' in value)));
  assert.ok(f.saved.every(value => value.x >= -800 && value.x <= -80));
});

test('主进程真实拖动到边才吸附；点击松手不会收起，迟到land被状态挡住', async () => {
  const f = await fixture();
  f.pet.bounds.x = -784;
  f.send('pet:drag-start', { x: -744, y: 140 }); f.send('pet:drag-end');
  assert.equal(edgeSnapshot(f)?.mode, 'free');
  f.send('pet:drag-start', { x: -744, y: 140 });
  f.send('pet:drag-move', { x: -752, y: 140 }); f.send('pet:drag-end');
  assert.equal(edgeSnapshot(f).mode, 'tucked');
  const bounds = f.pet.getBounds();
  f.send('pet:motion-start', { token: 92, action: 'land' }); f.send('pet:bounce');
  f.advanceTo(2000);
  assert.deepEqual(f.pet.getBounds(), bounds);
  assert.equal(f.call('hostMotion'), null);
  assert.equal(f.timers.size, 0);
  assert.equal(f.saved.at(-1).x, -800);
});

test('收起及隐藏抑制附属窗口与动作，但继续更新Codex并在展开显示最新额度', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  f.call("showDialogue('play')");
  assert.ok(menuItem(f, 'edge-right'));
  menuItem(f, 'edge-right').click();
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.call("showDialogue('play')"), null);
  const shows = f.bubble.shows.length;
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000,
    windows: [{ id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 42, resetsAt: 1800003600000 }] });
  f.connections[0].callbacks.onTask({ id: TASK_ID, title: '新任务', state: 'active', turnId: 'edge', baseline: true });
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.pet.messages.filter(item => item.channel === 'pet:codex-settings').at(-1).packet.activeTaskCount, 1);
  f.activity.sample({ cursor: { x: -20, y: 140 }, petBounds: f.pet.getBounds(), locked: false });
  assert.equal(edgeSnapshot(f).mode, 'peeked');
  assert.equal(f.quotaLabel.visible, true);
  assert.equal(f.quotaLabel.shows.at(-1).items[0].remaining, 42);
  assert.equal(f.bubble.shows.length, shows, '旧气泡不能重放');
  menuItem(f, 'edge-visibility').click();
  f.activity.sample({ cursor: { x: -20, y: 140 }, petBounds: f.pet.getBounds(), locked: false });
  f.send('pet:motion-start', { token: 93, action: 'hop' });
  assert.equal(edgeSnapshot(f).mode, 'hidden');
  assert.equal(f.quotaLabel.visible, false);
  assert.equal(f.call('hostMotion'), null);
  await f.call('setCodexEnabled(false)');
});

for (const reason of ['size', 'resize', 'display', 'lock', 'suspend', 'close', 'quit', 'reset']) {
  test(`边缘展开等待期间${reason}取消收回计时，旧回调不再作用`, async () => {
    const f = await fixture();
    assert.ok(menuItem(f, 'edge-left'));
    menuItem(f, 'edge-left').click();
    f.activity.sample({ cursor: { x: -780, y: 140 }, petBounds: f.pet.getBounds(), locked: false });
    f.activity.sample({ cursor: { x: -500, y: 40 }, petBounds: f.pet.getBounds(), locked: false });
    const callbacks = [...f.timers.values()].map(item => item.callback);
    assert.equal(callbacks.length, 1);
    if (reason === 'size') f.call("setPetSize('large')");
    if (reason === 'resize') f.pet.emit('resize');
    if (reason === 'display') f.screen.emit('display-removed');
    if (reason === 'lock') f.powerMonitor.emit('lock-screen');
    if (reason === 'suspend') f.powerMonitor.emit('suspend');
    if (reason === 'close') f.pet.destroy();
    if (reason === 'quit') f.app.emit('before-quit');
    if (reason === 'reset') f.call('resetPosition()');
    const before = f.pet.messages.length;
    callbacks.forEach(callback => callback());
    assert.equal(f.pet.messages.length, before);
    assert.equal(f.timers.size, 0);
    if (!['close', 'quit'].includes(reason)) {
      assert.ok(f.pet.bounds.x >= -800 && f.pet.bounds.x + f.pet.bounds.width <= 0);
      assert.ok(f.pet.bounds.y >= 0 && f.pet.bounds.y + f.pet.bounds.height <= 600);
    }
  });
}

test('真实拖动的抬手迟于land启动时仍按拖动终点收起', async () => {
  const f = await fixture();
  f.pet.bounds.x = -770;
  f.send('pet:drag-start', { x: -730, y: 140 });
  f.send('pet:drag-move', { x: -755, y: 140 });
  f.send('pet:motion-start', { token: 101, action: 'land' });
  f.send('pet:drag-end');
  assert.equal(edgeSnapshot(f).mode, 'tucked');
  assert.equal(edgeSnapshot(f).side, 'left');
  assert.equal(f.timers.size, 0);
  assert.deepEqual(f.pet.getPosition(), [-800, 100]);
});

test('拖动途中锁屏会取消拖动并恢复完整可见位置', async () => {
  const f = await fixture();
  f.send('pet:drag-start', { x: -560, y: 140 });
  f.send('pet:drag-move', { x: -900, y: 800 });
  assert.ok(f.pet.bounds.x < -800);
  f.powerMonitor.emit('lock-screen');
  assert.ok(f.pet.bounds.x >= -800 && f.pet.bounds.x + 80 <= 0);
  assert.ok(f.pet.bounds.y >= 0 && f.pet.bounds.y + 80 <= 600);
  assert.equal(edgeSnapshot(f).dragging, false);
  const bounds = f.pet.getBounds();
  f.send('pet:drag-end');
  assert.deepEqual(f.pet.getBounds(), bounds);
});

test('桌面右键菜单以第一项为锚点，保留完整菜单及关闭回调', async () => {
  const f = await fixture();
  f.send('pet:context-menu');
  const { value, options } = f.popups.at(-1);
  assert.equal(options.window, f.pet);
  assert.equal(options.positioningItem, 0);
  assert.equal(value[0].label, '和球球聊聊');
  assert.equal(value.at(-1).label, '退出球球');
  assert.equal(typeof options.callback, 'function');
});

test('边缘展开时任务结果菜单保持展示，移出半球超过900ms仍能打开当前任务', async () => {
  const f = await fixture({ codexEnabled: true });
  menuItem(f, 'edge-left').click();
  f.activity.sample({ cursor: { x: -780, y: 140 }, petBounds: f.pet.getBounds(), locked: false });
  const shown = queueMultiCodexCompletion(f);
  f.send('pet:bubble-reply', { id: shown.id, action: 'codex-results' }, f.bubble);
  assert.equal(f.popups.length, 1);
  f.activity.sample({ cursor: { x: -500, y: 40 }, petBounds: f.pet.getBounds(), locked: false });
  f.advanceTo(5800);
  assert.equal(edgeSnapshot(f).mode, 'peeked', '鼠标进入原生结果菜单不能收起并作废提醒');
  await f.popups[0].value[0].click();
  assert.deepEqual(f.external, [`codex://threads/${TASK_ID}`]);
  f.popups[0].options.callback();
  f.advanceTo(6699);
  assert.equal(edgeSnapshot(f).mode, 'peeked');
  f.advanceTo(6700);
  assert.equal(edgeSnapshot(f).mode, 'tucked', '结果菜单关闭后恢复900ms收起');
});

for (const replacement of ['menu', 'window']) {
  test(`旧菜单关闭不能解除新${replacement}菜单的展开保护`, async () => {
    const f = await fixture();
    menuItem(f, 'edge-left').click();
    f.activity.sample({ cursor: { x: -780, y: 140 }, petBounds: f.pet.getBounds(), locked: false });
    f.call('showPetContextMenu()');
    const previousClose = f.popups[0].options.callback;
    let current = f.pet;
    if (replacement === 'window') {
      f.pet.destroy();
      current = f.call('createPetWindow()');
      current.emit('ready-to-show');
      current.webContents.emit('did-finish-load');
      menuItem(f, 'edge-left').click();
      f.activity.sample({ cursor: { x: -780, y: 140 }, petBounds: current.getBounds(), locked: false });
    }
    f.call('showPetContextMenu()');
    f.activity.sample({ cursor: { x: -500, y: 40 }, petBounds: current.getBounds(), locked: false });
    previousClose();
    f.advanceTo(800);
    assert.equal(f.call('edgeTuck.getPresentation().mode'), 'peeked');
    f.popups[1].options.callback();
    f.advanceTo(1700);
    assert.equal(f.call('edgeTuck.getPresentation().mode'), 'tucked');
  });
}

test('原生菜单打开失败会释放展开保护，不留下永久展开状态', async () => {
  const f = await fixture();
  menuItem(f, 'edge-left').click();
  f.activity.sample({ cursor: { x: -780, y: 140 }, petBounds: f.pet.getBounds(), locked: false });
  f.activity.sample({ cursor: { x: -500, y: 40 }, petBounds: f.pet.getBounds(), locked: false });
  f.call("Menu.buildFromTemplate = () => ({ popup() { throw new Error('popup failed'); } })");
  assert.throws(() => f.call('showPetContextMenu()'), /popup failed/);
  f.advanceTo(900);
  assert.equal(edgeSnapshot(f).mode, 'tucked');
});

test('监控按专用 workspace 提前排除球球聊天，不依赖新 thread ID 已登记', async () => {
  const f = await fixture({ codexEnabled: true });
  const { ignoreTask, ignoreThread } = f.connections[0].callbacks;
  assert.equal(ignoreTask(TASK_ID), false);
  assert.equal(ignoreThread({ id: TASK_ID, cwd: '/fixture/chat-workspace' }), true);
  assert.equal(ignoreThread({ cwd: '/fixture/chat-workspace/' }), true);
  for (const row of [null, {}, { cwd: '' }, { cwd: '/fixture/chat-workspace-other' }, { cwd: '/other/chat-workspace' }]) {
    assert.equal(ignoreThread(row), false);
  }
  f.chat.ownedThreads.add(TASK_ID);
  assert.equal(ignoreTask(TASK_ID), true);
});


test('界面配色在未开启Codex时可切换，持久化并同步已打开和后创建的窗口', async () => {
  const f = await fixture({ codexQuotaAppearance: 'light', uiTheme: 'blue' });
  const menu = findMenuItem(f.call('menuTemplate()'), 'color-mode');
  assert.equal(menu.label, '界面配色');
  assert.deepEqual(Array.from(menu.submenu.filter(item => item.id), item => item.id), ['color-appearance', 'ui-theme', 'color-accessible']);
  assert.equal(findMenuItem(menu.submenu, 'color-standard'), null);
  const toggle = findMenuItem(menu.submenu, 'color-accessible');
  assert.equal(toggle.label, '色弱友好（增强对比度）');
  assert.equal(toggle.type, 'checkbox');
  toggle.click({ checked: true });
  assert.equal(f.saved.at(-1).colorMode, 'accessible');
  assert.equal(f.saved.at(-1).codexQuotaAppearance, 'light');
  assert.equal(f.connections.length, 0);
  assert.deepEqual(f.pet.messages.filter(row => row.channel === 'pet:color-mode').at(-1), { channel: 'pet:color-mode', packet: 'accessible' });
  const late = new f.windowClass({ x: 0, y: 0, width: 100, height: 100 });
  late.webContents.emit('did-finish-load');
  assert.equal(late.messages.at(-1).packet, 'accessible');
  findMenuItem(f.call('menuTemplate()'), 'color-accessible').click({ checked: false });
  assert.equal(late.messages.at(-1).packet, 'standard');
  assert.equal(f.saved.at(-1).uiTheme, 'blue');
  assert.equal(f.saved.at(-1).codexQuotaAppearance, 'light');
  assert.equal(findMenuItem(f.call('menuTemplate()'), 'color-accessible').checked, false);
});

test('保存配色失败时保留原有选择，不向窗口广播未保存的模式', async () => {
  const f = await fixture({ colorMode: 'accessible', saveError: new Error('COLOR_WRITE_FAILURE') });
  f.call('writeError = () => {}');
  const count = f.pet.messages.length;
  assert.equal(f.call("setColorMode('standard')"), false);
  assert.equal(f.call('settings.colorMode'), 'accessible');
  assert.equal(f.pet.messages.length, count);
  assert.equal(findMenuItem(f.call('menuTemplate()'), 'color-accessible').checked, true);
});


test('色弱友好与标准配色使用同一全局外观，Codex关闭时也能保存，旧额度调用同步', async () => {
  const f=await fixture({colorMode:'accessible',codexQuotaAppearance:'dark'});
  findMenuItem(f.call('menuTemplate()'),'color-appearance-light').click();
  assert.equal(f.saved.at(-1).codexQuotaAppearance,'light');assert.equal(f.saved.at(-1).colorMode,'accessible');
  assert.equal(f.pet.colorAppearance,'light');assert.equal(f.connections.length,0);
  assert.equal(findMenuItem(f.call('menuTemplate()'),'color-appearance-light').checked,true);
  const connected=await fixture({colorMode:'accessible',codexEnabled:true,codexQuotaAppearance:'dark'});
  connected.call("setCodexPreference('codexQuotaAppearance','light')");assert.equal(connected.pet.colorAppearance,'light');
});

test('外观保存失败时保留原有配色且不广播', async () => {
  const f=await fixture({colorMode:'accessible',codexQuotaAppearance:'dark',saveError:new Error('APPEARANCE_WRITE')});
  f.call('writeError=()=>{}');const count=f.pet.messages.length;
  assert.equal(f.call("setInterfaceAppearance('light')"),false);
  assert.equal(f.call('settings.codexQuotaAppearance'),'dark');assert.equal(f.pet.messages.length,count);
});


test('命名收藏新增改名删除仅写库，桌面聊天和启动快照保持，重开可读取', async () => {
  const f=await fixture(); f.call('openCustomization()');
  const editor=f.windows.find(win=>win.options.title==='定制球球');
  const before=f.call('JSON.stringify({customization:settings.customization,startup:settings.startupAppearance})');
  const syncs=f.chatWindow.appearances,commands=f.commands.length;
  const saved=await f.invoke('pet:appearance-preset-add',{name:'  薄荷  ',appearance:{shape:'square',bodyColor:'#2A8B6F',auroraTransparency:30}},editor.webContents);
  assert.equal(saved.ok,true);assert.equal(saved.presets.length,1);assert.equal(saved.presets[0].name,'薄荷');
  assert.match(saved.presets[0].id,/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i);
  assert.equal(f.call('JSON.stringify({customization:settings.customization,startup:settings.startupAppearance})'),before);
  assert.equal(f.chatWindow.appearances,syncs);assert.equal(f.commands.length,commands);
  const restarted=await fixture({loadedSettings:f.saved.at(-1)});restarted.call('openCustomization()');
  const reopen=restarted.windows.find(win=>win.options.title==='定制球球');
  const value=await restarted.invoke('pet:customization-get',null,reopen.webContents);
  assert.equal(value.appearancePresets[0].appearance.bodyColor,'#2A8B6F');
  const writes=f.saved.length;
  assert.equal((await f.invoke('pet:appearance-preset-add',{name:'薄荷',appearance:{shape:'cloud'}},editor.webContents)).ok,false);
  assert.equal(f.saved.length,writes);
  const renamed=await f.invoke('pet:appearance-preset-rename',{id:saved.presets[0].id,name:'奶糖'},editor.webContents);
  assert.equal(renamed.presets[0].id,saved.presets[0].id);assert.equal(renamed.presets[0].name,'奶糖');
  assert.equal((await f.invoke('pet:appearance-preset-delete',{id:saved.presets[0].id},editor.webContents)).presets.length,0);
  assert.equal(f.call('JSON.stringify({customization:settings.customization,startup:settings.startupAppearance})'),before);
  assert.equal(f.chatWindow.appearances,syncs);
});


test('可信收藏入口拒绝改名重复及隐藏字段差异，拒绝时不写库也不改变形象', async () => {
  const f=await fixture(); f.call('openCustomization()');
  const editor=f.windows.find(win=>win.options.title==='定制球球');
  const appearance={shape:'square',bodyColor:'#2A8B6F',eyeSpacing:1.1,auroraTransparency:30,
    shapeTuning:{width:1.1,height:1,softness:0.5,asymmetry:0}};
  const first=await f.invoke('pet:appearance-preset-add',{name:'薄荷',appearance},editor.webContents);
  assert.equal(first.ok,true);
  const before=f.call('JSON.stringify(settings)');
  const writes=f.saved.length,syncs=f.chatWindow.appearances,commands=f.commands.length;
  for (const candidate of [
    {...appearance,bodyColor:'#2a8b6f',eyeSpacing:1.104,
      shapeTuning:{asymmetry:0,softness:0.5,height:1,width:1.104}},
    {...appearance,glowPinkColor:'#123456',glowGoldColor:'#ABCDEF',auroraStyle:'simple',auroraContour:'six-lobe'}
  ]) {
    assert.deepEqual({...await f.invoke('pet:appearance-preset-add',{name:'新名字',appearance:candidate},editor.webContents)},
      {ok:false,error:'已收藏为「薄荷」，无需重复保存'});
    assert.equal(f.call('JSON.stringify(settings)'),before);
    assert.equal(f.saved.length,writes);
  }
  assert.equal(f.chatWindow.appearances,syncs);assert.equal(f.commands.length,commands);
  const changed=await f.invoke('pet:appearance-preset-add',{
    name:'新名字',appearance:{...appearance,auroraTransparency:40}
  },editor.webContents);
  assert.equal(changed.ok,true);assert.equal(changed.presets.length,2);
  assert.equal(changed.presets[0].id,first.presets[0].id);
  assert.deepEqual({...await f.invoke('pet:appearance-preset-add',{
    name:'薄荷',appearance:{...appearance,bodyColor:'#123456'}
  },editor.webContents)},{ok:false,error:'已有同名形象，请换一个名称'});
});

test('收藏IPC拒绝外来窗口和锁屏，保存失败原列表与快照回滚', async () => {
  const f=await fixture({saveError:Error('PRESET_WRITE_FAILURE')});f.call('writeError=()=>{}');f.call('openCustomization()');
  const editor=f.windows.find(win=>win.options.title==='定制球球');
  const request={name:'薄荷',appearance:{shape:'square'}};
  const before=f.call('JSON.stringify(settings)');
  assert.equal((await f.invoke('pet:appearance-preset-add',request)).ok,false,'桌面sender不可信');
  f.powerMonitor.emit('lock-screen');
  assert.equal((await f.invoke('pet:appearance-preset-add',request,editor.webContents)).ok,false);
  f.powerMonitor.emit('unlock-screen');
  assert.equal((await f.invoke('pet:appearance-preset-add',request,editor.webContents)).ok,false);
  assert.equal(f.call('JSON.stringify(settings)'),before);assert.equal(f.saved.length,0);
});

test('收藏名称20项上限与同名改名拒绝，不接受客户端伪造ID或缺失外观', async () => {
  const f=await fixture();f.call('openCustomization()');const editor=f.windows.find(win=>win.options.title==='定制球球');
  for(const name of ['', 'a'.repeat(25), 'a\nb']) assert.equal((await f.invoke('pet:appearance-preset-add',{name,appearance:{shape:'blob'}},editor.webContents)).ok,false);
  assert.equal((await f.invoke('pet:appearance-preset-add',{name:'无外观'},editor.webContents)).ok,false);
  let first;
  for(let index=0;index<20;index++){const result=await f.invoke('pet:appearance-preset-add',{id:'forged',name:'形象'+index,appearance:{shape:'blob',bodyColor:'#'+(index+1).toString(16).padStart(6,'0')}},editor.webContents);assert.equal(result.ok,true);first ||= result.presets[0].id;}
  assert.deepEqual({...await f.invoke('pet:appearance-preset-add',{name:'第21套',appearance:{shape:'cloud'}},editor.webContents)},{ok:false,error:'最多保存 20 套形象，可先删除不再需要的形象'});
  assert.equal((await f.invoke('pet:appearance-preset-rename',{id:first,name:'形象1'},editor.webContents)).ok,false);
  assert.equal((await f.invoke('pet:appearance-preset-delete',{id:'forged'},editor.webContents)).ok,false);
  assert.equal(f.call('settings.appearancePresets.length'),20);
});


test('三种主题菜单独立保存，不覆盖浅深外观、色弱或球球形象，重启保留', async () => {
  const f = await fixture({ colorMode: 'accessible', codexQuotaAppearance: 'dark' });
  const before = f.call('JSON.stringify({customization:settings.customization,startup:settings.startupAppearance})');
  const themes = findMenuItem(f.call('menuTemplate()'), 'ui-theme');
  assert.deepEqual(Array.from(themes.submenu, item => item.label), ['薄荷绿', '晴空蓝', '暮光紫']);
  assert.equal(findMenuItem(themes.submenu, 'ui-theme-green').checked, true);
  findMenuItem(themes.submenu, 'ui-theme-blue').click();
  assert.equal(f.saved.at(-1).uiTheme, 'blue');
  assert.equal(f.saved.at(-1).colorMode, 'accessible');
  assert.equal(f.saved.at(-1).codexQuotaAppearance, 'dark');
  assert.equal(f.pet.uiTheme, 'blue');
  assert.equal(f.pet.colorAppearance, 'dark');
  assert.equal(f.call('JSON.stringify({customization:settings.customization,startup:settings.startupAppearance})'), before);
  findMenuItem(themes.submenu, 'ui-theme-purple').click();
  assert.equal(f.saved.at(-1).uiTheme, 'purple');
  assert.equal(f.pet.uiTheme, 'purple');
  assert.equal(f.saved.at(-1).colorMode, 'accessible');
  assert.equal(f.saved.at(-1).codexQuotaAppearance, 'dark');
  assert.equal(f.call('JSON.stringify({customization:settings.customization,startup:settings.startupAppearance})'), before);
  const restarted = await fixture({ loadedSettings: f.saved.at(-1) });
  assert.equal(findMenuItem(restarted.call('menuTemplate()'), 'ui-theme-purple').checked, true);
  restarted.pet.webContents.emit('did-finish-load');
  assert.equal(restarted.pet.uiTheme, 'purple');
  const writes = f.saved.length;
  assert.equal(f.call("setUiTheme('invalid')"), false);
  assert.equal(f.call("setUiTheme('purple')"), false);
  assert.equal(f.saved.length, writes);
});

test('主题保存失败时回滚且不广播，菜单保持之前的选择', async () => {
  const f = await fixture({ uiTheme: 'blue', saveError: Error('THEME_WRITE_FAILURE') });
  f.call('writeError = () => {}');
  const messages = f.pet.messages.length;
  assert.equal(f.call("setUiTheme('green')"), false);
  assert.equal(f.call('settings.uiTheme'), 'blue');
  assert.equal(f.pet.messages.length, messages);
  assert.equal(findMenuItem(f.call('menuTemplate()'), 'ui-theme-blue').checked, true);
});

test('可信定制入口完整解码副本后保存内容ID，源与副本引用都可收藏且不持久化URL', async () => {
  const sourceId = `codex-${'a'.repeat(64)}`, copiedId = `codex-${'b'.repeat(64)}`;
  for (const version of [1, 2]) for (const scale of [3, 2, 1]) {
    const rows = version === 1 ? 9 : 11, f = await fixture();
    f.call('openCustomization()');
    const editor = f.call('customizationWindow'), decodes = [];
    f.call(`codexPets = {
      getImported(id) { if(id!==${JSON.stringify(copiedId)}) throw Error('not imported');
        return {id,name:'测试形象',version:${version},rows:${rows},spriteScale:${scale},spritesheetPath:'/fixture/copied.webp'}; },
      importPet(id) { if(id!==${JSON.stringify(sourceId)}) throw Error('unknown source');
        return this.getImported(${JSON.stringify(copiedId)}); },
      resolve(id) { if(id!==${JSON.stringify(sourceId)}) throw Error('unknown source');
        return {...this.getImported(${JSON.stringify(copiedId)}),id,spritesheetPath:'/fixture/source.webp'}; }
    }`);
    editor.webContents.executeJavaScriptInIsolatedWorld = async (world, scripts) => {
      decodes.push({ world, code: scripts[0].code }); return { width: 1536 * scale, height: rows * 208 * scale };
    };
    const appearance = { shape: 'codex-pet', codexPetId: sourceId, auroraTransparency: 20,
      imageURL: 'file:///untrusted.webp', codexPet: { id: sourceId, imageURL: 'file:///untrusted.webp' } };
    assert.equal(await f.invoke('pet:customization-save', { appearance }, editor.webContents), true);
    assert.equal(f.call('settings.customization.appearance.codexPetId'), copiedId);
    assert.equal(f.call('settings.startupAppearance.codexPetId'), copiedId);
    const preset = await f.invoke('pet:appearance-preset-add', { name: '测试收藏', appearance: { ...appearance, codexPetId: copiedId } }, editor.webContents);
    assert.equal(preset.ok, true); assert.equal(preset.presets[0].appearance.codexPetId, copiedId);
    const duplicate = await f.invoke('pet:appearance-preset-add', { name: '另一收藏', appearance }, editor.webContents);
    assert.equal(duplicate.ok, false); assert.match(duplicate.error, /已收藏/);
    assert.equal(decodes.length, 3);
    for (const decode of decodes) {
      assert.equal(decode.world, 1004); assert.match(decode.code, /file:\/\/\/fixture\/copied\.webp/);
      assert.doesNotMatch(decode.code, /untrusted\.webp|source\.webp/);
    }
    const settings = f.call('JSON.stringify(settings)');
    assert.equal(settings.includes('imageURL'), false); assert.equal(settings.includes('.webp'), false);
    assert.equal(f.pet.messages.filter(message => message.channel === 'pet:settings').at(-1).packet.codexPet.id, copiedId);
  }
});

test('副本解码失败或尺寸不符时拒绝保存与新增收藏，原设置和广播均保持', async () => {
  const sourceId = `codex-${'c'.repeat(64)}`, copiedId = `codex-${'d'.repeat(64)}`;
  for (const dimensions of [null, { width: 1536, height: 1872 }, { width: 2304, height: 3432 }, { width: 6144, height: 9152 }, { width: 4608, height: 2288 }]) {
    const f = await fixture(); f.call('writeError=()=>{};openCustomization()');
    f.call(`settings.startupAppearance=normalizeAppearance({shape:'cloud'});
      settings.appearancePresets=[{id:'00000000-0000-4000-8000-000000000001',name:'既有收藏',appearance:normalizeAppearance({shape:'square'})}];`);
    const editor = f.call('customizationWindow');
    f.call(`codexPets = {
      getImported(id) { if(id!==${JSON.stringify(copiedId)}) throw Error('not imported');
        return {id,name:'失败形象',version:2,rows:11,spritesheetPath:'/fixture/copied.webp'}; },
      importPet(id) { if(id!==${JSON.stringify(sourceId)}) throw Error('unknown source');
        return this.getImported(${JSON.stringify(copiedId)}); },
      resolve(id) { return {...this.getImported(${JSON.stringify(copiedId)}),id,spritesheetPath:'/fixture/source.webp'}; }
    }`);
    editor.webContents.executeJavaScriptInIsolatedWorld = async () => dimensions;
    const before = f.call('JSON.stringify(settings)'), messages = f.pet.messages.length, appearances = f.chatWindow.appearances;
    const appearance = { shape: 'codex-pet', codexPetId: sourceId };
    assert.equal(await f.invoke('pet:customization-save', { appearance }, editor.webContents), false);
    assert.equal((await f.invoke('pet:appearance-preset-add', { name: '失败收藏', appearance }, editor.webContents)).ok, false);
    assert.equal(f.call('JSON.stringify(settings)'), before);
    assert.equal(f.saved.length, 0); assert.equal(f.pet.messages.length, messages);
    assert.equal(f.chatWindow.appearances, appearances);
  }
});

test('番茄免打扰收起全部普通气泡，保留后台与待办提醒，休息时恢复互动', async () => {
  const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
  const menu = f.call('menuTemplate()');
  const entry = menu.findIndex(item => item.id === 'pomodoro-open');
  assert.equal(menu[entry - 1].id, 'shortcut-settings');
  assert.equal(menu[entry - 2].label, '便签与待办');
  menu[entry].click();
  assert.equal(f.pomodoroWindows.opens, 1);
  assert.equal(f.call('pomodoroQuiet'), false, '打开面板尚不免打扰');
  f.pomodoro.change(true);
  assert.equal(f.call('canPresentCodex()'), false);
  assert.equal(f.call("showDialogue('work')"), null);
  assert.equal(f.call("showDialogue('thought')"), null);
  const bubbles = f.bubble.shows.length;
  const lastDirect = f.call('dialogue._lastDirectAt'), lastBubble = f.call('dialogue._lastBubbleAt');
  for (const scene of ['pet', 'play', 'hello', 'drop']) assert.equal(f.call(`showDialogue(${JSON.stringify(scene)})`), null);
  assert.equal(f.call('dialogue._lastDirectAt'), lastDirect, '免打扰期间不消耗互动冷却');
  assert.equal(f.call('dialogue._lastBubbleAt'), lastBubble, '免打扰期间不消耗气泡冷却');
  assert.equal(f.call("showBubble({id: 'late', text: '迟到的普通会话'})"), false, '共享出口拦截迟到或新来源的气泡');
  assert.equal(f.bubble.shows.length, bubbles);
  assert.equal(f.call("showUpdateBubble({ latestVersion: '9.9.9' })"), false);
  assert.equal(f.notes.pauses, 0, '专注不暂停用户待办到时提醒');
  const before = f.commands.length;
  f.notes.options.onComplete();
  assert.equal(f.commands.length, before, '待办完成不附带球球跳动');
  assert.equal(f.connections[0].closed, false, '后台联动继续');
  assert.equal(f.call('settings.bubblesEnabled'), true, '不覆盖用户互动偏好');
  assert.equal(f.pet.messages.filter(row => row.channel === 'pet:settings').at(-1).packet.focusQuiet, true);
  f.pomodoro.change(false);
  assert.ok(f.call("showDialogue('pet')"), '进入休息或结束专注后可正常回应');
  f.notes.options.onComplete();
  assert.equal(f.commands.at(-1).motion, 'hop');
  assert.equal(f.call('settings.bubblesEnabled'), true);
});

test('贴边保留番茄窗口与鼓励权限，普通互动继续收起，隐藏和锁屏仍禁用', async () => {
  const f = await fixture();
  for (const side of ['left', 'right']) {
    f.call(`dockPet('${side}')`);
    assert.equal(f.call('edgeTuck.getPresentation().mode'), 'tucked');
    assert.equal(f.pomodoroWindows.options.isSuppressed(), false);
    assert.equal(f.pomodoro.options.canEncourage(), true);
    f.call('openPomodoro()');
    assert.equal(f.call('edgeTuck.getPresentation().side'), side, '打开面板保持贴边');
    assert.equal(f.call('edgeTuck.getPresentation().mode'), 'tucked');
    assert.equal(f.call("showDialogue('pet')"), null);
    assert.equal(f.call("showBubble({id:'edge',text:'普通互动'})"), false);
    f.pomodoro.change(true);
    assert.equal(f.pomodoroWindows.options.isSuppressed(), false, '专注静默不遮住自身窗口');
    f.pomodoro.change(false);
    f.call('edgeTuck.suspend()');
    assert.equal(f.pomodoroWindows.options.isSuppressed(), true);
    assert.equal(f.pomodoro.options.canEncourage(), false);
    f.call('edgeTuck.resume()');
  }
  f.call('screenLocked = true');
  assert.equal(f.pomodoroWindows.options.isSuppressed(), true);
  assert.equal(f.pomodoro.options.canEncourage(), false);
  f.call('screenLocked = false; edgeTuck.hide()');
  assert.equal(f.pomodoroWindows.options.isSuppressed(), true);
  assert.equal(f.pomodoro.options.canEncourage(), false);
  f.quotaLabel.show({ items: [{ remaining: 79 }] });
  assert.deepEqual(f.pomodoroWindows.options.getQuotaBounds(), f.quotaLabel.getVisibleBounds());
  f.quotaLabel.hide(); assert.equal(f.pomodoroWindows.options.getQuotaBounds(), null);
  f.quotaLabel.show({ items: [] }); assert.equal(f.pomodoroWindows.options.getQuotaBounds(), null);
});

test('番茄完成避让只读取真实可见待办，待办布局变化立即同步番茄窗口', async () => {
  const f = await fixture();
  assert.equal(f.pomodoroWindows.options.getReminderBounds(), null);
  const bounds = { x: 120, y: 160, width: 360, height: 190 };
  const reminder = { visible: true, destroyed: false, isVisible() { return this.visible; },
    isDestroyed() { return this.destroyed; }, getBounds() { assert.equal(this.destroyed, false); return bounds; } };
  f.notes.windows.reminder = reminder;
  assert.deepEqual(f.pomodoroWindows.options.getReminderBounds(), bounds);
  let syncs = 0; f.pomodoroWindows.sync = () => syncs++;
  f.notes.options.onReminderLayout(); assert.equal(syncs, 1);
  reminder.visible = false; assert.equal(f.pomodoroWindows.options.getReminderBounds(), null);
  reminder.visible = true; reminder.destroyed = true;
  assert.equal(f.pomodoroWindows.options.getReminderBounds(), null);
});

test('专注中的自动更新只记住版本，不回退弹窗或结束后补弹，手动检查仍可用', async () => {
  const f = await fixture();
  f.pomodoro.change(true);
  await f.call('checkForUpdates()');
  assert.equal(f.call('availableUpdate.latestVersion'), '0.3.26', '后台更新结果与菜单入口保持');
  assert.equal(f.bubble.shows.length, 0);
  assert.equal(f.call('aboutWindow'), null, '气泡静默后不能回退打开更新窗口');
  assert.equal(f.saved.at(-1).lastUpdateNotifiedVersion, '0.3.26', '静默期版本已消费');
  f.pomodoro.change(false);
  f.advanceTo(6 * 60 * 60 * 1000);
  await f.call('checkForUpdates()');
  assert.equal(f.updateChecks.length, 2);
  assert.equal(f.bubble.shows.length, 0);
  assert.equal(f.call('aboutWindow'), null, '后续自动检查不补弹同一版本');
  f.pomodoro.change(true);
  await f.call('checkForUpdates(true)');
  assert.equal(f.call('aboutWindow.isVisible()'), true, '用户主动检查更新可以打开');
});

test('番茄退出保存失败保留应用和后台资源，成功重试才清理', async () => {
  const f = await fixture({ codexEnabled: true });
  f.pomodoro.close = () => ({ ok: false, message: '保存失败' });
  let prevented = 0;
  f.app.emit('before-quit', { preventDefault() { prevented++; } });
  assert.equal(prevented, 1);
  assert.equal(f.call('isQuitting'), false);
  assert.equal(f.call('quitCleanupStarted'), false);
  assert.equal(f.connections[0].closed, false);
  assert.equal(f.dialogs.at(-1)[0], f.pet);
  assert.equal(f.dialogs.at(-1)[1].title, '番茄钟尚未保存');
  f.pomodoro.close = () => ({ ok: true });
  f.app.emit('before-quit', { preventDefault() { prevented++; } });
  assert.equal(f.call('quitCleanupStarted'), true);
});

test('咩咩完成提醒使用本地原画时长，拒绝渲染端伪造时长，其他形态保持原协议', async t => {
  const manifest=require('../assets/sheep/manifest.json');
  for(const shape of ['new-year-sheep','blob']) {
    const f=await fixture({codexEnabled:true}); t.after(()=>f.app.emit('before-quit'));
    f.call(`settings.customization.appearance.shape='${shape}'; settings.customization.appearance.sheepTheme='none'`);
    const ack=queueCodexCompletion(f);
    f.call('windowMotion.start = request => { globalThis.lastSheepHostRequest = request; return true; }');
    f.send('pet:codex-motion-ready',{...ack,durationMs:60000});
    const actual=f.call('lastSheepHostRequest'); assert.ok(actual);
    const duration=shape==='new-year-sheep' ? manifest.themes.none.actions.complete.durations.reduce((sum,ms)=>sum+ms,0) : undefined;
    assert.equal(actual.durationMs,duration);
    assert.equal(actual.action,ack.action,'保留原所有权、token和action协议');
    assert.equal(actual.token,ack.token);
  }
});


test('独立送物主进程只接受当前羊页面状态和自有源窗手势，改尺寸/隐藏/退出取消且不移动羊',async t=>{
 t.mock.timers.enable({apis:['setTimeout','Date']});t.mock.method(Math,'random',()=>0);
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call("settings.customization.appearance.shape='new-year-sheep';settings.customization.appearance.sheepTheme='halloween'");
 const state={eligible:true,theme:'halloween',facing:'right',ink:{x:.15,y:.1,width:.7,height:.85}},before=f.pet.getBounds(),count=f.windows.length;
 f.send('pet:offering-state',state,{});assert.equal(f.windows.length,count);
 f.send('pet:offering-state',state);assert.equal(f.windows.length,count);t.mock.timers.tick(120000);const source=f.windows.at(-1);assert.notEqual(source,f.pet);source.webContents.emit('did-finish-load');assert.equal(source.visible,true);assert.equal(source.options.width,44);assert.equal(source.options.focusable,false);
 f.send('pet:offering-input',{type:'begin',x:22,y:22},f.pet.webContents);assert.equal(f.pet.messages.filter(v=>v.channel==='pet:offering-pointer').length,0);
 f.send('pet:offering-input',{type:'begin',x:22,y:22},source.webContents);assert.equal(f.pet.messages.at(-1).packet.type,'begin');assert.deepEqual(f.pet.getBounds(),before);
 f.pet.emit('resize');assert.equal(source.visible,false);assert.equal(f.pet.messages.some(v=>v.channel==='pet:offering-pointer'&&v.packet.type==='cancel'),true);
 f.send('pet:offering-state',state);assert.equal(source.visible,false);t.mock.timers.tick(120000);assert.equal(source.visible,true);f.pet.hide();assert.equal(source.visible,false);
 f.app.emit('before-quit');assert.equal(source.destroyed,true);
});

test('主进程短动作无ink暂停保留入口deadline，不信伪造sender且不污染C额度墨迹',async t=>{
 t.mock.timers.enable({apis:['setTimeout','Date']});t.mock.method(Math,'random',()=>0);
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call("settings.customization.appearance.shape='new-year-sheep';settings.customization.appearance.sheepTheme='christmas'");
 const state={eligible:true,theme:'christmas',facing:'right',settled:true,ink:{x:.15,y:.1,width:.7,height:.85}};
 f.send('pet:offering-state',state);t.mock.timers.tick(60000);const saved=f.call('sheepQuotaInk.ink.width');
 f.send('pet:offering-state',{eligible:false,transient:true,theme:'christmas',facing:'right',settled:true});
 assert.equal(f.call('sheepQuotaInk.ink.width'),saved,'临时无轮廓状态不能写入额度卡');
 const count=f.windows.length;t.mock.timers.tick(60000);assert.equal(f.windows.length,count,'到期仍动作中不创建入口');
 f.send('pet:offering-state',state);const source=f.windows.at(-1);assert.notEqual(source,f.pet);source.webContents.emit('did-finish-load');assert.equal(source.visible,true,'动作后沿用已到deadline');
 f.send('pet:offering-state',{eligible:false},{});assert.equal(source.visible,true,'伪造sender不能清空排期');
});


test('全局设置复用单一窗口、拒绝其他窗口操作并同步现有设置', async () => {
  const f = await fixture();
  menuItem(f, 'global-settings').click();
  const win = f.call('globalSettingsWindow');
  win.emit('ready-to-show');
  menuItem(f, 'global-settings').click();
  assert.equal(f.call('globalSettingsWindow'), win);
  assert.equal(await f.invoke('pet:global-settings-get'), null);
  const read = () => f.invoke('pet:global-settings-get', undefined, win.webContents);
  let state = await read();
  assert.ok(!JSON.stringify(state).includes('global-settings'));
  const workbuddy = state.entries.find(item => item.id === '/workbuddy-enabled');
  assert.equal(workbuddy.label, '启用 WorkBuddy 联动'); assert.equal(workbuddy.type, 'checkbox');
  assert.equal(workbuddy.checked, false);
  const interaction = state.entries.find(item => item.label === '球球与互动');
  const bubbles = interaction.children.find(item => item.label === '互动气泡');
  assert.equal(bubbles.checked, true);
  const result = await f.invoke('pet:global-settings-action', bubbles.id, win.webContents, false);
  assert.equal(result.error, undefined);
  assert.equal(f.call('settings.bubblesEnabled'), false);
  assert.equal(f.saved.at(-1).bubblesEnabled, false);
  f.call("setCompanionSetting('bubblesEnabled', true)");
  state = await read();
  assert.equal(state.entries.find(item => item.label === '球球与互动').children.find(item => item.label === '互动气泡').checked, true);
  const codex = state.entries.find(item => item.id === '/codex-menu');
  const disabled = codex.children.find(item => item.id.endsWith('/codex-quota-visible'));
  assert.ok((await f.invoke('pet:global-settings-action', disabled.id, win.webContents, true)).error);
  win.hide();
  assert.ok(await read());
  assert.ok((await f.invoke('pet:global-settings-action', bubbles.id, win.webContents, false)).error);
});

test('全局设置启用 Codex 必须完成原有授权，取消后保持关闭', async () => {
  const f = await fixture({ consent: async () => ({ response: 1 }) });
  f.call('openGlobalSettings()');
  const win = f.call('globalSettingsWindow'); win.emit('ready-to-show');
  const result = await f.invoke('pet:global-settings-action', '/codex-menu/codex-enabled', win.webContents, true);
  assert.equal(f.consents.length, 1);
  assert.equal(f.call('settings.codexEnabled'), false);
  assert.ok(result.error);
});

test('settings ZCode activation awaits its existing consent and preferences remain isolated from Codex', async t => {
  const { createZcodeLink } = require('../lib/zcode-link');
  let answer, asks = 0, link; const enabled = [], layouts = [];
  const f = await fixture({ zcodeLinkFactory: options => {
    link = createZcodeLink({ ...options, requestConsent: () => { asks++; return new Promise(resolve => { answer = resolve; }); },
      onEnabledChanged: async () => {},
      createCompanion: () => ({ getSnapshot: () => ({ enabled: false }), setEnabled: async value => enabled.push(value), close() {} }),
      createCard: () => ({ show() { layouts.push('show'); }, hide() { layouts.push('hide'); }, destroy() { layouts.push('destroy'); }, getWindow: () => null,
        getVisibleBounds: () => null, reposition() {}, setAlwaysOnTop() {} }),
      createDetails: () => ({ isVisible: () => false, close() {}, destroy() {}, setAlwaysOnTop() {} }) });
    return link;
  } });
  t.after(() => f.app.emit('before-quit'));
  f.call('openGlobalSettings()');const win = f.call('globalSettingsWindow');win.emit('ready-to-show');
  const act = (id,value) => f.invoke('pet:global-settings-action', `/zcode-menu/${id}`, win.webContents, value);
  const first = act('zcode-enabled',true); let done=false;first.then(()=>{done=true;});await flush();
  assert.equal(asks,1);assert.equal(done,false,'the settings switch must not report completion while consent is open');
  assert.notEqual(f.call('settings.zcodeEnabled'),true);
  answer(false);assert.ok((await first).error);assert.equal(link.isEnabled(),false);
  assert.equal(enabled.includes(true),false);
  const accepted=act('zcode-enabled',true);await flush();answer(true);assert.equal((await accepted).error,undefined);
  assert.equal(link.isEnabled(),true);assert.equal(f.call('settings.zcodeEnabled'),true);
  const beforeCodex=f.call('JSON.stringify([settings.codexEnabled,settings.codexQuotaAlwaysVisible,settings.codexQuotaLabelSize,settings.codexQuotaFunEnabled])');
  for(const [id,value]of [['zcode-quota-visible',false],['zcode-quota-fun',false],['zcode-quota-size/zcode-size-standard',true]]) {
    assert.equal((await act(id,value)).error,undefined);
  }
  assert.equal(f.call('settings.zcodeQuotaAlwaysVisible'),false);assert.equal(f.call('settings.zcodeQuotaFunEnabled'),false);assert.equal(f.call('settings.zcodeQuotaLabelSize'),'standard');
  assert.equal(f.call('JSON.stringify([settings.codexEnabled,settings.codexQuotaAlwaysVisible,settings.codexQuotaLabelSize,settings.codexQuotaFunEnabled])'),beforeCodex);
  link.menu().submenu.find(item => item.id === 'zcode-quota-visible').click({ checked:true });
  const refreshed = await f.invoke('pet:global-settings-get', undefined, win.webContents);
  assert.equal(refreshed.entries.find(item => item.id === '/zcode-menu').children.find(item => item.id.endsWith('/zcode-quota-visible')).checked,true,'the existing snapshot reflects a native menu change');
  assert.equal((await act('zcode-enabled',false)).error,undefined);assert.equal(link.isEnabled(),false);assert.equal(enabled.at(-1),false);assert.ok(layouts.includes('destroy'));
  assert.ok((await act('zcode-quota-visible',true)).error,'off preferences keep the existing disabled rule');
  win.hide();assert.ok((await act('zcode-enabled',true)).error);assert.equal(asks,2);
  win.show();f.powerMonitor.emit('lock-screen');assert.ok((await act('zcode-enabled',true)).error);assert.equal(asks,2);
});


test('全局快捷键保存校验来源、持久化并拒绝隐藏窗口操作', async t => {
  const f = await fixture();
  t.after(() => f.app.emit('before-quit'));
  f.call('openGlobalSettings("shortcuts")');
  const win = f.call('globalSettingsWindow'); win.emit('ready-to-show');
  const config = f.call('shortcutRegistrar.getConfig()');
  assert.equal((await f.invoke('pet:global-shortcuts-save', config)).ok, false);
  const invalid = await f.invoke('pet:global-shortcuts-save', { ...config, shape: 'invalid' }, win.webContents);
  assert.equal(invalid.ok, false);
  assert.equal(f.call('shortcutRegistrar.getConfig().shape'), config.shape);
  const result = await f.invoke('pet:global-shortcuts-save', { ...config, shape: 'list' }, win.webContents);
  assert.equal(result.ok, true);
  assert.equal(f.saved.at(-1).shortcutSettings.shape, 'list');
  win.hide();
  assert.equal((await f.invoke('pet:global-shortcuts-save', config, win.webContents)).ok, false);
});

test('日历功能快捷键从设置保存后复用日历入口，录制锁屏退出不触发且清除后释放', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.call('openGlobalSettings("shortcuts")');
  const win = f.call('globalSettingsWindow'); win.emit('ready-to-show');
  const config = f.call('shortcutRegistrar.getConfig()');
  assert.equal(config.calendar, '');
  const next = { ...config, calendar: 'Ctrl+Alt+L' };
  assert.equal((await f.invoke('pet:global-shortcuts-save', next)).ok, false, 'pet renderer cannot write settings');
  assert.equal((await f.invoke('pet:global-shortcuts-save', next, win.webContents)).ok, true);
  assert.equal(f.saved.at(-1).shortcutSettings.calendar, next.calendar);
  f.pressShortcut(next.calendar); assert.deepEqual(f.calendar.opens, [{}]);
  f.send('pet:global-shortcuts-record', true, win.webContents);
  f.pressShortcut(next.calendar); assert.equal(f.calendar.opens.length, 1, 'recording is suspended');
  f.send('pet:global-shortcuts-record', false, win.webContents);
  f.powerMonitor.emit('lock-screen');
  f.pressShortcut(next.calendar); assert.equal(f.calendar.opens.length, 1, 'locked screen cannot open calendar');
  f.powerMonitor.emit('unlock-screen');
  f.pressShortcut(next.calendar); assert.equal(f.calendar.opens.length, 2);
  f.call('openGlobalSettings("shortcuts")');
  assert.equal((await f.invoke('pet:global-shortcuts-save', { ...next, calendar: '' }, win.webContents)).ok, true);
  assert.equal(f.saved.at(-1).shortcutSettings.calendar, '');
  f.pressShortcut(next.calendar); assert.equal(f.calendar.opens.length, 2, 'clearing unregisters the binding');
  assert.equal((await f.invoke('pet:global-shortcuts-save', next, win.webContents)).ok, true);
  f.app.emit('before-quit');
  f.pressShortcut(next.calendar); assert.equal(f.calendar.opens.length, 2, 'quit releases the binding');
});

test('喝水全局键和可选面板打开同一设置页，不直接加水，隐藏面板项仍保留键', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const load = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function(file) { return file.endsWith('/shortcuts.html') ? Promise.resolve() : load.call(this, file); };
  f.call('openGlobalSettings("shortcuts")');
  const owner = f.call('globalSettingsWindow'); owner.emit('ready-to-show');
  const initial = f.call('shortcutRegistrar.getConfig()');
  assert.equal(initial.hydration, '');
  assert.equal(initial.hidden.includes('hydration'), true);
  const total = f.call('hydration.view().total');
  const config = { ...initial, hydration: 'Ctrl+Alt+H',
    order: ['hydration', ...initial.order.filter(id => id !== 'hydration')],
    hidden: [...initial.hidden.filter(id => id !== 'hydration'), 'custom'] };
  assert.equal((await f.invoke('pet:global-shortcuts-save', config, owner.webContents)).ok, true);
  const navigations = () => owner.messages.filter(message => message.channel === 'pet:global-settings-navigate' && message.packet === '/hydration').length;
  f.pressShortcut(config.hydration); assert.equal(navigations(), 1);
  assert.equal(f.call('hydration.view().total'), total, 'opening hydration never creates an entry');
  f.send('pet:global-shortcuts-record', true, owner.webContents);
  f.pressShortcut(config.hydration); assert.equal(navigations(), 1, 'recording suspends hydration routing');
  f.send('pet:global-shortcuts-record', false, owner.webContents);
  f.powerMonitor.emit('lock-screen'); f.pressShortcut(config.hydration);
  assert.equal(navigations(), 1, 'locked screen cannot open hydration');
  f.powerMonitor.emit('unlock-screen');
  f.call('openShortcuts()'); await flush();
  const panel = f.call('shortcutWindow.getWindow()');
  panel.webContents.getURL = () => require('node:url').pathToFileURL(path.resolve(__dirname, '../shortcuts.html')).href;
  assert.equal(f.call('shortcutWindow.getState().layout.items[0].id'), 'hydration');
  f.send('shortcut:action', 'hydration', panel.webContents); assert.equal(navigations(), 2);
  assert.equal(f.call('hydration.view().total'), total);
  assert.equal((await f.invoke('pet:global-shortcuts-save', { ...config, hidden: [...config.hidden, 'hydration'] }, owner.webContents)).ok, true);
  f.call('openShortcuts()'); await flush();
  f.send('shortcut:action', 'hydration', panel.webContents); assert.equal(navigations(), 2, 'hidden panel item cannot route through IPC');
  f.pressShortcut(config.hydration); assert.equal(navigations(), 3, 'hidden panel item retains its global binding');
  assert.equal((await f.invoke('pet:global-shortcuts-save', { ...config, hydration: '' }, owner.webContents)).ok, true);
  f.pressShortcut(config.hydration); assert.equal(navigations(), 3, 'clearing the key unregisters it');
});

test('快捷面板可选日历天气复用原入口，隐藏日历面板项仍保留已设全局键', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const load = f.windowClass.prototype.loadFile;
  f.windowClass.prototype.loadFile = function(file) { return file.endsWith('/shortcuts.html') ? Promise.resolve() : load.call(this, file); };
  f.call('openGlobalSettings("shortcuts")');
  const owner = f.call('globalSettingsWindow'); owner.emit('ready-to-show');
  const config = { ...f.call('shortcutRegistrar.getConfig()'), calendar: 'Ctrl+Alt+L', hidden: ['custom', 'settings'],
    order: ['calendar', 'weather', 'chat', 'note', 'todo', 'pomodoro', 'custom', 'settings'] };
  assert.equal((await f.invoke('pet:global-shortcuts-save', config, owner.webContents)).ok, true);
  f.call('openShortcuts()'); await flush();
  const panel = f.call('shortcutWindow.getWindow()');
  panel.webContents.getURL = () => require('node:url').pathToFileURL(path.resolve(__dirname, '../shortcuts.html')).href;
  assert.equal(f.call('shortcutWindow.getState().layout.items[0].id'), 'calendar');
  f.send('shortcut:action', 'calendar', panel.webContents); assert.equal(f.calendar.opens.length, 1);
  f.call('openShortcuts()'); await flush(); f.send('shortcut:action', 'weather', panel.webContents);
  assert.equal(f.weather.opens, 1);
  assert.equal(f.weather.detailsOpens, 1, 'weather panel entry opens details instead of a folded card');
  assert.equal(f.weather.enabled, true);
  assert.equal((await f.invoke('pet:global-shortcuts-save', { ...config, hidden: [...config.hidden, 'calendar'] }, owner.webContents)).ok, true);
  assert.equal(f.saved.at(-1).shortcutSettings.calendar, 'Ctrl+Alt+L');
  f.call('openShortcuts()'); await flush();
  f.send('shortcut:action', 'calendar', panel.webContents); assert.equal(f.calendar.opens.length, 1, 'hidden panel entry is not executable through panel IPC');
  f.pressShortcut(config.calendar); assert.equal(f.calendar.opens.length, 2, 'the global key remains registered');
});

test('快捷面板及全局键打开天气详情时启用天气但保留隐藏天气卡选择', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.weather.cardVisible = false;
  f.call("openShortcutAction('weather')");
  assert.equal(f.weather.enabled, true); assert.equal(f.weather.detailsOpens, 1);
  assert.equal(f.weather.cardVisible, false, 'explicit weather access does not enable the passive desktop card');
  f.call('openGlobalSettings("shortcuts")');
  const owner = f.call('globalSettingsWindow'); owner.emit('ready-to-show');
  const config = { ...f.call('shortcutRegistrar.getConfig()'), weather: 'Ctrl+Alt+W' };
  assert.equal((await f.invoke('pet:global-shortcuts-save', config, owner.webContents)).ok, true);
  f.pressShortcut(config.weather);
  assert.equal(f.weather.detailsOpens, 2); assert.equal(f.weather.cardVisible, false);
  f.powerMonitor.emit('lock-screen'); f.pressShortcut(config.weather);
  assert.equal(f.weather.detailsOpens, 2, 'locked screen does not open details');
});


test('原生菜单保留核心联动开关与独立入口，完整偏好仍可在设置中心访问', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  const menu = f.call('compactMenuTemplate()');
  assert.deepEqual(Array.from(menu.filter(item => item.type !== 'separator'), item => item.label),
    ['和球球聊聊', '来定制球球', '专属皮肤  ✦ 定制', '便签与待办', '番茄钟', '日历', '喝水', '启用 Codex 联动', '启用 ZCode 联动', '启用 WorkBuddy 联动', '联动样式管理', '设置中心', '意见反馈', '关于球球', '检查更新', '退出球球']);
  const calendarMenu = findMenuItem(menu, 'calendar-menu');
  assert.ok(Array.isArray(calendarMenu.submenu));
  assert.ok(menu.every(item => item === calendarMenu || item.id === 'hydration' || !item.submenu), '既有三联动及其他入口仍保持直接操作，日历和喝水各自归组');
  assert.ok(findMenuItem(menu, 'workbuddy-enabled'));
  assert.equal(findMenuItem(menu, 'workbuddy-chat'), null);
  assert.equal(findMenuItem(menu, 'workbuddy-refresh'), null);
  assert.equal(findMenuItem(menu, 'workbuddy-menu'), null);
  const workbuddy = findMenuItem(menu, 'workbuddy-enabled');
  assert.equal(workbuddy.type, 'checkbox');
  assert.equal(workbuddy.checked, false);
  assert.equal(menu.indexOf(workbuddy), menu.indexOf(findMenuItem(menu, 'zcode-enabled')) + 1);
  assert.ok(findMenuItem(f.call('menuTemplate()'), 'notes-default-note'));
  assert.ok(findMenuItem(f.call('menuTemplate()'), 'codex-quota-period'));
  assert.equal(findMenuItem(menu, 'openai-api-usage'), null, '紧凑右键菜单不再单列API入口');
  assert.ok(findMenuItem(f.call('menuTemplate()'), 'openai-api-usage'), '完整命令目录保留API入口');
  findMenuItem(menu, 'global-settings').click();
  const settingsWindow = f.call('globalSettingsWindow');
  settingsWindow.emit('ready-to-show');
  const state = await f.invoke('pet:global-settings-get', undefined, settingsWindow.webContents);
  const codex = state.entries.find(item => item.id === '/codex-menu');
  const api = codex.children.find(item => item.id === '/codex-menu/openai-api-menu');
  const usage = api.children.find(item => item.id === '/codex-menu/openai-api-menu/openai-api-usage');
  assert.ok(usage, '设置中心Codex内保留API入口');
  await f.invoke('pet:global-settings-action', usage.id, settingsWindow.webContents);
  assert.ok(f.call('apiUsageWindow'), '设置中心API入口仍能打开费用窗口');
});


test('右键菜单核心联动开关跟随真实状态并复用授权入口', async t => {
  const f = await fixture({ consent: async () => ({ response: 1 }) });
  t.after(() => f.app.emit('before-quit'));
  const item = findMenuItem(f.call('compactMenuTemplate()'), 'codex-enabled');
  assert.equal(item.type, 'checkbox');
  assert.equal(item.checked, false);
  item.checked = true;
  item.click(item);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.consents.length, 1);
  assert.equal(f.call('settings.codexEnabled'), false);
  assert.equal(findMenuItem(f.call('compactMenuTemplate()'), 'codex-enabled').checked, false);
  const enabled = await fixture({ codexEnabled: true });
  t.after(() => enabled.app.emit('before-quit'));
  const toggle = findMenuItem(enabled.call('compactMenuTemplate()'), 'codex-enabled');
  assert.equal(toggle.checked, true);
  toggle.checked = false; toggle.click(toggle);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(enabled.call('settings.codexEnabled'), false);
  assert.equal(findMenuItem(enabled.call('compactMenuTemplate()'), 'codex-enabled').checked, false);
});

test('API 报告使用设置中心同款内嵌标题栏，保留安全窗口与尺寸', async () => {
  const f = await fixture();
  f.call('openGlobalSettings()');
  f.call('openApiUsage()');
  const api = f.call('apiUsageWindow');
  const settings = f.call('globalSettingsWindow');
  assert.equal(api.options.titleBarStyle, 'hiddenInset');
  assert.equal(api.options.titleBarStyle, settings.options.titleBarStyle);
  assert.deepEqual(api.options.trafficLightPosition, settings.options.trafficLightPosition);
  assert.equal(api.options.backgroundColor, settings.options.backgroundColor);
  assert.equal(api.options.width, 620); assert.equal(api.options.height, 700);
  assert.equal(api.options.minWidth, 460); assert.equal(api.options.minHeight, 520);
  assert.equal(api.options.webPreferences.sandbox, true);
  assert.equal(api.options.webPreferences.contextIsolation, true);
  assert.equal(api.options.webPreferences.nodeIntegration, false);
});

test('WorkBuddy 默认关闭且开启积分查询不改变 Codex 状态或原有设置', async t => {
  const f = await fixture({ codexEnabled: true }); t.after(() => f.app.emit('before-quit'));
  assert.equal(f.call('settings.workbuddyEnabled === true'), false);
  assert.equal(f.call('workbuddyQuota.getState().enabled'), false);
  assert.deepEqual(f.workbuddyCalls, []);
  const before = f.call('JSON.stringify(codexCompanion.getSnapshot())');
  const original = f.call('JSON.stringify({codexEnabled:settings.codexEnabled,chatModel:settings.chatModel,codexQuotaPeriod:settings.codexQuotaPeriod})');
  assert.equal(await f.call('setWorkBuddyEnabled(true)'), true); await flush();
  assert.deepEqual(f.workbuddyCalls.map(item => item.operation), ['quota','tasks','usage']);
  assert.equal(f.call('workbuddyQuota.getState().report.total'), 7400);
  assert.equal(f.call('JSON.stringify(codexCompanion.getSnapshot())'), before);
  assert.equal(f.call('JSON.stringify({codexEnabled:settings.codexEnabled,chatModel:settings.chatModel,codexQuotaPeriod:settings.codexQuotaPeriod})'), original);
});

test('WorkBuddy IPC 独立发送和保存历史，陌生窗口无法切来源或访问聊天', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  menuItem(f, 'chat-open').click();
  const sender = f.chatWindow.getWindow().webContents;
  for (const foreign of [f.pet.webContents, {}]) {
    assert.equal((await f.invoke('pet:chat-source', 'workbuddy', foreign)).accepted, false);
    assert.equal(await f.invoke('pet:chat-get', undefined, foreign), null);
    assert.equal((await f.invoke('pet:chat-send', '秘密', foreign)).accepted, false);
  }
  assert.equal((await f.invoke('pet:chat-source', 'workbuddy', sender)).accepted, true); await flush();
  assert.equal((await f.invoke('pet:chat-send', '只给 WorkBuddy 的文字', sender)).accepted, true); await flush();
  const state = await f.invoke('pet:chat-get', undefined, sender);
  assert.equal(state.source, 'workbuddy'); assert.equal(state.messages[0].text, '只给 WorkBuddy 的文字');
  assert.equal(state.messages[1].text, 'WorkBuddy 回复'); assert.equal(state.history.length, 1);
  assert.deepEqual(f.chat.sends, []);
  assert.equal(f.workbuddyRecords.get('/fixture/workbuddy-chat.json').messages[0].text, '只给 WorkBuddy 的文字');
  const wbId = state.activeChatId;
  assert.equal((await f.invoke('pet:chat-new', undefined, sender)).accepted, true);
  assert.equal((await f.invoke('pet:chat-select', wbId, sender)).accepted, true);
  assert.equal((await f.invoke('pet:chat-source', 'codex', sender)).accepted, true);
  assert.equal((await f.invoke('pet:chat-get', undefined, sender)).source, 'codex');
  assert.deepEqual((await f.invoke('pet:chat-get', undefined, sender)).messages, []);
  await f.invoke('pet:chat-send', '只给 Codex 的文字', sender);
  assert.deepEqual(f.chat.sends, ['只给 Codex 的文字']);
  assert.equal(f.workbuddyCalls.filter(item => item.operation === 'chat').length, 1);
});

test('WorkBuddy provider 忙碌锁拒绝切换，禁用会停止独立请求并保留 Codex 操作', async t => {
  let chatSignal;
  const f = await fixture({ workbuddyRun: async (operation, _payload, { signal }) => {
    if (operation === 'quota') return { accountKey: 'a'.repeat(64), report: { total: 7400 } };
    if (operation === 'models') return { accountKey: 'a'.repeat(64), models: [{ id: 'auto', displayName: '自动' }] };
    chatSignal = signal;
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(Error(), { code: 'CANCELLED' })), { once: true }));
  } }); t.after(() => f.app.emit('before-quit'));
  menuItem(f, 'chat-open').click(); const sender = f.chatWindow.getWindow().webContents;
  f.chat.state.busy = true;
  assert.equal((await f.invoke('pet:chat-source', 'workbuddy', sender)).accepted, false);
  f.chat.state.busy = false;
  assert.equal((await f.invoke('pet:chat-source', 'workbuddy', sender)).accepted, true); await flush();
  await f.invoke('pet:chat-send', '开始回复', sender); await flush();
  assert.equal((await f.invoke('pet:chat-source', 'codex', sender)).accepted, false);
  assert.equal(f.call('settings.chatSource'), 'workbuddy');
  await f.call('setWorkBuddyEnabled(false)'); await flush();
  assert.equal(chatSignal.aborted, true); assert.equal(f.call('workbuddyQuota.getState().enabled'), false);
  assert.equal(f.call('workbuddyChat.getState().busy'), false); assert.equal(f.call('settings.chatSource'), 'codex');
  assert.equal(f.chat.stops, 0);
  await f.invoke('pet:chat-send', '原有聊天继续', sender);
  assert.deepEqual(f.chat.sends, ['原有聊天继续']);
});

test('WorkBuddy取消授权不会保存开启或进行积分请求', async t => {
 const f=await fixture({workbuddyConsentAnswer:false});t.after(()=>f.app.emit('before-quit'));
 assert.equal(await f.call('setWorkBuddyEnabled(true)'),false);
 assert.notEqual(f.call('settings.workbuddyEnabled'),true);assert.equal(f.workbuddyCalls.length,0);
});


test('WorkBuddy source disables and reconnects with a new adapter while retaining independent history', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  menuItem(f, 'chat-open').click(); const sender = f.chatWindow.getWindow().webContents;
  assert.equal((await f.invoke('pet:chat-source', 'workbuddy', sender)).accepted, true);
  await flush();
  assert.equal((await f.invoke('pet:chat-send', '关闭前消息', sender)).accepted, true); await flush();
  const firstId = (await f.invoke('pet:chat-get', undefined, sender)).activeChatId;
  await f.call('setWorkBuddyEnabled(false)'); await flush();
  assert.equal((await f.invoke('pet:chat-get', undefined, sender)).source, 'codex');
  assert.equal((await f.invoke('pet:chat-source', 'workbuddy', sender)).accepted, true); await flush();
  const restored = await f.invoke('pet:chat-get', undefined, sender);
  assert.equal(restored.source, 'workbuddy'); assert.equal(restored.activeChatId, firstId);
  assert.equal(restored.messages[0].text, '关闭前消息');
  assert.equal((await f.invoke('pet:chat-send', '重启联动后消息', sender)).accepted, true); await flush();
  assert.equal(f.workbuddyCalls.filter(item => item.operation === 'chat').length, 2);
  assert.deepEqual(f.chat.sends, []);
});

test('左右贴边唤醒先取得快捷显示权，额度卡没有先闪出的中间帧', async t => {
  for (const side of ['left', 'right']) {
    const f = await fixture({ codexEnabled: true, codexQuotaAlwaysVisible: true });
    t.after(() => f.app.emit('before-quit'));
    const load = f.windowClass.prototype.loadFile;
    f.windowClass.prototype.loadFile = function(file) { return file.endsWith('/shortcuts.html') ? Promise.resolve() : load.call(this, file); };
    const controller = f.call('shortcutWindow');
    f.call(`edgeTuck.dock('${side}')`);
    const pet = f.pet.getBounds(), point = { x: pet.x + pet.width * (side === 'left' ? .25 : .75), y: pet.y + pet.height / 2 };
    f.screen.getCursorScreenPoint = () => point;
    const count = f.quotaLabel.shows.length;
    f.call(`edgeTuck.sampleCursor(${JSON.stringify(point)})`);
    assert.equal(edgeSnapshot(f).mode, 'peeked');
    assert.equal(controller.isPresenting(), true);
    assert.equal(f.quotaLabel.visible, false);
    assert.equal(f.quotaLabel.shows.length, count, '任何同步回调都不能抢先显示额度卡');
    const session = controller.getState().session;
    f.call('edgeTuck.publish()');
    assert.equal(controller.getState().session, session, '重复peeked状态不能重开快捷或重启2秒');
  }
});


test('设置中心Codex摘要只返回可展示状态且额度与任务入口可用', async t => {
  const f = await fixture({ codexEnabled: true }); t.after(() => f.app.emit('before-quit'));
  f.connections[0].callbacks.onStatus({ channel: 'tasks', state: 'disconnected' });
  let state = f.call('globalSettingsSnapshot().codexStatus');
  assert.equal(state.enabled, true);
  assert.equal(state.taskActionId, '/codex-menu/codex-tasks-open');
  assert.equal(state.tasks.active, null, '尚未接通时不能用0冒充任务数');
  assert.deepEqual(Array.from(state.quota), []);
  assert.equal(menuItem(f, 'codex-trend-open').label, '额度与趋势');
  menuItem(f, 'codex-trend-open').click(); assert.equal(f.call('codexDetails.getAction()'), 'trend');
  f.call('codexDetails.close()');
  menuItem(f, 'codex-tasks-open').click(); assert.equal(f.call('codexDetails.getAction()'), 'tasks');
  assert.doesNotMatch(JSON.stringify(state), /token|credential|sk-/i);
});

test('WorkBuddy 独立显示开关同步菜单和布局，隐藏不停止联动数据与任务', async t => {
  const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true});t.after(()=>f.app.emit('before-quit'));
  assert.equal(menuItem(f,'workbuddy-quota-visible').enabled,false);assert.equal(menuItem(f,'workbuddy-quota-fun').enabled,false);
  assert.equal(f.call("setWorkBuddyPreference('workbuddyQuotaAlwaysVisible',false)"),false);
  assert.equal(await f.call('setWorkBuddyEnabled(true)'),true);await flush();
  const before=f.call('JSON.stringify({codex:settings.codexEnabled,visible:settings.codexQuotaAlwaysVisible,fun:settings.codexQuotaFunEnabled})');
  const report=f.call('JSON.stringify(workbuddyQuota.getState().report)');
  assert.equal(f.call('workbuddyLabel.visible'),true);
  menuItem(f,'global-settings').click();const settingsWindow=f.call('globalSettingsWindow');settingsWindow.emit('ready-to-show');
  const changed=await f.invoke('pet:global-settings-action','/workbuddy-quota-visible',settingsWindow.webContents,false);
  assert.equal(changed.error,undefined);assert.equal(changed.snapshot.entries.find(item=>item.id==='/workbuddy-quota-visible').checked,false);
  assert.equal(f.call('workbuddyLabel.visible'),false);assert.equal(f.call('settings.workbuddyEnabled'),true);
  assert.equal(f.call('workbuddyQuota.getState().enabled'),true);assert.equal(f.call('JSON.stringify(workbuddyQuota.getState().report)'),report);
  assert.equal(menuItem(f,'workbuddy-quota-visible').checked,false);assert.equal(f.saved.at(-1).workbuddyQuotaAlwaysVisible,false);
  const queried=f.workbuddyCalls.length;await f.call('workbuddyQuota.refresh()');await f.call('workbuddyTasks.refresh(true)');await f.call('workbuddyUsage.refresh(true)');await flush();
  const operations=f.workbuddyCalls.slice(queried).map(item=>item.operation);for(const operation of ['quota','tasks','usage'])assert(operations.includes(operation));
  assert.equal(f.call('JSON.stringify({codex:settings.codexEnabled,visible:settings.codexQuotaAlwaysVisible,fun:settings.codexQuotaFunEnabled})'),before);
  menuItem(f,'workbuddy-quota-visible').click({checked:true});assert.equal(f.call('workbuddyLabel.visible'),true,'settings keeps the enabled card visible for preview');settingsWindow.hide();await flush();assert.equal(f.call('workbuddyLabel.visible'),true);
  assert.equal(menuItem(f,'workbuddy-quota-visible').checked,true);
  f.call('globalThis.noticeState=null;edgeNotice={...edgeNotice,tick(state){globalThis.noticeState=state;}};settings.workbuddyQuotaAlwaysVisible=false;tickEdgeNotice(true)');
  assert.equal(f.call('noticeState.workbuddyEnabled'),false);
  f.call('settings.workbuddyQuotaAlwaysVisible=true;tickEdgeNotice(true)');assert.equal(f.call('noticeState.workbuddyEnabled'),true);
});

test('WorkBuddy 趣味开关不依赖 Codex，独立入口与进行中的游戏即时更新', async t => {
  const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true});t.after(()=>f.app.emit('before-quit'));
  await f.call('setWorkBuddyEnabled(true)');await flush();
  f.call("settings.codexQuotaFunEnabled=false;settings.workbuddyQuotaFunEnabled=true;quotaLabel.isGuardEntryVisible=()=>false;zcodeLink={...zcodeLink,isCardAvailable:()=>true,isDetailsVisible:()=>false};settings.zcodeQuotaFunEnabled=false;quotaGuard={visible:false,closes:0,isVisible(){return this.visible;},close(){this.closes++;this.visible=false;},open(){this.visible=true;return true;}}");
  assert.equal(f.call('workbuddyLabel.options.getGuardEntry()'),true,'关闭其它来源趣味不应挡住 WorkBuddy 入口');
  f.call('quotaLabel.isGuardEntryVisible=()=>true');assert.equal(f.call('workbuddyLabel.options.getGuardEntry()'),false,'Codex 实际入口优先，避免重复');
  f.call('quotaLabel.isGuardEntryVisible=()=>false;settings.zcodeQuotaFunEnabled=true');assert.equal(f.call('workbuddyLabel.options.getGuardEntry()'),false,'ZCode 趣味入口有效时继续优先');
  f.call('settings.zcodeQuotaFunEnabled=false');
  assert.equal(f.call("openQuotaGuard('workbuddy')"),true);
  menuItem(f,'workbuddy-quota-fun').click({checked:false});assert.equal(f.call('quotaGuard.visible'),false);assert.equal(f.call('quotaGuard.closes'),1);
  assert.equal(f.call('settings.workbuddyEnabled'),true);assert.equal(f.call('workbuddyLabel.options.getGuardEntry()'),false);assert.equal(f.call("openQuotaGuard('workbuddy')"),false);
  assert.equal(f.call('settings.codexQuotaFunEnabled'),false);assert.equal(f.call('settings.zcodeQuotaFunEnabled'),false);
  menuItem(f,'workbuddy-quota-fun').click({checked:true});assert.equal(f.call('workbuddyLabel.options.getGuardEntry()'),true);
  f.call("quotaGuardSource='codex';quotaGuard.visible=true");const closes=f.call('quotaGuard.closes');
  menuItem(f,'workbuddy-quota-fun').click({checked:false});assert.equal(f.call('quotaGuard.closes'),closes,'不能关闭 Codex 的游戏');assert.equal(f.call('quotaGuard.visible'),true);
  f.call("quotaGuardSource='workbuddy';quotaGuard.visible=true");menuItem(f,'workbuddy-quota-visible').click({checked:false});assert.equal(f.call('quotaGuard.visible'),false);
  assert.equal(f.call("openQuotaGuard('workbuddy')"),false);
  f.call('zcodeLink=null');
});

test('WorkBuddy 偏好保存失败保留真实状态，设置中心不误报成功', async t => {
  const {normalizeSettings}=require('../lib/settings');
  const f=await fixture({loadedSettings:normalizeSettings({workbuddyEnabled:true}),saveError:new Error('settings blocked')});t.after(()=>f.app.emit('before-quit'));await flush();
  f.call('globalThis.closes=0;quotaGuard={close(){globalThis.closes++;},isVisible:()=>false,getWindow:()=>null};quotaGuardSource="workbuddy"');
  assert.equal(f.call("setWorkBuddyPreference('workbuddyQuotaFunEnabled',false)"),false);
  assert.equal(f.call('settings.workbuddyQuotaFunEnabled'),true);assert.equal(f.call('closes'),0);assert.equal(menuItem(f,'workbuddy-quota-fun').checked,true);
  menuItem(f,'global-settings').click();const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
  const result=await f.invoke('pet:global-settings-action','/workbuddy-quota-visible',win.webContents,false);
  assert.ok(result.error);assert.equal(f.call('settings.workbuddyQuotaAlwaysVisible'),true);assert.equal(f.call('workbuddyLabel.visible'),true,'failed save keeps the previous visible card available for preview');win.hide();await flush();assert.equal(f.call('workbuddyLabel.visible'),true);
  assert.equal(result.snapshot.entries.find(item=>item.id==='/workbuddy-quota-visible').checked,true);
  assert.equal(f.call("setWorkBuddyPreference('codexQuotaFunEnabled',false)"),false);assert.equal(f.call("setWorkBuddyPreference('workbuddyQuotaFunEnabled','false')"),false);
});


test('Codex icon preference updates card and settings together, follows integrated system colors and stops on lock/quit', async t => {
  const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true}); t.after(()=>f.app.emit('before-quit'));
  assert.deepEqual(f.iconPreference.calls,['start']);
  f.iconPreference.value='app-default'; f.iconPreference.options.onChange('app-default');
  assert.equal(f.quotaLabel.shows.at(-1).codexIconPreference,'app-default');
  assert.equal(f.call('globalSettingsSnapshot().codexIconPreference'),'app-default');
  const saved=f.saved.length;
  f.iconPreference.dark=true;
  f.nativeTheme.shouldUseDarkColors=false; f.iconPreference.options.onChange('app-default',true);
  assert.equal(f.quotaLabel.shows.at(-1).codexIconDark,true);
  assert.equal(f.call('globalSettingsSnapshot().codexIconDark'),true);
  f.iconPreference.dark=false; f.nativeTheme.shouldUseDarkColors=true; f.iconPreference.options.onChange('app-default',false);
  assert.equal(f.quotaLabel.shows.at(-1).codexIconDark,false,'Qiuqiu forced dark does not replace Codex system light');
  assert.equal(f.saved.length,saved,'external icon changes never write Qiuqiu or Codex settings');
  f.powerMonitor.emit('lock-screen'); assert.equal(f.iconPreference.calls.at(-1),'pause');
  f.powerMonitor.emit('unlock-screen'); assert.equal(f.iconPreference.calls.at(-1),'start');
  f.iconPreference.value='space-system'; f.iconPreference.options.onChange('space-system');
  assert.equal(f.quotaLabel.shows.at(-1).codexIconPreference,'space-system');
  f.app.emit('before-quit'); assert.equal(f.iconPreference.calls.at(-1),'close');
  assert.equal(f.nativeTheme.listeners('updated').includes(f.call('refreshCodexIcon')),false);
});

test('Codex icon preference remains available in settings while Codex integration is disabled', async t => {
  const f=await fixture();t.after(()=>f.app.emit('before-quit'));
  f.iconPreference.value='app-default';f.iconPreference.options.onChange('app-default');
  assert.equal(f.call('settings.codexEnabled'),false);
  assert.equal(f.call('globalSettingsSnapshot().codexIconPreference'),'app-default');
});

test('设置中心睡眠标签只使用当前球球主frame回报，不根据睡眠命令推断', async t => {
  const f=await fixture();t.after(()=>f.app.emit('before-quit'));
  menuItem(f,'global-settings').click();const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
  const state=()=>f.call('globalSettingsSnapshot().petSleepState');assert.equal(state(),'unknown');
  f.call("sendCommand('sleep')");assert.equal(state(),'unknown');
  f.send('pet:sleep-state','sleep',{});assert.equal(state(),'unknown');
  f.send('pet:sleep-state','bad');assert.equal(state(),'unknown');
  f.send('pet:sleep-state','awake');assert.equal(state(),'awake');
  const before=win.messages.filter(item=>item.channel==='pet:global-settings-sleep-state').length;
  f.send('pet:sleep-state','awake');assert.equal(win.messages.filter(item=>item.channel==='pet:global-settings-sleep-state').length,before);
  f.send('pet:sleep-state','sleep');assert.equal(state(),'sleep');assert.equal(win.messages.at(-1).packet,'sleep');
  f.call("sendCommand('wake')");assert.equal(state(),'sleep','先等renderer实际唤醒反馈');
  f.send('pet:sleep-state','awake');assert.equal(state(),'awake');
  f.pet.webContents.emit('did-start-loading');assert.equal(state(),'unknown','重载时旧状态作废');
});


test('quota card collection uses real enable flags, persists pin/order and rejects foreign settings senders',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));
 f.call('settings.openaiApiAlwaysVisible=true;syncQuotaLabel(codexCompanion.getSnapshot())');
 assert.equal(f.call('quotaCardGroup.getState().bar'),true);assert.equal(f.call("quotaCardCollected('codex')"),true);
 assert.equal(f.call("quotaCardGroupAnimate('codex')"),false,'single-card fades are replaced by one group overlay');
 f.call('screenLocked=true');assert.equal(f.call("quotaCardGroupAnimate('codex')"),false);f.call('screenLocked=false');
 f.call('dragState={moved:true}');assert.equal(f.call("quotaCardGroupAnimate('codex')"),false);f.call('dragState=null');
 f.call('quotaCardGroup.activate()');assert.equal(f.call("quotaCardCollected('codex')"),false);
 f.call('openGlobalSettings()');const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
 assert.equal((await f.invoke('pet:global-quota-cards-save',{order:['api','codex'],pinned:['api']})).ok,false);
 const result=await f.invoke('pet:global-quota-cards-save',{order:['api','codex'],pinned:['api']},win.webContents);
 assert.equal(result.ok,true);assert.deepEqual(Array.from(result.config.order),['api','codex','zcode','workbuddy','balance','weather']);
 win.hide();await flush();f.call('quotaCardGroup.dismiss()');assert.equal(f.call("quotaCardCollected('codex')"),true);assert.equal(f.call("quotaCardCollected('api')"),false);
 assert.deepEqual(Array.from(f.saved.at(-1).quotaCardPinned),['api']);
 assert.equal(f.call("quotaCardGroupAnimate('api')"),false);assert.equal(f.call("quotaCardGroupAnimate('codex')"),false,'single-card fades are replaced by one group overlay');
 f.call('settings.openaiApiAlwaysVisible=false;syncQuotaLabel(codexCompanion.getSnapshot())');assert.equal(f.call('quotaCardGroup.getState().bar'),false);assert.equal(f.call("quotaCardCollected('codex')"),false);
});

test('API余额默认关闭无配置或网络I/O，启用后真实服务与120px卡片联动且保留其他设置',async t=>{
 const first='a'.repeat(64),second='b'.repeat(64),accounts=[first,second].map((id,index)=>({id,name:index?'Kimi B':'Kimi A',provider:'moonshot',currency:'CNY',supported:true,status:'ready',errorCode:null}));
 const f=await fixture({apiBalanceAccounts:accounts});t.after(()=>f.app.emit('before-quit'));
 assert.equal(f.balanceReads,0);assert.deepEqual(f.balanceCalls,[]);assert.deepEqual(f.balanceWatches,[]);
 assert.equal(f.call('apiBalance.getState().enabled'),false);assert.equal(f.call('apiBalanceLabel.getWindow()'),null);
 assert.equal(f.call('settings.apiBalanceEnabled'),false);assert.equal(menuItem(f,'api-balance-visible').enabled,false);
 const before=JSON.parse(f.call('JSON.stringify(settings)'));
 assert.equal(f.call("setApiBalancePreference('apiBalanceEnabled',true)"),true);await flush();await flush();
 assert.equal(f.balanceCalls.length,1);assert.equal(f.balanceWatches.length,1);assert.equal(f.call('apiBalance.getState().report.available'),44.24);
 assert.equal(f.call('settings.apiBalanceSelectedAccountId'),first);assert.equal(f.call('apiBalanceLabel.getWindow().isVisible()'),true);
 assert.equal(f.call('apiBalanceLabel.getLayoutMetrics().height'),32);
 const win=f.call('apiBalanceLabel.getWindow()');win.webContents.mainFrame={};
 win.webContents.emit('ipc-message',{sender:win.webContents,senderFrame:win.webContents.mainFrame},'pet:api-balance-label-toggle');
 assert.equal(f.call('apiBalanceLabel.getLayoutMetrics().height'),120);
 assert.equal(f.call(`apiBalance.selectAccount('${second}')`),true);await flush();
 assert.equal(f.call('settings.apiBalanceSelectedAccountId'),second);assert.equal(f.saved.at(-1).apiBalanceSelectedAccountId,second);
 const after=JSON.parse(f.call('JSON.stringify(settings)'));
 for(const [key,value] of Object.entries(before))if(!key.startsWith('apiBalance'))assert.deepEqual(after[key],value,key);
 assert.equal(f.call("setApiBalancePreference('apiBalanceAlwaysVisible',false)"),true);assert.equal(win.isVisible(),false);
 assert.equal(f.call('apiBalance.getState().enabled'),true,'隐藏卡片不关闭监控');
 assert.equal(f.call("setApiBalancePreference('apiBalanceEnabled',false)"),true);assert.equal(f.call('apiBalance.getState().enabled'),false);
 assert.equal(f.balanceUnwatches,1);const count=f.balanceCalls.length;f.advanceTo(600000);await flush();assert.equal(f.balanceCalls.length,count);
});

test('网络恢复只接受主宠物可信事件，API余额与WorkBuddy合并重复online并在resume后刷新',async t=>{
 const account={id:'a'.repeat(64),name:'Kimi',provider:'moonshot',currency:'CNY',supported:true,status:'ready',errorCode:null};
 const f=await fixture({apiBalanceAccounts:[account]});t.after(()=>f.app.emit('before-quit'));
 f.call("setApiBalancePreference('apiBalanceEnabled',true)");await f.call('setWorkBuddyEnabled(true)');await flush();
 const quotaCount=()=>f.workbuddyCalls.filter(row=>row.operation==='quota').length;
 assert.equal(f.balanceCalls.length,1);assert.equal(quotaCount(),1);
 f.call("ipcMain.emit('pet:network-online',{sender:{},senderFrame:{}});ipcMain.emit('pet:network-online',{sender:petWindow.webContents,senderFrame:{}})");
 assert.deepEqual(f.balanceRecoveries,[]);assert.deepEqual(f.workbuddyRecoveries,[]);
 f.setOnline(false);f.send('pet:network-online');assert.deepEqual(f.balanceRecoveries,[]);
 f.setOnline(true);f.send('pet:network-online');f.send('pet:network-online');
 assert.deepEqual(f.balanceRecoveries,['online','online']);assert.deepEqual(f.workbuddyRecoveries,['online','online']);
 f.advanceTo(499);await flush();assert.equal(f.balanceCalls.length,1);assert.equal(quotaCount(),1);
 f.advanceTo(500);await flush();assert.equal(f.balanceCalls.length,2);assert.equal(quotaCount(),2);
 f.powerMonitor.emit('suspend');f.powerMonitor.emit('resume');assert.equal(f.balanceRecoveries.at(-1),'resume');assert.equal(f.workbuddyRecoveries.at(-1),'resume');
 f.advanceTo(2500);await flush();assert.equal(f.balanceCalls.length,3);assert.equal(quotaCount(),3);
 f.call("setApiBalancePreference('apiBalanceEnabled',false)");await f.call('setWorkBuddyEnabled(false)');
 const reads=f.balanceReads;f.send('pet:network-online');f.powerMonitor.emit('resume');f.advanceTo(10000);await flush();
 assert.equal(f.balanceReads,reads);assert.equal(f.balanceCalls.length,3);assert.equal(quotaCount(),3);
});


test('compact integration style management opens quota cards directly and navigates an existing settings window',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));const menu=f.call('compactMenuTemplate()');const item=findMenuItem(menu,'quota-cards-settings');
 assert.equal(item.label,'联动样式管理');assert(menu.indexOf(item)>menu.indexOf(findMenuItem(menu,'workbuddy-enabled')));assert(menu.indexOf(item)<menu.indexOf(findMenuItem(menu,'global-settings')));
 item.click();const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
 assert.equal((await f.invoke('pet:global-settings-get',undefined,win.webContents)).initialView,'quota-cards');
 item.click();assert.equal(f.call('globalSettingsWindow'),win);assert.deepEqual(win.messages.at(-1),{channel:'pet:global-settings-navigate',packet:'quota-cards'});
});
test('API余额设置入口保留独立初始页和复开导航，菜单设置走已有可信保存链路',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 f.call("openGlobalSettings('/api-balance-menu')");const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
 assert.equal((await f.invoke('pet:global-settings-get',undefined,win.webContents)).initialView,'/api-balance-menu');
 f.call("openGlobalSettings('quota-cards');openGlobalSettings('/api-balance-menu')");
 assert.deepEqual(win.messages.at(-1),{channel:'pet:global-settings-navigate',packet:'/api-balance-menu'});
 assert.equal(f.call('globalSettingsWindow'),win);assert.equal(f.balanceReads,0);
 const result=await f.invoke('pet:global-settings-action','/api-balance-menu/api-balance-enabled',win.webContents,true);await flush();
 assert.equal(result.error,undefined);assert.equal(f.call('settings.apiBalanceEnabled'),true);assert.equal(f.call('apiBalance.getState().enabled'),true);
 assert.equal(f.saved.at(-1).apiBalanceEnabled,true);
});

test('local partner import takes a native directory choice only, keeps current appearance and resolves the independent copy on save',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const editor=f.call('customizationWindow');editor.emit('ready-to-show');
 const id=`codex-${'e'.repeat(64)}`;f.call(`localPetStore={calls:[],getImported(id){if(id!==${JSON.stringify(id)})throw Error('missing');return {id,importedId:id,name:'本地伙伴',version:2,rows:11,spritesheetPath:'/fixture/local-pets/sprite.png'}},listImported(){return {pets:[this.getImported(${JSON.stringify(id)})],skipped:0}},importDirectory(folder){this.calls.push(folder);return this.getImported(${JSON.stringify(id)})}};dialog.showOpenDialog=async(owner,options)=>{if(owner!==customizationWindow||options.properties[0]!=='openDirectory')throw Error('bad picker');return {canceled:false,filePaths:['/native-selected-folder']}}`);
 const before=f.call('JSON.stringify(settings)'),saved=f.saved.length;
 assert.equal((await f.invoke('pet:local-pets-import',{folder:'/renderer-path'})).ok,false);
 const result=await f.invoke('pet:local-pets-import',{folder:'/renderer-path'},editor.webContents);assert.equal(result.ok,true);assert.equal(result.pet.origin,'local');assert.equal(f.call('localPetStore.calls[0]'),'/native-selected-folder');assert.equal(f.call('JSON.stringify(settings)'),before);assert.equal(f.saved.length,saved);
 const list=await f.invoke('pet:local-pets-list',undefined,editor.webContents);assert.equal(list.pets[0].origin,'local');assert.equal(list.pets[0].id,id);
 editor.webContents.executeJavaScriptInIsolatedWorld=async()=>({width:1536,height:2288});assert.equal(await f.invoke('pet:customization-save',{appearance:{shape:'codex-pet',codexPetId:id}},editor.webContents),true);assert.equal(f.call('settings.customization.appearance.codexPetId'),id);assert.equal(f.call('codexPetDescriptor(settings.customization.appearance).origin'),'local');
 f.call("dialog.showOpenDialog=async()=>({canceled:true,filePaths:[]})");const state=f.call('JSON.stringify(settings)');assert.equal((await f.invoke('pet:local-pets-import',undefined,editor.webContents)).canceled,true);assert.equal(f.call('JSON.stringify(settings)'),state);assert.equal(f.call('localPetStore.calls.length'),1);
 editor.hide();assert.equal((await f.invoke('pet:local-pets-list',undefined,editor.webContents)).ok,false);
});

test('local import picker is single flight and a lock or replaced customization window cannot publish after selection',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const editor=f.call('customizationWindow');editor.emit('ready-to-show');
 f.call("localPetStore={calls:0,importDirectory(){this.calls++;throw Error('must not run')}};dialog.showOpenDialog=()=>new Promise(resolve=>dialog.finishLocalPick=resolve)");
 const before=f.call('JSON.stringify(settings)'),pending=f.invoke('pet:local-pets-import',undefined,editor.webContents);
 assert.equal((await f.invoke('pet:local-pets-import',undefined,editor.webContents)).ok,false);
 f.call("screenLocked=true;dialog.finishLocalPick({canceled:false,filePaths:['/native-folder']})");assert.equal((await pending).ok,false);assert.equal(f.call('localPetStore.calls'),0);assert.equal(f.call('JSON.stringify(settings)'),before);
 f.call("screenLocked=false");editor.show();const crossed=f.invoke('pet:local-pets-import',undefined,editor.webContents);f.powerMonitor.emit('lock-screen');f.powerMonitor.emit('unlock-screen');editor.show();f.call("dialog.finishLocalPick({canceled:false,filePaths:['/native-folder']})");assert.equal((await crossed).ok,false,'picker opened before lock cannot resume after unlock');assert.equal(f.call('localPetStore.calls'),0);
 f.call('screenLocked=false');const pending2=f.invoke('pet:local-pets-import',undefined,editor.webContents);f.call("customizationWindow=null;dialog.finishLocalPick({canceled:false,filePaths:['/native-folder']})");assert.equal((await pending2).ok,false);assert.equal(f.call('localPetStore.calls'),0);
});

test('local import rejects a hidden or reloading customization session while image validation is pending',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const editor=f.call('customizationWindow');editor.emit('ready-to-show');
 f.call("dialog.showOpenDialog=async()=>({canceled:false,filePaths:['/native-folder']});localPetStore={importDirectory:()=>new Promise(resolve=>localPetStore.finish=resolve)}");
 const state=f.call('JSON.stringify(settings)');const first=f.invoke('pet:local-pets-import',undefined,editor.webContents);await flush();editor.hide();f.call("localPetStore.finish({id:'codex-'+ 'c'.repeat(64),name:'late',rows:9,version:1,spritesheetPath:'/fixture/sprite.png'})");assert.equal((await first).ok,false);assert.equal(f.call('JSON.stringify(settings)'),state);
 editor.show();const second=f.invoke('pet:local-pets-import',undefined,editor.webContents);await flush();editor.webContents.emit('did-start-loading');f.call("localPetStore.finish({id:'codex-'+ 'c'.repeat(64),name:'late',rows:9,version:1,spritesheetPath:'/fixture/sprite.png'})");assert.equal((await second).ok,false);assert.equal(f.call('JSON.stringify(settings)'),state);
 const third=f.invoke('pet:local-pets-import',undefined,editor.webContents);await flush();f.powerMonitor.emit('lock-screen');f.powerMonitor.emit('unlock-screen');editor.show();f.call("localPetStore.finish({id:'codex-'+ 'c'.repeat(64),name:'late',rows:9,version:1,spritesheetPath:'/fixture/sprite.png'})");assert.equal((await third).ok,false,'lock then unlock cannot revive an old import');assert.equal(f.call('JSON.stringify(settings)'),state);
});

test('pinned native cards detach from both dock edges during drag and reflow at release for blob and sheep',async t=>{
 for(const shape of ['blob','new-year-sheep'])for(const side of ['left','right']){
  const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,nativeQuotaLabel:true});t.after(()=>f.app.emit('before-quit'));
  f.call(`settings.customization.appearance.shape='${shape}';settings.quotaCardPinned=['codex'];settings.openaiApiAlwaysVisible=true;shortcutWindow.wakeFromEdge=()=>false;sheepBarInk={key:sheepCapsuleContext()?.key,ink:{x:.1,y:.2,width:.8,height:.6}}`);
  f.connections[0].callbacks.onQuota({updatedAt:1800000000000,windows:[{id:'codex:primary',label:'Codex',windowMinutes:300,remaining:74,resetsAt:1800018000000}]});
  const card=f.call('quotaLabel.getWindow()');card.webContents.emit('did-finish-load');
  f.call(`edgeTuck.dock('${side}');edgeTuck.sampleCursor({x:petWindow.getBounds().x+40,y:petWindow.getBounds().y+40})`);
  const initial=f.pet.getBounds();f.send('pet:drag-start',{x:initial.x+40,y:initial.y+40});f.send('pet:drag-move',{x:-380,y:240});
  const during=f.call('quotaFreeStackPlan()');assert.equal(f.call('quotaLayoutPresentation().mode'),'free');assert.deepEqual(f.call('quotaLabel.getVisibleBounds()'),during.cards.codex.face,'drag reflows the actual card face independently of its stable carrier');assert(during.cards.codex.face.x>-650&&during.cards.codex.face.x<-100,'card follows the moved pet instead of old screen edge');
  f.send('pet:drag-end');assert.equal(f.call('edgeTuck.getPresentation().mode'),'free');assert.deepEqual(f.call('quotaLabel.getVisibleBounds()'),f.call('quotaFreeStackPlan().cards.codex.face'),'release keeps the card face aligned to the shared stack');
  f.pet.setPosition(-440,520,false);const above=f.call('quotaFreeStackPlan()');assert.equal(above.placement,'above');const paintedTop=shape==='blob'?520:536;assert.equal(paintedTop-(above.cards.codex.face.y+above.cards.codex.face.height),8);
  const bar=f.call('quotaCardGroupWindow.getBounds()');assert(bar.y+13.5<=above.cards.codex.face.y-6,'bar stays above upper stack without touching blob');
 }
});
test('switching sheep to blob clears alpha caches and ignores late sheep packets',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call("settings.customization.appearance.shape='new-year-sheep';sheepBarInk={ink:{x:.2,y:.4,width:.5,height:.3}};sheepQuotaInk={ink:{x:.2,y:.4,width:.5,height:.3}};saveCustomization({appearance:{shape:'blob'}})");assert.equal(f.call('sheepBarInk'),null);assert.equal(f.call('sheepQuotaInk'),null);
 f.send('pet:offering-state',{settled:true,eligible:true,theme:'halloween',facing:'left',ink:{x:.2,y:.4,width:.5,height:.3}});assert.equal(f.call('sheepBarInk'),null);
});

test('group overlay owns unpinned cards, excludes pins and resets card details only after completed exit',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:['api']});t.after(()=>f.app.emit('before-quit'));let resets=0;f.quotaLabel.resetExpanded=()=>resets++;
 f.call("settings.openaiApiAlwaysVisible=true;syncQuotaLabel();quotaCardGroup.activate({keyboard:false})");
 assert.equal(f.groupTransition.requests.at(-1).expanded,true);assert.deepEqual(Array.from(f.groupTransition.requests.at(-1).cards,row=>row.id),['codex']);assert.equal(f.groupTransition.requests.at(-1).anchor.width,26);
 f.call('quotaCardGroupTransition.finish();quotaCardGroup.dismiss()');assert.equal(f.groupTransition.requests.at(-1).expanded,false);assert.equal(resets,0,'exit capture keeps original detail dimensions');f.call('quotaCardGroupTransition.finish()');assert.equal(resets,1);
 f.call('quotaCardGroup.activate({keyboard:false})');const cancels=f.groupTransition.cancels;f.powerMonitor.emit('lock-screen');assert(f.groupTransition.cancels>cancels);assert.equal(f.groupTransition.active,false);
});

async function realQuotaTransitionFixture(t) {
  const { normalizeSettings } = require('../lib/settings');
  const { createZcodeLink } = require('../lib/zcode-link');
  const loadedSettings = normalizeSettings({ size: 'tiny', x: -600, y: 100,
    codexEnabled: true, codexQuotaAlwaysVisible: true, codexQuotaLabelSize: 'compact',
    zcodeEnabled: true, zcodeQuotaAlwaysVisible: true, zcodeQuotaLabelSize: 'compact',
    workbuddyEnabled: true, workbuddyQuotaAlwaysVisible: true,
    apiBalanceEnabled: true, apiBalanceAlwaysVisible: true, openaiApiAlwaysVisible: false,
    quotaCardPinned: ['codex', 'balance'], quotaCardOrder: ['codex', 'workbuddy', 'zcode', 'api', 'balance'] });
  const f = await fixture({ loadedSettings, nativeQuotaLabel: true, nativeWorkBuddyLabel: true, realQuotaGroupTransition: true,
    apiBalanceAccounts: [{ id: 'a'.repeat(64), name: '余额验收账户', provider: 'moonshot', supported: true, status: 'ready', currency: 'CNY' }],
    zcodeLinkFactory: options => createZcodeLink({ ...options, createCompanion: () => ({
      getSnapshot: () => ({ enabled: true, quota: { state: 'connected', updatedAt: Date.now(), stale: false, windows: [] } }),
      async setEnabled() {}, async refresh() {}, close() {}
    }) }) });
  const pendingCaptures = [], modes = {}, modeProbe = { after: null };
  const completeCaptures = error => {
    const pending = pendingCaptures.splice(0);
    assert.ok(pending.length > 0, 'capture must still be pending');
    pending.forEach((capture, index) => error && index === 0 ? capture.reject(error) : capture.resolve([{
      bounds: capture.bounds, png: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1])
    }]));
  };
  t.after(() => {
    f.app.emit('before-quit');
    if (pendingCaptures.length) completeCaptures();
  });
  await flush();
  f.connections[0].callbacks.onQuota({ updatedAt: 1800000000000,
    windows: [{ id: 'codex:primary', label: 'Codex', windowMinutes: 300, remaining: 55, resetsAt: 1800018000000 }] });
  await flush();
  for (const [id, controller] of Object.entries(f.call('quotaCardControllers()'))) {
    if (!['codex', 'workbuddy', 'zcode', 'balance'].includes(id)) continue;
    modes[id] = [];
    const setMode = controller.setGroupTransitionMode.bind(controller);
    controller.setGroupTransitionMode = mode => { modes[id].push(mode); setMode(mode); modeProbe.after?.({ id, mode }); };
    if (['workbuddy', 'zcode'].includes(id)) controller.captureGroupTransitionFrames = () => new Promise((resolve, reject) => {
      pendingCaptures.push({ id, bounds: controller.getWindow().getBounds(), resolve, reject });
    });
  }
  const bar = f.windows.find(win => win.options.webPreferences?.preload?.endsWith('/quota-card-group-preload.js'));
  assert.ok(bar, 'real group capsule window exists');
  const barPackets = () => bar.messages.filter(message => message.channel === 'pet:quota-card-group-state').map(message => message.packet);
  const face = id => f.call(`quotaCardControllers().${id}.getVisibleBounds()`);
  const pinnedGap = () => { const first = face('codex'), last = face('balance'); return last.y - first.y - first.height; };
  const assertReleased = () => {
    for (const id of ['codex', 'workbuddy', 'zcode', 'balance']) assert.equal(modes[id].at(-1), null, `${id} released its transition hold/mask`);
    assert.equal(f.call('quotaCardGroupTransition.isActive()'), false);
    assert.equal(barPackets().at(-1).transitioning, false, 'capsule recovers after transition cleanup');
  };
  const openAndSettle = async () => {
    f.call('quotaCardGroup.activate({keyboard:false})'); completeCaptures(); await flush();
    f.groupTransition.finish(); await flush();
  };
  return { ...f, pendingCaptures, modes, modeProbe, completeCaptures, barPackets, face, pinnedGap, assertReleased, openAndSettle };
}

test('真实收纳过渡：展开截图等待时固定卡间距保持8，画面就绪后才让出中间两行', async t => {
  const f = await realQuotaTransitionFixture(t);
  assert.equal(f.pinnedGap(), 8);
  let gapAtOverlayShow = null;
  f.groupTransition.overlay.onShow = () => { gapAtOverlayShow = f.pinnedGap(); };
  f.call('quotaCardGroup.activate({keyboard:false})');
  assert.equal(f.pendingCaptures.length, 2);
  assert.equal(f.pinnedGap(), 8, 'unpainted WorkBuddy and empty ZCode rows must not create an 80px blank gap');
  assert.equal(f.modes.codex.at(-1), 'hold');
  assert.equal(f.modes.balance.at(-1), 'hold');
  assert.equal(f.call('zcodeLink.getWindow().isVisible()'), false, 'empty ZCode stays staged until entry snapshot is ready');
  f.completeCaptures(); await flush();
  assert.equal(gapAtOverlayShow, 8, 'fixed cards keep the old layout until overlay.show');
  assert.equal(f.groupTransition.overlay.visible, true);
  assert.equal(f.pinnedGap(), 80, 'once snapshots are visible both compact rows occupy the opened gap');
  assert.deepEqual(f.face('balance'), f.call('quotaFreeStackPlan().cards.balance.face'));
  assert.equal(f.modes.balance.at(-1), null, 'entry releases fixed cards after the overlay is shown');
  f.groupTransition.finish(); await flush();
  f.assertReleased();
  assert.equal(f.call('zcodeLink.getWindow().isVisible()'), true);
  assert.deepEqual(f.face('zcode'), f.call('quotaFreeStackPlan().cards.zcode.face'));
});

test('真实收纳过渡：收起截图与动画期间隐藏胶囊，结束后同时恢复固定卡布局', async t => {
  const f = await realQuotaTransitionFixture(t);
  await f.openAndSettle();
  const expandedBalance = f.face('balance'), messageStart = f.barPackets().length;
  f.call('quotaCardGroup.dismiss()');
  assert.equal(f.pendingCaptures.length, 2);
  assert.equal(f.pinnedGap(), 80, 'fixed Kimi remains in the expanded stack during exit capture');
  assert.deepEqual(f.face('balance'), expandedBalance);
  assert.equal(f.call('zcodeLink.getWindow().isVisible()'), true, 'capture still owns the original empty ZCode card');
  assert.equal(f.barPackets().at(-1).expanded, false);
  assert.ok(f.barPackets().slice(messageStart).every(packet => packet.transitioning === true), 'capsule is suppressed from the first collapsed packet');
  f.completeCaptures(); await flush();
  assert.equal(f.groupTransition.overlay.visible, true);
  assert.equal(f.pinnedGap(), 80, 'fixed Kimi stays held until exit animation settles');
  assert.equal(f.modes.balance.at(-1), 'hold');
  assert.ok(f.barPackets().slice(messageStart).every(packet => packet.transitioning === true), 'capsule remains suppressed throughout exit animation');
  const releasePackets = [];
  f.modeProbe.after = ({ id, mode }) => { if (mode === null) releasePackets.push({ id, transitioning: f.barPackets().at(-1).transitioning }); };
  f.groupTransition.finish(); await flush();
  assert.deepEqual(releasePackets.map(packet => packet.id).sort(), ['balance', 'codex', 'workbuddy', 'zcode']);
  assert.ok(releasePackets.every(packet => packet.transitioning === true), 'controller layout callbacks cannot reveal capsule before every hold and mask is released');
  f.assertReleased();
  assert.equal(f.pinnedGap(), 8);
  assert.equal(f.call('zcodeLink.getWindow().isVisible()'), false, 'unpinned empty state is collected after exit');
  assert.equal(f.face('zcode'), null);
  const bounds = f.call('quotaCardGroupWindow.getBounds()'), balance = f.face('balance');
  assert.ok(bounds.y + 6.5 - (balance.y + balance.height) >= 6, 'recovered capsule sits outside the fixed stack');
});

test('真实收纳过渡：展开和收起截图失败都释放固定卡并恢复胶囊', async t => {
  for (const expanded of [true, false]) await t.test(expanded ? '展开失败' : '收起失败', async t => {
    const f = await realQuotaTransitionFixture(t);
    if (!expanded) await f.openAndSettle();
    f.call(expanded ? 'quotaCardGroup.activate({keyboard:false})' : 'quotaCardGroup.dismiss()');
    f.completeCaptures(new Error('fixture capture failed')); await flush();
    assert.ok(f.groupTransition.errors.some(error => error.message === 'fixture capture failed'));
    f.assertReleased();
    assert.equal(f.groupTransition.overlay.visible, false);
    assert.equal(f.pinnedGap(), expanded ? 80 : 8);
    assert.equal(f.call('zcodeLink.getWindow().isVisible()'), expanded);
  });
});

test('真实收纳过渡：取消截图或动画释放固定卡，迟到结果不再显示旧画面', async t => {
  for (const phase of ['capturing', 'animating']) for (const expanded of [true, false]) await t.test(`${expanded ? '展开' : '收起'} ${phase}`, async t => {
    const f = await realQuotaTransitionFixture(t);
    if (!expanded) await f.openAndSettle();
    f.call(expanded ? 'quotaCardGroup.activate({keyboard:false})' : 'quotaCardGroup.dismiss()');
    if (phase === 'animating') { f.completeCaptures(); await flush(); }
    f.call('quotaCardGroupTransition.cancel()'); await flush();
    f.assertReleased();
    assert.equal(f.pinnedGap(), expanded ? 80 : 8);
    assert.equal(f.call('zcodeLink.getWindow().isVisible()'), expanded);
    assert.equal(f.groupTransition.overlay.visible, false);
    if (phase === 'capturing') { f.completeCaptures(); await flush(); }
    assert.equal(f.groupTransition.overlay.visible, false, 'late captures cannot show an obsolete overlay');
    assert.equal(f.call('quotaCardGroupTransition.isActive()'), false);
  });
});

test('real menu preferences map through the settings snapshot to five checked management DOM controls',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true});t.after(()=>f.app.emit('before-quit'));
 f.call('settings.zcodeEnabled=true;settings.zcodeQuotaAlwaysVisible=true;settings.openaiApiAlwaysVisible=true;settings.workbuddyEnabled=true;settings.workbuddyQuotaAlwaysVisible=true;settings.apiBalanceEnabled=true;settings.apiBalanceAlwaysVisible=true;openGlobalSettings("quota-cards")');
 const win=f.call('globalSettingsWindow');win.emit('ready-to-show');const snapshot=await f.invoke('pet:global-settings-get',undefined,win.webContents);
 const leaves=entries=>entries.flatMap(entry=>[entry,...(entry.children?leaves(entry.children):[])]);
 for(const id of ['/codex-menu/codex-quota-visible','/zcode-menu/zcode-quota-visible','/codex-menu/openai-api-menu/openai-api-visible','/workbuddy-quota-visible','/api-balance-menu/api-balance-visible'])assert.equal(leaves(snapshot.entries).find(e=>e.id===id).checked,true,id);
 await require('./helpers/verify-quota-card-snapshot-dom')(snapshot);
});

test('drag cancellation of an already-closing overlay still resets details while a newly reopened group is protected',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));let resets=0;f.quotaLabel.resetExpanded=()=>resets++;
 f.call('settings.openaiApiAlwaysVisible=true;syncQuotaLabel();quotaCardGroup.activate({keyboard:false});quotaCardGroupTransition.finish();quotaCardGroup.dismiss()');assert.equal(resets,0);assert.equal(f.groupTransition.current.expanded,false);
 const pet=f.pet.getBounds();f.send('pet:drag-start',{x:pet.x+40,y:pet.y+40});assert.equal(f.groupTransition.active,false);assert.equal(resets,1,'closing context invalidation must leave a pending compact reset');
 f.send('pet:drag-end');f.call('quotaCardGroup.activate({keyboard:false})');const before=resets;f.groupTransition.options.onSettled({expanded:false,canceled:true,contextKey:'old-closing-context'});assert.equal(resets,before,'late closing cancellation cannot reset a reopened group');
});

test('capsule accepts current sleep ink and rejects old theme caches through Christmas/daily and Halloween/spring round trips',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));f.call("settings.openaiApiAlwaysVisible=true;settings.customization.appearance.shape='new-year-sheep'");
 for(const theme of ['christmas','none','halloween','spring-festival','christmas','none']){
  f.call(`saveCustomization({...settings.customization,appearance:{...settings.customization.appearance,sheepTheme:'${theme}'}})`);assert.equal(f.call('currentSheepCapsuleInk()'),null);
  const facing=f.call('sheepCapsuleContext().facing'),ink={x:.2,y:.38,width:.6,height:.52};f.send('pet:offering-state',{theme,facing,settled:false,eligible:false,ink});assert.equal(f.call('currentSheepCapsuleInk().ink.y'),.38,'sleep pose is not discarded for being non-idle');
  const oldTheme=theme==='christmas'?'none':'christmas';f.send('pet:offering-state',{theme:oldTheme,facing,settled:true,eligible:false,ink:{x:.01,y:.01,width:.9,height:.9}});assert.equal(f.call('currentSheepCapsuleInk().ink.x'),.2);assert.equal(f.call('sheepBarInk'),null,'old settled packet cannot repopulate fallback');
 }
 f.call('quotaCardGroup.activate({keyboard:false})');const original=f.call('JSON.stringify(currentSheepCapsuleInk())'),cancels=f.groupTransition.cancels;const facing=f.call('sheepCapsuleContext().facing');f.send('pet:offering-state',{theme:'none',facing,settled:true,ink:{x:.4,y:.5,width:.4,height:.4}});assert.equal(f.call('JSON.stringify(currentSheepCapsuleInk())'),original);assert.equal(f.groupTransition.cancels,cancels,'ink updates do not cancel active overlay');assert.equal(f.call('sheepBarInk'),null);
});
test('late canvas ink is rejected after a theme returns to the same name',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));let complete;f.pet.webContents.executeJavaScriptInIsolatedWorld=()=>new Promise(resolve=>complete=resolve);
 f.call("settings.openaiApiAlwaysVisible=true;settings.customization.appearance.shape='new-year-sheep';settings.customization.appearance.sheepTheme='none';sheepCapsuleReadAt=0;refreshSheepCapsuleInk()");const facing=f.call('sheepCapsuleContext().facing');
 f.call("saveCustomization({...settings.customization,appearance:{...settings.customization.appearance,sheepTheme:'christmas'}});saveCustomization({...settings.customization,appearance:{...settings.customization.appearance,sheepTheme:'none'}})");complete({theme:'none',facing,ink:{x:.1,y:.1,width:.8,height:.8}});await flush();assert.equal(f.call('currentSheepCapsuleInk()'),null,'same name is insufficient across a theme epoch');
});
test('collapsed bar and pinned subset predict the full eligible stack direction rather than the tiny capsule height',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:['codex']});t.after(()=>f.app.emit('before-quit'));
 f.call("settings.openaiApiAlwaysVisible=true;settings.zcodeEnabled=true;settings.zcodeQuotaAlwaysVisible=true;settings.workbuddyEnabled=true;settings.workbuddyQuotaAlwaysVisible=true;quotaLabel.getLayoutMetrics=()=>({width:128,height:32,inset:2})");
 f.pet.setPosition(-440,430,false);f.call('syncQuotaLabel()');assert.equal(f.call('quotaExpandedStackPlan().placement'),'above');assert.equal(f.call('quotaFreeStackPlan().placement'),'above');const b=f.call('quotaCardGroupWindow.getBounds()');assert(Math.abs(f.pet.getBounds().y-(b.y+13.5)-7)<=.51,'capsule paint follows the full group above although its own 20px would fit below');
});


test('real sleep IPC invalidates standing capsule and late offering ink cannot restore it; wake permits fresh upright ink',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));
 f.call("settings.openaiApiAlwaysVisible=true;settings.customization.appearance.shape='new-year-sheep';settings.customization.appearance.sheepTheme='none';petWindow.webContents.executeJavaScriptInIsolatedWorld=async()=>null;setPetSleepState('awake')");
 const facing=f.call('sheepCapsuleContext().facing');f.send('pet:offering-state',{theme:'none',facing,settled:true,ink:{x:.1,y:.15,width:.8,height:.8}});const old=f.call('sheepCapsuleContext().key');assert(f.call('currentSheepCapsuleInk()'));
 f.send('pet:sleep-state','sleep');assert.notEqual(f.call('sheepCapsuleContext().key'),old);assert.equal(f.call('currentSheepCapsuleInk()'),null);assert.equal(f.call('currentSheepSettledInk()'),null);
 f.send('pet:offering-state',{theme:'none',facing,settled:true,ink:{x:.1,y:.15,width:.8,height:.8}});assert.equal(f.call('currentSheepCapsuleInk()'),null,'offering lacks sleep action identity and cannot republish standing ink');assert.equal(f.call('currentSheepSettledInk()'),null,'legacy fallback cannot restore standing ink during sleep');
 f.call(`acceptSheepCapsuleInk({theme:'none',facing:${JSON.stringify(facing)},action:'sleep',ink:{x:.12,y:.38,width:.76,height:.55}})`);assert.equal(f.call('currentSheepCapsuleInk().ink.y'),.38);
 f.send('pet:sleep-state','awake');assert.equal(f.call('currentSheepCapsuleInk()'),null);f.send('pet:offering-state',{theme:'none',facing,settled:true,ink:{x:.1,y:.15,width:.8,height:.8}});assert.equal(f.call('currentSheepCapsuleInk().ink.y'),.15);
});

test('an awake canvas read finishing after trusted sleep IPC cannot restore standing capsule',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));let finish;f.pet.webContents.executeJavaScriptInIsolatedWorld=()=>new Promise(resolve=>finish=resolve);
 f.call("settings.openaiApiAlwaysVisible=true;settings.customization.appearance.shape='new-year-sheep';settings.customization.appearance.sheepTheme='none';petSleepState='awake';sheepCapsuleReadAt=0;refreshSheepCapsuleInk()");const facing=f.call('sheepCapsuleContext().facing');f.send('pet:sleep-state','sleep');finish({theme:'none',facing,action:'idle',ink:{x:.1,y:.1,width:.8,height:.8}});await flush();assert.equal(f.call('currentSheepCapsuleInk()'),null);assert.equal(f.call('currentSheepSettledInk()'),null);
});

test('real group hover timer retries a not-yet-painted sleep canvas without another offering IPC',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));let reads=0;
 f.call("settings.openaiApiAlwaysVisible=true;settings.customization.appearance.shape='new-year-sheep';settings.customization.appearance.sheepTheme='none';petSleepState='awake'");const facing=f.call('sheepCapsuleContext().facing');
 f.pet.webContents.executeJavaScriptInIsolatedWorld=async()=>++reads===1?null:{theme:'none',facing,action:'sleep',ink:{x:.12,y:.38,width:.76,height:.55}};
 f.send('pet:sleep-state','sleep');await flush();assert.equal(reads,1);assert.equal(f.call('currentSheepCapsuleInk()'),null);
 f.advanceTo(599);await flush();assert.equal(reads,1,'600ms minimum protects frame reads');f.advanceTo(720);await flush();assert.equal(reads,2);assert.equal(f.call('currentSheepCapsuleInk().ink.y'),.38,'actual scheduled group tick recovers when sleep paint is ready');
});

test('main shared layout keeps an inline-expanded source alive after the whole stack flips above the original click',async t=>{
 for(const id of ['codex','api','zcode','workbuddy','balance']){
  const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:[]});t.after(()=>f.app.emit('before-quit'));
  f.call("settings.openaiApiAlwaysVisible=true;settings.zcodeEnabled=true;settings.zcodeQuotaAlwaysVisible=true;settings.workbuddyEnabled=true;settings.workbuddyQuotaAlwaysVisible=true;settings.apiBalanceEnabled=true;apiBalance.setEnabled(true);screen.getPrimaryDisplay().bounds.height=700;screen.getPrimaryDisplay().workArea.height=700;globalThis.inlineExpandedId=null;for(const [id,c] of Object.entries(quotaCardControllers())){c.getLayoutMetrics=()=>id===inlineExpandedId?{width:id==='balance'?196:220,height:id==='balance'?194:180,inset:0}:{width:128,height:32,inset:2};c.getVisibleBounds=()=>quotaFreeStackPlan()?.cards[id]?.face||null;c.reposition=()=>{};}petWindow.setBounds({x:-440,y:380,width:80,height:80});quotaCardGroup.activate({keyboard:false});quotaCardGroupTransition.finish();syncQuotaFreeStack()");
  assert.equal(f.call('quotaFreeStackPlan().placement'),'below');const old=f.call(`quotaFreeStackPlan().cards.${id}.face`);let cursor={x:old.x+10,y:old.y+10};f.screen.getCursorScreenPoint=()=>cursor;
  f.call(`inlineExpandedId='${id}';syncQuotaFreeStack()`);assert.equal(f.call('quotaFreeStackPlan().placement'),'above');f.advanceTo(720);assert.equal(f.call('quotaCardGroup.getState().expanded'),true,'old click survives more than 220ms');
  const next=f.call(`quotaFreeStackPlan().cards.${id}.face`);cursor={x:next.x+10,y:next.y+10};f.advanceTo(1040);assert.equal(f.call('quotaCardGroup.getState().expanded'),true,'user reaches resized card');cursor={x:-799,y:699};f.advanceTo(1440);assert.equal(f.call('quotaCardGroup.getState().expanded'),false,'leaving bridge and real cards retains ordinary auto collection');
 }
});


test('启用API余额后销毁主窗口不读取已销毁对象，并拒绝打开趋势', async t => {
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 f.call("setApiBalancePreference('apiBalanceEnabled',true)");
 const isVisible=f.pet.isVisible.bind(f.pet);
 f.pet.isVisible=()=>{if(f.pet.isDestroyed())throw Error('Object has been destroyed');return isVisible();};
 f.pet.prependListener('closed',()=>assert.equal(f.call('openApiBalanceDetails()'),false));
 assert.doesNotThrow(()=>f.pet.destroy());
 assert.equal(f.call('petWindow'),null);
 assert.equal(f.call('apiBalanceDetails.isVisible()'),false);
});

test('API余额趋势通过主卡打开，切账户同步，关闭恢复卡组且锁屏和禁用取消未完成打开', async t => {
 const ids=['a'.repeat(64),'b'.repeat(64)];
 const accounts=ids.map((id,index)=>({id,name:index?'工作账户':'个人账户',provider:'moonshot',currency:'CNY',supported:true,status:'ready'}));
 const f=await fixture({apiBalanceAccounts:accounts,apiBalanceFetch:async entry=>({available:entry.id===ids[0]?44.24:8.42,cash:8,voucher:0.42,currency:'CNY'})});
 t.after(()=>f.app.emit('before-quit'));
 assert.equal(f.call('apiBalanceDetails.getWindow()'),null);
 f.call("setApiBalancePreference('apiBalanceEnabled',true)");await flush();await flush();
 const label=f.call('apiBalanceLabel.getWindow()');label.webContents.mainFrame={};
 const labelEvent={sender:label.webContents,senderFrame:label.webContents.mainFrame};
 label.webContents.emit('ipc-message',labelEvent,'pet:api-balance-label-trend');
 const details=f.call('apiBalanceDetails.getWindow()');assert(details);
 details.webContents.mainFrame={};
 details.webContents.getURL=()=>require('node:url').pathToFileURL(path.resolve(__dirname,'../api-balance-details.html')).href;
 details.webContents.emit('did-finish-load');
 assert.equal(f.call('apiBalanceDetails.isVisible()'),true);
 assert.equal(f.call('quotaCardGroupInput().suppressed'),true);assert.equal(label.isVisible(),false);
 assert.equal(f.balanceCalls.length,1,'opening history must not request balance or consume a model');
 assert(f.call('edgeRetentionBounds()').some(bounds=>JSON.stringify(bounds)===JSON.stringify(details.getBounds())),'trend pointer region keeps an edge pet revealed');
 assert(f.call('functionWindowObstacles()').some(bounds=>JSON.stringify(bounds)===JSON.stringify(details.getBounds())),'function windows avoid the open trend');
 assert.equal(details.messages.at(-1).packet.report.available,44.24);
 f.call(`apiBalance.selectAccount('${ids[1]}')`);await flush();
 assert.equal(details.messages.at(-1).packet.selectedAccountId,ids[1]);
 assert.equal(details.messages.at(-1).packet.report.available,8.42);
 assert.equal(details.messages.at(-1).packet.history.length,1,'account history is isolated');
 const close=()=>details.webContents.emit('ipc-message',{sender:details.webContents,senderFrame:details.webContents.mainFrame},'pet:api-balance-details-close');
 close();await flush();assert.equal(f.call('apiBalanceDetails.isVisible()'),false);assert.equal(label.isVisible(),true);
 f.call('openApiBalanceDetails()');assert.equal(f.call('apiBalanceDetails.isVisible()'),true);
 f.powerMonitor.emit('lock-screen');assert.equal(f.call('apiBalanceDetails.isVisible()'),false);
 assert.equal(f.call('openApiBalanceDetails()'),false);
 f.powerMonitor.emit('unlock-screen');f.call('openApiBalanceDetails()');
 f.call("setApiBalancePreference('apiBalanceAlwaysVisible',false)");assert.equal(f.call('apiBalanceDetails.isVisible()'),false);
 f.call("setApiBalancePreference('apiBalanceAlwaysVisible',true);openApiBalanceDetails();hidePet()");assert.equal(f.call('apiBalanceDetails.isVisible()'),false);
 f.call('restorePet();apiBalanceDetails.destroy();openApiBalanceDetails()');
 const pending=f.call('apiBalanceDetails.getWindow()');
 f.call("setApiBalancePreference('apiBalanceEnabled',false)");pending.webContents.emit('did-finish-load');
 assert.equal(pending.isVisible(),false,'late renderer readiness cannot reopen after disable');
});

test('weather settings are settings-only commands and never appear in either right-click menu', async t => {
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 for(const menu of [f.call('menuTemplate()'),f.call('compactMenuTemplate()')]) for(const id of ['weather','weather-enabled','weather-visible','weather-open']) assert.equal(findMenuItem(menu,id),null);
 f.call("openGlobalSettings('quota-cards')");const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
 const snapshot=await f.invoke('pet:global-settings-get',undefined,win.webContents);
 assert(snapshot.entries.some(item=>item.id==='/weather-enabled'));assert(snapshot.entries.some(item=>item.id==='/weather-visible'));assert(snapshot.entries.some(item=>item.id==='/weather-open'));
 assert.equal((await f.invoke('pet:global-settings-action','/weather-enabled',win.webContents,true)).error,undefined);
 assert.equal(f.weather.enabled,true);assert(f.call('quotaCardGroupInput().eligible').includes('weather'));
 assert.equal((await f.invoke('pet:global-settings-action','/weather-visible',win.webContents,false)).error,undefined);
 assert.equal(f.weather.cardVisible,false);assert(!f.call('quotaCardGroupInput().eligible').includes('weather'));
 await f.invoke('pet:global-settings-action','/weather-open',win.webContents);assert.equal(f.weather.cityOpens,1);assert.equal(f.weather.opens,0,'settings opens the explicit city picker, not only a folded card');
});
test('weather participates in shared order, pins, collected state, presentation and shortcut routing',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:['codex']});t.after(()=>f.app.emit('before-quit'));
 const before=Array.from(f.call('quotaCardGroupInput().eligible'));f.weather.setEnabled(true);
 assert.deepEqual(Array.from(f.call('quotaCardGroupInput().eligible')),before.concat('weather'));
 assert.equal(f.call('quotaCardControllers().weather'),f.weather);
 f.call("settings.quotaCardOrder=['weather','codex','api','zcode','workbuddy','balance'];settings.quotaCardPinned=['weather'];syncQuotaCardGroup();syncQuotaFreeStack()");
 assert.deepEqual(Array.from(f.call('quotaCardGroup.getState().visible')),['weather']);
 assert.equal(f.weather.options.getPresentation().quotaGroupHidden,false);
 assert(f.call('quotaFreeStackPlan().cards.weather'));
 f.call("settings.quotaCardPinned=['codex'];syncQuotaCardGroup();syncQuotaFreeStack()");
 assert.equal(f.weather.options.getPresentation().quotaGroupHidden,true);
 f.call("openShortcutAction('weather')");assert.equal(f.weather.opens,1);
 f.weather.setEnabled(false);assert.deepEqual(Array.from(f.call('quotaCardGroupInput().eligible')),before);
});

test('expanded weather exclusively owns the card area, hides collection bar and closes Codex guard until collapse',async t=>{
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:['codex','weather']});t.after(()=>f.app.emit('before-quit'));
 f.call("settings.openaiApiAlwaysVisible=true;syncApiUsageLabel()");f.weather.setEnabled(true);f.call('quotaCardGroup.activate({keyboard:false});quotaCardGroupTransition.finish()');
 f.connections[0].callbacks.onQuota({updatedAt:1800000000000,windows:[{id:'codex:primary',label:'Codex',windowMinutes:300,remaining:42,resetsAt:1800003600000}]});
 f.call("globalThis.guardClosed=0;quotaGuardSource='codex';quotaGuard={close(){guardClosed++},update(){},reposition(){},isVisible:()=>false,getWindow:()=>null};syncQuotaLabel()");
 const bar=f.windows.find(win=>win.options.webPreferences?.preload?.endsWith('quota-card-group-preload.js'));assert(bar);
 assert.equal(f.quotaLabel.visible,true);f.weather.expanded=true;f.weather.options.onLayout();
 for(const id of ['codex','api','zcode','workbuddy','balance'])assert.equal(f.call(`quotaCardCollected('${id}')`),true,id);
 assert.equal(f.quotaLabel.visible,false);assert.equal(f.call('guardClosed')>0,true);
 assert.equal(bar.isVisible(),false);
 assert.equal(f.apiLabel.options.getPresentation().quotaGroupHidden,true);
 assert.equal(f.weather.options.getPresentation().quotaGroupHidden,false,'weather does not suppress itself');
 f.weather.expanded=false;f.weather.options.onLayout();
 assert.equal(f.quotaLabel.visible,true);assert.equal(bar.isVisible(),true);
 assert.equal(f.call("quotaCardCollected('api')"),false);assert.equal(Boolean(f.apiLabel.options.getPresentation().quotaGroupHidden),false);
});


test('weather expansion survives a click and real drag preserves the compact card; expanded weather rejects bubbles', async t => {
 const f=await fixture({quotaCardPinned:['weather']});t.after(()=>f.app.emit('before-quit'));
 f.weather.setEnabled(true);f.weather.expanded=true;
 let resets=0;const reset=f.weather.resetExpanded.bind(f.weather);f.weather.resetExpanded=()=>{resets++;reset();};
 const shows=f.bubble.shows.length;
 assert.equal(f.call("showBubble({id:'weather-covered',text:'普通互动'})"),false);
 assert.equal(f.bubble.shows.length,shows,'expanded weather does not create a covering bubble');
 f.send('pet:drag-start',{x:20,y:20});f.send('pet:drag-move',{x:23,y:24});f.send('pet:drag-end');
 assert.equal(resets,0,'movement within 6px remains a click');assert.equal(f.weather.expanded,true);
 assert.equal(Boolean(f.weather.options.getSuppressed()),false);
 f.send('pet:drag-start',{x:20,y:20});const hides=f.bubble.hides,repositions=f.weather.repositions;
 f.send('pet:drag-move',{x:40,y:40});
 assert.equal(resets,1);assert.equal(f.weather.expanded,false);assert.equal(Boolean(f.weather.options.getSuppressed()),false,'compact weather follows during dragging');
 assert.equal(f.bubble.hides,hides+1,'real drag hides any previous bubble');assert(f.weather.repositions>repositions);
 f.send('pet:drag-move',{x:45,y:45});assert.equal(resets,1,'continuing the same drag does not reset repeatedly');
 f.send('pet:drag-end');assert.equal(Boolean(f.weather.options.getSuppressed()),false);assert.equal(f.weather.expanded,false,'drop restores compact state');
});

test('shortcut settings tile opens global settings while explicit shortcut settings keeps keyboard editor',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 const load=f.windowClass.prototype.loadFile;f.windowClass.prototype.loadFile=function(file){const result=load.call(this,file);return file.endsWith('/shortcuts.html')?Promise.resolve():result;};
 f.call('openShortcuts()');await flush();const win=f.call('shortcutWindow.getWindow()');win.webContents.getURL=()=>require('node:url').pathToFileURL(path.resolve(__dirname,'../shortcuts.html')).href;
 f.send('shortcut:action','settings',win.webContents);await flush();
 assert.equal(f.call('shortcutWindow.isOpen()'),false);
 assert.ok(f.call('globalSettingsWindow'));assert.equal(f.call('globalSettingsInitialView'),'common');
 f.call('openShortcuts()');await flush();f.send('shortcut:settings',undefined,win.webContents);await flush();
 assert.equal(f.call('shortcutWindow.getState().view'),'settings');assert.equal(f.call('shortcutWindow.isOpen()'),true);
});

test('destroyed API usage references cannot crash weather placement or repeated native close events',async t=>{
 const f=await fixture({quotaCardPinned:['weather']});t.after(()=>f.app.emit('before-quit'));
 f.weather.setEnabled(true);f.call('openApiUsage()');const win=f.call('apiUsageWindow');
 const originalReposition=f.weather.reposition.bind(f.weather);let checked=0;
 f.weather.reposition=()=>{originalReposition();f.weather.options.getPresentation();f.weather.options.getSuppressed();f.weather.options.getStackAnchor();f.weather.options.getObstacles();checked++;};
 win.destroyed=true;win.isVisible=()=>{throw Error('Object has been destroyed');};
 assert.doesNotThrow(()=>f.call("quotaCardCollected('weather')"));
 assert.doesNotThrow(()=>f.weather.reposition());const dialogs=f.dialogs.length;
 for(const event of ['hide','closed','resize','move','closed'])assert.doesNotThrow(()=>win.emit(event),event);
 assert.equal(f.call('apiUsageWindow'),null,'closed clears the owner before layout callbacks');
 await flush();assert(checked>=1,'the real weather placement getters remain safe after the owner is destroyed');
 assert.equal(f.dialogs.length,dialogs,'repeated close events do not create error dialogs');
});

for(const [open,variable] of [['openGlobalSettings','globalSettingsWindow'],['openAbout','aboutWindow']])test(`${variable} replaces destroyed owners and ignores late close from the previous window`,async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call(`${open}()`);const old=f.call(variable);
 old.destroyed=true;old.isVisible=()=>{throw Error('Object has been destroyed');};
 assert.doesNotThrow(()=>f.call(`${open}()`));const fresh=f.call(variable);assert.notEqual(fresh,old);
 assert.doesNotThrow(()=>old.emit('closed'));assert.doesNotThrow(()=>old.emit('closed'));assert.equal(f.call(variable),fresh);
 fresh.emit('ready-to-show');assert.equal(fresh.isVisible(),true);
});

test('帮助反馈仅接受当前设置主框架，开关保存失败保留原同意状态', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  menuItem(f, 'feedback-open').click();
  const win = f.call('globalSettingsWindow'); win.emit('ready-to-show');
  assert.equal(f.call('globalSettingsInitialView'), 'feedback');
  if (process.env.PET_SMOKE_ARTIFACT_DIR) {
    fs.mkdirSync(process.env.PET_SMOKE_ARTIFACT_DIR, {recursive:true});
    fs.writeFileSync(path.join(process.env.PET_SMOKE_ARTIFACT_DIR,'settings-snapshot.json'),f.call('JSON.stringify(globalSettingsSnapshot())'));
  }
  f.call(`feedbackReporting.submissions=[];feedbackReporting.submit=async value=>{feedbackReporting.submissions.push(value);return {id:value.submissionId}};
    feedbackReporting.enabled=false;feedbackReporting.setEnabled=value=>{feedbackReporting.enabled=value};
    feedbackReporting.getState=()=>({enabled:feedbackReporting.enabled,pending:0});`);
  assert.equal((await f.invoke('pet:feedback-auto-report', true)).ok, false);
  assert.equal((await f.invoke('pet:feedback-auto-report', 'true', win.webContents)).ok, false);
  const enabled = await f.invoke('pet:feedback-auto-report', true, win.webContents);
  assert.equal(enabled.ok, true); assert.equal(enabled.state.enabled, true);
  assert.equal(f.saved.at(-1).autoReportErrors, true);
  assert.equal((await f.invoke('pet:feedback-auto-report', false, win.webContents)).state.enabled, false);
  const value = { submissionId:TASK_ID };
  assert.equal((await f.invoke('pet:feedback-submit', value, win.webContents)).id, TASK_ID);
  assert.match((await f.invoke('pet:feedback-submit', value)).error, /重新打开/);
  win.hide(); assert.match((await f.invoke('pet:feedback-submit', value, win.webContents)).error, /重新打开/);
  win.show(); f.powerMonitor.emit('lock-screen');
  assert.equal((await f.invoke('pet:feedback-auto-report', true, win.webContents)).ok, false);
  const failure = await fixture({saveError:Error('disk unavailable')}); t.after(() => failure.app.emit('before-quit'));
  failure.call("openGlobalSettings('feedback')"); const failedWin=failure.call('globalSettingsWindow');failedWin.emit('ready-to-show');
  assert.equal((await failure.invoke('pet:feedback-auto-report',true,failedWin.webContents)).ok,false);
  assert.notEqual(failure.call('settings.autoReportErrors'),true);
});

test('所有窗口只上报固定故障类别，正常销毁和被取消加载不计异常', async t => {
  const f=await fixture(); t.after(()=>f.app.emit('before-quit'));
  f.call('feedbackReporting.captured=[];feedbackReporting.capture=(scope,error)=>feedbackReporting.captured.push({scope,code:error?.code})');
  f.call("openGlobalSettings('feedback')");const win=f.call('globalSettingsWindow');
  win.emit('unresponsive');
  win.webContents.emit('render-process-gone',{}, {reason:'crashed',secret:'PRIVATE'});
  win.webContents.emit('did-fail-load',{}, -105,'sk-secret','https://private',true);
  win.webContents.emit('console-message',{level:'error',message:'PRIVATE_CHAT sk-secret',sourceId:'/Users/private'});
  const captured=JSON.parse(f.call('JSON.stringify(feedbackReporting.captured)'));
  assert.deepEqual(captured.map(item=>item.scope),['窗口无响应','窗口崩溃','页面加载失败','页面控制台错误']);
  assert.doesNotMatch(JSON.stringify(captured),/PRIVATE|secret|private/);
  win.webContents.emit('render-process-gone',{}, {reason:'clean-exit'});
  win.webContents.emit('render-process-gone',{}, {reason:'killed'});
  win.webContents.emit('did-fail-load',{}, -3,'cancelled','',true);
  win.webContents.emit('console-message',{level:'warning'});
  assert.equal(f.call('feedbackReporting.captured.length'),4);
  f.call('isQuitting=true');win.emit('unresponsive');assert.equal(f.call('feedbackReporting.captured.length'),4);
});

test('uploaded pets retain original generic settings without a partner action menu or dedicated commands',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 f.call("codexPetDescriptor=()=>({version:3,frameMap:{wave:{},tail:{},groom:{}}})");
 assert.equal(findMenuItem(f.call('compactMenuTemplate()'),'imported-pet-actions'),null);
 const entries=f.call('settingsEntries(settingsCommandTemplate())');
 const interactions=entries.find(item=>item.label==='球球与互动');
 assert(interactions.children.some(item=>item.label==='随机表情'));assert(interactions.children.some(item=>item.label==='立即睡眠'));assert(interactions.children.some(item=>item.label==='立即唤醒'));
 assert(!interactions.children.some(item=>item.id.includes('pet-action-')));
 const before=f.pet.messages.length;f.call("sendCommand({command:'pet-action',action:'tail'})");assert.equal(f.pet.messages.length,before);
});

test('the original settings wake action recalls a tucked pet before dispatching wake',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));menuItem(f,'global-settings').click();const win=f.call('globalSettingsWindow');win.emit('ready-to-show');
 const entries=f.call('settingsEntries(settingsCommandTemplate())'),wake=entries.find(item=>item.label==='球球与互动').children.find(item=>item.label==='立即唤醒');
 f.call("dockPet('left')");assert.equal(f.call('edgeTuck.getPresentation().mode'),'tucked');
 const result=await f.invoke('pet:global-settings-action',wake.id,win.webContents);assert.equal(result.error,undefined);assert.equal(f.call('edgeTuck.getPresentation().mode'),'free');assert.equal(f.pet.messages.filter(item=>item.channel==='pet:command').at(-1).packet,'wake');
 f.call('hidePet()');assert.equal(f.pet.isVisible(),false);await f.invoke('pet:global-settings-action',wake.id,win.webContents);assert.equal(f.pet.isVisible(),true);assert.equal(f.call('edgeTuck.getPresentation().mode'),'free');
});

test('local skin deletion requires trusted owner, confirmation and no current/default/favorite references',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const editor=f.call('customizationWindow');editor.emit('ready-to-show');
 const id='codex-'+ 'e'.repeat(64);f.call(`globalThis.deleteId=${JSON.stringify(id)};localPetStore={calls:[],getImported(id){if(id!==deleteId)throw Error('missing');return {id,name:'待删除皮肤'}},async trashImported(id,trash){await trash('/fixture/local-pets/'+id);this.calls.push(id)}};shell.trashItem=async target=>{shell.trashed=target};dialog.showMessageBox=async(owner,options)=>{if(owner!==customizationWindow||options.cancelId!==0||options.buttons[1]!=='删除皮肤')throw Error('bad confirm');return {response:0}}`);
 assert.equal((await f.invoke('pet:local-pets-delete',id)).ok,false);assert.equal((await f.invoke('pet:local-pets-delete','../outside',editor.webContents)).ok,false);
 assert.equal((await f.invoke('pet:local-pets-delete',id,editor.webContents)).canceled,true);assert.equal(f.call('localPetStore.calls.length'),0);
 for(const [field,error] of [['settings.customization.appearance','桌面使用'],['settings.startupAppearance','启动默认']]){
  const original=f.call(`JSON.stringify(${field})`);f.call(`${field}={shape:'codex-pet',codexPetId:deleteId}`);
  assert.match((await f.invoke('pet:local-pets-delete',id,editor.webContents)).error,new RegExp(error));f.call(`${field}=${original}`);
 }
 f.call("settings.appearancePresets=[{appearance:{shape:'codex-pet',codexPetId:deleteId}}]");assert.match((await f.invoke('pet:local-pets-delete',id,editor.webContents)).error,/收藏/);f.call('settings.appearancePresets=[]');
 const before=f.call('JSON.stringify(settings)');f.call('dialog.showMessageBox=async()=>({response:1})');const result=await f.invoke('pet:local-pets-delete',id,editor.webContents);assert.equal(result.ok,true);assert.equal(result.id,id);assert.equal(f.call('shell.trashed'),'/fixture/local-pets/'+id);assert.equal(f.call('JSON.stringify(settings)'),before);
});

test('local deletion rechecks confirmation session and references, and blocks saving while trash is pending',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));f.call('openCustomization()');const editor=f.call('customizationWindow');editor.emit('ready-to-show');const id='codex-'+ 'e'.repeat(64);
 f.call(`globalThis.deleteId=${JSON.stringify(id)};localPetStore={calls:0,getImported(id){return {id,name:'待删除'}},trashImported(){this.calls++;return new Promise(resolve=>this.finish=resolve)}};dialog.showMessageBox=()=>new Promise(resolve=>dialog.finishDelete=resolve)`);
 let pending=f.invoke('pet:local-pets-delete',id,editor.webContents);assert.equal((await f.invoke('pet:local-pets-import',undefined,editor.webContents)).ok,false);editor.hide();editor.show();f.call('dialog.finishDelete({response:1})');assert.equal((await pending).ok,false);assert.equal(f.call('localPetStore.calls'),0);
 pending=f.invoke('pet:local-pets-delete',id,editor.webContents);f.call("settings.startupAppearance={shape:'codex-pet',codexPetId:deleteId};dialog.finishDelete({response:1})");assert.match((await pending).error,/启动默认/);assert.equal(f.call('localPetStore.calls'),0);f.call("settings.startupAppearance={shape:'blob'}");
 pending=f.invoke('pet:local-pets-delete',id,editor.webContents);f.call('dialog.finishDelete({response:1})');await flush();assert.equal(f.call('localPetStore.calls'),1);assert.equal(f.call("saveCustomization({appearance:{shape:'codex-pet',codexPetId:deleteId}})"),false);assert.equal(f.call("changeAppearancePreset('add',{name:'Race',appearance:{shape:'codex-pet',codexPetId:deleteId}}).ok"),false);f.call('localPetStore.finish()');assert.equal((await pending).ok,true);assert.equal(f.call('localPetImportBusy'),false);assert.equal(f.call('localPetDeletingId'),null);
});

test('weather click expansion is not canceled when the old quota collection hover times out', async t => {
 const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,quotaCardPinned:['codex'],nativeWorkBuddyLabel:true});t.after(()=>f.app.emit('before-quit'));
 f.call('settings.workbuddyEnabled=true;settings.workbuddyQuotaAlwaysVisible=true');f.weather.setEnabled(true);
 f.call('quotaCardGroup.activate({keyboard:false});quotaCardGroupTransition.finish()');
 assert.equal(f.call('quotaCardGroup.getState().expanded'),true);
 f.weather.expanded=true;f.weather.options.onLayout();
 // Expanding weather hides the old cards/bar, so their hover region is gone.
 // The group may legitimately finish collecting them; it must not undo weather.
 f.advanceTo(600);await flush();
 if(f.groupTransition.active)f.call('quotaCardGroupTransition.finish()');
 assert.equal(f.call('quotaCardGroup.getState().expanded'),false);
 assert.equal(f.weather.expanded,true,'a stale quota-group collapse cannot reset the separately clicked weather panel');
 const load=f.windowClass.prototype.loadFile;f.windowClass.prototype.loadFile=function(file){const result=load.call(this,file);return file.endsWith('/shortcuts.html')?Promise.resolve():result;};
 f.call('openShortcuts()');await flush();assert.equal(f.weather.expanded,false,'explicitly opening shortcuts still dismisses weather');
});


test('weather continuous collapse keeps ownership through group reset but explicit shortcuts can cancel', async t => {
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));
 let resets=0;f.weather.isClosing=()=>true;f.weather.resetExpanded=()=>{resets++;};
 f.call('resetQuotaCardDetails()');assert.equal(resets,0);
 const load=f.windowClass.prototype.loadFile;f.windowClass.prototype.loadFile=function(file){const result=load.call(this,file);return file.endsWith('/shortcuts.html')?Promise.resolve():result;};
 f.call('openShortcuts()');await flush();assert.equal(resets,1);
});

test('shortcut close refreshes collection cards once, preserving single/all-fixed and failed-probe fallbacks', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  for(const mode of ['collection','single','all-fixed','probe-failure']) {
    const f=await fixture({codexEnabled:true,codexQuotaAlwaysVisible:true,bubblesEnabled:false,quotaCardPinned:mode==='all-fixed'?['codex','api']:['codex']});
    const load=f.windowClass.prototype.loadFile;
    f.windowClass.prototype.loadFile=function(file){return file.endsWith('/shortcuts.html')?Promise.resolve():load.call(this,file)};
    if(mode!=='single')f.call('settings.openaiApiAlwaysVisible=true;syncApiUsageLabel()');
    f.call('openShortcuts()');await flush();
    f.call('globalThis.shortcutRestoreSyncs=0;globalThis.originalRestoreSync=syncQuotaLabel;syncQuotaLabel=(...args)=>{shortcutRestoreSyncs++;return originalRestoreSync(...args)}');
    if(mode==='probe-failure')f.call('globalThis.originalGroupProbe=syncQuotaCardGroup;globalThis.failGroupProbe=true;syncQuotaCardGroup=()=>{if(failGroupProbe){failGroupProbe=false;throw Error("synthetic group probe failure")}return originalGroupProbe()}');
    f.call('shortcutWindow.close()');t.mock.timers.tick(180);await flush();
    assert.equal(f.call('shortcutRestoreSyncs'),mode==='probe-failure'?2:1,mode+' refresh count');
    assert.equal(f.quotaLabel.visible,true,mode+' restores Codex');
    if(mode!=='single')assert.equal(f.call("quotaCardGroup.getState().visible.includes('api')"),mode==='all-fixed',mode+' preserves collection rules');
    f.app.emit('before-quit');
  }
});


test('可信小白用户jump/wave素材决定完整宿主时长，renderer伪造时长与其他形态均不生效', async()=>{
 for(const [action,id,duration]of [['hop','jump',3000],['spin','wave',1750]]){
  const f=await fixture();
  const petId=require('../lib/builtin-pets').XIAOBAI_ID;
  f.call(`dogDreamSkinEnabled=true;dogSpriteDescriptor={id:${JSON.stringify(petId)},origin:'builtin',sheets:{${id}:{frameWidth:192}},frameMap:{${id}:{sheet:'${id}',count:3,durations:[${duration-200},100,100]}}};settings.customization.appearance={shape:'codex-pet',codexPetId:${JSON.stringify(petId)}}`);
  f.send('pet:motion-start',{token:1,action,durationMs:10});
  f.advanceTo(duration-1);
  assert.equal(f.call('hostMotion?.token'),1,'完整可信素材时长前保持宿主所有权');
  assert(!f.pet.messages.some(m=>m.channel==='pet:motion-frame'&&m.packet.token===1&&m.packet.frame.done));
  f.advanceTo(duration+32);
  assert.equal(f.call('hostMotion'),null);
  assert(f.pet.messages.some(m=>m.channel==='pet:motion-frame'&&m.packet.token===1&&m.packet.frame.done));
  f.app.emit('before-quit');
 }
 const f=await fixture();f.send('pet:motion-start',{token:9,action:'hop',durationMs:60000});f.advanceTo(1900);assert.equal(f.call('hostMotion'),null,'普通球仍使用原1800ms，不信renderer时长');f.app.emit('before-quit');
 const imported=await fixture();imported.call("dogDreamSkinEnabled=false;settings.customization.appearance={shape:'codex-pet',codexPetId:'codex-'+ 'b'.repeat(64)}");imported.send('pet:motion-start',{token:10,action:'hop',durationMs:60000});imported.advanceTo(1900);assert.equal(imported.call('hostMotion'),null,'普通导入保持原通用时长');imported.app.emit('before-quit');
});

test('第三方伪造characterId或builtin origin不能借用官方用户动作时长',async()=>{
 for(const [id,origin]of [[`codex-${'a'.repeat(64)}`,'codex'],[`codex-${'b'.repeat(64)}`,'builtin'],[require('../lib/builtin-pets').XIAOBAI_ID,'codex']]){
 const f=await fixture();f.call(`dogDreamSkinEnabled=true;dogSpriteDescriptor={id:${JSON.stringify(id)},origin:${JSON.stringify(origin)},characterId:'xiaobai',sheets:{jump:{frameWidth:192}},frameMap:{jump:{sheet:'jump',count:3,durations:[2800,100,100]}}};settings.customization.appearance={shape:'codex-pet',codexPetId:${JSON.stringify(id)}}`);
 f.send('pet:motion-start',{token:1,action:'hop'});f.advanceTo(1900);assert.equal(f.call('hostMotion'),null,'身份或origin不匹配不能用3000ms官方时长');f.app.emit('before-quit');
 }
});

test('bootstrap天气窗口回调只服务当前存活pet和原controller，退出或迟到load不抛错不投递新窗口',async()=>{
 for(const stale of ['none','null','destroyed','contents-destroyed','replacement-pet','replacement-weather','quitting']){
  const f=await fixture(),old=f.pet,load=old.webContents.listeners('did-finish-load').at(-1);
  const initialMessages=old.messages.filter(m=>m.channel==='pet:weather').length;
  if(stale==='null')f.call('petWindow=null');
  if(stale==='destroyed')old.destroyed=true;
  if(stale==='contents-destroyed')old.webContents.isDestroyed=()=>true;
  if(stale==='replacement-pet'){old.destroyed=true;f.call('createPetWindow()');}
  if(stale==='replacement-weather')f.call('weatherWindow={...weatherWindow,repositions:0}');
  if(stale==='quitting')f.call('isQuitting=true');
  const current=f.call('petWindow'),newMessages=current?.messages.length||0,repositions=f.call('weatherWindow?.repositions');
  assert.doesNotThrow(()=>load(),stale+' late did-finish-load');
  if(stale==='none'){assert.equal(old.messages.filter(m=>m.channel==='pet:weather').length,initialMessages+1,'正常首次加载仍同步weather');for(const event of ['move','show','hide'])old.emit(event);assert(f.call('weatherWindow.repositions')>repositions,'当前存活pet的事件仍重排天气');}
  else{
   assert.equal(old.messages.filter(m=>m.channel==='pet:weather').length,initialMessages,'过期owner不发送天气');
   if(current&&current!==old)assert.equal(current.messages.length,newMessages,'旧load不得给新pet发送');
   for(const event of ['move','show','hide']){
    if(stale==='null'||stale==='replacement-pet')assert.doesNotThrow(()=>old.emit(event),stale+' '+event);
    else{
     // Other current-pet layout listeners have separate ownership; exercise
     // the actual bootstrap weather registrations in isolation here.
     const callbacks=old.listeners(event).filter(fn=>fn.toString().includes('isCurrentWeatherOwner'));
     assert(callbacks.length>0,'bootstrap weather callback is registered');
     for(const callback of callbacks)assert.doesNotThrow(()=>callback(),stale+' '+event);
    }
   }
   assert.equal(f.call('weatherWindow?.repositions'),repositions,stale+'旧pet事件不得重排新或退出中的controller');
  }
  f.app.emit('before-quit');
 }
});


test('关于页隐私入口固定URL；非可信sender、子frame、隐藏、锁屏、外来导航均拒绝',async t=>{
 const f=await fixture();t.after(()=>f.app.emit('before-quit'));menuItem(f,'about-open').click();
 const win=f.windows.at(-1);win.emit('ready-to-show');const sender=win.webContents;
 sender.mainFrame={};let url=require('node:url').pathToFileURL(path.resolve(__dirname,'../about.html')).href;sender.getURL=()=>url;
 assert.equal(await f.invoke('pet:about-privacy','https://untrusted.invalid/',sender),true);
 assert.deepEqual(f.external,['https://qiuqiu.pet/privacy/']);
 assert.equal(await f.invoke('pet:about-privacy'),false);
 assert.equal(await f.invokeWithFrame('pet:about-privacy',null,sender,{}),false);
 assert.equal(await f.invokeWithFrame('pet:about-privacy',null,sender,undefined),false);
 win.hide();assert.equal(await f.invoke('pet:about-privacy',null,sender),false);win.show();
 url='https://untrusted.invalid/';assert.equal(await f.invoke('pet:about-privacy',null,sender),false);
 url=require('node:url').pathToFileURL(path.resolve(__dirname,'../about.html')).href;
 f.powerMonitor.emit('lock-screen');assert.equal(await f.invoke('pet:about-privacy',null,sender),false);
 f.powerMonitor.emit('unlock-screen');
 assert.deepEqual(f.external,['https://qiuqiu.pet/privacy/']);
});


test('喝水精简菜单、可信设置IPC和状态推送共用真实账本，重置偏好不清记录', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  assert.equal(await f.invoke('hydration:get-state'), null);
  assert.equal((await f.invoke('hydration:action', 'add')).ok, false);
  f.call('openGlobalSettings("/hydration")');
  const window = f.call('globalSettingsWindow');
  window.webContents.mainFrame = {};
  window.emit('ready-to-show');
  const get = () => f.invoke('hydration:get-state', undefined, window.webContents);
  const act = (action, patch) => f.invoke('hydration:action', action, window.webContents, patch);
  assert.equal((await get()).total, 0);
  assert.equal((await act('configure', { cup: 330 })).ok, true);
  assert.equal((await act('add')).state.total, 330);
  const today = (await get()).days.at(-1);
  assert.equal(today.entries.length, 1);
  assert.match(today.entries[0].time, /^\d{2}:\d{2}$/);
  assert.ok(window.messages.some(message => message.channel === 'hydration:state' && message.packet.total === 330));
  const menu = f.call('hydrationMenu()');
  assert.deepEqual(Array.from(menu.submenu, item => item.id || item.type), [
    'hydration-total', 'hydration-add', 'hydration-undo', 'hydration-snooze', 'separator', 'hydration-settings'
  ], '原生菜单只保留今日水量、三项记录操作和设置入口');
  assert.equal(menu.submenu[0].label, '今日 330 / 2,000 mL');
  assert.equal(menu.submenu[0].enabled, false, '今日水量保持只读');
  menu.submenu.find(item => item.id === 'hydration-snooze').click();
  assert.equal((await get()).total, 330, '稍后提醒不增加喝水量');
  menu.submenu.find(item => item.id === 'hydration-settings').click();
  assert.ok(window.messages.some(message => message.channel === 'pet:global-settings-navigate' && message.packet === '/hydration'), '更多配置通过同一设置页进入');
  menu.submenu.find(item => item.id === 'hydration-add').click();
  assert.equal((await get()).total, 660);
  assert.equal((await act('reset-preferences')).state.total, 660);
  assert.equal((await get()).cup, 250);
  assert.equal((await act('undo')).state.total, 330);
  assert.equal((await act('configure', { entries: [] })).ok, false);
  assert.equal((await get()).total, 330);
  const wrongFrame = await f.invokeWithFrame('hydration:action', 'add', window.webContents, {});
  assert.equal(wrongFrame.ok, false);
  window.hide();
  assert.equal((await act('add')).ok, false);
  assert.equal((await get()).total, 330, '隐藏设置可初读，但不能修改账本');
  f.powerMonitor.emit('lock-screen');
  assert.equal(await get(), null);
});

test('喝水气泡使用显示时杯量，重复记录或撤销不再生效，稍后不增加总量', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.call('dialogue.dismiss(); hideBubble(); remindHydration()');
  const offered = f.bubble.shows.at(-1);
  assert.equal(offered.actions[0].id, 'hydration-add');
  assert.equal(offered.actions[0].label, '记一杯 250 mL');
  f.call('configureHydration({cup:330})');
  const payload = { id: offered.id, action: 'hydration-add' };
  f.send('pet:bubble-reply', payload, f.bubble);
  assert.equal(f.call('hydration.view().total'), 250);
  f.send('pet:bubble-reply', payload, f.bubble);
  assert.equal(f.call('hydration.view().total'), 250);
  const receipt = f.bubble.shows.at(-1);
  f.send('pet:bubble-reply', { id: receipt.id, action: 'hydration-undo' }, f.bubble);
  assert.equal(f.call('hydration.view().total'), 0);
  f.send('pet:bubble-reply', { id: receipt.id, action: 'hydration-undo' }, f.bubble);
  assert.equal(f.call('hydration.view().total'), 0);
  f.call('dialogue.dismiss(); hideBubble(); remindHydration()');
  f.send('pet:bubble-reply', { id: f.bubble.shows.at(-1).id, action: 'hydration-snooze' }, f.bubble);
  assert.equal(f.call('hydration.view().total'), 0);
});

test('大杯量仅换显示单位，提醒中的原始毫升精度、记杯快照和撤销保持', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  for (const [cup, label] of [[999, '999 mL'], [1000, '1 L'], [1001, '1.001 L'], [1250, '1.25 L'], [5000, '5 L']]) {
    f.call(`configureHydration({cup:${cup}}); dialogue.dismiss(); hideBubble(); remindHydration()`);
    const offered = f.bubble.shows.at(-1);
    assert.equal(offered.actions[0].label, `记一杯 ${label}`);
    assert.equal(f.call('hydrationMenu().submenu.find(item=>item.id==="hydration-add").label'), `记一杯 ${label}`);
    f.call('configureHydration({cup:330})');
    f.send('pet:bubble-reply', { id: offered.id, action: 'hydration-add' }, f.bubble);
    assert.equal(f.call('hydration.view().total'), cup, '显示单位不能改变提醒中已确认的真实毫升量');
    assert.equal(JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8')).entries.at(-1).ml, cup);
    const receipt = f.bubble.shows.at(-1);
    assert.equal(receipt.text, `记下啦！＋${label}`);
    f.send('pet:bubble-reply', { id: receipt.id, action: 'hydration-undo' }, f.bubble);
    assert.equal(f.call('hydration.view().total'), 0);
    assert.equal(f.call('hydration.view().cup'), 330, '记录与撤销不覆盖后来修改的杯量');
  }
});

function startHydrationConfirmation(f, owner, action) {
  const pending = f.invoke('hydration:action', action, owner.webContents);
  const packet = owner.messages.filter(message => message.channel === 'hydration:confirmation' && message.packet.type === 'open').at(-1)?.packet;
  assert(packet, '主进程向设置中心发送结构化确认信息');
  return { pending, packet, reply: confirmed => f.sendWithFrame('hydration:confirmation-reply', { id: packet.id, confirmed }, owner.webContents) };
}

test('设置页撤销与清空发送独立标题和结构化数据，收到当前确认才执行', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.call('openGlobalSettings("/hydration"); hydration.add(250); hydration.add(1001)');
  const owner = f.call('globalSettingsWindow'); owner.webContents.mainFrame = {}; owner.emit('ready-to-show');
  const undo = startHydrationConfirmation(f, owner, 'undo-confirm');
  assert.equal(undo.packet.title, '撤销上一杯');
  assert.equal(undo.packet.kind, 'undo');
  assert.equal(undo.packet.details[1].value, '1.001 L');
  assert.equal(undo.packet.change.before, '1,251 mL');
  assert.equal(undo.packet.change.after, '250 mL');
  assert.equal(f.call('hydration.view().total'), 1251);
  assert.equal(f.call('quotaPopups.isBlocked()'), true);
  undo.reply(true);
  assert.equal((await undo.pending).ok, true);
  assert.equal(f.call('hydration.view().total'), 250);
  await flush();
  assert.equal(f.call('quotaPopups.isBlocked()'), false);
  const clear = startHydrationConfirmation(f, owner, 'clear-today');
  assert.equal(clear.packet.title, '清空今日记录');
  assert.equal(clear.packet.details[1].value, '1 条');
  assert.equal(clear.packet.change.before, '250 mL');
  assert.equal(clear.packet.change.after, '0 mL');
  assert.match(clear.packet.note, /历史饮水记录和喝水设置将保留/);
  clear.reply(true);
  assert.equal((await clear.pending).ok, true);
  assert.equal(f.call('hydration.view().total'), 0);
  assert.equal(f.call('hydration.view().goal'), 2000);
  assert.equal(JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8')).entries.length, 0);
  assert.equal(f.dialogs.length, 0, '使用设置中心玻璃确认，不再调用系统警告框');
});

test('取消确认不修改账本，伪造token/子frame/类型不能绕过当前确认', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.call('openGlobalSettings("/hydration"); hydration.add(375)');
  const owner = f.call('globalSettingsWindow'); owner.webContents.mainFrame = {}; owner.emit('ready-to-show');
  const before = fs.readFileSync(f.hydrationFile, 'utf8');
  for (const action of ['undo-confirm', 'clear-today']) {
    const request = startHydrationConfirmation(f, owner, action);
    f.sendWithFrame('hydration:confirmation-reply', { id: 'wrong', confirmed: true }, owner.webContents);
    f.sendWithFrame('hydration:confirmation-reply', { id: request.packet.id, confirmed: true }, owner.webContents, {});
    f.sendWithFrame('hydration:confirmation-reply', { id: request.packet.id, confirmed: true }, f.pet.webContents);
    f.sendWithFrame('hydration:confirmation-reply', { id: request.packet.id, confirmed: 'true' }, owner.webContents);
    assert.equal(f.call('hydrationRecordPrompt.id'), request.packet.id);
    assert.equal(fs.readFileSync(f.hydrationFile, 'utf8'), before);
    request.reply(false);
    assert.equal((await request.pending).cancelled, true);
    request.reply(true);
    assert.equal(fs.readFileSync(f.hydrationFile, 'utf8'), before);
    assert.equal((await f.invoke('hydration:action', action)).ok, false);
    assert.equal((await f.invokeWithFrame('hydration:action', action, owner.webContents, {})).ok, false);
  }
  const opened = owner.messages.filter(message => message.channel === 'hydration:confirmation' && message.packet.type === 'open').length;
  assert.equal(opened, 2);
  owner.hide();
  assert.equal((await f.invoke('hydration:action', 'clear-today', owner.webContents)).ok, false);
  owner.show(); f.call('hydration.undo()');
  assert.equal((await f.invoke('hydration:action', 'clear-today', owner.webContents)).ok, false);
  assert.equal(owner.messages.filter(message => message.channel === 'hydration:confirmation' && message.packet.type === 'open').length, opened);
});

test('确认期间新增/撤销或窗口失效均作废旧确认，并释放临时监听及弹窗占用', async t => {
  for (const change of ['add', 'add-undo', 'hide', 'lock', 'hide-show', 'lock-unlock', 'render', 'minimize']) {
    const f = await fixture(); t.after(() => f.app.emit('before-quit'));
    f.call('openGlobalSettings("/hydration"); hydration.add(250)');
    const owner = f.call('globalSettingsWindow'); owner.webContents.mainFrame = {}; owner.emit('ready-to-show');
    const hideListeners = owner.listenerCount('hide'), lockListeners = f.powerMonitor.listenerCount('lock-screen');
    const request = startHydrationConfirmation(f, owner, 'clear-today');
    assert.equal(f.call('hydration.view().total'), 250);
    assert.equal((await f.invoke('hydration:action', 'clear-today', owner.webContents)).ok, false);
    assert.equal(owner.messages.filter(message => message.channel === 'hydration:confirmation' && message.packet.type === 'open').length, 1);
    if (change === 'add') f.call('hydration.add(375)');
    if (change === 'add-undo') f.call('addHydration(500); undoHydration()');
    if (change.startsWith('hide')) owner.hide();
    if (change === 'hide-show') owner.show();
    if (change.startsWith('lock')) f.powerMonitor.emit('lock-screen');
    if (change === 'lock-unlock') { f.powerMonitor.emit('unlock-screen'); f.call('openGlobalSettings("/hydration")'); }
    if (change === 'render') owner.webContents.emit('render-process-gone');
    if (change === 'minimize') owner.emit('minimize');
    request.reply(true);
    const result = await request.pending;
    assert.equal(result.ok, false, change);
    if (change === 'add' || change === 'add-undo') assert.match(result.error, /记录已更新/);
    else assert.equal(result.cancelled, true);
    assert.equal(f.call('hydration.view().total'), change === 'add' ? 625 : 250);
    assert.equal(owner.listenerCount('hide'), hideListeners);
    assert.equal(f.powerMonitor.listenerCount('lock-screen'), lockListeners);
    assert.equal(f.call('hydrationRecordPrompt'), null);
    await flush();
    assert.equal(f.call('quotaPopups.isBlocked()'), false);
  }
});

test('撤销确认等待期间新增或先增后撤均需重新确认', async t => {
  for (const revert of [false, true]) {
    const f = await fixture(); t.after(() => f.app.emit('before-quit'));
    f.call('openGlobalSettings("/hydration"); hydration.add(250)');
    const owner = f.call('globalSettingsWindow'); owner.webContents.mainFrame = {}; owner.emit('ready-to-show');
    const request = startHydrationConfirmation(f, owner, 'undo-confirm');
    f.call('addHydration(1001)');
    if (revert) f.call('undoHydration()');
    request.reply(true);
    const result = await request.pending;
    assert.equal(result.ok, false);
    assert.match(result.error, /记录已更新/);
    assert.equal(f.call('hydration.view().total'), revert ? 250 : 1251);
  }
});

test('上一次确认的迟到回包不能批准下一次确认', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  f.call('openGlobalSettings("/hydration"); hydration.add(250)');
  const owner = f.call('globalSettingsWindow'); owner.webContents.mainFrame = {}; owner.emit('ready-to-show');
  const first = startHydrationConfirmation(f, owner, 'clear-today'); first.reply(false); await first.pending;
  const second = startHydrationConfirmation(f, owner, 'clear-today');
  assert.notEqual(second.packet.id, first.packet.id);
  first.reply(true);
  assert.equal(f.call('hydrationRecordPrompt.id'), second.packet.id);
  assert.equal(f.call('hydration.view().total'), 250);
  second.reply(false); await second.pending;
});

const hydrationWidgetURL = (operationId = TASK_ID, cup = 250) =>
  `qiuqiu-hydration-development-widget://hydration-add?operation=${operationId}&cup=${cup}`;
function deliverHydrationWidgetURL(app, value) {
  let prevented = false;
  app.emit('open-url', { preventDefault() { prevented = true; } }, value);
  return prevented;
}

test('原生喝水独立scheme只由开发版识别，打开只进喝水页，非法和通用scheme不误记', async t => {
  const normal = await fixture(); t.after(() => normal.app.emit('before-quit'));
  assert.equal(normal.call('IS_HYDRATION_DEV'), false);
  assert.equal(deliverHydrationWidgetURL(normal.app, hydrationWidgetURL()), false);
  assert.equal(normal.call('hydration.view().total'), 0);
  assert.equal(normal.call('globalSettingsWindow'), null);
  const dev = await fixture({ argv: ['--hydration-dev'] }); t.after(() => dev.app.emit('before-quit'));
  assert.equal(dev.call('IS_HYDRATION_DEV'), true);
  assert.equal(dev.app.getPath('userData').startsWith(hydrationFixtureRoot + path.sep), true);
  assert.equal(dev.call('hydration.view().total'), 0);
  assert.equal(deliverHydrationWidgetURL(dev.app, 'qiuqiu-hydration-development-widget://hydration'), true);
  assert.equal(dev.call('globalSettingsInitialView'), '/hydration');
  const owner = dev.call('globalSettingsWindow');
  assert.ok(owner); assert.equal(dev.call('hydration.view().total'), 0);
  const before = owner.messages.length;
  for (const url of [
    'qiuqiu-widget://hydration',
    `qiuqiu-widget://hydration-add?operation=${TASK_ID}&cup=250`,
    `https://hydration-add?operation=${TASK_ID}&cup=250`,
    hydrationWidgetURL('invalid'), hydrationWidgetURL(TASK_ID, 0), hydrationWidgetURL(TASK_ID, 5001),
    hydrationWidgetURL() + '&extra=1', hydrationWidgetURL() + '#fragment',
    'qiuqiu-hydration-development-widget://hydration?cup=250'
  ]) {
    assert.equal(deliverHydrationWidgetURL(dev.app, url), false, url);
  }
  assert.equal(dev.call('hydration.view().total'), 0);
  assert.equal(owner.messages.length, before, 'invalid links do not navigate the hydration page');
  assert.equal(deliverHydrationWidgetURL(dev.app, 'qiuqiu-widget://calendar'), true);
  assert.equal(dev.calendar.opens.length, 1, 'ordinary calendar scheme retains its existing route');
  assert.equal(dev.call('hydration.view().total'), 0);
});

test('正式原生喝水使用通用scheme打开设置，拒绝开发scheme并保留日历路由', async t => {
  const f = await fixture(); t.after(() => f.app.emit('before-quit'));
  assert.equal(f.call('IS_HYDRATION_DEV'), false);
  assert.equal(deliverHydrationWidgetURL(f.app, 'qiuqiu-widget://hydration'), true);
  assert.equal(f.call('globalSettingsInitialView'), '/hydration');
  assert.equal(f.call('hydration.view().total'), 0, 'opening the background is not an add action');
  assert.equal(deliverHydrationWidgetURL(f.app, hydrationWidgetURL()), false);
  assert.equal(deliverHydrationWidgetURL(f.app, 'qiuqiu-hydration-development-widget://hydration'), false);
  assert.equal(deliverHydrationWidgetURL(f.app, 'qiuqiu-widget://calendar'), true);
  assert.equal(f.calendar.opens.length, 1);
  assert.equal(f.call('hydration.view().total'), 0);
});

for (const { scheme: hydrationScheme, argv: hydrationArgv, label: hydrationLabel } of [
  { scheme:'qiuqiu-hydration-development-widget', argv:['--hydration-dev'], label:'开发版' },
  { scheme:'qiuqiu-widget', argv:[], label:'正式版' }
]) {
const hydrationWidgetURL = (operationId = TASK_ID, cup = 250) =>
  `${hydrationScheme}://hydration-add?operation=${operationId}&cup=${cup}`;

test(hydrationLabel + '原生喝水ready混合来源重送只记一次，同一来源连续点击仍可记新一杯', async t => {
  const f = await fixture({ argv: hydrationArgv }); t.after(() => f.app.emit('before-quit'));
  const url = hydrationWidgetURL();
  assert.equal(deliverHydrationWidgetURL(f.app, url), true);
  assert.equal(f.call('hydration.view().total'), 250);
  assert.equal(f.call(`handleNativeWidgetURL(${JSON.stringify(url)})`), true);
  f.app.emit('second-instance', {}, ['app', url]);
  assert.equal(f.call('hydration.view().total'), 250, 'argv and second-instance redelivery belongs to the same launch');
  assert.equal(deliverHydrationWidgetURL(f.app, url), true);
  assert.equal(f.call('hydration.view().total'), 500, 'another open-url click is a new cup despite the unchanged entry nonce');
  let disk = JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8'));
  assert.equal(disk.entries.length, 2); assert.equal(disk.widgetOperations.length, 2);
  assert.equal(new Set(disk.widgetOperations).size, 2);
  assert.equal(disk.widgetOperations.includes(TASK_ID), false, 'the static Widget entry nonce is not permanently consumed');
  assert.equal(f.call('undoHydration()'), true);
  assert.equal(f.call('hydration.view().total'), 250);
  deliverHydrationWidgetURL(f.app, url);
  assert.equal(f.call('hydration.view().total'), 500, 'a legitimate click after undo still records a new cup');
  f.advanceTo(2001);
  f.app.emit('second-instance', {}, ['app', url]);
  assert.equal(f.call('hydration.view().total'), 750, 'another source is a new delivery after the two-second launch window');
  disk = JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8'));
  assert.equal(disk.entries.length, 3); assert.equal(disk.widgetOperations.length, 4);
});

test(hydrationLabel + '原生喝水cold先到open-url再到启动argv只记一杯，待就绪队列保留delivery身份', async t => {
  const url = hydrationWidgetURL();
  let queued = 0;
  const f = await fixture({ argv: [...hydrationArgv, url], beforeReady({ app, call }) {
    assert.equal(call('hydration'), null);
    assert.equal(deliverHydrationWidgetURL(app, url), true);
    queued = call('pendingHydrationWidgetURLs.length');
    assert.equal(call('pendingHydrationWidgetURLs[0].source'), 'open-url');
    assert.match(call('pendingHydrationWidgetURLs[0].deliveryId'), /^[0-9a-f-]{36}$/);
  } });
  t.after(() => f.app.emit('before-quit'));
  assert.equal(queued, 1);
  assert.equal(f.call('pendingHydrationWidgetURLs.length'), 0);
  assert.equal(f.call('hydration.view().total'), 250);
  f.app.emit('second-instance', {}, ['app', url]);
  assert.equal(f.call('hydration.view().total'), 250);
  const disk = JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8'));
  assert.equal(disk.entries.length, 1); assert.equal(disk.widgetOperations.length, 1);
});

test(hydrationLabel + '原生喝水cold同来源两次主动点击不被队列合并，重启后相同entry nonce仍可使用', async t => {
  const url = hydrationWidgetURL();
  const f = await fixture({ argv: hydrationArgv, beforeReady({ app, call }) {
    deliverHydrationWidgetURL(app, url); deliverHydrationWidgetURL(app, url);
    assert.equal(call('pendingHydrationWidgetURLs.length'), 2);
  } });
  t.after(() => f.app.emit('before-quit'));
  assert.equal(f.call('hydration.view().total'), 500);
  const file = f.hydrationFile;
  f.app.emit('before-quit');
  const restarted = await fixture({ argv: [...hydrationArgv, url], hydrationStateFile: file });
  t.after(() => restarted.app.emit('before-quit'));
  assert.equal(restarted.call('hydration.view().total'), 750, 'new launch can use the same static Widget link');
  deliverHydrationWidgetURL(restarted.app, url);
  assert.equal(restarted.call('hydration.view().total'), 750, 'open-url redelivery of the restart argv is deduplicated');
  const disk = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(disk.entries.length, 3); assert.equal(disk.widgetOperations.length, 3);
  assert.equal(new Set(disk.widgetOperations).size, 3);
});

test(hydrationLabel + '原生喝水锁屏和退出时吞掉链接但不记水，不会解锁后重放', async t => {
  const f = await fixture({ argv: hydrationArgv }); t.after(() => f.app.emit('before-quit'));
  const url = hydrationWidgetURL();
  f.powerMonitor.emit('lock-screen');
  assert.equal(deliverHydrationWidgetURL(f.app, url), true);
  assert.equal(deliverHydrationWidgetURL(f.app, hydrationScheme + '://hydration'), true);
  assert.equal(f.call('hydration.view().total'), 0); assert.equal(f.call('globalSettingsWindow'), null);
  assert.equal(f.call('pendingHydrationWidgetURLs.length'), 0);
  f.powerMonitor.emit('unlock-screen');
  assert.equal(f.call('hydration.view().total'), 0);
  deliverHydrationWidgetURL(f.app, url); assert.equal(f.call('hydration.view().total'), 250);
  f.call('isQuitting=true');
  assert.equal(deliverHydrationWidgetURL(f.app, url), true);
  assert.equal(deliverHydrationWidgetURL(f.app, hydrationScheme + '://hydration'), true);
  assert.equal(f.call('hydration.view().total'), 250); assert.equal(f.call('globalSettingsWindow'), null);
  assert.equal(JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8')).entries.length, 1);
});

test(hydrationLabel + '原生喝水过期杯量只打开设置，使用当前杯量的新链接才可记杯', async t => {
  const f = await fixture({ argv: hydrationArgv }); t.after(() => f.app.emit('before-quit'));
  assert.equal(f.call('configureHydration({cup:330})'), true);
  deliverHydrationWidgetURL(f.app, hydrationWidgetURL(TASK_ID, 250));
  assert.equal(f.call('hydration.view().total'), 0);
  assert.equal(f.call('globalSettingsInitialView'), '/hydration');
  const disk = JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8'));
  assert.equal(disk.entries.length, 0); assert.equal(disk.widgetOperations.length, 0);
  const nextOperation = '22222222-2222-4222-8222-222222222222';
  deliverHydrationWidgetURL(f.app, hydrationWidgetURL(nextOperation, 330));
  assert.equal(f.call('hydration.view().total'), 330);
  assert.equal(JSON.parse(fs.readFileSync(f.hydrationFile, 'utf8')).entries[0].ml, 330);
});

test(hydrationLabel + '原生喝水真实账本rename失败不记杯或消费delivery，存储恢复后跨来源可重试', async t => {
  const f = await fixture({ argv: hydrationArgv, captureErrorLog: true, beforeReady({ app }) {
    app.setPath('userData', path.join(hydrationFixtureRoot, 'write-error-logs'));
  } }); t.after(() => f.app.emit('before-quit'));
  const url = hydrationWidgetURL(), file = f.hydrationFile, backup = file + '.preserved';
  const before = fs.readFileSync(file, 'utf8');
  fs.renameSync(file, backup); fs.mkdirSync(file);
  try {
    assert.equal(deliverHydrationWidgetURL(f.app, url), true);
    assert.equal(f.call('hydration.view().total'), 0);
    assert.equal(f.call(`hydrationWidgetDeliveries.has(${JSON.stringify(TASK_ID)})`), false);
    assert.equal(f.errorLogs.length, 1); assert.match(f.errorLogs[0], /喝水记录.*EISDIR/);
    assert.equal(fs.readFileSync(backup, 'utf8'), before);
    assert.equal(fs.readdirSync(path.dirname(file)).filter(name => name.startsWith(path.basename(file) + '.') && name.endsWith('.tmp')).length, 0);
  } finally { fs.rmdirSync(file); fs.renameSync(backup, file); }
  f.app.emit('second-instance', {}, ['app', url]);
  assert.equal(f.call('hydration.view().total'), 250, 'failed write leaves no in-memory cross-source dedup marker');
  deliverHydrationWidgetURL(f.app, url);
  const disk = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(disk.entries.length, 1); assert.equal(disk.widgetOperations.length, 1);
});

}
