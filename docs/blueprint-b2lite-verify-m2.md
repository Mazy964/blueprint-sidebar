# B2-lite M2 集成验证报告（blueprint-b2lite-verify-m2，t17 / 操作卡 v6）

- 执行：t17（executor，2026-12-21 14:46–14:58）。前置：t16 合并门 PASS（m2/ui=84fa64a、m2/ops2=4b16c12 全可合并）+ t12 M1 盲验归档。
- 通道：git 机械合并/语法/部署（哈希对账+junction 前后核）+ CUA UIA 盲验（含一次真实 对节点说 写请求，见 §2.2）+ 窗口矩形像素采样。

## 0. 结论一页

| 项 | 判定 | 一句话 |
|---|---|---|
| 合并+部署 | **PASS** | m2/ui（viewer.html +141/−3，v26）与 m2/ops2（viewer-ops2.js +102/−2，v2）--no-ff 两次零冲突并入 master（97199ff/77c6d6a）；语法全量过；部署哈希逐一=master，junction 前后=Junction |
| 缩略上砖 | **渲染链已由 t16 审查证成；运行时显示=无法盲验（环境受阻）** | 对节点说 触发的轮次在节点会话层失败（UNKNOWN 思考强度——环境条件非 viewer 缺陷），无已完成轮→无缩略可显示；树数据链（POST→loadTree→B8 重渲染）实测活（N1 状态翻转上砖） |
| 对节点说（P1 交互） | **PASS（机械链全通）** | 顶栏钮→表单（节点下拉含状态标注/话 textarea）→选 N1→填话→『说给它』→POST 接受→**N1 换类型钮转 disabled（开工过）=建后即读生效**→宿主即刻导航到 N1 会话（窗题『N1 22 — DeepSeek Harness』）|
| 节点信息面板字段（m2/ops2 v2） | **无法盲验（结构性）** | 入口仍=项目根砖名牌（canvas:809-811）+ openInfo 控制台口；当前项目无 Blueprint 根砖→面板开不了，四新字段（等你什么/parent/segments/list）未运行时触发——与 M1 同因 |
| 高亮重打（t14） | **未见可见高亮（随 t12 ④ FAIL 同因）** | 宿主在 N1 会话 + 多轮重渲染后，N0–N3 砖边均无 .sel 轮廓（蓝线采样 0px）；重打钩子调的是 BpvNav 高亮链——该链 t12 已判 FAIL，重打本身代码面 t16 过审 |

M1 归档（t12 结论原样带出）：① ops2 模块全链 PASS；② 开会话导航 PASS；③ **主题跟随 FAIL（根因=viewer.html:342 令牌镜像读 documentElement，DSW --dsw-alias-* 定义在 body→镜像恒空→双套 --at-* 落深色回退）**；④ 宿主→砖高亮 FAIL（session-selected 推送链未见生效）。**M2 未触碰 ③④——两 FAIL 仍开放，待修复任务。**

## 1. 合并与部署（机械核验）

| 步骤 | 结果 |
|---|---|
| git merge --no-ff m2/ui | **97199ff**：viewer.html +141/−3（t14 四件，v25.1→v26） |
| git merge --no-ff m2/ops2 | **77c6d6a**：assets/viewer-ops2.js +102/−2（v1→v2 四字段） |
| 语法全量 | node --check index.js/client.js/viewer-ops2.js/viewer-nav.js 全 exit0；viewer.html 内联两块（5387/48756 字符——第二块 +5975=M2 增量）×2 exit0 |
| 部署 | viewer.html（98437B，C823A56D…）+ assets/viewer-ops2.js（39847B，B024BB29…）复制到 local-plugins；index/client/viewer-nav 哈希与前部署一致未动；**junction 前后 LinkType=Junction** |
| 重启 | **无需**——M2 只动 viewer.html 与 assets（随标签重载生效）；index.js 未变 |

## 2. UIA 盲验逐项证据

### 2.1 v26 装载与工具栏

重开 Blueprint 标签后 iframe 全文档暴露，工具栏新增 `Button "对节点说"`（automationId=say，helpText=调 studio 官方接口对一个节点说一句话（在跑就插进这一轮，停着就开一轮——说话算开始））——v26 已生效。

### 2.2 对节点说（一次真实写请求）——机械链 PASS

**操作序列（UIA）**：invoke 对节点说 → 表单出现（节点 ComboBox + 话 Edit + 说给它 Button）→ Expand 节点下拉：选项 N0 11（停了）/ N1 22（没开始）/ N2 33（没开始）/ N3 444（没开始）——**选项带状态标注** → invoke N1 22 → setValue 话=『请只回复两个字：收到。然后结束本轮。』（树内 Edit value 复核一致）→ invoke 说给它。

**结果链（全部观察到）**：

1. 表单关闭（对话框从树中消失）；
2. **宿主主视图即刻切到 N1 会话**：窗口标题『N1 22 — DeepSeek Harness』——POST 对节点说 被服务端接受且回值会话，postMessage open-session 导航闭环生效（t14 契约：成功即刻导航+loadTree）；
3. **建后即读生效**：重挂 pane 的树里 **N1 换类型 钮由可点转为 disabled『已经开工过，不能换类型』**——N1 状态翻转（没开始→开工过）经 loadTree 即刻上砖（B8 管线活）；
4. **轮次本身在节点会话层失败**：N1 会话面板显示『本轮运行失败 / 请选择此节点的思考强度，再开始工作 / UNKNOWN』——与 N0 早前同款（节点会话缺思考强度，环境/数据条件，**非 viewer 缺陷**；会话输入栏的模型选择器显示 GLM-5.3 Default 但运行配置仍 UNKNOWN，尝试经菜单设置未成）。

