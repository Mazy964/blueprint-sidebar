# P7 Wave7 卡片皮肤 运行验（2026-12-22）

合并 b7b4093 +(clean f1c6e9f)；部署 viewer v39 + viewer-cardskin.js。

## 结果（PASS 但观感变化有限）
- `BpvCardSkin` object、style#bpv-cardskin-style 在；**6/6 砖 borderRadius 12px**（修前 0px）
- 砖状态（当前）：N1 o-ask is-confirm · N4 o-ask · N0 o-stop · N2/N3/N5 o-idle → 这些状态的 box-shadow 为 none
  - 规则 `.bpc .ncompact:is(.o-ask,.o-stop) => 0 0 0 3px color-mix(...,var(--st-ask-rail),…)` 匹配（0-3-0 赢 cardskin）但 **--st-ask-rail 未定义 → 色值无效 → none（cardskin 前就如此）**
  - 因此卡影 `--at-shadow-card` 目前没有一砖看得到（状态说了算）；可见变化 = 圆角 12px
- 对比 agent-teams：kpiTile radius 16px · shadow-sm/card · hover shadow-hover

## 下一步建议（Z2 加强）
- 圆角 12→16（对齐 kpiTile）
- 让卡影在所有状态都可见：用 ::before/pseudo 或 filter: drop-shadow（不与状态 box-shadow 抢）
- 修 --st-ask-rail/--st-stop-rail 未定义（状态环既有失效）
- hover: shadow-hover + 轻微 lift；border 柔和化