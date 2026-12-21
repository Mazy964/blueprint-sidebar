# P8 Wave8 DAG 风 运行验（2026-12-22）

合并 fec30e3（merge p9/daglook）+ 部署 viewer v40 + viewer-daglook.js。

## 实测 PASS
- `BpvDagLook.version=1`；n=6
- `.bpc::before` 点阵：computed backgroundImage = radial-gradient(…)（label-tertiary），backgroundSize `18px 18px, 100% 100%` ✓
- 砖 bg = color(srgb 0.140…)（surface-strong）· borderRadius 16px ✓ · ask 环保留
- 截图 crop：深色画布上 18px 点阵网格 + 卡片 16px 圆角/ 琥珀环 / hover 提亮
- wireW null：当前树无连线（N1 已归位根，没有依赖边）→ 连线 2px round 已由 t134/135 静态确认

## 如实缺（design §6，CSS-only 做不到）
- 连线按源节点状态上色（path 只有 data-from/to + data-tint=edge 类型；无 data-state；:has 不能跨 SVG/div）→ 只能统一 2px round
- 左 3.5px 语义色条（.rail 已是等价物 + ::before 被 cardskin 卡影占）
- 状态 pill / legend（要改 DOM 才行）
- hover translateY（drag 用 transform → 不做）