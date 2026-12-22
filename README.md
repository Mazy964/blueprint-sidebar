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
            └→ viewer.html（桩加载 canvas 包 → window.MirrorRender + 台树）
                 ├─ 画布渲染（MirrorRender）+ 项目/节点/操作（POST /studio/api/platform）
                 ├─ 页内模块 assets/viewer-ops2.js（节点信息面板/接入）
                 ├─ 页内模块 assets/viewer-nav.js（bp-nav: 会话↔砖 联动）
                 └─ SSE 实时（blueprint.tree 帧，断线退 5s 轮询）
```

**崩溃隔离三层**：iframe（页面级）+ React 错误边界 + 服务端 try/catch。

## 功能

- **画布**：MirrorRender 渲染台树、平移/缩放/适配、项目下拉（测试项目…）、新建项目
- **加节点**：顶栏「加节点」→ 页内表单（名字 / 上一层 / 关键信息 / **模型 / 思考强度** / 类型（普通·专家）/ 自定义节点（大师））
- **设档位**（v28）：顶栏「设档位」→ 给已有节点补设模型/思考强度（改节点 → 模型；可清空回跟项目）
- **收件箱**（v30）：顶栏「收件箱」→ 待你收件列表（答/定/看）+ 总管；点条目→对节点说预选
  - 模型目录走 `POST /studio/api/rpc {method:'llm.models'}`；有档位（efforts）的模型必须显式选一档（否则节点会话报「请选择此节点的思考强度」）
- **节点砖操作**：启停（开始/暂停）、标记（黄→红→无 三态）、删除（回收站口径预览）、版本浮层、换类型、接到节点（接入独立节点）
- **对节点说**：选节点 → 说一句话 → POST 平台入口 → 宿主切到该节点会话 → 完成后**缩略上砖**（节点最新一句话）
- **节点信息面板**（viewer-ops2）：等你什么 / parent / segments / list，可点跳转
- **导航联动**（viewer-nav，bp-nav v1）：砖带 → 宿主主视图切会话；宿主切会话 → 对应砖 `.sel` 高亮（重渲染后重打）
- **Esc 停止的边界**（viewer-escstop）：仅当 Blueprint viewer 可见且焦点在 viewer 里时，Esc 才是「暂停选中节点」的加速器；点卡进对话后侧栏 iframe 销毁，Esc 归 DSH 原生面（详见 [docs/esc-boundary.md](docs/esc-boundary.md)）
- **UI**：agent-teams 设计语言（`--at-*` 令牌 = DSH 主题 `--dsw-alias-*` 经同源 body 镜像 + color-mix 派生；深浅主题跟随）
- **实时**：单条共享 SSE（blueprint.tree 帧）+ 5s 轮询兜底 + 写后即读

## 安装

**一键脚本**：`pwsh -File install.ps1`（复制文件到 `local-plugins` + 建 node_modules junction + 检查 profile 两处配置；**不跑 pnpm**——坑 1）。
手工步骤同下：

1. 仓库文件复制到 `<profile>/local-plugins/blueprint-sidebar-entry/`（DSH 桌面版 profile 即
   `%USERPROFILE%\.dsh\profiles\desktop`）——需要 `index.js` `viewer.html` `client.js` `package.json` + `assets/`（2 个页内模块）
2. profile 的 `package.json` 加依赖：`"blueprint-sidebar-entry": "file:local-plugins/blueprint-sidebar-entry"`
   并跑一次 `pnpm add`，然后把 `node_modules/blueprint-sidebar-entry` 换成指向 local-plugins 源目录的
   **junction**（见下“坑”第 1 条）
3. profile 的 `cordis.patch.yml` 加（同时在插件层禁掉官方整页接管）:

   ```yaml
   - id: blueprint-layout
     disabled: true
   - insert:
       - id: blueprint-sidebar-entry
         name: blueprint-sidebar-entry
   ```

4. 重启 DSH。

## 使用

- 右栏「更多」→「Blueprint」→ 选项目 → 画布出现。
- 顶栏：`项目▾` / `适配` / `刷新` / `新建项目` / `加节点` / `对节点说`。
- 砖上钮：接到节点 / 换类型 / 删除节点 / 标记 / 启动节点；顶部条带：Stop All / Start All。
- 服务端代码（index.js）或 client.js 有改动 → **重启 DSH**；viewer.html / assets 是按请求现读 → 重开标签即可。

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
7. **DSW 的 `--dsw-alias-*` 定义在 `body`**（不是 documentElement）——主题令牌镜像必须读 `parent.document.body`。
8. **节点会话缺「思考强度」就报错**：模型有 efforts 无 defaultEffort 时必须显式选档（`模型.js:26`）——加节点带 `模型:{provider,model,reasoningEffort}`。
9. **服务端项目表有 8s TTL 缓存**——建项目后立刻回查会拿到旧空表；viewer 恒带 `?fresh=1`，建后直接注入下拉选中。
10. **UIA `ExpandCollapse` 会话树 TreeItem 会崩 DSH renderer**（2/2 复现，DSH 自身 bug，非本插件）——自动化时避开该动作。

## 目录

- `index.js` —— 服务端：`/blueprint-view` 路由（viewer / canvas.js 手术版 / api / assets 静态）
- `viewer.html` —— 画布页（v31）：桩加载、MirrorRender、项目/节点/操作/对节点说、SSE、UI 令牌镜像
- `client.js` —— DSH 客户端：右栏标签注册 + iframe body + bp-nav 消息桥 / 会话联动订阅
- `assets/viewer-ops2.js` —— 节点信息面板 / 接入对话框
- `assets/viewer-nav.js` —— bp-nav v1：开会话 / session-selected 高亮
- `docs/` —— 开发全档案：架构评审、审计、取证、审查、验证操作卡（见 docs/README.md 索引）
- `CHANGELOG.md` —— 版本时间线（v19 → v31）

## ⚠ 与上游 Blueprint 2.0 的功能对齐

**没有对齐**：本插件的里程碑（M1-M3）只覆盖「图纸渲染 + 节点操作 + 基础对话」子集。逐项拆解见 [docs/blueprint-feature-parity.md](docs/blueprint-feature-parity.md)（P0 缺口：问题问卷 / 方案审核 / 拖节点 / 加号体系+外置节点 / 收件箱原位 / 首页 / 文件廊）。

## 状态 / 路线图

- [x] 右栏入口/标签/崩溃隔离
- [x] 只读画布渲染（含 .bpc 作用域修复）
- [x] 新建项目、加节点、节点操作（启停/标记/删除/版本/换类型/接到节点/对节点说）
- [x] 节点信息面板 / 导航联动 / 高亮 / 缩略上砖 / 主题跟随
- [x] 思考强度闸门 P0（v27：加节点表单 模型+档位 下拉）
- [x] 已有节点补设档位（v28「设档位」表单 → 改节点 模型；N1 实测闸门开、缩略「好了」上砖）
- [ ] M3 画布完整度：~~加节点表单类型/大师~~（v29）、~~收件箱面板~~（v30）、等节点、方案灰卡
- [ ] M4 工程化：~~可安装脚本 install.ps1~~ ✓、LICENSE ✓、CHANGELOG ✓；市场就绪待做
- [x] 长期方向：等 blueprint 作者适配 DSH 0.3 后可切回官方整页形态，本插件即退役

## License

MIT（本仓库自有代码）。运行时依赖的 @wbohui123/blueprint* 系列为 AGPL-3.0，本项目不分发其代码，
仅在其安装于本机 DSH profile 时对其运行时产物做手术与调用。