# P3·L 蓝图切换下拉设计（viewer-switcher.js）

- 模块：L 蓝图切换下拉全套（搜索/行/重命名/删除/继承项目）
- 分支/worktree：p3/switcher · Blueprint-Sidebar-p3-switcher（基线 master 43b8598=v35）
- 设计人：reviewer-ds；日期：2026-12-21
- 上游：blueprint-layout/蓝图切换.js + client.js（:6063-6287 项目 API）+ studio index.js（:5297-5304 路由）。行号均为本机编译产物。

## 0. 结论一页

顶栏现有一个 #proj 下拉（只列名字）+ 新建项目。v1=**增强不替换**：新增一个顶栏钮「项目列表」（viewer-switcher.js 自注入），点开自定义下拉（搜索 + 行[名字/路径/状态点/最后动日期] + …菜单[重命名/删除] + 底部[从零开始/继承项目]）。切项目走 #proj 设 value + 派 change（复用 selectProject 链，与 home 模块同手法）——**零共享文件改动、零 index.js 改动、不破坏现有 #proj/新建项目/加节点等既有依赖**。数据源=复用 studio 四端点（history?要=目录 列项目带状态、project-name 改名、rpc project.trash 删除、project/open-folder 继承），全在 /studio/api/*，viewer 同源直达。

## 1. 上游取证（蓝图切换.js）

### 1.1 入口与下拉
- 入口钮 button.bp-project-entry，文案固定「项目列表」（11-23 用户：不再写当前蓝图名），title=当前名+路径（蓝图切换.js:139-146）。
- 下拉 div.bp-switcher role=dialog：顶部搜索 input（占位「搜索蓝图」，Enter 选中第一项，:148-151）→ 行列表 ul（:153-154）。

### 1.2 行
- 每行 li：小方点 i.bp-switcher-dot[data-state=run|wait]（绿=在做/橙=等你/闲无点）+ 名字 b + 路径 small + 右侧 note（几件等你 / 几个在做 / 最后动日期，:105-117）。
- note 逻辑（:103-104）：等你? 写「{n}件等你」: 在做? 「{n}个在做」: 种==run?「在做」: updated? 日期 : 空。
- 行右「…」→ 菜单（:118-125）：加星标/存成模板…/重命名/删除。重命名=行内变 input 表单（Enter 存/失焦存/Esc 不存，:109-113）。

### 1.3 项目 API（layout client.js:6063-6287，全 /studio/api/*）
- 重命名 renameBlueprintProject：POST /studio/api/project-name {项目: path, name}（:6215-6217；studio index.js:5304 manageProjectName；另支持 说明 字段 :6226-6228）。
- 删除 trashBlueprintProject：POST /studio/api/rpc {method: project.trash, payload: {projectPath: path, requestId: uuid}}（:6233-6235；studio index.js:4157-4167）。requestId=crypto.randomUUID()（重试同 id，:81）；响应 value.trashed===true 才算成。
- 确认框文案（:6256-6272）：「删除「名」？」+「将先停止这个项目的执行，再把整个项目文件夹移入系统回收站。历史对话保留。」+ 路径 + [取消][移入回收站]。
- 继承 openBlueprintFolder：POST /studio/api/project/open-folder {路径}（:6189-6193；studio index.js:5302 openFolder）；路径来自 Electron 选文件夹（原生，viewer 哑）。
- 从零开始 createBlueprintProject：POST /studio/api/project {}（:6179-6181）；viewer 已有等价 createProject（POST /studio/api/project {名字}，viewer.html:725-755）。

### 1.4 项目列表数据源（含状态）
- GET /studio/api/history?要=目录 → {项目们:[{项目,名字,说明,节点数,在跑,改于}]}，按 改于 降序（studio index.js:3412 + :4551-4555）。**在跑=boolean（→绿点）；改于=最后动 ms（→日期）；等你 不在列表（→橙点 v1 不做）**。

## 2. 我们的 v1

### 2.1 注入方式（不破坏 #proj）
- 新增 assets/viewer-switcher.js（window.BpvSwitcher），defer 挂载点 viewer.html:112 已备（404 静默）。
- 注入：在 header 的 #proj 旁插入一个钮「项目列表」（bpv-switcher-entry，pill 词汇）。**不删不改 #proj select**——现有 loadProjects/selectProject/createProject/加节点/h2 模块的 #proj change 链、测试依赖全部保留。
- 下拉：自建 overlay（非 select），内容全 textContent。

### 2.2 切项目（复用 selectProject 链）
- 点行 → document.getElementById(proj).value = path + dispatchEvent(new Event(change))——走 viewer 既有 projSel change 监听（viewer.html:717）→ selectProject（saveLastProject/ensureStream/loadTree，:593-600）。与 home 模块切项目同手法，零共享改动。
- 当前项目行高亮（data-current），读 BpvHost.getProject() 比对。

