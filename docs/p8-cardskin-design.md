# P7·Z 节点砖卡片皮肤设计（→ dsh-agent-teams 圆角玻璃卡）

> 分支 `p8/cardskin` · worktree `..\Blueprint-Sidebar-p8-cardskin` · 仓库根 master `a4f9bdc`=v39 · 只写本文档（实现交给写任务）。
> 参考 `C:\M_Date\ForFun\dsh-agent-teams-ref`（ActivityPanel.module.css 卡片 + ThemeTokens.module.css）；砖 CSS 取证自 canvas 包 client.js（`blueprint-canvas/client.js` 内 `@scope(.bpc)` 巨型 style，id=`blueprint-canvas/canvas.css`）。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-cardskin.js`（`window.BpvCardSkin` v1）：注入 1 个 `<style id="bpv-cardskin-style">` 覆盖 `.nbrick/.ngbrick` 圆角+软阴影；零 JS 行为 |
| 关键约束 | **只加 border-radius，绝不加 overflow:hidden**——`.nbrick .xtag`（外部 run 角标）`top:-9px` 半露在砖外，overflow:hidden 会切掉它；`.nknot`/`.nknot-host` 是 `#stage` 的**兄弟**（非砖子），不受圆角影响 |
| 选择器特异度 | `#stage .nbrick`（0-1-1）——刚过 canvas.css 的基类 `.nbrick`（0-1-0），又低于状态类 `.nbrick.o-ask`（0-2-0）→ **状态色的 box-shadow（ask/stop 呼吸环、idle 压平）语义完整保留** |
| 具体值 | 圆角 `var(--at-radius-md,12px)`；基卡阴影 `var(--at-shadow-card)`；`.bhead` 顶角 / `.bfoot` 底角同步圆角；**不动** border（状态色边线）、**不动** background（W 模块的 skin-surface）、**不动** transform/hover（砖是绝对定位布局） |
| 深浅主题 | 全走已有 `--at-*` token（`--at-radius-md`/`--at-shadow-card` 已在 viewer.html:176/189/217 深浅两套镜像），自动适配；不新增 token、不依赖 p7/glass |
| 协同 | W（canvasskin 管 surface/背景）不动；Y（glass 补缺 token）不依赖——本模块只消费**已有** token |

## 1. 现状取证（canvas.css `@scope(.bpc)`，client.js:1281）

### 1.1 基类与状态类（现状 computed：radius 0、bg rgb(21,21,23)、border 状态色、shadow none）
- `.nbrick,.ngbrick{position:absolute;display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--ink);cursor:pointer}`——**无 border-radius、无 box-shadow**。
- `.ngbrick{border-style:dashed;border-color:var(--edge-goal);background:transparent;opacity:.58}`（方案灰卡/目标镜像，虚线透明）。
- 状态 `.o-*`（只动 border 与 box-shadow，不动 radius）：
  - `.o-run/o-wait/o-done/o-dead`：`border:1px solid var(--st-*-line)`。
  - `.o-idle`：`border:1px solid var(--st-idle-line); box-shadow:none; background:var(--st-idle-paper)`（没开始＝压平、静默）。
  - `.o-ask`：`border:1.5px solid var(--st-ask-line); box-shadow:0 0 0 3px color-mix(st-ask-rail 22%)`；`.o-ask.live{animation:call 2.8s}`（呼吸环）。
  - `.o-stop`：`border:1.5px solid var(--st-stop-line); box-shadow:0 0 0 3px color-mix(st-stop-rail 20%)`。
  - `.nroot{border-color:var(--sys-border)}`；`.is-confirm{--st-ask-*:var(--st-wait-*)}`（待确认借等待黄）。
- `.sel{outline:1.5px solid var(--selection-line);outline-offset:1px;z-index:3}`——用 **outline**（Chrome 下 outline 跟随 border-radius，圆角砖=圆角选中框，无需额外处理）。

