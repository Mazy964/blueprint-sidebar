# W11·P0 项目一致性家族机械验证（w11-p0-verify，t158）

- 执行：t158 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p11-reviewfix`，分支 `p11/reviewfix`，尖 `0ce883f117c298b074ed44e08e5f2a4086bebca5`（t157 review）；P0 基线 `d3e58a9`（t155 设计）。
- 范围：机械验证（不改代码）——`node --check` 内联 ×2 段 ×2 轮、文件所有权、设计 P0 判据（loadTree stale 守卫 / operate·标记·选节点·说话提交四处快照复核 / F3 skipRead / selectProject 不改）的独立静态切片断言、diff 添加行白名单、资源纪律 grep。**未跑**慢网快切动态复现/浏览器运行（t156 自跑隔离动态 22/22、t157 review PASS 沿用为旁证，不声称本轮复测）。
- 本轮唯一产物 = 本报告（commit 到 `p11/reviewfix`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；W1–W5 静态判据逐条对位；0 阻断；2 条非阻断标注沿 t157）**

- 语法：viewer.html 内联 2 段（第一段 5478 chars/96 行不变；第二段 68460→**69443 chars/1346 行**，+983 chars）各 `node --check` exit 0；连跑 2 轮 OK 2/2 ×2。
- 所有权：`d3e58a9..0ce883f` = M `viewer.html` (29/12) + A `docs/w11-p0-review.md` (48/0)；设计档 `docs/w11-reviewfix-design.md` (144 行) 在基线 d3e58a9；其它文件（assets/index.js/client.js/package.json 等）零 diff；`git diff --check` exit 0；写报告前 worktree clean。
- 静态判据（§3）：`loadTree` 仅加 1 行 stale 守卫（去掉该行后与基线函数逐字相等；顺序 raw 判空 → 守卫 → renderTree）；`var 项目 = streamProject` 1→7（+6 新快照：operate/标记/全部暂停/全部开始/选节点/说话 + 既有删节点流 1）；`项目 !== streamProject` 0→6；`loadTree(项目)` 0→6、`loadTree(streamProject)` 12→8；`skipRead` 4 处文本（签名 + `if (!skipRead)` + 2 注释）；`operate(` 4 处 = 定义 1 + onToggle 2 参调用 1 + 批量 `true` 调用 2；`selectProject` 与基线 **逐字相同**（early-return 保留）。
- 所有权范围：16 个 `-U0` hunk 的新行区间全部落在 7 个被改函数内；29 个新增行全部命中 P0/F3 白名单；基线→HEAD 的 10 个危险 API 计数逐个持平（fetch 6、setTimeout 2、setInterval 1、rAF 4、MutationObserver 6、EventSource 2、WebSocket 0、innerHTML 1、localStorage 4、eval( 0），新增行 0 命中。
- 独立静态断言 1 套 **72 项全过**（%TEMP%，未入库，exit 0）；内联编译 OK 2/2 ×2。
- findings：0 阻断。2 条非阻断标注沿 t157（A→B→A 同项目旧响应瞬态、删节点流等既有非快照 loadTree 窄窗仅 status 文案），§6。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；69443 chars / 1346 行）；全文件 32 个 `<script` = 2 内联 + 30 外链 |
| 两段内联 `node --check`（第 1 轮） | exit 0 ×2（OK 2/2） |
| 两段内联 `node --check`（第 2 轮） | exit 0 ×2（OK 2/2） |
| `git diff --check d3e58a9..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| viewer.html 行数 | 基线 → HEAD **+17 行**（+29 / −12） |
| `-U0` hunk | 16 片段（全部落在 7 个被改函数内，§3） |

## 2. 文件所有权（验证对象 0ce883f；写报告前）

`git diff --name-status d3e58a9..HEAD` + `--numstat`：

    M  viewer.html                 29/12
    A  docs/w11-p0-review.md        48/0

- `d3e58a9` 设计 commit 仅 docs/w11-reviewfix-design.md（144 行，本基线自带）；`3fe552e` 实现 commit 仅 viewer.html（+29/−12）；`0ce883f` review commit 仅 docs/w11-p0-review.md。
- 父链：`3fe552e^` == d3e58a9。
- `git diff --name-only d3e58a9..HEAD -- assets index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；唯一被改的既有文件 = viewer.html。
- 本轮 P0 范围只有 viewer.html；无新增 assets、无新挂载点、无其它模块改动。

## 3. W1–W5 静态判据逐条对位（据设计 §1 P0 + t156 实现陈述）

| # | 判据 | 本轮机械证据 | 判定 |
|---|---|---|---|
| W1 | `loadTree` stale 守卫（总根修） | 抽取 `async function loadTree(projectPath)`（HEAD :564-581）：`if (projectPath !== streamProject) return false;` 恰 1 处，位于 `if (!raw) { … return false; }` 之后、`return renderTree(raw, projectPath, baseName(projectPath));` 之前；基线该函数无此守卫；**把 HEAD 函数删去这一行后与基线函数逐字相等**（只增 1 行、其余零改）；`loadTree` 内 `streamProject` 仅守卫这 1 处；fetch URL 仍用 projectPath（`{ 项目: projectPath, 要: '树', 首屏: '1' }`）→ 迟到响应被丢、当前项目画面不被旧项目覆盖；`projectPath !== streamProject` 全文恰 1 处。 | PASS |
| W2 | operate / 标记节点 / 选节点 / 说话提交 四处快照+复核 | **operate**（:1106-1122）：签名 `(number, action, skipRead)`；首句 `var 项目 = streamProject` → `if (!项目)` → `key = 项目 + '|' + number` → `await 平台操作({动作…, 编号})`（payload 未改）→ 失败原样 → `if (项目 !== streamProject) return true;` → `if (!skipRead) { var 读好了 = await loadTree(项目); if (读好了) status(…); }` → return true；顺序索引齐全、无 `loadTree(streamProject)`。**标记节点**：首句快照 → `status 正在标记` → `await 平台操作({动作:'标记',…})` → `if (!果.ok)` → `档` → guard → `loadTree(项目)` → `if (读好了) status`。**选节点**：首句快照（在 找节点 之前）→ await 开对话 → 外部/没会话分支 → `try postMessage(open-session…) catch`（导航**在 guard 之前**照发）→ guard → `if (刚开对话) { var 读好了 = await loadTree(项目); if (读好了) status }`。**说话提交**：首句快照 → await 平台操作 → 失败 return 原样 → `var 会话` / `最近节点` → `try dlg.close()` → `if (会话) try postMessage` → guard → `loadTree(项目)` → `if (读好了) status`。四处 guard 各 1、return 值正确、均无 `loadTree(streamProject)`。 | PASS |
| W3 | F3 批量 skipRead | `if (!skipRead)` 全文恰 1 处（在 operate 内）；`skipRead` 文本 4 = 签名 + if + 2 条 F3 注释；`operate(` 4 处 = 定义 + onToggle 2 参（`void operate(String(number), action);` 无 true）+ 全部暂停/全部开始各 1 处 `operate(String(n.号), 'stop'/'start', true)`。**全部暂停**（:1137-1147）：`们` 过滤 在做 & `if (!们.length)` → `var 项目 = streamProject` → `Promise.all(们.map(operate(...,'stop',true)))` → guard → `var 读好了 = await loadTree(项目);`（函数内仅 1 处）→ `var 成 = 果们.filter(Boolean).length;` → `if (读好了) status(成 + '/' …)`. **全部开始**（:1148-1160）同构（filter 没开始/停了 → `'start', true` → guard → 1× `loadTree(项目)` → 成 → if (读好了) status）。两函数均无 `loadTree(streamProject)`、guard 在 Promise.all 之后 loadTree 之前。 | PASS |
| W4 | selectProject 不改 + 范围不越界 | `function selectProject(path)` 在 BASE 与 HEAD 抽取文本**逐字相等**；仍含 `if (current && current.key === path) return;` 与 `loadTree(path);`（设计 §1.2「不改」成立）。6 个新 guard + 6 个新 snapshot + 6 个 `loadTree(项目)` 恰好分布在 operate/标记/全部暂停/全部开始/选节点/说话提交六个函数；`var 项目 = streamProject` 7 = 新 6 + 删节点流既有 1。16 个 `-U0` hunk 的新行区间（578；1106-1120；1126-1146；1153-1159；1451-1481；1561-1581）全部落在上述 7 个函数行区间（loadTree 564-581 / operate 1106-1122 / mark 1125-1134 / stopAll 1137-1147 / startAll 1148-1160 / select 1450-1484 / say 1560-1583）。29 个新增行逐行命中 P0/F3 白名单（W11·P0 / F3 / skipRead / loadTree(项目) / 读好了 / 项目 snapshot / key / `项目 !== streamProject` / 闭括号），无无关新增；移除 12 行均为被替换的旧行。 | PASS |
| W5 | 破坏面 / 资源不变 | diff 仅 viewer.html + docs review；其它文件零 diff；`git diff --check` exit0；基线→HEAD 危险 API 计数逐个持平：fetch( 6→6、setTimeout 2→2、setInterval 1→1、requestAnimationFrame 4→4、MutationObserver 6→6、EventSource 2→2、WebSocket 0→0、innerHTML 1→1、localStorage 4→4、eval( 0→0；29 个新增行 0 命中这些模式；无新挂载/新资源/新网络调用。 | PASS |

补充：HEAD 关键计数 = `var 项目 = streamProject` 7、`项目 !== streamProject` 6、`loadTree(项目)` 6、`loadTree(streamProject)` 8、`skipRead` 4、`if (!skipRead)` 1、`operate(` 4；BASE 对应 1 / 0 / 0 / 12 / 0 / 0 / 4。

## 4. 独立静态断言脚本（t158 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w11-p0-verify-static.mjs` | 72 | PASS exit0 | 所有权/numstat/父链/单档 commit/零共享改动/diff --check/行数 +17；7 个函数切片抽取；hunk 新区间落在 7 函数内；29 新增行白名单；W1 守卫位置与「删该行=基线」；W2 四处快照/await/guard/loadTree 顺序与 payload 不变；W3 skipRead/3 个 operate 调用点/两批量函数一次 loadTree；W4 selectProject 逐字相等/计数分布；资源计数与新增行禁型。 |
| `w11-p0-verify-inline.mjs` | — | OK 2/2 ×2 轮 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 静态断言独立重写（不复用 t156 自验脚本），不改源码。

## 5. 资源 / 危险 API 检查（viewer.html 基线→HEAD）

| 模式 | 基线 | HEAD | 新增行命中 |
|---|---:|---:|---:|
| `fetch(` | 6 | 6 | 0 |
| setTimeout / setInterval / requestAnimationFrame | 2 / 1 / 4 | 2 / 1 / 4 | 0 |
| MutationObserver / EventSource / WebSocket | 6 / 2 / 0 | 6 / 2 / 0 | 0 |
| innerHTML / localStorage / eval( | 1 / 4 / 0 | 1 / 4 / 0 | 0 |

- 计数为整份 viewer.html 文本（含既有内联脚本/注释）的静态命中，全部持平 → 无新增资源/网络/观察器/存储/注入面。

## 6. 非阻断注记（沿 t157，不改判定）

1. **A→B→A 同项目旧响应瞬态**：`loadTree` 守卫按「当前 streamProject」判，不区分先后两次 A 请求——切回 A 后，切走前发起的旧 A 响应也会通过守卫并先渲染，随后新 A 覆盖（短暂瞬态；B8 sig 去重可减，非跨项目污染）。不阻塞。
2. **既有非快照 loadTree 窄窗**：删节点流等既有操作用 `loadTree(streamProject)`（当前项目）而非 `loadTree(项目)`（快照）；已有「确认框开着切项目即 return」前置守卫，POST 后切走的极窄窗只可能影响成功 status 文案，无害；设计 §1.2 未纳入。不阻塞。
3. t156 报告提到「5 个快照」；本机实测 HEAD 的 `var 项目 = streamProject` 为 7 处 = 本轮新增 6（operate/标记/全部暂停/全部开始/选节点/说话）+ 删节点流既有 1；与 diff 及设计 §1.3/§1.4 一致（t157 正文亦按 6 处列举）。纯计数措辞，非缺陷。

## 7. 边界 / 未验项

- 未做：慢网/Slow 3G 快切 A→B→A 的运行复现、点击操作后的真实 DOM/status 行为、浏览器/UIA。本轮只做内联编译 + 源码切片静态断言；t156 的隔离动态 22/22 与 t157 review PASS 作为旁证引用，不声称本轮复测。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/w11-p0-verify.md，commit 到 p11/reviewfix）。
- 判据未改：按设计 §1 P0 与 t156 实现陈述提炼 W1–W5，仅做机械面取证。

## 8. 判定

**PASS —— p11/reviewfix（P0 对象尖 0ce883f，实现 3fe552e，基线 d3e58a9）机械面全过：viewer.html 内联 2 段 node --check OK 2/2 ×2 轮（第二段 69443 chars/1346 行）；diff 仅 M viewer.html 29/12 + A docs/w11-p0-review.md 48/0；W1–W5 静态判据逐条成立（独立断言 72 项 exit0）；loadTree 1 行守卫 + 6 处快照/复核 + F3 skipRead + selectProject 逐字未改；资源计数逐个持平、新增行 0 禁型；diff --check exit0。** 2 条非阻断标注沿 t157；慢网动态/浏览器运行留盲验。
