# K3 卡片 UI 系统审查：圆角/切角统一设计（Blueprint-Sidebar viewer）

- 日期：2026-12-22 · 审查人：Kimi K3（k3-cardui，只读，不改码）
- 触发：用户报「卡片的UI还是有问题，圆角套方角乱七八糟的」；硬要求：**完全参考 NanmiCoder/dsh-agent-teams 的 UI 设计**系统性定修法。
- 现场图：docs/card-ui-20261222.png（裁的卡片区）
- 参考源：本地 clone `C:\M_Date\ForFun\dsh-agent-teams-ref`（下文引用为 `ref:…`）
- canvas 基线：`@wbohui123/blueprint-canvas` 安装于 `C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-canvas`，canvas.css 内嵌于 `client.js:1281`（`tag.textContent = "@scope (.bpc) {…"`，250032 字符），下文引用为 `canvas:…`（内嵌 CSS 行号）。

---

## 0. 结论摘要（先看这个）

1. **「圆角套方角」不是一处 bug，是三组结构性冲突**：cardskin v2 把 `.nbrick` 掰成 16px 圆角后，canvas 基线里四个**满高/满宽的方角零件**（`.rail`、`.node-status-mark`±`::before/::after`、`.nknot`、`.bhead/.bfoot` 背景）没有跟着处理内外圆角，且**故意没有 overflow:clip**（`.xtag`/`.nsubs`/状态环要出砖外）→ 方角色块直接压在圆角轮廓上。截图里每张卡左下的橙/红/黄/灰方块就是它。
2. **半径尺度有 5 个互相打架的值**：viewer.html `--at-radius-card:15`（:183）→ glass.js 改 `18`（:21，对齐 ref ThemeTokens:84）→ cardskin 砖 `16`（硬编码）→ hero.js `14`（:48 硬编码）→ cardbuttons `7`（:15）。ref 的尺度是 **18(panel)/15(dagNode)/12(md)/10(sm)/8(iconButton)/6(id-chip)/999(pill)**，我们缺 15 这一档、且没有一个值是从 token 派生的（内层圆角 = 外层 − 边框宽）。
3. **修法照搬 ref 的两条设计原则**（不是只改数值）：
   - ref `dagNode`（ActivityPanel.module.css:1090-1108）：小卡用 **15px**（不是 panel 的 18）、1.5px glass 边、`--at-surface-strong` 底、`--at-shadow-sm`。
   - ref 状态色条 = **内嵌细条** `.dagNode::before`（:1115-1124）：`left:0; top:10px; bottom:10px; width:3.5px; border-radius:0 4px 4px 0` —— **色条上下各让 10px，永不触碰圆角**，这是 ref 解决「色块压圆角」的标准答案。我们不能改 DOM（CSS-only），所以用等价手段：**给每个贴角零件补同心圆角**（§4-B），并给出更贴近 ref 的「色条内嵌化」备选（§4-C）。
4. **overflow 裁决：继续不裁**。`.xtag{top:-9}`（canvas:206-207）、`.nsubs{top:calc(100%+1px)}`（canvas:188）、状态外晕 `o-ask/o-stop box-shadow`（canvas:224-227）、`.node-status-mark::before/::after`（canvas:958-966）都要出砖外。正确做法不是 clip，而是**让每个贴边零件自带同心圆角**。

---

## 1. 证据与方法

- 截图判读：docs/card-ui-20261222.png（放大卡片区）。
- 基线 CSS：从 `blueprint-canvas/client.js:1281` 抽出内嵌 canvas.css（@scope(.bpc)，250KB）逐条核对 `.nbrick/.bhead/.band/.bfoot/.rail/.nknot/.xtag/.node-status-mark`。
- 叠加层：viewer.html 内联 `<style>`（:133-316）+ assets 下 8 个换肤模块（canvasskin/hero/glass/cardskin/daglook/wirestate/cardbuttons/dagpolish + inbox/inboxtalk），全部通读并 grep 全部 `border-radius`。
- 参考系：ref 的 `ThemeTokens.module.css`（全文 149 行）、`ActivityPanel.module.css`（`.panel`/`.dagNode` 一族）、`showcase.png`（目检 DAG 卡形态：15px 圆角 + 左侧内嵌色条 + pill 状态章）。
- 未跑浏览器 computed：本任务只读，且全部冲突在源码层可证（基线值 vs 覆盖值）。验证方案见 §6。

