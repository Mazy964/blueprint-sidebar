# B2-lite 12-21 三组热修评审 + 基线快照（blueprint-b2lite-review-1221）

- 日期：2026-12-21；评审人：reviewer（审，只读带行号证据）；方式：**只读**（除本报告外零文件改动，插件目录零接触）
- 评审对象：`C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry\` 三件套现行版（mtime 2026-12-21 09:51:28 / 09:52:19，队长直改后）及 12-21 三组热修（①prompt→页内输入框 ②建后注入下拉+收遮罩 ③?fresh=1+hasDb 路径）
- 授权基线：`blueprint-b2lite-mandate.md`（逻辑架构链不动，其余皆可改）
- 输入文档：mandate / audit / fix-map / verify（verify.md:4 记 v19 基线 = index 157 / viewer 341 / client 132 行）
- 外部对照：`@wbohui123/blueprint-studio` src（createProject 契约、系统文档口径、项目列表过滤）、`@wbohui123/blueprint-canvas` client.js、磁盘现场实测

## 0. 结论一页

| 级别 | 数量 | 编号 |
|---|---|---|
| blocker | 0 | — |
| 高 | 1 | F1（fresh 死参数：重开标签验收路径仍暴露在 8s TTL 陈旧窗） |
| 中 | 1 | F2（输入框 keydown 不判 IME 组合态，中文回车误建项目） |
| 低 | 4 | F3 版本注释漂移 / F4 hasDb 死字段+未过滤 / F5 无 maxlength / F6 失败后输入框已销毁 |

**一句话**：三组热修方向全部正确、主体实现干净——studio 契约对齐（②③）、空态遮罩生命周期无回归（②）、B5 单连接与『资源恒有界』纪律未破坏（①②）、架构红线零触碰；但热修③的 `?fresh=1` 只做了服务端一半，viewer 侧无人消费成为**死参数**，②的绕缓存对症药没有覆盖**用户正要验证的『重开标签』路径**（F1，一行可修；其余均为小债）。

## 1. 热修①评审：prompt() → 页内输入框（viewer.html:367-389）

**改动定位**：`#create` 点击 → header 内插入 `span#name-box`（input 预填『测试项目』+ 创建按钮），Enter 确认 / Esc 取消 / 点『创建』确认（viewer.html:368-389）；`createProject(name)` POST `/studio/api/project`（viewer.html:340-366）。注释已记录 Electron prompt 哑的踩坑原因（viewer.html:338-339）。

**正确性：通过**
- 契约核对：viewer 发 `{ 名字: name }`（viewer.html:346）↔ studio `createProject` 读 `want['名字']`（blueprint-studio/src/index.js:4951）；读回 `data.value.项目 / 名字`（viewer.html:350-351）↔ studio 回 `{ ok:true, value:{ 项目, 名字 } }`（studio index.js:4935、:4969）；错误为 200+`{ok:false,message}`（studio :4945-4959）↔ viewer else 分支透出 message（viewer.html:362-363）。名字校验（非法字符/点开头/Windows 保留名/60 字/同名即拒）全部在服务端有落点（studio :4952-4959），viewer 失败路径有状态栏文案，闭环。
- 重复盒子守卫：`existing` 检查后 focus 复用（viewer.html:369-370），不会叠出第二个输入框。

**事件清理：无泄漏（task 关注点）**
- 监听器只挂在 `box`/`input`/`ok` 上（viewer.html:384-388）；`box.remove()`（:383、:387）后节点离文档，监听器与 `go` 闭包互相引用成孤环，V8 可回收；页面级（viewport/window/header）监听器零新增。iframe 重载（关/开标签）天然全量回收。

