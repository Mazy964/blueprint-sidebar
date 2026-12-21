# B2-lite 交互里程碑集成验证（blueprint-b2lite-verify-ops，操作卡 v5）

- 执行：t11（executor，2026-12-21）。前置门：t5（t2 主干审查 PASS）+ t6（模块审查）+ t9（mod/ui 打回闭环）+ t10（快速复审 PASS，三分支放行）。
- 职责边界：本报告只做**机械集成与磁盘态核验**（合并/语法/复制/哈希/junction/清单），不做业务写请求、不做运行时 UI 实测——运行时验收=§3 操作卡 v5（交用户按序执行）。

## 0. 结论一页

| 项 | 结果 |
|---|---|
| 三分支合并 | **零冲突**（mod/ui=c89dce2、mod/ops2=38d26d0、mod/nav=09af5ad；顺序合并 3 个 merge commit，master=a133f3e） |
| 合并保真 | master 与各分支尖**逐文件 diff 为空**（文件所有权互斥） |
| 语法全量 | node --check ×4（index/client/ops2/nav）+ viewer 内联 ×2 **全 exit 0**；部署后经 junction 再跑 ×4 **全 exit 0** |
| 部署同步 | 三件套 + assets\（2 模块）**复制完成，SHA256 逐一=master**；package.json 两边同哈希未动 |
| junction 保命 | 同步**前/后** LinkType 均为 **Junction**（node_modules\blueprint-sidebar-entry → local-plugins\blueprint-sidebar-entry） |
| 运行时数据零污染 | 测试项目 信息.db/分工表.md/项目名称.json **mtime 全部不变**（部署只复制插件文件） |
| 审查未闭环项 | **无**——t10 判定三分支全可合并；运行时才能定案的 4 点列入 §3.6 观察项（非阻塞） |
| 结论 | **里程碑已部署，无暂缓项**；用户按 §3 操作卡 v5 做运行时验收（第一步=重启 DSH） |

部署现场版本跃迁：viewer v24→**v25.1**、client v23→**v24**、index v22→**v23**、新增 **assets/viewer-ops2.js** 与 **assets/viewer-nav.js**。

## 1. 集成执行记录（t11 步骤 1）

### 1.1 合并（--no-ff，保留分支拓扑）

| 步骤 | 命令 | 结果 |
|---|---|---|
| ① | git merge --no-ff mod/ui | **5304b1e**：viewer.html +106/−17（t4 换装 + t9 令牌/接线） |
| ② | git merge --no-ff mod/ops2 | **3294c28**：assets/viewer-ops2.js +545（新）、index.js +55/−1 |
| ③ | git merge --no-ff mod/nav | **a133f3e**：assets/viewer-nav.js +125（新）、client.js +223/−14 |

三分支 merge-base 均为 115bb12（master 原尖）；三次合并全部 ort 策略**零冲突**（与 t6 §5 merge-tree conflicts=0 预测一致）。工作树既有改动（.agent-teams 状态 + 未跟踪 docs）不在任何分支触碰面，合并不受影响。

### 1.2 合并保真（master vs 分支尖，逐文件）

| 对比 | 文件 | diff |
|---|---|---|
| master↔mod/ui | viewer.html | **空** |
| master↔mod/ops2 | index.js、assets/viewer-ops2.js | **空** |
| master↔mod/nav | client.js、assets/viewer-nav.js | **空** |

关键接线在合并产物中的落点（供复核）：viewer.html:66-67（ops2/nav defer 挂载标签）、viewer.html:396（BpvOps2.register，t9 口径 A 六字段）、viewer.html:426-427（opts onAttachIndependent/onOpenProfile）、viewer.html:127/:155（--at-surface-sticky 浅/深两块定义，t6 打回项）、index.js:186（/blueprint-view/assets/ 静态路由，v23）、client.js:38（nav 页内注入）。

### 1.3 语法全量自跑（合并后 master）

| 命令 | 对象 | 结果 |
|---|---|---|
| node --check | index.js（11581B，v23） | exit 0 |
| node --check | client.js（20334B，v24） | exit 0 |
| node --check | assets/viewer-ops2.js（33300B） | exit 0 |
| node --check | assets/viewer-nav.js（7531B） | exit 0 |
| 内联抽取（浏览器语义扫描）+ node --check ×2 | viewer.html 两块内联脚本（5387 / 42781 字符） | exit 0 ×2（块数与 t10 复审一致） |

