/* Blueprint 侧栏 viewer 页内 Esc 停止模块 —— assets/viewer-escstop.js（P4·Q，BpvEscStop v1，2026-12-21 writer-ds3）。
   契约 = docs/p5-escstop-design.md（t73，351 行）。
   加载：viewer.html:117 既有 defer 挂载点（404 静默）；本模块缺席 = v36 原样，零共享改动。
   选中：读官方选中词汇的 DOM —— .nbrick.sel[data-brick]（canvas select(id) 加的；data-brick=node_id）
        ∪ .band[aria-pressed="true"] 的最近 .nbrick（渲染器内部选中的补充信号）→ 对 tree.nodes 的 node_id。
        多候选（宿主 session 高亮 + 上次点选的 .sel 可同时存在）→ 用 BpvNav.state().session ↔ node.会话 仲裁；
        仍歧义 → 不拦。W13·E D2：候选 0 时回退 BpvNav.state().session → tree.nodes 中唯一 会话===session 的节点
        （k3-escux-discussion §3 D2；命中后仍由 可停() 闸，歧义不拦）。不用 viewer 的 最近节点（viewer.html:434 仅表单预填，未暴露）。
   运行：getTree().nodes[].状态 === '在做'（viewer :461/:1105 同判）；先定选中、再筛状态；
        类型只认 普通/专家（外部 run 的 running/kill 专路 v1 不做，见设计 §3.7）。
   停止：BpvHost.平台操作({ 动作:'暂停', 编号:node.号 }) → 成功 loadTree(项目) → status('已暂停：N号','success')；
        失败 status(message,'error')；切项目（getProject() 变了）→ 不读旧树、不写状态。
   键盘：window keydown capture；守卫顺序：启用 → key/repeat/defaultPrevented → IME(isComposing/229/组合中)
        → 修饰键 → fullscreen → 输入目标 → 可见浮层 → 拖节点 .bpv-drag-lift（drag 的 window capture 后注册，
        不让路会被 stopImmediatePropagation 抢掉）→ 选中且在做。全过才 preventDefault+stopImmediatePropagation；
        pending 按 项目|node_id 防连按（重复 Esc 已消费但不重发）。IME 另由 compositionstart/end capture + blur 复位。
   资源：window 4 个常驻监听；零定时器/零 EventSource/零 fetch/零 innerHTML；幂等；enabled(false) 可整模块停用。
   验证口：window.BpvEscStop{version,enabled(),target(),pending()}。 */
