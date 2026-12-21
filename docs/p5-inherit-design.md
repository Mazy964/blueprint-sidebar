# P4·P 继承上下文设计（加节点表单勾选 → 继承上下文:true）

> 分支 p5/inherit · worktree ..\Blueprint-Sidebar-p5-inherit · 仓库根 master d5f5947=v36 · 只写本文档（实现交给写任务）。
> 上游取证对象：本机 @wbohui123 2.0.10（blueprint-studio/src/平台入口.js、blueprint-host/src/启停.js、blueprint-canvas/加节点.js、blueprint-canvas/台树.js、blueprint-defaults/src/外部agent/目录.js）。

## 0. 一页结论

| 问题 | 定案 |
|---|---|
| 交付物 | 纯新增 assets/viewer-inherit.js（window.BpvInherit v1）+ 一处最小 viewer.html 接线（勾选值进提交体，理由见 §2.3——无法纯 assets 达成） |
| 勾选挂哪 | #node-box（showNodeBox 建的加节点卡片）里、上一层 label 之后、关键信息 label 之前，注入 label#bpv-inherit-wrap 含 input[type=checkbox]#bpv-inherit + 文案「继承上下文（接在上一层后面，从它做完的最后一轮分叉出会话）」 |
| 何时显示 | 上一层非空（#node-parent.value 非空）且父节点非外部类型（父.类型 ∈ 普通/专家）。根层/父是外部节点 → 隐藏（fail-closed） |
| 提交带字段 | 勾选时 body.继承上下文 = true（仅当上一层非空，与上游 加节点要 同判）；不勾选不带 |
| 成功后 status | 「已加节点：N7 名字（接在 X 后面）（继承上下文：已继承/未继承）」——已继承=果.value.继承了===true，未继承===false（上一层没跑完/外部/没会话时 server 回 false，节点照建） |
| 关键结论 | 必须最小接线：viewer 的 addNode 是闭包（未暴露），内部直接调闭包 平台操作（非 BpvHost.平台操作），body 在 addNode 内拼——包装 BpvHost.平台操作 拦不到它；只能改 addNode 加第 7 参 + go() 读 window.BpvInherit.want() |

## 1. 上游取证

### 1.1 live 契约（平台入口.js + 启停.js）

加节点 dispatch（平台入口.js:733-757）：
```
case '加节点': {
  const 从 = 上一层Of(要)
  const 要继承 = 插在前面 == null && 要.继承上下文 === true && 从 && !是外部类型(要.类型)
  ... 开节点(库, { 类型, 名字, 描述, 上一层: 从, ... }) ...
  if (要继承) {
    let 会话 = null
    try { 会话 = await 继承(根, 编号, 从) } catch (e) { ... }
    return { 编号, 继承了: !!会话 }   // 只有要继承才带 继承了 字段
  }
  return { 编号 }                     // 不带继承 → 只有 编号
}
```

- 载荷：{动作:'加节点', ..., 继承上下文:true}；要继承 判据 = 继承上下文===true && 上一层非空 && 新节点非外部类型（平台入口.js:740）。
- 回值：继承时 {编号, 继承了:boolean}；不继承时 {编号}（无 继承了 字段）。
- 继承开对话（启停.js:18-21、:91）：新节点会话从「从」节点做完的最后一轮 dsh 原生 fork（前缀对得上缓存），不叫它跑；继承段不算它自己的（ownEvents 跳过继承前缀），第一轮照放【开场】、点开始送【开工】、状态没开始。
- 分不了（回 null → 继承了:false，节点照建）：从 是外部节点 / 没开过会话 / 还没做完过一轮；新节点是外部节点（这最后一条已被 要继承 的 !是外部类型(要.类型) 挡在门外）。

### 1.2 外部类型判定

- 是外部类型 = 类型 => 跑它的(类型) !== 'dsh'（新名册.js:28）；外部类型键 = codex / claude-code（目录.js:4/:6 的 Agent按类型）。
- 台树节点 类型 已归一化：类型 = 类型们.includes(节.类型) ? 节.类型 : '普通'，类型们 = ['普通','专家', ...外部Agent们.map(项=>项.类型)]（台树.js:15/:49）。
- 本模块判定父外部：父.类型 !== '普通' && 父.类型 !== '专家' → 外部（codex/claude-code 等），隐藏勾选（等价上游 是外部类型，无需引入 跑它的）。

### 1.3 UI 演化（必须如实记）

- README/任务书口径 = 11-23「新建下级节点右上角一个『继承 context』开关」；加节点要 至今仍收 继承上下文 参数（加节点.js:95）并只在 上一层 != null && 继承上下文 时 emit {继承上下文:true}（:105）。
- 现行 2.0.10 代码已把该开关演进成「分支（branch）+ 分支来源」（加节点.js 无 继承上下文 复选框 UI，只剩 分支/分支来源 流），但 live service 仍认 继承上下文:true（平台入口.js:740）。
- 本模块按任务书做「继承上下文」勾选，用现行 live 契约；不做 分支/分支来源/截至 等 12-xx 预览扩展。

## 2. 我们的实现