## 2. 部署同步与磁盘态核验（t11 步骤 2-3）

### 2.1 复制与哈希对账（src=master 工作树，dst=local-plugins\blueprint-sidebar-entry）

复制清单：index.js、client.js、viewer.html、assets\（整目录）。**package.json 未复制**（两边 SHA256 前 16 位同为 DF299375F2AA9C7B，字节一致无需动，现场 mtime 保持 12-18）。

| 文件 | 部署前（旧） | 部署后（新） | SHA256-16（=master） |
|---|---|---|---|
| index.js | 8250B（v22） | 11581B（**v23**） | 4005FAB80DC9497E |
| client.js | 7952B（v23） | 20334B（**v24**） | F6B11349CEEAA2C3 |
| viewer.html | 77351B（v24） | 88230B（**v25.1**） | 21441843F3B45A99 |
| assets/viewer-ops2.js | —（不存在） | 33300B | 51B6A2A6C535ED13 |
| assets/viewer-nav.js | —（不存在） | 7531B | 6F58D3C3D3F21316 |
| package.json | 418B | 418B（未动） | DF299375F2AA9C7B |

（旧文件哈希：index 40D92C70318A07B9 / client 3A7973BE1D875024 / viewer 482CA9163E2CABEA。）

部署后**经 junction 路径**（node_modules\blueprint-sidebar-entry）复读文件清单并再跑 node --check ×4：六文件全部可见、全部 exit 0——junction 链存活且部署内容可被插件直接伺服。

### 2.2 junction 核验（同步前/后各一次）

路径：C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\blueprint-sidebar-entry

| 时点 | LinkType | Target |
|---|---|---|
| 同步前 | **Junction** | …\local-plugins\blueprint-sidebar-entry |
| 同步后 | **Junction** | …\local-plugins\blueprint-sidebar-entry |

### 2.3 运行时数据零污染（部署前=部署后）

| 文件（C:\Users\Ma Ziyu\Documents\Blueprint\项目\测试项目\…） | mtime | 大小 |
|---|---|---|
| 系统文档\信息.db | 2026-12-21 10:36:56（不变） | 102400B |
| .blueprint\分工表.md | 2026-12-21 10:36:56（不变） | 72B |
| 系统文档\项目名称.json | 2026-12-21 09:45:49（不变） | 82B |
本任务零业务写请求（未打开 viewer、未发任何 POST/GET），现场数据可与 t2 取证基线直接对比。

## 3. 操作卡 v5（用户验证序列）

### 3.0 第一步（必做）：重启 DSH

**完全退出并重启 DSH 桌面端**（托盘右键退出 → 重新打开）。原因：服务端 index.js 从 v22→v23（新增 /blueprint-view/assets/ 静态路由），**进程级代码必须重启才生效**；不重启则两个页内模块 404、ops2/nav 全部休眠（viewer/client 本身随标签打开重载，不受此限）。

### 3.1 打开标签与首轮判读

1. 侧栏开 **Blueprint** 标签 → 项目下拉选 **测试项目** → 树加载出现现有节点砖。
2. 顺手判定：状态栏无报错 pill；砖块布局与里程碑前一致（换装只改皮肤不改布局）。

### 3.2 新 UI 视觉确认（t4 换装 + t9 令牌闭环）

| 检查点 | 期望 | 判 PASS |
|---|---|---|
| 顶栏玻璃条 | sticky 固定、**84% 底色**+blur(18px)+细边 | 滚动画布时顶栏不动且**有底色**（t6 打回项修复点：修复前底色退全透明） |
| 顶栏按钮 | pill 形态、hover 微动 | 目测 |
| 页面底色 | radial 双光斑+渐变，深浅两套 | 切 DSH 深色主题 → viewer 整体跟随换色（**画布纸面恒浅**，砖可读性口径） |
| 空态遮罩 | 居中玻璃卡 | 下拉切到无项目状态看一眼 |

### 3.3 页内模块挂载判定（ops2 / nav）

