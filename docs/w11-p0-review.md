# W11·P0 查：项目一致性家族 code review（w11-p0-review）

- 审查对象：p11/reviewfix 分支 P0 diff（基线 d3e58a9 → HEAD 3fe552e，t156 实现 + t155 设计）
- 审查人：reviewer-ds3；日期：2026-12-22
- 结论：PASS（零阻断 findings）

## 0. 结论一页

t156 P0 实现正确：viewer.html 仅 1 文件 +29−12——① loadTree 迟到响应守卫（总根修）；② operate/标记节点/选节点/说话提交 4 处快照+复核+loadTree(快照)；
③ F3 批量 skipRead（全部暂停/开始各 1 次 loadTree）。守卫不误伤正常路径、覆盖设计 §1.2 全 async 点、F3 语义正确。

## 1. loadTree 守卫正确性（不误伤正常路径）

- `if (projectPath !== streamProject) return false;` 位于 raw 判空之后、renderTree 之前（:578）。
- 正常路径：selectProject/loadProjects/reload/poll/SSE 重连 均以 projectPath===streamProject 调 loadTree → 守卫恒通过，无误伤。
- 迟到路径：切项目后旧 loadTree(旧项目) 返回时 projectPath!==streamProject → 丢弃，不盖当前画面（A→B 快切）。
- 根修意义：此后 current.key 只等于「渲染时当前项目」→ selectProject 的 early-return（current.key===path 即 return）重新变正确（设计 §1.2 不改 selectProject 的依据成立）。

## 2. 4 处快照覆盖（operate/标记/选节点/说话提交）

- operate：开头 `var 项目=streamProject`、key=项目|编号、成功后 `项目!==streamProject 即 return true`、`loadTree(项目)`；平台操作 在同步段读 streamProject=项目 → POST 到快照项目。
- 标记节点：快照 → await 标记 → 复核 `项目!==streamProject 即 return` → `loadTree(项目)`。
- 选节点：快照 → await 开对话 + postMessage 导航**照发**（导航是用户显式动作不弃）→ 复核后 `loadTree(项目)`。
- 说话提交：快照 → await 说 + dlg.close + postMessage 已照做 → 复核后 `loadTree(项目)`。
- 均正确：切换后不重读、不写旧项目成功状态；导航/close 不弃（t156 动态测试 22/22 已证）。

## 3. F3 批量语义（skipRead）

- operate 加第 3 参 skipRead：true 时跳过逐节点 loadTree（成功状态不逐条写）。
- 全部暂停/全部开始：快照项目 → Promise.all(operate(..., true)) → `项目!==streamProject 即 return` → 全批 `loadTree(项目)` 一次 → status 以 读好了 gate。
- 语义正确：每节点仍 POST（各自快照/平台操作同步读项目），读树合并为 1 次；切换后整批弃。

## 4. 覆盖所有 async 点

- 设计 §1.2 的 P0 范围 = loadTree 守卫 + 4 处快照 + F3，全部落地；grep 确认 5 个 `var 项目=streamProject` 快照（operate/标记/全部暂停/全部开始/选节点/说话 + 删节点流既有）+ 1 个 loadTree 守卫 + skipRead。
- 其它写操作（删节点流 :1179 既有 `streamProject!==项目` 守卫、拿掉方案项/切版本/换类型 等）经 loadTree 守卫兜底：其 loadTree(streamProject) 恒读当前项目、跨项目迟到响应被丢弃。

## 5. 非阻断标注（非 findings）

1. loadTree 守卫按「当前项目」判，不区分 A→B→A 的两份 A 响应：第一份 A（切走前发起）也会通过守卫、先渲染旧 A，随后第二份 A 覆盖——短暂瞬态、B8 签名去重可减，非跨项目污染。
2. 删节点流等既有操作用 `loadTree(streamProject)`（当前）而非 `loadTree(项目)`（快照）：其已用「确认框开着切项目即 return」前置守卫，POST 后切走的极窄窗仅影响成功 status 文案，无害；设计 §1.2 未纳入。

## 6. 验证命令

- viewer 内联 2 段 node --check → exit 0（t156 已跑，5478/69443 chars）
- git diff d3e58a9..HEAD --stat → 1 file（viewer.html +29−12；零共享改动）
- git diff 3fe552e^ 3fe552e --check → exit 0（无空白告警）
- git status --porcelain → 干净