**回归风险：F2（中）+ F5/F6（低）**
- **F2（中）**：keydown 不判 IME 组合态（viewer.html:385-388 无 `e.isComposing`/keyCode 229 守卫）。Chromium/Electron 中文输入法下，**确认候选词的 Enter 同样触发 keydown（key='Enter'、isComposing=true、keyCode=229）**→ `go()` 提前执行，用拼音串/半成品文本建出错误名字的项目；组合期 Esc 也会误删输入框。输入框默认值就是中文『测试项目』（viewer.html:376），用户改名必走 IME，触发概率不低。
- F5（低）：input 无 maxlength（viewer.html:375-378，title 提示 60 字以内）；超长名要跑一趟网络才被服务端拒（studio :4955）。
- F6（低）：`go()` 先 `box.remove()` 再异步创建（viewer.html:383）——失败（常见：同名冲突 studio :4959）后输入框已销毁，用户须重点开重输。纯 UX 小债。

## 2. 热修②评审：建成后直接注入下拉并选中 + selectProject 收遮罩（viewer.html:209-216、354-361）

**改动定位**：创建成功且返回路径时，直接 `appendChild(option) + projSel.value = newPath`（viewer.html:356-358），收起空态遮罩并 `selectProject(newPath)`（:359-360）；无路径时回退 `loadProjects(false)`（:361）。`selectProject` 新增 `empty.hidden = true`（:211，注释：选中即收，读树结果含失败走状态栏）。注释记录根因：服务端项目表 8s TTL 缓存返回旧空表（viewer.html:354-355 ↔ index.js:60 `PROJECTS_TTL_MS = 8000`）。

**正确性：通过**
- 根因判断属实：`/api/projects` 成功结果缓存 8s（index.js:60-61、:96-97），创建走 studio 的 POST（studio index.js:5301），**本插件服务端无从得知创建事件、缓存不会失效**——创建后立即 loadProjects 必然拿回旧表。注入下拉+直接选中是合理的就地修复。
- 遮罩生命周期（task 关注点）：**无回归**。v19 的遮罩只在『列表空』『存储读取失败』展开（viewer.html:194-197、:186-189）、在 renderTree 成功后收起（:155）。新增的 selectProject 收起（:211）只影响新出现的『建后即选』路径：空列表时下拉本无可选项，不存在『误收遮罩后无路可走』；选中后读树失败（如『这个文件夹不是 Blueprint 项目』）由状态栏呈现（B3 落点，viewer.html:172），与注释声明语义一致。
- 注入项与后续 loadProjects 的一致性：下次 loadProjects 会 `innerHTML=''` 重建（viewer.html:193），注入项被服务端真数据替换，不会产生重复 option；服务端 path 拼法（`join(root, entry.name)`，index.js:86）与 studio 返回的 `项目`（`join(createRoot, 名字)`，studio :4957）字符串一致（defaultRoot 无尾斜杠；实测 测试项目 两口径同为 `C:\Users\Ma Ziyu\Documents\Blueprint\项目\测试项目`），localStorage 保存的 last（viewer.html:210、:119-120）在重开标签后能命中 option（:202）→ 自动选中（:205）→ 这正是待验链路。
- B5 单连接相容：`selectProject` → `ensureStream()` 幂等（`if (sse || sseRetryTimer) return`，viewer.html:232），切项目只改 `streamProject` 过滤键，不新建连接；轮询/回探仍是单点管理（:221-230）。**资源恒有界未破坏：热修①②零新增定时器/连接**。
- 竞态核验：初始 `loadProjects(true)`（viewer.html:392）毫秒级返回，在用户点开输入框前必已落地；创建后不存在与慢速 loadProjects 重建下拉互踩的时序。

**回归风险：与 F1 关联**（②的兜底分支 `loadProjects(false)` 同样不带 fresh，见 §4）。

## 3. 热修③评审：/api/projects 支持 ?fresh=1 + hasDb 改查 系统文档/信息.db（index.js:64-65、88、143）

**改动定位**：`projectList(logger, { fresh = false } = {})`，`!fresh &&` 前置缓存判断（index.js:64-65）；路由解析 `url.searchParams.get('fresh') === '1'`（:143）；hasDb 探测 `join(path, '系统文档', '信息.db')`（:88）。

