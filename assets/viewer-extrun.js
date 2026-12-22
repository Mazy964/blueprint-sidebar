/* Blueprint 侧栏 viewer 页内外部 run 只读页 —— assets/viewer-extrun.js（P5·U，BpvExtRun v1，2026-12-22 writer-ds3）。
   契约 = docs/p6-extrun-design.md（t95，374 行）。
   加载：viewer.html:121 既有 defer 挂载点（404 静默）；模块缺席 = v37 原样，零共享改动。
   入口：顶栏 button#bpv-extrun-entry「外部 run」→ dialog#bpv-extrun-dialog。
     无外部节点 → 空态 [data-extrun="empty"]（不发请求）；
     有 → select#bpv-extrun-node + 五块只读（data-extrun=status/task/result/artifacts/steps）+ 旧轮次 details。
   数据：唯一网络 = 同源 GET /bp-studio/api/external-run?项目=<getProject()>&id=<node.号>&视图=工作
        （credentials:'same-origin', cache:'no-store'；只 GET，无 POST、无 BpvHost.平台操作、无 localStorage）。
        响应 HTTP 200 {ok:true,value}|{ok:false,message}（错也 200，先看 data.ok）。
   刷新：只在对话框打开期间一条 setTimeout 链（在跑/收尾→3000ms，其余→10000ms）；关框/切项目/离开即清；
        在途合并（待刷）；bpv-frame（viewer.html:642）与 visibilitychange / 手动刷新亦可触发；序号作废旧响应。
   只读：textContent/DOM 创建（无 innerHTML）；外部节点候选=类型∉{普通,专家}（viewer.html:1436 同判）；
        交回/任务/步骤/实时产物 字段来自 视图=工作 数据面；底部「向…补充要求」只 BpvNav.openSession(母节点.会话) 导航。
   资源：常驻 window bpv-frame / pagehide + document visibilitychange 各 1；无 setInterval/EventSource/MutationObserver。 */
