# P6 Wave6 · X Hero 修复后运行验（2026-12-22）

前置：master 03119e4（merge p7/hero2）+ 部署 viewer-hero.js。

## 结果 PASS
- reload → 切 Blueprint → 量：n=6；**heroTxt 「节点进度 0/6 · 在做 0 · 等你 2 · 停着 4（停了1·没开始3）· 0%」** ← 数字正确（修前 0/0）
- heroBottom 152 < vtop 161 （gap 9）→ **overlapBricks 0**（修前 1）
- `--bpv-hero-h` 109px；--bpv-hf-top 36；viewport top 161 = 36+109+16
- 截图：4 张玻璃 KPI 卡（节点进度环 / 在做 / 等你 / 停着）在顶；画布在其下（深色），不重叠

## 清场
- title 还原 · DevTools 关。