/* Blueprint viewer 页内模块·O 子树折叠（p5/collapse 分支 v1，2026-12-21 writer-ds2，t75）。
   契约 = docs/p5-collapse-design.md（t71 设计）。**薄模块**：折叠把手 .nknot ▸/▾、折起 Set、
   剪枝（折起节点照画、整枝不进 vis）、localStorage 记忆、SSE 重渲染后保持——全部由 MirrorRender
   内置（canvas client.js:180 / :192 / :194 / :474-476 / :507-511 / :977-994）；viewer.html 只做
   3 处 opts 最小接线（子树折叠:true、记:localStorage、onRefold:rAF(fit)）。本模块不碰 DOM、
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
  } catch (error) {
    try { console.warn('[bpv-collapse] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
