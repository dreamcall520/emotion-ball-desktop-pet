# 喝水记录确认弹窗 UI

仅修改设置中心父页面的确认界面及隔离 DOM 检查。弹窗复用设置中心玻璃色板，标题、短说明、两列明细、总量前后变化与保留说明分区展示；撤销用蓝色确认按钮，清空用克制的暖色。所有业务文案和数值均取自主进程提供的 packet，使用 textContent。

UI 只以 `hydrationConfirmReply(id, confirmed)` 回复当前 token，不会再次发起删除 action。取消默认聚焦；Tab / Shift+Tab 限制在两按钮内，Escape、取消按钮、外侧背景、DOM close、离开喝水页和 pagehide 均取消。主进程 close 只关闭同 token 的 UI，不再次回复。原动作结果返回后恢复触发处焦点；成功清空使触发按钮禁用时，焦点转到记录入口。

`global-settings-renderer` 重新渲染时会同步 hide / show 喝水页，因此 hide 在微任务中复查是否仍隐藏，只取消真实导航离开；打开中的弹窗可以动态切换浅深主题。

隔离窗口始终隐藏、网络请求全部阻止，状态与确认包均为合成数据，不读取个人账本，不执行真实删除，不替换、打包或重启开发版。

复跑源码检查：

```sh
PET_HYDRATION_ACTIONS_EVIDENCE=docs/hydration-v2/20261201-confirmation-style/ui node --test desktop-pet/tests/hydration-settings-actions-dom.test.js
```

同一检查可读取最终 ASAR，测试脚本仍由源码目录启动：

```sh
PET_HYDRATION_SOURCE_ROOT='/absolute/path/球球喝水开发版.app/Contents/Resources/app.asar' PET_HYDRATION_ACTIONS_EVIDENCE='/absolute/path/packaged-ui' node --test desktop-pet/tests/hydration-settings-actions-dom.test.js
```

检查覆盖 840 / 480 / 320 CSS px × 浅深 × 撤销 / 清空共 12 组父页面弹窗布局。320 宽使用 `1,234,567 mL` 等大数字，检查数字和单位始终同一行，空间不足时总量整项换行；按钮不拆字、无横向溢出。默认取消、焦点循环及恢复、同 token 重复 open、确认与取消重复点击、错误 token 的 close、主进程 close、取消静默、pagehide 退订和字符串无 HTML 注入均有断言；原有快捷撤销、15 秒以上等待和设置内页检查保留。

`report.json` 保存最新通过的尺寸和交互结果。`confirmation-*.png` 是 840 / 320 宽的 8 张浅深弹窗截图；已查看标准宽浅色撤销、深色清空及窄宽大数字的对应关键状态。截图是隔离页面效果，不代表真实开发包或用户视觉验收。
