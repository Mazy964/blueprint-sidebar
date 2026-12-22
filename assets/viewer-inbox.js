/* Blueprint viewer 页内模块·I 收件箱原位（p2/inbox 分支 v1，2026-12-21 writer，t41）。
   契约=docs/p2-inbox-design.md（t37 设计）：待你收件挂在总管卡左侧、向上长、点行进对话。
   v1 闭环 = 树帧/砖变动 → 读 BpvHost.getTree()（收件们+总管）→ 锚总管卡砖定位坞 → 表头两类
   计数 + 每节点一行 → 点行复刻 viewer 选节点（无会话先 POST 开对话 → postMessage open-session
   → 开过即读）。空件/无总管/锚卡未渲染 → 不画（零足迹）。
   ═══ 上游取证（行号=本机 canvas 编译产物，全录在设计档）═══
   锚点=树.总管（后台『最上面一排第一个节点』，新名册:523-524）；坞=.bpc-inbox-dock 挂 #stage
   （canvas:7824/7826，跟图纸平移缩放）；定位几何 canvas:7827-7830：left=卡.x-8-宽、top=卡底、
   width=卡宽；CSS transform:translateY(-100%) 底对齐卡底向上长、z-index:5。分组 收件分组（canvas:
   4972-4988）：按节点聚合、类===答→待回答否则待确认、先等的在上；表头 canvas:4994-4999：
   『等你 N 件』+待回答/待确认两类计数，data-level=有答→回答（橙）否则确认（浅黄）。点击=
   收件开节点（canvas:6806-6811）→ 选节点(会话||开对话)。颜色取 canvas.css 令牌（--st-ask- 系与
   --st-wait- 系与 --surface 等，坞在 .bpc 作用域内可解析，全带回退）。
   ═══ 纪律 ═══ 零 setInterval/setTimeout/EventSource；MutationObserver（#stage 后代变动，忽略
   stage 自身属性=平移缩放噪声）+ rAF/微任务去抖；pagehide disconnect（B5）；全部 textContent
   不 innerHTML；BpvHost 缺哪块走哪块兜底，模块缺席（404）静默。 */
