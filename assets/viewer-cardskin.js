/* Blueprint 侧栏 viewer·节点砖卡片皮肤 —— assets/viewer-cardskin.js（P7·Z，window.BpvCardSkin v1，2026-12-22 writer-ds2，t125）。
   契约 = docs/p8-cardskin-design.md（t124，106 行）。v39 挂载点 viewer.html:126（defer，404 静默）；纯新增、零共享改动。
   只注入 1 个 style#bpv-cardskin-style：设计 §3.2 的 CSS 等价实现 ——
     .nbrick/.ngbrick border-radius var(--at-radius-md, 12px)；.nbrick box-shadow var(--at-shadow-card)；
     .ngbrick box-shadow none；.bhead 顶两角 / .bfoot 底两角 = radius-md - 1px 配套圆角。
   ⚠ 设计 §3.2/§3.3 的「#stage .nbrick 是 0-1-1、低于 .nbrick.o-ask 0-2-0」算式不成立（#=ID，实为 1-1-0）：
   照抄会压掉 .nbrick.o-ask/o-stop 呼吸环、o-idle none、is-marked 等既有 box-shadow（Z2 破坏；Chrome 实测）。
   本实现按设计意图改用 :where(#stage) .nbrick = (0,1,0)：同特异度晚注入赢基类；状态/置顶/标记类 (0,2,0+) 
   仍赢 → ask/stop 呼吸环、idle 压平、is-marked 等语义保留。详见 CSS 首注。
   只加 radius+shadow；**绝不加 overflow:hidden**（.xtag 外部角标 top:-9px 半露砖外会被切）；
   不动 border/background/transform/hover；.nknot 是 #stage 兄弟不受影响。深浅主题走既有 --at-radius-md /
   --at-shadow-card（viewer.html:177/:190/:218 两套）自动适配。纪律：纯 CSS 注入；window.BpvCardSkin/style-id
   幂等；零 BpvHost/网络/定时器/observer/监听/innerHTML。 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.BpvCardSkin) return; /* 幂等 */
  try {
    window.BpvCardSkin = { version: 1 };
    if (!document.getElementById('bpv-cardskin-style')) { /* style 也幂等 */
            var CSS = "/* 只加圆角+阴影；border/background/transform/hover 一律不动。\n   ⚠ 修正设计 §3.2 的选择器权重：设计记 #stage .nbrick 为 0-1-1 并称低于 .nbrick.o-ask(0-2-0)；\n   实际 #=ID 权重 → (1,1,0) > (0,2,0)，照抄会把状态/置顶/标记的 box-shadow 全部压成卡影（Chrome 实测）。\n   改用 :where(#stage) 把 #stage 的 ID 权重归零 = (0,1,0)：同特异度、本 style 晚于 canvas.css → 赢基类，\n   .nbrick.o-ask/o-stop/o-idle/o-gone、.is-marked、.bpc-lift、.is-add-origin 等 (0,2,0+) 仍赢 → 设计 Z2 语义保留。\n   其余照设计 §3.2。 */\n:where(#stage) .nbrick, :where(#stage) .ngbrick { border-radius: var(--at-radius-md, 12px); }\n/* 基卡玻璃阴影：状态/修饰类特异度更高会压过它——语义保留（同设计意图） */\n:where(#stage) .nbrick { box-shadow: var(--at-shadow-card); }\n/* 方案灰卡（虚线透明）：只圆角、不给阴影 */\n:where(#stage) .ngbrick { box-shadow: none; }\n/* 内行配套圆角（防 nroot 顶栏实底方角穿帮）；低于 data-blueprint-* 既有 bhead 圆角规则，不抢它们 */\n:where(#stage) .nbrick .bhead, :where(#stage) .ngbrick .bhead {\n  border-radius: calc(var(--at-radius-md, 12px) - 1px) calc(var(--at-radius-md, 12px) - 1px) 0 0; }\n:where(#stage) .nbrick .bfoot { border-radius: 0 0 calc(var(--at-radius-md, 12px) - 1px) calc(var(--at-radius-md, 12px) - 1px); }\n/* 选中：outline 已跟随 border-radius（Chrome），无额外处理；hover 不做 transform（砖绝对定位布局） */\n";
      var s = document.createElement('style');
      s.id = 'bpv-cardskin-style';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    }
  } catch (error) {
    try { console.warn('[bpv-cardskin] 初始化失败：', (error && error.message) || error); } catch (e) { }
  }
})();
