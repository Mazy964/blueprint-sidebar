# P5 Wave4 · O 修2（重线）运行验证（2026-12-22）

前置：master 2e98ce0（merge p5/collapse3）+ 部署 viewer-collapse.js。reload → col:object。

## 结果 PASS
- 挪节点 N1 → 上一层 N0（序0）→ loadTree → knots 1, bricks 6
- 点 .nknot → **bricks 5**（折叠）；再点 → **bricks 6**（展开）
- 展开后 #wires 2 条 path：computed display = **[\"none\",\"inline\"]**，data-canvas-wire = [false, true]
  → kidsOf 旧曲线 display:none（被隐藏），宿主 data-canvas-wire 直角线可见 → **每条边 1 条线 ✓**

## 清理
N1 回根（up null, ord 1）· fold 键 \"[]\" · knots 0 · bricks 6 · title 还原 · DevTools 关。