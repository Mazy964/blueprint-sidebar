# P5·U 外部 run 页（codex / claude-code 只读）设计 — docs/p6-extrun-design.md

- 日期 2026-12-22；设计人 writer-ds3（t95，attempt 1）；分支 `p6/extrun`（worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p6-extrun`），基线 master `b6a5143`（v37）。
- 依据：`docs/blueprint-parity-modules-w5.md:10`（U 外部 run 页 → `assets/viewer-extrun.js`）、`docs/blueprint-feature-parity.md:25`（外部 run 页 上游有 / 我们 ✗）。
- 取证对象：本机 `@wbohui123` 2.0.10（npm latest；`blueprint-layout` / `blueprint-studio`）、GitHub main `7db2fb2`（tag v2.0.8，2026-12-15；npm 2.0.10 更新）。行号除注明的都是本机 2.0.10。
- 范围：**只写本文档**；写任务只新增 `assets/viewer-extrun.js`（v37 挂载点 `viewer.html:121` 已备，defer，404 静默），**零共享改动**。

## 0. 结论摘要（TL;DR）

1. **`/studio/api/external-run` 存在（源码实证）**：blueprint-studio 默认挂载 `/studio`（`index.js:109`）的 prefix 路由里 `if (rel === '/api/external-run') return manageExternalRun(req, res, url)`（`index.js:5280`），handler = `外部run视图HTTP`（`外部run视图.js:73-89`）。**只 GET**（POST 回 405 `{ok:false,message:'只能读'}`，:75）。参数：`项目=<项目文件夹的绝对路径>` **或** `session=<项目里任一会话>`（认项目方式二选一；`index.js:4451-4462`），**必须 `id=<节点编号>`**（:78）；**`视图=工作`** 得只读阅读面（:80-83）。响应一律 **HTTP 200**：成功 `{ok:true,value}`，失败 `{ok:false,message}`（:86）→ 必须看 `data.ok`。
2. **从 shell 外探不能拿到 200**：本机 DSH web（`127.0.0.1:60145`，实测时在听）对 `/studio/api/external-run?...`、`/studio/api/platform?...`、**不存在的路径** `/studio/api/no-such-endpoint-xyz`、静态 `/blueprint-view/assets/viewer-extrun.js` 一律 401 `unauthorized`（12 字节）——**统一鉴权先于路由/静态，401 不能用来判「路由有没有」**；真实 200 留部署后 in-viewer 盲验（`2`）。
3. **当前项目没有外部节点**：只读 `系统文档/信息.db`：节点 6 行 = 普通×5（N0–N4）+ 专家×1（N5），`外部` 列全 null；`系统文档/外部run` 目录不存在。→ v1 的**当前可见形态 = 顶栏入口 + 空态**；有数据的展示面主要靠 vm 夹具/冒烟（`4 U3–U5、`5）。
4. **上游现实与 README 有差（必须如实说）**：本机 2.0.10 **与 GitHub main** 的 `外部run页.js` / `外部run页数据.js` **仍是旧「对话流」页** `BlueprintCodexChat`（`外部run页.js:1` 注释「原来的『任务与执行记录』页 11-26 撤了」；:2-7 转 `BlueprintCodexChat`；:11 说「底下一个输入框…每 2 秒/5 秒重读」；:639 是 `BlueprintExternalComposer`；:163 只是拿 `视图=工作` 当运行概况）。README:17 描述的「**只读的任务与执行记录 / 3s·10s 刷新 / 底部向…补充要求**」在本机 2.0.10 与 GitHub main 源码里**没有实现**（关键词 `任务摘要|交回结果|补充要求|执行过程` 全库只命中 README 与 1 条 i18n）；`外部run页.test.js` 测的也是旧对话页。**数据面已经为只读页备好**（`视图=工作` 精简 + 字段），所以本设计 = **照任务书 / README 的规格 + 现成 工作 视图数据面自建**，不抄旧对话 UI、不改 API。
5. **v1**：纯新增 `assets/viewer-extrun.js`（`window.BpvExtRun` v1）。**入口=顶栏钮** `#bpv-extrun-entry`「外部 run」（插在 `#status` 前；无项目 warn）。点击开 `dialog#bpv-extrun-dialog.bpv-dialog`：
   - **无外部节点 → 空态卡**（说明当前项目没有外部节点（Codex / Claude Code）、本页只读、不建节点；不发 external-run 请求）。
   - **有外部节点 → `select#bpv-extrun-node`（号 名字 列表）+ 五块只读展示**：状态条 / 任务摘要 / 交回结果 / 实时产物 / 执行过程（+ 旧轮次 `<details>` 摘要）；底部 `#bpv-extrun-supplement`「向 {母节点.号} 补充要求」**只导航**（`BpvNav.openSession(母节点.会话)` + 关框），不发送任何话。
6. **刷新**：只在对话框打开时跑一条 `setTimeout` 链（**不是 `setInterval`/常驻**）：在跑/收尾 → 3s，其余 → 10s；`bpv-frame`（同源 SSE，viewer.html:642）与手动「刷新」也可触发（在途合并，不叠请求）；关框/切项目/卸载即 `clearTimeout` + 序号作废（用完即还）。不另开 EventSource；不写 localStorage。
7. **只读红线**：唯一网络 = 同源 `GET /studio/api/external-run?项目=…&id=…&视图=工作`（`credentials:'same-origin', cache:'no-store'`）；**不调 `BpvHost.平台操作`、不发 POST、不写树/DB**；渲染一律 `textContent`/DOM 创建（无 innerHTML）；不展示 `输入`（视图=工作 已剥掉 prompt/schema/系统补）。

## 1. 上游取证

### 1.1 README:17 的只读页规格（本机 2.0.10；GitHub main README 同文）

> `外部run页.js`、`外部run页.css`、`外部run页数据.js`：Codex／Claude Code 的 run「对话」页改为只读的任务与执行记录。先看状态、任务摘要与交回结果，再看实时产物和执行过程；Agent 说明保留 Markdown 全文，连续命令及文件操作折叠，命令输出按需展开，旧轮次与模型／额度收进详情。启动时另存任务名和目标快照…系统 prompt、schema、系统补文不进入阅读面。读取 `/studio/api/external-run?视图=工作`，开着时每 3 秒更新，交回后每 10 秒更新；切节点或离开页签取消旧读取。…底部「向…补充要求」只导航到派出节点，外部执行中不能直接追加消息。

