# Tạo biểu tượng local-app\tuvi.ico (ngôi sao vàng 8 cánh trên nền xanh đen)
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$icoPath = Join-Path $scriptDir 'tuvi.ico'

function New-StarIconBitmap {
  param([int]$Size)

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)

  # Nền bo góc xanh đêm (#081028 -> #102048)
  $pad = [Math]::Max(1, [int][Math]::Round($Size * 0.05))
  $rectSize = $Size - ($pad * 2)
  $radius = [Math]::Max(2, [int][Math]::Round($Size * 0.22))
  $rect = New-Object System.Drawing.Rectangle($pad, $pad, $rectSize, $rectSize)

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $diam = $radius * 2
  $path.AddArc($rect.X, $rect.Y, $diam, $diam, 180, 90)
  $path.AddArc($rect.Right - $diam, $rect.Y, $diam, $diam, 270, 90)
  $path.AddArc($rect.Right - $diam, $rect.Bottom - $diam, $diam, $diam, 0, 90)
  $path.AddArc($rect.X, $rect.Bottom - $diam, $diam, $diam, 90, 90)
  $path.CloseFigure()

  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point($Size, $Size)),
    [System.Drawing.Color]::FromArgb(255, 16, 32, 72),
    [System.Drawing.Color]::FromArgb(255, 6, 12, 30)
  )
  $g.FillPath($bgBrush, $path)

  # Viền vàng nhạt
  $borderWidth = [Math]::Max(1.0, [float]($Size * 0.035))
  $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(215, 212, 168, 67), $borderWidth)
  $g.DrawPath($borderPen, $path)

  # Vòng tròn hào quang mảnh ở giữa
  $cx = $Size / 2.0
  $cy = $Size / 2.0
  $ringR = $Size * 0.30
  if ($Size -ge 24) {
    $ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, 212, 168, 67), [Math]::Max(1.0, [float]($Size * 0.02)))
    $g.DrawEllipse($ringPen, [float]($cx - $ringR), [float]($cy - $ringR), [float]($ringR * 2), [float]($ringR * 2))
    $ringPen.Dispose()
  }

  # Ngôi sao vàng 8 cánh kiểu Tử Vi (4 cánh chính dài + 4 cánh phụ xen kẽ)
  $outerMain = $Size * 0.34
  $outerSub  = $Size * 0.21
  $innerR    = $Size * 0.105
  $pts = New-Object System.Collections.Generic.List[System.Drawing.PointF]
  for ($i = 0; $i -lt 16; $i++) {
    $angleDeg = -90.0 + ($i * 22.5)
    $rad = $angleDeg * [Math]::PI / 180.0
    if ($i % 4 -eq 0) {
      $r = $outerMain
    } elseif ($i % 2 -eq 0) {
      $r = $outerSub
    } else {
      $r = $innerR
    }
    $x = [float]($cx + $r * [Math]::Cos($rad))
    $y = [float]($cy + $r * [Math]::Sin($rad))
    $pts.Add((New-Object System.Drawing.PointF($x, $y)))
  }

  $starBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.PointF([float]($cx - $outerMain), [float]($cy - $outerMain))),
    (New-Object System.Drawing.PointF([float]($cx + $outerMain), [float]($cy + $outerMain))),
    [System.Drawing.Color]::FromArgb(255, 248, 220, 128),
    [System.Drawing.Color]::FromArgb(255, 198, 142, 34)
  )
  $g.FillPolygon($starBrush, $pts.ToArray())

  # Chấm tâm sáng
  $dotR = [Math]::Max(1.2, $Size * 0.045)
  $dotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 244, 200))
  $g.FillEllipse($dotBrush, [float]($cx - $dotR), [float]($cy - $dotR), [float]($dotR * 2), [float]($dotR * 2))

  $dotBrush.Dispose()
  $starBrush.Dispose()
  $borderPen.Dispose()
  $bgBrush.Dispose()
  $path.Dispose()
  $g.Dispose()
  return $bmp
}

$sizes = @(16, 32, 48, 256)
$pngBlobs = @()
foreach ($sz in $sizes) {
  $bmp = New-StarIconBitmap -Size $sz
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $pngBlobs += ,@{ Size = $sz; Data = $ms.ToArray() }
  $ms.Dispose()
  $bmp.Dispose()
}

# Đóng gói chuẩn ICO (PNG-in-ICO hỗ trợ từ Windows Vista trở lên)
$fs = [System.IO.File]::Open($icoPath, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([uint16]0)                  # Reserved
$bw.Write([uint16]1)                  # Type = 1 (ICO)
$bw.Write([uint16]$pngBlobs.Count)    # Image count

$offset = 6 + (16 * $pngBlobs.Count)
foreach ($entry in $pngBlobs) {
  $dim = if ($entry.Size -ge 256) { [byte]0 } else { [byte]$entry.Size }
  $bw.Write($dim)                     # Width
  $bw.Write($dim)                     # Height
  $bw.Write([byte]0)                  # ColorCount
  $bw.Write([byte]0)                  # Reserved
  $bw.Write([uint16]1)                # Planes
  $bw.Write([uint16]32)               # BitCount
  $bw.Write([uint32]$entry.Data.Length)
  $bw.Write([uint32]$offset)
  $offset += $entry.Data.Length
}
foreach ($entry in $pngBlobs) {
  $bw.Write($entry.Data)
}
$bw.Flush()
$bw.Dispose()
$fs.Dispose()

# Xuất thêm favicon & PWA PNG icons vào app/ và public/ để cửa sổ Edge --app / trình duyệt hiện logo
$appDir = Join-Path $repoRoot 'app'
$publicDir = Join-Path $repoRoot 'public'
New-Item -ItemType Directory -Path $appDir -Force | Out-Null
New-Item -ItemType Directory -Path $publicDir -Force | Out-Null

$faviconDest = Join-Path $appDir 'favicon.ico'
Copy-Item -LiteralPath $icoPath -Destination $faviconDest -Force

function Save-StarPng {
  param([int]$Size, [string]$DestPath)
  $bmp = New-StarIconBitmap -Size $Size
  try {
    $bmp.Save($DestPath, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $bmp.Dispose()
  }
}

$appIconPng = Join-Path $appDir 'icon.png'
$pwaIcon192 = Join-Path $publicDir 'tuvi-icon-192.png'
$pwaIcon512 = Join-Path $publicDir 'tuvi-icon-512.png'

Save-StarPng -Size 256 -DestPath $appIconPng
Save-StarPng -Size 192 -DestPath $pwaIcon192
Save-StarPng -Size 512 -DestPath $pwaIcon512

Write-Host "Da tao icon:" $icoPath "(" ((Get-Item $icoPath).Length) "bytes)"
Write-Host "Da tao web/PWA icons:" $faviconDest "," $appIconPng "," $pwaIcon192 "," $pwaIcon512
