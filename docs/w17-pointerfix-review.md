# W17 查：viewport pointer capture 修 review（w17-pointerfix-review）

- 审查对象：p17/pointerfix 分支 diff（基线 ea9c767 → HEAD 0b9f52d，t188 实现）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t188 修复正确：仅 viewer.html 内联 pan 块 +10/−3——pointerdown 不再立即 setPointerCapture，改到 pan() 首次跨 >4px 才捕获；
pointerdown 加 interactive guard（closest button/a/input/…/[role=button]）命中即不起 pan。canvas 自有拖节点（拖节点.js:269/:648）独立处理砖拖，guard 正确让位。

## 1. 只改那段 / 捕获推迟 >4px

- diff 只落在 viewer.html 723–748 pan 块（+10/−3），零越界；node --check、git diff --check 均过。
- pan()：`if (!down.moved) { down.moved=true; classList.add('panning'); try{ viewport.setPointerCapture(down.pointerId) }catch{} }`——只在首次跨 >4px 捕获一次，后续 move 不重复 set；down 增 pointerId 供延迟捕获用。
- release：hasPointerCapture→releasePointerCapture 原样；window pointermove/pointerup 兜底原样。
- 正确：捕获推迟后，纯 click（无位移）不捕获 → click target 不再被 #viewport 抢走（原 bug）；真 drag 才捕获，移出窗口仍收 up。

## 2. interactive guard 是否过宽（band/[role=button]）

- guard：`e.target.closest('button, a, input, textarea, select, label, summary, [role="button"])` 命中 return，不起 pan；空/卡体仍可拖（pan）。
- canvas 自有拖节点：拖节点.js:269 `创建拖节点` 用 `window.addEventListener('pointerdown')`（:675）+ `stage.setPointerCapture(手.pid)`（:648，注释「指针捕获放常驻舞台」）；根卡拖整树 :257。砖/带的拖属拖节点职责，不属 viewport pan。
- 因此 band（交互带，`.band[data-node]` 可点/`.nbrick{cursor:pointer}`）被 guard 挡下 pan 是**正确**的：拖 band = 拖节点（树重排），不是镜头平移；guard 不过宽。
- 即便某砖无 role=button（guard 未命中），拖节点窗口级 pointerdown + setPointerCapture 仍先/后接管指针，pan 的延迟捕获会失败、镜头不误动；guard 是额外防线，语义一致。

## 3. 无泄漏

- 不改监听器数量（viewport pointerdown/move/up + window 兜底原样）；无新增 timer/observer；setPointerCapture/releasePointerCapture 对称（try/catch 容错）。

## 4. 非阻断标注（非 findings）

1. guard 依赖 band/砖带 [role=button]（task 已断言 band 是 [role=button]）；若未来某砖无 role 且拖节点也未接管，pan 会在砖上误启（边缘，canvas 拖节点已覆盖）。
2. t188 Chrome 只验了 button click/空白 drag/release；砖上「拖节点 vs pan」的真人肉搏未录，属盲验留待运行验。

## 5. 验证命令

- viewer 内联 2 段 node --check → exit 0（t188 已跑，5580/69845 chars）
- git diff ea9c767..HEAD --stat → 1 file（viewer.html +10−3；零越界）
- git diff 0b9f52d^ 0b9f52d --check → exit 0（无空白告警）
- git status --porcelain → 干净