（README:18-19 还写「实时产物从节点自己的 Git 工作目录…含已提交/未提交/新文件、图片缩略图、网页视频音频预览」——**这也比当前源码超前**：2.0.10 `外部run产物.js:2` 注释「新结构…照它这一次的过程记录里报的改文件那几步列」，只给 名字/位置/类型/字节/修改于/已删除（:43-76）。我们按**当前 API 实际字段**设计。）

### 1.2 源码现状：旧的「对话流」页（2.0.10 = GitHub main 的同一文件）

- `外部run页.js:1`：`// …原来的「任务与执行记录」页 11-26 撤了。`
- `:2-7`：`BlueprintExternalRun({node})` 直接 `return h(BlueprintCodexChat, …)`；不选节点给「未选中节点」。
- `:11` 注释：`…底下一个输入框，随时能发（走 对节点说：没在做就开一轮，在做就插进这一轮）。在做时每 2 秒重读，不在做 5 秒。`
- `:125` `BlueprintCodexChat`：拉 `平台({动作:'Codex对话', 编号})`（:162，**POST**）＋ `fetch('/studio/api/external-run?...&视图=工作')`（:163，只取 `在跑` 概况）＋ `GET /studio/api/materials?...view=live`（:165）；周期是 `setTimeout(… 在跑 ? 550/2000 : 5000)`（:176 附近）。
- `:639` `BlueprintExternalComposer`：底下输入框 `向` 外部节点发 `动作:'对节点说'`（:732）→ **不是只读页**。
- `外部run页数据.js` 整份 658 字节，只有 `时长文(ms)`（:5-10：≥1h → `{h} 小时 {m} 分`；≥1min → `{m} 分 {s} 秒`；否则 `{s} 秒`）。没有其它只读页文案。
- `外部run页.test.js` 测 `外部家Of / Codex条文件 / 时长文` 等旧对话页函数（:17-36…），无「任务摘要/交回结果」测试。
- **结论**：不存在可直接抄的只读页实现；但下面 `1.3` 的数据面（`视图=工作`）正是为它准备的。

### 1.3 数据面契约：`GET /studio/api/external-run`（`外部run视图.js`）

```js
// 外部run视图.js:1-3 头注
/** 外部节点（类型是 codex／claude-code，交给它们的程序跑）的 Chat：历次实际启动输入与执行过程，只读。
 * GET /studio/api/external-run?项目=<项目文件夹>|session=<项目里任一会话>&id=<节点编号> */
```

**handler（`:73-89`）**

| 步骤 | 行为 | 行 |
|---|---|---|
| 方法 | `req.method !== 'GET'` → `json(res, 405, {ok:false,message:'只能读'})` | 75 |
| 认项目 | `项目根Of({ 项目: url.searchParams.get('项目'), session: url.searchParams.get('session') })`；`认项目`：`项目`=完整绝对路径且 `系统文档/信息.db` 存在 → resolve；否则用 `session` 在项目文件夹里找 | 77；index.js:4451-4462 |
| 节点 | `外部run过程(根, url.searchParams.get('id'))` → `节点Of(库, String(id))`；`外部执行者Of(节)` 没结果 → throw Error(「{id} 不是 Codex／Claude Code 节点」) | 78；:40-41 |
| 裁剪 | `视图=工作` → `历次` 每项去掉 `输入/正文步骤/步骤`，改成 `步骤: 正文步骤`；顶层 `步骤` 取当前那次 `正文步骤`；`交回` 只留 `{结论,正文}`（丢 `系统补`） | 80-83 |
| 回包 | 成功 `json(res, 200, {ok:true, value:result})`；catch → `json(res, 200, {ok:false, message:String(err.message)})` | 84 / 86 |

→ **拿 N0（普通节点）硬调会得到 HTTP 200 `{ok:false,message:'N0 不是 Codex／Claude Code 节点'}`**（源码推导；见 `2`）。**必须 `id`**（不传 → `String(null)` → 报不是外部节点）；**`视图=工作` 必须带**（否则返回 raw，含 `输入.prompt` / `系统补` 等不给阅读面看的东西）。

### 1.4 `value` 字段（`外部run过程` :53-69，`视图=工作` 后）

| 字段 | 形状 | 说明（我们怎么用） |
|---|---|---|
| `号` `名字` | string | 节点号/名字 —— 标题；`id` 用 `号`（=编号） |
| `执行者` `短名` | string | Codex / Claude Code / 短名 |
| `model` `effort` | string | 模型/强度 → 详情行 |
| `次` | number | e.attempt（第几次） |
| `状态` | '开工' / '完成' / '待做' | `三档(在跑, e)`（:14）→ 状态徽章；`在跑` bool / `收尾` bool 另标 |
| `state` `result` | string | 原始 e.state / e.result（v1 可不显示） |
| `startedAt` `endedAt` | string | ISO；`用时` = number 或 null（ms，`:62`）|
| `任务` | `{名字, 目标}` | 名字=节.名字，目标=节.描述（:61）→ 任务摘要 |
| `交回` | `null` 或 `{结论,正文}`（工作视图） | `交了`（不在跑 且 state done）才有；`结论` 已含「已交回·达成/未达成/已交回」（:64） |
| `实时产物` | `{可用:boolean, 文件们:[{名字,位置,类型,字节,修改于, 已删除?}]}` | `外部run产物.js:43-76` → 实时产物块 |
| `步骤` | array（当前次 `正文步骤`） | 见 `1.5` |
| `历次` | array（工作视图每项 `{次,执行者,model,effort,任务,步骤}`） | 旧轮次折叠（v1 只列摘要/步数） |
| `母节点` | `null` 或 `{号,名字,会话,文档}` | 底部「向…补充要求」导航用 `会话`（:68） |
| `原因` `停因` `问题` | string | v1 只把 `原因/停因` 在状态条下非空则显示；`问题` 不做 |
| `额度` `已验证` `未验证` `交付异常` `选模型` `项目模型` | — | v1 不显示（`5` 列缺） |

### 1.5 `步骤` / 实时产物 子形状