---

## 2. 现场问题清单（按截图可见度排序）

### P0-A 状态色块（左脊）方角压圆角 —— 截图最刺眼

截图每张卡左下的彩色方块（橙`?`、红`P`、黄`!`、灰`—`）是 canvas 的**状态脊**：

- `.rail{ width:20px; …; color:#FFF }`（canvas:138-140），由 `.s-run .rail{background:var(--st-run-rail)}` 等七态上色（canvas:172-204）。它是 `.band` 的第一个 flex cell，**高=带高（40+）、左缘=砖左缘**，天生方角。
- `.node-status-mark`（台树砖用的另一条脊）：16×16（canvas:945-946），还有两条伪元素延长线：
  - `::before{ inset:calc(-41px) 0 100%; background:inherit }`（canvas:958-960）——向上**盖住整个 .bhead 的左端**，直抵砖的左上角；
  - `::after{ inset:100% 0 auto; height:20px; background:inherit }`（canvas:964-966）——向下伸进 .bfoot，直抵砖的左下角。
- 后果：cardskin v2 给 `.nbrick` 加了 `border-radius:16px`（viewer-cardskin.js:22）后，这个方角色块**正好盖住砖的圆角**（::before 盖左上、::after/rail 盖左下），1px/1.5px 的状态边框也被压掉一截——这就是用户说的「圆角套方角」。
- 注意 bhead 自身：`canvas:952-953` 给 `.bhead` 留的是 `padding-left:calc(20px+8px)`，即**设计上 bhead 左端就是被脊盖住的**——基线时代全是方角没问题，圆角时代这块盖的就是圆角本身。

### P0-B `.nknot`（右侧折叠柄）满高方条

`.nknot{position:absolute;right:0;top:0;bottom:0;width:20px;background:var(--surface);border-left:1px solid …}`（canvas:465-468）——满高、自带背景、贴右缘，方角。有 `.haskn` 的砖（canvas:464 `padding-right:20px`）右上/右下两个圆角被它压平。截图这批卡没有 nknot，但同族问题，一并修。

### P0-C 收件箱面板整体方角（截图左上角那块）

viewer-inbox.js:241-243：`.bpv-inbox{border:1px solid var(--line-strong); background:var(--surface); box-shadow:0 2px 8px rgba(0,0,0,.12)}`——**没有 border-radius、没有 --at-* token**，还是 canvas 方角白底时代的写法，和旁边 16px 圆角深底玻璃卡并排 = 「乱七八糟」的另一半。viewer-inboxtalk.js:39/41 的 textarea/button 是 8px 半径（也不是系统值）。

### P1-D `.xtag`（SUB/外包角标）方角

`.nbrick .xtag{position:absolute;right:8px;top:-9px;…;background:var(--ink);color:var(--surface)}`（canvas:206-207）——骑在砖顶边右侧、一半在砖外（这正是不能 clip 的原因），方角黑块。ref 里同语义的小章全是 pill/6px chip。

### P1-E 按钮半径 7px（非系统值）

viewer-cardbuttons.js:15：5 个 node-* 钮 `border-radius:7px`；addplus 的 `.bpv-card-add/#bpv-root-add` 也是 6→7（:6 头注）。ref 的 iconButton 是 **8px**（ActivityPanel.module.css:176）。

### P1-F 半径 token 漂移（5 个值）

| 位置 | 值 | 问题 |
|---|---|---|
| viewer.html:183 `--at-radius-card` | 15px | 与 ref ThemeTokens:84 的 18px 不符 |
| viewer-glass.js:21 `--at-radius-card` | 18px | 纠对了，但纠法是在第二处覆盖第一处——单一事实源被破坏 |
| viewer-cardskin.js:22 `.nbrick` | 16px 硬编码 | 不走 token；且 ref dagNode 是 **15px**，16 无出处 |
| viewer-hero.js:48 hero 子卡 | 14px 硬编码 | 无出处，应归 md 档 |
| viewer-hero.js:51 `.bpv-hero-dot` | 3px | ref 的状态点是 50% 圆点（dagNodeDot :1243） |
| viewer-cardbuttons.js:15 | 7px | 应 8px（iconButton） |

