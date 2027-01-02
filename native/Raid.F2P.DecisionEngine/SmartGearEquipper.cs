using System.Diagnostics;
using System.Runtime.InteropServices;
using Raid.F2P.LiveSync;

namespace Raid.F2P.DecisionEngine;

/// <summary>
/// Smart Filter-Driven, Zero-Injection, Zero-Memory-Write Windows Gear Auto-Equipper.
/// Uses Raid's own Filter panel (Slot + Storage/Equipped + Rank + Rarity + Level Range + Primary Stat + Hide Set Filters)
/// measured directly from Raid 12.x's Unity CanvasScaler layout (supports both Fullscreen 16:9 AND Docked-Beside-Rail!).
/// Verified strictly via live read-only memory (HeroArtifactData) with an instant ESC / Mouse-Move kill switch.
/// Strictly gear-only: zero combat, zero auto-battle, zero memory writes, zero DLL injection.
/// </summary>
public sealed class SmartGearEquipper
{
    public sealed class EquipTargetPiece
    {
        public int Slot { get; set; } // 5=Weapon, 1=Helmet, 6=Shield, 3=Gloves, 2=Chest, 4=Boots, 7=Ring, 8=Amulet, 9=Banner
        public int ArtifactId { get; set; }
        public string SlotLabel { get; set; } = "";
        public string SetName { get; set; } = "";
        public int Rank { get; set; } // 1..6
        public int Rarity { get; set; } // 1..6 (3=Rare, 4=Epic, 5=Legendary, 6=Mythical)
        public int Level { get; set; } // 0..16
        public int PrimaryStat { get; set; } // 1=HP,2=ATK,3=DEF,4=SPD,5=RES,6=ACC,7=CR,8=CDMG
        public bool PrimaryIsPct { get; set; }
        public bool EquippedOnOther { get; set; }
    }

    public sealed class SmartEquipRequest
    {
        public int HeroId { get; set; }
        public string HeroName { get; set; } = "";
        public List<EquipTargetPiece> Pieces { get; set; } = new();
    }

    public sealed class SmartEquipStatus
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

    private readonly Func<LiveRaidSnapshot?> _readSnapshotReadOnly;
    private readonly object _lock = new();
    private CancellationTokenSource? _cts;
    private SmartEquipStatus _status = new();

    public SmartGearEquipper(Func<LiveRaidSnapshot?> readSnapshotReadOnly)
    {
        _readSnapshotReadOnly = readSnapshotReadOnly;
    }

