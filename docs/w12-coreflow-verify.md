# W12·V 核心语义核验 — 确认方案不开工 / 版本=切会话 / 缩略=内核字段 / 对话阅读面评估

- 日期 2026-12-22；writer-ds3（t170，attempt 1）；worktree `C:/M_Date/ForFun/Blueprint-Sidebar-p12-inboxtalk`，分支 `p12/inboxtalk`，作业时 HEAD `ba4ff13`（W12-N 设计已落盘；此后可能有并行提交，本档以行号锚点为准）。
- 性质：**只读源码核验 + 可执行的 DevTools 盲验脚本；本轮没有做 UI 操作、没有调写 API、没有造态、没有改任何代码**。真机结果留给队长跑；本档不把静态结论写成「已真机 PASS」。
- 依据：`docs/k3-core-design-review.md:54,93`（K3 的待核验项）、`docs/blueprint-parity-modules-w12-coreflow.md:15-18`、`docs/blueprint-b2lite-m2-api.md:75-89`（缩略/整场对话通道的旧评估）、`docs/p1-planreview-design.md:35`。
- 取证对象：本仓 `viewer.html`（当前 p12）、`assets/viewer-planreview.js`、`client.js`、`assets/viewer-questionnaire.js`、`assets/viewer-inbox.js`；上游 clone `C:/M_Date/ForFun/blueprint-ref/blueprint/packages/{layout,host,defaults,studio}/README.md`；已安装的运行实码 `C:/Users/Ma Ziyu/.dsh/profiles/desktop/node_modules/@wbohui123/{blueprint-studio,blueprint-defaults,blueprint-host,blueprint-canvas}`（均 2.0.10）；本机 DSH 0.3.0-rc.4 的 `dsh-api-session-controller` / `dsh-session-projection` 包（app.asar 内，仅读接口）。

## 0. 结论速览

| # | 待核验 | 静态结论（源码） | 真机状态 |
|---|---|---|---|
| 1 | **确认方案→建节点不开工** | **成立**。确认链只做 `确认方案()：开节点 + 可改/删 + 写方案状态/确认分工事件`；不开会话、不调 `开始`、不送话。新节点应 `状态==='没开始'`、`会话===''`；提案节点可能 `等你→交了`（确认分工的 `你开口` 副产物，不是开工）。 | **未跑 → `1.2` 的 V1 脚本**（写操作；必须选测试项目）。 |
| 2 | **版本=切会话** | **成立**。没有「切会话」动作；viewer 发 `{动作:'切版本',编号,第几版}`（`viewer.html:1314`）→ `平台入口:878-882` → 内核 `切版本`：DSH 节点 `UPDATE 节点 SET 会话=目标版.会话`；外部节点改 `外部.线程/会话` 并 `state:'done'`；记 `切版本` 事件。**旧版若在跑不被停**（host 对 DSH 的 `切版本了` 早退）。viewer 只传 `第几版`，不传会话号。 | **未跑 → `2.3` 的 V2 脚本**（写操作；先记当前版再换回）。 |
| 3 | **缩略=内核字段** | **成立（单一源）**。`新名册.树Of:112` 读 `节.缩略`（DB `节点.缩略`）；台树 spread 原样透传（canvas:1734）；viewer 只在 `viewer.html:540` 读 `节.缩略` → 补首带 `二行` → `.r2`。无客户端推导「最新一句话」；全部写入只在 `记一轮→记缩略`。 | **未跑 → `3.2` 的 V3 脚本**（只读，可在任何有缩略的节点上跑）。 |
| 4 | **对话/介入阅读面** | **缺口真实但属于「阅读面在别的表面」，不是没有数据**。我们只有 `postMessage open-session → uiWorkspace.openSession`（跳 DSH 主视图）；上游 layout 的对话页本身也是靠 DSH 的 `session 投影/slots/ui-chat` 重排，不是能搬进 iframe 的独立渲染器。**iframe 可补的 M1 = 用既有 `GET /studio/api/history?session=<会话>&要=对话` 做只读摘录弹层**（数据是 studio 已 fold 的 entries，无需新后端）；完整 parity 不做。详见 `4`。 | 评估；未实现。 |

> 线号基线：仓库内操作后可能再漂；本档写的是本次读到的 **当前文件实值**。外部包路径均指 `C:/Users/Ma Ziyu/.dsh/profiles/desktop/node_modules/@wbohui123/...`。

## 1. 确认方案→建真节点，确认后不开工

### 1.1 源码链（谁也没有调「开始」）

1. **前端**：`assets/viewer-planreview.js:309-323` `定方案(号, 确认)`：
   - `平台操作({ 动作: 确认 ? '确认方案' : '撤方案', 号: 号 })`（:314）；成功 `var 新们 = 果.value.新节点们`（:316）→ `await 建后即读()`（:317；`:58-64` 只是 `loadTree(host.getProject())`）；成功文案 **「方案确认了：…开工由你在图上点。」**（:318）。
   - 本模块没有 `开始` 调用（也无 `开对话`、无 `对节点说`）。成功后的树更新来自 `loadTree`。
2. **server dispatch**：`blueprint-studio/src/平台入口.js:876`
   - `case '确认方案': return { 新节点们: 确认方案(库, 方案号Of(要)) }` —— 这行就是全部；没有 `await 开始(...)` 或 `开(...)`。
   - 之前 `:1120-1133` 是 DSH/外部可用的**就绪闸**（DSH 关了才报错），不是开工。
3. **内核**：`blueprint-defaults/src/内核/方案.js:185-210` `确认方案(库,号)`：
   - :182 明写「照接在的先后一个个开节点（**不开工**…）」；
   - :189 `新们=…filter(项=>!项.改&&!项.删)`；
   - :198 `开节点(库,{类型,名字,描述,上一层,专家,开它的:方.提的,谁:你,…,编号})` —— 只传这些字段，**不传 `继承上下文/叉自`，也没有 `会话`**；
   - :201-204 `改节点` / `删节点`；
   - :206 `UPDATE 方案 SET 状态='确认' …`；:207 `记事件(…种类:'确认分工'…）`；:208 return `新节点们`。
