# P2·I 收件箱原位机械验证（p2-inbox-verify，t49）

- 执行：t49（executor，2026-12-21 19:38）。对象：worktree C:/M_Date/ForFun/Blueprint-Sidebar-p2-inbox（分支 p2/inbox，尖=e467f1d）。
- 范围：**机械验证（不改代码）**——node --check/内联编译/文件所有权/资源纪律 grep/设计判据 I1–I7 机械面；运行时盲验（现场已有 Q1→N4、Q2→N1 两件）留验证轮。

## 0. 结论一页

**PASS（机械面全过，零打回项）**：模块 node --check ×2 exit0；viewer v34 基线内联 OK:2 exit0；分支纯新增 3 文件零共享改动（挂载点 viewer.html:108 为 v34 既有）；资源纪律代码级 grep 零违规（仅头注释自述命中）；设计 I1–I7 机械面 7/7 构件齐（I7 完全成立）。

## 1. 语法与编译

| 项 | 结果 |
|---|---|
| node --check assets/viewer-inbox.js（15093B，274 行）×2 | exit 0 ×2 |
| viewer.html（v34 基线，P2 四挂载点 :107-110）内联抽取 ×2 | 两块（5478/66933 字符）node --check exit 0 ×2（OK:2） |

挂载点实读：viewer.html:108 `<script defer src=/blueprint-view/assets/viewer-inbox.js onerror=静默>` 为 v34 既有行；BpvHost（viewer 主脚本既有）——**零接线改动**。

## 2. 文件所有权

git diff --name-status master..p2/inbox（merge-base=9861c28 v34）：

```
A  assets/viewer-inbox.js （t41，274 行）
A  docs/p2-inbox-design.md（t37）
A  docs/p2-inbox-review.md（t45）
```

**纯新增 3 文件**——viewer.html/index.js/client.js/现有模块零改动；工作树 clean。

## 3. 资源纪律（代码级 grep）

剥注释后代码 253 行：**零 setInterval/setTimeout/EventSource/innerHTML/新增 fetch**（唯一命中=文件头契约注释自述）。实际监听清单：

- 常驻：window bpv-frame（:排触发）+ 1 个 MutationObserver（#stage 后代变动，忽略 stage 自身属性=平移缩放噪声）+ pagehide once disconnect 拆坞；
- 瞬态：箱上 pointerdown/keydown stopPropagation（防 pan，:各一行）+ 行钮 click → 进对话；
- rAF/微任务去抖（无定时器）；BpvHost 缺哪块走哪块兜底；幂等守卫 `if (window.BpvInbox) return`（:19）。

## 4. 设计验收判据 I1–I7 逐条（机械面=判据所需代码构件）

| # | 判据 | 机械面证据 | 判定 |
|---|---|---|---|
| I1 | 坞出现：挂总管卡左侧、底对齐卡底、宽=卡宽 | :97 坞类 .bpv-inbox-dock 挂 #stage；:99 left=卡.offsetLeft-8-卡.offsetWidth（上游 canvas:7827-7830 同款几何）+ top=卡底 + CSS translateY(-100%) 底对齐向上长 | 构件齐 ✓ |
| I2 | 表头两类计数 | :116 『等你 N 件』+ :121/:128 待回答/待确认计数 + :108 data-level=答→回答（橙）否则确认（浅黄，:245 令牌带回退） | ✓ |
| I3 | 一节点一行：编号+名字+小方块+箭头 | :138-150 行=button.bpv-inbox-row + mark 小方块（:142）+ code 编号（:144）+ 名字 + 『→』（:150），全 textContent | ✓ |
| I4 | 点行进对话 | :166-193 复刻选节点 v26 全序：点击取最新 getTree（不缓存）→灰/外防御→无会话先 POST {动作:开对话,编号}（失败原文 error）→postMessage open-session（同源链）→开过即读 loadTree | ✓ |
| I5 | 空件不画 | :89-91 空件/无总管/锚卡未渲染 → 拆坞（零足迹，下一触发再试） | ✓ |
| I6 | 跟缩放平移 | 坞 absolute 挂 #stage 用锚卡 offsetLeft/offsetTop（stage-local 坐标与砖同空间）→ 缩放/平移由构造保证跟随（t45 审查同结论） | ✓ |
| I7 | 架构红线：只加新文件、无新定时器/连接 | §2 纯新增 3 文件 + §3 代码级 grep 零违规 | **完全成立 ✓** |

**I1–I6 的运行时半边**（现场 Q1→N4、Q2→N1 两件直接盲验）留合并部署后验证轮；t41 已带 vm 冒烟 18/18（几何逐值/表头计数/分组时序/点行导航/空态/触发去重/资源/幂等）作行为背书。

## 5. 边界与备注

- 本轮**零代码改动**（唯一产物=本报告，commit 到本分支）；未跑任何业务请求、未触碰测试项目。
- t45 findings 低级×1（I-L1 签名缺 卡.offsetHeight——锚卡高度变化不重定位、观感一行自愈，可一行修）原样带出不阻塞。
- 契约/几何/分组的逐行对照已由 t37 设计 + t45 review 完成（canvas:7827-7830/:4972-4999/:6806-6811）；本轮做独立复核抽样（几何/表头/行/点行链/空态/资源）全部命中。

## 6. 判定

**PASS——p2/inbox（e467f1d）机械验证全过：t45 review PASS + 本机械 PASS 双门齐，可进合并流程；运行时 I1–I6 留合并部署后按设计 §5 盲验（现场两件收件即数据）。**