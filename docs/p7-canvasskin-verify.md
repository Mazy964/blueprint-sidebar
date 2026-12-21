# P6·W 画布主题化机械验证（p7-canvasskin-verify，t118）

- 执行：t118 executor-ds（2026-12-22）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p7-canvasskin，分支 p7/canvasskin，尖 abcabe6（t115 review）；master / merge-base = 59e6ec2 v38。
- 范围：机械验证（不改代码）——node --check、viewer v38 两段内联编译、文件所有权、设计 §4 验收判据 W1–W5 的机械可验面（静态对位 + 独立 VM 捕获生成 CSS 精确比对）、资源纪律 grep。真机 computed style / 截图 / 主题切换视觉盲验未做，本轮不声称。
- 本轮唯一产物 = 本报告（commit 到 p7/canvasskin，仅 docs 新增）；未改源码、未起服务、未触碰真实项目/主题。

## 0. 结论一页

**PASS（机械面全过）**

- 语法：node --check assets/viewer-canvasskin.js（62 行 / 4389 B / blob 109ff3d…）×2 exit 0；viewer.html 两段内联（inline#1 行333起 5478 字符；inline#2 行430起 68460 字符）node --check exit 0（OK:2，合计 73938 字符）；git diff --check exit 0。
- 所有权：master...HEAD（报告前）= A assets/viewer-canvasskin.js (62/0)、A docs/p7-canvasskin-design.md (84/0)、A docs/p7-canvasskin-review.md (63/0)；viewer.html / index.js / client.js / package.json 零 diff；viewer.html:123 挂载行（v38 既有）原样；assets 仅新模块；worktree clean。
- 独立 VM 断言 69 项 exit0：用最小 document 桩跑模块捕获 style.textContent，**39 行 CSS 逐行精确等于预期**（1 行浅色 --skin-surface + 空行 + body[data-ds-dark-theme] 段 + 闭合）；深色段 14 基础 --skin-* + 7 态 paper/ink/line（各 7）= 35 条声明；rail 不覆盖；无 @media；幂等/预置 style 不动/head fallback/无 getElementById。
- 判据 W1–W5 静态面逐条 PASS（§3）；fallback ink #d7dade on #141518 对比度 13.02:1（sRGB 估算，仅佐证；真 computed ≥4.5 留盲验）。
- 资源纪律：剥注释后禁型全 0（setInterval/setTimeout/EventSource/WebSocket/MutationObserver/IntersectionObserver/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/fetch(/XMLHttpRequest/sendBeacon/requestAnimationFrame/addEventListener/localStorage/matchMedia/getComputedStyle）；document.createElement 1、textContent 1；顶层 try/catch。
- 上游抽样（只读 client.js:1281 内嵌 canvas.css）：--skin-surface/canvas/ink/secondary/muted/line/control/soft/wire/focus/action/spine/spine-ink/grid 及 --skin-st-run-paper / --skin-st-dead-line 等各存在；viewer.html:160 基线恒浅注入、:179/:208 --at-canvas-bg 浅/深重定义、:409-420 body 属性 MutationObserver 同步均实读在。
- findings：无阻断。注记（非 finding，review §5 已记）：design §1 写「6 态×4」实为 7 态（实现正确用 7 态）；深色段重复 --skin-surface（冗余无害）；状态 rail hex 硬编码作 fallback（canvas 升级须复验）。

## 1. 语法 / 内联 / 所有权

| 项 | 结果 |
|---|---|
| node --check assets/viewer-canvasskin.js（62 行，4389 B，blob 109ff3d115c96e8bfeb088d70507b01d3c08cbd7） | exit 0 ×2 |
| viewer.html 内联 2 段抽取 node --check | inline#1（行 333 起 5478 字符）exit 0；inline#2（行 430 起 68460 字符）exit 0；OK:2 |
| git diff --check master...HEAD | exit 0 |
| git status --porcelain（报告前） | 空 |
| viewer.html:123 挂载行 | `<script defer src="/blueprint-view/assets/viewer-canvasskin.js" onerror="/* P6 模块未合并：静默 */"></script>`（v38 既有；viewer 零 diff） |

`git diff --name-status / --numstat master...HEAD`：

    A    assets/viewer-canvasskin.js        62/0
    A    docs/p7-canvasskin-design.md      84/0
    A    docs/p7-canvasskin-review.md      63/0

- `git diff --name-only master...HEAD -- assets` → 仅 assets/viewer-canvasskin.js。
- `git diff --name-only master...HEAD -- viewer.html index.js client.js package.json` → 空。

## 2. 生成 CSS 的精确复核（独立 VM，69 断言 exit0）

- 方法：`new Function('window','document','console', code)` + 最小 document 桩（getElementById/createElement/head.appendChild/documentElement.appendChild）→ 捕获 style#bpv-canvasskin.textContent（2876 字符、39 行）并与预期数组 deepEqual。
- 结构：line1 = `#viewport > .bpc { --skin-surface: var(--at-canvas-bg, #ffffff); }`；line2 空行；line3 = `body[data-ds-dark-theme] #viewport > .bpc {`；lines 4-38 = 35 条声明（14 基础 + 7 态×3）；line39 = `}`。
- 14 基础深色声明（逐行精确比对）：surface at-canvas-bg #141518 / canvas dsw-alias-bg-base #141518 / ink label-primary #d7dade / secondary label-secondary #a7adb8 / muted label-tertiary #8a8f98 / line border-l2 #2a2d33 / control border-l2 #2a2d33 / soft bg-module-platform #202228 / wire label-tertiary #8a8f98 / focus state-business-primary #4c6ef5 / action 同 / spine bg-layer-1 #1b1d21 / spine-ink label-primary #d7dade / grid color-mix(label-primary 8%, transparent)。
- 7 态顺序 run/done/wait/idle/ask/stop/dead：每态 paper = color-mix(var(--skin-st-<态>-rail, <hex>) 12%, var(--dsw-alias-bg-base,#141518))、ink = var(--dsw-alias-label-primary,#d7dade)、line = color-mix(var(--skin-st-<态>-rail,<hex>) 34%, transparent)；hex = #8FDDBD/#14A177/#E9A100/#B4B4B4/#F2601C/#D64535/#3C424A；全 39 行与生成预期 exact equal。
- 无独立 --skin-st-*-rail 声明（rail 保持 canvas 默认）；浅色段 --skin-* 声明恰 1 条（line1）；全 CSS 无 @media / prefers-color-scheme；深色选择器恰 1 处。
- 幂等/守卫生效：重跑模块（window.BpvCanvasSkin 守卫）→ 同对象、不新建 style；删 window.BpvCanvasSkin 再跑 → 由 style id 查重不新建；预置同 id style → createElement 0 次、内容不动；document.head=null → append documentElement；无 getElementById → 仍注入 1 个 style。
- 对比度佐证（sRGB 估算）：#d7dade on #141518 = 13.02:1（>4.5）；真 getComputedStyle/截图对比度留盲验。

## 3. 设计验收判据 W1–W5（预注册）机械面逐条

| # | 判据 | 机械证据 | 判定 |
|---|---|---|---|
| W1 | 深色下画布非白布 | 深色段存在 `body[data-ds-dark-theme] #viewport > .bpc` 且 `--skin-surface: var(--at-canvas-bg, #141518)`；浅色基础段 --skin-surface 也 = var(--at-canvas-bg,#ffffff)，viewer :179/:208 浅/深两套 --at-canvas-bg 实读在；上游 client.js:1281 的 --skin-surface 钩子存在；baseline viewer.html:160 恒浅注入仍原样（不改 viewer，靠本模块后注入同特异度覆盖） | PASS（静态；computed/截图留盲验） |
| W2 | 深色下砖块/文字可读 | 深色块给 ink/secondary/muted/wire/spine-ink = label-primary/secondary/tertiary；7 态 ink=label-primary、paper=rail 12% 兑 bg-base、line=rail 34%；fallback ink on bg-base 13.02:1（sRGB 估算） | PASS（静态；真实 computed 对比度 ≥4.5 留盲验） |
| W3 | 浅色无回归 | 浅色仅基础段生效（只有 --skin-surface 一条声明、其余 --skin-* 未注入 → 取 canvas.css 浅色默认）；其余 34 条全在 body[data-ds-dark-theme] 内，浅色不命中；viewer.html 零 diff | PASS（静态） |
| W4 | 主题切换实时跟随 | 主题切换纯 CSS 由 body[data-ds-dark-theme] 门控；模块代码零 JS 监听/matchMedia/getComputedStyle（剥注释全 0）；viewer 已有该属性 MutationObserver 同步（:409-420 实读）→ body 属性翻转即命中深色段 | PASS（静态推理；真切换留盲验） |
| W5 | 资源/还原 | 剥注释禁型全 0：无定时器/observer/EventSource/fetch/innerHTML/WebSocket/监听；仅 createElement(style) 1 次 + textContent 1 次；window.BpvCanvasSkin 守卫 + style id 去重（VM 双重载/预置/删 API 重 init 全过）；顶层 try/catch。移除 style 后无模块自留 hook 再注入 → 回退 viewer.html:160 恒浅 + 默认 skin（VM 移除后 headChildren=0） | PASS（静态+VM） |

## 4. 资源纪律 grep（assets/viewer-canvasskin.js）

| 模式 | 结果 |
|---|---|
| 剥注释后 setInterval/setTimeout/EventSource/WebSocket/MutationObserver/IntersectionObserver/innerHTML/outerHTML/insertAdjacentHTML/document.write/eval(/fetch(/XMLHttpRequest/sendBeacon/requestAnimationFrame/addEventListener/localStorage/matchMedia/getComputedStyle | 全部 0 |
| 注释中字样（不计可执行） | EventSource@13 / MutationObserver@12 / innerHTML@13 / matchMedia@12（均头注释说明用；剥注释 0） |
| document.createElement / textContent | 1 / 1 |
| document.getElementById / head||documentElement append | 2 次读（守卫） / 1 次写 |
| console.warn（catch 内） | 1 |

- 无 BpvHost 依赖（全文件未引用 BpvHost）——独立于宿主，仅读 document。
- 无 addEventListener / 无 MutationObserver 调用（只有头注释提及）→ 主题随动纯 CSS。

## 5. 上游 / viewer 实读抽样（只读）

- @wbohui123/blueprint-canvas client.js:1281（内嵌 canvas.css）含 --skin-surface、--skin-canvas、--skin-ink/secondary/muted/line/control/soft/wire/focus/action/spine/spine-ink/grid 及 --skin-st-run-paper / --skin-st-dead-line 等（各出现 ≥1）。
- viewer.html:160 原 `#viewport > .bpc { --skin-surface: var(--at-canvas-paper, #ffffff); }` 未改；:179 浅色 --at-canvas-bg、:207-208 body[data-ds-dark-theme] --at-canvas-bg 重定义；:409-410 / :420 已有 body 属性同步观察者。
- :123 已有 viewer-canvasskin.js defer 挂载（v38）；模块同文档后注入的 <style> 与 viewer inline style 同特异度但以文档序在后 → 覆盖恒浅；深色段特异度更高胜出。

## 6. 边界 / 未验项

- 未做（依赖真实浏览器）：真实 DSH 深/浅主题下 getComputedStyle 结果、对比度实测 ≥4.5、截图/视觉、主题切换实时跟随、完整 canvas.css 下 --surface/--ink 等最终 computed 值、移除 style 后 computed 回退验证。本轮静态+最小 VM 捕获 CSS 不能替代浏览器渲染（不冒充实网）。
- 非阻断（t115 review §5）：design §1「6 态×4」笔误（实际 7 态，实现 7 态正确）；深色 --skin-surface 与浅色段冗余（无害）；状态 rail hex 硬编码作 fallback（canvas 升级改默认需复验）。
- 本轮未改源码；未起 viewer、未触碰真实项目/主题。
- 结论依据：t115 review PASS + 本轮机械复核；本报告不改判据、不改代码。

## 7. 判定

**PASS —— p7/canvasskin（对象尖 abcabe6）机械面全过：node --check module exit0 ×2；viewer v38 内联 2 段 OK:2；所有权仅 新模块(62)+docs；生成 CSS 39 行逐行精确 = 预期（14 基础+7 态×3、无 rail 覆盖、无 @media）；W1–W5 静态/VM 面 PASS（69 断言 exit0）；资源纪律禁型全 0。可进合并流程；真机 computed/视觉盲验留部署后。**
