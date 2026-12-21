# v27→v30 + M4 工程化复审（队长直写代码补审）

- 复审员：reviewer-ds（deepseek 路由）；只读取证，未改任何代码。
- 日期：2026-12-21
- 范围：v27 `cb3cb7c` / v28 `d1cd19e` / v29 `3bec8e5` / v30 `822f895` / M4 `c7dd9a3` / 文档 `ad37e08`、`4e497f2`（另含 v27 取证记录 `125988b`）。
- 方法：`git show`/`git diff` 逐提交；对照 docs/blueprint-b2lite-thinking-effort.md（t20 取证）、docs/blueprint-b2lite-ops-api.md、docs/blueprint-b2lite-node-api.md、docs/blueprint-b2lite-mandate.md；关键契约以现场源文件行号复核：
  - `blueprint-canvas/加节点.js`（模型目录 + 提交形状）
  - `blueprint-studio/src/平台入口.js`（加节点/改节点/大师们/加节点选项）
  - `blueprint-studio/src/新名册.js`（收件们/总管）
  - `blueprint-defaults/src/内核/节点.js`（设节点模型）
  - `blueprint-canvas/client.js`（台树 是否透传 收件们/总管）
  - `blueprint-studio/src/index.js`（/api/history?要=树 返回形状）

## 总判：可部署（PASS）

无 blocker / 高 / 中 级 findings。契约、架构红线、纪律回归、边界健壮逐项核过，全部通过；仅 4 条 LOW（见文末），不阻塞部署。

## 逐提交 findings

### v27 `cb3cb7c` — 加节点表单 模型/思考强度 双下拉

**① 契约：llm.models RPC 形状** — 一致（PASS）
- viewer `读模型目录()`（viewer.html:1030-1040）：`POST /studio/api/rpc {method:'llm.models',payload:{}}` → 判 `data.ok && data.value` → 缓存 `data.value`。与 canvas `加节点.js:166-172` 逐字节同构（同 URL/同 method/同 headers/同 body）。
- 目录读法：viewer 读 `m.reasoning.efforts[]`（`{id,name,description}`）与 `m.reasoning.defaultEffort`（viewer.html:833-842），与 canvas `加节点.js:192`（`现模型?.reasoning?.efforts`）、`:180`（`模型?.reasoning?.defaultEffort`）一致。
- 提交形状 `模型:{provider,model,reasoningEffort}`（viewer.html:947-948）：`{provider:分[0], model:分[1]}` + 有档时 `reasoningEffort=档`。与 canvas `加节点.js:145 模型干净` 完全一致。
- 服务端落点：加节点分支 `平台入口.js:748` `if (!是外部类型(要.类型) && 要.模型?.provider && 要.模型?.model) 设节点模型(...)`；`设节点模型`（内核/节点.js:517-521）校验 provider/model/reasoningEffort 三字段。viewer 提交形状被正确消费。
- 「有 efforts 无默认档必须显式选档」前端闸门落实：viewer.html:944-946 `if (档们.length && !档)` 拦下空档（对应模型.js:26 闸门）。

**LOW-1**：默认档优先级与官方 `起始档` 相反。viewer `填档位`（viewer.html:838-842）顺序 = 优先 → `defaultEffort` → `high`；canvas `加节点.js:158-159 起始档` 顺序 = `high` → `defaultEffort`。对「有 defaultEffort=low 且另有 high 档」的模型，viewer 默认 low、官方默认 high。仅交互偏好差异，两处都落在合法档位、过闸门。

**边界（目录读失败）**：`读模型目录()` 失败返回 null（viewer.html:1039），加节点表单 modelSel 只剩「跟项目（默认）」项（viewer.html:812），不选模型＝跟项目，行为正确、无阻塞。

### v28 `d1cd19e` — 「设档位」表单（改节点 模型）