(function () {
  'use strict';
  if (window.BpvExtRun) return; /* 幂等：重复加载只认第一份 */

  var VERSION = 1;
  var host = window.BpvHost;
  if (!host || typeof host.getProject !== 'function' || typeof host.getTree !== 'function') {
    警('BpvHost 不在（独立打开/主脚本未加载）：外部 run 页 no-op');
    return;
  }

  var S = { 开: false, 项目: null, 编号: null, 候选: [], 数据: null, 序: 0, 计时: 0, 在途: false, 待刷: false };
  var 元素 = { dlg: null, 节点: null, 消息: null, 体: null, 底: null, 刷新: null, 补: null, 补注: null, who: null };

  function 警(text) { try { console.warn('[bpv-extrun] ' + text); } catch (e) { } }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    return n;
  }
  function 清空(node) { try { while (node.firstChild) node.removeChild(node.firstChild); } catch (e) { } }
  function 号Of(n) { return String(n == null || n.号 == null ? (n && n.node_id) : n.号); }
  /* 时长文 照 外部run页数据.js:5-10 的三档 */
  function 时长文(ms) {
    if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
    if (ms >= 3600000) return Math.floor(ms / 3600000) + ' 小时 ' + Math.round((ms % 3600000) / 60000) + ' 分';
    if (ms >= 60000) return Math.floor(ms / 60000) + ' 分 ' + Math.round((ms % 60000) / 1000) + ' 秒';
    return Math.round(ms / 1000) + ' 秒';
  }
  function 外部节点们(tree) {
    var list = (tree && tree.nodes) || [];
    var 出 = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n && !n.灰 && !n.队员 && n.类型 !== '普通' && n.类型 !== '专家') 出.push(n);
    }
    return 出;
  }
  function 候选By号(编号) {
    for (var i = 0; i < S.候选.length; i++) if (号Of(S.候选[i]) === String(编号)) return S.候选[i];
    return null;
  }
  function 默认编号(候选, 起号) {
    var i;
    if (起号 != null) {
      for (i = 0; i < 候选.length; i++) {
        if (String(候选[i].号) === String(起号) || String(候选[i].node_id) === String(起号)) return 号Of(候选[i]);
      }
    }
    try {
      var 选 = document.querySelectorAll('#stage .nbrick.sel[data-brick]');
      for (i = 0; i < 选.length; i++) {
        var id = 选[i].getAttribute('data-brick');
        for (var j = 0; j < 候选.length; j++) {
          if (String(候选[j].node_id) === String(id)) return 号Of(候选[j]);
        }
      }
    } catch (e) { }
    return 候选.length ? 号Of(候选[0]) : null;
  }

  /* ── 样式（仅本模块布局；幂等）── */
  function 注样式() {
    try {
      if (document.getElementById('bpv-extrun-style')) return;
      var s = document.createElement('style');
      s.id = 'bpv-extrun-style';
      s.textContent = [
        '.bpv-extrun-card{width:min(760px,calc(100vw - 32px));max-height:86vh}',
        '.bpv-extrun-head{display:flex;align-items:center;gap:8px}',
        '.bpv-extrun-head .bpv-title{flex:1 1 auto}',
        '.bpv-extrun-who{font-size:12px;color:var(--dsw-alias-label-secondary,#a7adb8)}',
        '.bpv-extrun-pick{display:flex;align-items:center;gap:8px}',
        '.bpv-extrun-pick label{font-size:12px;color:var(--dsw-alias-label-secondary,#a7adb8);white-space:nowrap}',
        '.bpv-extrun-body{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px}',
        '.bpv-extrun-sec h4{margin:0 0 3px;font-size:12.5px;font-weight:660;color:var(--dsw-alias-label-primary,#d7dade)}',
        '.bpv-extrun-pre{margin:0;white-space:pre-wrap;word-break:break-word;font:inherit;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#a7adb8)}',
        '.bpv-extrun-badge{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:999px;border:1px solid var(--at-border-subtle);background:var(--at-surface-soft);font-size:11.5px;font-weight:640}',
        '.bpv-extrun-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary,#a7adb8)}',
        '.bpv-extrun-steps{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px}',
        '.bpv-extrun-step{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary,#a7adb8)}',
        '.bpv-extrun-step .kind{display:inline-block;margin:0 5px 0 0;padding:0 5px;border:1px solid var(--at-border-subtle);border-radius:5px;font-size:10.5px}',
        '.bpv-extrun-step .t{font-family:var(--at-font-mono,monospace);font-size:10.5px;margin-right:4px;opacity:.75}',
        '.bpv-extrun-step .code{margin-left:6px;font-size:11px}',
        '.bpv-extrun-art{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px;font-size:12px}',
        '.bpv-extrun-art li{overflow-wrap:anywhere}',
        '.bpv-extrun-empty{font-size:12.5px;line-height:1.7}',
        '.bpv-extrun-history{font-size:12px}',
        '.bpv-extrun-history ul{margin:4px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:3px}',
        '.bpv-extrun-output{margin:4px 0 0}',
        '.bpv-extrun-msg[data-tone=error],#bpv-extrun-msg[data-tone=error]{color:var(--dsw-alias-state-error-primary,#ff8787)}'
      ].join('');
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { }
  }

  function 定消息(text, err) {
    var m = 元素.消息;
    if (!m) return;
    m.textContent = text || '';
    if (err) m.setAttribute('data-tone', 'error'); else m.removeAttribute('data-tone');
  }
  function 同步谁() {
    if (!元素.who) return;
    var c = 候选By号(S.编号);
    元素.who.textContent = c ? (号Of(c) + ' ' + (c.名字 || '')) : '';
  }
  function 去补充() {
    if (元素.补 && 元素.补.parentNode) 元素.补.parentNode.removeChild(元素.补);
    if (元素.补注 && 元素.补注.parentNode) 元素.补注.parentNode.removeChild(元素.补注);
    元素.补 = null; 元素.补注 = null;
  }

  function 画骨架() {
    if (!元素.体) return;
    清空(元素.体);
    var d = el('div', 'bpv-note bpv-extrun-empty', '正在读取…');
    d.setAttribute('data-extrun', 'loading');
    元素.体.appendChild(d);
  }

  function 画空态() {
    if (!元素.体) return;
    清空(元素.体);
    var d = el('div', 'bpv-note bpv-extrun-empty');
    d.setAttribute('data-extrun', 'empty');
    d.textContent = '当前项目没有外部节点（Codex / Claude Code）。' +
      '这一页只读外部节点（Codex / Claude Code）的任务与执行记录。' +
      '外部节点要在「加节点」里把类型选成外部 agent（需要本机对应 agent 就绪）；' +
      '建好以后回到这里就能看它的状态、任务摘要、交回结果、实时产物和执行过程。';
    元素.体.appendChild(d);
    定消息('', false);
  }

  function 段(name, title) {
    var s = el('section', 'bpv-extrun-sec');
    s.setAttribute('data-extrun', name);
    s.appendChild(el('h4', '', title));
    return s;
  }

  function 同步补充(v) {
    if (!元素.底) return;
    去补充();
    var 母 = v && v.母节点;
    if (母 && 母.会话) {
      var b = el('button', 'bpv-btn bpv-btn-primary');
      b.type = 'button'; b.id = 'bpv-extrun-supplement';
      b.textContent = '向 ' + (母.号 == null ? '…' : 母.号) + ' 补充要求';
      b.title = '打开派出节点 ' + (母.号 == null ? '' : 母.号) + (母.名字 ? '「' + 母.名字 + '」' : '') +
        ' 的对话（只导航；不能直接给外部 run 追加消息）';
      b.addEventListener('click', function () { 导航(母); });
      元素.底.appendChild(b); 元素.补 = b;
    } else {
      var n = el('span', 'bpv-note', '没有可导航的派出节点（上一层没有会话）');
      元素.底.appendChild(n); 元素.补注 = n;
    }
  }

  function 导航(母) {
    try {
      if (!母 || !母.会话) return;
      if (window.BpvNav && typeof window.BpvNav.openSession === 'function') {
        window.BpvNav.openSession(String(母.会话), S.项目);
        关();
      } else if (host && typeof host.status === 'function') {
        host.status('导航不可用：BpvNav 不在', 'warn');
      }
    } catch (e) { 警('导航失败：' + ((e && e.message) || e)); }
  }

  /* ── 五块只读展示（设计 §3.6）── */
  function 画数据(v) {
    if (!S.开 || !元素.体) return;
    v = v || {};
    var 体 = 元素.体;
    清空(体);

    /* 1) 状态 */
    var 状态 = v.状态 == null ? '' : String(v.状态);
    var sec = 段('status', '状态');
    var line = el('div', '');
    var badge = el('span', 'bpv-extrun-badge');
    badge.setAttribute('data-state', 状态);
    badge.textContent = (状态 || '—') + (v.在跑 ? ' · 在跑' : '') + (v.收尾 ? ' · 收尾中' : '');
    line.appendChild(badge);
    if (v.次 != null) line.appendChild(el('span', 'bpv-extrun-meta', ' 第 ' + v.次 + ' 次'));
    var 用 = 时长文(v.用时);
    if (用) line.appendChild(el('span', 'bpv-extrun-meta', ' · 用时 ' + 用));
    sec.appendChild(line);
    var meta = [];
    if (v.执行者) meta.push('执行者：' + v.执行者);
    if (v.model) meta.push('模型：' + v.model + (v.effort ? ' · ' + v.effort : ''));
    if (meta.length) sec.appendChild(el('div', 'bpv-extrun-meta', meta.join(' · ')));
    if (v.原因) sec.appendChild(el('div', 'bpv-extrun-meta', '原因：' + v.原因));
    if (v.停因) sec.appendChild(el('div', 'bpv-extrun-meta', '停因：' + v.停因));
    体.appendChild(sec);

    /* 2) 任务摘要 */
    var 任务 = v.任务 || {};
    sec = 段('task', '任务摘要');
    if (任务.名字 != null && 任务.名字 !== '') sec.appendChild(el('div', '', 任务.名字));
    var tp = el('pre', 'bpv-extrun-pre');
    tp.textContent = 任务.目标 ? String(任务.目标) : '（无描述）';
    sec.appendChild(tp);
    体.appendChild(sec);

    /* 3) 交回结果 */
    sec = 段('result', '交回结果');
    if (v.交回) {
      sec.appendChild(el('div', '', v.交回.结论 == null ? '' : v.交回.结论));
      var rp = el('pre', 'bpv-extrun-pre');
      rp.textContent = v.交回.正文 ? String(v.交回.正文) : '（没有正文）';
      sec.appendChild(rp);
    } else {
      sec.appendChild(el('div', 'bpv-note', '还没交回'));
    }
    体.appendChild(sec);

    /* 4) 实时产物 */
    sec = 段('artifacts', '实时产物');
    var art = v.实时产物 || {};
    if (art.可用 !== true) {
      sec.appendChild(el('div', 'bpv-note', '实时产物暂不可读取'));
    } else {
      var fs = Array.isArray(art.文件们) ? art.文件们 : [];
      if (!fs.length) sec.appendChild(el('div', 'bpv-note', '暂无实时产物'));
      else {
        var ul = el('ul', 'bpv-extrun-art');
        for (var i = 0; i < fs.length; i++) {
          var it = fs[i] || {};
          var li = el('li', '');
          li.appendChild(el('b', '', it.名字 != null ? it.名字 : '（无名）'));
          var parts = [];
          if (it.位置) parts.push(String(it.位置));
          if (it.类型) parts.push(String(it.类型));
          if (it.字节 != null) parts.push(String(it.字节) + ' B');
          if (it.修改于) {
            try {
              var d = new Date(it.修改于);
              if (d && !isNaN(d.getTime())) parts.push(d.toLocaleString());
            } catch (e0) { }
          }
          if (it.已删除) parts.push('（已删除）');
          if (parts.length) li.appendChild(document.createTextNode('  ' + parts.join(' · ')));
          ul.appendChild(li);
        }
        sec.appendChild(ul);
      }
    }
    体.appendChild(sec);

    /* 5) 执行过程 */
    sec = 段('steps', '执行过程');
    var 步骤 = Array.isArray(v.步骤) ? v.步骤 : [];
    if (!步骤.length) sec.appendChild(el('div', 'bpv-note', '还没有执行步骤'));
    else {
      var ol = el('ol', 'bpv-extrun-steps'); ol.id = 'bpv-extrun-steps';
      for (var j = 0; j < 步骤.length; j++) {
        var 步 = 步骤[j] || {};
        var sli = el('li', 'bpv-extrun-step');
        sli.setAttribute('data-kind', 步.类 == null ? '' : String(步.类));
        if (步.t != null) sli.appendChild(el('span', 't', String(步.t) + 's'));
        sli.appendChild(el('span', 'kind', 步.类 == null ? '' : String(步.类)));
        var sp = el('pre', 'bpv-extrun-pre bpv-extrun-text');
        sp.textContent = 步.文 == null ? '' : String(步.文);
        sli.appendChild(sp);
        if (步.码 != null) sli.appendChild(el('span', 'code', String(步.码) === '出错' ? '出错' : ('exit ' + 步.码)));
        if (步.在跑) sli.appendChild(el('span', 'code', '运行中'));
        if (步.中断) sli.appendChild(el('span', 'code', '已中断'));
        if (步.输出) {
          var det = document.createElement('details'); det.className = 'bpv-extrun-output';
          det.appendChild(el('summary', '', '输出'));
          var op = el('pre', 'bpv-extrun-pre bpv-extrun-output');
          op.textContent = String(步.输出);
          det.appendChild(op); sli.appendChild(det);
        }
        ol.appendChild(sli);
      }
      sec.appendChild(ol);
    }
    体.appendChild(sec);

    /* 旧轮次（摘要 only） */
    var 历次 = Array.isArray(v.历次) ? v.历次 : [];
    if (历次.length) {
      var hd = document.createElement('details'); hd.id = 'bpv-extrun-history'; hd.className = 'bpv-extrun-history';
      hd.appendChild(el('summary', '', '旧轮次（' + 历次.length + ' 次）'));
      var hul = el('ul', '');
      for (var k = 0; k < 历次.length; k++) {
        var a = 历次[k] || {};
        var hli = el('li', '');
        var str = '第 ' + (a.次 == null ? '?' : a.次) + ' 次 · ' + (a.执行者 || '—');
        if (a.model) str += ' · ' + a.model + (a.effort ? ' ' + a.effort : '');
        str += ' · ' + (Array.isArray(a.步骤) ? a.步骤.length : 0) + ' 步';
        if (String(a.次) === String(v.次)) str += '（当前）';
        hli.textContent = str; hul.appendChild(hli);
      }
      hd.appendChild(hul); 体.appendChild(hd);
    }

    if (元素.who) 元素.who.textContent = (v.号 == null ? '' : String(v.号)) + (v.名字 ? ' ' + v.名字 : '');
    同步补充(v);
  }

  /* ── 对话框 ── */
  function 建框() {
    var dlg = document.createElement('dialog');
    dlg.id = 'bpv-extrun-dialog';
    dlg.className = 'bpv-dialog';
    dlg.setAttribute('aria-labelledby', 'bpv-extrun-title');
    var card = el('div', 'bpv-card bpv-extrun-card');

    var head = el('div', 'bpv-extrun-head');
    var title = el('h3', 'bpv-title', '外部 run'); title.id = 'bpv-extrun-title';
    var closeBtn = el('button', 'bpv-btn', '×'); closeBtn.type = 'button'; closeBtn.id = 'bpv-extrun-close'; closeBtn.title = '关闭（Esc）';
    closeBtn.addEventListener('click', function () { 关(); });
    head.appendChild(title); head.appendChild(el('span', 'bpv-note', '只读')); head.appendChild(closeBtn);
    card.appendChild(head);

    var who = el('div', 'bpv-extrun-meta bpv-extrun-who'); who.id = 'bpv-extrun-who';
    card.appendChild(who);

    var sel = null;
    if (S.候选.length > 1) {
      var pick = el('div', 'bpv-extrun-pick'); pick.id = 'bpv-extrun-pick';
      var lab = el('label', 'bpv-note', '外部节点');
      sel = document.createElement('select'); sel.id = 'bpv-extrun-node'; sel.className = 'bpv-select';
      sel.title = '选一个外部节点，看它的任务与执行记录（只读）';
      for (var i = 0; i < S.候选.length; i++) {
        var c = S.候选[i], o = document.createElement('option');
        o.value = 号Of(c); o.textContent = 号Of(c) + ' ' + (c.名字 || '');
        sel.appendChild(o);
      }
      if (S.编号 != null) sel.value = S.编号;
      sel.addEventListener('change', 选节点变更);
      lab.appendChild(sel); pick.appendChild(lab); card.appendChild(pick);
    }

    var msg = el('p', 'bpv-note'); msg.id = 'bpv-extrun-msg'; msg.setAttribute('role', 'status');
    card.appendChild(msg);

    var body = el('div', 'bpv-extrun-body'); body.id = 'bpv-extrun-body';
    card.appendChild(body);

    var foot = el('div', 'bpv-foot');
    var refresh = el('button', 'bpv-btn', '刷新'); refresh.type = 'button'; refresh.id = 'bpv-extrun-refresh'; refresh.title = '立即重新读取';
    refresh.addEventListener('click', function () { 刷新(); });
    foot.appendChild(refresh); card.appendChild(foot);

    dlg.appendChild(card);
    dlg.addEventListener('close', function () { if (元素.dlg === dlg) 收场(); else { try { dlg.remove(); } catch (e) { } } }, { once: true });
    document.body.appendChild(dlg);

    元素.dlg = dlg; 元素.节点 = sel; 元素.消息 = msg; 元素.体 = body; 元素.底 = foot; 元素.刷新 = refresh;
    元素.补 = null; 元素.补注 = null; 元素.who = who;
    if (S.编号 != null) 同步谁();
  }

  function 选节点变更() {
    try {
      if (!元素.节点) return;
      S.编号 = 元素.节点.value;
      ++S.序; S.在途 = false; S.待刷 = false;
      if (S.计时) { clearTimeout(S.计时); S.计时 = 0; }
      S.数据 = null;
      去补充();
      if (元素.体) 清空(元素.体);
      定消息('', false);
      同步谁();
      画骨架();
      读();
    } catch (e) { 警('换节点失败：' + ((e && e.message) || e)); }
  }

  /* ── 刷新状态机（设计 §3.5）── */
  function 排(ms) {
    if (S.计时) { clearTimeout(S.计时); S.计时 = 0; }
    S.计时 = setTimeout(function () {
      S.计时 = 0;
      if (!S.开) return;
      if (document.hidden) { 排(10000); return; }
      读();
    }, ms);
  }

  function 读() {
    if (!S.开) return;
    if (host.getProject() !== S.项目) { 关(); return; }
    if (S.在途) { S.待刷 = true; return; }
    if (!S.编号) return;
    if (S.计时) { clearTimeout(S.计时); S.计时 = 0; }
    S.在途 = true;
    var 序 = ++S.序, 编号 = S.编号, 项目 = S.项目;
    定消息('正在读取外部 run…', false);
    var url = '/bp-studio/api/external-run?' + new URLSearchParams({ 项目: 项目, id: 编号, 视图: '工作' }).toString();
    fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (resp) {
      if (序 !== S.序 || !S.开) return null;
      if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : '?'));
      return resp.json().catch(function () { throw new Error('响应不是合法 JSON'); });
    }).then(function (data) {
      if (序 !== S.序 || !S.开) return;
      if (host.getProject() !== S.项目) { 关(); return; } /* 在途切项目 → 关框，不画旧数据 */
      S.在途 = false;
      if (!data || data.ok !== true) {
        定消息((data && data.message) || '读外部 run 失败', true);
        if (!S.数据) { 清空(元素.体); 元素.体.appendChild(el('div', 'bpv-note', '—')); }
        排(10000);
      } else {
        S.数据 = data.value || {};
        定消息('', false);
        画数据(S.数据);
        排((S.数据.在跑 === true || S.数据.收尾 === true) ? 3000 : 10000);
      }
      if (S.待刷) { S.待刷 = false; 读(); }
    }).catch(function (err) {
      if (序 !== S.序 || !S.开) return;
      if (host.getProject() !== S.项目) { 关(); return; }
      S.在途 = false;
      定消息('加载外部 run 失败：' + ((err && err.message) || String(err)), true);
      if (!S.数据) { try { 清空(元素.体); 元素.体.appendChild(el('div', 'bpv-note', '—')); } catch (e0) { } }
      排(10000);
      if (S.待刷) { S.待刷 = false; 读(); }
    });
  }

  function 刷新() {
    if (!S.开) return;
    if (host.getProject() !== S.项目) { 关(); return; }
    if (S.编号 == null) { 关(); 开(); return; } /* 空态：重新数候选 */
    读();
  }

  /* ── 开关 / 收场 ── */
  function 收场() {
    S.开 = false; ++S.序;
    if (S.计时) { clearTimeout(S.计时); S.计时 = 0; }
    S.在途 = false; S.待刷 = false;
    var d = 元素.dlg;
    if (d && d.parentNode) { try { d.parentNode.removeChild(d); } catch (e) { try { d.remove(); } catch (e2) { } } }
    S.数据 = null; S.编号 = null; S.项目 = null; S.候选 = [];
    元素.dlg = null; 元素.节点 = null; 元素.消息 = null; 元素.体 = null; 元素.底 = null;
    元素.刷新 = null; 元素.补 = null; 元素.补注 = null; 元素.who = null;
  }
  function 关() {
    var d = 元素.dlg;
    if (d) { try { if (d.open && typeof d.close === 'function') d.close(); } catch (e) { } }
    收场();
  }

  function 开(起号) {
    try {
      if (S.开) 关();
      var 项目 = host.getProject();
      if (!项目) { if (typeof host.status === 'function') host.status('先选中一个项目', 'warn'); return; }
      var 候选 = 外部节点们(host.getTree());
      S.项目 = String(项目);
      S.候选 = 候选;
      S.编号 = 默认编号(候选, 起号);
      S.数据 = null; S.在途 = false; S.待刷 = false;
      S.开 = true;
      建框();
      try { if (typeof 元素.dlg.showModal === 'function') 元素.dlg.showModal(); } catch (e0) { 警('showModal 失败：' + ((e0 && e0.message) || e0)); }
      if (!候选.length) { 画空态(); return; }
      画骨架();
      读();
    } catch (e) { 警('打开失败：' + ((e && e.message) || e)); }
  }

  /* ── 初始化：顶栏入口钮 + 三个常驻监听 ── */
  function 初始化() {
    注样式();
    var st = document.getElementById('status');
    var head = document.querySelector ? document.querySelector('header') : null;
    if (st && st.parentNode) {
      var btn = el('button', 'bpv-extrun-entry', '外部 run');
      btn.type = 'button'; btn.id = 'bpv-extrun-entry';
      btn.title = '外部 run：看外部节点（Codex / Claude Code）的任务与执行记录（只读）';
      btn.addEventListener('click', function () {
        if (!host.getProject()) { if (typeof host.status === 'function') host.status('先选中一个项目', 'warn'); return; }
        开();
      });
      st.parentNode.insertBefore(btn, st);
    } else if (head) {
      var btn2 = el('button', 'bpv-extrun-entry', '外部 run');
      btn2.type = 'button'; btn2.id = 'bpv-extrun-entry';
      btn2.title = '外部 run：看外部节点（Codex / Claude Code）的任务与执行记录（只读）';
      btn2.addEventListener('click', function () {
        if (!host.getProject()) { if (typeof host.status === 'function') host.status('先选中一个项目', 'warn'); return; }
        开();
      });
      head.appendChild(btn2);
    } else {
      警('header 不在，入口不装');
    }

    window.addEventListener('bpv-frame', function (ev) {
      if (!S.开) return;
      var d = ev && ev.detail;
      var key = d && (d.项目 != null ? d.项目 : d.root);
      if (key == null || String(key) !== S.项目) return;
      读();
    });
    document.addEventListener('visibilitychange', function () {
      if (S.开 && document.visibilityState === 'visible') 读();
    });
    window.addEventListener('pagehide', function () {
      if (S.计时) { clearTimeout(S.计时); S.计时 = 0; }
    });
  }

  window.BpvExtRun = { version: VERSION, open: 开, close: 关, refresh: 刷新 };
  初始化();
})();
