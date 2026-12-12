/* Actual App 1.0.5 UI, frozen 276658d; only its IPC bridge is synthetic. */
(() => {
 'use strict';
 const root=document.querySelector('[data-native-real="chat"]');if(!root)return;
 const actualDocument=document,actualWindow=window;
 const shadow=root.attachShadow({mode:'open'});
 const css=":host {\n  color-scheme: light dark;\n  font-family: -apple-system, BlinkMacSystemFont, \"PingFang SC\", \"Helvetica Neue\", sans-serif;\n  font-size: 14px;\n  --panel: #ffffff;\n  --panel-wash: linear-gradient(180deg, #e0f5ed 0, #f3faf7 64px, #fff 130px);\n  --text: #141923;\n  --muted: #7c818b;\n  --line: #e5e8ea;\n  --panel-edge: #dbe5df;\n  --panel-relief: inset 0 1px 0 #ffffffb3, inset 0 -1px 2px #3d58490d;\n  --surface: #fff;\n  --raised: #f5f7f7;\n  --user: #e1f4ec;\n  --accent: #16836e;\n  --accent-text: #176a5a;\n  --primary: #ddf4ea;\n  --primary-hover: #cdebdf;\n  --disabled: #eef2f1;\n  --disabled-text: #9aa5a1;\n  --hover: #e1f4ec;\n  --error: #a74732;\n  --error-bg: #fff1eb;\n}\n\n@media (prefers-color-scheme: dark) {\n  :host(:not([data-accessible-appearance=\"light\"])) {\n    --panel: #182125;\n    --panel-wash: linear-gradient(180deg, #263d42 0, #202e35 52px, #182125 106px);\n    --text: #eef5f3;\n    --muted: #a4b3b5;\n    --line: #33434a;\n    --panel-edge: #33434a;\n    --panel-relief: none;\n    --surface: #172228;\n    --raised: #1d292f;\n    --user: #25453f;\n    --accent: #72dfc2;\n    --accent-text: #9eebcd;\n    --primary: #285547;\n    --primary-hover: #326656;\n    --disabled: #28383f;\n    --disabled-text: #829399;\n    --hover: #25453f;\n    --error: #f0bba8;\n    --error-bg: #432f28;\n  }\n}\n\n:host([data-accessible-appearance=\"dark\"]) {\n  color-scheme: dark;\n  --panel: #182125;\n  --panel-wash: linear-gradient(180deg, #263d42 0, #202e35 52px, #182125 106px);\n  --text: #eef5f3; --muted: #a4b3b5; --line: #33434a; --surface: #172228;\n  --panel-edge: #33434a; --panel-relief: none;\n  --raised: #1d292f; --user: #25453f; --accent: #72dfc2; --accent-text: #9eebcd;\n  --primary: #285547; --primary-hover: #326656; --disabled: #28383f; --disabled-text: #829399;\n  --hover: #25453f; --error: #f0bba8; --error-bg: #432f28;\n}\n:host([data-accessible-appearance=\"light\"]) { color-scheme: light; }\n\n* { box-sizing: border-box; }\n:host, .app-body { width: 100%; height: 100%; margin: 0; overflow: hidden; background: transparent; }\nbutton, textarea, select { font: inherit; }\nbutton { cursor: pointer; -webkit-app-region: no-drag; }\nbutton:disabled { opacity: .4; cursor: default; }\nbutton:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }\n[hidden] { display: none !important; }\n\n.chat-panel { height: 100%; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--panel-edge); border-radius: 15px; background: var(--panel-wash); box-shadow: var(--panel-relief); color: var(--text); }\n.chat-header { display: flex; align-items: center; gap: 8px; height: 52px; padding: 10px 12px; flex: 0 0 52px; user-select: none; -webkit-app-region: drag; }\n.pet-mark { position: relative; display: block; width: 32px; height: 32px; flex: 0 0 32px; overflow: visible; }\n.pet-mark svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 1px 2px #171c2430); }\n.pet-mark img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: contain; }\n.pet-mark > svg.avatar-rive-placeholder { position: absolute; inset: 0; visibility: hidden; }\n.heading { min-width: 0; flex: 1; }\nh1 { font-size: 16px; line-height: 22px; font-weight: 600; margin: 0; letter-spacing: 0; white-space: nowrap; }\n.text-button { border: 0; background: transparent; color: var(--muted); padding: 6px; border-radius: 6px; white-space: nowrap; font-size: 11px; }\n.text-button:hover:not(:disabled), .header-action:hover:not(:disabled), .close-button:hover { background: var(--hover); color: var(--text); }\n.app-update { display: flex; flex: 0 0 36px; height: 36px; align-items: center; gap: 8px; margin: 8px 12px 0; padding: 3px 8px 3px 10px; border: 1px solid var(--line); border-radius: 9px; background: var(--raised); color: var(--text); }\n.app-update p { flex: 1; min-width: 0; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 18px; }\n.app-update .text-button { flex: 0 0 auto; height: 28px; padding: 3px 6px; color: var(--accent-text); font-size: 11px; font-weight: 600; line-height: 18px; }\n.header-actions { display: flex; align-items: center; gap: 2px; flex: 0 0 auto; }\n.header-action { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 3px; border: 0; border-radius: 6px; background: transparent; color: var(--muted); font-size: 11px; font-weight: 500; white-space: nowrap; }\n.header-action svg { width: 15px; height: 15px; flex: 0 0 auto; }\n.new-chat-action { color: var(--accent-text); font-weight: 600; }\n.history-action { padding: 0 5px; }\n.header-divider { width: 1px; height: 16px; margin: 0 2px; background: var(--line); }\n.close-button { display: grid; place-items: center; width: 27px; height: 30px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--muted); }\n.close-button svg { width: 15px; height: 15px; }\n.model-choice { position: relative; flex: 0 1 auto; min-width: 0; max-width: 180px; color: var(--muted); }\n.model-choice::after { content: ''; position: absolute; right: 7px; top: 11px; width: 5px; height: 5px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); pointer-events: none; }\n.model-choice > button { display: block; min-width: 0; max-width: 100%; height: 30px; padding: 0 20px 0 4px; border: 0; border-radius: 6px; background: transparent; color: var(--muted); font-size: 12px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }\n.model-choice > button:hover:not(:disabled), .model-choice > button[aria-expanded=\"true\"] { background: var(--hover); color: var(--text); }\n.model-choice:has(> button[aria-expanded=\"true\"])::after { top: 12px; transform: rotate(225deg); }\n.model-choice > button:disabled { color: var(--muted); cursor: default; opacity: .65; }\n.model-menu { position: fixed; z-index: 5; width: 232px; padding: 5px; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--line) transparent; border: 1px solid var(--line); border-radius: 12px; background: var(--raised); box-shadow: 0 8px 24px #0002, 0 2px 6px #0001; }\n.model-option { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 30px; padding: 9px 8px; border: 0; border-radius: 8px; background: transparent; color: var(--text); font-size: 13px; text-align: left; }\n.model-option:hover:not(:disabled), .model-option:focus-visible, .model-option[aria-checked=\"true\"] { background: var(--hover); }\n.model-option:focus-visible { outline-offset: -2px; }\n.model-option-auto { align-items: flex-start; min-height: 49px; padding-top: 8px; }\n.model-option-check { flex: 0 0 12px; color: var(--accent); font-size: 12px; font-weight: 600; line-height: 16px; }\n.model-option-content { min-width: 0; }\n.model-option-label { display: block; overflow-wrap: anywhere; line-height: 20px; }\n.model-option-description { display: block; margin-top: 1px; color: var(--muted); font-size: 11px; line-height: 17px; white-space: nowrap; }\n.model-menu-separator { height: 1px; margin: 6px 7px; background: var(--line); }\n.chat-notice { display:flex; align-items:center; gap:10px; flex:0 1 auto; min-width:0; margin:0 12px 8px; padding:7px 8px 7px 11px; border:1px solid var(--line); border-radius:10px; background:var(--raised); color:var(--muted); }\n.chat-notice p { min-width:0; margin:0; font-size:11px; line-height:1.55; overflow-wrap:anywhere; }\n.chat-notice .text-button { flex:0 0 auto; margin-inline-start:auto; padding:5px 9px; min-height:26px; border-radius:6px; background:var(--hover); color:var(--accent-text); font-size:11px; }\n.chat-notice .text-button:hover:enabled { background:var(--primary); }\n.conversation { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding: 14px 12px 12px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }\n.history-view { display: flex; flex-direction: column; flex: 1; min-height: 0; padding: 14px 12px; }\n.history-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 17px; }\n.history-heading h2 { margin: 0; font-size: 16px; font-weight: 600; }\n.history-heading p { margin: 6px 0 0; font-size: 11px; color: var(--muted); line-height: 1.6; }\n.history-heading .text-button { margin-top: -3px; }\n.history-browse { display: flex; flex-direction: column; flex: 1; min-height: 0; }\n.history-list { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }\n.history-item { display: block; width: 100%; padding: 11px 12px; margin-bottom: 8px; text-align: left; border: 1px solid var(--line); border-radius: 11px; background: var(--raised); color: var(--text); }\n.history-item:hover:not(:disabled) { background: var(--hover); }\n.history-item[aria-current=\"true\"] { border-color: var(--accent); background: var(--user); }\n.history-item-title { display: block; font-size: 14px; font-weight: 600; line-height: 21px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.history-item-meta { display: flex; justify-content: space-between; gap: 8px; margin-top: 6px; font-size: 11px; line-height: 17px; color: var(--muted); }\n.history-current { color: var(--accent-text); }\n.history-empty { flex: 1; margin: 32px 0; text-align: center; color: var(--muted); font-size: 12px; line-height: 1.9; }\n.history-footer { flex: 0 0 auto; padding-top: 13px; border-top: 1px solid var(--line); margin-top: 8px; }\n.history-footer p { margin: 0 1px; font-size: 10px; line-height: 1.6; color: var(--muted); }\n.new-chat-confirmation { margin: 12px 0 0; padding: 20px 15px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }\n.new-chat-confirmation h3 { margin: 0; font-size: 14px; font-weight: 600; }\n.new-chat-confirmation p { color: var(--muted); font-size: 12px; line-height: 1.9; margin: 12px 0 22px; }\n.confirmation-actions { display: flex; justify-content: flex-end; gap: 9px; }\n.confirmation-actions button { border-radius: 7px; padding: 8px 12px; font-size: 11px; }\n.cancel-button { border: 1px solid var(--line); background: var(--panel); color: var(--text); }\n.confirm-button { border: 1px solid transparent; background: var(--primary); color: var(--accent-text); }\n.empty-state { height: 100%; min-height: 128px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding-bottom: 10px; }\n.empty-dot { display:flex; align-items:center; justify-content:center; gap:10px; width:72px; height:36px; margin-bottom:18px; }\n.empty-dot i { display:block; width:10px; height:10px; border-radius:50%; background:linear-gradient(135deg,#9ed1ed,#557eb6); box-shadow:0 0 10px #7394c530; animation:empty-glow 3.2s ease-in-out infinite; transition:translate .25s; }\n.empty-dot i:nth-child(2) { background:linear-gradient(135deg,#afb8eb,#7394c5); animation-delay:-1.05s; }\n.empty-dot i:nth-child(3) { background:linear-gradient(135deg,#c6aeef,#8875bb); animation-delay:-2.1s; }\n.empty-dot:hover i:first-child { translate:4px 0; }.empty-dot:hover i:last-child { translate:-4px 0; }\n@keyframes empty-glow { 0%,100% { transform:translateY(2px); opacity:.65; } 50% { transform:translateY(-3px); opacity:1; } }\n@media(prefers-reduced-motion:reduce) { .empty-dot i { animation:none; transition:none; } }\n.empty-state h2 { margin: 0 0 8px; font-size: 17px; font-weight: 500; }\n.empty-state p { margin: 0; color: var(--muted); font-size: 11px; line-height: 1.6; opacity:.75; }\n.messages { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }\n.message { max-width: 100%; min-width: 28px; }\n.message[data-role=\"user\"] { align-self: flex-end; max-width: 92%; }\n.message-label { font-size: 12px; line-height: 18px; color: var(--muted); margin-bottom: 5px; }\n.message[data-role=\"user\"] .message-label { text-align: right; }\n.message-text { font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.75; user-select: text; margin: 0; }\n.message[data-role=\"user\"] .message-text { background: var(--user); padding: 8px 11px; border-radius: 12px 12px 3px 12px; }\n.message-status { margin: 5px 0 0; color: var(--muted); font-size: 11px; line-height: 16px; }\n.message[data-status=\"error\"] .message-status { color: var(--error); }\n.error-banner { margin: 0 12px 8px; padding: 9px 10px; border-radius: 9px; background: var(--error-bg); color: var(--error); font-size: 11px; line-height: 1.6; max-height: 110px; overflow: auto; flex: 0 1 auto; }\n.error-banner p { margin: 0; overflow-wrap: anywhere; white-space: pre-wrap; }\n.error-banner .text-button { padding: 3px 0 0; color: var(--error); text-decoration: underline; text-underline-offset: 3px; }\n.composer { position: relative; isolation: isolate; overflow: hidden; flex: 0 0 auto; margin: 0 12px 12px; border: 1px solid var(--line); border-radius: 12px; padding: 0; background: var(--surface); }\n.composer:focus-within { border-color: var(--line); }\ntextarea { width: 100%; display: block; min-height: 40px; max-height: 106px; padding: 9px 11px; resize: none; outline: none !important; border: 0; border-radius: 11px 11px 0 0; color: var(--text); background: transparent; font-size: 14px; line-height: 22px; scrollbar-width: thin; }\ntextarea::placeholder { color: var(--muted); }\n.composer-tools { display: flex; align-items: center; gap: 6px; padding: 2px 8px 8px; min-height: 40px; }\n#input-hint, #character-count { color: var(--muted); font-size: 9px; }\n#character-count { margin-left: auto; }\n.send-button, .stop-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: 0 0 auto; margin-left: auto; height: 30px; border: 0; border-radius: 8px; padding: 0 12px; font-size: 13px; line-height: 16px; }\n.send-button { color: var(--accent-text); background: var(--primary); }\n.send-button:hover:enabled { background: var(--primary-hover); }\n.send-button:disabled { opacity: 1; background: var(--disabled); color: var(--disabled-text); }\n.button-label { display: block; line-height: 16px; }\n.send-button svg { display: block; width: 15px; height: 15px; flex: 0 0 15px; }\n.stop-button { color: var(--text); background: var(--hover); }\n.stop-mark { display: block; width: 8px; height: 8px; border-radius: 2px; background: currentColor; flex: 0 0 8px; }\n.privacy-note { flex: 0 0 auto; margin: 9px 8px 11px; color: var(--muted); font-size: 9px; line-height: 12px; text-align: center; user-select: none; }\n.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n\n@media (max-height: 350px) {\n  .chat-header { padding-top: 10px; padding-bottom: 9px; }\n  .conversation { padding-top: 10px; padding-bottom: 10px; }\n  .empty-state { min-height: 70px; }\n  .empty-dot { display: none; }\n  .privacy-note { margin-top: 6px; margin-bottom: 6px; }\n  .history-view { padding-top: 12px; }\n  .history-heading { margin-bottom: 8px; }\n  .new-chat-confirmation { margin-top: 0; padding-top: 14px; }\n  .new-chat-confirmation p { margin-bottom: 14px; }\n}\n\n@media (max-width: 330px) {\n  .chat-header { gap: 5px; padding-left: 10px; padding-right: 8px; }\n  .header-action { justify-content: center; width: 30px; padding: 0; }\n  .header-action span { display: none; }\n  .composer { margin-inline: 10px; }\n  .conversation, .history-view { padding-inline: 10px; }\n  .composer-tools { gap: 4px; }\n  .send-button, .stop-button { padding-inline: 9px; }\n}\n\n/* Same thin input orbit as the approved notes composer. */\n@property --input-beam-angle { syntax: \"<angle>\"; initial-value: 0deg; inherits: false; }\n@keyframes inputBeamOrbit { to { --input-beam-angle: 1turn; } }\n.composer > :is(textarea,.composer-tools) { position: relative; z-index: 1; }\n.composer::before, .composer::after {\n  content: \"\"; position: absolute; inset: 0; z-index: 3; padding: 1px;\n  border-radius: 11px; pointer-events: none;\n  background: conic-gradient(from var(--input-beam-angle), transparent 0deg, transparent 222deg,\n    rgba(51,224,226,.1) 238deg, #3fdbec 251deg, #8fa7ff 261deg, #ef93de 272deg,\n    #ffd18b 281deg, rgba(72,220,255,.45) 291deg, transparent 308deg, transparent 360deg);\n  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\n  -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);\n  mask-composite: exclude; opacity: .84; animation: inputBeamOrbit 5.625s linear infinite;\n}\n.composer::after { inset: 0; z-index: 0; padding: 3px; filter: blur(4px); opacity: .38; }\n/* Keep the orbit timeline unchanged when the pointer enters or leaves. */\n.composer:hover::after { opacity: .76; }\n:host([data-color-mode=\"accessible\"]) { --raised: var(--accessible-surface); }\n:host([data-color-mode=\"accessible\"]) .chat-panel { box-shadow: none; }\n:host([data-color-mode=\"accessible\"]) :is(.new-chat-action,.app-update .text-button,.history-current) { color: var(--accessible-blue); }\n:host([data-color-mode=\"accessible\"]) :is(.send-button:enabled,.confirm-button) { background: var(--accessible-blue); color: var(--accessible-on-accent); }\n@media (prefers-reduced-motion: reduce) {\n  .composer::before, .composer::after { --input-beam-angle: 261deg; animation: none; }\n}\n\n:host([data-color-mode=\"accessible\"]) .composer::before,:host([data-color-mode=\"accessible\"]) .composer::after{background:none;animation:none}\n\n/* Approved R3 blue palette differences only. Base layout remains in chat.css.\n * :where keeps selector weight identical to the reviewed stylesheet.\n * Standard mode is explicit so green and accessible modes keep their palette. */\n:host(:where([data-ui-theme=\"blue\"][data-color-mode=\"standard\"])) {\n  --panel-wash: linear-gradient(180deg, #e6f5ff 0, #f4fbff 64px, #fff 130px);\n  --panel-edge: #e1ebf1;\n  --raised: #f5f7fa;\n  --user: #eaf6ff;\n  --accent: #356bbf;\n  --accent-text: #356bbf;\n  --primary: #e6f5ff;\n  --primary-hover: #d8efff;\n  --disabled: #eef0f2;\n  --disabled-text: #9a9fa5;\n  --hover: #eaf6ff;\n}\n@media (prefers-color-scheme: dark) {\n:host(:where([data-ui-theme=\"blue\"][data-color-mode=\"standard\"]):not([data-accessible-appearance=\"light\"])) {\n  --panel: #141c25;\n  --panel-wash: linear-gradient(180deg, #203347 0, #1a2938 52px, #141c25 106px);\n  --text: #eef1f5;\n  --line: #303d4c;\n  --panel-edge: #303d4c;\n  --surface: #17222e;\n  --raised: #1b2734;\n  --user: #1e354c;\n  --accent: #98caff;\n  --accent-text: #b3d9ff;\n  --primary: #27486b;\n  --primary-hover: #305780;\n  --disabled: #263544;\n  --hover: #1e354c;\n}\n}\n:host(:where([data-ui-theme=\"blue\"][data-color-mode=\"standard\"])[data-accessible-appearance=\"dark\"]) {\n  --panel: #141c25;\n  --panel-wash: linear-gradient(180deg, #203347 0, #1a2938 52px, #141c25 106px);\n  --text: #eef1f5;\n  --line: #303d4c;\n  --surface: #17222e;\n  --panel-edge: #303d4c;\n  --raised: #1b2734;\n  --user: #1e354c;\n  --accent: #98caff;\n  --accent-text: #b3d9ff;\n  --primary: #27486b;\n  --primary-hover: #305780;\n  --disabled: #263544;\n  --hover: #1e354c;\n}\n\n/* v2 R5: keep green's structure; brighten accents with a saturated sky blue. */\n:host([data-ui-theme=blue][data-color-mode=standard]){--accent:#0988f7;--accent-text:#0863e8;--stripe:#0988f7;--selected:#e2f4ff;--selected-line:#abd4f1;--primary:#e2f4ff;--primary-hover:#d8f0ff;--primary-text:#0863e8;--completed-fill:#0988f7}\n:host([data-ui-theme=blue][data-color-mode=standard][data-appearance=dark]){--accent:#7bd3ff;--accent-text:#a7e1ff;--stripe:#7bd3ff;--selected:#214866;--selected-line:#4b88b0;--primary:#214866;--primary-hover:#2b5c80;--primary-text:#c5ebff;--completed-fill:#2783bb}\n:host([data-ui-theme=blue][data-color-mode=standard]) :is(.tabs .active,.filter-trigger[aria-expanded=true],.filter-popover button[aria-current=true],.filter-popover .view-check,.filter-popover .manage-entry,.category-row .icon-button:hover,.category-add,.move-option:has(input:checked),.category-badge,.query-status[data-connected=true],.note-identity,.reminder-label,.reminder-count,.note-status.is-open){color:var(--accent-text)}\n:host([data-ui-theme=blue][data-color-mode=standard]) :is(.pin-button[aria-pressed=true],.favorite-button[aria-pressed=true],.note-tools .pinned-icon){color:var(--accent)}\n:host([data-ui-theme=blue][data-color-mode=standard]) .tabs .active{background:var(--selected);border-color:var(--selected-line)}\n:host([data-ui-theme=blue][data-color-mode=standard]) .move-option input{accent-color:var(--accent-text)}\n:host([data-ui-theme=blue][data-color-mode=standard]) .note-identity i{background:var(--stripe)}\n:host([data-ui-theme=blue][data-color-mode=standard]) .app-body[data-mode=note]{--stripe:var(--accent)}\n:host([data-ui-theme=blue][data-color-mode=standard]) .note-status.is-open{background:#e5f1f8}\n:host([data-ui-theme=blue][data-color-mode=standard][data-appearance=dark]) .note-status.is-open{background:#234357}\n:host([data-ui-theme=blue][data-color-mode=standard]) .note-status.is-open::before{background:var(--accent)}\n:host([data-ui-theme=blue][data-color-mode=standard]) .check.done{color:#fff}\n:host([data-ui-theme=blue][data-color-mode=standard]) .check.done::before{background:var(--completed-fill);border-color:var(--completed-fill)}\n:host([data-ui-theme=blue][data-color-mode=standard][data-appearance=dark]) .check.done{background:var(--completed-fill);border-color:var(--completed-fill)}\n:host([data-ui-theme=blue][data-color-mode=standard]) :is(.primary,.send-button,.actions-list .dialog-footer .primary):enabled{background:var(--primary);color:var(--primary-text)}\n:host([data-ui-theme=blue][data-color-mode=standard]) :is(.primary,.send-button,.actions-list .dialog-footer .primary):hover:enabled{background:var(--primary-hover)}\n\n/* Match the preview navigation: clear blue on a pale fill, with lighter text weight. */\n:host([data-ui-theme=blue][data-color-mode=standard]:not([data-appearance=dark])) :is(.tabs .active,.filter-trigger[aria-expanded=true],.filter-popover button[aria-current=true]){color:var(--accent-text);background:#eaf6ff;font-weight:500}\n:host([data-ui-theme=blue][data-color-mode=standard]:not([data-appearance=dark])) .tabs .active{border-color:#c4e3f8}\n\n:host([data-ui-theme=blue][data-color-mode=standard]) #progress-text .completed-count{color:var(--accent-text)}\n\n/* Shared visual mode for all pet windows. Every rule is opt-in so the standard\n * appearance remains unchanged. Scoped !important declarations deliberately\n * outrank quota light/dark/system rules. Character artwork is not themed. */\n:host([data-color-mode=\"accessible\"]) {\n  color-scheme: dark !important;\n  --accessible-panel: #101820;\n  --accessible-surface: #162330;\n  --accessible-raised: #20344a;\n  --accessible-text: #f7f9fc;\n  --accessible-muted: #c5d1df;\n  --accessible-line: #809bb8;\n  --accessible-divider: #334352;\n  --accessible-blue: #8fc9ff;\n  --accessible-on-accent: #101820;\n  --accessible-yellow: #ffe08a;\n  --accessible-track: #33465b;\n  --accessible-disabled: #293644;\n  --accessible-warning: #302a19;\n  --panel: var(--accessible-panel) !important;\n  --text: var(--accessible-text) !important;\n  --muted: var(--accessible-muted) !important;\n  --line: var(--accessible-line) !important;\n  --surface: var(--accessible-surface) !important;\n  --user: var(--accessible-raised) !important;\n  --accent: var(--accessible-blue) !important;\n  --accent-text: var(--accessible-on-accent) !important;\n  --hover: var(--accessible-raised) !important;\n  --error: var(--accessible-yellow) !important;\n  --error-bg: var(--accessible-warning) !important;\n  --ink: var(--accessible-text) !important;\n  --dot: var(--accessible-blue) !important;\n  --quota-line: var(--accessible-line) !important;\n  --quota-surface: var(--accessible-panel) !important;\n  --quota-muted: var(--accessible-muted) !important;\n  --quota-subtle: var(--accessible-muted) !important;\n  --quota-value-normal: var(--accessible-text) !important;\n  --quota-low-text: var(--accessible-yellow) !important;\n  --quota-urgent-text: var(--accessible-yellow) !important;\n  --quota-low-progress: var(--accessible-yellow) !important;\n  --quota-urgent-progress: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-accessible-appearance=\"light\"]) {\n  color-scheme: light !important;\n  --accessible-panel: #ffffff;\n  --accessible-surface: #f3f6fa;\n  --accessible-raised: #e2ebf5;\n  --accessible-text: #14212e;\n  --accessible-muted: #455467;\n  --accessible-line: #667c94;\n  --accessible-divider: #d9e1e9;\n  --accessible-blue: #07569b;\n  --accessible-on-accent: #ffffff;\n  --accessible-yellow: #715200;\n  --accessible-track: #d0dae5;\n  --accessible-disabled: #e1e6ed;\n  --accessible-warning: #fff3cc;\n}\n\n/* The opaque surfaces keep text contrast independent of the wallpaper. */\n:host([data-color-mode=\"accessible\"]) #quota-label,\n:host([data-color-mode=\"accessible\"]) #bubble,\n:host([data-color-mode=\"accessible\"]) #notice {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border-color: var(--accessible-line) !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n  -webkit-backdrop-filter: none !important;\n}\n\n/* 普通气泡外框仅作装饰，控制与提醒仍保留清晰边界。 */\n:host([data-color-mode=\"accessible\"]) #bubble[data-tone=\"normal\"] {\n  border-color: var(--accessible-divider) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #quota-label::before,\n:host([data-color-mode=\"accessible\"]) #quota-label::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #compact-product,\n:host([data-color-mode=\"accessible\"]) #items .quota-name,\n:host([data-color-mode=\"accessible\"]) .detail-primary {\n  color: var(--accessible-text) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items .quota-value,\n:host([data-color-mode=\"accessible\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #secondary-value {\n  color: var(--quota-value-color, var(--accessible-text)) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-period,\n:host([data-color-mode=\"accessible\"]) .summary-period,\n:host([data-color-mode=\"accessible\"]) .detail-secondary,\n:host([data-color-mode=\"accessible\"]) .compact-collapse,\n:host([data-color-mode=\"accessible\"]) #secondary-reset,\n:host([data-color-mode=\"accessible\"]) #quota-label #items li::after {\n  color: var(--accessible-muted) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .summary-badge,\n:host([data-color-mode=\"accessible\"]) .period-pill {\n  color: var(--accessible-blue) !important;\n  border-color: var(--accessible-line) !important;\n  background: var(--accessible-surface) !important;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #reset-credits .detail-primary {\n  color: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-bar,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-bar {\n  background: var(--accessible-track) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--quota-progress-color, var(--accessible-blue)) !important;\n}\n\n/* Severity words distinguish low and urgent even when their hue is identical. */\n:host([data-color-mode=\"accessible\"]) #quota-label:is([data-severity=\"low\"], [data-severity=\"urgent\"]),\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-value,\n:host([data-color-mode=\"accessible\"]) #summary:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .summary-value,\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"]) #message {\n  color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #items li:is([data-severity=\"low\"], [data-severity=\"urgent\"]) .quota-progress::-webkit-progress-value,\n:host([data-color-mode=\"accessible\"]) #secondary-quota:is([data-severity=\"low\"], [data-severity=\"urgent\"]) #secondary-progress::-webkit-progress-value {\n  background: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble::before,\n:host([data-color-mode=\"accessible\"]) #bubble::after {\n  background-color: var(--accessible-panel) !important;\n  border-color: var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble:is([data-tone=\"strong\"], [data-tone=\"urgent\"])::after {\n  border-color: var(--accessible-yellow) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button {\n  color: var(--accessible-on-accent) !important;\n  background: var(--accessible-blue) !important;\n  border-color: transparent;\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button + button {\n  color: var(--accessible-text) !important;\n  background: var(--accessible-raised) !important;\n  border-color: var(--accessible-line);\n  box-shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"]) .chat-panel {\n  background: var(--accessible-panel) !important;\n  color: var(--accessible-text) !important;\n  border: 0;\n}\n\n:host([data-color-mode=\"accessible\"]) button:disabled,\n:host([data-color-mode=\"accessible\"]) #actions button:disabled {\n  opacity: 1 !important;\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-disabled) !important;\n  box-shadow: inset 0 0 0 1px var(--accessible-line) !important;\n}\n\n:host([data-color-mode=\"accessible\"]) #bubble #actions button:disabled {\n  border-color: var(--accessible-line);\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) button:focus-visible,\n:host([data-color-mode=\"accessible\"]) #quota-label:focus-visible {\n  outline: 2px solid var(--accessible-yellow) !important;\n  outline-offset: 2px;\n}\n\n:host([data-color-mode=\"accessible\"][data-input-mode=\"keyboard\"]) .composer:focus-within {\n  outline: 2px solid var(--accessible-blue);\n  outline-offset: -2px;\n}\n\n:host([data-color-mode=\"accessible\"]) textarea::placeholder {\n  opacity: 1;\n  color: var(--accessible-muted) !important;\n}\n\n/* Approved notes high-contrast labels and count badge. Scope the text token to\n * notes so filled controls in chat and API keep their on-accent text. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) {\n  --accent-text: var(--accessible-blue) !important;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"notes\"]) .group-count {\n  background: var(--accessible-raised);\n  color: var(--accessible-text);\n  border: 1px solid var(--accessible-line);\n}\n\n/* Approved customization high-contrast palette; artwork and hue pickers keep\n * their own colors. These tokens apply identically in green and blue themes. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) {\n  --surface: var(--accessible-panel) !important;\n  --raised: var(--accessible-surface);\n  --input: var(--accessible-panel);\n  --accent-text: var(--accessible-blue) !important;\n  --selected: var(--accessible-raised);\n  --selected-line: var(--accessible-line);\n  --primary: var(--accessible-blue);\n  --primary-hover: var(--accessible-blue);\n  --primary-text: var(--accessible-on-accent);\n  --secondary: var(--accessible-surface);\n  --disabled: var(--accessible-surface);\n  --disabled-text: var(--accessible-muted);\n  --panel-wash: var(--accessible-panel);\n  --range-track: var(--accessible-line);\n  --range-thumb-edge: var(--accessible-line);\n  --shadow: none;\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .segmented:not(.preview-mode) button[aria-pressed=\"true\"] {\n  box-shadow: inset 0 0 0 1px var(--accessible-line);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option[aria-pressed=\"true\"] {\n  border: 2px solid var(--accessible-blue);\n  box-shadow: none;\n}\n\n/* Decorative containers stay quiet; inputs and selected choices retain contrast. */\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .stage,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .color-editor,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .manual-controls,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .source-switch,\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .shape-option:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .pet-card:not([aria-pressed=\"true\"]),\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button:not([aria-pressed=\"true\"]) {\n  border-color: var(--accessible-divider);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .aurora-style-options button[aria-pressed=\"true\"] {\n  border-color: var(--accessible-blue);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) .toast {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host([data-color-mode=\"accessible\"][data-ui-window=\"customize\"]) button:disabled {\n  color: var(--accessible-muted) !important;\n  background: var(--accessible-surface) !important;\n  opacity: 1;\n  box-shadow: none !important;\n}\n\n:host([data-color-mode=\"accessible\"]) .primary-button {\n  background: var(--accessible-blue);\n  color: var(--accessible-on-accent);\n}\n\n:host{display:block;min-width:0;width:100%;height:550px;color-scheme:light}.app-body{width:100%;height:100%;min-height:0;overflow:hidden}.chat-panel{height:100%;min-height:0}.pet-mark svg,.pet-mark canvas{width:100%;height:100%;display:block}.real-chat-reopen{margin:auto}.source-demo-note{font-size:11px;color:var(--muted)}@media(max-width:420px){:host{height:540px}.header-action{padding-inline:6px}.composer{margin:0 10px 10px}.chat-header{padding-inline:12px}}\n";
 const markup="\n  <main class=\"chat-panel\" aria-label=\"聊一会儿\">\n    <header class=\"chat-header\">\n      <span id=\"chat-avatar\" class=\"pet-mark\" aria-hidden=\"true\"></span>\n      <div class=\"heading\">\n        <h1>聊一会儿</h1>\n        <p id=\"connection-status\" class=\"sr-only\" role=\"status\" aria-live=\"polite\"></p>\n      </div>\n      <div class=\"header-actions\">\n        <button id=\"new-chat\" class=\"header-action new-chat-action\" type=\"button\" aria-label=\"新聊天\" aria-controls=\"new-chat-confirmation\" aria-haspopup=\"dialog\" title=\"当前已是新聊天，直接发送第一句话即可。\" disabled>\n          <svg viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10 2.7a7.3 7.3 0 0 0-7.3 7.3c0 1.5.45 2.85 1.25 3.97L3.2 17l3.13-1.02A7.3 7.3 0 1 0 10 2.7Z\"/><path d=\"M10 7v6M7 10h6\"/></svg>\n          <span>新聊天</span>\n        </button>\n        <button id=\"chat-history\" class=\"header-action history-action\" type=\"button\" aria-label=\"聊天记录\" aria-controls=\"history-view\" aria-expanded=\"false\" title=\"聊天记录\">\n          <svg viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3.3 8a6.8 6.8 0 1 1 .9 5.5\"/><path d=\"M3.3 3.7V8h4.3\"/><path d=\"M10 6.1v4l2.5 1.5\"/></svg>\n          <span>历史</span>\n        </button>\n        <span class=\"header-divider\" aria-hidden=\"true\"></span>\n        <button id=\"close-chat\" class=\"close-button\" type=\"button\" aria-label=\"关闭聊天\" title=\"关闭聊天（Esc）\"><svg viewBox=\"0 0 18 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M3.5 3.5l11 11m0-11l-11 11\"/></svg></button>\n      </div>\n    </header>\n\n    <aside id=\"app-update\" class=\"app-update\" aria-label=\"球球版本更新\" hidden>\n      <p id=\"app-update-text\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"></p>\n      <button id=\"open-app-update\" class=\"text-button\" type=\"button\">查看更新</button>\n    </aside>\n\n    <section id=\"conversation\" class=\"conversation\" aria-label=\"聊天内容\">\n      <div id=\"empty-state\" class=\"empty-state\">\n        <span class=\"empty-dot\" aria-hidden=\"true\"><i></i><i></i><i></i></span>\n        <h2>我在，想聊点什么？</h2>\n        <p id=\"empty-source-note\">选择已授权的工具，开始聊天</p>\n      </div>\n      <div id=\"messages\" class=\"messages\" role=\"log\" aria-live=\"polite\" aria-relevant=\"additions text\"></div>\n    </section>\n\n    <section id=\"history-view\" class=\"history-view\" aria-label=\"聊天记录\" hidden>\n      <div class=\"history-heading\">\n        <div><h2>聊天记录</h2><p>找到之前的聊天，接着说。</p></div>\n        <button id=\"history-back\" class=\"text-button\" type=\"button\">返回聊天</button>\n      </div>\n      <div id=\"history-browse\" class=\"history-browse\">\n        <div id=\"history-list\" class=\"history-list\" aria-label=\"和球球的历史聊天\"></div>\n        <p id=\"history-empty\" class=\"history-empty\">还没有聊天记录。<br>发送第一句话后，会保存在这里。</p>\n        <div class=\"history-footer\">\n          <p id=\"history-hint\">原来的聊天会保留，随时可以切回来。</p>\n        </div>\n      </div>\n      <div id=\"new-chat-confirmation\" class=\"new-chat-confirmation\" role=\"dialog\" aria-labelledby=\"new-chat-title\" aria-describedby=\"new-chat-description\" hidden>\n        <h3 id=\"new-chat-title\">开始一段新聊天？</h3>\n        <p id=\"new-chat-description\">现在的聊天会保留在记录里。<br>发送第一句话时，才会创建新聊天。</p>\n        <div class=\"confirmation-actions\">\n          <button id=\"cancel-new-chat\" class=\"cancel-button\" type=\"button\">取消</button>\n          <button id=\"confirm-new-chat\" class=\"confirm-button\" type=\"button\">开始新聊天</button>\n        </div>\n      </div>\n    </section>\n\n    <div id=\"error-banner\" class=\"error-banner\" role=\"alert\" hidden>\n      <p id=\"error-text\"></p>\n      <button id=\"retry-message\" type=\"button\" class=\"text-button\" hidden>重新编辑</button>\n    </div>\n\n    <div id=\"source-feedback\" class=\"chat-notice\" hidden>\n      <p id=\"source-hint\" role=\"status\"></p>\n      <button id=\"enable-chat-source\" class=\"text-button\" type=\"button\" hidden>前往设置</button>\n    </div>\n    <div id=\"model-feedback\" class=\"sr-only\">\n      <p id=\"model-hint\" role=\"status\"></p>\n      <button id=\"refresh-models\" class=\"text-button\" type=\"button\" hidden>重试</button>\n    </div>\n\n    <form id=\"composer\" class=\"composer\">\n      <label class=\"sr-only\" for=\"message-input\">给球球的消息</label>\n      <textarea id=\"message-input\" rows=\"1\" maxlength=\"2000\" placeholder=\"和球球说句话…\" aria-describedby=\"input-hint\" title=\"Shift + Enter 换行\" spellcheck=\"false\"></textarea>\n      <div class=\"composer-tools\">\n        <span id=\"input-hint\" class=\"sr-only\">Shift + Enter 换行</span>\n        <div id=\"source-bar\" class=\"model-choice\" hidden>\n          <button id=\"chat-source\" type=\"button\" aria-label=\"聊天来源\" aria-haspopup=\"menu\" aria-controls=\"source-menu\" aria-expanded=\"false\" disabled>Codex</button>\n        </div>\n        <div id=\"model-bar\" class=\"model-choice\">\n          <button id=\"chat-model\" type=\"button\" value=\"auto\" aria-label=\"聊天模型\" aria-haspopup=\"menu\" aria-controls=\"model-menu\" aria-expanded=\"false\" aria-describedby=\"model-hint\" disabled>自动选择</button>\n        </div>\n        <span id=\"character-count\" hidden>0 / 2000</span>\n        <button id=\"stop-message\" class=\"stop-button\" type=\"button\" hidden><span class=\"stop-mark\" aria-hidden=\"true\"></span><span id=\"stop-message-label\" class=\"button-label\">停止</span></button>\n        <button id=\"send-message\" class=\"send-button\" type=\"submit\" disabled><span class=\"button-label\">发送</span><svg viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10 16V4m-4 4 4-4 4 4\"/></svg></button>\n      </div>\n      <div id=\"source-menu\" class=\"model-menu\" role=\"menu\" aria-label=\"选择聊天来源\" hidden></div>\n      <div id=\"model-menu\" class=\"model-menu\" role=\"menu\" aria-label=\"选择聊天模型\" hidden></div>\n    </form>\n    <p id=\"privacy-note\" class=\"privacy-note sr-only\">使用 Codex 额度 · 延续同一段聊天</p>\n  </main>\n";
 const style=actualDocument.createElement('style');style.textContent=css;shadow.append(style);
 const body=actualDocument.createElement('div');body.className='app-body';body.innerHTML=markup;shadow.append(body);
 const reopen=actualDocument.createElement('button');reopen.type='button';reopen.className='text-button real-chat-reopen';reopen.textContent='重新打开聊天演示';reopen.hidden=true;body.append(reopen);
 const callbacks={state:new Set(),appearance:new Set(),visibility:new Set(),color:new Set()};
 let rootVisible=false,chatOpen=true;const emitVisibility=()=>callbacks.visibility.forEach(fn=>fn(rootVisible&&chatOpen));
 let source='codex',activeId='daily',busy=false,selectedModel='auto',sequence=0,timer=0,lastAppearance={shape:'blob',bodyColor:'#EEEBE4',eyeColor:'#1A1A1A'};
 const now=Date.now();
 const histories={codex:[{id:'daily',title:'今天的小事',updatedAt:now,messages:[{id:'seed-user',role:'user',text:'今天想把事情慢慢理清楚。',status:'complete'},{id:'seed-assistant',role:'assistant',text:'先挑最重要的一件，剩下的慢慢来。我陪着你。',status:'complete'}]},{id:'idea',title:'一点灵感',updatedAt:now-86400000,messages:[{id:'idea-user',role:'user',text:'周末想出去走走。',status:'complete'},{id:'idea-assistant',role:'assistant',text:'给自己留一点没有安排的时间，也很好。',status:'complete'}]}],zcode:[],workbuddy:[]};
 const current=()=>histories[source].find(c=>c.id===activeId);
 const snapshot=()=>({source,sources:['codex','zcode','workbuddy'].map(id=>({id,enabled:true,needsAuthorization:false})),messages:current()?.messages||[],history:histories[source].map(({id,title,updatedAt})=>({id,title,updatedAt})),activeChatId:activeId,busy,connection:'connected',error:null,hasConversation:!!current(),canStartNewChat:!!current(),modelsStatus:'ready',modelSelection:selectedModel,models:[{id:'demo',displayName:'示例模型'}],activeModel:{automatic:selectedModel==='auto',displayName:'示例模型'},capabilities:{modelSelection:source==='codex',newChat:true},modelSelectionMode:source==='codex'?'selectable':'provider-managed'});
 const emit=()=>callbacks.state.forEach(fn=>fn(snapshot()));
 const listen=(set,fn)=>{set.add(fn);return()=>set.delete(fn);};
 const api={getState:async()=>snapshot(),onState:fn=>listen(callbacks.state,fn),onColorMode:fn=>listen(callbacks.color,fn),onAppearance:fn=>{fn(lastAppearance);return listen(callbacks.appearance,fn);},onVisibility:fn=>{fn(false);return listen(callbacks.visibility,fn);},
  send:async text=>{if(busy||typeof text!=='string'||!text.trim()||text.length>2000)return{accepted:false,error:'请输入1–2000字的示例消息。'};
   if(!current()){activeId='new-'+(++sequence);histories[source].unshift({id:activeId,title:text.trim().slice(0,20),updatedAt:Date.now(),messages:[]});}
   const answer={id:'a-'+(++sequence),role:'assistant',text:'',status:'streaming'},chat=current();chat.messages.push({id:'u-'+(++sequence),role:'user',text:text.trim(),status:'complete'},answer);chat.updatedAt=Date.now();busy=true;emit();
   timer=setTimeout(()=>{answer.text=/跳/.test(text)?'跳一跳，换个心情。':/转/.test(text)?'转个圈，继续陪着你。':/休息|歇/.test(text)?'那就安静一会儿吧。':'这是本页的示例回复，不会连接账号或发送给AI。';answer.status='complete';busy=false;timer=0;emit();},450);return{accepted:true};},
  stop:async()=>{clearTimeout(timer);timer=0;const a=current()?.messages.at(-1);if(a?.status==='streaming')a.status='interrupted';busy=false;emit();return{accepted:true};},
  newChat:async()=>{if(busy)return{accepted:false};activeId=null;emit();return{accepted:true};},selectChat:async id=>{if(busy||!histories[source].some(c=>c.id===id))return{accepted:false};activeId=id;emit();return{accepted:true};},
  setSource:async id=>{if(busy||!histories[id])return{accepted:false};source=id;activeId=histories[id][0]?.id||null;emit();return{accepted:true};},setModel:async id=>{if(!['auto','demo'].includes(id))return{accepted:false};selectedModel=id;emit();return{accepted:true};},refreshModels:async()=>snapshot(),openConnections:async()=>({accepted:false,error:'这里只展示交互，不连接真实账号。'}),openUpdate:async()=>({accepted:false}),close:()=>{chatOpen=false;shadow.querySelector('.chat-panel').hidden=true;reopen.hidden=false;emitVisibility();}
 };
 reopen.addEventListener('click',()=>{chatOpen=true;shadow.querySelector('.chat-panel').hidden=false;reopen.hidden=true;emitVisibility();});
 const documentProxy=new Proxy(actualDocument,{get(target,key){if(key==='documentElement')return root;if(key==='body')return body;if(key==='activeElement')return shadow.activeElement||target.activeElement;if(key==='getElementById')return id=>shadow.getElementById(id);if(key==='querySelector')return sel=>shadow.querySelector(sel);if(key==='querySelectorAll')return sel=>shadow.querySelectorAll(sel);if(key==='addEventListener')return(type,fn,options)=>{if(type==='visibilitychange')target.addEventListener(type,fn,options);else shadow.addEventListener(type,fn,options);};if(key==='removeEventListener')return(type,fn,options)=>{target.removeEventListener(type,fn,options);shadow.removeEventListener(type,fn,options);};const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
 const avatarAdapter={create(host){let active=false,actor=actualWindow.QiuqiuNativePets.render(host,lastAppearance,{active:false});return{setActive:on=>{active=on;actor.setActive(on);},update(a){if(a)lastAppearance={...a};actor.destroy();actor=actualWindow.QiuqiuNativePets.render(host,lastAppearance,{active});},destroy:()=>actor.destroy()};}};
 const localValues={qiuqiuChat:api,PetChatAvatar:avatarAdapter};
 const windowProxy=new Proxy(actualWindow,{get(target,key){if(key in localValues)return localValues[key];if(key==='addEventListener')return(type,fn,options)=>{if(['keydown','keyup'].includes(type))shadow.addEventListener(type,fn,options);else target.addEventListener(type,fn,options);};if(key==='removeEventListener')return(type,fn,options)=>{shadow.removeEventListener(type,fn,options);target.removeEventListener(type,fn,options);};const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;},set(target,key,value){localValues[key]=value;return true;}});
 const syncTheme=()=>{const choice=actualDocument.documentElement.dataset.theme;const dark=choice==='dark'||(!choice||choice==='auto')&&matchMedia('(prefers-color-scheme:dark)').matches;root.dataset.uiTheme='blue';root.dataset.uiWindow='chat';root.dataset.colorMode='standard';root.dataset.accessibleAppearance=dark?'dark':'light';root.dataset.appearance=dark?'dark':'light';callbacks.color.forEach(fn=>fn('standard',dark?'dark':'light','blue'));};
 new MutationObserver(syncTheme).observe(actualDocument.documentElement,{attributes:true,attributeFilter:['data-theme']});syncTheme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',syncTheme);
 actualDocument.addEventListener('qiuqiu-native-avatar',e=>{if(e.detail?.example&&e.detail.appearance){lastAppearance={...e.detail.appearance};callbacks.appearance.forEach(fn=>fn(lastAppearance));}});
 new IntersectionObserver(entries=>{rootVisible=entries[0].isIntersecting;emitVisibility();},{threshold:.1}).observe(root);
 (function(document,window){
(() => {
  const api = window.qiuqiuChat;
  const byId = id => document.getElementById(id);
  const input = byId('message-input');
  const conversation = byId('conversation');
  const messages = byId('messages');
  const sendButton = byId('send-message');
  const stopButton = byId('stop-message');
  const newButton = byId('new-chat');
  const historyButton = byId('chat-history');
  const historyList = byId('history-list');
  const retryButton = byId('retry-message');
  const modelSelect = byId('chat-model');
  const modelMenu = byId('model-menu');
  const modelRetry = byId('refresh-models');
  const sourceSelect = byId('chat-source');
  const sourceMenu = byId('source-menu');
  const sourceBar = byId('source-bar');
  const enableSource = byId('enable-chat-source');
  const avatar = byId('chat-avatar');
  let snapshot = { messages: [], history: [], activeChatId: null, busy: false, connection: 'idle', error: null, hasConversation: false };
  let pending = false;
  let stopping = false;
  let composing = false;
  let localError = '';
  let localSendCancelled = false;
  let failedDraft = '';
  let stateEvents = 0;
  let historyOpen = false;
  let confirmingNew = false;
  let newChatFromHistory = false;
  let modelSaving = '';
  let modelsRefreshing = false;
  let modelError = '';
  let modelChanged = false;
  let modelOptionsKey = '';
  let modelMenuOpen = false;
  let modelOptions = [];
  let sourceMenuOpen = false;
  let sourceOptions = [];
  let sourceOptionsKey = '';
  let updateVersion = null;
  const rows = new Map();
  const historyRows = new Map();

  function errorMessage(error) {
    return typeof error?.message === 'string' ? error.message : '暂时没连上，请稍后再试。';
  }

  function lastUserText() {
    return [...snapshot.messages].reverse().find(message => message.role === 'user')?.text || '';
  }

  function changeBlocked() {
    return pending || snapshot.busy || snapshot.connection === 'connecting' || snapshot.sourceChanging === true;
  }

  const sourceId = () => ['zcode', 'workbuddy'].includes(snapshot.source) ? snapshot.source : 'codex';
  const sourceName = () => sourceId() === 'zcode' ? 'ZCode' : sourceId() === 'workbuddy' ? 'WorkBuddy' : 'Codex';
  function availableSources() {
    const seen = new Set();
    return (Array.isArray(snapshot.sources) ? snapshot.sources : []).filter(item => {
      if (!['codex', 'zcode', 'workbuddy'].includes(item?.id) || seen.has(item.id)) return false;
      seen.add(item.id); return true;
    });
  }
  function sourceNeedsAuthorization(source = availableSources().find(item => item.id === sourceId())) {
    return source?.needsAuthorization ?? Boolean(source && source.enabled !== true);
  }
  async function openConnections(id) {
    if (changeBlocked() || typeof api.openConnections !== 'function') return;
    closeSourceMenu(); pending = true; localError = ''; localSendCancelled = false; refreshControls();
    try {
      const result = await api.openConnections(id);
      if (result?.accepted === false) localError = result.error || '授权页面暂时无法打开，请重试。';
    } catch (error) { localError = errorMessage(error); }
    finally { pending = false; refreshControls(); }
  }
  function renderSources() {
    if (!sourceSelect || !sourceMenu || !sourceBar) return;
    const choices = availableSources();
    sourceBar.hidden = historyOpen || choices.length < 2;
    sourceSelect.value = sourceId();
    sourceSelect.textContent = sourceName();
    sourceSelect.title = `聊天来源：${sourceName()} · 各自保留聊天记录`;
    sourceSelect.disabled = changeBlocked() || typeof api.setSource !== 'function';
    const key = JSON.stringify(choices.map(item => [item.id, item.enabled === true, item.needsAuthorization, item.message || '']));
    if (key !== sourceOptionsKey) {
      closeSourceMenu(false); sourceOptionsKey = key;
      sourceOptions = choices.map(item => {
        const option = document.createElement('button');
        option.type = 'button'; option.className = 'model-option'; option.value = item.id;
        option.dataset.source = item.id; option.tabIndex = -1; option.disabled = (item.enabled !== true || sourceNeedsAuthorization(item)) && typeof api.openConnections !== 'function';
        option.setAttribute('role', 'menuitemradio');
        const check = document.createElement('span'); check.className = 'model-option-check'; check.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span'); label.className = 'model-option-label'; label.textContent = item.id === 'zcode' ? 'ZCode' : item.id === 'workbuddy' ? 'WorkBuddy' : 'Codex';
        if (item.scopeUnavailable === true) {
          label.textContent += ' 暂不可用'; option.title = item.message || '当前来源暂不可用于球球聊天。';
          option.setAttribute('aria-label', option.title); option.disabled = true;
        } else if (item.enabled !== true || sourceNeedsAuthorization(item)) {
          const name = label.textContent;
          label.textContent = `连接 ${name}…`;
          option.title = `尚未连接 ${name}，前往连接页。`;
          option.setAttribute('aria-label', option.title);
        }
        option.append(check, label); option.addEventListener('click', () => chooseSource(item.id)); return option;
      });
      sourceMenu.replaceChildren(...sourceOptions);
    }
    for (const option of sourceOptions) {
      const checked = option.value === sourceId(); option.setAttribute('aria-checked', String(checked)); option.children[0].textContent = checked ? '✓' : '';
    }
    if (sourceBar.hidden || sourceSelect.disabled) closeSourceMenu(false);
  }
  function closeSourceMenu(returnFocus = true) {
    const wasOpen = sourceMenuOpen; sourceMenuOpen = false;
    if (sourceMenu) sourceMenu.hidden = true;
    sourceSelect?.setAttribute('aria-expanded', 'false');
    if (wasOpen && returnFocus && !sourceSelect?.disabled) sourceSelect?.focus();
  }
  function positionSourceMenu() {
    if (!sourceMenuOpen) return;
    const anchor = sourceSelect.getBoundingClientRect(), width = Math.min(180, window.innerWidth - 24);
    sourceMenu.style.width = `${width}px`;
    sourceMenu.style.left = `${Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12))}px`;
    sourceMenu.style.bottom = `${Math.max(0, window.innerHeight - anchor.top + 6)}px`;
    sourceMenu.style.maxHeight = `${Math.max(1, anchor.top - 18)}px`;
  }
  function openSourceMenu(edge) {
    if (!sourceSelect || sourceSelect.disabled || sourceBar?.hidden || historyOpen || changeBlocked()) return;
    closeModelMenu(false); sourceMenuOpen = true; sourceMenu.hidden = false;
    sourceSelect.setAttribute('aria-expanded', 'true'); positionSourceMenu();
    const enabled = sourceOptions.filter(option => !option.disabled);
    const target = edge === 'last' ? enabled.at(-1) : edge === 'first' ? enabled[0] : enabled.find(option => option.value === sourceId()) || enabled[0];
    target?.focus(); target?.scrollIntoView({ block: 'nearest' });
  }
  async function chooseSource(id) {
    if (changeBlocked() || historyOpen || sourceBar?.hidden || typeof api.setSource !== 'function') return;
    const choice = availableSources().find(item => item.id === id);
    if (!choice) return;
    if (choice.enabled !== true || sourceNeedsAuthorization(choice)) { await openConnections(id); return; }
    closeSourceMenu(); if (id === sourceId()) return;
    pending = true; localError = ''; localSendCancelled = false; refreshControls();
    try {
      const result = await api.setSource(id);
      if (!result?.accepted) localError = result?.error || '聊天来源没有切换，请重试。';
      else if (!result.external) { failedDraft = ''; modelChanged = false; modelError = ''; }
    } catch (error) { localError = errorMessage(error); }
    finally { pending = false; refreshControls(); }
  }

  function modelSelection() {
    return typeof snapshot.modelSelection === 'string' && snapshot.modelSelection ? snapshot.modelSelection : 'auto';
  }

  function availableModels() {
    const seen = new Set(['auto']);
    return (Array.isArray(snapshot.models) ? snapshot.models : []).filter(model => {
      if (typeof model?.id !== 'string' || !model.id || seen.has(model.id)) return false;
      seen.add(model.id);
      return true;
    });
  }

  function renderModels() {
    const bar = byId('model-bar');
    bar.hidden = historyOpen || sourceNeedsAuthorization() || snapshot.modelSelectionMode==='provider-managed' || snapshot.capabilities?.modelSelection===false;
    byId('model-feedback').hidden=bar.hidden;
    if(bar.hidden){closeModelMenu(false);modelSelect.disabled=true;return;}
    const models = availableModels();
    const selected = modelSaving || modelSelection();
    const status = snapshot.modelsStatus || 'idle';
    const missing = (status === 'ready' || status === 'error') && selected !== 'auto' && !models.some(model => model.id === selected);
    const choices = [
      { id: 'auto', label: '自动选择' },
      ...models.map(model => ({ id: model.id, label: typeof model.displayName === 'string' && model.displayName.trim() ? model.displayName : model.id }))
    ];
    if (missing) choices.push({ id: selected, label: `${selected}（暂不可用）`, disabled: true });
    const optionsKey = JSON.stringify([sourceId(), choices]);
    if (optionsKey !== modelOptionsKey) {
      closeModelMenu(false);
      modelOptionsKey = optionsKey;
      modelOptions = choices.map(choice => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = `model-option${choice.id === 'auto' ? ' model-option-auto' : ''}`;
        option.value = choice.id;
        option.dataset.model = choice.id;
        option.title = choice.label;
        option.tabIndex = -1;
        option.setAttribute('role', 'menuitemradio');
        const check = document.createElement('span');
        check.className = 'model-option-check';
        check.setAttribute('aria-hidden', 'true');
        const content = document.createElement('span');
        content.className = 'model-option-content';
        const label = document.createElement('span');
        label.className = 'model-option-label';
        label.textContent = choice.label;
        content.appendChild(label);
        if (choice.id === 'auto') {
          const description = document.createElement('span');
          description.className = 'model-option-description';
          description.textContent = sourceId() === 'workbuddy' ? '按 WorkBuddy 可用模型自动选择' : sourceId() === 'zcode' ? '使用 ZCode 默认可用模型' : '日常用快模型，分析用强模型';
          content.appendChild(description);
        }
        option.append(check, content);
        option.disabled = Boolean(choice.disabled);
        option.addEventListener('click', () => chooseModel(choice.id));
        return option;
      });
      const separator = document.createElement('div');
      separator.className = 'model-menu-separator';
      separator.setAttribute('role', 'separator');
      modelMenu.replaceChildren(modelOptions[0], separator, ...modelOptions.slice(1));
    }
    modelSelect.value = selected;
    const selectedLabel = choices.find(choice => choice.id === selected)?.label || selected;
    modelSelect.textContent = selectedLabel;
    modelSelect.disabled = changeBlocked() || modelsRefreshing || status !== 'ready';
    if (modelSelect.disabled || historyOpen) closeModelMenu(false);
    for (const option of modelOptions) {
      const checked = option.value === selected;
      option.setAttribute('aria-checked', String(checked));
      option.children[0].textContent = checked ? '✓' : '';
    }
    const error = modelError || (status === 'error' ? snapshot.modelsError || '暂时无法读取模型列表。' : '');
    const hint = byId('model-hint');
    const active = snapshot.activeModel;
    const activeName = typeof active?.displayName === 'string' ? active.displayName : active?.model;
    hint.textContent = error || (modelSaving ? '正在保存选择…'
      : modelsRefreshing || status === 'loading' || status === 'idle' ? '正在读取可用模型…'
        : missing ? '所选模型暂不可用，请重新选择或重试。'
          : modelChanged ? '下条消息起生效 · 继续当前聊天'
            : selected === 'auto' ? active?.automatic && activeName
              ? `${snapshot.busy ? '本次' : '上次'}自动选用 ${activeName}`
              : sourceId() === 'workbuddy' ? '按 WorkBuddy 可用模型自动选择' : sourceId() === 'zcode' ? '使用 ZCode 默认可用模型，可在菜单中手动选择' : '日常优先轻量模型，需要分析时换更强模型'
            : '使用所选模型 · 继续当前聊天');
    hint.title = hint.textContent;
    modelSelect.title = `${selectedLabel}\n${hint.textContent}`;
    byId('model-feedback').className = error || missing ? 'model-feedback chat-notice' : 'sr-only';
    bar.dataset.error = String(Boolean(error || missing));
    modelRetry.hidden = status !== 'error' && !missing;
    modelRetry.disabled = changeBlocked() || modelsRefreshing;
    modelRetry.textContent = modelsRefreshing ? '读取中…' : '重试';
  }

  function closeModelMenu(returnFocus = true) {
    const wasOpen = modelMenuOpen;
    modelMenuOpen = false;
    modelMenu.hidden = true;
    modelSelect.setAttribute('aria-expanded', 'false');
    if (wasOpen && returnFocus && !modelSelect.disabled) modelSelect.focus();
  }

  function positionModelMenu() {
    if (!modelMenuOpen) return;
    const anchor = modelSelect.getBoundingClientRect();
    const width = Math.min(226, window.innerWidth - 24);
    modelMenu.style.width = `${width}px`;
    modelMenu.style.left = `${Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12))}px`;
    modelMenu.style.bottom = `${Math.max(0, window.innerHeight - anchor.top + 6)}px`;
    modelMenu.style.maxHeight = `${Math.max(1, anchor.top - 18)}px`;
  }

  function openModelMenu(edge) {
    if (modelSelect.disabled || historyOpen || changeBlocked()) return;
    closeSourceMenu(false);
    modelMenuOpen = true;
    modelMenu.hidden = false;
    modelSelect.setAttribute('aria-expanded', 'true');
    positionModelMenu();
    const enabled = modelOptions.filter(option => !option.disabled);
    const target = edge === 'last' ? enabled.at(-1) : edge === 'first' ? enabled[0]
      : enabled.find(option => option.value === modelSelection()) || enabled[0];
    target?.focus();
    target?.scrollIntoView({ block: 'nearest' });
  }

  function hasCurrentChat() {
    if (typeof snapshot.canStartNewChat === 'boolean') return snapshot.canStartNewChat;
    return Boolean(snapshot.hasConversation || snapshot.messages.length);
  }

  function refreshHistory() {
    byId('history-view').hidden = !historyOpen;
    conversation.hidden = historyOpen;
    byId('composer').hidden = historyOpen;
    byId('privacy-note').hidden = historyOpen;
    historyButton.setAttribute('aria-expanded', String(historyOpen));
    historyButton.disabled = pending || snapshot.capabilities?.historySelection===false;
    byId('history-back').disabled = pending;
    byId('history-browse').hidden = confirmingNew;
    byId('new-chat-confirmation').hidden = !confirmingNew;
    byId('cancel-new-chat').disabled = pending;
    byId('confirm-new-chat').disabled = changeBlocked() || !hasCurrentChat();
    // Keep the action before History even when this is already an empty draft.
    newButton.hidden = false;
    newButton.disabled = snapshot.capabilities?.newChat===false || changeBlocked() || !hasCurrentChat() || confirmingNew;
    newButton.title = snapshot.capabilities?.newChat===false ? '当前仅支持继续这段专用聊天，已有记录已保留。' : !hasCurrentChat() ? '当前已是新聊天，直接发送第一句话即可。'
      : snapshot.busy || snapshot.connection === 'connecting' ? '等当前回复或连接完成后，再开始新聊天。'
        : '新聊天';
    byId('history-hint').textContent = snapshot.busy || snapshot.connection === 'connecting'
      ? '等这次回复结束后，就可以切换聊天。'
      : hasCurrentChat() ? '原来的聊天会保留，随时可以切回来。' : '当前已是新聊天，直接发送第一句话即可。';
    for (const { button } of historyRows.values()) button.disabled = changeBlocked();
  }

  function closeHistory() {
    if (pending) return;
    historyOpen = false;
    confirmingNew = false;
    newChatFromHistory = false;
    refreshControls();
    input.focus();
  }

  function cancelNewChat() {
    if (pending) return;
    confirmingNew = false;
    historyOpen = newChatFromHistory;
    newChatFromHistory = false;
    refreshControls();
    (historyOpen ? newButton : input).focus();
  }

  function formatDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    return date.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  }

  function renderHistory() {
    const history = Array.isArray(snapshot.history) ? snapshot.history : [];
    const liveIds = new Set(history.map(chat => chat.id));
    for (const [id, entry] of historyRows) {
      if (!liveIds.has(id)) {
        entry.button.remove();
        historyRows.delete(id);
      }
    }
    for (const chat of history) {
      let entry = historyRows.get(chat.id);
      if (!entry) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'history-item';
        const title = document.createElement('span');
        title.className = 'history-item-title';
        const meta = document.createElement('span');
        meta.className = 'history-item-meta';
        const date = document.createElement('span');
        const current = document.createElement('span');
        current.className = 'history-current';
        meta.append(date, current);
        button.append(title, meta);
        button.addEventListener('click', () => selectChat(chat.id));
        entry = { button, title, date, current };
        historyRows.set(chat.id, entry);
      }
      entry.title.textContent = typeof chat.title === 'string' && chat.title.trim() ? chat.title : '和球球的聊天';
      entry.date.textContent = formatDate(chat.updatedAt);
      const current = chat.id === snapshot.activeChatId || chat.current === true;
      entry.current.textContent = current ? '当前聊天' : '';
      if (current) entry.button.setAttribute('aria-current', 'true');
      else entry.button.removeAttribute('aria-current');
      historyList.appendChild(entry.button);
    }
    historyList.hidden = history.length === 0;
    byId('history-empty').hidden = history.length > 0;
  }

  function refreshControls() {
    const busy = Boolean(snapshot.busy);
    sendButton.hidden = busy;
    sendButton.disabled = changeBlocked() || snapshot.accountMismatch===true || sourceNeedsAuthorization() || !input.value.trim() || input.value.length > 2000;
    stopButton.hidden = !busy;
    stopButton.disabled = stopping;
    byId('stop-message-label').textContent = stopping ? '正在停止…' : '停止';
    const needsAuthorization = sourceNeedsAuthorization();
    const error = localError || (needsAuthorization ? '' : snapshot.error) || '';
    byId('error-banner').hidden = !error;
    byId('error-text').textContent = error;
    retryButton.hidden = localSendCancelled || historyOpen || !error || busy || pending || !(failedDraft || lastUserText());
    const count = byId('character-count');
    count.hidden = input.value.length < 1800;
    count.textContent = `${input.value.length} / 2000`;
    byId('input-hint').hidden = !count.hidden;
    const showConnectionNotice = needsAuthorization && !historyOpen;
    byId('source-feedback').hidden = !showConnectionNotice;
    byId('source-hint').textContent = showConnectionNotice
      ? snapshot.connection === 'connecting' ? '正在检查连接…' : snapshot.firstRelease === true ? '先连接 Codex 或 WorkBuddy，就能聊天了。' : '连接本机应用后即可聊天。'
      : '';
    if (enableSource) {
      enableSource.hidden = !showConnectionNotice || typeof api.openConnections !== 'function';
      enableSource.disabled = changeBlocked();
    }
    const status = byId('connection-status');
    status.textContent = snapshot.sourceChanging ? `正在切换到 ${sourceName()}…` : snapshot.connection === 'connecting' ? `正在连接 ${sourceName()}…` : busy
      ? '球球正在想…'
      : sourceNeedsAuthorization() ? `先启用 ${sourceName()} 授权，再开始聊天`
        : localSendCancelled && !snapshot.error ? '消息未发送'
        : error ? '连接遇到了一点问题'
        : snapshot.hasConversation ? '接着聊，我还记得这一段' : '想说什么，我在听';
    byId('privacy-note').textContent = sourceNeedsAuthorization() ? '完成授权连接后才可发送消息；不会自动发送。' : snapshot.billingLabel || `使用 ${sourceName()} ${sourceId() === 'workbuddy' ? '积分' : '额度'} · 延续同一段聊天`;
    const sourceNote = byId('empty-source-note');
    if (sourceNote) {
      sourceNote.hidden = needsAuthorization || !snapshot.sourceNote;
      sourceNote.textContent = snapshot.sourceNote || '';
    }
    refreshHistory();
    renderSources();
    renderModels();
  }

  function resizeInput() {
    input.style.height = 'auto';
    const css = window.getComputedStyle?.(input);
    const line = parseFloat(css?.lineHeight) || 22;
    const padding = (parseFloat(css?.paddingTop) || 9) + (parseFloat(css?.paddingBottom) || 9);
    const maximum = line * 4 + padding;
    input.style.height = `${Math.min(maximum, Math.max(line + padding, input.scrollHeight))}px`;
    input.style.overflowY = input.scrollHeight > maximum ? 'auto' : 'hidden';
  }

  function renderAppUpdate() {
    const latest = snapshot.appUpdate?.latestVersion;
    const version = typeof latest === 'string' && /^[0-9A-Za-z][0-9A-Za-z.+_-]{0,79}$/.test(latest) ? latest : '';
    if (version === updateVersion) return;
    updateVersion = version;
    byId('app-update').hidden = !version;
    byId('app-update-text').textContent = version ? `球球有新版本 ${version}` : '';
    byId('app-update-text').title = version ? `球球有新版本 ${version}` : '';
  }

  function makeRow(message) {
    const row = document.createElement('article');
    row.className = 'message';
    const label = document.createElement('div');
    label.className = 'message-label';
    const text = document.createElement('p');
    text.className = 'message-text';
    const status = document.createElement('p');
    status.className = 'message-status';
    row.append(label, text, status);
    messages.appendChild(row);
    const entry = { row, label, text, status };
    rows.set(message.id, entry);
    return entry;
  }

  function render(next) {
    if (!next || !Array.isArray(next.messages)) return;
    const nearBottom = conversation.scrollHeight - conversation.scrollTop - conversation.clientHeight < 40;
    snapshot = next;
    renderAppUpdate();
    if (next.busy) modelChanged = false;
    const liveIds = new Set(next.messages.map(message => message.id));
    for (const [id, entry] of rows) {
      if (!liveIds.has(id)) {
        entry.row.remove();
        rows.delete(id);
      }
    }
    for (const message of next.messages) {
      const entry = rows.get(message.id) || makeRow(message);
      entry.row.dataset.role = message.role === 'user' ? 'user' : 'assistant';
      entry.row.dataset.status = message.status || 'complete';
      entry.label.textContent = message.role === 'user' ? '你' : '球球';
      const text = typeof message.text === 'string' ? message.text : '';
      if (entry.text.textContent !== text) entry.text.textContent = text;
      entry.status.textContent = message.status === 'streaming' ? (text ? '正在回复…' : '想一想…')
        : message.status === 'interrupted' ? '已停止回复'
          : message.status === 'error' ? '这次回复未完成' : '';
      entry.status.hidden = !entry.status.textContent;
    }
    byId('empty-state').hidden = next.messages.length > 0;
    renderHistory();
    if (!next.busy) stopping = false;
    refreshControls();
    if (nearBottom) conversation.scrollTop = conversation.scrollHeight;
  }

  async function send() {
    if (changeBlocked() || snapshot.accountMismatch===true || sourceNeedsAuthorization() || composing || historyOpen) return;
    const draft = input.value;
    const text = draft.trim();
    if (!text || draft.length > 2000) return;
    pending = true;
    localError = ''; localSendCancelled = false;
    failedDraft = draft;
    refreshControls();
    try {
      const result = await api.send(text);
      if (!result?.accepted) {
        localError = result?.error || '消息没有发出，请稍后再试。';
        localSendCancelled = result?.cancelled === true;
      } else {
        failedDraft = '';
        if (input.value === draft) {
          input.value = '';
          resizeInput();
        }
      }
    } catch (error) {
      localError = errorMessage(error);
    } finally {
      pending = false;
      refreshControls();
    }
  }

  byId('composer').addEventListener('submit', event => {
    event.preventDefault();
    send();
  });
  async function chooseModel(selected) {
    if (changeBlocked() || historyOpen || modelsRefreshing || snapshot.modelsStatus !== 'ready' ||
        selected === modelSelection() || (selected !== 'auto' && !availableModels().some(model => model.id === selected))) {
      closeModelMenu();
      renderModels();
      return;
    }
    closeModelMenu();
    pending = true;
    modelSaving = selected;
    modelError = '';
    refreshControls();
    try {
      const result = await api.setModel(selected);
      if (!result?.accepted) modelError = result?.error || '模型选择没有保存，请重试。';
      else {
        snapshot = { ...snapshot, modelSelection: selected };
        modelChanged = true;
      }
    } catch (error) {
      modelError = typeof error?.message === 'string' ? error.message : '模型选择没有保存，请重试。';
    } finally {
      pending = false;
      modelSaving = '';
      refreshControls();
    }
  }
  enableSource?.addEventListener('click', () => openConnections(sourceId()));
  sourceSelect?.addEventListener('change', () => chooseSource(sourceSelect.value));
  sourceSelect?.addEventListener('click', () => sourceMenuOpen ? closeSourceMenu() : openSourceMenu());
  sourceSelect?.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(event.key)) { event.preventDefault(); openSourceMenu(event.key === 'ArrowUp' || event.key === 'End' ? 'last' : 'first'); }
  });
  sourceMenu?.addEventListener('keydown', event => {
    if (event.key === 'Tab') { closeSourceMenu(); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    if (event.key === 'Escape') { closeSourceMenu(); return; }
    const enabled = sourceOptions.filter(option => !option.disabled), index = enabled.indexOf(document.activeElement);
    if (event.key === 'Enter' || event.key === ' ') { if (index >= 0) chooseSource(enabled[index].value); return; }
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
    enabled[next]?.focus(); enabled[next]?.scrollIntoView({ block: 'nearest' });
  });
  modelSelect.addEventListener('change', () => chooseModel(modelSelect.value));
  modelSelect.addEventListener('click', () => modelMenuOpen ? closeModelMenu() : openModelMenu());
  modelSelect.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      openModelMenu(event.key === 'ArrowUp' || event.key === 'End' ? 'last' : 'first');
    }
  });
  modelMenu.addEventListener('keydown', event => {
    if (event.key === 'Tab') { closeModelMenu(); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') { closeModelMenu(); return; }
    const enabled = modelOptions.filter(option => !option.disabled);
    const index = enabled.indexOf(document.activeElement);
    if (event.key === 'Enter' || event.key === ' ') {
      if (index >= 0) chooseModel(enabled[index].value);
      return;
    }
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
    enabled[next]?.focus();
    enabled[next]?.scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('pointerdown', event => {
    document.documentElement.dataset.inputMode = 'pointer';
    if (sourceMenuOpen && !sourceMenu.contains(event.target) && !sourceBar.contains(event.target)) closeSourceMenu(false);
    if (modelMenuOpen && !modelMenu.contains(event.target) && !byId('model-bar').contains(event.target)) closeModelMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (sourceMenuOpen && !sourceMenu.contains(event.target) && !sourceBar.contains(event.target)) closeSourceMenu(false);
    if (modelMenuOpen && !modelMenu.contains(event.target) && !byId('model-bar').contains(event.target)) closeModelMenu(false);
  });
  window.addEventListener('resize', () => { resizeInput(); positionModelMenu(); positionSourceMenu(); });
  window.addEventListener('blur', () => { closeModelMenu(false); closeSourceMenu(false); });
  modelRetry.addEventListener('click', async () => {
    if (changeBlocked() || historyOpen || modelsRefreshing) return;
    modelsRefreshing = true;
    modelError = '';
    renderModels();
    try {
      const result = await api.refreshModels();
      if (result?.accepted === false) modelError = result.error || '暂时无法读取模型列表。';
    } catch (error) {
      modelError = typeof error?.message === 'string' ? error.message : '暂时无法读取模型列表。';
    } finally {
      modelsRefreshing = false;
      renderModels();
    }
  });
  input.addEventListener('input', () => {
    resizeInput();
    refreshControls();
  });
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; resizeInput(); refreshControls(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !composing && event.keyCode !== 229) {
      event.preventDefault();
      send();
    }
  });
  byId('close-chat').addEventListener('click', () => api.close());
  document.addEventListener('keydown', event => {
    if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) document.documentElement.dataset.inputMode = 'keyboard';
    if (event.defaultPrevented) return;
    if (event.key === 'Escape' && !event.isComposing && !composing && event.keyCode !== 229) {
      event.preventDefault();
      if (sourceMenuOpen) closeSourceMenu();
      else if (modelMenuOpen) closeModelMenu();
      else if (confirmingNew) cancelNewChat();
      else if (historyOpen) closeHistory();
      else api.close();
    }
  });
  stopButton.addEventListener('click', async () => {
    if (!snapshot.busy || stopping) return;
    stopping = true;
    localError = ''; localSendCancelled = false;
    refreshControls();
    try {
      await api.stop();
    } catch (error) {
      localError = errorMessage(error);
    } finally {
      stopping = false;
      refreshControls();
    }
  });
  async function changeChat(action, fallbackError) {
    if (changeBlocked()) return;
    pending = true;
    localError = ''; localSendCancelled = false;
    refreshControls();
    try {
      const result = await action();
      if (!result?.accepted) localError = result?.error || fallbackError;
      else {
        input.value = '';
        failedDraft = '';
        resizeInput();
        historyOpen = false;
        confirmingNew = false;
        conversation.scrollTop = conversation.scrollHeight;
      }
    } catch (error) {
      localError = errorMessage(error);
    } finally {
      pending = false;
      refreshControls();
      if (!historyOpen) input.focus();
    }
  }
  async function selectChat(id) {
    if (changeBlocked() || !historyOpen || confirmingNew) return;
    if (id === snapshot.activeChatId) {
      closeHistory();
      return;
    }
    await changeChat(() => api.selectChat(id), '暂时无法打开这段聊天，请稍后再试。');
  }
  historyButton.addEventListener('click', () => {
    if (pending || snapshot.capabilities?.historySelection===false) return;
    if (historyOpen) closeHistory();
    else {
      historyOpen = true;
      confirmingNew = false;
      refreshControls();
    }
  });
  byId('history-back').addEventListener('click', closeHistory);
  newButton.addEventListener('click', () => {
    if (snapshot.capabilities?.newChat===false || changeBlocked() || !hasCurrentChat() || confirmingNew) return;
    newChatFromHistory = historyOpen;
    historyOpen = true;
    confirmingNew = true;
    localError = ''; localSendCancelled = false;
    refreshControls();
    byId('cancel-new-chat').focus();
  });
  byId('cancel-new-chat').addEventListener('click', cancelNewChat);
  byId('confirm-new-chat').addEventListener('click', () => {
    if (snapshot.capabilities?.newChat===false || !confirmingNew || !historyOpen || !hasCurrentChat()) return;
    return changeChat(() => api.newChat(), '暂时无法开始新聊天，请稍后再试。');
  });
  retryButton.addEventListener('click', () => {
    if (snapshot.busy || pending) return;
    // A failed turn may already have reached Codex. Let the user review before sending again.
    if (!input.value.trim()) input.value = (failedDraft || lastUserText()).slice(0, 2000);
    resizeInput();
    refreshControls();
    input.focus();
  });
  byId('open-app-update').addEventListener('click', async () => {
    if (!updateVersion || typeof api.openUpdate !== 'function') return;
    try { await api.openUpdate(); } catch (_) {}
  });
  window.addEventListener('focus', () => {
    if (!historyOpen && [document.body, historyButton, newButton].includes(document.activeElement)) input.focus();
  });
  const unsubscribe = api.onState(next => {
    stateEvents += 1;
    render(next);
  });
  const avatarController = window.PetChatAvatar.create(avatar);
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let nativeVisible = false;
  const syncAvatarActivity = () => avatarController.setActive(nativeVisible && !document.hidden && !reduceMotion?.matches);
  syncAvatarActivity();
  const unsubscribeVisibility = api.onVisibility?.(visible => {
    nativeVisible = visible;
    syncAvatarActivity();
  });
  reduceMotion?.addEventListener('change', syncAvatarActivity);
  document.addEventListener('visibilitychange', syncAvatarActivity);
  const unsubscribeAppearance = api.onAppearance?.((appearance, image, codexPet) => {
    syncAvatarActivity();
    avatarController.update(appearance, image, codexPet);
  });
  window.addEventListener('beforeunload', () => {
    avatarController.destroy();
    reduceMotion?.removeEventListener('change', syncAvatarActivity);
    document.removeEventListener('visibilitychange', syncAvatarActivity);
    unsubscribe();
    unsubscribeAppearance?.();
    unsubscribeVisibility?.();
  });
  avatarController.update();
  const initialEvents = stateEvents;
  api.getState().then(next => {
    if (stateEvents === initialEvents) render(next);
  }).catch(error => {
    if (stateEvents !== initialEvents) return;
    localError = errorMessage(error);
    refreshControls();
  });
  refreshControls();
  resizeInput();
})();

 })(documentProxy,windowProxy);
 root.dataset.realChatReady='true';
})();