4. **开节点本体**：`blueprint-defaults/src/内核/节点.js:243-245,268-312` `开节点→开一个`：只 INSERT「节点」、`记事件(开节点)`、连线、并/母组。**没有任何会话/agent/开始**；没有 `会话` 字段，等默认 null。
5. **host 对确认分工的副作用**：`blueprint-host/src/启停.js:244-249` `确认了(事件)` 只 `你开口(库, 方.提的, '')`；`:47` 只注册该监听。`你开口`（`blueprint-defaults/src/内核/收件.js:132-137`）只是把该节点待你的件当已回——**不是开始**。host README:16 原话：「不叫醒、不送话」。
6. **状态怎么落地**：`blueprint-studio/src/新名册.js:45-60` `状态表`：
   - :49 在跑→`在做`；:53 `开过`只认 `开始` 事件 / 有无 `最后`开始暂停；:56 无 `节.会话`、没 `跑过`、没 `开过`、没 `外部跑过` → **`没开始`**。
   - 新节点没有会话、没有开始事件，所以进树就是 `状态:'没开始'`、`会话:''`。原提案节点在确认后可能由 `等你` 变 `交了`（`确认分工`走了 `你开口`，去掉待定方案的 `等你` 来源；不是被叫醒）。
7. **UI 文案** 不是唯一依据；以上 2–6 是「不开工」的源码证据。上游也同口径：`host/README.md:16`、`defaults/README.md:17`（「确认了内核建节点（不开工）…开工只有用户在图上点」）。
8. **若见到新节点 `在做` / `会话` 非空 → 与上述链条矛盾，记 finding（别用「模型自己跑起来」猜过去）**；若 `r.ok:false` 就贴 message（常见 DSH 闸；不是「开工」）。

### 1.2 盲验真机（V1）— 写操作，必须在测试项目/经同意后

**先找一份「有待定方案、且至少含一个纯新增项」的方案**（只读）：

```js
var P = BpvHost.getProject();
var T = BpvHost.getTree();
var 案们 = (T.方案们 || []).map(function (p) {
  var xs = p.节点们 || [];
  return { 号: p.号, 提的: p.提的, 项数: xs.length,
    新数: xs.filter(function (x) { return !x.改 && !x.删; }).length,
    项: xs.map(function (x) { return { 键:x.键, 名字:x.名字, 类型:x.类型, 改:x.改, 删:x.删 }; }) };
});
JSON.stringify(案们);
```

- 选一个 `新数 > 0` 的 `p`；记下 `号`。**若没有这种方案 → 本项 BLOCKED（不造方案、不手改树）**。
- **这一步会改真实数据、方案确认不可撤**（不能直接把 `方案` 变回待定）。只在临时/一次性项目或得到同意的测试项目做；别拿正在用的项目。若先前有人已经点过确认就不该再当待定方案（`平台入口:要待定` 会报错）。
- 先记录「前」状态（下一段 `newDoing` 要用 `beforeDoing`）：

```js
var before = T.nodes.map(function (n) { return { id:n.node_id, 状态:n.状态, 会话:n.会话 }; });
var beforeDoing = T.nodes.filter(function (n) { return n.状态 === '在做'; }).map(function (n) { return n.node_id; });
beforeDoing;
```

**执行确认**（console 等价于 planreview 的 `平台操作`；若想同时走 UI 可点该方案条上的「确认」，其 payload 同为 :314；先确认 `.bpv-plan-bar[data-plan="<号>"]` 的按钮）：

```js
var p = 案们.find(function (x) { return x.新数 > 0; });
var r = await BpvHost.平台操作({ 动作: '确认方案', 号: p.号 });
JSON.stringify(r);
```

**成功后立刻/重读后验**（`平台操作` 直调不会自动读树，所以主动 `loadTree`；若你是点 UI 按钮，它自己会调用）：

```js
await BpvHost.loadTree(P);
var T2 = BpvHost.getTree();
var 新们 = (r && r.ok && r.value && r.value.新节点们) || [];
var ids = 新们.map(function (x) { return x.编号; });
var rows = ids.map(function (id) { return T2.nodes.find(function (n) { return n.node_id === id; }); }).filter(Boolean)
  .map(function (n) { return { node_id:n.node_id, 号:n.号, 名字:n.名字, 类型:n.类型, 状态:n.状态, 会话:n.会话 }; });
JSON.stringify({ ok:r.ok, 新们: ids, rows: rows,
  stillThere: (T2.方案们 || []).some(function (x) { return x.号 === p.号; }),
  newDoing: T2.nodes.filter(function (n) { return n.状态 === '在做' && beforeDoing.indexOf(n.node_id) < 0; }).map(function (n) { return n.node_id; }) });
```

**V1 PASS 线**（预注册；全满足才真机 PASS）：
- `r.ok === true`，且 `r.value.新节点们` 至少 1 条；
- 每条新 id 都能在 `T2.nodes` 找到；所有新节点 `状态 === '没开始'` **且** `会话 === ''`；
- `stillThere === false`（方案已离开待定）；
- `newDoing` 为空（没有新节点在做）；
- 再等 2–3 秒读一次（让一次 SSE/树更新到），仍保持 `没开始`、`会话 === ''`。
- 原提案节点从 `等你` → `交了`、其它老节点状态变化都属于确认副作用，**不算自动开工**；只有「新节点」才判定这条。

**非 PASS 分流**：`r.ok false` → 原文 message（多为 DSH 关闭闸/过期）；`r.ok true` 但 `新节点 在做` 或 `会话`非空 → 真 bug finding；无 `新数>0` 方案 → BLOCKED。**测完最少记录 `commit/日期/项目/方案号/新节点 ids/上述 JSON`**；若要清理，用现有正常删节点流程，别直接 DB。

