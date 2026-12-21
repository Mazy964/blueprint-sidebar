# P8·D DAG 风设计（画布点阵 + 连线 + dagNode 风卡）

> 分支 `p9/daglook` · worktree `..\Blueprint-Sidebar-p9-daglook` · 仓库根 master `f78747f`=v40 · 只写本文档（实现交给写任务）。
> 参考 `C:\M_Date\ForFun\dsh-agent-teams-ref`（ActivityPanel.module.css:1001-1330 dagStage/dagEdges/dagNode）。连线 DOM 取证自 canvas 包 client.js:1065-1134。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-daglook.js`（`window.BpvDagLook` v1），注入 1 个 `<style id="bpv-daglook-style">`；纯 CSS、零 JS 行为 |
| ① 画布点阵 | `.bpc::before` 叠一层：radial 点阵（1px/18px）+ 180° accent-soft→transparent 渐变 + inset 阴影；`pointer-events:none`；透明渐变末端让 W 的 `--skin-surface` 底色透出 → 与 W/深浅主题共存 |
| ② 连线 | 只能做**统一描边升级**：`#wires path[data-canvas-wire] { stroke-width:2; stroke-linecap:round }`（压过内联 1.5）。**按源节点状态上色不可行**（见 §2，如实） |
| ③ 卡片 | `bg: var(--at-surface-strong)` + hover 边框提亮；**左 3.5px 色条不做**（我方 .rail 20px 状态条已是等价物，且 ::before 已被 cardskin v2 卡影占用）；状态边线/环保留；radius 保持 16（cardskin v2） |
| ④ pill/legend | **不可行**（需改 DOM，纯 CSS 做不到）——如实列缺 |
| 加载顺序 | daglook(:127) 在 canvasskin(:123)/glass(:125)/cardskin(:126) 之后 → 同特异度后加载赢；本设计用 `:where(#stage)`/`.bpc::before` 低特异度，不抢状态语义 |

## 1. 参考 CSS 取证（ActivityPanel.module.css:1001-1330，摘要）

- `.dagStage`：`border-radius:16; background: radial-gradient(label-tertiary 28% 1px, transparent 1px) 18px 18px + linear-gradient(180deg, accent-soft 52%, --at-surface-soft); box-shadow: inset 0 1px 4px business 7%`。
- `.dagEdges path`：`fill:none; stroke 2; linecap round`；按 `data-edge-state` 上色（completed success 2.2 / running business 2.4 dashed 6 5 + dagDashFlow 1.2s / waiting tertiary 48% dashed 4 4 / paused warn dashed 4 4 / active 3）。
- `.dagNode`：`border 1.5px border-glass; radius 15; bg surface-strong; shadow-sm`；左 3.5px 语义色条 `::before`（按 data-state 上色）；`hover: border business + shadow-hover + translateY(-2px)`；`selected: 0 0 0 3px business 16%`。

## 2. 连线 DOM 取证（决定「能/不能按状态上色」）

- 我方连线 `<path>`（client.js:1131）属性：`stroke="${c}" stroke-width="${w}" data-from data-to data-tint="c|w" data-canvas-wire data-vertical data-keep`。
- `c/w` 来自 ESTYLE（:1068）：`gone=['#A8ADAE',1]`、`live=['var(--edge-live)',1.5]`、`planned=['var(--edge-plan)',1.25,'4 4']` —— 这是**连线类型**（活/方案/已删），**不是节点状态**。
- **结论：按源节点状态给连线上色 = 不可行（CSS-only）**。理由：① 线 path 上只有 `data-from/data-to`（节点 id，不是状态）、`data-tint`（颜色|宽度，编码的是 edge 类型不是状态）；② 没有 `data-state`；③ 线在 `#wires`（SVG）里，节点砖在 `#stage`（div），二者是**兄弟分支**，CSS `:has()` 只能看后代、不能跨 SVG/div 关联「data-from 对应砖的 data-brick 状态」。
- **能做的（统一升级）**：内联 `stroke-width` 是 SVG 表现属性（最低优先），任何 CSS 都压得过它 → 可统一 `stroke-width:2 + linecap:round`（DAG 的粗圆头连线感）。
- 若要真·按状态上色，只能：① 改 canvas 包（只读硬约束，禁）或 ② 模块加 JS（MutationObserver 给每个 path 按 data-from 查砖状态补 data-state）——但本任务明令「CSS-only / 改 DOM 不允许」→ 列为缺口，不做。

