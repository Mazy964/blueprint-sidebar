// Blueprint 侧栏入口（本地集成 2026-12-18；v24 = mod/nav 宿主导航深化）。
// v23（12-21 writer，t2，契约=blueprint-b2lite-ops-api.md §2.10 最小协议）：apply 内加 window
//   message 监听，转发 viewer iframe（同源，审计 D1:133）postMessage 的 {source:'blueprint-view',
//   type:'open-session', session} → ctx.get('uiWorkspace').openSession(session)
//   （blueprint-layout/client.js:11141 同款用法；守卫探测，取不到只 diag 不抛——viewer 状态栏
//   用中性口径『已请求打开对话』，是否真切过去由宿主决定）；dispose 里 removeEventListener
//   （C3 约定顺带清理）。架构链（标签→iframe→viewer）一行不动。
// 铁律：画布崩只死右栏标签格，DSH 主界面永远可用
// （三层隔离：本文件 Boundary + iframe 承载 + 服务端 try-catch）。
// 架构（授权基线 blueprint-b2lite-mandate.md，一行不可动）：
//   sidebarRightTabs.register（带 guide 数组）注册右栏标签
//   → sidebar.right.pane.tab 单 key 注册 tab body
//   → 空 props 探测容忍（探测时画 null，不做挂载）
//   → body 经 Boundary 包 iframe /blueprint-view/（绝对路径，同源 dsh-app，鉴权自动带）。
// v24（12-21 writer-c，t8 mod/nav，对端=assets/viewer-nav.js 的 BpvNav v1）：
//   ① 协议版本化：viewer 页 → 宿主 {type:'bp-nav', v:1, action:'open-session', session, 项目?}
//     （BpvNav.openSession 发送）；t2 旧格式 {source:'blueprint-view', type:'open-session',
//     session}（viewer.html v24 内联脚本仍在发）兼容受理——两种格式走同一条来源校验/防重入/diag 链。
//   ② 来源校验（任务①：event.source 属于本插件 iframe 才受理）：CanvasHost 的 iframe 加 ref
//     溯源（src/title/样式/Boundary 包裹原样，渲染结构一行不变）；消息 e.source 必须等于该
//     iframe 的 contentWindow。ref 失联的极端兜底：同源可读且 e.source.location 路径以
//     /blueprint-view/ 开头才受理（该前缀路由只由本插件 index.js 挂载，路径即身份）；
//     再不满足只 diag 不受理。
//   ③ 防重入：同一 session 800ms 窗口内的重复请求合并丢弃（双击/新旧协议并发都算）；
//     openSession 调用带 try/finally 在飞标记。
//   ④ 失败 diag 细分：bp-nav-reject-source/origin/version/payload、open-session-unavailable
//     （uiWorkspace 缺失）、open-session-fail（调用异常）、nav-push-fail（推 iframe 失败）、
//     nav-sessions-*（订阅链异常）；良性事件（防重入合并、模块资产未挂）走 info 级 note()。
//   ⑤ 宿主 → iframe 推送（任务②会话联动）：ctx.inject(['sessions']) 订阅会话清单
//     （blueprint-layout/client.js:6116-6128 同款 list.subscribe+getSnapshot），主视图会话
//     （retainedBy.mainView>0，layout:11142-11143 同款判定）变化时 postMessage
//     {type:'bp-nav', v:1, action:'session-selected', session|null, 项目=该会话 cwd} 给本插件
//     iframe；viewer 页 BpvNav 收到后高亮对应砖（官方 .sel/.selband 词汇）。模块不在场时消息
//     无人收，无害降级。
//   ⑥ hello 握手：BpvNav 就绪时发 {action:'hello'}，宿主把已知主视图会话补发一条（覆盖
//     iframe 重载错过变化推送的场景）。
//   ⑦ 页内模块就位：viewer.html 已 defer 引入 viewer-nav.js（index.js v23 已挂 assets 路由）。
//     宿主 iframe load 后只在文档里没有同 src 的 script 时才兜底注入（F5 预检 → 双载 0）；
//     onerror 自摘除，模块缺席旧协议照常。模块幂等（window.BpvNav）。
//   标签注册逻辑零回归（任务③）：tabDefinition、sidebarRightTabs 注入+幂等注册、
//   sidebar.right.pane.tab 单 key、guide actions 四块一行未动；CanvasHost 仅加 ref。
// v19 变更（对照 blueprint-b2lite-audit.md，只动实现不动架构）：
//   C1 删除 v17 死代码 canvasFrameProps（全文件无调用，防误用误读）；
//   C2 CanvasHost 去掉收而不用的形参（iframe 不消费 slot props）；
//   C3 apply 返回清理函数（与 index.js 同款约定），热卸载时置空 ctxRef，
//       防止 Boundary 的『重新打开标签』调到已卸载的 ctx；
//   头部注释与实际路径对齐（旧注释还在描述 v17 renderSlot 偷挂路径）。
window.__ModuleLoader__.load({
  id: "blueprint-sidebar-entry",
  factory: require => {
    const React = require("react");
    const h = React.createElement;
    const TAB_ID = "blueprint-sidebar-entry";

    /* ── v24 nav 协议常量（与 assets/viewer-nav.js 对端，双侧字面量一致）── */
    const NAV_TYPE = "bp-nav";
    const NAV_VERSION = 1;
    const NAV_SCRIPT_ID = "bp-nav-module";
    const NAV_ASSET = "/blueprint-view/assets/viewer-nav.js";
    const OPEN_DEDUPE_MS = 800; /* 防重入：同一会话重复请求的合并窗口 */

    let ctxRef = null;
    let iframeEl = null;        /* v24：本插件 iframe 元素（ref 溯源，不改变渲染结构） */
    let lastOpen = { session: null, at: 0 }; /* 防重入状态 */
    let openInFlight = false;
    let hostSession = { session: undefined, 项目: undefined }; /* 主视图会话（undefined=未同步过） */

    function diag(event, message, stack) {
      try { console.error("blueprint-sidebar: " + event + " " + message, stack || ""); } catch { }
    }
    function note(event, message) {
      /* v24：良性事件（防重入合并/模块资产未挂）走 info，不占 error 通道 */
      try { console.info("blueprint-sidebar: " + event + " " + message); } catch { }
    }

    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { failed: false, message: "" }; }
      static getDerivedStateFromError(error) {
        diag("boundary", error && error.message, error && error.stack);
        return { failed: true, message: String((error && error.message) || error) };
      }
      render() {
        if (this.state.failed) {
          return h("div", { style: { padding: "24px", font: "13px/1.6 system-ui, sans-serif", color: "#8a1f1f" } },
            h("p", null, "Blueprint 画布出错：" + this.state.message),
            h("button", { type: "button", onClick: () => this.setState({ failed: false, message: "" }), style: { padding: "6px 14px", cursor: "pointer", marginRight: "8px" } }, "重试"),
            h("button", { type: "button", onClick: () => { try { if (ctxRef) ctxRef.sidebarRight.openTab(TAB_ID, { params: {} }); } catch { } }, style: { padding: "6px 14px", cursor: "pointer" } }, "重新打开标签"));
        }
        return this.props.children;
      }
    }

    function CanvasHost() {
      // B2-lite：iframe 承载 /blueprint-view/（绝对路径，dsh-app://app 源下正确；
      // 鉴权由宿主转发层自动带 cookie；viewer 页崩溃只死 iframe，不波及右栏其余标签）。
      // v24：加 ref=rememberIframe 溯源（消息来源校验/反向推送/模块注入用）——src/title/样式原样。
      return h("iframe", {
        src: "/blueprint-view/",
        title: "Blueprint",
        style: { width: "100%", height: "100%", border: "0", display: "block", position: "absolute", inset: 0 },
        ref: rememberIframe
      });
    }

    /* ── v24 nav：iframe 溯源 + 页内模块注入 ── */
    function rememberIframe(el) {
      iframeEl = el || null;
      if (!el) return;
      try {
        if (el.__bpNavHooked) return; /* 同一元素重复挂 ref 只装一次监听 */
        el.__bpNavHooked = true;
        el.addEventListener("load", injectNavModule);
        /* ref 挂上时文档可能已加载完（React 复用节点不重触发 load），补一次 */
        if (el.contentDocument && el.contentDocument.readyState === "complete") injectNavModule();
      } catch (error) { diag("nav-attach-fail", (error && error.message) || String(error), error && error.stack); }
    }

    function injectNavModule() {
      /* 同源（审计 D1:133，iframe 无 sandbox）页内导航模块兜底；viewer.html defer 已带时不注入（F5）。
         index.js v23 已挂 assets 路由；加载失败自摘除并 note，旧协议不受影响。 */
      try {
        const doc = iframeEl && iframeEl.contentDocument;
        if (!doc || !doc.body || doc.getElementById(NAV_SCRIPT_ID)) return;
        if (doc.querySelector('script[src$="viewer-nav.js"]')) return; /* W11·F5：defer 已带 → 不双载 */
        const script = doc.createElement("script");
        script.id = NAV_SCRIPT_ID;
        script.src = NAV_ASSET;
        script.onerror = function () {
          try { script.remove(); } catch { }
          note("nav-module-unavailable", NAV_ASSET + " 加载失败；旧协议不受影响");
        };
        doc.body.appendChild(script);
      } catch (error) { diag("nav-inject-fail", (error && error.message) || String(error), error && error.stack); }
    }

    /* ── v24 nav：消息来源校验（任务①：event.source 属于本插件 iframe 才受理）── */
    function sourceIsOwnViewer(e) {
      try {
        const own = iframeEl && iframeEl.contentWindow;
        if (own) return e.source === own; /* ref 在场：身份不符即拒，不留路径兜底（防冒充） */
        if (e.source && e.source !== window) {
          /* ref 失联的极端兜底：同源可读且路径是本插件 viewer 页（/blueprint-view 前缀路由
             只由本插件 index.js 挂载，路径即身份）；跨源读 location 会抛 → 拒 */
          try { return String(e.source.location.pathname).indexOf("/blueprint-view/") === 0; }
          catch { return false; }
        }
      } catch { }
      return false;
    }

    /* ── v24 nav：宿主 → iframe 推送（任务②会话联动）── */
    function pushSessionSelected(session, 项目) {
      try {
        const win = iframeEl && iframeEl.contentWindow;
        if (!win || !iframeEl.isConnected) return;
        win.postMessage({
          type: NAV_TYPE, v: NAV_VERSION, action: "session-selected",
          session: session == null ? null : String(session),
          项目: 项目 == null ? null : String(项目)
        }, location.origin);
      } catch (error) { diag("nav-push-fail", (error && error.message) || String(error), error && error.stack); }
    }

    function makeSessionSync(list) {
      let last = undefined; /* undefined=未发过首帧；null=主视图无会话（首帧也推，让模块有基线） */
      return function () {
        try {
          const snap = typeof list.getSnapshot === "function" ? list.getSnapshot() : null;
          const byId = (snap && snap.byId) || {};
          let current = null, cwd = null, mainHits = 0;
          /* GLM#6 / W11·P2：用稳定键序（Object.keys.sort），多 mainView 保留时不再依赖 for…in 的对象键序。 */
          for (const key of Object.keys(byId).sort()) {
            const row = byId[key];
            if (row && row.retainedBy && (row.retainedBy.mainView || 0) > 0) {
              mainHits++;
              if (current === null) {
                current = row.id != null ? String(row.id) : key;
                cwd = row.cwd != null ? String(row.cwd) : null;
              }
            }
          }
          if (mainHits > 1) diag("nav-sessions-multi-mainview", "mainView 保留命中 " + mainHits + " 条，取字典序首条 " + current, "");
          if (current === last) return;
          last = current;
          hostSession = { session: current, 项目: cwd };
          pushSessionSelected(current, cwd);
        } catch (error) { diag("nav-sessions-sync-error", (error && error.message) || String(error), error && error.stack); }
      };
    }

    function subscribeSessions() {
      /* blueprint-layout/client.js:6116-6128 同款：inject sessions 服务 + list.subscribe；
         主视图会话判定 = retainedBy.mainView>0（layout:11142-11143 同款）。
         服务缺失/形状变化 → 降级停推送（diag 一条，不影响其余功能）。 */
      try {
        if (!ctxRef || typeof ctxRef.inject !== "function") { diag("nav-sessions-inject-error", "ctx.inject 不可用，联动推送停用", ""); return; }
        ctxRef.inject(["sessions"], scope => {
          try {
            const controller = typeof scope.get === "function" ? scope.get("sessions") : null;
            const list = controller && controller.list;
            if (!list || typeof list.subscribe !== "function" || typeof list.getSnapshot !== "function") {
              diag("nav-sessions-unavailable", "sessions 服务缺 list(subscribe/getSnapshot)，联动推送停用", "");
              return;
            }
            const sync = makeSessionSync(list);
            if (typeof scope.effect === "function") {
              scope.effect(() => {
                const off = list.subscribe(sync);
                sync(); /* 首帧：当前主视图会话（含 null）立即广播一次 */
                return () => { try { if (typeof off === "function") off(); } catch { } };
              });
            } else {
              /* 老宿主无 scope.effect：直接订阅（无卸载清理，闭包有界可接受） */
              list.subscribe(sync);
              sync();
            }
          } catch (error) { diag("nav-sessions-error", (error && error.message) || String(error), error && error.stack); }
        });
      } catch (error) { diag("nav-sessions-inject-error", (error && error.message) || String(error), error && error.stack); }
    }

    /* ── v24 nav：viewer → 宿主（open-session 新旧协议同链 + hello 握手）── */
    function onWindowMessage(e) {
      const d = e && e.data;
      if (!d || typeof d !== "object") return;
      const isNew = d.type === NAV_TYPE;
      const isLegacy = !isNew && d.source === "blueprint-view" && d.type === "open-session";
      if (!isNew && !isLegacy) return;
      if (!sourceIsOwnViewer(e)) { diag("bp-nav-reject-source", "消息来源不是本插件 iframe，已忽略", ""); return; }
      if (e.origin !== location.origin) { diag("bp-nav-reject-origin", "origin 不符（" + e.origin + "），已忽略", ""); return; }
      if (isNew && d.v !== NAV_VERSION) { diag("bp-nav-reject-version", "协议版本不符（v=" + d.v + "），已忽略", ""); return; }
      if (isNew && d.action === "hello") {
        /* 模块就绪握手：把已知主视图会话补发一条（还没同步过就先不回，首帧 sync 会推） */
        if (hostSession.session !== undefined) pushSessionSelected(hostSession.session, hostSession.项目);
        return;
      }
      if (isNew && d.action !== "open-session") return;
      const session = d.session == null ? "" : String(d.session);
      if (!session) { diag("bp-nav-reject-payload", "open-session 缺 session 字段，已忽略", ""); return; }
      const 项目 = isNew && d.项目 != null ? String(d.项目) : null;
      /* 防重入：同一会话窗口内重复请求（双击/新旧协议并发）合并 */
      const now = Date.now();
      if (session === lastOpen.session && now - lastOpen.at < OPEN_DEDUPE_MS) {
        note("open-session-dedupe", "会话 " + session + " 重复请求已合并");
        return;
      }
      if (openInFlight) { note("open-session-dedupe", "上一次 openSession 尚在处理，本次忽略"); return; }
      try {
        const ws = ctxRef && typeof ctxRef.get === "function" ? ctxRef.get("uiWorkspace") : null;
        if (!ws || typeof ws.openSession !== "function") {
          diag("open-session-unavailable", "uiWorkspace 服务不可用（宿主未提供）" + (项目 ? "；项目=" + 项目 : ""), "");
          return;
        }
        lastOpen = { session: session, at: now }; /* W11·F6：ws 可用后才落防重入标记，失败不吞 800ms 内重试 */
        openInFlight = true;
        try { ws.openSession(session); }
        finally { openInFlight = false; }
      } catch (error) { diag("open-session-fail", (error && error.message) || String(error), error && error.stack); }
    }

    function BlueprintTabBody(props) {
      // slots 系统注册/变更时会用空 props 探测渲染条目（已实测）——探测时画 null，不做任何挂载
      if (!props || !props.useTabInfo) return null;
      return h(Boundary, null, h(CanvasHost));
    }

    function GuideAction(props) {
      return h("button", {
        type: "button",
        onClick: () => {
          try { if (ctxRef) ctxRef.sidebarRight.openTab(TAB_ID, { params: {} }); }
          catch (error) { diag("openTab-fail", error && error.message, error && error.stack); }
        },
        style: { display: "block", width: "100%", textAlign: "left", padding: "6px 10px", cursor: "pointer", background: "none", border: "none", color: "inherit", font: "inherit" }
      }, "Blueprint");
    }

    function Icon(props) {
      try {
        const size = (props && props.size) || 16;
        return h("svg", { width: size, height: size, viewBox: "-4 -3 16 16", fill: "none", "aria-hidden": true, focusable: "false" },
          h("path", { d: "M2.4 5H7.5V10H0V0H7V5", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "square", strokeLinejoin: "miter" }));
      } catch { return null; }
    }

    const tabDefinition = {
      id: TAB_ID,
      kind: "blueprint",
      patterns: ["dsh-resource://blueprint/**"],
      priority: "builtin",
      canOpen: () => true,
      title: () => "Blueprint",
      guide: [{
        id: "open-blueprint",
        order: 10,
        title: () => "Blueprint",
        description: () => "打开 Blueprint"
      }]
    };

    return {
      name: "blueprint-sidebar-entry",
      inject: ["slots"],
      apply(ctx) {
        ctxRef = ctx;
        // v24：nav 双向通道——消息受理（onWindowMessage：新旧协议+hello+防重入+diag）、
        // 会话联动订阅（subscribeSessions）、页内模块注入（rememberIframe→injectNavModule）。
        // v23 的 open-session 转发语义完整保留在新链里（旧格式兼容受理）。
        window.addEventListener("message", onWindowMessage);
        subscribeSessions();
        try {
          ctx.inject(["sidebarRightTabs"], scope => {
            try {
              if (scope.sidebarRightTabs.get(TAB_ID)) return; // 幂等守卫
              scope.sidebarRightTabs.register(tabDefinition);
              diag("tabs", "注册成功", "");
            } catch (error) { diag("tab-register-error", error && error.message, error && error.stack); }
          });
        } catch (error) { diag("tabs-inject-error", error && error.message, error && error.stack); }
        try {
          ctx.effect(() => {
            try {
              ctx.slots.inject("sidebar.right.pane.tab", function* () {
                yield ctx.slots.register({ name: "sidebar.right.pane.tab", key: TAB_ID }, BlueprintTabBody);
              });
              diag("pane", "body 双 key 注册完成", "");
            } catch (error) { diag("pane-register-error", error && error.message, error && error.stack); }
          }, "blueprint-sidebar: pane tab");
        } catch (error) { diag("pane-effect-error", error && error.message, error && error.stack); }
        try {
          ctx.effect(() => {
            try {
              ctx.slots.inject("sidebar.right.tab.guide.actions", () =>
                ctx.slots.register({ name: "sidebar.right.tab.guide.actions", id: TAB_ID }, GuideAction));
            } catch (error) { diag("guide-register-error", error && error.message, error && error.stack); }
          }, "blueprint-sidebar: guide action");
        } catch (error) { diag("guide-effect-error", error && error.message, error && error.stack); }
        // C3：宿主按 index.js 同款约定在插件卸载时调用；即便不调用也只是多一个空引用
        return () => {
          window.removeEventListener("message", onWindowMessage);
          ctxRef = null;
          iframeEl = null; /* v24：iframe 溯源引用一并清（load 监听随元素卸载一起消失） */
        };
      }
    };
  }
});
