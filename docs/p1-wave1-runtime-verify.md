# P1 Wave 1 运行验证记录（2026-12-21 19:00–19:35）

前置：master 40652be（三合并）+ 部署 local-plugins（viewer v33 + 3 assets）；iframe 重载后 BpvQuestionnaire/BpvDrag 为 object。
环境：innerWidth 1920 / iframe at (1311,78) 609×954 / 截图 1792×963（系数 0.9333）。

## P 方案审核 —— PASS
1. 信息.db 插 方案 `FT-审核测试`（提的 N2，待定，1 项）→ UIA 即刻出现审核条：
   「N2「33」 提的分工方案 · 新建 1 个 / 不要 / 确认 / ＋新增节点 / 改」（Button helpText 齐全）
2. invoke「确认」→ db：方案.状态 待定→**确认**；新节点 **N6 审核测试灰卡（普通）**；审核条收走
3. UI 删除 N6 → 确认框「删除「审核测试灰卡」？…取消/移入回收站」→ 移入回收站 → 节点表回 N0–N5，回收 N6
4. 第二条 `FT-审核测试2` → invoke「不要」→ 状态 **撤了**
5. 清理：delete from 方案（回 0 行）；临时脚本删除。

## Q 问卷 —— PASS（合成帧走通 UI 全链路；真实 ask 被 DSH 秒答）
发现：
- **blueprint 节点预设没有 ask_user_question 工具**（agent.cordis.yml:9-10：dsh 的 tool-ask-user 11-20 撤了）→ 对节点说让它调 → 回「当前会话没有可用的 ask_user_question 工具…」
- 子代理调 ask → 拒：「human interaction is unavailable while the calling agent is owned by another live agent」
- 根会话 tools.ask_user_question → 审批策略 never-ask 下被 DSH 兜底**秒答**：{"answers":[{"id":"q1","selected":["继续"]}]} → 同时模块收到真帧并显示 toast「已回答：会话 9425fe02…」
- studio 问答链是全局 ctx.on('user-questions/request')，非节点会话也 pending.set+send（问答链.js:109-110）

合成帧（DevTools console，iframe window）：
```js
w.dispatchEvent(new w.CustomEvent('bpv-frame',{detail:{type:'blueprint.ask',kind:'question',rpcId:'test-synth-1',session:'test-session',questions:[{id:'q1',question:'问卷测试：要继续吗？',header:'问卷测试',options:[{label:'继续'},{label:'停止'}]}]}}))
```
→ UIA：**Button「1 件待答」helpText=「有节点在等你回答——点开问卷」**
→ 点角标：列表「问卷（1 件待答）… 会话 -session 题：问卷测试：要继续吗？ 等你回答」
→ 点该行：问卷卡「问卷 · 会话 -session / 问卷测试：要继续吗？/ RadioButton 继续 · 停止 / Edit 自填（可选）/ 不答了 / 提交回答」
→ 选「继续」→「提交回答」→ toast「**这条问题已经处理过了**」（studio not-pending 中性收尾）→ 角标消失。
（respond accepted 的真实 pending 路径未能在线上观测：当前策略下问不到 pending 态 → 该分支为由 review/verify 静态确认）

## G 拖节点 —— PASS
1. DevTools 读 `.nbrick` rect（iframe CSS）：N0 x40 y481 w66 h29 … N4 x410；BpvDrag=object
2. 坐标换算：screen=(iframeLeft 1311 + x, 78 + y) ×0.9333 → N0 中心截图 (1292,535)，N4 中心 (1637,535)
3. `cua.drag(1292,535 → 1637,535)` → db：**N0 上一层=N4, 序=0**（原 null）
4. UI 跟进：文档里 N0 挂到 N4 下面（N4 → 待回答 → agent N0 …）
5. 恢复：`BpvHost.平台操作({动作:'挪节点',编号:'N0',上一层:null,序:0})` → {"ok":true,"value":{"挪了":true}} → db N0 上一层 null 序0；UI N0 回最前

## 环境事故记录（非产品缺陷）
- 期间 DSH auto-review 中间件 CONTEXT_WINDOW_EXCEEDED（审查模型见 ~792k tokens，>1M）→ 所有嵌套工具被拒；用户把审批策略改 never-ask 后恢复。
- DevTools 注入为验证手段（非产品路径）；已关。

## 清理状态
db：方案 0 行；节点 N0–N5 全根（N0 序0，N1..5）；N6 在回收站。临时脚本已删。