`过程.js:17-75` `过程步骤(行们, {开始,空间,完整})` 输出（`完整=true` 即 `正文步骤`，`视图=工作` 用这份）：

- `{ t: number|null, 类: '说'|'命令'|'改文件'|'出错'|'停', 文: string, 码?: number|string|null, 在跑?: boolean, 中断?: boolean, 输出?: string }`（:20 注释 + :28/:42-46/:56-70）。
- `文`：`完整` 时是全文（`:26` `完整 ? String(v).trim() : 一行(v,200)`）; 命令 `码`=exit_code，`在跑`=true 的标运行中；结束 `中断`=true（:33）；`输出` 只在 `完整` 且非空时给（:46/:67）。`改文件` `文` 用「、」连接。
- `实时产物`：`{可用:boolean, 文件们:[{名字,位置,类型,字节,修改于:number, 已删除?:true}]}`（`外部run产物.js:56/:68-75`）。`可用` false → 就显示「实时产物暂不可读取」；`已删除` 的仍列出并打标。
- 文件列表/步骤都可能很长：v1 用滚动容器 + 文本，不截断数据。

### 1.6 上游的刷新/导航口径（README）

- 开着（`在跑`）→ 每 **3s**；交回后 → 每 **10s**；切节点/离开页签取消旧读取。
- 底部「向…补充要求」：**只导航**到派出节点，不能直接追加消息（外部执行中也不能）。
  `母节点.会话` 就是派出节点（上一层）的 DSH 会话 → 我们 `BpvNav.openSession(会话)`（viewer-nav.js:105-112）只请宿主切主视图会话（同 viewer 的 `选节点` 一样发 `open-session`，不是 `对节点说`）。

## 2. API 可达性（2026-12-22 00:5x 只读探针）

### 2.1 源码：路由在

- `blueprint-studio/src/index.js:109` `export const 默认挂载 = '/studio'`；`:2636` mount = cfg.mount || 默认挂载；`:5268-5273` `ctx.webServer.register({ kind:'prefix', path: mount, handler: … })`；`:5280` `if (rel === '/api/external-run') return manageExternalRun(req, res, url)`；`:5209` `const manageExternalRun = 外部run视图HTTP(json, { 项目根Of: 认项目 })`。
- → 同源 URL = `/studio/api/external-run`（viewer 的 `fetch('/studio/api/platform')` 同前缀、同 `credentials:'same-origin'`；那一路已在既有运行验证里实跑 200，说明这个 studio 前缀挂载与鉴权在 iframe 内成立）。
- `外部run视图.js:73-89` handler 的入参与返回见 `1.3`。

### 2.2 本机 HTTP 外探（从 shell，无 cookie）：全是 401

对 `http://127.0.0.1:60145`（当时在听的 DSH web；PID 39264）用 `Invoke-WebRequest -SkipHttpErrorCheck`：

| URL | 实测 |
|---|---|
| `/studio/api/external-run?项目=<测试项目(编码)>&id=N0&视图=工作` | **401** `unauthorized`（12 字节） |
| `/studio/api/platform?项目=<测试项目(编码)>` | 401 `unauthorized` |
| `/studio/api/external-run`（无参数） | 401 `unauthorized` |
| `/studio/api/no-such-endpoint-xyz`（**负对照**） | 401 `unauthorized` |
| `/blueprint-view/assets/viewer-extrun.js`（静态） | 401 `unauthorized` |

→ **DSH 统一鉴权先于路由/静态**：401 对「存在/不存在」一样 → **不能据此说路由没有**；也不构成 200 的实证。**接口存在性靠 `2.1` 源码；真实 200 必须在 in-viewer（有 cookie 的同源 fetch）盲验签**（`5`）。

> 取证边界：另试 `node -e "import('<profile>/blueprint-studio/src/外部run视图.js')"` 直接调 `外部run过程`→ 在 `blueprint-defaults/src/会话事件.js` 解析不到 `@deepseek-ai/dsh-llm`（DSH 宿主包不在 profile node_modules 的普通 node 解析路径；属于宿主注入口）。**没跑成，不作为 API 结论**；也不往 profile 里塞文件。

### 2.3 当前项目现场（只读 sqlite + 文件系统）

- `系统文档/信息.db` `DatabaseSync(readOnly)`：`节点` 6 行 → N0/N1/N2/N3/N4 `类型='普通'`，N5 `类型='专家'`；**`外部` 列 6 行全 null**。
- `系统文档/外部run` 目录**不存在**；`系统文档` 只有 信息.db/项目名称.json/工作时间.json/装配.json。
- 既有运行验（`p2-wave2-runtime-verify.md:14`）也记过 `GET ?加节点=1 的 外部们: []` → 本机没有就绪外部 agent，无法从 UI 建外部节点。
- → **当前看不到真实外部 run**；v1 的 U1/U2（入口 + 空态）可现场盲验；U3–U5 的有数据面用 vm/DOM 夹具 + DevTools mock（`5`）。
- 源码推导（未 HTTP 实发）：拿当前 N0 调 `外部run视图HTTP` 会走 `外部执行者Of(N0)` 为 falsy → `throw` → catch → **HTTP 200 `{ok:false,message:'N0 不是 Codex／Claude Code 节点'}`**（:40-41 + :86）。

### 2.4 参数结论（写模块时照此）

- 方法 `GET`；URL `/studio/api/external-run?项目=<encodeURIComponent(getProject())>&id=<encodeURIComponent(node.号)>&视图=工作`。
- **`项目` 用 `BpvHost.getProject()` 的原样绝对路径**（`认项目` 要 `isAbsolute`，且 `系统文档/信息.db` 存在；`index.js:4451-4462`）。**不传 `session`**（二选一；项目路径最稳，切项目能凭 `getProject()` 发现）。
- **`id` = 外部节点编号**（`node.号`；台树 `号`=编号，等于 viewer 平台操作 的 `编号`）。没 `id` 或 id 不是外部类型 → `{ok:false,message:…}`。
- **恒带 `视图=工作`**：不带会拿回 raw（含 `输入.prompt`/`正文步骤`/`系统补`）；工作视图只给阅读面（:80-83）。
- 只看 `json.ok === true`；`ok:false` 的 `message` 展示出来（HTTP 仍是 200）；`!resp.ok`/JSON 解析失败/网络异常 → 报 `HTTP N` / `error.message`。
- `id` 先 `encodeURIComponent`（`URLSearchParams` 会做）。