**正确性：通过（两点都对）**
- fresh 语义：`fresh=1` 跳过读缓存但仍写缓存（index.js:96-97 无条件赋值）——fresh 结果刷新缓存时间戳，让随后的非 fresh 请求也拿到新数据，副作用合理；错误路径（problem）不缓存（:94），失败立即可重试，与 v19 A3 行为一致。
- hasDb 路径：与 studio 口径**完全一致**——studio `文档夹名='系统文档'`、`名册文件名='信息.db'`（blueprint-studio/src/新名册.js:21-22；新项目.js:19；借来的/项目存储.js:61 `join(parent,'系统文档','信息.db')`）；磁盘实测 `C:\Users\Ma Ziyu\Documents\Blueprint\项目\测试项目\系统文档\信息.db` 存在、`系统\文档\信息.db` 不存在。**注意：任务简报里写的『系统/文档/信息.db』是斜线简写，现行实现（单层目录 系统文档）才是对的，后续不要按简报字面『修』成两层目录。**

**纪律相容**：全异步（fs/promises）未回退；fresh 请求绕缓存会全量重扫 roots，但 /api/projects 只被 viewer 用户触发（初始化/刷新/建后兜底），频率极低，不构成 SSE 阻塞风险（A2 的关键在异步化，缓存只是效率项）。

## 4. 专项：fresh 参数接线完整性核查（task 第 3 项）

**结论：服务端半接线，viewer 侧零消费者 = 死参数。**

- 生产侧就绪：index.js:64-65（参数+绕缓存）、index.js:143（路由解析 `?fresh=1`）。
- 消费侧为零：全 profile 检索（local-plugins 目录 grep + cordis.patch.yml Select-String + blueprint-canvas client.js Select-String），`/blueprint-view/api/projects` 唯一调用方是 viewer.html:182 `fetch('/blueprint-view/api/projects', { credentials:'same-origin' })`——**不带任何查询参数**；client.js 不发请求；canvas 包只走 /studio/api。`fresh` 字符串在三件套中仅出现于 index.js:64/65/143。
- 直接后果即 **F1（高）**，见 §5。

## 5. Findings 分级总表

