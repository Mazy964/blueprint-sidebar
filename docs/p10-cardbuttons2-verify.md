# P9·F2 修 按钮横排修复机械验证（p10-cardbuttons2-verify，t150）

- 执行：t150 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p10-cardbuttons2，分支 p10/cardbuttons2，尖 1285846（t149 review）；master 66bcfba，merge-base = d07c0d1（修复基线）。
- 范围：机械验证（不改代码）——node --check、viewer v41 两段内联编译、文件所有权、t148/t149 修复判据的静态/VM 对位（新旧 CSS 精确比较）、回归不破坏旧规则、资源纪律 grep。真机 Chrome computed/布局盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p10/cardbuttons2，仅 docs 新增）；未改源码、未起服务、未触碰真实画布。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-cardbuttons.js（31 行 / 6790 B / blob 74e4a87…）×2 exit 0；viewer.html 两段内联（inline#1 行338起 5478 字符；inline#2 行435起 68460 字符）node --check exit 0（OK:2，合计 73938 字符）；git diff --check exit 0。
- 所有权（merge-base d07c0d1...HEAD）：M assets/viewer-cardbuttons.js (3/2)、A docs/p10-cardbuttons2-review.md (41/0)；其它文件（viewer.html/index.js/client.js/package.json/其它 assets）零 diff 于 merge-base；viewer.html:129 挂载行原样；2 hunks（注释块 + CSS 字符串）；worktree clean。
- 独立 VM 断言 61 项 exit0：把 d07c0d1 的旧 CSS（15 条规则）与 HEAD 新 CSS（17 条）各自从模块捕获并逐条比较——**旧 15 条规则全部原样保留**（#1-13 相同；旧 #14 .bhead height24→新 #15；旧 #15 addplus→新 #17）；**新增恰 2 条**：#14 node-tools/node-actions flex 回横排、#16 ndock bhead 两行各 24（总 48）。
- 新增 #14：`body .bpc :is(#stage, .bpc-stage) .nbrick .node-tools, body .bpc :is(#stage, .bpc-stage) .nbrick .node-actions` / `display:flex; flex-wrap:nowrap; align-items:center; gap:4px; flex:0 0 auto;`。
- 新增 #16：`body .bpc :is(#stage, .bpc-stage) .nbrick.ncompact.ndock > .bhead` / `height:48px; min-height:48px; grid-template-rows:24px 24px;`；通用 .bhead #15 仍是 height:24px。
- 资源纪律：raw 禁型全 0（timer/observer/EventSource/WebSocket/fetch/addEventListener/innerHTML/localStorage/!important/onclick…）；纯 CSS 注入；幂等/预置 style 不动/head fallback 通过。
- 上游抽样：client.js 内嵌 CSS 实有 `.bpc .ncompact.ndock>.bhead { grid-template-rows:17px minmax(0,1fr); height:41px;min-height:41px; … }` → t140 的通用 height24 被 min-height41 压住属实，t148 的 ndock 覆盖有据。
- findings：无阻断。非阻断（t149 review §4）：ndock bhead 41→48（+7px）可能致 canvas 线锚/相邻砖 7px 微错位（需真 canvas 验）；「bhead 高 24」若按总高字面，ndock 实为 48（两行各 24）属必要偏离，t148 已注明。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check assets/viewer-cardbuttons.js（31 行，6790 B，blob 74e4a87202010fe7366c268e03fb18671892537a） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 338 起 5478 字符）exit 0；inline#2（行 435 起 68460 字符）exit 0；OK:2 |
| git diff --check master...HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| viewer.html:129 挂载行 | `<script defer src="/blueprint-view/assets/viewer-cardbuttons.js" onerror="/* P9 模块未合并：静默 */"></script>` 原样（viewer 零 diff） |
| assets/viewer-cardbuttons.js hunk | 2 hunks（注释块、CSS 字符串） |

`git diff --name-status / --numstat master...HEAD`（master 66bcfba；三点 diff 的 merge-base = d07c0d1，与 d07c0d1..HEAD 相同）：

    M    assets/viewer-cardbuttons.js     3/2
    A    docs/p10-cardbuttons2-review.md  41/0

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-cardbuttons.js（修改；无新 assets）。
- `git diff --name-only master...HEAD -- viewer.html index.js client.js package.json` → 空。
- 本分支相对基线 d07c0d1 只含 t148 修复（d035f96）+ t149 review（1285846）。

## 2. 新旧 CSS 精确比较（独立 VM，61 断言 exit0）

- 方法：`new Function('window','document','console', code)` + 最小 document 桩，分别跑 HEAD 代码与 `git show d07c0d1:assets/viewer-cardbuttons.js`；捕获 style#bpv-cardbuttons-style.textContent，剥注释后解析为 15（旧）/ 17（新）条规则并逐条 deepEqual。
- HEAD：style 恰 1（id bpv-cardbuttons-style，4241→**4627 字符 / 34 行 / 17 组花括号 / 17 条 rule**）、BpvCardButtons {version:1}；!important 0；无 bpv-empty-add。
- 旧 15 条规则全部保留：#1-13 逐条相同；旧 #14 .bhead height:24px → 新 #15 同；旧 #15 addplus → 新 #17 同。故 F1–F4 的按钮皮肤/语义全部未改。
- 新增规则 #14（紧接 focus-visible 之后）：
  - sel = `body .bpc :is(#stage, .bpc-stage) .nbrick .node-tools, body .bpc :is(#stage, .bpc-stage) .nbrick .node-actions`
  - body = `display:flex; flex-wrap:nowrap; align-items:center; gap:4px; flex:0 0 auto;`