**② 改节点 {编号,模型} → 平台入口:778-781** — 一致（PASS）
- viewer 提交 `平台操作({动作:'改节点', 编号:号, 模型:模型})`（viewer.html:1627）；`模型` 为 `{provider,model,reasoningEffort}` 或 `null`（清空）。
- 服务端 `平台入口.js:778-781`：`else if (要.模型 !== undefined) { 设节点模型(库,节.编号,要.模型); 改了.push('模型') }`。viewer 恒带 `模型` 键（null 时 `!== undefined` 仍成立），命中该分支。
- **模型:null 清空正确**：`设节点模型(null)`（内核/节点.js:517-521）→ `存=null` → `节点模型()`（:509-515）读回 null → 回到「跟项目」。语义正确。
- **已开工节点改模型被允许**：`平台入口.js:766 换了` 只判 `改.类型`/`改.专家` 变更；v28 只发 `模型`（`改` 里 类型/专家 均为 undefined 被删），`换了=false` 不触发「已经开工过，不能换类型」闸门（:767）。实测 N1 已开工补设档位成功，与源码一致。
- 有会话节点平台同步：`平台入口.js:784-788`（`改了.includes('模型')` 时 `同步节点模型`），viewer 无需处理。

**LOW-2**：「跟项目（清空）」选项 `__clear` 只在 `读模型目录()` 成功后追加（viewer.html:1586-1588，位于 `if (!目) return;` 之后）。目录读取失败时设档位表单既不能设、也不能清（modelSel 只剩「请选择模型…」占位）。降级可接受（设档位本身依赖目录），但清空通道在目录失败时不对称缺失。

**LOW-3**：`填档位`（viewer.html:1534-1538）无「请选择」占位，`defaultEffort`/`high` 都无时静默取 `档们[0].id`；与 v27「无默认必须显式选」的口径不一致（v28 自动首档）。两处均非空、都过闸门，仅交互口径不一致。

### v29 `3bec8e5` — 加节点表单 类型/大师

**③ 类型/大师 → 平台入口:744；大师们 GET ?加节点=1** — 一致（PASS）
- 提交：`类型`（viewer.html:938 `类型sel.value||'普通'`）、`大师`（viewer.html:939 仅专家时取 `大师sel.value`）。`addNode` 组装 `body.类型`/`body.大师`（viewer.html:772-773）。
- 服务端加节点分支 `平台入口.js:744`：`开节点(库,{类型:要.类型||'普通', …, 专家:要.大师||null, …})`。viewer 语义一致。
- 大师们：`平台读({加节点:'1'})`（viewer.html:881）→ `GET /studio/api/platform?项目=…&加节点=1` → `平台入口.js:1084` `if (问.has('加节点')) … 加节点选项(…)` → `加节点选项`（:279-288）`大师们:[...大师们().values()].map(大师行)`；`大师行`（:270-272）返回 `{名,一句,…}`。viewer 读 `大们[i].名`/`大们[i].一句`（viewer.html:888-889），字段名匹配。
- 专家必须挑大师前端校验：viewer.html:940 `if (类型==='专家' && !大师) { status('要挑一个自定义节点'); … return; }`，与 canvas:2705 同款文案。
- 空大师们：`!大们.length` → 单一「（没有可选的自定义节点）」空选项（value=''），专家提交仍被上一条拦下（value 为空）。

**类型变量作用域**：无冲突。`类型` 在 `showNodeBox` 的 `go` 闭包内为局部 var（viewer.html:938），`addNode` 参数 `类型`（:763）为独立函数作用域，`开换类型` 内 `类型`（:1302）亦局部；IIFE 顶层无同名全局，无 clobber。

### v30 `822f895` — 收件箱面板

**④ 收件们/总管 字段；行点击闭包/this；XSS** — 一致（PASS）
- 收件们：`新名册.js:141` `待你的(库).map(件=>({号,节点,类,内容,时间}))`。viewer 用 `件.节点`/`件.类`/`件.内容`/`件.时间`（viewer.html:1666-1676），`件.号` 未用（无碍）。
- 总管：`新名册.js:143` `{编号,会话,状态}`（:142 `总管Of` 为 null 时给 null）。viewer 用 `管.编号`/`管.状态`（viewer.html:1655-1657），`会话` 未用（无碍）。
- **树字段透传链路**：`/api/history?要=树`（studio index.js:4526）`…值` 含收件们/总管；`树Of(data)`（viewer.html:418-419）取回整树；`台树`（canvas client.js:1805 `return {…tree,…}` 展开保留顶层字段）→ `currentTree.收件们`/`.总管` 有效。零新请求（数据随树帧到达）。
- 行点击闭包/this：`行.__号 = String(件.节点)`（viewer.html:1676 末尾）在 addEventListener 后同步赋值；监听器内 `String(this.__号||'')`（:1676）读 DOM expando，规避了 `var 件` 函数作用域导致的循环闭包末值 bug。`行.title`（:1676）在创建当期立即用 `件.节点` 拼串，同样正确。
- XSS：全程 `textContent`/`createElement`，无 innerHTML；`件.内容` 截 2000 字（viewer.html:1673）。模型输出/节点消息含任意文本也安全。
- 点条目 → `最近节点=号; 开说话表单()`（:1676），说话表单按 `最近节点` 预选（viewer.html:1452）。

