# P4·P 继承上下文机械验证（p5-inherit-verify，t84）

- 执行：t84 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p5-inherit`，分支 `p5/inherit`，尖 `58facc0df096b94df875ac169214bfd712e94333`（t80 review）；基线/分叉 `d5f5947`（v36）。
- 范围：机械验证（不改代码）——`node --check` ×2、viewer.html 两段内联 script 编译、文件所有权、设计 P1–P6 静态侧（独立静态断言 + DOM 桩 + 抽 addNode 实跑）、资源纪律 grep。浏览器/UIA/真网未跑，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 `p5/inherit`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；P1–P6 逐条对位成立）**

- 语法：`node --check assets/viewer-inherit.js` 两轮 exit 0；viewer.html 两段内联 script 抽出后各 `node --check` exit 0（5478 chars / 96 行、67838 chars / 1322 行；OK 2/2）。
- 所有权：`d5f5947..58facc0` = A `assets/viewer-inherit.js` (137/0)、A `docs/p5-inherit-design.md` (171/0)、A `docs/p5-inherit-review.md` (97/0)、M `viewer.html` (10/3)；index.js / client.js / package.json / 其它 assets 零 diff；挂载行 `viewer.html:116` 与 v36 逐字相同、全文件恰 1 处；`git diff --check` exit 0；写报告前 worktree clean。
- P1–P6：静态 + 行为断言逐条成立（§3）。勾选显隐 / 隐藏即清勾选 / 父外部·灰·队员·待删·未知父 fail-closed / addplus 直改 value 的捕获微任务、body 仅「勾选+父非空」新增 `继承上下文:true`、继承了 true/false/缺省→「已继承/未继承」、不勾选与 v36 逐键一致、失败重开预填 6 参一致、资源/XSS/stale 面全过。
- 独立断言脚本 3 套共 179 项全过（static 71 + DOM 桩 62 + 抽 addNode 行为 46；%TEMP%，未入库，exit 0 ×3）。
- 资源纪律：模块可执行面 0 setInterval / setTimeout / EventSource / WebSocket / rAF / XMLHttpRequest / fetch( / sendBeacon / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / localStorage / sessionStorage / cookie / IntersectionObserver；`new MutationObserver` 恰 1（`observe(document.body, {childList:true})`）、document click 捕获 1、change 1/box、style 1；viewer.html 基线→HEAD 禁型计数逐个持平，新增 10 行无一命中。
- findings：0 阻断。非阻断注记 3 条（§6）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-inherit.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5478 chars / 96 行；67838 chars / 1322 行）；全文件 20 个 `<script` = 2 内联 + 18 外链（17 defer + canvas.js） |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check d5f5947..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| viewer.html hunk | `-U0` 6 片段 / `-U4` 3 hunks / 默认 `-U3` 4 hunks；只落 addNode（797–823）与 go()（988–992）两处接线 |

## 2. 文件所有权（验证对象 58facc0；写报告前）

`git diff --name-status d5f5947..HEAD` + `--numstat`：

    A  assets/viewer-inherit.js   137/0
    A  docs/p5-inherit-design.md  171/0
    A  docs/p5-inherit-review.md   97/0
    M  viewer.html                 10/3

- `git diff --name-only d5f5947..HEAD -- assets` → 恰 `assets/viewer-inherit.js`（纯新增）；其它 assets 零 diff。
- `-- index.js client.js package.json` → 空；viewer.html 是唯一被改的既有文件。
- commit 分解：`6d2e5eb` 仅 docs/p5-inherit-design.md；`6326be8` 仅 assets/viewer-inherit.js + viewer.html；`58facc0` 仅 docs/p5-inherit-review.md。
- 挂载：viewer.html:116 = `<script defer src="/blueprint-view/assets/viewer-inherit.js" onerror="/* P4 模块未合并：静默 */"></script>`，与 d5f5947:116 逐字相同，全文件恰 1 处。
- viewer.html +10/-3 逐条 = 设计 §2.2：addNode 第 7 参（:797）、body 加字段（:808）、读 `果.value.继承了`（:816）、status 后缀（:819-821）、go() 读 want() 并传参（:988-992）；无其它逻辑改动。
- 只改两处接线的依据不变：addNode 是 viewer IIFE 内闭包、body 在 addNode 内拼、内部直调闭包 平台操作（非 BpvHost.平台操作）——挂 BpvHost 拦不到；设计结论与实现一致。

## 3. P1–P6 逐条对位（设计 §4 原文判据）

| # | PASS 线（摘要） | 本轮机械证据 | 判定 |
|---|---|---|---|
| P1 | 语法 / 所有权 / 挂载 | `node --check` ×2 exit0；内联 2 段 OK；diff 4 文件（唯一既有文件 viewer.html）；`viewer.html:116` 挂载行 baseline==HEAD 且唯一；diff --check exit0。 | PASS |
| P2 | 勾选显隐 | 静态：注入 label#bpv-inherit-wrap.bpv-label + input#bpv-inherit(checkbox) + 文案逐字（viewer-inherit.js:58-64），锚在 #node-info 的 LABEL 之前（:66-73），`#node-parent` change（:76）+ document click 捕获 → `Promise.resolve().then` 微任务（:124-128）；显条件 :100（普通/专家 + !灰 !队员 待删==null），`包.hidden=!显; if(!显) 勾.checked=false`（:102-103）。DOM 桩 62 项：根层隐藏；普通（含待删 undefined）/专家/数字 node_id 显示；codex、灰、队员、待删、缺类型、未知父隐藏且清勾选；getTree 抛错 fail-closed；addplus 顺序「捕获先排队→同任务后改 value→微任务生效」；连点合并；重开（预填父）重新注入可见且默认不勾；box 移除后不写 detached DOM。 | PASS |
| P3 | 提交带字段 | 静态：`:808 if (继承上下文 && parent) body.继承上下文 = true;` 恰 1 处；抽真 addNode 以 stub 平台操作实跑：勾选+父非空 → body.继承上下文===true、与 v36 比仅新增该 1 键（其余键值逐项相等）、上一层保留；false/省略 7 参 → 4 组参数体逐字节等 v36 且无此键；根层+true（不可达防御）body 不带该键。 | PASS |
| P4 | 成功后 status | 抽真 addNode 实跑：继承了 true → 末条精确 `已加节点：N7 名字（接在 n1 后面）（继承上下文：已继承）` tone success；false → `…（继承上下文：未继承）`；`果.value` 缺 `继承了` 或 value undefined → 「未继承」不崩；不勾选 → 与 v36 相同、无此后缀。 | PASS |
| P5 | 破坏面回归 | baseline 与 HEAD 的同源 addNode 用同 stub 实跑：4 组参数（根最小 / 子+信息+模型 / 专家+大师 / 空类型）在 false 与省略第 7 参时 body 与 status 序列 JSON 逐字相等；失败路径 error 文案一致 + `showNodeBox` 预填 6 参一致（不传继承）；loadTree false 不出成功条；go() 的 want 表达式在 window.BpvInherit 缺席 / want 非函数 → false 且不调用；模块缺席 no-op（DOM 桩另测）。 | PASS |
| P6 | 资源 / XSS / 无泄漏 | 资源计数 §5；`new MutationObserver` 恰 1 且 observe(document.body,{childList:true})（DOM 桩实拦参数）；`document.addEventListener('click', …, true)` 1、change 1/box、style 1；剥注释 0 innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/存储；stale：盒移除 + observer 回调后 want() false、detached wrap.hidden/chk.checked 均未被重写（DOM 桩）；文案为固定字符串 textContent。 | PASS |

