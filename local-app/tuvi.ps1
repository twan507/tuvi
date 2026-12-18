# Launcher desktop cho ứng dụng Tử Vi (Windows)
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
Set-Location $repoRoot

$port = 3939
$targetUrl = "http://localhost:$port/chart"
$loadingHtml = Join-Path $scriptDir 'loading.html'
$loadingUri = ([System.Uri]$loadingHtml).AbsoluteUri

$appDataRoot = if ($env:LOCALAPPDATA) {
  Join-Path $env:LOCALAPPDATA 'TuViDesktop'
} else {
  Join-Path (Split-Path -Parent $repoRoot) 'tuvi-app-data'
}
$edgeProfileDir = Join-Path $appDataRoot 'edge-profile'
$logDir = Join-Path $appDataRoot 'app-logs'
$buildLog = Join-Path $logDir 'build.log'
$buildErrLog = Join-Path $logDir 'build.err.log'
$serverLog = Join-Path $logDir 'server.log'
$serverErrLog = Join-Path $logDir 'server.err.log'
$serverPidFile = Join-Path $logDir 'server.pid'

New-Item -ItemType Directory -Path $edgeProfileDir -Force | Out-Null
New-Item -ItemType Directory -Path $logDir -Force | Out-Null

function Show-Dialog {
  param(
    [string]$Title,
    [string]$Message,
    [System.Windows.Forms.MessageBoxIcon]$Icon = [System.Windows.Forms.MessageBoxIcon]::Warning
  )
  $owner = New-Object System.Windows.Forms.Form
  $owner.TopMost = $true
  $owner.StartPosition = [System.Windows.Forms.FormStartPosition]::CenterScreen
  $owner.ShowInTaskbar = $false
  $owner.Size = New-Object System.Drawing.Size(1, 1)
  $owner.Opacity = 0
  $owner.Show()
  $owner.Activate() | Out-Null
  [void][System.Windows.Forms.MessageBox]::Show(
    $owner,
    $Message,
    $Title,
    [System.Windows.Forms.MessageBoxButtons]::OK,
    $Icon
  )
  $owner.Close()
  $owner.Dispose()
}

function Test-PortListening {
  param([int]$Port)
  $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  return ($null -ne $conns -and @($conns).Count -gt 0)
}

function Resolve-NodeExe {
  $preferred = 'C:\Program Files\nodejs\node.exe'
  if (Test-Path $preferred) { return $preferred }
  $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  return $null
}

function Resolve-EdgeExe {
  $candidates = @(
    'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    'C:\Program Files\Microsoft\Edge\Application\msedge.exe'
  )
  foreach ($p in $candidates) {
    if (Test-Path $p) { return $p }
  }
  $cmd = Get-Command msedge.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  return $null
}

function Get-ProfileEdgeMainProcesses {
  param([string]$ProfileDir)
  $all = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue
  if (-not $all) { return @() }
  return @(
    $all | Where-Object {
      $_.CommandLine -and
      $_.CommandLine.Contains($ProfileDir) -and
      (-not $_.CommandLine.Contains('--type='))
    }
  )
}

function Stop-ProfileEdge {
  param([string]$ProfileDir)
  $mains = Get-ProfileEdgeMainProcesses -ProfileDir $ProfileDir
  foreach ($p in $mains) {
    try {
      $proc = Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue
      if ($proc -and -not $proc.HasExited) {
        [void]$proc.CloseMainWindow()
      }
    } catch { }
  }
}

function Start-EdgeApp {
  param([string]$EdgeExe, [string]$Url, [string]$ProfileDir)
  $args = @(
    "--app=""$Url""",
    "--user-data-dir=""$ProfileDir""",
    '--window-size=1380,880',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-mode'
  )
  return Start-Process -FilePath $EdgeExe -ArgumentList $args -PassThru
}

