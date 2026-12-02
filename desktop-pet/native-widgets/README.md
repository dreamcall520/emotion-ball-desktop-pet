# Native widgets for the containing app

This directory retains the 16 accepted WidgetKit kinds copied from the independent build 15 experiment and adds a separate hydration water kind. Kind identifiers and layouts stay stable within this extension. The old experiment has a different containing bundle ID, so its installed desktop instances are not claimed to migrate automatically.

Build from the repository root (no signing, registration, installation, or upload):

```js
const { buildNativeWidgets } = require('./desktop-pet/scripts/build-native-widgets');
const artifacts = buildNativeWidgets(repoRoot, {
  bundleId, teamId, version, buildVersion, targetArch: 'arm64'
});
```

Artifacts are in `desktop-pet/build/native-widgets/`: `QiuqiuCalendarWidgets.appex`, `QiuqiuWidgetBridge`, `QiuqiuWidgetBridge.json`, and `widget-center.node`. The extension uses `<bundleId>.widgets`, macOS 14 minimum, and `_NSExtensionMain`. The containing-app packager must embed and sign the extension with its own sandbox/App Group rights, sign the ordinary helper to inherit its parent's sandbox, and include the native module in the containing Electron process. This build script does not create provisioning profiles or establish App Store/TestFlight eligibility.

The extension reads `QiuqiuWidgetAppGroup` and `QiuqiuWidgetURLScheme` from its Info.plist. An embedded helper reads `Contents/Resources/QiuqiuWidgetBridge.json`; a standalone CLI falls back to the adjacent `QiuqiuWidgetBridge.json` (`appGroup`, `urlScheme`, `containingBundleId`, `widgetBundleId`). The default group is `<teamId>.<bundleId>`. All views use `WidgetStore.link` for `qiuqiu-widget://calendar`, `qiuqiu-widget://todos`, or `qiuqiu-widget://connect-weather`; the containing app handles these routes.

The host launches the helper with `--sync`, passes JSON on stdin, and waits for exit. Input is capped at 16 MiB total and 4 MiB per `value`:

```json
{
  "schema": 1,
  "sourceID": "64 lowercase hexadecimal characters",
  "todo": {"state": "data", "value": {"schema": 2, "revision": 0, "todos": []}},
  "weatherConfig": {"state": "missing"},
  "weatherCache": {"state": "missing"}
}
```

Each source state is `data`, `missing`, or `error`; only `data` carries a root object in `value`. The host reads its own active profile; no profile paths, directory bookmarks, location lookup, network access, or raw file errors enter this helper. `sourceID` is a profile identity hash, not its path. Valid-envelope but invalid source content becomes that source's error state. Invalid envelopes exit 2 without modifying snapshots; unavailable shared storage exits 3. Successful synchronization exits 0, including explicit per-source errors.

Stdout contains only `{ok,state,todo:{state,count,revision,changed},weather:{state,count,changed},changed}`. A count is null until genuine source data exists. No title, coordinates, profile identity, or raw errors are printed. Snapshots contain validated minimal view fields; notes/body and coordinates are discarded. A source switch clears both old payloads before processing new data. Same-source errors retain last valid payload with an error marker; weather disable, revoked current-location consent, city changes and missing config/cache clear obsolete weather first. A group-local lock serializes read/modify/write; snapshot replacement is atomic and owner-only (0600) before and after writing. Repeated identical snapshots report `changed: false`. The short-lived helper does not call WidgetCenter; the containing Electron process uses those change flags to refresh affected kinds.

Dynamic clock and timeline behavior is inherited from the accepted native experiment: public macOS 15 clock text, macOS 14 snapshot fallback; minute analog hand entries, no fake second animation; the large overview retains its 25-entry archive limit.

Tests: `node --test desktop-pet/native-widgets/tests/build-options.test.js`. `tests/BridgeAcceptance.swift` exercises only synthetic data and must be compiled with Shared/TodoModel/WeatherModel/WidgetBridgeSync and signed for the dedicated acceptance group. Its standalone group test is separate from the real containing-app sandbox-inheritance acceptance.

## Parent-process refresh module

