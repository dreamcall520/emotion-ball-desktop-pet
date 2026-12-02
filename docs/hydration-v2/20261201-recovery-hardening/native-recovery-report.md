# 原生组件刷新请求补偿

仅修改 `native-widget-sync.js`、`native-widget-reload.js` 与对应两份测试。主进程接线、最终打包和实际App检查由主线程处理；本分工未改Swift、注册、系统状态或个人资料。

## 已复现问题

发布桥写入成功后，原逻辑先确认输入指纹，再调用原生刷新回调。若回调失败，仅记录`PUBLISHED_CALLBACK`；即使原生模块随后恢复，输入没有变化的后续刷新也不会再次提交刷新请求。纯临时合成profile、假child和假native模块复现：发布1次、刷新尝试1次且失败；模块恢复后两次`refresh()`仍为发布1次／尝试1次／成功0次。临时目录已清理，没有读取个人账本。

这是一处应用内故障恢复缺口，不是外屏消失或壁纸材质问题的已确诊根因。

## 实现与API

```js
const reloader = createNativeWidgetReloader({ load }); // load可省略，默认加载现有原生模块
reloader.queue(report); // 合并有效报告的changed:true kind，返回待处理数量
reloader.flush();       // 同步尝试一次待处理集合；空集合返回0

createNativeWidgetSync({
  onPublished: report => reloader.queue(report),
  onRefreshed: () => reloader.flush()
});
```

- `queue`只合并原支持的kind，报告失败、字段非布尔true或未变化不会产生新请求，也不会丢弃已有待处理项。
- `flush`每次最多调用原生模块一次。只有返回的安全整数严格等于提交kind数量才清除；模块抛错或返回非法数量均保留工作，并抛固定`WIDGET_RELOAD_UNAVAILABLE`，不透传原始错误内容。
- 刷新期间新排队的报告留到下次；递归调用不会产生第二次原生请求。
- 同步器一次drain结束、且尚未dispose时调用`onRefreshed`一次，使用固定错误码`REFRESH_CALLBACK`。不等待hook返回的Promise，异步拒绝也通过固定元数据处理。
- 原发布指纹确认与`onPublished`契约保留。失败补偿只重试刷新请求，不重新写helper，不新增timer或轮询；沿用既有刷新／轮询入口。旧`reloadNativeWidgetChanges`函数保留原行为。
- API成功只证明原生刷新请求已提交，不代表系统已绘制或外屏已恢复。

## 验证

新增8项回归先在原版验证：**1通过／7失败**，见`native-regression-before.txt`；失败包括缺少待刷新队列、缺少完成hook。实现后既有与新增测试共**28项全部通过**，见`native-checks-after.txt`。

覆盖：失败后同输入补偿且helper只发布一次、跨报告kind合并、持久失败每轮最多一次、成功后不重复、非法原生返回、刷新中新报告保留、dispose不触发hook、异步hook不阻塞及错误文本不泄露。`git diff --check`通过。

复跑：

```sh
node_modules/.hydration-tools/node --test desktop-pet/tests/native-widget-sync.test.js desktop-pet/tests/native-widget-reload.test.js
```
