# P2·H 空图首页设计（p2-home-design）

- 日期：2026-12-21；设计人：reviewer（t36）；分支 p2/home（基线 master 9861c28=v34，挂载点 viewer.html:107 已备、404 静默）
- 上游参照：canvas client.js 空图首页 组件（:5174-5519）、canvas README:22（空蓝图上的首页节）、layout client.js（主页蓝图们/onNeedProject，:3264-3343）；本机编译产物行号
- 前置档：blueprint-parity-modules-w2.md（H 首页）、blueprint-feature-parity.md

## 0. 结论一页

**v1 = 空图覆盖卡（标题+加第一个节点+最近三个项目）**：选中项目且 0 节点时，在 #viewport（画布区，**天然不遮 37px 顶部工具条**）盖一张 .bpv-home 卡——上游现役文案两行英文大标题（One blueprint. / The whole picture.，Inter）+一行中文（一张蓝图，掌控全局）+加第一个节点钮（点击=点顶栏既有 加节点 钮，复用整条表单链）+最近三个项目卡（点击=切项目）；第一个节点建好（树推送节点数>0）整片消失。**纯新增 assets/viewer-home.js（window.BpvHome），零共享文件改动**；切项目走 #proj 下拉 DOM（设 value+派 change 事件=复用 viewer 既有 selectProject 链，viewer.html:713/:589）；最近序用模块本地 localStorage 历史（种子=viewer 既有 bp-view-project）+ /api/projects 补齐——**与上游（workspace lastOpenedAt）的偏差如实标注**。onNeedProject **v1 不做**（viewer 是项目先行模型，无项目态已有 #empty 遮罩+新建项目钮，理由见 §4）。

| 范围 | v1 做 | v1 不做（留后） |
|---|---|---|
| 视觉 | 标题三行+CTA+最近卡（.bpv-home-*，--at-* 令牌）；神经网络背景**不搬**（上游现役已不挂，client.js:5179 实证） | 神经网络动画（首页神经网络.js 纯装饰，P2 观感项）；星标/模板两组（上游三组，v1 只最近）；悬停灰树预览（灰树排 :5259）；卡的修改/删除钮（layout:3281-3286） |
| 交互 | 加第一个节点（转发 #addnode click）/点最近卡切项目/新建项目快捷（转发 #create click） | onNeedProject（§4 不做）；模板用例 |

## 1. 上游首页形态取证（①）

| 项 | 上游事实 | 证据 |
|---|---|---|
| 出现条件 | 图纸一个节点都没有（空图 && !templateDraft && !blankPage）→ h(空图首页) | canvas:8249 |
| 消失 | 第一个节点建好整片收起 | canvas:5179 注释 + README:22 |
| 标题 | **两行英文**：One blueprint. / The whole picture.（h1 lang=en 两 span）+**一行中文**：一张蓝图，掌控全局（两 span） | canvas:5500-5502 |
| 中部动作 | 『打开环境』钮（layout 给 打开环境）+ 首节点入口（加第一个节点） | canvas:5503-5507 |
| 项目列 | 左列三组：星标/最近/模板；最近每卡 hover 长出灰树预览；点蓝图卡=开蓝图 | canvas:5175-5178/:5488-5494 |
| 神经网络 | **现役已不挂**（『界面上只有节点、按钮、字和分割线』）——README:22 描述的是旧迭代 | canvas:5179；首页神经网络.js 仍在包内但未挂 |
| 几何 | 卡 216×44/行 52/组头 24（上游整页宽布局）——窄侧栏不适配，v1 自定紧凑几何 | canvas:5182 首页尺寸 |
| 字体 | 英文大标题 Inter（随图纸发布）；v1 用 font-family 栈含 Inter 回退 | README:22 |

## 2. 我们的 v1（②）

### 2.1 出现/消失（判定函数）

`该显示() = BpvHost.getTree() 非null && getTree().nodes.length === 0 && BpvHost.getProject() 非空`（选中了项目且渲染过的树 0 节点——现空态即 status『项目已连接（还没有节点…）』viewer.html:531）。双路触发判一次：①bpv-frame 事件（SSE 树帧，rAF 去抖）②#stage MutationObserver（childList——loadTree 即刻重渲染不经 SSE，照 planreview 模块手法）；非空/换项目/读失败→整片 remove。幂等：显示中且判定未变不重排（树签名门）。

