# P9·G DAG 风剩余对齐机械验证（p10-dagpolish-verify，t147）

- 执行：t147（writer-ds2，2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p10-dagpolish（分支 p10/dagpolish，尖=41eeb30，基线 4dded71=v41）。
- 范围：**机械验证（不改代码）**——node --check / 内联编译 / 文件所有权 / 资源纪律 grep / 设计判据 G1–G5 的机械面；独立静态断言 48/48 PASS；复跑 t141 writer 的 vm+DOM stub 冒烟（dagpolish-smoke.cjs，54 assertions PASS）；headless Chrome computed harness（viewer style + canvas CSS + daglook/cardskin + module + 自造 band/hero grid）；CDP force :hover 验 G4。部署后真机 UI/360/折叠/真实拖拽盲验留验证轮。
- 证据脚本（%TEMP%，未入库）：p10dagpolish-verify-static.js（本轮独立写）· dagpolish-smoke.cjs（writer，重跑）· p10dagpolish-harness*.js/mjs（本轮 Chrome/CDP harness）· p3guide-extract-inline.js · p3guide-grep.js。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- `node --check assets/viewer-dagpolish.js` ×2 exit 0；viewer.html 内联 2 块（5478 / 68460 字符）×2 exit 0（OK:2）。
- 文件所有权：4dded71..41eeb30 = **A 3 档 + 本报告**（assets/viewer-dagpolish.js 130 行 / docs/p10-dagpolish-design.md 381 / docs/p10-dagpolish-review.md 34 / 本档）；**viewer.html / index.js / client.js diff 0 行**；viewer.html:130 挂载点 v41 既有；工作树 clean。
- CSS 体 3654 字符 = 设计三块（§3.1 A / §3.2 B / §3.3 C，1365 / 1657 / 628）原样串接（含注释逐字）；`style#bpv-dagpolish-style`.textContent 与之**完全相等**；括号配平；无 `!important`、无 `.bpc-stage`、无 `::after`、无 `content` 属性、无 `3.5px`、无 `--skin-`/`--at-canvas`/`#wires`/`.bpc::before`；未重新定义任何 `--at-*`/`--st-*`。
- 资源纪律（剥注释后 116 行 / 5944 字符）：fetch/XMLHttpRequest/EventSource/WebSocket/sendBeacon、setInterval/setTimeout/rAF/requestIdleCallback、MutationObserver/IntersectionObserver/ResizeObserver、localStorage/sessionStorage/indexedDB、innerHTML/insertAdjacentHTML/document.write、eval/new Function、addEventListener、BpvHost **全部 0**；createElement 4、createTextNode 1、textContent 1（只写 style）。
- Chrome computed（自造 6 条 `.band.s-* .node-tree-status` + `#bpv-hero-grid`，含 viewer style/canvas CSS/daglook/cardskin）：六种 band 的 pill 均 borderRadius=999px、borderWidth 1px、paddingLeft 7px、fontSize 10px、lineHeight 16px；tone 色各自从 --at-pill-*/--dsw-alias-state-* 来（s-done 绿、s-run 蓝、s-ask/s-wait 琥珀、s-stop 红、s-idle muted）；legend 插 #bpv-hero-grid（3 pill 文本/ tone / title 对），grid-column='1 / -1'、pointer-events none、dot 6×6 50% #14A177、heroRefresh 调用 1 次；删 grid 再 ensureLegend → `.bpc` 下 is-floating。
- CDP force :hover：常态 transform none、transitionDuration 0.15s；hover → matrix(1,0,0,1,0,-2)，border 变 accent（daglook 既有 hover 在）；加 `.bpv-drag-lift` → transform none；去 class 回 -2（中途 -1.98）；ngbrick hover none；prefers-reduced-motion → transform none、transition none；offsetTop/Left 前后不变。
- **无 blocker/中/高/低 finding**（t144 review PASS 无 findings）。残留盲验项（真机 360、hero 折叠、真实拖拽、dark 截图）见 §5.4。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-dagpolish.js（7459 B，130 行，sha256 4F7573E8…4BDF） ×2 | exit 0 ×2 |
| viewer.html 内联抽取 ×2 | 第 1 块 5478 字符、第 2 块 68460 字符，node --check exit 0 ×2（OK:2） |
| 模块结构 | `'use strict'` IIFE :12-13；window/doc 门 :14；BpvDagPolish 幂等 :15；CSS :17-87；放图例 :89-116；try :118-129；导出 API :119 |

