# P4 LOW 顺修批机械验证（p4-lows-verify，t70）

- 执行：t70 executor-ds（2026-12-21）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p4-lows，分支 p4/lows，尖 8fcf4b5（t69 review）；master / merge-base = b0e52d6。
- 范围：机械验证（不改代码）——node --check 3 文件、diff 所有权、5 条 LOW 逐条对位（独立静态断言）、资源纪律 grep master→HEAD 对比。浏览器/UIA 回归未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p4/lows，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-inbox.js / viewer-addplus.js / viewer-files.js 逐个 exit 0，连跑 2 轮（exit0 ×6）。
- 所有权：master...HEAD（报告前）= M assets/viewer-addplus.js (19/1)、M assets/viewer-files.js (11/6)、M assets/viewer-inbox.js (2/1)、A docs/lows-fix.md (55/0)、A docs/p4-lows-review.md (31/0)；viewer.html / index.js / client.js / package.json / 其它 assets 零 diff；worktree clean；git diff --check exit 0；git diff -U0 共 7 hunks（inbox 1 / addplus 3 / files 3）。
- 5 条 LOW 逐条对位全部 PASS：I-L1、J-L1、J-L2、F-LOW-1、F-LOW-2（§3）；独立静态断言脚本 59 项全过（exit 0）。
- 资源纪律无新增危险 API：master→HEAD 只有 J-L1 注释引入 innerHTML 字样 +1（剥注释后 addplus 可执行 innerHTML 由 1→0）、J-L2 要求的 pagehide once addEventListener +1；其余禁型计数（setInterval/setTimeout/EventSource/WebSocket/MutationObserver/IntersectionObserver/insertAdjacentHTML/outerHTML/document.write/eval(/XMLHttpRequest/sendBeacon）逐个持平。新增行中命中禁型的只有 J-L1 注释行。
- findings：无阻塞。注记 1：t69 review 文档把 F-LOW-1 的 预览释放(false) 行号写成 :390，实际落盘 :393（t68 lows-fix.md 写 :393 正确，代码位置正确）——纯文档行号漂移，不改判。

## 1. 语法与 diff 卫生

| 项 | 结果 |
|---|---|
| node --check assets/viewer-inbox.js / assets/viewer-addplus.js / assets/viewer-files.js（第 1 轮） | exit 0 ×3 |
| 同上（第 2 轮） | exit 0 ×3 |
| git diff --check master...HEAD | exit 0（无 whitespace 错误） |
| git status --porcelain（提交本报告前） | 空 |
| git diff -U0 master...HEAD -- assets hunk 头 | addplus: @@ -257 +257,7 @@ / @@ -274,0 +281 @@ / @@ -277,0 +285,11 @@；files: @@ -245,5 +245,9 @@ / @@ -365 +369 @@ / @@ -388,0 +393 @@；inbox: @@ -92 +92,2 @@ |

## 2. 文件所有权（验证对象 8fcf4b5，本报告提交前）

`git diff --name-status master...HEAD`：

    M    assets/viewer-addplus.js   (19/1)
    M    assets/viewer-files.js     (11/6)
    M    assets/viewer-inbox.js     (2/1)
    A    docs/lows-fix.md           (55/0)
    A    docs/p4-lows-review.md     (31/0)

- `git diff --name-only master...HEAD -- assets` → 恰 3 个指定 assets（inbox/addplus/files）；其它既有资产零 diff。
- `git diff --name-only master...HEAD -- viewer.html index.js client.js package.json` → 空。
- t68 报「4 文件 +87/-8」= 3 assets (+32/-8) + docs/lows-fix (+55)；t69 review 另加 docs/p4-lows-review (+31)。数字对得上。
- 逐条对位只在 7 个 hunk 内（见 §1）；无越界修改。

## 3. 5 条 LOW 逐条对位（对照 p2-inbox-review §6 I-L1 / p2-addplus-review §6 J-L1·J-L2 / p2-files-review §6 LOW-1·LOW-2 原文）

| # | 原 finding（摘要） | master → HEAD 对位证据 | 判定 |
|---|---|---|---|
| I-L1 | inbox 签名 :92 五元缺 卡.offsetHeight：锚卡变高而 件们/编号/左上宽不变 → 签同不重画 → 坞 top 落旧卡底 | master 签 = [件们, 管.编号, 卡.offsetLeft, 卡.offsetTop, 卡.offsetWidth]（5 元）；HEAD :93 = 同数组末尾加 卡.offsetHeight（6 元，静态断言逐字段）；整文件唯一 `var 签 = JSON.stringify`；:101 坞 top 仍用 卡.offsetTop + 卡.offsetHeight；:92 注释标 I-L1；inbox 文件仅 1 hunk | PASS |
| J-L1 | addplus :257 空钮用常量 innerHTML（i+span 静态串）偏离全 textContent 纪律 | master `空钮.innerHTML = '<i>＋</i><span>加第一个节点</span>';`；HEAD :257 注释 + :258-263 createElement('i') textContent '＋' → createElement('span') textContent '加第一个节点' → appendChild(空I) → appendChild(空字)（顺序/文本/结构同原）；剥注释后 addplus 无 `.innerHTML =`（可执行 innerHTML 1→0）；仅 1 个 J-L1 hunk | PASS |
| J-L2 | addplus 全模块无 pagehide 收场（observer 不断、钮不摘） | HEAD :281 `window.addEventListener('pagehide', 收场, { once: true });` 恰 1 处（master 0）；:285-294 收场()：观察器.disconnect() + 观察器=null；根钮.remove()、空钮.remove()、for(var k in 卡钮们) 卡钮们[k].remove()；卡钮们={}；根钮=null; 空钮=null;（变量 :23-26 既有同名声明）；J-L2 两个新增 hunk 与 J-L1 hunk 之外无其它改动 | PASS |
| F-LOW-1 | files :365 预览释放(false) 在网格清空 :388 之前 → 旧卡仍 isConnected，上一代 preview entries 滞留 | HEAD :369 读() 里只留 `撤链接();`（仍在 fetch 前）；:392 while 清网格 → :393 `预览释放(false);` → :394-396 append 新卡。剥注释后 读() 内 预览释放(false) 恰 1 处且位于 清网格之后 / append 之前 / fetch 之后；master 旧序 预览释放(false); 撤链接(); 仍在 master 对照；竞态守卫行逐行等值 master（revision / controller.abort() / rev !== revision / rev === revision / 新控制器() / new URLSearchParams(params)）；files 仅 3 hunk | PASS |
| F-LOW-2 | files :245-248 url 类卡仍渲染「定位」钮 → POST artifact-reveal 带 undefined path 报错 | HEAD :246 `钮.appendChild(开);` 无条件且在 if 之前；:247-253 `if (!item.url) {` 块内才 createElement('button') 造「定位」、textContent '定位'、click→定位(item)、`钮.appendChild(位);`；if 块前后均无 定位(item)/appendChild(位)；「打开」与 打开(item) 保持；master 原为 `钮.appendChild(开); 钮.appendChild(位);` 无条件；files 的 F-LOW-2 hunk 到 :253 为止 | PASS |

补充：I-L1 原 finding 位置写 :92；HEAD 注释在 :92、签在 :93（同设计/修复记录 :92-93）。J-L1 原 finding 位置 :257；HEAD 同一位置改注释+6 行实现。行号与 t68 lows-fix.md 一致（除 t69 review 的 :390 笔误，见 §0 注记）。

## 4. 资源纪律 grep（master → HEAD，三文件逐个比对）

| 模式 | inbox | addplus | files |
|---|---|---|---|
| setInterval / setTimeout / EventSource / WebSocket | 持平 / 持平 / 持平 / 持平 | 同左 | 同左 |
| MutationObserver / IntersectionObserver | 持平 / 持平 | 持平 / 持平 | 持平 / 持平 |
| insertAdjacentHTML / outerHTML / document.write / eval( / XMLHttpRequest / sendBeacon | 持平（均 0） | 同左 | 同左 |
| innerHTML（raw → 含注释） | 1→1（持平） | 1→2（+1 仅 J-L1 注释行） | 0→0 |
| innerHTML（剥注释可执行） | 不变 | 1→0（J-L1 移除赋值） | 不变 |
| addEventListener | 持平 | 7→8（+1 = pagehide once，J-L2 要求） | 持平 |
| pagehide | 持平 | 0→2（+1 注释 +1 代码监听） | 持平 |
| fetch( | 0→0 | 1→1 | 3→3 |

- 新增行（git diff -U0 的 + 行）中命中禁型/危险词的只有 1 行：J-L1 注释（含 innerHTML 字样，非赋值）。无新增可执行禁型调用、无新定时器/连接/观察器；唯一新增 addEventListener 是设计要求的 pagehide once。
- 既有禁型字面命中全在 header 注释（以及既有 MutationObserver/IntersectionObserver 构造，基线既有，计数不变）。

## 5. 独立静态断言（t70 自建脚本）

- 脚本：%TEMP%\p4-lows-verify-static.mjs（未入库）；用 git show master:<file> 取基线、读 HEAD 文件，assert 断言 59 项全过（STATIC ASSERTIONS PASSED: 59 checks，exit 0）。
- 55 项要点：所有权精确集合；numstat / hunk 数；I-L1 六元字段逐项；J-L1 无 .innerHTML= 赋值 + createElement/textContent 同构/顺序/全文件唯一；J-L2 pagehide once 恰 1 + 收场 9 个组成件；F-LOW-1 读() 内 预览释放(false) 唯一且在清网格后/append 前、撤链接仍在 fetch 前、6 类竞态守卫行等值 master；F-LOW-2 打开无条件、定位造钮与 append 全在 if(!item.url) 内、if 外无定位；资源计数相等与 delta 恰 ['B:addEventListener:+1','B:innerHTML:+1','B:pagehide:+2']；新增行命中禁型只有 J-L1 注释；added 无 .innerHTML=。

## 6. 边界 / 未验项

- 未做：浏览器/UIA/真实网络回归（5 条修复的运行时表现：I-L1 坞重定位、空钮 DOM 外观、pagehide 收场、文件廊预览回收与 url 卡按钮）。本轮纯机械，未起 viewer、未触碰 Blueprint 项目或现场。
- 未改源码；本轮唯一产物=本报告 docs/p4-lows-verify.md（commit 到 p4/lows，仅 docs 新增）。
- 结论依据：t69 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 7. 判定

**PASS —— p4/lows（对象尖 8fcf4b5）机械面全过：node --check 3 文件 exit0 ×2 轮；diff 仅 3 assets + docs（inbox +2/-1、addplus +19/-1、files +11/-6）；I-L1/J-L1/J-L2/F-LOW-1/F-LOW-2 逐条对位 PASS（静态断言 59 项 exit0）；资源纪律无新增。可进合并流程。**