`buildNativeWidgets` also returns `widgetCenterPath`. `buildWidgetCenter(repoRoot, {targetArch: 'arm64'})` can rebuild this module independently. Node headers are located using `WIDGET_NODE_INCLUDE`, `CALENDAR_NODE_INCLUDE`, `WEATHER_NODE_INCLUDE`, then the same standard Node include candidates as the existing calendar bridge. The build uses N-API 8, Objective-C++ and a Swift public WidgetKit shim, macOS 14/arm64; all runtime dependencies are system frameworks/libraries.

```js
const center = require(widgetCenterPath);
center.bundleIdentifier(); // Current process's Bundle.main ID; null outside an app bundle.
center.reload(['QiuqiuNativeTodoListProbe']); // Number of distinct validated kinds requested.
```

`reload` accepts only an array of at most 17 known kind identifiers. It validates all elements before any requests, removes duplicates and returns the number requested. Unknown kinds, nonstrings, sparse arrays and extra arguments are rejected. The caller must use it in the containing Electron process and verify its bundle ID during real integration acceptance. The return value describes requests sent to the public API; it does not claim a system timeline was accepted or a desktop view refreshed.

Module-only checks: `node --test desktop-pet/native-widgets/tests/widget-center.test.js` after building. They load the real module, query current metadata, issue no system reloads (`reload([])` only), and reject malformed arguments. Real nonempty reload delivery is checked separately inside the containing app.

## App Store distribution and TestFlight provisioning

For `qiuqiuNativeWidgets: true`, the formal MAS pipeline now defaults to
`MAS_WIDGET_PROFILE_MODE=testflight`. Supply `MAS_WIDGET_PROFILE` as an absolute
path to the **extension's** App Store distribution profile. Its App ID must be
`<teamId>.<bundleId>.widgets`; it must authorize the chosen signing certificate
and the containing app's shared group `<teamId>.<bundleId>`. A parent-app profile
cannot authorize the extension. Development/device/expired profiles and missing
or conflicting groups are rejected before compilation.

```sh
MAS_WIDGET_PROFILE=/absolute/path/QiuqiuWidgets-AppStore.provisionprofile \
  node desktop-pet/scripts/package-mas-first-distribution.js --plan
```

The validated CMS bytes are decoded through the build command's stdin, embedded
at `Contents/PlugIns/QiuqiuCalendarWidgets.appex/Contents/embedded.provisionprofile`,
and checked again by digest after signing. The extension gets its own
`com.apple.application-identifier` and team entitlement, never `inherit`.
The plan reports configuration separately from profile validation. A signed
package still does not establish Apple processing, TestFlight, or review success.

