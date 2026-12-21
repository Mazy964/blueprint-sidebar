# P6·Y 玻璃质感补齐（缺 `--at` token / dialog 面板一致） 设计 — docs/p7-glass-design.md

- 日期 2026-12-22；设计人 writer-ds3（t111，attempt 1）；分支 `p7/glass`（worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p7-glass`），基线 master `59e6ec2`（v38）。
- 依据：`docs/blueprint-parity-modules-w6-skin.md:16`（Y 玻璃质感补齐 → `assets/viewer-glass.js`；`:24-26` 硬约束：深浅都对、只换皮）；`:3-6`（用户：界面风格对齐 dsh-agent-teams）。
- 参考（clone）：`C:/M_Date/ForFun/dsh-agent-teams-ref` @ `1a75e07`（2026-12-14）。取证：`src/client/ThemeTokens.module.css`（149 行，Porcelain Mist Glass 浅 / Deep Frost Slate 深）；`ActivityPanel.module.css`（3522 行，.panel/.heroCard/.badge/输入/focus/滚动条）；`RuntimeControls.module.css:281-289`（captainModalCard → surface-hero）；`MemberInspector.module.css:14`（shadow-hero）；`README.md:72` + `assets/readme/showcase.png`（1680×3949；alt 文案「瓷雾毛玻璃全新界面展示：对话卡片、执行前计划审查、原生『团队协作』工作台（Hero KPI、蓝图依赖图与双列成员网格）、深色模式自适应…」）。
- 范围：**只写本文档**；写任务只新增 `assets/viewer-glass.js`（v38 挂载点 `viewer.html:125` 已备，defer，404 静默），**零共享改动**（不改 viewer.html 现有 token 块 / 其他模块）。

## 0. 结论摘要（TL;DR）

1. **一个纯 CSS 模块**：`assets/viewer-glass.js`（IIFE，`window.BpvGlass` v1，幂等）只往 `document.head` 追加 `<style id="bpv-glass-style">`。**不用 BpvHost、不挂监听、不起定时器、不发请求、不改 DOM 文本**。v38 的 24 个 defer 脚本里 glass 排最后（viewer.html:125）；其 style 追加在 base `<style>`（:126-308）之后 → 同特异度覆盖必胜；早期模块（canvasskin/hero 等）的 style 先入 head，后到的 glass 不会改它们的画布分区。
2. **补 4 个缺失 token（公式照 ThemeTokens.module.css）**：`--at-surface-hero`（浅 :31-35 / 深 :105-109）、`--at-border-focus`（:40，深浅共用，dark 块没有重定义）、`--at-shadow-hover`（:51-54 / :122-124）、`--at-shadow-hero`（:55-58 / :125-127）。值写成我们 viewer 已有的带 fallback 写法（`var(--dsw-alias-..., #hex)`），落 `:root` + `body[data-ds-dark-theme]` 两套。
3. **对账时另发现 1 处既有值漂移，一并纠**：`--at-radius-card` 我们 15px（viewer.html:176）vs ThemeTokens:84 的 **18px** → 用注入的 :root 改 18px（该 token 仅 3 处消费：.bpv-card、#empty、.bpv-switcher → 圆角统一、影响有界）。`--at-surface-soft` 浅色公式不同（我们 bg-module-platform 82% vs ref bg-base 62%，viewer.html:183 vs :24）→ **v1 不改**（13 处消费，是「底色透明层次」不是缺失 token，避免大面明色回归；记 `5` 待办）。`--at-font-mono`/ease 的书写差别等价，不动。`--at-canvas-paper` 是我方多的（W 域）。
4. **控件/面板玻璃统一**（全走既有 `.bpv-*` 类，零新类名约定）：
   - **dialog / card**（所有 `.bpv-card`：viewer 自绘 dialog 的卡 + guide/files/extrun/slot/media/… 的卡 + `.bpv-ops2-info` 浮卡）→ `background: var(--at-surface-hero); box-shadow: var(--at-shadow-hero); backdrop-filter: blur(20px) saturate(1.08)`（ActivityPanel `.panel` :90-108 的玻璃配方 + `.heroCard` :331-343 的 hero 面/影）；
   - `dialog.bpv-dialog::backdrop` 加一层轻 blur + 掩色牌（`bg-mask-3` 46%）；
   - `.bpv-switcher` overlay 同玻璃；`.bpv-card` 自身已带 `1px --at-border-glass` rim + `--at-specular-top`（在 shadow-hero 里）→ 不重复叠。
   - **hover**：`header button:hover` / `.bpv-btn:hover:not(:disabled)` / `.bpv-list.bpv-rows > li > button:hover:not(:disabled)` / `.bpv-switcher-row-main:hover` → `box-shadow: var(--at-shadow-hover)`（ActivityPanel .badge:hover :45-49 / .memberBlock:hover :1817-1821）。
   - **focus 环**：**保留** ref 同款 `outline: 2px solid var(--dsw-alias-state-business-primary)` + `outline-offset: 2px`（ActivityPanel:55-65）；把输入类（`header select` / .bpv-input / .bpv-select / .bpv-textarea）原来硬编码的 `color-mix(...16%)` 3px halo **换成新 token `var(--at-border-focus)`（48%）**；按钮类补 `box-shadow: 0 0 0 3px var(--at-border-focus)` 外圈（不换掉实线 outline → 对比度不降）。
   - **可借的细节**：细滚动条（ActivityPanel:281-303）搬进 `dialog.bpv-dialog`；`font-variant-numeric: tabular-nums` 加在 `#status`/dialog；不搬动画/大改尺寸。
5. **与 W 不冲突**：Y 不定义、不引用 `--at-canvas-bg` / `--at-canvas-paper`；不选 `.bpc` / `#stage` / `#wires` / `#viewport > .bpc` / `--skin-*` / `--surface`；不改 `#empty` 的 `--at-canvas-paper` 用法（W 域）。Y 改的只是通用控件/面板 token 与 `.bpv-*` 组件。
6. 验收 Y1–Y5 见 `3` 与 `4`（DevTools console 读 computed style / 切 body[data-ds-dark-theme] / 强制 :hover / 切 style.disabled 验 W 未动）。本次只设计、未跑。

## 1. 上游取证（ThemeTokens / ActivityPanel / 其它）

### 1.1 token 清单对账（机械，已跑）

- ThemeTokens.module.css `--at-*` 名字：**36**；viewer.html：**33**。真缺 4：`--at-border-focus` / `--at-shadow-hero` / `--at-shadow-hover` / `--at-surface-hero`。我们多 1 个 `--at-canvas-paper`（W 域，非参考）。
- 按名字+公式归一化（去 fallback、去空白、引号等同）比较：**32/33 对得上**；真实失配 1 个轻色：`--at-surface-soft`（ref `color-mix(bg-base 62%, transparent)` vs 我们 `color-mix(bg-module-platform 82%, transparent)`，viewer:183）。另 `--at-radius-card` 值不同（18 vs 15）。这两处是「已有 token 值」不是缺失；详见 `0.3` 的取舍。
- 深色块对照：ref dark 块（:94-149）缺的正是 `surface-hero / shadow-hover / shadow-hero` 三个（`border-focus` ref 的 dark 块没写、继承浅色值 48%）；其余 26 个同名同式（含 fallback 归一化）。
- 注：`--at-border-focus` 在参考仓库**只定义没被消费**（全 `src` grep 仅 ThemeTokens:40）；所以 Y 把它用在输入 halo/按钮外圈是我们的设计用法（值来自 ref，视觉不抄不存在的规则）。

### 1.2 要补齐的 4 个 token 的公式（逐字；见 `2.2` 的我们版 fallback）

**浅色（`:root`）**

- `--at-surface-hero`（ThemeTokens:31-35）：
  `linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-bg-base) 94%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-base)) 100%)`
- `--at-border-focus`（:40）：
  `color-mix(in srgb, var(--dsw-alias-state-business-primary) 48%, transparent)`
- `--at-shadow-hover`（:51-54）：
  `0 16px 36px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, transparent), 0 3px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent), var(--at-specular-top)`
- `--at-shadow-hero`（:55-58）：
  `0 14px 34px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent), var(--at-specular-top)`

**深色（`body[data-ds-dark-theme]`；:105-127）**

- `--at-surface-hero`（:105-109）：
  `linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-state-business-primary) 11%, var(--dsw-alias-bg-layer-1)) 100%)`
- `--at-shadow-hover`（:122-124）：
  `0 16px 34px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 56%, transparent), var(--at-specular-top)`
- `--at-shadow-hero`（:125-127）：
  `0 14px 34px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3) 50%, transparent), var(--at-specular-top)`
- `--at-border-focus`：dark 不重定义（ref 也没有）→ 继承 :root 的 48%。

### 1.3 参考的「玻璃 · 圆角 · 阴影 · focus」规则在哪

| 要素 | 参考出处 | 可借的点 |
|---|---|---|
| 玻璃质（panel 级） | ActivityPanel:90-108 | `border:1px var(--at-border-glass)` + `border-radius:var(--at-radius-card)` + `backdrop-filter: blur(20px) saturate(1.08)` + 三层 shadow（mask3 26% / label 6% / specular） |
| hero 面/影 | ActivityPanel:331-343（.heroCard）；RuntimeControls:281-289 | `background:var(--at-surface-hero)`、`box-shadow:var(--at-shadow-hero)`；hero 另带 `::after` 圆光（可暂不搬） |
| 悬浮徽章/按钮 hover | ActivityPanel:21-50（badge；:45-49 hover） | `border-color:accent-border`、`box-shadow:var(--at-shadow-hover)`、`translateY(-1px)`、active scale(.98) |
| 卡片 hover 抬升 | ActivityPanel:1172-1176、1817-1821 | hover → `shadow-hover + translateY(-1/-2px)` |
| focus 环 | ActivityPanel:55-65（多元素同一规则）；输入 :2615-2622 | **outline:2px solid business + offset 2**（我们已有的按钮已同款）；输入 `border-color business + box-shadow 0 0 0 3px(...16%)` |
| 输入/文本域 | ActivityPanel:2584-2622 | border subtle、radius 10、`background:surface-recessed`、focus 改 strong + ring16%；我们 .bpv-input 已有同款（viewer:269-275）→ **不改** |
| 玻璃 tab/bar 模糊 | ActivityPanel:34（badge 18px）、:2943（sticky approve 14px） | 面板靠 backdrop-filter；顶部 header 已有 18px（viewer:133） |
| 细滚动条 | ActivityPanel:281-303 | 6px 宽、透明轨、thumb `label-tertiary 28%`、hover 44%、`scrollbar-width:thin` + `scrollbar-color` |
| 数值等宽 | ThemeTokens:91 `font-variant-numeric: tabular-nums` | 可加到状态/计数/表格式 UI |
| 玻璃边/specular | ThemeTokens:38-41 / 111-113 | `border-glass` 是 1px 高光边；`specular-top` 已在所有 shadow-* 末尾（不要重复叠） |

### 1.4 我们现状（v38）

- token 块：viewer.html:175-206（:root 浅）、207-234（body[data-ds-dark-theme] 深）。33 个名；缺的 4 见 `1.1`。
- 组件语汇：header:132-150；.bpv-card:237-241（border glass + radius card + bg card + shadow card）；dialog 基础:242-243（`background:transparent`、::backdrop rgba(0,0,0,.45)）；.bpv-btn:247-266（底部 shadow-sm、hover accent、focus-visible outline 2px solid business）；输入:269-277；.bpv-list:278-292；.bpv-switcher overlay 在 viewer-switcher.js:514-517（`surface-card` + `shadow-card`）。
- 结构：所有 dialog 卡都是 `.bpv-card`（viewer.html 6 处 + guide/files/extrun/slot/media/q/planreview/ops2/switcher 各模块；.bpv-ops2-info 也是 `bpv-card`）；`.bpv-switcher` 是唯一不用 `.bpv-card` 的悬浮面板。→ 我们只要覆写 `.bpv-card` 就能统一「dialog/面板」，不用挨个模块改。
- 主题切换：viewer 第一段内联脚本把父页 `data-ds-dark-theme` 同步到 body（viewer:409-420 附近）；CSS `body[data-ds-dark-theme]` 选择器自动跟随，**glass 模块不需要 JS 监听**。
- W 的域（不碰）：`--at-canvas-bg`（179/208）、`--at-canvas-paper`（180，W 要改的恒浅纸面）、viewer:157-160 的 `#viewport > .bpc { --skin-surface: ... }`、canvas.css 的 `.bpc`/`#stage`/`#wires`/`--surface`/`--skin-*`。

### 1.5 showcase.png（只读）

- `assets/readme/showcase.png` 1680×3949；README:72 的 alt 写明：瓷雾毛玻璃全新界面展示（对话卡片、执行前计划审查、Hero KPI、依赖图、双列成员网格、深色模式）。这是「整页 hero 玻璃感」的视觉目标：Card = 半透明面 + 高光边 + 深阴影 + specular 顶线；Hover 抬升；圆角偏大（16-22），小徽章 vs 大 panel 分层。
- 我们 v1 只搬「通用控件/面板」这一层（`.bpv-card`/dialog/switcher/按钮/focus），不搬 layout/网格/Hero KPI（X 的域）、不搬 canvas 背景（W 的域）。

## 2. 设计：`assets/viewer-glass.js`（`window.BpvGlass` v1）

### 2.1 机制（纯 CSS 注入；零运行时逻辑）

```js
(function () {
  'use strict';
  if (window.BpvGlass) return;                      /* 幂等 */
  if (typeof document === 'undefined') return;
  window.BpvGlass = { version: 1, styleId: 'bpv-glass-style' };
  if (document.getElementById('bpv-glass-style')) return;   /* style 也幂等 */
  var CSS = [ /* 见 2.2 的整段 */ ].join('\n');
  var s = document.createElement('style');
  s.id = 'bpv-glass-style';
  s.textContent = CSS;
  (document.head || document.documentElement).appendChild(s);
})();
```

- IIFE `'use strict'`；**不读 BpvHost、不挂任何 addEventListener、不设 setTimeout、不 fetch、不改 DOM 文本/属性**。初始化只需 `window`/`document`；提前或迟到执行都安全（defer 在 head 最后，viewer.html:125）。
- **顺序**：v38 的 defer 挂载点 102-125（glass 是最后一个）+ 内联 base `<style>` 126-308。defer 在 parse 完、DOMContentLoaded 前按文档序跑 → glass 的 `<style>` 追加在 base `<style>` 与前面模块 styles 之后 → 同名 token/同特异度规则覆盖赢。模块自己用更高特异度（如 `.bpv-media-row`、`.bpv-home-card`）的规则管自己子件，不抢 `.bpv-card` 本体。
- 不开 `!important`：只用「同选择器、后到」或更高特异度（`dialog.bpv-dialog::backdrop`）。
- `window.BpvGlass = { version: 1, styleId: 'bpv-glass-style' }`（验证口；也可用 `document.getElementById('bpv-glass-style').disabled` 做 A/B 对照）。没有 `enable()` 之类的运行时开关（纯 CSS，删 style 即还原）。
- 只新增 1 个 `<style id="bpv-glass-style">`；不新增元素/文案/类名契约（全用既有 `.bpv-*` 与 header 原生选择器）。404 缺席 → v38 完全原样。

### 2.2 整段建议 CSS（writer 可照抄；两处注释是决策）

```css
/* ── A. 4 个缺的 token 对齐 ThemeTokens（浅 :root；带 viewer 风格 fallback）── */
:root {
  /* 既有 token 值漂移纠 1 处：ThemeTokens:84 = 18px（我们原 15px，只 3 个消费点） */
  --at-radius-card: 18px;

  /* ThemeTokens:31-35 */
  --at-surface-hero: linear-gradient(135deg,
    color-mix(in srgb, var(--dsw-alias-bg-base, #1b1d21) 94%, transparent) 0%,
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 8%, var(--dsw-alias-bg-base, #1b1d21)) 100%);
  /* ThemeTokens:40 */
  --at-border-focus: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 48%, transparent);
  /* ThemeTokens:51-54 */
  --at-shadow-hover: 0 16px 36px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 24%, transparent),
    0 3px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary, #a7adb8) 6%, transparent),
    var(--at-specular-top);
  /* ThemeTokens:55-58 */
  --at-shadow-hero: 0 14px 34px -12px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 22%, transparent),
    0 2px 8px -2px color-mix(in srgb, var(--dsw-alias-label-primary, #a7adb8) 5%, transparent),
    var(--at-specular-top);
}
/* ── A2. 深色：只覆盖 ref dark 块有的三个（border-focus 不重定义，继承 :root 48%）── */
body[data-ds-dark-theme] {
  /* ThemeTokens:105-109 */
  --at-surface-hero: linear-gradient(135deg,
    color-mix(in srgb, var(--dsw-alias-bg-layer-1, #1b1d21) 92%, transparent) 0%,
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4c6ef5) 11%, var(--dsw-alias-bg-layer-1, #1b1d21)) 100%);
  /* ThemeTokens:122-124 */
  --at-shadow-hover: 0 16px 34px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3, #000) 56%, transparent),
    var(--at-specular-top);
  /* ThemeTokens:125-127 */
  --at-shadow-hero: 0 14px 34px -10px color-mix(in srgb, var(--dsw-alias-bg-mask-3, #000) 50%, transparent),
    var(--at-specular-top);
}

/* ── B. dialog / card / panel = agent-teams .panel glass + hero 面/影（ActivityPanel:90-108 / 331-343）── */
.bpv-card {
  background: var(--at-surface-hero);
  box-shadow: var(--at-shadow-hero);
  -webkit-backdrop-filter: blur(20px) saturate(1.08);
  backdrop-filter: blur(20px) saturate(1.08);
}
dialog.bpv-dialog::backdrop {
  background: color-mix(in srgb, var(--dsw-alias-bg-mask-3, #000) 46%, transparent);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}
.bpv-switcher {
  background: var(--at-surface-hero);
  box-shadow: var(--at-shadow-hero);
  -webkit-backdrop-filter: blur(20px) saturate(1.08);
  backdrop-filter: blur(20px) saturate(1.08);
}

/* ── C. hover 抬升 = shadow-hover（ActivityPanel:45-49 / 1817-1821）── */
header button:hover,
.bpv-btn:hover:not(:disabled),
.bpv-list.bpv-rows > li > button:hover:not(:disabled),
.bpv-switcher-row-main:hover {
  box-shadow: var(--at-shadow-hover);
}
/* 让 box-shadow 的 hover 也缓动（原 header button transition 没列 box-shadow） */
header button {
  transition: background-color .15s var(--at-ease), border-color .15s var(--at-ease),
    transform .13s var(--at-ease), box-shadow .15s var(--at-ease);
}

/* ── D. focus 环：ref 同款实心 outline 保留（ActivityPanel:55-65）+ 新 token 做 3px 外圈/输入 halo ── */
header button:focus-visible,
.bpv-btn:focus-visible,
.bpv-list.bpv-rows > li > button:focus-visible {
  box-shadow: var(--at-shadow-sm), 0 0 0 3px var(--at-border-focus);
}
header select:focus-visible,
.bpv-input:focus-visible,
.bpv-select:focus-visible,
.bpv-textarea:focus-visible {
  border-color: var(--dsw-alias-state-business-primary, #4c6ef5);
  box-shadow: 0 0 0 3px var(--at-border-focus);
  outline: none;
}

/* ── E. 可借细节：细滚动条（ActivityPanel:281-303，只进 dialog）── */
dialog.bpv-dialog {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent) transparent;
}
dialog.bpv-dialog ::-webkit-scrollbar { width: 6px; height: 6px; }
dialog.bpv-dialog ::-webkit-scrollbar-track { background: transparent; }
dialog.bpv-dialog ::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 28%, transparent);
  background-clip: padding-box;
}
dialog.bpv-dialog ::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary, #8a8f98) 44%, transparent);
  background-clip: padding-box;
}
```

### 2.3 为什么这样改（逐条对照）

| 改点 | 原状（viewer v38） | 改后 | 参考依据 |
|---|---|---|---|
| 缺 4 token | 无定义（var() 未解析→相关属性回落 initial） | :root + body dark 两套 | ThemeTokens:31-58 / 105-127 |
| 圆角 | `--at-radius-card:15px` | `18px` | ThemeTokens:84 |
| dialog/card 面 | `background:var(--at-surface-card)` + `shadow-card`（无 blur） | `surface-hero` + `shadow-hero` + `backdrop-filter blur(20px) saturate(1.08)` | ActivityPanel:90-108（.panel 的 blur/描边）、:331-343（heroCard 的面/影） |
| dialog backdrop | `rgba(0,0,0,.45)` 无 blur | `color-mix(bg-mask-3 46%, transparent)` + blur(2px) | 我们的玻璃化加法（ref 无 dialog；不加动画） |
| 切换器面板 | `surface-card` + `shadow-card` | 同 .bpv-card 玻璃 | 让它与 dialog 一致（当前唯一非 .bpv-card 浮层） |
| 按钮 hover | 换 accent 边 + accent-soft + translateY(-1)（无 hover 影） | 加 `shadow-hover`；header button 补 box-shadow transition | ActivityPanel:45-49 |
| 按钮 focus | `outline:2px solid business`（无外圈） | 保留 outline；加 `0 0 0 3px border-focus` 外圈 + 保 shadow-sm | 共用 token；实心 outline 对齐 :55-65 |
| 输入 focus | `border business + 0 0 0 3px color-mix(...16%)` | 环改为 `var(--at-border-focus)`（48%），其余不动 | 用上新 token；:2615-2622 的 strong 背景一并已有 |
| 滚动条 | 无系统定制（只有 .bpv-list scrollbar-width:thin） | dialog 作用域细条 | ActivityPanel:281-303 |

### 2.4 特意不改（避免与 W 或既有语义打架）

- **不碰 W 的**：不发 `--at-canvas-bg` / `--at-canvas-paper`；CSS 中不出现 `--skin-` 或 `#viewport`/`#stage`/`#wires`/`.bpc` 选择器（另有静态 grep 验收 Y4）。不改 viewer.html:157-160 的恒浅纸面策略。
- **不动 `--at-surface-soft` 浅色公式**（发现差：ref bg-base 62% vs 我们 bg-module-platform 82%；13 处消费）。这是既有调色偏差不是缺 token；若 review 判定必须全对齐，再加一行 :root 覆盖即可（一行改），不混进本次。
- **不动 `--at-font-mono` / `--at-ease`**（写法等价/次要素）；不动现有 31 个未列 token 的值。
- **不改布局尺寸**：不改 header button 的 padding/min-height、不碰 bpv-btn 的 min-height/padding、不碰输入 padding（免得动到 headerfit 的 360px 溢出数学与 UI 密度）。
- 不搬 heroCard 的 `::after` 径向光斑（要多一层绝对定位叠层，风险大；v1 不做）。不搬入场动画（无动画；respects reduced motion trivially）。
- 不改任何 JS 行为、模块结构、DOM 文案、快捷键、dialog 的开关与事件。
- 不改 `.bpv-pill` / `#status[data-tone]` 的颜色（已与 ref pill 公式一致；新增 shadow-hover 也不进 pill）。
- 不去修 `.bpv-card` 在各模块里的内部子卡（如 .bpv-f-card/.bpv-home-card/.bpv-media-row）——它们本来就用 `surface-soft` / `surface-strong`，留给各自。

## 3. 验收 Y1–Y5（预注册；跑后不改口径）

| # | 判据 | 预期 / 怎么验 |
|---|---|---|
| **Y1 4 个缺 token** | 载入后 `#bpv-glass-style` 存在；对 `getComputedStyle(document.body)` 读 `--at-border-focus`、`--at-shadow-hero`、`--at-shadow-hover`、`--at-surface-hero`，四者都非空；浅/深两套值与 ThemeTokens 公式一致（去 fallback 归一化后可逐字比）；`--at-border-focus` 深浅同值（继承） | 4 个 custom property 非空且与 ref :40/:51-58/:105-127 同式（fallback 用我们既有写法）；`--at-radius-card`=18px；切 `body[data-ds-dark-theme]` 后 `shadow-hero` 含 `34px -10px`（浅是 `34px -12px`）、`surface-hero` 换 gradient、`border-focus` 不变；`--at-surface-soft` 不变（未改） |
| **Y2 dialog / 面板玻璃** | 开任一 `<dialog class="bpv-dialog">`（如 `#bpv-guide-open` / 收件箱）：`getComputedStyle(dialog.querySelector('.bpv-card'))` → `backdropFilter` 含 `blur(20px)` 且含 `saturate(1.08)`；`backgroundImage` 含 `linear-gradient`；`boxShadow` 是 `--at-shadow-hero` 值（多层，非 none）；`borderRadius` `18px`；`getComputedStyle(dialog,'::backdrop').backdropFilter` 含 `blur(2px)`。再开另一个模块 dialog（slot 或 extrun）同结果；`#bpv-switcher-entry` 的 `.bpv-switcher` 也是 surface-hero + shadow-hero + blur | dialog 卡与 .bpv-switcher 都有玻璃（blur+saturate）、hero 面、hero 影、18 圆角；浅/深各一次；不动 `.bpv-f-card` / `.bpv-home-card` / `.bpv-media-row` 等子卡（仍然 surface-soft） |
| **Y3 hover 阴影 / focus 环** | 强制 `:hover`（DevTools Force state）或读规则：`header button:hover` / `.bpv-btn:hover:not(:disabled)` / `.bpv-list.bpv-rows > li > button:hover` / `.bpv-switcher-row-main:hover` 的 computed box-shadow = `--at-shadow-hover` 值（含 `34px`）。键盘/force `:focus-visible`：按钮的 `outline` 仍 2px solid business（offset 2）+ `boxShadow` 含 `0px 0px 0px 3px` 的 border-focus 色；`#proj`/dialog 内 input/select/textarea focus 的 `boxShadow` 3px halo 颜色 = `--at-border-focus`（不再是硬编码 16% mix）；`outline:none` for inputs 仍 | hover 影/焦点外圈可见；`--at-border-focus` 被真正消费；不动 hover 的既有 accent 色/translateY；不用 `!important` |
| **Y4 与 W 不冲突 / 既有 token 不乱动** | （a）玻璃 CSS text 内不含 `--at-canvas-bg` / `--at-canvas-paper` / `--skin-` / `#viewport` / `#stage` / `#wires` / `.bpc` 选择器；（b）把 `#bpv-glass-style` 的 `disabled` 在 true/false 间切，`getComputedStyle(document.querySelector('#viewport > .bpc')).getPropertyValue('--skin-surface')`、`getComputedStyle(document.documentElement).getPropertyValue('--at-canvas-bg')` 的**前后值相同**；（c）把 33 个既有 token 在启/停 glass 下逐个比：只允许 `--at-radius-card` 变（15→18），其余 32 个不变 | 不碰 W 的画布纸面/背景；既有 33 token 除 radius-card 外无变；glassy 只作用于控制/面板（header/ dialog / .bpv-* / .bpv-switcher），画布砖/线/背景像素不影响（截图对照亦应只有控件区域变） |
| **Y5 幂等 / 资源 / 缺失回退** | 重复执行 module / 重复注入 script：`window.BpvGlass` 同对象，`#bpv-glass-style` 仍恰 1 个；文件（去注释后）无 `addEventListener` / `setTimeout` / `setInterval` / `fetch` / `MutationObserver` / `EventSource` / `innerHTML`；模块缺席（404）→ DOM 与 v38 完全一致；`style.disabled=true` 时 computed 回到 v38 基线（可对比 `.bpv-card` 的 backgroundImage 等） | 唯一新文件 `assets/viewer-glass.js`（+本档）；style 恰 1 个；无监听/定时器/网络；重复载幂等；禁用/缺席即回原样；无布局位移（仅阴影/blur/radius 等 paint 属性） |

机械面（write/verify）：`node --check assets/viewer-glass.js`；`viewer.html` 内联 2 段 `node --check`；CSS 文本字符串可抽出 → 与 ThemeTokens 公式对照（去掉 fallback 后 4 项一致；暗色 3 项）；grep 禁词/选择器；vm 或纯 node 执行 module stub（document 有 getElementById/createElement 等）验 style 插入/幂等/页面无其他变动；运行时验证按 `4`。

## 4. 盲验姿势（部署后；DevTools console，前几轮通道）

> 前几轮窗口非前台：UIA 内层文档不暴露 → DevTools console eval + `document.title` 回传 JSON（p3-wave3-runtime-verify.md:4 等）。Y 没有行为/事件，用 console 读 computed 最直接。若窗口在前台也可 UIA Invoke / 截图。

### 4.1 载入 + token（Y1）

```js
typeof BpvGlass  // {version:1, styleId:'bpv-glass-style'}
document.querySelectorAll('#bpv-glass-style').length  // 1
var q = function(n){ return getComputedStyle(document.body).getPropertyValue(n).trim(); };
['--at-border-focus','--at-shadow-hero','--at-shadow-hover','--at-surface-hero','--at-radius-card'].map(function(n){ return [n, q(n).slice(0,140)]; });
```

- 读出来的值含 `color-mix` 已解析颜色/渐变（长度会大，只看非空）；`--at-radius-card` 应 `18px`。
- 切暗色（先记旧值）：
```js
document.body.setAttribute('data-ds-dark-theme','');
getComputedStyle(document.body).getPropertyValue('--at-shadow-hero').trim();
getComputedStyle(document.body).getPropertyValue('--at-shadow-hover').trim();
// 浅是 34px -12px / 36px -12px；深是 34px -10px / 16px 34px -10px；border-focus 不变
```
- 静态对照可用 style `textContent`（含未解析公式）与 ThemeTokens 文本做归一化比较（写任务自跑脚本）。完成后把 body 的 attr 还原。

### 4.2 dialog 玻璃（Y2）

```js
document.getElementById('bpv-guide-open').click();           // 开使用说明（.bpv-dialog）
var d = document.querySelector('dialog.bpv-dialog[open]');
var c = d && d.querySelector('.bpv-card');
var s = getComputedStyle(c);
JSON.stringify({ bf:s.backdropFilter, bg:s.backgroundImage.slice(0,60), sh:s.boxShadow.slice(0,120), br:s.borderRadius });
getComputedStyle(d,'::backdrop').backdropFilter;              // 期望含 blur(2px)
```

- 期望：`bf` 含 `blur(20px) saturate(1.08)`（部分浏览器把 saturate 写一起）；`bg` 以 `linear-gradient` 开头；`sh` 含 `34px` 与 `14px`；`br` `18px`。
- 关掉 guide（× / `d.close()`），开另一个模块的 dialog（如 `#bpv-slot-entry`、`#bpv-extrun-entry`、收件箱 `#inbox` — 有的需先有项目）复读同三行；再测 `#bpv-switcher-entry`：`getComputedStyle(document.querySelector('.bpv-switcher')).backdropFilter` 含 blur。
- 深浅各测一次（`body[data-ds-dark-theme]` 开/关，`bg` 的 gradient 值应不同）。

### 4.3 hover / focus（Y3）

- DevTools Elements → 选中 `header button` 或 `.bpv-btn` → 右侧 `:hover` / `:focus-visible` 打勾（Force state）→ console `getComputedStyle(el).boxShadow` 应为 `--at-shadow-hover` 解析后的字符串（含 `34px`）。放开勾后回 `shadow-sm`。
- 键盘验证：在 viewer 内按 Tab 到 `#fit` → `getComputedStyle(document.activeElement).outlineStyle` `solid` / `outlineWidth` `2px` / `boxShadow` 含 `0px 0px 0px 3px`。
- 输入：开一个 dialog，`document.querySelector('dialog[open] .bpv-input, dialog[open] .bpv-textarea, dialog[open] select')` focus → `borderColor` = business primary；`boxShadow` 3px 的色 = `--at-border-focus` 解析值（可用临时 `element.style.setProperty` 对照？不用；比对 computed 色字符串）。`document.getElementById('proj').focus()` 同。
- 若 DevTools force state 麻烦：退而在 DevTools 加载前给目标临时加 class 复制 hover 声明?（不首选）；至少做静态 CSS 规则检查 + focus 键盘实测。

### 4.4 W 不冲突（Y4）

```js
var st = document.getElementById('bpv-glass-style');
var bpc = document.querySelector('#viewport > .bpc');
var snap = function(){ return JSON.stringify([
  getComputedStyle(document.documentElement).getPropertyValue('--at-canvas-bg'),
  getComputedStyle(document.documentElement).getPropertyValue('--at-canvas-paper'),
  getComputedStyle(bpc).getPropertyValue('--skin-surface'),
  getComputedStyle(bpc).getPropertyValue('--surface') ]); };
var before = snap(); st.disabled = true; var off = snap(); st.disabled = false; var after = snap();
before === off && off === after;   // true
```

- 还可读玻璃 CSS `textContent` grep 禁词（`--at-canvas` / `--skin-` / `#viewport` / `.bpc` / `#stage` / `#wires`）应为 0、CSS 文本不出现。截屏概览：开 dialog 时只看控件变；画布/砖/线无变化（可前后窗口截图 diff，像素只应落在 dialog/header 区）。测完还原（关 dialog、style.disabled=false）。

### 4.5 幂等 / 开关 / 缺失（Y5）

- console 再动态插一次 `assets/viewer-glass.js`（或重复 `eval` 同 text）→ `document.querySelectorAll('#bpv-glass-style').length===1`；`BpvGlass` 还是原对象（`window.BpvGlass.version===1`）。
- `st.disabled=true` → 任何 dialog card 的 `backgroundImage/boxShadow/backdropFilter` 回退到 v38 的值（对照样式表 text 里原 `.bpv-card` rules）→ `st.disabled=false` 还原。
- `assets/viewer-glass.js` 404（未合并）→ 不见 style/无异常（v38 原样）。
- 全档：`node --check` + 内联 2 段 `node --check` + style text 对 ThemeTokens 4 项 / dark 3 项；无行为代码/监听/定时器/网络。
- 现场还原：关闭 dialog、body 的 dark attr 改回父页原值（若曾手改）、刷新页面收尾。

## 5. 风险 / 边界 / 待办

1. **CSS 顺序依赖**：glass 的 `<style>` 是 runtime append 到 head 尾（在 base style 后）。若未来某模块在它之后 append 更高特异性 .bpv-card 背景 → 可能盖掉玻璃；当前 grep 无模块写 `.bpv-card` 的 background（只有 `.bpv-f-card` 等子卡）→ 无冲突。禁 `!important` 的口子留给未来。
2. **backdrop-filter 成本**：只落在可见 dialog / .bpv-card / switcher（至多一张），Chromium/Electron 支持（含 -webkit-）。headless/低配渲染可能忽略 → 仍退到 surface-hero 渐变不崩。
3. **`--at-radius-card` 18 的影响**：只 .bpv-card / #empty / .bpv-switcher（grep 3 处）。无布局尺寸改变（border-radius）。
4. **`--at-surface-soft` 漂移未改**：浅色 13 个消费点（列表/子卡）；保留原值避免大面回归。review 若要求 36/36 全对齐：在 `:root` 加一行 `--at-surface-soft: color-mix(in srgb, var(--dsw-alias-bg-base, #1b1d21) 62%, transparent)` 即可（但本文档 Y 判据不要求）。
5. **focus ring 48% 比 ref 输入的 16% 重**：仅 input/select/textarea halo 从 16% 改 48%；若不接受，保留 16% ring 而只把新 token 留作定义（但 Y3 会标未用）。视觉需在明/暗各看一次。
6. **没有 `:hover`/`:focus-visible` 的 JS 触发**：盲验需 DevTools Force state 或键盘 Tab；console 直接读样式表文本是次选。
7. **不改布局**：不动 button/input 的 padding/min-height；不搬 hero ::after；不动动画；不动 canvas 的任何东西（W 域）。若 W 合并后对 `.bpc` 加 `--at-canvas-*` 覆盖，与 glass 无交集。
8. **`.bpv-card` 的所有 dialog 化**：包括 ops2 info 浮卡（也是 .bpv-card）。它位置 fixed，用了 backdrop-filter 也能；不会溢出。已有模块给 card 加 inline style 的只有 width/min/max，不冲突。
9. **颜色对比**：浅色 surface-hero 94% 底 + 深色 layer-1 92%；文字色不变（label primary/secondary）→ 对比保持；顶栏/状态未改。
10. **JS API**：`BpvGlass` 只是版本口，没有 enable/disable funcs；验收用 `style.disabled`。
11. **同选择器同特异度覆盖的风险面**：我们 override `.bpv-card` 的 background/box-shadow/backdrop-filter；它原来的 border/background glass 仍在 base rule 里未改；color/label 不变。若 base style 有 `.bpv-card` 的 hover 规则？没有（我们 grep 过）。
12. **整体主题**：DSH 深色下 .panel 的 blur 对深色背景影响小；浅色更明显；按 ref 公式两套都过。若颜色模式是「跟随系统」，切主题时纯 CSS 自动重算（不靠 JS 监听）；父页 theme 同步脚本仍原样。

## 6. 行号索引

| 事实 | 位置 |
|---|---|
| v38 三个挂载：canvasskin / hero / glass | viewer.html:123 / :124 / :125（defer 全序 :102-125） |
| base `<style>` | viewer.html:126-308 |
| 我们 --at-* token 浅 :root / 深 body[data-ds-dark-theme] | viewer.html:175-206 / :207-234 |
| 33 个 token，缺 4（任务书） | docs/blueprint-parity-modules-w6-skin.md:6 |
| --at-radius-card 15 vs ref 18 | viewer.html:176 vs ThemeTokens:84 |
| --at-surface-soft 浅色差 | viewer.html:183 vs ThemeTokens:24 |
| 少 4 个 token 的 ref 定义（浅） | ThemeTokens:31-35 / :40 / :51-54 / :55-58 |
| 少 3 个（深）、border-focus 不重定义 | ThemeTokens:105-109 / :122-124 / :125-127（dark 无 border-focus） |
| border-glass / specular / accent 等已有 token | ThemeTokens:38-41 / :61-69 / :111-113；viewer:186-195 / :214-223 |
| .panel 玻璃配方（border-glass、radius-card、backdrop blur20 saturate1.08、三层影） | ActivityPanel:90-108 |
| .heroCard（surface-hero + shadow-hero + 22px 圆角） | ActivityPanel:331-343（::after :345-354） |
| .badge hover shadow-hover（+现有 blur18） | ActivityPanel:21-50（:34 / :45-49） |
| focus-visible outline: 2px solid business + offset 2 | ActivityPanel:55-65 |
| 输入 radius10 / surface-recessed / focus ring16% | ActivityPanel:2584-2622 |
| 输入滚动条 6px + thumb 28%/44% | ActivityPanel:281-303 |
| hero 用法交叉 | RuntimeControls:281-289；MemberInspector:14；TeamConsole:284-291 |
| showcase alt / README | README.md:72；README_ZH.md:72；assets/readme/showcase.png 1680×3949 |
| viewer 组件语汇 .bpv-card / dialog / btn / input / list | viewer.html:237-241 / :242-243 / :247-266 / :269-277 / :278-292 |
| header button hover/focus + select focus | viewer.html:132-150 |
| W 域：--viewport>.bpc --skin-surface + paper | viewer.html:157-160（--at-canvas-paper :180，canvas-bg :179/:208） |
| switcher overlay 现有 surface-card/shadow-card | viewer-switcher.js:514-517 |
| viewer styles 注入先例（id 幂等） | viewer-headerfit.js:54-56（style id）, viewer-extrun.js:80-82 等 |
| theme 同步（不改） | viewer.html:409-420（data-ds-dark-theme 跟随） |
