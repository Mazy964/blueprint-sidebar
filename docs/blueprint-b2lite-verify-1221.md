# B2-lite 12-21 v22 全量机械验证 + 用户验证操作卡（blueprint-b2lite-verify-1221）

- 日期：2026-12-21；执行：executor（执行权：机械验证与交付编排。除本报告外零文件改动，三件套/插件目录零接触）
- 验证对象：`C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\` 三件套 v22（viewer.html 413 行 / index.js 162 行 / client.js 134 行，mtime 2026-12-21 10:08:37-38）
- 上游输入：t1 评审 blueprint-b2lite-review-1221.md（F1-F6）→ t2 修复（v22 落盘 10:08）
- 授权基线：blueprint-b2lite-mandate.md（逻辑架构不动；硬约束①junction ②patch.yml ③canvas 只读 ④禁 pnpm）
- 判据口径：完整重启 DSH 后，右栏标签 → iframe → viewer → 测试项目自动选中 → 状态栏『项目已连接（还没有节点…）』

## 1. 四条 verify（同 fix-findings 契约命令，全部 PASS）

| # | 命令 | 结果 |
|---|---|---|
| 1 | `node --check ...\blueprint-sidebar-entry\index.js` | exit 0（node v24.20.0） |
| 2 | `node --check ...\blueprint-sidebar-entry\client.js` | exit 0 |
| 3 | `node -e`（提取 viewer.html 内联 `<script>`（无 src）逐块 `new Function` 编译） | blocks=2 failures=0，exit 0 |
| 4 | `Get-Item ...\profiles\desktop\node_modules\blueprint-sidebar-entry -Force`（LinkType/Target） | LinkType=**Junction**，Target=`C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry`（完好；node_modules 零写入，零 pnpm） |

## 2. 磁盘态核验（全部符合预期）

**插件目录（恰好 4 文件，无临时残留）**：

| 文件 | 行数 | 字节 | mtime |
|---|---|---|---|
| viewer.html | 413 | 23,238 | 2026-12-21 10:08:37 |
| index.js | 162 | 8,250 | 2026-12-21 10:08:38 |
| client.js | 134 | 6,672 | 2026-12-21 10:08:38 |
| package.json | 18 | 418 | 2026-12-18 14:05:57 |

行数基线链：v19 = 341/157/132（verify.md:4）→ 12-21 评审基线 = 396/157/132（review-1221 §7）→ **v22 现行 = 413/162/134**（与 t2 报告一致）。磁盘实测 Get-Content 行数 = 413/162/134，逐值吻合。

**测试项目（用户待验目标）**：
- `C:\Users\Ma Ziyu\Documents\Blueprint\项目\测试项目\系统文档\信息.db` **存在**，102,400 B，mtime 2026-12-21 09:45:49（12-21 经 studio 创建）
- 错误两层路径 `...\测试项目\系统\文档\信息.db` 不存在（False）——现行单层『系统文档』口径正确（review-1221 §3 裁决，勿按任务简报斜线简写改成两层）
- 项目根 `Documents\Blueprint\项目` 下仅『测试项目』一项 → 下拉预期恰 1 项（浏览器默认即选中第一项）

**项目存储.json**（`C:\Users\Ma Ziyu\.dsh\blueprint\项目存储.json`）：roots=2（`C:\Users\Ma Ziyu\.dsh\blueprint\项目`【磁盘缺失→扫描静默跳过】、`C:\Users\Ma Ziyu\Documents\Blueprint\项目`【存在，defaultRoot】）。

**硬约束四件（全部满足）**：
- ① junction = Junction → local-plugins（§1 #4 实测）
- ② cordis.patch.yml『Blueprint 侧栏化』段在位（line 37-47：禁 blueprint-layout / 启 blueprint-sidebar-entry）
- ③ canvas 包 `@wbohui123/blueprint-canvas` v2.0.10，client.js 852,152 B，mtime 2026-12-18 13:25:10——12-21 热修与 v22 全程零触碰（手术仍是内存副本）
- ④ 零 pnpm 操作（本轮仅 node --check / new Function / 只读目录与进程查询）

## 3. F1-F6 修复落点复核（只读对照 t2 声明：全部在位，行号与声明一致）

| 项 | t2 声明落点 | 实测（v22 现行行号） |
|---|---|---|
| F1 fresh=1 | viewer.html:189 | ✓ `fetch('/blueprint-view/api/projects?fresh=1', …)`；loadProjects 唯一漏斗（初始化 :409 / 刷新 :342-344 / 建后兜底 :369 三路径全覆盖，8s TTL 陈旧窗清零） |
| F2 IME 守卫 | viewer.html:401 | ✓ keydown 首行 `if (e.isComposing \|\| e.keyCode === 229) return;` |
| F3 升版 v22 | 三件套头注释 | ✓ viewer.html:2-12 / index.js:1-21 / client.js:1-3（记录 12-21 热修①②③ + 本轮 F1/F2/F4/F5/F6） |
| F4 hasDb 过滤 | viewer.html:199 | ✓ `list = (data.projects \|\| []).filter(function (p) { return p && p.hasDb; })` |
| F5 maxlength | viewer.html:391 | ✓ `input.maxLength = 60` |
| F6 失败重建 | viewer.html:372/376/381 | ✓ `showNameBox(name)` 失败路径两处 + `showNameBox(prefill)` 定义 |
| 服务端 fresh（12-21 热修③） | index.js | ✓ :69-70 参数+绕读缓存、:148 路由解析、:93 hasDb 探测 `join(path,'系统文档','信息.db')` |
| TTL 缓存二选一 | 保留 | ✓ index.js:16-18 头注释记录决策与理由（review §8 取『保留』，已报队长） |

（t2 的 VM+DOM 桩行为测试 12/12 属实现自验，执行权不重复实现侧测试；本报告为独立机械复核，两者互补。）

## 4. 运行态判定：用户验证前必须完整重启 DSH（本报告关键增量结论）

- 监听 `127.0.0.1:55855` 的服务进程 = **pid 50148（DeepSeek Harness），启动于 2026-12-21 09:38:48**（Get-NetTCPConnection 实测）。
- 服务端热修③（`?fresh=1` + hasDb 路径）落盘于 **09:52:19**，v22 落盘于 **10:08:38**——**均晚于服务进程启动约 14~30 分钟**。
- 按团队既有加载模型（blueprint-b2lite-verify.md §1：插件改动须『完全退出 DSH → 重新启动』；index.js:19-21 A5 注记同口径），**运行中的服务端未加载 12-21 服务端改动**。
- 诚实边界：外部 HTTP 探针（`/blueprint-view/`、`/api/projects?fresh=1`）均 401（宿主转发层鉴权，无浏览器 cookie），无法直接读取运行中响应体做最终确认。
- **不重启直接验的失败形态（重要）**：v22 viewer 的 F4 过滤按 `hasDb` 收项目，而热修③之前的服务端不返回 hasDb=true（12-18 验收文档的 /api/projects 期望形状无该字段，verify.md:71；hasDb 与正确路径均为 12-21 热修③引入）→ **下拉被滤空 → 误显『还没有 Blueprint 项目』空态遮罩**——这是版本错配的假失败，不是热修/v22 失效。
- 附注：viewer.html 由服务端每请求从磁盘读取（index.js:135-138），所以 12-21 的 ①② 纯 viewer 热修不重启也能看到；但 ③ 是 index.js 逻辑，只有重启才加载。这也解释了为何本轮验证序列必须以重启开头。
- 结论：验证序列第 0 步 = 完整重启 DSH。重启无代价，且顺带重建 bundleCache（canvas 手术副本）。

## 5. 用户下一步操作卡（验证序列）

> 一句话版：**先完整重启 DSH（必做，原因见 §4）→ 右栏打开 Blueprint → 预期：下拉自动选中『测试项目』、遮罩消失、状态栏『项目已连接（还没有节点，加节点后这里会实时画出来）』。**

0. **（必做）完全退出 DSH 桌面端**：关闭主窗 + 确认托盘无残留 → 重新启动 DeepSeek Harness，等主界面就绪（刚启动头几秒转发层未就绪出 503 属正常时序，对照表 #2）。
1. **打开右栏『更多』区 Blueprint 入口**（guide 按钮；若右栏已有 Blueprint 标签则重开该标签 = iframe 重载）。**只重开标签、不重启是不够的**：viewer.html 按请求读盘必是 v22，但服务端 index.js 仍是旧版（§4），F4 过滤会把下拉滤空。
2. **预期 PASS 三连**：
   a. 项目下拉自动选中『测试项目』（localStorage `bp-view-project` 命中 option，viewer.html:200-213；当前仅 1 个项目，浏览器默认也选中第一项）；
   b. 空态遮罩消失（selectProject 收起，viewer.html:219）；
   c. 状态栏『读树…』(:167) → **『项目已连接（还没有节点，加节点后这里会实时画出来）』**（:162，测试项目零节点的 PASS 形态，本次验收主判据）→ SSE 连上后换『实时更新已连接』(:246)。两个状态先后出现均正常。
3. （可选）想看台树渲染：在 studio 给测试项目加节点，回 viewer 看实时更新（或点「刷新」）。
4. 全程**无需任何 pnpm 安装/构建步骤**（junction 已指向 local-plugins，源码即安装）。

## 6. 异常现象 → 状态栏文字对照表（v22 现行字面量 + 行号）

| # | 状态栏/画面字面量（行号） | 确切含义 | 下一步 |
|---|---|---|---|
| 1 | 『读树…』(:167) | 正在读 /studio/api/history | 等待，非故障 |
| 2 | 『读树失败：HTTP 503』(:171) | 宿主转发层刚启动未就绪（时序） | 等几秒点「刷新」 |
| 3 | 『读树失败：HTTP 404』(:171) | /studio/api/history 路由未挂（studio 未启用） | 查 studio 插件；报队长 |
| 4 | 『读树失败：<中文原因>』(:177，典型『这个文件夹不是 Blueprint 项目』) | studio 200+ok:false 语义（B3 对齐） | 按 message 处理；属正常错误分派 |
| 5 | 『读树失败：响应不是合法 JSON』(:174) | 响应体异常 | DevTools Network 看 history 响应体 |
| 6 | 『读树出错：<error>』(:181) | 网络层异常 | 看 message / Network |
| 7 | **『渲染失败：<message>』(:163)** | MirrorRender setData/render 抛错（数据/渲染层） | 看 message + console；报队长 |
| 8 | 『台树变换失败：<message>』(:148) | 台树() 变换抛错（数据形状） | 看 message；查响应体 |
| 9 | **『canvas 包未暴露台树（手术失效），且原始树形状不认识』(:149)** | window.__BpView 未挂上 = 手术注入未执行 | console 探针查 w.__BpView（verify.md §3.1）；/canvas.js 若 500 = 锚点失效（index.js:115-116），报队长 |
| 10 | **『树数据形状不认识』(:179)** | 数据既无台树也不识别原始形状 | Network 查 history 响应体；报队长 |
| 11 | 『canvas.js 加载失败（网络或 HTTP 错误，详见宿主日志）』(:108) | canvas 副本请求层失败 | Network 看 /blueprint-view/canvas.js：500=手术锚点问题（报队长）；404=路由未挂 |
| 12 | 『MirrorRender 未定义（…）』(:130) / 启动即『canvas 包未就绪（MirrorRender 缺失）』(:408) | canvas.js 未执行到 MirrorRender 赋值 | 先查 Network；console 看顶层异常 |
| 13 | 『项目列表失败：HTTP <码>』(:191) / 『项目列表出错』(:214) | /api/projects 失败 | 500→看响应体（项目存储.json 损坏）；404→插件未加载 |
| 14 | 遮罩『还没有 Blueprint 项目（存储根：…）』(:204) | 扫描结果 0 | **①先确认已完整重启 DSH**（不重启 = 旧服务端无 hasDb → 全被 F4 滤掉，正是此形态，见 §4）；②查磁盘根目录是否真无项目 |
| 15 | 遮罩『项目存储读取失败：<原因>』(:195) | 项目存储.json 损坏/不可读（A3 分支） | 修复该文件后点「刷新」 |
| 16 | 『实时连接不可用，改用轮询兜底』(:265) | SSE 断退 5s 轮询、30s 自动回探 | 功能降级非故障，无需处理 |
| 17 | 『实时更新已连接』(:246) | SSE 正常 | PASS 信号之一 |
| 18 | 『项目已连接（还没有节点，加节点后这里会实时画出来）』(:162) | 零节点项目正常形态 | **PASS 主判据（本次验收目标状态）** |
| 19 | 『脚本错误：…』/『异步错误：…』(:100/:103) | iframe 内未预期异常兜底 | console 看原文；主界面不受影响 = 三层隔离生效 |
| 20 | 右栏红卡『Blueprint 画布出错：<message>』+重试按钮（client.js:38-41） | tab body Boundary 层异常 | 点「重试」；console 过滤 blueprint-sidebar: |
| 21 | 右栏格整片空白（无顶栏/状态条） | iframe 文档没起来 | Network 查 /blueprint-view/（期望 200） |

深度排查探针（F12 → iframe 上下文 /blueprint-view/）：沿用 blueprint-b2lite-verify.md §3（一键三值体检：iframe挂载 / MirrorRender / 台树暴露；直开对照；宿主日志前缀 `blueprint-view: `）。

## 7. 验收通过判据（汇总）

1. 完整重启 DSH 后：右栏『更多』区出现 Blueprint 入口 → 点击出标签格 → iframe 加载 viewer（Network /blueprint-view/ = 200）。
2. 下拉自动选中『测试项目』、遮罩收起、状态栏『项目已连接（还没有节点…）』或『实时更新已连接』（对照表 #18/#17）。
3. 主界面全程无白屏/无崩溃（三层隔离可现场验证）。
4. 零 pnpm/构建步骤；junction 保持 Junction（§1 #4 已核）。

## 8. 交付边界与诚实注记

- 本报告为本任务唯一产出（工作区根目录 md）；三件套、插件目录、junction、canvas 包、cordis.patch.yml **零改动**（执行权只验证不改代码）。
- 4 条 verify 为对 fix-findings 契约命令的独立复跑；t2 的 12/12 桩测试未重复（实现自验 vs 执行复核分权）。
- 401 探针限制与运行态推断依据见 §4；如需 100% 实证运行中服务端形状，须在 DSH 内（带 cookie 的浏览器上下文）执行 verify.md §3.3 三端点探针。