挂载点实读（viewer.html:130，v41 既有行）：`<script defer src="/blueprint-view/assets/viewer-dagpolish.js" onerror="/* P9 模块未合并：静默 */"></script>`。

## 2. 文件所有权

`git diff --name-status 4dded71..41eeb30`（merge-base=4dded71=v41）：

```
A  assets/viewer-dagpolish.js      (130 行)
A  docs/p10-dagpolish-design.md    (381 行)
A  docs/p10-dagpolish-review.md    (34 行)
```

- `git diff --numstat 4dded71..HEAD`：130/0、381/0、34/0 —— 纯新增；本轮再 + docs/p10-dagpolish-verify.md（本档）。
- `git diff 4dded71..HEAD -- viewer.html index.js client.js | Measure-Object -Line` → **0 行**：**零共享改动**。
- 工作树 clean；本验证只新增本报告，不改任何代码；未新增依赖/构建产物。

## 3. 资源纪律（剥注释后 116 行，代码级 grep）

| 类别 | 计数 | 备注 |
|---|---|---|
| fetch / XMLHttpRequest / EventSource / WebSocket / sendBeacon | 0 | 无网络 |
| setInterval / setTimeout / requestAnimationFrame / requestIdleCallback | 0 | 无定时器 |
| MutationObserver / IntersectionObserver / ResizeObserver | 0 | 无 observer |
| addEventListener | 0 | 无监听 |
| BpvHost 读取 | 0 | 静态只读 DOM；不碰宿主数据 |
| localStorage / sessionStorage / indexedDB | 0 | 无存储 |
| innerHTML / insertAdjacentHTML / document.write | 0 | createElement/createTextNode/textContent |
| eval / new Function | 0 | — |
| createElement / createTextNode / textContent | 4 / 1 / 1 | style、legend div、3×span、3×i 等；textContent 只写 style |

剥离方法：逐字符状态机去掉 /* */ 与 // 注释（保留字符串）后计数（%TEMP%\p3guide-grep.js）。头注释自述命中不计。

## 4. 设计判据 G1–G5 逐条（机械面）

判据原文 = docs/p10-dagpolish-design.md:264-276（预注册冻结，未改口径）。行号 = assets/viewer-dagpolish.js。

