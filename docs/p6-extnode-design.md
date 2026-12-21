# P5·S 外置节点完整版设计（viewer-extnode.js）

- 模块：S 外置节点完整版（就绪灯 + 外部模型/思考），接 P2·J 外置 v1
- 分支/worktree：p6/extnode · Blueprint-Sidebar-p6-extnode（基线 master b6a5143=v37）
- 设计人：reviewer-ds；日期：2026-12-22
- 上游：blueprint-canvas/加节点.js（外置区）、blueprint-studio/src/平台入口.js、blueprint-studio/src/子代理.js、blueprint-defaults/src/外部agent/目录.js。行号均为本机编译产物。

## 0. 结论一页

P2·J 外置 v1（viewer-addplus.js 补外置）已经：GET ?加节点=1 的 外部们（就绪清单）→ 外置映射 7 项 → 给 #node-type 追加「外置·名」option。缺的是就绪灯与外部模型/思考。取证结论：**就绪灯与模型/思考不在 ?加节点=1 里**——它们各由独立端点喂（/studio/api/subagents 三盏灯、/studio/api/subagents/models 模型目录）。

**v1 = 纯新增 assets/viewer-extnode.js（window.BpvExtNode）+ 一处最小接线点**：①读 /studio/api/subagents 拿 7 个外部 agent 的三盏灯（程序/登录/测试）+ 就绪 bool，在 #node-type 的「外置·名」option 旁显示就绪灯；②选中就绪外置 → 读 /studio/api/subagents/models?agent=<key> 注入 模型/思考 下拉；③提交时把 {model,effort} 作 外部模型 进加节点 body（最小接线：viewer.html addNode 读 BpvExtNode.当前模型() 加一行）。外部们=[]（当前环境）时：就绪灯照实显示（subagents 全量 7 项三盏灯），模型/思考区不出现（无就绪 agent），外置 option 不追加（v1 既有行为）。

## 1. 取证（外部们 结构 / 就绪灯 / 模型 / 上游 UI）

### 1.1 ?加节点=1 的 外部们（平台入口.js:279-288）
- `外部们 = 外部Agent们.filter(外部可选).map(项 => ({键: 项.executor, 名字: 项.名}))` —— **只有 {键, 名字} 两字段，ready-only**（开关=true 且 就绪=true 才进，:278 外部可选）。无就绪灯、无模型们、无 effort。
- `外部Agent们`（目录.js:31）= Agent目录 7 项（codex/claudeCode/antigravity/pi/kimiCode/miniMaxCode/grok），每项 {key, 名, 短名, 驱动, 类型, executor, 卡片, 程序/参数/登录/登录状态(ACP)}。

### 1.2 就绪灯（子代理.js —— /studio/api/subagents）
- 三盏灯 = 程序/登录/测试（子代理.js:1 注释「Codex／Claude Code 的检测（程序、登录、测试三盏灯）」）。
- 检查 返回 `{程序:{在,版本}, 登录: bool|null, 登录命令, …}`（子代理.js:84/:98）；`就绪Of(检查,测试,范围)` 得 就绪 bool（:248）。
- 外部状态 = `{开关, 就绪}`（:539-541）；就绪状态 = `{检查, 测试, 就绪}`（:435-446）。
- 端点：`/studio/api/subagents`（GET 列表含 检查/测试/就绪/模型们）、`/studio/api/subagents/check`、`/studio/api/subagents/models?agent=<key>`、`/studio/api/subagents/login`、`/studio/api/subagents/try`（加节点.js:235 同口径）。

### 1.3 外部模型/思考（加节点.js:237-349）
- 模型目录 = `/studio/api/subagents/models?agent=<key>`（加节点.js:238 读外部模型目录）；返回 模型们 + 每模型 effort 档（`外部模型值` :250-258 给 {model, effort, 档们}）。
- 提交形状 = `外部模型: {model, effort}`（加节点.js:37-38 外部模型干净；平台入口.js:341-357 外部模型Of 校验 model/effort）。

### 1.4 上游外置 UI（加节点.js）
- 类型卡列出外部 Agent（`外部可选` 才可选，:248）；未就绪显示「· 未就绪」（:744）。
- 选中外置 → `外部模型选择`（:275-349）：模型下拉（subagents/models）+ 思考强度下拉（档们）+ 就绪时可选（`可选: Agent可用` :755）。
- 就绪灯/检测/登录入口在「Agent 管理」页（subagents check/login/try），不在加节点表单内（v1 我们的就绪灯照 subagents 只读状态展示）。