| 模块 | 挂载路径 | 生效指纹（任一即过） |
|---|---|---|
| ops2 | viewer.html:66 defer 标签 → index.js:186 路由 | ① 砖上**节点信息/接入相关钮出现**（模块缺席时 canvas 不画）；② DevTools（iframe 内）console 输入 window.BpvOps2 返回对象；③ Network 面板 /blueprint-view/assets/viewer-ops2.js **200** |
| nav | client.js:38 页内注入 + viewer.html:67 defer（双路幂等） | ① iframe console window.BpvNav 返回对象；② Network viewer-nav.js **200**；③ 行为判定见 §3.4 第 11 行（点卡→宿主切会话+高亮） |

两个 assets 请求若 404：说明 index.js v23 未生效（回到 §3.0 重启步骤）——模块 404 时 viewer 自动静默降级回 v24 旧行为（onerror 自摘除，不白屏）。

### 3.4 节点操作按钮全量判读表（按序执行）

建议策略：**先加一个子节点**当试验砖（启停/标记/换类型/删除都打它，把对既有节点的扰动降到最小）；信息面板/点卡开对话属只读，用既有节点。

| # | 功能 | 操作 | 期望（实现口径） | 判 PASS | 备注 |
|---|---|---|---|---|---|
| 1 | 加子节点 | 『加节点』表单：上一层下拉选一个现有节点 | POST 加节点 带 上一层 | 新砖出现在母节点下（写后即读，≤~1.25s） | 后续用这颗新砖做 2/4/5/7 |
| 2 | 启停（单节点） | 点新砖 启动/暂停 钮 | POST {动作:开始/暂停,编号}；开始 自动区分 开工/继续 | 钮**非恒灰可点**；点击后状态 在做⇄停了 翻转、钮文案随状态切换；连点时 busy 防抖禁用 | 开始=真实开工会跑模型；t1 坑①已解 |
| 3 | 全部暂停/全部启动 | 顶部条带两钮 | 逐节点循环 POST（暂停只打 在做；启动打 没灰且 没开始/停了） | 整树状态批量翻转 | N 路并发=官方同款（t5-F4 低级已知） |
| 4 | 标记 | 点砖标记钮 ×3 | POST {动作:标记,编号,循环:true} | 标记色 无→黄→红→无 三态循环 | — |
| 5 | 删除 | 点砖删除钮 | 删节点预览 → DOM 确认框 → 删节点 | 确认框文案含**移入回收站/可恢复**口径（无『不可恢复』字样）；确认后砖消失 | — |
| 6 | 不删了 | 删除后若出现『不删了』钮则点 | 改方案 整份重发 + 方案拿掉 | 被删节点恢复 | **0 方案现场该钮可能不出现=预期**（ops-api §2.5）；出现即验 |
| 7 | 换类型 | 点 **没开始** 节点的换类型钮 | 能换类型 opt + 表单（普通⇄专家，大师列表 GET）→ POST 改节点 | 钮**可点**（t1 坑②已解）；提交后类型字段变化 | 只许没开始；失败不关表单原地重试（t9-F2 修） |
| 8 | 版本 | 点 **版本数>1** 砖的 v 钮 | GET 版本表浮层 → POST 切版本 | 浮层列版本；切换后 当前版 变化 | 版本数=1 的砖**钮不出现=预期** |
| 9 | 节点信息面板 | 点砖信息钮 | GET node-information → .bpv-* 浮层卡 | 卡显示 名字/描述/状态/会话/大师/关键信息/文件位；灰卡只给说明不发 GET | **钮出现本身=ops2 模块+接线生效**（模块缺席不画） |
| 10 | 接入 | 多树独立根场景点接入钮 | 候选过滤浮层 → POST 接入独立节点 | 候选可选、接入成功 | **单树现场钮不出现=预期**（ops-api §2.9）；需多树项目才可验 |
| 11 | 点卡开对话 | 点砖卡身 | POST 开对话 → bp-nav v1 → 宿主 uiWorkspace.openSession | DSH 主界面**切到该会话**；联动时该砖带 .sel/.selband 高亮 | uiWorkspace 取不到→状态栏中性文案+diag=设计内降级（非故障） |
| 12 | 插槽 | — | 本里程碑**不做**（需 canvas 左窗框架） | 钮不出现 | 预期缺席，非缺陷 |

失败口径（全按钮通用）：服务端返回 ok:false 时状态栏 error pill 显示 message **原文**（重复帧不清）；据此可直接对 ops-api §3 错误文案对照表判因。

### 3.5 预期不出现项汇总（不是缺陷）