| 编号 | 级别 | 问题 | 证据 | 给 writer 的修法 |
|---|---|---|---|---|
| F1 | 高 | fresh=1 死参数：用户待验的『重开标签→测试项目自动选中→项目已连接』仍暴露在 8s TTL 陈旧窗。失败时序：开标签（T0 首次 /api/projects 灌入**建项目前**的扫描结果）→点新建→回车（输入框预填中文名，全程可 <8s）→关标签重开（仍 <T0+8s）→缓存命中旧表→空表时遮罩盖回『还没有 Blueprint 项目』且测试项目不出现；非空旧表时保存路径不命中 option，select 默认选中第一个旧项目并把 localStorage last 覆写成错选（viewer.html:202/205/210）。createProject 兜底 `loadProjects(false)`（viewer.html:361）同样不带 fresh | index.js:60-61/:64-65/:143；viewer.html:182/:361/:194-197/:202-205/:210；grep 全 profile 无第二消费者 | viewer.html:182 改 `fetch('/blueprint-view/api/projects?fresh=1', …)`。loadProjects 是该接口唯一漏斗（初始化:392/刷新:335/兜底:361 三路径一并覆盖）；代价=每次用户触发全量重扫，可忽略。改后服务端 8s 缓存无消费者：保留=死码但无害有界（fresh 会刷新它），删除=同步更新 index.js:9 头注释 A2 描述与 :60-61/:64-65 相关行——writer 拍板二选一，报队长知会 |
| F2 | 中 | 输入框 keydown 不判 IME 组合态：中文输入法回车确认候选词会误触创建（半成品名建项目）；组合期 Esc 误删输入框 | viewer.html:385-388（无 isComposing 守卫）；:376 默认值即中文 | keydown 处理器首行加 `if (e.isComposing || e.keyCode === 229) return;` |
| F3 | 低 | 版本注释漂移：三件套头注释仍标 v19（viewer.html:2 / index.js:1 / client.js:1），12-21 直改未升版未记变更；verify.md 的 v19 行号基线（157/341/132）已对不上现行版，后续排障对照会错位 | 文件 mtime 2026-12-21 09:51/09:52 vs 头注释 v19；verify.md:4 | 下轮 writer 改动时统一升版（v22）并在头注释记：12-21 热修①②③ + 本轮 fresh 接线 + IME 守卫；行数基线同步刷新 |
| F4 | 低 | hasDb 死字段 + 下拉未过滤非项目目录：root 下任意普通文件夹也进下拉（选中后靠 B3 状态栏报『这个文件夹不是 Blueprint 项目』，不炸但误导）；每目录一次 stat 白付。studio 自身列表是过滤的（studio index.js:4539 `existsSync(信息库路径(dir))` 才收） | index.js:87-89；viewer.html:199-204（只用 name/path）；studio index.js:4539 | 可选：viewer loadProjects 里 `list = list.filter(p => p.hasDb)`（一行，client 侧过滤不动服务端缓存语义）。不做也可接受（错误有兜底） |
| F5 | 低 | 输入框无 maxlength，60 字上限只靠服务端往返拒绝 | viewer.html:375-378；studio index.js:4955 | 可选：input 加 `maxlength="60"` |
| F6 | 低 | 创建失败后输入框已销毁（go() 先 remove 再异步），用户须重输 | viewer.html:383 | 可选：失败时重建输入框并预填上次名字。不强制 |

**正面核验（无发现项）**：
- studio 契约三向对齐（②的请求/响应/错误语义，§1）；
- 遮罩生命周期无回归（§2）；
- B5 单连接 + 资源恒有界未破坏（§2：零新增定时器/连接/窗口监听）；
- 事件清理无泄漏（§1）；
- hasDb 路径与 studio 口径一致且磁盘实测吻合（§3）；
- fresh 服务端语义正确（绕读缓存、刷新写缓存、错误不缓存，§3）；
- 语法验证实跑通过（§7 命令记录）；
- 架构红线零触碰（§6）。

## 6. 与加固版纪律 / 授权基线的相容性

- **架构链（mandate §2 唯一保留链）**：标签注册（client.js 未动）→ iframe /blueprint-view/（未动）→ viewer 桩加载+字符串手术（index.js:104-118 锚点唯一性校验原样）→ MirrorRender 渲染（未动）→ /studio/api/history 读树（未动）→ SSE+轮询兜底（未动）→ 三层隔离（未动）。三组热修全部落在 mandate §3『可改区』（UI 交互、错误处理、实现细节）。
- **硬约束**：① junction 完好（实测 `LinkType=Junction` → `local-plugins\blueprint-sidebar-entry`，node_modules 零写入）；② cordis.patch.yml 未涉及（Select-String 无 blueprint-view/api/projects 引用）；③ canvas 包零接触（手术仍是读原文→内存 replace→bundleCache，index.js:104-118，永不落盘）；④ 未跑任何 pnpm 安装/构建。
- **B5/资源有界**：见 §2——热修未新增任何 EventSource/interval/timeout；①的 DOM 监听器随节点销毁可回收。

## 7. 基线快照（2026-12-21 现行版）

**三件套（插件目录 4 文件，无临时残留）**：

| 文件 | 行数 | 字节 | mtime | 相对 v19 基线 |
|---|---|---|---|---|
| viewer.html | 396 | 21,570 | 2026-12-21 09:51:28 | +55 行（热修①②；头注释仍标 v19，F3） |
| index.js | 157 | 7,621 | 2026-12-21 09:52:19 | ±0 行（热修③在原行内改写：:64/:65/:88/:143） |
| client.js | 132 | 6,476 | 2026-12-18 17:45:48 | 未动（v19 原版） |
| package.json | 18 | 418 | 2026-12-18 14:05:57 | 未动 |

