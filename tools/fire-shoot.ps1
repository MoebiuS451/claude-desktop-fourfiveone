# Renders a fire-preview.html frame to PNG with headless Edge, or times it.
# .\fire-shoot.ps1 -Name hero -Query 'flags=39&fill=0.35'      -> shots\hero.png (software WebGL, exact)
# .\fire-shoot.ps1 -Name bench -Query 'bench=60' -Bench        -> shots\bench.png shows the timing (real GPU)
param(
  [Parameter(Mandatory)] [string] $Name,
  [string] $Query = '',
  [int] $Width = 1280,
  [int] $Height = 720,
  [switch] $Bench
)
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$page = ((Join-Path $PSScriptRoot 'fire-preview.html') -replace '\\', '/')
$out = Join-Path $PSScriptRoot 'shots'
New-Item -ItemType Directory -Force $out | Out-Null
$url = "file:///$page`?w=$Width&h=$Height&$Query"
$prof = Join-Path $PSScriptRoot '.edge-profile'
$gpu = if ($Bench) { @('--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist') } else { @('--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--virtual-time-budget=120000') }
& $edge --headless=new @gpu --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars `
  --window-size="$Width,$Height" --screenshot="$out\$Name.png" $url 2>&1 | Out-Null
Get-Item "$out\$Name.png" | Select-Object Name, Length
