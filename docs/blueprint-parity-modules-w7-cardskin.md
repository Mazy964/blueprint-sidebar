# Wave 7 · 卡片皮肤（节点砖）对齐 dsh-agent-teams（2026-12-22）

用户：「卡片的风格还没改」—— Wave6 只改了画布底 + Hero + glass token，砖 `.nbrick` 还是原版方角卡。
现状（实测）：`.nbrick o-ask is-confirm ntree ncompact ndock k-node t-普通`，子 `.bhead` / `.band s-ask`；radius 0px；bg rgb(21,21,23)（W skin）；border 1px solid 状态色；box-shadow none。
目标：把节点砖改成 dsh-agent-teams 风格的圆角玻璃卡（ActivityPanel.module.css 的 taskCard 等类：圆角、细边、软阴影、hover 提升）。

## 模块
| 模块 | 分支/worktree | 文件 |
|---|---|---|
| **Z 卡片皮肤** | `p8/cardskin` · `..\Blueprint-Sidebar-p8-cardskin` | `assets/viewer-cardskin.js` |

## v39 预备
- viewer.html head 增 1 个 script 挂载点：viewer-cardskin.js

## 硬约束
- 只换皮：不动交互（点击/拖/选中/加号/按钮）；深/浅主题都要；砖内 .bhead/.band 的既有状态色仍可读；不破 .nknot/拖放/方案审核条/inbox 等浮层。
- 覆盖面要查全：.nbrick 的各种状态（o-run/o-done/o-ask/o-wait/o-idle/o-stop…）、.ngbrick？（方案灰卡）、selected（.sel?）、is-confirm…