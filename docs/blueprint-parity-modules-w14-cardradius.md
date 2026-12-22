# Wave 14 · 卡片圆角系统（K3 设计 docs/k3-card-ui-review.md → 实施）

用户：卡片 UI 圆角套方角乱七八糟 → 完全参考 dsh-agent-teams UI 设计，系统性设计（K3 已给方案）。

## 补丁清单（K3 §5；详见 docs/k3-card-ui-review.md）
① viewer.html:183 token 块：--at-radius-card 15→18，新增 --at-radius-node:15px / --at-radius-btn:8px / --at-radius-chip:6px
② viewer-glass.js：删重复 --at-radius-card:18 定义（消双事实源）
③ viewer-cardskin.js 升 v3：.nbrick/.ngbrick 16→var(--at-radius-node,15px)；bhead/bfoot 用 calc 同心；§4-B 五条零件圆角（rail / node-status-mark 三段 / nknot / xtag pill）；卡影 shadow-card→shadow-sm
④ viewer-cardbuttons.js：7→8（+ addplus 同档）；.btype chip 6
⑤ viewer-inbox.js + viewer-inboxtalk.js：.bpv-inbox 18 + overflow hidden + head sticky + hover；mark 6px 50%；inboxtalk 控件半径
⑥ viewer-hero.js：dot 3px→50%；hero 子卡 14→var(--at-radius-md)

## 流程
t179 写（writer-ds2）→ t180 查（reviewer-ds3）→ t181 验（executor-ds2）→ 合并 → 部署 → 截图/computed 运行验。

## 纪律
- 只改 viewer 侧 CSS；canvas 包本体不动。
- 特异度带 body .bpc 前缀（@scope proximity 反杀，cardskin 头注已记）。
- 验收：七态×深浅 的圆角 computed；截图上不再有方角压圆角。