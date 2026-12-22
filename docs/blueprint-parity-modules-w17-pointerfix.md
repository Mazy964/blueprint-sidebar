# Wave 17 · 卡片按钮无效：viewport pointer capture 抢走 click

## 现象（实测）
- 真实 CUA 点击 N4 的 node-mark：pointerdown/mousedown target=node-mark，但 **mouseup/click target=DIV(#viewport, className '')**；button 的 click handler 不触发 → 标记不变。
- 程序化 `button.click()` 触发 handler（mark false→true）→ 以前只用 .click() 验过，没发现。

## 根因
- viewer.html:737-741 viewport.addEventListener('pointerdown', ...) 无条件 `viewport.setPointerCapture(e.pointerId)`（注释 B7：指针移出窗口也能收到 up）。
- capture 后 pointer/mouse 事件重定向到 viewport → click target 变成 viewport → 卡片内所有 click handler（node-* 按钮、.band 点卡进会话…）都收不到。
- 从 baseline 0a009bb 就存在。

## 修法（w17）
- pointerdown 不立刻 setPointerCapture；改为 pan() 真正开始拖（位移>4px）时再 setPointerCapture（同 canvas 拖砖 client.js:4050 的做法）。
- pointerdown 时若 e.target.closest('button, a, input, textarea, select, label, summary, [role="button"]') → 不起 pan。
- release 里已有 hasPointerCapture 判断；保存 pointerId 到 down。

## 验收
- 真实指针：button click handler 触发（node-mark 状态变）；band click 也能到。
- 拖空白仍 pan；拖出窗口仍 release；无卡死。