#if WINDOWS_DESKTOP
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Raid.F2P.DecisionEngine;

internal sealed class DesktopPrefs
{
    public bool MainTopMost { get; set; } = false;
    public bool HudTopMost { get; set; } = false;
    public int MainWidth { get; set; } = 1380;
    public int MainHeight { get; set; } = 880;
    public int? MainX { get; set; }
    public int? MainY { get; set; }
    public bool MainMaximized { get; set; } = false;
    public int HudWidth { get; set; } = 415;
    public int HudHeight { get; set; } = 880;
    public int? HudX { get; set; }
    public int? HudY { get; set; }
    public bool HudDockedToRaid { get; set; } = false;
    public bool TrayHintShown { get; set; } = false;
}

internal static class DesktopShell
{
    private const string RunRegKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string RunValueName = "RaidF2PDecisionEngine";
    private const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
    private const int DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1 = 19;

    [DllImport("dwmapi.dll", PreserveSig = true)]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

    private const int SW_RESTORE = 9;
    private const uint SWP_NOZORDER = 0x0004;
    private const uint SWP_NOACTIVATE = 0x0010;

    private static string _baseUrl = "http://127.0.0.1:8765/";
    private static string _dataDir = "";
    private static string _prefsPath = "";
    private static DesktopPrefs _prefs = new();
    private static Icon? _appIcon;
    private static NotifyIcon? _trayIcon;
    private static DesktopBrowserForm? _mainForm;
    private static DesktopBrowserForm? _hudForm;
    private static ToolStripMenuItem? _miMainTopMost;
    private static ToolStripMenuItem? _miHudTopMost;
    private static ToolStripMenuItem? _miHudDockRaid;
    private static ToolStripMenuItem? _miStartWithWin;
    private static Func<Task<(bool ok, string msg)>>? _syncTrigger;
    private static Action? _onQuit;
    private static bool _quitting = false;
    private static ApplicationContext? _appContext;

    public static bool IsActive => _appContext != null;

    public static object GetState()
    {
        var (ver, build) = Program.GetCurrentVersionInfo();
        return new
        {
            desktop_app = true,
            main_topmost = _prefs.MainTopMost,
            hud_topmost = _prefs.HudTopMost,
            hud_docked_to_raid = _prefs.HudDockedToRaid,
            hud_open = _hudForm != null && !_hudForm.IsDisposed && _hudForm.Visible,
            start_with_windows = IsStartWithWindowsEnabled(),
            current_version = ver,
            current_build = build,
        };
    }

    public static void Run(
        string baseUrl,
        string dataDir,
        byte[]? iconBytes,
        bool startMinimized,
        Func<Task<(bool ok, string msg)>> syncTrigger,
        Action onQuit)
    {
        _baseUrl = baseUrl.EndsWith('/') ? baseUrl : baseUrl + "/";
        _dataDir = dataDir;
        _prefsPath = Path.Combine(dataDir, "desktop_prefs.json");
        _syncTrigger = syncTrigger;
        _onQuit = onQuit;
        LoadPrefs();

        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);

        if (iconBytes != null && iconBytes.Length > 0)
        {
            try
            {
                using var ms = new MemoryStream(iconBytes);
                _appIcon = new Icon(ms);
            }
            catch { }
        }
        _appIcon ??= SystemIcons.Application;

        _appContext = new ApplicationContext();
        BuildTrayIcon();

        _mainForm = CreateBrowserForm(isHud: false);
        if (!startMinimized)
        {
            ShowMainWindow();
        }

