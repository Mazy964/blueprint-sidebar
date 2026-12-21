# P3·K 方向切换（横排／竖排）设计

> 分支 `p3/direction` · 仓库根 master `43b8598`=v35 · 只写本文档（实现交给写任务）。
> 上游取证对象：`C:\Users\Ma Ziyu\.dsh\profiles\desktop\node_modules\@wbohui123\blueprint-canvas\client.js`（下文行号均指该编译产物）。

## 0. 结论摘要（TL;DR）

1. **方向控制不改 viewer.html**：新增 `assets/viewer-direction.js`（defer，v35 挂载点已在 `viewer.html:111` 备好，404 静默），在模块里**包一层 `window.__BpView.排台树`**，读注入的 `方向` 并传 `{...台树规格副本, 方向}`。viewer 的 `排布` 闭包每次调用都现读 `window.__BpView.排台树`（非捕获），所以包装自动生效。
2. **空规格 merge 不安全**（已验证）：`排节点树` 里 `const { 顶, 左, 加号边, 加号缝 } = 规格;`（client.js:2127）**不设默认值**，只传 `{方向}` 会让这 4 个字段变 `undefined` → 布局算出 NaN。必须从 `canvas:1693` 抄全 8 字段的 `台树规格` 副本再 merge 方向。
3. **重排触发需要一处最小接线点**：`loadTree`/SSE/轮询全部走 `renderTree`，而 `renderTree` 有内容签名短路（`viewer.html:523-527`：`current.sig === sig` 即 return，不调 `m.render()`）。方向切换不改变树内容 → 签名不变 → `BpvHost.loadTree()` 触发不了重排。**最小接线**：`BpvHost` 增一个 `重排` 方法（`viewer.html:1724-1725` 追加一行）＝ `mirror.render()` + `requestAnimationFrame(fit)`。
4. **localStorage key 与上游同款**：`blueprint.canvas.direction`，值 `'横' | '竖'`；读不到/坏值/异常一律兜底 `'竖'`（上游 `读图纸方向` client.js:6164-6165 同口径）。

## 1. 上游取证

### 1.1 localStorage key 与读写（client.js:6162-6168）

```js
const 方向键 = 'blueprint.canvas.direction';
function 读图纸方向(storage = globalThis.localStorage) {
  try { return storage?.getItem(方向键) === '横' ? '横' : '竖'; } catch { return '竖'; }
}
function 记图纸方向(方向, storage = globalThis.localStorage) {
  try { storage?.setItem(方向键, 方向 === '横' ? '横' : '竖'); } catch {}
}
```

- **key**：`blueprint.canvas.direction`。
- **取值**：`'横'` 或 `'竖'`；`getItem` 结果严格等于 `'横'` 才算横，其余（`null`/`'竖'`/任何坏值/读异常）都回 `'竖'`。
- 与我们的 viewer iframe 同源（viewer 已用 `localStorage.getItem('bp-view-project')`，`viewer.html:435`），key 与上游共用＝若未来上游整页接管也在同源跑，偏好互通。

### 1.2 按钮（工具条尾部 `.bpc-direction`，client.js:8183-8189）

```js
工具栏 ? h("button", { type: "button", className: "bpc-direction", onClick: 切方向, "aria-pressed": 方向 === '横',
  title: 方向 === '横' ? 译("现在从左往右排，点一下改成从上往下") : 译("现在从上往下排，点一下改成从左往右"),
  "aria-label": 方向 === '横' ? 译("改成从上往下排") : 译("改成从左往右排") },
  h("svg", { viewBox: "0 0 16 16", ..., strokeWidth: 1.2 }, 方向 === '横' ? <横图标 path> : <竖图标 path>),
  h("span", null, 方向 === '横' ? 译("横排") : 译("竖排"))) : null
```

- **位置**：上游在 `bpc-command-tail`（工具条右尾）；我们 viewer 无 canvas React 工具条，改为把钮注入自己的 `<header>`（`viewer.html:301`），排在「收件箱」之后、`<span id="status">` 之前（`viewer.html:309-310` 之间）。
- **文案**：`span` 显示 `横排` / `竖排`（随当前态）；`title`＝“现在从左往右排，点一下改成从上往下”／“现在从上往下排，点一下改成从左往右”；`aria-pressed`＝是否横排。
- **图标**：16×16 svg，`stroke: currentColor`、`strokeWidth:1.2`，两态各一条 `path`（横：左侧竖 1×3 组+右侧横 2×3 组；竖：上方横 1×3 组+下方横 2×3 组，见 client.js:8186-8188 两段 `d`）。viewer 版可照抄这两条 path。

