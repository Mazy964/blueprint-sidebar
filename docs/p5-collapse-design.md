# P4·O 子树折叠设计（viewer-collapse.js）

- 模块：O 子树折叠（卡上折叠把手 → 隐藏后代+连线，折叠态本机记）
- 分支/worktree：p5/collapse · Blueprint-Sidebar-p5-collapse（基线 master d5f5947=v36）
- 设计人：reviewer-ds；日期：2026-12-21
- 上游：node_modules/@wbohui123/blueprint-canvas/client.js（MirrorRender 内部分叉结）。行号均为本机编译产物。

## 0. 结论一页

**MirrorRender 本身内置子树折叠**，无需 viewer 侧重写折叠逻辑。折叠把手（.nknot ▸/▾）、折叠态（折们 Set）、后代/连线剪枝（walk 不递归）、持久化（记）全在 MirrorRender 内，由 3 个 opts 驱动。我们当前 viewer 传 `子树折叠: false` 把它关了。

**v1 = 最小共享接线（viewer.html 3 处 opts）+ 薄模块**：① `子树折叠: false`→`true`；② 加 `记`（localStorage，键 `blueprint.fold|<项目路径>`，值=折起 node_id 的 JSON 数组）；③ `onRefold` 空实现→`requestAnimationFrame(fit)`（折叠后重取景）。薄模块 assets/viewer-collapse.js 只暴露 `window.BpvCollapse`（折们/存折/清/键/version）读写同一 localStorage 键，供 verify 断言/清态与跨模块读折起集合；折叠 DOM/UI/状态全交给 MirrorRender。

## 1. 上游取证（MirrorRender 分叉结，client.js）

### 1.1 三个 opts
- `子树折叠 = opts.子树折叠 !== false`（client.js:180）——默认开；传 false 关（viewer 现在就是传 false，viewer.html:458）。
- `记 = opts.记 || {get:()=>null, set:()=>{}}`（:192）——折叠态本机存储，{get(key),set(key,value)}。
- `onRefold = opts.onRefold || (()=>{})`（:194）——折叠后回调，参 (前,后)=该砖折叠前后的树坐标（供宿主做屏幕不动动画/取景）。

### 1.2 折叠态存哪
- `折键 = () => 'blueprint.fold|' + T.project`（:474）——键带项目，换项目互不串。
- `折们 = () => 子树折叠 ? new Set(JSON.parse(记.get(折键())||'[]')) : new Set()`（:475）——**只存折起的 node_id，不存内容**（:472）。
- `存折 = set => 记.set(折键(), JSON.stringify([...set]))`（:476）。

### 1.3 折叠后怎么画（隐藏后代+连线）
- `render()` 里 `折 = 折们()`（:503），总 Blueprint 不折（:505 删掉它的 node_id）。
- `walk(id)`（:507-511）：`vis.push(n); if(!折.has(id)) 递归 children`——折起的节点照画，其整枝不进 `vis` → 不进布局、不画后代砖，**连线自然跟随（布局把折起节点当叶子）**。

### 1.4 折叠把手与按钮
- `.nknot`（div，role=button，tabIndex=0）：贴砖右侧、跟砖一样高，宽 KW=20（子树折叠 ? 20 : 0，:361）。文案 ▸=展开 / ▾=折起，title=展开这一枝/把这一枝折起来（:977-982）。
- 只有非 Blueprint 且有真孩子的节点才画把手（:977）。
- 点击/Enter/空格 toggle（:983-994）：`折们()`→add/delete node_id→`存折(新)`→`render()`→`onRefold(前,后)`。

## 2. 最小共享接线（viewer.html，3 处 opts）

MirrorRender 在 viewer.html 内联主脚本 ensureMirror() 创建（先于 defer 模块），opts 必须在该处给。改动 3 处：

| 处 | 现 | 改 |
|---|---|---|
| 1 | `子树折叠: false`（viewer.html:458） | `子树折叠: true`（或删该字段=默认 true） |
| 2 | （无 记） | `记: { get: 读折叠, set: 写折叠 }`（localStorage，读 `blueprint.fold|`+streamProject 前缀原样 get/set；或直接 {get:k=>localStorage.getItem(k), set:(k,v)=>localStorage.setItem(k,v)}） |
| 3 | `onRefold: function () {}`（:488） | `onRefold: function () { requestAnimationFrame(fit); }`（折叠后重取景；v1 不做上游的屏幕不动动画，整图 fit） |

