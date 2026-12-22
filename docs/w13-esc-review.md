# W13·E Esc 边界 D1/D2 code review（reviewer-ds t176）

- 对象：p13/convo D1/D2 diff（ba23081 → c52165c，4 文件 +80/−19）+ 对照 docs/k3-escux-discussion.md。
- 复审员：reviewer-ds；日期：2026-12-22。

## 总判：PASS（可合）

无 blocker / 高 / 中 / LOW。D2 回退安全（候选 0 才进、唯一匹配、可停闸不动、歧义不拦）；D1 文档口径忠实于 K3。

## 1. D2 回退（assets/viewer-escstop.js）

- 抽出 `视图会话()`（:77-85，读 BpvNav.state().session，空→null）与 `同会话唯一(list,s)`（:87-93，恰 1 返回节点、0/歧义→null）——原 候选>1 分支的内联读+扫描逻辑逐字等价，纯重构无回归。
- `选中节点()`：候选=1 直接返回；候选>1 走原「nav session 仲裁」；**候选=0 才进新 D2 回退**（同会话唯一(tree.nodes, session)）。
- 安全性：①只在候选 0（无 .sel 高亮）时回落；②同会话唯一 0/多 → null（不拦）；③回退命中仍过 `可停()`（状态==='在做' && 类型 普通/专家，onKey :185 / 只读目标 :209）；④多候选不回落（仍旧仲裁）。

## 2. D1 文档（docs/esc-boundary.md + README + p5-escstop-design）

- esc-boundary.md 47 行：Esc 仅 viewer 可见/焦点在 viewer 时有效；.sel / D2 回退 / >1 仲裁 / 可停闸；点卡进对话 → iframe 销毁 → Esc 归 DSH 原生；上游无冲突（左窗对话、常驻宿主 window 监听）——忠实 K3 §1.3/§2/§3。
- p5-escstop-design §2.1 step4「0→null」改为「0→D2 回退」；§3.2/§6 补收益（renderTree→重打高亮竞态窗）+取舍（无 .sel 按 nav session 隐式命中、停止面略变宽，靠 可停+歧义不拦 两闸兜底）。README 加入口指针。全 doc-only。

## 3. 无副作用 / 验证

- 唯一代码改动 = viewer-escstop.js（+2 助手函数 + 选中节点 回退分支）；0 新增定时器/网络/observer/监听（keydown 既有）。
- node --check assets/viewer-escstop.js → exit 0。
- diff 范围：4 文件（escstop.js 代码 + esc-boundary.md/README/p5-design 文档），无其它实现文件。
