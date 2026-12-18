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
$icoPath = Join-Path $scriptDir 'tuvi.ico'
$vbsPath = Join-Path $scriptDir 'tuvi.vbs'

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

function Initialize-TuViWin32IconHelper {
  if ('TuViWin32Icon' -as [type]) { return $true }
  $cs = @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class TuViWin32Icon {
  private const uint WM_SETICON = 0x0080;
  private const uint WM_GETICON = 0x007F;
  private const int ICON_SMALL = 0;
  private const int ICON_BIG = 1;
  private const uint IMAGE_ICON = 1;
  private const uint LR_LOADFROMFILE = 0x0010;
  private const uint GW_OWNER = 4;

  private static IntPtr _cachedSmall = IntPtr.Zero;
  private static IntPtr _cachedBig = IntPtr.Zero;
  private static string _cachedIcoPath = null;

  private delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);

  [DllImport("user32.dll")]
  private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

  [DllImport("user32.dll")]
  private static extern bool IsWindowVisible(IntPtr hwnd);

  [DllImport("user32.dll")]
  private static extern IntPtr GetWindow(IntPtr hwnd, uint uCmd);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern int GetWindowTextLengthW(IntPtr hwnd);

  [DllImport("user32.dll")]
  private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint lpdwProcessId);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern IntPtr LoadImageW(IntPtr hInst, string name, uint type, int cx, int cy, uint fuLoad);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  private static extern IntPtr SendMessageW(IntPtr hwnd, uint msg, IntPtr wParam, IntPtr lParam);

  [StructLayout(LayoutKind.Sequential, Pack = 4)]
  private struct PROPERTYKEY {
    public Guid fmtid;
    public uint pid;
    public PROPERTYKEY(Guid fmtid, uint pid) {
      this.fmtid = fmtid;
      this.pid = pid;
    }
  }

  [StructLayout(LayoutKind.Sequential)]
  private struct PROPVARIANT {
    public ushort vt;
    public ushort wReserved1;
    public ushort wReserved2;
    public ushort wReserved3;
    public IntPtr pwszVal;
    public IntPtr padding;
  }

  [ComImport]
  [Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99")]
  [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IPropertyStore {
    int GetCount(out uint cProps);
    int GetAt(uint iProp, out PROPERTYKEY pkey);
    int GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
    int SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
    int Commit();
  }

  [DllImport("shell32.dll")]
  private static extern int SHGetPropertyStoreForWindow(
    IntPtr hwnd,
    ref Guid iid,
    [MarshalAs(UnmanagedType.Interface)] out IPropertyStore propertyStore);

  [DllImport("ole32.dll")]
  private static extern int PropVariantClear(ref PROPVARIANT pvar);

  private static void EnsureIcons(string icoPath) {
    if (string.Equals(_cachedIcoPath, icoPath, StringComparison.OrdinalIgnoreCase) &&
        _cachedSmall != IntPtr.Zero &&
        _cachedBig != IntPtr.Zero) {
      return;
    }
    _cachedSmall = LoadImageW(IntPtr.Zero, icoPath, IMAGE_ICON, 32, 32, LR_LOADFROMFILE);
    _cachedBig = LoadImageW(IntPtr.Zero, icoPath, IMAGE_ICON, 48, 48, LR_LOADFROMFILE);
    _cachedIcoPath = icoPath;
  }

  private static void SetPropString(IPropertyStore store, Guid fmtid, uint pid, string value) {
    if (string.IsNullOrEmpty(value)) return;
    PROPERTYKEY pk = new PROPERTYKEY(fmtid, pid);
    PROPVARIANT pv = new PROPVARIANT();
    pv.vt = 31;
    pv.pwszVal = Marshal.StringToCoTaskMemUni(value);
    try {
      store.SetValue(ref pk, ref pv);
    } finally {
      PropVariantClear(ref pv);
    }
  }

  public static long[] ApplyToProcessIds(
    uint[] pids,
    string icoPath,
    string appId,
    string displayName,
    string relaunchCmd
  ) {
    List<long> applied = new List<long>();
    if (pids == null || pids.Length == 0 || string.IsNullOrEmpty(icoPath)) {
      return applied.ToArray();
    }

    HashSet<uint> pidSet = new HashSet<uint>(pids);
    EnsureIcons(icoPath);
    Guid fmtAppUserModel = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");
    Guid iidPropStore = new Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99");

    EnumWindows(delegate(IntPtr hwnd, IntPtr lParam) {
      if (!IsWindowVisible(hwnd)) return true;
      if (GetWindow(hwnd, GW_OWNER) != IntPtr.Zero) return true;
      if (GetWindowTextLengthW(hwnd) <= 0) return true;

      uint winPid;
      GetWindowThreadProcessId(hwnd, out winPid);
      if (!pidSet.Contains(winPid)) return true;

      if (_cachedBig != IntPtr.Zero && _cachedSmall != IntPtr.Zero) {
        IntPtr curBig = SendMessageW(hwnd, WM_GETICON, new IntPtr(ICON_BIG), IntPtr.Zero);
        IntPtr curSmall = SendMessageW(hwnd, WM_GETICON, new IntPtr(ICON_SMALL), IntPtr.Zero);
        if (curBig == _cachedBig && curSmall == _cachedSmall) {
          applied.Add(hwnd.ToInt64());
          return true;
        }
      }

      if (_cachedSmall != IntPtr.Zero) {
        SendMessageW(hwnd, WM_SETICON, new IntPtr(ICON_SMALL), _cachedSmall);
      }
      if (_cachedBig != IntPtr.Zero) {
        SendMessageW(hwnd, WM_SETICON, new IntPtr(ICON_BIG), _cachedBig);
      }

      IPropertyStore store = null;
      try {
        int hr = SHGetPropertyStoreForWindow(hwnd, ref iidPropStore, out store);
        if (hr >= 0 && store != null) {
          SetPropString(store, fmtAppUserModel, 5, appId);
          SetPropString(store, fmtAppUserModel, 3, icoPath + ",0");
          SetPropString(store, fmtAppUserModel, 4, displayName);
          SetPropString(store, fmtAppUserModel, 2, relaunchCmd);
          store.Commit();
        }
      } catch {
      } finally {
        if (store != null) {
          try { Marshal.FinalReleaseComObject(store); } catch { }
        }
      }

      applied.Add(hwnd.ToInt64());
      return true;
    }, IntPtr.Zero);

    return applied.ToArray();
  }
}
'@
  try {
    Add-Type -TypeDefinition $cs -Language CSharp -ErrorAction Stop
    return $true
  } catch {
    return $false
  }
}

