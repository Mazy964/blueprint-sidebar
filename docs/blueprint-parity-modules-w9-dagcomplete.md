# Wave 9 · DAG 风补完（系统性一批：连线状态色 / 卡片按钮换肤 / 剩余对齐）

用户：「做（连线状态色），同时卡上的按钮你还没动呢，不要总是一点一点改，系统性的改」

## 现状取证
- 卡上按钮：`.nbrick` 内 5 个 button — `node-attach-independent`（接到节点） · `node-switch`（换类型） · `node-delete`（删除） · `node-mark`（标为黄色） · `node-toggle`（启动） — 全含 `svg.node-icon` 16×16；**computed 全是浏览器默认样式**（bg rgb(240,240,240) · radius 0px · padding 1px 6px · font 13.33px）；尺寸 21×14 / 16×17。
- 还有 addplus 的 `.bpv-root-add` / `.bpv-card-add`（＋）按钮在砖周边。
- 连线：`#wires path[data-canvas-wire]`，只有 data-from/to/data-tint，无状态；W8 只改了 stroke-width 2 + round。节点状态字段：getTree().nodes[].状态 （值：交了 / 在做 / 等你 / 等节点 / 停了 / 没开始）。

## 模块
| 模块 | 分支 / worktree | 文件 | 内容 |
|---|---|---|---|
| **E 连线状态色** | `p10/wirestate` · `..\Blueprint-Sidebar-p10-wirestate` | `assets/viewer-wirestate.js` | JS 读 getTree 节点状态 → 给 #wires path 打 data 属性 → CSS：completed=success 2.2 实线；running=business 2.4 dashed 6 5 + 动画；waiting=tertiary 48% dashed 4 4；paused=warn dashed；failed=error。触发：bpv-frame、初始、MutationObserver(#wires) 或重新渲染后重打。 |
| **F 卡片按钮换肤** | `p10/cardbuttons` · `..\Blueprint-Sidebar-p10-cardbuttons` | `assets/viewer-cardbuttons.js` | .nbrick 内 5 个 button + .node-icon → 玻璃小图标钮（≥22×22 点击区、圆角、surface/border、hover accent、delete hover 红、focus 环）；addplus 的 .bpv-card-add/.bpv-root-add ＋ 也统一。不改点击行为。 |
| **G DAG 风补完** | `p10/dagpolish` · `..\Blueprint-Sidebar-p10-dagpolish` | `assets/viewer-dagpolish.js` | 剩余可做项：状态 pill（CSS 按 .o-* 类用 ::after 文字?）、左 3.5px 语义色条、legend、hover lift（判断 drag 是否安全）… 设计先取证哪些可行。 |

## v41 挂载（master，三分支共享）
- viewer.html：viewer-wirestate.js / viewer-cardbuttons.js / viewer-dagpolish.js（daglook 之后）

## 硬约束
- 只换肤/加属性；不改点击行为、不挡拖拽、不破选中/折叠/hero/headerfit/点阵。
- 连线状态色只加 attr 不改 host 的 stroke 内联（需确认 stroke 来源：内联 or CSS）。