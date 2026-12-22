# P10·G DAG 风剩余对齐设计（status pill / 左语义条 / legend / hover）

- 日期 2026-12-22；设计人 writer-ds3（t138，attempt 1）；分支 `p10/dagpolish`（worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p10-dagpolish`），基线 master `4dded71`（v41）。
- 上游依据：`docs/blueprint-parity-modules-w9-dagcomplete.md:15`（G 模块：剩余可做项 = 状态 pill / 左 3.5px 语义色条 / legend / hover lift；「设计先取证哪些可行」）；`docs/p9-daglook-design.md:96-102`（Wave8 `6` 列缺四条）；`blueprint-parity-modules-w9-dagcomplete.md:21-22`（只换肤/加属性，不破点击拖拽/选中/折叠/hero/headerfit/点阵）。
- 参考（clone）：`C:/M_Date/ForFun/dsh-agent-teams-ref` @ `1a75e07`：`ActivityPanel.module.css:938-976`（dagLegendPill）、`:1090-1186`（dagNode + 左条 + hover/selected）、`:1294-1318`（dagStatusPill）；`ActivityPanel.tsx:465-482,587-590`；`locales.ts:367-369`（已完成 / 执行中 / 等待依赖）。
- 范围：**只写本文档**。写任务只新增 `assets/viewer-dagpolish.js`（v41 挂载点 `viewer.html:130` 已备，defer，404 静默）；**零共享改动**（不改 viewer.html / 既有 daglook / cardskin / W / Y）。
- 实测基准（真 canvas 包，本机）`C:/Users/Ma Ziyu/.dsh/profiles/desktop/node_modules/@wbohui123/blueprint-canvas/client.js`（第 1281 行是内嵌 canvas CSS 的一整个 string；下文「canvas CSS」即此）。viewer 的 DOM 是 `#stage`（`viewer.html:333-335`），**不是** `.bpc-stage`——cardskin2 的运行验已付出代价（`docs/p8-cardskin2-runtime-verify.md:12-14`）。这是本轮选择器的第一铁律。

## 0. 一页裁决（可行 / 不可行 / 定案）

| 项 | 判定 | v1 定案（具体） |
|---|---|---|
| ① 左 3.5px 语义色条 | **CSS 可行，但零收益 + 伪元素已占用 → 不做** | 我方 `.rail` **已经是状态色左条**：`.s-<state> .rail { background: var(--st-<state>-rail) }`；viewer 的 ncompact 下实际宽 **24px**（不是旧文档口语的 20，见 `1.1`）。不叠 `::after` 条、不改宽度/颜色。 |
| ② 状态 pill（拟 `.o-*::after { content: '…' }`） | **可写，但不采纳**（撞选中环 + 无法表达动态状态词 + 需绝对定位压内容） | **改用现成的 `.node-tree-status` 文本加 pill 皮**（CSS-only，零 DOM 新增）：`border-radius:999px; padding:0 7px; border:1px solid pill-*; background:pill-*; font-size:10px; line-height:16px`。文本不动（`等你回应 / 待确认 / 等 N0 / 在做 / 交了 / 已停止` 本来就有）。 |
| ③ legend | **纯 CSS 不可行（需新 DOM）→ 小 JS 可行** | JS 造 3 个 pill（已完成 / 执行中 / 等待依赖）插到 `#bpv-hero-grid` 的末行（`grid-column:1/-1`，右对齐）；若 hero 不在退 `#viewport > .bpc` 右上浮（`is-floating`）。颜色用 `--at-pill-*` + 点子用 `--st-*-rail` fallback。 |
| ④ hover `translateY(-2px)` | **可行，但必须 guard 拖拽** | `body .bpc #stage > .nbrick:hover:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) { transform: translateY(-2px) }`；非拖拽态 `transition: transform 150ms var(--at-ease)`；reduced-motion 归零。只做真节点 `.nbrick`，不做镜像 `.ngbrick`。 |

- 交付：**仅 `assets/viewer-dagpolish.js`**（加上本档），新窗口 `window.BpvDagPolish = {version:1, …}`、唯一 `<style id="bpv-dagpolish-style">`；挂载 `viewer.html:130` 已在 v41；无 BpvHost 依赖、无网络、无定时器、无 observer/监听。
- 未做/不动：不改 W 的 canvas 背景/点阵/连线/卡片底色/圆角/ring；不改 F（按钮换肤）、E（连线状态色）；不碰前一轮已列的 dagNode 中性边/15px 圆角/selected ring；只做以上 ①–④ 的定案。

## 1. 取证

### 1.1 状态类、状态词、.rail 到底是什么

- 节点状态（树字段 `getTree().nodes[].状态`）六词：`没开始 / 在做 / 等你 / 等节点 / 停了 / 交了`；状态带 → 内部 8 态 `idle / run / wait / ask / stop / done / dead / gone`（canvas:166-170；viewer 的 `状态带`，`p7-hero-design.md:37`）。
- 砖外层：`砖.className = 'nbrick o-' + 态 + …`（canvas:796）→ 可写 `.nbrick.o-done` 等；每条带：`<div class="band s-<st>">`（canvas:874）；其中第一个 cell 就是 `<div class="cell rail node-status-mark">`（canvas:875；`用状态标 = 是台树 && 是树卡(n)`，canvas:860；viewer v32 已把 `排布=排台树` 接上，`viewer.html:507-519`，所以状态词/状态标都出，`blueprint-b2lite-verify-m3b.md:19-26`）。
- **rail 颜色跟状态**（canvas CSS）：
  `.s-idle .rail{background:var(--st-idle-rail)}` / `.s-run .rail{…--st-run-rail}` / `.s-wait` / `.s-ask` / `.s-stop` / `.s-done` / `.s-dead`（各 7 条）；`.s-gone .rail` 用 idle。
  默认 token（canvas 顶层，:16-22）：run `#8FDDBD`、done `#14A177`、wait `#E9A100`、idle `#B4B4B4`、ask `#F2601C`、stop `#D64535`、dead `#3C424A`。
  cardskin v2 只改 `--st-ask-rail` / `--st-stop-rail` 取 dsw warn/error（`viewer-cardskin.js:22`）；W 的 dark 皮肤只改 `--skin-st-*-paper/ink/line`，**不动 rail**（`viewer-canvasskin.js:42-47`）。→ 用 `--st-*-rail` 做 legend 点色，能跟我们 rail 真正对上。
