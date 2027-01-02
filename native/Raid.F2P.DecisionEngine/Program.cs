using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Raid.F2P.LiveSync;

namespace Raid.F2P.DecisionEngine;

internal static class Program
{
    private static readonly object DbLock = new();
    private static readonly Dictionary<string, byte[]> EmbeddedAssets = new(StringComparer.OrdinalIgnoreCase);

    private static string DataDir = "";
    private static string AccountsDir = "";
    private static string ActiveAccountFile = "";
    private static string ActiveAccountId = "default";
    private static string DbPath = "";
    private static string HistoryPath = "";
    private static string YamlPath = "";
    private static string? LinuxPushUrl;
    private static string? LinuxPushToken;
    private static int SyncIntervalSeconds = 60;

    private static Il2CppRuntimeLayout? PeLayout;
    private static RaidMetadataOffsets? MetaOffsets;
    private static string? GameInitError;
    private static DateTime? LastLiveSyncUtc;
    private static string LastSyncNote = "Waiting for Raid.exe...";
    private static DateTime? LastMirrorUtc;
    private static string LastMirrorNote = "Not configured";
    private static GearAutoEquipper? AutoEquipper;
    private static readonly HttpClient SharedHttp = new() { Timeout = TimeSpan.FromSeconds(15) };

    private const string GitHubRepo = "Thanory-the-Dad/raid-f2p-decision-engine";
    private const string AllowedDownloadPrefix = "https://github.com/Thanory-the-Dad/raid-f2p-decision-engine/releases/download/";

    internal sealed record UpdateCheckResult(
        bool Ok,
        string CurrentVersion,
        int CurrentBuild,
        string LatestVersion,
        int LatestBuild,
        bool UpdateAvailable,
        string DownloadUrl,
        string ReleaseUrl,
        string? Error);

    internal static (string Version, int Build) GetCurrentVersionInfo()
    {
        var infoVer = Assembly.GetExecutingAssembly()
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
            ?? Assembly.GetExecutingAssembly().GetName().Version?.ToString()
            ?? "1.2.22";
        int plusIdx = infoVer.IndexOf('+');
        if (plusIdx > 0) infoVer = infoVer[..plusIdx];
        string clean = infoVer.Trim().TrimStart('v', 'V');
        int build = ParseBuildNumber(clean);
        return ($"v{clean}", build);
    }

    private static int ParseBuildNumber(string tagOrVersion)
    {
        string clean = (tagOrVersion ?? "").Trim().TrimStart('v', 'V');
        var parts = clean.Split('.', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length >= 3 && int.TryParse(parts[2], out int b)) return b;
        if (parts.Length == 1 && int.TryParse(parts[0], out int b1)) return b1;
        return 0;
    }

