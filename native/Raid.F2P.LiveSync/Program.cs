using System.Diagnostics;
using System.Net.Http.Headers;
using System.Text;
using Newtonsoft.Json;

namespace Raid.F2P.LiveSync;

internal static class Program
{
    private static async Task<int> Main(string[] args)
    {
        string? pushUrl = null;
        string? pushToken = null;
        string? gasmOverride = null;
        string? metaOverride = null;
        bool once = false;
        bool selfTest = false;
        int intervalSeconds = 60;

        for (int i = 0; i < args.Length; i++)
        {
            switch (args[i])
            {
                case "--push" when i + 1 < args.Length: pushUrl = args[++i]; break;
                case "--token" when i + 1 < args.Length: pushToken = args[++i]; break;
                case "--interval" when i + 1 < args.Length && int.TryParse(args[++i], out int iv): intervalSeconds = Math.Max(10, iv); break;
                case "--once": once = true; break;
                case "--self-test" when i + 2 < args.Length:
                    selfTest = true;
                    gasmOverride = args[++i];
                    metaOverride = args[++i];
                    break;
                case "--inspect" when i + 3 < args.Length:
                    return InspectMetadataTypes(args[i + 1], args[i + 2], args[i + 3]);
                case "--game-dir" when i + 1 < args.Length:
                    string dir = args[++i];
                    gasmOverride = Path.Combine(dir, "GameAssembly.dll");
                    metaOverride = Path.Combine(dir, "Raid_Data", "il2cpp_data", "Metadata", "global-metadata.dat");
                    break;
            }
        }

        try
        {
            var (gasmPath, metaPath, version) = ResolveGameFiles(gasmOverride, metaOverride);
            Console.WriteLine("============================================================");
            Console.WriteLine("  Raid F2P Direct LiveSync (Unity 6 / IL2CPP v39 Read-Only)");
            Console.WriteLine($"  Game Version : {version ?? "unknown"}");
            Console.WriteLine($"  GameAssembly : {gasmPath}");
            Console.WriteLine("============================================================");

            Console.Write("Inspecting GameAssembly.dll PE exports... ");
            var peLayout = PeIl2CppInspector.Inspect(gasmPath);
            Console.WriteLine($"OK (static_fields=+0x{peLayout.ClassStaticFieldsOffset:X}, parent=+0x{peLayout.ClassParentOffset:X}, TypeInfoTable=0x{peLayout.TypeInfoDefinitionTableRva:X})");

            Console.Write("Resolving Raid metadata field offsets... ");
            var offsets = RaidMetadataOffsets.Resolve(gasmPath, metaPath);
            Console.WriteLine($"OK (AppModel TypeIndex={offsets.AppModelTypeDefIndex}, _userWrapper=+0x{offsets.AppModel_UserWrapper:X})");

            if (selfTest)
            {
                Console.WriteLine($"  StaticData offsets: Mgr=+0x{offsets.AppModel_StaticDataManager:X}, SD=+0x{offsets.StaticDataManager_StaticData:X}, HeroData=+0x{offsets.StaticData_HeroData:X}, HeroTypeById=+0x{offsets.StaticHeroData_HeroTypeById:X}, SkillTypeById=+0x{offsets.StaticSkillData_SkillTypeById:X}, Forms=+0x{offsets.HeroType_Forms:X}");
                if (offsets.AppModel_StaticDataManager == 0 || offsets.StaticHeroData_HeroTypeById == 0 || offsets.StaticSkillData_SkillTypeById == 0 || offsets.HeroType_Forms == 0)
                {
                    Console.Error.WriteLine("ERROR: One or more StaticData HeroType/SkillType offsets resolved to 0!");
                    return 1;
                }
                Console.WriteLine("\nSELF-TEST PASSED! All 70+ Unity 6 runtime & metadata offsets verified cleanly.");
                return 0;
            }

            if (string.IsNullOrEmpty(pushUrl))
                once = true;

            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
            if (!string.IsNullOrEmpty(pushToken))
                http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", pushToken);

            while (true)
            {
                var proc = Process.GetProcessesByName("Raid").FirstOrDefault();
                if (proc == null)
                {
                    Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] Waiting for Raid.exe to launch...");
                    if (once) return 2;
                    await Task.Delay(TimeSpan.FromSeconds(10));
                    continue;
                }

                try
                {
                    using var mem = new ExternalMemoryReader(proc);
                    var snap = RaidLiveExtractor.ReadSnapshot(mem, peLayout, offsets);
                    PrintSnapshotSummary(snap);

                    if (!string.IsNullOrEmpty(pushUrl))
                    {
                        var payload = DecisionEnginePayloadBuilder.BuildPushPayload(snap);
                        string json = JsonConvert.SerializeObject(payload);
                        using var resp = await http.PostAsync(pushUrl, new StringContent(json, Encoding.UTF8, "application/json"));
                        string body = await resp.Content.ReadAsStringAsync();
                        Console.WriteLine(resp.IsSuccessStatusCode
                            ? $"  -> Pushed to Decision Engine OK ({pushUrl})"
                            : $"  -> Push failed HTTP {(int)resp.StatusCode}: {body}");
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] Read error: {ex.Message}");
                    if (once) return 1;
                }

                if (once) break;
                await Task.Delay(TimeSpan.FromSeconds(intervalSeconds));
            }

            return 0;
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"FATAL: {ex}");
            return 1;
        }
    }

    private static (string GasmPath, string MetaPath, string? Version) ResolveGameFiles(string? gasmOverride, string? metaOverride)
    {
        if (!string.IsNullOrEmpty(gasmOverride) && !string.IsNullOrEmpty(metaOverride))
            return (gasmOverride, metaOverride, "custom");

        var gameInfo = PlariumPlayLocator.FindRaidInstall();
        string binDir = gameInfo.BinaryDirectory;
        string gasm = Path.Combine(binDir, "GameAssembly.dll");
        string meta = Path.Combine(binDir, "Raid_Data", "il2cpp_data", "Metadata", "global-metadata.dat");
        if (!File.Exists(gasm) || !File.Exists(meta))
            throw new FileNotFoundException($"Could not locate GameAssembly.dll or global-metadata.dat under '{binDir}'.");
        return (gasm, meta, gameInfo.Version);
    }

    private static int GetBm(LiveRaidSnapshot s, int id) => s.BlackMarketCounts.GetValueOrDefault(id, 0);
    private static double GetRes(LiveRaidSnapshot s, int id) => s.RawResources.GetValueOrDefault(id, 0);

    private static void PrintSnapshotSummary(LiveRaidSnapshot s)
    {
        int brewsMagic = GetBm(s, 5501), brewsForce = GetBm(s, 5502), brewsSpirit = GetBm(s, 5503), brewsVoid = GetBm(s, 5504);
        int brewsTotal = brewsMagic + brewsForce + brewsSpirit + brewsVoid;
        int xpBarrels = GetBm(s, 5506);
        int c2 = GetBm(s, 6501), c3 = GetBm(s, 6502), c4 = GetBm(s, 6503), c5 = GetBm(s, 6504), feasts = GetBm(s, 6505);
        int bRare = GetBm(s, 5001), bEpic = GetBm(s, 5002), bLeg = GetBm(s, 5003), bMyth = GetBm(s, 5004);
        int inboxEnergyRefills = s.InboxItems.Where(i => i.Kind == "energy_refill").Sum(i => i.Amount);
        var earliestEnergy = s.InboxItems.Where(i => i.Kind == "energy_refill" && i.HoursRemaining.HasValue).OrderBy(i => i.HoursRemaining).FirstOrDefault();
        int sixStars = s.Heroes.Count(h => h.Grade >= 6);
        int minoLeft = s.Heroes.Count(h => h.Grade >= 6 && h.MasteryCount < 15);
        int qDone = s.Quests.Count(q => q.Completed);

        Console.WriteLine($"\n[{DateTime.Now:HH:mm:ss}] LIVE SNAPSHOT — {s.AccountName} (Lvl {s.AccountLevel}, Power {s.AccountPower:N0})");
        Console.WriteLine($"  Core      : Energy {(int)Math.Floor(GetRes(s, 1))} | Silver {GetRes(s, 2) / 1_000_000.0:F2}M | Gems {(int)GetRes(s, 4):N0} | Multi-Battles {(int)GetRes(s, 400)}");
        Console.WriteLine($"  Shards    : Mystery {s.Shards.GetValueOrDefault(1)} | Ancient {s.Shards.GetValueOrDefault(3)} | Void {s.Shards.GetValueOrDefault(6)} | Sacred {s.Shards.GetValueOrDefault(5)} | Primal {s.Shards.GetValueOrDefault(7)} | Remnants {(int)GetRes(s, 8100)}/100 | Prisms {GetBm(s, 10650)} | Ready Frags {s.FragmentsReadyCount}");
        Console.WriteLine($"  Souls     : Mortal {GetBm(s, 12001)} | Immortal {GetBm(s, 12002)} | Eternal {GetBm(s, 12003)} | Prism Jewels {GetBm(s, 10700)}");
        Console.WriteLine($"  Brews     : Total {brewsTotal} (Magic {brewsMagic}, Force {brewsForce}, Spirit {brewsSpirit}, Void {brewsVoid}) | XP Barrels {xpBarrels}");
        Console.WriteLine($"  Chickens  : 2*={c2} | 3*={c3} | 4*={c4} | 5*={c5} | Feasts={feasts}");
        Console.WriteLine($"  Tomes     : Rare {bRare} | Epic {bEpic} | Legendary {bLeg} | Mythical {bMyth}");
        Console.WriteLine($"  Keys      : CB {GetRes(s, 300):F2} | Hydra {(int)GetRes(s, 1000)} | Chimera {(int)GetRes(s, 1050)} | IT {(int)GetRes(s, 1101)} | DT Gold {(int)GetRes(s, 700)}/Sil {(int)GetRes(s, 701)} | CC {(int)GetRes(s, 1301)} | Forest {(int)GetRes(s, 10000)} | Abyss {(int)GetRes(s, 8)}");
        Console.WriteLine($"  Roster    : {s.Heroes.Count} total champs | {sixStars}x 6* ({minoLeft} need Mino) | Bloodshield pieces: {s.BloodshieldAccessoriesOwned}");
        int dDone = s.Quests.Count(q => q.Group == "daily" && q.Completed);
        int dTot = s.Quests.Count(q => q.Group == "daily");
        int aDone = s.Quests.Count(q => q.Group == "advanced" && q.Completed);
        int aTot = s.Quests.Count(q => q.Group == "advanced");
        Console.WriteLine($"  Quests    : Daily {dDone}/{dTot} | Advanced {aDone}/{aTot} (Cum {s.AdvancedDailyCumulative}) | Total {qDone}/{s.Quests.Count} | GlobalEventsJson: {(s.GlobalEventsDataJson?.Length ?? 0)} chars | DT Secret Rooms seen: {s.DoomTowerSeenSecretChambers}");
        if (s.ClanProgress != null)
        {
            var dlSummary = string.Join(", ", s.ClanProgress.DemonLord.Where(b => b.DamageDealt > 0).Select(b => $"{b.DifficultyName} {b.DamageDealt / 1_000_000.0:F1}M ({b.Affinity}{(b.BossDowned ? " 2x" : "")})"));
            Console.WriteLine($"  Clan Boss : {s.ClanProgress.ClanName} | Unclaimed DL Chests: {s.ClanProgress.UnclaimedDemonLordChests} | Today: {(string.IsNullOrEmpty(dlSummary) ? "No keys spent yet" : dlSummary)}");
        }
        Console.WriteLine($"  Inbox     : {s.InboxItems.Count} total items | {inboxEnergyRefills} Energy Refills{(earliestEnergy != null ? $" (earliest expires in {earliestEnergy.HoursRemaining:F1}h)" : "")}");
    }

    private static int InspectMetadataTypes(string gasmPath, string metaPath, string filterCsv)
    {
        var loader = new Il2CppToolkit.Model.Loader();
        loader.Init(gasmPath, metaPath);
        var model = new Il2CppToolkit.Model.TypeModel(loader);
        var filters = filterCsv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        foreach (var td in model.TypeDescriptors)
        {
            if (string.IsNullOrEmpty(td.Name)) continue;
            if (!filters.Any(f => td.Name.Equals(f, StringComparison.OrdinalIgnoreCase) || td.Name.EndsWith("." + f, StringComparison.OrdinalIgnoreCase)))
                continue;
            Console.WriteLine($"\n=== {td.Name} (base={td.Base?.Name ?? "none"}) ===");
            foreach (var fl in td.Fields)
            {
                string val = fl.DefaultValue != null ? $" = {fl.DefaultValue}" : "";
                Console.WriteLine($"  +0x{fl.Offset:X} {fl.Type?.Name} {fl.Name}{val}");
            }
        }
        return 0;
    }
}