        Application.Run(_appContext);
    }

    private static void BuildTrayIcon()
    {
        var menu = new ContextMenuStrip();

        var miOpen = new ToolStripMenuItem("Open Dashboard", null, (_, _) => ShowMainWindow());
        miOpen.Font = new Font(miOpen.Font, FontStyle.Bold);
        var miHud = new ToolStripMenuItem("Open Pop-Out Rail", null, (_, _) => ShowHudWindow());
        var miSync = new ToolStripMenuItem("Sync Now (Read Raid)", null, async (_, _) =>
        {
            if (_syncTrigger == null) return;
            var (_, msg) = await _syncTrigger();
            ShowBalloon("Raid Live Sync", msg);
        });

        _miMainTopMost = new ToolStripMenuItem("Dashboard: Always on Top")
        {
            Checked = _prefs.MainTopMost,
            CheckOnClick = false,
        };
        _miMainTopMost.Click += (_, _) => SetTopMost("main", !_prefs.MainTopMost);

        _miHudTopMost = new ToolStripMenuItem("Pop-Out Rail: Always on Top")
        {
            Checked = _prefs.HudTopMost,
            CheckOnClick = false,
        };
        _miHudTopMost.Click += (_, _) => SetTopMost("hud", !_prefs.HudTopMost);

        _miHudDockRaid = new ToolStripMenuItem("Pop-Out Rail: Dock Beside Raid")
        {
            Checked = _prefs.HudDockedToRaid,
            CheckOnClick = false,
        };
        _miHudDockRaid.Click += (_, _) => SetDockWithRaid(!_prefs.HudDockedToRaid);

        _miStartWithWin = new ToolStripMenuItem("Start with Windows")
        {
            Checked = IsStartWithWindowsEnabled(),
            CheckOnClick = false,
        };
        _miStartWithWin.Click += (_, _) => SetStartWithWindows(!IsStartWithWindowsEnabled());

        var miUpdate = new ToolStripMenuItem("Check for Updates", null, async (_, _) =>
        {
            var info = await Program.CheckForUpdateAsync();
            if (info.UpdateAvailable)
            {
                ShowBalloon("Update Available!", $"Build #{info.LatestBuild} ({info.LatestVersion}) is ready. Open Dashboard to install in 1 click.");
                ShowMainWindow();
            }
            else if (!string.IsNullOrEmpty(info.Error))
            {
                ShowBalloon("Update Check", info.Error);
            }
            else
            {
                ShowBalloon("Up to Date", $"You're on the latest build ({info.CurrentVersion}).");
            }
        });
        var miBrowser = new ToolStripMenuItem("Open in Web Browser", null, (_, _) => OpenExternalUrl(_baseUrl));
        var miFolder = new ToolStripMenuItem("Open Data Folder", null, (_, _) =>
        {
            try { Process.Start(new ProcessStartInfo { FileName = _dataDir, UseShellExecute = true }); } catch { }
        });
        var miQuit = new ToolStripMenuItem("Quit", null, (_, _) => QuitApplication());

        menu.Items.AddRange(new ToolStripItem[]
        {
            miOpen,
            miHud,
            miSync,
            miUpdate,
            new ToolStripSeparator(),
            _miMainTopMost,
            _miHudTopMost,
            _miHudDockRaid,
            _miStartWithWin,
            new ToolStripSeparator(),
            miBrowser,
            miFolder,
            new ToolStripSeparator(),
            miQuit,
        });

        _trayIcon = new NotifyIcon
        {
            Icon = _appIcon,
            Text = "Raid F2P Decision Engine",
            ContextMenuStrip = menu,
            Visible = true,
        };
        _trayIcon.DoubleClick += (_, _) => ShowMainWindow();
    }

    private static DesktopBrowserForm CreateBrowserForm(bool isHud)
    {
        var form = new DesktopBrowserForm(
            title: isHud ? "Raid F2P — Pop-Out Rail" : "Raid F2P Daily Decision Engine",
            url: isHud ? _baseUrl + "?hud=1" : _baseUrl,
            baseUrl: _baseUrl,
            webViewDataDir: Path.Combine(_dataDir, "WebView2"),
            icon: _appIcon!,
            isHud: isHud,
            topMost: isHud ? _prefs.HudTopMost : _prefs.MainTopMost,
            onOpenHudRequested: ShowHudWindow,
            onExternalUrl: OpenExternalUrl,
            onWebViewFallback: () =>
            {
                OpenExternalUrl(isHud ? _baseUrl + "?hud=1" : _baseUrl);
                ShowBalloon("Opened in Web Browser", "Microsoft WebView2 Runtime was not detected, so the dashboard opened in your browser. Use the tray icon anytime.");
            });

        if (isHud)
        {
            form.MinimumSize = new Size(340, 520);
            form.Size = new Size(Math.Clamp(_prefs.HudWidth, 340, 620), Math.Clamp(_prefs.HudHeight, 520, 1400));
            if (_prefs.HudX.HasValue && _prefs.HudY.HasValue && IsPointOnAnyScreen(_prefs.HudX.Value, _prefs.HudY.Value))
            {
                form.StartPosition = FormStartPosition.Manual;
                form.Location = new Point(_prefs.HudX.Value, _prefs.HudY.Value);
            }
            else
            {
                var wa = Screen.PrimaryScreen?.WorkingArea ?? new Rectangle(0, 0, 1920, 1080);
                form.StartPosition = FormStartPosition.Manual;
                form.Location = new Point(Math.Max(0, wa.Right - form.Width - 12), wa.Top + 12);
            }
        }
        else
        {
            form.MinimumSize = new Size(920, 620);
            form.Size = new Size(Math.Clamp(_prefs.MainWidth, 960, 2400), Math.Clamp(_prefs.MainHeight, 640, 1600));
            if (_prefs.MainX.HasValue && _prefs.MainY.HasValue && IsPointOnAnyScreen(_prefs.MainX.Value, _prefs.MainY.Value))
            {
                form.StartPosition = FormStartPosition.Manual;
                form.Location = new Point(_prefs.MainX.Value, _prefs.MainY.Value);
            }
            else
            {
                form.StartPosition = FormStartPosition.CenterScreen;
            }
            if (_prefs.MainMaximized) form.WindowState = FormWindowState.Maximized;
        }

        form.FormClosing += (_, e) =>
        {
            SaveWindowBounds(form, isHud);
            if (!_quitting && !isHud && e.CloseReason == CloseReason.UserClosing)
            {
                e.Cancel = true;
                form.Hide();
                if (!_prefs.TrayHintShown)
                {
                    _prefs.TrayHintShown = true;
                    SavePrefs();
                    ShowBalloon("Running in System Tray", "Raid F2P Decision Engine is still live-syncing in the background. Double-click the tray icon to reopen or right-click to quit.");
                }
            }
        };

        form.ResizeEnd += (_, _) =>
        {
            SaveWindowBounds(form, isHud);
            if (isHud && _prefs.HudDockedToRaid)
                SnapRaidAndHudSideBySide();
        };
        return form;
    }

    public static void ShowMainWindow()
    {
        InvokeOnUi(() =>
        {
            if (_mainForm == null || _mainForm.IsDisposed)
                _mainForm = CreateBrowserForm(isHud: false);
            if (!_mainForm.Visible) _mainForm.Show();
            if (_mainForm.WindowState == FormWindowState.Minimized)
                _mainForm.WindowState = _prefs.MainMaximized ? FormWindowState.Maximized : FormWindowState.Normal;
            _mainForm.TopMost = _prefs.MainTopMost;
            _mainForm.Activate();
            _mainForm.BringToFront();
        });
    }

    public static void ShowHudWindow()
    {
        InvokeOnUi(() =>
        {
            if (_hudForm == null || _hudForm.IsDisposed)
                _hudForm = CreateBrowserForm(isHud: true);
            if (!_hudForm.Visible) _hudForm.Show();
            if (_hudForm.WindowState == FormWindowState.Minimized)
                _hudForm.WindowState = FormWindowState.Normal;
            _hudForm.TopMost = _prefs.HudTopMost;
            _hudForm.Activate();
            _hudForm.BringToFront();
        });
    }

    public static void SetTopMost(string target, bool enabled)
    {
        InvokeOnUi(() =>
        {
            bool isHud = string.Equals(target, "hud", StringComparison.OrdinalIgnoreCase);
            if (isHud)
            {
                _prefs.HudTopMost = enabled;
                if (_hudForm != null && !_hudForm.IsDisposed) _hudForm.TopMost = enabled;
                if (_miHudTopMost != null) _miHudTopMost.Checked = enabled;
            }
            else
            {
                _prefs.MainTopMost = enabled;
                if (_mainForm != null && !_mainForm.IsDisposed) _mainForm.TopMost = enabled;
                if (_miMainTopMost != null) _miMainTopMost.Checked = enabled;
            }
            SavePrefs();
        });
    }

    public static (bool Ok, string Message) SetDockWithRaid(bool enabled)
    {
        bool ok = true;
        string msg = enabled ? "Docked Pop-Out Rail cleanly beside Raid!" : "Undocked Pop-Out Rail from Raid.";
        InvokeOnUi(() =>
        {
            _prefs.HudDockedToRaid = enabled;
            if (_miHudDockRaid != null) _miHudDockRaid.Checked = enabled;
            SavePrefs();
            if (enabled)
            {
                if (_hudForm == null || _hudForm.IsDisposed) _hudForm = CreateBrowserForm(isHud: true);
                if (!_hudForm.Visible) _hudForm.Show();
                (ok, msg) = SnapRaidAndHudSideBySide();
            }
        });
        return (ok, msg);
    }

    private static (bool Ok, string Message) SnapRaidAndHudSideBySide()
    {
        try
        {
            var raidProc = Process.GetProcessesByName("Raid").FirstOrDefault();
            if (raidProc == null || raidProc.MainWindowHandle == IntPtr.Zero)
                return (false, "Raid window not found — launch Raid first, then click Dock w/ Raid.");

            IntPtr raidHwnd = raidProc.MainWindowHandle;
            var screen = Screen.FromHandle(raidHwnd);
            var wa = screen.WorkingArea;
            int railW = Math.Clamp(_hudForm != null && !_hudForm.IsDisposed ? _hudForm.Width : _prefs.HudWidth, 350, Math.Min(560, wa.Width / 3));
            int raidW = Math.Max(800, wa.Width - railW);

            // Un-maximize Raid if fullscreen/maximized so SetWindowPos places it cleanly on the left
            ShowWindow(raidHwnd, SW_RESTORE);
            // Small invisible Windows 10/11 drop-shadow compensation (-7px left/right border) keeps zero gap
            SetWindowPos(raidHwnd, IntPtr.Zero, wa.Left - 7, wa.Top, raidW + 14, wa.Height + 7, SWP_NOZORDER | SWP_NOACTIVATE);

            if (_hudForm != null && !_hudForm.IsDisposed)
            {
                _hudForm.WindowState = FormWindowState.Normal;
                _hudForm.Bounds = new Rectangle(wa.Left + raidW, wa.Top, railW, wa.Height);
                SaveWindowBounds(_hudForm, isHud: true);
            }
            return (true, $"Snapped Raid ({raidW}×{wa.Height}) + Pop-Out Rail ({railW}×{wa.Height}) flush side-by-side!");
        }
        catch (Exception ex)
        {
            return (false, $"Could not dock beside Raid: {ex.Message}");
        }
    }

    public static void UpdateSyncTooltip(string summary)
    {
        InvokeOnUi(() =>
        {
            if (_trayIcon == null) return;
            string clean = string.IsNullOrWhiteSpace(summary) ? "Raid F2P Decision Engine" : $"Raid F2P • {summary}";
            if (clean.Length > 60) clean = clean[..57] + "...";
            try { _trayIcon.Text = clean; } catch { }
        });
    }

    public static bool IsStartWithWindowsEnabled()
    {
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunRegKey, false);
            return key?.GetValue(RunValueName) is string s && !string.IsNullOrWhiteSpace(s);
        }
        catch { return false; }
    }

    public static void SetStartWithWindows(bool enabled)
    {
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunRegKey, true)
                ?? Registry.CurrentUser.CreateSubKey(RunRegKey, true);
            if (enabled)
            {
                string exePath = Environment.ProcessPath ?? Process.GetCurrentProcess().MainModule?.FileName ?? "";
                if (!string.IsNullOrEmpty(exePath))
                    key.SetValue(RunValueName, $"\"{exePath}\" --minimized");
            }
            else
            {
                key.DeleteValue(RunValueName, throwOnMissingValue: false);
            }
        }
        catch { }

        InvokeOnUi(() =>
        {
            if (_miStartWithWin != null) _miStartWithWin.Checked = IsStartWithWindowsEnabled();
        });
    }

    public static void QuitApplication()
    {
        InvokeOnUi(() =>
        {
            if (_quitting) return;
            _quitting = true;
            if (_mainForm != null && !_mainForm.IsDisposed)
            {
                SaveWindowBounds(_mainForm, false);
                _mainForm.Close();
            }
            if (_hudForm != null && !_hudForm.IsDisposed)
            {
                SaveWindowBounds(_hudForm, true);
                _hudForm.Close();
            }
            if (_trayIcon != null)
            {
                _trayIcon.Visible = false;
                _trayIcon.Dispose();
                _trayIcon = null;
            }
            try { _onQuit?.Invoke(); } catch { }
            _appContext?.ExitThread();
        });
    }

    private static void ShowBalloon(string title, string text)
    {
        InvokeOnUi(() =>
        {
            if (_trayIcon == null) return;
            try
            {
                _trayIcon.BalloonTipTitle = title;
                _trayIcon.BalloonTipText = text;
                _trayIcon.BalloonTipIcon = ToolTipIcon.Info;
                _trayIcon.ShowBalloonTip(3500);
            }
            catch { }
        });
    }

    private static void InvokeOnUi(Action action)
    {
        var anchor = (_mainForm != null && !_mainForm.IsDisposed && _mainForm.IsHandleCreated)
            ? (Control)_mainForm
            : (_hudForm != null && !_hudForm.IsDisposed && _hudForm.IsHandleCreated ? _hudForm : null);
        if (anchor != null && anchor.InvokeRequired)
        {
            try { anchor.BeginInvoke(action); } catch { }
        }
        else
        {
            try { action(); } catch { }
        }
    }

    private static void OpenExternalUrl(string url)
    {
        try { Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true }); } catch { }
    }

    private static bool IsPointOnAnyScreen(int x, int y)
    {
        foreach (var scr in Screen.AllScreens)
        {
            if (scr.WorkingArea.Contains(x + 40, y + 40)) return true;
        }
        return false;
    }

    private static void SaveWindowBounds(Form form, bool isHud)
    {
        try
        {
            if (isHud)
            {
                if (form.WindowState == FormWindowState.Normal)
                {
                    _prefs.HudWidth = form.Width;
                    _prefs.HudHeight = form.Height;
                    _prefs.HudX = form.Location.X;
                    _prefs.HudY = form.Location.Y;
                }
            }
            else
            {
                _prefs.MainMaximized = form.WindowState == FormWindowState.Maximized;
                var b = form.WindowState == FormWindowState.Normal ? form.Bounds : form.RestoreBounds;
                if (b.Width >= 800 && b.Height >= 500)
                {
                    _prefs.MainWidth = b.Width;
                    _prefs.MainHeight = b.Height;
                    _prefs.MainX = b.X;
                    _prefs.MainY = b.Y;
                }
            }
            SavePrefs();
        }
        catch { }
    }

    private static void LoadPrefs()
    {
        try
        {
            if (File.Exists(_prefsPath))
            {
                var loaded = JsonConvert.DeserializeObject<DesktopPrefs>(File.ReadAllText(_prefsPath, Encoding.UTF8));
                if (loaded != null) _prefs = loaded;
            }
        }
        catch { _prefs = new DesktopPrefs(); }
    }

    private static void SavePrefs()
    {
        try
        {
            File.WriteAllText(_prefsPath, JsonConvert.SerializeObject(_prefs, Formatting.Indented), Encoding.UTF8);
        }
        catch { }
    }

    internal static void ApplyDarkTitleBar(IntPtr handle)
    {
        try
        {
            int useDark = 1;
            if (DwmSetWindowAttribute(handle, DWMWA_USE_IMMERSIVE_DARK_MODE, ref useDark, sizeof(int)) != 0)
                DwmSetWindowAttribute(handle, DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1, ref useDark, sizeof(int));
        }
        catch { }
    }
}