### 1.2 会溢出/贴砖的元素（决定「不能 overflow:hidden」）
- `.nbrick .xtag{position:absolute;right:8px;top:-9px;z-index:2;…}`——外部 run/SUB 角标**骑在上边框外**（top:-9）。加 overflow:hidden 会切掉它。
- `.nknot`（分叉结）/`.nknot-host`/`.nfold`（折叠条）是 `#stage` 的**兄弟节点**（client.js:526 过滤 `!el.matches('.nbrick,.ngbrick,.nfold,.nknot-host')`；:979/:1001 建 `.nknot`/`.nknot-host`）。它们贴砖但不在砖内，砖圆角不影响它们；也不用给它们做圆角配套。
- stage 覆盖物（planreview 条 / inbox dock / addplus 加号 / drag 高亮）都是 `#stage` 内独立元素，不是砖子；只加 radius 不碰它们。

### 1.3 内结构（圆角要配套圆的内行）
- `.bhead`（顶栏，`background:var(--sys-head)` 仅 nroot 有实底）/ `.band`（part 带）/ `.bfoot`（底栏）都是砖的直接子；`.bhead` 有 `border-bottom`、`.band` 有 `border-top`、`.bfoot` 有 `border-top`。
- 若只给砖圆角、不给 `.bhead`/`.bfoot` 圆角：nroot 的 `.bhead` 实底矩形会以方角顶破砖的圆角（视觉穿帮）。→ 需同步圆 `.bhead` 顶两角、`.bfoot` 底两角。

## 2. 参考样式（dsh-agent-teams 卡片）

- 参考卡片用 `border-radius:var(--at-radius-card); background:var(--at-surface-card); box-shadow:var(--at-shadow-card)`（ActivityPanel.module.css:99/:591-592/:873-874）。
- 我们的 viewer.html 已有同义 token（深浅两套）：`--at-radius-card:15px`/`--at-radius-md:12px`（:176）、`--at-surface-card`（:181/:209）、`--at-shadow-card`（:189/:217，含 `--at-specular-top` 玻璃高光）。
- 节点砖（约 160–200px 宽）比参考整卡小，圆角取 **`--at-radius-md`（12px）** 而非 15/18px；阴影复用 `--at-shadow-card`（软、带高光）。

## 3. CSS 注入方案（assets/viewer-cardskin.js）

### 3.1 注入与幂等
- 挂载 viewer.html:126（defer，404 静默）；IIFE 最前 `if (window.BpvCardSkin) return;`；`注样式()` 判 `document.getElementById('bpv-cardskin-style')` 幂等。
- 无 BpvHost/无网络/无 JS 行为（纯 style 注入，砖由 MirrorRender 照旧生成）；`window.BpvCardSkin = { version:1 }`（可选暴露，供验证）。

### 3.2 覆盖规则（完整 CSS，实现照抄或等价）
```css
/* 只加圆角+阴影；border/background/transform/hover 一律不动 */
#stage .nbrick, #stage .ngbrick { border-radius: var(--at-radius-md, 12px); }
/* 基卡玻璃阴影：状态类 .o-ask/.o-stop(0-2-0) 的呼吸环、.o-idle 的 none 会压过它——语义保留 */
#stage .nbrick { box-shadow: var(--at-shadow-card); }
/* 方案灰卡（虚线透明）：只圆角、不给阴影（给透明卡加阴影会露底） */
#stage .ngbrick { box-shadow: none; }
/* 内行配套圆角（防 nroot 顶栏实底方角穿帮） */
#stage .nbrick .bhead, #stage .ngbrick .bhead {
  border-radius: calc(var(--at-radius-md, 12px) - 1px) calc(var(--at-radius-md, 12px) - 1px) 0 0; }
#stage .nbrick .bfoot { border-radius: 0 0 calc(var(--at-radius-md, 12px) - 1px) calc(var(--at-radius-md, 12px) - 1px); }
/* 选中：outline 已跟随 border-radius（Chrome），无额外处理；hover 不做 transform（砖绝对定位布局） */
```

