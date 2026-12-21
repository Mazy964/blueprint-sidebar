# P7·Z2 卡片观感加强设计（16px 圆角 / 卡影全状态 / hover / 状态环色）

> 分支 `p8/cardskin2` · worktree `..\Blueprint-Sidebar-p8-cardskin2` · 仓库根 master `fc3e0de` · 只写本文档（实现交给写任务）。
> 依据：Wave7 已合 `assets/viewer-cardskin.js`（radius 12，`:where(#stage)` 选择器）+ `docs/p8-cardskin-runtime-verify.md` 的实测结论。参考 `C:\M_Date\ForFun\dsh-agent-teams-ref`（ActivityPanel.module.css `.kpiTile` radius 16 / shadow-sm）。

## 0. 一页结论

Wave7 只圆了 12px、卡影被状态类压死（`.bpc .ncompact:is(.o-ask,.o-stop)` 0-3-0 设 ring、o-idle none），且 `--st-ask-rail/--st-stop-rail` 未定义 → ring 色值 invalid → none（cardskin 之前就失效）。当前 6 砖 = o-ask×2 / o-idle×3 / o-stop×1，一张卡影都看不到 → 用户「风格还没改」。

| 问题 | 定案 |
|---|---|
| 1 圆角 | 12px → **16px**（对齐 kpiTile）；`.bhead`/`.bfoot` 内行圆角同步 16-1=15px |
| 2 卡影全状态 | 用 **`.nbrick::before`**（`content:''; position:absolute; inset:0; border-radius:inherit; box-shadow:var(--at-shadow-card); pointer-events:none`）——独立于砖自身 `box-shadow`，状态类（ring/none）碰不到它 → 所有状态都有卡影，且不与状态环抢 |
| 3 状态环色 | 在 cardskin2 补 `--st-ask-rail`/`--st-stop-rail`（用 `--dsw-alias-state-warn/error-primary` 推导，深浅主题）→ o-ask/o-stop 呼吸/停止环恢复可见（这是**语义修复**，不只观感） |
| 4 hover | **不做 transform**（drag 用 transform 定位，加 hover transform 会与拖拽冲突、扯断连线）；用 `::before` 阴影加深 + 可选 border 柔化实现「lift 感」 |
| 5 border/内距/字号 | **不动**（border=状态色语义、内距/字号=blueprint 密集信息 + 渲染器定高，改则破坏） |
| 硬约束 | 不破 drag/选中/点击、.xtag/.nknot/浮层、状态语义、深浅主题、不改 canvas 背景（W 模块的 surface） |

## 1. 现状与根因（runtime-verify 结论，作为源材料）

- `.bpc .ncompact:is(.o-ask,.o-stop)`（0-3-0）设 `box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-ask-rail) 22%, transparent)` → 赢 cardskin 的 `:where(#stage) .nbrick`（0-1-0）；`.o-idle` 设 `box-shadow:none`。
- `--st-ask-rail`/`--st-stop-rail` 在运行 viewer 里**未定义** → `color-mix(...,var(--st-ask-rail),…)` 色值无效 → 整条 box-shadow 作废 → none（`--st-stop-rail` 同理）。→ o-ask/o-stop 的注意环**从来没显示过**。
- 结果：卡影（`--at-shadow-card`）被 ring/none 压掉、ring 又因色值失效 → 6 砖全无阴影，只有 12px 圆角。

## 2. 加强方案（具体 CSS）

### 2.1 圆角 16 + 内行同步
```css
:where(#stage) .nbrick, :where(#stage) .ngbrick { border-radius: 16px; }
:where(#stage) .nbrick .bhead, :where(#stage) .ngbrick .bhead { border-radius: 15px 15px 0 0; }
:where(#stage) .nbrick .bfoot { border-radius: 0 0 15px 15px; }
```

### 2.2 卡影全状态（::before，独立于 box-shadow）
```css
/* 阴影层：透明覆盖、只画 box-shadow；状态类只动砖自身 box-shadow（ring/none），碰不到这层 → 全状态都有卡影 */
:where(#stage) .nbrick::before, :where(#stage) .ngbrick::before {
  content: ''; position: absolute; inset: 0; border-radius: inherit;
  box-shadow: var(--at-shadow-card); pointer-events: none; }
```
- **为什么 ::before 而非 filter:drop-shadow**：① `filter` 是独立属性但会与 `.o-gone{filter:grayscale(1)}` 与「生长动效」抢同一属性，且 drop-shadow 更贵、会连 `.xtag`（top:-9 半露砖外）一起投影；② `::before` 只占用伪元素，状态类/动画不碰它，`pointer-events:none` 不挡点击，`inset:0` 不遮 `.xtag`（xtag 在砖顶外）。
- **命中/遮挡**：`pointer-events:none` → 命中穿透到砖自身；`.xtag` 是砖子（非 ::before 子），且 `top:-9` 在 ::before 盒外，不受阴影层影响；`.nknot` 是 `#stage` 兄弟，无关。
- **潜在冲突（实现时 grep 一次）**：若运行 viewer 里存在 `.nbrick::before` 既有规则（如 `html[data-blueprint-soft-night] … .o-done::before{width:2px}`），需确认该 night 属性未在我们 viewer 置位（我们走 W 模块的 `--at-*` on body，非 `data-blueprint-soft-night`）；若确有，改用 `.nbrick::after` 或加 `:not(.o-done)` 前缀。