### 2.3 列表与搜索
- 数据：GET /studio/api/history?要=目录 → 项目们（名字/说明/节点数/在跑/改于）。打开下拉时读一次（失败降级用 /blueprint-view/api/projects?fresh=1 只列名字无状态，message 落状态栏）。
- 行：小方点（在跑=绿，否则无点——橙点等你 v1 不做，P2 需逐项目读树）+ 名字 + 路径 + 最后动日期（改于→本地方日期）。
- 搜索：本地过滤（名字/路径/说明 子串匹配），Enter 选第一项；Esc 收起；点外收起。

### 2.4 子功能
- 重命名：行「…」→ 重命名 → 行内 input（Enter/失焦存，Esc 不存）→ POST /studio/api/project-name {项目: path, name} → 成功后重读列表（history?要=目录 有 TTL，但改名走 fresh? 或重读后 #proj 同步：改名后调 BpvHost 无 refresh 接口——直接重读下拉列表 + #proj 该 option 的 textContent 更新，或整刷 loadProjects 若暴露）。**注：viewer 无 loadProjects 暴露于 BpvHost**——v1 改名后自己重读 history?要=目录 更新下拉 + 用 #proj option 就地改 textContent（当前项）。
- 删除：行「…」→ 删除 → 自建确认 dialog（照上游文案）→ POST /studio/api/rpc {method:project.trash, payload:{projectPath, requestId:crypto.randomUUID()}} → value.trashed 真 → 若删的是当前项目则清 #proj 当前项（或切到下一项）；重读列表。requestId 重试同 id（dedup）。
- 继承项目：底部「＋ 继承项目」→ 自建小表单（文本输入文件夹绝对路径，原生 dialog 哑）→ POST /studio/api/project/open-folder {路径} → {项目/路径,名字} → 列表刷新 + #proj 加项。
- 从零开始：底部「＋ 从零开始」→ 转发 #create click（复用 showNameBox→createProject 链，零新逻辑）。
- 加星标/存成模板 v1 不做（存成模板是 M 模块；星标本机偏好 P2）。

### 2.5 触发/资源
- 下拉列表仅打开时读一次（history?要=目录）；改名/删/继承后重读。零定时器/零 EventSource/零轮询。
- 不新开 MutationObserver（下拉为瞬时态，点外/Esc 收起即移除）。BpvHost 缺席 no-op、幂等重载、顶层 try/catch、全 textContent。

## 3. 破坏面
- #proj select 原样保留（loadProjects/selectProject/createProject 的 appendChild/change 链不动）。
- 新钮只在 header 加一个元素；切项目经 #proj change 事件（既有路径）。
- BpvHost 只读（getTree/getProject/status）；rename/trash/open-folder 走模块自有 fetch（同源 /studio/api/*）。
- 无 index.js 改动（复用 studio 四端点）；diff 仅 +assets/viewer-switcher.js。

## 4. 验收判据（预注册冻结）+ 盲验

| # | 判据 | 盲验姿势 |
|---|---|---|
| L1 | 入口出现 + 开下拉 | 顶栏「项目列表」钮存在；点击出现下拉，含搜索框+行列表 |
| L2 | 搜索过滤 | 输入关键字 → 行按 名字/路径 过滤；Enter 选第一项并切项目 |
| L3 | 行内容 | 每行=状态点（在跑绿/闲无点）+名字+路径+最后动日期；当前项目高亮 |
| L4 | 切项目 | 点另一行 → #proj value 变为该路径、状态栏读树、画布换树 |
| L5 | 重命名 | 改名 → POST project-name；列表行名变 + #proj 该 option 名变 |
| L6 | 删除 | 删除 → 确认 dialog → POST rpc project.trash；列表行消失；若删当前项目则 #proj 清项/切下一项 |
| L7 | 继承项目 | 输入路径 → POST open-folder → 列表+ #proj 新增该行（若含 信息.db） |
| L8 | 破坏面回归 | 现有 #proj 下拉/新建项目/加节点/对节点说 照常（未被遮/未失效） |

## 5. 给 writer 的实现要点
1. 注入钮在 #proj 旁（header），不覆盖不替换；下拉 overlay 全 textContent。
2. 切项目 = #proj.value + dispatchEvent(change)（复用 selectProject，勿直接调 loadTree）。
3. 列表源 = GET /studio/api/history?要=目录；失败降级 /blueprint-view/api/projects。
4. 改名/删/继承走自有 fetch（绝对路径+credentials，先 HTTP 层再 data.ok；message 原文落 status）。
5. 删除 requestId=crypto.randomUUID() 重试同 id；确认文案照上游（移入系统回收站，历史保留）。
6. 不引第三方、不跑 pnpm、不碰 viewer.html/index.js；BpvHost 缺席 no-op、幂等。
7. 橙点（等你）v1 不做（P2：逐项目读树算 等你）；加星标/存成模板 归 M/P2。