- **实际宽 24px，不是 20**：base `.rail{width:20px}`（canvas CSS）；`.bpc .ncompact .rail{width:24px;flex:0 0 24px}`（viewer `节点样式:'顶栏右签'`，`viewer.html:470` → 所有砖都有 `ncompact`）。原本用来收窄到 20 的 `.bpc .bpc-stage>.ncompact.ntree{--status-spine-width:20px}` 因 **viewer 没有 `.bpc-stage` class** 不命中（`viewer.html:334` 只有 `<div id="stage">`；`viewer-cardskin.js` 的 v2 运行验同款教训，`p8-cardskin2-runtime-verify.md:12-14`）。同理 `node-status-mark` 的 `::before/::after` 全高延伸规则也只在 .bpc-stage 下——**别把这些 20px/全高规则当事实**。
- 状态词已经写在带内：`<span class="node-tree-status">`，来自 `节点状态词`（canvas:409-416）：`等你指令 / 在做 / 待回答 / 待确认 / 等你回应 / 等 {list} / 等待中 / 交了 / 停了 / 已停止`；也有 `总览状态` 兜底（canvas:398-401：待回答/已停止/正在运行/等待中/已完成/未启动/废掉）。位置：`.node-tree-detail` flex 行右侧（canvas:917、974）或 `.r1-two` 浮动右（canvas:913）。base 样式只有 `.bpc .node-tree-status{flex:none;margin-left:auto;color:var(--ink-2);white-space:nowrap;font:10px/15px var(--font-ui)}` + `.s-ask/.s-stop/.s-dead` 三色（canvas CSS）；**现在没有 pill 皮**。
- 选中/伪元素：viewer 的砖都同时带 `ncompact`（:470）与 `ndock`（`是dock = 顶栏右签 && !是Blueprint && (n.类型==='dock' || 是树卡(n))`，canvas:375、796-799）→ 选中时 canvas 用 `.bpc .ncompact.ndock.sel::after{content:"";position:absolute;inset:0;border:1px solid var(--selection-line)…}`（canvas CSS）画选中框。`.nbrick::before` 已被 cardskin v2 占为卡影层（`viewer-cardskin.js:22`，"::before" content ''）。
- state ≥ 3.5px：以上即「.rail 是等价物」的实证。查看「状态色 / 状态字」的另外两路：`o-*` 边线/外晕（canvas:214-227、cardskin v2 补回 ask/stop 环）、`node-tree-status` 状态词。

### 1.2 参考的具体值（ActivityPanel.module.css，摘）

- dagLegendPill（:938-976）：`display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:var(--at-radius-pill); border:1px solid var(--at-border-subtle); background:var(--at-surface-strong); font-size:11.5px; font-weight:600; color:var(--dsw-alias-label-secondary)`；点 `6×6 round`（默认 label-tertiary）；tone completed → success 边/底/字，running → business，waiting 走默认。
- dagNode（:1090-1107）：`border:1.5px solid var(--at-border-glass); border-radius:15px; background:var(--at-surface-strong); box-shadow:var(--at-shadow-sm); … transition … transform 150ms var(--at-ease)`。
- 左条（:1114-1142）：`::before content:''; position:absolute; left:0; top:10px; bottom:10px; width:3.5px; border-radius:0 4px 4px 0; background:…`；completed=success，running=business，blocked/claimed/stalled=warn，failed=error，默认 tertiary 42%。
- hover（:1172-1177）：`border-color:business; box-shadow:var(--at-shadow-hover); transform:translateY(-2px)`；selected：`border-color business + box-shadow 0 0 0 3px color-mix(business 16%) + shadow-hover`。
- dagStatusPill（:1294-1318）：`margin-left:auto; padding:1px 8px; border-radius:var(--at-radius-pill); border:1px solid var(--at-pill-muted-border); background:var(--at-pill-muted-bg); color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:620; line-height:16px; white-space:nowrap`；completed → success，failed → error。**它在 dagNodeHead 内是 in-flow**（TSX:569-590，注释 :1263 "Status pills … in-flow -> zero overlap!"）。
- legend 挂位（TSX:473-478）：`dagHeadRight`（DAG section `header` 右侧）里 3 个 span。→ 我们放在 hero（KPI 条，正在画布顶上）右下方一排，位置语义对齐。

### 1.3 我方现状与以前「缺」的原文

- Wave8 `6`（p9-daglook-design.md:96-102）已列：①连线上色不可行（E 本轮做）；②左3.5px 语义色条→.rail 等价+::before 被占；③中性玻璃边→保留状态边；④pill/legend→「需新增 DOM，纯 CSS 不可行」；⑤hover translateY→「drag 用 transform→不做」。
- 本轮允许「小 JS 造 DOM」（W9:15 明写「要 JS 造 DOM → 允许小 JS」）→ ③ 的「不可行」现在**有解**；④ 的「不可行」要复核——viewer-drag 的 transform 是**内联**且带 `.bpv-drag-lift` class（见 `2.4`），有可判的 guard。② 需要重新判：除了 ::after 冲突，还**已有文案文本**可 styling，比 content 更优。
- 载入位置：v41 挂载 `viewer.html:128 viewer-wirestate.js / :129 viewer-cardbuttons.js / :130 viewer-dagpolish.js`（都 defer、404 静默）。dagpolish **最后** → 同名选择器覆盖赢。前两模块若合并：E 的 attr 在 path，F 只碰按钮；均不碰 `node-tree-status` / `.bpv-dag-legend`（已检查现 master 无这两个名）。
- 载入时序：defer 先 hero(124) → dagpolish(130)；`viewer-hero.js` 末尾 `启动()` 是同步的（:261），建 `#bpv-hero-grid`（:111）；所以 dagpolish 的 IIFE 执行时 grid 已存在。hero `.bpv-hero-grid` = 4 列 grid（`viewer-hero.js:46`），≤640→2 列（:73），折叠时整块 grid display:none（:71）→ 我们的 legend 在 grid 内，**折叠自动隐藏**。
- hero 占位：`viewer-hero.js` 用 `ResizeObserver(根)` → `--bpv-hero-h`（:191-196, :243-248）；`#viewport top = hf-top + hero-h +16`（:45，`viewer.html` 相关）。插 legend 会把 hero 高度推高（约 +24-32px）—— ResizeObserver + 调用 `BpvHero.refresh()` 会立刻同步 → 不压画布。
- drag：`viewer-drag.js:254` 手势越过 3px 后才给砖加上 `.bpv-drag-lift`；`:268` 把内联 `style.transform = translate3d(…)` 写上去；`:186` / 清反馈把 class 与 inline transform 清空。canvas 自带的 `bpc-lift / bpc-shift / bpc-settle / bpc-make-room`（canvas:3794-3815）也配 inline transform（但只经 `.bpc-stage` 选择器，viewer 无此 class，不会出现；仍写进 guard 保险）。
- 全资产 grep：没有任何已合并模块写 `node-tree-status` / `bpv-dag-legend` / `bpv-dag-legend-pill` 的样式；没有 `.nbrick` 的 transition（除 canvas 的 `.bpc-stage>.nbrick` 不命中）。→ 我们的 pill/legend/hover 名与规则不撞。

## 2. 逐项判定与具体方案

### 2.1 ① 左 3.5px 语义色条 — **CSS 可行但无收益 / 不采用**