(function () {
  'use strict';
  if (window.BpvInbox) return; /* 幂等：同一文档重复加载只认第一份 */

  var 前缀 = '[bpv-inbox] ';
  function 声(text) { try { console.info(前缀 + text); } catch (e) { } }
  function 主机() { try { return window.BpvHost || null; } catch (e) { return null; } }
  function 状态栏(text, tone) {
    var h = 主机();
    if (h && typeof h.status === 'function') { try { h.status(text, tone); return; } catch (e) { } }
    声(text);
  }

  var 坞 = null;    /* 当前收件坞（#stage 内，唯一） */
  var 画签 = '';    /* 内容+锚位签名：不变不重建（防帧风暴 DOM 抖动） */
  var 去 = false;   /* 微任务/rAF 去抖旗 */
  var 观 = null;    /* #stage 后代变动观察（覆盖不经 SSE 的渲染路径） */

  function 舞台() { try { return document.getElementById('stage'); } catch (e) { return null; } }
  function 转义(v) { /* 属性选择器值转义（CSS.escape 优先，兜底手工） */
    var s = String(v == null ? '' : v);
    try { if (typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(s); } catch (e) { }
    return s.replace(/["\\\]]/g, '\\$&');
  }
  function 锚卡(管) { /* 总管卡砖：真节点 node_id===编号（canvas:1731/1734） */
    var stage = 舞台();
    if (!stage || !管 || !管.编号) return null;
    try { return stage.querySelector('.nbrick[data-brick="' + 转义(管.编号) + '"]'); } catch (e) { return null; }
  }

  function 时戳(v) { var t = typeof v === 'number' ? v : new Date(v).getTime(); return Number.isNaN(t) ? 0 : t; }

  /* 分组（canvas:4972-4988 平移，v1 只收 收件们——方案们行归 P1 方案审核模块）：
     按节点聚合一行、任一件 类===答 → 待回答（橙）否则待确认（浅黄）、先等的在上。 */
  function 分组(tree) {
    var 件们 = (tree && tree.收件们) || [];
    var nodes = (tree && tree.nodes) || [];
    var 按号 = new Map();
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n && !n.灰 && n.号 != null) 按号.set(String(n.号), n);
    }
    var 行们 = new Map();
    var 有序 = [];
    for (var j = 0; j < 件们.length; j++) {
      var 件 = 件们[j];
      if (!件) continue;
      var 键 = String(件.节点 == null ? '' : 件.节点);
      var 行 = 行们.get(键);
      if (!行) {
        var n2 = 按号.get(键);
        行 = { 节点: 键, 号: n2 ? String(n2.号 || 键) : 键, 名: (n2 && n2.名字) || '', 等: '确认', 时: 时戳(件.时间), 号数: 1 };
        行们.set(键, 行);
        有序.push(行);
      } else 行.号数++;
      if (件.类 === '答') 行.等 = '回答';
    }
    有序.sort(function (a, b) { return a.时 - b.时; });
    return 有序;
  }

  function 拆坞() {
    if (坞) { try { 坞.remove(); } catch (e) { } 坞 = null; }
    画签 = '';
  }

  function 重画() {
    try {
      var h = 主机();
      var tree = h && typeof h.getTree === 'function' ? h.getTree() : null;
      var 件们 = (tree && tree.收件们) || [];
      var 管 = tree && tree.总管;
      if (!件们.length || !管) { 拆坞(); return; } /* 空件/无总管（零节点项目）不画（设计 §4） */
      var 卡 = 锚卡(管);
      if (!卡) { 拆坞(); return; } /* 总管卡未渲染（树刚切换/首帧未到）→ 不画，下一触发再试 */
      /* I-L1（t68 顺修）：签名补 卡.offsetHeight——锚卡变高（如缩略二行）而件们/编号/左上宽不变时也要重定位，坞 top 才不落在旧卡底。 */
      var 签 = JSON.stringify([件们, 管.编号, 卡.offsetLeft, 卡.offsetTop, 卡.offsetWidth, 卡.offsetHeight]);
      if (坞 && 签 === 画签) return; /* 内容与锚位都没变：不重建 */
      拆坞();
      画签 = 签;
      坞 = document.createElement('div');
      坞.className = 'bpv-inbox-dock';
      /* 上游 canvas:7827-7830 同款几何：挂卡左侧留 8px 缝、top=卡底；CSS translateY(-100%) 底对齐向上长 */
      坞.style.left = (卡.offsetLeft - 8 - 卡.offsetWidth) + 'px';
      坞.style.top = (卡.offsetTop + 卡.offsetHeight) + 'px';
      坞.style.width = 卡.offsetWidth + 'px';
      var 组 = 分组(tree);
      var 答 = 0;
      for (var i = 0; i < 组.length; i++) if (组[i].等 === '回答') 答++;
      var 定 = 组.length - 答;
      var 箱 = document.createElement('section');
      箱.className = 'bpv-inbox';
      箱.setAttribute('data-level', 答 ? '回答' : '确认');
      箱.setAttribute('aria-label', '收件箱');
      /* 点按不触发画布拖拽/平移（上游 收件箱 onPointerDown stopPropagation 同款） */
      箱.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (err) { } });
      箱.addEventListener('keydown', function (e) { try { e.stopPropagation(); } catch (err) { } });
      var 头 = document.createElement('header');
      头.className = 'bpv-inbox-head';
      var 件数 = document.createElement('b');
      件数.textContent = '等你 ' + 组.length + ' 件';
      var 档 = document.createElement('span');
      if (答) {
        var iA = document.createElement('i');
        iA.setAttribute('data-wait', '回答');
        iA.textContent = '待回答 ' + 答;
        档.appendChild(iA);
      }
      if (答 && 定) 档.appendChild(document.createTextNode(' · '));
      if (定) {
        var iD = document.createElement('i');
        iD.setAttribute('data-wait', '确认');
        iD.textContent = '待确认 ' + 定;
        档.appendChild(iD);
      }
      头.appendChild(件数);
      头.appendChild(档);
      箱.appendChild(头);
      for (var k = 0; k < 组.length; k++) {
        (function (行) {
          var 钮 = document.createElement('button');
          钮.type = 'button';
          钮.className = 'bpv-inbox-row';
          钮.setAttribute('data-wait', 行.等);
          钮.title = 行.号 + (行.名 ? '「' + 行.名 + '」' : '') + ' · ' + (行.等 === '回答' ? '待回答' : '待确认');
          var 标 = document.createElement('i');
          标.className = 'bpv-inbox-mark';
          标.setAttribute('aria-label', 行.等 === '回答' ? '待回答' : '待确认');
          var 号 = document.createElement('code');
          号.textContent = 行.号;
          var 名 = document.createElement('b');
          名.textContent = 行.名 || 行.号;
          var 箭 = document.createElement('span');
          箭.setAttribute('aria-hidden', 'true');
          箭.textContent = '→';
          钮.appendChild(标); 钮.appendChild(号); 钮.appendChild(名); 钮.appendChild(箭);
          钮.addEventListener('click', function () { void 进对话(行.节点); });
          箱.appendChild(钮);
        })(组[k]);
      }
      坞.appendChild(箱);
      var stage = 舞台();
      if (!stage) { 拆坞(); return; }
      stage.appendChild(坞);
    } catch (error) {
      try { console.warn(前缀 + '重画失败：', error && error.message); } catch (e) { }
    }
  }

  /* 点行进对话（复刻 viewer 选节点 v26，viewer.html:1403-1435；不引共享改动）：
     点击时取最新 getTree（不缓存旧树，设计 §6.5）；无会话先 POST 开对话；postMessage
     open-session（同源，client.js v23 转调 uiWorkspace.openSession）；开过即读 loadTree。 */
  async function 进对话(号) {
    var h = 主机();
    if (!h) return;
    var tree = typeof h.getTree === 'function' ? h.getTree() : null;
    var nodes = (tree && tree.nodes) || [];
    var node = null;
    for (var i = 0; i < nodes.length; i++) if (String(nodes[i].号 || '') === String(号)) { node = nodes[i]; break; }
    if (!node) { 状态栏('收件指向的节点不在当前树上：' + 号, 'warn'); return; }
    if (node.灰) return; /* 防御：方案灰卡不导航 */
    var 外部 = node.类型 !== '普通' && node.类型 !== '专家';
    if (外部) { 状态栏('已选中 ' + node.号 + '（交给外部 agent 的节点，对话在它自己的程序里）', 'warn'); return; }
    var 会话 = node.会话 || null;
    var 刚开对话 = false;
    if (!会话) {
      状态栏('正在为 ' + node.号 + ' 开对话…', 'running');
      var 果 = typeof h.平台操作 === 'function' ? await h.平台操作({ 动作: '开对话', 编号: node.号 })
        : { ok: false, message: '宿主接口不可用' };
      if (!果.ok) { 状态栏(果.message, 'error'); return; }
      会话 = (果.value && 果.value.会话) || null;
      刚开对话 = true;
    }
    if (!会话) { 状态栏(node.号 + ' 的对话没开成', 'error'); return; }
    try {
      window.parent.postMessage({ source: 'blueprint-view', type: 'open-session', session: String(会话) }, location.origin);
    } catch (error) {
      状态栏('请求打开对话失败：' + ((error && error.message) || error), 'error');
      return;
    }
    if (刚开对话 && typeof h.loadTree === 'function') {
      var 读好了 = await h.loadTree(typeof h.getProject === 'function' ? h.getProject() : null);
      if (读好了) 状态栏('已请求打开对话 ' + node.号, 'success');
    } else 状态栏('已请求打开对话 ' + node.号, 'success');
  }

  /* ── 重渲染触发（设计 §3.4 三路）：rAF/微任务去抖（帧先派发后渲染，推迟到砖就位） ── */
  function 排() {
    if (去) return;
    去 = true;
    var 跑 = function () { 去 = false; 重画(); };
    try { if (typeof requestAnimationFrame === 'function') { requestAnimationFrame(跑); return; } } catch (e) { }
    try { queueMicrotask(跑); } catch (e) { 去 = false; 重画(); }
  }
  window.addEventListener('bpv-frame', function () { 排(); });
  try {
    观 = new MutationObserver(function (册) {
      /* 只看后代变化：忽略 #stage 自身属性（平移/缩放只改 stage.transform，砖坐标不动） */
      var 舞 = 舞台();
      var 有意义 = false;
      for (var i = 0; i < 册.length; i++) {
        var m = 册[i];
        if (m.type === 'attributes' && m.target === 舞) continue;
        有意义 = true;
        break;
      }
      if (有意义) 排();
    });
    var stage = 舞台();
    if (stage) 观.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  } catch (e) { /* 观察不上就只靠帧触发 */ }
  window.addEventListener('pagehide', function () {
    try { if (观) 观.disconnect(); } catch (e) { }
    拆坞();
  }, { once: true });

  /* ── 样式自注入（canvas.css 令牌在 .bpc 作用域内可解析，全带回退；id 守卫） ── */
  function 注样式() {
    try {
      if (document.getElementById('bpv-inbox-style')) return;
      var tag = document.createElement('style');
      tag.id = 'bpv-inbox-style';
      tag.textContent = [
        '.bpv-inbox-dock { position: absolute; z-index: 5; transform: translateY(-100%); }',
        '.bpv-inbox { display: flex; flex-direction: column; box-sizing: border-box; max-height: 50vh; overflow: hidden; overflow-y: auto;',
        '  scrollbar-width: thin; border: 1px solid var(--at-border-glass, #2a2d33); border-radius: var(--at-radius-card, 18px);',
        '  background: var(--at-surface-card, rgba(27,29,33,.82)); box-shadow: var(--at-shadow-card, 0 12px 30px -12px rgba(0,0,0,.4));',
        '  color: var(--ink, #171717); font: 12px/1.5 var(--font-text, system-ui, sans-serif); }',
        '.bpv-inbox-head { position: sticky; top: 0; z-index: 1; flex: none; display: flex; gap: 8px; align-items: baseline; padding: 4px 8px;',
        '  background: var(--at-surface-sticky, rgba(27,29,33,.86)); border-bottom: 1px solid var(--at-border-subtle, #2a2d33);',
        '  color: var(--st-ask-ink, #3A1400); font-weight: 600; }',
        '.bpv-inbox[data-level=确认] .bpv-inbox-head { color: var(--st-wait-ink, #3A2600); }',
        '.bpv-inbox-head span { font-size: 11px; font-weight: 500; margin-left: auto; }',
        '.bpv-inbox-head i { font-style: normal; }',
        '.bpv-inbox-head i[data-wait=回答] { color: var(--st-ask-rail, #F2601C); }',
        '.bpv-inbox-head i[data-wait=确认] { color: var(--st-wait-rail, #E9A100); }',
        '.bpv-inbox-row { display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box;',
        '  padding: 3px 8px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }',
        '.bpv-inbox-row:hover { background: var(--at-surface-strong, rgba(27,29,33,.92)); }',
        '.bpv-inbox-row:focus-visible { outline: 2px solid var(--ink, #171717); outline-offset: -2px; }',
        '.bpv-inbox-mark { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--st-ask-rail, #F2601C); }',
        '.bpv-inbox-row[data-wait=确认] .bpv-inbox-mark { background: var(--st-wait-rail, #E9A100); }',
        '.bpv-inbox-row code { flex: none; color: var(--ink-2, #626262); font-family: var(--font-mono, ui-monospace, Menlo, Consolas, monospace);',
        '  font-size: 11px; }',
        '.bpv-inbox-row b { min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }',
        '.bpv-inbox-row span { flex: none; color: var(--ink-3, #707070); }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(tag);
    } catch (e) { /* 样式注入失败只影响观感，不影响功能 */ }
  }

  /* ── 最小公共面：版本/refresh ── */
  window.BpvInbox = {
    版本: 'bpv-inbox-v1',
    refresh: function () { 重画(); }
  };

  注样式();
  重画(); /* defer 晚于主脚本：BpvHost 已在，树若已载立即首画（设计 §3.4 ①） */
  声('收件箱原位模块就绪（v1）');
})();
