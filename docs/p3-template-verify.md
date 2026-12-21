# P3·M 模板机械验证（p3-template-verify，t66）

- 执行：t66 executor-ds（2026-12-21）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p3-template，分支 p3/template，尖 4692a1d（t62 review）；master / merge-base = 43b8598 v35。
- 范围：机械验证（不改代码）——node --check、viewer v35 两段内联编译、文件所有权、资源纪律 grep、设计 §5.1 M1–M6 的机械可验面（独立最小 DOM stub 复跑）。§5.2 的真运行 UIA/Network 盲验留部署后，本轮不声称已做。
- 本轮唯一产物 = 本报告（提交到 p3/template，仅 docs 新增）；未改任何代码、未起服务、未触碰真实模板/项目。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：`assets/viewer-template.js`（506 行 / 23954 B / blob b3fffcd…）`node --check` exit 0 ×2；viewer.html 内联 2 段（5478 / 66933 字符）`node --check` exit 0（OK:2）。
- 所有权：master...HEAD 仅 A assets/viewer-template.js (506) + A docs/p3-template-design.md (353) + A docs/p3-template-review.md (67)；viewer.html / index.js / client.js / package.json 零 diff；viewer.html:113 挂载行原样；worktree clean。
- 设计 M1–M6：M1 语法/所有权/挂载 PASS；M2 读模板们 PASS；M3 用模板 PASS；M4 存成模板 PASS；M5 注入/显隐/幂等/回归 PASS；M6 失败面/资源 PASS（§5.2 现场盲验未做、留部署后）。
- 资源纪律：禁型 grep 全 0（setInterval / setTimeout / EventSource / WebSocket / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( / XMLHttpRequest / sendBeacon）；fetch 恰 1（:230）；MutationObserver 1（:492）；document click 捕获 1（:495）；style 实建 1 个；addEventListener 9（7 控件 + psel change + document click）；无 console.log。
- findings：无阻塞。注记 1 条：M2 判据里 `[]` 的文案走设计 §3.4 的空列表分支「（还没有模板）/还没有模板。…」而不是错误分支「（模板读不到）」；select/建好均 disabled（详见 §4 注）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-template.js`（506 行，23954 B，git blob b3fffcdc） | exit 0 ×2（连跑） |
| viewer.html 内联脚本抽取 2 段 → 临时 .js → `node --check` | inline#1（行 322 起，5478 字符）exit 0；inline#2（行 419 起，66933 字符）exit 0；OK:2；合计 72411 字符 |
| 挂载点 viewer.html:113 实读 | `<script defer src="/blueprint-view/assets/viewer-template.js" onerror="/* P3 模块未合并：静默 */"></script>` 原样（master...HEAD 对 viewer.html 零 diff） |

## 2. 文件所有权（验证对象 4692a1d，本报告提交前）

`git diff --name-status master...HEAD`：

    A    assets/viewer-template.js   (506 行, t58)
    A    docs/p3-template-design.md  (353 行, t54)
    A    docs/p3-template-review.md  (67 行, t62)

`git diff --numstat master...HEAD` = 506/0、353/0、67/0（无删除行）。

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-template.js（其余既有 9 个模块零 diff）。
- `git diff --stat master...HEAD -- viewer.html index.js client.js package.json` → 空。
- `git status --porcelain` → 空（提交本报告前）。
- 落地范围：模块（t58）+ 设计档（t54）+ review 档（t62）；本报告另加 docs/p3-template-verify.md（仅 docs）。
- id 冲突：全 viewer.html 无 bpv-tpl/BpvTemplate 字面命中（挂载行是 viewer-template.js 文件名，不是新 id）。

## 3. 静态契约 grep（assets/viewer-template.js）

| 模式 | 命中 / 位置 |
|---|---|
| fetch( | 1（:230，唯一网络调用） |
| /studio/api/platform? | 1（:230） |
| URLSearchParams({ 项目: 项目, 加节点: '1' }) | 1（:229） |
| credentials: 'same-origin' / cache: 'no-store' | 1 / 1（:230，同一 fetch init） |
| value.模板们 | 2（:235 判数组、:236 取结果；只消费此字段） |
| host.平台操作 | 2（:275 用模板、:399 存成模板） |
| 动作: '用模板' / 动作: '存成模板' | 1（:275）/ 1（:399） |
| 覆盖 / POST | 0 / 0（无 覆盖 字段、模块无直 POST） |
| 节点们 | 1（:162，仅读 `x.节点们.length` 算节点数；不进写 body） |
| new MutationObserver | 1（:492） |
| document.addEventListener('click', … 捕获) | 1（:495，{capture:true, passive:true}） |
| bpv-tpl-style | 2 处字面（:32 getElementById 幂等检查、:34 s.id）；实建 style 仅 1（stub 量） |
| bpv-tpl-save-toggle | 2 处字面（:89 id、:90 class；同一钮，建在 #bpv-tpl-block 内） |

- 写 body 字面：`host.平台操作({ 动作: '用模板', 名: 名 })`（:275）、`host.平台操作({ 动作: '存成模板', 编号: 编号, 名: 名, 一句: 句 })`（:399）——都不带 项目（BpvHost.平台操作 viewer.html:1036 自动补）与 节点们/连线们/覆盖。
- 存成模板入口仅块内：saveToggle 由 建块() 放进 block（head→block），模块全文不触碰 header/顶栏（不含 querySelector('header')）。

## 4. 设计验收判据 M1–M6（预注册冻结）逐条

| # | 判据 | 机械面证据（静态 + t66 自建 DOM stub） | 判定 |
|---|---|---|---|
| M1 | 语法/所有权/挂载 | node --check ×2 exit0；master...HEAD 仅模块 + 设计/review 两份 docs（其余零 diff）；viewer.html:113 挂载行原样 | PASS |
| M2 | 读模板们契约 | 静态 §3：fetch 1、唯一 GET、URLSearchParams 项目+加节点=1、same-origin/no-store、只消费 value.模板们。stub：pick 值 ['', '甲','乙'] 文本 ['（不用模板）','甲（自带）','乙']；选甲→one 含「一句甲」「1 个节点」「自带」；选乙→含「（没有一句话说明）」；use 初始 disabled，选中后 enabled。失败面（HTTP500 / ok:false / value 缺 / 非数组 / 非 JSON / reject）→ pick.disabled、单 option「（模板读不到）」、one 含「模板读不到：…」、use.disabled=true。 | PASS（注 1） |
| M3 | 用模板提交/返回 | 静态：唯一用模板写调用 body 只有 动作+名；无 POST。stub：点建好 → 平台操作 1 次、deepEqual {动作:'用模板',名:'甲'}；返回 编号 N7/编号们 [N7,N8] → 本次 box 移除（block 随 box 消失）、loadTree('P') 1 次、success status 含 甲/N7/2 个节点/都停着；loadTree 返 false 不写 success；ok:false 原文 → msg data-tone=error 含原文 + status error 含原文，box/选择保留、use 恢复可用、无新请求，重试 throw 同；连点 2 次 → 平台操作仅 1 次；请求中项目切到 Q → 不 loadTree、不关 box、status 含「项目已切换」。 | PASS |
| M4 | 存成模板提交/返回 | 静态：入口仅块内 #bpv-tpl-save-toggle；body 恰 4 键、名/句 trim、无 覆盖/项目。stub：1 根→root-wrap.hidden=true、name 预填根名（'R'×60 → 截到 40 且等于 R×40）、summary=''；>1 根→root select 显示、option value=['N1','N2'] 文本 ['N1 根甲','N2 根乙']（滤 灰/队员/待删/非根/重复/未知）、name=''，选 N2 → 编号='N2'；0 根→面板不展开、msg 含「这张蓝图还没有节点，没有树可以存」、无 POST；空名→msg 含「要写模板的名字」、无 POST；点提交→ops 1 次、body deepEqual {动作:'存成模板',编号:'N1',名:'新名',一句:'一句新'}；成功→panel.hidden=true、aria-expanded=false、msg「已存成模板「新名」」tone=ok、再发 1 次 GET、pick.value='新名'、use enabled、不 loadTree；同名失败→原文+error、面板仍开、输入保留、无重读；IME Enter（isComposing）不发、普通 Enter 发。 | PASS |
| M5 | 注入/显隐/幂等/回归 | stub：恰 1 observer（target body，options 恰 {childList:true}）；doc click capture 监听恰 1；style 恰 1；#node-box 内恰 1 个 #bpv-tpl-block、紧邻 .bpv-foot 之前（`children[idx(block)+1]===foot`，foot 最后）；原字段在、name 值未变；root → hidden=false；父选 N1 change → hidden=true；改回 '' → false；addplus 直改 psel.value='N1'（无 change）+ 一次 click → 两个微任务后 hidden=true；box.remove()+新 box → 新 box 恰 1 块、旧 block isConnected=false、新 box 各自读 1 次 GET；重复 run → BpvTemplate 同引用、version 1、style/observer/click 监听/fetch 计数均不增、无重块；隐藏↔显示不新增 GET；原表单（viewer.html）相对 master 零 diff。 | PASS |
| M6 | 失败面 / 资源 / 现场盲验 | 静态 §3 grep：0 禁型、MutationObserver 1、doc click 捕获 1、style 1、无 innerHTML。stub 失败面无未捕获异常（Node 未因 unhandled rejection 退出）；空数组 [] → 设计 §3.4 空态（disabled+「（还没有模板）」+「还没有模板。…」+use disabled）见注 1；迟到 GET 在 box 已换/项目已换后不渲染旧数据（新 box 仍「（读模板中…）」disabled，旧模板名不出现）；迟到用模板响应在旧 box 已 remove、新 box 已开后不关新 box、不向其写 inline 成功；失败读后下一次同步自动重试（第 2 次成功渲染）。现场 §5.2 UIA/Network 盲验未做，留部署后。 | PASS（机械面） |

**注 1（非 finding）**：预注册 M2 把 `[]` 与 500/ok:false 并列为「读不到文案 + use.disabled」。实现遵设计 §3.4 的专门空列表分支：pick 单 option「（还没有模板）」、one「还没有模板。下面可以把图上的一棵树存成模板。」、use.disabled=true；错误分支才是「（模板读不到）/模板读不到：<message>」。按「空数组 = 合法的 0 模板」理解，判 M2 本意（不可用 + 有文案）成立；未改判据，如实记此措辞差异供后续统一。

## 5. 独立 DOM stub 复核（t66 自建，不复用 t58 自测脚本）

- 方法：`new Function('window','document','MutationObserver','queueMicrotask','URLSearchParams','fetch','console', code)` + 最小 DOM mock（createElement/createElementNS、querySelector/All、insertBefore、remove、addEventListener dispatch capture/bubble、MutationObserver 微任务、localStorage 非必需）；host stub：getTree/getProject/平台操作(记录 ops)/loadTree(记录 loads)/status(记录 statuses)；fetch spy 记录 URL/init。
- 用例与结果：PASS M2 read/select/failures；PASS M3 use-template paths；PASS M4 save-template paths；PASS M5 inject/visibility/addplus/idempotency；PASS M6 stale responses + retry → ALL T66 MECHANICAL SELFTESTS PASSED。临时脚本放 %TEMP%\bpv-template-verify-t66.mjs（未入库）。
- 覆盖细目：M2 读/选项/说明/5+ 种失败；M3 成功/loadTree false/ok:false/throw/防重/切项目；M4 1 根/多根/0 根/截 40/空名/成功重读/同名失败/IME；M5 注入/显隐/addplus 微任务/换 box/幂等/observer 配置；M6 迟到 GET（换 box、切项目）、迟到写（旧 box 已关新 box 已开）、失败重试。

## 6. 边界 / 未验项

- 未做：§5.2 的 in-viewer UIA + Network 盲验（真实 2 个自带模板读取、真用模板建树、真存模板+清场、真实 POST/GET 载荷/状态文案/节点数）。本轮纯机械，未起 viewer、未发任何请求、未写模板。
- 本轮未改任何源码；未触碰 Blueprint 项目或用户模板夹。
- 设计档与现行上游 2.0.10 布局差的免责已在设计 §0/§7 显式记（本 M 按任务书 README:13 加节点表单模板行口径，service 契约用现行）；机械验证按该设计判据。
- 结论依据：t62 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 7. 判定

**PASS —— p3/template（对象尖 4692a1d）机械面全过：M1 语法/所有权/挂载、M2 读模板们、M3 用模板、M4 存成模板、M5 注入/显隐/幂等/回归、M6 失败面/资源/迟到守卫 全部 PASS；§5.2 现场 UIA/Network 盲验留部署后执行。可进合并流程。**
