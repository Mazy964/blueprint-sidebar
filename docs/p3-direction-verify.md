# P3·K 方向切换机械验证（p3-direction-verify，t64）

- 执行：t64 executor-ds（2026-12-21）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p3-direction，分支 p3/direction，尖 3ceaeac（t60 review）；master / merge-base = 43b8598 v35。
- 范围：机械验证（不改代码）——node --check、viewer v35 两段内联编译、文件所有权、资源纪律 grep、设计 §4 的 K1–K6 机械可验面（独立最小 DOM stub 复核）。K1–K6 的真浏览器目视/像素盲验留部署后按设计 §5 执行；本轮不声称实机已验。
- 本轮唯一产物 = 本报告（提交到 p3/direction，仅 docs 新增）；未改任何代码、未起服务、未动真实 localStorage/项目。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：`assets/viewer-direction.js`（7108 B / 142 行）`node --check` exit 0 ×2；viewer.html 两段内联脚本抽取后 node --check 均 exit 0（OK:2，5478 + 67254 字符）。
- 所有权：master...HEAD 仅 A assets/viewer-direction.js、A docs/p3-direction-design.md、A docs/p3-direction-review.md、M viewer.html（+6/-2，单一 hunk，仅 BpvHost 增 重排）；其余共享文件零改动；worktree clean；viewer.html:111 挂载行原样。
- 资源纪律：禁型 grep 全 0（setInterval / setTimeout / EventSource / WebSocket / MutationObserver / innerHTML / insertAdjacentHTML / outerHTML / document.write / eval( ）；无 fetch/XHR/网络；唯一 requestAnimationFrame 字面在头注释（可执行 rAF 仅在 viewer.html:1728 BpvHost.重排）；addEventListener 2 处；textContent 1 处；createElementNS+setAttribute 造 svg。
- K1–K6 机械面：K1–K5 的模块逻辑（默认竖/切横/再切竖/读 localStorage 持久化/坏值与异常兜底）经独立 DOM stub 复核 PASS；K6 的接线（BpvHost.重排 = mirror.render() + rAF(fit)，模块切后必调）静态+stub PASS；实际砖位与取景目视留盲验。
- 上游契约抽样：台树规格 8 字段、方向键/读写、按钮文案/aria/title、两条 svg d 与已安装 @wbohui123 blueprint-canvas client.js 对应行逐字一致（见 §5）。
- findings：无阻塞。备注 1 条（非 finding）：模块头注释含 1 次 requestAnimationFrame 字样，机械 grep 需按「仅注释」读（见 §3）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-direction.js`（7108 B，142 行；git blob 6398d33…） | exit 0 ×2（连跑） |
| viewer.html 内联脚本抽取 2 段 → 临时 .js → `node --check` | inline#1（行 322 起，5478 字符）exit 0；inline#2（行 419 起，67254 字符）exit 0；OK:2 |
| 挂载点 viewer.html:111 实读 | `<script defer src="/blueprint-view/assets/viewer-direction.js" onerror="/* P3 模块未合并：静默 */"></script>`（v35 既有行；master...HEAD 的 viewer.html diff 仅 1720 hunk，不碰此） |

## 2. 文件所有权（验证对象 3ceaeac，本报告提交前）

`git diff --name-status master...HEAD`：

    A    assets/viewer-direction.js   (142 行, t56)
    A    docs/p3-direction-design.md  (197 行, t52)
    A    docs/p3-direction-review.md  (46 行, t60)
    M    viewer.html                  (+6/-2, t56)

- `git diff --name-only master...HEAD -- assets` → 仅 `assets/viewer-direction.js`（其余既有 9 个模块零 diff）。
- `git diff --name-only master...HEAD -- index.js client.js package.json` → 空。
- `git diff master...HEAD -- viewer.html`：唯一 hunk `@@ -1720,9 +1720,13 @@`；只改 BpvHost 尾（注释 + `重排: function () { if (mirror) { try { mirror.render(); requestAnimationFrame(fit); } catch (e) { status('重排失败：' + (e && e.message), 'error'); } } }`），与设计 §2.6 授权的最小接线一致。
- `git status --porcelain` → 空（提交本报告前）。
- 落地范围：设计档+review+模块+viewer 接线；本报告另加 docs/p3-direction-verify.md（仅 docs）。

## 3. 资源纪律 grep（assets/viewer-direction.js，全文件）

| 模式 | 命中 |
|---|---|
| setInterval / setTimeout / EventSource / WebSocket | 0 / 0 / 0 / 0 |
| MutationObserver / innerHTML / insertAdjacentHTML / outerHTML / document.write / eval( | 0（全部） |
| fetch( / XMLHttpRequest / sendBeacon / window.open / location.href | 0（模块零网络） |
| requestAnimationFrame | 1 命中 = 头注释 :13（解释 viewer 的 BpvHost.重排 用）；模块无可执行 rAF |
| addEventListener | 2：:102 钮 click（切）；:140 DOMContentLoaded `{once:true}` |
| setAttribute | 10：svg 7 + path d 1 + aria-pressed 1 + aria-label 1 |
| textContent | 1（:86 按钮文字）——无 innerHTML 拼串 |
| 幂等守卫 | :20 `if (window.BpvDirection) return;`（在任何副作用前）；包装器 `__bpvDirection` 防重包 :47/:54 |

- 可执行 requestAnimationFrame 只在 viewer.html:1728（BpvHost.重排）；另一处 :534 系 v35 原 `if (needFit) requestAnimationFrame(fit)`，非本次新增。
- 模块无定时器/长连接/观察器/网络；唯一全局副作用=包装 排台树、注入 1 个 header 钮、暴露 BpvDirection。

## 4. 设计验收 K1–K6（预注册）——机械可验面逐条

| # | 判据 | 独立复核（源码行 + DOM stub） | 判定 |
|---|---|---|---|
| K1 默认竖 | 读方向 :34-37（`getItem(键)==='横'?'横':'竖'`）；包装 :51 注入 方向。stub：localStorage 无 key → `BpvDirection.方向()==='竖'`；钮 span=竖排、aria-pressed=false、title/aria-label 竖态、d=竖 path；包装后规格 8 字段 + 方向:'竖' | PASS（模块面） |
| K2 切横 | 点钮 dispatch click → `切()` :119-125 翻转→记方向(写 storage='横')→同步钮→重排。stub：方向='横'；storage map[键]='横'；BpvHost.重排 计数 1；span=横排、aria-pressed=true、横态 title/aria-label、d=横 path；包装后规格方向='横' | PASS（模块面） |
| K3 再切竖 | 再点/再 `切()`。stub：storage='竖'；重排计数 2；回竖排状态、d=竖 path；再切一次又横（计数 3） | PASS（模块面） |
| K4 持久化 | 启动时 `var 方向 = 读方向()` :28。stub：初始 storage[键]='横' 的全新环境，未点击即 `方向()==='横'`、钮为横态、包装规格方向 '横' | PASS（模块面；真 F5 属浏览器行为，留盲验） |
| K5 坏值兜底 | 坏值 ['竖','歪','horizontal','1','','H','横 '] → 全部 '竖'；getItem 抛异常 → '竖'；setItem 抛异常 → 切仍生效（会话内 '横'）、不抛、无 warning | PASS（模块面） |
| K6 重排/取景 | viewer.html:1728-1729 `重排 = mirror.render(); requestAnimationFrame(fit)`（mirror 声明 :425，fit 定义 :666，同 IIFE）；模块 `重排()` :110-117 调 BpvHost.重排，缺方法/缺 host 只警不抛（stub：noHost/no重排 → 返回 false，切仍成）。stub：3 次切 → 重排计数 3 | 接线 PASS（静态+stub）；实际砖位/取景目视留盲验 |

**独立 DOM stub 复核（t64 自建，不复用 t56 的桩）**：`new Function('window','document','console', code)` + 最小 El mock（createElement/createElementNS、header+#status、querySelector/insertBefore/remove/addEventListener/dispatch）、localStorage mock、`__BpView.排台树` 记录桩、`BpvHost.重排` 计数桩。用例：默认+点击切+再切+API 切、规格（undefined/null/部分自定义/自定义横层距保留/传入对象不被改）、钮位置（#status 紧前）、两态 literal、持久化/坏值/异常、缺 __BpView / 缺 排台树 / 缺 BpvHost / 缺 重排（不抛、只警）、重复 run 幂等（BpvDirection 同一引用、排台树不重包、钮不重复）、readyState=loading 时 DOMContentLoaded once 后启动。**ALL DIRECTION SELFTESTS PASSED**（临时脚本在 %TEMP%，未入库）。

## 5. 上游契约采样对照（已安装 @wbohui123 blueprint-canvas/client.js，只读）

| 事实 | 上游行 | 对照结果 |
|---|---|---|
| 台树规格 8 字段 | :1693 `{ 列缝: 28, 行缝: 28, 层距: 56, 根缝: 56, 顶: 80, 左: 40, 加号边: 18, 加号缝: 5 }` | 与模块 :26 副本逐字一致；stub 验 undefined 规格补齐 8 字段+方向（不产生 NaN 所需字段全） |
| 方向键/读/写 | :6163 key；:6165 严格 '横'；:6168 写 `d==='横'?'横':'竖'` | 与模块 :23/:34-41 同口径（异常→竖、写失败静默） |
| 钮文案/aria/title | :8183-8185 | 与模块 :78-90 四段字面一致（横/竖两态） |
| svg path d | :8187 横 / :8188 竖 | 与模块 :72-73 逐字一致 |
| 方向语义消费点 | :1619 `横 = 规格.方向 === '横'`；:2126 `竖 = (规格.方向||'竖') !== '横'`；:2127 解构无兜底；:2128 横层距 ?? 72 | 与设计 §1.3 相符；stub 证实包装必带全 8 字段+方向末位 |
| 上游合并点 | :6545 `{...台树规格, 方向}`；:7709 排台树 调用 | 与我们的 wrapper `Object.assign({},副本,规格||{},{方向:方向})` 同构（模块方向恒末位） |

## 6. 边界 / 未验项

- 未做：真浏览器/DSH viewer 的 K1–K6 目视盲验（根列位置、连线方向、fit 后是否出视野、F5 实刷新、真实 localStorage）——部署后按设计 §5 盲验；本轮不声称。
- 本轮未改任何源码；未起服务；未触碰真实 localStorage 或 Blueprint 项目。未跑业务请求。
- 备注（非 finding）：模块头注释 :13 有一次 requestAnimationFrame 字样（描述 viewer 接线），如用 grep 数 rAF 需注明「注释，不是调用」。可执行 rAF 只在 viewer.html:1728（及 v35 原 :534）。
- 结论依据：t60 review PASS + 本轮机械复核；本报告不改设计判据、不改代码。

## 7. 判定

**PASS —— p3/direction（对象尖 3ceaeac）机械面全过：语法/内联编译 exit0；所有权仅设计+review+模块+viewer.html BpvHost 一处最小接线（+6/-2）；资源纪律零禁型命中；K1–K5 模块逻辑与 K6 重排接线经独立 stub/静态复核通过；K1–K6 实机目视盲验留部署后按设计 §5 执行。可进合并流程。**
