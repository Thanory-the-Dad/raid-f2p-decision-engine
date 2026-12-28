using Il2CppToolkit.Model;

namespace Raid.F2P.LiveSync;

public sealed class RaidMetadataOffsets
{
    public int AppModelTypeDefIndex { get; init; }
    public ulong AppModel_UserWrapper { get; init; }

    public ulong UserWrapper_Social { get; init; }
    public ulong UserWrapper_Account { get; init; }
    public ulong UserWrapper_Heroes { get; init; }
    public ulong UserWrapper_Artifacts { get; init; }
    public ulong UserWrapper_BlackMarket { get; init; }
    public ulong UserWrapper_Shards { get; init; }
    public ulong UserWrapper_Inbox { get; init; }
    public ulong UserWrapper_Quests { get; init; }
    public ulong UserWrapper_GlobalEvents { get; init; }
    public ulong UserWrapper_DoomTower { get; init; }
    public ulong UserWrapper_UserGameSettings { get; init; }

    public ulong SocialWrapper_SocialData { get; init; }
    public ulong UserSocialData_PlariumGlobalId { get; init; }

    public ulong GameSettingsWrapper_GameSettings { get; init; }
    public ulong UserGameSettings_Name { get; init; }

    public ulong AccountWrapper_AccountData { get; init; }
    public ulong UserAccount_Level { get; init; }
    public ulong UserAccount_TotalPower { get; init; }
    public ulong UserAccount_Resources { get; init; }
    public ulong Resources_RawValues { get; init; }

    public ulong BlackMarketWrapper_BlackMarketData { get; init; }
    public ulong UserBlackMarketData_Items { get; init; }
    public ulong BmiBox_Count { get; init; }

    public ulong ShardWrapper_ShardData { get; init; }
    public ulong UserShardData_Shards { get; init; }
    public ulong Shard_TypeId { get; init; }
    public ulong Shard_Count { get; init; }

    public ulong InboxWrapper_InboxData { get; init; }
    public ulong UserInboxData_Items { get; init; }
    public ulong InboxItem_Id { get; init; }
    public ulong InboxItem_TypeId { get; init; }
    public ulong InboxItem_ValidTill { get; init; }
    public ulong InboxItem_Prize { get; init; }
    public ulong UserPrize_Resources { get; init; }
    public ulong UserPrize_BlackMarketItems { get; init; }
    public ulong UserPrize_Artifacts { get; init; }
    public ulong UserPrize_Heroes { get; init; }

    // Heroes, Masteries, Skills, Fragments
    public ulong HeroesWrapper_HeroData { get; init; }
    public ulong HeroesWrapper_ArtifactData { get; init; }
    public ulong UserHeroData_HeroById { get; init; }
    public ulong UserHeroData_HeroParts { get; init; }
    public ulong Hero_Type { get; init; }
    public ulong Hero_Id { get; init; }
    public ulong Hero_TypeId { get; init; }
    public ulong Hero_Grade { get; init; }
    public ulong Hero_Level { get; init; }
    public ulong Hero_Locked { get; init; }
    public ulong Hero_InStorage { get; init; }
    public ulong Hero_InBathhouse { get; init; }
    public ulong Hero_Skills { get; init; }
    public ulong Hero_MasteryData { get; init; }
    public ulong HeroType_Name { get; init; }
    public ulong HeroType_Fraction { get; init; }
    public ulong HeroType_Rarity { get; init; }
    public ulong SharedLTextKey_DefaultValue { get; init; }
    public ulong HeroMasteryData_Masteries { get; init; }
    public ulong Skill_Level { get; init; }

    // Artifacts (for Bloodshield count + 5*/6* +12..+15 Gear Enhancement backlog)
    public ulong UserArtifactData_Artifacts { get; init; }
    public ulong Artifact_SetKindId { get; init; }
    public ulong Artifact_Level { get; init; }
    public ulong Artifact_RankId { get; init; }

    // Quests
    public ulong QuestWrapper_QuestData { get; init; }
    public ulong QuestWrapper_Quests { get; init; }
    public ulong UserQuestData_OpenedStates { get; init; }
    public ulong UserQuestData_PeriodicData { get; init; }
    public ulong UserQuestData_AdvancedDailyData { get; init; }
    public ulong UserQuestDataPeriodic_Groups { get; init; }
    public ulong UserPeriodicQuestGroupData_GroupId { get; init; }
    public ulong UserPeriodicQuestGroupData_PeriodicQuestsData { get; init; }
    public ulong UserPeriodicQuestStateData_QuestId { get; init; }
    public ulong UserPeriodicQuestStateData_QuestStateId { get; init; }
    public ulong UserPeriodicQuestStateData_QuestState { get; init; }
    public ulong UserPeriodicQuestStateData_GroupId { get; init; }
    public ulong UserQuestAdvancedDailyData_CompletedThisPeriodDailyQuests { get; init; }
    public ulong QuestState_QuestId { get; init; }
    public ulong QuestState_PrizeGiven { get; init; }
    public ulong QuestState_StateId { get; init; }
    public ulong QuestState_PeriodicQuestGroupId { get; init; }
    public ulong QuestState_AdvancedDailyTypeId { get; init; }
    public ulong Quest_CategoryId { get; init; }
    public ulong Quest_Name { get; init; }
    public ulong Quest_Description { get; init; }

    // Global Events
    public ulong GlobalEventsWrapper_DataJson { get; init; }

    // Doom Tower
    public ulong DoomTowerWrapper_StageData { get; init; }
    public ulong UserStageData_DoomTowerData { get; init; }
    public ulong UserDoomTowerData_StageIndicator { get; init; }
    public ulong UserDoomTowerData_SeenSecretChambers { get; init; }