## 3. v1 设计：`assets/viewer-extrun.js`（`window.BpvExtRun` v1）

### 3.1 入口与模块 API

- IIFE `'use strict'`；`if (window.BpvExtRun) return;`（幂等）。初始化 `var host=window.BpvHost`：`getProject/getTree` 不是函数 → `console.warn('[bpv-extrun] BpvHost 不在… no-op')` return（不注册监听）；否则挂。
- **顶栏入口钮**：`button#bpv-extrun-entry.bpv-extrun-entry`，`type=button`，`textContent='外部 run'`，`title='外部 run：看外部节点（Codex / Claude Code）的任务与执行记录（只读）'`。
  插到 `#status` 前（`var st=document.getElementById('status'); st && st.parentNode ? st.parentNode.insertBefore(btn, st) : document.querySelector('header').appendChild(btn)`）——与 P3/4 模块同款（方向/插槽）。**始终显示**（无外部节点也显示，点了给空态说明）。
- click：`if (!host.getProject()) { host.status('先选中一个项目','warn'); return; }` → `开()`。
- 导出 `window.BpvExtRun = { version:1, open:开, close:关, refresh:刷新 }`（`open(编号?)` 可选起始节点）。
- **不做共享改动**。不改 viewer.html/平台/DB。

### 3.2 对话框骨架（纯 DOM；沿用既有 .bpv-* 样式）

`dialog#bpv-extrun-dialog.bpv-dialog[aria-labelledby="bpv-extrun-title"]`（每次开新建，关即 remove；`dlg.showModal()`，原生 Esc = cancel→close→收场）：

```text
dialog#bpv-extrun-dialog
  div.bpv-card.bpv-extrun-card（width min(760px, calc(100vw - 32px)); max-height 86vh）
    div.bpv-extrun-head: h3#bpv-extrun-title.bpv-title「外部 run」+ span.bpv-note「只读」
                          + button#bpv-extrun-close.bpv-btn「×」（title「关闭（Esc）」）
    div#bpv-extrun-pick（候选数 >1 时）: label.bpv-label「外部节点」+ select#bpv-extrun-node.bpv-select
                          （option value=node.号，text=「号 名字」）
    p#bpv-extrun-msg.bpv-note[role=status]        ← 加载中 / 错误原文（data-tone=error 可加）
    div#bpv-extrun-body.bpv-extrun-body（overflow:auto; flex:1; min-height:0）
      div[data-extrun="empty"]                    ← 空态时唯一内容（`3.4`）
      section[data-extrun="status"]   h4「状态」 …
      section[data-extrun="task"]     h4「任务摘要」 …
      section[data-extrun="result"]   h4「交回结果」 …
      section[data-extrun="artifacts"] h4「实时产物」 …
      section[data-extrun="steps"]    h4「执行过程」 ol#bpv-extrun-steps …
      details#bpv-extrun-history > summary「旧轮次（N 次）」 …
    div.bpv-foot: button#bpv-extrun-refresh.bpv-btn「刷新」
                  + button#bpv-extrun-supplement.bpv-btn.bpv-btn-primary「向 N0 补充要求」
```

- 模块自注一段 `<style id="bpv-extrun-style">`（仅布局：`.bpv-extrun-card` / `.bpv-extrun-body` 滚动 / `.bpv-extrun-step` / `pre` white-space:pre-wrap / 小字等；颜色圆角沿用 `--at-*` 令牌与 .bpv-* 类，别抢全局）。与其它模块同样用 `document.head` 追加、带 id 幂等。
- 所有文字 `textContent`／`createElement`（无 innerHTML）。`pre` 用 `white-space:pre-wrap; word-break:break-word`。
- 空态/正文状态切换：`#bpv-extrun-body` 清空（`while(firstChild) removeChild`）后按数据块重建；不要用 `innerHTML`。

### 3.3 外部节点候选与选择

```js
function 外部节点们(tree) {
  return ((tree && tree.nodes) || []).filter(function (n) {
    return n && !n.灰 && !n.队员 && n.类型 !== '普通' && n.类型 !== '专家';
  });
}
```

- 与 viewer 的「外部」判法一致（viewer.html:1436 `类型 !== '普通' && 类型 !== '专家'`）——覆盖 目录.js 的 7 个外部类型（codex / claude-code / antigravity / pi / kimi-code / minimax-code / grok；`blueprint-defaults/src/外部agent/目录.js:4-28`）。
- **默认选中**：`open(编号)` 给我的号若在候选里 → 用它；否则若 `#stage .nbrick.sel[data-brick]` 的 id 对应候选外部节点 → 用它；否则候选[0]。
- 候选 >1：`select#bpv-extrun-node` 列 `号 名字`；`change → S.编号=…; ++S.序; S.在途=false; S.待刷=false; clearTimeout(S.计时); 清数据区; 读()`（换节点要让旧在途响应作废：序变了 → 旧响应 `序 !== S.序` 被丢）。候选=1：不画 select，只给一行「号 名字」文字（也可省，标题已有）。
- 候选=0：**空态**（`3.4`），`return`——**不发 external-run 请求**。

### 3.4 空态（当前项目的真实可见面）

`#bpv-extrun-body` 里一个 `div[data-extrun="empty"]`（`class="bpv-note"` 或加点布局），文本（建议逐字）：

> 当前项目没有外部节点（Codex / Claude Code）。
> 这一页只读外部节点（Codex / Claude Code）的任务与执行记录。外部节点要在「加节点」里把类型选成外部 agent（需要本机对应 agent 就绪）；建好以后回到这里就能看它的状态、任务摘要、交回结果、实时产物和执行过程。

- 同时在 `#bpv-extrun-msg` 留空；`#bpv-extrun-refresh` 仍可点（点了重新数候选；仍 0 则还是空态、不发请求）。
- **不写「外部们=[] 所以…」**（模块不知道就绪清单；只说当前项目没有外部节点）。
- 无外部节点时候选/请求一律不发生：网络面板应看不到 `external-run`。

