# P8·D 查：DAG 风 code review（p9-daglook-review）

- 审查对象：p9/daglook 分支 diff（基线 f78747f=v40 → HEAD e190e5d，t133 实现 + t132 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；设计 §3.4 特异度笔误已正确修正见 §1）

## 0. 结论一页

t133 实现正确：纯新增 assets/viewer-daglook.js（29 行，window.BpvDagLook v1）注入 style#bpv-daglook-style 三段：
① .bpc::before 点阵叠层（pointer-events none，透明末端透出 W 的 --skin-surface）；② #wires path[data-canvas-wire] 统一 2px 圆头；
③ body :where(#stage) .nbrick/.ngbrick bg surface-strong + hover border 提亮（无 transform）。特异度/冲突/状态语义/无泄漏全过。diff 仅 2 文件 +140。

## 1. 设计 §3.4 特异度笔误的修正——正确

- design §3.4 用 `:where(#stage) .nbrick`（0-1-0）改砖 background，但 canvas `@scope(.bpc)` 的 `.nbrick{background:var(--surface)}` 同权重，
  @scope proximity 让 canvas 赢 → 背景仍白（Chrome 实测）。实现加 body 前缀 → `body :where(#stage) .nbrick`（0-1-1）：压过基类、仍低于状态类（0-2-0）；
  hover 用 `body :where(#stage) .nbrick:hover`（0-2-1）才压过状态边（0-2-0）提亮。与 t130（cardskin2）同手法，Chrome 实测 run/ask/stop bg=surface-strong、o-idle 保持 idle-paper、hover border 提亮且 transform none。正确。

## 2. 三段覆盖 / 特异度 / 冲突

- ① 点阵：.bpc::before 独立层（不覆盖 W 的 .bpc background）；radial 1px/18px + linear 180° accent-soft 52%→transparent + inset 7%；pointer-events none 不挡点击；
  与 cardskin 的 .nbrick::before 卡影、W 的 --skin-surface 无冲突（不同元素/不同伪元素）。
- ② 连线：`#wires path[data-canvas-wire]`（1-1-1）压过 SVG 表现属性 stroke-width 内联 1.5；只碰 data-canvas-wire（cross/keep 不误伤，t133 实测 cross 1.5、keep 1.25 未变）；不改色（保持 --edge-live/--skin-wire 中性）。
- ③ 卡片：surface-strong（0-1-1）只换砖中性底，状态纸 .band.s-* 与 .o-idle 的 idle-paper（0-2-0）仍赢；hover border 提亮（0-2-1）压状态边但仅 hover 瞬态、离焦还原状态边；
  不碰 radius/box-shadow/::before 卡影（cardskin v2）/--skin-*（W）。

## 3. 状态语义 / 交互 / 无泄漏

- 状态语义：状态边线（.o-* border）非 hover 不变；o-ask/o-stop 环（cardskin v2）保留；.rail 20px 状态条不动；左色条/pill/legend 按设计 §6 如实列缺（CSS-only 不可行）。
- 交互：无 transform/overflow/z-index 变更；.bpc::before pointer-events none；拖/点/选/折叠/hero/headerfit 不破（design §4 冲突表已列）。
- 无泄漏：纯 CSS 注入、幂等（window.BpvDagLook + style id）、零 fetch/timer/Observer/EventSource/WebSocket/innerHTML/addEventListener；createElement1/textContent1。

## 4. 非阻断标注（非 findings）

1. `#wires path[data-canvas-wire][data-vertical]` 与基规则同值（stroke-width:2）冗余，但 design §3.3 原文即含两条，照抄无碍。
2. 按源节点状态上色连线、左色条、pill/legend 均 CSS-only 不可行，design §6 已如实列缺（非本实现缺陷）。

## 5. 验证命令

- node --check assets/viewer-daglook.js → exit 0
- git diff f78747f..HEAD --stat → 2 files（viewer-daglook.js +29 / p9-daglook-design.md +111；viewer.html 未动）
- git diff e190e5d^ e190e5d --check → exit 0（无空白告警）
- git status --porcelain → 干净
