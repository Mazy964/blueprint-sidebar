# P9·F 查：卡片按钮换肤 code review（p10-cardbuttons-review）

- 审查对象：p10/cardbuttons 分支 diff（基线 4dded71=v41 → HEAD 09d7ceb，t140 实现 + t137 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；.bhead 高度协调见 §4 需真 canvas 验）

## 0. 结论一页

t140 实现正确：纯新增 assets/viewer-cardbuttons.js（30 行，window.BpvCardButtons v1）注入 style#bpv-cardbuttons-style（15 条规则），
统一 5 个 node-* 玻璃小图标钮（22×22、toggle 24、radius7、surface-strong/border-glass、icon14 居中）+ 语义 hover + focus-visible 环 + disabled .4 +
保留 node-mark.is-on 黄/red 红 + .bhead 20→24 + addplus 18→22。特异度/不破点击/无泄漏全过。diff 仅 2 文件 +108。

## 1. 覆盖 / 特异度（对照 design §2/§3）

- 基规则 `body .bpc :is(#stage,.bpc-stage) .nbrick :is(button.node-toggle/node-mark/node-delete/node-switch/node-attach-independent)` = (1,2,1)：压过 canvas @scope 残留（0-1-0）与浏览器默认（appearance:none）。
- :is(#stage,.bpc-stage) 兼容真 viewer（#stage）与设计示例（.bpc-stage），#stage 的 ID 提供高特异度。
- 语义 hover：基 hover（1,4,2）与 delete/mark:not(.is-on)/toggle hover（1,4,2）同特异度，后者源码在后赢；:is(:disabled,[aria-disabled]):hover 复位规则在最后赢（禁用不亮）。
- .node-mark.is-on（黄）/ .is-marked-red .is-on（红）= (1,5,2) 更高，压过 mark hover（warn），已标记态色保留（Chrome 实测黄/红不变）。

## 2. 不破点击 / 布局

- 不破点击：零 JS 点击逻辑/DOM 文本（纯 CSS）；svg.node-icon pointer-events:none 让点击穿透到按钮本身；appearance:none 去默认。
- :active transform:scale(.96) 只作用于按钮（非砖），与砖的 drag transform 定位不冲突（不同元素）。
- 布局：.bhead 20→24 让 22/24px 钮不顶破 20px 头栏（design §5「高度约束已注明·顺带高度协调」）；addplus .bpv-card-add/#bpv-root-add 18→22 radius6→7。

## 3. 无泄漏 / 幂等

- 纯 CSS 注入，1×style（id 幂等）+ window.BpvCardButtons 幂等；零 fetch/timer/MutationObserver/EventSource/WebSocket/addEventListener/innerHTML/localStorage/!important。

## 4. 非阻断标注（非 findings）

1. .bhead 20→24（+4px）：canvas 排台树布局按固定 体高（顶20+带40n+底20）算砖间距/线锚点，实砖高变 24+40n+20 可能致线锚/相邻砖 4px 微错位——design §5 已注明协调，但真 canvas 实机建议验一眼（t140 harness 无 canvas.js 未验重叠）。
2. #bpv-empty-add（空图大 CTA）故意不动（非小图标钮），「addplus 统一」只作用于卡片/根两个小 ＋，合理。

## 5. 验证命令

- node --check assets/viewer-cardbuttons.js → exit 0
- git diff 4dded71..HEAD --stat → 2 files（viewer-cardbuttons.js +30 / p10-cardbuttons-design.md +78；viewer.html 未动）
- git diff 09d7ceb^ 09d7ceb --check → exit 0（无空白告警）
- git status --porcelain → 干净
