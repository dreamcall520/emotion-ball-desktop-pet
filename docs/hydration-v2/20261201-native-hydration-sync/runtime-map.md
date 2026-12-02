# 系统喝水组件数据链路：只读现场核对

采集日期：2026-12-01。本轮没有刷新、重启宿主、改注册、修改产品／用户数据或打包。

主线程随后转述用户明确回复“已经同步正确”。当前症状已恢复；没有应用代码修复，未证明根因或永久解决，按要求停止进一步私有缓存读取和刷新尝试。

**源数据已正确发布到当前 AppGroup。** 21:20:29 的默认开发 profile 与 21:20:30 的 `hydration-snapshot.json` 均为今日 **4,000 mL、目标 2,000 mL、小芽 sprout**；采集时样式已比截图里的鲸鱼更新。组文件状态为 ready，sourceID 精确匹配默认 profile realpath 的 SHA-256。当前不支持“数据仍未发布，或组文件仍是 500 mL／20 L”的解释，也没有发现当前被另一个 profile 覆盖的证据。

**运行原生代码与当前包一致。** canonical 父包为1796130511，原生扩展仍复用1795929615。扩展PID51903的实际text来自已回收的旧父包1796119466，但它的完整CodeDirectory摘要、签名区外Mach-O字节、Info.plist AppGroup和签名AppGroup均与当前扩展相同。两侧桥helper也具有相同CodeDirectory及签名区外字节。不能仅因旧Trash路径或全文件签名SHA不同就归为原生代码漂移。helper是短生命周期的 `--sync` 子进程，采样时无常驻helper，报告未伪造其历史PID；当前加载逻辑从canonical Resources选择相邻Helpers路径。

**系统确实处理了新请求，但不足以证明截图中的中号已重绘。** 21:20:30 系统记录当前App PID93726发起WidgetCenter刷新，小号Provider请求成功、8条timeline被接受，随后产生LIVE seq9；foreground=false本身不是故障结论。中号最后的21:19:22记录为内容加载成功，随后Unsubscribe／Invalidated／Removed variant from store。之后该次刷新只看到小号请求，需要对应截图时刻与实际活跃中号实例，不能直接断言旧值一定来自宿主缓存。

**具体阻塞：** 系统私有chrono timeline目录正常只读返回Operation not permitted，未尝试绕过；日志不包含条目的goal／total／style载荷。因此已证明发布端当前正确、当前扩展代码／组配置一致，但尚未独立读出系统缓存条目内部的500／20L或确认其最终桌面像素。本轮不能把“系统刷新成功”写成“中号显示已修复”。

完整字段、SHA、CodeDirectory、AppGroup和关键日志见[runtime-map.json](runtime-map.json)。
