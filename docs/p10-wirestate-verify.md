# P9·E 连线状态色机械验证（p10-wirestate-verify，t145）

- 执行：t145 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p10-wirestate`，分支 `p10/wirestate`，尖 `877db37a33cfb2b09cc114700374f6bb39755c41`（t142 review）；基线 `4dded71`（v41）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer v41 两段内联 script 编译、文件所有权、设计 E1–E5 机械侧（独立静态断言 + DOM 桩行为/属性映射实跑 + 捕获注入 CSS 逐条核对）、资源纪律 grep。真实 Chrome computed style / 动画 / 截图 / 折叠 hover 等交互未跑，本轮不声称（沿用 t139/t142 的 Chrome 实测证据并注明未复测）。
- 本轮唯一产物 = 本报告（commit 到 `p10/wirestate`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；E1–E5 机械侧逐条对位成立；0 阻断；3 条非阻断标注沿 t142 + 设计 §3 触发补漏注记）**

- 语法：`node --check assets/viewer-wirestate.js` 两轮 exit 0；viewer.html 两段内联 script 各 `node --check` exit 0（5478 chars / 96 行、68460 chars / 1329 行；OK 2/2）。
- 所有权：`4dded71..877db37` = A `assets/viewer-wirestate.js` (74/0，5756 B) + A `docs/p10-wirestate-design.md` (119/0) + A `docs/p10-wirestate-review.md` (56/0)；**零共享改动**——viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:128` 与 v41 逐字相同、全文件恰 1 处；`git diff --check` exit 0。
- E1–E5 机械侧（§3）：DOM 桩已知树 → `data-bpv-wire-state` = completed/running/paused/waiting/failed/waiting（N0..N5）、未知状态 N6/缺状态 N7/未知 from NX/无 data-from 全不打、旧属性被 remove；data-keep/data-cross 不匹配；同值不写（refresh sets 0 增）；observer 触发 + queueMicrotask 重打、4 次合 1；换 wires 新 path 有属性；节点缺→remove；无 MO 回退 document click 捕获；无 queueMicrotask 走 Promise；pagehide disconnect；双载幂等；no host/no wires/getTree 抛错不崩。
- CSS：捕获真实注入 CSS raw 1118 chars → 剥注释 1039 chars；5 条状态规则逐条精确（completed 绿 2.2 实线 / running 蓝 2.4 dash 6 5 + bpv-wire-flow 1.2s / paused 琥珀 dash 4 4 / waiting 灰 48% dash 4 4 / failed 红实线）+ @keyframes bpv-wire-flow + prefers-reduced-motion；无 !important、无 display/visibility/data-cross/data-keep/data-active 覆盖、无新 token 定义。
- 独立断言 2 套共 **105 项全过**（static 56 + DOM 桩 49；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：禁型 code 全 0；MutationObserver code 2 = typeof + new（恰 1 实例；raw 5 含注释）、addEventListener code 2（document click 回退 + window pagehide）、innerHTML raw 2/code 0、BpvHost raw 3/code 2、无 timer/fetch/EventSource/WebSocket/存储；style 1；`getTree()` 恰 1 调/次打。
- findings：0 阻断。设计 §3 触发假设不完整（实现用同一 MO 兼 observe #stage class 补漏）为正确修正（§6-1）；另有 t142 的 2 条非阻断标注。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-wirestate.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68460 chars / 1329 行）；全文件 32 个 `<script` = 2 内联 + 30 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check 4dded71..HEAD` | exit 0（无 whitespace 告警） |
| 逐文件尾随空白扫描 | 0 行命中 |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | 3 个新增档（新文件无 hunk）；既有文件零改动 |

## 2. 文件所有权（验证对象 877db37；写报告前）

`git diff --name-status 4dded71..HEAD` + `--numstat`：

    A  assets/viewer-wirestate.js   74/0   (5756 B)
    A  docs/p10-wirestate-design.md  119/0
    A  docs/p10-wirestate-review.md  56/0

- `git diff --name-only 4dded71..HEAD -- assets` → 恰 `assets/viewer-wirestate.js`（纯新增）；其它 assets 零 diff。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（:128 挂载点 v41 既有）。
- commit 分解：`cdd0f6f` 仅 docs/p10-wirestate-design.md；`86cfef7` 仅 assets/viewer-wirestate.js；`877db37` 仅 docs/p10-wirestate-review.md；父链 `cdd0f6f^`==4dded71、`86cfef7^`==cdd0f6f。
- 挂载：viewer.html:128 = `<script defer src="/blueprint-view/assets/viewer-wirestate.js" onerror="/* P9 模块未合并：静默 */"></script>`，与 4dded71:128 逐字相同，全文件恰 1 处。
- 模块触点：只注入自己的 style + 写 `#wires` 内匹配 path 的 `data-bpv-wire-state` 属性；不写既有文本/innerHTML；不碰 canvas 源码。

