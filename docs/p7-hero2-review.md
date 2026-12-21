# P6·X 修 查：Hero 修复 code review（p7-hero2-review）

- 审查对象：p7/hero2 分支 diff（基线 b3cb237 → HEAD 4c91900，t121 修复）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t121 两处修复正确：① bpv-frame（+window load 兜底）走既有 排刷新 queueMicrotask 去抖，树异步/SSE 到达即刷新，零定时器；
② hero 移出 #viewport 挂 body（fixed top=--bpv-hf-top+8）+ 1×ResizeObserver 测高写 --bpv-hero-h + `body > #viewport { top: calc(--bpv-hf-top + --bpv-hero-h + 16px) }`
给 hero 让出真实布局空间——用 headerfit 的 --bpv-hf-top 作基、不破 headerfit；846/1200 实测 vtop = hf + heroH + 16 全对。无泄漏。diff 仅 1 文件 +36−6。

## 1. bpv-frame 刷新正确性 / 去抖——通过

- bpv-frame 是 viewer SSE 树帧派发的 CustomEvent（viewer.html:628 onmessage 内 dispatchEvent），hero 监听它正确；且派发在 renderTree 之前，
  排刷新 的 queueMicrotask 在当轮事件循环末尾（renderTree 之后）执行 → 读到的是已更新的 currentTree。
- 去抖：排刷新 用 排着 旗标 + queueMicrotask 合并，SSE 连发多帧只触发一次 getTree；另挂 window load 兜底（初始树到达）。
- 零定时器/轮询/SSE 订阅（bpv-frame 是 window 事件，非新建 EventSource）。host.getTree 仍恰 1 调/次刷新。

## 2. 布局修法不破 headerfit / 846 实测——通过

- --bpv-hf-top 由 headerfit（viewer-headerfit.js:48）的 ResizeObserver(header) 写 documentElement.style['--bpv-hf-top']=实测 header 高；
  hero 用 var(--bpv-hf-top, 37px) 继承它（headerfit 缺席回退 37px 优雅）。
- 覆盖链：`body > #viewport`（0-1-0-1）>  viewer.html `#viewport{top:37px}`（0-1-0-0）与 headerfit 媒体查询内 `#viewport{top:var(--bpv-hf-top)}`（0-1-0-0）；
  且 hero 规则用 --bpv-hf-top 作基（不是写死 37），故窄屏 headerfit 抬高 header 时 #viewport 仍 = 真 header 高 + hero 高 + 16，不破 headerfit。
- 同步占位：建/刷新/同步折叠 同步写 --bpv-hero-h=Math.ceil(hero 高)，另 ResizeObserver(hero) 随折叠/展开/尺寸变化重写；#viewport top 随 --bpv-hero-h 实时重算（CSS 变量）。
- 846 实测：hf36 + heroH109 + 16 = vtop161（gap≈8.6）；1200：hf43 + 109 + 16 = vtop168；折叠 → --bpv-hero-h36、vtop88；均 hero bottom ≤ vtop、header bottom ≤ vtop，hero 与 #viewport 内容零重叠。

## 3. XSS / 无泄漏——通过

- 新增资源：1×ResizeObserver(hero)（pagehide disconnect 回收）+ window 级 bpv-frame/load/click/pagehide 监听（页级，随文档回收）。
- 零 timer/fetch/MutationObserver/EventSource/WebSocket/innerHTML/localStorage；RO 失败退回 window resize 同步占位。
- hero 元素/样式仍全 createElement/textContent + SVG setAttribute，无注入面。

## 4. 非阻断标注（非 findings）

1. --bpv-hero-h 初始回退 0 → #viewport top 短暂 = hf+16（hero 与 viewport 顶部一帧重叠）；但 同步占位 在 建()/刷新() 内同步执行（defer 脚本、首绘前）即写正，极小瞬态。
2. hero 现依赖 headerfit 的 --bpv-hf-top（无 headerfit 回退 37px），跨模块弱耦合，可接受。
3. `body > #viewport` 规则始终注入（不随媒体查询），但它是 hero 自带间距、模块缺席即不注入样式，无副作用。

## 5. 验证命令

- node --check assets/viewer-hero.js → exit 0
- git diff b3cb237..HEAD --stat → 1 file（viewer-hero.js +36−6，零共享改动）
- git diff 4c91900^ 4c91900 --check → exit 0（无空白告警）
- git status --porcelain → 干净
