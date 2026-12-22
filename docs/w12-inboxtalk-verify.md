# W12·N 对总管说机械验证（w12-inboxtalk-verify，t168）

- 执行：t168 executor-ds2（2026-12-22）。对象：worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p12-inboxtalk`，分支 `p12/inboxtalk`；W12-N 实现 `93595db`（138 行 / 7101 B）、review `b83cea5`，基线 `a8d3d94`（v42）。验证时分支尖 `541f20f`（t170 W12·V 后置 docs-only commit，仅新增 docs/w12-coreflow-verify.md 343 行，不属本任务；module blob 未变）。
- 范围：机械验证（不改代码）——`node --check assets/viewer-inboxtalk.js` ×2、viewer v42 两段内联 script 编译、文件所有权、设计 N1–N5（独立静态断言 60 + DOM 桩行为 49 + CSS 逐字对图 843 chars）、资源纪律 grep。**未跑**真实浏览器点击/Network/焦点/IME 真事件；t166 的 VM DOM 34/34 与 t167 review PASS 仅作旁证引用，不声称本轮复测。
- 本轮唯一产物 = 本报告（commit 到 `p12/inboxtalk`，仅 docs 新增）；未改任何源码、未起服务、未动现场。

## 0. 结论一页

**PASS（机械面全过；N1–N5 逐条对位；0 阻断 findings；2 条非阻断标注沿 t167）**

- 语法：`node --check assets/viewer-inboxtalk.js` ×2 → exit 0；viewer.html 内联 2 段各 exit 0（5580 chars / 96 行；69386 chars / 1350 行）；scriptTags=34（2 内联 + 32 外链）。
- 所有权（W12-N 范围 a8d3d94..b83cea5）= A `assets/viewer-inboxtalk.js` 138/0 + A `docs/w12-inboxtalk-design.md` 125/0 + A `docs/w12-inboxtalk-review.md` 45/0 + A `docs/blueprint-parity-infoflow.md` 49/0（W12-I docs，8db4a07 自己一档）；**viewer.html 零 diff、:131 挂载行 baseline==HEAD 原样且唯一**；assets 外无代码改动；`git diff --check` exit 0。
- DOM 桩行为 49 项：N1 footer 追加末尾/属性齐/幂等/重建补回（MO + bpv-frame）/无 inbox→later/无自动 focus；N2 空话 0 POST、trim、20k slice、忙双 disabled+重建新控件仍 disabled；N3 成功 loadTree 快照 P1 恰 1 次 + status 已对总管说（编号）+ 清输入、切走弃重读弃 status；N4 失败/拒绝保留输入+focus、可重试、Enter/Shift+Enter/IME/229 守卫、inbox 行事件不破；N5 1×style+1×MO+2 窗口监听、pagehide disconnect、无 MO fallback、host 缺任一接口 no-op。
- CSS：注入 style#bpv-inboxtalk-style 的 textContent **与设计 §2.5 逐字相等（843 chars）**；仅 1×style。
- 资源：0 自有 fetch/timer/rAF/EventSource/WebSocket/存储/eval；innerHTML 仅注释 1 处（code 0）；MutationObserver code 2（typeof + new，恰 1 实例）；addEventListener 4（textarea keydown + button click + window bpv-frame + window pagehide）；createElement 4（style/footer/textarea/button）；textContent code 2。
- 独立断言合计 **109 项 exit 0**（static 60 + DOM 49）；内联编译 OK 2/2。
- findings：0 阻断。非阻断 2 条沿 t167（slice+maxlength 双保险、发送钮无 aria-label 用 textContent 可读名）。

## 1. 语法 / 内联编译 / diff 卫生

| 项 | 结果 |
|---|---|
| `node --check assets/viewer-inboxtalk.js`（第 1 轮 / 第 2 轮） | exit 0 ×2 |
| viewer.html 内联 script 抽取 | 2 块（5580 chars / 96 行；69386 chars / 1350 行）；全文件 34 个 `<script` = 2 内联 + 32 外链 |
| 两段内联 `node --check` | exit 0 ×2（OK 2/2） |
| `git diff --check a8d3d94..HEAD` | exit 0（无 whitespace 告警） |
| `git status --porcelain`（写报告前） | 空 |
| 模块 | 138 行 / 7101 B / 无尾随空白 / IIFE 收尾 |
| 分支 diff | 全部为新增档（无修改既有文件/无删除） |

## 2. 文件所有权（验证对象 W12-N：93595db + b83cea5；写报告前）

`git diff --name-status a8d3d94..b83cea5` + `--numstat`：

    A  assets/viewer-inboxtalk.js      138/0   (7101 B)
    A  docs/w12-inboxtalk-design.md     125/0
    A  docs/w12-inboxtalk-review.md      45/0
    A  docs/blueprint-parity-infoflow.md  49/0   (W12-I docs, 8db4a07)

- commit 分解：`ba4ff13` 仅 design；`8db4a07` 仅 docs/blueprint-parity-infoflow.md（W12-I）；`93595db` 仅 assets/viewer-inboxtalk.js；`b83cea5` 仅 review。父链：`ba4ff13^`==a8d3d94、`93595db^`==8db4a07、`b83cea5^`==93595db。
- `git diff --name-only a8d3d94..b83cea5 -- viewer.html index.js client.js package.json install.ps1 README.md CHANGELOG.md` → 空；**viewer.html 完全未动**（:131 挂载点 v42 既有）；assets 仅新增 viewer-inboxtalk.js。
- 挂载：viewer.html:131 = `<script defer src="/blueprint-view/assets/viewer-inboxtalk.js" onerror="/* P10 模块未合并：静默 */"></script>`，与 a8d3d94:131 逐字相同、全文件恰 1 处。
- 验证时 HEAD `541f20f` = b83cea5 + `docs/w12-coreflow-verify.md`（t170 W12·V docs-only）；`git diff --name-only b83cea5..HEAD -- assets viewer.html` 空 → W12-N 模块 blob 与 93595db 一致；post-review 提交不属本任务。本报告 commit 在其上新增 docs/w12-inboxtalk-verify.md。

## 3. N1–N5 逐条对位（设计 §4 原文判据；机械侧 + DOM 桩）

| # | 判据 | 本轮机械证据 | 判定 |
|---|---|---|---|
| N1 | 追加/幂等 | DOM 桩：有 `.bpv-inbox`（含既有 head + row）时 `footer#bpv-inboxtalk.bpv-inboxtalk` 追加为最后 child（3 child 顺序 head,row,footer）；footer 内 `textarea#bpv-inboxtalk-input` + `button#bpv-inboxtalk-send`；textarea rows=1、placeholder 对总管说…、aria-label 对总管说、maxlength 20000、value 空、enabled；button type=button、textContent 发送、enabled；each 1 listener；创建恰 4 元素（style/footer/textarea/button），无自动 focus。refresh + 重载幂等（仍 1 footer/1 style/1 MO，created 不增）。移除 inbox 后新建 + fireMO：微任务前无 footer → 微任务后追加为新 inbox 末 child、doc 仅 1 个 footer、+3 元素；bpv-frame 重建同补回；3 次 fireMO 合 1 次完整追加；无 `.bpv-inbox` 时不创建 footer（初始 doc.created 仅 style=1）→ 后挂 inbox fireMO 即补；无 MO 环境初始追加 + bpv-frame 重建也通；既有 head/row 引用不变、inbox listeners 0、row click 事件照常触发。 | PASS |
| N2 | 契约 | DOM 桩：空白输入 click → 0 次 平台操作、无 status、focus 1、enabled；有效输入「  你好 总管  」→ 恰 1 次 `平台操作({动作:'对总管说',话:'你好 总管'})`（trim）；pending 中 textarea+button disabled、click+Enter 不重入（仍 1 次）；pending 中 inbox 重建 → 新 footer 两个控件仍 disabled；成功 resolve 后 re-enable；20005 个 x → 话恰前 20000（slice(0,20000)）；无项目 → status「先选中一个项目」warn、0 平台调用、输入保留；模板 100% `host.平台操作` 唯一调用点。 | PASS |
| N3 | 成功 | DOM 桩：pending 中重建、resolve {编号:'N7',会话:'S1'} → 新旧输入都清空、新控件 re-enable、`loadTree('P1')` 恰 1 次（项目快照）且 status 末项 = `['已对总管说（N7）','success']`；再次成功（编号 N8）→ input 清空、loadTree +1、status 已对总管说（N8）；loadTree 返回 false → 调用 1 次但无 success status、input 仍清空；getProject 在等待中由 P1→P2 → input 清空且 re-enabled，但 loadTree 0 次、无新 status（W11 快照守卫）。 | PASS |
| N4 | 失败/不破 | DOM 桩：平台回 `{ok:false,message:'炸了'}` → status error、input 保留「保留我」、focus +1、两个控件 re-enable、无 loadTree；随后重试成功 N9 → 清空+loadTree+status；平台 reject Error('网络炸了') → catch 成 {ok:false,message} → status error、input 保留、focus、无 loadTree；无项目 warn 已在 N2 测。键：Enter → preventDefault 且发送、清空；Shift+Enter → 不 preventDefault、不发送、值保留；isComposing → 不发不 preventDefault；keyCode 229 → 不发不 preventDefault；非 Enter → 不发。inbox 既有 row click 仍触发、inbox listeners 0、head/row/footer 顺序不变。 | PASS |
| N5 | 破坏面/资源 | 所有权见 §2（4 A / viewer 零 diff / mount 原样唯一 / diff --check exit0）；node --check ×2 + 内联 OK；DOM 桩：1 style#bpv-inboxtalk-style（843 chars 与 design §2.5 逐字相等）、1 MutationObserver 观察 `#stage` `{childList:true,subtree:true}`（1 observation、无 attributes）、window bpv-frame 1 + pagehide 1（once）、pagehide → observer.disconnect + once listener 移除；重载幂等；无 MO → 初始追加 + bpv-frame 补回；无 BpvHost → no export/style/MO/footer + console.info 1 条；missing 平台操作/getProject/loadTree/status 任一 → 同样 no-op；资源 grep：无自有 fetch、0 timer/rAF/EventSource/WebSocket/storage/eval，innerHTML code0（raw1 注释）、MutationObserver code2（typeof+new，1 构造）、addEventListener 4、createElement 4、textContent code2、setAttribute 2。 | PASS |

