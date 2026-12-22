# P9·E 查：连线状态色 code review（p10-wirestate-review）

- 审查对象：p10/wirestate 分支 diff（基线 4dded71=v41 → HEAD 86cfef7，t139 实现 + t136 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；设计 §3 触发假设不完整已补漏见 §3）

## 0. 结论一页

t139 实现正确：纯新增 assets/viewer-wirestate.js（74 行，window.BpvWireState v1）——getTree 读状态建 node_id→状态映射，
给 #wires path[data-canvas-wire][data-from] 打 data-bpv-wire-state，CSS 属性选择器（1-2-1）盖过内联 stroke 表现属性（无需 !important）。
映射/触发/覆盖/无泄漏全过。diff 仅 2 文件 +193，viewer.html 未动、零共享改动。

## 1. 映射正确性（对照 design §1）

| 状态 | 映射 | 结果 |
|---|---|---|
| 交了 | completed（绿 2.2 实） | 属实 |
| 在做 | running（蓝 2.4 dash 6 5 + 流动动画） | 属实 |
| 等你 | paused（琥珀 dash 4 4） | 属实 |
| 等节点 / 没开始 | waiting（灰 48% dash 4 4） | 属实 |
| 停了 | failed（红实） | 属实 |
| 未知/无 node | 不打并移除旧属性 | 属实 |

实现 `映射 = {交了:'completed',在做:'running',等你:'paused',等节点:'waiting',没开始:'waiting',停了:'failed'}` 逐字对上；未知状态映射 undefined → 状态Of 不含 → 旧属性被 remove。

## 2. 打属性 / 覆盖 host stroke

- 打：只 `querySelectorAll('path[data-canvas-wire][data-from]')`（data-keep/data-cross 无 data-canvas-wire 不匹配）；状态Of 按 data-from（getAttribute 已 HTML 解码）取映射；同值不写、无映射 remove 旧属性。
- 覆盖：SVG stroke 是表现属性（最低优先级），CSS `#wires path[data-canvas-wire][data-bpv-wire-state='…']`（1-2-1）必胜内联（0），也压过 daglook 的 `#wires path[data-canvas-wire]`（1-1-1）；无需 !important。
- CSS 状态色取 --dsw-alias-state-success/business/warn/error + label-tertiary 48% 灰，主题感知；running 用 @keyframes bpv-wire-flow 流动，prefers-reduced-motion 关动画。

## 3. 触发（对设计 §3 的补漏）——正确

- 设计 §3 假设「m.render() 每次换 wires 子节点」，但 canvas client.js:62901 实际只在 `线 !== 上回线` 时才 innerHTML 换 wires；
  状态 在做→交了 的 ESTYLE 都是 live → 线串不变 → 只靠 #wires childList 收不到（留旧色）。
- 实现用**同一个 MutationObserver 实例**（仍 1×observer）兼 observe(#stage, {childList,subtree,attributes,attributeFilter:['class']}) 捕砖 class 的 o-<态> 变化；
  queueMicrotask 合并（已排 flag）在事件循环末读已更新 currentTree 重打。切项目/poll/SSE/折叠全覆盖；Chrome 实测 stage class 变 → attr completed→failed、换 wires innerHTML → 新 path completed。
- 无 MO 时退回 document click 捕获（降级）；pagehide disconnect。

## 4. 无泄漏 / 幂等

- 1×MutationObserver（pagehide disconnect）；零定时器/网络/innerHTML/已存在 DOM 文本改动；幂等（window.BpvWireState + style id）。
- addEventListener 2（document click fallback 条件路径 + window pagehide）；getTree 每打 1 调。

## 5. 非阻断标注（非 findings）

1. 设计 §3 触发假设不完整（wires 只在 线串变 时才换），实现以 #stage class 观察补漏；建议设计档后续注记。
2. #stage observe（subtree+class）覆盖面较广（任意 class 变即触发），但 queueMicrotask 去抖 + 同值不写 + 打() 轻量，性能可接受。
3. completed/failed 的 `animation: none` 略冗余（animation 仅在 running 选择器），属防御无害。

## 6. 验证命令

- node --check assets/viewer-wirestate.js → exit 0
- git diff 4dded71..HEAD --stat → 2 files（viewer-wirestate.js +74 / p10-wirestate-design.md +119；viewer.html 未动）
- git diff 86cfef7^ 86cfef7 --check → exit 0（无空白告警）
- git status --porcelain → 干净
