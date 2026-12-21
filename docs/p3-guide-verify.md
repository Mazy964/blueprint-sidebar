# P3·N 使用说明机械验证（p3-guide-verify，t67）

- 执行：t67（writer-ds2，2026-12-21）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p3-guide（分支 p3/guide，尖=974e8b4）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 N1–N5 的机械面；另做独立 Node vm DOM-stub 冒烟（69 断言）并复用 t59 的无头 Chrome harness 在真 Chromium（CDP）复核。**部署后现场 UIA 盲验留合并部署验证轮。**
- 证据脚本（%TEMP%，未入库）：p3guide-grep.js（剥注释计数）· p3guide-stub.js（独立 DOM-stub）· p3guide-extract-inline.js；bpv-guide-browser.mjs / bpv-guide-harness.html / bpv-guide-shot-*.png（t59 writer 的）。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-guide.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 66933 字符）×2 exit 0（OK:2）。
- 文件所有权：43b8598..974e8b4 为 **A 3 档 + 本报告**（assets/viewer-guide.js 296 行 / docs/p3-guide-design.md 266 / docs/p3-guide-review.md 53 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:114 挂载点为 v35 既有行。工作树 clean。
- 资源纪律（剥注释后 261 行）：fetch/XMLHttpRequest/EventSource/WebSocket/sendBeacon、setInterval/setTimeout/requestAnimationFrame/requestIdleCallback、MutationObserver/IntersectionObserver/ResizeObserver、localStorage/sessionStorage/indexedDB、innerHTML/insertAdjacentHTML/document.write、eval/new Function **全部 0**；document/window.addEventListener **0**；addEventListener 共 7（入口钮 1 + dialog 内 6，随 dialog 回收）。
- 设计判据 N1–N5 机械面逐条有构件（§4）；独立 vm DOM-stub 冒烟 **69/69 PASS**；真 Chromium CDP 复核 **BROWSER TESTS OK**（AX dialog Name=使用说明、三页互斥、Tab 环、焦点返还、0 新请求、0 console error）。
- **如实带出 1 条非阻塞 finding（既有环境，非本模块引入）**：设计 N5 的 360px 窄窗子句实测未达——书钮 rect l=378…r=408 落在 360 视口外（v35 header 无书钮时 scrollWidth 已 370>360）。详见 §6 F-N5-360，留盲验按原判据如实记录 / 队长裁。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-guide.js（14370 B，296 行，sha256 3A30F08A…3202） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 66933 字符，node --check exit 0 ×2（OK:2） |
| 模块内 JS 结构 | `'use strict'` IIFE :11-12；window/document 缺 → return :13；顶层 try/catch :16/:293-295；无 eval/new Function |

挂载点实读（viewer.html:114，v35 既有行）：`<script defer src="/blueprint-view/assets/viewer-guide.js" onerror="/* P3 模块未合并：静默 */"></script>`。

## 2. 文件所有权

`git diff --name-status 43b8598..974e8b4`（基线 v35=43b8598，merge-base=43b8598）：

```
A  assets/viewer-guide.js      (296 行)
A  docs/p3-guide-design.md     (266 行)
A  docs/p3-guide-review.md     (53 行)
```

- `git diff --numstat 43b8598..HEAD`：296/0、266/0、53/0 —— 纯新增；本轮再 + docs/p3-guide-verify.md（本档）。
- `git diff 43b8598..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：无共享改动、无最小接线点（设计 §⑤ 兑现）。
- 工作树 clean（实现 ffcef9e + review 974e8b4 之后无未提交物）；本验证只新增本报告，不改任何代码。
- 未新增依赖/构建产物；唯一常驻新 DOM = `button#bpv-guide-open` + `style#bpv-guide-style`（打开时才建 `dialog#bpv-guide-dialog`，关即 remove）。

## 3. 资源纪律（剥注释后 261 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch / XMLHttpRequest / EventSource / WebSocket / sendBeacon | 0 | 不依赖 BpvHost；不订阅 bpv-frame |
| setInterval / setTimeout / requestAnimationFrame / requestIdleCallback | 0 | 无定时器 |
| MutationObserver / IntersectionObserver / ResizeObserver | 0 | 无观察器 |
| localStorage / sessionStorage / indexedDB | 0 | 不记完成态、零写入 |
| innerHTML / insertAdjacentHTML / document.write | 0 | 全部 createElement + textContent（textContent 5 处） |
| eval / new Function | 0 | — |
| document.addEventListener / window.addEventListener | 0 / 0 | 无常驻监听 |
| addEventListener 合计 7 | 入口钮 click :118；dialog 内 closeBtn :226、prev :227、next :228、d click(backdrop) :233、d keydown :234、d close :258 | 6 个全挂 dialog，随 d.remove() 回收 |
| createElement 4 / createElementNS 1 | :83 / :89 | svg 用 SVG_NS；`setAttribute` 不拼 HTML |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js）。头注释（:1-10）的自述命中不计。

