/* Formal App 1.0.5 UI source; synthetic in-memory bridge. No account or API access. */
(()=>{
'use strict';
const configs={"quota": {"html": "\n    <div id=\"quota-beam\">\n      <section id=\"quota-label\" data-state=\"disconnected\" data-size=\"standard\" data-expanded=\"false\" data-severity=\"normal\" data-has-items=\"false\" data-item-count=\"0\" aria-label=\"Codex 剩余额度\">\n        <p id=\"status\" role=\"status\" aria-live=\"polite\">Codex 未连接</p>\n        <p id=\"summary\" aria-hidden=\"true\"></p>\n        <div id=\"compact-header\" aria-hidden=\"true\">\n          <div class=\"compact-product\">\n            <span id=\"compact-product\">CODEX</span>\n            <span id=\"compact-period\" class=\"period-pill\">周额度</span>\n          </div>\n          <span class=\"compact-collapse\">⌃</span>\n        </div>\n        <ul id=\"items\"></ul>\n        <div id=\"quota-details\" aria-label=\"额度重置详情\">\n          <p id=\"reset-time\"></p>\n          <p id=\"reset-credits\"></p>\n        </div>\n        <div id=\"secondary-quota\" aria-label=\"另一周期额度\">\n          <div class=\"secondary-heading\">\n            <span id=\"secondary-period\" class=\"period-pill\">周额度</span>\n            <span id=\"secondary-value\">--%</span>\n          </div>\n          <progress id=\"secondary-progress\" max=\"100\" value=\"0\"></progress>\n          <p id=\"secondary-reset\"></p>\n        </div>\n        <div id=\"extra-credits\" aria-label=\"Pro 额外点数余额\">\n          <span class=\"credits-label\">额外点数</span>\n          <span class=\"credits-value\"><span id=\"credits-balance\"></span><span id=\"credits-unit\">点</span></span>\n        </div>\n      <p id=\"overflow\"></p>\n      <div id=\"codex-expanded\" aria-label=\"Codex 额度与状态\"></div>\n      <div id=\"quota-numbers\" aria-label=\"剩余额度\"></div>\n      </section>\n    </div>\n    <button id=\"quota-guard-entry\" type=\"button\" aria-label=\"进入球球守护战\" title=\"球球守护战\" hidden>\n      <span id=\"guard-entry-pet\" class=\"guard-entry-pet\" aria-hidden=\"true\"></span>\n      <span id=\"guard-entry-zombie\" class=\"guard-entry-zombie\" aria-hidden=\"true\"><canvas width=\"87\" height=\"124\"></canvas><svg viewBox=\"0 0 87 94\"></svg></span>\n    </button>\n    \n    \n    \n    \n    \n    \n    \n    \n  ", "css": ":host {\n  color-scheme: light dark;\n  background: transparent;\n  --quota-line: rgba(46, 57, 72, .12);\n  --quota-surface: rgba(244, 249, 255, .86);\n  --quota-muted: #555e6a;\n  --quota-subtle: #505965;\n  --quota-value-normal: #252b34;\n  --quota-low-text: rgb(133, 87, 17);\n  --quota-urgent-text: rgb(157, 48, 39);\n  --quota-low-progress: rgb(181, 126, 35);\n  --quota-urgent-progress: rgb(194, 76, 65);\n  --pace-warning: #b84b0f;\n  --quota-action-blue: #356bbf;\n}\n\n:host([data-appearance=\"system\"]) { color-scheme: light dark; }\n:host([data-appearance=\"light\"]) { color-scheme: light; }\n:host([data-appearance=\"dark\"]) {\n  color-scheme: dark;\n  --quota-line: rgba(255, 255, 255, .14);\n  --quota-surface: rgba(26, 34, 45, .82);\n  --quota-muted: #f5f7fa;\n  --quota-subtle: #e2e9f2;\n  --quota-value-normal: #f5f7fa;\n  --quota-low-text: rgb(255, 225, 171);\n  --quota-urgent-text: rgb(255, 222, 216);\n  --quota-low-progress: rgb(235, 182, 80);\n  --quota-urgent-progress: rgb(245, 124, 111);\n}\n\n@property --quota-beam-angle {\n  syntax: \"<angle>\";\n  initial-value: 0deg;\n  inherits: false;\n}\n\n@keyframes quotaBeamOrbit {\n  to { --quota-beam-angle: 1turn; }\n}\n\n:host, .app-body {\n  margin: 0;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  background: transparent;\n  user-select: none;\n}\n\n/* Only deliberate keyboard navigation paints focus. Keep enough specificity\n   to suppress the accessible theme's later !important native focus outline. */\n:host(:not([data-keyboard=\"true\"])) #quota-beam #quota-label:focus,\n:host(:not([data-keyboard=\"true\"])) #quota-beam #quota-label :focus {\n  outline: none !important;\n}\n\n.app-body {\n  font-family: -apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"PingFang SC\", sans-serif;\n  -webkit-font-smoothing: antialiased;\n}\n\n#quota-beam {\n  position: absolute;\n  inset: 0;\n  isolation: isolate;\n  overflow: hidden;\n  border-radius: 12px;\n}\n\n#quota-beam:has(#quota-label[data-size=\"compact\"][data-expanded=\"false\"]) {\n  border-radius: 13px;\n}\n#quota-beam:has(#quota-label[data-size=\"compact\"][data-expanded=\"false\"])::before {\n  inset: 2px;\n  border-radius: 11px;\n}\n#quota-beam:has(#quota-label[data-size=\"compact\"][data-expanded=\"false\"])::after {\n  inset: 1px;\n  border-radius: 12px;\n}\n#quota-beam:has(#quota-label[data-expanded=\"true\"]) { border-radius: 17px; }\n\n/* The orbit follows the visible face; the transparent gutter preserves formal dimensions. */\n#quota-beam::before,\n#quota-beam::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  z-index: 3;\n  padding: 1px;\n  border-radius: inherit;\n  pointer-events: none;\n  background: conic-gradient(\n    from var(--quota-beam-angle),\n    transparent 0deg,\n    transparent 222deg,\n    rgba(51, 224, 226, .1) 238deg,\n    #3fdbec 251deg,\n    #8fa7ff 261deg,\n    #ef93de 272deg,\n    #ffd18b 281deg,\n    rgba(72, 220, 255, .45) 291deg,\n    transparent 308deg,\n    transparent 360deg\n  );\n  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\n  -webkit-mask-composite: xor;\n  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\n  mask-composite: exclude;\n  opacity: .84;\n  animation: quotaBeamOrbit 4.5s linear infinite;\n}\n\n#quota-beam::after {\n  inset: 0;\n  z-index: 0;\n  padding: 3px;\n  filter: blur(4px);\n  opacity: .38;\n}\n\n:host([data-appearance]) #quota-beam:hover::after {\n  opacity: .76;\n}\n\n#quota-label {\n  position: absolute;\n  inset: 0;\n  z-index: 1;\n  box-sizing: border-box;\n  padding: 5px 8px;\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  overflow: hidden;\n  border: 1px solid rgba(255, 255, 255, .32);\n  border-radius: inherit;\n  background:\n    linear-gradient(145deg, rgba(255, 255, 255, .52), rgba(243, 248, 255, .17)),\n    var(--quota-surface);\n  box-shadow:\n    inset 0 1px 0 rgba(255, 255, 255, .60),\n    inset 0 -1px 3px rgba(126, 160, 197, .18);\n  backdrop-filter: blur(24px) saturate(175%) contrast(1.02);\n  -webkit-backdrop-filter: blur(24px) saturate(175%) contrast(1.02);\n  color: #23252a;\n  font-size: 11px;\n  font-weight: 550;\n  line-height: 14px;\n}\n\n#quota-label::before,\n#quota-label::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  z-index: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  background:\n    radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .88), transparent 35%),\n    radial-gradient(circle at 104% 108%, rgba(116, 178, 241, .22), transparent 35%),\n    linear-gradient(110deg, rgba(255, 255, 255, .18), transparent 46%, rgba(255, 255, 255, .12));\n}\n\n#quota-label::after {\n  inset: 1px;\n  border: 1px solid rgba(255, 255, 255, .14);\n  background: none;\n}\n\n#quota-label > * { position: relative; z-index: 1; }\n#status, #summary, #overflow, #quota-details p {\n  margin: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n#status { text-align: center; }\n#summary {\n  display: none;\n  width: 100%;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n.summary-period {\n  min-width: 0;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: var(--quota-muted);\n  font-size: 10px;\n  font-weight: 620;\n}\n.summary-badge {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  min-width: 25px;\n  height: 16px;\n  padding: 0 4px;\n  box-sizing: border-box;\n  border: 1px solid rgba(255, 255, 255, .36);\n  border-radius: 999px;\n  background: linear-gradient(180deg, rgba(225, 241, 255, .78), rgba(202, 226, 255, .56));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .48);\n  color: #376bbf;\n  font-size: 9px;\n  font-weight: 750;\n}\n.summary-period-label { overflow: hidden; text-overflow: ellipsis; }\n.summary-value {\n  flex: none;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-size: 15px;\n  font-variant-numeric: tabular-nums;\n  font-weight: 730;\n  letter-spacing: -.035em;\n}\n\n#compact-header { display: none; }\n.compact-product {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n#compact-product {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: #505864;\n  font-size: 9px;\n  font-weight: 720;\n  letter-spacing: .08em;\n  white-space: nowrap;\n}\n.period-pill {\n  flex: none;\n  padding: 1px 5px;\n  border: 1px solid rgba(112, 171, 238, .24);\n  border-radius: 999px;\n  background: linear-gradient(180deg, rgba(229, 242, 255, .68), rgba(204, 227, 252, .38));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .24);\n  color: #3f6fbf;\n  font-size: 8px;\n  font-weight: 690;\n  line-height: 11px;\n}\n.compact-collapse {\n  color: var(--quota-subtle);\n  font-size: 12px;\n  line-height: 1;\n  transform: translateY(1px);\n}\n\n#items {\n  margin: 0;\n  padding: 0;\n  display: grid;\n  gap: 3px;\n  min-width: 0;\n  list-style: none;\n}\n#items li {\n  display: grid;\n  grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;\n  grid-template-rows: 14px 3px;\n  column-gap: 4px;\n  row-gap: 1px;\n  min-width: 0;\n  overflow: hidden;\n  white-space: nowrap;\n}\n.quota-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: 650; }\n.quota-period { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--quota-muted); }\n.quota-period.period-pill {\n  align-self: center;\n  justify-self: start;\n  width: fit-content;\n  max-width: 100%;\n  padding-block: 0;\n  color: #3f6fbf;\n}\n.quota-value {\n  display: inline-flex;\n  align-items: baseline;\n  justify-self: end;\n  gap: 3px;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-variant-numeric: tabular-nums;\n  font-weight: 700;\n  text-align: right;\n}\n.quota-state-label {\n  flex: none;\n  font-size: 8px;\n  font-weight: 650;\n  line-height: 11px;\n  letter-spacing: 0;\n  white-space: nowrap;\n}\n.quota-progress {\n  grid-column: 1 / -1;\n  width: 100%;\n  height: 3px;\n  overflow: hidden;\n  border: 0;\n  border-radius: 999px;\n  appearance: none;\n  -webkit-appearance: none;\n  background: transparent;\n}\n.quota-progress::-webkit-progress-bar { border-radius: 999px; background: rgba(55, 70, 90, .11); }\n.quota-progress::-webkit-progress-value {\n  border-radius: 999px;\n  background: var(--quota-progress-color, linear-gradient(90deg, #4a79cf, #86b2f2));\n}\n\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] {\n  inset: 2px;\n  border-radius: 11px;\n  padding: 0 4px;\n  font-size: 12px;\n  line-height: 16px;\n}\n#quota-label[data-expanded=\"false\"][data-has-items=\"true\"] {\n  cursor: pointer;\n}\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"][data-has-items=\"true\"] #summary { display: flex; }\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #compact-header,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #items,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #quota-details,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #secondary-quota,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"][data-has-items=\"true\"] #status { display: none; }\n\n#quota-details { display: none; }\n#secondary-quota { display: none; }\n#quota-label[data-expanded=\"true\"] {\n  padding: 8px 10px 7px;\n  justify-content: flex-start;\n  cursor: pointer;\n}\n#quota-label[data-expanded=\"true\"] #compact-header {\n  height: 12px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n#quota-label[data-expanded=\"true\"] #items {\n  gap: 2px;\n  margin-top: 3px;\n}\n#quota-label[data-expanded=\"true\"] #items li {\n  grid-template-rows: 11px 3px;\n  row-gap: 1px;\n  font-size: 9px;\n  line-height: 11px;\n}\n#quota-label[data-expanded=\"true\"] .quota-progress { height: 3px; }\n#quota-label[data-expanded=\"true\"] #quota-details {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 58px;\n  column-gap: 8px;\n  align-items: center;\n  min-height: 22px;\n  margin-top: 4px;\n  color: var(--quota-muted);\n}\n#quota-details p {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  min-width: 0;\n}\n#reset-credits {\n  padding-left: 8px;\n  border-left: 1px solid var(--quota-line);\n}\n.detail-primary {\n  overflow: hidden;\n  color: #4f5763;\n  font-size: 8px;\n  font-weight: 600;\n  line-height: 12px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n#reset-credits .detail-primary { color: #3d6dbb; }\n.detail-secondary {\n  overflow: hidden;\n  margin-top: 2px;\n  color: var(--quota-subtle);\n  font-size: 7px;\n  line-height: 9px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.detail-separator { display: none; }\n\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child {\n  position: relative;\n  grid-template-columns: minmax(0, 1fr) auto;\n  grid-template-rows: 25px 3px;\n  align-items: end;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-name,\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-period,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-name,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-period { display: none; }\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-value,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-value {\n  grid-column: 1;\n  grid-row: 1;\n  justify-self: start;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-size: 24px;\n  font-weight: 735;\n  line-height: 25px;\n  letter-spacing: -.055em;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li::after,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child::after {\n  content: \"剩余额度\";\n  grid-column: 2;\n  grid-row: 1;\n  align-self: end;\n  padding-bottom: 3px;\n  color: var(--quota-subtle);\n  font-size: 8px;\n  font-weight: 580;\n  line-height: 10px;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-progress,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-progress {\n  grid-column: 1 / -1;\n  grid-row: 2;\n  height: 3px;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:nth-child(2) { display: none; }\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #quota-details {\n  min-height: 20px;\n  margin-top: 3px;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #secondary-quota {\n  display: block;\n  margin-top: 3px;\n  padding-top: 4px;\n  border-top: 1px solid var(--quota-line);\n}\n.secondary-heading {\n  height: 14px;\n  display: flex;\n  align-items: center;\n  justify-content: flex-start;\n  gap: 6px;\n}\n#secondary-period { font-size: 8px; line-height: 11px; }\n#secondary-value {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 5px;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-size: 15px;\n  font-variant-numeric: tabular-nums;\n  font-weight: 730;\n  letter-spacing: -.035em;\n  line-height: 14px;\n}\n#secondary-progress {\n  width: 70%;\n  height: 3px;\n  display: block;\n  margin-top: 2px;\n  overflow: hidden;\n  border: 0;\n  border-radius: 999px;\n  appearance: none;\n  -webkit-appearance: none;\n  background: transparent;\n}\n#secondary-progress::-webkit-progress-bar { border-radius: 999px; background: rgba(55, 70, 90, .11); }\n#secondary-progress::-webkit-progress-value {\n  border-radius: 999px;\n  background: var(--quota-progress-color, linear-gradient(90deg, #4a79cf, #86b2f2));\n}\n#secondary-reset {\n  margin: 3px 0 0;\n  overflow: hidden;\n  color: var(--quota-subtle);\n  font-size: 7px;\n  font-weight: 540;\n  line-height: 10px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n#overflow { display: none; }\n#compact-product .plan-name { letter-spacing: .015em; margin-left: 3px; opacity: .8; font-size: 8px; }\n#extra-credits { display: none; }\n#quota-label[data-expanded=\"true\"][data-has-extra-credits=\"true\"] #extra-credits {\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  gap: 8px;\n  height: 14px;\n  margin-top: 5px;\n  padding-top: 4px;\n  border-top: 1px solid var(--quota-line);\n  white-space: nowrap;\n}\n.credits-label { flex: none; color: var(--quota-subtle); font-size: 8px; line-height: 12px; font-weight: 560; }\n.credits-value {\n  display: inline-flex;\n  align-items: baseline;\n  justify-content: flex-end;\n  gap: 3px;\n  min-width: 0;\n  color: var(--quota-value-normal);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  font-weight: 620;\n  letter-spacing: -.01em;\n}\n#credits-balance { min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n#credits-unit { flex: none; font-size: 8px; font-weight: 550; color: var(--quota-subtle); }\n#extra-credits[data-kind=\"text\"] .credits-value { font-size: 9px; font-weight: 560; color: var(--quota-subtle); }\n#quota-label[data-expanded=\"true\"][data-has-extra-credits=\"true\"] #items li:first-child::after { content: none; display: none; }\n.quota-description {\n  display: none;\n  grid-column: 2;\n  grid-row: 1;\n  align-self: end;\n  padding-bottom: 3px;\n  color: var(--quota-subtle);\n  font-size: 8px;\n  font-weight: 580;\n  line-height: 10px;\n}\n#quota-label[data-expanded=\"true\"] .quota-description { display: block; }\n#quota-label[data-status=\"exhausted\"] .quota-description,\n#quota-label[data-status=\"blocked\"] .quota-description { color: var(--quota-urgent-text); }\n#quota-label[data-state=\"ready\"] #status,\n#quota-label[data-state=\"stale\"][data-has-items=\"true\"] #status { display: none; }\n#quota-label[data-severity=\"low\"] { border-color: rgba(150, 104, 24, .58); }\n#quota-label[data-severity=\"urgent\"] { border-color: rgba(171, 62, 52, .66); }\n#items li[data-severity=\"low\"],\n#secondary-quota[data-severity=\"low\"],\n#summary[data-severity=\"low\"] {\n  --quota-value-color: var(--quota-low-text);\n  --quota-progress-color: var(--quota-low-progress);\n}\n#items li[data-severity=\"urgent\"],\n#secondary-quota[data-severity=\"urgent\"],\n#summary[data-severity=\"urgent\"] {\n  --quota-value-color: var(--quota-urgent-text);\n  --quota-progress-color: var(--quota-urgent-progress);\n}\n\n/* 固定深色与跟随系统共用同一套液态玻璃参数；固定浅色不受系统深色覆盖。 */\n:host([data-appearance=\"dark\"]) #quota-label {\n  border-color: rgba(255, 255, 255, .24);\n  background:\n    linear-gradient(145deg, rgba(255, 255, 255, .15), rgba(255, 255, 255, .035)),\n    var(--quota-surface);\n  box-shadow:\n    inset 0 -1px 0 rgba(255, 255, 255, .06);\n  color: #f5f7fa;\n}\n:host([data-appearance=\"dark\"]) #quota-label::before {\n  background:\n    radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .04), transparent 36%),\n    radial-gradient(circle at 104% 108%, rgba(83, 145, 217, .17), transparent 36%),\n    linear-gradient(110deg, rgba(255, 255, 255, .08), transparent 48%, rgba(255, 255, 255, .035));\n}\n:host([data-appearance=\"dark\"]) #quota-label::after { border-color: transparent; }\n:host([data-appearance=\"dark\"]) #quota-beam::before { opacity: .96; }\n:host([data-appearance=\"dark\"]) #quota-beam::after { opacity: .48; }\n:host([data-appearance=\"dark\"]) .quota-period,\n:host([data-appearance=\"dark\"]) .summary-period,\n:host([data-appearance=\"dark\"]) #quota-details { color: var(--quota-muted); }\n:host([data-appearance=\"dark\"]) .summary-badge,\n:host([data-appearance=\"dark\"]) .period-pill {\n  color: #ffffff;\n  border-color: rgba(181, 213, 255, .18);\n  background: linear-gradient(180deg, rgba(24, 47, 78, .42), rgba(18, 37, 64, .32));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14);\n}\n:host([data-appearance=\"dark\"]) .summary-value,\n:host([data-appearance=\"dark\"]) #secondary-value,\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-value,\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-value { color: var(--quota-value-color, var(--quota-value-normal)); }\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li::after,\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child::after { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #compact-product { color: #ffffff; }\n:host([data-appearance=\"dark\"]) .compact-collapse { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"] #quota-details { color: var(--quota-muted); }\n:host([data-appearance=\"dark\"]) .detail-primary { color: var(--quota-muted); }\n:host([data-appearance=\"dark\"]) .detail-secondary { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #reset-credits .detail-primary { color: #c7ddff; }\n:host([data-appearance=\"dark\"]) .quota-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n:host([data-appearance=\"dark\"]) .quota-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n:host([data-appearance=\"dark\"]) #secondary-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n:host([data-appearance=\"dark\"]) #secondary-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n:host([data-appearance=\"dark\"]) #secondary-reset { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #quota-label[data-severity=\"low\"] { border-color: rgba(239, 190, 90, .72); }\n:host([data-appearance=\"dark\"]) #quota-label[data-severity=\"urgent\"] { border-color: rgba(255, 132, 119, .78); }\n\n@media (prefers-color-scheme: dark) {\n  :host([data-appearance=\"system\"]) {\n    --quota-line: rgba(255, 255, 255, .14);\n    --quota-surface: rgba(26, 34, 45, .82);\n    --quota-muted: #f5f7fa;\n    --quota-subtle: #e2e9f2;\n    --quota-value-normal: #f5f7fa;\n    --quota-low-text: rgb(255, 225, 171);\n    --quota-urgent-text: rgb(255, 222, 216);\n    --quota-low-progress: rgb(235, 182, 80);\n    --quota-urgent-progress: rgb(245, 124, 111);\n  }\n  :host([data-appearance=\"system\"]) #quota-label {\n    border-color: rgba(255, 255, 255, .24);\n    background:\n      linear-gradient(145deg, rgba(255, 255, 255, .15), rgba(255, 255, 255, .035)),\n      var(--quota-surface);\n    box-shadow:\n      inset 0 -1px 0 rgba(255, 255, 255, .06);\n    color: #f5f7fa;\n  }\n  :host([data-appearance=\"system\"]) #quota-label::before {\n    background:\n      radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .04), transparent 36%),\n      radial-gradient(circle at 104% 108%, rgba(83, 145, 217, .17), transparent 36%),\n      linear-gradient(110deg, rgba(255, 255, 255, .08), transparent 48%, rgba(255, 255, 255, .035));\n  }\n  :host([data-appearance=\"system\"]) #quota-label::after { border-color: transparent; }\n  :host([data-appearance=\"system\"]) #quota-beam::before { opacity: .96; }\n  :host([data-appearance=\"system\"]) #quota-beam::after { opacity: .48; }\n  :host([data-appearance=\"system\"]) .quota-period,\n  :host([data-appearance=\"system\"]) .summary-period,\n  :host([data-appearance=\"system\"]) #quota-details { color: var(--quota-muted); }\n  :host([data-appearance=\"system\"]) .summary-badge,\n  :host([data-appearance=\"system\"]) .period-pill {\n    color: #ffffff;\n    border-color: rgba(181, 213, 255, .18);\n    background: linear-gradient(180deg, rgba(24, 47, 78, .42), rgba(18, 37, 64, .32));\n    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14);\n  }\n  :host([data-appearance=\"system\"]) .summary-value,\n  :host([data-appearance=\"system\"]) #secondary-value,\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-value,\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-value { color: var(--quota-value-color, var(--quota-value-normal)); }\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li::after,\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child::after { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #compact-product { color: #ffffff; }\n  :host([data-appearance=\"system\"]) .compact-collapse { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"] #quota-details {\n    color: var(--quota-muted);\n  }\n  :host([data-appearance=\"system\"]) .detail-primary { color: var(--quota-muted); }\n  :host([data-appearance=\"system\"]) .detail-secondary { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #reset-credits .detail-primary { color: #c7ddff; }\n  :host([data-appearance=\"system\"]) .quota-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n  :host([data-appearance=\"system\"]) .quota-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n  :host([data-appearance=\"system\"]) #secondary-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n  :host([data-appearance=\"system\"]) #secondary-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n  :host([data-appearance=\"system\"]) #secondary-reset { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #quota-label[data-severity=\"low\"] { border-color: rgba(239, 190, 90, .72); }\n  :host([data-appearance=\"system\"]) #quota-label[data-severity=\"urgent\"] { border-color: rgba(255, 132, 119, .78); }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #quota-beam::before,\n  #quota-beam::after {\n    --quota-beam-angle: 261deg;\n    animation: none;\n  }\n}\n\n@media (prefers-reduced-transparency: reduce) {\n  #quota-label {\n    background: rgba(247, 249, 252, .96);\n    backdrop-filter: none;\n    -webkit-backdrop-filter: none;\n  }\n  :host([data-appearance=\"dark\"]) #quota-label { background: rgba(31, 38, 48, .97); }\n}\n\n@media (prefers-reduced-transparency: reduce) and (prefers-color-scheme: dark) {\n  :host([data-appearance=\"system\"]) #quota-label { background: rgba(31, 38, 48, .97); }\n}\n\n/* v20 expanded view. The existing folded modes keep their original DOM and sizing. */\n#codex-expanded { display: none; }\n#quota-label[data-expanded=\"true\"]:has(#codex-expanded) > :not(#codex-expanded) { display: none; }\n#quota-label[data-expanded=\"true\"] #codex-expanded { display: block; width: 100%; min-width: 0; }\n#quota-label[data-expanded=\"true\"]:has(#codex-expanded) { cursor: default; }\n.v20-header { height: 12px; display: flex; align-items: center; justify-content: space-between; gap: 5px; }\n.v20-brand { display: flex; align-items: center; gap: 6px; font-size: 9px; color: var(--quota-muted); }\n.v20-brand b { font-weight: 720; letter-spacing: .08em; }\n.v20-caption { font-size: 8px; line-height: 12px; color: var(--quota-subtle); }\n.v20-header-tools { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }\n.v20-header-tools .v20-caption { white-space: nowrap; }\n.v20-collapse { appearance: none; border: 0; background: none; padding: 0; width: 12px; height: 12px; flex: none; display: inline-flex; align-items: center; justify-content: center; color: var(--quota-subtle); font: inherit; font-size: 11px; line-height: 12px; cursor: pointer; }\n.v20-collapse:hover { color: var(--quota-action-blue); }\n.v20-collapse svg { display: block; width: 8px; height: 8px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n.v20-collapse:focus-visible { outline: 1px solid var(--quota-action-blue); outline-offset: 1px; border-radius: 2px; }\n.v20-periods { margin-top: 4px; }\n.v20-periods.dual { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; margin-top: 3px; }\n.v20-period { min-width: 0; }\nbutton.v20-period { display: block; appearance: none; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }\nbutton.v20-period:focus-visible { outline: 1px solid var(--quota-action-blue); outline-offset: 2px; border-radius: 2px; }\n.v20-periods.dual .v20-period + .v20-period { padding-left: 5px; border-left: 1px solid var(--quota-line); }\n.v20-cell-label { height: 15px; display: flex; align-items: center; }\n.v20-value-row { display: flex; justify-content: space-between; align-items: baseline; gap: 3px; min-width: 0; }\n.v20-value { font-size: 24px; line-height: 27px; letter-spacing: -.055em; font-weight: 735; font-variant-numeric: tabular-nums; color: var(--quota-value-normal); }\n.dual .v20-value { font-size: 22px; line-height: 25px; }\n.v20-pace { color: var(--quota-subtle); font-size: 8px; line-height: 12px; white-space: nowrap; }\n.v20-pace.fast { color: var(--pace-warning); }\n.v20-pace.balanced { color: var(--quota-action-blue); }\n.v20-pace.unknown { opacity: .85; }\n.v20-period[data-severity=\"low\"] .v20-value { color: var(--quota-low-text); }\n.v20-period[data-severity=\"urgent\"] .v20-value { color: var(--quota-urgent-text); }\n.v20-progress { appearance: none; -webkit-appearance: none; display: block; width: 100%; height: 3px; margin-top: 2px; border: 0; border-radius: 99px; overflow: hidden; }\n.v20-progress::-webkit-progress-bar { background: rgba(55, 70, 90, .11); border-radius: 99px; }\n.v20-progress::-webkit-progress-value { background: linear-gradient(90deg, #4a79cf, #86b2f2); border-radius: 99px; }\n.v20-period[data-severity=\"low\"] .v20-progress::-webkit-progress-value { background: var(--quota-low-progress); }\n.v20-period[data-severity=\"urgent\"] .v20-progress::-webkit-progress-value { background: var(--quota-urgent-progress); }\n.v20-reset { margin: 4px 0 0; display: flex; justify-content: space-between; gap: 3px; font-size: 8px; font-weight: 500; line-height: 12px; color: var(--quota-subtle); white-space: nowrap; }\n.v20-reset > span { overflow: hidden; text-overflow: ellipsis; }\n.dual .v20-reset { font-size: 7px; line-height: 11px; }\n.v20-date { flex: none; }\n.v20-auxiliary { margin-top: 6px; border: 1px solid rgba(46, 57, 72, .10); border-radius: 6px; background: rgba(89, 135, 186, .012); overflow: hidden; }\n.v20-auxiliary button { appearance: none; border: 0; background: none; padding: 0; color: inherit; font: inherit; white-space: nowrap; cursor: pointer; }\n.v20-auxiliary button:hover { color: var(--quota-action-blue); }\n.v20-shared button:hover { background: rgba(73,125,202,.06); }\n.v20-shared button > :is(span, b) { cursor: inherit; }\n.v20-opportunities { display: inline-flex; align-items: center; gap: 2px; }\n.v20-shared .v20-reset-count { color: var(--quota-subtle); }\n.v20-shared .v20-reset-count[data-available=\"true\"] { color: var(--quota-action-blue); }\n.v20-reset-clock { width: 9px; height: 9px; flex: none; color: var(--quota-low-text); fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }\n:host([data-color-mode=\"accessible\"]) .v20-reset-clock { color: var(--accessible-yellow); }\n.v20-auxiliary button:focus-visible { outline: 1px solid #356bbf; outline-offset: -1px; border-radius: 3px; }\n.v20-shared { min-height: 16px; box-sizing: border-box; padding: 1px 5px; display: flex; align-items: center; justify-content: space-between; gap: 5px; font-size: 7.5px; line-height: 13px; color: var(--quota-subtle); }\n.v20-shared b { color: var(--quota-value-normal); font-weight: 550; }\n.v20-shared .v20-credit { min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n.v20-links { display: flex; justify-content: space-between; align-items: center; min-height: 18px; border-top: 1px solid rgba(46, 57, 72, .10); font-size: 8px; line-height: 18px; color: var(--quota-subtle); }\n.v20-activity { display: flex; align-items: center; flex: 1; min-width: 0; }\n.v20-activity button { display: flex; justify-content: center; align-items: center; gap: 3px; width: 50%; }\n.v20-activity button + button { border-left: 1px solid rgba(46, 57, 72, .10); }\n.v20-count { font-weight: 600; min-width: 9px; text-align: center; line-height: 12px; }\n.v20-unread .v20-count { min-width: 12px; padding: 0 2px; border-radius: 4px; color: #446caa; background: rgba(73, 125, 202, .10); }\n.v20-trend { border-left: 1px solid rgba(46, 57, 72, .10) !important; width: 44px; font-size: 8px !important; }\n:host([data-appearance=\"dark\"]) { --pace-warning: #ffad6b; --quota-action-blue: #b8d1f3; }\n:host([data-appearance=\"dark\"]) .period-pill { background: linear-gradient(180deg, rgba(36, 61, 96, .42), rgba(29, 49, 81, .32)); border-color: rgba(181, 213, 255, .15); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .07); }\n:host([data-appearance=\"dark\"]) .v20-auxiliary, :host([data-appearance=\"dark\"]) .v20-links, :host([data-appearance=\"dark\"]) .v20-activity button + button, :host([data-appearance=\"dark\"]) .v20-trend { border-color: rgba(197, 209, 223, .12) !important; }\n:host([data-appearance=\"dark\"]) .v20-unread .v20-count { color: #b8d1f3; background: rgba(154, 194, 252, .10); }\n:host([data-appearance=\"dark\"]) .v20-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n@media (prefers-color-scheme: dark) {\n  :host([data-appearance=\"system\"]) { --pace-warning: #ffad6b; --quota-action-blue: #b8d1f3; }\n  :host([data-appearance=\"system\"]) .period-pill { background: linear-gradient(180deg, rgba(36, 61, 96, .42), rgba(29, 49, 81, .32)); border-color: rgba(181, 213, 255, .15); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .07); }\n  :host([data-appearance=\"system\"]) .v20-auxiliary, :host([data-appearance=\"system\"]) .v20-links, :host([data-appearance=\"system\"]) .v20-activity button + button, :host([data-appearance=\"system\"]) .v20-trend { border-color: rgba(197, 209, 223, .12) !important; }\n  :host([data-appearance=\"system\"]) .v20-unread .v20-count { color: #b8d1f3; background: rgba(154, 194, 252, .10); }\n  :host([data-appearance=\"system\"]) .v20-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n}\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) { --pace-warning: var(--accessible-yellow); --quota-action-blue: var(--accessible-blue); --quota-line: rgba(197, 209, 223, .12) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) { --quota-line: rgba(69, 84, 103, .10) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) #quota-label { border-color: rgba(197, 209, 223, .16) !important; background: linear-gradient(145deg, #182432, #141f2a 48%, #101820) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) #quota-label { border-color: rgba(69, 84, 103, .14) !important; background: linear-gradient(145deg, #fff, #f7fbff 48%, #eff5ff) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) .period-pill { border-color: var(--quota-line) !important; background: var(--accessible-raised) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-auxiliary, :host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-links, :host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-activity button + button, :host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-trend { border-color: var(--quota-line) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-unread .v20-count { color: var(--accessible-blue); border: 0; background: rgba(143, 201, 255, .10); }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) .v20-unread .v20-count { background: rgba(7, 86, 155, .08); }\n:host([data-color-mode=\"accessible\"]) .v20-pace.fast::before { content: \"!\"; display: inline-flex; justify-content: center; align-items: center; width: 7px; height: 7px; margin-right: 2px; border: 1px solid currentColor; border-radius: 50%; font-size: 6px; vertical-align: 1px; }\n:host([data-color-mode=\"accessible\"]) .v20-progress::-webkit-progress-bar { background: var(--accessible-track); }\n:host([data-color-mode=\"accessible\"]) .v20-progress::-webkit-progress-value { background: var(--accessible-blue); }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) #quota-label:is([data-severity=\"normal\"],[data-severity=\"low\"],[data-severity=\"urgent\"]) { border-color: rgba(197,209,223,.08) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) #quota-label:is([data-severity=\"normal\"],[data-severity=\"low\"],[data-severity=\"urgent\"]) { border-color: rgba(69,84,103,.07) !important; }\n:host([data-color-mode=\"accessible\"]) .v20-period:is([data-severity=\"low\"],[data-severity=\"urgent\"]) .v20-progress::-webkit-progress-value { background: var(--accessible-yellow); }\n.v20-trend { display: inline-flex; align-items: center; justify-content: center; gap: 3px; }\n.v20-trend svg { width: 10px; height: 10px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }\n\n/* White-background compact cards need a soft outer shade around their white bevel. */\n\n:host([data-appearance=\"light\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"] {\n  box-shadow: 0 1px 3px rgba(126, 160, 197, .13), inset 0 1px 0 rgba(255, 255, 255, .72), inset 1px 1px 2px rgba(126, 160, 197, .13), inset 0 -1px 3px rgba(126, 160, 197, .18);\n}\n:host([data-appearance=\"light\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::before {\n  background: radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .40), transparent 35%), radial-gradient(circle at 104% 108%, rgba(116, 178, 241, .22), transparent 35%), linear-gradient(110deg, rgba(255, 255, 255, .18), transparent 46%, rgba(255, 255, 255, .12));\n}\n:host([data-appearance=\"light\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::after { border-color: rgba(255, 255, 255, .10); }\n@media (prefers-color-scheme: light) {\n\n  :host([data-appearance=\"system\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"] {\n    box-shadow: 0 1px 3px rgba(126, 160, 197, .13), inset 0 1px 0 rgba(255, 255, 255, .72), inset 1px 1px 2px rgba(126, 160, 197, .13), inset 0 -1px 3px rgba(126, 160, 197, .18);\n  }\n  :host([data-appearance=\"system\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::before {\n    background: radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .40), transparent 35%), radial-gradient(circle at 104% 108%, rgba(116, 178, 241, .22), transparent 35%), linear-gradient(110deg, rgba(255, 255, 255, .18), transparent 46%, rgba(255, 255, 255, .12));\n  }\n  :host([data-appearance=\"system\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::after { border-color: rgba(255, 255, 255, .10); }\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) #quota-label[data-size=\"compact\"][data-expanded=\"false\"] { border-color: transparent !important; }\n\n/* The card keeps its formal face; only the native transparent window grows. */\n.app-body[data-guard-entry=\"true\"] #quota-beam { inset: auto; left: var(--quota-card-left, 0px); top: var(--quota-card-top, 6px); width: 168px; height: 58px; }\n.app-body[data-guard-entry=\"true\"][data-guard-size=\"compact\"] #quota-beam { width: 128px; height: 32px; }\n#quota-guard-entry { position: absolute; left: calc(var(--quota-card-left, 0px) + 176px); top: calc(var(--quota-card-top, 6px) + 14px); width: var(--quota-role-target-width, 64px); height: 44px; padding: 0; border: 0; border-radius: 6px; background: none; cursor: pointer; -webkit-app-region: no-drag; }\n.app-body[data-guard-size=\"compact\"] #quota-guard-entry { left: calc(var(--quota-card-left, 0px) + 136px); top: calc(var(--quota-card-top, 18px) - 12px); }\n#quota-guard-entry[hidden] { display: none !important; }\n#quota-guard-entry:focus-visible { outline: 2px solid #356bbf; outline-offset: -2px; }\n#quota-guard-entry:disabled { cursor: default; }\n.guard-entry-pet { position: absolute; left: 0; top: 10px; width: 24px; height: 24px; }\n.guard-entry-pet svg { display: block; width: 100%; height: 100%; overflow: visible; }\n.guard-entry-zombie { position: absolute; left: 0; top: 5px; width: 22px; height: 32px; transform-origin: 50% 100%; }\n.guard-entry-zombie canvas { display: block; width: 22px; height: auto; aspect-ratio: 87 / 124; }\n.guard-entry-zombie svg { position: absolute; top: 0; left: 0; width: 22px; height: 23.77px; overflow: visible; }\n#quota-guard-entry[data-role=\"full\"] .guard-entry-zombie,\n#quota-guard-entry[data-role=\"roaming\"] .guard-entry-pet { display: none; }\n#quota-guard-entry[data-role=\"empty\"] .guard-entry-zombie { left: 28px; }\n/* Right screen edge: retain the artwork and its 8px gap, put its target before the card. */\n.app-body[data-guard-side=\"left\"] #quota-guard-entry { left: calc(var(--quota-card-left, 0px) - 8px - var(--quota-role-target-width, 64px)); }\n.app-body[data-guard-side=\"left\"] .guard-entry-pet { left: calc(100% - 24px); }\n.app-body[data-guard-side=\"left\"] .guard-entry-zombie { left: calc(100% - 22px); }\n.app-body[data-guard-side=\"left\"] #quota-guard-entry[data-role=\"empty\"] .guard-entry-pet { left: calc(100% - 50px); }\n.app-body[data-guard-side=\"left\"] #quota-guard-entry[data-role=\"empty\"] .guard-entry-zombie { left: calc(100% - 22px); }\n.app-body[data-guard-size=\"standard\"] .guard-entry-pet { top: 3px; }\n.app-body[data-guard-size=\"standard\"] .guard-entry-zombie { top: -2px; }\n.app-body[data-guard-size=\"compact\"] .guard-entry-pet { top: 16px; }\n.app-body[data-guard-size=\"compact\"] .guard-entry-zombie { top: 11px; }\n\n#quota-numbers { display: none; }\n#quota-beam #quota-label[data-display=\"numbers\"] {\n  padding: 0 2px;\n  color: var(--quota-value-normal);\n}\n#quota-beam #quota-label[data-display=\"numbers\"][data-readings=\"1\"] { padding: 0 10px 0 7px; }\n#quota-beam #quota-label[data-display=\"numbers\"] > :not(#quota-numbers) { display: none !important; }\n#quota-label[data-display=\"numbers\"] #quota-numbers {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 2px;\n  width: 100%;\n  white-space: nowrap;\n}\n.quota-reading {\n  display: inline-flex;\n  flex: 1;\n  min-width: 0;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1px;\n  padding: 4px 0;\n  border: 0;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  font-size: 10px;\n  cursor: pointer;\n}\n#quota-label[data-readings=\"2\"] .quota-reading-value { font-size: 11px; font-weight: 650; }\n.quota-reading:hover { opacity: .75; }\n.quota-reading:focus-visible { outline: 1px solid var(--quota-action-blue); outline-offset: 2px; border-radius: 4px; }\n\n/* ZCode keeps the shared card while allowing separate model/plan buckets. */\n#quota-label[data-source=\"zcode\"] { max-height: 100vh; overflow-y: auto; }\n#quota-label[data-source=\"zcode\"] .v20-cell-label .period-pill { max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 9px; line-height: 14px; }\n#quota-label[data-source=\"zcode\"] .v20-periods.dual { row-gap: 9px; }\n#quota-label[data-source=\"zcode\"] .v20-periods.dual .v20-period:nth-child(odd) { padding-left: 0; border-left: 0; }\n#quota-label[data-source=\"zcode\"] .v20-cell-label { height: 33px; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px; }\n#quota-label[data-source=\"zcode\"] .v20-plan-name { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--quota-subtle); font-size: 10.5px; line-height: 14px; flex: none; }\n#quota-label[data-source=\"zcode\"] .v20-brand { min-width: 0; }\n#quota-label[data-source=\"zcode\"] .v20-brand .period-pill { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] #items li { grid-template-columns: minmax(0, 1fr) auto auto; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] .quota-name { font-size: 10px; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] .quota-period { padding-inline: 3px; }\n#quota-label[data-source=\"zcode\"] .v20-brand .period-pill { flex-shrink: 1; }\n#quota-label[data-source=\"zcode\"] .v20-header-tools { flex: none; }\n\n/* Larger source-specific supporting text; Codex keeps its established scale. */\n#quota-label[data-source=\"zcode\"] .v20-reset { font-size: 9px; line-height: 14px; }\n#quota-label[data-source=\"zcode\"] .v20-pace { font-size: 9px; line-height: 14px; }\n#quota-label[data-source=\"zcode\"] .v20-shared { min-height: 19px; font-size: 9px; line-height: 16px; }\n#quota-label[data-source=\"zcode\"] .v20-links { min-height: 21px; font-size: 10px; line-height: 20px; }\n\n#quota-label[data-source=\"zcode\"] .v20-periods:not(.dual) .v20-cell-label { height: 18px; flex-direction: row; gap: 6px; }\n#quota-label[data-source=\"zcode\"] .v20-periods .v20-team-period-label { height: 16px; flex-direction: row; align-items: center; justify-content: flex-start; }\n#quota-label[data-source=\"zcode\"] .v20-shared { padding: 0; }\n#quota-label[data-source=\"zcode\"] .v20-quota-entry { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 19px; box-sizing: border-box; padding: 1px 6px; color: var(--quota-action-blue); text-align: left; }\n#quota-label[data-source=\"zcode\"] .v20-entry-arrow { font-size: 14px; line-height: 16px; font-weight: 400; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] #items li { column-gap: 3px; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] .quota-period { padding-inline: 2px; font-size: 7.5px; }\n\n/* All 128px summaries share the same caption and icon alignment. */\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #summary { gap: 4px; }\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] .summary-period { flex: none; gap: 4px; overflow: visible; font-size: 10px; font-weight: 600; line-height: 14px; }\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] .summary-value { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n#quota-label[data-source=\"zcode\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-badge { min-width: 20px; padding-inline: 3px; }\n#quota-label[data-source=\"zcode\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-period-label { flex: none; min-width: 2em; overflow: visible; text-overflow: clip; }\n\n/* Keep source, period and percentage readable in the 128px Codex card. */\n#quota-label[data-source=\"codex\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-period-label { flex: none; overflow: visible; text-overflow: clip; }\n#quota-label[data-source=\"codex\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-badge { padding-inline: 3px; }\n#quota-label:is([data-source=\"codex\"], [data-source=\"zcode\"])[data-size=\"compact\"][data-expanded=\"false\"] .summary-value { font-size: 14px; }\n\n/* Source artwork replaces text badges without changing native card bounds. */\n.source-icon { display: inline-flex; flex: 0 0 20px; width: 20px; height: 20px; align-items: center; justify-content: center; vertical-align: middle; }\n.source-icon img { display: block; width: 20px; height: 20px; object-fit: contain; }\n.source-icon .source-icon-dark { display: none; }\n:host([data-appearance=\"dark\"]) .source-icon .source-icon-light { display: none; }\n:host([data-appearance=\"dark\"]) .source-icon .source-icon-dark { display: block; }\n/* Standard rows reserve the full icon height, including both quota periods. */\n#quota-label[data-source=\"codex\"][data-size=\"standard\"][data-expanded=\"false\"] { padding-block: 2px; }\n#quota-label[data-source=\"codex\"][data-size=\"standard\"][data-expanded=\"false\"] #items li { grid-template-rows: 20px 3px; }\n#quota-label[data-source=\"codex\"][data-size=\"standard\"][data-expanded=\"false\"] .quota-name { display: flex; align-items: center; }\n\n/* Group motion changes painted content only; host bounds and hit geometry stay fixed. */\n#quota-beam { transform-origin: center top; }\n\n/* Native resize reveals the final 196px card; keep its contents from reflowing at intermediate widths. */\n#quota-label[data-expanded=\"true\"] > :is(#codex-expanded, #compact-header, #api-details, #details, #full) {\n  width: 174px;\n  min-width: 174px;\n}\n\n/* Keep the source identifiable when no quota reading is available. */\n#quota-label[data-has-items=\"false\"] #status { display: grid; justify-items: center; gap: 1px; width: 100%; line-height: 12px; }\n.empty-source { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 600; line-height: 12px; }\n.empty-source .source-icon { flex-basis: 12px; }\n.empty-source .source-icon, .empty-source .source-icon img { width: 12px; height: 12px; }\n.empty-status-text { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; font-size: 10px; line-height: 12px; }\n\n\n/* Only the standard folded card uses the compact source identity and quota tags. */\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] { padding:5px 8px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-header { display:block; position:absolute; left:8px; top:7px; width:42px; height:44px; margin:0; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .compact-product { position:relative; width:100%; height:100%; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product { display:block; position:absolute; inset:0; overflow:visible; color:var(--quota-muted); font-size:10px; line-height:12px; font-weight:650; letter-spacing:0; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product .source-icon { position:absolute; top:0; left:11px; opacity:1; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"codex\"] #compact-product .source-icon { top:5px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product .source-icon,\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product .source-icon img { width:20px; height:20px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .collapsed-source-name { position:absolute; top:22px; bottom:auto; left:0; width:42px; text-align:center; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"codex\"] .collapsed-source-name { top:27px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-period { position:absolute; left:0; bottom:0; width:42px; padding:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; border:0; background:none; box-shadow:none; color:var(--quota-subtle); font-size:7px; line-height:10px; font-weight:500; text-align:center; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-period:empty,\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .compact-collapse,\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .quota-period:empty { display:none; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #items { margin-left:48px; gap:4px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #items li { grid-template-columns:minmax(0,1fr) auto; grid-template-rows:14px 3px; row-gap:3px; column-gap:2px; align-items:center; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .quota-value { grid-column:2; font-size:12px; line-height:12px; font-weight:730; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-item-count=\"1\"] #items li { grid-template-rows:18px 3px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-item-count=\"1\"] .quota-value { font-size:14px; line-height:18px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"zcode\"][data-shared-plan=\"false\"] #items li { grid-template-columns:minmax(0,1fr) minmax(0,.75fr) auto; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"zcode\"][data-shared-plan=\"false\"] .quota-value { grid-column:3; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .quota-period.period-pill { box-sizing:border-box; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { display:inline-block; width:fit-content; min-width:0; max-width:100%; box-sizing:border-box; padding:0 3px; border:1px solid rgba(112,171,238,.24); border-radius:999px; background:linear-gradient(180deg,rgba(229,242,255,.68),rgba(204,227,252,.38)); box-shadow:inset 0 1px 0 rgba(255,255,255,.24); color:#3f6fbf; font-size:9.5px; font-weight:550; line-height:12px; letter-spacing:0; text-indent:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }\n:host([data-appearance=\"dark\"]) #quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { color:#fff; background:linear-gradient(180deg,rgba(36,61,96,.42),rgba(29,49,81,.32)); border-color:rgba(181,213,255,.15); box-shadow:inset 0 1px 0 rgba(255,255,255,.07); }\n@media (prefers-color-scheme:dark) { :host([data-appearance=\"system\"]) #quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { color:#fff; background:linear-gradient(180deg,rgba(36,61,96,.42),rgba(29,49,81,.32)); border-color:rgba(181,213,255,.15); box-shadow:inset 0 1px 0 rgba(255,255,255,.07); } }\n:host([data-color-mode=\"accessible\"]) #quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { color:var(--accessible-blue) !important; border-color:var(--accessible-line) !important; background:var(--accessible-surface) !important; box-shadow:none !important; }\n\n/* Shared visual mode for all pet windows. Every rule is opt-in so the standard\n * appearance remains unchanged. Scoped !important declarations deliberately\n * outrank quota light/dark/system rules. Character artwork is not themed. */\n:host([data-color-mode=\"accessible\"]) {\n  color-scheme: dark !important;\n  --accessible-panel: #101820;\n  --accessible-surface: #162330;\n  --accessible-raised: #20344a;\n  --accessible-text: #f7f9fc;\n  --accessible-muted: #c5d1df;\n  --accessible-line: #809bb8;\n  --accessible-divider: #334352;\n  --accessible-blue: #8fc9ff;\n  --accessible-on-accent: #101820;\n  --accessible-yellow: #ffe08a;\n  --accessible-track: #33465b;\n  --accessible-disabled: #293644;\n  --accessible-warning: #302a19;\n  --panel: var(--accessible-panel) !important;\n  --text: var(--accessible-text) !important;\n  --muted: var(--accessible-muted) !important;\n  --line: var(--accessible-line) !important;\n  --surface: var(--accessible-surface) !important;\n  --user: var(--accessible-raised) !important;\n  --accent: var(--accessible-blue) !important;\n  --accent-text: var(--accessible-on-accent) !important;\n  --hover: var(--accessible-raised) !important;\n  --error: var(--accessible-yellow) !important;\n  --error-bg: var(--accessible-warning) !important;\n  --ink: var(--accessible-text) !important;\n  --dot: var(--accessible-blue) !important;\n  --quota-line: var(--accessible-line) !important;\n  --quota-surface: var(--accessible-panel) !important;\n  --quota-muted: var(--accessible-muted) !important;\n  --quota-subtle: var(--accessible-muted) !important;\n  --quota-value-normal: var(--accessible-text) !important;\n  --quota-low-text: var(--accessible-yellow) !important;\n  --quota-urgent-text: var(--accessible-yellow) !important;\n  --quota-low-progress: var(--accessible-yellow) !important;\n  --quota-urgent-progress: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) {\n  color-scheme: light !important;\n  --accessible-panel: #ffffff;\n  --accessible-surface: #f3f6fa;\n  --accessible-raised: #e2ebf5;\n  --accessible-text: #14212e;\n  --accessible-muted: #455467;\n  --accessible-line: #667c94;\n  --accessible-divider: #d9e1e9;\n  --accessible-blue: #07569b;\n  --accessible-on-accent: #ffffff;\n  --accessible-yellow: #715200;\n  --accessible-track: #d0dae5;\n  --accessible-disabled: #e1e6ed;\n  --accessible-warning: #fff3cc;\n}\n\n/* The opaque surfaces keep text contrast independent of the wallpaper. */\n:host([data-color-mode=\"accessible\"]) #quota-label,\n:host([data-color-mode=\"accessible\"]) #bubble,\n:host([data-color-mode=\"accessible\"]) #notice {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border-color: var(--accessible-line) !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n  -webkit-backdrop-filter: none !important;\n}\n\n/* 普通气泡外框仅作装饰，控制与提醒仍保留清晰边界。 */\n:host([data-color-mode=\"accessible\"]) #bubble[data-tone=\"normal\"] {\n  border-color: var(--accessible-divider) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #quota-label::before,\n:host([data-color-mode=\"accessible\"]) #quota-label::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #compact-product,\n:host([data-color-mode=\"accessible\"]) #items .quota-name,\n:host([data-color-mode=\"accessible\"]) .detail-primary {\n  color: var(--accessible-text) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items .quota-value,\n:host([data-color-mode=\"accessible\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #secondary-value {\n  color: var(--quota-value-color, var(--accessible-text)) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-period,\n:host([data-color-mode=\"accessible\"]) .summary-period,\n:host([data-color-mode=\"accessible\"]) .detail-secondary,\n:host([data-color-mode=\"accessible\"]) .compact-collapse,\n:host([data-color-mode=\"accessible\"]) #secondary-reset,\n:host([data-color-mode=\"accessible\"]) #quota-label #items li::after {\n  color: var(--accessible-muted) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .summary-badge,\n:host([data-color-mode=\"accessible\"]) .period-pill {\n  color: var(--accessible-blue) !important;\n  border-color: var(--accessible-line) !important;\n  background: var(--accessible-surface) !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #reset-credits .detail-primary {\n  color: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-bar,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-bar {\n  background: var(--accessible-track) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--quota-progress-color, var(--accessible-blue)) !important;\n}\n\n/* Severity words distinguish low and urgent even when their hue is identical. */\n:host([data-color-mode=\"accessible\"]) #quota-label:is([data-severity=\"low\"], [data-severity=\"urgent\"]),\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-value,\n:host([data-color-mode=\"accessible\"]) #summary:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) #message {\n  color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble::before,\n:host([data-color-mode=\"accessible\"]) #bubble::after {\n  background-color: var(--accessible-panel) !important;\n  border-color: var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"])::after {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button {\n  color: var(--accessible-on-accent) !important;\n  background: var(--accessible-blue) !important;\n  border-color: transparent;\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button + button {\n  color: var(--accessible-text) !important;\n  background: var(--accessible-raised) !important;\n  border-color: var(--accessible-line);\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) .chat-panel {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border: 0;\n}\n\n:host([data-color-mode=\"accessible\"]) button:disabled,\n:host([data-color-mode=\"accessible\"]) #actions button:disabled {\n  opacity: 1 !important;\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-disabled) !important;\n  box-shadow: inset 0 0 0 1px var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button:disabled {\n  border-color: var(--accessible-line);\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) button:focus-visible,\n:host([data-color-mode=\"accessible\"]) #quota-label:focus-visible {\n  outline: 2px solid var(--accessible-yellow) !important;\n  outline-offset: 2px;\n}\n\n:host([data-color-mode=\"accessible\"][data-input-mode=\"keyboard\"]) .composer:focus-within {\n  outline: 2px solid var(--accessible-blue);\n  outline-offset: -2px;\n}\n\n:host([data-color-mode=\"accessible\"]) textarea::placeholder {\n  opacity: 1;\n  color: var(--accessible-muted) !important;\n}\n\n/* Approved notes high-contrast labels and count badge. Scope the text token to\n * notes so filled controls in chat and API keep their on-accent text. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) {\n  --accent-text: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) .group-count {\n  background: var(--accessible-raised);\n  color: var(--accessible-text);\n  border: 1px solid var(--accessible-line);\n}\n\n/* Approved customization high-contrast palette; artwork and hue pickers keep\n * their own colors. These tokens apply identically in green and blue themes. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) {\n  --surface: var(--accessible-panel) !important;\n  --raised: var(--accessible-surface);\n  --input: var(--accessible-panel);\n  --accent-text: var(--accessible-blue) !important;\n  --selected: var(--accessible-raised);\n  --selected-line: var(--accessible-line);\n  --primary: var(--accessible-blue);\n  --primary-hover: var(--accessible-blue);\n  --primary-text: var(--accessible-on-accent);\n  --secondary: var(--accessible-surface);\n  --disabled: var(--accessible-surface);\n  --disabled-text: var(--accessible-muted);\n  --panel-wash: var(--accessible-panel);\n  --range-track: var(--accessible-line);\n  --range-thumb-edge: var(--accessible-line);\n  --shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .segmented:not(.preview-mode) button[aria-pressed=\"true\"] {\n  box-shadow: inset 0 0 0 1px var(--accessible-line);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option[aria-pressed=\"true\"] {\n  border: 2px solid var(--accessible-blue);\n  box-shadow: none;\n}\n\n/* Decorative containers stay quiet; inputs and selected choices retain contrast. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .stage,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .color-editor,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .manual-controls,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .source-switch,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .pet-card:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button:not([aria-pressed=\"true\"]) {\n  border-color: var(--accessible-divider);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button[aria-pressed=\"true\"] {\n  border-color: var(--accessible-blue);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .toast {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) button:disabled {\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-surface) !important;\n  opacity: 1;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .primary-button {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n"}, "details": {"html": "\n  <section id=\"details-panel\" aria-label=\"Codex 详情\">\n    <header class=\"panel-header\">\n      <h1 id=\"details-title\" tabindex=\"-1\">Codex 详情</h1>\n      <button id=\"details-read-all\" type=\"button\" hidden title=\"清除当前未看标记，保留会话记录\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10 7V4a2 2 0 0 1 4 0v3\"/><rect x=\"4\" y=\"7\" width=\"16\" height=\"4.5\" rx=\"2.25\"/><path d=\"m6.5 11.5-1.6 8Q4.6 21 6.1 21h11.8q1.5 0 1.2-1.5l-1.6-8M10 15l-1 6\"/></svg><span>清除未看</span></button>\n      <nav class=\"panel-tools\" aria-label=\"详情操作\">\n        <button id=\"details-back\" type=\"button\" hidden>‹ 返回趋势</button>\n        <button id=\"details-close\" type=\"button\" aria-label=\"关闭详情\">×</button>\n      </nav>\n    </header>\n    <main id=\"details-content\" aria-live=\"polite\"><p class=\"empty-state\">正在读取…</p></main>\n  </section>\n  \n  \n  \n  \n", "css": "/* Shared visual mode for all pet windows. Every rule is opt-in so the standard\n * appearance remains unchanged. Scoped !important declarations deliberately\n * outrank quota light/dark/system rules. Character artwork is not themed. */\n:host([data-color-mode=\"accessible\"]) {\n  color-scheme: dark !important;\n  --accessible-panel: #101820;\n  --accessible-surface: #162330;\n  --accessible-raised: #20344a;\n  --accessible-text: #f7f9fc;\n  --accessible-muted: #c5d1df;\n  --accessible-line: #809bb8;\n  --accessible-divider: #334352;\n  --accessible-blue: #8fc9ff;\n  --accessible-on-accent: #101820;\n  --accessible-yellow: #ffe08a;\n  --accessible-track: #33465b;\n  --accessible-disabled: #293644;\n  --accessible-warning: #302a19;\n  --panel: var(--accessible-panel) !important;\n  --text: var(--accessible-text) !important;\n  --muted: var(--accessible-muted) !important;\n  --line: var(--accessible-line) !important;\n  --surface: var(--accessible-surface) !important;\n  --user: var(--accessible-raised) !important;\n  --accent: var(--accessible-blue) !important;\n  --accent-text: var(--accessible-on-accent) !important;\n  --hover: var(--accessible-raised) !important;\n  --error: var(--accessible-yellow) !important;\n  --error-bg: var(--accessible-warning) !important;\n  --ink: var(--accessible-text) !important;\n  --dot: var(--accessible-blue) !important;\n  --quota-line: var(--accessible-line) !important;\n  --quota-surface: var(--accessible-panel) !important;\n  --quota-muted: var(--accessible-muted) !important;\n  --quota-subtle: var(--accessible-muted) !important;\n  --quota-value-normal: var(--accessible-text) !important;\n  --quota-low-text: var(--accessible-yellow) !important;\n  --quota-urgent-text: var(--accessible-yellow) !important;\n  --quota-low-progress: var(--accessible-yellow) !important;\n  --quota-urgent-progress: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) {\n  color-scheme: light !important;\n  --accessible-panel: #ffffff;\n  --accessible-surface: #f3f6fa;\n  --accessible-raised: #e2ebf5;\n  --accessible-text: #14212e;\n  --accessible-muted: #455467;\n  --accessible-line: #667c94;\n  --accessible-divider: #d9e1e9;\n  --accessible-blue: #07569b;\n  --accessible-on-accent: #ffffff;\n  --accessible-yellow: #715200;\n  --accessible-track: #d0dae5;\n  --accessible-disabled: #e1e6ed;\n  --accessible-warning: #fff3cc;\n}\n\n/* The opaque surfaces keep text contrast independent of the wallpaper. */\n:host([data-color-mode=\"accessible\"]) #quota-label,\n:host([data-color-mode=\"accessible\"]) #bubble,\n:host([data-color-mode=\"accessible\"]) #notice {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border-color: var(--accessible-line) !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n  -webkit-backdrop-filter: none !important;\n}\n\n/* 普通气泡外框仅作装饰，控制与提醒仍保留清晰边界。 */\n:host([data-color-mode=\"accessible\"]) #bubble[data-tone=\"normal\"] {\n  border-color: var(--accessible-divider) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #quota-label::before,\n:host([data-color-mode=\"accessible\"]) #quota-label::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #compact-product,\n:host([data-color-mode=\"accessible\"]) #items .quota-name,\n:host([data-color-mode=\"accessible\"]) .detail-primary {\n  color: var(--accessible-text) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items .quota-value,\n:host([data-color-mode=\"accessible\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #secondary-value {\n  color: var(--quota-value-color, var(--accessible-text)) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-period,\n:host([data-color-mode=\"accessible\"]) .summary-period,\n:host([data-color-mode=\"accessible\"]) .detail-secondary,\n:host([data-color-mode=\"accessible\"]) .compact-collapse,\n:host([data-color-mode=\"accessible\"]) #secondary-reset,\n:host([data-color-mode=\"accessible\"]) #quota-label #items li::after {\n  color: var(--accessible-muted) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .summary-badge,\n:host([data-color-mode=\"accessible\"]) .period-pill {\n  color: var(--accessible-blue) !important;\n  border-color: var(--accessible-line) !important;\n  background: var(--accessible-surface) !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #reset-credits .detail-primary {\n  color: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-bar,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-bar {\n  background: var(--accessible-track) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--quota-progress-color, var(--accessible-blue)) !important;\n}\n\n/* Severity words distinguish low and urgent even when their hue is identical. */\n:host([data-color-mode=\"accessible\"]) #quota-label:is([data-severity=\"low\"], [data-severity=\"urgent\"]),\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-value,\n:host([data-color-mode=\"accessible\"]) #summary:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) #message {\n  color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble::before,\n:host([data-color-mode=\"accessible\"]) #bubble::after {\n  background-color: var(--accessible-panel) !important;\n  border-color: var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"])::after {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button {\n  color: var(--accessible-on-accent) !important;\n  background: var(--accessible-blue) !important;\n  border-color: transparent;\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button + button {\n  color: var(--accessible-text) !important;\n  background: var(--accessible-raised) !important;\n  border-color: var(--accessible-line);\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) .chat-panel {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border: 0;\n}\n\n:host([data-color-mode=\"accessible\"]) button:disabled,\n:host([data-color-mode=\"accessible\"]) #actions button:disabled {\n  opacity: 1 !important;\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-disabled) !important;\n  box-shadow: inset 0 0 0 1px var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button:disabled {\n  border-color: var(--accessible-line);\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) button:focus-visible,\n:host([data-color-mode=\"accessible\"]) #quota-label:focus-visible {\n  outline: 2px solid var(--accessible-yellow) !important;\n  outline-offset: 2px;\n}\n\n:host([data-color-mode=\"accessible\"][data-input-mode=\"keyboard\"]) .composer:focus-within {\n  outline: 2px solid var(--accessible-blue);\n  outline-offset: -2px;\n}\n\n:host([data-color-mode=\"accessible\"]) textarea::placeholder {\n  opacity: 1;\n  color: var(--accessible-muted) !important;\n}\n\n/* Approved notes high-contrast labels and count badge. Scope the text token to\n * notes so filled controls in chat and API keep their on-accent text. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) {\n  --accent-text: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) .group-count {\n  background: var(--accessible-raised);\n  color: var(--accessible-text);\n  border: 1px solid var(--accessible-line);\n}\n\n/* Approved customization high-contrast palette; artwork and hue pickers keep\n * their own colors. These tokens apply identically in green and blue themes. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) {\n  --surface: var(--accessible-panel) !important;\n  --raised: var(--accessible-surface);\n  --input: var(--accessible-panel);\n  --accent-text: var(--accessible-blue) !important;\n  --selected: var(--accessible-raised);\n  --selected-line: var(--accessible-line);\n  --primary: var(--accessible-blue);\n  --primary-hover: var(--accessible-blue);\n  --primary-text: var(--accessible-on-accent);\n  --secondary: var(--accessible-surface);\n  --disabled: var(--accessible-surface);\n  --disabled-text: var(--accessible-muted);\n  --panel-wash: var(--accessible-panel);\n  --range-track: var(--accessible-line);\n  --range-thumb-edge: var(--accessible-line);\n  --shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .segmented:not(.preview-mode) button[aria-pressed=\"true\"] {\n  box-shadow: inset 0 0 0 1px var(--accessible-line);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option[aria-pressed=\"true\"] {\n  border: 2px solid var(--accessible-blue);\n  box-shadow: none;\n}\n\n/* Decorative containers stay quiet; inputs and selected choices retain contrast. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .stage,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .color-editor,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .manual-controls,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .source-switch,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .pet-card:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button:not([aria-pressed=\"true\"]) {\n  border-color: var(--accessible-divider);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button[aria-pressed=\"true\"] {\n  border-color: var(--accessible-blue);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .toast {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) button:disabled {\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-surface) !important;\n  opacity: 1;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .primary-button {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host {\n  color-scheme: light; --detail-ink: #252b34; --detail-muted: #555e6a; --detail-subtle: #505965; --detail-line: rgba(69,84,103,.10); --detail-blue: #356bbf; --detail-warning: #b84b0f; --detail-count: rgba(73,125,202,.10); --detail-count-ink: #446caa;\n  --detail-surface: rgba(244,249,255,.94);\n  --detail-bg: radial-gradient(circle at 13% -12%,rgba(255,255,255,.65),transparent 35%), radial-gradient(circle at 104% 108%,rgba(116,178,241,.18),transparent 35%), linear-gradient(145deg,rgba(255,255,255,.52),rgba(243,248,255,.17)), var(--detail-surface);\n  --detail-solid-bg: linear-gradient(145deg,#ffffff,#f7fbff 48%,#edf4ff);\n  --detail-edge: rgba(255,255,255,.68);\n  --detail-bevel: inset 0 1px 0 rgba(255,255,255,.94), inset 0 -1px 3px rgba(126,160,197,.18);\n}\n:host([data-resolved-appearance=\"dark\"]) {\n  color-scheme: dark; --detail-ink: #f5f7fa; --detail-muted: #c5d1df; --detail-subtle: #c5d1df; --detail-line: rgba(197,209,223,.12); --detail-blue: #aac9fb; --detail-warning: #ffad6b; --detail-count: rgba(154,194,252,.10); --detail-count-ink: #b8d1f3;\n  --detail-surface: rgba(26,34,45,.96);\n  --detail-bg: radial-gradient(circle at 13% -12%,rgba(255,255,255,.04),transparent 36%), radial-gradient(circle at 104% 108%,rgba(83,145,217,.12),transparent 36%), linear-gradient(145deg,rgba(255,255,255,.12),rgba(255,255,255,.035)), var(--detail-surface);\n  --detail-solid-bg: linear-gradient(145deg,#253343,#1f2c3b 48%,#182432);\n  --detail-edge: rgba(175,207,245,.24);\n  --detail-bevel: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 3px rgba(129,169,216,.12);\n}\n* { box-sizing: border-box; }\n:host, .app-body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }\n.app-body { font-family: -apple-system,BlinkMacSystemFont,\"SF Pro Display\",\"PingFang SC\",sans-serif; -webkit-font-smoothing: antialiased; color: var(--detail-ink); }\n#details-panel { width: 100%; height: 100%; margin: 0; overflow-y: auto; overflow-x: hidden; padding: 16px 18px 13px; border: 1px solid var(--detail-edge); border-radius: 16px; background: var(--detail-bg); box-shadow: var(--detail-bevel); backdrop-filter: blur(24px) saturate(175%) contrast(1.02); -webkit-backdrop-filter: blur(24px) saturate(175%) contrast(1.02); }\n.panel-header { display: flex; align-items: center; gap: 8px; min-height: 24px; }\nh1 { margin: 0; font-size: 14px; font-weight: 650; line-height: 24px; display: flex; align-items: center; gap: 8px; white-space: nowrap; }\nh1:focus { outline: 0; }\n.title-product { font-size: 10px; font-weight: 600; letter-spacing: .04em; color: var(--detail-subtle); }\n.panel-tools { display: flex; align-items: center; gap: 4px; margin-left: auto; }\nbutton { appearance: none; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }\nbutton:focus-visible { outline: 2px solid var(--detail-blue); outline-offset: 2px; border-radius: 4px; }\n#details-close { width: 24px; height: 24px; border-radius: 7px; font-size: 18px; color: var(--detail-subtle); line-height: 20px; }\n#details-close:hover { background: rgba(88,118,159,.08); }\n#details-back { font-size: 11px; line-height: 18px; font-weight: 500; color: var(--detail-blue); padding: 3px 4px; }\n#details-read-all { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 99px; font-size: 10px; line-height: 18px; color: var(--detail-muted); background: color-mix(in srgb, var(--detail-muted) 8%, transparent); white-space: nowrap; }\n#details-read-all svg { width: 14px; height: 14px; flex: none; }\n#details-read-all:hover { background: color-mix(in srgb, var(--detail-muted) 13%, transparent); }\n:host([data-color-mode=\"accessible\"]) #details-read-all { background: color-mix(in srgb, var(--accessible-muted) 8%, var(--accessible-surface)); }\n:host([data-color-mode=\"accessible\"]) #details-read-all:hover { background: color-mix(in srgb, var(--accessible-muted) 13%, var(--accessible-surface)); }\n#details-read-all:disabled { opacity: .6; cursor: default; }\n[hidden] { display: none !important; }\n.activity-count { min-width: 21px; height: 21px; padding: 0 5px; display: inline-flex; justify-content: center; align-items: center; background: var(--detail-count); color: var(--detail-count-ink); border: 0; border-radius: 7px; font-size: 11px; font-weight: 600; line-height: 12px; }\n.empty-state { margin: 0; padding: 18px 0; text-align: center; color: var(--detail-muted); font-size: 11px; line-height: 18px; }\n.activity-list { margin: 8px 0 0; padding: 0; list-style: none; }\n.activity-list li { position: relative; }\n.activity-list li + li::before { content: \"\"; position: absolute; left: 39px; right: 0; top: 0; height: 1px; background: var(--detail-line); }\n.activity-item { display: flex; align-items: center; gap: 11px; width: 100%; text-align: left; padding: 8px 0; }\n.activity-item:hover .activity-copy b { color: var(--detail-blue); }\n.activity-icon { flex: none; width: 28px; height: 28px; display: flex; justify-content: center; align-items: center; background: rgba(70,123,208,.07); color: var(--detail-blue); border-radius: 9px; }\n.activity-icon svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }\n.activity-copy { min-width: 0; display: block; }\n.activity-copy b { display: block; font-size: 12px; font-weight: 600; line-height: 18px; overflow-wrap: anywhere; }\n.activity-copy small { display: block; font-size: 10px; line-height: 14px; color: var(--detail-subtle); }\n.unread-marker { width: 5px; height: 5px; background: var(--detail-blue); border-radius: 50%; margin-left: auto; flex: none; }\n.panel-note { margin: 8px 0 0; padding-top: 8px; border-top: 1px solid var(--detail-line); color: var(--detail-subtle); font-size: 9px; line-height: 14px; }\n.trend-tabs { display: flex; gap: 2px; margin-left: auto; }\n.trend-tabs button { padding: 3px 8px; font-size: 11px; line-height: 16px; border-radius: 99px; color: var(--detail-subtle); }\n.trend-tabs button[aria-pressed=\"true\"] { background: var(--detail-count); color: var(--detail-blue); }\n.trend-stats { display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; margin-top: 18px; align-items: end; }\n.trend-stats p { margin: 0; display: flex; flex-direction: column; gap: 4px; }\n.trend-stats strong { font-size: 32px; line-height: 34px; font-weight: 700; letter-spacing: -.055em; font-variant-numeric: tabular-nums; }\n.trend-stats .time-value { font-size: 24px; line-height: 30px; }\n.trend-stats p span { color: var(--detail-subtle); font-size: 11px; line-height: 16px; font-weight: 500; }\n.trend-pace { padding-bottom: 3px; font-size: 11px; line-height: 16px; font-weight: 500; color: var(--detail-subtle); white-space: nowrap; }\n.trend-pace.balanced { color: var(--detail-blue); }\n.trend-pace.fast { color: var(--detail-warning); }\n.chart-meta { margin-top: 17px; display: flex; justify-content: space-between; align-items: center; gap: 6px 8px; flex-wrap: wrap; }\n.chart-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 9px; line-height: 14px; color: var(--detail-subtle); }\n.chart-legend span { display: flex; align-items: center; gap: 4px; }\n.chart-legend i { width: 12px; height: 2px; background: var(--detail-blue); }\n.chart-legend .time-line { height: 0; border-top: 1px dashed var(--detail-subtle); background: none; opacity: .3; }\n.chart-legend .unrecorded-line { height: 0; border-top: 1.5px dashed var(--detail-blue); background: none; opacity: .7; }\n.chart-updated { font-size: 11px; line-height: 18px; color: var(--detail-subtle); font-weight: 500; }\n.trend-chart { display: block; width: 100%; height: auto; margin-top: 4px; overflow: visible; }\n.trend-chart text { font-size: 10px; fill: var(--detail-subtle); }\n.trend-chart .axis { stroke: var(--detail-line); fill: none; stroke-width: 1; }\n.trend-chart .observed-area { fill: var(--detail-count); }\n.trend-chart .observed-line { fill: none; stroke: var(--detail-blue); stroke-width: 2; }\n.trend-chart .point { fill: var(--detail-blue); }\n.trend-chart .unrecorded-line { fill: none; stroke: var(--detail-blue); stroke-width: 1.5; stroke-dasharray: 4 3; opacity: .7; }\n.trend-chart .time-path { fill: none; stroke: var(--detail-subtle); stroke-width: 1; stroke-dasharray: 2 4; opacity: .3; }\n.trend-chart .now { stroke: var(--detail-line); stroke-width: 1; }\n.forecast-note { display: grid; grid-template-columns: 20px minmax(0,1fr) auto; gap: 8px; margin-top: 12px; padding: 10px; background: rgba(83,124,179,.055); border-radius: 7px; align-items: center; }\n.forecast-symbol { font-size: 16px; line-height: 20px; }\n.forecast-copy b { display: block; font-size: 11px; line-height: 17px; font-weight: 600; }\n.forecast-copy p { margin: 3px 0 0; font-size: 11px; line-height: 16px; color: var(--detail-subtle); }\n.forecast-badge { font-size: 11px; line-height: 17px; font-weight: 500; color: var(--detail-subtle); }\n.panel-bottom { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--detail-line); display: flex; justify-content: space-between; gap: 10px; font-size: 11px; line-height: 16px; color: var(--detail-subtle); }\n.panel-bottom p { margin: 0; }\n.panel-bottom b { display: block; margin-top: 3px; color: var(--detail-ink); font-size: 11px; font-weight: 500; }\n.reset-link { padding: 0; font-size: 11px; }\n.reset-link b { display: inline; margin: 0; }\n.reset-chevron { margin-left: 4px; font-size: 12px; opacity: .7; }\n.reset-link .expiry { display: block; font-size: 11px; line-height: 16px; margin-top: 3px; }\n.reset-summary { margin: 15px 0 0; text-align: center; font-size: 11px; line-height: 18px; color: var(--detail-subtle); }\n.reset-summary strong { display: inline; margin: 0 3px; font-size: 28px; line-height: 30px; letter-spacing: -.04em; color: var(--detail-ink); }\n.reset-summary .positive-count, .reset-link .positive-count { color: var(--detail-blue); }\n.reset-summary small { display: block; margin-top: 6px; font-size: 11px; line-height: 16px; }\n.opportunity-list { margin: 13px 0 0; padding: 0; list-style: none; }\n.opportunity-list li { display: grid; grid-template-columns: 40px minmax(0,1fr) auto; align-items: center; gap: 10px; min-height: 38px; border-bottom: 1px solid var(--detail-line); font-size: 11px; line-height: 16px; }\n.opportunity-list li:last-child { border-bottom: 0; }\n.opportunity-list .table-head { min-height: 24px; font-size: 11px; font-weight: 500; color: var(--detail-subtle); }\n.opportunity-list .opportunity-status { font-size: 11px; font-weight: 500; color: var(--detail-subtle); white-space: nowrap; }\n.opportunity-history { margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--detail-line); font-size: 11px; line-height: 16px; color: var(--detail-subtle); }\n.opportunity-history summary { cursor: pointer; }\n.opportunity-history li { min-height: 32px; font-size: 11px; }\n.balance-summary { margin: 20px 0 8px; text-align: left; }\n.balance-summary .balance-caption { margin: 0 0 5px; color: var(--detail-subtle); font-size: 10px; line-height: 15px; }\n.balance-value { display: flex; align-items: baseline; flex-wrap: wrap; font-size: 32px; line-height: 38px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -.04em; }\n.balance-whole { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }\n.balance-decimal { font-size: 20px; line-height: 24px; font-weight: 600; color: var(--detail-subtle); }\n.balance-state { display: block; font-size: 20px; line-height: 28px; font-weight: 600; color: var(--detail-ink); }\n.balance-status { margin: 7px 0 0; font-size: 10px; line-height: 15px; color: var(--detail-subtle); }\n.balance-status.blocked { color: var(--detail-warning); }\n:host([data-color-mode=\"accessible\"]) { --detail-ink: var(--accessible-text); --detail-muted: var(--accessible-muted); --detail-subtle: var(--accessible-muted); --detail-blue: var(--accessible-blue); --detail-warning: var(--accessible-yellow); --detail-line: rgba(197,209,223,.12); --detail-count: rgba(143,201,255,.10); --detail-count-ink: var(--accessible-blue); }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) { --detail-line: rgba(69,84,103,.10); --detail-count: rgba(7,86,155,.08); }\n:host([data-color-mode=\"accessible\"]) #details-panel { border-color: rgba(197,209,223,.16); background: linear-gradient(145deg,#182432,#141f2a 48%,#101820); box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) #details-panel { border-color: rgba(69,84,103,.14); background: linear-gradient(145deg,#fff,#f7fbff 48%,#eff5ff); }\n:host([data-color-mode=\"accessible\"]) .trend-pace.fast::before { content: \"!\"; width: 9px; height: 9px; margin-right: 3px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid currentColor; border-radius: 50%; font-size: 8px; vertical-align: 1px; }\n@media (prefers-reduced-transparency: reduce) { #details-panel { background: var(--detail-solid-bg); backdrop-filter: none; -webkit-backdrop-filter: none; } }\n@media (max-width: 340px) { #details-panel { padding: 14px 12px 11px; } .trend-stats { gap: 7px; } .trend-tabs button { padding: 3px 5px; } }\n#details-panel { -webkit-app-region: drag; }\n#details-panel :is(button, a, summary, input, textarea, select, [role=\"button\"]) { -webkit-app-region: no-drag; }\n.forecast-note.safe .forecast-copy b { color: var(--detail-blue); }\n.forecast-note.risk .forecast-copy b { color: var(--detail-warning); }\n\n/* Confirmed trend views and expiry reminders. */\n.chart-block{position:relative;display:flow-root}\n.chart-meta{flex-wrap:nowrap;min-height:18px}\n.chart-view-switch{display:flex;align-items:center;gap:14px}\n.chart-view-switch button{position:relative;display:flex;align-items:center;height:18px;padding:0;color:var(--detail-subtle);font-size:11px;line-height:18px;font-weight:500;white-space:nowrap}\n.chart-view-switch button[aria-selected=true]{color:var(--detail-blue)}\n.chart-view-switch button[aria-selected=true]::after{content:'';position:absolute;left:50%;bottom:-2px;width:12px;height:1.3px;transform:translateX(-50%);border-radius:1px;background:currentColor}\n.chart-view-switch button:hover{color:var(--detail-blue)}\n.chart-actions{display:flex;align-items:center;gap:7px;height:18px;white-space:nowrap}\n.chart-status{font-size:11px;line-height:18px;font-weight:500;color:var(--detail-subtle)}\n.chart-status:empty{display:none}\n.chart-help{position:relative;color:var(--detail-subtle)}\n.chart-help summary{display:flex;align-items:center;justify-content:center;width:18px;height:18px;list-style:none;cursor:pointer;font-size:12px}\n.chart-help summary::-webkit-details-marker{display:none}\n.chart-help summary:hover,.chart-help[open] summary{color:var(--detail-blue)}\n.chart-help summary:focus-visible{outline:1px solid var(--detail-blue);outline-offset:2px;border-radius:50%}\n.chart-help-body{position:absolute;right:0;top:23px;z-index:2;width:216px;padding:10px 12px;border:1px solid var(--detail-line);border-radius:8px;background:#f8fbff;box-shadow:0 5px 18px #00000012;white-space:normal;font-size:11px;line-height:1.5}\n:host([data-resolved-appearance=dark]) .chart-help-body{background:#1a222d}\n.chart-meanings{display:grid;grid-template-columns:70px 1fr;gap:6px 8px;margin:0}\n.chart-meanings dt{color:var(--detail-ink);font-weight:500;white-space:nowrap}\n.chart-meanings dd{margin:0;white-space:nowrap}\n.chart-help-foot{margin:8px 0 0;font-size:11px;color:var(--detail-subtle)}\n.trend-chart .unrecorded-line{stroke-linecap:round;stroke-linejoin:round;stroke-width:1.35;stroke-dasharray:3 3.5}\n.trend-chart .time-path{stroke-linecap:round}\n.trend-chart .point{opacity:0}\n.trend-chart .point.endpoint,.trend-chart .point:hover{opacity:1}\n.daily-chart .axis{stroke-opacity:.6;stroke-width:.7}\n.daily-chart .daily-line{fill:none;stroke:var(--detail-blue);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}\n.daily-chart .daily-line.partial{stroke-dasharray:3 3.5;opacity:.55}\n.daily-chart .daily-point{fill:var(--detail-surface);stroke:var(--detail-blue);stroke-width:1.3}\n.daily-chart .daily-point.latest{fill:var(--detail-blue)}\n.daily-chart .daily-value{fill:var(--detail-ink);font-size:10px;font-weight:500;font-variant-numeric:tabular-nums}\n.daily-chart .daily-value.latest{fill:var(--detail-blue)}\n.daily-chart .daily-secondary{font-size:9px;font-weight:500;fill:var(--detail-subtle)}\n.daily-chart .daily-empty{font-size:9px;fill:var(--detail-subtle)}\n:host([data-color-mode=accessible]) .daily-chart .daily-line.partial{opacity:.8}\n.reset-event-guide{fill:none;stroke:var(--detail-warning);stroke-width:.65;stroke-dasharray:1.5 3;opacity:.25}\n.reset-markers{position:absolute;inset:0;pointer-events:none}\n.reset-event{position:absolute;top:7px;width:24px;height:24px;transform:translateX(-50%)}\n.reset-event-trigger{position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;list-style:none;cursor:pointer;color:var(--detail-warning);pointer-events:auto;border-radius:50%}\n.reset-event-trigger::-webkit-details-marker{display:none}\n.reset-event-trigger svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}\n.reset-event-trigger:hover,.reset-event[open] .reset-event-trigger{background:rgba(167,124,57,.09)}\n.reset-event-trigger:focus-visible{outline:1px solid currentColor;outline-offset:1px}\n.reset-event-count{position:absolute;right:0;top:0;font-size:9px;line-height:11px;background:var(--detail-surface);padding:0 1px}\n.reset-event-popup{position:absolute;top:27px;z-index:3;width:182px;max-height:180px;overflow-y:auto;padding:9px 11px;pointer-events:auto;background:#f8fbff;border:1px solid var(--detail-line);border-radius:8px;box-shadow:0 5px 18px #00000012;color:var(--detail-subtle);font-size:11px;line-height:16px}\n:host([data-resolved-appearance=dark]) .reset-event-popup{background:#1a222d}\n.reset-event-heading{display:block;margin-bottom:3px;font-size:11px;color:var(--detail-ink);font-weight:600}\n.reset-event-time{display:block;font-variant-numeric:tabular-nums}\n.reset-event-balance{display:flex;justify-content:space-between;align-items:baseline;margin-top:5px}\n.reset-event-balance b{font-size:12px;color:var(--detail-ink);font-weight:600}\n.reset-event-popup small{display:block;margin-top:3px;font-size:11px}\n\n/* ZCode source controls stay in the content area; Codex retains its period tabs. */\n#details-panel[data-source=\"zcode\"] .panel-tools { flex: none; }\n.zcode-bucket-selector { min-width: 0; margin-top: 13px; }\n.zcode-plan-heading { display: flex; align-items: center; gap: 7px; margin: 0 0 8px; color: var(--detail-muted); font-size: 12px; line-height: 18px; font-weight: 600; }\n.zcode-plan-scope { flex: none; padding: 1px 6px; border-radius: 5px; color: var(--detail-blue); background: var(--detail-count); font-size: 10px; line-height: 16px; font-weight: 500; }\n.zcode-bucket-grid { display: flex; gap: 6px; max-width: 100%; padding: 2px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; }\n.zcode-bucket-button { flex: none; min-width: 0; max-width: 100%; box-sizing: border-box; overflow: hidden; text-overflow: ellipsis; min-height: 32px; padding: 6px 10px; border: 1px solid var(--detail-line); border-radius: 7px; font-size: 12px; line-height: 17px; color: var(--detail-muted); white-space: nowrap; }\n.zcode-bucket-button:hover { background: var(--detail-count); }\n.zcode-bucket-button[aria-pressed=\"true\"] { color: var(--detail-blue); background: var(--detail-count); border-color: color-mix(in srgb,var(--detail-blue) 45%,transparent); font-weight: 650; }\n.zcode-bucket-selector.has-shared-plan { display: flex; align-items: center; justify-content: space-between; gap: 10px; }\n.has-shared-plan .zcode-plan-heading { flex: none; margin: 0; font-size: 11px; }\n.has-shared-plan .zcode-bucket-grid { flex: 0 1 auto; min-width: 0; gap: 2px; padding: 3px; border-radius: 9px; background: var(--detail-count); scrollbar-width: none; }\n.has-shared-plan .zcode-bucket-button { min-height: 28px; padding: 4px 9px; border-color: transparent; font-size: 11px; line-height: 17px; }\n.has-shared-plan .zcode-bucket-button[aria-pressed=\"true\"] { background: var(--detail-surface); border-color: var(--detail-line); box-shadow: 0 1px 3px rgba(26,45,73,.06); }\n.zcode-stats { grid-template-columns: 1fr 1.3fr auto; gap: 8px; }\n.zcode-stats.no-deadline { grid-template-columns: 1fr auto; }\n.zcode-stats .zcode-countdown { font-size: 18px; line-height: 30px; letter-spacing: -.02em; white-space: nowrap; }\n.zcode-cycle-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; min-width: 0; }\n.zcode-usage-note { color: var(--detail-subtle); font-size: 10px; line-height: 16px; white-space: nowrap; }\n.zcode-usage-note::before { content: '·'; margin-right: 6px; color: var(--detail-muted); }\n#details-panel[data-source=\"zcode\"] .forecast-badge { white-space: normal; max-width: 55px; text-align: center; }\n#details-panel[data-source=\"zcode\"] .forecast-copy { min-width: 0; }\n#details-panel[data-source=\"zcode\"] .chart-block > .empty-state { min-height: 130px; display: grid; place-content: center; }\n#details-panel[data-source=\"zcode\"] .panel-bottom { align-items: baseline; gap: 7px; }\n#details-panel[data-source=\"zcode\"] .panel-bottom p { display: flex; gap: 5px; align-items: baseline; min-width: 0; white-space: nowrap; }\n#details-panel[data-source=\"zcode\"] .panel-bottom b { display: inline; margin: 0; }\n#details-panel[data-source=\"zcode\"] .panel-bottom .reset-link { flex: none; }\n#details-panel[data-source=\"zcode\"] .trend-pace.fast { color: var(--detail-warning); }\n#details-panel[data-source=\"zcode\"] .trend-pace.balanced { color: var(--detail-blue); }\n#details-panel[data-source=\"zcode\"] .trend-pace.slow { color: #287b50; }\n#details-panel[data-source=\"zcode\"] .trend-pace.unknown { color: var(--detail-subtle); }\n:host([data-resolved-appearance=\"dark\"]) #details-panel[data-source=\"zcode\"] .trend-pace.slow { color: #87cba2; }\n.zcode-quota-group { margin-top: 14px; }\n.zcode-quota-group-title { display: flex; align-items: center; gap: 7px; margin: 0 0 8px; color: var(--detail-muted); font-size: 12px; line-height: 18px; font-weight: 600; overflow-wrap: anywhere; }\n.zcode-quota-list { display: grid; gap: 10px; list-style: none; padding: 0; margin: 0; }\n.zcode-quota-bucket { border: 1px solid var(--detail-line); border-radius: 12px; overflow: hidden; background: color-mix(in srgb,var(--detail-blue) 4%,transparent); }\n.zcode-quota-row { display: block; width: 100%; padding: 12px 13px 11px; text-align: left; }\n.zcode-quota-row:hover,.zcode-quota-row:focus-visible { border-radius: inherit; background: linear-gradient(135deg,rgba(255,255,255,.94),rgba(236,239,244,.72)); box-shadow: inset 0 1px 0 rgba(255,255,255,.95); }\n.zcode-quota-bucket:has(>.zcode-quota-row:hover),.zcode-quota-bucket:has(>.zcode-quota-row:focus-visible) { border-color: rgba(77,91,111,.40); box-shadow: 0 3px 10px rgba(38,48,63,.09); }\n:host([data-resolved-appearance=\"dark\"]) .zcode-quota-row:hover,:host([data-resolved-appearance=\"dark\"]) .zcode-quota-row:focus-visible { background: linear-gradient(135deg,rgba(224,231,241,.14),rgba(182,194,212,.08)); box-shadow: inset 0 1px 0 rgba(255,255,255,.12); }\n:host([data-resolved-appearance=\"dark\"]) .zcode-quota-bucket:has(>.zcode-quota-row:hover),:host([data-resolved-appearance=\"dark\"]) .zcode-quota-bucket:has(>.zcode-quota-row:focus-visible) { border-color: rgba(203,216,234,.38); box-shadow: 0 3px 10px rgba(0,0,0,.14); }\n:host([data-color-mode=\"accessible\"]) .zcode-quota-row:hover,:host([data-color-mode=\"accessible\"]) .zcode-quota-row:focus-visible { background: var(--detail-count); box-shadow: inset 0 0 0 1px var(--detail-blue); }\n.zcode-quota-heading { display: flex; align-items: center; gap: 7px; font-size: 12px; line-height: 18px; }\n.zcode-quota-heading b { min-width: 0; overflow-wrap: anywhere; font-weight: 600; }\n.zcode-quota-heading strong { margin-left: auto; flex: none; font-size: 28px; line-height: 34px; letter-spacing: -.04em; color: var(--detail-blue); font-variant-numeric: tabular-nums; }\n.zcode-quota-heading .reset-chevron { flex: none; margin-left: 2px; color: var(--detail-subtle); opacity: .55; }\n.zcode-quota-progress { display: block; height: 4px; margin: 9px 0 8px; border-radius: 3px; background: var(--detail-count); overflow: hidden; }\n.zcode-quota-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--detail-blue); opacity: .72; }\n.zcode-quota-row-deadline { display: flex; align-items: center; gap: 5px; margin-top: 8px; color: var(--detail-subtle); font-size: 10px; line-height: 16px; font-variant-numeric: tabular-nums; }\n.zcode-quota-row-deadline svg { flex: none; width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; opacity: .75; }\n.zcode-quota-values { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 2px 8px; color: var(--detail-subtle); font-size: 11px; line-height: 17px; font-variant-numeric: tabular-nums; }\n.zcode-quota-values > span { white-space: nowrap; }\n.zcode-quota-values > span:first-child { color: var(--detail-ink); font-weight: 500; }\n.zcode-quota-values > span:last-child { font-size: 10px; }\n.chart-help-body ul { margin: 0; padding-left: 16px; }\n.chart-help-body li + li { margin-top: 5px; }\n.reset-unavailable { display: flex; align-items: center; gap: 10px; padding: 14px; margin-top: 14px; border: 1px solid var(--detail-line); border-radius: 12px; background: var(--detail-count); }\n.reset-unavailable-icon { flex: none; width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.3; color: var(--detail-muted); }\n.reset-unavailable-copy { min-width: 0; }\n.reset-unavailable-title { display: block; font-size: 12px; font-weight: 600; line-height: 18px; }\n.reset-unavailable-description { margin: 4px 0 0; color: var(--detail-muted); font-size: 11px; line-height: 18px; }\n.opportunity-history-note { margin: 8px 0 0; color: var(--detail-muted); font-size: 11px; line-height: 18px; }\n\n/* 暮光紫只替换界面色板；宠物、额度语义色与色弱配色保持各自的规则。 */\n:host([data-ui-theme=purple][data-color-mode=standard]) {\n  --theme-surface:#fff; --theme-text:#292533; --theme-muted:#7a7285; --theme-line:#e7e1ed;\n  --surface:var(--theme-surface); --panel:var(--theme-surface); --input:var(--theme-surface);\n  --text:var(--theme-text); --muted:var(--theme-muted); --line:var(--theme-line);\n  --bg:#f6f3f9; --raised:#f5f1f8; --accent:#8065a5; --accent-text:#6b518e;\n  --selected:#eee8f7; --selected-line:#d5c8e7; --primary:#eae3f4; --primary-hover:#dfd4ee; --primary-text:#65507f;\n  --secondary:#f3eff7; --disabled:#efecf3; --disabled-text:#9b94a5; --stripe:var(--accent); --completed-fill:#8065a5;\n  --user:var(--selected); --hover:var(--selected); --control:#eee8f4; --control-edge:#cec1df55; --control-hover:#e3d9ef;\n  --control-selected:#fff; --control-selected-edge:#bda8d44d; --nav-active:#ffffff8f;\n  --panel-edge:#e5ddeb; --panel-wash:linear-gradient(180deg,#eee7f7 0,#faf7fd 64px,var(--surface) 130px);\n  --wash:var(--panel-wash); --ui-accent:var(--accent-text); --ui-text:var(--text); --ui-muted:var(--muted);\n  --canvas:radial-gradient(ellipse at 0 16%,#e8dcf5 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#f4e7f2 0,transparent 62%),#f2eef8;\n  --about-wash:radial-gradient(ellipse at 0 16%,#e8dcf5 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#f4e7f2 0,transparent 62%);\n  --title-wash:linear-gradient(110deg,#8065a5 15%,#a18abd 50%,#a478a3 88%);\n  --beam-a:#a68bcd; --beam-b:#c5ace9; --beam-c:#e3d7f3;\n  --detail-blue:var(--accent-text); --detail-count:#8065a51a; --detail-count-ink:var(--accent-text);\n  --detail-surface:#f8f5fdf0; --detail-solid-bg:linear-gradient(145deg,#fff,#faf7fd 48%,#f0e9f8);\n  --detail-bg:var(--detail-solid-bg); --detail-line:var(--theme-line); --detail-edge:#ffffffad;\n  --range-track:#ece5f4; --range-thumb-edge:#d4c5e4;\n}\n:host([data-ui-theme=purple][data-color-mode=standard]:is([data-notes-appearance=dark],[data-theme=dark],[data-appearance=dark]:not([data-notes-appearance=light]):not([data-theme=light])),[data-resolved-appearance=dark]) {\n  color-scheme:dark;\n  --theme-surface:#25222e; --theme-text:#f3eff8; --theme-muted:#b6adbf; --theme-line:#494150;\n  --bg:#1c1923; --raised:#302a3b; --accent:#c8b5e3; --accent-text:#dfd0f2;\n  --selected:#473a57; --selected-line:#7d6894; --primary:#58466c; --primary-hover:#68527e; --primary-text:#f4eaff;\n  --secondary:#342e40; --disabled:#37313f; --disabled-text:#9b91a7;\n  --control:#3b3248; --control-edge:#9b82b635; --control-hover:#4b3e59;\n  --control-selected:#68527e; --control-selected-edge:#b79bce4d; --nav-active:#ffffff0d;\n  --panel-edge:#494150; --panel-wash:linear-gradient(180deg,#3b3048 0,#2e2839 52px,var(--surface) 130px);\n  --canvas:radial-gradient(ellipse at 0 16%,#3b304e 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#473142 0,transparent 62%),#25222e;\n  --about-wash:radial-gradient(ellipse at 0 16%,#3b304e 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#473142 0,transparent 62%);\n  --sheet:#25222e25; --module:#302a3bc9; --module-edge:#9382a53d; --module-line:#9382a545;\n  --title-wash:linear-gradient(110deg,#c8b5e3 15%,#d7c6eb 50%,#deb9d9 88%);\n  --detail-count:#c8b5e31a; --detail-surface:#292330f0; --detail-solid-bg:linear-gradient(145deg,#30293a,#292330 48%,#25202e);\n  --detail-ink:var(--text); --detail-muted:var(--muted); --detail-subtle:var(--muted); --range-thumb-edge:#a88dbf;\n}\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.primary:not(.delete-confirm):not(.danger),.send-button,.primary-button,.consent-primary):enabled { background:var(--primary); color:var(--primary-text); border-color:transparent; }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.primary:not(.delete-confirm):not(.danger),.send-button,.primary-button,.consent-primary):hover:enabled { background:var(--primary-hover); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.primary:not(.delete-confirm):not(.danger),.send-button,.primary-button,.consent-primary):disabled { background:var(--disabled); color:var(--disabled-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.tabs .active,.filter-trigger[aria-expanded=true],.search-toggle[aria-expanded=true],.filter-popover button[aria-current=true],.move-option:has(input:checked)) { background:var(--selected); border-color:var(--selected-line); color:var(--accent-text); box-shadow:none; }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.note-identity,.reminder-label,.reminder-count,.note-status.is-open,.category-badge,.category-add,.filter-popover .view-check,.filter-popover .manage-entry,.move-option .current-label,.query-status[data-connected=true],.pin-button[aria-pressed=true],.favorite-button[aria-pressed=true],.note-tools .pinned-icon) { color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.note-status.is-open,.toast,.category-badge,.timing-shortcuts button) { background:var(--selected); color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.note-status.is-open::before,.note-identity i) { background:var(--accent); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.check.done,.check.done::before) { background:var(--completed-fill); border-color:var(--completed-fill); color:#fff; }\n:host([data-ui-theme=purple][data-color-mode=standard]) .check.done { background:transparent; }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(input[type=checkbox],input[type=radio]) { accent-color:var(--accent); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.panel,.note-toolbar,.reminder-card) { background:var(--panel-wash); border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .app-body[data-mode=note] { --surface:var(--theme-surface); --text:var(--theme-text); --muted:var(--theme-muted); --line:var(--theme-line); --stripe:var(--accent); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.desktop-note,.filter-popover,dialog) { background:var(--surface); border-color:var(--line); color:var(--text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.tabs,.search-box,.quick-add,.group-count) { background:var(--raised); border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.record,.section-heading,.category-fixed,.category-row,.row-actions,.reminder-card .secondary) { border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.secondary,.reminder-card .secondary,.row-actions button,.category-dialog .secondary) { background:var(--secondary); color:var(--text); border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.filter-popover button,.category-fixed,.move-option,.category-name,.delete-copy) { color:var(--text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.menu-label,.view-count,.category-count,.fixed-meta,.note-category,.quick-category,.current-label,.move-note-title,.delete-detail,.icon-button,.filter-trigger,.tabs button) { color:var(--muted); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .tabs .active { color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.filter-popover button:hover,.move-option:hover,.category-row .icon-button:hover,.collapse-button:hover,.compact-actions .actions-list button:hover,.quick-add .quick-category-picker:hover,.quick-option:hover,.timing-shortcuts button:hover) { background:var(--hover); color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .note-meta-left .note-category { background:var(--raised); border-color:var(--line); color:var(--muted); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .menu-divider { background:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.category-rename,.field input,.field select,.field textarea,.category-form input) { background:var(--input); border-color:var(--selected-line); color:var(--text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) #progress-text .completed-count { color:var(--accent-text); }\n\n/* The compact timer needs stronger functional text than decorative captions. */\n:host([data-ui-window=pomodoro][data-ui-theme=purple][data-color-mode=standard]){--muted:#61596c}\n:host([data-ui-window=pomodoro][data-ui-theme=purple][data-color-mode=standard][data-appearance=dark]){--muted:#c5bbd0}\n"}, "workbuddy": {"html": "<div id=\"quota-beam\"><section id=\"quota-label\" data-size=\"compact\" data-expanded=\"false\" data-severity=\"normal\" data-has-items=\"true\" data-item-count=\"1\">\n  <button id=\"toggle\" type=\"button\" aria-expanded=\"false\"><span id=\"summary\"><span class=\"summary-period\"><span class=\"source-icon\" role=\"img\" aria-label=\"WorkBuddy\" title=\"WorkBuddy\"><img src=\"../assets/product-ui-1.0.5/integrations/workbuddy.png\" alt=\"\" aria-hidden=\"true\"></span><span id=\"period\" class=\"summary-period-label\">积分</span></span><strong id=\"total\" class=\"summary-value\">—</strong></span></button>\n  <div id=\"details\" hidden>\n    <button id=\"expanded-header\" class=\"v20-header\" type=\"button\" aria-label=\"收起 WorkBuddy 积分卡片\" aria-expanded=\"true\"><span class=\"v20-brand\"><b>WorkBuddy</b><span id=\"plan\" class=\"period-pill\">积分</span></span><span class=\"v20-header-tools\"><span id=\"balance-caption\" class=\"v20-caption\" role=\"status\" aria-live=\"polite\">剩余积分</span><span id=\"collapse\" class=\"v20-collapse\" aria-hidden=\"true\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M3 10.5L8 5.5L13 10.5\"></path></svg></span></span></button>\n    <div id=\"metrics\">\n      <section class=\"v20-period\"><div id=\"metric-label\" class=\"v20-cell-label\" hidden></div><div id=\"value-row\" class=\"v20-value-row\"><strong id=\"expanded-total\" class=\"v20-value\">—</strong><span id=\"balance-state\" class=\"v20-pace\" role=\"status\" aria-live=\"polite\">积分</span></div></section>\n      <section id=\"limit-cell\" class=\"v20-period\" hidden><div id=\"limit-label\" class=\"v20-cell-label\">额度上限</div><div id=\"limit-row\" class=\"v20-value-row\"><strong id=\"limit-value\" class=\"v20-value\">—</strong></div></section>\n    </div>\n    <p id=\"dates\" class=\"v20-reset\"><span id=\"refresh-date\" tabindex=\"0\"></span><span id=\"expiry\" tabindex=\"0\"></span></p>\n    <div id=\"auxiliary\" class=\"v20-auxiliary\">\n      <div id=\"balances\" class=\"v20-shared\"><span id=\"basic-item\"><span id=\"basic-label\">基础</span> <b id=\"basic\">—</b></span><span id=\"reward-item\"><span id=\"reward-label\">奖励</span> <b id=\"reward\">—</b></span><span id=\"purchased-item\">购买 <b id=\"purchased\">—</b></span></div>\n      <nav id=\"links\" class=\"v20-links\" aria-label=\"WorkBuddy 积分操作\"><div class=\"v20-activity\"><button id=\"tasks\" type=\"button\"><span>进行中</span><b id=\"running-count\" class=\"v20-count\">—</b></button><button id=\"results\" class=\"v20-unread\" type=\"button\"><span>待查看</span><b id=\"unread-count\" class=\"v20-count\">—</b></button></div><button id=\"refresh\" type=\"button\" hidden>刷新</button><button id=\"trend\" class=\"v20-trend\" type=\"button\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M2 2V14H14M4 10L7 7L10 9L14 4\"></path></svg><span>趋势</span></button></nav>\n    </div>\n  </div>\n</section></div>", "css": ":host {\n  color-scheme: light dark;\n  background: transparent;\n  --quota-line: rgba(46, 57, 72, .12);\n  --quota-surface: rgba(244, 249, 255, .86);\n  --quota-muted: #555e6a;\n  --quota-subtle: #505965;\n  --quota-value-normal: #252b34;\n  --quota-low-text: rgb(133, 87, 17);\n  --quota-urgent-text: rgb(157, 48, 39);\n  --quota-low-progress: rgb(181, 126, 35);\n  --quota-urgent-progress: rgb(194, 76, 65);\n  --pace-warning: #b84b0f;\n  --quota-action-blue: #356bbf;\n}\n\n:host([data-appearance=\"system\"]) { color-scheme: light dark; }\n:host([data-appearance=\"light\"]) { color-scheme: light; }\n:host([data-appearance=\"dark\"]) {\n  color-scheme: dark;\n  --quota-line: rgba(255, 255, 255, .14);\n  --quota-surface: rgba(26, 34, 45, .82);\n  --quota-muted: #f5f7fa;\n  --quota-subtle: #e2e9f2;\n  --quota-value-normal: #f5f7fa;\n  --quota-low-text: rgb(255, 225, 171);\n  --quota-urgent-text: rgb(255, 222, 216);\n  --quota-low-progress: rgb(235, 182, 80);\n  --quota-urgent-progress: rgb(245, 124, 111);\n}\n\n@property --quota-beam-angle {\n  syntax: \"<angle>\";\n  initial-value: 0deg;\n  inherits: false;\n}\n\n@keyframes quotaBeamOrbit {\n  to { --quota-beam-angle: 1turn; }\n}\n\n:host, .app-body {\n  margin: 0;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  background: transparent;\n  user-select: none;\n}\n\n/* Only deliberate keyboard navigation paints focus. Keep enough specificity\n   to suppress the accessible theme's later !important native focus outline. */\n:host(:not([data-keyboard=\"true\"])) #quota-beam #quota-label:focus,\n:host(:not([data-keyboard=\"true\"])) #quota-beam #quota-label :focus {\n  outline: none !important;\n}\n\n.app-body {\n  font-family: -apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"PingFang SC\", sans-serif;\n  -webkit-font-smoothing: antialiased;\n}\n\n#quota-beam {\n  position: absolute;\n  inset: 0;\n  isolation: isolate;\n  overflow: hidden;\n  border-radius: 12px;\n}\n\n#quota-beam:has(#quota-label[data-size=\"compact\"][data-expanded=\"false\"]) {\n  border-radius: 13px;\n}\n#quota-beam:has(#quota-label[data-size=\"compact\"][data-expanded=\"false\"])::before {\n  inset: 2px;\n  border-radius: 11px;\n}\n#quota-beam:has(#quota-label[data-size=\"compact\"][data-expanded=\"false\"])::after {\n  inset: 1px;\n  border-radius: 12px;\n}\n#quota-beam:has(#quota-label[data-expanded=\"true\"]) { border-radius: 17px; }\n\n/* The orbit follows the visible face; the transparent gutter preserves formal dimensions. */\n#quota-beam::before,\n#quota-beam::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  z-index: 3;\n  padding: 1px;\n  border-radius: inherit;\n  pointer-events: none;\n  background: conic-gradient(\n    from var(--quota-beam-angle),\n    transparent 0deg,\n    transparent 222deg,\n    rgba(51, 224, 226, .1) 238deg,\n    #3fdbec 251deg,\n    #8fa7ff 261deg,\n    #ef93de 272deg,\n    #ffd18b 281deg,\n    rgba(72, 220, 255, .45) 291deg,\n    transparent 308deg,\n    transparent 360deg\n  );\n  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\n  -webkit-mask-composite: xor;\n  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\n  mask-composite: exclude;\n  opacity: .84;\n  animation: quotaBeamOrbit 4.5s linear infinite;\n}\n\n#quota-beam::after {\n  inset: 0;\n  z-index: 0;\n  padding: 3px;\n  filter: blur(4px);\n  opacity: .38;\n}\n\n:host([data-appearance]) #quota-beam:hover::after {\n  opacity: .76;\n}\n\n#quota-label {\n  position: absolute;\n  inset: 0;\n  z-index: 1;\n  box-sizing: border-box;\n  padding: 5px 8px;\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  overflow: hidden;\n  border: 1px solid rgba(255, 255, 255, .32);\n  border-radius: inherit;\n  background:\n    linear-gradient(145deg, rgba(255, 255, 255, .52), rgba(243, 248, 255, .17)),\n    var(--quota-surface);\n  box-shadow:\n    inset 0 1px 0 rgba(255, 255, 255, .60),\n    inset 0 -1px 3px rgba(126, 160, 197, .18);\n  backdrop-filter: blur(24px) saturate(175%) contrast(1.02);\n  -webkit-backdrop-filter: blur(24px) saturate(175%) contrast(1.02);\n  color: #23252a;\n  font-size: 11px;\n  font-weight: 550;\n  line-height: 14px;\n}\n\n#quota-label::before,\n#quota-label::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  z-index: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  background:\n    radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .88), transparent 35%),\n    radial-gradient(circle at 104% 108%, rgba(116, 178, 241, .22), transparent 35%),\n    linear-gradient(110deg, rgba(255, 255, 255, .18), transparent 46%, rgba(255, 255, 255, .12));\n}\n\n#quota-label::after {\n  inset: 1px;\n  border: 1px solid rgba(255, 255, 255, .14);\n  background: none;\n}\n\n#quota-label > * { position: relative; z-index: 1; }\n#status, #summary, #overflow, #quota-details p {\n  margin: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n#status { text-align: center; }\n#summary {\n  display: none;\n  width: 100%;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n.summary-period {\n  min-width: 0;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: var(--quota-muted);\n  font-size: 10px;\n  font-weight: 620;\n}\n.summary-badge {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  min-width: 25px;\n  height: 16px;\n  padding: 0 4px;\n  box-sizing: border-box;\n  border: 1px solid rgba(255, 255, 255, .36);\n  border-radius: 999px;\n  background: linear-gradient(180deg, rgba(225, 241, 255, .78), rgba(202, 226, 255, .56));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .48);\n  color: #376bbf;\n  font-size: 9px;\n  font-weight: 750;\n}\n.summary-period-label { overflow: hidden; text-overflow: ellipsis; }\n.summary-value {\n  flex: none;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-size: 15px;\n  font-variant-numeric: tabular-nums;\n  font-weight: 730;\n  letter-spacing: -.035em;\n}\n\n#compact-header { display: none; }\n.compact-product {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n#compact-product {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  color: #505864;\n  font-size: 9px;\n  font-weight: 720;\n  letter-spacing: .08em;\n  white-space: nowrap;\n}\n.period-pill {\n  flex: none;\n  padding: 1px 5px;\n  border: 1px solid rgba(112, 171, 238, .24);\n  border-radius: 999px;\n  background: linear-gradient(180deg, rgba(229, 242, 255, .68), rgba(204, 227, 252, .38));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .24);\n  color: #3f6fbf;\n  font-size: 8px;\n  font-weight: 690;\n  line-height: 11px;\n}\n.compact-collapse {\n  color: var(--quota-subtle);\n  font-size: 12px;\n  line-height: 1;\n  transform: translateY(1px);\n}\n\n#items {\n  margin: 0;\n  padding: 0;\n  display: grid;\n  gap: 3px;\n  min-width: 0;\n  list-style: none;\n}\n#items li {\n  display: grid;\n  grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;\n  grid-template-rows: 14px 3px;\n  column-gap: 4px;\n  row-gap: 1px;\n  min-width: 0;\n  overflow: hidden;\n  white-space: nowrap;\n}\n.quota-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: 650; }\n.quota-period { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--quota-muted); }\n.quota-period.period-pill {\n  align-self: center;\n  justify-self: start;\n  width: fit-content;\n  max-width: 100%;\n  padding-block: 0;\n  color: #3f6fbf;\n}\n.quota-value {\n  display: inline-flex;\n  align-items: baseline;\n  justify-self: end;\n  gap: 3px;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-variant-numeric: tabular-nums;\n  font-weight: 700;\n  text-align: right;\n}\n.quota-state-label {\n  flex: none;\n  font-size: 8px;\n  font-weight: 650;\n  line-height: 11px;\n  letter-spacing: 0;\n  white-space: nowrap;\n}\n.quota-progress {\n  grid-column: 1 / -1;\n  width: 100%;\n  height: 3px;\n  overflow: hidden;\n  border: 0;\n  border-radius: 999px;\n  appearance: none;\n  -webkit-appearance: none;\n  background: transparent;\n}\n.quota-progress::-webkit-progress-bar { border-radius: 999px; background: rgba(55, 70, 90, .11); }\n.quota-progress::-webkit-progress-value {\n  border-radius: 999px;\n  background: var(--quota-progress-color, linear-gradient(90deg, #4a79cf, #86b2f2));\n}\n\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] {\n  inset: 2px;\n  border-radius: 11px;\n  padding: 0 4px;\n  font-size: 12px;\n  line-height: 16px;\n}\n#quota-label[data-expanded=\"false\"][data-has-items=\"true\"] {\n  cursor: pointer;\n}\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"][data-has-items=\"true\"] #summary { display: flex; }\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #compact-header,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #items,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #quota-details,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #secondary-quota,\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"][data-has-items=\"true\"] #status { display: none; }\n\n#quota-details { display: none; }\n#secondary-quota { display: none; }\n#quota-label[data-expanded=\"true\"] {\n  padding: 8px 10px 7px;\n  justify-content: flex-start;\n  cursor: pointer;\n}\n#quota-label[data-expanded=\"true\"] #compact-header {\n  height: 12px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n#quota-label[data-expanded=\"true\"] #items {\n  gap: 2px;\n  margin-top: 3px;\n}\n#quota-label[data-expanded=\"true\"] #items li {\n  grid-template-rows: 11px 3px;\n  row-gap: 1px;\n  font-size: 9px;\n  line-height: 11px;\n}\n#quota-label[data-expanded=\"true\"] .quota-progress { height: 3px; }\n#quota-label[data-expanded=\"true\"] #quota-details {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 58px;\n  column-gap: 8px;\n  align-items: center;\n  min-height: 22px;\n  margin-top: 4px;\n  color: var(--quota-muted);\n}\n#quota-details p {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  min-width: 0;\n}\n#reset-credits {\n  padding-left: 8px;\n  border-left: 1px solid var(--quota-line);\n}\n.detail-primary {\n  overflow: hidden;\n  color: #4f5763;\n  font-size: 8px;\n  font-weight: 600;\n  line-height: 12px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n#reset-credits .detail-primary { color: #3d6dbb; }\n.detail-secondary {\n  overflow: hidden;\n  margin-top: 2px;\n  color: var(--quota-subtle);\n  font-size: 7px;\n  line-height: 9px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.detail-separator { display: none; }\n\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child {\n  position: relative;\n  grid-template-columns: minmax(0, 1fr) auto;\n  grid-template-rows: 25px 3px;\n  align-items: end;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-name,\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-period,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-name,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-period { display: none; }\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-value,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-value {\n  grid-column: 1;\n  grid-row: 1;\n  justify-self: start;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-size: 24px;\n  font-weight: 735;\n  line-height: 25px;\n  letter-spacing: -.055em;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li::after,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child::after {\n  content: \"剩余额度\";\n  grid-column: 2;\n  grid-row: 1;\n  align-self: end;\n  padding-bottom: 3px;\n  color: var(--quota-subtle);\n  font-size: 8px;\n  font-weight: 580;\n  line-height: 10px;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-progress,\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-progress {\n  grid-column: 1 / -1;\n  grid-row: 2;\n  height: 3px;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:nth-child(2) { display: none; }\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #quota-details {\n  min-height: 20px;\n  margin-top: 3px;\n}\n#quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #secondary-quota {\n  display: block;\n  margin-top: 3px;\n  padding-top: 4px;\n  border-top: 1px solid var(--quota-line);\n}\n.secondary-heading {\n  height: 14px;\n  display: flex;\n  align-items: center;\n  justify-content: flex-start;\n  gap: 6px;\n}\n#secondary-period { font-size: 8px; line-height: 11px; }\n#secondary-value {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 5px;\n  color: var(--quota-value-color, var(--quota-value-normal));\n  font-size: 15px;\n  font-variant-numeric: tabular-nums;\n  font-weight: 730;\n  letter-spacing: -.035em;\n  line-height: 14px;\n}\n#secondary-progress {\n  width: 70%;\n  height: 3px;\n  display: block;\n  margin-top: 2px;\n  overflow: hidden;\n  border: 0;\n  border-radius: 999px;\n  appearance: none;\n  -webkit-appearance: none;\n  background: transparent;\n}\n#secondary-progress::-webkit-progress-bar { border-radius: 999px; background: rgba(55, 70, 90, .11); }\n#secondary-progress::-webkit-progress-value {\n  border-radius: 999px;\n  background: var(--quota-progress-color, linear-gradient(90deg, #4a79cf, #86b2f2));\n}\n#secondary-reset {\n  margin: 3px 0 0;\n  overflow: hidden;\n  color: var(--quota-subtle);\n  font-size: 7px;\n  font-weight: 540;\n  line-height: 10px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n#overflow { display: none; }\n#compact-product .plan-name { letter-spacing: .015em; margin-left: 3px; opacity: .8; font-size: 8px; }\n#extra-credits { display: none; }\n#quota-label[data-expanded=\"true\"][data-has-extra-credits=\"true\"] #extra-credits {\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  gap: 8px;\n  height: 14px;\n  margin-top: 5px;\n  padding-top: 4px;\n  border-top: 1px solid var(--quota-line);\n  white-space: nowrap;\n}\n.credits-label { flex: none; color: var(--quota-subtle); font-size: 8px; line-height: 12px; font-weight: 560; }\n.credits-value {\n  display: inline-flex;\n  align-items: baseline;\n  justify-content: flex-end;\n  gap: 3px;\n  min-width: 0;\n  color: var(--quota-value-normal);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  font-weight: 620;\n  letter-spacing: -.01em;\n}\n#credits-balance { min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n#credits-unit { flex: none; font-size: 8px; font-weight: 550; color: var(--quota-subtle); }\n#extra-credits[data-kind=\"text\"] .credits-value { font-size: 9px; font-weight: 560; color: var(--quota-subtle); }\n#quota-label[data-expanded=\"true\"][data-has-extra-credits=\"true\"] #items li:first-child::after { content: none; display: none; }\n.quota-description {\n  display: none;\n  grid-column: 2;\n  grid-row: 1;\n  align-self: end;\n  padding-bottom: 3px;\n  color: var(--quota-subtle);\n  font-size: 8px;\n  font-weight: 580;\n  line-height: 10px;\n}\n#quota-label[data-expanded=\"true\"] .quota-description { display: block; }\n#quota-label[data-status=\"exhausted\"] .quota-description,\n#quota-label[data-status=\"blocked\"] .quota-description { color: var(--quota-urgent-text); }\n#quota-label[data-state=\"ready\"] #status,\n#quota-label[data-state=\"stale\"][data-has-items=\"true\"] #status { display: none; }\n#quota-label[data-severity=\"low\"] { border-color: rgba(150, 104, 24, .58); }\n#quota-label[data-severity=\"urgent\"] { border-color: rgba(171, 62, 52, .66); }\n#items li[data-severity=\"low\"],\n#secondary-quota[data-severity=\"low\"],\n#summary[data-severity=\"low\"] {\n  --quota-value-color: var(--quota-low-text);\n  --quota-progress-color: var(--quota-low-progress);\n}\n#items li[data-severity=\"urgent\"],\n#secondary-quota[data-severity=\"urgent\"],\n#summary[data-severity=\"urgent\"] {\n  --quota-value-color: var(--quota-urgent-text);\n  --quota-progress-color: var(--quota-urgent-progress);\n}\n\n/* 固定深色与跟随系统共用同一套液态玻璃参数；固定浅色不受系统深色覆盖。 */\n:host([data-appearance=\"dark\"]) #quota-label {\n  border-color: rgba(255, 255, 255, .24);\n  background:\n    linear-gradient(145deg, rgba(255, 255, 255, .15), rgba(255, 255, 255, .035)),\n    var(--quota-surface);\n  box-shadow:\n    inset 0 -1px 0 rgba(255, 255, 255, .06);\n  color: #f5f7fa;\n}\n:host([data-appearance=\"dark\"]) #quota-label::before {\n  background:\n    radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .04), transparent 36%),\n    radial-gradient(circle at 104% 108%, rgba(83, 145, 217, .17), transparent 36%),\n    linear-gradient(110deg, rgba(255, 255, 255, .08), transparent 48%, rgba(255, 255, 255, .035));\n}\n:host([data-appearance=\"dark\"]) #quota-label::after { border-color: transparent; }\n:host([data-appearance=\"dark\"]) #quota-beam::before { opacity: .96; }\n:host([data-appearance=\"dark\"]) #quota-beam::after { opacity: .48; }\n:host([data-appearance=\"dark\"]) .quota-period,\n:host([data-appearance=\"dark\"]) .summary-period,\n:host([data-appearance=\"dark\"]) #quota-details { color: var(--quota-muted); }\n:host([data-appearance=\"dark\"]) .summary-badge,\n:host([data-appearance=\"dark\"]) .period-pill {\n  color: #ffffff;\n  border-color: rgba(181, 213, 255, .18);\n  background: linear-gradient(180deg, rgba(24, 47, 78, .42), rgba(18, 37, 64, .32));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14);\n}\n:host([data-appearance=\"dark\"]) .summary-value,\n:host([data-appearance=\"dark\"]) #secondary-value,\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-value,\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-value { color: var(--quota-value-color, var(--quota-value-normal)); }\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li::after,\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child::after { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #compact-product { color: #ffffff; }\n:host([data-appearance=\"dark\"]) .compact-collapse { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #quota-label[data-expanded=\"true\"] #quota-details { color: var(--quota-muted); }\n:host([data-appearance=\"dark\"]) .detail-primary { color: var(--quota-muted); }\n:host([data-appearance=\"dark\"]) .detail-secondary { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #reset-credits .detail-primary { color: #c7ddff; }\n:host([data-appearance=\"dark\"]) .quota-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n:host([data-appearance=\"dark\"]) .quota-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n:host([data-appearance=\"dark\"]) #secondary-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n:host([data-appearance=\"dark\"]) #secondary-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n:host([data-appearance=\"dark\"]) #secondary-reset { color: var(--quota-subtle); }\n:host([data-appearance=\"dark\"]) #quota-label[data-severity=\"low\"] { border-color: rgba(239, 190, 90, .72); }\n:host([data-appearance=\"dark\"]) #quota-label[data-severity=\"urgent\"] { border-color: rgba(255, 132, 119, .78); }\n\n@media (prefers-color-scheme: dark) {\n  :host([data-appearance=\"system\"]) {\n    --quota-line: rgba(255, 255, 255, .14);\n    --quota-surface: rgba(26, 34, 45, .82);\n    --quota-muted: #f5f7fa;\n    --quota-subtle: #e2e9f2;\n    --quota-value-normal: #f5f7fa;\n    --quota-low-text: rgb(255, 225, 171);\n    --quota-urgent-text: rgb(255, 222, 216);\n    --quota-low-progress: rgb(235, 182, 80);\n    --quota-urgent-progress: rgb(245, 124, 111);\n  }\n  :host([data-appearance=\"system\"]) #quota-label {\n    border-color: rgba(255, 255, 255, .24);\n    background:\n      linear-gradient(145deg, rgba(255, 255, 255, .15), rgba(255, 255, 255, .035)),\n      var(--quota-surface);\n    box-shadow:\n      inset 0 -1px 0 rgba(255, 255, 255, .06);\n    color: #f5f7fa;\n  }\n  :host([data-appearance=\"system\"]) #quota-label::before {\n    background:\n      radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .04), transparent 36%),\n      radial-gradient(circle at 104% 108%, rgba(83, 145, 217, .17), transparent 36%),\n      linear-gradient(110deg, rgba(255, 255, 255, .08), transparent 48%, rgba(255, 255, 255, .035));\n  }\n  :host([data-appearance=\"system\"]) #quota-label::after { border-color: transparent; }\n  :host([data-appearance=\"system\"]) #quota-beam::before { opacity: .96; }\n  :host([data-appearance=\"system\"]) #quota-beam::after { opacity: .48; }\n  :host([data-appearance=\"system\"]) .quota-period,\n  :host([data-appearance=\"system\"]) .summary-period,\n  :host([data-appearance=\"system\"]) #quota-details { color: var(--quota-muted); }\n  :host([data-appearance=\"system\"]) .summary-badge,\n  :host([data-appearance=\"system\"]) .period-pill {\n    color: #ffffff;\n    border-color: rgba(181, 213, 255, .18);\n    background: linear-gradient(180deg, rgba(24, 47, 78, .42), rgba(18, 37, 64, .32));\n    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14);\n  }\n  :host([data-appearance=\"system\"]) .summary-value,\n  :host([data-appearance=\"system\"]) #secondary-value,\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] .quota-value,\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child .quota-value { color: var(--quota-value-color, var(--quota-value-normal)); }\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"1\"] #items li::after,\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"][data-item-count=\"2\"] #items li:first-child::after { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #compact-product { color: #ffffff; }\n  :host([data-appearance=\"system\"]) .compact-collapse { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #quota-label[data-expanded=\"true\"] #quota-details {\n    color: var(--quota-muted);\n  }\n  :host([data-appearance=\"system\"]) .detail-primary { color: var(--quota-muted); }\n  :host([data-appearance=\"system\"]) .detail-secondary { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #reset-credits .detail-primary { color: #c7ddff; }\n  :host([data-appearance=\"system\"]) .quota-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n  :host([data-appearance=\"system\"]) .quota-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n  :host([data-appearance=\"system\"]) #secondary-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n  :host([data-appearance=\"system\"]) #secondary-progress::-webkit-progress-value { background: var(--quota-progress-color, linear-gradient(90deg, #6d9be5, #8ebbf8)); }\n  :host([data-appearance=\"system\"]) #secondary-reset { color: var(--quota-subtle); }\n  :host([data-appearance=\"system\"]) #quota-label[data-severity=\"low\"] { border-color: rgba(239, 190, 90, .72); }\n  :host([data-appearance=\"system\"]) #quota-label[data-severity=\"urgent\"] { border-color: rgba(255, 132, 119, .78); }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #quota-beam::before,\n  #quota-beam::after {\n    --quota-beam-angle: 261deg;\n    animation: none;\n  }\n}\n\n@media (prefers-reduced-transparency: reduce) {\n  #quota-label {\n    background: rgba(247, 249, 252, .96);\n    backdrop-filter: none;\n    -webkit-backdrop-filter: none;\n  }\n  :host([data-appearance=\"dark\"]) #quota-label { background: rgba(31, 38, 48, .97); }\n}\n\n@media (prefers-reduced-transparency: reduce) and (prefers-color-scheme: dark) {\n  :host([data-appearance=\"system\"]) #quota-label { background: rgba(31, 38, 48, .97); }\n}\n\n/* v20 expanded view. The existing folded modes keep their original DOM and sizing. */\n#codex-expanded { display: none; }\n#quota-label[data-expanded=\"true\"]:has(#codex-expanded) > :not(#codex-expanded) { display: none; }\n#quota-label[data-expanded=\"true\"] #codex-expanded { display: block; width: 100%; min-width: 0; }\n#quota-label[data-expanded=\"true\"]:has(#codex-expanded) { cursor: default; }\n.v20-header { height: 12px; display: flex; align-items: center; justify-content: space-between; gap: 5px; }\n.v20-brand { display: flex; align-items: center; gap: 6px; font-size: 9px; color: var(--quota-muted); }\n.v20-brand b { font-weight: 720; letter-spacing: .08em; }\n.v20-caption { font-size: 8px; line-height: 12px; color: var(--quota-subtle); }\n.v20-header-tools { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }\n.v20-header-tools .v20-caption { white-space: nowrap; }\n.v20-collapse { appearance: none; border: 0; background: none; padding: 0; width: 12px; height: 12px; flex: none; display: inline-flex; align-items: center; justify-content: center; color: var(--quota-subtle); font: inherit; font-size: 11px; line-height: 12px; cursor: pointer; }\n.v20-collapse:hover { color: var(--quota-action-blue); }\n.v20-collapse svg { display: block; width: 8px; height: 8px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n.v20-collapse:focus-visible { outline: 1px solid var(--quota-action-blue); outline-offset: 1px; border-radius: 2px; }\n.v20-periods { margin-top: 4px; }\n.v20-periods.dual { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; margin-top: 3px; }\n.v20-period { min-width: 0; }\nbutton.v20-period { display: block; appearance: none; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }\nbutton.v20-period:focus-visible { outline: 1px solid var(--quota-action-blue); outline-offset: 2px; border-radius: 2px; }\n.v20-periods.dual .v20-period + .v20-period { padding-left: 5px; border-left: 1px solid var(--quota-line); }\n.v20-cell-label { height: 15px; display: flex; align-items: center; }\n.v20-value-row { display: flex; justify-content: space-between; align-items: baseline; gap: 3px; min-width: 0; }\n.v20-value { font-size: 24px; line-height: 27px; letter-spacing: -.055em; font-weight: 735; font-variant-numeric: tabular-nums; color: var(--quota-value-normal); }\n.dual .v20-value { font-size: 22px; line-height: 25px; }\n.v20-pace { color: var(--quota-subtle); font-size: 8px; line-height: 12px; white-space: nowrap; }\n.v20-pace.fast { color: var(--pace-warning); }\n.v20-pace.balanced { color: var(--quota-action-blue); }\n.v20-pace.unknown { opacity: .85; }\n.v20-period[data-severity=\"low\"] .v20-value { color: var(--quota-low-text); }\n.v20-period[data-severity=\"urgent\"] .v20-value { color: var(--quota-urgent-text); }\n.v20-progress { appearance: none; -webkit-appearance: none; display: block; width: 100%; height: 3px; margin-top: 2px; border: 0; border-radius: 99px; overflow: hidden; }\n.v20-progress::-webkit-progress-bar { background: rgba(55, 70, 90, .11); border-radius: 99px; }\n.v20-progress::-webkit-progress-value { background: linear-gradient(90deg, #4a79cf, #86b2f2); border-radius: 99px; }\n.v20-period[data-severity=\"low\"] .v20-progress::-webkit-progress-value { background: var(--quota-low-progress); }\n.v20-period[data-severity=\"urgent\"] .v20-progress::-webkit-progress-value { background: var(--quota-urgent-progress); }\n.v20-reset { margin: 4px 0 0; display: flex; justify-content: space-between; gap: 3px; font-size: 8px; font-weight: 500; line-height: 12px; color: var(--quota-subtle); white-space: nowrap; }\n.v20-reset > span { overflow: hidden; text-overflow: ellipsis; }\n.dual .v20-reset { font-size: 7px; line-height: 11px; }\n.v20-date { flex: none; }\n.v20-auxiliary { margin-top: 6px; border: 1px solid rgba(46, 57, 72, .10); border-radius: 6px; background: rgba(89, 135, 186, .012); overflow: hidden; }\n.v20-auxiliary button { appearance: none; border: 0; background: none; padding: 0; color: inherit; font: inherit; white-space: nowrap; cursor: pointer; }\n.v20-auxiliary button:hover { color: var(--quota-action-blue); }\n.v20-shared button:hover { background: rgba(73,125,202,.06); }\n.v20-shared button > :is(span, b) { cursor: inherit; }\n.v20-opportunities { display: inline-flex; align-items: center; gap: 2px; }\n.v20-shared .v20-reset-count { color: var(--quota-subtle); }\n.v20-shared .v20-reset-count[data-available=\"true\"] { color: var(--quota-action-blue); }\n.v20-reset-clock { width: 9px; height: 9px; flex: none; color: var(--quota-low-text); fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }\n:host([data-color-mode=\"accessible\"]) .v20-reset-clock { color: var(--accessible-yellow); }\n.v20-auxiliary button:focus-visible { outline: 1px solid #356bbf; outline-offset: -1px; border-radius: 3px; }\n.v20-shared { min-height: 16px; box-sizing: border-box; padding: 1px 5px; display: flex; align-items: center; justify-content: space-between; gap: 5px; font-size: 7.5px; line-height: 13px; color: var(--quota-subtle); }\n.v20-shared b { color: var(--quota-value-normal); font-weight: 550; }\n.v20-shared .v20-credit { min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n.v20-links { display: flex; justify-content: space-between; align-items: center; min-height: 18px; border-top: 1px solid rgba(46, 57, 72, .10); font-size: 8px; line-height: 18px; color: var(--quota-subtle); }\n.v20-activity { display: flex; align-items: center; flex: 1; min-width: 0; }\n.v20-activity button { display: flex; justify-content: center; align-items: center; gap: 3px; width: 50%; }\n.v20-activity button + button { border-left: 1px solid rgba(46, 57, 72, .10); }\n.v20-count { font-weight: 600; min-width: 9px; text-align: center; line-height: 12px; }\n.v20-unread .v20-count { min-width: 12px; padding: 0 2px; border-radius: 4px; color: #446caa; background: rgba(73, 125, 202, .10); }\n.v20-trend { border-left: 1px solid rgba(46, 57, 72, .10) !important; width: 44px; font-size: 8px !important; }\n:host([data-appearance=\"dark\"]) { --pace-warning: #ffad6b; --quota-action-blue: #b8d1f3; }\n:host([data-appearance=\"dark\"]) .period-pill { background: linear-gradient(180deg, rgba(36, 61, 96, .42), rgba(29, 49, 81, .32)); border-color: rgba(181, 213, 255, .15); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .07); }\n:host([data-appearance=\"dark\"]) .v20-auxiliary, :host([data-appearance=\"dark\"]) .v20-links, :host([data-appearance=\"dark\"]) .v20-activity button + button, :host([data-appearance=\"dark\"]) .v20-trend { border-color: rgba(197, 209, 223, .12) !important; }\n:host([data-appearance=\"dark\"]) .v20-unread .v20-count { color: #b8d1f3; background: rgba(154, 194, 252, .10); }\n:host([data-appearance=\"dark\"]) .v20-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n@media (prefers-color-scheme: dark) {\n  :host([data-appearance=\"system\"]) { --pace-warning: #ffad6b; --quota-action-blue: #b8d1f3; }\n  :host([data-appearance=\"system\"]) .period-pill { background: linear-gradient(180deg, rgba(36, 61, 96, .42), rgba(29, 49, 81, .32)); border-color: rgba(181, 213, 255, .15); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .07); }\n  :host([data-appearance=\"system\"]) .v20-auxiliary, :host([data-appearance=\"system\"]) .v20-links, :host([data-appearance=\"system\"]) .v20-activity button + button, :host([data-appearance=\"system\"]) .v20-trend { border-color: rgba(197, 209, 223, .12) !important; }\n  :host([data-appearance=\"system\"]) .v20-unread .v20-count { color: #b8d1f3; background: rgba(154, 194, 252, .10); }\n  :host([data-appearance=\"system\"]) .v20-progress::-webkit-progress-bar { background: rgba(226, 234, 244, .14); }\n}\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) { --pace-warning: var(--accessible-yellow); --quota-action-blue: var(--accessible-blue); --quota-line: rgba(197, 209, 223, .12) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) { --quota-line: rgba(69, 84, 103, .10) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) #quota-label { border-color: rgba(197, 209, 223, .16) !important; background: linear-gradient(145deg, #182432, #141f2a 48%, #101820) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) #quota-label { border-color: rgba(69, 84, 103, .14) !important; background: linear-gradient(145deg, #fff, #f7fbff 48%, #eff5ff) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) .period-pill { border-color: var(--quota-line) !important; background: var(--accessible-raised) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-auxiliary, :host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-links, :host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-activity button + button, :host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-trend { border-color: var(--quota-line) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) .v20-unread .v20-count { color: var(--accessible-blue); border: 0; background: rgba(143, 201, 255, .10); }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) .v20-unread .v20-count { background: rgba(7, 86, 155, .08); }\n:host([data-color-mode=\"accessible\"]) .v20-pace.fast::before { content: \"!\"; display: inline-flex; justify-content: center; align-items: center; width: 7px; height: 7px; margin-right: 2px; border: 1px solid currentColor; border-radius: 50%; font-size: 6px; vertical-align: 1px; }\n:host([data-color-mode=\"accessible\"]) .v20-progress::-webkit-progress-bar { background: var(--accessible-track); }\n:host([data-color-mode=\"accessible\"]) .v20-progress::-webkit-progress-value { background: var(--accessible-blue); }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) #quota-label:is([data-severity=\"normal\"],[data-severity=\"low\"],[data-severity=\"urgent\"]) { border-color: rgba(197,209,223,.08) !important; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) #quota-label:is([data-severity=\"normal\"],[data-severity=\"low\"],[data-severity=\"urgent\"]) { border-color: rgba(69,84,103,.07) !important; }\n:host([data-color-mode=\"accessible\"]) .v20-period:is([data-severity=\"low\"],[data-severity=\"urgent\"]) .v20-progress::-webkit-progress-value { background: var(--accessible-yellow); }\n.v20-trend { display: inline-flex; align-items: center; justify-content: center; gap: 3px; }\n.v20-trend svg { width: 10px; height: 10px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }\n\n/* White-background compact cards need a soft outer shade around their white bevel. */\n\n:host([data-appearance=\"light\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"] {\n  box-shadow: 0 1px 3px rgba(126, 160, 197, .13), inset 0 1px 0 rgba(255, 255, 255, .72), inset 1px 1px 2px rgba(126, 160, 197, .13), inset 0 -1px 3px rgba(126, 160, 197, .18);\n}\n:host([data-appearance=\"light\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::before {\n  background: radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .40), transparent 35%), radial-gradient(circle at 104% 108%, rgba(116, 178, 241, .22), transparent 35%), linear-gradient(110deg, rgba(255, 255, 255, .18), transparent 46%, rgba(255, 255, 255, .12));\n}\n:host([data-appearance=\"light\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::after { border-color: rgba(255, 255, 255, .10); }\n@media (prefers-color-scheme: light) {\n\n  :host([data-appearance=\"system\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"] {\n    box-shadow: 0 1px 3px rgba(126, 160, 197, .13), inset 0 1px 0 rgba(255, 255, 255, .72), inset 1px 1px 2px rgba(126, 160, 197, .13), inset 0 -1px 3px rgba(126, 160, 197, .18);\n  }\n  :host([data-appearance=\"system\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::before {\n    background: radial-gradient(circle at 13% -12%, rgba(255, 255, 255, .40), transparent 35%), radial-gradient(circle at 104% 108%, rgba(116, 178, 241, .22), transparent 35%), linear-gradient(110deg, rgba(255, 255, 255, .18), transparent 46%, rgba(255, 255, 255, .12));\n  }\n  :host([data-appearance=\"system\"]:not([data-color-mode=\"accessible\"])) #quota-label[data-size=\"compact\"][data-expanded=\"false\"]::after { border-color: rgba(255, 255, 255, .10); }\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance]) #quota-label[data-size=\"compact\"][data-expanded=\"false\"] { border-color: transparent !important; }\n\n/* The card keeps its formal face; only the native transparent window grows. */\n.app-body[data-guard-entry=\"true\"] #quota-beam { inset: auto; left: var(--quota-card-left, 0px); top: var(--quota-card-top, 6px); width: 168px; height: 58px; }\n.app-body[data-guard-entry=\"true\"][data-guard-size=\"compact\"] #quota-beam { width: 128px; height: 32px; }\n#quota-guard-entry { position: absolute; left: calc(var(--quota-card-left, 0px) + 176px); top: calc(var(--quota-card-top, 6px) + 14px); width: var(--quota-role-target-width, 64px); height: 44px; padding: 0; border: 0; border-radius: 6px; background: none; cursor: pointer; -webkit-app-region: no-drag; }\n.app-body[data-guard-size=\"compact\"] #quota-guard-entry { left: calc(var(--quota-card-left, 0px) + 136px); top: calc(var(--quota-card-top, 18px) - 12px); }\n#quota-guard-entry[hidden] { display: none !important; }\n#quota-guard-entry:focus-visible { outline: 2px solid #356bbf; outline-offset: -2px; }\n#quota-guard-entry:disabled { cursor: default; }\n.guard-entry-pet { position: absolute; left: 0; top: 10px; width: 24px; height: 24px; }\n.guard-entry-pet svg { display: block; width: 100%; height: 100%; overflow: visible; }\n.guard-entry-zombie { position: absolute; left: 0; top: 5px; width: 22px; height: 32px; transform-origin: 50% 100%; }\n.guard-entry-zombie canvas { display: block; width: 22px; height: auto; aspect-ratio: 87 / 124; }\n.guard-entry-zombie svg { position: absolute; top: 0; left: 0; width: 22px; height: 23.77px; overflow: visible; }\n#quota-guard-entry[data-role=\"full\"] .guard-entry-zombie,\n#quota-guard-entry[data-role=\"roaming\"] .guard-entry-pet { display: none; }\n#quota-guard-entry[data-role=\"empty\"] .guard-entry-zombie { left: 28px; }\n/* Right screen edge: retain the artwork and its 8px gap, put its target before the card. */\n.app-body[data-guard-side=\"left\"] #quota-guard-entry { left: calc(var(--quota-card-left, 0px) - 8px - var(--quota-role-target-width, 64px)); }\n.app-body[data-guard-side=\"left\"] .guard-entry-pet { left: calc(100% - 24px); }\n.app-body[data-guard-side=\"left\"] .guard-entry-zombie { left: calc(100% - 22px); }\n.app-body[data-guard-side=\"left\"] #quota-guard-entry[data-role=\"empty\"] .guard-entry-pet { left: calc(100% - 50px); }\n.app-body[data-guard-side=\"left\"] #quota-guard-entry[data-role=\"empty\"] .guard-entry-zombie { left: calc(100% - 22px); }\n.app-body[data-guard-size=\"standard\"] .guard-entry-pet { top: 3px; }\n.app-body[data-guard-size=\"standard\"] .guard-entry-zombie { top: -2px; }\n.app-body[data-guard-size=\"compact\"] .guard-entry-pet { top: 16px; }\n.app-body[data-guard-size=\"compact\"] .guard-entry-zombie { top: 11px; }\n\n#quota-numbers { display: none; }\n#quota-beam #quota-label[data-display=\"numbers\"] {\n  padding: 0 2px;\n  color: var(--quota-value-normal);\n}\n#quota-beam #quota-label[data-display=\"numbers\"][data-readings=\"1\"] { padding: 0 10px 0 7px; }\n#quota-beam #quota-label[data-display=\"numbers\"] > :not(#quota-numbers) { display: none !important; }\n#quota-label[data-display=\"numbers\"] #quota-numbers {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 2px;\n  width: 100%;\n  white-space: nowrap;\n}\n.quota-reading {\n  display: inline-flex;\n  flex: 1;\n  min-width: 0;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1px;\n  padding: 4px 0;\n  border: 0;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  font-size: 10px;\n  cursor: pointer;\n}\n#quota-label[data-readings=\"2\"] .quota-reading-value { font-size: 11px; font-weight: 650; }\n.quota-reading:hover { opacity: .75; }\n.quota-reading:focus-visible { outline: 1px solid var(--quota-action-blue); outline-offset: 2px; border-radius: 4px; }\n\n/* ZCode keeps the shared card while allowing separate model/plan buckets. */\n#quota-label[data-source=\"zcode\"] { max-height: 100vh; overflow-y: auto; }\n#quota-label[data-source=\"zcode\"] .v20-cell-label .period-pill { max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 9px; line-height: 14px; }\n#quota-label[data-source=\"zcode\"] .v20-periods.dual { row-gap: 9px; }\n#quota-label[data-source=\"zcode\"] .v20-periods.dual .v20-period:nth-child(odd) { padding-left: 0; border-left: 0; }\n#quota-label[data-source=\"zcode\"] .v20-cell-label { height: 33px; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px; }\n#quota-label[data-source=\"zcode\"] .v20-plan-name { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--quota-subtle); font-size: 10.5px; line-height: 14px; flex: none; }\n#quota-label[data-source=\"zcode\"] .v20-brand { min-width: 0; }\n#quota-label[data-source=\"zcode\"] .v20-brand .period-pill { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] #items li { grid-template-columns: minmax(0, 1fr) auto auto; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] .quota-name { font-size: 10px; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] .quota-period { padding-inline: 3px; }\n#quota-label[data-source=\"zcode\"] .v20-brand .period-pill { flex-shrink: 1; }\n#quota-label[data-source=\"zcode\"] .v20-header-tools { flex: none; }\n\n/* Larger source-specific supporting text; Codex keeps its established scale. */\n#quota-label[data-source=\"zcode\"] .v20-reset { font-size: 9px; line-height: 14px; }\n#quota-label[data-source=\"zcode\"] .v20-pace { font-size: 9px; line-height: 14px; }\n#quota-label[data-source=\"zcode\"] .v20-shared { min-height: 19px; font-size: 9px; line-height: 16px; }\n#quota-label[data-source=\"zcode\"] .v20-links { min-height: 21px; font-size: 10px; line-height: 20px; }\n\n#quota-label[data-source=\"zcode\"] .v20-periods:not(.dual) .v20-cell-label { height: 18px; flex-direction: row; gap: 6px; }\n#quota-label[data-source=\"zcode\"] .v20-periods .v20-team-period-label { height: 16px; flex-direction: row; align-items: center; justify-content: flex-start; }\n#quota-label[data-source=\"zcode\"] .v20-shared { padding: 0; }\n#quota-label[data-source=\"zcode\"] .v20-quota-entry { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 19px; box-sizing: border-box; padding: 1px 6px; color: var(--quota-action-blue); text-align: left; }\n#quota-label[data-source=\"zcode\"] .v20-entry-arrow { font-size: 14px; line-height: 16px; font-weight: 400; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] #items li { column-gap: 3px; }\n#quota-label[data-source=\"zcode\"][data-expanded=\"false\"] .quota-period { padding-inline: 2px; font-size: 7.5px; }\n\n/* All 128px summaries share the same caption and icon alignment. */\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] #summary { gap: 4px; }\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] .summary-period { flex: none; gap: 4px; overflow: visible; font-size: 10px; font-weight: 600; line-height: 14px; }\n#quota-label[data-size=\"compact\"][data-expanded=\"false\"] .summary-value { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n#quota-label[data-source=\"zcode\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-badge { min-width: 20px; padding-inline: 3px; }\n#quota-label[data-source=\"zcode\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-period-label { flex: none; min-width: 2em; overflow: visible; text-overflow: clip; }\n\n/* Keep source, period and percentage readable in the 128px Codex card. */\n#quota-label[data-source=\"codex\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-period-label { flex: none; overflow: visible; text-overflow: clip; }\n#quota-label[data-source=\"codex\"][data-size=\"compact\"][data-expanded=\"false\"] .summary-badge { padding-inline: 3px; }\n#quota-label:is([data-source=\"codex\"], [data-source=\"zcode\"])[data-size=\"compact\"][data-expanded=\"false\"] .summary-value { font-size: 14px; }\n\n/* Source artwork replaces text badges without changing native card bounds. */\n.source-icon { display: inline-flex; flex: 0 0 20px; width: 20px; height: 20px; align-items: center; justify-content: center; vertical-align: middle; }\n.source-icon img { display: block; width: 20px; height: 20px; object-fit: contain; }\n.source-icon .source-icon-dark { display: none; }\n:host([data-appearance=\"dark\"]) .source-icon .source-icon-light { display: none; }\n:host([data-appearance=\"dark\"]) .source-icon .source-icon-dark { display: block; }\n/* Standard rows reserve the full icon height, including both quota periods. */\n#quota-label[data-source=\"codex\"][data-size=\"standard\"][data-expanded=\"false\"] { padding-block: 2px; }\n#quota-label[data-source=\"codex\"][data-size=\"standard\"][data-expanded=\"false\"] #items li { grid-template-rows: 20px 3px; }\n#quota-label[data-source=\"codex\"][data-size=\"standard\"][data-expanded=\"false\"] .quota-name { display: flex; align-items: center; }\n\n/* Group motion changes painted content only; host bounds and hit geometry stay fixed. */\n#quota-beam { transform-origin: center top; }\n\n/* Native resize reveals the final 196px card; keep its contents from reflowing at intermediate widths. */\n#quota-label[data-expanded=\"true\"] > :is(#codex-expanded, #compact-header, #api-details, #details, #full) {\n  width: 174px;\n  min-width: 174px;\n}\n\n/* Keep the source identifiable when no quota reading is available. */\n#quota-label[data-has-items=\"false\"] #status { display: grid; justify-items: center; gap: 1px; width: 100%; line-height: 12px; }\n.empty-source { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 600; line-height: 12px; }\n.empty-source .source-icon { flex-basis: 12px; }\n.empty-source .source-icon, .empty-source .source-icon img { width: 12px; height: 12px; }\n.empty-status-text { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; font-size: 10px; line-height: 12px; }\n\n\n/* Only the standard folded card uses the compact source identity and quota tags. */\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] { padding:5px 8px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-header { display:block; position:absolute; left:8px; top:7px; width:42px; height:44px; margin:0; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .compact-product { position:relative; width:100%; height:100%; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product { display:block; position:absolute; inset:0; overflow:visible; color:var(--quota-muted); font-size:10px; line-height:12px; font-weight:650; letter-spacing:0; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product .source-icon { position:absolute; top:0; left:11px; opacity:1; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"codex\"] #compact-product .source-icon { top:5px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product .source-icon,\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-product .source-icon img { width:20px; height:20px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .collapsed-source-name { position:absolute; top:22px; bottom:auto; left:0; width:42px; text-align:center; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"codex\"] .collapsed-source-name { top:27px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-period { position:absolute; left:0; bottom:0; width:42px; padding:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; border:0; background:none; box-shadow:none; color:var(--quota-subtle); font-size:7px; line-height:10px; font-weight:500; text-align:center; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #compact-period:empty,\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .compact-collapse,\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .quota-period:empty { display:none; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #items { margin-left:48px; gap:4px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] #items li { grid-template-columns:minmax(0,1fr) auto; grid-template-rows:14px 3px; row-gap:3px; column-gap:2px; align-items:center; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .quota-value { grid-column:2; font-size:12px; line-height:12px; font-weight:730; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-item-count=\"1\"] #items li { grid-template-rows:18px 3px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-item-count=\"1\"] .quota-value { font-size:14px; line-height:18px; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"zcode\"][data-shared-plan=\"false\"] #items li { grid-template-columns:minmax(0,1fr) minmax(0,.75fr) auto; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"][data-source=\"zcode\"][data-shared-plan=\"false\"] .quota-value { grid-column:3; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"][data-collapsed-source=\"true\"] .quota-period.period-pill { box-sizing:border-box; }\n#quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { display:inline-block; width:fit-content; min-width:0; max-width:100%; box-sizing:border-box; padding:0 3px; border:1px solid rgba(112,171,238,.24); border-radius:999px; background:linear-gradient(180deg,rgba(229,242,255,.68),rgba(204,227,252,.38)); box-shadow:inset 0 1px 0 rgba(255,255,255,.24); color:#3f6fbf; font-size:9.5px; font-weight:550; line-height:12px; letter-spacing:0; text-indent:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }\n:host([data-appearance=\"dark\"]) #quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { color:#fff; background:linear-gradient(180deg,rgba(36,61,96,.42),rgba(29,49,81,.32)); border-color:rgba(181,213,255,.15); box-shadow:inset 0 1px 0 rgba(255,255,255,.07); }\n@media (prefers-color-scheme:dark) { :host([data-appearance=\"system\"]) #quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { color:#fff; background:linear-gradient(180deg,rgba(36,61,96,.42),rgba(29,49,81,.32)); border-color:rgba(181,213,255,.15); box-shadow:inset 0 1px 0 rgba(255,255,255,.07); } }\n:host([data-color-mode=\"accessible\"]) #quota-label[data-size=\"standard\"][data-expanded=\"false\"] .quota-cycle-caption { color:var(--accessible-blue) !important; border-color:var(--accessible-line) !important; background:var(--accessible-surface) !important; box-shadow:none !important; }\n\n/* The expanded card uses the existing Codex v20 components without a chart. */\n#toggle { display: block; width: 100%; min-width: 0; flex: none; border: 0; background: transparent; padding: 0; color: inherit; font: inherit; text-align: left; cursor: pointer; outline: none; }\n#summary { min-height: 24px; gap: 4px; }\n.summary-value { font-size: 14px; }\n.summary-value[data-long=\"true\"] { font-size: 11px; letter-spacing: -.03em; }\n#quota-label[data-expanded=\"true\"] #toggle { display: none; }\n#details { width: 100%; min-width: 0; }\n#details[hidden] { display: none; }\n#expanded-header { appearance: none; width: 100%; border: 0; padding: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }\n#value-row { margin-top: 4px; justify-content: flex-start; gap: 5px; align-items: baseline; }\n#expanded-total { font-size: 22px; line-height: 25px; overflow: hidden; text-overflow: ellipsis; }\n#expanded-total[data-long=\"true\"] { font-size: 16px; }\n#metric-label[hidden], #limit-cell[hidden], #balances[hidden], #expiry[hidden], #balance-state[hidden] { display: none; }\n#plan { max-width: 54px; overflow: hidden; text-overflow: ellipsis; }\n#dates { font-size: 7px; line-height: 11px; }\n#balances { gap: 3px; }\n#balances > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n#basic-item[hidden], #reward-item[hidden], #purchased-item[hidden] { display: none; }\n#tasks, #results { min-height: 18px; }\n#refresh[hidden] { display: none; }\n#trend { min-height: 18px; }\n#refresh:disabled { opacity: .6; cursor: default; }\n#quota-label[data-query-state=\"error\"] #period, #quota-label[data-query-state=\"error\"] #balance-state { color: var(--quota-urgent-text); }\n#details :is(button, [tabindex]) { outline: none; }\n:host([data-keyboard=\"true\"]) #quota-label:has(#toggle:focus-visible) { outline: 1px solid var(--quota-subtle); outline-offset: -3px; }\n:host([data-keyboard=\"true\"]) #details :is(button, [tabindex]):focus-visible { outline: 1px solid var(--quota-subtle); outline-offset: -1px; border-radius: 3px; }\n#balance-state { font-size: 9px; line-height: 12px; }\n\n/* Enterprise metrics share the v20 columns while retaining the 196 × 120 card. */\n#quota-label[data-scope=\"enterprise\"][data-expanded=\"true\"] { padding: 10px; }\n#quota-label[data-scope=\"enterprise\"] #metrics { margin-top: 4px; }\n#quota-label[data-scope=\"enterprise\"] #metrics .v20-cell-label { font-size: 8px; color: var(--quota-subtle); }\n#quota-label[data-scope=\"enterprise\"] #metrics .v20-period + .v20-period { padding-left: 6px; }\n#quota-label[data-scope=\"enterprise\"] #metrics .v20-value-row { height: 25px; justify-content: flex-start; gap: 3px; }\n#quota-label[data-scope=\"enterprise\"] #value-row { margin-top: 0; }\n#quota-label[data-scope=\"enterprise\"] :is(#expanded-total, #limit-value) { flex: none; min-width: 0; white-space: nowrap; overflow: visible; text-overflow: clip; }\n#quota-label[data-scope=\"enterprise\"] #balance-state { flex: none; font-size: 8px; }\n#limit-value[data-unlimited=\"true\"] { font-size: 14px; font-weight: 550; letter-spacing: 0; }\n#quota-label[data-scope=\"enterprise\"][data-query-state=\"error\"] #balance-caption { color: var(--quota-urgent-text); }\n#quota-label[data-scope=\"enterprise\"] #dates { margin-top: 4px; min-height: 13px; align-items: center; gap: 5px; font-size: 7.5px; line-height: 13px; }\n#quota-label[data-scope=\"enterprise\"] #refresh-date { flex: none; }\n#quota-label[data-scope=\"enterprise\"] #expiry { min-width: 0; text-align: right; }\n#quota-label[data-scope=\"enterprise\"] #auxiliary { margin-top: 5px; }\n#quota-label[data-scope=\"enterprise\"] #links { border-top: 0; }\n\n/* Shared visual mode for all pet windows. Every rule is opt-in so the standard\n * appearance remains unchanged. Scoped !important declarations deliberately\n * outrank quota light/dark/system rules. Character artwork is not themed. */\n:host([data-color-mode=\"accessible\"]) {\n  color-scheme: dark !important;\n  --accessible-panel: #101820;\n  --accessible-surface: #162330;\n  --accessible-raised: #20344a;\n  --accessible-text: #f7f9fc;\n  --accessible-muted: #c5d1df;\n  --accessible-line: #809bb8;\n  --accessible-divider: #334352;\n  --accessible-blue: #8fc9ff;\n  --accessible-on-accent: #101820;\n  --accessible-yellow: #ffe08a;\n  --accessible-track: #33465b;\n  --accessible-disabled: #293644;\n  --accessible-warning: #302a19;\n  --panel: var(--accessible-panel) !important;\n  --text: var(--accessible-text) !important;\n  --muted: var(--accessible-muted) !important;\n  --line: var(--accessible-line) !important;\n  --surface: var(--accessible-surface) !important;\n  --user: var(--accessible-raised) !important;\n  --accent: var(--accessible-blue) !important;\n  --accent-text: var(--accessible-on-accent) !important;\n  --hover: var(--accessible-raised) !important;\n  --error: var(--accessible-yellow) !important;\n  --error-bg: var(--accessible-warning) !important;\n  --ink: var(--accessible-text) !important;\n  --dot: var(--accessible-blue) !important;\n  --quota-line: var(--accessible-line) !important;\n  --quota-surface: var(--accessible-panel) !important;\n  --quota-muted: var(--accessible-muted) !important;\n  --quota-subtle: var(--accessible-muted) !important;\n  --quota-value-normal: var(--accessible-text) !important;\n  --quota-low-text: var(--accessible-yellow) !important;\n  --quota-urgent-text: var(--accessible-yellow) !important;\n  --quota-low-progress: var(--accessible-yellow) !important;\n  --quota-urgent-progress: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) {\n  color-scheme: light !important;\n  --accessible-panel: #ffffff;\n  --accessible-surface: #f3f6fa;\n  --accessible-raised: #e2ebf5;\n  --accessible-text: #14212e;\n  --accessible-muted: #455467;\n  --accessible-line: #667c94;\n  --accessible-divider: #d9e1e9;\n  --accessible-blue: #07569b;\n  --accessible-on-accent: #ffffff;\n  --accessible-yellow: #715200;\n  --accessible-track: #d0dae5;\n  --accessible-disabled: #e1e6ed;\n  --accessible-warning: #fff3cc;\n}\n\n/* The opaque surfaces keep text contrast independent of the wallpaper. */\n:host([data-color-mode=\"accessible\"]) #quota-label,\n:host([data-color-mode=\"accessible\"]) #bubble,\n:host([data-color-mode=\"accessible\"]) #notice {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border-color: var(--accessible-line) !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n  -webkit-backdrop-filter: none !important;\n}\n\n/* 普通气泡外框仅作装饰，控制与提醒仍保留清晰边界。 */\n:host([data-color-mode=\"accessible\"]) #bubble[data-tone=\"normal\"] {\n  border-color: var(--accessible-divider) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #quota-label::before,\n:host([data-color-mode=\"accessible\"]) #quota-label::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #compact-product,\n:host([data-color-mode=\"accessible\"]) #items .quota-name,\n:host([data-color-mode=\"accessible\"]) .detail-primary {\n  color: var(--accessible-text) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items .quota-value,\n:host([data-color-mode=\"accessible\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #secondary-value {\n  color: var(--quota-value-color, var(--accessible-text)) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-period,\n:host([data-color-mode=\"accessible\"]) .summary-period,\n:host([data-color-mode=\"accessible\"]) .detail-secondary,\n:host([data-color-mode=\"accessible\"]) .compact-collapse,\n:host([data-color-mode=\"accessible\"]) #secondary-reset,\n:host([data-color-mode=\"accessible\"]) #quota-label #items li::after {\n  color: var(--accessible-muted) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .summary-badge,\n:host([data-color-mode=\"accessible\"]) .period-pill {\n  color: var(--accessible-blue) !important;\n  border-color: var(--accessible-line) !important;\n  background: var(--accessible-surface) !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #reset-credits .detail-primary {\n  color: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-bar,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-bar {\n  background: var(--accessible-track) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--quota-progress-color, var(--accessible-blue)) !important;\n}\n\n/* Severity words distinguish low and urgent even when their hue is identical. */\n:host([data-color-mode=\"accessible\"]) #quota-label:is([data-severity=\"low\"], [data-severity=\"urgent\"]),\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-value,\n:host([data-color-mode=\"accessible\"]) #summary:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) #message {\n  color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble::before,\n:host([data-color-mode=\"accessible\"]) #bubble::after {\n  background-color: var(--accessible-panel) !important;\n  border-color: var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"])::after {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button {\n  color: var(--accessible-on-accent) !important;\n  background: var(--accessible-blue) !important;\n  border-color: transparent;\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button + button {\n  color: var(--accessible-text) !important;\n  background: var(--accessible-raised) !important;\n  border-color: var(--accessible-line);\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) .chat-panel {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border: 0;\n}\n\n:host([data-color-mode=\"accessible\"]) button:disabled,\n:host([data-color-mode=\"accessible\"]) #actions button:disabled {\n  opacity: 1 !important;\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-disabled) !important;\n  box-shadow: inset 0 0 0 1px var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button:disabled {\n  border-color: var(--accessible-line);\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) button:focus-visible,\n:host([data-color-mode=\"accessible\"]) #quota-label:focus-visible {\n  outline: 2px solid var(--accessible-yellow) !important;\n  outline-offset: 2px;\n}\n\n:host([data-color-mode=\"accessible\"][data-input-mode=\"keyboard\"]) .composer:focus-within {\n  outline: 2px solid var(--accessible-blue);\n  outline-offset: -2px;\n}\n\n:host([data-color-mode=\"accessible\"]) textarea::placeholder {\n  opacity: 1;\n  color: var(--accessible-muted) !important;\n}\n\n/* Approved notes high-contrast labels and count badge. Scope the text token to\n * notes so filled controls in chat and API keep their on-accent text. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) {\n  --accent-text: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) .group-count {\n  background: var(--accessible-raised);\n  color: var(--accessible-text);\n  border: 1px solid var(--accessible-line);\n}\n\n/* Approved customization high-contrast palette; artwork and hue pickers keep\n * their own colors. These tokens apply identically in green and blue themes. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) {\n  --surface: var(--accessible-panel) !important;\n  --raised: var(--accessible-surface);\n  --input: var(--accessible-panel);\n  --accent-text: var(--accessible-blue) !important;\n  --selected: var(--accessible-raised);\n  --selected-line: var(--accessible-line);\n  --primary: var(--accessible-blue);\n  --primary-hover: var(--accessible-blue);\n  --primary-text: var(--accessible-on-accent);\n  --secondary: var(--accessible-surface);\n  --disabled: var(--accessible-surface);\n  --disabled-text: var(--accessible-muted);\n  --panel-wash: var(--accessible-panel);\n  --range-track: var(--accessible-line);\n  --range-thumb-edge: var(--accessible-line);\n  --shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .segmented:not(.preview-mode) button[aria-pressed=\"true\"] {\n  box-shadow: inset 0 0 0 1px var(--accessible-line);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option[aria-pressed=\"true\"] {\n  border: 2px solid var(--accessible-blue);\n  box-shadow: none;\n}\n\n/* Decorative containers stay quiet; inputs and selected choices retain contrast. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .stage,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .color-editor,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .manual-controls,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .source-switch,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .pet-card:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button:not([aria-pressed=\"true\"]) {\n  border-color: var(--accessible-divider);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button[aria-pressed=\"true\"] {\n  border-color: var(--accessible-blue);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .toast {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) button:disabled {\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-surface) !important;\n  opacity: 1;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .primary-button {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n"}, "workbuddyDetails": {"html": "<section id=\"details-panel\" aria-label=\"WorkBuddy 消耗趋势\"><header class=\"panel-header\"><h1 id=\"details-title\">消耗趋势<small class=\"title-product\">WorkBuddy</small></h1><nav class=\"panel-tools\"><button id=\"details-close\" type=\"button\" aria-label=\"关闭详情\">×</button></nav></header><main id=\"details-content\" aria-live=\"polite\"><div id=\"quota-view\"><div class=\"trend-stats\"><p><span id=\"balance-label\">可用积分</span><strong id=\"balance\">—</strong></p><p><span id=\"change-label\">今日消耗</span><strong id=\"change\" class=\"time-value\">—</strong></p></div><div class=\"chart-block\"><div class=\"chart-meta\"><div class=\"chart-view-switch\" role=\"tablist\"><button id=\"view-records\" type=\"button\" role=\"tab\" aria-selected=\"true\">走势</button><button id=\"view-daily\" type=\"button\" role=\"tab\" aria-selected=\"false\">每日消耗</button></div><div class=\"chart-actions\"><div id=\"period-switch\" class=\"trend-tabs\"><button id=\"today\" type=\"button\" aria-pressed=\"true\">今日</button><button id=\"week\" type=\"button\" aria-pressed=\"false\">近7天</button></div><span id=\"updated\" class=\"chart-status\"></span><details id=\"explanation\" class=\"chart-help\"><summary aria-label=\"消耗数据说明\">ⓘ</summary><div class=\"chart-help-body\"><ul><li>统计实际用掉的积分。</li><li>数据可能延迟2–3小时，以更新时间为准。</li><li>今日走势：按使用时间累加积分。</li><li>每日消耗：查看近7天每天用了多少积分。</li><li id=\"balance-note\" hidden></li></ul></div></details></div></div><div id=\"chart\"><div id=\"usage-plot\"></div><div id=\"usage-empty\" class=\"empty-state\"><strong id=\"hint\">消耗统计暂不可用</strong><p id=\"unavailable-note\">暂未取得 WorkBuddy 官方消耗记录</p></div></div></div><footer class=\"panel-note credit-notes\" aria-label=\"积分有效期与刷新\"><span id=\"refresh-note\"></span><span class=\"credit-note-separator\" aria-hidden=\"true\"></span><span id=\"expiry-block\"><span id=\"expiry-note\"></span></span></footer></div><section id=\"task-view\" hidden></section></main></section>", "css": "/* Shared visual mode for all pet windows. Every rule is opt-in so the standard\n * appearance remains unchanged. Scoped !important declarations deliberately\n * outrank quota light/dark/system rules. Character artwork is not themed. */\n:host([data-color-mode=\"accessible\"]) {\n  color-scheme: dark !important;\n  --accessible-panel: #101820;\n  --accessible-surface: #162330;\n  --accessible-raised: #20344a;\n  --accessible-text: #f7f9fc;\n  --accessible-muted: #c5d1df;\n  --accessible-line: #809bb8;\n  --accessible-divider: #334352;\n  --accessible-blue: #8fc9ff;\n  --accessible-on-accent: #101820;\n  --accessible-yellow: #ffe08a;\n  --accessible-track: #33465b;\n  --accessible-disabled: #293644;\n  --accessible-warning: #302a19;\n  --panel: var(--accessible-panel) !important;\n  --text: var(--accessible-text) !important;\n  --muted: var(--accessible-muted) !important;\n  --line: var(--accessible-line) !important;\n  --surface: var(--accessible-surface) !important;\n  --user: var(--accessible-raised) !important;\n  --accent: var(--accessible-blue) !important;\n  --accent-text: var(--accessible-on-accent) !important;\n  --hover: var(--accessible-raised) !important;\n  --error: var(--accessible-yellow) !important;\n  --error-bg: var(--accessible-warning) !important;\n  --ink: var(--accessible-text) !important;\n  --dot: var(--accessible-blue) !important;\n  --quota-line: var(--accessible-line) !important;\n  --quota-surface: var(--accessible-panel) !important;\n  --quota-muted: var(--accessible-muted) !important;\n  --quota-subtle: var(--accessible-muted) !important;\n  --quota-value-normal: var(--accessible-text) !important;\n  --quota-low-text: var(--accessible-yellow) !important;\n  --quota-urgent-text: var(--accessible-yellow) !important;\n  --quota-low-progress: var(--accessible-yellow) !important;\n  --quota-urgent-progress: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) {\n  color-scheme: light !important;\n  --accessible-panel: #ffffff;\n  --accessible-surface: #f3f6fa;\n  --accessible-raised: #e2ebf5;\n  --accessible-text: #14212e;\n  --accessible-muted: #455467;\n  --accessible-line: #667c94;\n  --accessible-divider: #d9e1e9;\n  --accessible-blue: #07569b;\n  --accessible-on-accent: #ffffff;\n  --accessible-yellow: #715200;\n  --accessible-track: #d0dae5;\n  --accessible-disabled: #e1e6ed;\n  --accessible-warning: #fff3cc;\n}\n\n/* The opaque surfaces keep text contrast independent of the wallpaper. */\n:host([data-color-mode=\"accessible\"]) #quota-label,\n:host([data-color-mode=\"accessible\"]) #bubble,\n:host([data-color-mode=\"accessible\"]) #notice {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border-color: var(--accessible-line) !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n  -webkit-backdrop-filter: none !important;\n}\n\n/* 普通气泡外框仅作装饰，控制与提醒仍保留清晰边界。 */\n:host([data-color-mode=\"accessible\"]) #bubble[data-tone=\"normal\"] {\n  border-color: var(--accessible-divider) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #quota-label::before,\n:host([data-color-mode=\"accessible\"]) #quota-label::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #compact-product,\n:host([data-color-mode=\"accessible\"]) #items .quota-name,\n:host([data-color-mode=\"accessible\"]) .detail-primary {\n  color: var(--accessible-text) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items .quota-value,\n:host([data-color-mode=\"accessible\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #secondary-value {\n  color: var(--quota-value-color, var(--accessible-text)) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-period,\n:host([data-color-mode=\"accessible\"]) .summary-period,\n:host([data-color-mode=\"accessible\"]) .detail-secondary,\n:host([data-color-mode=\"accessible\"]) .compact-collapse,\n:host([data-color-mode=\"accessible\"]) #secondary-reset,\n:host([data-color-mode=\"accessible\"]) #quota-label #items li::after {\n  color: var(--accessible-muted) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .summary-badge,\n:host([data-color-mode=\"accessible\"]) .period-pill {\n  color: var(--accessible-blue) !important;\n  border-color: var(--accessible-line) !important;\n  background: var(--accessible-surface) !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #reset-credits .detail-primary {\n  color: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-bar,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-bar {\n  background: var(--accessible-track) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--quota-progress-color, var(--accessible-blue)) !important;\n}\n\n/* Severity words distinguish low and urgent even when their hue is identical. */\n:host([data-color-mode=\"accessible\"]) #quota-label:is([data-severity=\"low\"], [data-severity=\"urgent\"]),\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-value,\n:host([data-color-mode=\"accessible\"]) #summary:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) #message {\n  color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble::before,\n:host([data-color-mode=\"accessible\"]) #bubble::after {\n  background-color: var(--accessible-panel) !important;\n  border-color: var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"])::after {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button {\n  color: var(--accessible-on-accent) !important;\n  background: var(--accessible-blue) !important;\n  border-color: transparent;\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button + button {\n  color: var(--accessible-text) !important;\n  background: var(--accessible-raised) !important;\n  border-color: var(--accessible-line);\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) .chat-panel {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border: 0;\n}\n\n:host([data-color-mode=\"accessible\"]) button:disabled,\n:host([data-color-mode=\"accessible\"]) #actions button:disabled {\n  opacity: 1 !important;\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-disabled) !important;\n  box-shadow: inset 0 0 0 1px var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button:disabled {\n  border-color: var(--accessible-line);\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) button:focus-visible,\n:host([data-color-mode=\"accessible\"]) #quota-label:focus-visible {\n  outline: 2px solid var(--accessible-yellow) !important;\n  outline-offset: 2px;\n}\n\n:host([data-color-mode=\"accessible\"][data-input-mode=\"keyboard\"]) .composer:focus-within {\n  outline: 2px solid var(--accessible-blue);\n  outline-offset: -2px;\n}\n\n:host([data-color-mode=\"accessible\"]) textarea::placeholder {\n  opacity: 1;\n  color: var(--accessible-muted) !important;\n}\n\n/* Approved notes high-contrast labels and count badge. Scope the text token to\n * notes so filled controls in chat and API keep their on-accent text. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) {\n  --accent-text: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) .group-count {\n  background: var(--accessible-raised);\n  color: var(--accessible-text);\n  border: 1px solid var(--accessible-line);\n}\n\n/* Approved customization high-contrast palette; artwork and hue pickers keep\n * their own colors. These tokens apply identically in green and blue themes. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) {\n  --surface: var(--accessible-panel) !important;\n  --raised: var(--accessible-surface);\n  --input: var(--accessible-panel);\n  --accent-text: var(--accessible-blue) !important;\n  --selected: var(--accessible-raised);\n  --selected-line: var(--accessible-line);\n  --primary: var(--accessible-blue);\n  --primary-hover: var(--accessible-blue);\n  --primary-text: var(--accessible-on-accent);\n  --secondary: var(--accessible-surface);\n  --disabled: var(--accessible-surface);\n  --disabled-text: var(--accessible-muted);\n  --panel-wash: var(--accessible-panel);\n  --range-track: var(--accessible-line);\n  --range-thumb-edge: var(--accessible-line);\n  --shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .segmented:not(.preview-mode) button[aria-pressed=\"true\"] {\n  box-shadow: inset 0 0 0 1px var(--accessible-line);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option[aria-pressed=\"true\"] {\n  border: 2px solid var(--accessible-blue);\n  box-shadow: none;\n}\n\n/* Decorative containers stay quiet; inputs and selected choices retain contrast. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .stage,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .color-editor,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .manual-controls,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .source-switch,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .pet-card:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button:not([aria-pressed=\"true\"]) {\n  border-color: var(--accessible-divider);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button[aria-pressed=\"true\"] {\n  border-color: var(--accessible-blue);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .toast {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) button:disabled {\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-surface) !important;\n  opacity: 1;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .primary-button {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host {\n  color-scheme: light; --detail-ink: #252b34; --detail-muted: #555e6a; --detail-subtle: #505965; --detail-line: rgba(69,84,103,.10); --detail-blue: #356bbf; --detail-warning: #b84b0f; --detail-count: rgba(73,125,202,.10); --detail-count-ink: #446caa;\n  --detail-surface: rgba(244,249,255,.94);\n  --detail-bg: radial-gradient(circle at 13% -12%,rgba(255,255,255,.65),transparent 35%), radial-gradient(circle at 104% 108%,rgba(116,178,241,.18),transparent 35%), linear-gradient(145deg,rgba(255,255,255,.52),rgba(243,248,255,.17)), var(--detail-surface);\n  --detail-solid-bg: linear-gradient(145deg,#ffffff,#f7fbff 48%,#edf4ff);\n  --detail-edge: rgba(255,255,255,.68);\n  --detail-bevel: inset 0 1px 0 rgba(255,255,255,.94), inset 0 -1px 3px rgba(126,160,197,.18);\n}\n:host([data-resolved-appearance=\"dark\"]) {\n  color-scheme: dark; --detail-ink: #f5f7fa; --detail-muted: #c5d1df; --detail-subtle: #c5d1df; --detail-line: rgba(197,209,223,.12); --detail-blue: #aac9fb; --detail-warning: #ffad6b; --detail-count: rgba(154,194,252,.10); --detail-count-ink: #b8d1f3;\n  --detail-surface: rgba(26,34,45,.96);\n  --detail-bg: radial-gradient(circle at 13% -12%,rgba(255,255,255,.04),transparent 36%), radial-gradient(circle at 104% 108%,rgba(83,145,217,.12),transparent 36%), linear-gradient(145deg,rgba(255,255,255,.12),rgba(255,255,255,.035)), var(--detail-surface);\n  --detail-solid-bg: linear-gradient(145deg,#253343,#1f2c3b 48%,#182432);\n  --detail-edge: rgba(175,207,245,.24);\n  --detail-bevel: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 3px rgba(129,169,216,.12);\n}\n* { box-sizing: border-box; }\n:host, .app-body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }\n.app-body { font-family: -apple-system,BlinkMacSystemFont,\"SF Pro Display\",\"PingFang SC\",sans-serif; -webkit-font-smoothing: antialiased; color: var(--detail-ink); }\n#details-panel { width: 100%; height: 100%; margin: 0; overflow-y: auto; overflow-x: hidden; padding: 16px 18px 13px; border: 1px solid var(--detail-edge); border-radius: 16px; background: var(--detail-bg); box-shadow: var(--detail-bevel); backdrop-filter: blur(24px) saturate(175%) contrast(1.02); -webkit-backdrop-filter: blur(24px) saturate(175%) contrast(1.02); }\n.panel-header { display: flex; align-items: center; gap: 8px; min-height: 24px; }\nh1 { margin: 0; font-size: 14px; font-weight: 650; line-height: 24px; display: flex; align-items: center; gap: 8px; white-space: nowrap; }\nh1:focus { outline: 0; }\n.title-product { font-size: 10px; font-weight: 600; letter-spacing: .04em; color: var(--detail-subtle); }\n.panel-tools { display: flex; align-items: center; gap: 4px; margin-left: auto; }\nbutton { appearance: none; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }\nbutton:focus-visible { outline: 2px solid var(--detail-blue); outline-offset: 2px; border-radius: 4px; }\n#details-close { width: 24px; height: 24px; border-radius: 7px; font-size: 18px; color: var(--detail-subtle); line-height: 20px; }\n#details-close:hover { background: rgba(88,118,159,.08); }\n#details-back { font-size: 11px; line-height: 18px; font-weight: 500; color: var(--detail-blue); padding: 3px 4px; }\n#details-read-all { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 99px; font-size: 10px; line-height: 18px; color: var(--detail-muted); background: color-mix(in srgb, var(--detail-muted) 8%, transparent); white-space: nowrap; }\n#details-read-all svg { width: 14px; height: 14px; flex: none; }\n#details-read-all:hover { background: color-mix(in srgb, var(--detail-muted) 13%, transparent); }\n:host([data-color-mode=\"accessible\"]) #details-read-all { background: color-mix(in srgb, var(--accessible-muted) 8%, var(--accessible-surface)); }\n:host([data-color-mode=\"accessible\"]) #details-read-all:hover { background: color-mix(in srgb, var(--accessible-muted) 13%, var(--accessible-surface)); }\n#details-read-all:disabled { opacity: .6; cursor: default; }\n[hidden] { display: none !important; }\n.activity-count { min-width: 21px; height: 21px; padding: 0 5px; display: inline-flex; justify-content: center; align-items: center; background: var(--detail-count); color: var(--detail-count-ink); border: 0; border-radius: 7px; font-size: 11px; font-weight: 600; line-height: 12px; }\n.empty-state { margin: 0; padding: 18px 0; text-align: center; color: var(--detail-muted); font-size: 11px; line-height: 18px; }\n.activity-list { margin: 8px 0 0; padding: 0; list-style: none; }\n.activity-list li { position: relative; }\n.activity-list li + li::before { content: \"\"; position: absolute; left: 39px; right: 0; top: 0; height: 1px; background: var(--detail-line); }\n.activity-item { display: flex; align-items: center; gap: 11px; width: 100%; text-align: left; padding: 8px 0; }\n.activity-item:hover .activity-copy b { color: var(--detail-blue); }\n.activity-icon { flex: none; width: 28px; height: 28px; display: flex; justify-content: center; align-items: center; background: rgba(70,123,208,.07); color: var(--detail-blue); border-radius: 9px; }\n.activity-icon svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }\n.activity-copy { min-width: 0; display: block; }\n.activity-copy b { display: block; font-size: 12px; font-weight: 600; line-height: 18px; overflow-wrap: anywhere; }\n.activity-copy small { display: block; font-size: 10px; line-height: 14px; color: var(--detail-subtle); }\n.unread-marker { width: 5px; height: 5px; background: var(--detail-blue); border-radius: 50%; margin-left: auto; flex: none; }\n.panel-note { margin: 8px 0 0; padding-top: 8px; border-top: 1px solid var(--detail-line); color: var(--detail-subtle); font-size: 9px; line-height: 14px; }\n.trend-tabs { display: flex; gap: 2px; margin-left: auto; }\n.trend-tabs button { padding: 3px 8px; font-size: 11px; line-height: 16px; border-radius: 99px; color: var(--detail-subtle); }\n.trend-tabs button[aria-pressed=\"true\"] { background: var(--detail-count); color: var(--detail-blue); }\n.trend-stats { display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; margin-top: 18px; align-items: end; }\n.trend-stats p { margin: 0; display: flex; flex-direction: column; gap: 4px; }\n.trend-stats strong { font-size: 32px; line-height: 34px; font-weight: 700; letter-spacing: -.055em; font-variant-numeric: tabular-nums; }\n.trend-stats .time-value { font-size: 24px; line-height: 30px; }\n.trend-stats p span { color: var(--detail-subtle); font-size: 11px; line-height: 16px; font-weight: 500; }\n.trend-pace { padding-bottom: 3px; font-size: 11px; line-height: 16px; font-weight: 500; color: var(--detail-subtle); white-space: nowrap; }\n.trend-pace.balanced { color: var(--detail-blue); }\n.trend-pace.fast { color: var(--detail-warning); }\n.chart-meta { margin-top: 17px; display: flex; justify-content: space-between; align-items: center; gap: 6px 8px; flex-wrap: wrap; }\n.chart-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 9px; line-height: 14px; color: var(--detail-subtle); }\n.chart-legend span { display: flex; align-items: center; gap: 4px; }\n.chart-legend i { width: 12px; height: 2px; background: var(--detail-blue); }\n.chart-legend .time-line { height: 0; border-top: 1px dashed var(--detail-subtle); background: none; opacity: .3; }\n.chart-legend .unrecorded-line { height: 0; border-top: 1.5px dashed var(--detail-blue); background: none; opacity: .7; }\n.chart-updated { font-size: 11px; line-height: 18px; color: var(--detail-subtle); font-weight: 500; }\n.trend-chart { display: block; width: 100%; height: auto; margin-top: 4px; overflow: visible; }\n.trend-chart text { font-size: 10px; fill: var(--detail-subtle); }\n.trend-chart .axis { stroke: var(--detail-line); fill: none; stroke-width: 1; }\n.trend-chart .observed-area { fill: var(--detail-count); }\n.trend-chart .observed-line { fill: none; stroke: var(--detail-blue); stroke-width: 2; }\n.trend-chart .point { fill: var(--detail-blue); }\n.trend-chart .unrecorded-line { fill: none; stroke: var(--detail-blue); stroke-width: 1.5; stroke-dasharray: 4 3; opacity: .7; }\n.trend-chart .time-path { fill: none; stroke: var(--detail-subtle); stroke-width: 1; stroke-dasharray: 2 4; opacity: .3; }\n.trend-chart .now { stroke: var(--detail-line); stroke-width: 1; }\n.forecast-note { display: grid; grid-template-columns: 20px minmax(0,1fr) auto; gap: 8px; margin-top: 12px; padding: 10px; background: rgba(83,124,179,.055); border-radius: 7px; align-items: center; }\n.forecast-symbol { font-size: 16px; line-height: 20px; }\n.forecast-copy b { display: block; font-size: 11px; line-height: 17px; font-weight: 600; }\n.forecast-copy p { margin: 3px 0 0; font-size: 11px; line-height: 16px; color: var(--detail-subtle); }\n.forecast-badge { font-size: 11px; line-height: 17px; font-weight: 500; color: var(--detail-subtle); }\n.panel-bottom { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--detail-line); display: flex; justify-content: space-between; gap: 10px; font-size: 11px; line-height: 16px; color: var(--detail-subtle); }\n.panel-bottom p { margin: 0; }\n.panel-bottom b { display: block; margin-top: 3px; color: var(--detail-ink); font-size: 11px; font-weight: 500; }\n.reset-link { padding: 0; font-size: 11px; }\n.reset-link b { display: inline; margin: 0; }\n.reset-chevron { margin-left: 4px; font-size: 12px; opacity: .7; }\n.reset-link .expiry { display: block; font-size: 11px; line-height: 16px; margin-top: 3px; }\n.reset-summary { margin: 15px 0 0; text-align: center; font-size: 11px; line-height: 18px; color: var(--detail-subtle); }\n.reset-summary strong { display: inline; margin: 0 3px; font-size: 28px; line-height: 30px; letter-spacing: -.04em; color: var(--detail-ink); }\n.reset-summary .positive-count, .reset-link .positive-count { color: var(--detail-blue); }\n.reset-summary small { display: block; margin-top: 6px; font-size: 11px; line-height: 16px; }\n.opportunity-list { margin: 13px 0 0; padding: 0; list-style: none; }\n.opportunity-list li { display: grid; grid-template-columns: 40px minmax(0,1fr) auto; align-items: center; gap: 10px; min-height: 38px; border-bottom: 1px solid var(--detail-line); font-size: 11px; line-height: 16px; }\n.opportunity-list li:last-child { border-bottom: 0; }\n.opportunity-list .table-head { min-height: 24px; font-size: 11px; font-weight: 500; color: var(--detail-subtle); }\n.opportunity-list .opportunity-status { font-size: 11px; font-weight: 500; color: var(--detail-subtle); white-space: nowrap; }\n.opportunity-history { margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--detail-line); font-size: 11px; line-height: 16px; color: var(--detail-subtle); }\n.opportunity-history summary { cursor: pointer; }\n.opportunity-history li { min-height: 32px; font-size: 11px; }\n.balance-summary { margin: 20px 0 8px; text-align: left; }\n.balance-summary .balance-caption { margin: 0 0 5px; color: var(--detail-subtle); font-size: 10px; line-height: 15px; }\n.balance-value { display: flex; align-items: baseline; flex-wrap: wrap; font-size: 32px; line-height: 38px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -.04em; }\n.balance-whole { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }\n.balance-decimal { font-size: 20px; line-height: 24px; font-weight: 600; color: var(--detail-subtle); }\n.balance-state { display: block; font-size: 20px; line-height: 28px; font-weight: 600; color: var(--detail-ink); }\n.balance-status { margin: 7px 0 0; font-size: 10px; line-height: 15px; color: var(--detail-subtle); }\n.balance-status.blocked { color: var(--detail-warning); }\n:host([data-color-mode=\"accessible\"]) { --detail-ink: var(--accessible-text); --detail-muted: var(--accessible-muted); --detail-subtle: var(--accessible-muted); --detail-blue: var(--accessible-blue); --detail-warning: var(--accessible-yellow); --detail-line: rgba(197,209,223,.12); --detail-count: rgba(143,201,255,.10); --detail-count-ink: var(--accessible-blue); }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) { --detail-line: rgba(69,84,103,.10); --detail-count: rgba(7,86,155,.08); }\n:host([data-color-mode=\"accessible\"]) #details-panel { border-color: rgba(197,209,223,.16); background: linear-gradient(145deg,#182432,#141f2a 48%,#101820); box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; }\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) #details-panel { border-color: rgba(69,84,103,.14); background: linear-gradient(145deg,#fff,#f7fbff 48%,#eff5ff); }\n:host([data-color-mode=\"accessible\"]) .trend-pace.fast::before { content: \"!\"; width: 9px; height: 9px; margin-right: 3px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid currentColor; border-radius: 50%; font-size: 8px; vertical-align: 1px; }\n@media (prefers-reduced-transparency: reduce) { #details-panel { background: var(--detail-solid-bg); backdrop-filter: none; -webkit-backdrop-filter: none; } }\n@media (max-width: 340px) { #details-panel { padding: 14px 12px 11px; } .trend-stats { gap: 7px; } .trend-tabs button { padding: 3px 5px; } }\n#details-panel { -webkit-app-region: drag; }\n#details-panel :is(button, a, summary, input, textarea, select, [role=\"button\"]) { -webkit-app-region: no-drag; }\n.forecast-note.safe .forecast-copy b { color: var(--detail-blue); }\n.forecast-note.risk .forecast-copy b { color: var(--detail-warning); }\n\n/* Confirmed trend views and expiry reminders. */\n.chart-block{position:relative;display:flow-root}\n.chart-meta{flex-wrap:nowrap;min-height:18px}\n.chart-view-switch{display:flex;align-items:center;gap:14px}\n.chart-view-switch button{position:relative;display:flex;align-items:center;height:18px;padding:0;color:var(--detail-subtle);font-size:11px;line-height:18px;font-weight:500;white-space:nowrap}\n.chart-view-switch button[aria-selected=true]{color:var(--detail-blue)}\n.chart-view-switch button[aria-selected=true]::after{content:'';position:absolute;left:50%;bottom:-2px;width:12px;height:1.3px;transform:translateX(-50%);border-radius:1px;background:currentColor}\n.chart-view-switch button:hover{color:var(--detail-blue)}\n.chart-actions{display:flex;align-items:center;gap:7px;height:18px;white-space:nowrap}\n.chart-status{font-size:11px;line-height:18px;font-weight:500;color:var(--detail-subtle)}\n.chart-status:empty{display:none}\n.chart-help{position:relative;color:var(--detail-subtle)}\n.chart-help summary{display:flex;align-items:center;justify-content:center;width:18px;height:18px;list-style:none;cursor:pointer;font-size:12px}\n.chart-help summary::-webkit-details-marker{display:none}\n.chart-help summary:hover,.chart-help[open] summary{color:var(--detail-blue)}\n.chart-help summary:focus-visible{outline:1px solid var(--detail-blue);outline-offset:2px;border-radius:50%}\n.chart-help-body{position:absolute;right:0;top:23px;z-index:2;width:216px;padding:10px 12px;border:1px solid var(--detail-line);border-radius:8px;background:#f8fbff;box-shadow:0 5px 18px #00000012;white-space:normal;font-size:11px;line-height:1.5}\n:host([data-resolved-appearance=dark]) .chart-help-body{background:#1a222d}\n.chart-meanings{display:grid;grid-template-columns:70px 1fr;gap:6px 8px;margin:0}\n.chart-meanings dt{color:var(--detail-ink);font-weight:500;white-space:nowrap}\n.chart-meanings dd{margin:0;white-space:nowrap}\n.chart-help-foot{margin:8px 0 0;font-size:11px;color:var(--detail-subtle)}\n.trend-chart .unrecorded-line{stroke-linecap:round;stroke-linejoin:round;stroke-width:1.35;stroke-dasharray:3 3.5}\n.trend-chart .time-path{stroke-linecap:round}\n.trend-chart .point{opacity:0}\n.trend-chart .point.endpoint,.trend-chart .point:hover{opacity:1}\n.daily-chart .axis{stroke-opacity:.6;stroke-width:.7}\n.daily-chart .daily-line{fill:none;stroke:var(--detail-blue);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}\n.daily-chart .daily-line.partial{stroke-dasharray:3 3.5;opacity:.55}\n.daily-chart .daily-point{fill:var(--detail-surface);stroke:var(--detail-blue);stroke-width:1.3}\n.daily-chart .daily-point.latest{fill:var(--detail-blue)}\n.daily-chart .daily-value{fill:var(--detail-ink);font-size:10px;font-weight:500;font-variant-numeric:tabular-nums}\n.daily-chart .daily-value.latest{fill:var(--detail-blue)}\n.daily-chart .daily-secondary{font-size:9px;font-weight:500;fill:var(--detail-subtle)}\n.daily-chart .daily-empty{font-size:9px;fill:var(--detail-subtle)}\n:host([data-color-mode=accessible]) .daily-chart .daily-line.partial{opacity:.8}\n.reset-event-guide{fill:none;stroke:var(--detail-warning);stroke-width:.65;stroke-dasharray:1.5 3;opacity:.25}\n.reset-markers{position:absolute;inset:0;pointer-events:none}\n.reset-event{position:absolute;top:7px;width:24px;height:24px;transform:translateX(-50%)}\n.reset-event-trigger{position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;list-style:none;cursor:pointer;color:var(--detail-warning);pointer-events:auto;border-radius:50%}\n.reset-event-trigger::-webkit-details-marker{display:none}\n.reset-event-trigger svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}\n.reset-event-trigger:hover,.reset-event[open] .reset-event-trigger{background:rgba(167,124,57,.09)}\n.reset-event-trigger:focus-visible{outline:1px solid currentColor;outline-offset:1px}\n.reset-event-count{position:absolute;right:0;top:0;font-size:9px;line-height:11px;background:var(--detail-surface);padding:0 1px}\n.reset-event-popup{position:absolute;top:27px;z-index:3;width:182px;max-height:180px;overflow-y:auto;padding:9px 11px;pointer-events:auto;background:#f8fbff;border:1px solid var(--detail-line);border-radius:8px;box-shadow:0 5px 18px #00000012;color:var(--detail-subtle);font-size:11px;line-height:16px}\n:host([data-resolved-appearance=dark]) .reset-event-popup{background:#1a222d}\n.reset-event-heading{display:block;margin-bottom:3px;font-size:11px;color:var(--detail-ink);font-weight:600}\n.reset-event-time{display:block;font-variant-numeric:tabular-nums}\n.reset-event-balance{display:flex;justify-content:space-between;align-items:baseline;margin-top:5px}\n.reset-event-balance b{font-size:12px;color:var(--detail-ink);font-weight:600}\n.reset-event-popup small{display:block;margin-top:3px;font-size:11px}\n\n/* ZCode source controls stay in the content area; Codex retains its period tabs. */\n#details-panel[data-source=\"zcode\"] .panel-tools { flex: none; }\n.zcode-bucket-selector { min-width: 0; margin-top: 13px; }\n.zcode-plan-heading { display: flex; align-items: center; gap: 7px; margin: 0 0 8px; color: var(--detail-muted); font-size: 12px; line-height: 18px; font-weight: 600; }\n.zcode-plan-scope { flex: none; padding: 1px 6px; border-radius: 5px; color: var(--detail-blue); background: var(--detail-count); font-size: 10px; line-height: 16px; font-weight: 500; }\n.zcode-bucket-grid { display: flex; gap: 6px; max-width: 100%; padding: 2px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; }\n.zcode-bucket-button { flex: none; min-width: 0; max-width: 100%; box-sizing: border-box; overflow: hidden; text-overflow: ellipsis; min-height: 32px; padding: 6px 10px; border: 1px solid var(--detail-line); border-radius: 7px; font-size: 12px; line-height: 17px; color: var(--detail-muted); white-space: nowrap; }\n.zcode-bucket-button:hover { background: var(--detail-count); }\n.zcode-bucket-button[aria-pressed=\"true\"] { color: var(--detail-blue); background: var(--detail-count); border-color: color-mix(in srgb,var(--detail-blue) 45%,transparent); font-weight: 650; }\n.zcode-bucket-selector.has-shared-plan { display: flex; align-items: center; justify-content: space-between; gap: 10px; }\n.has-shared-plan .zcode-plan-heading { flex: none; margin: 0; font-size: 11px; }\n.has-shared-plan .zcode-bucket-grid { flex: 0 1 auto; min-width: 0; gap: 2px; padding: 3px; border-radius: 9px; background: var(--detail-count); scrollbar-width: none; }\n.has-shared-plan .zcode-bucket-button { min-height: 28px; padding: 4px 9px; border-color: transparent; font-size: 11px; line-height: 17px; }\n.has-shared-plan .zcode-bucket-button[aria-pressed=\"true\"] { background: var(--detail-surface); border-color: var(--detail-line); box-shadow: 0 1px 3px rgba(26,45,73,.06); }\n.zcode-stats { grid-template-columns: 1fr 1.3fr auto; gap: 8px; }\n.zcode-stats.no-deadline { grid-template-columns: 1fr auto; }\n.zcode-stats .zcode-countdown { font-size: 18px; line-height: 30px; letter-spacing: -.02em; white-space: nowrap; }\n.zcode-cycle-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; min-width: 0; }\n.zcode-usage-note { color: var(--detail-subtle); font-size: 10px; line-height: 16px; white-space: nowrap; }\n.zcode-usage-note::before { content: '·'; margin-right: 6px; color: var(--detail-muted); }\n#details-panel[data-source=\"zcode\"] .forecast-badge { white-space: normal; max-width: 55px; text-align: center; }\n#details-panel[data-source=\"zcode\"] .forecast-copy { min-width: 0; }\n#details-panel[data-source=\"zcode\"] .chart-block > .empty-state { min-height: 130px; display: grid; place-content: center; }\n#details-panel[data-source=\"zcode\"] .panel-bottom { align-items: baseline; gap: 7px; }\n#details-panel[data-source=\"zcode\"] .panel-bottom p { display: flex; gap: 5px; align-items: baseline; min-width: 0; white-space: nowrap; }\n#details-panel[data-source=\"zcode\"] .panel-bottom b { display: inline; margin: 0; }\n#details-panel[data-source=\"zcode\"] .panel-bottom .reset-link { flex: none; }\n#details-panel[data-source=\"zcode\"] .trend-pace.fast { color: var(--detail-warning); }\n#details-panel[data-source=\"zcode\"] .trend-pace.balanced { color: var(--detail-blue); }\n#details-panel[data-source=\"zcode\"] .trend-pace.slow { color: #287b50; }\n#details-panel[data-source=\"zcode\"] .trend-pace.unknown { color: var(--detail-subtle); }\n:host([data-resolved-appearance=\"dark\"]) #details-panel[data-source=\"zcode\"] .trend-pace.slow { color: #87cba2; }\n.zcode-quota-group { margin-top: 14px; }\n.zcode-quota-group-title { display: flex; align-items: center; gap: 7px; margin: 0 0 8px; color: var(--detail-muted); font-size: 12px; line-height: 18px; font-weight: 600; overflow-wrap: anywhere; }\n.zcode-quota-list { display: grid; gap: 10px; list-style: none; padding: 0; margin: 0; }\n.zcode-quota-bucket { border: 1px solid var(--detail-line); border-radius: 12px; overflow: hidden; background: color-mix(in srgb,var(--detail-blue) 4%,transparent); }\n.zcode-quota-row { display: block; width: 100%; padding: 12px 13px 11px; text-align: left; }\n.zcode-quota-row:hover,.zcode-quota-row:focus-visible { border-radius: inherit; background: linear-gradient(135deg,rgba(255,255,255,.94),rgba(236,239,244,.72)); box-shadow: inset 0 1px 0 rgba(255,255,255,.95); }\n.zcode-quota-bucket:has(>.zcode-quota-row:hover),.zcode-quota-bucket:has(>.zcode-quota-row:focus-visible) { border-color: rgba(77,91,111,.40); box-shadow: 0 3px 10px rgba(38,48,63,.09); }\n:host([data-resolved-appearance=\"dark\"]) .zcode-quota-row:hover,:host([data-resolved-appearance=\"dark\"]) .zcode-quota-row:focus-visible { background: linear-gradient(135deg,rgba(224,231,241,.14),rgba(182,194,212,.08)); box-shadow: inset 0 1px 0 rgba(255,255,255,.12); }\n:host([data-resolved-appearance=\"dark\"]) .zcode-quota-bucket:has(>.zcode-quota-row:hover),:host([data-resolved-appearance=\"dark\"]) .zcode-quota-bucket:has(>.zcode-quota-row:focus-visible) { border-color: rgba(203,216,234,.38); box-shadow: 0 3px 10px rgba(0,0,0,.14); }\n:host([data-color-mode=\"accessible\"]) .zcode-quota-row:hover,:host([data-color-mode=\"accessible\"]) .zcode-quota-row:focus-visible { background: var(--detail-count); box-shadow: inset 0 0 0 1px var(--detail-blue); }\n.zcode-quota-heading { display: flex; align-items: center; gap: 7px; font-size: 12px; line-height: 18px; }\n.zcode-quota-heading b { min-width: 0; overflow-wrap: anywhere; font-weight: 600; }\n.zcode-quota-heading strong { margin-left: auto; flex: none; font-size: 28px; line-height: 34px; letter-spacing: -.04em; color: var(--detail-blue); font-variant-numeric: tabular-nums; }\n.zcode-quota-heading .reset-chevron { flex: none; margin-left: 2px; color: var(--detail-subtle); opacity: .55; }\n.zcode-quota-progress { display: block; height: 4px; margin: 9px 0 8px; border-radius: 3px; background: var(--detail-count); overflow: hidden; }\n.zcode-quota-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--detail-blue); opacity: .72; }\n.zcode-quota-row-deadline { display: flex; align-items: center; gap: 5px; margin-top: 8px; color: var(--detail-subtle); font-size: 10px; line-height: 16px; font-variant-numeric: tabular-nums; }\n.zcode-quota-row-deadline svg { flex: none; width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; opacity: .75; }\n.zcode-quota-values { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 2px 8px; color: var(--detail-subtle); font-size: 11px; line-height: 17px; font-variant-numeric: tabular-nums; }\n.zcode-quota-values > span { white-space: nowrap; }\n.zcode-quota-values > span:first-child { color: var(--detail-ink); font-weight: 500; }\n.zcode-quota-values > span:last-child { font-size: 10px; }\n.chart-help-body ul { margin: 0; padding-left: 16px; }\n.chart-help-body li + li { margin-top: 5px; }\n.reset-unavailable { display: flex; align-items: center; gap: 10px; padding: 14px; margin-top: 14px; border: 1px solid var(--detail-line); border-radius: 12px; background: var(--detail-count); }\n.reset-unavailable-icon { flex: none; width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.3; color: var(--detail-muted); }\n.reset-unavailable-copy { min-width: 0; }\n.reset-unavailable-title { display: block; font-size: 12px; font-weight: 600; line-height: 18px; }\n.reset-unavailable-description { margin: 4px 0 0; color: var(--detail-muted); font-size: 11px; line-height: 18px; }\n.opportunity-history-note { margin: 8px 0 0; color: var(--detail-muted); font-size: 11px; line-height: 18px; }\n\n/* One quiet metadata line; actual upcoming expiry gets restrained emphasis. */\n.credit-notes { display:grid; grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr); align-items:center; gap:3px 9px; border-top:1px solid var(--detail-line); padding-top:9px; margin-top:10px; font-size:10px; line-height:17px; font-weight:400; font-variant-numeric:tabular-nums; }\n.credit-notes > span { min-width:0; overflow-wrap:anywhere; }\n.credit-note-separator { align-self:center; flex:none; width:1px; height:10px; background:var(--detail-line); }\n#expiry-block[data-warning=\"true\"] { color:#a25a25; font-weight:600; }\n:host([data-appearance=\"dark\"]) #expiry-block[data-warning=\"true\"] { color:#edb47b; }\n@media(prefers-color-scheme:dark) { :host([data-appearance=\"system\"]) #expiry-block[data-warning=\"true\"] { color:#edb47b; } }\n\n#refresh-note { text-align:left; }\n#expiry-block { text-align:right; }\n\n/* Keep the data explanation close to its trigger without a large reading panel. */\n.chart-help-body { width:196px; padding:8px 10px; font-size:10px; line-height:1.45; }\n.chart-help-body li + li { margin-top:3px; }\n\n/* 暮光紫只替换界面色板；宠物、额度语义色与色弱配色保持各自的规则。 */\n:host([data-ui-theme=purple][data-color-mode=standard]) {\n  --theme-surface:#fff; --theme-text:#292533; --theme-muted:#7a7285; --theme-line:#e7e1ed;\n  --surface:var(--theme-surface); --panel:var(--theme-surface); --input:var(--theme-surface);\n  --text:var(--theme-text); --muted:var(--theme-muted); --line:var(--theme-line);\n  --bg:#f6f3f9; --raised:#f5f1f8; --accent:#8065a5; --accent-text:#6b518e;\n  --selected:#eee8f7; --selected-line:#d5c8e7; --primary:#eae3f4; --primary-hover:#dfd4ee; --primary-text:#65507f;\n  --secondary:#f3eff7; --disabled:#efecf3; --disabled-text:#9b94a5; --stripe:var(--accent); --completed-fill:#8065a5;\n  --user:var(--selected); --hover:var(--selected); --control:#eee8f4; --control-edge:#cec1df55; --control-hover:#e3d9ef;\n  --control-selected:#fff; --control-selected-edge:#bda8d44d; --nav-active:#ffffff8f;\n  --panel-edge:#e5ddeb; --panel-wash:linear-gradient(180deg,#eee7f7 0,#faf7fd 64px,var(--surface) 130px);\n  --wash:var(--panel-wash); --ui-accent:var(--accent-text); --ui-text:var(--text); --ui-muted:var(--muted);\n  --canvas:radial-gradient(ellipse at 0 16%,#e8dcf5 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#f4e7f2 0,transparent 62%),#f2eef8;\n  --about-wash:radial-gradient(ellipse at 0 16%,#e8dcf5 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#f4e7f2 0,transparent 62%);\n  --title-wash:linear-gradient(110deg,#8065a5 15%,#a18abd 50%,#a478a3 88%);\n  --beam-a:#a68bcd; --beam-b:#c5ace9; --beam-c:#e3d7f3;\n  --detail-blue:var(--accent-text); --detail-count:#8065a51a; --detail-count-ink:var(--accent-text);\n  --detail-surface:#f8f5fdf0; --detail-solid-bg:linear-gradient(145deg,#fff,#faf7fd 48%,#f0e9f8);\n  --detail-bg:var(--detail-solid-bg); --detail-line:var(--theme-line); --detail-edge:#ffffffad;\n  --range-track:#ece5f4; --range-thumb-edge:#d4c5e4;\n}\n:host([data-ui-theme=purple][data-color-mode=standard]:is([data-notes-appearance=dark],[data-theme=dark],[data-appearance=dark]:not([data-notes-appearance=light]):not([data-theme=light])),[data-resolved-appearance=dark]) {\n  color-scheme:dark;\n  --theme-surface:#25222e; --theme-text:#f3eff8; --theme-muted:#b6adbf; --theme-line:#494150;\n  --bg:#1c1923; --raised:#302a3b; --accent:#c8b5e3; --accent-text:#dfd0f2;\n  --selected:#473a57; --selected-line:#7d6894; --primary:#58466c; --primary-hover:#68527e; --primary-text:#f4eaff;\n  --secondary:#342e40; --disabled:#37313f; --disabled-text:#9b91a7;\n  --control:#3b3248; --control-edge:#9b82b635; --control-hover:#4b3e59;\n  --control-selected:#68527e; --control-selected-edge:#b79bce4d; --nav-active:#ffffff0d;\n  --panel-edge:#494150; --panel-wash:linear-gradient(180deg,#3b3048 0,#2e2839 52px,var(--surface) 130px);\n  --canvas:radial-gradient(ellipse at 0 16%,#3b304e 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#473142 0,transparent 62%),#25222e;\n  --about-wash:radial-gradient(ellipse at 0 16%,#3b304e 0,transparent 59%),radial-gradient(ellipse at 95% 70%,#473142 0,transparent 62%);\n  --sheet:#25222e25; --module:#302a3bc9; --module-edge:#9382a53d; --module-line:#9382a545;\n  --title-wash:linear-gradient(110deg,#c8b5e3 15%,#d7c6eb 50%,#deb9d9 88%);\n  --detail-count:#c8b5e31a; --detail-surface:#292330f0; --detail-solid-bg:linear-gradient(145deg,#30293a,#292330 48%,#25202e);\n  --detail-ink:var(--text); --detail-muted:var(--muted); --detail-subtle:var(--muted); --range-thumb-edge:#a88dbf;\n}\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.primary:not(.delete-confirm):not(.danger),.send-button,.primary-button,.consent-primary):enabled { background:var(--primary); color:var(--primary-text); border-color:transparent; }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.primary:not(.delete-confirm):not(.danger),.send-button,.primary-button,.consent-primary):hover:enabled { background:var(--primary-hover); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.primary:not(.delete-confirm):not(.danger),.send-button,.primary-button,.consent-primary):disabled { background:var(--disabled); color:var(--disabled-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.tabs .active,.filter-trigger[aria-expanded=true],.search-toggle[aria-expanded=true],.filter-popover button[aria-current=true],.move-option:has(input:checked)) { background:var(--selected); border-color:var(--selected-line); color:var(--accent-text); box-shadow:none; }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.note-identity,.reminder-label,.reminder-count,.note-status.is-open,.category-badge,.category-add,.filter-popover .view-check,.filter-popover .manage-entry,.move-option .current-label,.query-status[data-connected=true],.pin-button[aria-pressed=true],.favorite-button[aria-pressed=true],.note-tools .pinned-icon) { color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.note-status.is-open,.toast,.category-badge,.timing-shortcuts button) { background:var(--selected); color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.note-status.is-open::before,.note-identity i) { background:var(--accent); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.check.done,.check.done::before) { background:var(--completed-fill); border-color:var(--completed-fill); color:#fff; }\n:host([data-ui-theme=purple][data-color-mode=standard]) .check.done { background:transparent; }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(input[type=checkbox],input[type=radio]) { accent-color:var(--accent); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.panel,.note-toolbar,.reminder-card) { background:var(--panel-wash); border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .app-body[data-mode=note] { --surface:var(--theme-surface); --text:var(--theme-text); --muted:var(--theme-muted); --line:var(--theme-line); --stripe:var(--accent); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.desktop-note,.filter-popover,dialog) { background:var(--surface); border-color:var(--line); color:var(--text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.tabs,.search-box,.quick-add,.group-count) { background:var(--raised); border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.record,.section-heading,.category-fixed,.category-row,.row-actions,.reminder-card .secondary) { border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.secondary,.reminder-card .secondary,.row-actions button,.category-dialog .secondary) { background:var(--secondary); color:var(--text); border-color:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.filter-popover button,.category-fixed,.move-option,.category-name,.delete-copy) { color:var(--text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.menu-label,.view-count,.category-count,.fixed-meta,.note-category,.quick-category,.current-label,.move-note-title,.delete-detail,.icon-button,.filter-trigger,.tabs button) { color:var(--muted); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .tabs .active { color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.filter-popover button:hover,.move-option:hover,.category-row .icon-button:hover,.collapse-button:hover,.compact-actions .actions-list button:hover,.quick-add .quick-category-picker:hover,.quick-option:hover,.timing-shortcuts button:hover) { background:var(--hover); color:var(--accent-text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .note-meta-left .note-category { background:var(--raised); border-color:var(--line); color:var(--muted); }\n:host([data-ui-theme=purple][data-color-mode=standard]) .menu-divider { background:var(--line); }\n:host([data-ui-theme=purple][data-color-mode=standard]) :is(.category-rename,.field input,.field select,.field textarea,.category-form input) { background:var(--input); border-color:var(--selected-line); color:var(--text); }\n:host([data-ui-theme=purple][data-color-mode=standard]) #progress-text .completed-count { color:var(--accent-text); }\n\n/* The compact timer needs stronger functional text than decorative captions. */\n:host([data-ui-window=pomodoro][data-ui-theme=purple][data-color-mode=standard]){--muted:#61596c}\n:host([data-ui-window=pomodoro][data-ui-theme=purple][data-color-mode=standard][data-appearance=dark]){--muted:#c5bbd0}\n"}};
const scripts={"quota": ["credit-balance.js", "quota-label-renderer.js"], "details": ["credit-balance.js", "quota-trend-curve.js", "quota-daily-model.js", "details-popovers.js", "codex-details-renderer.js"], "workbuddy": ["workbuddy-label-renderer.js"], "workbuddyDetails": ["quota-trend-curve.js", "workbuddy-tasks-renderer.js", "details-popovers.js", "workbuddy-details-renderer.js"]};
const renderers={"credit-balance.js":function(document,window){
(function exposeCreditBalance(scope) {
  'use strict';
  function creditBalanceText(balance) {
    if (typeof balance !== 'string' || balance.length > 128 || !/^\d+(?:\.\d+)?$/u.test(balance)) return '暂未提供';
    const [integer, fraction = ''] = balance.split('.');
    const whole = integer.replace(/^0+(?=\d)/u, '');
    if (!/[1-9]/u.test(whole + fraction)) return '0.00';
    if (whole === '0' && !/[1-9]/u.test(fraction.slice(0, 2))) return '<0.01';
    const decimals = `${fraction}000`;
    let cents = BigInt(whole) * 100n + BigInt(decimals.slice(0, 2));
    if (Number(decimals[2]) >= 5) cents += 1n;
    const digits = cents.toString().padStart(3, '0');
    return `${digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/gu, ',')}.${digits.slice(-2)}`;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = creditBalanceText;
  else scope.petCreditBalanceText = creditBalanceText;
})(typeof window !== 'undefined' ? window : globalThis);

},"quota-label-renderer.js":function(document,window){
(function renderQuotaLabel() {
  const creditBalanceText = typeof window !== 'undefined' && typeof window.petCreditBalanceText === 'function'
    ? window.petCreditBalanceText : typeof require === 'function' ? require('./credit-balance') : () => '暂未提供';
  if (typeof module !== 'undefined' && module.exports) module.exports = { creditBalanceText };
  const states = new Map([
    ['disabled', 'Codex 联动已关闭'],
    ['connecting', '正在连接 Codex…'],
    ['connected', 'Codex 已连接'],
    ['ready', 'Codex 剩余额度'],
    ['stale', '额度已过期'],
    ['reset-wait', '等待额度更新'],
    ['period-missing', '当前账号未返回所选周期'],
    ['empty', '暂未返回可用额度'],
    ['missing', '未找到 Codex'],
    ['unauthenticated', 'Codex 尚未登录'],
    ['unsupported', '当前 Codex 暂不支持额度读取'],
    ['disconnected', 'Codex 未连接']
  ]);
  const zcodeStatuses = new Map([
    ['ZCODE_TEAM_SELECTION_REQUIRED', ['请选择团队', '请先在 ZCode 中选择完整的团队、项目和套餐，再刷新 ZCode 状态。']],
    ['ZCODE_TEAM_KEY_MISSING', ['团队待配置', '当前团队尚未配置可用 API Key，请在 ZCode 中完成团队配置，再刷新 ZCode 状态。']],
    ['ZCODE_TEAM_ACCESS_DENIED', ['团队权限不足', '当前账号无权使用所选团队或项目，请在 ZCode 中检查成员和席位权限，再刷新 ZCode 状态。']],
    ['ZCODE_QUOTA_QUERY_FAILED', ['额度查询失败', '暂时无法获取 ZCode 额度，请稍后刷新 ZCode 状态。']],
    ['ZCODE_QUOTA_UPDATE_FAILED', ['额度待更新', '本次额度查询失败，保留上次成功结果。请稍后刷新 ZCode 状态。']],
    ['ZCODE_CUSTOM_QUOTA_UNAVAILABLE', ['暂无额度数据', '已识别自定义供应商，可在聊天中查看模型；暂无可读取的额度数据。']]
  ]);
  const directionAndControl = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu;

  function record(value) {
    try { return value && typeof value === 'object' && !Array.isArray(value) ? value : null; }
    catch (_) { return null; }
  }

  function cleanText(value, max = 32) {
    if (typeof value !== 'string') return '';
    return Array.from(value.replace(directionAndControl, ' ').replace(/\s+/gu, ' ').trim())
      .slice(0, max).join('').trimEnd();
  }

  function bucketFields(item, sourceId) {
    if (sourceId !== 'zcode') return {};
    try { return {
      planName: cleanText(item.planName, 160),
      bucketId: typeof item.bucketId === 'string' && /^[^\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]{1,400}$/u.test(item.bucketId) ? item.bucketId : '',
      periodKind: ['one_time', 'expiry', 'daily', 'rolling', 'weekly', 'monthly', 'unknown'].includes(item.periodKind) ? item.periodKind : 'unknown',
      periodStart: Number.isSafeInteger(item.periodStart) && item.periodStart > 0 ? item.periodStart : null,
      total: Number.isFinite(item.total) && item.total >= 0 ? item.total : null,
      remainingUnits: Number.isFinite(item.remainingUnits) && item.remainingUnits >= 0 ? item.remainingUnits : null,
      usedUnits: Number.isFinite(item.usedUnits) && item.usedUnits >= 0 ? item.usedUnits : null,
      unit: typeof item.unit === 'string' ? item.unit.replace(/[^a-zA-Z\u4e00-\u9fff]/gu, '').slice(0, 16) : ''
    }; } catch (_) { return {}; }
  }

  function copyItem(value, sourceId = 'codex') {
    const item = record(value);
    if (!item) return null;
    let labelValue;
    let windowMinutes;
    let remaining;
    let resetsAt;
    let paceValue;
    try {
      labelValue = item.label;
      windowMinutes = item.windowMinutes;
      remaining = item.remaining;
      resetsAt = item.resetsAt;
      paceValue = item.pace;
    } catch (_) { return null; }
    const itemLabel = cleanText(labelValue, sourceId === 'zcode' ? 160 : 32);
    if (!itemLabel || (sourceId === 'zcode' ? windowMinutes !== null && (!Number.isFinite(windowMinutes) || windowMinutes <= 0) : !Number.isSafeInteger(windowMinutes) || windowMinutes <= 0) ||
      typeof remaining !== 'number' || !Number.isFinite(remaining) || remaining < 0 || remaining > 100) return null;
    return {
      label: itemLabel,
      windowMinutes,
      remaining,
      ...bucketFields(item, sourceId),
      pace: copyPace(paceValue),
      ...(Number.isSafeInteger(resetsAt) && resetsAt > 0 ? { resetsAt } : {})
    };
  }

  function copyPace(value) {
    try {
      const source = record(value);
      const state = source?.state;
      const percent = source?.remainingTimePercent;
      return { state: ['fast', 'balanced', 'slow'].includes(state) ? state : 'unknown',
        remainingTimePercent: typeof percent === 'number' && Number.isFinite(percent) && percent >= 0 && percent <= 100 ? percent : null };
    } catch (_) { return { state: 'unknown', remainingTimePercent: null }; }
  }

  function activityFields(source) {
    try {
      const activity = record(source.activity);
      const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
      return { activity: { runningCount: count(activity?.runningCount), unreadCount: count(activity?.unreadCount) } };
    } catch (_) { return { activity: { runningCount: null, unreadCount: null } }; }
  }

  function copyItems(value, sourceId = 'codex') {
    try { if (!Array.isArray(value)) return []; } catch (_) { return []; }
    let length;
    try { length = value.length; } catch (_) { return []; }
    const limit = Number.isSafeInteger(length) && length >= 0 ? Math.min(length, sourceId === 'zcode' ? 32 : 2) : 0;
    const items = [];
    for (let index = 0; index < limit; index += 1) {
      let raw;
      try { raw = value[index]; } catch (_) { continue; }
      const item = copyItem(raw, sourceId);
      if (item) items.push(item);
    }
    return items;
  }

  function extraCreditsFields(source, state) {
    try {
      const value = record(source.extraCredits);
      if (!value || !['balance', 'none', 'unlimited', 'unknown', 'stale'].includes(value.state)) return {};
      const balance = typeof value.balance === 'string' && value.balance.length <= 128 &&
        /^\d+(?:\.\d+)?$/.test(value.balance) ? value.balance : null;
      const creditState = state === 'stale' ? 'stale' : value.state === 'balance' && balance === null ? 'unknown' : value.state;
      return { extraCredits: { state: creditState,
        ...(creditState === 'balance' ? { balance } : {}),
        ...(state === 'ready' && value.usageStatus === 'blocked' ? { usageStatus: 'blocked' } : {}) } };
    } catch (_) { return {}; }
  }

  function numberFields(source) {
    try {
      if (source.display !== 'numbers') return {};
      const rawPeriods = source.numberPeriods;
      const periods = Array.isArray(rawPeriods) && rawPeriods.length <= 2
        ? [...new Set(rawPeriods.filter(value => ['fiveHour', 'weekly'].includes(value)))] : [];
      const colors = record(source.numberColors);
      const bodyColor = colors?.bodyColor, glowPinkColor = colors?.glowPinkColor, shape = colors?.shape;
      return { display: 'numbers', numberPeriods: periods.length ? periods : ['fiveHour'], numberColors: {
        shape: shape === 'aurora-cloud' ? 'aurora-cloud' : 'blob',
        bodyColor: typeof bodyColor === 'string' && /^#[\da-f]{6}$/i.test(bodyColor) ? bodyColor : '#EEEBE4',
        glowPinkColor: typeof glowPinkColor === 'string' && /^#[\da-f]{6}$/i.test(glowPinkColor) ? glowPinkColor : '#D05ED6'
      } };
    } catch (_) { return {}; }
  }

  function iconPreferenceFields(source) {
    try { const value = source.codexIconPreference; return ['app-default', 'codex-system', 'space-system'].includes(value) ? { codexIconPreference: value, ...(typeof source.codexIconDark === 'boolean' ? { codexIconDark: source.codexIconDark } : {}) } : {}; }
    catch (_) { return {}; }
  }

  function safeModel(value) {
    const source = record(value);
    if (!source) return { state: 'disconnected', items: [], overflow: 0, size: 'standard', appearance: 'system', expanded: false };
    let stateValue;
    let sizeValue;
    let appearanceValue;
    let expandedValue;
    try {
      stateValue = source.state;
      sizeValue = source.size;
      appearanceValue = source.appearance;
      expandedValue = source.expanded;
    } catch (_) { return { state: 'disconnected', items: [], overflow: 0, size: 'standard', appearance: 'system', expanded: false }; }
    const sourceId = source.sourceId === 'zcode' ? 'zcode' : 'codex';
    const state = states.has(stateValue) ? stateValue : 'disconnected';
    let statusCode;
    try { if (sourceId === 'zcode') { const code = source.statusCode; if (zcodeStatuses.has(code)) statusCode = code; } } catch (_) {}
    const identity = sourceId === 'zcode' ? { sourceId: 'zcode', ...(statusCode ? { statusCode } : {}) } : iconPreferenceFields(source);
    const size = sizeValue === 'compact' ? 'compact' : 'standard';
    const appearance = ['light', 'dark'].includes(appearanceValue) ? appearanceValue : 'system';
    const numbers = numberFields(source);
    const expanded = numbers.display !== 'numbers' && expandedValue === true;
    if (!['ready', 'stale'].includes(state)) return { ...identity, state, items: [], overflow: 0, size, appearance, expanded: false, ...numbers };
    let rawItems;
    let overflowValue;
    let resetCreditsAvailable;
    try {
      rawItems = source.items;
      overflowValue = source.overflow;
      resetCreditsAvailable = source.resetCreditsAvailable;
    } catch (_) { return { ...identity, state, items: [], overflow: 0, size, appearance, expanded, ...numbers }; }
    const hidden = Number.isSafeInteger(overflowValue) && overflowValue > 0
      ? Math.min(overflowValue, 99) : 0;
    return {
      ...identity,
      state,
      ...numbers,
      items: copyItems(rawItems, sourceId),
      overflow: hidden,
      size,
      appearance,
      expanded,
      ...activityFields(source),
      ...(sourceId === 'zcode' ? {} : extraCreditsFields(source, state)),
      ...(sourceId !== 'zcode' && Number.isSafeInteger(resetCreditsAvailable) && resetCreditsAvailable >= 0
        ? { resetCreditsAvailable } : {})
    };
  }

  const itemPeriod = (model, item) => model.sourceId === 'zcode' ? item.bucketId : item.windowMinutes;
  const knownPlanKind = item => /^(?:ZCode\s*)?Start\s*Plan(?:$|[\s：:])/i.test(item.planName) && item.periodKind === 'daily' ? 'trial'
    : /^(?:ZCode\s*)?1024\s*(?:Dev\s*Day|活动)(?:$|[\s：:])/i.test(item.planName) && ['one_time', 'expiry'].includes(item.periodKind) ? 'event' : '';
  const displayPlanName = value => String(value || '').replace(/^(max|pro|lite|ultra|enterprise)(?=$|[\s·])/i, name => ({max:'Max',pro:'Pro',lite:'Lite',ultra:'Ultra',enterprise:'Enterprise'}[name.toLowerCase()])).replace(/\s*[·•]\s*/g, ' · ');
  const shortPlanName = item => ({trial:'每日体验',event:'1024活动'}[knownPlanKind(item)] || item.planName);
  const sharedPlanName = items => items[0]?.planName && items.every(item => item.planName === items[0].planName) ? displayPlanName(shortPlanName(items[0])) : '';
  const paidPeriodLabel = item => /^zcode:paid:(?:TOKENS_LIMIT|CREDIT_LIMIT):/.test(item.bucketId)
    ? ({300:'5小时额度',10080:'周额度'}[item.windowMinutes] || '') : '';
  function displayItems(model) {
    if (model.sourceId !== 'zcode') return model.items;
    const groups = [], known = new Map();
    for (const item of model.items) {
      const kind = knownPlanKind(item);
      if (!kind) { groups.push([item]); continue; }
      // Official balance IDs carry plan and user-plan identity separately from the model entitlement.
      const identity = /^zcode:([^:]+):[^:]+(?::([^:]+))?$/.exec(item.bucketId);
      const key = JSON.stringify([kind, item.planName, identity?.[1], identity?.[2], item.periodKind,
        item.periodStart, item.resetsAt, item.windowMinutes]);
      if (!known.has(key)) { const group = []; known.set(key, group); groups.push(group); }
      known.get(key).push(item);
    }
    const rank = item => ({'glm-5.3':0,'glm-5.3-flash':1}[item.label.toLowerCase()] ?? 2);
    return groups.flatMap(group => [...group].sort((a,b) => rank(a)-rank(b)));
  }
  const itemTitle = item => item.bucketId ? item.planName && !item.label.includes(item.planName) ? `${item.planName} · ${item.label}` : item.label : periodTypeText(item.windowMinutes);

  function periodText(minutes) {
    if (minutes % 1440 === 0) return `${minutes / 1440}天`;
    if (minutes % 60 === 0) return `${minutes / 60}小时`;
    return `${minutes}分钟`;
  }

  function periodTypeText(minutes) {
    if (minutes === 10080) return '周额度';
    if (minutes === 300) return '5小时';
    return periodText(minutes);
  }

  function periodBadgeText(minutes) {
    if (minutes === 10080) return '周';
    if (minutes === 300) return '5h';
    return periodText(minutes).slice(0, 3);
  }

  function severityOf(remaining) {
    if (remaining <= 10) return 'urgent';
    if (remaining <= 20) return 'low';
    return 'normal';
  }

  function severityText(remaining) {
    if (remaining === 0) return '已用尽';
    const severity = severityOf(remaining);
    return severity === 'urgent' ? '紧张' : severity === 'low' ? '偏低' : '';
  }

  function remainingText(remaining, sourceId = 'codex') {
    if (sourceId !== 'zcode') return `${Math.round(remaining)}%`;
    if (remaining > 0 && remaining < .05) return '<0.1%';
    if (remaining >= 99.95 && remaining < 100) return '<100%';
    return `${Number.isInteger(remaining) ? remaining : Number(remaining.toFixed(1))}%`;
  }

  function renderValue(node, remaining, sourceId = 'codex') {
    if (!node) return;
    const percentage = remainingText(remaining, sourceId);
    const state = severityText(remaining);
    if (!state || typeof node.replaceChildren !== 'function') {
      node.textContent = `${percentage}${state}`;
      return;
    }
    const number = document.createElement('span');
    const status = document.createElement('span');
    number.className = 'quota-number';
    number.textContent = percentage;
    status.className = 'quota-state-label';
    status.textContent = state;
    node.replaceChildren(number, status);
  }

  function labelProgress(node, item, sourceId = 'codex') {
    if (!node || typeof node.setAttribute !== 'function') return;
    const state = severityText(item.remaining);
    node.setAttribute('aria-label', `${itemTitle(item)}剩余额度`);
    node.setAttribute('aria-valuetext', `${remainingText(item.remaining, sourceId)}${state ? `，${state}` : ''}`);
  }

  function resetTimeText(model, item = model.items[0]) {
    const verb = model.sourceId === 'zcode' ? ({ one_time: '到期', expiry: '到期', daily: '刷新', monthly: '刷新', rolling: '重置', weekly: '重置' }[item?.periodKind] || '有效期更新') : '重置';
    if (model.state === 'stale') return `${verb}时间待额度更新`;
    const now = Date.now();
    const resetsAt = Number.isSafeInteger(item?.resetsAt) && item.resetsAt > now ? item.resetsAt : null;
    if (!resetsAt) return model.sourceId === 'zcode' ? `${verb}时间待提供` : `${verb}时间暂不可用`;
    const totalMinutes = Math.max(1, Math.ceil((resetsAt - now) / 60000));
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    const relative = days > 0
      ? `${days}天${hours > 0 ? `${hours}小时` : ''}`
      : hours > 0
        ? `${hours}小时${minutes > 0 ? `${minutes}分钟` : ''}`
        : `${minutes}分钟`;
    const date = new Date(resetsAt);
    const exact = `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    return `${relative}后${verb} · ${exact}`;
  }

  function zcodeExpandedTime(model, item, dual) {
    const verb = ({ one_time: '到期', expiry: '到期', daily: '刷新', monthly: '刷新', rolling: '重置', weekly: '重置' }[item.periodKind] || '截止');
    if (model.state === 'stale') return { text: `${verb}时间待更新`, title: resetTimeText(model, item) };
    if (!Number.isSafeInteger(item.resetsAt) || item.resetsAt <= Date.now()) return { text: model.sourceId === 'zcode' ? `${verb}时间待提供` : `${verb}时间暂不可用`, title: resetTimeText(model, item) };
    const date = new Date(item.resetsAt), today = new Date(), tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const sameDay = day => date.getFullYear() === day.getFullYear() && date.getMonth() === day.getMonth() && date.getDate() === day.getDate();
    const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    const day = sameDay(today) ? '今天' : sameDay(tomorrow) ? '明天' : `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
    return { text: `${day}${!dual || sameDay(today) || sameDay(tomorrow) ? ` ${time}` : ''}${verb}`,
      title: `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} ${time} ${verb}（本机时间）` };
  }

  function resetCreditsText(value) {
    if (!Number.isSafeInteger(value) || value < 0) return '重置机会暂不可用';
    if (value === 0) return '暂无重置机会';
    return `${value > 99 ? '99+' : value} 次重置机会`;
  }

  function detailParts(text, type) {
    if (type === 'time') {
      const parts = text.split(' · ');
      return parts.length === 2
        ? { primary: parts[0], separator: ' · ', secondary: parts[1] }
        : { primary: text, separator: '', secondary: '' };
    }
    const match = text.match(/^(99\+|\d+) 次(重置机会)$/u);
    return match
      ? { primary: `${match[1]} 次`, separator: '', secondary: match[2] }
      : { primary: text, separator: '', secondary: '' };
  }

  function renderDetail(node, text, type) {
    if (!node) return;
    if (typeof node.replaceChildren !== 'function') {
      node.textContent = text;
      return;
    }
    const parts = detailParts(text, type);
    const primary = document.createElement('span');
    const separator = document.createElement('span');
    const secondary = document.createElement('span');
    if (!primary || !separator || !secondary) {
      node.textContent = text;
      return;
    }
    primary.className = 'detail-primary';
    primary.textContent = parts.primary;
    separator.className = 'detail-separator';
    separator.textContent = parts.separator;
    secondary.className = 'detail-secondary';
    secondary.textContent = parts.secondary;
    node.replaceChildren(primary, separator, secondary);
  }

  let label;
  let status;
  let summary;
  let items;
  let overflow;
  let resetTime;
  let resetCredits;
  let compactProduct;
  let compactPeriod;
  let secondaryQuota;
  let secondaryPeriod;
  let secondaryValue;
  let secondaryProgress;
  let secondaryReset;
  let extraCredits;
  let creditsBalance;
  let creditsUnit;
  let root;
  let bridge;
  let expandedCard;
  let quotaNumbers;
  try {
    root = document.documentElement;
    label = document.getElementById('quota-label');
    status = document.getElementById('status');
    summary = document.getElementById('summary');
    items = document.getElementById('items');
    overflow = document.getElementById('overflow');
    resetTime = document.getElementById('reset-time');
    resetCredits = document.getElementById('reset-credits');
    compactProduct = document.getElementById('compact-product');
    compactPeriod = document.getElementById('compact-period');
    secondaryQuota = document.getElementById('secondary-quota');
    secondaryPeriod = document.getElementById('secondary-period');
    secondaryValue = document.getElementById('secondary-value');
    secondaryProgress = document.getElementById('secondary-progress');
    secondaryReset = document.getElementById('secondary-reset');
    extraCredits = document.getElementById('extra-credits');
    creditsBalance = document.getElementById('credits-balance');
    creditsUnit = document.getElementById('credits-unit');
    bridge = window.petQuotaLabel;
    expandedCard = document.getElementById('codex-expanded');
    quotaNumbers = document.getElementById('quota-numbers');
  } catch (_) { return; }
  if (!label || !label.dataset || !status || !summary || typeof summary.replaceChildren !== 'function' ||
    !items || typeof items.replaceChildren !== 'function' ||
    !overflow || !bridge || typeof bridge.onModel !== 'function' ||
    !document || typeof document.createElement !== 'function') return;

  const node = (tag, className, text) => {
    const result = document.createElement(tag);
    result.className = className || '';
    if (text !== undefined) result.textContent = text;
    return result;
  };
  const namedText = (className, text, fullText = text) => {
    const result = node('span', className, text);
    result.title = fullText;
    result.setAttribute?.('aria-label', fullText);
    return result;
  };
  const countText = value => !Number.isSafeInteger(value) ? '—' : value > 99 ? '99+' : String(value);
  function detailButton(text, action, period, className = '') {
    const button = node('button', className, text);
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.period = String(period);
    button.addEventListener?.('click', event => {
      event.stopPropagation();
      try { bridge.openDetail?.(action, period); } catch (_) {}
    });
    return button;
  }
  const codexPeriodCaption = minutes => ({ 300: '5小时额度', 10080: '周额度' }[minutes] || '额度');
  function sourceIcon(sourceId, preference, systemDark) {
    const icon = node('span', 'source-icon');
    icon.title = sourceId === 'zcode' ? 'ZCode' : 'Codex';
    icon.setAttribute?.('role', 'img'); icon.setAttribute?.('aria-label', icon.title);
    const image = (file, className = '') => {
      const img = node('img', className); img.src = `../assets/product-ui-1.0.5/integrations/${file}.png`; img.alt = ''; img.setAttribute?.('aria-hidden', 'true'); return img;
    };
    let [light, dark] = preference === 'app-default' ? ['codex-default', 'codex-default'] : preference === 'space-system' ? ['codex-space', 'codex-space-dark'] : ['codex', 'codex-dark'];
    if (typeof systemDark === 'boolean') light = dark = systemDark ? dark : light;
    icon.replaceChildren(...(sourceId === 'zcode' ? [image('zcode')] : [image(light, 'source-icon-light'), image(dark, 'source-icon-dark')]));
    return icon;
  }
  function compactReading(minutes, text, caption, badge = null, preference, systemDark) {
    const period = node('span', 'summary-period');
    period.replaceChildren(badge === 'CX' || badge === 'Z' ? sourceIcon(badge === 'Z' ? 'zcode' : 'codex', preference, systemDark) : node('span', 'summary-badge', badge || periodBadgeText(minutes)),
      node('span', 'summary-period-label', caption));
    return [period, node('span', 'summary-value', text)];
  }
  function renderNumbers(model) {
    if (!quotaNumbers?.replaceChildren) return;
    const periods = model.items.length ? model.numberPeriods.filter(period =>
      model.items.some(item => item.windowMinutes === (period === 'weekly' ? 10080 : 300))) : model.numberPeriods;
    const single = periods.length === 1;
    label.dataset.readings = String(periods.length);
    const readings = periods.map(period => {
      const minutes = period === 'weekly' ? 10080 : 300;
      const item = model.state === 'ready' ? model.items.find(item => item.windowMinutes === minutes) : null;
      const text = item ? remainingText(item.remaining, model.sourceId) : '—';
      const button = detailButton('', 'trend', minutes, 'quota-reading');
      button.setAttribute?.('aria-label', `${periodTypeText(minutes)}${item ? `剩余 ${text}` : '额度暂不可用'}，查看详情`);
      button.title = model.state === 'stale' ? '额度已过期，等待更新' : `查看${periodTypeText(minutes)}详情`;
      if (single) {
        const [periodNode, valueNode] = compactReading(minutes, text, item ? severityText(item.remaining) || '额度' : '额度');
        valueNode.className += ' quota-reading-value';
        button.replaceChildren(periodNode, valueNode);
      } else button.replaceChildren(node('span', 'summary-badge', periodBadgeText(minutes)),
        node('strong', 'summary-value quota-reading-value', text));
      return button;
    });
    quotaNumbers.replaceChildren(...readings);
  }
  function renderExpanded(model) {
    if (!expandedCard?.replaceChildren) return;
    if (!model.items.length) { expandedCard.replaceChildren(); return; }
    const dual = model.items.length > 1;
    const showHeading = dual || model.sourceId === 'zcode';
    const header = node('div', 'v20-header');
    const brand = node('span', 'v20-brand');
    brand.replaceChildren(node('b', '', model.sourceId === 'zcode' ? 'ZCODE' : 'CODEX'), ...(!dual && model.sourceId !== 'zcode' ? [node('span', 'period-pill', itemTitle(model.items[0]))] : []));
    if (model.sourceId === 'zcode') brand.title = itemTitle(model.items[0]);
    const headerTools = node('div', 'v20-header-tools');
    const collapse = node('button', 'v20-collapse', '⌃');
    if (document.createElementNS) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16'); svg.setAttribute('aria-hidden', 'true');
      const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      chevron.setAttribute('d', 'M3 10.5L8 5.5L13 10.5');
      svg.appendChild(chevron); collapse.replaceChildren(svg);
    }
    collapse.type = 'button'; collapse.title = '收起额度卡片';
    collapse.setAttribute?.('aria-label', '收起额度卡片');
    collapse.addEventListener?.('click', event => {
      event.stopPropagation();
      try { bridge.toggleExpanded?.(); } catch (_) {}
    });
    headerTools.replaceChildren(node('span', 'v20-caption', '本周期剩余'), collapse);
    header.replaceChildren(brand, headerTools);
    const periods = node('div', dual ? 'v20-periods dual' : 'v20-periods');
    periods.replaceChildren(...model.items.map(item => {
      const cell = model.sourceId === 'zcode'
        ? detailButton('', 'trend', item.bucketId, 'v20-period') : node('section', 'v20-period');
      if (model.sourceId === 'zcode') cell.title = `查看 ${itemTitle(item)} 的额度趋势`;
      cell.dataset.severity = severityOf(item.remaining);
      cell.setAttribute?.('aria-label', `${itemTitle(item)}，本周期剩余 ${remainingText(item.remaining, model.sourceId)}${model.sourceId === 'zcode' ? '，查看该额度趋势' : ''}`);
      const valueRow = node('div', 'v20-value-row');
      const pace = node('span', `v20-pace ${item.pace.state}`, model.state === 'stale' ? '待更新'
        : ({ fast: dual ? '偏快' : '用量偏快', balanced: dual ? '均衡' : '节奏均衡', slow: dual ? '较慢' : '用量较慢', unknown: '待记录' }[item.pace.state]));
      pace.title = model.state === 'stale' ? '额度数据已过期' : item.pace.state === 'unknown' ? '记录不足，暂无法比较用量节奏' : '对比本周期剩余额度与剩余时间';
      const value = node('strong', 'v20-value', remainingText(item.remaining, model.sourceId));
      value.title = severityText(item.remaining);
      valueRow.replaceChildren(value, ...(model.sourceId === 'zcode' && model.state !== 'stale' ? [] : [pace]));
      const progress = node('progress', 'v20-progress');
      progress.max = 100; progress.value = item.remaining; labelProgress(progress, item, model.sourceId);
      const reset = node('p', 'v20-reset');
      const parts = resetTimeText(model, item).split(' · ');
      const zcodeTime = model.sourceId === 'zcode' ? zcodeExpandedTime(model, item, dual) : null;
      reset.title = zcodeTime ? zcodeTime.title : resetTimeText(model, item);
      reset.replaceChildren(node('span', '', zcodeTime ? zcodeTime.text : parts[0]), ...(!zcodeTime && !dual && parts[1] ? [node('span', 'v20-date', parts[1])] : []));
      cell.replaceChildren(...(showHeading ? [node('div', 'v20-cell-label', '')] : []), valueRow, progress, reset);
      if (showHeading) {
        const heading = cell.children[0];
        const teamPeriod = model.sourceId === 'zcode' ? paidPeriodLabel(item) : '';
        heading.title = itemTitle(item);
        if (teamPeriod) heading.className += ' v20-team-period-label';
        heading.replaceChildren(...(model.sourceId === 'zcode' && item.planName && !teamPeriod ? [node('span', 'v20-plan-name', shortPlanName(item))] : []),
          node('span', 'period-pill', teamPeriod || (model.sourceId === 'zcode' ? item.label : itemTitle(item))));
      }
      return cell;
    }));
    const auxiliary = node('div', 'v20-auxiliary');
    const shared = node('div', 'v20-shared');
    const reset = detailButton('', 'opportunities', model.items[0].windowMinutes, 'v20-opportunities');
    const resetCount = node('b', 'v20-reset-count', Number.isSafeInteger(model.resetCreditsAvailable)
      ? `${countText(model.resetCreditsAvailable)} 次` : '暂未提供');
    resetCount.dataset.available = model.resetCreditsAvailable > 0 ? 'true' : 'false';
    reset.setAttribute?.('aria-label', Number.isSafeInteger(model.resetCreditsAvailable)
      ? `重置机会 ${model.resetCreditsAvailable} 次，查看详情` : '重置机会数量暂未提供，查看详情');
    reset.title = '查看重置机会详情';
    reset.replaceChildren(node('span', '', '重置机会 '), resetCount);
    if (document.createElementNS) {
      const clock = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      clock.setAttribute('class', 'v20-reset-clock');
      clock.setAttribute('viewBox', '0 0 16 16');
      clock.setAttribute('aria-hidden', 'true'); clock.setAttribute('focusable', 'false');
      const outline = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      outline.setAttribute('cx', '8'); outline.setAttribute('cy', '8'); outline.setAttribute('r', '5.8');
      const hands = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      hands.setAttribute('d', 'M8 4.5V8L10.5 9.5');
      clock.appendChild(outline); clock.appendChild(hands); reset.appendChild(clock);
    }
    if (model.sourceId === 'zcode') {
      const quotaEntry = detailButton('', 'quota', model.items[0].bucketId, 'v20-quota-entry');
      quotaEntry.title = '查看各套餐与模型的额度明细';
      quotaEntry.setAttribute?.('aria-label', quotaEntry.title);
      const arrow = node('span', 'v20-entry-arrow', '›'); arrow.setAttribute?.('aria-hidden', 'true');
      quotaEntry.replaceChildren(node('span', '', '查看额度明细'), arrow);
      shared.replaceChildren(quotaEntry);
    } else shared.replaceChildren(reset);
    if (model.extraCredits) {
      const credit = model.extraCredits;
      const text = credit.state === 'balance' ? creditBalanceText(credit.balance) : credit.state === 'none' ? '暂无' : credit.state === 'unlimited' ? '不限额' : '暂未提供';
      const balance = detailButton('', 'credits', model.items[0].windowMinutes, 'v20-credit');
      balance.title = credit.state === 'stale' ? '余额数据已过期，等待更新' : '账户剩余额度，与本周期额度分别统计';
      balance.setAttribute?.('aria-label', `剩余额度 ${text}${credit.state === 'balance' ? ' 点' : ''}，查看详情`);
      balance.replaceChildren(node('span', '', '剩余额度 '), node('b', 'v20-credit-balance', text));
      shared.appendChild(balance);
    }
    const links = node('nav', 'v20-links');
    links.setAttribute?.('aria-label', model.sourceId === 'zcode' ? 'ZCode 详情' : 'Codex 详情');
    const activity = node('div', 'v20-activity');
    const running = model.activity?.runningCount, unread = model.activity?.unreadCount;
    const tasks = detailButton('', 'tasks', itemPeriod(model, model.items[0]));
    tasks.title = Number.isSafeInteger(running) ? '球球已观察到的进行中任务' : '任务状态暂未提供';
    tasks.setAttribute?.('aria-label', Number.isSafeInteger(running) ? `进行中任务 ${running} 项，查看任务` : '进行中任务数量暂未提供，查看任务');
    tasks.replaceChildren(node('span', '', '进行中'), node('b', 'v20-count', countText(running)));
    const results = detailButton('', 'results', itemPeriod(model, model.items[0]), 'v20-unread');
    results.title = Number.isSafeInteger(unread) ? '球球本地记录的待查看结果' : '待查看结果暂未提供';
    results.setAttribute?.('aria-label', Number.isSafeInteger(unread) ? `待查看结果 ${unread} 项，查看结果` : '待查看结果数量暂未提供，查看结果');
    results.replaceChildren(node('span', '', '待查看'), node('b', 'v20-count', countText(unread)));
    activity.replaceChildren(tasks, results);
    const trend = detailButton('趋势', 'trend', itemPeriod(model, model.items[0]), 'v20-trend');
    if (document.createElementNS) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16'); svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M2 2V14H14M4 10L7 7L10 9L14 4');
      svg.appendChild(path); trend.replaceChildren(svg, node('span', '', '趋势'));
    }
    links.replaceChildren(activity, trend);
    auxiliary.replaceChildren(shared, links);
    expandedCard.replaceChildren(header, periods, auxiliary);
  }

  const render = value => {
    const model = safeModel(value);
    const ordered = displayItems(model);
    try {
      const zcodeStatus = model.sourceId === 'zcode' ? zcodeStatuses.get(model.statusCode) : null;
      const statusText = zcodeStatus ? zcodeStatus[0] : model.sourceId === 'zcode' ? states.get(model.state).replaceAll('Codex', 'ZCode') : states.get(model.state);
      if (!model.items.length && typeof status.replaceChildren === 'function') {
        const identity = node('span', 'empty-source');
        identity.replaceChildren(sourceIcon(model.sourceId, model.codexIconPreference, model.codexIconDark), node('span', 'empty-source-name', model.sourceId === 'zcode' ? 'ZCode' : 'Codex'));
        status.replaceChildren(identity, node('span', 'empty-status-text', statusText));
      } else status.textContent = statusText;
      status.title = zcodeStatus?.[1] || statusText;
      label.dataset.source = model.sourceId || 'codex';
      document.title = model.sourceId === 'zcode' ? 'ZCode 剩余额度' : 'Codex 剩余额度';
      if (model.sourceId === 'zcode') {
        label.title = zcodeStatus ? `ZCode：${zcodeStatus[1]}` : `ZCode 剩余额度${model.items.length ? '：' + model.items.map(item => `${itemTitle(item)}，剩余 ${remainingText(item.remaining, model.sourceId)}`).join('；') : ''}`;
        label.setAttribute?.('aria-label', label.title);
      } else { label.title = 'Codex 剩余额度'; label.setAttribute?.('aria-label', label.title); }
      expandedCard?.setAttribute?.('aria-label', model.sourceId === 'zcode' ? 'ZCode 额度与状态' : 'Codex 额度与状态');
      label.dataset.state = model.state;
      label.dataset.display = model.display === 'numbers' ? 'numbers' : 'card';
      label.dataset.size = model.size;
      label.dataset.appearance = model.appearance;
      label.dataset.expanded = model.expanded ? 'true' : 'false';
      label.dataset.hasItems = 'false';
      label.dataset.itemCount = '0';
      label.dataset.severity = 'normal';
      label.dataset.hasExtraCredits = model.extraCredits ? 'true' : 'false';
      const collapsedSource = model.display !== 'numbers' && !model.expanded && model.size === 'standard' && ordered.length > 0;
      const sharedPlan = model.sourceId === 'zcode' ? sharedPlanName(ordered) : '';
      label.dataset.collapsedSource = String(collapsedSource);
      label.dataset.sharedPlan = String(collapsedSource && !!sharedPlan);
      label.dataset.status = model.state === 'ready' && model.extraCredits?.usageStatus === 'blocked' ? 'blocked'
        : model.state === 'ready' && model.extraCredits && model.items[0]?.remaining === 0 ? 'exhausted' : '';
      if (model.display === 'numbers') { renderNumbers(model); return; }
      quotaNumbers?.replaceChildren();
      renderExpanded({ ...model, items: ordered });
      const rows = [];
      let overallSeverity = 'normal';
      for (const [index, item] of ordered.entries()) {
        const row = document.createElement('li');
        const nameNode = document.createElement('span');
        const periodNode = document.createElement('span');
        const valueNode = document.createElement('span');
        const progressNode = document.createElement('progress');
        if (!row || !row.dataset || typeof row.replaceChildren !== 'function' ||
          !nameNode || !periodNode || !valueNode || !progressNode) continue;
        const severity = severityOf(item.remaining);
        row.dataset.severity = severity;
        row.dataset.role = index === 0 ? 'primary' : 'secondary';
        nameNode.className = 'quota-name' + (collapsedSource ? ' quota-cycle-caption' : '');
        nameNode.textContent = collapsedSource && model.sourceId !== 'zcode' ? codexPeriodCaption(item.windowMinutes)
          : model.sourceId === 'zcode' && model.size === 'standard'
          ? ({ 'GLM-5.3': '5.3', 'GLM-5.3-Flash': '5.3 Flash' }[item.label] || item.label)
          : model.sourceId !== 'zcode' && !model.expanded && model.size === 'standard' ? 'CX' : item.label;
        if (collapsedSource && model.sourceId === 'zcode' && paidPeriodLabel(item)) nameNode.textContent = paidPeriodLabel(item);
        if (model.sourceId === 'zcode') nameNode.setAttribute?.('aria-label', item.label);
        if (model.sourceId === 'zcode') nameNode.title = itemTitle(item);
        periodNode.className = 'quota-period period-pill';
        periodNode.textContent = `${model.state === 'stale' ? '已过期 ' : ''}${model.sourceId === 'zcode' && item.planName ? shortPlanName(item) : model.sourceId === 'zcode' ? ({one_time:'活动',expiry:'活动',daily:'每日',monthly:'每月',weekly:'每周',rolling:'周期'}[item.periodKind] || '有效期') : !model.expanded ? codexPeriodCaption(item.windowMinutes) : periodText(item.windowMinutes)}`;
        if (model.sourceId === 'zcode') {
          periodNode.title = item.planName || itemTitle(item);
          periodNode.setAttribute?.('aria-label', periodNode.title);
        }
        if (collapsedSource && (model.sourceId !== 'zcode' || sharedPlan)) periodNode.textContent = '';
        if (collapsedSource && model.state === 'stale') nameNode.textContent += ' · 已过期';
        valueNode.className = 'quota-value';
        renderValue(valueNode, item.remaining, model.sourceId);
        progressNode.className = 'quota-progress';
        progressNode.max = 100;
        progressNode.value = item.remaining;
        labelProgress(progressNode, item, model.sourceId);
        row.replaceChildren(nameNode, periodNode, valueNode, progressNode);
        if (model.extraCredits && index === 0) {
          valueNode.textContent = remainingText(item.remaining, model.sourceId);
          const description = document.createElement('span');
          description.className = 'quota-description';
          description.textContent = label.dataset.status === 'blocked' ? '已达花费限制'
            : label.dataset.status === 'exhausted' ? '套餐额度已用尽' : '剩余额度';
          row.replaceChildren(nameNode, periodNode, valueNode, progressNode, description);
        }
        rows.push(row);
        if (severity === 'urgent' || (severity === 'low' && overallSeverity === 'normal')) overallSeverity = severity;
      }
      items.replaceChildren(...rows);
      const summaryItem = model.items[0];
      if (summary.dataset) summary.dataset.severity = label.dataset.status === 'blocked' ? 'urgent'
        : summaryItem ? severityOf(summaryItem.remaining) : 'normal';
      if (summaryItem) {
        const codexCollapsed = model.sourceId !== 'zcode' && model.size === 'compact' && !model.expanded;
        const caption = codexCollapsed ? codexPeriodCaption(summaryItem.windowMinutes)
          : model.sourceId === 'zcode' ? (paidPeriodLabel(summaryItem).replace('5小时额度','5小时') || '额度') : label.dataset.status === 'blocked' ? '受限' : severityText(summaryItem.remaining) || '额度';
        summary.replaceChildren(...compactReading(summaryItem.windowMinutes, remainingText(summaryItem.remaining, model.sourceId),
          caption, model.sourceId === 'zcode' ? 'Z' : codexCollapsed ? 'CX' : null, model.codexIconPreference, model.codexIconDark));
        if (compactProduct) compactProduct.textContent = model.sourceId === 'zcode' ? 'ZCODE' : 'CODEX';
        if (compactPeriod) compactPeriod.textContent = itemTitle(summaryItem);
      } else {
        summary.replaceChildren();
        if (compactProduct) compactProduct.textContent = model.sourceId === 'zcode' ? 'ZCODE' : 'CODEX';
        if (compactPeriod) compactPeriod.textContent = '';
      }
      if (collapsedSource && typeof compactProduct?.replaceChildren === 'function' && compactPeriod) {
        compactProduct.replaceChildren(sourceIcon(model.sourceId, model.codexIconPreference, model.codexIconDark),
          node('span', 'collapsed-source-name', model.sourceId === 'zcode' ? 'ZCode' : 'Codex'));
        compactPeriod.textContent = sharedPlan;
        compactPeriod.title = sharedPlan ? ordered[0].planName : '';
        compactPeriod.setAttribute?.('aria-label', compactPeriod.title);
      }
      label.dataset.hasItems = rows.length > 0 ? 'true' : 'false';
      label.dataset.itemCount = String(rows.length);
      label.dataset.severity = label.dataset.status === 'blocked' ? 'urgent' : rows.length > 0 ? overallSeverity : 'normal';
      overflow.textContent = '';
      renderDetail(resetTime, resetTimeText(model, summaryItem), 'time');
      renderDetail(resetCredits, resetCreditsText(model.resetCreditsAvailable), 'credits');
      const secondaryItem = model.items[1];
      if (secondaryQuota?.dataset) secondaryQuota.dataset.severity = secondaryItem
        ? severityOf(secondaryItem.remaining) : 'normal';
      if (secondaryItem && secondaryPeriod) secondaryPeriod.textContent = periodTypeText(secondaryItem.windowMinutes);
      else if (secondaryPeriod) secondaryPeriod.textContent = '';
      if (secondaryItem) renderValue(secondaryValue, secondaryItem.remaining, model.sourceId);
      else if (secondaryValue) secondaryValue.textContent = '';
      if (secondaryProgress) {
        secondaryProgress.max = 100;
        secondaryProgress.value = secondaryItem ? secondaryItem.remaining : 0;
        if (secondaryItem) labelProgress(secondaryProgress, secondaryItem, model.sourceId);
      }
      if (secondaryItem && secondaryReset) secondaryReset.textContent = resetTimeText(model, secondaryItem);
      else if (secondaryReset) secondaryReset.textContent = '';
      if (extraCredits && creditsBalance && creditsUnit) {
        const credits = model.extraCredits;
        const hasBalance = credits?.state === 'balance';
        const text = hasBalance ? creditBalanceText(credits.balance)
          : credits?.state === 'none' ? '暂无额外点数' : credits?.state === 'unlimited' ? '不限额' : '暂不可用';
        creditsBalance.textContent = credits ? text : '';
        creditsUnit.textContent = hasBalance ? '点' : '';
        creditsUnit.hidden = !hasBalance;
        if (extraCredits.dataset) extraCredits.dataset.kind = hasBalance ? 'balance' : 'text';
        extraCredits.title = credits?.state === 'stale' ? '额外点数数据已过期，等待更新；当前余额暂不可用。'
          : hasBalance ? `额外点数余额：${credits.balance} 点。与套餐额度、重置机会分别统计。` : credits ? `额外点数：${text}` : '';
      }
    } catch (_) {}
  };

  if (typeof label.addEventListener === 'function' && typeof bridge.toggleExpanded === 'function') {
    try {
      label.addEventListener('click', () => {
        if (label.dataset.display === 'numbers') return;
        if (label.dataset.hasItems !== 'true') return;
        try { bridge.toggleExpanded(); } catch (_) {}
      });
    } catch (_) {}
  }

  let pointerInteractive = null;
  if (typeof document.addEventListener === 'function' && typeof bridge.setPointerInteractive === 'function') {
    const interactive = value => { if (pointerInteractive !== value) {
      pointerInteractive = value; bridge.setPointerInteractive(value);
    } };
    document.addEventListener('mousemove', event => {
      const hit = event.target?.closest?.('#quota-beam, #quota-guard-entry');
      interactive(Boolean(hit && !hit.hidden && !hit.disabled));
    });
    document.addEventListener('mouseleave', () => interactive(false));
  }
  let unsubscribe = null;
  try {
    const candidate = bridge.onModel(value => { pointerInteractive = null; render(value); });
    if (typeof candidate === 'function') unsubscribe = candidate;
  } catch (_) { return; }
  if (unsubscribe && typeof window.addEventListener === 'function') {
    try {
      window.addEventListener('beforeunload', () => {
        try { unsubscribe(); } catch (_) {}
      });
    } catch (_) {}
  }
})();

},"quota-trend-curve.js":function(document,window){
/* Shape-preserving drawing between observations; no new history samples. */
(function(root){
  function curves(points){
    if(points.length<2)return [];
    const h=points.slice(1).map((p,i)=>p[0]-points[i][0]);
    const d=h.map((dx,i)=>(points[i+1][1]-points[i][1])/dx);
    const m=[d[0]];
    for(let i=1;i<points.length-1;i++){
      const a=d[i-1],b=d[i],w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];
      m[i]=a*b<=0?0:(w1+w2)/(w1/a+w2/b);
    }
    m.push(d.at(-1));
    for(let i=0;i<d.length;i++){
      if(d[i]===0){m[i]=m[i+1]=0;continue;}
      const a=m[i]/d[i],b=m[i+1]/d[i],length=Math.hypot(a,b);
      if(length>3){m[i]=3*a*d[i]/length;m[i+1]=3*b*d[i]/length;}
    }
    return h.map((dx,i)=>[points[i],[points[i][0]+dx/3,points[i][1]+m[i]*dx/3],
      [points[i+1][0]-dx/3,points[i+1][1]-m[i+1]*dx/3],points[i+1]]);
  }
  const pair=p=>p.map(v=>Number(v.toFixed(5))).join(' ');
  const path=points=>points.length?'M'+pair(points[0])+curves(points).map(c=>'C'+c.slice(1).map(pair).join(' ')).join(''):'';
  const api={curves,path};
  if(typeof module!=='undefined')module.exports=api;else root.TrendCurve=api;
})(typeof window==='undefined'?this:window);

},"quota-daily-model.js":function(document,window){
/* Recorded decreases are a reference, not necessarily a complete day's usage. */
(function(root) {
  const GAP = 300000;
  const dayStart = at => new Date(new Date(at).setHours(0,0,0,0)).getTime();
  const nextDay = at => { const date = new Date(at); date.setDate(date.getDate()+1); return date.getTime(); };
  function build(samples,{start,end,boundaries=[]}) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
    const rows = [];
    for (let at = dayStart(start); at <= dayStart(end); at = nextDay(at)) {
      const until = nextDay(at), list = samples.filter(sample => sample.at >= Math.max(at,start) && sample.at < until && sample.at <= end);
      const row = {at,count:list.length,amount:null,correction:false,increased:false,reset:false,partial:true};
      if (list.length > 1) {
        row.amount = 0; let comparisons = 0;
        row.partial = start > at || list[0].at-at >= GAP || Math.min(until,end)-list.at(-1).at >= GAP;
        for (let i = 1; i < list.length; i++) {
          const previous = list[i-1], sample = list[i], drop = previous.remaining-sample.remaining;
          if (boundaries.some(boundary => previous.at < boundary && boundary <= sample.at)) { row.reset = true; row.partial = true; continue; }
          if (drop < 0 || drop >= 25) { row.correction = true; if(drop<0)row.increased=true; continue; }
          if (sample.at-previous.at >= GAP) { row.partial = true; continue; }
          row.amount += drop; comparisons++;
        }
        if (!comparisons) row.amount = null;
        else row.amount = Number(row.amount.toFixed(6));
      }
      rows.push(row);
    }
    return rows;
  }
  const api = {build,dayStart,GAP};
  if (typeof module !== 'undefined') module.exports = api; else root.TrendDaily = api;
})(typeof window === 'undefined' ? this : window);

},"details-popovers.js":function(document,window){
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DetailsPopovers = api.bind(root.document, root);
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  function bind(document, host) {
    const closeAll = () => { for (const help of document.querySelectorAll('.chart-help[open]')) help.open = false; };
    document.addEventListener('visibilitychange', () => { if (document.hidden) closeAll(); });
    document.addEventListener('click', event => { if (event.target?.closest?.('#details-close')) closeAll(); }, true);
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeAll(); }, true);
    host.addEventListener('pagehide', closeAll);
    return { closeAll };
  }
  return { bind };
});

},"codex-details-renderer.js":function(document,window){
const TrendCurve=window.TrendCurve,TrendDaily=window.TrendDaily;
(function renderCodexDetails() {
  'use strict';
  const bridge = window.petCodexDetails;
  const root = document.documentElement;
  const panel = document.getElementById('details-panel');
  const title = document.getElementById('details-title');
  const content = document.getElementById('details-content');
  const close = document.getElementById('details-close');
  const back = document.getElementById('details-back');
  const readAll = document.getElementById('details-read-all');
  if (!bridge?.onModel || !panel || !title || !content || !close || !back) return;
  const actions = ['tasks', 'results', 'trend', 'opportunities', 'credits', 'quota'];
  const taskStates = { active: '进行中', waiting: '等待中', completed: '已完成', failed: '执行失败', interrupted: '已中断', idle: '空闲', unknown: '状态未提供' };
  const zcodeStatuses = new Map([
    ['ZCODE_TEAM_SELECTION_REQUIRED', '请先在 ZCode 中选择完整的团队、项目和套餐，再刷新 ZCode 状态。'],
    ['ZCODE_TEAM_KEY_MISSING', '当前团队尚未配置可用 API Key，请在 ZCode 中完成团队配置，再刷新 ZCode 状态。'],
    ['ZCODE_TEAM_ACCESS_DENIED', '当前账号无权使用所选团队或项目，请在 ZCode 中检查成员和席位权限，再刷新 ZCode 状态。'],
    ['ZCODE_QUOTA_QUERY_FAILED', '暂时无法获取 ZCode 额度，请稍后刷新 ZCode 状态。'],
    ['ZCODE_QUOTA_UPDATE_FAILED', '本次额度查询失败，保留上次成功结果。请稍后刷新 ZCode 状态。'],
    ['ZCODE_CUSTOM_QUOTA_UNAVAILABLE', '已识别自定义供应商，可在聊天中查看模型；暂无可读取的额度数据。']
  ]);
  const clean = (value, limit = 140) => typeof value === 'string'
    ? Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/gu, ' ').trim()).slice(0, limit).join('') : '';
  const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const array = (value, limit = 300) => Array.isArray(value) ? value.slice(0, limit) : [];
  const timestamp = value => Number.isSafeInteger(value) && value > 0 ? value : null;
  const percent = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
  const bucketKey = value => typeof value === 'string' && /^[^\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]{1,400}$/u.test(value) ? value : '';
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  const countText = value => value === null ? '—' : value > 99 ? '99+' : String(value);
  const periodName = minutes => minutes === 10080 ? '周' : minutes === 300 ? '5 小时' : `${minutes} 分钟`;
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className || '';
    if (text !== undefined) element.textContent = text;
    return element;
  };
  function paidPlan(name) {
    const match = /^(lite|pro|max)(?:\s*·\s*(团队|个人))?$/i.exec(name || '');
    return match ? { name: `${match[1][0].toUpperCase()}${match[1].slice(1).toLowerCase()} 套餐`, scope: match[2] || '' } : null;
  }
  const planTitle = name => {
    const plan = paidPlan(name);
    return plan ? `${plan.name}${plan.scope ? ` · ${plan.scope}` : ''}` : name;
  };
  const bucketTitle = item => item.planName && !item.label.includes(item.planName) ? `${planTitle(item.planName)} · ${item.label}` : item.label;
  function planHeading(name, tag = 'div', className = 'zcode-plan-heading') {
    const heading = node(tag, className), plan = paidPlan(name);
    heading.replaceChildren(node('span', '', plan?.name || name), ...(plan?.scope ? [node('span', 'zcode-plan-scope', plan.scope)] : []));
    return heading;
  }
  const note = text => node('p', 'panel-note', text);
  function invoke(method, ...args) { try { bridge[method]?.(...args); } catch (_) {} }
  function button(text, className, callback) {
    const element = node('button', className, text);
    element.type = 'button'; element.addEventListener('click', callback); return element;
  }
  function dateLabel(at) {
    if (!timestamp(at)) return '暂未提供';
    const date = new Date(at), now = new Date();
    return `${date.getFullYear() !== now.getFullYear() ? `${date.getFullYear()}/` : ''}${String(date.getMonth() + 1).padStart(2,'0')}/${String(date.getDate()).padStart(2,'0')} ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
  }
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  let appearance = 'system', colorMode = 'standard', lastModel = null, markingRead = false;
  const chartViews = new Map();
  let expiryTimer, pendingBucket = null;
  let bucketOptions = [];
  const planKind = item => /^(?:ZCode\s*)?Start\s*Plan(?:$|[\s：:])/i.test(item.planName) && item.periodKind === 'daily' ? 'trial'
    : /^(?:ZCode\s*)?1024\s*(?:Dev\s*Day|活动)(?:$|[\s：:])/i.test(item.planName) && ['one_time','expiry'].includes(item.periodKind) ? 'event' : '';
  function displayBuckets(items) {
    const groups = [], known = new Map();
    for (const item of items) {
      const kind = planKind(item);
      if (!kind) { groups.push([item]); continue; }
      const identity = /^zcode:([^:]+):[^:]+(?::([^:]+))?$/.exec(item.bucketId);
      const key = JSON.stringify([kind,item.planName,identity?.[1],identity?.[2],item.periodKind,item.periodStart,item.resetsAt,item.windowMinutes]);
      if (!known.has(key)) { const group = []; known.set(key,group); groups.push(group); }
      known.get(key).push(item);
    }
    const rank = item => ({'glm-5.3':0,'glm-5.3-flash':1}[item.label.toLowerCase()] ?? 2);
    return groups.flatMap(group=>[...group].sort((a,b)=>rank(a)-rank(b)));
  }
  function bucketLabel(item) {
    const plan = {trial:'体验',event:'活动'}[planKind(item)];
    const model = item.label === 'GLM-5.3' ? '5.3' : item.label === 'GLM-5.3-Flash' ? 'Flash' : item.label;
    return plan ? `${plan}·${model}` : bucketTitle(item);
  }
  function focusBucket(option) {
    option?.focus({preventScroll:true});
    option?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  function selectBucket(id) {
    if (id !== lastModel?.bucketId) { pendingBucket = id; invoke('openDetail','trend',id); }
  }
  function bucketSelector(model, item) {
    const selector = node('section','zcode-bucket-selector'), grid = node('div','zcode-bucket-grid');
    grid.setAttribute('role','group'); grid.setAttribute('aria-label','选择额度');
    const sharedPlan = paidPlan(item.planName) && model.items.every(value => value.planName === item.planName);
    if (sharedPlan) selector.className += ' has-shared-plan';
    bucketOptions = displayBuckets(model.items).map(value=>{
      const option = button(sharedPlan ? value.label : bucketLabel(value),'zcode-bucket-button',()=>selectBucket(value.bucketId));
      option.dataset.bucketOption = value.bucketId; option.title = bucketTitle(value);
      option.setAttribute('aria-label',bucketTitle(value)); option.setAttribute('aria-pressed',String(value.bucketId === item.bucketId));
      option.addEventListener('keydown',event=>{
        if (!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation();
        if (['Enter',' '].includes(event.key)) { selectBucket(value.bucketId); return; }
        const index = bucketOptions.indexOf(option), step = ['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 1;
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? bucketOptions.length-1 : (index+step+bucketOptions.length)%bucketOptions.length;
        focusBucket(bucketOptions[next]);
      });
      return option;
    });
    grid.replaceChildren(...bucketOptions);
    selector.replaceChildren(...(sharedPlan ? [planHeading(item.planName)] : []), grid); return selector;
  }
  function zcodePercent(value) {
    if (Number.isInteger(value)) return `${value}%`;
    if (value > 0 && value < 0.05) return '<0.1%';
    if (value >= 99.95 && value < 100) return '<100%';
    return `${Number(value.toFixed(1))}%`;
  }
  const exactNumber = value => value === null ? '暂未提供' : value.toLocaleString('en-US',{maximumFractionDigits:20});
  const quotaUnit = item => /^credits?$/i.test(item.unit) ? '点' : item.unit;
  function shortNumber(value) {
    if (value === null) return '暂未提供';
    if (value >= 100000000) return `${Number((value/100000000).toFixed(2))}亿`;
    if (value >= 10000) return `${Number((value/10000).toFixed(2))}万`;
    return value.toLocaleString('en-US',{maximumFractionDigits:2});
  }
  function deadlineCopy(item) {
    if (['one_time','expiry'].includes(item.periodKind)) return {count:'距到期',label:'使用截止',detail:'到期后剩余额度失效'};
    if (item.periodKind === 'daily') return {count:'距刷新',label:'下次刷新',detail:'每天重新计算额度'};
    if (item.periodKind === 'monthly') return {count:'距刷新',label:'下次刷新',detail:''};
    if (['rolling','weekly'].includes(item.periodKind)) return {count:'距重置',label:'下次重置',detail:''};
    return {count:'距期限结束',label:'有效至',detail:''};
  }
  function deadlineLabel(at) {
    if (!at) return '暂未提供';
    const date = new Date(at), now = new Date();
    return date.toDateString() === now.toDateString() ? `今天 ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}` : dateLabel(at);
  }
  function countdown(at) {
    const minutes = Math.max(0,Math.ceil((at-Date.now())/60000));
    if (!minutes) return '已结束';
    if (minutes >= 1440) return `${Math.floor(minutes/1440)}天 ${Math.floor(minutes%1440/60)}小时`;
    if (minutes >= 60) return `${Math.floor(minutes/60)}小时 ${minutes%60}分`;
    return `${minutes}分钟`;
  }
  function theme() {
    const resolved = appearance === 'system' ? media?.matches ? 'dark' : 'light' : appearance;
    root.dataset.appearance = appearance;
    root.dataset.resolvedAppearance = resolved;
    root.dataset.accessibleAppearance = resolved;
    root.dataset.colorMode = colorMode;
  }
  function resize() {
    const measure = () => {
      const style = window.getComputedStyle(panel);
      const height = Math.ceil(content.getBoundingClientRect().bottom - panel.getBoundingClientRect().top
        + (panel.scrollTop || 0) + parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth));
      if (Number.isFinite(height)) invoke('resize', Math.max(120, Math.min(700, height)));
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(measure); else measure();
  }
  function copyModel(value) {
    const source = object(value);
    const zcode = source.sourceId === 'zcode';
    const items = array(source.items, zcode ? 32 : 2).map(raw => {
      const item = object(raw), pace = object(item.pace);
      return { ...(zcode ? { bucketId: bucketKey(item.bucketId), label: clean(item.label,64), planName: clean(item.planName,100),
        periodKind: ['one_time','expiry','daily','rolling','weekly','monthly','unknown'].includes(item.periodKind) ? item.periodKind : 'unknown',
        periodStart: timestamp(item.periodStart), total: Number.isFinite(item.total) && item.total >= 0 ? item.total : null,
        remainingUnits: Number.isFinite(item.remainingUnits) && item.remainingUnits >= 0 ? item.remainingUnits : null,
        usedUnits: Number.isFinite(item.usedUnits) && item.usedUnits >= 0 ? item.usedUnits : null, unit: clean(item.unit,16) } : {}),
        windowMinutes: item.windowMinutes, remaining: percent(item.remaining), resetsAt: timestamp(item.resetsAt), resetLabel: clean(item.resetLabel, 40),
        pace: { state: ['fast','balanced','slow'].includes(pace.state) ? pace.state : 'unknown', remainingTimePercent: percent(pace.remainingTimePercent) } };
    }).filter(item => (zcode ? item.windowMinutes === null || Number.isFinite(item.windowMinutes) && item.windowMinutes > 0 : Number.isSafeInteger(item.windowMinutes) && item.windowMinutes > 0) && item.remaining !== null);
    const activity = object(source.activity);
    const tasks = key => array(source[key]).map(raw => { const item = object(raw); return { id: clean(item.id,160), turnId: clean(item.turnId,160), title: clean(item.title), state: Object.hasOwn(taskStates,item.state) ? item.state : 'unknown', updatedAt: timestamp(item.updatedAt) }; }).filter(item => item.id);
    const opportunity = raw => { const item = object(raw); return { expiresAt: item.expiresAt === null ? null : timestamp(item.expiresAt) || 'unknown', estimatedRemaining: percent(item.estimatedRemaining), title: clean(item.title), status: ['available','redeeming','redeemed'].includes(item.status) ? item.status : 'unknown', state: ['used','expired'].includes(item.state) ? item.state : null }; };
    const trend = object(source.trend), forecast = object(trend.forecast);
    const accountHistory = object(source.accountResetHistory);
    const samples = array(trend.samples,6000).map(raw => { const sample = object(raw); return { at: timestamp(sample.at), remaining: percent(sample.remaining) }; }).filter(sample => sample.at !== null && sample.remaining !== null).sort((a,b) => a.at - b.at).filter((sample,index,list) => !index || sample.at > list[index-1].at);
    return { sourceId: zcode ? 'zcode' : 'codex', bucketId: bucketKey(source.bucketId), planName: clean(source.planName,100), action: actions.includes(source.action) ? source.action : 'tasks', appearance: ['light','dark'].includes(source.appearance) ? source.appearance : 'system',
      state: source.state, taskScope: zcode && source.taskScope === 'authorized-device-cache' ? 'authorized-device-cache' : null,
      ...(zcode && zcodeStatuses.has(source.statusCode) ? { statusCode: source.statusCode } : {}),
      observedAt: timestamp(source.observedAt), quotaUpdatedAt: timestamp(source.quotaUpdatedAt),
      colorMode: ['standard','accessible'].includes(source.colorMode) ? source.colorMode : null, generation: count(source.generation), items,
      period: items.some(item => item.windowMinutes === source.period) ? source.period : items[0]?.windowMinutes || 300,
      activity: { runningCount: count(activity.runningCount), unreadCount: count(activity.unreadCount) }, tasks: tasks('tasks'), results: tasks('results'),
      resetCreditsAvailable: count(source.resetCreditsAvailable), resetDetailsState: source.resetDetailsState === 'known' ? 'known' : 'unknown',
      resetDetailsPartial: source.resetDetailsPartial === true, resetOpportunities: Array.isArray(source.resetOpportunities) ? array(source.resetOpportunities).map(opportunity) : null,
      resetHistory: array(source.resetHistory).map(opportunity).filter(item => item.state), extraCredits: object(source.extraCredits),
      accountResetHistory: { state: ['ready','partial','error'].includes(accountHistory.state) ? accountHistory.state : 'unavailable',
        updatedAt: timestamp(accountHistory.updatedAt),
        events: array(accountHistory.events,200).map(raw => { const event = object(raw); return { kind: event.kind, occurredAt: timestamp(event.occurredAt) }; })
          .filter(event => ['granted','redeemed'].includes(event.kind) && event.occurredAt !== null) },
      returnToTrend: source.returnToTrend === true, returnPeriod: zcode ? bucketKey(source.returnPeriod) : Number.isSafeInteger(source.returnPeriod) ? source.returnPeriod : null,
      trend: { samples, resetsAt: timestamp(trend.resetsAt), resetLabel: clean(trend.resetLabel,40), windowMinutes: (zcode ? Number.isFinite(trend.windowMinutes) : Number.isSafeInteger(trend.windowMinutes)) && trend.windowMinutes > 0 ? trend.windowMinutes : null,
        forecast: { state: forecast.state === 'estimate' ? 'estimate' : 'unknown', reference: forecast.reference === true, preliminary: forecast.preliminary === true, exhaustsAt: timestamp(forecast.exhaustsAt), label: clean(forecast.label,100),
          reason: ['missing-period','stale','insufficient-records','discontinuity','value-mismatch','no-decline','estimate'].includes(forecast.reason) ? forecast.reason : '', status: ['risk','tight','safe'].includes(forecast.status) ? forecast.status : 'unknown', summary: clean(forecast.summary,100), detail: clean(forecast.detail,100) } } };
  }
  function setTitle(text, amount) {
    title.replaceChildren(node('span','',text), ...(amount !== undefined && amount !== null ? [node('span','activity-count',countText(amount))] : []));
  }
  function icon(state) {
    const wrap = node('span', 'activity-icon');
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 20 20'); svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', state === 'completed' ? 'M4 10l4 4 8-9' : state === 'failed' || state === 'interrupted' ? 'M5 5l10 10M15 5L5 15' : state === 'waiting' ? 'M6 3h8M6 17h8M7 3v4l6 6v4M13 3v4l-6 6v4' : 'M4 4h12v9H9l-4 3v-3H4z');
    svg.appendChild(path); wrap.appendChild(svg); return wrap;
  }
  function renderActivity(model) {
    const results = model.action === 'results', deviceCache = model.sourceId === 'zcode' && model.taskScope === 'authorized-device-cache' && !results;
    const list = results ? model.results : deviceCache ? model.tasks : model.tasks.filter(task => ['active','waiting'].includes(task.state));
    setTitle(results ? '待查看' : deviceCache ? '本机任务' : '进行中', deviceCache ? null : results ? model.activity.unreadCount : model.activity.runningCount);
    if (!list.length) {
      const known = results ? model.activity.unreadCount : model.activity.runningCount;
      content.replaceChildren(node('p','empty-state',deviceCache ? '授权目录中暂无任务记录' : known === null ? '暂未提供' : results ? '暂无待查看结果' : '暂无进行中任务'),
        note(deviceCache ? '仅显示所选目录的记录，可能来自其他账号；进行中数量暂未知。' : results ? '仅记录球球观察到的新完成结果。' : '仅展示球球已观察到的任务状态。'));
      return;
    }
    const ul = node('ul','activity-list');
    ul.replaceChildren(...list.map(task => {
      const li = node('li',''), row = button('','activity-item',() => invoke('openThread',task.id,task.turnId || undefined));
      row.dataset.threadId = task.id;
      if (model.sourceId === 'zcode') { row.title = deviceCache ? '打开 ZCode' : '在 ZCode 中查看'; row.setAttribute('aria-label', `${task.title || '未命名会话'}，${row.title}`); }
      const copy = node('span','activity-copy');
      copy.replaceChildren(node('b','',task.title || '未命名会话'),node('small','',taskStates[task.state]+(deviceCache && task.updatedAt !== null ? ' · '+dateLabel(task.updatedAt) : '')));
      row.replaceChildren(icon(task.state),copy,...(results ? [node('span','unread-marker')] : []));
      li.appendChild(row); return li;
    }));
    content.replaceChildren(ul,note(deviceCache ? '仅显示所选目录的最近记录，可能来自其他账号；进行中数量暂未知。点选记录可打开 ZCode。'
      : model.sourceId === 'zcode' ? '在 ZCode 中查看。这里只显示球球已观察到的状态。' : results ? '打开对应会话后，清除该条待查看标记。' : '点击任务，打开对应 Codex 会话。阶段仅显示已观察到的状态。'));
  }
  function opportunityRows(entries, history = false) {
    const list = node('ul','opportunity-list');
    const head = node('li','table-head');
    head.replaceChildren(node('span','','次数'),node('span','',history ? '原到期时间' : '到期时间'),node('span','','状态'));
    list.replaceChildren(head,...entries.map(entry => {
      const li = node('li','');
      const expiry = entry.expiresAt === null ? '无到期限制' : entry.expiresAt === 'unknown' ? '暂未提供' : dateLabel(entry.expiresAt);
      const state = history ? entry.state === 'expired' ? '已过期' : '已使用' : ({available:'可用',redeeming:'使用中',redeemed:'已使用',unknown:'状态未提供'}[entry.status]);
      li.replaceChildren(node('b','','1 次'),node('span','',expiry),node('span','opportunity-status',state));
      if (entry.title) li.title = entry.title;
      return li;
    }));
    return list;
  }
  function renderOpportunities(model) {
    setTitle('重置机会');
    const unknown = model.resetCreditsAvailable === null;
    const summary = node('div',unknown ? 'reset-unavailable' : 'reset-summary');
    if (unknown) {
      const clock = svgNode('svg',{class:'reset-unavailable-icon',viewBox:'0 0 16 16','aria-hidden':'true'});
      clock.append(svgNode('circle',{cx:8,cy:8,r:5.5}),svgNode('path',{d:'M8 4.5V8L10.5 9.5'}));
      const copy = node('div','reset-unavailable-copy');
      copy.replaceChildren(node('b','reset-unavailable-title','可用次数暂未提供'),node('p','reset-unavailable-description','不代表没有重置机会。'));
      summary.replaceChildren(clock,copy);
    } else summary.replaceChildren(node('span','','当前可用'),node('strong',model.resetCreditsAvailable > 0 ? 'positive-count' : '',String(model.resetCreditsAvailable)),node('span',model.resetCreditsAvailable > 0 ? 'positive-count' : '','次'));
    const nodes = [summary];
    if (model.resetCreditsAvailable === 0) nodes.push(node('p','empty-state','暂无重置机会'));
    else if (model.resetOpportunities?.length) {
      nodes.push(opportunityRows(model.resetOpportunities));
      if (model.resetDetailsPartial) nodes.push(note(unknown ? '仅返回部分到期明细。' : '仅返回部分明细，机会总数以当前可用数量为准。'));
    } else if (!unknown) nodes.push(node('p','empty-state','到期明细暂未提供'));
    const history = node('details','opportunity-history');
    const account = model.accountResetHistory, synced = ['ready','partial'].includes(account.state);
    const historyLabel = unknown && !account.events.length && account.state !== 'ready' ? '账户历史'
      : synced && (account.state === 'ready' || account.events.length) ? `账户历史 · 过去 30 天 · ${account.events.length} 条${account.state === 'partial' ? '（部分）' : ''}`
      : account.events.length ? `账户历史 · ${account.events.length} 条（未更新）` : '账户历史 · 未同步';
    const historyContent = [];
    if (account.events.length) {
      const list = node('ul','opportunity-list'), head = node('li','table-head');
      head.replaceChildren(node('span','','记录'),node('span','','发生时间'),node('span','',''));
      list.replaceChildren(head,...account.events.map(event => {
        const li = node('li','');
        li.replaceChildren(node('b','',event.kind === 'granted' ? '已获得' : '已使用'),node('span','',dateLabel(event.occurredAt)),node('span','',''));
        return li;
      }));
      historyContent.push(list);
    } else if (unknown && account.state !== 'ready') historyContent.push(node('p','opportunity-history-note',synced ? '历史记录尚不完整，不能据此判断没有记录。' : '历史尚未同步，不能据此判断没有记录。'));
    else historyContent.push(node('p','empty-state',account.state === 'ready' ? '过去 30 天暂无获得或使用记录' : '账户历史暂未同步'));
    if (unknown) {
      if (account.events.length && !synced) historyContent.push(node('p','opportunity-history-note','历史查询未完成，记录可能不完整。'));
      else if (account.events.length && account.state === 'partial') historyContent.push(node('p','opportunity-history-note','仅显示已同步的部分记录。'));
    } else if (!synced) historyContent.push(note('历史查询未完成，不代表账户没有记录。稍后会自动重试。'));
    else if (account.state === 'partial') historyContent.push(note('仅显示已同步的部分记录，稍后会自动重试。'));
    history.replaceChildren(node('summary','',historyLabel),...historyContent);
    history.addEventListener('toggle',resize); nodes.push(history);
    if (model.resetHistory.length) {
      const local = node('details','opportunity-history local-opportunity-history');
      local.replaceChildren(node('summary','',`本机观察记录 · ${model.resetHistory.length}`),opportunityRows(model.resetHistory,true),note('仅包含球球在本机观察到的已使用或已过期机会，独立于账户历史。'));
      local.addEventListener('toggle',resize); nodes.push(local);
    }
    content.replaceChildren(...nodes);
  }
  function svgNode(tag, attributes, text) {
    const element = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,String(value));
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function chart(model, item) {
    if (model.sourceId === 'zcode' && (!Number.isFinite(item.windowMinutes) || !item.periodStart)) return node('p','empty-state','周期时间待提供，暂无法展示趋势。');
    const samples = model.trend.samples, reset = model.trend.resetsAt || item.resetsAt;
    const duration = (model.trend.windowMinutes || item.windowMinutes) * 60000;
    const end = reset || samples.at(-1)?.at, start = model.sourceId === 'zcode' && item.periodStart ? item.periodStart : reset ? reset - duration : samples[0]?.at;
    const valid = samples.filter(sample => sample.at >= start && sample.at <= end);
    if (!valid.length || !end || end <= start) return node('p','empty-state','暂无已采样趋势');
    const svg = svgNode('svg',{class:'trend-chart',viewBox:'0 0 368 130',role:'img','aria-label':`${item.label || periodName(item.windowMinutes)}已采样额度趋势，曲线只到最后采样时间`});
    const x = at => 30 + (at - start) / (end - start) * 320, y = remaining => 102 - remaining * .8;
    svg.appendChild(svgNode('path',{class:'axis',d:'M30 22H350M30 62H350M30 102H350'}));
    [100,50,0].forEach((value,index) => svg.appendChild(svgNode('text',{x: value === 100 ? 1 : value === 50 ? 7 : 13,y:25+index*40},`${value}%`)));
    const segments = [], gaps = [], timeSegments = [];
    valid.forEach((sample,index) => {
      const previous = valid[index-1];
      const correction = previous && (sample.remaining > previous.remaining || previous.remaining-sample.remaining >= 25);
      const missing = previous && sample.at-previous.at >= 300000;
      if (!previous || missing || correction) segments.push([]);
      if (!previous || correction) timeSegments.push([]);
      // A dashed connector relates two known observations, never a continuous usage record.
      if (missing && !correction) gaps.push([previous,sample]);
      segments.at(-1).push(sample);
      timeSegments.at(-1).push(sample);
    });
    const coordinate = sample => `${x(sample.at).toFixed(1)} ${y(sample.remaining).toFixed(1)}`;
    const paths = segments.map(segment => TrendCurve.path(segment.map(sample => [x(sample.at), y(sample.remaining)])));
    const path = paths.map((value,index) => segments[index].length === 1 ? `${value}L${coordinate(segments[index][0])}` : value).join('');
    const last = valid.at(-1);
    const area = paths.flatMap((value,index) => segments[index].length > 1
      ? [`${value}L${x(segments[index].at(-1).at)} 102L${x(segments[index][0].at)} 102Z`] : []).join('');
    if (area) svg.appendChild(svgNode('path',{class:'observed-area',d:area}));
    if (reset) svg.appendChild(svgNode('path',{class:'time-path',d:timeSegments.map(segment => {
      const timeCoordinate = sample => `${x(sample.at).toFixed(1)} ${y((end-sample.at)/(end-start)*100).toFixed(1)}`;
      return `M${timeCoordinate(segment[0])}L${timeCoordinate(segment.at(-1))}`;
    }).join('')}));
    svg.appendChild(svgNode('path',{class:'now',d:`M${x(last.at)} 16V102`}));
    if (gaps.length) {
      const connector = svgNode('path',{class:'unrecorded-line',d:gaps.map(gap => 'M'+gap.map(coordinate).join('L')).join('')});
      connector.appendChild(svgNode('title',{},'虚线区间无记录，仅连接两次已知采样，不参与用量预估'));
      svg.appendChild(connector);
      svg.setAttribute('aria-label',`${item.label || periodName(item.windowMinutes)}已采样额度趋势，蓝色虚线区间无记录，曲线只到最后采样时间`);
    }
    svg.appendChild(svgNode('path',{class:'observed-line',d:path,'stroke-linecap':'round','stroke-linejoin':'round'}));
    const markerStride = Math.max(1, Math.ceil((valid.length - 1) / 6));
    valid.forEach((sample,index) => {
      const endpoint = index === 0 || index === valid.length - 1;
      if (!endpoint && index % markerStride !== 0) return;
      const dot = svgNode('circle',{class:'point'+(endpoint?' endpoint':''),cx:x(sample.at),cy:y(sample.remaining),r:endpoint ? 2.4 : 2});
      dot.appendChild(svgNode('title',{},`${dateLabel(sample.at)} · ${sample.remaining}%`)); svg.appendChild(dot);
    });
    const tick = (at,anchor,text) => svg.appendChild(svgNode('text',{x:x(at),y:122,'text-anchor':anchor},text));
    const timeOnly = at => dateLabel(at).split(' ').at(-1);
    tick(start,'start',item.windowMinutes > 1440 ? dateLabel(start).split(' ')[0] : timeOnly(start));
    if ((last.at - start)/(end-start) > .18 && (end-last.at)/(end-start) > .18) tick(last.at,'middle','已采样');
    tick(end,'end',`${item.windowMinutes > 1440 ? dateLabel(end).split(' ')[0] : timeOnly(end)}${reset ? model.sourceId === 'zcode' ? ['one_time','expiry'].includes(item.periodKind) ? ' 到期' : ['daily','monthly'].includes(item.periodKind) ? ' 刷新' : ' 有效期' : ' 重置' : ''}`);
    return svg;
  }
  function addResetMarkers(graph,svg,model,item){
    const end=model.trend.resetsAt||item.resetsAt,duration=(model.trend.windowMinutes||item.windowMinutes)*60000;
    if (model.sourceId === 'zcode') return;
    const start=end-duration,now=Date.now();
    if(!end||!quotaFresh(model,now)||model.resetCreditsAvailable===0||!svg.classList.contains('trend-chart')||svg.classList.contains('daily-chart'))return;
    const entries=(model.resetOpportunities||[]).filter(e=>e.status==='available'&&typeof e.expiresAt==='number'&&e.expiresAt>now&&e.expiresAt>=start&&e.expiresAt<end).sort((a,b)=>a.expiresAt-b.expiresAt);
    const groups=[];
    for(const entry of entries){
      const x=30+(entry.expiresAt-start)/duration*320,last=groups.at(-1);
      if(last&&x-last.x<26)last.entries.push(entry);else groups.push({x,entries:[entry]});
    }
    if(!groups.length)return;
    svg.setAttribute('role','group');
    const layer=node('div','reset-markers');
    for(const group of groups){
      svg.appendChild(svgNode('path',{class:'reset-event-guide',d:`M${group.x} 24V102`,'aria-hidden':'true'}));
      const details=node('details','reset-event'),summary=node('summary','reset-event-trigger');
      details.dataset.expiry=String(group.entries[0].expiresAt);
      summary.dataset.expiry=details.dataset.expiry;
      details.style.left=group.x/368*100+'%';
      summary.setAttribute('aria-label',`${group.entries.length} 次重置机会到期 · ${group.entries.map(e=>dateLabel(e.expiresAt)).join('、')}`);
      const clock=svgNode('svg',{viewBox:'0 0 16 16','aria-hidden':'true'});
      clock.append(svgNode('circle',{cx:8,cy:8,r:5.5}),svgNode('path',{d:'M8 4.5V8H5'}));summary.appendChild(clock);
      if(group.entries.length>1)summary.appendChild(node('span','reset-event-count',String(group.entries.length)));
      const popup=node('div','reset-event-popup');
      popup.id=`reset-expiry-detail-${groups.indexOf(group)}`;
      popup.setAttribute('role','note');
      popup.style.left=(Math.max(0,Math.min(368-182,group.x-91))-group.x+12)+'px';
      popup.appendChild(node('b','reset-event-heading','到期前记得使用'));
      for(const entry of group.entries)popup.appendChild(node('span','reset-event-time',`1 次 · ${dateLabel(entry.expiresAt)} 到期`));
      const balance=node('div','reset-event-balance');
      balance.replaceChildren(node('span','','当前剩余额度'),node('b','',`${Math.round(item.remaining)}%`));
      const estimate=group.entries[0].estimatedRemaining;
      popup.append(balance,node('small','',`${group.entries.length>1?'最早到期时':'到期时'}预计余量：${estimate===null?'暂无法预估':Math.round(estimate)+'%（预估）'}`));
      details.replaceChildren(summary,popup);
      details.addEventListener('toggle',()=>{if(details.open){summary.setAttribute('aria-describedby',popup.id);for(const other of layer.children)if(other!==details)other.open=false;const help=graph.parentElement?.querySelector('.chart-help');if(help)help.open=false;}else summary.removeAttribute('aria-describedby');});
      details.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();details.open=false;summary.focus();}});
      layer.appendChild(details);
    }
    graph.appendChild(layer);
  }
  function quotaFresh(model,now=Date.now()) {
    return model.state==='ready'&&model.quotaUpdatedAt!==null&&model.quotaUpdatedAt<=now&&now-model.quotaUpdatedAt<300000;
  }
  function scheduleExpiry(model) {
    window.clearTimeout?.(expiryTimer);
    if(model.sourceId === 'zcode' || model.action!=='trend'||!quotaFresh(model)||model.resetCreditsAvailable===0)return;
    const now=Date.now(),expiry=(model.resetOpportunities||[]).filter(entry=>entry.status==='available'&&typeof entry.expiresAt==='number'&&entry.expiresAt>now).map(entry=>entry.expiresAt);
    if(!expiry.length)return;
    const deadline=Math.min(model.quotaUpdatedAt+300000,...expiry);
    expiryTimer=window.setTimeout?.(()=>render(lastModel),Math.max(1,deadline-now));
  }
  function dailyChart(model,item){
    if (model.sourceId === 'zcode' && (!Number.isFinite(item.windowMinutes) || !item.periodStart)) return node('p','empty-state','周期时间待提供，暂无法展示趋势。');
    const lastSample=model.trend.samples.at(-1)?.at;
    const end=model.sourceId === 'zcode' ? Date.now() : lastSample,reset=model.trend.resetsAt||item.resetsAt;
    let start=model.sourceId === 'zcode' && item.periodStart ? item.periodStart : reset-(model.trend.windowMinutes||item.windowMinutes)*60000;
    if (model.sourceId === 'zcode') {
      const recentStart = new Date(); recentStart.setHours(0,0,0,0); recentStart.setDate(recentStart.getDate()-6);
      start = Math.max(start,recentStart.getTime());
    }
    const days=TrendDaily.build(model.trend.samples,{start,end});
    if(!days.length)return node('p','empty-state','暂无已记录用量');
    const max=Math.max(10,Math.ceil(Math.max(0,...days.map(d=>d.amount||0))/.8/5)*5);
    const svg=svgNode('svg',{class:'trend-chart daily-chart',viewBox:'0 0 368 130',role:'img','data-correction':days.some(d=>d.correction),'aria-label':'每日消耗参考。点上数值为有连续记录时减少的额度，不是每日末余额。缺记录的日期不连线；淡虚线表示记录不完整，仅供比较，不能当作全天总用量。'});
    const left=30,right=350,bottom=102,top=22,step=(right-left)/days.length,y=v=>bottom-v/max*(bottom-top);
    svg.appendChild(svgNode('path',{class:'axis',d:'M30 22H350M30 102H350'}));
    [max,max/2,0].forEach((v,i)=>svg.appendChild(svgNode('text',{x:24,y:25+i*40,'text-anchor':'end'},v+'%')));
    const connectors=svgNode('g',{});svg.appendChild(connectors);
    days.forEach((day,i)=>{
      const px=left+step*(i+.5),latest=i===days.length-1,date=dateLabel(day.at).split(' ')[0];
      if(day.amount===null){
        const label=day.count===1?'仅 1 次记录':day.count?'无法计算':'—';
        svg.appendChild(svgNode('text',{x:px,y:85,'text-anchor':'middle',class:'daily-empty','aria-label':date+' '+(day.count?'无法计算用量：'+label:'没有记录')},step<60&&day.count===1?'仅1次':label));
      }
      else{
        const previous=days[i-1];
        if(previous&&previous.amount!==null&&!previous.reset&&!day.reset){
          const partial=previous.partial||day.partial||previous.correction||day.correction;
          const connector=svgNode('path',{d:`M${px-step} ${y(previous.amount)}L${px} ${y(day.amount)}`,class:'daily-line'+(partial?' partial':'')});
          connector.appendChild(svgNode('title',{},partial?'两天记录不完整，虚线只便于比较参考值':'比较相邻两天已记录的消耗量'));
          connectors.appendChild(connector);
        }
        const point=svgNode('circle',{cx:px,cy:y(day.amount),r:latest?2.5:2,class:'daily-point'+(latest?' latest':''),'data-day':date,'data-amount':day.amount,'data-correction':day.correction,'data-partial':day.partial});
        point.appendChild(svgNode('title',{},`${date} · 记录中减少 ${day.amount}%（占周期总额度）。${day.increased?'剩余额度曾增加，当天用量仅供参考。':day.correction?'短时变化较大，该次变化未计入用量。':day.partial?'只覆盖部分时段，不代表全天用量。':'连续记录覆盖本日已过去时段。'}`));svg.appendChild(point);
        svg.appendChild(svgNode('text',{x:px,y:y(day.amount)-7,'text-anchor':'middle',class:'daily-value'+(latest?' latest':'')},day.amount+'%'));
      }
      svg.appendChild(svgNode('text',{x:px,y:116,'text-anchor':'middle'},date));
      const sampledUntil=model.sourceId === 'zcode' ? lastSample : end;
      const latestRecorded=latest && (model.sourceId !== 'zcode' || day.count>0);
      const secondary=day.increased?'剩余额度增加':day.correction?'额度变化较大':latestRecorded?'截至 '+dateLabel(sampledUntil).split(' ').at(-1):day.amount!==null&&day.partial?'仅部分时段':'';
      if(secondary){
        const compact=day.increased?'余额增加':day.correction?'变化较大':latestRecorded?'至'+dateLabel(sampledUntil).split(' ').at(-1):'部分记录';
        const label=svgNode('text',{x:px,y:128,'text-anchor':'middle',class:'daily-secondary','aria-label':secondary},step<60?compact:secondary);
        if(step<60)label.appendChild(svgNode('title',{},secondary));svg.appendChild(label);
      }
    });
    return svg;
  }
  function renderTrend(model) {
    const zcode = model.sourceId === 'zcode';
    const item = model.items.find(value => zcode ? value.bucketId === model.bucketId : value.windowMinutes === model.period) || (zcode ? model.items[0] : null);
    const selected = zcode ? item?.bucketId : model.period;
    setTitle(zcode || model.items.length > 1 ? '额度趋势' : model.period === 10080 ? '周额度趋势' : `${periodName(model.period)}趋势`);
    title.appendChild(node('small','title-product',zcode ? 'ZCODE' : 'CODEX'));
    if (!item) { content.replaceChildren(node('p','empty-state',zcode && zcodeStatuses.get(model.statusCode) || '暂无周期额度')); return; }
    if (!zcode && model.items.length > 1) {
      const tabs = node('div','trend-tabs');
      tabs.replaceChildren(...model.items.map(period => {
        const tab = button(periodName(period.windowMinutes),'',() => invoke('openDetail','trend',period.windowMinutes));
        tab.dataset.period = String(period.windowMinutes);
        tab.setAttribute('aria-pressed',String(model.period === period.windowMinutes)); return tab;
      }));
      tabs.setAttribute('role','group'); tabs.setAttribute('aria-label','趋势周期'); panel.querySelector('.panel-header').insertBefore(tabs,panel.querySelector('.panel-tools'));
    }
    const stats = node('div','trend-stats');
    const stat = (text,label,className) => { const p = node('p',''); p.replaceChildren(node('span','',label),node('strong',className,text)); return p; };
    const time = item.pace.remainingTimePercent;
    const pace = node('span',`trend-pace ${item.pace.state}`,zcode && model.state === 'stale' ? '待更新'
      : ({fast:'用量偏快',balanced:'节奏均衡',slow:'用量较慢',unknown:'待记录'}[item.pace.state]));
    if (zcode) {
      stats.className += item.resetsAt ? ' zcode-stats' : ' zcode-stats no-deadline';
      stats.replaceChildren(stat(zcodePercent(item.remaining),'剩余额度',''),...(item.resetsAt ? [stat(countdown(item.resetsAt),deadlineCopy(item).count,'time-value zcode-countdown')] : []),pace);
    } else stats.replaceChildren(stat(`${Math.round(item.remaining)}%`,'剩余额度',''),stat(time === null ? '—' : `${Math.round(time)}%`,'剩余时间','time-value'),pace);
    const meta = node('div','chart-meta');
    const trendChart = chart(model,item);
    const hasUnrecorded = Boolean(trendChart.querySelector('.unrecorded-line'));
    const latest = model.trend.samples.at(-1)?.at;
    const updated = node('span','chart-updated',latest ? `${dateLabel(latest).split(' ').at(-1)} 更新` : '暂无记录');
    updated.title = zcode ? latest ? '曲线只到最后记录时刻。' : '尚未提供趋势记录'
      : latest ? `已记录至 ${dateLabel(latest)}；实线为连续采样${hasUnrecorded ? '，蓝色虚线区间无记录' : ''}，后续暂无记录。` : '尚未提供趋势记录';
    const forecast = node('div',`forecast-note ${model.trend.forecast.status}`), copy = node('div','forecast-copy');
    const known = model.trend.forecast.state === 'estimate';
    const noDecline = zcode && !known && model.trend.forecast.reason === 'no-decline';
    if (zcode) forecast.dataset.reason = model.trend.forecast.reason;
    copy.replaceChildren(node('b','',noDecline ? '最近记录暂无新增消耗' : model.trend.forecast.summary || (known ? '预估结果暂未提供' : '暂无法预估额度用完时间')),node('p','',noDecline ? '记录到新的消耗后，会自动更新预估。' : model.trend.forecast.detail || (known ? '按近期用量估算，会随实际用量变化' : '连续用量记录不足，稍后再查看')));
    forecast.title = zcode ? '优先按近期用量；近期无消耗时，按本周期连续记录粗估' : model.trend.forecast.reference ? '按本周期已记录的余额变化与实际经过时间粗估，会随实际用量变化'
      : '根据连续用量记录，估算当前周期额度何时用完、能否够用到重置';
    const forecastBadge = zcode ? known ? ({risk:'可能提前用完',tight:'接近用完',safe:'预计够用'}[model.trend.forecast.status] || '参考预估') : ''
      : !known ? '待预估' : model.trend.forecast.preliminary ? '初步预估' : model.trend.forecast.reference ? '参考预估' : '预估';
    forecast.replaceChildren(node('span','forecast-symbol',known ? ({risk:'⚠️',tight:'⏳',safe:'🌿'}[model.trend.forecast.status] || '⏳') : '🔎'),copy,...(forecastBadge ? [node('span','forecast-badge',forecastBadge)] : []));
    const bottom = node('div','panel-bottom'), reset = node('p','');
    if (zcode) {
      const deadline = deadlineCopy(item);
      reset.replaceChildren(node('span','',item.resetsAt ? deadline.label : '重置时间'),node('b','',item.resetsAt ? deadlineLabel(item.resetsAt) : '待提供'));
      reset.title = `${deadline.label}：${dateLabel(item.resetsAt)}${deadline.detail ? `；${deadline.detail}` : ''}`;
    } else reset.replaceChildren(node('span','','本周期重置'),node('b','',model.trend.resetLabel || item.resetLabel || dateLabel(model.trend.resetsAt || item.resetsAt)));
    const opportunities = button('','reset-link',() => invoke('openDetail','opportunities',model.period));
    opportunities.dataset.action = 'opportunities';
    const chevron = node('span','reset-chevron','›');
    chevron.setAttribute('aria-hidden','true');
    const opportunityAmount = node('b','');
    opportunityAmount.replaceChildren(node('span',model.resetCreditsAvailable > 0 ? 'positive-count' : '',model.resetCreditsAvailable === null ? '暂未提供' : String(model.resetCreditsAvailable)),...(model.resetCreditsAvailable === null ? [] : [node('span',model.resetCreditsAvailable > 0 ? 'positive-count' : '',' 次')]));
    opportunities.replaceChildren(node('span','','重置机会 '),opportunityAmount,chevron);
    const expiries = quotaFresh(model) ? (model.resetOpportunities || []).filter(entry => entry.status==='available' && typeof entry.expiresAt === 'number' && entry.expiresAt > Date.now()).sort((a,b) => a.expiresAt-b.expiresAt) : [];
    if (expiries.length && model.resetCreditsAvailable!==0) opportunities.appendChild(node('span','expiry',`1 次于 ${dateLabel(expiries[0].expiresAt)} 到期`));
    const detailLink = zcode ? button('额度明细','reset-link',() => invoke('openDetail','quota',selected)) : opportunities;
    bottom.replaceChildren(reset, detailLink);
    const graph=node('div','chart-block'),switcher=node('div','chart-view-switch');
    switcher.setAttribute('role','tablist');switcher.setAttribute('aria-label','图表视图');
    const lineTitle=updated.title,help=node('details','chart-help'),summary=node('summary','','ⓘ'),helpBody=node('div','chart-help-body');
    summary.setAttribute('aria-label','图表说明');summary.dataset.help='chart';help.replaceChildren(summary,helpBody);
    help.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();help.open=false;summary.focus();}});
    help.addEventListener('toggle',()=>{if(help.open)graph.querySelectorAll('.reset-event').forEach(event=>event.open=false);});
    const status=node('span','chart-status'),actions=node('div','chart-actions');
    actions.replaceChildren(status,updated,help);meta.replaceChildren(switcher,actions);
    const views=[['line','走势'],['daily',zcode ? '近7日消耗' : '每日消耗']];
    function selectView(kind){
      chartViews.set(selected,kind);
      graph.querySelector('.trend-chart')?.remove();
      graph.querySelector('.empty-state')?.remove();
      graph.querySelector('.reset-markers')?.remove();
      // The line SVG is reused when switching views; rebuild its event guides once.
      trendChart.querySelectorAll('.reset-event-guide').forEach(guide=>guide.remove());
      const selectedChart=kind==='daily'?dailyChart(model,item):trendChart;
      graph.prepend(selectedChart);
      addResetMarkers(graph,selectedChart,model,item);
      graph.dataset.view=kind;
      const daily=kind==='daily';
      status.textContent=daily?'仅供参考':'';
      updated.title=daily ? zcode ? '近7日记录，不代表全天总用量。' : '历史记录不完整，图中数值不能当作全天总用量。' : lineTitle;
      const meanings=node('dl','chart-meanings');
      const rows=daily?[
        ['仅 1 次记录','无法计算用量'],
        ['仅部分时段','不代表全天用量'],
        ['剩余额度增加','余额曾增加，仅供参考']
      ]:[['蓝色实线',zcode ? '实测余额' : '有连续记录'],['蓝色虚线','中间没有记录'],['灰色虚线',zcode ? '时间基准，非预测' : '剩余时间参考']];
      rows.forEach(([label,meaning])=>meanings.append(node('dt','',label),node('dd','',meaning)));
      const helpFoot = daily ? zcode ? '近7日，— 表示无记录' : '— 无记录 · 虚线只连接参考值'
        : zcode ? '额度增加或重置时，分段显示' : '额度增加或重置时，走势分段显示';
      helpBody.replaceChildren(meanings,node('p','chart-help-foot',helpFoot));
      help.open=false;
      for(const b of switcher.children){const active=b.dataset.view===kind;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;}
      resize();
    }
    views.forEach(([kind,label])=>{
      const tab=button(label,'',()=>selectView(kind));
      tab.dataset.view=kind;tab.setAttribute('role','tab');
      tab.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();const next=kind==='line'?'daily':'line';selectView(next);switcher.querySelector(`[data-view="${next}"]`).focus();}});
      switcher.appendChild(tab);
    });
    if (zcode) {
      const cycleSummary = node('div','zcode-cycle-summary');
      cycleSummary.appendChild(reset);
      if (item.usedUnits !== null) {
        const usedText = exactNumber(item.usedUnits);
        const usage = node('span','zcode-usage-note',`已用 ${usedText} ${quotaUnit(item)}`);
        usage.setAttribute('aria-label',`本周期已用 ${usedText} ${quotaUnit(item)}`);
        usage.title = `官方返回的本周期累计用量；图表仅统计球球已记录时段的变化。`;
        cycleSummary.appendChild(usage);
      }
      bottom.replaceChildren(cycleSummary,detailLink);
      graph.dataset.source = 'zcode';
    }
    content.replaceChildren(...(zcode ? [bucketSelector(model,item)] : []),stats,meta,graph,forecast,bottom);
    selectView(chartViews.get(selected)||'line');
  }
  function renderQuota(model) {
    setTitle('额度明细');
    title.appendChild(node('small','title-product','ZCODE'));
    const groups = new Map();
    model.items.forEach(item=>{
      const kind = planKind(item), groupName = kind === 'trial' && item.periodKind === 'daily' ? '每日体验' : kind === 'event' && ['one_time','expiry'].includes(item.periodKind) ? '限时活动' : item.planName || '额度';
      const key = `${groupName}\u0000${item.periodKind}`;
      if (!groups.has(key)) groups.set(key,{groupName,items:[]});
      groups.get(key).items.push(item);
    });
    const sections = Array.from(groups.values(),({groupName,items})=>{
      const group = node('section','zcode-quota-group'), list = node('ul','zcode-quota-list');
      list.replaceChildren(...items.map(item=>{
        const li = node('li','zcode-quota-bucket');
        const exact = `剩余 ${exactNumber(item.remainingUnits)} / ${exactNumber(item.total)} ${quotaUnit(item)}`;
        const row = button('','zcode-quota-row',()=>invoke('openDetail','trend',item.bucketId));
        row.dataset.bucketId = item.bucketId; row.title = `${bucketTitle(item)} · ${exact} · ${deadlineCopy(item).label}：${deadlineLabel(item.resetsAt)}`;
        row.setAttribute('aria-label',`${bucketTitle(item)}，${item.remaining}%，${exact}，${deadlineCopy(item).label}：${deadlineLabel(item.resetsAt)}，查看趋势`);
        const heading = node('span','zcode-quota-heading');
        heading.replaceChildren(node('b','',item.label || '额度'),node('strong','',zcodePercent(item.remaining)),node('span','reset-chevron','›'));
        const progress = node('span','zcode-quota-progress'), fill = node('span',''); fill.style.width = `${item.remaining}%`; progress.appendChild(fill); progress.setAttribute('aria-hidden','true');
        const values = node('span','zcode-quota-values'); values.title = exact;
        const format = /^credits?$/i.test(item.unit) ? exactNumber : shortNumber;
        values.replaceChildren(node('span','',`剩余 ${format(item.remainingUnits)} ${quotaUnit(item)}`),node('span','',`共 ${format(item.total)} ${quotaUnit(item)}`));
        const deadline = node('span','zcode-quota-row-deadline');
        const clock = svgNode('svg',{viewBox:'0 0 16 16','aria-hidden':'true'});
        clock.appendChild(svgNode('circle',{cx:8,cy:8,r:5.5}));
        clock.appendChild(svgNode('path',{d:'M8 4.5V8l2.5 1.5'}));
        deadline.replaceChildren(clock,node('span','',item.resetsAt ? `${deadlineCopy(item).label} ${deadlineLabel(item.resetsAt)}` : '重置时间待提供'));
        row.replaceChildren(heading,progress,values,deadline); li.appendChild(row); return li;
      }));
      group.replaceChildren(planHeading(groupName,'h2','zcode-quota-group-title'),list); return group;
    });
    content.replaceChildren(...(sections.length ? [...sections,...(model.state === 'stale' ? [note('额度待更新，当前显示上次查询结果。')] : [])] : [node('p','empty-state',zcodeStatuses.get(model.statusCode) || '暂未提供额度明细')]));
  }

  function renderCredits(model) {
    setTitle('剩余额度');
    const credit = model.extraCredits, summary = node('div','balance-summary');
    const valid = credit.state === 'balance' && typeof credit.balance === 'string' && /^\d+(?:\.\d+)?$/.test(credit.balance) && credit.balance.length <= 128;
    let formatted = '';
    if (valid && typeof window.petCreditBalanceText === 'function') {
      try { formatted = window.petCreditBalanceText(credit.balance); } catch (_) {}
    }
    const parts = typeof formatted === 'string' ? formatted.match(/^([<]?[\d,]+)(\.\d{2})$/u) : null;
    summary.replaceChildren(node('p','balance-caption','当前余额'));
    if (parts) {
      const value = node('strong','balance-value');
      value.title = credit.balance;
      value.setAttribute('aria-label',formatted);
      value.replaceChildren(node('span','balance-whole',parts[1]),node('span','balance-decimal',parts[2]));
      summary.appendChild(value);
    } else {
      summary.appendChild(node('strong','balance-state',credit.state === 'none' ? '暂无余额' : credit.state === 'unlimited' ? '不限额' : '暂未提供'));
    }
    if (credit.state === 'stale') summary.appendChild(node('p','balance-status','余额已过期，等待更新'));
    else if (credit.usageStatus === 'blocked') summary.appendChild(node('p','balance-status blocked','已达花费限制'));
    content.replaceChildren(summary);
  }
  function render(value) {
    try {
      const model = copyModel(value);
      const change = !lastModel || lastModel.action !== model.action || lastModel.period !== model.period || lastModel.bucketId !== model.bucketId;
      const focusedBucket = !change ? document.activeElement?.dataset?.bucketOption : null;
      const bucketScroll = !change ? content.querySelector('.zcode-bucket-grid')?.scrollLeft : undefined;
      bucketOptions = [];
      if (model.sourceId !== 'zcode' || model.action !== 'trend') pendingBucket = null;
      const historyOpen = !change && panel.querySelector('.opportunity-history')?.open === true;
      const focusedThread = !change ? document.activeElement?.dataset?.threadId : null;
      const focusedPeriod = !change ? document.activeElement?.dataset?.period : null;
      const focusedView = !change ? document.activeElement?.dataset?.view : null;
      const focusedExpiry = !change ? document.activeElement?.dataset?.expiry : null;
      const focusedHelp = !change && document.activeElement?.dataset?.help === 'chart';
      const openExpiry = !change ? content.querySelector('.reset-event[open]')?.dataset.expiry : null;
      const helpOpen = !change && content.querySelector('.chart-help')?.open;
      lastModel = model;
      appearance = model.appearance; if (model.colorMode) colorMode = model.colorMode; theme();
      panel.dataset.action = model.action;
      document.title = model.sourceId === 'zcode' ? 'ZCode 详情' : 'Codex 详情';
      panel.dataset.source = model.sourceId;
      panel.querySelector('.trend-tabs')?.remove();
      back.hidden = !model.returnToTrend;
      if (readAll) { readAll.hidden = model.action !== 'results' || !model.results.length; readAll.disabled = markingRead || model.generation === null; }
      if (model.action === 'trend') renderTrend(model);
      else if (model.action === 'opportunities') renderOpportunities(model);
      else if (model.action === 'quota' && model.sourceId === 'zcode') renderQuota(model);
      else if (model.action === 'credits') renderCredits(model);
      else renderActivity(model);
      if (historyOpen && panel.querySelector('.opportunity-history')) panel.querySelector('.opportunity-history').open = true;
      if (openExpiry) { const event = Array.from(content.querySelectorAll('.reset-event')).find(event=>event.dataset.expiry===openExpiry); if(event)event.open=true; }
      if (helpOpen && content.querySelector('.chart-help')) content.querySelector('.chart-help').open=true;
      if (change) {
        if (pendingBucket && pendingBucket === model.bucketId) { focusBucket(bucketOptions.find(option=>option.dataset.bucketOption === pendingBucket)); pendingBucket = null; }
        else { title.focus(); bucketOptions.find(option=>option.getAttribute('aria-pressed') === 'true')?.scrollIntoView?.({block:'nearest',inline:'nearest'}); }
      }
      else if (focusedThread) {
        const next = Array.from(content.querySelectorAll('.activity-item')).find(element => element.dataset.threadId === focusedThread);
        (next || title).focus();
      } else if (focusedPeriod) {
        const next = Array.from(panel.querySelectorAll('.trend-tabs button')).find(element => element.dataset.period === focusedPeriod);
        next?.focus();
      } else if (focusedView) {
        content.querySelector(`[data-view="${focusedView}"]`)?.focus();
      } else if (focusedExpiry) {
        const next=Array.from(content.querySelectorAll('.reset-event-trigger')).find(event=>event.dataset.expiry===focusedExpiry);
        (next||title).focus();
      } else if (focusedHelp) {
        content.querySelector('.chart-help summary')?.focus();
      }
      if (focusedBucket) bucketOptions.find(option=>option.dataset.bucketOption === focusedBucket)?.focus({preventScroll:true});
      const rail = content.querySelector('.zcode-bucket-grid');
      if (rail && bucketScroll !== undefined) rail.scrollLeft = bucketScroll;
      scheduleExpiry(model);
      resize();
    } catch (_) { window.clearTimeout?.(expiryTimer); content.replaceChildren(node('p','empty-state','详情暂未提供')); resize(); }
  }
  readAll?.addEventListener('click',async () => {
    if (markingRead || lastModel?.action !== 'results' || !lastModel.results.length || lastModel.generation === null) return;
    const generation = lastModel.generation;
    markingRead = true; readAll.disabled = true;
    try {
      if (await bridge.markAllRead(generation) !== true) throw new Error('MARK_READ_FAILED');
      if (readAll.hidden) title.focus();
    } catch (_) {
      if (lastModel?.action === 'results' && lastModel.generation === generation) {
        content.querySelector('.read-error')?.remove();
        content.appendChild(node('p','panel-note read-error','未能保存已读状态，请重试。')); resize();
      }
    } finally { markingRead = false; readAll.disabled = lastModel?.generation === null; }
  });
  close.addEventListener('click',() => invoke('close'));
  back.addEventListener('click',() => invoke('openDetail','trend',lastModel?.returnPeriod || (lastModel?.sourceId === 'zcode' ? lastModel?.bucketId : lastModel?.period)));
  window.addEventListener('keydown',event => { if (event.key === 'Escape') { event.preventDefault(); invoke('close'); } });
  const unsubscribe = bridge.onModel(render);
  const unsubscribeColor = bridge.onColorMode?.((value, preference) => { colorMode = value === 'accessible' ? 'accessible' : 'standard'; if (['light','dark','system'].includes(preference)) appearance = preference; theme(); });
  const mediaChange = () => theme(); media?.addEventListener?.('change',mediaChange);
  window.addEventListener('beforeunload',() => { try { window.clearTimeout?.(expiryTimer); unsubscribe?.(); unsubscribeColor?.(); media?.removeEventListener?.('change',mediaChange); } catch (_) {} });
  theme();
})();

},"workbuddy-label-renderer.js":function(document,window){
(() => {
  const api = window.qiuqiuWorkBuddyLabel;
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab') document.documentElement.dataset.keyboard = 'true';
  }, true);
  document.addEventListener('pointerdown', () => { document.documentElement.dataset.keyboard = 'false'; }, true);
  const el = id => document.getElementById(id);
  const amount = n => Number.isFinite(n) ? n.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—';
  const shortDate = n => n === null ? '未知' : new Date(n).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  const exactDate = n => n === null ? '未知' : new Date(n).toLocaleString('zh-CN', { hour12: false });
  const cycleDate = n => {
    if (!Number.isFinite(n)) return '刷新时间未知';
    const date = new Date(n), pad = value => String(value).padStart(2, '0');
    return `${date.getMonth() + 1}/${date.getDate()} ${pad(date.getHours())}:${pad(date.getMinutes())} 刷新`;
  };
  function fitEnterpriseAmounts() {
    const value = el('expanded-total'), limit = el('limit-value'), status = el('balance-state'), caption = el('balance-caption');
    value.style.fontSize = ''; limit.style.fontSize = ''; status.hidden = false;
    caption.title = ''; caption.setAttribute('aria-label', caption.textContent);
    if (el('quota-label').dataset.scope !== 'enterprise' || el('quota-label').dataset.expanded !== 'true'
      || !value.getBoundingClientRect || !window.getComputedStyle || !document.createRange) return;
    caption.textContent = '积分'; caption.setAttribute('aria-label', '积分');
    const entries = [{ value, row: el('value-row') }, ...(limit.dataset.unlimited === 'true' ? [] : [{ value: limit, row: el('limit-row') }])];
    if (entries.some(entry => entry.row.getBoundingClientRect().width <= 0)) return;
    for (const entry of entries) entry.value.style.fontSize = '22px';
    const textRange = document.createRange();
    let size = 22;
    const fittedSize = () => Math.min(size, ...entries.map(entry => {
      const gap = parseFloat(window.getComputedStyle(entry.row).columnGap) || 0;
      const reserved = entry.value === value && !status.hidden ? status.getBoundingClientRect().width + gap : 0;
      const available = entry.row.getBoundingClientRect().width - reserved - .5;
      textRange.selectNodeContents(entry.value);
      const measured = textRange.getBoundingClientRect().width;
      return measured > 0 ? size * Math.max(0, available) / measured : size;
    }));
    if (fittedSize() < 22) {
      // The header already names the unit; keep query status visible there when the values need the space.
      status.hidden = true; caption.textContent = status.textContent; caption.title = status.title;
      caption.setAttribute('aria-label', status.title || status.textContent);
    }
    // Optical font sizing changes glyph proportions, so remeasure after shrinking.
    for (let pass = 0; pass < 3; pass++) {
      // shortcut: keep at least 10px; use a wider layout if amounts outgrow this card.
      const next = Math.max(10, Math.floor(fittedSize() * 10) / 10);
      if (next === size) break;
      size = next;
      for (const entry of entries) entry.value.style.fontSize = `${size}px`;
    }
  }
  window.addEventListener?.('resize', fitEnterpriseAmounts);
  let appearance = 'system';
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const applyAppearance = () => {
    const resolved = appearance === 'system' ? (system?.matches ? 'dark' : 'light') : appearance;
    document.documentElement.dataset.appearance = resolved;
    document.documentElement.dataset.accessibleAppearance = resolved;
  };
  api.onColorMode?.((mode, preference, theme) => {
    document.documentElement.dataset.colorMode = mode;
    document.documentElement.dataset.uiTheme = theme;
    appearance = preference; applyAppearance();
  });
  system?.addEventListener('change', applyAppearance);
  el('toggle').addEventListener('click', () => api.toggle());
  el('refresh').addEventListener('click', () => api.refresh());
  el('expanded-header').addEventListener('click', () => api.toggle());
  let quotaOnly = false, tasksAvailable = true;
  el('tasks').addEventListener('click', () => { if (tasksAvailable) api.tasks('tasks'); });
  el('results').addEventListener('click', () => { if (tasksAvailable) api.tasks('results'); });
  el('expanded-header').addEventListener('contextmenu', event => { event.preventDefault(); api.refresh(); });
  el('trend').addEventListener('click', () => api.trend());
  api.onState(state => {
    appearance = ['light', 'dark'].includes(state.appearance) ? state.appearance : 'system';
    applyAppearance();
    el('quota-label').dataset.expanded = String(state.expanded);
    el('quota-label').dataset.queryState = state.busy ? 'busy' : state.error || state.stale ? 'error' : 'ready';
    document.body.dataset.expanded = String(state.expanded);
    document.body.dataset.invalid = String(!state.busy && Boolean(state.error || state.stale));
    el('toggle').setAttribute('aria-expanded', String(state.expanded));
    el('expanded-header').setAttribute('aria-expanded', String(state.expanded));
    el('details').hidden = !state.expanded;
    const r = state.report, invalid = Boolean(r && (state.error || state.stale));
    const website = r?.scope === 'website-summary';
    quotaOnly = state.quotaOnly === true;
    tasksAvailable = !quotaOnly || state.tasksEnabled === true;
    el('tasks').hidden = !tasksAvailable; el('results').hidden = !tasksAvailable;
    el('tasks').style.display = tasksAvailable ? '' : 'none'; el('results').style.display = tasksAvailable ? '' : 'none';
    if (el('tasks').parentElement) el('tasks').parentElement.style.display = tasksAvailable ? '' : 'none';
    el('refresh').hidden = tasksAvailable;
    const enterprise = r?.scope === 'enterprise', unlimited = enterprise && r.unlimited === true;
    const unit = enterprise ? '额度' : '积分', balance = r ? amount(unlimited ? r.used : r.total) : '—';
    const metric = unlimited ? '本期已用' : '剩余额度';
    const label = state.busy ? '查询中' : state.errorCode === 'LOGIN_REQUIRED' ? '需登录' : invalid ? '待更新' : r ? enterprise ? unlimited ? '已用' : '剩余' : website ? '网站' : unit : '未连接';
    el('quota-label').dataset.scope = website ? 'website-summary' : enterprise ? 'enterprise' : 'personal';
    el('metrics').className = enterprise ? 'v20-periods dual' : '';
    el('metric-label').textContent = enterprise ? metric : '';
    el('metric-label').hidden = !enterprise;
    el('limit-cell').hidden = !enterprise;
    el('limit-value').textContent = enterprise ? unlimited ? '不限额' : amount(r.limit) : '—';
    el('limit-value').dataset.unlimited = String(unlimited);
    el('limit-value').title = enterprise ? `${unlimited ? '企业额度未设上限' : `额度上限 ${amount(r.limit)} 积分`}${invalid ? '（上次成功查询的数据，待更新）' : ''}` : '';
    el('limit-value').setAttribute('aria-label', el('limit-value').title);
    el('period').textContent = label;
    el('total').textContent = balance;
    el('expanded-total').textContent = balance;
    el('balance-caption').textContent = enterprise ? '积分' : '剩余积分';
    el('balance-caption').title = '';
    el('balance-caption').setAttribute('aria-label', el('balance-caption').textContent);
    el('expanded-total').dataset.long = String(!enterprise && el('expanded-total').textContent.length > 13);
    el('expanded-total').dataset.empty = String(!r);
    el('expanded-total').title = r ? `${website ? `网站积分汇总剩余 ${balance} 积分；未提供分类` : enterprise ? `${metric} ${balance} 积分${unlimited ? '；企业额度未设上限' : ''}` : `${balance} 积分余额`}${invalid ? '（上次成功查询的数据，待更新）' : ''}` : '尚无积分数据';
    el('expanded-total').setAttribute('aria-label', el('expanded-total').title);
    el('balance-state').textContent = enterprise && ['已用', '剩余'].includes(label) ? '积分' : label;
    el('total').dataset.long = String(el('total').textContent.length >= 7);
    el('plan').textContent = r?.plan || '尚无积分数据';
    el('balances').hidden = enterprise || website;
    el('basic-label').textContent = enterprise ? '已用' : '基础';
    el('reward-label').textContent = enterprise ? '限额' : '奖励';
    el('basic-item').hidden = unlimited;
    el('reward-item').hidden = false;
    el('purchased-item').hidden = enterprise;
    for (const key of ['basic', 'reward', 'purchased']) {
      const value = website ? '—' : enterprise ? key === 'basic' ? amount(r.used) : key === 'reward' ? unlimited ? '未设上限' : amount(r.limit) : '—' : r ? amount(r[key]) : '—';
      el(key).textContent = value;
      el(key).title = website ? '网站汇总未提供分类' : enterprise ? `${key === 'basic' ? '已用' : '限额'} ${value}` : r ? `${value} 积分` : '尚无积分数据';
    }
    el('refresh-date').textContent = website ? '网站积分汇总' : enterprise ? cycleDate(r.nextRefreshAt) : `${r ? shortDate(r.nextRefreshAt) : '—'} 刷新`;
    el('refresh-date').title = website ? '网站积分汇总；该来源未提供周期刷新时间' : `${enterprise ? '企业周期刷新' : '基础刷新'}：${r ? exactDate(r.nextRefreshAt) : '未知'}`;
    el('refresh-date').setAttribute('aria-label', el('refresh-date').title);
    const first = r?.expires?.slice().sort((a, b) => a.at - b.at)[0];
    const expiring = first ? r.expires.filter(e => e.at === first.at).reduce((n, e) => n + e.amount, 0) : 0;
    el('expiry').hidden = unlimited;
    el('expiry').textContent = website ? '未提供分类' : enterprise ? unlimited ? '' : `已用 ${amount(r.used)} 积分` : first ? `${amount(expiring)} · ${shortDate(first.at)}到期` : '到期 —';
    el('expiry').title = website ? '该来源未提供基础、奖励、购买分类或到期信息' : enterprise ? unlimited ? '' : `本期已用 ${amount(r.used)} 积分` : first ? `最近到期：${amount(expiring)} 积分 · ${exactDate(first.at)}` : '最近到期：暂无数据';
    el('expiry').setAttribute('aria-label', el('expiry').title);
    const retry = !state.busy && state.error && Number.isFinite(state.nextRetryAt) ? `下次重试：${exactDate(state.nextRetryAt)}` : '';
    const status = state.spaceError ? '空间不足，保持收起；可移动球球后重试' : state.busy ? '正在更新…' : [state.error || (state.stale ? '上次查询数据待更新' : ''), retry].filter(Boolean).join('；');
    const updated = r ? `上次成功查询：${exactDate(r.updatedAt)}` : '尚未成功查询';
    el('balance-state').title = `${r ? status || (unlimited ? '本期已用积分' : enterprise ? '企业额度' : website ? '网站积分汇总，未提供分类' : '可用积分') : `WorkBuddy 未连接${status ? `；${status}` : ''}`}；${updated}`;
    el('balance-state').setAttribute('aria-label', el('balance-state').title);
    el('refresh').title = `刷新 WorkBuddy ${unit}；${updated}`;
    el('expanded-header').title = `${updated}；${state.busy ? '正在更新' : retry || (state.error ? state.error : website ? '网站积分汇总，可手动刷新' : '每5分钟自动更新')}，右键立即刷新${unit}`;
    const activity = state.activity || {};
    const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
    const running = count(activity.runningCount), unread = count(activity.unreadCount);
    el('running-count').textContent = running === null ? '—' : String(running);
    el('unread-count').textContent = unread === null ? '—' : String(unread);
    el('tasks').disabled = website || !tasksAvailable; el('results').disabled = website || !tasksAvailable;
    el('tasks').title = website ? '网站积分汇总未提供任务状态' : `查看球球内任务；${running === null ? '实时进行中数量暂未提供' : `进行中 ${running} 项`}；范围：本机已同步任务`;
    el('results').title = website ? '网站积分汇总未提供待查看任务' : `查看球球内待查看任务；${unread === null ? '待查看数量暂未提供' : `本机已同步记录中待查看 ${unread} 项`}；不是全局任务统计`;
    el('tasks').setAttribute('aria-label', el('tasks').title);
    el('results').setAttribute('aria-label', el('results').title);
    el('toggle').title = `WorkBuddy ${website ? '网站积分汇总' : unlimited ? `本期已用 ${balance} 积分` : unit} · ${status || '点击展开'}`;
    el('toggle').setAttribute('aria-label', `WorkBuddy ${r ? website ? `网站积分汇总剩余 ${balance} 积分，未提供分类` : enterprise ? `${metric} ${balance} 积分${unlimited ? '，企业额度未设上限' : ''}` : `${balance} 积分` : '未连接'}${status ? `，${status}` : ''}`);
    el('refresh').disabled = state.busy;
    el('trend').title = website ? '查看网站积分汇总说明；该来源未提供消耗记录' : '查看官方积分消耗走势与每日消耗';
    fitEnterpriseAmounts();
  });
})();

},"workbuddy-tasks-renderer.js":function(document,window){
(function (root) {
  const cleanText = (value, limit) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, limit) : '';
  const time = value => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000 ? value : null;
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  function clean(value) {
    const report = value?.report;
    return { busy: value?.busy === true, error: value?.error ? '任务读取失败，请刷新重试' : null,
      report: report?.source === 'local-session-cache' && report.scope === 'current-account' ? {
        observedAt: time(report.observedAt), pendingReview: count(report.pendingReview), total: count(report.total), truncated: report.truncated === true,
        items: Array.isArray(report.items) ? report.items.slice(0, 100).filter(item => item && typeof item.id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(item.id)).map(item => ({
          id: item.id, title: cleanText(item.title, 240) || '未命名任务', status: ['completed', 'terminated', 'running'].includes(item.status) ? item.status : 'unknown',
          unread: item.unread === true, updatedAt: time(item.updatedAt)
        })).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)) : []
      } : null };
  }
  if (typeof module !== 'undefined') { module.exports = { clean }; return; }
  const doc = root.document, el = id => doc.getElementById(id);
  const api = root.petWorkBuddyDetails;
  const statuses = { completed: '上次已完成', terminated: '上次已结束', running: '实时状态未同步', unknown: '实时状态未同步' };
  const date = at => at === null ? '时间暂未提供' : new Date(at).toLocaleString('zh-CN', { hour12: false });
  const node = (tag, className, text) => { const value = doc.createElement(tag); if (className) value.className = className; if (text !== undefined) value.textContent = text; return value; };
  const svgNode = (tag, attrs) => { const value = doc.createElementNS('http://www.w3.org/2000/svg', tag); for (const [key, text] of Object.entries(attrs)) value.setAttribute(key, text); return value; };
  let current = null, mode = 'tasks', resize = () => {};
  const resized = () => { try { resize(); } catch (_) {} };
  function title(text, amount) {
    el('details-title').replaceChildren(node('span', '', text), ...(amount === null ? [] : [node('span', 'activity-count', String(amount))]), node('small', 'title-product', 'WorkBuddy'));
  }
  function readAllButton() {
    let button = el('details-read-all');
    if (button) return button;
    button = node('button', '', ''); button.id = 'details-read-all'; button.type = 'button';
    const icon = svgNode('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    icon.appendChild(svgNode('path', { d: 'M10 7V4a2 2 0 0 1 4 0v3M6.5 11.5l-1.6 8Q4.6 21 6.1 21h11.8q1.5 0 1.2-1.5l-1.6-8M10 15l-1 6' }));
    icon.appendChild(svgNode('rect', { x: '4', y: '7', width: '16', height: '4.5', rx: '2.25' }));
    button.appendChild(icon); button.appendChild(node('span', '', '全部已查看'));
    button.title = '清除球球内全部待查看提醒，不修改 WorkBuddy 的未读标记';
    button.addEventListener('click', () => api?.clearTasks?.());
    const tools = doc.querySelector('.panel-tools'); tools.parentNode.insertBefore(button, tools);
    return button;
  }
  function drawDevice() {
    const host = el('task-view'), tasks = current.tasks || {};
    title('设备任务记录', null);
    const clear = el('details-read-all'); if (clear) clear.hidden = true;
    host.replaceChildren(node('p', 'panel-note', '原工具事件与设备历史分别展示；账号归属未核实，不代表当前聊天账号。'));
    host.appendChild(node('h3', '', '原工具最近事件'));
    const live = tasks.liveObservations?.observations || [];
    const phases = { 'submitted': '已提交请求', 'stop-observed': '已停止，完成待确认', 'session-opened': '会话已打开', 'session-ended': '会话已结束，任务终态未确认', 'failure-observed': '观察到失败事件', 'final-stop-observed': '观察到主回复停止' };
    const ul = node('ul', 'activity-list');
    for (const row of live) {
      const terminal = row.terminalConfirmed === true && row.terminalKind === 'main-reply';
      const status = terminal ? ({ completed: '原工具主回复已完成', failed: '原工具主回复失败', interrupted: '原工具主回复已中断' }[row.state] || '主回复状态待确认') : phases[row.phase] || '状态待确认';
      const li = node('li', 'panel-note', `${status}；整体任务状态未确认${row.realtime ? '' : '（上次事件）'} · ${date(row.observedAt)}`); ul.appendChild(li);
    }
    host.appendChild(live.length ? ul : node('p', 'empty-state', '尚未收到原工具事件'));
    host.appendChild(node('h3', '', '设备历史缓存'));
    const history = tasks.deviceHistory;
    host.appendChild(node('p', 'panel-note', '仅为所选设备缓存范围；历史完成不代表当前任务完成。'));
    if (!history) host.appendChild(node('p', 'empty-state', '尚未读取设备历史缓存'));
    else if (!history.items.length) host.appendChild(node('p', 'empty-state', '所选缓存范围没有可展示的记录'));
    else {
      const list = node('ul', 'activity-list');
      for (const item of history.items) {
        const li = node('li', 'panel-note'); li.appendChild(node('b', '', item.title));
        li.appendChild(node('p', '', `${({ 'last-completed': '上次已完成', 'last-interrupted': '上次已中断', 'last-failed': '上次失败' })[item.state] || '历史状态未知'} · ${date(item.updatedAt)}`)); list.appendChild(li);
      }
      host.appendChild(list);
      if (history.truncated) host.appendChild(node('p', 'panel-note', '仅展示部分设备历史记录'));
    }
    if (tasks.error) host.appendChild(node('p', 'panel-note', '设备任务记录暂不可用。'));
    resized();
  }
  function draw() {
    if (current.tasks?.deviceHistory || current.tasks?.liveObservations) return drawDevice();
    const state = clean(current.tasks), report = state.report, host = el('task-view');
    const list = mode === 'results' && report ? report.items.filter(item => item.unread) : [];
    title(mode === 'results' ? '待查看' : '进行中', mode === 'results' ? report?.pendingReview ?? null : null);
    const clear = readAllButton(); clear.hidden = mode !== 'results' || !list.length; clear.disabled = state.busy;
    const tabs = node('div', 'trend-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', '任务');
    for (const [action, label] of [['tasks', '进行中'], ['results', `待查看${report?.pendingReview === null || !report ? '' : `（${report.pendingReview}）`}`]]) {
      const tab = node('button', '', label); tab.type = 'button'; tab.id = `task-tab-${action}`;
      tab.setAttribute('aria-pressed', String(mode === action)); tab.addEventListener('click', () => { mode = action; draw(); }); tabs.appendChild(tab);
    }
    const tools = node('div', 'chart-meta'); tools.appendChild(tabs);
    const refresh = node('button', 'reset-link', state.busy ? '读取中…' : '刷新'); refresh.type = 'button'; refresh.id = 'tasks-refresh'; refresh.disabled = state.busy;
    refresh.title = report ? `本机已同步于 ${date(report.observedAt)}；实时运行状态尚未确认` : '读取本机已同步任务，实时运行状态尚未确认';
    refresh.addEventListener('click', () => api?.refreshTasks?.()); tools.appendChild(refresh);
    host.replaceChildren(tools);
    if (state.error) { const error = node('p', 'panel-note', state.error); error.id = 'tasks-error'; error.setAttribute('role', 'status'); host.appendChild(error); }
    if (!list.length) {
      const message = state.busy ? '正在读取任务…' : mode === 'tasks' ? '暂无可确认的进行中任务' : !report ? '待查看记录暂未同步' : '暂无待查看任务';
      const empty = node('p', 'empty-state', message); empty.id = 'tasks-empty';
      empty.title = mode === 'tasks' ? '本机历史状态不能证明任务仍在运行，暂不展示历史 running 或已完成记录' : '仅包含当前账户在球球内尚未查看的本机已同步记录'; host.appendChild(empty);
    } else {
      const ul = node('ul', 'activity-list'); ul.id = 'tasks-list';
      for (const item of list) {
        const li = node('li'), row = node('button', 'activity-item'); row.type = 'button'; row.dataset.taskId = item.id;
        const icon = node('span', 'activity-icon'); icon.setAttribute('aria-hidden', 'true');
        const art = svgNode('svg', { viewBox: '0 0 20 20' }); art.appendChild(svgNode('path', { d: item.status === 'completed' ? 'M4 10l4 4 8-9' : 'M5 5l10 10M15 5L5 15' })); icon.appendChild(art);
        const copy = node('span', 'activity-copy'); copy.appendChild(node('b', '', item.title)); copy.appendChild(node('small', '', statuses[item.status]));
        row.appendChild(icon); row.appendChild(copy); row.appendChild(node('span', 'unread-marker'));
        row.title = `打开对应 WorkBuddy 会话；本机同步时间 ${date(item.updatedAt)}`;
        row.addEventListener('click', () => api?.openTask?.(item.id));
        li.appendChild(row); ul.appendChild(li);
      }
      host.appendChild(ul);
    }
    resized();
  }
  root.workBuddyTasksView = { render(value, onResize) {
    const active = ['tasks', 'results'].includes(value?.action);
    el('quota-view').hidden = active; el('task-view').hidden = !active;
    if (!active) { current = null; title('消耗趋势', null); const button = el('details-read-all'); if (button) button.hidden = true; return false; }
    if (current?.action !== value.action) mode = value.action;
    current = value; resize = typeof onResize === 'function' ? onResize : () => {}; draw(); return true;
  } };
})(typeof window === 'undefined' ? globalThis : window);

},"workbuddy-details-renderer.js":function(document,window){
(() => {
  const api = window.petWorkBuddyDetails, el = id => document.getElementById(id);
  let state = {}, period = 'week', view = 'daily', preference = 'system', openRevision = null;
  const amount = value => value.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  function theme() {
    const value = preference === 'system' ? system.matches ? 'dark' : 'light' : preference;
    document.documentElement.dataset.appearance = value;
    document.documentElement.dataset.resolvedAppearance = value;
    document.documentElement.dataset.accessibleAppearance = value;
  }
  system.addEventListener('change', theme);
  api.onColorMode((mode, appearance, color) => {
    document.documentElement.dataset.colorMode = mode; document.documentElement.dataset.uiTheme = color;
    preference = appearance; theme();
  });
  function resize() {
    if (!api.resize || !window.getComputedStyle) return;
    const measure = () => {
      const panel = el('details-panel'), content = el('details-content'), style = window.getComputedStyle(panel);
      const height = Math.ceil(content.getBoundingClientRect().bottom - panel.getBoundingClientRect().top
        + (panel.scrollTop || 0) + parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth));
      if (Number.isFinite(height)) api.resize(Math.max(120, Math.min(700, height)));
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(measure); else measure();
  }
  function svgNode(tag, attrs = {}, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function drawUsage(usage) {
    const today = view === 'records' && period === 'today';
    const midnight = Date.parse(usage.endDate + 'T00:00:00+08:00');
    let cumulative = 0;
    const points = today ? [{ at: midnight, value: 0, credits: 0 }, ...usage.todayRecords.map(record => ({ at: record.at, credits: record.credits, value: cumulative += record.credits }))]
      : usage.days.map(day => ({ date: day.date, credits: day.credits, value: view === 'daily' ? day.credits : cumulative += day.credits }));
    const maximum = Math.max(...points.map(point => point.value)), y = value => maximum ? 108 - value / maximum * 80 : 108;
    const svg = svgNode('svg', { viewBox: '0 0 374 144', class: `trend-chart${view === 'daily' ? ' daily-chart' : ''}`, role: 'img', 'aria-label': view === 'daily' ? '官方近7天每日实际消耗积分' : today ? '官方今日按真实请求时间累计消耗积分' : '官方近7天按日累计消耗积分' });
    const ticks = (maximum ? [0, maximum / 2, maximum] : [0]).map(value => ({ value, label: svgNode('text', { y: y(value) + 3, 'text-anchor': 'end' }, amount(value)) }));
    svg.append(...ticks.map(tick => tick.label));
    el('usage-plot').append(svg);
    // Match Codex's horizontal bounds without changing chart height; reserve extra room only for long credit values.
    const left = Math.max(374 * 30 / 368, ...ticks.map(tick => tick.label.getComputedTextLength() + 5)), right = 374 * 350 / 368;
    const x = index => view === 'daily' ? left + (index + .5) / points.length * (right - left)
      : today ? points.at(-1).at === midnight ? left : left + (points[index].at - midnight) / (points.at(-1).at - midnight) * (right - left) : left + index / (points.length - 1) * (right - left);
    for (const { value, label } of ticks) { label.setAttribute('x', left - 5); svg.append(svgNode('path', { class: 'axis', d: `M${left} ${y(value)}H${right}` })); }

    if (view === 'daily') {
      for (const [index, point] of points.entries()) { const bar = svgNode('rect', { class: 'daily-bar', x: x(index) - 9, y: y(point.value), width: 18, height: 108 - y(point.value), rx: 3, fill: 'var(--detail-blue)' }); bar.append(svgNode('title', {}, `${point.date} · ${amount(point.credits)}积分`)); svg.append(bar); }
    } else if (points.length > 1) {
      const path = today ? points.map((point, index) => `${index ? 'L' : 'M'}${x(index)} ${y(point.value)}`).join('') : window.TrendCurve.path(points.map((point, index) => [x(index), y(point.value)]));
      svg.append(svgNode('path', { class: 'observed-area', d: `${path}L${x(points.length - 1)} 108L${x(0)} 108Z` }), svgNode('path', { class: 'observed-line', d: path }));
    }
    for (const [index, point] of points.entries()) {
      const anchor = view === 'daily' ? 'middle' : index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle';
      const dot = svgNode('circle', { class: `point${!today || index === 0 || index === points.length - 1 ? ' endpoint' : ''}`, cx: x(index), cy: y(point.value), r: 2 });
      dot.append(svgNode('title', {}, `${today ? new Date(point.at).toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }) : point.date} · ${view === 'daily' ? '当日' : '累计'}消耗${amount(point.value)}积分`)); svg.append(dot);
      if (!today || index === 0 || index === points.length - 1) svg.append(svgNode('text', { class: 'daily-value', x: x(index), y: y(point.value) - 8, 'text-anchor': anchor }, amount(point.value)));
      if (!today || index === 0 || index === points.length - 1 && point.at !== points[0].at) svg.append(svgNode('text', { x: x(index), y: 132, 'text-anchor': anchor }, today ? new Date(point.at).toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }) : point.date.slice(5).replace('-', '/')));
    }
  }
  function render() {
    el('today').setAttribute('aria-pressed', String(view !== 'daily' && period === 'today'));
    el('week').setAttribute('aria-pressed', String(view === 'daily' || period === 'week'));
    el('view-records').setAttribute('aria-selected', String(view === 'records'));
    el('view-daily').setAttribute('aria-selected', String(view === 'daily'));
    const website = state.report?.scope === 'website-summary';
    const enterprise = state.report?.scope === 'enterprise', unlimited = enterprise && state.report.unlimited === true;
    const value = unlimited ? state.report.used : state.report?.total;
    el('balance').textContent = Number.isFinite(value) ? amount(value) : '—';
    el('balance').setAttribute('aria-label', unlimited ? `本期已用 ${el('balance').textContent} 积分，企业额度未设上限` : el('balance').textContent);
    el('balance-label').textContent = unlimited ? '本期已用' : enterprise ? '剩余额度' : website ? '网站剩余积分' : '可用积分';
    el('period-switch').hidden = view === 'daily';
    el('change-label').textContent = (view === 'daily' || period === 'week') ? '近7天消耗' : '今日消耗';
    const usageState = state.usage || {}, usage = usageState.report;
    el('explanation').hidden = website;
    const websiteUsage = usage?.source === 'website-usage' && usage.scope === 'website-request-usage';
    const available = (!website && usage?.source === 'official-request-usage' || website && websiteUsage) && usage.complete === true && usage.timezone === 'Asia/Shanghai' && Array.isArray(usage.days) && usage.days.length === 7 && Array.isArray(usage.todayRecords);
    el('change').textContent = available ? amount(view === 'daily' || period === 'week' ? usage.totalCredits : usage.todayCredits) : '—';
    el('usage-plot').replaceChildren(); el('usage-empty').hidden = available;
    if (available) drawUsage(usage);
    el('updated').textContent = Number.isFinite(available ? usage.updatedAt : state.report?.updatedAt) ? new Date(available ? usage.updatedAt : state.report.updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
    el('updated').title = websiteUsage ? '网站消耗记录上次成功查询时间' : website ? '网站积分汇总上次成功查询时间' : available ? '官方消耗上次成功查询时间' : unlimited ? '本期已用积分上次成功查询时间' : '余额上次成功查询时间';
    el('hint').textContent = website && !websiteUsage ? '此来源未提供消耗记录' : usageState.busy ? '正在同步消耗记录…' : '消耗统计暂不可用';
    el('unavailable-note').textContent = website && !websiteUsage ? '当前仅为网站积分汇总，未提供基础、奖励、购买分类' : usageState.busy ? '正在读取 WorkBuddy 官方积分记录' : '暂未取得 WorkBuddy 官方消耗记录';
    const upcoming = Array.isArray(state.report?.expires) ? state.report.expires.filter(e => e.at > Date.now() && e.amount > 0).sort((a, b) => a.at - b.at) : [];
    const expiration = upcoming[0], date = at => new Date(at).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
    const expiring = expiration ? upcoming.filter(e => e.at === expiration.at).reduce((total, e) => total + e.amount, 0) : 0;
    el('expiry-block').dataset.warning = String(!website && Boolean(expiration));
    el('expiry-note').textContent = website ? '未提供到期与分类信息' : unlimited ? '企业额度未设上限' : enterprise ? `本周期已用 ${amount(state.report.used)} 积分` : expiration ? `${amount(expiring)} 积分 ${date(expiration.at)} 到期` : state.report ? '暂无已知即将到期积分' : '暂未取得积分余额';
    el('refresh-note').textContent = website ? '网站汇总未提供刷新时间' : Number.isFinite(state.report?.nextRefreshAt) ? `${enterprise ? '企业周期' : '基础积分'} ${date(state.report.nextRefreshAt)} 刷新` : enterprise ? '企业周期刷新时间暂未知' : '刷新时间暂未知';
    el('balance-note').textContent = state.stale ? `${unlimited ? '已用积分' : '余额'}为上次查询结果，请刷新。` : '';
    el('balance-note').hidden = !state.stale;
    resize();
  }
  for (const value of ['today', 'week']) el(value).addEventListener('click', () => { period = value; render(); });
  for (const value of ['records', 'daily']) el(`view-${value}`).addEventListener('click', () => { view = value; render(); });
  el('details-close').addEventListener('click', () => api.close());
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !event.isComposing) { event.preventDefault(); api.close(); } });
  api.onModel(value => {
    if (Number.isSafeInteger(value?.openRevision) && value.openRevision > 0 && value.openRevision !== openRevision) {
      openRevision = value.openRevision; view = 'daily'; period = 'week'; window.DetailsPopovers?.closeAll();
    }
    state = value; preference = ['light', 'dark'].includes(value.appearance) ? value.appearance : 'system'; theme();
    if (value.quotaOnly === true && value.tasksEnabled !== true) { el('task-view').hidden = true; el('quota-view').hidden = false; }
    else if (window.workBuddyTasksView?.render(value, resize)) return;
    render();
  });
})();

}};
/* Synthetic website examples; no account, history, or persistence access. */
const integrationWindow={};
(() => {
  'use strict';
  const day = 86400000;
  function zcode({ now, expanded, action, bucketId, appearance, colorMode, generation }) {
    const items = [['GLM-5.3', 68], ['GLM-5.3-Flash', 82]].map(([label, remaining], index) => ({
      sourceId: 'zcode', bucketId: `zcode:demo:${index}`, label, planName: 'ZCode Start Plan',
      periodKind: 'daily', periodStart: now - 16 * 3600000, resetsAt: now + 8 * 3600000,
      windowMinutes: 1440, remaining, total: index ? 5000000 : 3000000, remainingUnits: Math.round(remaining / 100 * (index ? 5000000 : 3000000)), unit: 'token',
      pace: { state: 'slow', remainingTimePercent: 100 / 3 }
    }));
    const item = items.find(item => item.bucketId === bucketId) || items[0];
    return { sourceId: 'zcode', state: 'ready', size: 'compact', expanded, appearance, colorMode, generation,
      observedAt: now, quotaUpdatedAt: now, items, bucketId: item.bucketId, period: item.windowMinutes, action,
      activity: { runningCount: 0, unreadCount: 0 }, tasks: [], results: [],
      returnToTrend: action !== 'trend', returnPeriod: item.bucketId,
      trend: { windowMinutes: 1440, resetsAt: item.resetsAt,
        samples: Array.from({ length: 241 }, (_, index) => ({ at: item.periodStart + index * 240000,
          remaining: Math.round((100 - (100 - item.remaining) * (index / 240) ** 1.2) * 10) / 10 })),
        forecast: { state: 'estimate', status: 'safe', reason: 'estimate', reference: true,
          summary: '额度充裕', detail: '按近期用量估算，预计够用到刷新' } }
    };
  }
  function workbuddy({ now, expanded, action, appearance, colorMode }) {
    const date = at => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
    const endDate = date(now), midnight = Date.parse(`${endDate}T00:00:00+08:00`);
    const amounts = [12.8, 18.2, 9.6, 23.4, 15.2, 11.8, 8.6];
    const days = amounts.map((credits, index) => ({ date: date(midnight - (6 - index) * day), credits }));
    return { appearance, colorMode, expanded, action, busy: false, stale: false, error: null,
      report: { total: 7498.01, basic: 7000, reward: 498.01, purchased: 0, plan: '个人版', updatedAt: now,
        nextRefreshAt: midnight + 6 * day, expires: [{ amount: 98.01, at: midnight + 2 * day }] },
      activity: { runningCount: null, unreadCount: 0 },
      tasks: { report: { source: 'local-session-cache', scope: 'current-account', observedAt: now, pendingReview: 0, total: 0, items: [] } },
      usage: { report: { source: 'official-request-usage', complete: true, timezone: 'Asia/Shanghai', endDate,
        updatedAt: now, days, totalCredits: 99.6, todayCredits: 8.6,
        todayRecords: [1.2, 2.4, 5].map((credits, index) => ({ at: Math.round(midnight + (now - midnight) * (index + 1) / 3), credits })) } }
    };
  }
  integrationWindow.QiuqiuIntegrationModels = Object.freeze({ zcode, workbuddy });
})();

const root=document.querySelector('[data-product-native="quota"]');if(!root)return;
root.innerHTML='<div class="qr-demo"><div class="qr-controls" role="group" aria-label="额度来源演示"><button type="button" data-quota-source="codex" aria-pressed="true">Codex</button><button type="button" data-quota-source="zcode" aria-pressed="false">ZCode</button><button type="button" data-quota-source="workbuddy" aria-pressed="false">WorkBuddy</button><span>示例数据</span></div><div class="qr-windows"><div class="qr-cards"></div><div class="qr-details"></div></div><button class="qr-reopen" type="button" hidden>重新打开详情</button><p class="qr-feedback" role="status" hidden></p></div>';
const realDocument=document,realWindow=window,now=Date.now(),day=86400000;
let sitePaused=false;
let source='codex',action='trend',period=10080,bucketId='zcode:demo:0',expanded=true,detailClosed=false,taskState='processing',unread=false,generation=0,appearance='light';
const instances=[];
function model(){
 const options={now,expanded,action,bucketId,appearance,colorMode:'standard',generation};
 if(source!=='codex')return integrationWindow.QiuqiuIntegrationModels[source](options);
 const items=[{label:'CODEX',windowMinutes:300,remaining:82,resetsAt:now+2*3600000,pace:{state:'balanced',remainingTimePercent:40}},{label:'CODEX',windowMinutes:10080,remaining:68,resetsAt:now+2*day,pace:{state:'balanced',remainingTimePercent:29}}];
 const item=items.find(i=>i.windowMinutes===period),start=item.resetsAt-item.windowMinutes*60000;
 const count=Math.ceil((now-start)/240000),samples=Array.from({length:count+1},(_,i)=>({at:Math.round(start+(now-start)*i/count),remaining:Math.round((100-(100-item.remaining)*(i/count)**1.3)*10)/10}));
 return {state:'ready',observedAt:now,quotaUpdatedAt:now,generation,size:'compact',expanded,appearance,colorMode:'standard',items,resetCreditsAvailable:2,extraCredits:{state:'balance',balance:'1250.00'},activity:{runningCount:taskState==='processing'?1:0,unreadCount:unread?1:0},action,period,
 tasks:taskState==='processing'?[{id:'demo-layout',title:'检查示例页面布局',state:'active',updatedAt:now}]:[],results:unread?[{id:'demo-notes',title:'检查示例页面布局',state:'completed',updatedAt:now}]:[],resetDetailsState:'known',resetOpportunities:[{expiresAt:now+3600000,status:'available'},{expiresAt:now+day,status:'available'}],accountResetHistory:{state:'ready',updatedAt:now,events:[{kind:'granted',occurredAt:now-5*day},{kind:'redeemed',occurredAt:now-12*day}]},returnToTrend:action!=='trend',returnPeriod:period,
 trend:{windowMinutes:period,resetsAt:item.resetsAt,resetLabel:period===300?'2 小时后重置':'2 天后重置',samples,forecast:{state:'estimate',status:'safe',summary:'按当前节奏，预计可用至重置',detail:'按近期用量估算，会随实际用量变化'}}};
}
function openDetail(next,nextPeriod){if(!['trend','tasks','results','opportunities','credits','quota'].includes(next))return;action=next;if(source==='codex'&&[300,10080].includes(nextPeriod))period=nextPeriod;if(source==='zcode'&&['zcode:demo:0','zcode:demo:1'].includes(nextPeriod))bucketId=nextPeriod;detailClosed=false;update();}
function notify(text){const p=root.querySelector('.qr-feedback');p.textContent=text;p.hidden=false;}
function mount(kind,parent){
 const host=realDocument.createElement('div');host.className='qr-app qr-'+kind;parent.append(host);
 const shadow=host.attachShadow({mode:'open'}),style=realDocument.createElement('style');
 style.textContent=configs[kind].css+'\n:host{display:block;position:relative;min-width:0} .app-body{position:relative} :host([data-website-paused="true"]) *, :host([data-website-paused="true"]) *::before,:host([data-website-paused="true"]) *::after{animation-play-state:paused!important}';
 const body=realDocument.createElement('div');body.className='app-body';body.innerHTML=configs[kind].html;shadow.append(style,body);
 const heading=shadow.getElementById('details-title');if(heading){const focus=heading.focus.bind(heading);heading.focus=options=>{if(root.dataset.demoActive==='true')focus({preventScroll:true,...options})};}
 const listeners=new Set(),colors=new Set(),locals={},isWork=kind.startsWith('workbuddy');
 const instance={kind,host,shadow,listeners,colors};instances.push(instance);
 const listen=(set,fn)=>{set.add(fn);return()=>set.delete(fn)};
 const onModel=fn=>listen(listeners,fn);
 const bridge={onModel,onState:onModel,onColorMode:fn=>{fn('standard',appearance,'blue');return listen(colors,fn)},toggleExpanded:()=>{expanded=!expanded;update()},toggle:()=>{expanded=!expanded;update()},openDetail,trend:()=>openDetail('trend'),tasks:next=>openDetail(next),refresh:()=>openDetail('trend'),close:()=>{detailClosed=true;update()},resize:()=>{},refreshTasks:()=>notify('示例任务已刷新。'),clearTasks:()=>notify('此处为示例任务。'),openTask:()=>notify('网页展示示例任务，不会打开本机应用。'),openThread:()=>{if(action==='results'){unread=false;taskState='viewed';update();realDocument.dispatchEvent(new CustomEvent('quota-demo-task-state',{detail:{state:'viewed'}}));}notify('示例结果：已完成桌面与手机布局检查。')},markAllRead:async()=>{unread=false;taskState='viewed';update();return true}};
 Object.assign(locals,{petQuotaLabel:bridge,petCodexDetails:bridge,qiuqiuWorkBuddyLabel:bridge,petWorkBuddyDetails:bridge});
 const documentProxy=new Proxy(realDocument,{get(target,key){if(key==='documentElement')return host;if(key==='body')return body;if(key==='activeElement')return shadow.activeElement||body;if(key==='getElementById')return id=>shadow.getElementById(id);if(key==='querySelector')return s=>shadow.querySelector(s);if(key==='querySelectorAll')return s=>shadow.querySelectorAll(s);if(key==='addEventListener'||key==='removeEventListener')return shadow[key].bind(shadow);const v=target[key];return typeof v==='function'?v.bind(target):v;},set(target,key,v){if(key==='title')return true;target[key]=v;return true;}});
 const windowProxy=new Proxy(realWindow,{get(target,key){if(key in locals)return locals[key];if(key==='document')return documentProxy;if(key==='addEventListener'||key==='removeEventListener')return(type,fn,opts)=>{if(['keydown','keyup'].includes(type))shadow[key](type,fn,opts);else if(type!=='beforeunload')realWindow[key](type,fn,opts)};const v=target[key];return typeof v==='function'?v.bind(target):v;},set(target,key,v){locals[key]=v;return true;}});
 scripts[kind].forEach(name=>renderers[name](documentProxy,windowProxy));
 return instance;
}
const cardParent=root.querySelector('.qr-cards'),detailParent=root.querySelector('.qr-details');
mount('quota',cardParent);mount('workbuddy',cardParent);mount('details',detailParent);mount('workbuddyDetails',detailParent);
function update(){
 generation++;appearance=realDocument.documentElement.dataset.theme==='dark'||(realDocument.documentElement.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
 const next=model(),work=source==='workbuddy';
 for(const instance of instances){const shown=instance.kind.startsWith('workbuddy')===work;instance.host.hidden=!shown||((instance.kind==='details'||instance.kind==='workbuddyDetails')&&detailClosed);if(!shown)continue;
 Object.assign(instance.host.dataset,{appearance,resolvedAppearance:appearance,accessibleAppearance:appearance,uiTheme:'blue',colorMode:'standard',websitePaused:String(sitePaused||realDocument.hidden||root.dataset.demoActive!=='true'||matchMedia('(prefers-reduced-motion: reduce)').matches)});
 if(instance.kind==='quota'||instance.kind==='workbuddy'){instance.host.style.width=expanded?'196px':'128px';instance.host.style.height=expanded?(work?'120px':source==='zcode'?'166px':'144px'):'32px';}
 instance.colors.forEach(fn=>fn('standard',appearance,'blue'));instance.listeners.forEach(fn=>fn(next));}
 root.querySelectorAll('[data-quota-source]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quotaSource===source)));root.querySelector('.qr-reopen').hidden=!detailClosed;
 root.dataset.quotaSource=source;root.dataset.quotaTask=taskState;
}
root.querySelector('.qr-controls').addEventListener('click',e=>{const b=e.target.closest('[data-quota-source]');if(!b)return;source=b.dataset.quotaSource;expanded=true;action='trend';detailClosed=false;root.querySelector('.qr-feedback').hidden=true;update()});
root.querySelector('.qr-reopen').addEventListener('click',()=>openDetail('trend'));
realDocument.addEventListener('website-task-command',e=>{if(!['processing','completed','viewed'].includes(e.detail?.state))return;source='codex';taskState=e.detail.state;unread=taskState==='completed';update();realDocument.dispatchEvent(new CustomEvent('quota-demo-task-state',{detail:{state:taskState}}));});
new MutationObserver(update).observe(realDocument.documentElement,{attributes:true,attributeFilter:['data-theme']});
realDocument.addEventListener('visibilitychange',update);matchMedia('(prefers-color-scheme: dark)').addEventListener('change',update);matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',update);
const syncPause=()=>instances.forEach(({host})=>host.dataset.websitePaused=String(sitePaused||realDocument.hidden||root.dataset.demoActive!=='true'||matchMedia('(prefers-reduced-motion: reduce)').matches));new MutationObserver(syncPause).observe(root,{attributes:true,attributeFilter:['data-demo-active']});realDocument.addEventListener('visibilitychange',syncPause);matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',syncPause);realDocument.addEventListener('website-motion-pause',e=>{sitePaused=e.detail?.paused===true;syncPause()});update();syncPause();root.dataset.realQuotaReady='true';
})();