### 2.1 模块（assets/viewer-inherit.js → window.BpvInherit v1）

- 挂载：viewer.html:116 已备 script defer src=…/viewer-inherit.js onerror=静默（v36 四挂载点之一）。
- 幂等：IIFE 最前 if (window.BpvInherit) return;；host = window.BpvHost 缺席→ no-op return。
- 检测：MutationObserver(document.body, {childList:true}) 抓 #node-box 开/关（同 template/addplus 先例，body 直接子节点）；box 移除→断开引用、序号++。
- 注入：注入(box) 里 if (box.querySelector('#bpv-inherit')) return;（box 级幂等）；造 label#bpv-inherit-wrap.bpv-label（含 input[type=checkbox]#bpv-inherit + 文案），插到 #node-info 的 label（述label）之前（即「上一层」与「关键信息」之间）。
- 显隐同步（同步()）：
  - 显示 = #node-parent.value !== '' && !父外部(父节点)
  - #bpv-inherit-wrap.hidden = !显示
  - if (!显示) 勾选.checked = false（隐藏即清勾选，杜绝「看不见却勾着」）
  - 父节点 = BpvHost.getTree().nodes 里按 #node-parent.value（node_id）找；找不到 → 隐藏（fail-closed）。
  - 触发：#node-parent 的 change 监听（注入时挂一次）+ document click 捕获 queueMicrotask(同步)（补 addplus 直改 sel.value 不发 change 的路，viewer-addplus.js:180-183；与 template 同机制）。
- 对外：window.BpvInherit = { version:1, want: () => 勾选可见 && 勾选.checked }。

### 2.2 勾选与提交字段（最小接线）

结论：不能纯 assets 注入提交字段。理由（取证）：
1. addNode(name,info,parent,模型,类型,大师)（viewer.html:797）是 viewer IIFE 内的闭包，未挂 window/BpvHost；
2. body 在 addNode 内拼（viewer.html:803-807）：var body = {动作:'加节点',名字,上一层:parent||null}; if(info)…; if(模型)…; if(类型)…; if(大师)…;
3. addNode 调的是闭包 平台操作(body)（viewer.html:808），不是 BpvHost.平台操作——模块包装 BpvHost.平台操作 拦不到 addNode 的这次调用；
4. go()（viewer.html:966-985）是 showNodeBox 内的局部闭包，读完字段后 box.remove(); void addNode(...)。

→ 唯一可行且最小：改 viewer.html 两处，让 addNode 接受第 7 参 继承上下文 并由 go() 从模块取勾选态。

接线点 A（go()，viewer.html:984-985）：
```
      var 继承 = !!(window.BpvInherit && typeof window.BpvInherit.want === 'function' && window.BpvInherit.want());
      box.remove();
      void addNode(name, info, parent, 选模型, 类型, 大师, 继承);
```

接线点 B（addNode，viewer.html:797-817）：
```
  async function addNode(name, info, parent, 模型, 类型, 大师, 继承上下文) {
    ...
    if (大师) body.大师 = 大师;
    if (继承上下文) body.继承上下文 = true;          // 新增
    var 果 = await 平台操作(body);
    ...
    var nodeNo = (果.value && 果.value.编号) || '';
    var 继承了 = 继承上下文 ? !!(果.value && 果.value.继承了) : null;   // 新增
    var 读好了 = await loadTree(project);
    if (读好了 && current && current.key === project) {
      status('已加节点：' + (nodeNo ? nodeNo + ' ' : '') + name
        + (parent ? '（接在 ' + parent + ' 后面）' : '')
        + (继承上下文 ? '（继承上下文：' + (继承了 ? '已继承' : '未继承') + '）' : ''), 'success');
    }
  }
```

- 耦合面：viewer 只调 window.BpvInherit.want()（模块缺席/未勾选/隐藏 → false），不硬编码勾选 id——与既有 window.BpvOps2 ? … : undefined 同风格；继承上下文 未勾选时 body 与 v36 逐字节一致（零破坏）。
- 果.value.继承了 为 undefined 时（理论上勾选+父非空则 server 必回 boolean；防御）按 未继承 显示，不崩。

### 2.3 为什么不用「模块自己的提交钮 / 另 POST」

- 另 POST（模块直调 BpvHost.平台操作({动作:'加节点',…继承上下文:true})）需要重实现 go() 的全部字段采集+校验：名字/关键信息/上一层/模型（依赖 viewer 闭包 模型目录缓存 与 找模型，不可达）/类型/大师/思考档位——与 viewer 内部强耦合、脆弱，否决。
- 模块自己的提交钮 = 把「加节点」按钮替换/旁挂，重复整套 addNode 语义，且与 viewer 原按钮争焦点/争 Esc，否决。
- → 最小接线是正确解：viewer 仍是唯一提交路径，模块只提供勾选+want()。

### 2.4 默认值与边界

