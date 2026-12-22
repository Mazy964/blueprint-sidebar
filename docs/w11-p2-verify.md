# W11·P2 低项清理机械验证（w11-p2-verify，t164）

- 执行：t164 writer-ds2（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p11-reviewfix，分支 p11/reviewfix，尖 98fd00f（t163 review）；P2 基线 142c048（t161 P1 验尾）→ 实现 a15d68c（t162）→ review 98fd00f。master d0a4435。
- 范围：机械验证 P2 diff（142c048..98fd00f）的 4 项 F10 / F11 / GLM#8 / GLM#6；不改代码、不跑浏览器盲验。
- 本轮唯一产物 = 本报告（commit 到 p11/reviewfix，仅 docs 新增）。

## 0. 结论一页

**判定：PASS（机械面全过，可进合并流程）。**

- 语法：node --check client.js（20684 B / 330 行）、assets/viewer-hero.js（16703 B / 250 行）、assets/viewer-ops2.js（39381 B / 602 行）各 exit 0 ×2；viewer.html 两段内联（inline#1 5580 字符、inline#2 69386 字符）node --check exit 0（OK:2）；`git diff --check 142c048..HEAD` exit 0。
- 所有权（142c048..98fd00f）：M viewer.html 30/50、M client.js 9/5、M assets/viewer-hero.js 10/2、M assets/viewer-ops2.js 5/10、A docs/w11-p2-review.md 29/0；4 个实现文件合计 **+54/−67**（与 t162/t163 一致），无其它文件；worktree clean。a15d68c 的父 = 142c048；98fd00f 的父 = a15d68c。
- 逐条：**F10** ops2 删 hooks 别名、仅 register（files+viewer grep 0 hits）；**F11** 找模型/填档位抽成 IIFE 共享（各恰 1 定义、3 个 call 全传 `effortSel + modelSel.value`）；**GLM#8** hero click listener 加 `e.target.closest('.bpc, #bpv-hero')` 早退（全文恰 1 个 click listener、旧无 guard 行已无）；**GLM#6** `Object.keys(byId).sort()` 稳定序 + mainHits + 多于 1 时 diag、仅首条赋 current。
- 独立静态断言 **28/28 PASS**；重跑 writer 的 P2 smoke（F11 helper 5 例 / GLM#6 3 例 / hero click 4 观测量）全 PASS；重跑 writer 静态检查 22 PASS；inline check OK:2。
- 资源纪律：4 文件 15 个危险 API/关键词计数 base→HEAD **逐个持平**（含 setInterval/setTimeout/MutationObserver/fetch(/innerHTML/localStorage/addEventListener 等）；新增行中的 3 个 addEventListener 字面全是既有监听的改写（hero 1 个 listener 原位置加 guard、F11 两个 model change 监听改闭包调用），总量不增。
- findings：无 blocker / 高 / 中 / 低。t163 review PASS 无 findings。
- 未做：真浏览器/实拖拽/实键盘；F11 真实表单交互、GLM#8 真事件冒泡、GLM#6 真 sessions 服务未在本轮起宿主重跑（本轮重做静态、helper/session/hero 的 VM 冒烟）；不声称实机。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check client.js / assets/viewer-hero.js / assets/viewer-ops2.js | exit 0 ×2 轮 |
| viewer.html 内联 2 段抽取 node --check | inline#1 5580 字符 exit0；inline#2 69386 字符 exit0；OK:2 |
| git diff --check 142c048..HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| hunk 数（-U0，142c048..a15d68c） | viewer.html 4、client.js 3、assets/viewer-hero.js 2、assets/viewer-ops2.js 3 |
| a15d68c 父 → 子 | a15d68c←142c048；98fd00f←a15d68c |

`git diff --name-status/--numstat 142c048..HEAD`（=`98fd00f`）:

```
M  viewer.html                 30  50
M  client.js                    9   5
M  assets/viewer-hero.js       10   2
M  assets/viewer-ops2.js        5  10
A  docs/w11-p2-review.md       29   0
```

- 4 个实现文件 = 设计 §3 列的四项对应文件；无其它代码/资产改动；docs 只有 t163 的 review 新增。
- 实现 commit a15d68c 本身 = 4 文件 54 插入 / 67 删除；本报告 commit 后只再 + docs/w11-p2-verify.md。

## 2. P2 四条逐条对位（设计 §3）

| 项 | 设计 | HEAD 机械证据 | 判定 |
|---|---|---|---|
| F10 ops2 双口径 | 删 hooks.install，只留 register | assets/viewer-ops2.js:626-633 window.BpvOps2 对象仅 版本/register/ops/openInfo；全文件 `hooks` 字面 0；viewer.html:463 仍只 `window.BpvOps2.register({`；全仓 `BpvOps2.hooks` / `hooks.install` grep 0 | PASS（静态） |
| F11 找模型/填档位去重 | 抽 IIFE 共享两个函数；两表单同一份 | viewer.html:1093-1119 共享 `找模型(键)`（:1095）与 `填档位(优先, effortSel, 模型键)`（:1104）；两处 local 函数表达式均无；`填档位(` 恰 4 次=定义+3 call（:892/:910/:1649），3 call 全带 `effortSel, modelSel.value`；两 change listener 用三参闭包，showNodeBox 初始预填传 prefill 优先 + effortSel + modelSel.value；位置在 读模型目录 之后、operate 之前（声明提升可用）；helper 保留 优先→high→defaultEffort 次序与 disabled/占位文案 | PASS（静态+helper smoke） |
| GLM#8 hero 全局 click 收窄 | 至少早退不在画布/hero 的点击 | assets/viewer-hero.js:259-265 document click capture 保留 1 个，handler 取 e.target，`if (!t || typeof t.closest !== 'function' || !t.closest('.bpc, #bpv-hero')) return;` 后 排刷新()；根.id='bpv-hero'（:108）；旧 `document.addEventListener('click', 排刷新, true)` 无；bpv-frame/load 触发原样 | PASS（静态+hero smoke） |
| GLM#6 makeSessionSync 稳定排序 | Object.keys.sort 稳定序；多命中 diag 一条 | client.js:170-182：`let current=null,cwd=null,mainHits=0`；`for (const key of Object.keys(byId).sort())`；mainHits++；`if (current === null)` 才赋 id/cwd；`if (mainHits > 1) diag('nav-sessions-multi-mainview', …)`（diag 定义 :68 三参）；原 for…in 无 | PASS（静态+session smoke） |

## 3. 本轮独立静态断言（28/28 PASS，exit 0）

- 脚本 %TEMP%\w11p2-verify-static.js（自写）：对 142c048 基线 vs HEAD 读文件断言。
- F10：ops2 无 hooks 字面与 hooks: 属性、BpvOps2 对象仍在且版本/register 各 1、viewer 无 hooks.install、基线曾有 hooks 别名作历史对照。
- F11：共享 找模型 1 个定义 / 填档位(优先,effortSel,模型键) 1 个定义；`var 找模型/填档位 = function` 0；`填档位(` 4 次=1 定义+3 call 且三 call 全传 effortSel + modelSel.value（line 892/910/1649）；两 change handler 的三参闭包逐字在；prefill 初始 call 在；旧 bare listener / bare 调用无；helper 位于 读模型目录 与 operate 之间；优先→high→default 行在；找模型 calls 4 处（定义+shared+2 form 使用）。
- GLM#8：hero 恰 1 个 document click listener，guard 逐字在、旧无 guard 行无、根 id 在、frame/load 触发仍在。
- GLM#6：Object.keys(byId).sort() 1 次、for-in 0、mainHits 声明/自增/多命中断言在、current===null 才赋值、diag 3 参签名在。
- 范围：a15d68c 实现 diff name-status 恰 4 文件。

## 4. 重跑 writer P2 冒烟（未改源码）

- F11 helper smoke（%TEMP%\w11p2-helper-smoke.mjs）：priority high→high、显式 priority low→low、missing model→「先选模型」disabled、no efforts→「该模型无思考档位」disabled、empty→先选模型；**F11 helper smoke PASS**。
- GLM#6 session smoke（w11p2-session-sync-smoke.mjs）：byId 插入序 z,a 且两 mainView→选字典序 a + diag 1 条 nav-sessions-multi-mainview；单 mainView→a 无 diag；无命中→null；**GLM#6 smoke PASS**。
- hero click smoke（w11p2-hero-click-smoke.mjs）：外部 click getTree 增 0；.bpc 内 +1；内两次合并 +2；null target 不刷新；**hero click guard smoke PASS**。
- writer 静态（w11p2-static-check.mjs）22 PASS 0 FAIL；writer inline check（w11p2-check.mjs）inline#1 5580 / inline#2 69386 字符 OK。

## 5. 资源纪律与差异范围

| 检查 | 结果 |
|---|---|
| 4 文件 × setInterval/setTimeout/requestAnimationFrame/MutationObserver/EventSource/WebSocket/XMLHttpRequest/fetch(/innerHTML/localStorage/sessionStorage/addEventListener/document.hidden/querySelector(/eval( 基线→HEAD 计数 | **全部持平** |
| 新增行危险词 | 仅 3 个 addEventListener 字面=既有 hero click listener 改写为带 guard + 两 model change listener 改三参闭包，总计数不增；无新 timer/observer/network |
| 其它 | 仅 P2 4 项（hunk 全落 viewer 4、client 3、hero 2、ops2 3）；未动 P0/P1 |

## 6. 边界 / 非阻断

- t163 review PASS、无 findings。本 P2 4 项皆为清理/重构/收窄，不改变既有成功路径。F11 的等价性以静态同体 + helper smoke 覆盖，无浏览器实交互重跑。
- 未做（本轮未起 server/viewer/host）：真浏览器：F10 面板实际注册、F11 两表单 UI 交互、GLM#8 真实事件、GLM#6 真 sessions 服务。本轮仅 node --check/内联、静态 28、重跑 writer 三个 VM 冒烟与静态 22。
- 未改代码、未触碰真实项目；重跑脚本仅读工作树。

## 7. 判定

**PASS —— p11/reviewfix P2（142c048..98fd00f）机械面全过：3 JS + 2 inline node --check exit0；diff 仅 4 实现文件 +54/−67 与 review docs；F10/F11/GLM#8/GLM#6 逐项静态 28/28 PASS + 三个 writer VM 冒烟 PASS；危险 API 计数全持平。可进合并流程；真浏览器留盲验。**
