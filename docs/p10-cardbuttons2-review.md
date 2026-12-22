# P9·F2 修 查：按钮横排修复 code review（p10-cardbuttons2-review）

- 审查对象：p10/cardbuttons2 分支 diff（基线 d07c0d1 → HEAD d035f96，t148 修复）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings；ndock bhead +7px 见 §4 需真 canvas 验）

## 0. 结论一页

t148 修复正确：viewer-cardbuttons.js 增 3 条 CSS（+3/−2）——① `.node-tools/.node-actions` 设 display:flex nowrap gap4（把 canvas 的 46px 竖列/grid 改回横排）；
② ndock bhead 设 height/min-height 48 + grid-template-rows 24px 24px（真 canvas 的 ndock 有 min-height41 压住 t140 的 24，两行各 24 才容纳 22/24 钮不叠）。
特异度/不破语义/无泄漏全过。diff 仅 1 文件 +3−2，零共享改动。

## 1. 容器 flex 修法——正确

- 根因：canvas 的 `.node-tools` 是 46px 宽竖列 + display:grid，5 个 22/24 钮在列里竖排（tools 竖叠、actions 竖叠），t140 只改钮未改容器。
- 修：`body .bpc :is(#stage,.bpc-stage) .nbrick .node-tools/.node-actions { display:flex; flex-wrap:nowrap; align-items:center; gap:4px; flex:0 0 auto; }` = (1,3,1) 压过 canvas 的 `.node-tools`(0-1-0)，
  横排 nowrap gap4；t148 实测 tools 3 钮同排（left125/151/177）、actions mark/toggle 同排（left149/175）。

## 2. ndock bhead 两行各 24——正确（对 t140 的实测更正）

- 真 canvas 的 `.bpc .ncompact.ndock>.bhead` 有 height:41;min-height:41;grid-template-rows:17px minmax(0,1fr)，t140 的 `height:24` 被 min-height41 压住（computed=41 非 24）。
- 仅加 flex 会 rows17/23 使 tools 底(214.5) 与 actions 顶(211.5) 叠 3px → 增设 `body .bpc :is(#stage,.bpc-stage) .nbrick.ncompact.ndock > .bhead { height:48px; min-height:48px; grid-template-rows:24px 24px; }` = (1,6,1) 压过 canvas (0,4,0)。
- t148 实测 bhead=48、tools 196–218、actions 219–243、title/num 与按钮无交叠、无裁切。非 ndock 的通用 .bhead 保持 t140 的 24。

## 3. 不破语义 / 特异度 / 无泄漏

- 不破语义：只改容器 display（layout）与 bhead 高度（layout），按钮颜色/hover/focus/disabled/is-on 语义（t140）不变；无 !important。
- 特异度：flex 规则 (1,3,1)、ndock bhead (1,6,1) 均高于 canvas @scope 对应规则，正常压过。
- 无泄漏：纯 CSS、幂等、零 fetch/timer/Observer/EventSource/WebSocket/addEventListener/innerHTML/localStorage/!important；仍 1×style（rules17）。

## 4. 非阻断标注（非 findings）

1. ndock bhead 41→48（+7px）：canvas 排台树按固定 体高 布局，实砖头更高可能致线锚/相邻砖 7px 微错位——t148 已如实说明（2×2 两行 22/24 钮不可能塞进 24/41），建议真 canvas 验一眼。
2. 「bhead 高 24」验收若按总高字面，ndock 实为 48（两行各 24），属必要偏离、writer 已注明。

## 5. 验证命令

- node --check assets/viewer-cardbuttons.js → exit 0
- git diff d07c0d1..HEAD --stat → 1 file（viewer-cardbuttons.js +3−2）
- git diff d035f96^ d035f96 --check → exit 0（无空白告警）
- git status --porcelain → 干净