## ⑤ 架构红线（mandate）

- **无新架构层**：v27–v30 只动 viewer.html（`git diff eb8d2a7..c7dd9a3 --stat` 证 index.js/client.js 一行未动）；M4 新增 install.ps1/LICENSE/README，属工程化文件非架构。
- **无新增定时器/连接**：`读模型目录()` 为一次性 fetch 且缓存（viewer.html:1029-1040）；v30 零新请求；v28/v29 复用 `读模型目录()`/`平台读()`。diff 全区间无新增 `setInterval`/`setTimeout`/`EventSource`/`MutationObserver`/message 监听。
- 逻辑架构保留链（标签注册→iframe→viewer→MirrorRender→history 读树→SSE+轮询→三层隔离）未动。

## ⑥ 纪律回归

- **IME 守卫**：showNodeBox 名字框/关键信息框 `e.isComposing || e.keyCode===229` 守卫保留（viewer.html:955-964）；对节点说话 textarea 守卫保留（:1466）。新增控件均为 `<select>`，无 IME 组合态输入，无需守卫。
- **F6 失败重开预填**：加节点失败 `showNodeBox(name,info,parent,模型||null,类型||'',大师||'')` 全量预填（viewer.html:777）；设档位失败不关表单原地重试（:1626）；换类型失败不关（:1313）。
- **fresh**：项目列表 `?fresh=1` 绕 8s TTL 保留（viewer.html:536）。
- **B5 资源纪律**：SSE/轮询/回探恒有界（viewer.html:574-589），v27–v30 未触碰、未新增。
- **令牌 --at-\***：令牌定义块（viewer.html:148-207）与镜像脚本在 v27–v30 区间零改动（diff 仅头注释/按钮/表单段），--at-* 派生链未被清零或替换。

## ⑦ 边界/健壮

- 目录读失败 → 加节点 modelSel 只剩「跟项目」（viewer.html:812）：正确，不选模型＝跟项目。设档位表单清空通道缺失见 LOW-2。
- 空目录（groups 空）→ modelSel 仍只「跟项目」；空大师们 → 「（没有可选的自定义节点）」+ 专家提交被拦。均无异常。
- 类型变量作用域：无冲突（见 v29 节）。
- v28 档位默认值：`defaultEffort` → `high` → 首档（viewer.html:1534-1538），恒非空；口径与 v27 略异见 LOW-3。
- 语法：抽取 viewer.html 两段内联脚本 `node --check` 均 exit 0（无语法错误）。

## LOW 清单（不阻塞）

| # | 提交 | 位置 | 说明 |
|---|------|------|------|
| LOW-1 | v27 | viewer.html:838-842 | 默认档优先级 defaultEffort→high，与官方 起始档（加节点.js:158-159）high→defaultEffort 相反 |
| LOW-2 | v28 | viewer.html:1586-1588 | 「跟项目（清空）」选项在目录读取失败时不追加，清空通道缺失 |
| LOW-3 | v28 | viewer.html:1534-1538 | 无默认档时静默取首档，与 v27「必须显式选」口径不一致 |
| LOW-4 | M4 | install.ps1:43-44,47 | 注释写「备份」实为 Rename-Item 移动；New-Item Junction 未先确保 node_modules 父目录存在 |

## 结论

可部署。全部审查点通过，无 blocker/高/中；LOW 4 条供后续顺修（不要求本次返工）。

---

## 追加：v31 LOW 修复复审（t22，reviewer-ds，2026-12-21）

