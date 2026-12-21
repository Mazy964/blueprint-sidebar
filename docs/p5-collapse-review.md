# P4·O 子树折叠 code review（p5-collapse-review）

- 审查对象：p5/collapse 分支 diff（基线 d5f5947=v36 → HEAD 18b57ee，含 t71 设计 + t75 实现）
- 审查人：reviewer-ds3；日期：2026-12-21
- 上游取证源：node_modules/@wbohui123/blueprint-canvas/client.js（编译产物，行号实测）
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t75 实现是忠实的最小共享接线：viewer.html 仅改 3 处 opts（子树折叠 true / 记 / onRefold），新增薄模块
assets/viewer-collapse.js（67 行）。上游取证逐条对照真源核验全部属实；折叠正确性（后代砖 + 连线隐藏）、
重渲染后折叠态保持、加号/拖节点兼容面、XSS/无泄漏四项审查轴全部通过。diff 仅 3 文件
（+viewer-collapse.js / +docs/p5-collapse-design.md / viewer.html +13−5），零共享改动越界、零 index.js 改动。

## 1. 上游取证核验（对照 client.js 真源，逐条属实）

| 设计断言 | 真源实测 | 结果 |
|---|---|---|
| 子树折叠 = opts.子树折叠 !== false | client.js:180 | 属实 |
| 记 = opts.记 || {get:()=>null, set:()=>{}} | client.js:192 | 属实 |
| onRefold = opts.onRefold || (()=>{}) | client.js:194 | 属实 |
| 折键 = 'blueprint.fold|' + T.project | client.js:474 | 属实 |
| 折们 每次从 记.get(折键()) 重读、坏 JSON→空 Set | client.js:475 | 属实 |
| 存折 = 记.set(折键(), JSON.stringify([...set])) | client.js:476 | 属实 |
| 总 Blueprint 不折（删其 node_id） | client.js:505 | 属实 |
| walk：折起节点照画、整枝不进 vis（当叶子） | client.js:507-511 | 属实 |
| 排布回调收 vis（剪枝后可见集） | client.js:569 | 属实 |
| 把手条件 子树折叠 && !是Blueprint && 真孩子 | client.js:977 | 属实 |
| .nknot 类名 + shut；title 展开这一枝/把这一枝折起来；▸/▾ | client.js:979-982 | 属实 |
| toggle：折们 add/delete → 存折 → render → onRefold(前,后) | client.js:985-989 | 属实 |
| 连线按「两端都有 pos」过滤（折叠后代无 pos→连线自动消失） | client.js:2094 | 属实 |
| 台树保留 project 字段（T.project 来源） | 台树.js:120 | 属实 |

结论：设计 t71 的上游取证无一处偏差；MirrorRender 确实内置完整折叠（把手/剪枝/持久化/重渲染），
viewer 只需给 opts，无需重写折叠逻辑。

## 2. 实现核验

### 2.1 viewer.html 3 opts（diff +13−5，逐处对照设计 §2）

1. 子树折叠: false → 子树折叠: true —— 正确打开内置折叠。
2. 新增 记: { get(k): localStorage.getItem(k) 包 try, set(k,v): localStorage.setItem 包 try }
   —— 与设计 §2-2「直接 localStorage 直读直写」一致；记 对键无假设（键由 MirrorRender 折键() 传入），
   天然与模块同键，无硬编码风险。
3. onRefold: function(){} → onRefold: function(){ requestAnimationFrame(fit); }
   —— 折叠后 rAF 整图 fit（设计 §2-3 v1 收窄，不做上游屏幕不动动画）；fit 为 IIFE 内函数声明、作用域可达。

### 2.2 模块 assets/viewer-collapse.js（67 行）

- 暴露 window.BpvCollapse = { version, 键, 折们, 存折, 清 }，与设计 §3 逐字一致。
- 键(项目?) = 'blueprint.fold|' + (项目 ?? BpvHost.getProject() ?? '')，前缀逐字等于 client.js:474 的
  'blueprint.fold|'；显式项目参数优先（供 verify/跨模块指定项目）。
- 折们 读 localStorage → JSON.parse → 数组才转 Set；缺键/坏 JSON/非数组 → 空 Set；getItem 与 parse 双层 try。
- 存折(集, 项目?) Array.from(Set|数组) → JSON.stringify → setItem，返回写入后的 Set。
- 清(项目?) removeItem，返回空 Set（不触发重画，见 §5 非阻断标注）。
- 纪律全部落实：幂等（window.BpvCollapse 已有即 return）、BpvHost 缺席 no-op（只查 getProject）、
  顶层 try/catch、localStorage 读/写各包 try、零定时器/EventSource/observer/fetch、不碰 DOM、不另写折叠逻辑。

