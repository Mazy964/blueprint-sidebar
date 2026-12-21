# P7·Z2 查：卡片观感加强 code review（p8-cardskin2-review）

- 审查对象：p8/cardskin2 分支 diff（基线 fc3e0de → HEAD c609002，t129 实现 + t128 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；设计两处实测修正见 §1）

## 0. 结论一页

t129 实现正确：viewer-cardskin.js v2（window.BpvCardSkin.version=2）——圆角 16（bhead/bfoot 15）、
`.nbrick/.ngbrick::before` 卡影层（pointer-events:none）全状态、hover 只加深 ::before（无 transform）、
`body .bpc` 补 --st-ask-rail/--st-stop-rail + 补回 ncompact o-ask/o-stop 环。不破交互/状态、无泄漏。diff 仅 2 文件 +109−15。

## 1. 对设计的实测修正（两处，均正确）

1. design §2.3 裸 `.bpc {--st-…}`（0-1-0）在真 canvas.css `@scope(.bpc) :scope`（0-1-0 + proximity）下输 → 实现提 `body .bpc`（0-1-1）才盖住（Chrome 实测 warn #E9A100 / error #D64535）。正确。
2. design §1 根因「--st-ask-rail 未定义→色值 invalid→none」不确（canvas 有 #F2601C 默认）；环不可见真因是 canvas 两道 box-shadow:none（`.bpc .ncompact:is(.o-ask,.o-stop)` 0-3-0 与 `.bpc .bpc-stage>.ncompact.ntree:not(...)` 0-5-0）。
   实现增 `body .bpc .bpc-stage > .ncompact.o-ask/.o-stop:not(.sel,.is-marked,.bpc-lift,.o-gone,.is-add-origin,.is-add-ghost,.o-dead)`（0-5-1）补回两态环，被排除修饰态按 canvas 原语义。Chrome 实测 nask/nstop ring、idle none、mark/lift/ghost 原影保留。正确。
   两处均按设计意图（Z3 语义恢复）达成，建议后续设计注记更正 §1 根因与 §2.3 选择器。

## 2. 覆盖 / 不破交互 / 状态

- 圆角 16 硬编码（design §2.1 明确，对齐 kpiTile；无 16px token，硬编码合理）；bhead/bfoot 15px 配套防 nroot 方角穿帮。
- ::before 卡影层：content''/absolute/inset0/border-radius inherit/box-shadow card/pointer-events none——独立于砖自身 box-shadow，状态类 ring/none 碰不到 → 全状态有卡影且不与环抢；
  pointer-events:none 命中穿透到砖；无 overflow:hidden → .xtag(top:-9) 不被切；.nknot 是 #stage 兄弟无关。
- hover：`::before`→var(--at-shadow-hover, 16px36px-12px fallback) 加深，**无 transform**（不破 drag 用 transform 定位/连线）。
- 状态语义：o-ask/o-stop 环恢复 + 卡影同现；o-idle 仍无环(none)但有卡影；.ngbrick 自身 box-shadow none（v1）但有 ::before 卡影（design §2.2 显式含 ngbrick）；:not 排除 sel/marked/lift/gone/add-origin/add-ghost/dead 保持原语义。

## 3. 深浅主题 / 无泄漏

- 主题：卡影 --at-shadow-card、环 --dsw-alias-state-warn/error-primary、hover --at-shadow-hover 均主题感知（body 两套镜像）；不改 --skin-*/background（W 的 surface）。
- 无泄漏：纯 CSS 注入，1 style（id 幂等）+ window.BpvCardSkin 幂等；零 fetch/timer/Observer/EventSource/WebSocket/innerHTML/addEventListener；createElement1/textContent1。

## 4. 非阻断标注（非 findings）

1. --at-shadow-hover 若 viewer 未定义则用长 fallback（design §2.4 已给）；若 p7/glass Y 定义则用其值，无冲突。
2. 圆角 16 非主题 token（--at-radius-md=12/--at-radius-card=15 均不符 16），硬编码对齐 kpiTile；后续如需主题化可加 --at-radius-16 token。

## 5. 验证命令

- node --check assets/viewer-cardskin.js → exit 0
- git diff fc3e0de..HEAD --stat → 2 files（viewer-cardskin.js +16−15 / p8-cardskin2-design.md +93；viewer.html 未动）
- git diff c609002^ c609002 --check → exit 0（无空白告警；t126 尾随空白已在 f1c6e9f 清）
- git status --porcelain → 干净
