using Newtonsoft.Json.Linq;

namespace Raid.F2P.LiveSync;

/// <summary>
/// Converts a LiveRaidSnapshot into the exact Decision Engine db/sync payload format
/// used by both the Linux Mint server (/api/sync/push) and the standalone Windows Decision Engine.
/// </summary>
public static class DecisionEnginePayloadBuilder
{
    private static int GetBm(LiveRaidSnapshot s, int id) => s.BlackMarketCounts.GetValueOrDefault(id, 0);
    private static double GetRes(LiveRaidSnapshot s, int id) => s.RawResources.GetValueOrDefault(id, 0);

    public static object BuildPushPayload(LiveRaidSnapshot s)
    {
        int brewsMagic = GetBm(s, 5501), brewsForce = GetBm(s, 5502), brewsSpirit = GetBm(s, 5503), brewsVoid = GetBm(s, 5504);
        int brewsTotal = brewsMagic + brewsForce + brewsSpirit + brewsVoid;
        int inboxEnergyRefills = s.InboxItems.Where(i => i.Kind == "energy_refill").Sum(i => i.Amount);

        var expiringSoon = s.InboxItems
            .Where(i => i.HoursRemaining.HasValue && i.HoursRemaining.Value > 0 && i.HoursRemaining.Value <= 240)
            .OrderBy(i => i.HoursRemaining)
            .Take(25)
            .Select(i => new
            {
                id = i.Id,
                kind = i.Kind,
                label = i.Label,
                amount = i.Amount,
                hours_remaining = i.HoursRemaining,
                valid_till_utc = i.ValidTillUtc?.ToString("o"),
            })
            .ToList();

        // Food pipeline calculation (unlocked Common/Uncommon/food Rares maxed at 2*, 3*, 4*, or 5* food)
        bool IsFoodHero(LiveHeroEntry h) => !h.Locked && (h.Rarity <= 2 || (h.Rarity == 3 && h.Grade <= 5 && h.MasteryCount == 0 && h.BooksInvested == 0));
        int food2Max = s.Heroes.Count(h => IsFoodHero(h) && h.Grade == 2 && h.Level >= 20);
        int food3Max = s.Heroes.Count(h => IsFoodHero(h) && h.Grade == 3 && h.Level >= 30);
        int food4Max = s.Heroes.Count(h => IsFoodHero(h) && h.Grade == 4 && h.Level >= 40);
        int food5Ready = s.Heroes.Count(h => IsFoodHero(h) && h.Grade == 5);

        // Repeatable Champ Chase Fusion ingredients (Broadmaw 350 pts / Relickeeper 250 pts)
        object CountIng(string name, int minGrade, int minLvl, int minAsc)
        {
            int owned = 0, prepped = 0;
            foreach (var h in s.Heroes)
            {
                if (string.Equals(h.Name.Trim(), name, StringComparison.OrdinalIgnoreCase))
                {
                    owned++;
                    if (h.Grade >= minGrade && h.Level >= minLvl && h.Ascension >= minAsc)
                        prepped++;
                }
            }
            return new { name, owned, prepped };
        }

        int GetOwned(dynamic o) => (int)o.owned;
        int GetPrepped(dynamic o) => (int)o.prepped;

        var bmIngs = new dynamic[]
        {
            CountIng("Huntress", 3, 30, 3),
            CountIng("Bloodhorn", 3, 30, 3),
            CountIng("Arbalester", 3, 30, 3),
            CountIng("Rockbeast", 3, 30, 3),
        };
        var justSubs = new dynamic[]
        {
            CountIng("Executioner", 3, 30, 3),
            CountIng("Templar", 3, 30, 3),
            CountIng("Sorceress", 3, 30, 3),
            CountIng("Heiress", 3, 30, 3),
        };
        var rkIngs = new dynamic[]
        {
            CountIng("Justiciar", 4, 40, 4),
            CountIng("Warmaiden", 4, 40, 4),
            CountIng("Diabolist", 4, 40, 4),
            CountIng("Spirithost", 4, 40, 4),
        };

