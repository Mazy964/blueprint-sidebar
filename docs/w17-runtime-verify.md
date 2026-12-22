# W17 运行验 — 卡片按钮 click 被 viewport pointer capture 抢走（已修）

合并 8929fc9（merge p17/pointerfix）；部署 viewer.html；push → 切 Blueprint tab → iframe 已含 W17（inline 文本 "W17：真正开始拖" true）；n=6；状态 N4 等你 N5 没开始 N0 停了 N1 等你 N2 停了 N3 等你。

## 真实 CUA 鼠标点（修前 → 修后）
- 修前：pointerdown/mousedown→node-mark，mouseup/click→DIV(#viewport)，mark false（不生效）
- 修后：真实 CUA 点 N4 node-mark（截图坐标 1318,480）→ **mark false → true** ✓
- 恢复：平台操作 标记 循环:true → resp.value.标记 false → mark false ✓

## 真拖仍 pan ✓
- 空白点 (1680,851) hit=stage → drag 30px → stage transform translate 166→198 (+32) scale 0.75 不变
- 点了「适配」fit 复位

## 备注
- 状态改动：仅 N4 标记 经 真点击→恢复；N2 之前已回停了。
- 诊断期间装的捕获监听（__c3/__dbg 等）随 iframe reload 消失。