    public static RaidMetadataOffsets Resolve(string gameAssemblyPath, string metadataPath)
    {
        var loader = new Il2CppToolkit.Model.Loader();
        loader.Init(gameAssemblyPath, metadataPath);
        var model = new TypeModel(loader);

        var byName = new Dictionary<string, TypeDescriptor>(StringComparer.Ordinal);
        foreach (var td in model.TypeDescriptors)
        {
            if (!string.IsNullOrEmpty(td.Name) && !byName.ContainsKey(td.Name))
                byName[td.Name] = td;
        }

        ulong FieldOffset(string typeName, string fieldName)
        {
            string? cur = typeName;
            for (int depth = 0; depth < 8 && !string.IsNullOrEmpty(cur); depth++)
            {
                if (!byName.TryGetValue(cur, out var td))
                    break;
                var field = td.Fields.FirstOrDefault(f => f.Name == fieldName);
                if (field != null)
                    return field.Offset;
                cur = td.Base?.Name;
            }
            throw new KeyNotFoundException($"Field '{fieldName}' not found on type '{typeName}' (or its base types).");
        }

        ulong TryFieldOffset(string typeName, params string[] fieldNames)
        {
            foreach (string fn in fieldNames)
            {
                string? cur = typeName;
                for (int depth = 0; depth < 8 && !string.IsNullOrEmpty(cur); depth++)
                {
                    if (!byName.TryGetValue(cur, out var td))
                        break;
                    var field = td.Fields.FirstOrDefault(f => f.Name == fn);
                    if (field != null)
                        return field.Offset;
                    cur = td.Base?.Name;
                }
            }
            return 0;
        }

        var appModelTd = byName["Client.Model.AppModel"];
        int appModelIndex = Array.IndexOf(loader.Metadata.typeDefs, appModelTd.TypeDef);
        if (appModelIndex < 0)
            throw new InvalidOperationException("Client.Model.AppModel TypeDefinitionIndex not found.");

        return new RaidMetadataOffsets
        {
            AppModelTypeDefIndex = appModelIndex,
            AppModel_UserWrapper = FieldOffset("Client.Model.AppModel", "_userWrapper"),

            UserWrapper_Social = FieldOffset("Client.Model.Guard.UserWrapper", "Social"),
            UserWrapper_Account = FieldOffset("Client.Model.Guard.UserWrapper", "Account"),
            UserWrapper_Heroes = FieldOffset("Client.Model.Guard.UserWrapper", "Heroes"),
            UserWrapper_Artifacts = FieldOffset("Client.Model.Guard.UserWrapper", "Artifacts"),
            UserWrapper_BlackMarket = FieldOffset("Client.Model.Guard.UserWrapper", "BlackMarket"),
            UserWrapper_Shards = FieldOffset("Client.Model.Guard.UserWrapper", "Shards"),
            UserWrapper_Inbox = FieldOffset("Client.Model.Guard.UserWrapper", "Inbox"),
            UserWrapper_Quests = FieldOffset("Client.Model.Guard.UserWrapper", "Quests"),
            UserWrapper_GlobalEvents = FieldOffset("Client.Model.Guard.UserWrapper", "GlobalEvents"),
            UserWrapper_DoomTower = FieldOffset("Client.Model.Guard.UserWrapper", "DoomTower"),
            UserWrapper_UserGameSettings = FieldOffset("Client.Model.Guard.UserWrapper", "UserGameSettings"),

            SocialWrapper_SocialData = FieldOffset("Client.Model.Gameplay.Social.SocialWrapper", "SocialData"),
            UserSocialData_PlariumGlobalId = FieldOffset("Client.Model.Gameplay.Social.Data.UserSocialData", "PlariumGlobalId"),

            GameSettingsWrapper_GameSettings = FieldOffset("Client.Model.Gameplay.GameSettings.UserGameSettingsWrapper", "GameSettings"),
            UserGameSettings_Name = FieldOffset("SharedModel.Meta.Settings.UserGameSettings", "Name"),

            AccountWrapper_AccountData = FieldOffset("Client.Model.Gameplay.Account.AccountWrapper", "AccountData"),
            UserAccount_Level = FieldOffset("SharedModel.Meta.Account.UserAccount", "Level"),
            UserAccount_TotalPower = FieldOffset("SharedModel.Meta.Account.UserAccount", "TotalPower"),
            UserAccount_Resources = FieldOffset("SharedModel.Meta.Account.UserAccount", "Resources"),
            Resources_RawValues = FieldOffset("SharedModel.Meta.Account.Resources", "RawValues"),

            BlackMarketWrapper_BlackMarketData = FieldOffset("Client.Model.Gameplay.BlackMarket.BlackMarketWrapper", "BlackMarketData"),
            UserBlackMarketData_Items = FieldOffset("SharedModel.Meta.BlackMarket.UserBlackMarketData", "Items"),
            BmiBox_Count = FieldOffset("SharedModel.Meta.BlackMarket.BmiBox", "Count"),

            ShardWrapper_ShardData = FieldOffset("Client.Model.Gameplay.Shards.ShardWrapper", "ShardData"),
            UserShardData_Shards = FieldOffset("SharedModel.Meta.Shards.UserShardData", "Shards"),
            Shard_TypeId = FieldOffset("SharedModel.Meta.Shards.Shard", "TypeId"),
            Shard_Count = FieldOffset("SharedModel.Meta.Shards.Shard", "Count"),

            InboxWrapper_InboxData = FieldOffset("Client.Model.Gameplay.Inbox.InboxWrapper", "InboxData"),
            UserInboxData_Items = FieldOffset("Client.Model.Gameplay.Inbox.Data.UpdatableUserInboxData", "Items"),
            InboxItem_Id = FieldOffset("SharedModel.Meta.Inbox.InboxItem", "Id"),
            InboxItem_TypeId = FieldOffset("SharedModel.Meta.Inbox.InboxItem", "TypeId"),
            InboxItem_ValidTill = FieldOffset("SharedModel.Meta.Inbox.InboxItem", "ValidTill"),
            InboxItem_Prize = FieldOffset("SharedModel.Meta.Inbox.InboxItem", "Prize"),
            UserPrize_Resources = FieldOffset("SharedModel.Meta.UserPrizes.UserPrize", "Resources"),
            UserPrize_BlackMarketItems = FieldOffset("SharedModel.Meta.UserPrizes.UserPrize", "BlackMarketItems"),
            UserPrize_Artifacts = FieldOffset("SharedModel.Meta.UserPrizes.UserPrize", "Artifacts"),
            UserPrize_Heroes = FieldOffset("SharedModel.Meta.UserPrizes.UserPrize", "Heroes"),

            HeroesWrapper_HeroData = FieldOffset("Client.Model.Gameplay.Heroes.HeroesWrapper", "HeroData"),
            HeroesWrapper_ArtifactData = FieldOffset("Client.Model.Gameplay.Heroes.HeroesWrapper", "ArtifactData"),
            UserHeroData_HeroById = FieldOffset("SharedModel.Meta.Heroes.UserHeroData", "HeroById"),
            UserHeroData_HeroParts = FieldOffset("SharedModel.Meta.Heroes.UserHeroData", "HeroParts"),
            Hero_Type = FieldOffset("SharedModel.Meta.Heroes.Hero", "_type"),
            Hero_Id = FieldOffset("SharedModel.Meta.Heroes.Hero", "Id"),
            Hero_TypeId = FieldOffset("SharedModel.Meta.Heroes.Hero", "TypeId"),
            Hero_Grade = FieldOffset("SharedModel.Meta.Heroes.Hero", "Grade"),
            Hero_Level = FieldOffset("SharedModel.Meta.Heroes.Hero", "Level"),
            Hero_Locked = FieldOffset("SharedModel.Meta.Heroes.Hero", "Locked"),
            Hero_InStorage = FieldOffset("SharedModel.Meta.Heroes.Hero", "InStorage"),
            Hero_InBathhouse = FieldOffset("SharedModel.Meta.Heroes.Hero", "InBathhouse"),
            Hero_Skills = FieldOffset("SharedModel.Meta.Heroes.Hero", "Skills"),
            Hero_MasteryData = FieldOffset("SharedModel.Meta.Heroes.Hero", "MasteryData"),
            HeroType_Name = FieldOffset("SharedModel.Meta.Heroes.HeroType", "Name"),
            HeroType_Fraction = FieldOffset("SharedModel.Meta.Heroes.HeroType", "Fraction"),
            HeroType_Rarity = FieldOffset("SharedModel.Meta.Heroes.HeroType", "Rarity"),
            SharedLTextKey_DefaultValue = FieldOffset("SharedModel.Common.Localization.SharedLTextKey", "DefaultValue"),
            HeroMasteryData_Masteries = FieldOffset("SharedModel.Meta.Masteries.HeroMasteryData", "Masteries"),
            Skill_Level = FieldOffset("SharedModel.Meta.Skills.Skill", "Level"),

            UserArtifactData_Artifacts = FieldOffset("SharedModel.Meta.Artifacts.UserArtifactData", "Artifacts"),
            Artifact_SetKindId = FieldOffset("SharedModel.Meta.Artifacts.Artifact", "_setKindId"),
            Artifact_Level = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_level", "Level"),
            Artifact_RankId = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_rankId", "RankId", "_grade"),

            QuestWrapper_QuestData = FieldOffset("Client.Model.Gameplay.Quests.QuestWrapper", "QuestData"),
            QuestWrapper_Quests = FieldOffset("Client.Model.Gameplay.Quests.QuestWrapper", "Quests"),
            UserQuestData_OpenedStates = FieldOffset("SharedModel.Meta.Quests.Data.UserQuestData", "OpenedStates"),
            UserQuestData_PeriodicData = TryFieldOffset("SharedModel.Meta.Quests.Data.UserQuestData", "PeriodicData"),
            UserQuestData_AdvancedDailyData = TryFieldOffset("SharedModel.Meta.Quests.Data.UserQuestData", "AdvancedDailyData"),
            UserQuestDataPeriodic_Groups = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserQuestDataPeriodic", "Groups"),
            UserPeriodicQuestGroupData_GroupId = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserPeriodicQuestGroupData", "GroupId"),
            UserPeriodicQuestGroupData_PeriodicQuestsData = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserPeriodicQuestGroupData", "PeriodicQuestsData"),
            UserPeriodicQuestStateData_QuestId = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserPeriodicQuestStateData", "QuestId"),
            UserPeriodicQuestStateData_QuestStateId = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserPeriodicQuestStateData", "QuestStateId"),
            UserPeriodicQuestStateData_QuestState = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserPeriodicQuestStateData", "QuestState"),
            UserPeriodicQuestStateData_GroupId = TryFieldOffset("SharedModel.Meta.PeriodicQuests.Data.UserData.UserPeriodicQuestStateData", "GroupId"),
            UserQuestAdvancedDailyData_CompletedThisPeriodDailyQuests = TryFieldOffset("SharedModel.Meta.Quests.Data.UserQuestAdvancedDailyData", "CompletedThisPeriodDailyQuests"),
            QuestState_QuestId = FieldOffset("SharedModel.Meta.Quests.Data.QuestState", "QuestId"),
            QuestState_PrizeGiven = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "PrizeGiven"),
            QuestState_StateId = FieldOffset("SharedModel.Meta.Quests.Data.QuestState", "StateId"),
            QuestState_PeriodicQuestGroupId = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "PeriodicQuestGroupId"),
            QuestState_AdvancedDailyTypeId = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "AdvancedDailyTypeId"),
            Quest_CategoryId = FieldOffset("SharedModel.Meta.Quests.Data.Quest", "CategoryId"),
            Quest_Name = FieldOffset("SharedModel.Meta.Quests.Data.Quest", "Name"),
            Quest_Description = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "Description"),

            GlobalEventsWrapper_DataJson = FieldOffset("Client.Model.Gameplay.GlobalEvents.GlobalEventsWrapper", "DataJson"),

            DoomTowerWrapper_StageData = FieldOffset("Client.Model.Gameplay.DoomTower.DoomTowerWrapper", "StageData"),
            UserStageData_DoomTowerData = FieldOffset("SharedModel.Meta.Stages.UserStageData", "DoomTowerData"),
            UserDoomTowerData_StageIndicator = FieldOffset("SharedModel.Meta.Stages.UserDoomTowerData", "StageIndicator"),
            UserDoomTowerData_SeenSecretChambers = FieldOffset("SharedModel.Meta.Stages.UserDoomTowerData", "SeenSecretChambers"),
        };
    }
}

