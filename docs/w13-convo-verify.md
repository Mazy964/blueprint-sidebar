# W13·C 对话阅读面机械验证（w13-convo-verify，t174）

- 执行：t174 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p13-convo`，分支 `p13/convo`，尖 `1a030e56eb2382be6bf018998d4347715ee1f5eb`（t173 review）；实现 `15164be`，设计 `5a59b81`（134 行）。W13-C 范围 `5a59b81..HEAD`。
- 范围：机械验证（不改代码）——`node --check assets/viewer-convo.js` ×2、viewer v43 两段内联 script 编译、文件所有权、设计 C1–C5（独立静态断言 62 + DOM 桩行为 40 + 捕获 CSS 2,306 chars 关键令牌核对）、资源纪律 grep。**未跑**真实 Chrome/CDP 点击、真实 Esc 键盘、渲染截图；t172 的 VM DOM 38/38、t173 review PASS 仅作旁证引用，不声称本轮复测。
- 本轮唯一产物 = 本报告（commit 到 `p13/convo`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；C1–C5 逐条对位；0 阻断 findings；2 条非阻断标注沿 t173）**

- 语法：`node --check assets/viewer-convo.js` ×2 → exit 0；viewer.html 内联 2 段各 exit 0（5580 chars/96 行；69386 chars/1350 行）；scriptTags=34（2 内联 + 32 外链）。
- 所有权：`5a59b81..1a030e5` = A `assets/viewer-convo.js` 271/0（12913 B）+ A `docs/w13-convo-review.md` 42/0；设计 5a59b81 仅 docs/w13-convo-design.md（134 行）；实现 15164be 仅 module；review 1a030e5 仅 review；**viewer.html 零 diff、:132 挂载行 baseline==HEAD 原样且唯一**；assets 只新增该 module；`git diff --check` exit 0；写报告前 clean。
- 独立断言合计 **102 项 exit 0**（static 62 + DOM 桩 40）；捕获 style textContent 2,306 chars（玻璃 dialog `--at-surface-card/--at-border-glass/--at-radius-card/--at-shadow-card`；金纸条 `--st-ask-paper #FFF0E6` / `--st-ask-rail #F2601C`；`.bpv-convo-said` `white-space: pre-wrap`；`overflow-y:auto`；`::backdrop`）。
- DOM 桩覆盖：C1 双击砖开 dialog（捕获 phase）/无会话 warn/空白无反应/单击既有 listener 仍触发/双载幂等/缺 host 三接口 no-op；C2 唯一 GET URL+opts（0 POST）、`data.ok=false`/HTTP 500/坏 JSON/网络断 note、空会话 note 原文、无输入控件；C3 message(user/assistant 取 text) → p；turn_tail → hr；ask → 金纸条（question 4 行 + approval 兜底）；其余类型跳过；C4 ×/backdrop/内点不关/Esc-close 事件/换碑 stale/项目切走（fetch 后与 JSON 后）/在途关闭/连开只留最新/showModal 抛错清理；C5 1 style+1 stage dblclick(capture)、add/remove 干净、无残留。
- 资源：fetch 仅 1 处（唯一 GET）；0 POST/0 轮询/0 定时器/0 observer/0 自有 XMLHttpRequest/EventSource/WebSocket；innerHTML code 0（raw1 注释）；addEventListener 4（stage dblclick + close btn click + dialog click + dialog close）；createElement 13、textContent code 9、URLSearchParams 1、preventDefault/stopPropagation 0。
- findings：0 阻断。非阻断 2 条沿 t173（data.note 在 entries 前短路；问文多层兜底）；§6。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-convo.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5580 chars / 96 行；69386 chars / 1350 行）；全文件 34 个 `<script` = 2 内联 + 32 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check 5a59b81..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| 模块 | 271 行 / 12913 B / 无尾随空白 / IIFE 收尾 |
| 分支 diff | 仅 2 个新增档（无既有文件修改/删除） |

## 2. 文件所有权（验证对象 1a030e5；写报告前）

`git diff --name-status 5a59b81..HEAD` + `--numstat`：

    A  assets/viewer-convo.js    271/0   (12913 B)
    A  docs/w13-convo-review.md   42/0