    internal static async Task<UpdateCheckResult> CheckForUpdateAsync()
    {
        var (curVer, curBuild) = GetCurrentVersionInfo();
        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, $"https://api.github.com/repos/{GitHubRepo}/releases/latest");
            req.Headers.UserAgent.ParseAdd("RaidF2PDecisionEngine/1.2");
            req.Headers.Accept.ParseAdd("application/vnd.github+json");
            using var resp = await SharedHttp.SendAsync(req);
            if (!resp.IsSuccessStatusCode)
            {
                return new UpdateCheckResult(false, curVer, curBuild, "", 0, false, "", "",
                    resp.StatusCode == HttpStatusCode.NotFound ? "No published GitHub releases yet." : $"GitHub API HTTP {(int)resp.StatusCode}");
            }
            string json = await resp.Content.ReadAsStringAsync();
            var obj = JObject.Parse(json);
            string tag = obj.Value<string>("tag_name") ?? "";
            string htmlUrl = obj.Value<string>("html_url") ?? "";
            int latestBuild = ParseBuildNumber(tag);
            string downloadUrl = "";
            if (obj["assets"] is JArray assets)
            {
                foreach (var a in assets)
                {
                    string name = a.Value<string>("name") ?? "";
                    string url = a.Value<string>("browser_download_url") ?? "";
                    if (name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) && url.StartsWith(AllowedDownloadPrefix, StringComparison.OrdinalIgnoreCase))
                    {
                        downloadUrl = url;
                        break;
                    }
                }
            }
            bool avail = latestBuild > curBuild && !string.IsNullOrEmpty(downloadUrl);
            return new UpdateCheckResult(true, curVer, curBuild, tag, latestBuild, avail, downloadUrl, htmlUrl, null);
        }
        catch (Exception ex)
        {
            return new UpdateCheckResult(false, curVer, curBuild, "", 0, false, "", "", ex.Message);
        }
    }

    [STAThread]
    private static int Main(string[] args)
    {
        int port = 8765;
        bool openBrowser = RuntimeInformation.IsOSPlatform(OSPlatform.Windows);
        bool selfTest = false;
        bool headless = false;
        bool startMinimized = false;
        string? gasmOverride = null;
        string? metaOverride = null;

        for (int i = 0; i < args.Length; i++)
        {
            switch (args[i])
            {
                case "--port" when i + 1 < args.Length && int.TryParse(args[++i], out int p): port = p; break;
                case "--no-browser": openBrowser = false; break;
                case "--headless":
                case "--no-window": headless = true; break;
                case "--minimized": startMinimized = true; break;
                case "--interval" when i + 1 < args.Length && int.TryParse(args[++i], out int iv): SyncIntervalSeconds = Math.Max(15, iv); break;
                case "--linux-push" when i + 1 < args.Length: LinuxPushUrl = args[++i]; break;
                case "--token" when i + 1 < args.Length: LinuxPushToken = args[++i]; break;
                case "--self-test": selfTest = true; break;
                case "--game-dir" when i + 1 < args.Length:
                    string gd = args[++i];
                    gasmOverride = Path.Combine(gd, "GameAssembly.dll");
                    metaOverride = Path.Combine(gd, "Raid_Data", "il2cpp_data", "Metadata", "global-metadata.dat");
                    break;
            }
        }

        LoadEmbeddedAssets();
        InitDataDirectory();

        if (selfTest)
        {
            Console.WriteLine("============================================================");
            Console.WriteLine("  Raid F2P Daily Decision Engine — Standalone All-in-One");
            Console.WriteLine($"  Dashboard : http://127.0.0.1:{port}/");
            Console.WriteLine($"  Data Dir  : {DataDir}");
            Console.WriteLine($"  Assets    : {EmbeddedAssets.Count} embedded web files");
            Console.WriteLine("============================================================");
            var db = LoadDb();
            Console.WriteLine($"Self-test: loaded db.json (profile={db["meta"]?["profile_name"]}, embedded index.html={EmbeddedAssets.ContainsKey("public/index.html")})");
            if (!EmbeddedAssets.ContainsKey("public/index.html") || !EmbeddedAssets.ContainsKey("public/js/app.js"))
            {
                Console.Error.WriteLine("ERROR: Missing embedded web assets!");
                return 1;
            }
            Console.WriteLine("STANDALONE SELF-TEST PASSED!");
            return 0;
        }

        string prefix = $"http://127.0.0.1:{port}/";

#if WINDOWS_DESKTOP
        Mutex? instanceMutex = null;
        if (!headless)
        {
            instanceMutex = new Mutex(true, $"Local\\RaidF2PDecisionEngine_Port_{port}", out bool createdNew);
            if (!createdNew)
            {
                // Already running in System Tray — wake up existing window and exit silently!
                try
                {
                    using var pingClient = new HttpClient { Timeout = TimeSpan.FromSeconds(2) };
                    pingClient.PostAsync(prefix + "api/desktop/show", new StringContent("{}", Encoding.UTF8, "application/json"))
                        .GetAwaiter().GetResult();
                }
                catch { }
                instanceMutex.Dispose();
                return 0;
            }
        }
#endif

        using var listener = new HttpListener();
        listener.Prefixes.Add(prefix);
        try
        {
            listener.Start();
        }
        catch (HttpListenerException)
        {
#if WINDOWS_DESKTOP
            if (!headless)
            {
                try
                {
                    using var pingClient = new HttpClient { Timeout = TimeSpan.FromSeconds(2) };
                    pingClient.PostAsync(prefix + "api/desktop/show", new StringContent("{}", Encoding.UTF8, "application/json"))
                        .GetAwaiter().GetResult();
                }
                catch { }
                instanceMutex?.Dispose();
                return 0;
            }
#endif
            throw;
        }

        using var cts = new CancellationTokenSource();

        // Start HTTP listener loop immediately so the UI loads instantaneously
        var httpLoopTask = Task.Run(async () =>
        {
            while (!cts.IsCancellationRequested)
            {
                HttpListenerContext ctx;
                try
                {
                    var getCtxTask = listener.GetContextAsync();
                    var completed = await Task.WhenAny(getCtxTask, Task.Delay(Timeout.Infinite, cts.Token));
                    if (completed != getCtxTask) break;
                    ctx = await getCtxTask;
                }
                catch (HttpListenerException) { break; }
                catch (OperationCanceledException) { break; }

                _ = Task.Run(() => HandleRequestAsync(ctx));
            }
        });

        // Kick off initial Raid 12.x sync + background loop
        _ = Task.Run(async () =>
        {
            if (RuntimeInformation.IsOSPlatform(OSPlatform.Windows))
                await RunDirectLiveSyncOnceAsync(gasmOverride, metaOverride);
            await RunLiveSyncLoopAsync(gasmOverride, metaOverride, cts.Token);
        });

#if WINDOWS_DESKTOP
        if (!headless)
        {
            EmbeddedAssets.TryGetValue("app.ico", out byte[]? iconBytes);
            DesktopShell.Run(
                baseUrl: prefix,
                dataDir: DataDir,
                iconBytes: iconBytes,
                startMinimized: startMinimized,
                syncTrigger: () => RunDirectLiveSyncOnceAsync(gasmOverride, metaOverride),
                onQuit: () =>
                {
                    cts.Cancel();
                    try { listener.Stop(); } catch { }
                });
            cts.Cancel();
            try { listener.Stop(); } catch { }
            try { instanceMutex?.ReleaseMutex(); } catch { }
            instanceMutex?.Dispose();
            return 0;
        }
#endif

        Console.WriteLine("============================================================");
        Console.WriteLine("  Raid F2P Daily Decision Engine — Standalone All-in-One");
        Console.WriteLine($"  Dashboard : {prefix}");
        Console.WriteLine($"  HUD Mode  : {prefix}?hud=1");
        Console.WriteLine($"  Data Dir  : {DataDir}");
        Console.WriteLine($"  Assets    : {EmbeddedAssets.Count} embedded web files");
        if (!string.IsNullOrEmpty(LinuxPushUrl))
            Console.WriteLine($"  Mirror    : {LinuxPushUrl}");
        Console.WriteLine("============================================================");
        Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] Server listening on {prefix} (Press Ctrl+C to stop)");

        Console.CancelKeyPress += (_, e) => { e.Cancel = true; cts.Cancel(); };

        if (openBrowser)
        {
            try { Process.Start(new ProcessStartInfo { FileName = prefix, UseShellExecute = true }); } catch { }
        }

        httpLoopTask.GetAwaiter().GetResult();
        return 0;
    }

    private static void LoadEmbeddedAssets()
    {
        var asm = Assembly.GetExecutingAssembly();
        foreach (string resName in asm.GetManifestResourceNames())
        {
            string norm = resName.Replace('\\', '/');
            if (!norm.StartsWith("Assets/", StringComparison.OrdinalIgnoreCase))
                continue;
            string rel = norm["Assets/".Length..];
            using var s = asm.GetManifestResourceStream(resName);
            if (s == null) continue;
            using var ms = new MemoryStream();
            s.CopyTo(ms);
            EmbeddedAssets[rel] = ms.ToArray();
        }
    }

    private static void InitDataDirectory()
    {
        string appData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if (string.IsNullOrEmpty(appData))
            appData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".raid-f2p-decision-engine");
        DataDir = Path.Combine(appData, "RaidF2PDecisionEngine");
        AccountsDir = Path.Combine(DataDir, "accounts");
        Directory.CreateDirectory(DataDir);
        Directory.CreateDirectory(AccountsDir);
        ActiveAccountFile = Path.Combine(DataDir, "active_account.txt");
        YamlPath = Path.Combine(DataDir, "active_events.yaml");

        // Seamlessly migrate legacy single-account db.json on first multi-account launch
        string legacyDb = Path.Combine(DataDir, "db.json");
        string defaultAcctDb = Path.Combine(AccountsDir, "default.json");
        if (File.Exists(legacyDb) && !File.Exists(defaultAcctDb))
        {
            try
            {
                var oldObj = JObject.Parse(File.ReadAllText(legacyDb, Encoding.UTF8));
                long oldId = oldObj["meta"]?.Value<long?>("plarium_global_id") ?? 0;
                string migratedId = oldId > 0 ? oldId.ToString() : "default";
                File.Copy(legacyDb, Path.Combine(AccountsDir, $"{migratedId}.json"), overwrite: false);
                File.WriteAllText(ActiveAccountFile, migratedId, Encoding.UTF8);
            }
            catch { }
        }

        ActiveAccountId = File.Exists(ActiveAccountFile)
            ? File.ReadAllText(ActiveAccountFile, Encoding.UTF8).Trim()
            : "default";
        if (string.IsNullOrWhiteSpace(ActiveAccountId)) ActiveAccountId = "default";
        SelectAccountPaths(ActiveAccountId);
        AutoEquipper = new GearAutoEquipper(DataDir, ReadQuickLiveSnapshot);

        if (!File.Exists(DbPath) && EmbeddedAssets.TryGetValue("data/seed_db.json", out var seedBytes))
            File.WriteAllBytes(DbPath, seedBytes);
        if (!File.Exists(YamlPath) && EmbeddedAssets.TryGetValue("data/active_events.yaml", out var yamlBytes))
            File.WriteAllBytes(YamlPath, yamlBytes);

        // Optional sync_config.json for Linux Mint dual-mirroring without CLI flags
        string cfgPath = Path.Combine(DataDir, "sync_config.json");
        if (File.Exists(cfgPath))
        {
            try
            {
                var cfg = JObject.Parse(File.ReadAllText(cfgPath));
                LinuxPushUrl ??= cfg.Value<string>("linux_push_url");
                LinuxPushToken ??= cfg.Value<string>("linux_push_token");
            }
            catch { }
        }
    }

    private static void SelectAccountPaths(string accountId)
    {
        lock (DbLock)
        {
            string safeId = string.Concat(accountId.Where(c => char.IsLetterOrDigit(c) || c == '_' || c == '-'));
            if (string.IsNullOrEmpty(safeId)) safeId = "default";
            ActiveAccountId = safeId;
            DbPath = Path.Combine(AccountsDir, $"{safeId}.json");
            HistoryPath = Path.Combine(AccountsDir, $"{safeId}.history.json");
            if (!File.Exists(DbPath) && EmbeddedAssets.TryGetValue("data/seed_db.json", out var seedBytes))
                File.WriteAllBytes(DbPath, seedBytes);
            try { File.WriteAllText(ActiveAccountFile, safeId, Encoding.UTF8); } catch { }
        }
    }

    private static List<object> ListAccounts()
    {
        var list = new List<object>();
        if (!Directory.Exists(AccountsDir)) return list;
        foreach (string file in Directory.GetFiles(AccountsDir, "*.json"))
        {
            if (file.EndsWith(".history.json", StringComparison.OrdinalIgnoreCase)) continue;
            string id = Path.GetFileNameWithoutExtension(file);
            try
            {
                var obj = JObject.Parse(File.ReadAllText(file, Encoding.UTF8));
                string name = obj["meta"]?.Value<string>("profile_name") ?? id;
                int lvl = obj["account_snapshot"]?.Value<int?>("account_level") ?? 0;
                bool isSeed = obj["meta"]?.Value<bool?>("is_seed_data") ?? false;
                if (isSeed && id == "default" && Directory.GetFiles(AccountsDir, "*.json").Count(f => !f.EndsWith(".history.json")) > 1)
                    continue;
                list.Add(new { id, name, level = lvl, is_seed = isSeed, active = string.Equals(id, ActiveAccountId, StringComparison.OrdinalIgnoreCase) });
            }
            catch { }
        }
        return list;
    }

    private static JObject LoadDb()
    {
        lock (DbLock)
        {
            if (File.Exists(DbPath))
                return JObject.Parse(File.ReadAllText(DbPath, Encoding.UTF8));
            if (EmbeddedAssets.TryGetValue("data/seed_db.json", out var seed))
                return JObject.Parse(Encoding.UTF8.GetString(seed));
            return new JObject();
        }
    }

    private static void SaveDbAtomic(JObject db, string historySource, bool recordHistory)
    {
        lock (DbLock)
        {
            string tmp = DbPath + ".tmp";
            File.WriteAllText(tmp, db.ToString(Formatting.Indented), Encoding.UTF8);
            File.Move(tmp, DbPath, overwrite: true);

            if (recordHistory)
                AppendHistory(db, historySource);
        }
    }

    private static void AppendHistory(JObject db, string source)
    {
        try
        {
            if (db["meta"]?.Value<bool?>("is_seed_data") == true) return;
            var acc = db["account_snapshot"] as JObject;
            if (acc == null) return;

            int energyCurr = acc.Value<int?>("energy_curr") ?? 0;
            int energyCap = acc.Value<int?>("energy_cap") ?? 130;
            double silverM = acc.Value<double?>("silver_m") ?? 0;
            int gems = acc.Value<int?>("gems") ?? 0;
            int acctLvl = acc.Value<int?>("account_level") ?? 0;
            int sacred = acc.Value<int?>("shards_sacred") ?? 0;
            int primal = acc.Value<int?>("shards_primal") ?? 0;
            int voidSh = acc.Value<int?>("shards_void") ?? 0;
            int ancient = acc.Value<int?>("shards_ancient") ?? 0;
            int mystery = acc.Value<int?>("shards_mystery") ?? 0;
            int srPoints = sacred * 500 + primal * 200 + voidSh * 120 + ancient * 20 + mystery;

            // Never record empty/uninitialized all-zero rows
            if (acctLvl <= 1 && gems == 0 && silverM == 0 && energyCurr == 0 && srPoints == 0) return;

            var rows = File.Exists(HistoryPath)
                ? JArray.Parse(File.ReadAllText(HistoryPath, Encoding.UTF8))
                : new JArray();

            // Strip any legacy all-zero seed rows so trend charts never render Min 0 / Latest 0
            var cleanRows = new JArray();
            foreach (var tok in rows)
            {
                if (tok is not JObject r) continue;
                bool allZero = (r.Value<int?>("gems") ?? 0) == 0
                    && (r.Value<double?>("silver_m") ?? 0) == 0
                    && (r.Value<int?>("energy_curr") ?? 0) == 0
                    && (r.Value<int?>("sr_points") ?? 0) == 0;
                if (!allZero) cleanRows.Add(r);
            }
            rows = cleanRows;

            string nowIso = DateTime.UtcNow.ToString("o");
            var row = new JObject
            {
                ["id"] = rows.Count + 1,
                ["recorded_utc"] = nowIso,
                ["ts_utc"] = nowIso,
                ["source"] = source,
                ["energy_curr"] = energyCurr,
                ["energy_cap"] = energyCap,
                ["silver_m"] = Math.Round(silverM, 2),
                ["gems"] = gems,
                ["shards_ancient"] = ancient,
                ["shards_void"] = voidSh,
                ["shards_sacred"] = sacred,
                ["shards_primal"] = primal,
                ["shards_mystery"] = mystery,
                ["sr_points"] = srPoints,
                ["cb_keys"] = acc.Value<double?>("cb_keys_float") ?? acc.Value<double?>("cb_keys_remaining") ?? 0,
                ["account_power"] = acc.Value<long?>("account_power") ?? 0,
            };

            // Throttle duplicate identical samples within 5 minutes
            if (rows.Count > 0 && rows[^1] is JObject prev)
            {
                if (DateTime.TryParse(prev.Value<string>("recorded_utc") ?? prev.Value<string>("ts_utc"), out var prevTs)
                    && (DateTime.UtcNow - prevTs.ToUniversalTime()).TotalMinutes < 5
                    && (prev.Value<int?>("energy_curr") ?? -1) == energyCurr
                    && Math.Abs((prev.Value<double?>("silver_m") ?? -1) - Math.Round(silverM, 2)) < 0.01
                    && (prev.Value<int?>("gems") ?? -1) == gems
                    && (prev.Value<int?>("sr_points") ?? -1) == srPoints)
                {
                    return;
                }
            }

            rows.Add(row);
            while (rows.Count > 2000) rows.RemoveAt(0);
            File.WriteAllText(HistoryPath, rows.ToString(Formatting.None), Encoding.UTF8);
        }
        catch { }
    }

    private static bool EnsureGameMetadataLoaded(string? gasmOverride, string? metaOverride)
    {
        if (PeLayout != null && MetaOffsets != null) return true;
        try
        {
            string gasm, meta;
            if (!string.IsNullOrEmpty(gasmOverride) && !string.IsNullOrEmpty(metaOverride))
            {
                gasm = gasmOverride;
                meta = metaOverride;
            }
            else
            {
                var info = PlariumPlayLocator.FindRaidInstall();
                string binDir = info.BinaryDirectory;
                gasm = Path.Combine(binDir, "GameAssembly.dll");
                meta = Path.Combine(binDir, "Raid_Data", "il2cpp_data", "Metadata", "global-metadata.dat");
            }

            if (!File.Exists(gasm) || !File.Exists(meta))
            {
                GameInitError = $"Raid files not found at {gasm}";
                return false;
            }

            PeLayout = PeIl2CppInspector.Inspect(gasm);
            MetaOffsets = RaidMetadataOffsets.Resolve(gasm, meta);
            GameInitError = null;
            Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] Unity 6 IL2CPP v39 metadata ready (AppModel={MetaOffsets.AppModelTypeDefIndex}, TypeInfoTable=0x{PeLayout.TypeInfoDefinitionTableRva:X})");
            return true;
        }
        catch (Exception ex)
        {
            GameInitError = ex.Message;
            return false;
        }
    }

    private static LiveRaidSnapshot? ReadQuickLiveSnapshot()
    {
        if (!RuntimeInformation.IsOSPlatform(OSPlatform.Windows)) return null;
        if (!EnsureGameMetadataLoaded(null, null)) return null;
        var proc = Process.GetProcessesByName("Raid").FirstOrDefault();
        if (proc == null) return null;
        try
        {
            using var mem = new ExternalMemoryReader(proc);
            return RaidLiveExtractor.ReadSnapshot(mem, PeLayout!, MetaOffsets!);
        }
        catch { return null; }
    }

    private static async Task<(bool Ok, string Message)> RunDirectLiveSyncOnceAsync(string? gasmOverride = null, string? metaOverride = null)
    {
        if (!RuntimeInformation.IsOSPlatform(OSPlatform.Windows))
            return (false, "Live memory sync requires Windows with Raid.exe running.");

        if (!EnsureGameMetadataLoaded(gasmOverride, metaOverride))
            return (false, $"Game metadata not ready: {GameInitError}");

        var proc = Process.GetProcessesByName("Raid").FirstOrDefault();
        if (proc == null)
        {
            LastSyncNote = "Waiting for Raid.exe to launch...";
            Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] {LastSyncNote}");
            return (false, LastSyncNote);
        }

        try
        {
            LiveRaidSnapshot snap;
            using (var mem = new ExternalMemoryReader(proc))
            {
                snap = RaidLiveExtractor.ReadSnapshot(mem, PeLayout!, MetaOffsets!);
            }

            if (snap.Warnings.Count > 0)
                Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] Partial sync notes: {string.Join(" | ", snap.Warnings)}");

            // Automatically switch/create per-account profile by PlariumGlobalId (or AccountName fallback) so main & alt accounts never mix!
            string acctKey = snap.PlariumGlobalId > 0
                ? snap.PlariumGlobalId.ToString()
                : (!string.IsNullOrWhiteSpace(snap.AccountName) ? snap.AccountName.Trim() : "");
            if (!string.IsNullOrEmpty(acctKey) && !string.Equals(ActiveAccountId, acctKey, StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] Detected Raid account '{snap.AccountName}' (Profile {acctKey}) — switching profile.");
                SelectAccountPaths(acctKey);
            }

            var payloadObj = JObject.FromObject(DecisionEnginePayloadBuilder.BuildPushPayload(snap));
            var db = LoadDb();
            DecisionEnginePayloadBuilder.MergeIntoDb(db, payloadObj);
            SaveDbAtomic(db, "Direct Raid Live Sync", recordHistory: true);

            LastLiveSyncUtc = DateTime.UtcNow;
            int brews = snap.BlackMarketCounts.GetValueOrDefault(5501) + snap.BlackMarketCounts.GetValueOrDefault(5502)
                      + snap.BlackMarketCounts.GetValueOrDefault(5503) + snap.BlackMarketCounts.GetValueOrDefault(5504);
            int refills = snap.InboxItems.Where(i => i.Kind == "energy_refill").Sum(i => i.Amount);
            int energy = (int)Math.Floor(snap.RawResources.GetValueOrDefault(1, 0));
            int cap = Math.Min(130, 70 + snap.AccountLevel);
            int remnants = (int)Math.Round(snap.RawResources.GetValueOrDefault(8100, 0));
            int prisms = snap.BlackMarketCounts.GetValueOrDefault(10650, 0);
            int qDailyDone = snap.Quests.Count(q => q.Group == "daily" && q.Completed);
            int qDailyTot = snap.Quests.Count(q => q.Group == "daily");
            int qAdvDone = snap.Quests.Count(q => q.Group == "advanced" && q.Completed);
            int qAdvTot = snap.Quests.Count(q => q.Group == "advanced");
            string cbTag = "";
            if (snap.ClanProgress?.DemonLord.Count > 0)
            {
                var unmB = snap.ClanProgress.DemonLord.FirstOrDefault(b => b.DifficultyId == 5);
                var nmB = snap.ClanProgress.DemonLord.FirstOrDefault(b => b.DifficultyId == 4);
                var parts = new List<string>();
                if (unmB != null && unmB.DamageDealt > 0) parts.Add($"UNM {unmB.DamageDealt / 1_000_000.0:F1}M{(unmB.DamageDealt >= 70_270_000 ? "✓" : "")}");
                if (nmB != null && nmB.DamageDealt > 0) parts.Add($"NM {nmB.DamageDealt / 1_000_000.0:F1}M{(nmB.DamageDealt >= 39_240_000 ? "✓" : "")}");
                if (parts.Count > 0) cbTag = $" | CB: {string.Join(" ", parts)}";
            }
            LastSyncNote = $"Live Direct Sync OK — {snap.AccountName} Lvl {snap.AccountLevel} | {energy}/{cap} E | {snap.Heroes.Count} champs | Rem {remnants}/100 | Prisms {prisms} | Q: D {qDailyDone}/{qDailyTot} A {qAdvDone}/{qAdvTot}{cbTag}";
            Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] {LastSyncNote}");
