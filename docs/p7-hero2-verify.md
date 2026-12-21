# P6·X 修 Hero 修复机械验证（p7-hero2-verify，t123）

- 执行：t123 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p7-hero2`，分支 `p7/hero2`，尖 `97509962365a590de0e0254520ff0b24adadd90d`（t122 review）；修复基线 `b3cb237`（4c91900 的父，merge p7/glass；原 v38 基线 59e6ec2）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer.html 两段内联 script 编译、文件所有权、t121 两修（bpv-frame 刷新 / 让位布局）静态侧 + DOM 桩行为实跑、回归 X1–X5 机械不变量、资源纪律 grep。真实浏览器/UIA/真实布局测量未跑，本轮不声称（t121 实测数字沿用、不复测）。
- 本轮唯一产物 = 本报告（commit 到 `p7/hero2`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；t121 两修机械侧全部成立；0 阻断 findings；3 条非阻断标注沿 t122）**

- 语法：`node --check assets/viewer-hero.js` 两轮 exit 0；viewer.html 两段内联 script 各 `node --check` exit 0（5478 chars / 96 行、68460 chars / 1329 行；OK 2/2）。
- 所有权：`b3cb237..9750996` = M `assets/viewer-hero.js` (36/6，232→262 行) + A `docs/p7-hero2-review.md` (46/0)；修复 commit `4c91900` 仅 assets/viewer-hero.js、review commit `9750996` 仅 docs/p7-hero2-review.md；viewer.html / viewer-headerfit.js / index.js / client.js / package.json 零 diff；挂载行 `viewer.html:124` 与基线逐字相同、全文件恰 1 处；`git diff --check` exit 0；写报告前 worktree clean。
- 修1（bpv-frame/load 刷新）：`window.addEventListener('bpv-frame', 排刷新)` 1、`window load` 1、document click 捕获 1 均走既有 `排着` + `queueMicrotask` 去抖；viewer 派发 bpv-frame 在 renderTree 之前（同 task）。DOM 桩：仅 fire bpv-frame → 微任务后 2/2 100% data-done、getTree +1（微任务前 DOM 不动）；同 task 4 次 bpv-frame 合并为 1 次 getTree → 0/3，在做2 等你1；仅 fire load → 2/3 67%、getTree +1；document click 仍 → 1/1；每次刷新 getTree 恰 1 调。
- 修2（hero 让位）：`.bpv-hero` 改 `position:fixed; top:calc(var(--bpv-hf-top, 37px) + 8px)`；`body > #viewport { top: calc(var(--bpv-hf-top, 37px) + var(--bpv-hero-h, 0px) + 16px); }`；根改 append 到 document.body（不在 #viewport）；`new ResizeObserver` 恰 1 观察根；`同步占位` 用 `Math.ceil(getBoundingClientRect().height)` 写 documentElement `--bpv-hero-h`（Math.max 0）；同步折叠/刷新/RO/resize 均调用；pagehide once → disconnect；RO 不可用或构造抛错 → window resize 回退；headerfit 未改（仍写 `--bpv-hf-top`）、viewer 原 `#viewport top:37px` 仍在。DOM 桩：初始 `--bpv-hero-h=109px`（108.38）；RO 回调 36.2→37px、刷新 90.1→91px、回 108.38→109px；折叠点击→data-collapsed+37px、展开→109px；window 监听 1 bpv-frame/1 load/1 pagehide(once)/0 resize；pagehide 后 RO disconnected；无 RO → resize 回退 109→51px；RO 抛错 → 1 warning + resize 回退 109→21px。
- 回归：既有 X1–X5 机械不变量 46 项仍全过（已知树 2/6 33% 在做1 等你1 停着1、全交 100% data-done、未知→没开始、停了桶、空树 0/0、document click 微任务、toggle 折叠双态+折叠中 refresh、pointerdown stopPropagation、双载幂等、no-host/no-viewport/getTree 抛错不崩）。
- 独立断言 2 套共 **136 项全过**（static 69 + DOM 桩 67 = 既有回归 46 + t121 修专项 21；%TEMP%，未入库，exit 0 ×2）；内联编译 OK 2/2。
- 资源纪律：19 个禁型 raw & 剥注释均 0；`addEventListener` 8 = click 2 + pointerdown 1 + window 5（resize 2 回退 + bpv-frame + load + pagehide）；`new ResizeObserver` 恰 1（code 文本 3 = typeof + new + 警告串）；`host.` 共 2（仅 getTree 守卫+调用）；style 1；queueMicrotask code 2；无定时器/网络/SSE/MutationObserver/localStorage。
- findings：0 阻断。非阻断标注 3 条沿 t122（§6）；真实布局数字未复测（§7）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-hero.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；68460 chars / 1329 行）；全文件 27 个 `<script` = 2 内联 + 25 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check b3cb237..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| diff 形状 | 2 档：M assets/viewer-hero.js 36/6、A docs/p7-hero2-review.md 46/0；无其它既有文件改动 |

