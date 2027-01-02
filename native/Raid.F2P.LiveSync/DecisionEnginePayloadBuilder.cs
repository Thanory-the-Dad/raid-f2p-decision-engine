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

        // Roster champions (5* Lv50+ or 6*) + Unbuilt Build Candidates (best copy of every Rare/Epic/Leg/Myth < 6* across Roster & Vaults!)
        string RarityName(int r) => r switch { 1 => "Common", 2 => "Uncommon", 3 => "Rare", 4 => "Epic", 5 => "Legendary", 6 => "Mythical", _ => "Unknown" };
        string ElemName(int e) => e switch { 1 => "Magic", 2 => "Force", 3 => "Spirit", 4 => "Void", _ => "Unknown" };
        string RoleName(int r) => r switch { 0 => "Attack", 1 => "Defense", 2 => "HP", 3 => "Support", _ => "Unknown" };
        string FactionName(int f) => f switch
        {
            1 => "Banner Lords", 2 => "High Elves", 3 => "Sacred Order", 4 => "Coven of Magi",
            5 => "Ogryn Tribes", 6 => "Lizardmen", 7 => "Skinwalkers", 8 => "Orcs",
            9 => "Demonspawn", 10 => "Undead Hordes", 11 => "Dark Elves", 12 => "Knights Revenant",
            13 => "Barbarians", 14 => "Sylvan Watchers", 15 => "Shadowkin", 16 => "Dwarves",
            17 => "Olympians", _ => $"Faction #{f}"
        };

        object ProjectHero(LiveHeroEntry h)
        {
            bool masteriesDone = h.MasteryCount >= 15;
            var tags = new List<string>(h.KitTags);
            if (h.Grade >= 6 && !masteriesDone) tags.Add("minotaur_queue");
            int booksLeft = Math.Max(0, h.BooksTotal - h.BooksInvested);
            int bookedPct = h.BooksTotal > 0 ? Math.Min(100, (int)Math.Round(100.0 * h.BooksInvested / h.BooksTotal)) : 0;
            return new
            {
                champ_id = h.Id,
                name = h.Name,
                rarity = RarityName(h.Rarity),
                affinity = ElemName(h.Element),
                role = RoleName(h.Role),
                faction = FactionName(h.Fraction),
                faction_id = h.Fraction,
                rank = h.Grade,
                level = h.Level,
                ascension = h.Ascension,
                awakening = h.Awakening,
                empower = h.EmpowerLevel,
                in_vault = h.InStorage || h.InBathhouse,
                vault_type = h.InBathhouse ? "Reserve Vault" : (h.InStorage ? "Master Vault" : "Roster"),
                masteries_done = masteriesDone,
                mastery_count = h.MasteryCount,
                mastery_ids = h.MasteryIds,
                equipped_gear_count = h.EquippedGearCount,
                max_gear_slots = h.MaxGearSlots,
                equipped_artifact_ids = h.EquippedArtifactIds,
                is_fully_equipped = h.EquippedGearCount >= h.MaxGearSlots,
                has_bloodshield = h.HasBloodshield,
                equipped_sets = h.EquippedSets,
                base_speed = h.BaseSpeed,
                base_stats = new
                {
                    hp = h.BaseHp,
                    atk = h.BaseAtk,
                    def = h.BaseDef,
                    hp60 = h.BaseHp60,
                    atk60 = h.BaseAtk60,
                    def60 = h.BaseDef60,
                    spd = h.BaseSpeed,
                    acc = h.BaseAcc,
                    res = h.BaseRes,
                    cr = h.BaseCr,
                    cd = h.BaseCd,
                },
                current_stats = new
                {
                    speed = h.EquippedSpeed,
                    acc = h.EquippedAcc,
                    res = h.EquippedRes,
                    crit_rate = h.EquippedCritRate,
                    crit_dmg = h.EquippedCritDmg,
                    sets = h.EquippedSets,
                    gear_count = h.EquippedGearCount,
                    max_slots = h.MaxGearSlots,
                    synced_utc = s.SnapshotUtc.ToString("o"),
                },
                books_invested = h.BooksInvested,
                books_total = h.BooksTotal,
                books_left = booksLeft,
                booked_pct = bookedPct,
                cooldown_books_left = h.CooldownBooksLeft,
                a2_cd_left = h.A2CooldownLeft,
                a3_cd_left = h.A3CooldownLeft,
                skill_cd_details = h.SkillCdDetails,
                has_aura = h.HasAura,
                kit_tags = h.KitTags,
                multipliers = h.Multipliers,
                raw_skill_effects = h.RawSkillEffects,
                role_tags = tags.Distinct().ToList(),
            };
        }

        var rosterChampions = s.Heroes
            .Where(h => h.Grade >= 6 || (h.Grade == 5 && h.Level >= 50 && h.Rarity >= 3))
            .OrderByDescending(h => h.Grade)
            .ThenByDescending(h => h.Level)
            .ThenByDescending(h => h.Rarity)
            .Select(ProjectHero)
            .ToList();

        // Build Candidates: deduplicated best copy of every unbuilt Epic/Leg/Myth (and Notable/High-Awakening/Starter Rares) < 6* not already built at 6*
        var sixStarNames = new HashSet<string>(
            s.Heroes.Where(h => h.Grade >= 6).Select(h => h.Name.Trim()),
            StringComparer.OrdinalIgnoreCase);

        var buildCandidates = s.Heroes
            .Where(h => h.Grade < 6 && h.Rarity >= 3 && !sixStarNames.Contains(h.Name.Trim()))
            .GroupBy(h => h.Name.Trim(), StringComparer.OrdinalIgnoreCase)
            .Select(g => g.OrderByDescending(x => x.Grade).ThenByDescending(x => x.Level).ThenByDescending(x => x.Awakening).ThenByDescending(x => x.BooksInvested).First())
            .Where(h => h.Rarity >= 4 || h.Awakening >= 2 || h.Grade >= 4 || h.Level >= 30 || h.Locked || h.Element == 4)
            .OrderByDescending(h => h.Rarity)
            .ThenByDescending(h => h.Grade)
            .ThenByDescending(h => h.Awakening)
            .ThenByDescending(h => h.Level)
            .Take(80)
            .Select(ProjectHero)
            .ToList();

        // Live Quests summary (structured into groups + reward totals matching rulesEngine.js + app.js)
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
                    count_collected = q.CountCollected,
                    count_required = q.CountRequired,
                    completed = q.Completed,
                    readyToClaim = q.ReadyToClaim,
                    claimed = q.Claimed,
                    status = q.Claimed ? "claimed" : (q.ReadyToClaim ? "ready_to_claim" : "in_progress"),
                    rewards = new
                    {
                        energy = q.Rewards.Energy,
                        energy_refills = q.Rewards.EnergyRefills,
                        cb_keys = q.Rewards.CbKeys,
                        fw_keys = q.Rewards.FwKeys,
                        dt_silver_keys = q.Rewards.DtSilverKeys,
                        arena_refills = q.Rewards.ArenaRefills,
                        tta_refills = q.Rewards.TtaRefills,
                        gems = q.Rewards.Gems,
                        labels = q.Rewards.Labels,
                    },
                }).ToList(),
            });
        }

        object SummarizeQuestRewards(IEnumerable<LiveQuestEntry> list)
        {
            var arr = list.ToList();
            int eCap = Math.Min(130, 70 + s.AccountLevel);
            int flatE = arr.Sum(q => q.Rewards.Energy);
            int refE = arr.Sum(q => q.Rewards.EnergyRefills);
            return new
            {
                energy = flatE,
                energy_refills = refE,
                total_energy_eq = flatE + refE * eCap,
                cb_keys = arr.Sum(q => q.Rewards.CbKeys),
                fw_keys = arr.Sum(q => q.Rewards.FwKeys),
                dt_silver_keys = arr.Sum(q => q.Rewards.DtSilverKeys),
                arena_refills = arr.Sum(q => q.Rewards.ArenaRefills),
                tta_refills = arr.Sum(q => q.Rewards.TtaRefills),
                gems = arr.Sum(q => q.Rewards.Gems),
            };
        }

        var dailyAndAdv = s.Quests.Where(q => q.Group is "daily" or "advanced").ToList();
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
            pending_rewards = SummarizeQuestRewards(dailyAndAdv.Where(q => q.ReadyToClaim)),
            remaining_rewards = SummarizeQuestRewards(dailyAndAdv.Where(q => !q.Completed)),
            groups = questGroups,
            quests = s.Quests.Select(q => new
            {
                id = q.QuestId,
                category = q.Group,
                name = q.Name,
                completed = q.Completed,
                readyToClaim = q.ReadyToClaim,
                claimed = q.Claimed,
                reward_labels = q.Rewards.Labels,
            }).ToList(),
        } : null;

        // Live Faction Wars Crypt Keys (ResourceTypeId 501..516)
        string FactionCryptName(int id) => id switch
        {
            501 => "Banner Lords", 502 => "High Elves", 503 => "Sacred Order", 504 => "Barbarians",
            505 => "Ogryn Tribes", 506 => "Lizardmen", 507 => "Skinwalkers", 508 => "Orcs",
            509 => "Demonspawn", 510 => "Undead Hordes", 511 => "Dark Elves", 512 => "Knight Revenant",
            513 => "Dwarves", 514 => "Shadowkin", 515 => "Sylvan Watchers", 516 => "Coven of Magic",
            _ => $"Crypt #{id}"
        };
        var fwOpenCrypts = s.RawResources
            .Where(kv => kv.Key is >= 501 and <= 516 && kv.Value >= 1)
            .OrderByDescending(kv => kv.Value)
            .Select(kv => new { id = kv.Key, name = FactionCryptName(kv.Key), keys = (int)Math.Floor(kv.Value) })
            .ToList();
        int fwKeysTotal = fwOpenCrypts.Sum(c => c.keys);

        // Live Clan Boss Progress (Demon Lord, Hydra, Chimera chest evaluation)
        static (string ChestName, long TopThreshold, bool TopUnlocked, long ToTop) EvalDemonLordChest(int diffId, long dmg)
        {
            var tiers = diffId switch
            {
                5 => new (string, long)[] { ("Transcendent", 70_270_000), ("Grandmaster", 35_140_000), ("Master", 17_570_000), ("Mythical", 8_780_000) },
                4 => new (string, long)[] { ("Ultimate", 39_240_000), ("Master", 19_620_000), ("Grandmaster", 9_810_000), ("Warrior", 6_540_000) },
                3 => new (string, long)[] { ("Grandmaster", 21_640_000), ("Master", 10_820_000), ("Guardian", 5_410_000), ("Adept", 3_610_000) },
                2 => new (string, long)[] { ("Knight", 11_670_000), ("Guardian", 5_840_000), ("Adept", 2_920_000), ("Novice", 1_950_000) },
                1 => new (string, long)[] { ("Guardian", 3_670_000), ("Adept", 1_840_000), ("Novice", 920_000) },
                _ => new (string, long)[] { ("Novice", 1_180_000), ("Initiate", 590_000) },
            };
            long topReq = tiers[0].Item2;
            string chest = "None";
            foreach (var (nm, req) in tiers)
            {
                if (dmg >= req) { chest = nm; break; }
            }
            return (chest, topReq, dmg >= topReq, Math.Max(0, topReq - dmg));
        }

        static (string ChestName, long TopThreshold, bool TopUnlocked, long ToTop) EvalHydraChest(int diffId, long dmg)
        {
            long topReq = diffId switch { 3 => 36_600_000, 2 => 29_400_000, 1 => 20_400_000, _ => 6_660_000 };
            string chest = dmg >= topReq ? "Top Chest" : dmg >= topReq / 2 ? "Mid Chest" : dmg > 0 ? "Starter Chest" : "None";
            return (chest, topReq, dmg >= topReq, Math.Max(0, topReq - dmg));
        }

        static (string ChestName, long TopThreshold, bool TopUnlocked, long ToTop) EvalChimeraChest(int diffId, long dmg)
        {
            // Aligned with CHIMERA_DIFFICULTIES in constants.js (Doc 5 verified thresholds!)
            long topReq = diffId switch { 6 => 112_500_000, 5 => 84_000_000, 4 => 36_000_000, 3 => 20_500_000, 2 => 9_750_000, _ => 4_150_000 };
            string chest = dmg >= topReq ? "Top Chest" : dmg >= topReq / 2 ? "Mid Chest" : dmg > 0 ? "Starter Chest" : "None";
            return (chest, topReq, dmg >= topReq, Math.Max(0, topReq - dmg));
        }

        object? liveClanProgress = s.ClanProgress != null ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            source = "Direct Raid 12.x",
            clan_name = s.ClanProgress.ClanName,
            unclaimed_dl_chests = s.ClanProgress.UnclaimedDemonLordChests,
            demon_lord = s.ClanProgress.DemonLord
                .OrderByDescending(b => b.DifficultyId)
                .Select(b =>
                {
                    var (chest, topReq, topOk, toTop) = EvalDemonLordChest(b.DifficultyId, b.DamageDealt);
                    return new
                    {
                        difficulty_id = b.DifficultyId,
                        difficulty = b.DifficultyName,
                        damage = b.DamageDealt,
                        damage_m = Math.Round(b.DamageDealt / 1_000_000.0, 2),
                        keys_spent = b.KeysSpent,
                        health_left = b.HealthLeft,
                        boss_downed = b.BossDowned,
                        affinity = b.Affinity,
                        best_1key = b.BestSingleKeyDamage,
                        best_1key_m = Math.Round(b.BestSingleKeyDamage / 1_000_000.0, 2),
                        chest_unlocked = chest,
                        top_threshold = topReq,
                        top_threshold_m = Math.Round(topReq / 1_000_000.0, 2),
                        top_chest_unlocked = topOk,
                        damage_to_top = toTop,
                        damage_to_top_m = Math.Round(toTop / 1_000_000.0, 2),
                    };
                }).ToList(),
            hydra = s.ClanProgress.Hydra
                .OrderByDescending(b => b.DifficultyId)
                .Select(b =>
                {
                    var (chest, topReq, topOk, toTop) = EvalHydraChest(b.DifficultyId, b.DamageDealt);
                    return new
                    {
                        difficulty_id = b.DifficultyId,
                        difficulty = b.DifficultyName,
                        damage = b.DamageDealt,
                        damage_m = Math.Round(b.DamageDealt / 1_000_000.0, 2),
                        keys_spent = b.KeysSpent,
                        boss_downed = b.BossDowned,
                        best_1key_m = Math.Round(b.BestSingleKeyDamage / 1_000_000.0, 2),
                        chest_unlocked = chest,
                        top_threshold_m = Math.Round(topReq / 1_000_000.0, 2),
                        top_chest_unlocked = topOk,
                        damage_to_top_m = Math.Round(toTop / 1_000_000.0, 2),
                    };
                }).ToList(),
            chimera = s.ClanProgress.Chimera
                .OrderByDescending(b => b.DifficultyId)
                .Select(b =>
                {
                    var (chest, topReq, topOk, toTop) = EvalChimeraChest(b.DifficultyId, b.DamageDealt);
                    return new
                    {
                        difficulty_id = b.DifficultyId,
                        difficulty = b.DifficultyName,
                        damage = b.DamageDealt,
                        damage_m = Math.Round(b.DamageDealt / 1_000_000.0, 2),
                        keys_spent = b.KeysSpent,
                        boss_downed = b.BossDowned,
                        best_1key_m = Math.Round(b.BestSingleKeyDamage / 1_000_000.0, 2),
                        chest_unlocked = chest,
                        top_threshold_m = Math.Round(topReq / 1_000_000.0, 2),
                        top_chest_unlocked = topOk,
                        damage_to_top_m = Math.Round(toTop / 1_000_000.0, 2),
                    };
                }).ToList(),
        } : null;

        // Live Borgoth / Relics summary (detects Golden Elixir & Lifedrain/Thunderbolt Spear automatically!)
        bool hasGoldenElixir = s.Relics.Any(r => r.Name.Contains("Golden Elixir", StringComparison.OrdinalIgnoreCase));
        var lifedrainRelics = s.Relics
            .Where(r => r.Name.Contains("Thunderbolt", StringComparison.OrdinalIgnoreCase)
                     || r.Name.Contains("Lifedrain", StringComparison.OrdinalIgnoreCase)
                     || r.Name.Contains("Aspect of Siroth", StringComparison.OrdinalIgnoreCase))
            .Select(r => string.IsNullOrEmpty(r.EquippedHeroName) ? r.Name : $"{r.Name} on {r.EquippedHeroName}")
            .ToList();

        object liveBorgothAssets = new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            bloodshield_owned = s.BloodshieldAccessoriesOwned,
            bloodshield_pieces = s.BloodshieldAccessoriesOwned,
            has_golden_elixir = hasGoldenElixir,
            lifedrain_relics = lifedrainRelics,
            total_heroes_scanned = s.Heroes.Count,
            six_star_count = s.Heroes.Count(h => h.Grade >= 6),
        };

        // Live Champion Fragment Bank + automatic Champ Chase Portal Bank totals
        var liveFragmentBank = s.FragmentBank.Select(f => new
        {
            hero_type_id = f.HeroTypeId,
            name = f.Name,
            rarity = RarityName(f.Rarity),
            affinity = ElemName(f.Element),
            count = f.Count,
            ready = f.Ready,
        }).ToList();

        int pbLegAff = s.FragmentBank.Count(f => f.Ready && f.Rarity >= 5 && f.Element != 4);
        int pbLegVoid = s.FragmentBank.Count(f => f.Ready && f.Rarity >= 5 && f.Element == 4);
        int pbEpicAff = s.FragmentBank.Count(f => f.Ready && f.Rarity == 4 && f.Element != 4);
        int pbEpicVoid = s.FragmentBank.Count(f => f.Ready && f.Rarity == 4 && f.Element == 4);

        object? liveVillage = s.Village != null ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            gem_mine_level = s.Village.GemMineLevel,
            produced_gems = s.Village.ProducedGems,
            excess_gem_mine_hours = s.Village.ExcessGemMineHours,
            sparring_pit_level = s.Village.SparringPitLevel,
            great_hall_total = s.Village.GreatHallTotal,
            great_hall_max_stat = s.Village.GreatHallMaxStat,
            great_hall = s.Village.GreatHall,
            area_bonuses = s.Village.AreaBonuses,
        } : null;

        object? liveSoulMerchant = (s.SoulMerchantOffers.Count > 0 || s.SoulWishlist.Count > 0) ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            wishlist = s.SoulWishlist,
            offers = s.SoulMerchantOffers.Select(o => new
            {
                hero_type_id = o.HeroTypeId,
                name = o.Name,
                grade = o.Grade,
                rarity = RarityName(o.Rarity),
                perfect = o.Perfect,
                bought = o.Bought,
                currency = o.Currency,
                price = o.Price,
                on_wishlist = o.OnWishlist,
            }).ToList(),
        } : null;

        object ProjectArenaOpponent(LiveArenaOpponent o) => new
        {
            name = o.Name,
            points = o.Points,
            status = o.Status == 1 ? "victory" : o.Status == 2 ? "defeat" : "open",
            total_power = o.TotalPower,
            teams = o.Teams.Select(t => new
            {
                combat_power = t.CombatPower,
                defenders = t.Defenders.Select(d => new
                {
                    name = d.Name,
                    rarity = RarityName(d.Rarity),
                    affinity = ElemName(d.Element),
                    role = RoleName(d.Role),
                    rank = d.Grade,
                    level = d.Level,
                    ascension = d.Ascension,
                    awakening = d.Awakening,
                    empower = d.Empower,
                    power = d.Power,
                    is_leader = d.IsLeader,
                    speed_aura_pct = d.SpeedAuraPct,
                    speed_aura_scope = d.SpeedAuraScope,
                }).ToList(),
            }).ToList(),
        };

        object? liveArenas = s.Arenas != null ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            classic_league = s.Arenas.ClassicLeague,
            classic_points = s.Arenas.ClassicPoints,
            classic_wins = s.Arenas.ClassicWins,
            classic_losses = s.Arenas.ClassicLosses,
            classic_unclaimed_chest = s.Arenas.ClassicUnclaimedChest,
            tag_league = s.Arenas.TagLeague,
            tag_points = s.Arenas.TagPoints,
            live_tier = s.Arenas.LiveTier,
            live_points = s.Arenas.LivePoints,
            live_wins = s.Arenas.LiveWins,
            live_losses = s.Arenas.LiveLosses,
            classic_opponents = s.Arenas.ClassicOpponents.Select(ProjectArenaOpponent).ToList(),
            tag_opponents = s.Arenas.TagOpponents.Select(ProjectArenaOpponent).ToList(),
        } : null;

        object? liveRelics = s.Relics.Count > 0 ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            total_count = s.Relics.Count,
            pity_counter = s.RelicPityCounter,
            has_golden_elixir = hasGoldenElixir,
            items = s.Relics
                .OrderByDescending(r => r.Rarity)
                .ThenByDescending(r => r.Level)
                .ThenByDescending(r => r.Rank)
                .ThenByDescending(r => !string.IsNullOrEmpty(r.EquippedHeroName))
                .Select(r => new
                {
                    id = r.Id,
                    name = r.Name,
                    rarity = RarityName(r.Rarity),
                    rarity_num = r.Rarity,
                    rank = r.Rank,
                    level = r.Level,
                    equipped_hero = r.EquippedHeroName,
                }).ToList(),
        } : null;

        var liveMissions = s.ActiveMissions.Select(m => new
        {
            id = m.QuestId,
            name = m.Name,
            description = m.Description,
            collected = m.Collected,
            required = m.Required,
            completed = m.Completed,
            ready_to_claim = m.ReadyToClaim,
        }).ToList();

        var liveEvents = s.LiveGlobalEvents.Select((e, idx) => new
        {
            event_id = $"live-ge-{idx + 1}",
            name = e.Name,
            category = e.Category,
            start_utc = e.StartUtc?.ToString("o"),
            end_utc = e.EndUtc?.ToString("o"),
            source = "Live Raid 12.x",
        }).ToList();

        object? liveEndgame = s.EndgameProgress != null ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            cursed_city_stages_cleared = s.EndgameProgress.CursedCityStagesCleared,
            grim_forest_normal_level = s.EndgameProgress.GrimForestNormalLevel,
            grim_forest_hard_level = s.EndgameProgress.GrimForestHardLevel,
            abyss_highest_difficulty = s.EndgameProgress.AbyssHighestDifficulty,
            abyss_locked_champions = s.EndgameProgress.AbyssLockedChampions,
        } : null;

        object? liveMarket = s.Market != null ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            slot_count = s.Market.SlotCount,
            ancients_bought_this_month = s.Market.AncientShardsBoughtThisMonth,
            last_refresh_utc = s.Market.LastRefreshUtc?.ToString("o"),
            next_free_refresh_utc = s.Market.NextFreeRefreshUtc?.ToString("o"),
            items = s.Market.Items.Select(i => new
            {
                id = i.Id,
                kind = i.Kind,
                silver_price = i.SilverPrice,
                bought = i.Bought,
                label = i.Label,
                gear_rank = i.GearRank,
                gear_rarity = i.GearRarity,
                gear_slot = i.GearSlot,
                gear_set = i.GearSet,
                primary_stat = i.PrimaryStat,
                substats = i.Substats,
                hero_name = i.HeroName,
            }).ToList(),
        } : null;

        var liveBazaarPurchases = s.BazaarPurchases.Select(b => new
        {
            item_id = b.ItemId,
            purchases_count = b.PurchasesCount,
            last_purchase_utc = b.LastPurchaseUtc?.ToString("o"),
        }).ToList();

        var pitHeroIds = new HashSet<int>(s.SparringPitSlots.Where(sl => sl.HeroId > 0).Select(sl => sl.HeroId));
        var liveSparringPit = s.SparringPitSlots.Count > 0 ? new
        {
            synced_utc = s.SnapshotUtc.ToString("o"),
            unlocked_slots = s.SparringPitSlots.Count(sl => sl.Level > 0),
            slots = s.SparringPitSlots.OrderBy(sl => sl.Index).Select(sl => new
            {
                index = sl.Index,
                level = sl.Level,
                hero_id = sl.HeroId,
                hero_name = sl.HeroName,
                hero_grade = sl.HeroGrade,
                hero_level = sl.HeroLevel,
                max_level = sl.HeroGrade * 10,
                is_empty = sl.Level > 0 && sl.HeroId == 0,
                at_max_level = sl.HeroId > 0 && sl.HeroGrade > 0 && sl.HeroLevel >= sl.HeroGrade * 10,
                is_auto_level_up = sl.IsAutoLevelUp,
                hours_in_slot = sl.HoursInSlot,
                training_start_utc = sl.TrainingStartUtc?.ToString("o"),
                minutes_to_next_level = sl.MinutesToNextLevel,
                ready_to_level_up = sl.ReadyToLevelUp,
                xp_per_hour = sl.XpPerHour,
                next_level_utc = sl.NextLevelUtc?.ToString("o"),
            }).ToList(),
        } : null;

        // Unleveled food & build candidates specifically for Sparring Pit next-slot recommendations
        var pitCandidates = s.Heroes
            .Where(h => !pitHeroIds.Contains(h.Id) && h.Grade >= 3 && h.Level < h.Grade * 10)
            .Select(h => new
            {
                champ_id = h.Id,
                name = h.Name,
                rarity = RarityName(h.Rarity),
                rank = h.Grade,
                level = h.Level,
                max_level = h.Grade * 10,
                is_food = IsFoodHero(h),
                in_vault = h.InStorage || h.InBathhouse,
                vault_type = h.InBathhouse ? "Reserve Vault" : (h.InStorage ? "Master Vault" : "Roster"),
                locked = h.Locked,
                awakening = h.Awakening,
            })
            .OrderByDescending(x => x.is_food && x.rank == 4 ? 100 : (!x.is_food && x.rank >= 5 ? 80 : (x.is_food && x.rank == 3 ? 60 : 30)))
            .ThenBy(x => x.level)
            .Take(40)
            .ToList();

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

        // Fallback: inspect GlobalEventsDataJson for PersonalRewardsByLeague if direct CvC struct was not populated
        bool? liveCvcIsPr = s.LiveCvcIsPr;
        if (!liveCvcIsPr.HasValue && !string.IsNullOrWhiteSpace(s.GlobalEventsDataJson))
        {
            try
            {
                var root = JToken.Parse(s.GlobalEventsDataJson);
                foreach (var cvcInfo in root.SelectTokens("$..CvcTournamentInfo"))
                {
                    if (cvcInfo is JObject co)
                    {
                        var prArr = co["PersonalRewardsByLeague"] as JArray;
                        liveCvcIsPr = prArr != null && prArr.Count > 0;
                        break;
                    }
                }
            }
            catch { }
        }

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
                    live_cvc_active = s.LiveCvcActive,
                    live_cvc_is_pr = liveCvcIsPr,
                    live_cvc_points = s.LiveCvcPoints,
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
                    fw_keys_total = fwKeysTotal,
                    fw_open_crypts = fwOpenCrypts,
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
                    portal_bank_synced_live = s.FragmentBank.Count > 0,
                    portal_bank_live = s.FragmentBank.Count > 0 ? new
                    {
                        leg_affinity = pbLegAff,
                        leg_void = pbLegVoid,
                        epic_affinity = pbEpicAff,
                        epic_void = pbEpicVoid,
                    } : null,
                    arena_tier = !string.IsNullOrEmpty(s.Arenas?.ClassicLeague) ? s.Arenas!.ClassicLeague : null,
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
                    dt_synced_live = s.StageProgress?.DoomTowerSynced == true,
                    dt_rotation = s.StageProgress?.DoomTowerSynced == true && s.StageProgress.DoomTowerRotation > 0 ? (int?)s.StageProgress.DoomTowerRotation : null,
                    dt_norm_floor = s.StageProgress?.DoomTowerSynced == true ? (int?)s.StageProgress.DoomTowerNormalMax : null,
                    dt_hard_floor = s.StageProgress?.DoomTowerSynced == true ? (int?)s.StageProgress.DoomTowerHardMax : null,
                    dt_live_secret_rooms = s.StageProgress?.DoomTowerSynced == true ? new
                    {
                        normal_cleared = s.StageProgress.DoomTowerNormalSrCleared,
                        hard_cleared = s.StageProgress.DoomTowerHardSrCleared,
                    } : null,
                    stage20_synced_live = s.StageProgress?.Synced == true,
                    stage20_dungeons = s.StageProgress?.Synced == true ? new
                    {
                        dragon = s.StageProgress.DragonNormalMax >= 20 || s.StageProgress.DragonHardMax >= 1,
                        spider = s.StageProgress.SpiderNormalMax >= 20 || s.StageProgress.SpiderHardMax >= 1,
                        fire_knight = s.StageProgress.FireKnightNormalMax >= 20 || s.StageProgress.FireKnightHardMax >= 1,
                        ice_golem = s.StageProgress.IceGolemNormalMax >= 20 || s.StageProgress.IceGolemHardMax >= 1,
                    } : null,
                    live_stage_progress = s.StageProgress?.Synced == true ? new
                    {
                        dragon_normal = s.StageProgress.DragonNormalMax,
                        dragon_hard = s.StageProgress.DragonHardMax,
                        dragon_20_sec = s.StageProgress.Dragon20BestSec,
                        spider_normal = s.StageProgress.SpiderNormalMax,
                        spider_hard = s.StageProgress.SpiderHardMax,
                        spider_20_sec = s.StageProgress.Spider20BestSec,
                        fire_knight_normal = s.StageProgress.FireKnightNormalMax,
                        fire_knight_hard = s.StageProgress.FireKnightHardMax,
                        fire_knight_20_sec = s.StageProgress.FireKnight20BestSec,
                        ice_golem_normal = s.StageProgress.IceGolemNormalMax,
                        ice_golem_hard = s.StageProgress.IceGolemHardMax,
                        ice_golem_20_sec = s.StageProgress.IceGolem20BestSec,
                        minotaur = s.StageProgress.MinotaurMax,
                        iron_twins = s.StageProgress.IronTwinsMax,
                        sand_devil = s.StageProgress.SandDevilMax,
                        phantom_shogun = s.StageProgress.PhantomShogunMax,
                        faction_wars_stars = s.StageProgress.FactionWarsStars,
                        dt_norm_max = s.StageProgress.DoomTowerNormalMax,
                        dt_hard_max = s.StageProgress.DoomTowerHardMax,
                    } : null,
                    snapshot_utc = s.SnapshotUtc.ToString("o"),
                },
                roster_champions = rosterChampions,
                build_candidates = buildCandidates,
                live_quests = liveQuests,
                live_clan_progress = liveClanProgress,
                live_borgoth_assets = liveBorgothAssets,
                live_cc_fusions = liveCcFusions,
                live_fragment_bank = liveFragmentBank,
                live_village = liveVillage,
                live_soul_merchant = liveSoulMerchant,
                live_arenas = liveArenas,
                live_relics = liveRelics,
                live_missions = liveMissions,
                live_global_events = liveEvents,
                live_endgame = liveEndgame,
                live_market = liveMarket,
                live_bazaar_purchases = liveBazaarPurchases,
                live_sparring_pit = liveSparringPit,
                sparring_pit_candidates = pitCandidates,
                live_artifacts = s.Artifacts.Select(a => new
                {
                    id = a.Id,
                    slot = a.Slot,
                    set = a.Set,
                    rank = a.Rank,
                    rar = a.Rarity,
                    lvl = a.Level,
                    frac = a.Fraction,
                    hero = a.HeroId,
                    p = a.Primary != null ? new object[] { a.Primary.Stat, a.Primary.Val, a.Primary.IsPct ? 1 : 0 } : null,
                    s = a.Substats.Select(sb => new object[] { sb.Stat, sb.Val, sb.IsPct ? 1 : 0, sb.Glyph }).ToList(),
                    a = a.Ascend != null ? new object[] { a.Ascend.Stat, a.Ascend.Val, a.Ascend.IsPct ? 1 : 0 } : null,
                }).ToList(),
                live_faction_guardians = s.FactionGuardians.ToDictionary(
                    kv => FactionName(kv.Key),
                    kv => kv.Value.ToDictionary(rk => RarityName(rk.Key), rk => rk.Value)
                ),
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

            // Auto-sync Doom Tower Secret Room clears when live DT cycle data is detected
            if (incomingAcc.Value<bool?>("dt_synced_live") == true && incomingAcc["dt_live_secret_rooms"] is JObject liveSr)
            {
                if (targetAcc["doom_tower_secret_rooms"] is not JObject dtSr)
                {
                    dtSr = new JObject();
                    targetAcc["doom_tower_secret_rooms"] = dtSr;
                }
                if (liveSr["normal_cleared"] is JArray normArr) dtSr["normal_cleared"] = normArr.DeepClone();
                if (liveSr["hard_cleared"] is JArray hardArr) dtSr["hard_cleared"] = hardArr.DeepClone();
            }

            // Auto-sync live Champ Chase Portal Bank counts (100/100 fragment champs ready to summon!)
            if (incomingAcc.Value<bool?>("portal_bank_synced_live") == true && incomingAcc["portal_bank_live"] is JObject pbl)
            {
                if (targetAcc["portal_bank"] is not JObject pb)
                {
                    pb = new JObject();
                    targetAcc["portal_bank"] = pb;
                }
                pb["leg_affinity"] = pbl["leg_affinity"]!.DeepClone();
                pb["leg_void"] = pbl["leg_void"]!.DeepClone();
                pb["epic_affinity"] = pbl["epic_affinity"]!.DeepClone();
                pb["epic_void"] = pbl["epic_void"]!.DeepClone();
                if (incomingAcc["prism_crystals"] != null)
                    pb["prism_crystals_banked"] = incomingAcc["prism_crystals"]!.DeepClone();
                if (targetAcc["manual_bank_verified"] is not JObject mbv)
                {
                    mbv = new JObject();
                    targetAcc["manual_bank_verified"] = mbv;
                }
                mbv["portal_bank"] = true;
            }

            // Auto-populate progression_profile.dungeons & faction_wars_stars from live Raid StageProgress
            if (incomingAcc["live_stage_progress"] is JObject lsp)
            {
                if (targetAcc["progression_profile"] is not JObject prof)
                {
                    prof = new JObject();
                    targetAcc["progression_profile"] = prof;
                }
                if (prof["dungeons"] is not JObject dng)
                {
                    dng = new JObject();
                    prof["dungeons"] = dng;
                }
                string FmtDungeon(int norm, int hard, int sec20)
                {
                    string t = sec20 > 0 ? $" ({sec20 / 60}:{sec20 % 60:D2})" : "";
                    if (hard > 0) return $"Hard {hard} (Normal {norm}{t})";
                    if (norm > 0) return $"Stage {norm}{t}";
                    return "";
                }
                string dr = FmtDungeon(lsp.Value<int>("dragon_normal"), lsp.Value<int>("dragon_hard"), lsp.Value<int>("dragon_20_sec"));
                string sp = FmtDungeon(lsp.Value<int>("spider_normal"), lsp.Value<int>("spider_hard"), lsp.Value<int>("spider_20_sec"));
                string fk = FmtDungeon(lsp.Value<int>("fire_knight_normal"), lsp.Value<int>("fire_knight_hard"), lsp.Value<int>("fire_knight_20_sec"));
                string ig = FmtDungeon(lsp.Value<int>("ice_golem_normal"), lsp.Value<int>("ice_golem_hard"), lsp.Value<int>("ice_golem_20_sec"));
                int it = lsp.Value<int>("iron_twins");
                int sd = lsp.Value<int>("sand_devil");
                int ps = lsp.Value<int>("phantom_shogun");
                int fw = lsp.Value<int>("faction_wars_stars");
                if (!string.IsNullOrEmpty(dr)) dng["dragon"] = dr;
                if (!string.IsNullOrEmpty(sp)) dng["spider"] = sp;
                if (!string.IsNullOrEmpty(fk)) dng["fire_knight"] = fk;
                if (!string.IsNullOrEmpty(ig)) dng["ice_golem"] = ig;
                if (it > 0) dng["iron_twins"] = $"Stage {it}";
                if (sd > 0) dng["sand_devil"] = $"Stage {sd}";
                if (ps > 0) dng["phantom_shogun"] = $"Stage {ps}";
                if (fw > 0) prof["faction_wars_stars"] = fw;
            }
        }

        foreach (string key in new[]
        {
            "calendar_events", "live_quests", "live_clan_progress", "live_borgoth_assets", "live_cc_fusions",
            "build_candidates", "live_fragment_bank", "live_village", "live_soul_merchant",
            "live_arenas", "live_relics", "live_missions", "live_global_events", "live_endgame",
            "live_market", "live_bazaar_purchases", "live_sparring_pit", "sparring_pit_candidates",
            "live_artifacts", "live_faction_guardians"
        })
        {
            if (pushedDb[key] != null && pushedDb[key]!.Type != JTokenType.Null)
                db[key] = pushedDb[key]!.DeepClone();
        }

        // Auto-populate Cursed City & Grim Forest progression dropdowns when live endgame progress is synced
        if (pushedDb["live_endgame"] is JObject leg)
        {
            if (targetAcc["progression_profile"] is not JObject prof)
            {
                prof = new JObject();
                targetAcc["progression_profile"] = prof;
            }
            int ccStages = leg.Value<int>("cursed_city_stages_cleared");
            int gfNorm = leg.Value<int>("grim_forest_normal_level");
            int gfHard = leg.Value<int>("grim_forest_hard_level");
            if (ccStages > 0) prof["cursed_city_status"] = $"{ccStages} Stages Cleared";
            if (gfHard > 0) prof["grim_forest_status"] = $"Hard Lvl {gfHard} (Normal Lvl {gfNorm})";
            else if (gfNorm > 0) prof["grim_forest_status"] = $"Normal Lvl {gfNorm}";
        }

        // Merge roster & build_candidates while preserving manual overrides + caching Last Fully Equipped stats!
        if (db["champion_full_gear_cache"] is not JObject gearCache)
        {
            gearCache = new JObject();
            db["champion_full_gear_cache"] = gearCache;
        }
        void AttachFullGearCache(JObject chObj)
        {
            string cid = (chObj["champ_id"]?.ToString() ?? "").Trim();
            string cname = (chObj.Value<string>("name") ?? "").Trim().ToLowerInvariant();
            string key = !string.IsNullOrEmpty(cid) ? $"id:{cid}" : cname;
            bool isFull = chObj.Value<bool?>("is_fully_equipped") == true;
            if (isFull && chObj["current_stats"] is JObject cs)
            {
                gearCache[key] = cs.DeepClone();
                chObj["last_full_stats"] = cs.DeepClone();
            }
            else if (gearCache[key] is JObject cachedFull)
            {
                chObj["last_full_stats"] = cachedFull.DeepClone();
            }
            else if (!string.IsNullOrEmpty(cname) && gearCache[cname] is JObject cachedByName)
            {
                chObj["last_full_stats"] = cachedByName.DeepClone();
            }
        }

        if (db["build_candidates"] is JArray bcArr)
        {
            foreach (var tok in bcArr)
                if (tok is JObject co) AttachFullGearCache(co);
        }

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
                AttachFullGearCache(clone);
                merged.Add(clone);
            }
            db["roster_champions"] = merged;
        }

        if (db["settings"] is not JObject settingsObj)
        {
            settingsObj = new JObject();
            db["settings"] = settingsObj;
        }

        // Sync live Raid CvC Personal Rewards status when detected directly from Raid memory
        if (incomingAcc != null && incomingAcc["live_cvc_is_pr"]?.Type == JTokenType.Boolean)
        {
            bool isPrLive = incomingAcc.Value<bool>("live_cvc_is_pr");
            bool isActiveLive = incomingAcc.Value<bool?>("live_cvc_active") ?? false;
            if (isActiveLive)
            {
                settingsObj["live_cvc_is_pr"] = isPrLive;
                settingsObj["live_cvc_detected_utc"] = DateTime.UtcNow.ToString("o");
                // Keep any currently active CvC calendar event aligned with live Raid truth
                if (db["calendar_events"] is JArray calArr)
                {
                    var nowUtc = DateTime.UtcNow;
                    foreach (var evTok in calArr)
                    {
                        if (evTok is not JObject evObj) continue;
                        string cat = (evObj.Value<string>("category") ?? "").Trim().ToUpperInvariant();
                        if (cat != "CVC_PR" && cat != "CVC_NONPR") continue;
                        if (DateTime.TryParse(evObj.Value<string>("start_utc"), out var st)
                            && DateTime.TryParse(evObj.Value<string>("end_utc"), out var en)
                            && nowUtc >= st.ToUniversalTime() && nowUtc <= en.ToUniversalTime())
                        {
                            evObj["category"] = isPrLive ? "CVC_PR" : "CVC_NONPR";
                            evObj["name"] = isPrLive ? "Clan vs. Clan (Personal Rewards)" : "Clan vs. Clan (No Personal Rewards)";
                            evObj["priority_tag"] = isPrLive ? "HOLD_BOOKS_GLYPHS_FORGE" : "NATURAL_PLAY_ONLY";
                        }
                    }
                }
            }
        }

        // Auto-increment player Login Day # by +1 on each new UTC day that sees live Raid activity
        int curLoginDay = settingsObj.Value<int?>("account_day") ?? 0;
        if (curLoginDay > 0)
        {
            string todayUtc = DateTime.UtcNow.ToString("yyyy-MM-dd");
            string lastDayUtc = settingsObj.Value<string>("account_day_last_utc") ?? "";
            if (string.IsNullOrEmpty(lastDayUtc))
            {
                settingsObj["account_day_last_utc"] = todayUtc;
            }
            else if (string.CompareOrdinal(todayUtc, lastDayUtc) > 0)
            {
                settingsObj["account_day"] = curLoginDay + 1;
                settingsObj["account_day_last_utc"] = todayUtc;
            }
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
