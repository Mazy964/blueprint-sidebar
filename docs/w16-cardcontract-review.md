# W16·C 查：统一否定式圆角契约 review（w16-cardcontract-review）

- 审查对象：p16/cardcontract 分支 diff（基线 b3301de → HEAD 561986f，t185 实现，契约=docs/k3-card-template-variants.md §3）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t185 实现正确：仅 assets/viewer-cardskin.js +3/−2（单行 CSS 字符串故行数少）——删 5 条旧规则（R1/R3/R4/R11/R12），
改为统一否定式契约（`.band:not(:has(~ .band), :has(~ .bfoot), :has(~ .nplugins), :has(~ .node-seat-extension))`）+ mark::after 兜底 + M1–M3 + R8b bfoot 守卫。
无 last-child/紧邻残留（除 R2 有意保留的 bhead+band）。

## 1. 五条旧规则全删 / 契约三条

- 删：R1 band:last-child>rail、R3 band:has(+.bfoot,+.nsubs+.bfoot)>mark::after、R4 band:last-child>mark、R11/R12 band:has(+ .nknot)>rail/mark。
- 新契约：rail BL 与 node-status-mark BL = `.band:not(:has(~ .band), :has(~ .bfoot), :has(~ .nplugins), :has(~ .node-seat-extension))`（末带 ∧ 无流内尾件）；
  mark::after BL = `.band:not(:has(~ .band)):has(~ .bfoot)`（bfoot 任意距离之后，用 ~ 消除 canvas:964 紧邻假设）。
- 语义正确：nsubs/nknot 是 absolute 不撑砖高（canvas:839/465），不参与尾件测试；拼装顺序 nplugins→nsubs→bfoot→seat-ext→nknot（canvas:920/922/927/932/1004）。

## 2. M1–M3 + R8b 守卫

- M3 nplugins 两底角：`.nplugins:not(:has(~ .bfoot), :has(~ .node-seat-extension))`。
- R8b bfoot：`:where(#stage) .nbrick > .bfoot` 无条件旧规则删除，改 `body .bpc ... > .bfoot:not(:has(~ .node-seat-extension))`（seat-ext 在后时 bfoot 不贴底）。
- M2 seat-ext 恒贴底右：`.node-seat-extension { border-bottom-right-radius: 14px }`（左缘 margin 让 spine）。
- M1 spine 3 条：`.nbrick.nhead > .node-root-spine` 两左角；`.nbrick.nseat > .node-root-spine > .rail` TL；`.nbrick.nseat .seat-spine-name` BL。

## 3. 无 last-child/紧邻残留

- 新规则全部用 `~` 通用兄弟 + `:not(:has(...))` 否定；无 `:last-child`、无 `+`（尾件）。
- R2 保留 `.bhead + .band > .node-status-mark::before`（bhead 恒直接后接首带，xtag/spine 均在 bhead 前不影响相邻——注释已说明，属有意保留）。
- R5 nknot / R6 xtag / R7 btype / R8a bhead 均无 last-child/紧邻。

## 4. 非阻断标注（非 findings）

1. 变体矩阵 F11/F12/F13/F15 未测（t185 自述），逻辑按 K3 §3.2 覆盖；F8 afterContent=none 为上游 U1 已知，已如实。
2. 保留的 R2 是唯一仍用 `+` 的规则，靠 bhead-首带恒相邻的结构事实，注释已举证。

## 5. 验证命令

- node --check assets/viewer-cardskin.js → exit 0
- git diff b3301de..HEAD --stat → 1 file（viewer-cardskin.js +3−2；零越界）
- git diff 561986f^ 561986f --check → exit 0（无空白告警）
- git status --porcelain → 干净