## 3. CSS 注入方案（assets/viewer-daglook.js）

### 3.1 挂载 / 幂等
- 挂载 viewer.html:127（defer，404 静默）；IIFE 最前 `if (window.BpvDagLook) return;`；`注样式()` 判 `document.getElementById('bpv-daglook-style')` 幂等；`window.BpvDagLook = { version:1 }`。
- 无 BpvHost/网络/定时器/Observer/innerHTML；纯 style。

### 3.2 ① 画布点阵（.bpc::before 叠加，与 W 共存）
```css
.bpc::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background-image:
    radial-gradient(color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent) 1px, transparent 1px),
    linear-gradient(180deg, color-mix(in srgb, var(--at-accent-soft, rgba(76,110,245,.1)) 52%, transparent) 0%, transparent 100%);
  background-size: 18px 18px, 100% 100%;
  box-shadow: inset 0 1px 4px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 7%, transparent);
}
```
- 用 **`.bpc::before` 层**（非 background-image 直接叠加）：不依赖/不覆盖 W 的 `.bpc background`；渐变末端 `transparent` → W 的 `--skin-surface` 底色透出，深/浅主题共存。
- 点阵 `1px/18px` 与 inset 阴影照参考；`accent-soft`/`label-tertiary`/`business` 均为主题感知 token（viewer body 两套已镜像）。
- `pointer-events:none` 不挡画布交互；::before 先于 #stage 子级绘制 → 点阵在砖/连线之下。
- 实现前 grep 确认 `.bpc` 无既有 `::before`（W/glass 若占用则改用 `#viewport > .bpc { background-image: … }` 叠加方案）。

### 3.3 ② 连线（统一描边升级；状态上色列缺）
```css
#wires path[data-canvas-wire] { stroke-width: 2; stroke-linecap: round; }
#wires path[data-canvas-wire][data-vertical] { stroke-width: 2; } /* 竖线同粗细 */
```
- 只统一 2px 圆头（DAG 感），**不改色**（保持 `--edge-live/--edge-plan` 中性 + `--skin-wire` 主题感知）。
- `data-cross`（跨线，`stroke-dasharray:4 3`）与 `data-keep`（未挂砖）不动，避免误伤。

### 3.4 ③ 卡片（dagNode 风，语义保留的近似）
```css
:where(#stage) .nbrick, :where(#stage) .ngbrick { background: var(--at-surface-strong); }
:where(#stage) .nbrick:hover, :where(#stage) .ngbrick:hover { border-color: var(--at-accent-border, rgba(76,110,245,.26)); }
```
- **bg surface-strong**：只换砖中性底（状态纸在 `.band.s-*`，不受影响；W 的 surface 主题感知）。
- **不覆盖 border 状态色**：`.o-*` 边线（run/wait/done/ask/stop/idle）是 Blueprint 核心语义（canvas 注释「边线落在砖最外轮廓」），dagNode 的中性玻璃边=它把状态挪到左侧色条；我方状态本就在 `.rail`（20px 状态条）+ 边线，**不强改边线**（否则丢一条状态通道）。
- **左 3.5px 语义色条不做**：我方 `.rail` 就是「左侧状态条」（更宽、更实），且 `::before` 已被 cardskin v2 卡影占用——双重理由跳过，如实注明。
- **radius 保持 16**（cardskin v2，对齐 kpiTile）；dagNode 参考 15，1px 差忽略，不重复覆盖。
- **hover 无 transform**：drag/生长动效走 transform 定位（同 Z2 结论），只做 border 提亮 + cardskin v2 的 ::before 阴影加深（已具备），不 translateY。
- **selected**：`.sel` outline 已跟随 16px 圆角（Chrome），即 dagNode 的 selected ring 等价物，不另加 box-shadow（避免与 o-ask/o-stop 环冲突）。

