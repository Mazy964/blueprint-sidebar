# P3·K 方向切换 code review（viewer-direction.js + BpvHost 重排接线）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p3/direction（基线 43b8598，commit 732b6bf）。
- 对象：assets/viewer-direction.js（142 行）+ viewer.html BpvHost 重排接线（+6/-2 行）+ 对照 docs/p3-direction-design.md、上游 canvas client.js（:1693/:2127/:6162-6168/:8183-8189）。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。排台树包装安全、规格字段完整、localStorage 兜底、重排触发可靠、架构红线零越界。

## 1. 排台树包装安全

| 审查点 | 实现 | 证据 | 判定 |
|---|---|---|---|
| 不改原函数语义 | 包 = function(vis,尺,规格,连线们){ 规=Object.assign({},副本,规格||{},{方向}); return 原排台树(vis,尺,规,连线们); }（:49-53）——同签名透传 4 参 | client.js:2069 排台树(vis,尺,规格,连线们) | ✅ |
| 不丢连线们 | 第 4 参 连线们 原样透传（:52） | viewer.html:493 排布闭包传 currentTree.连线们 | ✅ |
| 规格字段完整 | 副本 8 字段逐字 = client.js:1693 台树规格（列缝28/行缝28/层距56/根缝56/顶80/左40/加号边18/加号缝5，:26）；Object.assign 先副本再 规格 覆盖再 方向 恒末位 | client.js:2127 排节点树解构 {顶,左,加号边,加号缝} 无兜底——空规格会 NaN，副本补齐 | ✅ |
| 方向恒末位 | {方向:方向} 最后参数（:51），模块永远说了算；方向为模块级 var，闭包活读（切() 后下次 render 用新值） | :28/:51/:120 | ✅ |
| 防重复包装 | 包.__bpvDirection 标记（:47/:54） | — | ✅ |
| 缺席不抛 | __BpView.排台树 不在 → 警+return false（:46） | — | ✅ |

## 2. localStorage 兜底

- 读方向（:34-37）：getItem(键) === 横 ? 横 : 竖，严格横；null/坏值/异常一律竖，try/catch。✅
- 记方向（:39-41）：setItem(键, d===横?横:竖)，写失败静默（会话内方向仍生效）。✅
- 键 = blueprint.canvas.direction（client.js:6163 同款）。✅

## 3. 重排触发可靠性

- viewer.html BpvHost.重排 = if(mirror){ mirror.render(); requestAnimationFrame(fit); } + try/catch（:1726-1728）。
- mirror.render() 重走 排布→__BpView.排台树（已被包注入新方向），绕过 renderTree 签名短路（viewer.html:521-527 只挡 loadTree/SSE/轮询三条内容路径）；rAF(fit) 下一帧取景适配新纵横比。✅
- 模块 重排()（:110-117）调 BpvHost.重排，缺席只警不抛（方向已记，待下次载树生效）。✅
- 时序：canvas.js 是 body 阻塞脚本（viewer.html:418），先于 head 的 defer 模块（viewer-direction.js:111）执行 ⇒ 装排台树 时 __BpView.排台树 必已就绪；BpvHost 由内联主脚本（body 末尾）先于 defer 就绪。✅

## 4. 架构红线

- 零 setInterval/setTimeout/EventSource/MutationObserver（grep 零命中；rAF 仅在 viewer.html BpvHost.重排，一次性帧回调）。✅
- DOMContentLoaded 监听 {once:true}（:140）一次性，无泄漏。✅
- XSS：全 textContent（:86）；svg 走 createElementNS+setAttribute（:61-73），无 innerHTML。✅
- 幂等（:20 window.BpvDirection 守卫）、顶层零裸语句、容错告警不抛。✅
- 破坏面最小：viewer.html 仅 BpvHost 增 重排 一行（+6/-2 含注释），无其它改动；diff 仅 3 文件（模块+设计+viewer.html）。✅

## 5. 验证证据

- node --check assets/viewer-direction.js → exit 0；viewer.html 两段内联脚本提取后 node --check → exit 0 ×2。
- 台树规格 8 字段逐字对照 client.js:1693 一致（无方向字段，方向单独注入）。
- 禁型 grep（setInterval/setTimeout/EventSource/MutationObserver/innerHTML/insertAdjacentHTML/document.write）→ 零命中。
