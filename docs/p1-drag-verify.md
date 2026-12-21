# P1·G 拖节点模块机械验证（p1-drag-verify，t35）

- 执行：t35（executor，2026-12-21 18:40）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p1-drag（分支 p1/drag，尖=c5cf980）。
- 范围：**机械验证（不改代码）**——设计 §4.1 预注册判据 M1–M4 全量 + 挪节点契约（编号/上一层/序 语义）对照权威源 + 文件所有权 + viewer 内联编译；实机判据 R1–R8 按设计/任务书留合并部署后 UIA（盲验三阶梯已预注册）。

## 0. 结论一页

**PASS（M1–M4 全过，零打回项）**：node --check ×2 exit0；viewer v33 内联 OK:2；POST 体恰为 {动作:挪节点, 编号, 上一层, 序?}（序仅非 null 才带）且序/上一层语义与权威双源（平台入口.js:810-838 + 内核 blueprint-defaults/src/内核/节点.js:572-606）逐点一致；纯新增 3 文件零共享改动；资源纪律 grep 全清 + 手势 AbortController 用完即还 + 幂等守卫在。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| M1 node --check assets/viewer-drag.js（19954B，368 行）×2 | exit 0 ×2 |
| viewer.html（v33 基线）内联抽取 ×2 | 两块（5478/66933 字符）node --check exit 0 ×2（OK:2） |

挂载点实读：viewer.html:106 defer+onerror 静默为 v33 既有行；BpvHost（viewer:1716-1717）既有——**零接线改动**。

## 2. 挪节点契约对照（模块 ↔ 权威双源）

### 2.1 POST 形状（M2）

模块 :301-302：`body = { 动作: '挪节点', 编号: h.id, 上一层: 落点.上一层 }; if (落点.序 != null) body.序 = 落点.序;`

- **恰为四字段**（项目由 BpvHost.平台操作 自动带）——无其他字段 ✓
- **上一层值域**：三意图落点 :132 `String(id2)`（卡内=孩子）/ :147 `母`（同层缝=String 母）/ :157 `null`（空白=成根）——**树内编号字符串或 null** ✓（母Of :34 null/''→null 归一）
- **序**：:132 null（孩子=排尾缺省）/ :147 `位`（层-源序列下标整数）/ :167 `前`（根带前方根数）——**整数或缺省** ✓（序 0 语义：:172-180 同位预检显式处理 序==位 含 0，规避 falsy 误判）

### 2.2 与权威源逐点对照

| 语义点 | 权威源 | 模块实现 | 一致 |
|---|---|---|---|
| 上一层 null=成根 / 串=接到后面 | 节点.js:572/:576 | 三意图 :132/:147/:157 | ✓ |
| 序 null=排尾（别的.length）/ 整数 clamp(0,len) trunc | 节点.js:580 | 序=整数或缺省（客户端不做 clamp——服务端真值兜底） | ✓ |
| 不能挪到自己或后代后面（环校验） | 节点.js:577 | 后代集闭环排除（t32 推演同层缝不可能有源后代） | ✓ |
| 同层同位 return false | 节点.js:583 | 同位预检 :172-180 不发 POST + 响应 挪了:false → 位置没变 warn | ✓ |
| 平台入口接线 | 平台入口.js:810-838（编号Of/上一层Of/要.序 ?? null） | POST 体逐字段=入口读法 | ✓ |

## 3. 文件所有权与资源纪律（M3）

git diff --name-status master..p1/drag（merge-base=408f247 v33）：

```
A  assets/viewer-drag.js （t29，368 行）
A  docs/p1-drag-design.md（t26）
A  docs/p1-drag-review.md（t32）
```

**纯新增 3 文件**——viewer.html/index.js/client.js/现有模块零改动（设计 §⑤ 零共享文件承诺兑现）；工作树 clean。

M3 资源纪律 grep 实证：**零 setInterval/常驻 setTimeout/EventSource/innerHTML/新增 fetch**（唯一网络出口=BpvHost.平台操作 :8/:29）；手势期 window 五监听（pointermove/up/cancel/blur/keydown）全挂 `signal: 手.监听.signal`（:230-236，一次性 AbortController）→ 清手三清 `监听.abort()+releasePointerCapture+cancelAnimationFrame`（:278-280）；**常驻监听仅 3**（stage pointerdown :351 / window pointerdown capture :352 / stage click capture :353）。

## 4. 幂等加载（M4）

:15 `if (window.BpvDrag) return;`——二次执行不重复挂监听（t29 vm 冒烟 M4 已行为级复验；本轮机械面=守卫存在 + 常驻监听只在守卫后的 IIFE 内注册）。

## 5. 设计验收判据总表

| 组 | 判据 | 本轮 |
|---|---|---|
| M1–M4（机械，设计 §4.1 预注册） | 语法/契约四字段+值域/资源纪律/幂等 | **4/4 全过**（§1–§4） |
| R1–R8（实机，设计 §4.2 预注册） | 拖拽行为/点击抑制/Escape/后代/灰卡 | 留合并部署后 UIA（盲验三阶梯 §4.3 已预注册：UIA 矩形→亮卡像素分割→受阻如实转人工卡；通道纪律沿用 t12 禁会话树 Expand） |

t32 review findings 低级×3（L1 松手快照窗口——服务端真值兜底已核；L2 8px 重叠首命中；L3 每帧 O(砖+层对) rAF 节流）不阻塞，原样带出。

## 6. 边界与判定

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未注入任何拖拽事件。
- 契约对照为独立复核（t26 设计/t32 review 已做同源对照；本轮重读权威双源逐点命中，含内核新位置节点.js 真身 blueprint-defaults/src/内核/节点.js:572-606）。

**PASS——p1/drag（c5cf980）机械验证全过：t32 review PASS + 本机械 PASS 双门齐，可进合并流程；实机 R1–R8 留合并部署后按设计 §4.2/§4.3。**