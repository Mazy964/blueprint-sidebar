# P4·R 插槽页机械验证（p5-slot-verify，t86）

- 执行：t86（writer-ds2，2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p5-slot（分支 p5/slot，尖=9c731e9，基线 d5f5947=v36）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 R1–R5 的机械面；独立静态断言 81/81 PASS；复跑 t78 writer 的 DOM-stub 冒烟（bpv_slot_smoke.mjs，SMOKE PASS）。**部署后真机 UIA/Network 盲验留验证轮。**
- 证据脚本（%TEMP%，未入库）：p5slot-verify-static.mjs（本轮独立写）· bpv_slot_smoke.mjs（t78 writer）· p3guide-extract-inline.js · p3guide-grep.js。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-slot.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 67254 字符）×2 exit 0（OK:2）。
- 文件所有权：d5f5947..9c731e9 = **A 3 档 + 本报告**（assets/viewer-slot.js 667 行 / docs/p5-slot-design.md 285 / docs/p5-slot-review.md 60 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:118 挂载点为 v36 既有行；工作树 clean。
- 资源纪律（剥注释后 628 行）：**fetch 恰 1**（:207，GET `/studio/api/platform?项目=…`，same-origin + no-store）；setInterval/setTimeout/requestAnimationFrame/requestIdleCallback、MutationObserver/IntersectionObserver/ResizeObserver、EventSource/WebSocket/XMLHttpRequest/sendBeacon、localStorage/sessionStorage/indexedDB、innerHTML/outerHTML/insertAdjacentHTML/document.write、eval/new Function **全 0**；window.addEventListener 1（pagehide once :659）；addEventListener 合计 12（1 window + 11 元素级，全挂 dialog 内元素/入口钮，随 dialog 回收）；无 `loadTree` 调用、无 `bpv-frame`、无模块直 POST。
- 设计判据 R1–R5 机械面逐条有构件（§4）；**独立静态断言 81/81 PASS**；t78 writer DOM-stub 冒烟复跑 **SMOKE PASS**（open/draw→N0 3+1 chips→chip 详情→首击不 POST→二击拿走→不要项→放回→架子装 image-review→close/reopen→幂等；fetchCalls=2 calls=3）。
- **无 blocker / 中 / 高 finding**；t82 review 已 PASS（1 条 LOW 非阻塞 L3-1 原样带出）。另追加 1 条**非判据内观察 V-OBS-1**（写请求在途时刷新按钮未判忙的可能竞态，详见 §6；不改变本轮机械判定）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-slot.js（35355 B，667 行，sha256 2F112629…94DF） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 67254 字符，node --check exit 0 ×2（OK:2） |
| 模块 JS 结构 | `'use strict'` IIFE :12-13；window/document 缺 → return :14；`if (window.BpvSlot) return` :15；BpvHost 闸 :17-21；顶层 try/catch 包 初始化 :664-666 |

挂载点实读（viewer.html:118，v36 既有行）：`<script defer src="/blueprint-view/assets/viewer-slot.js" onerror="/* P4 模块未合并：静默 */"></script>`。viewer.html 无其它 bpv-slot/BpvSlot 标识（无 id 冲突）。

## 2. 文件所有权

`git diff --name-status d5f5947..9c731e9`（基线 v36=d5f5947，merge-base=d5f5947）：

```
A  assets/viewer-slot.js         (667 行)
A  docs/p5-slot-design.md        (285 行)
A  docs/p5-slot-review.md        (60 行)
```

