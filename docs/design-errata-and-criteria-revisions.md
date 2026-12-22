# 设计档 errata + 判据修订（实测推翻点汇总）

- 收尾人：reviewer-ds；日期：2026-12-22；仓库 master（v41 之后）。
- 目的：把各波设计档里被实测推翻的点 + 判据修订落一页（引用已合文档/代码行号，不改代码）。
- 口径：每条 = 原判 → 实测 → 现文件/commit。

## 1. V5 headerfit 断点判据修订

- 原判：「641+ 不改」（t96 以 609 宽定断点 640，641–1100 的挤压/重叠记 v37 既有、不在 V5 必过线）。
- 实测：846 宽 reload 后 `BpvHeaderFit.active()=false` → header 高 81px、#viewport top 仍 37px → overlap 44px，**14 控件 12 个被遮**；sw==cw 只证不横向溢出、不证纵向遮挡。
- 修：`assets/viewer-headerfit.js` 3 处 640→1100（MAX_WIDTH / MQ / CSS @media），846 及 641–1100 都进紧凑 wrap + #viewport top 跟 --bpv-hf-top。
- 新判据：**≤1100 紧凑 wrap + vtop 跟**；**>1100 原样**。修后 846：`{active:true, hh:35, vtop:36, overlap:-1, hidden:0}`。
- 现文件：docs/p6-headerfit-breakpoint-fix.md；commit 5e686ae（fix(headerfit) 断点 640→1100）。

## 2. cardskin2 两处实测修正

- 原判（design §1）：「--st-ask-rail 未定义 → 色值 invalid → box-shadow none」致 o-ask/o-stop 环不可见。
- 实测：canvas 有 `--st-ask-rail:#F2601C` 默认（非未定义）；环不可见真因是 canvas 两道 `box-shadow:none`（`.bpc .ncompact:is(.o-ask,.o-stop)` 0-3-0 与 `.bpc .bpc-stage>.ncompact.ntree:not(...)` 0-5-0）压掉。
- 原判（design §2.3）：裸 `.bpc {--st-…}`（0-1-0）。
- 实测：裸 .bpc 输给 canvas.css `@scope(.bpc) :scope`（0-1-0 + proximity）→ 需 `body .bpc`（0-1-1）才盖住（Chrome 实测 warn #E9A100 / error #D64535）。
- 实现：增 `body .bpc .bpc-stage > .ncompact.o-ask/.o-stop:not(…)`（0-5-1）补回两态环；`body .bpc` 补 --st-ask-rail/--st-stop-rail。
- 现文件：docs/p8-cardskin2-review.md §1；commit c609002（p8/cardskin2 HEAD）。

## 3. daglook 特异度笔误

- 原判（design §3.4）：`:where(#stage) .nbrick/.ngbrick { background/border }` 低特异度「不抢状态语义」。
- 实测：`:where()` 零特异度 → `:where(#stage) .nbrick` 仅 0-1-0，被 canvas `@scope(.bpc)` 规则（proximity + 0-1-0+）压住，卡面/hover 色不生效。
- 修：需 `body .bpc` 前缀（0-1-1+）提特异度。
- 现文件：docs/p9-daglook-design.md §3.4（:63-64）。

## 4. wirestate 触发假设补漏

