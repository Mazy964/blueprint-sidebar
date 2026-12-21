// Blueprint 侧栏入口（本地集成 2026-12-18；v23 = 节点操作里程碑配套）。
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

    let ctxRef = null;

    function diag(event, message, stack) {
      try { console.error("blueprint-sidebar: " + event + " " + message, stack || ""); } catch { }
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
      return h("iframe", {
        src: "/blueprint-view/",
        title: "Blueprint",
        style: { width: "100%", height: "100%", border: "0", display: "block", position: "absolute", inset: 0 }
      });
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
        // v23：viewer 的『点卡开对话』导航转发（ops-api §2.10；postMessage 单向无回执）。
        const onOpenSession = e => {
          const d = e && e.data;
          if (!d || d.source !== "blueprint-view" || d.type !== "open-session" || !d.session) return;
          try {
            const ws = ctxRef && typeof ctxRef.get === "function" ? ctxRef.get("uiWorkspace") : null;
            if (ws && typeof ws.openSession === "function") ws.openSession(String(d.session));
            else diag("open-session-unavailable", "uiWorkspace 服务不可用（宿主未提供）", "");
          } catch (error) { diag("open-session-fail", error && error.message, error && error.stack); }
        };
        window.addEventListener("message", onOpenSession);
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
        return () => { window.removeEventListener("message", onOpenSession); ctxRef = null; };
      }
    };
  }
});
