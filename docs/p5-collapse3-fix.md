# P4·O 修2：折叠后重线 — 隐藏 kidsOf 残余曲线（t90）

- 分支 `p5/collapse3`（worktree `Blueprint-Sidebar-p5-collapse3`，基线 master `e034db9`）；执行 writer-ds2，2026-12-22。
- 只改 `assets/viewer-collapse.js`（`+28/−2`，现 ~160 行）+ 本档；viewer.html / canvas / 其它 assets 不动。

## 症状与根因

- t87 修（p5/collapse2）把 `台树` 的 children 按 上一层 补上后折叠 OK（.nknot 出现、折起生效），但**展开时 #wires 对同一条父子边出现 2 条 path**：
  - kidsOf 旧 bez 曲线：`M260,124 C155,124 155,268 50,268`，只有 `data-from`/`data-to`/stroke/stroke-width；
  - 宿主 排台树 直角线：`M140,168 V196 H150 V224`，带 `data-canvas-wire` / `data-vertical=1` / `data-elbow=28` / `data-tint=…|1.25`。
- 根因：`台树` 以前 children 清空（canvas client.js:1737），MirrorRender 的旧 kidsOf 父子连线循环（client.js:1077-1099，`:1095-1099` 里 `bez(me.execR, anchors[k].execL, …, from, to)`）是休眠的；t87 填了 children 后被唤醒。宿主线走 `宿主.线们`（:1116-1132）本来就画了全部 连线们。

## 修法（assets/viewer-collapse.js）

- 加 `重线屏蔽` 常量 + `注折叠样式()`（:145-157）：创建一个 `<style id="bpv-collapse-style">`（`createElement('style')` + `textContent`，`document.head` 一次；已存在 id 即 return）；初始化时调用（:158）。
- 样式文本：

```css
#wires > path:not([data-canvas-wire]):not([data-keep]):not([data-cross]) { display: none !important; }
```

- 选择器只取 `#wires` 直接子 path；保留 `data-canvas-wire`（宿主 排台树 线）、`data-keep`（区框等）、`data-cross`（选线）→ 只隐藏 kidsOf 旧 bez 曲线。

## #wires 内 path 来源全审计（本机 @wbohui123/blueprint-canvas 2.0.10 client.js + 本 viewer）

| 来源 | client.js 行 | 属性 | 我们的选择器 |
|---|---|---|---|
| 宿主 排台树 线（图纸折线，竖/横/elbow） | :1130-1131（`paths.push`） | `data-canvas-wire`（图纸=!!宿主.连线们）+ ↓from/to/tint/vertical/elbow | **保留** |
| kidsOf 旧父子 bez 曲线 | :1095-1099 → `bez` :1064 | `data-from`/`data-to`、stroke、stroke-width（**无** canvas-wire/keep/cross） | **隐藏（目的）** |
| goalL 配对线（bez） | :1082-1085 | 无 from/to（bez 仅 host&&to 时加） | 无此线：宿主时 :1029 `continue` 不建 ngbrick → 无 goalL（不是 path 命中） |
| previous 接续线 | :1088-1094（stage 的 :1092 直接 push） | data-from/to | 无此线：台树.js 不产 previous/continuationType |
| 画选线（data-cross） | :1260-1266（insertAdjacentHTML） | `data-cross` | **保留**（且 viewer 没传 选中线 → 当前不产） |
| 区框 | :1106-1110 | `<rect data-keep>` / `<text data-keep>`（非 path） | **保留**（path 选择器不打它们） |

→ 现在 viewer 的 #wires 里 path 只有「宿主线」与「kidsOf 旧曲线」两种；选择器正好只隐藏后者。若以后新增无以上属性的合法 path 需再核（本档如实标注）。

## 验证与边界

- `node --check assets/viewer-collapse.js` → exit 0。
- 独立 vm 样式测试 15/15：新载恰 1 个 `style#bpv-collapse-style`、textContent 选择器逐字、append head；再载/已有 id 不重复；truth table host 线/keep/cross 保留、kids bez 隐藏。
- 旧验回归：p5/collapse2 wrapper vm 18/18；BpvCollapse API 26/26；import 真 `台树.js` 10/10（含方案灰卡；walk 序==原 全）。
- 未做真浏览器实机测（留部署后队长验：展开后 #wires 应每条边 1 条 `data-canvas-wire` path）。