## 3. E1–E5 逐条对位（设计 §6 原文判据；机械侧）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| E1 | 打属性正确 | 静态：`映射 = {交了:'completed', 在做:'running', 等你:'paused', 等节点:'waiting', 没开始:'waiting', 停了:'failed'}` 逐字；状态Of 由 getTree().nodes[].状态 按 String(node_id) 建，未知不放入；只选 `path[data-canvas-wire][data-from]`；同值不写、无映射 remove。DOM 桩（已知树 N0 交/N1 在做/N2 等你/N3 等节点/N4 停/N5 没开始 + N6 未知态/N7 缺状态/N9 无对应线）：p0..p5 依次 = completed/running/paused/waiting/failed/waiting；p6/p7/pX/pNoFrom 无 attr；pKeep/pCross 无 attr 且 data-keep/data-cross 保留；pStale（旧 completed，from NX）与 pStale2（旧 running，from N6 未知）的旧 attr 被 removeAttribute；p0..p5 各恰 1 次 setAttribute，其余 0；data-canvas-wire/data-from 邻近属性未变；getTree 初始化恰 1 调。 | PASS |
| E2 | 重打时机 | 静态：`new MutationObserver(排)` 1 实例；observe(wires,{childList:true}) + observe(stage,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})；`排` 已排 flag + queueMicrotask（Promise 回退）；无 MO 时 document click 捕获；pagehide once → disconnect。DOM 桩：observer 观测 2 条选项逐字；改树 + fireMO → 微任务前仍未变、await 后 p0..p5 变 failed/completed/(N2 remove)/running/waiting/paused，getTree 恰 +1；同 task 4 次 fireMO 合并为 +1 getTree 并恢复原映射；无变化 fire → getTree +1 但 setAttribute 0 增；换 wires 子节点（新 np0/np1）→ fireMO → 新 path 得 completed/failed；树删 N4 → attr remove；模拟 stage class 变 → 重打；`refresh()` getTree +1 且同值不写；fallback（无 MO）document click 捕获 1（capture=true）/pagehide 1，click → 微任务重打、3 次点击合 1；无 queueMicrotask 环境走 Promise 回退重打成功。 | PASS |
| E3 | CSS 上色 | 捕获真实注入 CSS（raw 1118 / 剥注释 1039 chars）→ 5 条规则逐字：completed 绿 `var(--dsw-alias-state-success-primary,#69db7c)` 2.2 / dash none / animation none；running 蓝 `--dsw-alias-state-business-primary,#4c6ef5` 2.4 / dash `6 5` / `bpv-wire-flow 1.2s linear infinite`；paused 琥珀 `--dsw-alias-state-warn-primary,#ffc078` / dash `4 4`；waiting `color-mix(...--dsw-alias-label-tertiary,#8a8f98 48%,transparent)` / dash `4 4`；failed 红 `--dsw-alias-state-error-primary,#ff8787` / dash none / animation none。`@keyframes bpv-wire-flow { to { stroke-dashoffset: -22; } }`；`@media (prefers-reduced-motion: reduce) { #wires path[data-bpv-wire-state='running'] { animation: none; } }`。选择器 `#wires path[data-canvas-wire][data-bpv-wire-state='…']`（1-2-1）> daglook 的 1-1-1 > 内联 stroke 表现属性（0）→ 无 !important（静态）。**真 Chrome computed（颜色/虚线/动画/盖内联）未复测**（t139/t142 Chrome 实测，照录）。 | PASS（静态面） |
| E4 | 不破坏 | DOM 桩：data-keep/data-cross（无 data-canvas-wire）无 `data-bpv-wire-state`、自身属性保留；data-canvas-wire 无 data-from 未被选；clean CSS 无 `display:`/`visibility:`、无 data-cross/data-keep/data-active 选择器、无 !important；只写 data 属性不改文本/类/其他属性；fallback 不抢正常路径。**真实 hover 跨线 / collapse display:none / 深浅截图未复测**（t139/t142 Chrome 证据引用）。 | PASS（静态面） |
| E5 | 破坏面 / 资源 | diff 仅 3 个新增档（module + docs design/review）；viewer.html 零 diff、:128 挂载行 baseline==HEAD 且唯一；`node --check` exit0；`git diff --check` exit0；DOM 桩：1 style#bpv-wirestate-style（raw 1118 chars）、新文档 created=1（style）、无 warning；export version=1 + refresh；双载幂等（同 export、仍 1 style、1 MO、2 observations、无新监听、getTree 不再调）；无 BpvHost → 无 export/无 style/1 warning；bad host（无 getTree）同；无 #wires → export+style 有、getTree 1 调、无 observer/pagehide、不抛；getTree 抛错 → 捕获 warning 1、仍装 observer、不抛；pagehide once → observer.disconnected true 且监听移除。19 禁型 code 0；MutationObserver 2 文本=typeof+new（构造 1）；addEventListener 2；style 1。 | PASS |

补充：CSS clean 无 `:root`、无自定义属性定义、只消费 dsw 状态 token；`#wires` 状态选择器 5 条 + reduced-motion 1 条；`data-bpv-wire-state` 写入只在 `打()` 一处；`打()` 读 `host.getTree()` 恰 1 次。