**取证**：`.rail` 是每条 `.band` 的第一个 cell（canvas:875，`<div class="cell rail node-status-mark">`）；`.s-<state> .rail` 规则把背景设为 `var(--st-<state>-rail)`（7 个状态都有），前景 glyph 也是状态的。viewer `顶栏右签` 下实际宽 24px（`1.1`）；并处在每条带的最左。它比 3.5px 条**更宽、更实、还能印状态 glyph**，是 Blueprint 的「磁块」语汇。
**为何不叠**：加 `.nbrick::after` 画 3.5px 条会（i）与同一位置的 24px `.rail` 同色重合/被 rail 盖住，零视觉收益；（ii）`::before` 已被 cardskin v2 的卡影层占（`viewer-cardskin.js`：`content:''; position:absolute; inset:0; border-radius:inherit; box-shadow:var(--at-shadow-card)`）；`::after` 在 viewer 的选中卡上已被 canvas 的 `.bpc .ncompact.ndock.sel::after` 占为选中框（`1.1`）；（iii）要把 24px rail 缩成 3.5 会丢掉 glyph 且破现有状态语汇。
**定案**：**不加** 3.5px 条、不改 `.rail`（宽/色/glyph 全保持）。本项以「已有等价物」关闭；G2 查 `.rail` 宽度未改（按当前 cascade 24）& 背景跟 `s-*` 状态一致、无新增 ::after 条。

### 2.2 ② 状态 pill — **::after content 路线不采用；改现有 .node-tree-status 做 pill（CSS-only，可行）**

**先答「.o-*::after content 可行吗？」**：能写，但**不采纳**，四个证据：
1. **伪元素被占**：`.nbrick::before` = cardskin v2 卡影层（全卡、必画）。`.nbrick::after` = viewer 每张树卡（ncompact+ndock）选中时 canvas 的选中框（`.bpc .ncompact.ndock.sel::after`，`1.1`）。若加 `.nbrick.o-ask::after{content:'…'}`，选中时要么被 canvas 的 sel 规则压掉（选中即无 pill），要么反过来压掉选中框（破语义）；要绕只能 `:not(.sel)` 限定 → 选中态 pill 消失。
2. **动态状态词不能写死在 content**：同一个 `.o-ask` 下有 待回答 / 待确认 / 等你回应 三词；`.o-wait` 下有「等 N0」/「等 N1、N2」/「等待中」；`.o-idle` 是 等你指令。这些**已经**由 `节点状态词(n, st)` 在 `.node-tree-status` 里给出（canvas:409-416，v32 实测已出，`blueprint-b2lite-verify-m3b.md:26`）。用 CSS content 静态词只能写「等你」/「执行中」这类泛词 → 丢掉「等谁」「待确认」等关键信息，还要 8 态 × 子态维护双份文案。
3. **要叠在内容上**：`.bhead` 是 28px 的 4 列 grid（ncompact，canvas:486），右列是 `node-tools`（换类型/删除）与 `node-actions`（标记/版本/启停，canvas:1088-1099）；`.band` 的 `.txt` 里已有两行 r1/r2。一个绝对定位的 ::after pill 需要同时避让这些控件和文字，只能靠预留 padding——会挤压名字/简介；万一写错就真的「盖住已有 content/布局」。
4. **可访问性/国际化**：CSS `content` 文本不进可用 DOM 文本（部分读屏会读但不保证），也不在 viewer 的文案复核范围里；`.node-tree-status` 是真实文本节点，已经可读、可选中。

**可行替代（定案）**：把**已经存在的 `.node-tree-status` 文本**装进 pill 皮 —— 纯 CSS、零内容改动、零新 DOM、零伪元素。
- 选择器必须用 `#stage`（不是 `.bpc-stage`）并带 `.bpc` 作用域：`body .bpc #stage .band .node-tree-status`（id 权重压过 base 的 `.bpc .node-tree-status` 与 `.bpc .s-ask .node-tree-status` 等）。
- 不要用 `::after content`；不动 `.node-status-mark`（它是 rail 上的 glyph）。
- 只在 `.band .node-tree-status`（正常节点带）；`.node-project-health`（根卡总览）另算，**不加**。
- 不绝对定位 → **不盖住**任何内容：它本来就在 `.node-tree-detail` flex 行里靠 `margin-left:auto` 右对齐（或 r1-two 的右浮动）。给它 padding 7px×2 + 1px 边框会让它多约 16px 宽；flex 的 `.r2` 仍 `min-width:0` 可缩（既有语义），不会溢出卡片。不要加 max-width/省略，保留完整动态文本（如「等 N2」）。
- 状态 tone（值见 `3.1`）：done→success；run→running；ask/wait→warn；stop→error；idle/dead/gone→muted 默认。**保留已存在的 .s-ask/{wait,stop} ink 语义**（我们用更强的 #stage 选择器覆盖颜色，但色值来自同一套 dsw state token）。
- 为什么不是「纯白造一个 pill 文本」：`.node-tree-status` 只在 `用状态标`（`是台树 && 是树卡`，canvas:860）时存在，已 v32 验证；`排台树` 失效的极端情况没有词 → 只是没有 pill（也不会错），rail/边线仍表状态。

### 2.3 ③ legend — **CSS-only 不可行（需新 DOM）→ 小 JS可行；插 hero 末行**

**可行性**：三枚 pill 各有 6px 色点 + 文本、data-tone 切色 → 用伪元素一个 `::after` 没法造 3 个子节点并分别上色，**CSS-only 不可行**。本轮 W9:15 允许小 JS。JS 只 createElement/textContent 一次，无网络/无监听/无定时器。
**放哪**：**`#bpv-hero-grid` 的末行**（hero 现成 4 列 grid，viewer-hero.js:46、111），因为①它是画布正上方的固定统计条，语义对应参考的 `dagHeadRight`（DAG section 头右侧的 legend）；②在 `grid` 内随 hero 折叠自动隐藏（viewer-hero.js:71 的 `[data-collapsed] .bpv-hero-grid{display:none}`），不需要另管；③不占画布。**不放画布**：画布左下已有 files 入口（viewer-files.js:481 `position:fixed;left:14px;bottom:14px`）、右下有问卷 badge（viewer-questionnaire.js:473 `right:14px;bottom:14px`），顶部又可能压到节点。
**DOM**（构造一次；id 幂等）：
```html
<div id="bpv-dag-legend" class="bpv-dag-legend" role="note" aria-label="节点状态色图例">
  <span class="bpv-dag-legend-pill" data-tone="done" title="已完成（交了）"><i aria-hidden="true"></i>已完成</span>
  <span class="bpv-dag-legend-pill" data-tone="run" title="执行中（在做）"><i aria-hidden="true"></i>执行中</span>
  <span class="bpv-dag-legend-pill" data-tone="wait" title="等待依赖（等节点）"><i aria-hidden="true"></i>等待依赖</span>
</div>
```
- 文案照参考 locales:367-369（已完成 / 执行中 / 等待依赖）；title 把本 viewer 的 `状态` 词（交了 / 在做 / 等节点）写清，避免与卡片状态词「交了/在做/等 N0」看起来不同词。
- 插 `#bpv-hero-grid` 末尾；CSS `grid-column: 1 / -1` 占一**新行**（不影响 4 个 tile 的列宽/排布），右对齐（`justify-content:flex-end`），`flex-wrap:wrap`，`min-width:0`。行高约 18px + grid gap 8 → hero 高 +约 26px（估算；盲验量）；hero RO 读新高度写 `--bpv-hero-h`，`#viewport top` 自动下移（viewer-hero:45/191-196/243-248）。**插后调用 `BpvHero.refresh()`**（若在）让高同步不闪。≤640 仍 2 列 grid（hero:73），legend 跨满两列、可换行；360 宽仍在 hero 内（宽度 ≤ 344）。
- 若 `#bpv-hero-grid` 不存在（hero 404）：退而挂到 `#viewport > .bpc` 内（`.bpv-dag-legend.is-floating`：`position:absolute; top:10px; right:12px; z-index:4; pointer-events:none`），仍可看；两者都没有就 no-op 不抛。
- 纯显示：`pointer-events:none`（不抢 hero 的 pointerdown→stopPropagation 之外的任何点击；hero 根本来就停）；**不监听**（legend 是 static 文案，不需 bpv-frame 更新）。不动态计数、不读 BpvHost。

