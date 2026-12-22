# W11·P1 中级项机械验证（w11-p1-verify，t161）

- 执行：t161 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p11-reviewfix，分支 p11/reviewfix，尖 a02bd25（t160 review）；P1 基线 8f975ec（t158 P0 验尾）→ 实现 5e907bd（t159）→ review a02bd25；master d0a4435。
- 范围：机械验证 P1 diff（8f975ec..HEAD）的 8 项 F4 / F2 / F5 / HEAD / a11y×2 / F12 / F6 / F9；不改代码、不跑浏览器盲验。
- 本轮唯一产物 = 本报告（commit 到 p11/reviewfix，仅 docs 新增）。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check index.js（221 行 / 12301 B）、client.js（343 行 / 20299 B）、assets/viewer-nav.js（123 行 / 7380 B）各 exit 0 ×2；viewer.html 两段内联（inline#1 行338起 5580 字符；inline#2 行435起 70719 字符）node --check exit 0（OK:2，合计 76299 字符）；git diff --check 8f975ec..HEAD exit 0。
- 所有权（P1 diff 8f975ec..HEAD）：M viewer.html (30/6)、M index.js (9/3)、M client.js (8/9)、M assets/viewer-nav.js (4/6)、A docs/w11-p1-review.md (44/0)；4 个实现文件合计 +51/−24（与 t159/t160 一致）；无其它文件；worktree clean；5e907bd 的父 = 8f975ec。
- 独立静态断言 109 项 exit0：8 项逐条对位（F4 observer[0] attributeFilter；F2 typeof 兜底 + 锚点唯一性校验仍在；F5 nav 预检在 id guard 之后/createElement 之前 + 旧 v22 注释清零；HEAD 三路由；a11y aria-label + 收件箱行 tabIndex/role/keydown(IME 守卫)；F12 !document.hidden；F6 lastOpen 后置；F9 保选 + data-bpv-new 续标记）。
- F9 独立 VM 8 场景 exit0：从 viewer.html 抽 loadProjects（584-626）以桩 fetch/status/empty/projSel/readLastProject/document/selectProject 运行——当前选中命中→保留；未命中→第一项；空选+keep→readLastProject；keep=false→第一项；data-bpv-new 不在服务端列表→保留续标记；空列表→空态；空列表+新项→留新项；新项已被服务端收录→正常命中不重复。
- 资源纪律：4 文件禁型计数（setInterval/setTimeout/EventSource/WebSocket/MutationObserver/fetch(/XMLHttpRequest/innerHTML/localStorage/requestAnimationFrame）master→HEAD 逐个持平；仅预期增量 viewer addEventListener +1（a11y keydown）、viewer document.hidden +1（F12）、client querySelector +1（F5）；新增行无其它 danger 词（唯一 setInterval 行是既有 poll 行改写，总计数不变）。
- findings：无阻断。非阻断（t160 review §3）：F2 是二线防御（锚点一起变时唯一性校验先 fail）；F9 data-bpv-new 续标记只在服务端 8s TTL 未收录窗口内生效。
- 未做：真浏览器/慢网快切动态、键盘 Tab/Enter/Space 实交互、真实 HEAD HTTP、server 端到端未在本轮重跑（t159 的 mock/VM 报告过；本轮仅独立重做 F9 VM + 全项静态）；不声称实机。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check index.js / client.js / assets/viewer-nav.js | exit 0 ×2 轮 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 338 起 5580 字符）exit 0；inline#2（行 435 起 70719 字符）exit 0；OK:2（合计 76299） |
| git diff --check 8f975ec..HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| hunk 数（-U0） | viewer.html 10、index.js 4、client.js 6、assets/viewer-nav.js 2 |
| 分支链 | 8f975ec → 5e907bd（t159 P1 写）→ a02bd25（t160 review）；8f975ec..5e907bd 无 docs 改动 |

`git diff --name-status / --numstat 8f975ec..HEAD`：

    M    viewer.html                 30/6
    M    index.js                   9/3
    M    client.js                  8/9
    M    assets/viewer-nav.js       4/6
    A    docs/w11-p1-review.md      44/0

- 实现文件 = 设计 §2 列的 4 个文件；无其它代码/资产改动。

## 2. P1 八项逐条对位（设计 §2）

| 项 | 设计 | HEAD 机械证据 | 判定 |
|---|---|---|---|
| F4 主题观察器 attributeFilter | viewer.html:423 observer[0] 对齐 observer[1] | :423 实有 `attributeFilter: ['data-ds-dark-theme', 'class', 'style']`；:425 observer[1] 原样；旧无 filter 的 observe 行已无；全文件恰 2 处同 filter | PASS（静态） |
| F2 canvas 手术 typeof 兜底 | index.js:125 注入表达式用 typeof … === 'function' ? … : undefined；锚点校验不动 | :125-126 两变量 typeof 兜底逐字；旧 `{ 台树, 排台树 }` 注入已无；:118-122 anchor 唯一性校验 + 错误文案保留；typeof 语义求值（function→引用、非函数→undefined、未声明安全）PASS | PASS（静态） |
| F5 nav 双载+注释 | client.js:124 injectNavModule 预检 script[src$=viewer-nav.js]；注释订正 | :124 预检存在且位于 `getElementById(NAV_SCRIPT_ID)` guard 之后、createElement 之前；原注入 script.id/src 保留；client.js/viewer-nav.js 无 v22/未挂该路由/未被伺服旧文案；新注释提到 viewer.html defer | PASS（静态） |
| HEAD 三路由 | index.js /、/canvas.js、/api/projects 对 HEAD 只回 header | :174 `res.end(req.method === 'HEAD' ? undefined : html)`；:180 `…? undefined : body`（另 1 处在既有 assets :203）；:184 /api/projects HEAD 分支 writeHead 200 JSON no-store + res.end() + return；req.method==='HEAD' 共 4 处；GET projectList 行原样 | PASS（静态） |
| a11y name-box | 新建项目 input aria-label | :807 `input.setAttribute('aria-label', '项目名');` 恰 1 处 | PASS（静态） |
| a11y 收件箱行 | tabindex + Enter/Space keydown | :1769 `行.tabIndex = 0; 行.setAttribute('role', 'button');`；紧随 keydown 含 `e.isComposing || e.keyCode === 229` 守卫、`e.key !== 'Enter' && e.key !== ' '` 过滤、preventDefault→this.click()；原 click 处理器仍在 | PASS（静态） |
| F12 poll 感知 hidden | setInterval 回调加 !document.hidden | :642 逐字 `if (streamProject && !document.hidden) loadTree(streamProject)`；旧无 hidden 行已无；document.hidden 计数 0→1 | PASS（静态） |
| F6 lastOpen 后置 | client.js:250 ws 可用判定之后才 lastOpen | :246-250 `if (!ws || typeof ws.openSession !== "function") { … diag … return; }` 后紧跟 `lastOpen = { session: session, at: now };`，再 openInFlight=true；1 处赋值；基线里 lastOpen 在 ws 之前（已改） | PASS（静态） |
| F9 loadProjects 保选中 + data-bpv-new | viewer.html:598-611 重建前记当前、命中保选、无命中首项；createProject option 标记 | :601-624 新代码齐全（旧选=selectedIndex→options；当前=projSel.value||(keep?readLastProject():null)；新选项=getAttribute('data-bpv-new')==='1' 复制；list[i].path===当前 → selected+命中；!命中&&新选项→追加并续 data-bpv-new；projSel.value→selectProject）；:778 createProject option 打 data-bpv-new；旧 `var last = keep ? readLastProject() : null;` 已无；独立 VM 8 场景 exit0（§3） | PASS（静态+VM） |

## 3. F9 独立 VM 复核（8 场景 exit0）

- 方法：从 viewer.html 按行抽 `async function loadProjects(keep) {` … 对应 `  }`（HEAD :584-626，2097 字符），在 `new Function(...)` 里以桩 fetch（返 data.projects hasDb）、status、empty、projSel（select options/selectedIndex/value/innerHTML 语义桩）、readLastProject、document.createElement('option')、selectProject 调用；未修改源码。
- 断言结果：① 当前选中 B 命中列表 → 选项 A,B,C、值 B、selectProject('B')；② 当前 X 不在 → 落第一项 A；③ 无当前 + keep=true → readLastProject→B；④ keep=false → 不读 last，落第一项 A；⑤ 旧选项 N 带 data-bpv-new、服务端列表无 N → 选项 A,B,N 且 N 选中、data-bpv-new 续留、select N；⑥ 空列表无新项 → empty.hidden=false、提示「还没有 Blueprint 项目」、无 selectProject、options 清空；⑦ 空列表 + data-bpv-new N → 保留 N、select N；⑧ data-bpv-new N 已被服务端列表收录 → 正常命中不重复、无残留 attr。
- F9 VM PASSED: 8 scenario checks（exit 0）。

## 4. 资源纪律与差异范围

| 检查 | 结果 |
|---|---|
| 4 文件 × setInterval/setTimeout/EventSource/WebSocket/MutationObserver/fetch(/XMLHttpRequest/innerHTML/localStorage/requestAnimationFrame 基线→HEAD 计数 | 全部持平 |
| 预期新增 API | viewer addEventListener +1（a11y keydown）、viewer document.hidden +1（F12）、client querySelector +1（F5 预检） |
| 新增 + 行危险词 | 仅 pollTimer 的 setInterval 行（既有行改写，总计数不变）；无其它 timer/连接/observer/innerHTML |
| 其它改动 | 仅 P1 8 项；无 P2 / 不相关文件；viewer.html 的 P0 改动仍在基线内未动 |

## 5. 边界 / 非阻断

- 非阻断（t160 review §3）：F2 是二线防御（锚点一起变则唯一性校验先 fail）；F9 的 data-bpv-new 续标记只在新项目尚未进服务端列表的 8s TTL 窗口内生效。
- 未做（本轮未独立重跑）：真浏览器 Slow 3G 快切（P0 行为已由 t158 验）、Tab/Enter/Space 实键盘交互、观察器 attributeFilter 实触发、隐藏标签页轮询实观、真实 HEAD HTTP 响应、createProject→loadProjects 端到端。t159 的 mock/VM 报告可作为参考，本轮仅独立重做 F9 VM + P1 全项静态；不声称实机。
- 未改代码、未起 server/viewer、未触碰真实项目。
- 结论依据：t160 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 6. 判定

**PASS —— p11/reviewfix P1（8f975ec..a02bd25）机械面全过：3 JS node --check exit0 ×2 + viewer 内联 2 段 OK:2；所有权 4 实现文件 +51/−24 + review docs；F4/F2/F5/HEAD/a11y×2/F12/F6/F9 逐项静态 109 断言 exit0 + F9 独立 VM 8 场景 exit0；资源危险计数持平。可进合并流程；浏览器/盲验留后续。**
