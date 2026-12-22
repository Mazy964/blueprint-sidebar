# P9·F 卡片按钮换肤机械验证（p10-cardbuttons-verify，t146）

- 执行：t146 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p10-cardbuttons，分支 p10/cardbuttons，尖 77ab5cb（t143 review）；master / merge-base = 4dded71 v41。
- 范围：机械验证（不改代码）——node --check、viewer v41 两段内联编译、文件所有权、设计 §5 验收判据 F1–F5 的机械可验面（静态对位 + 独立 VM 捕获生成 CSS 逐规则断言）、资源纪律 grep。真机 Chrome computed/截图/悬浮/focus 视觉盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p10/cardbuttons，仅 docs 新增）；未改源码、未起服务、未触碰真实画布。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-cardbuttons.js（30 行 / 6055 B / blob 17154cf…）×2 exit 0；viewer.html 两段内联（inline#1 行338起 5478 字符；inline#2 行435起 68460 字符）node --check exit 0（OK:2，合计 73938 字符）；git diff --check exit 0。
- 所有权：master...HEAD（报告前）= A assets/viewer-cardbuttons.js (30/0)、A docs/p10-cardbuttons-design.md (78/0)、A docs/p10-cardbuttons-review.md (40/0)；viewer.html / index.js / client.js / package.json 零 diff；viewer.html:129 挂载行（v41 既有）原样；assets 仅此新文件；1 hunk（新文件 30 行）；worktree clean。
- 独立 VM 断言 138 项 exit0：捕获 style#bpv-cardbuttons-style.textContent（4241 字符 / 31 行），花括号 15/15，解析得 **15 条规则逐条 exact**：基规则覆盖 5 个 node-* 钮（22×22、radius7、surface-strong/border-glass、grid 居中、appearance:none）、toggle 24、icon 14、disabled .4、通用 hover、delete/mark/toggle 语义 hover、active scale(.96)、disabled hover 复位、mark.is-on 黄、is-marked-red 红、focus-visible 3px 环、.bhead 24、addplus 两 ＋ 22/radius7；无 !important、无 #bpv-empty-add 命中；幂等/预置/head fallback。
- 判据 F1–F5 静态面 PASS（§3）；资源纪律禁型全 0（含 !important、无任何 JS 监听/点击逻辑）；纯 CSS 注入。
- reader/writer 真机 Chrome harness 的 computed 值归 t140 自验 & t143 review；本轮只做机械静态，不重复声称 computed 实测。
- findings：无阻断。非阻断（继承 t143 review §4）：① .bhead 20→24（+4px）可能影响 canvas 排台树线锚/相邻砖 4px（真 canvas 盲验）；② #bpv-empty-add 大 CTA 故意不动合理。另机械观察：viewer.html v41 内未找到 --at-border-focus / --mark-edge/rail/ink 的静态定义，模块都带 var() 回退值，故仍有效（token 若由宿主/其它模块补则更佳；真 computed 留盲验）。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check assets/viewer-cardbuttons.js（30 行，6055 B，blob 17154cfae497193f9906fde75aa20b32e586fd60） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 338 起 5478 字符）exit 0；inline#2（行 435 起 68460 字符）exit 0；OK:2 |
| git diff --check master...HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| viewer.html:129 挂载行 | `<script defer src="/blueprint-view/assets/viewer-cardbuttons.js" onerror="/* P9 模块未合并：静默 */"></script>`（v41 既有；viewer 零 diff） |
| assets diff | 1 hunk（@@ -0,0 +1,30 @@ 新文件） |

`git diff --name-status / --numstat master...HEAD`：

    A    assets/viewer-cardbuttons.js        30/0
    A    docs/p10-cardbuttons-design.md      78/0
    A    docs/p10-cardbuttons-review.md      40/0

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-cardbuttons.js。
- `git diff --name-only master...HEAD -- viewer.html index.js client.js package.json` → 空。

## 2. 生成 CSS 逐规则复核（独立 VM，138 断言 exit0）

