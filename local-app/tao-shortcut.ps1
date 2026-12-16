# Tạo lối tắt "Tử Vi" trên Desktop và trong Start Menu
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$vbsPath = Join-Path $scriptDir 'tuvi.vbs'
$icoPath = Join-Path $scriptDir 'tuvi.ico'

if (-not (Test-Path $vbsPath)) {
  throw "Khong tim thay $vbsPath"
}
if (-not (Test-Path $icoPath)) {
  $iconScript = Join-Path $scriptDir 'tao-icon.ps1'
  if (Test-Path $iconScript) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $iconScript
  }
}

$desktopDir = [Environment]::GetFolderPath('Desktop')
$programsDir = [Environment]::GetFolderPath('Programs')
$targets = @(
  (Join-Path $desktopDir 'Tử Vi.lnk'),
  (Join-Path $programsDir 'Tử Vi.lnk')
)

$wscriptExe = Join-Path $env:WINDIR 'System32\wscript.exe'
$shell = New-Object -ComObject WScript.Shell
foreach ($lnkPath in $targets) {
  # WScript.Shell.Save() lỗi với chữ 'ử' theo ANSI codepage, nên lưu tạm tên ASCII rồi đổi tên
  $tmpLnk = Join-Path ([System.IO.Path]::GetDirectoryName($lnkPath)) ("TuVi_tmp_" + [Guid]::NewGuid().ToString('N').Substring(0, 8) + ".lnk")
  $sc = $shell.CreateShortcut($tmpLnk)
  $sc.TargetPath = $wscriptExe
  $sc.Arguments = """$vbsPath"""
  $sc.WorkingDirectory = $repoRoot
  if (Test-Path $icoPath) {
    $sc.IconLocation = "$icoPath,0"
  }
  $sc.Description = 'Lá số Tử Vi Đẩu Số'
  $sc.Save()
  Move-Item -LiteralPath $tmpLnk -Destination $lnkPath -Force
  Write-Host "Đã tạo lối tắt: $lnkPath"
}

Write-Host "Hoàn tất. Nếu muốn ghim vào thanh tác vụ (Taskbar), nhấp chuột phải vào lối tắt Tử Vi và chọn Pin to taskbar."