## 2. 文件所有权（验证对象 9750996；写报告前）

`git diff --name-status b3cb237..HEAD` + `--numstat`：

    M  assets/viewer-hero.js      36/6   (232 → 262 行)
    A  docs/p7-hero2-review.md    46/0

- 基线 `b3cb237` = 修复 commit `4c91900` 的父（`git rev-parse 4c91900^`），分支此前已 merge p7/glass 等；`b3cb237..HEAD` 只含本次修复 + review 档，不把她分支的合并算进来。
- `git diff --name-only b3cb237..HEAD -- assets` → 恰 `assets/viewer-hero.js`；其它 assets 零 diff（含 `viewer-headerfit.js` 未动）。
- `-- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；viewer.html 完全未动。
- commit 分解：`4c91900` 仅 assets/viewer-hero.js；`9750996` 仅 docs/p7-hero2-review.md。
- 挂载：viewer.html:124 = `<script defer src="/blueprint-view/assets/viewer-hero.js" onerror="/* P6 模块未合并：静默 */"></script>`，与 b3cb237:124 逐字相同，全文件恰 1 处。
- 模块触点（静态）：`getElementById` 仅 `bpv-hero-style` + `viewport`；`host.` 仅 getTree（守卫+调用）；未碰 headerfit 文件（其 `--bpv-hf-top` 由 headerfit 自己 `documentElement.style.setProperty` 写，viewer-headerfit.js 原样）。

## 3. t121 两修 / 回归 / 资源 逐条对位（机械侧）

| # | 判据（据 t121 修复陈述 + t122 review） | 本轮机械证据 | 判定 |
|---|---|---|---|
| F1 | 修1：bpv-frame（+load）事件驱动刷新，沿用 queueMicrotask 去抖，零定时器 | 静态：window `bpv-frame`→排刷新 1、window `load`→排刷新 1、document click 捕获 1；`if (排着) return;` + `queueMicrotask(run)` + Promise 回退；viewer.html 中 dispatch bpv-frame 在 renderTree 之前（同 task → 微任务读已更新树）。DOM 桩：fire bpv-frame 前 DOM 1/2，微任务后 2/2 100% data-done、getTree 恰 +1；4 次 bpv-frame 同 task 合并 +1 → 0/3、在做2、等你1；fire load → 2/3 67%、+1；document click 仍 → 1/1；DOM 桩全程 getTree 18 次，均为启动/refresh/click/bpv-frame/load。 | PASS |
| F2 | 修2：hero 移出 #viewport 挂 body、fixed 定位、RO 测高写 --bpv-hero-h、body > #viewport 让位（headerfit 不改） | 静态：`.bpv-hero { position:fixed; top:calc(var(--bpv-hf-top, 37px) + 8px); left:8px; right:8px; z-index:5;`，旧 absolute top:8px 已去；`body > #viewport { top: calc(var(--bpv-hf-top, 37px) + var(--bpv-hero-h, 0px) + 16px); }`；`document.body.appendChild(根)`、旧 `vp.appendChild(根)` 已去；仍保留 `#viewport` 存在性闸；`new ResizeObserver` 恰 1 + observe(root) + 回调 同步占位；同步占位 `Math.ceil(根.getBoundingClientRect().height)` → `Math.max(0,h)+'px'` 写 documentElement `--bpv-hero-h`；`同步占位` 文本 6 处 = 定义 1 + 带括号调用 3（同步折叠 chev 之后 / 刷新 更新之后 / RO 回调）+ resize handler 2（RO 缺失/抛错回退）；RO 失败 catch 警告 + 占位观=null + window resize；pagehide once → disconnect；headerfit 文件零 diff 且仍写 `--bpv-hf-top`；viewer 原 `#viewport top:37px` 仍在。DOM 桩：根 parent=document.body 且不在 viewport.children；RO 1 个只观察根；`--bpv-hero-h` 初始 109px；RO 高 36.2→37px；refresh 高 90.1→91px；回 108.38→109px；折叠点击→data-collapsed+37px、展开→109px；window 监听 1 bpv-frame/1 load/1 pagehide(once)/0 resize；pagehide 后 RO.disconnected=true；无 RO → window resize 1 个 + 109→51px；RO 构造抛错 → 1 warning(ResizeObserver 失败)+resize+109→21px；重载不加 RO/监听/style/root。 | PASS |
| F3 | 回归：既有 X1–X5 机械不变量不被修复打破 | 旧 46 项 DOM 断言全部复跑通过（root 从 viewport 改挂 body 的预期更新后）：已知树 2/6 33% dash 33 100 pathLength 100；在做1/等你1/停着1（停了0·没开始1）、进度副 在做1·等你1·等节点1；全交 2/2 100 data-done=true；未知状态→没开始；停了桶；空树 0/0 0% 空 sub；getTree 抛错→0/0；document click 微任务 + 连点合并 + 无交互不更新；toggle 折叠双态/折叠中 refresh 更新 summary/点 grid 主体不折叠/pointerdown stopPropagation；双载幂等；no-host / no-viewport 不崩。 | PASS |
| F4 | 资源 / XSS：不新增禁型；新增仅 1 RO + window 级事件 | 19 禁型 raw & 剥注释均 0（含 fetch(/XMLHttpRequest/EventSource/WebSocket/setInterval/setTimeout/rAF/MutationObserver/IntersectionObserver/localStorage/sessionStorage/cookie/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/sendBeacon/平台操作）；`host.` 2（仅 getTree）；`addEventListener` 8 = click 2 + pointerdown 1 + window 5；`new ResizeObserver` 1；`queueMicrotask` code 2；style 1；无 window 之外的泄漏面；viewer.html/headerfit 零 diff。 | PASS |

补充行号（viewer-hero.js，262 行）：守卫/常量 :11-27；注样式 :37-80；读树算数 :82-103；建 :105-178（body append :176）；同步折叠 :180-189；同步占位 :191-197；更新 :199-220；刷新 :222-227；排刷新 :229-235；启动/RO/监听 :237-258；导出/启动调用 :260-261。

## 4. 独立断言脚本（t123 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p7-hero2-verify-static.mjs` | 69 | PASS exit0 | 所有权（基线=b3cb237=4c91900^、2 档、commit 分解、零共享改动、headerfit 零 diff、mount 行）、修1 静态（bpv-frame/load/click、去抖、viewer 派发顺序）、修2 静态（fixed CSS、body>#viewport、body append、RO/回退/占位/同步折叠/刷新/回调）、回归静态（筛选/6 态/pct/全交/4 卡/DOM 结构/环/折叠/主题 token）、资源计数。 |
| `p7-hero2-verify-dom.mjs` | 67 | PASS exit0 | 手写轻量 DOM 桩（document/element/SVG/ResizeObserver/style/getBoundingClientRect，无 jsdom）：vm 载模块 + getTree 桩；既有 X1–X5 回归 46 项 + t121 修专项 21 项（bpv-frame/load 触发与合并、占位写入与 RO 回调、折叠/刷新同步写、监听计数、pagehide disconnect、RO 缺失/抛错回退、重载幂等）。getTree 共 18 次调用。 |
| `p7-hero2-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 两套断言合计 136 项全过，exit 0 ×2；独立重写（DOM 套沿用 t119 自建桩并补 RO/window/style 桩），不改源码。

## 5. 资源纪律 grep（模块；viewer.html / headerfit 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| 19 禁型：fetch( / XMLHttpRequest / EventSource / WebSocket / setInterval / setTimeout / requestAnimationFrame / MutationObserver / IntersectionObserver / localStorage / sessionStorage / document.cookie / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / sendBeacon / 平台操作 | 0 | 0 |
| `host.` / `host.getTree` | 2 / 2 | 2 / 2（守卫 1 + 调用 1；`host.getTree()` 恰 1） |
| `addEventListener(` | 8 | 8 = click 2 + pointerdown 1 + window 5 |
| `window.addEventListener(` | 5 | 5 = resize 2（回退：else + catch）+ bpv-frame 1 + load 1 + pagehide 1 |
| `document.addEventListener(` | 1 | 1（click 捕获） |
| `new ResizeObserver(` | 1 | 1（`ResizeObserver` 文本 code 3 = typeof + new + 警告串） |
| `queueMicrotask` | 4 | 2（typeof + 调用；另 2 在注释） |
| `createElement('style')` | 1 | 1 |
| `getBoundingClientRect` / `style.setProperty` | 1 / 1 | 1 / 1 |

- 新增资源即设计所需：1×ResizeObserver(hero)（pagehide disconnect）、window 监听 bpv-frame/load/pagehide（+ RO 缺失/失败才加 resize）；无定时器/轮询/长连接/observer(Mutation/Intersection)/网络/存储；无 window 之外的泄漏面。
- viewer.html 与 headerfit 全文件零 diff → 无资源增量；模块只 append 自己的根到 body。

## 6. 非阻断标注（沿 t122，不改判定）

1. `--bpv-hero-h` 回退 0 → #viewport top 短暂 = hf+16（hero 与 viewport 顶部瞬态重叠）；`同步占位` 在建()/刷新() 内同步执行（defer 脚本、首绘前）即写正，极小瞬态。本轮 DOM 桩初始加载后 `--bpv-hero-h` 已是 109px（108.38），未能复现首帧瞬态，留盲验。
2. hero 依赖 headerfit 的 `--bpv-hf-top`（无 headerfit 时回退 37px）——跨模块弱耦合；headerfit 文件本轮零 diff，已静态确认它仍写 `--bpv-hf-top` 且 viewer 原 `#viewport top:37px` 仍在。
3. `body > #viewport` 规则随模块样式始终注入（不随媒体查询；模块缺席即不注入），为 hero 自带间距，无副作用。

## 7. 边界 / 未验项

- 未做：真实浏览器 / UIA / 真实布局测量（t121 报告的 846/1200/609/360 的 hero top/bottom、#viewport top、hitHero、grid 列数等本轮未复测；只做静态 CSS 规则 + DOM 桩行为验证）；截图对比度未复核。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p7-hero2-verify.md，commit 到 p7/hero2）。
- 判据未改：按 t121 修复陈述 + t122 review 提炼机械判据（F1–F4），未改任何既定 X 判据。

## 8. 判定

**PASS —— p7/hero2（对象尖 9750996；修 commit 4c91900；基线 b3cb237）机械面全过：`node --check assets/viewer-hero.js` ×2 exit0；viewer 两段内联编译 OK 2/2；diff 仅 M assets/viewer-hero.js 36/6（232→262 行）+ A docs/p7-hero2-review.md；viewer.html / headerfit 零改动、:124 挂载原样；t121 两修（bpv-frame/load 刷新、body+RO+--bpv-hero-h 让位）机械侧全部对位；回归 46 项仍过；独立断言 136 项 exit0；资源零新增禁型。** 真实布局实测留盲验（§7）。