### 2.4 ④ hover translateY(-2px) — **可行，需（a）拖拽 guard（b）transition（c）reduced-motion**

**drag 是否用 transform**：是。`viewer-drag.js:268` 拖动时设内联 `style.transform = 'translate3d(dx,dy,0)'`；起拖时 :254 加 `.bpv-drag-lift`；松手/取消 :186 清 class+inline。因此：
- default 有 `.nbrick` hover → 我们加 `transform: translateY(-2px)`；**inline transform 的优先级比任何作者 stylesheet 高**（无 !important）→ 拖动中即使没有 guard，inline 也盖住 hover；但 pointer 一进入 3px 前还是 hover 态，开始拖时 class+inline 接手，所以 guard 也必要（把「非拖拽的 hover」和「拖拽的 transform」分开）。
- **guard 用真实 class**：`:not(.bpv-drag-lift)`。Prompt 说的 `.dragging` 不存在——不能写 `:hover:not(.dragging)`（永远 match，真拖拽时 hover 仍匹配；虽 inline 赢，但 transition 可能拖慢）。
- 附上 canvas 自带四个 class 做保险：`:not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room)`（canvas:3794-3815；viewer 的 .bpc-stage 选择器不命中，但对手可能改）。
- **只做 `.nbrick`，不做 `.ngbrick`**（目标镜像卡不是真节点，悬停不算）。
- 写 `transform` 的规则要够权：`body .bpc #stage > .nbrick:hover:not(...)`（id 权重）。**不要改已有 daglook hover border**（保留 `body :where(#stage) .nbrick:hover { border-color: var(--at-accent-border) }`）；也不要碰 border/阴影。效果叠加：hover 时 border 提亮（已有）+ 上移 2px。
- transition：base 中 viewer 生效的 `.nbrick` **没有** transition（canvas:577 的 `.bpc-stage>.nbrick` 不命中，其它模块没有）→ 加 `transition: transform 150ms var(--at-ease, cubic-bezier(.22,1,.36,1))` 到**非拖拽**选择器；当 `.bpv-drag-lift` 加上时该规则不 match（transition 取消）→ inline 拖动跟手无延迟。hover 离开时过渡回 0（正常）。
- reduced-motion：`@media (prefers-reduced-motion: reduce){ …:hover… { transform:none; transition:none } }`（同权后续声明）。
- 风险：transform 会造 stacking context（hover 的卡可能盖过相邻卡 2px；可接受，类似参考）；不影响 layout（offsetTop/Left 不变）；`:hover` 命中是靠 border box，向上一移 2px 可能在最底边 2px 产生 hover 抖动（ref 同款，接受）。若不想要可只保留非 transform 的 hover；本设计按 ref 做。

### 2.5 不做什么（防越界）

- 不改 W 的 `--skin-*`/`--at-canvas-*`、`.bpc::before` 点阵/背景；不碰 `#wires path`（E 的域）；不碰按钮样式（F 的域）；不改 cardskin 的 radius 16 / ::before / ring。
- 不改 viewer.html、viewer-hero.js、viewer-daglook.js、viewer-drag.js、canvas 包；只新增 assets/viewer-dagpolish.js（+本档）。
- 不改状态词文本内容、不加/删 DOM 文本节点（legend 是唯一新节点、3 个 span pill）。
- 不读取 BpvHost/getTree；legend 是静态 legend 不显示计数（若要计数是另一个需求）。
- 不引入新 token 定义（用已有 --at-pill-* / --st-* / --dsw-alias-*）。
- 不加 `!important`（reduced-motion 也通过同权后置覆盖）。
- 不改 hover 的已有 border 颜色；不改 selected（不含 `.sel::after`、不重定义 outline）。
- 不做连线上色 / 左3.5条 / 中性玻璃边 / 15px 圆角 / selected ring（W8 `6` 的旧决定保留）。

## 3. 具体值 / 建议 CSS（assets/viewer-dagpolish.js 的 style 文本）

> writer 可照抄；下面四段合成一个 `#bpv-dagpolish-style` 的 textContent（CSS 没有 `!important`）。选择器按 `#stage`（不是 .bpc-stage）写。

### 3.1 ② 状态 pill：只改已有 .node-tree-status

```css
/* A. 状态 pill（既有文本）；#stage = viewer 真 stage；.bpc 以内才能拿 --st-* 作用域 */
body .bpc #stage .band .node-tree-status {
  display: inline-flex; align-items: center; justify-content: center;
  flex: none; margin-left: auto; box-sizing: border-box;
  padding: 0 7px;
  border: 1px solid var(--at-pill-muted-border);
  border-radius: var(--at-radius-pill, 999px);
  background: var(--at-pill-muted-bg);
  color: var(--dsw-alias-label-secondary, #a7adb8);
  font-size: 10px; font-weight: 600; line-height: 16px;
  white-space: nowrap; vertical-align: middle;
}
body .bpc #stage .band.s-done .node-tree-status {
  border-color: var(--at-pill-success-border); background: var(--at-pill-success-bg);
  color: var(--dsw-alias-state-success-primary, #69db7c);
}
body .bpc #stage .band.s-run .node-tree-status {
  border-color: var(--at-pill-running-border); background: var(--at-pill-running-bg);
  color: var(--dsw-alias-state-business-primary, #7a95ff);
}
body .bpc #stage .band.s-ask .node-tree-status,
body .bpc #stage .band.s-wait .node-tree-status {
  border-color: var(--at-pill-warn-border); background: var(--at-pill-warn-bg);
  color: var(--dsw-alias-state-warn-primary, #ffc078);
}
body .bpc #stage .band.s-stop .node-tree-status {
  border-color: var(--at-pill-error-border); background: var(--at-pill-error-bg);
  color: var(--dsw-alias-state-error-primary, #ff8787);
}
```

