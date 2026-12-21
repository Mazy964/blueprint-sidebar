# P6·V headerfit 断点修复（2026-12-22，用户报「工具栏被遮得看不见」）

## 问题
运行验后切回实际宽度 **846px**（reload 后 innerWidth 846）→ `BpvHeaderFit.active()=false`（断点 640）→
原 CSS：header 高 **81px**，而 #viewport top 仍 **37px** → overlap 44px，**14 控件 12 个被遮**（测试项目/项目列表/适配/刷新/新建项目/加节点/对节点说/设档位/收件箱/插槽/竖排/书钮）。

## 我的判定错在哪
- t96 设计以 609 宽为样板定断点 640，把 641–800（846 同理）的挤压/重叠记为「v37 既有、不在 V5 必过线」——我照单收了。
- 我运行验时只量了 360 模拟（active true → sw=cw / guide inView）与「默认 846 active=false → 认为原 CSS 未破（sw=cw=846）」——**sw==cw 只证明不横向溢出，不证明 height>viewport top 的纵向遮挡**。没有看截图/可读性。
- 教训：判据须含「header.bottom <= viewport.top + 每个控件完整可见」，并在**实际宽度**下截图确认。

## 修法
- `assets/viewer-headerfit.js`：3 处 `640` → **1100**（MAX_WIDTH / MQ / CSS @media）。846 及 641–1100 区间都进紧凑 wrap 布局 + #viewport top 跟 --bpv-hf-top。

## 修后实测（846）
`{iw:846, active:true, hh:35, vtop:36, overlap:-1, hsw:846, hcw:846, nbtn:14, hidden:0}` → 一行全显示 ✓
截图：测试项目▾ · 项目列表 · 适配 · 刷新 · 新建项目 · 加节点 · 对节点说 · 设档位 · 收件箱 · 插槽 · 竖排 · 书钮 · 媒体 · 外部 run 全部可读。

## 待办
- 复判定 V5 判据（641+ 不改）已废；改为 ≤1100 用紧凑。可让 reviewer 复核该修。