# Side-by-side comparison of rendering techniques (tech=0 A hybrid, 1 B particles, 2 C combustion, 3 D volume).
# .\compare.ps1 -Techs 0,1 -Labels 'A hybrid','B particles' -Name ab   -> shots\cmp-ab.png and shots\cmp-ab.gif
param([int[]] $Techs = @(0, 1), [string[]] $Labels = @('A', 'B'), [string] $Name = 'ab', [int] $Frames = 36,
  [string] $Query = 'flags=39&fill=0.38', [int] $Start = 260)
$shots = Join-Path $PSScriptRoot 'shots'
$shoot = Join-Path $PSScriptRoot 'fire-shoot.ps1'
$inputs = @()
for ($i = 0; $i -lt $Techs.Count; $i++) {
  $tk = $Techs[$i]
  $dir = Join-Path $shots "cmp\t$tk"
  New-Item -ItemType Directory -Force $dir | Out-Null
  for ($k = 0; $k -lt $Frames; $k++) {
    $n = '{0:D3}' -f $k
    & $shoot -Bench -Name "cmp\t$tk\f$n" -Query "$Query&tech=$tk&warm=$($Start + $k * 2)" -Width 640 -Height 360 | Out-Null
  }
  $label = $Labels[$i] -replace "'", ''
  $inputs += '-framerate', '15', '-i', "$dir\f%03d.png"
}
$n = $Techs.Count
$lab = (0..($n - 1) | ForEach-Object { "[$($_):v]drawtext=text='$($Labels[$_])':fontfile='C\:/Windows/Fonts/segoeuib.ttf':fontsize=22:fontcolor=white:x=14:y=12[v$_]" }) -join ';'
$stack = (0..($n - 1) | ForEach-Object { "[v$_]" }) -join ''
$filter = if ($n -eq 4) { "$lab;$($stack)xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0[s]" } else { "$lab;$($stack)hstack=inputs=$n[s]" }
ffmpeg -y -loglevel error @inputs -filter_complex "$filter;[s]split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" "$shots\cmp-$Name.gif"
ffmpeg -y -loglevel error @inputs -filter_complex $filter -map '[s]' -frames:v 1 "$shots\cmp-$Name.png"
Get-Item "$shots\cmp-$Name.gif", "$shots\cmp-$Name.png" | Select-Object Name, Length
