# P4·Q Esc 停止机械验证（p5-escstop-verify，t85）

- 执行：t85（writer-ds2，2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p5-escstop（分支 p5/escstop，尖=491831d，基线 d5f5947=v36）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 Q1–Q6 的机械面；独立 Node vm+DOM-stub 冒烟（67 断言）+ 复跑 t77 writer 的 vm 冒烟（escstop-smoke.cjs，97 assertions）。**部署后真机盲验留验证轮。**
- 证据脚本（%TEMP%，未入库）：p5escstop-verify-smoke.js（本轮独立写）· escstop-smoke.cjs（t77 writer）· p3guide-extract-inline.js · p3guide-grep.js。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-escstop.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 67254 字符）×2 exit 0（OK:2）。
- 文件所有权：d5f5947..491831d = **A 3 档 + 本报告**（assets/viewer-escstop.js 224 行 / docs/p5-escstop-design.md 351 / docs/p5-escstop-review.md 49 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:117 挂载点为 v36 既有行；工作树 clean。
- 资源纪律（剥注释后 182 行）：fetch/XMLHttpRequest/EventSource/WebSocket/sendBeacon、setInterval/setTimeout/requestAnimationFrame/requestIdleCallback、MutationObserver/IntersectionObserver/ResizeObserver、localStorage/sessionStorage/indexedDB、innerHTML/insertAdjacentHTML/document.write、eval/new Function **全部 0**；window.addEventListener **恰 4**（keydown/compositionstart/compositionend capture + blur，:217-220），document.addEventListener **0**；无 createElement（不改 DOM、全只读查询）。
- 设计判据 Q1–Q6 机械面逐条有构件（§4）；**独立 vm+DOM-stub 67/67 PASS**；t77 writer 冒烟复跑 **97 assertions PASS**。
- **无 finding**。设计 §3.7/§6 已声明的边界（外部类型 v1 不做、busyOps 不共享、拖拽 3px 前微窗、切项目前先写 running 文案）原样带出不阻塞。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-escstop.js（10268 B，224 行，sha256 C47D05C5…D846） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 67254 字符，node --check exit 0 ×2（OK:2） |
| 模块内 JS 结构 | `'use strict'` IIFE :18-19；闭合 IIFE :224；`if (window.BpvEscStop) return` :20；无 eval/new Function |

挂载点实读（viewer.html:117，v36 既有行）：`<script defer src="/blueprint-view/assets/viewer-escstop.js" onerror="/* P4 模块未合并：静默 */"></script>`。

## 2. 文件所有权

`git diff --name-status d5f5947..491831d`（基线 v36=d5f5947，merge-base=d5f5947）：

```
A  assets/viewer-escstop.js      (224 行)
A  docs/p5-escstop-design.md     (351 行)
A  docs/p5-escstop-review.md     (49 行)
```