function Apply-EdgeWindowIcon {
  param(
    [string]$ProfileDir,
    [string]$IconPath,
    [string]$VbsPath
  )
  if (-not (Test-Path $IconPath)) { return @() }
  if (-not (Initialize-TuViWin32IconHelper)) { return @() }

  $mains = Get-ProfileEdgeMainProcesses -ProfileDir $ProfileDir
  $pidList = New-Object 'System.Collections.Generic.List[uint32]'
  foreach ($m in $mains) {
    if ($m.ProcessId) {
      [void]$pidList.Add([uint32]$m.ProcessId)
    }
  }
  if ($pidList.Count -eq 0) { return @() }

  $wscriptExe = Join-Path $env:WINDIR 'System32\wscript.exe'
  $relaunchCmd = """$wscriptExe"" ""$VbsPath"""
  try {
    return @([TuViWin32Icon]::ApplyToProcessIds(
      $pidList.ToArray(),
      $IconPath,
      'TuVi.Desktop.App',
      'Tử Vi',
      $relaunchCmd
    ))
  } catch {
    return @()
  }
}

function Wait-AndApplyEdgeWindowIcon {
  param(
    [string]$ProfileDir,
    [string]$IconPath,
    [string]$VbsPath,
    [int]$TimeoutMs = 3000
  )
  $deadline = (Get-Date).AddMilliseconds($TimeoutMs)
  while ((Get-Date) -lt $deadline) {
    $hits = @(Apply-EdgeWindowIcon -ProfileDir $ProfileDir -IconPath $IconPath -VbsPath $VbsPath)
    if ($hits.Count -gt 0) { return $hits }
    Start-Sleep -Milliseconds 150
  }
  return @()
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

  $watchDirs = @('app', 'components', 'lib', 'i18n-vi', 'public')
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
  param(
    [System.Diagnostics.Process]$EdgeProc,
    [string]$ProfileDir,
    [string]$IconPath,
    [string]$VbsPath
  )
  $knownHwnds = @{}
  $lastRefresh = (Get-Date).AddSeconds(-10)
  $navigationWarmUntil = (Get-Date).AddSeconds(6)

  while ($EdgeProc -and (-not $EdgeProc.HasExited)) {
    Start-Sleep -Milliseconds 300
    $now = Get-Date
    if ($now -lt $navigationWarmUntil -or (($now - $lastRefresh).TotalMilliseconds -ge 1500)) {
      $hits = @(Apply-EdgeWindowIcon -ProfileDir $ProfileDir -IconPath $IconPath -VbsPath $VbsPath)
      foreach ($h in $hits) { $knownHwnds[$h] = $true }
      $lastRefresh = $now
    }
  }
  while ((Get-ProfileEdgeMainProcesses -ProfileDir $ProfileDir).Count -gt 0) {
    Start-Sleep -Milliseconds 400
    $now = Get-Date
    if (($now - $lastRefresh).TotalMilliseconds -ge 1500) {
      $hits = @(Apply-EdgeWindowIcon -ProfileDir $ProfileDir -IconPath $IconPath -VbsPath $VbsPath)
      foreach ($h in $hits) { $knownHwnds[$h] = $true }
      $lastRefresh = $now
    }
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

# a. Nếu cổng 3939 đã mở sẵn: chỉ mở thêm một cửa sổ Edge rồi gắn logo cửa sổ trước khi thoát
if (Test-PortListening -Port $port) {
  Start-EdgeApp -EdgeExe $edgeExe -Url $targetUrl -ProfileDir $edgeProfileDir | Out-Null
  Wait-AndApplyEdgeWindowIcon -ProfileDir $edgeProfileDir -IconPath $icoPath -VbsPath $vbsPath -TimeoutMs 3000 | Out-Null
  Start-Sleep -Milliseconds 1200
  Apply-EdgeWindowIcon -ProfileDir $edgeProfileDir -IconPath $icoPath -VbsPath $vbsPath | Out-Null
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

  # d. Mở trước cửa sổ Edge tải loading.html để người dùng thấy phản hồi ngay và gắn icon cửa sổ Windows
  $edgeProc = Start-EdgeApp -EdgeExe $edgeExe -Url $loadingUri -ProfileDir $edgeProfileDir
  Wait-AndApplyEdgeWindowIcon -ProfileDir $edgeProfileDir -IconPath $icoPath -VbsPath $vbsPath -TimeoutMs 3000 | Out-Null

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

  # g. Gắn lại logo ngay khi server sẵn sàng và giữ cập nhật theo cửa sổ suốt phiên
  Apply-EdgeWindowIcon -ProfileDir $edgeProfileDir -IconPath $icoPath -VbsPath $vbsPath | Out-Null

  # h. Chờ toàn bộ cửa sổ Edge của profile riêng đóng hẳn rồi tắt cây tiến trình server
  Wait-EdgeProfileClosed -EdgeProc $edgeProc -ProfileDir $edgeProfileDir -IconPath $icoPath -VbsPath $vbsPath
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
