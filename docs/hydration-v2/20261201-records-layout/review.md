# 喝水记录布局与自动庆祝独立审查

审查范围：`8cdf7c8bc2c8a0613a9b97d57e71bbe354e4dcc2` 的 `panel.html`、`widget.html`、`records.css`、`records.js`、`hydration-records-dom.test.js`，以及随后 `menu.js` 三处尺寸按钮选择器修复、panel/widget 的徽标圆勾与 records.css 的徽标视觉增强。仅写入本审查记录，未修改产品、提交、打包、注册系统组件或操作个人 App、账本。

最终结论：通过，未发现必须修复项。记录页源码、综合 DOM、菜单延迟加载稳定回归和增强徽标的窄宽达标截图/几何结果均已核对。首次 ASAR 菜单竞态失败已通过本轮修复及红转绿回归收口；此结论不代表最终包或个人安装 App 已验收。

- 自动播放遵循最新要求：初次有效的当天已达标快照、同目标新增记录首次跨线或进入新一天的已达标快照进入待播；仅选中今天且徽标交叉比例至少 0.8 时消费。历史查看不在历史明细上自动播放，切回今天可以消费待播；当前 renderer 内按日期去重。
- 目标编辑会清除待播，已有有效状态后的读取错误恢复只重新建立基线，不新增待播；首次尚无有效状态时恢复出的达标快照可以作为初次加载处理。撤销后重新达到同日目标、重复状态和主题重发不会重复自动播放。
- 手动徽标只创建本地动画。59 个动画节点最长约 1778 ms，1900 ms 统一取消并移除；切日、失去交叉可见性、document 隐藏、减少动态变化、读取错误、pagehide 均有清理。pagehide 解除状态订阅及观察器。
- 图表计算、7/30 天取数、空日归零、历史当日目标和明细顺序保持原数据契约。未知目标与未设置目标分别展示，均不显示达标徽标。Widget 模式在记录脚本开头退出。
- 窄宽图例 `margin-left: auto` 的作用限于周期行内的图例。报告中 390 px 父窗口对应 350 px iframe，浅深、7/30 天、柱/折共 8 个窄宽组合均为图例右边缘 329 px，与周期行右边缘一致。
- 后续徽标增强只改变局部浅深配色变量、细描边/高光/阴影、11 px 字号及 24 px 高度，圆勾 SVG 为 aria-hidden 的装饰内容。原 button 类型、焦点轮廓、状态与庆祝逻辑保持；records.js 不会用 textContent 清掉该 SVG。已查看 `ui/records-achieved-390-light.png`、`ui/records-achieved-390-dark.png`、`ui/records-achieved-840-light.png`、`ui/records-achieved-840-dark.png`，徽标文字/圆勾清楚，未见裁切或与条数重叠。另核对 achievedNarrowLayouts：390 px 父宽/350 px iframe 的浅深徽标均为 78×24 px，留在 143 px 目标列内，文字单行，目标值及记录数量完整、无横向溢出。新增达标几何断言确实检查这些结果，没有用先前未达状态矩阵替代。

已独立执行 `node --test --test-reporter=spec desktop-pet/tests/hydration-records-dom.test.js`，1 项真实 Electron 综合测试通过，约 13.5 秒；`node --check desktop-pet/hydration-ui/records.js` 及提交范围 `git diff --check` 通过。另逐项核对 `ui/report.json` 的 32 组布局（840/640/480/390 × 浅深 × 7/30 天 × 柱/折），报告的溢出、数值换行、对齐结果与测试中的几何断言对应；约 0.511 的徽标可见比例不播放，充分可见后播放，断言并非仅检查已达标文字。减少动态使用真实媒体模拟，检查匹配条件、无粒子、达标状态保留及没有账本 action。

菜单竞态：`bridge.receive()` 可先给 body 写入 `data-card-size`。旧的裸 `[data-card-size]` 选择器会给 body 绑定尺寸 click，使其他后代点击冒泡后保存尺寸。新三处 `button[data-card-size]` 同时收紧 ARIA、disabled 与 click 绑定，保留快捷菜单及设置中的尺寸按钮；未发现另外的同名 body 状态选择器问题。

已逐项读回稳定回归：`ui/race-before-fix/report.json` 的旧 ASAR 请求延迟 101 ms，body 状态提前 68 ms 到达，记录页点击产生 136 条错误 small 配置，零 action 断言确实失败。修复后的最终 `ui/report.json` 为 passed，9 个页面的 menu.js 请求均实际延迟约 100 ms，且 body 状态在请求释放前到达；记录页点击 action 数为 0，单独新页面的真实 medium 按钮只产生一条对应 configure。测试既断言 file 请求命中拦截和前置状态时序，也保留原零 action 断言，没有过滤 configure 或放宽断言。最终增强徽标版本综合检查由 QA 执行通过，审查方不重复启动同一完整 DOM 检查，已核对最终测试源码、报告及截图。失败证据保留，先前偶然未复现的源码通过记录不替代该回归。

验证边界：综合测试运行于真实 Electron 的隐藏窗口与临时 profile，使用合成状态；父容器 hide/show 对真实 IntersectionObserver 的影响已通过该流程检查。`document.hidden` 与 `pagehide` 清理分支通过脚本事件覆盖，未声称是系统级隐藏、锁屏或个人安装 App 的验收。自动播放的日期去重为 renderer 生命周期内行为，未新增跨重启持久化标记。本审查不代替用户视觉确认、最终包验证或安装生效核验。
