# P4·Q Esc 停止 code review（viewer-escstop.js）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p5/escstop（基线 d5f5947，commit dd28c32）。
- 对象：assets/viewer-escstop.js（224 行，唯一交付物）+ 对照 docs/p5-escstop-design.md、上游 layout 停止快捷键.js。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。Esc 条件、选中/运行态判定、防连按、无泄漏逐项对上设计。

## 1. Esc 条件（dialog/input/IME 不拦）

守卫顺序（onKey :157-181）逐项对照设计 §3.3：

| 序 | 守卫 | 实现 | 判定 |
|---|---|---|---|
| 1 | 启用 | !启用 return（:158）；enabled(false) 整模块停用 | ✅ |
| 2 | key/repeat/defaultPrevented | key!==Escape / defaultPrevented / repeat return（:159-160） | ✅ |
| 3 | IME | isComposing || 组合中 || keyCode===229（:161）；compositionstart/end capture + blur 复位（:183-185/:220） | ✅ |
| 4 | 修饰键 | alt/ctrl/meta/shift return（:162） | ✅ |
| 5 | fullscreen | document.fullscreenElement return（:163） | ✅ |
| 6 | 输入目标 | 让路目标 closest input/textarea/select/iframe/contenteditable/.xterm/[data-terminal]/[inert]（:101-109） | ✅ |
| 7 | 可见浮层 | 有浮层：dialog[open]/[role=dialog]/[aria-modal]/[role=menu]/[role=listbox]/[popover]:popover-open/.bpv-ops2-info/.bpv-switcher/.bpv-switcher-menu/.bpv-dialog，且不在 hidden/inert/aria-hidden 内、getClientRects>0（:111-122） | ✅ |
| 8 | 拖节点 | 拖拽中：.bpv-drag-lift return（:124-126）——drag 的 window capture 后注册，不让路会被 stopImmediatePropagation 抢掉 | ✅ |
| 9 | 通过才消费 | preventDefault + stopImmediatePropagation（:176-177） | ✅ |

## 2. 选中判定

- 选中候选（:50-74）：.nbrick.sel[data-brick] ∪ .band[aria-pressed=true] closest .nbrick → node_id 对 tree.nodes（节点表按 node_id 索引，:40-48）。✅
- 歧义仲裁（:76-98）：1 候选直接回；>1 用 BpvNav.state().session ↔ node.会话 匹配，恰 1 命中才回，否则 null 不拦（安全）。不读 最近节点（仅表单预填，设计 §2.1）。✅

## 3. 运行态判定

- 可停 = node.状态 === '在做' && (类型 普通|专家)（:35-37）。先定选中再筛状态（:172-173）。外部类型 v1 不做（设计 §3.7）。✅

## 4. 防连按

- 挂起 = 项目|node_id → true（:25/:175/:179）。先 preventDefault+stopImmediatePropagation 消费、再 if(挂起[key]) return 不重发（:176-179）；停() finally delete 挂起[key]（:152）。切项目守卫：平台操作后 getProject()!==项目 不写状态不读旧树（:135/:141）。✅

## 5. 无泄漏 / 资源

- 4 个 window 监听（keydown/compositionstart/compositionend capture + blur，:217-220）为模块核心机制、随 iframe 生命周期回收，设计明确「4 个常驻监听」，非泄漏。
- 零 setInterval/setTimeout/MutationObserver/EventSource/fetch/innerHTML（grep 仅注释行命中）；停走 BpvHost.平台操作+loadTree（宿主 fetch，非模块自有）。✅
- 幂等（:20 window.BpvEscStop）、BpvHost 缺 → warn 不注册监听（:211-215）、enabled/target/pending 验证口（:203-208）。✅

## 6. 验证证据

- node --check assets/viewer-escstop.js → exit 0。
- 禁词 grep（setInterval/setTimeout/MutationObserver/EventSource/innerHTML/insertAdjacentHTML/document.write/requestAnimationFrame）→ 仅注释行命中，零实际调用。
- diff 范围：仅 +assets/viewer-escstop.js +docs/p5-escstop-design.md（零共享改动）。