## 2. 版本=切会话（viewer 逻辑 / 真机盲验）

### 2.1 viewer 的版本逻辑（没有「切会话」这个动作）

- 卡片「版本」= canvas `onOpenVersions→viewer.html:495` → `开版本(id)`（`viewer.html:1258-1310`）。
- `开版本`：`平台读({版本: node.号})`（:1262；`平台读` :1067-1077，GET `/studio/api/platform?项目=…&版本=…`，自动带当前 `项目`）→ `果.value.版本们`（:1264）。
- 每个版本一个按钮（:1278-1299）：`当前:true` 的禁用（:1288-1291）；非当前的点击 → `切版本(node, 版.第几版, dlg)`（:1295）。
- `切版本`（`viewer.html:1311-1318`）：
  `dlg.close(); status('正在切 '+号+' 到第 '+第几版+' 版…'); var 果 = await 平台操作({ 动作:'切版本', 编号:node.号, 第几版:第几版 }); if(!果.ok)…; var 读好了=await loadTree(streamProject); if(读好了) status('已切到第 '+第几版+' 版：'+号,'success');`
  **POST 只有 `动作:'切版本'`、`编号`、`第几版`（1-based int）；没有 `会话` 字段，也不调用 `开对话`/`开始`/`暂停`。**
- `平台读` 的 GET 版（`:1067-1077`）-> server `平台入口.js:1085` 走 `版本视图`（`:295-306`）：`版本们: [{第几版, 会话, 时间, 当前, [标题/最后动/在跑]}]`。**每版都带 `会话` 值**；viewer UI 只显示 第几版/标题/时间/在跑/当前，不展示会话框。
- `平台入口` POST 分支 `:878-882`：`第几版 = Number(要.第几版); if (!Number.isInteger || <1) throw; 切版本(库, 编号Of(要), 第几版); return {ok:true}`。
- `平台入口` 的语义注释 :407：「这个位置换成第几版（**节点的 `会话` 指向那一版**）；原来那一版在跑就让它在后台跑完。」
- `平台入口.js:9` 列明 GET `?版本=编号` 只给版本框打开时调。

### 2.2 内核实的动作（是不是 `会话` 指向那版）

`blueprint-defaults/src/内核/节点.js:874-887` `切版本(库,编号,第几版,{谁})`：

- :878 取 `同程序的版(库, 节.编号, 外 ? 节.类型 : null)[Number(第几版)-1]`；无此行 -> throw `…没有第 N 版`（:879）。
- :880 `旧=现在的会话(节)`；:881 同一会话直接 `return false`（不记事件）。
- :882-883：外部节点 `UPDATE "节点" SET "外部" = JSON{…,[线程|会话]:行.会话,state:'done'}`；**DSH 节点 `UPDATE "节点" SET "会话" = 行.会话 WHERE 编号=?`** ← 这就是「版本=切会话」。
- :884 `记事件(库,{种类:'切版本',节点,带:{第几版,会话:行.会话,旧会话:旧}})`；:885 return true。
- `版本` 表由 `记一版`（`:854-858`）在每次会话建立/记会话时建：`版本(节点,第几版,会话,时间,程序)`；`版本们`（`:862-870`）用 `现在的会话(节)` 对 `当前` 取布尔。`现在的会话` = DSH `节.会话` / 外部 `外部.线程/会话`（`:850-851`）。
- `会话号Of(根,编号)`（`blueprint-defaults/src/会话器.js:33-36`）是 `节点Of(…).会话`（fallback 内存），host 的 `开对话/开始/暂停` 用的都是它。所以更新 `节点.会话` 后所有后续启动/说话都会用新版会话。
- **host：「旧版在跑 → 后台跑完」** `blueprint-host/src/启停.js:15` 原话；`切版本了` :192-200 对 DSH 节点直接 `return`（只有外部节点：`外部关Of` + `换对话记录`）。所以切版本**不**调 `api.会话.停`；它没有 `开始`/`暂停`事件；不会因为切换而自己开工（`状态表:51` 用 `切版本` 作时间分界重算状态）。
- `平台入口:878-882` 对 `切版本(…)` 的 boolean 返回值不检查，总 `return {ok:true}`；且 UI 把 `当前:true` 的按钮禁用，正常不会对当前版操作。若列表过期到已当前版，仍会回 ok true（潜在小文案假成功，非阻塞）。

**小结**：传的是 `第几版`，不是 `会话`；但服务端版本行里的 `会话` 被写到 `节点.会话`。切版本后 `getTree().nodes[].会话` 应等于旧 GET `版本们[].会话`，`当前版`/`当前` 变目标，`版本数` 不变。**旧会话仍在后台跑完**是 host 的明说语义（DSH 不做任何事），不要期待「切版本=停旧版」。

### 2.3 盲验真机（V2）— 只读写 verifier，换版本是写（先记录再换回）

**前置**：一个 `版本数>=2` 的节点（普通/专家；优先**不在做、无人使用**的，别打断正在跑的关键活）。

```js
var P = BpvHost.getProject(); var T = BpvHost.getTree();
var vnode = T.nodes.find(function (n) { return n.版本数 >= 2 && n.状态 !== '在做' && (n.类型 === '普通' || n.类型 === '专家'); })
         || T.nodes.find(function (n) { return n.版本数 >= 2; });
vnode && JSON.stringify({ node_id:vnode.node_id, 号:vnode.号, 当前版:vnode.当前版, 版本数:vnode.版本数, 会话:vnode.会话, 状态:vnode.状态 });
async function 读版(号) {
  var u = '/studio/api/platform?' + new URLSearchParams({ 项目:P, 版本:号 });
  var j = await (await fetch(u, { credentials:'same-origin', cache:'no-store' })).json();
  if (!j.ok) throw new Error(j.message || '版本读失败');
  return j.value.版本们;
}
var vs = await 读版(vnode.号);
JSON.stringify(vs);
```