- `git diff --numstat d5f5947..HEAD`：667/0、285/0、60/0 —— 纯新增；本轮再 + docs/p5-slot-verify.md（本档）。
- `git diff d5f5947..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：**零共享改动**（设计 §0 承诺）。
- 工作树 clean；本验证只新增本报告，不改任何代码；未新增依赖/构建产物。

## 3. 资源纪律（剥注释后 628 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch | **1** | :207；url=`/studio/api/platform?`+URLSearchParams({项目}) :205（无 加节点/session/看）；options={credentials:'same-origin',cache:'no-store'} |
| XMLHttpRequest / EventSource / WebSocket / sendBeacon | 0 | — |
| setInterval / setTimeout / requestAnimationFrame / requestIdleCallback | 0 | 无定时器/无轮询（替代上游 5s 轮询，设计 §3.6） |
| MutationObserver / IntersectionObserver / ResizeObserver | 0 | 无观察器 |
| localStorage / sessionStorage / indexedDB | 0 | 不写存储 |
| innerHTML / outerHTML / insertAdjacentHTML / document.write | 0 | 全 createElement+textContent/value/title |
| eval / new Function | 0 | — |
| window.addEventListener | 1 | pagehide once :659（关 dialog） |
| addEventListener 合计 12 | 1 window + 11 元素级（nodeSel change :151、refresh click :159、closeBtn click :163、d close :172、d click :173、chip click :375、shelf change :406、add click :415、remove btn :477、restore btn :483、entry click :645） | 均挂 dialog 内元素或入口钮，dialog close→清理→remove 回收 |
| createElement / createElementNS | 20 / 0 | 全部 DOM 走 createElement |
| textContent | 19 | 服务器字串全走 textContent/value/title |
| 平台操作（host） | 1 处 | `await host.平台操作(body)` :544（写全经此；body 不带 项目） |
| loadTree / bpv-frame / method:POST | 0 / 0 / 0 | — |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js + p5slot-verify-static.mjs）。头注释的自述命中不计。

## 4. 设计判据 R1–R5 逐条（机械面）

判据原文 = docs/p5-slot-design.md:249-257（预注册冻结，未改口径）。行号 = assets/viewer-slot.js（667 行）。

| # | 判据 | 机械面证据 | 机械判定 |
|---|---|---|---|
| R1 | 入口/开页 | 顶栏钮 :642-648：`button#bpv-slot-entry` type=button、textContent 插槽、title :644、click→无项目 status warn（:646）否则 开()；挂载 :640-657（有 #inbox 且同父 → `insertBefore(btn, inbox.nextSibling)` :654＝inbox 后；否则 `insertBefore(btn, st)` :656＝#status 前；兜底 header append :652）。dialog 建 :139-184：id=bpv-slot-dialog :142、aria-labelledby bpv-slot-title :143、h3#bpv-slot-title 插槽 :146-147、select#bpv-slot-node aria-label 节点 :148-150、#bpv-slot-refresh :156-158、#bpv-slot-close :160-162；showModal :178 + focus nodeSel :183；close→清理 :172+:187-193（移出 DOM :192）；×→关 :163→dlg.close :194-198；开 :572-590 重开重读；`window.BpvSlot={version,open,close,refresh}` :663；幂等 `if (window.BpvSlot) return` :15 + style 去重 :595 | ✓（静态：id/文案/位置/close/清理/幂等齐；writer DOM smoke 复跑 open→close→reopen PASS） |
| R2 | 读视图（唯一 GET） | fetch 恰 1 :207；URL :205 `/studio/api/platform?`+URLSearchParams({项目})（无 加节点/session/看）；options :207 same-origin + no-store；响应 :208-216：HTTP !ok→throw :212、data.ok!==true→throw :213、value 假→'这个文件夹不是 Blueprint 项目' :215、非数组→'平台视图形状不认识（后端旧？）' :216；error catch :230-237 内联+status error；节点下拉 options 遍历 节点们 :261-266（数量=节点们.length）；切节点 change :151-155 只改 当前编号/清选择/画()，无 fetch；读无效 rev（:202 my=++rev；:210/:231 my!==rev→丢弃）+ 项目守卫 :211 + 清理 ++rev :188 | ✓（静态断言：URL/options/唯一 fetch/错误文案齐；writer smoke fetchCalls=2＝open+reopen，切节点/写后不新增 GET） |
| R3 | 位置/层/详情渲染 | POSITIONS :24（节点前/轮前/轮中/轮后）＋POS_TITLE :25；块位置 :79-91（目录.位置 优先；否则 钩们.时机 映射）；分组 :294-302（含 未知 组）；建段 :332-341（section[data-pos] + h4 + chips）；建chip :353-380（data-plugin、aria-pressed、来自 badge、盖号→is-over+盖 :369-373、title 含 一句）；建不要段 :342-352（id bpv-slot-off、标题「这个节点不要的（N）」）；画详情 :421-490（#bpv-slot-detail-title / -meta / -summary / -words :440-450；字们→pre textContent :454-460；程序→'程序现拼的块（无自带文字）。' :462-463；错们 :468；actions :469-489）；只读告警 :306-327；架子候选 :112-136；全 textContent（0 innerHTML 剥注释） | ✓（静态：四位置/未知/不要/详情/告警/程序文案构件齐；具体 测试项目 的 3+1 数字属运行期数据，留盲验） |
| R4 | 最小写 roundtrip | ① 拿走：待确认键=键(节,plugin) :496；首击 `待确认 !== k` → 只置位重画 return :497（不 POST）→ 再击 发起写；payload :500 `{动作:'拿走',编号,插件:plugin,层:'node:'+编号}`；成功后 :500-504（选块 null、文案按 结果.记号 区分）。② 放回：请求放回先验 `层 !== 'node:'+String(节.编号)` return :509；仅 `在范围===node:<编号>` 才画放回钮 :480；payload :513 `{动作:'放回',插件:pid,层:层}`。③ 装：架子候选 :112-136（架子: 前缀 :125、非底座 :126、错们空 :127、适用含 类型 :128-130、原名未占 :131-132）；payload :526 `{动作:'装',位置:'node:'+编号,插件:名}`；成功选新号 :528-531。写：`await host.平台操作(body)` :544（body 不含 项目）；成功 `view=果.value` :564→画() :568→文案 :569；不 shape→退回 读视图 :559-562；写成功无额外 GET（正常路径）; 无 loadTree | ✓（静态断言：三个 payload 逐字、二击守卫、在范围守卫、架子过滤、view=果.value、无 POST/无 loadTree；writer smoke 假 DOM 连跑三动作 PASS） |
| R5 | 失败面/资源/回归 | 资源见 §3；写错误 :550-556（busy=false、m=果.message 或默认文案、内联 `插槽操作失败：`+m tone error、status error、画()、view 不变）；throw→{ok:false,message} :544-545；忙 :537（if 忙 return）、:541 置位、:565/551/560 复位、按钮 disabled :476/:482/:414；stale 4 重 :546（!d0、dlg!==d0、!d0.open、项目变）→迟到不写 DOM；清理重置 :187-193；幂等 :15/:595；diff 仅 4 档零共享（§2） | ✓（静态：错误/忙/stale/恢复构件齐；grep 0 违禁；writer smoke close/reopen/幂等 PASS。真实 HTTP/UI 回归留盲验） |