### P2-G 同心圆角缺失（内层 ≠ 外层 − 边框）

cardskin 的 `.bhead 15px 15px 0 0` / `.bfoot 0 0 15px 15px` 是按「外 16 − 边 1」心算的（公式对），但：① 外框已决定改 15 后这两个要跟着变 14；② `.o-ask/.o-stop` 是 **1.5px** 边（canvas:224-226），内层应是 13.5；③ 公式散落在一个字符串里、没有 token，下次改外框还得再心算一遍。

---

## 3. 参考系取证：dsh-agent-teams 的相关设计（file:line）

### 3.1 半径尺度（ref:src/client/ThemeTokens.module.css:83-87）

```css
--at-radius-card: 18px;  /* 浮层大面板 */
--at-radius-md:   12px;  /* 子卡/列表行 */
--at-radius-sm:   10px;  /* 输入/小件 */
--at-radius-pill: 999px; /* pill 章 */
```

### 3.2 DAG 小卡 = 15px，不是 18（ref:src/client/ActivityPanel.module.css:1090-1108）

```css
.dagNode {
  border: 1.5px solid var(--at-border-glass);
  border-radius: 15px;            /* ← 画布小卡专用档 */
  background: var(--at-surface-strong);
  box-shadow: var(--at-shadow-sm);
  transition: …, transform 150ms var(--at-ease);
}
```

**要点：ref 的画布节点卡和浮层面板是两个档**（15 vs 18）。我们 cardskin 的 16px 两头不靠。

### 3.3 状态色条 = 内嵌细条，永不碰圆角（ref:ActivityPanel.module.css:1114-1142）

```css
.team[data-workspace-team] .dagNode::before {
  content: ''; position: absolute;
  left: 0; top: 10px; bottom: 10px;   /* 上下各让 10px */
  width: 3.5px;
  border-radius: 0 4px 4px 0;         /* 只有右侧两角圆 */
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 42%, transparent);
}
.dagNode[data-state='running']::before  { background: var(--dsw-alias-state-business-primary); }
.dagNode[data-state='completed']::before { background: var(--dsw-alias-state-success-primary); }
…blocked/claimed/stalled→warn，failed→error（:1126-1142）
```

这是 ref 的**核心手法**：色条上下缩进 + 只圆外侧两角 → 与任何圆角外框零冲突，也不需要 overflow。showcase.png 里所有 DAG 卡的左色条都是这个形态。

### 3.4 hover / 选中（ref:ActivityPanel.module.css:1172-1182）

```css
.dagNode:hover { border-color: var(--dsw-alias-state-business-primary);
  box-shadow: var(--at-shadow-hover); transform: translateY(-2px); }
.dagNode[data-selected='true'] { border-color: …; 
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent), var(--at-shadow-hover); }
```

我们 dagpolish 的 translateY(-2px) 已对（:8-9 头注），daglook 的 hover 边色已对（:20）。

### 3.5 其他档位锚点

| ref 类 | 值 | file:line |
|---|---|---|
| `.panel` 浮层 | 18px + 1px glass 边 + blur(20px) saturate(1.08) + 大阴影 | ActivityPanel.module.css:90-108 |
| `.panelHead` | sticky 底 + border-bottom subtle（头部不再单独圆角——靠父 overflow:hidden） | :128-139 |
| `.iconButton` | 28×28，**8px**，透明底，hover surface-strong | :168-186 |
| `.dagNodeId` | **6px** chip，accent-soft 底，mono | :1228-1237 |
| `.dagNodeDot` | 6px，**50%** 圆点 | :1239-1245 |
| `.dagStatusPill` | 999 pill + tone 色 | :1294-1318 |
| `.dagNodeFoot` | 顶部分隔线 `color-mix(--at-border-subtle 70%)` | :1342-1350 |
| 状态边色 | completed→pill-success-border / running→accent-border / blocked→border-subtle / failed→pill-error-border | :1192-1206 |

