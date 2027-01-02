using System.Diagnostics;
using System.Runtime.InteropServices;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Raid.F2P.LiveSync;

namespace Raid.F2P.DecisionEngine;

/// <summary>
/// Strictly gear-only, zero-injection, zero-memory-write Windows UI Auto-Equipper.
/// Uses standard Win32 SendInput mouse clicks strictly inside the Raid window combined with
/// read-only memory verification (checking HeroArtifactData) and an instant ESC / mouse-move kill switch.
/// NEVER touches combat, auto-battle, arena battles, or game memory writes.
/// </summary>
public sealed class GearAutoEquipper
{
    public sealed class NormPoint
    {
        public double X { get; set; }
        public double Y { get; set; }
    }

    public sealed class CalibrationProfile
    {
        public bool CalibratedByUser { get; set; } = false;
        // Core 6 artifact slots (left column: Weapon/Helmet/Shield; right column: Gloves/Chest/Boots)
        public NormPoint Weapon { get; set; } = new() { X = 0.056, Y = 0.255 };
        public NormPoint Helmet { get; set; } = new() { X = 0.056, Y = 0.385 };
        public NormPoint Shield { get; set; } = new() { X = 0.056, Y = 0.515 };
        public NormPoint Gloves { get; set; } = new() { X = 0.448, Y = 0.255 };
        public NormPoint Chest { get; set; } = new() { X = 0.448, Y = 0.385 };
        public NormPoint Boots { get; set; } = new() { X = 0.448, Y = 0.515 };
        // 3 Accessory slots (bottom row: Ring, Amulet, Banner)
        public NormPoint Ring { get; set; } = new() { X = 0.145, Y = 0.775 };
        public NormPoint Amulet { get; set; } = new() { X = 0.252, Y = 0.775 };
        public NormPoint Banner { get; set; } = new() { X = 0.358, Y = 0.775 };
        // Artifact inventory grid (right panel) & action buttons
        public NormPoint GridTopLeft { get; set; } = new() { X = 0.545, Y = 0.295 };
        public NormPoint GridBottomRight { get; set; } = new() { X = 0.875, Y = 0.790 };
        public int GridCols { get; set; } = 4;
        public int GridRows { get; set; } = 4;
        public NormPoint EquipButton { get; set; } = new() { X = 0.840, Y = 0.905 };
        public NormPoint SwapConfirmButton { get; set; } = new() { X = 0.565, Y = 0.635 };
        public NormPoint FilterButton { get; set; } = new() { X = 0.885, Y = 0.165 };
        public NormPoint HideEquippedCheckbox { get; set; } = new() { X = 0.555, Y = 0.855 };

        public NormPoint GetSlotPoint(int slotId) => slotId switch
        {
            5 => Weapon,
            1 => Helmet,
            6 => Shield,
            3 => Gloves,
            2 => Chest,
            4 => Boots,
            7 => Ring,
            8 => Amulet,
            9 => Banner,
            _ => Weapon
        };
    }

    public sealed class EquipPieceTarget
    {
        public int Slot { get; set; }
        public int ArtifactId { get; set; }
        public string SlotLabel { get; set; } = "";
        public string SetName { get; set; } = "";
        public int Rank { get; set; }
        public int Level { get; set; }
        public bool CurrentlyEquippedOnOther { get; set; }
    }

    public sealed class AutoEquipRequest
    {
        public int HeroId { get; set; }
        public string HeroName { get; set; } = "";
        public bool FreeGearRemovalConfirmed { get; set; } = true;
        public List<EquipPieceTarget> Pieces { get; set; } = new();
    }

    public sealed class AutoEquipStatus
    {
        public bool Running { get; set; }
        public bool Aborted { get; set; }
        public string Phase { get; set; } = "idle"; // idle | running | completed | aborted | error
        public string Message { get; set; } = "Ready";
        public string HeroName { get; set; } = "";
        public int CompletedSlots { get; set; }
        public int TotalSlots { get; set; }
        public List<string> Log { get; set; } = new();
    }

    private readonly string _calPath;
    private readonly Func<LiveRaidSnapshot?> _readSnapshotReadOnly;
    private readonly object _lock = new();
    private CancellationTokenSource? _cts;
    private CalibrationProfile _calibration;
    private AutoEquipStatus _status = new();