- 勾选默认不勾（继承是 opt-in，与上游 继承上下文=false 缺省一致）。
- 隐藏即 checked=false（切回根层/切到外部父/关表单，勾选态不残留）。
- 失败重开（viewer.html:811 showNodeBox(name,info,parent,…) 不含勾选态）→ 新 box 重新注入、勾选回到不勾；v1 不保存勾选态（注明，见 §4 P5 备注）。
- 父是外部节点：隐藏勾选（继承必 false，不展示无效开关）。父无会话/没跑完一轮：勾选仍显示，server 回 继承了:false，节点照建（status 如实「未继承」）。
- 资源：1×MutationObserver + 1×#node-parent change 监听（随 box GC）+ 1×document click 捕获（只 queueMicrotask）+ 1×style（可选）；0 setInterval/EventSource/WebSocket/setTimeout/额外 fetch（提交仍走 viewer 的 平台操作，无模块自有 POST）。
- XSS：文案全 textContent；勾选无服务器数据渲染。

## 3. 破坏面（#node-box / addNode 链）

- 不勾选：继承=false → addNode 行为与 v36 完全一致（body 无 继承上下文，status 无「继承上下文：…」后缀）。
- 勾选：仅在 body 增加一个 继承上下文:true 键 + status 增加一个后缀；上一层/名字/模型/类型/大师 逻辑零改动。
- #node-box 字段 / go() 其余逻辑 / showNodeBox 失败重开 / IME / Esc 全部不动；模块只 insert 勾选 + 切 hidden + 读 checked。
- 模块缺席（404 静默）：window.BpvInherit 不存在 → want() 恒 false → 零影响。

## 4. 验收判据 P1–P6（预注册冻结）

| # | 判据 | PASS 线 |
|---|---|---|
| P1 | 语法/所有权/挂载 | node --check assets/viewer-inherit.js exit0（×2）；diff 仅 +assets/viewer-inherit.js + viewer.html 两处接线（§2.2）+ 本设计档；viewer.html:116 挂载行原样 |
| P2 | 勾选显隐 | 根层（parent 空）→ 隐藏；选普通/专家父 → 显示；选外部父 → 隐藏；addplus 直改 value 后微任务 → 正确显隐；隐藏即 checked=false |
| P3 | 提交带字段 | 勾选+父非空 → 平台操作 body 含 继承上下文:true（且无其它新键）；不勾选 → body 无此键 |
| P4 | 成功后 status | 果.value.继承了===true → status 含「继承上下文：已继承」；===false → 「未继承」；不勾选 → status 无此后缀 |
| P5 | 破坏面回归 | 不勾选提交体与 v36 逐键一致；失败重开仍预填名字/上一层/模型/类型/大师；模块缺席时加节点照常（want 恒 false） |
| P6 | 资源/XSS/无泄漏 | 0 setInterval/EventSource/WebSocket/setTimeout；MutationObserver 恰 1（body childList）；0 innerHTML；stale（box 已关/项目已换）不写 DOM |

## 5. 盲验姿势（部署后运行验）

1. 预置：项目里造一个跑过至少一轮的普通节点 A（对 A 说一句并等它回完），再造一个没跑过的普通节点 B；再准备一个空节点 C。
2. 顶栏「加节点」→ #node-box 打开；不选「上一层」（根层）→ 无「继承上下文」勾选（P2）。
3. 「上一层」选 A → 勾选出现；勾上 → 填名字 → 「加节点」。Network 断言：POST /studio/api/platform body 含 继承上下文:true 且 上一层=A；200 {ok:true,value:{编号,继承了:true}}；状态条「…（继承上下文：已继承）」（P3/P4）。新节点卡状态「没开始」，点它进对话可见 A 的历史（fork 成功，旁证）。
4. 「上一层」选 B（没跑过一轮）→ 勾选 → 加节点 → 继承了:false，status「未继承」，节点照样建好（P4 负例）。
5. 「上一层」选 C（空节点/外部节点若有）→ 勾选隐藏（P2）。
6. 不勾选加节点 → Network body 无 继承上下文 键、status 无「继承上下文：」后缀（P3/P5 回归）。
7. 清场：验收新建的节点按既有删除流程处理。

## 6. 变更清单（本分支落盘）

- 本任务仅落盘 docs/p5-inherit-design.md 并 commit 到 p5/inherit。
- 后续写任务：assets/viewer-inherit.js（window.BpvInherit）+ viewer.html 两处最小接线（§2.2）。

## 7. 取证行号索引

| 事实 | 位置 |
|---|---|
| 加节点 要继承 判据 | 平台入口.js:740 |
| 继承回 {编号,继承了} / 不继承回 {编号} | 平台入口.js:754-757 |
| 继承开对话 fork/分不了条件 | 启停.js:18-21（:91 函数签名） |
| 是外部类型 | 新名册.js:28 |
| 外部类型键 codex/claude-code | 目录.js:4/:6 |
| 台树 类型们 归一化 | 台树.js:15/:49 |
| 加节点要 继承上下文 emit | 加节点.js:95/:105 |
| viewer addNode 签名/body | viewer.html:797/:803-807 |
| viewer go() 提交 | viewer.html:966-985 |
| viewer 平台操作（自动带项目） | viewer.html:1035-1042 |
| viewer 挂载点 viewer-inherit.js | viewer.html:116 |
| addplus 直改 parent 无 change | viewer-addplus.js:180-183 |
