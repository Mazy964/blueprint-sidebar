# P1·Q 问题问卷（pending-interaction）viewer 模块设计（p1-questionnaire-design）

- 日期：2026-12-21；设计人：reviewer（t24）；分支 p1/questionnaire（基线 408f247=v33 预备，bpv-frame 派发 + BpvHost 已就位）
- 上游参照：layout 问题恢复.js / 问题材料.js；studio 问答链.js / 借来的/问答.js / index.js（行号全实证于本机 @wbohui123 编译产物）
- 前置档：blueprint-feature-parity.md:24/:79/:94（问题问卷=P0 缺口 #1，介入的魂）、blueprint-parity-modules.md:10（Q 模块计划：无需改 index.js）

## 0. 结论与 v1 最小闭环

**v1 闭环 = 收帧 → 角标 → 答题 → respond → 收尾**：节点用 ask_user_question 提问 → studio 推 blueprint.ask 帧（v33 viewer 的 SSE 已把它原样派发成 bpv-frame 事件）→ 模块在 viewer 右下挂『N 件待答』角标（不遮砖、可忽略）→ 点开问卷卡（题文+单选/多选+自填）→ POST /studio/api/rpc respond 提交/撤 → ask_done 帧到 → 卡与角标收掉。**零新端点、零 EventSource、零 index.js 改动**——纯 assets/viewer-questionnaire.js 一个新文件 + v33 已备的挂载点。

| 范围 | v1 做 | v1 不做（留 P2） |
|---|---|---|
| 题型 | 单选（radio）/多选（checkbox）/自填（custom 文本）；多题分页（一帧 N 题逐题作答、一次提交） | 材料链接（问题材料.js 的提取/匹配/预览整链）；方案审核专属卡（intent.kind=plan-review 照普通题渲染，选项照常可答——诚实降级）；草稿持久化；桌面通知/响铃；多语言 |
| 类型 | question（完整）+ approval（罕见路径：准一次/不准两钮，无撤） | — |
| 状态 | 角标+卡+提交/撤+过期清理+重连补发去重+已读上报 | 回话提醒（另一族帧）；收件箱联动 |

## 1. 帧形状与 respond 契约（全部行号实证）

### 1.1 blueprint.ask（问答链.js:35-41）

```json
// kind=question（节点用 ask_user_question 提问，questions 原样透传）
{ "type": "blueprint.ask", "kind": "question", "rpcId": "studio-ask-<uuid>", "session": "<节点会话号>", "questions": [ /* 见 1.2 */ ] }
// kind=approval（dsh 权限审批升级时才有；新版 dsh 默认全权限、很少触发）
{ "type": "blueprint.ask", "kind": "approval", "rpcId": "...", "session": "...", "approvalId": "<=rpcId>",
  "toolName": "<工具名>", "callId?": "...", "reason?": "..." }
```

### 1.2 questions[i] 字段（实证于 问题恢复.js:5-15 + 问答.js:38-42 的校验面）

| 字段 | 形状 | 渲染语义 |
|---|---|---|
| id | string | 题号（answers 必须逐题对应，问答.js:38） |
| question | string | 题文正文（可长；超 100 字且有 header 时官方折叠——见行内说明） |
| header? | string | 短标题（官方：长题把 header 当题文、原文并入 detail，问题恢复.js:12-16；v1 照抄该折叠规则） |
| detail? | string | 附加说明（拼进正文尾部） |
| options? | [{label, …}] | 选项；answer.selected 存的是 label 字符串（问答.js:40） |
| multiSelect? | boolean | true=多选；false/缺省=单选且 selected 不多于 1（问答.js:41） |
| intent? | {kind, approve?} | 官方 plan-review 特判用；v1 不特判（照普通题答） |

- **未识别字段透传不渲染**（dsh user-questions 上游可加字段；渲染认识的、忽略不认识的——校验只认上表字段，多余字段无害）。
- **answer（提交体）**：{answers:[{id, selected:[label…], custom?文本}]}——selected 必须全部在 options labels 里、无重复、单选不多于 1；custom 是自填文本（校验允许 selected 与 custom 并存，问答.js:41-42）；**answers 数量必须等于 questions 数量**（逐题作答，缺一不可，问答.js:34）；selected 允许空数组（不选只填 custom 合法）。
- **allowOther 字段在 Blueprint 层不存在**（全包 grep 0 命中）——自填能力以 answers.custom 落地（校验恒允许），UI 常显自填框即覆盖。