补：静态专项：21 个设计 id（含 #bpv-slot-entry、-dialog、-title、-node、-refresh、-close、-sub、-msg、-body、-off、-shelf、-add、-warn、-detail、-detail-title、-detail-meta、-detail-summary、-detail-words、-detail-actions、-remove、-restore）在源内逐个命中；模块用到的 `--at-*` 8 个 / `--dsw-*` 7 个全部在 viewer.html 有定义；viewer.html 无 bpv-slot/BpvSlot 冲突；无 `#bpv-slot-*` 外泄。

## 5. 复核证据（本轮独立跑）

### 5.1 独立静态断言 — 81/81 PASS

- 自写 %TEMP%\p5slot-verify-static.mjs（Node 24.20.0）：读分支真文件 viewer-slot.js + viewer.html，剥注释后逐条断言：21 ids、fetch 1 与 URL/options、host.平台操作 1、三动作 payload 逐字 + 无越界动作、二击/在范围/忙/stale 守卫、错误/成功分支、dialog/ARIA/role、4 位置/POS_TITLE、详情/程序文案、空态、架子过滤、幂等/BpvHost 闸、pagehide、API、--at/--dsw token 存在性、0 HTML sink。
- 输出末行：`SUMMARY pass=81 fail=0`（exit 0）。

