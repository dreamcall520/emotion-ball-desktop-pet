# Codex 后台刷新保持额度 · 2026-12-01

在本人指定的喝水开发分支 `feature/hydration-v2-20261128` 修正，承接大杯量自动L显示的2121adf／交付文档8e678a6。已同步原喝水会话 `01a22024-c95a-7481-8502-3874c359726a`，由本会话负责本次代码和开发包更新。

当前交付为 **1.0.4／1796093654**，App仍在项目 `output/喝水组件开发版-20261128/球球喝水开发版.app`，完整替换后已打开，PID60196。未合并到商店分支、未推送或发布；待审1.0.4／1796084073及日常安装保持。

## 改动

仅修改 `mas-codex-connection.js`：按额度／任务频道记录最近状态，已连接时的正常轮询不再先报告connecting，卡片保留原额度直到成功读到新值。首次连接和真实失败后的恢复仍报告connecting；真实失败仍报告错误，没有修改轮询间隔、请求去重、取消、账号变化或快照时间，旧数据的5分钟过期提示仍生效。

补齐托管RPC的UNAUTHENTICATED／MISSING映射，分别提示未登录／未找到组件，按既有策略停止无意义自动重试。没有改登录凭据、强制刷新token或重启Codex主App。

## 验证

- 先加回归用例：原实现12通过／4失败，确实捕捉后台刷新清空卡片和两种错误分类；修复后16／16通过。
- Codex连接／模型／传输、托管和原厂运行时、喝水及主进程相关检查共1103项通过，非全仓库重跑。
- 使用最终包内连接／companion／model和实际Electron preload／renderer，10个样本通过：后台未完成请求的5次采样始终ready／94%；成功后更新93%；真实失败显示未连接，重试显示连接中，恢复92%。只用合成数据，零真实账号访问或网络请求；截图 `refresh-keeps-quota.png` 为隔离包内窗口，不是本人账号截图。
- 591个staging文件与最终ASAR一致，manifest仅移除Packager的private字段；4个另签原生模块及整包严格验签通过。
- 更新／启动后，真实hydration.json与settings.json逐字节保持，62条账本与当时偏好保持。喝水开发profile原Codex关闭状态保留；本轮没有在该真实profile启用Codex或重新验证真实账号两分钟轮询。上一轮日常版的真实正常轮询问题已另有现场证据。
- 六个并行Swift文件内容／权限、日常App与待审PKG哈希保持。仅复用已签1795929615喝水原生组件，不编译并行Swift；构建产生的tracked天气桥已恢复源码原样。
- 独立只读审查通过，没有阻塞问题。

[修复前](regression-before.txt) · [修复后](regression-after.txt) · [相关检查](related-tests.txt) · [包完整性](package-integrity.json) · [包内接线](packaged-refresh-result.json) · [更新后数据](live-update-data-preserved.json) · [保护核验](final-protection-safe.json)。

## 更新与恢复

完整复制新App、验签、原位切换后启动，没有只补ASAR。旧开发App、本轮dist重复App与隔离QA资料已原生移入废纸篓，未清空，当前只登记output一份；`generated-duplicates-trash.json`保存系统回收位置。用户资料不在回收范围，后续自然新增记录／偏好不回滚。

`repackage-tested-native.cjs`显式指定已签喝水App为原生组件来源；`verify-packaged-refresh.cjs`只检查最终包的合成额度流程，不读真实凭据或发送模型消息。原始before/data文件仅保留哈希和计数，没有保存完整喝水账本或账号内容。