        int bmOwned = bmIngs.Min(x => GetOwned(x));
        int bmReady = bmIngs.Min(x => GetPrepped(x));
        int justOwned = justSubs.Min(x => GetOwned(x));
        int justReady = justSubs.Min(x => GetPrepped(x));
        int rkOwned = new[] { GetOwned(rkIngs[0]) + justOwned, GetOwned(rkIngs[1]), GetOwned(rkIngs[2]), GetOwned(rkIngs[3]) }.Min();
        int rkReady = new[] { GetPrepped(rkIngs[0]), GetPrepped(rkIngs[1]), GetPrepped(rkIngs[2]), GetPrepped(rkIngs[3]) }.Min();

        // Roster champions (5* Lv50+ or 6*)
        string RarityName(int r) => r switch { 1 => "Common", 2 => "Uncommon", 3 => "Rare", 4 => "Epic", 5 => "Legendary", 6 => "Mythical", _ => "Unknown" };
        var rosterChampions = s.Heroes
            .Where(h => h.Grade >= 6 || (h.Grade == 5 && h.Level >= 50 && h.Rarity >= 3))
            .OrderByDescending(h => h.Grade)
            .ThenByDescending(h => h.Level)
            .ThenByDescending(h => h.Rarity)
            .Select(h =>
            {
                bool masteriesDone = h.MasteryCount >= 15;
                var tags = new List<string>();
                if (h.Grade >= 6 && !masteriesDone) tags.Add("minotaur_queue");
                return new
                {
                    champ_id = h.Id,
                    name = h.Name,
                    rarity = RarityName(h.Rarity),
                    rank = h.Grade,
                    level = h.Level,
                    ascension = h.Ascension,
                    masteries_done = masteriesDone,
                    mastery_count = h.MasteryCount,
                    books_invested = h.BooksInvested,
                    role_tags = tags,
                };
            })
            .ToList();

        // Live Quests summary (structured into groups matching rulesEngine.js + app.js)
        var questGroups = new List<object>();
        foreach (var (grpKey, grpLabel) in new[] { ("daily", "Daily Quests"), ("advanced", "Advanced Quests"), ("weekly", "Weekly Quests"), ("monthly", "Monthly Quests") })
        {
            var items = s.Quests.Where(q => q.Group == grpKey).ToList();
            if (items.Count == 0) continue;
            var readyItems = items.Where(q => q.ReadyToClaim).ToList();
            var remItems = items.Where(q => !q.Completed).ToList();
            var claimedItems = items.Where(q => q.Claimed).ToList();
            questGroups.Add(new
            {
                group = grpKey,
                label = grpLabel,
                completed = items.Count(q => q.Completed),
                claimed = claimedItems.Count,
                readyToClaim = readyItems.Count,
                remaining = remItems.Count,
                total = items.Count,
                readyToClaimQuests = readyItems.Select(q => q.Name).ToList(),
                remainingQuests = remItems.Select(q => q.Name).ToList(),
                quests = items.Select(q => new
                {
                    id = q.QuestId,
                    name = q.Name,
                    description = q.Description,
                    completed = q.Completed,
                    readyToClaim = q.ReadyToClaim,
                    claimed = q.Claimed,
                    status = q.Claimed ? "claimed" : (q.ReadyToClaim ? "ready_to_claim" : "in_progress"),
                }).ToList(),
            });
        }

