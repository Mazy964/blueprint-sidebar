# B2-lite 运行时盲验报告（blueprint-b2lite-runtime-verify，t12 / M1）

- 执行：t12（executor，2026-12-21 13:34–14:44）。通道：CUA UIA 可达性树（bridge→getApp→getWindow→getAccessibilityTree，invoke 前重读树）+ 窗口矩形像素采样（.NET CopyFromScreen；CUA 截图被本模型无图像输入的闸门拒绝，像素通道为替代观测手段，只读不触碰用户其它窗口）。
- 对象：DSH 桌面 0.3.0-rc.4 + 部署现场插件（master 三件套 viewer v25.1 / client v24 / index v23 + assets 两模块，经 junction，t11 部署后未再改动）。测试项目：4 节点 N0(11)/N1(22)/N2(33)/N3(444) 均独立根。
- 现场恢复承诺：验完已把宿主主视图切回原会话、主题偏好还原为『跟随系统』（解析回深色）、对话框全部关闭。

## 0. 结论一页

| 项 | 判定 | 一句话结论 |
|---|---|---|
| ① 节点信息面板（mod/ops2） | **PASS（模块挂载/接线/对话框 UI 全通）；面板本体=无法盲验** | 每砖出现『接到节点』钮 + bpv-ops2-attach 对话框开合与候选过滤正确 = 模块加载→BpvOps2.register→ops 注入→canvas 画钮 全链通；官方 info 位（名牌钮）在当前项目无 Blueprint 根砖，结构性不画 |
| ② 开会话导航（onSelect→宿主） | **PASS（两轮复现）** | N0 带（band）invoke → 宿主主视图切到 N0 会话：窗口标题变『N0 11 — DeepSeek Harness』+ 会话面板 cwd=测试项目 · master；旧协议 {source:blueprint-view,type:open-session} 经 client.js v24 受理正常 |
| ③ 深浅主题切换 | **FAIL（viewer 不跟随宿主主题，根因已定位到行）** | 宿主 dark→light 生效（app 区像素 R249 G250 B251）而 viewer 工具条像素不变（R27 G29 B33 = 深色回退值 #1b1d21@86% 逐字节吻合）——令牌镜像读了 documentElement，但 DSW 的 --dsw-alias-* 全部定义在 body 上，镜像恒空 |
| ④ nav 双向联动 | **半通**：砖→宿主 = PASS（即②）；**宿主→砖高亮 = FAIL** | 宿主切到 N0 会话后，重挂的新 pane 上 N0 砖无 .sel/.selband（F0/F1 全幅差分仅 61px→44px 噪声，30s 延迟复查仍无）；session-selected 推送→高亮链路未见生效 |

另录通道事件：**两次 DSH renderer crash**（13:58:02 与 14:24:35，同一触发器 2/2 复现关联，见 §4）。

## 1. 验证环境与时间线

| 时点 | 事件 |
|---|---|
| 13:34 | t12 开工，UIA 通道接通；Blueprint 标签选中，iframe 全文档暴露（N0–N3 四砖全按钮） |
| 13:58:02 | crash #1（我于 13:57:5x 做过一次 UIA ExpandCollapse.Expand 于左侧会话树『测试项目』TreeItem）；经崩溃弹窗『重启』恢复，app 14:01 起回 |
| 14:13–14:23 | 重启后续验：①attach 对话框、②N0 会话导航先后取证；14:23:3x 再次 ExpandCollapse.Expand 于同一 TreeItem |
| 14:24:35 | crash #2（同触发器复现）；由用户/崩溃弹窗恢复重启 |
| 14:33–14:43 | ③ 主题切换取证（含根因定位）+ ④ 高亮差分取证 + 现场还原 |

## 2. 逐项证据

### 2.1 ① 节点信息面板（mod/ops2）——模块全链 PASS

