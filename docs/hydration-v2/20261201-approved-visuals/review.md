# 已确认视觉预览落地独立审查

范围：提交 `46a8777`（基于 `b603052`）的 `controls.css`、`embed.css`、`panel.html`、`production.css`、`records.css`、`widget.html` 六文件 diff，并与上一轮 `preview-soft-badge.cjs` 的三段预览契约对照。仅写本审查记录，不修改产品、不操作 App、个人账本、系统组件注册或原生 Swift。

最终结论：通过，未发现必须修复项。源码、设置页新增六组浅深/窄宽报告、关键截图及动作映射均已核对；不以此代替最终 ASAR、安装生效或正式发布核验。

- soft badge 保留轻底色与线性勾，移除原渐变、描边、阴影及暗色固定深色勾覆盖；SVG path 使用 currentColor，浅深均跟随 records-accent。button、hidden、focus-visible、减少动态及烟花状态逻辑保留，没有复制预览中隐藏烟花/页面的截图专用规则。
- 桌面卡片达标文字与心形使用浅色 `#df4773`，暗色适配为 `#ff9bb8`，仅改变 goal-status 的颜色和字重。未达标/无目标/读取失败时的 hidden 仍由原逻辑控制；读数、目标值、计时和杯量处理没有修改。
- 桌面设置布局限于 `#widget-panel`，保留三档尺寸和六种样式、五种水色。浅深选中/非选中/hover 通过 settings-panel 的局部变量适配，ID 作用域避免影响快捷菜单的尺寸控件；339 px 及以下只将水色降为三列。
- 系统帮助删去占位图标并采用已确认短文案；基础 `.system-widget-info` 的 display:block 未提高特异性，`.system-widget-info[hidden]` 仍优先，因此不会在 nativeWidgetAvailable=false 时误展示。原 section ID、hidden 和可访问名称保留。

已核对本轮 `records-ui/report.json`：passed=true，32 组记录布局、两组窄宽达标几何、自动烟花/可见性/减少动态、延迟菜单回归均通过；记录点击 action 为空，真实 medium 按钮只有一条对应 configure。已查看 soft badge 的 840 浅深截图与 whale-small 浅深卡片截图，线性勾和樱粉文案清晰，没有观察到裁切。`card-checks.txt` 记录真实 Electron 卡片布局综合测试通过；`git diff --check` 通过。

已核对本轮 `ui/report.json` 及 `check-widget-settings.cjs` 关键断言：passed=true，840/480/390 × 浅深共六组，六种样式格保持等高等宽，五种水色各自完整且单行、无横向溢出；开关与尺寸组右缘差均为 0 px。每组均检查 nativeWidgetAvailable=false 后实际 hidden=true、display:none、height=0，并核对短帮助文案及图标已删除。样式 glass、水色 peach、尺寸 medium 各精确一次 configure，无额外动作；合成 days 保持、其它容器水色保留、consoleErrors 为空，临时 profile 已清理。没有把“截图看起来正常”代替这些断言。

已查看 `ui/widget-settings-840-light.png` 与 `ui/widget-settings-390-dark.png`：尺寸组、六格样式、紧凑水色、帮助区显示完整，浅色选中状态和暗色文字可辨，未见挤压或裁切；结果与六组几何报告一致。339 px 及以下三列水色规则本轮限源码检查，六组运行时报告的最小父宽为 390 px/iframe 350 px，未扩大报告为该断点实测。

验证边界：本审查核对源码及合成状态的隔离 Electron 报告/截图，不等同个人 App 安装生效、系统桌面组件或正式发布验收。本轮 JavaScript、模型、账本协议和六份并行 Swift 不在改动范围。