### 3.5 读与刷新的状态机（单条 setTimeout，用完即还）

```js
var S = { 开:false, 项目:null, 编号:null, 数据:null, 序:0, 计时:0, 在途:false, 待刷:false, dlg:null };
```

- **`开(编号?)`**：`关()`（若开着）→ `项目=host.getProject()`（无 → host.status warn, return）→ `候选=外部节点们(host.getTree())` → 建 dialog（`3.2`）→ `showModal()` → `S.开=true` → 候选 0 → 渲染空态，return；>0 → 选编号、按 `3.6` 渲染骨架（「正在读取…」）→ `读()`。`dlg.addEventListener('close', 收场, {once:true})`。
- **`读()`**：
  1. `clearTimeout(S.计时); S.计时=0;` `if (!S.开) return;` `if (host.getProject() !== S.项目) { 关(); return; }`（切项目 → 关框）。
  2. `if (S.在途) { S.待刷=true; return; }`（在途合并）。
  3. `S.在途=true; var 序=++S.序; var 编号=S.编号;`
  4. `fetch('/studio/api/external-run?' + new URLSearchParams({ 项目:S.项目, id:编号, 视图:'工作' }).toString(), { credentials:'same-origin', cache:'no-store' })`。
  5. 回来：`if (序 !== S.序 || !S.开) return;`（旧响应直接丢，不碰状态）；`S.在途=false;`（成功/失败/异常都要走到；可放 finally）。
     - `!resp.ok` → 显示「加载外部 run 失败：HTTP N」；`排(10000)`。
     - `resp.json()` 失败 → 「加载外部 run 失败：响应不是合法 JSON」；`排(10000)`。
     - `data.ok !== true` → 显示 `data.message || '读外部 run 失败'`；`排(10000)`。
     - `data.ok === true` → `S.数据=data.value` → 按 `3.6` 渲染 → `排(data.value.在跑 || data.value.收尾 ? 3000 : 10000)`。
     - 完成后若 `S.待刷` → `S.待刷=false; 读();`。
     - `catch` 网络错 → `(err && err.message) || String(err)` 显示；`排(10000)`。
- **`排(ms)`**：`clearTimeout(S.计时)` 后 `S.计时=setTimeout(function(){ S.计时=0; if (document.hidden) { 排(10000); return; } 读(); }, ms)`。**只有这一条**；不是 `setInterval`。
- **手动**：`#bpv-extrun-refresh` click → `读()`（在途合并）。`BpvExtRun.refresh()` 同。
- **`bpv-frame`**（模块 init 挂一次；viewer.html:642 派发）：若 `S.开` 且 `(e.detail && ((e.detail.项目)||(e.detail.root))) === S.项目` → `读()`（在途合并；只会在途置待刷）。
- **`visibilitychange`**：`document.visibilityState==='visible' && S.开` → `读()`。
- **`收场()`**：`S.开=false; ++S.序; clearTimeout(S.计时); S.计时=0; S.在途=false; S.待刷=false; if (S.dlg) { S.dlg.remove(); S.dlg=null; } S.数据=null; S.编号=null; S.项目=null;`。`#bpv-extrun-close` click → `dlg.close()`（→ close 事件 → 收场）或直接 `关()`。
- **`pagehide`**：`clearTimeout`（窗口要没了）。

> 为什么用 setTimeout 而不是「只用 bpv-frame」：外部 run 的过程在 `系统文档/外部run/<号>/第N次.jsonl`（`过程.js:3`），**不写信息.db** → 树 SSE 不一定发帧（上游旧的 dialogue 页也是 2s/5s 轮询 :176）。所以对话框开着时按上游 README 的 3s/10s 轮（只在开框期间、一个 timer），关框即清；同时用 bpv-frame 捕捉树帧。**不新开 EventSource**。

### 3.6 五块只读展示（data 指向 `value`）

通用助手：`function txt(tag, cls, text)`（createElement + className + textContent）；`function 时长文(ms)` 照 外部run页数据.js:5-10（≥1h→「h 小时 m 分」；≥1min→「m 分 s 秒」；否则「s 秒」）；`t` 是秒数（过程步骤 `t`=秒，`null` 不显示）。

1. **`[data-extrun="status"]`「状态」**
   - 徽章 `.bpv-extrun-badge`：`value.状态`（`开工`/`完成`/`待做`，三档）；后面 `在跑` ? 「 · 在跑」、`收尾` ? 「 · 收尾中」；`第 {次} 次`；`用时 {时长文(用时)}`（`用时==null` 不显示）。
   - 次行：`执行者：{执行者}`；有 model → `模型：{model}`（effort 非空 → `· effort`）。
   - `原因`/`停因` 任一非空 → 各一行「原因：…」「停因：…」。
2. **`[data-extrun="task"]`「任务摘要」**：`任务.名字` 一行；`任务.目标` `pre`（空 → 「（无描述）」）。
3. **`[data-extrun="result"]`「交回结果」**：`value.交回` 非 null → `交回.结论`（「已交回·达成」等）一行 + `交回.正文` `pre`（空 →「（没有正文）」）；`交回===null` → 文案「还没交回」。
4. **`[data-extrun="artifacts"]`「实时产物」**：`实时产物.可用 !== true` → 「实时产物暂不可读取」；`文件们.length===0` → 「暂无实时产物」；否则 `<ul>`：每条 `名字`（粗）+ `位置` + `类型` + `字节` B + `修改于`（`new Date(修改于).toLocaleString()`，可选）+ `已删除` 的加「（已删除）」。**不预览、不点开**（v1）。
5. **`[data-extrun="steps"]`「执行过程」**：`步骤`（`视图=工作` 的 `正文步骤`）按顺序 `ol#bpv-extrun-steps`；每步 `li.bpv-extrun-step[data-kind="{类}"]`：
   - `t != null` → `<span class="t">` 文本 `{t}s`（如 `12s`）
   - `<span class="kind">` = `类`（说/命令/改文件/出错/停）
   - `<span class="text">` `pre` = `文`（全文，可换行）
   - 若 `码 != null` → `exit {码}`（`码==='出错'` 原样）; `在跑` → 「运行中」; `中断` → 「已中断」
   - `输出` 非空 → `<details><summary>输出</summary><pre class="bpv-extrun-output">` + textContent `输出` + `</pre></details>`。
   - 空数组 → 「还没有执行步骤」。