function Test-NeedsBuild {
  param([string]$RepoRoot)
  $buildIdPath = Join-Path $RepoRoot '.next\BUILD_ID'
  if (-not (Test-Path $buildIdPath)) { return $true }
  $buildTime = (Get-Item $buildIdPath).LastWriteTimeUtc

  $watchFiles = @(
    'instrumentation-client.ts',
    'package-lock.json',
    'next.config.js'
  )
  foreach ($rel in $watchFiles) {
    $full = Join-Path $RepoRoot $rel
    if ((Test-Path $full) -and ((Get-Item $full).LastWriteTimeUtc -gt $buildTime)) {
      return $true
    }
  }

  $watchDirs = @('app', 'components', 'lib', 'i18n-vi')
  foreach ($dir in $watchDirs) {
    $dirPath = Join-Path $RepoRoot $dir
    if (-not (Test-Path $dirPath)) { continue }
    $newer = Get-ChildItem -Path $dirPath -Recurse -File -ErrorAction SilentlyContinue |
      Where-Object {
        $_.FullName -notlike '*\local-data\*' -and
        $_.FullName -notlike '*\node_modules\*' -and
        $_.LastWriteTimeUtc -gt $buildTime
      } |
      Select-Object -First 1
    if ($null -ne $newer) { return $true }
  }

  return $false
}

function Merge-LogFiles {
  param([string]$OutLog, [string]$ErrLog)
  if (Test-Path $ErrLog) {
    $errContent = Get-Content -Path $ErrLog -Raw -ErrorAction SilentlyContinue
    if ($errContent -and $errContent.Trim().Length -gt 0) {
      Add-Content -Path $OutLog -Value "`r`n--- STDERR ---`r`n$errContent" -Encoding UTF8
    }
    Remove-Item -Path $ErrLog -Force -ErrorAction SilentlyContinue
  }
}

function Restore-NextBuildTouchedFiles {
  param([string]$RepoRoot)
  $gitCmd = Get-Command git.exe -ErrorAction SilentlyContinue
  if (-not $gitCmd) { return }
  try {
    $pInfo = New-Object System.Diagnostics.ProcessStartInfo
    $pInfo.FileName = $gitCmd.Source
    $pInfo.Arguments = 'status --porcelain -- next-env.d.ts tsconfig.json'
    $pInfo.WorkingDirectory = $RepoRoot
    $pInfo.RedirectStandardOutput = $true
    $pInfo.UseShellExecute = $false
    $pInfo.CreateNoWindow = $true
    $p = [System.Diagnostics.Process]::Start($pInfo)
    $out = $p.StandardOutput.ReadToEnd()
    $p.WaitForExit()
    if ($out -and $out.Trim().Length -gt 0) {
      Start-Process -FilePath $gitCmd.Source `
        -ArgumentList 'checkout', '--', 'next-env.d.ts', 'tsconfig.json' `
        -WorkingDirectory $RepoRoot -WindowStyle Hidden -Wait | Out-Null
    }
    $agentsPath = Join-Path $RepoRoot 'AGENTS.md'
    if (Test-Path $agentsPath) {
      $lsInfo = New-Object System.Diagnostics.ProcessStartInfo
      $lsInfo.FileName = $gitCmd.Source
      $lsInfo.Arguments = 'ls-files --error-unmatch AGENTS.md'
      $lsInfo.WorkingDirectory = $RepoRoot
      $lsInfo.RedirectStandardOutput = $true
      $lsInfo.RedirectStandardError = $true
      $lsInfo.UseShellExecute = $false
      $lsInfo.CreateNoWindow = $true
      $lsP = [System.Diagnostics.Process]::Start($lsInfo)
      $lsP.WaitForExit()
      if ($lsP.ExitCode -ne 0) {
        Remove-Item -Path $agentsPath -Force -ErrorAction SilentlyContinue
      }
    }
  } catch { }
}

function Remove-LegacyEdgeProfile {
  param([string]$RepoRoot)
  $legacy = Join-Path $RepoRoot 'local-data\edge-profile'
  if (-not (Test-Path $legacy)) { return }
  if ((Get-ProfileEdgeMainProcesses -ProfileDir $legacy).Count -gt 0) { return }
  try {
    Remove-Item -LiteralPath $legacy -Recurse -Force -ErrorAction SilentlyContinue
  } catch { }
}

