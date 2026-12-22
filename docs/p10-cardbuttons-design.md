# P9·F 卡片按钮换肤设计（viewer-cardbuttons.js）

- 模块：F 卡片按钮换肤（5 个 node-* 按钮 + node-icon + addplus ＋）
- 分支/worktree：p10/cardbuttons · Blueprint-Sidebar-p10-cardbuttons（基线 master 4dded71=v41）
- 设计人：reviewer-ds；日期：2026-12-22
- 上游：blueprint-canvas/client.js（canvas.css 的 .node-* 规则 + 图标源）；参考 dsh-agent-teams-ref（玻璃小图标钮口径）。行号均为本机编译产物。

## 0. 结论一页

卡上 5 个按钮（node-attach-independent / node-switch / node-delete / node-mark / node-toggle）全含 `svg.node-icon`（16×16 viewBox），但当前 computed 是**浏览器默认**（buttonface rgb(240,240,240)、radius 0、padding 1px 6px）——canvas.css 的 .node-* 规则因 @scope(.bpc) 分块/多层未在 viewer 砖上生效。addplus 的 ＋（.bpv-card-add/.bpv-root-add）已有 accent 玻璃雏形（18×18 radius 6）。

**v1 = 纯新增 assets/viewer-cardbuttons.js（window.BpvCardButtons）注入一个 `<style>`**，用高特异性选择器覆盖浏览器默认 + canvas.css 残留：统一「玻璃小图标钮」——22×22 点击区（toggle 24）、radius 7、surface-strong/border-glass、hover accent-soft+accent-border、focus-visible 3px border-focus 环、disabled 半透明、svg.node-icon 14-16 居中；语义 hover（delete→error 红 / mark→warn 琥珀 / toggle→business 蓝）。addplus ＋ 同步统一（radius/尺寸对齐）。**零 JS 点击逻辑改动**（只换皮），零共享改动。

## 1. 取证

### 1.1 结构与图标源（canvas client.js）
- 图标 SVG 源（client.js:240-251）：start/stop/busy/add/slots/delete/swap/mark/marked，全 `<svg class="node-icon" viewBox="0 0 16 16">`，fill/stroke=currentColor。
- 按钮渲染（client.js:827-852）：node-tools（attach/switch/delete，在 .bhead 内，:837 role=group）+ node-actions（mark/versions/toggle，在卡体 band，:852 role=group）。
- `.bhead`（client.js:76458）：`height:20px;flex;align-items:center;gap:8px;padding:0 10px;border-bottom`——头按钮受 20px 高约束。

### 1.2 现有 canvas.css .node-* 规则（多层，@scope(.bpc) 内）
- `.node-toggle`（:98138）：24×24、border-left 1px、hover #e9e9e9、disabled opacity .35、focus-visible outline 1px #171717。
- `.node-icon`（:98471）：12px（ndock 分支 10-11px，:211088/:211184）。
- `.node-tools/.node-actions button`（:210676）：20px（tools 15px，:211088）。
- `.node-mark.is-on`（:254208）：--mark-rail/--mark-ink/--mark-edge（已标记琥珀）。
- **现状 computed 浏览器默认**：说明这些规则未作用到 viewer 砖（@scope 分块/皮肤变体多），故换肤要写自己的高特异性覆盖。

### 1.3 addplus ＋ 现有样式（viewer-addplus.js:65-69）
- `.bpc .bpv-card-add, .bpc #bpv-root-add`：18×18、radius 6、border accent-border、bg accent-soft、color business、hover accent-soft-hover；`#bpv-empty-add` 是 pill（999px）。已具玻璃雏形，需与图标钮统一尺寸/圆角。

## 2. 皮肤方案（统一玻璃小图标钮）

| 属性 | 值（对齐 agent-teams 玻璃钮） |
|---|---|
| 点击区 | node-tools/actions 22×22；node-toggle 24×24；node-icon 14×14（16 观感）居中 |
| 圆角 | border-radius 7px |
| 底 | background var(--at-surface-strong)（或 transparent）；border 1px var(--at-border-glass) |
| hover（通用） | background var(--at-accent-soft) + border var(--at-accent-border) |
| active | background var(--at-accent-soft-hover)；transform scale(.96) |
| focus-visible | box-shadow 0 0 0 3px var(--at-border-focus)（Y 玻璃模块已补该 token） |
| disabled | opacity .4；cursor default |
| 图标 | svg.node-icon 14px 居中（display:grid;place-items:center） |

