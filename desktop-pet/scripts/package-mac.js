const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
process.env.ELECTRON_GET_USE_PROXY ||= '1';
const { packager } = require('@electron/packager');
const { makeIcon } = require('./make-icon');
const { buildWeatherLocation } = require('./build-weather-location');
const { buildCalendarEvents } = require('./build-calendar-events');
const nativeWidgets = require('./package-native-widgets');

function electronZipName(targetArch = 'arm64') {
  if (!['arm64', 'x64'].includes(targetArch)) throw new TypeError('Unsupported macOS target architecture');
  return `electron-v43.4.1-darwin-${targetArch}.zip`;
}

function copyFile(root, staging, relativePath) {
  const source = path.join(root, relativePath);
  const destination = path.join(staging, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

function prepareStaging(root, staging = path.join(root, 'desktop-pet/build/staging'), { weatherNative = true, calendarNative = weatherNative, pluginNative = false, websiteVersion = null } = {}) {
  if (websiteVersion !== null && !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(websiteVersion)) throw new TypeError('A stable website version is required');
  const rootPackage = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8')
  );
  fs.rmSync(staging, { recursive: true, force: true });
  fs.mkdirSync(staging, { recursive: true });

  const sheepManifest = require('../lib/sheep-skin').validateManifest(JSON.parse(
    fs.readFileSync(path.join(root, 'desktop-pet/assets/sheep/manifest.json'), 'utf8')));
  const weatherIconRoot = 'desktop-pet/assets/weather/meteocons';
  const weatherManifest = JSON.parse(fs.readFileSync(path.join(root, weatherIconRoot, 'SOURCE.json'), 'utf8'));
  const weatherIconFiles = weatherManifest.files.map(entry => {
    if (!/^(animated|static)\/[a-z-]+\.svg$/.test(entry.path)) throw new Error('Invalid weather icon manifest path');
    return `${weatherIconRoot}/${entry.path}`;
  });
  const files = [
    ...weatherIconFiles,
    ...['LICENSE', 'SOURCE.json', 'README.md'].map(file => `${weatherIconRoot}/${file}`),
    ...(weatherNative ? ['desktop-pet/native/weather-location.node'] : []),
    ...(calendarNative ? ['desktop-pet/native/calendar-events.node'] : []),
    ...(pluginNative ? ['desktop-pet/native/plugin-host.node'] : []),
    'desktop-pet/lib/selected-directory-access.js',
    'desktop-pet/main.js',
    'desktop-pet/lib/native-widget-sync.js',
    'desktop-pet/lib/native-widget-links.js',
    'desktop-pet/lib/native-widget-reload.js',
    ...['calendar.html','calendar.css','calendar-renderer.js','calendar-views.js','calendar-preload.js','lib/calendar-window.js','lib/calendar-model.js','lib/system-calendar.js','lib/calendar-holiday-reminders.js','lib/calendar-time-reminders.js','assets/calendar-iconTemplate.png','assets/calendar-iconTemplate@2x.png'].map(file => `desktop-pet/${file}`),
    'desktop-pet/lib/builtin-pets.js',
    'desktop-pet/chunye-dream.html',
    'desktop-pet/chunye-dream.js',
    'desktop-pet/chunye-dream.css',
    'desktop-pet/chunye-avatar.png',
    'desktop-pet/assets/partner-confirmed-reference.png',
    'desktop-pet/assets/pets/xiaobai/pet.json',
    ...Object.values(JSON.parse(fs.readFileSync(path.join(root, 'desktop-pet/assets/pets/xiaobai/pet.json'), 'utf8')).sheets).map(sheet => 'desktop-pet/assets/pets/xiaobai/' + sheet.path),
    ...['weather.html','weather.css','weather-preload.js','weather-renderer.js','lib/weather-service.js','lib/weather-window.js','lib/weather-obstacle-events.js','lib/weather-pet-effects.js','lib/weather-context.js','lib/weather-location.js'].map(file => `desktop-pet/${file}`),
    'desktop-pet/scripts/verify-workbuddy-integration.js',
    'desktop-pet/lib/workbuddy-helper.cjs',
    'desktop-pet/lib/workbuddy-consent-window.js',
    'desktop-pet/workbuddy-consent.html',
    'desktop-pet/workbuddy-consent-preload.js',
    'desktop-pet/workbuddy-consent-renderer.js',
    'desktop-pet/lib/WORKBUDDY-REFERENCE-LICENSE.txt',
    'desktop-pet/lib/workbuddy-client.js',
    'desktop-pet/lib/workbuddy-tasks-reader.js',
    'desktop-pet/lib/workbuddy-tasks.js',
    'desktop-pet/lib/workbuddy-usage.js',
    'desktop-pet/lib/workbuddy-usage-reader.js',
    'desktop-pet/workbuddy-tasks-renderer.js',
    'desktop-pet/lib/workbuddy-quota.js',
    'desktop-pet/lib/workbuddy-quota-status.js',
    'desktop-pet/lib/workbuddy-auth-watch.js',
    'desktop-pet/lib/workbuddy-chat.js',
    'desktop-pet/lib/workbuddy-label-window.js',
    'desktop-pet/lib/workbuddy-guard-entry-window.js',
    'desktop-pet/workbuddy-guard-entry.html',
    'desktop-pet/workbuddy-guard-entry.css',
    'desktop-pet/workbuddy-guard-entry-preload.js',
    'desktop-pet/lib/workbuddy-details-window.js',
    'desktop-pet/workbuddy-details.html',
    'desktop-pet/workbuddy-details.css',
    'desktop-pet/workbuddy-details-preload.js',
    'desktop-pet/workbuddy-details-renderer.js',
    'desktop-pet/details-popovers.js',
    'desktop-pet/workbuddy-label.html',
    'desktop-pet/workbuddy-label.css',
    'desktop-pet/workbuddy-label-preload.js',
    'desktop-pet/workbuddy-label-renderer.js',
    'desktop-pet/lib/hydration.js',
    'desktop-pet/lib/hydration-window.js',
    'desktop-pet/hydration-card-preload.js',
    'desktop-pet/global-hydration.js',
    'desktop-pet/global-hydration.css',
    'desktop-pet/hydration-ui/ball.js',
    'desktop-pet/hydration-ui/bridge.js',
    'desktop-pet/hydration-ui/character.css',
    'desktop-pet/hydration-ui/common.css',
    'desktop-pet/hydration-ui/controls.css',
    'desktop-pet/hydration-ui/controls.js',
    'desktop-pet/hydration-ui/embed.css',
    'desktop-pet/hydration-ui/embed.js',
    'desktop-pet/hydration-ui/emotions.js',
    'desktop-pet/hydration-ui/engine.js',
    'desktop-pet/hydration-ui/gallery.css',
    'desktop-pet/hydration-ui/gallery.js',
    'desktop-pet/hydration-ui/glass.css',
    'desktop-pet/hydration-ui/menu.css',
    'desktop-pet/hydration-ui/menu.js',
    'desktop-pet/hydration-ui/panel.html',
    'desktop-pet/hydration-ui/production.css',
    'desktop-pet/hydration-ui/records.css',
    'desktop-pet/hydration-ui/records.js',
    'desktop-pet/hydration-ui/rings.js',
    'desktop-pet/hydration-ui/segmented.css',
    'desktop-pet/hydration-ui/segmented.js',
    'desktop-pet/hydration-ui/widget.html',
    'desktop-pet/scripts/verify-hydration-v2.js',
    'desktop-pet/global-settings.html',
    'desktop-pet/global-settings.css',
    'desktop-pet/global-settings-preload.js',
    'desktop-pet/global-settings-renderer.js',
    'desktop-pet/global-settings-feedback.js',
    'desktop-pet/lib/feedback-reporting.js',
    'desktop-pet/lib/error-diagnostics.js',
    'desktop-pet/lib/window-error-reporting.js',
    'desktop-pet/scripts/verify-weather-integration.js',
    'desktop-pet/global-settings-shortcuts.js',
    'desktop-pet/lib/global-settings.js',
    'desktop-pet/color-mode.css',
    'desktop-pet/ui-theme-blue.css',
    'desktop-pet/ui-theme-purple.css',
    'desktop-pet/color-mode.js',
    'desktop-pet/theme-preload.js',
    'desktop-pet/lib/color-mode.js',
    'desktop-pet/lib/popup-quota-visibility.js',
    'desktop-pet/preload.js',
    'desktop-pet/index.html',
    'desktop-pet/pet.css',
    'desktop-pet/aurora-click-visual.css',
    'desktop-pet/aurora-rive.css',
    'desktop-pet/renderer.js',
    ...['model','motion','renderer'].map(name=>`desktop-pet/lib/soft-orb-${name}.js`),
    'desktop-pet/lib/soft-orb.js',
    'desktop-pet/scripts/verify-soft-orb-integration.js',
    ...fs.readdirSync(path.join(root,'desktop-pet/assets/soft-orb')).filter(file=>/^[a-zA-Z0-9.-]+\.(png|json)$/.test(file)).map(file=>`desktop-pet/assets/soft-orb/${file}`),
    ...fs.readdirSync(path.join(root,'desktop-pet/assets/soft-orb/swatches')).filter(file=>/^[a-z]+\.png$/.test(file)).map(file=>`desktop-pet/assets/soft-orb/swatches/${file}`),
    'desktop-pet/customize.html',
    'desktop-pet/customize.css',
    'desktop-pet/promotion.css',
    'desktop-pet/promotion-renderer.js',
    'desktop-pet/promotion-clips.js',
    'desktop-pet/lib/promotion-player.js',
    ...['SOURCE.json','chuge.png','spring-festival.png','xiaobai.png','chunye.png','wechat-contact-original.jpg','banner-sheep.png','banner-xiaoyu.png','chuge/base.webp','chuge/wave.webp','chuge/walk.webp','chuge/sleep.webp'].map(file=>'desktop-pet/assets/promotion/'+file),
    'desktop-pet/customize-blue.css',
    'desktop-pet/codex-pets.css',
    'desktop-pet/lib/codex-pets.js',
    'desktop-pet/lib/mas-codex-pet-library.js',
    'desktop-pet/lib/codex-pet-player.js',
  'desktop-pet/lib/sprite-edge-ink.js',
  'desktop-pet/lib/edge-peek.js',
    'desktop-pet/customize-preload.js',
    'desktop-pet/customize-renderer.js',
    'desktop-pet/quota-customizer.js',
    'desktop-pet/quota-customizer.css',
    'desktop-pet/quota-effects.js',
    'desktop-pet/lib/quota-display.js',
    'desktop-pet/scripts/verify-quota-display.js',
    'desktop-pet/lib/customization.js',
    'desktop-pet/lib/sheep-skin.js',
    'desktop-pet/lib/sheep-fireworks.js',
    'desktop-pet/lib/christmas-buddy-rotation.js',
    ...['reindeer', 'tree', 'santa', 'snowman', 'gift'].map(name => `desktop-pet/assets/sheep/buddies/${name}.png`),
    'desktop-pet/sheep-skin.css',
    'desktop-pet/lib/sheep-theme.js',
    'desktop-pet/lib/sheep-offering.js',
    'desktop-pet/lib/sheep-offering-window.js',
    'desktop-pet/sheep-offering.html',
    'desktop-pet/sheep-offering-renderer.js',
    'desktop-pet/sheep-offering-preload.js',
    'desktop-pet/assets/sheep/props/candy.png',
    'desktop-pet/assets/sheep/props/gift.png',
    'desktop-pet/assets/sheep/manifest.json',
    ...Object.values(sheepManifest.themes).flatMap(theme => [theme.idleAlternate, theme.idleTransition, theme.workingTransition, theme.sleepTransition]
      .filter(Boolean).map(clip => `desktop-pet/assets/sheep/${clip.file}`)),
    ...['none', 'halloween', 'christmas', 'spring-festival'].flatMap(theme =>
      [...(theme === 'none' ? [] : ['static']), 'idle', 'walk', 'greet', 'joy', 'sleep',
        'working', 'complete',
        ...({ none: ['ear', 'bell', 'stretch'], halloween: ['candy', 'magic', 'pumpkin'],
          christmas: ['gift', 'receive-gift', 'scarf', 'snow'], 'spring-festival': ['fortune', 'firecrackers', 'dumplings'] }[theme])].map(name => `desktop-pet/assets/sheep/${theme}/${name}.png`)),
    'desktop-pet/bubble.html',
    'desktop-pet/bubble.css',
    'desktop-pet/bubble-preload.js',
    'desktop-pet/bubble-renderer.js',
    'desktop-pet/chat.html',
    'desktop-pet/chat.css',
    'desktop-pet/chat-blue.css',
    'desktop-pet/chat-preload.js',
    'desktop-pet/chat-renderer.js',
    'desktop-pet/notes.html',
    'desktop-pet/notes.css',
    'desktop-pet/notes-blue.css',
    'desktop-pet/notes-preload.js',
    'desktop-pet/notes-renderer.js',
    'desktop-pet/lib/notes-model.js',
    'desktop-pet/lib/notes-store.js',
    'desktop-pet/lib/notes-companion.js',
    'desktop-pet/lib/notes-organizer.js',
    'desktop-pet/shortcuts.html',
    'desktop-pet/shortcuts.css',
    'desktop-pet/shortcuts-preload.js',
    'desktop-pet/shortcuts-renderer.js',
    'desktop-pet/lib/shortcuts.js',
    'desktop-pet/lib/shortcut-layout.js',
    'desktop-pet/lib/shortcut-window.js',
    'desktop-pet/scripts/verify-shortcuts-integration.js',
    'desktop-pet/pomodoro.html',
    'desktop-pet/pomodoro.css',
    'desktop-pet/pomodoro-preload.js',
    'desktop-pet/pomodoro-renderer.js',
    'desktop-pet/lib/pomodoro.js',
    'desktop-pet/lib/pomodoro-window.js',
    'desktop-pet/scripts/verify-pomodoro-integration.js',
    'desktop-pet/LICENSE-lucide',
    'desktop-pet/about.html',
    'desktop-pet/about.css',
    'desktop-pet/about-preload.js',
    'desktop-pet/about-renderer.js',
    'desktop-pet/codex-consent.html',
    'desktop-pet/codex-consent.css',
    'desktop-pet/codex-consent-preload.js',
    'desktop-pet/codex-consent-renderer.js',
    'desktop-pet/api-usage.html',
    'desktop-pet/api-usage.css',
    'desktop-pet/api-usage-blue.css',
    'desktop-pet/api-usage-preload.js',
    'desktop-pet/api-usage-renderer.js',
    'desktop-pet/lib/api-usage.js',
    'desktop-pet/lib/app-update.js',
    'desktop-pet/lib/codex-account-usage.js',
    'desktop-pet/lib/codex-ws-transport.js',
    'desktop-pet/lib/codex-chat-ws-connection.js',
    'desktop-pet/lib/zcode-chat-ws-rpc.js',
    'desktop-pet/lib/mas-directory-access.js',
    'desktop-pet/lib/mas-codex-connection.js',
    'desktop-pet/lib/mas-codex-tasks.js',
    'desktop-pet/lib/mas-provider-runtime.js',
    'desktop-pet/lib/mas-installed-codex.js',
    'desktop-pet/lib/mas-installed-codex-access.js',
    'desktop-pet/lib/mas-installed-workbuddy-access.js',
    'desktop-pet/lib/mas-installed-workbuddy.js',
    'desktop-pet/lib/mas-installed-zcode-access.js',
    'desktop-pet/lib/mas-installed-zcode.js',
    'desktop-pet/lib/zcode-helper.cjs',
    'desktop-pet/lib/mas-zcode-quota-connection.js',
    'desktop-pet/lib/mas-zcode-errors.js',
    'desktop-pet/lib/mas-zcode-chat-connection.js',
    'desktop-pet/lib/mas-zcode-official-chat.js',
    'desktop-pet/lib/zcode-official-chat-helper.cjs',
    'desktop-pet/lib/zcode-official-chat-wire.js',
    'desktop-pet/lib/mas-zcode-event-installation.js',
    'desktop-pet/lib/mas-zcode-task-notifications.js',
    'desktop-pet/lib/mas-zcode-turn-status.js',
    'desktop-pet/lib/zcode-desktop-task-state.js',
    'desktop-pet/lib/mas-workbuddy-quota-connection.js',
    'desktop-pet/lib/mas-workbuddy-task-access.js',
    'desktop-pet/lib/mas-bundled-event-script.js',
    'desktop-pet/lib/mas-workbuddy-event-installation.js',
    'desktop-pet/lib/mas-workbuddy-task-notifications.js',
    'desktop-pet/lib/mas-workbuddy-chat-connection.js',
    'desktop-pet/lib/workbuddy-desktop-task-state.js',
    'desktop-pet/lib/quota-fun-carrier.js',
    'desktop-pet/lib/mas-first-release.js',
    'desktop-pet/lib/mas-enable-flow.js',
    'desktop-pet/lib/mas-workbuddy-details.js',
    'desktop-pet/lib/managed-codex-quota-reader.js',
    'desktop-pet/lib/login-item-controller.js',
    'desktop-pet/lib/provider-connection-guide.js',
    'desktop-pet/lib/provider-authorization-flow.js',
    'desktop-pet/lib/mas-helper-probe.js',
    'desktop-pet/lib/mas-plugin-install-probe.js',
    'desktop-pet/lib/chat-data-consent.js',
    'desktop-pet/lib/managed-plugin-installer.js',
    'desktop-pet/lib/plugin-host.js',
    'desktop-pet/lib/zcode-desktop-integration.js',
    'desktop-pet/lib/zcode-desktop-event-bridge.js',
    'desktop-pet/lib/mas-bundled-codex.js',
    'desktop-pet/lib/mas-bundled-workbuddy.js',
    'desktop-pet/lib/zcode-direct-chat-rpc.js',
    'desktop-pet/lib/zcode-public-templates.js',
    'desktop-pet/lib/workbuddy-live-task.js',
    'desktop-pet/lib/workbuddy-desktop-event-bridge.js',
    'desktop-pet/lib/workbuddy-desktop-integration.js',
    'desktop-pet/lib/workbuddy-cli-chat-companion.js',
    'desktop-pet/lib/mas-zcode-provider.js',
    'desktop-pet/lib/mas-workbuddy-provider.js',
    'desktop-pet/lib/workbuddy-relay-client.js',
    'desktop-pet/lib/workbuddy-official-connection.js',
    'desktop-pet/lib/workbuddy-cli-connection.js',
    'desktop-pet/lib/mas-workbuddy-tasks.js',
    'desktop-pet/lib/workbuddy-local-cli-client.js',
    'desktop-pet/lib/workbuddy-web-quota.js',
    'desktop-pet/lib/workbuddy-web-usage.js',
    'desktop-pet/lib/workbuddy-website-summary.js',
    'desktop-pet/store-connections.html',
    'desktop-pet/store-connections.css',
    'desktop-pet/store-connections-preload.js',
    'desktop-pet/store-connections-renderer.js',

    'desktop-pet/lib/api-balance-account.js',
    'desktop-pet/lib/api-balance-client.js',
    'desktop-pet/lib/api-balance.js',
    'desktop-pet/lib/api-balance-label-window.js',
    'desktop-pet/api-balance-label.html',
    'desktop-pet/api-balance-label.css',
    'desktop-pet/api-balance-label-preload.js',
    'desktop-pet/api-balance-label-renderer.js',
    'desktop-pet/lib/api-balance-details-window.js',
    'desktop-pet/api-balance-details.html',
    'desktop-pet/api-balance-details.css',
    'desktop-pet/api-balance-details-preload.js',
    'desktop-pet/api-balance-details-renderer.js',
    'desktop-pet/api-balance-trend.js',
    'desktop-pet/lib/api-usage-label-window.js',
    'desktop-pet/api-usage-label.html',
    'desktop-pet/api-usage-label.css',
    'desktop-pet/api-usage-label-preload.js',
    'desktop-pet/api-usage-label-renderer.js',
    'desktop-pet/lib/codex-icon-preference.js',
    'desktop-pet/lib/chat-avatar.js',
    'desktop-pet/lib/chat-window.js',
    'desktop-pet/lib/chat-store.js',
    'desktop-pet/lib/chat-companion.js',
    'desktop-pet/lib/chat-models.js',
    'desktop-pet/lib/codex-chat-rpc.js',
    ...['codex.png', 'codex-dark.png', 'codex-default.png', 'codex-space.png', 'codex-space-dark.png', 'zcode.png', 'workbuddy.png', 'openai.png', 'kimi.png', 'SOURCES.md'].map(file => `desktop-pet/assets/integrations/${file}`),
    'desktop-pet/assets/tray-iconTemplate.png',
    'desktop-pet/assets/tray-iconTemplate@2x.png',
    'desktop-pet/assets/aurora-six-lobe-body.png',
    'desktop-pet/assets/aurora-six-lobe-icon.png',
    'desktop-pet/lib/settings.js',
    'desktop-pet/lib/native-window-fade.js',
    'desktop-pet/lib/quota-card-motion.js',
    'desktop-pet/lib/quota-card-resize.js',
    'desktop-pet/lib/quota-card-group-transition.js',
    'desktop-pet/lib/quota-group-capture.js',
    'desktop-pet/lib/quota-card-transition-window.js',
    'desktop-pet/quota-card-transition.html',
    'desktop-pet/quota-card-transition.css',
    'desktop-pet/quota-card-transition-preload.js',
    'desktop-pet/quota-card-transition-renderer.js',
    'desktop-pet/quota-card-motion.js',
    'desktop-pet/lib/window-bounce.js',
    'desktop-pet/lib/interaction-motion.js',
    'desktop-pet/lib/aurora-click-visual.js',
    'desktop-pet/lib/rive.js',
    'desktop-pet/lib/RIVE-LICENSE.txt',
    'desktop-pet/lib/boo-binary.js',
    'desktop-pet/lib/aurora-rive.js',
    'desktop-pet/lib/companion-motion.js',
    'desktop-pet/lib/pet-facing.js',
    'desktop-pet/lib/thought-window.js',
    'desktop-pet/lib/thought-flow.js',
    'desktop-pet/thought.html',
    'desktop-pet/thought.css',
    'desktop-pet/thought-preload.js',
    'desktop-pet/thought-renderer.js',
    'desktop-pet/lib/window-motion.js',
    'desktop-pet/lib/window-placement.js',
    'desktop-pet/lib/edge-tuck.js',
    'desktop-pet/lib/edge-notice.js',
    'desktop-pet/lib/edge-notice-window.js',
    'desktop-pet/edge-notice.html',
    'desktop-pet/edge-notice.css',
    'desktop-pet/edge-notice-preload.js',
    'desktop-pet/edge-notice-renderer.js',
    'desktop-pet/scripts/verify-edge-tuck.js',
    'desktop-pet/scripts/verify-edge-companion.js',
    'desktop-pet/lib/pet-behavior.js',
    'desktop-pet/lib/activity-monitor.js',
    'desktop-pet/lib/companion-behavior.js',
    'desktop-pet/lib/codex-state.js',
    'desktop-pet/lib/codex-rpc.js',
    'desktop-pet/lib/codex-usage-history.js',
    'desktop-pet/lib/codex-frame.js',
    'desktop-pet/lib/codex-stream.js',
    'desktop-pet/lib/codex-connection.js',
    'desktop-pet/lib/codex-companion.js',
    'desktop-pet/lib/chat-sources.js',
    'desktop-pet/lib/zcode-account.js',
    'desktop-pet/lib/zcode-personal-providers.js',
    'desktop-pet/lib/zcode-team-auth.js',
    'desktop-pet/lib/zcode-usage.js',
    'desktop-pet/lib/zcode-companion.js',
    'desktop-pet/lib/zcode-quota-history.js',
    'desktop-pet/lib/zcode-quota-view.js',
    'desktop-pet/lib/zcode-protocol.js',
    'desktop-pet/lib/zcode-chat-rpc.js',
    'desktop-pet/lib/zcode-tasks.js',
    'desktop-pet/lib/zcode-link.js',
    'desktop-pet/lib/zcode-consent-window.js',
    'desktop-pet/lib/codex-quota-view.js',
    'desktop-pet/lib/codex-quota-alerts.js',
    'desktop-pet/lib/codex-menu.js',
    'desktop-pet/lib/codex-text.js',
    'desktop-pet/lib/dialogue.js',
    'desktop-pet/lib/bubble-placement.js',
    'desktop-pet/lib/pet-visual-bounds.js',
    'desktop-pet/lib/bubble-window.js',
    'desktop-pet/lib/quota-label-placement.js',
    'desktop-pet/lib/quota-card-group.js',
    'desktop-pet/lib/quota-card-group-window.js',
    'desktop-pet/quota-card-group.html',
    'desktop-pet/quota-card-group.css',
    'desktop-pet/quota-card-group-preload.js',
    'desktop-pet/quota-card-group-renderer.js',
    'desktop-pet/lib/quota-label-window.js',
    'desktop-pet/quota-label.html',
    'desktop-pet/quota-label.css',
    'desktop-pet/quota-label-preload.js',
    'desktop-pet/quota-label-renderer.js',
    'desktop-pet/lib/quota-guard-window.js',
    'desktop-pet/quota-guard-preload.js',
    'desktop-pet/quota-guard.html',
    'desktop-pet/quota-guard.css',
    'desktop-pet/quota-guard-renderer.js',
    'desktop-pet/assets/quota-guard/zombie-data.js',
    'desktop-pet/assets/quota-guard/crown.svg',
    'desktop-pet/assets/quota-guard/tombstone.svg',
    'desktop-pet/scripts/verify-quota-guard-integration.js',
    'desktop-pet/credit-balance.js',
    'desktop-pet/quota-trend-curve.js',
    'desktop-pet/quota-daily-model.js',
    'desktop-pet/lib/codex-quota-history.js',
    'desktop-pet/lib/codex-details-window.js',
    'desktop-pet/codex-details.html',
    'desktop-pet/codex-details.css',
    'desktop-pet/codex-details-preload.js',
    'desktop-pet/codex-details-renderer.js',
    'desktop-pet/scripts/verify-codex-status-v20.js',
    'desktop-pet/scripts/verify-companion.js',
    'desktop-pet/scripts/verify-body-motion.js',
    'desktop-pet/scripts/verify-codex-companion.js',
    'desktop-pet/scripts/verify-chat-integration.js',
    'desktop-pet/scripts/verify-zcode-link.js',
    'desktop-pet/scripts/verify-zcode-style.js',
    'desktop-pet/scripts/verify-api-usage-integration.js',
    'desktop-pet/scripts/verify-aurora-six-lobe.js',
    'desktop-pet/scripts/verify-customize-unified.js',
    'desktop-pet/scripts/verify-ui-theme.js',
    'desktop-pet/scripts/verify-function-windows.js',
    'desktop-pet/scripts/verify-codex-pets.js',
    'desktop-pet/scripts/verify-local-pet-motion.js',
  'desktop-pet/scripts/verify-small-sprite-edge.js',
    'emotion-ball/js/rings.js',
    'emotion-ball/js/custom-shapes.js',
    'emotion-ball/js/emotions.js',
    'emotion-ball/js/ball.js',
    'emotion-ball/js/engine.js',
    'emotion-ball/assets/img/favicon.png',
    'LICENSE',
    'NOTICE.md'
  ];
  files.forEach(relativePath => copyFile(root, staging, relativePath));
  for(const rel of require('../lib/workbuddy-desktop-integration').FILES)copyFile(root,staging,'desktop-pet/assets/workbuddy-desktop-hook/'+rel);
  for(const rel of require('../lib/zcode-desktop-integration').FILES)copyFile(root,staging,'desktop-pet/assets/zcode-desktop-hook/'+rel);

  fs.cpSync(path.join(root, 'node_modules/ws'), path.join(staging, 'node_modules/ws'), { recursive: true });

  const packageJson = {
    name: 'emotion-ball-desktop-pet',
    productName: '球球桌宠',
    version: websiteVersion || rootPackage.version,
    private: true,
    main: 'desktop-pet/main.js',
    dependencies: { ws: rootPackage.dependencies.ws }
  };
  if (websiteVersion !== null) {
    packageJson.qiuqiuDistribution = 'website';
    packageJson.qiuqiuReleaseProfile = 'website-current';
    packageJson.qiuqiuNativeWidgets = rootPackage.qiuqiuNativeWidgets === true;
  }
  fs.writeFileSync(
    path.join(staging, 'package.json'),
    `${JSON.stringify(packageJson, null, 2)}\n`,
    'utf8'
  );
  return staging;
}

function findElectronZipDir(
  cacheRoot = path.join(os.homedir(), 'Library/Caches/electron'), targetArch = 'arm64'
) {
  const archive = electronZipName(targetArch);
  if (!fs.existsSync(cacheRoot)) return null;
  if (fs.existsSync(path.join(cacheRoot, archive))) return cacheRoot;

  for (const entry of fs.readdirSync(cacheRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(cacheRoot, entry.name);
    if (fs.existsSync(path.join(candidate, archive))) return candidate;
  }
  return null;
}

function buildPackagerOptions(root, icon, electronZipDir = null, { targetArch = 'arm64' } = {}) {
  electronZipName(targetArch);
  const options = {
    dir: path.join(root, 'desktop-pet/build/staging'),
    out: path.join(root, 'dist'),
    platform: 'darwin',
    arch: targetArch,
    electronVersion: '43.4.1',
    name: '球球桌宠',
    appBundleId: 'local.xiaokun.emotionball.pet',
    appCategoryType: 'public.app-category.entertainment',
    icon,
    asar: { unpack: '**/*.node' },
    extendInfo: { NSLocationWhenInUseUsageDescription: '用于查询当前位置的天气和空气质量。经纬度会发送给 Open-Meteo，也可改为手动选城。', NSLocationUsageDescription: '用于向 Open-Meteo 查询当前位置的天气和空气质量。',
      NSCalendarsFullAccessUsageDescription: '用于在球球日历和桌面小组件中显示你选择的日程。球球仅展示，不创建或修改系统日程。',
      NSCalendarsUsageDescription: '用于在球球日历和桌面小组件中显示你选择的日程。球球仅展示，不创建或修改系统日程。' },
    overwrite: true,
    prune: true,
    quiet: true
  };
  if (electronZipDir) options.electronZipDir = electronZipDir;
  return options;
}

function runTool(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(
      `${command} 执行失败\n${result.stdout || ''}${result.stderr || ''}`.trim()
    );
  }
}

function adhocSign(appPath) {
  runTool('codesign', [
    '--force',
    '--deep',
    '--sign',
    '-',
    '--timestamp=none',
    appPath
  ]);
  runTool('codesign', ['--verify', '--deep', '--strict', appPath]);
}

function signWeatherApp(appPath) {
  const nativePath = path.join(appPath, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/weather-location.node');
  if (!fs.existsSync(nativePath)) throw new Error('天气定位组件未解包');
  adhocSign(nativePath);
  const calendarPath = path.join(appPath, 'Contents/Resources/app.asar.unpacked/desktop-pet/native/calendar-events.node');
  if (!fs.existsSync(calendarPath)) throw new Error('日历读取组件未解包');
  adhocSign(calendarPath);
  adhocSign(appPath);
}

function websiteConfiguration(rootPackage, { version, teamId, buildVersion, targetArch = 'arm64' } = {}) {
  electronZipName(targetArch);
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version || '') || version !== rootPackage.version) throw new TypeError('Website version must match the frozen source version');
  if (!/^[A-Z0-9]{10}$/.test(teamId || '')) throw new TypeError('Website Developer ID team is required');
  const build = String(buildVersion || version);
  if (!/^\d+(?:\.\d+){0,2}$/.test(build)) throw new TypeError('Invalid website build version');
  return { bundleId: 'local.xiaokun.emotionball.pet', teamId, marketingVersion: version, buildVersion: build, arch: targetArch, nativeWidgetsEnabled: rootPackage.qiuqiuNativeWidgets === true };
}