### 1.3 排台树 `规格.方向` 与 `台树规格`

**台树规格（默认规格，client.js:1693）**：
```js
const 台树规格 = { 列缝: 28, 行缝: 28, 层距: 56, 根缝: 56, 顶: 80, 左: 40, 加号边: 18, 加号缝: 5 };
```

**排台树签名与方向判定**：
- `function 排台树(vis, 尺, 规格 = 台树规格, 连线们 = 旧图连线(vis))`（client.js:2069）——第三个参缺省才是 `台树规格`；显式传对象就不会自动合并。
- 方向判定两处：`排独立分支` 里 `const 横 = 规格.方向 === '横';`（client.js:1619）；`排节点树` 里 `const 竖 = (规格.方向 || '竖') !== '横';`（client.js:2126）→ **方向缺省/非 `'横'` 一律竖**。
- 横排的深轴层距走 `规格.横层距 ?? 72`（client.js:2128）；`台树规格` 无 `横层距` 字段 → 横排层距恒 72（上游三种皮肤规格也都不带 `横层距`，同口径）。
- 返回结果带 `方向`（`主.方向 = 横 ? '横' : '竖'`）与 `框们:[]`，渲染器凭 `Array.isArray(宿主?.框们)` 认出台树（client.js:570）。

**上游宿主怎么传规格**：`latest.current.图纸规格 = { ...台树规格, 方向 }`（client.js:6545），排布调用点 `排台树(vis, 尺, current.图纸规格, current.presented?.连线们)`（client.js:7709）——即“完整规格展开 + 方向”的 merge，与我们方案一致。

### 1.4 切换后重排／取景（上游 `切方向`，client.js:6891）

```js
const 切方向 = () => { const 新 = 方向 === '横' ? '竖' : '横'; 记图纸方向(新); set方向(新);
  自动取景Ref.current?.manual(); requestAnimationFrame(() => 看全(latest.current.图纸范围)); };
```

- 三件事：持久化 → 状态翻转触发 React 重排 → 重新取景（横竖切换后树占位横纵对调，不取景会歪在视野外）。
- 我们的对等物：`记方向(新)` → 更新模块内 `方向` → `BpvHost.重排()`（见 §2.6，内部 `mirror.render()` 重跑 `排布` + `requestAnimationFrame(fit)` 重新取景）。

## 2. 我们的实现（assets/viewer-direction.js → window.BpvDirection）

### 2.1 挂载与时机

- viewer.html 已备挂载点（`viewer.html:111`）：`<script defer src="/blueprint-view/assets/viewer-direction.js" onerror="/* P3 模块未合并：静默 */"></script>`。
- 加载顺序：`canvas.js`（同步，`viewer.html:418`，设 `window.__BpView`）→ 内联主脚本（建 `mirror`、设 `window.BpvHost`）→ defer 模块脚本（本文件在此跑）。故本文件执行时 `window.__BpView.排台树` 与 `window.BpvHost` 均已就绪。
- 模块缺席（未合并分支 404）＝ 现有竖排行为不变（零影响）。

### 2.2 包一层 `window.__BpView.排台树`（方向注入，不动 viewer.html）

```js
// viewer-direction.js 核心
const 方向键 = 'blueprint.canvas.direction';
const 台树规格副本 = { 列缝: 28, 行缝: 28, 层距: 56, 根缝: 56, 顶: 80, 左: 40, 加号边: 18, 加号缝: 5 }; // canvas:1693
let 方向 = 读方向();
function 读方向() { try { return localStorage.getItem(方向键) === '横' ? '横' : '竖'; } catch { return '竖'; } }
function 记方向(d) { try { localStorage.setItem(方向键, d === '横' ? '横' : '竖'); } catch {} }

const 原排台树 = window.__BpView && window.__BpView.排台树;
if (typeof 原排台树 === 'function') {
  window.__BpView.排台树 = function (vis, 尺, 规格, 连线们) {
    const 规 = { ...台树规格副本, ...(规格 || {}), 方向 }; // 方向恒末位，本模块永远说了算
    return 原排台树(vis, 尺, 规, 连线们);
  };
}
```

- viewer 的 `排布` 闭包现读 `window.__BpView.排台树(...)`（`viewer.html:493`，非捕获变量）→ 包装后自动走到我们的注入。
- `...(规格 || {})` 兼容未来有人传真规格；`方向` 放最后，保证本模块方向恒生效。