### 3.6 ref 的一个可借用结构事实

`.panel` 用 `overflow:hidden`（:97）让 panelHead 不用自己圆角——**只有当容器内没有需要探出头的子件时才能这么干**。我们的 `.bpv-inbox` 满足这个条件（自包含），`.nbrick` 不满足（xtag/nsubs/外晕要出界）——这决定了 §4 两处不同的处理。

---

## 4. 统一圆角系统设计（蓝图砖卡体系）

### 4-A 半径尺度（唯一事实源 = viewer.html token 块）

新增一档 `--at-radius-node`，全部消费点改用 token 派生，杜绝再出现 16/14/7：

| token | 值 | 消费点 | 出处 |
|---|---|---|---|
| `--at-radius-card` | **18px** | 浮层面板：`.bpv-card`、dialog、`.bpv-switcher`、`.bpv-inbox`、hero 主卡 | ref ThemeTokens:84 |
| `--at-radius-node` | **15px**（新增） | 画布砖：`.nbrick/.ngbrick` 及内部同心圆角 | ref dagNode :1100 |
| `--at-radius-md` | 12px | 子卡/列表行/hero 子卡 | ref ThemeTokens:85 |
| `--at-radius-sm` | 10px | 输入框、extnode 面板等 | ref ThemeTokens:86 |
| `--at-radius-btn` | **8px** | node-* 图标钮、addplus ＋钮、inboxtalk 控件 | ref iconButton :176 |
| `--at-radius-chip` | **6px** | `.btype` 型号签、小 chip | ref dagNodeId :1230 |
| `--at-radius-pill` | 999px | 状态 pill、`.xtag`、legend | ref ThemeTokens:87 |
| 圆点 | 50% | `.bpv-hero-dot`、`.bpv-inbox-mark` | ref dagNodeDot :1243 |

**同心圆角公式（写进注释，别再次心算）**：内层 = 外层 − 边框宽。砖 15px/1px 边 → 内层 14px；o-ask/o-stop 1.5px 边 → 13.5px（可用 `calc(var(--at-radius-node) - 1.5px)` 单独覆盖这两态，0.5px 视觉可忽略，也可统一 14）。

### 4-B 砖内部件同心圆角方案（推荐，CSS-only，不动 DOM）

原则（照搬 ref §3.3 的意图）：**任何贴到砖外缘的零件，自带与外框同心的圆角；容器继续不裁剪**。逐零件：

```css
/* ① 砖体与首尾件（cardskin 现有两条的 token 化修正） */
:where(#stage) .nbrick, :where(#stage) .ngbrick { border-radius: var(--at-radius-node, 15px); }
:where(#stage) .nbrick > .bhead, :where(#stage) .ngbrick > .bhead {
  border-radius: calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px) 0 0; }
:where(#stage) .nbrick > .bfoot {
  border-radius: 0 0 calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px); }

/* ② 左脊 .rail：只有『最后一条带且无 bfoot』时它的左下角才贴砖角 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .band:last-child > .rail {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px); }
/* 带直接在 bhead 下（first-of-type）时 rail 左上角是内角（bhead 有底边线隔开），不圆 */

/* ③ 左脊 .node-status-mark：三段都要补 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .bhead + .band > .node-status-mark::before {
  border-top-left-radius: calc(var(--at-radius-node, 15px) - 1px); }   /* 上延盖 bhead 到砖左上角 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .band:has(+.bfoot, +.nsubs+.bfoot) > .node-status-mark::after {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px); } /* 下延进 bfoot 到砖左下角 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .band:last-child > .node-status-mark {
  border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px); } /* 无 bfoot 时本体兜底 */

/* ④ 右柄 .nknot：满高贴右缘，圆右侧两角 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .nknot {
  border-radius: 0 calc(var(--at-radius-node, 15px) - 1px) calc(var(--at-radius-node, 15px) - 1px) 0; }

/* ⑤ 角标 .xtag：出砖外，改 pill（ref pill 章语义），位置不动 */
body .bpc :is(#stage, .bpc-stage) .nbrick > .xtag {
  border-radius: var(--at-radius-pill, 999px); padding: 0 7px; }
```

