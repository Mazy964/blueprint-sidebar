# P4·R 插槽 code review（t82，2026-12-22 reviewer-ds2）

> 分支 `p5/slot` · 审查对象 `assets/viewer-slot.js`（t78 d5d572f，667 行）· 对照 `docs/p5-slot-design.md`（t74 3babffa）与上游 @wbohui123 2.0.10 live 契约。

## 0. 结论

**verdict = PASS**（无 BLOCKER/HIGH/MEDIUM finding；契约正确、范围如实、XSS/无泄漏全部通过；仅 1 条 LOW 非阻塞观察，不阻塞下游 验→合并）。

## 1. 审查范围与证据

| 项 | 事实 |
|---|---|
| 分支/commit | p5/slot @ d5d572f（t78 写），父 3babffa（t74 设计），基 d5f5947=v36 |
| diff | git diff --stat master...HEAD：仅 assets/viewer-slot.js(+667) + docs/p5-slot-design.md(+285)，零其它文件 |
| 语法 | node --check assets/viewer-slot.js exit 0（复跑一次） |
| 挂载 | viewer.html:118 script defer src=…/viewer-slot.js onerror=静默 原样在；未改 viewer.html/index.js/client.js |
| id 冲突 | 全 viewer.html 除挂载行外 bpv-slot / BpvSlot 0 命中 |
| 上游契约 | 设计档 §1.4（平台视图 {预设,目录,节点们[.插件们/.不要们]}，平台入口.js:85-111/:1086）、§1.5（装/拿走/放回 载荷，平台入口.js:1148-1193、框架.js:263-271/:355-367/:391-395） |

## 2. 三项审查要点逐项结论

### 2.1 契约正确 —— PASS

- **读（唯一 GET）**：`读视图` 只 `fetch('/studio/api/platform?'+URLSearchParams({项目})，{credentials:'same-origin',cache:'no-store'})`（:207）；消费 `data.value` 的 `节点们`/`目录`/`预设`，非数组→「平台视图形状不认识」不抛。对照设计 §2.1/§1.4。
- **拿走**：`{动作:'拿走', 编号, 插件, 层:'node:'+编号}`（:500），二击确认（`待确认` 键=编号|plugin，首击只改文案不 POST）。对照平台入口.js:1160-1163。
- **放回**：`{动作:'放回', 插件, 层:item.在范围}`（:513），且 `请求放回` 先判 `在范围 === 'node:'+编号`（:510），非 node 层只读提示不给按钮。对照平台入口.js:1165。
- **装（架子）**：`{动作:'装', 位置:'node:'+编号, 插件:'架子:原名'}`（:526，插件=架子候选的 `名`）。候选过滤 `名 以 '架子:' 开头 && 非底座 && 错们空 && 适用含节点.类型 && 原名未占用`（架子候选），与设计 §3.4 #3 及上游 页.js:111-118 一致。
- **写后重画**：`发起写` 成功 `view = 果.value`（含新平台视图+结果）→ `画()`；值非数组形状→退回 `读视图`。对照设计 §1.5 写响应（平台入口.js:1192-1193 `{...平台视图, 结果}`）。无 loadTree/无额外 GET/无 poll。
- **stale 守卫**：`读视图` 用 `rev` 序号 + `host.getProject()!==项目` + `!dlg` 三重丢弃；`发起写` 用 `d0/dlg===d0/d0.open/项目` 四重丢弃。忙/读中 旗标全程正确复位（`清理()`/`开()` 兜底）。

### 2.2 范围如实 —— PASS

- 只做读 + 三个固定 node 层写（拿走/放回/装）；`改条/新条/卸/存到层/设置/底座/配专家/存预设/改开场/专家层/虚拟块/轮询/砖上扳手/左窗` 均未实现（grep 无对应 动作 载荷）。
- 入口如实：顶栏自注入 `#bpv-slot-entry`（无砖上扳手，与设计 §3.1/§2.3 的入口修正一致）；节点下拉选节点，`默认节点()` 优先 `BpvNav.state().session` 再首节点。
- 位置分组按 `块位置`（目录.位置 或 钩们.时机 兜底，映射 tactic→轮前/start,after-compaction→节点前/turn-end,finish→轮后/其余轮中），与设计 §1.1 位置Of 一致。

### 2.3 XSS / 无泄漏 —— PASS

- **XSS**：全 `createElement` + `textContent`/`value`/`title`/`pre.textContent`；0 `innerHTML/outerHTML/insertAdjacentHTML`（grep 0 命中，仅头注释提及）。服务器字串（标题/一句/字们/来自/错误 message）均走属性赋值，不拼 HTML/选择器。
- **无泄漏**：0 `setInterval/setTimeout/EventSource/WebSocket/MutationObserver/requestAnimationFrame`（grep 0 命中）。资源仅 1×style + 1×顶栏钮 + dialog 元素级监听（`close`→`清理()`→`remove` 回收）+ 1×`pagehide`(once)。`fetch` 恰 1 处（GET）；写全走 `host.平台操作`（:544），无模块直 POST。
- 幂等：IIFE 最前 `if (window.BpvSlot) return;`；`BpvHost` 缺 `getProject/平台操作` → no-op return；顶层 try/catch 包 `初始化`。

## 3. 非阻塞观察（LOW，不阻塞）

- L3-1（LOW）：`块位置` 的钩子兜底多映射了一条 `finish`→轮后（设计 §1.1 只写 tactic/start/after-compaction/turn-end）；属防御性补充映射，无副作用，**可不动**。

## 4. 机械验证记录

| 检查 | 结果 |
|---|---|
| node --check assets/viewer-slot.js | exit 0（passed） |
| git diff --stat master...HEAD | 仅 2 文件（passed） |
| grep innerHTML/setInterval/setTimeout/EventSource/WebSocket/MutationObserver/requestAnimationFrame/outerHTML/insertAdjacentHTML | 0 命中（passed） |
| grep fetch / 平台操作 / 动作 | fetch 恰 1（GET）；写恰 3（拿走/放回/装）全走 host.平台操作（passed） |
| grep bpv-slot/BpvSlot in viewer.html | 仅挂载行（passed） |
| 上游契约逐字段对照（平台入口.js:1148-1193/:85-111、框架.js:263-271/:355-367/:391-395） | 一致（passed） |

## 5. 审查结论

实现与设计档 §3 及上游 live 契约逐项吻合；契约正确、范围如实、XSS/无泄漏三项全部 PASS；仅 1 条 LOW 非阻塞观察。判定 PASS，可进入机械验证（R1–R5）与部署盲验。