6. **旧轮次**：`历次.length>0` 才画 `details#bpv-extrun-history`，`summary「旧轮次（{历次.length} 次）」`；里面每项一行 `第 {次} 次 · {执行者} · model/effort · {步骤.length} 步` + 若是 `次===value.次` 标「（当前）」。**不展开旧轮次步骤正文**（v1）。
7. **标题**：dialog 标题固定「外部 run」+ note「只读」；标题下面一行显示 `号 名字`（或候选 select 已有）。`#bpv-extrun-msg` 只在加载/错误时写文字；成功后清空。
8. **错误**：网络/HTTP/`ok:false` 文案写 `#bpv-extrun-msg`（`data-tone="error"`），保留旧数据或显示「—」（不崩）；下一次成功清掉错误。

### 3.7「向…补充要求」= 只导航（不发送）

- 底部 `button#bpv-extrun-supplement`：仅当 `value.母节点 && value.母节点.会话` 时渲染，文案 `向 {母节点.号} 补充要求`（若 `母节点.名字` 有，title 可带「（{名字}）」）；`title='打开派出节点 {号} 的对话（只导航；不能直接给外部 run 追加消息）'`。
- click：`window.BpvNav.openSession(String(母节点.会话), S.项目)`（viewer-nav.js:105-112 的既有 `open-session` 通道；宿主切主视图会话）→ `关()`。**不调 `BpvHost.平台操作`/`对节点说`**，不 POST。
- `母节点` 为 null 或 `会话` 空 → 不画按钮，改一行 note「没有可导航的派出节点（上一层没有会话）」。
- `BpvNav` 缺席/无 `openSession` → `host.status('导航不可用：BpvNav 不在','warn')`，不崩。

### 3.8 资源 / 安全 / 边界

- 常驻 window 监听：`bpv-frame`、`visibilitychange`、`pagehide`（各 1）；其余全挂在 dialog 内的元素/close 上（随 dialog 移除）；**无 `setInterval`/EventSource/MutationObserver**。打开框期间仅 1 个 `setTimeout`；关框/切换/离开清掉。
- `fetch` 只有 `/studio/api/external-run?...` 一条 GET；**无 POST、无 `平台操作`**；无 localStorage；无 innerHTML/eval；所有服务器字符串经 textContent。
- 响应竞态：`序` 自增，旧响应不回写；`在途`+`待刷` 合并在途刷。切项目：`读()` 一进就对比 `host.getProject() !== S.项目` → `关()`。
- 幂等：`window.BpvExtRun` 已在则 return；重复加载不动监听。
- BpvHost 不在/无项目：no-op / `status('先选中一个项目','warn')`；不抛。
- 候选为空 → 不 fetch；无 `external-run` 网络请求。
- 若 `value` 缺字段（旧 API / 空对象）：每块都用 `value.xxx || …` 防御（`任务`可能 null、`步骤` 不是数组→ []、`实时产物` 可能 null）。
- 极端：`数据.步骤` 很长 → `#bpv-extrun-body` 滚动，不截断（或用户可滚）；`文` 里 HTML → 显示为文字。

## 4. 验收 U1–U5（预注册；跑后不改口径）

| 项 | 判据 | 预期 |
|---|---|---|
| **U1 入口 / 开关** | 部署后 `#bpv-extrun-entry` 在 `header` 里（`#status` 前，`textContent='外部 run'`）；无项目时点 → `BpvHost.status('先选中一个项目','warn')` 无 dialog；有项目点 → `dialog#bpv-extrun-dialog[open]`，标题含「外部 run」「只读」；`window.BpvExtRun`={version:1,open,close,refresh}；× 钮/对话框 close 后元素移除、状态清空 | 入口存在且可点；有项目 → dialog 开；无项目 → 仅 warn；关后无残留 timer/监听（见 U5） |
| **U2 空态（当前项目真实面）** | 当前项目候选 0（`getTree().nodes` 无 `类型∉{普通,专家}` 的非灰非队员节点）→ 打开 dialog | `[data-extrun="empty"]` 可见，文本含「当前项目没有外部节点」；无 `select#bpv-extrun-node`、无 `external-run` 请求（`performance.getEntriesByType('resource')` 亦无）；无 console error；点 #bpv-extrun-refresh 仍空态、仍不发请求 |
| **U3 外部节点列表 + 请求形状** | 夹具树含 ≥2 个外部节点（如 `类型:'codex'` / `'claude-code'`）；开框 / `open('N7')` / select change | `select#bpv-extrun-node` 选项数=候选数，text 为 `号 名字`；默认=`open(编号)`→`.nbrick.sel` 对应候选→候选[0]；每次恰 1 条 `GET /studio/api/external-run?项目=<getProject()>&id=<node.号>&视图=工作`，`credentials:'same-origin'`、`cache:'no-store'`；无 POST、无 `平台操作`、无 `session=` 参数；`ok:false` 的 message 或 !ok HTTP 显示在 `#bpv-extrun-msg` |
| **U4 只读五块** | 夹具 `ok:true,value`（`1.4` 字段）：`[data-extrun=status/task/result/artifacts/steps]` 各块渲染出 `状态`/`在跑/收尾`/第N次/用时、`任务.名字+目标`、`交回.结论+正文` 或「还没交回」、`实时产物` 文件们或「暂不可读取」、`步骤` 类/文/码/在跑/输出 `<details>`；放入 `<img onerror=…>` 字面 | 五块都有 `h4` 文字（状态/任务摘要/交回结果/实时产物/执行过程）；内容逐项来自 value；HTML 当文字（DOM 无 img、textContent 含该串）；缺字段→「—／还没交回／还没有执行步骤」不崩；`ok:false` / HTTP 错 → `#bpv-extrun-msg[data-tone=error]` |
| **U5 刷新 / 导航 / 收场** | 成功响应后：`在跑/收尾` true → 下一次 fetch 延时 3000ms；false → 10000ms。手动 refresh → 立即 fetch。关框 → 计时器清、无后续 fetch、在途响应不回写。`母节点.会话` 非空 → `#bpv-extrun-supplement` 文案含「向 {号} 补充要求」→ click → `BpvNav.openSession(会话)` 被调 1 次且 dialog 关；无 `母节点` → 无按钮 + note | 3000/10000 各一次（可 spy `setTimeout` 的 ms）；单条 timer 且在途合并（不发并发）；关框后无 fetch；nav 后不改数据、无 POST；无 `母节点` 时有 note；切项目（`getProject()` 变）→ `读()` 见不等即 `关()` |