(function () {
  'use strict';
  if (window.BpvEscStop) return; /* 幂等：重复加载只认第一份 */

  var VERSION = 1;
  var 启用 = true;
  var 组合中 = false;
  var 挂起 = {};   /* 项目|node_id → true（请求在途） */

  /* 浮层：dialog[open]（viewer 主脚本 + 各模块的 <dialog>）、切换器 overlay [role=dialog] /
     菜单 [role=menu]、ops2 信息卡 .bpv-ops2-info（无 role，特意列出）、[popover]:popover-open、.bpv-dialog 兜底。
     可见判据同上游：不在 [hidden]/[inert]/[aria-hidden="true"] 里且 getClientRects().length > 0。 */
  var 浮层选择器 = 'dialog[open],[role="dialog"],[aria-modal="true"],[role="menu"],[role="listbox"],'
    + '[popover]:popover-open,.bpv-ops2-info,.bpv-switcher,.bpv-switcher-menu,.bpv-dialog';

  function 警(text) { try { console.warn('[bpv-escstop] ' + text); } catch (e) { } }
  function 宿主() { try { return window.BpvHost || null; } catch (e) { return null; } }
  function 可停(node) {
    return !!node && node.状态 === '在做' && (node.类型 === '普通' || node.类型 === '专家');
  }

  /* ── 选中解析（设计 §2.1/§3.2）：先定选中，再看状态 ── */
  function 节点表(tree) {
    var 表 = {};
    var list = (tree && tree.nodes) || [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n && n.node_id != null) 表[String(n.node_id)] = n;
    }
    return 表;
  }

  function 选中候选(tree) {
    var 表 = 节点表(tree);
    var ids = {};
    try {
      var 砖们 = document.querySelectorAll('#stage .nbrick.sel[data-brick]');
      for (var i = 0; i < 砖们.length; i++) {
        var id = 砖们[i].getAttribute('data-brick');
        if (id != null && id !== '') ids[id] = 1;
      }
    } catch (e) { }
    try {
      var 带们 = document.querySelectorAll('#stage .band[aria-pressed="true"]');
      for (var j = 0; j < 带们.length; j++) {
        var 砖 = typeof 带们[j].closest === 'function' ? 带们[j].closest('.nbrick[data-brick]') : null;
        if (!砖) continue;
        var id2 = 砖.getAttribute('data-brick');
        if (id2 != null && id2 !== '') ids[id2] = 1;
      }
    } catch (e) { }
    var 出 = [];
    for (var k in ids) {
      if (Object.prototype.hasOwnProperty.call(ids, k) && 表[k]) 出.push(表[k]);
    }
    return 出;
  }

  function 视图会话() {
    try {
      if (window.BpvNav && typeof window.BpvNav.state === 'function') {
        var st = window.BpvNav.state();
        if (st && st.session != null && st.session !== '') return String(st.session);
      }
    } catch (e) { }
    return null;
  }

  function 同会话唯一(list, s) {
    var 命 = null, 数 = 0;
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n && String(n.会话 == null ? '' : n.会话) === s) { 命 = n; 数++; }
    }
    return 数 === 1 ? 命 : null; /* 0 或歧义 → null（不拦） */
  }

  function 选中节点(tree) {
    var 候选 = 选中候选(tree);
    if (候选.length === 1) return 候选[0];
    var s = 视图会话();
    if (候选.length > 1) {
      /* 两块以上（宿主 session 高亮 与 渲染器 select(selected) 可能各指一个）：用宿主主视图会话仲裁 */
      if (s != null) return 同会话唯一(候选, s);
      return null; /* 歧义 → 不拦（安全） */
    }
    /* W13·E D2（k3-escux-discussion §3 D2）：候选为 0 时回退 BpvNav.state().session，
       在 tree.nodes 找唯一 String(node.会话)===session 的节点；多节点歧义 return null，
       命中后仍由 onKey/只读目标 的 可停() 闸（状态==='在做' && 类型 普通/专家）把关。 */
    if (s != null) return 同会话唯一((tree && tree.nodes) || [], s);
    return null;
  }

  /* ── 守卫 ── */
  function 让路目标(t) {
    try {
      if (!t) return false;
      if (t.isContentEditable === true) return true;
      if (typeof t.closest !== 'function') return false;
      return !!t.closest('input,textarea,select,iframe,[contenteditable=""],[contenteditable="true"],'
        + '[contenteditable="plaintext-only"],.xterm,[data-terminal],[inert]');
    } catch (e) { return false; }
  }

  function 有浮层() {
    var 们;
    try { 们 = document.querySelectorAll(浮层选择器); } catch (e) { return false; }
    for (var i = 0; i < 们.length; i++) {
      var el = 们[i];
      try {
        if (el.closest('[hidden],[inert],[aria-hidden="true"]')) continue;
        if (el.getClientRects().length > 0) return true;
      } catch (err) { }
    }
    return false;
  }

  function 拖拽中() {
    try { return !!document.querySelector('.bpv-drag-lift'); } catch (e) { return false; }
  }

  /* ── 停止（设计 §3.4）── */
  async function 停(项目, 号, key) {
    try {
      var h = 宿主();
      if (!h) return;
      if (typeof h.status === 'function') h.status('正在暂停 ' + 号 + '…', 'running');
      var 果 = await h.平台操作({ 动作: '暂停', 编号: 号 });
      if (h.getProject() !== 项目) return; /* 切项目了：不写状态、不读旧树 */
      if (!果 || !果.ok) {
        if (typeof h.status === 'function') h.status((果 && 果.message) || '暂停失败', 'error');
        return;
      }
      var 读好 = await h.loadTree(项目);
      if (h.getProject() !== 项目) return;
      if (读好 && typeof h.status === 'function') h.status('已暂停：' + 号, 'success');
    } catch (e) {
      try {
        var h2 = 宿主();
        if (h2 && typeof h2.getProject === 'function' && h2.getProject() === 项目 && typeof h2.status === 'function') {
          h2.status('暂停失败：' + ((e && e.message) || e), 'error');
        }
      } catch (e2) { }
      警('停止失败：' + ((e && e.message) || e));
    } finally {
      delete 挂起[key];
    }
  }

  /* ── keydown（window capture；设计 §3.3 的守卫顺序）── */
  function onKey(e) {
    if (!启用) return;
    if (!e || e.key !== 'Escape') return;
    if (e.defaultPrevented || e.repeat) return;
    if (e.isComposing || 组合中 || e.keyCode === 229) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    try { if (document.fullscreenElement) return; } catch (e0) { }
    if (让路目标(e.target)) return;
    if (有浮层()) return;
    if (拖拽中()) return;
    var h = 宿主();
    if (!h || typeof h.平台操作 !== 'function' || typeof h.loadTree !== 'function') return;
    var 项目, tree;
    try { 项目 = h.getProject(); tree = 项目 ? h.getTree() : null; } catch (e1) { return; }
    if (!项目 || !tree) return;
    var node = 选中节点(tree);
    if (!node || !可停(node)) return;
    var 号 = String(node.号 == null ? node.node_id : node.号);
    var key = String(项目) + '|' + String(node.node_id);
    e.preventDefault();
    e.stopImmediatePropagation();
    if (挂起[key]) return; /* 防连按：重复 Esc 已消费、不重发（上游同款：先消费再判 pending） */
    挂起[key] = true;
    void 停(项目, 号, key);
  }

  function onCompositionStart() { 组合中 = true; }
  function onCompositionEnd() { 组合中 = false; }
  function onBlur() { 组合中 = false; }

  function 只读目标() {
    try {
      if (!启用) return null;
      var h = 宿主();
      if (!h || typeof h.getProject !== 'function' || typeof h.getTree !== 'function') return null;
      var 项目 = h.getProject();
      if (!项目) return null;
      var tree = h.getTree();
      if (!tree) return null;
      var node = 选中节点(tree);
      if (!node || !可停(node)) return null;
      return { 号: String(node.号 == null ? node.node_id : node.号), node_id: String(node.node_id) };
    } catch (e) { return null; }
  }

  /* ── 对外 API（验证口）── */
  window.BpvEscStop = {
    version: VERSION,
    enabled: function (v) { if (v === undefined) return 启用; 启用 = !!v; return 启用; },
    target: 只读目标,
    pending: function () { return Object.keys(挂起); }
  };

  /* ── 挂载（BpvHost 不在 → no-op，不注册监听）── */
  var 初始宿主 = 宿主();
  if (!初始宿主 || typeof 初始宿主.平台操作 !== 'function' || typeof 初始宿主.loadTree !== 'function') {
    警('BpvHost 未就绪（独立打开/主脚本未加载）：Esc 停止模块 no-op');
    return;
  }
  try {
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('compositionstart', onCompositionStart, true);
    window.addEventListener('compositionend', onCompositionEnd, true);
    window.addEventListener('blur', onBlur);
  } catch (e) {
    警('监听注册失败：' + ((e && e.message) || e));
  }
})();
