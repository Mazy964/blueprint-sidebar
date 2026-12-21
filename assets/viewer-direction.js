/* Blueprint 侧栏 viewer 页内方向切换模块 —— assets/viewer-direction.js（P3·K，BpvDirection v1，2026-12-21 writer-ds3）。
   契约=docs/p3-direction-design.md（t52；上游取证行号均引自该文档，对象=blueprint-canvas client.js）。
   加载：viewer.html:111 `<script defer src=.../viewer-direction.js onerror=静默>`（404 缺席 ⇒ 竖排现状不变）；
   defer 保证本文件执行时 canvas.js（window.__BpView.排台树）与内联主脚本（window.BpvHost）均已就绪。
   三件事：
     1) 包一层 window.__BpView.排台树：viewer 的 排布 闭包（viewer.html:490-497）每次现读该全局，
        包装后自动生效。方向读 localStorage 'blueprint.canvas.direction'（严格 === '横' 才横，其余/异常=竖，
        client.js:6162-6168 同款）。必须抄全 台树规格 8 字段（client.js:1693）再 merge 方向——排节点树
        解构 {顶,左,加号边,加号缝} 无兜底（client.js:2127），空规格会 NaN。方向恒末位，本模块永远说了算。
     2) 在 header 的 <span id="status"> 前注入 button#bpv-direction：文案 横排/竖排、aria-pressed、
        title/aria-label 与 16×16 两态 svg path 逐字照上游 .bpc-direction（client.js:8183-8189）。
     3) 点钮：翻转+记 localStorage → 同步钮态 → window.BpvHost.重排()（viewer.html 唯一共享接线：
        mirror.render() 重跑 排布→排台树，再 requestAnimationFrame(fit) 取景）。方向不变树内容 ⇒ renderTree
        签名短路（viewer.html:521-527）挡住 loadTree/SSE/轮询，所以必须走 重排。
   暴露 window.BpvDirection = { 方向(), 切(), 重排(), 键, version }（后续 p1-drag / addplus 可读同一方向）。
   v1 不碰：拖放落点、加号方位、独立摆放偏移（设计 §3，维持竖排语义）。
   容错：顶层零裸语句；localStorage 读写各 try；BpvHost.重排 缺席只告警不抛；重复加载只认第一份。 */
(function () {
  'use strict';
  if (window.BpvDirection) return; /* 幂等：同一文档重复加载只认第一份 */

  var VERSION = 1;
  var 方向键 = 'blueprint.canvas.direction'; /* client.js:6163 同款 key */
  /* 台树规格 8 字段副本（client.js:1693；台树规格 是闭包常量未挂 window，只能抄）。
     不带 横层距：上游 排台树 里 `规格.横层距 ?? 72`（client.js:2128）自兜底，三种皮肤也不带。 */
  var 台树规格副本 = { 列缝: 28, 行缝: 28, 层距: 56, 根缝: 56, 顶: 80, 左: 40, 加号边: 18, 加号缝: 5 };
  var SVGNS = 'http://www.w3.org/2000/svg';
  var 方向 = 读方向();
  var 钮 = null;

  function 警(text) { try { console.warn('[bpv-direction] ' + text); } catch (e) { } }

  /* 上游 读图纸方向：getItem 严格等于 '横' 才算横；null/坏值/异常一律 '竖'。 */
  function 读方向() {
    try { return window.localStorage.getItem(方向键) === '横' ? '横' : '竖'; }
    catch (e) { return '竖'; }
  }
  /* 上游 记图纸方向：写失败静默（本次会话内方向仍生效）。 */
  function 记方向(d) {
    try { window.localStorage.setItem(方向键, d === '横' ? '横' : '竖'); } catch (e) { }
  }

  /* ── 1) 包 __BpView.排台树（方向注入）── */
  function 装排台树() {
    var v = window.__BpView;
    if (!v || typeof v.排台树 !== 'function') { 警('window.__BpView.排台树 不在，方向注入跳过（竖排默认）'); return false; }
    if (v.排台树.__bpvDirection) return true; /* 已包过 */
    var 原排台树 = v.排台树;
    var 包 = function (vis, 尺, 规格, 连线们) {
      /* 完整规格展开 + 方向覆盖：不依赖上游导出，空规格也安全。 */
      var 规 = Object.assign({}, 台树规格副本, 规格 || {}, { 方向: 方向 });
      return 原排台树(vis, 尺, 规, 连线们);
    };
    包.__bpvDirection = true;
    v.排台树 = 包;
    return true;
  }

  /* ── 2) 按钮（header，#status 之前）── */
  function 图标(d) {
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.2');
    var p = document.createElementNS(SVGNS, 'path');
    /* 两条 d 逐字照 client.js:8187-8188（横 / 竖）。 */
    p.setAttribute('d', d === '横'
      ? 'M1.5 6.5h4v3h-4zM10.5 2.5h4v3h-4zM10.5 10.5h4v3h-4zM5.5 8H8V4h2.5M8 8v4h2.5'
      : 'M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8H3.5v3.5M8 8h4.5v3.5');
    svg.appendChild(p);
    return svg;
  }

  function 同步钮() {
    if (!钮) return;
    var 横 = 方向 === '横';
    var 旧 = 钮.querySelector('svg');
    if (旧) 旧.remove();
    钮.insertBefore(图标(方向), 钮.firstChild);
    var 文 = 钮.querySelector('span');
    if (!文) { 文 = document.createElement('span'); 钮.appendChild(文); }
    文.textContent = 横 ? '横排' : '竖排';
    钮.setAttribute('aria-pressed', 横 ? 'true' : 'false');
    钮.title = 横 ? '现在从左往右排，点一下改成从上往下' : '现在从上往下排，点一下改成从左往右';
    钮.setAttribute('aria-label', 横 ? '改成从上往下排' : '改成从左往右排');
  }

  function 装钮() {
    if (钮 && 钮.parentNode) { 同步钮(); return; }
    var 已有 = document.getElementById('bpv-direction');
    if (已有) { 钮 = 已有; 同步钮(); return; }
    var 状态 = document.getElementById('status');
    var 头 = (状态 && 状态.parentNode) || document.querySelector('header');
    if (!头) { 警('header 不在，方向钮不装（方向注入仍生效）'); return; }
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'bpv-direction';
    b.addEventListener('click', 切);
    钮 = b;
    同步钮(); /* 先装 svg+span 与属性，再插入：插入即完整态，不闪空钮 */
    if (状态 && 状态.parentNode === 头) 头.insertBefore(b, 状态);
    else 头.appendChild(b);
  }

  /* ── 3) 切换 + 重排 ── */
  function 重排() {
    try {
      var h = window.BpvHost;
      if (h && typeof h.重排 === 'function') { h.重排(); return true; }
      警('BpvHost.重排 不在（viewer.html 共享接线未合入）：方向已记，待下次载树生效');
    } catch (e) { 警('重排失败：' + ((e && e.message) || e)); }
    return false;
  }

  function 切() {
    方向 = 方向 === '横' ? '竖' : '横';
    记方向(方向);
    同步钮();
    重排();
    return 方向;
  }

  function 启动() {
    装排台树();
    装钮();
  }

  window.BpvDirection = {
    version: VERSION,
    键: 方向键,
    方向: function () { return 方向; },
    切: 切,
    重排: 重排
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', 启动, { once: true });
  else 启动();
})();