### 2.3 缩略上砖——渲染位待轮次完成

当前四砖的带（band）均只有 ■/号/名/—/agent 基础行，无 .r2 次行——因为**没有任何节点有已完成轮**（N0/N1 的轮次都因会话思考强度失败）。缩略的生产条件=轮次结束取最后说的话（流水.js:85-92）；无完成轮→无缩略→无次行可显示。渲染链本身（守卫五连补写首带二行→raw 签变化→B8 重渲染）t16 已逐行审过。

**留人工（操作卡 §4-2）**：用户为任一节点会话设置思考强度（DSH 会话输入栏模型选择器或 studio 节点启动流）→ 对它说一句话 → 等轮次结束 → 不重开标签直接看砖次行出现缩略句。

### 2.4 面板字段（m2/ops2 v2）——结构性无法盲验

与 M1 同因：面板唯一 UI 入口=项目根砖名牌（canvas:809-811，`是项目根 && opts.onOpenProfile`），当前项目无 Blueprint 根砖；`window.BpvOps2.openInfo(编号)` 是控制台口。四新字段（等你什么 warn pill/parent 可点链接/segments children 段/list 可点清单）运行时未触发——t16 已 vm 冒烟 23/23 过其渲染逻辑。

### 2.5 高亮重打——未见可见高亮（随 M1 ④）

宿主停在 N1 会话、pane 经历多轮重挂/重渲染（对节点说→loadTree→renderTree 收尾=重打高亮() 挂点）后，N0–N3 四砖边界蓝线轮廓采样全部 0px——无 .sel/.selband。重打钩子（BpvNav?.state→highlight）调用的正是 t12 判 FAIL 的 session-selected→高亮链；链未通则重打无效果可显。t14 代码面 t16 已审（全链可选链+try/catch 无副作用）。

## 3. 操作卡 v6（用户验证序列）

**前置：无需重启 DSH**（M2 只动 viewer.html/assets；重开 Blueprint 标签即生效；若上轮验证后未重启过，直接开标签即可）。

| # | 操作 | 期望 | 判 PASS | 备注 |
|---|---|---|---|---|
| 1 | 开 Blueprint 标签 | 工具栏多出『对节点说』钮 | 钮在（v26 装载） | 已盲验 ✓ |
| 2 | 点『对节点说』→选节点→写话→说给它 | 表单节点下拉带状态标注；提交后主视图即刻切到该节点会话 | 宿主切会话+状态栏成功文案 | 机械链已盲验 ✓ |
| 3 | 轮次跑完后看砖次行 | 该砖带下出现一行缩略句（节点最后说的话首段≤80字） | 次行出现且随树推送更新（不重开标签） | **需先给节点会话设思考强度**（本轮环境受阻点） |
| 4 | 对 等你 状态节点开面板 | 面板 warn pill『等你回答/等你确认』+接在链接可点+清单可点 | 见 m2-api §7 | 需 Blueprint 根砖项目或控制台 openInfo |
| 5 | 主题切换（M1 遗留） | viewer 仍不跟随（已知 FAIL 待修） | 与 runtime-verify §2.3 一致 | 修复后应跟随 |
| 6 | 宿主切会话看砖高亮（M1 遗留） | 仍无高亮（已知 FAIL 待修） | 与 runtime-verify §2.4 一致 | 修复后 N 砖应带轮廓 |

## 4. 仓库同步 diff 清单（供队长 push）

本地 master 领先 origin/master（5492d06）：**adfcc36（t12 报告）+ 97199ff（merge m2/ui）+ 77c6d6a（merge m2/ops2）+ 本报告 docs 提交**。文件面：

```
viewer.html            | +141/−3   v25.1→v26（t14 四件）
assets/viewer-ops2.js  | +102/−2   v1→v2（t15 四字段）
docs/blueprint-b2lite-runtime-verify.md | 143 行 新增（t12 M1 盲验，adfcc36）
docs/blueprint-b2lite-m2-api.md         | 142 行 新增（t13，随本报告 docs 提交）
docs/blueprint-b2lite-review-m2.md      | 106 行 新增（t16，随本报告 docs 提交）
docs/blueprint-b2lite-verify-m2.md      | 本报告   新增（t17）
```

部署现场（local-plugins）与 master 哈希一致：viewer.html C823A56D…（98437B）、viewer-ops2.js B024BB29…（39847B）；index/client/viewer-nav/package.json 未动。

## 5. 验证边界声明

- 本轮含**一次真实业务写请求**（对节点说 N1：POST {动作:对节点说,编号:N1,话:…}）——任务书明示『对节点说一次→缩略更新』；该写使 N1 开工（换类型钮转灰）并创建 N1 会话（轮次因会话思考强度失败，会话留在测试项目——如实交代，后续用户设强度后可直接复跑）。
- 面板字段与缩略显示两项的『无法盲验』均为**环境/结构条件**（无根砖、无完成轮），非代码缺陷判定；对应渲染逻辑各有 t16 静态审查 + vm 冒烟背书。
- 高亮重打未见效果与 M1 ④ 同根因（session-selected 链），不重复归因；修复该链后重打自然随之生效。
- 现场已还原：宿主主视图=原会话；模型菜单/对话框均已关闭。