## 4. 设计判据 N1–N5 逐条（机械面）

判据原文 = docs/p3-guide-design.md:226-230（预注册冻结，未改口径）。行号 = assets/viewer-guide.js（296 行）。

| # | 判据 | 机械面证据 | 机械判定 |
|---|---|---|---|
| N1 | 入口唯一 | 入口钮 `buildOpenButton` :102-120：id/class/type、`aria-label=使用说明` :107、`aria-haspopup=dialog` :109、`aria-expanded=false` :110；icon-only（无 textContent；svg 带 `aria-hidden=true` + 上游书本 path :111-116）；:279-285 取 header/#status，`header.insertBefore(openBtn, statusEl)` :285（顺序=收件箱后/#status 前）；`if (dlg) return` :118/:140；`aria-expanded` 开 true :271 / 关 false :221；dialog 只在 openGuide 内建 :142-201、finish 里 remove :211-224（未开时 DOM 无）；幂等 :14-15 + :95（双保险）；`window.BpvGuide` :287-292 | ✓（vm + Chrome INIT/RELOAD 吻合） |
| N2 | 三页内容与页码 | `PAGES` :18-52（3 页，条数 4/6/5，缺口句逐字）；h3 `pg.名` :177；li `pg.条们[j]` :179；缺口 `<b>这一版还没有：</b>`+text :180-182；页 section 互斥 `hidden` :129 / :176；folio `'0'+(n+1)+' / 03'` :130；播报 :131；prev.disabled :132；next 文案/title :134-135 | ✓（vm：3 页 li/gap/标题 **与设计 §2 逐字**（空白折叠）；Chrome AX 三页互斥） |
| N3 | 翻阅状态机 | show(n) 夹取 0..2 :125-126；next<2 show(n+1) 末页 closeGuide :228-232；prev page>0 :227；重开 show(0) :263；←→（带修饰忽略）:250-256；Esc=原生 close → `close` 事件 finish :258；backdrop（target===d）:233；× 钮 :226；finish 回焦 openBtn :220-222；prev 失焦救援 :136 | ✓（vm 全过；Chrome KEYBOARD paging / DONE-CLOSE / ESC / BACKDROP / CLOSE BUTTON / FOCUS RESCUE 全 OK） |
| N4 | UIA 可读 | dialog `aria-labelledby=bpv-guide-title` :145 + h2 id :154；h3/正文真 DOM 文本；`role=status aria-live=polite` :164-168；close btn aria-label=关闭使用说明 :157；prev/next 文案来自 textContent :191/:195；hidden 页不在无障碍树 :176；Tab 显式环 close→prev(可用)→next :236-248；焦点 d.focus :272；`tabindex=-1` :146 | ✓（Chrome AX：dialog Name=使用说明、heading、正文在树、hidden 页不在、status 在；Tab 环 4 步仍 dialog 内；Shift+Tab 回绕） |
| N5 | 纪律与无回归 | node --check 0；禁用词全 0（§3）；diff 仅 4 档零共享（§2）；vm 证实 document/window listener 0、id 幂等；Chrome DISCIPLINE OK（netAfterLoad 3=加载期, 其后 0 请求, 0 error/异常）、RELOAD OK（1 钮/1 样式/open=false/dlg=false）；既有 7 钮+项目下拉仍按原样（harness 原 header 原样保留，模块只 insertBefore 一枚钮） | 机械面 ✓；**360px 子句 ✗ → §6 F-N5-360** |

补：Chrome 实测 609 宽: `headerScrollW=609=innerW`、钮 rect [30×28] 在 header 内、header 高 42.1875（+钮前后相同）；dialog 520 宽。

## 5. 复核证据（本轮独立跑）

### 5.1 独立 Node vm DOM-stub 冒烟 — 69/69 PASS

- 自写 %TEMP%\p3guide-stub.js（Node 24.20.0 `vm.runInNewContext`）：最小假 DOM（El：children/attributes/listeners/hidden/disabled/open、dialog.showModal/close(派 close 事件)、document.activeElement、事件 dispatch、connected 过滤）；**加载 p3/guide 分支的 assets/viewer-guide.js 真文件** + 解析 docs/p3-guide-design.md §2 作期望。
- 断言覆盖：N1 入口/属性/图标 path/插入位/幂等/双载；N2 三页 4/6/5 条+缺口句逐字（空白折叠）+互斥 hidden+folio+live；N3 1→2→3、末页「看完了 ✓」关闭、3→2、边界、重开回 1、←→ 带修饰忽略、Esc 路径（dialog.close→close 事件）、backdrop、×、焦点返还、prev 失焦救援；N4 dialog aria-labelledby/tabindex/role=status、Tab 环（page1 跳 disabled prev; page2 含 prev）、Shift+Tab；再载不增钮、连点/直调 open 仍单 dialog、`BpvGuide.close()`。
- 输出末行：`SUMMARY pass=69 fail=0`（exit 0）。

