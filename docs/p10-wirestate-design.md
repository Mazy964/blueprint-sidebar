# P9·E 连线状态色设计（JS 读节点状态 → data 属性 → dagEdges 式 CSS）

> 分支 `p10/wirestate` · worktree `..\Blueprint-Sidebar-p10-wirestate` · 仓库根 master `4dded71`=v41 · 只写本文档（实现交给写任务）。
> 参考 `C:\M_Date\ForFun\dsh-agent-teams-ref`（ActivityPanel.module.css:1037-1100 dagEdges）；连线 DOM 取证自 canvas client.js:1065-1134 + 我上一档 `docs/p9-daglook-design.md`（W8 已做 stroke-width 2 + round）。

## 0. 一页结论

W8 已判「CSS-only 按状态上色不可行」（path 只有 data-from/to/tint，无状态）。本模块**加一段小 JS**：读 `BpvHost.getTree().nodes[].状态`，给 `#wires path[data-canvas-wire][data-from]` 打 `data-bpv-wire-state`，再用 dagEdges 式 CSS 上色。

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-wirestate.js`（`window.BpvWireState` v1）：1 段映射 JS + 1 个 `<style id="bpv-wirestate-style">` |
| ① 映射 | 交→completed（绿 2.2 实线）；在做→running（蓝 2.4 dashed 6 5 + 流动动画）；等你→paused（琥珀 dashed 4 4）；等节点/没开始→waiting（灰 48% dashed 4 4）；停→failed（红实线）；缺状态/无 from 节点→不打属性（保持 W8 中性灰） |
| ② 打属性 | 只打 `#wires path[data-canvas-wire][data-from]` 的 `data-bpv-wire-state`；`data-keep`/`data-cross` 不打 |
| ③ 重打时机 | 初始 + `MutationObserver(#wires,{childList:true})` → `queueMicrotask(打)` 防抖；树更新→m.render()→wires.innerHTML 换→observer 触发（此时 getTree() 已新） |
| ④ CSS 盖内联 | 内联 `stroke` 是 SVG 表现属性（最低优先级），**CSS 必胜、无需 !important**；选择器 `#wires path[data-canvas-wire][data-bpv-wire-state=…]`（1-2-1）> W8 的 `#wires path[data-canvas-wire]`（1-1-1）> 内联 stroke（0） |
| ⑤ 不破坏 | 只加属性+stroke/stroke-width/dasharray/animation；不碰 data-cross/data-active/display；collapse 折叠线、hover 跨线高亮不受影响 |
| 加载顺序 | wirestate(:128) 在 daglook(:127) 之后 → 状态规则后加载赢；v41 挂载 viewer.html:128 已备 |

## 1. 连线 DOM / 状态取证（复用 W8，补充 stroke 优先级）

- 我方连线 `<path>`（client.js:1131）：`stroke="var(--edge-live)" stroke-width="1.5" data-from data-to data-tint data-canvas-wire data-vertical`；ESTYLE 按**连线类型**（live/planned/gone）给 `c`，**非节点状态**（:1068）。
- **stroke 优先级**：`stroke`/`stroke-width` 是**内联 SVG 表现属性**＝作者样式表里最低优先级（特异度 0），任何 CSS 规则（哪怕 `*`）都盖得过它 → CSS `stroke`/`stroke-width` 直接生效，无需 `!important`。
- 节点状态字段：`getTree().nodes[].状态` ∈ {交了, 在做, 等你, 等节点, 停了, 没开始}（台树.js:28 状态带 6 词；未知→没开始 :48）。节点 id = `node_id`（= `号`，与 wire `data-from` 同值）。
- 我方现有 `#wires` 相关 CSS：daglook 的 `#wires path[data-canvas-wire]{stroke-width:2;stroke-linecap:round}`；canvas 夜皮肤的 `.bpc-wires path[stroke]:not([data-cross]){stroke:var(--skin-wire)}`（`html[data-blueprint-soft-night]` 段，我方未必置位，详见 §4）。

## 2. ① 映射表（状态 → dagEdges 状态）