| # | 判据 | 机械面证据 | 机械判定 |
|---|---|---|---|
| G1 | 状态 pill | CSS 有 `body .bpc #stage .band .node-tree-status` 基础皮（inline-flex、padding 0 7px、border 1px var(--at-pill-muted-border)、radius var(--at-radius-pill,999px)、bg --at-pill-muted-bg、color label-secondary、font-size 10、line-height 16）与 5 组 tone 规则（s-done/s-run/s-ask+s-wait/s-stop；idle/dead 无规则落 muted）。Chrome 六态实测：全部 radius 999px、borderTopWidth 1px、paddingLeft 7px、fontSize 10px、lineHeight 16px；s-done=rgb(105,219,124)、s-run=rgb(76,110,245)、s-ask/s-wait=rgb(233,161,0)、s-stop=rgb(214,69,53)、s-idle=rgb(98,98,98)（来自注入的 dsw 令牌/回退）；文本未被改（CSS 无 content 属性；只 st.textContent=CSS）。无 `.nbrick::after` 新规则 | ✓ |
| G2 | 左语义条不改 | CSS 去注释后无 `.rail` / `node-status-mark` 选择器、无 `3.5px`、无 `::after`、无 `content` 属性；不定义 `--st-*` 变量（只 var 消费）；无 `.bpc-stage`。实现不碰 `.rail`/选定/卡影，只添 .node-tree-status 皮与 legend/hover | ✓ 静态面（computed rail 留盲验） |
| G3 | legend | Chrome：`#bpv-dag-legend` 是 `#bpv-hero-grid` 直接子；count 3；texts `已完成, 执行中, 等待依赖`；tones `done, run, wait`；titles `已完成（交了）, 执行中（在做）, 等待依赖（等节点）`；role=note，aria-label=节点状态色图例；gridColumn=`1 / -1`、pointerEvents=none；dot 6px×6px / borderRadius 50% / bg=rgb(20,161,119)(done)；heroRefresh 调用 1 次。删 `#bpv-dag-legend` 与 hero grid 后再 `BpvDagPolish.ensureLegend()` → 返回 true、parent class=bpc、legend class=`bpv-dag-legend is-floating` | ✓ runtime 简化 harness；360/折叠留盲验 |
| G4 | hover 提升 | CDP force `:hover` 于 `#run`：常态 transform=none、transitionDuration=0.15s、transitionProperty=transform；hover→`matrix(1, 0, 0, 1, 0, -2)`、borderColor→accent .26（daglook hover 仍在）、offsetTop/Left 仍 0。加 `.bpv-drag-lift` + hover → transform none、transition 0s；去 class 后回 -2（100ms 采样 -1.98325 过渡中）；`#goal` ngbrick hover transform none；CDP prefers-reduced-motion reduce → transform none、transition none。guard 5 个 class 规则、150ms、reduced-motion 均在 CSS | ✓ |
| G5 | 范围 / 卫生 | `git diff --name-status 4dded71..41eeb30` 仅 A 3 档（+本报告）；viewer.html/index.js/client.js diff 0；viewer.html:130 挂载原样；node --check ×2 exit0；viewer 内联 ×2 exit0；禁词全 0；`BpvDagPolish.version===1`、style 恰 1（vm 加载）；重复加载/重复 ensureLegend 幂等（writer smoke 54 + Chrome post-remove 仍 1）；CSS 与设计三块逐字相等；无 !important；无 BpvHost | ✓ |

补：v41 viewer 中 `--at-pill-*` / `--at-ease` / `--at-radius-pill` 等被 CSS 消费的 token 均已搜到定义（viewer.html:182/:202-210/:230-238）；`--st-*-rail` 仅在 var() 里消费（不定义）。

## 5. 复核证据（本轮）

### 5.1 独立静态断言 — 48/48 PASS

- 自写 %TEMP%\p10dagpolish-verify-static.js：抽 design 的 §3.1/3.2/3.3 css 代码块并比较 → 3654 字符 **完全等于** A⏎⏎B⏎⏎C（含注释）；基础 pill / 5 组 tone 选择器 / legend 块 / 3 个 tone / 6×6 圆点 / hover guard / 150ms / reduced-motion / 禁 `!important` / 无 `.bpc-stage` / 无 3.5px / 无 ::after / 无 content 属性 / 无 --skin-·--at-canvas·#wires·.bpc::before / 无 custom-property 定义 / 剥注释后禁词全 0 / createElement+createTextNode / API v1。
- 输出 `SUMMARY pass=48 fail=0`（exit 0）。

### 5.2 复跑 t141 writer dagpolish-smoke — 54 assertions PASS

- `node %TEMP%\dagpolish-smoke.cjs` → `ALL DAGPOLISH SMOKE TESTS PASSED (54 assertions)`。
- 覆盖：CSS 逐块/整体等于设计、legend 结构/文本/tone、hero grid 优先 + bpc fallback、BpvHero.refresh、幂等、无 host 门、禁词、reduced-motion 等（vm+DOM stub）。
- 局限：stub DOM 不是真 viewer。

### 5.3 Chrome computed + CDP harness（真 canvas CSS + viewer style + daglook/cardskin）