### 2.3 空规格 merge 安全性（验证结论：不安全）

- `排节点树` 直接解构 `const { 顶, 左, 加号边, 加号缝 } = 规格;`（client.js:2127），这 4 个字段**无 `?? 台树规格.x` 兜底**；`列缝/行缝/层距` 只部分兜底（`规格.横层距 ?? 72`、`规格.行缝 ?? 台树规格.行缝`），`根缝`（client.js:1634）无兜底。
- 若只传 `{方向:'横'}`：`顶/左/加号边/加号缝/根缝` 全 `undefined`，坐标运算 NaN，砖位崩坏。
- **必须抄全 8 字段副本**（§2.2 的 `台树规格副本`）再 `{...副本, 方向}`；不依赖上游导出（`台树规格` 是闭包常量，未挂 window）。

### 2.4 按钮注入（header）

- 模块向 `document.querySelector('header')`（`viewer.html:301`）在 `<span id="status">` 之前插入一个 pill 按钮（沿用 viewer 现有 `header button` 样式，无需新 CSS，bpv 设计语言已由 viewer 全局样式覆盖）。
- `id="bpv-direction"`，`aria-pressed`＝`方向==='横'`，`title`/`aria-label` 照抄 §1.2 文案，`span` 文本 `横排`/`竖排`。
- 点击：`方向 = 方向==='横' ? '竖' : '横'; 记方向(方向); 同步按钮态; window.BpvHost?.重排?.();`。

### 2.5 默认值与兜底（未设置→竖；读不到/坏值→竖）

- 首屏无 key → `getItem` 返回 `null` → `null === '横'` 为假 → `'竖'`（与上游 `读图纸方向` 逐字同判）。
- 坏值（如 `'h'`/`'horizontal'`/`'1'`）→ 非严格 `'横'` → `'竖'`。
- `localStorage` 抛异常（隐私模式/禁用）→ catch → `'竖'`；`记方向` 写失败静默吞掉（不阻塞切换，本次会话内仍生效）。

### 2.6 重排触发：最小接线点（viewer.html 一处，跨分支共享）

**问题**：`loadTree`→`renderTree`，而 `renderTree` 有签名短路（`viewer.html:521-527`）：
```js
var needFit = !current || current.key !== projectKey;
var sig = treeSig(raw);
if (!needFit && sig != null && current.sig != null && current.sig === sig) {
  /* 树内容没变 → 直接 return，不 m.render() */
  return true;
}
```
方向切换不改变 raw 树内容 → `sig` 不变 → `BpvHost.loadTree()` / SSE 帧 / 5s 轮询（`viewer.html:607`）全部被短路，**排布不重跑**。

**最小接线**（`viewer.html:1724-1725`，`BpvHost` 追加一个方法）：
```js
window.BpvHost = { getTree: function () { return currentTree; }, getProject: function () { return streamProject; },
  平台操作: 平台操作, loadTree: loadTree, status: status,
  重排: function () { if (mirror) { try { mirror.render(); requestAnimationFrame(fit); }
      catch (e) { status('重排失败：' + (e && e.message), 'error'); } } } };
```
- `mirror.render()`（MirrorRender 内，client.js:488）每次都重跑 `排布(vis, 尺)`（client.js:569）→ 走到被包过的 `排台树` → 用新 `方向`。`mirror`/`fit`/`status` 均在同 IIFE 作用域内（`mirror` 定义于 `viewer.html:423`，`fit` 于 `viewer.html:666`）。
- `requestAnimationFrame(fit)`：横竖切换后树占位横纵对调，`contentBounds()`（`viewer.html:654`）读 DOM 位置 → `fit` 重新取景（对等上游 `切方向` 里的 `看全`）。
- 这是本任务唯一一处跨分支共享改动；方向注入本身（§2.2）仍完全在 assets 文件内。

## 3. 与现有拖节点／加号的关系（v1 不做，注明）

- 上游 `组们`/`前加号们`/`组加号们`/拖放落点（`关系落点Of`/`横向落点`/`竖向落点`，client.js:3571-3584）全部跟 `方向` 走；我们的 viewer 未接拖节点（p1-drag 另模块）与加号本体（表单承载，`viewer.html:816` 加节点表单不走画布落点）。
- 本模块只影响「排台树布局方向」，**不碰**拖放落点、加号方位、独立摆放偏移——这三样在 v1 维持现状（竖排语义）。
- 若后续 p1-drag / addplus 需要跟方向走，届时读同一个 `window.BpvDirection.方向()`（或直接读 localStorage）即可，本设计预留 `window.BpvDirection` 暴露 `方向()` 读取与 `切()` 切换两个接口。