**挂载证据（UIA 树，14:18 与 14:36 两轮一致）**：每块砖（N0–N3）的『节点管理』组都带 `Button "接到节点"`（ExpandCollapse 模式，aria-haspopup=dialog）。canvas:835 的画钮条件是 `n.可接入 && opts.onAttachIndependent`——后者的唯一来源是 viewer.html:426 经 `BpvOps2.ops`（t9 接线）；钮在=模块加载+register+ops 注入全通。

**对话框证据（14:19）**：对 N0 的『接到节点』做 ExpandCollapse.Expand 后，iframe 树出现：

```
- Window automationId="bpv-ops2-attach"
  - Text "接到节点：N0「11」"
  - Text "它现在是独立摆放的一棵树；选一个节点，把它整棵接到那节点后面（可再挪走）。"
  - List：Button "N1 22 · 普通"(helpText=把 N0 接到 N1 后面) / "N2 33 · 普通" / "N3 444 · 普通"
  - Button "关闭" (helpText=关闭（Esc）)
```

候选过滤正确（排除源 N0 自己、只列异树节点=canvas:8258 口径）；点『关闭』后对话框从树中消失。**零写请求**（未点任何候选，未发 POST）。

**info 面板本体=无法盲验（结构性缺席，非故障）**：canvas:809-811 的官方 info 位是『项目根砖名牌按钮』（`是项目根 && opts.onOpenProfile` 才画），当前测试项目树 4 节点全是独立根、无 Blueprint 根砖 → 名牌按钮不出现（两轮树读一致）。模块另留 `window.BpvOps2.openInfo(编号)` 控制台入口（viewer-ops2.js:43-46），UIA 通道无法执行页内 JS 故未测。**留人工/后续**：在有 Blueprint 根砖的项目上点根砖名牌，或控制台调 openInfo。

### 2.2 ② 开会话导航（onSelect → 宿主）——PASS（两轮复现）

**操作**：对 N0 的带（band，UIA `Button "■"` Toggle 元素，canvas:1185-1197 绑 click→select+onSelect）做 Toggle.Invoke。**预期链**：viewer 选节点 →（N0 已有会话，免 POST 开对话）→ postMessage {source:blueprint-view, type:open-session, session}（viewer.html:1231 旧协议）→ client.js v24 同链受理 → uiWorkspace.openSession。

**结果（14:20 第一轮）**：窗口标题由『排查blueprint插件白屏并改DSH形态 — DeepSeek Harness』变为 **『N0 11 — DeepSeek Harness』**；主区树摘录：

```
- Group 会话层级 → Text N0 11
- Text Blueprint · 蓝图
- Group 会话面板 → 环境：测试项目 · C:/Users/Ma Ziyu/Documents/Blueprint/项目 · 分支 master
  （N0 会话自身预存状态：本轮运行失败·请选择此节点的思考强度——节点数据态，非插件行为）
```

左侧会话树原会话项变 selected=false（选中项收入 测试项目 组内）。**14:40 第二轮**：同一操作再次复现（窗口标题再次变 N0 11）。零额外写请求（N0 会话已存在，走免 POST 路径）。

### 2.3 ③ 深浅主题切换——FAIL（viewer 不跟随，根因定位）

**操作**：设置→通用→外观，读当前偏好=『跟随系统』(aria-pressed=true，OS 深色)，invoke『浅色』方块，关闭设置。

**像素证据（iframe 矩形 [1198,78,722,954] 内采样）**：

| 采样点 | 切换前（深色） | 切换后（浅色） |
|---|---|---|
| 工具条中 (350,20) | R27 G29 B33 | **R27 G29 B33（不变）** |
| 工具条整行扫描 y=20 | 混合（暗段 R26-28 + 亮段 R147-194） | **与切换前逐点几乎相同** |
| 画布纸面 (350,120) | R255（恒浅设计） | R255 |
| 宿主 app 区 (100..300, 200..900) | 深（还原后实测 R27 G27 B28） | **R249 G250 B251（已变浅）** |

