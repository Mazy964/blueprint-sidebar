# P5·S 外置节点完整版机械验证（p6-extnode-verify，t105）

- 执行：t105 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p6-extnode，分支 p6/extnode，尖 5b609fd（t101 review）；master / merge-base = b6a5143 v37。
- 范围：机械验证（不改代码）——node --check、viewer v37 两段内联编译、文件所有权、设计 §4 验收判据 S1–S5 的机械可验面（静态对位 + 独立 DOM stub 复核）、资源纪律 grep。真机 UIA/视觉盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p6/extnode，仅 docs 新增）；未改源码、未起服务、未触碰真实项目/外部 agent。

## 0. 结论一页

**PASS（机械面全过；1 条继承的 LOW 提交卫生未改，t101 review §5 已记，非阻断）**

- 语法：node --check assets/viewer-extnode.js（380 行 / 20280 B / blob 9fb805b…）×2 exit 0；viewer.html 两段内联（inline#1 行330起 5478 字符；inline#2 行427起 68460 字符）node --check exit 0（OK:2，合计 73938 字符）。
- 所有权：master...HEAD（报告前）= A assets/viewer-extnode.js (380/0)、A docs/p6-extnode-design.md (71/0)、A docs/p6-extnode-review.md (66/0)、M viewer.html (1/0)；viewer 仅 1 hunk 加 1 行（:817）；index.js / client.js / package.json / 其它 assets 零 diff；worktree clean。
- **LOW（继承 t101 review §5，未改）**：`git diff --check master...HEAD` **exit 2**：`assets/viewer-extnode.js:380: new blank line at EOF.`（文件以 `\n\n` 结尾）。纯空白行，node --check exit0、不影响功能；t97 自验声称的 diff --check exit0 与实测不符（review 已记）。建议提交卫生时删，非阻断。
- 设计 S1–S5 机械面 PASS：S1 就绪灯读取（GET /studio/api/subagents）；S2 空态如实（7 盏虚灯 + 无就绪提示 + 无模型区）；S3 三灯三态 + option 装饰；S4 无回归（读失败静默/新表单重试/BpvHost 缺席 no-op/幂等/缓存）；S5 资源红线（零 timer/observer/EventSource/localStorage/innerHTML；fetch 仅 2 GET；addEventListener 7 处其中 document 2 处）。
- 独立复核：静态断言 72 项 exit0；DOM stub VM 101 项 exit0（A 空态 7 灯 / B 三灯+原生测试 OR+dsh 过滤+option 装饰 / C 模型/思考流程与当前模型 / C2 dir.档们+当前 effort 兜底 / D 未就绪+读失败+重试+无 host+幂等缓存）。
- 上游真源抽样（只读）：平台入口.js:280 外部们 = {键,名字}（ready-only）；子代理.js:84/:93-98/:243/:444/:448-455 检查/测试/原生测试/就绪/目录形状；加节点.js:37-38 外部模型 {model,effort}、:238 models 端点；与设计取证一致。
- findings：无阻断。观察（非阻断，见 §5）：显式选中未就绪外置的防御分支会建立 #bpv-extnode-model（内含 disabled、0 option 的 #bpv-ext-model/#bpv-ext-effort + note）；S2 的空态（外部们=[] 无外置 option）完全无模型区。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check assets/viewer-extnode.js（380 行，20280 B，blob 9fb805b4be69fa0197144ec7722f780b4da062a5） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 330 起 5478 字符）exit 0；inline#2（行 427 起 68460 字符）exit 0；OK:2 |
| git diff --check master...HEAD | **exit 2**（assets/viewer-extnode.js:380: new blank line at EOF —— 继承 LOW） |
| git status --porcelain（报告前） | 空 |
| viewer.html diff | 1 hunk，+1/−0，新增行 = viewer.html:817（addNode body 构造内，类型 之后、大师 之前） |

`git diff --name-status / --numstat master...HEAD`：

    A    assets/viewer-extnode.js     380/0
    A    docs/p6-extnode-design.md    71/0
    A    docs/p6-extnode-review.md    66/0
    M    viewer.html                 1/0

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-extnode.js（新增；其它既有 assets 零 diff）。
- `git diff --name-only master...HEAD` 的非 docs 部分 = assets/viewer-extnode.js + viewer.html（其二）。
- viewer diff 新增 1 行逐字：`if (类型 && 类型 !== '普通' && 类型 !== '专家' && window.BpvExtNode) { var 外部模型 = window.BpvExtNode.当前模型(); if (外部模型) body.外部模型 = 外部模型; } /* P5·S（t97）… */`；全 viewer BpvExtNode 2 次（同一行）/ 当前模型() 1 次。

## 2. 静态契约（设计 §3 + S1–S5 的机械面）