## 4. 验收 K1–K6

| 项 | 判据 | 预期 |
|---|---|---|
| K1 默认竖 | 清 localStorage 的 `blueprint.canvas.direction` 后刷新 viewer | 台树竖排：根在最上一排、树往下长（对照 v32 现状） |
| K2 切横 | 点方向钮 | 记 `blueprint.canvas.direction='横'`；台树变横：根在最左一列、树往右长；按钮 `aria-pressed=true`、文本「横排」 |
| K3 再切竖 | 再点一次 | 记 `'竖'`；回到竖排；`aria-pressed=false`、文本「竖排」 |
| K4 持久化 | 切横后整页刷新（F5） | 无需再点，首屏即横排（读 localStorage） |
| K5 坏值兜底 | 控制台 `localStorage.setItem('blueprint.canvas.direction','歪')` 后刷新 | 回竖排，不报错 |
| K6 重排/取景 | 竖↔横切换 | 砖位即时重排且整图自动取景（不歪出视野、无 NaN 错位）；横竖各连一次切换无残留错位 |

## 5. 盲验姿势（部署后运行验）

1. **预置多根项目**：用现有「新建项目 + 加节点」造 2~3 个根、每根 1~2 层子节点（根并排、有父子连线），保证横竖差异肉眼可辨。
2. **清偏好**：DevTools → `localStorage.removeItem('blueprint.canvas.direction')` → F5 → 记录砖位（K1 竖）。
3. **点钮**：点「横排」→ 截图根是否落到最左一列、连线是否改为右出左进（K2）；DevTools 确认 `localStorage['blueprint.canvas.direction']==='横'`。
4. **F5**：刷新后仍横排（K4）；再点回竖（K3）。
5. **坏值**：`localStorage.setItem('blueprint.canvas.direction','X')` → F5 → 竖（K5）。
6. **取景**：横竖各切一次，确认无砖堆在左上角 0,0、无 NaN 定位（K6；`contentBounds`/`fit` 生效的旁证＝切换后整图仍在视野内）。
7. **模块缺席回归**：临时把 `assets/viewer-direction.js` 改名（404 静默）→ F5 → 竖排行为与 v32 完全一致、无报错（确认零侵入）。

## 6. 变更清单（本分支落盘）

- 本任务仅落盘 **docs/p3-direction-design.md**（本文档）并 commit 到 `p3/direction`。
- 后续写任务产出：`assets/viewer-direction.js`（`window.BpvDirection`）；共享接线：`viewer.html` 的 `BpvHost` 增 `重排`（§2.6，约 1 行）。

## 7. 取证行号索引（client.js / viewer.html）

| 事实 | 位置 |
|---|---|
| `方向键 = 'blueprint.canvas.direction'` | client.js:6163 |
| `读图纸方向` 兜底竖 | client.js:6164-6165 |
| `记图纸方向` | client.js:6167-6168 |
| `台树规格` 8 字段 | client.js:1693 |
| `排台树(vis,尺,规格=台树规格,连线们)` | client.js:2069 |
| `规格.方向 === '横'`（排独立分支） | client.js:1619 |
| `(规格.方向 || '竖') !== '横'`（排节点树） | client.js:2126 |
| `{顶,左,加号边,加号缝} = 规格`（无兜底 → 空规格不安全） | client.js:2127 |
| `规格.横层距 ?? 72` | client.js:2128 |
| `图纸规格 = {...台树规格, 方向}` | client.js:6545 |
| `切方向`（记+翻转+看全） | client.js:6891 |
| 排布调用点 `排台树(vis,尺,current.图纸规格,…)` | client.js:7709 |
| `.bpc-direction` 按钮 | client.js:8183-8189 |
| 渲染器 `排布(vis,尺)` 调用 | client.js:569 |
| viewer `排布` 闭包 `window.__BpView.排台树(vis,尺,undefined,…)` | viewer.html:490-498 |
| viewer 签名短路（阻塞 loadTree 重排） | viewer.html:521-527 |
| viewer `BpvHost`（加 `重排` 的位置） | viewer.html:1724-1725 |
| viewer `fit` / `contentBounds` | viewer.html:654-682 |
| viewer 挂载点 `viewer-direction.js` | viewer.html:111 |
| viewer header（按钮注入点） | viewer.html:301-310 |