- 期望只读：`vs` 中 `当前:true` 恰 1 个，其 `会话` === `vnode.会话`；`vs.length === vnode.版本数`。若不等，记下来先别切（列表可能已变/类型过滤不同）。
- 记 `cur = vs.find(v=>v.当前)`，`to = vs.find(v=>!v.当前)`；`cur.第几版` 是原值（回切用）。

**写：切一次（console 等价于 viewer :1314）**

```js
var to = vs.find(function (v) { return !v.当前; });
var cur = vs.find(function (v) { return v.当前; });
var r = await BpvHost.平台操作({ 动作:'切版本', 编号:vnode.号, 第几版: to.第几版 });
JSON.stringify(r);
await BpvHost.loadTree(P);
var n2 = BpvHost.getTree().nodes.find(function (n) { return n.node_id === vnode.node_id; });
JSON.stringify({ ok:r.ok, 去:to.第几版, 期望会话:to.会话,
  后会话:n2.会话, 后当前版:n2.当前版, 后状态:n2.状态, eq:n2.会话 === to.会话 });
var vs2 = await 读版(vnode.号);
JSON.stringify(vs2.map(function (v) { return { 第几版:v.第几版, 会话:v.会话, 当前:v.当前, 在跑:v.在跑 }; }));
```

**V2 PASS 线**：
- `r.ok===true`；
- `n2.会话 === to.会话` **且** `n2.当前版 === to.第几版`（换的是会话指针，不是 UI 假装）；
- `vs2` 的 `当前:true` 变成 `to.第几版`（原 cur 的 当前 变 false）；
- `版本数` 不变；`状态` 记下来即可：它现在按「替换后的当前会话 + 切版本后的状态重算」；**没有**要求它继续在做。
- 「旧版还在跑」：若原版在做，host 设计是让它后台跑完（`启停.js:15`）；真机要证，需要选真正在做节点看旧会话仍 alive，代价大，可只做只读的状态核对，本波不强制。若切之前做过，记录 old 会话是否仍在（未做不写 PASS）。
- **还原**：`await BpvHost.平台操作({动作:'切版本',编号:vnode.号,第几版:cur.第几版}); await BpvHost.loadTree(P);` 然后 `会话===cur.会话`。**不做还原就可能把节点留在旧版；切到新会话后发话会走错上下文**。如原节点 `在做`，先确认是否要选它（优先换没在做的节点）。
- 若 `r.ok false` / `当前`不唯一 / `to` 不存在 /没有 `版本数>=2`：BLOCKED，不要手造版本。
- 真机若想走 UI 而非直调：用 `.version-button` 打开版本 dialog—viewer 的 `开版本` 在闭包里，没 window 暴露；console 只能调 `BpvHost.平台操作`。真 UI 点击只是同一 payload 的发送层；V2 语义核对用 console 就够（「不做 UI 操作」）。

### 2.4 附带观察（不是 K3 待核，未改代码）：切版本没有 W11·P0 的项目快照

- `viewer.html:1311-1318` 的 `切版本` 是 W11 P0「await 后项目复核」家族里没被覆盖的 async 路径（它仍 `await loadTree(streamProject)`，没有 `var 项目=streamProject` / `项目!==streamProject` 守卫）。
- **它不会把旧节点号发到新项目**：`平台操作` 在第一次 `await` 之前就用当时 `streamProject` 拼好 body（`viewer.html:1054-1059`）；所以 POST `项目`=点击时项目。风险只是：等待中点切走时，`loadTree(streamProject)` 读/写当前新项目并在新项目状态栏写「已切到第 N 版：原项目号」；旧项目上的切版本已经生效无提示。W11 的 `loadTree` stale 守卫（`viewer.html:578`）保证不会把旧响应盖新项目。
- 归类：**低危残留，不是本次 P0 的功能破坏，也不是「旧节点号发新项目」；未改**。若后续要做一条 P0 收尾，可照 W11 四路补 `var 项目` 快照 + guard；本轮只记录，不扩 scope。

## 3. 缩略=内核字段（单一事实源）

### 3.1 结论与行号（写→存→树→DOM）

**结论：砖上的缩略＝内核节点表 `缩略` 列的原值。viewer 没有自己从消息里推导「最新一句」，只做 `节.缩略 → 带们[0].二行 → .r2` 的搬运。**

- **写**（每轮自然结束）：`blueprint-defaults/src/记忆/流水.js:77-83` `记一轮` 取本轮最后说 `它说` → :81 `记缩略(根,编号,缩略Of(文))`；`:85-92` `缩略Of` = 第一段、去链接/加粗/代码记号、并一行、超 80 字加省略。DSH 调用于 `blueprint-defaults/src/节点插件.js:433`（`这一轮最后说的(agent)` → `记一轮`）；Codex/Claude 同函数 `外部agent/Codex会话.js:531`、`Claude会话.js:383`。旧「影子写」已由 11-30 改为机械（`流水.js:80` 注释；`blueprint-studio/README.md:16` 仍写「影子写」是**旧文案**，不代表运行代码）。
- **存**：`blueprint-defaults/src/内核/分工表.js:96-104` `记缩略` → `UPDATE "节点" SET "缩略"=?`（只在值变时；顺手写分工表，不记事件）。列定义 `blueprint-defaults/src/内核/库.js:15,40`（`缩略 TEXT`）。
- **出**：`blueprint-studio/src/新名册.js:112` `树Of`：`缩略: 节.缩略 || ''`（其余节点字段同行）；`新名册.js:13` 注释「缩略…机器取每轮最后说的第一段」。
- **台树透传**：`blueprint-canvas/client.js:1722-1738` `台树`：:1726-1734 把 `…节点们` 展开成 `节点`（`…节` 的 spread 在 :1734，`缩略` 未被删/覆盖）；:1738 给每条带 `二行:''`（初始为空）。所以 `BpvHost.getTree().nodes[].缩略` = 内核字段；2.0.10 canvas 无 `缩略` 的其它计算/消费（grep 只命中一个不相关的「缩略图」注释）。
- **viewer 渲染**：`viewer.html:533-540` `renderTree` 回台树后、签检查前；**:540**：`if (节 && 节.缩略 && 节.带们 && 节.带们[0] && !节.带们[0].二行) 节.带们[0].二行 = String(节.缩略);` 只这一句读 `缩略`。之后 `canvas:910-918` 把 `b.二行` 画成 `<div class="r2">`（树卡有状态词时它在 `.node-tree-detail` 内，否则直接 .r2；都仍在 .band 内）。**全仓 assets/viewer 只有 `viewer.html:540` 这一处消费`缩略`（其余是注释/收件箱高度注释）；无第二、无客户端推导。**
- **条件边界**：若将来 `节.带们[0].二行` 已非空（当前台树 :1738 总是空），:540 的 `!…二行` 守卫会让位；非缩略来源；当前所有正常台树没有，不影响结论。`缩略` 是原值（可能 81 字：80 + 「…」；勿断言固定 80）。

