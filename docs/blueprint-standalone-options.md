# 方案组 B：脱离外壳渲染体系的架构选项分析（t3 / standalone-architect）

> 取证日期 2026-12-18，DSH 0.3.0-rc.4，blueprint 全家桶 2.0.10（本地安装于 profiles/desktop/node_modules/@wbohui123/）。
> 所有 file:line 均为本次实读取证，非转述。

## 〇、关键新证（比 t1 简报多出来的硬事实）

F1.【已实测】dsh-app://app 协议是"静态白名单 + 全量转发"双通道：
app.asar/lib/main.js protocol.handle(SCHEME)（≈21555-21650 行）：hostname=app 时，只有
"/"、"/index.html"、"/assets/" 等走本地静态 dist；**其余一切路径（含 /studio/api/*、任何插件挂的前缀路由）
一律 forwardWebRequest() 转发到本地 Host webServer，并自动注入桌面私有鉴权 Cookie**（main.js:21633）。
⇒ 外壳页面里 fetch/iframe/SSE 指向插件自挂路由 = 同源 + 免鉴权；系统浏览器直接访问 = 401（与 v2 实测一致）。
⇒ v2 的 302 问题只存在于 /studio/ 与 /studio/studio.html 这两个路径（blueprint-studio/src/index.js:5276 显式 302→'/'），换成任意别的路径前缀即不存在。

F2.【已实测】插件服务端可挂路由，API 与 blueprint-studio 完全一致可照抄：
blueprint-studio/src/index.js:5268 `ctx.webServer.register({ kind:'prefix', path:'/studio', handler })`，inject=['webServer',...]（index.js:135）。
底层实现 @deepseek-ai/dsh-host-webserver/lib/index.js：register 支持 exact/prefix（:378），还有 registerUpgrade（:392，SSE/WS 可用）、auth 策略 required/anonymous/deny 可按路由声明（:653-659）。

F3.【已实测】"standalone viewer 构建产物"在本机**不存在**：
blueprint-canvas/生成.mjs 引用的 viewer/studio.html、viewer/mirror.css、viewer/mirror-render.js、viewer/界面语言生成.mjs 以及
'blueprint/packages/...' 开发仓路径，解析到 profiles/desktop/viewer 与 profiles/desktop/blueprint——**两者均不存在**（已实测 readdir）。
生成.mjs 是作者的发布期构建脚本（在开发仓跑），不是安装产物；不能"直接 iframe 现成 viewer"。

F4.【已实测】但 client.js（852KB，2026-12-18 构建）内嵌了 standalone viewer 的全部浏览器半：
- 顶层（ModuleLoader.load 之前的 1-1281 行）是普通 var 脚本：界面语言层 + **全局可用的 MirrorRender 工厂**
  （var MirrorRender = function(opts){...}，opts 接 {stage, wires, projectToolbar, onSelect}，实例 setData(T)/render()/select(id)/nodePos(id)）——这正是 studio.html 宿主页用的那一份渲染器；
- install 样式块（id=blueprint-canvas/canvas.css 的 textContent 字面量）内嵌了 studio 的 :root 令牌 + 全部画布/mirror CSS（含 --st-* 系列令牌，已验证安装的任何 @wbohui123 包里都没有独立令牌定义——令牌只随 client.js 走）。
- React 半的 Canvas 组件（client.js:6345）对 dsh 上下文的依赖只有两处 props：useSessions（全包仅 6348 行一处调用，取当前 sessionId）
  和 navigate（8295 行 inject 提供）。数据全部走 HTTP：fetch('/studio/api/rpc'|'/platform'|'/history'|'/node-information'...) + EventSource('/studio/api/stream')。

F5.【已实测】桌面 will-navigate 放行一切 dsh-app: 目标（main.js:26029 附近）；setWindowOpenHandler 未逐行核全 ⇒ "外壳页面 window.open('/插件路由/') 弹独立窗"列为待实测候选。

## B1. iframe 现成 standalone viewer（原设想）

判定：**不可行（按字面）**。viewer/studio.html、mirror-render.js、mirror.css 不随 npm 包安装（F3），没有现成页面可 iframe。
但它的设计思想（宿主页 + MirrorRender + /studio/api 数据）可以被 B2 复活——见 B2-lite。

## B2. 本地插件服务端挂独立页面 ⭐ 推荐主线

机制完全打通：插件 index.js `apply(ctx)` + `inject:['webServer']`，register({kind:'prefix', path:'/blueprint-view'})，
服务端读 node_modules 里 blueprint-canvas/client.js，抽出顶层渲染器段与样式块（F4），托管自写的宿主页。
右栏标签 body 里放 `<iframe src="/blueprint-view/">`（同源、转发自动带 Cookie，F1）。隔离模型：iframe 是独立 document，
脚本崩溃、React 崩、死循环都只死 iframe 本身，外壳零接触——比 Boundary 更硬的隔离。

分两档：

### B2-lite：MirrorRender 只读视图（先落保底）
- 页面：stub `window.__ModuleLoader__={load(){}}` 后 <script src> 引入 client.js（吸收 React 半、只留顶层全局）；
  从 client.js 抽出的 canvas.css 注入；fetch('/studio/api/history?要=树&项目=…') 取服务端已算好的树（blueprint-studio/src/index.js:5287），
  MirrorRender({stage,wires,onSelect}) 渲染。
- 工作量：**1~2 天**（页面 100 行级 + 服务端路由 100 行级 + 抽段脚本）。
- 完整度：树形图纸完整渲染（含状态灯/连线/选中/定位），只读——启停节点、加删节点等操作不可用。
- 脆弱点：树接口字段形状随 blueprint-studio 升级漂移；令牌需自带一套 --st-* 默认值兜底。

### B2-full：iframe 页内跑完整 Canvas（完整度目标）
- 同上挂路由；宿主页额外准备 React/react-dom（从 node_modules 拷 UMD 或 ESM 由路由伺服）+ require 垫片，
  让 ModuleLoader factory 真正执行：apply(ctx) 需要的最小 ctx = { slots:{inject,register,entries}, effect, reflect:{provide}, uiWorkspace:{openSession:noop} }
  （依据 client.js:8283-8297 的 apply 与 inject 列表）；Canvas 以 useSessions=()=>undefined 垫片挂载（F4：全包仅一处调用）。
- 工作量：**3~5 天**（slots 生成器协议是主要未知数，entries/inject 的返回形状要对着 dsh 的 slots 服务实现逆推）。
- 完整度：接近整页接管全功能（画布交互、rpc 操作、SSE 实时）；只是导航/会话联动等外壳能力为 noop。
- 脆弱点：①client.js 是无版本契约的内部结构，2.0.11+ 一个重构即碎（作者明确不适配）；②EventSource 走 dsh-app://app
  自定义 scheme 的流式转发（main.js forwardWebRequest 保留 body 流）设计上成立但**未实测**，是 B2 系第一优先验证项；③slots 垫片遇生成器协议版本变化要跟着修。

## B3. 独立 Electron 窗口 / 系统浏览器

判定：**直接打开不可行**——Host 全端口 cookie 鉴权、loopback 绑定，外部 401（v2 已实测 + main.js 鉴权转发模型佐证）。
变体 B3'：把 B2 的路由 auth 声明为 'anonymous'（webserver :653-659 支持）给系统浏览器开窗——可行但反向引入无鉴权本地端点，
且 /blueprint-view 页面拿不到 than /studio/api（那仍是 required）——数据链路断裂，还得代理 API，安全面扩大。**不推荐**。
真正可取的独立窗口形态是 B4。

## B4. 其它

- **B4-a 外壳 window.open 弹 dsh-app 独立窗**：右栏标签按钮 window.open('/blueprint-view/')，will-navigate 放行 dsh-app（F5），
  独立 BrowserWindow 内同源同鉴权，隔离强于 iframe（进程级独立渲染器）。若 setWindowOpenHandler 放行（待实测，半天），
  这是隔离性与完整度双优的形态；可作 B2 的窗口化升级，不改变服务端任何代码。
- **B4-b DSH 外置工具窗 API**：未发现插件可用的开窗 API（dsh-host-webserver 无窗能力）；不做。

## 结论与推荐（供队长裁决）

1. **推荐 B2（插件服务端挂 /blueprint-view 独立页面 + 右栏标签 iframe），先 B2-lite 一两天内交付只读画布保底，再迭代 B2-full。**
   依据：F1/F2 打通同源免鉴权通道（服务端路由 API 有 blueprint-studio 逐行可照抄的范本）；F4 证明渲染器与样式已随 client.js 分发，
   不依赖缺失的 viewer 目录；iframe 隔离满足硬约束（崩了只死 iframe）。
2. B1 按字面否决（产物不存在）；B3/B3' 否决；B4-a 作为 B2 稳定后的窗口化增强（半天实测 window.open 放行）。
3. 下一步最小实验（半天）：写一个临时插件路由回显 Hello + 在外壳任意 iframe src 指向它，验证 F1 转发与 iframe 可用性；
   随后验证 EventSource('/studio/api/stream') 在 dsh-app 页面内是否持续收流。

## 变更记录
- 2026-12-18 standalone-architect（t3, attempt 4962309b-53da-49f6-95d9-eea8cc4e724f）初版。
