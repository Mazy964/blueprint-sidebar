/* Blueprint viewer 页内模块·O 子树折叠（p5/collapse v1，2026-12-21 writer-ds2 t75；p5/collapse2 t87 修；p5/collapse3 t90 修2，2026-12-22）。
   契约 = docs/p5-collapse-design.md（t71 设计）。**薄模块**：折叠把手 .nknot ▸/▾、折起 Set、
   剪枝（折起节点照画、整枝不进 vis）、localStorage 记忆、SSE 重渲染后保持——全部由 MirrorRender
   内置（canvas client.js:180 / :192 / :194 / :474-476 / :507-511 / :977-994）；viewer.html 只做
   3 处 opts 最小接线（子树折叠:true、记:localStorage、onRefold:rAF(fit)）。
   P4·O 修（t87）：台树 一律 children:[]、roots=全部卡（canvas:1737/:1788-1791）→ MirrorRender 的
   真孩子 永远空、.nknot 不出现（折叠失效）。本模块在初始化时包一层 window.__BpView.台树（viewer
   renderTree:515 每次现读它）：按 canvas 层次(nodes) 同口径（上一层 + 先后）补 children，roots=台树.根们
   → 折叠把手出现、整枝可折；每次 SSE 重渲染都经过包。不改 canvas / viewer。
   P4·O 修2（t90）：children 非空会唤醒 mirror 旧的 kidsOf 父子连线循环（canvas:1095-1099），与 宿主
   排台树 的直角树线（data-canvas-wire）同边重线 → 注入 style#bpv-collapse-style 隐藏 #wires 直接子 path
   里 非 data-canvas-wire / data-keep / data-cross 的（只命中那条旧 bez 曲线）。除此之外不碰 DOM、
   不重排、不另写折叠逻辑。
   只暴露 window.BpvCollapse（读写与 viewer.html / MirrorRender 逐字相同的 localStorage 键
   blueprint.fold|<项目>，canvas:474）：
     键(项目?)        -> 'blueprint.fold|' + (项目 ?? BpvHost.getProject() ?? '')
     折们(项目?)      -> Set（只含折起的 node_id；缺键/坏 JSON → 空 Set）
     存折(集, 项目?)  -> 写 JSON 数组（Set / 数组皆可），返回写入后的 Set
     清(项目?)        -> removeItem 该项目的键，返回空 Set（不触发重画；重画由调用方发树帧/重排）
     version         -> 'collapse-v1'
   纪律：零定时器 / 零 EventSource / 零 observer / 零 fetch；幂等（window.BpvCollapse 已有即 return）；
   BpvHost 缺席 no-op（只用 getProject 拼缺省键）；顶层 try/catch；localStorage 读/写各包 try。
   兼容面（设计 §4，v1 不改 addplus/planreview/drag）：折叠后代砖不进 DOM → addplus 基本兼容；
   planreview 灰卡审核条 / drag 落点对折叠后代落空留后续；BpvHost.getTree 仍回全量 currentTree。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvCollapse) return; /* 幂等：重复加载只认第一份 */
  var host = window.BpvHost;
  if (!host || typeof host.getProject !== 'function') return; /* 宿主缺席 no-op（设计 §6-3） */
  try {
    var PREFIX = 'blueprint.fold|';

    function 键(项目) {
      var p = 项目;
      if (p === undefined || p === null) {
        try { p = host.getProject(); } catch (e) { p = null; }
      }
      return PREFIX + (p === undefined || p === null ? '' : String(p));
    }

    function 折们(项目) {
      try {
        var raw = null;
        try { raw = window.localStorage.getItem(键(项目)); } catch (e) { return new Set(); }
        if (!raw) return new Set();
        var a = JSON.parse(raw);
        return new Set(Array.isArray(a) ? a : []);
      } catch (e) { return new Set(); }
    }

    function 存折(集, 项目) {
      var 列 = [];
      try { if (集) 列 = Array.from(集); } catch (e) { 列 = []; }
      try { window.localStorage.setItem(键(项目), JSON.stringify(列)); } catch (e) { }
      return new Set(列);
    }

    function 清(项目) {
      try { window.localStorage.removeItem(键(项目)); } catch (e) { }
      return new Set();
    }

    window.BpvCollapse = {
      version: 'collapse-v1',
      键: 键,
      折们: 折们,
      存折: 存折,
      清: 清
    };

    /* ── P4·O 修（t87，2026-12-22）：台树 children/roots 扁平 → 包 __BpView.台树 补层级 ──
       为何不用 下一层们 直接填：它是 归属子(子树归属) 的孩子（内核 节点.js:65-67）——并行母组每个成员
       拿到同一份孩子（会重复进 vis / 重复砖）、方案灰卡（台树 方案们 临时加的节点）不在 下一层们 里
       （roots=根们 后会被丢掉）。改按 canvas 层次(nodes) 的同一口径（上一层 + 先后 排序）重建 children，
       结果与台树 的 全（层次 DFS）同序；灰卡按 上一层 挂回、并行组只归属 上一层 指的那张。roots = 台树.根们
       （层次 算出来的真根，含灰卡根；不再用 全＝全部卡，因 children 非空时 walk 会重复走孩子）。 */
    function 先后(a, b) {
      var d = (Number(a && a.序) || 0) - (Number(b && b.序) || 0);
      if (d) return d;
      var x = String(a && a.号 != null ? a.号 : '');
      var y = String(b && b.号 != null ? b.号 : '');
      try { return x.localeCompare(y, 'en', { numeric: true }); }
      catch (e) { return x < y ? -1 : x > y ? 1 : 0; }
    }

    function 填层级(t) {
      if (!t || !Array.isArray(t.nodes)) return t;
      var 在 = {}, i, n;
      for (i = 0; i < t.nodes.length; i++) { n = t.nodes[i]; if (n && n.node_id != null) 在[String(n.node_id)] = n; }
      for (i = 0; i < t.nodes.length; i++) { n = t.nodes[i]; if (n) n.children = []; }
      var 子 = {};
      for (i = 0; i < t.nodes.length; i++) {
        n = t.nodes[i];
        if (!n || n.上一层 == null) continue;
        var 父 = 在[String(n.上一层)];
        if (!父 || 父 === n) continue;
        var k = String(父.node_id);
        if (!子[k]) 子[k] = [];
        子[k].push(n);
      }
      for (i = 0; i < t.nodes.length; i++) {
        n = t.nodes[i]; if (!n) continue;
        var 列 = 子[String(n.node_id)];
        if (!列 || !列.length) continue;
        if (列.length > 1) 列.sort(先后);
        var ids = [];
        for (var j = 0; j < 列.length; j++) ids.push(列[j].node_id);
        n.children = ids;
      }
      if (Array.isArray(t.根们)) t.roots = t.根们.slice();
      else {
        var 根 = [];
        for (i = 0; i < t.nodes.length; i++) { n = t.nodes[i]; if (n && (n.上一层 == null || !在[String(n.上一层)])) 根.push(n); }
        根.sort(先后);
        t.roots = 根.map(function (x) { return x.node_id; });
      }
      return t;
    }

    function 装台树() {
      var v = window.__BpView;
      if (!v || typeof v.台树 !== 'function') return false; /* canvas 不在：不抛，等下次加载 */
      if (v.台树.__bpvCollapseWrap) return true; /* 已包过（幂等） */
      var 原 = v.台树;
      var 包 = function (raw) {
        var t = 原(raw);
        try { 填层级(t); } catch (e) { }
        return t;
      };
      包.__bpvCollapseWrap = true;
      v.台树 = 包;
      return true;
    }

    /* ── P4·O 修2（t90，2026-12-22）：折叠后重线 → 隐藏 MirrorRender 旧 kidsOf 残余曲线 ──
       children 非空后，mirror 的旧 kidsOf 循环（canvas:1077-1099）会为每条父子边再画一条 bez 的
       <path data-from data-to fill=none stroke=...>（无 data-canvas-wire）；宿主 排台树 的直角树线
       （canvas:1116-1132）已带 data-canvas-wire，同一条边成了两条。只隐藏 #wires 直接子 path 里
       既非 data-canvas-wire、也非 data-keep、也非 data-cross 的（宿主线/区框/选线全保留）。
       审计（canvas client.js 2.0.10 + 本 viewer）：#wires 里的 path 来源 = 宿主线 :1130(data-canvas-wire)
       / 旧 bez 仅在 kids 循环 :1095-1099（bez :1064 无 data-canvas-wire）/ goalL :1082（宿主时 :1029
       continue 不建 ngbrick → 无）/ previous :1092（台树.js 不产 previous → 无）/ 画选线 :1264-1266
       (data-cross；viewer 没传 选中线 → 当前不产)；区框是 rect/text(data-keep)。→ 只命中 kidsOf 旧曲线。 */
    var 重线屏蔽 = '#wires > path:not([data-canvas-wire]):not([data-keep]):not([data-cross]) { display: none !important; }';
    function 注折叠样式() {
      try {
        if (typeof document.getElementById !== 'function') return;
        if (document.getElementById('bpv-collapse-style')) return; /* 幂等 */
        if (typeof document.createElement !== 'function') return;
        var 样式 = document.createElement('style');
        样式.id = 'bpv-collapse-style';
        样式.textContent = 重线屏蔽;
        (document.head || document.documentElement).appendChild(样式);
      } catch (e) { }
    }

    try { 注折叠样式(); } catch (e) { }
    try { 装台树(); } catch (e) { }
  } catch (error) {
    try { console.warn('[bpv-collapse] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