补充：DOM 桩的 CSS 断言是完整文本 equality（不是只测子串）：style.textContent === 设计 §2.5 的 8 段 CSS 以 `\n` 连接，长度 843。

## 4. 独立断言脚本（t168 自建，%TEMP%，未入库）

| 脚本 | 断言数 | 结果 | 覆盖 |
|---|---:|---|---|
| `w12-inboxtalk-verify-static.mjs` | 60 | PASS exit0 | 所有权（W12-N 4 档、numstat、父链/单档 commit、零共享改动、mount 行、post-review 仅 docs 且 module blob 同 93595db）；模块 138 行/7101 B/无尾空；diff --check；双守卫/四接口 host guard/导出；样式/id 幂等；追加属性/顺序；事件/IME；1 MO+observe 选项+排 去抖；发() 13 段顺序（忙→trim→空→快照→忙→平台操作→catch→忙 false→失败→清空→guard→loadTree→status）、20k、项目快照；资源计数。 |
| `w12-inboxtalk-verify-dom.mjs` | 49 | PASS exit0 | 手写 DOM 桩 + host 桩 + MutationObserver 桩 + Promise 可控 deferred；vm 载模块：N1 append/属性/幂等/重建(MO/bpv-frame)/debounce/无 inbox→later/无 MO/既有 DOM 不破；N2 空话、trim 调用体、pending disabled、重入、重建仍 disabled、20k、无项目；N3 loadTree 1 次+status+清空、loadTree false、项目切换守卫；N4 失败/异常/重试/键三守卫；N5 1 style/1 MO/pagehide disconnect/双载 idempotent/缺 host 四缺一 no-op。 |
| `w12-inboxtalk-verify-inline.mjs` | — | OK 2/2 exit0 | viewer v42 内联 2 段抽取 + node --check。 |

