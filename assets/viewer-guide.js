/* Blueprint viewer 页内模块·N 使用说明（p3/guide 分支 v1，t59 执行，2026-12-21）。
   契约 = docs/p3-guide-design.md（t55 设计）：顶栏最右书本 icon 钮 → 页内同文档 dialog 三页说明
   （纯 DOM 文本，UIA 可读；上一页 / 下一页 /「看完了 ✓」/ ← → 键 / Esc）。
   v1 纯静态：只写 §2 三页逐字文案（基线 v35）；不读树、不发请求、不订阅 bpv-frame、不依赖 BpvHost。
   挂载：header.insertBefore(btn, #status)（无 header / 无 #status → no-op，不半挂）。
   入口：button#bpv-guide-open（icon-only，aria-label=使用说明，aria-haspopup=dialog，
   aria-expanded 随开合）；dialog#bpv-guide-dialog（3 个 section 互斥 hidden，folio 01-03，
   role=status aria-live=polite 页播报，关闭即 remove，重开回第 1 页）；样式只新增 .bpv-guide-*。
   纪律：零网络 / 零定时器 / 零观察器 / 零存储；单例幂等；全部 textContent 拼装（不拼 HTML）；
   无常驻 document/window 监听（只挂 dialog 自身，随 dialog 删除消失）。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvGuide) return;                       /* 幂等：重复加载只认第一份 */
  if (document.getElementById('bpv-guide-open')) return;
  try {
    var GAP_LABEL = '这一版还没有：';
    var PAGES = [
      {
        "名": "顶栏与项目",
        "条们": [
          "最左的项目下拉：换一个蓝图项目；旁边「项目列表」：搜索 / 换项目 / 重命名 / 删除（移回收站）/ ＋从零开始 / ＋继承项目。",
          "「新建项目」填名字建一个；「刷新」重读树；「适配」把全图放回视野。",
          "「竖排 / 横排」钮切换图纸方向（本机记住）；加节点表单根层有「模板」：选模板按「建好」整棵开成新树，也可「存成模板」。",
          "还没有节点时，画布中间出现首页卡：点「加第一个节点」开始，或点「最近」的项目卡换一张。",
          "最右的书本钮就是这份「使用说明」，随时可再翻。",
          "顶栏「插槽」：看这个节点收到的框架块；「这个节点不要它」（再点一次确认）、「放回」、从架子「插上」一块——只动这个节点这一层。"
        ],
        "缺口": "上游的「等你」橙点提示、模板预览、外置节点的就绪灯与外部模型选择。"
      },
      {
        "名": "画布与节点砖",
        "条们": [
          "砖顶是类型与编号，中间是名字，下面是任务说明与状态；绿色 ✓ 和「交了」都表示已交付。",
          "点卡片 → 进它的对话（在 DSH 的会话里看回复与交付）。",
          "砖上小钮：启动／暂停只控这个节点；旗子循环 无→黄→红；删除要核对（移入回收站）；版本可看可切；换类型（普通⇄专家）。",
          "拖动卡片：拖到卡上＝接在它下面；拖到同层缝＝排先后；拖到空白＝成根。",
          "「＋」在卡下加子节点、根排尾加一个根、空图中央加第一个；都打开「加节点」表单（名字、关键信息、上一层、模型、档位、类型／大师）。",
          "图纸上方的「全部启动／全部停止」一次启停整棵树。",
          "有子节点的砖右边有折叠钮（▸／▾）：点它折起整枝，再点展开；折叠态本机记住（换项目各管各）。",
          "加节点时选了「上一层」，就能勾「继承上下文」：新节点从上一层做完的最后一轮分叉出会话（仍停着）。"
        ],
        "缺口": "上游的「重置」钮、外部 run 页等。"
      },
      {
        "名": "对话与成果",
        "条们": [
          "点节点砖＝在 DSH 会话里看它的回复和交付；「对节点说」补一句话：在跑就插进这一轮，停着就开一轮。",
          "「设档位」给节点选模型与思考强度。",
          "收件箱：总管卡左侧「等你 N 件」，点一行进那个节点的对话；顶栏「收件箱」看只读清单。",
          "有节点问你就点右下「N 件待答」角标作答；有分工方案待定，灰卡上的审核条可取「确认 / 改 / 不要 / ＋新增节点」。",
          "左下「🗂 文件廊」：16:9 卡片看节点产出，能预览、打开、定位。"
        ],
        "缺口": "上游右栏十页签整排（轨迹 / 插槽 / Skill / 自定义节点 / Agent 选择 / API / 软件…）、media 页、外部 run 页、9 个插件。"
      }
    ];

    var SVG_NS = 'http://www.w3.org/2000/svg';
    var openBtn = null;
    var dlg = null;
    var teardown = null;
    var page = 0;
    var sections = [];
    var folioEl = null;
    var liveEl = null;
    var prevBtn = null;
    var nextBtn = null;

    var CSS = [
      'header button.bpv-guide-open{box-sizing:border-box;width:30px;min-width:30px;height:28px;padding:0;flex:none}',
      'header button.bpv-guide-open[aria-expanded="true"]{border-color:var(--at-accent-border);background:var(--at-accent-soft);color:var(--dsw-alias-state-business-primary,#7a95ff)}',
      'dialog.bpv-guide{box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:calc(100vh - 32px);margin:auto;padding:0;border:0;background:transparent;color:inherit}',
      'dialog.bpv-guide:focus{outline:none}',
      '.bpv-guide-card{padding:16px 18px;gap:12px;overflow:auto;max-height:calc(100vh - 32px)}',
      '.bpv-guide-head{display:flex;align-items:center;gap:10px}',
      '.bpv-guide-folio{flex:none;font-family:var(--at-font-mono);font-size:11px;letter-spacing:.04em;color:var(--dsw-alias-state-business-primary,#7a95ff);white-space:nowrap}',
      '.bpv-guide-head .bpv-title{flex:1;min-width:0}',
      '.bpv-guide-close{box-sizing:border-box;flex:none;width:24px;min-width:24px;height:24px;min-height:24px;padding:0;border-radius:8px;line-height:1}',
      '.bpv-guide-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
      '.bpv-guide-h{margin:0;font-size:15px;font-weight:660}',
      '.bpv-guide-list{margin:6px 0 0;padding-left:1.15em;display:flex;flex-direction:column;gap:6px;font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#a7adb8)}',
      '.bpv-guide-gap{margin:10px 0 0;padding-top:9px;border-top:1px dashed var(--at-border-subtle);font-size:12px;color:var(--dsw-alias-label-tertiary,#8a8f98)}',
      '.bpv-guide-foot{display:flex;justify-content:flex-end;gap:8px}'
    ].join('\n');

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function svgEl(tag, attrs) {
      var n = document.createElementNS(SVG_NS, tag);
      if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
      return n;
    }

    function injectStyle() {
      if (document.getElementById('bpv-guide-style')) return;
      var style = document.createElement('style');
      style.id = 'bpv-guide-style';
      style.textContent = CSS;
      (document.head || document.documentElement).appendChild(style);
    }

    function buildOpenButton() {
      var btn = document.createElement('button');
      btn.id = 'bpv-guide-open';
      btn.className = 'bpv-guide-open';
      btn.type = 'button';
      btn.setAttribute('aria-label', '使用说明');
      btn.title = '使用说明（三页）';
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-expanded', 'false');
      var icon = svgEl('svg', {
        viewBox: '0 0 24 24', width: '16', height: '16', fill: 'none', stroke: 'currentColor',
        'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'aria-hidden': 'true', focusable: 'false'
      });
      icon.appendChild(svgEl('path', { d: 'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14' }));
      btn.appendChild(icon);
      btn.addEventListener('click', function () { if (dlg) return; openGuide(); });
      return btn;
    }

    /* 翻页状态机：page 0/1/2；三 section 互斥 hidden；folio / 播报 / prev / next 文案同步。 */
    function show(n) {
      if (!dlg) return;
      if (n < 0) n = 0;
      if (n > PAGES.length - 1) n = PAGES.length - 1;
      var prevHadFocus = document.activeElement === prevBtn;
      page = n;
      for (var i = 0; i < sections.length; i++) sections[i].hidden = (i !== n);
      folioEl.textContent = '0' + (n + 1) + ' / 03';
      liveEl.textContent = '第 ' + (n + 1) + ' 页，共三页 · ' + PAGES[n].名;
      prevBtn.disabled = (n === 0);
      var last = n === PAGES.length - 1;
      nextBtn.textContent = last ? '看完了 ✓' : '下一页 →';
      nextBtn.title = last ? '看完并关闭说明书' : '下一页';
      if (prevBtn.disabled && prevHadFocus) { try { nextBtn.focus(); } catch (e) { } }
    }

    function openGuide() {
      if (dlg) return;

      var d = document.createElement('dialog');
      d.id = 'bpv-guide-dialog';
      d.className = 'bpv-dialog bpv-guide';
      d.setAttribute('aria-labelledby', 'bpv-guide-title');
      d.setAttribute('tabindex', '-1');

      var card = el('div', 'bpv-card bpv-guide-card');

      var head = el('div', 'bpv-guide-head');
      var folio = el('span', 'bpv-guide-folio', '01 / 03');
      folio.id = 'bpv-guide-folio';
      var h2 = el('h2', 'bpv-title', '使用说明');
      h2.id = 'bpv-guide-title';
      var closeBtn = el('button', 'bpv-btn bpv-guide-close', '×');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', '关闭使用说明');
      closeBtn.title = '关闭（Esc）';
      head.appendChild(folio);
      head.appendChild(h2);
      head.appendChild(closeBtn);
      card.appendChild(head);

      var live = el('p', 'bpv-guide-sr', '第 1 页，共三页 · ' + PAGES[0].名);
      live.id = 'bpv-guide-status';
      live.setAttribute('role', 'status');
      live.setAttribute('aria-live', 'polite');
      card.appendChild(live);

      var mySections = [];
      for (var i = 0; i < PAGES.length; i++) {
        var pg = PAGES[i];
        var sec = el('section', 'bpv-guide-page');
        sec.setAttribute('data-page', String(i + 1));
        sec.setAttribute('aria-label', pg.名);
        if (i > 0) sec.hidden = true;
        var h3 = el('h3', 'bpv-guide-h', pg.名);
        var ul = el('ul', 'bpv-guide-list');
        for (var j = 0; j < pg.条们.length; j++) ul.appendChild(el('li', null, pg.条们[j]));
        var gap = el('p', 'bpv-guide-gap');
        gap.appendChild(el('b', null, GAP_LABEL));
        gap.appendChild(document.createTextNode(pg.缺口));
        sec.appendChild(h3);
        sec.appendChild(ul);
        sec.appendChild(gap);
        card.appendChild(sec);
        mySections.push(sec);
      }

      var foot = el('div', 'bpv-guide-foot');
      var prev = el('button', 'bpv-btn bpv-guide-prev', '← 上一页');
      prev.type = 'button';
      prev.id = 'bpv-guide-prev';
      prev.disabled = true;
      var next = el('button', 'bpv-btn bpv-btn-primary bpv-guide-next', '下一页 →');
      next.type = 'button';
      next.id = 'bpv-guide-next';
      foot.appendChild(prev);
      foot.appendChild(next);
      card.appendChild(foot);
      d.appendChild(card);

      sections = mySections;
      folioEl = folio;
      liveEl = live;
      prevBtn = prev;
      nextBtn = next;

      /* 收尾只跑一次：close() 触发的异步 close 事件 / Esc 的原生 close / 显式 closeGuide 共用。 */
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        try { if (d.open) d.close(); } catch (e) { }
        try { d.remove(); } catch (e) {
          try { if (d.parentNode) d.parentNode.removeChild(d); } catch (e2) { }
        }
        if (dlg === d) dlg = null;
        if (teardown === finish) teardown = null;
        if (openBtn) {
          openBtn.setAttribute('aria-expanded', 'false');
          try { openBtn.focus(); } catch (e) { }
        }
      }

      closeBtn.addEventListener('click', function () { closeGuide(); });
      prev.addEventListener('click', function () { if (!dlg) return; if (page > 0) show(page - 1); });
      next.addEventListener('click', function () {
        if (!dlg) return;
        if (page < PAGES.length - 1) show(page + 1);
        else closeGuide();
      });
      d.addEventListener('click', function (ev) { if (ev.target === d) closeGuide(); });
      d.addEventListener('keydown', function (ev) {
        if (!dlg || ev.defaultPrevented) return;
        if (ev.key === 'Tab') {
          /* 原生 modal 在末位 Tab 会先落到 body（失焦一步）再回第一枚；这里显式做 Tab 循环：
             close → prev（可用时） → next → close（Shift+Tab 反向），保证 N4「不逃出 dialog」。 */
          if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
          ev.preventDefault();
          var ring = [closeBtn];
          if (!prev.disabled) ring.push(prev);
          ring.push(next);
          var at = ring.indexOf(document.activeElement);
          var step = ev.shiftKey ? -1 : 1;
          var to = at < 0 ? (ev.shiftKey ? ring.length - 1 : 0) : (at + step + ring.length) % ring.length;
          try { ring[to].focus(); } catch (e) { }
          return;
        }
        if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey) return;
        var key = ev.key;
        if (key === 'ArrowRight' || key === 'Right') {
          if (page < PAGES.length - 1) { ev.preventDefault(); show(page + 1); }
        } else if (key === 'ArrowLeft' || key === 'Left') {
          if (page > 0) { ev.preventDefault(); show(page - 1); }
        }
      });
      d.addEventListener('close', finish);

      dlg = d;
      teardown = finish;
      (document.body || document.documentElement).appendChild(d);
      show(0);
      try {
        d.showModal();
      } catch (err) {
        finish();
        try { console.warn('[bpv-guide] 无法打开说明：', (err && err.message) || err); } catch (e) { }
        return;
      }
      openBtn.setAttribute('aria-expanded', 'true');
      try { d.focus(); } catch (e) { }
    }

    function closeGuide() {
      if (teardown) teardown();
    }

    var header = document.querySelector('header');
    var statusEl = document.getElementById('status');
    if (!header || !statusEl || !header.contains(statusEl)) return;

    injectStyle();
    openBtn = buildOpenButton();
    header.insertBefore(openBtn, statusEl);

    window.BpvGuide = {
      版本: 'guide-v1',
      open: openGuide,
      close: closeGuide,
      state: function () { return { open: !!(dlg && dlg.open), page: page }; }
    };
  } catch (e) {
    try { console.warn('[bpv-guide] 初始化失败：', (e && e.message) || e); } catch (_) { }
  }
})();
