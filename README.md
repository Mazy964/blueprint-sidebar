# Blueprint Sidebar

[DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) 桌面端的 **Blueprint 右侧栏插件**：把
[`@wbohui123/blueprint`](https://www.npmjs.com/package/@wbohui123/blueprint)（一张蓝图，掌控全局）的节点画布
以**完全崩溃隔离**的形态嵌进 DSH 右侧栏——画布崩了只死标签那一格，DSH 主界面永远可用。

## 为什么有这个项目

blueprint 官方形态是 `blueprint-layout` **整页接管** DSH 外壳。它尚未适配 DSH 0.3.x（作者已知且暂不修），
接管层一旦崩，整个 DSH 白屏卡死在启动屏（只剩 Electron 原生菜单可用）。

本项目换一条路（B2-lite 架构，全程实测打通）：

```
右栏「更多」菜单 Blueprint 入口（sidebarRightTabs.guide）
  └→ 右栏标签（sidebar.right.pane.tab，Boundary 兜底）
       └→ iframe /blueprint-view/（本插件服务端路由）
            └→ viewer 页
                 ├─ 桩加载 @wbohui123/blueprint-canvas（拿到 window.MirrorRender + 台树手术暴露）
                 ├─ 只读画布渲染（MirrorRender）+ 新建项目 / 加节点（POST /studio/api/platform）
                 └─ SSE 实时更新（blueprint.tree 帧，断线退轮询）
```

**崩溃隔离三层**：iframe（页面级）+ React 错误边界 + 服务端 try/catch。

## 安装

1. 本目录四件套复制到 `<profile>/local-plugins/blueprint-sidebar-entry/`（DSH 桌面版 profile 即
   `%USERPROFILE%\.dsh\profiles\desktop`）；
2. profile 的 `package.json` 加依赖：`"blueprint-sidebar-entry": "file:local-plugins/blueprint-sidebar-entry"`
   并跑一次 `pnpm add`，然后把 `node_modules/blueprint-sidebar-entry` 换成指向 local-plugins 源目录的
   **junction**（见下"坑"第 1 条）；
3. profile 的 `cordis.patch.yml` 加（同时在插件层禁掉官方整页接管）：

   ```yaml
   - id: blueprint-layout
     disabled: true
   - insert:
       - id: blueprint-sidebar-entry
         name: blueprint-sidebar-entry
   ```

4. 重启 DSH。

## 踩过的坑（都在代码注释里有对应标记）

1. **pnpm `file:` 依赖是拷贝不是链接**——改 local-plugins 源码不会生效（白干 5 个版本的元凶）；
   pnpm 任何一次安装还会把 junction 重物化成拷贝并掏空源。纪律：改完源码用 junction 对齐 node_modules，
   且每次插件安装后检查 junction 存活。
2. **Electron 里 `window.prompt/alert/confirm` 全是哑的**（静默返回 null）——一切输入用页内元素。
3. **canvas 的组件 CSS 全部包在 `@scope(.bpc)` 里**——viewer 的 stage 必须有 `.bpc` 祖先，否则砖块
   无定位/无边框/无状态色（视觉必挂）。
4. **slots 体系**：空 props 探测渲染条目（组件必须容忍）；`entries()` 返回的包装组件手挂必 null props；
   `renderSlot` 只注入给声明 children 的注册。想在外壳内手挂画布组件是死路（三次实测）。
5. **`/studio/` 会 302 到应用根**——iframe 嵌套自举直接崩外壳。必须自挂独立路由。
6. 服务端代码（index.js）改动需**重启 DSH** 才生效；viewer.html 是按请求现读的，重开标签即可。

## 目录

- `index.js` —— 服务端：`/blueprint-view` 路由、canvas 包手术（内存副本暴露台树）、项目扫描
- `viewer.html` —— 画布页：桩加载、MirrorRender、新建项目/加节点、SSE、平移缩放
- `client.js` —— DSH 客户端：右栏标签注册 + iframe body
- `docs/` —— 开发过程全档案（架构评审、审计、修复对照、API 取证、验证操作卡）

## 状态

- [x] 右栏入口/标签/崩溃隔离
- [x] 只读画布渲染（含 .bpc 作用域修复）
- [x] 新建项目、加节点（N0 已实测上画布）
- [ ] 节点砖交互（启停/标记/删除——API 取证进行中，完成后归档 docs/）
- [x] 长期方向：等 blueprint 作者适配 DSH 0.3 后可切回官方整页形态，本插件即退役

## License

MIT（本仓库自有代码）。运行时依赖的 @wbohui123/blueprint* 系列为 AGPL-3.0，本项目不分发其代码，
仅在其安装于本机 DSH profile 时对其运行时产物做手术与调用。