宿主整体已变浅、viewer 像素纹丝不动 → **跟随失效**。

**根因（行级定位）**：

1. viewer.html:342 令牌镜像读 getComputedStyle(parent.document.documentElement)；
2. 但 DSW 的 --dsw-alias-* 定义在 **body** 上：design-platform.css:175-177 body { --dsw-alias-bg-base: var(--dsw-static-neutral-bluish-00); … }（浅色）与 :331-332 body[data-ds-dark-theme] { --dsw-alias-bg-base: … }（深色）——CSS 自定义属性只向下继承，body 级令牌在 documentElement 计算样式里恒为空；
3. 镜像恒空 → viewer 两套 --at-* 块（:root 浅 / body[data-ds-dark-theme] 深，viewer.html:117-165）的 var(--dsw-alias-*, 回退) 全部落回 **深色回退值**；实测工具条 R27 G29 B33 与回退值 #1b1d21（=RGB 27,29,33）@86% 逐字节吻合——即渲染的是回退色而非镜像令牌。

深色主题下两套回退值碰巧也是深色 → 观感『正确』；浅色主题即穿帮。**t6/t10 的令牌审计（定义 vs 使用）查不到这一层——这是纯运行时跨文档计算样式问题，正是本盲验要抓的洞。**

**修复线索（转 writer）**：镜像源改为 getComputedStyle(parent.document.body)（令牌真身所在），或同时读 body+documentElement 取非空值；body 属性（data-ds-dark-theme）镜像本身工作正常，无须动。

**现场还原**：已把偏好切回『跟随系统』（设置内 verify 跟随系统=true），宿主解析回深色（实测 R27）。

### 2.4 ④ nav 双向联动——砖→宿主 PASS；宿主→砖高亮 FAIL

**方向一（砖→宿主）**：即 ② 的结果，PASS（两轮）。

**方向二（宿主→砖高亮）的判定方法**：nav 模块的高亮词汇是 .sel（砖轮廓 1.5-2px outline）/ .selband（带内 .pn 内嵌框 outline）——canvas.css 证实是**细线轮廓**而非大面积色块（t6 §4 同口径）。故用全幅像素差分（阈值 18，逐像素）捕捉轮廓线签名。

**对照实验（14:37–14:43）**：

| 快照 | pane 状态 | 宿主主视图 | N0 砖区差分 |
|---|---|---|---|
| F0 | 重挂新 pane（hello 应答原会话→无高亮） | 原会话 | 基线 |
| F1 | band invoke→宿主切换→pane 再重挂（fresh） | **N0 会话** | **F0 vs F1 = 61px**（bbox 右下角噪声，非砖区） |
| F1+30s | 同上（延迟复查推送） | N0 会话 | **F0 vs F1' = 44px**（仍无） |

若高亮生效，N0 砖周边应出现数百像素级轮廓线差分——实测没有。**辅证（14:22–14:31 第一轮）**：宿主在 N0 会话与切回原会话两种状态下，两份 fresh pane 快照的 N0 砖区色块统计完全相同（16195/16195），同 pane 前后差分也只落在底部无关区（1477px @ [70,810..186,952]）。

**结论**：session-selected 推送 → iframe 高亮这条宿主→砖链路**未见生效**。砖→宿主方向（open-session）正常，说明 client.js v24 本体在跑；失效面收敛在 t8 新增的推送/应答路径。

**定位线索（转 writer，UIA 无控制台无法进一步二分）**：

