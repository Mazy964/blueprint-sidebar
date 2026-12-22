# W23 · DSH sessions 分开 —— 克隆 + 重编号（保历史）

背景：W21 数据根分开后，我们复制来的 信息.db 里节点 会话 id 仍指旧的 DSH 会话（共享）；且 header 里 agentPreset 还是旧 'blueprint'。

## 做法（队长直接做）
- 我们 信息.db 里 6 个 session id → 6 个新 uuid。
- 克隆 6 个会话文件（`~/.dsh/sessions/<old slug>/<id>/session.v4.jsonl.zstd`，多帧 zstd：按 magic 切帧逐帧解/重压）：
  · 全文 old id → new id（每个 48 处等）· cwd old → new 路径（39 处）· `"agentPreset":"blueprint"` → `"blueprint-sidebar"`
  · 写到新 slug 目录 `--C-Users-Ma~0020Ziyu-Documents-Blueprint-Sidebar-~9879~76EE-~6D4B~8BD5~9879~76EE--/<newid>/session.v4.jsonl.zstd`（6 个）
- 改 我们 信息.db：节点.会话 6、版本.会话 6、项目信息 值 6（REPLACE）→ 新 id；原 db 备份 `系统文档/信息.db.bak-w23-sessionclone`

## 重启后实测
- viewer: n=6 · 状态 N5:等你 N0:停了 N1:等你 N2:停了 N3:等你 N4:等你（与克隆前一致）
- 新会话可读：`/bp-studio/api/history?session=session-9caa99fd…&要=对话` → **200**
- 新 slug 下 6 个会话；旧 slug 7 个仍在（上游原样）

## 备注
- 旧会话没删 → 上游仍用旧 session id + 旧数据根 → 不影响
- 我们的会话现在 header agentPreset=blueprint-sidebar、cwd=新项目路径