- 方法：`new Function('window','document','console', code)` + 最小 document 桩 → 捕获 style#bpv-cardbuttons-style.textContent（4241 字符，31 行，15 组花括号、解析 15 条 rule）；剥 CSS 注释后按 selector/body 逐条断言。
- 模块 VM：window 仅新增 BpvCardButtons {version:1}；创建 style 恰 1 个（id bpv-cardbuttons-style）→ head 1、documentElement 0。

| # | 选择器（要点） | 关键声明（断言逐项） |
|---|---|---|
| 1 | `body .bpc :is(#stage, .bpc-stage) .nbrick :is(button.node-toggle, button.node-mark, button.node-delete, button.node-switch, button.node-attach-independent)` | box-sizing:border-box; display:grid; place-items:center; flex:none; width/height/min/max 22px; margin:0; padding:0; border:1px solid var(--at-border-glass, rgba(160,170,190,.22)); border-radius:7px; background:var(--at-surface-strong, transparent); appearance:none; -webkit-appearance:none; transition… |
| 2 | … .nbrick button.node-toggle | width/height/min-width/min-height/max-width/max-height 24px |
| 3 | … :is(5 button) svg.node-icon | display:block; width/height 14px; max-width/height none; margin/padding 0; flex:none; pointer-events:none |
| 4 | … :is(:disabled, [aria-disabled="true"]) | opacity:.4; cursor:default |
| 5 | … :hover | background:var(--at-accent-soft, rgba(76,110,245,.10)); border-color:var(--at-accent-border, rgba(76,110,245,.26)) |
| 6 | … button.node-delete:hover | border-color + color = var(--dsw-alias-state-error-primary, #ff8787) |
| 7 | … button.node-mark:not(.is-on):hover | border-color + color = var(--dsw-alias-state-warn-primary, #ffc078) |
| 8 | … button.node-toggle:hover | border-color + color = var(--dsw-alias-state-business-primary, #4c6ef5) |
| 9 | … :active | background:var(--at-accent-soft-hover, rgba(76,110,245,.17)); transform:scale(.96) |
| 10 | … :is(:disabled, [aria-disabled="true"]):hover | background surface-strong / border-glass / label-secondary; transform:none（禁用不亮） |
| 11 | … .node-actions button.node-mark.is-on (+ :hover) | border var(--mark-edge,#B98A00); background var(--mark-rail,#FFC61A); color var(--mark-ink,#2B1F00) |
| 12 | … .is-marked.is-marked-red .node-actions button.node-mark.is-on (+ :hover) | #B32620 / #F2524B / #310704 |
| 13 | … :focus-visible | outline:none; box-shadow:0 0 0 3px var(--at-border-focus, rgba(76,110,245,.48)) |
| 14 | … .nbrick > .bhead | height:24px |
| 15 | `body .bpc .bpv-card-add, body .bpc #bpv-root-add` | box-sizing:border-box; width:22px; height:22px; border-radius:7px |

- 顺序断言：基 hover(#5) < delete(#6) < mark(#7) < toggle(#8) < disabled:hover 复位(#10)（同特异度靠源码序、disabled 最后赢）；mark.is-on #11/#12 更特异。
- 全 CSS：!important 0；不含 bpv-empty-add（#1）；无 @media；base selector 包含 #stage ID（高特异度）。
- 幂等/守卫 VM：重复 run → 同 BpvCardButtons 对象、不二次 createElement；删 BpvCardButtons 再 run → style id 查重不新建；预置同 id style → createElement 0 次且 'PRE' 不动；document.head=null → append 到 documentElement；均可。

## 3. 设计验收判据 F1–F5（预注册）机械面逐条

| # | 判据 | 机械证据 | 判定 |
|---|---|---|---|
| F1 | 5 个按钮非浏览器默认 | 基规则 #1 覆盖 5 个 node-* 选择器：appearance:none、border-radius:7px、border:1px solid var(--at-border-glass)、background:var(--at-surface-strong)；高特异度选择器含 #stage | PASS（静态；computed 留盲验） |
| F2 | 尺寸/图标 | #1 22×22 全部 min/max 22；#2 toggle 24×24；#3 svg.node-icon 14×14、display:block、pointer-events:none、#1 按钮 display:grid/place-items:center | PASS（静态） |
| F3 | 语义 hover | #6 delete→error #ff8787；#7 mark 未标记→warn #ffc078；#8 toggle→business #4c6ef5；#5 通用 hover accent-soft/border；#11/#12 已标记黄/红保留，优先于 mark hover | PASS（静态） |
| F4 | focus / disabled | #13 focus-visible outline:none + box-shadow 0 0 0 3px var(--at-border-focus,#4c6ef599); #4 disabled/aria-disabled opacity:.4；#10 disabled hover 复位不亮 | PASS（静态） |
| F5 | 不改行为/无回归 | 模块零 addEventListener/onclick/JS 点击逻辑，只有 createElement(style)+textContent+append；diff 仅 +assets/viewer-cardbuttons.js（+docs）；viewer.html / viewer-addplus.js 等零 diff；addplus 只经 CSS 覆盖两 ＋（22/7），#bpv-empty-add 未动；幂等。 | PASS（静态+VM；交互/视觉留盲验） |

## 4. 资源纪律 grep（assets/viewer-cardbuttons.js）

| 模式 | 结果 |
|---|---|
| setInterval / setTimeout / EventSource / WebSocket / MutationObserver / IntersectionObserver | 0（全部） |
| innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( | 0（全部） |
| fetch( / XMLHttpRequest / sendBeacon / requestAnimationFrame / addEventListener | 0（全部） |
| localStorage / matchMedia / getComputedStyle / !important / onclick | 0（全部） |
| document.createElement / document.getElementById / tag.textContent = CSS / appendChild | 1 / 1 / 1 / 1 |
| console.warn | 1（catch 内） |

- 全程无 !important、无事件监听、无 DOM 文字；只有 1 个静态 style 元素；纯 CSS 注入。

## 5. 上游 / viewer 抽样（只读）

- viewer.html v41：有 --at-border-glass、--at-surface-strong、--at-accent-soft、--at-accent-border、--at-accent-soft-hover、--dsw-alias-state-error-primary/warn/business-primary、--dsw-alias-label-secondary；**--at-border-focus 与 --mark-edge/rail/ink 未在 viewer.html 内找到**——模块给的回退值（rgba/#hex）在 var() 里齐备，不破样式（token 来源若在宿主 CSS，按实际计算；留盲验）。
- 上游 canvas client.js：node-toggle/node-mark/node-delete/node-switch/node-attach-independent 与 svg class="node-icon" 均存在（抽样计数>0）。

## 6. 边界 / 未验项

- 未做（依赖真实浏览器/canvas）：Chrome computed border-radius/background/border/尺寸、.node-icon 14 居中、force hover 三色、focus-visible 环、disabled/aria-disabled opacity、:active transform、.bhead 24 后的排台树线锚/相邻砖是否 4px 错位、真实点击行为回归。t140 的 Chrome harness 与 t143 review 报告过 computed，本轮未独立重跑，不声称实机。
- 非阻断（t143 review §4）：.bhead 20→24（+4px）可能造成线锚/相邻砖微错位（需真 canvas 验）；#bpv-empty-add 大 CTA 未动（有意）。
- 本轮未改源码；未起 viewer、未触碰真实项目/主题。
- 结论依据：t143 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 7. 判定

**PASS —— p10/cardbuttons（对象尖 77ab5cb）机械面全过：node --check module exit0 ×2；viewer v41 内联 2 段 OK:2；所有权仅 +viewer-cardbuttons.js(30) + docs；生成 CSS 15 条规则逐条精确对位（5 钮/尺寸/语义 hover/focus/disabled/mark 黄红/bhead 24/addplus 22）且 !important 0；F1–F5 静态/VM 138 断言 exit0；资源纪律禁型全 0。可进合并流程；真机视觉/交互盲验留部署后。**
