# B2-lite M2 合并审查门（blueprint-b2lite-review-m2）

- 日期：2026-12-21；审查人：reviewer（审，只读）；任务：t16——m2/ui（t14）与 m2/ops2（t15）两分支的**合并前审查门**（用户纪律：写完必审才部署）
- 审查对象：`git diff 5492d06..m2/ui`（84fa64a，viewer.html 141+/3-，v26）、`5492d06..m2/ops2`（4b16c12，assets/viewer-ops2.js 102+/2-，v2）；基线 5492d06=M1 合并后 master（index v23/client v24 已入）
- 审查方式：**纯只读**——两分支全量 diff 逐行 + m2-api.md 契约逐项对照 + 独立重跑语法/令牌审计/merge-tree；未发任何请求、未动任何分支

## 0. 结论一页

| 分支 | 判定 | 一句话 |
|---|---|---|
| **m2/ui**（t14 对话体验四件） | **可合并** | 四件全部按 m2-api 契约落地：缩略上砖（守卫式补写二行、raw 签闭环成立）、开对话即读（先导航后读树不阻塞）、对节点说（POST 形状/20k/IME/F6/即刻重读+导航闭环全对）、高亮重打（防御式可选链、挂点两处）；语法×2/令牌/冲突/资源全过 |
| **m2/ops2**（t15 面板全字段） | **可合并** | 四字段全部按 m2-api §2 落地：等你什么（warn pill 仅等你态）、parent（可点链接开面板）、segments 第三段（list 空时退段文本）、list（可点清单优先）；空值优雅隐藏；零新端点/零定时器；语法过 |

**两分支全部可合并 → 放行 M2 部署**（合并次序任意：文件不相交，merge-tree conflicts=0×2）。低级 findings ×1（注释陈旧，不阻塞，可随任意后续提交顺修）。

## 1. 文件所有权与 diff 概览（清单①）——全过

| 分支 | 任务书所有权 | 实际改动 | 判定 |
|---|---|---|---|
| m2/ui | 只动 viewer.html | `M viewer.html`（唯一） | ✓ |
| m2/ops2 | 只动 viewer-ops2.js | `M assets/viewer-ops2.js`（唯一） | ✓ |

两分支文件不相交 → 文本冲突不可能；`git merge-tree --write-tree 5492d06↔m2/ui / ↔m2/ops2` conflicts=0 ×2（§5 记录）。工作树干净（仅本审查未跟踪报告与 m2-api.md）。

## 2. m2/ui（t14）审查——契约对照 m2-api §3-§6

### ① 缩略上砖（P0 §3.1）——通过

- **渲染位正确**：renderTree 台树变换后、B8 签检查前，`if (节 && 节.缩略 && 节.带们 && 节.带们[0] && !节.带们[0].二行) 节.带们[0].二行 = String(节.缩略)`——守卫五连（缩略存在/带们存在/首带存在/二行空），砖次行 .r2 由渲染器自动画（canvas:910-918 有值才画）。✓
- **重渲染闭环成立**：B8 签 computed on raw（renderTree 原样）——raw=服务端树，其节点对象带 缩略（新名册:112）→ 缩略变 → raw JSON 变 → 签变 → 全量重渲染。台树每变换产全新对象，原地补写零脏缓存（t14 声明经代码核实成立）。✓
- **诚实口径保持**：文件头与行内注释均写明官方砖不渲染二行（canvas:1738 二行为空串）——viewer 原生增强非官方对齐。✓（m2-api §3.1 口径兑现）
- 方案灰卡不误伤：灰卡无 缩略 字段（方案项不带），守卫跳过。✓

### ② 开对话建后即读（P0 §4.2 H1）——通过

- 选节点 `刚开对话` 标志（仅 无会话+非外部 分支置位）：POST 开对话 成功 → **先 postMessage 导航（不阻塞）→ 再 await loadTree**——node.会话 即刻进 currentTree（band 换会话锚点、启停钮 data-session 就位），不等 0.25–1.25s 树推；B8 去重兜底；读失败保留其错误文案（读好了 才写成功句）。✓ 契约 §4.2 H1 的时机语义（先导航后读）逐字兑现。
- 已有会话的卡不重读（刚开对话=false）——零多余读。✓

### ③ 对节点说（P1 §5）——通过

| 契约项 | m2-api §5 | 实现（v26） | 判定 |
|---|---|---|---|
| POST 形状 | `{项目, 动作:"对节点说", 编号, 话}`（平台入口:910-937） | 说话提交 → 平台操作漏斗注入 项目 | ✓ |
| 空话拦截 | `要写说什么`（:912 同款文案） | 前端 trim 判空+同文案 | ✓ |
| 20k 截断 | 话.slice(0,20_000)（:934） | textarea maxLength=20000（服务端同口径） | ✓ |
| 候选口径 | 第一版只做普通/专家（外部/队员诚实降级） | 下拉过滤 非灰/非队员/类型限定；空表 disabled+提示 | ✓ |
| 成功即刻重读 | canvas:6635 清单含 对节点说 | 成功后 await loadTree | ✓ |
| 导航闭环 | §5 建议：拿会话直接 open-session | 成功且有会话 → postMessage open-session（导航失败不吞事实） | ✓ |
| F6/防双发/IME | 失败不关表单+提交中禁用+IME 守卫 | 说钮.disabled 双向、ok:false 原地重试、话area 组合态守卫+Ctrl+Enter | ✓ |

### ④ 高亮重打（P1 §4.2 H2）——通过

