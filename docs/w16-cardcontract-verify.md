# W16·C 统一否定式圆角契约机械验证（w16-cardcontract-verify，t187）

- 执行：t187 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p16-cardcontract`，分支 `p16/cardcontract`，尖 `ae06979ba438a4bba99840b9482c356aea441283`（t186 review）；实现 `561986f`，基线 `b3301de`。
- 范围：按 docs/k3-card-template-variants.md §4 的 **F1–F15 fixture 矩阵**做 Chrome headless getComputedStyle 断言；另静态对位契约（K3 §3.2）、语法/所有权、API 计数。fixture 用按 §4 DOM 尾段手工构造的真实 canvas CSS + 分支 cardskin CSS 的合成 DOM（非真实 MirrorRender 树数据）。
- 本轮唯一产物 = 本报告（commit 到 `p16/cardcontract`，仅 docs 新增）；未改任何源码、未动现场。

## 0. 结论一页

**PASS（F1–F15 全通过，65 项 Chrome computed 断言 exit 0；静态 27 项 exit 0；0 阻断；非阻断项仅上游 U1 与 M5 已知低优先项）**

- 语法：`node --check assets/viewer-cardskin.js` ×2 → exit 0；viewer.html 内联 2 段 exit 0（5580 chars/96 行；69386 chars/1350 行）；scriptTags=34。
- 所有权：`b3301de..ae06979` = M `assets/viewer-cardskin.js` **3/2**（9107 B / 7612 chars / 33 行）+ A `docs/w16-cardcontract-review.md` 43/0；561986f 仅 cardskin；ae06979 仅 review；b3301de 仅 plan；viewer.html / 其它 assets 零 diff；diff --check exit 0；写报告前 clean。
- 静态 27 项 exit 0：五条旧规则（R1/R3/R4/R11/R12）全部删除（clean CSS 无 `:last-child`、无 `:has(+`）；三条新契约规则（rail/mark 四重否定 + ::after ~bfoot）、M3 nplugins、R8b 守卫 bfoot、M2 seat-ext、M1 spine 三条逐字存在；R2/R5/R6/R7/R8a/R9/R10 保留；calc 12→17；无新属性/无 API 计数变化。
- **Chrome 矩阵 65 项 exit 0（15/15 fixture）：**
  - F1 光卡 band：rail/mark BL14；F2 haskn（N1/N5）：rail/mark BL14、nknot 右 14；F3 band+nsubs+nknot：rail/mark BL14；F4 仅 nsubs：rail/mark BL14。
  - F5/F6 bfoot 系：mark 本体 BL0、mark::after BL14（content 生成）、bfoot BL/BR14；F7 nplugins 尾：nplugins BL/BR14、mark BL0；F8 nplugins+bfoot：bfoot 14、afterContent=none（U1 上游已知）；F9 nhead spine TL/BL14；F10 nseat spine>.rail TL14 + seat-spine-name BL14 + seat-ext BR14；F11 xtag pill 999 + padding 7px + band BL14；F12 空位卡外框 15、无内件；F13 全 sub 带 directBand=0、无报错；F14 多带：首带 0 / 末带 14；F15 ngbrick 外框 15、bhead 14（goal 仍方角，M5 低优先未修）。
- 独立断言合计 **92 项 exit 0**（static 27 + Chrome 65）；另 node --check ×2、内联 OK 2/2。
- findings：0 阻断。非阻断：F8 afterContent=none（上游 canvas 的 ::after 紧邻假设 U1，非本 patch）；F15 `.goal` 底角 M5 低优先未修；R2 是有意保留的唯一 `+` 规则（bhead 恒直接接首带）。

## 1. 语法 / 所有权 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-cardskin.js` ×2 | exit 0 ×2 |
| viewer.html 内联 2 段 | 5580 chars/96 行；69386 chars/1350 行；两段 node --check exit0；scriptTags=34 |
| `git diff --check b3301de..HEAD` | exit 0 |
| 模块 | 9107 B / 7612 chars / 33 行 / 无尾随空白 / `window.BpvCardSkin` v3 |
| `git status --porcelain` | 空（写报告前） |

`git diff --name-status b3301de..ae06979` + `--numstat`：

    M  assets/viewer-cardskin.js      3 / 2
    A  docs/w16-cardcontract-review.md  43 / 0

- commit：`561986f` 仅 cardskin；`ae06979` 仅 review；`b3301de` 仅 `docs/blueprint-parity-modules-w16-cardcontract.md`；父链 561986f^==b3301de、ae06979^==561986f。
- `-- viewer.html index.js client.js package.json assets/viewer-glass.js assets/viewer-inbox.js assets/viewer-hero.js assets/viewer-cardbuttons.js assets/viewer-inboxtalk.js assets/viewer-daglook.js assets/viewer-wirestate.js` → 空。

## 2. F1–F15 fixture 矩阵（Chrome headless computed）

Harness：p16 分支真实 `viewer.html` CSS + tokenCss(dsw alias) + 此前取证的 canvas CSS（250,032 chars）+ 分支捕获的 glass/cardskin/cardbuttons/inbox CSS（5396/4178/4671/2158）；`#stage` 加 `bpc-stage` （激活 canvas 伪元素 content）；每 fixture 为一个 `.nbrick`（F15 `.ngbrick`），按 K3 §4 列出的 DOM 尾段拼装。值按 `[TL,TR,BR,BL]` 写。

| fixture | DOM 尾段（H=bhead, B=band(rail node-status-mark)） | 关键 computed | 判定 |
|---|---|---|---|
| F1 光卡 | H B | mark/rail `0 0 0 14` | PASS |
| F2 N1/N5 回归 | H B NK（.haskn） | mark/rail `0 0 0 14`；nknot `0 14 14 0` | PASS |
| F3 band+nsubs+nknot | H B NS NK | mark/rail `0 0 0 14` | PASS |
| F4 仅 nsubs | H B NS | mark/rail `0 0 0 14` | PASS |
| F5 拍子 | H B BF | mark/rail `0 0 0 0`；::after `0 0 0 14`（content `""`）；bfoot `0 0 14 14` | PASS |
| F6 队员+拍子 | H B NS BF | 同 F5 | PASS |
| F7 插件尾 | H B NP | nplugins `0 0 14 14`；mark/rail `0 0 0 0` | PASS |
| F8 插件+拍子 | H B NP BF | bfoot `0 0 14 14`；afterContent=`none`（U1）；nplugins `0 0 0 0` | PASS |
| F9 根卡小头 | .nhead.nblueprint：spine H B | spine `14 0 0 14`；bhead `14 14 0 0` | PASS |
| F10 根卡座位 | .nseat.nblueprint：spine(rail,seat-spine-name) H B SE | spine>.rail `14 0 0 0`；seat-spine-name `0 0 0 14`；seat-ext `0 0 14 0`（BR14） | PASS |
| F11 外部/sub 卡 | .xtag H B | xtag 999 全角、pad l/r 7px；bhead `14 14 0 0`；mark BL14 | PASS |
| F12 空位卡 | 无子元素 | 外框 `15 15 15 15`；children=0；innerHTML="" | PASS |
| F13 全 sub 带 | H + nsubs(含 .band.nsub) | direct band=0；bhead `14 14 0 0`；无报错 | PASS |
| F14 多带 | .haskn H B B2 NK | band=2；首带 mark/rail `0 0 0 0`；末带 mark/rail `0 0 0 14` | PASS |
| F15 兜底 | .ngbrick H .goal | ngbrick `15 15 15 15`；bhead `14 14 0 0`；goal `0 0 0 0`（M5 未修） | PASS |

补充：token 两主题值（读取 root）card18 / node15 / btn8 / chip6；F1/F4/F7/F9/F10 overflow=visible（不裁）；F14 首带 0 证明带间缝无缺口；F12/F13 无 band 规则空转、无异常。

## 3. 契约静态对位（K3 §3.2）

- 删除：R1/R4 `band:last-child` 两条（clean CSS 中 `:last-child` 出现 **0**）；R3 `band:has(+.bfoot, +.nsubs+.bfoot)`（`:has(+` 0）；R11/R12 `band:has(+ .nknot)`（0）；旧无条件 `:where(#stage) .nbrick > .bfoot`（0）。
- 新三条契约：`band:not(:has(~ .band), :has(~ .bfoot), :has(~ .nplugins), :has(~ .node-seat-extension))` → rail BL / node-status-mark BL = calc(node−1)；`band:not(:has(~ .band)):has(~ .bfoot) > .node-status-mark::after` BL calc；四重否定词频 `~band` 3、`~bfoot` 4、`~nplugins` 2、`~node-seat-extension` 4。
- M3 nplugins 两底角、R8b bfoot 守卫（seat-ext 在后时不给）、M2 seat-ext BR、M1 nhead spine / nseat spine>.rail / seat-spine-name 三条——与 K3 §3.2 逐字 quote 对位通过。
- 保留：R2 (`bhead + band > .node-status-mark::before` TL)、R5 nknot、R6 xtag、R7 btype、R8a bhead、R9 卡影、R10 环。calc(node−1) 次数 12→17。
- API 计数 old==new（fetch/setInterval/setTimeout/MutationObserver/addEventListener/innerHTML）；只有 CSS/注释变更（viewer 等零 diff）。

## 4. 独立断言脚本（t187 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w16-cardcontract-verify-static.mjs` | 27 | PASS exit0 | 所有权/父链/numstat/单档 commit/diff check/0 越界/模块 9107 B·33 行；old/new CSS 捕获（5396 vs 4178）；删 5 旧规则；新 3 契约 + M1–M3 + R8b 逐字；R2 保留；calc 12→17；API 计数。 |
| `w16-cardcontract-verify-chrome.mjs` | 65 | PASS exit0 | 读取 W16 harness JSON：F1–F15 全矩阵（每条 fixture 的 rail/mark/::after/bfoot/nplugins/spine/seat/xtag/ngbrick/goal 期望值 60+ 断言）+ 4 tokens + 15 fixture presence + 5 overflow。 |
| `w16-verify-build.js` / `w16-verify-measure.js` / `w16-verify-run-chrome.js` | — | exit 0 | 从 p16 分支捕获 cardskin CSS；harness 296,920 chars；Chrome --dump-dom；JSON 1771 chars；F1–F15 fixture。 |
| `w16-cardcontract-verify-inline.mjs` | — | OK 2/2 exit0 | viewer 内联 2 段抽取 + node --check。 |

- 合计 static 27 + Chrome 65 = 92 项 exit 0；另 node --check ×2、内联 OK 2/2。

## 5. 非阻断注记 / 边界

1. F8 afterContent=`none`：上游 canvas 的 `::after` content 仍用紧邻假设（`band:has(+.bfoot, +.nsubs+.bfoot)`），nplugins 插在 band 与 bfoot 时 canvas 不生成 ::after；我们的半径规则用 `~ .bfoot` 已具备，等上游补画；当前空转无害（U1 已由 K3 §3.4 如实记录，非本 patch）。
2. F15 `.goal` 底角仍 0（K3 M5 低优先，本 patch 不做）；`.ngbrick` 外框 15 / bhead 14 已对。
3. R2 是唯一仍用 `+` 的规则（bhead 恒直接后接首带；xtag/spine 在 bhead 之前），有意保留；F9/F10 的 spine/xtag fixture 无异常。
4. 本轮 fixture 是 K3 §4 的 DOM 尾段手工构造（不跑 MirrorRender 的树数据/真实 viewer）；未做截图目检、深色主题重复（圆角 token 为常量、非主题变量）、hover/拖拽等交互。:has 需 Chromium 105+；本轮 Chrome 已证 computed 生效。

## 6. 判定

**PASS —— p16/cardcontract W16·C（实现 561986f，review ae06979，基线 b3301de）机械面全过：仅 viewer-cardskin.js 3/2 添加统一否定式契约；F1–F15 Chrome computed 65/65、static 27/27 exit0（合计 92）；F2/F3/F4/F7/F9/F10/F14 重点全对；删五旧规则 + 新契约/M1–M3/R8b；node --check ×2、viewer 内联 OK 2/2、diff --check exit0。** 非阻断：F8 U1 上游 / F15 M5 低优先 / R2 保留理由（§5）。
