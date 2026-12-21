# Wave 8 · DAG 风（仿 dsh-agent-teams「任务依赖」段）

用户：「卡片和画布仿照 dsh-agent-teams 任务依赖部分」。

## 取证（dsh-agent-teams-ref/src/client/ActivityPanel.module.css）
- 画布 .dagStage: radius16; padding 26px 28px; border 1px solid --at-border-glass;
  background: radial-gradient(color-mix(label-tertiary 28%, transparent) 1px, transparent 1px) 18px 18px, linear-gradient(180deg, color-mix(accent-soft 52%, transparent), --at-surface-soft);
  box-shadow: inset 0 1px 4px business 7%
- 连线 .dagEdges path: fill none; stroke 2; waiting=tertiary 48% dashed 4 4; completed=success 2.2; running=business 2.4 dashed 6 5 + dagDashFlow 1.2s; paused=warn dashed 4 4; active 3
- 卡片 .dagNode: border 1.5px solid --at-border-glass; radius 15; bg --at-surface-strong; shadow --at-shadow-sm; padding 6 8 (workspace 10 12 9 15);
  flex column gap4; 左 3.5px 语义色条 ::before; hover border business + shadow-hover + translateY(-2px); selected ring 3px business16%
  head: dagNodeId (mono 11px bold, accent-soft bg, radius6, padding 1 7, business color) + dot; label 11/600; foot: assignee+model;
  dagStatusPill: pill radius, 11px 620, success bg/border; running pill; legend pills data-tone completed/running/waiting

## 模块
| 模块 | 分支/worktree | 文件 |
|---|---|---|
| **W8 DAG 风** | `p9/daglook` · `..\Blueprint-Sidebar-p9-daglook` | `assets/viewer-daglook.js` |

## v40 挂载点
- viewer.html: viewer-daglook.js（在 viewer-cardskin.js 之后）

## 硬约束
- 只换皮；不破交互（drag/选中/点击/折叠/英雄条/headerfit）。
- 需处理与 W（canvas 渐变）/cardskin v2（radius16/::before shadow）的冲突：后加载覆盖。
- 逐项取舍：我们的砖有 bhead/band 原结构（action 栏等）不能改 DOM；可以做 CSS-only 的近似（边框/圆角/底色/阴影/左侧色条）+ 能做的点阵/连线。