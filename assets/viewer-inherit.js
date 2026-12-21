/* Blueprint 侧栏 viewer 页内模块·继承上下文（P4·P，assets/viewer-inherit.js，window.BpvInherit v1，2026-12-21 writer-ds，t76）。
   契约 = docs/p5-inherit-design.md（t72）。上游 live 契约：平台入口.js:740 要继承 =
   继承上下文===true && 上一层非空 && 新节点非外部类型；:754-757 继承回 {编号, 继承了}，不继承回 {编号}。
   做法：MutationObserver(document.body childList) 抓 #node-box，在 #node-info 的 label（「关键信息」）之前
   注入 label#bpv-inherit-wrap.bpv-label（input#bpv-inherit checkbox + 文案「继承上下文（…）」）。
   显隐：仅 #node-parent.value 非空且父节点 类型∈{普通,专家}（且非灰/队员/待删）时显示；否则 hidden 并清勾选（fail-closed）。
   触发：注入时挂 #node-parent 的 change + 1 个 document click 捕获 queueMicrotask 复算
   （补 addplus 直改 select.value 不发 change 的路，viewer-addplus.js:180-183）。
   对外只有 window.BpvInherit = { version: 1, want() }：want = 勾选可见（同步后） && 勾选.checked。
   viewer.html 的最小接线（t76 两处）：addNode 第 7 参 继承上下文 → body.继承上下文 = true（仅勾选时）→
   读 果.value.继承了 进 status；go() 在 box.remove() 之前调 window.BpvInherit.want() 传第 7 参。
   资源：1 style（可选）、1 MutationObserver、1 document click 捕获、每只 box 1 次 change 监听（随 box 回收）；
   无定时器/EventSource/WebSocket/额外 fetch；全 textContent（无服务器数据渲染）。幂等：window.BpvInherit 已存在即 return。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvInherit) return; /* 幂等：同一文档重复注入只认第一份 */

  var host = window.BpvHost;
  if (!host || typeof host.getTree !== 'function') {
    try { console.warn('[bpv-inherit] BpvHost 不在（独立打开/主脚本未就绪）：no-op'); } catch (e) { }
    return;
  }

  var VERSION = 1;
  var 当前框 = null;   /* 当前已注入的 #node-box */
  var 勾 = null;       /* input#bpv-inherit */
  var 包 = null;       /* label#bpv-inherit-wrap */
  var 观察 = null;     /* 唯一 MutationObserver(document.body childList) */
  var 排队 = false;    /* click 微任务合并旗标 */

  function 警(text) { try { console.warn('[bpv-inherit] ' + text); } catch (e) { } }

  function 注样式() {
    try {
      if (document.getElementById('bpv-inherit-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-inherit-style';
      tag.textContent = [
        '#bpv-inherit-wrap { flex-direction:row; align-items:flex-start; gap:6px; cursor:pointer; }',
        '#bpv-inherit-wrap[hidden] { display:none!important; }',
        '#bpv-inherit-wrap input#bpv-inherit { flex:none; margin:2px 0 0; accent-color:var(--dsw-alias-state-business-primary,#4c6ef5); }',
        '#bpv-inherit-wrap .bpv-inherit-text { font-size:12px; line-height:1.5; color:var(--dsw-alias-label-secondary,#a7adb8); font-weight:560; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式失败只影响观感 */ }
  }

  /* 注入（box 级幂等）：插到 #node-info 所在的 label（关键信息）之前 = 「上一层」与「关键信息」之间。 */
  function 注入(box) {
    if (!box) return;
    var 已有 = box.querySelector('#bpv-inherit');
    if (已有) {
      当前框 = box; 勾 = 已有;
      包 = box.querySelector('#bpv-inherit-wrap') || (已有.parentNode && 已有.parentNode.tagName === 'LABEL' ? 已有.parentNode : null);
      return;
    }
    var wrap = document.createElement('label');
    wrap.id = 'bpv-inherit-wrap'; wrap.className = 'bpv-label bpv-inherit-wrap';
    var chk = document.createElement('input');
    chk.type = 'checkbox'; chk.id = 'bpv-inherit'; chk.className = 'bpv-inherit-check';
    var txt = document.createElement('span'); txt.className = 'bpv-inherit-text';
    txt.textContent = '继承上下文（接在上一层后面，从它做完的最后一轮分叉出会话）';
    wrap.appendChild(chk); wrap.appendChild(txt);
    wrap.title = '勾上：新节点从上一层做完的最后一轮分叉出会话（新节点仍停着）；上一层没会话/没跑完/是外部类型时分不了，节点照建';
    var info = box.querySelector('#node-info');
    var anchor = info && info.parentNode && info.parentNode.tagName === 'LABEL' ? info.parentNode : null;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor);
    else {
      var foot = box.querySelector('.bpv-foot');
      if (foot && foot.parentNode) foot.parentNode.insertBefore(wrap, foot);
      else box.appendChild(wrap);
    }
    当前框 = box; 勾 = chk; 包 = wrap;
    var psel = box.querySelector('#node-parent');
    if (psel) psel.addEventListener('change', 同步); /* 每只 box 一次；随 box.remove 回收 */
    同步();
  }

  /* 显隐 + 隐藏即清勾选（杜绝「看不见却勾着」）。父找不到/灰/队员/待删/外部类型 → 一律隐藏（fail-closed）。 */
  function 同步() {
    try {
      var box = document.getElementById('node-box');
      if (!box) {
        if (当前框) { 当前框 = null; 勾 = null; 包 = null; }
        return;
      }
      if (box !== 当前框 || !勾) 注入(box);
      if (!勾 || !包) return;
      var psel = box.querySelector('#node-parent');
      var pid = psel ? String(psel.value || '') : '';
      var 显 = false;
      if (pid) {
        var 父 = null;
        try {
          var 树 = host.getTree ? host.getTree() : null;
          var ns = 树 && 树.nodes ? 树.nodes : [];
          for (var i = 0; i < ns.length; i++) if (ns[i] && String(ns[i].node_id) === pid) { 父 = ns[i]; break; }
        } catch (e) { 父 = null; }
        if (父 && (父.类型 === '普通' || 父.类型 === '专家') && !父.灰 && !父.队员 && 父.待删 == null) 显 = true;
      }
      包.hidden = !显;
      if (!显) 勾.checked = false;
    } catch (e) { /* 同步失败不影响表单 */ }
  }

  /* 唯一对外面：go() 在 box.remove() 之前调；同步后「可见 && 勾选」才 true。 */
  function want() {
    try {
      同步();
      return !!(勾 && 包 && !包.hidden && 勾.checked);
    } catch (e) { return false; }
  }

  function 初始化() {
    注样式();
    try {
      if (typeof MutationObserver === 'function') {
        观察 = new MutationObserver(function () { 同步(); });
        观察.observe(document.body, { childList: true }); /* 只看 body 直接子节点：#node-box 的开/关 */
      }
    } catch (e) { 警('MutationObserver 挂不上：' + ((e && e.message) || e)); }
    try {
      document.addEventListener('click', function () {
        if (排队) return;
        排队 = true;
        Promise.resolve().then(function () { 排队 = false; 同步(); });
      }, true); /* 补 addplus 直改 select.value 不发 change 的路（事件派发完后的微任务复算） */
    } catch (e) { }
    同步(); /* defer 晚于主脚本：此刻若 box 已在也能注入 */
  }

  window.BpvInherit = { version: VERSION, want: want };
  try { 初始化(); } catch (error) {
    警('初始化失败：' + ((error && error.message) || error));
  }
})();