### 2.2 位置与覆盖

- 挂 #viewport 内（absolute inset:0，z-index 高于砖、低于 dialog）——**只盖画布区，顶部 37px 工具条（下拉/适配/刷新/新建项目/加节点/对节点说）完全不被遮**（#viewport 本身 top:37px，viewer.html:52）；空图画布无砖可交互，整盖无损失。
- 视觉：--at-surface-card 玻璃卡居中（复用 .bpv-* 词汇）；标题层级 h1（clamp 字号，窄栏 ~609px 适配）；卡片列竖排（不搬上游左列三组几何）。

### 2.3 内容与动作

| 元素 | 实现 | 备注 |
|---|---|---|
| 大标题 | 两行 span（One blueprint. / The whole picture.，font-family: Inter, system-ui…回退）+ 中文行（一张蓝图，掌控全局） | 文案逐字=canvas:5501-5502 |
| 加第一个节点 | 按钮 → document.getElementById('addnode').click()（转发顶栏既有钮=复用节点表单→POST 加节点→建后即读全链，零新逻辑） | IME/失败重试全继承 |
| 新建项目（次钮） | document.getElementById('create').click() 转发（复用 v20 链：名字框→POST /studio/api/project→自动选中） | 可选，v1 含（一行成本） |
| 最近三个项目 | 卡（名字+路径尾段）→ 切项目：#proj 设 value + dispatchEvent(new Event('change'))——viewer 监听（:713）即走 selectProject（存 localStorage/换流键/loadTree，viewer.html:589-594） | 项目不在下拉（理论不出现——同一 /api/projects 源）→ status warn 不崩 |

### 2.4 最近序（与上游的偏差，如实标注）

- 上游：updated = max(偏好.lastOpenedAt, project.updated)（layout:3290-3294），lastOpenedAt 打开时写（layout:3316-3320）——数据源是 dsh workspace 偏好，**viewer 拿不到**。
- 我们：/blueprint-view/api/projects 回 {projects:[{name,path,hasDb}]}（index.js:99，**readdir 序无最近信息**）。v1 方案：模块维护 localStorage bpv-home-recent（数组 ≤6，{path,name,at}，去重）——每次渲染 tick 读 BpvHost.getProject()，变了就 unshift（覆盖一切切换路径：下拉手选/建项目自动选中/首页卡点击）；种子=viewer 既有 bp-view-project（selectProject 每次写，viewer.html:590）；不足 3 张用 /api/projects（hasDb 过滤）按现序补齐。**口径：本地近似，非上游等价——文档与验收按此写**。

## 3. 模块契约（assets/viewer-home.js）

```js
(function () {
  'use strict';
  if (window.BpvHome) return;          /* 幂等 */
  // BpvHost 缺席 no-op；无 window/document 静默退出
  var el = null, 观察者 = null, 帧去抖 = 0, 见项目 = null;
  function 判定() { /* getTree 0 节点 && getProject 非空 */ }
  function 画() { /* 建/撤 .bpv-home；卡列表=读最近()；点击转发 #addnode/#create/#proj */ }
  window.addEventListener('bpv-frame', function () { 排(); });   /* rAF 去抖 */
  观察者 = new MutationObserver(排); 观察者.observe(stage, { childList: true, subtree: true });
  window.addEventListener('pagehide', 收);                        /* disconnect+撤卡 */
  window.BpvHome = { 版本, show: 画, recent: 读最近 };
})();
```

- 依赖：BpvHost（getTree/getProject/status——不调用 平台操作/loadTree，写动作全转发既有钮）；bpv-frame 事件；/api/projects（自有 fetch，绝对路径+same-origin）。
- 资源红线：**零定时器/零 EventSource/观察者仅 1 个**（stage childList）+pagehide 收；DOM 全 textContent（XSS）；样式自注入 .bpv-home-*（--at-* 令牌+回退）。

## 4. onNeedProject 评估（③）——v1 不做

