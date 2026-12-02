# Renders consecutive frames of the default fire (real GPU) and builds docs/preview-animated.gif with ffmpeg.
# Default: 6 s of the web version's scripted turn: four pages rising, a click at 20 s, the answer at 22 s
# (the pages fall and burn). .\gif-frames.ps1 [-Frames 90] [-Query 'flags=39&fill=0.38&click=700,170,600']
param([int] $Frames = 90, [string] $Query = 'flags=39&fill=0.38&click=700,170,600', [int] $Start = 570, [int] $Step = 2)
$dir = Join-Path $PSScriptRoot 'shots\gif'
New-Item -ItemType Directory -Force $dir | Out-Null
for ($k = 0; $k -lt $Frames; $k++) {
  $n = '{0:D3}' -f $k
  & (Join-Path $PSScriptRoot 'fire-shoot.ps1') -Bench -Name "gif\f$n" -Query "$Query&warm=$($Start + $k * $Step)" -Width 960 -Height 540 | Out-Null
}
$docs = Join-Path (Split-Path $PSScriptRoot) 'docs'
# 10 fps, 64 colors, no dither: under 3 MB (buildwithclaude limit)
ffmpeg -y -loglevel error -framerate 15 -i "$dir%03d.png" -frames:v 72 -vf "fps=10,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" "$docs\preview-animated.gif"
Get-Item "$docs\preview-animated.gif" | Select-Object Name, Length