function Stop-ServerTree {
  param([int]$ServerPid)
  if ($ServerPid -le 0) { return }
  Start-Process -FilePath 'taskkill.exe' `
    -ArgumentList '/PID', $ServerPid, '/T', '/F' `
    -WindowStyle Hidden -Wait -ErrorAction SilentlyContinue | Out-Null
}

function Wait-EdgeProfileClosed {
  param([System.Diagnostics.Process]$EdgeProc, [string]$ProfileDir)
  while ($EdgeProc -and (-not $EdgeProc.HasExited)) {
    Start-Sleep -Milliseconds 300
  }
  while ((Get-ProfileEdgeMainProcesses -ProfileDir $ProfileDir).Count -gt 0) {
    Start-Sleep -Milliseconds 400
  }
}

$nodeExe = Resolve-NodeExe
if (-not $nodeExe) {
  Show-Dialog -Title 'Lá số Tử Vi — Thiếu Node.js' `
    -Message "Không tìm thấy Node.js tại C:\Program Files\nodejs\node.exe.`r`nVui lòng kiểm tra lại cài đặt Node.js." `
    -Icon ([System.Windows.Forms.MessageBoxIcon]::Error)
  exit 1
}

$edgeExe = Resolve-EdgeExe
if (-not $edgeExe) {
  Show-Dialog -Title 'Lá số Tử Vi — Thiếu Microsoft Edge' `
    -Message "Không tìm thấy Microsoft Edge (msedge.exe). Vui lòng cài đặt hoặc kiểm tra lại Edge." `
    -Icon ([System.Windows.Forms.MessageBoxIcon]::Error)
  exit 1
}

$nextBin = Join-Path $repoRoot 'node_modules\next\dist\bin\next'
if (-not (Test-Path $nextBin)) {
  Show-Dialog -Title 'Lá số Tử Vi — Thiếu phụ thuộc' `
    -Message "Không tìm thấy $nextBin.`r`nVui lòng chạy npm install trong thư mục repo trước." `
    -Icon ([System.Windows.Forms.MessageBoxIcon]::Error)
  exit 1
}

# a. Nếu cổng 3939 đã mở sẵn: chỉ mở thêm một cửa sổ Edge rồi thoát
if (Test-PortListening -Port $port) {
  Start-EdgeApp -EdgeExe $edgeExe -Url $targetUrl -ProfileDir $edgeProfileDir | Out-Null
  exit 0
}

