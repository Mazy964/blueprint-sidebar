# Blueprint 承载架构研究 · 共享事实简报（blueprint-facts.md）

> 目的：为两名研究员（tab-standalone / shell-architect）对齐基线。本文件由 t1 维护，只记录已证事实，不含推测。
> 状态标记：【已实测】= 现场验证过；【待取证】= 需研究员补证。

## 一、环境与依赖（已证）

1. 【已实测】运行环境：DSH 0.3.0-rc.4 桌面版；blueprint 2.0.10（npm `@wbohui123/blueprint`）已安装。
2. 【已实测】blueprint 画布组件（`@wbohui123/blueprint-canvas` 的 `Canvas`）深度依赖外壳框架共享层：
   - 依赖注入内容：`useSessions` / `useStore` / `renderSlot` / `panelInfo` / `actions` 等；
   - 注入来源：blueprint-layout 框架（0.2.x API）在渲染时注入；
   - 直接 `h()` 调用报 `useSessions is not a function`（已实测失败）。

## 二、blueprint-layout 整页接管（现状问题）

3. 【已实测】blueprint-layout 整页接管机制在 0.2.x 可用，但其前端在 0.3.0-rc.4 上崩溃白屏；作者已知且不想适配。

## 三、已建成的替代载体（隔离性已证）

4. 【已实测】本地插件 `blueprint-sidebar-entry`（profiles/desktop/local-plugins/，junction 到 node_modules）已实现：
   - 右栏「更多」菜单入口（`sidebarRightTabs` guide 数组）；
   - 右栏标签 body（`sidebar.right.pane.tab` 双 key）；
   - Boundary 兜底；
   - 隔离性已实测成立：画布崩只死标签格，不影响外壳。

## 四、已知失败路径（避免重复踩坑）

5. 【已实测】`/studio/` 不是页面（302 到 /）；v2 iframe `/studio/` 会导致嵌套自举崩外壳。

## 五、待取证线索（研究输入）

6. 【待取证】blueprint-canvas 包内存在 `生成.mjs`，引用 `viewer/studio.html`、`mirror-render.js` 等 standalone viewer 构建产物——可能存在独立页面形态，需取证确认可用性。
7. 【已实测】右栏标签 body 若渲染会崩的内容，Boundary 兜底只死标签格（该格可恢复或重开，不殃及外壳）。

## 六、用户硬约束（口径）

8. 画布崩不能影响 DSH 使用——隔离是硬要求，任何方案必须满足；作者不适配 0.3，不能指望上游修。

## 七、候选架构方向（供研究讨论，非结论）

- A. 右栏标签 + Boundary（现有底座，需解决画布依赖注入缺失问题）。
- B. 独立 viewer 页面 / iframe（若 standalone viewer 产物可用，可能天然隔离，需先否定 v2 嵌套自举路径）。
- C. 框架共享层复刻：在插件侧伪造/复刻 blueprint-layout 注入的 useSessions/useStore 等 API，让 Canvas 在非 layout 宿主里跑起来。

---

## 变更记录

- 2026-12-18 由 shell-architect（t1, attempt 69568672-a91d-4d16-9eed-2787f287a456）依队长给定的 8 条已证事实建立本简报。