- commit 分解：`5a59b81` 仅 docs/w13-convo-design.md（134 行）；`15164be` 仅 assets/viewer-convo.js；`1a030e5` 仅 docs/w13-convo-review.md；父链 15164be^==5a59b81、1a030e5^==15164be、5a59b81^==2fab3c8。
- `git diff --name-only 5a59b81..HEAD -- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（v43 :132 挂载点既有）；assets 仅新增 viewer-convo.js。
- 挂载：viewer.html:132 = `<script defer src="/blueprint-view/assets/viewer-convo.js" onerror="/* P11 模块未合并：静默 */"></script>`，与 5a59b81:132 逐字相同、全文件恰 1 处。

## 3. C1–C5 逐条对位（设计 §4 原文判据；静态 + DOM 桩）

| # | 判据 | 本轮机械证据 | 判定 |
|---|---|---|---|
| C1 | 入口/幂等 | DOM 桩：载入后恰 1 个 `#stage` dblclick 监听（capture=true）；点击砖内 span（经 closest `.nbrick[data-brick]`）→ dialog#bpv-convo-dialog.bpv-convo 打开（showModal 1 次、open=true、恰 1 dialog、title `N1 · 有会话`、aria-label 对话阅读、close 钮 ×）、fetch 1 次。无会话砖 / 未知 data-brick → status `这个节点还没开对话` warn 不开窗（fetch 0）；空白 stage → 无 dialog/status/fetch；handler 不 preventDefault。单击砖：预置 click listener 仍触发、无 dialog/fetch、stage 无 click 监听、静态 preventDefault/stopPropagation 0（模块不碰既有 open-session 单击链）。双载幂等（同 export、1 style、1 dblclick、无新元素）；host 缺 getTree/getProject/status 任一或 none → 无 export/style/listener（1 info）。 | PASS |
| C2 | 数据/只读 | DOM 桩：每次打开恰 1 次 `fetch('/studio/api/history?session=S1&要=对话&首屏=1', {credentials:'same-origin',cache:'no-store'})`，options 无 method（GET；静态 `method:` 0、fetch 调用全文 1）、0 POST；加载占位「读对话…」；dialog 内 input/textarea/select 全 0；渲染后再等无第二次 fetch。错误如实 note：data.ok=false message「项目权限被拒绝」→ note；HTTP 500 → note「读对话失败：HTTP 500」；坏 JSON →「读对话失败：响应不是合法 JSON」；fetch reject「网络断」→「读对话失败：网络断」；空会话 data.note 原文逐字显示且无 said；data.ok=true entries=[] → body 清空不崩。 | PASS |
| C3 | 渲染 M1 | DOM 桩喂 9 条 entries：`message` user「你好，总管」→ p.bpv-convo-said(data-role=user)；assistant content=[text,thinking,text] → p(data-role=assistant) 文本「第一段\n第二段」；role=system / 只有空白 text → 跳过；`blueprint.turn_tail` → hr.bpv-convo-tail aria-hidden；`blueprint.ask` kind=question questions[header 确认/question 选哪个？/detail 细节/options 甲、乙、丙] → div.bpv-convo-ask(+data-kind=question) → head「等你回答」+ body「确认\n选哪个？\n细节\n甲 / 乙 / 丙」；approval toolName rm/reason 危险 → body「它要用 rm。准不准？\n危险」；group_head/tool_result 等跳过 → body 恰 5 个 children（p,p,hr,ask,ask）且顺序正确；被跳过的系统/过程文本不出现。静态 CSS：`.bpv-convo-said` pre-wrap、`.bpv-convo-body` pre-wrap、ask 金纸条 border-left/background、`.bpv-convo-ask-head` 等你回答。 | PASS |
| C4 | 关闭/stale | DOM 桩：× click → dialog.close→close 事件→remove（无 .bpv-convo）；再开 → 点击 dialog 内部 child（target!==dialog）不关；`click` target===dialog（backdrop）→ close 移除；Esc native 路径以 `dlg.close()`/close 事件模拟 → 清理移除。连开两块砖（N1→N3，慢响应）：旧 dialog 关闭移除、只余 1 个新 dialog；旧响应 resolve 后不写新 dialog（仍占位、无 said），新响应才绘「新内容」；旧 dialog 无 said。项目切走：fetch 未回时切 P1→P2 → dlg.close/移除、无 said；fetch 已回但 resp.json() 在途时切 → 同样关/删、无 said；fetch 在途点 × 关闭 → 响应回来也不重画、不重挂。showModal 抛错 → dialog 移除 + status error「打开对话阅读失败…」、0 fetch、不抛。 | PASS |
| C5 | 破坏面/资源 | 所有权见 §2（W13-C 范围 2 新档、viewer.html 零 diff、:132 挂载原样唯一、diff --check exit0）；node --check ×2 + 内联 OK 2/2；DOM 桩：1 style（2306 chars）、1 stage dblclick capture、无 stage click 监听；dblclick 不 preventDefault；4 个 addEventListener（1 stage dblclick + 3 个新 dialog 内部）随 dialog remove 无残留，关闭后 doc.body 只剩 stage、无 .bpv-convo；重载幂等；静态资源：fetch raw1/code1；XMLHttpRequest/EventSource/WebSocket/定时器/rAF/MutationObserver/IntersectionObserver/localStorage/sessionStorage/cookie/innerHTML code/eval/sendBeacon 全 0（innerHTML 仅头注释 1）；createElement 13、textContent code 9、querySelector 3、setAttribute 5、URLSearchParams 1。 | PASS |