### 5.2 复跑 t78 writer DOM-stub 冒烟 — SMOKE PASS

- 运行 %TEMP%\bpv_slot_smoke.mjs（读本分支 viewer-slot.js；本轮未改脚本）：`SMOKE PASS: open/draw/N0=4(3+1)/chip detail/arm→拿走→off→放回→shelf装→close/reopen/idempotent; fetchCalls=2 calls=3`，`statuses count 3`。
- 覆盖：开→默认 N0 3+1 chips→点系统说明出字→首击不 POST→再击 拿走 payload→不要项→放回→架子选 image-review→装→关/重开→双载幂等；fetchCalls=2、平台操作 calls=3。

### 5.3 局限

- 两个脚本都是本地假 DOM（无真浏览器/真 iframe/真 HTTP/真 UIA）。真实 `GET /studio/api/platform?项目=…` 的 HTTP 200、`value.节点们` 6 项 / `目录` 8 块、三动作服务端效果、UIA/Network 盲验均留合并部署后验证轮。
- 本轮只读源码/本地跑脚本，未发 studio 请求、未改任何数据、未写代码——唯一新增本报告。

## 6. 备注 / 观察（不阻塞）

- **t82 review LOW L3-1（原样带出）**：`块位置` 的钩子兜底多映射一条 `finish`→轮后（:87；设计 §1.1 只写 tactic / start / after-compaction / turn-end）。防御性补充，无副作用，review 判可不动。
- **V-OBS-1（本轮新增；非 R1–R5 判据内，不阻塞，建议队长知悉/后续裁）** — 写请求在途时点「刷新」的可能竞态：
  - 读：`刷新()` :240-245 只判 `!dlg || 读中`，**不判 `忙`**；`refreshBtn` :156-159 不在 `画()` 里按 `忙` 禁用。
  - 写：`发起写()` :536-569 `if (忙) return`、:541 `忙=true`、`:544 await`；返回后只判 d0/dlg/d0.open/getProject（:546），**不判 `rev`** → 成功直接 `view = v` :564→画（:568）。
  - 推演：写请求在途时点「刷新」→ `读视图` :202 `my=++rev` 并发 GET；若该 GET 读到旧状态、且响应晚于写响应回来，`my===rev` 仍成立 → `view = v_旧` 覆盖写后视图（随后 `写消息('', '')` :229 也会清掉成功文案）。GET 先回 / 读到新状态则无碍（窗口窄）。
  - 不是预注册 R1–R5 的条款（R4/R5 没覆盖并发刷新），机械判定不受影响；**未改代码**。最小候选修法（仅供队长裁）：`刷新()` 增 `if (忙) return;`，或 `发起写` 成功分支核 `rev` 未变。
- **设计已声明的 v1 收窄**（设计 §5 / §3.7：改条/新条/卸/设置/底座/专家层/虚拟块/轮询/砖上扳手/左窗 等）静态核对**未实现**（无对应动作字面量）：是设计有意 scope，不是缺陷。
- 其余无 blocker / 中 / 高 finding。

## 7. 判定

**PASS（机械面）** — p5/slot（尖 9c731e9，基线 d5f5947=v36）：node --check / 内联编译全过；纯新增 3 档 + 本报告、零共享改动（viewer.html/index.js/client.js diff 0 行）；资源纪律 fetch 恰 1、禁词全 0、listener 12（window 1 pagehide + 11 元素级）；R1–R5 机械面构件齐；独立静态断言 81/81 PASS + t78 writer DOM-stub 冒烟 SMOKE PASS。**t82 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §4 做真机 UIA/Network 盲验（含临时项目三写 roundtrip）。

**带出**：review LOW L3-1（原样）；V-OBS-1（写中刷新竞态观察，非判据内，不阻塞）。

（本轮只本地跑 node/grep/静态断言；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