### 3.2 真机盲验（V3）— 只读，不改任何状态

1) 从树里找任意 `缩略` 非空的真实节点（无需 UI）：

```js
var T3 = BpvHost.getTree();
var hs = (T3.nodes || []).filter(function (n) { return n.缩略 && !n.灰; })
  .map(function (n) { return { id:n.node_id, 号:n.号, 名字:n.名字, 状态:n.状态, 缩略:n.缩略, 长度:[...n.缩略].length }; });
JSON.stringify(hs.slice(0, 20));
```

- 0 条：**未验（没有缩略可验）**；不把 0 条说成通过。可以等某个节点做完一轮再看（`缩略` 每轮结束更新）；没做真机不改别的事。
- 取一条 `n=hs[0]`：

```js
var h = hs[0]; var b = document.querySelector('#stage .nbrick[data-brick="' + CSS.escape(h.id) + '"]');
var r2 = b && b.querySelector('.band .r2');
JSON.stringify({ 内核缩略:h.缩略, DOM次行:r2 && r2.textContent, 相等:!!r2 && r2.textContent === h.缩略,
  在nodeTreeDetail内:!!(r2 && r2.closest('.node-tree-detail')), band:!!(b && b.querySelector('.band')) });
```

- **V3 PASS 线**：`h.缩略` 与 `T3.nodes` 树里的原值一致（`hs` 就是它）且 `r2.textContent === h.缩略`（DOM 与树原值逐字一致），`r2` 存在；同节点再用 `BpvHost.loadTree(BpvHost.getProject())` 后重读仍相等（树重画线把同一字段搬过去）。
- 0 条缩略 / 无 .r2 / DOM 与树不相等 → 记阻塞/现象。若树 `缩略` 空但 .r2 非空 = 双源（要停）；若 `缩略` 变了而 .r2 不变 = 重渲染断（当前 `treeSig(raw)` 会变，应重渲染）。
- **额外可证（可选）**：在同一次完成轮后，树 `缩略` 与「该轮最后说第一段」肉眼相符；或者终端只读 `信息.db`：`SELECT 编号,缩略 FROM 节点 WHERE 编号=?` → 应与 `BpvHost.getTree().nodes[].缩略` 一致（这一步不在 DevTools，不必做；代码/树/DB 同一列已由上面行号证）。
- 该盲验**读**树/DOM，不调 `平台操作`；可在任意项目安全跑。

## 4. 对话/介入阅读面评估（上游 layout 对话页 vs 我们的「跳 DSH 原生会话」）

### 4.0 结论先说

- **不是「没有数据」**：studio 已有 `GET /studio/api/history?session=<会话号>&要=对话`，返回 session 已 fold 的 entries；DSH client 也有 `sessions.retain` + event window。数据可拿。
- **上游 layout 的「对话页」也不是一个能直接搬进 iframe 的独立模板**：`layout/README.md:60` 开头就写「底层仍用 dsh 的**会话投影、slot、滚动、工具详情、运行条和输入框**」，它只是用 DSH 的原生槽位（`ui-chat` 的 ChatNodeSeat/ChatGroupSeat、main.conversation 等）重排阅读；这些 React/slot 都在 DSH 主窗口里，**不能在 viewer iframe 里直接加载**。所以「把上游对话页搬进 iframe＝完整 parity」不现实。
- **iframe 内可补的最小 M1**：一个新 `viewer-convo.js` 弹层，用既有 `/studio/api/history?...&要=对话` 取 `entries` 里的 `message`（user/assistant，必要时 tool 简讯），只读列最近 N 条 + 「在 DSH 打开」按钮（沿用现有 open-session）。不需要新后端。**只读摘要，不是完整对话页**。
- **不建议/不可做**：完整 parity（流式、灰带过程索引、工具详情折叠、轮尾 metrics、问题卡、材料预览、原生输入/fork…）需要在 iframe 重写一套对话渲染/状态机并绑死 DSH 内部事件；上游自己都要靠 DSH 原生 slots。最省事仍是 **跳 DSH 主视图原生会话**（当前已有）。
- **现状已经有的「介入」碎片**（别当没有）：`viewer.html:1522/1579/1603` 顶栏「对节点说」表单、`assets/viewer-questionnaire.js:1-24`（blueprint.ask → 问卷/approval → `respond`）、`assets/viewer-inbox.js`（收件点行→开节点对话）。所以缺的是**阅读面与它们同屏统一**，不是「完全没有介入」；K3 的对照表以主对话页的完整阅读而言。

### 4.1 现在的链路（我们究竟做了什么）

1. viewer 的「选节点 / 点卡」动作（`viewer.html:1469-1503`；另有 `:1596` 对节点说后的回值）走：
   `window.parent.postMessage({ source:'blueprint-view', type:'open-session', session: String(会话) }, location.origin)`（`:1491`）。