记 的对象可在 viewer.html 内联（IIFE 内，localStorage 直读直写），也可由模块注入——但 MirrorRender 创建时机在模块之前，故**记 必须内联在 viewer.html**；模块读同一 localStorage 键提供 API 面。

## 3. 模块 assets/viewer-collapse.js（薄）

- 折叠 DOM/状态全在 MirrorRender，模块不碰 DOM、不重排、不另写折叠逻辑。
- 只暴露：`window.BpvCollapse = { 键(项目), 折们(), 存折(set), 清(), version }`——读写与 viewer.html 相同的 localStorage 键（`blueprint.fold|<项目>`）。
- 用途：① verify 断言折叠态（折们 含/不含某 node_id）；② 清态（验收还原）；③ 供后续模块（addplus/planreview/drag）读折起集合做过滤（跨模块协调，见 §4）。
- 纪律：零定时器/零 EventSource/零 observer/零 fetch；幂等；BpvHost 只用 getProject（拼键）；顶层 try/catch。

## 4. 折叠态保持 / 兼容面

- **SSE 重渲染后保持**：renderTree→mirror.setData→render 每次 `折们()` 从 `记`（localStorage）重读 → 折叠态天然跨渲染保持（MirrorRender 内置）。✅
- **跨模块兼容（如实标注）**：折叠后后代砖不进 DOM（不在 layout）。按 currentTree 全量渲染的模块会受影响：
  - addplus（卡下加号）：折叠砖不在 DOM → 加号钮对折叠后代不画（本身正确）；折叠的祖先卡仍在，加号照挂（正确）。基本兼容。
  - planreview（灰卡审核条）：方案灰卡若被折叠 → 灰卡砖不在 DOM → 审核条定位落空。方案灰卡多为根层/顶层，少被折叠；边缘情况。
  - drag（拖落点）：按 currentTree 全量算落点 → 折叠后代无砖 → 落点落空。
- v1 收窄：折叠模块只暴露 `BpvCollapse.折们()`，**不改 addplus/planreview/drag**；三者对折叠后代的定位落空留作后续顺修（需它们读折们过滤，跨模块协调交队长）。
- 折叠态与 BpvHost.getTree()：getTree 仍回全量 currentTree（含折叠后代），与 MirrorRender 的 vis 剪枝是两个视图；模块不试图把折叠反映进 tree。

## 5. 验收判据（预注册冻结）+ 盲验

| # | 判据 | 盲验姿势 |
|---|---|---|
| O1 | 有子节点的非总卡出现折叠把手 .nknot（▸/▾） | 文档树 stage 下 .nbrick 旁 .nknot 存在；总 Blueprint 卡无把手 |
| O2 | 点把手折起 → 后代砖消失、连线只剩折起卡一条、把手变 ▾ | 点某卡 ▸ → 其子/孙 .nbrick 从 DOM 消失；把手 textContent=▾；title=展开这一枝 |
| O3 | 再点展开 → 后代回来、把手变 ▸ | 点 ▾ → 后代 .nbrick 回 DOM |
| O4 | 折叠态本机记、跨 SSE 重渲染保持 | 折起后触发一次树变更（对节点说/标记）→ SSE 重渲染后该枝仍折起（localStorage `blueprint.fold|` 含该 node_id） |
| O5 | 换项目互不串 | A 项目折起 N1 → 切 B 项目 → B 不折叠；切回 A → N1 仍折起 |
| O6 | 无回归/资源 | 折叠不影响启停/标记/删除/加节点；`BpvCollapse.清()` 还原；零定时器/EventSource/observer；diff 仅 +viewer-collapse.js + viewer.html 3 opts |

## 6. 给 writer 的实现要点
1. viewer.html 三处 opts（§2）；记 内联 localStorage 直读直写。
2. 模块薄：window.BpvCollapse 读同一 localStorage 键；不碰 MirrorRender/DOM。
3. 不引第三方、不跑 pnpm；BpvHost 缺席 no-op、幂等、顶层 try/catch。
4. 折叠把手/折叠逻辑/持久化全复用 MirrorRender，不重写。
5. v1 不改 addplus/planreview/drag（兼容面见 §4，跨模块过滤交后续顺修）。
