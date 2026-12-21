# P6·X Hero KPI 机械验证（p7-hero-verify，t119）

- 执行：t119 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p7-hero`，分支 `p7/hero`，尖 `efd7e47371aa72e15d35903651a4e48ff9c9f037`（t116 review）；基线/分叉 `59e6ec2`（v38）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer.html 两段内联 script 编译、文件所有权、设计 X1–X5 机械侧（独立静态断言 + DOM 桩行为实跑）、资源纪律 grep。真实浏览器/UIA/真实画面与遮挡未跑，本轮不声称（t116 条高残余留盲验）。
- 本轮唯一产物 = 本报告（commit 到 `p7/hero`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；X1–X5 机械侧逐条对位成立；1 条高风险残余沿用 t116，留盲验裁决）**

- 语法：`node --check assets/viewer-hero.js` 两轮 exit 0；viewer.html 两段内联 script 抽出后各 `node --check` exit 0（5478 chars / 96 行、68460 chars / 1329 行；OK 2/2）。
- 所有权：`59e6ec2..efd7e47` = A `assets/viewer-hero.js` (232/0)、A `docs/p7-hero-design.md` (142/0)、A `docs/p7-hero-review.md` (56/0)；**零共享改动**——viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:124` 与 v38 逐字相同、全文件恰 1 处；`git diff --check` exit 0；写报告前 worktree clean。
- X1–X5：静态 + DOM 桩逐条成立（§3）。已知树 6 真实节点（在做1/等你1/等节点1/交了2/停了0/没开始1 + 灰1 + 队员1）→ 2/6、33%、在做1、等你1、停着1（停了0+没开始1）；灰/队员不计；全交→2/2 100% data-done=true；空树→0/0 0% 空 sub；未知状态→没开始；`getTree` 每次恰 1 调；document click 捕获 → queueMicrotask 合并刷新；折叠 toggle 双态；双载幂等；无 BpvHost / 无 #viewport / getTree 抛错 不崩。
- 独立断言 2 套共 **117 项全过**（static 71 + DOM 桩 46；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：19 个禁型 raw & 剥注释均 0（fetch(/XMLHttpRequest/EventSource/WebSocket/setInterval/setTimeout/rAF/MutationObserver/IntersectionObserver/localStorage/sessionStorage/cookie/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/sendBeacon/平台操作）；`host.` 仅 2 处（getTree 守卫 + 唯一 `host.getTree()` 调用）；`addEventListener` 3（toggle click 1 + root pointerdown 1 + document click 捕获 1）；style 1；queueMicrotask 2（typeof + call）。
- findings：0 阻断。**高风险残余 1 条**（沿用 t116：条高实测 91–108 / ≤640 207 > 设计估 56 与根边距 80，可能压根卡顶，属设计高度估算偏差而非逻辑错）+ 非阻断注记（§6）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-hero.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68460 chars / 1329 行）；全文件 27 个 `<script` = 2 内联 + 25 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check 59e6ec2..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | 3 个新增档（新文件无 hunk）；既有文件零改动 |

## 2. 文件所有权（验证对象 efd7e47；写报告前）

`git diff --name-status 59e6ec2..HEAD` + `--numstat`：

    A  assets/viewer-hero.js   232/0
    A  docs/p7-hero-design.md  142/0
    A  docs/p7-hero-review.md   56/0

- `git diff --name-only 59e6ec2..HEAD -- assets` → 恰 `assets/viewer-hero.js`（纯新增）；其它 assets 零 diff。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（:124 挂载点 v38 既有）。
- commit 分解：`5004c5c` 仅 docs/p7-hero-design.md；`477d975` 仅 assets/viewer-hero.js；`efd7e47` 仅 docs/p7-hero-review.md。
- 挂载：viewer.html:124 = `<script defer src="/blueprint-view/assets/viewer-hero.js" onerror="/* P6 模块未合并：静默 */"></script>`，与 59e6ec2:124 逐字相同，全文件恰 1 处。
- 模块对既有页面的触点（静态）：`document.getElementById` 仅 `bpv-hero-style`（自建）与 `viewport`（×2：注入 + 启动检查）；`document.addEventListener` 仅 1 个 click 捕获（排刷新）；无 `window.addEventListener`；`host` 只触碰 `getTree`（无其它 BpvHost 方法）。

## 3. X1–X5 逐条对位（设计 §6 原文判据）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| X1 | 数据对 | 静态：`if (!n || n.灰 || n.队员) continue;` + `c.总++`，switch 6 态（交了/在做/等你/等节点/停了/没开始）+ default 没开始；`pct = 总 ? Math.round(交/总*100) : 0`；`全交 = 总>0 && 交===总`。DOM 桩：已知树（在做1/等你1/等节点1/交了2/停了0/没开始1 + 灰1(交了) + 队员1(在做)）→ 进度值 `2/6`、环 `stroke-dasharray=33 100`（pathLength 100）、环文/摘要 `33%`、进度副 `在做 1 · 等你 1 · 等节点 1`、在做 `1`/`正在跑`、等你 `1`/`待你回应`、停着 `1`/`停了 0 · 没开始 1`；灰/队员确未计入（否则 8/3/2）；全交 2 交→`2/2` `100 100` `data-done=true` 100%；未知状态→没开始（1/3 33% 停着2）；停了桶（停了2/没开始1/等你1 → 0/4，停着3，副 `停了 2 · 没开始 1`）；空数组/nulls/{}→`0/0` 0% 空 sub、无 data-done；`getTree` 抛错→捕获、仍 0/0。`refresh()` 返回计数且每次 `getTree` 恰 1 调。 | PASS |
| X2 | 只读 / 无网络 | 静态：19 禁型 raw & 剥注释全 0；`host.` 仅 2 处（`typeof host.getTree` 守卫 + 唯一 `host.getTree()` 调用）；无 fetch/XHR/平台操作/loadTree/timer/SSE/WebSocket/MutationObserver/IntersectionObserver/localStorage；仅 1 个 document click 捕获 → `排刷新` → `queueMicrotask`（带 Promise 回退，排着旗标合并）；无 window 监听。 | PASS |
| X3 | 深浅主题可读 | 静态（token 用对）：缺的 `--at-surface-hero` / `--at-shadow-hero` 只在 `var(…, 回退)` 里兜底（模块不全局定义）；value `--dsw-alias-label-primary`、sub `--dsw-alias-label-tertiary`、环 fill `--dsw-alias-state-business-primary` 且 `[data-done=true]` 用 success、点 tone success/indigo/sky、tile `--at-surface-strong`/`--at-border-glass`/`--at-shadow-sm`。**实际截图/对比度未复核**（§7），机械面只证 token 使用符合设计。 | PASS（静态面） |
| X4 | 位置 / 折叠 / 不挡 | 静态：`.bpv-hero { position:absolute; top:8px; left:8px; right:8px; z-index:5;`；`#viewport` 内 `vp.appendChild(根)`；`.bpv-hero-grid` 4 列 + `@media (max-width:640px)` 2 列；`[data-collapsed]` grid `display:none` / summary `display:inline`；toggle click 翻 `折叠` → 同步 data-collapsed / aria-expanded / aria-label / title / chevron；pointerdown `stopPropagation()`。DOM 桩：根挂 viewport 内；初始无 data-collapsed、aria-expanded=true、aria-label/title 收起 KPI 条、chev ▾、summary 33%；点 toggle → data-collapsed=true、aria-expanded=false、aria-label/title 展开 KPI 条、chev ▸、grid 仍在 DOM（CSS 隐藏）；折叠中 refresh 仍更新 summary 50% 且保持 collapsed；再点恢复；点 grid 主体不折叠；pointerdown 调 stopPropagation（无该方法也不抛）。**真实命中/遮挡/拖拽未跑；t116 条高残余见 §6**。 | PASS（机械面，带残余） |
| X5 | 破坏面 / 幂等 / 资源 | diff 仅 3 个新增档；viewer.html 零 diff、:124 挂载行与基线逐字相同且唯一；`node --check` exit0；双载：同 export、getTree 不再调、仍 1 style / 1 root / 4 tiles / 1 toggle / 1 doc click 监听；无 BpvHost → 不导出、无 style/hero、1 warning；有 host 无 #viewport → 导出存在但无 hero/style、警告 1、getTree 0 调、不抛；初始化时 getTree 抛错 → 捕获并渲染 0/0。 | PASS |

补充行号（viewer-hero.js）：守卫/常量 :8-22；注样式 :32-74；读树算数 :76-97；建 :99-173；同步折叠 :175-183；更新 :185-206；刷新 :208-212；排刷新 :214-220；启动 :222-228；导出/启动调用 :230-231。

## 4. 独立断言脚本（t119 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p7-hero-verify-static.mjs` | 71 | PASS exit0 | 所有权/numstat/commit 分解/挂载/diff --check；模块静态（守卫/export/仅 host.getTree/触点数/筛选与 6 态分桶/pct 与全交公式/4 卡字段/DOM 结构/环 SVG/3 小卡 tone/toggle 与折叠同步/位置 CSS/媒体查询/主题 token/click 捕获 + queueMicrotask/指针 stopPropagation/style/启动 try）；资源计数。 |
| `p7-hero-verify-dom.mjs` | 46 | PASS exit0 | 手写轻量 DOM 桩（document/element/SVG 元素，无 jsdom）：vm 载模块 + BpvHost.getTree 桩；已知树 X1、全交/未知状态/停了桶/空树/null/{} /getTree 抛错；refresh 返回值与 getTree 计数；document click 捕获 → 微任务（单次 + 连点合并 + 无交互不更新）；toggle 折叠双态、折叠中 refresh、grid 主体不触发；pointerdown stopPropagation；双载幂等；no-host / no-viewport。getTree 共 13 次调用全来自启动/refresh/click 微任务。 |
| `p7-hero-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言脚本合计 117 项全过，exit 0 ×2；与 t113 自验独立重写（不复用其脚本），不改源码。
- 静态套额外断言：`document.getElementById` 仅 `bpv-hero-style` + `viewport`×2；`addEventListener` 共 3 = click 2 + pointerdown 1；`window.addEventListener` 0；`queueMicrotask` code 2 / raw 3（1 注释）；`host.` 共 2、`host.getTree()` 1。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| fetch( / XMLHttpRequest / EventSource / WebSocket / setInterval / setTimeout / requestAnimationFrame / MutationObserver / IntersectionObserver / localStorage / sessionStorage / document.cookie / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / sendBeacon / 平台操作 | 0 | 0 |
| `host.getTree` | 2 | 2（getTree 守卫 1 + 调用 1；`host.getTree()` 恰 1） |
| `host.` 总计 | 2 | 2（仅 getTree） |
| `addEventListener(` | 3 | 3（toggle click 1 + root pointerdown 1 + document click 捕获 1） |
| `createElement('style')` | 1 | 1 |
| `queueMicrotask` | 3 | 2（typeof 守卫 + 调用；另 1 在头注释） |

- 无定时器/轮询/长连接/观察器/网络；无 localStorage（折叠会话级，design §4.3 v1 明示不持久化）；1 style + 1 root + 1 toggle + 1 document click 捕获（排刷新，排着眼标合并）；无 window 监听。
- viewer.html 全文件零 diff → 无资源面增量；module 只往 #viewport append 自己的根，不改既有节点。

## 6. 非阻断注记 / 高风险残余（不改判定，留盲验）

1. **t116 高风险残余（非阻断，须盲验）**：设计 §4.3 估「条高约 56px 落在台树根边距(顶:80)内，不遮节点」；t113 实测按参考 3 行布局，条高 846px 空态 ≈91 / 带 sub ≈108，≤640 两列 ≈207 —— 均 > 80px。条底可能压住根卡顶（约 11–28px 可视区，z5 拦该处点击/拖拽）。定性为设计高度估算偏低，实现按 design §1.2/§4.2 参考布局忠实落（非数据/逻辑错）；可折叠 pill（~36px）已缓解。本轮机械面未复测真实重叠（无 canvas.js / 真拖拽），建议盲验以真 canvas 量 `#bpv-hero` 底缘 vs 根卡顶缘并测命中；确认重叠则单独立项调布局（缩 tile padding/字号 / 默认折叠 / 改 float 半透明），不重开本修。
2. t116 非阻断标注：折叠态会话级（不写 localStorage，design §4.3 明示 v1 不做持久化）；同步策略「下一次 document click 微任务追平」——本轮 DOM 桩显式验证「树变但无交互时 DOM 不更新」「click 后微任务更新」；零轮询硬约束下接受（design §5.2 诚实偏离实时）。
3. X3 的「深浅两套下对比度可读（截图）」本轮仅做静态 token 检查（value=label-primary / sub=label-tertiary / 环 business→success / 点 tone），未截图/测对比度；留盲验。

## 7. 边界 / 未验项

- 未做：真实浏览器 / UIA / 真网 / 浅深主题截图对比度 / 真实 canvas 节点重叠与拖拽命中（尤其上述条高残余）/ 与 p7/glass 等其它 Wave 模块合并后的观感。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p7-hero-verify.md，commit 到 p7/hero）。
- 判据未改：X1–X5 沿用设计 §6 原文，仅做机械面取证。

## 8. 判定

**PASS —— p7/hero（对象尖 efd7e47）机械面全过：`node --check assets/viewer-hero.js` ×2 exit0；viewer 两段内联编译 OK 2/2；diff 仅 3 个新增档（assets/viewer-hero.js 232 + docs design 142 + docs review 56；viewer.html 零改动、:124 挂载原样）；X1–X5 机械侧逐条对位（独立断言 117 项 exit0）；资源纪律零新增。** 注：X3 对比度与 X4 真实遮挡/命中留盲验；t116 条高残余（高风险、非阻断）未裁决——可进合并/盲验流程，但须带此残余。
