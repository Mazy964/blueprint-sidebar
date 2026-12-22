<#
  install.ps1 — Blueprint Sidebar（DSH 桌面版 profile）安装脚本

  用法:
    pwsh -File install.ps1 [-Profile <profile 目录>] [-Force]

  做什么:
    1) 复制插件文件到 <profile>\local-plugins\blueprint-sidebar-entry\
       （index.js / viewer.html / client.js / package.json + assets\ 两个页内模块）
    2) 把 <profile>\node_modules\blueprint-sidebar-entry 建成指向 local-plugins 的 junction
    3) 检查 profile 的 package.json 依赖、cordis.patch.yml 配置——缺了打印要补的片段

  不做什么:
    不跑 pnpm —— pnpm 会把 file: 依赖重物化成拷贝（还会掏空源目录），见 README 坑 1。
#>
param(
  [string]$Profile = (Join-Path $env:USERPROFILE '.dsh\profiles\desktop'),
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot
$name = 'blueprint-sidebar-entry'

if (-not (Test-Path $Profile)) { throw "profile 不存在: $Profile" }
$dest = Join-Path $Profile "local-plugins\$name"
$nm = Join-Path $Profile "node_modules\$name"

$need = @('index.js', 'viewer.html', 'client.js', 'package.json', 'assets\viewer-ops2.js', 'assets\viewer-nav.js')
foreach ($f in $need) { if (-not (Test-Path (Join-Path $src $f))) { throw "缺少源文件: $f（请在仓库根目录运行）" } }

New-Item -ItemType Directory -Force -Path $dest | Out-Null
foreach ($f in @('index.js', 'viewer.html', 'client.js', 'package.json')) { Copy-Item (Join-Path $src $f) (Join-Path $dest $f) -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $dest 'assets') | Out-Null
Copy-Item (Join-Path $src 'assets\*') (Join-Path $dest 'assets') -Force
# W18：vendor 上游快照（canvas/studio/defaults/host + yaml）随插件一起部署
New-Item -ItemType Directory -Force -Path (Join-Path $dest 'vendor') | Out-Null
Copy-Item (Join-Path $src 'vendor\*') (Join-Path $dest 'vendor') -Recurse -Force
Write-Host "[1/3] 已复制插件文件 -> $dest"

if (Test-Path $nm) {
  $item = Get-Item $nm -Force
  if ($item.LinkType -eq 'Junction') {
    Remove-Item $nm -Force
  } else {
    $bak = "$nm.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss')
    if (-not $Force) { Write-Host "  node_modules\$name 是实体目录（pnpm 物化的拷贝）→ 移到备份名 $bak（Rename-Item，可改回）" }
    Rename-Item $nm $bak
  }
}
$nmParent = Split-Path $nm -Parent
if (-not (Test-Path $nmParent)) { New-Item -ItemType Directory -Force -Path $nmParent | Out-Null }
New-Item -ItemType Junction -Path $nm -Target $dest | Out-Null
Write-Host "[2/3] junction 已建: $nm -> $dest"

$pkgPath = Join-Path $Profile 'package.json'
$patchPath = Join-Path $Profile 'cordis.patch.yml'
$ok1 = (Test-Path $pkgPath) -and ((Get-Content $pkgPath -Raw) -match [regex]::Escape('"' + $name + '"'))
$ok2 = (Test-Path $patchPath) -and ((Get-Content $patchPath -Raw) -match [regex]::Escape('blueprint-sidebar-entry'))
if ($ok1 -and $ok2) {
  Write-Host "[3/3] profile 配置检查通过（package.json 依赖 + cordis.patch.yml 已在）"
} else {
  Write-Host "[3/3] profile 配置还缺东西，请手工补："
  if (-not $ok1) { Write-Host '  package.json dependencies 加一行: "blueprint-sidebar-entry": "file:local-plugins/blueprint-sidebar-entry"' }
  if (-not $ok2) {
    Write-Host '  cordis.patch.yml 加（同时禁掉官方整页接管）：'
    Write-Host @'
    - id: blueprint-layout
      disabled: true
    - id: ui-layout
      disabled: false
    - insert:
        - id: blueprint-sidebar-entry
          name: blueprint-sidebar-entry
'@
  }
}
Write-Host '完成。重启 DSH 生效（右栏「更多」→ Blueprint）。'