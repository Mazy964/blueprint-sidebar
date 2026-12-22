# W15·R2 haskn 圆角修机械验证（w15-cardradius2-verify，t184）

- 执行：t184 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p15-cardradius2`，分支 `p15/cardradius2`，尖 `f02466f72526852f2ea2e723315bb128b62fb2a1`（t183 review）；实现 `35f477a`，基线 `fa49fdf`。
- 范围：机械验证（不改代码）+ headless Chrome getComputedStyle 断言。**computed 明列断言 N1/N5（haskn）与 N4（无 knot）的 rail / node-status-mark 左下圆角 = 14px**（结构代理 fixture，见 §3）；另跑 W14 七态 × 深浅全矩阵回归。
- 本轮唯一产物 = 本报告（commit 到 `p15/cardradius2`，仅 docs 新增）；未改任何源码、未动现场。

## 0. 结论一页

**PASS（机械面全过；N1/N5/N4 代理 fixture 的 rail·node-status-mark BL 全 14px；回归 237 全过；0 阻断；1 非阻断 + 1 个模板泛化边界）**

- 语法：`node --check assets/viewer-cardskin.js` ×2 → exit 0；viewer.html 内联 2 段 exit 0（5580 chars/96 行、69386 chars/1350 行）；scriptTags=34。
- 所有权：`fa49fdf..f02466f` = M `assets/viewer-cardskin.js` 2/1 + A `docs/w15-cardradius2-review.md` 39/0；实现 35f477a 仅 viewer-cardskin.js、review f02466f 仅 review 文档；viewer.html / 其它 6 个 W14 文件零 diff；`git diff --check` exit 0；写报告前 clean。
- 静态 20 项 exit 0：新增两条 `body .bpc :is(#stage, .bpc-stage) .nbrick > .band:has(+ .nknot) > .rail / > .node-status-mark` 规则逐字存在、BL=`calc(var(--at-radius-node,15px) - 1px)`；calc 出现 10→12；既有 W14 全部规则逐行保留（旧 CSS 全部行仍在新 CSS 中）；无 nth-last-child、无新属性、资源计数不变；commit 头注加 W15·R2 一行。
- **Chrome computed 305 项 exit 0**（独立 harness；真实分支 CSS + canvas CSS + 捕获模块 CSS）：
  - W14 七态 × 深浅回归 237 项：card15 / bhead 14-14-0-0 / bfoot 0-0-14-14 / mark::before TL14 / ::after BL14 / nknot 0-14-14-0 / xtag999+padding0 7 / btype6 / nofootRail·Mark BL14 / nsubsAfter BL14 / overflow visible / shadow===sm≠card / rings / token 全保持。
  - `haskn` 变体：7 态 × 2 主题 = 14 组，rail BL=14、node-status-mark BL=14、nknot 0-14-14-0 全过；`:has(+ .nknot)` 匹配数 rail 9 / mark 9（=7 态 haskn + N1/N5 两个 haskn 代理，其余 full/nofoot/nsubs 不误中）。
  - N1/N5/N4 代理（两主题均同）：**N1 haskn rail 0 0 0 14、mark 0 0 0 14、nknot 0 14 14 0；N5 同 N1；N4（无 knot）rail 0 0 0 14、mark 0 0 0 14、无 nknot、card15**。
- 独立断言合计 **325 项 exit 0**（static 20 + Chrome 305；另 node --check ×2、内联 OK 2/2）。
- findings：0 阻断。非阻断 1 条沿 t183（`:has(+ .nknot)` 只认紧邻）；另 1 条边界：没有把「band 之后任意可选件全部依然 14」/多 band 组合列入本轮通过条件（见 §6-2）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-cardskin.js` ×2 | exit 0 ×2 |
| viewer.html 内联 script（2 块） | 5580 chars/96 行；69386 chars/1350 行；scriptTags=34（2 内联+32 外链）；两段 node --check exit0 |
| viewer.html 与 fa49fdf 逐字相同 | 是（无修改，仅 cardskin 一文件改变） |
| `git diff --check fa49fdf..HEAD` | exit 0 |
| 模块 | 7338 B / 6190 chars / 32 行 / 无尾随空白 / window.BpvCardSkin version 3 |
| `git status --porcelain` | 空（写报告前） |

## 2. 文件所有权（验证对象 f02466f；写报告前）

`git diff --name-status fa49fdf..f02466f` + `--numstat`：

    M  assets/viewer-cardskin.js        2 / 1
    A  docs/w15-cardradius2-review.md    39 / 0

- 实现 35f477a 仅 viewer-cardskin.js（+2/−1，diff 少因原 CSS 在单行字符串）；review f02466f 仅 docs/w15-cardradius2-review.md；`35f477a^`==fa49fdf、`f02466f^`==35f477a。
- `-- viewer.html assets/viewer-glass.js assets/viewer-inbox.js assets/viewer-hero.js assets/viewer-cardbuttons.js assets/viewer-inboxtalk.js index.js client.js package.json` → 空。
- 写报告前 HEAD==f02466f（无后续提交）、worktree clean。

## 3. N1 / N5 / N4 computed 断言（任务点名）

代理 fixture（真实模板 DOM 结构据 canvas client.js:846-910/961-990：band 是 .nbrick 直接子；nknot 由 `砖.appendChild(结)` 追加为最后 child；haskn 砖 children=bhead/band/nknot，无 knot 砖=bhead/band；状态类在 N1/N5/N4 代理取用 o-run，圆角规则已由 7 态 × 深浅全矩阵证明状态无关）：

| fixture | 结构（class） | rail BL | node-status-mark BL | nknot | card | light/dark |
|---|---|---|---|---|---|---|
| **N1** | `.nbrick ncompact ntree o-run haskn` + bhead + band(rail node-status-mark) + nknot | **14px** | **14px** | 0 14 14 0 | 15 | 两主题同 |
| **N5** | 同 N1（haskn） | **14px** | **14px** | 0 14 14 0 | 15 | 两主题同 |
| **N4** | `.nbrick ncompact ntree o-run` + bhead + band（无 knot） | **14px** | **14px** | 无 | 15 | 两主题同 |

- 以上完整半径串 = rail `0px 0px 0px 14px`、mark `0px 0px 0px 14px`、nknot `0px 14px 14px 0px`。
- 同一 band cell 同时带 `rail` 与 `node-status-mark` 两 class（真实 canvas DOM 即 `<div class="cell rail node-status-mark">`）：两条新规则同值（14px）叠加，computed 表现正确；静态确认两条规则分别存在。
- `:has(+ .nknot)` 匹配数 per theme：rail 9 / node-status-mark 9 = 7 个 haskn 状态 fixture + N1/N5 两个 haskn 代理；full/nofoot/nsubs 变体与 N4 不匹配（无误伤）。

## 4. 判据对位（W15·R2 修复）

| # | 判据 | 证据 | 判定 |
|---|---|---|---|
| H1 | 新增规则精确且只命中 haskn 邻接 | 静态：两条 selector 均为 `body .bpc :is(#stage, .bpc-stage) .nbrick > .band:has(+ .nknot) > .rail` / `> .node-status-mark`，body 均为 `border-bottom-left-radius: calc(var(--at-radius-node, 15px) - 1px);`；`:has(+ .nknot)` 2 条、无 nth-last-child；旧 CSS 全部行仍在，calc 10→12。Chrome：匹配数 9/9（7 态 + N1/N5），无 other match。 | PASS |
| H2 | haskn rail / node-status-mark BL = 14，且其余角保持 | Chrome：7 态×2 主题 hasknRail=`0 0 0 14`、hasknMark=`0 0 0 14`、hasknNknot=`0 14 14 0`；N1/N5 两主题 BL14；card15。 | PASS |
| H3 | N4 无 knot 回归 | Chrome：N4 rail=`0 0 0 14`、mark=`0 0 0 14`、无 nknot、card15。W14 全矩阵 237 项（七态 × 深浅，含 nofoot/full/nsubs 变体、bhead/bfoot/::before/::after/tail?/shadow/环/token）全部保持通过。 | PASS |
| H4 | 不越界 / 不泄漏 | 仅 viewer-cardskin.js +2/−1 + review 文档；viewer.html 等零 diff；API token 计数 old==new（fetch/timers/MutationObserver/addEventListener 0，innerHTML 1 raw/代码仅注释）；node --check ×2 exit0；内联 OK 2/2；diff --check 0。 | PASS |

## 5. 独立断言脚本（t184 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w15-cardradius2-verify-static.mjs` | 20 | PASS exit0 | 所有权/父链/numstat/无越界/line ending 归一 viewer 相等/模块 7338 B·32 行·v3；old/new CSS capture（旧 CSS 逐行保留，calc 10→12）；两条新规则逐字；无 nth-last-child；旧规则齐；API 计数不变；diff +2/−1。 |
| `w15-cardradius2-verify-chrome.mjs` | 305 | PASS exit0 | 读取 W15 harness JSON：W14 237 项回归 + 68 项新增（7 态×2 主题×3 项 haskn rail/mark/nknot =42；每主题 1 条 haskn 匹配 9/9 =2；N1/N5/N4 两主题 real 12×2=24；42+2+24=68；合计 305）。 |
| `w15-verify-build.js` / `w15-verify-measure.js` / `w15-verify-run-chrome.js` | — | exit 0 | 从 p15 分支捕获 cardskin CSS；harness 306,145 chars；Chrome --dump-dom；JSON 11,636 chars；含 7态×4变体（full/nofoot/nsubs/haskn）+真实代理 N1/N5/N4。 |
| `w15-cardradius2-verify-inline.mjs` | — | OK 2/2 exit0 | viewer 内联 2 段抽取 + node --check。 |

- 合计 static 20 + Chrome 305 = 325 项 exit 0。

## 6. 非阻断注记 / 边界

1. 沿 t183 非阻断：`:has(+ .nknot)` 只认紧邻 nknot；若未来 canvas 出现 `band + 其它 + nknot` 的变体需另加规则（当前 canvas client.js:961-990 是 `砖.appendChild(结)` 放最后，haskn 的直接前 sibling 是最后一个 band；本轮的 N1/N5 haskn 与七态 haskn fixture 均命中）。
2. **模板泛化边界（不改本轮判定）**：t182 收到过一条后到的补充意见（要求「cover 所有 band 之后可能跟的可选件（nknot / bfoot / nsubs / 多 band）→ 用最后一个 band 逻辑」；该条 mail 记录为 discarded），本 PR 实际只加了 `:has(+ .nknot)` 两条。**本轮没有断言多 band 或 `band` 后接其它可选件（再 nknot 等）的所有组合仍为 14**。既有 W14 `full`/`nofoot`/`nsubs` 变体 + 新 haskn 变体矩阵全过；如果「所有模板变体都成立」是继续生效的要求，需要另开修补轮（不能把本轮 PASS 当成该广义判据已证）。
3. Chrome harness 用分支真实 `viewer.html` CSS + 此前取证的 canvas CSS（250,032 chars）+ 捕获的 glass/cardskin/cardbuttons/inbox CSS；`#stage` 加 `bpc-stage` class 以激活 canvas 状态伪元素；cardskin 选择器同时含 `#stage`/`.bpc-stage`，静态确认。
4. 未做真实 DSH viewer 的 live DOM 取数（N1/N5/N4 为结构化代理 fixture）、截图目检、hover 实态或点击交互；本轮为独立合成真实 CSS 的 computed 矩阵。

## 7. 判定

**PASS —— p15/cardradius2 W15·R2（实现 35f477a，review f02466f，基线 fa49fdf）机械面全过：仅 viewer-cardskin.js +2/−1（+review 39）新增两条 `.band:has(+ .nknot)` rail / node-status-mark 的左下 14px 同心圆角；N1/N5 haskn 与 N4 无 knot 代理的 rail·mark BL 全 14px（两主题）；七态 × 深浅 W14 矩阵 237 项保持 + 新增 haskn 校验 → Chrome 305 项 exit0；static 20 项 exit0；node --check ×2、viewer 内联 OK 2/2；diff --check exit0。** 非阻断：`:has` 紧邻作用域 / 模板泛化边界见 §6。
