# 喝水原生同步源码链路核对

范围：`hydration-v2@b73685a`的主进程入口、JS发布／去重、Swift数据解码及容器选择。仅只读审查和完全隔离的合成实验；没有调用实际helper、写AppGroup、注册、刷新宿主、修改产品代码或打包。当前原生包复用1795929615，本报告的当前源码模型检查不等同于该签名二进制的运行验收；运行映射与真实发布数据由另一分工核对。

## 本次现场收口

主线程随后收到用户明确反馈“已经同步正确”。运行核对确认：日常profile与真实组快照的sourceID／数据哈希匹配，最新为4000mL／2000目标／sprout；系统已收到reload，小号组件产出8个timeline条目并有LIVE。最新样式与最初截图时的whale不同，以当前用户设置及现场回读为准。

**没有当前另一profile覆盖真实AppGroup的证据。** 下述双publisher实验是独立的边界缺口，不作为本次不同步原因；本次差异为何短暂存在仍未确诊。按主线程要求不实施profile gate、不增加强刷，也不再扩大验证；产品代码及安装包保持。

## 已确认的正常映射

1. `native-widget-sync.js:39–58`保留cup、goal、entries，并另加已选择的style和color；样式和选中色会进入JSON及输入指纹。并非只有饮水量变化才发布。真实App文件路径取`app.getPath('userData')/hydration.json`，与主App喝水模型一致。
2. `HydrationModel.swift:123–139`读取goal并逐日合计ml，`appearance`接受whale与选中色；对合法的4000mL／2000目标／whale输入，没有把它转换成500mL／20000目标／panel的逻辑。
3. `HydrationWidget.swift`的`usesContainer`只取决于`source.style != "panel"`；容器分支会传入whale。着色模式影响配色，不会把goal乘10或把4000改成500，不能据此解释数值差异。
4. 当前源码的图库示例是1100mL／2000目标；500mL／20000并非该示例默认值。旧快照缺少style字段时明确兼容为panel；这只是读取旧数据的兼容分支，不解释为何新数据没有替换它。

当前Swift纯模型／桥变换**64/64通过**，包括六容器五色、样式变化参与比较、颜色往返、目标及当天合计。见`source-audit-swift-model.json`。没有AppGroup IO或系统渲染。

## 可复现的独立profile覆盖缺口

`main.js:307–311`仅在没有`--user-data-dir`时设置日常喝水目录；带自定义profile的打包App仍会进入`:6119–6130`原生同步。该入口没有排除自定义profile或`PET_SMOKE_TEST`。helper使用包中固定AppGroup，因此仅更换Electron资料目录并不隔离系统组件目的地。

`native-widget-sync.js:179–191`以canonical资料目录生成sourceID；`:270–285`只记住本进程上次成功输入的SHA，没有比较目的地现在归属哪个sourceID。另一资料目录覆盖同一AppGroup后，日常进程的输入不变，后续refresh／既有轮询仍跳过发布。

完全隔离的双publisher实验：

- A先发布4000mL／2000目标／whale／mint；
- B向同一个**假目的地**发布500mL／20000目标／panel；
- A随后两次refresh，A、B都仍只发布过1次，假目的地保持B的500／20000／panel。

见`source-audit-reproduction.json`。临时文件已清理，spawn和目的地均为假实现，没有执行任何真实helper或访问AppGroup。此实验说明应用侧缺口存在，**尚不能单独证明当前截图正由它导致**。

## 独立缺口的后续修复方向（本次不实施）

若真实AppGroup的sourceID属于QA／自定义profile，优先在发布入口隔离非日常profile：

- 非日常`--user-data-dir`、Smoke实例默认不启动真实原生同步，也不发startup reload；需要真实组件QA时使用独立bundle／AppGroup构建。
- UI的`nativeWidgetAvailable`复用同一资格判断，避免实际禁止同步却仍宣称已连接。
- 对默认日常profile继续按既有事件／poll同步，不新增周期性强刷抢写。日常资料恢复应由正常权威进程重新发布后核验，不能改个人账本凑数。

若真实AppGroup已经是4000／2000／whale且sourceID正确，这个覆盖缺口不是当前截图的直接原因，应继续核对系统实例对应的已加载timeline／运行扩展，而非修改样式映射或把截图归于单色模式。

当前helper只接受`--sync`；没有只读head／sourceID命令。原生NAPI也只暴露reload与bundleIdentifier。若将来需要目的地一致性探测，要单独设计只读接口，不能借一次`--sync`当成无副作用检查。

## 必要验证

1. 真实目的地的sourceID与当前日常profile canonical路径SHA对照；同时核对goal、style、当日合计与syncedAt，避免仅凭可见颜色判断。
2. 默认profile应发布、非日常及Smoke应禁止真实发布；默认路径显式传参、符号链接与冷启动需明确策略。
3. 隔离QA启动不得改变既有系统快照、注册和个人数据。独立测试组可验证真实桥IO，日常组只做获授权的产品同步。
4. 当前日常数据发布及刷新请求到达后，再确认小／中号实际显示4000／2L／whale；不把模型测试、提交刷新数量或编译成功当作系统桌面已更新。
