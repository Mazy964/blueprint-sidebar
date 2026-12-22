# P9 Wave9 DAG 风补完 运行验（2026-12-22）

合并 5fc7170(E wirestate) → c211791(F cardbuttons) → d07c0d1(G dagpolish)；部署 3 assets + viewer v41。

## E 连线状态色 PASS
- 挪 N1→N0（N0 状态 停了）→ 1 条 wire：`data-bpv-wire-state=failed`，stroke rgb(242,90,90) 2px 实线
- 挪 N4→N1（源 N1 状态 等你）→ `paused`，rgb(245,158,11) 2px dash 4px 4px
- 还原：N4 回根序0 · N1 回根序1 → roots N4:0 N1:1 N2:2 N3:3 N5:4 N0:5 · wires 0

## G 状态 pill + legend PASS
- `.node-tree-status` borderRadius 999px ✓（pill 皮）
- #bpv-hero-grid 末行 `DIV.bpv-dag-legend` 文本「已完成 / 执行中 / 等待依赖」✓

## F 卡片按钮：样式生效但 layout 坏了 → F2 已派 (t148–t150)
- computed width 22px height 22px（rect 16 是画布 fit zoom ~0.73 缩放）；radius 7px；bg surface-strong ✓
- ⚠ **竖排**：我们的 `display:grid` 让按钮 block-level；`.bhead` 是 grid `minmax(0,1fr) auto`，第二列只有 46px（canvas.css 的 node-tools 规则 32 条全是 .bpc-stage 不匹配）→ 3 个钮竖向堆叠（514,242/258/274）。`node-actions`(mark/toggle) display flex 仍横排。
- F2：`.nbrick .node-tools{display:flex;flex-wrap:nowrap;gap:4px}` → auto 列按内容宽；测 .bhead/不重叠。