### 3.3 特异度与语义（为什么 `#stage .nbrick`）
| 规则 | 特异度 | 效果 |
|---|---|---|
| canvas.css `.nbrick`（基类） | 0-1-0 | 我方 `#stage .nbrick`(0-1-1) 压过 → 圆角+阴影生效 |
| canvas.css `.nbrick.o-ask/.o-stop` | 0-2-0 | 压过我方(0-1-1) → **呼吸环/停止环保留，不叠加卡阴影**（注意力优先于玻璃） |
| canvas.css `.nbrick.o-idle` | 0-2-0 | `box-shadow:none` 压过我方 → 没开始卡保持压平（静默语义保留） |
| `.nroot`（border-color） | 0-1-0 | 我方不碰 border，状态/位置边线原样 |

- 结果：run/wait/done/dead/nroot = 圆角玻璃卡（卡阴影）；ask/stop = 圆角 + 注意环（无卡阴影）；idle = 圆角 + 压平；ngbrick = 圆角虚线透明。
- `border`（状态色边线）与 `background`（W 模块 surface）完全不覆盖，状态语义与主题皮肤都不破坏。

## 4. 深浅主题与协同

- **主题**：`--at-radius-md`/`--at-shadow-card` 已在 viewer.html 按 body 深浅两套镜像（:176/:189 深、:209/:217 浅），卡片阴影/圆角自动随主题；状态边线走 `--st-*-line`（canvas 内 `--skin-*` 已由 W 模块主题化），深色下仍可读。
- **与 W（canvasskin）**：W 管 `--skin-surface`（砖纸面）+ 画布底；本模块只加 radius+shadow，不碰 `background`/`--skin-*` → 无冲突。
- **与 Y（glass）**：Y 补 `--at-surface-hero`/`--at-shadow-hero`/`--at-shadow-hover`/`--at-border-focus`；本模块只用 `--at-shadow-card`/`--at-radius-md`（已存在），不依赖 Y、不抢 Y 的 token 归属。
- **与 hero（X）**：hero 条在 `#viewport` 顶部 z-index:5，砖在 `#stage`（z-index 更低）；两者不重叠。

## 5. 验收 Z1–Z5（预注册冻结）

| # | 判据 | PASS 线（截图/量 computed） |
|---|---|---|
| Z1 | 圆角生效 | 深/浅两主题下，`.nbrick`/`.ngbrick` `getComputedStyle().borderRadius` 非 0（≈12px）；`.bhead` 顶两角、`.bfoot` 底两角同步圆角（截图无方角穿帮） |
| Z2 | 状态语义保留 | `.o-ask`/`.o-stop` 的注意环仍显示（呼吸/停止）；`.o-idle` 无阴影；`.nroot` 顶栏浅灰底不穿帮；`.is-confirm` 借等待黄不变；`.sel` 选中 outline 跟随圆角 |
| Z3 | 不切不遮 | `.xtag`（外部 run 角标）仍半露在砖顶外（未加 overflow:hidden）；`.nknot` 分叉结贴砖正常；planreview 条/inbox dock/addplus 加号/drag 高亮不受影响（截图） |
| Z4 | 深浅可读 | 两主题截图：卡片文字/状态条/边线对比度可读；玻璃阴影不糊字、不黑成块 |
| Z5 | 破坏面/资源 | diff 仅 +assets/viewer-cardskin.js；viewer.html:126 挂载行原样；`node --check` exit0；仅 1×style（id 幂等）；0 fetch/timer/Observer/innerHTML；双载幂等 |

## 6. 取证行号索引

| 事实 | 位置 |
|---|---|
| .nbrick/.ngbrick 基类 + .bhead/.band/.bfoot | canvas client.js:1281（@scope 内） |
| .o-* 状态 border/shadow + .is-confirm | 同上（`.nbrick.o-run`…`.is-confirm` 段） |
| .xtag top:-9px 半露砖外 | 同上（`.nbrick .xtag{…top:-9px…}`） |
| .sel outline | 同上（`.sel{outline:1.5px…}`） |
| .nknot/.nknot-host/.nfold 是 #stage 兄弟 | client.js:526/:979/:1001 |
| 砖是 #stage 直接子 | client.js:4144（`:scope > .nbrick`） |
| 参考卡片 token | dsh-agent-teams-ref ActivityPanel.module.css:99/:591-592/:873-874 |
| 我方 --at-radius-md/--at-shadow-card | viewer.html:176/:189/:217 |
| 挂载点 viewer-cardskin.js | viewer.html:126 |
