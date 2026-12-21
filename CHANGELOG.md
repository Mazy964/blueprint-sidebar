## v32 — 等节点盲验发现：状态词没渲染（2026-12-21）
- 根因：MirrorRender 没传 排布 → 是台树=false → 用状态标=false → 状态词（等 N0/待确认…）不画。
- 修：index.js 手术暴露 排台树；viewer 传 排布=排台树(vis,尺,undefined,连线们)（官方 canvas:7704-7710 同款）。
- 重启后实测：等 N0 / 待确认 / 等你指令 / 方案里的确认后才建 全渲出。docs/blueprint-b2lite-verify-m3b.md

## v31 — 复审 LOW 修复（2026-12-21）
- LOW-1：默认档 high→defaultEffort（官方 起始档 口径，v27/v28 同）；LOW-2：「跟项目（清空）」选项移出目录异步块（读失败也可清）；LOW-3：v28 无默认档留占位必须显式选（不再静默取首档）；LOW-4：install.ps1 措辞 + 确保 node_modules 父目录。
- 复审报告 docs/blueprint-b2lite-review-v27-v30.md（reviewer-ds，PASS）。

## M4 工程化（2026-12-21）
- install.ps1：复制文件 + 建 junction + 检查 profile 配置（不跑 pnpm）。
- LICENSE（MIT）。

# CHANGELOG

Blueprint Sidebar（DSH 右栏 Blueprint 插件）版本时间线。版本号 = viewer.html 头注释的版次。

## v30 — M3-B：收件箱面板（2026-12-21）
- 顶栏「收件箱」→ 只读面板：树.收件们（待你 答/定/看）+ 总管；点条目→对节点说预选该节点。
- 实测：显示「收件箱（2 件待你）」总管 N0（停了）N4/N1 类定。

## v29 — M3-A：加节点表单补 类型/大师（2026-12-21）
- 加节点表单新增「类型」（普通/专家）+「自定义节点」（大师，GET ?加节点=1 的大师们）；专家必须挑一位。
- 实测：选专家 → 大师=Blender 建模（案例）→ 名「专家测试」→ N5 专家 建成（db 类型=专家/专家=大师名）。

## v28 — 已有节点补设档位「设档位」（2026-12-21）
- 顶栏「设档位」→ 页内表单（节点 / 模型 / 思考强度）→ POST 改节点 {编号, 模型}（平台入口:778-781）。
- 已开工节点也能改；选「跟项目」= 模型:null 清空。N1 实测：设 deepseek-flash·high → 对节点说「好了」→ 缩略上砖。
- commits 见 git log。

## v27 — 思考强度闸门 P0（2026-12-21）
- 加节点表单新增「模型」「思考强度」双下拉：目录 `POST /studio/api/rpc {method:'llm.models'}`。
- 提交带 `模型:{provider,model,reasoningEffort}` → 平台入口 设节点模型；有 efforts 无默认档的模型必须显式选档。
- 实测：N4 带 DeepSeek-V4.1-Flash / High 建成 → 对节点说 → 轮次完成 → 缩略「收到」上砖。
- `docs/blueprint-b2lite-thinking-effort.md`；commit `cb3cb7c` / `125988b`。

## v26.1 — 主题镜像修复（2026-12-21）
- 令牌镜像源 `documentElement` → `body`（DSW 的 `--dsw-alias-*` 定义在 body）→ 浅色主题不再穿帮。
- 头注释版本口径顺修（t16-L1）。commit `26100b1`。

## v26 — M2 对话体验（2026-12-21）
- 缩略上砖（树 `缩略` → 砖二行 .r2 渲染位）；开对话即读；**对节点说**（页内表单 → 平台入口 → 导航闭环）；高亮重打。
- m2/ops2：节点信息面板全字段（等你什么 / parent / segments / list）。
- merges `97199ff`（m2/ui）、`77c6d6a`（m2/ops2）；审查 `docs/blueprint-b2lite-review-m2.md`。

## v25 — agent-teams 设计语言换装（2026-12-21）
- 用户指令「UI 完全参考 @nanmicoder/dsh-agent-teams」：`--at-*` 令牌 = `--dsw-alias-*` 经镜像 + color-mix 派生；
  玻璃顶栏、pill 按钮、卡片、深浅双套 + MutationObserver。
- 修 t6 打回项（`--at-surface-sticky` 未定义）+ ops2 接线。merges `5304b1e`；commit `4fd6c0a` / `c89dce2`。
- 三模块分支并行（mod/ui、mod/ops2、mod/nav）+ 审查门。

## v24 — 节点操作（2026-12-21）
- 砖上按钮全接通：启停（开始/暂停，busy 防抖，全部启停条带）、标记三态、删除（预览+确认+回收站口径）、
  版本浮层、换类型（能换类型 opt 补法）、onSelect 开对话（postMessage → client v24 uiWorkspace.openSession）。
- client v24：bp-nav v1 协议（open-session / session-selected / hello）+ 来源校验 + 防重入；
- index v23：/blueprint-view/assets/ 静态路由。
- 审查：docs/blueprint-b2lite-review-ops.md（PASS）；commit `115bb12`。

## v23 — 加节点（2026-12-21）
- 顶栏「加节点」→ 页内表单（名字 / 关键信息 / 上一层）→ POST /studio/api/platform {动作:'加节点'}。
- docs/blueprint-b2lite-node-api.md 取证；commit `2f0d…` 系列（t5）。

## v21–v22 — 12-21 热修（2026-12-21）
- 建项目：`prompt()` → 页内输入框（Electron prompt 哑）；建后直接注入下拉并选中；`?fresh=1` 绕 8s 项目缓存；
  `hasDb` 改查 `系统文档/信息.db`；IME 组合守卫；失败重建预填；hasDb 过滤下拉。
- 审查：docs/blueprint-b2lite-review-1221.md；commit `26100b1` 前的热修系列。

## v19 — 加固基线（2026-12-18）
- B2-lite 架构定型（右栏标签 → iframe → viewer → MirrorRender + studio API）；审计 1 高 5 中 10 低尽数落地：
  `.bpc` 承载层、B2 镜头保持、B3/B4 错误语义、B5 SSE 回探、B8 签名去重 等。
- docs/blueprint-b2lite-audit.md / blueprint-b2lite-fix-map.md / blueprint-b2lite-verify.md。
- 初始公开：`0a009bb`（12-21 迁至 ForFun/Blueprint-Sidebar，GitHub Mazy964/blueprint-sidebar）。

## 首次提交 — 2026-12-18 白屏事故之后
- 从 `blueprint-layout` 整页接管（DSH 0.3 不兼容白屏）→ 右栏隔离 B2-lite。
- 初版四件套 + 完整的架构试错记录（docs/blueprint-facts.md / blueprint-arch-A.md / blueprint-standalone-options.md）。