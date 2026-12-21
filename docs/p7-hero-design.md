# P6·X Hero KPI 条设计（借 dsh-agent-teams Hero KPI 4 卡）

> 分支 `p7/hero` · worktree `..\Blueprint-Sidebar-p7-hero` · 仓库根 master `59e6ec2`=v38 · 只写本文档（实现交给写任务）。
> 参考仓库 `C:\M_Date\ForFun\dsh-agent-teams-ref`：`src/client/ActivityPanel.module.css`（heroCard/heroKpiGrid/kpiTile/kpiRing）、`src/client/ActivityPanel.tsx`（4 KPI 结构）、`src/client/ThemeTokens.module.css`（--at-* token）。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 `assets/viewer-hero.js`（`window.BpvHero` v1）+ 一个可折叠玻璃 KPI 条 |
| 数据来源 | **纯 `BpvHost.getTree()`**（`currentTree.nodes` 现算），零网络/零平台接口。只统计真实节点（`!n.灰 && !n.队员`），按 `n.状态` 分桶 |
| 4 个 KPI | ①节点进度（环形，交了/总数）②在做 ③等你（待你回应）④停着（停了+没开始）；详见 §3 |
| 位置 | `#viewport` 顶部 `position:absolute; top:8px; left:8px; right:8px; z-index:5`——高于画布(#stage)、低于 #node-box 表单(z-index:9)与 native dialog（顶层）。落在台树根边距(顶:80)内，不遮节点；条外无遮罩 |
| 折叠 | 条右端 chevron → `#bpv-hero[data-collapsed]` 折叠成一个小 pill（只留第一卡摘要或图标）；会话级，不做 localStorage（可选） |
| 深浅主题 | 全走 `--at-*`/`--dsw-alias-*`（已镜像）；缺的 `--at-surface-hero`/`--at-shadow-hero` 用 `var(--at-…, 回退值)`（ThemeTokens 同值）内联兜底，不依赖 p7/glass |
| 共享改动 | **无**。viewer.html:124 挂载点 v38 已在；不碰 viewer.html/index.js/client.js/现有 assets |

## 1. 参考样式取证（dsh-agent-teams-ref）

### 1.1 KPI 卡结构（ActivityPanel.tsx:1048-1116）
- 4 张 `kpiTile` 在 `heroKpiGrid`（4 列 grid）里；每张 = `kpiBody`（label+dot / value / sub）+ 第一张额外带 `kpiRing`（SVG 环 + 百分比）。
- 环形：`<svg width=48 viewBox="0 0 44 44"><circle class=kpiRingTrack cx=22 cy=22 r=18 /><circle class=kpiRingFill cx=22 cy=22 r=18 pathLength="100" strokeDasharray="PCT 100" /></svg><span>PCT%</span>`；CSS `transform:rotate(-90deg)` + `stroke-width:4.5` + `stroke-linecap:round`。

### 1.2 样式类（ActivityPanel.module.css:331-575）
- `.heroCard`：玻璃卡 `border:1px solid var(--at-border-glass); border-radius:22px; background:var(--at-surface-hero); box-shadow:var(--at-shadow-hero)`；`::after` 右上角 radial 光斑（`color-mix(business-primary 20%)`）。
- `.heroKpiGrid`：`grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px`。
- `.kpiTile`：`border:1px solid var(--at-border-glass); border-radius:16px; background:var(--at-surface-strong); box-shadow:var(--at-shadow-sm); padding:13px 15px`。
- `.kpiLabel`（`font-size:12; color:var(--dsw-alias-label-tertiary)`）+ `.kpiDot`（8×8 圆角，`data-tone=success/indigo/sky` 换色）+ `.kpiValue`（`font-size:22; font-weight:720; color:var(--dsw-alias-label-primary)`）+ `.kpiSub`（`11.5px; label-tertiary`）+ `.kpiRing`（48×48）。

### 1.3 需要的 --at token 与我们的现状
- 已有（viewer.html:176-224 已镜像）：`--at-surface-strong / --at-border-glass / --at-border-subtle / --at-radius-card / --at-radius-pill / --at-shadow-sm / --at-ease / --at-accent-soft / --at-pill-*`。
- **缺**：`--at-surface-hero` / `--at-shadow-hero`（w6 文档说缺 4 个，含这 2 个）。本模块**不自己全局定义**（避免与 p7/glass 争归属），改用 `var(--at-surface-hero, 回退)` 内联兜底，回退值照 ThemeTokens.module.css:31-38/:55-60 的 135° 渐变 + 阴影（§4.2 给出）。

## 2. 数据来源（纯 getTree，状态分桶）

- `window.BpvHost.getTree()` 返回 `currentTree`（台树产物）；`nodes[]` 每项含 `node_id/号/类型/名字/状态/灰/队员/上一层/…`。
- 状态词（台树.js:28）：`状态带 = { 没开始:'idle', 在做:'run', 等你:'ask', 等节点:'wait', 停了:'stop', 交了:'done' }`；`状态` 字段恒为这 6 词之一（未知→没开始，:48）。
- 统计口径：**只数真实节点** `!n.灰 && !n.队员`（灰=方案占位卡、队员=子 agent，与 viewer #node-parent 候选同闸，viewer.html:932-934）。

| 桶 | 判据（n.状态） |
|---|---|
| 总数 | `!灰 && !队员` 的 nodes 数 |
| 交了 | `'交了'` |
| 在做 | `'在做'` |
| 等你 | `'等你'` |
| 等节点 | `'等节点'` |
| 停了 | `'停了'` |
| 没开始 | `'没开始'` |

## 3. 蓝图版 4 个 KPI

| # | 卡 | 值（kpiValue） | sub | 点/环 |
|---|---|---|---|---|
| 1 | 节点进度 | `交了/总数` | `在做 N · 等你 N · 等节点 N` | **环**（`交了/总数×100`，`pathLength=100`） |
| 2 | 在做 | `在做数` | `正在跑` | 绿点（data-tone=success） |
| 3 | 等你 | `等你数` | `待你回应` | 琥珀点（data-tone=indigo） |
| 4 | 停着 | `停了+没开始` | `停了 N · 没开始 N` | 灰点（data-tone=sky） |

- 总数=0（空项目/未选）：4 卡都显示 0/空态（进度环 0%，sub 空），不崩、不藏条（保留「还没有节点」可读）。
- 刷新时机：**事件驱动**——模块读 `BpvHost.getTree()` 现算；树变化由 viewer 既有 SSE/轮询/loadTree 触发重渲染，但模块不订阅 SSE（无长连接纪律）。v1 用一个 `document` click/微任务 + `BpvHost.refresh` 类似钩子？**不**——最简：每次 `renderTree` 后由 viewer 现有链路重画 #stage，但 hero 条不会自动知道。见 §5.2 的同步策略。

## 4. DOM 结构 / 样式 / 位置

### 4.1 DOM（全 `createElement`+`textContent`，无 innerHTML）
```text
div#bpv-hero.bpv-hero[data-collapsed?]
  div.bpv-hero-grid                        （4 列 grid，窄屏自动换行/横向滚）
    div.bpv-hero-tile.bpv-hero-progress
      div.bpv-hero-body > span.bpv-hero-label(点+「节点进度」) + strong.bpv-hero-value(交了/总) + span.bpv-hero-sub
      div.bpv-hero-ring[aria-hidden] > svg(circle track + circle fill pathLength=100) + span(PCT%)
    div.bpv-hero-tile ×3（在做/等你/停着：label+dot / value / sub）
  button#bpv-hero-toggle.bpv-hero-toggle（chevron，aria-expanded）
```

### 4.2 样式（借 §1.2，加回退值）
```css
.bpv-hero { position:absolute; top:8px; left:8px; right:8px; z-index:5; display:flex; gap:8px; align-items:stretch;
  padding:8px 10px; border:1px solid var(--at-border-glass); border-radius:var(--at-radius-card);
  background: var(--at-surface-hero, linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-bg-base,#1b1d21) 94%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 8%, var(--dsw-alias-bg-base,#1b1d21)) 100%));
  box-shadow: var(--at-shadow-hero, 0 14px 34px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 22%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary,#a7adb8) 5%, transparent), var(--at-specular-top)); }
.bpv-hero-grid { flex:1; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; }
.bpv-hero-tile { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0; padding:8px 11px;
  border:1px solid var(--at-border-glass); border-radius:14px; background:var(--at-surface-strong); box-shadow:var(--at-shadow-sm); }
.bpv-hero-label { display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:600; color:var(--dsw-alias-label-tertiary,#8a8f98); white-space:nowrap; }
.bpv-hero-dot { width:8px; height:8px; border-radius:3px; background:var(--dsw-alias-state-business-primary,#4c6ef5); }
.bpv-hero-dot[data-tone=success]{ background:var(--dsw-alias-state-success-primary,#69db7c); }
.bpv-hero-dot[data-tone=indigo]{ background:color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 78%, var(--dsw-alias-label-primary,#d7dade)); }
.bpv-hero-dot[data-tone=sky]{ background:color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 62%, var(--dsw-alias-state-success-primary,#69db7c)); }
.bpv-hero-value { font-size:19px; font-weight:720; letter-spacing:-.02em; color:var(--dsw-alias-label-primary,#d7dade); }
.bpv-hero-sub { font-size:11px; color:var(--dsw-alias-label-tertiary,#8a8f98); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.bpv-hero-ring { position:relative; width:40px; height:40px; flex:none; }
.bpv-hero-ring svg { transform:rotate(-90deg); }
.bpv-hero-ring circle { fill:none; stroke-width:4.5; stroke-linecap:round; }
.bpv-hero-ring-track { stroke:color-mix(in srgb, var(--dsw-alias-state-business-primary,#4c6ef5) 14%, var(--at-border-subtle,#2a2d33)); }
.bpv-hero-ring-fill { stroke:var(--dsw-alias-state-business-primary,#4c6ef5); transition:stroke-dasharray 320ms var(--at-ease); }
.bpv-hero-ring-fill[data-done=true]{ stroke:var(--dsw-alias-state-success-primary,#69db7c); }
.bpv-hero-ring span { position:absolute; inset:0; display:grid; place-items:center; font-size:10px; font-weight:700; color:var(--dsw-alias-label-primary,#d7dade); }
.bpv-hero[data-collapsed] .bpv-hero-grid { display:none; }
@media (max-width:640px){ .bpv-hero-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); } }
```

- 深浅主题：所有颜色走 `--at-*`/`--dsw-alias-*`（viewer 已按 `body` 深浅两套镜像）；缺的 `--at-surface-hero`/`--at-shadow-hero` 用 var 内联回退（上），`--at-specular-top` 已在 viewer.html:188/216 定义。
- 窄屏：≤640 时 grid 改 2 列（条变两行），不溢出；仍可折叠。

### 4.3 位置 / 冲突面 / 折叠
- 位置：`#viewport` 顶部、z-index:5。层级顺序（低→高）：#stage（0）＜ 本条（5）＜ #node-box 加节点表单（9）＜ switcher overlay(1200)/native dialog（顶层）。→ 加节点表单弹出时盖过本条（不挡表单）；平时条浮在画布根边距区（台树规格 `顶:80`，根卡从 80px 起，条高约 56px 落其内），不遮节点。
- 折叠：`#bpv-hero-toggle`（chevron，aria-expanded）切 `data-collapsed`；折叠后只留一个 pill（chevron + 进度百分比摘要），几乎不占画布。会话级（不写 localStorage；若要持久化，可加 `localStorage['bpv-hero-collapsed']`，v1 不做）。
- 点击不挡：条自身是正常元素只占它那一条矩形；条外/条下画布照常可点（条在根边距区，本就不与节点重叠）。

## 5. 实现要点（assets/viewer-hero.js → window.BpvHero）

### 5.1 挂载 / 幂等 / 资源
- 挂载 viewer.html:124（defer，404 静默）；幂等 `if (window.BpvHero) return;`；`host=window.BpvHost` 缺席→no-op（本模块只用 `getTree()`，其它接口不碰）。
- 注入 `#bpv-hero` 到 `#viewport`（`document.getElementById('viewport')`），`注样式()`（`style#bpv-hero-style` id 幂等）。
- 资源：1×style + 1×toggle 按钮监听；0 timer/SSE/EventSource/WebSocket/MutationObserver/fetch。

### 5.2 数据同步（纯 getTree，无长连接）
- 画条 = `读树算数()`：`树 = host.getTree(); nodes = (树 && 树.nodes) || []; 过滤 !灰&&!队员; 分桶 6 态; 更新 4 卡 value/sub/环`。
- 触发：`window.BpvHero.refresh()` 直调；以及一个轻量 `document` click 捕获 + `queueMicrotask(算)`（树变化后下一次交互即刷新，近似实时、零轮询）。**不订阅 SSE/不加 setInterval**（硬约束，诚实偏离「实时」）。
- 树变化→viewer renderTree 已重画 #stage；hero 条靠上述微任务在下一次用户交互时追平。可选：若需要更即时，写任务可补一个对 `#stage` 的轻量 MutationObserver（v1 不做，留给实现/验证权衡）。

## 6. 验收 X1–X5（预注册冻结）

| # | 判据 | PASS 线 |
|---|---|---|
| X1 | 数据对 | 用已知树（vm 桩：6 真实节点，状态 在做1/等你1/等节点1/交了2/停了0/没开始1 + 灰1 + 队员1）→ 进度=2/6 环 33%、在做=1、等你=1、停着=1；灰/队员不计入 |
| X2 | 只读/无网络 | grep：0 fetch/平台操作/定时器/SSE/MutationObserver；仅 `host.getTree()` 读数据 |
| X3 | 深浅主题可读 | 浅/深两套 `--at-*` 下，条背景/文字/环对比度可读（截图；value 用 label-primary、sub 用 label-tertiary、环色 business-primary/success） |
| X4 | 位置/折叠/不挡 | `#bpv-hero` 在 #viewport 内 z-index:5；点 toggle → 折叠（grid 隐藏）；加节点表单(#node-box z-index:9)弹出时盖过条、表单可点；画布/节点照常可拖/点 |
| X5 | 破坏面/幂等/资源 | diff 仅 +assets/viewer-hero.js；viewer.html:124 挂载行原样；`node --check` exit0；双载幂等（单 style/单条）；无 BpvHost 时 no-op 不崩 |

## 7. 取证行号索引

| 事实 | 位置 |
|---|---|
| KPI 卡/环结构 | dsh-agent-teams-ref ActivityPanel.tsx:1048-1116 |
| heroCard/heroKpiGrid/kpiTile/kpiRing 样式 | ActivityPanel.module.css:331-575 |
| --at-surface-hero / --at-shadow-hero 值 | ThemeTokens.module.css:31-38/:55-60 |
| 节点状态词（6 态） | 台树.js:28/:48 |
| 真实节点过滤（!灰&&!队员） | viewer.html:932-934 |
| #viewport 结构（.bpc/#stage/#empty） | viewer.html（#viewport 段） |
| 挂载点 viewer-hero.js | viewer.html:124 |
