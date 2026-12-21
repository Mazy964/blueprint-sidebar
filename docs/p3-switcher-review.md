# P3·L 蓝图切换下拉 code review（t61，2026-12-21 reviewer-ds2）

> 分支 `p3/switcher` · 审查对象 `assets/viewer-switcher.js`（t57 8106380，572 行）· 对照 `docs/p3-switcher-design.md`（t53 983f137）与上游 @wbohui123 2.0.10 live 契约。

## 0. 结论

**verdict = PASS**（无 BLOCKER/HIGH/MEDIUM finding；5 项审查要点全部通过，含 2 条 LOW 级非阻塞观察，不阻塞下游 写→验→合并）。

## 1. 审查范围与证据

| 项 | 事实 |
|---|---|
| 分支/commit | p3/switcher @ 8106380（t57 写），父 983f137（t53 设计），基 43b8598=v35 |
| diff | git diff --stat master...HEAD：仅 assets/viewer-switcher.js(+572) + docs/p3-switcher-design.md(+86)，零其它文件 |
| 语法 | node --check assets/viewer-switcher.js exit 0（复跑一次） |
| 挂载 | viewer.html:112 script defer src=…/viewer-switcher.js onerror=静默 原样在，未改 viewer.html/index.js/client.js |
| id 冲突 | 全 viewer.html 除挂载行外 bpv-switcher / BpvSwitcher 0 命中 |
| 上游契约 | 蓝图切换/client.js:6192（open-folder {路径}）/ :6216-6217（project-name {项目,name}）/ :6233-6236（rpc project.trash {projectSessionId,projectPath,requestId}）；studio index.js:3412（history 要=目录 → 项目们）/ :4531-4555（项目们 行 {项目,名字,说明,节点数,在跑,改于}）/ :4157-4160（project.trash handler）/ 新项目.js:158-161（删除项目 只校验 projectPath+requestId） |

## 2. 五项审查要点逐项结论

### 2.1 API 契约 —— PASS
- 重命名：`postJson('/studio/api/project-name', { 项目: 项.path, name: newName })`（viewer-switcher.js:268），对照 client.js:6216-6217 `{项目: project.path, name}` 逐字段一致。
- 删除：`postJson('/studio/api/rpc', { method:'project.trash', payload:{ projectPath: 项.path, requestId: uuid() } })`（:323）。对照 client.js:6235 `{method:'project.trash', payload:{projectSessionId,projectPath,requestId}}`——**代码省略 `projectSessionId`**，但 server 侧 `删除项目`（新项目.js:158-161）只解构 `{projectPath, requestId}` 并只校验这两个（`requestId` 必须 string、非空、≤200 字），`projectSessionId` 对本 trash 操作是多余字段（上游带着它但 server 不消费）。故省略**安全**，已取证确认。`uuid()`=crypto.randomUUID 或降级 UUID（36 字 string），满足校验。成功判据 `r.data.value.trashed === true`（对照 client.js:6236 `if (!data.value?.trashed) throw`）。
- 继承：`postJson('/studio/api/project/open-folder', { 路径: path })`（:376），对照 client.js:6192 `JSON.stringify({路径})` 一致。
- 列表：`GET /studio/api/history?要=目录` → 读 `data.项目们`（:93-95），行字段 `项目/名字/说明/节点数/在跑/改于`（对照 index.js:4553 `{项目,名字,说明,节点数,在跑,改于}`）；失败降级 `/blueprint-view/api/projects?fresh=1`（filter `hasDb` 与 viewer loadProjects 口径一致）。

### 2.2 删除确认 —— PASS
- `删除()` 自建 `dialog`：标题「删除「名」？」+ 说明「将先停止这个项目的执行，再把整个项目文件夹移入系统回收站。历史对话保留。」+ 路径 + [取消][移入回收站]（:298-306），与上游 client.js:6256-6272 文案一致。
- 点「移入回收站」先 `dlg.close()` 再 `执行删除`；`执行删除` 只在 `value.trashed===true` 时置成功并 `同步删项`+`取项目们`，非 true 报「删除未确认」（原文 message），不假成功。dialog `close` 事件 `{once:true}` 自删。

### 2.3 破坏面（#proj 链）—— PASS
- #proj select 原样保留、零改动；切项目 = `proj.value = key` + 校验 `proj.value===key`（不在列表则 warn 不发）+ `dispatchEvent(new Event('change'))`（:160-166），复用 viewer 既有 projSel change→selectProject 链（viewer.html:717/:593），与 home 模块同手法。
- 改名/删/继承走定点同步 `#proj` option（`同步改名` 改 textContent / `同步删项` remove+切下一项 / `同步加项` append），不整体重建 select。
- BpvHost 只用 `getProject()`/`status()` 两个只读接口；`host` 缺失→no-op return；全模块顶层 try/catch。

### 2.4 XSS textContent —— PASS
- 全文件 0 `innerHTML/outerHTML/insertAdjacentHTML`（grep 0 命中）；服务器字串（项目名/路径/说明/错误 message）一律 `textContent` / `option.textContent` / `input.value` / `title=` 属性赋值；style 走 `tag.textContent`。

### 2.5 无泄漏 —— PASS
- 0 `setInterval/EventSource/WebSocket/setTimeout/MutationObserver`（grep 0 命中，仅头注释提及「零…」）。
- 常驻仅 2 个 page 级监听：document click（capture，只关 overlay/menu）+ document keydown（Esc）。overlay/menu 关时 `remove()`；两个 dialog 均 `close`+`{once:true}` 自删；rename 行内 input 随 `复原` replaceChild 移除。
- 数据 `rows`/`fetching`/`searchTerm` 为模块闭包；`取项目们()` 有 `fetching` 防重；旧 fetch 完成时 `画行们()` 现读 `overlay`（关后重开也渲染进新 overlay），无悬挂 DOM 引用。

## 3. 非阻塞观察（LOW，不阻塞）

- L3-1（LOW）：删除 payload 省去 `projectSessionId`——已取证 server 不消费（新项目.js:159-161 只解构 projectPath+requestId），功能不受影响。若未来 server 把「按会话停项目」改成依赖该字段，需补；当前**无需改**。
- L3-2（LOW）：文件头作者署名写「reviewer-ds3，t57」，而 t57 是写任务、作者应为 writer；纯注释观感，不影响运行，**可不动**（可选顺修）。

## 4. 机械验证记录

| 检查 | 结果 |
|---|---|
| node --check assets/viewer-switcher.js | exit 0（passed） |
| git diff --stat master...HEAD | 仅 2 文件（passed） |
| grep innerHTML/setInterval/EventSource/WebSocket/setTimeout/outerHTML/insertAdjacentHTML/MutationObserver | 0 命中（passed） |
| grep 写载荷 | project-name {项目,name} / rpc project.trash {projectPath,requestId} / open-folder {路径}（passed） |
| grep bpv-switcher/BpvSwitcher in viewer.html | 仅挂载行（passed） |
| 上游契约逐字段对照（client.js:6192/:6216/:6235、index.js:3412/:4553、新项目.js:159-161） | 一致（passed） |

## 5. 审查结论

实现与设计档及上游 live 契约逐项吻合；五项要点（API 契约/删除确认/破坏面/XSS/无泄漏）全部 PASS；仅 2 条 LOW 非阻塞观察。判定 PASS，可进入机械验证（L1–L8）与部署盲验。