### 1.3 blueprint.ask_done（问答链.js:77-79；index.js:5051-5052）

```json
{ "type": "blueprint.ask_done", "kind": "...", "session": "...", "rpcId": "...", "outcome": "answered|cancelled|...", "answer?": { } }
```

### 1.4 其它相关帧

| 帧 | 形状 | 来源 |
|---|---|---|
| blueprint.ask_seen | {type, session, rpcIds:[…]} | 已读上报回执，问答链.js:20 |
| blueprint.hello | {type: blueprint.hello} | SSE 连接首帧（index.js:5077）——重连重同步边界（见 §4） |
| 补发标记 | 任意 ask 帧 + 补发:true | 提问轮被停时重发（问答链.js:89）；SSE 每次连接把全部 pending 补一遍（index.js:5083-5084）；studio 启动也从 系统文档/待回答.json 恢复并广播（index.js:5023-5040）——持久问题跨重启照常到达 |

### 1.5 respond 契约（index.js:4253-4298）

```http
POST /studio/api/rpc
Content-Type: application/json

// 答问卷（question，live 或持久都走这条）
{ "method": "respond", "rpcId": "<rpcId>", "value": { "answer": { "answers": [ { "id": "q1", "selected": ["面条"], "custom": "别放香菜" } ] } } }
// → 200 { "ok": true, "value": { "accepted": true } }
// 撤（仅 question；approval 撤不了）
{ "method": "respond", "rpcId": "<rpcId>", "cancel": true }
// 批准（仅 approval）
{ "method": "respond", "rpcId": "<rpcId>", "value": { "outcome": "allowed-once" } }
```

| 失败形状 | code/message | 处理 |
|---|---|---|
| 已处理过 | not-pending /『这条问题已经处理过了』 | 从待答表移除+状态栏中性提示（不是错误） |
| 形状不对 | bad-response /『缺 answer.answers』『批准只收 allowed-once／rejected…』『请回答对应的问题』『回答包含无效选项』 | message 原文落状态栏（error） |
| 持久问题已有答案 | 『已有待送达的回答，请重试原回答』／撤回时『回答已保存，等待送达，不能撤回』 | message 原文；卡保留 |

另：POST /studio/api/rpc {method: attention.seen, payload:{sessionId, rpcIds:[…]}}（index.js:4243-4248）→ 标已读（只消提醒，问题与答复口保留，问答链.js:5）→ 回 ask_seen 帧。respond 与 attention.seen 均 200+{ok:false} 语义——**先判 data.ok**（B3/B4 同构）。

## 2. UI 设计

### 2.1 角标（docked pill）

- 右下角 fixed 定位（position:fixed; right:14px; bottom:14px; z-index:90——低于 dialog 层级）：『N 件待答』（.bpv-pill data-tone=warn 词汇 + 计数），无待答时**整元素不渲染**（页面零足迹）。
- 不遮砖操作：右下 14px 边角、单行小尺寸；不挂在 #stage 变换层（fixed 与相机无关）。可点击开卡。
- 多帧（多个 rpcId）计总数；点开进入列表。

### 2.2 问卷卡（dialog，.bpv-dialog + .bpv-card 既有词汇）

```
┌ 问卷（N 件待答）                                    × ┐
│ [列表态] N1「晚饭规划」 · 题头预览… · (等你回答)      │  ← 每帧一行；点行进答题态
│ [答题态] N1「晚饭规划」  第 1/3 题                    │
│   题文（pre-wrap，超长滚动；header 折叠规则照官方）    │
│   ○ 面条   ○ 米饭   （multiSelect 时 □）             │
│   [自填（可选）……]                                   │
│   ◀ 上一题   下一题 ▶                                │
│                        [不答了(撤)] [提交回答]         │
└───────────────────────────────────────────────────────┘
```