要点：②③ 的特异度必须带 `body .bpc` 前缀（cardskin v2 头注已实测：裸 `:where(#stage)` 会被 canvas @scope proximity 反杀）；`.bhead` 自身的左上圆角（①）与 `::before` 的（③）是同心重叠的两个面，谁在上都圆。

### 4-C 备选（更贴近 ref 视觉）：色条内嵌化

如果想要 showcase.png 那种「细色条」观感，把脊从『满带高色块』改成『内嵌条』：

```css
body .bpc :is(#stage,.bpc-stage) .nbrick > .band > .rail {
  width: 4px; flex-basis: 4px; margin: 6px 0 6px 6px; border-radius: 4px; color: transparent; }
```

代价：丢掉 rail 里的字形（`?`/`!`/`P`/ld-wave 三格波）——ref 的做法是状态字形挪到右上 pill（dagStatusPill :1294）。这属于**视觉改设计**，建议先按 4-B 修齐圆角，要不要内嵌化单独提一版给用户看对比。node-status-mark 因 ::before/::after 结构无法等效内嵌，故 4-B 是唯一全兼容路径。

### 4-D 浮层面板（收件箱等）：可以而且应该 overflow:hidden

`.bpv-inbox` 自包含（无探出子件）→ 按 ref `.panel` 形态（:90-108）整体换：

```css
.bpv-inbox { border: 1px solid var(--at-border-glass, #2a2d33);
  border-radius: var(--at-radius-card, 18px); overflow: hidden;
  background: var(--at-surface-card, rgba(27,29,33,.82)); box-shadow: var(--at-shadow-card, 0 12px 30px -12px rgba(0,0,0,.4)); }
.bpv-inbox-head { background: var(--at-surface-sticky, rgba(27,29,33,.86));
  border-bottom: 1px solid var(--at-border-subtle, #2a2d33); }      /* ref .panelHead :128-139 */
.bpv-inbox-row:hover { background: var(--at-surface-strong, rgba(27,29,33,.92)); } /* ref iconButton hover :183-186 */
.bpv-inbox-mark { width: 6px; height: 6px; border-radius: 50%; }    /* ref dagNodeDot :1239-1245 */
.bpv-inboxtalk textarea, .bpv-inboxtalk button { border-radius: var(--at-radius-sm, 10px); }
```

overflow:hidden 后 head/rows 不用各自圆角——这正是 ref §3.6 的结构红利。

### 4-E 参考→落地 映射总表

| ref（file:line） | 值/手法 | 我们的落点 | 动作 |
|---|---|---|---|
| ThemeTokens:84 `--at-radius-card:18` | 18px | viewer.html:183（15→18），glass.js:21 删除重复定义 | 改+删 |
| ThemeTokens:85/86/87 | 12/10/999 | viewer.html:183 已有，保留 | 无 |
| dagNode :1100 | 画布卡 **15px** | 新 token `--at-radius-node:15px`；cardskin `.nbrick` 16→var | 改 |
| dagNode :1099 | 1.5px glass 边 | 砖边宽维持 canvas 现状（1/1.5 分态），不改 | 无 |
| dagNode :1101 | surface-strong 底 | daglook.js:20 已是 | 无 |
| dagNode :1102 | shadow-sm | cardskin ::before 用 shadow-card——**降一档**到 shadow-sm 更贴 ref（小卡不配大影） | 建议改 |
| dagNode::before :1115-1124 | 内嵌色条 3.5px / `0 4px 4px 0` | 4-B 同心圆角（等价解）/ 4-C 内嵌化（同形解，改视觉） | 4-B 先行 |
| hover :1172-1177 | translateY(-2px)+shadow-hover+边色 | dagpolish/daglook 已是 | 无 |
| selected :1179-1182 | 3px 16% 外环 | canvas `.sel` 是 1.5px outline（canvas:285）——可选对齐，低优先 | 可选 |
| 状态边色 :1192-1206 | pill-success/accent-border/subtle/pill-error | canvas o-* 边色 + cardskin 环已在；色系一致即可 | 无 |
| iconButton :176 | **8px** | cardbuttons.js:15（7→8）、addplus（7→8） | 改 |
| dagNodeId :1230 | **6px** chip | `.bhead .btype`（canvas:88-89 方角）→ 6px | 改 |
| dagStatusPill :1297 | 999 pill | dagpolish pill 已是 | 无 |
| dagNodeDot :1243 | 50% 圆点 | hero.js:51 hero-dot（3px→50%）、inbox.js:255 mark（9px 方块→6px 50%） | 改 |
| dagNodeFoot :1348 | 分隔线 subtle 70% | `.bfoot` 顶线已有（canvas:110-111），色值可在深色下校验 | 低优先 |
| panel :90-108 / panelHead :128-139 | 18px+overflow:hidden+sticky 头 | inbox 面板（§4-D）、`#empty` 已是 18（glass 纠后） | 改 inbox |

