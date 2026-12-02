# 喝水系统小组件：六形态离屏检查

2026-11-29。此目录为 SwiftUI `ImageRenderer` 生成的合成样张；未读取真实 App Group、账本或运行中的 App。

- 24 张小号/中号 × 六形态 × fullColor/vibrant 代码分支，合成总量 1,100 mL、目标 2,000 mL、每杯 250 mL、薄荷水色。
- 12 张六形态小号的 0 / 2,000 mL 状态。
- 5 张 panel 深色外观、五种水色满水时的文字对比度。

`vibrant-branch` 只检查灰阶代码分支、形状轮廓、透明眼孔、水位与文字布局，不能代替真实 macOS 桌面的系统淡化合成效果。WidgetKit 时间线、图库、点击链接和水位更新过渡须在实际系统继续验收。组件不持续播放波浪动画。

抽查确认：小号数字/目标固定在图形上方，中号数字在左、图形在右；panel 的健康零值显示居中的「从第一杯开始」，其它五形态保留 0 和空容器；植物叶/花/果阶段有固定根部；深色 panel 满水时按水色亮度选择深/浅文字。

源码验证：完整 extension 以 arm64 / macOS 14 / `-application-extension` typecheck 通过，`build-native-widgets.js` 语法检查通过。

复现样张（从 `desktop-pet/native-widgets` 目录执行；只在 `/tmp` 生成检查用程序）：

```sh
xcrun swiftc -parse-as-library -O -target arm64-apple-macosx14.0 \
  Shared.swift TodoModel.swift HydrationModel.swift HydrationWidget.swift HydrationShapes.swift \
  ../../docs/hydration-v2/native-shapes-layout/render.swift \
  -o /tmp/QiuqiuHydrationShapeLayout
/tmp/QiuqiuHydrationShapeLayout ../../docs/hydration-v2/native-shapes-layout
```
