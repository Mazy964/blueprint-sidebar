# P4·O 修 查：折叠修复 code review（p5-collapse2-review）

- 审查对象：p5/collapse2 分支 diff（基线 03be655 → HEAD 33684ff，t87 修复）
- 审查人：reviewer-ds3；日期：2026-12-22
- 上游取证源：node_modules/@wbohui123/blueprint-canvas（台树.js、client.js，行号实测）
- 结论：PASS（零阻断 findings；1 条高风险残余见 §5，需实机核实）

## 0. 结论一页

t87 修复正确且安全：在 viewer-collapse.js 初始化时包一层 window.__BpView.台树，按 canvas 层次(nodes)
同口径（上一层 + 先后）重建 children（node_id 数组）、roots=台树.根们；guide 文案同步插槽/折叠/继承上下文。
wrap 满足 幂等（__bpvCollapseWrap 标记）、缺席不抛（__BpView 不在 return false + try/catch）、不破坏 排台树
（只包 台树，不碰 排台树；无模块读 .roots/.children 受影响）。diff 仅 2 文件 +78−5，零越界。

## 1. 原问题取证（台树 children/roots 扁平 → 折叠失效）——属实

| 事实 | 真源 | 结果 |
|---|---|---|
| 台树每节点 children:[]、parent:null（扁平） | 台树.js:52-53 | 属实 |
| roots = 全（全部卡 DFS 序，非真根） | 台树.js:104-106/:120 | 属实 |
| 真孩子 = (n.children||[]).filter(byId) | client.js:477 | 属实 |
| 折叠把手条件 子树折叠 && !是Blueprint && 真孩子(n).length | client.js:977 | 属实 |
| walk 用 n.children 递归 | client.js:507-511 | 属实 |

结论：台树 children 恒空 → 真孩子 恒空 → 折叠把手永不出现、walk 不递归 → 折叠失效。修复（补 children/roots）
方向正确。

## 2. wrap 安全性（幂等 / 缺席不抛 / 不破坏 排台树）——通过

1. 幂等：装台树() 先查 v.台树.__bpvCollapseWrap 标记；包函数上打 __bpvCollapseWrap=true 再回写 v.台树。
   模块自身 window.BpvCollapse 已有即 return（双保险）。
2. 缺席不抛：v 或 v.台树 非函数 → return false（不抛）；外层 try{ 装台树() }catch{}；包内 填层级 try/catch 失败返回原 t。
3. 不破坏 排台树：只替换 window.__BpView.台树；排布 回调（viewer.html:490-497）调的是 __BpView.排台树，另一函数，不受影响。
4. 不破坏其它模块：全 assets/viewer.html grep 确认——无模块读 currentTree.roots；仅 viewer-template.js:310-311 读 树.根们
   （根们 字段未改，仍为 台树.js:120 的真根数组）；无模块把 nodes[i].children 当空数组用。
   唯一消费 .roots/.children 的是 MirrorRender 自身 walk/真孩子——恰是本次修复目标。

## 3. children/roots 重建正确性——通过

- children 按 上一层 反向重建（node_id 数组），先后排序与 canvas 层次(nodes) 同口径（台树.js:326-334：上一层 + 先后）。
- 先后 主序 = Number(序) 差，与 canvas 先后（台树.js:195：序-only）逐字同；仅在同 序 时多按 号 numeric 兜底
  （与 canvas 注释 :194「一样就按编号 N2 < N10」一致——canvas 代码漏了这条兜底，本实现补上，属更正确）。
- roots = 台树.根们.slice()（层次 算出的真根，含 方案灰卡 根）；不再用 全=全部卡，因 children 非空时 walk 从 全 出发会重复走孩子
  （每卡既当根又被父当子）。根们 缺席时按 上一层==null||父不在 兜底（防御，当前 canvas 恒有 根们）。
- 灰卡/并行组：灰卡按 上一层 挂回（其在 nodes 里有 上一层，见 台树.js:91-93）；并行母组只归属 上一层 指的那张（不照抄 下一层们，
  因其是 归属子 会重复进 vis）。

## 4. guide 文案同步——通过

- page1 条们 +插槽一条（顶栏「插槽」看框架块/不要它/放回/从架子插上）；page2 条们 +折叠、+继承上下文 两条；
- page2 缺口 由「上游的「重置」钮、插槽、子树折叠、继承上下文、外部 run 页」→「上游的「重置」钮、外部 run 页等」。
- 三功能均已合入本分支（03be655 slot、7e9e1f8 collapse、04a341b inherit），从缺口移到条们正确；文案与 slot/collapse/inherit 实机 UI
  一致（插槽/不要/放回/架子 见 viewer-slot.js；折叠 ▸/▾ 本机记住换项目各管各 见 design §4；继承上下文 见 p5-inherit-design）。

## 5. 高风险残余（非阻断，须实机核实 + 建议后续）

**重线风险（writer 已标注「请实机留意」）**：children 非空会点亮 MirrorRender 旧 kidsOf 连线循环
（client.js:528 kidsOf=(n.children||[]).filter(inVis)；:1095-1099 for(k of kids) bez(execR→execL)），
与 宿主.线们（:1116，排台树 主.线们，竖排为 stageBottom→stageTop 直角线）并存——每条父子边可能画两条不同形态的线。

定性：这不是 viewer 侧实现错误，而是 MirrorRender 内**预存的 dormant 循环被唤醒**——台树.js 原把 children 清空
（:52-53）本就是为了让该循环休眠（:103 注释「线由 排台树 给」），补 children 后它苏醒。彻底修需 canvas 侧加
「宿主给线则跳过 kidsOf 循环」闸（canvas 只读，不在 viewer 范围）。

处置建议：①实机/盲验确认重线真实可见性与严重度（可能因锚点不同而明显）；②若明显，单独立项（canvas 侧修或
viewer 侧换折叠实现，如不填 children 而改由 排布 尺.孩子 供折叠），不在本修内打补丁。

## 6. 非阻断标注

1. 先后 的 号 numeric 兜底比 canvas 序-only 更严（只影响同 序 兄弟的左右序，且与 canvas 注释意图一致），非缺陷。
2. 填层级 失败（try/catch）→ 返回原扁平树，折叠退回失效但渲染不坏（fail-open），可接受。
3. guide 插槽 文案是既有 slot 模块的摘要，未经本任务逐字核对 slot 全部交互，仅核到关键词一致。

## 7. 验证命令

- node --check assets/viewer-collapse.js && node --check assets/viewer-guide.js → exit 0
- git diff 03be655..HEAD --stat → 2 files（viewer-collapse.js +74−2 / viewer-guide.js +9−2）
- git diff 33684ff^ 33684ff --check → 无 whitespace 告警
- git status --porcelain → 干净
