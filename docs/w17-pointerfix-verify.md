# W17 真实指针 click 回归验证（w17-pointerfix-verify，t190）

- 执行：t190 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p17-pointerfix`，分支 `p17/pointerfix`，尖 `6ac3f094e699ff8aad541bf89887465d5afbbe25`（t189 review）；实现 `0b9f52d`，基线 `ea9c767`。
- 范围：Chrome CDP **真实鼠标事件**（Input.dispatchMouseEvent mousePressed/mouseMoved/mouseReleased）在「真实 viewer.html pan 块（baseline vs fixed 分别抽取）」的 fixture 上回归：baseline 复现 capture→click target=viewport；fixed 证 click 归 button 且 node-mark handler 触发、band 点击、>4px 拖动仍 pan 且只捕获一次、release 正常、拖动后按钮仍可点。另做静态断言、语法/所有权验证。
- 本轮唯一产物 = 本报告（commit 到 `p17/pointerfix`，仅 docs 新增）；未改任何源码、未动现场。

## 0. 结论一页

**PASS（机械/真实鼠标回归全过；baseline 缺陷已复现、fixed 全过；0 阻断 findings；2 条非阻断沿 t189）**

- 语法：viewer.html 内联 2 段 `node --check` OK 2/2 ×2 轮（5580 chars/96 行；**69386** chars/1350 行）；scriptTags=34（2 内联+32 外链）。
- 所有权：`ea9c767..6ac3f09` = M `viewer.html` 10/3 + A `docs/w17-pointerfix-review.md` 40/0；0b9f52d 仅 viewer.html、6ac3f09 仅 review；viewer.html 1789→1796 行；无其它代码改动；`git diff --check` exit0；写报告前 clean。
- 静态 23 项 exit 0：**只有 pan 块变化**（块前/块后全文逐字相等；旧块 1167 → 新块 1619 chars）；baseline pointerdown 立即 `viewport.setPointerCapture(e.pointerId)`；fixed 块中 `viewport.setPointerCapture(` 恰 1 处且改为 pan 内 `down.pointerId`；pointerdown 新增 interactive guard（含 `[role="button"]`）与 `pointerId: e.pointerId`；`if (!down.moved)` 首次 >4px 才 capture+panning；release/窗口兜底/阈值/cam 跟随/监听器数量/全局 API 计数全保持不变。
- **Chrome CDP 真实指针回归 30 项 exit 0**：
  - **baseline**（ea9c767）：pointerdown 立即 capture（caps=[viewport]）→ pointerup target=viewport → **click target=viewport，node-mark handler 0 次**；band 同样 click target=viewport、band handler 0。drag 仍 pan（camX=10, panning true）→ release 正常（rels=1, hasCap false）。**缺陷已复现**。
  - **fixed**（0b9f52d）：button pointerdown 无 capture → pointerup/click target=**markBtn** → handler **1 次**；band 点击由 guard 拦下 pan（caps0/panning false），click target=**band** → band handler 1 次；cam 不变。
  - fixed 空白拖动：+3（≤4px）caps0/panning false/camX3；+10 首次 cap1/panning true/camX10；+30 cap 仍 1/camX30；release 后 panning false、hasCap false、rels1、camX30；release 后再 move 不 pan；之后 button 仍 click 成功。卡体（非交互）拖动 +6 同样 cap1/camX6/panning true，release 正常。
- 独立断言合计 **53 项 exit 0**（static 23 + CDP 30）；内联编译 OK 2/2 ×2 轮。
- findings：0 阻断。非阻断沿 t189：guard 依赖 band 的 `[role=button]`（本轮 fixture 按此设 role）；砖上「拖节点 vs pan」的人肉互搏未做。

## 1. 语法 / 所有权 / diff 卫生

| 项 | 结果 |
|---|---|
| viewer.html 内联 block 1 / block 2 | 5580 chars/96 行 → exit 0；69386 chars/1350 行 → exit 0（两轮均 OK 2/2） |
| scriptTags | 34（2 内联 + 32 外链） |
| `git diff --check ea9c767..HEAD` | exit 0 |
| viewer.html 行数 | 1789 → 1796（+7） |
| `git status --porcelain` | 空（写报告前） |

`git diff --name-status ea9c767..6ac3f09` + `--numstat`：

    M  viewer.html                        10 / 3
    A  docs/w17-pointerfix-review.md     40 / 0

- commit：`0b9f52d` 仅 viewer.html（+10/−3）；`6ac3f09` 仅 review；父链 0b9f52d^==ea9c767、6ac3f09^==0b9f52d。
- `git diff --name-only ea9c767..HEAD -- index.js client.js package.json assets` → 空（唯一代码改动 viewer.html）。
- `git diff --no-index` 等价验证（静态脚本）：block 前、block 后文本 baseline==fixed；只 pan 块不同。

## 2. Chrome CDP 真实指针回归（baseline vs fixed）

Harness：从 baseline `ea9c767:viewer.html` 与 fixed `viewer.html` 分别抽取实际 `(function(){ var down=null; … pan … })()` pan 块直接放入同一最小页面（`#viewport` 全窗 + `#stage` + `#brick` + `<button id=markBtn>` + `<div id=band role=button>` + `#blank`）；定义 `cam`/`applyCam`；包装 `viewport.setPointerCapture/releasePointerCapture` 记录 caps/rels（保留原实现）；document capture 记录 pointerdown/up/click target。用 CDP `Input.dispatchMouseEvent`（mousePressed / mouseMoved(buttons=1) / mouseReleased，左上按钮）——不是 el.dispatchEvent 合成事件。

| 场景 | baseline ea9c767 | fixed 0b9f52d | 判定 |
|---|---|---|---|
| 点 button（markBtn） | pointerdown caps=1(viewport)；pointerup target=viewport；**click target=viewport；btn handler 0** | pointerdown caps=0；pointerup/click target=**markBtn**；**btn handler 1**；no capture/release | PASS（缺陷复现 + 修复） |
| 点 band（role=button） | pointerdown caps=1→click target=viewport；band handler 0 | guard 命中：caps0/panning false；pointerup/click target=**band**；band handler 1；camX 0 | PASS |
| 空白拖动 >4px | pointerdown 立即 caps1；drag10 camX10 panning true | after down caps0；**+3 ≤4：caps0/panning false/camX3**；**+10：caps1/panning true/camX10**；+30 caps仍1/camX30 | PASS |
| release | rels1；hasCap false；panning false | release 后 panning false、hasCap false、rels1、camX30；随后 pointermove 不再 pan | PASS |
| 拖动后按钮 | — | stage 平移 30px 后重算中心再点：click target=markBtn、handler 1 | PASS |
| 卡体（非交互）拖动 | — | +6：caps1/camX6/panning true；release 后 panning false/hasCap false/rels1 | PASS |

- baseline 使用同一 fixture 正常拖动（caps1, camX10, panning true, release rels1）→ 证明 fixture 本身有效、缺陷只来自 capture 时机。
- fixed 数字断言摘录：button click 后 `ev={pd:['markBtn'],pu:['markBtn'],click:['markBtn']}`；band 后 `{pd:['band'],pu:['band'],click:['band']}`；drag 后点击 button 依然 `btnClicks=1`。

## 3. 静态判据（源码）

- baseline pointerdown：`try { viewport.setPointerCapture(e.pointerId); } catch (err) {}`；无 `.closest(` guard；down 无 `pointerId`。
- fixed：block 内 `viewport.setPointerCapture(` 仅 1 处（`down.pointerId`，`e.pointerId` 0 处）；pointerdown 内无 `viewport.setPointerCapture(`；pointerdown 有完整 guard `button, a, input, textarea, select, label, summary, [role="button"]` 且 return 位于 down 赋值之前；down 增 `pointerId: e.pointerId`。
- fixed pan：`if (Math.abs(dx) + Math.abs(dy) > 4) {` 内 `if (!down.moved) { down.moved = true; viewport.classList.add('panning'); try { viewport.setPointerCapture(down.pointerId); } catch (err) {} }`；`down.moved = true` 恰 1 次；`cam.x = down.cx + dx; … applyCam();` 不变。
- release 函数 baseline==fixed（hasPointerCapture→releasePointerCapture；down=null；class remove 不变）；viewport pointermove/up/cancel 与 window pointermove/up 兜底 5 条监听逐条相同（in block addEventListener 6→6）；左侧 button 条件 `e.button !== 0` 保留。
- 全局 API 计数 old==new：fetch 6、setInterval 1、setTimeout 2、MutationObserver 6、addEventListener 48、innerHTML 1。
- 只改 pan 块（外文完全相等）；`git diff -U0` 的 hunk 新行区间全落在该块范围内。

## 4. 独立脚本（t190 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w17-pointerfix-verify-cdp.mjs` | 30 | PASS exit0（`checks:30 fails:0`） | Chrome CDP 真实鼠标：fixed button / band / 空白拖 3→10→30 / release / after-release move / 拖动后再点按钮 / 卡体拖 / baseline click / band / drag。 |
| `w17-pointerfix-verify-static.mjs` | 23 | PASS exit0 | 所有权/父链/numstat/只 pan 块（前后文相等）/新旧块长度；baseline 立即 capture；fixed guard/pointerId/首跨才 capture/release 不变/监听器/阈值/cam/API 计数/hunk 范围。 |
| `w17-verify-build.js` | — | exit 0 | 从分支基线/HEAD 抽取实际 pan 块生成 fixed/baseline harness（4819/4244 B）。 |
| `w17-pointerfix-verify-inline.mjs` | — | OK 2/2 ×2 轮 | viewer 内联 2 段抽取 + node --check。 |

- 合计 static 23 + CDP 30 = 53 项 exit 0。对 `viewer.html` 的两段内联 ×2 轮编译均 exit0。

## 5. 非阻断注记 / 边界

1. 沿 t189：`interactive guard` 依赖 band 等元素带 `[role=button]`；本轮 band fixture 按此设 `role=button`（真实 band 是否带 role=button 属 t188 已断言 task 前提，本 fixture 不重建 canvas band 生成）。
2. 沿 t189：砖上「拖节点（canvas 的拖节点.js 自带 pointer capture）vs viewport pan」的真人肉搏**未做**；本轮 fixture 只含 viewer pan 块 + 按钮/band/空白 #viewport，无 canvas 全部脚本。
3. 真 viewer 全页/CDP 截图/触屏/右中键未验；本轮用从实际 viewer.html 抽取的 pan 块 + 真实鼠标 Input 事件（Chrome headless）。
4. 内联第二段本轮实测 69386 chars（t188 报告写 69845；exit0 且功能基线/fixed 来自同一 ea9c767→0b9f52d 状态）；以本轮实测行/字符为准，不影响判定。

## 6. 判定

**PASS —— p17/pointerfix W17（实现 0b9f52d，review 6ac3f09，基线 ea9c767）真实指针 click 回归全过：baseline 复现 capture→click target=viewport / handler 0；fixed button click 归 markBtn 且 handler=1、band click 归 band（guard 正确挡 pan）、空白/卡体 >4px 拖动仍 pan 且仅首次 capture 一次、release 释放 capture/清 panning、之后 move 不 pan、拖动后按钮仍可点。static 23 + CDP 30 = 53 项 exit0；viewer 内联 2 段 OK 2/2 ×2；diff 仅 viewer.html 10/3 + review 40/0，viewer.html 1789→1796 行，diff --check exit0。** 非阻断：band role 前提 / 砖上拖节点 vs pan 未测（§5）。
