# P6 Wave6 皮肤对齐 运行验（2026-12-22）

前置：master b3cb237（3 merge）+ 部署 24 assets + viewer v38。

## 加载 / 观感
- reload 后 tab 回 团队协作 → 切回 Blueprint → 截图：**深色画布**（不再白布）、顶部 **Hero KPI 4 卡**（节点进度环/在做/等你/停着）、玻璃卡。
- 模块：`{cs:'object', hero:'object', glass:'object', n:6}`
- W：skinSurf 深色渐变（80/50）、ink #f9fafb、body data-ds-dark-theme true、`#bpv-canvasskin` 在
- Y：`bpv-glass-style` 在；hero radius 18px

## X Hero KPI —— ❌ 运行 2 个 bug（已派 t121–t123 修，p7/hero2）
1. **0/0 不刷新**：n=6 但 hero 文本「节点进度 0/0 0% · 在做 0 · 等你 0 · 停着 0」。原因：刷新只在 init/refresh()/document click — **没监听 bpv-frame**（树异步载入后不变）。
2. **压住根卡**：hero rect top≈44 height 91 bottom 135；第一张 brick top ≈76 → overlapBricks 1（z5 拦点击）。t116 预警成真；设计 56/80 的估算是未缩放坐标，fit 后实际 76。
修法建议已写 t121：加 bpv-frame 刷新；让 hero 占真实布局空间（--bpv-hero-h + #viewport top 计算，注意 headerfit 的 top var 兼容）。

## 待办
- t121 writer-ds 修 → t122 reviewer-ds3 查 → t123 executor-ds2 验 → 合并 → 再运行验（截图 + 数字/重叠）