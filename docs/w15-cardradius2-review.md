# W15·R2 查：haskn 圆角修 code review（w15-cardradius2-review）

- 审查对象：p15/cardradius2 分支 diff（基线 fa49fdf → HEAD 35f477a，t182 修复）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t182 修复正确：仅 assets/viewer-cardskin.js +2/−1——新增两条 `.nbrick > .band:has(+ .nknot)` 规则，给 haskn 砖
（children = bhead / band / nknot，band 非 last-child）的 rail 与 node-status-mark 补左下同心圆角 calc(node−1)。
选择器只命中 band 直接后接 nknot 的砖、不误伤既有规则。

## 1. selector 精确性（只命中 band 后接 nknot 的砖）

- `body .bpc :is(#stage,.bpc-stage) .nbrick > .band:has(+ .nknot)`：`.band` 是 `.nbrick` 直接子 + 紧邻下一个兄弟恰为 `.nknot`（`+` 相邻组合）。
- haskn 砖（t182 查 canvas 源码：haskn 在子树折叠分支给砖加，band 来自 主带们）children = bhead/band/nknot → band 直接后接 nknot → 命中。
- 非 haskn：有 bfoot 时 band 后接 band/bfoot（不命中）；nofoot 时 band 是 last-child（后无兄弟，不命中）。→ 不误伤。
- 无 band 的 haskn（haskn 不保证有 band）→ 无匹配、无副作用、不崩。

## 2. 值与同心一致

- rail / node-status-mark 左下 = calc(var(--at-radius-node,15px) − 1px) = 14px，与既有 band:last-child / ::after 同值同心。
- nknot 右两角、bhead/bfoot、::before/::after、card 外框 15 均保持（未改既有规则）。
- Chrome computed harness：haskn rail bl=14、haskn mark bl=14（同 cell 双规则命中）、haskn nknot tr/br=14、`.band:has(+ .nknot)` 匹配数 1；既有 noFoot/::before/::after/nsubs/bhead/bfoot/card15 全部保持。

## 3. 无泄漏 / 幂等

- 纯 CSS 追加（同 style#bpv-cardskin-style，id 幂等）；零 fetch/timer/observer/innerHTML；:has 需 Chromium 105+（DSH Electron 满足）。

## 4. 非阻断标注（非 findings）

1. `:has(+ .nknot)` 只认紧邻 nknot；若未来 canvas 出现 band+其它+nknot 的变体需再加，当前查源码 haskn=band 直接后接 nknot，正确。

## 5. 验证命令

- node --check assets/viewer-cardskin.js → exit 0
- git diff fa49fdf..HEAD --stat → 1 file（viewer-cardskin.js +2−1；原 CSS 单行字符串故行数少）
- git diff 35f477a^ 35f477a --check → exit 0（无空白告警）
- git status --porcelain → 干净