补充：`读()` 的静态顺序为 fetch → `活` → `项目切走` → resp.ok → json → `活` → `项目切走` → data.ok → note → draw（`if (!活(dlg)) return;` 4 处：fetch catch、fetch 后、json catch、json 后；`项目切走` 调用 2 处）；`活(dlg)` = 当前.dialog===dlg && dlg.open!==false && dlg.isConnected!==false；`项目切走` 比对 host.getProject() !== 快照 → dlg.close()。

## 4. 独立断言脚本（t174 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w13-convo-verify-static.mjs` | 62 | PASS exit0 | 所有权（2 新档、numstat、父链/单档 commit、设计 134 行、零共享改动、mount 行）；module 271 行/12913 B/无尾空/diff --check；守卫+export；样式令牌；入口（dblclick capture/closest/节点Of/无会话 warn/无 preventDefault）；dialog 结构与 showModal/close/cleanup；`开()` 旧 close 顺序；`读()` 唯一 fetch URL/options/4 活守卫/2 项目切走/错误 note 分支/顺序；draw message 分流 text/turn_tail/ask；问文兜底；写note；资源计数。 |
| `w13-convo-verify-dom.mjs` | 40 | PASS exit0 | 轻量 DOM 桩（dialog showModal/close/close event/isConnected、closest、事件、fetch deferred）：C1 双击入口/无会话/空白/单击不动/双载/缺 host；C2 唯一 GET、opts、错误四种 + 空 note + 空 entries；C3 9 条 entries 顺序/文本/角色/tail/ask question+approval/跳过；C4 ×/内点/backdrop/Esc-close/换碑 stale/项目切走两次/在途关闭/showModal 错；C5 1 style/1 listener/无残留。 |
| `w13-convo-verify-inline.mjs` | — | OK 2/2 exit0 | viewer v43 内联 2 段抽取 + node --check。 |

- 合计 102 项全过，exit 0 ×2；独立重写（不复用 t172 自验），不改源码。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| fetch( | 1 | 1（唯一 GET 调用点） |
| XMLHttpRequest / EventSource / WebSocket / setTimeout / setInterval / requestAnimationFrame / MutationObserver / IntersectionObserver / localStorage / sessionStorage / document.cookie / eval( / sendBeacon / 平台操作 | 0 | 0 |
| innerHTML | 1 | 0 |
| addEventListener( | 4 | 4（stage dblclick + close click + dialog click + dialog close） |
| BpvHost | 2 | 2 |
| createElement / textContent / querySelector / setAttribute | 13 / 10 / 3 / 5 | 13 / 9 / 3 / 5 |
| URLSearchParams | 1 | 1 |
| preventDefault / stopPropagation | 0 | 0 |

- 无轮询/观察器/定时器/存储/其他网络；唯一网络是打开时的 history GET（同源、no-store）。每次打开新增 1 个 dialog，关闭 remove；style 与 stage dblclick 监听 1 次幂等。
- `method:` 静态 0 处 → fetch 用默认 GET，无 POST；dialog 内无 input/textarea/select（只读无输入）。

## 6. 非阻断注记（沿 t173，不改判定）

1. `if (data.note) { 写note(dlg, data.note); return; }` 在绘制 entries 前短路——若未来服务端在带 entries 时也返回截断类 note，entries 会被遮；按 design §1 取证（note=空会话）当前正确。
2. 问文(entry) 对 approval/question/text 做多层兜底，shape 变化时不抛、兜底返回「（问题正文缺失）」，如实。

## 7. 边界 / 未验项

- 未做：真实 Chrome 的 dblclick 原生事件流（两次单击先行触发 open-session 的已知代价）、真实 Esc/cancel 键盘、backdrop 命中、CSS computed/截图、鼠标拖拽/选中/折叠交互、Network 面板实观；本轮为静态断言 + 手工 DOM 桩语义验证（Esc 以 `dlg.close()` 的 close 事件路径模拟）。
- 单击仍 open-session 导航未在真实 viewer 复测；本轮只验证模块不加 click 监听、不 preventDefault/stopPropagation，且预置 click listener 仍触发（t173 review 已核既有链原样）。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/w13-convo-verify.md，commit 到 p13/convo）。
- 判据未改：C1–C5 沿用设计 §4 原文，仅做机械面取证。

## 8. 判定

**PASS —— p13/convo W13·C（实现 15164be，review 1a030e5，设计 5a59b81）机械面全过：module node --check ×2 exit0；viewer v43 内联 2 段 OK 2/2；W13-C diff 仅新增 assets/viewer-convo.js 271/0（12913 B）+ docs/w13-convo-review.md 42/0，viewer.html 零改动、:132 挂载原样唯一；C1–C5 对位（独立断言 102 项 exit0：static 62 + DOM 桩 40；CSS 2306 chars）；资源纪律零禁型；diff --check exit0。** 2 条非阻断注记沿 t173；真实 Chrome/Esc 交互留盲验。