- 在 p9daglook 既有 harness 上追加：真实 viewer style / canvas CSS / cardskin v2 / daglook，自造 6 条 `.band`（s-done/s-run/s-ask/s-wait/s-stop/s-idle）内 `.node-tree-status`、`#bpv-hero-grid`、BpvHero.refresh 计数桩，并 eval 真 viewer-dagpolish.js；dump-dom 读取 computed（%TEMP%\p10dagpolish-harness*.{js,mjs}）。
- 关键读数：六态 pill: r=999px / bw=1px / pl=7px / fs=10px / lh=16px；bg 与 tone color（浅 tokenCss）：done #69db7c、run #4c6ef5、ask/wait #E9A100、stop #D64535、idle 灰 #626262。
- legend: parent #bpv-hero-grid；3 pill；gridColumn 1 / -1；PE none；dot 6×6 50% #14A177；heroRefresh=1；fallback parent .bpc + is-floating。
- CDP：hover matrix(1,0,0,1,0,-2)；transition 0.15s transform；guard .bpv-drag-lift → none；ngbrick none；reduced-motion none；offset 不变。
- 未量：真实 360 横溢、hero toggle 折叠后的 legend rect、真正鼠标拖拽/选中、dark 截图。**这些是设计 §5 盲验项，留部署后。**

### 5.4 局限

- 本轮只本地跑 node/grep/vm/独立静态 + headless Chrome computed/CDP harness；未部署、未发 studio 请求、未改数据、未改代码（唯一新增本报告）。
- Chrome harness 的 band 为人工构造（s-done..idle 各一）；真实 viewer 当前哪些 band 状态存在，留部署后实地看（缺的态有静态规则）。
- 360 宽 / 折叠 / 真拖拽 / dark 截图未跑；G1 的 rect 在 band 内约束未量（仅 computed 皮；靠 in-flow 设计）。

## 6. 设计已声明边界（原样带出，不阻塞；非新 finding）

- **左 3.5px 条不做**：设计 §2.1 已判 `.rail` 是等价物（viewer 实际 24px；`--status-spine-width:20px` 的 `.bpc-stage` 规则不命中）→ G2 静态确认未加条、未碰 rail/选定框。
- **::after content 不做**：保留 canvas `.nbrick::after` 选中框、cardskin `::before` 卡影；状态词沿用 `.node-tree-status` 真实文本（未改文案）。
- **legend 插 hero 会增约 26px 高**：设计 §2.3/§6.3 已声明；调用 `BpvHero.refresh()` + hero ResizeObserver 同步 `--bpv-hero-h`；若 hero 缺席 fallback `.bpc` 右上浮。本轮只验证 hero refresh 桩被调 + fallback 路径；实际 360/折叠留盲验。
- **hover 的 transform stacking/2px hover 边抖动**：设计 §2.4/§6.5 已声明按 ref 接受；drag guard 5 class、150ms、reduced-motion 均实测；真拖拽留部署后。
- **R color / 状态词缺失**：若「等节点」等状态现场不存在，静态规则已写；`用状态标` 失效则无 .node-tree-status 可贴（不造文案）。
- 不改 W/E/F 域；不加新 token；不改 viewer.html/daglook/cardskin/drag；无 !important；无 `.bpc-stage`。
- 无新增 blocker/中/高/低 finding（t144 review PASS）。

## 7. 判定

**PASS（机械面）** — p10/dagpolish（尖 41eeb30，基线 4dded71=v41）：node --check / 内联编译全过；纯新增 3 档 + 本报告、零共享改动（viewer.html/index.js/client.js diff 0 行）；CSS 与设计 §3 三块逐字相等（3654 字符）；无禁词 / 无 `.bpc-stage` / 无 !important / 无新 token 定义；G1–G5 机械面逐条有构件（G2 以静态 + 无 rail 规则；G1/G3/G4 有 Chrome computed/CDP 实测）。独立静态 48/48 PASS + writer dagpolish-smoke 54 assertions PASS。**t144 review PASS + 本机械 PASS → 可进合并流程**；并入部署后按设计 §5 做真机盲验（360 / 折叠 / 真拖拽 / dark）。

（本轮只本地跑 node/grep/vm/独立静态 + headless Chrome computed/CDP harness；未部署、未发 studio 请求、未改数据、未改代码——唯一新增本报告。）
