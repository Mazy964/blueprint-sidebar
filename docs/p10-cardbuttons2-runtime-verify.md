# P9 Wave9 · F2 修后运行验（2026-12-22）

合并 59c8875（merge p10/cardbuttons2）+ 部署 viewer-cardbuttons.js。

## 结果 PASS
- tools 3 钮同 top 260（left 494/513/532）→ 横排 ✓；acts 同排（278/277）✓
- bhead grid-template-rows `24px 24px`；btnW 22px（bhH rect 35 = 48 × zoom0.73）
- 截图 crop：第一行 ↶ ⧉ 删 · 第二行 P ▶ · 小玻璃圆角钮；状态 pill（待回答/待确认）+ legend 三色 pill 都在
- iw 827（比 846 窄 19）→ header 正常折 2 行（headerfit active, hh66, vtop 219 跟着）→ 非回归

## Wave 9 最终
- E 连线状态色 ✓ · G pill+legend+hover lift ✓ · F 按钮（22px 玻璃钮）+ F2 横排 ✓