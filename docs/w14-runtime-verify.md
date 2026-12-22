# W14 卡片圆角系统 运行验（2026-12-22 15:0x）

合并 778d576（merge p14/cardradius）；部署 viewer.html + 6 assets（glass/cardskin/cardbuttons/hero/inbox/inboxtalk）。push。

## 结果 PASS（computed，实质 viewer iframe）
- `--at-radius-node` = 15px；`.nbrick` borderRadius **15px**
- `.bhead` **14px 14px 0px 0px**；`.rail` **0 0 0 14px**；`.node-status-mark` 0 0 0 14px；`::before` borderTopLeftRadius **14px**
- `.nknot` **0 14px 14px 0**
- `.bpv-inbox` **18px**；overflowY auto
- （bfoot / xtag / btype：当前 6 砖里没有这些元素 → null 未量）

## 截图
- 放大 crop 确认：rail / 已停止条 / 待确认条 / nknot 跟外框同心；收件箱面板 18 圆角
- 过程：部署后侧栏停在 团队协作 tab → UIA SelectionItem.Select Blueprint tab → iframe 已是 Wave14（n=6, radius 15）