### 3.5 ④ 状态 pill / legend —— 不可行
- dagNode 的 `dagStatusPill`/legend pills 需要**新增 DOM**（改 DOM 不允许、纯 CSS 做不到）：状态已由我方 `.rail` + `.band.s-*` 纸色 + 状态词承载，不再做 pill/legend。如实列缺。

## 4. 冲突核对（加载顺序 + 交互）

| 项 | 保证 |
|---|---|
| W(.bpc bg) | `.bpc::before` 叠加层不覆盖 W 的 `background`；透明渐变末端透出 `--skin-surface` |
| cardskin v2（16/::before 卡影/环） | daglook 不碰 radius、不碰 box-shadow、不碰 ::before（卡影保留）；只加 bg/hover border |
| glass（缺 token） | 只用已有 `--at-surface-strong/--at-accent-border/--dsw-alias-*`，不依赖缺的 `--at-shadow-hover` 等 |
| drag/selected/折叠/hero/headerfit | 无 transform、无 overflow、无 z-index 变更；`.bpc::before` `pointer-events:none`；hero 在 #viewport 顶层、headerfit 在 header，互不相干 |
| .xtag/.nknot/浮层 | 无 overflow:hidden；`.bpc::before` 只画点阵在砖下；nknot/planreview/inbox/addplus/drag 独立元素不受影响 |

## 5. 验收 D1–D5（预注册冻结）

| # | 判据 | PASS 线（computed/截图） |
|---|---|---|
| D1 | 画布点阵 | `.bpc::before` 存在、`backgroundImage` 含 radial（18px）+ linear、`pointerEvents`=none；深/浅下点阵可见、W 底色透出（截图） |
| D2 | 连线粗圆头 | `#wires path[data-canvas-wire]` computed `strokeWidth`=2、`strokeLinecap`=round；`data-cross/data-keep` 未误伤；色保持中性 |
| D3 | 卡片 dagNode 风 | `.nbrick` computed `backgroundColor`=surface-strong、`borderRadius`=16（不变）；hover `borderColor` 提亮且 `transform`=none；状态边线/`.rail` 颜色未变（截图） |
| D4 | 不破交互 | 拖/点/选/折叠/hero/headerfit 照常；`.bpc::before` 不挡点击（elementFromPoint 命中砖/画布） |
| D5 | 破坏面/资源 | diff 仅 +assets/viewer-daglook.js；viewer.html:127 挂载行原样；`node --check` exit0；仅 1×style（id 幂等）；0 fetch/timer/Observer/innerHTML；双载幂等 |

## 6. 做不到的取舍（如实）

1. **连线按源节点状态上色**：线无 data-state、:has 不能跨 SVG/div 关联 → CSS-only 不可行；只做统一 2px 粗圆头。若要真上色需 canvas 包打点（只读禁）或模块 JS（本任务禁）。
2. **左 3.5px 语义色条**：我方 .rail 已是等价（20px 状态条），且 ::before 被 cardskin 卡影占用 → 跳过。
3. **dagNode 中性玻璃边**：我方边线承载状态色（Blueprint 语义），不强改中性 → 保留状态边。
4. **状态 pill / legend**：需新增 DOM → 纯 CSS 不可行。
5. **hover translateY(-2px)**：drag 用 transform 定位 → 不做位移，只 border 提亮 + 阴影加深。

## 7. 取证行号索引

| 事实 | 位置 |
|---|---|
| dagStage/dagEdges/dagNode 参考 CSS | dsh-agent-teams-ref ActivityPanel.module.css:1001-1330 |
| 我方连线 path 属性/ESTYLE | canvas client.js:1065-1134（尤其 :1131 data-tint/data-canvas-wire） |
| 挂载顺序 canvasskin/glass/cardskin/daglook | viewer.html:123/:125/:126/:127 |
| .rail 状态条 / .o-* 边线 / .xtag / .nknot | canvas client.js:1281（@scope 内） |
