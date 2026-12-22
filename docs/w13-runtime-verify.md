# W13 运行验（2026-12-22 14:1x）— viewer-convo M1 + Esc D2 回退

合并 fe5bfe6（merge p13/convo）；部署 viewer v43 + assets/viewer-convo.js（新）+ viewer-escstop.js。push。

## 过程
- 部署后发现窗口在 sub-session 视图（agent-teams:blueprint-ops-pipeline 队员会话）→ 点面包屑 Button「排查blueprint插件白屏并改DSH形态」回主会话；侧栏回来（团队协作 tab）→ UIA SelectionItem.Select 选 Blueprint tab。
- iframe 已有 Wave13（BpvConvo object · BpvEscStop object · n=6）→ 不用再 reload。

## C 对话阅读面 M1 PASS
- 在 #stage N1 砖的 .band 上 dispatch dblclick → dialog#bpv-convo-dialog 出现
- 正文: 「N1 · 22 × 请只回复两个字：好了。然后结束本轮。 好了 复现测试：只回一个字「好」 好」 → 连续正文渲染 ✓
- dlg.close() → 500ms 后 dialog 移除 ✓
- （未注入 input/textarea → 只读）

## E Esc D2 回退 PASS（运行）
- 平台操作 开始 N2 → 状态 在做；BpvNav.highlight(N2 会话) → .sel [N2]；手删 .sel 类 → sel 0（候选 0）
- **BpvEscStop.target() → {号:'N2', node_id:'N2'}**（D2 回退：BpvNav.state().session 唯一匹配）✓
- 合成 Esc → ret:false · defaultPrevented:true · state **停了** · status 「已暂停：N2」✓

## 数据变化
- N2 在做→停了（测完）；其它状态未变（N1 等你 N4 等你 N3 等你 N5 没开始 N0 停了）