# Khóa Mutex tránh hai tiến trình cùng build/khởi chạy một lúc nếu bấm đúp liên tiếp
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($false, 'Local\TuViDesktopLauncher', [ref]$createdNew)
$hasLock = $false
try {
  try {
    $hasLock = $mutex.WaitOne(0)
  } catch [System.Threading.AbandonedMutexException] {
    $hasLock = $true
  }

  if (-not $hasLock) {
    Start-Sleep -Milliseconds 800
    if (Test-PortListening -Port $port) {
      Start-EdgeApp -EdgeExe $edgeExe -Url $targetUrl -ProfileDir $edgeProfileDir | Out-Null
    }
    exit 0
  }

  # b. Kiểm tra xem có cần next build không
  $needsBuild = Test-NeedsBuild -RepoRoot $repoRoot

  # c. Nếu cần build mà dev server (cổng 3000) đang chạy thì báo tắt dev trước
  if ($needsBuild -and (Test-PortListening -Port 3000)) {
    Show-Dialog -Title 'Lá số Tử Vi — Cần tắt dev server' `
      -Message "Mã nguồn đã thay đổi nên cần build lại, nhưng máy chủ dev (npm run dev) đang chạy ở cổng 3000.`r`nHai lệnh dùng chung thư mục .next, vui lòng tắt dev server ở cổng 3000 rồi mở lại ứng dụng." `
      -Icon ([System.Windows.Forms.MessageBoxIcon]::Warning)
    exit 1
  }

  Remove-LegacyEdgeProfile -RepoRoot $repoRoot

  # d. Mở trước cửa sổ Edge tải loading.html để người dùng thấy phản hồi ngay
  $edgeProc = Start-EdgeApp -EdgeExe $edgeExe -Url $loadingUri -ProfileDir $edgeProfileDir

  # e. Build nếu cần
  if ($needsBuild) {
    if (Test-Path $buildLog) { Remove-Item $buildLog -Force -ErrorAction SilentlyContinue }
    if (Test-Path $buildErrLog) { Remove-Item $buildErrLog -Force -ErrorAction SilentlyContinue }

    $buildProc = Start-Process -FilePath $nodeExe `
      -ArgumentList $nextBin, 'build' `
      -WorkingDirectory $repoRoot `
      -WindowStyle Hidden `
      -RedirectStandardOutput $buildLog `
      -RedirectStandardError $buildErrLog `
      -PassThru -Wait

    Merge-LogFiles -OutLog $buildLog -ErrLog $buildErrLog
    Restore-NextBuildTouchedFiles -RepoRoot $repoRoot

    if ($buildProc.ExitCode -ne 0) {
      Stop-ProfileEdge -ProfileDir $edgeProfileDir
      Show-Dialog -Title 'Lá số Tử Vi — Lỗi build ứng dụng' `
        -Message "Quá trình build gặp lỗi (mã $($buildProc.ExitCode)).`r`nXem chi tiết tại:`r`n$buildLog" `
        -Icon ([System.Windows.Forms.MessageBoxIcon]::Error)
      exit 1
    }

    # Nếu người dùng đã đóng cửa sổ loading trong lúc chờ build thì thoát gọn
    if ($edgeProc.HasExited -and ((Get-ProfileEdgeMainProcesses -ProfileDir $edgeProfileDir).Count -eq 0)) {
      exit 0
    }
  }

  # f. Chạy next start ẩn ở cổng 3939 (cổng 3000 dành cho dev)
  if (Test-Path $serverLog) { Remove-Item $serverLog -Force -ErrorAction SilentlyContinue }
  if (Test-Path $serverErrLog) { Remove-Item $serverErrLog -Force -ErrorAction SilentlyContinue }

  $serverProc = Start-Process -FilePath $nodeExe `
    -ArgumentList $nextBin, 'start', '-p', $port `
    -WorkingDirectory $repoRoot `
    -WindowStyle Hidden `
    -RedirectStandardOutput $serverLog `
    -RedirectStandardError $serverErrLog `
    -PassThru

  Set-Content -Path $serverPidFile -Value $serverProc.Id -Encoding ASCII

  $ready = $false
  $deadline = (Get-Date).AddSeconds(30)
  while ((Get-Date) -lt $deadline) {
    if ($serverProc.HasExited) { break }
    if (Test-PortListening -Port $port) {
      $ready = $true
      break
    }
    Start-Sleep -Milliseconds 200
  }

  if (-not $ready) {
    Stop-ServerTree -ServerPid $serverProc.Id
    Remove-Item -Path $serverPidFile -Force -ErrorAction SilentlyContinue
    Merge-LogFiles -OutLog $serverLog -ErrLog $serverErrLog
    Stop-ProfileEdge -ProfileDir $edgeProfileDir
    Show-Dialog -Title 'Lá số Tử Vi — Không khởi động được máy chủ' `
      -Message "Máy chủ Next.js trên cổng $port không thể khởi động.`r`nXem nhật ký tại:`r`n$serverLog" `
      -Icon ([System.Windows.Forms.MessageBoxIcon]::Error)
    exit 1
  }

  # h. Chờ toàn bộ cửa sổ Edge của profile riêng đóng hẳn rồi tắt cây tiến trình server
  Wait-EdgeProfileClosed -EdgeProc $edgeProc -ProfileDir $edgeProfileDir
  Stop-ServerTree -ServerPid $serverProc.Id
  Remove-Item -Path $serverPidFile -Force -ErrorAction SilentlyContinue
  Merge-LogFiles -OutLog $serverLog -ErrLog $serverErrLog
}
finally {
  if ($hasLock) {
    try { $mutex.ReleaseMutex() } catch { }
  }
  if ($mutex) { $mutex.Dispose() }
}
