# Wave 16 · 卡片圆角「统一否定式契约」（K3 docs/k3-card-template-variants.md §3）

用户：还有多少这种可以模式化模板化的，让 Kimi 排查统一处理 → K3 穷举变体空间后给契约。

## 契约（§3.1）
- 贴底 = `:not(:has(~ 流内尾件))`（流内尾件全集 = nplugins / bfoot / node-seat-extension）
- 末带 = `:not(:has(~ .band))`（不是 :last-child）
- 绝对定位件（nsubs / nknot / xtag / spine）永不进判据

## 改动（§3.2）
- 删 5 条旧规则：R1 band:last-child>rail · R3 has(+.bfoot,+.nsubs+.bfoot) · R4 band:last-child>mark · R11/R12 p15 has(+nknot)
- 新增契约三条：末带∧无流内尾件 → rail / node-status-mark BL；末带∧has(~.bfoot) → mark::after BL
- 新增 M3 nplugins 尾件两底角 · bfoot 加 :not(:has(~ .node-seat-extension)) 守卫 · M2 seat-ext BR · M1 spine 三规则（nhead 两左角 / nseat rail TL / seat-spine-name BL）
- 保留：R2 bhead+band::before、R5 nknot、R6 xtag、R7 btype、R8a bhead、R9/R10

## 验收
F1–F15 变体矩阵（K3 §4）Chrome computed；F2=N1/N5 回归；F3=band+nsubs+nknot；F4=仅 nsubs；F9/F10 根卡 spine。

## 备记
- p15 已合并（1d039f5）→ W16 会删它那两条（被契约覆盖）。
- 上游缺陷 U1（canvas:964 紧邻假设）不代修，上报备记。