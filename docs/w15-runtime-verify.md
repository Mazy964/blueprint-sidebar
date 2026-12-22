# W15 运行验 — haskn 砖（N1/N5）band 后 .nknot 的 rail/node-status-mark 左下圆角

合并 1d039f5（merge p15/cardradius2）；部署 viewer-cardskin.js（hash same）；push。reload iframe → 查看团队 → UIA 选 Blueprint tab。

## computed（真 viewer）
- N1(haskn): r 15px · node-status-mark `0px 0px 0px 14px`（原 0px）· nknot `0px 14px 14px 0px`
- N5(haskn): 同上
- N4(无 knot): `0px 0px 0px 14px` 保持

## 截图
- 放大 crop 目检：N1 橙 rail 左下圆、N5 灰 rail 左下圆 → 「圆角套方角」在 N1/N5 消失

## 备注
- t183/t184 非阻断：`:has(+ .nknot)` 只认紧邻 nknot；band+nsubs+nknot 等组合未泛化（当前 队员 表空 → nsubs 不会出现）→ K3 cardvariants 在查全模板变体并给统一方案（待回）