机械面（写/验可做）：`node --check assets/viewer-extrun.js`；`viewer.html` 内联 2 段 `node --check`；vm+DOM stub 冒烟（空态、候选过滤/默认选中、URL 形状、五块 render、ok:false/HTTP/JSON 错、pending 合并、3000/10000、close 清 timer、stale 响应丢弃、nav spy、XSS 字面、无 POST/无 平台操作）。运行时盲验见 `5`。

## 5. 盲验姿势（当前无外部节点：分两段，别混）

### 5.1 现在就能做（真·现场，不需要造数据）：U1 U2

- 部署含本模块的 master → 打开 DSH viewer（iframe）。
- 若窗口在前台：UIA 读 `header` 的 Button「外部 run」→ `Invoke`；读 `dialog` 文本。若窗口非前台（前面几轮都是：`p3-wave3-runtime-verify.md:4` / `p5-wave4-runtime-verify.md:3`）→ DevTools console eval 读 `document.title` 转 JSON。
- 序列：`typeof BpvExtRun` / `BpvExtRun.version` → `document.querySelector('#bpv-extrun-entry')` 存在 → `document.getElementById('bpv-extrun-entry').click()` → assert `document.getElementById('bpv-extrun-dialog').open===true` → `#bpv-extrun-body` `textContent` 含「当前项目没有外部节点」→ `document.querySelectorAll('#bpv-extrun-node').length===0` → `performance.getEntriesByType('resource').filter(e=>e.name.includes('external-run')).length===0` → click `#bpv-extrun-close` → `open===false` 且 dialog 已移除（`document.getElementById('bpv-extrun-dialog')===null`）。
- 无项目路径：若现场能选到（`#proj` 有占位空选项）就点入口 → `#status` text 应出现「先选中一个项目」、无 dialog；否则记「未观测」。

### 5.2 有数据面（U3–U5，当前没外部节点 → **夹具**；不作实网声称）

**A. vm + DOM stub 机械冒烟**（写/验阶段的规格证明，不碰现场）：stub `document/BpvHost/fetch/setTimeout`，喂 `1.4` 的 value 与各种错，跑 `4` 的 U3–U5；写任务自跑记录次数（本次设计不动代码）。

**B. in-viewer DevTools console 夹具**（只暂时改内存，刷新或 reload 即还原；不改文件/DB）：

```js
// 1) 保存原件
window.__extrunOrig = { getTree: BpvHost.getTree, fetch: window.fetch };
// 2) 临时让树里多个假外部节点（不动真实 currentTree 原对象：浅拷贝）
BpvHost.getTree = function () { var t = __extrunOrig.getTree();
  return Object.assign({}, t, { nodes: (t.nodes || []).concat([
    { node_id:'NX', '号':'NX', 名字:'测试外部', 类型:'codex', '状态':'在做', 灰:false, 队员:false, 会话:null },
    { node_id:'NY', '号':'NY', 名字:'测试外部2', 类型:'claude-code', '状态':'停了', 灰:false, 队员:false, 会话:null }
  ]) }); };
// 3) fetch 桩：只拦 external-run，其余走原 fetch
window.fetch = function (url, opts) {
  if (String(url).indexOf('/studio/api/external-run') === 0) return Promise.resolve(new Response(JSON.stringify(window.__extrunFix), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  return __extrunOrig.fetch(url, opts);
};
// 4) 夹具（示意；字段按 1.4）
window.__extrunFix = { ok: true, value: {
  '号':'NX', 名字:'测试外部', 执行者:'Codex', 短名:'Codex', model:'gpt-5-codex', effort:'high', 次:2,
  '状态':'开工', 在跑:true, 收尾:false, state:'running', result:'', 用时:125000,
  任务:{ 名字:'测试外部', 目标:'把测试跑通\n第二行 <img onerror="window.__xss=1">' },
  交回:null,
  实时产物:{ 可用:true, 文件们:[{ 名字:'产物/a.txt', 位置:'C:/p/a.txt', 类型:'text', 字节:12, 修改于:1760000000000 }] },
  步骤:[ { t:1, '类':'说', 文:'开始。' }, { t:2, '类':'命令', 文:'npm test', 码:0, 在跑:false, 输出:'ok' }, { t:3, '类':'改文件', 文:'a.txt' } ],
  历次:[ { 次:1, 执行者:'Codex', model:'gpt-5-codex', effort:'high', 任务:{ 名字:'上一轮', 目标:'…' }, 步骤:[] } ],
  母节点:{ '号':'N5', 名字:'妈妈', 会话:'session-xxxx', 文档:'' }, 原因:'', 停因:''
} };
// 5) 点入口 → 选 NX → 读 DOM；失败夹具换 __extrunFix = {ok:false,message:'boom'} 再 refresh
```

- 断言：`#bpv-extrun-node` options 2 个（NX/NY）；默认选中谁（依 `open(编号)`/sel/首项）；`#bpv-extrun-body` 有五个 `h4`（状态/任务摘要/交回结果/实时产物/执行过程）+ 文本「开工」「在跑」「第 2 次」「开始。」「npm test」「exit 0」「产物/a.txt」；`window.__xss===undefined`、DOM 无 `img`；`#bpv-extrun-history` summary 含「旧轮次（1 次）」；`#bpv-extrun-supplement` 文案含「N5」→ click → 观察 `BpvNav.state().session` / 宿主会话切换，dialog 关；无 `POST`（可临时包 `BpvHost.平台操作` 记 calls=0）。
- 计时：可临时包 `window.setTimeout` 记 `ms`（保持原调用）→ 成功响应后应见 `3000`（在跑 true）；把夹具 `在跑:false` 后再看 `10000`；`#bpv-extrun-close` click 后 `clearTimeout` 被调用 / 之后 3s 无新 fetch。测完 **reload viewer**（复原 BpvHost/fetch/setTimeout）。
- 读面：console eval 结果写 `document.title` 后回读（前几轮通道），或 DevTools 直接看。