- 新增规则 #16（通用 .bhead #15 之后、addplus #17 之前）：
  - sel = `body .bpc :is(#stage, .bpc-stage) .nbrick.ncompact.ndock > .bhead`
  - body = `height:48px; min-height:48px; grid-template-rows:24px 24px;`
- 通用 .bhead（#15）仍为 `height:24px;`——非 ndock 不改；ndock 以更高特异度（.nbrick.ncompact.ndock）压过 canvas .bpc .ncompact.ndock>.bhead。
- 幂等/守卫（HEAD）：重复 run → 同 BpvCardButtons 对象/不二次 createElement；删 API 再 run → style id 查重不新建；预置同 id style 不动；head=null → documentElement。

## 3. t148/t149 修复判据逐条对位

| 判据 | 机械证据 | 判定 |
|---|---|---|
| node-tools/node-actions 回横排 | 新 #14 同时选 .node-tools 与 .node-actions（各带 body .bpc :is(#stage,.bpc-stage) .nbrick 前缀）；body = display:flex; flex-wrap:nowrap; align-items:center; gap:4px; flex:0 0 auto | PASS（静态；Chrome 布局留盲验） |
| 不改按钮语义（t140 F1–F4） | 旧 15 条规则逐条 deepEqual 保留（22×22/toggle24/radius7/border-glass/surface-strong/icon14/hover 三色/focus-visible/disabled/.4/mark 黄红/active/scale/addplus）；新规则只改容器 display 与 bhead 高度 | PASS |
| ndock bhead 两行各 24 | 新 #16 在 #15 之后：height:48px; min-height:48px; grid-template-rows:24px 24px；上游抽样证实 canvas ndock bhead 实为 height41/min-height41 + rows17px minmax(0,1fr) → t140 的 24 曾被 min-height41 压住 | PASS（静态；真 canvas 留盲验） |
| 非 ndock bhead 保持 24 | 新 #15 = 旧 #14（height:24px）未变；#16 仅命中 .ncompact.ndock | PASS |
| 无泄漏/纯 CSS | 仍仅 1×style；禁型全 0；幂等/预置/head fallback 通过；无 !important | PASS |
| 无回归/不破行为 | 模块只改 CSS 字符串 + 注释；无 JS 逻辑/监听/DOM 结构变化；diff 仅该文件 + docs | PASS（静态） |

## 4. 资源纪律 grep（assets/viewer-cardbuttons.js）

| 模式 | 结果 |
|---|---|
| setInterval / setTimeout / EventSource / WebSocket / MutationObserver / IntersectionObserver | 0（全部） |
| innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( | 0（全部） |
| fetch( / XMLHttpRequest / sendBeacon / requestAnimationFrame / addEventListener | 0（全部） |
| localStorage / matchMedia / getComputedStyle / !important / onclick | 0（全部） |
| document.createElement / document.getElementById / tag.textContent / appendChild | 1 / 1 / 1 / 1 |

## 5. 上游 / viewer 抽样（只读）

- canvas client.js 内嵌 CSS 中 .bpc .ncompact.ndock>.bhead：grid-template-rows:17px minmax(0,1fr); height:41px;min-height:41px;padding:0 0 0 8px;… → t148 对 t140 的实测更正（24 被 min-height41 压住）有真源依据。
- viewer.html v41 仍含挂载点 :129；本轮 viewer 未改。

## 6. 边界 / 未验项

- 未做（依赖真实浏览器/canvas）：Chrome computed/真实 canvas 布局重跑——需实测 tools 3 钮同排、actions 2 钮同排、ndock bhead=48（两行各24）、tools/actions/标题/编号无交叠无裁切、.bhead 41→48 后线锚/相邻砖是否错位、按钮 hover/focus/disabled 视觉回归。t148 的 Chrome 实测与 t149 review 报告过，本轮未独立重跑，不声称实机。
- 非阻断：ndock bhead 41→48（+7px）可能致 canvas 排台树线锚/相邻砖微错位（需真 canvas 验）；若原验收按字面 bhead 总高 24，ndock 实为 48（两行各 24）是必要偏离，t148 已说明。
- 本轮未改源码；未起 viewer、未触碰真实项目/主题。
- 结论依据：t149 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 7. 判定

**PASS —— p10/cardbuttons2（对象尖 1285846）机械面全过：node --check module exit0 ×2；viewer v41 内联 2 段 OK:2；所有权仅 viewer-cardbuttons.js (3/2) + review docs；旧 15 条规则逐条保留、新增恰 2 条（flex 容器回横排 #14；ndock bhead 48/rows 24×2 #16）；t148/t149 判据静态/VM 61 断言 exit0；资源纪律禁型全 0。可进合并流程；真机布局盲验留部署后。**