## 3. 四项审查轴

### 3.1 折叠正确性（后代/连线隐藏）——通过
- 后代砖隐藏：walk（client.js:507-511）折起节点照画、整枝不进 vis → 不进布局、不画砖。
- 连线隐藏：viewer 的 排布 回调把全量 currentTree.连线们 传入 排台树，但 client.js:2094
  「主.线们 = 连线们.filter(({从,到}) => 主.pos[从] && 主.pos[到])」——折叠后代无 pos，与之相连的线被过滤；
  折起卡与父卡的线（两端都有 pos）保留。连线自然跟随，符合设计 §1.3「折起节点当叶子」。
- 排布收 vis（client.js:569）：自定义排台树与折叠剪枝顺序正确（先 walk 剪枝 → vis → 排布(vis)），
  v32 的排台树不受影响；KW=20 把手宽已由 MirrorRender 的 尺 计入（client.js:569 宽/结宽）。

### 3.2 重渲染后折叠态保持（O4）——通过
render() 每次调 折们()（client.js:503）从 记.get（= localStorage）重读 → SSE 重渲染/轮询/切版本
后折叠态天然保持；viewer 的 记 是纯 localStorage 代理，无内存态可失步。

### 3.3 与拖节点/加号兼容（设计 §4，v1 收窄）——通过（如实标注）
- addplus：折叠后代砖不进 DOM → 加号钮对折叠后代不画（本身正确）；折叠的祖先卡仍在、加号照挂（正确）。基本兼容。
- planreview 灰卡审核条 / drag 落点：若目标卡被折叠 → 定位落空。设计 §4 已如实标注为 v1 不改、
  跨模块过滤交后续；实现未越界去动 addplus/planreview/drag（diff 仅 3 文件，无这三者）。
- BpvHost.getTree 仍回全量 currentTree（与 MirrorRender 的 vis 剪枝是两个视图），设计 §4 已声明，模块不试图改写 tree。

### 3.4 XSS / 无泄漏——通过
- 模块零 DOM 写入（无 innerHTML/textContent 注入面）；viewer.html 记 仅 localStorage get/set。
- 零定时器、零 EventSource、零 MutationObserver、零 fetch、零全局监听；无资源泄漏面。
- 顶层 try/catch 兜住初始化；localStorage 各包 try 兜住隐私模式/配额异常。

## 4. 键一致性证明（O4/O5 关键，静态侧闭环）

- viewer.html:515 台树(Object.assign({}, raw, { project: projectKey }))；:539 setData(Object.assign({}, tree, {...}))
  → T.project = projectKey。
- projectKey = renderTree 的 projectPath = selectProject/loadTree 的 streamProject = BpvHost.getProject()。
- 台树.js:120 return { ...tree, project: tree.project ?? '', ... } 保留 project。
- 故 MirrorRender 折键 'blueprint.fold|' + T.project ≡ 模块 键 'blueprint.fold|' + getProject() —— 逐字同键。
- 换项目互不串（O5）由 project 后缀天然保证。

## 5. 非阻断标注（非 findings，如实记录）

1. onRefold=整图 fit：折叠会重置镜头（userCam=false），不保留用户手动缩放平移——设计 §2-3 已声明 v1 收窄，接受。
2. BpvCollapse.清() 只 removeItem、不触发重画；O6 盲验「清() 还原」需调用方再发一次树帧/重排（模块头注释已声明）。
3. planreview/drag 对折叠后代的定位落空留后续顺修（设计 §4 已声明 v1 不改，跨模块协调交队长）。

## 6. 验收判据对位（O1–O6，静态侧；真机/盲验留后续 verify）

| # | 判据 | 静态侧 |
|---|---|---|
| O1 | 非总卡有把手 .nknot、总卡无 | client.js:977（非 Blueprint + 真孩子）、:505（总 Blueprint 不折）→ 成立 |
| O2 | 折起后代消失、连线剩折起卡一条、▾ | walk :507-511 + 连线过滤 :2094 + :982 → 成立 |
| O3 | 展开后代回来、▸ | toggle :985-989 → 成立 |
| O4 | 折叠态本机记、跨 SSE 保持 | 折们每次读 记 :475/:503 → 成立 |
| O5 | 换项目互不串 | 折键带 T.project :474 + 模块同键（§4）→ 成立 |
| O6 | 无回归/资源、清() 还原、diff 仅 3 文件 | 零定时器/EventSource/observer/fetch；diff 3 文件 +158−5 → 成立 |

## 7. 验证命令

- node --check assets/viewer-collapse.js → exit 0
- git diff d5f5947..HEAD --stat → 3 files（viewer-collapse.js +67 / p5-collapse-design.md +80 / viewer.html +13−5）
- git status --porcelain → 干净
