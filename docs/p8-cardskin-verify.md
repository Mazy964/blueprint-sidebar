# P7·Z 卡片皮肤机械验证（p8-cardskin-verify，t127）

- 执行：t127 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p8-cardskin`，分支 `p8/cardskin`，尖 `b88108f96bcfb836ba7aa66456805b8b355651d4`（t126 review）；基线 `a4f9bdc`（v39）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer v39 两段内联 script 编译、文件所有权、设计 Z1–Z5 机械侧（独立静态断言 + DOM 桩的 CSS 注入/规则实检）、资源纪律 grep。真实浏览器 computed style / computed radius / 截图 / 真 canvas 未跑，本轮不声称（沿用 t126 的 Chrome 实测证据并注明未复测）。
- 本轮唯一产物 = 本报告（commit 到 `p8/cardskin`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；Z1–Z5 机械侧逐条对位成立；带 1 条既有非阻断 LOW 空白 + 1 条设计特异度笔误注记）**

- 语法：`node --check assets/viewer-cardskin.js` 两轮 exit 0；viewer.html 两段内联 script 各 `node --check` exit 0（5478 chars / 96 行、68460 chars / 1329 行；OK 2/2）。
- 所有权：`a4f9bdc..b88108f` = A `assets/viewer-cardskin.js` (30/0，3731 B) + A `docs/p8-cardskin-design.md` (106/0) + A `docs/p8-cardskin-review.md` (51/0)；**零共享改动**——viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:126` 与 v39 逐字相同、全文件恰 1 处。
- Z1–Z5 机械侧（§3）：注入 1 个 `style#bpv-cardskin-style`；CSS 含 5 条规则（nbrick/ngbrick 圆角 12px、nbrick 卡影、ngbrick shadow none、bhead 顶两角、bfoot 底两角）全用 `:where(#stage)`（7 处，无裸 `#stage .nbrick`）；无 overflow、无 border/background/transform/hover 覆盖、无新 token 定义；DOM 桩 26 项（仅创建 1 个 style、双载幂等、style/export 预存在守卫、no-global 守卫、异常捕获）。
- 独立断言 2 套共 **73 项全过**（static 47 + DOM 桩 26；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：19 个禁型 code 全 0；addEventListener 0；observer/timer/network/存储全 0；`createElement('style')` 恰 1；`window.BpvCardSkin = { version: 1 }`；无 BpvHost（头部注释 raw 提及 1 次，code 0）。
- **LOW（既有 t126，非阻断）**：`assets/viewer-cardskin.js:8` 行尾 1 个空格 → `git diff --check a4f9bdc..HEAD` exit 2（唯一一条 `viewer-cardskin.js:8: trailing whitespace.`）；纯空白，不影响 node --check 与功能，建议提交卫生收尾（删尾空），本验证不改源码。
- findings：0 阻断。设计特异度笔误（design §3.3 `#stage .nbrick` 算式）已由实现 `:where(#stage)` 按设计意图修正（§6）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-cardskin.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68460 chars / 1329 行）；全文件 28 个 `<script` = 2 内联 + 26 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check a4f9bdc..HEAD` | **exit 2**：恰 1 条 trailing whitespace（assets/viewer-cardskin.js:8）——LOW，见 §6 |
| 逐文件尾随空白扫描 | 仅 line 8 一行 `/[ \t]+$/` 命中（1 行） |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | 3 个新增档（新文件无 hunk）；既有文件零改动 |

## 2. 文件所有权（验证对象 b88108f；写报告前）

`git diff --name-status a4f9bdc..HEAD` + `--numstat`：

    A  assets/viewer-cardskin.js    30/0   (3731 B)
    A  docs/p8-cardskin-design.md  106/0
    A  docs/p8-cardskin-review.md   51/0

- `git diff --name-only a4f9bdc..HEAD -- assets` → 恰 `assets/viewer-cardskin.js`（纯新增）；其它 assets 零 diff。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（:126 挂载点 v39 既有）。
- commit 分解：`3d56a43` 仅 docs/p8-cardskin-design.md；`2b54eaa` 仅 assets/viewer-cardskin.js；`b88108f` 仅 docs/p8-cardskin-review.md。
- 挂载：viewer.html:126 = `<script defer src="/blueprint-view/assets/viewer-cardskin.js" onerror="/* P7 模块未合并：静默 */"></script>`，与 a4f9bdc:126 逐字相同，全文件恰 1 处。
- 模块触点：除 `createElement('style')` 注入 head 外不改任何既有 DOM（DOM 桩记录新文档只创建 1 个元素）；不读 BpvHost、不查询既有节点。

## 3. Z1–Z5 逐条对位（设计 §5 原文判据；机械侧）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| Z1 | 圆角生效 | DOM 桩从真实注入的 style.textContent（1120 chars）剥注释后核对 5 条规则：`:where(#stage) .nbrick, :where(#stage) .ngbrick { border-radius: var(--at-radius-md, 12px); }`；bhead 顶两角 `calc(var(--at-radius-md, 12px) - 1px) … 0 0`（nbrick/ngbrick 两选择器）、bfoot 底两角 `0 0 calc(…) calc(…)`。`:where(#stage)` 7 处；`:where(#stage) .nbrick` 为 (0,1,0)（:where 权重归零）→ 与 canvas `.nbrick`(0,1,0) 同权、晚注入赢；状态/修饰类 (0,2,0+) 仍赢。**真 Chrome computed radius / 截图未复测**（t126 实测 ask/stop/idle/gone/mark/lift/ghost/goal 全 radius 12px，照录）。 | PASS（静态面） |
| Z2 | 状态语义保留 | 剥注释 CSS 中 `#stage` 文本恰 7 处、全部在 `:where(#stage)` 内（无裸 `#stage .nbrick` 规则）；我方不覆盖 border/background（无 border: / background 声明）、无 transform / :hover / display / position / z-index / !important；仅 box-shadow 覆盖 nbrick（shadow-card）与 ngbrick（none）。按特异度：状态 `.nbrick.o-ask/.o-stop/.o-idle`(0,2,0) > 我方 (0,1,0) → 环/压平语义保留（t126 Chrome 实测，本轮未复测）。 | PASS（静态面） |
| Z3 | 不切不遮 | 剥注释 CSS 全文无 `overflow`（无 overflow:hidden）；无 display/position/z-index 覆盖；模块只注入 style 不碰既有 DOM（DOM 桩新文档 created=1 仅 style）；`selector :where(#stage) .nbrick` 只匹配砖 descendants（.xtag 在砖内不被 overflow 切；.nknot 是 #stage 兄弟不匹配）；不碰 planreview/inbox/addplus/drag。截图未复测。 | PASS（静态面） |
| Z4 | 深浅可读 | 只用既有 token：`var(--at-radius-md, 12px)`、`var(--at-shadow-card)`；无新 token 定义（无 :root、无 `--at-*:` 定义）、无 background/border 覆盖（不碰 W 的 skin-surface）；t126 深/浅主题镜像 token 证据沿用；实际对比度截图未复测。 | PASS（静态面） |
| Z5 | 破坏面 / 资源 | diff 仅 3 个新增档（assets/viewer-cardskin.js + docs design/review）；viewer.html 零 diff、:126 挂载行 baseline==HEAD 且唯一；`node --check` exit0；DOM 桩：1 style#bpv-cardskin-style（textContent 非空 1120 chars）、仅 1 个元素被创建、无 warning；双载 → 同 export/仍 1 style/无新元素；预存在 style id → 不重复不覆盖；预存在 window.BpvCardSkin → 早退 0 元素；无 window/document 上下文不抛；document.getElementById 抛错 → catch console.warn 1 次不 uncaught。19 禁型 code 0；无 addEventListener/observer/timer/fetch/存储；`createElement('style')` 1。 | PASS |

补充行号（viewer-cardskin.js，30 行）：头注 :1-13；IIFE/守卫 :14-17；export + style 幂等/创建（CSS 字符串 :21）:18-26；catch :27-29。

## 4. 独立断言脚本（t127 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p8-cardskin-verify-static.mjs` | 47 | PASS exit0 | 所有权（3 新增档、numstat、commit 分解、零共享改动、mount 行）；LOW 空白精确取证（status 2、唯一条 :8）；模块静态（守卫、export、style id 幂等、createElement/textContent/append、catch）；资源计数（19 禁型 code 0、addEventListener/BpvHost/observer 计数）。 |
| `p8-cardskin-verify-dom.mjs` | 26 | PASS exit0 | 手写轻量 DOM 桩 + vm 载模块：提取 style.textContent 并剥注释 → 5 条规则逐字（含 bhead/bfoot）；`:where(#stage)` 7 处 / 全 #stage 包裹 / 无裸 #stage；无 overflow/border/background/transform/hover/!important/display/position/z-index；无新 token；双载幂等；预存在 style/export 守卫；无全局 / getElementById 抛错不崩。 |
| `p8-cardskin-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言脚本合计 73 项全过，exit 0 ×2；独立重写（不复用 t125 自验脚本），不改源码。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| 19 禁型（fetch( / XMLHttpRequest / EventSource / WebSocket / setInterval / setTimeout / requestAnimationFrame / MutationObserver / IntersectionObserver / localStorage / sessionStorage / document.cookie / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / sendBeacon / 平台操作） | innerHTML=1，其余 0 | 0 |
| addEventListener( | 0 | 0 |
| BpvHost | 1 | 0 |
| observer（小写文本） | 1 | 0 |
| createElement('style') | 1 | 1 |
| console.warn（仅 catch 失败路径） | 1 | 1 |

- raw 的 innerHTML/BpvHost/observer 命中都在头注释纪律说明行，剥注释后全 0；无 fetch/定时器/Observer/网络/存储/监听。
- 纯 CSS 注入：DOM 桩记录新文档仅创建 1 个 style、head 仅 1 个 child；不查/不改既有节点；viewer.html 零 diff → 无资源增量。
- 模块只用既有 token（`--at-radius-md` / `--at-shadow-card`），无新 :root/自定义属性定义。

## 6. LOW / 非阻断注记（不改判定）

1. **LOW 空白（既有 t126，非阻断）**：`assets/viewer-cardskin.js:8` 行尾多 1 个空格；`git diff --check a4f9bdc..HEAD` **exit 2**（唯一命中 `assets/viewer-cardskin.js:8: trailing whitespace.`）；逐行扫描仅此 1 行。纯空白，node --check exit0、CSS 规则/语义不受影响；建议提交卫生收尾删尾空（不重开本任务）；若合并门禁要求 `git diff --check` exit0，需先清。
2. **设计特异度笔误（设计 §3.2/§3.3，非实现缺陷）**：设计写 `#stage .nbrick` = 0-1-1 < `.nbrick.o-ask` 0-2-0，实际 `#` 是 ID 权重 → (1,1,0) > (0,2,0)，照抄会压掉 `.o-ask/.o-stop` 呼吸环、`.o-idle/.o-gone` none、`.is-marked/.bpc-lift/.is-add-ghost` 等既有 box-shadow（Z2 破坏）。实现按设计意图改用 `:where(#stage)`（ID 权重归零，0-1-0）：本轮静态确认 7 处 `:where(#stage)`、无裸 `#stage .nbrick` 规则、全 #stage 均在 :where 内；t126 Chrome 实测状态阴影语义保留。建议设计档后续更正 §3.3（不改本次 PASS）。
3. t126 其余标注：radius-md 12px 在 160–200px 砖上偏圆（design §2 已论证接受）；无其它 findings。

## 7. 边界 / 未验项

- 未做：真实 Chrome computed style 复测（border-radius / box-shadow / .sel outline 跟随）、深浅主题截图对比、真 canvas 的 .xtag 半露与 .nknot 贴砖观感、盲验（部署后按设计 §5）。本轮只做静态规则/特异度推导 + DOM 桩 CSS 注入验证；t126 的 Chrome 实测结果被引用但不声称本轮复测。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p8-cardskin-verify.md，commit 到 p8/cardskin）。
- 判据未改：Z1–Z5 沿用设计 §5 原文，仅做机械面取证。

## 8. 判定

**PASS —— p8/cardskin（对象尖 b88108f）机械面全过：`node --check assets/viewer-cardskin.js` ×2 exit0；viewer v39 两段内联编译 OK 2/2；diff 仅 3 个新增档（assets/viewer-cardskin.js 30/0 + docs design 106/0 + docs review 51/0；viewer.html 零改动、:126 挂载原样）；Z1–Z5 机械侧逐条对位（独立断言 73 项 exit0）；资源纪律零新增禁型。带 1 条既有非阻断 LOW（:8 尾随空白，diff --check exit2，建议卫生收尾），设计特异度笔误已由实现 :where(#stage) 按意图修正。真实 computed/截图留盲验。**