- 合计 109 项全过，exit 0 ×2；独立重写（不复用 t166 自验），不改源码。

## 5. 资源纪律 grep（模块；viewer.html 零 diff）

| 模式 | raw（含注释） | 剥注释（可执行面） |
|---|---:|---:|
| fetch( / XMLHttpRequest / EventSource / WebSocket / setInterval / setTimeout / requestAnimationFrame / IntersectionObserver / localStorage / sessionStorage / document.cookie / outerHTML / insertAdjacentHTML / document.write / eval( / sendBeacon | 0 | 0 |
| innerHTML | 1 | 0 |
| MutationObserver | 3 | 2（typeof + new；恰 1 实例；另 1 注释） |
| addEventListener( | 4 | 4（textarea keydown + button click + window bpv-frame + window pagehide） |
| BpvHost | 3 | 2 |
| queueMicrotask | 3 | 1（try 内调用；2 在注释） |
| createElement / textContent / setAttribute | 4 / 3 / 2 | 4 / 2 / 2 |
| console.info / console.warn | 1 / 1 | 1 / 1 |
| 平台操作 | 4 | 3（guard typeof + 发送调用 + no-op 文案） |

- 无自有网络：唯一发送走 host.平台操作（由主脚本带项目）；唯一观察器 1 个（pagehide disconnect）；事件监听 4（2 元素 + 2 window）。
- viewer.html 零 diff → 无资源增量；模块唯一注入 = 1 个 style + 1 个 footer（含 2 控件）。

## 6. 非阻断注记（沿 t167，不改判定）

1. `话.slice(0, 20000)` 与 textarea `maxlength=20000` 双重保险（冗余但无害；DOM 桩确认 20005 字符只送前 20000、maxlength 属性确为 20000）。
2. 发送按钮无 aria-label（其 textContent「发送」即可读名）；可接受。
3. 设计 §2.4 示意代码未写 slice，但 §1.1 明确前端同口径 20k 截断；实现 `话.slice(0, 20000)` 与设计意图一致（t167 已核）。

## 7. 边界 / 未验项

- 未做：真实浏览器（Chrome）点击/Network 请求体观测、焦点、IME 真事件、CSS computed、视觉与深浅主题、t166 已做的 34 项 VM 测试的重跑；本轮为静态断言 + DOM 桩语义验证。
- 本轮只读代码 + 临时脚本；未改任何源码；唯一产物本报告（docs/w12-inboxtalk-verify.md，commit 到 p12/inboxtalk）。
- 判据未改：N1–N5 沿用设计 §4 原文，仅做机械面取证；验证时分支 HEAD 的 t170 文档提交不属本任务。

## 8. 判定

**PASS —— p12/inboxtalk W12·N（实现 93595db，review b83cea5，基线 a8d3d94）机械面全过：module node --check ×2 exit0；viewer v42 内联 2 段 OK 2/2；W12-N diff 仅 4 个新增档（module 138/0 7101 B + design 125/0 + review 45/0 + W12-I parity docs 49/0）、viewer.html 零改动、:131 挂载原样唯一；N1–N5 对位（独立断言 109 项 exit0；CSS === design 843 chars；DOM 桩 49 项）；资源零禁型；diff --check exit0。** 2 条非阻断注记沿 t167；真实浏览器/IME 交互留盲验。