- **一帧多题 = 分页**：逐题作答（草稿存内存态），提交一次性发全 N 题（校验要求逐题对应，§1.2）；页脚常显第 x/N 题；未答完也可翻页，空 selected 合法，提交失败按 message 原文回显。
- 单选=原生 radio（name=rpcId+题id）、多选=checkbox、自填=text input（带 label）——**原生表单控件给 UIA 盲验留文档树文本与可点击语义**。
- approval 帧：列表行 kind pill『审批』；答题态=题头『权限审批』+ toolName + reason 正文 + 两钮（准一次/不准），**无撤钮**（服务端拒撤，index.js:4281）。
- 节点识别：BpvHost.getTree() 按 n.会话 === frame.session 找节点 → 行首 N1「名字」；找不到（项目外/树未载）→ 短会话号+『（当前项目外）』，**照常可答**（respond 全局按 rpcId，不挑项目）。
- 材料链接 v1 **不做**（题文里的路径按纯文本显示——问题材料.js 的提取/匹配链是 P2 整链任务）。

## 3. 模块契约（assets/viewer-questionnaire.js）

```js
(function () {
  'use strict';
  if (window.BpvQuestionnaire) return; /* 幂等：重复加载只认第一份 */
  // 容错门：无 window/document 静默退出；顶层单 try/catch（照 viewer-ops2.js 纪律）
  var 待答 = new Map(); /* rpcId → frame（含 seen 标记） */
  window.addEventListener('bpv-frame', function (e) { /* 唯一帧入口，绝不自开 EventSource */
    var f = e && e.detail; if (!f) return;
    if (f.type === 'blueprint.hello') { 同步重置(); return; }
    if (f.type === 'blueprint.ask' && f.rpcId) { if (!(f.补发 && 待答.has(f.rpcId))) 待答.set(f.rpcId, f); 画角标(); }
    else if (f.type === 'blueprint.ask_done' && f.rpcId) { 收尾(f); }
    else if (f.type === 'blueprint.ask_seen' && Array.isArray(f.rpcIds)) { f.rpcIds.forEach(标已读); }
  });
  // 提交/已读：自有 fetch（绝对路径+credentials，B3/B4 同构判定）；BpvHost.status 落状态栏
  // 命名空间：window.BpvQuestionnaire = { 版本, count, open, close } —— 最小公共面
})();
```

| 依赖 | 用法 | 证据 |
|---|---|---|
| 帧入口 | window.addEventListener bpv-frame（e.detail=帧）——v33 viewer SSE onmessage 对每帧先派发再自行分流 | viewer.html:617-620 |
| 宿主接口 | window.BpvHost={getTree,getProject,平台操作,loadTree,status}——节点命名（getTree）与状态栏（status）；respond 不是平台动作，模块自有 fetch 直发 /studio/api/rpc | viewer.html:1714-1717 |
| 挂载点 | v33 head 已有 defer src=/blueprint-view/assets/viewer-questionnaire.js（onerror 静默） | viewer.html:104 |
| 伺服 | index.js v23 的 /blueprint-view/assets/ 通用静态路由已覆盖——无需改 index.js | parity-modules.md:10 |
| 样式 | 自注入 style tag（id 守卫）+ .bpv-q-* 布局件；配色/圆角/阴影全用既有 --at-*/--dsw-alias-* 令牌（带回退） | viewer-ops2.js 同款纪律 |

资源红线：**零定时器/零 EventSource/零 MutationObserver**；dialog 瞬态监听（Esc/外点）关闭即移除；角标单元素。

## 4. 状态机与边界