| 判据 / 契约 | 静态证据 | 判定 |
|---|---|---|
| 读 subagents | viewer-extnode.js:271 `fetch('/studio/api/subagents', { credentials:'same-origin', cache:'no-store' })`；全文件 fetch 恰 2 处 | ✓ |
| 读 models | :287-288 `'/studio/api/subagents/models?' + new URLSearchParams({ agent: key }).toString()` + fetch(同 credentials/no-store)；无 POST | ✓ |
| 触发 | :372-373 document focusin(capture true)+click(bubble false) → 检查表单 :349-357 → 接线 :334-347；无 observer/定时器 | ✓ |
| 三灯字段 | 灯Of :78-87：`检.程序 && 检.程序.在 === true`、`检.登录 === true`、`(记 && 记.通过 === true) || (原 && 原.通过 === true)`、`子.就绪[项.key] === true`；灯文 :88-90 程序 ▣/▢ · 登录 ☑/☐ · 测试 ✓/· | ✓ |
| 默认目录 / dsh 过滤 | 默认目录 :31-39 七项（无 dsh）；外置目录 :61-72 用 子.目录 且 `if (!it || !it.类型 || it.key == null) continue;` 排除无类型项（dsh） | ✓ |
| 空态 | :151 文案「无外部 agent 就绪（去 Agent 管理装/登录/测试）」；:139 头「外部 agent 就绪 N / 列.length」 | ✓ |
| 模型/思考 | 应用类型 :301-320 仅就绪才拉模型；展示模型 :238-263 建 #bpv-ext-model 占位「（不指定：跟 Agent 默认）」+ 模型 option；填档 :205-236 档们=模型.档们 兜底 dir.档们，默认=模型.默认档→dir.当前.effort→首项 | ✓ |
| 导出 | :370 `window.BpvExtNode = { version: VERSION, 当前模型: 当前模型, 状态: 状态 };`；当前模型 :359-365 无外类型或无选模型→null，否则 {model: String(选模型), effort: String(选档||'')} | ✓ |
| 提交接线 | viewer.html:817 仅当 类型 非 普通/专家 且 window.BpvExtNode 时读 当前模型() 一次；truthy 才 body.外部模型=该对象；位置在 body.类型 与 body.大师 之间；前置 1 行新增 | ✓ |
| 幂等 | :21 window.BpvExtNode 早退；:94 style id 查重；保面板 :113-124 已存在即返回；箱===box 接线早退 :335 | ✓ |
| 守卫 | :22-26 BpvHost 缺席 no-op；接线/检查表单/注样式/读 各 try/catch；读失败静默（:275 / :295 / 画面板 :135） | ✓ |

## 3. 设计验收判据 S1–S5（预注册）机械面逐条

| # | 判据 | 独立复核（静态 + DOM stub） | 判定 |
|---|---|---|---|
| S1 | 就绪灯读取：开表单 → GET /studio/api/subagents；外部们=[] 无外置 option | VM A：run 后无 fetch；addBox+doc click → 恰 1 次 GET /studio/api/subagents（credentials same-origin / cache no-store，无 method）；面板先「读取外部 agent 状态…」；addplus 未改（diff 证明）故 外部们=[] 下不追加外置 option 的 v1 行为原样 | PASS（静态+VM；真 HTTP 留盲验） |
| S2 | 空态如实：提示 + 不显示模型/思考下拉 | VM A：子={}（无目录→默认 7 家）→ 头「外部 agent 就绪 0 / 7」7 行三灯全虚「程序 ▢ · 登录 ☐ · 测试 ·」+「无外部 agent 就绪…」+ data-ready=0；#bpv-extnode-model / #bpv-ext-model 均不存在（从未建）；当前模型()=null | PASS |
| S3 | 就绪灯三态（若装了某 agent） | VM B：目录含 dsh（无类型）→ 7 行（dsh 被滤）；codex 程序.在=true 版本 1.2.3/登录=true/测试.通过=true/就绪=true → 「程序 ▣ · 登录 ☑ · 测试 ✓」data-ready=1 title 含版本；claudeCode 程序 false/登录 false + 原生测试.通过=true → 「程序 ▢ · 登录 ☐ · 测试 ✓」data-ready=0；option 装饰（focus/pointerdown）→ 文本「外置·Codex ｜ …」+ title；空态时无 empty | PASS（VM；真机灯态留盲验） |
| S4 | 无回归：普通/专家等照常；subagents 失败静默不崩 | VM D：subagents HTTP500 → 无异常、panel.hidden=true、状态 子失败=true 有子=false；换新 box click → 第 2 次 fetch 成功、正常渲染；同 box 重复 click 不重复拉（subCalls=1）；新 box 用缓存（subCalls 仍 1）不重拉；BpvHost 缺席 → 不抛、BpvExtNode undefined、无 listener/fetch；重复 run → 同对象、listener/style 不增。VM C：普通/专家 selection → 当前模型 null、model 区 hidden/disabled；models 失败 → note 原文、当前模型 null。diff 仅 1 行接线（原 addNode 其余未动） | PASS |
| S5 | 资源/红线：零定时器/EventSource/observer；diff 仅模块+viewer 1 行；node --check exit0 | 静态 72 项 exit0：禁型剥注释后全 0（setInterval/setTimeout/EventSource/WebSocket/MutationObserver/IntersectionObserver/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/localStorage/sessionStorage/requestAnimationFrame/XMLHttpRequest/sendBeacon）；fetch 2（皆 GET）; addEventListener 7（2 个 document + 5 控件）；无 console.log。diff 范围见 §1；node --check ×2 exit0。**git diff --check = exit 2 的 LOW 尾空行见 §0/§5** | PASS（机械，LOW 继承） |