- 上游链：canvas 平台() POST 加节点/用模板 无 root 时 root = await onNeedProject()（canvas:6593-6594）→ layout 要项目Ref（layout:3324-3327）→ createBlueprintProject() 建项目回路径——**为主页那张空白蓝图（无项目先画图）服务**。
- viewer 模型是**项目先行**：loadProjects 自动选中上次/第一个项目（viewer.html:585）；无项目态=#empty 遮罩+新建项目钮（v20 链已通：建完自动选中 :740-741）；加节点入口恒有项目守卫（『先选中一个项目再加节点』）。**viewer 永远不会处于画着图却没有项目的状态——onNeedProject 无处触发**。
- 结论：**不做**。等价用户旅程已全覆盖（遮罩→新建项目→自动选中→首页→加第一个节点）。若未来出现无项目先画图形态（模板草稿类），再立项。

## 5. 验收判据（预注册冻结）+ 盲验（④）

| # | 判据 | PASS 线 |
|---|---|---|
| H1 | 空项目出首页 | 0 节点项目：#viewport 内出现 .bpv-home；文本含 One blueprint. / The whole picture. / 一张蓝图，掌控全局 / 加第一个节点 / ≤3 张项目卡 |
| H2 | 加第一个节点 | 点 CTA → 既有节点表单出现（名字输入框聚焦）；提交成功 → 树推送后 .bpv-home 整片消失（≤1.25s SSE 窗） |
| H3 | 最近卡切项目 | 点另一项目卡 → #proj 的 value 变为该项目路径、状态栏出现读树…、画布换树；localStorage bpv-home-recent 首位=该项目 |
| H4 | 非空不出 | 有节点项目：.bpv-home 不存在（DOM 断言） |
| H5 | 删光回 home | 把某项目节点全删（既有删除流）→ 树推送 0 节点 → .bpv-home 回来 |
| H6 | 无历史补齐 | 清 localStorage bpv-home-recent 只留 bp-view-project → 首页最近区=上次项目+列表序补齐（≤3，全部 hasDb） |
| H7 | 不遮工具条 | 首页在场时顶栏 加节点/新建项目/刷新 按钮均可点（UIA Invoke 或 DOM click 冒泡不拦截——home 挂 #viewport 不挂 header） |
| H8 | 幂等/资源 | 二次加载不重挂；grep 零 setInterval/EventSource；pagehide 后观察者断开、卡撤 |

**盲验姿势**：UIA 文档树读 .bpv-home 文本与按钮（H1/H2/H7 Invoke）；DOM 断言（DevTools/脚本）核 .bpv-home 存在性（H4/H5/H8）；status pill 文本（读树…/已加节点）辅助 H2/H3；造数=空项目（既有 测试项目 删光节点）+第二个项目（H3 切换目标）。判据跑前冻结，跑后不改口径。

## 6. 边界与共存（⑤）

| 面 | 处理 |
|---|---|
| 非空树 | 判定函数 nodes.length>0 → 撤卡（上游『第一个节点建好整片没了』同语义） |
| 现空态文案 | status『项目已连接（还没有节点…）』（:531）在顶栏不被遮、与首页并存——**不替换不覆盖**（零共享改动的代价=一行状态文案与首页卡同屏，接受） |
| #empty 遮罩 | 不同态（无项目/存储失败）——首页判定要求 getProject() 非空，二者互斥不叠加 |
| 加节点表单 | showNodeName 挂 body（z 高于首页）——CTA 点开照常盖在首页上 |
| dialog 模块们 | .bpv-dialog 挂 body z-index 更高，不受影响 |
| 读树失败 | getTree 不更新（last known）→ 首页维持原判定；loadTree 失败只落 status（既有语义） |
| 5s 轮询/SSE 断线 | 双路触发里 MutationObserver 兜底（loadTree 重渲染即使无 SSE 帧也触发判定） |

## 7. 设计边界声明

- 取证纯源码（canvas/layout/viewer/index 四处逐行），未发请求、未动文件（本档为唯一产出）。
- 两处**实现时定案点**已标注：①窄栏标题字号 clamp 值（writer 目检一次）；②localStorage 历史与 /api/projects 补齐的混合序（§2.4 偏差口径）。
- 与上游的偏差清单（如实）：无神经网络（跟随上游现役）、无星标/模板组、最近序本地近似、无灰树预览、无卡编辑/删除钮——全部 v1 收窄，非缺陷。