### 5.3 将来有真实外部节点时（现在没条件，判据先写）

1. 在 `加节点 → 类型` 有外置项（外部们非空）时建一个 codex/claude-code 节点并开始 → 等树 `状态` 显示在做。
2. 开 `外部 run`：`#bpv-extrun-node` 出现该节点（号 名字）→ 断言请求 URL 仅 `GET /studio/api/external-run?项目=…&id=…&视图=工作`（Network 过滤器 `external-run` 1 条 GET / 请求）；`data.ok===true` 后五块有真实文本：`状态` 三档、`任务.目标`=节点描述、`交回`（完成后有结论+正文）、`实时产物.文件们`、`步骤`（说/命令/改文件/出错/停）。
3. 等 3s 看 Next request 是否重发（在跑）；交回后变 10s；关框停。`母节点` 按钮 → 宿主跳派出节点会话。全程无 POST。
4. 贴 U1–U5 判据录表；失败原样记 findings，不改判据。

## 6. 风险与边界（如实）

1. **API 只做了源码实证 + 外探 401（不可判）**：真正 200/字段以 in-viewer 实发为准（`5.3` 前无法跑）。如果 in-viewer 也 401 → 该环境 cookie 没带（`credentials:'same-origin'` 已写），会按错误显示，不算设计失败；先 report 给队长。
2. **上游没有可抄的只读页**：UI 文案/布局是我们自己的（照 README:17 的语义与 API 字段），不是像素对齐；reviewer 不能以上游源码无此页判「假对齐」——`1.2` 已列证据。
3. **无外部节点**：当前 U3–U5 只能夹具（vm + DevTools）。不许把夹具当现场通过写；`5.2` 的「夹具」字样要在验证记录里保留。
4. **3s/10s 轮询**：与「无新增常驻定时器」不矛盾——只在 dialog 开着时的一条 `setTimeout`，关即清（`3.5`）；若 review 认为不允许，可降级为手动刷新 + bpv-frame（U5 的 3s/10s 改记「未做」）。默认按上游 README 做。
5. **未知/外部类型**：候选用「非普通/专家」的放宽判法（7 个外部类型都会进候选）；API 只认真正的外部执行者，不认识 → `ok:false` 的 message 落 `#bpv-extrun-msg`。
6. **母节点可能无会话**：`母节点==null`（上一层空）或 `会话==''` → 不画按钮 + note；`BpvNav` 缺 → warn；**只导航**绝不调 `对节点说`。
7. **旧轮次/额度/富文本缺失**：v1 只列 `历次` 摘要、不做 `额度`/`已验证`/`未验证`/`交付异常`/`问题`/Markdown 渲染/产物预览/缩略图（`1.1` README 里比 API 超前的承诺不做）。
8. **顶栏更挤**：已加 外部 run 钮（约 70px）会让 360px 溢出更明显（已知 F-N5-360）；由并行 V headerfit 模块统一解。若 review 要求，可改纯 icon 但会减可发现性；v1 不改。
9. **bpv-frame 风暴**：在途合并 `在途/待刷` 保证最多一个在飞；若不放心，可只保留 timer，bpv-frame 仅置 `待刷`。无 SSE 新连接。
10. **弹窗不挡全局快捷键**：dialog 原生 Esc 关闭（我们没挂全局 keydown；escstop 模块的浮层守卫 `dialog[open]` 会放行，不会误停节点——`p5-escstop-design.md` `2.4`）。
11. **路径/编码**：`getProject()` 可能是 C 盘含空格中文路径 → 用 `URLSearchParams` 编码；不要用 `session` 参数。
12. **数据时效**：`在跑/收尾` 由最后一次返回决定；若接口失败 10s 重试，页面保留旧文本并显示错误。

## 7. 行号索引

| 事实 | 位置 |
|---|---|
| 挂载点 viewer-extrun.js（defer，404 静默） | viewer.html:121（四个 P5 挂载点 119-122） |
| header（#status 在末） | viewer.html:309-318 |
| 既有 .bpv-* 样式（dialog/card/title/note/foot/btn/select） | viewer.html:234-289 |
| status(text, tone) | viewer.html:383-388 |
| bpv-frame 派发（SSE 每帧） | viewer.html:642 |
| 平台操作（**本模块不用**） | viewer.html:1052-1063 |
| 选节点（外部类型只提示、不导航） | viewer.html:1428-1460（外部判法 :1436） |
| BpvHost（getTree/getProject/平台操作/loadTree/status/重排） | viewer.html:1747-1750 |
| BpvNav.openSession / state | viewer-nav.js:105-112 / :102 |
| 当前外部们=[]（既有运行验） | docs/p2-wave2-runtime-verify.md:14 |
| 依据 | docs/blueprint-parity-modules-w5.md:10；docs/blueprint-feature-parity.md:25 |
| README:17 只读页规格（15-19 相关） | blueprint-layout/README.md:17-19 |
| 旧对话页 / 「任务与执行记录」撤了 | 外部run页.js:1；:2-7；:11；:125；:163；:639；:732 |
| 外部run页数据.js 只有 时长文 | 外部run页数据.js:5-10 |
| 外部run视图.js 头注 / 三档 / 历次 / 外部run过程 / HTTP | :1-3 / :14 / :17-34 / :37-69 / :73-89 |
| 外部 run HTTP：方法/认项目/id/工作视图/错误 200 | :75 / :77 / :78 / :80-83 / :84 / :86 |
| 外部run产物.js（实时产物 shape） | :2；:43-76（:56/:68-75） |
| 过程步骤 shape / 完整文案 / 输出 | 过程.js:17-75（:20/:26/:33/:42-46/:56-70） |
| 外部类型目录（7 种） | blueprint-defaults/src/外部agent/目录.js:4-28 |
| studio 挂载/路由 | blueprint-studio/src/index.js:109；:2636；:5209；:5268-5280（:5280 route） |
| 认项目（项目绝对路径 或 session） | blueprint-studio/src/index.js:4451-4462 |
| 外部执行者判法（非外部 → 抛「{id} 不是 Codex／Claude Code 节点」） | 外部run视图.js:40-41 |
