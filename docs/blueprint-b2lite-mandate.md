# B2-lite 加固授权简报（共享基线）

- 团队：blueprint-b2lite-hardening
- 基线日期：2026-12-18
- 效力：本文件是全队唯一授权基线，成员开工前必读；实现建议与本简报冲突时以本简报为准，改约须走队长改约流程，不得私改口径。

## 1. 用户授权（2026-12-18 原话）

『除了逻辑架构可以保留，其他效率低的，逻辑差的都可以改』

裁决口径：逻辑架构是唯一不可动边界，其余一切（低效、逻辑差的实现）全部在可改区；审计视角即『如果重写，哪里是必须修的』。

## 2. 不可动的逻辑架构（唯一保留链）

右栏标签（sidebarRightTabs.register 带 guide 数组 + sidebar.right.pane.tab 单 key 注册 + 空 props 探测容忍的 tab body）
→ iframe /blueprint-view/
→ viewer 页（React 桩 + ModuleLoader 桩加载 canvas 包 + 字符串手术暴露台树 + window.MirrorRender 渲染 + /studio/api/history 读树 + SSE 实时带轮询兜底）
→ 崩溃三层隔离（iframe / Boundary / 服务端 try-catch）

改写必须保持该链路的拓扑与语义不变：标签注册入口、iframe 承载、viewer 桩加载与字符串手术、MirrorRender 渲染、history 读树、SSE 实时+轮询兜底、三层崩溃隔离——一个都不能少、不能换。

## 3. 可改的一切

实现细节、效率、健壮性、错误处理、UI 交互、代码组织。

## 4. 硬约束（违反任一条即返工）

① 插件目录 C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\；node_modules\blueprint-sidebar-entry 是指向它的 junction——源码即生效，绝不能 pnpm 重装。
② profile 补丁层 cordis.patch.yml 的『Blueprint 侧栏化』段保持。
③ canvas 包本体（@wbohui123/blueprint-canvas）不许改（升级会覆盖）——服务副本上做字符串手术是唯一合法途径。
④ DSH 0.3.0-rc.4 事实：slots 系统会空 props 探测渲染条目；entries() 返回包装组件手挂必 null；renderFactorySlot 只认 factory 座位。

## 5. 当前三件套（改造对象，均在插件目录内）

- index.js —— 路由 + 手术 + 项目扫描
- viewer.html —— 桩 + 渲染 + 缩放平移 + SSE
- client.js —— 标签注册 + iframe body

## 6. 验收口径（团队目标）

产出单次重启即可验收的版本：一次 DSH 重启后右栏标签 → iframe → viewer → 台树渲染 → 实时更新全链路可用，无需额外手工步骤。
