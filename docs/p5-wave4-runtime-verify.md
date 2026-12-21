# P5 Wave 4 运行验证记录（2026-12-22 00:0x–00:4x）

前置：master 03be655（4 merge）+ 部署（viewer v36 + 17 assets）。窗口 4920498 非前台 → DevTools console eval + document.title（同 Wave2/3）。
加载检查：`{"col":"object","inh":"object","esc":"object","slot":"object","n":6,"knot":0,"slotEntry":true}`

## P 继承上下文 —— PASS
- `#bpv-inherit` 存在，label「继承上下文（接在上一层后面，从它做完的最后一轮分叉出会话）」
- 根层（#node-parent=""）→ vis:false；设 parent=N0 + change → **vis:true** ✓
- 勾上 want()=true → 再点 false ✓；取消表单已关 ✓

## R 插槽 —— PASS
- 点 #bpv-slot-entry → dialog 打开：文本「插槽 N0 11 N1 22 … N5 专家测试 刷新 × 预设 default · N0 · 普通 · **4 个有效块** · 0 个不要 · 节点前 系统说明 自带 Selector 自带 专家 自带 · 轮前 ·（没有）· 轮中 · 到点 边做边说 自带 · 轮后 ·（没有）· 这个节点不要的（0）· 从架子插一块到本节点（选一块）…」✓
- 关闭后 dialog.open=false（元素留在 DOM 但已关）

## Q Esc 停止 —— 部分观测
- BpvEscStop API: [version, enabled, target, pending]；sel=0 时合成 Escape → defaultPrevented=false（无目标不拦）✓
- 真·选中运行节点的停止路径未观测（当前无选中运行节点）

## O 折叠 —— ❌ FAIL（运行验发现；已开修 p5/collapse2 t87–t89）
1. 平台操作 挪节点 N1 上一层=N0 (ok:true, 挪了:true) → getTree: N1.上一层=N0, N0.下一层们=["N1"]；但 **.nknot = 0**, bricks 6。
2. 根因：MirrorRender `真孩子(n) = (n.children||[]).filter(...)`（client.js:477）；而 台树 一律 `children: []`（client.js:1737；:1719 注释：自由蓝图 渲染器不按上下级画线，children 清空、roots 是全部卡）。→ 子树折叠 在现役扁平台树下是死路径。
3. PoC：currentTree.nodes 的 children=下一层们 → BpvHost.重排() → **.nknot 1**；点它 → localStorage `blueprint.fold|<项目>=["N0"]` 写入，但 bricks 仍 6（未剪）。
4. 为什么没剪：viewer renderTree:539 `m.setData(Object.assign({}, tree, …))` 浅拷贝 → mirror 内部 roots 还是 setData 时的旧副本（全 6）；把 currentTree.roots=根们 再 重排 无效（就因此）。
5. 修法：**wrap `window.__BpView.台树`**：返回前对节点补 children=下一层们.slice()；t.roots = t.根们.slice()（每次 renderTree 都走 台树 → setData 拿到正确数据）。→ 已派 t87 writer-ds2 / t88 reviewer-ds3 / t89 executor-ds（p5/collapse2，含 guide 文案更新）。
6. 现场已恢复：N1 回根（up null, ord 1）、折键清、knots 0、bricks 6；title 还原、DevTools 关。

## 未观测
- Q 真停止；P 真提交 继承上下文；R 的写动作（拿走/放回/装）；O 修复后重验（等 t89）。