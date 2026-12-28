param(
    [string]$Url = "http://127.0.0.1:8765/?hud=1",
    [int]$Port = 8765,
    [int]$HudWidth = 400,
    [byte]$Opacity = 240  # ~94% opaque (0-255)
)

$ErrorActionPreference = "SilentlyContinue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ServerScript = Join-Path $ProjectRoot "scripts\server.ps1"

# 1. Ensure local Decision Engine server is running (when targeting localhost)
if ($Url -like "http://127.0.0.1:$Port*") {
    $healthy = $false
    try {
        $r = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
        if ($r.status -eq "ok") { $healthy = $true }
    } catch {}
    if (-not $healthy) {
        Start-Process powershell -WindowStyle Minimized -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$ServerScript`"", "-NoBrowser", "-Port", "$Port"
        for ($i = 0; $i -lt 15; $i++) {
            Start-Sleep -Milliseconds 300
            try {
                $r = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 1
                if ($r.status -eq "ok") { $healthy = $true; break }
            } catch {}
        }
    }
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;

public class OverlayNative {
    public const int HWND_TOPMOST = -1;
    public const uint SWP_NOSIZE = 0x0001;
    public const uint SWP_NOMOVE = 0x0002;
    public const uint SWP_SHOWWINDOW = 0x0040;
    public const int GWL_EXSTYLE = -20;
    public const int WS_EX_LAYERED = 0x80000;
    public const uint LWA_ALPHA = 0x2;
    public const int SW_HIDE = 0;
    public const int SW_SHOWNA = 8;
    public const uint MOD_ALT = 0x0001;

    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
    [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
    [DllImport("user32.dll")] public static extern bool SetLayeredWindowAttributes(IntPtr hwnd, uint crKey, byte bAlpha, uint dwFlags);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);
    [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr hWnd, int id);
}
"@

# 2. Launch our own isolated frameless Edge App window (separate profile so we own its exact HWND)
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$winX = [math]::Max(0, $screen.Width - $HudWidth)
$winH = [math]::Min(980, $screen.Height)
$profileDir = Join-Path $ProjectRoot "data\hud_browser_profile"

$edge = @(
    "$env:ProgramFiles(x86)\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $edge) {
    Write-Host "Edge/Chrome not found; opening default browser."
    Start-Process $Url
    exit 0
}

$proc = Start-Process $edge -PassThru -ArgumentList @(
    "--app=$Url",
    "--user-data-dir=`"$profileDir`"",
    "--window-size=$HudWidth,$winH",
    "--window-position=$winX,0"
)

# Wait for our own overlay window handle to initialize
$hwnd = [IntPtr]::Zero
for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 250
    $proc.Refresh()
    if ($proc.MainWindowHandle -ne [IntPtr]::Zero) {
        $hwnd = $proc.MainWindowHandle
        break
    }
    $alt = Get-Process | Where-Object { $_.MainWindowTitle -like "*Raid F2P Daily Decision Engine*" -and $_.MainWindowHandle -ne [IntPtr]::Zero } | Select-Object -First 1
    if ($alt) { $hwnd = $alt.MainWindowHandle; break }
}

if ($hwnd -eq [IntPtr]::Zero) {
    Write-Host "Overlay launched (could not lock HWND for Alt+R toggle)."
    exit 0
}

# Pin our own HUD window Always-On-Top with slight transparency (never touches Raid.exe!)
$ex = [OverlayNative]::GetWindowLong($hwnd, [OverlayNative]::GWL_EXSTYLE)
[void][OverlayNative]::SetWindowLong($hwnd, [OverlayNative]::GWL_EXSTYLE, ($ex -bor [OverlayNative]::WS_EX_LAYERED))
[void][OverlayNative]::SetLayeredWindowAttributes($hwnd, 0, $Opacity, [OverlayNative]::LWA_ALPHA)
[void][OverlayNative]::SetWindowPos($hwnd, [IntPtr]::new([OverlayNative]::HWND_TOPMOST), $winX, 0, $HudWidth, $winH, [OverlayNative]::SWP_SHOWWINDOW)

# Hidden WinForms message window to catch global Alt+R hotkey (zero CPU idle)
$hotkeyForm = New-Object System.Windows.Forms.Form
$hotkeyForm.ShowInTaskbar = $false
$hotkeyForm.WindowState = "Minimized"
$hotkeyForm.Opacity = 0
$script:isVisible = $true

$HOTKEY_ID = 9001
$VK_R = 0x52 # 'R' key

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 2000
$timer.Add_Tick({
    if (-not [OverlayNative]::IsWindow($hwnd)) {
        [OverlayNative]::UnregisterHotKey($hotkeyForm.Handle, $HOTKEY_ID)
        $timer.Stop()
        $hotkeyForm.Close()
    } elseif ($script:isVisible) {
        # Re-assert TopMost gently so it stays above borderless windows
        [void][OverlayNative]::SetWindowPos($hwnd, [IntPtr]::new([OverlayNative]::HWND_TOPMOST), 0, 0, 0, 0, ([OverlayNative]::SWP_NOMOVE -bor [OverlayNative]::SWP_NOSIZE -bor [OverlayNative]::SWP_SHOWWINDOW))
    }
})

# Subclass WndProc via tiny compiled C# NativeWindow to receive WM_HOTKEY (0x0312)
Add-Type -ReferencedAssemblies System.Windows.Forms @"
using System;
using System.Windows.Forms;

public class HotkeySink : NativeWindow {
    public event Action HotkeyPressed;
    protected override void WndProc(ref Message m) {
        if (m.Msg == 0x0312) {
            if (HotkeyPressed != null) HotkeyPressed();
        }
        base.WndProc(ref m);
    }
}
"@

$sink = New-Object HotkeySink
$hotkeyForm.Add_HandleCreated({
    $sink.AssignHandle($hotkeyForm.Handle)
    [void][OverlayNative]::RegisterHotKey($hotkeyForm.Handle, $HOTKEY_ID, [OverlayNative]::MOD_ALT, $VK_R)
    $timer.Start()
})
$sink.add_HotkeyPressed({
    if (-not [OverlayNative]::IsWindow($hwnd)) { return }
    $script:isVisible = -not $script:isVisible
    if ($script:isVisible) {
        [void][OverlayNative]::ShowWindow($hwnd, [OverlayNative]::SW_SHOWNA)
        [void][OverlayNative]::SetWindowPos($hwnd, [IntPtr]::new([OverlayNative]::HWND_TOPMOST), 0, 0, 0, 0, ([OverlayNative]::SWP_NOMOVE -bor [OverlayNative]::SWP_NOSIZE -bor [OverlayNative]::SWP_SHOWWINDOW))
    } else {
        [void][OverlayNative]::ShowWindow($hwnd, [OverlayNative]::SW_HIDE)
    }
})

Write-Host "Always-On-Top Raid F2P Overlay active! Press Alt+R anytime to show/hide over Raid. Close the HUD window to exit." -ForegroundColor Green
[System.Windows.Forms.Application]::Run($hotkeyForm)
