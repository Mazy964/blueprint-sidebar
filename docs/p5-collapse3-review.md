# P4·O 修2 查：重线修复 code review（p5-collapse3-review）

- 审查对象：p5/collapse3 分支 diff（基线 e034db9 → HEAD 42fcc59，t90 修2）
- 审查人：reviewer-ds3；日期：2026-12-22
- 上游取证源：node_modules/@wbohui123/blueprint-canvas/client.js（2.0.10，行号实测）
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t90 修法正确且精准：注入 `<style id=bpv-collapse-style>` 一条规则 `#wires > path:not([data-canvas-wire]):not([data-keep]):not([data-cross])
{ display:none !important; }`，只隐藏 MirrorRender 旧 kidsOf 父子 bez 曲线（无三属性），保留宿主 排台树 线（data-canvas-wire）、
区框（rect/text data-keep）、选线（data-cross）。逐条对照 client.js 真源核验 #wires 内 path 全来源，选择器零误伤。幂等（style id 查重）、
无泄漏（单静态 style，零定时器/观察者/监听器/额外 fetch）。diff 仅 2 文件 +70−2，零越界。

## 1. 选择器精确性核验（对照 client.js 真源）

| #wires path 来源 | 真源 | 属性 | 选择器结果 |
|---|---|---|---|
| 宿主 排台树 线 | :1130-1131 | 挂砖时 data-canvas-wire（图纸=!!宿主.连线们）+data-from/to/tint/…；非挂砖 data-keep | 保留 |
| kidsOf 旧父子 bez | :1095-1099 → bez :1062-1066 | 仅 data-from/to + stroke/stroke-width（无 canvas-wire/keep/cross） | 隐藏（目的） |
| goalL 配对线 | :1082-1085 | — | 宿主时 :1029 continue 不建 ngbrick → 无 goalL |
| previous 接续线 | :1087-1093 | — | 台树.js 不产 前轮/continuationType → 无 |
| 画选线 | :1260-1266 | data-cross | 保留（且 viewer 未传 选中线 → 当前不产） |
| 区框 | :1106-1110 | rect/text data-keep（非 path） | 保留（path 选择器不打） |

结论：#wires 内 path 在 viewer 现配置下只有「宿主线」与「kidsOf 旧曲线」两种；选择器正正好只隐藏后者。

## 2. data-canvas-wire 是否存在依赖宿主.连线们（边缘核）

data-canvas-wire 由 `${图纸 ? ' data-canvas-wire' : ''}` 决定（:1131），图纸 = !!宿主.连线们（:1118）。
宿主.线们（排台树 主.线们，:2094）= 连线们.filter(两端有 pos) —— 是 连线们 的子集；故 宿主.线们 非空 ⇒ 连线们 非空 ⇒ 图纸=true ⇒
宿主线必带 data-canvas-wire。连线们 为空 ⇒ 宿主.线们 也为空 ⇒ 无宿主 path 可误伤。故「宿主线被误隐藏」的边界不存在。

## 3. 幂等 / 无泄漏

- 幂等：注折叠样式() 先查 document.getElementById('bpv-collapse-style') 已存在即 return；模块自身 window.BpvCollapse 幂等（双保险）。
- 无泄漏：只 append 一个静态 style 元素（createElement + textContent，无 innerHTML）；零定时器/零 EventSource/零 observer/零事件监听/零 fetch。
- 规则持久：CSS 规则驻留 style 元素，MirrorRender 每次 wires.innerHTML 重写（:1134）后仍生效（含 SSE 重渲染）；不依赖一次性 JS 操作。
- display:none 不改 innerHTML/不删 DOM：:1134 的 线!==上回线 diff、画选线 的 querySelectorAll('[data-cross]')（:1257）等仍正常。

## 4. 非阻断标注（非 findings）

1. 修法为 CSS 抑制（隐藏 kidsOf bez），非 canvas 侧根修（在 kidsOf 循环加「宿主给线则跳过」闸）。因 canvas 只读、viewer 侧最小改动，
   可接受；fix 档已如实标注。
2. 若将来 viewer 新增「无 data-canvas-wire/data-keep/data-cross 的合法 path」会被连带隐藏——fix 档 §24 末尾已如实标注需再核。
3. 选择器依赖 data-canvas-wire 命名是 canvas 内部约定（未成文 API）：canvas 升级若改属性名需复验（fix 档未显式标注此点，此处补记）。

## 5. 验证命令

- node --check assets/viewer-collapse.js → exit 0
- git diff e034db9..HEAD --stat → 2 files（viewer-collapse.js +30−2 / p5-collapse3-fix.md +42）
- git diff 42fcc59^ 42fcc59 --check → 无 whitespace 告警
- git status --porcelain → 干净
