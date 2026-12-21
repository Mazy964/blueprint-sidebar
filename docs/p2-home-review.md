# P2·H 空图首页 code review（viewer-home.js）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p2/home（基线 9861c28，commit 91fc8ac）。
- 对象：assets/viewer-home.js（345 行，唯一交付物）+ 对照 docs/p2-home-design.md、上游 canvas 空图首页（:5174-5519/:8249/:5500-5502）。

## 总判：PASS（可合）

无 blocker / 高 / 中。契约逐项对上、架构红线零越界、XSS 零命中、边界全覆盖。1 条注记（设计 observer 目标由 stage 改为 body 的偏差，已文件头注明+理由充分，非缺陷）。

## 1. 契约对照（判定 / 内容 / 切项目 / 最近序 / 触发）

| 项 | 实现 | 设计/上游证据 | 判定 |
|---|---|---|---|
| 出现条件 | viewer-home.js:137-142 该显示=getTree().nodes.length===0 && getProject() 非空 | 设计 §2.1；viewer 空态文案 :531 同条件 | ✅ |
| 消失 | :253 该显示 false → 撤卡（:240-247） | 设计 §6 非空树撤卡（上游 :5179 同语义） | ✅ |
| 标题三行 | :196-206 两行英文 h1 lang=en（One blueprint./The whole picture.）+ 中文（一张蓝图，掌控全局） | canvas:5500-5502 逐字 | ✅ |
| CTA 加第一个节点 | :210-214 转发 #addnode click | 设计 §2.3 复用既有表单链 | ✅ |
| 新建项目次钮 | :215-219 转发 #create click | 设计 §2.3 | ✅ |
| 最近 ≤3 卡 | :222-234 + 造项目卡（:172-186）名字+路径尾段 | 设计 §2.3 | ✅ |
| 切项目 | :155-170 #proj 设 value+派 change；:161 不在下拉 warn 不崩 | 设计 §2.3（复用 selectProject 链 :713/:589） | ✅ |
| 最近序 | tick记（:83-101）unshift 去重 ≤6+种子 bp-view-project；现有列表（:104-117）补齐填充不落盘；取补齐（:120-134）hasDb 过滤+缓存+在途单条 | 设计 §2.4 本地近似 | ✅ |
| 触发 | :284 bpv-frame + :286-290 MutationObserver + :285 pagehide 收场；schedule（:270-276）rAF 去抖 | 设计 §2.1 双路 | ✅（observer 目标偏差见注记） |
| onNeedProject | 未实现 | 设计 §4 v1 不做（viewer 项目先行模型，论证充分） | ✅ |

## 2. 架构红线

- 零新 EventSource：帧入口 bpv-frame（:284）。✅
- 零 setInterval/setTimeout：grep 零命中（rAF 是帧回调非持久定时器，:273-274）。✅
- fetch 仅 1 处：/blueprint-view/api/projects 补齐（:125），成功后缓存永不再拉、失败下次画再试、在途单条（补中 防并发 :122-133）——一次性非轮询，设计 §3 已授权。✅
- 观察者仅 1：MutationObserver（:288），pagehide disconnect（:278-282）+撤卡。✅
- 纯增量：git diff master...p2/home --stat 仅 +assets/viewer-home.js +docs/p2-home-design.md；viewer.html/index.js/client.js 零改动。✅
- 容错门：:42 无 window/document 静默退出；:44-48 BpvHost 缺席 no-op；:50-344 顶层单 try/catch；:43 幂等守卫。✅

## 3. XSS

- 全 DOM textContent（:177/:181/:198/:199/:204/:205/:212/:217/:227 等），title 用属性赋值（:183）非 innerHTML；grep innerHTML/insertAdjacentHTML 零命中。项目名/路径均来自本机列表，textContent 安全。✅

## 4. 边界

| 面 | 实现 | 判定 |
|---|---|---|
| 空树/非空树切换 | 该显示 判定 + 撤卡/画卡，bpv-frame+observer 双路覆盖 | ✅ |
| 项目切换 | tick记 unshift + 切项目 value+change | ✅ |
| 项目 0 个 | :140 if(!项目||!tree) return false → 不画（与 #empty 遮罩互斥） | ✅ |
| 读失败 | 该显示 内 try/catch 返回 false；取补齐 失败返回 null 下次再试、缓存不清 | ✅ |
| 幂等/自反馈环 | :255-256 内容签名（项目+列表 path/name）未变不重排；observer 只 childList 不 attributes；rAF 去抖 | ✅ |
| 不遮工具条 | 挂 #viewport 内（:258-262），天然不遮 37px 顶部；:192 pointerdown stopPropagation 不触发平移、wheel 缩放保留 | ✅ |
| 补表读失败 | 取补齐 失败补表保持 null，画下次重试（:132 catch return null） | ✅ |

## 5. 注记（非缺陷，偏差已文档化）

- **设计 §3 契约写 `observer.observe(stage, {childList:true,subtree:true})`，实现改为 `document.body`（:289）**。理由（文件头 :28-32 + t40 汇报）：#stage 在「空→空切项目」「首个空项目首渲染」两条路径下无砖变更，childList 漏 tick；body 子树盖住 #status 文本变化（每次 loadTree/renderTree 必写）与 #proj 选项增删，才满足设计 §2.4「覆盖一切切换路径」。代价=观察面更宽，但签名幂等+rAF 去抖+pagehide 收已闭环（自反馈环经 :255-256 签名门收敛，无死循环）。**偏差已如实注明，接受**。

## 6. 验证证据

- node --check assets/viewer-home.js → exit 0。
- 禁型 grep（setInterval/setTimeout/EventSource/innerHTML/insertAdjacentHTML/document.write/new Function）→ 零命中；fetch 仅 1 处（补齐）、rAF 仅 schedule 去抖。
- diff 范围：仅 +assets/viewer-home.js +docs/p2-home-design.md。
