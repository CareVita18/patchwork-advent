# Zeichnet die App-Icons (roter Stoff-Flicken mit Naht und Stern).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/make-icons.ps1
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root 'icons'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function New-Icon([int]$size, [string]$file) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml('#F4ECDC'))

  $m = $size * 0.12
  $patch = New-RoundedPath $m $m ($size - 2 * $m) ($size - 2 * $m) ($size * 0.09)
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#A3302B'))), $patch)

  $s = $m + $size * 0.05
  $seam = New-RoundedPath $s $s ($size - 2 * $s) ($size - 2 * $s) ($size * 0.06)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(230, 255, 255, 255)), ([float]($size * 0.022))
  $pen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
  $g.DrawPath($pen, $seam)

  $cx = $size / 2; $cy = $size / 2 + $size * 0.01
  $outer = $size * 0.21; $inner = $outer * 0.42
  $pts = New-Object 'System.Drawing.PointF[]' 10
  for ($i = 0; $i -lt 10; $i++) {
    $rad = if ($i % 2 -eq 0) { $outer } else { $inner }
    $angle = -[Math]::PI / 2 + $i * [Math]::PI / 5
    $pts[$i] = New-Object System.Drawing.PointF ([float]($cx + $rad * [Math]::Cos($angle))), ([float]($cy + $rad * [Math]::Sin($angle)))
  }
  $g.FillPolygon((New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#E2B84A'))), $pts)

  $bmp.Save((Join-Path $outDir $file), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

New-Icon 180 'icon-180.png'
New-Icon 512 'icon-512.png'
Write-Output "Icons geschrieben nach $outDir"