## 4. 独立断言脚本（t145 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p10-wirestate-verify-static.mjs` | 56 | PASS exit0 | 所有权（3 新增档、numstat、父链/单档 commit、零共享改动、mount 行）；模块字节 5756/行 74/无尾空；`diff --check` exit0；模块静态（双守卫、v1 export、MAP、打() 选线与同值写/remove、排() 去抖、MO 两 observe 选项、fallback、pagehide、注样式、CSS 关键串）；资源计数（19 禁型 code 0、MO/addEventListener/BpvHost 精确数）。 |
| `p10-wirestate-verify-dom.mjs` | 49 | PASS exit0 | 手写轻量 DOM 桩（含属性选择器 path[data-canvas-wire][data-from]、MutationObserver 记录 observe 调用、doc click/pagehide）；vm 载模块 + getTree 桩：E1 全映射/未知/旧属性清除/keep-cross 不动；E2 observer 触发/微任务去抖/4 次合并/换 wires/节点缺/stage class/无变化不写/refresh；E3 CSS 规则全量（5 状态 + keyframes + reduced-motion + no !important/无禁改属性）；E4 keep/cross/no-from；fallback 无 MO / 无 queueMicrotask；pagehide disconnect；双载幂等；no-host/bad-host/no-wires/getTree 抛错。 |
| `p10-wirestate-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言合计 105 项全过，exit 0 ×2；独立重写（不复用 t139 自验脚本），不改源码。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| fetch( / XMLHttpRequest / EventSource / WebSocket / setInterval / setTimeout / requestAnimationFrame / IntersectionObserver / localStorage / sessionStorage / document.cookie / outerHTML / insertAdjacentHTML / document.write / eval( / sendBeacon / 平台操作 | 0 | 0 |
| innerHTML | 2 | 0 |
| MutationObserver | 5 | 2（typeof + new；构造恰 1 实例；另 3 在注释） |
| addEventListener( | 2 | 2（document click 回退 + window pagehide） |
| BpvHost | 3 | 2（window.BpvHost + 警告文案；另 1 注释） |
| createElement('style') | 1 | 1 |
| console.warn | 2（警定义里） | 2（失败路径） |
| queueMicrotask | 3 | 2（typeof + 调用） |

- 无定时器/轮询/长连接/网络/存储/文本注入；唯一常驻观察器 1 个（pagehide disconnect）；事件监听 2 个（无 MO 时 click 回退条件路径 + pagehide）。
- `addEventListener` total code 2（与 t142 一致）；`document.addEventListener('click', 排, true)` 只在无 MO 分支运行（DOM 桩：正常 env doc click 监听 0；noMO env 恰 1）。
- viewer.html 零 diff → 无资源增量；模块只写 `#wires` 内匹配 path 的 data 属性。

## 6. 非阻断注记（不改判定）

1. **设计 §3 触发假设不完整已由实现补漏（t142 已核）**：设计只写 observe(wires,{childList})；实际 canvas 只在 `线 !== 上回线` 时才 innerHTML 换 wires（在做→交了 ESTYLE 同为 live → 线串不变 → 不触发）。实现用同一 MutationObserver 实例兼 `observe(#stage,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})` 捕砖 class o-态变化；本轮静态确认两 observe 选项逐字、实例仍 1 个；DOM 桩 fireMO 后重打语义验证；t139/t142 Chrome 实测 stage class 变→attr completed→failed。建议设计档后续注记。
2. t142 标注：#stage observe（subtree+attributes class）覆盖面较广（任意 class 变即回调），但 queueMicrotask 合并 + 同值不写 + 打() 轻量，性能可接受；`completed`/`failed` 的 `animation:none` 略冗余（animation 只在 running 规则），防御无害。
3. t142 无其它 findings；无新 token 定义（只用 dsw 状态 token）；`--skin-*`/data-cross/data-keep 等不触碰。

## 7. 边界 / 未验项

- 未做：真实 Chrome computed style（五态 stroke 颜色、stroke-width/dasharray/animationName、CSS 盖内联实测）、hover 跨线高亮、collapse 折叠线 display:none、深浅主题截图、动画流动效果；t139/t142 Chrome 实测被引用但不声称本轮复测。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p10-wirestate-verify.md，commit 到 p10/wirestate）。
- 判据未改：E1–E5 沿用设计 §6 原文，仅做机械面取证。

## 8. 判定

**PASS —— p10/wirestate（对象尖 877db37）机械面全过：`node --check assets/viewer-wirestate.js` ×2 exit0；viewer v41 两段内联编译 OK 2/2；diff 仅 3 个新增档（assets/viewer-wirestate.js 74/0 + docs design 119/0 + docs review 56/0；viewer.html 零改动、:128 挂载原样唯一）；E1–E5 机械侧逐条对位（独立断言 105 项 exit0；CSS raw 1118 / clean 1039）；资源纪律零新增禁型；diff --check exit0。** 带非阻断注记（设计 §3 触发补漏已正确实现、#stage observe 广但可接受、animation none 冗余）；真实 Chrome computed/动画/交互留盲验。
