# P4·O 子树折叠机械验证（p5-collapse-verify，t83）

- 执行：t83 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p5-collapse，分支 p5/collapse，尖 1947642（t79 review）；master / merge-base = d5f5947 v36。
- 范围：机械验证（不改代码）——node --check、viewer v36 两段内联编译、文件所有权、设计 §5 O1–O6 的机械可验面（静态对位 + 独立 VM stub 复核 BpvCollapse API）、资源纪律 grep（含 viewer.html master→HEAD 增行/计数对照）。真机浏览器 UIA 盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p5/collapse，仅 docs 新增）；未改源码、未起服务、未触碰真实项目/localStorage。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-collapse.js（67 行 / 3285 B / blob a7e50a9…）exit 0 ×2；viewer.html 两段内联脚本（inline#1 行326起 5478 字符、inline#2 行423起 67683 字符）node --check exit 0（OK:2，合计 73161 字符）。
- 所有权：master...HEAD（报告前）= A assets/viewer-collapse.js (67/0)、A docs/p5-collapse-design.md (80/0)、A docs/p5-collapse-review.md (114/0)、M viewer.html (11/5)；viewer.html 仅 3 hunks；viewer.html:115 挂载行（v36 既有）原样；index.js / client.js / package.json / 其它 assets 零 diff；worktree clean；git diff --check exit 0。
- 设计验收 O1–O6 机械/静态面 PASS（§4）；真机 UIA/视觉盲验留部署后。
- 资源纪律：模块剥注释后禁型全 0（raw EventSource=1 仅头注释 :14）；viewer.html master→HEAD 禁型计数全持平，仅 requestAnimationFrame 2→4（+1 注释 +1 onRefold 代码行）；新增 11 行无禁型调用，新代码只有 子树折叠:true / 记 localStorage get+set / onRefold rAF(fit)。
- 上游契约抽样（只读已安装 client.js）：:180 子树折叠默认 / :192 记 / :194 onRefold / :474-476 折键+折们+存折 / :503-511 折们重读+walk 剪枝 / :569 vis 排布 / :977-989 .nknot 条件+文案+点击 toggle / :2094 连线过滤 / 台树.js:120 保留 project——与设计/审查摘录一致。
- findings：无阻塞。注记 1：t79 review 写 viewer.html 「+13−5」，实际 numstat = 11/5（总 +158−5 与实际 67+80+11 对得上，纯计数笔误）。注记 2：review 把 :474 引成 `'blueprint.fold|' + T.project`，真源是 `'blueprint.fold|' + ((T && T.project) || '')`——语义等价（多空值保护）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-collapse.js`（67 行，3285 B，blob a7e50a9be01a3ebb4c05aab9175018ccedf2a1b6） | exit 0 ×2 |
| viewer.html 内联脚本抽取 2 段 → 临时 .js → `node --check` | inline#1（行 326 起，5478 字符）exit 0；inline#2（行 423 起，67683 字符）exit 0；OK:2（合计 73161 字符） |
| git diff --check master...HEAD | exit 0（无 whitespace 错误） |
| viewer.html 挂载点 :115 实读 | `<script defer src="/blueprint-view/assets/viewer-collapse.js" onerror="/* P4 模块未合并：静默 */"></script>` 原样（v36 d5f5947 既有；diff 不含此 hunk） |

## 2. 文件所有权（验证对象 1947642，本报告提交前）

`git diff --name-status master...HEAD`：

    A    assets/viewer-collapse.js   (67/0)
    A    docs/p5-collapse-design.md  (80/0)
    A    docs/p5-collapse-review.md  (114/0)
    M    viewer.html                 (11/5)

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-collapse.js（其它既有 assets 零 diff）。
- `git diff --name-only master...HEAD -- index.js client.js package.json` → 空。
- viewer.html `git diff -U0` 3 hunks：@@ -458 +458,6 @@ / @@ -484,3 +489,3 @@ / @@ -488 +493,2 @@；+11/-5。
- `git status --porcelain` → 空（提交本报告前）。落地=模块 t75 + 设计 t71 + review t79 + 本报告（docs 仅新增）。

## 3. 静态契约对位（设计 §2 / §3）

### 3.1 viewer.html 3 处 opts（逐处实读）

| 设计 §2 | 落盘（HEAD 行号） | 核对 |
|---|---|---|
| 子树折叠 false→true | :458 `节点样式: '顶栏右签', 子树折叠: true,` | 全文件 `子树折叠: true` 恰 1、`子树折叠: false` 0（master 原 line 458 为 false）；viewer 创建 MirrorRender 于 :456 |
| 加 记（localStorage） | :460-463 `记: { get: function(k){ try{ return localStorage.getItem(k); } catch(e){ return null; } }, set: function(k,v){ try{ localStorage.setItem(k,v); } catch(e){} } }` | 键 k 原样交给 localStorage（无硬编码前缀）；get/set 各包 try；与 mirror 折键传参同源 |
| onRefold 空→rAF(fit) | :494 `onRefold: function () { requestAnimationFrame(fit); },` | 原 onRefold 空实现已移除；同文件 `function fit() {` 在 :676（同 IIFE 可达） |

### 3.2 模块（assets/viewer-collapse.js，67 行）

- :25 `var PREFIX = 'blueprint.fold|';`；:27-33 键(项目)（缺省用 host.getProject()，null/undefined→''）；:35-43 折们；:45-50 存折；:52-55 清；:57-63 导出 `window.BpvCollapse = { version:'collapse-v1', 键, 折们, 存折, 清 }`。
- 幂等 :21 `if (window.BpvCollapse) return;`；宿主缺席 no-op :22-23（无 getProject 即 return）；顶层 try :24-66；localStorage 读/写/删各包 try（:38/:48/:53）；坏 JSON/非数组 → 空 Set（:41-42）。
- 不碰 DOM：剥注释后代码无 `document.`（只有 typeof document 守卫 :20）、无 createElement/innerHTML；不重写折叠逻辑；不调用 requestAnimationFrame/定时器/observer/fetch。

### 3.3 键一致性链（O4/O5 关键）

- 上游 :474 折键 = `'blueprint.fold|' + ((T && T.project) || '')`；:475 折们 每次由 记.get(折键()) 重读；:476 存折 记.set(折键(), JSON)。
- viewer :515 `台树(Object.assign({}, raw, { project: projectKey }))` → T.project = projectKey；:512 `function renderTree(raw, projectKey, projectName)`；:606 `streamProject = path;`；:1736 `BpvHost.getProject: function(){ return streamProject; }` → projectKey ≡ streamProject ≡ getProject()。
- 模块 PREFIX 逐字 `blueprint.fold|`，键(项目?) 缺省取 BpvHost.getProject() → 同键；项目参数显式时直接拼后缀。

### 3.4 上游真源抽样（只读 @wbohui123/blueprint-canvas）

| 事实 | 行 | 实测摘要 |
|---|---|---|
| 子树折叠默认 | client.js:180 | `const 子树折叠 = opts.子树折叠 !== false;` |
| 记 / onRefold | :192 / :194 | `opts.记 || {get:()=>null,set:()=>{}}` / `opts.onRefold || (()=>{})` |
| 折键 / 折们 / 存折 | :474-476 | 含 blueprint.fold| 前缀；try/JSON.parse→Set；记.set(折键(), JSON.stringify([...set])) |
| 折们重读 + 总卡不折 + walk 剪枝 | :503 / :505 / :507-511 | vis.push(n)；!折.has(id) 才递归 children |
| 排布收 vis | :569 | 排布(vis,{... 孩子:图kidsOf}) |
| .nknot 条件/类名/title/▸▾ | :977-982 | 子树折叠 && !是Blueprint && 真孩子(n).length；'nknot'+shut；'展开这一枝'/'把这一枝折起来'；▾/▸ |
| toggle | :985-989 | 折们→add/delete→存折→render→onRefold(前,后) |
| 连线过滤 | :2094 | 主.线们 = 连线们.filter(两端主.pos 都有) |
| 台树保留 project | 台树.js:120 | {...tree, project: tree.project ?? '', ...} |

## 4. 设计验收判据 O1–O6（预注册）逐条（机械面）

| # | 判据 | 机械证据 | 判定 |
|---|---|---|---|
| O1 | 有子节点非总卡出现 .nknot（▸/▾），总卡无 | viewer:458 打开 子树折叠；上游 :977 的把手条件（子树折叠 && !是Blueprint && 真孩子）+ :505 总 Blueprint 从折集合删除。模块不加任何 DOM。 | PASS（静态；实机 DOM 留盲验） |
| O2 | 点折起 → 后代砖消失、连线只剩折起卡一条、把手 ▾ | 上游 walk :507-511 折起即不递归 children → 不进 vis（:569 排布收 vis）；连线 :2094 两端都要有 pos（折叠后代无 pos）；:981-982 文案 ▾/title。 | PASS（静态；实机留盲验） |
| O3 | 再点展开 → 后代回来、把手 ▸ | 上游 :985-989 toggle（折们→add/delete→存折→render→onRefold）；render 每次 :503 重读 折们；:982 文案 ▸。 | PASS（静态；实机留盲验） |
| O4 | 折叠态本机记、跨 SSE 重渲染保持 | viewer 记 get/set localStorage（:460-463）传键不改；折们 :475 每次读 记.get(折键())，render :503 重读；折键带 project。模块与 记 同键（§3.3，VM 验 P/Q 键隔离）。 | PASS（静态+VM；实机 SSE 留盲验） |
| O5 | 换项目互不串 | 键 = 'blueprint.fold|' + T.project（:474）；T.project=projectKey（:515）=streamProject（:606/:1736）；VM：折们('P')/折们('Q') 读各自键互不影响，键() 随 getProject() 变。 | PASS（静态+VM；实机留盲验） |
| O6 | 无回归/资源；清() 还原；diff 仅新模块+viewer 3 opts | diff 仅 module + viewer 3 opts + docs；addplus/planreview/drag 零改动；模块零定时器/EventSource/observer/fetch/DOM；viewer 增行仅 子树折叠 true/记/onRefold（无禁型）；VM：清(项目) removeItem 该项目键、返回空 Set、别项目不动（设计已注明清不触发重画）。 | PASS（静态+VM） |

**注**：O1–O6 的浏览器真实表现（.nknot 实际 DOM、点击后砖/线、SSE 后折叠、换项目、清() 后重画）本轮未跑，留部署后按设计 §5 盲验；机械面只确认已按设计接通 MirrorRender 内置折叠与同键 API。

## 5. 独立 VM stub 复核 BpvCollapse API（t83 自建；60 断言 exit 0）

- 方法：`new Function('window','document','console', code)`；window.localStorage 用 Map 桩（可注入 get/set/remove 抛错）；BpvHost.getProject 用可变 project（可抛错/可无 host）；document 用 Proxy——任何属性读取即抛（验证不碰 DOM）。
- 覆盖：API 存在/version；键() 默认='blueprint.fold|P'、键('Q')、键('')、键(null)、键(0)、getProject 换值后键跟随；折们 读合法数组 2 元 / 显式项目 Q 隔离 / 缺键/坏 JSON/null JSON/非数组/getItem 抛 → 空 Set 不抛；存折(Set/数组/null) 写 JSON 并返回 Set、setItem 抛仍静默返回；清('P') 删 P 键返回空 Set、Q 键不动、清不存在键不抛、removeItem 抛不抛；BpvHost 缺席 no-op（BpvCollapse undefined 不抛）；getProject 抛 → 键 'blueprint.fold|'、折们空；window.localStorage getter 抛不炸初始化；重复 run 同对象（幂等）。
- 结果：VM ASSERTIONS PASSED: 60 checks (exit 0)（脚本在 %TEMP%，未入库）。

## 6. 资源纪律 grep（含 viewer.html master→HEAD 对比）

| 模式 | 模块（HEAD raw） | 说明 |
|---|---|---|
| setInterval / setTimeout / WebSocket / XMLHttpRequest / sendBeacon | 0 / 0 / 0 / 0 / 0 | 剥注释后亦 0 |
| EventSource | 1 | 仅头注释 :14「零 EventSource」；剥注释 0 |
| MutationObserver / IntersectionObserver | 0 / 0 | — |
| innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( | 0 / 0 / 0 / 0 / 0 | — |
| fetch( / requestAnimationFrame / addEventListener | 0 / 0 / 0 | 模块零网络/零 rAF/零监听 |
| document.createElement / document. 调用 | 0 / 0 | 只 typeof document 守卫（:20） |
| localStorage | 于 38/48/53 调用（+注释提及） | get/set/removeItem 各包 try |

- viewer.html 计数 master→HEAD：setInterval / setTimeout / EventSource / WebSocket / MutationObserver / IntersectionObserver / insertAdjacentHTML / outerHTML / document.write / eval( / XMLHttpRequest / sendBeacon / innerHTML / fetch( 全部持平；requestAnimationFrame 2→4（+1 注释 +1 新 `onRefold` 代码行，设计 §2-3 授权）。
- viewer.html 新增 11 行逐行检查：无任何禁型 API；新增代码仅 子树折叠:true（:458）、记 get/set（:460-463）、onRefold rAF(fit)（:494）及注释重排。
- 独立静态断言：73 项全过（STATIC ASSERTIONS PASSED: 73 checks，exit 0），含所有权/numstat/hunk 数/O1–O6 接线/键一致链/资源增量。

## 7. 边界 / 未验项

- 未做：真浏览器/DSH viewer 的 O1–O6 盲验（.nknot 把手、点折起/展开后砖与连线、SSE 重渲染保持、项目切换、清() 后重画、对启停/标记/删除/加节点的回归）。本轮纯机械：未起 viewer、未触碰真实项目或 localStorage。
- 未做：折叠后代对 addplus/planreview/drag 的兼容回归（设计 §4 已声明 v1 收窄；本轮 diff 证明三者零改动）。
- 结论依据：t79 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 8. 判定

**PASS —— p5/collapse（对象尖 1947642）机械面全过：node --check 模块 exit0 ×2；viewer v36 两段内联编译 exit0 ×2；所有权仅 +viewer-collapse.js + viewer.html 3 opts（11/5，3 hunks）+ docs；O1–O6 静态/VM 面全通过（60 VM + 73 静态断言）；资源纪律无新增禁型。可进合并流程。**