## 4. 独立 DOM stub VM 复核（t105 自建，101 项 exit0）

- 方法：`new Function('window','document','console','URLSearchParams','fetch', code)` + 最小 DOM（querySelector/All、children、options getter、nextSibling、appendChild/insertBefore/removeChild、capture/bubble 事件 dispatch、document listeners）；fetch spy 按 URL 路由（/studio/api/subagents 与 /studio/api/subagents/models?agent=key）；BpvHost.getProject 桩；无真实网络。
- A（空态/缺省目录）：无 form 不 fetch；doc click → GET+loading；flush 后 7 行默认目录、三灯全虚、空态文案、无 model 区、panel 紧跟 类型 label、style 已注（样式元素在 head）、状态()/当前模型() 正确、document 2 listener（focusin capture / click bubble）。
- B（三灯/目录/装饰）：DIR8 带 dsh（无类型）被滤→7 行；codex 就绪/三灯实 + 版本 title；claudeCode 未就绪 + 原生测试 OR 的测试灯实；后加外置 option 经 focus / pointerdown 重装饰文本与 title。
- C（模型/思考）：普通态不拉 models；选 codex → GET models?agent=codex（1 次）→ #bpv-ext-model opts ['',gpt-5,o3]、#bpv-ext-effort ['low','high']、ms.value gpt-5 / es.value high、当前模型 {gpt-5,high}；换 o3 → effort ['low','high'] 默认 low（dir.当前 只属 gpt-5）；改 effort high；切普通 → hidden+disabled+当前 null；切回 codex 用缓存无新 fetch 并回 {gpt-5,high}；选空模型 → null +「（先选模型）」disabled；model 区放在 panel 之后。
- C2（兜底）：models value 为直接 {模型们,...}（无 key）时可用；dir.档们 兜底档列；dir.当前.effort 作默认档（m1/mid）。
- D（失败/回退）：未就绪外置 → 无 models fetch、note「…未就绪：…（去 Agent 管理装/登录/测试）」、ms/es disabled 且 0 option、当前模型 null；models HTTP500 → note「读外部模型目录失败：…」当前 null；subagents HTTP500 → 静默隐藏 + 新 form 重试成功；BpvHost 缺席 no-op；重复 run 同对象/监听不增；同 box 重复 click 不重拉；换 box 用缓存。
- 注：VM 用 101 个 assert（含 5 个分组日志 PASS VM A/B/C/C2/D → ALL EXT-NODE VM TESTS PASSED: 101 checks）。
- 静态断言另 72 项 exit0（STATIC ASSERTIONS PASSED...）：所有权/hunk/接线字面/contract 字面/资源计数/diff--check LOW 捕获/尾空行。

## 5. 观察 / 边界 / 未验项

- **LOW（继承 t101 review §5，非阻断，未修）**：assets/viewer-extnode.js:380 尾空行 → git diff --check master...HEAD exit2（new blank line at EOF）。node --check exit0；功能不受影响；t97 自验的「diff --check exit0」不实；建议提交卫生时删（本轮遵守不改代码，只记录）。
- **观察（非阻断）**：设计 §3 / review 说「未就绪 → 不注入，提示未就绪 / 不出下拉」。VM D1 实测：显式 change 到未就绪外置（正常 UI 下因 外部们 ready-only 通常拿不到该 option，是防御分支）时，`提示模型` 会 `保模型区` → box 内出现 #bpv-extnode-model（含 #bpv-ext-model/#bpv-ext-effort 两个 disabled 且 0 option 的 select + note）。没有可选下拉/没有当前模型；严格按「DOM 不出现」字面略有差，按「不提供可选下拉」则成立。S2 的空态（外部们=[] 无外置 option）完全无模型区。未改判据，如实记。
- 未做（设计 §5 已列）：真实浏览器/UIA 视觉盲验（现场 外部们=[]，/studio/api/subagents 真 HTTP 形状与三灯状态、就绪灯 DOM、模型下拉与档位、登录/测试、端到端建外置节点）。本轮只静态+VM mock；未起 viewer、未触碰真实项目/外部 agent。
- 现场 外部们=[] 的「#node-type 无外置 option」属 P2·J addplus 既有行为（本分支未改 addplus）；「顶栏 #addnode 直开不走 addplus.补外置」也是 P2·J 既有（t97 已注），S 未改。本轮 diff 证明未动 addplus。
- 结论依据：t101 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 6. 判定

**PASS（机械面全过）—— p6/extnode（对象尖 5b609fd）：node --check module ×2 exit0；viewer v37 内联 2 段 OK:2；所有权仅 新模块（380）+ viewer.html 1 行 + docs；S1–S5 静态/VM 全过（静态 72 + DOM VM 101）；资源纪律无禁型。唯一遗留 = 继承自 t101 review §5 的 LOW 尾空行（git diff --check exit2，纯提交卫生，非阻断）。可进合并流程，建议提交卫生时顺手删 :380 尾空行；真机盲验留部署后。**
