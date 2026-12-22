# W20 Review — 命名空间分离（/studio→/bp-studio + preset id blueprint-sidebar）

- Reviewer: reviewer-glm（t205，attempt bb9f089c）
- Date: 2026-12-22
- Target: t204 W20 delta = branch p20/namespace commit a5a87b3（父 e78fb78；16 files +66/−64；worktree clean）
- Verdict: **PASS**（2 条 low 观察，不阻塞）

## 1. 审查范围与方法

按 t205 契约四点：mount 传参、替换完整性（含模板字符串拼接）、preset id 同步、会话.js 预设名同步。
方法：git show a5a87b3 全量 diff 逐行读 + 对 a5a87b3 树整体 git grep（残留在树级搜，不限于 diff 文件）+ 临时 worktree node --check 语法复验。

## 2. 检查项与证据

### 2.1 mount 传参（PASS）

- index.js apply：`studioApply(ctx, { mount: '/bp-studio' })`（catch 失败仅记 log，不阻断 /blueprint-view——与 W18 同款容错）。
- 上游确有该参数：vendored blueprint-studio/src/index.js:2636 `const mount = (cfg.mount || 默认挂载).replace(/\/+$/,'')`；:5270 路由注册 `path: mount`；:5273 `url.pathname.slice(mount.length)`——mount 是真实受支持选项而非无人消费的参数。
- 上游包未改（vendor 只动了 preset.yml/会话.js 两处 + README 记录），上游再启用时仍挂默认 /studio，两边互不冲突。

### 2.2 替换完整性（PASS）

- diff 中 - 行含 /studio 60 行 66 处，+ 行 /bp-studio 67 处（多出的 1 处 = mount 参数从无前缀的 studioApply(ctx,{}) 变为显式 '/bp-studio'，属新引入而非漏改）。
- 对 a5a87b3 全树 `git grep -P '(?<!bp)-studio' -- index.js viewer.html assets vendor`：命中全部是包名/注释里的 blueprint-studio（如 @wbohui123/blueprint-studio、index.js:6 注释已改 /bp-studio/api/*），URL 路径型 /studio 残留 = 0。
- 拼接/模板字符串：所有端点都是字面量前缀 + new URLSearchParams(...) 查询串（viewer-convo/extnode/extrun/files/media/ops2/slot/switcher/template/addplus 全查过），没有 '/stu'+'dio' 型拼接或变量前缀，字面量扫描即可全覆盖。
- /blueprint-view 前缀未动；fetch('/bp-studio') 字面量在树中一致。

### 2.3 preset id 同步（PASS）

- vendor/node_modules/@wbohui123/blueprint/preset.yml：id: blueprint → blueprint-sidebar（name/order 未动）。
- blueprint-host/src/会话.js:14：`export const 预设名 = 'blueprint-sidebar'`；该常量是唯一预设 id 源——:69 mount(子ctx, 预设名)、:87 meta.agentPreset: 预设名、:92 预设们 mount 全部经它引用，无第二处硬编码。
- register-preset.mjs 运行时 parse preset.yml 取 id（W19 已验），不持 id 副本。
- 全树 grep preset id 型 'blueprint'：其余命中均为 MCP 名/clientInfo/目录名等非 preset id 语义，无需改。

### 2.4 语法与工作区（PASS）

- 临时 worktree checkout a5a87b3：node --check index.js + 11 个 assets + 会话.js 全部 exit 0。
- 主仓 git status -s clean；W20 代码在 p20/namespace 分支待队长 merge（与 W18/W19 同模式：p18/standalone、p19/preset 均由队长 merge commit 收口）。

## 3. 观察（不阻塞）

| # | 级别 | 观察 |
|---|------|------|
| L1 | low | t204 汇报口径『63 处』与实测不符：diff − 行 /studio 66 处、+ 行 /bp-studio 67 处（可能 writer 只数了部分口径）。纯汇报数字问题，功能无影响。 |
| L2 | low | preset.yml name『Blueprint · 蓝图』与上游同名——上游 preset 重新启用时预设列表会出现两条同名（id 不同、可区分）。属预期共存设计，仅 UI 观感提示。 |

## 4. 结论

W20 delta 四项契约全部满足，替换无漏（树级扫描残留 0）、mount 选项真实受支持、preset id 单源同步。**PASS**，可由队长 merge p20/namespace。