v19 基线出处：blueprint-b2lite-verify.md:4（index 157 / viewer 341 / client 132）。

**junction**：`C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\blueprint-sidebar-entry` → LinkType=**Junction**，Target=`C:\Users\Ma Ziyu\.dsh\profiles\desktop\local-plugins\blueprint-sidebar-entry`（实测，硬约束①满足，源码即生效链路保持）。

**磁盘现场**：
- `项目存储.json`：roots=2（`C:\Users\Ma Ziyu\.dsh\blueprint\项目`【磁盘不存在，扫描静默跳过】、`C:\Users\Ma Ziyu\Documents\Blueprint\项目`【存在，=defaultRoot】）。
- `Documents\Blueprint\项目\测试项目` 存在，`系统文档\信息.db` 实测 True（`系统\文档\信息.db` False）——即 12-21 热修验证时经 studio 创建的项目；对照 12-18 verify.md:79（当时两根皆不存在），本目录为热修链路产物。
- 根目录下除 测试项目 外无其他目录（下拉当前仅 1 项）。

**已知待验清单（用户侧，维持团队口径）**：
1. 重开右栏 Blueprint 标签（iframe 重载 → `loadProjects(true)`，viewer.html:392）；
2. 测试项目自动选中（localStorage `bp-view-project` 命中 option，viewer.html:202/205 → selectProject → SSE/读树）；
3. 状态栏出现『项目已连接（还没有节点，加节点后这里会实时画出来）』（viewer.html:157，零节点项目的 PASS 形态）。

⚠ **风险提示**：当前版在该序列上存在 F1 的 8s 陈旧窗（偶发失败：遮罩盖回『还没有 Blueprint 项目』或自动选中落到别的项目）。若用户复验失败，先看是否落在时序窗内（开标签→建→重开 <8s），别误判为热修无效；根治=接 fresh（§8）。

**语法验证（本评审实跑）**：
- `node --check ...\blueprint-sidebar-entry\index.js` → exit 0；
- viewer.html 内联脚本（2 块）`new Function` 编译 → failures=0，exit 0。

## 8. 给 writer 的修改指令（按优先级）

1. **必修（F1）**：viewer.html:182 `fetch('/blueprint-view/api/projects', …)` → `fetch('/blueprint-view/api/projects?fresh=1', …)`。一行，覆盖初始化/刷新/建后兜底全部调用路径（loadProjects 是唯一漏斗）。服务端缓存处置二选一（保留=死码但无害有界；删除=同步改 index.js:9 头注释 A2 描述及相关行），报队长知会即可。
2. **必修（F2）**：viewer.html:385 keydown 处理器首行加 `if (e.isComposing || e.keyCode === 229) return;`。
3. **顺手（F3）**：改上述两处时升版 v22，头注释记 12-21 热修①②③ + 本轮 fresh 接线 + IME 守卫；刷新行数基线。
4. **可选（F4/F5/F6）**：`list.filter(p => p.hasDb)`；input `maxlength="60"`；失败重建输入框。任选，不做不阻塞验收。
5. **禁止**：不要把 hasDb 路径按任务简报字面改成 `系统\文档\信息.db` 两层目录（现行 `系统文档\信息.db` 才与 studio 一致，§3）；不要动 client.js/canvas 包/junction/pnpm（红线）。

## 9. 流程注记（非代码 finding）

- 12-21 三组热修为**队长绕过团队直改**（写权按分工属 writer）：本次直改质量整体过关（§0-§6），但 F1（fresh 半接线成死参数）正是『直改无人复核』的典型残留——服务端做完、消费端忘了，落盘前有人过一眼即可拦住。建议后续热修仍走 writer 派工 + reviewer 快审，三权分立不在紧急时旁路。
