# P10·Q Esc 真停止 运行验（2026-12-22 10:33–10:39）

前置：master d43b2a8 + t154 设计。执行人=队长（DevTools console eval，viewer iframe 上下文）。

## 第 1 次尝试（N3）→ 发现官方选中路会离开 viewer
- 无现成「在做」→ B2 造态：点 N3（444 普通 没开始）`.node-toggle` → **RUNNING after 600ms**（status 在做）
- 官方路 C1：`band.click()` → sels:['N3'] pressed:['N3'] nav:{session:d8df…} **target:{号:'N3',node_id:'N3'}** state:在做 ✓
- ⚠ 随后 host openSession → **右侧栏整个关闭、Blueprint iframe 销毁** → 无法在 iframe 里按 Esc。
- 恢复：`打开右侧边栏` 按钮 → 侧栏「开始」页 → 卡片「Blueprint 打开 Blueprint」→ Blueprint tab 回来了（N3 已回话 25s → 等你）。
- 结论：官方 band 选中 = 跳会话 = 离开 viewer；要验 Esc 必须用不离开 viewer 的选中：`BpvNav.highlight(session)`（同 .sel/.selband 官方词汇，不发 openSession）。

## 第 2 次尝试（N2）→ PASS
- 点 N2（33 普通 没开始）`.node-toggle` → **RUNNING after 300ms**；`BpvNav.highlight(n.会话)` → hl:true → sels:['N2'] → target {号:'N2',node_id:'N2'} state:在做
- **Step D** 装 __escRec（wraps 平台操作/loadTree/status/fetch + postSeen 监听）
- **Step E 同步**：`{tgt:{号:'N2',node_id:'N2'}, stt:'在做', ret:false, dp:true, post:0, pend:['C:\\…\\测试项目|N2'], calls:[{动作:'暂停',编号:'N2'}], st:[['正在暂停 N2…','running']]}`
- **Step E2 终态**：cleared 0ms · **state 停了** · pending [] · loads 1 · statuses [[正在暂停 N2…,running],[已暂停：N2,success]] · fetch body {项目:…测试项目, 动作:'暂停', 编号:'N2'}（#status textContent 读时 "" 已被 SSE 冲；以 statuses 为证）
- **Step F 负对照**：{ret:true, dp:false, target:null, newCalls:0, seenDelta:1, pending:[]} ✓
- **Step G**：__escRec.restore() → 清 .sel → reload；reload 后 __escRec undefined；N2=停了; .sel N3 来自 host session-selected 重放（nav session …a59040370da4 = N3 会话）

## R1–R6
- R1 ✓（真态 在做 via node-toggle；target 对；sel 1）；R2 ✓ （ret false/dp true/post 0/pending 1）；R3 ✓（calls 1 暂停 N2；fetch body 带 项目；statuses[0] 正在暂停 N2… running）；R4 ✓（pending 0；state 停了；statuses 含 已暂停：N2 success）；R5 ✓；R6 ✓（restore + reload）

## 测试数据变化（如实）
- N2 没开始 → **停了**（被 Esc 停）；N3 没开始 → **等你**（第 1 次造态跑了；会话 25s，本轮费用 ≈¥0.082）
- 其余不变：N4 等你 · N1 等你 · N5 没开始 · N0 停了
- N3 的 .sel 是 host 当前会话高亮（正常）