| 节点 状态 | data-bpv-wire-state | 颜色 | stroke-width | dasharray / 动画 |
|---|---|---|---|---|
| 交了 | `completed` | success 绿 | 2.2 | 实线 |
| 在做 | `running` | business 蓝 | 2.4 | 6 5 + 流动动画 1.2s |
| 等你 | `paused` | warn 琥珀 | 2（沿用） | 4 4 |
| 等节点 | `waiting` | tertiary 48% 灰 | 2 | 4 4 |
| 没开始 | `waiting` | tertiary 48% 灰 | 2 | 4 4 |
| 停了 | `failed` | error 红 | 2 | 实线 |
| 未知/无 from 节点 | 不打属性 | （保持 W8 中性 `--edge-live`） | 2 | — |

- 取舍注：`停→failed(红)` 取「停止/出错需人看」的强信号（任务书指定）；若想要更柔的「停止=暂停」，可把 `停→paused(琥珀)`（常量留一处，实现可改）。

## 3. ②③ JS 打属性 + 重打（assets/viewer-wirestate.js）

```js
var host = window.BpvHost; if (!host || typeof host.getTree !== 'function') return; /* no-op */
var MAP = { 交了:'completed', 在做:'running', 等你:'paused', 等节点:'waiting', 没开始:'waiting', 停了:'failed' };
function 打() {
  var 树 = host.getTree(); var nodes = (树 && 树.nodes) || [];
  var 状态Of = {}; for (var i=0;i<nodes.length;i++){ var n=nodes[i]; if(n && n.node_id!=null) 状态Of[String(n.node_id)] = MAP[String(n.状态)]; }
  var wires = document.getElementById('wires'); if (!wires) return;
  var ps = wires.querySelectorAll('path[data-canvas-wire][data-from]');
  for (var j=0;j<ps.length;j++){
    var p = ps[j]; var s = 状态Of[String(p.getAttribute('data-from'))] || '';
    if (s) { if (p.getAttribute('data-bpv-wire-state') !== s) p.setAttribute('data-bpv-wire-state', s); }
    else if (p.hasAttribute('data-bpv-wire-state')) p.removeAttribute('data-bpv-wire-state');
  }
}
function 初始化() {
  注样式(); 打();
  var wires = document.getElementById('wires'); if (!wires) return;
  if (typeof MutationObserver === 'function') {
    观察器 = new MutationObserver(function(){ 已排=false; 打(); });
    观察器.observe(wires, { childList: true });
  } else { document.addEventListener('click', function(){ if(已排) return; 已排=true; queueMicrotask(打); }, true); }
}
window.BpvWireState = { version:1, refresh: 打 };
初始化();
```

- **只打有值才写**（写变化才 setAttribute / 无状态才 removeAttribute），避免无谓 DOM 写。
- **防抖**：`wires.innerHTML` 是单次原子替换 → observer 一帧一次；拖拽/折叠高频重绘时 observer 会连续触发，`打()` 本身 O(线数)、幂等（同值不写），无需再排微任务；若实现要更省，可用 `queueMicrotask` 合并（见 §5）。
- **重打时机覆盖**：初始 / 树更新（renderTree → m.render() 换 wires）/ 切项目 / collapse 折叠展开（都会动 wires 子节点）→ observer 全接住。getTree() 在 renderTree 里先于 m.render() 赋值（viewer.html:508 早于 :532），故 observer 触发时状态表已新。
- **幂等**：IIFE 最前 `if (window.BpvWireState) return;`；style id `bpv-wirestate-style` 幂等；双载只认第一份。
- **无泄漏**：1×MutationObserver（pagehide disconnect，可选）；0 定时器/网络/innerHTML/fetch；只写 path 的 data 属性。

## 4. ③ CSS 上色（盖过内联 + 当前 --edge-live）

