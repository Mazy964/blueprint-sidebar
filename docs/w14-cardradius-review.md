# W14·R 查：卡片圆角系统 code review（w14-cardradius-review）

- 审查对象：p14/cardradius 分支 diff（基线 f76386a → HEAD 95dd8ab，t179 实现，契约=docs/k3-card-ui-review.md §4–§5）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t179 实现正确：7 文件 +29−28——token 化（card18/node15/btn8/chip6）、glass 删重复 card、cardskin v3 同心圆角 + 7 贴角规则 + shadow-sm、
cardbuttons btn8、inbox 面板18+overflow+sticky、hero/inboxtalk 圆角对齐。同心 calc(node−1) 算对、不破 xtag/环/阴影/hover、Chrome computed 全对。

## 1. token / 单一事实源

- viewer.html:183 --at-radius-card 15→18，新增 node15/btn8/chip6，md12/sm10/pill999 保留；同心公式注释（内层=外层−边框宽）。
- viewer-glass.js 删重复 --at-radius-card:18px 与注释，头注改为单一事实源 viewer.html:183。正确（无双重定义漂移）。

## 2. cardskin v3 同心圆角 / 贴角零件（§4-B）

- 外框 16→var(--at-radius-node,15px)；bhead/bfoot 同心 calc(node−1)=14px。
- 贴角零件自带同心圆角（容器不裁剪，xtag/nsubs/外晕出砖外）：rail 左下（.band:last-child，nofoot 场景）、node-status-mark ::before 左上 / ::after 左下（.band:has(+.bfoot,+.nsubs+.bfoot)）/ 本体左下（.band:last-child）、
  nknot 右两角、xtag pill(999 + padding 0 7px)、.btype chip(6px)。选择器与真 canvas DOM 对齐，Chrome computed：card15/bhead·bfoot14/nofoot rail·mark bl14/::before tl14/::after bl14/nknot 右14/xtag 999/btype 6 全对。
- ::before 卡影 shadow-card→shadow-sm（fallback card）；hover 仍 shadow-hover（不变）。
- 状态环（o-ask/o-stop box-shadow 补回）与 mark 黄/红语义未动；version:3。

## 3. 其余文件

- cardbuttons：按钮 radius7→var(--at-radius-btn,8px)（addplus 同）；无旧 7。
- inbox：.bpv-inbox 加 border-radius card18 + at-border-glass/at-surface-card/at-shadow-card，overflow:hidden 后 overflow-y:auto（保留纵向滚动），head position:sticky top0 z1 + at-surface-sticky/at-border-subtle，hover at-surface-strong，mark 6×6 50%。
- hero：tile 14→var(--at-radius-md,12px)、hero-dot 3px→50%（圆点）、toggle 10→var(--at-radius-sm,10px)。
- inboxtalk：textarea/button 8px→var(--at-radius-sm,10px)。

## 4. 不破既有（xtag 不裁 / 环 / 阴影 / hover）

- 砖容器仍无 overflow:hidden（xtag top:-9 半露不被裁；同心由贴角零件自带圆角实现）。inbox 的 overflow:hidden 只裁面板自身内容（合理）。
- 环（o-ask/o-stop）补回规则原样；阴影 ::before 只换 shadow-card→shadow-sm（更轻），hover 不变；hover border 提亮（daglook）不变。

## 5. 非阻断标注（非 findings）

1. 同心统一 −1px（14），o-ask/o-stop 1.5px 边时理论 13.5——0.5px 近似，design 注释已明示「可 calc」，无感。
2. `.band:last-child` 只命中 nofoot 场景（有 bfoot 时末子为 bfoot，rail 底在 bfoot 上方不贴外角，无需圆角）——正确，但语义偏隐晦（已由 Chrome computed 证）。
3. xtag 加 padding 0 7px 使其略变宽（pill 化），design §4-B 有意为之。

## 6. 验证命令

- node --check 6 个 assets JS → exit 0（viewer 内联 2 段 t179 已跑 exit0）
- git diff f76386a..HEAD --stat → 7 files +29−28（零越界）
- git diff 95dd8ab^ 95dd8ab --check → exit 0（无空白告警）
- git status --porcelain → 干净