2. 宿主 `client.js:248-258` 收到后：校验 `e.source===iframe.contentWindow` / origin / 协议（`:223-247`），取 `ctxRef.get('uiWorkspace')`，`ws.openSession(session)`（`:256`）→ **把 DSH 主视图（中央对话）切到该会话**。`client.js:191-220` 的 `sessions.list` 订阅随后推 `session-selected` 给 BpvNav 做高亮。
3. iframe 本身**不拿任何消息**：`viewer.html` 只取 `/studio/api/history?...要=树`（树/缩略），`BpvHost` 就这些；没有消息渲染面。阅读在 DSH 主窗口进行（`blueprint-feature-parity.md:54`：「◐ 跳 DSH 主视图会话（原生页面）」）。
4. 对外部节点（codex/claude-code）是另一条路（`viewer-extrun.js` / `/studio/api/external-run?视图=工作`，已有只读运行页）；本节讲 DSH 普通/专家节点。

### 4.2 可用的数据路（具体是什么 API）

#### A. studio 旧「折叠对话」HTTP（iframe 可直接 fetch，同源）

- `blueprint-studio/README.md:16` 附近/`src/index.js:3401-3524`：`GET /studio/api/history?session=<会话号>&要=对话`（也支持 `要=全`，会多 `lineage` 等；`要=对话` 不返 lineage，见 :3502-3505/:3520）。
- 内部 `history()`：`:3441-3451` 先 `eventsOf(chosen)` → `:3464` `fold(events, 我的座位, 要轨迹, 料)` → `:3517-3523` 回 `{ok, session, sessions, 模型, 工作时间, busy, …, entries, stats, undrawn, structural, total}`（fold 的返回 `:2498-2504`）。`要轨迹` 只在 `页=轨迹` 时为 true（`:3403`），所以 `要=对话` 不返 heavy `turns`；也不含 `lineage`。
- `entries` 是已折叠的渲染条目，不是原始 Session 事件（fold `:2341-2504`、`entryOf` `:242` 起）：
  - `{type:'message', message:{role:'user'|'assistant'|..., content:[{type:'text',text}], time, usage}}`（`:258-292`）；
  - `blueprint.tool` / `blueprint.event` / `turn…` 等多类（同一 fold）；`tools/usage`、`stats`。
  - 可用于最小只读：只取 `type==='message'` 的 user/assistant text，用 textContent/pre-wrap 画；不需要解析 raw event。
- 代价/边界（必须如实）：
  - **每次这是整场（全部 events）**：`eventsOf`（`:3248-3256`）拿 `source.events`；没有按消息分页的 `要=对话` 请求参数（`页` 只用于轨迹/身份）。源注释自己说一小时节点约 5000 条、21MB（`:3264`）；重会话要限时/取消，不要开页面就自动轮询。旧结论 `blueprint-b2lite-m2-api.md:89` 已说「整场对话是重量级通道，做摘要得不偿失」——它当时是「摘要需求已被缩略覆盖」；若现在真要做阅读面，这个评估要按 UX 价值 revisit，但 **要选 `要=对话`、按需弹层，不可照搬 upstream 的全量 poll**。
  - 没有流式：它是 committed events 的 fold，所以不能像上游那样实时 token；需要在 `bpv-frame`（树/busy 帧）后 debounce 重取或加手动「刷新」；要实时流需 B 路。
  - 它返回内部 `blueprint.event`（入参提示、结构化了等）；只读 UI 必须过滤/标注为系统事件，不能都当用户/助理发言。
  - 这个接口仍在 studio 里（同一 `/studio/api` 路由）；只读 GET；不是新的公开「会话消息 API」，依赖会随 studio 版本变（当前 2.0.10 实码）。

#### B. DSH client 的 `sessions.retain` 事件窗口（只有宿主 main window 有，需 postMessage 桥）

- DSH 0.3.0-rc.4 的 `@deepseek-ai/dsh-api-session-controller`：
  `client/contract/sessions.ts:76` `sessions.retain(target, options)` → `SessionReference`（`:25`）→ await `reference.ready` → `reference.binding`；`sessions/service.ts:106-114` 的 `SessionBinding` 有 `sessionId/session/eventSource/ctx`。
  `contract/events.ts:109-110` 的 `SessionEventWindow.entries` 是 `SessionEventLikeEntry[]`（`:23`；durable `event` / client transient `event`），可订阅变化。
- 我的宿主 `client.js:197-218` 已经在 `ctx.inject(['sessions'])` 里拿 `scope.get('sessions').list` 做 nav；同一 `ISessions` 对象有 `retain`，能在宿主上使用（source 标签是声明合并的 TypeScript 概念；运行时只是记录计数，JS 可传 `'blueprint-sidebar'`——尚需真机验证 DSH 版是否接受新 label 或只在 TS 上报错）。
- 优点：**实时**（订阅 `eventSource`），能拿全量 session event，未来可接 fold/工具/问题等；缺点：iframe 拿不到 `ctx`，要在 `client.js` 造新 postMessage 协议（当前只有 `session-selected`/`open-session` 两种，`client.js:222-258`），且 **raw `SessionEvent` 不是 `fold` 后的 messages**：需要自己读 `user/message`/`assistant/message`/`tool/*`/metrics，并处理 `loadOlder`/跟随/清理 retain；工作量 > A 路。只建议二阶段，不建议 M1。
- 不能直接 `import` DSH React conversation 到 iframe：`dsh-client-ui-conversation`（`main.conversation`、`SessionProvider`）和 `dsh-client-ui-chat` 是 host 的 React/slot 层；`layout/README:60` 自己就说底层用 DSH 的投影、slot、滚动、工具详情、运行条和输入框（还从 `ui-chat` 搬 ChatNodeSeat/ChatGroupSeat）。iframe 里没有这个 React 树/上下文；试图 `parent.document` 抓 DOM 是高耦合 hack，不做。

### 4.3 能补多少：分层清单