| 态 | 行为 |
|---|---|
| 无问题 | 角标不渲染；模块除一个 bpv-frame 监听外零足迹 |
| 收 ask | 待答.set(rpcId)；角标+计数；dialog 开着且在列表态则刷新列表。补发帧按 rpcId 去重（同 id 不重复入表） |
| 打开答题卡 | 调 attention.seen（payload {sessionId, rpcIds}）标已读——查看只消提醒、问题照答（问答链.js:5）；失败静默 |
| 提交 | 每 rpcId 在飞守卫（按钮禁用防双发）；成功（accepted）→ **等 ask_done 收尾，不本地先删**（防假成功）；失败按 §1.5 表分流 |
| 撤 | 仅 question；成功等 ask_done(outcome=cancelled) 收尾 |
| 收 ask_done | 待答.delete(rpcId)；正答这题则该行收起+状态栏 success（已回答/已撤回）；角标计数减一，归零隐藏 |
| 过期（respond 回 not-pending） | 同收尾路径+中性提示『这条问题已经处理过了』（晚到/别处已答——不是错误） |
| 断线重连 | SSE 重连 → 服务端先发 hello 再补发全部 pending（index.js:5077/:5083-5084）→ **hello 时清空待答表重建**（丢掉服务端已不认的陈旧项）→ 补发帧重新入表 |
| 持久问题 | studio 重启从 系统文档/待回答.json 恢复并广播（index.js:5023-5040）→ 与普通 ask 同路径；已存答案的持久问题 respond 走送达分支（index.js:4259-4273），模块无感知 |
| approval | 两钮提交；撤钮不渲染（服务端明拒，index.js:4281）；罕见路径（新版 dsh 默认全权限；自动批准恒 null（旧功能桩.js:11）→ 有审批就成帧） |
| 项目外会话 | 照常入表照常可答（respond 全局）；节点名 best-effort |

## 5. 验收判据（预注册冻结）与盲验姿势

**判据（跑前冻结，跑后不得改口径）**：

| # | 判据 | PASS 线 |
|---|---|---|
| A1 | 无问题零足迹 | 待答=0 时 DOM 无 .bpv-q-* 元素（角标不渲染） |
| A2 | 端到端答题 | 对节点说让它提问 → 角标出现计数=1 → 点开 → 题文/选项渲染 → 选一项 → 提交 → Network 见 respond POST（200 accepted）→ ask_done 后卡收、角标隐、状态栏 success |
| A3 | 多选+自填 | multiSelect 题勾两项+自填文本 → 提交被接受（服务端 200 accepted） |
| A4 | 撤 | 点不答了 → respond {cancel:true} → ask_done(outcome=cancelled) → 收尾 |
| A5 | 过期 | 同一 rpcId 二次提交 → not-pending 文案落状态栏且该卡移除（中性） |
| A6 | 重连补发 | 关标签重开（或断 SSE 30s）→ hello 后补发帧到 → 角标恢复、无重复行 |
| A7 | 不遮砖 | 角标在场时点选/启停/标记砖照常（fixed 角标不拦截 #stage 事件） |

**盲验姿势（UIA 文档树）**：

1. 触发：对节点说 输入『用 ask_user_question 工具问我：晚饭吃什么？选项 面条/米饭，允许多选』→ 节点调用工具 → ask 帧（E2E 真链路，无需 mock）。
2. UIA 断言（DSH webview 文档树）：角标文本『1 件待答』可 Invoke；dialog 打开后 Name/文本含题文与选项 label；radio/checkbox 为原生控件（可 Toggle/Select）；提交回答/不答了 可 Invoke；状态栏文本含 已回答/已撤/已经处理过。
3. Network 判据：respond POST 载荷逐字段=§1.5（rpcId/value.answer.answers[].id+selected）；ask_done 到达后 DOM 收尾（A2）。
4. 反例探针：提交后再提交（A5）；断连重连（A6）。

## 6. 落地清单与留档

| 项 | 内容 |
|---|---|
| 新文件 | assets/viewer-questionnaire.js（唯一交付物；挂载点/伺服/宿主接口 v33 全备） |
| 不改 | viewer.html / index.js / client.js / 现有模块（Q 模块纯增量） |
| 自验 | node --check；vm 冒烟（帧入表/去重/收尾/respond 载荷逐字段/attention.seen 形状）；UIA 盲验按 §5 |
| P2 留档 | 材料链接（问题材料.js 整链参考）；plan-review 专属卡；草稿跨刷新；桌面通知；回话提醒联动；英文表 |

## 7. 设计边界声明

- 本设计取证为**纯源码对照**（问答链.js/问答.js/问题恢复.js/问题材料.js/index.js 五处逐行），未发任何请求；question 字段表以校验面+官方渲染面为准，dsh 上游新字段按渲染认识的、忽略不认识的 降级。
- 判据已预注册冻结（§5）；跑出的不符数据如实记 findings，不反向改判据。