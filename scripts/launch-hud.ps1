param(
    [int]$Port = 8765,
    [int]$HudWidth = 400
)

$ErrorActionPreference = "SilentlyContinue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ServerScript = Join-Path $ProjectRoot "scripts\server.ps1"
$HudUrl = "http://127.0.0.1:$Port/?hud=1"

# 1. Start local server silently if not already listening
$healthy = $false
try {
    $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
    if ($resp.status -eq "ok") { $healthy = $true }
} catch {}

if (-not $healthy) {
    Start-Process powershell -WindowStyle Minimized -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$ServerScript`"", "-NoBrowser", "-Port", "$Port"
    for ($i = 0; $i -lt 15; $i++) {
        Start-Sleep -Milliseconds 300
        try {
            $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 1
            if ($resp.status -eq "ok") { $healthy = $true; break }
        } catch {}
    }
}

# 2. Launch slim frameless companion HUD in Edge or Chrome App Mode (snaps cleanly beside Raid on 1 screen)
Add-Type -AssemblyName System.Windows.Forms
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$winX = [math]::Max(0, $screen.Width - $HudWidth)
$winH = [math]::Min(1000, $screen.Height)

$edgePaths = @(
    "$env:ProgramFiles(x86)\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$chromePaths = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles(x86)\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)

$browser = ($edgePaths + $chromePaths) | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($browser) {
    Start-Process $browser -ArgumentList "--app=$HudUrl", "--window-size=$HudWidth,$winH", "--window-position=$winX,0"
} else {
    Start-Process $HudUrl
}
