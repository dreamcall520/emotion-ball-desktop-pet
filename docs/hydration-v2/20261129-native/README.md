# 2026-11-29 最终本机开发包核验

交付：1.0.4／1795927167，独立分支 `feature/hydration-v2-20261128`。使用最新商店日历基线 `8a86e11`，实际 `mas-first` staging／隐私清单／语言裁剪和 `qiuqiuAcceptance: mas`，不是只隐藏 API 余额控件。最终 App 放在项目 output，已打开供体验，未替换另两个已安装宿主。

## 当前包实际结果

- `store-runtime.json`：真实设置接口 firstRelease 为 true，侧栏无「API 余额」，版本 1.0.4。
- `package-integrity.json`：590 个 staging 普通文件与交付 ASAR 字节一致；package manifest 仅有 Packager 移除 private 标记的标准处理。原生模块另行 Developer ID 签名；最终整包 `codesign --verify --deep --strict` 通过。
- `live-menu.json`、`live-menu.png`：真实系统鼠标点击省略号打开菜单，窗口 248×310、菜单 228×278，内容完整、无重复总量、关闭按钮可用，关闭回到原卡尺寸。原生拖动区按绘制顺序吞点击的问题已通过调整菜单按钮顺序修复。
- `desktop-widgets-final.png`：实际桌面小／中号 WidgetKit 已显示当前小鲸鱼形状、真实水量及「小目标达成啦」；同时保留 App 卡片。系统淡化合成是实际桌面截图，未以离屏样张替代。
- `data-preserved.json` 对照 `before-delivery-update.json`：最终更新前后账本逐字节、偏好一致。不提交私有账本本身，当前数字来自用户试用。
- `protected-and-registration.json`：当前商店候选 ASAR 和旧系统组件宿主可执行文件哈希保持；三类 App 各一条有效登记。
- `generated-duplicate-trash.json`：只将本次构建的 dist 副本原生移到废纸篓，运行中的 output 副本保留。此前替换的开发 App 回收路径另见对应 JSON，可恢复；未清空废纸篓。

## 自动检查及边界

全量 4,240／4,240 在最终启动刷新和原生鼠标微调前完成；启动刷新调整后相关 319／319 通过，最终原生鼠标问题在实际交付包复验。布局覆盖 App 六形态×三尺寸×浅深，目标与插图不重叠；64 个 Swift 纯模型及 41 份原生离屏样张通过，完整扩展按 macOS 14 编译检查通过。

早期本轮包的 27 项联动和 3 项重启检查在 `../20261129-packaged/`，不算作最后 mas-first 包全部重跑。最初 4206 项和旧无 WidgetKit 结论属于上一版本；当前汇总以 `../verification.json` 为准。

系统组件支持数据更新过渡，不运行 App 的持续波浪。跨日、读取异常和 DST 由模型检查覆盖，本轮没有跨真实午夜等待；全六形态的系统全尺寸逐个观感、长期稳定性及用户视觉验收不在本轮实机结论中。

未合并、推送、公证、上传商店或发布；用户可继续在当前已打开的开发 App 体验。