- `idle / dead / gone` 不上色块 → 落 `--at-pill-muted-*` 底。`.s-ask` 里「待确认」由 `.is-confirm` 换 token 的语义不动；我们的 pill tone 只按 `s-ask` 的 warn 走（不改文字）。
- **不写** `.nbrick::after` / `.nbrick.o-*::after` / `content` 新增；**不**修改 `.node-status-mark` / `.rail`。
- 由 `body .bpc #stage ...`（含 #stage id）压过 canvas：`.bpc .node-tree-status` (0,2,0)、`.bpc .s-ask .node-tree-status` (0,3,0) 等；不需要 !important。
- 别把选择器写 `.bpc-stage`（不命中 → pill 不出现，同 cardskin2 的坑）。

### 3.2 ③ legend：CSS（`.bpv-dag-legend`） + 值

```css
.bpv-dag-legend {
  grid-column: 1 / -1;
  display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;
  gap: 5px; min-width: 0; pointer-events: none;
}
/* 只有 hero 缺席的 fallback：挂 #viewport > .bpc 时右上浮（.bpc 是 positioned） */
.bpv-dag-legend.is-floating { position: absolute; top: 10px; right: 12px; z-index: 4; }

.bpv-dag-legend-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 1px 9px; border-radius: var(--at-radius-pill, 999px);
  border: 1px solid var(--at-border-subtle, #2a2d33);
  background: var(--at-surface-strong, #1b1d21);
  color: var(--dsw-alias-label-secondary, #a7adb8);
  font-size: 11px; font-weight: 600; line-height: 16px; white-space: nowrap;
}
.bpv-dag-legend-pill > i {
  width: 6px; height: 6px; border-radius: 50%; flex: none;
  background: var(--dsw-alias-label-tertiary, #8a8f98);
}
.bpv-dag-legend-pill[data-tone="done"] { border-color: var(--at-pill-success-border); background: var(--at-pill-success-bg); color: var(--dsw-alias-state-success-primary, #69db7c); }
.bpv-dag-legend-pill[data-tone="done"] > i { background: var(--st-done-rail, #14A177); }
.bpv-dag-legend-pill[data-tone="run"] { border-color: var(--at-pill-running-border); background: var(--at-pill-running-bg); color: var(--dsw-alias-state-business-primary, #7a95ff); }
.bpv-dag-legend-pill[data-tone="run"] > i { background: var(--st-run-rail, #8FDDBD); }
.bpv-dag-legend-pill[data-tone="wait"] { border-color: var(--at-pill-warn-border); background: var(--at-pill-warn-bg); color: var(--dsw-alias-state-warn-primary, #ffc078); }
.bpv-dag-legend-pill[data-tone="wait"] > i { background: var(--st-wait-rail, #E9A100); }
```

- hero 在 `.bpc` 外 → `--st-*-rail` 在那里不解析；fallback 的 `#14A177/#8FDDBD/#E9A100` 就是 canvas 默认 rail 值，且 W 不动 rail（`viewer-canvasskin.js:42-47`）→ 精确对上。若 hero 缺席、legend 挂 `.bpc` 内，则真实 `--st-*` 生效（W 的 dark 覆写也在）。
- 用 `--at-pill-*` 的 success/running/warn 边底（viewer.html:201-210 浅 / :229-238 深）。文本/边/底都是主题感知。
- 3 个 pill 的文本字面必须是 `已完成 / 执行中 / 等待依赖`，`data-tone` = `done / run / wait`。不要 7 态全列（参考也只有 3 个；其余由状态词 + rail 说明）。
- 颜色值仅用同 token 族的 fallback；没定义新 token。

### 3.3 ④ hover：CSS（guard + transition + reduced-motion）

```css
/* C. hover lift = dagNode :hover translateY(-2px)（仅 .nbrick 真节点） */
body .bpc #stage > .nbrick:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) {
  transition: transform 150ms var(--at-ease, cubic-bezier(.22,1,.36,1));
}
body .bpc #stage > .nbrick:hover:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) {
  transform: translateY(-2px);
}
@media (prefers-reduced-motion: reduce) {
  body .bpc #stage > .nbrick:hover:not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) {
    transform: none; transition: none;
  }
}
```