- `git diff --numstat d5f5947..HEAD`：224/0、351/0、49/0 —— 纯新增；本轮再 + docs/p5-escstop-verify.md（本档）。
- `git diff d5f5947..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：**零共享改动**（设计 §0 承诺）。
- 工作树 clean；本验证只新增本报告，不改任何代码；未新增依赖/构建产物。

## 3. 资源纪律（剥注释后 182 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch / XMLHttpRequest / EventSource / WebSocket / sendBeacon | 0 | 停止走 BpvHost.平台操作/loadTree（宿主 fetch，非模块自有） |
| setInterval / setTimeout / requestAnimationFrame / requestIdleCallback | 0 | 无定时器 |
| MutationObserver / IntersectionObserver / ResizeObserver | 0 | 无观察器 |
| localStorage / sessionStorage / indexedDB | 0 | 不写存储 |
| innerHTML / insertAdjacentHTML / document.write | 0 | — |
| eval / new Function | 0 | — |
| document.addEventListener / window.addEventListener | 0 / 4 | keydown :217 capture；compositionstart :218 capture；compositionend :219 capture；blur :220 冒泡 |
| createElement / createElementNS | 0 / 0 | 不建 DOM、只 querySelector/querySelectorAll |
| preventDefault / stopImmediatePropagation | 各 1（:176 / :177） | 仅在 onKey 全守卫通过后调用 |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js）。头注释的自述命中不计。

## 4. 设计判据 Q1–Q6 逐条（机械面）

判据原文 = docs/p5-escstop-design.md:240-251（预注册冻结，未改口径）。行号 = assets/viewer-escstop.js（224 行）。

| # | 判据 | 机械面证据 | 机械判定 |
|---|---|---|---|
| Q1 | 主路径 · 选中且在跑 | 选中候选 :50-74（`.nbrick.sel[data-brick]` :54∪`.band[aria-pressed="true"]` closest :61-66），`选中节点` 仲裁 :76-98；`可停` = 状态『在做』且 普通/专家 :35-37；onKey 全守卫后 :176-180；`停` :129-154：status running :133 → 平台操作({动作:'暂停',编号}) :134 → loadTree(项目) :140 → status('已暂停：'+号,'success') :142 | ✓（独立 vm：target `{号:'N0',node_id:'N0'}`；Esc defaultPrevented+stopped；平台操作恰 1 次且 body 仅 `{动作:'暂停',编号:'N0'}`；loadTree(['P'])；status running→success；pending 清空） |
| Q2 | 空闲/未选中不拦 | 可停 :35-37；onKey 早退 :159-173；只读 target() :187-200（同样 启用→项目→树→选中→可停 → 否则 null） | ✓（vm：idle 选中 / 无选中 / 无项目 / tree null / 外部类型 在做 → 都不消费、0 平台操作、0 status） |
| Q3 | 弹窗/菜单优先 | 浮层选择器 :30-31（dialog[open] / [role=dialog] / [aria-modal] / [role=menu] / [role=listbox] / [popover]:popover-open / .bpv-ops2-info / .bpv-switcher / .bpv-switcher-menu / .bpv-dialog）；`有浮层` :111-122（排除 hidden/inert/aria-hidden，getClientRects>0）；`拖拽中` `.bpv-drag-lift` :124-126；守序 :164-166 | ✓（vm：可见浮层 → 不消费 0 调用；hidden/零 rect 不误挡；.bpv-drag-lift → 让路不消费） |
| Q4 | 输入 / IME / 修饰键 | onKey 守卫序 :158-164：启用 :158 → key :159 → defaultPrevented/repeat :160 → IME isComposing/组合中/keyCode229 :161 → 修饰键 :162 → fullscreenElement :163；让路目标 :101-109（isContentEditable / input,textarea,select,iframe,contenteditable,.xterm,[data-terminal],[inert]）；compositionstart/end :183-184 + blur :185（监听 :218-220） | ✓（vm：input/ce/inert 目标、isComposing、229、repeat、ctrl/alt/meta/shift、非 Escape、defaultPrevented 已真、fullscreen 全部不消费；compositionstart 后不消费→compositionend 恢复；blur 复位） |
| Q5 | 防连按 / 收尾 | 挂起 :25；key=项目\|node_id :175；先 preventDefault+stopImmediatePropagation :176-177 再 `if (挂起[key]) return` :178-179 再置位 :179；`停` finally delete :151-153；切项目守卫 :135/:141；ok:false :136-139；仅 读好 才 success :142；catch :143-150 | ✓（vm：pending 中第 2 次 Esc 仍消费但平台操作仍 1；ok:false → status message error、不 loadTree、pending 清；loadTree false → 无 success；平台操作/ loadTree 在途切项目 → 不跑旧树/不写 success；异常 → error+finally 清） |
| Q6 | 回归 / 资源 | `enabled` :205 与守卫 :158；幂等 :20；BpvHost 缺 → 仅 warn、不注册监听 :211-215（API :203-208 仍暴露）；4 常驻监听 :217-220 随 iframe；§3 grep 0；§2 diff 仅 4 档零共享 | ✓（vm：enabled(false) → target null 不消费，enabled(true) 恢复；双载同对象且监听不翻倍；无 host 无监听但 API 在；2 .sel 用 BpvNav.session 恰 1 命中→仲裁，命中不了/无 BpvNav→null 不拦） |

补：静态专项：`preventDefault` / `stopImmediatePropagation` 各恰 1 处（:176/:177，均在守卫之后）；`addEventListener` 恰 4（无 document 级）；无 `createElement`（不改 DOM）。

## 5. 复核证据（本轮独立跑）

### 5.1 独立 Node vm+DOM-stub 冒烟 — 67/67 PASS

- 自写 %TEMP%\p5escstop-verify-smoke.js（Node 24.20.0 `vm.runInNewContext`）：假 window/document/BpvHost/BpvNav（bricks sel/pressed、overlay hidden/visible、dragLift、fullscreen、受控 platformImpl/loadImpl 的 Promise、状态调用记录）；加载分支的 assets/viewer-escstop.js 真文件。
- 覆盖：Q1 主路径+band 信号+号 null 回退 node_id；Q2 idle/无选中/无项目/树 null/外部类型；Q3 可见/hidden/零 rect 浮层、.bpv-drag-lift；Q4 输入目标×3、isComposing/keyCode229/repeat/四修饰键/非 Escape/已 defaultPrevented/fullscreen、compositionstart→end、blur 复位；Q5 pending 第 2 次 Esc 仍消费但不重发、ok:false、loadTree false 不写 success、平台操作/loadTree 在途切项目守卫、异常 finally 清；Q6 enabled(false/true)、幂等、监听捕获位、无 host、双 .sel 仲裁/歧义/无 BpvNav。
- 输出末行：`SUMMARY pass=67 fail=0`（exit 0）。

### 5.2 复跑 t77 writer 冒烟 — `ALL SMOKE TESTS PASSED (97 assertions)`

- 直接运行 %TEMP%\escstop-smoke.cjs（读本分支 viewer-escstop.js；本轮未改脚本）→ 97 assertions PASS。

### 5.3 局限

- 都是本地 vm 假 DOM（无真浏览器/真 iframe/真键盘）。**真机 UIA / 真键（cua pressKey） + 合成 KeyboardEvent 的 Q1–Q6 盲验留合并部署后**；本报告只封机械面（构件齐/逻辑在假 DOM 下成立/纪律）。
- 未发 studio 请求、未改库、未改代码——唯一新增本报告。

## 6. 已声明边界（非 finding，如实带出）

- **外部类型 v1 不做**（设计 §3.7-1）：`claude_code` 等类型即使 在做，`target()` null、不消费——vm 已证。
- **busyOps 不共享**（§3.4/§6-5）：先点砖上暂停钮再 Esc 可能再发 1 次 `暂停`（服务端暂停幂等）——设计已声明，本轮不改。
- **拖拽 pre-threshold 微窗**（§6-4）：pointerdown 后 <3px 尚无 `.bpv-drag-lift`，Esc 走停止——设计接受。
- **切项目前已写 running 文案**（§3.4）：`停` 在 await 前先 status running；await 后发现项目变了就不写失败/success、不 loadTree（vm 已证 loadTree 0 次、无 success）——符合设计「await 后先核」。
- 其它：设计 §6 其余条目（新浮层纳入、状态快照、键在别的文档等）为已声明取舍；**无未声明的缺陷/待改项**。

## 7. 判定

**PASS（机械面）** — p5/escstop（尖 491831d，基线 d5f5947=v36）：node --check/内联编译全过；纯新增 3 档 + 本报告、零共享改动（viewer.html/index.js/client.js diff 0 行）；资源纪律禁用词全 0、listener 恰 4；Q1–Q6 机械面构件齐；独立 vm+DOM stub 67/67 PASS + t77 writer vm 冒烟 97 assertions PASS。**t81 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §5 做真机 UIA/真键/合成键盲验。

（本轮只本地跑 node/grep/vm；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