internal sealed class DesktopBrowserForm : Form
{
    private readonly WebView2 _webView;
    private readonly string _url;
    private readonly string _baseUrl;
    private readonly string _webViewDataDir;
    private readonly Action _onOpenHudRequested;
    private readonly Action<string> _onExternalUrl;
    private readonly Action _onWebViewFallback;
    private bool _initialized;

    public DesktopBrowserForm(
        string title,
        string url,
        string baseUrl,
        string webViewDataDir,
        Icon icon,
        bool isHud,
        bool topMost,
        Action onOpenHudRequested,
        Action<string> onExternalUrl,
        Action onWebViewFallback)
    {
        _url = url;
        _baseUrl = baseUrl;
        _webViewDataDir = webViewDataDir;
        _onOpenHudRequested = onOpenHudRequested;
        _onExternalUrl = onExternalUrl;
        _onWebViewFallback = onWebViewFallback;

        Text = title;
        Icon = icon;
        TopMost = topMost;
        BackColor = Color.FromArgb(11, 12, 14);
        ShowInTaskbar = true;
        if (isHud) FormBorderStyle = FormBorderStyle.Sizable;

        _webView = new WebView2
        {
            Dock = DockStyle.Fill,
            DefaultBackgroundColor = Color.FromArgb(11, 12, 14),
        };
        Controls.Add(_webView);

        HandleCreated += (_, _) => DesktopShell.ApplyDarkTitleBar(Handle);
        Shown += async (_, _) => await InitWebViewAsync();
    }

    private async Task InitWebViewAsync()
    {
        if (_initialized) return;
        _initialized = true;
        try
        {
            Directory.CreateDirectory(_webViewDataDir);
            var env = await CoreWebView2Environment.CreateAsync(null, _webViewDataDir);
            await _webView.EnsureCoreWebView2Async(env);
            _webView.CoreWebView2.Settings.IsStatusBarEnabled = false;
            _webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
            _webView.CoreWebView2.Settings.AreDevToolsEnabled = true;
            _webView.CoreWebView2.Settings.IsZoomControlEnabled = true;

            _webView.CoreWebView2.NewWindowRequested += (_, args) =>
            {
                args.Handled = true;
                string uri = args.Uri ?? "";
                if (uri.StartsWith(_baseUrl, StringComparison.OrdinalIgnoreCase) && uri.Contains("hud=1", StringComparison.OrdinalIgnoreCase))
                {
                    _onOpenHudRequested();
                }
                else if (!string.IsNullOrWhiteSpace(uri))
                {
                    _onExternalUrl(uri);
                }
            };

            _webView.Source = new Uri(_url);
        }
        catch
        {
            Hide();
            _onWebViewFallback();
        }
    }
}
#endif