补充行号（viewer-inherit.js）：同步 :81-105、want :108-113、初始化/观察器 :115-131、导出 :133。viewer.html：`#node-parent` 候选过滤 `!灰 && !队员 && 待删==null` 在 :941（实现显条件与之同口径 + 类型限定）。

## 4. 独立断言脚本（t84 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `p5-inherit-verify-static.mjs` | 71 | PASS exit0 | 所有权/numstat/commit 分解/挂载/hunk 数/diff --check；模块静态结构（幂等、host 守卫、注入点、显条件、want、观察器、微任务、无禁型）与 viewer 接线静态（7 参签名、唯一赋值、继承了、后缀、go() 顺序、唯一 addNode 调用）；资源计数。 |
| `p5-inherit-verify-dom.mjs` | 62 | PASS exit0 | 手写轻量 DOM 桩（document / element / MutationObserver，无 jsdom）：vm 载模块，验证注入位置/文案/ID、显隐全矩阵、隐藏清勾选、getTree 抛错、addplus 捕获微任务顺序、连点合并、want() 复算、移除后 stale、重开、重复加载幂等、BpvHost 缺席/bad host no-op。 |
| `p5-inherit-verify-addnode.mjs` | 46 | PASS exit0 | 从 baseline 与 HEAD viewer.html 抽真 `async function addNode`（6 参 vs 7 参），`new Function` 注入 stub 平台操作/loadTree/status/showNodeBox/streamProject/current 实跑：P3/P4/P5 行为与基线对照；want 表达式 4 态。 |
| `p5-inherit-verify-inline.mjs` | — | OK 2/2 exit0 | 两段内联 script 抽取 + node --check（字符/行数）。 |