        var dailyQuests = s.Quests.Where(q => q.Group == "daily").ToList();
        var advQuests = s.Quests.Where(q => q.Group == "advanced").ToList();
        object? liveQuests = questGroups.Count > 0 ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            source = "Direct Raid 12.x",
            adv_cumulative = s.AdvancedDailyCumulative > 0 ? (int?)s.AdvancedDailyCumulative : null,
            daily_done = dailyQuests.Count(q => q.Completed),
            daily_total = dailyQuests.Count,
            advanced_done = advQuests.Count(q => q.Completed),
            advanced_total = advQuests.Count,
            groups = questGroups,
            quests = s.Quests.Select(q => new
            {
                id = q.QuestId,
                category = q.Group,
                name = q.Name,
                completed = q.Completed,
                readyToClaim = q.ReadyToClaim,
                claimed = q.Claimed,
            }).ToList(),
        } : null;

        // Live Borgoth / Assets summary
        object liveBorgothAssets = new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            bloodshield_owned = s.BloodshieldAccessoriesOwned,
            total_heroes_scanned = s.Heroes.Count,
            six_star_count = s.Heroes.Count(h => h.Grade >= 6),
        };

        object? liveCcFusions = s.Heroes.Count > 0 ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            total_rares_scanned = s.Heroes.Count(h => h.Rarity == 3),
            broadmaw_ingredients = bmIngs,
            broadmaw_sets_owned = bmOwned,
            broadmaw_sets_ready = bmReady,
            justiciar_sub_ings = justSubs,
            justiciar_craftable = justOwned,
            justiciar_craft_ready = justReady,
            relickeeper_ingredients = rkIngs,
            relickeeper_sets_owned = rkOwned,
            relickeeper_sets_ready = rkReady,
        } : null;

        return new
        {
            source_label = "Raid.F2P.LiveSync (Direct Unity 6 Memory — All)",
            db = new
            {
                meta = new
                {
                    profile_name = $"{s.AccountName} (Lvl {s.AccountLevel} Direct Live)",
                    plarium_global_id = s.PlariumGlobalId,
                },
                account_snapshot = new
                {
                    account_level = s.AccountLevel,
                    account_power = s.AccountPower,
                    energy_curr = (int)Math.Floor(GetRes(s, 1)),
                    energy_cap = Math.Min(130, 70 + s.AccountLevel),
                    silver_m = Math.Round(GetRes(s, 2) / 1_000_000.0, 2),
                    gems = (int)Math.Round(GetRes(s, 4)),
                    auto_battle_tickets = (int)Math.Round(GetRes(s, 400)),
                    arena_tokens = (int)Math.Round(GetRes(s, 3)),
                    tta_tokens = (int)Math.Round(GetRes(s, 6)),
                    live_arena_tokens = (int)Math.Round(GetRes(s, 7)),
                    tta_gold_bars = (int)Math.Round(GetRes(s, 5)),
                    arena_medals_gold = (int)Math.Round(GetRes(s, 203)),
                    cb_keys_float = Math.Round(GetRes(s, 300), 2),
                    cb_keys_remaining = (int)Math.Floor(GetRes(s, 300)),
                    hydra_keys_remaining = (int)Math.Round(GetRes(s, 1000)),
                    chimera_keys_remaining = (int)Math.Round(GetRes(s, 1050)),
                    iron_twins_keys = (int)Math.Round(GetRes(s, 1101)),
                    dt_gold_keys_today = (int)Math.Round(GetRes(s, 700)),
                    dt_silver_keys_today = (int)Math.Round(GetRes(s, 701)),
                    cursed_city_keys = (int)Math.Round(GetRes(s, 1301)),
                    distorted_energy = (int)Math.Round(GetRes(s, 10000)),
                    abyss_keys = (int)Math.Round(GetRes(s, 8)),
                    magisteel = (int)Math.Round(GetRes(s, 601)),
                    corehammer = (int)Math.Round(GetRes(s, 602)),
                    mythical_dust = (int)Math.Round(GetRes(s, 3000)),
                    alliance_coin = (int)Math.Round(GetRes(s, 800)),
                    soulstone_mortal = GetBm(s, 12001),
                    soulstone_immortal = GetBm(s, 12002),
                    soulstone_eternal = GetBm(s, 12003),
                    soul_coins_mortal = (int)Math.Round(GetRes(s, 1111)),
                    soul_coins_immortal = (int)Math.Round(GetRes(s, 1112)),
                    soul_coins_eternal = (int)Math.Round(GetRes(s, 1113)),
                    essence_immortal = (int)Math.Round(GetRes(s, 1121)),
                    essence_eternal = (int)Math.Round(GetRes(s, 1122)),
                    oil_lesser = (int)Math.Round(GetRes(s, 7001)),
                    oil_greater = (int)Math.Round(GetRes(s, 7002)),
                    oil_superior = (int)Math.Round(GetRes(s, 7003)),
                    extract_lesser = (int)Math.Round(GetRes(s, 7011)),
                    extract_greater = (int)Math.Round(GetRes(s, 7012)),
                    extract_superior = (int)Math.Round(GetRes(s, 7013)),
                    shards_mystery = s.Shards.GetValueOrDefault(1),
                    mysteries_synced_live = true,
                    shards_ancient = s.Shards.GetValueOrDefault(3),
                    shards_sacred = s.Shards.GetValueOrDefault(5),
                    shards_void = s.Shards.GetValueOrDefault(6),
                    shards_primal = s.Shards.GetValueOrDefault(7),
                    remnant_fragments = (int)Math.Round(GetRes(s, 8100)),
                    prism_crystals = GetBm(s, 10650),
                    prism_jewels = GetBm(s, 10700),
                    fragments_ready_count = s.FragmentsReadyCount,
                    adv_quest_cumulative = s.AdvancedDailyCumulative > 0 ? (int?)s.AdvancedDailyCumulative : null,
                    potions_synced_live = true,
                    potions = new Dictionary<string, object>
                    {
                        ["magic"] = new { lesser = (int)GetRes(s, 101), greater = (int)GetRes(s, 102), superior = (int)GetRes(s, 103) },
                        ["force"] = new { lesser = (int)GetRes(s, 111), greater = (int)GetRes(s, 112), superior = (int)GetRes(s, 113) },
                        ["spirit"] = new { lesser = (int)GetRes(s, 121), greater = (int)GetRes(s, 122), superior = (int)GetRes(s, 123) },
                        ["void"] = new { lesser = (int)GetRes(s, 131), greater = (int)GetRes(s, 132), superior = (int)GetRes(s, 133) },
                        ["arcane"] = new { lesser = (int)GetRes(s, 141), greater = (int)GetRes(s, 142), superior = (int)GetRes(s, 143) },
                    },
                    food_synced_live = s.Heroes.Count > 0,
                    food_2_max = food2Max,
                    food_3_max = food3Max,
                    food_4_max = food4Max,
                    food_5_ready = food5Ready,
                    brews_synced_live = true,
                    brews_total = brewsTotal,
                    brews_magic = brewsMagic,
                    brews_force = brewsForce,
                    brews_spirit = brewsSpirit,
                    brews_void = brewsVoid,
                    xp_barrels = GetBm(s, 5506),
                    chickens_2 = GetBm(s, 6501),
                    chickens_3 = GetBm(s, 6502),
                    chickens_4 = GetBm(s, 6503),
                    chickens_5 = GetBm(s, 6504),
                    feasts = GetBm(s, 6505),
                    tomes_synced_live = true,
                    books_rare = GetBm(s, 5001),
                    books_epic = GetBm(s, 5002),
                    books_leg = GetBm(s, 5003),
                    books_myth = GetBm(s, 5004),
                    inbox_synced_live = true,
                    inbox_refills = inboxEnergyRefills,
                    inbox_total_items = s.InboxItems.Count,
                    inbox_expiring_soon = expiringSoon,
                    gear_backlog_12_15 = s.GearBacklogScanned ? (int?)s.GearBacklog12To15 : null,
                    gear_backlog_synced_live = s.GearBacklogScanned,
                    dt_stage_indicator = s.DoomTowerStageIndicator,
                    dt_secret_rooms_seen = s.DoomTowerSeenSecretChambers,
                    snapshot_utc = s.SnapshotUtc.ToString("o"),
                },
                roster_champions = rosterChampions,
                live_quests = liveQuests,
                live_borgoth_assets = liveBorgothAssets,
                live_cc_fusions = liveCcFusions,
            }
        };
    }

    public static void MergeIntoDb(JObject db, JObject pushedPayload)
    {
        var pushedDb = pushedPayload["db"] as JObject ?? pushedPayload;
        var incomingAcc = pushedDb["account_snapshot"] as JObject;
        if (db["account_snapshot"] is not JObject targetAcc)
        {
            targetAcc = new JObject();
            db["account_snapshot"] = targetAcc;
        }

        if (incomingAcc != null)
        {
            foreach (var prop in incomingAcc.Properties())
            {
                if (prop.Value.Type == JTokenType.Null) continue;
                targetAcc[prop.Name] = prop.Value.DeepClone();
            }

            if (targetAcc["manual_bank_verified"] is not JObject verified)
            {
                verified = new JObject();
                targetAcc["manual_bank_verified"] = verified;
            }
            if (incomingAcc.Value<bool?>("potions_synced_live") == true) verified["potions"] = true;
            if (incomingAcc.Value<bool?>("mysteries_synced_live") == true) verified["mysteries"] = true;
            if (incomingAcc.Value<bool?>("brews_synced_live") == true) { verified["brews_chickens"] = true; verified["vault"] = true; }
            if (incomingAcc.Value<bool?>("tomes_synced_live") == true) verified["tomes"] = true;
            if (incomingAcc.Value<bool?>("inbox_synced_live") == true) verified["inbox"] = true;
        }

        foreach (string key in new[] { "calendar_events", "live_quests", "live_clan_progress", "live_borgoth_assets", "live_cc_fusions" })
        {
            if (pushedDb[key] != null && pushedDb[key]!.Type != JTokenType.Null)
                db[key] = pushedDb[key]!.DeepClone();
        }

        // Merge roster while preserving manual overrides (masteries_done / has_bloodshield)
        if (pushedDb["roster_champions"] is JArray incomingRoster && incomingRoster.Count > 0)
        {
            var overrides = db["roster_overrides"] as JObject ?? new JObject();
            var merged = new JArray();
            foreach (var chTok in incomingRoster)
            {
                if (chTok is not JObject ch) continue;
                var clone = (JObject)ch.DeepClone();
                string nameKey = (clone.Value<string>("name") ?? "").Trim().ToLowerInvariant();
                string idKey = (clone["champ_id"]?.ToString() ?? "").Trim();
                var ov = overrides[nameKey] as JObject ?? overrides[idKey] as JObject;
                if (ov != null)
                {
                    if (ov["masteries_done"] != null) clone["masteries_done"] = ov["masteries_done"]!.DeepClone();
                    if (ov["has_bloodshield"] != null) clone["has_bloodshield"] = ov["has_bloodshield"]!.DeepClone();
                }
                merged.Add(clone);
            }
            db["roster_champions"] = merged;
        }

        if (db["meta"] is not JObject meta)
        {
            meta = new JObject();
            db["meta"] = meta;
        }
        if (pushedDb["meta"]?["profile_name"] != null)
            meta["profile_name"] = pushedDb["meta"]!["profile_name"]!.DeepClone();
        if (pushedDb["meta"]?["plarium_global_id"] != null)
            meta["plarium_global_id"] = pushedDb["meta"]!["plarium_global_id"]!.DeepClone();
        meta["is_seed_data"] = false;
        meta["last_updated_utc"] = DateTime.UtcNow.ToString("o");
        meta["last_sync_source"] = pushedPayload.Value<string>("source_label") ?? "Raid.F2P.LiveSync (Direct)";
    }
}