public sealed class LiveInboxEntry
{
    public int Id { get; set; }
    public int TypeId { get; set; }
    public string Kind { get; set; } = "other";
    public string Label { get; set; } = "";
    public int Amount { get; set; } = 1;
    public DateTime? ValidTillUtc { get; set; }
    public double? HoursRemaining { get; set; }
}

public sealed class LiveHeroEntry
{
    public int Id { get; set; }
    public int TypeId { get; set; }
    public string Name { get; set; } = "";
    public int Rarity { get; set; }
    public int Fraction { get; set; }
    public int Grade { get; set; }
    public int Level { get; set; }
    public int Ascension { get; set; }
    public bool Locked { get; set; }
    public bool InStorage { get; set; }
    public bool InBathhouse { get; set; }
    public int MasteryCount { get; set; }
    public int BooksInvested { get; set; }
}

public sealed class LiveQuestEntry
{
    public int QuestId { get; set; }
    public int CategoryId { get; set; }
    public string Group { get; set; } = "daily"; // daily | weekly | monthly | advanced
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public bool Completed { get; set; }
    public bool ReadyToClaim { get; set; }
    public bool Claimed { get; set; }
}

public sealed class LiveRaidSnapshot
{
    public string AccountName { get; set; } = "";
    public long PlariumGlobalId { get; set; }
    public int AccountLevel { get; set; }
    public long AccountPower { get; set; }
    public DateTime SnapshotUtc { get; set; } = DateTime.UtcNow;