---

## 5. 可执行补丁清单（文件 → 选择器 → 值 → 为什么）

> 全部限定 viewer 侧；canvas 包本体只读不动（架构红线）。以下按建议落笔顺序排列。

### ① viewer.html（token 单一事实源）

- :183 `:root` 块：`--at-radius-card: 15px` → **`--at-radius-card: 18px; --at-radius-node: 15px; --at-radius-btn: 8px; --at-radius-chip: 6px;`**。
  为什么：15 本来就是 v25 的近似值，glass.js 后来纠 18——把正解写回源头，消掉「两处定义一个 token」。新增 node/btn/chip 三档，给 ②③④ 用。

### ② assets/viewer-glass.js（删重复定义）

- :20-21 删 `/* 既有 token 值漂移纠 1 处… */ --at-radius-card: 18px;` 三行（注释+定义）。
  为什么：①之后这里再写就是双事实源；glass 只保留它独有的 4 个补 token（surface-hero/border-focus/shadow-hover/shadow-hero）。

### ③ assets/viewer-cardskin.js（砖几何唯一属主，升 v3）

- `.nbrick/.ngbrick` 的 `border-radius: 16px` → `border-radius: var(--at-radius-node, 15px)`。
- `.bhead 15px 15px 0 0` / `.bfoot 0 0 15px 15px` → 用 `calc(var(--at-radius-node, 15px) - 1px)`（公式见 §4-A；o-ask/o-stop 可追加 13.5px 覆盖，低优先）。
- 新增 §4-B ②③④⑤ 五条：`body .bpc :is(#stage,.bpc-stage)` 前缀的 rail/status-mark±伪元素/nknot/xtag 圆角（选择器与值照抄 §4-B 代码块）。
- `::before` 卡影：`var(--at-shadow-card)` → `var(--at-shadow-sm, var(--at-shadow-card))`（ref dagNode :1102 用 shadow-sm；hover 继续 shadow-hover）。
- 头注纪律更新：把「无 overflow:hidden」改写为「**容器不裁剪，贴角零件自带同心圆角**——xtag/nsubs/外晕要出砖外」。

### ④ assets/viewer-cardbuttons.js（按钮归系统档）

- :15 主选择器块 `border-radius:7px` → **`border-radius: var(--at-radius-btn, 8px)`**（两处：基础块 + 若有 addplus 段同理 6/7→8）。
  为什么：ref iconButton :176 = 8px；7px 是 t140 时代的拍脑袋值。

### ⑤ assets/viewer-inbox.js + viewer-inboxtalk.js（面板换 ref .panel 形态）

- inbox.js:241-243 `.bpv-inbox` → §4-D 第一段（18px + overflow:hidden + surface-card + shadow-card + glass 边）。
- inbox.js:244-245 `.bpv-inbox-head` → 加 sticky 底 + subtle 底边（§4-D）。
- inbox.js:253 `.bpv-inbox-row:hover` → surface-strong（ref iconButton hover :184）。
- inbox.js:255-256 `.bpv-inbox-mark` → 6px / 50%（ref dagNodeDot :1239-1245；现在 9px 方点）。
- inboxtalk.js:39/41 → `border-radius: var(--at-radius-sm, 10px)`（8→10 归档）。
  为什么：这块面板是截图里唯一的「纯方角件」，且自包含可 overflow:hidden，一步到位。

