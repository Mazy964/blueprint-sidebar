# P6 Wave 5 运行验证记录（2026-12-22）

前置：master ef46117（4 merge）+ 部署（21 assets + viewer v37）。DevTools console eval + document.title（同前）；中途模拟窄屏用 iframe inline width（已清并 reload 恢复）。

## 加载检查 PASS
`{"ext":"object","media":"object","run":"object","hf":"object","n":6,"mid":true}`

## T media 页 PASS
- 点 #bpv-media-entry → dialog 打开：大师页签列出 4 位（Blender 建模（案例）/ plan / PPT 大师（案例）/ spark）含 技能 / Agent
- 切「技能」页签 → 技能列表（agent-teams-interrupt-resume 等）；× 关 → dialog gone

## U 外部 run 页 PASS（空态）
- 点 #bpv-extrun-entry → dialog，`[data-extrun=empty]` 在：
  「当前项目没有外部节点（Codex / Claude Code）…这一页只读外部节点的任务与执行记录…」

## S 外置节点 PASS（就绪 0 态）
- 点 加节点 → `#bpv-extnode-panel`：
  「外部 agent 就绪 0 / 7 · Codex 程序 ▢ · 登录 ☐ · 测试 · Claude Code … · 无外部 agent 就绪（去 Agent 管理装/登录/测试）」
- `#node-type` options = [普通, 专家]（顶栏直开表单时 addplus 不补外置 → t97 已注明的既有路径）

## V 窄屏 header PASS
- 默认宽度：**innerWidth 846** → `BpvHeaderFit.active()=false`（>640 断点不生效）→ sw=cw=846、flexWrap nowrap、vtop 37、hh 81（原 CSS 未破）
- 模拟窄屏：临时 iframe inline width 360 → iw 360、**active()=true**、**sw=cw=360**、wrap、hh 96、**vtop 97 跟随**、guide 钮 73..99 `inView:true` ✓
- 之后清 inline + reload → iw 846、active false、hf object、bricks 6（布局恢复）

## 备注
- 模拟窄屏改 iframe inline style 期间侧栏 layout 暂变窄(300)→ reload 后回 846（已确认）；非产品缺陷。
- 未观测：U3–U5（无外部节点，夹具）；外置模型/思考下拉、端到端建外置节点（需就绪 agent）；技能正文点开（design 的 headless 已测）。