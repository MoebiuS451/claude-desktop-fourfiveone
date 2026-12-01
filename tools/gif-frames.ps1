# Renders consecutive frames of the default fire (real GPU) and builds docs/preview-animated.gif with ffmpeg.
# .\gif-frames.ps1 [-Frames 45] [-Query 'flags=39&fill=0.38']
param([int] $Frames = 45, [string] $Query = 'flags=39&fill=0.38', [int] $Start = 260, [int] $Step = 2)
$dir = Join-Path $PSScriptRoot 'shots\gif'
New-Item -ItemType Directory -Force $dir | Out-Null
for ($k = 0; $k -lt $Frames; $k++) {
  $n = '{0:D3}' -f $k
  & (Join-Path $PSScriptRoot 'fire-shoot.ps1') -Bench -Name "gif\f$n" -Query "$Query&warm=$($Start + $k * $Step)" -Width 960 -Height 540 | Out-Null
}
$docs = Join-Path (Split-Path $PSScriptRoot) 'docs'
ffmpeg -y -loglevel error -framerate 15 -i "$dir\f%03d.png" -vf "scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" "$docs\preview-animated.gif"
Get-Item "$docs\preview-animated.gif" | Select-Object Name, Length
