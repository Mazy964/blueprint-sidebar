# P9·G DAG 风剩余对齐 code review（viewer-dagpolish.js）

- 复审员：reviewer-ds；日期：2026-12-22；分支 p10/dagpolish（基线 4dded71，commit ac0c10e）。
- 对象：assets/viewer-dagpolish.js（130 行，唯一交付物）+ 对照 docs/p10-dagpolish-design.md。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。三可做项（状态 pill / legend / hover lift）实现正确、两不做项（3.5px 左条 / ::after content）如实未做、无副作用。

## 1. 状态 pill（CSS-only，:17-46）

- .node-tree-status → pill 皮（999px / 0 7px / 1px 边 / 10px 16px / muted 默认），选择器 body .bpc #stage .band... 拿得到 --st-* 作用域。✅
- tone 映射：s-done→success 绿（:30-33）、s-run→running 蓝（:34-37）、s-ask+s-wait→warn 琥珀（:38-42）、s-stop→error 红（:43-46）、idle/dead→默认 muted（:19-29）。与设计 §② 一致。✅

## 2. legend（小 JS，:89-116）

- 3 pill（已完成/执行中/等待依赖，data-tone done/run/wait）+ i 圆点（--st-*-rail fallback）；插 #bpv-hero-grid 末行（grid-column 1/-1）；hero 缺 → #viewport>.bpc is-floating 浮右上；grid 时调 BpvHero.refresh()。✅
- 幂等（#bpv-dag-legend :90）+ role=note/aria-label + createTextNode（无 innerHTML）。✅

## 3. hover lift（:75-86）

- :not(.bpv-drag-lift):not(.bpc-lift):not(.bpc-shift):not(.bpc-settle):not(.bpc-make-room) guard + translateY(-2px) + transition 150ms + prefers-reduced-motion none。与设计 §④ 逐字一致，不撞 viewer-drag 的 transform。✅

## 4. 不做项 / 无副作用

- 不做 3.5px 左条、不写 ::after content（grep 零命中）；不加 .bpc-stage（viewer 无该域）。✅
- 零 BpvHost 读取、零网络/定时器/observer/事件监听/innerHTML/localStorage（grep 仅注释命中）；createElement/textContent only。✅
- 幂等三保险（window.BpvDagPolish + #bpv-dagpolish-style + #bpv-dag-legend）+ 容错门 + 顶层 try/catch。✅

## 5. 验证证据

- node --check assets/viewer-dagpolish.js → exit 0。
- grep（setInterval/setTimeout/EventSource/MutationObserver/innerHTML/addEventListener/fetch/localStorage/skin-/bpc-stage/::after/!important/3.5px）→ 仅注释命中，代码零命中。
- diff 范围：仅 +assets/viewer-dagpolish.js +docs/p10-dagpolish-design.md（零共享改动）。
