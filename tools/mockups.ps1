# Renders the fire (dark and light), lays mockup.html over it for each palette and each
# glass, then tiles them into docs/mockup-palettes.png and docs/mockup-glass.png.
# .\mockups.ps1   (software WebGL in headless Edge; a few minutes)
$root = Split-Path $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$shots = Join-Path $PSScriptRoot 'shots'
$prof = Join-Path $PSScriptRoot '.edge-profile'
New-Item -ItemType Directory -Force $shots | Out-Null
$W = 1280; $H = 720
function Save-Shot([string] $page, [string] $query, [string] $name) {
  $url = "file:///$(((Join-Path $PSScriptRoot $page) -replace '\\', '/'))?$query"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=120000 `
    --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars --window-size="$W,$H" `
    --screenshot="$shots\$name.png" $url 2>&1 | Out-Null
}
# The fire behind the mock: default engine (tongues+particles), gauge at 88K of 250K
Save-Shot 'fire-preview.html' "w=$W&h=$H&tech=4&flags=103&fill=0.35&k=88" 'bg-dark'
Save-Shot 'fire-preview.html' "w=$W&h=$H&tech=4&flags=55&fill=0.35&k=88" 'bg-light'
$tiles = @{ palettes = @(); glass = @() }
foreach ($p in 'midnight', 'kerosene', 'salamander') { Save-Shot 'mockup.html' "bg=shots/bg-dark.png&mode=dark&pal=$p&veil=0.45" "mk-$p"; $tiles.palettes += "mk-$p" }
foreach ($p in 'vellum', 'newsprint', 'foolscap') { Save-Shot 'mockup.html' "bg=shots/bg-light.png&mode=light&pal=$p&veil=0.45" "mk-$p"; $tiles.palettes += "mk-$p" }
foreach ($v in @(@('transparent', 0.3), @('clear', 0.45), @('normal', 0.62), @('frosted', 0.78))) {
  Save-Shot 'mockup.html' "bg=shots/bg-dark.png&mode=dark&pal=midnight&veil=$($v[1])&tag=Glass: $($v[0]) ($($v[1]))" "gl-d-$($v[0])"
  Save-Shot 'mockup.html' "bg=shots/bg-light.png&mode=light&pal=vellum&veil=$($v[1])&tag=Glass: $($v[0]) ($($v[1]))" "gl-l-$($v[0])"
}
$tiles.glass = 'gl-d-transparent', 'gl-d-clear', 'gl-d-normal', 'gl-d-frosted', 'gl-l-transparent', 'gl-l-clear', 'gl-l-normal', 'gl-l-frosted'
python -I (Join-Path $PSScriptRoot 'tile.py') $shots (Join-Path $root 'docs\mockup-palettes.png') 3 @($tiles.palettes)
python -I (Join-Path $PSScriptRoot 'tile.py') $shots (Join-Path $root 'docs\mockup-glass.png') 4 @($tiles.glass)
Get-Item (Join-Path $root 'docs\mockup-*.png') | Select-Object Name, Length