复核 commit `e9943d7` 四处 LOW 修复，结论 **PASS（4/4 正确、无回归）**。

| # | 修复 | 验证 |
|---|------|------|
| LOW-1 | 默认档 high→defaultEffort 顺序 | viewer.html:840-841（v27 填档位）与 :1576-1579（v28 填档位）均改为 high 优先、defaultEffort 次之，对齐官方 起始档（加节点.js:158-159 `high→defaultEffort→''`）。v27 保留 优先（失败重开预填）最高优先，正确 |
| LOW-2 | `__clear` 选项移出目录异步块 | viewer.html:1549 现在同步 append，async 块内删除（:1595 后无 清）；目录读取失败时「跟项目（清空）」仍可选中 → 提交 模型:null 清空通道恢复 |
| LOW-3 | v28 无默认档留空显式选 | viewer.html:1574 加「请选择思考强度」占位（value=''）；:1579 无 high 无默认留空；提交闸门 `档们.length && !档`（:1624）拦下空档，不再静默取首档，与 v27 同口径 |
| LOW-4 | install.ps1 措辞 + 父目录 | install.ps1:43 措辞改为「移到备份名（Rename-Item，可改回）」；:47-48 `Split-Path $nm -Parent` + `Test-Path`/`New-Item` 确保 node_modules 父目录存在后再建 junction |

验证：`install.ps1` PowerShell Parser 0 错误；viewer.html 两段内联脚本 `node --check` 均 exit 0（无语法回归）；改动仅 viewer.html / install.ps1 / CHANGELOG（`git show e9943d7` 确认，index.js/client.js 未动）。

---

## 追加：v32 排布/排台树 状态词修复复审（t23，reviewer-ds，2026-12-21）

复核 commit `854e0dc`，结论 **PASS（4/4 正确、无回归）**。队长实测（重启后 等 N0 / 待确认 / 等你指令 / 方案里确认后才建 全出现）与源码链一致。

| # | 审查点 | 验证 |
|---|--------|------|
| ① | index.js 手术 `window.__BpView = { 台树, 排台树 }` | 锚点 `function 连线分组(nodes, 线们) {`（index.js:118）唯一性校验保留（:120-122 首现+无二现）；`排台树` 是 canvas client.js:2069 顶层 function 声明（非 const/let），同模块作用域函数提升，插入点（:1810 连线分组）在其文本之前也能运行时引用——与既有 v23 暴露 台树 同机制；`body.replace` 只改内存副本，源文件不落盘（硬约束③） |
| ② | viewer 排布 对齐官方 canvas:7704-7710 | viewer 传 `排布(vis,尺)→__BpView.排台树(vis,尺,undefined,currentTree.连线们)`（viewer.html:477-485）；官方 `排台树(vis,尺,current.图纸规格,current.presented?.连线们)`（client.js:7709）。规格=undefined → 默认 台树规格（client.js:2069 签名默认值）；`currentTree` 即 台树 输出（含 `连线们`，client.js:1805），与官方 `presented?.连线们` 等价 |
| ③ | 排台树 缺席/抛错 → undefined 退回自动排版 | viewer 排布 try/catch，`__BpView.排台树` 非函数或抛错均 `return undefined`（viewer.html:481-484）。MirrorRender client.js:569 `排布 && 排布(...)` → 宿主=undefined → :570 `Array.isArray(undefined?.框们)`=false → :572 自动 `place(r)`。与「不传 排布」行为完全一致，无退化风险 |
| ④ | 无回归 | 改动仅 index.js（手术串+注释）与 viewer.html（新增 排布 opt + 注释）；其它 MirrorRender opts 未动（diff 只在 onGlobalModel 后追加 排布）；无新增定时器/连接/架构层 |

机制闭环：`排布` 返回 `排台树` 的 `主`（含 `框们` 数组，client.js:2090 合并树框 / :2067 注释「框们: []」）→ client.js:570 `是台树 = Array.isArray(宿主?.框们)` 为 true → client.js:860 `用状态标 = 是台树 && 是树卡(n)` 恢复状态词（等 N0/待确认…）渲染。

验证：index.js 与 viewer.html 两段内联脚本 `node --check` 均 exit 0；无语法回归。