### 2.3 状态环色补齐（语义修复）
```css
.bpc {
  --st-ask-rail:  var(--dsw-alias-state-warn-primary, #E9A100);   /* 等你回应 → 琥珀 */
  --st-stop-rail: var(--dsw-alias-state-error-primary, #D64535);  /* 停了 → 红 */
}
```
- 选 `--dsw-alias-state-warn/error-primary`（viewer 已按 body 深浅两套镜像）：ask=暖琥珀、stop=红，随主题。
- 取舍：上游硬编码 ask=橙 `#F2601C`（与 wait=琥珀 `#E9A100` 区分）；此处 ask 环用 warn 琥珀后，ask/wait 的区分改由**状态纸/状态条**承载（环只 o-ask/o-stop 有，不与 wait 撞）。若要严格上游橙，改硬编码 `#F2601C`（主题无关、深浅均可读）——设计选前者（主题感知），后者为备选（实现可留常量）。
- 这是**恢复上游意图**（canvas.css 本就写了这些环色，只是在我们运行环境未解析到），非新观感。

### 2.4 hover：阴影加深 + 可选 border 柔化（无 transform）
```css
:where(#stage) .nbrick:hover::before, :where(#stage) .ngbrick:hover::before {
  box-shadow: var(--at-shadow-hover, 0 16px 36px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 24%, transparent), 0 3px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary, #a7adb8) 6%, transparent), var(--at-specular-top, inset 0 1px 0 rgba(215,218,222,.96))); }
```
- **不做 transform**：砖是 `position:absolute`，拖拽/生长动效走 `transform` 定位；加 `:hover{transform:translateY(-2px)}` 会与拖拽 transform 冲突、且让砖相对连线（SVG 按砖位算）视觉脱节。用「阴影加深」模拟 lift（卡像浮起），位置零偏移。
- 可选 border 柔和：`:hover{border-color: var(--at-accent-border, ...)}`（只变色不改宽，无布局偏移）；v1 默认不做，留实现取舍。

## 3. 硬约束核对

| 项 | 保证 |
|---|---|
| 不破 drag/选中/点击 | `::before` `pointer-events:none`；无 transform；`.sel` outline 跟随 16px 圆角（Chrome） |
| .xtag/.nknot/浮层 | 无 overflow:hidden；xtag 半露砖外不变；nknot 是 #stage 兄弟；planreview/inbox/addplus/drag 独立元素不受影响 |
| 状态语义 | `.o-ask/.o-stop` 环恢复（§2.3）+ 卡影同现；`.o-idle` 仍无环（box-shadow:none）但有卡影；`.is-confirm` 借等待黄不变；`.nroot` 顶栏浅灰底 15px 圆角不穿帮 |
| 深浅主题 | 卡影 `--at-shadow-card`、环 `--dsw-alias-state-warn/error`、hover `--at-shadow-hover` 均主题感知（body 两套已镜像）；不改 `--skin-*`（W 管 surface/背景） |
| 不改 canvas 背景 | 只加 ::before 阴影 + 圆角 + 环色，不碰 `background`/`--skin-surface` |

## 4. 验收 Z1–Z5（预注册冻结）

| # | 判据 | PASS 线（截图/量 computed） |
|---|---|---|
| Z1 | 圆角 16 | 深/浅下 `.nbrick`/`.ngbrick` `borderRadius`=16px；`.bhead`/`.bfoot` 内行 15px 配套、无方角穿帮 |
| Z2 | 卡影全状态 | o-ask/o-stop/o-idle/run/wait/done 任一砖的 `::before` `boxShadow` 非 none 且 `getComputedStyle(::before).boxShadow` 可见；`pointerEvents`=none（elementFromPoint 命中砖自身） |
| Z3 | 状态环恢复 | o-ask/o-stop 砖自身 `boxShadow` 含 `0 0 0 3px`（环），且 `--st-ask-rail`/`--st-stop-rail` 在 `.bpc` computed 非空；o-idle `boxShadow`=none |
| Z4 | hover/不破拖拽 | hover 时 ::before 阴影加深、砖 `transform` 保持 none（无位移）；拖/点/选/Esc 照常（截图 + 手测） |
| Z5 | 破坏面/资源 | diff 仅 +assets/viewer-cardskin2.js；viewer.html 挂载行原样；`node --check` exit0；仅 1×style（id 幂等）；0 fetch/timer/Observer/innerHTML；双载幂等 |

## 5. 取证行号索引

| 事实 | 位置 |
|---|---|
| Wave7 现状（radius12 + :where 选择器 + 修正注） | assets/viewer-cardskin.js（本仓） |
| 运行验结论（状态类赢/--st-ask-rail 未定义） | docs/p8-cardskin-runtime-verify.md |
| .o-ask/.o-stop 环 box-shadow + .o-idle none + .o-gone filter | canvas client.js:1281（@scope 内） |
| .xtag top:-9 半露砖外 / .nknot 是 #stage 兄弟 | canvas client.js:853/:526/:979 |
| 参考 kpiTile radius16/shadow-sm | dsh-agent-teams-ref ActivityPanel.module.css（.kpiTile） |
| 我方 --at-shadow-card / --dsw-alias-state-warn/error | viewer.html（body 两套镜像） |