#if WINDOWS_DESKTOP
            DesktopShell.UpdateSyncTooltip($"{snap.AccountName} ({energy}/{cap} E)");
#endif

            // Optional mirror push to Linux Mint 24/7 server (reads CLI flags OR saved settings.linux_push_url)
            var (mUrl, mTok) = GetMirrorConfig(db);
            if (!string.IsNullOrEmpty(mUrl))
                await PushMirrorAsync(mUrl, mTok, payloadObj);

            return (true, LastSyncNote);
        }
        catch (Exception ex)
        {
            LastSyncNote = $"Live sync waiting: {ex.Message}";
            Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] {LastSyncNote}");
            return (false, LastSyncNote);
        }
    }

    private static (string Url, string Token) GetMirrorConfig(JObject db)
    {
        string rawUrl = !string.IsNullOrWhiteSpace(LinuxPushUrl)
            ? LinuxPushUrl.Trim()
            : (db["settings"]?.Value<string>("linux_push_url")?.Trim() ?? "");
        string rawTok = !string.IsNullOrWhiteSpace(LinuxPushToken)
            ? LinuxPushToken.Trim()
            : (db["settings"]?.Value<string>("linux_push_token")?.Trim() ?? "");
        if (string.IsNullOrWhiteSpace(rawUrl)) return ("", "");
        if (!rawUrl.StartsWith("http://", StringComparison.OrdinalIgnoreCase) && !rawUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            rawUrl = "http://" + rawUrl;
        rawUrl = rawUrl.TrimEnd('/');
        if (!rawUrl.EndsWith("/api/sync/push", StringComparison.OrdinalIgnoreCase))
            rawUrl += "/api/sync/push";
        return (rawUrl, rawTok);
    }

    private static async Task<(bool Ok, string Message)> PushMirrorAsync(string mirrorUrl, string mirrorToken, JObject payloadObj)
    {
        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Post, mirrorUrl)
            {
                Content = new StringContent(payloadObj.ToString(Formatting.None), Encoding.UTF8, "application/json")
            };
            if (!string.IsNullOrEmpty(mirrorToken))
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", mirrorToken);
            using var res = await SharedHttp.SendAsync(req);
            if (res.IsSuccessStatusCode)
            {
                LastMirrorUtc = DateTime.UtcNow;
                LastMirrorNote = $"Mirrored OK → {mirrorUrl}";
                Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] {LastMirrorNote}");
                return (true, LastMirrorNote);
            }
            string body = await res.Content.ReadAsStringAsync();
            LastMirrorNote = $"Mirror HTTP {(int)res.StatusCode}: {(string.IsNullOrWhiteSpace(body) ? res.ReasonPhrase : body.Trim())}";
            Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] {LastMirrorNote}");
            return (false, LastMirrorNote);
        }
        catch (Exception ex)
        {
            LastMirrorNote = $"Mirror unreachable ({ex.Message})";
            Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] {LastMirrorNote}");
            return (false, LastMirrorNote);
        }
    }

    private static async Task RunLiveSyncLoopAsync(string? gasmOverride, string? metaOverride, CancellationToken ct)
    {
        if (!RuntimeInformation.IsOSPlatform(OSPlatform.Windows)) return;

        while (!ct.IsCancellationRequested)
        {
            // Poll fast (every 5s) until the first live sync succeeds (e.g., if Raid was still loading),
            // then settle to the normal 60s interval.
            int waitSec = LastLiveSyncUtc == null ? 5 : SyncIntervalSeconds;
            try { await Task.Delay(TimeSpan.FromSeconds(waitSec), ct); }
            catch (OperationCanceledException) { break; }

            await RunDirectLiveSyncOnceAsync(gasmOverride, metaOverride);
        }
    }

    private static async Task HandleRequestAsync(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        var resp = ctx.Response;
        string path = req.Url?.AbsolutePath ?? "/";

        try
        {
            if (req.HttpMethod == "GET")
            {
                if (path == "/api/health")
                {
                    await WriteJsonAsync(resp, 200, new
                    {
                        status = "ok",
                        host_os = "windows-standalone",
                        storage = "local-json",
                        server_utc = DateTime.UtcNow.ToString("o"),
                        db_path = DbPath,
                        last_live_sync_utc = LastLiveSyncUtc?.ToString("o"),
                        last_sync_note = LastSyncNote,
                        push_auth_enabled = false,
                    });
                    return;
                }

                if (path == "/api/state")
                {
                    await WriteJsonAsync(resp, 200, LoadDb());
                    return;
                }

                if (path == "/api/accounts")
                {
                    await WriteJsonAsync(resp, 200, new { ok = true, active_id = ActiveAccountId, accounts = ListAccounts() });
                    return;
                }

                    if (path == "/api/history")
                {
                    string range = req.QueryString["range"] ?? "7d";
                    var dbNow = LoadDb();
                    // Always record current live snapshot into history if changed or >5m since last sample so 7D charts never freeze
                    if (dbNow["meta"]?.Value<bool?>("is_seed_data") != true)
                        AppendHistory(dbNow, "Live Snapshot");
                    JArray rawRows = File.Exists(HistoryPath)
                        ? JArray.Parse(File.ReadAllText(HistoryPath, Encoding.UTF8))
                        : new JArray();

                    DateTime? cutoff = range switch
                    {
                        "24h" => DateTime.UtcNow.AddHours(-24),
                        "7d" => DateTime.UtcNow.AddDays(-7),
                        "30d" => DateTime.UtcNow.AddDays(-30),
                        _ => null,
                    };

                    var filtered = new JArray();
                    foreach (var tok in rawRows)
                    {
                        if (tok is not JObject r) continue;
                        bool allZero = (r.Value<int?>("gems") ?? 0) == 0
                            && (r.Value<double?>("silver_m") ?? 0) == 0
                            && (r.Value<int?>("energy_curr") ?? 0) == 0
                            && (r.Value<int?>("sr_points") ?? 0) == 0;
                        if (allZero) continue;
                        if (cutoff.HasValue && DateTime.TryParse(r.Value<string>("recorded_utc") ?? r.Value<string>("ts_utc"), out var ts))
                        {
                            if (ts.ToUniversalTime() < cutoff.Value) continue;
                        }
                        filtered.Add(r);
                    }

                    // If live db has non-zero resources and history is empty, emit current live snapshot point
                    if (filtered.Count == 0 && dbNow["meta"]?.Value<bool?>("is_seed_data") != true && dbNow["account_snapshot"] is JObject liveAcc)
                    {
                        AppendHistory(dbNow, "Live Snapshot");
                        if (File.Exists(HistoryPath))
                            filtered = JArray.Parse(File.ReadAllText(HistoryPath, Encoding.UTF8));
                    }

                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = true,
                        storage = "local-json",
                        range,
                        count = filtered.Count,
                        total_rows = rawRows.Count,
                        summary = new { },
                        rows = filtered,
                    });
                    return;
                }

                if (path == "/api/sync/mcp-status")
                {
                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = true,
                        mode = "windows-standalone",
                        direct_raid_configured = true,
                        last_live_sync_utc = LastLiveSyncUtc?.ToString("o"),
                        last_sync_note = LastSyncNote,
                        last_mirror_utc = LastMirrorUtc?.ToString("o"),
                        last_mirror_note = LastMirrorNote,
                    });
                    return;
                }

                if (path == "/api/gear/calibration")
                {
                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = true,
                        supported = RuntimeInformation.IsOSPlatform(OSPlatform.Windows),
                        calibration = AutoEquipper?.GetCalibration()
                    });
                    return;
                }

                if (path == "/api/gear/auto-equip/status")
                {
                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = true,
                        supported = RuntimeInformation.IsOSPlatform(OSPlatform.Windows),
                        status = AutoEquipper?.GetStatus()
                    });
                    return;
                }

                if (path == "/api/sync/detect")
                {
                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = true,
                        mode = "windows-standalone",
                        sources = new[]
                        {
                            new { id = "direct_raid", name = "Direct Raid 12.x Memory (Built-in)", available = true, note = LastSyncNote }
                        }
                    });
                    return;
                }

                if (path == "/api/sync/auto-poll")
                {
                    string sinceStr = req.QueryString["since"] ?? "";
                    var db = LoadDb();
                    string curIso = db["meta"]?.Value<string>("last_updated_utc") ?? "";
                    bool changed = !string.IsNullOrEmpty(curIso)
                        && (!DateTime.TryParse(sinceStr, out var sinceDt)
                            || (DateTime.TryParse(curIso, out var curDt) && curDt.ToUniversalTime() > sinceDt.ToUniversalTime()));
                    if (changed)
                    {
                        await WriteJsonAsync(resp, 200, new
                        {
                            ok = true,
                            changed = true,
                            watched_count = 1,
                            last_updated_utc = curIso,
                            db,
                        });
                    }
                    else
                    {
                        await WriteJsonAsync(resp, 200, new
                        {
                            ok = true,
                            changed = false,
                            watched_count = 1,
                            last_updated_utc = curIso,
                        });
                    }
                    return;
                }

                if (path == "/api/events-yaml")
                {
                    string yaml = File.Exists(YamlPath) ? File.ReadAllText(YamlPath, Encoding.UTF8) : "";
                    await WriteBytesAsync(resp, 200, Encoding.UTF8.GetBytes(yaml), "text/yaml; charset=utf-8");
                    return;
                }

                if (path == "/api/desktop/state")
                {
#if WINDOWS_DESKTOP
                    if (DesktopShell.IsActive)
                    {
                        await WriteJsonAsync(resp, 200, DesktopShell.GetState());
                        return;
                    }
#endif
                    var (curVer, curBuild) = GetCurrentVersionInfo();
                    await WriteJsonAsync(resp, 200, new { desktop_app = false, main_topmost = false, hud_topmost = false, hud_open = false, start_with_windows = false, current_version = curVer, current_build = curBuild });
                    return;
                }

                if (path == "/api/desktop/check-update")
                {
                    var u = await CheckForUpdateAsync();
                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = u.Ok,
                        current_version = u.CurrentVersion,
                        current_build = u.CurrentBuild,
                        latest_version = u.LatestVersion,
                        latest_build = u.LatestBuild,
                        update_available = u.UpdateAvailable,
                        download_url = u.DownloadUrl,
                        release_url = u.ReleaseUrl,
                        error = u.Error,
                    });
                    return;
                }

                if (path == "/api/ai-snapshot")
                {
                    var db = LoadDb();
                    var acc = db["account_snapshot"] as JObject ?? new JObject();
                    var md = $"# Raid F2P Live Account Snapshot ({DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC)\n"
                           + $"- **Account:** {db["meta"]?["profile_name"]} | Power: {acc["account_power"]}\n"
                           + $"- **Energy:** {acc["energy_curr"]}/{acc["energy_cap"]} | **Inbox Refills:** {acc["inbox_refills"]}\n"
                           + $"- **Silver:** {acc["silver_m"]}M | **Gems:** {acc["gems"]}\n"
                           + $"- **Shards:** {acc["shards_sacred"]}S / {acc["shards_primal"]}P / {acc["shards_void"]}V / {acc["shards_ancient"]}A / {acc["shards_mystery"]}M\n"
                           + $"- **Brews:** {acc["brews_total"]} | **Chickens:** {acc["chickens_5"]}x5*, {acc["chickens_4"]}x4*, {acc["chickens_3"]}x3* | **Tomes:** {acc["books_myth"]}M/{acc["books_leg"]}L/{acc["books_epic"]}E/{acc["books_rare"]}R\n";
                    await WriteJsonAsync(resp, 200, new { ok = true, markdown = md });
                    return;
                }

                // Static embedded web UI files
                string rel = path == "/" ? "public/index.html" : "public/" + path.TrimStart('/');
                if (EmbeddedAssets.TryGetValue(rel, out byte[]? bytes))
                {
                    await WriteBytesAsync(resp, 200, bytes, GuessContentType(rel));
                    return;
                }

                await WriteJsonAsync(resp, 404, new { ok = false, error = $"Not found: {path}" });
                return;
            }

            if (req.HttpMethod == "POST")
            {
                using var reader = new StreamReader(req.InputStream, Encoding.UTF8);
                string body = await reader.ReadToEndAsync();

                if (path == "/api/state")
                {
                    var incoming = JObject.Parse(body);
                    var current = LoadDb();
                    bool currentIsLive = current["meta"]?.Value<bool?>("is_seed_data") == false;
                    bool incomingIsSeed = incoming["meta"]?.Value<bool?>("is_seed_data") == true;
                    if (currentIsLive && incomingIsSeed)
                    {
                        await WriteJsonAsync(resp, 200, new { ok = true, skipped_stale_seed = true });
                        return;
                    }
                    SaveDbAtomic(incoming, "UI Update", recordHistory: true);
                    await WriteJsonAsync(resp, 200, new { ok = true, saved_utc = DateTime.UtcNow.ToString("o") });
                    return;
                }

                if (path == "/api/events-yaml")
                {
                    File.WriteAllText(YamlPath, body, Encoding.UTF8);
                    await WriteJsonAsync(resp, 200, new { ok = true, saved_utc = DateTime.UtcNow.ToString("o") });
                    return;
                }

                if (path == "/api/reset-seed")
                {
                    if (EmbeddedAssets.TryGetValue("data/seed_db.json", out var seedBytes))
                    {
                        var seedObj = JObject.Parse(Encoding.UTF8.GetString(seedBytes));
                        SaveDbAtomic(seedObj, "Reset Seed", recordHistory: false);
                        await WriteJsonAsync(resp, 200, seedObj);
                        return;
                    }
                    await WriteJsonAsync(resp, 404, new { ok = false, error = "seed_db.json not embedded" });
                    return;
                }

                if (path == "/api/sync/mcp")
                {
                    var (ok, msg) = await RunDirectLiveSyncOnceAsync();
                    var db = LoadDb();
                    await WriteJsonAsync(resp, 200, new
                    {
                        ok = true,
                        live_triggered = ok,
                        summary = new[] { msg },
                        errors = ok ? Array.Empty<string>() : new[] { msg },
                        db,
                    });
                    return;
                }

                if (path == "/api/accounts/switch")
                {
                    var reqObj = JObject.Parse(body);
                    string targetId = reqObj.Value<string>("id") ?? "default";
                    SelectAccountPaths(targetId);
                    await WriteJsonAsync(resp, 200, new { ok = true, active_id = ActiveAccountId, db = LoadDb(), accounts = ListAccounts() });
                    return;
                }

                if (path == "/api/sync/mirror-now")
                {
                    var db = LoadDb();
                    var (mUrl, mTok) = GetMirrorConfig(db);
                    if (string.IsNullOrEmpty(mUrl))
                    {
                        await WriteJsonAsync(resp, 400, new { ok = false, message = "Enter your Linux Mint server URL first (e.g. http://192.168.0.12:8765)." });
                        return;
                    }
                    var mirrorPayload = new JObject
                    {
                        ["source_label"] = "Direct Raid 12.x Live Mirror",
                        ["db"] = db,
                    };
                    var (mOk, mMsg) = await PushMirrorAsync(mUrl, mTok, mirrorPayload);
                    await WriteJsonAsync(resp, mOk ? 200 : 502, new { ok = mOk, message = mMsg, last_mirror_utc = LastMirrorUtc?.ToString("o") });
                    return;
                }

                if (path == "/api/desktop/show")
                {
#if WINDOWS_DESKTOP
                    if (DesktopShell.IsActive) DesktopShell.ShowMainWindow();
#endif
                    await WriteJsonAsync(resp, 200, new { ok = true });
                    return;
                }

                if (path == "/api/desktop/hud")
                {
#if WINDOWS_DESKTOP
                    if (DesktopShell.IsActive) DesktopShell.ShowHudWindow();
#endif
                    await WriteJsonAsync(resp, 200, new { ok = true });
                    return;
                }

                if (path == "/api/gear/calibrate/capture")
                {
                    var reqObj = string.IsNullOrWhiteSpace(body) ? new JObject() : JObject.Parse(body);
                    string anchor = reqObj.Value<string>("anchor") ?? "";
                    int delaySec = reqObj.Value<int?>("delay_seconds") ?? 3;
                    if (AutoEquipper == null)
                    {
                        await WriteJsonAsync(resp, 500, new { ok = false, error = "Auto-Equipper not initialized." });
                        return;
                    }
                    var (cOk, cMsg, prof) = await AutoEquipper.CaptureAnchorPointAsync(anchor, delaySec);
                    await WriteJsonAsync(resp, 200, new { ok = cOk, message = cMsg, calibration = prof });
                    return;
                }

                if (path == "/api/gear/calibrate/reset")
                {
                    var prof = AutoEquipper?.ResetCalibration();
                    await WriteJsonAsync(resp, 200, new { ok = true, message = "Reset calibration to standard 16:9 defaults.", calibration = prof });
                    return;
                }

                if (path == "/api/gear/auto-equip")
                {
                    var eqReq = JsonConvert.DeserializeObject<GearAutoEquipper.AutoEquipRequest>(body);
                    if (AutoEquipper == null || eqReq == null)
                    {
                        await WriteJsonAsync(resp, 400, new { ok = false, error = "Invalid auto-equip request." });
                        return;
                    }
                    var (eOk, eMsg) = AutoEquipper.StartAutoEquip(eqReq);
                    await WriteJsonAsync(resp, 200, new { ok = eOk, message = eMsg, status = AutoEquipper.GetStatus() });
                    return;
                }

                if (path == "/api/gear/auto-equip/abort")
                {
                    AutoEquipper?.RequestAbort("Stopped from Decision Engine UI.");
                    await WriteJsonAsync(resp, 200, new { ok = true, status = AutoEquipper?.GetStatus() });
                    return;
                }

                if (path == "/api/desktop/topmost")
                {
                    var reqObj = string.IsNullOrWhiteSpace(body) ? new JObject() : JObject.Parse(body);
                    string target = reqObj.Value<string>("target") ?? "main";
                    bool enabled = reqObj.Value<bool?>("enabled") ?? false;
#if WINDOWS_DESKTOP
                    if (DesktopShell.IsActive)
                    {
                        DesktopShell.SetTopMost(target, enabled);
                        await WriteJsonAsync(resp, 200, new { ok = true, state = DesktopShell.GetState() });
                        return;
                    }
#endif
                    await WriteJsonAsync(resp, 200, new { ok = false, desktop_app = false });
                    return;
                }

                if (path == "/api/desktop/autostart")
                {
                    var reqObj = string.IsNullOrWhiteSpace(body) ? new JObject() : JObject.Parse(body);
                    bool enabled = reqObj.Value<bool?>("enabled") ?? false;
#if WINDOWS_DESKTOP
                    if (DesktopShell.IsActive)
                    {
                        DesktopShell.SetStartWithWindows(enabled);
                        await WriteJsonAsync(resp, 200, new { ok = true, state = DesktopShell.GetState() });
                        return;
                    }
#endif
                    await WriteJsonAsync(resp, 200, new { ok = false, desktop_app = false });
                    return;
                }

                if (path == "/api/desktop/install-update")
                {
                    var reqObj = string.IsNullOrWhiteSpace(body) ? new JObject() : JObject.Parse(body);
                    string dlUrl = (reqObj.Value<string>("download_url") ?? "").Trim();
                    if (string.IsNullOrEmpty(dlUrl))
                    {
                        var check = await CheckForUpdateAsync();
                        if (!check.UpdateAvailable || string.IsNullOrEmpty(check.DownloadUrl))
                        {
                            await WriteJsonAsync(resp, 400, new { ok = false, error = check.Error ?? "No newer build available." });
                            return;
                        }
                        dlUrl = check.DownloadUrl;
                    }
                    if (!dlUrl.StartsWith(AllowedDownloadPrefix, StringComparison.OrdinalIgnoreCase)
                        || !dlUrl.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
                    {
                        await WriteJsonAsync(resp, 400, new { ok = false, error = "Invalid update download URL." });
                        return;
                    }
                    try
                    {
                        string tempExe = Path.Combine(Path.GetTempPath(), $"RaidF2PDecisionEngine-Setup-update-{DateTime.UtcNow:yyyyMMddHHmmss}.exe");
                        using var dlHttp = new HttpClient { Timeout = TimeSpan.FromMinutes(3) };
                        dlHttp.DefaultRequestHeaders.UserAgent.ParseAdd("RaidF2PDecisionEngine/1.2");
                        using (var stream = await dlHttp.GetStreamAsync(dlUrl))
                        using (var fs = File.Create(tempExe))
                        {
                            await stream.CopyToAsync(fs);
                        }
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = tempExe,
                            Arguments = "/SILENT /CLOSEAPPLICATIONS",
                            UseShellExecute = true,
                        });
                        await WriteJsonAsync(resp, 200, new { ok = true, launched = true, installer = tempExe });
#if WINDOWS_DESKTOP
                        if (DesktopShell.IsActive)
                        {
                            _ = Task.Run(async () =>
                            {
                                await Task.Delay(700);
                                DesktopShell.QuitApplication();
                            });
                        }
#endif
                        return;
                    }
                    catch (Exception ex)
                    {
                        await WriteJsonAsync(resp, 500, new { ok = false, error = ex.Message });
                        return;
                    }
                }

                if (path == "/api/sync/push")
                {
                    var pushed = JObject.Parse(body);
                    var db = LoadDb();
                    DecisionEnginePayloadBuilder.MergeIntoDb(db, pushed);
                    SaveDbAtomic(db, pushed.Value<string>("source_label") ?? "External Push", recordHistory: true);
                    await WriteJsonAsync(resp, 200, new { ok = true, synced_utc = DateTime.UtcNow.ToString("o") });
                    return;
                }

                await WriteJsonAsync(resp, 404, new { ok = false, error = $"Unknown endpoint: {path}" });
            }
        }
        catch (Exception ex)
        {
            try { await WriteJsonAsync(resp, 500, new { ok = false, error = ex.Message }); }
            catch { }
        }
    }

    private static string GuessContentType(string path) => Path.GetExtension(path).ToLowerInvariant() switch
    {
        ".html" => "text/html; charset=utf-8",
        ".css" => "text/css; charset=utf-8",
        ".js" or ".mjs" => "application/javascript; charset=utf-8",
        ".json" => "application/json; charset=utf-8",
        ".svg" => "image/svg+xml",
        ".png" => "image/png",
        ".ico" => "image/x-icon",
        ".yaml" or ".yml" => "text/yaml; charset=utf-8",
        _ => "application/octet-stream",
    };

    private static async Task WriteJsonAsync(HttpListenerResponse resp, int status, object payload)
    {
        string json = payload is JToken jt ? jt.ToString(Formatting.None) : JsonConvert.SerializeObject(payload);
        await WriteBytesAsync(resp, status, Encoding.UTF8.GetBytes(json), "application/json; charset=utf-8");
    }

    private static async Task WriteBytesAsync(HttpListenerResponse resp, int status, byte[] bytes, string contentType)
    {
        resp.StatusCode = status;
        resp.ContentType = contentType;
        resp.Headers["Cache-Control"] = "no-store";
        resp.ContentLength64 = bytes.Length;
        await resp.OutputStream.WriteAsync(bytes);
        resp.OutputStream.Close();
    }
}
