# B2-lite 加节点里程碑机械验证 + 用户操作卡 v2（blueprint-b2lite-verify-node）

- 日期：2026-12-21；执行：executor（执行权：机械验证与交付编排。除本报告外零文件改动，三件套/插件目录零接触）
- 验证对象：`C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\` 三件套 **v23**（viewer.html 511 行，mtime 12-21 10:20:59；index.js 162 / client.js 134 仍 v22，mtime 10:08:38）
- 上游输入：t4 取证 blueprint-b2lite-node-api.md（API 契约）→ t5 实现（viewer 加节点，v23）；t3 验证报告 blueprint-b2lite-verify-1221.md（前置链路）
- 授权基线：blueprint-b2lite-mandate.md（逻辑架构不动；硬约束①junction ②patch.yml ③canvas 只读 ④禁 pnpm）
- 判据口径：重启后开标签 → 选中测试项目 → 点「加节点」→ 输名字回车 → 状态栏『已加节点：N0 …』+ 画布出现第一块砖

## 1. verify 三连 + junction（全部 PASS）

| # | 命令 | 结果 |
|---|---|---|
| 1 | `node --check ...\blueprint-sidebar-entry\index.js` | exit 0（node v24.20.0） |
| 2 | `node --check ...\blueprint-sidebar-entry\client.js` | exit 0 |
| 3 | `node -e`（提取 viewer.html 内联 `<script>`（无 src）逐块 `new Function` 编译） | blocks=2 failures=0，exit 0 |
| 4 | `Get-Item ...\node_modules\blueprint-sidebar-entry -Force` | LinkType=**Junction**，Target=`C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry`（完好；node_modules 零写入，零 pnpm） |

## 2. 磁盘态核验（全部符合预期）

**插件目录（恰好 4 文件，无临时残留）**：

| 文件 | 行数 | 字节 | mtime | 版本 |
|---|---|---|---|---|
| viewer.html | 511 | 29,846 | 2026-12-21 10:20:59 | v23（t5 加节点） |
| index.js | 162 | 8,250 | 2026-12-21 10:08:38 | v22（t2，本轮未动） |
| client.js | 134 | 6,672 | 2026-12-21 10:08:38 | v22（t2，本轮未动） |
| package.json | 18 | 418 | 2026-12-18 14:05:57 | — |

行数基线链：v19=341/157/132 → 12-21 评审=396/157/132 → v22=413/162/134（t3 已核）→ **v23=511/162/134**（viewer +98 行全在加节点；index/client 零变动，磁盘实测逐值吻合）。

**测试项目（0 节点待验现场：未被污染）**：
- `信息.db`：102,400 B，mtime **2026-12-21 09:45:49——与 t3 验证时完全一致（字节/时间均未动）**。t5 的 25/25 桩测试是 VM+DOM 假 fetch，**零真实落库**：0 节点现场保住了，用户加的第一个节点就是真 N0。
- 项目树（深度 1）：`.git\` + `.gitignore`（studio 建项目时自建仓库）+ `系统文档\项目名称.json`（82B）+ `系统文档\信息.db`——**无任何节点产物**（0 节点实证）。
- 项目根 `Documents\Blueprint\项目` 下仍仅『测试项目』一项。

**依赖包零触碰**：studio 2.0.10（src\index.js / 平台入口.js mtime 均 12-18 13:25:10；图纸实时.js 12-14）、canvas 2.0.10（client.js 852,152B，12-18 13:25:10）——12-21 全天只有 blueprint-sidebar-entry 插件目录被改过，加节点契约所依赖的 studio/canvas 源与运行进程加载版本无漂移。

## 3. v23 加节点落点复核（只读对照 t5 声明与 node-api.md 契约：全部在位）

| 环节 | t5 声明 | 实测（v23 行号） |
|---|---|---|
| 顶栏「加节点」按钮 | viewer.html:47 | ✓ `<button id="addnode" …>加节点</button>`（title 注明根层普通节点） |
| addNode 主体 | viewer.html:421-446 | ✓ 无项目守卫 :423、『正在加节点…』:424、POST :428-429（body=`{项目:streamProject, 动作:'加节点', 名字}` + 可选 `关键信息`）、成功建后即读 :434、`已加节点：<编号> <名字>` :436（current 守卫 :435 防覆盖读树错误文案）、ok:false 落 message :439、网络错 :443 |
| 表单 showNodeBox | viewer.html:449-500 | ✓ 名字必填 maxLength 60（:460，与 平台入口:744 同口径）、关键信息多行 maxLength 20000（:468）、空名前端拦『要写名字』:483、IME 守卫 :491/:496（F2 同款）、textarea Ctrl+Enter 提交 :497、Esc 取消 :493/:498、失败重开预填 :440/:444（F6 同款） |
| 入口守卫 | viewer.html:501-504 | ✓ 未选项目点按钮 →『先选中一个项目再加节点』:502 |
| 契约对齐 node-api.md §6 | 最小请求 + B3/B4 同构 + 建后即读 | ✓ 与取证报告五要点逐条一致（POST /studio/api/platform、先 resp.ok 再 data.ok、message 原文、POST 后立即 loadTree 一次、无 /studio/api/rpc、无外部类型） |
| 复用既有链路 | SSE 帧 + 5s 轮询兜底 + 30s 回探 | ✓ 零新增 EventSource/interval/timeout（ensureStream/startPoll/scheduleSseRetry 结构与 v22 逐行一致，仅行号平移） |

## 4. 运行态判定：重启 DSH 仍是必做前置（哪层改动需要，逐层注明）

- 监听 `127.0.0.1:55855` 的服务进程 = **pid 50148（DeepSeek Harness），启动于 2026-12-21 09:38:48**（本轮复测，与 t3 一致——**用户至今未重启过 DSH**）。
- **哪层改动需要重启**：
  - viewer.html（v22→v23 加节点 UI 与逻辑）：**不需要**——服务端每请求从磁盘读 viewer.html（index.js:135-138，该结构热修未动），重开标签即 v23。
  - index.js 服务端逻辑（12-21 热修③ `?fresh=1` + hasDb 路径；v22 注释）：**需要**——插件模块在 DSH 启动时加载一次（verify.md §1 / index.js:19-21 A5 注记口径）。
  - 但加节点的前置是『下拉能自动选中测试项目』，它依赖服务端 hasDb/fresh——旧服务端不回 hasDb，v22/v23 的 F4 过滤（viewer.html:206）会把下拉**滤空**，连项目都选不上，加节点根本走不到。**所以一次完整重启是本里程碑的前置必做**（顺带重建 bundleCache，无任何代价）。
- 诚实边界（沿用 t3）：外部 HTTP 探针 401（宿主转发层鉴权），无法直读运行中响应体；判定依据 = 进程启动时间 vs 文件落盘时间 + 团队既有加载模型。

## 5. 用户操作卡 v2（加节点里程碑验收序列）

> 一句话版：**先完整重启 DSH（必做，见 §4）→ 开 Blueprint 标签确认『项目已连接』→ 点「加节点」→ 输名字回车 → 状态栏『已加节点：N0 …』+ 画布出现第一块砖。**

0. **（必做）完整退出 DSH 桌面端**：关主窗 + 确认托盘无残留 → 重新启动 DeepSeek Harness，等主界面就绪（头几秒 503 属时序，判读表 C 组）。不重启的失败形态见 §4：下拉被滤空、误显『还没有 Blueprint 项目』。
1. **打开右栏『更多』区 Blueprint 入口**（或重开已有 Blueprint 标签）。
2. **前置三连（上一里程碑判据，应全过）**：下拉自动选中『测试项目』→ 遮罩消失 → 状态栏『项目已连接（还没有节点，加节点后这里会实时画出来）』（viewer.html:169）。
3. **点顶栏「加节点」**（:47）→ 画布左上弹出表单（:449）：名字（必填，≤60 字）+ 关键信息（可选多行，留空即可）。**输入名字 → 按 Enter**（多行框里 Enter 是换行，**Ctrl+Enter** 才提交 :497；Esc 取消）。
4. **预期成功链**：状态栏『正在加节点…』(:424) → 短暂『读树…』(:174) → **『已加节点：N0 <名字>』**(:436)；画布出现第一块砖（N0，普通类型，卡片带边框/定位/顶栏号名）。SSE 帧会在约 0.25–1.25s 后再推同样内容，B8 签名去重自动跳过——**不闪烁、镜头不弹回**（B2）。
5. **（推荐加验一发）**再加第二个节点（编号 N1）验证递增；或加完 N0 后在 studio 里也看一眼该节点，双向确认。
6. **（可选的磁盘侧证据）**加节点成功后 `测试项目\系统文档\信息.db` 的 mtime 应变为当时时刻（加节点事务会写库——这正是 studio 图纸实时 watcher 的触发源，node-api.md §5.3）。当前该文件 mtime 仍为 09:45:49（0 节点现场，§2）。
7. 全程**无需任何 pnpm/构建步骤**。

## 6. 判读表（异常 → 状态栏文字 → 下一步）

### A. ok:false 文案（HTTP 400 + `{ok:false,message}` → 状态栏『加节点失败：<message>』viewer.html:439；表单会重开并预填，改两个字即可重试）

| message 字面量 | 触发条件（源码行号见 node-api.md §4） | 下一步 |
|---|---|---|
| `要写名字` | 名字 trim 后为空（正常已被前端 :483 拦下，几乎见不到） | 填名字再提交 |
| `项目要写文件夹的完整路径` | 项目路径非绝对（viewer 传 streamProject 绝对路径，不该出现） | 报队长（状态异常） |
| `这个文件夹不是 Blueprint 项目：<dir>` | 路径下无 系统文档/信息.db（项目被移动/损坏） | 检查项目目录；必要时重建项目 |
| `找不到这个项目` | 认项目解析失败 | 报队长 |
| `<Agent 名> 尚未启用或未就绪，请到 Agent 选择检查` | 外部类型节点（viewer 只发普通类型，不该出现） | 报队长（契约漂移） |
| `不认识的动作：<动作>` | 动作名错（viewer 固定发 `加节点`，不该出现） | 报队长（契约漂移） |

### B. 砖不出现（POST 明明成功了）

| 现象 | 定位 | 下一步 |
|---|---|---|
| 状态栏停在『正在加节点…』后出『加节点出错：<error>』(:443) | 网络层异常（POST 没到/响应没回） | 看 error 文案；DevTools Network 查 /studio/api/platform 状态码；表单已重开可直接重试 |
| 状态栏到『已加节点：N0 …』但画布空白 | 渲染层没画（不是 SSE 问题——建后即读 :434 不依赖 SSE） | 见 D 组渲染判读；先 F12 console 看有无『渲染失败：…』(:170) |
| 砖 5 秒内没出现、状态栏有『实时连接不可用，改用轮询兜底』(:272) | SSE 断（降级，非故障）——但建后即读已画过一次，此现象实为『砖从未出现』的变体 | 点「刷新」(:349-351) 手动重读；SSE 30s 自动回探恢复 |
| 砖出现后又消失/数量回退 | 轮询与 SSE 旧帧竞争（B8 签名应挡住；若复现） | 报队长（带复现步骤）；一般等 5s 自愈 |
| 画布有砖但无定位/无边框/纵向堆叠 | B1 回归：.bpc 承载层失效 | Elements 查 stage 祖先是否含 class=bpc（viewer.html:55） |

### C. 读树类（加节点后的重读失败；沿用 verify-1221 §6 口径）

| 状态栏字面量（行号） | 含义 | 下一步 |
|---|---|---|
| 『读树…』(:174) 长时间不消失 | history 请求在途/卡 | Network 查 /studio/api/history |
| 『读树失败：HTTP 503』(:178) | 宿主转发层刚启动未就绪 | 等几秒点「刷新」 |
| 『读树失败：<中文原因>』(:184) | studio 200+ok:false 语义 | 按 message 处理 |
| 『读树失败：响应不是合法 JSON』(:181) / 『读树出错：<error>』(:188) | 响应体/网络异常 | Network 查响应体 |
| 『树数据形状不认识』(:186) | 数据形状异常 | Network 查响应体；报队长 |
| 『树错误：<message>』(:264) | SSE 推了 blueprint.tree_error 帧 | 按 message；报队长 |

### D. 渲染失败类

| 状态栏/画面字面量（行号） | 含义 | 下一步 |
|---|---|---|
| 『渲染失败：<message>』(:170) | MirrorRender setData/render 抛错 | 看 message + console；报队长 |
| 『台树变换失败：<message>』(:155) | 台树() 变换抛错（数据形状） | 看 message；查响应体 |
| 『canvas 包未暴露台树（手术失效），且原始树形状不认识』(:156) | window.__BpView 未挂上 | console 探针查 w.__BpView（verify.md §3.1）；报队长 |
| 『canvas.js 加载失败（网络或 HTTP 错误，详见宿主日志）』(:115) | canvas 副本请求失败 | Network 查 /blueprint-view/canvas.js（500=手术锚点失效→报队长） |
| 『MirrorRender 未定义（…）』(:137) / 启动即『canvas 包未就绪（MirrorRender 缺失）』(:506) | canvas.js 未执行到位 | 先查 Network；console 看顶层异常 |

### E. 表单交互类

| 现象 | 原因 | 下一步 |
|---|---|---|
| 输名字按 Enter 没反应 | IME 组合态（选词回车被 :491 守卫正确拦下） | 选完词再按一次 Enter（真提交） |
| 多行框里 Enter 只换行 | 设计使然（:497） | Ctrl+Enter 提交 |
| 表单被 Esc 关了 | 设计使然（:493/:498） | 重新点「加节点」 |
| 没选项目点「加节点」 | 守卫（:423/:502）『先选中一个项目再加节点』 | 先让下拉选中项目（前置三连第 2 步） |
| 空名提交 | 前端拦下『要写名字』(:483)，不发无效请求 | 填名字 |

### F. 前置链路（上一里程碑）回退

| 状态栏/画面字面量（行号） | 含义 | 下一步 |
|---|---|---|
| 遮罩『还没有 Blueprint 项目（存储根：…）』(:211) | 下拉被滤空 | **先确认已完整重启 DSH**（§4：不重启=旧服务端无 hasDb 全被滤掉，正是此形态）；重启过仍空→查磁盘根目录 |
| 遮罩『项目存储读取失败：<原因>』(:202) | 项目存储.json 损坏 | 修复后点「刷新」 |
| 『实时更新已连接』(:253) | SSE 正常 | PASS 信号 |
| 右栏红卡『Blueprint 画布出错：<message>』（client.js:38-41） | Boundary 层异常 | 点「重试」 |
| 『脚本错误：…』/『异步错误：…』(:107/:110) | iframe 内未预期异常 | console 看原文；主界面不受影响=三层隔离生效 |

深度排查探针：沿用 blueprint-b2lite-verify.md §3（一键三值体检 / 直开对照 / 宿主日志前缀 `blueprint-view: `）；加节点专查可在 iframe console 里 POST /studio/api/platform 一发同款请求——**注意这会真建节点**，仅在前置三连已 PASS 后使用（契约见 node-api.md §0）。

## 7. 验收通过判据（本里程碑）

1. 完整重启 DSH 后开 Blueprint 标签，前置三连过（自动选中/遮罩收起/『项目已连接（还没有节点…）』）。
2. 点「加节点」→ 输名字 → Enter：状态栏出现『已加节点：N0 <名字>』，画布出现第一块砖（有边框/定位/顶栏号名）。
3. （可选强化）第二个节点 N1 递增正常；SSE 更新无闪烁/镜头不弹回；信息.db mtime 随加节点更新。
4. 主界面全程无白屏/无崩溃；零 pnpm/构建步骤；junction 保持 Junction（§1 #4 已核）。

## 8. 交付边界与诚实注记

- 本报告为本任务唯一产出（工作区根目录 md）；三件套、插件目录、junction、studio/canvas 包、cordis.patch.yml **零改动**。
- verify 三连 + junction 为对 t5 契约命令的独立复跑；t5 的 25/25 桩测试未重复（实现自验 vs 执行复核分权）。
- 运行态判定边界同 t3（§4）；测试项目 0 节点现场由 信息.db mtime 与目录树双重实证未被污染，用户首节点将是真 N0。