1. client.js v24 的 sessions 联动订阅（ctx.inject('sessions') list.subscribe + retainedBy.mainView>0 判定 + session|null 全推）是否实际收到事件并推送——重点查订阅是否建立、快照里 N0 会话的 retainedBy 字段；
2. hello 回执路径：nav 模块加载即发 hello，宿主收到后应补发 session-selected（t8 §⑤）——F1 场景里 hello 必然发过（fresh pane），若回执到了，高亮应立即出现，实测无 → 回执或模块接收侧有断点；
3. viewer-nav.js 模块本体是否加载成功（window.BpvNav 存在性）——同路由的 ops2 模块已证实可伺服，但 nav 模块自身加载/执行未获直接证据；可在 iframe 控制台输入 window.BpvNav 一测即知。

### 2.5 通道观测补充（供判读）

- 会话切换（uiWorkspace.openSession）会触发右侧栏收起/重挂：两轮都观察到 pane 重挂（iframe 子树 id 更换、canvas 选择态复位 band aria-pressed=false）。hello 补发机制正是为此设计——但它未生效（见 2.4）。
- 崩溃重启后 pane 自动回到 Blueprint 标签、树数据与砖上状态（N0 标红/N0 换类型 disabled）完整恢复——插件侧无状态丢失。
- N0 会话面板显示『本轮运行失败·请选择此节点的思考强度，再开始工作』——该会话自身的预存数据态（14:01 重启切断所致），非本插件缺陷，如实记录。

## 3. 操作卡 v5 增补（人工终验项）

| 项 | 人工动作 | 判读 |
|---|---|---|
| ③ 复核 | DSH 切浅色主题，看 Blueprint 侧栏 | 预期同样不跟随（工具条仍深色玻璃）→ 与本报告一致；修复后应整条变浅 |
| ④ 复核 | 在 DSH 里点开 N0 会话，看画布 N0 砖 | 预期无高亮轮廓 → 与本报告一致；修复后 N0 砖应带 .sel 轮廓 |

## 4. 通道事件：两次 renderer crash（同触发器 2/2）

| 项 | 内容 |
|---|---|
| 事件 1 | crash-2026-12-21T05-58-02-630Z-renderer.log：13:58:02 Desktop renderer exited: crashed（app 0.3.0-rc.4/Electron 44.11.5；无栈，仅两条 dsh-app://app/plugins 内建 client-ui 错误行） |
| 前置动作 | 13:57:5x 我对左侧会话树『测试项目』TreeItem 执行 UIA ExpandCollapse.Expand（dispatched, foregroundChanged=true） |
| 事件 2 | crash-2026-12-21T06-24-35-673Z-renderer.log：14:24:35 同形崩溃 |
| 前置动作 | 14:23:3x 我对同一 TreeItem 再次执行同一动作——**同触发器复现（2/2）** |
| 恢复 | 事件 1 经崩溃弹窗『重启』恢复（app 14:01 起）；事件 2 由用户/弹窗恢复；两次均未动『禁用第三方插件并重启』钮 |
| 口径 | 时间相关 2/2，因果未定（日志无栈；该会话树为大上下文虚拟化树，expand 触发整组加载）。**纪律已立：后续验证禁用会话树 Expand 动作**；建议 DSH 侧留观 |

## 5. 验证边界声明

- 本报告全部证据=UIA 树文本/元素状态 + 窗口矩形像素采样（.NET 只读截图），**未在 iframe 控制台执行任何 JS**，未发任何业务写请求（② 走的是 N0 已有会话的免 POST 路径；① 只开合对话框未点候选）。
- 像素判读限制：无法区分同色异源（如回退色 vs 恰好同值的镜像色）——③ 的根因判定靠『回退值逐字节吻合 + 镜像源元素错位』双证据链，非单点像素。
- ④ 的 FAIL 是『未见生效』级判定（观测窗覆盖即时/+30s/多分钟三档）；最终归因（推送未发 vs 模块未收 vs 模块未载）需控制台侧一次 window.BpvNav 检查即可二分，已给线索。
- 现场已还原：宿主主视图=原会话、主题偏好=跟随系统、全部对话框关闭；临时像素快照（%TEMP% bpv-t12-*.png）已清理。