    public GearAutoEquipper(string dataDir, Func<LiveRaidSnapshot?> readSnapshotReadOnly)
    {
        _calPath = Path.Combine(dataDir, "gear_equip_calibration.json");
        _readSnapshotReadOnly = readSnapshotReadOnly;
        _calibration = LoadCalibration();
    }

    public CalibrationProfile GetCalibration()
    {
        lock (_lock) return _calibration;
    }

    public CalibrationProfile SaveCalibration(CalibrationProfile profile)
    {
        lock (_lock)
        {
            _calibration = profile;
            File.WriteAllText(_calPath, JsonConvert.SerializeObject(_calibration, Formatting.Indented));
            return _calibration;
        }
    }

    public CalibrationProfile ResetCalibration()
    {
        return SaveCalibration(new CalibrationProfile());
    }

    private CalibrationProfile LoadCalibration()
    {
        try
        {
            if (File.Exists(_calPath))
            {
                var loaded = JsonConvert.DeserializeObject<CalibrationProfile>(File.ReadAllText(_calPath));
                if (loaded != null) return loaded;
            }
        }
        catch { }
        return new CalibrationProfile();
    }

    public AutoEquipStatus GetStatus()
    {
        lock (_lock)
        {
            return new AutoEquipStatus
            {
                Running = _status.Running,
                Aborted = _status.Aborted,
                Phase = _status.Phase,
                Message = _status.Message,
                HeroName = _status.HeroName,
                CompletedSlots = _status.CompletedSlots,
                TotalSlots = _status.TotalSlots,
                Log = new List<string>(_status.Log)
            };
        }
    }

    public void RequestAbort(string reason = "Stopped by user")
    {
        lock (_lock)
        {
            _cts?.Cancel();
            if (_status.Running)
            {
                _status.Aborted = true;
                _status.Phase = "aborted";
                _status.Message = reason;
                _status.Log.Add($"[STOP] {reason}");
            }
        }
    }

    private void LogLine(string msg)
    {
        lock (_lock)
        {
            _status.Message = msg;
            _status.Log.Add($"[{DateTime.Now:HH:mm:ss}] {msg}");
            if (_status.Log.Count > 60) _status.Log.RemoveAt(0);
        }
    }

#if WINDOWS_DESKTOP
    [StructLayout(LayoutKind.Sequential)]
    private struct POINT { public int X; public int Y; }

    [StructLayout(LayoutKind.Sequential)]
    private struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