### ⑥ assets/viewer-hero.js（清硬编码）

- :48 子卡 `border-radius:14px` → `var(--at-radius-md, 12px)`（ref md 档）。
- :51 `.bpv-hero-dot` `border-radius:3px` → `50%`（ref dagNodeDot）。
- :65 toggle 10px → `var(--at-radius-sm, 10px)`（值不变，走 token）。

### ⑦（可选，低优先）

- `.bhead .btype`（canvas:88-89 方角型号签）：cardskin 里补 `border-radius: var(--at-radius-chip, 6px)`（ref dagNodeId :1230）。
- `.sel` 选中环对齐 ref :1179-1182（3px 16% 外环）：先不动，canvas 结构件，单独评估。
- 4-C 色条内嵌化：视觉改版，先出对比图再定。

### 层叠关系收敛建议（治「多层叠的太乱」）

现状 6 层都能碰砖：canvasskin(--skin-* 纸面) → hero → glass(token+玻璃) → cardskin(砖几何) → daglook(砖底/hover) → wirestate(线) → cardbuttons(钮) → dagpolish(pill/lift)。收敛到**三块职责**，不必合并文件，但要把纪律写死：

1. **token 层**：viewer.html 定义全部 `--at-*`；glass.js 只补它独有的 4 个；任何模块**禁止重定义已有 token**（glass :21 这种纠偏以后直接改 viewer.html）。
2. **砖几何层**：cardskin 一家管 `.nbrick` 的 radius/阴影/环/内部件圆角；daglook 只保留 surface 底与 hover 边（不写任何 radius）；其余模块**禁止写 `.nbrick` 的 border-radius**。
3. **零件层**：cardbuttons（钮）、dagpolish（pill/lift）、inbox（面板）各管各的类，半径一律 `var(--at-radius-*)`，**禁止字面量**。

把这三条写进各文件头注（现在头注本来就记纪律，加一行成本为零）。

---

## 6. 验证方案（只读任务，未执行；供执行方照做）

1. 起 DSH 开 viewer，截图同机位对照 docs/card-ui-20261222.png：逐张卡看左上/左下/右上/右下角——色脊、nknot、bhead/bfoot 背景不再出圆角轮廓。
2. 状态全覆盖：idle/run/wait/ask/stop/done/dead 七态各一张（重点 o-ask/o-stop 的 1.5px 边与 3px 外晕不被裁、外晕不被色块压）。
3. 结构变体：无 bfoot 的砖（截图这批）、有 bfoot 的砖、`.haskn` 带 nknot 的砖、多 band 的砖、`.nblueprint` 根砖（它有 `.node-root-spine` 另一条脊，canvas:3-13——若 root 砖也入镜，同样要补同心圆角，列 P2）。
4. `.xtag` 仍探出砖顶（top:-9）且不被裁；`.nsubs` 子带正常下垂。
5. 深浅双主题各过一遍（--at-* 深浅两套 + canvasskin 深色 --skin-*）。
6. headless 快检（环境有 playwright）：`getComputedStyle` 抽 `.nbrick`/`.rail`/`.node-status-mark::before`/`.nknot` 的四个角半径，断言 = 14/14/0/0 等预期矩阵，比人眼快。

---

## 附：本次取证的关键文件

- 基线：`…\@wbohui123\blueprint-canvas\client.js:1281`（内嵌 canvas.css）、`节点身份.css:188-197, 301-320, 945-971`
- 现场：viewer.html:133-316；assets/viewer-{canvasskin,hero,glass,cardskin,daglook,wirestate,cardbuttons,dagpolish,inbox,inboxtalk}.js
- 参考：ref/src/client/ThemeTokens.module.css:83-87；ref/src/client/ActivityPanel.module.css:90-108, 128-139, 168-186, 1090-1350；ref/assets/readme/showcase.png