/* Blueprint 侧栏 viewer 页内导航模块 —— assets/viewer-nav.js（mod/nav 里程碑，BpvNav v1，2026-12-21 writer-c）。

   ── 加载方式（容错）──
   首选：client.js v24 在 iframe load 后同源注入 <script src="/blueprint-view/assets/viewer-nav.js">
   （iframe 源=dsh-app://app 与父页同源，审计 blueprint-b2lite-audit.md D1:133；iframe 无 sandbox，
   postMessage/DOM 均可达）。注入失败（404）时脚本自摘除，本模块不在场，旧协议照常工作。
   也可由任何宿主直接 <script> 引入或控制台手动执行——模块幂等，重复加载只认第一份。
   【如实标注（mod/nav 分支现状）】index.js v22 未挂 /blueprint-view/assets/ 路由：本文件已就位
   但未被伺服，注入会 404（client.js info 级日志可见）；index.js 挂上该路由（一行）即刻生效，
   client.js / viewer.html 均无需再改。

   ── 协议契约（与 client.js v24 宿主侧对端；字面量双侧一致：type='bp-nav'，v=1，targetOrigin=location.origin）──
   页 → 宿主：
     {type:'bp-nav', v:1, action:'open-session', session:string, 项目?:string}
       请宿主把主视图切到该会话。宿主侧做来源校验（event.source=本插件 iframe）+防重入后调
       uiWorkspace.openSession（blueprint-layout/client.js:11141 同款）。单向无回执。
     {type:'bp-nav', v:1, action:'hello'}
       模块就绪握手：宿主收到后把已知的主视图会话补发一条 session-selected（宿主只在会话
       『变化』时推送；iframe 重载会错过期间的变化，hello 补上这个洞）。
   宿主 → 页：
     {type:'bp-nav', v:1, action:'session-selected', session:string|null, 项目?:string(=该会话 cwd)}
       宿主主视图会话变了（session=null 表示主视图当前无会话）。本模块默认高亮
       会话==session 的砖，并把 (session, 项目, highlighted) 广播给订阅者。

   ── 高亮实现（只用官方选中词汇，不碰渲染器内部状态）──
     砖带地址：canvas 包给每条 part 带 data-node=带点处(n,b)（手术副本 client.js:404/:874）——
     有会话的带 data-node=会话号。所以：.band[data-node=会话] → closest('.nbrick') →
     加官方选中类 .sel（砖轮廓）/.selband（带内嵌框），与渲染器 select() 的词汇完全同源
     （canvas 包 client.js:1234-1251）。用户下一次点选时渲染器 select() 开头全清这些类，
     与本模块互不冲突；本模块换高亮/收 null 时也先还掉自己加的类（资源恒有界）。
     会话不在当前树（别的项目的会话/外部程序会话）→ 如实不高亮，返回 false。
     不动镜头：相机（#stage transform）归 viewer 所有，本模块只做视觉高亮不改写视角。

   ── 容错纪律 ──
     顶层零裸语句；一切 DOM/协议访问 try/catch；canvas 包未就绪/独立打开（无宿主）一律降级
     no-op，绝不向 viewer 页抛错——不破坏三层隔离的 iframe 层。 */
(function () {
  'use strict';
  if (window.BpvNav) return; /* 幂等：同一文档重复注入只认第一份 */

  var PROTOCOL = 'bp-nav', VERSION = 1;
  var state = { session: null, 项目: null };
  var listeners = [];
  var marked = []; /* 本次高亮加过的（元素,类）；换/清高亮时先还回去，资源恒有界 */

  function log(text) { try { console.info('[bpv-nav] ' + text); } catch (e) { } }
  function warn(text) { try { console.warn('[bpv-nav] ' + text); } catch (e) { } }

  /* ── 页 → 宿主 ── */
  function send(action, payload) {
    try {
      window.parent.postMessage(Object.assign({ type: PROTOCOL, v: VERSION, action: action }, payload || {}), location.origin);
      return true;
    } catch (error) { warn('postMessage 失败：' + ((error && error.message) || error)); return false; }
  }

  /* ── 高亮（session-selected 的默认行为，也暴露成手动 API）── */
  function clearMark() {
    for (var i = 0; i < marked.length; i++) { try { marked[i].el.classList.remove(marked[i].cls); } catch (e) { } }
    marked = [];
  }
  function mark(el, cls) { try { el.classList.add(cls); marked.push({ el: el, cls: cls }); } catch (e) { } }

  function highlight(session) {
    clearMark();
    state.session = session == null || session === '' ? null : String(session);
    if (state.session == null) return false;
    var root = document.querySelector('.bpc') || document; /* canvas.css 全部 @scope(.bpc) 内 */
    var bands = root.querySelectorAll('.band[data-node]');
    var found = 0;
    for (var i = 0; i < bands.length; i++) {
      if (bands[i].getAttribute('data-node') !== state.session) continue;
      var brick = bands[i].closest('.nbrick');
      if (!brick) continue;
      mark(bands[i], 'selband');
      mark(brick, 'sel');
      found++;
    }
    return found > 0;
  }

  /* ── 宿主 → 页 ── */
  window.addEventListener('message', function (e) {
    try {
      if (e.source !== window.parent) return; /* 只受理宿主（父窗口） */
      var d = e && e.data;
      if (!d || d.type !== PROTOCOL || d.v !== VERSION) return;
      if (d.action !== 'session-selected') return;
      var session = d.session == null ? null : String(d.session);
      state.项目 = d.项目 == null ? null : String(d.项目);
      var found = highlight(session);
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](session, state.项目, found); } catch (err) { warn('订阅者异常：' + ((err && err.message) || err)); }
      }
      log(session ? ('宿主主视图会话 ' + session + (found ? ' → 已高亮' : '（当前树无此砖，未高亮）')) : '宿主主视图无会话 → 清高亮');
    } catch (error) { warn('session-selected 处理失败：' + ((error && error.message) || error)); }
  });

  window.BpvNav = {
    version: VERSION,
    protocol: PROTOCOL,
    state: function () { return { session: state.session, 项目: state.项目 }; },
    /* 页 → 宿主：请求打开会话（宿主侧校验来源+防重入后调 uiWorkspace.openSession；单向无回执）。
       项目 字段可选，用于宿主侧诊断对账。 */
    openSession: function (session, 项目) {
      if (session == null || String(session) === '') return false;
      var payload = { session: String(session) };
      if (项目 != null) payload.项目 = String(项目);
      return send('open-session', payload);
    },
    /* 宿主 → 页订阅：回调 (session, 项目, highlighted)；返回退订函数。
       默认高亮模块自带，订阅只是额外观察口（不给高亮行为加前置条件）。 */
    onSessionSelected: function (fn) {
      if (typeof fn !== 'function') return function () { };
      listeners.push(fn);
      return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
    },
    /* 手动高亮入口（宿主消息之外的程序入口，同一实现；session=null 清高亮） */
    highlight: highlight
  };

  /* 就绪握手：宿主把已知主视图会话补发一条（见协议契约 hello 条目） */
  send('hello', {});
  log('BpvNav v1 就绪（' + (window.parent === window ? '独立打开：无宿主推送，openSession 仍可发' : '宿主导航通道已接') + '）');
})();
