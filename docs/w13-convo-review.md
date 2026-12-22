# W13·C 查：对话阅读面 code review（w13-convo-review）

- 审查对象：p13/convo 分支 diff（基线 5a59b81 → HEAD 15164be，t172 实现 + t171 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t172 实现正确：纯新增 assets/viewer-convo.js（271 行，window.BpvConvo v1）——#stage capture dblclick → .nbrick → node.会话，
开 dialog 只读 GET /studio/api/history?session&要=对话&首屏=1，M1 渲染 message(user/assistant)+turn_tail+blueprint.ask 金纸条，其余跳过。
三重 stale 守卫、native dialog 关闭、无泄漏。diff 实现仅 +viewer-convo.js，零共享改动。

## 1. 对照设计（入口/只读/渲染/样式）

- 入口：`stage.addEventListener('dblclick', …, true)` capture → `e.target.closest('.nbrick[data-brick]')` → 节点Of 找 node.会话；无会话 status「这个节点还没开对话」warn 不开窗；不动单击、不 preventDefault。
- 只读：唯一 fetch = 读() 的 GET /studio/api/history（session/要=对话/首屏=1，same-origin no-store）；0 POST/介入/轮询/observer。
- 渲染 M1：`type==='message'` 仅 role user/assistant → 正文文本(m) 取 content 中 type=text 文本 → p.bpv-convo-said(data-role, pre-wrap)；`blueprint.turn_tail` → hr.bpv-convo-tail；`blueprint.ask` → .bpv-convo-ask 金纸条（head 等你回答 + 问文 question/detail/options/approval toolName/reason）；其余（thinking/tool/event/过程组/材料/阶段线）跳过（M2+）。
- 样式：dialog 玻璃卡（--at-surface-card/border-glass/radius-card/shadow-card）+ 金纸条（--st-ask-rail/paper/ink），对齐 design §5。

## 2. stale 三重守卫 / 关闭

- 活(dlg) = 当前.dialog===dlg && dlg.open!==false && dlg.isConnected!==false（换开/已关）；项目切走 = getProject()!==项目 → dlg.close() 并弃。
- 读() 在 fetch 后、JSON 后、绘制前各查一次活/项目切走，慢响应不写旧 dialog/旧项目内容。
- 空会话：data.note → 写note 原文；data.ok===false → message；HTTP/JSON 失败 → note；均不崩。
- 关闭：× / backdrop(ev.target===dlg) / Esc(native) → close → 清理 remove + 当前=null；连续开先 `当前=null` 再关旧 dialog，旧 close 后到不误清新 当前。

## 3. 无泄漏 / 幂等

- fetch 恰 1（唯一 GET）；0 timer/observer/innerHTML/eval；1×style + 1×#stage dblclick（页级，随文档回收）。
- 幂等 window.BpvConvo + style id；BpvHost 缺 getTree/getProject/status → no-op；顶层 try/catch。

## 4. 非阻断标注（非 findings）

1. `if (data.note) { 写note; return; }` 在绘制 entries 之前短路——若服务端未来在带 entries 时也返回截断类 note，entries 会被遮；按 design §1 取证（note=空会话）当前正确。
2. 问文(entry) 对 approval/question/text 做了多层兜底，形状变化时不抛、返回「（问题正文缺失）」，如实。

## 5. 验证命令

- node --check assets/viewer-convo.js → exit 0
- git diff 5a59b81..HEAD --stat → 1 file（viewer-convo.js +271；viewer.html 未动）
- git diff 15164be^ 15164be --check → exit 0（无空白告警）
- git status --porcelain → 干净
