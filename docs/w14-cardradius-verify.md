# W14·R 卡片圆角系统机械验证（w14-cardradius-verify，t181）

- 执行：t181 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p14-cardradius`，分支 `p14/cardradius`，尖 `44cfdcbedae9e9d65081dbcfce66c5ddf28d1d2a`（t180 review）；实现 `95dd8ab`，基线 `f76386a`（Wave14 plan）。
- 契约 = docs/k3-card-ui-review.md §4–§5 + docs/blueprint-parity-modules-w14-cardradius.md。「七态 × 深浅圆角 computed」已按要求用 headless Chrome getComputedStyle 实测；另做静态断言 + 语法 + 所有权。
- 本轮唯一产物 = 本报告（commit 到 `p14/cardradius`，仅 docs 新增）；未改任何源码、未动现场。

## 0. 结论一页

**PASS（机械面全过；七态 × 深浅 computed 矩阵 237/237；静态 38/38；0 阻断 findings；3 条非阻断标注沿 t180）**

- 语法：6 个改动 JS `node --check` 全 exit 0；viewer.html 内联 2 段 exit 0（5580 chars/96 行；69386 chars/1350 行；scriptTags=34）。
- 所有权：`f76386a..44cfdcb` = 7 个既有文件修改（+29/−28）+ A `docs/w14-cardradius-review.md` 48/0；实现 commit `95dd8ab` 仅 7 个文件、review `44cfdcb` 仅 review 文档、plan `f76386a` 仅 plan 文档；`git diff --check` exit 0；无越界文件；写报告前 clean。
- **Chrome computed 237 项全过**（headless Chrome + 真实分支 CSS 合成 DOM）：两主题 × 七态（idle/run/wait/ask/stop/done/dead）皆 `card 15 / bhead 14·14·0·0 / bfoot 0·0·14·14 / mark::before TL14 / mark::after BL14 / nknot 0·14·14·0 / xtag 999 + padding 0 7 / btype 6 / nofoot rail BL14 / nofoot mark BL14 / nsubs ::after BL14`；overflow visible；::before 卡影 === `--at-shadow-sm`（≠ card）；ask/stop 3px 环仍在；token `card18/node15/md12/sm10/btn8/chip6/pill999`；`:root` 内 card 定义恰 1 处。
- 静态 38 项全过：token 单源（仅 viewer.html 7 个 `--at-radius-*` 定义，另 no 资产 JS 定义）；glass 删重复并指 viewer.html:183；cardskin v3 全规则（10 处 calc、5 组贴角、shadow-sm、环保留、无 overflow）；cardbuttons 2×btn8；hero md12/dot50%/sm10；inbox 18+hidden/auto+sticky+surface-strong+6px 50% mark；inboxtalk 2×sm10；旧 16/15/7/14/3px/9px 字面量全清。
- 独立断言合计 **275 项 exit 0** = static 38 + Chrome 237（另内联编译 OK 2/2、6 JS node --check exit 0）。
- findings：0 阻断。3 条非阻断标注沿 t180（同心 −1px 近似、.band:last-child 仅 nofoot、xtag padding 0 7px 略变宽）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check` 6 个 JS（cardbuttons / cardskin / glass / hero / inbox / inboxtalk） | exit 0 ×6 |
| viewer.html 内联 script 抽取 | 2 块（5580 chars / 96 行；69386 chars / 1350 行）；全文件 34 `<script` = 2 内联 + 32 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check f76386a..HEAD` | exit 0 |
| 7 个改动档尾随空白扫描 | 0 行命中 |
| `git status --porcelain`（写报告前） | 空 |
| viewer.html diff | 仅 :183 token 行 1 hunk（+2/−1），无其它 hunk |

## 2. 文件所有权（验证对象 44cfdcb；写报告前）

`git diff --name-status f76386a..44cfdcb` + `--numstat`：

    M  viewer.html                   +2 / -1
    M  assets/viewer-cardbuttons.js   +3 / -3
    M  assets/viewer-cardskin.js      +9 / -9
    M  assets/viewer-glass.js         +1 / -3
    M  assets/viewer-hero.js          +3 / -3
    M  assets/viewer-inbox.js         +9 / -7
    M  assets/viewer-inboxtalk.js     +2 / -2
    A  docs/w14-cardradius-review.md +48 / -0

- 实现 95dd8ab：仅上述 7 个文件，+29/−28；review 44cfdcb 仅 docs/w14-cardradius-review.md；plan f76386a 仅 docs/blueprint-parity-modules-w14-cardradius.md；父链 95dd8ab^==f76386a、44cfdcb^==95dd8ab。
- `git status` clean（验证时 HEAD==44cfdcb，之后无新提交）。
- viewer.html 唯一改动 = :183 token 块（2 行注释/值 + 1 旧值删除）；其它模块未碰；无新挂载点/无新文件。

## 3. 判据对位（K3 §4–§5 + Wave14 plan；机械 + Chrome computed）

| # | 判据 | 证据 | 判定 |
|---|---|---|---|
| R1 | token 单一事实源 | viewer.html:183 一行：`--at-radius-card:18px; --at-radius-node:15px; --at-radius-md:12px; --at-radius-sm:10px; --at-radius-btn:8px; --at-radius-chip:6px; --at-radius-pill:999px;` + 同心公式注释。全仓搜索：`--at-radius-*` 定义共 7 个、全在 viewer.html；assets JS 0 定义。glass 无 `--at-radius-*:` 定义（旧 `--at-radius-card:18px` 已删）、注释指 viewer.html:183。Chrome root 七 token 两主题纯值 18/15/12/10/8/6/999，`:root` 中 `--at-radius-card` 定义恰 1 处。 | PASS |
| R2 | 砖外框与首尾同心圆角 | Chrome（7 态 × light/dark）outer card 四角 15px；`.bhead` 14/14/0/0；`.bfoot` 0/0/14/14。静态：`border-radius: var(--at-radius-node, 15px)`；bhead/bfoot `calc(node−1px)` 规则；旧 `border-radius:16px` / `15px 15px 0 0` / `0 0 15px 15px` 已无。 | PASS |
| R3 | 贴角零件同心（§4-B） | Chrome 每态：`.node-status-mark::before` TL14（7 态 full 的 computed content=`""` 已证）；`::after` BL14（full / nsubs 变体；full 的 content=`""` 已证）；nofoot 变体 rail BL14、mark 本体 BL14；`.nknot` 0/14/14/0；`.xtag` 999px、padding 0 7px；`.btype` 6px。静态：7 条 §4-B 选择器全在，`calc(node−1px)` 10 处；`body .bpc :is(#stage,.bpc-stage)` 前缀。 | PASS |
| R4 | 其它圆角消费点 | 静态：cardbuttons `border-radius:var(--at-radius-btn,8px)` 2 处（基础钮 + addplus）且无旧 7；hero tile md12 / dot 50% / toggle sm10；inbox `.bpv-inbox` card18+at-border-glass+at-surface-card+at-shadow-card+overflow hidden/auto；head sticky top0 z1 + at-surface-sticky + border-subtle；row hover surface-strong；mark 6×6 50%；inboxtalk 2×sm10；旧 14/3/9px/8px 字面量已清。 | PASS |
| R5 | 不破既有 / 资源 | Chrome：全部七态 overflowX/Y=visible（容器不裁）；::before 卡影 === `--at-shadow-sm` probe（light/dark），≠ card；hover 规则仍是 shadow-hover；ask/stop 3px 环存在（light/dark），idle/run 无 3px 环。静态：卡影 `var(--at-shadow-sm, var(--at-shadow-card))`；环恢复两条原样保留；cardskin CSS 无 overflow 声明。所有权见 §2；node check ×6+内联 OK；`diff --check` exit0。 | PASS |

### Chrome computed 矩阵细节（headless Chrome，file harness）

- Harness = 分支真实 viewer CSS + tokenCss(dsw alias light/dark) + 此前取证的 canvas CSS（250,032 chars）+ 分支捕获的 glass/cardskin/cardbuttons/inbox CSS（glass 4,178 / cardskin 3,775 / cardbuttons 4,671 / inbox 2,158 chars）+ 合成 DOM（每态 full 有无 bfoot/nsubs 三变体）。`#stage` 加 `bpc-stage` class 以激活 canvas 的状态伪元素（`content:""`；cardskin 用 `:is(#stage,.bpc-stage)`，真实无 class 的 `#stage` 亦命中）。
- 每主题测量：7 token 值 + theme attr + 7 态×(12 组半径/padding + overflow + before/after content) + 2 shadow + 3 ring 断言 → 118；两主题 + 1 个 `:root` card 定义计数 = 237 全部通过。
- 例（light, run）：card `15px 15px 15px 15px`；bhead `14px 14px 0px 0px`；bfoot `0px 0px 14px 14px`；before `14px 0px 0px 0px`；after `0px 0px 0px 14px`；nknot `0px 14px 14px 0px`；xtag `999px…`；btype `6px…`；nofoot rail/mark `0px 0px 0px 14px`。
- 两主题 token 均 = 18/15/12/10/8/6/999；深色 `themeAttr=true`、浅色 false。before 卡影：light = `color(...) 0 6px 18px -8px …` 与 --at-shadow-sm probe 相等；dark 同；均 ≠ `--at-shadow-card` probe。
- ask/stop 的 box-shadow computed = `color(srgb … / .22|.2) 0px 0px 0px 3px`（3px 环两主题均在）；idle/run 无 3px 环。

## 4. 独立断言脚本（t181 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w14-cardradius-verify-static.mjs` | 38 | PASS exit0 | 所有权/父链/numstat/单档 commit/无越界/diff --check/无尾空/viewer 单 hunk；token 7 值+注释+单源；glass 去重；cardskin v3 全部半径规则（10 calc、5 组贴角）、shadow-sm、环保留、无 overflow、旧字面量清除；cardbuttons/hero/inbox/inboxtalk 全部更新点。 |
| `w14-cardradius-verify-chrome.mjs`（读 harness JSON） | 237 | PASS exit0 | 七态 × 两主题 computed：token、theme attr、12 组半径/padding、overflow、before/after 伪元素生成、shadow-sm、ask/stop 3px 环、idle/run 无环、:root card 定义数。 |
| `w14-verify-build.js` + `w14-verify-run-chrome.js` | — | Chrome exit 0 | 从分支实读 viewer+捕获模块 CSS 建独立 harness；headless Chrome --dump-dom 产 JSON（9,554 chars）。 |
| `w14-cardradius-verify-inline.mjs` | — | OK 2/2 | viewer 内联 2 段抽取 + node --check。 |

- 合计 38 + 237 = 275 项全过，exit 0；6 JS node --check exit0；未改源码。

## 5. 不破坏 / 资源检查

- 不破：所有 7 态 ×2 主题 overflow visible（无容器裁剪）；`::before` 卡影取 `--at-shadow-sm`；hover 规则仍 `--at-shadow-hover`；ask/stop 3px 环仍存在；`body .bpc #stage > .ncompact.o-ask/.o-stop:not(...)` 两条补回规则在 CSS 中原样；`.xtag` 仍 `top:-9`（未被卡容器裁，容器无 overflow 声明）；cardskin CSS 无 `overflow:` 声明。
- 资源：7 个文件均为既有纯 CSS/文案改动，无新增网络/定时器/observer/监听/挂载点；viewer token 单源；glass 去重。
- 本轮未改代码；报告 commit 在 p14/cardradius 上仅 +docs/w14-cardradius-verify.md。

## 6. 非阻断注记（沿 t180，不改判定）

1. 同心统一 −1px（14）；o-ask/o-stop 1.5px 边理论为 13.5，0.5px 近似、design 注释已明示可 calc，无感。
2. `.band:last-child` 仅命中 nofoot 场景（有 bfoot 时末子为 bfoot，rail 底不贴外角无需圆角）——正确但语义隐晦；Chrome computed 已证。
3. `.xtag` padding 0 7px 使其略变宽（pill 化），design §4-B 有意。

## 7. 边界 / 未验项

- 未做：真实 DSH viewer 启动 + 截图（含「截图不再有方角压圆角」目检）、hover 实态、拖拽/选中/折叠交互、真 canvas 状态字体/图标、浅深主题下实际看色；本轮为独立合成的真实 CSS DOM harness + getComputedStyle 矩阵（不是截图目检）。
- Chrome harness 的 `#stage` 加 `bpc-stage` 仅为激活 canvas 伪元素规则；cardskin 的选择器同时含 `#stage` 分支（真实 DOM 无 class 也命中）。
- 未复测 t179 writer 的 Chrome 结果（独立重建 harness 后本机测量一致）：writer 的 Chrome 也报 card15/bhead·bfoot14/nknot14/xtag999/btype6。
- 本轮未跑 P1/P2 变更，仅 W14-R 7 文件；未动其它分支。

## 8. 判定

**PASS —— p14/cardradius W14·R（实现 95dd8ab，review 44cfdcb，基线 f76386a）机械面全过：7 文件 +29/−28（+ review 48），token 单源 18/15/12/10/8/6/999；cardskin v3 七态 × 深浅 computed 矩阵 237/237（外框15、首尾14、贴角14、pill999、chip6、shadow-sm、3px 环）；静态 38/38；6 JS node --check exit0 + viewer 内联 2 段 OK 2/2；diff --check exit0。** 3 条非阻断标注沿 t180；截图/hover 真态留盲验。
