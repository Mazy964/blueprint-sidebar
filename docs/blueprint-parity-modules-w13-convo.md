# Wave 13 · 对话/介入阅读面 M1（viewer-convo.js）+ Esc 边界 + 文档收官

按 K3 的清单（docs/k3-escux-discussion.md §4.2）：

## P0 · viewer-convo.js（M1 最小）
- 数据：GET /studio/api/history?session=<id>&要=对话（studio index.js:5288；:3401-3440 轻量载荷 + 页/首屏）。同仓先例：viewer-ops2.js:155 / viewer-switcher.js:80
- 入口：砖/带双击 或「看对话」入口（**不动单击=进 DSH 对话** 的既有语义）
- 渲染：只读连续正文 + 轮尾；「等你回答」金纸条标出；砍过程组/材料/阶段线（M2+）
- 介入不做 → 仍走 对节点说/对总管说 + openSession
- 会话刚开无流 → 服务端回 note（index.js:3417-3418）如实显示

## P1 · Esc 边界
- D1 落文档（README / errata / p5-escstop 系列）：Esc 仅对 viewer 可见时 highlight 选中有效
- D2 可选：viewer-escstop.js 选中节点() 候选 0 时回退 BpvNav.state().session→唯一匹配会话节点（保持 可停()+歧义不拦 两闸）

## P1 · 真机回归清单（31 模块）
## P2 · blueprint-feature-parity.md 标 supersede

## v43 挂载
- 删 v42 死挂载 viewer-coreflowinfo.js；加 viewer-convo.js (viewer.html:132)