| 层 | 内容 | 在 iframe 可做？ | 数据/代价 |
|---|---|---|---|
| **M0 现状** | 点卡→DSH 主视图原生对话（输入、工具、流式、问题卡全在原处）；对节点说/问卷/收件继续各自开 | — | 0 新代码；仍是两个表面 |
| **M1 只读对话摘录**（最小可行） | 新 `viewer-convo.js`：弹层按 `会话` 取 `/history?...&要=对话`；取 `entries` 里 `type==='message'` 的 user/assistant text，显示最近 N 条（如最后 20–50）；顶部「在 DSH 打开」→ 现有 `postMessage open-session`；可选「刷新」 | **可** | 只读 GET，无新后端；1 个新 viewer 模块，约「一个新模块」量级（设计+写+查+验）；需 abort/seq 防旧响应、开弹层才读、不能锁死 UI；只支持 DSH 节点有 `会话` 的（无会话先走现有开对话） |
| **M1+ 简单介入** | 在 M1 旁加「对节点说」按钮（复用现有 `viewer.html:1522` 表单）；问题/approval 仍交 `viewer-questionnaire`（已有 SSE 问答链路） | **可、但要拼** | 已有动作与模块；真正在对话里显示「问题卡/回答状态」要另外处理 `blueprint.ask` 数据（现有问卷/收件），不是 M1 的只读文本自带 |
| **M2 富只读** | 过程索引/工具调用折叠、轮尾时长/token、Markdown 渲染、材料预览、历史加载 | **理论可，代价高** | 要么自己重写 `fold` 里的 `blueprint.tool/event` 渲染；要么移植上游 `对话.js` 大块 CSS/logic→依赖 DSH React/slots，放不进 iframe |
| **M3 完整 parity** | 原生对话连续正文+灰带过程+轮尾+问题卡+材料+输入/steer，像 upstream | **不建议 iframe 重做** | 需在 host main window 用 DSH 的 conversation slot/React（不是 iframe 内容）；超越本仓库独立模块，且绑 dsh 0.3 API；维护成本大。当前用 DSH 原生主视图已达功能。 |
| **不建议** | 直接抓 `parent.document` 的对话 DOM、或把 `要=全` 全量轮询到 iframe | 不做 | 高耦合/重负载；`要=全` 还会带 lineage 等重字段（`:3520`） |

### 4.4 最小可行方案（若 captain 决定补，只做 M1）

1. **入口**：可在节点信息面板/顶栏加「看对话」小钮，或复用点卡行为的分叉——先只用按钮打开 dialog，不要改 `uiWorkspace.openSession` 的现有主路径。没有 `会话` 的节点提示「还没开对话（先点卡开）」。
2. **取数**：`GET /studio/api/history?session=<node.会话>&要=对话`，`credentials:'same-origin'`、`cache:'no-store'`；检查 `data.ok`、`data.session===node.会话`。不要 `要=全`；不要用 `要=树` 代替。
3. **精简内容**：由 `entries` 过滤 `type==='message'`；user text / assistant text 拼接 content.type==='text'（如果 content 只有非 text 可省略）；跳过 `blueprint.event`/tool/usage；把「…」或未知条目标为「另有工具/系统记录，去 DSH 看」；限制只显示最后 30–50 条，避免 DOM 过大。用 `textContent`（不 innerHTML），`pre-wrap` 保留换行。
4. **刷新**：开窗时取一次；`bpv-frame` 到达（树/状态变了）时 debounce 一次（`排着` 同型），不要 `setInterval`；有 `AbortController` 或请求序号防旧回包；关窗中止。
5. **「在 DSH 打开」**：复用 `window.parent.postMessage({source:'blueprint-view', type:'open-session', session})`（`viewer.html:1491`）→ `client.js:248-258` 的 `uiWorkspace.openSession`。这就是完整原生阅读面的退路，M1 不用重造。
6. **不做**：不写回/不修改会话、不伪造消息、不依赖 `要=全`、不在 iframe 里试图重放 DSH 流式事件；修改意见与回答仍用现有「对节点说」/问卷/收件。

**代价口径**：M1 的量级是「一个新 viewer 模块 + 设计/审/验」；不是「两三天就能 parity 对话页」。真实 `entries` 数据大小需要先在一个已跑会话的 console 里只读跑一下 `fetch(...要=对话).then(r=>r.json()).then(j=>JSON.stringify({n:j.entries?.length,size:...}))` 量一下（未跑）；若达到几 MB，需再加「只取 tail N / 限制刷新」的处理。

### 4.5 一句话给决策

- **要「读得到」**：M1 可做；用现有 `history?要=对话` 就够，不需新后端。
- **要「介入闭环同屏完美」**：当前 iframe 不是正确载体——最省是继续用 DSH 原生主对话（已通）；在 iframe 内做全套是重写上游对话页，成本大且会和 dsh 0.3 的 conversation/slot 内部耦合。
- **本轮只评估，不实现**：没有加 `viewer-convo.js`/入口/HTTP 调用。

## 5. 预注册判据速查（传给盲验者直接抄）

| 号 | 动作（写?） | BLOCKED（不算 FAIL） | PASS（全满足） |
|---|---|---|---|
| **V1** 确认方案不开工 | `BpvHost.平台操作({动作:'确认方案',号})`（写；需测试项目） | 无 `方案们` / 无 `新数>0` / `r.ok:false`（贴 message）| `r.ok`；新节点都找得到且 `状态==='没开始'`、`会话===''`；`stillThere===false`；无 newDoing；2–3s 后仍同；`新节点们` 长度 ≥1 |
| **V2** 版本=切会话 | `BpvHost.平台操作({动作:'切版本',编号,第几版})`（写；切后必回切） | 版本数<2 / `当前` 不唯一 / `r.ok:false` / 无 `to` | `r.ok`；`n2.会话===to.会话`；`n2.当前版===to.第几版`；`vs2` 当前标志翻到 to；版本数不变；回切后 `会话` ===原会话 |
| **V3** 缩略=内核字段 | 无（只读 console） | 全树无 `缩略` 非空节点 | `node.缩略===DOM .r2 textContent`；`.r2` 存在；loadTree 后同一值仍对；无消费 `缩略` 的其它代码 |