    public Dictionary<int, double> RawResources { get; set; } = new();
    public Dictionary<int, int> BlackMarketCounts { get; set; } = new();
    public Dictionary<int, int> Shards { get; set; } = new();
    public List<LiveInboxEntry> InboxItems { get; set; } = new();
    public List<LiveHeroEntry> Heroes { get; set; } = new();
    public int FragmentsReadyCount { get; set; }
    public int BloodshieldAccessoriesOwned { get; set; }
    public int GearBacklog12To15 { get; set; }
    public bool GearBacklogScanned { get; set; }
    public List<LiveQuestEntry> Quests { get; set; } = new();
    public int AdvancedDailyCumulative { get; set; }
    public string? GlobalEventsDataJson { get; set; }
    public Dictionary<int, int> DoomTowerStageIndicator { get; set; } = new();
    public int DoomTowerSeenSecretChambers { get; set; }
    public List<string> Warnings { get; set; } = new();
}

public static class RaidLiveExtractor
{
    public static LiveRaidSnapshot ReadSnapshot(ExternalMemoryReader mem, Il2CppRuntimeLayout layout, RaidMetadataOffsets off)
    {
        ulong tablePtr = mem.ReadUInt64(mem.GameAssemblyBase + layout.TypeInfoDefinitionTableRva);
        if (tablePtr < 0x10000)
            throw new InvalidOperationException("s_TypeInfoDefinitionTable is null (is Raid still loading?).");

        ulong appModelKlass = mem.ReadUInt64(tablePtr + (ulong)off.AppModelTypeDefIndex * 8UL);
        if (appModelKlass < 0x10000)
            throw new InvalidOperationException("AppModel Il2CppClass* not initialized yet (wait until Bastion loads).");

        string klassName = mem.ReadCString(mem.ReadUInt64(appModelKlass + (ulong)layout.ClassNameOffset));
        if (klassName != "AppModel")
            throw new InvalidOperationException($"TypeInfo sanity check failed: expected 'AppModel', got '{klassName}'.");

        ulong singleInstKlass = mem.ReadUInt64(appModelKlass + (ulong)layout.ClassParentOffset);
        ulong staticFieldsPtr = mem.ReadUInt64(singleInstKlass + (ulong)layout.ClassStaticFieldsOffset);
        if (staticFieldsPtr < 0x10000)
            throw new InvalidOperationException("SingleInstance<AppModel>.static_fields is null.");

        ulong appModelInstance = 0;
        for (ulong probe = 0; probe <= 0x20; probe += 8)
        {
            if (mem.TryReadUInt64(staticFieldsPtr + probe, out ulong candidate)
                && candidate >= 0x10000
                && mem.TryReadUInt64(candidate, out ulong objKlass)
                && objKlass == appModelKlass)
            {
                appModelInstance = candidate;
                break;
            }
        }
        if (appModelInstance == 0)
            throw new InvalidOperationException("AppModel._instance not found in SingleInstance<AppModel> static fields.");

        ulong userWrapper = mem.ReadUInt64(appModelInstance + off.AppModel_UserWrapper);
        if (userWrapper < 0x10000)
            throw new InvalidOperationException("AppModel._userWrapper is null (not logged into account yet).");

        var snap = new LiveRaidSnapshot { SnapshotUtc = DateTime.UtcNow };

        // 1. Identity
        try
        {
            ulong socialWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Social);
            if (socialWrapper >= 0x10000)
            {
                ulong socialData = mem.ReadUInt64(socialWrapper + off.SocialWrapper_SocialData);
                if (socialData >= 0x10000)
                    snap.PlariumGlobalId = mem.ReadInt64(socialData + off.UserSocialData_PlariumGlobalId);
            }

            ulong settingsWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_UserGameSettings);
            if (settingsWrapper >= 0x10000)
            {
                ulong gameSettings = mem.ReadUInt64(settingsWrapper + off.GameSettingsWrapper_GameSettings);
                if (gameSettings >= 0x10000)
                    snap.AccountName = mem.ReadManagedString(mem.ReadUInt64(gameSettings + off.UserGameSettings_Name));
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Identity: {ex.Message}"); }

        // 2. Account & Resources
        try
        {
            ulong accountWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Account);
            if (accountWrapper >= 0x10000)
            {
                ulong accData = mem.ReadUInt64(accountWrapper + off.AccountWrapper_AccountData);
                if (accData >= 0x10000)
                {
                    snap.AccountLevel = mem.ReadInt32(accData + off.UserAccount_Level);
                    snap.AccountPower = (long)Math.Round(mem.ReadDouble(accData + off.UserAccount_TotalPower));
                    ulong resObj = mem.ReadUInt64(accData + off.UserAccount_Resources);
                    if (resObj >= 0x10000)
                        snap.RawResources = mem.ReadDictionaryIntDouble(mem.ReadUInt64(resObj + off.Resources_RawValues));
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Account: {ex.Message}"); }

        // 3. BlackMarket (Brews, Chickens, Tomes, XP Barrels, Feasts)
        try
        {
            ulong bmWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_BlackMarket);
            if (bmWrapper >= 0x10000)
            {
                ulong bmData = mem.ReadUInt64(bmWrapper + off.BlackMarketWrapper_BlackMarketData);
                if (bmData >= 0x10000)
                {
                    var boxes = mem.ReadDictionaryIntPointer(mem.ReadUInt64(bmData + off.UserBlackMarketData_Items));
                    foreach (var (itemId, boxPtr) in boxes)
                    {
                        int cnt = mem.ReadInt32(boxPtr + off.BmiBox_Count);
                        if (cnt > 0) snap.BlackMarketCounts[itemId] = cnt;
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"BlackMarket: {ex.Message}"); }

        // 4. Shards
        try
        {
            ulong shardWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Shards);
            if (shardWrapper >= 0x10000)
            {
                ulong shardData = mem.ReadUInt64(shardWrapper + off.ShardWrapper_ShardData);
                if (shardData >= 0x10000)
                {
                    foreach (ulong shardPtr in mem.ReadListPointers(mem.ReadUInt64(shardData + off.UserShardData_Shards)))
                    {
                        int typeId = mem.ReadInt32(shardPtr + off.Shard_TypeId);
                        int cnt = mem.ReadInt32(shardPtr + off.Shard_Count);
                        snap.Shards[typeId] = cnt;
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Shards: {ex.Message}"); }

        // 5. Heroes (Full Roster + Masteries + Skills + Vaults + Fragments + Bloodshield count)
        try
        {
            ulong heroesWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Heroes);
            if (heroesWrapper >= 0x10000)
            {
                ulong heroData = mem.ReadUInt64(heroesWrapper + off.HeroesWrapper_HeroData);
                if (heroData >= 0x10000)
                {
                    // Fragments ready to summon (>= 100 parts)
                    try
                    {
                        var parts = mem.ReadDictionaryIntInt(mem.ReadUInt64(heroData + off.UserHeroData_HeroParts));
                        snap.FragmentsReadyCount = parts.Values.Count(v => v >= 100);
                    }
                    catch { }

                    // All champions in Inventory, Master Vault & Reserve Vault
                    var heroMap = mem.ReadDictionaryIntPointer(mem.ReadUInt64(heroData + off.UserHeroData_HeroById), 3000);
                    var nameCache = new Dictionary<ulong, (string Name, int Rarity, int Fraction)>();
                    foreach (var (_, heroPtr) in heroMap)
                    {
                        try
                        {
                            int id = mem.ReadInt32(heroPtr + off.Hero_Id);
                            int typeId = mem.ReadInt32(heroPtr + off.Hero_TypeId);
                            int grade = mem.ReadInt32(heroPtr + off.Hero_Grade);
                            int level = mem.ReadInt32(heroPtr + off.Hero_Level);
                            bool locked = mem.ReadBool(heroPtr + off.Hero_Locked);
                            bool inStorage = mem.ReadBool(heroPtr + off.Hero_InStorage);
                            bool inBathhouse = mem.ReadBool(heroPtr + off.Hero_InBathhouse);

                            ulong heroTypePtr = mem.ReadUInt64(heroPtr + off.Hero_Type);
                            string hName = $"Champ#{typeId}";
                            int rarity = 0, fraction = 0;
                            if (heroTypePtr >= 0x10000)
                            {
                                if (!nameCache.TryGetValue(heroTypePtr, out var cached))
                                {
                                    ulong ltextPtr = mem.ReadUInt64(heroTypePtr + off.HeroType_Name);
                                    string nm = ltextPtr >= 0x10000
                                        ? mem.ReadManagedString(mem.ReadUInt64(ltextPtr + off.SharedLTextKey_DefaultValue))
                                        : string.Empty;
                                    int r = mem.ReadInt32(heroTypePtr + off.HeroType_Rarity);
                                    int fr = mem.ReadInt32(heroTypePtr + off.HeroType_Fraction);
                                    cached = (string.IsNullOrWhiteSpace(nm) ? $"Champ#{typeId}" : nm, r, fr);
                                    nameCache[heroTypePtr] = cached;
                                }
                                (hName, rarity, fraction) = cached;
                            }

                            int masteryCount = 0;
                            ulong masteryPtr = mem.ReadUInt64(heroPtr + off.Hero_MasteryData);
                            if (masteryPtr >= 0x10000)
                            {
                                var mList = mem.ReadListInts(mem.ReadUInt64(masteryPtr + off.HeroMasteryData_Masteries), 50);
                                masteryCount = mList.Count;
                            }

                            int booksInvested = 0;
                            ulong skillsPtr = mem.ReadUInt64(heroPtr + off.Hero_Skills);
                            if (skillsPtr >= 0x10000)
                            {
                                foreach (ulong skPtr in mem.ReadListPointers(skillsPtr, 12))
                                {
                                    int lvl = mem.ReadInt32(skPtr + off.Skill_Level);
                                    if (lvl > 1 && lvl < 20) booksInvested += (lvl - 1);
                                }
                            }

                            snap.Heroes.Add(new LiveHeroEntry
                            {
                                Id = id,
                                TypeId = typeId,
                                Name = hName,
                                Rarity = rarity,
                                Fraction = fraction,
                                Grade = grade,
                                Level = level,
                                Ascension = Math.Abs(typeId % 10),
                                Locked = locked,
                                InStorage = inStorage,
                                InBathhouse = inBathhouse,
                                MasteryCount = masteryCount,
                                BooksInvested = booksInvested,
                            });
                        }
                        catch { }
                    }
                }

                // Artifacts: count Bloodshield accessories (SetKindId == 1002) + 5*/6* gear parked at +12..+15
                try
                {
                    ulong artData = mem.ReadUInt64(heroesWrapper + off.HeroesWrapper_ArtifactData);
                    if (artData >= 0x10000)
                    {
                        int bsCount = 0;
                        int backlogCount = 0;
                        bool canScanBacklog = off.Artifact_Level > 0 && off.Artifact_RankId > 0;
                        foreach (ulong artPtr in mem.ReadListPointers(mem.ReadUInt64(artData + off.UserArtifactData_Artifacts), 4000))
                        {
                            if (mem.ReadInt32(artPtr + off.Artifact_SetKindId) == 1002)
                                bsCount++;
                            if (canScanBacklog)
                            {
                                int lvl = mem.ReadInt32(artPtr + off.Artifact_Level);
                                int rank = mem.ReadInt32(artPtr + off.Artifact_RankId);
                                if (rank >= 5 && lvl >= 12 && lvl <= 15)
                                    backlogCount++;
                            }
                        }
                        snap.BloodshieldAccessoriesOwned = bsCount;
                        if (canScanBacklog)
                        {
                            snap.GearBacklog12To15 = backlogCount;
                            snap.GearBacklogScanned = true;
                        }
                    }
                }
                catch (Exception ex) { snap.Warnings.Add($"Artifacts: {ex.Message}"); }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Heroes: {ex.Message}"); }

        // 6. Inbox (items + exact expiration countdown)
        try
        {
            ulong inboxWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Inbox);
            if (inboxWrapper >= 0x10000)
            {
                ulong inboxData = mem.ReadUInt64(inboxWrapper + off.InboxWrapper_InboxData);
                if (inboxData >= 0x10000)
                {
                    DateTime now = DateTime.UtcNow;
                    foreach (ulong itemPtr in mem.ReadListPointers(mem.ReadUInt64(inboxData + off.UserInboxData_Items)))
                    {
                        try
                        {
                            int id = mem.ReadInt32(itemPtr + off.InboxItem_Id);
                            int typeId = mem.ReadInt32(itemPtr + off.InboxItem_TypeId);
                            DateTime? validTill = mem.ReadManagedDateTimeUtc(itemPtr + off.InboxItem_ValidTill);
                            double? hoursLeft = validTill.HasValue ? Math.Round((validTill.Value - now).TotalHours, 1) : null;

                            var entry = new LiveInboxEntry { Id = id, TypeId = typeId, ValidTillUtc = validTill, HoursRemaining = hoursLeft };
                            ulong prizePtr = mem.ReadUInt64(itemPtr + off.InboxItem_Prize);
                            if (prizePtr >= 0x10000)
                            {
                                var bmItems = mem.ReadDictionaryIntInt(mem.ReadUInt64(prizePtr + off.UserPrize_BlackMarketItems));
                                if (bmItems.TryGetValue(1, out int eRefills) && eRefills > 0)
                                {
                                    entry.Kind = "energy_refill"; entry.Label = "Energy Refill"; entry.Amount = eRefills;
                                }
                                else if (bmItems.TryGetValue(2, out int aRefills) && aRefills > 0)
                                {
                                    entry.Kind = "arena_refill"; entry.Label = "Classic Arena Refill"; entry.Amount = aRefills;
                                }
                                else if (bmItems.TryGetValue(3, out int ttaRefills) && ttaRefills > 0)
                                {
                                    entry.Kind = "tta_refill"; entry.Label = "Tag Arena Refill"; entry.Amount = ttaRefills;
                                }
                                else if (bmItems.Count > 0)
                                {
                                    var first = bmItems.First();
                                    entry.Kind = first.Key is >= 3001 and <= 3004 ? "xp_boost" : "black_market";
                                    entry.Label = first.Key is >= 3001 and <= 3004 ? "XP Boost" : $"Item #{first.Key}";
                                    entry.Amount = first.Value;
                                }
                                else
                                {
                                    ulong resPtr = mem.ReadUInt64(prizePtr + off.UserPrize_Resources);
                                    if (resPtr >= 0x10000)
                                    {
                                        var resMap = mem.ReadDictionaryIntDouble(mem.ReadUInt64(resPtr + off.Resources_RawValues));
                                        if (resMap.TryGetValue(1, out double eAmt) && eAmt > 0)
                                        {
                                            entry.Kind = "energy_flat"; entry.Label = $"{(int)Math.Round(eAmt)} Energy"; entry.Amount = (int)Math.Round(eAmt);
                                        }
                                        else if (resMap.TryGetValue(400, out double mbAmt) && mbAmt > 0)
                                        {
                                            entry.Kind = "multi_battle"; entry.Label = $"{(int)Math.Round(mbAmt)} Multi-Battles"; entry.Amount = (int)Math.Round(mbAmt);
                                        }
                                        else if (resMap.Count > 0)
                                        {
                                            var first = resMap.First();
                                            entry.Kind = "resource"; entry.Label = $"Res #{first.Key} x{(int)Math.Round(first.Value)}"; entry.Amount = (int)Math.Round(first.Value);
                                        }
                                    }
                                    if (entry.Kind == "other")
                                    {
                                        var arts = mem.ReadListPointers(mem.ReadUInt64(prizePtr + off.UserPrize_Artifacts), 100);
                                        var heroes = mem.ReadListPointers(mem.ReadUInt64(prizePtr + off.UserPrize_Heroes), 100);
                                        if (arts.Count > 0) { entry.Kind = "artifact"; entry.Label = $"{arts.Count}x Artifact"; entry.Amount = arts.Count; }
                                        else if (heroes.Count > 0) { entry.Kind = "champion"; entry.Label = $"{heroes.Count}x Champion"; entry.Amount = heroes.Count; }
                                    }
                                }
                            }
                            snap.InboxItems.Add(entry);
                        }
                        catch { }
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Inbox: {ex.Message}"); }

        // 7. Live Quests (Daily, Weekly, Monthly via PeriodicData + Advanced Daily via OpenedStates)
        try
        {
            ulong qWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Quests);
            if (qWrapper >= 0x10000)
            {
                ulong qData = mem.ReadUInt64(qWrapper + off.QuestWrapper_QuestData);
                var qDefMap = mem.ReadDictionaryIntPointer(mem.ReadUInt64(qWrapper + off.QuestWrapper_Quests), 5000);

                (int catId, string name, string desc) ReadQuestMeta(int qId)
                {
                    if (!qDefMap.TryGetValue(qId, out ulong qDefPtr) || qDefPtr < 0x10000)
                        return (0, $"Quest #{qId}", "");
                    int cId = mem.ReadInt32(qDefPtr + off.Quest_CategoryId);
                    string nm = "";
                    ulong nPtr = mem.ReadUInt64(qDefPtr + off.Quest_Name);
                    if (nPtr >= 0x10000)
                        nm = mem.ReadManagedString(mem.ReadUInt64(nPtr + off.SharedLTextKey_DefaultValue));
                    string ds = "";
                    if (off.Quest_Description > 0)
                    {
                        ulong dPtr = mem.ReadUInt64(qDefPtr + off.Quest_Description);
                        if (dPtr >= 0x10000)
                            ds = mem.ReadManagedString(mem.ReadUInt64(dPtr + off.SharedLTextKey_DefaultValue));
                    }
                    string label = !string.IsNullOrWhiteSpace(nm) ? nm.Trim() : (!string.IsNullOrWhiteSpace(ds) ? ds.Trim() : $"Quest #{qId}");
                    return (cId, label, ds.Trim());
                }

                if (qData >= 0x10000)
                {
                    var seenPeriodicIds = new HashSet<int>();

                    // 7a. Advanced Daily cumulative milestone counter (towards 275 Legendary Tome)
                    if (off.UserQuestData_AdvancedDailyData > 0 && off.UserQuestAdvancedDailyData_CompletedThisPeriodDailyQuests > 0)
                    {
                        try
                        {
                            ulong advDataPtr = mem.ReadUInt64(qData + off.UserQuestData_AdvancedDailyData);
                            if (advDataPtr >= 0x10000)
                            {
                                int cum = mem.ReadInt32(advDataPtr + off.UserQuestAdvancedDailyData_CompletedThisPeriodDailyQuests);
                                if (cum >= 0 && cum <= 1000)
                                    snap.AdvancedDailyCumulative = cum;
                            }
                        }
                        catch { }
                    }

                    // 7b. Structured Periodic Quests (Daily=1, Weekly=2, Monthly=3)
                    if (off.UserQuestData_PeriodicData > 0 && off.UserQuestDataPeriodic_Groups > 0 && off.UserPeriodicQuestGroupData_PeriodicQuestsData > 0)
                    {
                        try
                        {
                            ulong perDataPtr = mem.ReadUInt64(qData + off.UserQuestData_PeriodicData);
                            if (perDataPtr >= 0x10000)
                            {
                                foreach (ulong grpPtr in mem.ReadListPointers(mem.ReadUInt64(perDataPtr + off.UserQuestDataPeriodic_Groups), 16))
                                {
                                    int grpId = off.UserPeriodicQuestGroupData_GroupId > 0
                                        ? mem.ReadInt32(grpPtr + off.UserPeriodicQuestGroupData_GroupId)
                                        : 0;
                                    string grpName = grpId switch { 1 => "daily", 2 => "weekly", 3 => "monthly", _ => "" };
                                    if (string.IsNullOrEmpty(grpName)) continue;

                                    foreach (ulong pStatePtr in mem.ReadListPointers(mem.ReadUInt64(grpPtr + off.UserPeriodicQuestGroupData_PeriodicQuestsData), 64))
                                    {
                                        int qId = mem.ReadInt32(pStatePtr + off.UserPeriodicQuestStateData_QuestId);
                                        if (qId <= 0) continue;
                                        int pStateId = mem.ReadInt32(pStatePtr + off.UserPeriodicQuestStateData_QuestStateId);
                                        // PeriodicQuestStateId: New=5, Active=10, Completed=15 (Ready to Claim), Closed=20 (Claimed)
                                        bool claimed = pStateId >= 20;
                                        bool readyToClaim = pStateId == 15;
                                        bool completed = pStateId >= 15;

                                        // Cross-check underlying QuestState if linked
                                        if (off.UserPeriodicQuestStateData_QuestState > 0)
                                        {
                                            ulong innerQs = mem.ReadUInt64(pStatePtr + off.UserPeriodicQuestStateData_QuestState);
                                            if (innerQs >= 0x10000)
                                            {
                                                int stId = mem.ReadInt32(innerQs + off.QuestState_StateId);
                                                bool prizeGiven = off.QuestState_PrizeGiven > 0 && mem.ReadBool(innerQs + off.QuestState_PrizeGiven);
                                                if (stId >= 30)
                                                {
                                                    completed = true;
                                                    claimed = claimed || prizeGiven;
                                                    readyToClaim = !claimed;
                                                }
                                            }
                                        }

                                        var (catId, qName, qDesc) = ReadQuestMeta(qId);
                                        seenPeriodicIds.Add(qId);
                                        snap.Quests.Add(new LiveQuestEntry
                                        {
                                            QuestId = qId,
                                            CategoryId = catId > 0 ? catId : 3,
                                            Group = grpName,
                                            Name = qName,
                                            Description = qDesc,
                                            Completed = completed,
                                            ReadyToClaim = readyToClaim,
                                            Claimed = claimed,
                                        });
                                    }
                                }
                            }
                        }
                        catch (Exception ex) { snap.Warnings.Add($"PeriodicQuests: {ex.Message}"); }
                    }

                    // 7c. OpenedStates: Advanced Daily quests (CategoryId == 16) + fallback for Periodic (CategoryId == 3)
                    foreach (ulong stPtr in mem.ReadListPointers(mem.ReadUInt64(qData + off.UserQuestData_OpenedStates), 500))
                    {
                        int qId = mem.ReadInt32(stPtr + off.QuestState_QuestId);
                        if (qId <= 0 || seenPeriodicIds.Contains(qId)) continue;
                        int stateId = mem.ReadInt32(stPtr + off.QuestState_StateId);
                        bool prizeGiven = off.QuestState_PrizeGiven > 0 && mem.ReadBool(stPtr + off.QuestState_PrizeGiven);
                        var (catId, qName, qDesc) = ReadQuestMeta(qId);

                        if (catId == 16) // AdvancedDaily
                        {
                            // Skip the Advanced Daily milestone progress bar entry (AdvancedDailyTypeId == 1)
                            if (off.QuestState_AdvancedDailyTypeId > 0)
                            {
                                bool hasAdvType = mem.ReadBool(stPtr + off.QuestState_AdvancedDailyTypeId);
                                int advType = mem.ReadInt32(stPtr + off.QuestState_AdvancedDailyTypeId + 4);
                                if (hasAdvType && advType == 1) continue;
                            }
                            bool completed = stateId >= 30;
                            snap.Quests.Add(new LiveQuestEntry
                            {
                                QuestId = qId,
                                CategoryId = catId,
                                Group = "advanced",
                                Name = qName,
                                Description = qDesc,
                                Completed = completed,
                                ReadyToClaim = completed && !prizeGiven,
                                Claimed = completed && prizeGiven,
                            });
                        }
                        else if (catId == 3) // Fallback Periodic quest if not already captured by PeriodicData
                        {
                            string grpName = "daily";
                            if (off.QuestState_PeriodicQuestGroupId > 0)
                            {
                                bool hasGrp = mem.ReadBool(stPtr + off.QuestState_PeriodicQuestGroupId);
                                int pGrp = mem.ReadInt32(stPtr + off.QuestState_PeriodicQuestGroupId + 4);
                                if (hasGrp) grpName = pGrp switch { 1 => "daily", 2 => "weekly", 3 => "monthly", _ => "daily" };
                            }
                            bool completed = stateId >= 30;
                            snap.Quests.Add(new LiveQuestEntry
                            {
                                QuestId = qId,
                                CategoryId = catId,
                                Group = grpName,
                                Name = qName,
                                Description = qDesc,
                                Completed = completed,
                                ReadyToClaim = completed && !prizeGiven,
                                Claimed = completed && prizeGiven,
                            });
                        }
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Quests: {ex.Message}"); }

        // 8. Live Global Events JSON
        try
        {
            ulong geWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_GlobalEvents);
            if (geWrapper >= 0x10000)
            {
                string rawJson = mem.ReadManagedString(mem.ReadUInt64(geWrapper + off.GlobalEventsWrapper_DataJson));
                if (!string.IsNullOrWhiteSpace(rawJson))
                    snap.GlobalEventsDataJson = rawJson;
            }
        }
        catch { }

        // 9. Doom Tower Progress
        try
        {
            ulong dtWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_DoomTower);
            if (dtWrapper >= 0x10000)
            {
                ulong stageData = mem.ReadUInt64(dtWrapper + off.DoomTowerWrapper_StageData);
                if (stageData >= 0x10000)
                {
                    ulong dtData = mem.ReadUInt64(stageData + off.UserStageData_DoomTowerData);
                    if (dtData >= 0x10000)
                    {
                        snap.DoomTowerStageIndicator = mem.ReadDictionaryIntInt(mem.ReadUInt64(dtData + off.UserDoomTowerData_StageIndicator), 16);
                        snap.DoomTowerSeenSecretChambers = mem.ReadListInts(mem.ReadUInt64(dtData + off.UserDoomTowerData_SeenSecretChambers), 64).Count;
                    }
                }
            }
        }
        catch { }

        return snap;
    }
}