- 插槽钮（§3.4 #12）——取证结论不可做；加子节点 ➕ 图纸层钮不出现（属 canvas React 层）——viewer 用表单的『上一层』下拉替代（ops-api §2.6）。
- 接入钮：单树项目不出现；不删了：0 方案现场可能不出现；v 版本钮：版本数=1 不出现。

### 3.6 运行时观察项（审查已预告、部署后才定案——均非阻塞）

| 项 | 出处 | 若不成立的口径 |
|---|---|---|
| ctx.get('uiWorkspace') 在本插件上下文可用 | t1 §5 / t5 §5 | 守卫降级：状态栏中性文案+diag 日志，**属设计内降级非故障** |
| 深浅主题实测变色 | t4 | 令牌域/双套定义已审过；若个别元素不变色，记 finding 回 writer |
| nav 高亮在 mirror.render() 重画后暂失 | t6 §4 低级 | 下一次 session-selected 推送自动恢复，视觉暂失非错误 |
| onSelect 无防抖 | t5-F6 | 服务端幂等兜底（低级已知项） |

## 4. 仓库同步 diff 清单（供队长 push GitHub）

本地 master 领先 origin/master（0a009bb）：**8 个代码提交 + 1 个 docs 提交**（本报告随 docs 提交入库）。代码提交链（新→旧）：

```
a133f3e merge mod/nav (t8): onSelect 宿主导航深化（client v24 + viewer-nav.js BpvNav v1，t6 可合并）
3294c28 merge mod/ops2 (t7): P2 操作 + 节点信息面板（index v23 assets 静态路由 + viewer-ops2.js v1，t6 可合并 + t10 接线对位）
5304b1e merge mod/ui (t4+t9): viewer 换装 agent-teams 设计语言 v25.1 + 令牌闭环 + BpvOps2 接线（t5/t6/t10 三审放行）
c89dce2 t9(mod/ui): t6 打回闭环——补 --at-surface-sticky 令牌定义 + BpvOps2 接线（v25.1）
38d26d0 t7 ops2: P2 操作 + 节点信息面板（index v23 assets 路由 + viewer-ops2.js v1）
09af5ad t8 mod/nav: onSelect 宿主导航深化（新增 assets/viewer-nav.js BpvNav v1 + client.js v24）
4fd6c0a t4(mod/ui): viewer 存量元素换装 agent-teams 设计语言（v25）
115bb12 t2: 节点操作全量落地（viewer v24 + client v23）——启停/标记/删除/版本/换类型/onSelect 宿主导航，部署现场同步
```

push 文件面（origin/master..master 已含 + docs 提交新增）：

```
assets/viewer-nav.js       | 125 行   新增（mod/nav）
assets/viewer-ops2.js      | 545 行   新增（mod/ops2）
client.js                  | 220 行改 v23→v24（mod/nav）
index.js                   |  55 行改 v22→v23（mod/ops2）
viewer.html                | 882 行改 v24→v25.1（mod/ui）
docs/blueprint-b2lite-ops-api.md        | 280 行 新增（t1，随 115bb12）
docs/blueprint-b2lite-review-ops.md     | 102 行 新增（t5，随 docs 提交）
docs/blueprint-b2lite-review-modules.md | 155 行 新增（t6+t10，随 docs 提交）
docs/blueprint-b2lite-verify-ops.md     | 本报告 新增（t11，随 docs 提交）
```

另：.agent-teams/blueprint-ops-pipeline/*（团队状态）有已跟踪改动与 2 个未跟踪 inbox 文件——**团队运行态，是否入库由队长定**（本次 docs 提交不含它们）。

## 5. 验证边界声明

- 本任务为**机械集成**：合并/语法/复制/哈希/junction/清单核验全部落盘可复核；**未打开 viewer、未发任何业务读写请求**（§2.3 的 mtime 不变即证据）。
- 运行时行为（§3 全表）**未实测**——这是设计内分工：t1 取证 → t2/t9/t7/t8 写 → t5/t6/t10 审 → t11 机械集成，最后一环是用户按操作卡 v5 点钮验收。
- 深浅主题、uiWorkspace、nav 高亮等 4 个观察项的判读口径已给（§3.6）；如实记录结果即可，不因结果改判据。
- 本报告产物仅 docs/ 下 md；插件文件全部来自已审分支（哈希逐一=分支尖），executor 未改任何插件代码。