async function packageMac(root = path.resolve(__dirname, '../..'), { website = false, websiteVersion = null, websiteTeamId = null, websiteBuild = null, targetArch = 'arm64', nativeIcon = false, softOrb = false, edgePeek = false, masCandidate = false, candidateBundleId = null } = {}) {
  electronZipName(targetArch);
  if (!website && targetArch !== 'arm64') throw new TypeError('Explicit Intel builds require the website distribution profile');
  if (website && (masCandidate || softOrb || edgePeek || candidateBundleId !== null)) throw new TypeError('Website distribution cannot use an acceptance profile');
  const rootPackage = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const websiteConfig = website ? websiteConfiguration(rootPackage, { version: websiteVersion, teamId: websiteTeamId, buildVersion: websiteBuild, targetArch }) : null;
  buildWeatherLocation(root, { targetArch });
  buildCalendarEvents(root, { targetArch });
  if(masCandidate || website)require('./build-plugin-host').buildPluginHost(root, { targetArch });
  const widgetArtifacts = website ? await nativeWidgets.prepareNativeWidgets(root, rootPackage, websiteConfig) : null;
  const icon = makeIcon(root);
  const staging = prepareStaging(root, website ? path.join(root, 'desktop-pet/build/website-staging') : undefined,{pluginNative:masCandidate || website, websiteVersion:website ? websiteVersion : null});
  nativeWidgets.stageWidgetModule(staging, widgetArtifacts);
  const electronZipDir = findElectronZipDir(undefined, targetArch);
  const options = buildPackagerOptions(root, icon, electronZipDir, { targetArch });
  if(candidateBundleId!==null){if(!/^local\.xiaokun\.emotionball\.pet\.chuge\.v[0-9]+$/.test(candidateBundleId))throw new TypeError('Invalid isolated candidate bundle identity');options.appBundleId=candidateBundleId;}
  options.dir = staging;
  if(softOrb){
    const packageFile=path.join(staging,'package.json');
    const pkg=JSON.parse(fs.readFileSync(packageFile,'utf8'));pkg.qiuqiuAcceptance='soft-orb';
    fs.writeFileSync(packageFile,JSON.stringify(pkg,null,2)+'\n');
    options.name='球球桌宠-柔光团候选';options.appBundleId='local.xiaokun.emotionball.pet.softorb';
    options.out=path.join(root,'dist/soft-orb');
  }
  if(edgePeek){
    const file=path.join(staging,'package.json'),pkg=JSON.parse(fs.readFileSync(file,'utf8'));pkg.qiuqiuAcceptance='edge-peek';fs.writeFileSync(file,JSON.stringify(pkg,null,2)+'\n');
    options.name='球球桌宠-贴边候选';options.appBundleId='local.xiaokun.emotionball.pet.edgepeek';options.out=path.join(root,'dist/edge-peek');
  }
  if (masCandidate) {
    const packageFile = path.join(staging, 'package.json');
    const candidate = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
    candidate.qiuqiuAcceptance = 'mas'; candidate.qiuqiuDistribution = 'mas-candidate';
    fs.writeFileSync(packageFile, JSON.stringify(candidate, null, 2) + '\n');
    options.name = '球球桌宠-商店联调候选'; options.appBundleId = 'local.xiaokun.emotionball.pet.mascandidate';
    options.out = path.join(root, 'dist/mas-candidate');
    const helper=path.join(root,'desktop-pet/build/qiuqiu-codex');
    if(!fs.existsSync(path.join(helper,'darwin-arm64/manifest.json')))throw new Error('请在构建阶段准备固定版本官方Codex组件；运行时不下载。');
    const workbuddy=path.join(root,'desktop-pet/build/qiuqiu-workbuddy');
    if(!fs.existsSync(path.join(workbuddy,'manifest.json')))throw new Error('构建阶段缺少官方WorkBuddy组件。');
    options.extraResource=[helper,workbuddy];
  }
  if (nativeIcon) {
    options.extraResource = [...(options.extraResource||[]),path.join(root, 'desktop-pet/assets/app-icon-native/Assets.car')];
    options.extendInfo = { ...options.extendInfo, CFBundleIconName: 'QiuqiuA1' };
  }
  if (website) {
    options.out = path.join(root, 'dist/website');
    options.appVersion = websiteVersion;
    options.buildVersion = websiteConfig.buildVersion;
    options.extendInfo = { ...options.extendInfo, ElectronTeamID: websiteConfig.teamId };
    options.asar = { unpack: '{**/*.node,**/desktop-pet/assets/workbuddy-desktop-hook/plugins/qiuqiu-task-events/scripts/emit-metadata.sh,**/desktop-pet/assets/zcode-desktop-hook/plugins/qiuqiu-zcode-task-events/scripts/emit-metadata.sh}' };
    options.osxSign = false;
  }
  const paths = await packager(options);
  if (!paths.length) throw new Error('未生成 macOS 应用');
  const appPath = path.join(paths[0], options.name+'.app');
  if (!fs.existsSync(appPath)) throw new Error(`找不到打包后的应用: ${appPath}`);
  if(masCandidate){
    const dir=path.join(appPath,'Contents/Resources/qiuqiu-codex/darwin-arm64');
    adhocSign(path.join(dir,'codex'));
    const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
    manifest.binarySha256=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(dir,'codex'))).digest('hex');
    fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  }
  if (website && widgetArtifacts) {
    const signingDirectory = path.join(root, 'dist/website/signing');
    fs.mkdirSync(signingDirectory, { recursive: true });
    nativeWidgets.embedNativeWidgets(appPath, widgetArtifacts, signingDirectory);
  }
  if (!website) signWeatherApp(appPath);
  if(masCandidate){
    const resources=path.join(appPath,'Contents/Resources'),hash=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const codexDir=path.join(resources,'qiuqiu-codex/darwin-arm64'),codexManifest=path.join(codexDir,'manifest.json'),cm=JSON.parse(fs.readFileSync(codexManifest,'utf8'));
    cm.binarySha256=hash(path.join(codexDir,'codex'));fs.writeFileSync(codexManifest,JSON.stringify(cm,null,2)+'\n');
    const wbDir=path.join(resources,'qiuqiu-workbuddy'),wbManifest=path.join(wbDir,'manifest.json'),wm=JSON.parse(fs.readFileSync(wbManifest,'utf8'));
    for(const rel of Object.keys(wm.files))wm.files[rel]=hash(path.join(wbDir,rel));
    fs.writeFileSync(wbManifest,JSON.stringify(wm,null,2)+'\n');
    runTool('codesign',['--force','--sign','-','--timestamp=none',appPath]);
    runTool('codesign',['--verify','--deep','--strict',appPath]);
  }
  process.stdout.write(`${appPath}\n`);
  return appPath;
}

if (require.main === module) {
  const value = flag => { const index = process.argv.indexOf(flag); return index < 0 ? null : process.argv[index + 1]; };
  packageMac(undefined, { website: process.argv.includes('--website'), websiteVersion: value('--website-version'), websiteTeamId: value('--website-team-id'), websiteBuild: value('--website-build'), targetArch: process.argv.includes('--arch') ? value('--arch') : 'arm64', nativeIcon: process.argv.includes('--local-native-icon'), softOrb:process.argv.includes('--soft-orb'), edgePeek:process.argv.includes('--edge-peek'), masCandidate:process.argv.includes('--mas-candidate') }).catch(error => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = {
  buildPackagerOptions,
  websiteConfiguration,
  signWeatherApp,
  adhocSign,
  findElectronZipDir,
  prepareStaging,
  packageMac
};
