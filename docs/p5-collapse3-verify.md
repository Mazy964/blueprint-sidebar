# P4·O 修2 重线修复机械验证（p5-collapse3-verify，t92）

- 执行：t92 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p5-collapse3，分支 p5/collapse3，尖 7983d99（t91 review）；master d002323，merge-base e034db9（修2 基线）。
- 范围：机械验证（不改代码）——node --check、viewer 内联编译、文件所有权、t90/t91 修复判据静态对位、style 注入独立 VM、旧 API/wrapper/真台树 回归、资源纪律 grep。真机 UIA/视觉盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p5/collapse3，仅 docs 新增）；未改源码、未起服务、未触碰真实项目/localStorage。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-collapse.js（163 行 / 9128 B / blob 3856b24…）×2 exit 0；git diff --check exit 0。
- 内联编译：viewer.html 两段内联（inline#1 行326起 5478 字符；inline#2 行423起 68267 字符）node --check exit 0（OK:2，合计 73745 字符）；viewer.html 本次零 diff。
- 所有权（master d002323...HEAD）：M assets/viewer-collapse.js (28/2)、A docs/p5-collapse3-fix.md (42/0)、A docs/p5-collapse3-review.md (53/0)；viewer.html / index.js / client.js / package.json 零 diff；assets 仅此 1 文件；3 hunks；worktree clean。
- 修复判据静态+VM PASS：选择器字面逐字 `#wires > path:not([data-canvas-wire]):not([data-keep]):not([data-cross]) { display: none !important; }`；注折叠样式 创建 style#bpv-collapse-style（createElement+textContent，已存在 id 即 return，head 缺则 documentElement）并初始化调用；幂等/异常守卫在；旧 wrapper/API 保持。
- 独立复核：静态断言 51 项 exit0；style VM 25 项 exit0；旧 API VM 回归 60 项 exit0；wrapper VM 49 项 exit0；import 真 台树.js 复验仍 PASS（8/8）。
- 上游真源抽样：宿主线 :1130-1131 带 data-canvas-wire（图纸 :1118）；kidsOf 旧 bez :1095-1099→:1062-1066 无三属性；goalL :1082 宿主时 :1029 continue；previous :1092 台树.js 不产；选线 :1260-1266 data-cross；区框 :1106-1110 rect/text data-keep → 选择器只命中 kidsOf 旧曲线。
- 资源纪律：master→HEAD 两文件禁型计数全部持平（setInterval/setTimeout/EventSource/WebSocket/MutationObserver/IntersectionObserver/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/fetch(/XMLHttpRequest/sendBeacon/addEventListener/requestAnimationFrame）；新增 + 行无禁型；新增仅是 1 个静态 style 元素。
- findings：无阻断。非阻断（t91 review §4 已记）：①CSS 抑制而非 canvas 根修；②未来若出现无 data-canvas-wire/data-keep/data-cross 的合法 path 会被连带隐藏，需再核；③data-canvas-wire 属 canvas 内部命名约定，升级需复验。
- 注记（非 finding）：t91 review §5 写 collapse.js 「+30−2」——git --stat 的 30 是改动行总数；numstat 实为 +28/−2（与 t90 的 2 files +70/−2 = 28+42 一致），纯算术笔误。

## 1. 语法 / 内联 / diff 卫生

| 项 | 结果 |
|---|---|
| node --check assets/viewer-collapse.js（163 行，9128 B，blob 3856b249b50a8a8062da9eed8ae14a56c2e9b956） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 326 起 5478 字符）exit 0；inline#2（行 423 起 68267 字符）exit 0；OK:2 |
| git diff --check master...HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| git diff -U0 master...HEAD -- assets hunk 头 | 3 hunks：@@ -1 +1 @@ / @@ -9 +9,4 @@ / @@ -132,0 +136,23 @@（删除 2 行均为注释行，无代码删除） |

## 2. 文件所有权（验证对象 7983d99，本报告提交前）

`git diff --name-status master...HEAD`：

    M    assets/viewer-collapse.js     (28/2)
    A    docs/p5-collapse3-fix.md     (42/0)
    A    docs/p5-collapse3-review.md  (53/0)

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-collapse.js（其它既有 assets 零 diff）。
- `git diff --name-only master...HEAD -- viewer.html index.js client.js package.json` → 空。
- 基线 e034db9（merge p5/collapse2）；master d002323；本分支相对 master 只含 t90 修2（42fcc59）+ t91 review（7983d99）。
- 与 e034db9..HEAD 相同：collapse +28/−2、fix +42、review +53（合计 +123/−2）。

## 3. 修复判据逐条对位（t90/t91）

### 3.1 选择器精确性（对照已安装 client.js 真源，只读）

| #wires 内 path 来源 | 真源行 | 属性 | 选择器结果 |
|---|---|---|---|
| 宿主 排台树 线 | :1130-1131（:1116 循环；:1118 图纸=!!宿主.连线们） | data-canvas-wire（仅 图纸 时） + data-from/to/tint/vertical/elbow | 保留 |
| kidsOf 旧父子 bez | :1095-1099 → bez :1062-1066 | 仅 data-from/data-to + stroke/stroke-width（无三属性） | 隐藏（目的） |
| goalL 配对线 | :1082 → 宿主时 :1029 continue（不建 ngbrick） | 无（不产生） | 不适用 |
| previous 接续线 | :1092 | 无（台树.js 不产 previous） | 不适用 |
| 画选线 | :1260-1266 | data-cross | 保留（且 viewer 未传 选中线 → 当前不产） |
| 区框 | :1106-1110 | rect/text data-keep（非 path） | 不被 path 选择器命中 |

- 选择器字面（viewer-collapse.js:145 重线屏蔽）逐字 = `#wires > path:not([data-canvas-wire]):not([data-keep]):not([data-cross]) { display: none !important; }`；全文件该串恰 1 处、display:none 规则恰 1 条。
- 只选 #wires 的**直接子** path；VM truth table：kidsOf bez({data-from,data-to})→隐藏；带 data-canvas-wire / data-keep / data-cross 任一 →保留；rect→不适用；非直接子 path→不命中。

### 3.2 style 注入（viewer-collapse.js:145-159）与幂等

| 判据 | 落盘/VM 证据 | 判定 |
|---|---|---|
| 单 style#bpv-collapse-style | :151-152 createElement('style') + id；VM：首次 init createElement 恰 1 次（STYLE）、head.children 恰 1、id 匹配 | PASS |
| 规则文本 | :153 textContent = 重线屏蔽；VM：textContent 与上面的选择器字面逐字相等（===） | PASS |
| 挂 head，缺则 documentElement | :154 (document.head || document.documentElement).appendChild(样式)；VM：有 head 只进 head（root 空）；head=null 时进 documentElement | PASS |
| 幂等（id 查重） | :149 getElementById('bpv-collapse-style') 即 return；VM：删除 BpvCollapse 再跑（绕过模块级早退）→ 仍无第二次 createElement、head 仍 1 个；预置同 id style → createElement 0 次、旧 textContent 保持 'OLD' | PASS |
| 幂等（模块级） | 模块 :28 if (window.BpvCollapse) return；VM：重复 run 无副作用 | PASS |
| 守卫/容错 | :148 getElementById 非函数即 return；:150 createElement 非函数即 return；:147-155 try/catch；:158 初始化调用亦 try/catch；VM：document={} 或无 createElement → 不抛、BpvCollapse 仍暴露 | PASS |
| 初始化顺序 | :158 try { 注折叠样式(); } 在 :159 try { 装台树(); } 之前；两行都在主 try 内 | PASS |
| 不破旧逻辑 | :75-134 先后/填层级/装台树 原样在（函数各 1）；:29/61-67 BpvCollapse API 原样在；diff 仅 2 行注释删除 + 1 段样式新增 | PASS |
| 规则驻留 | 静态 style 挂在 head，不随 #wires.innerHTML 重写而消失（MirrorRender :1134 只改 wires）；无 JS 一次性格外动作 | PASS（静态） |

### 3.3 style VM 复核 — 25 项 exit0（STYLE VM ASSERTIONS PASSED: 25 checks）

- 自建最小 dom 桩（head/documentElement/appendChild/getElementById/createElement）；覆盖：首次恰 1 style / 文本逐字 / append head 一次 / root 不重复；重复 run 幂等；删 BpvCollapse 重 init 由 id 查重阻止再建；预置既有 style 不动；head 缺失 fallback；document 缺 getElementById/createElement 不抛且 API 仍在；选择器 truth table（见 §3.1）；初始化同时仍完成 台树 包装（wrapper marker）。

### 3.4 旧验回归（路径换到 collapse3 后重跑）

- 旧 BpvCollapse API VM：60 项 exit0（键/折们/存折/清/项目隔离/坏 JSON/异常/幂等，同 t83 用例）。
- 旧 wrapper VM：49 项 exit0（填层级 children 排序/roots/兜底/灰卡/幂等/缺席不抛）。
- import 真 canvas 台树.js：修前 8 节点 children 全空 roots 8 → wrap 后 N1.children=[N3,N2,N10,方案:S1:k1]、roots=根们 [N4,N1]、walk 8/8 恰一次 → 仍 PASS。
- 本轮静态断言 51 项 exit0（STATIC ASSERTIONS PASSED: 51 checks）：所有权/numstat/hunk/注释删除/选择器字面/注入点/旧功能/资源增量。

## 4. 资源纪律 grep（master→HEAD）

| 模式 | viewer-collapse.js（HEAD） | 与 master |
|---|---|---|
| setInterval / setTimeout / EventSource / WebSocket | 0 / 0 / 1（仅头注释 :21） / 0 | 持平 |
| MutationObserver / IntersectionObserver / innerHTML / outerHTML / insertAdjacentHTML / document.write / eval( | 0（全部） | 持平 |
| fetch( / XMLHttpRequest / sendBeacon / addEventListener / requestAnimationFrame | 0（全部） | 持平 |
| document.createElement / getElementById 调用 | 仅注折叠样式内（:148-151）；新增 DOM 只为 1 个静态 style | 新增（本修目的） |

- `git diff -U0` 的 + 行中无任何禁型词；无新增定时器/观察器/监听器/连接/fetch；未使用 innerHTML；textContent 赋静态 CSS 串。
- 新增 DOM API 调用仅 document.getElementById/createElement/document.head|documentElement.appendChild（均在 :148-154 的 try 内）。

## 5. 边界 / 未验项 / 非阻断标注

- 未做：真浏览器/DSH viewer 的视觉盲验——部署后展开折叠，确认 #wires 每条父子边只剩 1 条 data-canvas-wire path、无旧 bez 重线、折叠把手/展开/折叠态保持仍正常（O1–O6 的实机体现）、选中线 data-cross 仍可见。本轮纯机械，未起 viewer、未触碰真实项目/localStorage。
- 非阻断（t91 review §4）：①CSS 抑制隐藏 kidsOf bez 而非 canvas 侧根修（canvas 只读，viewer 侧最小改动可接受）；②未来若新增无 data-canvas-wire/data-keep/data-cross 的合法 #wires>path 会被连带隐藏，需再核；③data-canvas-wire 是 canvas 内部命名约定（未成文 API），canvas 升级需复验。
- 静态抽样来源：@wbohui123/blueprint-canvas 2.0.10 client.js（只读，行号见 §3.1）；未改上游。
- 结论依据：t91 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 6. 判定

**PASS —— p5/collapse3（对象尖 7983d99）机械面全过：node --check module exit0 ×2 + viewer 内联 2 段 OK:2；所有权仅 viewer-collapse.js（28/2）+ 2 docs；选择器字面/来源审计/注折叠样式/幂等/旧 API/wrapper/真台树 回归（style VM 25 + API 60 + wrapper 49 + static 51）全过；资源纪律无新增禁型。可进合并流程；实机视觉盲验留部署后。**
