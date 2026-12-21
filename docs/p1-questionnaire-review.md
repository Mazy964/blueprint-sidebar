# P1·Q 问卷模块 code review（viewer-questionnaire.js）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p1/questionnaire（基线 408f247，commit 5134c70）。
- 对象：`assets/viewer-questionnaire.js`（534 行，唯一交付物）+ 对照 `docs/p1-questionnaire-design.md`、上游 `问答链.js`/`借来的/问答.js`/`studio index.js`。

## 总判：PASS（可合）

无 blocker / 高 / 中。契约逐字段对上、架构红线零越界、XSS 零命中、边界全部覆盖。仅 2 条 LOW（见末），不阻塞合并。

## 1. 契约对照（帧形状 + respond）

| 项 | 实现 | 上游证据 | 判定 |
|---|---|---|---|
| ask 帧入表 | viewer-questionnaire.js:80-87 `blueprint.ask`→`待答.set(rpcId)`；补发去重 `f.补发===true && 待答.has(id) → return`（:83） | 问答链.js:41 问题帧 / :37-39 审批帧 / :89 补发标记 | ✅ |
| ask_done 收尾 | :89 `收尾(rpcId, outcome)`→删表/清在飞/画角标/关卡或刷列表 | 问答链.js:77-79 `{type,kind,session,rpcId,outcome,answer?}` | ✅ |
| ask_seen | :90-96 按 `f.rpcIds` 逐条 `fr.seen=true` | 问答链.js:20 `{session,rpcIds}` | ✅ |
| hello 重建 | :79 `blueprint.hello`→`同步重置()`（清待答/在飞） | index.js:5077 连接首帧 + :5083-5084 全量补发 | ✅ |
| respond 答问卷 | :427 `value:{answer:{answers:[{id,selected,custom?}]}}`，answers 数=questions 数（:418-426 逐题） | 问答.js:34 `value.answers.length===questions.length`；:37-41 id/selected/custom 校验 | ✅ |
| respond 撤 | :451 `{method:'respond',rpcId,cancel:true}` 仅 question（:447 approval 拦） | index.js:4280-4283 cancel 分支 / :4281 approval 拒撤 | ✅ |
| respond 批准 | :414 `value:{outcome:allowed-once|rejected}` | index.js:4286-4290 | ✅ |
| attention.seen | :154 `{method:'attention.seen',payload:{sessionId,rpcIds}}` 按 session 分组、失败静默 | index.js:4243-4248 | ✅ |
| 失败三分支 | :432-437 not-pending→`收尾(id,'过期',true)`+warn 原文；bad-response/持久→error 原文卡保留（F6） | index.js:4275 not-pending / :4288/:4293 bad-response / :4267 持久 | ✅ |
| 空 selected 合法 | :422 `selected:草.selected.slice()` 空数组照发 | 问答.js:41（不选只填 custom 合法） | ✅ |
| 自填 custom | :423-424 trim 后非空才带 | 问答.js:41 custom 必须 string | ✅ |
| 长题折叠 | :264-278 照 问题恢复.js:12-16（plan-review 不折、有 header 且>100 字折） | 问题恢复.js:12-16 | ✅ |

## 2. 架构红线

- **零新 EventSource**：帧入口唯一 `window.addEventListener('bpv-frame', …)`（:75），复用 v33 viewer SSE 派发，未自开。✅
- **零定时器/零 Observer**：grep `setTimeout|setInterval|MutationObserver|requestAnimationFrame` 全文件仅注释行 24 命中（字面声明），无实际调用。✅
- **纯增量文件**：`git diff master...p1/questionnaire --stat` 仅 +`assets/viewer-questionnaire.js` +`docs/p1-questionnaire-design.md`；viewer.html/index.js/client.js 零改动。✅
- **幂等守卫**：`if (window.BpvQuestionnaire) return`（:31）；样式 id 守卫（:469）。✅

## 3. XSS

- 全文 `textContent`/`createTextNode`（:179/:214/:217/:226/:235/:301/:306/:335/:339/:362 等），无 `innerHTML`/`insertAdjacentHTML`（grep 零命中）。样式注入走 `tag.textContent`（:472），非 HTML。节点名/题文/选项/自填均来自服务端或用户，全部走 textContent。✅

## 4. 边界

| 项 | 实现 | 判定 |
|---|---|---|
| 过期 rpcId | `果.code==='not-pending'` → `收尾(静默)` 删表清在飞 + warn 原文（:432-434 / :455-457） | ✅ |
| 重复提交 | `在飞` Map + 按钮 disabled + `在飞.has` 早退（:408/:446）；成功后保持在飞直到 ask_done（:440 注释） | ✅ |
| 空问题 | `Array.isArray(f.questions)?…:[]` 处处兜底；空题显示「没有题目内容——提交空答卷即收尾」（:324-327） | ✅ |
| 空 selected | radio/checkbox 未选 → selected=[] → 合法提交（问答.js:41） | ✅ |
| approval 无撤 | 双保险：UI 不给撤钮 + `撤回` 内 :447 拦 approval | ✅ |
| 项目外会话 | `名Of`→`节点显示(session)` 找不到 → 会话尾号（:65）；respond 全局按 rpcId 照常可答 | ✅ |
| 卡片生命周期 | dialog close 事件→`关卡()`（:200）；`开卡` 防重复开（:192）；showModal try/catch（:202） | ✅ |
| 失败不丢 | respond 失败 message 原文落 status，卡保留可改可重试（:436/:459） | ✅ |

## 5. LOW（不阻塞）

| # | 位置 | 说明 |
|---|---|---|
| LOW-1 | viewer-questionnaire.js:31 | 设计 §3 声明的「容错门：无 window/document 静默退出」未落——幂等检查 `if (window.BpvQuestionnaire)` 在无 window 环境会 ReferenceError。浏览器恒有 window，无实际影响（vm 冒烟须注 window mock，实测已过 22/22）。 |
| LOW-2 | viewer-questionnaire.js:65 | 设计 §2.2「项目外 → 短会话号 +『（当前项目外）』」——代码 `名Of` 只给 `会话 + 8 位尾号`，缺「（当前项目外）」后缀（纯文案，不影响可答）。 |

附注（非缺陷）：设计 §3「顶层单 try/catch」改为每函数各自 try/catch，粒度更细、单个函数异常不拖垮整模块，属正向偏差。

## 6. 验证证据

- `node --check assets/viewer-questionnaire.js` → exit 0。
- 禁型 grep：`setTimeout|setInterval|EventSource|MutationObserver|innerHTML|insertAdjacentHTML|document.write|eval(|new Function|requestAnimationFrame` → 仅注释行命中，零实际调用。
- diff 范围：仅新增 2 文件，无既有文件改动。