## 2. v1 可行范围（外部们=[] 下的如实）

- 当前环境 外部们=[]（无就绪 agent）。但 `/studio/api/subagents` 仍返回全量 7 项 + 三盏灯 + 就绪 bool。故：
  - **就绪灯可验**：7 个外部 agent 的三盏灯如实显示（程序未装→程序灯不亮；未登录→登录灯不亮；未测试→测试灯不亮）。
  - **外置 option 不出现**：外部们=[] → addplus 补外置 不加 option（v1 既有）；S 模块不改此行为。
  - **模型/思考区不出现**：无就绪 agent → 不注入模型/思考下拉。
  - **空态**：S 模块在 #node-type 外置区显示「无外部 agent 就绪（去 Agent 管理装/登录/测试）」如实提示。

## 3. 实现（assets/viewer-extnode.js，window.BpvExtNode）

- **就绪灯**：打开加节点表单（#node-type 存在）时读一次 `/studio/api/subagents`（GET，缓存；失败静默→就绪灯不画）→ 按 executor 映射到 #node-type 的外置 option，option textContent 追加「（程序/登录/测试 三灯）」或加 title 说明。三盏灯字符：程序 ▣/登录 ☑/测试 ✓（就绪=实，未就绪=虚）。
- **模型/思考**：监听 #node-type change；选中外置类型且 就绪 → 读 `/studio/api/subagents/models?agent=<key>` → 在表单注入 模型 select + 思考强度 select（档们）；未就绪 → 不注入，提示未就绪。选择存模块态。
- **提交集成（最小接线点，viewer.html 1 处）**：addNode 的 body 构造（viewer.html:813 附近）加一行——若 类型 是外置（不在 普通/专家），`if (window.BpvExtNode && BpvExtNode.当前模型()) body.外部模型 = BpvExtNode.当前模型()`。这是唯一共享改动。
- **模块自身**：读 subagents 用自有 fetch（/studio/api/subagents、/studio/api/subagents/models，绝对路径+credentials，B3/B4 同构）；零定时器/零 EventSource/零 observer（就绪灯只在开表单时读一次）；textContent；幂等；BpvHost 缺席 no-op（就绪灯不画，不影响加节点）。

## 4. 验收判据（预注册冻结）+ 盲验（外部们=[] 下可验部分）

| # | 判据 | 盲验姿势（外部们=[] 下） |
|---|---|---|
| S1 | 就绪灯读取 | 开加节点表单 → 模块 GET /studio/api/subagents（Network 可见）；#node-type 无外置 option（外部们=[]，v1 行为） |
| S2 | 空态如实 | 外置区显示「无外部 agent 就绪」类提示；不显示模型/思考下拉 |
| S3 | 就绪灯三态（若本机装了某 agent 程序） | 装 codex 程序但未登录 → 程序灯实、登录灯虚、测试灯虚（subagents check 回 程序.在=true 登录=false） |
| S4 | 无回归 | 加节点表单 普通/专家/大师/模型/档位 照常；subagents 读取失败静默不崩 |
| S5 | 资源/红线 | 零定时器/EventSource/observer；diff 仅 +viewer-extnode.js + viewer.html 1 行接线；node --check exit0 |

## 5. 不可验点（如实列）

- **外部模型/思考选择**：需就绪 agent（外部们 非空），当前环境无 → 无法实机验模型下拉/档位/提交 外部模型。仅静态取证 + vm mock 可验逻辑。
- **登录/测试流程**：需真实外部 agent（登录沿各自原生位置），不做、不验。
- **端到端建外置节点**：需就绪 agent 才能 加节点 外部类型 真建成并跑。

## 6. 给 writer 的实现要点
1. 就绪灯/模型/思考 全读 /studio/api/subagents 系端点（自有 fetch，非 ?加节点=1）。
2. 最小接线：viewer.html addNode 加 外部模型 一行（读 BpvExtNode.当前模型()，仅外置类型）。
3. 外部们=[] 时如实空态，不造假 option/不下拉。
4. 零定时器/EventSource/observer；textContent；幂等；BpvHost 缺席 no-op。
5. 三盏灯/模型目录读取失败静默降级（不崩、不挡加节点）。