An explicitly selected `MAS_WIDGET_PROFILE_MODE=app-store-unrestricted` omits
an extension profile and permits only the current sandbox and App Group rights.
This is the direct App Store-only macOS route described by
[Apple TN3125](https://developer.apple.com/documentation/technotes/tn3125-inside-code-signing-provisioning-profiles#Entitlements-on-macOS).
It is **not** a TestFlight route; its result always reports
`testFlightProvisioningValidated: false`. Do not supply `MAS_WIDGET_PROFILE`
with that opt-out. If restricted entitlements are ever introduced, this route
must be removed or extended with proper provisioning. macOS supports the
team-prefixed App Group format without registration, as documented in
[App Groups Entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.security.application-groups).

Native widgets remain arm64/macOS 14 only. The formal plan rejects x64 when
native widgets are enabled. Main-app compatibility below macOS 14 is separate
from system-widget availability and needs its own runtime acceptance.

## Hydration system widget

`QiuqiuNativeHydrationWater` is a separate small/medium WidgetKit kind. Existing 16 identifiers and their 26 supported sizes stay intact in the default build; the containing App's six floating desktop cards are a separate feature. `buildNativeWidgets(..., {hydrationOnly: true})` compiles only this hydration kind into the WidgetBundle, uses the gallery name **球球喝水开发版**, and writes artifacts under `build/native-widgets-hydration/`. This prevents a parallel developer App from duplicating all calendar/todo/weather entries in the user's gallery.

Hydration development builds use only the dedicated `qiuqiu-hydration-development-widget` scheme, with the same containing bundle ID and Team-prefixed App Group as their developer App. No live App Group or installed bundle is changed by compilation. The parent packager must sign the host, extension, helper and native module with the same Developer ID Team, give the extension sandbox + the dedicated group, and give an unsandboxed developer host/helper explicit access to that group. Do not reuse the MAS sandbox-inherit helper template for an unsandboxed parent or re-sign the final App ad-hoc with `--deep`.

The host now watches its own `hydration.json` as a fourth source. The stdin projection exports only `version`, `cup`, `goal`, the canonical selected `style`/`color`, and entry `{day,ml}` values. It excludes entry IDs/timestamps, reminder settings, other style preferences and operation IDs. The helper validates integers, appearance identifiers and local calendar dates, aggregates day totals, and writes owner-only `hydration-snapshot.json`; Swift never writes `hydration.json`. Same-local-day source errors retain prior valid values with an explicit error state. An error snapshot from a prior day shows unavailable/open instead of inventing today’s zero; ready snapshots genuinely reset to **0 mL** for a new empty day. No-data states show an open action. A profile switch clears the previous hydration payload first. Change reports include only `hydration:{state,changed}` and the containing process reloads just this kind.

The timeline includes the current entry plus seven calendar midnights. The view derives totals from each entry's **local day**, so tomorrow shows 0 even if the App is closed. Calendar arithmetic handles 23/25-hour DST days; no fixed 24-hour reset is used. Gallery sample water amounts are generated only by `getSnapshot` when `context.isPreview` is true; placeholder/timeline never use samples. A ready snapshot may supply the selected appearance to gallery samples, but never the user's water amount. All six shapes and five colors follow the containing App's selection. Water lives in the foreground so system-removed backgrounds do not remove it. The view uses numeric and water-level transitions on data updates, without the continuously animated waves from the Electron cards. Reduce Motion disables the transitions.

The whole widget opens `...://hydration`; its add control is a `Link` to `...://hydration-add?operation=<UUIDv4>&cup=<shown-integer>`. `hydrationWidgetAction` accepts only the current containing App’s scheme and those exact routes/parameters: `qiuqiu-widget` for the normal containing App, and the isolated `qiuqiu-hydration-development-widget` for hydration-only development. Each build rejects the other hydration scheme while preserving ordinary calendar/todo/weather routes. The host compares the shown cup to its current cup, routes writes through the real hydration service, and coalesces duplicate **cold-start delivery channels**. The entry token identifies a rendered link and must **not** permanently limit it to one cup: subsequent intentional clicks before WidgetKit refreshes are separate actions. No AppIntent is claimed: this machine lacks the metadata processor, and `OpenURLIntent`'s official contract requires universal links. Each accepted invocation receives its own host-generated ledger operation.

Apple's current [deep-linking documentation](https://developer.apple.com/documentation/widgetkit/linking-to-specific-app-scenes-from-your-widget-or-live-activity) describes an add `Link` alongside a background `widgetURL`, including small widgets. The older [extension guide](https://developer.apple.com/documentation/widgetkit/creating-a-widget-extension) only lists additional Links for medium/large sizes. The code compiles for macOS 14, but that is not proof that small-widget hit targets work separately on every supported macOS release. This developer candidate has been added in the actual system gallery and its small/medium desktop views now display the current whale selection and total. Final evidence and the distinction between earlier interaction checks, current desktop verification and model-only midnight tests are recorded in `docs/hydration-v2/20261129-native/`. Startup explicitly requests this development kind's refresh so an updated view is not held indefinitely by an unchanged ledger snapshot.

Checks without registration or live group access:

```sh
node --test desktop-pet/tests/native-widget-links.test.js desktop-pet/tests/native-widget-reload.test.js desktop-pet/tests/native-widget-sync.test.js desktop-pet/native-widgets/tests/build-options.test.js
python3 desktop-pet/native-widgets/tests/run-hydration-model-acceptance.py docs/hydration-v2/native-widget-verification/model-results.json
```

The pure Swift checks cover empty/today/legacy data, malformed inputs, exact daily sums, midnight/DST, error retention, older bridge envelopes and parameter construction. These checks do not claim actual App Group sandbox access or system UI acceptance.