- 三套断言脚本合计 179 项全过，exit 0 ×3；与 t76 自验独立重写（不复用其脚本），不改源码。
- 静态套还断言：viewer.html 追加 10 行无禁型命中；`body.继承上下文 = true` 全文件唯一；`void addNode(` 唯一且全文件 `addNode(` 恰 2 处（定义+调用）；模块内 addEventListener 恰 2（change / click 各 1）、`new MutationObserver(` 恰 1、style 创建 1。

## 5. 资源纪律 grep（模块 + viewer.html 基线→HEAD）

模块（剥注释后可执行面；raw 含注释另列）：

| 模式 | raw | 剥注释 |
|---|---:|---:|
| setInterval / setTimeout / requestAnimationFrame / XMLHttpRequest / sendBeacon / IntersectionObserver | 0 | 0 |
| EventSource / WebSocket | 1 / 1 | 0 / 0 |
| fetch( | 0 | 0 |
| innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / localStorage / sessionStorage / document.cookie | 0 | 0 |
| MutationObserver 文本 | 6 | 3 |
| `new MutationObserver(` | — | 1（构造实 1） |
| addEventListener | — | 2（change 1 + document click 1） |
| `createElement('style')` | — | 1 |

- MutationObserver 剥注释 3 文本 = `typeof MutationObserver` 守卫 1 + `new MutationObserver` 1 + catch 告警字符串 `'MutationObserver 挂不上：'` 1；构造恰 1、observe 参数经 DOM 桩实拦为 `document.body` + `{childList:true}`。
- EventSource / WebSocket raw=1 只在头注释纪律说明行（剥注释 0）。
- viewer.html 禁型计数基线→HEAD：setInterval 1→1、setTimeout 2→2、fetch( 6→6、EventSource 2→2、WebSocket 0→0、MutationObserver 6→6、requestAnimationFrame 2→2、XMLHttpRequest 0→0、innerHTML 1→1、localStorage 2→2；新增 10 行无一命中。
- 新增常驻面符合设计 §2.4：1 MutationObserver、1 document click（捕获；只 `Promise.resolve().then` 微任务）、每 box 1 个 `#node-parent` change、1 style；无模块自有 POST/fetch（提交仍走 viewer 闭包 平台操作）。

## 6. 非阻断注记（不改判定）

1. 显条件比设计 §2.1 字面多 `!父.灰 && !父.队员 && 父.待删 == null`（viewer-inherit.js:100）；与 viewer.html:941 `#node-parent` 候选过滤同口径，fail-closed 更严；t80 review 已标注，DOM 桩逐项验证，非缺陷。
2. viewer.html:808 用 `if (继承上下文 && parent)`，设计 snippet 为 `if (继承上下文)`；`parent` 为防御冗余（want() 为 true 必 pid 非空），实际不可达；根层+true 实跑 body 不带该键，与 v36 等值，非缺陷。
3. 外部类型用负向判定（非普通非专家）覆盖 codex 之外 6 种外部类型，与上游 `是外部类型` 等价；`待删 == null` 同时覆盖 undefined / null（viewer 树普通节点即 undefined）。无其它与设计/上游的偏差。

## 7. 边界 / 未验项

- 未做：浏览器 / UIA / 真实网络验证（部署后按设计 §5 盲验：真 handler 提交体 `继承上下文:true`、继承了 true 的实际 fork 效果、外部父 / 没跑完一轮负例、addplus 真实模块联合运行、真实 label 点击与观感）。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/p5-inherit-verify.md，commit 到 p5/inherit）。
- 判据未改：P1–P6 沿用设计 §4 原文，仅做机械面取证。

## 8. 判定

**PASS —— p5/inherit（对象尖 58facc0）机械面全过：`node --check assets/viewer-inherit.js` ×2 exit0；viewer 两段内联编译 OK 2/2；diff 仅 +assets/viewer-inherit.js + viewer.html 两处接线（+10/−3）+ docs 设计/审查；挂载行 :116 原样；P1–P6 逐条对位（独立断言 179 项 exit0）；资源纪律无新增。可进合并 / 盲验流程。**
