# P5·V 窄屏 header 适配 code review（t104，2026-12-22 reviewer-ds2）

> 分支 `p6/headerfit` · 审查对象 `assets/viewer-headerfit.js`（t100 7e78487，95 行）· 对照 `docs/p6-headerfit-design.md`（t96 d36badd）。

## 0. 结论

**verdict = PASS**（无 BLOCKER/HIGH/MEDIUM finding；CSS 只影响窄屏、609 不破坏（按 V3 可用性口径）、无泄漏 三项全通过；仅 1 条 LOW 非阻塞观察，不阻塞下游 验→合并）。

## 1. 审查范围与证据

| 项 | 事实 |
|---|---|
| 分支/commit | p6/headerfit @ 7e78487（t100 写），父 d36badd（t96 设计），基 b6a5143=v37 |
| diff | git diff --stat master...HEAD：仅 assets/viewer-headerfit.js(+95) + docs/p6-headerfit-design.md(+154)，零其它文件 |
| 语法 | node --check assets/viewer-headerfit.js exit 0（复跑一次） |
| 挂载 | viewer.html:122 script defer src=…/viewer-headerfit.js onerror=静默 原样在；未改 viewer.html/index.js/client.js |
| id 冲突 | 全仓库除挂载行外 bpv-headerfit / BpvHeaderFit 0 命中（viewer.html 挂载行仅 1 处） |

## 2. 三项审查要点逐项结论

### 2.1 CSS 是否只影响窄屏 —— PASS
- 全部 7 条规则都在 `@media (max-width: 640px) { … }` 块内（代码 :18 起）：header flex-wrap/gap/padding、header button 紧凑、header button.bpv-guide-open 26×26、header select、#status、#status:empty、#viewport top。
- 641px+ 媒体查询不命中，宽屏 header/viewport 走 viewer.html 既有 CSS（:129-151）原样；`#viewport { top: var(--bpv-hf-top, 37px) }` 的 `37px` 回退值与 viewer.html:151 原 `top:37px` 一致，var 未设/宽屏时行为不变。
- `--bpv-hf-top` 由 JS 无条件写 `documentElement.style`，但只在 ≤640 的 `#viewport` 规则里被消费——宽屏 set 了也不影响（与设计 §2.3 一致）。
- 断点 640 与设计 §2.1 数据驱动结论一致（609 带普通项目名已 615>609 溢出，必须覆盖 609；641+ 不命中）。

### 2.2 不破 609px 现状 —— PASS（按 V3 可用性口径）
- 609 ≤ 640 会命中紧凑规则；设计 §4/V3 明确「609 现状已溢出/挤压（99.75 两行、带测试项目 615>609），不是健康基线」，改后为 65.78（空/普通）或 88.97（压力）两/三行紧凑布局——这是**修复**而非回归。
- 所有规则只缩间距/字号、`flex-wrap:wrap` 换行、`white-space:nowrap` 止折字；**不隐藏文字、不 icon-only、不改 DOM 顺序/文案/aria-label**（书钮 `bpv-guide-open` 26×26 保留 aria-label「使用说明」）。
- `#status:empty{display:none}` + `#status{flex:1 1 100%}` 让空状态不占行、非空独占最后一行，无横向溢出。

### 2.3 无泄漏 —— PASS
- 资源：1×`style#bpv-headerfit-style`（id 幂等）+ 1×`ResizeObserver(header)`（无 RO 才 1×window resize 监听）+ 1×pagehide `{once:true}` disconnect。
- 0 `setInterval/setTimeout/requestAnimationFrame/EventSource/WebSocket/MutationObserver/fetch/innerHTML`（剥注释 grep 0 命中）。
- 幂等：IIFE 最前 `if (window.BpvHeaderFit) return;`；style id 已存在不重复注；header 找不到→warn return（不抛）。
- 无 BpvHost/无网络/无 DOM 追加改类（只 set 一个 CSS 变量）。

## 3. 非阻塞观察（LOW，不阻塞）

- L3-1（LOW）：`回退监听()`（无 ResizeObserver 时的 window resize 兜底）未在 pagehide 移除（`退订()` 只 disconnect observer）；但该监听仅兜底路径添加、且 pagehide 即页面卸载，监听随页销毁，无实际泄漏。**可不动**（若求对称，可在 `退订()` 顺带 `removeEventListener('resize', 同步)`）。

## 4. 机械验证记录

| 检查 | 结果 |
|---|---|
| node --check assets/viewer-headerfit.js | exit 0（passed） |
| git diff --stat master...HEAD | 仅 2 文件（passed） |
| grep setInterval/setTimeout/rAF/EventSource/WebSocket/MutationObserver/fetch/innerHTML（剥注释） | 0 命中（passed） |
| @media (max-width: 640px) 包裹全部规则 / ResizeObserver 1 / style id 1 / matchMedia 同断点 | 确认（passed） |
| #viewport top var(--bpv-hf-top,37px) 回退=37px 与原 viewer.html:151 一致 | 确认（passed） |

## 5. 审查结论

实现与设计档 §2 逐项吻合；CSS 只影响窄屏、609 不破坏（按 V3 可用性口径）、无泄漏三项全部 PASS；仅 1 条 LOW 非阻塞观察。判定 PASS，可进入机械验证（V1–V5）与部署盲验。