```css
#wires path[data-canvas-wire][data-bpv-wire-state='completed'] { stroke: var(--dsw-alias-state-success-primary, #69db7c); stroke-width: 2.2; stroke-dasharray: none; animation: none; }
#wires path[data-canvas-wire][data-bpv-wire-state='running'] { stroke: var(--dsw-alias-state-business-primary, #4c6ef5); stroke-width: 2.4; stroke-dasharray: 6 5; animation: bpv-wire-flow 1.2s linear infinite; }
#wires path[data-canvas-wire][data-bpv-wire-state='paused'] { stroke: var(--dsw-alias-state-warn-primary, #ffc078); stroke-dasharray: 4 4; }
#wires path[data-canvas-wire][data-bpv-wire-state='waiting'] { stroke: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 48%, transparent); stroke-dasharray: 4 4; }
#wires path[data-canvas-wire][data-bpv-wire-state='failed'] { stroke: var(--dsw-alias-state-error-primary, #ff8787); stroke-dasharray: none; animation: none; }
@keyframes bpv-wire-flow { to { stroke-dashoffset: -22; } }
@media (prefers-reduced-motion: reduce) { #wires path[data-bpv-wire-state='running'] { animation: none; } }
```
- **为什么不用 !important**：内联 `stroke` 是表现属性（特异度 0）；`#wires path[data-canvas-wire][data-bpv-wire-state=…]`（id+type+2attr = 1-2-1）与 W8 的 `#wires path[data-canvas-wire]`（1-1-1）都盖过它；同源里 wirestate(:128) 后于 daglook(:127)，`stroke-width`/`stroke` 状态规则后加载赢。
- **`--edge-live` 不再被消费**（状态线用状态色）；但 `data-keep`/`data-cross`/无 from 的线仍走 `--edge-live`/`--skin-wire` 中性灰，不受影响。
- 深浅主题：success/business/warn/error/label-tertiary 全是 `--dsw-alias-state-*`（viewer body 两套已镜像），自动适配。

## 5. ④⑤ 不破坏 + 性能/幂等/无泄漏

| 项 | 保证 |
|---|---|
| hover/选中线 | 我方只匹配 `[data-canvas-wire]`（持久线）；hover 的 `data-cross` 临时高亮线、`data-keep` 未挂砖线不匹配、不覆盖 |
| collapse 折叠 | collapse 模块管 `display:none`/移除；我方不动 display/visibility，只写 stroke 系 → 折叠隐藏规则照旧 |
| hero/headerfit/点阵 | 互不相干（#wires 在 #stage；hero/headerfit 在 #viewport/header） |
| 性能 | 打() 读 getTree()（O(节点)）+ 遍历 path（O(线)）+ 同值不写；observer 一帧一次，drag 高频下幂等不重复写 |
| 幂等/资源 | `if(window.BpvWireState)return`；1×style(id 幂等)；1×MutationObserver（pagehide 可 disconnect）；0 定时器/网络/EventSource |

## 6. 验收 E1–E5（预注册冻结）

| # | 判据 | PASS 线 |
|---|---|---|
| E1 | 打属性正确 | 已知树（vm 桩：N0 交了/N1 在做/N2 等你/N3 等节点/N4 停了/N5 没开始，连线 from 对应）→ 各 `#wires path[data-canvas-wire][data-from]` 的 `data-bpv-wire-state` 依次 = completed/running/paused/waiting/failed/waiting；无 from/未知不打 |
| E2 | 重打时机 | 初始已打；改树后 m.render() 换 wires → observer 重打（模拟：手动 `wires.innerHTML=新线` → 新 path 有 data-bpv-wire-state）；collapse 折叠/展开后仍正确 |
| E3 | CSS 上色 | computed：running 线 `stroke`=business、`strokeDasharray`=6 5、`animationName`=bpv-wire-flow；completed 绿 2.2 实线；waiting 灰 48% 虚线；failed 红；无 `!important` 也盖过内联 stroke |
| E4 | 不破坏 | data-cross/data-keep 线无 data-bpv-wire-state、色不变；collapse 折叠线 display:none 仍生效；hover 跨线高亮正常；深浅主题截图可读 |
| E5 | 破坏面/资源 | diff 仅 +assets/viewer-wirestate.js；viewer.html:128 挂载行原样；`node --check` exit0；仅 1×style+1×observer（双载幂等）；0 fetch/timer/innerHTML |

## 7. 取证行号索引

| 事实 | 位置 |
|---|---|
| 连线 path 属性 + ESTYLE（edge 类型非状态） | canvas client.js:1065-1134 |
| 节点状态词（6 态，未知→没开始） | 台树.js:28/:48 |
| 参考 dagEdges 值 | dsh-agent-teams-ref ActivityPanel.module.css:1037-1100 |
| W8 已做 stroke-width 2 + round | docs/p9-daglook-design.md §3.3 |
| currentTree 赋值早于 m.render() | viewer.html:508（vs :532-533） |
| 挂载顺序 daglook/wirestate | viewer.html:127/:128 |
