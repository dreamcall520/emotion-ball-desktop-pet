const { createCodexIconPreference } = require('./lib/codex-icon-preference');
const { settingsEntries, findSettingsAction } = require('./lib/global-settings');
const { createFeedbackReporting, automaticReportingEnabled, AUTOMATIC_REPORT_CONSENT_VERSION, ENDPOINT: FEEDBACK_ENDPOINT } = require('./lib/feedback-reporting');
const { trackWindowErrors } = require('./lib/window-error-reporting');
const { sourceLocation } = require('./lib/error-diagnostics');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const {
  app,
  BrowserWindow,
  clipboard,
  dialog: electronDialog,
  globalShortcut,
  ipcMain,
  Menu,
  MenuItem,
  nativeImage,
  nativeTheme,
  net,
  systemPreferences,
  powerMonitor,
  safeStorage,
  session,
  screen,
  shell,
  Tray
} = require('electron');

const { isXiaobaiPet } = require('./lib/codex-pet-player');
const { loadSettings, saveSettings, normalizePresetName, normalizeAppearancePresets, findDuplicateAppearancePreset } = require('./lib/settings');
const { createCodexPetStore } = require('./lib/codex-pets');
const { XIAOBAI_ID, getBuiltinPet } = require('./lib/builtin-pets');
const { normalizeSpriteEdgeInk, containsSpriteEdgeInk, spriteHalfTuckFraction, XIAOBAI_TUCK_FRACTION, DIRECTIONAL_TUCK_FRACTION } = require('./lib/sprite-edge-ink');
const EdgePeek = require('./lib/edge-peek');
const {
  SIZES,
  defaultBounds,
  ensureVisibleBounds,
  positionWindowNearPet
} = require('./lib/window-placement');
const {
  BOUNCE_TOTAL_MS,
  bounceOffset
} = require('./lib/window-bounce');
const { createCursorReader, createActivityMonitor, createPowerGuard } = require('./lib/activity-monitor');
const { createHydration, formatCup } = require('./lib/hydration');
const { createHydrationWindow } = require('./lib/hydration-window');
const { DialogueDirector } = require('./lib/dialogue');
const { createBubbleWindow } = require('./lib/bubble-window');
const { getMotion } = require('./lib/interaction-motion');
const SheepSkin = require('./lib/sheep-skin');
const SheepTheme = require('./lib/sheep-theme');
const CompanionMotion = require('./lib/companion-motion');
const PetFacing = require('./lib/pet-facing');
const { createThoughtWindow } = require('./lib/thought-window');
const { createSheepOfferingWindow, normalizeState: normalizeSheepOfferingState } = require('./lib/sheep-offering-window');
const { createWindowMotion } = require('./lib/window-motion');
const { createCodexCompanion } = require('./lib/codex-companion');
const { buildCodexMenu, buildCodexResultMenu, resolveCodexAction, CONNECTION_LABELS } = require('./lib/codex-menu');
const { buildQuotaLabelModel, buildCodexDetailsModel } = require('./lib/codex-quota-view');
const { createQuotaHistory } = require('./lib/codex-quota-history');
const { quotaFreeStackBounds } = require('./lib/quota-label-placement');
const { createQuotaCardGroup, normalizeQuotaCards } = require('./lib/quota-card-group');
const { createQuotaCardGroupWindow } = require('./lib/quota-card-group-window');
const { createQuotaCardGroupTransition } = require('./lib/quota-card-group-transition');
let quotaCardGroup = null, quotaCardGroupWindow = null, quotaGroupLastActive = false, quotaGroupWasExpanded = false, quotaCardGroupTransition = null, quotaTransitionContext = null, quotaCardBarTransitioning = false;
const { createCodexDetailsWindow, ACTIONS: CODEX_DETAIL_ACTIONS } = require('./lib/codex-details-window');
const { isTaskId } = require('./lib/codex-state');
const { createQuotaLabelWindow } = require('./lib/quota-label-window');
const { createQuotaGuardWindow } = require('./lib/quota-guard-window');
const { createEdgeTuck } = require('./lib/edge-tuck');
const { createEdgeNotice } = require('./lib/edge-notice');
const { createEdgeNoticeWindow } = require('./lib/edge-notice-window');
const { createChatStore } = require('./lib/chat-store');
const { createChatCompanion } = require('./lib/chat-companion');
const { createCodexChatRpc } = require('./lib/codex-chat-rpc');
const { createChatWindow } = require('./lib/chat-window');
const { createChatSources } = require('./lib/chat-sources');
const { createZcodeLink } = require('./lib/zcode-link');
const { buildZcodeQuotaLabelModel } = require('./lib/zcode-quota-view');
const { createZcodeConsentWindow } = require('./lib/zcode-consent-window');
const { createZcodeChatRpc, resolveZcodeChatModel } = require('./lib/zcode-chat-rpc');
const { createNotesCompanion } = require('./lib/notes-companion');
const { createNotesOrganizer } = require('./lib/notes-organizer');
const { createPomodoro } = require('./lib/pomodoro');
const { createPomodoroWindows } = require('./lib/pomodoro-window');
const { createShortcutRegistrar } = require('./lib/shortcuts');
const { createShortcutWindow } = require('./lib/shortcut-window');
const { createApiUsage } = require('./lib/api-usage');
const { createApiUsageLabelWindow } = require('./lib/api-usage-label-window');
const { createApiBalance } = require('./lib/api-balance');
const { createApiBalanceLabelWindow } = require('./lib/api-balance-label-window');
const { createApiBalanceDetailsWindow } = require('./lib/api-balance-details-window');
const { checkLatestRelease, checkMacStoreRelease, STORE_URL, downloadInstaller, getDownloadFallbacks } = require('./lib/app-update');
const { createColorModeManager } = require('./lib/color-mode');
const { createPopupQuotaVisibility, createQuotaDialogProxy } = require('./lib/popup-quota-visibility');
const { normalizeCustomization, normalizeAppearance, effectiveAppearance } = require('./lib/customization');
const QuotaDisplay = require('./lib/quota-display');

const { createWeatherWindow } = require('./lib/weather-window');
const { createCalendarWindow } = require('./lib/calendar-window');
const { createCalendarHolidayReminders } = require('./lib/calendar-holiday-reminders');
const { createCalendarTimeReminders } = require('./lib/calendar-time-reminders');
const { createLocationBridge } = require('./lib/weather-location');
const { normalizeWeatherDiagnostic: normalizeDiagnostic } = require('./lib/error-diagnostics');
const { weatherContext, weatherReminder } = require('./lib/weather-context');
let lastWeatherReminderAt = -Infinity;
function currentWeatherState() { return { ...weatherWindow?.getState(), enabled: weatherWindow?.isEnabled() === true }; }
function weatherDialogue(event) {
  if (pomodoroQuiet || screenLocked || !settings?.bubblesEnabled || Date.now() - lastWeatherReminderAt < 30 * 60 * 1000) return '';
  const text = weatherReminder(currentWeatherState(), event);
  if (text) lastWeatherReminderAt = Date.now();
  return text;
}
let weatherWindow = null;
let nativeWidgetSync = null;
let pendingNativeWidgetAction = null;
let pendingHydrationWidgetURLs = [];
const hydrationWidgetDeliveries = new Map();
function handleNativeWidgetURL(value, source = 'argv', deliveryId) {
  const links = require('./lib/native-widget-links');
  const hydrationAction = links.hydrationWidgetAction(value, IS_HYDRATION_DEV ? links.HYDRATION_WIDGET_SCHEME : 'qiuqiu-widget');
  if (hydrationAction) {
    if (hydrationAction.action === 'add' && !deliveryId) {
      const previous = hydrationWidgetDeliveries.get(hydrationAction.operationId), now = Date.now();
      // One launch may deliver the same URL through both argv and open-url.
      // A later click from the same OS source is a new cup, even before WidgetKit refreshes.
      if (previous && previous.source !== source && now - previous.at < 2000) return true;
      deliveryId = randomUUID();
      hydrationWidgetDeliveries.set(hydrationAction.operationId, { source, at: now });
      if (hydrationWidgetDeliveries.size > 128) hydrationWidgetDeliveries.delete(hydrationWidgetDeliveries.keys().next().value);
    }
    if (!hydration || !weatherWindow || !petWindow) {
      if (pendingHydrationWidgetURLs.length < 16) pendingHydrationWidgetURLs.push({ value, source, deliveryId });
      return true;
    }
    if (screenLocked || isQuitting) return true;
    if (hydrationAction.action === 'add' && !hydration.view().readError && hydrationAction.cup === hydration.view().cup) {
      if (!addHydration(hydrationAction.cup, deliveryId)) hydrationWidgetDeliveries.delete(hydrationAction.operationId);
    } else openGlobalSettings('/hydration');
    return true;
  }
  const action = links.nativeWidgetAction(value);
  if (!action) return false;
  if (!calendarWindow || !notesCompanion || !weatherWindow) { pendingNativeWidgetAction = action; return true; }
  if (action === 'todos' || action === 'connect-todos') notesCompanion.openPanel({ tab: 'todo' });
  else if (action === 'connect-weather') weatherWindow.openCity();
  else calendarWindow.open();
  return true;
}
const SoftOrbModel = require('./lib/soft-orb-model');
const IS_HYDRATION_DEV = require('../package.json').hydrationPreview === true || process.argv.includes('--hydration-dev');
const HYDRATION_APP_NAME = '球球喝水开发版';
const APP_NAME = '球球桌宠';
const ACCEPTANCE_KIND = require('../package.json').qiuqiuAcceptance;
const IS_APP_STORE_BUILD = process.mas === true || ['mas', 'calendar'].includes(ACCEPTANCE_KIND) || process.argv.includes('--mas-candidate');
const IS_DIRECT_BUILD = !IS_APP_STORE_BUILD && process.platform === 'darwin' &&
  require('../package.json').qiuqiuDistribution === 'website' && require('../package.json').qiuqiuReleaseProfile === 'website-current';
// Unified connection behavior is shared; distribution-specific behavior stays separate.
const IS_STORE_BUILD = IS_APP_STORE_BUILD || IS_DIRECT_BUILD;
const FIRST_RELEASE = IS_STORE_BUILD && (IS_DIRECT_BUILD || require('../package.json').qiuqiuReleaseProfile === 'mas-first');
const STORE_PROVIDERS = ['codex','zcode','workbuddy'];
const STORE_CONNECTIONS_PAGE = 'store-connections.html';
const FirstRelease = require('./lib/mas-first-release');
const IS_ACCEPTANCE = ['zcode', 'combined', 'weather','soft-orb','edge-peek','bubble','feedback','mas'].includes(ACCEPTANCE_KIND) || (IS_APP_STORE_BUILD && process.mas !== true);
const ACCEPTANCE_NAME = ACCEPTANCE_KIND === 'calendar' ? '球球桌宠-日历开发候选' : IS_STORE_BUILD ? '球球桌宠-商店联调候选' : ACCEPTANCE_KIND === 'feedback' ? '球球桌宠-反馈验收' : ACCEPTANCE_KIND === 'edge-peek' ? '球球桌宠-贴边候选' : ACCEPTANCE_KIND === 'bubble' ? '球球桌宠-气泡验收' : ACCEPTANCE_KIND === 'soft-orb' ? '球球桌宠-柔光团候选' : ACCEPTANCE_KIND === 'weather' ? '球球桌宠-天气验收' : ACCEPTANCE_KIND === 'combined' ? '球球桌宠-联动整合验收' : '球球桌宠-ZCode验收';
const APP_WEBSITE = 'https://qiuqiu.pet/';
const UPDATE_INTERVAL_MS = 6 * 60 * 60 * 1000;
const IS_SMOKE_TEST = process.env.PET_SMOKE_TEST === '1';
const IS_CODEX_STATUS_SMOKE_ONLY = IS_SMOKE_TEST && process.env.PET_SMOKE_CODEX_STATUS_ONLY === '1';
const IS_CODEX_SMOKE_ONLY = IS_SMOKE_TEST && (process.env.PET_SMOKE_CODEX_ONLY === '1' || IS_CODEX_STATUS_SMOKE_ONLY);

let petWindow = null;
let edgeTuck = null;
let spriteEdgeInk=null,spriteEdgeMapped=false,spriteIdleFacing,spriteTuckFraction,spriteEdgeHalf=false;
let edgeNotice = null;
let edgeNoticeWindow = null;
let edgeNoticeNow = () => performance.now();
let lastEdgeNoticeTick = -Infinity;
let petMenuToken = 0;
let tray = null;
let settings = null;
let settingsFile = null;
let feedbackReporting = null;
let feedbackConsentFlight = false, feedbackConsentEpoch = 0;
let masCodexPetLibrary = null;
let codexPets = null, localPetStore = null, localPetImportBusy = false, localPetImportSession = null, localPetDeletingId = null;
let dragState = null;
let bounceState = null;
let isQuitting = false;
let activityMonitor = null;
let dialogue = null;
let hydration = null, hydrationCard = null, hydrationTimer = null, hydrationDay = null;
let hydrationBubbleCup = null, hydrationUndoId = null;
let hydrationRecordConfirmationPending = false;
let hydrationRecordPrompt = null;
let bubble = null;
let thoughts = null, dogDream = null, dogSleepPose = 'sleep', dogSleepReady = null, dogDreamAvatar = 'chunye', dogDreamPetId = null, dogDreamSkinId = null, dogDreamSkinEnabled = false, dogSpriteDescriptor = null;
let sheepOfferingWindow = null;
let sheepQuotaInk = null, sheepBarInk = null, sheepCapsuleInk = null, sheepCapsuleRead = null, sheepCapsuleReadAt = 0, sheepCapsuleRevision = 0, sheepCapsuleReadKey = null, sheepCapsuleReadCount = 0;
let bubbleVisibilityBinding = null;
let calendarPreviewBubble = null;
let quotaLabel = null;
let quotaGuard = null;
let quotaGuardSource = 'codex';
let quotaGuardOpenAt = 0;
let codexDetails = null;
let codexDetailReturn = null;
let codexThreadOpener = url => shell.openExternal(url);
let storeRuntime = null, storeConnectionsWindow = null, storeEnableFlow = null;
let chat = null;
let storeChatRestorePending = FIRST_RELEASE ? 3 : 0, storeChatDefaultFlight = null;
let workbuddyChat = null;
let workbuddyQuota = null;
let workbuddyInstalledAccess = null, workbuddyTaskAccess = null, workbuddyQuotaConnection = null;
let workbuddyChatConnection = null;
let zcodeInstalledAccess = null, zcodeRun = null, masZcodeProvider = null, zcodeQuotaConnection = null, zcodeNotifications = null, zcodeChatConnection = null;
let zcodeNotificationTimer = null, zcodeRenderer = null, zcodeSentSettings = null, zcodePresentation = null;
let zcodeAlertQueue = [], zcodePresentationTimer = null, zcodeValidationPhase = "";
let workbuddyVerifiedAccountKey = null;
let workbuddyNotifications = null, workbuddyNotificationTimer = null;
let workbuddyRenderer = null, workbuddySentSettings = null, workbuddyPresentation = null;
let workbuddyAlertQueue = [], workbuddyPresentationTimer = null;
let workbuddyValidationPhase = '';
let quotaFunEntry = null, quotaFunCarrier = null;
let workbuddyDiagnosticKey = '';
let workbuddyLabel = null;
let apiBalance = null;
let apiBalanceLabel = null;
let apiBalanceDetails = null;
let workbuddyDetails = null;
let workbuddyConsent = null;
let workbuddyTasks = null;
let workbuddyUsage = null;
let workbuddyRun;
let workbuddyTaskOpener = url => shell.openExternal(url);
let workbuddyEnablePending = false;
let workbuddyEnableToken = 0;
let chatProviderChanging = false;
let chatWindow = null;
let zcodeLink = null;
let zcodeConsent = null;
let notesCompanion = null;
let calendarWindow = null;
let calendarHolidayReminders = null, calendarTimeReminders = null;
let pomodoro = null;
let pomodoroWindows = null;
let shortcutRegistrar = null;
let shortcutWindow = null;
let pomodoroQuiet = false;
let pomodoroNow = Date.now;
let notesQuitReady = false;
let notesQuitFlight = null;
let customizationWindow = null;
let customizationPromotion = null, customizationSession = 0;
const customizationNativeReady = new WeakSet();
const customizationPromotionOnly = new WeakSet();
let apiUsage = null;
let apiUsageWindow = null;
let apiUsageLabel = null;
let apiRefreshTimer = null;
let apiLastAttemptAt = -Infinity;
let updateTimer = null;
let updateCheck = null;
let downloadFlight = null;
let updateCheckManual = false;
let lastUpdateCheckAt = -Infinity;
let lastUpdateResult = null;
let availableUpdate = null;
let aboutWindow = null;
let aboutReady = false;
let aboutUpdateState = { state: 'idle' };
const API_REFRESH_MS = 5 * 60 * 1000;
let smokeCustomizationSaveFailure = false;
let screenLocked = false;
let codexCompanion = null;
let codexIconPreference = null;
let codexNow = Date.now;
let codexConsentFlight = null;
let codexConsentToken = 0;
let codexConsentWindow = null;
let codexConsentRequest = null;
let codexPresentation = null;
let codexRenderer = null;
let codexPageReady = false;
let codexPageEpoch = 0;
let codexSentSettings = null;
let codexNotice = null;
let codexPreferenceWarning = null;
let hostMotion = null, spriteMotionTimer = null, spriteMotionEpoch = 0;
let quotaSyncing = false;
let quotaSyncPending = false;
let quotaSyncSnapshot = null;
let bubbleDestroying = false;
let petWindowCreationRevision = 0;
let quitCleanupStarted = false;
let quitReady = false;
const windowMotion = createWindowMotion({
  getWindow: () => petWindow,
  getWorkArea: bounds => screen.getDisplayMatching(bounds).workArea,
  getDisplayId: bounds => screen.getDisplayMatching(bounds).id,
  now: () => performance.now(), schedule: setTimeout, cancel: clearTimeout,
  sendFrame: packet => {
    if (packet.frame.done && hostMotion?.token === packet.token) hostMotion = null;
    petWindow.webContents.send('pet:motion-frame', packet);
  }
});

app.setName(IS_HYDRATION_DEV ? HYDRATION_APP_NAME : IS_ACCEPTANCE ? ACCEPTANCE_NAME : APP_NAME);
if (IS_HYDRATION_DEV && !app.commandLine.hasSwitch('user-data-dir')) {
  const hydrationData = path.join(app.getPath('appData'), HYDRATION_APP_NAME);
  fs.mkdirSync(hydrationData, { recursive: true, mode: 0o700 });
  app.setPath('userData', hydrationData);
  app.setPath('sessionData', hydrationData);
}
if (!IS_HYDRATION_DEV && IS_ACCEPTANCE && !IS_SMOKE_TEST) {
  const requestedQaData=FIRST_RELEASE&&process.mas===true&&process.qiuqiuMasDevelopmentCandidate===true?app.commandLine.getSwitchValue('user-data-dir'):'';
  const acceptanceData = FirstRelease.acceptanceDirectory(app.getPath('appData'), ACCEPTANCE_NAME,requestedQaData);
  fs.mkdirSync(acceptanceData, { recursive: true, mode: 0o700 });
  app.setPath('userData', acceptanceData);
}
const colorModes = createColorModeManager({ getMode: () => settings?.colorMode,
  getAppearance: () => settings?.codexQuotaAppearance, getTheme: () => settings?.uiTheme, ipcMain });
const quotaPopups = createPopupQuotaVisibility({ root: __dirname, ipcMain, onChange: syncPopupQuotaCards, onError: error => reportQuotaError('弹窗额度清理', error) });
const dialog = createQuotaDialogProxy(electronDialog, quotaPopups);
app.on('browser-window-created', (_event, win) => {
  colorModes.track(win);
  quotaPopups.track(win);
  trackWindowErrors(win, { isQuitting: () => isQuitting, capture: (scope, error, context) => {
    try { feedbackReporting?.capture(scope, error, context); } catch (_) {}
  } });
});
process.on('uncaughtExceptionMonitor', (error, origin) => {
  try { feedbackReporting?.capture(origin === 'unhandledRejection' ? '未处理异步错误' : '主进程异常', error, {stage:'main-process',process:'main',severity:'fatal'}); } catch (_) {}
});

function writeLocalLogLine(scope, message) {
  const line = `[${new Date().toISOString()}] ${scope}: ${message}\n`;
  process.stderr.write(line);
  try {
    const logFile = path.join(app.getPath('userData'), 'errors.log');
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, line, 'utf8');
  } catch (logError) {
    process.stderr.write(scope === '天气' ? '无法写入天气诊断日志\n' : `无法写入错误日志: ${logError.message}\n`);
  }
}

function writeError(scope, error, context = {}) {
  const message = scope === '天气'
    ? JSON.stringify({ event: 'weather-error', ...normalizeDiagnostic(scope, error, context) })
    : error instanceof Error ? error.stack || error.message : error && typeof error === 'object' ? JSON.stringify({code:error.code, ...context}) : String(error);
  const caller = {stack: new Error().stack.split('\n').filter((_,index) => index !== 1).join('\n')};
  if (scope === '天气') { try { writeLocalLogLine(scope, message); } catch (_) {} }
  else writeLocalLogLine(scope, message);
  if (!isQuitting) { try { feedbackReporting?.capture(scope, error, scope === '天气' ? context
    : {process: 'main', severity: 'error', ...sourceLocation(caller), ...sourceLocation(error), ...context}); } catch (_) {} }
}

function writeWeatherLocationDiagnostic(record) {
  try {
    if (!record || !['success', 'failure', 'cancelled'].includes(record.outcome)) return;
    const safe = normalizeDiagnostic('天气', record.outcome === 'failure' ? record : null, record.diagnostic);
    if (safe.code && !safe.code.startsWith('LOCATION_')) delete safe.code;
    safe.context.stage = 'weather-location';
    writeLocalLogLine('天气', JSON.stringify({ event: `location-${record.outcome}`, ...safe }));
  } catch (_) { /* Local diagnostics must never change a location result. */ }
}

function validPoint(value) {
  if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return null;
  return { x: Math.round(value.x), y: Math.round(value.y) };
}

function fromPetWindow(event) {
  return Boolean(
    petWindow &&
    !petWindow.isDestroyed() &&
    event.sender === petWindow.webContents
  );
}

function presentationSuppressed() {
  return edgeTuck?.getPresentation().suppressed === true;
}

function pomodoroSuppressed() {
  const presentation = edgeTuck?.getPresentation();
  return screenLocked || isQuitting || chatWindow?.isVisible() ||
    presentation?.mode === 'hidden' || presentation?.paused === true;
}

function openPomodoro() {
  if (isQuitting || screenLocked) return;
  // An explicit open takes precedence over chat's passive companion suppression.
  chatWindow?.hide();
  if (!petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) restorePet();
  pomodoroWindows?.open();
}

function openShortcuts(showSettings = false) {
  if (screenLocked || isQuitting) return;
  if (!petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) restorePet();
  // ponytail: share the pet-side space; add obstacle layout if both panels must stay open.
  // Motion cleanup can synchronously refresh quota. Finish it while the guard
  // still suppresses the card, then cancel the card's requested visibility
  // before guard.close() repositions it and before shortcuts acquire their pin.
  stopMotion();
  quotaLabel?.hide();
  quotaGuard?.close();
  if (!shortcutWindow?.open({ settings: showSettings })) syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
}

function openShortcutAction(id) {
  if (screenLocked || isQuitting) return;
  if (!petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) restorePet();
  if (id === 'launcher') { if (shortcutWindow?.isOpen()) shortcutWindow.close(); else openShortcuts(); return; }
  shortcutWindow?.close();
  if (id === 'chat') openChat();
  else if (id === 'custom') openCustomization();
  else if (id === 'settings') openGlobalSettings();
  else if (id === 'note' || id === 'todo') {
    const field = id === 'note' ? 'noteBehavior' : 'todoBehavior';
    const create = shortcutRegistrar?.getConfig()[field] === 'create';
    notesCompanion?.openPanel({ tab: id, ...(create ? { create: true } : {}) });
  }
  else if (id === 'pomodoro') openPomodoro();
  else if (id === 'weather') {
    if (weatherWindow && !weatherWindow.isEnabled()) weatherWindow.setEnabled(true);
    weatherWindow?.openDetails();
  }
  else if (id === 'calendar') calendarWindow?.open();
  else if (id === 'hydration') openGlobalSettings('/hydration');
}

function saveShortcutConfig(config) {
  let nextSettings;
  const result = shortcutRegistrar.apply(config, shortcutSettings => {
    nextSettings = saveSettings(settingsFile, { ...settings, shortcutSettings });
  });
  if (result.ok) { settings = nextSettings; safelyInvokeWindow('快捷键保存后刷新菜单', refreshTrayMenu); }
  return result;
}

function initializeShortcuts() {
  shortcutRegistrar = createShortcutRegistrar({ globalShortcut, config: settings.shortcutSettings, onAction: openShortcutAction });
  shortcutRegistrar.start();
  shortcutWindow = createShortcutWindow({ BrowserWindow, ipcMain, screen,
    getPetWindow: () => petWindow,
    getPresentation: () => ({ ...edgeTuck?.getPresentation(), dragging: dragState?.moved === true, shape: settings?.customization?.appearance?.shape }),
    getConfig: () => shortcutRegistrar.getConfig(), getErrors: () => shortcutRegistrar.getErrors(),
    save: saveShortcutConfig,
    onAction: openShortcutAction,
    onPin: value => {
      quotaPopups.setShortcutPresenting(value);
      if (value) weatherWindow?.resetExpanded();
      // The controller keeps its presentation pin through the closing animation.
      // Apply the shared visibility rule before edge expansion can re-enter sync.
      if (!value) { edgeTuck?.pin(false, 'shortcuts'); return; }
      syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
      if (value) {
        dialogue?.dismiss(); hideBubble();
        dismissCodexPresentation();
      }
      if (value && edgeTuck?.getPresentation().mode === 'tucked' && petWindow && !petWindow.isDestroyed()) {
        const bounds = petWindow.getBounds();
        edgeTuck.sampleCursor({ x: bounds.x + bounds.width * (edgeTuck.getPresentation().side === 'left' ? .25 : .75), y: bounds.y + bounds.height / 2 });
      }
      edgeTuck?.pin(value, 'shortcuts');
    },
    onRecording: value => shortcutRegistrar.setRecording(value),
    isSuppressed: () => screenLocked || isQuitting || quotaGuard?.isVisible() === true ||
      dragState?.moved === true || Boolean(hostMotion && !['jelly', 'bow', 'spin', 'dizzy', 'turn', 'land'].includes(hostMotion.action) && !shortcutWindow?.isOpen()),
    onLayout: () => {
      if (shortcutDialogueSuppressed()) { dialogue?.dismiss(); hideBubble(); }
      else safelyInvokeWindow('快捷布局变化时气泡避让', () => bubble?.reposition());
      pomodoroWindows?.sync();
    },
    onError: error => writeError('快捷面板', error) });
  app.on('browser-window-focus', (_event, focused) => {
    // Native focus notifications may arrive after another window has taken focus.
    if (!focused || focused.isDestroyed() || !focused.isFocused()) return;
    if (!shortcutWindow?.getState().focus && focused !== shortcutWindow?.getWindow() && focused !== petWindow) shortcutWindow?.close();
  });
}

function syncPomodoro(snapshot = pomodoro?.getSnapshot()) {
  const quiet = snapshot?.quiet === true;
  if (quiet !== pomodoroQuiet) {
    pomodoroQuiet = quiet;
    codexCompanion?.setQuietMode(quiet);
    if (quiet) {
      clearCodexPresentation();
      dialogue?.dismiss();
      hideBubble();
      thoughts?.hide();
      edgeNotice?.reset();
    }
    sendCompanionSettings();
    tickEdgeNotice(true);
  }
  pomodoroWindows?.sync();
}

function savePomodoroForQuit() {
  const previous = isQuitting;
  isQuitting = true;
  const saved = pomodoro?.close().ok !== false;
  isQuitting = previous;
  if (!saved) void showPetMessageBox({ type: 'error', title: '番茄钟尚未保存',
    message: '番茄钟暂时无法保存，请检查本机存储后再退出。', buttons: ['知道了'] });
  return saved;
}

function fromChatWindow(event) {
  const win = chatWindow?.getWindow();
  return Boolean(!isQuitting && win && !win.isDestroyed() && event.sender === win.webContents);
}

function fromCustomizationWindow(event) {
  return Boolean(!isQuitting && customizationWindow && !customizationWindow.isDestroyed() &&
    event.sender === customizationWindow.webContents);
}

function fromApiUsageWindow(event, requireVisible = true) {
  return Boolean(!isQuitting && !screenLocked && apiUsageWindow && !apiUsageWindow.isDestroyed() &&
    (!requireVisible || apiUsageWindow.isVisible()) && event.sender === apiUsageWindow.webContents);
}

function functionWindowObstacles() {
  return [quotaLabel, apiUsageLabel, workbuddyLabel, apiBalanceLabel, apiBalanceDetails, shortcutWindow, quotaGuard, zcodeLink, weatherWindow].flatMap(controller => {
    const win = controller?.getWindow();
    return win && !win.isDestroyed() && win.isVisible() ? [win.getBounds()] : [];
  }).concat((calendarWindow?.getWindows() || []).filter(win => !win.isDestroyed() && win.isVisible()).map(win => win.getBounds()));
}

function showPetMessageBox(options) {
  return petWindow && !petWindow.isDestroyed() ? dialog.showMessageBox(petWindow, options) : dialog.showMessageBox(options);
}

function positionFunctionWindow(win) {
  positionWindowNearPet(win, petWindow && !petWindow.isDestroyed() ? petWindow.getBounds() : null, screen, functionWindowObstacles());
}

let globalSettingsWindow = null;
let globalSettingsBusy = false;
let globalSettingsInitialView = 'common';

function codexIconSystemDark() { return codexIconPreference?.getSystemDark() === true; }
function refreshCodexIcon() { if (!screenLocked && !isQuitting) syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); }

let dogDreamShowUntil=0,dogDreamNextShowAt=0,dogDreamTimer=null,dogDreamCycleToken=0;
let petSleepState = 'unknown';
function setPetSleepState(state) {
  if (petSleepState === state) return;
  petSleepState = state;
  if(state!=='sleep')dogSleepReady=null;
  syncDogDream();
  if(settings?.customization?.appearance?.shape==='new-year-sheep'){sheepCapsuleInk=null;sheepBarInk=null;sheepCapsuleReadAt=0;sheepCapsuleRevision++;syncQuotaCardGroup();}
  if (globalSettingsWindow && !globalSettingsWindow.isDestroyed()) {
    try { globalSettingsWindow.webContents.send('pet:global-settings-sleep-state', state); } catch (_) {}
  }
}

function cancelDogDreamTimer() {
  clearTimeout(dogDreamTimer);
  dogDreamTimer = null;
  dogDreamCycleToken++;
}

function pauseDogDreamCycle() {
  cancelDogDreamTimer();
  dogDream?.hide();
}

function stopDogDreamCycle() {
  cancelDogDreamTimer();
  dogDreamShowUntil = dogDreamNextShowAt = 0;
  dogDream?.hide();
}

function armDogDreamCycle(at) {
  cancelDogDreamTimer();
  const token = dogDreamCycleToken;
  dogDreamTimer = setTimeout(() => {
    if (token === dogDreamCycleToken) syncDogDream();
  }, Math.max(1, at - Date.now()));
  dogDreamTimer.unref?.();
}

function syncDogDream() {
  if (!dogSleepReady || petSleepState !== 'sleep' || isQuitting) { stopDogDreamCycle(); return; }
  const appearance = effectiveCustomization(settings?.customization).appearance;
  if (!dogDreamSkinEnabled || appearance.shape !== 'codex-pet' || appearance.codexPetId !== dogDreamSkinId ||
      dogDreamPetId !== dogDreamSkinId) {
    dogSleepReady = null;
    stopDogDreamCycle();
    return;
  }
  if (screenLocked || dragState || !petWindow?.isVisible()) { pauseDogDreamCycle(); return; }
  const now = Date.now();
  if (dogDreamShowUntil && now >= dogDreamShowUntil) {
    dogDreamShowUntil = 0;
    dogDreamNextShowAt = now + 200 + 20000 + Math.floor(Math.random() * 15001);
    dogDream?.hide();
  }
  if (dogDreamNextShowAt > now) { armDogDreamCycle(dogDreamNextShowAt); return; }
  if (!dogDreamShowUntil) {
    dogDreamAvatar = Math.random() < .5 ? 'chunye' : 'partner';
    dogDreamShowUntil = now + 6800;
    dogDreamNextShowAt = 0;
  }
  hideBubble();
  dogDream?.show({ visible: true, side: 'left' });
  armDogDreamCycle(dogDreamShowUntil);
}

function dogDreamPlacement(bounds, area) {
  if (!dogSleepReady) return null;
  const width = Math.max(64, Math.round(bounds.width * .66)), height = Math.max(60, Math.round(bounds.width * .56));
  const head = dogSleepReady.head, body = dogSleepReady.body;
  const hx = bounds.x + head.x * bounds.width, hy = bounds.y + head.y * bounds.height;
  let x = hx - width / 2, y = hy - height - 4, side = 'center';
  if (y < area.y) {
    const left = bounds.x + body.x * bounds.width - width - 4;
    const right = bounds.x + (body.x + body.width) * bounds.width + 4;
    side = left >= area.x ? 'left' : 'right';
    x = side === 'left' ? left : right;
    y = hy;
  }
  x = Math.round(Math.max(area.x, Math.min(area.x + area.width - width, x)));
  y = Math.round(Math.max(area.y, Math.min(area.y + area.height - height, y)));
  return { bounds: { x, y, width, height }, viewBox: '0 0 100 100', rotation: 0, side };
}

function globalSettingsSnapshot() {
  const current = codexCompanion?.getSnapshot(), quota = current?.quota;
  const tasks = current?.tasks?.state === 'connected' ? current.tasks.items : null;
  const fresh = quota?.state === 'connected' && quota.stale !== true;
  const model = fresh ? quotaLabelModel(current) : null;
  const codexStatus = { enabled: settings.codexEnabled === true,
    connection: CONNECTION_LABELS[quota?.state] || '待更新', stale: quota?.stale === true,
    quota: (model?.items || []).map(item => ({ label: `${item.label || 'Codex'} · ${item.period || (item.windowMinutes % 1440 === 0 ? `${item.windowMinutes / 1440}天` : `${item.windowMinutes / 60}小时`)}`,
      remaining: item.remaining, resetsAt: item.resetsAt })),
    updatedAt: quota?.updatedAt ?? null,
    tasks: { active: tasks ? tasks.filter(item => item.state === 'active').length : null,
      waiting: tasks ? tasks.filter(item => item.state === 'waiting').length : null },
    taskActionId: '/codex-menu/codex-tasks-open' };
  const firstReleaseConnection = FIRST_RELEASE && storeEnableFlow ? {
    connected: storeRuntime.isChatEnabled('codex') && (storeRuntime.isInstalledCodexConnected() || fresh),
    chatReady: storeChatReady('codex'),
    working: storeEnableFlow.getState().codex.status === 'working'
  } : null;
  const notificationState = workbuddyNotifications?.getState();
  const firstReleaseWorkbuddyConnection = FIRST_RELEASE ? { ...workbuddyQuotaConnection?.getState(),
    ...(workbuddyChatConnection ? { chat: workbuddyChatConnection.getState() } : {}),
    ...(notificationState ? { notifications: { enabled: notificationState.enabled, connected: notificationState.connected,
      status: notificationState.status, generation: notificationState.generation, activeCount: notificationState.activeCount,
      message: notificationState.message } } : {}) } : null;
  return { firstRelease:FIRST_RELEASE, firstReleaseConnection, firstReleaseWorkbuddyConnection, firstReleaseZcodeConnection: FIRST_RELEASE ? { ...zcodeQuotaConnection?.getState(), chat: zcodeChatConnection?.getState(), notifications: zcodeNotifications?.getState() } : null, feedback: feedbackReporting ? { ...feedbackReporting.getState(), context: feedbackReporting.context() } : null, quotaCards: quotaCardConfig(), petSleepState: petWindow && !petWindow.isDestroyed() ? petSleepState : 'unknown', codexIconPreference: FIRST_RELEASE ? 'app-default' : (codexIconPreference?.getPreference() || 'codex-system'), codexIconDark: codexIconSystemDark(), codexStatus, version: app.getVersion(), entries: settingsEntries(settingsCommandTemplate()),
    hydration: hydrationState(),
    shortcuts: shortcutRegistrar?.getConfig(), initialView: globalSettingsInitialView,
    summary: [
      { label: '球球状态', value: edgeTuck?.getPresentation().mode === 'hidden' ? '暂时隐藏' : '陪伴中' },
      { label: 'Codex 联动', value: settings.codexEnabled ? '已启用' : '未启用' },
      { label: 'ZCode 联动', value: zcodeLink?.isEnabled() ? '已启用' : '未启用' },
      { label: 'API 统计', value: apiUsage?.getState().connected ? '已连接' : '未连接' },
      { label: '界面外观', value: { system: '跟随系统', light: '浅色', dark: '深色' }[settings.codexQuotaAppearance] }
    ].filter(item=>!FIRST_RELEASE||!['API 统计'].includes(item.label)) };
}

function fromGlobalSettings(event, requireVisible = true) {
  return !isQuitting && !screenLocked && globalSettingsWindow && !globalSettingsWindow.isDestroyed() &&
    (!requireVisible || globalSettingsWindow.isVisible()) && event.sender === globalSettingsWindow.webContents &&
    event.senderFrame === globalSettingsWindow.webContents.mainFrame;
}

function openGlobalSettings(view) {
  const target = ['/hydration', 'hydration-records', '/codex-menu', '/zcode-menu', 'workbuddy-settings', 'workbuddy-tasks-authorization', 'workbuddy-chat-authorization', 'codex-reconnect', 'shortcuts', 'quota-cards', '/api-balance-menu', 'feedback'].includes(view) ? view : null;
  if (isQuitting || screenLocked) return;
  if (globalSettingsWindow && !globalSettingsWindow.isDestroyed()) {
    positionFunctionWindow(globalSettingsWindow);
    globalSettingsWindow.show(); globalSettingsWindow.focus();
    if (target) globalSettingsWindow.webContents.send('pet:global-settings-navigate', target);
    return;
  }
  globalSettingsInitialView = target || 'common';
  const win = new BrowserWindow({ width: 980, height: 760, minWidth: 620, minHeight: 480,
    title: '球球 · 设置中心', titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 14 }, backgroundColor: '#F5F7FB', show: false,
    webPreferences: { preload: path.join(__dirname, 'global-settings-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  globalSettingsWindow = win;
  positionFunctionWindow(win);
  let confirmingClose = false;
  win.webContents.on('will-prevent-unload', () => {
    if (confirmingClose || isQuitting || win.isDestroyed()) return;
    confirmingClose = true;
    void dialog.showMessageBox(win, { type: 'question', title: '关闭设置中心？', message: '反馈还未确认提交',
      detail: '关闭会丢失本次填写的内容。', buttons: ['继续编辑', '放弃并关闭'], defaultId: 0, cancelId: 0 })
      .then(({ response }) => { if (response === 1 && !win.isDestroyed()) win.destroy(); })
      .catch(() => {}).finally(() => { confirmingClose = false; });
  });
  win.on('blur', () => shortcutRegistrar?.setRecording(false));
  win.on('hide', () => shortcutRegistrar?.setRecording(false));
  win.webContents.on('render-process-gone', () => shortcutRegistrar?.setRecording(false));
  win.on('closed', () => shortcutRegistrar?.setRecording(false));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.on('closed', () => {
    if (globalSettingsWindow !== win) return;
    globalSettingsWindow = null;
    if (FIRST_RELEASE) { storeRuntime?.clearPendingInstalledCodexApp(); workbuddyQuotaConnection?.cancel(); zcodeQuotaConnection?.cancel(); }
  });
  win.once('ready-to-show', () => { if (!isQuitting && !screenLocked && !win.isDestroyed()) { positionFunctionWindow(win); win.show(); } });
  void win.loadFile(path.join(__dirname, 'global-settings.html')).catch(error => {
    writeError('全局设置', error); if (!win.isDestroyed()) win.destroy();
  });
}

function openApiUsage() {
  if(FIRST_RELEASE)return null;
  if (isQuitting || screenLocked) return;
  apiBalanceDetails?.close();
  if (apiUsageWindow && !apiUsageWindow.isDestroyed()) {
    positionFunctionWindow(apiUsageWindow);
    apiUsageWindow.show();
    apiUsageWindow.focus();
    return;
  }
  const win = new BrowserWindow({
    width: 620, height: 700, minWidth: 460, minHeight: 520,
    title: 'OpenAI API 费用与用量', titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 14 }, backgroundColor: '#F5F7FB', show: false,
    webPreferences: {
      preload: path.join(__dirname, 'api-usage-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false, devTools: !app.isPackaged
    }
  });
  apiUsageWindow = win;
  positionFunctionWindow(win);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.on('show',()=>syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })));
  win.on('hide',()=>syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })));
  win.on('closed', () => { if (apiUsageWindow === win) apiUsageWindow = null; syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); });
  win.once('ready-to-show', () => {
    if (!isQuitting && !win.isDestroyed() && !screenLocked) { positionFunctionWindow(win); win.show(); }
  });
  void win.loadFile(path.join(__dirname, 'api-usage.html')).catch(error => writeError('API 费用面板', error));
}

function fromAboutWindow(event, requireVisible = false) {
  return Boolean(!isQuitting && !screenLocked && aboutWindow && !aboutWindow.isDestroyed() &&
    (!requireVisible || aboutWindow.isVisible()) && event.sender === aboutWindow.webContents);
}

function openAbout() {
  if (isQuitting || screenLocked) return;
  if (aboutWindow && !aboutWindow.isDestroyed()) {
    if (aboutReady) {
      if (!aboutWindow.isVisible()) positionFunctionWindow(aboutWindow);
      aboutWindow.show(); aboutWindow.focus();
    }
    return aboutWindow;
  }
  const win = new BrowserWindow({
    width: 360, height: 512, resizable: false, maximizable: false, fullscreenable: false,
    title: '关于球球', titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 14 },
    backgroundColor: '#EDF4FF', show: false,
    webPreferences: { preload: path.join(__dirname, 'about-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false, devTools: !app.isPackaged }
  });
  aboutWindow = win;
  positionFunctionWindow(win);
  aboutReady = false;
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.on('closed', () => { if (aboutWindow === win) { aboutWindow = null; aboutReady = false; } });
  win.once('ready-to-show', () => {
    if (aboutWindow !== win || win.isDestroyed()) return;
    aboutReady = true;
    if (!isQuitting && !screenLocked) { positionFunctionWindow(win); win.show(); win.focus(); }
  });
  void win.loadFile(path.join(__dirname, 'about.html')).catch(error => {
    writeError('关于球球', error);
    if (!win.isDestroyed()) win.destroy();
  });
  return win;
}

async function storeConnectionState() {
  const state = await storeRuntime.getState();
  const onboarding=storeEnableFlow?.getState();
  const providerChats=Object.fromEntries(STORE_PROVIDERS.map(provider=>{const source=chat?.getSourceState?.(provider);return[provider,source?{connection:source.connection,modelsStatus:source.modelsStatus,accountMismatch:source.accountMismatch===true,busy:source.busy===true,error:source.error,modelsError:source.modelsError}:null];}));
  if(onboarding)for(const provider of STORE_PROVIDERS)if(onboarding[provider]&&onboarding[provider].status!=='working'&&storeChatReady(provider)){onboarding[provider]={...onboarding[provider],status:'ready',chat:{status:'ready',message:'聊天已连接。'}};}
  return { ...state, onboarding, providerChats, codexSnapshot: codexCompanion?.getSnapshot(), zcodeSnapshot: zcodeLink?.getSnapshot?.(),
    chat: chat ? { source: chat.getState().source, connection: chat.getState().connection, modelsStatus: chat.getState().modelsStatus, modelsError: chat.getState().modelsError, busy: chat.getState().busy, error: chat.getState().error } : null };
}
function notifyStoreConnections() {
  if(IS_STORE_BUILD&&workbuddyDetails)workbuddyDetails.update(workBuddyDetailsState());
  if (storeConnectionsWindow && !storeConnectionsWindow.isDestroyed()) storeConnectionsWindow.webContents.send('pet:store-connections-changed');
}
function openStoreConnections(provider) {
  if (!IS_STORE_BUILD || !storeRuntime || isQuitting || screenLocked) return null;
  if (FIRST_RELEASE) return openGlobalSettings(provider === 'zcode' ? '/zcode-menu' : provider === 'workbuddy' ? 'workbuddy-chat-authorization' : '/codex-menu');
  if (storeConnectionsWindow && !storeConnectionsWindow.isDestroyed()) { storeConnectionsWindow.show(); storeConnectionsWindow.focus(); if(['codex','zcode','workbuddy'].includes(provider))storeConnectionsWindow.webContents.send('pet:store-focus-provider',provider); return storeConnectionsWindow; }
  const win = new BrowserWindow({ width: 840, height: 880, minWidth: 640, minHeight: 560,
    title: '球球 · 工具连接', show: false, backgroundColor: '#EDF4FC',
    webPreferences: { preload: path.join(__dirname, 'store-connections-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: !app.isPackaged || IS_SMOKE_TEST } });
  storeConnectionsWindow = win;
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.once('ready-to-show', () => { if (!win.isDestroyed()) { win.show(); win.focus(); if(['codex','zcode','workbuddy'].includes(provider))win.webContents.send('pet:store-focus-provider',provider); } });
  win.on('closed', () => { if (storeConnectionsWindow === win){storeConnectionsWindow = null;for(const provider of ['zcode','workbuddy'])void storeRuntime.cancelPluginInstallation(provider);} });
  void win.loadFile(path.join(__dirname, STORE_CONNECTIONS_PAGE));
  return win;
}
function registerStoreConnections() {
  ipcMain.handle('pet:store-connections-command', async (event, action, payload) => {
    if (!IS_STORE_BUILD || FIRST_RELEASE || !storeRuntime || isQuitting || screenLocked || !storeConnectionsWindow || storeConnectionsWindow.isDestroyed() ||
      event.sender !== storeConnectionsWindow.webContents || event.senderFrame !== event.sender.mainFrame ||
      event.sender.getURL() !== pathToFileURL(path.join(__dirname, STORE_CONNECTIONS_PAGE)).href) return { ok: false };
    try {
      let message = '连接状态已更新';
      if (action === 'enable-provider') {
        await storeEnableFlow.enable(payload?.provider,{restoreData:payload?.capability!=='chat',beforeConnect:async()=>{if(chat?.getState().busy)throw Object.assign(new Error('BUSY'),{code:'BUSY'});if(payload?.provider==='zcode'&&payload?.accountSource)await storeRuntime.setZcodeAccountSource(payload.accountSource);await storeRuntime.setChatEnabled(payload?.provider,true);}});
        message=storeEnableFlow.getState()[payload?.provider]?.message||'已检查连接。';
      } else if(action==='enable-provider-data'){
        if(payload?.capability==='chat'&&payload?.provider==='zcode'){
          const result=await storeEnableFlow.enableModelDirectory('zcode');
          if(result?.status==='stored')await storeEnableFlow.enable('zcode',{restoreData:false});
        }else{
          await storeEnableFlow.enableData(payload?.provider);
          if(payload?.capability!=='data'&&payload?.provider==='zcode'&&storeEnableFlow.getState().zcode.data.status==='ready'&&storeEnableFlow.getState().zcode.chat.status==='needs-data-authorization')await storeEnableFlow.enable('zcode');
        }
        message=FIRST_RELEASE?'任务目录授权已按实际结果更新；已连接的额度与聊天保持。':payload?.capability==='chat'?'聊天模型配置目录访问已按实际结果更新，额度与任务保持原设置。':'原工具数据授权已按实际结果更新，聊天登录保持。';
      } else if(action==='revoke-provider'){
        if(['codex','zcode','workbuddy'].includes(payload?.provider))storeChatDataConsent().revoke(payload.provider);await storeEnableFlow.disable(payload?.provider);message='已停用并撤销本地数据授权及聊天数据同意。';
      } else if(action==='revoke-chat-data-consent'){
        if(!['codex','zcode','workbuddy'].includes(payload?.provider))return{ok:false};
        storeChatDataConsent().revoke(payload.provider);message=FIRST_RELEASE?'聊天数据同意已撤销；下次聊天发送前会重新询问，不会自动发送。':'AI 数据同意已撤销；下次聊天发送或便签智能整理前会重新询问，不会自动发送。';
      } else if(action==='open-provider-chat'){
        if(!['codex','zcode','workbuddy'].includes(payload?.provider))return{ok:false};
        if(!storeChatReady(payload.provider)&&!['ready','needs-model','needs-new-chat'].includes(storeEnableFlow.getState()[payload.provider]?.chat.status))return{ok:false,message:'请先启用授权并完成连接。'};
        const selected=await chat.selectSource(payload.provider);if(selected?.accepted===false)return{ok:false,message:selected.error||'请先等待当前回复结束，再切换聊天工具。',state:await storeConnectionState()};openChat();
      } else if (action === 'refresh-codex') {
        await storeRuntime.readManagedCodexQuota();
        if(codexCompanion)await codexCompanion.refresh();
        message='Codex 同账号额度已刷新。';
      } else if (action === 'authorize-codex') {
        const result = await storeRuntime.authorize('codex');
        if (result.status !== 'stored') return { ok: true, message: '已取消，原授权保持。', state: await storeConnectionState() };
        if (!settings.codexEnabled) await setCodexEnabled(true); else await codexCompanion.refresh();
        message = 'Codex 目录已授权，额度与任务按实际读取结果更新。';
      } else if (action === 'authorize-zcode') {
        const result = await storeRuntime.authorize('zcode');
        if (result.status !== 'stored') return { ok: true, message: '已取消，原授权保持。', state: await storeConnectionState() };
        if (!zcodeLink.isEnabled()) await zcodeLink.setEnabled(true); else await zcodeLink.refresh?.();
        message = 'ZCode 目录已授权；缓存任务不等同实时执行状态。';
      } else if (action === 'revoke-codex' || action === 'revoke-zcode') {
        const provider = action === 'revoke-codex' ? 'codex' : 'zcode';
        if (provider === 'codex') await setCodexEnabled(false); else await zcodeLink.setEnabled(false);
        await storeRuntime.revoke(provider);
        message = '已撤销目录授权，停止对应数据读取。';
      } else if (action === 'import-codex-service') {
        if (chat?.getState().busy) return { ok: false, message: '请先等待或停止当前回复。' };
        const result = await storeRuntime.importCodexService();
        message = result.status === 'configured' ? '本机连接已导入；点击连接聊天验证服务。' : '已取消，原连接保持。';
      } else if (action === 'import-zcode-service') {
        if (chat?.getState().busy) return { ok: false, message: '请先等待或停止当前回复。' };
        const result = await storeRuntime.importZcodeService();
        message = result.status === 'configured' ? 'ZCode 实验连接已导入；仍需核对账号额度与厂商接入授权。' : '已取消，原连接保持。';
      } else if (action === 'connect-zcode') {
        if (!zcodeLink.isEnabled()) await zcodeLink.setEnabled(true);
        await chat.selectSource('zcode'); await chat.connect();
        message = chat.getState().connection === 'ready' && chat.getState().modelsStatus === 'ready' ? 'ZCode 模型列表已读取；实际回复仍需验证。' : 'ZCode 尚未连通，请检查原账号额度与连接状态。';
      } else if (action === 'connect-codex') {
        await chat.selectSource('codex'); await chat.connect();
        message = chat.getState().connection === 'ready' && chat.getState().modelsStatus === 'ready' ? 'Codex 聊天已连接，模型列表已读取。' : '聊天尚未连接，请查看错误信息。';
      } else if (action === 'open-chat') openChat();
      else if (action === 'workbuddy-login') { await setWorkBuddyEnabled(true,{openLogin:false}); if (storeRuntime.workbuddy.getState().loginVisible !== true) await storeRuntime.workbuddy.openLogin(); message = '请在官网窗口本人完成登录，再刷新积分。'; }
      else if (action === 'refresh-workbuddy') { await workbuddyQuota.refresh(); await workbuddyUsage?.refresh(); message = storeRuntime.workbuddy.getState().status === 'connected' ? '网站积分汇总已读取；未提供的分类保持未知。' : '尚未读取积分，请检查官网登录状态。'; }
      else if(action==='prepare-workbuddy-desktop-events'){
        if(storeRuntime.desktopIntegration.getState().enabled)return{ok:true,message:'本机任务同步已授权。首次安装请继续在WorkBuddy确认；已安装无需重复操作。',state:await storeConnectionState()};
        const consent=await dialog.showMessageBox(storeConnectionsWindow,{type:'question',title:'启用原 WorkBuddy 元数据事件',message:'允许本机 WorkBuddy 插件临时过滤 Hook 输入吗？',detail:'输入可能包含提示词和上次回复。已审查的过滤脚本仅在本机有限内存提取会话标识和阶段，不保存或发送正文、路径或凭据。球球只接收元数据；Stop 不等于任务最终完成。还需在 WorkBuddy 官方插件页面安装启用。',buttons:['暂不开启','同意，仅传元数据'],defaultId:0,cancelId:0});
        if(consent.response!==1)return{ok:true,message:'未启用原桌面事件。',state:await storeConnectionState()};
        await storeRuntime.desktopIntegration.prepare();message='本机元数据接收器与插件包已准备，请在WorkBuddy插件页审阅安装。';
      }
      else if(action==='cancel-provider-plugin'){if(!['zcode','workbuddy'].includes(payload?.provider))return{ok:false};await storeRuntime.cancelPluginInstallation(payload?.provider);message='已取消本次安装，原有其他连接保持。';}
      else if(action==='install-provider-plugin'){
        const provider=payload?.provider;if(!['zcode','workbuddy'].includes(provider))return{ok:false,message:'该工具不需要安装任务插件。'};const policy=storeRuntime.getPluginInstallationPolicy?.();if(policy?.allowed===false&&policy?.pairingAllowed!==true)return{ok:false,message:policy.message,state:await storeConnectionState()};
        const origin=storeConnectionsWindow;const active=()=>!isQuitting&&!screenLocked&&origin===storeConnectionsWindow&&!origin.isDestroyed()&&event.sender===origin.webContents&&event.senderFrame===event.sender.mainFrame&&event.sender.getURL()===pathToFileURL(path.join(__dirname,STORE_CONNECTIONS_PAGE)).href;
        const permission=await storeRuntime.getPluginAuthorizationStatus(provider);if(!active())return{ok:false,message:'安装窗口已关闭，未开始安装。'};
        if(permission.status!=='stored'){
          const pairingOnly=policy?.allowed===false&&policy?.pairingAllowed===true;
          const consent=await dialog.showMessageBox(storeConnectionsWindow,{type:'question',title:pairingOnly?'连接已有球球任务插件':'安装球球任务同步插件',message:pairingOnly?'允许球球更新已安装任务插件的本机连接信息吗？':'允许球球为 '+(provider==='zcode'?'ZCode':'WorkBuddy')+' 安装并启用任务同步插件吗？',detail:pairingOnly?'只更新已安装球球插件的本机接收地址与随机授权口令，不写插件代码、不改市场或启用设置。原软件需先结束任务并退出；已有目录授权经你同意后复用，不读取聊天正文或账号凭据，不发送模型消息。':'球球会在你授权的原工具目录安装自己的插件，更新相应市场记录、安装记录和插件启用设置。其他配置原样保留；不读取独立登录凭据文件，不上传配置，不发送模型消息。插件临时过滤Hook输入，只向球球发送会话标识和阶段，不传正文。'+(provider==='zcode'?'ZCode官方Hook本身可能生成临时对话文件，球球插件不读取；停止事件不能证明最终完成。':'主回复结束不代表后台任务全部完成。')+'已有目录授权会在你确认新用途后复用；没有授权时仅需在预定位的系统窗口点允许安装。如果原软件正在运行，请先完成任务，再切到原软件按⌘Q退出；球球会自动等待，安装成功后请求重新打开；不会强行退出原软件。',buttons:['暂不处理',pairingOnly?'同意，连接已有插件':'同意，自动安装'],defaultId:0,cancelId:0});
          if(!active())return{ok:false,message:'安装窗口已关闭，未开始安装。'};
          if(consent.response!==1)return{ok:true,message:'未安装插件，已可用的聊天和额度保持。',state:await storeConnectionState()};
        }
        if(!active())return{ok:false,message:'安装窗口已关闭，未开始安装。'};
        const result=await storeRuntime.installProviderPlugin(provider,{approved:true});message=result?.status==='cancelled'?'已取消目录授权，其他能力保持。':result?.message||'插件安装结果已更新；下一次在原工具正常使用时自动确认事件，不需要操作终端。';
      }
      else if(action==='prepare-zcode-desktop-events'){
        if(storeRuntime.zcodeDesktopIntegration.getState().enabled)return{ok:true,message:'ZCode任务事件已授权；已安装无需重复安装，状态等待新事件。',state:await storeConnectionState()};
        const consent=await dialog.showMessageBox(storeConnectionsWindow,{type:'question',title:'启用原 ZCode 任务事件',message:'允许本机 ZCode 插件过滤任务事件吗？',detail:'插件临时接触可能包含提示词的Hook输入，仅在有限本机内存提取会话标识、轮次和阶段，不保存或发送正文、路径或凭据。ZCode官方Hook机制本身可能生成临时对话文件；球球插件不读取这些文件。停止事件不能确认任务成功。还需在ZCode内安装启用插件。',buttons:['暂不开启','同意，仅传元数据'],defaultId:0,cancelId:0});
        if(consent.response!==1)return{ok:true,message:'未启用ZCode任务事件，其他能力保持。',state:await storeConnectionState()};
        await storeRuntime.zcodeDesktopIntegration.prepare();message='ZCode任务事件接收与安装文件已准备，请继续在ZCode确认安装。';
      }
      else if(action==='show-zcode-plugin'){shell.showItemInFolder(storeRuntime.zcodeDesktopIntegration.getMarketplaceDirectory());message='已定位ZCode本机插件安装目录。';}
      else if(action==='stop-zcode-desktop-events'){await storeRuntime.zcodeDesktopIntegration.revoke();message='已停止接收ZCode事件；原工具内可停用或卸载球球插件。';}
      else if(action==='stop-workbuddy-desktop-events'){await storeRuntime.desktopIntegration.revoke();message='已停止接收并撤销本机连接。要停止源端过滤，请在WorkBuddy中停用或卸载球球插件。';}
      else if(action==='show-workbuddy-plugin'){shell.showItemInFolder(storeRuntime.desktopIntegration.getMarketplaceDirectory());message='已定位本机插件市场目录。';}
      else if (action === 'authorize-workbuddy-desktop') {const existing=await storeRuntime.access.getStatus('workbuddy');const result=existing.status==='stored'?existing:await storeRuntime.authorize('workbuddy');if(result.status==='stored')await storeRuntime.probeWorkbuddyDesktop();message='仅核对桌面缓存分区；选择范围后才读取标题，账号归属与实时状态仍未核实。';}
      else if (action === 'read-workbuddy-desktop') {await storeRuntime.readWorkbuddyDesktop(payload?.partitionId);message='已按所选历史缓存范围读取最近记录，不表示当前账号的实时任务。';}
      else if (action === 'revoke-workbuddy-desktop') {await storeRuntime.revoke('workbuddy');message='已撤销桌面任务缓存目录授权，网站与CLI连接保留。';}
      else if (action === 'import-workbuddy-cli') {const imported=await storeRuntime.importWorkbuddyCliService();message=imported.status==='configured'?'个人账号 CLI 连接已导入，请刷新状态或开始专用聊天。':'已取消。';}
      else if (action === 'refresh-workbuddy-cli') {await storeRuntime.workbuddyCli.refresh();message='已按实际返回更新专用 CLI 会话与任务；不代表原桌面任务。';}
      else if (action === 'connect-workbuddy-cli') {await storeRuntime.workbuddyCli.connect();message=storeRuntime.workbuddyCli.getState().connected?'专用 CLI 会话已创建；实际回复待验证。':'CLI 会话尚未连接，请查看具体状态。';}
      else if (action === 'send-workbuddy-cli') {const sent=await storeChatSendWithConsent({event,provider:'workbuddy',content:payload?.content,tools:true,send:()=>storeRuntime.workbuddyCli.send(payload?.content)});if(sent?.accepted===false)return{ok:false,message:sent.error,state:await storeConnectionState()};message=storeRuntime.workbuddyCli.getState().sendOutcome==='complete'?'WorkBuddy 已完成本次回复。':'本次回复尚未确认，请查看状态。';}
      else if (action === 'cancel-workbuddy-cli') {await storeRuntime.workbuddyCli.cancel();message='已请求停止本次 CLI 回复，实际状态以返回为准。';}
      else if (action === 'review-workbuddy-cli-unknown') {storeRuntime.workbuddyCli.confirmUnknownReviewed();message='已记录你核对本次 CLI 会话，解除发送锁定。';}
      else if (action === 'configure-workbuddy-official') { storeRuntime.workbuddyOfficial.configure(payload?.baseUrl); message='服务地址已配置，请开始开放平台授权。'; }
      else if (action === 'authorize-workbuddy-official') { await storeRuntime.workbuddyOfficial.beginAuthorization(); message='请在官方授权页核对应用与权限，完成后刷新任务状态。'; }
      else if (action === 'refresh-workbuddy-official') { await storeRuntime.workbuddyOfficial.refresh(); message='开放平台连接与云端任务已按实际结果更新。'; }
      else if (action === 'send-workbuddy-assistant') { const sent=await storeChatSendWithConsent({event,provider:'workbuddy',content:payload?.content,tools:true,official:true,send:()=>storeRuntime.workbuddyOfficial.send(payload?.content)});if(sent?.accepted===false)return{ok:false,message:sent.error,state:await storeConnectionState()}; message=storeRuntime.workbuddyOfficial.getState().sendOutcome==='accepted'?'WorkBuddy 已接收消息；回复与完成状态待核验。':'本次发送未确认，请查看状态。'; }
      else if (action === 'read-workbuddy-assistant') { await storeRuntime.workbuddyOfficial.refreshMessages(); message='仅查询本次消息之后的共享助理消息，不能保证均属球球。'; }
      else if (action === 'disconnect-workbuddy-official') { await storeRuntime.workbuddyOfficial.disconnect(); message='已解除本服务连接；不等同平台侧撤销全部授权。'; }
      else if (action === 'review-workbuddy-unknown') { storeRuntime.workbuddyOfficial.confirmUnknownReviewed(); message='已记录你在原 WorkBuddy 的核对，解除发送锁定。'; }
      else if (action === 'refresh-zcode') { await zcodeLink.refresh?.(); message = '已刷新 ZCode 授权数据。'; }
      else if (action==='refresh-status') {if(storeRuntime.isChatEnabled('codex')){await storeRuntime.readManagedCodexQuota().catch(()=>{});if(FIRST_RELEASE)await codexCompanion?.refresh();}}
      else if (!['status'].includes(action)) return { ok: false };
      return { ok: true, message, state: await storeConnectionState() };
    } catch (error) {
      if(action==='install-provider-plugin'&&['zcode','workbuddy'].includes(payload?.provider)){const state=await storeConnectionState().catch(()=>null);return{ok:false,state,message:error?.code==='HOST_NOT_INSTALLED'?'请先安装对应的原AI工具；球球聊天不受影响。':error?.code==='HOST_STATUS_UNAVAILABLE'?'暂时无法确认原工具是否退出，尚未安装插件。':error?.code==='HOST_WAIT_TIMEOUT'?'等待原工具退出已超时，退出后可继续安装。':error?.code==='CANCELLED'?'已取消插件安装，其他连接保持。':state?.pluginInstallations?.[payload.provider]?.message||'插件安装未完成，已有聊天和额度保持。'};}
      const text = { DIRECTORY_ACCESS_REQUIRED: '请先选择并授权工具的数据目录。', INVALID_PAIRING_FILE: '连接文件无效，请选择当前本机服务生成的配对文件。',
        INVALID_ENDPOINT: '仅支持本机服务连接。', MISSING: '请先导入已运行的 Codex 本机服务连接。', UNSAFE_CONFIG: '当前本机服务未满足只聊天配置，请使用球球专用服务配置。',
        LOGIN_REQUIRED: '登录已失效，请在对应工具中重新登录。', UNAUTHENTICATED: 'Codex 登录尚不可用。', TIMEOUT: '连接超时，请稍后重试启用。', BUSY:'正在处理连接，请稍候。', INVALID_PROVIDER:'不支持该工具。' }[error?.code] || '本次连接未完成，请检查授权与本机服务状态。';
      return { ok: false, message: text, state: await storeConnectionState().catch(() => null) };
    }
  });
}

function fromCodexConsentWindow(event) {
  return Boolean(!isQuitting && !screenLocked && codexConsentRequest?.ready && codexConsentWindow &&
    !codexConsentWindow.isDestroyed() && codexConsentWindow.isVisible() && event.sender === codexConsentWindow.webContents);
}

function finishCodexConsent(accepted = false) {
  const request = codexConsentRequest;
  if (!request) return false;
  codexConsentRequest = null;
  if (codexConsentWindow === request.win) codexConsentWindow = null;
  clearTimeout(request.timer);
  request.resolve(accepted === true);
  try { if (!request.win.isDestroyed()) request.win.destroy(); } catch (_) { /* The request is already invalidated. */ }
  return true;
}

function codexConsentInfo() {
  return { appearance: effectiveCustomization(settings.customization).appearance,
    codexPet: codexPetDescriptor(settings.customization.appearance) };
}

function requestCodexConsent() {
  if(FIRST_RELEASE){if(storeRuntime?.isChatEnabled('codex')&&storeChatReady('codex'))return Promise.resolve(true);openStoreConnections('codex');return Promise.resolve(false);}
  if (IS_STORE_BUILD) return storeRuntime.ensureAuthorized('codex');
  if (isQuitting || screenLocked || codexConsentRequest) return Promise.resolve(false);
  const win = new BrowserWindow({
    width: 460, height: 656, resizable: false, maximizable: false, fullscreenable: false,
    title: '开启 Codex 联动', titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 14 },
    backgroundColor: getNotesAppearance() === 'dark' ? '#242838' : '#EDF4FF', show: false,
    webPreferences: { preload: path.join(__dirname, 'codex-consent-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false, devTools: !app.isPackaged }
  });
  let resolve;
  const result = new Promise(done => { resolve = done; });
  const request = { win, resolve, ready: false, timer: null };
  codexConsentWindow = win;
  codexConsentRequest = request;
  const cancel = () => { if (codexConsentRequest === request) finishCodexConsent(false); };
  request.timer = setTimeout(cancel, 30000);
  try {
    positionFunctionWindow(win);
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', event => event.preventDefault());
    win.webContents.on('will-attach-webview', event => event.preventDefault());
    win.webContents.on('did-fail-load', cancel);
    win.webContents.on('render-process-gone', cancel);
    win.on('closed', cancel);
    win.on('hide', cancel);
    win.once('ready-to-show', () => {
      if (codexConsentRequest !== request || win.isDestroyed()) return;
      if (isQuitting || screenLocked) { cancel(); return; }
      try {
        clearTimeout(request.timer); request.timer = null; request.ready = true;
        positionFunctionWindow(win); win.show(); win.focus();
        win.webContents.send('pet:codex-consent-info', codexConsentInfo());
      } catch (_) { cancel(); }
    });
    void win.loadFile(path.join(__dirname, 'codex-consent.html')).catch(cancel);
  }
  catch (_) { cancel(); }
  return result;
}

function setAboutUpdate(state) {
  aboutUpdateState = state;
  if (aboutWindow && !aboutWindow.isDestroyed()) aboutWindow.webContents.send('pet:about-update-state', state);
}

function aboutReleaseState(result) {
  if (IS_APP_STORE_BUILD) return { state: 'ready', currentVersion: result.currentVersion,
    latestVersion: result.latestVersion, hasUpdate: result.hasUpdate, downloadAvailable: false };
  const fallbacks = getDownloadFallbacks(result);
  return { state: 'ready', currentVersion: result.currentVersion, latestVersion: result.latestVersion,
    hasUpdate: result.hasUpdate, downloadAvailable: Boolean(result.installer), downloadMessage: result.downloadMessage,
    browserDownloadAvailable: Boolean(fallbacks.browser), domesticDownloadAvailable: Boolean(fallbacks.domestic),
    ...(aboutUpdateState.latestVersion === result.latestVersion && aboutUpdateState.download
      ? { download: aboutUpdateState.download } : {}) };
}

function activeChat() { return chat; }

// The sending boundary checks the consent scope recorded by the active release.
let chatDataConsent = null;
function storeChatDataConsent() {
  if (!chatDataConsent) {
    const { createChatDataConsent, createChatDataConsentStore } = require('./lib/chat-data-consent');
    chatDataConsent = createChatDataConsent({ store: createChatDataConsentStore(path.join(app.getPath('userData'), 'chat-data-consent.json')), request: async () => false });
  }
  return chatDataConsent;
}
async function storeChatSendWithConsent({ event, provider, content, tools = false, official = false, send }) {
  if (!IS_STORE_BUILD) return send();
  const owner = tools ? storeConnectionsWindow : chatWindow?.getWindow();
  const controller = activeChat();
  const owns = () => !isQuitting && !screenLocked && owner && !owner.isDestroyed() && owner.isVisible() &&
    event.sender === owner.webContents && event.senderFrame === event.sender.mainFrame &&
    event.sender.getURL() === pathToFileURL(path.join(__dirname, tools ? 'store-connections.html' : 'chat.html')).href &&
    (!FIRST_RELEASE || (!tools && (provider === 'codex' && storeRuntime.isChatEnabled('codex') ||
      provider === 'workbuddy' && workbuddyChatConnection?.getState().authorized === true ||
      provider === 'zcode' && zcodeChatConnection?.getState().authorized === true))) &&
    (tools || chatWindow?.getWindow() === owner && !chatProviderChanging && activeChat() === controller && controller?.getState().source === provider);
  if (typeof content !== 'string' || !content.trim() || content.length > (tools ? 8000 : 2000) || content.includes('\0')) return { accepted: false, error: '请输入有效消息，消息未发送。' };
  const result = await storeChatDataConsent().run({ isCurrent: owns, requireExisting: FIRST_RELEASE,
    requestConsent: async info => owns() && (await dialog.showMessageBox(owner, info)).response === 1,
    getContext: async () => {
      let identity, state, channel, recipientOrigin, billing;
      if (tools && official) {
        state = storeRuntime.workbuddyOfficial.getState();
        if (!state.connected || state.busy) throw new Error('CONSENT_CONTEXT');
        identity = storeRuntime.workbuddyOfficial.getConsentIdentity();
        channel = 'workbuddy-shared-assistant'; recipientOrigin = new URL(state.baseUrl).origin;
        billing = '消息经球球任务服务转发给 WorkBuddy 官方共享助理，使用该账号积分；共享助理可能执行工具，审批需你本人在原软件处理。';
      } else {
        state = tools ? storeRuntime.workbuddyCli.getState() : controller.getState();
        identity = tools ? await storeRuntime.workbuddyCli.getConsentIdentity() : await controller.getConsentIdentity(provider, content);
        if (provider === 'codex') { channel = 'codex-official'; recipientOrigin = 'https://chatgpt.com'; billing = '使用球球内独立登录的 Codex 账号额度；可能与原工具读取额度的账号不同。'; }
        else if (provider === 'workbuddy') { channel = 'workbuddy-dedicated'; recipientOrigin = 'https://www.codebuddy.cn'; billing = '使用球球内登录的 WorkBuddy / CodeBuddy 官方账号积分；这是球球专用会话，不接管原桌面聊天。'; }
        else {
          channel = storeRuntime.getZcodeAccountSource(); recipientOrigin = identity.recipientOrigin;
          if (!recipientOrigin) throw new Error('CONSENT_RECIPIENT_UNVERIFIED');
          billing = channel === 'configured-custom' ? '使用你选择的已有自定义模型，按原 API 计费，不自动切换到官方套餐。' : '使用你选择的 ZCode 官方套餐额度，不自动切换到自定义 API 计费。';
        }
      }
      const conversation = require('node:crypto').createHash('sha256').update(JSON.stringify([state.activeChatId || null, state.anchorMessageId || null, state.messages || []])).digest('hex');
      const scope = FIRST_RELEASE
        ? (provider === 'zcode' ? require('./lib/chat-data-consent').zcodeLinkContext(identity.accountKey, identity.recipientOrigin)
          : provider === 'workbuddy' ? require('./lib/chat-data-consent').workbuddyLinkContext(identity.accountKey)
          : require('./lib/chat-data-consent').codexLinkContext(identity.accountKey))
        : { provider, channel, recipientOrigin, billing, accountKey: identity.accountKey };
      return { ...scope, conversationKey: identity.conversationKey, revision: [identity.revision, conversation] };
    }, send });
  if (result?.needsLinkConsent && owns()) openGlobalSettings(provider === 'zcode' ? '/zcode-menu' : provider === 'workbuddy' ? 'workbuddy-chat-authorization' : 'codex-reconnect');
  return result;
}


function requestStoreNotesConsent({win,noteId,contentRevision,getAccountIdentity,isCurrent,send}) {
  const current=()=>!isQuitting&&!screenLocked&&win&&!win.isDestroyed()&&win.isVisible()&&isCurrent();
  return storeChatDataConsent().run({isCurrent:current,requestConsent:async info=>current()&&(await dialog.showMessageBox(win,info)).response===1,
    getContext:async()=>({provider:'codex',channel:'notes-organize',recipientOrigin:'https://chatgpt.com',
      billing:'使用球球内独立登录的 Codex 账号，可能消耗套餐额度，相关计费以该账号套餐为准。',
      accountKey:(await getAccountIdentity()).accountKey,conversationKey:noteId,revision:contentRevision}),send});
}

function storeChatReady(provider){const state=chat?.getSourceState?.(provider);return Boolean(state?.connection==='ready'&&!state.accountMismatch&&['ready','provider-managed'].includes(state.modelsStatus));}
function currentWorkBuddyAccountKey() {
  const state = workbuddyQuota?.getState({ includeHistory: false });
  if (!workbuddyQuotaConnection?.getState().connected || !state?.enabled) return null;
  if (['ACCOUNT_CHANGED', 'LOGIN_REQUIRED', 'DIRECTORY_ACCESS_REQUIRED'].includes(state.errorCode)) return null;
  // A local account check can finish before the independent first balance query.
  // A later successful balance response is authoritative for account changes.
  if (!state.busy && !state.error && !state.stale && state.accountKey) return (workbuddyVerifiedAccountKey = state.accountKey);
  return workbuddyVerifiedAccountKey || state.accountKey || null;
}
async function completeStoreWorkBuddyConnection(signal) {
  const connected = await workbuddyQuotaConnection.connect(signal, { tasksEnabled: settings.workbuddyTasksEnabled !== false });
  if (signal.aborted || !connected.connected) return connected;
  let granted = false;
  try {
    const identity = await workbuddyRun('account-check', {}, { signal });
    if (signal.aborted) return { status: 'cancelled' };
    workbuddyVerifiedAccountKey = identity.accountKey;
    const result = await workbuddyChatConnection.enable();
    if (!result.authorized) return result;
    await workbuddyRun('account-check', { expectedAccountKey: identity.accountKey }, { signal });
    if (signal.aborted || workbuddyChatConnection.getAuthorizedAccountKey() !== identity.accountKey) return { status: 'cancelled' };
    storeChatDataConsent().grantWorkBuddyLink(identity.accountKey);
    granted = true;
    let message;
    try { await chat.connectSource('workbuddy'); }
    catch { message = '已连接，聊天模型暂未读取成功，可在聊天中重试。'; }
    const deferred = [];
    if (!signal.aborted && workbuddyChatConnection.getAuthorizedAccountKey() === identity.accountKey && settings.workbuddyTasksEnabled !== false && workbuddyQuotaConnection.getState().tasks?.authorized !== true) {
      try {
        const task = await workbuddyQuotaConnection.authorizeTasks(signal);
        if (task.status === 'cancelled') settings = saveSettings(settingsFile, { ...settings, workbuddyTasksEnabled: false });
        if (!['stored','ready','authorized'].includes(task.status)) deferred.push('任务同步');
      } catch { deferred.push('任务同步'); }
    }
    if (!signal.aborted && workbuddyChatConnection.getAuthorizedAccountKey() === identity.accountKey && settings.workbuddyNotificationsEnabled !== false) {
      try {
        const reminder = await workbuddyNotifications.enable(signal);
        if (reminder.status === 'cancelled') settings = saveSettings(settingsFile, { ...settings, workbuddyNotificationsEnabled: false });
        if (reminder.status !== 'ready') deferred.push('动画提醒');
      } catch { deferred.push('动画提醒'); }
    }
    if (deferred.length) message = (message ? message + ' ' : '已连接；') + deferred.join('、') + '未完成，可稍后单独开启。';
    return { ...result, ...(deferred.length ? { status: 'partial' } : {}), ...(message ? { message } : {}) };
  } finally {
    if (!granted || signal.aborted) {
      workbuddyVerifiedAccountKey = null;
      await Promise.allSettled([Promise.resolve().then(() => storeChatDataConsent().revoke('workbuddy')),
        workbuddyChatConnection.disable()]);
    }
  }
}
async function completeStoreZcodeConnection(signal) {
  const connected = await zcodeQuotaConnection.connect(signal, { tasksEnabled: settings.zcodeTasksEnabled !== false });
  if (signal.aborted || !connected.connected) return connected;
  let granted = false;
  try {
    const identity = await zcodeRun('account-check', {}, { signal });
    if (signal.aborted || identity.accountKey !== zcodeQuotaConnection.getAccountKey()) return { status: 'cancelled' };
    const result = await zcodeChatConnection.enable();
    if (!result.authorized) return result;
    await zcodeRun('account-check', { expectedAccountKey: identity.accountKey }, { signal });
    if (signal.aborted || zcodeChatConnection.getAuthorizedAccountKey() !== identity.accountKey) return { status: 'cancelled' };
    storeChatDataConsent().grantZcodeLink(identity.accountKey, identity.family);
    granted = true;
    let message;
    try { await chat.connectSource('zcode'); }
    catch { message = '已连接，聊天模型暂未读取成功，可在聊天中重试。'; }
    const deferred = [];
    if (!signal.aborted && zcodeChatConnection.getAuthorizedAccountKey() === identity.accountKey && settings.zcodeTasksEnabled !== false && zcodeQuotaConnection.getState().tasks?.authorized !== true) {
      try {
        const task = await zcodeQuotaConnection.authorizeTasks(signal);
        if (task.status === 'cancelled') settings = saveSettings(settingsFile, { ...settings, zcodeTasksEnabled: false });
        if (!['stored','ready','authorized'].includes(task.status)) deferred.push('本机任务');
      } catch { deferred.push('本机任务'); }
    }
    if (!signal.aborted && zcodeChatConnection.getAuthorizedAccountKey() === identity.accountKey && settings.zcodeNotificationsEnabled !== false) {
      try {
        const reminder = await zcodeNotifications.enable(signal);
        if (reminder.status === 'cancelled') settings = saveSettings(settingsFile, { ...settings, zcodeNotificationsEnabled: false });
        if (reminder.status !== 'ready') deferred.push('动画提醒');
      } catch { deferred.push('动画提醒'); }
    }
    if (deferred.length) message = (message ? message + ' ' : '已连接；') + deferred.join('、') + '未完成，可稍后单独开启。';
    return { ...result, ...(deferred.length ? { status: 'partial' } : {}), ...(message ? { message } : {}) };
  } finally {
    if (!granted || signal.aborted) await Promise.allSettled([
      Promise.resolve().then(() => storeChatDataConsent().revoke('zcode')), zcodeChatConnection.disable()
    ]);
  }
}
function syncWorkBuddyChatConnection() {
  if (!chat?.getSourceState) return;
  void selectDefaultStoreChatSource();
  notifyStoreConnections();
  if (!screenLocked) chatWindow?.update(chatSnapshot());
}
function selectDefaultStoreChatSource() {
  if (!FIRST_RELEASE || !chat || storeChatRestorePending > 0 || isQuitting) return Promise.resolve(false);
  if (storeChatDefaultFlight) return storeChatDefaultFlight;
  const state = chat.getState();
  if (state.busy || state.sourceChanging || state.connection === 'connecting') return Promise.resolve(false);
  const available = chatSnapshot(state).sources.filter(source => {
    if (!source.enabled || source.needsAuthorization) return false;
    const provider = chat.getSourceState(source.id);
    return !provider?.accountMismatch && provider?.connection !== 'error';
  }).map(source => source.id);
  const target = [settings.chatSource, state.source, 'codex', 'workbuddy', 'zcode'].find(source => available.includes(source));
  if (!target || target === state.source) return Promise.resolve(false);
  const pending = Promise.resolve().then(() => chat.selectSource(target)).then(result => result?.accepted === true).catch(() => false);
  storeChatDefaultFlight = pending;
  void pending.finally(() => { if (storeChatDefaultFlight === pending) storeChatDefaultFlight = null; });
  return pending;
}
function finishStoreChatRestore() {
  if (storeChatRestorePending > 0) storeChatRestorePending--;
  void selectDefaultStoreChatSource();
}
function chatSnapshot(state = activeChat()?.getState()) {
  const storeInfo=IS_STORE_BUILD ? {
    sources:STORE_PROVIDERS.map(id=>({id,label:id==='codex'?'Codex':id==='zcode'?'ZCode':'WorkBuddy',
      ...(FIRST_RELEASE ? { needsAuthorization: id === 'zcode' ? zcodeChatConnection?.getState().authorized !== true : id === 'workbuddy' ? workbuddyChatConnection?.getState().authorized !== true
        : !storeRuntime?.isChatEnabled(id) || storeEnableFlow?.getState()[id]?.chat.status === 'needs-data-authorization' } : {}),
      enabled: FIRST_RELEASE && id === 'zcode' ? zcodeChatConnection?.getState().authorized === true : FIRST_RELEASE && id === 'workbuddy' ? workbuddyChatConnection?.getState().authorized === true
        : storeChatReady(id)|| (id==='workbuddy'?storeRuntime?.workbuddyCli.getState().connected===true:
        ['ready','needs-new-chat'].includes(storeEnableFlow?.getState()[id]?.chat.status)||state?.source===id&&state?.connection==='ready'&&state?.modelsStatus==='ready')})),
    sourceNote:state?.source==='codex'?(FIRST_RELEASE?'聊天使用你在本机 Codex 登录的账号。':'额度与聊天使用球球内同一个 Codex 登录；原工具任务来自单独授权的目录。')
      : FIRST_RELEASE && state?.source === 'workbuddy' ? '使用本机 WorkBuddy 账号积分；聊天内容发送给 WorkBuddy 官方服务。' : state?.sourceNote||null,
    billingLabel:state?.source==='zcode'&&storeRuntime?.getZcodeAccountSource()==='configured-custom'?'使用 ZCode 已有自定义模型 · 按原 API 计费':null
  }:{};
  return {...state,...storeInfo,...(FIRST_RELEASE?{firstRelease:true}:{}),provider:state?.source||'codex',appUpdate:availableUpdate?{latestVersion:availableUpdate.latestVersion}:null};
}

async function showUpdateResult(result) {
  setAboutUpdate(aboutReleaseState(result));
  const win = openAbout();
  if (!win) return false;
  if (!win.isVisible()) await new Promise(resolve => {
    const done = () => { win.removeListener('ready-to-show', done); win.removeListener('closed', done); resolve(); };
    win.once('ready-to-show', done);
    win.once('closed', done);
  });
  return !isQuitting && !screenLocked && !win.isDestroyed() && win.isVisible();
}

function showUpdateBubble(result) {
  if (pomodoroQuiet || shortcutWindow?.isPresenting() || isQuitting || screenLocked || chatWindow?.isVisible() || presentationSuppressed() ||
    !petWindow || petWindow.isDestroyed() || !petWindow.isVisible() || dragState || hostMotion || bounceState) return false;
  const payload = dialogue?.offerUpdate(result.latestVersion, performance.now());
  return Boolean(payload && showBubble(payload));
}

function checkForUpdates(manual = false) {
  if (IS_ACCEPTANCE && !IS_SMOKE_TEST && (!IS_APP_STORE_BUILD || process.mas !== true)) {
    if (manual) { openAbout(); setAboutUpdate({ state: 'error', message: '独立验收版通过本次提供的安装包更新。' }); }
    return Promise.resolve();
  }
  if (downloadFlight) return downloadFlight;
  if (isQuitting || screenLocked || (!manual && settings?.autoUpdateCheck === false)) return Promise.resolve();
  if (updateCheck) {
    if (manual) { updateCheckManual = true; openAbout(); if (!lastUpdateResult) setAboutUpdate({ state: 'checking' }); }
    return updateCheck;
  }
  if (manual) { openAbout(); setAboutUpdate({ state: 'checking' }); }
  const cached = Date.now() - lastUpdateCheckAt < 60000 ? lastUpdateResult : null;
  if (!cached && Date.now() - lastUpdateCheckAt < 60000) {
    if (manual) setAboutUpdate({ state: 'error', message: '刚刚检查过更新，请稍等一分钟后再试。' });
    updateCheckManual = false;
    return Promise.resolve();
  }
  updateCheckManual = manual;
  if (!cached) { lastUpdateCheckAt = Date.now(); lastUpdateResult = null; }
  // shortcut: use macOS region for lookup until the actual App Store storefront is available.
  updateCheck = Promise.resolve().then(() => cached || (IS_APP_STORE_BUILD ? checkMacStoreRelease(app.getVersion(), app.getLocaleCountryCode()) : checkLatestRelease(app.getVersion(),
    IS_SMOKE_TEST && process.env.PET_SMOKE_CHAT_ONLY === '1'
      ? { get: require('./scripts/verify-chat-integration').getSmokeRelease } : undefined))).then(async result => {
    lastUpdateResult = result;
    if (isQuitting || screenLocked) return;
    availableUpdate = result.hasUpdate ? result : null;
    chatWindow?.update(chatSnapshot());
    if (updateCheckManual) await showUpdateResult(result);
    else if (settings.autoUpdateCheck !== false && result.hasUpdate &&
      settings.lastUpdateNotifiedVersion !== result.latestVersion) {
      const quiet = pomodoroQuiet || chatWindow?.isVisible();
      const handled = quiet ? !IS_APP_STORE_BUILD : showUpdateBubble(result) || await showUpdateResult(result);
      if (handled && settings.autoUpdateCheck !== false && !isQuitting) {
        settings.lastUpdateNotifiedVersion = result.latestVersion;
        persistSettings();
      }
    }
    if (IS_APP_STORE_BUILD && !result.hasUpdate && !updateCheckManual && aboutUpdateState.hasUpdate) {
      setAboutUpdate({ state: 'idle' });
    }
    if ((!IS_APP_STORE_BUILD || result.hasUpdate) && !isQuitting && !screenLocked && (aboutUpdateState.latestVersion !== result.latestVersion ||
      aboutUpdateState.hasUpdate !== result.hasUpdate)) {
      setAboutUpdate(aboutReleaseState(result));
    }
  }).catch(error => {
    if (IS_APP_STORE_BUILD && !isQuitting && !screenLocked && availableUpdate) {
      availableUpdate = null;
      chatWindow?.update(chatSnapshot());
      setAboutUpdate({ state: 'idle' });
    }
    if (updateCheckManual && !isQuitting && !screenLocked)
      setAboutUpdate({ state: 'error', message: IS_APP_STORE_BUILD && error?.publicMessage
        ? error.publicMessage : '暂时无法检查更新，请检查网络后重试。' });
  }).finally(() => {
    updateCheck = null; updateCheckManual = false;
    if (!isQuitting) {
      if (aboutUpdateState.state === 'checking') setAboutUpdate({ state: 'idle' });
      refreshTrayMenu();
    }
  });
  refreshTrayMenu();
  return updateCheck;
}

function scheduleUpdateCheck(delay = 30000) {
  if (IS_HYDRATION_DEV) return;
  if (IS_ACCEPTANCE && (!IS_APP_STORE_BUILD || process.mas !== true)) return;
  clearTimeout(updateTimer);
  updateTimer = null;
  if (isQuitting || !app.isPackaged || IS_SMOKE_TEST || settings?.autoUpdateCheck === false) return;
  updateTimer = setTimeout(() => {
    updateTimer = null;
    void checkForUpdates().finally(() => scheduleUpdateCheck(UPDATE_INTERVAL_MS));
  }, delay);
}

function setAutoUpdateCheck(value) {
  const previous = settings.autoUpdateCheck;
  settings.autoUpdateCheck = Boolean(value);
  try { persistSettings(); }
  catch (error) { settings.autoUpdateCheck = previous; writeError('保存更新提醒', error); }
  scheduleUpdateCheck();
  refreshTrayMenu();
}

function syncCustomizationVisibility() {
  const win = customizationWindow;
  if (!win || win.isDestroyed()) return;
  win.webContents.send('pet:customization-visible', !screenLocked && win.isVisible() && !win.isMinimized());
}

function cancelCustomizationPromotion() { customizationPromotion = null; }
function showCustomizationPromotion(win) {
  const request = customizationPromotion;
  if (!request || request.owner !== win || !request.ready || !customizationNativeReady.has(win) ||
      win.isDestroyed() || screenLocked || isQuitting) return;
  positionFunctionWindow(win); win.show(); win.focus(); syncCustomizationVisibility();
}
function requestCustomizationPromotion(win, created = false) {
  if (!customizationNativeReady.has(win)) customizationPromotionOnly.add(win);
  const request = { owner: win, token: randomUUID(), ready: false, created,
    hiddenWhenRequested: !win.isVisible() || win.isMinimized() };
  customizationPromotion = request;
  return request;
}
function openCustomization(options = {}) {
  if (isQuitting || screenLocked) return;
  if (customizationWindow && !customizationWindow.isDestroyed()) {
    if (options?.promotion === true) {
      const win = customizationWindow, request = requestCustomizationPromotion(win);
      const send = () => { if (customizationPromotion === request && !win.isDestroyed() && !screenLocked && !isQuitting) win.webContents.send('pet:promotion-open', request.token); };
      if (win.webContents.isLoading?.()) win.webContents.once('did-finish-load', send); else send();
      return;
    }
    cancelCustomizationPromotion();
    customizationPromotionOnly.delete(customizationWindow);
    positionFunctionWindow(customizationWindow);
    customizationWindow.show();
    customizationWindow.focus();
    syncCustomizationVisibility();
    return;
  }
  const win = new BrowserWindow({
    width: 960, height: 700, minWidth: 760, minHeight: 580, useContentSize: true,
    title: '定制球球', titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 14 },
    backgroundColor: settings?.codexQuotaAppearance === 'dark' ||
      settings?.codexQuotaAppearance === 'system' && nativeTheme.shouldUseDarkColors ? '#263D42' : '#E0F5ED', show: false,
    webPreferences: {
      preload: path.join(__dirname, 'customize-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false, devTools: !app.isPackaged
    }
  });
  const [outerWidth, outerHeight] = win.getSize();
  const [contentWidth, contentHeight] = win.getContentSize();
  win.setMinimumSize(760 + outerWidth - contentWidth, 580 + outerHeight - contentHeight);
  customizationWindow = win;
  const promotion = options?.promotion === true ? requestCustomizationPromotion(win, true) : null;
  const currentVisibilityNotification = event => customizationWindow === win && !win.isDestroyed() &&
    !(event === 'hide' && win.isVisible()) && !(event === 'minimize' && !win.isMinimized());
  for (const event of ['show', 'hide', 'minimize', 'restore']) win.on(event, () => {
    if (currentVisibilityNotification(event)) syncCustomizationVisibility();
  });
  for (const event of ['show', 'hide', 'minimize', 'restore']) win.on(event, () => {
    if (!currentVisibilityNotification(event)) return;
    customizationSession++;
    if (event === 'hide' || event === 'minimize') {
      const request = customizationPromotion;
      // macOS may deliver the previous hide after a new request has already
      // started from a hidden window. That notification cannot cancel the new ACK.
      if (request?.owner === win && !(request.hiddenWhenRequested && !request.ready)) cancelCustomizationPromotion();
    }
  });
  positionFunctionWindow(win);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  // Window load diagnostics are centralized in trackWindowErrors.
  win.on('closed', () => {
    if (customizationWindow !== win) return;
    cancelCustomizationPromotion(); customizationSession++;
    customizationWindow = null;
  });
  win.once('ready-to-show', () => {
    customizationNativeReady.add(win);
    if (customizationPromotion?.owner === win) showCustomizationPromotion(win);
    else if (!customizationPromotionOnly.has(win) && !isQuitting && !win.isDestroyed() && !screenLocked) { positionFunctionWindow(win); win.show(); }
    syncCustomizationVisibility();
  });
  if (promotion) win.webContents.once('did-finish-load', () => {
    if (customizationPromotion !== promotion || promotion.ready || typeof win.webContents.executeJavaScript !== 'function') return;
    void win.webContents.executeJavaScript("Boolean(document.getElementById('skin-promotion')?.open)").then(open => {
      if (customizationPromotion !== promotion || promotion.ready || win.isDestroyed()) return;
      if (open) { promotion.ready = true; showCustomizationPromotion(win); }
      else { cancelCustomizationPromotion(); win.destroy(); writeError('宣传详情', new Error('宣传详情未能打开')); }
    }).catch(error => { if (customizationPromotion === promotion && !promotion.ready) { cancelCustomizationPromotion(); if (!win.isDestroyed()) win.destroy(); writeError('宣传详情', error); } });
  });
  win.webContents.on('render-process-gone', () => { if (customizationPromotion?.owner === win) { cancelCustomizationPromotion(); if (!win.isDestroyed()) win.destroy(); } });
  void win.loadFile(path.join(__dirname, 'customize.html'), promotion ? { query: { promotion: '1', request: promotion.token } } : undefined).catch(error => {
    if (customizationPromotion?.owner === win) { cancelCustomizationPromotion(); if (!win.isDestroyed()) win.destroy(); }
    writeError('定制面板', error);
  });
}

function effectiveCustomization(value) {
  const customization = normalizeCustomization(value);
  return { ...customization,
    appearance: effectiveAppearance(customization.appearance) };
}

function importedPet(id) {
  const builtin = getBuiltinPet(id);
  if (builtin) return builtin;
  try { return {...codexPets.getImported(id),origin:'codex'}; } catch (_) {}
  try { return {...localPetStore.getImported(id),origin:'local'}; } catch (_) {}
  return {...codexPets.resolve(id),origin:'codex'};
}
function fromLocalPetWindow(event) { return fromCustomizationWindow(event)&&customizationWindow.isVisible()&&event.senderFrame===customizationWindow.webContents.mainFrame; }
function localPetImportIsCurrent() { const s=localPetImportSession;return Boolean(s&&!s.invalid&&customizationWindow===s.owner&&!s.owner.isDestroyed()&&s.owner.isVisible()&&s.owner.webContents.mainFrame===s.frame&&!screenLocked&&!isQuitting); }
function petSheetDescriptor(pet){return pet.version===3?{sheets:Object.fromEntries(Object.entries(pet.sheets).map(([id,sheet])=>[id,{rows:sheet.rows,...(sheet.frameWidth?{frameWidth:sheet.frameWidth}:{}),imageURL:pathToFileURL(sheet.path).href}]))}:{};}
function localPetDescriptor(pet) { return {id:pet.id,importedId:pet.importedId,name:pet.name,...(pet.actionLabels?{actionLabels:pet.actionLabels}:{}),...(pet.idleFacing ? { idleFacing: pet.idleFacing, edgeTuck: pet.edgeTuck, edgeTuckFraction: pet.edgeTuck === 'half' ? .5 : DIRECTIONAL_TUCK_FRACTION } : {}),...(pet.characterId?{characterId:pet.characterId}:{}),version:pet.version,rows:pet.rows,...petSheetDescriptor(pet),...(pet.frameMap?{frameMap:pet.frameMap}:{}),imageURL:pathToFileURL(pet.spritesheetPath).href,imported:true,origin:'local'}; }
function codexPetDescriptor(appearance) {
  if (appearance?.shape !== 'codex-pet' || !codexPets) return null;
  let pet;
  try { pet = importedPet(appearance.codexPetId); } catch (_) { return null; }
  return { id: pet.id, name: pet.name, ...(pet.actionLabels?{actionLabels:pet.actionLabels}:{}), ...(pet.characterId?{characterId:pet.characterId}:{}), version: pet.version, rows: pet.rows, spriteScale:pet.spriteScale||1, ...petSheetDescriptor(pet), ...(pet.frameMap?{frameMap:pet.frameMap}:{}), origin:pet.origin,
    ...(pet.idleFacing ? { idleFacing: pet.idleFacing, edgeTuck: pet.edgeTuck, edgeTuckFraction: pet.edgeTuck === 'half' ? .5 : DIRECTIONAL_TUCK_FRACTION } : {}),
    imageURL: pathToFileURL(pet.spritesheetPath).href };
}

function importCodexAppearance(appearance) {
  if (localPetDeletingId && appearance?.codexPetId === localPetDeletingId) throw new Error('该皮肤正在删除，请选择其他皮肤');
  if (appearance.shape !== 'codex-pet') return appearance;
  if (getBuiltinPet(appearance.codexPetId)) return appearance;
  let pet;
  try { pet = codexPets.getImported(appearance.codexPetId); }
  catch (_) { try { pet=localPetStore.getImported(appearance.codexPetId); } catch (_) { pet = codexPets.importPet(appearance.codexPetId); } }
  return { ...appearance, codexPetId: pet.id };
}

async function prepareCodexAppearance(appearance) {
  const normalized = normalizeAppearance(appearance);
  if (normalized.shape !== 'codex-pet') throw new Error('宠物编号不合法');
  const copied = importCodexAppearance(normalized);
  const descriptor = codexPetDescriptor(copied);
  if (!descriptor || !customizationWindow || customizationWindow.isDestroyed()) throw new Error('宠物暂不可用');
  // nativeImage decodes PNG/JPEG. Chromium also decodes WebP; validate the durable copy before saving its reference.
  for(const sheet of descriptor.version===3?Object.values(descriptor.sheets):[{imageURL:descriptor.imageURL,rows:descriptor.rows}]){
  const dimensions = await customizationWindow.webContents.executeJavaScriptInIsolatedWorld(1004, [{ code: `new Promise(resolve => {
    const image = new Image();
    const timer = setTimeout(() => resolve(null), 5000);
    image.onload = () => { clearTimeout(timer); resolve({ width: image.naturalWidth, height: image.naturalHeight }); };
    image.onerror = () => { clearTimeout(timer); resolve(null); };
    image.src = ${JSON.stringify(sheet.imageURL)};
  })` }]);
  if (dimensions?.width !== (sheet.frameWidth || 192) * 8 * descriptor.spriteScale ||
      dimensions?.height !== sheet.rows * 208 * descriptor.spriteScale) throw new Error('宠物图片无法解码');
  }
  return copied;
}

function changeAppearancePreset(action, value) {
  if (IS_SMOKE_TEST && smokeCustomizationSaveFailure) return { ok: false, error: '操作未完成，请稍后重试' };
  if (!settings || isQuitting || !value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, error: '操作未完成，请重试' };
  const presets = normalizeAppearancePresets(settings.appearancePresets);
  let next;
  if (action === 'add') {
    const name = normalizePresetName(value.name);
    if (!name) return { ok: false, error: '请输入 1–24 个字符的名称，勿包含控制字符' };
    if (!value.appearance || typeof value.appearance !== 'object' || Array.isArray(value.appearance)) return { ok: false, error: '形象未读取完成，请重试' };
    if (value.appearance.shape === 'codex-pet') {
      const normalized = normalizeAppearance(value.appearance);
      if (normalized.shape !== 'codex-pet') return { ok: false, error: '宠物暂不可用，请重新读取' };
      try { value = { ...value, appearance: importCodexAppearance(normalized) }; }
      catch (_) { return { ok: false, error: '宠物导入未完成，请重新读取后再试' }; }
    }
    const duplicate = findDuplicateAppearancePreset(presets, value.appearance);
    if (duplicate) return { ok: false, error: `已收藏为「${duplicate.name}」，无需重复保存` };
    if (presets.some(item => item.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: '已有同名形象，请换一个名称' };
    if (presets.length >= 20) return { ok: false, error: '最多保存 20 套形象，可先删除不再需要的形象' };
    next = [...presets, { id: randomUUID(), name, appearance: normalizeAppearance(value.appearance) }];
  } else {
    const index = presets.findIndex(item => item.id === value.id);
    if (index < 0) return { ok: false, error: '形象已不存在，请重新打开定制页' };
    if (action === 'rename') {
      const name = normalizePresetName(value.name);
      if (!name) return { ok: false, error: '请输入 1–24 个字符的名称，勿包含控制字符' };
      if (presets.some((item, at) => at !== index && item.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: '已有同名形象，请换一个名称' };
      next = presets.map((item, at) => at === index ? { ...item, name } : item);
    } else if (action === 'delete') next = presets.filter((_, at) => at !== index);
    else return { ok: false, error: '操作未完成，请重试' };
  }
  const previous = settings;
  settings = { ...settings, appearancePresets: next };
  try { persistSettings(); }
  catch (error) { settings = previous; writeError('保存我的形象', error); return { ok: false, error: '操作未完成，请稍后重试' }; }
  return { ok: true, presets: normalizeAppearancePresets(settings.appearancePresets).map(item => ({
    ...item, appearance: effectiveCustomization({ appearance: item.appearance }).appearance,
    codexPet: codexPetDescriptor(item.appearance) })) };
}

function saveCustomization(value, setAsStartupDefault = true, quotaDisplay) {
  if (localPetDeletingId && value?.appearance?.codexPetId === localPetDeletingId) return false;
  if (IS_SMOKE_TEST && smokeCustomizationSaveFailure) return false;
  if (!settings || isQuitting) return false;
  const previous = settings;
  const customization = effectiveCustomization(value);
  if (value?.appearance?.shape === 'codex-pet') {
    if (customization.appearance.shape !== 'codex-pet') return false;
    try { customization.appearance = importCodexAppearance(customization.appearance); }
    catch (error) { writeError('导入 Codex 宠物', error); return false; }
  }
  settings = { ...settings, customization,
    startupAppearance: setAsStartupDefault ? customization.appearance : settings.startupAppearance };
  if (quotaDisplay !== undefined) {
    settings.quotaDisplay = QuotaDisplay.normalize(quotaDisplay, settings);
    if (settings.quotaDisplay.style === 'card') {
      settings.codexQuotaPeriod = settings.quotaDisplay.period === 'both' ? 'auto' : settings.quotaDisplay.period;
      settings.codexQuotaLabelSize = settings.quotaDisplay.cardSize;
    }
  }
  try { persistSettings(); }
  catch (error) {
    settings = previous;
    writeError('保存球球定制', error);
    return false;
  }
  if(customization.appearance.shape!==previous.customization?.appearance?.shape||customization.appearance.sheepTheme!==previous.customization?.appearance?.sheepTheme){sheepCapsuleInk=null;sheepCapsuleReadAt=0;sheepCapsuleRevision++;sheepBarInk=null;sheepQuotaInk=null;}
  sendCompanionSettings();
  chatWindow?.syncAppearance();
  repositionQuotaLabel();
  syncQuotaLabel();
  refreshTrayMenu();
  return true;
}

function openChat() {
  if (isQuitting || screenLocked || !activeChat()) return;
  if (!petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) restorePet();
  else if (edgeTuck?.getPresentation().side) edgeTuck.restore();
  stopMotion();
  dismissCodexPresentation();
  dialogue?.dismiss();
  hideBubble();
  thoughts?.hide();
  quotaGuard?.close();
  quotaLabel?.hide();
  zcodeLink?.hide();
  apiUsageLabel?.hide();
  workbuddyLabel?.hide();
  apiBalanceLabel?.hide();
  workbuddyDetails?.close();
  apiBalanceDetails?.close();
  edgeNoticeWindow?.hide();
  chatWindow.show(chatSnapshot());
  pomodoroWindows?.sync();
  // Opening checks login and shows local history; only send() can create a thread.
  const state = chat.getState();
  const connection = FIRST_RELEASE ? selectDefaultStoreChatSource().then(() => storeChatRestorePending ? null : chat.connect())
    : !settings.codexEnabled && zcodeLink?.isEnabled() && state.source === 'codex' && !state.hasConversation
    ? chat.selectSource('zcode') : chat.connect();
  void connection.catch(() => {});
}


function performChatAction(action) {
  if (isQuitting || screenLocked || !petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) return;
  if (action === 'dockLeft' || action === 'dockRight') { dockPet(action === 'dockLeft' ? 'left' : 'right'); return; }
  if (action === 'restore') { restorePet(); return; }
  if (action === 'sleep' || action === 'wake') { restorePet(); sendCommand(action); return; }
  if (['hop', 'jelly', 'sway', 'peek', 'bow', 'spin'].includes(action)) {
    restorePet();
    sendCommand('wake');
    sendCommand({ command: 'again', motion: action });
  }
}

function sendPresentation(packet) {
  if (!petWindow || petWindow.isDestroyed()) return;
  try { petWindow.webContents.send('pet:presentation', { ...packet, ...(spriteIdleFacing ? { spriteTuckFraction } : {}) }); } catch (_) {}
}

function tickEdgeNotice(force = false) {
  const now = edgeNoticeNow();
  if (!force && now - lastEdgeNoticeTick < 500) return;
  lastEdgeNoticeTick = now;
  const presentation = edgeTuck?.getPresentation();
  const visible = Boolean(!pomodoroQuiet && !shortcutWindow?.isPresenting() && !isQuitting && !chatWindow?.isVisible() && codexPageReady && petWindow && !petWindow.isDestroyed() && petWindow.isVisible());
  const quotaEnabled = settings?.codexEnabled === true && settings.codexQuotaAlwaysVisible === true && !shortcutWindow?.isPresenting();
  const zcodeQuotaEnabled = settings?.zcodeEnabled === true && zcodeLink?.isEnabled()
    && settings.zcodeQuotaAlwaysVisible === true && !shortcutWindow?.isPresenting();
  edgeNotice?.tick({ presentation, visible, locked: screenLocked,
    bubblesEnabled: settings?.bubblesEnabled === true, quotaEnabled, zcodeQuotaEnabled,
    workbuddyEnabled: settings?.workbuddyEnabled === true && settings.workbuddyQuotaAlwaysVisible !== false, workbuddyState: workbuddyQuota?.getState({ includeHistory: false }),
    appearance: settings?.codexQuotaAppearance,
    quotaModel: visible && quotaEnabled && presentation?.mode === 'tucked'
      ? buildQuotaLabelModel(codexCompanion?.getSnapshot({ includeTrends: false }), { period: settings.codexQuotaPeriod, size: 'compact',
        showExtraCredits: settings.codexShowExtraCredits }, codexNow()) : null,
    zcodeQuotaModel: visible && !screenLocked && zcodeQuotaEnabled && presentation?.mode === 'tucked'
      ? buildZcodeQuotaLabelModel(zcodeLink.getSnapshot({ includeTrends: false }), { size: 'compact' }) : null
  });
}

let lastPresentationMode = 'free', quotaEdgeFadeOut = false;
function applyPresentation(packet) {
  const previousMode = lastPresentationMode;
  lastPresentationMode = packet.mode;
  if (packet.mode !== 'tucked' || packet.paused || packet.cancelDrag) quotaEdgeFadeOut = false;
  else if (previousMode === 'peeked') quotaEdgeFadeOut = true;
  if (previousMode === 'tucked' && packet.mode === 'peeked' && !packet.dragging) {
    shortcutWindow?.wakeFromEdge(screen.getCursorScreenPoint());
  }
  sendPresentation(packet);
  if (packet.suppressed) {
    stopMotion();
    dialogue?.dismiss();
    hideBubble();
    safelyInvokeWindow('收起时额度标签隐藏', () => quotaLabel?.hide({ animate: quotaEdgeFadeOut }));
    safelyInvokeWindow('收起时守护战隐藏', () => quotaGuard?.close());
    safelyInvokeWindow('收起时 API 卡片隐藏', () => apiUsageLabel?.hide({ animate: quotaEdgeFadeOut }));
    zcodeLink?.hide({ animate: quotaEdgeFadeOut });
  } else syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
  syncWorkBuddyLabel();
  syncQuotaFreeStack();
  tickEdgeNotice(true);
  pomodoroWindows?.sync();
  shortcutWindow?.sync();
  refreshTrayMenu();
}

function edgeRetentionBounds() {
  return [bubble, quotaLabel, apiUsageLabel, zcodeLink, workbuddyLabel, apiBalanceLabel, weatherWindow, apiBalanceDetails, { getWindow: () => workbuddyLabel?.getGuardWindow?.() }, chatWindow, shortcutWindow, quotaGuard].flatMap(controller => {
    try {
      const win = controller?.getWindow();
      return win && !win.isDestroyed() && win.isVisible() ? [win.getBounds()] : [];
    } catch (_) { return []; }
  }).concat(quotaCardGroupTransition?.getRetentionBounds()||[],quotaCardGroupWindow?.getBounds()?[quotaCardGroupWindow.getBounds()]:[]);
}

function dockPet(side) {
  shortcutWindow?.interrupt();
  if (!petWindow || petWindow.isDestroyed() || screenLocked) return;
  dragState = null;
  stopMotion();
  edgeTuck?.dock(side);
  petWindow.showInactive();
  persistWindowPosition();
}

function restorePet() {
  if (!petWindow || petWindow.isDestroyed()) { createPetWindow(); return; }
  dragState = null;
  stopMotion();
  edgeTuck?.restore();
  makeWindowVisible();
  petWindow.showInactive();
  petWindow.moveTop();
  syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
  refreshTrayMenu();
}

function hidePet() {
  cancelCustomizationPromotion();
  quotaPopups.cancelPending();
  if (!petWindow || petWindow.isDestroyed()) return;
  chatWindow?.hide();
  dragState = null;
  edgeTuck?.hide();
  petWindow.hide();
  zcodeLink?.hide();
  apiBalanceLabel?.hide();
}

function codexHostAvailable() {
  return !pomodoroQuiet && !shortcutWindow?.isPresenting() && codexPageReady && !isQuitting && !screenLocked && !chatWindow?.isVisible() && !shortcutWindow?.isPresenting() && !presentationSuppressed() && petWindow && !petWindow.isDestroyed() && petWindow.isVisible() &&
    !dragState && !bounceState && !hostMotion && !dialogue?.hasBubble(performance.now());
}

function canPresentCodex() {
  return Boolean(!workbuddyPresentation && !zcodePresentation && settings?.codexEnabled && codexHostAvailable() && codexRenderer?.available === true &&
    codexRenderer.generation === codexCompanion?.getSnapshot().generation && codexRenderer.pageEpoch === codexPageEpoch);
}

function sendCodexCommand(command) {
  if (!petWindow || petWindow.isDestroyed()) return;
  try { petWindow.webContents.send('pet:command', command); } catch (_) { /* 关闭期间不再展示。 */ }
}

let dogSpriteBounds = null, spriteExpectedBounds = null, spriteExpectedWindow = null;
function restoreDogSpriteBounds() {
  const previous = dogSpriteBounds;
  if (!previous) return;
  dogSpriteBounds = null;
  if (previous.window === petWindow && petWindow && !petWindow.isDestroyed()) {
    spriteExpectedBounds = previous.bounds;
    spriteExpectedWindow = petWindow;
    petWindow.setBounds(previous.bounds, false);
  }
  edgeTuck?.pin(false, 'dog-sprite');
}

function prepareDogSpriteBounds(clip) {
  if (clip.frameWidth <= 192 || !petWindow || petWindow.isDestroyed()) return;
  restoreDogSpriteBounds();
  const old = petWindow.getBounds(), area = screen.getDisplayMatching(old).workArea;
  const width = Math.ceil(old.width + old.height * (clip.frameWidth - 192) / 208);
  const x = Math.max(area.x, Math.min(area.x + area.width - width, Math.round(old.x + (old.width - width) / 2)));
  dogSpriteBounds = { window: petWindow, bounds: { ...old } };
  spriteExpectedWindow = petWindow;
  spriteExpectedBounds = { ...old, x, width };
  edgeTuck?.pin(true, 'dog-sprite');
  petWindow.setBounds(spriteExpectedBounds, false);
}

function clearSpriteMotionTimer() {
  clearTimeout(spriteMotionTimer);
  spriteMotionTimer = null;
  spriteMotionEpoch++;
}

function dogSpriteClip(id) {
  const pet = dogSpriteDescriptor, appearance = effectiveCustomization(settings?.customization).appearance;
  const clip = pet?.frameMap?.[id];
  if (!dogDreamSkinEnabled || appearance.shape !== 'codex-pet' || appearance.codexPetId !== pet?.id ||
      !clip || clip.sheet !== id || clip.count <= 1) return null;
  return { id, frameWidth: pet.sheets[clip.sheet].frameWidth || 192,
    durationMs: clip.durations.reduce((sum, ms) => sum + ms, 0) };
}

function dogCodexSpriteClip(action) {
  return dogSpriteClip({ hop: 'jump', spin: 'happy', bow: 'spin' }[action]);
}

function finishCodexSpriteMotion(request, timedOut = false) {
  const owner = ['workbuddy','zcode'].includes(request.source) ? request.source : 'codex';
  const state = hostMotion, presentation = owner === 'workbuddy' ? workbuddyPresentation : owner === 'zcode' ? zcodePresentation : codexPresentation;
  if (state?.owner !== owner || !state.spriteAction || state.token !== request.token ||
      state.action !== request.action || state.spriteAction !== request.spriteAction ||
      presentation?.token !== request.token || presentation.id !== request.alertId ||
      presentation.generation !== request.generation || presentation.pageEpoch !== request.pageEpoch) return false;
  clearSpriteMotionTimer();
  hostMotion = null;
  restoreDogSpriteBounds();
  if (timedOut) writeError('小白任务庆祝', {code:'ACTION_TIMEOUT'});
  if (owner === 'workbuddy') recordWorkBuddyReminder('animation-finished', { timedOut });
  if (owner === 'zcode') recordZcodeReminder('animation-finished', { timedOut });
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.webContents.send('pet:motion-frame', { token: state.token, action: state.action, frame: { done: true } });
  }
  return true;
}

function clearCodexPresentation() {
  if (!['workbuddy','zcode'].includes(hostMotion?.owner)) { clearSpriteMotionTimer(); restoreDogSpriteBounds(); }
  const previous = codexPresentation;
  codexPresentation = null;
  if (hostMotion?.owner === 'codex') {
    windowMotion.stop();
    hostMotion = null;
  }
  if (previous) sendCodexCommand({ command: 'codex-cancel', alertId: previous.id,
    generation: previous.generation, pageEpoch: previous.pageEpoch, ...(previous.token ? { token: previous.token } : {}) });
  if (dialogue?.dismissCodex()) hideBubble();
}

function quotaObstacleBounds() {
  try {
    const win = bubble?.getWindow();
    if (!win || typeof win.isDestroyed !== 'function' || win.isDestroyed() ||
      typeof win.isVisible !== 'function' || !win.isVisible() || typeof win.getBounds !== 'function') return null;
    const bounds = win.getBounds();
    return bounds && Number.isFinite(bounds.x) && Number.isFinite(bounds.y) &&
      Number.isFinite(bounds.width) && bounds.width > 0 && Number.isFinite(bounds.height) && bounds.height > 0
      ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : null;
  } catch (_) {
    return null;
  }
}

function sheepCapsuleContext() {
  if(settings?.customization?.appearance?.shape!=='new-year-sheep'||!petWindow||petWindow.isDestroyed())return null;
  const pet=petWindow.getBounds(),theme=SheepTheme.resolveTheme(settings.customization.appearance.sheepTheme,new Date()),facing=PetFacing.resolve(pet,screen.getDisplayMatching(pet).workArea);
  const pose=petSleepState==='sleep'?'sleep':'awake';
  return {theme,facing,pose,key:JSON.stringify([theme,facing,pose,pet.width,pet.height,codexPageEpoch,sheepCapsuleRevision])};
}
function currentSheepSettledInk() { const c=sheepCapsuleContext();return c&&sheepBarInk?.key===c.key?sheepBarInk:null; }
function currentSheepCapsuleInk() { const c=sheepCapsuleContext();return c&&sheepCapsuleInk?.key===c.key?sheepCapsuleInk:null; }
function acceptSheepCapsuleInk(value,context=sheepCapsuleContext()) {
  const b=value?.ink;
  if(!context||(context.pose==='sleep'&&value?.action!=='sleep')||value.theme!==context.theme||value.facing!==context.facing||!b||![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.x<0||b.y<0||b.width<=0||b.height<=0||b.x+b.width>1.001||b.y+b.height>1.001)return false;
  const old=currentSheepCapsuleInk(),size=petWindow.getBounds();
  if(old&&['x','y','width','height'].every(k=>Math.abs(old.ink[k]-b[k])*(k==='x'||k==='width'?size.width:size.height)<2))return true;
  sheepCapsuleInk={key:context.key,theme:context.theme,facing:context.facing,ink:{x:b.x,y:b.y,width:b.width,height:b.height}};return true;
}
function refreshSheepCapsuleInk() {
  const context=sheepCapsuleContext();
  if (!context) return;
  const state=quotaCardGroup?.getState();
  if(currentSheepCapsuleInk()||sheepCapsuleRead||!state?.bar||state.expanded||quotaCardGroupTransition?.isActive()||Date.now()-sheepCapsuleReadAt<600)return;
  if(sheepCapsuleReadKey!==context.key){sheepCapsuleReadKey=context.key;sheepCapsuleReadCount=0;}if(sheepCapsuleReadCount>=8)return;sheepCapsuleReadCount++;
  const owner=petWindow;if(typeof owner.webContents.executeJavaScriptInIsolatedWorld!=='function')return;
  sheepCapsuleReadAt=Date.now();
  const code=`(()=>{const host=document.getElementById('pet'),c=host?.querySelector('canvas.sheep-skin');if(!c||c.dataset.ready!=='true'||c.dataset.transition||(${JSON.stringify(context.pose)}==='sleep'?c.dataset.action!=='sleep':c.dataset.action==='sleep'))return null;const h=host.getBoundingClientRect(),r=c.getBoundingClientRect(),s=Math.min(r.width,r.height);if(!h.width||!h.height||!s)return null;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}if(x1<0)return null;if(c.dataset.action==='sleep'){const seen=new Uint8Array(c.width*c.height);let best=[];for(let i=0;i<seen.length;i++){if(seen[i]||d[i*4+3]<=24)continue;const q=[i];seen[i]=1;for(let j=0;j<q.length;j++){const p=q[j],x=p%c.width,y=Math.floor(p/c.width);for(const n of [x? p-1:-1,x+1<c.width?p+1:-1,y?p-c.width:-1,y+1<c.height?p+c.width:-1])if(n>=0&&!seen[n]&&d[n*4+3]>24){seen[n]=1;q.push(n)}}if(q.length>best.length)best=q}x0=c.width;y0=c.height;x1=y1=-1;for(const p of best){const x=p%c.width,y=Math.floor(p/c.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}return {action:c.dataset.action,theme:c.dataset.theme,facing:c.dataset.facing,ink:{x:(r.left+(r.width-s)/2-h.left+x0/c.width*s)/h.width,y:(r.top+(r.height-s)/2-h.top+y0/c.height*s)/h.height,width:(x1+1-x0)/c.width*s/h.width,height:(y1+1-y0)/c.height*s/h.height}}})()`;
  sheepCapsuleRead=Promise.resolve(owner.webContents.executeJavaScriptInIsolatedWorld(1006,[{code}])).then(value=>{
    if(owner===petWindow&&!owner.isDestroyed()&&sheepCapsuleContext()?.key===context.key&&!quotaCardGroupTransition?.isActive()&&!quotaCardGroup?.getState().expanded&&acceptSheepCapsuleInk(value,context))syncQuotaCardGroup();
  }).catch(()=>{}).finally(()=>{sheepCapsuleRead=null;});
}
function quotaExpandedStackPlan() {
  const pet=petWindow&&!petWindow.isDestroyed()&&petWindow.isVisible()?petWindow.getBounds():null;if(!pet)return null;
  const input=quotaCardGroupInput(),controllers=quotaCardControllers(),metrics={};
  for(const id of input.eligible){const standard=id==='codex'?settings.codexQuotaLabelSize!=='compact':id==='zcode'&&settings.zcodeQuotaLabelSize!=='compact';metrics[id]=controllers[id]?.getLayoutMetrics?.()||{width:standard?168:128,height:standard?58:32,inset:standard?0:2};}
  const area=screen.getDisplayMatching(pet).workArea;
  return quotaFreeStackBounds(pet,area,metrics,{...quotaLayoutPresentation(),quotaCardOrder:input.config.order,shape:settings.customization.appearance.shape,quotaStyle:quotaDisplayConfig().style,
    quotaCardVisualInk:currentSheepCapsuleInk()||currentSheepSettledInk(),sheepInk:sheepQuotaInk,sheepTheme:SheepTheme.resolveTheme(settings.customization.appearance.sheepTheme,new Date()),facing:PetFacing.resolve(pet,area)},quotaObstacleBounds());
}
function quotaLayoutPresentation() { const p=edgeTuck?.getPresentation(); return p?.dragging||dragState?.moved ? {...p,mode:'free',side:null}:p; }
function quotaCardConfig() { const value=normalizeQuotaCards({order:settings?.quotaCardOrder,pinned:settings?.quotaCardPinned});return FIRST_RELEASE?{...value,order:value.order.filter(id=>['codex','zcode','workbuddy','weather'].includes(id)),pinned:value.pinned.filter(id=>['codex','zcode','workbuddy','weather'].includes(id))}:value; }
function quotaCardGroupInput() {
  const display=quotaDisplayConfig();
  return {config:quotaCardConfig(),eligible:[
    settings?.codexEnabled===true && settings.codexQuotaAlwaysVisible===true && (display.style==='card'||display.showNumbers) ? 'codex':null,
    settings?.openaiApiAlwaysVisible===true ? 'api':null,
    settings?.zcodeEnabled===true && settings.zcodeQuotaAlwaysVisible===true ? 'zcode':null,
    settings?.workbuddyEnabled===true && settings.workbuddyQuotaAlwaysVisible!==false ? 'workbuddy':null,
    settings?.apiBalanceEnabled===true && settings.apiBalanceAlwaysVisible!==false ? 'balance':null,
    weatherWindow?.isEnabled()===true && weatherWindow.isCardVisible()===true ? 'weather':null].filter(Boolean),
    dragging:Boolean(dragState||edgeTuck?.getPresentation().dragging),suppressed:Boolean(quotaPopups.isBlocked()||isQuitting||screenLocked||pomodoroQuiet||presentationSuppressed()||shortcutWindow?.isPresenting()||chatWindow?.isVisible()||nativeWindowVisible(apiUsageWindow)||codexDetails?.isVisible()||zcodeLink?.isDetailsVisible?.()||workbuddyDetails?.isVisible?.()||apiBalanceDetails?.isVisible()||quotaGuard?.isVisible?.()||!petWindow||petWindow.isDestroyed()||!petWindow.isVisible())};
}
function nativeWindowVisible(win) { return Boolean(win && !win.isDestroyed() && win.isVisible()); }
function quotaCardCollected(id) { if(quotaPopups.isBlocked())return true; if (id !== 'weather' && weatherWindow?.isExpanded?.()) return true; if(nativeWindowVisible(apiUsageWindow))return true; const state=quotaCardGroup?.getState(); return Boolean(state && state.eligible.includes(id) && !quotaCardGroupInput().suppressed && !state.visible.includes(id)); }
function quotaReducedMotion() { try { return systemPreferences?.getAnimationSettings?.().prefersReducedMotion === true; } catch (_) { return false; } }
function quotaCardGroupAnimate() { return false; }
function quotaCardControllers() { return {codex:quotaLabel,api:apiUsageLabel,zcode:zcodeLink,workbuddy:workbuddyLabel,balance:apiBalanceLabel,weather:weatherWindow}; }
function quotaGroupTransitionContext() {
  const input=quotaCardGroupInput();
  if(input.suppressed||input.dragging)return null;
  const pet=petWindow.getBounds(),area=screen.getDisplayMatching(pet).workArea,p=quotaLayoutPresentation();
  return JSON.stringify({pet,area,mode:p?.mode,side:p?.side,page:codexPageEpoch,appearance:settings.customization.appearance,
    config:input.config,eligible:input.eligible,metrics:input.eligible.map(id=>{const m=quotaCardControllers()[id]?.getLayoutMetrics?.();return [id,m?{width:m.width,height:m.height,inset:m.inset}:null]}),reduced:quotaReducedMotion()});
}
function resetQuotaCardDetails() { for(const [id,c] of Object.entries(quotaCardControllers())) { if(id==='weather'&&(c?.isExpanded?.()||c?.isClosing?.()))continue; c?.resetExpanded?.(); } }
function showQuotaCardBar(state,keepBounds=quotaCardGroupTransition?.isActive(),transitioning=quotaCardBarTransitioning||quotaCardGroupTransition?.isActive()) { if (weatherWindow?.isExpanded?.()) { quotaCardGroupWindow?.hide(); return; } quotaCardGroupWindow?.show({...state,keepBounds,transitioning:transitioning===true}); }
function syncQuotaCardGroup() {
  refreshSheepCapsuleInk();
  if(quotaCardGroupTransition?.isActive()&&quotaGroupTransitionContext()!==quotaTransitionContext)quotaCardGroupTransition.cancel();
  const state=quotaCardGroup?.sync();if(state?.bar)showQuotaCardBar(state);else quotaCardGroupWindow?.hide();
}
function prepareQuotaCardGroup() { edgeTuck?.pin(quotaCardGroup?.getState().expanded===true||quotaCardGroupTransition?.isActive()===true,'quota-card-group');syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));syncQuotaFreeStack(); }
function quotaCardGroupChanged(state) {
  const previousExpanded=quotaGroupWasExpanded,changedCollection=state.bar||quotaGroupLastActive;
  quotaGroupWasExpanded=state.expanded;quotaGroupLastActive=state.bar;
  if(state.bar)showQuotaCardBar(state,previousExpanded||quotaCardGroupTransition?.isActive(),quotaCardBarTransitioning||previousExpanded!==state.expanded||quotaCardGroupTransition?.isActive());else quotaCardGroupWindow?.hide();
  const context=quotaGroupTransitionContext(),bounds=quotaCardGroupWindow?.getBounds();
  if(previousExpanded!==state.expanded&&state.bar&&context&&bounds&&quotaCardGroupTransition){
    quotaTransitionContext=context;quotaCardBarTransitioning=true;
    const controllers=quotaCardControllers(),config=quotaCardConfig();
    void quotaCardGroupTransition.request({expanded:state.expanded,contextKey:context,
      cards:config.order.filter(id=>state.eligible.includes(id)&&!config.pinned.includes(id)).map(id=>({id,controller:controllers[id]})),
      pinnedCards:config.order.filter(id=>state.eligible.includes(id)&&config.pinned.includes(id)).map(id=>({id,controller:controllers[id]})),
      anchor:{x:bounds.x+11,y:bounds.y+6.5,width:26,height:7},reducedMotion:quotaReducedMotion(),prepare:prepareQuotaCardGroup});
    return;
  }
  if(!context)quotaCardGroupTransition?.cancel();
  edgeTuck?.pin(state.expanded,'quota-card-group');
  if(previousExpanded&&!state.expanded)resetQuotaCardDetails();
  if(changedCollection&&!quotaCardGroupInput().suppressed)prepareQuotaCardGroup();
}

let quotaFreeStackKey = 'null', quotaFreeStackApplying = false;
function quotaFreeStackPlan() {
  const pet = petWindow && !petWindow.isDestroyed() && petWindow.isVisible() ? petWindow.getBounds() : null;
  if (!pet) return null;
  const area=screen.getDisplayMatching(pet).workArea,style=quotaDisplayConfig().style;
  return quotaFreeStackBounds(pet,area,
    {codex:quotaCardCollected('codex')?null:quotaLabel?.getLayoutMetrics?.(),api:quotaCardCollected('api')?null:apiUsageLabel?.getLayoutMetrics?.(),zcode:quotaCardCollected('zcode')?null:zcodeLink?.getLayoutMetrics?.(),workbuddy:quotaCardCollected('workbuddy')?null:workbuddyLabel?.getLayoutMetrics?.(),balance:quotaCardCollected('balance')?null:apiBalanceLabel?.getLayoutMetrics?.(),weather:weatherWindow?.isEnabled()===true&&weatherWindow.isCardVisible()===true&&!quotaCardCollected('weather')?weatherWindow.getLayoutMetrics?.():null},
    {...quotaLayoutPresentation(),quotaCardOrder:quotaCardConfig().order,quotaCardBarBounds:null,quotaPreferredPlacement:quotaExpandedStackPlan()?.placement,quotaCardVisualInk:settings?.customization?.appearance?.shape==='new-year-sheep'?(currentSheepCapsuleInk()||currentSheepSettledInk()):null,shape:settings?.customization?.appearance?.shape,quotaStyle:style,
      facing:PetFacing.resolve(pet,area),sheepInk:sheepQuotaInk?.quotaStyle===style?sheepQuotaInk:null,
      sheepTheme:SheepTheme.resolveTheme(settings?.customization?.appearance?.sheepTheme,new Date())},quotaObstacleBounds());
}
function syncQuotaFreeStack() {
  if (quotaFreeStackApplying) return;
  quotaFreeStackApplying = true;
  try {
    for (let pass=0;pass<3;pass++) {
      const key=JSON.stringify(quotaFreeStackPlan());
      quotaCardGroup?.retainLayout?.(JSON.parse(quotaFreeStackKey),JSON.parse(key),JSON.stringify([petWindow&&!petWindow.isDestroyed()?petWindow.getBounds():null,petWindow&&!petWindow.isDestroyed()?screen.getDisplayMatching(petWindow.getBounds()).workArea:null,settings?.customization?.appearance,settings?.codexQuotaLabelSize,settings?.zcodeQuotaLabelSize,quotaCardConfig(),quotaCardGroup?.getState().eligible,quotaLayoutPresentation()]));
      if (key===quotaFreeStackKey) break;
      quotaFreeStackKey=key;
      safelyInvokeWindow('额度卡整组重排',()=>{quotaLabel?.reposition();apiUsageLabel?.reposition();zcodeLink?.reposition();workbuddyLabel?.reposition();apiBalanceLabel?.reposition();weatherWindow?.reposition();});
    }
  } finally { quotaFreeStackApplying=false; if(quotaCardGroup?.getState().bar)showQuotaCardBar(quotaCardGroup.getState()); syncQuotaFunEntry(); }
}
function zcodeQuotaStackBounds() {
  return [quotaLabel?.getVisibleBounds(), apiUsageLabel?.getVisibleBounds?.()]
    .filter(Boolean).sort((a, b) => b.y + b.height - a.y - a.height)[0] || null;
}

function reportQuotaError(scope, error) {
  try { writeError(scope, error); } catch (_) { /* 关闭期间错误记录不得影响生命周期。 */ }
}

function safelyInvokeWindow(scope, callback) {
  try {
    callback();
    return true;
  } catch (error) {
    reportQuotaError(scope, error);
    return false;
  }
}

// This gate owns card visuals only. Pet motion, quota data and game eligibility
// keep their existing rules, so hiding a card cannot close its own game.
function syncPopupQuotaCards(blocked) {
  if (isQuitting) return;
  if (blocked) {
    quotaCardGroupTransition?.cancel();
    safelyInvokeWindow('弹窗额度收起', () => {
      syncQuotaCardGroup();
      quotaLabel?.reposition();
      syncApiUsageLabel();
      zcodeLink?.sync();
      syncWorkBuddyLabel();
      weatherWindow?.reposition();
    });
  } else {
    safelyInvokeWindow('弹窗关闭额度恢复', () => {
      const refresh = () => {
        const wasCollectionActive = quotaGroupLastActive;
        let restored = false;
        try { syncQuotaCardGroup(); restored = !wasCollectionActive && quotaGroupLastActive; }
        catch (error) { reportQuotaError('弹窗关闭额度区同步', error); }
        if (!restored) syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
        weatherWindow?.reposition();
      };
      if (quotaCardGroupWindow?.batchCollapsedLayout) quotaCardGroupWindow.batchCollapsedLayout(refresh);
      else refresh();
    });
  }
}

function repositionQuotaLabel() {
  safelyInvokeWindow('守护战重排', () => quotaGuard?.reposition());
  try { quotaLabel?.reposition(); } catch (error) { reportQuotaError('额度标签重排', error); }
  safelyInvokeWindow('API 卡片重排', () => apiUsageLabel?.reposition());
  safelyInvokeWindow('ZCode 卡片重排', () => zcodeLink?.reposition());
  safelyInvokeWindow('WorkBuddy 卡片重排', () => workbuddyLabel?.reposition());
  safelyInvokeWindow('API 余额卡重排', () => apiBalanceLabel?.reposition());
  safelyInvokeWindow('WorkBuddy 趋势重排', () => workbuddyDetails?.reposition());
  safelyInvokeWindow('API 余额趋势重排', () => apiBalanceDetails?.reposition());
  safelyInvokeWindow('天气卡重排', () => weatherWindow?.reposition());
}

function syncApiUsageLabel() {
  syncQuotaCardGroup();
  if (!apiUsage || !apiUsageLabel) return;
  const state = apiUsage.getState();
  const enabled = !isQuitting && settings?.openaiApiAlwaysVisible === true;
  const visible = enabled && !quotaPopups.isBlocked() && !screenLocked && !chatWindow?.isVisible() && !shortcutWindow?.isPresenting() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible() && !codexDetails?.isVisible() && !zcodeLink?.isDetailsVisible() && !quotaGuard?.isVisible() && !presentationSuppressed() &&
    petWindow && !petWindow.isDestroyed() && petWindow.isVisible();
  safelyInvokeWindow('API 卡片同步', () => visible ? apiUsageLabel.show(state) : apiUsageLabel.hide({ animate: quotaEdgeFadeOut && !screenLocked && !isQuitting }));
  if (!enabled || !state.connected) {
    clearTimeout(apiRefreshTimer);
    apiRefreshTimer = null;
    return;
  }
  if (!apiRefreshTimer) apiRefreshTimer = setTimeout(() => {
    apiRefreshTimer = null;
    syncApiUsageLabel();
  }, API_REFRESH_MS);
  if (visible && !state.busy && Date.now() - Math.max(apiLastAttemptAt, state.report?.updatedAt || 0) >= API_REFRESH_MS) {
    apiLastAttemptAt = Date.now();
    void apiUsage.refresh();
  }
}

function workBuddyCardState() {
  const state = workbuddyQuota?.getState(), tasks = workbuddyTasks?.getState();
  return { ...state, ...(FIRST_RELEASE ? { quotaOnly: true, tasksEnabled: true } : {}), activity: { runningCount: null, unreadCount: tasks?.report?.pendingReview ?? null } };
}
function workBuddyDetailsState(action = workbuddyDetails?.getAction?.() || 'trend') {
  if(IS_STORE_BUILD&&!FIRST_RELEASE&&storeRuntime)return storeRuntime.getWorkbuddyDetailsState(action);
  return { ...require('./lib/workbuddy-label-window').safeState(workBuddyCardState()), action, usage: workbuddyUsage?.getState(), tasks: workbuddyTasks?.getState() };
}
async function openWorkBuddyTask(id) {
  if (!settings?.workbuddyEnabled || screenLocked || isQuitting || typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(id)) return false;
  const accountKey = workbuddyQuota?.getState({ includeHistory: false }).accountKey;
  if (!accountKey || !workbuddyTasks?.getState().report?.items.some(item => item.id === id)) return false;
  try {
    const result = await workbuddyRun('task-open', { expectedAccountKey: accountKey, id });
    if (!settings.workbuddyEnabled || screenLocked || isQuitting || workbuddyQuota?.getState({ includeHistory: false }).accountKey !== accountKey ||
        result?.accountKey !== accountKey || result?.id !== id || result?.url !== `workbuddy://chat/${encodeURIComponent(id)}`) return false;
    await workbuddyTaskOpener(result.url);
    workbuddyTasks.dismiss(id);
    return true;
  } catch (_) { return false; }
}
function openWorkBuddyTasks(action = 'tasks') {
  if (!['tasks', 'results'].includes(action) || !settings?.workbuddyEnabled || screenLocked || isQuitting) return false;
  codexDetails?.close(); apiBalanceDetails?.close(); quotaGuard?.close();
  if (FIRST_RELEASE && workbuddyQuotaConnection?.getState().tasks.authorized !== true) { openGlobalSettings('workbuddy-tasks-authorization'); return false; }
  const opened = workbuddyDetails?.open(workBuddyDetailsState(action));
  void workbuddyTasks?.refresh();
  return opened === true;
}

function syncWorkBuddyLabel() {
  syncQuotaCardGroup();
  syncApiBalanceLabel();
  if (!workbuddyLabel || !workbuddyQuota) return;
  const eligible = settings?.workbuddyEnabled === true && !isQuitting && !screenLocked && !pomodoroQuiet &&
    !chatWindow?.isVisible() && !shortcutWindow?.isPresenting() && !presentationSuppressed() && petWindow && !petWindow.isDestroyed() && petWindow.isVisible();
  const visible = eligible && !quotaPopups.isBlocked() && settings.workbuddyQuotaAlwaysVisible !== false && !zcodeLink?.isDetailsVisible() && !codexDetails?.isVisible() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible() && !quotaGuard?.isVisible();
  safelyInvokeWindow('WorkBuddy 积分显示', () => visible ? workbuddyLabel.show(workBuddyCardState()) : workbuddyLabel.hide({ animate: quotaEdgeFadeOut && !screenLocked && !isQuitting }));
  if (!eligible) workbuddyDetails?.close();
}

function syncApiBalanceLabel() {
  if (!apiBalance || !apiBalanceLabel) return;
  if (!settings?.apiBalanceEnabled || settings.apiBalanceAlwaysVisible === false || isQuitting || screenLocked || pomodoroQuiet ||
      chatWindow?.isVisible() || shortcutWindow?.isPresenting() || presentationSuppressed() || !petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) apiBalanceDetails?.close();
  const input = quotaCardGroupInput();
  const visible = input.eligible.includes('balance') && !input.suppressed;
  safelyInvokeWindow('API 余额卡同步', () => visible ? apiBalanceLabel.show(apiBalance.getState())
    : apiBalanceLabel.hide({ animate: quotaEdgeFadeOut && !screenLocked && !isQuitting }));
}
function openApiBalanceDetails() {
  if (!settings?.apiBalanceEnabled || settings.apiBalanceAlwaysVisible === false || isQuitting || screenLocked || pomodoroQuiet ||
      chatWindow?.isVisible() || shortcutWindow?.isPresenting() || presentationSuppressed() || !petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) return false;
  codexDetails?.close(); workbuddyDetails?.close(); zcodeLink?.hide(); quotaGuard?.close();
  return apiBalanceDetails?.open(apiBalance.getState()) === true;
}
function setApiBalancePreference(name, value) {
  if (isQuitting || typeof value !== 'boolean' || !['apiBalanceEnabled', 'apiBalanceAlwaysVisible'].includes(name)) return false;
  try { settings = saveSettings(settingsFile, { ...settings, [name]: value }); } catch (_) { return false; }
  if (name === 'apiBalanceEnabled') apiBalance?.setEnabled(value);
  syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); syncApiBalanceLabel(); syncQuotaFreeStack(); refreshTrayMenu();
  return true;
}
function initializeApiBalance() {
  apiBalance = createApiBalance({
    ...(IS_STORE_BUILD ? { readAccounts: () => [], watchAccounts: () => () => {} } : {}), selectedAccountId: settings.apiBalanceSelectedAccountId,
    historyFile: path.join(app.getPath('userData'), 'api-balance-history.json'),
    onSelectAccount: id => {
      try { settings = saveSettings(settingsFile, { ...settings, apiBalanceSelectedAccountId: id }); }
      catch (_) { writeError('API 余额账户', {code:'SELECTION_SAVE_FAILED'}); }
    },
    onChange: () => { apiBalanceDetails?.update(apiBalance.getState()); syncQuotaCardGroup(); syncApiBalanceLabel(); syncQuotaFreeStack(); } });
  apiBalanceLabel = createApiBalanceLabelWindow({ BrowserWindow, screen, ipcMain,
    getPetWindow: () => petWindow, getBubbleBounds: quotaObstacleBounds,
    getStackAnchor: () => workbuddyLabel?.getVisibleBounds?.() || zcodeLink?.getVisibleBounds?.() || apiUsageLabel?.getVisibleBounds?.() || quotaLabel?.getVisibleBounds?.(),
    getPresentation: () => ({ ...edgeTuck?.getPresentation(), quotaAnimateHide: quotaEdgeFadeOut,
      quotaGroupIndex: quotaCardConfig().order.indexOf('balance'), quotaReducedMotion: quotaReducedMotion(),
      quotaGroupHidden: quotaCardCollected('balance') || quotaFreeStackPlan()?.hidden?.includes('balance'),
      quotaGroupLayout: quotaFreeStackPlan()?.cards.balance }),
    getAppearance: () => settings.codexQuotaAppearance, alwaysOnTop: settings.alwaysOnTop,
    getObstacles: () => [quotaLabel?.getVisibleBounds?.(),apiUsageLabel?.getVisibleBounds?.(),zcodeLink?.getVisibleBounds?.(),workbuddyLabel?.getVisibleBounds?.(),quotaObstacleBounds()].filter(Boolean),
    onLayout: syncQuotaFreeStack, onRefresh: () => { void apiBalance?.refresh(); }, onTrend: openApiBalanceDetails,
    onSelectAccount: id => { void apiBalance?.selectAccount(id); },
    onSettings: () => openGlobalSettings('/api-balance-menu'),
    onError: () => writeError('API 余额卡', {code:'BALANCE_WINDOW_FAILED'}) });
  apiBalanceDetails = createApiBalanceDetailsWindow({ BrowserWindow, screen,
    getAnchor: () => apiBalanceLabel?.getVisibleBounds() || petWindow?.getBounds(),
    getAppearance: () => settings.codexQuotaAppearance, alwaysOnTop: settings.alwaysOnTop,
    onVisibilityChange: () => { syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); syncApiUsageLabel(); syncWorkBuddyLabel(); zcodeLink?.sync(); },
    onError: () => writeError('API 余额趋势', {code:'BALANCE_DETAILS_WINDOW_FAILED'}) });
}

function setWorkBuddyPreference(name, value) {
  if (!settings?.workbuddyEnabled || isQuitting || typeof value !== 'boolean' ||
      !['workbuddyQuotaAlwaysVisible', 'workbuddyQuotaFunEnabled'].includes(name) || settings[name] === value) return false;
  try { settings = saveSettings(settingsFile, { ...settings, [name]: value }); }
  catch (_) { refreshTrayMenu(); return false; }
  if (!value && quotaGuardSource === 'workbuddy') quotaGuard?.close();
  syncWorkBuddyLabel();
  syncQuotaFreeStack();
  tickEdgeNotice(true);
  refreshTrayMenu();
  return true;
}

async function setWorkBuddyEnabled(value,{openLogin=true}={}) {
  if (FIRST_RELEASE) {
    if (value) { openGlobalSettings('workbuddy-settings'); return false; }
    await workbuddyQuotaConnection?.disconnect();
    syncWorkBuddyLabel(); return true;
  }
  const enabled = value === true;
  if (!enabled) { workbuddyEnableToken++; workbuddyConsent?.cancel(); }
  if (enabled && settings.workbuddyEnabled !== true) {
    if (workbuddyEnablePending || isQuitting || screenLocked) return false;
    const token = ++workbuddyEnableToken;
    workbuddyEnablePending = true;
    try {
      if (IS_STORE_BUILD) {if(openLogin)await storeRuntime.workbuddy.openLogin();}
      else if (!await workbuddyConsent?.request() || token !== workbuddyEnableToken || isQuitting || screenLocked) return false;
    } finally { workbuddyEnablePending = false; }
  }
  try {
    settings = saveSettings(settingsFile, { ...settings, workbuddyEnabled: enabled,
      ...(!enabled && settings.chatSource === 'workbuddy' ? { chatSource: 'codex', chatProvider: 'codex' } : {}) });
  } catch (_) { return false; }
  if (!enabled) { await chat?.workbuddyDisabled(); if (quotaGuardSource === 'workbuddy') quotaGuard?.close(); }
  workbuddyTasks?.setEnabled(enabled);
  workbuddyUsage?.setEnabled(enabled);
  workbuddyQuota?.setEnabled(enabled);
  syncWorkBuddyLabel();
  chatWindow?.update(chatSnapshot());
  refreshTrayMenu();
  return true;
}

async function setChatProvider(provider) {
  if (!['codex', 'zcode', 'workbuddy'].includes(provider) || isQuitting || screenLocked || chatProviderChanging) return { accepted: false };
  const state = chat?.getState();
  if (state?.busy || state?.connection === 'connecting' || state?.sourceChanging) return { accepted: false, error: '请先等待当前回复或连接完成。' };
  chatProviderChanging = true;
  try {
    if (!IS_STORE_BUILD && provider === 'workbuddy' && !settings.workbuddyEnabled && !await setWorkBuddyEnabled(true)) return { accepted: false, error: 'WorkBuddy 设置未能保存。' };
    if (isQuitting || screenLocked) return { accepted: false };
    return await chat.selectSource(provider);
  } finally { chatProviderChanging = false; }
}

function setApiUsageVisible(value) {
  const previous = settings.openaiApiAlwaysVisible;
  settings.openaiApiAlwaysVisible = Boolean(value);
  try { persistSettings(); }
  catch (error) {
    settings.openaiApiAlwaysVisible = previous;
    writeError('保存 API 常驻显示', error);
  }
  syncApiUsageLabel();
  refreshTrayMenu();
}

function detachBubbleVisibilityEvents(expected = null) {
  const binding = bubbleVisibilityBinding;
  if (!binding || (expected && binding !== expected)) return;
  bubbleVisibilityBinding = null;
  try {
    if (typeof binding.win.removeListener === 'function') {
      binding.win.removeListener('show', binding.onVisibility);
      binding.win.removeListener('hide', binding.onVisibility);
      binding.win.removeListener('closed', binding.onClosed);
    }
  } catch (error) {
    reportQuotaError('气泡可见性解绑', error);
  }
}

function bindBubbleVisibilityEvents() {
  let win;
  try {
    win = bubble?.getWindow();
    if (!win || typeof win.on !== 'function' || (typeof win.isDestroyed === 'function' && win.isDestroyed())) return;
  } catch (error) {
    reportQuotaError('气泡可见性绑定', error);
    return;
  }
  if (bubbleVisibilityBinding?.win === win) return;
  detachBubbleVisibilityEvents();
  const binding = { win, onVisibility: null, onClosed: null };
  binding.onVisibility = () => {
    if (bubbleVisibilityBinding !== binding) return;
    try {
      if (bubble?.getWindow() !== win) return;
    } catch (_) {
      return;
    }
    repositionQuotaLabel();
    thoughts?.reposition();
  };
  binding.onClosed = () => {
    if (bubbleVisibilityBinding !== binding) return;
    detachBubbleVisibilityEvents(binding);
    try {
      const current = bubble?.getWindow();
      if (current && current !== win) return;
    } catch (_) {
      return;
    }
    repositionQuotaLabel();
  };
  bubbleVisibilityBinding = binding;
  try {
    win.on('show', binding.onVisibility);
    win.on('hide', binding.onVisibility);
    win.on('closed', binding.onClosed);
  } catch (error) {
    detachBubbleVisibilityEvents(binding);
    reportQuotaError('气泡可见性绑定', error);
  }
}

function shortcutDialogueSuppressed() {
  return Boolean(shortcutWindow?.isPresenting());
}

function clearCalendarPreviewBubble(expected = null) {
  const binding = calendarPreviewBubble;
  if (!binding || expected && binding !== expected) return;
  calendarPreviewBubble = null;
  for (const [event, listener] of [['show', binding.onShow], ['hide', binding.onHide], ['closed', binding.onHide]]) {
    safelyInvokeWindow('日历预览气泡解绑', () => binding.win.removeListener(event, listener));
  }
  safelyInvokeWindow('日历预览气泡恢复层级', () => {
    if (!binding.win.isDestroyed()) binding.win.setAlwaysOnTop(Boolean(settings?.alwaysOnTop), 'floating');
  });
}

function raiseCalendarPreviewBubble(binding) {
  if (!binding || calendarPreviewBubble !== binding) return false;
  const raised = safelyInvokeWindow('日历预览气泡层级', () => {
    if (isQuitting || screenLocked || binding.win.isDestroyed() || bubble?.getWindow() !== binding.win) throw Error('日历预览气泡已失效');
    binding.win.setAlwaysOnTop(true, 'floating', 1);
    binding.win.moveTop();
  });
  if (!raised) clearCalendarPreviewBubble(binding);
  return raised;
}

function presentCalendarPreviewBubble(payload) {
  clearCalendarPreviewBubble();
  let binding;
  const bound = safelyInvokeWindow('日历预览气泡绑定', () => {
    const win = bubble?.getWindow();
    if (!win || win.isDestroyed()) throw Error('日历预览气泡尚未准备好');
    binding = { id: payload.id, win, onShow: null, onHide: null };
    binding.onShow = () => raiseCalendarPreviewBubble(binding);
    binding.onHide = () => {
      // macOS can deliver an old hide after the same native window is shown
      // for a newer bubble. Its current visibility owns the cleanup decision.
      if (!win.isDestroyed() && win.isVisible()) return;
      clearCalendarPreviewBubble(binding);
    };
    calendarPreviewBubble = binding;
    win.on('show', binding.onShow); win.on('hide', binding.onHide); win.on('closed', binding.onHide);
  });
  if (!bound) { clearCalendarPreviewBubble(binding); return false; }
  return raiseCalendarPreviewBubble(binding);
}

function showBubble(payload) {
  if (!payload || pomodoroQuiet || weatherWindow?.isExpanded?.() || shortcutDialogueSuppressed() ||
    presentationSuppressed() || chatWindow?.isVisible()) return false;
  if (calendarPreviewBubble && calendarPreviewBubble.id !== payload.id) clearCalendarPreviewBubble();
  const shown = safelyInvokeWindow('气泡显示', () => bubble?.show(payload));
  if (shown) bindBubbleVisibilityEvents();
  repositionQuotaLabel();
  Promise.resolve().then(repositionQuotaLabel);
  return shown;
}

function hideBubble() {
  dialogue?.dismissHydration();
  clearCalendarPreviewBubble();
  safelyInvokeWindow('气泡隐藏', () => bubble?.hide());
  repositionQuotaLabel();
}

function repositionBubble() {
  safelyInvokeWindow('气泡重排', () => bubble?.reposition());
  safelyInvokeWindow('聊天面板重排', () => chatWindow?.reposition());
  repositionQuotaLabel();
  safelyInvokeWindow('番茄钟重排', () => pomodoroWindows?.reposition());
}

function destroyBubbleSafely() {
  if (bubbleDestroying) return false;
  bubbleDestroying = true;
  try {
    clearCalendarPreviewBubble();
    detachBubbleVisibilityEvents();
    return safelyInvokeWindow('气泡销毁', () => bubble?.destroy());
  } finally {
    bubbleDestroying = false;
  }
}

function quotaDisplayConfig({ fallback = true } = {}) {
  const config = QuotaDisplay.normalize(settings?.quotaDisplay, settings);
  // Liquid reserves need a separable ball body. Sprite pets retain their whole
  // original frame inside the rings; keep a pool preference for switching back.
  if (fallback && config.style === 'pool' && settings?.customization?.appearance?.shape === 'codex-pet') config.style = 'card';
  return config.style === 'card' ? { ...config,
    period: settings?.codexQuotaPeriod === 'auto' ? 'both' : settings?.codexQuotaPeriod || 'both',
    cardSize: settings?.codexQuotaLabelSize || 'compact' } : config;
}

function quotaDisplayModel(snapshot = codexCompanion?.getSnapshot({ includeTrends: false })) {
  return buildQuotaLabelModel(snapshot, { period: 'auto', size: 'standard', showExtraCredits: false }, codexNow());
}

function quotaLabelModel(snapshot = codexCompanion?.getSnapshot({ includeTrends: false })) {
  const display = quotaDisplayConfig();
  const model = buildQuotaLabelModel(snapshot, {
    period: display.style === 'card' ? settings.codexQuotaPeriod : 'auto',
    size: display.style === 'card' ? settings.codexQuotaLabelSize : 'compact',
    showExtraCredits: display.style === 'card' && settings.codexShowExtraCredits
  }, codexNow());
  model.codexIconPreference = FIRST_RELEASE ? 'app-default' : (codexIconPreference?.getPreference() || 'codex-system');
  model.codexIconDark = codexIconSystemDark();
  const numberPeriods = QuotaDisplay.periods(display, model);
  return display.style === 'card' || numberPeriods.length === 0 ? model : { ...model, display: 'numbers',
    items: model.items.filter(item => numberPeriods.includes(item.windowMinutes === 300 ? 'fiveHour' : 'weekly')),
    numberPeriods, numberColors: settings.customization.appearance };
}

function publishQuotaDisplay(snapshot, visible) {
  const model = quotaDisplayModel(snapshot), config = quotaDisplayConfig();
  if (petWindow && !petWindow.isDestroyed()) petWindow.webContents.send('pet:quota-display', { model, config, visible });
  if (customizationWindow && !customizationWindow.isDestroyed()) customizationWindow.webContents.send('pet:quota-display', model);
}

function syncQuotaLabel(snapshot = null) {
  syncQuotaCardGroup();
  tickEdgeNotice(true);
  quotaSyncPending = true;
  quotaSyncSnapshot = snapshot;
  if (quotaSyncing || !quotaLabel) return false;
  quotaSyncing = true;
  let shown = false;
  let attempts = 0;
  try {
    while (quotaSyncPending && attempts++ < 8) {
      quotaSyncPending = false;
      const requestedSnapshot = quotaSyncSnapshot;
      quotaSyncSnapshot = null;
      let visible = false;
      try {
        visible = !isQuitting && settings?.codexEnabled === true && settings.codexQuotaAlwaysVisible === true &&
          !screenLocked && !chatWindow?.isVisible() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible() && !codexDetails?.isVisible() && !zcodeLink?.isDetailsVisible() && !presentationSuppressed() && petWindow && !petWindow.isDestroyed() && petWindow.isVisible();
      } catch (error) {
        reportQuotaError('额度标签状态', error);
      }
      const current = requestedSnapshot || codexCompanion?.getSnapshot({ includeTrends: false });
      const display = quotaDisplayConfig();
      publishQuotaDisplay(current, Boolean(visible));
      if (shortcutWindow?.isPresenting() || weatherWindow?.isExpanded?.()) visible = false;
      if (display.style !== 'card' && !display.showNumbers) visible = false;
      if (!visible) {
        shown = false;
        safelyInvokeWindow('额度隐藏时守护战隐藏', closeCodexQuotaGuard);
        try { quotaLabel.hide({ animate: quotaEdgeFadeOut && !screenLocked && !isQuitting }); } catch (error) { reportQuotaError('额度标签隐藏', error); }
        continue;
      }
      try {
        const labelModel = quotaLabelModel(current);
        quotaLabel.show(labelModel);
        if (quotaGuardSource === 'codex') quotaGuard?.update(labelModel);
        shown = true;
      } catch (error) {
        shown = false;
        reportQuotaError('额度标签同步', error);
        safelyInvokeWindow('额度同步失败时守护战隐藏', closeCodexQuotaGuard);
        try { quotaLabel.hide(); } catch (_) {}
      }
    }
    if (quotaSyncPending) {
      quotaSyncPending = false;
      quotaSyncSnapshot = null;
      shown = false;
      try { quotaLabel.hide(); } catch (_) {}
      reportQuotaError('额度标签同步', new Error('额度标签状态持续重入'));
      safelyInvokeWindow('额度同步重入时守护战隐藏', closeCodexQuotaGuard);
    }
    return shown;
  } finally {
    quotaSyncing = false;
    syncApiUsageLabel();
    zcodeLink?.sync();
    syncZcodeQuotaGuard();
    syncWorkBuddyLabel();
  }
}

function dismissCodexPresentation() {
  const alert = codexCompanion?.getSnapshot({ includeTrends: false }).currentAlert;
  if (!alert || !codexCompanion.dismiss(alert.id, alert.generation)) clearCodexPresentation();
}

function invalidateCodexPage() {
  setPetSleepState('unknown');
  edgeNotice?.reset();
  thoughts?.hide();
  codexPageEpoch++;
  sheepCapsuleInk=null;sheepBarInk=null;sheepCapsuleReadAt=0;sheepCapsuleRevision++;
  codexPageReady = false;
  quotaCardGroupTransition?.cancel();
  codexRenderer = null;
  dismissCodexPresentation();
  clearWorkBuddyPresentation();
  workbuddyRenderer = null;
  clearZcodePresentation();zcodeRenderer=null;
}

function recordWorkBuddyReminder(phase, details = {}) {
  if (process.qiuqiuMasDevelopmentCandidate !== true) return;
  // Candidate validation contains phases/counts only, never session, prompt,
  // account, pairing capability, or source payload.
  const record = { at: new Date().toISOString(), phase,
    ...(Number.isSafeInteger(details.activeCount) ? { activeCount: details.activeCount } : {}),
    ...(typeof details.timedOut === 'boolean' ? { timedOut: details.timedOut } : {}) };
  const signature = JSON.stringify({ phase, ...details });
  if (signature === workbuddyValidationPhase) return;
  workbuddyValidationPhase = signature;
  process.stderr.write('WB_REMINDER ' + JSON.stringify(record) + '\n');
}

function workBuddyActiveCount() { return workbuddyNotifications?.getState().activeCount || 0; }
function anyCompanionTaskActive() {
  return workBuddyActiveCount() > 0 || (zcodeNotifications?.getState().activeCount || 0) > 0 || Boolean(codexCompanion?.getSnapshot({ includeTrends: false }).tasks?.items.some(task => task.state === 'active'));
}
function syncWorkBuddyAnimationSettings(force = false) {
  const state = workbuddyNotifications?.getState();
  if (!state) return;
  const next = { source: 'workbuddy', enabled: state.connected === true, generation: state.generation,
    pageEpoch: codexPageEpoch, activeTaskCount: state.activeCount };
  if (workbuddySentSettings && workbuddySentSettings.generation !== next.generation) {
    clearWorkBuddyPresentation(); workbuddyAlertQueue = []; workbuddyRenderer = null;
  }
  if (!anyCompanionTaskActive()) thoughts?.hide();
  if (!codexPageReady || !petWindow || petWindow.isDestroyed()) return;
  if (!force && JSON.stringify(workbuddySentSettings) === JSON.stringify(next)) return;
  workbuddySentSettings = next;
  petWindow.webContents.send('pet:codex-settings', next);
  recordWorkBuddyReminder(next.enabled ? (state.activeCount ? 'processing' : 'listening') : 'disabled', { activeCount: state.activeCount });
}

function clearWorkBuddyPresentation() {
  clearTimeout(workbuddyPresentationTimer); workbuddyPresentationTimer = null;
  const previous = workbuddyPresentation; workbuddyPresentation = null;
  if (hostMotion?.owner === 'workbuddy') {
    clearSpriteMotionTimer(); restoreDogSpriteBounds(); windowMotion?.stop(); hostMotion = null;
  }
  if (previous) sendCodexCommand({ command: 'task-cancel', source: 'workbuddy', alertId: previous.id,
    generation: previous.generation, pageEpoch: previous.pageEpoch, ...(previous.token ? { token: previous.token } : {}) });
  if (dialogue?.dismissProviderTask('workbuddy')) hideBubble();
}

function enqueueWorkBuddyAlert(alert) {
  recordWorkBuddyReminder(alert.kind);
  if (alert.kind !== 'completed') return;
  workbuddyAlertQueue.push({ id: alert.id, generation: alert.epoch, kind: 'completed', motion: 'hop',
    text: 'WorkBuddy 有新结果', expiresAt: Date.now() + 30000 });
  workbuddyAlertQueue = workbuddyAlertQueue.slice(-16);
  pumpWorkBuddyPresentation();
}

function pumpWorkBuddyPresentation() {
  const state = workbuddyNotifications?.getState();
  workbuddyAlertQueue = workbuddyAlertQueue.filter(alert => alert.expiresAt > Date.now() && alert.generation === state?.generation);
  if (workbuddyPresentation || zcodePresentation || codexPresentation || !workbuddyAlertQueue.length || !state?.connected || !codexHostAvailable() ||
    workbuddyRenderer?.available !== true || workbuddyRenderer.generation !== state.generation || workbuddyRenderer.pageEpoch !== codexPageEpoch) return;
  const alert = workbuddyAlertQueue.shift();
  workbuddyPresentation = { ...alert, pageEpoch: codexPageEpoch };
  sendCodexCommand({ command: 'task', source: 'workbuddy', alertId: alert.id, generation: alert.generation,
    pageEpoch: codexPageEpoch, motion: alert.motion, kind: alert.kind });
  workbuddyPresentationTimer = setTimeout(clearWorkBuddyPresentation, 12000);
  workbuddyPresentationTimer.unref?.();
}

function recordZcodeReminder(phase, details = {}) {
  if (process.qiuqiuMasDevelopmentCandidate !== true) return;
  // Candidate validation contains phases/counts only, never session, prompt,
  // account, pairing capability, or source payload.
  const record = { at: new Date().toISOString(), phase,
    ...(Number.isSafeInteger(details.activeCount) ? { activeCount: details.activeCount } : {}),
    ...(typeof details.timedOut === 'boolean' ? { timedOut: details.timedOut } : {}) };
  const signature = JSON.stringify({ phase, ...details });
  if (signature === zcodeValidationPhase) return;
  zcodeValidationPhase = signature;
  process.stderr.write('ZCODE_REMINDER ' + JSON.stringify(record) + '\n');
}

function syncZcodeAnimationSettings(force = false) {
  const state = zcodeNotifications?.getState();
  if (!state) return;
  const next = { source: 'zcode', enabled: state.connected === true, generation: state.generation,
    pageEpoch: codexPageEpoch, activeTaskCount: state.activeCount };
  if (zcodeSentSettings && zcodeSentSettings.generation !== next.generation) {
    clearZcodePresentation(); zcodeAlertQueue = []; zcodeRenderer = null;
  }
  if (!anyCompanionTaskActive()) thoughts?.hide();
  if (!codexPageReady || !petWindow || petWindow.isDestroyed()) return;
  if (!force && JSON.stringify(zcodeSentSettings) === JSON.stringify(next)) return;
  zcodeSentSettings = next;
  petWindow.webContents.send('pet:codex-settings', next);
  recordZcodeReminder(next.enabled ? (state.activeCount ? 'processing' : 'listening') : 'disabled', { activeCount: state.activeCount });
}

function clearZcodePresentation() {
  clearTimeout(zcodePresentationTimer); zcodePresentationTimer = null;
  const previous = zcodePresentation; zcodePresentation = null;
  if (hostMotion?.owner === 'zcode') {
    clearSpriteMotionTimer(); restoreDogSpriteBounds(); windowMotion?.stop(); hostMotion = null;
  }
  if (previous) sendCodexCommand({ command: 'task-cancel', source: 'zcode', alertId: previous.id,
    generation: previous.generation, pageEpoch: previous.pageEpoch, ...(previous.token ? { token: previous.token } : {}) });
  if (dialogue?.dismissProviderTask('zcode')) hideBubble();
}

function enqueueZcodeAlert(alert) {
  recordZcodeReminder(alert.kind);
  if (alert.kind !== 'completed') return;
  zcodeAlertQueue.push({ id: alert.id, generation: alert.epoch, kind: 'completed', motion: 'hop',
    text: 'ZCode 有新结果', expiresAt: Date.now() + 30000 });
  zcodeAlertQueue = zcodeAlertQueue.slice(-16);
  pumpZcodePresentation();
}

function pumpZcodePresentation() {
  const state = zcodeNotifications?.getState();
  zcodeAlertQueue = zcodeAlertQueue.filter(alert => alert.expiresAt > Date.now() && alert.generation === state?.generation);
  if (zcodePresentation || workbuddyPresentation || codexPresentation || !zcodeAlertQueue.length || !state?.connected || !codexHostAvailable() ||
    zcodeRenderer?.available !== true || zcodeRenderer.generation !== state.generation || zcodeRenderer.pageEpoch !== codexPageEpoch) return;
  const alert = zcodeAlertQueue.shift();
  zcodePresentation = { ...alert, pageEpoch: codexPageEpoch };
  sendCodexCommand({ command: 'task', source: 'zcode', alertId: alert.id, generation: alert.generation,
    pageEpoch: codexPageEpoch, motion: alert.motion, kind: alert.kind });
  zcodePresentationTimer = setTimeout(clearZcodePresentation, 12000);
  zcodePresentationTimer.unref?.();
}

function acceptZcodeMotionReady(event, request) {
  const alert = zcodePresentation, state = zcodeNotifications?.getState();
  if (!fromPetWindow(event) || event.senderFrame !== event.sender.mainFrame || !alert || !state?.connected ||
    !Number.isSafeInteger(request?.token) || request.token <= 0 || request.action !== alert.motion ||
    request.alertId !== alert.id || request.generation !== alert.generation || request.generation !== state.generation ||
    request.pageEpoch !== codexPageEpoch || alert.pageEpoch !== codexPageEpoch || !codexHostAvailable()) return;
  if (alert.token) return;
  const spriteClip = dogCodexSpriteClip(request.action);
  if (spriteClip && request.durationMs !== spriteClip.durationMs) {
    clearZcodePresentation(); return;
  }
  alert.token = request.token; thoughts?.hide();
  const show = () => { const payload = dialogue.offerProviderTask({ ...alert, provider: 'zcode' }, performance.now()); if (payload) showBubble(payload); };
  recordZcodeReminder('animation-ready');
  if (spriteClip) {
    windowMotion.stop({ notify: false }); prepareDogSpriteBounds(spriteClip);
    hostMotion = { owner: 'zcode', token: request.token, action: request.action, spriteAction: spriteClip.id, anchor: petWindow.getBounds() };
    clearSpriteMotionTimer();
    const epoch = spriteMotionEpoch, completion = { ...request, source: 'zcode', spriteAction: spriteClip.id };
    spriteMotionTimer = setTimeout(() => { if (epoch === spriteMotionEpoch) finishCodexSpriteMotion(completion, true); }, spriteClip.durationMs + 2000);
    spriteMotionTimer.unref?.(); show(); return;
  }
  hostMotion = { owner: 'zcode', token: request.token, action: request.action, anchor: petWindow.getBounds() };
  const bounds = petWindow.getBounds(), appearance = effectiveCustomization(settings.customization).appearance;
  // The renderer resolves the current skin's task action. Keep the same bounded
  // duration contract as Codex, including its known sheep bridge paths.
  const durationMs = taskSkinMotionDuration(request);
  if (!windowMotion.start({ token: request.token, action: request.action, durationMs: appearance.shape === 'soft-orb'
    ? SoftOrbModel.duration(SoftOrbModel.actionForMotion(request.action, 'codex', 'completed')) : durationMs,
    visualOnly: appearance.shape === 'soft-orb', side: PetFacing.resolve(bounds, screen.getDisplayMatching(bounds).workArea) })) {
    clearZcodePresentation(); return;
  }
  show();
}

function taskSkinMotionDuration(request) {
  const appearance = effectiveCustomization(settings.customization).appearance;
  const theme = SheepTheme.resolveTheme(appearance.sheepTheme, new Date());
  const sheepAction = appearance.shape === 'new-year-sheep' ? SheepSkin.resolveAction(request.action, theme, 'codex') : null;
  const sheepTheme = sheepAction && require('./assets/sheep/manifest.json').themes[theme];
  const clip = sheepTheme?.actions[sheepAction];
  const baseDuration = clip?.durations.reduce((sum, ms) => sum + ms, 0);
  const legalDurations = [baseDuration];
  const reversePrefixes = bridge => {
    let sum = 0;
    return (bridge?.durations || []).map(ms => (sum += ms)).slice(1);
  };
  let leadingDurations;
  const targetWorking = sheepAction === 'working' || Boolean(clip?.startsAtWorking);
  if (targetWorking) {
    let sum = 0;
    const workHolds = sheepTheme?.workingTransition?.durations || [];
    leadingDurations = [...workHolds].reverse().map(ms => (sum += ms)).slice(1);
    if (workHolds.length) {
      const fullWork = workHolds.reduce((total, ms) => total + ms, 0);
      leadingDurations.push(...reversePrefixes(sheepTheme.idleTransition).map(ms => ms + fullWork));
      leadingDurations.push(...reversePrefixes(sheepTheme.sleepTransition).map(ms => ms + fullWork));
    }
  } else {
    leadingDurations = [...reversePrefixes(sheepTheme?.idleTransition), ...reversePrefixes(sheepTheme?.workingTransition), ...reversePrefixes(sheepTheme?.sleepTransition)];
  }
  // Only finite A/B/work/sleep bridge paths are legal; retain every bridge endpoint hold.
  const skipFirstHold = (targetWorking ? clip?.startsAtWorking : clip?.startsAtIdle) ? clip.durations[0] : 0;
  legalDurations.push(...leadingDurations.map(ms => baseDuration + ms - skipFirstHold));
  const durationMs = Number.isInteger(request.durationMs) && legalDurations.includes(request.durationMs)
    ? request.durationMs : baseDuration;
  return durationMs;
}

function acceptWorkBuddyMotionReady(event, request) {
  const alert = workbuddyPresentation, state = workbuddyNotifications?.getState();
  if (!fromPetWindow(event) || event.senderFrame !== event.sender.mainFrame || !alert || !state?.connected ||
    !Number.isSafeInteger(request?.token) || request.token <= 0 || request.action !== alert.motion ||
    request.alertId !== alert.id || request.generation !== alert.generation || request.generation !== state.generation ||
    request.pageEpoch !== codexPageEpoch || alert.pageEpoch !== codexPageEpoch || !codexHostAvailable()) return;
  if (alert.token) return;
  const spriteClip = dogCodexSpriteClip(request.action);
  if (spriteClip && request.durationMs !== spriteClip.durationMs) {
    clearWorkBuddyPresentation(); return;
  }
  alert.token = request.token; thoughts?.hide();
  const show = () => { const payload = dialogue.offerProviderTask({ ...alert, provider: 'workbuddy' }, performance.now()); if (payload) showBubble(payload); };
  recordWorkBuddyReminder('animation-ready');
  if (spriteClip) {
    windowMotion.stop({ notify: false }); prepareDogSpriteBounds(spriteClip);
    hostMotion = { owner: 'workbuddy', token: request.token, action: request.action, spriteAction: spriteClip.id, anchor: petWindow.getBounds() };
    clearSpriteMotionTimer();
    const epoch = spriteMotionEpoch, completion = { ...request, source: 'workbuddy', spriteAction: spriteClip.id };
    spriteMotionTimer = setTimeout(() => { if (epoch === spriteMotionEpoch) finishCodexSpriteMotion(completion, true); }, spriteClip.durationMs + 2000);
    spriteMotionTimer.unref?.(); show(); return;
  }
  hostMotion = { owner: 'workbuddy', token: request.token, action: request.action, anchor: petWindow.getBounds() };
  const bounds = petWindow.getBounds(), appearance = effectiveCustomization(settings.customization).appearance;
  // The renderer resolves the current skin's task action. Keep the same bounded
  // duration contract as Codex, including its known sheep bridge paths.
  const durationMs = taskSkinMotionDuration(request);
  if (!windowMotion.start({ token: request.token, action: request.action, durationMs: appearance.shape === 'soft-orb'
    ? SoftOrbModel.duration(SoftOrbModel.actionForMotion(request.action, 'codex', 'completed')) : durationMs,
    visualOnly: appearance.shape === 'soft-orb', side: PetFacing.resolve(bounds, screen.getDisplayMatching(bounds).workArea) })) {
    clearWorkBuddyPresentation(); return;
  }
  show();
}

function syncCodexSettings(snapshot, force = false) {
  if (!snapshot) return;
  const activeTaskCount = snapshot.enabled === true && Array.isArray(snapshot.tasks?.items)
    ? snapshot.tasks.items.filter(task => task?.state === 'active').length
    : 0;
  const next = { enabled: snapshot.enabled, generation: snapshot.generation,
    pageEpoch: codexPageEpoch, activeTaskCount };
  if ((!next.enabled || activeTaskCount === 0) && workBuddyActiveCount() === 0 && (zcodeNotifications?.getState().activeCount || 0) === 0) thoughts?.hide();
  if (codexNotice?.generation !== next.generation) codexNotice = null;
  // 导航清理会同步触发状态更新；新页面代次只能在新页面 ready 后发送。
  if (!codexPageReady || !petWindow || petWindow.isDestroyed()) return;
  if (!force && codexSentSettings?.enabled === next.enabled && codexSentSettings?.generation === next.generation &&
    codexSentSettings?.pageEpoch === next.pageEpoch && codexSentSettings?.activeTaskCount === next.activeTaskCount) return;
  const connectionChanged = !codexSentSettings || codexSentSettings.enabled !== next.enabled ||
    codexSentSettings.generation !== next.generation || codexSentSettings.pageEpoch !== next.pageEpoch;
  if (connectionChanged) codexRenderer = null;
  codexSentSettings = next;
  petWindow.webContents.send('pet:codex-settings', next);
}

function presentCodexAlert(alert) {
  const current = codexCompanion?.getSnapshot({ includeTrends: false }).currentAlert;
  if (!canPresentCodex() || current?.id !== alert.id || current.generation !== alert.generation) return;
  codexPresentation = { ...current, pageEpoch: codexPageEpoch };
  sendCodexCommand({ command: 'codex', alertId: current.id, generation: current.generation, pageEpoch: codexPageEpoch, motion: current.motion, kind: current.kind });
}

function initializeCodexCompanion(options = {}) {
  codexCompanion?.close();
  codexThreadOpener = IS_SMOKE_TEST && typeof options.openThread === 'function' ? options.openThread : url => shell.openExternal(url);
  codexNow = options.now || Date.now;
  codexSentSettings = null;
  codexCompanion = createCodexCompanion({ ...options, ...(IS_STORE_BUILD ? { createConnection: storeRuntime.createCodexConnection } : {}), now: codexNow,
    completionMotions:()=>dogCodexSpriteClip('bow')?['hop','spin','bow']:['hop','spin'],
    history: options.history || createQuotaHistory({ filePath: path.join(app.getPath('userData'), 'codex-status-history.json'),
      now: codexNow, onError: error => writeError('Codex 趋势记录', error) }), schedule: options.schedule || setTimeout,
    ignoreTask: id => chat?.ownsThread(id) === true,
    ignoreThread: row => typeof row?.cwd === 'string' && row.cwd.length > 0 &&
      path.resolve(row.cwd) === path.join(app.getPath('userData'), 'chat-workspace'),
    cancel: options.cancel || clearTimeout, canPresent: canPresentCodex, onAlert: presentCodexAlert,
    onAlertUpdate: alert => {
      const payload = dialogue?.updateCodex(alert, performance.now());
      if (payload) showBubble(payload);
    },
    onClear: clearCodexPresentation,
    onChange: snapshot => { notifyStoreConnections(); syncCodexSettings(snapshot); syncQuotaLabel(snapshot); syncQuotaFunEntry(); syncCodexDetails(snapshot); refreshTrayMenu(); }
  });
  codexCompanion.setPreferences({
    taskNameInAlerts: settings?.codexTaskNameInAlerts === true,
    quotaAlwaysVisible: settings?.codexQuotaAlwaysVisible === true,
    quotaPeriod: settings?.codexQuotaPeriod
  });
  codexCompanion.setQuietMode(pomodoroQuiet);
}

function codexDetailModel(snapshot, action, period) {
  const card = buildQuotaLabelModel(snapshot, { period: quotaDisplayConfig().style === 'card' ? settings?.codexQuotaPeriod : 'auto',
    size: settings?.codexQuotaLabelSize, showExtraCredits: settings?.codexShowExtraCredits }, codexNow());
  const selected = card.items.find(item => item.windowMinutes === period) || card.items[0];
  const model = buildCodexDetailsModel(snapshot, { action, period: selected?.windowMinutes || period,
    appearance: settings?.codexQuotaAppearance }, codexNow());
  return { ...model, action, generation: snapshot.generation, items: model.items.filter(item => card.items.some(row => row.windowMinutes === item.windowMinutes)),
    colorMode: settings?.colorMode === 'accessible' ? 'accessible' : 'standard',
    ...(codexDetailReturn ? { returnToTrend: true, returnPeriod: codexDetailReturn.period } : {}) };
}

function syncCodexDetails(snapshot = codexCompanion?.getSnapshot()) {
  if (!codexDetails?.isVisible()) return;
  if (isQuitting || screenLocked || snapshot?.enabled !== true) { codexDetails.close(); return; }
  codexDetails.update(codexDetailModel(snapshot, codexDetails.getAction(), codexDetails.getPeriod()));
}

function openCodexDetails(action, period) {
  if (!CODEX_DETAIL_ACTIONS.has(action) || isQuitting || screenLocked || settings?.codexEnabled !== true || !codexDetails) return false;
  workbuddyDetails?.close();
  apiBalanceDetails?.close();
  quotaGuard?.close();
  if (action === 'opportunities' && codexDetails.getAction() === 'trend' && codexDetails.isVisible()) {
    codexDetailReturn = { period: codexDetails.getPeriod() };
  } else if (action !== 'opportunities' || !codexDetails.isVisible()) codexDetailReturn = null;
  return codexDetails.open(codexDetailModel(codexCompanion.getSnapshot(), action, period));
}

function fromQuotaLabel(event) {
  const win = quotaLabel?.getWindow();
  return Boolean(win && event?.sender === win.webContents && event.senderFrame === event.sender.mainFrame &&
    event.sender.getURL() === pathToFileURL(path.join(__dirname, 'quota-label.html')).href);
}

function canShowQuotaGuard() {
  if (FIRST_RELEASE) {
    if (settings?.quotaFunEnabled === false || isQuitting || screenLocked || pomodoroQuiet || shortcutWindow?.isPresenting() ||
      chatWindow?.isVisible() || codexDetails?.isVisible() || workbuddyDetails?.isVisible() || apiBalanceDetails?.isVisible() ||
      presentationSuppressed() || !petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) return false;
    if (quotaGuardSource === 'workbuddy') return settings.workbuddyEnabled === true && settings.workbuddyQuotaAlwaysVisible !== false;
    if (quotaGuardSource === 'api') return settings.openaiApiAlwaysVisible === true;
    if (quotaGuardSource === 'balance') return settings.apiBalanceEnabled === true && settings.apiBalanceAlwaysVisible !== false;
    if (quotaGuardSource === 'zcode') return settings.zcodeEnabled === true && settings.zcodeQuotaAlwaysVisible !== false;
    return settings.codexEnabled === true && settings.codexQuotaAlwaysVisible === true;
  }
  if (quotaGuardSource === 'zcode') return Boolean(!isQuitting && !screenLocked && !shortcutWindow?.isPresenting()
    && settings?.zcodeEnabled === true && settings.zcodeQuotaAlwaysVisible === true && settings.zcodeQuotaFunEnabled !== false
    && !chatWindow?.isVisible() && !codexDetails?.isVisible() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible() && !presentationSuppressed()
    && zcodeLink?.isEnabled() && zcodeLink.isCardAvailable());
  if (quotaGuardSource === 'workbuddy') return Boolean(!FIRST_RELEASE && !isQuitting && !screenLocked && !shortcutWindow?.isPresenting() && settings?.workbuddyEnabled && settings.workbuddyQuotaAlwaysVisible !== false && settings.workbuddyQuotaFunEnabled !== false && !chatWindow?.isVisible() && !codexDetails?.isVisible() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible() && !presentationSuppressed() && petWindow?.isVisible());
  return Boolean(!isQuitting && !screenLocked && !shortcutWindow?.isPresenting() && settings?.codexEnabled === true &&
    settings.codexQuotaAlwaysVisible === true && settings.codexQuotaFunEnabled !== false &&
    !chatWindow?.isVisible() && !codexDetails?.isVisible() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible() && !zcodeLink?.isDetailsVisible() &&
    !presentationSuppressed() && petWindow && !petWindow.isDestroyed() && petWindow.isVisible());
}

function zcodeGuardEntryAvailable() {
  return Boolean(!quotaLabel?.isGuardEntryVisible?.({includeStaged:true}) && !(quotaGuard?.isVisible() && quotaGuardSource === 'codex'));
}

function syncQuotaFunEntry() {
  if (!FIRST_RELEASE || !quotaFunEntry) return;
  const controllers = quotaCardControllers(), visible = {}, eligible = {}, models = {}, playable = {};
  const { safeGuardEntryModel } = require('./lib/workbuddy-guard-entry-window');
  const suppressed = !settings?.quotaFunEnabled || isQuitting || screenLocked || pomodoroQuiet ||
    !petWindow || petWindow.isDestroyed() || !petWindow.isVisible() || quotaPopups.isBlocked() ||
    presentationSuppressed() || quotaGuard?.isVisible() || chatWindow?.isVisible() || shortcutWindow?.isPresenting() ||
    codexDetails?.isVisible() || workbuddyDetails?.isVisible() || apiBalanceDetails?.isVisible() ||
    quotaCardGroupTransition?.isActive();
  if (!suppressed) for (const [source, controller] of Object.entries(controllers)) {
    const bounds = controller?.getVisibleBounds?.();
    if (!bounds || quotaCardCollected(source)) continue;
    visible[source] = bounds;
    const model = safeGuardEntryModel(source === 'codex' ? { ...quotaLabelModel(), sourceId: 'codex' }
      : source === 'zcode' ? { ...buildZcodeQuotaLabelModel(zcodeLink.getSnapshot({ includeTrends: false }), { size: settings.zcodeQuotaLabelSize }), sourceId: 'zcode' }
      : { state: 'ready', items: [], practice: true, sourceId: source });
    if (!model) continue;
    eligible[source] = bounds; models[source] = model;
    playable[source] = model.practice === true || model.items[0]?.remaining > 0;
  }
  const carrier = require('./lib/quota-fun-carrier').selectQuotaFunCarrier({
    order: quotaCardConfig().order, enabled: !suppressed, visible: eligible, playable });
  if (!carrier) { quotaFunCarrier = null; quotaFunEntry.hide(); return; }
  quotaFunCarrier = carrier.source;
  quotaFunEntry.show(carrier.bounds, screen.getDisplayMatching(carrier.bounds).workArea,
    [petWindow.getBounds(), quotaObstacleBounds(), ...Object.values(visible)], edgeTuck?.getPresentation().side, models[carrier.source]);
}

function setQuotaFunEnabled(value) {
  if (!settings || typeof value !== 'boolean' || isQuitting) return false;
  settings = saveSettings(settingsFile, { ...settings, quotaFunEnabled: value });
  if (!value) quotaGuard?.close();
  else if (FIRST_RELEASE) void quotaGuard?.prewarm().catch(error => writeError('守护战准备', error));
  syncQuotaFunEntry(); refreshTrayMenu(); return true;
}

function closeCodexQuotaGuard() { if (quotaGuardSource === 'codex') quotaGuard?.close(); }

function syncZcodeQuotaGuard() {
  if (quotaGuardSource !== 'zcode' || !quotaGuard?.isVisible()) return;
  if (!canShowQuotaGuard()) quotaGuard.close();
  else quotaGuard.update(buildZcodeQuotaLabelModel(zcodeLink.getSnapshot({ includeTrends: false }), { size: settings.zcodeQuotaLabelSize }));
}

function openQuotaGuard(source = 'codex') {
  quotaGuardOpenAt = Date.now();
  if (source === 'zcode' && !zcodeGuardEntryAvailable()) return false;
  const previous = quotaGuardSource;
  quotaGuardSource = source === true || source === 'workbuddy' ? 'workbuddy' : ['zcode','api','balance'].includes(source) ? source : 'codex';
  if (!canShowQuotaGuard() || !quotaGuard) { quotaGuardSource = previous; return false; }
  const requestedSource = quotaGuardSource;
  const model = ['workbuddy','api','balance'].includes(requestedSource) ? { state: 'ready', items: [], practice: true }
    : requestedSource === 'zcode' ? buildZcodeQuotaLabelModel(zcodeLink.getSnapshot({ includeTrends: false }), { size: settings.zcodeQuotaLabelSize }) : quotaLabelModel();
  // Reused game windows have no loading/pending blocker. Suppress cards before
  // open's synchronous visibility callbacks can restore or rearrange siblings.
  const release = quotaPopups.acquire();
  try {
    // Hiding sibling cards may close an old presentation synchronously.
    // Keep the source/model of the entry that the user actually clicked.
    quotaGuardSource = requestedSource;
    const opened = quotaGuard.open(model);
    if (!opened) quotaGuardSource = previous;
    return opened;
  } finally { release(); }
}

async function openCodexDetailThread(id, turnId) {
  if (!isTaskId(id) || isQuitting || screenLocked || !codexDetails?.isVisible()) return false;
  const action = codexDetails.getAction();
  if (!['tasks', 'results'].includes(action)) return false;
  const snapshot = codexCompanion?.getSnapshot();
  if (snapshot?.enabled !== true) return false;
  const model = codexDetailModel(snapshot, action, codexDetails.getPeriod());
  const row = model[action]?.find(task => task.id === id && !task.unavailable &&
    (action !== 'results' || task.turnId === turnId));
  if (!row) return false;
  try {
    await codexThreadOpener(`codex://threads/${id.toLowerCase()}`);
    const current = codexCompanion?.getSnapshot();
    if (current?.generation === snapshot.generation && current.enabled === true) codexCompanion.markRead(id, row.turnId);
    return true;
  } catch (error) { writeError('打开 Codex 会话', error); return false; }
}

function setCodexPreference(name, value) {
  // Legacy callers share the application appearance; it does not depend on Codex.
  if (name === 'codexQuotaAppearance') return setInterfaceAppearance(value);
  if (!settings || settings.codexEnabled !== true || !codexCompanion || isQuitting) return false;
  const allowed = new Set([
    'codexTaskNameInAlerts', 'codexQuotaAlwaysVisible', 'codexQuotaPeriod', 'codexQuotaLabelSize',
    'codexShowExtraCredits', 'codexQuotaFunEnabled'
  ]);
  if (!allowed.has(name)) return false;
  const previous = settings[name];
  let next;
  if (name === 'codexQuotaPeriod') {
    next = ['auto', 'fiveHour', 'weekly'].includes(value) ? value : previous;
  } else if (name === 'codexQuotaLabelSize') {
    next = ['standard', 'compact'].includes(value) ? value : previous;
  } else {
    next = Boolean(value);
  }
  if (previous === next) return false;
  settings[name] = next;
  try { persistSettings(); }
  catch (_) {
    settings[name] = previous;
    refreshTrayMenu();
    return false;
  }
  codexCompanion.setPreferences({
    taskNameInAlerts: settings.codexTaskNameInAlerts,
    quotaAlwaysVisible: settings.codexQuotaAlwaysVisible,
    quotaPeriod: settings.codexQuotaPeriod
  });
  syncQuotaLabel(codexCompanion.getSnapshot());
  syncCodexDetails();
  refreshTrayMenu();
  return true;
}

function setCodexTaskNameInAlerts(enabled) {
  return setCodexPreference('codexTaskNameInAlerts', enabled);
}

async function setCodexEnabled(enabled) {
  if (!codexCompanion || isQuitting) return false;
  if (enabled !== true) {
    codexConsentToken++;
    finishCodexConsent(false);
    const changed = settings.codexEnabled === true;
    settings.codexEnabled = false;
    if (changed) {
      try { quotaLabel?.destroy(); } catch (error) { reportQuotaError('额度标签销毁', error); }
      closeCodexQuotaGuard();
      codexDetails?.close();
    }
    // 停止读取不依赖磁盘写入成功；保存失败也必须先释放连接和计时器。
    await codexCompanion.setEnabled(false);
    syncQuotaLabel(codexCompanion.getSnapshot());
    if (changed) {
      try { persistSettings(); codexPreferenceWarning = null; }
      catch (_) { codexPreferenceWarning = '联动已关闭，但未保存；重启可能恢复开启'; }
    }
    refreshTrayMenu();
    return true;
  }
  if (screenLocked || settings.codexEnabled || codexConsentFlight) return false;
  const token = ++codexConsentToken;
  const flight = {};
  codexConsentFlight = flight;
  try {
    const accepted = await requestCodexConsent();
    if (!accepted || token !== codexConsentToken || isQuitting || screenLocked) return false;
    const previous = {
      codexEnabled: settings.codexEnabled,
      codexTaskNameInAlerts: settings.codexTaskNameInAlerts,
      codexQuotaAlwaysVisible: settings.codexQuotaAlwaysVisible
    };
    // A user-confirmed off → on action enables both visible companion features.
    // Startup keeps explicit saved choices; turning off only stops the connection.
    settings.codexEnabled = true;
    settings.codexTaskNameInAlerts = true;
    settings.codexQuotaAlwaysVisible = true;
    try { persistSettings(); codexPreferenceWarning = null; }
    catch (_) {
      Object.assign(settings, previous);
      codexPreferenceWarning = '未能保存设置，Codex 联动仍保持关闭';
      return false;
    }
    codexCompanion.setPreferences({
      taskNameInAlerts: settings.codexTaskNameInAlerts,
      quotaAlwaysVisible: settings.codexQuotaAlwaysVisible,
      quotaPeriod: settings.codexQuotaPeriod
    });
    await codexCompanion.setEnabled(true);
    syncQuotaLabel(codexCompanion.getSnapshot());
    return true;
  } catch (_) {
    // 不记录来自系统或 Codex 的原始错误内容。
    return false;
  } finally {
    if (codexConsentFlight === flight) codexConsentFlight = null;
    refreshTrayMenu();
  }
}

function bindCodexMenu(items) {
  return items.map(({ action, submenu, ...item }) => ({ ...item,
    ...(submenu ? { submenu: bindCodexMenu(submenu) } : {}),
    ...(action ? { click: () => routeCodexAction(action) } : {})
  }));
}

async function routeCodexAction(descriptor) {
  const snapshot = codexCompanion?.getSnapshot();
  const action = resolveCodexAction(snapshot, descriptor, codexNow());
  if (!action || isQuitting) return false;
  if (action.type === 'refresh') { await codexCompanion.refresh(); return true; }
  if (action.type === 'dismiss') return codexCompanion.dismiss(action.alertId, descriptor.generation);
  if (action.type === 'show-results') {
    const items = buildCodexResultMenu(snapshot, action.alertId, codexNow());
    return items.length > 0 && popupPetMenu(bindCodexMenu(items));
  }
  if (descriptor.scope === 'alert') codexCompanion.dismiss(descriptor.alertId, descriptor.generation);
  if (action.type === 'open-task') {
    try {
      await codexThreadOpener(action.url);
      if (codexCompanion?.getSnapshot().generation === snapshot.generation) codexCompanion.markRead(action.taskId);
      if (descriptor.scope === 'result') codexCompanion.dismiss(descriptor.alertId, descriptor.generation);
    } catch (_) {
      const current = codexCompanion?.getSnapshot();
      if (current?.enabled && current.generation === snapshot.generation) {
        codexNotice = { generation: current.generation, text: '无法打开 Codex，请确认已安装' };
        refreshTrayMenu();
      }
    }
  }
  return true;
}

function persistSettings() {
  settings = saveSettings(settingsFile, settings);
}

function setColorMode(value) {
  if (!settings || isQuitting || !['standard', 'accessible'].includes(value) || settings.colorMode === value) return false;
  const previous = settings.colorMode;
  settings.colorMode = value;
  try { persistSettings(); }
  catch (error) {
    settings.colorMode = previous;
    writeError('保存界面配色', error);
    refreshTrayMenu();
    return false;
  }
  colorModes.sync();
  syncHydrationState();
  notesCompanion?.syncAppearance();
  refreshTrayMenu();
  return true;
}

function setUiTheme(value) {
  if (!settings || isQuitting || !['green', 'blue', 'purple'].includes(value) || settings.uiTheme === value) return false;
  const previous = settings.uiTheme;
  settings.uiTheme = value;
  try { persistSettings(); }
  catch (error) {
    settings.uiTheme = previous;
    writeError('保存主题色', error);
    refreshTrayMenu();
    return false;
  }
  colorModes.sync();
  syncHydrationState();
  refreshTrayMenu();
  return true;
}

function getNotesAppearance() {
  return settings?.codexQuotaAppearance === 'dark' || settings?.codexQuotaAppearance === 'system' && nativeTheme?.shouldUseDarkColors ? 'dark' : 'light';
}

// Keep the old programmatic entry point, with the same global behavior as the menu.
function setNotesAppearance(value) {
  return setInterfaceAppearance(value);
}

function setNotesDefaultTab(value) {
  if (!settings || isQuitting || !['note', 'todo'].includes(value) || settings.notesDefaultTab === value) return false;
  const previous = settings.notesDefaultTab;
  settings.notesDefaultTab = value;
  try { persistSettings(); }
  catch (error) {
    settings.notesDefaultTab = previous;
    writeError('保存便签待办默认页面', error);
    refreshTrayMenu();
    return false;
  }
  refreshTrayMenu();
  return true;
}

function setInterfaceAppearance(value) {
  if (!settings || isQuitting ||
    !['system', 'light', 'dark'].includes(value) || settings.codexQuotaAppearance === value) return false;
  const previous = settings.codexQuotaAppearance;
  settings.codexQuotaAppearance = value;
  try { persistSettings(); }
  catch (error) {
    settings.codexQuotaAppearance = previous;
    writeError('保存界面外观', error);
    refreshTrayMenu();
    return false;
  }
  // themeSource is application-wide: system media queries and native controls
  // now follow this choice in standard and accessible modes alike.
  if (nativeTheme) nativeTheme.themeSource = value;
  colorModes.sync();
  syncHydrationState();
  notesCompanion?.syncAppearance();
  syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
  syncCodexDetails();
  refreshTrayMenu();
  return true;
}

function persistWindowPosition() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const bounds = ensureVisibleBounds(petWindow.getBounds(), screen.getAllDisplays(), screen.getPrimaryDisplay());
  settings.x = bounds.x;
  settings.y = bounds.y;
  persistSettings();
}

// 仅由显式原生 smoke 闭包调用，用于在真实尺寸入口验收后精确还原初始设置。
function restoreSmokePetSettings(value) {
  if (!value || !SIZES[value.size] ||
    !(value.x === null || Number.isFinite(value.x)) ||
    !(value.y === null || Number.isFinite(value.y))) return false;
  settings.size = value.size;
  settings.x = value.x === null ? null : Math.round(value.x);
  settings.y = value.y === null ? null : Math.round(value.y);
  persistSettings();
  return true;
}

function stopWindowBounce(restorePosition = true) {
  if (!bounceState) return;
  const current = bounceState;
  bounceState = null;
  clearTimeout(current.timer);
  if (
    restorePosition &&
    petWindow &&
    !petWindow.isDestroyed()
  ) {
    petWindow.setPosition(current.x, current.y, false);
  }
}

function stopMotion({ restore = true, notify = true, notifyRenderer = true } = {}) {
  thoughts?.hide();
  clearSpriteMotionTimer();
  dismissCodexPresentation();
  clearWorkBuddyPresentation();
  clearZcodePresentation();
  stopWindowBounce(restore);
  windowMotion.stop({ restore, notify });
  hostMotion = null;
  if (notifyRenderer && petWindow && !petWindow.isDestroyed()) sendCommand('stop');
}

function startWindowBounce() {
  dismissCodexPresentation();
  windowMotion.stop();
  hostMotion = null;
  if (
    bounceState ||
    !petWindow ||
    petWindow.isDestroyed()
  ) {
    return;
  }

  const [x, y] = petWindow.getPosition();
  const width = petWindow.getBounds().width;
  const startedAt = performance.now();
  const state = { x, y, width, startedAt, timer: null };
  bounceState = state;

  const moveNextFrame = () => {
    if (
      bounceState !== state ||
      !petWindow ||
      petWindow.isDestroyed()
    ) {
      return;
    }

    const elapsedMs = performance.now() - state.startedAt;
    if (elapsedMs >= BOUNCE_TOTAL_MS) {
      stopWindowBounce();
      return;
    }

    petWindow.setPosition(
      state.x,
      state.y - bounceOffset(elapsedMs, state.width),
      false
    );
    state.timer = setTimeout(moveNextFrame, 16);
  };

  moveNextFrame();
}

function currentBounds() {
  const size = SIZES[settings.size] || SIZES.medium;
  if (Number.isFinite(settings.x) && Number.isFinite(settings.y)) {
    return ensureVisibleBounds(
      { x: settings.x, y: settings.y, ...size },
      screen.getAllDisplays(),
      screen.getPrimaryDisplay()
    );
  }
  return defaultBounds(screen.getPrimaryDisplay(), settings.size);
}

function makeWindowVisible(notifyRenderer = true) {
  if (!petWindow || petWindow.isDestroyed()) return;
  stopMotion({ notifyRenderer });
  const next = ensureVisibleBounds(
    petWindow.getBounds(),
    screen.getAllDisplays(),
    screen.getPrimaryDisplay()
  );
  petWindow.setBounds(next, false);
  persistWindowPosition();
}

function sendCommand(command) {
  if (!petWindow || petWindow.isDestroyed()) return;
  if (command === 'wake') {
    if (screenLocked || isQuitting) return;
    if (!petWindow.isVisible() || edgeTuck?.getPresentation().mode !== 'free') restorePet();
  }
  if (typeof command !== 'string') {
    if (command?.command === 'sheep-offer') {
      const appearance = effectiveCustomization(settings.customization).appearance;
      const theme = SheepTheme.resolveTheme(appearance.sheepTheme, new Date());
      if (appearance.shape !== 'new-year-sheep' || !((theme === 'halloween' && command.kind === 'candy') || (theme === 'christmas' && command.kind === 'gift'))) return;
      command = { command: 'sheep-offer', kind: command.kind };
    } else if(command?.command==='soft-orb-action'){
      if(effectiveCustomization(settings.customization).appearance.shape!=='soft-orb'||!Object.hasOwn(SoftOrbModel.ACTIONS,command.action))return;
      command={command:'soft-orb-action',action:command.action};
    } else if (command?.command === 'sheep-action') {
      const appearance = effectiveCustomization(settings.customization).appearance;
      if (appearance.shape !== 'new-year-sheep' || !SheepSkin.supportsAction(command.action, SheepTheme.resolveTheme(appearance.sheepTheme, new Date()))) return;
      command = { command: 'sheep-action', action: command.action };
    } else {
      if (command?.command !== 'again' || !getMotion(command.motion)) return;
      command = { command: 'again', motion: command.motion };
    }
  }
  if (command === 'sleep' || command === 'rest') {
    dragState = null;
    stopMotion({ notifyRenderer: false });
  }
  try {
    petWindow.webContents.send('pet:command', command);
  } catch (_) { /* 窗口关闭或渲染进程退出时，停止操作仍需完成。 */ }
}

function sendCompanionSettings() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const descriptor=codexPetDescriptor(settings.customization.appearance);spriteEdgeMapped=Boolean(descriptor?.frameMap);
  dogDreamSkinId=descriptor?.id||null;dogDreamSkinEnabled=isXiaobaiPet(descriptor);dogSpriteDescriptor=dogDreamSkinEnabled?descriptor:null;syncDogDream();
  if(spriteEdgeInk?.id!==descriptor?.id)spriteEdgeInk=null;
  spriteIdleFacing = descriptor?.idleFacing; spriteEdgeHalf = descriptor?.edgeTuck === 'half';
  spriteTuckFraction = spriteEdgeHalf ? spriteHalfTuckFraction(spriteEdgeInk, spriteIdleFacing, petWindow.getBounds()) : descriptor?.edgeTuckFraction;
  petWindow.webContents.send('pet:settings', {
    keepAwake: settings.keepAwake,
    focusQuiet: pomodoroQuiet,
    bubblesEnabled: settings.bubblesEnabled,
    customization: effectiveCustomization(settings.customization),
    quotaDisplay: quotaDisplayConfig(),
    size: settings.size, codexPet: descriptor
  });
}

function setCompanionSetting(name, enabled) {
  if (!['keepAwake', 'bubblesEnabled'].includes(name)) return;
  settings[name] = Boolean(enabled);
  if (name === 'bubblesEnabled') {
    dialogue.setEnabled(settings.bubblesEnabled);
    if (!settings.bubblesEnabled) hideBubble();
  }
  persistSettings();
  tickEdgeNotice(true);
  sendCompanionSettings();
  refreshTrayMenu();
}

function showDialogue(event, sheepAction) {
  if (pomodoroQuiet || shortcutDialogueSuppressed() || screenLocked || chatWindow?.isVisible() || presentationSuppressed() || !petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) return null;
  const appearance = effectiveCustomization(settings.customization).appearance;
  const payload = dialogue.offer(event, performance.now(), { shape: appearance.shape,
    sheepTheme: SheepTheme.resolveTheme(appearance.sheepTheme, new Date()), sheepAction });
  if (payload) { const weatherText = weatherDialogue(typeof event === 'string' ? event : event?.event); if (weatherText) payload.text = weatherText; dismissCodexPresentation(); }
  if (payload) showBubble(payload);
  else if (!dialogue.hasBubble(performance.now())) hideBubble();
  return payload;
}

function calendarInteractionSuppressed() {
  return isQuitting || screenLocked || pomodoroQuiet || !settings?.bubblesEnabled ||
    !petWindow || petWindow.isDestroyed() || !petWindow.isVisible() || petSleepState === 'sleep' ||
    Boolean(dragState || hostMotion || bounceState) || shortcutDialogueSuppressed() || presentationSuppressed() ||
    weatherWindow?.isExpanded?.() || chatWindow?.isVisible() || !dialogue || !bubble || dialogue.hasBubble(performance.now());
}
function notifyCalendarInteraction(packet) {
  if (calendarInteractionSuppressed()) return false;
  const payload = dialogue.offerCalendarReminder(packet.message, performance.now());
  if (!payload) return false;
  if (!showBubble(payload)) { dialogue.dismiss(); return false; }
  if (packet.preview === true && !presentCalendarPreviewBubble(payload)) { hideBubble(); dialogue.dismiss(); return false; }
  if (packet.motion) sendCommand({ command: 'again', motion: packet.motion });
  return true;
}

function setPetSize(sizeName) {
  if (!SIZES[sizeName] || !petWindow || petWindow.isDestroyed()) return;
  stopMotion();
  const current = petWindow.getBounds();
  const size = SIZES[sizeName];
  const proposed = {
    x: Math.round(current.x + (current.width - size.width) / 2),
    y: Math.round(current.y + (current.height - size.height) / 2),
    ...size
  };
  const next = ensureVisibleBounds(
    proposed,
    screen.getAllDisplays(),
    screen.getPrimaryDisplay()
  );
  const side = edgeTuck?.getPresentation().side;
  if (side === 'left' || side === 'right') {
    const area = screen.getDisplayMatching(next).workArea;
    next.x = Math.round(side === 'left' ? area.x : Math.max(area.x, area.x + area.width - next.width));
  }
  const previous = settings;
  settings = { ...settings, size: sizeName, x: next.x, y: next.y };
  try { persistSettings(); }
  catch (error) { settings = previous; throw error; }
  petWindow.setBounds(next, true);
  edgeTuck?.recover();
  sendCompanionSettings();
  if (customizationWindow && !customizationWindow.isDestroyed()) customizationWindow.webContents.send('pet:size', sizeName);
  refreshTrayMenu();
}

function setAlwaysOnTop(enabled) {
  settings.alwaysOnTop = Boolean(enabled);
  safelyInvokeWindow('球球窗口置顶', () => {
    if (petWindow && !petWindow.isDestroyed()) petWindow.setAlwaysOnTop(settings.alwaysOnTop, 'floating');
  });
  safelyInvokeWindow('气泡窗口置顶', () => bubble?.setAlwaysOnTop(settings.alwaysOnTop));
  if (calendarPreviewBubble) raiseCalendarPreviewBubble(calendarPreviewBubble);
  safelyInvokeWindow('额度标签置顶', () => quotaLabel?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('守护战置顶', () => quotaGuard?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('Codex 详情置顶', () => codexDetails?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('API 卡片置顶', () => apiUsageLabel?.setAlwaysOnTop(settings.alwaysOnTop));
  weatherWindow?.setAlwaysOnTop(settings.alwaysOnTop);
  safelyInvokeWindow('WorkBuddy 卡片置顶', () => workbuddyLabel?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('API 余额卡置顶', () => apiBalanceLabel?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('API 余额趋势置顶', () => apiBalanceDetails?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('WorkBuddy 趋势置顶', () => workbuddyDetails?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('边缘提示置顶', () => edgeNoticeWindow?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('聊天面板置顶', () => chatWindow?.setAlwaysOnTop(settings.alwaysOnTop));
  safelyInvokeWindow('ZCode 窗口置顶', () => zcodeLink?.setAlwaysOnTop(settings.alwaysOnTop));
  quotaFunEntry?.setAlwaysOnTop(settings.alwaysOnTop);
  thoughts?.setAlwaysOnTop(settings.alwaysOnTop); dogDream?.setAlwaysOnTop(settings.alwaysOnTop);
  sheepOfferingWindow?.setAlwaysOnTop(settings.alwaysOnTop);
  syncQuotaCardGroup();
  persistSettings();
  refreshTrayMenu();
}

function resetPosition() {
  if (!petWindow || petWindow.isDestroyed()) return;
  dragState = null;
  stopMotion();
  edgeTuck?.restore();
  petWindow.showInactive();
  const next = defaultBounds(screen.getPrimaryDisplay(), settings.size);
  petWindow.setBounds(next, true);
  settings.x = next.x;
  settings.y = next.y;
  persistSettings();
}

let storeLoginItemController;
function storeLoginItems() {
  return storeLoginItemController ||= require('./lib/login-item-controller').createLoginItemController({app});
}
function loginItemEnabled() {
  return IS_APP_STORE_BUILD ? storeLoginItems().getState().enabled : app.isPackaged && app.getLoginItemSettings().openAtLogin;
}

function setOpenAtLogin(enabled) {
  if (IS_APP_STORE_BUILD) {
    const result=storeLoginItems().setEnabled(Boolean(enabled),{userInitiated:true});
    refreshTrayMenu();
    if(!result.accepted)void electronDialog.showMessageBox({type:'info',title:'开机自动启动',message:result.message,buttons:['知道了']});
    return;
  }
  if (!app.isPackaged) return;
  app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
  const actual = app.getLoginItemSettings().openAtLogin;
  if (actual !== Boolean(enabled)) {
    writeError('开机启动回读不一致', {code:'LOGIN_SETTING_MISMATCH'});
  }
  refreshTrayMenu();
}

function sizeMenu() {
  return [
    ['micro', '袖珍（60 × 60）'],
    ['tiny', '迷你（80 × 80）'],
    ['compact', '紧凑（108 × 108）'],
    ['small', '标准（120 × 120）'],
    ['medium', '大（180 × 180）'],
    ['large', '特大（260 × 260）']
  ].map(([value, label]) => ({
    label,
    type: 'radio',
    checked: settings.size === value,
    click: () => setPetSize(value)
  }));
}

function codexMenu() {
  const cardSettingsEnabled = settings.codexEnabled === true && quotaDisplayConfig().style === 'card';
  return {
    id: 'codex-menu',
    label: 'Codex 与 API',
    submenu: [
      {
        id: 'codex-enabled', label: '启用 Codex 联动', type: 'checkbox', checked: settings.codexEnabled === true,
        click: item => { const enabled = item.checked; item.checked = settings.codexEnabled === true;
          void setCodexEnabled(enabled); }
      },
      { type: 'separator' },
      {
        id: 'codex-task-names', label: '任务完成提醒显示名称', type: 'checkbox',
        enabled: settings.codexEnabled === true, checked: settings.codexTaskNameInAlerts === true,
        click: item => { const enabled = item.checked; item.checked = settings.codexTaskNameInAlerts === true;
          setCodexTaskNameInAlerts(enabled); }
      },
      {
        id: 'codex-quota-visible', label: '显示 Codex 额度', type: 'checkbox',
        enabled: settings.codexEnabled === true, checked: settings.codexQuotaAlwaysVisible === true,
        click: item => { const enabled = item.checked; item.checked = settings.codexQuotaAlwaysVisible === true;
          setCodexPreference('codexQuotaAlwaysVisible', enabled); }
      },
      ...(!FIRST_RELEASE ? [{
        id: 'codex-quota-fun', label: '额度趣味互动', type: 'checkbox',
        enabled: settings.codexEnabled === true, checked: settings.codexQuotaFunEnabled !== false,
        click: item => { const enabled = item.checked; item.checked = settings.codexQuotaFunEnabled !== false;
          setCodexPreference('codexQuotaFunEnabled', enabled); }
      }] : []),
      { id: 'codex-quota-settings', label: '经典额度卡设置', enabled: cardSettingsEnabled, submenu: [
        {
          id: 'codex-extra-credits', label: '显示额外点数', type: 'checkbox',
          enabled: cardSettingsEnabled, checked: settings.codexShowExtraCredits !== false,
          click: item => { const enabled = item.checked; item.checked = settings.codexShowExtraCredits !== false;
            setCodexPreference('codexShowExtraCredits', enabled); }
        },
        {
          id: 'codex-quota-period', label: '额度周期', enabled: cardSettingsEnabled,
          submenu: [
            ['auto', 'codex-quota-auto', '自动（按当前套餐）'],
            ['fiveHour', 'codex-quota-five-hour', '5 小时'],
            ['weekly', 'codex-quota-weekly', '周额度']
          ].map(([value, id, label]) => ({
            id, label, type: 'radio', enabled: cardSettingsEnabled,
            checked: settings.codexQuotaPeriod === value,
            click: item => {
              item.checked = settings.codexQuotaPeriod === value;
              setCodexPreference('codexQuotaPeriod', value);
            }
          }))
        },
        {
          id: 'codex-quota-label-size', label: '额度卡片大小', enabled: cardSettingsEnabled,
          submenu: [
            ['standard', 'codex-quota-label-standard', '标准'],
            ['compact', 'codex-quota-label-compact', '小巧']
          ].map(([value, id, label]) => ({
            id, label, type: 'radio', enabled: cardSettingsEnabled,
            checked: settings.codexQuotaLabelSize === value,
            click: item => {
              item.checked = settings.codexQuotaLabelSize === value;
              setCodexPreference('codexQuotaLabelSize', value);
            }
          }))
        },
      ] },
      ...(codexPreferenceWarning
        ? [{ id: 'codex-preference-warning', label: codexPreferenceWarning, enabled: false }]
        : []),
      { type: 'separator' },
      { id: 'openai-api-menu', label: 'OpenAI API', submenu: [
        { id: 'openai-api-usage', label: 'API 费用与用量', click: openApiUsage },
        { id: 'openai-api-visible', label: '显示 API 本月费用卡', type: 'checkbox',
          checked: settings.openaiApiAlwaysVisible === true,
          click: item => { const enabled = item.checked; item.checked = settings.openaiApiAlwaysVisible === true;
            setApiUsageVisible(enabled); } }
      ] },
      { id: 'codex-trend-open', label: '额度与趋势', enabled: settings.codexEnabled === true, click: () => openCodexDetails('trend') },
      { id: 'codex-tasks-open', label: '查看任务', enabled: settings.codexEnabled === true, click: () => openCodexDetails('tasks') },
      ...(settings.codexEnabled ? [{ id: 'codex-status', label: 'Codex 状态', submenu: [
        ...(codexNotice ? [{ label: codexNotice.text, enabled: false }, { type: 'separator' }] : []),
        ...bindCodexMenu(buildCodexMenu(codexCompanion?.getSnapshot(), codexNow()))
      ] }] : [])
    ]
  };
}

function hydrationState() {
  if (!hydration) return null;
  return { ...hydration.view(), days: hydration.history(30), appearance: getNotesAppearance(),
    uiTheme: settings?.uiTheme || 'blue', bubblesEnabled: settings?.bubblesEnabled !== false,
    nativeWidgetAvailable: process.platform === 'darwin' && app.isPackaged &&
      fs.existsSync(path.join(process.resourcesPath, 'QiuqiuWidgetBridge.json')) };
}

function syncHydrationState() {
  const state = hydrationState();
  if (!state) return;
  if (state.card && !screenLocked && !isQuitting) hydrationCard?.show();
  hydrationCard?.sync(state);
  if (globalSettingsWindow && !globalSettingsWindow.isDestroyed()) globalSettingsWindow.webContents.send('hydration:state', state);
}

function configureHydration(patch) {
  return hydration?.configure(patch) === true;
}

function offerHydrationBubble(text, actions, duration) {
  if (isQuitting || screenLocked || presentationSuppressed() || chatWindow?.isVisible() || dragState ||
      !settings?.bubblesEnabled || !petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) return false;
  const payload = dialogue?.offerHydration(text, actions, performance.now(), duration);
  if (!payload) return false;
  if (showBubble(payload)) return true;
  dialogue.dismissHydration();
  return false;
}

function remindHydration() {
  const state = hydration?.view();
  if (!state || state.readError) return false;
  const offered = offerHydrationBubble('喝口水吗？', [
    { id: 'hydration-add', label: `记一杯 ${formatCup(state.cup)}` },
    { id: 'hydration-snooze', label: '10 分钟后' }
  ]);
  if (offered) hydrationBubbleCup = state.cup;
  return offered;
}

function addHydration(ml = hydration?.view().cup, operationId) {
  const id = hydration?.add(ml, operationId);
  if (!id) return false;
  if (dialogue?.dismissHydration()) hideBubble();
  hydrationUndoId = id;
  offerHydrationBubble(`记下啦！＋${formatCup(ml)}`, [{ id: 'hydration-undo', label: '撤销' }], 6500);
  return true;
}

function undoHydration(id = hydration?.view().lastId, expectedDay) {
  if (!hydration?.undo(id, expectedDay)) return false;
  if (id === hydrationUndoId && dialogue?.dismissHydration()) hideBubble();
  return true;
}

function finishHydrationRecordPrompt(confirmed) {
  const prompt = hydrationRecordPrompt;
  if (!prompt) return;
  hydrationRecordPrompt = null;
  try {
    if (!prompt.owner.isDestroyed() && !prompt.owner.webContents.isDestroyed()) {
      prompt.owner.webContents.send('hydration:confirmation', { type: 'close', id: prompt.id });
    }
  } catch (_) {
    // The owner may disappear between the lifetime check and the close event.
  } finally {
    prompt.release();
    prompt.resolve({ response: confirmed ? 1 : 0 });
  }
}

function showHydrationRecordPrompt(owner, content) {
  return new Promise((resolve, reject) => {
    const id = randomUUID();
    hydrationRecordPrompt = { owner, id, resolve, release: quotaPopups.acquire() };
    try { owner.webContents.send('hydration:confirmation', { type: 'open', id, ...content }); }
    catch (error) { finishHydrationRecordPrompt(false); reject(error); }
  });
}

async function confirmHydrationRecordAction(event, action) {
  if (!fromGlobalSettings(event) || !hydration) return { ok: false, error: '请从喝水设置管理今日记录。' };
  if (hydrationRecordConfirmationPending) return { ok: false, error: '请先处理当前的确认。' };
  const owner = globalSettingsWindow;
  const snapshot = hydrationState();
  const recordsRevision = hydration.recordsRevision;
  if (snapshot.readError) return { ok: false, state: snapshot, error: '无法读取喝水记录，请先检查本机记录文件。' };
  const today = snapshot.days.find(day => day.date === snapshot.day);
  if (!today?.entries.length) return { ok: false, state: snapshot, error: '今天还没有饮水记录。' };
  const undo = action === 'undo-confirm';
  const last = today.entries.at(-1);
  const ids = today.entries.map(entry => entry.id);
  let invalidated = false;
  const invalidate = () => {
    invalidated = true;
    if (hydrationRecordPrompt?.owner === owner) finishHydrationRecordPrompt(false);
  };
  const invalidationEvents = [[owner, 'hide'], [owner, 'closed'], [owner, 'minimize'],
    [owner.webContents, 'render-process-gone'], [owner.webContents, 'did-start-navigation'],
    [powerMonitor, 'lock-screen'], [powerMonitor, 'suspend'], [app, 'before-quit']];
  for (const [emitter, name] of invalidationEvents) emitter.on(name, invalidate);
  const stillCurrent = () => !invalidated && owner === globalSettingsWindow && fromGlobalSettings(event);
  hydrationRecordConfirmationPending = true;
  try {
    const answer = await showHydrationRecordPrompt(owner, {
      kind: undo ? 'undo' : 'clear',
      title: undo ? '撤销上一杯' : '清空今日记录',
      description: undo ? '将移除上一杯的饮水记录。' : '将移除今天的全部饮水记录。',
      details: undo ? [
        { label: '记录时间', value: last.time ? `今天 ${last.time}` : '今天（时间未记录）' },
        { label: '撤销杯量', value: formatCup(last.ml) }
      ] : [
        { label: '记录日期', value: `${Number(snapshot.day.slice(5, 7))}月${Number(snapshot.day.slice(8, 10))}日` },
        { label: '记录数量', value: `${ids.length} 条` }
      ],
      change: { label: '今日总量', before: `${today.total.toLocaleString('en-US')} mL`,
        after: `${(undo ? today.total - last.ml : 0).toLocaleString('en-US')} mL` },
      note: undo ? '其他饮水记录和喝水设置将保留。' : '历史饮水记录和喝水设置将保留。',
      confirmLabel: undo ? '确认撤销' : '确认清空'
    });
    if (!stillCurrent()) return { ok: false, cancelled: true };
    if (answer.response !== 1) return { ok: false, cancelled: true, state: hydrationState() };
    const current = hydrationState();
    const currentToday = current.days.find(day => day.date === current.day);
    if (current.readError || hydration.recordsRevision !== recordsRevision || current.day !== snapshot.day || !currentToday ||
        (undo ? current.lastId !== last.id : currentToday.entries.length !== ids.length ||
          currentToday.entries.some((entry, index) => entry.id !== ids[index]))) {
      return { ok: false, state: current, error: '记录已更新，请重新确认。' };
    }
    const ok = undo ? undoHydration(last.id, snapshot.day) : hydration.clearToday(snapshot.day, ids);
    if (ok && !undo) {
      hydrationUndoId = null;
      if (dialogue?.dismissHydration()) hideBubble();
    }
    return { ok, state: hydrationState(), ...(ok ? {} : { error: '没有修改成功，请检查本机存储后重试。' }) };
  } catch (error) {
    writeError('喝水记录确认', error);
    return stillCurrent() ? { ok: false, state: hydrationState(), error: '暂时无法确认，请重试。' }
      : { ok: false, cancelled: true };
  } finally {
    if (hydrationRecordPrompt?.owner === owner) finishHydrationRecordPrompt(false);
    for (const [emitter, name] of invalidationEvents) emitter.removeListener(name, invalidate);
    hydrationRecordConfirmationPending = false;
  }
}

function performHydrationAction(action, payload) {
  if (!hydration) return { ok: false, error: '喝水记录尚未准备好。' };
  let ok = false;
  if (action === 'settings' || action === 'records') {
    openGlobalSettings(action === 'records' ? 'hydration-records' : '/hydration');
    ok = true;
  } else if (hydration.view().readError) return { ok: false, state: hydrationState(), error: '无法读取喝水记录，请先检查本机记录文件。' };
  else if (action === 'add') ok = addHydration();
  else if (action === 'undo') ok = undoHydration();
  else if (action === 'configure') ok = configureHydration(payload);
  else if (action === 'reset-preferences') ok = hydration.resetPreferences();
  else if (action === 'close') ok = configureHydration({ card: false });
  else if (action === 'snooze') { hydration.resetReminder(10, true); ok = true; }
  else if (action === 'try-reminder') {
    ok = remindHydration();
    if (!ok) return { ok: false, state: hydrationState(), error: settings?.bubblesEnabled
      ? '球球暂时无法显示气泡，请在球球可见且其他提醒结束后再试。' : '请先在常用设置开启互动气泡。' };
  } else return { ok: false, error: '不支持此操作。' };
  return { ok, state: hydrationState(), ...(ok ? {} : { error: action === 'undo'
    ? '没有撤销成功，请检查记录或本机存储后重试。' : '没有保存成功，请检查输入或本机存储后重试。' }) };
}

function hydrationMenuAction(action, payload) {
  const result = performHydrationAction(action, payload);
  if (!result.ok) void dialog.showMessageBox({ type: 'warning', message: result.error });
}

function hydrationMenu() {
  const state = hydration?.view();
  if (!state) return { id: 'hydration', label: '喝水', submenu: [] };
  return { id: 'hydration', label: '喝水', submenu: [
    { id: 'hydration-total', label: state.readError ? '暂时无法读取喝水记录' : `今日 ${state.total.toLocaleString('en-US')}${state.goal ? ` / ${state.goal.toLocaleString('en-US')}` : ''} mL`, enabled: false },
    { id: 'hydration-add', label: `记一杯 ${formatCup(state.cup)}`, enabled: !state.readError, click: () => hydrationMenuAction('add') },
    { id: 'hydration-undo', label: '撤销上一杯', enabled: Boolean(state.lastId) && !state.readError, click: () => hydrationMenuAction('undo') },
    { id: 'hydration-snooze', label: '10 分钟后提醒', enabled: !state.readError, click: () => hydrationMenuAction('snooze') },
    { type: 'separator' },
    { id: 'hydration-settings', label: '喝水设置', click: () => openGlobalSettings('/hydration') }
  ] };
}

function settingsCommandTemplate() {
  return [...menuTemplate(),
    ...(FIRST_RELEASE ? [{ id: 'quota-fun-enabled', label: '额度趣味互动', type: 'checkbox', checked: settings?.quotaFunEnabled !== false,
      click: item => setQuotaFunEnabled(item.checked) }] : []),
    { id: 'weather-enabled', label: '启用天气', type: 'checkbox', checked: weatherWindow?.isEnabled() === true,
      click: item => { weatherWindow?.setEnabled(item.checked); syncQuotaCardGroup(); syncQuotaFreeStack(); } },
    { id: 'weather-visible', label: '显示天气卡', type: 'checkbox', checked: weatherWindow?.isCardVisible() !== false, enabled: weatherWindow?.isEnabled() === true,
      click: item => { weatherWindow?.setCardVisible(item.checked); syncQuotaCardGroup(); syncQuotaFreeStack(); } },
    { id: 'weather-open', label: '天气与城市设置', click: () => {
      if (!weatherWindow || weatherWindow.openCity(globalSettingsWindow) === false) throw new Error('天气窗口暂不可用');
    } }
  ];
}

function menuTemplate() {
  const updateEntry = { id: 'update-check', label: availableUpdate ? `更新球球至 ${availableUpdate.latestVersion}`
    : updateCheck ? '正在检查更新' : '检查更新', enabled: Boolean(availableUpdate) || !updateCheck,
    click: () => { void (availableUpdate ? showUpdateResult(availableUpdate) : checkForUpdates(true)); } };
  const items = [
    ...(availableUpdate ? [updateEntry, { type: 'separator' }] : []),
    ...(IS_STORE_BUILD ? [{ id: 'store-connections', label: '连接本机工具', click: openStoreConnections }] : []),
    { id: 'global-settings', label: '设置中心', accelerator: 'CommandOrControl+,', click: openGlobalSettings },
    { id: 'feedback-open', label: '意见反馈', click: () => openGlobalSettings('feedback') },
    { id: 'chat-open', label: '和球球聊聊', click: openChat },
    { id: 'workbuddy-enabled', label: '启用 WorkBuddy 联动', type: 'checkbox', checked: settings.workbuddyEnabled,
      click: item => { void setWorkBuddyEnabled(item.checked); } },
    { id: 'workbuddy-quota-visible', label: '显示 WorkBuddy 积分卡', type: 'checkbox', enabled: settings.workbuddyEnabled === true, checked: settings.workbuddyQuotaAlwaysVisible !== false,
      click: item => { const enabled = item.checked; item.checked = settings.workbuddyQuotaAlwaysVisible !== false; setWorkBuddyPreference('workbuddyQuotaAlwaysVisible', enabled); } },
    { id: 'workbuddy-quota-fun', label: 'WorkBuddy 趣味游戏', type: 'checkbox', enabled: settings.workbuddyEnabled === true, checked: settings.workbuddyQuotaFunEnabled !== false,
      click: item => { const enabled = item.checked; item.checked = settings.workbuddyQuotaFunEnabled !== false; setWorkBuddyPreference('workbuddyQuotaFunEnabled', enabled); } },
    { id: 'api-balance-menu', label: 'API 余额', submenu: [
      { id: 'api-balance-enabled', label: '启用 API 余额监控', type: 'checkbox', checked: settings.apiBalanceEnabled,
        click: item => setApiBalancePreference('apiBalanceEnabled', item.checked) },
      { id: 'api-balance-visible', label: '显示 API 余额卡', type: 'checkbox', enabled: settings.apiBalanceEnabled, checked: settings.apiBalanceAlwaysVisible,
        click: item => setApiBalancePreference('apiBalanceAlwaysVisible', item.checked) },
      { id: 'api-balance-refresh', label: '刷新 API 余额', enabled: settings.apiBalanceEnabled, click: () => { void apiBalance?.refresh(); } },
      { id: 'api-balance-config-open', label: '管理 API 账户', click: () => { void shell.openPath('/Applications/ZCode.app').catch(() => {}); } }
    ] },
    { id: 'customize-open', label: '定制球球', click: openCustomization },
    { id: 'custom-skin-promotion', label: '专属皮肤  ✦ 定制', click: () => openCustomization({promotion:true}) },
    { label: '便签与待办', submenu: [
      { id: 'notes-open', label: '打开主面板', click: () => notesCompanion?.openPanel() },
      { id: 'notes-new', label: '新建便签', click: () => notesCompanion?.openPanel({ tab: 'note', create: true }) },
      { id: 'notes-todo-new', label: '添加待办', click: () => notesCompanion?.openPanel({ tab: 'todo', create: true }) },
      { type: 'separator' },
      { id: 'notes-default-tab', label: '默认打开', submenu: [['note', '便签'], ['todo', '待办']].map(([value, label]) => ({
        id: `notes-default-${value}`, label, type: 'radio', checked: (settings.notesDefaultTab === 'note' ? 'note' : 'todo') === value,
        click: item => { item.checked = (settings.notesDefaultTab === 'note' ? 'note' : 'todo') === value; setNotesDefaultTab(value); }
      })) }
    ] },
    { id: 'shortcut-settings', label: '快捷键设置', click: () => openGlobalSettings('shortcuts') },
    { id: 'pomodoro-open', label: '番茄钟', click: openPomodoro },
    ...(calendarWindow ? [calendarWindow.menu()] : []),
    { type: 'separator' },
    { label: '球球与互动', submenu: [
      { label: '随机表情', click: () => sendCommand('random') },
      ...(settings.customization.appearance.shape === 'new-year-sheep' ? [{ label: '咩咩互动', submenu: [
        ['greet', SheepTheme.resolveTheme(effectiveCustomization(settings.customization).appearance.sheepTheme, new Date()) === 'spring-festival' ? '拱手拜年' : '咩咩问好', 'hello'], ['joy', '开心回应', 'play'],
        ['walk', '迈迈小蹄', 'play'], ['sleep', '暖暖打盹', 'sleep'],
        ...({
          none: [['ear', '揉揉耳朵', 'play'], ['bell', '抱住小铃铛', 'play'], ['stretch', '慢半拍伸懒腰', 'play']],
          halloween: [['candy', '送咩咩一颗糖', 'offering'], ['magic', '一点小魔法', 'play'], ['pumpkin', '抱抱南瓜', 'play']],
          christmas: [['receive-gift', '送咩咩一份礼物', 'offering'], ['gift', '咩咩递一份礼物', 'play'], ['scarf', '裹好小围巾', 'play'], ['snow', '接住小雪花', 'play']],
          'spring-festival': [['fortune', '送福到家', 'play'], ['firecrackers', '放鞭炮', 'play'], ['dumplings', '吃饺子', 'play']]
        }[SheepTheme.resolveTheme(effectiveCustomization(settings.customization).appearance.sheepTheme, new Date())])
      ].map(([action, label, scene]) => ({ label, click: () => {
        if (scene === 'offering') sendCommand({ command: 'sheep-offer', kind: action === 'candy' ? 'candy' : 'gift' });
        else if (action === 'sleep') sendCommand('sleep');
        else { sendCommand({ command: 'sheep-action', action }); showDialogue(scene, action); }
      } })) }] : []),
      { type: 'separator' },
      { label: '立即睡眠', click: () => sendCommand('sleep') },
      { label: '立即唤醒', click: () => sendCommand('wake') },
      { type: 'separator' },
      { label: '保持清醒', type: 'checkbox', checked: settings.keepAwake,
        click: item => setCompanionSetting('keepAwake', item.checked) },
      { label: '互动气泡', type: 'checkbox', checked: settings.bubblesEnabled,
        click: item => setCompanionSetting('bubblesEnabled', item.checked) }
    ] },
    hydrationMenu(),
    codexMenu(),
    ...(zcodeLink ? [(() => {
      const item = zcodeLink.menu();
      if (FIRST_RELEASE) item.submenu = item.submenu.map(entry => entry.id === 'zcode-enabled'
        ? { ...entry, click: checkbox => { checkbox.checked = zcodeLink.isEnabled(); openGlobalSettings('/zcode-menu'); } } : entry);
      return item;
    })()] : []),
    { label: '贴边与显示', submenu: [
      { id: 'edge-left', label: '靠左收起', click: () => dockPet('left') },
      { id: 'edge-right', label: '靠右收起', click: () => dockPet('right') },
      { id: 'edge-leave', label: '离开边缘', enabled: Boolean(edgeTuck?.getPresentation().side), click: restorePet },
      { type: 'separator' },
      { id: 'edge-visibility', label: edgeTuck?.getPresentation().mode === 'hidden' ? '显示球球' : '暂时隐藏',
        click: () => edgeTuck?.getPresentation().mode === 'hidden' ? restorePet() : hidePet() }
    ] },
    { type: 'separator' },
    { label: '球球尺寸', submenu: sizeMenu() },
    {
      id: 'color-mode', label: '界面配色', submenu: [
        { id: 'color-appearance', label: '外观（所有窗口）',
          submenu: [['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(([value, label]) => ({
            id: `color-appearance-${value}`, label, type: 'radio', checked: settings.codexQuotaAppearance === value,
            click: () => setInterfaceAppearance(value)
          })) },
        { type: 'separator' },
        { id: 'ui-theme', label: '主题色', submenu: [['green', '薄荷绿'], ['blue', '晴空蓝'], ['purple', '暮光紫']].map(([value, label]) => ({
          id: `ui-theme-${value}`, label, type: 'radio', checked: settings.uiTheme === value,
          click: () => setUiTheme(value)
        })) },
        { type: 'separator' },
        { id: 'color-accessible', label: '色弱友好（增强对比度）', type: 'checkbox', checked: settings.colorMode === 'accessible',
          click: item => setColorMode(item.checked ? 'accessible' : 'standard') }
      ]
    },
    { label: '常规设置', submenu: [
      { label: '始终置顶', type: 'checkbox', checked: settings.alwaysOnTop,
        click: item => setAlwaysOnTop(item.checked) },
      { label: app.isPackaged ? '开机自动启动' : '开机自动启动（打包后可用）',
        type: 'checkbox', enabled: IS_APP_STORE_BUILD ? storeLoginItems().getState().supported : app.isPackaged, checked: loginItemEnabled(),
        click: item => setOpenAtLogin(item.checked) },
      { type: 'separator' },
      { label: '恢复默认位置', click: resetPosition },
      ...(!IS_HYDRATION_DEV ? [{ id: 'update-auto', label: '自动提醒新版本', type: 'checkbox', enabled: !IS_APP_STORE_BUILD || process.mas === true, checked: settings.autoUpdateCheck !== false,
        click: item => setAutoUpdateCheck(item.checked) }] : [])
    ] },
    { type: 'separator' },
    { id: 'about-open', label: '关于球球', click: () => { void openAbout(); } },
    ...(!availableUpdate && !IS_APP_STORE_BUILD ? [updateEntry] : []),
    {
      label: '退出球球',
      click: () => app.quit()
    }
  ];
  return FIRST_RELEASE ? FirstRelease.filterMenu(items) : items;
}

// Keep the full command catalog for settings; native menus expose destinations and the core Codex toggle.
function compactMenuTemplate() {
  const items = menuTemplate();
  const find = id => items.find(item => item.id === id);
  const notes = items.find(item => item.label === '便签与待办')?.submenu.find(item => item.id === 'notes-open');
  const codex = items.find(item => item.id === 'codex-menu').submenu;
  const codexEnabled = codex.find(item => item.id === 'codex-enabled');
  return [find('chat-open'), { ...find('customize-open'), label: '来定制球球' }, find('custom-skin-promotion'),
    notes && { ...notes, label: '便签与待办' }, find('pomodoro-open'), find('calendar-menu'), find('hydration'),
    ...(IS_STORE_BUILD?[]:[{ type: 'separator' }, codexEnabled, zcodeLink?.menu().submenu[0], find('workbuddy-enabled')]),
    ...(IS_STORE_BUILD ? [find('store-connections')] : []),
    { id: 'quota-cards-settings', label: '联动样式管理', click: () => openGlobalSettings('quota-cards') },
    { type: 'separator' }, find('global-settings'), find('feedback-open'), find('about-open'), find('update-check'),
    { type: 'separator' }, items.find(item => item.label === '退出球球')].filter(Boolean);
}

function refreshTrayMenu() {
  if (!tray || !settings) return;
  tray.setContextMenu(Menu.buildFromTemplate(compactMenuTemplate()));
}

function popupPetMenu(items) {
  const win = petWindow, controller = edgeTuck;
  if (!win || win.isDestroyed()) return false;
  const token = ++petMenuToken;
  let opened = false, released = false;
  const release = () => {
    if (released) return;
    released = true;
    win.removeListener('closed', release);
    // 旧菜单或旧窗口的关闭回调不能解除后来菜单的展开保护。
    if (token === petMenuToken && controller === edgeTuck) controller?.pin(false);
  };
  controller?.pin(true);
  win.once('closed', release);
  try {
    // 交由 AppKit 定位第一项，避免 Electron 为长菜单计算的底边补偿
    // 把锚点移出小尺寸透明窗口，触发原生菜单的滚动裁切。
    Menu.buildFromTemplate(items).popup({ window: win, positioningItem: 0, callback: release });
    opened = true;
    return true;
  } finally {
    if (!opened) release();
  }
}

function showPetContextMenu() {

  shortcutWindow?.interrupt();
  return popupPetMenu(compactMenuTemplate());
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets/tray-iconTemplate.png');
  const trayImage = nativeImage.createFromPath(iconPath);
  trayImage.setTemplateImage(true);
  tray = new Tray(trayImage);
  tray.setToolTip(APP_NAME);
  refreshTrayMenu();
  tray.on('click', () => {
    restorePet();
  });
}

async function finishSmokeTest() {
  if (!IS_SMOKE_TEST || !petWindow || petWindow.isDestroyed()) return;
  try {
    const ready = await petWindow.webContents.executeJavaScript(
      'Boolean(window.__petReady)'
    );
    if (!ready) throw new Error('桌宠页面未完成初始化');
    const companionReady = await petWindow.webContents.executeJavaScript(
      "Boolean(window.petDesktop.onActivity && document.getElementById('pet').dataset.mode)"
    );
    if (!companionReady) throw new Error('轻陪伴活动感知尚未接入');

    if (process.env.PET_SMOKE_HYDRATION_ONLY === '1') {
      await require('./scripts/verify-hydration-v2').verifyHydration({
        app, getState: hydrationState, act: performHydrationAction,
        openSettings: openGlobalSettings, getSettingsWindow: () => globalSettingsWindow,
        getCardWindow: () => hydrationCard?.getWindow(), getBubbleWindow: () => bubble?.getWindow(),
        menu: () => Menu.buildFromTemplate(hydrationMenu().submenu),
        clearBubble: () => { dialogue.dismiss(); hideBubble(); }
      });
      app.exit(0); return;
    }

    if (IS_SMOKE_TEST && process.env.PET_SMOKE_WEATHER_ONLY === '1') {
      await require('./scripts/verify-weather-integration').verifyWeatherIntegration({
        app, pet: petWindow, weather: weatherWindow, net, feedback: feedbackReporting,
        getSettings: () => structuredClone(settings), getProfile: () => app.getPath('userData')
      });
      app.quit(); return;
    }

    if(process.env.PET_SMOKE_SOFT_ORB_ONLY==='1'){
      await require('./scripts/verify-soft-orb-integration').verifySoftOrb({pet:petWindow,monitor:activityMonitor,
        save:saveCustomization,getSettings:()=>settings,readSettings:()=>loadSettings(settingsFile),command:sendCommand,setSize:setPetSize,
        openCustomizer:openCustomization,getCustomizer:()=>customizationWindow,prepare:initializeCodexCompanion,
        setEnabled:async value=>{settings.codexEnabled=value;await codexCompanion.setEnabled(value);},
        getController:()=>codexCompanion,canPresent:canPresentCodex,getMotionOwner:()=>hostMotion,
        clearDialogue:()=>{dialogue.dismiss();hideBubble();},dock:dockPet,restore:restorePet,bubble,screen});
      app.exit(0);return;
    }

    if (process.env.PET_SMOKE_ZCODE_STYLE_ONLY === '1') {
      await require('./scripts/verify-zcode-style').verifyZcodeStyle({ pet: petWindow, zcodeLink, zcodeConsent,
        codex: { request: requestCodexConsent, getWindow: () => codexConsentWindow },
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), getSettings: () => settings, powerMonitor, BrowserWindow, stopMotion });
      app.quit(); return;
    }

    if (process.env.PET_SMOKE_ZCODE_LINK_ONLY === '1') {
      await require('./scripts/verify-zcode-link').verifyZcodeLink({ pet: petWindow, chat, chatWindow, zcodeLink,
        openChat, BrowserWindow, getSettings: () => settings, getMenu: () => Menu.buildFromTemplate(menuTemplate()) });
      app.quit(); return;
    }

    if (process.env.PET_SMOKE_WORKBUDDY_ONLY === '1') {
      await require('./scripts/verify-workbuddy-integration').verifyWorkBuddyIntegration({
        pet: petWindow, quota: workbuddyQuota, label: workbuddyLabel, details: workbuddyDetails, tasks: workbuddyTasks, usage: workbuddyUsage,
        setTaskOpener: opener => { workbuddyTaskOpener = opener; }, getCompactMenu: compactMenuTemplate, apiLabel: apiUsageLabel, setApiVisible: setApiUsageVisible, shortcuts: shortcutWindow, openShortcuts, consent: workbuddyConsent, guard: quotaGuard, codexDetails, edge: edgeTuck, codexLabel: quotaLabel, chat, chatWindow,
        openChat, setProvider: setChatProvider, setEnabled: setWorkBuddyEnabled, getSettings: () => settings,
        getCodex: () => codexCompanion?.getSnapshot(), menuTemplate, setSize: setPetSize,
        edgeNotices: { tick: (time, state) => { edgeNoticeNow = () => 1000000000 + time; edgeNotice.tick(state); }, getWindow: () => edgeNoticeWindow.getWindow(), reset: () => { activityMonitor.stop(); edgeNoticeNow = () => performance.now(); lastEdgeNoticeTick = -Infinity; edgeNotice.reset(); } },
        outputDir: process.env.PET_SMOKE_WORKBUDDY_OUTPUT, live: process.env.PET_SMOKE_WORKBUDDY_LIVE === '1' });
      app.exit(0); return;
    }
    if (process.env.PET_SMOKE_SHORTCUT_ONLY === '1') {
      await require('./scripts/verify-shortcuts-integration').verifyShortcuts({
        pet: petWindow, controller: shortcutWindow, registrar: shortcutRegistrar,
        bubble, dialogue, showDialogue, showBubble, showUpdateBubble,
        screen, BrowserWindow, globalShortcut, edgeTuck, powerMonitor, settingsFile,
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), getSettings: () => settings,
        getWindows: () => ({ chat: chatWindow?.getWindow(), custom: customizationWindow,
          note: notesCompanion?.getWindows().panel, todo: notesCompanion?.getWindows().panel,
          pomodoro: BrowserWindow.getAllWindows().find(win => !win.isDestroyed() &&
            win.webContents.getURL().includes('/pomodoro.html?view=panel')) }), pomodoro
      });
      app.exit(0); return;
    }

    if (process.env.PET_SMOKE_POMODORO_ONLY === '1') {
      await require('./scripts/verify-pomodoro-integration').verifyPomodoro({
        pet: petWindow, service: pomodoro, windows: pomodoroWindows, BrowserWindow, powerMonitor,
        quotaLabel, edgeTuck, screen, notes: notesCompanion,
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), getSettings: () => settings,
        getQuiet: () => pomodoroQuiet, setClock: read => { pomodoroNow = read; }
      });
      app.exit(0); return;
    }

    if (process.env.PET_SMOKE_QUOTA_GUARD_ONLY === '1') {
      await require('./scripts/verify-quota-guard-integration').verifyQuotaGuardIntegration({
        pet: petWindow, label: quotaLabel, guard: quotaGuard, prepare: initializeCodexCompanion,
        getCompanion: () => codexCompanion, getSettings: () => settings, sync: syncQuotaLabel,
        setPreference: setCodexPreference, setTopmost: setAlwaysOnTop, hidePet, restorePet, ipcMain, powerMonitor,
        shortcuts: shortcutWindow, openShortcuts, screen, windows: pomodoroWindows, BrowserWindow,
        getMenuTemplate: menuTemplate, readSettings: () => loadSettings(settingsFile)
      });
      app.exit(0); return;
    }
    if (process.env.PET_SMOKE_QUOTA_DISPLAY_ONLY === '1') {
      persistSettings();
      await require('./scripts/verify-quota-display').verifyQuotaDisplay({ pet: petWindow, settingsFile, powerMonitor,
        open: () => {
          openCustomization(); customizationWindow.webContents.setBackgroundThrottling(false);
          return customizationWindow;
        }, about: openAbout,
        requestConsent: requestCodexConsent, getConsentWindow: () => codexConsentWindow,
        showNumbers: model => { quotaLabel.show(model); return quotaLabel.getWindow(); },
        previewSavedQuota: windows => {
          settings.codexEnabled = true; settings.codexQuotaAlwaysVisible = true;
          syncQuotaLabel({ enabled: true, quota: { state: 'connected', stale: false, updatedAt: codexNow(), windows } });
          return quotaLabel.getWindow();
        },
        sendModel: payload => petWindow.webContents.send('pet:quota-display', payload) });
      app.exit(0); return;
    }

    if (process.env.PET_SMOKE_FUNCTION_WINDOWS_ONLY === '1') {
      await require('./scripts/verify-function-windows').verifyFunctionWindows({
        pet: petWindow, screen, notes: notesCompanion, getObstacles: functionWindowObstacles,
        showCards: () => {
          quotaLabel.show({ state: 'ready', items: [{ label: 'Codex', windowMinutes: 10080, remaining: 95 }] });
          apiUsageLabel.show({ connected: true, busy: false, config: {}, report: null });
        },
        openers: [
          ['customize', () => { openCustomization(); return customizationWindow; }],
          ['notes', () => notesCompanion.openPanel()],
          ['api-usage', () => { openApiUsage(); return apiUsageWindow; }],
          ['about', openAbout]
        ]
      });
      app.exit(0); return;
    }
    if (process.env.PET_SMOKE_UI_THEME_ONLY === '1') {
      await require('./scripts/verify-ui-theme').verifyUiTheme({
        pet: petWindow, notes: notesCompanion, chat, settingsFile, nativeTheme,
        openWindows: () => { openChat(); openCustomization(); openApiUsage(); },
        getWindows: () => [petWindow, notesCompanion.getWindows().panel,
          ...notesCompanion.getWindows().notes, chatWindow.getWindow(), customizationWindow, apiUsageWindow],
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), getSettings: () => structuredClone(settings)
      });
      if (process.env.PET_SMOKE_UI_THEME_HOLD !== '1') app.exit(0);
      return;
    }
    if (process.env.PET_SMOKE_CODEX_PETS_ONLY === '1') {
      if(process.env.PET_CODEX_PETS_QA_PHASE==='edges'){await require('./scripts/verify-small-sprite-edge').verifySmallSpriteEdge({pet:petWindow,edgeTuck,setSize:setPetSize,screen,getMask:()=>spriteEdgeInk,sendCommand,getSettings:()=>settings,getMenu:()=>Menu.buildFromTemplate(menuTemplate()),monitor:activityMonitor});app.quit();return;}
      openCustomization();
      const verifyPets = process.env.PET_CODEX_PETS_QA_PHASE === 'folder'
        ? require('./scripts/verify-local-pet-motion').verifyLocalPetMotion
        : require('./scripts/verify-codex-pets').verifyCodexPets;
      await verifyPets({ pet: petWindow, localStore: localPetStore, sendCommand, edgeTuck, getMask: () => spriteEdgeInk,
        customize: customizationWindow, openCustomization, openChat,
        getChatWindow: () => chatWindow.getWindow(), getSettings: () => settings,
        setSize: setPetSize, store: codexPets, packaged: app.isPackaged,
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), nativeTheme,
        previewSavedQuota: windows => {
          const enabled = settings.codexEnabled, alwaysVisible = settings.codexQuotaAlwaysVisible;
          try {
            settings.codexEnabled = true; settings.codexQuotaAlwaysVisible = true;
            syncQuotaLabel({ enabled: true, quota: { state: 'connected', stale: false, updatedAt: codexNow(), windows } });
            return quotaLabel.getWindow();
          } finally {
            settings.codexEnabled = enabled; settings.codexQuotaAlwaysVisible = alwaysVisible;
          }
        } });
      app.exit(0); return;
    }

    if (process.env.PET_SMOKE_API_USAGE_ONLY === '1') {
      await require('./scripts/verify-api-usage-integration').verifyApiUsage({
        getWindow: () => apiUsageWindow, service: apiUsage, pet: petWindow,
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), powerMonitor,
        apiLabel: apiUsageLabel, quotaLabel, screen, edgeTuck, monitor: activityMonitor,
        setSize: setPetSize,
        setShape: shape => saveCustomization({ ...settings.customization,
          appearance: { ...settings.customization.appearance, shape,
            auroraStyle: 'dimensional', bodyColor: '#5B3BC7', eyeColor: '#FFFFFF' } }),
        showDemoQuota: () => { quotaLabel.show(buildQuotaLabelModel({ enabled: true,
          quota: { state: 'connected', stale: false, windows: [{ id: 'codex:weekly', label: 'Codex',
            windowMinutes: 10080, remaining: 79, resetsAt: Date.now() + 86400000 }] }
        }, { period: 'auto', size: 'compact' }, Date.now())); syncApiUsageLabel(); }
      });
      app.exit(0);
      return;
    }

    if (process.env.PET_SMOKE_CUSTOMIZE_ONLY === '1') {
      const assert = require('node:assert/strict');
      const initialIdleEyes = settings.customization.appearance.idleEyes;
      const waitFor = async check => {
        for (let attempt = 0; attempt < 80; attempt += 1) {
          if (await check()) return;
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        throw new Error('定制面板检查超时');
      };
      openCustomization();
      await waitFor(async () => customizationWindow && !customizationWindow.isDestroyed() &&
        customizationWindow.webContents.executeJavaScript('window.__customizerReady === true').catch(() => false));
      const editor = customizationWindow;
      await waitFor(() => editor.isVisible());
      assert.equal(await editor.webContents.executeJavaScript(
        "document.getElementById('startup-default').checked"), true);
      assert.equal(await editor.webContents.executeJavaScript(
        "Boolean(document.getElementById('motion-title') || document.getElementById('preview-play'))"
      ), false);
      assert.equal(menuTemplate().some(item => item.id === 'custom-sequence-play'), false);
      process.stdout.write('PET_CUSTOMIZE_READY\n');
      assert.equal(editor.isVisible(), true, '定制形态验收使用真实可见窗口');
      editor.webContents.setBackgroundThrottling(false);
      for (const [shape, bodyColor, eyeColor] of [
        ['blob', '#EEEBE4', '#1A1A1A'],
        ['cloud', '#5B3BC7', '#FFFFFF'],
        ['aurora-cloud', '#5B3BC7', '#FFFFFF'],
        ['square', '#EEEBE4', '#1A1A1A']
      ]) {
        await editor.webContents.executeJavaScript(
          `document.querySelector('[data-shape="${shape}"]').click(); true`);
        await waitFor(() => editor.webContents.executeJavaScript(`(() =>
          document.querySelector('[data-shape="${shape}"]').getAttribute('aria-pressed') === 'true' &&
          document.getElementById('startup-default').checked === true &&
          document.getElementById('body-hex').value === '${bodyColor}' &&
          document.getElementById('eye-hex').value === '${eyeColor}' &&
          document.querySelectorAll('#stage svg .eb-head').length === 1
        )()`));
        if (shape === 'aurora-cloud') await waitFor(() => editor.webContents.executeJavaScript(
          "Boolean(document.querySelector('#preview-ball .eb-rive-aurora.ready'))"));
        if (shape !== 'aurora-cloud') {
          assert.equal(await editor.webContents.executeJavaScript(`(() => {
            const icon = document.querySelector('[data-shape="${shape}"] .shape-art svg');
            const eyes = [...icon.querySelectorAll('.eb-eye')];
            return icon.querySelectorAll('.eb-head').length === 1 &&
              eyes.length === 2 && eyes.every(eye =>
                eye.getAttribute('fill') === '${eyeColor}');
          })()`), true, `${shape}形态卡应展示对应推荐配色`);
        }
        if (shape === 'aurora-cloud') {
          assert.equal(await editor.webContents.executeJavaScript(`(() =>
            document.getElementById('glow-pink-hex').value === '#D05ED6' &&
            document.getElementById('glow-gold-hex').value === '#D0AD8A' &&
            !document.getElementById('aurora-transparency-field').hidden &&
            document.getElementById('aurora-transparency').value === '0'
          )()`), true);
          await editor.webContents.executeJavaScript(`(() => {
            const slider = document.getElementById('aurora-transparency');
            slider.value = '42'; slider.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
          })()`);
          await waitFor(() => editor.webContents.executeJavaScript(`(() =>
            document.getElementById('aurora-transparency-value').textContent === '42%' &&
            document.querySelector('#preview-ball .eb-aurora-material')?.getAttribute('opacity') === '0.58'
          )()`));
          await editor.webContents.executeJavaScript(`(() => {
            const slider = document.getElementById('aurora-transparency');
            slider.value = '24'; slider.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
          })()`);
        }
      }
      process.stdout.write('PET_CUSTOMIZE_RECOMMENDED_COLORS_OK\n');
      await require('./scripts/verify-aurora-six-lobe').verifyAuroraSixLobe({ publicBuild: true,
        editor, pet: petWindow, chatWindow, getSettings: () => settings,
        readSettings: () => loadSettings(settingsFile), restore: value => {
          settings = value; persistSettings();
          sendCompanionSettings(); chatWindow?.syncAppearance(); return true;
        }, screen, monitor: activityMonitor, setSize: setPetSize, dock: dockPet,
        restoreEdge: () => edgeTuck.restore(), getPresentation: () => edgeTuck.getPresentation()
      });
      openCustomization();
      await waitFor(() => editor.webContents.executeJavaScript(`window.__customizerReady === true &&
        !document.hidden && Boolean(document.getElementById('preview-ball').dataset.renderedAppearance) &&
        Boolean(document.querySelector('#preview-ball svg .eb-head'))`));
      if (process.env.PET_SMOKE_AURORA_SCREENSHOT) {
        await editor.webContents.executeJavaScript("document.querySelector('[data-shape=\"aurora-cloud\"]').click(); true");
        await waitFor(() => editor.webContents.executeJavaScript(`(() =>
          document.querySelector('[data-shape="aurora-cloud"]').getAttribute('aria-pressed') === 'true' &&
          document.getElementById('body-hex').value === '#5B3BC7' &&
          document.getElementById('eye-hex').value === '#FFFFFF' &&
          document.getElementById('preview-ball').querySelector('svg .eb-head') !== null
        )()`));
        await new Promise(resolve => setTimeout(resolve, 250));
        const screenshotPath = path.resolve(process.env.PET_SMOKE_AURORA_SCREENSHOT);
        fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
        fs.writeFileSync(screenshotPath, (await editor.webContents.capturePage()).toPNG());
        if (process.env.PET_SMOKE_AURORA_BACKGROUNDS === '1') {
          const extension = path.extname(screenshotPath);
          const stem = extension ? screenshotPath.slice(0, -extension.length) : screenshotPath;
          await editor.webContents.executeJavaScript("document.getElementById('stage').classList.add('dark'); true");
          await new Promise(resolve => setTimeout(resolve, 250));
          fs.writeFileSync(`${stem}-dark.png`, (await editor.webContents.capturePage()).toPNG());
          await editor.webContents.executeJavaScript(`(() => {
            const stage = document.getElementById('stage');
            stage.classList.remove('dark');
            stage.style.background = 'repeating-linear-gradient(90deg, #202A44 0 18px, #A9B4C4 18px 20px, #202A44 20px 38px, #A9B4C4 38px 40px)';
            return true;
          })()`);
          await new Promise(resolve => setTimeout(resolve, 250));
          fs.writeFileSync(`${stem}-grid.png`, (await editor.webContents.capturePage()).toPNG());
          await editor.webContents.executeJavaScript("document.getElementById('stage').style.background = ''; true");
        }
      }
      if (process.env.PET_SMOKE_CLOUD_SCREENSHOT) {
        await editor.webContents.executeJavaScript(`(() => {
          document.querySelector('[data-shape="cloud"]').click();
          for (const [id, value] of [['body-hex', '#08090D'], ['eye-hex', '#FFFFFF']]) {
            const node = document.getElementById(id); node.value = value;
            node.dispatchEvent(new Event('input', { bubbles: true }));
          }
          return true;
        })()`);
        await waitFor(() => editor.webContents.executeJavaScript(`(() =>
          document.querySelector('[data-shape="cloud"]').getAttribute('aria-pressed') === 'true' &&
          document.getElementById('preview-ball').querySelector('svg .eb-head') !== null
        )()`));
        await new Promise(resolve => setTimeout(resolve, 300));
        const screenshotPath = path.resolve(process.env.PET_SMOKE_CLOUD_SCREENSHOT);
        fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
        fs.writeFileSync(screenshotPath, (await editor.webContents.capturePage()).toPNG());
      }
      await editor.webContents.executeJavaScript(`(() => {
        document.querySelector('[data-shape="square"]').click();
        document.getElementById('manual-toggle').click();
        const slider = (id, value) => { const node = document.getElementById(id); node.value = value;
          node.dispatchEvent(new Event('input', { bubbles: true })); };
        slider('shape-width', 113); slider('shape-softness', 72);
        slider('eye-spacing', 115); slider('eye-scale', 110);
        slider('aurora-transparency', 42);
        const bodyHex = document.getElementById('body-hex'); bodyHex.value = '#28415C';
        bodyHex.dispatchEvent(new Event('input', { bubbles: true }));
        const eyeColor = document.getElementById('eye-color'); eyeColor.value = '#F4E8C8';
        eyeColor.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()`);
      process.stdout.write('PET_CUSTOMIZE_EDITED\n');
      await waitFor(async () => editor.webContents.executeJavaScript(`(() =>
        document.querySelector('[data-shape="square"]').getAttribute('aria-pressed') === 'true' &&
        document.getElementById('body-hex').value === '#28415C' &&
        document.getElementById('eye-hex').value === '#F4E8C8' &&
        document.getElementById('aurora-transparency-value').textContent === '42%' &&
        document.querySelector('#preview-ball > svg')?.style.opacity === '0.58' &&
        document.getElementById('preview-ball').querySelector('svg .eb-head') !== null &&
        document.querySelectorAll('#stage svg .eb-head').length === 1
      )()`));
      await editor.webContents.executeJavaScript("document.getElementById('preview-desktop').click(); true");
      const expectedDesktopPixels = ({ micro: 60, tiny: 80, compact: 108, small: 120, medium: 180, large: 260 })[settings.size] || 80;
      await waitFor(() => editor.webContents.executeJavaScript(`(() =>
        document.getElementById('preview-desktop').getAttribute('aria-pressed') === 'true' &&
        document.getElementById('stage').dataset.previewMode === 'desktop' &&
        document.getElementById('preview-ball').style.width === '${expectedDesktopPixels}px' &&
        document.querySelectorAll('#stage svg .eb-head').length === 1
      )()`));
      if (process.env.PET_SMOKE_CUSTOMIZE_DESKTOP_SCREENSHOT) {
        await new Promise(resolve => setTimeout(resolve, 150));
        const screenshotPath = path.resolve(process.env.PET_SMOKE_CUSTOMIZE_DESKTOP_SCREENSHOT);
        fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
        fs.writeFileSync(screenshotPath, (await editor.webContents.capturePage()).toPNG());
      }
      assert.equal(await editor.webContents.executeJavaScript(`(() => {
        const button = document.getElementById('preview-desktop'); button.focus();
        const keyboardFocus = document.activeElement === button;
        const stage = document.getElementById('stage');
        const toggle = document.getElementById('stage-toggle'); toggle.click();
        const dark = stage.classList.contains('dark'); toggle.click();
        return keyboardFocus && dark && !stage.classList.contains('dark');
      })()`), true);
      await editor.webContents.executeJavaScript("document.getElementById('preview-large').click(); true");
      await waitFor(() => editor.webContents.executeJavaScript(`(() =>
        document.getElementById('preview-large').getAttribute('aria-pressed') === 'true' &&
        document.getElementById('preview-ball').style.width === '205px'
      )()`));
      assert.equal(await editor.webContents.executeJavaScript(`(() => {
        const toggle = document.getElementById('manual-toggle');
        toggle.click(); const retained = document.getElementById('shape-width').value === '113'; toggle.click();
        const square = document.querySelector('[data-shape="square"]'); square.focus(); square.click();
        const shapeFocus = document.activeElement === square;
        const swatch = document.querySelector('#body-swatches .swatch'); swatch.focus(); swatch.click();
        const swatchFocus = document.activeElement === swatch;
        const bodyHex = document.getElementById('body-hex'); bodyHex.value = '#28415C';
        bodyHex.dispatchEvent(new Event('input', { bubbles: true }));
        const eyeHex = document.getElementById('eye-hex'); eyeHex.value = '#F4E8C8';
        eyeHex.dispatchEvent(new Event('input', { bubbles: true }));
        return retained && shapeFocus && swatchFocus;
      })()`), true);
      await new Promise(resolve => setTimeout(resolve, 300));
      if (process.env.PET_SMOKE_CUSTOMIZE_SCREENSHOT) {
        await editor.webContents.executeJavaScript('window.scrollTo(0, 0); true');
        await new Promise(resolve => setTimeout(resolve, 100));
        const screenshotPath = path.resolve(process.env.PET_SMOKE_CUSTOMIZE_SCREENSHOT);
        fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
        fs.writeFileSync(screenshotPath, (await editor.webContents.capturePage()).toPNG());
      }
      if (process.env.PET_SMOKE_CUSTOMIZE_DETAILS_SCREENSHOT) {
        await editor.webContents.executeJavaScript('window.scrollTo(0, document.body.scrollHeight); true');
        await new Promise(resolve => setTimeout(resolve, 100));
        const screenshotPath = path.resolve(process.env.PET_SMOKE_CUSTOMIZE_DETAILS_SCREENSHOT);
        fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
        fs.writeFileSync(screenshotPath, (await editor.webContents.capturePage()).toPNG());
      }
      process.stdout.write('PET_CUSTOMIZE_CAPTURED\n');
      assert.equal(await editor.webContents.executeJavaScript(`(() => {
        const hex = document.getElementById('body-hex'); hex.value = 'invalid';
        hex.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('save').click();
        const blocked = hex.classList.contains('invalid') && document.activeElement === hex;
        hex.value = '#28415C'; hex.dispatchEvent(new Event('input', { bubbles: true }));
        return blocked;
      })()`), true);
      assert.notEqual(settings.customization.appearance.bodyColor, '#28415C');
      await editor.webContents.executeJavaScript("document.getElementById('startup-default').checked = true; true");
      await editor.webContents.executeJavaScript("document.getElementById('save').click(); true");
      await waitFor(() => settings.customization.appearance.bodyColor === '#28415C');
      assert.equal(settings.startupAppearance.bodyColor, '#28415C');
      assert.equal(settings.startupAppearance.shape, 'square');
      process.stdout.write('PET_CUSTOMIZE_STARTUP_DEFAULT_OK\n');
      process.stdout.write('PET_CUSTOMIZE_SAVED\n');
      await waitFor(async () => petWindow.webContents.executeJavaScript(
        "[...document.querySelectorAll('linearGradient stop, radialGradient stop')].some(node => node.getAttribute('stop-color') === '#28415C')"
      ));
      assert.equal(settings.customization.appearance.shape, 'square');
      assert.equal(settings.customization.appearance.shapeTuning.width, 1.13);
      assert.equal(settings.customization.appearance.shapeTuning.softness, 0.72);
      assert.equal(settings.customization.appearance.eyeSpacing, 1.15);
      assert.equal(settings.customization.appearance.eyeColor, '#F4E8C8');
      assert.equal(settings.customization.appearance.auroraTransparency, 42);
      assert.equal(await petWindow.webContents.executeJavaScript(
        "document.querySelector('#pet > svg')?.style.opacity"), '0.58');
      assert.equal(settings.customization.appearance.idleEyes, initialIdleEyes);
      await require('./scripts/verify-customize-unified').verifyCustomizeUnified({
        pet: petWindow, editor: customizationWindow, chatWindow, open: openCustomization, setSize: setPetSize,
        getWindow: () => customizationWindow, getSettings: () => settings,
        readSettings: () => loadSettings(settingsFile),
        setSaveFailure: value => { smokeCustomizationSaveFailure = Boolean(value); },
        restore: value => { settings = value; persistSettings();
          sendCompanionSettings(); chatWindow.syncAppearance(); }
      });
      process.stdout.write('PET_CUSTOMIZE_SMOKE_OK\n');
      app.exit(0);
      return;
    }

    if (process.env.PET_SMOKE_CHAT_ONLY === '1') {
      if (process.env.PET_SMOKE_CHAT_AVATAR === '1') {
        if (!saveCustomization({ ...settings.customization,
          appearance: { ...settings.customization.appearance, shape: 'aurora-cloud',
            auroraStyle: 'simple', bodyColor: '#8B72D8' } })) throw new Error('聊天头像测试外观保存失败');
      }
      await require('./scripts/verify-chat-integration').verifyChatIntegration({ pet: petWindow, chat, chatWindow,
        screen, getMenu: () => Menu.buildFromTemplate(menuTemplate()), getPresentation: () => edgeTuck.getPresentation(),
        hidePet, restorePet, powerMonitor, checkUpdates: checkForUpdates, getAboutWindow: () => aboutWindow,
        getBubbleWindow: () => bubble.getWindow() });
      app.quit();
      return;
    }

    if (process.env.PET_SMOKE_EDGE_ONLY === '1') {
      await require('./scripts/verify-edge-tuck').verifyEdgeTuck({
        pet: petWindow, bubble, quotaLabel, monitor: activityMonitor, screen,
        getThoughtWindow: () => thoughts?.getWindow(),
        getMenu: () => Menu.buildFromTemplate(menuTemplate()), setSize: setPetSize,
        getSettings: () => ({ ...settings }), showDialogue,
        getPresentation: () => edgeTuck.getPresentation(), prepare: initializeCodexCompanion,
        verifyNotices: async () => {
          try {
            await require('./scripts/verify-edge-companion').verifyEdgeCompanion({
              pet: petWindow, screen, quotaLabel, notice: edgeNoticeWindow,
              command: sendCommand,
              dock: dockPet, hide: hidePet, restore: restorePet,
              pause: () => edgeTuck.suspend(), resume: () => edgeTuck.resume(),
              setSetting: setCompanionSetting, setQuotaPreference: setCodexPreference,
              tick: time => { edgeNoticeNow = () => time; tickEdgeNotice(true); },
              reset: () => edgeNotice.reset(), getPresentation: () => edgeTuck.getPresentation()
            });
          } finally { edgeNoticeNow = () => performance.now(); lastEdgeNoticeTick = -Infinity; edgeNotice.reset(); }
        },
        setQuotaPreference: setCodexPreference,
        setEnabled: async enabled => { settings.codexEnabled = enabled; await codexCompanion.setEnabled(enabled); }
      });
      process.stdout.write('PET_EDGE_SMOKE_OK\n');
      app.exit(0);
      return;
    }

    if (IS_CODEX_STATUS_SMOKE_ONLY) {
      await require('./scripts/verify-codex-status-v20').verifyCodexStatusV20({
        pet: petWindow, quotaLabel, details: codexDetails, BrowserWindow, screen,
        prepare: initializeCodexCompanion, getController: () => codexCompanion,
        getSettings: () => ({ ...settings }), openDetails: openCodexDetails,
        setQuotaPreference: setCodexPreference,
        setColorMode: mode => { settings.colorMode = mode; colorModes.sync(); },
        getSnapshot: () => codexCompanion.getSnapshot(),
        setEnabled: async enabled => { settings.codexEnabled = enabled; await codexCompanion.setEnabled(enabled); }
      });
      app.exit(0); return;
    }
    if (!IS_CODEX_SMOKE_ONLY) {
      await require('./scripts/verify-companion').verifyCompanion({
        pet: petWindow, bubble, dialogue, monitor: activityMonitor, screen, BrowserWindow,
        command: sendCommand, setSetting: setCompanionSetting, getSettings: () => ({ ...settings }), showDialogue
      });
    }

    await require('./scripts/verify-codex-companion').verifyCodexCompanion({
      pet: petWindow, bubble, quotaLabel, monitor: activityMonitor, screen, BrowserWindow,
      getThoughtWindow: () => thoughts?.getWindow(),
      command: sendCommand, setSetting: setCompanionSetting, setSize: setPetSize,
      getMenu: () => Menu.buildFromTemplate(menuTemplate()), getSettings: () => ({ ...settings }),
      prepare: initializeCodexCompanion, getController: () => codexCompanion,
      canPresent: canPresentCodex, getMotionOwner: () => hostMotion,
      clearDialogue: () => { dialogue.dismiss(); hideBubble(); },
      setQuotaPreference: setCodexPreference,
      restorePetSettings: restoreSmokePetSettings,
      // 只在显式冒烟闭包提供模拟开关，不注册测试 IPC，也不显示真实授权弹窗。
      setEnabled: async enabled => { settings.codexEnabled = enabled; await codexCompanion.setEnabled(enabled); }
    });

    const inspectSleepVisual = async (pixels, minimumEyeHeight, screenshotPath = null) => {
      await new Promise(resolve => setTimeout(resolve, 250));
      sendCommand('wake');
      await new Promise(resolve => setTimeout(resolve, 120));
      sendCommand('sleep');
      await new Promise(resolve => setTimeout(resolve, 1100));
      const sleepVisual = await petWindow.webContents.executeJavaScript(`(() => {
      const zNodes = [...document.querySelectorAll('.eb-sleep-z')];
      const visibleZ = zNodes.filter(node => Number(node.getAttribute('opacity')) > 0.05);
      const eyeHeights = [...document.querySelectorAll('.eb-eye')]
        .map(node => node.getBoundingClientRect().height);
      const hasVisibleZInsideWindow = visibleZ.some(node => {
        const rect = node.getBoundingClientRect();
        return rect.left >= 0 && rect.top >= 0 &&
          rect.right <= window.innerWidth && rect.bottom <= window.innerHeight;
      });
      return {
        width: window.innerWidth,
        height: window.innerHeight,
        zCount: zNodes.length,
        visibleZCount: visibleZ.length,
        hasVisibleZInsideWindow,
        eyeHeights
      };
      })()`);
      if (sleepVisual.width !== pixels || sleepVisual.height !== pixels) {
        throw new Error(`${pixels} 尺寸错误：${sleepVisual.width} × ${sleepVisual.height}`);
      }
      if (sleepVisual.zCount !== 3 || sleepVisual.visibleZCount < 1) {
        throw new Error(`${pixels} 尺寸 Zzz 不可见：${JSON.stringify(sleepVisual)}`);
      }
      if (!sleepVisual.hasVisibleZInsideWindow) {
        throw new Error(`${pixels} 尺寸 Zzz 被窗口裁切：${JSON.stringify(sleepVisual)}`);
      }
      if (sleepVisual.eyeHeights.length !== 2 ||
        sleepVisual.eyeHeights.some(height => height < minimumEyeHeight)) {
        throw new Error(`${pixels} 尺寸睡眼过细：${JSON.stringify(sleepVisual.eyeHeights)}`);
      }
      if (screenshotPath) {
        const screenshot = await petWindow.webContents.capturePage();
        fs.writeFileSync(path.resolve(screenshotPath), screenshot.toPNG());
      }
    };

    setPetSize('micro');
    const tinyScreenshot = process.env.PET_SMOKE_SCREENSHOT;
    const microScreenshot = tinyScreenshot
      ? path.join(path.dirname(path.resolve(tinyScreenshot)),
        `${path.basename(tinyScreenshot, path.extname(tinyScreenshot))}-micro${path.extname(tinyScreenshot) || '.png'}`)
      : null;
    await inspectSleepVisual(60, 1, microScreenshot);
    process.stdout.write('PET_SLEEP_VISUAL_MICRO_OK\n');

    setPetSize('tiny');
    await inspectSleepVisual(80, 1.5, tinyScreenshot);
    process.stdout.write('PET_SLEEP_VISUAL_OK\n');

    const startY = petWindow.getPosition()[1];
    await petWindow.webContents.executeJavaScript(
      'window.petDesktop.bounce(); true'
    );
    await new Promise(resolve => setTimeout(resolve, 300));
    const jumpingY = petWindow.getPosition()[1];
    if (jumpingY >= startY) {
      throw new Error('原生窗口未执行向上弹跳');
    }

    await new Promise(resolve => setTimeout(resolve, BOUNCE_TOTAL_MS + 100));
    const settledY = petWindow.getPosition()[1];
    if (settledY !== startY) {
      throw new Error(`弹跳结束后位置未还原：${startY} -> ${settledY}`);
    }

    process.stdout.write('PET_BOUNCE_OK\n');
    process.stdout.write('PET_SMOKE_OK\n');
    app.exit(0);
  } catch (error) {
    writeError('冒烟检查失败', error);
    app.exit(1);
  }
}

function createPetWindow() {
  if (petWindow && !petWindow.isDestroyed()) return petWindow;
  const creationRevision = ++petWindowCreationRevision;
  invalidateCodexPage();
  if (creationRevision !== petWindowCreationRevision) return petWindow;

  const candidatePetWindow = new BrowserWindow({
    ...currentBounds(),
    title: APP_NAME,
    roundedCorners: false,
    transparent: true,
    focusable: false,
    frame: false,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    closable: true,
    skipTaskbar: true,
    show: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    alwaysOnTop: settings.alwaysOnTop,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
      devTools: !app.isPackaged
    }
  });
  if (creationRevision !== petWindowCreationRevision) {
    safelyInvokeWindow('旧球球窗口作废', () => {
      if (!candidatePetWindow.isDestroyed()) candidatePetWindow.destroy();
    });
    return petWindow;
  }
  edgeTuck?.dispose();

  petWindow = candidatePetWindow;
  spriteEdgeInk=null;spriteEdgeMapped=false;spriteIdleFacing=undefined;spriteTuckFraction=undefined;spriteEdgeHalf=false;
  edgeTuck = createEdgeTuck({ getWindow: () => petWindow,
    getVisibleHitTest: geometry => spriteEdgeMapped
      ? containsSpriteEdgeInk(spriteEdgeInk, { ...geometry, idleFacing: spriteIdleFacing, tuckFraction: spriteTuckFraction ?? (dogDreamSkinEnabled ? XIAOBAI_TUCK_FRACTION : undefined) })
      : EdgePeek.containsVisibleBody(settings?.customization?.appearance?.shape, geometry),
    getTuckDelay: () => EdgePeek.specFor(settings?.customization?.appearance?.shape)?.delayMs ?? 650,
    getWorkArea: bounds => screen.getDisplayMatching(bounds).workArea,
    getRetentionBounds: edgeRetentionBounds, onChange: applyPresentation,
    schedule: setTimeout, cancel: clearTimeout });
  const createdPetWindow = candidatePetWindow;
  const isCurrentPetWindow = () => petWindow === createdPetWindow;
  createdPetWindow.on('move',()=>{if(isCurrentPetWindow())dogDream?.reposition();});
  createdPetWindow.on('hide',()=>{if(isCurrentPetWindow())pauseDogDreamCycle();});
  createdPetWindow.on('show',()=>{if(isCurrentPetWindow())syncDogDream();});
  let renderRecoveryTimer = null;

  createdPetWindow.setAlwaysOnTop(settings.alwaysOnTop, 'floating');
  createdPetWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  createdPetWindow.setHiddenInMissionControl(true);
  createdPetWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  createdPetWindow.webContents.on('will-navigate', event => event.preventDefault());
  createdPetWindow.webContents.on('did-fail-load', (_event, code, description) => {
    if (!isCurrentPetWindow()) return;
    // The global window observer records the safe network code once.
    if (IS_SMOKE_TEST) app.exit(1);
  });
  createdPetWindow.webContents.on('render-process-gone', (_event, details) => {
    if (!isCurrentPetWindow()) return;
    activityMonitor?.stop();
    invalidateCodexPage();
    if (!isCurrentPetWindow()) return;
    // The global window observer records crash reason once.
    if (IS_SMOKE_TEST) { app.exit(1); return; }
    clearTimeout(renderRecoveryTimer);
    if (isQuitting) return;
    renderRecoveryTimer = setTimeout(() => {
      renderRecoveryTimer = null;
      if (isCurrentPetWindow() && !createdPetWindow.isDestroyed() && !isQuitting && !codexPageReady) {
        createdPetWindow.webContents.reload();
      }
    }, 1000);
  });
  createdPetWindow.once('ready-to-show', () => {
    if (!isCurrentPetWindow() || createdPetWindow.isDestroyed()) return;
    createdPetWindow.showInactive();
    if (!isCurrentPetWindow()) return;
    syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
    pomodoroWindows?.sync();
  });
  createdPetWindow.webContents.on('did-finish-load', () => {
    if (!isCurrentPetWindow()) return;
    clearTimeout(renderRecoveryTimer);
    renderRecoveryTimer = null;
    codexPageReady = true;
    if (!isCurrentPetWindow()) return;
    sendCompanionSettings();
    edgeTuck?.publish();
    if (!isCurrentPetWindow()) return;
    syncCodexSettings(codexCompanion?.getSnapshot(), true);
    syncWorkBuddyAnimationSettings(true);
    syncZcodeAnimationSettings(true);
    if (!isCurrentPetWindow()) return;
    activityMonitor.start();
    if (!isCurrentPetWindow()) return;
    finishSmokeTest();
  });
  createdPetWindow.webContents.on('did-start-loading', () => {
    if (isCurrentPetWindow()) { invalidateCodexPage(); sheepOfferingWindow?.hide(); }
  });
  createdPetWindow.on('move', () => {
    if (!isCurrentPetWindow()) return;
    notesCompanion?.repositionReminder?.();
    sheepOfferingWindow?.reposition();
    shortcutWindow?.sync();
    syncQuotaCardGroup();
    syncQuotaFreeStack();
    if (chatWindow?.isFollowingChat?.()) return;
    thoughts?.hide(); repositionBubble(); edgeNoticeWindow?.reposition();
  });
  createdPetWindow.on('resize', () => {
    if (!isCurrentPetWindow()) return;
    const actual=createdPetWindow.getBounds();if(spriteExpectedWindow===createdPetWindow&&spriteExpectedBounds&&actual.width===spriteExpectedBounds.width&&actual.height===spriteExpectedBounds.height)return;
    spriteExpectedBounds=null;
    sheepOfferingWindow?.update({eligible:false});
    dragState = null;
    shortcutWindow?.interrupt();
    stopMotion();
    edgeTuck?.recover();
    notesCompanion?.repositionReminder?.();
    if (isCurrentPetWindow()) repositionBubble();
  });
  createdPetWindow.on('show', () => {
    if (!isCurrentPetWindow()) return;
    if (edgeTuck?.getPresentation().mode === 'hidden') edgeTuck.restore();
    notesCompanion?.repositionReminder?.(true);
    pomodoroWindows?.sync();
  });
  createdPetWindow.on('hide', () => {

    // macOS may deliver hide after a quick hide/show pair. Do not hide a newly
    // reopened chat or re-tuck the pet for an obsolete native notification.
    if (!isCurrentPetWindow() || createdPetWindow.isVisible()) return;
    shortcutWindow?.interrupt();
    notesCompanion?.repositionReminder?.();
    dragState = null;
    chatWindow?.hide();
    if (edgeTuck?.getPresentation().mode !== 'hidden') edgeTuck?.hide();
    safelyInvokeWindow('隐藏时停止动作', stopMotion);
    if (!isCurrentPetWindow()) return;
    hideBubble();
    pomodoroWindows?.sync();
    if (!isCurrentPetWindow()) return;
    safelyInvokeWindow('隐藏时额度标签隐藏', () => quotaLabel?.hide());
    sheepOfferingWindow?.hide();
    safelyInvokeWindow('隐藏时守护战隐藏', () => quotaGuard?.close());
    safelyInvokeWindow('隐藏时 Codex 详情隐藏', () => codexDetails?.close());
    safelyInvokeWindow('隐藏时 API 余额趋势隐藏', () => apiBalanceDetails?.close());
    safelyInvokeWindow('隐藏时 API 卡片隐藏', () => apiUsageLabel?.hide());
    safelyInvokeWindow('隐藏时 ZCode 窗口隐藏', () => zcodeLink?.hide());
    if (!isCurrentPetWindow()) return;
    safelyInvokeWindow('隐藏时对白清理', () => dialogue?.dismiss());
  });
  let closedCleanupStarted = false;
  createdPetWindow.on('closed', () => {
    clearTimeout(renderRecoveryTimer);
    if (!isCurrentPetWindow() || closedCleanupStarted) return;
    closedCleanupStarted = true;
    setPetSleepState('unknown');
    shortcutWindow?.interrupt();
    notesCompanion?.repositionReminder?.();
    chatWindow?.hide();

    edgeTuck?.dispose();
    edgeNotice?.reset();
    safelyInvokeWindow('关闭时边缘提示销毁', () => edgeNoticeWindow?.destroy());
    if (isQuitting) {
      petWindow = null;
      return;
    }
    safelyInvokeWindow('关闭时页面状态清理', invalidateCodexPage);
    if (!isCurrentPetWindow()) return;
    safelyInvokeWindow('关闭时停止动作', () => stopMotion({ restore: false, notify: false, notifyRenderer: false }));
    if (!isCurrentPetWindow()) return;
    safelyInvokeWindow('关闭时活动监测清理', () => activityMonitor?.stop());
    if (!isCurrentPetWindow()) return;
    destroyBubbleSafely();
    if (!isCurrentPetWindow()) return;
    safelyInvokeWindow('关闭时额度标签销毁', () => quotaLabel?.destroy());
    safelyInvokeWindow('关闭时守护战销毁', () => quotaGuard?.destroy());
    safelyInvokeWindow('关闭时 Codex 详情销毁', () => codexDetails?.destroy());
    safelyInvokeWindow('关闭时 API 余额趋势销毁', () => apiBalanceDetails?.destroy());
    safelyInvokeWindow('关闭时 API 卡片销毁', () => apiUsageLabel?.destroy());
    safelyInvokeWindow('关闭时 ZCode 窗口隐藏', () => zcodeLink?.hide());
    thoughts?.destroy();stopDogDreamCycle();dogDream?.destroy();
    sheepOfferingWindow?.destroy();
    if (!isCurrentPetWindow()) return;
    safelyInvokeWindow('关闭时对白清理', () => dialogue?.dismiss());
    if (isCurrentPetWindow()) petWindow = null;
  });

  createdPetWindow.loadFile(path.join(__dirname, 'index.html')).catch(error => {
    if (!isCurrentPetWindow()) return;
    writeError('无法打开桌宠页面', error);
    if (IS_SMOKE_TEST) app.exit(1);
  });
  if (!isCurrentPetWindow()) {
    safelyInvokeWindow('旧球球窗口作废', () => {
      if (!createdPetWindow.isDestroyed()) createdPetWindow.destroy();
    });
    return petWindow;
  }
  return createdPetWindow;
}

function registerIpc() {
  ipcMain.handle('pet:feedback-submit', async (event, value) => {
    if (!fromGlobalSettings(event) || !feedbackReporting) return { error: '请重新打开意见反馈后再试。' };
    try { return await feedbackReporting.submit(value); }
    catch (error) { return { error: error.message || '提交未完成，请稍后重试。' }; }
  });
  ipcMain.handle('pet:feedback-auto-report', async (event, value) => {
    if (!fromGlobalSettings(event) || typeof value !== 'boolean' || !feedbackReporting) return { ok: false };
    if(value&&feedbackConsentFlight)return{ok:false};
    const epoch=++feedbackConsentEpoch,owner=globalSettingsWindow;
    try {
      if(FIRST_RELEASE&&value&&!automaticReportingEnabled(settings,true)){
        feedbackConsentFlight=true;
        const result=await dialog.showMessageBox(owner,{type:'question',title:'自动异常上报',
          message:'允许球球自动发送异常诊断吗？',
          detail:'用于排查运行异常、改善稳定性。发送到球球反馈接收服务：'+FEEDBACK_ENDPOINT+'\n发送字段：应用版本、操作系统类型和版本、设备架构、白名单异常模块、错误类型和错误码、首次与末次发生时间、发生次数、错误指纹及单次提交编号。\n不包含聊天、便签、登录凭据、个人文件路径、原始日志、堆栈或截图。关闭后停止自动发送并清除待上报队列，可随时在意见反馈中关闭。',
          buttons:['暂不开启','同意并开启'],defaultId:0,cancelId:0});
        if(epoch!==feedbackConsentEpoch||owner!==globalSettingsWindow||!fromGlobalSettings(event))return{ok:false};
        if(result.response!==1)return{ok:true,state:{...feedbackReporting.getState(),context:feedbackReporting.context()}};
      }
      if(FIRST_RELEASE&&!value)feedbackReporting.setEnabled(false);
      settings = saveSettings(settingsFile, { ...settings, autoReportErrors: value,
        ...(FIRST_RELEASE?{autoReportErrorsConsentVersion:value?AUTOMATIC_REPORT_CONSENT_VERSION:''}:{}) });
      feedbackReporting.setEnabled(value,{consentVersion:settings.autoReportErrorsConsentVersion});
      if (feedbackReporting.getState().enabled !== value) {
        settings = saveSettings(settingsFile, { ...settings, autoReportErrors: false,...(FIRST_RELEASE?{autoReportErrorsConsentVersion:''}:{}) });
        return { ok: false };
      }
      return { ok: true, state: { ...feedbackReporting.getState(), context: feedbackReporting.context() } };
    } catch (_) { return { ok: false }; }
    finally{if(value)feedbackConsentFlight=false;}
  });
  ipcMain.handle('pet:global-quota-cards-save',(event,value)=>{
    if(!fromGlobalSettings(event))return {ok:false};
    const config=normalizeQuotaCards(value);
    try { settings=saveSettings(settingsFile,{...settings,quotaCardOrder:config.order,quotaCardPinned:config.pinned});
      syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));syncQuotaFreeStack();
      return {ok:true,config:quotaCardConfig(),snapshot:globalSettingsSnapshot()};
    } catch (_) {return {ok:false,error:'保存未完成，请重试。',config:quotaCardConfig(),snapshot:globalSettingsSnapshot()};}
  });
  ipcMain.handle('pet:global-shortcuts-save', (event, config) => {
    if (!fromGlobalSettings(event) || !shortcutRegistrar) return { ok: false };
    const result = saveShortcutConfig(config);
    shortcutWindow?.sync();
    return result;
  });
  ipcMain.on('pet:global-shortcuts-record', (event, value) => {
    if (fromGlobalSettings(event, false) && typeof value === 'boolean') shortcutRegistrar?.setRecording(value && fromGlobalSettings(event));
  });
  ipcMain.handle('pet:global-settings-get', event => fromGlobalSettings(event, false) ? globalSettingsSnapshot() : null);
  ipcMain.handle('pet:global-workbuddy-connection', async (event, action) => {
    if (!FIRST_RELEASE || !workbuddyQuotaConnection || !fromGlobalSettings(event) ||
      event.sender.getURL() !== pathToFileURL(path.join(__dirname, 'global-settings.html')).href ||
      globalSettingsBusy || !['app', 'account', 'connect', 'disconnect', 'cancel', 'tasks-authorize', 'tasks-revoke', 'notifications-enable', 'notifications-disable'].includes(action)) return { status: 'busy' };
    globalSettingsBusy = true;
    const owner = globalSettingsWindow, controller = new AbortController();
    const abort = () => controller.abort();
    owner.once('closed', abort);
    owner.once('hide', abort);
    try {
      let result;
      if (action === 'app' || action === 'account') result = await workbuddyQuotaConnection.authorize(action, controller.signal);
      else if (action === 'cancel') result = workbuddyQuotaConnection.cancel();
      else if (action === 'disconnect') {
        workbuddyVerifiedAccountKey = null;
        await Promise.allSettled([workbuddyNotifications?.disable(), workbuddyChatConnection?.disable(),
          Promise.resolve().then(() => storeChatDataConsent().revoke('workbuddy'))]);
        result = await workbuddyQuotaConnection.disconnect();
      }
      else if (action === 'tasks-authorize') {
        result = await workbuddyQuotaConnection.authorizeTasks(controller.signal);
        if (['stored','ready','authorized'].includes(result.status)) settings = saveSettings(settingsFile, { ...settings, workbuddyTasksEnabled: true });
      }
      else if (action === 'tasks-revoke') {
        try { settings = saveSettings(settingsFile, { ...settings, workbuddyTasksEnabled: false }); }
        finally { result = await workbuddyQuotaConnection.revokeTasks(); }
      }
      else if (action === 'notifications-enable') {
        result = await workbuddyNotifications.enable(controller.signal);
        if (result.status === 'ready') settings = saveSettings(settingsFile, { ...settings, workbuddyNotificationsEnabled: true });
      }
      else if (action === 'notifications-disable') {
        try { settings = saveSettings(settingsFile, { ...settings, workbuddyNotificationsEnabled: false }); }
        finally { result = await workbuddyNotifications.disable(); }
      }
      else result = await completeStoreWorkBuddyConnection(controller.signal);
      if (controller.signal.aborted) return { status: 'cancelled' };
      return { ...result, snapshot: globalSettingsSnapshot() };
    } catch (error) { return controller.signal.aborted || error?.code === 'CANCELLED'
      ? { status: 'cancelled' } : { status: 'error', message: 'WorkBuddy 连接未完成，请重试。', snapshot: globalSettingsSnapshot() }; }
    finally { owner.removeListener('closed', abort); owner.removeListener('hide', abort); globalSettingsBusy = false; }
  });
  ipcMain.handle('pet:global-zcode-connection', async(event,action)=>{
    if(!FIRST_RELEASE||!zcodeQuotaConnection||!fromGlobalSettings(event)||event.sender.getURL()!==pathToFileURL(path.join(__dirname,'global-settings.html')).href||globalSettingsBusy||
      !['app','account','connect','disconnect','cancel','tasks-authorize','tasks-revoke','notifications-enable','notifications-disable'].includes(action))return{status:'busy'};
    globalSettingsBusy=true;const owner=globalSettingsWindow,controller=new AbortController(),abort=()=>controller.abort();owner.once('closed',abort);owner.once('hide',abort);
    try{
      let result;
      if(action==='app'||action==='account')result=await zcodeQuotaConnection.authorize(action,controller.signal);
      else if(action==='cancel')result=zcodeQuotaConnection.cancel();
      else if(action==='disconnect'){
        let cleanup;
        try { cleanup=await Promise.allSettled([()=>zcodeNotifications.disable(),()=>zcodeChatConnection.disable(),()=>storeChatDataConsent().revoke('zcode')].map(run=>Promise.resolve().then(run))); }
        finally { result=await zcodeQuotaConnection.disconnect(); }
        if(cleanup?.some(value=>value.status==='rejected'))throw Object.assign(new Error('ZCODE_REMINDER_CLEANUP_FAILED'),{code:'ZCODE_REMINDER_CLEANUP_FAILED'});
      }
      else if(action==='tasks-authorize'){
        result=await zcodeQuotaConnection.authorizeTasks(controller.signal);
        if(['stored','ready','authorized'].includes(result.status))settings=saveSettings(settingsFile,{...settings,zcodeTasksEnabled:true});
      }
      else if(action==='tasks-revoke'){
        try{settings=saveSettings(settingsFile,{...settings,zcodeTasksEnabled:false});}finally{result=await zcodeQuotaConnection.revokeTasks();}
      }
      else if(action==='notifications-enable'){
        result=await zcodeNotifications.enable(controller.signal);
        if(result.status==='ready')settings=saveSettings(settingsFile,{...settings,zcodeNotificationsEnabled:true});
      }
      else if(action==='notifications-disable'){
        try{settings=saveSettings(settingsFile,{...settings,zcodeNotificationsEnabled:false});}finally{result=await zcodeNotifications.disable();}
      }
      else result=await completeStoreZcodeConnection(controller.signal);
      if(controller.signal.aborted)return{status:'cancelled'};
      return{...result,snapshot:globalSettingsSnapshot()};
    }catch(error){if(controller.signal.aborted||error?.code==='CANCELLED')return{status:'cancelled'};const safe=require('./lib/mas-zcode-errors').zcodeConnectionError(error);writeError('ZCode 联动',{action,code:safe.code});return{status:'error',...safe,snapshot:globalSettingsSnapshot()};}
    finally{owner.removeListener('closed',abort);owner.removeListener('hide',abort);globalSettingsBusy=false;}
  });
  ipcMain.handle('pet:global-codex-connection', async (event, action) => {
    if (!FIRST_RELEASE || !storeEnableFlow || !fromGlobalSettings(event) ||
      event.sender.getURL() !== pathToFileURL(path.join(__dirname, 'global-settings.html')).href ||
      globalSettingsBusy || !['app', 'account', 'connect', 'disconnect', 'cancel'].includes(action)) return { status: 'busy' };
    globalSettingsBusy = true;
    try {
      if (action === 'cancel') {
        storeRuntime.clearPendingInstalledCodexApp();
        return { status: 'cancelled' };
      }
      if (action === 'app' || action === 'account') {
        const owner = globalSettingsWindow;
        const controller = new AbortController();
        const abort = () => controller.abort();
        owner.once('closed', abort);
        try {
          return await storeRuntime.authorizeInstalledCodex(action, controller.signal);
        } finally { owner.removeListener('closed', abort); }
      }
      if (chat?.getState().busy) return { status: 'busy' };
      if (action === 'disconnect') {
        await storeEnableFlow.disable('codex');
        storeChatDataConsent().revoke('codex');
        return { status: 'disconnected', snapshot: globalSettingsSnapshot() };
      }
      await storeEnableFlow.enable('codex', {
        interactive: false, restoreData: false,
        beforeConnect: () => storeRuntime.setChatEnabled('codex', true)
      });
      const result = storeEnableFlow.getState().codex.chat;
      const account = storeRuntime.getInstalledCodexAccountKey();
      if (account && fromGlobalSettings(event) && storeRuntime.isInstalledCodexConnected()) {
        storeChatDataConsent().grantCodexLink(account);
      }
      return { status: result.status, message: result.message, snapshot: globalSettingsSnapshot() };
    } catch (_) { return { status: 'error' }; }
    finally { globalSettingsBusy = false; }
  });
  ipcMain.handle('pet:global-settings-action', async (event, id, checked) => {
    if (!fromGlobalSettings(event) || globalSettingsBusy || typeof id !== 'string') return { error: '当前无法修改，请稍后重试。' };
    const item = findSettingsAction(settingsCommandTemplate(), id);
    if (!item || (item.type === 'checkbox' && typeof checked !== 'boolean')) return { error: '该选项暂不可用，请刷新后重试。' };
    globalSettingsBusy = true;
    try {
      if(FIRST_RELEASE&&item.id==='zcode-enabled'){openGlobalSettings('/zcode-menu');return{snapshot:globalSettingsSnapshot(),message:'请在 ZCode 设置中管理本机授权。'};}
      if(FIRST_RELEASE&&item.id==='workbuddy-enabled'){openGlobalSettings('workbuddy-settings');return{snapshot:globalSettingsSnapshot(),message:'请在 WorkBuddy 设置中管理本机授权。'};}
      if(IS_STORE_BUILD&&['codex-enabled','zcode-enabled','workbuddy-enabled'].includes(item.id)){openStoreConnections(item.id.replace('-enabled',''));return{snapshot:globalSettingsSnapshot(),message:'请在统一连接引导中管理该工具的授权。'};}
      // Await consent instead of reporting success while its window is still open.
      if (item.id === 'codex-enabled') await setCodexEnabled(checked);
      else if (item.id === 'zcode-enabled') await zcodeLink?.setEnabled(checked);
      else if (item.id === 'workbuddy-enabled') await setWorkBuddyEnabled(checked);
      else await item.click({ ...item, checked: item.type === 'checkbox' ? checked : true });
      const current = findSettingsAction(settingsCommandTemplate(), id);
      const mismatch = current && (item.type === 'checkbox' && current.checked !== checked || item.type === 'radio' && !current.checked);
      return { snapshot: globalSettingsSnapshot(), ...(mismatch ? { error: '设置未更改，请确认授权或稍后重试。' } : {}) };
    } catch (_) { return { error: '操作未完成，请重试。', snapshot: globalSettingsSnapshot() }; }
    finally { globalSettingsBusy = false; }
  });
  ipcMain.handle('pet:codex-consent-get', event => fromCodexConsentWindow(event) ? codexConsentInfo() : null);
  ipcMain.handle('pet:codex-consent-answer', (event, accepted) => {
    if (!fromCodexConsentWindow(event) || typeof accepted !== 'boolean') return false;
    return finishCodexConsent(accepted);
  });
  ipcMain.handle('pet:about-get', event => fromAboutWindow(event)
    ? { version: app.getVersion(), website: APP_WEBSITE, developer: '春野', ...(IS_APP_STORE_BUILD ? { storeBuild: true } : {}), update: aboutUpdateState } : null);
  ipcMain.handle('pet:about-website', event => {
    if (!fromAboutWindow(event, true)) return false;
    return shell.openExternal(APP_WEBSITE).then(() => true, () => false);
  });
  ipcMain.handle('pet:about-privacy', event => {
    if(!fromAboutWindow(event,true)||!event.sender.mainFrame||event.senderFrame!==event.sender.mainFrame||
      event.sender.getURL()!==pathToFileURL(path.join(__dirname,'about.html')).href)return false;
    return shell.openExternal(IS_APP_STORE_BUILD && FIRST_RELEASE ? 'https://qiuqiu.pet/privacy/mac-app-store/' : 'https://qiuqiu.pet/privacy/').then(()=>true,()=>false);
  });
  ipcMain.handle('pet:about-update', async event => {
    if (!fromAboutWindow(event, true)) return false;
    await checkForUpdates(true);
    return true;
  });
  ipcMain.handle('pet:about-release', async event => {
    if (!fromAboutWindow(event, true)) return false;
    if (IS_APP_STORE_BUILD) {
      if (aboutUpdateState.state !== 'ready' || !availableUpdate?.hasUpdate || aboutUpdateState.latestVersion !== availableUpdate.latestVersion) return false;
      return shell.openExternal(STORE_URL).then(() => true, () => false);
    }
    if (aboutUpdateState.state !== 'ready' || !availableUpdate || aboutUpdateState.latestVersion !== availableUpdate.latestVersion)
      return { state: 'error', code: 'VERSION_CHANGED', stage: 'prepare', message: '版本信息已变化，请重新检查更新。' };
    if (downloadFlight) return { state: 'error', code: 'DOWNLOAD_BUSY', stage: 'prepare', message: '安装包正在下载，请等待当前下载完成。' };
    const release = availableUpdate;
    const publish = progress => {
      const { path: _path, ...safeProgress } = progress;
      if (!isQuitting && availableUpdate === release) setAboutUpdate({ ...aboutReleaseState(release), download: safeProgress });
      return safeProgress;
    };
    if (!release.installer) return publish({ state: 'error', code: 'NO_MATCHING_INSTALLER', stage: 'prepare',
      message: release.downloadMessage || '暂未提供适合本机的安装包，请稍后再检查。' });
    try {
      downloadFlight = downloadInstaller(event.sender, release.installer, {
        downloadsPath: app.getPath('downloads'),
        onProgress: publish,
        onDiagnostic: detail => {
          if (!['CANCELLED', 'DOWNLOAD_COMPLETED', 'RESUME_ATTEMPT'].includes(detail.code)) writeError('安装包下载状态', {code:detail.code},
            {stage:'download',downloadStage:detail.stage,attempt:detail.attempt});
        }
      });
      const result = await downloadFlight;
      const state = publish(result);
      if (result.state === 'completed' && result.path && !isQuitting && !screenLocked) {
        try { shell.showItemInFolder(result.path); }
        catch (_) { writeError('安装包下载状态', {code:'DOWNLOAD_REVEAL_FAILED'}); }
      }
      return state;
    } catch (_) {
      writeError('安装包下载状态', {code:'DOWNLOAD_UNEXPECTED'});
      return publish({ state: 'error', code: 'DOWNLOAD_UNEXPECTED', stage: 'download', message: '下载未完成，可选择浏览器下载或国内下载。' });
    } finally { downloadFlight = null; }
  });
  ipcMain.handle('pet:about-download-alternative', async (event, source) => {
    if (IS_APP_STORE_BUILD) return false;
    if (!fromAboutWindow(event, true) || !['browser', 'domestic'].includes(source)) return false;
    if (downloadFlight) return { ok: false, message: '安装包正在下载，请等待当前下载完成。' };
    if (aboutUpdateState.state !== 'ready' || !availableUpdate || aboutUpdateState.latestVersion !== availableUpdate.latestVersion)
      return { ok: false, message: '版本信息已变化，请重新检查更新。' };
    const url = getDownloadFallbacks(availableUpdate)[source];
    if (!url) return { ok: false, message: '当前版本没有适合本机的此下载入口，请重新检查更新。' };
    try { await shell.openExternal(url); return { ok: true }; }
    catch (_) {
      writeError('安装包下载状态', {code:'BROWSER_OPEN_FAILED'});
      return { ok: false, message: '暂时无法打开下载页面，请稍后重试。' };
    }
  });
  ipcMain.on('pet:about-close', event => { if (fromAboutWindow(event)) aboutWindow.close(); });
  ipcMain.on('pet:quota-label-detail', (event, action, period) => { if (fromQuotaLabel(event)) openCodexDetails(action, period); });
  ipcMain.on('pet:quota-guard-open', event => { if (fromQuotaLabel(event) && quotaLabel.getWindow()?.isVisible()) openQuotaGuard(); });
  ipcMain.on('pet:quota-guard-close', event => { if (quotaGuard?.owns(event)) quotaGuard.close(); });
  ipcMain.on('pet:codex-details-close', event => { if (codexDetails?.owns(event)) { codexDetailReturn = null; codexDetails.close(); } });
  ipcMain.on('pet:codex-details-open', (event, action, period) => { if (codexDetails?.owns(event)) openCodexDetails(action, period); });
  ipcMain.on('pet:codex-details-thread', (event, id, turnId) => { if (codexDetails?.owns(event)) void openCodexDetailThread(id, turnId); });
  ipcMain.handle('pet:codex-details-read-all', (event, generation) => {
    if (!codexDetails?.owns(event) || !codexDetails.isVisible() || codexDetails.getAction() !== 'results' || isQuitting || screenLocked) return false;
    const snapshot = codexCompanion?.getSnapshot();
    if (snapshot?.enabled !== true || !Number.isSafeInteger(generation) || generation !== snapshot.generation) return false;
    try { return codexCompanion.markAllRead(); }
    catch (error) { writeError('标记 Codex 结果已读', error); return false; }
  });
  ipcMain.on('pet:codex-details-resize', (event, height) => { if (codexDetails?.owns(event)) codexDetails.resize(height); });
  ipcMain.handle('pet:api-usage-get', event => fromApiUsageWindow(event, false) ? apiUsage.getState() : null);
  ipcMain.handle('pet:api-usage-connect', (event, value) => fromApiUsageWindow(event) ? apiUsage.connect(value) : null);
  ipcMain.handle('pet:api-usage-refresh', event => fromApiUsageWindow(event) ? apiUsage.refresh() : null);
  ipcMain.handle('pet:api-usage-disconnect', event => fromApiUsageWindow(event) ? apiUsage.disconnect() : null);
  ipcMain.handle('pet:api-usage-guide', event => {
    if (!fromApiUsageWindow(event)) return false;
    return shell.openExternal('https://platform.openai.com/settings/organization/admin-keys')
      .then(() => true, () => false);
  });
  ipcMain.on('pet:promotion-ready', (event, token) => {
    const request = customizationPromotion, win = customizationWindow;
    if (!request || request.owner !== win || !fromCustomizationWindow(event) || !event.senderFrame ||
        event.senderFrame !== win.webContents.mainFrame || token !== request.token || screenLocked || isQuitting) return;
    request.ready = true; showCustomizationPromotion(win);
  });
  ipcMain.handle('pet:promotion-contact', async (event, action) => {
    const owner = customizationWindow, frame = event.senderFrame, session = customizationSession;
    const current = () => Boolean(owner && owner === customizationWindow && !owner.isDestroyed() && owner.isVisible() &&
      frame && frame === owner.webContents.mainFrame && event.sender === owner.webContents &&
      owner.webContents.getURL?.().split('?')[0] === pathToFileURL(path.join(__dirname,'customize.html')).href &&
      !screenLocked && !isQuitting && session === customizationSession);
    if (!current() || !['copy', 'save-qr'].includes(action)) return {ok:false,error:'请在定制页打开微信咨询后重试'};
    try {
      if (action === 'copy') { clipboard.writeText('ooOJBKoo'); return {ok:true}; }
      const result = await dialog.showSaveDialog(owner, {title:'保存微信二维码',defaultPath:'春野-微信二维码.jpg',filters:[{name:'JPEG 图片',extensions:['jpg']}]});
      if (!current() || result.canceled || typeof result.filePath !== 'string' || !path.isAbsolute(result.filePath)) return {ok:false,canceled:true};
      fs.copyFileSync(path.join(__dirname,'assets/promotion/wechat-contact-original.jpg'),result.filePath);
      return {ok:true};
    } catch (_) { return {ok:false,error:'操作未完成，请重试'}; }
  });
  ipcMain.handle('pet:customization-get', event => fromCustomizationWindow(event) && !screenLocked
    ? { customization: effectiveCustomization(settings.customization),
      appearancePresets: normalizeAppearancePresets(settings.appearancePresets).map(item => ({
        ...item, appearance: effectiveCustomization({ appearance: item.appearance }).appearance,
        codexPet: codexPetDescriptor(item.appearance) })),
      startupAppearance: effectiveAppearance(settings.startupAppearance),
      builtinPets: [codexPetDescriptor({ shape: 'codex-pet', codexPetId: XIAOBAI_ID })],
      codexPet: codexPetDescriptor(settings.customization.appearance), size: settings.size,
      quotaDisplay: quotaDisplayConfig({ fallback: false }), quotaModel: quotaDisplayModel() } : null);
  ipcMain.handle('pet:local-pets-list', event => {
    if(!fromLocalPetWindow(event)||screenLocked)return {ok:false,error:'请重新打开定制页后操作'};
    try { const result=localPetStore.listImported(); return {ok:true,skipped:result.skipped,pets:result.pets.map(localPetDescriptor)}; }
    catch (_) {return {ok:false,error:'暂时无法读取本地伙伴，请稍后重试'};}
  });
  ipcMain.handle('pet:local-pets-import', async event => {
    if(!fromLocalPetWindow(event)||screenLocked||localPetImportBusy)return {ok:false,error:'当前无法导入，请稍后重试'};
    localPetImportBusy=true;
    const owner=customizationWindow, session={owner,frame:event.senderFrame,invalid:false};
    localPetImportSession=session;
    const invalidate=()=>{session.invalid=true;};
    for(const type of ['hide','closed'])owner.on(type,invalidate);
    for(const type of ['did-start-loading','render-process-gone'])owner.webContents.on(type,invalidate);
    try {
      const result=await dialog.showOpenDialog(owner,{title:'导入本地伙伴',message:'选择包含 pet.json 和精灵图的文件夹',properties:['openDirectory']});
      if(result.canceled||!result.filePaths?.length)return {ok:false,canceled:true};
      if(!localPetImportIsCurrent())return {ok:false,error:'请重新打开定制页后操作'};
      const pet=await localPetStore.importDirectory(result.filePaths[0]);
      if(!localPetImportIsCurrent())return {ok:false,error:'请重新打开定制页后操作'};
      return {ok:true,pet:localPetDescriptor(pet)};
    } catch (_) {return {ok:false,error:'导入失败，请检查 pet.json 与静态 PNG/WebP 精灵图格式及大小'};}
    finally {
      for(const type of ['hide','closed'])owner.removeListener(type,invalidate);
      for(const type of ['did-start-loading','render-process-gone'])owner.webContents.removeListener(type,invalidate);
      localPetImportBusy=false;localPetImportSession=null;
    }
  });
  ipcMain.handle('pet:local-pets-delete', async (event, id) => {
    if (!fromLocalPetWindow(event) || screenLocked || localPetImportBusy || isQuitting) return {ok:false,error:'当前无法删除，请稍后重试'};
    if (typeof id !== 'string' || !/^codex-[a-f0-9]{64}$/.test(id)) return {ok:false,error:'皮肤编号无效，请刷新后重试'};
    const referenced = () => {
      const uses = appearance => appearance?.shape === 'codex-pet' && appearance.codexPetId === id;
      if (uses(settings?.customization?.appearance)) return '该皮肤正在桌面使用，请先切换其他皮肤并保存';
      if (uses(settings?.startupAppearance)) return '该皮肤是启动默认形象，请先更换启动默认形象';
      if ((settings?.appearancePresets || []).some(preset => uses(preset.appearance))) return '该皮肤已被「我的形象」收藏，请先删除对应收藏';
      return null;
    };
    const reason = referenced(); if (reason) return {ok:false,error:reason};
    localPetImportBusy = true;
    const owner = customizationWindow, session = {owner,frame:event.senderFrame,invalid:false};
    localPetImportSession = session;
    const invalidate = () => { session.invalid = true; };
    for (const type of ['hide','closed']) owner.on(type,invalidate);
    for (const type of ['did-start-loading','render-process-gone']) owner.webContents.on(type,invalidate);
    try {
      const pet = localPetStore.getImported(id);
      const result = await dialog.showMessageBox(owner, {type:'warning',title:'删除导入皮肤',
        message:'删除“' + pet.name + '”？',detail:'将球球保存的这份皮肤移入废纸篓，原始素材文件夹不受影响。',
        buttons:['取消','删除皮肤'],defaultId:0,cancelId:0,noLink:true});
      if (result.response !== 1) return {ok:false,canceled:true};
      if (!localPetImportIsCurrent()) return {ok:false,error:'请重新打开定制页后操作'};
      const currentReason = referenced(); if (currentReason) return {ok:false,error:currentReason};
      localPetDeletingId = id;
      await localPetStore.trashImported(id, target => shell.trashItem(target));
      return {ok:true,id};
    } catch (_) { return {ok:false,error:'删除未完成，请刷新后重试；原始素材不会被删除'}; }
    finally {
      for (const type of ['hide','closed']) owner.removeListener(type,invalidate);
      for (const type of ['did-start-loading','render-process-gone']) owner.webContents.removeListener(type,invalidate);
      localPetImportBusy = false; localPetImportSession = null; localPetDeletingId = null;
    }
  });
  ipcMain.handle('pet:codex-pets-connect', async event => {
    const isCurrent=()=>fromCustomizationWindow(event)&&!screenLocked&&event.senderFrame===event.sender.mainFrame&&customizationWindow.isVisible();
    if(!IS_STORE_BUILD||!masCodexPetLibrary||!isCurrent())return{ok:false,error:'请重新打开定制页后操作'};
    try{const library=await masCodexPetLibrary.sync({interactive:true,isCurrent});return{ok:true,library,canceled:library.status==='cancelled'};}
    catch(_){return{ok:false,error:'目录连接未完成，已导入的宠物仍可使用。'};}
  });
  ipcMain.handle('pet:codex-pets-list', async event => {
    if (!fromCustomizationWindow(event) || screenLocked) return { ok: false, error: '请重新打开定制页后操作' };
    try {
      const libraryState=masCodexPetLibrary?await masCodexPetLibrary.sync({isCurrent:()=>fromCustomizationWindow(event)&&!screenLocked}):null;
      const sources = codexPets.list(), imported = codexPets.listImported();
      const library = new Map(sources.pets.map(pet => [pet.importedId, pet]));
      for (const pet of imported.pets) library.set(pet.importedId, { ...pet, imported: true });
      return { ok: true, ...(libraryState?{library:libraryState}:{}), skipped: sources.skipped + imported.skipped,
        pets: [...library.values()].map(pet => ({ id: pet.id, name: pet.name, importedId: pet.importedId,
          imported: pet.imported === true, version: pet.version, rows: pet.rows, ...petSheetDescriptor(pet),
          ...(pet.frameMap ? { frameMap: pet.frameMap } : {}),
          ...(pet.actionLabels ? { actionLabels: pet.actionLabels } : {}),
          imageURL: pathToFileURL(pet.spritesheetPath).href })) };
    } catch (error) { writeError('读取 Codex 宠物', error); return { ok: false, error: '暂时无法读取宠物，请稍后重试' }; }
  });
  ipcMain.handle('pet:customization-size', (event, size) => {
    if (!fromCustomizationWindow(event) || screenLocked || !Object.hasOwn(SIZES, size)) return false;
    try { setPetSize(size); return true; }
    catch (error) { writeError('调整球球尺寸', error); return false; }
  });
  for (const action of ['add', 'rename', 'delete']) ipcMain.handle('pet:appearance-preset-' + action, async (event, value) => {
    if (!fromCustomizationWindow(event) || screenLocked) return { ok: false, error: '请重新打开定制页后操作' };
    if (action === 'add' && value?.appearance?.shape === 'codex-pet') {
      try { value = { ...value, appearance: await prepareCodexAppearance(value.appearance) }; }
      catch (error) { writeError('校验 Codex 宠物', error); return { ok: false, error: '宠物导入未完成，请重新读取后再试' }; }
    }
    return fromCustomizationWindow(event) && !screenLocked
      ? changeAppearancePreset(action, value) : { ok: false, error: '请重新打开定制页后操作' };
  });
  ipcMain.handle('pet:customization-save', async (event, value, setAsStartupDefault, quotaDisplay) => {
    if (!fromCustomizationWindow(event) || screenLocked) return false;
    if (value?.appearance?.shape === 'codex-pet') {
      try { value = { ...value, appearance: await prepareCodexAppearance(value.appearance) }; }
      catch (error) { writeError('校验 Codex 宠物', error); return false; }
    }
    if (!fromCustomizationWindow(event) || screenLocked) return false;
    return saveCustomization(value, setAsStartupDefault, quotaDisplay);
  });
  ipcMain.handle('pet:chat-get', event => fromChatWindow(event) && !screenLocked ? chatSnapshot() : null);
  ipcMain.handle('pet:chat-open-update', event => {
    if (!fromChatWindow(event) || screenLocked || isQuitting || !chatWindow.isVisible() || !availableUpdate) return false;
    return showUpdateResult(availableUpdate);
  });
  ipcMain.handle('pet:chat-provider', (event, provider) => {
    if (!fromChatWindow(event) || screenLocked || !chatWindow.isVisible()) return { accepted: false };
    return setChatProvider(provider);
  });
  ipcMain.handle('pet:chat-send', (event, text) => {
    if (!fromChatWindow(event) || screenLocked || chatProviderChanging || !chatWindow.isVisible()) return { accepted: false, error: '请打开聊天面板并等待来源切换完成后再发送。' };
    const provider=activeChat().getState().source||'codex';
    return storeChatSendWithConsent({event,provider,content:text,send:()=>activeChat().send(text)});
  });
  ipcMain.handle('pet:chat-stop', event => {
    if (fromChatWindow(event)) return activeChat().stop();
  });
  ipcMain.handle('pet:chat-new', event => {
    if (!fromChatWindow(event) || screenLocked || !chatWindow.isVisible()) return { accepted: false, error: '请打开聊天面板后再操作。' };
    return activeChat().newChat();
  });
  ipcMain.handle('pet:chat-select', (event, id) => {
    if (!fromChatWindow(event) || screenLocked || !chatWindow.isVisible()) return { accepted: false, error: '请打开聊天面板后再操作。' };
    return activeChat().selectChat(id);
  });
  ipcMain.handle('pet:chat-model', (event, id) => {
    if (!fromChatWindow(event) || screenLocked || !chatWindow.isVisible()) return { accepted: false, error: '请打开聊天面板后再操作。' };
    return activeChat().setModel(id);
  });
  ipcMain.handle('pet:chat-models-refresh', event => {
    if (!fromChatWindow(event) || screenLocked || !chatWindow.isVisible()) return { accepted: false, error: '请打开聊天面板后再操作。' };
    return activeChat().refreshModels();
  });
  ipcMain.handle('pet:chat-source', (event, source) => {
    if (!fromChatWindow(event) || event.senderFrame !== event.sender.mainFrame || screenLocked || !chatWindow.isVisible()) {
      return { accepted: false, error: '请打开聊天面板后再操作。' };
    }
        if(IS_STORE_BUILD && !chatSnapshot().sources.find(item=>item.id===source)?.enabled){openStoreConnections(source);return{accepted:false,error:'请先启用该工具的聊天授权。'};}
    return setChatProvider(source);
  });
  ipcMain.handle('pet:chat-open-connections',(event,provider)=>{
    if(!IS_STORE_BUILD||!fromChatWindow(event)||event.senderFrame!==event.sender.mainFrame||screenLocked||!chatWindow.isVisible()||!['codex','zcode','workbuddy'].includes(provider))return{accepted:false};
    openStoreConnections(provider);return{accepted:true};
  });
  ipcMain.on('pet:chat-close', event => { if (fromChatWindow(event)) chatWindow.hide(); });
  ipcMain.on('pet:network-online', event => {
    if (!isQuitting && fromPetWindow(event) && event.senderFrame === event.sender.mainFrame && net.isOnline()) {
      void codexCompanion?.recover?.('online'); workbuddyQuota?.recover('online'); apiBalance?.recover('online');
    }
  });
  ipcMain.on('pet:dog-dream-state',(event,payload)=>{
    if(!fromPetWindow(event)||event.senderFrame!==event.sender.mainFrame||!payload||!['sleep','sleep-lying'].includes(payload.pose)||typeof payload.ready!=='boolean')return;
    if(!payload.ready){if(payload.pause){pauseDogDreamCycle();return;}dogSleepReady=null;stopDogDreamCycle();return;}
    if(!dogDreamSkinEnabled||payload.petId!==dogDreamSkinId)return;
    const point=payload.head,body=payload.body;
    if(!point||!body||![point.x,point.y,body.x,body.y,body.width,body.height].every(Number.isFinite)||point.x<0||point.x>1||point.y<0||point.y>1||body.x<0||body.y<0||body.width<=0||body.height<=0||body.x+body.width>1.001||body.y+body.height>1.001)return;
    dogDreamPetId=effectiveCustomization(settings.customization).appearance.codexPetId;
    dogSleepPose=payload.pose;dogSleepReady={head:point,body};syncDogDream();
  });
  ipcMain.on('pet:sleep-state', (event, state) => {
    if (fromPetWindow(event) && event.senderFrame === event.sender.mainFrame && (state === 'awake' || state === 'sleep')) setPetSleepState(state);
  });
  ipcMain.on('pet:offering-state', (event, state) => {
    if (!fromPetWindow(event)) return;
    const ink=state?.ink,context=sheepCapsuleContext();
    const current=event.senderFrame===event.sender.mainFrame&&context&&state?.theme===context.theme&&state?.facing===context.facing;
    if(current&&!quotaCardGroupTransition?.isActive()&&!quotaCardGroup?.getState().expanded){
      if(acceptSheepCapsuleInk(state,context))syncQuotaCardGroup();
      else if(!ink&&state?.settled!==true){sheepCapsuleInk=null;sheepCapsuleReadAt=0;sheepCapsuleReadCount=0;refreshSheepCapsuleInk();}
    }
    if(current&&context.pose!=='sleep'&&!quotaCardGroupTransition?.isActive()&&!quotaCardGroup?.getState().expanded&&state?.settled===true&&ink&&[ink.x,ink.y,ink.width,ink.height].every(Number.isFinite)&&ink.x>=0&&ink.y>=0&&ink.width>0&&ink.height>0&&ink.x+ink.width<=1.001&&ink.y+ink.height<=1.001) {
      sheepBarInk={key:context.key,theme:context.theme,facing:context.facing,ink:{x:ink.x,y:ink.y,width:ink.width,height:ink.height}};syncQuotaCardGroup();
    }
    sheepOfferingWindow?.update(state);
    const next = normalizeSheepOfferingState(state);
    if (next?.theme !== 'christmas') sheepQuotaInk = null;
    else if (next.ink && !next.transient && state.settled === true) {
      sheepQuotaInk = { ...next, quotaStyle: quotaDisplayConfig().style };
      quotaLabel?.reposition();
    }
  });
  ipcMain.on('pet:offering-input', (event, input) => { sheepOfferingWindow?.handle(event,input); });
  ipcMain.on('pet:thought', (event, request) => {
    if (!fromPetWindow(event) || typeof request?.visible !== 'boolean') return;
    if (!request.visible) { thoughts?.hide(); return; }
    const snapshot = codexCompanion?.getSnapshot();
    if (pomodoroQuiet || !codexPageReady || screenLocked || chatWindow?.isVisible() || presentationSuppressed() || dragState || hostMotion ||
        !petWindow.isVisible() || !anyCompanionTaskActive()) return;
    thoughts?.show(request);
    if (workBuddyActiveCount() > 0) recordWorkBuddyReminder('thinking-visible', { activeCount: workBuddyActiveCount() });
  });
  ipcMain.on('pet:say', (event, scene) => {
    if (scene === 'thought' && !anyCompanionTaskActive()) return;
    if (!fromPetWindow(event)) return;
    if (scene?.event === 'play' && scene.sheepAction !== undefined) {
      const appearance = effectiveCustomization(settings.customization).appearance;
      if (appearance.shape !== 'new-year-sheep' || !SheepSkin.supportsAction(scene.sheepAction, SheepTheme.resolveTheme(appearance.sheepTheme, new Date()))) return;
      showDialogue('play', scene.sheepAction);
    } else showDialogue(scene);
  });

  ipcMain.on('pet:bubble-reply', (event, payload) => {
    const bubbleWindow = bubble?.getWindow();
    if (!bubbleWindow || bubbleWindow.isDestroyed() || event.sender !== bubbleWindow.webContents) return;
    if (isQuitting || screenLocked || !bubbleWindow.isVisible() || !petWindow?.isVisible()) return;
    if (!payload || !Number.isInteger(payload.id)) return;
    const action = dialogue.respond(payload.id, payload.action, performance.now());
    if (!action) return;
    hideBubble();
    if (action?.command === 'app-update') {
      if (action.open && availableUpdate?.latestVersion === action.version) void showUpdateResult(availableUpdate);
    } else if (action?.command === 'codex') void routeCodexAction(action.descriptor);
    else if(action?.command==='provider-task'&&action.provider==='zcode'){if(zcodePresentation?.id===action.alertId&&zcodePresentation.generation===action.generation)clearZcodePresentation();}
    else if (action?.command === 'provider-task' && action.provider === 'workbuddy') {
      if (workbuddyPresentation?.id === action.alertId && workbuddyPresentation.generation === action.generation) clearWorkBuddyPresentation();
    }
    else if (action === 'hydration-add') {
      if (!addHydration(hydrationBubbleCup)) void dialog.showMessageBox({ type: 'warning', message: '没有保存喝水记录，请检查本机存储后重试。' });
    }
    else if (action === 'hydration-snooze') {
      performHydrationAction('snooze');
      offerHydrationBubble('好呀，10 分钟后见。', [], 2400);
    }
    else if (action === 'hydration-undo') {
      if (!undoHydration(hydrationUndoId)) void dialog.showMessageBox({ type: 'warning', message: '没有撤销成功，请检查记录或本机存储后重试。' });
    }
    else sendCommand(action);
  });

  ipcMain.handle('hydration:get-state', event => {
    if (!hydration || screenLocked || isQuitting || !(hydrationCard?.from(event, false) || fromGlobalSettings(event, false))) return null;
    return hydrationState();
  });
  ipcMain.handle('hydration:action', (event, action, payload) => {
    if (screenLocked || isQuitting || !(hydrationCard?.from(event) || fromGlobalSettings(event))) return { ok: false, error: '当前无法操作，请重新打开喝水设置。' };
    if (action === 'undo-confirm' || action === 'clear-today') return confirmHydrationRecordAction(event, action);
    return performHydrationAction(action, payload);
  });
  ipcMain.on('hydration:confirmation-reply', (event, payload) => {
    const prompt = hydrationRecordPrompt;
    if (!prompt || !fromGlobalSettings(event) || prompt.owner !== globalSettingsWindow ||
        typeof payload?.id !== 'string' || payload.id !== prompt.id || typeof payload.confirmed !== 'boolean') return;
    finishHydrationRecordPrompt(payload.confirmed);
  });
  ipcMain.on('hydration:menu-visible', (event, visible) => {
    if (typeof visible === 'boolean' && !screenLocked && !isQuitting && hydrationCard?.from(event)) hydrationCard.setMenuVisible(visible);
  });

  ipcMain.on('pet:bubble-resize', (event, payload) => {
    const bubbleWindow = bubble?.getWindow();
    if (!bubbleWindow || bubbleWindow.isDestroyed() || event.sender !== bubbleWindow.webContents) return;
    bubble.resize(payload);
  });

  ipcMain.on('pet:drag-start', (event, rawPoint) => {
    if (!fromPetWindow(event) || screenLocked || !petWindow.isVisible()) return;
    const point = validPoint(rawPoint);
    if (!point) return;

    for (const card of Object.values(quotaCardControllers())) safelyInvokeWindow('额度卡焦点重置', () => {
      const win = card?.getWindow?.();
      if (win && !win.isDestroyed() && !win.webContents.isDestroyed?.()) win.webContents.send('pet:quota-card-pointer-reset');
    });
    shortcutWindow?.cancelHover();
    // 页面已在 pointerdown 清理待执行互动；不发送全局 stop，避免迟到后误杀新双击。
    stopMotion({ notifyRenderer: false });
    edgeTuck?.beginDrag();
    const [x, y] = petWindow.getPosition();
    dragState = { pointer: point, window: { x, y }, moved: false };
    quotaCardGroupTransition?.cancel();
    quotaCardGroup?.dismiss();syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
  });

  ipcMain.on('pet:drag-move', (event, rawPoint) => {
    if (!fromPetWindow(event) || !dragState || screenLocked) return;
    const point = validPoint(rawPoint);
    if (!point) return;
    if (!dragState.moved && Math.hypot(point.x - dragState.pointer.x, point.y - dragState.pointer.y) > 6) {
      dragState.moved = true;pauseDogDreamCycle(); shortcutWindow?.interrupt();
      if (weatherWindow?.isExpanded?.()) weatherWindow.resetExpanded(); hideBubble(); weatherWindow?.reposition();
    }
    petWindow.setPosition(
      dragState.window.x + point.x - dragState.pointer.x,
      dragState.window.y + point.y - dragState.pointer.y,
      false
    );
  });

  ipcMain.on('pet:drag-end', event => {
    if (!fromPetWindow(event) || !dragState) return;
    const moved = dragState.moved;
    dragState = null;
    syncDogDream();
    if (!screenLocked) {
      const anchor = hostMotion?.anchor;
      const visible = anchor && ensureVisibleBounds(anchor, screen.getAllDisplays(), screen.getPrimaryDisplay());
      if (!moved && anchor && anchor.x === visible.x && anchor.y === visible.y &&
        anchor.width === visible.width && anchor.height === visible.height) {
        // macOS 屏幕边缘下，pointerup 可能晚于双击动作到达主进程。
        // 动作锚点仍完整可见时只记住锚点，不把中途动画帧落盘。
        settings.x = anchor.x;
        settings.y = anchor.y;
        persistSettings();
      } else {
        // Only a real drag can dock. Keep a late click release from interrupting a new motion.
        if (moved || anchor) stopMotion({ notifyRenderer: false });
        const next = ensureVisibleBounds(petWindow.getBounds(), screen.getAllDisplays(), screen.getPrimaryDisplay());
        petWindow.setPosition(next.x, next.y, false);
        edgeTuck?.endDrag(moved);
        persistWindowPosition();
      }
      if (edgeTuck?.getPresentation().dragging) edgeTuck.endDrag(false);
      syncQuotaFreeStack();syncQuotaCardGroup();weatherWindow?.reposition();
    }
  });

  ipcMain.on('pet:bounce', event => {
    if (!fromPetWindow(event) || screenLocked || presentationSuppressed() || !petWindow.isVisible()) return;
    startWindowBounce();
  });


  ipcMain.on('pet:motion-start', (event, request) => {
    if (!fromPetWindow(event) || screenLocked || presentationSuppressed() || !petWindow.isVisible() || !request ||
      !Number.isSafeInteger(request.token) || request.token <= 0 ||
      (!getMotion(request.action) && !CompanionMotion.getMotion(request.action))) return;

    thoughts?.hide();
    dismissCodexPresentation();
    clearWorkBuddyPresentation();
    clearZcodePresentation();
    stopWindowBounce();
    hostMotion = { owner: 'user', token: request.token, action: request.action, anchor: petWindow.getBounds() };
    const bounds = petWindow.getBounds();
    const side = PetFacing.resolve(bounds, screen.getDisplayMatching(bounds).workArea, request.side);
    const softOrb=effectiveCustomization(settings.customization).appearance.shape==='soft-orb';
    const userSpriteClip = dogSpriteDescriptor?.id === XIAOBAI_ID && dogSpriteDescriptor.origin === 'builtin'
      ? dogSpriteClip({ hop: 'jump', jelly: 'jump', sway: 'wave', peek: 'waiting',
      bow: 'checking', spin: 'wave', dizzy: 'fail', turn: 'checking', nuzzle: 'wave',
      land: 'checking', stretch: 'jump' }[request.action]) : null;
    if (!windowMotion.start({ token: request.token, action: request.action, side,
      ...(softOrb?{visualOnly:true,durationMs:SoftOrbModel.duration(SoftOrbModel.actionForMotion(request.action,'user'))}
        :userSpriteClip?{durationMs:userSpriteClip.durationMs}:{}),
      reducedMotion: request.reducedMotion === true })) hostMotion = null;
  });

  ipcMain.on('pet:sprite-edge-ink',(event,packet)=>{
    if(!fromPetWindow(event))return;
    if(packet===null){spriteEdgeInk=null;return;}
    const mask=normalizeSpriteEdgeInk(packet);if(!mask||!spriteEdgeMapped||mask.id!==settings.customization.appearance.codexPetId)return;
    spriteEdgeInk = mask;
    if (spriteEdgeHalf) spriteTuckFraction = spriteHalfTuckFraction(mask, spriteIdleFacing, petWindow.getBounds());
    edgeTuck?.publish();
  });

  ipcMain.on('pet:codex-availability', (event, packet) => {
    if(packet?.source==='zcode'){
      const state=zcodeNotifications?.getState();
      if(!fromPetWindow(event)||!codexPageReady||!state?.connected||packet.generation!==state.generation||packet.pageEpoch!==codexPageEpoch||typeof packet.available!=='boolean')return;
      zcodeRenderer={generation:packet.generation,pageEpoch:packet.pageEpoch,available:packet.available};pumpZcodePresentation();return;
    }
    if (packet?.source === 'workbuddy') {
      const state = workbuddyNotifications?.getState();
      if (!fromPetWindow(event) || !codexPageReady || !state?.connected || packet.generation !== state.generation ||
        packet.pageEpoch !== codexPageEpoch || typeof packet.available !== 'boolean') return;
      workbuddyRenderer = { generation: packet.generation, pageEpoch: packet.pageEpoch, available: packet.available };
      pumpWorkBuddyPresentation(); return;
    }
    const snapshot = codexCompanion?.getSnapshot();
    if (!fromPetWindow(event) || !codexPageReady || !snapshot?.enabled || packet?.generation !== snapshot.generation ||
      packet.pageEpoch !== codexPageEpoch || typeof packet.available !== 'boolean') return;
    codexRenderer = { generation: packet.generation, pageEpoch: packet.pageEpoch, available: packet.available };
  });

  ipcMain.on('pet:codex-sprite-complete',(event,request)=>{
    if(fromPetWindow(event)&&event.senderFrame===event.sender.mainFrame&&request&&['hop','spin','bow'].includes(request.action)&&['jump','spin','happy'].includes(request.spriteAction))finishCodexSpriteMotion(request);
  });
  ipcMain.on('pet:codex-motion-ready', (event, request) => {
    if(request?.source==='zcode'){acceptZcodeMotionReady(event,request);return;}
    if (request?.source === 'workbuddy') { acceptWorkBuddyMotionReady(event, request); return; }
    if (!fromPetWindow(event) || !Number.isSafeInteger(request?.token) || request.token <= 0 ||
      !Number.isSafeInteger(request.alertId) || !Number.isSafeInteger(request.generation) ||
      !Number.isSafeInteger(request.pageEpoch) || request.pageEpoch <= 0 || !getMotion(request.action)) return;
    if (codexPresentation?.token === request.token && codexPresentation.id === request.alertId &&
      codexPresentation.generation === request.generation && codexPresentation.pageEpoch === request.pageEpoch) return;
    const snapshot = codexCompanion?.getSnapshot();
    const alert = snapshot?.currentAlert;
    const valid = settings.codexEnabled && snapshot?.enabled && codexHostAvailable() &&
      request.pageEpoch === codexPageEpoch && codexPresentation?.pageEpoch === codexPageEpoch &&
      alert?.id === request.alertId && alert.generation === request.generation && alert.motion === request.action &&
      codexPresentation?.id === alert.id && codexPresentation.generation === alert.generation && !codexPresentation.token;
    if (!valid) {
      sendCodexCommand({ command: 'codex-cancel', token: request.token, alertId: request.alertId,
        generation: request.generation, pageEpoch: request.pageEpoch });
      return;
    }
    const spriteClip = dogCodexSpriteClip(request.action);
    if (spriteClip && request.durationMs !== spriteClip.durationMs) {
      sendCodexCommand({ command: 'codex-cancel', token: request.token, alertId: request.alertId,
        generation: request.generation, pageEpoch: request.pageEpoch });
      return;
    }
    codexPresentation.token = request.token;
    thoughts?.hide();
    if (spriteClip) {
      codexCompanion.extendCompletedAlert(request.alertId, request.generation, spriteClip.durationMs + 2000);
      windowMotion.stop({ notify: false });
      prepareDogSpriteBounds(spriteClip);
      hostMotion = { owner: 'codex', token: request.token, action: request.action,
        spriteAction: spriteClip.id, anchor: petWindow.getBounds() };
      clearSpriteMotionTimer();
      const epoch = spriteMotionEpoch, completion = { ...request, spriteAction: spriteClip.id };
      spriteMotionTimer = setTimeout(() => {
        if (epoch === spriteMotionEpoch) finishCodexSpriteMotion(completion, true);
      }, spriteClip.durationMs + 2000);
      spriteMotionTimer.unref?.();
      const payload = dialogue.offerCodex(alert, performance.now(), alert.expiresAt - codexNow());
      if (payload) showBubble(payload);
      return;
    }
    hostMotion = { owner: 'codex', token: request.token, action: request.action, anchor: petWindow.getBounds() };
    const bounds = petWindow.getBounds();
    const appearance = effectiveCustomization(settings.customization).appearance;
    const durationMs = taskSkinMotionDuration(request);
    if (!windowMotion.start({ token: request.token, action: request.action, durationMs:appearance.shape==='soft-orb'?SoftOrbModel.duration(SoftOrbModel.actionForMotion(request.action,'codex',alert.kind)):durationMs,visualOnly:appearance.shape==='soft-orb',
      side: PetFacing.resolve(bounds, screen.getDisplayMatching(bounds).workArea) })) {
      dismissCodexPresentation();
      return;
    }
    const payload = dialogue.offerCodex(alert, performance.now(), alert.expiresAt - codexNow());
    if (payload) showBubble(payload);
  });

  ipcMain.on('pet:stop-motion', event => {
    if (fromPetWindow(event)) stopMotion({ notifyRenderer: false });
  });

  ipcMain.on('pet:context-menu', event => {
    if (!fromPetWindow(event)) return;
    showPetContextMenu();
  });
}

function registerDisplayRecovery() {
  const recover = () => {
    shortcutWindow?.interrupt();
    if (petWindow && !petWindow.isDestroyed()) {
      dragState = null;
      makeWindowVisible();
      edgeTuck?.recover();
      persistWindowPosition();
    }
    repositionBubble();
    hydrationCard?.reposition();
  };
  screen.on('display-added', recover);
  screen.on('display-removed', recover);
  screen.on('display-metrics-changed', (_event, _display, changedMetrics) => {
    if (Array.isArray(changedMetrics) && changedMetrics.length > 0 &&
      changedMetrics.every(metric => metric === 'workArea') && windowMotion.refreshWorkArea()) {
      repositionBubble();
      hydrationCard?.reposition();
      return;
    }
    recover();
  });
}

async function bootstrap() {
  if (process.platform === 'darwin') {
    // AppKit remembers panel geometry in this application's preferences.
    for (const mode of ['Open', 'Save']) {
      const key = 'NSNavPanelExpandedSizeFor' + mode + 'Mode';
      const saved = systemPreferences?.getUserDefault?.(key, 'string');
      const width = Number(saved?.match(/^\{([\d.]+),/)?.[1]);
      if (width > 900) systemPreferences.setUserDefault(key, 'string', '{760, 448}');
    }
  }
  if (IS_SMOKE_TEST) {
    const smokeDirectory = app.commandLine.getSwitchValue('user-data-dir');
    if (!smokeDirectory || fs.realpathSync(app.getPath('userData')) !== fs.realpathSync(smokeDirectory)) {
      throw new Error(`冒烟检查必须使用独立设置目录：指定=${smokeDirectory} 实际=${app.getPath('userData')}`);
    }
    if (process.env.PET_SMOKE_WEATHER_ONLY === '1') {
      const qaRootPath = process.env.PET_WEATHER_QA_ROOT;
      if (!qaRootPath || !path.isAbsolute(qaRootPath)) throw new Error('天气检查必须使用专属隔离目录');
      const qaRoot = fs.realpathSync(qaRootPath);
      if (!/^qiuqiu-weather-qa-[\w-]+$/.test(path.basename(qaRoot)) ||
          fs.realpathSync(app.getPath('userData')) !== path.join(qaRoot, 'profile')) {
        throw new Error('天气检查不能使用正式资料目录或目录链接');
      }
    }
    process.stdout.write('PET_USER_DATA_OK\n');
  }
  app.setActivationPolicy('accessory');
  if (app.dock) app.dock.hide();
  if(IS_STORE_BUILD){const applicationMenu=Menu.getApplicationMenu()||Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]);if(!applicationMenu.items.some(item=>item.id==='qiuqiu-store-tools'))applicationMenu.insert(1,new MenuItem({id:'qiuqiu-store-tools',label:'球球工具',submenu:[{label:FIRST_RELEASE?'Codex 设置':'工具连接',accelerator:'CommandOrControl+Shift+K',click:()=>openStoreConnections()},{label:'便签与待办',click:()=>notesCompanion?.openPanel()},{label:'番茄钟',click:()=>openPomodoro()},...(!FIRST_RELEASE&&process.mas===true&&process.qiuqiuMasDevelopmentCandidate===true?[{label:'验证插件安装（仅空测试目录）',click:async()=>{const result=await require('./lib/mas-plugin-install-probe').probePluginInstallation({app,dialog});fs.writeFileSync(path.join(app.getPath('userData'),'mas-installer-probe-result.json'),JSON.stringify(result),{mode:0o600});await dialog.showMessageBox({type:result.passed?'info':'warning',message:result.passed?'空测试目录插件安装验证通过':'空测试目录验证未通过',detail:'仅测试目录，不代表原软件任务已接通或商店审核通过。'});}}]:[])]}));Menu.setApplicationMenu(applicationMenu);}
  settingsFile = path.join(app.getPath('userData'), 'settings.json');
  if (IS_STORE_BUILD) storeRuntime = require('./lib/mas-provider-runtime').createMasProviderRuntime({
    firstRelease:FIRST_RELEASE, installedCodex:FIRST_RELEASE, directDistribution:IS_DIRECT_BUILD, app, dialog: {showOpenDialog: options => {
      const owner = FIRST_RELEASE ? globalSettingsWindow : storeConnectionsWindow;
      return owner && !owner.isDestroyed() ? dialog.showOpenDialog(owner, options) : dialog.showOpenDialog(options);
    }}, BrowserWindow, session, shell, fetch: (url, options) => net.fetch(url, options), diagnostic: process.mas !== true && !IS_DIRECT_BUILD,
    onChange: () => { notifyStoreConnections(); chat?.sourceChanged?.('workbuddy'); if (settings) syncWorkBuddyLabel(); },
    onManagedReady:provider=>{void storeEnableFlow?.restore(provider).catch(()=>{});} });
  codexPets = createCodexPetStore({
    ...(IS_STORE_BUILD ? { sourceRoot: path.join(app.getPath('userData'), 'codex-pets') } : {}),
    ...(IS_SMOKE_TEST && process.env.PET_CODEX_PETS_QA_SOURCE_ROOT ? { sourceRoot: process.env.PET_CODEX_PETS_QA_SOURCE_ROOT } : {}),
    importRoot: path.join(app.getPath('userData'), 'codex-pets'),
    readImageSize: (buffer, extension, size) => extension === '.png' ? nativeImage.createFromBuffer(buffer).getSize() : size
  });
  if(IS_STORE_BUILD&&require('./lib/mas-codex-pet-library').supportsMasCodexPetLibrary({app,mas:process.mas,directDistribution:IS_DIRECT_BUILD}))masCodexPetLibrary=require('./lib/mas-codex-pet-library').createMasCodexPetLibrary({app,directDistribution:IS_DIRECT_BUILD,
    dialog:{showOpenDialog:options=>dialog.showOpenDialog(customizationWindow,options)},store:codexPets,
    stateFile:path.join(app.getPath('userData'),'codex-pet-library-grant.json')});
  localPetStore=createCodexPetStore({namespace:'local',canPublishImport:localPetImportIsCurrent,sourceRoot:path.join(app.getPath('userData'),'local-pets'),importRoot:path.join(app.getPath('userData'),'local-pets'),
    readImageSize:(buffer,extension,size)=>extension==='.png'?nativeImage.createFromBuffer(buffer).getSize():size,
    validateImport:async(pet,buffer)=>{
      const owner=customizationWindow;if(!localPetImportIsCurrent())return false;
      const mime=path.extname(pet.spritesheetPath).toLowerCase()==='.webp'?'image/webp':'image/png';
      const dimensions=await owner.webContents.executeJavaScriptInIsolatedWorld(1004,[{code:`new Promise(resolve=>{const image=new Image();const timer=setTimeout(()=>resolve(null),5000);image.onload=async()=>{try{await image.decode();const bitmap=await createImageBitmap(image);bitmap.close();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;canvas.getContext('2d').drawImage(image,0,0,1,1);clearTimeout(timer);resolve({width:image.naturalWidth,height:image.naturalHeight})}catch(_){clearTimeout(timer);resolve(null)}};image.onerror=()=>{clearTimeout(timer);resolve(null)};image.src=${JSON.stringify(`data:${mime};base64,${buffer.toString('base64')}`)}})`}]);
      return localPetImportIsCurrent()&&dimensions?.width===8*(pet.frameWidth||192)*pet.spriteScale&&dimensions?.height===pet.rows*208*pet.spriteScale;
    }});
  if(!FIRST_RELEASE) apiUsage = createApiUsage({ filePath: path.join(app.getPath('userData'), 'openai-api-usage.enc'), safeStorage,
    ...(IS_SMOKE_TEST && process.env.PET_SMOKE_API_USAGE_ONLY === '1'
      ? { get: require('./scripts/verify-api-usage-integration').smokeGet,
        safeStorage: require('./scripts/verify-api-usage-integration').smokeStorage } : {}),
    onChange: state => {
      if (state.busy) apiLastAttemptAt = Date.now();
      if (apiUsageWindow && !apiUsageWindow.isDestroyed()) apiUsageWindow.webContents.send('pet:api-usage-state', state);
      syncApiUsageLabel();
    }
  });
  settings = loadSettings(settingsFile);
  hydration = createHydration(path.join(app.getPath('userData'), 'hydration.json'), {
    initialCard: IS_HYDRATION_DEV,
    onChange: () => { syncHydrationState(); refreshTrayMenu(); },
    onError: error => writeError('喝水记录', error)
  });
  hydrationDay = hydration.view().day;
  hydrationCard = createHydrationWindow({ BrowserWindow, screen, getState: hydrationState,
    isSuppressed: () => screenLocked || isQuitting, onError: error => writeError('喝水小组件', error) });
  if(FIRST_RELEASE)settings=FirstRelease.settingsForFirstRelease(settings);
  if(IS_STORE_BUILD&&!FIRST_RELEASE){void storeRuntime.desktopIntegration.restore().catch(()=>{});void storeRuntime.zcodeDesktopIntegration.restore().catch(()=>{});void storeRuntime.restorePluginInstallations().catch(()=>{});}
  if(IS_STORE_BUILD)await storeRuntime.restoreChatPreferences({codex:settings.codexEnabled,zcode:settings.zcodeEnabled,workbuddy:settings.workbuddyEnabled});
  feedbackReporting = createFeedbackReporting({ directory: path.join(app.getPath('userData'), 'diagnostics'),
    version: app.getVersion(), enabled: !IS_SMOKE_TEST && automaticReportingEnabled(settings,FIRST_RELEASE),
    requireExplicitAutomaticConsent:FIRST_RELEASE,automaticConsentVersion:settings.autoReportErrorsConsentVersion,
    fetch: (...args) => net.fetch(...args) });
  if(ACCEPTANCE_KIND==='soft-orb'&&!fs.existsSync(settingsFile)){
    const orb=normalizeAppearance({shape:'soft-orb',orbMaterial:'pearl',orbSecondaryColor:'#B7A7EC',bodyColor:'#F9F8FF',eyeColor:'#FDFDFD'});
    settings.customization.appearance=orb;settings.startupAppearance=orb;settings.size='medium';
  }
  if (ACCEPTANCE_KIND === 'weather' && !fs.existsSync(settingsFile)) {
    const cloud = normalizeAppearance({ ...settings.customization.appearance, shape: 'cloud', bodyColor: '#5B3BC7', eyeColor: '#FFFFFF' });
    settings.customization.appearance = cloud; settings.startupAppearance = cloud;
  }
  // The existing saved appearance wins over per-page legacy preferences.
  if (nativeTheme) nativeTheme.themeSource = settings.codexQuotaAppearance;
  // Theme choice survives restarts independently of the startup shape snapshot.
  settings.customization = { ...settings.customization, appearance: {
    ...settings.startupAppearance, sheepTheme: settings.customization.appearance.sheepTheme } };
  pomodoro = createPomodoro({ filePath: path.join(app.getPath('userData'), 'pomodoro.json'), now: () => pomodoroNow(),
    canEncourage: () => !pomodoroSuppressed() &&
      Boolean(petWindow && !petWindow.isDestroyed() && petWindow.isVisible() && !dragState && !hostMotion),
    onChange: syncPomodoro, onError: error => writeError('番茄钟记录', error) });
  pomodoroWindows = createPomodoroWindows({ BrowserWindow, ipcMain, screen,
    getPetWindow: () => petWindow,
    getPetBounds: () => petWindow && !petWindow.isDestroyed() ? petWindow.getBounds() : null,
    getPetPresentation: () => ({ ...edgeTuck?.getPresentation(), shape: settings?.customization?.appearance?.shape }),
    getWindowObstacles: functionWindowObstacles,
    getQuotaBounds: () => quotaLabel?.getVisibleBounds(),
    getQuotaWindowBounds: () => quotaLabel?.getWindow()?.getBounds(),
    getReminderBounds: () => {
      const win = notesCompanion?.getWindows().reminder;
      return win && !win.isDestroyed() && win.isVisible() ? win.getBounds() : null;
    },
    getSnapshot: () => pomodoro.getSnapshot(), onAction: (type, value) => pomodoro.action(type, value),
    isSuppressed: pomodoroSuppressed,
    onError: error => writeError('番茄钟窗口', error) });
  syncPomodoro();
  notesCompanion = createNotesCompanion({ BrowserWindow, screen, ipcMain, clipboard, dialog,
    requestOrganizeConsent:IS_STORE_BUILD?requestStoreNotesConsent:null,
    organizer: FIRST_RELEASE ? null : createNotesOrganizer({ workspaceDir: path.join(app.getPath('userData'), 'notes-workspace'),
      ...(IS_STORE_BUILD ? { createRpc: options => storeRuntime.createCodexChatRpc(options) } : {}) }),
    filePath: path.join(app.getPath('userData'), 'notes-todos.json'),
    getPetBounds: () => petWindow && !petWindow.isDestroyed() ? petWindow.getBounds() : null,
    getPetWindow: () => petWindow,
    getWindowObstacles: functionWindowObstacles,
    getPetPresentation: () => ({ ...edgeTuck?.getPresentation(), shape: settings?.customization?.appearance?.shape }),
    getDefaultTab: () => settings.notesDefaultTab,
    getAppearance: getNotesAppearance,
    getColorMode: () => settings.colorMode,
    isSuppressed: () => screenLocked || isQuitting,
    onComplete: () => { if (!pomodoroQuiet && !screenLocked && !isQuitting) sendCommand({ command: 'again', motion: 'hop' }); },
    onReminderLayout: () => pomodoroWindows?.sync(),
    onError: error => writeError('便签与待办', error) });
  nativeTheme?.on('updated', () => { if (settings.codexQuotaAppearance === 'system') notesCompanion?.syncAppearance(); });
  calendarWindow = createCalendarWindow({ BrowserWindow, Tray, nativeImage, screen, ipcMain, shell,
    filePath: path.join(app.getPath('userData'), 'calendar-preferences.json'), store: notesCompanion.getStore(),
    trackWindow: win => colorModes.track(win), getWeather: currentWeatherState,
    openWeatherCity: owner => weatherWindow?.openCity(owner), openWeatherDetail: owner => weatherWindow?.openDetails(owner), isSuppressed: () => screenLocked || isQuitting,
    onHolidayPreview: () => calendarHolidayReminders?.preview() || false,
    onTimePreview: kind => calendarTimeReminders?.preview(kind) || false,
    onChange: () => { refreshTrayMenu(); void calendarHolidayReminders?.resume(); void calendarTimeReminders?.resume(); },
    onError: error => writeError('日历', error) });
  chatWindow = createChatWindow({ BrowserWindow, screen, getPetWindow: () => petWindow,
    getAppearance: () => effectiveAppearance(settings?.customization?.appearance),
    getCodexPet: appearance => codexPetDescriptor(appearance),
    getAvatarImage: async appearance => {
      const key = JSON.stringify(appearance);
      for (let attempt = 0; attempt < 20; attempt++) {
        if (petWindow && !petWindow.isDestroyed()) {
          const ready = await petWindow.webContents.executeJavaScript(`(() => {
            const target = document.querySelector('#pet');
            return target?.dataset.avatarAppearance === ${JSON.stringify(key)} &&
              Boolean(target.querySelector(':scope > .eb-rive-aurora.ready'));
          })()`).catch(() => false);
          if (ready) return (await petWindow.webContents.capturePage()).toDataURL();
        }
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      return null;
    },
    alwaysOnTop: settings.alwaysOnTop,
    onFollowStart: () => { if (edgeTuck?.getPresentation().side) edgeTuck.restore(); },
    onMoveEnd: persistWindowPosition,
    onVisibilityChange: visible => {
      // Native visibility must reach the uploaded-action gate before the next
      // command; an unchanged cursor can otherwise defer activity for 1 second.
      if (visible) activityMonitor?.sampleNow(true);
      syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false }));
    },
    onError: error => writeError('聊天面板', error) });
  chat = createChatCompanion({ store: createChatStore(path.join(app.getPath('userData'), 'chat.json')),
    workspaceDir: path.join(app.getPath('userData'), 'chat-workspace'),
    initialModelSelection: settings.chatModel,
    onModelSelection: chatModel => { settings = saveSettings(settingsFile, { ...settings, chatModel }); },
    createRpc: options => {
      if (IS_SMOKE_TEST && (process.env.PET_SMOKE_CHAT_ONLY === '1' || process.env.PET_SMOKE_WORKBUDDY_ONLY === '1' || process.env.PET_SMOKE_CODEX_PETS_ONLY === '1' || process.env.PET_SMOKE_SHORTCUT_ONLY === '1')) return require('./scripts/verify-chat-integration').createSmokeChatRpc(options);
      fs.mkdirSync(options.workspaceDir, { recursive: true, mode: 0o700 });
      return (IS_STORE_BUILD ? storeRuntime.createCodexChatRpc : createCodexChatRpc)({ ...options, getWeatherContext: text => weatherContext(currentWeatherState(), text) });
    },
    onChange: state => {
      if (chat?.sourceChanged) chat.sourceChanged('codex');
      else if (!screenLocked) chatWindow.update(chatSnapshot(state));
    },
    onAction: performChatAction });
  let makeWorkbuddyChat;
  {
  const { createWorkBuddyTasks } = require('./lib/workbuddy-tasks');
  const { createWorkBuddyUsage } = require('./lib/workbuddy-usage');
  const createWorkBuddyConsent = !FIRST_RELEASE ? require('./lib/workbuddy-consent-window').createWorkBuddyConsent : null;
  const { createWorkBuddyDetailsWindow } = require('./lib/workbuddy-details-window');
  const createWorkBuddyChat = require('./lib/workbuddy-chat').createWorkBuddyChat;
  const { createWorkBuddyQuota } = require('./lib/workbuddy-quota');
  const { runWorkBuddy } = require('./lib/workbuddy-client');
  if (FIRST_RELEASE) {
    const { createDirectoryStorage } = require('./lib/mas-provider-runtime');
    const nativeZcodeDialog = { showOpenDialog: options => globalSettingsWindow && !globalSettingsWindow.isDestroyed()
      ? dialog.showOpenDialog(globalSettingsWindow, options) : dialog.showOpenDialog(options) };
    zcodeInstalledAccess = require('./lib/mas-installed-zcode-access').createMasInstalledZcodeAccess({app,directDistribution:IS_DIRECT_BUILD,diagnostic:!IS_DIRECT_BUILD&&process.mas!==true,dialog:nativeZcodeDialog,
      storage:createDirectoryStorage(path.join(app.getPath('userData'),'store-installed-zcode-grants'))});
    zcodeRun = require('./lib/mas-installed-zcode').createMasInstalledZcodeRunner({access:zcodeInstalledAccess});
    masZcodeProvider = require('./lib/mas-zcode-provider').createMasZcodeProvider({run:zcodeRun,directoryAccess:zcodeInstalledAccess.directoryAccess,
      installedAppAccess:zcodeInstalledAccess.installedAppAccess, credentialContext:{home:require('node:os').userInfo().homedir,username:require('node:os').userInfo().username},
      fetch:(url,options)=>net.fetch(url,options)});
    zcodeQuotaConnection = require('./lib/mas-zcode-quota-connection').createMasZcodeQuotaConnection({access:zcodeInstalledAccess,readAccount:()=>masZcodeProvider.readAccount(),
      storage:createDirectoryStorage(path.join(app.getPath('userData'),'store-zcode-purpose')),
      link:{getSnapshot:()=>zcodeLink?.getSnapshot({ includeTrends: false }),suspend:()=>zcodeLink?.suspend(),setEnabled:value=>value&&zcodeLink?.isEnabled()?zcodeLink.start():zcodeLink?.setEnabled(value),refresh:()=>zcodeLink?.refresh()},
      onAccountChanged:()=>{void zcodeNotifications?.disable();void zcodeChatConnection?.disable();clearZcodePresentation();},
      onChange:()=>{notifyStoreConnections();zcodeLink?.sync();syncQuotaCardGroup();}});
    zcodeChatConnection = require('./lib/mas-zcode-chat-connection').createMasZcodeChatConnection({
      storage:createDirectoryStorage(path.join(app.getPath('userData'),'store-zcode-chat-consent')),
      getAccountKey:()=>zcodeQuotaConnection.getAccountKey(),
      onChange:()=>{void selectDefaultStoreChatSource();notifyStoreConnections();if(!screenLocked)chatWindow?.update(chatSnapshot());},
      onDisable:()=>{if(!isQuitting&&chat?.zcodeDisabled)void chat.zcodeDisabled().catch(()=>{});}});
    const zcodeInstaller = require('./lib/mas-zcode-event-installation').createMasZcodeEventInstallation({app,directDistribution:IS_DIRECT_BUILD,diagnostic:!IS_DIRECT_BUILD&&process.mas!==true,dialog:nativeZcodeDialog,
      storage:createDirectoryStorage(path.join(app.getPath('userData'),'store-zcode-event-grants')),assetRoot:path.join(__dirname,'assets/zcode-desktop-hook')});
    zcodeNotifications = require('./lib/mas-zcode-task-notifications').createMasZcodeTaskNotifications({installer:zcodeInstaller,
      storage:createDirectoryStorage(path.join(app.getPath('userData'),'store-zcode-event-pairing')),
      getAccountKey:()=>zcodeQuotaConnection.getAccountKey(),verifyAccount:async(_expected,signal)=>({accountKey:await zcodeQuotaConnection.verifyAccount({signal})}),
      readTurnStatus:require('./lib/mas-zcode-turn-status').createMasZcodeTurnStatusReader({directoryAccess:zcodeInstalledAccess.directoryAccess}),
      onChange:()=>syncZcodeAnimationSettings(),onAlert:enqueueZcodeAlert,onClear:()=>syncZcodeAnimationSettings()});
    zcodeNotificationTimer=setInterval(()=>{void zcodeQuotaConnection.refreshAccount();void zcodeChatConnection.refreshAccount();void zcodeNotifications.refreshAccount();pumpZcodePresentation();void selectDefaultStoreChatSource();},3000);
    zcodeNotificationTimer.unref?.();
    workbuddyInstalledAccess = require('./lib/mas-installed-workbuddy-access').createMasInstalledWorkBuddyAccess({ app, directDistribution:IS_DIRECT_BUILD,diagnostic:!IS_DIRECT_BUILD&&process.mas!==true,
      dialog: { showOpenDialog: options => globalSettingsWindow && !globalSettingsWindow.isDestroyed() ? dialog.showOpenDialog(globalSettingsWindow, options) : dialog.showOpenDialog(options) },
      storage: createDirectoryStorage(path.join(app.getPath('userData'), 'store-installed-workbuddy-grants')) });
    workbuddyTaskAccess = require('./lib/mas-workbuddy-task-access').createMasWorkBuddyTaskAccess({ app, directDistribution:IS_DIRECT_BUILD,diagnostic:!IS_DIRECT_BUILD&&process.mas!==true,
      dialog: { showOpenDialog: options => globalSettingsWindow && !globalSettingsWindow.isDestroyed() ? dialog.showOpenDialog(globalSettingsWindow, options) : dialog.showOpenDialog(options) },
      storage: createDirectoryStorage(path.join(app.getPath('userData'), 'store-workbuddy-task-grants')) });
    workbuddyRun = require('./lib/mas-installed-workbuddy').createMasInstalledWorkBuddyRunner({ access: workbuddyInstalledAccess, taskAccess: workbuddyTaskAccess,
      getChatEnabled: () => workbuddyChatConnection?.getState().authorized === true,
      getAuthorizedChatAccountKey: () => workbuddyChatConnection?.getAuthorizedAccountKey() || null,
      getChatGrantEpoch: () => workbuddyChatConnection?.getGeneration() || 0 });
  } else {
  workbuddyRun = IS_SMOKE_TEST && process.env.PET_SMOKE_WORKBUDDY_ONLY === '1' && process.env.PET_SMOKE_WORKBUDDY_LIVE !== '1'
    ? require('./scripts/verify-workbuddy-integration').createSmokeWorkBuddyRunner() : runWorkBuddy;
  }
  makeWorkbuddyChat = () => (workbuddyChat = createWorkBuddyChat({ getWeatherContext: text => weatherContext(currentWeatherState(), text), store: createChatStore(path.join(app.getPath('userData'), 'workbuddy-chat.json')),
    run: workbuddyRun, initialModelSelection: settings.workbuddyModel,
    onModelSelection: workbuddyModel => { settings = saveSettings(settingsFile, { ...settings, workbuddyModel }); },
    onChange: () => chat?.sourceChanged?.('workbuddy'),
    onAction: performChatAction }));
  if (!FIRST_RELEASE) {
  workbuddyConsent = createWorkBuddyConsent({ BrowserWindow, ipcMain, positionWindow: positionFunctionWindow,
    getInfo: codexConsentInfo, getAppearance: getNotesAppearance, isPackaged: app.isPackaged,
    canRequest: () => !isQuitting && !screenLocked });
  }
  workbuddyUsage = (IS_STORE_BUILD && !FIRST_RELEASE ? storeRuntime.createWorkBuddyUsagePort : createWorkBuddyUsage)({ run: workbuddyRun, getAccountKey: () => workbuddyQuota?.getState({ includeHistory: false }).accountKey,
    onChange: () => workbuddyDetails?.update(workBuddyDetailsState()) });
  workbuddyTasks = (IS_STORE_BUILD && !FIRST_RELEASE ? storeRuntime.createWorkBuddyTasksPort : createWorkBuddyTasks)({ run: workbuddyRun, stateFile: path.join(app.getPath('userData'), 'workbuddy-task-state.json'), getAccountKey: () => workbuddyQuota?.getState({ includeHistory: false }).accountKey,
    onChange: () => { syncWorkBuddyLabel(); workbuddyDetails?.update(workBuddyDetailsState()); } });
  workbuddyQuota = (IS_STORE_BUILD && !FIRST_RELEASE ? storeRuntime.createWorkBuddyQuotaPort : createWorkBuddyQuota)({ run: workbuddyRun, ...(FIRST_RELEASE ? { watchAuth: () => () => {} } : {}), historyFile: path.join(app.getPath('userData'), 'workbuddy-quota-history.json'), onChange: state => {
    if (FIRST_RELEASE && (!state.enabled || ['ACCOUNT_CHANGED', 'LOGIN_REQUIRED', 'DIRECTORY_ACCESS_REQUIRED'].includes(state.errorCode))) workbuddyVerifiedAccountKey = null;
    const diagnostic = state.errorCode ? JSON.stringify({ code: require('./lib/workbuddy-quota-status').errorCode(state.errorCode), nextRetryAt: Number.isSafeInteger(state.nextRetryAt) ? state.nextRetryAt : null }) : '';
    if (diagnostic && diagnostic !== workbuddyDiagnosticKey) writeError('WorkBuddy 积分查询', {code:state.errorCode},
      {stage:'quota-query', ...state.diagnostic, severity: ['LOGIN_REQUIRED','ACCOUNT_CHANGED','UNSUPPORTED_PLATFORM','RATE_LIMITED'].includes(state.errorCode) ? 'warning' : 'error',
        expected: ['LOGIN_REQUIRED','ACCOUNT_CHANGED','UNSUPPORTED_PLATFORM','RATE_LIMITED'].includes(state.errorCode)});
    workbuddyDiagnosticKey = diagnostic;
    const tasksAllowed = !FIRST_RELEASE || workbuddyQuotaConnection?.getState().tasks.authorized === true;
    workbuddyTasks?.setEnabled(state.enabled && tasksAllowed); workbuddyUsage.setEnabled(state.enabled); syncWorkBuddyLabel(); workbuddyDetails?.update(workBuddyDetailsState());
    if (state.enabled && !state.busy && !state.error && state.report) { if (tasksAllowed) void workbuddyTasks?.refresh(false); void workbuddyUsage.refresh(false); }
  } });
  workbuddyLabel = require('./lib/workbuddy-label-window').createWorkBuddyLabelWindow({ BrowserWindow, screen, quotaOnly: FIRST_RELEASE, getPetWindow: () => petWindow, getBubbleBounds: quotaObstacleBounds,
    getStackAnchor: () => {
      const api = apiUsageLabel?.getWindow();
      return zcodeLink?.getVisibleBounds?.() || (api && !api.isDestroyed() && api.isVisible() ? api.getBounds() : quotaLabel?.getVisibleBounds?.());
    },
    getPresentation: () => ({ ...edgeTuck?.getPresentation(), quotaAnimateHide: quotaEdgeFadeOut || quotaCardGroupAnimate('workbuddy'), quotaGroupAnimate: quotaCardGroupAnimate('workbuddy'), quotaGroupIndex: quotaCardConfig().order.indexOf('workbuddy'), quotaReducedMotion: quotaReducedMotion(), quotaGroupHidden: quotaCardCollected('workbuddy') || quotaFreeStackPlan()?.hidden?.includes('workbuddy'), quotaGroupLayout: quotaFreeStackPlan()?.cards.workbuddy }),
    onLayout: syncQuotaFreeStack,
    getGuardEntry: () => !FIRST_RELEASE && settings.workbuddyEnabled === true && settings.workbuddyQuotaAlwaysVisible !== false && settings.workbuddyQuotaFunEnabled !== false
      && !(settings.zcodeQuotaFunEnabled !== false && zcodeLink?.isCardAvailable()) && !quotaLabel?.isGuardEntryVisible?.({includeStaged:true}) && !codexDetails?.isVisible() && !workbuddyDetails?.isVisible() && !apiBalanceDetails?.isVisible(),
    getObstacles: () => [quotaLabel, apiUsageLabel, zcodeLink, bubble, shortcutWindow, quotaGuard].flatMap(controller => {
      if (controller === quotaLabel) { const card = quotaLabel?.getVisibleBounds?.(); return card ? [card] : []; }
      const win = controller?.getWindow();
      return win && !win.isDestroyed() && win.isVisible() ? [win.getBounds()] : [];
    }),
    getAppearance: () => settings.codexQuotaAppearance,
    alwaysOnTop: settings.alwaysOnTop,
    onRefresh: () => { void workbuddyQuota.refresh(); },
    onTrend: () => { codexDetails?.close(); apiBalanceDetails?.close(); quotaGuard?.close(); workbuddyDetails?.open(workBuddyDetailsState('trend')); void workbuddyUsage?.refresh(false); },
    onGuard: () => { if (!FIRST_RELEASE) openQuotaGuard(true); },
    onTasks: openWorkBuddyTasks,
    onError: () => {} });
  workbuddyDetails = createWorkBuddyDetailsWindow({ BrowserWindow, screen, quotaOnly: FIRST_RELEASE,
    getAnchor: () => { const card = workbuddyLabel?.getWindow(); return card && !card.isDestroyed() && card.isVisible() ? card.getBounds() : petWindow?.getBounds(); },
    getAppearance: () => settings.codexQuotaAppearance, alwaysOnTop: settings.alwaysOnTop,
    onRefreshTasks: () => { void workbuddyTasks?.refresh(); },
    onOpenTask: id => { void openWorkBuddyTask(id); },
    onClearTasks: () => { workbuddyTasks?.dismissAll(); },
    onVisibilityChange: () => { syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); syncApiUsageLabel(); syncWorkBuddyLabel(); },
    onError: error => writeError('WorkBuddy 趋势窗口', error) });
  app.on('browser-window-created', (_event, win) => {
    for (const event of ['move', 'resize', 'show', 'hide', 'closed']) win.on(event, () => {
      if (win === petWindow || win === bubble?.getWindow()) syncWorkBuddyLabel();
    });
  });
  if (FIRST_RELEASE) {
    workbuddyQuotaConnection = require('./lib/mas-workbuddy-quota-connection').createMasWorkBuddyQuotaConnection({
      access: workbuddyInstalledAccess, quota: workbuddyQuota, usage: workbuddyUsage, taskAccess: workbuddyTaskAccess, tasks: workbuddyTasks,
      saveEnabled: value => { settings = saveSettings(settingsFile, { ...settings, workbuddyEnabled: value }); },
      onChange: () => { syncWorkBuddyLabel(); syncQuotaCardGroup(); workbuddyDetails?.update(workBuddyDetailsState());
        void workbuddyNotifications?.refreshAccount(); void workbuddyChatConnection?.refreshAccount(); } });
    const { createDirectoryStorage } = require('./lib/mas-provider-runtime');
    workbuddyChatConnection = require('./lib/mas-workbuddy-chat-connection').createMasWorkBuddyChatConnection({
      storage: createDirectoryStorage(path.join(app.getPath('userData'), 'store-workbuddy-chat-consent')),
      getAccountKey: currentWorkBuddyAccountKey,
      onChange: syncWorkBuddyChatConnection,
      onDisable: () => { if (!isQuitting && chat?.workbuddyDisabled) void chat.workbuddyDisabled().catch(() => {}); }
    });
    const restoreWorkBuddyChat = workbuddyChatConnection.restore().catch(() => writeError('WorkBuddy 聊天恢复', { code: 'CHAT_RESTORE_FAILED' }));
    const eventInstaller = require('./lib/mas-workbuddy-event-installation').createMasWorkBuddyEventInstallation({ app, directDistribution:IS_DIRECT_BUILD,diagnostic:!IS_DIRECT_BUILD&&process.mas!==true,
      dialog: { showOpenDialog: options => globalSettingsWindow && !globalSettingsWindow.isDestroyed()
        ? dialog.showOpenDialog(globalSettingsWindow, options) : dialog.showOpenDialog(options) },
      storage: createDirectoryStorage(path.join(app.getPath('userData'), 'store-workbuddy-event-grants')),
      assetRoot: path.join(__dirname, 'assets/workbuddy-desktop-hook') });
    workbuddyNotifications = require('./lib/mas-workbuddy-task-notifications').createMasWorkBuddyTaskNotifications({
      installer: eventInstaller, storage: createDirectoryStorage(path.join(app.getPath('userData'), 'store-workbuddy-event-pairing')),
      getAccountKey: currentWorkBuddyAccountKey,
      verifyAccount: (expectedAccountKey, signal) => workbuddyRun('account-check', { expectedAccountKey }, { signal }),
      onChange: () => { syncWorkBuddyAnimationSettings(); },
      onAlert: enqueueWorkBuddyAlert,
      onClear: () => { syncWorkBuddyAnimationSettings(); }
    });
    if (settings.workbuddyNotificationsEnabled !== false) void workbuddyNotifications.restore().catch(() => writeError('WorkBuddy 动画提醒恢复', { code: 'REMINDER_RESTORE_FAILED' }));
    workbuddyNotificationTimer = setInterval(() => {
      void workbuddyNotifications.refreshAccount().catch(() => {});
      void workbuddyChatConnection.refreshAccount().catch(() => {});
      pumpWorkBuddyPresentation();
      syncQuotaFunEntry();
    }, 500);
    workbuddyNotificationTimer.unref?.();
    void (async () => {
      try {
        await restoreWorkBuddyChat;
        await workbuddyQuotaConnection.restore(settings.workbuddyEnabled, { tasksEnabled: settings.workbuddyTasksEnabled !== false });
        if (workbuddyQuotaConnection.getState().connected) {
          const identity = await workbuddyRun('account-check', {});
          if (!isQuitting && workbuddyQuotaConnection.getState().connected) {
            workbuddyVerifiedAccountKey = identity.accountKey;
            await workbuddyChatConnection.refreshAccount();
            await workbuddyNotifications.refreshAccount();
          }
        }
      } catch { writeError('WorkBuddy 连接恢复', { code: 'CONNECTION_RESTORE_FAILED' }); }
      finally { finishStoreChatRestore(); }
    })();
  } else workbuddyQuota.setEnabled(settings.workbuddyEnabled);
  }
  let lastChatAvailability;
  chat = createChatSources({ codex: chat, createWorkbuddy: IS_STORE_BUILD && !FIRST_RELEASE ? ()=>require('./lib/workbuddy-cli-chat-companion').createWorkBuddyCliChatCompanion({connection:storeRuntime.workbuddyCli,prepare:options=>storeRuntime.prepareWorkbuddyChat(options),onChange:()=>chat?.sourceChanged('workbuddy')}) : makeWorkbuddyChat,
    isWorkbuddyEnabled: () => FIRST_RELEASE ? workbuddyChatConnection?.getState().authorized === true
      : (IS_STORE_BUILD ? storeRuntime.isChatEnabled('workbuddy') : settings.workbuddyEnabled === true),
    initialSource: settings.chatSource,
    isZcodeEnabled: () => FIRST_RELEASE ? zcodeChatConnection?.getState().authorized === true : (IS_STORE_BUILD?storeRuntime.isChatEnabled('zcode'):(zcodeLink ? zcodeLink.isEnabled() : settings.zcodeEnabled === true)),
    onSelect: (chatSource, change) => {
      if (FIRST_RELEASE && change?.reason === 'disabled') return;
      settings = saveSettings(settingsFile, { ...settings, chatSource, chatProvider: chatSource === 'workbuddy' ? 'workbuddy' : 'codex' });
    },
    onChange: state => {
      if (FIRST_RELEASE) {
        const availability = [state.source, state.busy, state.sourceChanging, state.connection, state.modelsStatus, state.accountMismatch].join('|');
        if (availability !== lastChatAvailability) {
          lastChatAvailability = availability;
          void selectDefaultStoreChatSource();
        }
      }
      notifyStoreConnections();
      if (!screenLocked) chatWindow.update(chatSnapshot(state));
    },
    createZcode: () => createChatCompanion({
      store: createChatStore(path.join(app.getPath('userData'), 'zcode-chat.json')),
      workspaceDir: path.join(app.getPath('userData'), 'zcode-chat-workspace'),
      providerName: 'ZCode', resolveModel: resolveZcodeChatModel,
      providerErrors: { UNSUPPORTED: '当前 ZCode 版本或登录方式暂不支持球球聊天，请更新 ZCode 或更换可用账号后重试。',
        ZCODE_TEAM_SELECTION_REQUIRED: '请先在 ZCode 中选择完整的团队、项目和套餐，再重试模型列表。',
        ZCODE_PERSONAL_CONFIG_INVALID: 'ZCode 自定义供应商配置暂时无法读取，请在 ZCode 中检查后重试。',
        ZCODE_TEAM_KEY_MISSING: '当前团队尚未配置可用 API Key，请在 ZCode 中完成团队配置，再重试模型列表。',
        ZCODE_TEAM_ACCESS_DENIED: '当前账号无权使用所选团队或项目，请在 ZCode 中检查成员和席位权限，再重试模型列表。',
        ZCODE_LOGIN_REQUIRED: 'ZCode 登录已失效，请先在 ZCode 中重新登录，再重试模型列表。',
        VERIFICATION_REQUIRED: '请先在 ZCode 中完成安全验证后重试。',
        UNSAFE_CONFIG: '当前 ZCode 无法以仅聊天方式连接，请检查设置或更新 ZCode 后重试。' },
      initialModelSelection: settings.zcodeChatModel,
      onModelSelection: zcodeChatModel => { settings = saveSettings(settingsFile, { ...settings, zcodeChatModel }); },
      createRpc: options => {
        fs.mkdirSync(options.workspaceDir, { recursive: true, mode: 0o700 });
        if (FIRST_RELEASE) return require('./lib/mas-zcode-official-chat').createMasZcodeOfficialChatClient({...options,
          access:zcodeInstalledAccess,expectedAccountKey:zcodeChatConnection.getAuthorizedAccountKey(),
          getAuthorizedAccountKey:()=>zcodeChatConnection.getAuthorizedAccountKey(),getChatGrantEpoch:()=>zcodeChatConnection.getGeneration(),
          getWeatherContext:text=>weatherContext(currentWeatherState(),text)});
        if (IS_STORE_BUILD) return storeRuntime.createZcodeChatRpc(options);
        return createZcodeChatRpc({ ...options, getWeatherContext: text => weatherContext(currentWeatherState(), text) });
      },
      onChange: () => chat?.sourceChanged('zcode'), onAction: performChatAction
    }) });
  if(IS_STORE_BUILD) {
    storeEnableFlow=require('./lib/mas-enable-flow').createMasEnableFlow({
      canRestoreData:provider=>settings?.[provider+'Enabled']===true,
      ensureDirectory:(provider,options)=>storeRuntime.ensureDirectory(provider,options),
      refreshData:async(provider,{interactive})=>{
        if(provider==='codex') {if(!settings.codexEnabled)await setCodexEnabled(true);else await codexCompanion.refresh();const snap=codexCompanion.getSnapshot();return{available:!snap.error,message:FIRST_RELEASE?'Codex 任务目录已授权，仅显示可读取的部分日志任务；额度与聊天保持原连接。':'Codex 已授权，额度和任务以实际读取结果为准。'};}
        if(provider==='zcode'){if(!zcodeLink.isEnabled())await zcodeLink.setEnabled(true);else await zcodeLink.refresh?.();return{available:true,message:'ZCode 已授权；显示已有套餐信息和历史任务，空套餐不代表聊天可用。'};}
        await storeRuntime.probeWorkbuddyDesktop();
        if(!settings.workbuddyEnabled)await setWorkBuddyEnabled(true,{openLogin:false});
        await workbuddyQuota.refresh();
        const state=storeRuntime.workbuddy.getState();
        return{available:state.status==='connected',message:state.status==='connected'?'网站积分已读取；桌面历史任务需选择缓存账户范围。':state.status==='needs-login'?'任务目录已授权；官网积分查询可另行授权，不影响聊天。':'任务目录已授权，积分暂未读取成功。'};
      },
      connectChat:async(provider,{interactive})=>{
        if(chat?.getState().busy)return{status:'unavailable',message:'正在回复，保留当前聊天；完成后可重试启用。'};
        if(provider==='workbuddy'){
          const prepared=await storeRuntime.prepareWorkbuddyChat({interactive});if(prepared.status!=='ready')return prepared;
          await storeRuntime.workbuddyCli.connect();await storeRuntime.workbuddyCli.refresh();
          return{status:storeRuntime.workbuddyCli.getState().connected&&!storeRuntime.workbuddyCli.getState().error&&storeRuntime.workbuddyCli.getState().gatewayReachable?'ready':'unavailable',message:'球球专用聊天；不接管原桌面会话。'};
        }
        const available=await storeRuntime.prepareChat(provider,{interactive, deferQuota:FIRST_RELEASE});
        if(available.status!=='ready')return available;
        try{if(interactive){await chat.selectSource(provider);await chat.connect();}else await chat.connectSource(provider);}catch(error){if(error.code==='ACCOUNT_CHANGED')return{status:'needs-new-chat',message:'请打开聊天并开始一段新对话，旧记录会保留。'};throw error;}const state=chat.getSourceState(provider);
        if(FIRST_RELEASE&&provider==='codex'&&state.connection==='ready'&&state.modelsStatus==='ready'&&!settings.codexEnabled)void setCodexEnabled(true);
        return{status:state.connection==='ready'&&state.modelsStatus==='ready'?'ready':'unavailable',message:state.connection==='ready'&&state.modelsStatus==='ready'?'聊天已连接。':state.error||'聊天尚未就绪，请稍后重试。'};
      },
      revoke:async provider=>{
        await storeRuntime.cancelPluginInstallation(provider);
        await storeRuntime.setChatEnabled(provider,false);
        if(provider==='codex')await setCodexEnabled(false);
        else if(provider==='zcode'){await zcodeLink.setEnabled(false);await storeRuntime.zcodeDesktopIntegration.revoke();}
        else {await setWorkBuddyEnabled(false);await storeRuntime.disconnectWorkbuddyChat();await storeRuntime.desktopIntegration.revoke();}
        await storeRuntime.revoke(provider);
      },onChange:()=>{
        void selectDefaultStoreChatSource();
        notifyStoreConnections();
        if(FIRST_RELEASE&&!screenLocked)chatWindow?.update(chatSnapshot());
      }
    });
    // Restore only already-enabled providers. No picker, login or account change.
    void (async()=>{for(const provider of STORE_PROVIDERS){if((!FIRST_RELEASE || provider==='codex') && storeRuntime.isChatEnabled(provider))await storeEnableFlow.enable(provider,{interactive:false});}})().catch(()=>{}).finally(() => { if (FIRST_RELEASE) finishStoreChatRestore(); });
  }
  dialogue = new DialogueDirector({ now: performance.now(), enabled: settings.bubblesEnabled });
  sheepOfferingWindow = createSheepOfferingWindow({BrowserWindow,screen,getPetWindow:()=>petWindow,
    getTheme:()=>settings?.customization?.appearance?.shape==='new-year-sheep'?SheepTheme.resolveTheme(settings.customization.appearance.sheepTheme,new Date()):'none',
    getSuppressed:()=>screenLocked||!codexPageReady||presentationSuppressed()||edgeTuck?.getPresentation().mode!=='free',
    alwaysOnTop:settings.alwaysOnTop,
    onPointer:packet=>{
      if (packet.type === 'begin') shortcutWindow?.setSuspended(true);
      else if (packet.type === 'drop' || packet.type === 'cancel') shortcutWindow?.setSuspended(false);
      if(petWindow&&!petWindow.isDestroyed())petWindow.webContents.send('pet:offering-pointer',packet);
    },
    onError:error=>writeError('咩咩送物窗口',error)});
  thoughts = createThoughtWindow({ BrowserWindow, screen, getPetWindow: () => petWindow,
    getObstacle: quotaObstacleBounds,
    alwaysOnTop: settings.alwaysOnTop, onError: error => writeError('思考光迹窗口', error) });
  dogDream = createThoughtWindow({BrowserWindow,screen,getPetWindow:()=>petWindow,
    alwaysOnTop:settings.alwaysOnTop,reuseVisible:true,pageFile:'chunye-dream.html',durationMs:null,hideDelayMs:200,onHide:win=>{void win.webContents.executeJavaScript('window.setDreamState?.({visible:false})').catch(()=>{});},getObstacle:quotaObstacleBounds,getPlacement:dogDreamPlacement,
    onPresent:(win,place)=>{void win.webContents.executeJavaScript(`window.setDreamState?.(${JSON.stringify({visible:true,pose:dogSleepPose,side:place.side||'center',avatarId:dogDreamAvatar})})`).catch(error=>writeError('小狗梦境',error));},
    onError:error=>writeError('小狗梦境',error)});
  bubble = createBubbleWindow({
    BrowserWindow, screen, getPetWindow: () => petWindow,
    getShape: () => settings?.customization?.appearance?.shape,
    getObstacles: () => {
      const state = shortcutWindow?.getState();
      if (!shortcutWindow?.isPresenting() || !state?.layout) return [];
      const { bounds, items } = state.layout;
      return state.view === 'floating' ? items.map(item => ({ ...item, x: bounds.x + item.x, y: bounds.y + item.y })) : [bounds];
    },
    alwaysOnTop: settings.alwaysOnTop,
    onError: error => writeError('气泡窗口', error)
  });
  if (FIRST_RELEASE) quotaFunEntry = require('./lib/workbuddy-guard-entry-window').createWorkBuddyGuardEntryWindow({ BrowserWindow,
    onGuard: () => { if (quotaFunCarrier) openQuotaGuard(quotaFunCarrier); },
    alwaysOnTop: settings.alwaysOnTop, onError: error => writeError('额度互动入口', error) });
  quotaLabel = createQuotaLabelWindow({
    BrowserWindow, screen, getPetWindow: () => petWindow,
    getObstacle: quotaObstacleBounds,
    getSize: () => quotaDisplayConfig().style === 'card' ? settings?.codexQuotaLabelSize : 'compact',
    getAppearance: () => settings?.codexQuotaAppearance,
    getGuardEntry: () => !FIRST_RELEASE && settings?.codexQuotaFunEnabled !== false,
    getSuppressed: () => quotaPopups.isBlocked() || shortcutWindow?.isPresenting() === true || codexDetails?.isVisible() === true || workbuddyDetails?.isVisible() === true || apiBalanceDetails?.isVisible() === true || zcodeLink?.isDetailsVisible() === true || quotaGuard?.isVisible() === true,
    getPresentation: () => ({
      ...edgeTuck?.getPresentation(), quotaAnimateHide: quotaEdgeFadeOut || quotaCardGroupAnimate('codex'), quotaGroupAnimate: quotaCardGroupAnimate('codex'), quotaGroupIndex: quotaCardConfig().order.indexOf('codex'), quotaReducedMotion: quotaReducedMotion(),
      shape: settings?.customization?.appearance?.shape,
      quotaStyle: quotaDisplayConfig().style,
      quotaGroupHidden: quotaCardCollected('codex') || quotaFreeStackPlan()?.hidden?.includes('codex'), quotaGroupLayout: quotaFreeStackPlan()?.cards.codex,
      quotaGroupNeighbors: [apiUsageLabel?.getVisibleBounds?.(),zcodeLink?.getVisibleBounds(),workbuddyLabel?.getVisibleBounds?.()].filter(Boolean),
      sheepTheme: settings?.customization?.appearance?.sheepTheme,
      sheepInk: sheepQuotaInk?.quotaStyle === quotaDisplayConfig().style ? sheepQuotaInk : null
    }),
    alwaysOnTop: settings.alwaysOnTop,
    onLayout: () => { syncQuotaFreeStack(); pomodoroWindows?.sync(); zcodeLink?.reposition(); workbuddyLabel?.reposition(); },
    onError: error => writeError('额度标签窗口', error)
  });
  quotaGuard = createQuotaGuardWindow({ BrowserWindow, screen,
    prepareWindow: win => quotaPopups.preparePopup(win),
    onPresentation: state => {
      if (process.qiuqiuMasDevelopmentCandidate === true) process.stderr.write('QUOTA_GUARD_PRESENT ' + JSON.stringify({
        elapsedMs: Date.now() - quotaGuardOpenAt, source: quotaGuardSource,
        practice: state.practice === true, ready: state.ready === true }) + '\n');
    },
    getAnchor: () => petWindow && !petWindow.isDestroyed() ? petWindow.getBounds() : null,
    getObstacles: () => { const panel = pomodoroWindows?.getPanelBounds(); return panel ? [panel] : []; },
    getSize: () => quotaGuardSource === 'zcode' ? settings?.zcodeQuotaLabelSize : settings?.codexQuotaLabelSize,
    getAppearance: () => settings?.codexQuotaAppearance,
    canShow: canShowQuotaGuard,
    onLayout: () => pomodoroWindows?.sync(),
    onVisibilityChange: visible => {
      if (!visible) quotaGuardSource = 'codex';
      syncWorkBuddyLabel();
      syncApiUsageLabel();
      if (visible) shortcutWindow?.interrupt();
      safelyInvokeWindow('守护战显隐时额度卡重排', () => { quotaLabel?.reposition(); zcodeLink?.reposition(); weatherWindow?.reposition(); });
      pomodoroWindows?.sync();
    },
    alwaysOnTop: settings.alwaysOnTop, onError: error => writeError('守护战窗口', error) });
  if (FIRST_RELEASE && settings.quotaFunEnabled !== false) void quotaGuard.prewarm().catch(error => writeError('守护战准备', error));
  if(!FIRST_RELEASE) apiUsageLabel = createApiUsageLabelWindow({ BrowserWindow, screen, getPetWindow: () => petWindow,
    getSuppressed: () => quotaPopups.isBlocked(),
    getQuotaWindow: () => quotaLabel?.getWindow(), getObstacleBounds: quotaObstacleBounds,
    getQuotaBounds: () => quotaLabel?.getVisibleBounds(),
    getAppearance: () => settings?.codexQuotaAppearance,
    getPresentation: () => ({ ...edgeTuck?.getPresentation(), quotaAnimateHide: quotaEdgeFadeOut || quotaCardGroupAnimate('api'), quotaGroupAnimate: quotaCardGroupAnimate('api'), quotaGroupIndex: quotaCardConfig().order.indexOf('api'), quotaReducedMotion: quotaReducedMotion(), shape: settings?.customization?.appearance?.shape,
      quotaStyle: quotaDisplayConfig().style, quotaGroupHidden: quotaCardCollected('api') || quotaFreeStackPlan()?.hidden?.includes('api'), quotaGroupLayout: quotaFreeStackPlan()?.cards.api }),
    onOpenDetails: openApiUsage, onLayout: () => { syncQuotaFreeStack(); zcodeLink?.reposition(); workbuddyLabel?.reposition(); }, alwaysOnTop: settings.alwaysOnTop,
    onError: error => writeError('API 常驻卡片', error) });
  codexDetails = createCodexDetailsWindow({ BrowserWindow, screen,
    getAnchor: () => petWindow && !petWindow.isDestroyed() ? petWindow.getBounds() : null,
    onVisibilityChange: () => { safelyInvokeWindow('Codex 详情显隐时额度卡重排', () => quotaLabel?.reposition()); syncApiUsageLabel(); syncWorkBuddyLabel(); zcodeLink?.sync(); },
    alwaysOnTop: settings.alwaysOnTop, onError: error => writeError('Codex 详情窗口', error) });
  if(!FIRST_RELEASE) {
  zcodeConsent = createZcodeConsentWindow({ BrowserWindow, ipcMain,
    getInfo: codexConsentInfo, position: positionFunctionWindow, getAppearance: getNotesAppearance,
    isBlocked: () => isQuitting || screenLocked, onError: error => writeError('ZCode 授权窗口', {code:error?.code || 'CONSENT_UNAVAILABLE'}) });
  }
  zcodeLink = createZcodeLink({ BrowserWindow, screen, ipcMain,
    ...(IS_STORE_BUILD ? { createCompanion: options => {
      const provider = FIRST_RELEASE ? masZcodeProvider : storeRuntime.zcode;
      const service = require('./lib/zcode-companion').createZcodeCompanion({ ...options, ...provider.companionOptions,
        ...(FIRST_RELEASE ? { readTasks: args => zcodeQuotaConnection?.isTasksAuthorized() ? provider.readTasks(args)
          : Promise.resolve({state:'unknown',items:[],results:[],activity:{runningCount:null,unreadCount:null}}) } : {}) });
      return FIRST_RELEASE ? { ...service, getSnapshot: options => require('./lib/mas-zcode-quota-connection').projectMasZcodeSnapshot(service.getSnapshot(options), zcodeQuotaConnection?.isTasksAuthorized(), zcodeQuotaConnection?.getAccountKey()) } : service;
    } } : {}),
    getSettings: () => settings,
    save: patch => { settings = saveSettings(settingsFile, { ...settings, ...patch }); },
    filePath: path.join(app.getPath('userData'), 'zcode-status-history.json'),
    getPetWindow: () => petWindow,
    getObstacles: () => [quotaLabel?.getVisibleBounds(), apiUsageLabel?.getWindow()?.isVisible()
      ? apiUsageLabel.getWindow().getBounds() : null, quotaObstacleBounds()].filter(Boolean),
    getPresentation: () => ({ ...edgeTuck?.getPresentation(), quotaAnimateHide: quotaEdgeFadeOut || quotaCardGroupAnimate('zcode'), quotaGroupAnimate: quotaCardGroupAnimate('zcode'), quotaGroupIndex: quotaCardConfig().order.indexOf('zcode'), quotaReducedMotion: quotaReducedMotion(), shape: settings?.customization?.appearance?.shape,
      quotaBottomAligned: true, quotaStackBelow: zcodeQuotaStackBounds(),
      quotaStyle: quotaDisplayConfig().style, sheepTheme: settings?.customization?.appearance?.sheepTheme,
      quotaGroupHidden: quotaCardCollected('zcode') || quotaFreeStackPlan()?.hidden?.includes('zcode'), quotaGroupLayout: quotaFreeStackPlan()?.cards.zcode }),
    getSuppressed: () => isQuitting || screenLocked || chatWindow?.isVisible() || shortcutWindow?.isPresenting() || workbuddyDetails?.isVisible() || apiBalanceDetails?.isVisible() || codexDetails?.isVisible() || presentationSuppressed(),
    onChange: () => { notifyStoreConnections(); refreshTrayMenu(); tickEdgeNotice(true); syncZcodeQuotaGuard(); syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); syncQuotaFunEntry(); },
    getGuardEntry: () => !FIRST_RELEASE && zcodeGuardEntryAvailable(),
    getCardSuppressed: () => quotaPopups.isBlocked() || quotaGuard?.isVisible() === true,
    onOpenGuard: () => openQuotaGuard('zcode'),
    onLayout: () => { syncQuotaFreeStack(); pomodoroWindows?.sync(); },
    onEnabledChanged: async enabled => {
      if (!enabled) await chat?.zcodeDisabled();
      else chat?.sourceChanged(settings.chatSource);
    },
    requestConsent: () => FIRST_RELEASE ? zcodeInstalledAccess.ensure({interactive:false}).then(value=>value.status==='stored') : IS_STORE_BUILD ? storeRuntime.ensureAuthorized('zcode') : IS_SMOKE_TEST && process.env.PET_SMOKE_ZCODE_LINK_ONLY === '1'
      ? Promise.resolve(true) : zcodeConsent.open(),
    cancelConsent: () => { if(FIRST_RELEASE)zcodeInstalledAccess.clearPendingApp();else zcodeConsent.cancel(); },
    openTask: async id => {
      if (IS_STORE_BUILD) { await shell.openExternal('zcode://'); return; }
      const result = await require('./lib/zcode-tasks').openZcodeTask(id);
      if (result?.opened || screenLocked || isQuitting) return;
      const choice = await showPetMessageBox({ type: 'info', title: 'ZCode 任务',
        message: '当前 ZCode 版本暂不支持直接定位单个任务。', detail: '可以在 ZCode 中按任务名称查看。',
        buttons: ['打开 ZCode', '关闭'], defaultId: 0, cancelId: 1, noLink: true });
      if (choice.response === 0 && !screenLocked && !isQuitting) await shell.openPath('/Applications/ZCode.app');
    },
    onError: error => writeError('ZCode 联动', {code:error?.code || 'ZCODE_UNAVAILABLE'}) });
  edgeNoticeWindow = createEdgeNoticeWindow({ BrowserWindow, screen, getPetWindow: () => petWindow,
    alwaysOnTop: settings.alwaysOnTop, onError: error => writeError('边缘提示窗口', error) });
  edgeNotice = createEdgeNotice({ now: () => edgeNoticeNow(), ...(IS_SMOKE_TEST && process.env.PET_SMOKE_WORKBUDDY_ONLY === '1' ? { random: () => 0 } : {}), onChange: payload => {
    if (payload?.kind === 'text') {
      const text = weatherDialogue('edge');
      if (text) { const current = currentWeatherState().current; payload.text = text; payload.weather = { code: current.weatherCode, isDay: current.isDay !== false && current.isDay !== 0, temperature: current.temperature }; }
    }
    safelyInvokeWindow('边缘提示', () => payload ? edgeNoticeWindow.show(payload) : edgeNoticeWindow.hide());
  } });
  if(!FIRST_RELEASE)initializeApiBalance();
  quotaCardGroupWindow = createQuotaCardGroupWindow({BrowserWindow,screen,ipcMain,onLayout:()=>syncQuotaFreeStack(),getAlwaysOnTop:()=>settings.alwaysOnTop,getPetWindow:()=>petWindow,getPresentation:()=>{
      const pet=petWindow?.getBounds(),area=pet&&screen.getDisplayMatching(pet).workArea;
      const controllers={codex:quotaLabel,api:apiUsageLabel,zcode:zcodeLink,workbuddy:workbuddyLabel,balance:apiBalanceLabel,weather:weatherWindow};
      return {...quotaLayoutPresentation(),shape:settings?.customization?.appearance?.shape,quotaPreferredPlacement:quotaExpandedStackPlan()?.placement,sheepInk:settings?.customization?.appearance?.shape==='new-year-sheep'?(currentSheepCapsuleInk()||currentSheepSettledInk()):null,
        sheepTheme:SheepTheme.resolveTheme(settings?.customization?.appearance?.sheepTheme,new Date()),facing:pet&&area?PetFacing.resolve(pet,area):'left',
        bubbleBounds:quotaObstacleBounds(),cardStackBounds:quotaCardConfig().pinned.map(id=>controllers[id]?.getVisibleBounds?.()).filter(Boolean)};
    },
    onActivate:keyboard=>quotaCardGroup?.activate({keyboard}),onDismiss:()=>quotaCardGroup?.dismiss()});
  quotaCardGroupTransition=createQuotaCardGroupTransition({BrowserWindow,screen,ipcMain,getAlwaysOnTop:()=>settings.alwaysOnTop,
    isContextCurrent:key=>quotaGroupTransitionContext()===key,
    onSettled:({expanded,canceled})=>{if(canceled){if(!expanded&&!quotaCardGroup?.getState().expanded)resetQuotaCardDetails();void Promise.resolve().then(()=>{if(!quotaCardGroupTransition?.isActive()){quotaCardBarTransitioning=false;edgeTuck?.pin(quotaCardGroup?.getState().expanded===true,'quota-card-group');syncQuotaCardGroup();}});return;}quotaCardBarTransitioning=false;if(!expanded)resetQuotaCardDetails();prepareQuotaCardGroup();},
    onError:error=>reportQuotaError('额度区整体过渡',error)});
  void quotaCardGroupTransition.warm?.();
  const readCursor = createCursorReader(screen, () => Date.now());
  quotaCardGroup = createQuotaCardGroup({schedule:setTimeout,cancel:clearTimeout,now:()=>Date.now(),getState:quotaCardGroupInput,getCursor:()=>{refreshSheepCapsuleInk();return readCursor(true);},
    getBounds:expanded=>[quotaCardGroupWindow?.getBounds(),...quotaCardGroupTransition.getRetentionBounds(),...(expanded?[quotaLabel?.getVisibleBounds(),apiUsageLabel?.getVisibleBounds(),zcodeLink?.getVisibleBounds(),workbuddyLabel?.getVisibleBounds(),apiBalanceLabel?.getVisibleBounds(),weatherWindow?.getVisibleBounds?.()]:[])].filter(Boolean),
    onChange:quotaCardGroupChanged});
  quotaCardGroup.start();
  initializeShortcuts();
  codexIconPreference = createCodexIconPreference({ onChange: refreshCodexIcon,
    ...(IS_STORE_BUILD ? { read: async () => 'codex-system', readDark: async () => nativeTheme.shouldUseDarkColors } : IS_SMOKE_TEST ? { read: async () => 'codex-system', readDark: async () => false } : {}) });
  void codexIconPreference.start();
  activityMonitor = createActivityMonitor({
    screen, readCursor, powerMonitor, getWindow: () => petWindow,
    onSample: packet => {
      if (!packet.locked) { edgeTuck?.sampleCursor(packet.cursor); shortcutWindow?.sampleCursor(packet.cursor); }
      if (petWindow && !petWindow.isDestroyed()) petWindow.webContents.send('pet:activity', {...packet,chatVisible:chatWindow?.isVisible()===true});

      tickEdgeNotice();
    },
    onError: error => writeError('活动状态检测', error)
  });
  const pause = () => { cancelCustomizationPromotion(); quotaPopups.cancelPending(); weatherWindow?.pause(); calendarWindow?.pause(); calendarHolidayReminders?.pause(); calendarTimeReminders?.pause();
    if(localPetImportSession)localPetImportSession.invalid=true;
    screenLocked = true;pauseDogDreamCycle();
    hydrationCard?.hide();
    quotaCardGroupTransition?.cancel();
    codexIconPreference?.pause();
    workbuddyEnableToken++; workbuddyConsent?.cancel();
    shortcutWindow?.interrupt();
    codexConsentToken++;
    finishCodexConsent(false);
    zcodeConsent?.cancel();
    notesCompanion?.pause();
    if (customizationWindow && !customizationWindow.isDestroyed()) {
      syncCustomizationVisibility();
      customizationWindow.hide();
    }
    if (apiUsageWindow && !apiUsageWindow.isDestroyed()) apiUsageWindow.hide();
    if (globalSettingsWindow && !globalSettingsWindow.isDestroyed()) globalSettingsWindow.hide();
    chatWindow?.hide();
    void chat?.stop();
    void workbuddyChat?.stop();
    workbuddyLabel?.hide();
    apiBalanceLabel?.hide();
    workbuddyDetails?.close();
    apiBalanceDetails?.close();
    dragState = null;
    safelyInvokeWindow('锁屏时停止动作', stopMotion);
    edgeTuck?.suspend();
    safelyInvokeWindow('锁屏时暂停活动监测', () => activityMonitor.pause());
    hideBubble();
    pomodoroWindows?.hide();
    safelyInvokeWindow('锁屏时额度标签隐藏', () => quotaLabel?.hide());
    sheepOfferingWindow?.hide();
    safelyInvokeWindow('锁屏时守护战隐藏', () => quotaGuard?.close());
    safelyInvokeWindow('锁屏时 Codex 详情隐藏', () => codexDetails?.close());
    safelyInvokeWindow('锁屏时 API 卡片隐藏', () => apiUsageLabel?.hide());
    safelyInvokeWindow('锁屏时 ZCode 窗口隐藏', () => zcodeLink?.hide());
    safelyInvokeWindow('锁屏时对白清理', () => dialogue.dismiss());
  };
  const resume = () => { screenLocked = false; hydration?.resetReminder(); syncHydrationState(); syncDogDream(); weatherWindow?.resume(); calendarWindow?.resume(); void codexIconPreference?.start(); notesCompanion?.resume(); edgeTuck?.resume(); activityMonitor.resume(); syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); syncPomodoro(); scheduleUpdateCheck(); void calendarHolidayReminders?.resume(); void calendarTimeReminders?.resume(); };
  const powerGuard = createPowerGuard({ pause, resume });
  powerMonitor.on('lock-screen', () => powerGuard.setLocked(true));
  powerMonitor.on('suspend', () => powerGuard.setSuspended(true));
  powerMonitor.on('unlock-screen', () => powerGuard.setLocked(false));
  powerMonitor.on('resume', () => { powerGuard.setSuspended(false); void codexCompanion?.recover?.('resume'); workbuddyQuota?.recover('resume'); apiBalance?.recover('resume'); });
  registerIpc();
  if (IS_STORE_BUILD && !FIRST_RELEASE) registerStoreConnections();
  apiBalance?.setEnabled(settings.apiBalanceEnabled);
  registerDisplayRecovery();
  initializeCodexCompanion();
  createPetWindow();
  weatherWindow = createWeatherWindow({ BrowserWindow, ipcMain, screen, getReducedMotion: quotaReducedMotion, fetch: (...args) => net.fetch(...args),
    locationBridge: createLocationBridge({ onDiagnostic: writeWeatherLocationDiagnostic }),
    requireLocationConsent: FIRST_RELEASE,
    getCollectionWindow: () => quotaCardGroupWindow?.getWindow?.(),
    alwaysOnTop: settings.alwaysOnTop, filePath: path.join(app.getPath('userData'), 'weather.json'), getPetWindow: () => petWindow,
    getStackAnchor: () => [quotaLabel?.getVisibleBounds?.(), apiUsageLabel?.getVisibleBounds?.(), zcodeLink?.getVisibleBounds?.(), workbuddyLabel?.getVisibleBounds?.(), apiBalanceLabel?.getVisibleBounds?.(), quotaCardGroupWindow?.getBounds?.()].filter(Boolean).sort((a,b) => b.y+b.height-a.y-a.height)[0] || null,
    getBubbleBounds: quotaObstacleBounds, getPresentation: () => ({ ...quotaLayoutPresentation(), quotaGroupHidden: Boolean(quotaCardCollected('weather') || quotaFreeStackPlan()?.hidden?.includes('weather')), quotaGroupLayout: quotaFreeStackPlan()?.cards.weather }),
    getObstacles: () => [quotaLabel?.getVisibleBounds?.(), apiUsageLabel?.getVisibleBounds?.(), zcodeLink?.getVisibleBounds?.(), workbuddyLabel?.getVisibleBounds?.(), apiBalanceLabel?.getVisibleBounds?.(), quotaCardGroupWindow?.getBounds?.()].filter(Boolean),
    getSuppressed: () => quotaCardGroupInput().suppressed,
    getCityPickerSuppressed: () => isQuitting || screenLocked,
    getAppearance: () => settings.codexQuotaAppearance,
    onLayout: () => { syncQuotaLabel(codexCompanion?.getSnapshot({ includeTrends: false })); syncApiBalanceLabel(); syncQuotaFreeStack(); },
    onChange: packet => { calendarWindow?.updateWeather(); syncQuotaCardGroup(); syncQuotaFreeStack(); if (petWindow && !petWindow.isDestroyed()) petWindow.webContents.send('pet:weather', packet); },
    onError: (error, context) => writeError('天气', error, context) });
  if (process.platform === 'darwin' && app.isPackaged && (process.mas === true || IS_HYDRATION_DEV ||
      IS_DIRECT_BUILD && require('../package.json').qiuqiuNativeWidgets === true)) {
    const nativeWidgetReloader = require('./lib/native-widget-reload').createNativeWidgetReloader();
    nativeWidgetSync = require('./lib/native-widget-sync').createNativeWidgetSync({
      userData: app.getPath('userData'), resourcesPath: process.resourcesPath,
      onPublished: report => nativeWidgetReloader.queue(report),
      onRefreshed: () => nativeWidgetReloader.flush(),
      onError: error => writeError('系统小组件同步', { code: error?.code || 'NATIVE_WIDGET_SYNC_FAILED' }) });
    // App updates may change the view without changing data. Merge this single
    // startup request into the first drain; later retries keep only failed kinds.
    if (IS_HYDRATION_DEV) nativeWidgetReloader.queue({ ok: true, hydration: { changed: true } });
    void Promise.resolve(nativeWidgetSync.start()).catch(() => writeError('系统小组件刷新', { code: 'NATIVE_WIDGET_STARTUP_REFRESH_FAILED' }));
    powerMonitor.on('resume', () => nativeWidgetSync?.refresh());
  }
  if (pendingNativeWidgetAction) {
    const action = pendingNativeWidgetAction; pendingNativeWidgetAction = null;
    handleNativeWidgetURL('qiuqiu-widget://' + action);
  }
  for (const value of process.argv) handleNativeWidgetURL(value);
  const pendingHydrationURLs = pendingHydrationWidgetURLs;
  pendingHydrationWidgetURLs = [];
  for (const pending of pendingHydrationURLs) handleNativeWidgetURL(pending.value, pending.source, pending.deliveryId);
  const weatherPetWindow = petWindow, initialWeatherWindow = weatherWindow;
  const isCurrentWeatherOwner = () => !isQuitting && petWindow === weatherPetWindow &&
    weatherWindow === initialWeatherWindow && !weatherPetWindow.isDestroyed() &&
    !weatherPetWindow.webContents.isDestroyed?.();
  for (const event of ['move', 'show', 'hide']) weatherPetWindow.on(event, () => {
    if (isCurrentWeatherOwner()) initialWeatherWindow.reposition();
  });
  weatherPetWindow.webContents.on('did-finish-load', () => {
    if (isCurrentWeatherOwner()) weatherPetWindow.webContents.send('pet:weather',
      { ...initialWeatherWindow.getState(), enabled: initialWeatherWindow.isEnabled() });
  });
  const weatherObstacleWatcher = require('./lib/weather-obstacle-events').createWeatherObstacleWatcher({
    isCurrent: isCurrentWeatherOwner,
    getRelevantWindows: () => [quotaLabel?.getWindow(), apiUsageLabel?.getWindow(), zcodeLink?.getWindow(),
      workbuddyLabel?.getWindow(), apiBalanceLabel?.getWindow(), quotaCardGroupWindow?.getWindow(), bubble?.getWindow()].filter(Boolean),
    reposition: () => safelyInvokeWindow('天气避让重排', () => weatherWindow?.reposition())
  });
  BrowserWindow.getAllWindows().forEach(win => weatherObstacleWatcher.track(win));
  app.on('browser-window-created', (_event, win) => weatherObstacleWatcher.track(win));
  app.once('before-quit', () => weatherObstacleWatcher.close());
  weatherWindow.start();
  calendarHolidayReminders = createCalendarHolidayReminders({ filePath: path.join(app.getPath('userData'), 'calendar-holiday-reminders.json'),
    isEnabled: () => calendarWindow.getPreferences().holidayReminders !== false, isSuppressed: calendarInteractionSuppressed,
    notify: notifyCalendarInteraction, onError: error => writeError('节假日互动', error) });
  calendarTimeReminders = createCalendarTimeReminders({ filePath: path.join(app.getPath('userData'), 'calendar-time-reminders.json'),
    getPreferences: () => calendarWindow.getPreferences(), isSuppressed: calendarInteractionSuppressed,
    notify: notifyCalendarInteraction, onError: error => writeError('早中晚互动', error) });
  void calendarHolidayReminders.start(); void calendarTimeReminders.start();
  if (ACCEPTANCE_KIND === 'weather' || process.argv.includes('--weather-preview')) weatherWindow.open();
  createTray();
  if (process.argv.includes('--shortcuts-preview')) openShortcuts();
  if (process.argv.includes('--shortcut-settings-preview')) openShortcuts(true);
  if (process.argv.includes('--pomodoro-preview')) openPomodoro();
  if (hydration.view().card) hydrationCard.show();
  hydrationTimer = setInterval(() => {
    if (screenLocked || isQuitting) return;
    const day = hydration.view().day;
    if (hydrationDay !== day) { hydrationDay = day; syncHydrationState(); refreshTrayMenu(); }
    if (hydration.due()) remindHydration();
  }, 1000);
  nativeTheme?.on?.('updated', syncHydrationState);
  if (process.argv.includes('--hydration-settings')) openGlobalSettings('/hydration');
  if (process.argv.includes('--settings-preview')) openGlobalSettings();
  if (IS_STORE_BUILD && process.argv.includes('--store-connections-preview')) openStoreConnections();
  if (process.argv.includes('--notes-preview')) notesCompanion.openPanel();
  if (process.argv.includes('--calendar-preview')) calendarWindow.open();
  if (process.argv.includes('--calendar-widgets-preview')) calendarWindow.open({ page: 'widgets' });
  scheduleUpdateCheck();
  if (settings.codexEnabled) void codexCompanion.setEnabled(true);
  if(FIRST_RELEASE) void (async()=>{
    await zcodeChatConnection.restore();
    await zcodeQuotaConnection.restore(settings.zcodeEnabled, { tasksEnabled: settings.zcodeTasksEnabled !== false });
    if(zcodeQuotaConnection.getState().connected) {
      await zcodeChatConnection.refreshAccount();
      if(settings.zcodeNotificationsEnabled!==false)await zcodeNotifications.restore();
    }
  })().catch(()=>writeError('ZCode 联动',{code:'ZCODE_RESTORE_FAILED'})).finally(()=>finishStoreChatRestore());
  else void zcodeLink?.start();
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('open-url', (event, value) => { if (handleNativeWidgetURL(value, 'open-url')) event.preventDefault(); });
  app.on('second-instance', (_event, argv) => {
    for (const value of argv) handleNativeWidgetURL(value, 'second-instance');
    if (settings) restorePet();
    if (argv.includes('--shortcuts-preview')) openShortcuts();
    if (argv.includes('--shortcut-settings-preview')) openShortcuts(true);
    if (argv.includes('--settings-preview')) openGlobalSettings();
    if (argv.includes('--hydration-settings')) openGlobalSettings('/hydration');
    if (argv.includes('--notes-preview')) notesCompanion?.openPanel();
    if (argv.includes('--calendar-preview')) calendarWindow?.open();
    if (argv.includes('--calendar-widgets-preview')) calendarWindow?.open({ page: 'widgets' });
    if (argv.includes('--pomodoro-preview')) openPomodoro();
  });

  app.on('before-quit', event => {

    codexConsentToken++;
    finishCodexConsent(false);
    zcodeConsent?.cancel();
    const noteWindows = notesCompanion?.getWindows();
    const pendingReminders = notesCompanion?.getStore().getState().todos.some(item =>
      !item.deletedAt && !item.completed && ['pending', 'presented'].includes(item.reminderState));
    if (!quitCleanupStarted && !notesQuitReady && event?.preventDefault &&
      (pendingReminders || noteWindows?.panel || noteWindows?.notes.length || noteWindows?.reminder)) {
      event.preventDefault();
      if (!notesQuitFlight) notesQuitFlight = Promise.resolve(notesCompanion.close({ beforeCommit: savePomodoroForQuit })).then(allowed => {
        notesQuitFlight = null;
        if (allowed) { notesQuitReady = true; setTimeout(() => app.quit(), 0); }
      }).catch(error => { notesQuitFlight = null; writeError('便签保存后退出', error); });
      return;
    }
    isQuitting = true;clearSpriteMotionTimer(); weatherWindow?.destroy();
    if (!quitCleanupStarted && !savePomodoroForQuit()) {
      isQuitting = false;
      event?.preventDefault?.();
      return;
    }
    if (quitCleanupStarted) {
      if (!quitReady) event?.preventDefault?.();
      return;
    }
    quitCleanupStarted = true;
    clearInterval(hydrationTimer);
    hydrationCard?.destroy();
    nativeTheme?.removeListener?.('updated', syncHydrationState);
    nativeWidgetSync?.dispose();
    calendarHolidayReminders?.dispose(); calendarTimeReminders?.dispose();
    calendarWindow?.destroy();
    quotaCardGroupTransition?.destroy();
    quotaCardGroup?.close(); quotaCardGroupWindow?.destroy();
    codexIconPreference?.close();
    storeEnableFlow?.close(); storeRuntime?.close(); storeConnectionsWindow?.destroy();
    if (!notesQuitReady) void notesCompanion?.close();
    clearTimeout(updateTimer);
    updateTimer = null;
    clearTimeout(apiRefreshTimer);
    apiRefreshTimer = null;
    apiUsage?.close();
    workbuddyEnableToken++; workbuddyConsent?.close();
    workbuddyTasks?.close();
    if (workbuddyNotificationTimer !== null) clearInterval(workbuddyNotificationTimer);
    workbuddyNotificationTimer = null;
    clearWorkBuddyPresentation();
    void workbuddyNotifications?.close();
    workbuddyChatConnection?.close();
    workbuddyQuotaConnection?.close();
    if(zcodeNotificationTimer!==null)clearInterval(zcodeNotificationTimer);
    zcodeNotificationTimer=null;void zcodeNotifications?.close();zcodeChatConnection?.close();zcodeQuotaConnection?.close();clearZcodePresentation();
    workbuddyUsage?.close();
    workbuddyQuota?.close();
    apiBalance?.close(); apiBalanceLabel?.destroy(); apiBalanceDetails?.destroy();
    quotaFunEntry?.destroy();
    workbuddyLabel?.destroy();
    workbuddyDetails?.destroy();
    safelyInvokeWindow('退出时快捷入口清理', () => { shortcutWindow?.dispose(); shortcutRegistrar?.dispose(); });
    safelyInvokeWindow('退出时番茄钟窗口销毁', () => pomodoroWindows?.close());
    feedbackReporting?.dispose();
    safelyInvokeWindow('退出时全局设置销毁', () => globalSettingsWindow?.destroy());
    safelyInvokeWindow('退出时关于窗口销毁', () => aboutWindow?.destroy());
    let chatClosing;
    safelyInvokeWindow('退出时聊天停止', () => { chatClosing = chat?.close(); });
    if (event?.preventDefault && chatClosing?.then) {
      event.preventDefault();
      // Leave the cancelled native quit event before starting the next one.
      Promise.resolve(chatClosing)
        .catch(error => reportQuotaError('退出时聊天停止', error))
        .finally(() => setTimeout(() => { quitReady = true; app.quit(); }, 0));
    } else quitReady = true;
    safelyInvokeWindow('退出时聊天面板销毁', () => chatWindow?.destroy());

    edgeTuck?.dispose();
    edgeNotice?.reset();
    safelyInvokeWindow('退出时边缘提示销毁', () => edgeNoticeWindow?.destroy());
    codexConsentToken++;
    safelyInvokeWindow('退出时 Codex 联动清理', () => codexCompanion?.close());
    safelyInvokeWindow('退出时 ZCode 联动清理', () => zcodeLink?.close());
    safelyInvokeWindow('退出时 ZCode 授权清理', () => zcodeConsent?.close());
    safelyInvokeWindow('退出时停止动作', stopMotion);
    safelyInvokeWindow('退出时活动监测清理', () => activityMonitor?.stop());
    destroyBubbleSafely();
    safelyInvokeWindow('退出时额度标签销毁', () => quotaLabel?.destroy());
    safelyInvokeWindow('退出时守护战销毁', () => quotaGuard?.destroy());
    safelyInvokeWindow('退出时 Codex 详情销毁', () => codexDetails?.destroy());
    safelyInvokeWindow('退出时 API 卡片销毁', () => apiUsageLabel?.destroy());
    thoughts?.destroy();stopDogDreamCycle();dogDream?.destroy();
    sheepOfferingWindow?.destroy();
    safelyInvokeWindow('退出时对白清理', () => dialogue?.dismiss());
  });

  app.on('window-all-closed', () => {
    if (isQuitting) app.quit();
  });

  app.on('activate', () => {
    if (isQuitting || screenLocked || !settings) return;
    if (!petWindow || petWindow.isDestroyed()) createPetWindow();
    else restorePet();
  });

  app.whenReady().then(bootstrap).catch(error => {
    writeError('应用启动失败', error);
    app.exit(1);
  });
}