    [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr hWnd, out RECT lpRect);
    [DllImport("user32.dll")] private static extern bool ClientToScreen(IntPtr hWnd, ref POINT lpPoint);
    [DllImport("user32.dll")] private static extern bool GetCursorPos(out POINT lpPoint);
    [DllImport("user32.dll")] private static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int vKey);
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] private static extern void mouse_event(uint dwFlags, int dx, int dy, int dwData, UIntPtr dwExtraInfo);

    private const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
    private const uint MOUSEEVENTF_LEFTUP = 0x0004;
    private const uint MOUSEEVENTF_WHEEL = 0x0800;
    private const int VK_ESCAPE = 0x1B;

    private static bool TryGetRaidClientRect(out IntPtr hwnd, out int left, out int top, out int width, out int height)
    {
        hwnd = IntPtr.Zero; left = top = width = height = 0;
        var proc = Process.GetProcessesByName("Raid").FirstOrDefault();
        if (proc == null || proc.MainWindowHandle == IntPtr.Zero) return false;
        hwnd = proc.MainWindowHandle;
        if (!GetClientRect(hwnd, out RECT rc)) return false;
        var pt = new POINT { X = 0, Y = 0 };
        if (!ClientToScreen(hwnd, ref pt)) return false;
        left = pt.X;
        top = pt.Y;
        width = rc.Right - rc.Left;
        height = rc.Bottom - rc.Top;
        return width > 200 && height > 200;
    }

    public async Task<(bool Ok, string Message, CalibrationProfile? Profile)> CaptureAnchorPointAsync(string anchorKey, int delaySeconds = 3)
    {
        if (!TryGetRaidClientRect(out _, out int left, out int top, out int width, out int height))
            return (false, "Raid window not found. Open Raid: Shadow Legends first.", null);

        await Task.Delay(Math.Clamp(delaySeconds, 1, 5) * 1000);
        if (!GetCursorPos(out POINT cur))
            return (false, "Could not read mouse position.", null);

        double nx = Math.Round((cur.X - left) / (double)width, 4);
        double ny = Math.Round((cur.Y - top) / (double)height, 4);
        if (nx < 0 || nx > 1 || ny < 0 || ny > 1)
            return (false, "Cursor was outside the Raid game window during capture — try again while hovering over the Raid button.", null);

        CalibrationProfile cal;
        lock (_lock)
        {
            cal = _calibration;
            var pt = new NormPoint { X = nx, Y = ny };
            switch (anchorKey.ToLowerInvariant())
            {
                case "weapon": cal.Weapon = pt; break;
                case "helmet": cal.Helmet = pt; break;
                case "shield": cal.Shield = pt; break;
                case "gloves": cal.Gloves = pt; break;
                case "chest": cal.Chest = pt; break;
                case "boots": cal.Boots = pt; break;
                case "ring": cal.Ring = pt; break;
                case "amulet": cal.Amulet = pt; break;
                case "banner": cal.Banner = pt; break;
                case "grid_tl": cal.GridTopLeft = pt; break;
                case "grid_br": cal.GridBottomRight = pt; break;
                case "equip": cal.EquipButton = pt; break;
                case "swap_confirm": cal.SwapConfirmButton = pt; break;
                case "filter": cal.FilterButton = pt; break;
                case "hide_equipped": cal.HideEquippedCheckbox = pt; break;
                default: return (false, $"Unknown calibration anchor '{anchorKey}'.", null);
            }
            // Auto-interpolate middle rows cleanly when top & bottom of column are set
            if (anchorKey.Equals("weapon", StringComparison.OrdinalIgnoreCase) || anchorKey.Equals("shield", StringComparison.OrdinalIgnoreCase))
                cal.Helmet = new NormPoint { X = Math.Round((cal.Weapon.X + cal.Shield.X) / 2.0, 4), Y = Math.Round((cal.Weapon.Y + cal.Shield.Y) / 2.0, 4) };
            if (anchorKey.Equals("gloves", StringComparison.OrdinalIgnoreCase) || anchorKey.Equals("boots", StringComparison.OrdinalIgnoreCase))
                cal.Chest = new NormPoint { X = Math.Round((cal.Gloves.X + cal.Boots.X) / 2.0, 4), Y = Math.Round((cal.Gloves.Y + cal.Boots.Y) / 2.0, 4) };
            if (anchorKey.Equals("ring", StringComparison.OrdinalIgnoreCase) || anchorKey.Equals("banner", StringComparison.OrdinalIgnoreCase))
                cal.Amulet = new NormPoint { X = Math.Round((cal.Ring.X + cal.Banner.X) / 2.0, 4), Y = Math.Round((cal.Ring.Y + cal.Banner.Y) / 2.0, 4) };
            cal.CalibratedByUser = true;
            SaveCalibration(cal);
        }
        return (true, $"Captured '{anchorKey}' at ({nx:F3}, {ny:F3}) inside Raid!", cal);
    }

    private static void CheckSafetyKillSwitch(int expectedX, int expectedY, CancellationToken ct)
    {
        if (ct.IsCancellationRequested)
            throw new OperationCanceledException("Stopped by user.");
        if ((GetAsyncKeyState(VK_ESCAPE) & 0x8000) != 0)
            throw new OperationCanceledException("ESC pressed — Auto-Equip aborted immediately!");
        if (expectedX >= 0 && expectedY >= 0 && GetCursorPos(out POINT cur))
        {
            if (Math.Abs(cur.X - expectedX) > 55 || Math.Abs(cur.Y - expectedY) > 55)
                throw new OperationCanceledException("Mouse moved manually — Auto-Equip aborted immediately!");
        }
    }

    private static async Task SafeDelayAsync(int ms, int expX, int expY, CancellationToken ct)
    {
        int elapsed = 0;
        while (elapsed < ms)
        {
            CheckSafetyKillSwitch(expX, expY, ct);
            int step = Math.Min(25, ms - elapsed);
            await Task.Delay(step, ct);
            elapsed += step;
        }
    }

    private static async Task<(int X, int Y)> SafeClickNormAsync(NormPoint np, int left, int top, int width, int height, int prevX, int prevY, CancellationToken ct, int postDelayMs = 240)
    {
        CheckSafetyKillSwitch(prevX, prevY, ct);
        int tx = left + (int)Math.Round(np.X * width);
        int ty = top + (int)Math.Round(np.Y * height);
        SetCursorPos(tx, ty);
        await SafeDelayAsync(75, tx, ty, ct);
        mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, UIntPtr.Zero);
        await Task.Delay(35, ct);
        mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, UIntPtr.Zero);
        await SafeDelayAsync(postDelayMs, tx, ty, ct);
        return (tx, ty);
    }

    private static async Task SafeScrollGridAsync(NormPoint center, int left, int top, int width, int height, int clicks, int prevX, int prevY, CancellationToken ct)
    {
        CheckSafetyKillSwitch(prevX, prevY, ct);
        int tx = left + (int)Math.Round(center.X * width);
        int ty = top + (int)Math.Round(center.Y * height);
        SetCursorPos(tx, ty);
        await SafeDelayAsync(60, tx, ty, ct);
        for (int i = 0; i < Math.Abs(clicks); i++)
        {
            mouse_event(MOUSEEVENTF_WHEEL, 0, 0, clicks > 0 ? 120 : -120, UIntPtr.Zero);
            await SafeDelayAsync(75, tx, ty, ct);
        }
        await SafeDelayAsync(260, tx, ty, ct);
    }

    public (bool Ok, string Message) StartAutoEquip(AutoEquipRequest req)
    {
        if (req == null || req.HeroId <= 0 || req.Pieces.Count == 0)
            return (false, "No champion or artifact list provided.");
        if (!req.FreeGearRemovalConfirmed)
            return (false, "Please confirm Free Gear Removal (0 Silver) before starting Auto-Equip.");
        if (!TryGetRaidClientRect(out _, out _, out _, out _, out _))
            return (false, "Raid: Shadow Legends window not found. Open Raid on the champion's Artifacts screen first.");

        lock (_lock)
        {
            if (_status.Running)
                return (false, "Auto-Equip is already running.");
            _cts = new CancellationTokenSource();
            _status = new AutoEquipStatus
            {
                Running = true,
                Aborted = false,
                Phase = "running",
                HeroName = req.HeroName,
                CompletedSlots = 0,
                TotalSlots = req.Pieces.Count,
                Message = $"Starting Auto-Equip for {req.HeroName}... (Press ESC or move mouse to stop anytime)"
            };
        }

        var token = _cts.Token;
        _ = Task.Run(() => RunAutoEquipWorkerAsync(req, token), token);
        return (true, $"Auto-Equip started for {req.HeroName} ({req.Pieces.Count} slots). Hands off mouse — press ESC anytime to stop!");
    }

    private async Task RunAutoEquipWorkerAsync(AutoEquipRequest req, CancellationToken ct)
    {
        try
        {
            if (!TryGetRaidClientRect(out IntPtr hwnd, out int left, out int top, out int width, out int height))
                throw new InvalidOperationException("Raid window lost.");

            var cal = GetCalibration();
            SetForegroundWindow(hwnd);
            LogLine($"Focused Raid window ({width}x{height}). Starting in 1.5s — hands off mouse (ESC = Instant Stop)!");
            await SafeDelayAsync(1500, -1, -1, ct);

            int lastX = -1, lastY = -1;
            int equippedCount = 0;

            foreach (var piece in req.Pieces)
            {
                CheckSafetyKillSwitch(lastX, lastY, ct);

                // Read-only memory check: skip if target artifact is ALREADY equipped on this hero!
                var snapBefore = _readSnapshotReadOnly();
                var heroBefore = snapBefore?.Heroes.FirstOrDefault(h => h.Id == req.HeroId);
                if (heroBefore != null && heroBefore.EquippedArtifactIds.Contains(piece.ArtifactId))
                {
                    equippedCount++;
                    lock (_lock) _status.CompletedSlots = equippedCount;
                    LogLine($"✓ {piece.SlotLabel}: Artifact #{piece.ArtifactId} ({piece.SetName}) already equipped — skipped!");
                    continue;
                }

                LogLine($"→ Opening {piece.SlotLabel} for {piece.SetName} ({piece.Rank}★ +{piece.Level}, ID #{piece.ArtifactId})...");
                (lastX, lastY) = await SafeClickNormAsync(cal.GetSlotPoint(piece.Slot), left, top, width, height, lastX, lastY, ct, 360);

                // Scan up to 3 grid pages of the slot's sorted inventory, verifying exact ArtifactId via live read-only memory!
                bool matched = false;
                var seenIds = new HashSet<int>();
                int cols = Math.Max(1, cal.GridCols);
                int rows = Math.Max(1, cal.GridRows);
                var gridCenter = new NormPoint
                {
                    X = (cal.GridTopLeft.X + cal.GridBottomRight.X) / 2.0,
                    Y = (cal.GridTopLeft.Y + cal.GridBottomRight.Y) / 2.0
                };

                for (int page = 0; page < 3 && !matched; page++)
                {
                    if (page > 0)
                    {
                        LogLine($"  Scrolling {piece.SlotLabel} grid (page {page + 1}/3)...");
                        await SafeScrollGridAsync(gridCenter, left, top, width, height, -6, lastX, lastY, ct);
                        lastX = left + (int)Math.Round(gridCenter.X * width);
                        lastY = top + (int)Math.Round(gridCenter.Y * height);
                    }

                    for (int r = 0; r < rows && !matched; r++)
                    {
                        for (int c = 0; c < cols && !matched; c++)
                        {
                            double gx = cols > 1 ? cal.GridTopLeft.X + (cal.GridBottomRight.X - cal.GridTopLeft.X) * (c / (double)(cols - 1)) : cal.GridTopLeft.X;
                            double gy = rows > 1 ? cal.GridTopLeft.Y + (cal.GridBottomRight.Y - cal.GridTopLeft.Y) * (r / (double)(rows - 1)) : cal.GridTopLeft.Y;
                            (lastX, lastY) = await SafeClickNormAsync(new NormPoint { X = gx, Y = gy }, left, top, width, height, lastX, lastY, ct, 180);
                            (lastX, lastY) = await SafeClickNormAsync(cal.EquipButton, left, top, width, height, lastX, lastY, ct, 220);

                            // If piece was worn by another champion, confirm the swap popup
                            if (piece.CurrentlyEquippedOnOther)
                                (lastX, lastY) = await SafeClickNormAsync(cal.SwapConfirmButton, left, top, width, height, lastX, lastY, ct, 220);

                            var snapCheck = _readSnapshotReadOnly();
                            var heroCheck = snapCheck?.Heroes.FirstOrDefault(h => h.Id == req.HeroId);
                            if (heroCheck != null && heroCheck.EquippedArtifactIds.Contains(piece.ArtifactId))
                            {
                                matched = true;
                                equippedCount++;
                                lock (_lock) _status.CompletedSlots = equippedCount;
                                LogLine($"✓ Verified {piece.SlotLabel}: Artifact #{piece.ArtifactId} ({piece.SetName}) equipped on {req.HeroName}!");
                                break;
                            }
                            if (heroCheck != null)
                            {
                                int newlyEquipped = heroCheck.EquippedArtifactIds.FirstOrDefault(aid => !seenIds.Contains(aid));
                                if (newlyEquipped > 0) seenIds.Add(newlyEquipped);
                            }
                        }
                    }
                }

                if (!matched)
                {
                    LogLine($"⚠ Could not locate Artifact #{piece.ArtifactId} in top 3 grid pages of {piece.SlotLabel} — make sure 'Hide Equipped' is unchecked & sorted by Rank/Level, or calibrate Grid corners.");
                }
            }

            lock (_lock)
            {
                _status.Running = false;
                _status.Phase = "completed";
                _status.CompletedSlots = equippedCount;
                _status.Message = $"Finished {req.HeroName}: verified {equippedCount}/{req.Pieces.Count} pieces equipped!";
            }
        }
        catch (OperationCanceledException ex)
        {
            lock (_lock)
            {
                _status.Running = false;
                _status.Aborted = true;
                _status.Phase = "aborted";
                _status.Message = ex.Message;
                _status.Log.Add($"[ABORTED] {ex.Message}");
            }
        }
        catch (Exception ex)
        {
            lock (_lock)
            {
                _status.Running = false;
                _status.Phase = "error";
                _status.Message = $"Auto-Equip error: {ex.Message}";
                _status.Log.Add($"[ERROR] {ex.Message}");
            }
        }
    }
#else
    public Task<(bool Ok, string Message, CalibrationProfile? Profile)> CaptureAnchorPointAsync(string anchorKey, int delaySeconds = 3)
        => Task.FromResult<(bool, string, CalibrationProfile?)>((false, "Auto-Equip calibration requires the Windows Desktop app.", null));

    public (bool Ok, string Message) StartAutoEquip(AutoEquipRequest req)
        => (false, "Auto-Equip requires the Windows Desktop app.");
#endif
}
