# P10·P 上游 9 插件对齐设计 —— 到底是什么 / 缺什么 / 能否做

> 仓库根 master `d43b2a8` · docs only，直接 commit 到 master（无 worktree 分支）。
> 上游 clone `C:\M_Date\ForFun\blueprint-ref`（blueprint/plugins/*）；运行取证自已装 `@wbohui123` 包（`blueprint-host/src/插件目录.js` 等）。

## 0. 一页结论

**9 插件是「后端行为」，不是前端 UI。** 我们的 viewer 走**同一份 studio 后端**（`/studio/api/...`，即 `@wbohui123/blueprint-studio` + `blueprint-host`）→ 插件已经由 host 在**后端生效**（框架块进提示词、钩子在 start/step 跑、底座 socket 生效），**无需移植**。

| 问题 | 定案 |
|---|---|
| 是什么 | 每个插件 = 一个文件夹：`PLUGIN.md`（frontmatter name/title/summary/icon/version/protocol/socket\|hooks\|code\|kinds + 正文说明）+ 可选 `code.js`（hooks start/step/…） |
| 机制 | **文件 + host runtime 执行**：host `插件目录.js` 三层读（项目 `~/.blueprint/plugins`→用户→自带 `blueprint/plugins`）→ `读插件` 校验 → `钩子.js`/`节点插件.js` 载 code 跑 hooks、`框架.js` 把非底座插件折成框架块、`底座.js` 把 socket 插件折成全局底座 |
| 我们现状 | 已装包里有 `blueprint/plugins/`（9 个全在）；同一 host → **已生效**；框架块已在「插槽页」可见（GET 平台视图 value.目录）；无独立「插件清单」HTTP 路由 |
| 最小 v1 | **不做**（无功能缺口：后端已生效）。唯一可做的是「静态只读清单页」（装饰性、无 API、用户自加插件会失真）→ 不推荐 |

## 1. ① 上游机制取证（file:line）

| 事实 | 位置 |
|---|---|
| PLUGIN.md 声明结构（name/title/summary/icon/version/protocol/socket\|hooks\|code\|kinds） | 已装 `blueprint-host/src/插件目录.js:79-105 读插件`（`拆声明` 解析 YAML frontmatter + `校验`） |
| 三层读取（项目→用户→自带，同名前面盖后面） | 插件目录.js:106-119 `插件们()`；`自带夹=bundle根/plugins`（:18） |
| 底座 socket（memory/workspace/merge/skills） | 插件目录.js:14 `底座们`；`底座.js:9 底座做法们`、`:25 载代码` |
| 钩子运行时执行（start/step/…，载 code 跑 run） | `钩子.js:80 载代码`、`:85 做({时机,插件,…})`、`:103 钩子文字` |
| 框架块（非底座插件折成节点块，即插槽页「目录」） | `框架.js:257 [...插件们(根)].filter(插=>插.名 && !插.底座)` |
| 节点插件全量跑 hooks | `节点插件.js:284 for(插 of 插件们(null)) 载代码(插)` |
| tactic（tactic-list 分段开场） | `selector.js:38 钩子文字(插件, 钩.text)` |

- 三个带 code.js 的样例（已编译进 `blueprint-defaults/src/插件/`）：`边做边说.js`（talk-reminder step 说一声）、`开场块.js`（system-guide/tactic-list 开场）、`看图.js`（image-review 看图）。其余（direct-write/experience-memory/experts/in-project/no-global-skills）是 socket 底座或声明型开关。

## 2. ② 我们现状（是否已有 / 没有）

- **已装包里有 9 个插件**：`@wbohui123/blueprint/plugins/` 下 direct-write · experience-memory · experts · image-review · in-project · no-global-skills · system-guide · tactic-list · talk-reminder（实测全在）。
- **host 已加载**：`blueprint-host` 的 插件目录/钩子/框架/底座/节点插件/selector 全都在 `@wbohui123/blueprint-host/src/`（已装、被 studio 后端引用）。
- **同一 host**：viewer 的 `平台操作`/`平台读` 全走 `/studio/api/...`（viewer.html:1035-1058），即 `blueprint-studio` 后端，它 import `blueprint-host` → 插件已在后端生效。
- **部分已可见**：非底座插件折成的框架块 = 插槽页的「目录」（t74/P5-R，GET `/studio/api/platform?项目` → `value.目录` 8 块含 system-guide/tactic-list/experts/talk-reminder）；底座 socket = `value.底座`。
- **没有独立「插件清单」HTTP 路由**：grep studio index.js 无 `/api/plugins`；`插件们()` 是 host 内部函数，不经 HTTP 暴露（仅以 框架块/底座 形态间接出现在 平台视图）。

## 3. ③ 最小 v1 建议：不做（无功能缺口）

1. **插件是后端行为**：提示词注入（框架块）+ 运行时钩子（start/step）+ 全局底座（memory/merge/skills）+ 分段开场（tactic）——都发生在 host 内，viewer 只是显示层。
2. **同一 host → 已生效**：我们没改 host，只是把前端换成侧栏 iframe；节点开工/对话时这些插件照常跑（框架块已随树给到插槽页、钩子随会话跑）。
3. **移植无意义**：没有「前端版插件」可移植；硬做一个前端清单页是装饰，且无 API 同步、用户自加 `~/.blueprint/plugins` 会失真。
4. **结论**：本项对齐状态 = **✅ 已对齐（后端原生生效）**，无 v1 实现任务。

## 4. ④ 若做（仅当用户坚持要「看清单」）：静态只读清单页

- 模块：`assets/viewer-plugins.js`（`window.BpvPlugins` v1）；挂载点需 v41+ 增 `viewer-plugins.js`（当前无此挂载，属共享改动——**不申请**）。
- 内容：9 个插件的 `title/summary/icon` 静态表（硬编码自 PLUGIN.md，或模块内 `fetch('/blueprint-view/assets/plugins.json')` 一份静态清单）。
- DOM：顶栏「插件」钮 → dialog 列表（9 行：icon + title + summary）；纯展示，无交互。
- 局限（如实）：无 API 同步（用户自加插件不显示）；与插槽页「目录」信息重复；纯装饰价值低。**不建议做。**

## 5. ⑤ 验收判据（本设计为「不做」判定，验收 = 判定成立性）

| # | 判据 | PASS 线 |
|---|---|---|
| P1 | 机制取证准确 | 上表 file:line 能复现（插件目录.js 三层读/读插件/底座们；钩子.js 载代码跑 hooks；框架.js 折框架块） |
| P2 | 现状判定准确 | 已装包 `blueprint/plugins/` 9 个全在；grep studio 无 `/api/plugins` 路由；平台视图 `value.目录/底座` 间接含插件（插槽页可见） |
| P3 | 「已生效」判定成立 | viewer 平台操作/平台读走 `/studio/api/...`（同一 studio 后端 import blueprint-host）→ 插件随 host 生效；无前端缺口 |
| P4 | 无功能缺口声明成立 | 不做功能性移植的结论自洽（插件=后端行为；前端清单页无 API、装饰性、会失真） |

## 6. 取证行号索引（简）

| 事实 | 位置 |
|---|---|
| 插件目录三层读 + 读插件/校验/载代码 | blueprint-host/src/插件目录.js:79-160 |
| 底座们 + 底座做法们/载代码 | 插件目录.js:14；底座.js:9/:25 |
| 钩子运行时执行 | 钩子.js:80/:85/:103 |
| 框架块 = 插件折成（非底座） | 框架.js:257 |
| 节点插件全量跑 hooks | 节点插件.js:284-288 |
| tactic 分段开场 | selector.js:38 |
| 已装 9 插件 | @wbohui123/blueprint/plugins/*（实测全在） |
| viewer 走 studio 后端 | viewer.html:1035-1058 |
