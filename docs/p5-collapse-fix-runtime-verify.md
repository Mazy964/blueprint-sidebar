# P5 Wave4 · O 折叠修复后运行验（2026-12-22）

前置：master e034db9（merge p5/collapse2）+ 部署 collapse.js 137行/guide.js。

## 结果
- reload 后 col:object, n:6
- 平台操作 挪节点 N1 上一层=N0（序0）→ loadTree → **.nknot = 1** ✓（修前 0）
- 点 .nknot → **bricks 6→5**（ids N0,N2,N3,N4,N5，N1 被隐藏）· fold 键 `blueprint.fold|…=["N0"]` 写入 · wires 0 ✓
- 再点展开 → bricks 6 · wires 2

## 重线问题（reviewer t88 预警属实）
- 展开时 #wires 2 条 path 对同一父子边 N0→N1：
  - kidsOf 旧曲线 `M260,124 C155,124 155,268 50,268`：属性 d/fill/stroke=var(--edge-live)/stroke-width=1.5/**data-from=N0/data-to=N1**
  - 宿主直角线 `M140,168 V196 H150 V224`：**data-canvas-wire**/data-vertical=1/data-elbow=28/data-tint=var(--ink)|1.25
- 根因：children 非空 → MirrorRender dormant kidsOf 连线循环（client.js:1077-1099）被唤醒；宿主线已有 data-canvas-wire。
- 修法：viewer-collapse.js 注入 CSS `#wires > path:not([data-canvas-wire]):not([data-keep]){display:none}` → 已派 t90 writer-ds2 / t91 reviewer-ds3 / t92 executor-ds（p5/collapse3）。

## 现场
- N1 已回根（up null, ord 1）；bricks 6；knots 0；fold 键已清；title 还原；DevTools 关。