- 用 `.bpv-drag-lift`（viewer-drag:254 起拖添加、:186 清理）；**不是** `.dragging`。加四个 canvas class 只是防未来 host 合并；就算多写也无害。
- 不改 `border`/`box-shadow`：`viewer-daglook.js` 的 hover border 提亮保持（body :where(#stage) .nbrick:hover）。
- transition 只加 transform 且只在**非拖拽**选择器上。viewer 当前没有任何 .nbrick transition 可被覆盖（canvas:577 的 .bpc-stage 规则不命中）；若 writer 发现合并时已有 transform transition，保留原值再加 `, transform 150ms`。
- 不动 `.ngbrick`；不改 `.sel` / selected outline / outline-offset。

### 3.4 JS 骨架（只新增 legend DOM，一次；幂等）

```js
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvDagPolish) return;                    /* 幂等 */
  try {
    window.BpvDagPolish = { version: 1, ensureLegend: 放图例 };
    if (!document.getElementById('bpv-dagpolish-style')) {
      var s = document.createElement('style'); s.id = 'bpv-dagpolish-style';
      s.textContent = CSS; (document.head || document.documentElement).appendChild(s);
    }
    放图例();
  } catch (error) { try { console.warn('[bpv-dagpolish] 初始化失败：', (error && error.message) || error); } catch (e) {} }

  function 放图例() {
    if (document.getElementById('bpv-dag-legend')) return true;        /* 幂等 */
    var grid = document.getElementById('bpv-hero-grid');
    var host = grid || document.querySelector('#viewport > .bpc');
    if (!host) return false;                                           /* 没 hero 也没画布 → no-op */
    var box = document.createElement('div');
    box.id = 'bpv-dag-legend'; box.className = 'bpv-dag-legend' + (grid ? '' : ' is-floating');
    box.setAttribute('role', 'note'); box.setAttribute('aria-label', '节点状态色图例');
    var 项 = [['done', '已完成', '已完成（交了）'], ['run', '执行中', '执行中（在做）'], ['wait', '等待依赖', '等待依赖（等节点）']];
    for (var i = 0; i < 项.length; i++) {
      var p = document.createElement('span'); p.className = 'bpv-dag-legend-pill'; p.setAttribute('data-tone', 项[i][0]); p.title = 项[i][2];
      var dot = document.createElement('i'); dot.setAttribute('aria-hidden', 'true'); p.appendChild(dot);
      p.appendChild(document.createTextNode(项[i][1]));
      box.appendChild(p);
    }
    host.appendChild(box);
    if (grid && window.BpvHero && typeof window.BpvHero.refresh === 'function') { try { window.BpvHero.refresh(); } catch (e) {} }
    return true;
  }
})();
```

- 缩成一个 IIFE；上面函数声明示意位置（严格模式里 function 声明应在同一函数体顶层；不要照抄在 try 块里再跨块调用，writer 按 usual IIFE 写法即可）。
- 全用 `createElement` / `createTextNode` / `textContent`，无 `innerHTML`。
- 未读 `BpvHost`；无 `addEventListener` / `setTimeout` / `setInterval` / `MutationObserver` / `fetch`。唯一 DOM 新增 = `#bpv-dag-legend`（3 span pill + 3 i dot）；不改任何既有节点文本/属性。
- 幂等：window 已存在 return；style id、legend id 双查；重复加载 / 重调 `ensureLegend()` 不重复。
- 加载顺序假设：#bpv-hero-grid 已由先执行的 viewer-hero.js（defer 124 → glass...→ dagpolish 130）同步建好。若缺（hero 404），`querySelector('#viewport > .bpc')` 回退；还缺就 `false` 不抛。

## 4. 验收 G1–G5（预注册；跑后不改口径）

> 任务书给 G1–G5，编号与措辞由本设计固定如下。每项同时给「静态可判」与「运行时（盲验）怎么判」。

| # | 判据 | PASS 线（具体值） |
|---|---|---|
| **G1 状态 pill** | 所有现存的 `#stage .band .node-tree-status` 文本都被胶囊化、文本不变；不加/不重复一条状态词；无 absolute 遮盖；状态 tone 对应 | computed `borderRadius`=999px（值可能显示 999px）、`borderTopWidth`=1px、`paddingLeft`=7px、`fontSize`=10px、`lineHeight`=16px、`backgroundColor` 非 transparent；`textContent` 与 style.disabled 时逐字相同，且不等于 content 生成（无 ::after）；pill 的 rect 在所属 band rect 内（right <= band.right +0.5，top/bottom 都在 band 内）；当前存在的 `.s-done`→success 色、`.s-run`→running、`.s-ask/.s-wait`→warn、`.s-stop`→error、`.s-idle`→muted；不存在的状态只给静态规则（CSS 有对应 rule）。**无** `.nbrick::after` 新规则 / content 新文案。 |
| **G2 左语义条不改（不是另加 3.5px）** | ①「.rail 是左状态色条、颜色跟状态」被现场证实；② v1 没有加左 3.5px 条；③ 没有破坏现有 rail/选定/卡影 | `.rail` 的 computed `backgroundColor` === `getComputedStyle(bpc).getPropertyValue('--st-<state>-rail')`（对当前 s-run/s-ask/s-idle…逐一看）；`width` 与 module disabled 时相同（当前级联推算 24px，盲验记录实际值；**不改**）；`.bpc #stage .nbrick::after` 在未选中时 `content` = `none`（没有我们加的）；选中卡经 canvas `.sel` 仍是原有选中框（before/after style 等没被我们规则 change）；`document.getElementById('bpv-dagpolish-style').textContent` 无 `3.5px`、无 `.nbrick::after`、无 `.node-status-mark` 规则。 |
| **G3 legend** | legend 出现、3 个 pill 文本/ tone / 色点正确，插在 hero 末行、不溢出不挡画布、可随折叠隐藏 | `#bpv-dag-legend` 是 `#bpv-hero-grid` 的直接子（fallback 才在 `#viewport > .bpc`）；3 个 `.bpv-dag-legend-pill` 的 textContent 序列 = `['已完成','执行中','等待依赖']`，data-tone = done/run/wait；dot computed 6×6、圆（borderRadius 50%）；dot 色 = 对应 `--st-*-rail`（#14A177/#8FDDBD/#E9A100，hero 外 fallback）；legend 的 bounding rect 在 hero/grid 内右对齐、`grid-column` 1/-1、不溢出（scrollWidth<=clientWidth+1）；`--bpv-hero-h` 更新后 `#viewport.getBoundingClientRect().top >= hero.bottom`（不压）；点 `#bpv-hero-toggle` 折叠后 legend 无 client rect（随 grid 隐藏）、再点恢复；360 宽无横溢（截图/scrollWidth）。 |
| **G4 hover 提升** | 非拖拽 `.nbrick:hover` 真上移 2px + 150ms 过渡；拖拽态 guard 生效；reduced-motion 归零；不改原有 hover 边框 / 布局 | DevTools Force `:hover` 于 `#stage > .nbrick`：`getComputedStyle(el).transform` ≈ `matrix(1, 0, 0, 1, 0, -2)`（translateY -2），`transitionDuration` = `0.15s`；常态 `transform` = `none`；临时 `el.classList.add('bpv-drag-lift')` 下仍 force hover：`transform !== matrix(...-2)`（规则不命中，guard PASS）；去掉后回 -2。`offsetTop/offsetLeft` 在 hover 前后相同（无布局位移）；`viewer-daglook` 的 hover border 仍变 accent（computed borderColor 变）；`ngbrick` hover transform = none；DevTools Rendering 设 reduced-motion → hover transform none；真实拖一下（或 force class）看到 `.bpv-drag-lift` 在起拖时出现、Esc 后消失、inline transform 清掉（不破拖）。 |
| **G5 范围 / 卫生** | 只新增 `assets/viewer-dagpolish.js`（本设计另档）；挂载行仍在 130；无行为/网络/资源泄漏；幂等；不改共享文件 | `git show --stat HEAD` 只 1 文件；`viewer.html` diff 0（:130 mount 原样在）；`node --check assets/viewer-dagpolish.js` exit0；viewer 内联 2 段 `node --check` exit0；静态（去注释）无 `addEventListener` / `setTimeout` / `setInterval` / `MutationObserver` / `EventSource` / `fetch` / `innerHTML`；`window.BpvDagPolish.version===1`，`#bpv-dagpolish-style` 恰 1、`#bpv-dag-legend` 恰 1；重复 eval module → 不重复；无 `BpvHost` 读取；CSS 不使用 `--at-canvas` / `--skin-` / `.bpc::before` / `#wires` / `--st-*` 的重新定义（只读变量）；style 内无 `!important`；无 `.bpc-stage`（去注释后）选择器；source 中只 `createElement/createTextNode/textContent/appendChild/setAttribute` 等。 |

**机械面（write/verify）**：`node --check`；内联 2 段 `node --check`；CSS text braces/parens balanced；单 style text 与设计 `3` 的三个 CSS 块（A / B / C）一致或等值；grep 禁词与 `bpc-stage`；vm 或 DOM stub 验 style 注入/双载幂等/legend 三 pill 文本/旧 hero grid 存在时插入正确/hero 缺失 fallback/无 BpvHost 读取；`git diff --check`。

## 5. 盲验姿势（合并部署在 master 后；DevTools console，沿用前几轮）

> 前几轮：窗口非前台，UIA 内层文档不暴露 → DevTools console + `document.title` JSON 回传（见 `p3-wave3-runtime-verify.md:4` 等）；本轮模块自带一个新面板/新文本，仍照此。不进数据/不调 API。

### 5.1 载入 & legend（G3）

```js
BpvDagPolish.version                                  // 1
document.querySelectorAll('#bpv-dagpolish-style').length  // 1
document.querySelectorAll('#bpv-dag-legend').length       // 1
document.getElementById('bpv-dag-legend').parentElement.id // 'bpv-hero-grid'（在 hero 时）
[...document.querySelectorAll('.bpv-dag-legend-pill')].map(e => e.dataset.tone + ':' + e.textContent) // done:已完成, run:执行中, wait:等待依赖
getComputedStyle(document.querySelector('.bpv-dag-legend')).gridColumn   // '1 / -1'（或 start/end 1/-1）
getComputedStyle(document.querySelector('.bpv-dag-legend-pill i')).backgroundColor // ≈ #14A177（done）
```

- 量：hero bottom、viewport top、`--bpv-hero-h`（getComputedStyle(document.documentElement).getPropertyValue('--bpv-hero-h')），确认 `hero.bottom <= viewport.top`；`#bpv-hero-grid` 的 scrollWidth <= clientWidth。
- 点 `#bpv-hero-toggle` → legend getClientRects().length===0；再点 → 恢复；量 hero 高前后。
- 360 宽（桌面窗口缩最小 / 或 media emul）：legend 三 pill 仍全在 hero 里；`document.documentElement.scrollWidth <= innerWidth`（或 hero scrollWidth<=clientWidth）。
- 如 hero 404 的 fallback：可在 console 临时 `document.getElementById('bpv-hero-grid').remove()` 不行（legend 在里边会一起删）——不必测；只静态/smoke stub。

### 5.2 pill 状态 / rail（G1/G2）

```js
var ss=[...document.querySelectorAll('#stage .band .node-tree-status')];
ss.length; ss.slice(0,5).map(e=>e.textContent);
var st0=getComputedStyle(ss[0]); [st0.borderRadius,st0.paddingLeft,st0.fontSize,st0.lineHeight,st0.backgroundColor].join(' | ')
var b=ss[0].closest('.band'), r=ss[0].getBoundingClientRect(), br=b.getBoundingClientRect(); r.right<=br.right+0.5&&r.top>=br.top&&r.bottom<=br.bottom
// rail：
var band=document.querySelector('#stage .band[class*="s-"]'); getComputedStyle(band.querySelector('.rail')).width;
getComputedStyle(band.querySelector('.rail')).backgroundColor;
getComputedStyle(document.querySelector('.bpc')).getPropertyValue('--st-run-rail');
```

- 也看 disabled 基线：`document.getElementById('bpv-dagpolish-style').disabled = true` 后 `ss.map(e=>e.textContent).join('|')` 应与 enabled 完全相同（文本没被改）；`borderRadius` 回 0px 之类 → 证明是 pill 皮的差；测完 `disabled=false`。
- 选中卡：`document.querySelector('#stage .nbrick.sel')` 的 `::after` computed content 应非空（还是 canvas selection border），且我们没有 `.nbrick::after` 规则。
- 状态 tone：找 `.band.s-done` / .s-run / .s-ask…的实际卡（若现场无该态，则从 CSS 规则静态核对）；computed borderColor 与 --at-pill-success-border 等对应。

### 5.3 hover（G4）

- DevTools Elements 选 `#stage > .nbrick` → Force `:hover`（或鼠标停上去）→ console：
```js
var el = document.querySelector('#stage > .nbrick');
getComputedStyle(el).transform; getComputedStyle(el).transitionDuration;
```
  期望 `matrix(1, 0, 0, 1, 0, -2)`、`0.15s`；无 hover 时 `none`。
- `el.classList.add('bpv-drag-lift')` 后再 Force hover → transform 应回到 none（guard）；`el.classList.remove('bpv-drag-lift')`。
- `el.offsetTop` hover 前后同；`ngbrick` transform none。
- Reduced motion：DevTools Rendering→Emulate CSS media feature prefers-reduced-motion: reduce → hover transform none。
- 真拖一小步再 Esc：看 `.bpv-drag-lift` 加/清（可以 MutationObserver 或手动 class check）；不应出现新移位/卡死。

### 5.4 清理

- console 改过的 class/disabled 还原；鼠标移开；若改了 body dark attr 复位；必要时 reload。

## 6. 风险 / 边界 / 待证

1. **24px 不是 20**：如 `1.1`，viewer 无 `.bpc-stage` class，凡 `.bpc .bpc-stage>.ncompact.ntree…` 的规则（包括 `--status-spine-width:20px`、`node-status-mark::before` 全高延伸、`r1-two` float、`ntree .node-tree-status` 等）**都不命中**。现有生效的是 `.bpc .ncompact .rail{width:24px;flex:0 0 24px}` 等。本设计不依赖这些未生效的 20px 规则；若盲验量到别的宽度，只记录不改（G2 不要求具体值）。
2. **flex/special layout**：`node-tree-status` 在 `.node-tree-detail` flex 行是 `margin-left:auto` 右对齐；在无二行的 `r1-two` 是 inline span（float 规则因 .bpc-stage 不命中）。给它 `inline-flex` + padding/border 会在两种上下文多出 ~16px；我们不加 max-width/省略，保留完整文字。盲验要查一下最长状态词（如「等 N2」/「等你回应」）不溢出 band / 不把 r1 挤没；如实际溢出，先修 padding（0 5px）而不是砍文案。
3. **hero 变高**：insert legend 在 grid 内会多一整行（约 26px）；hero 的 ResizeObserver + `BpvHero.refresh()` 会写 `--bpv-hero-h`、`#viewport top` 自动让位（`viewer-hero.js:45`）。若在 360 窄屏看到 hero 超过 viewport、或 +26 不能接受：备用是 `is-floating` 直接挂 `#viewport > .bpc`（不放 grid）——但 v1 主案先 hero，不默认 floating。
4. **legend 与 hero 的连带**：legend 在 grid 内 ⇒ hero 的 `[data-collapsed] .bpv-hero-grid{display:none}` 自动收走；折叠后的摘要文字不变（不加 legend 数）。若 hero 404，fallback .bpc 浮层；若还没 .bpc → no-op（不抛）。以后若 hero 重写/替换 DOM，legend 会随旧根丢——当前 hero 不重建；`ensureLegend` 暴露可补。
5. **hover 的 transform stacking context**：hover 时砖新 stacking context（z 顺序可能比平级高 2px 区域）；参考同款。并且 hover 的 border-box 上移 2px，在元素最底边 2px 处可能 hover 抖动（参考同款）。不接受可去掉 transform，保留边框提亮（原 daglook）。
6. **selector 权重 & cascade**：必须用 `body .bpc #stage` 前缀（#stage id）压 `.bpc .s-ask .node-tree-status` 等；若漏 #stage / 写 `.bpc-stage` → pill 没皮（不是风险，是确定不生效）。我们只 set `border/background/color/padding/font-size/line-height`，也设 `display:inline-flex`——注意：在 flex row 里 display 会被 blockify，无变化；在 r1-two inline 变 inline-flex 会稍改；writer 可保留 inline-flex。
7. **不用 ::after content**：若以后有人非要做 content pill，必须先让出选中 ::after；我们 v1 完全不用，所以不和 canvas 选中/`content:''` 撞。
8. **--st-* 在 hero 外不解析**：fallback 写死 #14A177/#8FDDBD/#E9A100 是 canvas 当前默认 rail 值；W 的 dark 不覆盖 rail（`viewer-canvasskin.js:42-47`），所以精确匹配。若未来 canvas 改 default rail，需同步 fallback（本档记）。
9. **颜色 contrast**：pill 的文本/底来自同一 dsw state 色族（viewer 的 --at-pill-* 已有浅/深两套），需要明/暗截图各看一次；若 light warn 字在 warn 底对比不足，把 pill color 降到 label-primary/改用 --st-* ink 的深浅——这是盲验后的可调项，但初始值按参考。
10. **状态词缺失**：`用状态标`依赖 `是台树` 即 viewer 传 `排布:排台树`（viewer:512-519；v32）；若某环境 `排台树` 抛错落回自动排版，`node-tree-status` 无 → 没 pill 可贴（不必回退造文本；rail/o-* 还在）。
11. **hero 与 drag**：legend `pointer-events:none`、hero 根 `pointerdown` stopPropagation 既有；不影响画布拖/点。hover transform 只加 transform 不是 position，不改变 layout；实际 hit 随 transform 2px（同 ref）。
12. **同 wave 并行**：wirestate (E) 只写 path 属性/stroke；cardbuttons (F) 只写 `.node-tools/.node-actions` 的 button/`.node-icon`。都不选择 `.node-tree-status` / `.bpv-dag-legend` / hover transform。**F 若用 `.nbrick::after` 会撞 canvas sel（同 `2.2` ①）；请 F 不要**。并行合并后 dagpolish 最后加载（130）仍赢同权规则。
13. **资源**：无 network/timer/listener/observer；只在 load 时 append style 与 legend；不会因 bpv-frame 重绘（静态 legend）。若将来做计数 legend 才需要 BpvHost+frame 监听（本轮不做）。
14. **可恢复**：`style.disabled=true` 回到 v38 baseline；`#bpv-dag-legend.remove()` + reload 可恢复（无持久化）；无 localStorage。
15. **不改现有 token**；`--at-pill-*` 是 viewer 既有（不是 glass 专属）；我们新加 CSS 未定义新 var（只使用）。

## 7. 行号索引

| 事实 | 位置 |
|---|---|
| G 任务原文（剩余：状态 pill/左条/legend/hover） | docs/blueprint-parity-modules-w9-dagcomplete.md:15（:17-22 挂载/硬约束） |
| W8 列缺四条 | docs/p9-daglook-design.md:96-102（`6`）；:73-74（pill/legend 不可行） |
| viewer v41 dagpolish 挂载 / defer 顺序 | viewer.html:130（128 wirestate / 129 cardbuttons / 124 hero / 125 glass）；defer 102-130 |
| viewer 的 #stage（不是 .bpc-stage） | viewer.html:333-335 |
| 顶栏右签（→ ncompact/ndock） | viewer.html:470；canvas:375、796-799 |
| viewer 排台树（→ 是台树/状态词） | viewer.html:507-519；canvas:569-570；blueprint-b2lite-verify-m3b.md:19-26 |
| 8 态 / 权重 / 带态 | canvas:166-171、796（o-*）、874-875（s-* band/rail） |
| 状态词 / 兜底文案 | canvas:398-416（节点状态词）；:913、:917（node-tree-status span） |
| 状态词已显示（v32 实测） | docs/blueprint-b2lite-verify-m3b.md:26 |
| .rail 色按状态 / 7 条 | canvas CSS（client.js:1281）：`.s-<state> .rail{background:var(--st-<state>-rail)}`；token :16-22 |
| --st-* 在 @scope(.bpc) 内 → hero 外无值 | canvas CSS :scope token 段（client.js:1281 文首）；viewer-canvasskin.js:42-47（dark 不写 rail） |
| 实际 rail 24（ncompact .rail） / .bpc-stage 的 20px 规则不命中 | canvas CSS `.bpc .ncompact .rail{width:24px;flex:0 0 24px}`；`.bpc .bpc-stage>.ncompact.ntree{--status-spine-width:20px}`；cardskin2 运行验 p8-cardskin2-runtime-verify.md:12-14 |
| 选中 ::after | canvas CSS `.bpc .ncompact.ndock.sel::after{content:"";inset:0;border:1px solid var(--selection-line)}` |
| cardskin ::before 卡影 | viewer-cardskin.js:22（CSS string）；:4（no transform） |
| daglook hover 边框 | viewer-daglook.js:20（CSS string） |
| node-tree-status base/state color + no pill | canvas CSS（`.bpc .node-tree-status{…font:10px/15px…}`、`.s-ask/.s-stop/.s-dead .node-tree-status`） |
| hero grid / collapse / 2列 / id | viewer-hero.js:46 / :71 / :73 / :111 |
| hero root / append body / RO / --bpv-hero-h | viewer-hero.js:161-176 / :191-196 / :243-248 / :45 |
| viewer-drag 的 transform/class | viewer-drag.js:254（add bpv-drag-lift）、:268（inline translate3d）、:186（清）、:341（lift CSS） |
| canvas official transform classes | canvas:3794-3815（bpc-lift/bpc-shift/bpc-settle）；:3758-3763（bpc-make-room） |
| canvas .bpc-stage>.nbrick transition 不命中 | canvas CSS :577；viewer 无 .bpc-stage |
| 参考 legend | ActivityPanel.module.css:938-976（含 tone success/business）、ActivityPanel.tsx:473-478；locales.ts:367-369 |
| 参考 dagNode/hover/left bar/selected | ActivityPanel.module.css:1090-1186（left bar :1114-1142；hover :1172-1182） |
| 参考 dagStatusPill（in-flow） | ActivityPanel.module.css:1294-1318；ActivityPanel.tsx:569-590 |
| 参考 hero/dag KPI 文本词 | locales.ts:54-60、:367-369 |
| viewer --at-pill-* / --at-ease / --at-radius-pill | viewer.html:187-210（浅 :201-210；深 :229-238）；:178-181 |
| 画布左下 files 入口 / 右下问卷 badge（不放 canvas 的理由） | viewer-files.js:481；viewer-questionnaire.js:473 |