    public SmartEquipStatus GetStatus()
    {
        lock (_lock)
        {
            return new SmartEquipStatus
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
            if (_status.Log.Count > 80) _status.Log.RemoveAt(0);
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
        return width > 400 && height > 300;
    }

    // Unity CanvasScaler interpolation between Docked-Beside-Rail (aspect ~1.504) and Fullscreen 16:9 (aspect ~1.916)
    private static (double X, double Y) LerpPt(double aspect, double dockX, double dockY, double fullX, double fullY)
    {
        double t = Math.Clamp((aspect - 1.504) / (1.916 - 1.504), 0.0, 1.0);
        return (dockX + (fullX - dockX) * t, dockY + (fullY - dockY) * t);
    }

    private static (double X, double Y) GetRightSlotPt(double aspect, int slotId) => slotId switch
    {
        5 => LerpPt(aspect, 0.795, 0.230, 0.810, 0.250), // Weapon
        1 => LerpPt(aspect, 0.875, 0.230, 0.880, 0.250), // Helmet
        6 => LerpPt(aspect, 0.955, 0.230, 0.950, 0.250), // Shield
        3 => LerpPt(aspect, 0.795, 0.340, 0.810, 0.390), // Gloves
        2 => LerpPt(aspect, 0.875, 0.340, 0.880, 0.390), // Chestplate
        4 => LerpPt(aspect, 0.955, 0.340, 0.950, 0.390), // Boots
        7 => LerpPt(aspect, 0.795, 0.480, 0.810, 0.550), // Ring
        8 => LerpPt(aspect, 0.875, 0.480, 0.880, 0.550), // Amulet
        9 => LerpPt(aspect, 0.955, 0.480, 0.950, 0.550), // Banner
        _ => LerpPt(aspect, 0.795, 0.230, 0.810, 0.250)
    };

    private static void CheckKillSwitch(int expX, int expY, CancellationToken ct)
    {
        if (ct.IsCancellationRequested)
            throw new OperationCanceledException("Stopped by user.");
        if ((GetAsyncKeyState(VK_ESCAPE) & 0x8000) != 0)
            throw new OperationCanceledException("ESC pressed — Smart Gear Equip aborted immediately!");
        if (expX >= 0 && expY >= 0 && GetCursorPos(out POINT cur))
        {
            if (Math.Abs(cur.X - expX) > 60 || Math.Abs(cur.Y - expY) > 60)
                throw new OperationCanceledException("Mouse moved manually — Smart Gear Equip aborted immediately!");
        }
    }

    private static async Task SafeDelayAsync(int ms, int expX, int expY, CancellationToken ct)
    {
        int elapsed = 0;
        while (elapsed < ms)
        {
            CheckKillSwitch(expX, expY, ct);
            int step = Math.Min(20, ms - elapsed);
            await Task.Delay(step, ct);
            elapsed += step;
        }
    }

    private static async Task<(int X, int Y)> ClickNormAsync((double X, double Y) pt, int left, int top, int width, int height, int prevX, int prevY, CancellationToken ct, int postMs = 190)
    {
        CheckKillSwitch(prevX, prevY, ct);
        int tx = left + (int)Math.Round(pt.X * width);
        int ty = top + (int)Math.Round(pt.Y * height);
        SetCursorPos(tx, ty);
        await SafeDelayAsync(55, tx, ty, ct);
        mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, UIntPtr.Zero);
        await Task.Delay(30, ct);
        mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, UIntPtr.Zero);
        await SafeDelayAsync(postMs, tx, ty, ct);
        return (tx, ty);
    }

    private static async Task<(int X, int Y)> ScrollAtAsync((double X, double Y) pt, int left, int top, int width, int height, int notches, int prevX, int prevY, CancellationToken ct)
    {
        CheckKillSwitch(prevX, prevY, ct);
        int tx = left + (int)Math.Round(pt.X * width);
        int ty = top + (int)Math.Round(pt.Y * height);
        SetCursorPos(tx, ty);
        await SafeDelayAsync(50, tx, ty, ct);
        for (int i = 0; i < Math.Abs(notches); i++)
        {
            mouse_event(MOUSEEVENTF_WHEEL, 0, 0, notches > 0 ? 120 : -120, UIntPtr.Zero);
            await SafeDelayAsync(35, tx, ty, ct);
        }
        await SafeDelayAsync(160, tx, ty, ct);
        return (tx, ty);
    }

    public (bool Ok, string Message) StartSmartEquip(SmartEquipRequest req)
    {
        if (req == null || req.HeroId <= 0 || req.Pieces.Count == 0)
            return (false, "No champion or target build provided.");
        if (!TryGetRaidClientRect(out _, out _, out _, out _, out _))
            return (false, "Raid window not found. Open the champion's Artifacts screen in Raid first.");

        lock (_lock)
        {
            if (_status.Running)
                return (false, "Smart Gear Equip is already running.");
            _cts = new CancellationTokenSource();
            _status = new SmartEquipStatus
            {
                Running = true,
                Aborted = false,
                Phase = "running",
                HeroName = req.HeroName,
                CompletedSlots = 0,
                TotalSlots = req.Pieces.Count,
                Message = $"Starting Smart Filter Equip for {req.HeroName}... (Press ESC or move mouse to stop anytime)"
            };
        }

        var token = _cts.Token;
        _ = Task.Run(() => RunSmartEquipWorkerAsync(req, token), token);
        return (true, $"Smart Gear Equip started for {req.HeroName} ({req.Pieces.Count} slots). Hands off mouse — ESC stops instantly!");
    }

    private async Task RunSmartEquipWorkerAsync(SmartEquipRequest req, CancellationToken ct)
    {
        try
        {
            if (!TryGetRaidClientRect(out IntPtr hwnd, out int left, out int top, out int width, out int height))
                throw new InvalidOperationException("Raid window lost.");

            double aspect = width / (double)height;
            SetForegroundWindow(hwnd);
            LogLine($"Focused Raid ({width}×{height}, aspect {aspect:F2}). Starting in 1.2s — hands off mouse (ESC = Instant Stop)!");
            await SafeDelayAsync(1200, -1, -1, ct);

            int lx = -1, ly = -1;
            int equippedCount = 0;

            // Anchor coordinates interpolated cleanly between Docked & Fullscreen layouts
            var filterBtn = LerpPt(aspect, 0.615, 0.125, 0.605, 0.135);
            var equipBtn = LerpPt(aspect, 0.195, 0.905, 0.195, 0.945);
            var swapConfirmBtn = (0.575, 0.635);
            var leftScrollPt = LerpPt(aspect, 0.105, 0.500, 0.105, 0.500);
            var storageChk = LerpPt(aspect, 0.088, 0.255, 0.090, 0.275);
            var equippedChk = LerpPt(aspect, 0.188, 0.255, 0.190, 0.275);
            var hideSetFiltersChk = LerpPt(aspect, 0.188, 0.895, 0.190, 0.925);
            var rankRarHeader = LerpPt(aspect, 0.105, 0.335, 0.105, 0.355);
            var rankRarOpenHeader = LerpPt(aspect, 0.105, 0.148, 0.105, 0.155);
            var lvlHeader = LerpPt(aspect, 0.105, 0.415, 0.105, 0.440);
            var primHeader = LerpPt(aspect, 0.055, 0.575, 0.055, 0.605);
            var primOpenHeader = LerpPt(aspect, 0.055, 0.228, 0.055, 0.240);

            // Rank & Rarity checkbox positions when Rank & Rarity accordion is expanded (verified from full_rank.png)
            (double X, double Y) RankPt(int rank) => rank switch
            {
                <= 2 => LerpPt(aspect, 0.088, 0.208, 0.090, 0.220),
                3 => LerpPt(aspect, 0.088, 0.265, 0.090, 0.280),
                4 => LerpPt(aspect, 0.088, 0.322, 0.090, 0.340),
                5 => LerpPt(aspect, 0.088, 0.382, 0.090, 0.405),
                _ => LerpPt(aspect, 0.088, 0.440, 0.090, 0.465)
            };
            (double X, double Y) RarityPt(int rar) => rar switch
            {
                <= 2 => LerpPt(aspect, 0.188, 0.208, 0.190, 0.220),
                3 => LerpPt(aspect, 0.188, 0.265, 0.190, 0.280),
                4 => LerpPt(aspect, 0.188, 0.322, 0.190, 0.340),
                5 => LerpPt(aspect, 0.188, 0.382, 0.190, 0.405),
                _ => LerpPt(aspect, 0.188, 0.440, 0.190, 0.465)
            };
            (double X, double Y) LevelBucketPt(int lvl) => lvl switch
            {
                <= 4 => LerpPt(aspect, 0.170, 0.468, 0.172, 0.495),
                <= 8 => LerpPt(aspect, 0.170, 0.525, 0.172, 0.555),
                <= 12 => LerpPt(aspect, 0.170, 0.578, 0.172, 0.610),
                _ => LerpPt(aspect, 0.170, 0.635, 0.172, 0.670)
            };
            (double X, double Y)? PrimaryStatPt(int statId, bool isPct) => (statId, isPct) switch
            {
                (1, false) => LerpPt(aspect, 0.088, 0.290, 0.090, 0.305), // HP
                (1, true)  => LerpPt(aspect, 0.088, 0.345, 0.090, 0.365), // HP%
                (2, false) => LerpPt(aspect, 0.088, 0.402, 0.090, 0.425), // ATK
                (2, true)  => LerpPt(aspect, 0.088, 0.460, 0.090, 0.485), // ATK%
                (3, false) => LerpPt(aspect, 0.088, 0.522, 0.090, 0.550), // DEF
                (3, true)  => LerpPt(aspect, 0.088, 0.582, 0.090, 0.615), // DEF%
                (4, _)     => LerpPt(aspect, 0.188, 0.290, 0.190, 0.305), // SPD
                (7, _)     => LerpPt(aspect, 0.188, 0.345, 0.190, 0.365), // C.RATE%
                (8, _)     => LerpPt(aspect, 0.188, 0.402, 0.190, 0.425), // C.DMG%
                (5, _)     => LerpPt(aspect, 0.188, 0.460, 0.190, 0.485), // RES
                (6, _)     => LerpPt(aspect, 0.188, 0.522, 0.190, 0.550), // ACC
                _ => null
            };

            // Track filter toggles deterministically across slots
            bool curStorageOn = true;
            bool curEquippedOn = false;
            bool hideSetFiltersEnabled = false;

            foreach (var piece in req.Pieces)
            {
                CheckKillSwitch(lx, ly, ct);

                // Read-only memory check: skip instantly if piece is ALREADY equipped on this hero!
                var snapBefore = _readSnapshotReadOnly();
                var heroBefore = snapBefore?.Heroes.FirstOrDefault(h => h.Id == req.HeroId);
                if (heroBefore != null && heroBefore.EquippedArtifactIds.Contains(piece.ArtifactId))
                {
                    equippedCount++;
                    lock (_lock) _status.CompletedSlots = equippedCount;
                    LogLine($"✓ {piece.SlotLabel}: {piece.SetName} #{piece.ArtifactId} already equipped — skipped!");
                    continue;
                }

                LogLine($"→ {piece.SlotLabel}: Filtering {piece.Rank}★ {piece.SetName} (+{piece.Level})...");
                // 1. Click the target slot on the Champion panel (auto-filters Center Panel to this slot & switches Artifacts/Accessories!)
                (lx, ly) = await ClickNormAsync(GetRightSlotPt(aspect, piece.Slot), left, top, width, height, lx, ly, ct, 260);

                // 2. Open Filter panel on the Left & scroll to bottom-stop for 100% fixed coordinates
                (lx, ly) = await ClickNormAsync(filterBtn, left, top, width, height, lx, ly, ct, 240);
                (lx, ly) = await ScrollAtAsync(leftScrollPt, left, top, width, height, -14, lx, ly, ct);

                // 3. Turn on "Hide Set Filters" ONCE so all matching items appear flat on Row 1 (zero set scrolling!)
                if (!hideSetFiltersEnabled)
                {
                    (lx, ly) = await ClickNormAsync(hideSetFiltersChk, left, top, width, height, lx, ly, ct, 180);
                    hideSetFiltersEnabled = true;
                }

                // 4. Match exact Storage vs Equipped bucket
                bool wantStorage = !piece.EquippedOnOther;
                bool wantEquipped = piece.EquippedOnOther;
                if (curStorageOn != wantStorage)
                {
                    (lx, ly) = await ClickNormAsync(storageChk, left, top, width, height, lx, ly, ct, 150);
                    curStorageOn = wantStorage;
                }
                if (curEquippedOn != wantEquipped)
                {
                    (lx, ly) = await ClickNormAsync(equippedChk, left, top, width, height, lx, ly, ct, 150);
                    curEquippedOn = wantEquipped;
                }

                // 5. Apply Rank & Rarity filter
                (lx, ly) = await ClickNormAsync(rankRarHeader, left, top, width, height, lx, ly, ct, 190);
                (lx, ly) = await ClickNormAsync(RankPt(piece.Rank), left, top, width, height, lx, ly, ct, 140);
                (lx, ly) = await ClickNormAsync(RarityPt(piece.Rarity), left, top, width, height, lx, ly, ct, 140);
                (lx, ly) = await ClickNormAsync(rankRarOpenHeader, left, top, width, height, lx, ly, ct, 190);
                (lx, ly) = await ScrollAtAsync(leftScrollPt, left, top, width, height, -10, lx, ly, ct);

                // 6. Apply Current Level Range filter
                (lx, ly) = await ClickNormAsync(lvlHeader, left, top, width, height, lx, ly, ct, 190);
                (lx, ly) = await ClickNormAsync(LevelBucketPt(piece.Level), left, top, width, height, lx, ly, ct, 150);
                (lx, ly) = await ClickNormAsync(lvlHeader, left, top, width, height, lx, ly, ct, 190);

                // 7. Apply Primary Stat filter (skip fixed Weapon/Helmet/Shield primaries)
                bool appliedPrim = false;
                var primPt = (piece.Slot is 2 or 3 or 4 or 7 or 8 or 9) ? PrimaryStatPt(piece.PrimaryStat, piece.PrimaryIsPct) : null;
                if (primPt.HasValue)
                {
                    (lx, ly) = await ClickNormAsync(primHeader, left, top, width, height, lx, ly, ct, 190);
                    (lx, ly) = await ClickNormAsync(primPt.Value, left, top, width, height, lx, ly, ct, 150);
                    (lx, ly) = await ClickNormAsync(primOpenHeader, left, top, width, height, lx, ly, ct, 190);
                    appliedPrim = true;
                }

                // 8. Scan flat Row 1 (cols 0..7) — filtered to exact Slot+Bucket+Rank+Rarity+LevelRange+Primary, usually 1-3 items!
                bool matched = false;
                double row1Y = LerpPt(aspect, 0.355, 0.355, 0.375, 0.375).Y;
                double colStartX = LerpPt(aspect, 0.305, 0, 0.320, 0).X;
                double colEndX = LerpPt(aspect, 0.695, 0, 0.677, 0).X;

                for (int col = 0; col < 8 && !matched; col++)
                {
                    double gx = colStartX + (colEndX - colStartX) * (col / 7.0);
                    (lx, ly) = await ClickNormAsync((gx, row1Y), left, top, width, height, lx, ly, ct, 190);
                    (lx, ly) = await ClickNormAsync(equipBtn, left, top, width, height, lx, ly, ct, 220);
                    if (piece.EquippedOnOther)
                        (lx, ly) = await ClickNormAsync(swapConfirmBtn, left, top, width, height, lx, ly, ct, 220);

                    var snapCheck = _readSnapshotReadOnly();
                    var heroCheck = snapCheck?.Heroes.FirstOrDefault(h => h.Id == req.HeroId);
                    if (heroCheck != null && heroCheck.EquippedArtifactIds.Contains(piece.ArtifactId))
                    {
                        matched = true;
                        equippedCount++;
                        lock (_lock) _status.CompletedSlots = equippedCount;
                        LogLine($"✓ Verified {piece.SlotLabel}: {piece.SetName} #{piece.ArtifactId} equipped on {req.HeroName} (tile #{col + 1})!");
                        break;
                    }
                }

                if (!matched)
                    LogLine($"⚠ {piece.SlotLabel}: Artifact #{piece.ArtifactId} not verified on Row 1 — moving to next slot.");

                // 9. Cleanly uncheck the exact filters we checked so the next slot starts fresh!
                (lx, ly) = await ClickNormAsync(filterBtn, left, top, width, height, lx, ly, ct, 220);
                (lx, ly) = await ScrollAtAsync(leftScrollPt, left, top, width, height, -14, lx, ly, ct);
                if (appliedPrim && primPt.HasValue)
                {
                    (lx, ly) = await ClickNormAsync(primHeader, left, top, width, height, lx, ly, ct, 170);
                    (lx, ly) = await ClickNormAsync(primPt.Value, left, top, width, height, lx, ly, ct, 130);
                    (lx, ly) = await ClickNormAsync(primOpenHeader, left, top, width, height, lx, ly, ct, 170);
                    (lx, ly) = await ScrollAtAsync(leftScrollPt, left, top, width, height, -10, lx, ly, ct);
                }
                (lx, ly) = await ClickNormAsync(lvlHeader, left, top, width, height, lx, ly, ct, 170);
                (lx, ly) = await ClickNormAsync(LevelBucketPt(piece.Level), left, top, width, height, lx, ly, ct, 130);
                (lx, ly) = await ClickNormAsync(lvlHeader, left, top, width, height, lx, ly, ct, 170);

                (lx, ly) = await ClickNormAsync(rankRarHeader, left, top, width, height, lx, ly, ct, 170);
                (lx, ly) = await ClickNormAsync(RankPt(piece.Rank), left, top, width, height, lx, ly, ct, 130);
                (lx, ly) = await ClickNormAsync(RarityPt(piece.Rarity), left, top, width, height, lx, ly, ct, 130);
                (lx, ly) = await ClickNormAsync(rankRarOpenHeader, left, top, width, height, lx, ly, ct, 170);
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
                _status.Message = $"Smart Equip error: {ex.Message}";
                _status.Log.Add($"[ERROR] {ex.Message}");
            }
        }
    }
#else
    public (bool Ok, string Message) StartSmartEquip(SmartEquipRequest req)
        => (false, "Smart Gear Equip requires the Windows Desktop app.");
#endif
}
