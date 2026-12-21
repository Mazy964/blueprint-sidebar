# P8·D DAG 风机械验证（p9-daglook-verify，t135）

- 执行：t135 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p9-daglook`，分支 `p9/daglook`，尖 `171c7d773f38e43b51f00b0b9df173786317096a`（t134 review）；基线 `f78747f`（v40）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer v40 两段内联 script 编译、文件所有权、设计 D1–D5 机械侧（独立静态断言 + DOM 桩捕获真实注入 CSS 逐条规则核对）、资源纪律 grep。真实 Chrome computed style / 截图 / elementFromPoint / 拖拽点选折叠等交互未跑，本轮不声称（沿用 t133/t134 的 Chrome 实测证据并注明未复测）。
- 本轮唯一产物 = 本报告（commit 到 `p9/daglook`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；D1–D5 机械侧逐条对位成立；0 阻断；带 2 条非阻断标注 + 设计 §3.4 特异度笔误修正注记）**

- 语法：`node --check assets/viewer-daglook.js` 两轮 exit 0；viewer.html 两段内联 script 各 `node --check` exit 0（5478 chars / 96 行、68460 chars / 1329 行；OK 2/2）。
- 所有权：`f78747f..171c7d7` = A `assets/viewer-daglook.js` (29/0，3730 B) + A `docs/p9-daglook-design.md` (111/0) + A `docs/p9-daglook-review.md` (43/0)；**零共享改动**——viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:127` 与 v40 逐字相同、全文件恰 1 处；`git diff --check` exit 0。
- D1–D5 机械侧：DOM 捕获真实注入 CSS（raw 1388 chars → 剥注释 891 chars，5 条规则）——D1 `.bpc::before` 点阵层（content''/absolute/inset0/pointer-events none、radial 1px/18px + linear 180° accent-soft 52%→transparent、background-size 18px 18px,100% 100%、inset 0 1px 4px business 7%），不覆写 `.bpc` 背景；D2 `#wires path[data-canvas-wire] { stroke-width:2; stroke-linecap:round; }` + vertical 同值，无 stroke/fill/dasharray 覆盖、无 data-cross/keep 选择器；D3 `body :where(#stage) .nbrick/.ngbrick` bg `var(--at-surface-strong)` + hover `border-color var(--at-accent-border, rgba(76,110,245,.26))`（4 处 body 前缀、无裸 `:where(#stage)`），不动 border-width/radius/box-shadow/outline，全 CSS 无 transform/overflow/z-index；D4 静态交互面（::before pointer-events none、无 transform/overflow/z-index；只注入 style）；D5 破坏面/资源全过。
- 独立断言 2 套共 **80 项全过**（static 50 + DOM 桩 30；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：19 个禁型 code 全 0（innerHTML raw1 仅头注释）；addEventListener 0；BpvHost raw1/code0；observer raw1/code0；`createElement('style')` 恰 1；`window.BpvDagLook = { version: 1 }`；DOM 桩新文档 created=1（style）、无 warning；双载幂等、预存在 style/export 守卫、no-global/抛错不崩。
- findings：0 阻断。非阻断注记 4 条（§6：特异度笔误修正、data-vertical 冗余、如实列缺 4 项、无新 token）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-daglook.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68460 chars / 1329 行）；全文件 29 个 `<script` = 2 内联 + 27 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check f78747f..HEAD` | exit 0（无 whitespace 告警） |
| 逐文件尾随空白扫描 | 0 行命中 |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | 3 个新增档（新文件无 hunk）；既有文件零改动 |

## 2. 文件所有权（验证对象 171c7d7；写报告前）

`git diff --name-status f78747f..HEAD` + `--numstat`：

    A  assets/viewer-daglook.js    29/0   (3730 B)
    A  docs/p9-daglook-design.md  111/0
    A  docs/p9-daglook-review.md   43/0

- `git diff --name-only f78747f..HEAD -- assets` → 恰 `assets/viewer-daglook.js`（纯新增）；其它 assets 零 diff。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（:127 挂载点 v40 既有）。
- commit 分解：`a4604c0` 仅 docs/p9-daglook-design.md；`e190e5d` 仅 assets/viewer-daglook.js；`171c7d7` 仅 docs/p9-daglook-review.md；父链 `a4604c0^`==f78747f、`e190e5d^`==a4604c0。
- 挂载：viewer.html:127 = `<script defer src="/blueprint-view/assets/viewer-daglook.js" onerror="/* P8 模块未合并：静默 */"></script>`，与 f78747f:127 逐字相同，全文件恰 1 处。
- 模块触点：除 `createElement('style')` 注入 head 外不改任何既有 DOM（DOM 桩记录新文档仅创建 1 个 style）；不读 BpvHost。

## 3. D1–D5 逐条对位（设计 §5 原文判据；机械侧）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| D1 | 画布点阵 | DOM 捕获 `.bpc::before` 规则：content ''、position absolute、inset 0、pointer-events none；background-image = `radial-gradient(color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent) 1px, transparent 1px)` + `linear-gradient(180deg, color-mix(in srgb, var(--at-accent-soft, rgba(76,110,245,.1)) 52%, transparent) 0%, transparent 100%)`；background-size `18px 18px, 100% 100%`；box-shadow `inset 0 1px 4px … business-primary 7%`。无 `.bpc {` 规则、无 --skin-*、不改 W background；该块无 overflow/transform。**真 Chrome computed/截图未复测**（t134 实测：content''/bg 含 radial 18px+linear/PE none/inset shadow，照录）。 | PASS（静态面） |
| D2 | 连线粗圆头 | DOM 捕获：`#wires path[data-canvas-wire] { stroke-width: 2; stroke-linecap: round; }`；`#wires path[data-canvas-wire][data-vertical] { stroke-width: 2; }`；clean CSS 无 `stroke:`/`fill:`/`stroke-dasharray` 覆盖（色保持中性）；无 `data-cross`/`data-keep` 选择器（不误伤）。**computed strokeWidth/linecap 未复测**（t134：live+vertical 2px round、cross 1.5/keep 1.25 未变，照录）。 | PASS（静态面） |
| D3 | 卡片 dagNode 风 | DOM 捕获：`body :where(#stage) .nbrick, body :where(#stage) .ngbrick { background: var(--at-surface-strong); }`；`body :where(#stage) .nbrick:hover, body :where(#stage) .ngbrick:hover { border-color: var(--at-accent-border, rgba(76,110,245,.26)); }`；`body :where(#stage)` 恰 4 处、无裸 `:where(#stage) .nbrick` 选择器；这两条规则内无 border-width/border-style/radius/box-shadow/outline；全 CSS 无 transform/overflow/z-index/!important。只改 background + hover border-color；不碰 radius 16、::before 卡影、状态纸/rail。**真 Chrome computed hover 未复测**（t134：run/ask/stop bg=surface-strong、o-idle 保持 idle-paper、hover border 提亮且 transform none，照录）。 | PASS（静态面） |
| D4 | 不破交互 | 静态：`.bpc::before` pointer-events none；全 CSS 无 transform/overflow/z-index；无新规则 target 交互元素（只 5 条规则：bpc::before / wires×2 / card bg / card hover）；模块纯 style 注入不改 DOM/不加监听（DOM 桩仅 created=1）。**拖/点/选/折叠/hero/headerfit 真交互与 elementFromPoint 未跑**（§7 留盲验）。 | PASS（静态面） |
| D5 | 破坏面 / 资源 | diff 仅 3 个新增档（assets/viewer-daglook.js + docs design/review）；viewer.html 零 diff、:127 挂载行 baseline==HEAD 且唯一；`node --check` exit0；`git diff --check` exit0；DOM 桩：1 style#bpv-daglook-style（raw 1388 / clean 891 chars）、新文档仅创建 1 个元素、无 warning；version=1；双载 → 同 export/仍 1 style/无新元素；预存在 style 不重复不覆盖；预存在 export 早退；无全局或 getElementById 抛错 → 不抛 + warn 1 次；19 禁型 code 0、addEventListener 0、observer/timer/fetch/存储 0、createElement('style')=1。 | PASS |

补充：clean CSS 共 5 条规则（`}` 计数 5）；无 :root、无 自定义属性定义、无新 token（仅消费 --dsw-alias-label-tertiary / --at-accent-soft / --dsw-alias-state-business-primary / --at-surface-strong / --at-accent-border）；无 `--skin-*` 触碰；`#stage` 全 4 处均在 `:where()` 且带 body 前缀。

## 4. 独立断言脚本（t135 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p9-daglook-verify-static.mjs` | 50 | PASS exit0 | 所有权（3 新增档、numstat、commit 分解/父链、零共享改动、mount 行）；模块字节 3730/行 29/无尾空；`diff --check` exit0；模块静态（双守卫、v1 export、style 幂等/创建、catch、CSS key markers、无 BpvHost、无 addEventListener/observer）；资源计数（19 禁型 code 0、innerHTML/BpvHost raw 仅注释）。 |
| `p9-daglook-verify-dom.mjs` | 30 | PASS exit0 | 手写 DOM 桩 + vm 载模块：捕获 style.textContent（raw 1388 / clean 891）→ D1 `.bpc::before` 全声明/不覆写 .bpc background、D2 wires 2px 圆头/vertical/无色覆盖/无 cross keep、D3 body :where 卡底+hover 白名单/仅 background+border-color/无 transform/overflow/z-index、token 使用/无新定义、5 规则；双载/预存在 style/export/no-global/抛错 守卫。 |
| `p9-daglook-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言合计 80 项全过，exit 0 ×2；独立重写（不复用 t133 自验脚本），不改源码。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| 19 禁型（fetch( / XMLHttpRequest / EventSource / WebSocket / setInterval / setTimeout / requestAnimationFrame / MutationObserver / IntersectionObserver / localStorage / sessionStorage / document.cookie / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / sendBeacon / 平台操作） | innerHTML=1，其余 0 | 0 |
| addEventListener( | 0 | 0 |
| BpvHost | 1 | 0 |
| observer（小写文本） | 1 | 0 |
| createElement('style') | 1 | 1 |
| console.warn（仅 catch 失败路径） | 1 | 1 |

- raw 的 innerHTML/BpvHost/observer 命中都在头注释纪律说明行；剥注释后全 0；无 fetch/定时器/Observer/网络/存储/监听。
- 纯 CSS 注入：DOM 桩新文档仅创建 1 个 style、head 仅 1 个 child；不查/不改既有节点；viewer.html 零 diff → 无资源增量。
- 无新自定义属性/ token 定义；只用已有 token，无 `--skin-*` 触碰。

## 6. 非阻断注记（不改判定）

1. **设计 §3.4 特异度笔误已由实现按意图修正（t134 已核）**：`:where(#stage) .nbrick`(0-1-0) 与 canvas @scope(.bpc) `.nbrick{background:var(--surface)}` 同权重、@scope proximity 让 canvas 赢 → 背景仍白；实现加 `body` 前缀 = `body :where(#stage) .nbrick`（0-1-1）压过基类、仍低于状态类（0-2-0）；hover `body :where(#stage) .nbrick:hover`（0-2-1）才压过状态边提亮。DOM 捕获确认 4 处 `body :where(#stage)`、无裸 `:where(#stage) .nbrick` 选择器。建议设计档后续把 §3.4 选择器更正为 body 前缀版本（不改本次 PASS）。
2. `#wires path[data-canvas-wire][data-vertical] { stroke-width: 2; }` 与基规则同值冗余（设计 §3.3 原文含两条、照抄无碍；t134 注1）。
3. 设计 §6 如实列缺 4 项（非实现缺陷）：连线按源节点状态上色 CSS-only 不可行（无 data-state、:has 不能跨 SVG/div）；左 3.5px 语义色条不做（.rail 等价、::before 被卡影占用）；状态 pill/legend 需改 DOM 不可行；hover 无 translateY（drag 用 transform）。本轮静态确认未引入 MutationObserver/JS 补丁/transform 绕过。
4. t134 其余：无其它 findings；实现 hash 的 `data-vertical` 规则冗余已如上述；无新 token 定义（只用既有 `--dsw-alias-*` / `--at-*`）。

## 7. 边界 / 未验项

- 未做：真实 Chrome computed style（.bpc::before backgroundImage/pointerEvents、wires computed strokeWidth/linecap、nbrick computed backgroundColor/borderRadius、hover borderColor、transform none）、截图、elementFromPoint、拖/点/选/折叠/hero/headerfit 真交互回归。t133/t134 的 Chrome 实测被引用但不声称本轮复测。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p9-daglook-verify.md，commit 到 p9/daglook）。
- 判据未改：D1–D5 沿用设计 §5 原文，仅做机械面取证。

## 8. 判定

**PASS —— p9/daglook（对象尖 171c7d7）机械面全过：`node --check assets/viewer-daglook.js` ×2 exit0；viewer v40 两段内联编译 OK 2/2；diff 仅 3 个新增档（assets/viewer-daglook.js 29/0 + docs design 111/0 + docs review 43/0；viewer.html 零改动、:127 挂载原样唯一）；D1–D5 机械侧逐条对位（独立断言 80 项 exit0；CSS raw 1388 / clean 891、5 条规则）；资源纪律零新增禁型；diff --check exit0。** 带 4 条非阻断注记（设计 §3.4 body 前缀修正、data-vertical 冗余、4 项如实列缺）；真实 Chrome computed / 截图 / 交互留盲验。
