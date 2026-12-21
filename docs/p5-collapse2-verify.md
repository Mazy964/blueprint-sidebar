# P4·O 修 折叠修复机械验证（p5-collapse2-verify，t89）

- 执行：t89 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p5-collapse2，分支 p5/collapse2，尖 3cea45b（t88 review）；master 6dabd23，merge-base 03be655（修复基线）。
- 范围：机械验证（不改代码）——node --check、viewer 内联编译、文件所有权、t87 修复要点/原设计 O1–O6 的静态对位、wrapper 独立 VM 复核、资源纪律 grep。真机 UIA/视觉盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p5/collapse2，仅 docs 新增）；未改源码、未起服务、未触碰真实项目/localStorage。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-collapse.js（137 行 / 6992 B / blob 1753174…）×2 exit 0；node --check assets/viewer-guide.js（300 行 / 15460 B / blob 76ecfbe…）×2 exit 0；git diff --check exit 0。
- 内联编译：viewer.html 两段内联（inline#1 行326起 5478 字符；inline#2 行423起 68267 字符）node --check exit 0（OK:2，合计 73745 字符）。viewer.html 本次零 diff（保留已合入的 collapse opts）。
- 所有权（master 6dabd23...HEAD）：M assets/viewer-collapse.js (72/2)、M assets/viewer-guide.js (6/3)、A docs/p5-collapse2-review.md (79/0)；viewer.html / index.js / client.js / package.json 零 diff；assets 仅这 2 文件；各 3 hunks；worktree clean。
- 修复要点静态+VM PASS：初始化包 __BpView.台树（幂等 __bpvCollapseWrap / 缺席不抛 / 不碰 排台树）；按 上一层 重建 children（先后=序→号 numeric）、roots=根们.slice()（缺 根们 兜底）、重置旧 children、不使用 下一层们；旧 BpvCollapse API 保持。
- 独立复核：静态断言 65 项 exit0；旧 API VM 回归 60 项 exit0；wrapper VM 49 项 exit0；import 真 canvas 台树.js 8 节点（含 方案:S1:k1 灰卡）：修前 children 全空 / roots=全 8 → wrap 后 N1.children=[N3,N2,N10,方案:S1:k1]、roots=根们 [N4,N1]、walk 覆盖 8/8 恰一次。
- guide：page1 +「插槽」条、page2 +「折叠」「继承上下文」条；page2 缺口 = 「上游的「重置」钮、外部 run 页等。」；旧缺口串已消失；三页结构/条数不变。
- 资源纪律：两文件 master→HEAD 禁型计数持平（setInterval/setTimeout/EventSource/WebSocket/MutationObserver/IntersectionObserver/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/fetch(/XMLHttpRequest/sendBeacon）；新增 + 行无禁型；collapse 模块剥注释后禁型 0（raw EventSource=1 仅头注释 :18）；无新增 addEventListener/rAF/document 调用。
- findings：无阻断。**已知残余（非本轮 finding，t88 review §5 已记，需实机核实）**：children 变非空会唤醒 MirrorRender 旧 kidsOf 线循环（client.js:528 → :1095-1099），与 宿主.线们（:1116）并存可能重线；本轮未修（canvas 侧范围），机械只能确认两段源码存在，需实机盲验判可见性。
- 注记（非 finding）：t88 review §7 明细写 collapse +74−2 / guide +9−2，实际 numstat 为 72/2、6/3（= +78/−5，与 review §0 一致）；纯算术笔误。

## 1. 语法 / 内联 / diff 卫生

| 项 | 结果 |
|---|---|
| node --check assets/viewer-collapse.js（137 行，6992 B，blob 1753174ae94eaedc22cace18748f4ff607ea2956） | exit 0 ×2 |
| node --check assets/viewer-guide.js（300 行，15460 B，blob 76ecfbec45c2b24eab2dc032f487fb0480cac25d） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 326 起 5478 字符）exit 0；inline#2（行 423 起 68267 字符）exit 0；OK:2 |
| git diff --check master...HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| git diff -U0 master...HEAD -- assets hunk 头 | collapse 3 hunks：@@ -1 +1 @@ / @@ -5 +5,5 @@ / @@ -63,0 +68,66 @@；guide 3 hunks：@@ -26 +26,2 @@ / @@ -38 +39,3 @@ / @@ -40 +43 @@ |

## 2. 文件所有权（验证对象 3cea45b，本报告提交前）

`git diff --name-status master...HEAD`：

    M    assets/viewer-collapse.js   (72/2)
    M    assets/viewer-guide.js     (6/3)
    A    docs/p5-collapse2-review.md (79/0)

- `git diff --name-only master...HEAD -- assets` → 恰 viewer-collapse.js / viewer-guide.js 两个（其它既有 assets 零 diff）。
- `git diff --name-only master...HEAD -- viewer.html index.js client.js package.json` → 空。
- master=6dabd23（含已合入的 p5/collapse、p5/slot、p5/escstop、p5/inherit 等）；merge-base=03be655；本分支相对 master 只含 t87 修复（33684ff）+ t88 review（3cea45b）。
- viewer.html 内联编译用当前 HEAD（内容与 master 同）；挂载点 :115 仍原样（本次未改 viewer）。

## 3. 原问题 + 修复判据逐条对位（t87 要点 / t88 review / 原设计 O1–O6 静态面）

### 3.1 原问题取证（只读已安装 blueprint-canvas）

| 主张 | 真源 / 实测 |
|---|---|
| 台树 每节点 children:[] | 台树.js:52 节点字面量含 `children: [], parent: null`；:120 roots:全（全部卡 DFS） |
| 真孩子=children | client.js:477 `const 真孩子 = n => (n.children||[]).filter(c => byId[c]);`；把手条件 :977；walk :507-511 用 children |
| 修复前实测 | import 真 台树.js 喂 8 节点（含 方案:S1:k1）：children 全空、roots 长度 8、根们=[N4,N1] → 证明折叠把手不可现 |

### 3.2 修复判据对位

| 判据（t87 要点 / t88 复核） | 落盘证据（viewer-collapse.js HEAD 行） | 判定 |
|---|---|---|
| 初始化包 __BpView.台树 | :118-131 装台树()；:133 `try { 装台树(); } catch (e) { }`；:123-127 包 = function(raw){ var t=原(raw); try{填层级(t);}catch(e){} return t; } | PASS（静态+VM） |
| 幂等（__bpvCollapseWrap） | :121 `if (v.台树.__bpvCollapseWrap) return true;`；:128 `包.__bpvCollapseWrap = true;`；模块级 `if (window.BpvCollapse) return;` :25；VM：重复 run 同 wrapper；删 BpvCollapse 再 run 不重包/原函数不多调 | PASS |
| 缺席不抛 | :119-120 `if (!v || typeof v.台树 !== 'function') return false;`；VM：无 __BpView / 无 台树 → 不抛、BpvCollapse 可用、不新建 台树 | PASS |
| 不破坏 排台树 | 剥注释后代码不含 排台树；VM sentinel：wrap 后 __BpView.排台树 同一函数 | PASS |
| children 按 上一层 重建 | :84-116 填层级；:88 全节点 children=[] 先清旧；:90-98 按 上一层 归组（父不在/自指跳过）；:99-107 写 node_id 数组 | PASS（静态+VM） |
| 先后：序 → 号 numeric | :75-82 先后()：Number(a.序)-Number(b.序) 差；平局 localeCompare(...,{numeric:true})；VM fixture：序5(N3) 先于 序10(N2,N10)，同序 N2<N10，灰卡 序100000 最后 → N1.children=[N3,N2,N10,方案:S1:k1] | PASS |
| roots=根们 slice，缺则兜底 | :108 `if (Array.isArray(t.根们)) t.roots = t.根们.slice();`；:109-114 兜底（上一层==null 或父不在）→ 根 排序；VM：缺 根们 + GHOST 孤儿 → roots ['N4','N7','N1']；真 台树 roots=根们=['N4','N1'] | PASS |
| 不照抄 下一层们 | 剥注释后代码不含 下一层们（仅注释提及）；灰卡/并行组按 上一层；真台树+fixture：方案灰卡挂 N1 且只出现一次、walk 全节点恰一次 | PASS |
| 旧 BpvCollapse API 保持 | :29 PREFIX、:61-67 导出 {version:'collapse-v1', 键, 折们, 存折, 清} 全在；旧 API VM 回归 60 项 exit0（读同键/项目隔离/坏 JSON/异常兜底/幂等） | PASS |
| 回填失败不破渲染 | 包内 填层级 try/catch 后仍返回 t；VM：原函数返 null/非数组对象 → 原样返回不抛 | PASS（fail-open） |

### 3.3 guide 文案同步（viewer-guide.js）

| 判据 | HEAD 实读 | 判定 |
|---|---|---|
| page1（顶栏与项目）条们 +插槽 | :27 `「顶栏「插槽」：…」`，位于 名「顶栏与项目」段内；page1 其余 5 条不变 | PASS |
| page2（画布与节点砖）条们 +折叠 / +继承上下文 | :40 折叠 ▸／▾ 条；:41 继承上下文条；均位于 名「画布与节点砖」段内 | PASS |
| page2 缺口 更新 | :43 `"缺口": "上游的「重置」钮、外部 run 页等。"`；旧串「…插槽、子树折叠、继承上下文…」已不存；page1/page3 缺口未动；三页对象仍 3 个 | PASS |

### 3.4 原设计 O1–O6 的机械面（修复后状态）

| # | 判据 | 修复后机械面 | 判定 |
|---|---|---|---|
| O1 | 非总卡出现 .nknot 把手 | 「真孩子」依赖的 children 现由 wrap 补齐（:106），把手条件/总卡不折在 client.js:977/:505；真实 台树 输出 N1.children 非空 → 真孩子非空 | PASS（静态；实机 DOM 留盲验） |
| O2 | 折起后后代砖/连线消失、▾ | walk :507-511 沿 children 递归；连线过滤 :2094；折叠状态 toggle 在 MirrorRender :985-989 | PASS（静态；实机留盲验） |
| O3 | 展开恢复、▸ | 同上 toggle + :503 每次重读 折们 | PASS（静态；实机留盲验） |
| O4 | 折叠态本机记、跨 SSE 保持 | viewer.html:460-463 记 get/set localStorage（未改）；MirrorRender :475/:503 每次重读 | PASS（静态；实机留盲验） |
| O5 | 换项目互不串 | 键 :474 带 T.project；viewer :515 projectKey / :606 streamProject / :1736 getProject 链未改（本次 viewer diff 空） | PASS（静态） |
| O6 | 无回归/资源/清() 还原/差异范围 | 本轮 diff 仅 collapse.js + guide.js（+ review docs）；资源计数无新增禁型；BpvCollapse.清 旧 VM 60 项覆盖 | PASS（静态/VM；实机留盲验） |

## 4. 独立复核（t89 自建）

### 4.1 静态断言 — 65 项 exit0（STATIC ASSERTIONS PASSED: 65 checks）

- 所有权精确集合/numstat/hunk 数/status/diff-check；wrapper 文本要点（marker/guard/原调用/填层级）；children 重建/排序/roots/兜底；不使用 下一层们、不触 排台树；旧 API 导出；guide 三项；资源计数与增行。
- 文件脚本在 %TEMP%\p5-collapse2-verify-assert.mjs（未入库）。

### 4.2 wrapper VM — 49 项 exit0（WRAPPER VM ASSERTIONS PASSED: 49 checks）

- 环境：new Function('window','document','console', code)；document=Proxy（任何属性读取即抛 → 验证不碰 DOM）；window.__BpView.台树 = 记录原函数（返回 8 节点 fixture：2 根、3 个子、1 孙、1 灰卡；含旧 children 脏值/下一层们 干扰）。
- 覆盖：wrapper 替换+marker+排台树 sentinel 不动；原函数收 raw 单参 1 次；N1.children=[N3,N2,N10,方案:S1:k1]（序先后+号 numeric）；N4→[N5]；N5→[N6]；N6 旧 children ['N1'] 被清空；roots=根们 副本（非同一数组）；字段保留；walk 8/8 恰一次且序同；children 全是存在 node_id 字符串；重复 run 同 wrapper；删 BpvCollapse 再 run 不重包；缺 __BpView / 缺 台树 / 预标 __bpvCollapseWrap 不重复包；缺 根们 兜底含孤根并排序；原函数返 null/非数组 → 原样返回不抛。

### 4.3 旧 BpvCollapse API VM 回归 — 60 项 exit0（VM ASSERTIONS PASSED: 60 checks）

- 直接复用 t83 的 60 条 API 用例跑在 collapse2 的新模块（换文件路径）：键默认/显式/空、折们 合法/缺键/坏 JSON/非数组/null/getItem 抛、存折 Set/数组/null/setItem 抛、清 跨项目隔离/remove 抛、getProject 抛、localStorage getter 抛、BpvHost 缺席 no-op、幂等。

### 4.4 import 真 canvas 台树.js 实测（只读）

- 用真 台树(raw)（7 真节点 + 1 方案灰卡 方案:S1:k1）：修前 nodes=8、allChildrenEmpty=true、roots 长 8、根们=[N4,N1]、灰卡上一层=N1 → 复现原 bug。
- 喂入 wrap 后：N1.children=[N3,N2,N10,方案:S1:k1]；N4.children=[N5]；N5.children=[N6]；roots=[N4,N1]=根们；从 roots walk 覆盖 8/8 节点恰一次。
- 结论：与 t87 自验/真实 canvas 数据形状一致（本轮独立重跑）。

## 5. 资源纪律 grep（master→HEAD）

| 模式 | collapse.js | guide.js |
|---|---|---|
| setInterval / setTimeout / WebSocket / XMLHttpRequest / sendBeacon | 0 / 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 / 0 |
| EventSource | 1（仅头注释 :18「零 EventSource」）；剥注释 0 | 0 |
| MutationObserver / IntersectionObserver | 0 / 0 | 0 / 0 |
| innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( | 0 | 0 |
| fetch( / requestAnimationFrame / addEventListener / document.createElement | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |

- master→HEAD 禁型计数两文件全部持平（对照 git show master:file）；新增 + 行（3 hunks 每文件）无禁型命中；无新增 addEventListener/rAF/document 调用；剥注释后 collapse 代码禁型全 0（document. 也不含）。
- 本轮新代码只加：先后/填层级/装台树/包 与 guide 字符串；无网络/定时器/observer/存储新增（collapse 旧 localStorage 调用未增）。

## 6. 已知残余 / 边界

- **重线风险（t88 review §5，非阻断，未修）**：children 非空会点亮 MirrorRender 旧 kidsOf 线循环（client.js:528 → :1095-1099：对每个 kid 画 bez(me.execR→anchors[k].execL)），同时 宿主.线们（:1116，排台树 出的线）也存在 → 每条父子边可能两条不同形态线重叠。属 canvas 预存 dormant 循环被唤醒，彻底修需 canvas 侧加「宿主给线则跳过」闸或 viewer 侧换折叠实现；本轮不动代码，只如实带出。**须实机盲验确认可见性**。
- 未做：O1–O6 真机/UIA 盲验（.nknot 出现、点击折叠/展开后砖与线、SSE 后保持、项目切换、清() 后重画、折叠后 addplus/planreview/drag 回归）。本轮未起 viewer、未触碰真实项目或 localStorage。
- guide 未实际打开 dialog 核对渲染；本轮只做文案/page 归属静态核。
- 既有非阻断：填层级 失败 try/catch → 返回原扁平树（fail-open，折叠回到失效，渲染不坏）；先后 号 numeric 兜底比 canvas 原 序-only 更严（与注释意图一致）；guide 插槽条 仅关键词对位（review 已记）。
- 结论依据：t88 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 7. 判定

**PASS —— p5/collapse2（对象尖 3cea45b）机械面全过：node --check 2 文件 exit0 ×2 + viewer 内联 2 段 OK:2；所有权仅 collapse/guide 两 assets 修改（72/2、6/3）+ review docs；修复判据静态 65 + VM 49 + API 回归 60 全过（含 import 真 台树.js 复验）；资源纪律无新增。已知残余：children 唤醒 canvas 旧 kidsOf 线循环可能重线，留实机盲验/后续立项（t88 §5）。**
