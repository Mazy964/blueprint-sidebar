# P7 Wave7·Z2 卡片观感加强 运行验（2026-12-22）

合并 8b0d32a（merge p8/cardskin2）+ 部署。

## 实测
- `BpvCardSkin.version=2`；6 砖 **borderRadius 16px** ✓
- `::before` content '' · pointer-events none · box-shadow = card 色 ✓（全状态）
- o-ask 环：**N1/N4 恢复**（box-shadow color(srgb …) 0.22 → 3px ring）
- o-idle（N2/N3/N5）none（预期）；o-stop N0 是 **is-marked** → 被 :not(...is-marked...) 排除 = 设计保留 canvas 原语义（无环）
- 截图 crop：16px 圆角 + 卡影 + ask 环

## 运行期补丁（关键）
- 写手的环恢复规则用 `body .bpc .bpc-stage > .ncompact.o-ask/.o-stop`，**真 viewer 的 DOM 里是 `#stage`（无 .bpc-stage class）** → closest('.bpc-stage')=null → 规则不匹配 → 环仍 none（其 Chrome harness DOM 有 .bpc-stage）。
- 补：三处 `.bpc-stage` 选择器 → `#stage` → 重载后 N1/N4 环恢复 ✓。
- 教训：harness DOM 需用真 viewer 的 #stage 结构。