### 5.2 真 Chromium（t59 harness 重跑，verify 未改脚本）— BROWSER TESTS OK

- 复用 t59 writer 在 %TEMP% 的 bpv-guide-browser.mjs + bpv-guide-harness.html（v35 真 header + 真 style 块）——本 verify 只重跑，不改。输出：INIT OK、GEOM 609、AX status、TAB p1 #1–#4、TAB p1 OK、SHIFT+TAB WRAP OK、AX page2 OK、KEYBOARD paging OK、FOCUS RESCUE OK、DONE-CLOSE OK、ESC OK、BACKDROP OK、CLOSE BUTTON OK、NARROW 360 closed/dialog、DISCIPLINE OK、RELOAD OK、**BROWSER TESTS OK**。
- AX（Chrome `Accessibility.getFullAXTree`）断言：dialog Name=使用说明；button 关闭使用说明 / ← 上一页 / 下一页 → / 看完了 ✓；heading 使用说明 / 顶栏与项目；page1 正文+缺口句在树、page2/3 不在；翻到 2/3 后互斥成立；status 文本在树。
- 纪律：`netAfterLoad=3, netTotal=3`（加载期只 3 个资源），开合翻页 0 新请求；0 console error，0 未捕获异常；reload → 1 钮 1 样式 closed。
- **局限**：这是本地 file harness（非部署后的 DSH 侧栏 iframe），真机 UIA 文档树盲验仍未跑（留合并部署后）。独立编写部分是 §5.1 的 stub 与 §3 的 grep；§5.2 复用 writer harness。

## 6. 发现（如实带出）

### F-N5-360 — 非阻塞；既有环境；N5 的 360px 窄窗子句实测未达

- **设计 N5 原话（预注册冻结，不改）**：「窄到 360px 宽：书钮仍可 Invoke、未遮挡、header 高不增、无横向滚动条」。
- **Chrome 实测**（本轮重跑 t59 harness 的输出）：`NARROW 360 closed {"innerW":360,"rect":{"l":378,"t":35.37,"r":408,"b":63.37,"w":30,"h":28},"headerH":99.75,"headerHWithout":99.75,"headerScrollW":408,"headerScrollWWithout":370,"docScrollW":360,"bodyScrollW":408,"htmlOverflowX":"hidden","hitIdAtViewportEdge":""}` → 书钮几何落在 360 视口外（l=378），不可见、不可 Invoke。
- **归因**：v35 header 自身（无书钮）在 360 下 scrollWidth 已 **370 > 360** = 既有溢出；本模块只加 30px 钮 + 8px gap → 408。同次实测：header 高不增（99.75 前/后同）、docScrollW=360（html overflow-x hidden，无文档级横滚）、dialog 在 360 下 336 宽正常。修需共享 header CSS（换行/收字），超出本模块范围（t59 已声明；t63 review 注记 B）。
- **处置**：不改判据、不为此改本模块；记 finding 供队长/盲验知悉。**盲验时按原文如实记录 N5 该子句不达**；是否把 360px 子句移出验收线或另开 header 顺修，交队长裁。与 t59 writer caveat 独立复现一致。

### F-NOTE-37 — 文档措辞参照（非缺陷）

- 设计 §3.6（:214）的「既有 37px」= viewer.html:143 `#viewport top:37px` 常量；Chrome harness 实测 header 高 **42.1875**（加钮前/后同值）。N5 的「header 高不增」成立；只是 37 是布局常量、不是实测 height。不是代码缺陷，盲验以实测为准。

### 非发现（已阅，无需动作）

- t63 review 注记 A：三页缺口句把同行 K/L/M 列「还没有」= 设计冻结的 v35 快照（设计 §2/§7 声明，改词交队长）——无新动作。
- 无其他 blocker / 中 / 低发现；N1–N5 机械面及本地 Chrome 半面全过。

## 7. 判定

**PASS（机械面）** — p3/guide（尖 974e8b4，基线 43b8598=v35）：语法/内联编译全过；纯新增 3 档 + 本报告、零共享改动（含零 index.js/client.js/viewer.html diff）；资源纪律禁用词全 0；N1–N5 机械面构件齐，独立 vm DOM-stub 69/69 PASS、真 Chromium CDP 复核 BROWSER TESTS OK。**t63 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §④ 做真机 UIA 盲验。

**带出**：F-N5-360（既有 header 360px 溢出致 N5 窄窗子句字面未达；非本模块引入、不阻塞机械判定，盲验按原口径记录）。

（本轮范围：只在本地跑 node/grep/vm/headless Chrome（localhost harness）；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
