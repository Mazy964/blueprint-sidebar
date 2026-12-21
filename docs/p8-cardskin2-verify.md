# P7·Z2 卡片观感加强机械验证（p8-cardskin2-verify，t131）

- 执行：t131 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p8-cardskin2`，分支 `p8/cardskin2`，尖 `7705cb21bef054c7218ce70c85b864ab6868e358`（t130 review）；基线 `fc3e0de`（Wave7 运行验 commit，ece74d2 的父）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer v39 两段内联 script 编译、文件所有权、设计 Z1–Z5 机械侧（独立静态断言 + DOM 桩捕获真实注入 CSS 逐条规则核对）、资源纪律 grep。真实 Chrome computed style / CDP hover / 截图 / 真 canvas 未跑，本轮不声称（沿用 t130 的 Chrome 实测证据并注明未复测）。
- 本轮唯一产物 = 本报告（commit 到 `p8/cardskin2`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；Z1–Z5 机械侧逐条对位成立；0 阻断；带 4 条非阻断设计档注记）**

- 语法：`node --check assets/viewer-cardskin.js` 两轮 exit 0；viewer.html 两段内联 script 各 `node --check` exit 0（5478 chars / 96 行、68460 chars / 1329 行；OK 2/2）。
- 所有权：`fc3e0de..7705cb2` = M `assets/viewer-cardskin.js` (16/15，5224 B，30→31 行) + A `docs/p8-cardskin2-design.md` (93/0) + A `docs/p8-cardskin2-review.md` (43/0)；**零共享改动**——viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:126` 与基线逐字相同、全文件恰 1 处；`git diff --check` exit 0（t126 尾随空白已在 f1c6e9f 清）。
- Z1–Z5 机械侧：捕获真实注入 CSS（raw 2495 chars → 剥注释 1400 chars）——5 组规则逐字核对：radius 16（bhead/bfoot 15）全 `:where(#stage)`（10 处，无裸 `#stage .nbrick`）；`::before` 卡影层（content/absolute/inset0/inherit radius/box-shadow card/pointer-events none）覆盖 nbrick+ngbrick；hover `::before` 走 `--at-shadow-hover` 长 fallback、全 CSS 无 transform；`body .bpc` 设 `--st-ask-rail`/`--st-stop-rail`（warn/error primary + fallback）+ 两条 `body .bpc .bpc-stage > .ncompact.o-ask/.o-stop:not(…)` 环恢复规则（0 0 0 3px，22%/20%，7 个排除修饰类）；未碰 .o-idle；无 overflow、无 border/background/内距/字号覆盖、无新 --at-* token。
- 独立断言 2 套共 **87 项全过**（static 50 + DOM 桩 37；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：19 个禁型 code 全 0（innerHTML raw1 仅头注释）；addEventListener 0；BpvHost raw1/code0；observer raw1/code0；`createElement('style')` 恰 1；`window.BpvCardSkin = { version: 2 }`；DOM 桩新文档仅 created=1（style）；双载幂等、预存在 style/export 守卫、no-global/抛错不崩。
- findings：0 阻断。非阻断注记 4 条（§6，含设计 §4 文件名笔误、两处实测修正的注记、token 硬编码/回退）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-cardskin.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68460 chars / 1329 行）；全文件 28 个 `<script` = 2 内联 + 26 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check fc3e0de..HEAD` | exit 0（无 whitespace 告警；t126 尾随空白已清） |
| 逐文件尾随空白扫描 | 0 行命中 |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | M assets/viewer-cardskin.js 16/15 + A docs design 93/0 + A docs review 43/0；其余既有文件零改动 |

## 2. 文件所有权（验证对象 7705cb2；写报告前）

`git diff --name-status fc3e0de..HEAD` + `--numstat`：

    M  assets/viewer-cardskin.js       16/15   (5224 B; 30→31 行)
    A  docs/p8-cardskin2-design.md     93/0
    A  docs/p8-cardskin2-review.md     43/0

- 基线 `fc3e0de` = `ece74d2`（design）的父、`c609002`（impl）的父 = ece74d2；`b7b4093`（merge p8/cardskin）与 `f1c6e9f`（清尾空）已在该基线内。
- commit 分解：`ece74d2` 仅 docs/p8-cardskin2-design.md；`c609002` 仅 assets/viewer-cardskin.js；`7705cb2` 仅 docs/p8-cardskin2-review.md。
- `git diff --name-only fc3e0de..HEAD -- assets` → 恰 `assets/viewer-cardskin.js`；其它 assets 零 diff。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；viewer.html 完全未动。
- 挂载：viewer.html:126 = `<script defer src="/blueprint-view/assets/viewer-cardskin.js" onerror="/* P7 模块未合并：静默 */"></script>`，与 fc3e0de:126 逐字相同，全文件恰 1 处。（设计 §4 Z5 笔误写 viewer-cardskin2.js；实际改文件为 viewer-cardskin.js —— 见 §6-1。）
- 模块触点：除 `createElement('style')` 注入 head 外不改任何既有 DOM（DOM 桩新文档 created=1 仅 style）；不读 BpvHost。

## 3. Z1–Z5 逐条对位（设计 §4 原文判据；机械侧）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| Z1 | 圆角 16 | DOM 捕获 CSS 核对：`:where(#stage) .nbrick, :where(#stage) .ngbrick { border-radius: 16px; }`；bhead `border-radius: 15px 15px 0 0`（nbrick+ngbrick 两选择器）、bfoot `0 0 15px 15px`；v1 的 12px / calc(12-1) 规则全无（已替换）。**真 Chrome computed radius 未复测**（t130 实测 14 采样节点 radius16、head 15px，照录）。 | PASS（静态面） |
| Z2 | 卡影全状态 | DOM 捕获：`:where(#stage) .nbrick::before, :where(#stage) .ngbrick::before { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--at-shadow-card); pointer-events: none; }` 全声明齐；`:where(#stage) .nbrick` 自身无直接 box-shadow 规则（卡影只活在 ::before，状态类碰不到）；`.ngbrick { box-shadow: none; }` 仍在；无 overflow。按设计「状态类只动砖自身 box-shadow」语义成立；**Chrome computed ::before / elementFromPoint 未复测**（t130 实测 14 节点 ::before=card、pointer-events none，照录）。 | PASS（静态面） |
| Z3 | 状态环恢复 | DOM 捕获：`body .bpc { --st-ask-rail: var(--dsw-alias-state-warn-primary, #E9A100); --st-stop-rail: var(--dsw-alias-state-error-primary, #D64535); }`（body .bpc 提权，非裸 .bpc）；两条环恢复：`body .bpc .bpc-stage > .ncompact.o-ask:not(.sel,.is-marked,.bpc-lift,.o-gone,.is-add-origin,.is-add-ghost,.o-dead) { box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-ask-rail) 22%, transparent); }` 与 stop 变体（20% / --st-stop-rail）；两处 :not 列表均含全部 7 类；未新增 .o-idle 规则（0 处 o-idle）。**Chrome computed ring/none 未复测**（t130 实测 nask/nstop ring、idle none、mark/lift/ghost 原影保留，照录）。 | PASS（静态面） |
| Z4 | hover / 不破拖拽 | DOM 捕获：hover `::before` 规则（nbrick:hover::before + ngbrick:hover::before）设 `box-shadow: var(--at-shadow-hover, 0 16px 36px -12px …)`（长 fallback，含 business-primary 24% / label-primary 6% / specular）；hover 块无 transform；全 CSS 无 transform/translate（drag 的 transform 定位不受扰）；::before pointer-events none。**CDP force :hover / 拖动复测未跑**（t130：hover 影加深、砖 transform none、nask 仍 3px ring，照录）。 | PASS（静态面） |
| Z5 | 破坏面 / 资源 | diff 仅 M assets/viewer-cardskin.js（16/15）+ docs design/review；viewer.html 零 diff、:126 挂载原样且唯一；`node --check` exit0；`git diff --check` exit0；DOM 桩：1 style#bpv-cardskin-style（raw 2495 / clean 1400 chars）、新文档仅创建 1 个元素、无 warning；version=2；双载 → 同 export/仍 1 style/无新元素；预存在 style → 不重复不覆盖；预存在 export → 早退；无全局/ getElementById 抛错 → 不抛 + warn 1 次；19 禁型 code 0、addEventListener 0、observer/timer/fetch/存储 0、createElement('style')=1。 | PASS |

补充：CSS 里 `:where(#stage)` 恰 10 处，`#stage` 文本全在其中（无裸 `#stage .nbrick`）；`:where(#stage) .nbrick { box-shadow…}` 直写卡影已不存在；仅有的自定义属性定义是 `--st-ask-rail`、`--st-stop-rail`（无 :root、无新 --at-* token 定义）；无 `!important`、无 background / 非 radius 的 border / padding / font-size / margin 覆盖。

## 4. 独立断言脚本（t131 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p8-cardskin2-verify-static.mjs` | 50 | PASS exit0 | 所有权（基线父链 ece74d2^=fc3e0de、c609002^=ece74d2、3 档 numstat、commit 分解、零共享改动、mount 行）；模块字节 5224/行 31/无尾随空白；`diff --check` exit0；v2 export/守卫/style 幂等构造/catch；资源计数（19 禁型 code 0、addEventListener/BpvHost 等）。 |
| `p8-cardskin2-verify-dom.mjs` | 37 | PASS exit0 | 手写轻量 DOM 桩 + vm 载模块：捕获真实 style.textContent（raw 2495 / clean 1400）→ Z1 圆角 16/15 三规则、Z2 ::before 全声明+无直写 shadow、Z4 hover 规则+无 transform、Z3 --st 两色+ask/stop 环 3px 22%/20%+7 类 :not+无 o-idle、:where 10 处/无裸 #stage、无 overflow/border/background/padding/font-size/margin/!important/新 token；双载/预存在 style/export/no-global/抛错 守卫。 |
| `p8-cardskin2-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言合计 87 项全过，exit 0 ×2；独立重写（不复用 t129 自验脚本），不改源码。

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
- 仅有的自定义属性定义 = `--st-ask-rail` / `--st-stop-rail`（body .bpc）；其余为既有 token 消费（--at-shadow-card / --at-shadow-hover / --dsw-alias-state-warn/error-primary / --at-specular-top / --dsw-alias-state-business-primary / --dsw-alias-label-primary）。

## 6. 非阻断注记（不改判定）

1. 设计 §4 Z5 写「diff 仅 +assets/viewer-cardskin2.js」——实际实现修改既有 `assets/viewer-cardskin.js`（v2，window.BpvCardSkin.version=2；viewer.html:126 挂载行不变、未新增 viewer-cardskin2.js）。按 t129/t130 口径为该设计档文件名笔误；真实 diff 仅该 assets 文件 + docs design/review；建议设计注记更正；不影响 Z1–Z5。
2. 设计 §2.3 用裸 `.bpc {--st-…}`；实现用 `body .bpc`（0-1-1）压过 @scope :scope（t129/t130 Chrome 实测必需）。本轮 DOM 桩确认 clean CSS 只有 `body .bpc {`，无裸 `.bpc {` 规则。
3. 设计 §1 根因「--st-ask-rail 未定义」不确（canvas 有 #F2601C 默认）；实现按 t129/t130 修正补回 canvas 两道 box-shadow:none 压掉的 ask/stop 环（`body .bpc .bpc-stage > .ncompact.o-ask/.o-stop:not(…)`，:not 7 类，含 sel/marked/lift/gone/add-origin/add-ghost/dead）。静态确认规则与排除表齐全；t129/t130 Chrome 实测语义保留。
4. t130 的 2 条非阻断：`--at-shadow-hover` 未定义时走长 fallback（设计 §2.4 已给）；圆角 16 硬编码无 16px token（design §2.1 明示，对齐 kpiTile）；另 t126 尾随空白已在 f1c6e9f 清（本轮 diff --check exit0 复核）。

## 7. 边界 / 未验项

- 未做：真实 Chrome computed style（radius 16 / ::before boxShadow / pointerEvents / --st-* computed / ring computed）、CDP :hover 阴影变化、截图对比、真 canvas 拖拽/命中/遮挡回归；t130 的 Chrome 实测被引用但不声称本轮复测。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p8-cardskin2-verify.md，commit 到 p8/cardskin2）。
- 判据未改：Z1–Z5 沿用设计 §4 原文，仅做机械面取证。

## 8. 判定

**PASS —— p8/cardskin2（对象尖 7705cb2）机械面全过：`node --check assets/viewer-cardskin.js` ×2 exit0；viewer v39 两段内联编译 OK 2/2；diff 仅 M assets/viewer-cardskin.js 16/15（5224 B）+ docs design 93/0 + docs review 43/0（viewer.html 零改动、:126 挂载原样唯一）；Z1–Z5 机械侧逐条对位（独立断言 87 项 exit0；CSS raw 2495 / clean 1400 chars、5 组规则+特异度结构核对）；资源纪律零新增禁型；diff --check exit0（t126 尾空已清）。** 带 4 条非阻断设计档注记（§6）；真实 Chrome computed/hover/截图留盲验。