- 原判（design §3）：「m.render() 每次换 #wires 子节点」→ 只 observe #wires childList 即可。
- 实测：canvas client.js:62901 仅 `线 !== 上回线` 才 innerHTML 换 wires；状态 在做→交了 的 ESTYLE 都是 live → 线串不变 → #wires childList 收不到（留旧色）。
- 修：同一 MutationObserver 兼 observe(#stage, {childList,subtree,attributes,attributeFilter:['class']}) 捕砖 class o-<态> 变化；queueMicrotask 合并；无 MO 退 document click。
- 现文件：docs/p10-wirestate-review.md §3；commit 86cfef7（p10/wirestate HEAD）。

## 5. cardbuttons bhead 高度更正

- 原判（t140）：.bhead height:24（自设）。
- 实测：真 canvas 的 `.bpc .ncompact.ndock>.bhead` 有 height:41;min-height:41;grid-template-rows:17px minmax(0,1fr)，t140 的 24 被 min-height41 压住（computed=41 非 24）；仅加 flex 会 rows17/23 使 tools/actions 叠 3px。
- 修（F2，t148）：`ndock > .bhead { height:48px; min-height:48px; grid-template-rows:24px 24px }`（两行各 24 容纳 22/24 钮）；非 ndock 通用 .bhead 保持 24。
- 实测：bhead=48、tools/actions 同排、无交叠无裁切。
- 现文件：docs/p10-cardbuttons2-review.md §2；commit d035f96（fix(cardbuttons)）。

## 6. dagpolish 不可行项 → 改法

- 原判（Wave9 G 可做项）：左 3.5px 状态色条 / `.o-*::after` content 状态词 / 纯 CSS legend。
- 实测：① .rail 已是状态色左条（`.s-<state> .rail bg=--st-<state>-rail`，viewer ncompact 实际宽 24），不叠 3.5px；② `.nbrick::before` 被 cardskin 卡影占、`::after` 被 canvas `.ncompact.ndock.sel::after` 选中框占，动态词已有 .node-tree-status / 等 N0 / 待确认；③ legend 需 DOM（纯 CSS 不可）。
- 改法：① 不做 3.5px 条；② 给既有 `.node-tree-status` 上 pill 皮（tone done/run/ask+wait/stop）；③ legend 用小 JS 造 #bpv-dag-legend 三 pill 插 #bpv-hero-grid 末行（hero 缺 → #viewport>.bpc is-floating）。
- 现文件：docs/p10-dagpolish-design.md；commit d07c0d1（merge p10/dagpolish）。

## 7. daglook「CSS-only 不能状态上色」→ Wave9 E 已 JS 实现

- 原判（Wave8 daglook 时点）：「连线状态色 CSS-only 不可行，如实列缺」（docs/p10-dagpolish-verify 之前的运行时验）。
- 实测/实现：Wave9 E（p10/wirestate）用 JS 读 getTree 节点状态 → 给 `#wires path[data-canvas-wire][data-from]` 打 `data-bpv-wire-state` 属性 → CSS 属性选择器（1-2-1）盖过内联 stroke 表现属性。状态映射：交了→completed / 在做→running / 等你→paused / 等节点+没开始→waiting / 停了→failed。
- 现文件：docs/p10-wirestate-review.md；commit 86cfef7。

## 8. 其余 review 标 LOW / 非阻断项（简述）

- 尾随空白：t126 的尾随空白已在 f1c6e9f 清（见 docs/p8-cardskin2-review.md §5）。
- cardskin2：--at-shadow-hover 若 viewer 未定义用长 fallback（Y 玻璃定义则用其值，无冲突）；圆角 16 硬编码对齐 kpiTile（无 16px token，合理）。
- wirestate：completed/failed 的 `animation:none` 略冗余（防御无害）；#stage class 观察面较广但 queueMicrotask 去抖 + 同值不写，性能可接受。
- cardbuttons2：ndock bhead 41→48（+7px）可能致线锚/相邻砖 7px 微错位（writer 已如实说明，建议真 canvas 验一眼）。

## 附：修订出处一览

| 项 | 设计/判据档 | 实测修正档 | commit |
|---|---|---|---|
| 1 headerfit 断点 | t96 设计（640） | p6-headerfit-breakpoint-fix.md | 5e686ae |
| 2 cardskin2 | p8-cardskin2-design §1/§2.3 | p8-cardskin2-review.md | c609002 |
| 3 daglook 特异度 | p9-daglook-design §3.4 | （review 内注记） | fec30e3（merge daglook） |
| 4 wirestate 触发 | p10-wirestate-design §3 | p10-wirestate-review.md §3 | 86cfef7 |
| 5 cardbuttons bhead | t140 24 | p10-cardbuttons2-review.md §2 | d035f96 |
| 6 dagpolish | p10-dagpolish-design（可做项） | p10-dagpolish-design.md（改法） | d07c0d1 |
| 7 连线状态色 | Wave8「CSS-only 不可行」 | p10-wirestate-review.md（data-bpv-wire-state） | 86cfef7 |
| 8 尾随空白 | t126 | p8-cardskin2-review §5 | f1c6e9f |