- 3 条都不要求跑 UI；都在 viewer iframe 的 DevTools console 语境。V1/V2 的 writing 需要项目/用户同意、测试项目；单只 console 可执行。
- 证据要带：日期/commit/`BpvHost.getProject()`/node_id/号/前值/请求返回/后值（JSON 原样；不要只写“通过了”）。
- **今天(2026-12-22) 本轮没有跑 V1–V3**；本档是「静态 + 可执行计划」，真机状态留空给 next executor。

## 6. 行号索引（本次所读；行号随编辑可能漂）

| 事实 | 位置 |
|---|---|
| K3 待核验项、对话阅读面 gap | docs/k3-core-design-review.md:54,93；docs/blueprint-parity-modules-w12-coreflow.md:15-18 |
| 旧「整场对话=重，不建议」的结论 | docs/blueprint-b2lite-m2-api.md:89（:75-92 缩略/会话简况段） |
| 确认方案 UI / message | assets/viewer-planreview.js:309-323（:314 payload、:316 新们、:318 文案）；建后即读 :58-64 |
| 确认方案 dispatch | 已安装 blueprint-studio/src/平台入口.js:876；闸 :1120-1133 |
| 确认方案 kernel（开节点、改删、确认分工） | blueprint-defaults/src/内核/方案.js:182,185-210（开节点 :198、确认分工 :207） |
| 开节点只 INSERT 不 start | blueprint-defaults/src/内核/节点.js:243-245,268-312 |
| host 确认分工仅 你开口 | blueprint-host/src/启停.js:47,244-249；blueprint-defaults/src/内核/收件.js:132-137；host/README.md:16 |
| 状态表 没开始 | blueprint-studio/src/新名册.js:45-60（:56）；树输出 :112 |
| 上游 确认不是开工 | blueprint-ref/blueprint/packages/host/README.md:16,28；defaults/README.md:17 |
| viewer 版本浮层 / 切版本 | viewer.html:1258-1310（读版本 :1262）/:1311-1318（payload :1314、loadTree :1316）；onOpenVersions :495 |
| 版本视图 | blueprint-studio/src/平台入口.js:295-306（带 `会话` :303）、GET :1085、POST :878-882、语义注释 :407 |
| kernel 切版本 | blueprint-defaults/src/内核/节点.js:854-858 记一版、862-870 版本们、874-887 切版本（DSH 会话 :883、事件 :884）；现在的会话 :850-851 |
| host 切版本对 DSH 不动 | blueprint-host/src/启停.js:15,192-200 |
| 会话号来源 | blueprint-defaults/src/会话器.js:33-36 |
| 切版本没 P0 快照（观察） | viewer.html:1311-1318；对照 平台操作 :1054-1059（项目已拼）、loadTree 守卫 :578 |
| 缩略写入 / 存 | blueprint-defaults/src/记忆/流水.js:77-92（记缩略 :81、缩略Of :85-92）；节点插件.js:433；Codex会话.js:531；Claude会话.js:383；分工表.js:96-104；库.js:15,40 |
| 缩略输出（树）/台树透传 | blueprint-studio/src/新名册.js:13,112；blueprint-canvas/client.js:1734（spread）,1738（二行:''）,910-918（.r2） |
| viewer 缩略渲染（唯一读） | viewer.html:533-540（:540 赋值）；全仓 assets 无其它代码消费 |
| viewer 跳 DSH 原生对话 | viewer.html:1491,1596（postMessage）；client.js:248-258（uiWorkspace.openSession）、191-220（sessions.list 订阅）、223-247（来源校验） |
| 现有介入模块 | viewer.html:1522-1603（对节点说）；assets/viewer-questionnaire.js:1-24（blueprint.ask/respond）；assets/viewer-inbox.js:1-16（收件） |
| 旧 parity「跳 DSH 主视图」 | docs/blueprint-feature-parity.md:54 |
| 上游对话页依赖 dsh slot | blueprint-ref/blueprint/packages/layout/README.md:60（:64 也有对话细节） |
| studio history 要=对话 | 已安装 blueprint-studio/src/index.js:3401-3524（:3402 要对话、:3464 fold、:3517-3523 回包；:3248-3256 eventsOf 全量、:3264 21MB 注释；fold :2341-2504、entryOf :242） |
| DSH sessions 服务/事件窗（0.3.0-rc.4，app.asar） | @deepseek-ai/dsh-api-session-controller/src/client/contract/sessions.ts:25,76；sessions/service.ts:106-114；contract/events.ts:23,109-110 |
| 当前 viewer 已用 sessions 服务 | client.js:197-218 |
| W12 plan 旧行号 | docs/blueprint-parity-modules-w12-coreflow.md:18 写 :538；**本次实际读到 :540**（W11 改动后行号漂了 2，代码点没变） |

### 6.1 本轮执行了什么（只读）

- 读取上述 repo 文件（viewer-planreview / viewer / client / viewer-questionnaire / viewer-inbox / docs）。
- 读已安装 2.0.10 blueprint-studio/defaults/host/canvas 的源码（`/平台入口.js` `/方案.js` `/节点.js` `/启停.js` `/新名册.js` `/流水.js` `/分工表.js` `/index.js` `/canvas client.js`）——只 read/grep。
- 读 DSH 0.3.0-rc.4 的 dsh-api-session-controller 客户端 contract（只读 README/类型——为了给「阅读面」评估定数据来源）。
- 只做过一次本机 HTTP 只读探针（GET /studio/api/history 要=目录）得 401；由此确认「没有 cookie 的外进程不能直接调，必须 viewer 的 same-origin console/宿主 service」。**没有调用任何 POST 平台操作、没有调 any write API、没有操作 UI、没有改代码**。
- 本档 commit 只新增 docs/w12-coreflow-verify.md。