### 语义 hover（覆盖通用 hover，仅 border+color）
| 按钮 | hover |
|---|---|
| .node-delete:hover | border/color = var(--dsw-alias-state-error-primary, #ff8787)（红） |
| .node-mark:hover（未标记态） | border/color = var(--dsw-alias-state-warn-primary, #ffc078)（琥珀）；.is-on 保持 --mark-* 已标记色 |
| .node-toggle:hover | border/color = var(--dsw-alias-state-business-primary, #4c6ef5)（蓝） |

## 3. 实现（assets/viewer-cardbuttons.js，window.BpvCardButtons）

- 注入一个 `<style id="bpv-cardbuttons-style">`，选择器用**高特异性**（如 `.bpc .bpc-stage>.nbrick .node-tools button, .bpc .bpc-stage>.nbrick .node-actions button, .bpc .nbrick .node-toggle, .bpc .nbrick .node-switch, .bpc .nbrick .node-delete, .bpc .nbrick .node-mark, .bpc .nbrick .node-attach-independent`）覆盖浏览器默认 + canvas.css 残留。
- **.bhead 高度约束**：头按钮（tools）22px 会顶破 20px 的 .bhead——模块顺带把 `.bhead{height:24px}`（或 tools 按钮用 `margin-block:-2px` 溢出居中），保持头不挤。此改动仍是视觉层，不动 DOM/点击。
- addplus ＋ 统一：追加 `.bpc .bpv-card-add, .bpc #bpv-root-add` 的 radius 6→7、size 18→22（覆盖 viewer-addplus.js 既有样式，靠后注入）；#bpv-empty-add 不动（它是 pill 主钮非图标钮）。
- 纪律：纯 CSS 注入、零 JS 点击逻辑/DOM 文本/网络/定时器/observer；幂等（window.BpvCardButtons + #bpv-cardbuttons-style）；不碰 W/Y/cardskin/daglook 的画布/砖/连线 token。

## 4. 兼容（不改行为）
- 只换肤：不挂 click/keydown 监听，不改 aria-label/title/data-*，不挪 DOM；所有点击行为照旧（toggle/mark/delete/switch/attach 全走既有 on* 回调）。
- 不破：选中 .sel、折叠 .nknot、hero/headerfit/点阵、drag（按钮 pointerdown 已由 canvas 自身 stopPropagation，皮肤不动它）。
- 语义 hover 只改 border/color/background，不引入会盖住 is-on/is-marked 状态的规则（.node-mark.is-on 保留 --mark-*）。

## 5. 验收判据（预注册冻结）+ 盲验

| # | 判据 | 盲验姿势 |
|---|---|---|
| F1 | 5 按钮非浏览器默认 | DevTools computed：.node-toggle/.node-mark/.node-delete/.node-switch/.node-attach-independent 的 border-radius≥7、background 非 buttonface、border 1px border-glass |
| F2 | 尺寸/图标 | 头钮 ≥22×22、toggle 24×24；svg.node-icon 14px 居中（computed width/height） |
| F3 | 语义 hover | Force :hover：delete→error 红、mark→warn 琥珀、toggle→business 蓝（border/color） |
| F4 | focus/disabled | focus-visible → 3px border-focus 环；disabled → opacity≤.4 |
| F5 | 不改行为/无回归 | 点 toggle/mark/delete/switch/attach 行为不变（启停/标记/删除/换类型/接到节点）；addplus ＋ 仍能开加节点表单；无 JS 逻辑改动（diff 仅 +viewer-cardbuttons.js） |

## 6. 给 writer 的实现要点
1. 只注 style；高特异性选择器覆盖 canvas.css 残留 + 浏览器默认；无 !important（用特异性）。
2. .bhead 高度/按钮尺寸一并协调（22 顶 20 的头），写清取舍。
3. 语义 hover 三色只改 border/color/bg，保留 .node-mark.is-on 与 disabled。
4. 幂等、零定时器/observer/网络/监听、不碰其它皮肤域。
5. headless Chrome 实测 F1-F4 computed 值 + 截图。
