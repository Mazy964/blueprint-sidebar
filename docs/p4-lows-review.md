# P4 LOW 顺修批 code review（inbox/addplus/files）

- 复审员：reviewer-ds；日期：2026-12-21；分支 p4/lows（基线 b0e52d6，commit 4e37291）。
- 对象：assets/viewer-inbox.js / viewer-addplus.js / viewer-files.js 的 5 处 LOW 修复 + docs/lows-fix.md。

## 总判：PASS（可合）

5/5 修复正确、无回归、无新泄漏、XSS 零。逐条确认见下。

## 1. 逐条确认

| # | LOW | 修复 | 判定 |
|---|---|---|---|
| 1 | I-L1 签名缺 offsetHeight | viewer-inbox.js:92-93 签数组六元补 卡.offsetHeight（件们/编号/left/top/width/height） | ✅ 锚卡变高（如缩略二行）而件们/编号/左上宽不变时也能重定位，坞 top 不落旧卡底 |
| 2 | J-L1 空钮 innerHTML | viewer-addplus.js:257-263 删常量 innerHTML，改 createElement(i) textContent ＋ + createElement(span) textContent 加第一个节点，append 同结构/顺序 | ✅ grep innerHTML 仅注释命中、零实际赋值 |
| 3 | J-L2 pagehide 收场 | viewer-addplus.js:281 {once:true} + :285-294 收场()：观察器.disconnect()+置null、remove 根钮/空钮/卡钮们、卡钮们={}、根钮=空钮=null | ✅ 变量名一致（观察器/根钮/空钮/卡钮们 :23-26）；MutationObserver 断开 + 三类 DOM 钮全摘 + 引用清空 |
| 4 | F-LOW-1 释放顺序 | viewer-files.js:369 撤链接 保留、:390 预览释放(false) 移到清网格后（:388 while removeChild 之后） | ✅ 旧卡先 disconnect 再释放（!node.isConnected 判定才生效），上一代 preview entries 即时回收；revision/abort/rev 守卫零改动 |
| 5 | F-LOW-2 url 卡定位钮 | viewer-files.js:245-253 钮.appendChild(开) 无条件，定位钮创建+append 包进 if(!item.url) | ✅ url 卡只留 打开，不再 POST artifact-reveal(undefined path) |

## 2. 无回归 / 无泄漏 / XSS

- J-L2：bpv-frame 窗口监听未在收场移除——窗口级监听随页卸载/bfcache 生命周期，非泄漏（观察器+DOM 才是真泄漏，已收）。收场幂等（各 remove/disconnect 均 try）。✅
- F-LOW-1：撤链接 位置未变（仍在 fetch 前 revoke blob），预览释放 挪到 disconnect 后——blob 撤销时机无回归，entries 回收更即时。✅
- XSS：三文件全 textContent/createElement，grep innerHTML/insertAdjacentHTML 仅注释命中零实际调用。✅
- diff 范围：仅 3 个指定 assets + docs/lows-fix.md（记录档），无其它文件；无新增定时器/连接/观察器。✅

## 3. 验证证据

- node --check viewer-inbox.js / viewer-addplus.js / viewer-files.js → 逐个 exit 0。
- grep innerHTML/insertAdjacentHTML（3 assets）→ 仅注释行命中，零实际赋值。
- git diff --check（t68 已报）exit 0；diff 仅 3 assets + 记录档。