- `重打高亮()`：`window.BpvNav?.state?.()?.session → window.BpvNav?.highlight?.(s)`——**全链可选链**（清单④），nav 缺席（404/未合并）整链 no-op、外层再包 try/catch。✓
- 挂点两处：renderTree 渲染成功收尾（v26:490）+ 刷新操作钮 mirror.render() 之后（v26:858）——树重画/busy 重画后高亮都重打。✓（若 mirror.render() 抛错则跳过本次重打——纯视觉增强可接受）

### 架构红线与纪律（清单③）——通过

- **零新增资源**：grep 实证 setInterval×1/EventSource×1/MutationObserver×2（带 pagehide disconnect）与 v25.1 完全相同；fetch 仍 5 处（对节点说 走既有 平台操作 漏斗）——B5/资源恒有界未回归。✓
- **IME 守卫**（话area 组合态/:229）✓；**F6**（说话失败表单不关原地重试）✓；**fresh 漏斗**（loadProjects ?fresh=1 原样）✓；绝对路径+same-origin 全保持。✓
- **令牌审计**（独立重跑）：`--at-*` used-undefined **清零**（defs=35/uses=45，唯余 dsw-alias 族=运行时镜像设计）；未新增任何令牌。✓
- **架构链零触碰**：SSE/轮询/镜头/相机/桩/手术全在 diff 之外；新增全在 viewer IIFE 内（可改区）。✓

## 3. m2/ops2（t15）审查——契约对照 m2-api §2

| 字段 | m2-api §2 要求 | 实现（模块 v2） | 判定 |
|---|---|---|---|
| 等你什么 | 仅 state==="等你" 时给（节点信息.js:36）→ warn pill | `if (v.等你什么) pill(等你文案, "warn")`；文案 回答→等你回答/确认→等你确认/陌生值带原值；空值不画 | ✓ |
| parent | {id,name,kind,session,state} 或 null → 接在 行+可点开面板 | 接在行：null/空 id 不画；.bpv-ops2-link 可点 → 开信息(parent.id)（开信息 自带先收旧卡） | ✓ |
| segments | 只消费第三段 key==="children"（前两段与既有行同源不重复画） | 后面块 只取 children 段；文件头如实标注前两段去重理由 | ✓ |
| list | 可点清单（点条目=开那个节点面板，P1 口径） | 行=编号+名字+状态 pill（状态tone 复用），闭包捕获 项.id → 开信息；list 优先、空而段在退段文本、皆无不画 | ✓ |

- 空值优雅隐藏三档（pill/行/整节）全部落实——t15 验收口径与代码一致。✓
- **零新端点/零新链路/零定时器**：仅渲染既有 GET 返回值的追加字段；可点行触发的 开信息 是既有按需 GET（用户驱动，有界）。✓
- CSS 增量：.bpv-ops2-link（令牌+回退，hover/focus-visible 完整）与 .bpv-ops2-info .bpv-list 限高 180px（新清单不撑爆面板）——与 .bpv-* 词汇一致。✓
- 版本号 v1→v2 声明 ✓；register/ops 命名空间零改动（接线不动）✓。

## 4. 跨分支合并面

- 文件不相交（viewer.html vs viewer-ops2.js）→ 无冲突（merge-tree conflicts=0×2）；合并次序任意。
- 交互面：m2/ui 的缩略补写与 m2/ops2 的面板渲染互不接触（前者改 台树产物喂 MirrorRender，后者只读 node-information 返回值）；对节点说/开对话即读 均走 viewer 主脚本既有漏斗，不碰模块 api 表。✓
- 退化矩阵：m2/ui 单独合并→面板四字段缺席（旧 v1 面板照常）；m2/ops2 单独合并→缩略/说话/即读缺席（面板先亮）。各态安全。

## 5. 审查人独立验证记录

| 命令/动作 | 结果 |
|---|---|
| git log --graph / status | 两分支均基于 5492d06；工作树干净 |
| git diff --name-status ×2 | 所有权清白（各一文件） |
| node --check：ops2-v2 + v26 内联×2 | 全 exit 0（5387/48756 字符） |
| 令牌审计重跑（v26） | --at-* used-undefined 清零（defs=35/uses=45） |
| git merge-tree 5492d06↔m2/ui / ↔m2/ops2 | conflicts=0 ×2 |
| 资源 grep（v26） | setInterval/EventSource/MutationObserver 计数与 v25.1 相同；fetch 仍 5 处 |

## 6. findings（低级 ×1，不阻塞）

| # | 级别 | 位置 | 现状 | 建议 |
|---|---|---|---|---|
| M2-L1 | 低 | viewer.html 文件头末行 | 『index.js 本轮未动（仍 v22）；client.js v23』为 M1 合并**前**的旧口径——master（5492d06）实际 index v23/client v24（本审查 git show 实证）。「本轮未动」仍真，但版本号陈旧易误导 | 顺手改为『index.js v23 / client.js v24 本轮未动』；可并入任意后续提交，不构成打回 |

另两处观察（不列 findings）：选节点 postMessage 抛错分支会先于即读 return（同源场景几乎不可达，SSE 树推兜底）；刷新操作钮 的 重打高亮 在 mirror.render() 抛错时跳过（纯视觉增强，外层已有 try/catch 语义合理）。

## 7. 审查边界声明

- 本审查**静态只读**：两分支全量 diff 逐行 + 契约逐项对照 + 独立语法/令牌/冲突/资源复核；未 checkout/merge（merge-tree 为虚拟合并）。
- 运行时验收按 m2-api §7：缩略——跑过一轮的节点看砖次行随树推更新；开对话即读——点无会话卡后 1s 内同位置 band 带会话锚点；对节点说——说完状态翻在做+导航；面板四字段——对 等你 节点见 warn pill、parent/接在它后面的 可点。
- 与前审关系：v26 未触碰 t5/t6/t10 已审逻辑（启停/删除/版本/换类型/换装/接线全部原样），新增面全部在两分支自有文件的可改区。