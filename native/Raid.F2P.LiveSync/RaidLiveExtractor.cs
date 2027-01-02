using Il2CppToolkit.Model;

namespace Raid.F2P.LiveSync;

public sealed class RaidMetadataOffsets
{
    public int AppModelTypeDefIndex { get; init; }
    public int ArtifactStorageResolverTypeDefIndex { get; init; }
    public int BattleStatsTypeDefIndex { get; init; }
    public ulong BattleStats_Multipliers { get; init; }
    public ulong BattleStats_Health { get; init; }
    public ulong BattleStats_Attack { get; init; }
    public ulong BattleStats_Defence { get; init; }
    public ulong Artifact_RequiredFraction { get; init; }
    public ulong AcademyWrapper_AcademyData { get; init; }
    public ulong UserAcademyData_Guardians { get; init; }
    public ulong UserAcademyGuardiansData_SlotsByFraction { get; init; }
    public ulong AcademyGuardiansRaritySlots_SlotsByRarity { get; init; }
    public ulong AcademyGuardiansSlot_FirstHero { get; init; }
    public ulong AcademyGuardiansSlot_SecondHero { get; init; }
    public ulong AcademyGuardiansSlot_Consumed { get; init; }
    public ulong UserArenaData_Opponents { get; init; }
    public ulong ArenaOpponent_Name { get; init; }
    public ulong ArenaOpponent_Status { get; init; }
    public ulong ArenaOpponent_ArenaPoints { get; init; }
    public ulong ArenaOpponent_TeamSetup { get; init; }
    public ulong ArenaOpponent_MultiTeamSetup { get; init; }
    public ulong ArenaOpponent_MultiStatus { get; init; }
    public ulong ArenaOpponent_TotalPower { get; init; }
    public ulong TeamSetup_CombatPower { get; init; }
    public ulong TeamSetup_HeroSlotSetups { get; init; }
    public ulong TeamSetup_LeaderSlotIndex { get; init; }
    public ulong HeroSlotSetup_HeroTypeId { get; init; }
    public ulong HeroSlotSetup_Slot { get; init; }
    public ulong HeroSlotSetup_Grade { get; init; }
    public ulong HeroSlotSetup_Level { get; init; }
    public ulong HeroSlotSetup_DoubleAscendGrade { get; init; }
    public ulong HeroSlotSetup_EmpowerLevel { get; init; }
    public ulong HeroSlotSetup_Power { get; init; }
    public ulong LeaderSkill_StatKindId { get; init; }
    public ulong LeaderSkill_Amount { get; init; }
    public ulong LeaderSkill_Area { get; init; }
    public ulong AppModel_UserWrapper { get; init; }
    public ulong AppModel_StaticDataManager { get; init; }
    public ulong StaticDataManager_StaticData { get; init; }
    public ulong StaticData_HeroData { get; init; }
    public ulong StaticData_SkillData { get; init; }
    public ulong StaticData_RelicData { get; init; }
    public ulong StaticData_TrainingCampData { get; init; }
    public ulong StaticData_StaticDataLocalization { get; init; }
    public ulong StaticHeroData_HeroExperienceByKey { get; init; }
    public ulong StaticTrainingCampData_XpByHeroGradeBySlotLevel { get; init; }
    public ulong Hero_Experience { get; init; }
    public ulong Quest_Id { get; init; }
    public ulong Quest_GlobalEventInfo { get; init; }
    public ulong GlobalEventQuestInfo_TournamentKindId { get; init; }
    public ulong GlobalEventQuestInfo_GlobalEventSoloTypeId { get; init; }
    public ulong TrainingCampSlotInfo_EffectBonusPower { get; init; }
    public ulong StaticRelicData_RelicTypeById { get; init; }
    public ulong StaticRelicData_RelicTypes { get; init; }
    public ulong RelicType_Id { get; init; }
    public ulong SharedLTextKey_Key { get; init; }
    public ulong ExternalArtifactsStorage_CachedArtifacts { get; init; }
    public ulong CachedArtifacts_Artifacts { get; init; }
    public ulong UserArtifactData_UpdatedArtifacts { get; init; }
    public ulong StaticHeroData_HeroTypes { get; init; }
    public ulong StaticHeroData_HeroTypeById { get; init; }
    public ulong StaticSkillData_SkillTypes { get; init; }
    public ulong StaticSkillData_SkillTypeById { get; init; }

    public ulong UserWrapper_User { get; init; }
    public ulong UserWrapper_Social { get; init; }
    public ulong UserWrapper_Account { get; init; }
    public ulong UserWrapper_Heroes { get; init; }
    public ulong UserWrapper_Artifacts { get; init; }
    public ulong UserWrapper_BlackMarket { get; init; }
    public ulong UserWrapper_Shards { get; init; }
    public ulong UserWrapper_Inbox { get; init; }
    public ulong UserWrapper_Quests { get; init; }
    public ulong UserWrapper_Alliance { get; init; }
    public ulong UserWrapper_GlobalEvents { get; init; }
    public ulong UserWrapper_DoomTower { get; init; }
    public ulong UserWrapper_UserGameSettings { get; init; }

    public ulong User_Id { get; init; }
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
    public ulong Hero_EmpowerLevel { get; init; }
    public ulong Hero_DoubleAscendData { get; init; }
    public ulong Hero_Skills { get; init; }
    public ulong Hero_MasteryData { get; init; }
    public ulong HeroDoubleAscendData_Grade { get; init; }
    public ulong HeroType_Id { get; init; }
    public ulong HeroType_Name { get; init; }
    public ulong HeroType_Fraction { get; init; }
    public ulong HeroType_Rarity { get; init; }
    public ulong HeroType_Forms { get; init; }
    public ulong HeroType_AllElements { get; init; }
    public ulong HeroType_AllRoles { get; init; }
    public ulong HeroType_LeaderSkills { get; init; }
    public ulong HeroType_AllSkillTypes { get; init; }
    public ulong HeroForm_Element { get; init; }
    public ulong HeroForm_Role { get; init; }
    public ulong HeroForm_SkillTypeIds { get; init; }
    public ulong SharedLTextKey_DefaultValue { get; init; }
    public ulong HeroMasteryData_Masteries { get; init; }
    public ulong Skill_Type { get; init; }
    public ulong Skill_TypeId { get; init; }
    public ulong Skill_Level { get; init; }
    public ulong SkillType_Id { get; init; }
    public ulong SkillType_Targets { get; init; }
    public ulong SkillType_ExtendedEffectIcons { get; init; }
    public ulong SkillType_SkillLevelBonuses { get; init; }
    public ulong SkillType_Effects { get; init; }
    public ulong SkillBonus_Type { get; init; }
    public ulong EffectType_KindId { get; init; }
    public ulong EffectType_TargetParams { get; init; }
    public ulong EffectType_ApplyStatusEffectParams { get; init; }
    public ulong EffectType_MultiplierFormula { get; init; }
    public ulong TargetParams_TargetType { get; init; }
    public ulong TargetParams_NotAoeDamage { get; init; }
    public ulong ApplyStatusEffectParams_StatusEffectInfos { get; init; }
    public ulong StatusEffectInfo_TypeId { get; init; }

    // Artifacts (for Bloodshield count + 5*/6* +12..+15 Gear Enhancement backlog + equipped gear per champ)
    public ulong UserArtifactData_Artifacts { get; init; }
    public ulong UserArtifactData_ArtifactDataByHeroId { get; init; }
    public ulong HeroArtifactData_ArtifactIdByKind { get; init; }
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
    public ulong QuestState_Completions { get; init; }
    public ulong QuestState_Prize { get; init; }
    public ulong QuestState_Prizes { get; init; }
    public ulong QuestState_PeriodicQuestGroupId { get; init; }
    public ulong QuestState_AdvancedDailyTypeId { get; init; }
    public ulong Quest_CategoryId { get; init; }
    public ulong Quest_Name { get; init; }
    public ulong Quest_Description { get; init; }
    public ulong Quest_Prize { get; init; }
    public ulong Quest_Prizes { get; init; }

    // Alliance (Demon Lord Clan Boss, Hydra, Chimera)
    public ulong AllianceWrapper_Alliance { get; init; }
    public ulong AllianceWrapper_UserAllianceData { get; init; }
    public ulong Alliance_Name { get; init; }
    public ulong Alliance_GameData { get; init; }
    public ulong AllianceGameData_BossData { get; init; }
    public ulong AllianceGameData_HydraData { get; init; }
    public ulong AllianceGameData_ChimeraData { get; init; }
    public ulong AllianceBossData_Bosses { get; init; }
    public ulong AllianceBoss_Id { get; init; }
    public ulong AllianceBoss_HealthLeft { get; init; }
    public ulong AllianceBoss_Element { get; init; }
    public ulong AllianceBoss_AttackInfoByUserId { get; init; }
    public ulong AllianceHydraData_Hydras { get; init; }
    public ulong AllianceHydra_Difficulty { get; init; }
    public ulong AllianceHydra_HealthLeft { get; init; }
    public ulong AllianceHydra_AttackInfoByUserId { get; init; }
    public ulong AllianceChimeraData_Chimeras { get; init; }
    public ulong AllianceChimera_Difficulty { get; init; }
    public ulong AllianceChimera_HealthLeft { get; init; }
    public ulong AllianceChimera_AttackInfoByUserId { get; init; }
    public ulong AllianceAttackShortInfo_GivenDamage { get; init; }
    public ulong AllianceAttackShortInfo_SpentKeys { get; init; }
    public ulong UserAllianceData_MaxSingleDamageByBossId { get; init; }
    public ulong UserAllianceData_RewardInfo { get; init; }
    public ulong UserAllianceBossRewardInfo_RewardsByBossId { get; init; }
    public ulong UserAllianceData_HydraData { get; init; }
    public ulong UserAllianceHydraData_MaxSingleDamage { get; init; }
    public ulong UserAllianceData_ChimeraData { get; init; }
    public ulong UserAllianceChimeraData_MaxSingleDamage { get; init; }

    // Global Events & CvC Personal Rewards Detection
    public ulong UserWrapper_CvcTournament { get; init; }
    public ulong CvcTournamentWrapper_CvcData { get; init; }
    public ulong CvcTournamentWrapper_CachedQuest { get; init; }
    public ulong UserCvcData_QuestActive { get; init; }
    public ulong GlobalEventsWrapper_EventsData { get; init; }
    public ulong GlobalEventsData_Events { get; init; }
    public ulong GlobalEvent_QuestData { get; init; }
    public ulong GlobalEventQuestData_Quest { get; init; }
    public ulong Quest_CvcTournamentInfo { get; init; }
    public ulong GlobalEventCvcTournamentInfo_PersonalRewardsByLeague { get; init; }
    public ulong GlobalEventsWrapper_DataJson { get; init; }

    // Doom Tower & Stage Progress (Dungeons, Iron Twins, Sand Devil, Shogun, Faction Wars)
    public ulong StaticData_StageData { get; init; }
    public ulong StaticStageData_RegionsById { get; init; }
    public ulong Region_StageIdsByDifficulty { get; init; }
    public ulong Region_StagesByDifficulty { get; init; }
    public ulong Stage_Id { get; init; }
    public ulong Stage_SecretChamber { get; init; }
    public ulong Stage_Number { get; init; }
    public ulong UserWrapper_Stages { get; init; }
    public ulong StageWrapper_StageData { get; init; }
    public ulong UserStageData_BattleResultsByStageId { get; init; }
    public ulong StageStats_Passed { get; init; }
    public ulong StageStats_BestTimeInSeconds { get; init; }
    public ulong StageStats_Stars { get; init; }
    public ulong DoomTowerWrapper_StageData { get; init; }
    public ulong UserStageData_DoomTowerData { get; init; }
    public ulong UserDoomTowerData_StageIndicator { get; init; }
    public ulong UserDoomTowerData_SeenSecretChambers { get; init; }
    public ulong UserDoomTowerData_BattleResultsByStageId { get; init; }

    // Village (Gem Mine, Sparring Pit, Great Hall, Live Arena Area Bonuses)
    public ulong UserWrapper_Village { get; init; }
    public ulong VillageWrapper_VillageData { get; init; }
    public ulong UserVillageData_BuildingByTypeId { get; init; }
    public ulong UserVillageData_ProducedGemsCount { get; init; }
    public ulong UserVillageData_ExcessGemMineHours { get; init; }
    public ulong UserVillageData_CapitolBonus { get; init; }
    public ulong UserVillageData_ObservatoryBonus { get; init; }
    public ulong Building_Level { get; init; }

    // Arenas (Classic, Tag 3v3, Live Arena)
    public ulong UserWrapper_Arena { get; init; }
    public ulong ArenaWrapper_ArenaData { get; init; }
    public ulong ArenaWrapper_LeagueId { get; init; }
    public ulong UserArenaData_ArenaPoints { get; init; }
    public ulong UserArenaData_VictoriesThisWeek { get; init; }
    public ulong UserArenaData_LossesThisWeek { get; init; }
    public ulong UserArenaData_AvailableWeeklyRewards { get; init; }
    public ulong UserWrapper_Arena3x3 { get; init; }
    public ulong Arena3x3Wrapper_Data { get; init; }
    public ulong UserArena3x3Data_LeagueId { get; init; }
    public ulong UserWrapper_LiveArena { get; init; }
    public ulong LiveArenaWrapper_LiveArenaData { get; init; }
    public ulong UserLiveArenaData_Points { get; init; }
    public ulong UserLiveArenaData_Victories { get; init; }
    public ulong UserLiveArenaData_Defeats { get; init; }

    // Altar of Souls (Soul Merchant & Wishlist)
    public ulong UserWrapper_DoubleAscend { get; init; }
    public ulong DoubleAscendWrapper_DoubleAscendData { get; init; }
    public ulong UserDoubleAscendData_WishedHeroesByRarity { get; init; }
    public ulong UserDoubleAscendData_SoulMarketItems { get; init; }
    public ulong SoulMarketItem_Bought { get; init; }
    public ulong SoulMarketItem_SoulType { get; init; }
    public ulong SoulMarketItem_Price { get; init; }
    public ulong HeroSoulType_Grade { get; init; }
    public ulong HeroSoulType_Rarity { get; init; }
    public ulong HeroSoulType_PerfectState { get; init; }
    public ulong HeroSoulType_BaseHeroTypeId { get; init; }

    // Relics & Relic Pity
    public ulong UserWrapper_Relics { get; init; }
    public ulong RelicsWrapper_RelicsData { get; init; }
    public ulong UserRelicData_Relics { get; init; }
    public ulong UserRelicData_RelicDataByHeroId { get; init; }
    public ulong UserRelicData_RarityPityCounter { get; init; }
    public ulong Relic_Id { get; init; }
    public ulong Relic_TypeId { get; init; }
    public ulong Relic_Rank { get; init; }
    public ulong Relic_Level { get; init; }
    public ulong Relic_Type { get; init; }
    public ulong RelicType_Name { get; init; }
    public ulong RelicType_Rarity { get; init; }
    public ulong HeroRelicData_RelicIds { get; init; }

    // Cursed City, Grim Forest & Abyss Devourer (LiveBoss)
    public ulong UserStageData_CursedCityData { get; init; }
    public ulong UserCursedCityData_BattleResultsByStageId { get; init; }
    public ulong UserStageData_FoggyForestData { get; init; }
    public ulong UserFoggyForestData_DifficultyDatas { get; init; }
    public ulong UserFoggyForestDifficultyData_DifficultyId { get; init; }
    public ulong UserFoggyForestDifficultyData_ProgressionData { get; init; }
    public ulong UserFoggyForestProgressionData_Level { get; init; }
    public ulong UserFoggyForestProgressionData_Experience { get; init; }
    public ulong UserWrapper_LiveBoss { get; init; }
    public ulong LiveBossWrapper_LiveBossData { get; init; }
    public ulong UserLiveBossData_LockedChampionIds { get; init; }
    public ulong UserLiveBossData_HighestUnlockedDifficulty { get; init; }

    // Champion Base Stats & Equipped Artifact Stat Bonuses
    public ulong HeroForm_BaseStats { get; init; }
    public ulong BattleStats_Speed { get; init; }
    public ulong BattleStats_Resistance { get; init; }
    public ulong BattleStats_Accuracy { get; init; }
    public ulong BattleStats_CriticalChance { get; init; }
    public ulong BattleStats_CriticalDamage { get; init; }
    public ulong Artifact_Id { get; init; }
    public ulong Artifact_PrimaryBonus { get; init; }
    public ulong Artifact_SecondaryBonuses { get; init; }
    public ulong Artifact_AscendBonus { get; init; }
    public ulong ArtifactBonus_KindId { get; init; }
    public ulong ArtifactBonus_Value { get; init; }
    public ulong ArtifactBonus_PowerUpValue { get; init; }
    public ulong BonusValue_IsAbsolute { get; init; }
    public ulong BonusValue_Value { get; init; }

    // Global Event Dates & Fallback Metadata
    public ulong GlobalEvent_DateCondition { get; init; }
    public ulong GlobalEvent_InterfaceSettingsJson { get; init; }
    public ulong GlobalRatingDateCondition_Start { get; init; }
    public ulong GlobalRatingDateCondition_End { get; init; }

    // Marketplace (MagicShop), Tag Bazaar (Arena3x3Shop), & Sparring Pit (Academy.TrainingCamp)
    public ulong UserWrapper_MagicShop { get; init; }
    public ulong MagicShopWrapper_MagicShopData { get; init; }
    public ulong UserMagicShopData_Items { get; init; }
    public ulong UserMagicShopData_PurchasedItems { get; init; }
    public ulong UserMagicShopData_LastRefreshTime { get; init; }
    public ulong UserMagicShopData_SlotCount { get; init; }
    public ulong UserMagicShopData_AncientShardPurchaseCount { get; init; }
    public ulong MagicShopItem_Id { get; init; }
    public ulong MagicShopItem_TypeId { get; init; }
    public ulong MagicShopItem_Prize { get; init; }
    public ulong MagicShopItem_Price { get; init; }
    public ulong HeroPrize_HeroTypeId { get; init; }
    public ulong Artifact_KindId { get; init; }
    public ulong Artifact_RarityId { get; init; }
    public ulong UserArena3x3Data_BoughtItems { get; init; }
    public ulong UserArena3x3ShopItemData_ItemId { get; init; }
    public ulong UserArena3x3ShopItemData_PurchasesCount { get; init; }
    public ulong UserArena3x3ShopItemData_LastPurchaseTime { get; init; }
    public ulong UserWrapper_Academy { get; init; }
    public ulong AcademyWrapper_TrainingCamp { get; init; }
    public ulong TrainingCampWrapper_TrainingCampData { get; init; }
    public ulong UserTrainingCampData_Slots { get; init; }
    public ulong TrainingCampSlotInfo_Index { get; init; }
    public ulong TrainingCampSlotInfo_Level { get; init; }
    public ulong TrainingCampSlotInfo_HeroId { get; init; }
    public ulong TrainingCampSlotInfo_TrainingStartTime { get; init; }
    public ulong TrainingCampSlotInfo_IsAutoLevelUp { get; init; }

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

        int artifactResolverIndex = -1;
        if (byName.TryGetValue("SharedModel.Meta.Artifacts.ArtifactStorage.ArtifactStorageResolver", out var artResTd))
            artifactResolverIndex = Array.IndexOf(loader.Metadata.typeDefs, artResTd.TypeDef);

        int battleStatsIndex = -1;
        if (byName.TryGetValue("SharedModel.Meta.Heroes.BattleStats", out var bsTd))
            battleStatsIndex = Array.IndexOf(loader.Metadata.typeDefs, bsTd.TypeDef);

        return new RaidMetadataOffsets
        {
            AppModelTypeDefIndex = appModelIndex,
            ArtifactStorageResolverTypeDefIndex = artifactResolverIndex,
            BattleStatsTypeDefIndex = battleStatsIndex,
            BattleStats_Multipliers = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Multipliers"),
            BattleStats_Health = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Health"),
            BattleStats_Attack = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Attack"),
            BattleStats_Defence = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Defence"),
            Artifact_RequiredFraction = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_requiredFraction"),
            AcademyWrapper_AcademyData = TryFieldOffset("Client.Model.Gameplay.Academy.AcademyWrapper", "AcademyData"),
            UserAcademyData_Guardians = TryFieldOffset("SharedModel.Meta.Academy.User.UserAcademyData", "Guardians"),
            UserAcademyGuardiansData_SlotsByFraction = TryFieldOffset("SharedModel.Meta.Academy.User.UserAcademyGuardiansData", "SlotsByFraction"),
            AcademyGuardiansRaritySlots_SlotsByRarity = TryFieldOffset("SharedModel.Meta.Academy.User.AcademyGuardiansRaritySlots", "SlotsByRarity"),
            AcademyGuardiansSlot_FirstHero = TryFieldOffset("SharedModel.Meta.Academy.User.AcademyGuardiansSlot", "FirstHero"),
            AcademyGuardiansSlot_SecondHero = TryFieldOffset("SharedModel.Meta.Academy.User.AcademyGuardiansSlot", "SecondHero"),
            AcademyGuardiansSlot_Consumed = TryFieldOffset("SharedModel.Meta.Academy.User.AcademyGuardiansSlot", "Consumed"),
            UserArenaData_Opponents = TryFieldOffset("SharedModel.Meta.Battle.Arena.UserArenaData", "Opponents"),
            ArenaOpponent_Name = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "Name"),
            ArenaOpponent_Status = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "Status"),
            ArenaOpponent_ArenaPoints = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "ArenaPoints"),
            ArenaOpponent_TeamSetup = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "TeamSetup"),
            ArenaOpponent_MultiTeamSetup = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "MultiTeamSetup"),
            ArenaOpponent_MultiStatus = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "MultiStatus"),
            ArenaOpponent_TotalPower = TryFieldOffset("SharedModel.Meta.Battle.Arena.ArenaOpponent", "TotalPower"),
            TeamSetup_CombatPower = TryFieldOffset("SharedModel.Battle.Core.Setup.TeamSetup", "CombatPower"),
            TeamSetup_HeroSlotSetups = TryFieldOffset("SharedModel.Battle.Core.Setup.TeamSetup", "HeroSlotSetups"),
            TeamSetup_LeaderSlotIndex = TryFieldOffset("SharedModel.Battle.Core.Setup.TeamSetup", "LeaderSlotIndex"),
            HeroSlotSetup_HeroTypeId = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "HeroTypeId"),
            HeroSlotSetup_Slot = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "Slot"),
            HeroSlotSetup_Grade = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "Grade"),
            HeroSlotSetup_Level = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "Level"),
            HeroSlotSetup_DoubleAscendGrade = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "DoubleAscendGrade"),
            HeroSlotSetup_EmpowerLevel = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "EmpowerLevel"),
            HeroSlotSetup_Power = TryFieldOffset("SharedModel.Battle.Core.Setup.HeroSlotSetup", "Power"),
            LeaderSkill_StatKindId = TryFieldOffset("SharedModel.Meta.Skills.LeaderSkill", "StatKindId"),
            LeaderSkill_Amount = TryFieldOffset("SharedModel.Meta.Skills.LeaderSkill", "Amount"),
            LeaderSkill_Area = TryFieldOffset("SharedModel.Meta.Skills.LeaderSkill", "Area"),
            AppModel_UserWrapper = FieldOffset("Client.Model.AppModel", "_userWrapper"),
            AppModel_StaticDataManager = TryFieldOffset("Client.Model.AppModel", "StaticDataManager"),
            StaticDataManager_StaticData = TryFieldOffset("Client.Model.Gameplay.StaticData.ClientStaticDataManager", "StaticData"),
            StaticData_HeroData = TryFieldOffset("SharedModel.Meta.ClientStaticData", "HeroData"),
            StaticData_SkillData = TryFieldOffset("SharedModel.Meta.ClientStaticData", "SkillData"),
            StaticData_RelicData = TryFieldOffset("SharedModel.Meta.ClientStaticData", "RelicData"),
            StaticData_TrainingCampData = TryFieldOffset("SharedModel.Meta.ClientStaticData", "TrainingCampData"),
            StaticData_StaticDataLocalization = TryFieldOffset("SharedModel.Meta.ClientStaticData", "StaticDataLocalization"),
            StaticHeroData_HeroExperienceByKey = TryFieldOffset("SharedModel.Meta.Heroes.StaticHeroData", "HeroExperienceByKey"),
            StaticTrainingCampData_XpByHeroGradeBySlotLevel = TryFieldOffset("SharedModel.Meta.TrainingCamp.StaticTrainingCampData", "XpByHeroGradeBySlotLevel"),
            Hero_Experience = TryFieldOffset("SharedModel.Meta.Heroes.Hero", "Experience"),
            Quest_Id = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "Id"),
            Quest_GlobalEventInfo = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "GlobalEventInfo"),
            GlobalEventQuestInfo_TournamentKindId = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEventQuestInfo", "TournamentKindId"),
            GlobalEventQuestInfo_GlobalEventSoloTypeId = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEventQuestInfo", "GlobalEventSoloTypeId"),
            TrainingCampSlotInfo_EffectBonusPower = TryFieldOffset("SharedModel.Meta.TrainingCamp.TrainingCampSlotInfo", "EffectBonusPower"),
            StaticRelicData_RelicTypeById = TryFieldOffset("SharedModel.Meta.Relics.StaticData.StaticRelicData", "_relicTypeById"),
            StaticRelicData_RelicTypes = TryFieldOffset("SharedModel.Meta.Relics.StaticData.StaticRelicData", "RelicTypes"),
            RelicType_Id = TryFieldOffset("SharedModel.Meta.Relics.StaticData.RelicType", "Id"),
            SharedLTextKey_Key = TryFieldOffset("SharedModel.Common.Localization.SharedLTextKey", "Key"),
            ExternalArtifactsStorage_CachedArtifacts = TryFieldOffset("Client.Model.Gameplay.Artifacts.ExternalArtifactsStorage", "_cachedArtifacts"),
            CachedArtifacts_Artifacts = TryFieldOffset("Client.Model.Gameplay.Artifacts.CachedArtifacts", "_artifacts"),
            UserArtifactData_UpdatedArtifacts = TryFieldOffset("SharedModel.Meta.Artifacts.UserArtifactData", "UpdatedArtifacts"),
            StaticData_StageData = TryFieldOffset("SharedModel.Meta.StaticData", "StageData"),
            StaticStageData_RegionsById = TryFieldOffset("SharedModel.Meta.Stages.StaticStageData", "RegionsById"),
            Region_StageIdsByDifficulty = TryFieldOffset("SharedModel.Meta.Stages.Region", "StageIdsByDifficulty"),
            Region_StagesByDifficulty = TryFieldOffset("SharedModel.Meta.Stages.Region", "StagesByDifficulty"),
            Stage_Id = TryFieldOffset("SharedModel.Meta.Stages.Stage", "Id"),
            Stage_SecretChamber = TryFieldOffset("SharedModel.Meta.Stages.Stage", "SecretChamber"),
            Stage_Number = TryFieldOffset("SharedModel.Meta.Stages.Stage", "_number"),
            UserWrapper_Stages = TryFieldOffset("Client.Model.Guard.UserWrapper", "Stages"),
            StageWrapper_StageData = TryFieldOffset("Client.Model.Gameplay.Stages.StageWrapper", "StageData"),
            UserStageData_BattleResultsByStageId = TryFieldOffset("SharedModel.Meta.Stages.UserStageData", "BattleResultsByStageId"),
            StageStats_Passed = TryFieldOffset("SharedModel.Meta.Stages.StageStats", "Passed"),
            StageStats_BestTimeInSeconds = TryFieldOffset("SharedModel.Meta.Stages.StageStats", "BestTimeInSeconds"),
            StageStats_Stars = TryFieldOffset("SharedModel.Meta.Stages.StageStats", "Stars"),
            StaticHeroData_HeroTypes = TryFieldOffset("SharedModel.Meta.Heroes.StaticHeroData", "HeroTypes"),
            StaticHeroData_HeroTypeById = TryFieldOffset("SharedModel.Meta.Heroes.StaticHeroData", "HeroTypeById"),
            StaticSkillData_SkillTypes = TryFieldOffset("SharedModel.Meta.Skills.StaticSkillData", "SkillTypes"),
            StaticSkillData_SkillTypeById = TryFieldOffset("SharedModel.Meta.Skills.StaticSkillData", "_skillTypeById"),

            UserWrapper_User = TryFieldOffset("Client.Model.Guard.UserWrapper", "User"),
            UserWrapper_Social = FieldOffset("Client.Model.Guard.UserWrapper", "Social"),
            UserWrapper_Account = FieldOffset("Client.Model.Guard.UserWrapper", "Account"),
            UserWrapper_Heroes = FieldOffset("Client.Model.Guard.UserWrapper", "Heroes"),
            UserWrapper_Artifacts = FieldOffset("Client.Model.Guard.UserWrapper", "Artifacts"),
            UserWrapper_BlackMarket = FieldOffset("Client.Model.Guard.UserWrapper", "BlackMarket"),
            UserWrapper_Shards = FieldOffset("Client.Model.Guard.UserWrapper", "Shards"),
            UserWrapper_Inbox = FieldOffset("Client.Model.Guard.UserWrapper", "Inbox"),
            UserWrapper_Quests = FieldOffset("Client.Model.Guard.UserWrapper", "Quests"),
            UserWrapper_Alliance = TryFieldOffset("Client.Model.Guard.UserWrapper", "Alliance"),
            UserWrapper_GlobalEvents = FieldOffset("Client.Model.Guard.UserWrapper", "GlobalEvents"),
            UserWrapper_DoomTower = FieldOffset("Client.Model.Guard.UserWrapper", "DoomTower"),
            UserWrapper_UserGameSettings = FieldOffset("Client.Model.Guard.UserWrapper", "UserGameSettings"),

            User_Id = TryFieldOffset("Client.Model.Gameplay.User.User", "Id"),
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
            Hero_EmpowerLevel = TryFieldOffset("SharedModel.Meta.Heroes.Hero", "EmpowerLevel"),
            Hero_DoubleAscendData = TryFieldOffset("SharedModel.Meta.Heroes.Hero", "DoubleAscendData"),
            Hero_Skills = FieldOffset("SharedModel.Meta.Heroes.Hero", "Skills"),
            Hero_MasteryData = FieldOffset("SharedModel.Meta.Heroes.Hero", "MasteryData"),
            HeroDoubleAscendData_Grade = TryFieldOffset("SharedModel.Meta.DoubleAscend.User.HeroDoubleAscendData", "Grade"),
            HeroType_Id = TryFieldOffset("SharedModel.Meta.Heroes.HeroType", "Id"),
            HeroType_Name = FieldOffset("SharedModel.Meta.Heroes.HeroType", "Name"),
            HeroType_Fraction = FieldOffset("SharedModel.Meta.Heroes.HeroType", "Fraction"),
            HeroType_Rarity = FieldOffset("SharedModel.Meta.Heroes.HeroType", "Rarity"),
            HeroType_Forms = TryFieldOffset("SharedModel.Meta.Heroes.HeroType", "Forms"),
            HeroType_AllElements = TryFieldOffset("SharedModel.Meta.Heroes.HeroType", "_allElements"),
            HeroType_AllRoles = TryFieldOffset("SharedModel.Meta.Heroes.HeroType", "_allRoles"),
            HeroType_LeaderSkills = TryFieldOffset("SharedModel.Meta.Heroes.HeroType", "LeaderSkills"),
            HeroType_AllSkillTypes = TryFieldOffset("SharedModel.Meta.Heroes.HeroType", "_allSkillTypes"),
            HeroForm_Element = TryFieldOffset("SharedModel.Meta.Heroes.HeroForm", "Element"),
            HeroForm_Role = TryFieldOffset("SharedModel.Meta.Heroes.HeroForm", "Role"),
            HeroForm_SkillTypeIds = TryFieldOffset("SharedModel.Meta.Heroes.HeroForm", "SkillTypeIds"),
            SharedLTextKey_DefaultValue = FieldOffset("SharedModel.Common.Localization.SharedLTextKey", "DefaultValue"),
            HeroMasteryData_Masteries = FieldOffset("SharedModel.Meta.Masteries.HeroMasteryData", "Masteries"),
            Skill_Type = TryFieldOffset("SharedModel.Meta.Skills.Skill", "_type"),
            Skill_TypeId = TryFieldOffset("SharedModel.Meta.Skills.Skill", "TypeId"),
            Skill_Level = FieldOffset("SharedModel.Meta.Skills.Skill", "Level"),
            SkillType_Id = TryFieldOffset("SharedModel.Meta.Skills.SkillType", "Id"),
            SkillType_Targets = TryFieldOffset("SharedModel.Meta.Skills.SkillType", "Targets"),
            SkillType_ExtendedEffectIcons = TryFieldOffset("SharedModel.Meta.Skills.SkillType", "ExtendedEffectIcons"),
            SkillType_SkillLevelBonuses = TryFieldOffset("SharedModel.Meta.Skills.SkillType", "SkillLevelBonuses"),
            SkillType_Effects = TryFieldOffset("SharedModel.Meta.Skills.SkillType", "Effects"),
            SkillBonus_Type = TryFieldOffset("SharedModel.Meta.Skills.SkillBonus", "SkillBonusType"),
            EffectType_KindId = TryFieldOffset("SharedModel.Battle.Effects.EffectType", "KindId"),
            EffectType_TargetParams = TryFieldOffset("SharedModel.Battle.Effects.EffectType", "TargetParams"),
            EffectType_ApplyStatusEffectParams = TryFieldOffset("SharedModel.Battle.Effects.EffectType", "ApplyStatusEffectParams"),
            EffectType_MultiplierFormula = TryFieldOffset("SharedModel.Battle.Effects.EffectType", "MultiplierFormula"),
            TargetParams_TargetType = TryFieldOffset("SharedModel.Battle.Effects.EffectTargetParams.TargetParams", "TargetType"),
            TargetParams_NotAoeDamage = TryFieldOffset("SharedModel.Battle.Effects.EffectTargetParams.TargetParams", "NotAoeDamage"),
            ApplyStatusEffectParams_StatusEffectInfos = TryFieldOffset("SharedModel.Battle.Effects.EffectParams.ApplyStatusEffectParams", "StatusEffectInfos"),
            StatusEffectInfo_TypeId = TryFieldOffset("SharedModel.Battle.Effects.EffectParams.StatusEffectInfo", "TypeId"),

            UserArtifactData_Artifacts = FieldOffset("SharedModel.Meta.Artifacts.UserArtifactData", "Artifacts"),
            UserArtifactData_ArtifactDataByHeroId = TryFieldOffset("SharedModel.Meta.Artifacts.UserArtifactData", "ArtifactDataByHeroId"),
            HeroArtifactData_ArtifactIdByKind = TryFieldOffset("SharedModel.Meta.Artifacts.HeroArtifactData", "ArtifactIdByKind"),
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
            QuestState_Completions = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "Completions"),
            QuestState_Prize = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "Prize"),
            QuestState_Prizes = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "Prizes"),
            QuestState_PeriodicQuestGroupId = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "PeriodicQuestGroupId"),
            QuestState_AdvancedDailyTypeId = TryFieldOffset("SharedModel.Meta.Quests.Data.QuestState", "AdvancedDailyTypeId"),
            Quest_CategoryId = FieldOffset("SharedModel.Meta.Quests.Data.Quest", "CategoryId"),
            Quest_Name = FieldOffset("SharedModel.Meta.Quests.Data.Quest", "Name"),
            Quest_Description = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "Description"),
            Quest_Prize = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "Prize"),
            Quest_Prizes = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "Prizes"),

            AllianceWrapper_Alliance = TryFieldOffset("Client.Model.Gameplay.Alliance.AllianceWrapper", "Alliance"),
            AllianceWrapper_UserAllianceData = TryFieldOffset("Client.Model.Gameplay.Alliance.AllianceWrapper", "UserAllianceData"),
            Alliance_Name = TryFieldOffset("Client.Model.Gameplay.Alliance.Data.Alliance", "Name"),
            Alliance_GameData = TryFieldOffset("Client.Model.Gameplay.Alliance.Data.Alliance", "GameData"),
            AllianceGameData_BossData = TryFieldOffset("SharedModel.Meta.Alliances.AllianceGameData", "BossData"),
            AllianceGameData_HydraData = TryFieldOffset("SharedModel.Meta.Alliances.AllianceGameData", "HydraData"),
            AllianceGameData_ChimeraData = TryFieldOffset("SharedModel.Meta.Alliances.AllianceGameData", "ChimeraData"),
            AllianceBossData_Bosses = TryFieldOffset("SharedModel.Meta.Alliances.Boss.AllianceBossData", "Bosses"),
            AllianceBoss_Id = TryFieldOffset("SharedModel.Meta.Alliances.Boss.AllianceBoss", "Id"),
            AllianceBoss_HealthLeft = TryFieldOffset("SharedModel.Meta.Alliances.Boss.AllianceBoss", "HealthLeft"),
            AllianceBoss_Element = TryFieldOffset("SharedModel.Meta.Alliances.Boss.AllianceBoss", "Element"),
            AllianceBoss_AttackInfoByUserId = TryFieldOffset("SharedModel.Meta.Alliances.Boss.AllianceBoss", "AttackInfoByUserId"),
            AllianceHydraData_Hydras = TryFieldOffset("SharedModel.Meta.Alliances.Hydra.AllianceHydraData", "Hydras"),
            AllianceHydra_Difficulty = TryFieldOffset("SharedModel.Meta.Alliances.Hydra.AllianceHydra", "Difficulty"),
            AllianceHydra_HealthLeft = TryFieldOffset("SharedModel.Meta.Alliances.Hydra.AllianceHydra", "HealthLeft"),
            AllianceHydra_AttackInfoByUserId = TryFieldOffset("SharedModel.Meta.Alliances.Hydra.AllianceHydra", "AttackInfoByUserId"),
            AllianceChimeraData_Chimeras = TryFieldOffset("SharedModel.Meta.Alliances.Chimera.AllianceChimeraData", "Chimeras"),
            AllianceChimera_Difficulty = TryFieldOffset("SharedModel.Meta.Alliances.Chimera.AllianceChimera", "Difficulty"),
            AllianceChimera_HealthLeft = TryFieldOffset("SharedModel.Meta.Alliances.Chimera.AllianceChimera", "HealthLeft"),
            AllianceChimera_AttackInfoByUserId = TryFieldOffset("SharedModel.Meta.Alliances.Chimera.AllianceChimera", "AttackInfoByUserId"),
            AllianceAttackShortInfo_GivenDamage = TryFieldOffset("SharedModel.Meta.Alliances.AllianceAttackShortInfo", "GivenDamage"),
            AllianceAttackShortInfo_SpentKeys = TryFieldOffset("SharedModel.Meta.Alliances.AllianceAttackShortInfo", "SpentKeys"),
            UserAllianceData_MaxSingleDamageByBossId = TryFieldOffset("SharedModel.Meta.Alliances.UserAllianceData", "MaxSingleDamageByBossId"),
            UserAllianceData_RewardInfo = TryFieldOffset("SharedModel.Meta.Alliances.UserAllianceData", "RewardInfo"),
            UserAllianceBossRewardInfo_RewardsByBossId = TryFieldOffset("SharedModel.Meta.Alliances.UserAllianceBossRewardInfo", "RewardsByBossId"),
            UserAllianceData_HydraData = TryFieldOffset("SharedModel.Meta.Alliances.UserAllianceData", "HydraData"),
            UserAllianceHydraData_MaxSingleDamage = TryFieldOffset("SharedModel.Meta.Alliances.Hydra.UserAllianceHydraData", "MaxSingleDamageByHydraDifficulty"),
            UserAllianceData_ChimeraData = TryFieldOffset("SharedModel.Meta.Alliances.UserAllianceData", "ChimeraData"),
            UserAllianceChimeraData_MaxSingleDamage = TryFieldOffset("SharedModel.Meta.Alliances.Chimera.UserAllianceChimeraData", "MaxSingleDamageByChimeraDifficulty"),

            UserWrapper_CvcTournament = TryFieldOffset("Client.Model.Guard.UserWrapper", "CvcTournament"),
            CvcTournamentWrapper_CvcData = TryFieldOffset("Client.Model.Gameplay.CvcTournament.CvcTournamentWrapper", "CvcData"),
            CvcTournamentWrapper_CachedQuest = TryFieldOffset("Client.Model.Gameplay.CvcTournament.CvcTournamentWrapper", "_cachedQuest"),
            UserCvcData_QuestActive = TryFieldOffset("SharedModel.Meta.CvcTournament.User.UserCvcData", "QuestActive"),
            GlobalEventsWrapper_EventsData = TryFieldOffset("Client.Model.Gameplay.GlobalEvents.GlobalEventsWrapper", "EventsData"),
            GlobalEventsData_Events = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEventsDataForUser", "Events"),
            GlobalEvent_QuestData = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEvent", "QuestData"),
            GlobalEventQuestData_Quest = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEventQuestData", "Quest"),
            Quest_CvcTournamentInfo = TryFieldOffset("SharedModel.Meta.Quests.Data.Quest", "CvcTournamentInfo"),
            GlobalEventCvcTournamentInfo_PersonalRewardsByLeague = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEventCvcTournamentInfo", "PersonalRewardsByLeague"),
            GlobalEventsWrapper_DataJson = FieldOffset("Client.Model.Gameplay.GlobalEvents.GlobalEventsWrapper", "DataJson"),

            DoomTowerWrapper_StageData = FieldOffset("Client.Model.Gameplay.DoomTower.DoomTowerWrapper", "StageData"),
            UserStageData_DoomTowerData = FieldOffset("SharedModel.Meta.Stages.UserStageData", "DoomTowerData"),
            UserDoomTowerData_StageIndicator = FieldOffset("SharedModel.Meta.Stages.UserDoomTowerData", "StageIndicator"),
            UserDoomTowerData_SeenSecretChambers = FieldOffset("SharedModel.Meta.Stages.UserDoomTowerData", "SeenSecretChambers"),
            UserDoomTowerData_BattleResultsByStageId = TryFieldOffset("SharedModel.Meta.Stages.UserDoomTowerData", "BattleResultsByStageId"),

            UserWrapper_Village = TryFieldOffset("Client.Model.Guard.UserWrapper", "Village"),
            VillageWrapper_VillageData = TryFieldOffset("Client.Model.Gameplay.Village.VillageWrapper", "VillageData"),
            UserVillageData_BuildingByTypeId = TryFieldOffset("SharedModel.Meta.Village.UserVillageData", "BuildingByTypeId"),
            UserVillageData_ProducedGemsCount = TryFieldOffset("SharedModel.Meta.Village.UserVillageData", "ProducedGemsCount"),
            UserVillageData_ExcessGemMineHours = TryFieldOffset("SharedModel.Meta.Village.UserVillageData", "ExcessGemMineHours"),
            UserVillageData_CapitolBonus = TryFieldOffset("SharedModel.Meta.Village.UserVillageData", "CapitolBonusLevelByStatByElement"),
            UserVillageData_ObservatoryBonus = TryFieldOffset("SharedModel.Meta.Village.UserVillageData", "ObservatoryBonusLevelByStatByLocation"),
            Building_Level = TryFieldOffset("SharedModel.Meta.Village.Building", "Level"),

            UserWrapper_Arena = TryFieldOffset("Client.Model.Guard.UserWrapper", "Arena"),
            ArenaWrapper_ArenaData = TryFieldOffset("Client.Model.Gameplay.Battle.ArenaWrapper", "ArenaData"),
            ArenaWrapper_LeagueId = TryFieldOffset("Client.Model.Gameplay.Battle.ArenaWrapper", "LeagueId"),
            UserArenaData_ArenaPoints = TryFieldOffset("SharedModel.Meta.Battle.Arena.UserArenaData", "ArenaPoints"),
            UserArenaData_VictoriesThisWeek = TryFieldOffset("SharedModel.Meta.Battle.Arena.UserArenaData", "VictoriesThisWeek"),
            UserArenaData_LossesThisWeek = TryFieldOffset("SharedModel.Meta.Battle.Arena.UserArenaData", "LossesThisWeek"),
            UserArenaData_AvailableWeeklyRewards = TryFieldOffset("SharedModel.Meta.Battle.Arena.UserArenaData", "AvailableWeeklyRewards"),
            UserWrapper_Arena3x3 = TryFieldOffset("Client.Model.Guard.UserWrapper", "Arena3x3"),
            Arena3x3Wrapper_Data = TryFieldOffset("Client.Model.Gameplay.Arena3x3.Arena3x3Wrapper", "Data"),
            UserArena3x3Data_LeagueId = TryFieldOffset("SharedModel.Meta.Battle.Arena3x3.UserArena3X3Data", "LeagueId"),
            UserWrapper_LiveArena = TryFieldOffset("Client.Model.Guard.UserWrapper", "LiveArena"),
            LiveArenaWrapper_LiveArenaData = TryFieldOffset("Client.Model.Gameplay.LiveArena.LiveArenaWrapper", "LiveArenaData"),
            UserLiveArenaData_Points = TryFieldOffset("SharedModel.Meta.LiveArena.UserLiveArenaData", "Points"),
            UserLiveArenaData_Victories = TryFieldOffset("SharedModel.Meta.LiveArena.UserLiveArenaData", "Victories"),
            UserLiveArenaData_Defeats = TryFieldOffset("SharedModel.Meta.LiveArena.UserLiveArenaData", "Defeats"),

            UserWrapper_DoubleAscend = TryFieldOffset("Client.Model.Guard.UserWrapper", "DoubleAscend"),
            DoubleAscendWrapper_DoubleAscendData = TryFieldOffset("Client.Model.Gameplay.DoubleAscend.DoubleAscendWrapper", "DoubleAscendData"),
            UserDoubleAscendData_WishedHeroesByRarity = TryFieldOffset("SharedModel.Meta.DoubleAscend.User.UserDoubleAscendData", "WishedHeroesByRarity"),
            UserDoubleAscendData_SoulMarketItems = TryFieldOffset("SharedModel.Meta.DoubleAscend.User.UserDoubleAscendData", "SoulMarketItems"),
            SoulMarketItem_Bought = TryFieldOffset("SharedModel.Meta.DoubleAscend.User.SoulMarketItem", "Bought"),
            SoulMarketItem_SoulType = TryFieldOffset("SharedModel.Meta.DoubleAscend.User.SoulMarketItem", "_soulType"),
            SoulMarketItem_Price = TryFieldOffset("SharedModel.Meta.DoubleAscend.User.SoulMarketItem", "_price"),
            HeroSoulType_Grade = TryFieldOffset("SharedModel.Meta.DoubleAscend.Static.HeroSoulType", "Grade"),
            HeroSoulType_Rarity = TryFieldOffset("SharedModel.Meta.DoubleAscend.Static.HeroSoulType", "Rarity"),
            HeroSoulType_PerfectState = TryFieldOffset("SharedModel.Meta.DoubleAscend.Static.HeroSoulType", "PerfectState"),
            HeroSoulType_BaseHeroTypeId = TryFieldOffset("SharedModel.Meta.DoubleAscend.Static.HeroSoulType", "BaseHeroTypeId"),

            UserWrapper_Relics = TryFieldOffset("Client.Model.Guard.UserWrapper", "Relics"),
            RelicsWrapper_RelicsData = TryFieldOffset("Client.Model.Gameplay.Relics.RelicsWrapper", "RelicsData"),
            UserRelicData_Relics = TryFieldOffset("SharedModel.Meta.Relics.UserData.UserRelicData", "Relics"),
            UserRelicData_RelicDataByHeroId = TryFieldOffset("SharedModel.Meta.Relics.UserData.UserRelicData", "RelicDataByHeroId"),
            UserRelicData_RarityPityCounter = TryFieldOffset("SharedModel.Meta.Relics.UserData.UserRelicData", "RarityPityCounter"),
            Relic_Id = TryFieldOffset("SharedModel.Meta.Relics.UserData.Relic", "Id"),
            Relic_TypeId = TryFieldOffset("SharedModel.Meta.Relics.UserData.Relic", "TypeId"),
            Relic_Rank = TryFieldOffset("SharedModel.Meta.Relics.UserData.Relic", "Rank"),
            Relic_Level = TryFieldOffset("SharedModel.Meta.Relics.UserData.Relic", "Level"),
            Relic_Type = TryFieldOffset("SharedModel.Meta.Relics.UserData.Relic", "_type"),
            RelicType_Name = TryFieldOffset("SharedModel.Meta.Relics.StaticData.RelicType", "Name"),
            RelicType_Rarity = TryFieldOffset("SharedModel.Meta.Relics.StaticData.RelicType", "Rarity"),
            HeroRelicData_RelicIds = TryFieldOffset("SharedModel.Meta.Relics.UserData.HeroRelicData", "RelicIds"),

            UserStageData_CursedCityData = TryFieldOffset("SharedModel.Meta.Stages.UserStageData", "CursedCityData"),
            UserCursedCityData_BattleResultsByStageId = TryFieldOffset("SharedModel.Meta.CursedCity.User.UserCursedCityData", "BattleResultsByStageId"),
            UserStageData_FoggyForestData = TryFieldOffset("SharedModel.Meta.Stages.UserStageData", "FoggyForestData"),
            UserFoggyForestData_DifficultyDatas = TryFieldOffset("SharedModel.Meta.FoggyForest.UserData.UserFoggyForestData", "DifficultyDatas"),
            UserFoggyForestDifficultyData_DifficultyId = TryFieldOffset("SharedModel.Meta.FoggyForest.UserData.UserFoggyForestDifficultyData", "DifficultyId"),
            UserFoggyForestDifficultyData_ProgressionData = TryFieldOffset("SharedModel.Meta.FoggyForest.UserData.UserFoggyForestDifficultyData", "ProgressionData"),
            UserFoggyForestProgressionData_Level = TryFieldOffset("SharedModel.Meta.FoggyForest.UserData.UserFoggyForestProgressionData", "Level"),
            UserFoggyForestProgressionData_Experience = TryFieldOffset("SharedModel.Meta.FoggyForest.UserData.UserFoggyForestProgressionData", "Experience"),
            UserWrapper_LiveBoss = TryFieldOffset("Client.Model.Guard.UserWrapper", "LiveBoss"),
            LiveBossWrapper_LiveBossData = TryFieldOffset("Client.Model.Gameplay.LiveBoss.Wrappers.LiveBossWrapper", "LiveBossData"),
            UserLiveBossData_LockedChampionIds = TryFieldOffset("SharedModel.Meta.LiveBoss.UserLiveBossData", "LockedChampionIds"),
            UserLiveBossData_HighestUnlockedDifficulty = TryFieldOffset("SharedModel.Meta.LiveBoss.UserLiveBossData", "HighestUnlockedDifficulty"),

            HeroForm_BaseStats = TryFieldOffset("SharedModel.Meta.Heroes.HeroForm", "BaseStats"),
            BattleStats_Speed = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Speed"),
            BattleStats_Resistance = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Resistance"),
            BattleStats_Accuracy = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "Accuracy"),
            BattleStats_CriticalChance = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "CriticalChance"),
            BattleStats_CriticalDamage = TryFieldOffset("SharedModel.Meta.Heroes.BattleStats", "CriticalDamage"),
            Artifact_Id = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_id"),
            Artifact_PrimaryBonus = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_primaryBonus"),
            Artifact_SecondaryBonuses = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_secondaryBonuses"),
            Artifact_AscendBonus = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_ascendBonus"),
            ArtifactBonus_KindId = TryFieldOffset("SharedModel.Meta.Artifacts.Bonuses.ArtifactBonus", "_kindId"),
            ArtifactBonus_Value = TryFieldOffset("SharedModel.Meta.Artifacts.Bonuses.ArtifactBonus", "_value"),
            ArtifactBonus_PowerUpValue = TryFieldOffset("SharedModel.Meta.Artifacts.Bonuses.ArtifactBonus", "_powerUpValue"),
            BonusValue_IsAbsolute = TryFieldOffset("SharedModel.Meta.Artifacts.BonusValue", "_isAbsolute"),
            BonusValue_Value = TryFieldOffset("SharedModel.Meta.Artifacts.BonusValue", "_value"),

            GlobalEvent_DateCondition = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEvent", "DateCondition"),
            GlobalEvent_InterfaceSettingsJson = TryFieldOffset("SharedModel.Meta.GlobalEvents.Entities.GlobalEvent", "InterfaceSettingsJson"),
            GlobalRatingDateCondition_Start = TryFieldOffset("Plarium.GS.Model.Modules.GlobalRatings.Entities.GlobalRatingDateCondition", "Start"),
            GlobalRatingDateCondition_End = TryFieldOffset("Plarium.GS.Model.Modules.GlobalRatings.Entities.GlobalRatingDateCondition", "End"),

            UserWrapper_MagicShop = TryFieldOffset("Client.Model.Guard.UserWrapper", "MagicShop"),
            MagicShopWrapper_MagicShopData = TryFieldOffset("Client.Model.Gameplay.MagicShop.MagicShopWrapper", "MagicShopData"),
            UserMagicShopData_Items = TryFieldOffset("SharedModel.Meta.MagicShop.UserMagicShopData", "Items"),
            UserMagicShopData_PurchasedItems = TryFieldOffset("SharedModel.Meta.MagicShop.UserMagicShopData", "PurchasedItems"),
            UserMagicShopData_LastRefreshTime = TryFieldOffset("SharedModel.Meta.MagicShop.UserMagicShopData", "LastRefreshTime"),
            UserMagicShopData_SlotCount = TryFieldOffset("SharedModel.Meta.MagicShop.UserMagicShopData", "SlotCount"),
            UserMagicShopData_AncientShardPurchaseCount = TryFieldOffset("SharedModel.Meta.MagicShop.UserMagicShopData", "AncientShardPurchaseCount"),
            MagicShopItem_Id = TryFieldOffset("SharedModel.Meta.MagicShop.MagicShopItem", "Id"),
            MagicShopItem_TypeId = TryFieldOffset("SharedModel.Meta.MagicShop.MagicShopItem", "TypeId"),
            MagicShopItem_Prize = TryFieldOffset("SharedModel.Meta.MagicShop.MagicShopItem", "Prize"),
            MagicShopItem_Price = TryFieldOffset("SharedModel.Meta.MagicShop.MagicShopItem", "Price"),
            HeroPrize_HeroTypeId = TryFieldOffset("SharedModel.Meta.UserPrizes.HeroPrize", "HeroTypeId"),
            Artifact_KindId = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_kindId"),
            Artifact_RarityId = TryFieldOffset("SharedModel.Meta.Artifacts.Artifact", "_rarityId"),
            UserArena3x3Data_BoughtItems = TryFieldOffset("SharedModel.Meta.Battle.Arena3x3.UserArena3X3Data", "BoughtItems"),
            UserArena3x3ShopItemData_ItemId = TryFieldOffset("SharedModel.Meta.Battle.Arena3x3.UserArena3x3ShopItemData", "ItemId"),
            UserArena3x3ShopItemData_PurchasesCount = TryFieldOffset("SharedModel.Meta.Battle.Arena3x3.UserArena3x3ShopItemData", "PurchasesCount"),
            UserArena3x3ShopItemData_LastPurchaseTime = TryFieldOffset("SharedModel.Meta.Battle.Arena3x3.UserArena3x3ShopItemData", "LastPurchaseTime"),
            UserWrapper_Academy = TryFieldOffset("Client.Model.Guard.UserWrapper", "Academy"),
            AcademyWrapper_TrainingCamp = TryFieldOffset("Client.Model.Gameplay.Academy.AcademyWrapper", "TrainingCamp"),
            TrainingCampWrapper_TrainingCampData = TryFieldOffset("Client.Model.Gameplay.Academy.TrainingCamp.TrainingCampWrapper", "TrainingCampData"),
            UserTrainingCampData_Slots = TryFieldOffset("SharedModel.Meta.TrainingCamp.UserTrainingCampData", "Slots"),
            TrainingCampSlotInfo_Index = TryFieldOffset("SharedModel.Meta.TrainingCamp.TrainingCampSlotInfo", "Index"),
            TrainingCampSlotInfo_Level = TryFieldOffset("SharedModel.Meta.TrainingCamp.TrainingCampSlotInfo", "Level"),
            TrainingCampSlotInfo_HeroId = TryFieldOffset("SharedModel.Meta.TrainingCamp.TrainingCampSlotInfo", "HeroId"),
            TrainingCampSlotInfo_TrainingStartTime = TryFieldOffset("SharedModel.Meta.TrainingCamp.TrainingCampSlotInfo", "TrainingStartTime"),
            TrainingCampSlotInfo_IsAutoLevelUp = TryFieldOffset("SharedModel.Meta.TrainingCamp.TrainingCampSlotInfo", "IsAutoLevelUp"),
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
    public int Element { get; set; }
    public int Role { get; set; }
    public int Grade { get; set; }
    public int Level { get; set; }
    public int Experience { get; set; }
    public int Ascension { get; set; }
    public int Awakening { get; set; }
    public int EmpowerLevel { get; set; }
    public bool Locked { get; set; }
    public bool InStorage { get; set; }
    public bool InBathhouse { get; set; }
    public int MasteryCount { get; set; }
    public List<int> MasteryIds { get; set; } = new();
    public int EquippedGearCount { get; set; }
    public int MaxGearSlots { get; set; } = 9;
    public List<int> EquippedArtifactIds { get; set; } = new();
    public bool HasBloodshield { get; set; }
    public List<string> EquippedSets { get; set; } = new();
    public int BaseHp { get; set; }
    public int BaseAtk { get; set; }
    public int BaseDef { get; set; }
    public int BaseHp60 { get; set; }
    public int BaseAtk60 { get; set; }
    public int BaseDef60 { get; set; }
    public double BaseSpeed { get; set; }
    public int BaseAcc { get; set; }
    public int BaseRes { get; set; }
    public int BaseCr { get; set; }
    public int BaseCd { get; set; }
    public double EquippedSpeed { get; set; }
    public int EquippedAcc { get; set; }
    public int EquippedRes { get; set; }
    public int EquippedCritRate { get; set; }
    public int EquippedCritDmg { get; set; }
    public int BooksInvested { get; set; }
    public int BooksTotal { get; set; }
    public int CooldownBooksLeft { get; set; }
    public int A2CooldownLeft { get; set; }
    public int A3CooldownLeft { get; set; }
    public List<string> SkillCdDetails { get; set; } = new();
    public bool HasAura { get; set; }
    public List<string> KitTags { get; set; } = new();
    public List<string> Multipliers { get; set; } = new();
    public List<string> RawSkillEffects { get; set; } = new();
}

public sealed class LiveQuestRewardInfo
{
    public int Energy { get; set; }
    public int EnergyRefills { get; set; }
    public int CbKeys { get; set; }
    public int FwKeys { get; set; }
    public int DtSilverKeys { get; set; }
    public int ArenaRefills { get; set; }
    public int TtaRefills { get; set; }
    public int Gems { get; set; }
    public List<string> Labels { get; set; } = new();
}

public sealed class LiveQuestEntry
{
    public int QuestId { get; set; }
    public int CategoryId { get; set; }
    public string Group { get; set; } = "daily"; // daily | weekly | monthly | advanced
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public int CountCollected { get; set; }
    public int CountRequired { get; set; }
    public bool Completed { get; set; }
    public bool ReadyToClaim { get; set; }
    public bool Claimed { get; set; }
    public LiveQuestRewardInfo Rewards { get; set; } = new();
}

public sealed class LiveBossTierProgress
{
    public int DifficultyId { get; set; }
    public string DifficultyName { get; set; } = "";
    public long DamageDealt { get; set; }
    public int KeysSpent { get; set; }
    public long HealthLeft { get; set; }
    public bool BossDowned { get; set; }
    public string Affinity { get; set; } = "Void";
    public long BestSingleKeyDamage { get; set; }
}

public sealed class LiveClanProgressData
{
    public string ClanName { get; set; } = "";
    public int UnclaimedDemonLordChests { get; set; }
    public List<LiveBossTierProgress> DemonLord { get; set; } = new();
    public List<LiveBossTierProgress> Hydra { get; set; } = new();
    public List<LiveBossTierProgress> Chimera { get; set; } = new();
}

public sealed class LiveStageProgressData
{
    public bool Synced { get; set; }
    public int DragonNormalMax { get; set; }
    public int DragonHardMax { get; set; }
    public int Dragon20BestSec { get; set; }
    public int SpiderNormalMax { get; set; }
    public int SpiderHardMax { get; set; }
    public int Spider20BestSec { get; set; }
    public int FireKnightNormalMax { get; set; }
    public int FireKnightHardMax { get; set; }
    public int FireKnight20BestSec { get; set; }
    public int IceGolemNormalMax { get; set; }
    public int IceGolemHardMax { get; set; }
    public int IceGolem20BestSec { get; set; }
    public int MinotaurMax { get; set; }
    public int IronTwinsMax { get; set; }
    public int SandDevilMax { get; set; }
    public int PhantomShogunMax { get; set; }
    public int FactionWarsStars { get; set; }
    public bool DoomTowerSynced { get; set; }
    public int DoomTowerRotation { get; set; }
    public int DoomTowerNormalMax { get; set; }
    public int DoomTowerHardMax { get; set; }
    public List<string> DoomTowerNormalSrCleared { get; set; } = new();
    public List<string> DoomTowerHardSrCleared { get; set; } = new();
}

public sealed class LiveFragmentEntry
{
    public int HeroTypeId { get; set; }
    public string Name { get; set; } = "";
    public int Rarity { get; set; }
    public int Element { get; set; }
    public int Count { get; set; }
    public bool Ready { get; set; }
}

public sealed class LiveVillageData
{
    public int GemMineLevel { get; set; }
    public int ProducedGems { get; set; }
    public double ExcessGemMineHours { get; set; }
    public int SparringPitLevel { get; set; }
    public int GreatHallTotal { get; set; }
    public int GreatHallMaxStat { get; set; }
    public Dictionary<string, Dictionary<string, int>> GreatHall { get; set; } = new();
    public Dictionary<string, Dictionary<string, int>> AreaBonuses { get; set; } = new();
}

public sealed class LiveSoulMerchantOffer
{
    public int HeroTypeId { get; set; }
    public string Name { get; set; } = "";
    public int Grade { get; set; }
    public int Rarity { get; set; }
    public bool Perfect { get; set; }
    public bool Bought { get; set; }
    public string Currency { get; set; } = "immortal_essence";
    public int Price { get; set; }
    public bool OnWishlist { get; set; }
}

public sealed class LiveArenaDefender
{
    public string Name { get; set; } = "";
    public int HeroTypeId { get; set; }
    public int Rarity { get; set; }
    public int Element { get; set; }
    public int Role { get; set; }
    public int Grade { get; set; }
    public int Level { get; set; }
    public int Ascension { get; set; }
    public int Awakening { get; set; }
    public int Empower { get; set; }
    public int Power { get; set; }
    public bool IsLeader { get; set; }
    public int SpeedAuraPct { get; set; }
    public string SpeedAuraScope { get; set; } = "";
}

public sealed class LiveArenaDefenseTeam
{
    public int CombatPower { get; set; }
    public List<LiveArenaDefender> Defenders { get; set; } = new();
}

public sealed class LiveArenaOpponent
{
    public string Name { get; set; } = "";
    public long Points { get; set; }
    public int Status { get; set; } // 0=Open/Available, 1=Victory, 2=Defeat
    public int TotalPower { get; set; }
    public List<LiveArenaDefenseTeam> Teams { get; set; } = new();
}

public sealed class LiveArenaOverview
{
    public string ClassicLeague { get; set; } = "";
    public long ClassicPoints { get; set; }
    public int ClassicWins { get; set; }
    public int ClassicLosses { get; set; }
    public bool ClassicUnclaimedChest { get; set; }
    public string TagLeague { get; set; } = "";
    public long TagPoints { get; set; }
    public string LiveTier { get; set; } = "";
    public long LivePoints { get; set; }
    public int LiveWins { get; set; }
    public int LiveLosses { get; set; }
    public List<LiveArenaOpponent> ClassicOpponents { get; set; } = new();
    public List<LiveArenaOpponent> TagOpponents { get; set; } = new();
}

public sealed class LiveRelicEntry
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public int Rarity { get; set; }
    public int Rank { get; set; }
    public int Level { get; set; }
    public int EquippedHeroId { get; set; }
    public string EquippedHeroName { get; set; } = "";
}

public sealed class LiveMissionEntry
{
    public int QuestId { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public int Collected { get; set; }
    public int Required { get; set; }
    public bool Completed { get; set; }
    public bool ReadyToClaim { get; set; }
}

public sealed class LiveGlobalEventEntry
{
    public string Name { get; set; } = "";
    public string Category { get; set; } = "EVENT";
    public DateTime? StartUtc { get; set; }
    public DateTime? EndUtc { get; set; }
}

public sealed class LiveEndgameProgress
{
    public int CursedCityStagesCleared { get; set; }
    public int GrimForestNormalLevel { get; set; }
    public int GrimForestHardLevel { get; set; }
    public int AbyssHighestDifficulty { get; set; }
    public List<string> AbyssLockedChampions { get; set; } = new();
}

public sealed class LiveMarketItem
{
    public int Id { get; set; }
    public string Kind { get; set; } = "artifact"; // artifact | mystery_shard | ancient_shard | common_hero | uncommon_hero
    public int SilverPrice { get; set; }
    public bool Bought { get; set; }
    public string Label { get; set; } = "";
    public int GearRank { get; set; }
    public int GearRarity { get; set; }
    public string GearSlot { get; set; } = "";
    public string GearSet { get; set; } = "";
    public string PrimaryStat { get; set; } = "";
    public List<string> Substats { get; set; } = new();
    public string HeroName { get; set; } = "";
}

public sealed class LiveMarketData
{
    public int SlotCount { get; set; }
    public int AncientShardsBoughtThisMonth { get; set; }
    public DateTime? LastRefreshUtc { get; set; }
    public DateTime? NextFreeRefreshUtc { get; set; }
    public List<LiveMarketItem> Items { get; set; } = new();
}

public sealed class LiveBazaarPurchase
{
    public int ItemId { get; set; }
    public int PurchasesCount { get; set; }
    public DateTime? LastPurchaseUtc { get; set; }
}

public sealed class LiveSparringPitSlot
{
    public int Index { get; set; }
    public int Level { get; set; }
    public int HeroId { get; set; }
    public string HeroName { get; set; } = "";
    public int HeroGrade { get; set; }
    public int HeroLevel { get; set; }
    public int HeroRarity { get; set; }
    public bool IsAutoLevelUp { get; set; }
    public DateTime? TrainingStartUtc { get; set; }
    public double HoursInSlot { get; set; }
    public int? MinutesToNextLevel { get; set; }
    public bool ReadyToLevelUp { get; set; }
    public int XpPerHour { get; set; }
    public DateTime? NextLevelUtc { get; set; }
}

public sealed class LiveArtifactBonus
{
    public int Stat { get; set; } // 1=HP, 2=ATK, 3=DEF, 4=SPD, 5=RES, 6=ACC, 7=CR, 8=CDMG
    public double Val { get; set; }
    public bool IsPct { get; set; }
    public double Glyph { get; set; }
}

public sealed class LiveArtifactEntry
{
    public int Id { get; set; }
    public int Slot { get; set; } // 1=Helmet, 2=Chest, 3=Gloves, 4=Boots, 5=Weapon, 6=Shield, 7=Ring, 8=Amulet, 9=Banner
    public int Set { get; set; }
    public int Rank { get; set; }
    public int Rarity { get; set; }
    public int Level { get; set; }
    public int Fraction { get; set; }
    public int HeroId { get; set; }
    public LiveArtifactBonus? Primary { get; set; }
    public List<LiveArtifactBonus> Substats { get; set; } = new();
    public LiveArtifactBonus? Ascend { get; set; }
}

public sealed class LiveRaidSnapshot
{
    public string AccountName { get; set; } = "";
    public long UserId { get; set; }
    public long PlariumGlobalId { get; set; }
    public int AccountLevel { get; set; }
    public long AccountPower { get; set; }
    public DateTime SnapshotUtc { get; set; } = DateTime.UtcNow;

    public Dictionary<int, double> RawResources { get; set; } = new();
    public Dictionary<int, int> BlackMarketCounts { get; set; } = new();
    public Dictionary<int, int> Shards { get; set; } = new();
    public List<LiveInboxEntry> InboxItems { get; set; } = new();
    public List<LiveHeroEntry> Heroes { get; set; } = new();
    public List<LiveArtifactEntry> Artifacts { get; set; } = new();
    public Dictionary<int, Dictionary<int, int>> FactionGuardians { get; set; } = new();
    public int FragmentsReadyCount { get; set; }
    public List<LiveFragmentEntry> FragmentBank { get; set; } = new();
    public LiveVillageData? Village { get; set; }
    public List<string> SoulWishlist { get; set; } = new();
    public List<LiveSoulMerchantOffer> SoulMerchantOffers { get; set; } = new();
    public LiveArenaOverview? Arenas { get; set; }
    public List<LiveRelicEntry> Relics { get; set; } = new();
    public int RelicPityCounter { get; set; }
    public List<LiveMissionEntry> ActiveMissions { get; set; } = new();
    public List<LiveGlobalEventEntry> LiveGlobalEvents { get; set; } = new();
    public LiveEndgameProgress? EndgameProgress { get; set; }
    public LiveMarketData? Market { get; set; }
    public List<LiveBazaarPurchase> BazaarPurchases { get; set; } = new();
    public List<LiveSparringPitSlot> SparringPitSlots { get; set; } = new();
    public int BloodshieldAccessoriesOwned { get; set; }
    public int GearBacklog12To15 { get; set; }
    public bool GearBacklogScanned { get; set; }
    public List<LiveQuestEntry> Quests { get; set; } = new();
    public int AdvancedDailyCumulative { get; set; }
    public LiveClanProgressData? ClanProgress { get; set; }
    public LiveStageProgressData? StageProgress { get; set; }
    public string? GlobalEventsDataJson { get; set; }
    public bool? LiveCvcActive { get; set; }
    public bool? LiveCvcIsPr { get; set; }
    public int? LiveCvcPoints { get; set; }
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
            if (off.UserWrapper_User > 0 && off.User_Id > 0)
            {
                ulong userObj = mem.ReadUInt64(userWrapper + off.UserWrapper_User);
                if (userObj >= 0x10000)
                    snap.UserId = mem.ReadInt64(userObj + off.User_Id);
            }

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
        // Load always-populated StaticData HeroTypeById, SkillTypeById, RelicTypeById & Localization pointer
        var staticHeroTypes = new Dictionary<int, ulong>();
        var staticSkillTypes = new Dictionary<int, ulong>();
        var staticRelicTypes = new Dictionary<int, ulong>();
        var staticHeroExpByKey = new Dictionary<int, int>();
        var staticPitXpBySlotAndGrade = new Dictionary<int, Dictionary<int, int>>();
        ulong staticLocalizationDictPtr = 0;
        try
        {
            if (off.AppModel_StaticDataManager > 0 && off.StaticDataManager_StaticData > 0)
            {
                ulong sdMgr = mem.ReadUInt64(appModelInstance + off.AppModel_StaticDataManager);
                if (sdMgr >= 0x10000)
                {
                    ulong sdPtr = mem.ReadUInt64(sdMgr + off.StaticDataManager_StaticData);
                    if (sdPtr >= 0x10000)
                    {
                        if (off.StaticData_StaticDataLocalization > 0)
                            staticLocalizationDictPtr = mem.ReadUInt64(sdPtr + off.StaticData_StaticDataLocalization);

                        if (off.StaticData_TrainingCampData > 0 && off.StaticTrainingCampData_XpByHeroGradeBySlotLevel > 0)
                        {
                            ulong tcd = mem.ReadUInt64(sdPtr + off.StaticData_TrainingCampData);
                            if (tcd >= 0x10000)
                            {
                                var outer = mem.ReadDictionaryIntPointer(mem.ReadUInt64(tcd + off.StaticTrainingCampData_XpByHeroGradeBySlotLevel), 16);
                                foreach (var (slotLv, innerPtr) in outer)
                                    staticPitXpBySlotAndGrade[slotLv] = mem.ReadDictionaryIntInt(innerPtr, 16);
                            }
                        }

                        if (off.StaticData_RelicData > 0)
                        {
                            ulong srd = mem.ReadUInt64(sdPtr + off.StaticData_RelicData);
                            if (srd >= 0x10000)
                            {
                                if (off.StaticRelicData_RelicTypeById > 0)
                                    staticRelicTypes = mem.ReadDictionaryIntPointer(mem.ReadUInt64(srd + off.StaticRelicData_RelicTypeById), 2000);
                                if (staticRelicTypes.Count == 0 && off.StaticRelicData_RelicTypes > 0 && off.RelicType_Id > 0)
                                {
                                    foreach (ulong rtPtr in mem.ReadListPointers(mem.ReadUInt64(srd + off.StaticRelicData_RelicTypes), 2000))
                                    {
                                        int rtId = mem.ReadInt32(rtPtr + off.RelicType_Id);
                                        if (rtId > 0) staticRelicTypes[rtId] = rtPtr;
                                    }
                                }
                            }
                        }

                        if (off.StaticData_HeroData > 0)
                        {
                            ulong shd = mem.ReadUInt64(sdPtr + off.StaticData_HeroData);
                            if (shd >= 0x10000)
                            {
                                if (off.StaticHeroData_HeroTypeById > 0)
                                    staticHeroTypes = mem.ReadDictionaryIntPointer(mem.ReadUInt64(shd + off.StaticHeroData_HeroTypeById), 30000);
                                if (off.StaticHeroData_HeroExperienceByKey > 0)
                                    staticHeroExpByKey = mem.ReadDictionaryIntInt(mem.ReadUInt64(shd + off.StaticHeroData_HeroExperienceByKey), 2000);
                                if (staticHeroTypes.Count == 0 && off.StaticHeroData_HeroTypes > 0 && off.HeroType_Id > 0)
                                {
                                    foreach (ulong htPtr in mem.ReadListPointers(mem.ReadUInt64(shd + off.StaticHeroData_HeroTypes), 30000))
                                    {
                                        int htId = mem.ReadInt32(htPtr + off.HeroType_Id);
                                        if (htId > 0) staticHeroTypes[htId] = htPtr;
                                    }
                                }
                            }
                        }
                        if (off.StaticData_SkillData > 0)
                        {
                            ulong ssd = mem.ReadUInt64(sdPtr + off.StaticData_SkillData);
                            if (ssd >= 0x10000)
                            {
                                if (off.StaticSkillData_SkillTypeById > 0)
                                    staticSkillTypes = mem.ReadDictionaryIntPointer(mem.ReadUInt64(ssd + off.StaticSkillData_SkillTypeById), 40000);
                                if (staticSkillTypes.Count == 0 && off.StaticSkillData_SkillTypes > 0 && off.SkillType_Id > 0)
                                {
                                    foreach (ulong stPtr in mem.ReadListPointers(mem.ReadUInt64(ssd + off.StaticSkillData_SkillTypes), 40000))
                                    {
                                        int stId = mem.ReadInt32(stPtr + off.SkillType_Id);
                                        if (stId > 0) staticSkillTypes[stId] = stPtr;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"StaticData: {ex.Message}"); }

        try
        {
            ulong heroesWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Heroes);
            if (heroesWrapper >= 0x10000)
            {
                ulong heroData = mem.ReadUInt64(heroesWrapper + off.HeroesWrapper_HeroData);
                if (heroData >= 0x10000)
                {
                    // Fragments ready to summon (>= 100 parts) + full Fragment Bank with champion names
                    try
                    {
                        var parts = mem.ReadDictionaryIntInt(mem.ReadUInt64(heroData + off.UserHeroData_HeroParts));
                        snap.FragmentsReadyCount = parts.Values.Count(v => v >= 100);
                        foreach (var (htId, cnt) in parts)
                        {
                            if (cnt <= 0) continue;
                            string fName = $"Champ#{htId}";
                            int fRarity = 0, fElem = 0;
                            ulong htPtr = 0;
                            if (!staticHeroTypes.TryGetValue(htId, out htPtr))
                                staticHeroTypes.TryGetValue((htId / 10) * 10, out htPtr);
                            if (htPtr >= 0x10000)
                            {
                                ulong ltp = mem.ReadUInt64(htPtr + off.HeroType_Name);
                                if (ltp >= 0x10000)
                                {
                                    string nm = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_DefaultValue));
                                    if (!string.IsNullOrWhiteSpace(nm)) fName = nm;
                                }
                                fRarity = mem.ReadInt32(htPtr + off.HeroType_Rarity);
                                if (off.HeroType_Forms > 0 && off.HeroForm_Element > 0)
                                {
                                    var fps = mem.ReadArrayPointers(mem.ReadUInt64(htPtr + off.HeroType_Forms), 2);
                                    if (fps.Count > 0) fElem = mem.ReadInt32(fps[0] + off.HeroForm_Element);
                                }
                            }
                            snap.FragmentBank.Add(new LiveFragmentEntry
                            {
                                HeroTypeId = htId,
                                Name = fName,
                                Rarity = fRarity,
                                Element = fElem,
                                Count = cnt,
                                Ready = cnt >= 100,
                            });
                        }
                        snap.FragmentBank = snap.FragmentBank
                            .OrderByDescending(f => f.Ready)
                            .ThenByDescending(f => f.Count)
                            .ThenBy(f => f.Name)
                            .ToList();
                    }
                    catch { }

                    // Read exact Raid Grade/Level BaseStat multiplier table from static BattleStats.Multipliers (fallback to Raid's exact curve)
                    double[,]? liveStatMults = null;
                    int multRows = 0, multCols = 0;
                    if (off.BattleStatsTypeDefIndex >= 0 && off.BattleStats_Multipliers > 0)
                    {
                        try
                        {
                            ulong bsKlass = mem.ReadUInt64(tablePtr + (ulong)off.BattleStatsTypeDefIndex * 8UL);
                            if (bsKlass >= 0x10000)
                            {
                                ulong bsStatics = mem.ReadUInt64(bsKlass + (ulong)layout.ClassStaticFieldsOffset);
                                if (bsStatics >= 0x10000)
                                {
                                    ulong arrPtr = mem.ReadUInt64(bsStatics + off.BattleStats_Multipliers);
                                    if (arrPtr >= 0x10000)
                                    {
                                        ulong boundsPtr = mem.ReadUInt64(arrPtr + 0x10);
                                        if (boundsPtr >= 0x10000)
                                        {
                                            long r0 = mem.ReadInt64(boundsPtr + 0x00);
                                            long r1 = mem.ReadInt64(boundsPtr + 0x10);
                                            if (r0 is >= 6 and <= 10 && r1 is >= 60 and <= 70)
                                            {
                                                var mat = new double[r0, r1];
                                                for (int gi = 0; gi < r0; gi++)
                                                    for (int li = 0; li < r1; li++)
                                                        mat[gi, li] = mem.ReadDouble(arrPtr + 0x20UL + (ulong)(gi * r1 + li) * 8UL);
                                                if (mat[5, 59] >= 9.0 && mat[5, 59] <= 14.0)
                                                {
                                                    liveStatMults = mat;
                                                    multRows = (int)r0;
                                                    multCols = (int)r1;
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        catch { }
                    }

                    double GetStatMultiplier(int grade, int level)
                    {
                        int g = Math.Clamp(grade, 1, 6);
                        int l = Math.Clamp(level, 1, g * 10);
                        if (liveStatMults != null && g - 1 < multRows && l - 1 < multCols)
                        {
                            double mv = liveStatMults[g - 1, l - 1];
                            if (mv >= 0.8 && mv <= 15.0) return mv;
                        }
                        // Exact Raid fallback curve (grade start + linear-quadratic growth to 11.016 at 6*60)
                        double[] gStart = { 1.0, 1.6, 2.4, 3.45, 4.78, 6.48 };
                        double[] gEnd = { 1.68, 2.66, 3.96, 5.75, 8.08, 11.02 };
                        double maxL = Math.Max(1.0, g * 10 - 1);
                        double t = (l - 1) / maxL;
                        return gStart[g - 1] + (gEnd[g - 1] - gStart[g - 1]) * Math.Pow(t, 1.06);
                    }

                    // All champions in Inventory, Master Vault & Reserve Vault (with cached live kit, base stats & multipliers per HeroType!)
                    var heroMap = mem.ReadDictionaryIntPointer(mem.ReadUInt64(heroData + off.UserHeroData_HeroById), 3000);
                    var typeCache = new Dictionary<ulong, (string Name, int Rarity, int Fraction, int Element, int Role, bool HasAura, double RawHp, double RawAtk, double RawDef, double BaseSpd, int BaseAcc, int BaseRes, int BaseCr, int BaseCd, List<string> KitTags, List<string> Multipliers, List<string> RawEffects)>();

                    static bool IsStrongAoeNukeFormula(string mf, int heroRole)
                    {
                        // HeroRole: 0=Attack, 1=Defense, 2=HP, 3=Support
                        if (heroRole == 0) return true;
                        if (string.IsNullOrWhiteSpace(mf)) return false;
                        if (mf.Contains("TRG_HP", StringComparison.OrdinalIgnoreCase)) return true;
                        var mHp = System.Text.RegularExpressions.Regex.Match(mf, @"([0-9]+(?:\.[0-9]+)?)\s*\*\s*HP", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                        if (mHp.Success && double.TryParse(mHp.Groups[1].Value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out double hpC) && hpC >= 0.18)
                            return true;
                        var mDef = System.Text.RegularExpressions.Regex.Match(mf, @"([0-9]+(?:\.[0-9]+)?)\s*\*\s*DEF", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                        if (mDef.Success && double.TryParse(mDef.Groups[1].Value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out double defC) && defC >= 3.2)
                            return true;
                        var mAtk = System.Text.RegularExpressions.Regex.Match(mf, @"([0-9]+(?:\.[0-9]+)?)\s*\*\s*ATK", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                        if (mAtk.Success && double.TryParse(mAtk.Groups[1].Value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out double atkC) && atkC >= 3.4)
                            return true;
                        return false;
                    }

                    (List<string> KitTags, List<string> Multipliers, List<string> RawEffects) ReadHeroTypeKit(ulong heroTypePtr, List<ulong> formPtrs, int heroRole)
                    {
                        var tags = new HashSet<string>(StringComparer.Ordinal);
                        var mults = new List<string>();
                        var rawEffects = new List<string>();
                        var skillPtrs = new List<ulong>();

                        // Primary: read SkillTypeIds from HeroType.Forms (always populated) and resolve via StaticSkillData!
                        if (off.HeroForm_SkillTypeIds > 0 && formPtrs.Count > 0 && staticSkillTypes.Count > 0)
                        {
                            foreach (ulong fPtr in formPtrs)
                            {
                                foreach (int skId in mem.ReadListInts(mem.ReadUInt64(fPtr + off.HeroForm_SkillTypeIds), 12))
                                {
                                    if (staticSkillTypes.TryGetValue(skId, out ulong stPtr) && !skillPtrs.Contains(stPtr))
                                        skillPtrs.Add(stPtr);
                                }
                            }
                        }
                        // Fallback: lazy _allSkillTypes list on HeroType
                        if (skillPtrs.Count == 0 && off.HeroType_AllSkillTypes > 0)
                        {
                            skillPtrs.AddRange(mem.ReadListPointers(mem.ReadUInt64(heroTypePtr + off.HeroType_AllSkillTypes), 12));
                        }

                        if (skillPtrs.Count == 0) return (new List<string>(), mults, rawEffects);

                        void AddStatusTag(int seId, bool aoeEnemy, bool allAllies, bool selfOnly, bool singleAlly)
                        {
                            switch (seId)
                            {
                                case 10: case 20: case 30: tags.Add("crowd_control"); break;
                                case 40: tags.Add("provoke"); break;
                                case 50: tags.Add(allAllies ? "counterattack" : "self_counterattack"); break;
                                case 60:
                                    tags.Add(allAllies ? "block_damage" : (selfOnly ? "self_block_damage" : "single_block_damage"));
                                    break;
                                case 70: case 71: tags.Add("block_heal"); break;
                                case 80: case 81: tags.Add("poison"); break;
                                case 90: case 91:
                                    tags.Add(selfOnly ? "self_heal" : "heal"); // Continuous Heal
                                    break;
                                case 100:
                                    tags.Add(allAllies ? "block_debuffs" : (selfOnly ? "self_block_debuffs" : "single_block_debuffs"));
                                    break;
                                case 110:
                                    tags.Add(aoeEnemy ? "block_buffs" : "single_block_buffs");
                                    break;
                                case 120: case 121: if (!selfOnly) tags.Add("inc_atk"); break;
                                case 130: case 131: tags.Add("dec_atk"); break;
                                case 140: case 141: if (!selfOnly) tags.Add("inc_def"); break;
                                case 150: case 151:
                                    if (aoeEnemy) tags.Add("aoe_dec_def");
                                    tags.Add("dec_def");
                                    break;
                                case 160: case 161: if (allAllies) tags.Add("inc_spd"); break;
                                case 170: case 171: tags.Add("dec_spd"); break;
                                case 220: case 221: if (!selfOnly) tags.Add("inc_acc"); break;
                                case 230: case 231: tags.Add("dec_acc"); break;
                                case 280: tags.Add(allAllies ? "shield" : (selfOnly ? "self_shield" : "single_shield")); break;
                                case 290: tags.Add("skill_lockout"); break;
                                case 300: tags.Add(selfOnly ? "self_revive" : "revive_on_death"); break;
                                case 310: case 311: tags.Add(allAllies ? "ally_protect" : "single_ally_protect"); break;
                                case 320:
                                    tags.Add(allAllies ? "unkillable" : (selfOnly ? "self_unkillable" : "single_unkillable"));
                                    break;
                                case 350: case 351: tags.Add("weaken"); break;
                                case 360: tags.Add("block_revive"); break;
                                case 410: case 411: tags.Add("reflect_dmg"); break;
                                case 440: tags.Add("hex"); break;
                                case 460: tags.Add("leech"); break;
                                case 470:
                                    if (aoeEnemy) tags.Add("aoe_hp_burn");
                                    tags.Add("hp_burn");
                                    break;
                                case 480: case 481:
                                    // Self-only Veil (e.g. Dirandil) is NOT team Torment protection!
                                    tags.Add(selfOnly ? "self_veil" : "veil");
                                    break;
                                case 490: case 491: tags.Add("fear"); break;
                                case 500: case 501: tags.Add("poison_sens"); break;
                                case 510: case 511: if (!selfOnly) tags.Add("strengthen"); break;
                                case 710: case 711: if (!selfOnly) tags.Add("inc_res"); break;
                                case 720: case 721: tags.Add("dec_res"); break;
                            }
                        }

                        try
                        {
                            int skIdx = 0;
                            foreach (ulong stPtr in skillPtrs)
                            {
                                skIdx++;
                                // SkillTargets: 0=Producer, 1=AliveAllies(single), 2=AliveEnemies(single), 3=DeadAllies, 5=AllAllies, 6=AllEnemies, 7=AliveAlliesExceptProducer, 9=AllAlliesExceptProducer, 10=AliveHeroes, 11=DeadAlliesIncludeBlockRevive
                                bool hasT = false;
                                int tVal = -1;
                                if (off.SkillType_Targets > 0)
                                {
                                    hasT = mem.ReadBool(stPtr + off.SkillType_Targets);
                                    tVal = mem.ReadInt32(stPtr + off.SkillType_Targets + 4);
                                }
                                bool skillIsAoeEnemy = hasT && tVal == 6;
                                bool skillIsAllAllies = hasT && (tVal == 5 || tVal == 9 || tVal == 10);
                                bool skillIsSingleAlly = hasT && (tVal == 1 || tVal == 7);
                                bool skillIsDeadAlly = hasT && (tVal == 3 || tVal == 11);
                                bool skillIsSelf = hasT && tVal == 0;

                                var effPtrs = (off.SkillType_Effects > 0 && off.EffectType_KindId > 0)
                                    ? mem.ReadListPointers(mem.ReadUInt64(stPtr + off.SkillType_Effects), 24)
                                    : new List<ulong>();

                                bool skillHasRevive = false;
                                foreach (ulong ep in effPtrs)
                                {
                                    if (mem.ReadInt32(ep + off.EffectType_KindId) == 0) { skillHasRevive = true; break; }
                                }

                                // Only fall back to unscoped ExtendedEffectIcons if SkillType.Effects is empty!
                                // (ExtendedEffectIcons has no per-effect target scope and previously leaked self-only buffs as team tags.)
                                if (effPtrs.Count == 0 && off.SkillType_ExtendedEffectIcons > 0)
                                {
                                    foreach (int seId in mem.ReadListInts(mem.ReadUInt64(stPtr + off.SkillType_ExtendedEffectIcons), 24))
                                        AddStatusTag(seId, skillIsAoeEnemy, skillIsAllAllies, skillIsSelf, skillIsSingleAlly);
                                }

                                // Instant & Status EffectKindId + ApplyStatusEffectParams + per-effect TargetParams scope
                                foreach (ulong effPtr in effPtrs)
                                {
                                    int kind = mem.ReadInt32(effPtr + off.EffectType_KindId);
                                    int ett = -1;
                                    bool notAoeDmg = false;
                                    if (off.EffectType_TargetParams > 0 && off.TargetParams_TargetType > 0)
                                    {
                                        ulong tpPtr = mem.ReadUInt64(effPtr + off.EffectType_TargetParams);
                                        if (tpPtr >= 0x10000)
                                        {
                                            ett = mem.ReadInt32(tpPtr + off.TargetParams_TargetType);
                                            if (off.TargetParams_NotAoeDamage > 0)
                                                notAoeDmg = mem.ReadBool(tpPtr + off.TargetParams_NotAoeDamage);
                                        }
                                    }

                                    // EffectTargetType: 0=Target, 1=Producer, 2=RelationTarget, 3=RelationProducer, 4=Owner,
                                    // 5=RandomAlly, 6=RandomEnemy, 7=AllAllies, 8=AllEnemies, 9=AllDeadAllies, 13=RandomDeadAlly,
                                    // 19=MostInjuredAlly, 25=RandomRevivableAlly, 26=OwnerAllies, 29=AllHeroes, 31=ActiveHero, 32=AllyWithLowestMaxHp
                                    bool effAoeEnemy = ett == 8 || (ett <= 0 && skillIsAoeEnemy);
                                    bool effAllAllies = ett == 7 || ett == 26 || ett == 29 || (ett <= 0 && skillIsAllAllies);
                                    bool effSelfOnly = ett == 1 || ett == 4 || ett == 31 || (ett <= 0 && skillIsSelf);
                                    bool effReviveTarget = ett == 9 || ett == 13 || ett == 25 || (ett <= 0 && skillIsDeadAlly) || (skillHasRevive && (ett == 0 || ett == 2));
                                    bool effSingleAlly = !effAllAllies && !effSelfOnly && (ett == 5 || ett == 19 || ett == 32 || ett == 36 || ett == 37 || ett == 44 || effReviveTarget || (ett <= 0 && skillIsSingleAlly));

                                    string scopeTag = effAllAllies ? "AllAllies" : effAoeEnemy ? "AllEnemies" : effSelfOnly ? "Self" : effReviveTarget ? "ReviveTarget" : effSingleAlly ? "SingleAlly" : $"T{ett}";

                                    // Read exact StatusEffectInfos on ApplyBuff (4000) / ApplyDebuff (5000) or any effect carrying ApplyStatusEffectParams
                                    var seIdsFound = new List<int>();
                                    if (off.EffectType_ApplyStatusEffectParams > 0 && off.ApplyStatusEffectParams_StatusEffectInfos > 0 && off.StatusEffectInfo_TypeId > 0)
                                    {
                                        ulong asepPtr = mem.ReadUInt64(effPtr + off.EffectType_ApplyStatusEffectParams);
                                        if (asepPtr >= 0x10000)
                                        {
                                            foreach (ulong seiPtr in mem.ReadListPointers(mem.ReadUInt64(asepPtr + off.ApplyStatusEffectParams_StatusEffectInfos), 12))
                                            {
                                                int seTypeId = mem.ReadInt32(seiPtr + off.StatusEffectInfo_TypeId);
                                                seIdsFound.Add(seTypeId);
                                                AddStatusTag(seTypeId, effAoeEnemy, effAllAllies, effSelfOnly, effSingleAlly);
                                            }
                                        }
                                    }

                                    if (rawEffects.Count < 14 && (kind is 0 or 1000 or 2001 or 2002 or 2003 or 2004 or 2007 or 2008 or 2013 or 3002 or 3008 or 3012 or 3014 or 4000 or 4001 or 4003 or 4006 or 4009 or 4011 or 4020 or 5000 or 6000))
                                    {
                                        string seStr = seIdsFound.Count > 0 ? $"[{string.Join(",", seIdsFound)}]" : "";
                                        rawEffects.Add($"S{skIdx}({scopeTag}):K{kind}{seStr}");
                                    }

                                    switch (kind)
                                    {
                                        case 0:
                                            // Self-revive passives (e.g. Bushi) are NOT team revivers!
                                            tags.Add(effSelfOnly ? "self_revive" : "revive");
                                            break;
                                        case 1000: case 2003:
                                            tags.Add(effSelfOnly ? "self_heal" : "heal");
                                            break;
                                        case 2001:
                                            tags.Add(effAllAllies ? "block_damage" : (effSelfOnly ? "self_block_damage" : "single_block_damage"));
                                            break;
                                        case 2002:
                                            tags.Add(effAllAllies ? "block_debuffs" : (effSelfOnly ? "self_block_debuffs" : "single_block_debuffs"));
                                            break;
                                        case 2004:
                                            tags.Add(effAllAllies ? "shield" : (effSelfOnly ? "self_shield" : "single_shield"));
                                            break;
                                        case 2005: tags.Add(effAllAllies ? "counterattack" : "self_counterattack"); break;
                                        case 2006: tags.Add(effSelfOnly ? "self_revive" : "revive_on_death"); break;
                                        case 2007: tags.Add(effAllAllies ? "ally_protect" : "single_ally_protect"); break;
                                        case 2008: case 4024:
                                            tags.Add(effAllAllies ? "unkillable" : (effSelfOnly ? "self_unkillable" : "single_unkillable"));
                                            break;
                                        case 2010: case 4017: tags.Add("reflect_dmg"); break;
                                        case 2013: tags.Add(effSelfOnly ? "self_veil" : "veil"); break;
                                        case 2014: if (!effSelfOnly) tags.Add("strengthen"); break;
                                        case 2101: if (!effSelfOnly) tags.Add("inc_atk"); break;
                                        case 2102: if (!effSelfOnly) tags.Add("inc_def"); break;
                                        case 2103: if (effAllAllies) tags.Add("inc_spd"); break;
                                        case 2106: if (!effSelfOnly) tags.Add("inc_acc"); break;
                                        case 2108: if (!effSelfOnly) tags.Add("inc_res"); break;
                                        case 3001: case 3003: case 3004: tags.Add("crowd_control"); break;
                                        case 3002: tags.Add("provoke"); break;
                                        case 3005: tags.Add("block_heal"); break;
                                        case 3006: tags.Add("skill_lockout"); break;
                                        case 3007: tags.Add("poison"); break;
                                        case 3008: tags.Add(effAoeEnemy ? "block_buffs" : "single_block_buffs"); break;
                                        case 3010: tags.Add("weaken"); break;
                                        case 3012: tags.Add("hex"); break;
                                        case 3013: tags.Add("leech"); break;
                                        case 3014:
                                            if (effAoeEnemy) tags.Add("aoe_hp_burn");
                                            tags.Add("hp_burn");
                                            break;
                                        case 3015: tags.Add("fear"); break;
                                        case 3101: tags.Add("dec_atk"); break;
                                        case 3102:
                                            if (effAoeEnemy) tags.Add("aoe_dec_def");
                                            tags.Add("dec_def");
                                            break;
                                        case 3103: tags.Add("dec_spd"); break;
                                        case 3105: tags.Add("dec_acc"); break;
                                        case 3107: tags.Add("dec_res"); break;
                                        case 4001:
                                            // Only team-wide TM boost counts as tm_boost! Revive TM fill (Rector Drath) & self TM boost are scoped!
                                            if (effAllAllies && !effReviveTarget) tags.Add("tm_boost");
                                            else if (effReviveTarget) tags.Add("revive_tm_fill");
                                            else if (effSelfOnly) tags.Add("self_tm_boost");
                                            break;
                                        case 4003:
                                            tags.Add(effSelfOnly ? "self_cleanse" : "cleanse");
                                            break;
                                        case 4006: tags.Add("ally_attack"); break;
                                        case 4007: tags.Add("extra_turn"); break;
                                        case 4009:
                                            // Self-only CD reduction (Ripperfist passive) is NOT team CD Reset!
                                            tags.Add(effAllAllies ? "cd_reset" : (effSelfOnly ? "self_cd_reset" : "single_cd_reset"));
                                            break;
                                        case 4011: tags.Add("buff_extend"); break;
                                        case 4020: tags.Add("shield_growth"); if (effAllAllies) tags.Add("shield"); break;
                                        case 5001: tags.Add("tm_control"); break;
                                        case 5002: case 5003: tags.Add("buff_strip"); break;
                                        case 5004: tags.Add("skill_lockout"); break;
                                        case 5009: tags.Add("destroy_hp"); break;
                                        case 5010: case 5018: tags.Add("detonate"); break;
                                        case 6000:
                                            string mf = "";
                                            if (off.EffectType_MultiplierFormula > 0)
                                            {
                                                mf = mem.ReadManagedString(mem.ReadUInt64(effPtr + off.EffectType_MultiplierFormula)).Trim();
                                                if (!string.IsNullOrEmpty(mf) && mf.Length <= 48)
                                                {
                                                    if (mf.Contains("TRG_HP", StringComparison.OrdinalIgnoreCase)) tags.Add("enemy_max_hp");
                                                    if (mults.Count < 4 && !mults.Contains(mf)) mults.Add(mf);
                                                }
                                            }
                                            // True All-Enemies damage for Attack (role==0), Enemy MAX HP, or strong HP/DEF nukers (e.g. Magnarr!)
                                            if (effAoeEnemy && !notAoeDmg && IsStrongAoeNukeFormula(mf, heroRole))
                                                tags.Add("aoe_nuke");
                                            break;
                                    }
                                }
                            }
                        }
                        catch { }
                        return (tags.ToList(), mults, rawEffects);
                    }

                    foreach (var (_, heroPtr) in heroMap)
                    {
                        try
                        {
                            int id = mem.ReadInt32(heroPtr + off.Hero_Id);
                            int typeId = mem.ReadInt32(heroPtr + off.Hero_TypeId);
                            int grade = mem.ReadInt32(heroPtr + off.Hero_Grade);
                            int level = mem.ReadInt32(heroPtr + off.Hero_Level);
                            int heroExp = off.Hero_Experience > 0 ? mem.ReadInt32(heroPtr + off.Hero_Experience) : 0;
                            bool locked = mem.ReadBool(heroPtr + off.Hero_Locked);
                            bool inStorage = mem.ReadBool(heroPtr + off.Hero_InStorage);
                            bool inBathhouse = mem.ReadBool(heroPtr + off.Hero_InBathhouse);
                            int empower = off.Hero_EmpowerLevel > 0 ? mem.ReadInt32(heroPtr + off.Hero_EmpowerLevel) : 0;
                            int awakening = 0;
                            if (off.Hero_DoubleAscendData > 0 && off.HeroDoubleAscendData_Grade > 0)
                            {
                                ulong daPtr = mem.ReadUInt64(heroPtr + off.Hero_DoubleAscendData);
                                if (daPtr >= 0x10000)
                                {
                                    int g = mem.ReadInt32(daPtr + off.HeroDoubleAscendData_Grade);
                                    if (g is >= 0 and <= 6) awakening = g;
                                }
                            }

                            // Resolve HeroType via always-populated StaticHeroData.HeroTypeById (fallback to Hero._type)
                            ulong heroTypePtr = 0;
                            if (!staticHeroTypes.TryGetValue(typeId, out heroTypePtr))
                                staticHeroTypes.TryGetValue((typeId / 10) * 10, out heroTypePtr);
                            if (heroTypePtr < 0x10000)
                                heroTypePtr = mem.ReadUInt64(heroPtr + off.Hero_Type);

                            string hName = $"Champ#{typeId}";
                            int rarity = 0, fraction = 0, element = 0, role = 0;
                            bool hasAura = false;
                            double rawHp = 0, rawAtk = 0, rawDef = 0, baseSpd = 0;
                            int baseAcc = 0, baseRes = 30, baseCr = 15, baseCd = 50;
                            List<string> kitTags = new();
                            List<string> multipliers = new();
                            List<string> rawEffects = new();
                            if (heroTypePtr >= 0x10000)
                            {
                                if (!typeCache.TryGetValue(heroTypePtr, out var cached))
                                {
                                    ulong ltextPtr = mem.ReadUInt64(heroTypePtr + off.HeroType_Name);
                                    string nm = ltextPtr >= 0x10000
                                        ? mem.ReadManagedString(mem.ReadUInt64(ltextPtr + off.SharedLTextKey_DefaultValue))
                                        : string.Empty;
                                    int r = mem.ReadInt32(heroTypePtr + off.HeroType_Rarity);
                                    int fr = mem.ReadInt32(heroTypePtr + off.HeroType_Fraction);
                                    int el = 0, rl = 0;
                                    double rHp = 0, rAtk = 0, rDef = 0, bSpd = 0;
                                    int bAcc = 0, bRes = 30, bCr = 15, bCd = 50;
                                    var formPtrs = off.HeroType_Forms > 0
                                        ? mem.ReadArrayPointers(mem.ReadUInt64(heroTypePtr + off.HeroType_Forms), 4)
                                        : new List<ulong>();
                                    if (formPtrs.Count > 0)
                                    {
                                        if (off.HeroForm_Element > 0) el = mem.ReadInt32(formPtrs[0] + off.HeroForm_Element);
                                        if (off.HeroForm_Role > 0) rl = mem.ReadInt32(formPtrs[0] + off.HeroForm_Role);
                                        if (off.HeroForm_BaseStats > 0 && off.BattleStats_Speed > 0)
                                        {
                                            ulong bsPtr = mem.ReadUInt64(formPtrs[0] + off.HeroForm_BaseStats);
                                            if (bsPtr >= 0x10000)
                                            {
                                                if (off.BattleStats_Health > 0)
                                                {
                                                    rHp = mem.ReadInt64(bsPtr + off.BattleStats_Health) / 4294967296.0;
                                                    if (rHp > 0 && rHp < 500) rHp *= 15.0; // R1L1 pool uses HP/15 before *15 display factor
                                                }
                                                if (off.BattleStats_Attack > 0)
                                                    rAtk = mem.ReadInt64(bsPtr + off.BattleStats_Attack) / 4294967296.0;
                                                if (off.BattleStats_Defence > 0)
                                                    rDef = mem.ReadInt64(bsPtr + off.BattleStats_Defence) / 4294967296.0;
                                                bSpd = Math.Round(mem.ReadInt64(bsPtr + off.BattleStats_Speed) / 4294967296.0, 1);
                                                if (off.BattleStats_Accuracy > 0) bAcc = (int)Math.Round(mem.ReadInt64(bsPtr + off.BattleStats_Accuracy) / 4294967296.0);
                                                if (off.BattleStats_Resistance > 0) bRes = (int)Math.Round(mem.ReadInt64(bsPtr + off.BattleStats_Resistance) / 4294967296.0);
                                                if (off.BattleStats_CriticalChance > 0)
                                                {
                                                    double rawCr = mem.ReadInt64(bsPtr + off.BattleStats_CriticalChance) / 4294967296.0;
                                                    bCr = (int)Math.Round(rawCr <= 2.5 ? rawCr * 100.0 : rawCr);
                                                }
                                                if (off.BattleStats_CriticalDamage > 0)
                                                {
                                                    double rawCd = mem.ReadInt64(bsPtr + off.BattleStats_CriticalDamage) / 4294967296.0;
                                                    bCd = (int)Math.Round(rawCd <= 5.0 ? rawCd * 100.0 : rawCd);
                                                }
                                            }
                                        }
                                    }
                                    if (el == 0 && off.HeroType_AllElements > 0)
                                    {
                                        var els = mem.ReadListInts(mem.ReadUInt64(heroTypePtr + off.HeroType_AllElements), 4);
                                        if (els.Count > 0) el = els[0];
                                    }
                                    if (rl == 0 && off.HeroType_AllRoles > 0)
                                    {
                                        var rls = mem.ReadListInts(mem.ReadUInt64(heroTypePtr + off.HeroType_AllRoles), 4);
                                        if (rls.Count > 0) rl = rls[0];
                                    }
                                    bool aura = off.HeroType_LeaderSkills > 0 && mem.ReadListPointers(mem.ReadUInt64(heroTypePtr + off.HeroType_LeaderSkills), 4).Count > 0;
                                    // Scan full kit & multipliers for Rare+ champions (skip 1*/2* food for speed)
                                    var (kTags, mList, rEffs) = r >= 3 ? ReadHeroTypeKit(heroTypePtr, formPtrs, rl) : (new List<string>(), new List<string>(), new List<string>());
                                    cached = (string.IsNullOrWhiteSpace(nm) ? $"Champ#{typeId}" : nm, r, fr, el, rl, aura, rHp, rAtk, rDef, bSpd, bAcc, bRes, bCr, bCd, kTags, mList, rEffs);
                                    typeCache[heroTypePtr] = cached;
                                }
                                (hName, rarity, fraction, element, role, hasAura, rawHp, rawAtk, rawDef, baseSpd, baseAcc, baseRes, baseCr, baseCd, kitTags, multipliers, rawEffects) = cached;
                            }

                            int masteryCount = 0;
                            var masteryIds = new List<int>();
                            ulong masteryPtr = mem.ReadUInt64(heroPtr + off.Hero_MasteryData);
                            if (masteryPtr >= 0x10000)
                            {
                                var mList = mem.ReadListInts(mem.ReadUInt64(masteryPtr + off.HeroMasteryData_Masteries), 50);
                                masteryCount = mList.Count;
                                masteryIds = mList;
                            }

                            int booksInvested = 0;
                            int booksTotal = 0;
                            int cdBooksLeft = 0;
                            int a2CdLeft = 0;
                            int a3CdLeft = 0;
                            var skillCdDetails = new List<string>();
                            ulong skillsPtr = mem.ReadUInt64(heroPtr + off.Hero_Skills);
                            if (skillsPtr >= 0x10000)
                            {
                                int skillNum = 0;
                                foreach (ulong skPtr in mem.ReadListPointers(skillsPtr, 12))
                                {
                                    skillNum++;
                                    int lvl = mem.ReadInt32(skPtr + off.Skill_Level);
                                    int spent = (lvl > 1 && lvl < 20) ? (lvl - 1) : 0;
                                    booksInvested += spent;
                                    if (rarity >= 3 && off.SkillType_SkillLevelBonuses > 0)
                                    {
                                        ulong skTypePtr = 0;
                                        if (off.Skill_TypeId > 0)
                                        {
                                            int skTypeId = mem.ReadInt32(skPtr + off.Skill_TypeId);
                                            staticSkillTypes.TryGetValue(skTypeId, out skTypePtr);
                                        }
                                        if (skTypePtr < 0x10000 && off.Skill_Type > 0)
                                            skTypePtr = mem.ReadUInt64(skPtr + off.Skill_Type);
                                        if (skTypePtr >= 0x10000)
                                        {
                                            var bonusPtrs = mem.ReadListPointers(mem.ReadUInt64(skTypePtr + off.SkillType_SkillLevelBonuses), 15);
                                            booksTotal += bonusPtrs.Count;
                                            int thisSkillCdLeft = 0;
                                            if (off.SkillBonus_Type > 0)
                                            {
                                                for (int bi = spent; bi < bonusPtrs.Count; bi++)
                                                {
                                                    if (mem.ReadInt32(bonusPtrs[bi] + off.SkillBonus_Type) == 3) // CooltimeTurn
                                                        thisSkillCdLeft++;
                                                }
                                            }
                                            cdBooksLeft += thisSkillCdLeft;
                                            if (skillNum == 2) a2CdLeft = thisSkillCdLeft;
                                            if (skillNum == 3) a3CdLeft = thisSkillCdLeft;
                                            if (thisSkillCdLeft > 0) skillCdDetails.Add($"A{skillNum}: {thisSkillCdLeft} CD");
                                        }
                                    }
                                }
                            }

                            int asc = Math.Abs(typeId % 10);
                            int maxSlots = asc >= 6 ? 9 : asc >= 5 ? 8 : grade >= 4 ? 7 : 6;
                            double multCur = GetStatMultiplier(grade, level);
                            double mult60 = GetStatMultiplier(6, 60);
                            int baseHp = (int)Math.Round(rawHp * multCur);
                            int baseAtk = (int)Math.Round(rawAtk * multCur);
                            int baseDef = (int)Math.Round(rawDef * multCur);
                            int baseHp60 = (int)Math.Round(rawHp * mult60);
                            int baseAtk60 = (int)Math.Round(rawAtk * mult60);
                            int baseDef60 = (int)Math.Round(rawDef * mult60);
                            snap.Heroes.Add(new LiveHeroEntry
                            {
                                Id = id,
                                TypeId = typeId,
                                Name = hName,
                                Rarity = rarity,
                                Fraction = fraction,
                                Element = element,
                                Role = role,
                                Grade = grade,
                                Level = level,
                                Experience = heroExp,
                                Ascension = asc,
                                MaxGearSlots = maxSlots,
                                BaseHp = baseHp,
                                BaseAtk = baseAtk,
                                BaseDef = baseDef,
                                BaseHp60 = baseHp60,
                                BaseAtk60 = baseAtk60,
                                BaseDef60 = baseDef60,
                                BaseSpeed = baseSpd,
                                BaseAcc = baseAcc,
                                BaseRes = baseRes,
                                BaseCr = baseCr,
                                BaseCd = baseCd,
                                EquippedSpeed = baseSpd,
                                EquippedAcc = baseAcc,
                                EquippedRes = baseRes,
                                EquippedCritRate = baseCr,
                                EquippedCritDmg = baseCd,
                                Awakening = awakening,
                                EmpowerLevel = empower,
                                Locked = locked,
                                InStorage = inStorage,
                                InBathhouse = inBathhouse,
                                MasteryCount = masteryCount,
                                MasteryIds = masteryIds,
                                BooksInvested = booksInvested,
                                BooksTotal = booksTotal,
                                CooldownBooksLeft = cdBooksLeft,
                                A2CooldownLeft = a2CdLeft,
                                A3CooldownLeft = a3CdLeft,
                                SkillCdDetails = skillCdDetails,
                                HasAura = hasAura,
                                KitTags = kitTags,
                                Multipliers = multipliers,
                                RawSkillEffects = rawEffects,
                            });
                        }
                        catch { }
                    }
                }

                // Artifacts: count Bloodshield accessories (SetKindId == 1002) + 5*/6* gear parked at +12..+15 + equipped gear count per champ
                try
                {
                    ulong artData = mem.ReadUInt64(heroesWrapper + off.HeroesWrapper_ArtifactData);
                    if (artData >= 0x10000)
                    {
                        int bsCount = 0;
                        int backlogCount = 0;
                        bool canScanBacklog = off.Artifact_Level > 0 && off.Artifact_RankId > 0;
                        bool canScanStats = off.Artifact_Id > 0 && off.Artifact_PrimaryBonus > 0 && off.ArtifactBonus_KindId > 0 && off.ArtifactBonus_Value > 0 && off.BonusValue_Value > 0;
                        var artIndex = new Dictionary<int, (int SetKindId, double Spd, double Acc, double Res, double Cr, double Cd)>();
                        var artEntryById = new Dictionary<int, LiveArtifactEntry>();

                        LiveArtifactBonus? ReadFullBonus(ulong bonusPtr)
                        {
                            if (bonusPtr < 0x10000) return null;
                            int kind = mem.ReadInt32(bonusPtr + off.ArtifactBonus_KindId);
                            if (kind < 1 || kind > 10) return null;
                            ulong bvPtr = mem.ReadUInt64(bonusPtr + off.ArtifactBonus_Value);
                            if (bvPtr < 0x10000) return null;
                            bool isAbs = off.BonusValue_IsAbsolute == 0 || mem.ReadBool(bvPtr + off.BonusValue_IsAbsolute);
                            double rawVal = mem.ReadInt64(bvPtr + off.BonusValue_Value) / 4294967296.0;
                            double rawGlyph = off.ArtifactBonus_PowerUpValue > 0 ? (mem.ReadInt64(bonusPtr + off.ArtifactBonus_PowerUpValue) / 4294967296.0) : 0.0;
                            bool isPct = !isAbs || kind == 7 || kind == 8;
                            double val = (!isAbs && Math.Abs(rawVal) <= 5.0) ? Math.Round(rawVal * 100.0, 2) : Math.Round(rawVal, 2);
                            double glyph = (!isAbs && Math.Abs(rawGlyph) <= 5.0) ? Math.Round(rawGlyph * 100.0, 2) : Math.Round(rawGlyph, 2);
                            return new LiveArtifactBonus { Stat = kind, Val = val, IsPct = isPct, Glyph = glyph };
                        }

                        void AccumulateBonus(ulong bonusPtr, ref double spd, ref double acc, ref double res, ref double cr, ref double cd)
                        {
                            if (bonusPtr < 0x10000) return;
                            int kind = mem.ReadInt32(bonusPtr + off.ArtifactBonus_KindId);
                            if (kind is not (4 or 5 or 6 or 7 or 8)) return;
                            ulong bvPtr = mem.ReadUInt64(bonusPtr + off.ArtifactBonus_Value);
                            if (bvPtr < 0x10000) return;
                            bool isAbs = off.BonusValue_IsAbsolute == 0 || mem.ReadBool(bvPtr + off.BonusValue_IsAbsolute);
                            double val = mem.ReadInt64(bvPtr + off.BonusValue_Value) / 4294967296.0;
                            double glyph = off.ArtifactBonus_PowerUpValue > 0 ? (mem.ReadInt64(bonusPtr + off.ArtifactBonus_PowerUpValue) / 4294967296.0) : 0.0;
                            double total = val + glyph;
                            switch (kind)
                            {
                                case 4: if (isAbs) spd += total; break;
                                case 5: if (isAbs) res += total; break;
                                case 6: if (isAbs) acc += total; break;
                                case 7: cr += (!isAbs && Math.Abs(total) <= 2.5) ? total * 100.0 : total; break;
                                case 8: cd += (!isAbs && Math.Abs(total) <= 5.0) ? total * 100.0 : total; break;
                            }
                        }

                        var allArtifactPtrs = new List<ulong>();
                        var seenArtPtrs = new HashSet<ulong>();
                        void CollectArtPtr(ulong p)
                        {
                            if (p >= 0x10000 && seenArtPtrs.Add(p)) allArtifactPtrs.Add(p);
                        }

                        foreach (ulong p in mem.ReadListPointers(mem.ReadUInt64(artData + off.UserArtifactData_Artifacts), 4000))
                            CollectArtPtr(p);

                        if (off.UserArtifactData_UpdatedArtifacts > 0)
                        {
                            foreach (var (_, p) in mem.ReadDictionaryIntPointer(mem.ReadUInt64(artData + off.UserArtifactData_UpdatedArtifacts), 4000))
                                CollectArtPtr(p);
                        }

                        // Modern Raid stores migrated artifacts in ExternalArtifactsStorage._cachedArtifacts._artifacts (via static ArtifactStorageResolver._implementation)
                        if (off.ArtifactStorageResolverTypeDefIndex >= 0
                            && off.ExternalArtifactsStorage_CachedArtifacts > 0
                            && off.CachedArtifacts_Artifacts > 0)
                        {
                            try
                            {
                                ulong resKlass = mem.ReadUInt64(tablePtr + (ulong)off.ArtifactStorageResolverTypeDefIndex * 8UL);
                                if (resKlass >= 0x10000)
                                {
                                    ulong resStatics = mem.ReadUInt64(resKlass + (ulong)layout.ClassStaticFieldsOffset);
                                    if (resStatics >= 0x10000)
                                    {
                                        ulong implPtr = mem.ReadUInt64(resStatics);
                                        if (implPtr >= 0x10000)
                                        {
                                            ulong cachedPtr = mem.ReadUInt64(implPtr + off.ExternalArtifactsStorage_CachedArtifacts);
                                            if (cachedPtr >= 0x10000)
                                            {
                                                var extArts = mem.ReadDictionaryIntPointer(mem.ReadUInt64(cachedPtr + off.CachedArtifacts_Artifacts), 6000);
                                                foreach (var (_, p) in extArts) CollectArtPtr(p);
                                            }
                                        }
                                    }
                                }
                            }
                            catch { }
                        }

                        foreach (ulong artPtr in allArtifactPtrs)
                        {
                            int setKind = mem.ReadInt32(artPtr + off.Artifact_SetKindId);
                            if (setKind == 1002) bsCount++;
                            if (canScanBacklog)
                            {
                                int lvl = mem.ReadInt32(artPtr + off.Artifact_Level);
                                int rank = mem.ReadInt32(artPtr + off.Artifact_RankId);
                                if (rank >= 5 && lvl >= 12 && lvl <= 15)
                                    backlogCount++;
                            }
                            if (canScanStats)
                            {
                                int aid = mem.ReadInt32(artPtr + off.Artifact_Id);
                                if (aid > 0)
                                {
                                    double spd = 0, acc = 0, res = 0, cr = 0, cd = 0;
                                    ulong primPtr = mem.ReadUInt64(artPtr + off.Artifact_PrimaryBonus);
                                    AccumulateBonus(primPtr, ref spd, ref acc, ref res, ref cr, ref cd);
                                    var primB = ReadFullBonus(primPtr);
                                    var subList = new List<LiveArtifactBonus>();
                                    if (off.Artifact_SecondaryBonuses > 0)
                                    {
                                        foreach (ulong sbPtr in mem.ReadListPointers(mem.ReadUInt64(artPtr + off.Artifact_SecondaryBonuses), 8))
                                        {
                                            AccumulateBonus(sbPtr, ref spd, ref acc, ref res, ref cr, ref cd);
                                            var sb = ReadFullBonus(sbPtr);
                                            if (sb != null) subList.Add(sb);
                                        }
                                    }
                                    LiveArtifactBonus? ascB = null;
                                    if (off.Artifact_AscendBonus > 0)
                                    {
                                        ulong ascPtr = mem.ReadUInt64(artPtr + off.Artifact_AscendBonus);
                                        AccumulateBonus(ascPtr, ref spd, ref acc, ref res, ref cr, ref cd);
                                        ascB = ReadFullBonus(ascPtr);
                                    }
                                    artIndex[aid] = (setKind, spd, acc, res, cr, cd);

                                    int aSlot = off.Artifact_KindId > 0 ? mem.ReadInt32(artPtr + off.Artifact_KindId) : 0;
                                    int aRank = off.Artifact_RankId > 0 ? mem.ReadInt32(artPtr + off.Artifact_RankId) : 0;
                                    int aRar = off.Artifact_RarityId > 0 ? mem.ReadInt32(artPtr + off.Artifact_RarityId) : 0;
                                    int aLvl = off.Artifact_Level > 0 ? mem.ReadInt32(artPtr + off.Artifact_Level) : 0;
                                    int aFrac = off.Artifact_RequiredFraction > 0 ? mem.ReadInt32(artPtr + off.Artifact_RequiredFraction) : 0;
                                    if (aSlot is >= 1 and <= 9 && primB != null)
                                    {
                                        artEntryById[aid] = new LiveArtifactEntry
                                        {
                                            Id = aid,
                                            Slot = aSlot,
                                            Set = setKind,
                                            Rank = aRank,
                                            Rarity = aRar,
                                            Level = aLvl,
                                            Fraction = aFrac,
                                            HeroId = 0,
                                            Primary = primB,
                                            Substats = subList,
                                            Ascend = ascB
                                        };
                                    }
                                }
                            }
                        }
                        snap.BloodshieldAccessoriesOwned = bsCount;
                        if (canScanBacklog)
                        {
                            snap.GearBacklog12To15 = backlogCount;
                            snap.GearBacklogScanned = true;
                        }

                        // Equipped gear slots, completed artifact sets, Bloodshield & live SPD/ACC/RES/CR/CD per champion
                        if (off.UserArtifactData_ArtifactDataByHeroId > 0 && off.HeroArtifactData_ArtifactIdByKind > 0 && snap.Heroes.Count > 0)
                        {
                            try
                            {
                                var byHero = mem.ReadDictionaryIntPointer(mem.ReadUInt64(artData + off.UserArtifactData_ArtifactDataByHeroId), 3000);
                                if (byHero.Count > 0)
                                {
                                    var heroLookup = snap.Heroes.ToDictionary(h => h.Id);
                                    foreach (var (hId, hadPtr) in byHero)
                                    {
                                        if (!heroLookup.TryGetValue(hId, out var hero)) continue;
                                        var kindMap = mem.ReadDictionaryIntInt(mem.ReadUInt64(hadPtr + off.HeroArtifactData_ArtifactIdByKind), 16);
                                        var eqIds = kindMap.Values.Where(v => v > 0).ToList();
                                        hero.EquippedGearCount = eqIds.Count;
                                        hero.EquippedArtifactIds = eqIds;
                                        foreach (int aid in eqIds)
                                        {
                                            if (artEntryById.TryGetValue(aid, out var ae)) ae.HeroId = hId;
                                        }
                                        if (eqIds.Count == 0 || artIndex.Count == 0) continue;

                                        double flatSpd = 0, flatAcc = 0, flatRes = 0, flatCr = 0, flatCd = 0;
                                        var setCounts = new Dictionary<int, int>();
                                        foreach (int aid in eqIds)
                                        {
                                            if (!artIndex.TryGetValue(aid, out var ai)) continue;
                                            flatSpd += ai.Spd;
                                            flatAcc += ai.Acc;
                                            flatRes += ai.Res;
                                            flatCr += ai.Cr;
                                            flatCd += ai.Cd;
                                            if (ai.SetKindId == 1002) hero.HasBloodshield = true;
                                            if (ai.SetKindId > 0) setCounts[ai.SetKindId] = setCounts.GetValueOrDefault(ai.SetKindId, 0) + 1;
                                        }

                                        // Apply standard Raid set bonuses (SPD %, ACC, RES, CR, CD) + human-readable set list
                                        double setSpdPct = 0;
                                        var setsOut = new List<string>();
                                        void CheckSet(int id, int req, string name, double spdPct = 0, double accAdd = 0, double resAdd = 0, double crAdd = 0, double cdAdd = 0)
                                        {
                                            int c = setCounts.GetValueOrDefault(id, 0);
                                            int mult = c / req;
                                            if (mult <= 0) return;
                                            setsOut.Add(mult > 1 ? $"{name} x{mult}" : name);
                                            setSpdPct += spdPct * mult;
                                            flatAcc += accAdd * mult;
                                            flatRes += resAdd * mult;
                                            flatCr += crAdd * mult;
                                            flatCd += cdAdd * mult;
                                        }
                                        CheckSet(4, 2, "Speed", spdPct: 0.12);
                                        CheckSet(34, 2, "Divine Speed", spdPct: 0.12);
                                        CheckSet(38, 2, "Perception", spdPct: 0.05, accAdd: 40);
                                        CheckSet(53, 2, "Impulse", spdPct: 0.12);
                                        CheckSet(57, 2, "Righteous", spdPct: 0.10, resAdd: 40);
                                        CheckSet(7, 2, "Accuracy", accAdd: 40);
                                        CheckSet(8, 2, "Resistance", resAdd: 40);
                                        CheckSet(5, 2, "Crit Rate", crAdd: 12);
                                        CheckSet(6, 2, "Crit Damage", cdAdd: 20);
                                        CheckSet(9, 4, "Lifesteal");
                                        CheckSet(15, 4, "Regeneration");
                                        CheckSet(17, 4, "Shield");
                                        CheckSet(18, 4, "Relentless");
                                        CheckSet(19, 4, "Savage");
                                        CheckSet(20, 4, "Destroy");
                                        CheckSet(21, 4, "Stun");
                                        CheckSet(27, 4, "Reflex");
                                        CheckSet(29, 2, "Cruel");
                                        CheckSet(30, 2, "Immortal");
                                        CheckSet(47, 4, "Protection", spdPct: 0.12, resAdd: 20);
                                        CheckSet(48, 4, "Stoneskin", resAdd: 40);
                                        CheckSet(50, 4, "Lethal", crAdd: 10);
                                        CheckSet(56, 4, "Merciless", spdPct: 0.05, cdAdd: 15);
                                        CheckSet(58, 4, "Supersonic", spdPct: 0.10, resAdd: 20);
                                        CheckSet(61, 4, "Feral", accAdd: 40, spdPct: 0.05);
                                        CheckSet(62, 2, "Pinpoint", accAdd: 20, spdPct: 0.10);
                                        if (hero.HasBloodshield) setsOut.Add("Bloodshield");

                                        hero.EquippedSets = setsOut;
                                        hero.EquippedSpeed = Math.Round(hero.BaseSpeed + flatSpd + hero.BaseSpeed * setSpdPct, 1);
                                        hero.EquippedAcc = (int)Math.Round(hero.EquippedAcc + flatAcc);
                                        hero.EquippedRes = (int)Math.Round(hero.EquippedRes + flatRes);
                                        hero.EquippedCritRate = (int)Math.Round(hero.EquippedCritRate + flatCr);
                                        hero.EquippedCritDmg = (int)Math.Round(hero.EquippedCritDmg + flatCd);
                                    }
                                }
                            }
                            catch { }
                        }
                        if (artEntryById.Count > 0)
                            snap.Artifacts = artEntryById.Values.ToList();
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
                                            int rAmt = (int)Math.Round(first.Value);
                                            string resLabel = first.Key switch
                                            {
                                                2 => $"{rAmt:N0} Silver",
                                                3 => $"{rAmt} Classic Arena Tokens",
                                                4 => $"{rAmt} Gems",
                                                5 => $"{rAmt} Tag Arena Gold Bars",
                                                6 => $"{rAmt} Tag Arena Tokens",
                                                7 => $"{rAmt} Live Arena Tokens",
                                                8 => $"{rAmt} Abyss Keys",
                                                300 => $"{rAmt} Clan Boss Key",
                                                700 => $"{rAmt} DT Gold Keys",
                                                701 => $"{rAmt} DT Silver Keys",
                                                800 => $"{rAmt} Clan Gold",
                                                1000 => $"{rAmt} Hydra Key",
                                                1050 => $"{rAmt} Chimera Key",
                                                1101 => $"{rAmt} Iron Twins Keys",
                                                1301 => $"{rAmt} Cursed City Keys",
                                                10000 => $"{rAmt} Distorted Energy",
                                                _ => $"Res #{first.Key} x{rAmt}"
                                            };
                                            entry.Kind = first.Key == 3 ? "arena_tokens" : "resource";
                                            entry.Label = resLabel;
                                            entry.Amount = rAmt;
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
        var openedQuestPoints = new Dictionary<int, int>();
        try
        {
            ulong qWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Quests);
            if (qWrapper >= 0x10000)
            {
                ulong qData = mem.ReadUInt64(qWrapper + off.QuestWrapper_QuestData);
                var qDefMap = mem.ReadDictionaryIntPointer(mem.ReadUInt64(qWrapper + off.QuestWrapper_Quests), 5000);

                void AccumulatePrize(ulong prizePtr, LiveQuestRewardInfo rw)
                {
                    if (prizePtr < 0x10000) return;
                    try
                    {
                        ulong resPtr = mem.ReadUInt64(prizePtr + off.UserPrize_Resources);
                        if (resPtr >= 0x10000)
                        {
                            var resMap = mem.ReadDictionaryIntDouble(mem.ReadUInt64(resPtr + off.Resources_RawValues), 64);
                            foreach (var (rId, rVal) in resMap)
                            {
                                int amt = (int)Math.Round(rVal);
                                if (amt <= 0) continue;
                                if (rId == 1) rw.Energy += amt;
                                else if (rId == 4) rw.Gems += amt;
                                else if (rId == 300) rw.CbKeys += amt;
                                else if (rId == 701) rw.DtSilverKeys += amt;
                                else if (rId is >= 501 and <= 516) rw.FwKeys += amt;
                            }
                        }
                        var bmMap = mem.ReadDictionaryIntInt(mem.ReadUInt64(prizePtr + off.UserPrize_BlackMarketItems), 64);
                        foreach (var (bId, bVal) in bmMap)
                        {
                            if (bVal <= 0) continue;
                            if (bId == 1) rw.EnergyRefills += bVal;
                            else if (bId == 2) rw.ArenaRefills += bVal;
                            else if (bId == 3) rw.TtaRefills += bVal;
                        }
                    }
                    catch { }
                }

                LiveQuestRewardInfo ReadQuestRewards(int qId, ulong statePtr)
                {
                    var rw = new LiveQuestRewardInfo();
                    // Prefer QuestState.Prize/Prizes (live rolled rewards), fall back to Quest definition Prize/Prizes
                    if (statePtr >= 0x10000)
                    {
                        if (off.QuestState_Prize > 0) AccumulatePrize(mem.ReadUInt64(statePtr + off.QuestState_Prize), rw);
                        if (off.QuestState_Prizes > 0)
                        {
                            foreach (ulong pPtr in mem.ReadListPointers(mem.ReadUInt64(statePtr + off.QuestState_Prizes), 10))
                                AccumulatePrize(pPtr, rw);
                        }
                    }
                    bool hasAny = rw.Energy > 0 || rw.EnergyRefills > 0 || rw.CbKeys > 0 || rw.FwKeys > 0 || rw.DtSilverKeys > 0 || rw.ArenaRefills > 0 || rw.TtaRefills > 0 || rw.Gems > 0;
                    if (!hasAny && qDefMap.TryGetValue(qId, out ulong qDefPtr) && qDefPtr >= 0x10000)
                    {
                        if (off.Quest_Prize > 0) AccumulatePrize(mem.ReadUInt64(qDefPtr + off.Quest_Prize), rw);
                        if (off.Quest_Prizes > 0)
                        {
                            foreach (ulong pPtr in mem.ReadListPointers(mem.ReadUInt64(qDefPtr + off.Quest_Prizes), 10))
                                AccumulatePrize(pPtr, rw);
                        }
                    }
                    if (rw.EnergyRefills > 0) rw.Labels.Add($"+{rw.EnergyRefills}x Energy Refill");
                    if (rw.Energy > 0) rw.Labels.Add($"+{rw.Energy} Energy");
                    if (rw.CbKeys > 0) rw.Labels.Add($"+{rw.CbKeys} CB Key");
                    if (rw.FwKeys > 0) rw.Labels.Add($"+{rw.FwKeys} FW Keys");
                    if (rw.DtSilverKeys > 0) rw.Labels.Add($"+{rw.DtSilverKeys} DT Silver Keys");
                    if (rw.ArenaRefills > 0) rw.Labels.Add($"+{rw.ArenaRefills} Arena Refill");
                    if (rw.TtaRefills > 0) rw.Labels.Add($"+{rw.TtaRefills} Tag Refill");
                    if (rw.Gems > 0) rw.Labels.Add($"+{rw.Gems} Gems");
                    return rw;
                }

                (int collected, int required) ReadQuestProgress(ulong statePtr)
                {
                    if (statePtr < 0x10000 || off.QuestState_Completions == 0) return (0, 0);
                    try
                    {
                        foreach (ulong compPtr in mem.ReadListPointers(mem.ReadUInt64(statePtr + off.QuestState_Completions), 8))
                        {
                            // QuestCompletion holds active subtype pointer at +0x18..+0xD0; every By* subtype has CountRequired@+0x10, CountCollected@+0x14
                            for (ulong slot = 0x18; slot <= 0xD0; slot += 8)
                            {
                                ulong subPtr = mem.ReadUInt64(compPtr + slot);
                                if (subPtr < 0x10000) continue;
                                int req = mem.ReadInt32(subPtr + 0x10);
                                int col = mem.ReadInt32(subPtr + 0x14);
                                if (req > 0 && req <= 100000000 && col >= 0 && col <= Math.Max(req * 10L, 100000000L))
                                    return (Math.Min(col, req), req);
                            }
                        }
                    }
                    catch { }
                    return (0, 0);
                }

                string CleanQuestText(string raw, int req)
                {
                    if (string.IsNullOrWhiteSpace(raw)) return "";
                    string s = raw.Trim();
                    if (req > 0)
                    {
                        s = System.Text.RegularExpressions.Regex.Replace(s, @"\{0(?::[^}]+)?\}\s*(?:of|/)\s*\{1(?::[^}]+)?\}", req.ToString(), System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                        s = System.Text.RegularExpressions.Regex.Replace(s, @"\{0(?::[^}]+)?\}", req.ToString());
                    }
                    // Strip remaining numbered placeholders AND Weekly/Monthly raw localization tokens like (type), (quantity)
                    s = System.Text.RegularExpressions.Regex.Replace(s, @"\s*(?:of|/)\s*\{\d+(?::[^}]+)?\}", "", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                    s = System.Text.RegularExpressions.Regex.Replace(s, @"\{\d+(?::[^}]+)?\}\s*", "");
                    s = System.Text.RegularExpressions.Regex.Replace(s, @"\((?:type|quantity|grade|level|rank|count|rarity|affinity|stage|boss)\)", "", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                    s = System.Text.RegularExpressions.Regex.Replace(s, @"\bto\s+(?:grade|level)\s*$", "", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                    s = System.Text.RegularExpressions.Regex.Replace(s, @"\s{2,}", " ").Trim();
                    return s;
                }

                static bool IsRawLocPlaceholder(string s) =>
                    string.IsNullOrWhiteSpace(s)
                    || System.Text.RegularExpressions.Regex.IsMatch(s.Trim(), @"^(?:\d+\s+quest\s+(?:description|name)|relic\s+\d+\s+name)$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

                (int catId, string name, string desc, string nameKey, string descKey) ReadQuestMeta(int qId, int req)
                {
                    if (!qDefMap.TryGetValue(qId, out ulong qDefPtr) || qDefPtr < 0x10000)
                        return (0, $"Quest #{qId}", "", "", "");
                    int cId = mem.ReadInt32(qDefPtr + off.Quest_CategoryId);
                    string nm = "", nmKey = "";
                    ulong nPtr = mem.ReadUInt64(qDefPtr + off.Quest_Name);
                    if (nPtr >= 0x10000)
                    {
                        nm = mem.ReadManagedString(mem.ReadUInt64(nPtr + off.SharedLTextKey_DefaultValue));
                        if (off.SharedLTextKey_Key > 0) nmKey = mem.ReadManagedString(mem.ReadUInt64(nPtr + off.SharedLTextKey_Key));
                    }
                    string ds = "", dsKey = "";
                    if (off.Quest_Description > 0)
                    {
                        ulong dPtr = mem.ReadUInt64(qDefPtr + off.Quest_Description);
                        if (dPtr >= 0x10000)
                        {
                            ds = mem.ReadManagedString(mem.ReadUInt64(dPtr + off.SharedLTextKey_DefaultValue));
                            if (off.SharedLTextKey_Key > 0) dsKey = mem.ReadManagedString(mem.ReadUInt64(dPtr + off.SharedLTextKey_Key));
                        }
                    }
                    string cleanNm = IsRawLocPlaceholder(nm) ? "" : CleanQuestText(nm, req);
                    string cleanDs = IsRawLocPlaceholder(ds) ? "" : CleanQuestText(ds, req);
                    string label = !string.IsNullOrWhiteSpace(cleanNm) ? cleanNm : (!string.IsNullOrWhiteSpace(cleanDs) ? cleanDs : $"Quest #{qId}");
                    return (cId, label, cleanDs, nmKey, dsKey);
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
                                        ulong innerQs = 0;
                                        if (off.UserPeriodicQuestStateData_QuestState > 0)
                                        {
                                            innerQs = mem.ReadUInt64(pStatePtr + off.UserPeriodicQuestStateData_QuestState);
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

                                        var (col, req) = ReadQuestProgress(innerQs);
                                        var (catId, qName, qDesc, _, _) = ReadQuestMeta(qId, req);
                                        var qRewards = ReadQuestRewards(qId, innerQs);
                                        seenPeriodicIds.Add(qId);
                                        snap.Quests.Add(new LiveQuestEntry
                                        {
                                            QuestId = qId,
                                            CategoryId = catId > 0 ? catId : 3,
                                            Group = grpName,
                                            Name = qName,
                                            Description = qDesc,
                                            CountCollected = col,
                                            CountRequired = req,
                                            Completed = completed,
                                            ReadyToClaim = readyToClaim,
                                            Claimed = claimed,
                                            Rewards = qRewards,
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
                        var (col, req) = ReadQuestProgress(stPtr);
                        if (col > 0 || req > 0) openedQuestPoints[qId] = col;
                        var (catId, qName, qDesc, qNameKey, qDescKey) = ReadQuestMeta(qId, req);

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
                                CountCollected = col,
                                CountRequired = req,
                                Completed = completed,
                                ReadyToClaim = completed && !prizeGiven,
                                Claimed = completed && prizeGiven,
                                Rewards = ReadQuestRewards(qId, stPtr),
                            });
                        }
                        else if (catId == 7) // Progress Missions (Arbiter / Ramantu / Marius)
                        {
                            bool completed = stateId >= 30;
                            if (!prizeGiven && !string.IsNullOrWhiteSpace(qName))
                            {
                                snap.ActiveMissions.Add(new LiveMissionEntry
                                {
                                    QuestId = qId,
                                    Name = qName,
                                    Description = qDesc,
                                    Collected = col,
                                    Required = req,
                                    Completed = completed,
                                    ReadyToClaim = completed && !prizeGiven,
                                });
                            }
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
                                CountCollected = col,
                                CountRequired = req,
                                Completed = completed,
                                ReadyToClaim = completed && !prizeGiven,
                                Claimed = completed && prizeGiven,
                                Rewards = ReadQuestRewards(qId, stPtr),
                            });
                        }
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Quests: {ex.Message}"); }

        // 8. Live Global Events JSON & CvC Personal Rewards Detection
        try
        {
            bool? InspectQuestCvcPr(ulong questPtr)
            {
                if (questPtr < 0x10000 || off.Quest_CvcTournamentInfo == 0 || off.GlobalEventCvcTournamentInfo_PersonalRewardsByLeague == 0)
                    return null;
                ulong cvcInfoPtr = mem.ReadUInt64(questPtr + off.Quest_CvcTournamentInfo);
                if (cvcInfoPtr < 0x10000) return null;
                ulong prListPtr = mem.ReadUInt64(cvcInfoPtr + off.GlobalEventCvcTournamentInfo_PersonalRewardsByLeague);
                if (prListPtr < 0x10000) return false;
                return mem.ReadListPointers(prListPtr, 16).Count > 0;
            }

            if (off.UserWrapper_CvcTournament > 0)
            {
                ulong cvcWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_CvcTournament);
                if (cvcWrapper >= 0x10000)
                {
                    if (off.CvcTournamentWrapper_CvcData > 0 && off.UserCvcData_QuestActive > 0)
                    {
                        ulong cvcData = mem.ReadUInt64(cvcWrapper + off.CvcTournamentWrapper_CvcData);
                        if (cvcData >= 0x10000)
                            snap.LiveCvcActive = mem.ReadBool(cvcData + off.UserCvcData_QuestActive);
                    }
                    if (off.CvcTournamentWrapper_CachedQuest > 0)
                    {
                        ulong cachedQuest = mem.ReadUInt64(cvcWrapper + off.CvcTournamentWrapper_CachedQuest);
                        var isPr = InspectQuestCvcPr(cachedQuest);
                        if (isPr.HasValue)
                            snap.LiveCvcIsPr = isPr.Value;
                        if (cachedQuest >= 0x10000 && off.Quest_Id > 0)
                        {
                            int cvcQId = mem.ReadInt32(cachedQuest + off.Quest_Id);
                            if (cvcQId > 0 && openedQuestPoints.TryGetValue(cvcQId, out int cvcPts))
                                snap.LiveCvcPoints = cvcPts;
                        }
                    }
                }
            }

            ulong geWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_GlobalEvents);
            if (geWrapper >= 0x10000)
            {
                string rawJson = mem.ReadManagedString(mem.ReadUInt64(geWrapper + off.GlobalEventsWrapper_DataJson));
                if (!string.IsNullOrWhiteSpace(rawJson))
                    snap.GlobalEventsDataJson = rawJson;

                if (off.GlobalEventsWrapper_EventsData > 0
                    && off.GlobalEventsData_Events > 0
                    && off.GlobalEvent_QuestData > 0
                    && off.GlobalEventQuestData_Quest > 0)
                {
                    ulong eventsData = mem.ReadUInt64(geWrapper + off.GlobalEventsWrapper_EventsData);
                    if (eventsData >= 0x10000)
                    {
                        DateTime? ReadNullableDate(ulong addr)
                        {
                            if (addr < 0x10000 || !mem.ReadBool(addr)) return null;
                            long raw = mem.ReadInt64(addr + 8);
                            long ticks = raw & 0x3FFFFFFFFFFFFFFFL;
                            if (ticks <= 0 || ticks > DateTime.MaxValue.Ticks) return null;
                            try { return new DateTime(ticks, DateTimeKind.Utc); } catch { return null; }
                        }

                        static string TournamentKindName(int kindId) => kindId switch
                        {
                            1 => "Clan Boss Tournament",
                            2 => "Ice Golem Tournament",
                            3 => "Minotaur Mastery Tournament",
                            4 => "Gear Enhancement Tournament",
                            5 => "Champion Training Tournament",
                            6 => "Champion Chase Tournament",
                            7 => "Fire Knight Tournament",
                            8 => "Dragon Tournament",
                            9 => "Spider Tournament",
                            10 => "Classic Arena Takedown",
                            11 => "Arena Win Streak Tournament",
                            12 => "Campaign Tournament",
                            13 => "Tag Team Arena Tournament",
                            14 => "Soul Chase Tournament",
                            15 => "Dragon Turn Attack",
                            16 => "Spider Turn Attack",
                            17 => "Ice Golem Turn Attack",
                            18 => "Fire Knight Turn Attack",
                            19 => "Sand Devil Turn Attack",
                            20 => "Event Dungeon Tournament",
                            21 => "Gear Ascension Tournament",
                            _ => ""
                        };
                        static string TournamentKindCat(int kindId) => kindId switch
                        {
                            2 or 7 or 8 or 9 or 15 or 16 or 17 or 18 => "DT_TOURNEY",
                            4 => "GEAR_ENHANCE",
                            5 => "CHAMP_TRAIN",
                            6 => "CHAMP_CHASE",
                            10 or 11 or 13 => "ARENA_TOURNEY",
                            14 => "SOUL_EVENT",
                            19 or 21 => "ASCENSION_TOURNEY",
                            _ => ""
                        };

                        var evPtrs = mem.ReadListPointers(mem.ReadUInt64(eventsData + off.GlobalEventsData_Events), 256);
                        foreach (ulong evPtr in evPtrs)
                        {
                            ulong qDataPtr = mem.ReadUInt64(evPtr + off.GlobalEvent_QuestData);
                            ulong qPtr = qDataPtr >= 0x10000 ? mem.ReadUInt64(qDataPtr + off.GlobalEventQuestData_Quest) : 0;

                            bool? isPr = qPtr >= 0x10000 ? InspectQuestCvcPr(qPtr) : null;
                            if (isPr.HasValue)
                            {
                                if (!snap.LiveCvcIsPr.HasValue) snap.LiveCvcIsPr = isPr.Value;
                                if (!snap.LiveCvcPoints.HasValue && off.Quest_Id > 0)
                                {
                                    int cvcQId = mem.ReadInt32(qPtr + off.Quest_Id);
                                    if (cvcQId > 0 && openedQuestPoints.TryGetValue(cvcQId, out int pts))
                                        snap.LiveCvcPoints = pts;
                                }
                            }

                            int tourneyKindId = 0;
                            if (qPtr >= 0x10000 && off.Quest_GlobalEventInfo > 0 && off.GlobalEventQuestInfo_TournamentKindId > 0)
                            {
                                ulong geInfo = mem.ReadUInt64(qPtr + off.Quest_GlobalEventInfo);
                                if (geInfo >= 0x10000 && mem.ReadBool(geInfo + off.GlobalEventQuestInfo_TournamentKindId))
                                    tourneyKindId = mem.ReadInt32(geInfo + off.GlobalEventQuestInfo_TournamentKindId + 4);
                            }

                            // Read event name (Quest.Name -> Quest.Description -> InterfaceSettingsJson -> TournamentKindId fallback)
                            string evName = "";
                            if (qPtr >= 0x10000)
                            {
                                ulong nameLt = mem.ReadUInt64(qPtr + off.Quest_Name);
                                if (nameLt >= 0x10000)
                                    evName = mem.ReadManagedString(mem.ReadUInt64(nameLt + off.SharedLTextKey_DefaultValue)).Trim();
                                if (string.IsNullOrWhiteSpace(evName) && off.Quest_Description > 0)
                                {
                                    ulong descLt = mem.ReadUInt64(qPtr + off.Quest_Description);
                                    if (descLt >= 0x10000)
                                        evName = mem.ReadManagedString(mem.ReadUInt64(descLt + off.SharedLTextKey_DefaultValue)).Trim();
                                }
                            }
                            if (string.IsNullOrWhiteSpace(evName) && off.GlobalEvent_InterfaceSettingsJson > 0)
                            {
                                string cfgJson = mem.ReadManagedString(mem.ReadUInt64(evPtr + off.GlobalEvent_InterfaceSettingsJson));
                                if (!string.IsNullOrWhiteSpace(cfgJson) && cfgJson.TrimStart().StartsWith("{"))
                                {
                                    try
                                    {
                                        var obj = Newtonsoft.Json.Linq.JObject.Parse(cfgJson);
                                        evName = (obj.Value<string>("Title") ?? obj.Value<string>("Name") ?? obj.Value<string>("Header") ?? "").Trim();
                                    }
                                    catch { }
                                }
                            }
                            if (string.IsNullOrWhiteSpace(evName) && tourneyKindId > 0)
                                evName = TournamentKindName(tourneyKindId);

                            DateTime? stUtc = null, enUtc = null;
                            if (off.GlobalEvent_DateCondition > 0)
                            {
                                ulong dcPtr = mem.ReadUInt64(evPtr + off.GlobalEvent_DateCondition);
                                if (dcPtr >= 0x10000)
                                {
                                    if (off.GlobalRatingDateCondition_Start > 0) stUtc = ReadNullableDate(dcPtr + off.GlobalRatingDateCondition_Start);
                                    if (off.GlobalRatingDateCondition_End > 0) enUtc = ReadNullableDate(dcPtr + off.GlobalRatingDateCondition_End);
                                }
                            }
                            if (!string.IsNullOrWhiteSpace(evName) && enUtc.HasValue && enUtc.Value > DateTime.UtcNow.AddHours(-1))
                            {
                                stUtc ??= DateTime.UtcNow.AddHours(-1);
                                // Resolve raw champion IDs inside event titles ONLY when explicitly followed by Soul/Frag/Hero/Champ (NEVER replace years like 2026!)
                                evName = System.Text.RegularExpressions.Regex.Replace(evName, @"(?<!-)\b(\d{4,6})\b(?=\s+(?:Soul|Frag|Hero|Champ)\b)", m =>
                                {
                                    if (int.TryParse(m.Groups[1].Value, out int hid) && !(hid >= 2000 && hid <= 2099))
                                    {
                                        ulong htPtr = 0;
                                        if (!staticHeroTypes.TryGetValue(hid, out htPtr))
                                            staticHeroTypes.TryGetValue((hid / 10) * 10, out htPtr);
                                        if (htPtr >= 0x10000)
                                        {
                                            ulong ltp = mem.ReadUInt64(htPtr + off.HeroType_Name);
                                            if (ltp >= 0x10000)
                                            {
                                                string hnm = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_DefaultValue)).Trim();
                                                if (!string.IsNullOrWhiteSpace(hnm)) return hnm;
                                            }
                                        }
                                    }
                                    return m.Value;
                                }, System.Text.RegularExpressions.RegexOptions.IgnoreCase);

                                string low = evName.ToLowerInvariant();
                                bool isDungeonName = low.Contains("dragon") || low.Contains("spider") || low.Contains("fire knight") || low.Contains("ice golem");
                                bool isTaDungeon = System.Text.RegularExpressions.Regex.IsMatch(low, @"\bta\s+(?:dragon|spider|fire knight|ice golem)\b");
                                string enumCat = tourneyKindId > 0 ? TournamentKindCat(tourneyKindId) : "";
                                string cat = isPr.HasValue ? (isPr.Value ? "CVC_PR" : "CVC_NONPR")
                                    : !string.IsNullOrEmpty(enumCat) ? enumCat
                                    : (low.Contains("get artifacts") || low.Contains("dungeon divers") || low.Contains("gear hunters")) ? "GEAR_HUNTERS"
                                    : (low.Contains("upgrade artifacts") || low.Contains("gear enhancement") || low.Contains("artifact enhancement")) ? "GEAR_ENHANCE"
                                    : (isTaDungeon || (isDungeonName && (low.Contains("tournament") || low.Contains("turn attack") || low.Contains("attack")))) ? "DT_TOURNEY"
                                    : (low.Contains("sand devil") || low.Contains("phantom shogun") || low.Contains("shogun") || low.Contains("gear ascension")) ? "ASCENSION_TOURNEY"
                                    : (low.Contains("champion training") || low.Contains("hero training")) ? "CHAMP_TRAIN"
                                    : (low.Contains("summon rush")) ? "SUMMON_RUSH"
                                    : (low.Contains("champion chase")) ? "CHAMP_CHASE"
                                    : (low.Contains("soul chase") || low.Contains("soul rush") || low.Contains("soulstone") || low.Contains("soul")) ? "SOUL_EVENT"
                                    : (low.Contains("arena")) ? "ARENA_TOURNEY"
                                    : (low.Contains("deck of fate") || low.Contains("hero's path") || low.Contains("titan")) ? "SPECIAL_EVENT"
                                    : "EVENT";

                                string displayName = evName;
                                if (low.StartsWith("get artifacts")) displayName = $"Gear Hunters Event ({evName})";
                                else if (low.StartsWith("upgrade artifacts")) displayName = $"Gear Enhancement Event ({evName})";
                                else if (isTaDungeon && !low.Contains("turn attack")) displayName = $"Turn Attack — {evName}";

                                snap.LiveGlobalEvents.Add(new LiveGlobalEventEntry
                                {
                                    Name = displayName,
                                    Category = cat,
                                    StartUtc = stUtc,
                                    EndUtc = enUtc,
                                });
                            }
                        }
                    }
                }
            }
        }
        catch { }

        // 9. Doom Tower Progress (raw indicator + current-cycle BattleResultsByStageId)
        var dtCycleWonStageIds = new HashSet<int>();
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
                        if (off.UserDoomTowerData_BattleResultsByStageId > 0)
                        {
                            var dtResMap = mem.ReadDictionaryIntPointer(
                                mem.ReadUInt64(dtData + off.UserDoomTowerData_BattleResultsByStageId), 512);
                            foreach (var (stId, resDictPtr) in dtResMap)
                            {
                                var counts = mem.ReadDictionaryIntInt(resDictPtr, 8);
                                // BattleResultType.Victory == 1
                                if (counts.GetValueOrDefault(1, 0) > 0)
                                    dtCycleWonStageIds.Add(stId);
                            }
                        }
                    }
                }
            }
        }
        catch { }

        // 10. Live Clan Bosses (Demon Lord NM/UNM, Hydra, Chimera damage, affinity, downed status & PB)
        try
        {
            if (off.UserWrapper_Alliance > 0 && off.AllianceWrapper_Alliance > 0)
            {
                ulong allianceWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Alliance);
                if (allianceWrapper >= 0x10000)
                {
                    var clan = new LiveClanProgressData();
                    var dlBest = new Dictionary<int, long>();
                    var hyBest = new Dictionary<int, long>();
                    var chBest = new Dictionary<int, long>();

                    ulong userAllPtr = off.AllianceWrapper_UserAllianceData > 0
                        ? mem.ReadUInt64(allianceWrapper + off.AllianceWrapper_UserAllianceData)
                        : 0;
                    if (userAllPtr >= 0x10000)
                    {
                        if (off.UserAllianceData_MaxSingleDamageByBossId > 0)
                            dlBest = mem.ReadDictionaryIntLong(mem.ReadUInt64(userAllPtr + off.UserAllianceData_MaxSingleDamageByBossId), 16);

                        if (off.UserAllianceData_RewardInfo > 0 && off.UserAllianceBossRewardInfo_RewardsByBossId > 0)
                        {
                            ulong rwInfoPtr = mem.ReadUInt64(userAllPtr + off.UserAllianceData_RewardInfo);
                            if (rwInfoPtr >= 0x10000)
                            {
                                var rwByBoss = mem.ReadDictionaryIntPointer(mem.ReadUInt64(rwInfoPtr + off.UserAllianceBossRewardInfo_RewardsByBossId), 16);
                                int unclaimed = 0;
                                foreach (var (_, listPtr) in rwByBoss)
                                    unclaimed += mem.ReadListPointers(listPtr, 16).Count;
                                clan.UnclaimedDemonLordChests = unclaimed;
                            }
                        }

                        if (off.UserAllianceData_HydraData > 0 && off.UserAllianceHydraData_MaxSingleDamage > 0)
                        {
                            ulong uHy = mem.ReadUInt64(userAllPtr + off.UserAllianceData_HydraData);
                            if (uHy >= 0x10000)
                                hyBest = mem.ReadDictionaryIntLong(mem.ReadUInt64(uHy + off.UserAllianceHydraData_MaxSingleDamage), 16);
                        }

                        if (off.UserAllianceData_ChimeraData > 0 && off.UserAllianceChimeraData_MaxSingleDamage > 0)
                        {
                            ulong uCh = mem.ReadUInt64(userAllPtr + off.UserAllianceData_ChimeraData);
                            if (uCh >= 0x10000)
                                chBest = mem.ReadDictionaryIntLong(mem.ReadUInt64(uCh + off.UserAllianceChimeraData_MaxSingleDamage), 16);
                        }
                    }

                    ulong alliancePtr = mem.ReadUInt64(allianceWrapper + off.AllianceWrapper_Alliance);
                    if (alliancePtr >= 0x10000)
                    {
                        if (off.Alliance_Name > 0)
                            clan.ClanName = mem.ReadManagedString(mem.ReadUInt64(alliancePtr + off.Alliance_Name));

                        ulong gameDataPtr = off.Alliance_GameData > 0 ? mem.ReadUInt64(alliancePtr + off.Alliance_GameData) : 0;
                        if (gameDataPtr >= 0x10000)
                        {
                            string ElemName(int e) => e switch { 1 => "Magic", 2 => "Force", 3 => "Spirit", 4 => "Void", _ => "Void" };
                            bool TryFindUserEntry(Dictionary<long, ulong> dict, out ulong ptr)
                            {
                                if (snap.UserId > 0 && dict.TryGetValue(snap.UserId, out ptr)) return true;
                                if (snap.PlariumGlobalId > 0 && dict.TryGetValue(snap.PlariumGlobalId, out ptr)) return true;
                                ptr = 0;
                                return false;
                            }

                            // 10a. Demon Lord (Easy=0..UNM=5)
                            if (off.AllianceGameData_BossData > 0 && off.AllianceBossData_Bosses > 0)
                            {
                                ulong bossDataPtr = mem.ReadUInt64(gameDataPtr + off.AllianceGameData_BossData);
                                if (bossDataPtr >= 0x10000)
                                {
                                    foreach (ulong bPtr in mem.ReadListPointers(mem.ReadUInt64(bossDataPtr + off.AllianceBossData_Bosses), 12))
                                    {
                                        int bId = mem.ReadInt32(bPtr + off.AllianceBoss_Id);
                                        int hpLeft = mem.ReadInt32(bPtr + off.AllianceBoss_HealthLeft);
                                        int elemId = off.AllianceBoss_Element > 0 ? mem.ReadInt32(bPtr + off.AllianceBoss_Element) : 4;
                                        long dmg = 0;
                                        int keys = 0;
                                        if (off.AllianceBoss_AttackInfoByUserId > 0)
                                        {
                                            var atkMap = mem.ReadDictionaryLongPointer(mem.ReadUInt64(bPtr + off.AllianceBoss_AttackInfoByUserId), 64);
                                            if (TryFindUserEntry(atkMap, out ulong infoPtr))
                                            {
                                                dmg = mem.ReadInt64(infoPtr + off.AllianceAttackShortInfo_GivenDamage);
                                                keys = mem.ReadInt32(infoPtr + off.AllianceAttackShortInfo_SpentKeys);
                                            }
                                        }
                                        string dName = bId switch { 0 => "Easy", 1 => "Normal", 2 => "Hard", 3 => "Brutal", 4 => "Nightmare", 5 => "Ultra-Nightmare", _ => $"Boss#{bId}" };
                                        clan.DemonLord.Add(new LiveBossTierProgress
                                        {
                                            DifficultyId = bId,
                                            DifficultyName = dName,
                                            DamageDealt = dmg,
                                            KeysSpent = keys,
                                            HealthLeft = hpLeft,
                                            BossDowned = hpLeft <= 0,
                                            Affinity = ElemName(elemId),
                                            BestSingleKeyDamage = dlBest.GetValueOrDefault(bId, 0),
                                        });
                                    }
                                }
                            }

                            // 10b. Hydra (Normal=0..Nightmare=3)
                            if (off.AllianceGameData_HydraData > 0 && off.AllianceHydraData_Hydras > 0)
                            {
                                ulong hyDataPtr = mem.ReadUInt64(gameDataPtr + off.AllianceGameData_HydraData);
                                if (hyDataPtr >= 0x10000)
                                {
                                    foreach (ulong hPtr in mem.ReadListPointers(mem.ReadUInt64(hyDataPtr + off.AllianceHydraData_Hydras), 8))
                                    {
                                        int diff = mem.ReadInt32(hPtr + off.AllianceHydra_Difficulty);
                                        long hpLeft = mem.ReadInt64(hPtr + off.AllianceHydra_HealthLeft);
                                        long totalDmg = 0;
                                        int keys = 0;
                                        if (off.AllianceHydra_AttackInfoByUserId > 0)
                                        {
                                            var atkMap = mem.ReadDictionaryLongPointer(mem.ReadUInt64(hPtr + off.AllianceHydra_AttackInfoByUserId), 64);
                                            if (TryFindUserEntry(atkMap, out ulong listPtr))
                                            {
                                                foreach (ulong infoPtr in mem.ReadListPointers(listPtr, 10))
                                                {
                                                    totalDmg += mem.ReadInt64(infoPtr + off.AllianceAttackShortInfo_GivenDamage);
                                                    int sk = mem.ReadInt32(infoPtr + off.AllianceAttackShortInfo_SpentKeys);
                                                    keys += sk > 0 ? sk : 1;
                                                }
                                            }
                                        }
                                        string dName = diff switch { 0 => "Normal", 1 => "Hard", 2 => "Brutal", 3 => "Nightmare", _ => $"Hydra#{diff}" };
                                        clan.Hydra.Add(new LiveBossTierProgress
                                        {
                                            DifficultyId = diff,
                                            DifficultyName = dName,
                                            DamageDealt = totalDmg,
                                            KeysSpent = keys,
                                            HealthLeft = hpLeft,
                                            BossDowned = hpLeft <= 0,
                                            BestSingleKeyDamage = hyBest.GetValueOrDefault(diff, 0),
                                        });
                                    }
                                }
                            }

                            // 10c. Chimera (Easy=1..UNM=6)
                            if (off.AllianceGameData_ChimeraData > 0 && off.AllianceChimeraData_Chimeras > 0)
                            {
                                ulong chDataPtr = mem.ReadUInt64(gameDataPtr + off.AllianceGameData_ChimeraData);
                                if (chDataPtr >= 0x10000)
                                {
                                    foreach (ulong cPtr in mem.ReadListPointers(mem.ReadUInt64(chDataPtr + off.AllianceChimeraData_Chimeras), 12))
                                    {
                                        int diff = mem.ReadInt32(cPtr + off.AllianceChimera_Difficulty);
                                        long hpLeft = mem.ReadInt64(cPtr + off.AllianceChimera_HealthLeft);
                                        long totalDmg = 0;
                                        int keys = 0;
                                        if (off.AllianceChimera_AttackInfoByUserId > 0)
                                        {
                                            var atkMap = mem.ReadDictionaryLongPointer(mem.ReadUInt64(cPtr + off.AllianceChimera_AttackInfoByUserId), 64);
                                            if (TryFindUserEntry(atkMap, out ulong listPtr))
                                            {
                                                foreach (ulong infoPtr in mem.ReadListPointers(listPtr, 10))
                                                {
                                                    totalDmg += mem.ReadInt64(infoPtr + off.AllianceAttackShortInfo_GivenDamage);
                                                    int sk = mem.ReadInt32(infoPtr + off.AllianceAttackShortInfo_SpentKeys);
                                                    keys += sk > 0 ? sk : 1;
                                                }
                                            }
                                        }
                                        string dName = diff switch { 1 => "Easy", 2 => "Normal", 3 => "Hard", 4 => "Brutal", 5 => "Nightmare", 6 => "Ultra-Nightmare", _ => $"Chimera#{diff}" };
                                        clan.Chimera.Add(new LiveBossTierProgress
                                        {
                                            DifficultyId = diff,
                                            DifficultyName = dName,
                                            DamageDealt = totalDmg,
                                            KeysSpent = keys,
                                            HealthLeft = hpLeft,
                                            BossDowned = hpLeft <= 0,
                                            BestSingleKeyDamage = chBest.GetValueOrDefault(diff, 0),
                                        });
                                    }
                                }
                            }
                        }
                    }

                    if (clan.DemonLord.Count > 0 || clan.Hydra.Count > 0 || clan.Chimera.Count > 0 || !string.IsNullOrEmpty(clan.ClanName))
                        snap.ClanProgress = clan;
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"ClanBoss: {ex.Message}"); }

        // 11. Live Dungeon, Iron Twins, Sand Devil, Shogun, Minotaur, Doom Tower & Faction Wars Stage Progress
        try
        {
            if (off.AppModel_StaticDataManager > 0 && off.StaticDataManager_StaticData > 0
                && off.StaticData_StageData > 0 && off.StaticStageData_RegionsById > 0
                && off.Region_StageIdsByDifficulty > 0 && off.UserWrapper_Stages > 0
                && off.StageWrapper_StageData > 0 && off.UserStageData_BattleResultsByStageId > 0)
            {
                ulong sdMgr = mem.ReadUInt64(appModelInstance + off.AppModel_StaticDataManager);
                ulong staticData = sdMgr >= 0x10000 ? mem.ReadUInt64(sdMgr + off.StaticDataManager_StaticData) : 0;
                ulong staticStageData = staticData >= 0x10000 ? mem.ReadUInt64(staticData + off.StaticData_StageData) : 0;
                ulong stagesWrapper = mem.ReadUInt64(userWrapper + off.UserWrapper_Stages);
                ulong userStageData = stagesWrapper >= 0x10000 ? mem.ReadUInt64(stagesWrapper + off.StageWrapper_StageData) : 0;

                if (staticStageData >= 0x10000 && userStageData >= 0x10000)
                {
                    var battleResults = mem.ReadDictionaryIntPointer(
                        mem.ReadUInt64(userStageData + off.UserStageData_BattleResultsByStageId), 8000);
                    var regionsById = mem.ReadDictionaryIntPointer(
                        mem.ReadUInt64(staticStageData + off.StaticStageData_RegionsById), 200);

                    if (battleResults.Count > 0 && regionsById.Count > 0)
                    {
                        var sp = new LiveStageProgressData { Synced = true };

                        int ReadNullableSec(ulong statsPtr)
                        {
                            if (off.StageStats_BestTimeInSeconds == 0) return 0;
                            if (!mem.ReadBool(statsPtr + off.StageStats_BestTimeInSeconds)) return 0;
                            int sec = mem.ReadInt32(statsPtr + off.StageStats_BestTimeInSeconds + 4);
                            return sec > 0 && sec < 86400 ? sec : 0;
                        }

                        foreach (var (regionId, regionPtr) in regionsById)
                        {
                            bool isCoreDungeon = regionId is 206 or 207 or 208 or 209 or 210 or 216 or 217;
                            bool isIronTwins = regionId is >= 211 and <= 215;
                            bool isFactionWars = regionId is >= 501 and <= 517;
                            if (!isCoreDungeon && !isIronTwins && !isFactionWars) continue;

                            var byDiff = mem.ReadDictionaryIntPointer(
                                mem.ReadUInt64(regionPtr + off.Region_StageIdsByDifficulty), 16);
                            foreach (var (diffId, stageListPtr) in byDiff)
                            {
                                bool isHard = diffId == 2;
                                bool isNormal = diffId == 1 || diffId == 9;
                                if (!isNormal && !isHard) continue;

                                var stageIds = mem.ReadListInts(stageListPtr, 200);
                                for (int idx = 0; idx < stageIds.Count; idx++)
                                {
                                    if (!battleResults.TryGetValue(stageIds[idx], out ulong statsPtr)) continue;
                                    if (!mem.ReadBool(statsPtr + off.StageStats_Passed)) continue;

                                    int stageNum = idx + 1;
                                    if (regionId == 206) // DragonsLair
                                    {
                                        if (isHard) sp.DragonHardMax = Math.Max(sp.DragonHardMax, stageNum);
                                        else { sp.DragonNormalMax = Math.Max(sp.DragonNormalMax, stageNum); if (stageNum == 20) sp.Dragon20BestSec = ReadNullableSec(statsPtr); }
                                    }
                                    else if (regionId == 207) // IceGolemCave
                                    {
                                        if (isHard) sp.IceGolemHardMax = Math.Max(sp.IceGolemHardMax, stageNum);
                                        else { sp.IceGolemNormalMax = Math.Max(sp.IceGolemNormalMax, stageNum); if (stageNum == 20) sp.IceGolem20BestSec = ReadNullableSec(statsPtr); }
                                    }
                                    else if (regionId == 208) // FireGolemCave (Fire Knight)
                                    {
                                        if (isHard) sp.FireKnightHardMax = Math.Max(sp.FireKnightHardMax, stageNum);
                                        else { sp.FireKnightNormalMax = Math.Max(sp.FireKnightNormalMax, stageNum); if (stageNum == 20) sp.FireKnight20BestSec = ReadNullableSec(statsPtr); }
                                    }
                                    else if (regionId == 209) // SpiderCave
                                    {
                                        if (isHard) sp.SpiderHardMax = Math.Max(sp.SpiderHardMax, stageNum);
                                        else { sp.SpiderNormalMax = Math.Max(sp.SpiderNormalMax, stageNum); if (stageNum == 20) sp.Spider20BestSec = ReadNullableSec(statsPtr); }
                                    }
                                    else if (regionId == 210) // MinotaurCave
                                    {
                                        sp.MinotaurMax = Math.Max(sp.MinotaurMax, stageNum);
                                    }
                                    else if (isIronTwins)
                                    {
                                        sp.IronTwinsMax = Math.Max(sp.IronTwinsMax, stageNum);
                                    }
                                    else if (regionId == 216) // ArtifactAscendDungeon (Sand Devil)
                                    {
                                        sp.SandDevilMax = Math.Max(sp.SandDevilMax, stageNum);
                                    }
                                    else if (regionId == 217) // AccessoryAscendDungeon (Phantom Shogun)
                                    {
                                        sp.PhantomShogunMax = Math.Max(sp.PhantomShogunMax, stageNum);
                                    }
                                    else if (isFactionWars && isNormal && off.StageStats_Stars > 0)
                                    {
                                        int stars = mem.ReadInt32(statsPtr + off.StageStats_Stars);
                                        if (stars > 0 && stars <= 3) sp.FactionWarsStars += stars;
                                    }
                                }
                            }
                        }

                        // Build Doom Tower rotation/floor/Secret Room map across Regions 701..703
                        var dtStagesByRot = new Dictionary<int, List<(int StageId, int DiffId, bool IsSecret, int Num)>>();
                        var dtStageLookup = new Dictionary<int, (int Rot, int DiffId, bool IsSecret, int Num)>();
                        if (off.Region_StagesByDifficulty > 0 && off.Stage_Id > 0)
                        {
                            for (int rotIdx = 1; rotIdx <= 3; rotIdx++)
                            {
                                int dtRegId = 700 + rotIdx;
                                if (!regionsById.TryGetValue(dtRegId, out ulong dtRegPtr)) continue;
                                var list = new List<(int, int, bool, int)>();
                                var stByDiff = mem.ReadDictionaryIntPointer(
                                    mem.ReadUInt64(dtRegPtr + off.Region_StagesByDifficulty), 16);
                                foreach (var (dId, sListPtr) in stByDiff)
                                {
                                    if (dId != 1 && dId != 2) continue;
                                    int floorSeq = 0, srSeq = 0;
                                    foreach (ulong sPtr in mem.ReadListPointers(sListPtr, 200))
                                    {
                                        int sid = mem.ReadInt32(sPtr + off.Stage_Id);
                                        if (sid <= 0) continue;
                                        bool isSec = off.Stage_SecretChamber > 0 && mem.ReadUInt64(sPtr + off.Stage_SecretChamber) >= 0x10000;
                                        int num = 0;
                                        if (off.Stage_Number > 0 && mem.ReadBool(sPtr + off.Stage_Number))
                                            num = mem.ReadInt32(sPtr + off.Stage_Number + 4);
                                        if (isSec)
                                        {
                                            srSeq++;
                                            int srNum = (num >= 1 && num <= 12) ? num : srSeq;
                                            list.Add((sid, dId, true, srNum));
                                            dtStageLookup[sid] = (rotIdx, dId, true, srNum);
                                        }
                                        else
                                        {
                                            floorSeq++;
                                            int flNum = (num >= 1 && num <= 120) ? num : floorSeq;
                                            list.Add((sid, dId, false, flNum));
                                            dtStageLookup[sid] = (rotIdx, dId, false, flNum);
                                        }
                                    }
                                }
                                if (list.Count > 0) dtStagesByRot[rotIdx] = list;
                            }
                        }

                        // Identify active Doom Tower rotation from StageIndicator or current-cycle wins
                        int activeDtRot = 0;
                        foreach (var (_, indStageId) in snap.DoomTowerStageIndicator)
                        {
                            if (dtStageLookup.TryGetValue(indStageId, out var info))
                            {
                                activeDtRot = info.Rot;
                                break;
                            }
                        }
                        if (activeDtRot == 0 && dtCycleWonStageIds.Count > 0)
                        {
                            var rotHits = new Dictionary<int, int>();
                            foreach (int sid in dtCycleWonStageIds)
                            {
                                if (dtStageLookup.TryGetValue(sid, out var info))
                                    rotHits[info.Rot] = rotHits.GetValueOrDefault(info.Rot, 0) + 1;
                            }
                            if (rotHits.Count > 0)
                                activeDtRot = rotHits.OrderByDescending(kv => kv.Value).First().Key;
                        }

                        if (activeDtRot > 0 && dtStagesByRot.TryGetValue(activeDtRot, out var activeDtStages))
                        {
                            sp.DoomTowerSynced = true;
                            sp.DoomTowerRotation = activeDtRot;
                            var normSrSet = new SortedSet<int>();
                            var hardSrSet = new SortedSet<int>();
                            bool hasCycleDict = dtCycleWonStageIds.Count > 0;

                            foreach (var (sid, dId, isSec, num) in activeDtStages)
                            {
                                bool won = hasCycleDict
                                    ? dtCycleWonStageIds.Contains(sid)
                                    : (battleResults.TryGetValue(sid, out ulong stPtr) && mem.ReadBool(stPtr + off.StageStats_Passed));
                                if (!won) continue;

                                if (isSec)
                                {
                                    if (dId == 2) hardSrSet.Add(num);
                                    else normSrSet.Add(num);
                                }
                                else
                                {
                                    if (dId == 2) sp.DoomTowerHardMax = Math.Max(sp.DoomTowerHardMax, Math.Min(120, num));
                                    else sp.DoomTowerNormalMax = Math.Max(sp.DoomTowerNormalMax, Math.Min(120, num));
                                }
                            }

                            // Cross-check StageIndicator (current unlocked floor implies at least indicatorFloor-1 cleared)
                            if (snap.DoomTowerStageIndicator.TryGetValue(1, out int normIndSid)
                                && dtStageLookup.TryGetValue(normIndSid, out var nInfo) && !nInfo.IsSecret && nInfo.Num > 1)
                            {
                                sp.DoomTowerNormalMax = Math.Max(sp.DoomTowerNormalMax, Math.Min(120, nInfo.Num - 1));
                            }
                            if (snap.DoomTowerStageIndicator.TryGetValue(2, out int hardIndSid)
                                && dtStageLookup.TryGetValue(hardIndSid, out var hInfo) && !hInfo.IsSecret && hInfo.Num > 1)
                            {
                                sp.DoomTowerHardMax = Math.Max(sp.DoomTowerHardMax, Math.Min(120, hInfo.Num - 1));
                            }

                            sp.DoomTowerNormalSrCleared = normSrSet.Select(n => $"n{n}").ToList();
                            sp.DoomTowerHardSrCleared = hardSrSet.Select(n => $"h{n}").ToList();
                        }

                        snap.StageProgress = sp;
                    }
                }

                // 12. Cursed City & Grim Forest Stage Progress (from already-loaded UserStageData)
                var eg = new LiveEndgameProgress();
                try
                {
                    if (userStageData >= 0x10000 && off.UserStageData_CursedCityData > 0 && off.UserCursedCityData_BattleResultsByStageId > 0)
                    {
                        ulong ccData = mem.ReadUInt64(userStageData + off.UserStageData_CursedCityData);
                        if (ccData >= 0x10000)
                        {
                            var ccRes = mem.ReadDictionaryIntPointer(mem.ReadUInt64(ccData + off.UserCursedCityData_BattleResultsByStageId), 512);
                            eg.CursedCityStagesCleared = ccRes.Count;
                        }
                    }
                    if (userStageData >= 0x10000 && off.UserStageData_FoggyForestData > 0 && off.UserFoggyForestData_DifficultyDatas > 0)
                    {
                        ulong ffData = mem.ReadUInt64(userStageData + off.UserStageData_FoggyForestData);
                        if (ffData >= 0x10000)
                        {
                            foreach (ulong ddPtr in mem.ReadListPointers(mem.ReadUInt64(ffData + off.UserFoggyForestData_DifficultyDatas), 8))
                            {
                                int dId = off.UserFoggyForestDifficultyData_DifficultyId > 0 ? mem.ReadInt32(ddPtr + off.UserFoggyForestDifficultyData_DifficultyId) : 0;
                                ulong pPtr = off.UserFoggyForestDifficultyData_ProgressionData > 0 ? mem.ReadUInt64(ddPtr + off.UserFoggyForestDifficultyData_ProgressionData) : 0;
                                if (pPtr >= 0x10000 && off.UserFoggyForestProgressionData_Level > 0)
                                {
                                    int lvl = mem.ReadInt32(pPtr + off.UserFoggyForestProgressionData_Level);
                                    if (dId == 2) eg.GrimForestHardLevel = Math.Max(eg.GrimForestHardLevel, lvl);
                                    else eg.GrimForestNormalLevel = Math.Max(eg.GrimForestNormalLevel, lvl);
                                }
                            }
                        }
                    }
                }
                catch { }

                // 12b. Abyss Devourer 28-Day Locked Champions (UserWrapper.LiveBoss)
                try
                {
                    if (off.UserWrapper_LiveBoss > 0 && off.LiveBossWrapper_LiveBossData > 0)
                    {
                        ulong lbWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_LiveBoss);
                        ulong lbData = lbWrap >= 0x10000 ? mem.ReadUInt64(lbWrap + off.LiveBossWrapper_LiveBossData) : 0;
                        if (lbData >= 0x10000)
                        {
                            if (off.UserLiveBossData_HighestUnlockedDifficulty > 0)
                                eg.AbyssHighestDifficulty = mem.ReadInt32(lbData + off.UserLiveBossData_HighestUnlockedDifficulty);
                            if (off.UserLiveBossData_LockedChampionIds > 0)
                            {
                                var heroById = snap.Heroes.ToDictionary(h => h.Id, h => h.Name);
                                var lockedIds = mem.ReadListInts(mem.ReadUInt64(lbData + off.UserLiveBossData_LockedChampionIds), 64);
                                foreach (int cid in lockedIds)
                                {
                                    if (heroById.TryGetValue(cid, out string? nm) && !string.IsNullOrWhiteSpace(nm))
                                        eg.AbyssLockedChampions.Add(nm);
                                }
                                eg.AbyssLockedChampions = eg.AbyssLockedChampions.Distinct().ToList();
                            }
                        }
                    }
                }
                catch { }
                snap.EndgameProgress = eg;
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Stages: {ex.Message}"); }

        // 13. Village: Gem Mine, Sparring Pit, Great Hall & Live Arena Area Bonuses
        try
        {
            if (off.UserWrapper_Village > 0 && off.VillageWrapper_VillageData > 0)
            {
                ulong vWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Village);
                ulong vData = vWrap >= 0x10000 ? mem.ReadUInt64(vWrap + off.VillageWrapper_VillageData) : 0;
                if (vData >= 0x10000)
                {
                    var vil = new LiveVillageData();
                    if (off.UserVillageData_ProducedGemsCount > 0)
                        vil.ProducedGems = mem.ReadInt32(vData + off.UserVillageData_ProducedGemsCount);
                    if (off.UserVillageData_ExcessGemMineHours > 0)
                        vil.ExcessGemMineHours = Math.Round(mem.ReadDouble(vData + off.UserVillageData_ExcessGemMineHours), 1);

                    if (off.UserVillageData_BuildingByTypeId > 0 && off.Building_Level > 0)
                    {
                        var bldMap = mem.ReadDictionaryIntPointer(mem.ReadUInt64(vData + off.UserVillageData_BuildingByTypeId), 32);
                        if (bldMap.TryGetValue(7, out ulong gmPtr) && gmPtr >= 0x10000)
                            vil.GemMineLevel = mem.ReadInt32(gmPtr + off.Building_Level);
                        if (bldMap.TryGetValue(6, out ulong spPtr) && spPtr >= 0x10000)
                            vil.SparringPitLevel = mem.ReadInt32(spPtr + off.Building_Level);
                    }

                    static string StatLabel(int s) => s switch { 1 => "HP", 2 => "ATK", 3 => "DEF", 4 => "SPD", 5 => "RES", 6 => "ACC", 7 => "CR", 8 => "CDMG", 10 => "IgnDEF", _ => $"Stat#{s}" };
                    static string AffLabel(int e) => e switch { 1 => "Magic", 2 => "Force", 3 => "Spirit", 4 => "Void", _ => $"Aff#{e}" };
                    static string LocLabel(int l) => l switch
                    {
                        1 => "Potion Keeps", 2 => "Ice Golem", 3 => "Fire Knight", 4 => "Dragon", 5 => "Spider",
                        6 => "Hydra", 7 => "Demon Lord", 8 => "Faction Wars", 9 => "Doom Tower",
                        10 => "Iron Twins", 11 => "Sand Devil", 12 => "Phantom Shogun", 13 => "Cursed City", 14 => "Siege",
                        _ => $"Area#{l}"
                    };

                    if (off.UserVillageData_CapitolBonus > 0)
                    {
                        var ghOuter = mem.ReadDictionaryIntPointer(mem.ReadUInt64(vData + off.UserVillageData_CapitolBonus), 16);
                        foreach (var (elId, innerPtr) in ghOuter)
                        {
                            var stats = mem.ReadDictionaryIntInt(innerPtr, 16);
                            var named = new Dictionary<string, int>();
                            foreach (var (stId, lvl) in stats)
                            {
                                if (lvl <= 0) continue;
                                named[StatLabel(stId)] = lvl;
                                vil.GreatHallTotal += lvl;
                                if (lvl > vil.GreatHallMaxStat) vil.GreatHallMaxStat = lvl;
                            }
                            if (named.Count > 0) vil.GreatHall[AffLabel(elId)] = named;
                        }
                    }

                    if (off.UserVillageData_ObservatoryBonus > 0)
                    {
                        var obOuter = mem.ReadDictionaryIntPointer(mem.ReadUInt64(vData + off.UserVillageData_ObservatoryBonus), 32);
                        foreach (var (locId, innerPtr) in obOuter)
                        {
                            var stats = mem.ReadDictionaryIntInt(innerPtr, 16);
                            var named = new Dictionary<string, int>();
                            foreach (var (stId, lvl) in stats)
                            {
                                if (lvl > 0) named[StatLabel(stId)] = lvl;
                            }
                            if (named.Count > 0) vil.AreaBonuses[LocLabel(locId)] = named;
                        }
                    }

                    snap.Village = vil;

                    // Add per-affinity Great Hall (CapitolBonus) ACC (+8/lv), RES (+8/lv) & C.DMG (+2.5%/lv) to live hero combat stats
                    foreach (var hero in snap.Heroes)
                    {
                        string aff = AffLabel(hero.Element);
                        if (vil.GreatHall.TryGetValue(aff, out var ghStats))
                        {
                            if (ghStats.TryGetValue("ACC", out int accLv) && accLv > 0) hero.EquippedAcc += accLv * 8;
                            if (ghStats.TryGetValue("RES", out int resLv) && resLv > 0) hero.EquippedRes += resLv * 8;
                            if (ghStats.TryGetValue("CDMG", out int cdLv) && cdLv > 0) hero.EquippedCritDmg += (int)Math.Round(cdLv * 2.5);
                        }
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Village: {ex.Message}"); }

        // 14. Arenas (Classic, Tag Team 3v3 & Live Arena)
        try
        {
            static string LeagueName(int id) => id switch
            {
                1 => "Bronze I", 2 => "Bronze II", 3 => "Bronze III", 4 => "Bronze IV",
                11 => "Silver I", 12 => "Silver II", 13 => "Silver III", 14 => "Silver IV",
                21 => "Gold I", 22 => "Gold II", 23 => "Gold III", 24 => "Gold IV", 25 => "Gold V",
                30 => "Platinum", _ => ""
            };
            static string LiveTierFromPts(long pts) => pts >= 4000 ? "Gold IV" : pts >= 3200 ? "Gold III" : pts >= 2800 ? "Gold II" : pts >= 2400 ? "Gold I"
                : pts >= 2100 ? "Silver IV" : pts >= 1800 ? "Silver III" : pts >= 1500 ? "Silver II" : pts >= 1200 ? "Silver I"
                : pts >= 900 ? "Bronze IV" : pts >= 600 ? "Bronze III" : pts >= 300 ? "Bronze II" : "Bronze I";

            LiveArenaDefenseTeam ReadDefenseTeam(ulong tsPtr)
            {
                var dt = new LiveArenaDefenseTeam();
                if (tsPtr < 0x10000) return dt;
                dt.CombatPower = off.TeamSetup_CombatPower > 0 ? mem.ReadInt32(tsPtr + off.TeamSetup_CombatPower) : 0;
                int leaderSlot = off.TeamSetup_LeaderSlotIndex > 0 ? mem.ReadInt32(tsPtr + off.TeamSetup_LeaderSlotIndex) : 0;
                if (off.TeamSetup_HeroSlotSetups == 0) return dt;

                int idx = 0;
                foreach (ulong slotPtr in mem.ReadListPointers(mem.ReadUInt64(tsPtr + off.TeamSetup_HeroSlotSetups), 6))
                {
                    int htId = off.HeroSlotSetup_HeroTypeId > 0 ? mem.ReadInt32(slotPtr + off.HeroSlotSetup_HeroTypeId) : 0;
                    if (htId <= 0) { idx++; continue; }
                    int slotNum = off.HeroSlotSetup_Slot > 0 ? mem.ReadInt32(slotPtr + off.HeroSlotSetup_Slot) : idx;
                    int grade = off.HeroSlotSetup_Grade > 0 ? mem.ReadInt32(slotPtr + off.HeroSlotSetup_Grade) : 0;
                    int level = off.HeroSlotSetup_Level > 0 ? mem.ReadInt32(slotPtr + off.HeroSlotSetup_Level) : 0;
                    int empower = off.HeroSlotSetup_EmpowerLevel > 0 ? mem.ReadInt32(slotPtr + off.HeroSlotSetup_EmpowerLevel) : 0;
                    int awake = 0;
                    if (off.HeroSlotSetup_DoubleAscendGrade > 0 && mem.ReadBool(slotPtr + off.HeroSlotSetup_DoubleAscendGrade))
                    {
                        int aw = mem.ReadInt32(slotPtr + off.HeroSlotSetup_DoubleAscendGrade + 4);
                        if (aw is >= 0 and <= 6) awake = aw;
                    }
                    int pwr = 0;
                    if (off.HeroSlotSetup_Power > 0 && mem.ReadBool(slotPtr + off.HeroSlotSetup_Power))
                    {
                        double pw = mem.ReadDouble(slotPtr + off.HeroSlotSetup_Power + 8);
                        if (pw > 0 && pw < 10_000_000) pwr = (int)Math.Round(pw);
                    }

                    string dName = $"Champ#{htId}";
                    int dRar = 0, dEl = 0, dRole = 0, spdAuraPct = 0;
                    string spdAuraScope = "";
                    ulong htPtr = 0;
                    if (!staticHeroTypes.TryGetValue(htId, out htPtr))
                        staticHeroTypes.TryGetValue((htId / 10) * 10, out htPtr);
                    if (htPtr >= 0x10000)
                    {
                        ulong ltp = mem.ReadUInt64(htPtr + off.HeroType_Name);
                        if (ltp >= 0x10000)
                        {
                            string nm = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_DefaultValue));
                            if (!string.IsNullOrWhiteSpace(nm)) dName = nm;
                        }
                        dRar = mem.ReadInt32(htPtr + off.HeroType_Rarity);
                        var forms = off.HeroType_Forms > 0 ? mem.ReadArrayPointers(mem.ReadUInt64(htPtr + off.HeroType_Forms), 4) : new List<ulong>();
                        if (forms.Count > 0)
                        {
                            if (off.HeroForm_Element > 0) dEl = mem.ReadInt32(forms[0] + off.HeroForm_Element);
                            if (off.HeroForm_Role > 0) dRole = mem.ReadInt32(forms[0] + off.HeroForm_Role);
                        }
                        // Read public Speed Leader Aura % (StatKindId == 4 Speed; Area null = All, 3 = Arena, 6 = 3v3)
                        if (off.HeroType_LeaderSkills > 0 && off.LeaderSkill_StatKindId > 0 && off.LeaderSkill_Amount > 0)
                        {
                            foreach (ulong lsPtr in mem.ReadListPointers(mem.ReadUInt64(htPtr + off.HeroType_LeaderSkills), 4))
                            {
                                int stId = mem.ReadInt32(lsPtr + off.LeaderSkill_StatKindId);
                                if (stId != 4) continue;
                                double rawAmt = mem.ReadInt64(lsPtr + off.LeaderSkill_Amount) / 4294967296.0;
                                int pct = (int)Math.Round(rawAmt <= 2.0 ? rawAmt * 100.0 : rawAmt);
                                bool hasArea = off.LeaderSkill_Area > 0 && mem.ReadBool(lsPtr + off.LeaderSkill_Area);
                                int areaVal = hasArea ? mem.ReadInt32(lsPtr + off.LeaderSkill_Area + 4) : 0;
                                // Apply only All-Battles (no area), Arena (3), or Arena3X3 (6)
                                if (!hasArea || areaVal == 3 || areaVal == 6)
                                {
                                    spdAuraPct = pct;
                                    spdAuraScope = !hasArea ? "All" : areaVal == 3 ? "Arena" : "Tag Arena";
                                    break;
                                }
                            }
                        }
                    }

                    bool isLdr = (idx == 0 && leaderSlot <= 0) || (slotNum == leaderSlot);
                    dt.Defenders.Add(new LiveArenaDefender
                    {
                        Name = dName,
                        HeroTypeId = htId,
                        Rarity = dRar,
                        Element = dEl,
                        Role = dRole,
                        Grade = grade,
                        Level = level,
                        Ascension = Math.Abs(htId % 10),
                        Awakening = awake,
                        Empower = empower,
                        Power = pwr,
                        IsLeader = isLdr,
                        SpeedAuraPct = spdAuraPct,
                        SpeedAuraScope = spdAuraScope
                    });
                    idx++;
                }
                if (dt.CombatPower <= 0 && dt.Defenders.Count > 0)
                    dt.CombatPower = dt.Defenders.Sum(d => d.Power);
                return dt;
            }

            List<LiveArenaOpponent> ReadArenaOpponents(ulong arenaDataPtr, bool isMultiTeam)
            {
                var list = new List<LiveArenaOpponent>();
                if (arenaDataPtr < 0x10000 || off.UserArenaData_Opponents == 0) return list;
                foreach (ulong oppPtr in mem.ReadListPointers(mem.ReadUInt64(arenaDataPtr + off.UserArenaData_Opponents), 16))
                {
                    string oName = off.ArenaOpponent_Name > 0 ? mem.ReadManagedString(mem.ReadUInt64(oppPtr + off.ArenaOpponent_Name)) : "";
                    int status = off.ArenaOpponent_Status > 0 ? mem.ReadInt32(oppPtr + off.ArenaOpponent_Status) : 0;
                    long pts = off.ArenaOpponent_ArenaPoints > 0 ? mem.ReadInt64(oppPtr + off.ArenaOpponent_ArenaPoints) : 0;
                    int totPwr = off.ArenaOpponent_TotalPower > 0 ? mem.ReadInt32(oppPtr + off.ArenaOpponent_TotalPower) : 0;
                    var opp = new LiveArenaOpponent
                    {
                        Name = string.IsNullOrWhiteSpace(oName) ? "Opponent" : oName,
                        Points = pts,
                        Status = status,
                        TotalPower = totPwr
                    };
                    if (isMultiTeam && off.ArenaOpponent_MultiTeamSetup > 0)
                    {
                        foreach (ulong tsPtr in mem.ReadListPointers(mem.ReadUInt64(oppPtr + off.ArenaOpponent_MultiTeamSetup), 4))
                        {
                            var team = ReadDefenseTeam(tsPtr);
                            if (team.Defenders.Count > 0) opp.Teams.Add(team);
                        }
                    }
                    if (opp.Teams.Count == 0 && off.ArenaOpponent_TeamSetup > 0)
                    {
                        var team = ReadDefenseTeam(mem.ReadUInt64(oppPtr + off.ArenaOpponent_TeamSetup));
                        if (team.Defenders.Count > 0) opp.Teams.Add(team);
                    }
                    if (opp.TotalPower <= 0 && opp.Teams.Count > 0)
                        opp.TotalPower = opp.Teams.Sum(t => t.CombatPower);
                    if (opp.Teams.Count > 0) list.Add(opp);
                }
                return list;
            }

            var arenas = new LiveArenaOverview();
            if (off.UserWrapper_Arena > 0)
            {
                ulong aWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Arena);
                if (aWrap >= 0x10000)
                {
                    if (off.ArenaWrapper_LeagueId > 0 && mem.ReadBool(aWrap + off.ArenaWrapper_LeagueId))
                        arenas.ClassicLeague = LeagueName(mem.ReadInt32(aWrap + off.ArenaWrapper_LeagueId + 4));
                    ulong aData = off.ArenaWrapper_ArenaData > 0 ? mem.ReadUInt64(aWrap + off.ArenaWrapper_ArenaData) : 0;
                    if (aData >= 0x10000)
                    {
                        if (off.UserArenaData_ArenaPoints > 0) arenas.ClassicPoints = mem.ReadInt64(aData + off.UserArenaData_ArenaPoints);
                        if (off.UserArenaData_VictoriesThisWeek > 0) arenas.ClassicWins = mem.ReadInt32(aData + off.UserArenaData_VictoriesThisWeek);
                        if (off.UserArenaData_LossesThisWeek > 0) arenas.ClassicLosses = mem.ReadInt32(aData + off.UserArenaData_LossesThisWeek);
                        if (off.UserArenaData_AvailableWeeklyRewards > 0)
                            arenas.ClassicUnclaimedChest = mem.ReadListPointers(mem.ReadUInt64(aData + off.UserArenaData_AvailableWeeklyRewards), 8).Count > 0;
                        arenas.ClassicOpponents = ReadArenaOpponents(aData, isMultiTeam: false);
                    }
                }
            }
            if (off.UserWrapper_Arena3x3 > 0 && off.Arena3x3Wrapper_Data > 0)
            {
                ulong tWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Arena3x3);
                ulong tData = tWrap >= 0x10000 ? mem.ReadUInt64(tWrap + off.Arena3x3Wrapper_Data) : 0;
                if (tData >= 0x10000)
                {
                    if (off.UserArena3x3Data_LeagueId > 0) arenas.TagLeague = LeagueName(mem.ReadInt32(tData + off.UserArena3x3Data_LeagueId));
                    if (off.UserArenaData_ArenaPoints > 0) arenas.TagPoints = mem.ReadInt64(tData + off.UserArenaData_ArenaPoints);
                    arenas.TagOpponents = ReadArenaOpponents(tData, isMultiTeam: true);
                }
            }
            if (off.UserWrapper_LiveArena > 0 && off.LiveArenaWrapper_LiveArenaData > 0)
            {
                ulong lWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_LiveArena);
                ulong lData = lWrap >= 0x10000 ? mem.ReadUInt64(lWrap + off.LiveArenaWrapper_LiveArenaData) : 0;
                if (lData >= 0x10000)
                {
                    if (off.UserLiveArenaData_Points > 0) arenas.LivePoints = mem.ReadInt64(lData + off.UserLiveArenaData_Points);
                    if (off.UserLiveArenaData_Victories > 0) arenas.LiveWins = mem.ReadInt32(lData + off.UserLiveArenaData_Victories);
                    if (off.UserLiveArenaData_Defeats > 0) arenas.LiveLosses = mem.ReadInt32(lData + off.UserLiveArenaData_Defeats);
                    if (arenas.LivePoints > 0 || arenas.LiveWins > 0) arenas.LiveTier = LiveTierFromPts(arenas.LivePoints);
                }
            }
            if (!string.IsNullOrEmpty(arenas.ClassicLeague) || !string.IsNullOrEmpty(arenas.TagLeague) || !string.IsNullOrEmpty(arenas.LiveTier))
                snap.Arenas = arenas;
        }
        catch (Exception ex) { snap.Warnings.Add($"Arenas: {ex.Message}"); }

        // 15. Altar of Souls — Live Soul Merchant Offers & Wishlist
        try
        {
            if (off.UserWrapper_DoubleAscend > 0 && off.DoubleAscendWrapper_DoubleAscendData > 0)
            {
                ulong daWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_DoubleAscend);
                ulong daData = daWrap >= 0x10000 ? mem.ReadUInt64(daWrap + off.DoubleAscendWrapper_DoubleAscendData) : 0;
                if (daData >= 0x10000)
                {
                    string ResolveHeroName(int htId)
                    {
                        ulong ptr = 0;
                        if (!staticHeroTypes.TryGetValue(htId, out ptr))
                            staticHeroTypes.TryGetValue((htId / 10) * 10, out ptr);
                        if (ptr >= 0x10000)
                        {
                            ulong ltp = mem.ReadUInt64(ptr + off.HeroType_Name);
                            if (ltp >= 0x10000)
                            {
                                string nm = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_DefaultValue));
                                if (!string.IsNullOrWhiteSpace(nm)) return nm;
                            }
                        }
                        return $"Champ#{htId}";
                    }

                    var wishIds = new HashSet<int>();
                    if (off.UserDoubleAscendData_WishedHeroesByRarity > 0)
                    {
                        var byRar = mem.ReadDictionaryIntPointer(mem.ReadUInt64(daData + off.UserDoubleAscendData_WishedHeroesByRarity), 16);
                        foreach (var (_, listPtr) in byRar)
                        {
                            foreach (int htid in mem.ReadListInts(listPtr, 32))
                            {
                                if (htid <= 0) continue;
                                wishIds.Add(htid);
                                wishIds.Add((htid / 10) * 10);
                                snap.SoulWishlist.Add(ResolveHeroName(htid));
                            }
                        }
                        snap.SoulWishlist = snap.SoulWishlist.Distinct().ToList();
                    }

                    if (off.UserDoubleAscendData_SoulMarketItems > 0 && off.SoulMarketItem_SoulType > 0)
                    {
                        foreach (ulong smPtr in mem.ReadListPointers(mem.ReadUInt64(daData + off.UserDoubleAscendData_SoulMarketItems), 32))
                        {
                            bool bought = off.SoulMarketItem_Bought > 0 && mem.ReadBool(smPtr + off.SoulMarketItem_Bought) && mem.ReadBool(smPtr + off.SoulMarketItem_Bought + 1);
                            ulong stPtr = mem.ReadUInt64(smPtr + off.SoulMarketItem_SoulType);
                            if (stPtr < 0x10000) continue;
                            int grade = off.HeroSoulType_Grade > 0 ? mem.ReadInt32(stPtr + off.HeroSoulType_Grade) : 0;
                            int rar = off.HeroSoulType_Rarity > 0 ? mem.ReadInt32(stPtr + off.HeroSoulType_Rarity) : 0;
                            bool perf = off.HeroSoulType_PerfectState > 0 && mem.ReadBool(stPtr + off.HeroSoulType_PerfectState);
                            int baseHtId = off.HeroSoulType_BaseHeroTypeId > 0 ? mem.ReadInt32(stPtr + off.HeroSoulType_BaseHeroTypeId) : 0;
                            string currency = "immortal_essence";
                            int price = 0;
                            if (off.SoulMarketItem_Price > 0)
                            {
                                ulong pricePtr = mem.ReadUInt64(smPtr + off.SoulMarketItem_Price);
                                if (pricePtr >= 0x10000)
                                {
                                    var pv = mem.ReadDictionaryIntDouble(mem.ReadUInt64(pricePtr + off.Resources_RawValues));
                                    if (pv.TryGetValue(1122, out double et) && et > 0) { currency = "eternal_essence"; price = (int)Math.Round(et); }
                                    else if (pv.TryGetValue(1121, out double im) && im > 0) { currency = "immortal_essence"; price = (int)Math.Round(im); }
                                }
                            }
                            if (baseHtId > 0 && grade > 0)
                            {
                                snap.SoulMerchantOffers.Add(new LiveSoulMerchantOffer
                                {
                                    HeroTypeId = baseHtId,
                                    Name = ResolveHeroName(baseHtId),
                                    Grade = grade,
                                    Rarity = rar,
                                    Perfect = perf,
                                    Bought = bought,
                                    Currency = currency,
                                    Price = price,
                                    OnWishlist = wishIds.Contains(baseHtId) || wishIds.Contains((baseHtId / 10) * 10),
                                });
                            }
                        }
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"SoulMerchant: {ex.Message}"); }

        // 16. Relics & Relic Pity Counter (detects Golden Elixir, Lifedrain/Thunderbolt Spear, Cat's Gaze & equipped holder!)
        try
        {
            if (off.UserWrapper_Relics > 0 && off.RelicsWrapper_RelicsData > 0)
            {
                ulong rWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Relics);
                ulong rData = rWrap >= 0x10000 ? mem.ReadUInt64(rWrap + off.RelicsWrapper_RelicsData) : 0;
                if (rData >= 0x10000)
                {
                    if (off.UserRelicData_RarityPityCounter > 0)
                        snap.RelicPityCounter = mem.ReadInt32(rData + off.UserRelicData_RarityPityCounter);

                    var relicToHero = new Dictionary<int, int>();
                    if (off.UserRelicData_RelicDataByHeroId > 0 && off.HeroRelicData_RelicIds > 0)
                    {
                        var byH = mem.ReadDictionaryIntPointer(mem.ReadUInt64(rData + off.UserRelicData_RelicDataByHeroId), 1000);
                        foreach (var (hid, hrdPtr) in byH)
                        {
                            foreach (int rid in mem.ReadListInts(mem.ReadUInt64(hrdPtr + off.HeroRelicData_RelicIds), 8))
                                if (rid > 0) relicToHero[rid] = hid;
                        }
                    }
                    var heroNames = snap.Heroes.ToDictionary(h => h.Id, h => h.Name);

                    if (off.UserRelicData_Relics > 0 && off.Relic_Id > 0)
                    {
                        var pendingRelics = new List<(LiveRelicEntry Entry, string LocKey)>();
                        var neededRelicKeys = new HashSet<string>(StringComparer.Ordinal);

                        foreach (ulong relPtr in mem.ReadListPointers(mem.ReadUInt64(rData + off.UserRelicData_Relics), 500))
                        {
                            int rid = mem.ReadInt32(relPtr + off.Relic_Id);
                            int rTypeId = off.Relic_TypeId > 0 ? mem.ReadInt32(relPtr + off.Relic_TypeId) : 0;
                            int rRank = off.Relic_Rank > 0 ? mem.ReadInt32(relPtr + off.Relic_Rank) : 0;
                            int rLvl = off.Relic_Level > 0 ? mem.ReadInt32(relPtr + off.Relic_Level) : 0;
                            string rName = "";
                            string rLocKey = "";
                            int rRar = 0;

                            ulong rtPtr = off.Relic_Type > 0 ? mem.ReadUInt64(relPtr + off.Relic_Type) : 0;
                            if (rtPtr < 0x10000 && rTypeId > 0)
                                staticRelicTypes.TryGetValue(rTypeId, out rtPtr);

                            if (rtPtr >= 0x10000)
                            {
                                if (off.RelicType_Name > 0)
                                {
                                    ulong ltp = mem.ReadUInt64(rtPtr + off.RelicType_Name);
                                    if (ltp >= 0x10000)
                                    {
                                        string defVal = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_DefaultValue));
                                        if (off.SharedLTextKey_Key > 0)
                                            rLocKey = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_Key));
                                        if (!string.IsNullOrWhiteSpace(defVal)
                                            && !System.Text.RegularExpressions.Regex.IsMatch(defVal.Trim(), @"^relic\s+\d+\s+name$", System.Text.RegularExpressions.RegexOptions.IgnoreCase))
                                        {
                                            rName = defVal.Trim();
                                        }
                                    }
                                }
                                if (off.RelicType_Rarity > 0) rRar = mem.ReadInt32(rtPtr + off.RelicType_Rarity);
                            }

                            if (!string.IsNullOrWhiteSpace(rLocKey)) neededRelicKeys.Add(rLocKey);
                            int eqHid = relicToHero.GetValueOrDefault(rid, 0);
                            var entry = new LiveRelicEntry
                            {
                                Id = rid,
                                Name = !string.IsNullOrWhiteSpace(rName) ? rName : (rTypeId > 0 ? $"Relic (Type {rTypeId})" : $"Relic #{rid}"),
                                Rarity = rRar,
                                Rank = rRank,
                                Level = rLvl,
                                EquippedHeroId = eqHid,
                                EquippedHeroName = eqHid > 0 ? heroNames.GetValueOrDefault(eqHid, "") : "",
                            };
                            pendingRelics.Add((entry, rLocKey));
                        }

                        if (staticLocalizationDictPtr >= 0x10000 && neededRelicKeys.Count > 0)
                        {
                            var locMap = mem.ReadDictionaryStringString(staticLocalizationDictPtr, neededRelicKeys);
                            foreach (var (entry, locKey) in pendingRelics)
                            {
                                if (!string.IsNullOrEmpty(locKey) && locMap.TryGetValue(locKey, out string? localized) && !string.IsNullOrWhiteSpace(localized))
                                    entry.Name = localized.Trim();
                            }
                        }

                        foreach (var (entry, _) in pendingRelics)
                            snap.Relics.Add(entry);
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Relics: {ex.Message}"); }

        // 17. Live Marketplace (MagicShop — 1h refresh timer, X/5 monthly Ancients, live gear stats & hero offers!)
        try
        {
            if (off.UserWrapper_MagicShop > 0 && off.MagicShopWrapper_MagicShopData > 0)
            {
                ulong msWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_MagicShop);
                ulong msData = msWrap >= 0x10000 ? mem.ReadUInt64(msWrap + off.MagicShopWrapper_MagicShopData) : 0;
                if (msData >= 0x10000)
                {
                    var mkt = new LiveMarketData
                    {
                        SlotCount = off.UserMagicShopData_SlotCount > 0 ? mem.ReadInt32(msData + off.UserMagicShopData_SlotCount) : 0,
                        AncientShardsBoughtThisMonth = off.UserMagicShopData_AncientShardPurchaseCount > 0 ? mem.ReadInt32(msData + off.UserMagicShopData_AncientShardPurchaseCount) : 0,
                    };
                    if (off.UserMagicShopData_LastRefreshTime > 0)
                    {
                        long raw = mem.ReadInt64(msData + off.UserMagicShopData_LastRefreshTime);
                        long ticks = raw & 0x3FFFFFFFFFFFFFFFL;
                        if (ticks > 0 && ticks <= DateTime.MaxValue.Ticks)
                        {
                            try
                            {
                                var dt = new DateTime(ticks, DateTimeKind.Utc);
                                mkt.LastRefreshUtc = dt;
                                mkt.NextFreeRefreshUtc = dt.AddHours(1);
                            }
                            catch { }
                        }
                    }

                    var purchasedIds = new HashSet<int>();
                    if (off.UserMagicShopData_PurchasedItems > 0 && off.MagicShopItem_Id > 0)
                    {
                        foreach (ulong pPtr in mem.ReadListPointers(mem.ReadUInt64(msData + off.UserMagicShopData_PurchasedItems), 32))
                        {
                            int pid = mem.ReadInt32(pPtr + off.MagicShopItem_Id);
                            if (pid > 0) purchasedIds.Add(pid);
                        }
                    }

                    static string SlotName(int k) => k switch { 1 => "Helmet", 2 => "Chest", 3 => "Gloves", 4 => "Boots", 5 => "Weapon", 6 => "Shield", _ => "Gear" };
                    static string SetLabel(int s) => s switch
                    {
                        1 => "Life", 2 => "Offense", 3 => "Defense", 4 => "Speed", 5 => "Crit Rate", 6 => "Crit Damage",
                        7 => "Accuracy", 8 => "Resistance", 9 => "Lifesteal", 10 => "Fury", 11 => "Daze", 12 => "Cursed",
                        13 => "Frost", 14 => "Frenzy", 15 => "Regeneration", 16 => "Immunity", 17 => "Shield", 18 => "Relentless",
                        19 => "Savage", 20 => "Destroy", 21 => "Stun", 22 => "Toxic", 23 => "Taunting", 24 => "Retaliation",
                        25 => "Avenging", 26 => "Stalwart", 27 => "Reflex", 28 => "Curing", 29 => "Cruel", 30 => "Immortal",
                        34 => "Divine Speed", 38 => "Perception", _ => $"Set #{s}"
                    };
                    string ReadBonusLabel(ulong bPtr)
                    {
                        if (bPtr < 0x10000 || off.ArtifactBonus_KindId == 0 || off.ArtifactBonus_Value == 0) return "";
                        int k = mem.ReadInt32(bPtr + off.ArtifactBonus_KindId);
                        ulong bvPtr = mem.ReadUInt64(bPtr + off.ArtifactBonus_Value);
                        bool isAbs = bvPtr >= 0x10000 && off.BonusValue_IsAbsolute > 0 && mem.ReadBool(bvPtr + off.BonusValue_IsAbsolute);
                        return k switch
                        {
                            1 => isAbs ? "HP (flat)" : "HP%",
                            2 => isAbs ? "ATK (flat)" : "ATK%",
                            3 => isAbs ? "DEF (flat)" : "DEF%",
                            4 => "SPD",
                            5 => "RES",
                            6 => "ACC",
                            7 => "CR%",
                            8 => "CD%",
                            _ => ""
                        };
                    }

                    if (off.UserMagicShopData_Items > 0 && off.MagicShopItem_Id > 0)
                    {
                        foreach (ulong iPtr in mem.ReadListPointers(mem.ReadUInt64(msData + off.UserMagicShopData_Items), 24))
                        {
                            int id = mem.ReadInt32(iPtr + off.MagicShopItem_Id);
                            int typeId = off.MagicShopItem_TypeId > 0 ? mem.ReadInt32(iPtr + off.MagicShopItem_TypeId) : 0;
                            int price = 0;
                            if (off.MagicShopItem_Price > 0)
                            {
                                ulong prPtr = mem.ReadUInt64(iPtr + off.MagicShopItem_Price);
                                if (prPtr >= 0x10000)
                                {
                                    var rv = mem.ReadDictionaryIntDouble(mem.ReadUInt64(prPtr + off.Resources_RawValues));
                                    if (rv.TryGetValue(2, out double sil)) price = (int)Math.Round(sil);
                                }
                            }
                            string kind = typeId switch { 1 => "mystery_shard", 2 => "ancient_shard", 3 => "common_hero", 4 => "uncommon_hero", _ => "artifact" };
                            var item = new LiveMarketItem
                            {
                                Id = id,
                                Kind = kind,
                                SilverPrice = price,
                                Bought = purchasedIds.Contains(id),
                                Label = kind switch { "mystery_shard" => "Mystery Shard", "ancient_shard" => "Ancient Shard", _ => "" },
                            };

                            ulong prizePtr = off.MagicShopItem_Prize > 0 ? mem.ReadUInt64(iPtr + off.MagicShopItem_Prize) : 0;
                            if (prizePtr >= 0x10000)
                            {
                                if (typeId == 0 && off.UserPrize_Artifacts > 0)
                                {
                                    var arts = mem.ReadListPointers(mem.ReadUInt64(prizePtr + off.UserPrize_Artifacts), 2);
                                    if (arts.Count > 0)
                                    {
                                        ulong aPtr = arts[0];
                                        item.GearRank = off.Artifact_RankId > 0 ? mem.ReadInt32(aPtr + off.Artifact_RankId) : 0;
                                        item.GearRarity = off.Artifact_RarityId > 0 ? mem.ReadInt32(aPtr + off.Artifact_RarityId) : 0;
                                        item.GearSlot = off.Artifact_KindId > 0 ? SlotName(mem.ReadInt32(aPtr + off.Artifact_KindId)) : "Gear";
                                        item.GearSet = SetLabel(mem.ReadInt32(aPtr + off.Artifact_SetKindId));
                                        if (off.Artifact_PrimaryBonus > 0)
                                            item.PrimaryStat = ReadBonusLabel(mem.ReadUInt64(aPtr + off.Artifact_PrimaryBonus));
                                        if (off.Artifact_SecondaryBonuses > 0)
                                        {
                                            foreach (ulong sbPtr in mem.ReadListPointers(mem.ReadUInt64(aPtr + off.Artifact_SecondaryBonuses), 6))
                                            {
                                                string sl = ReadBonusLabel(sbPtr);
                                                if (!string.IsNullOrEmpty(sl)) item.Substats.Add(sl);
                                            }
                                        }
                                        string rTxt = item.GearRarity switch { 5 => "Legendary", 4 => "Epic", 3 => "Rare", 2 => "Uncommon", _ => "Common" };
                                        string setSlot = string.Equals(item.GearSet, item.GearSlot, StringComparison.OrdinalIgnoreCase)
                                            ? $"{item.GearSet} Set {item.GearSlot}"
                                            : $"{item.GearSet} {item.GearSlot}";
                                        item.Label = $"{item.GearRank}★ {rTxt} {setSlot}";
                                    }
                                }
                                else if ((typeId == 3 || typeId == 4) && off.UserPrize_Heroes > 0 && off.HeroPrize_HeroTypeId > 0)
                                {
                                    var hps = mem.ReadListPointers(mem.ReadUInt64(prizePtr + off.UserPrize_Heroes), 2);
                                    if (hps.Count > 0)
                                    {
                                        int htid = mem.ReadInt32(hps[0] + off.HeroPrize_HeroTypeId);
                                        ulong htPtr = 0;
                                        if (!staticHeroTypes.TryGetValue(htid, out htPtr))
                                            staticHeroTypes.TryGetValue((htid / 10) * 10, out htPtr);
                                        string nm = $"Hero#{htid}";
                                        if (htPtr >= 0x10000)
                                        {
                                            ulong ltp = mem.ReadUInt64(htPtr + off.HeroType_Name);
                                            if (ltp >= 0x10000)
                                            {
                                                string sName = mem.ReadManagedString(mem.ReadUInt64(ltp + off.SharedLTextKey_DefaultValue));
                                                if (!string.IsNullOrWhiteSpace(sName)) nm = sName;
                                            }
                                        }
                                        item.HeroName = nm;
                                        item.Label = $"{nm} ({(typeId == 4 ? "Uncommon 2★" : "Common 1★")})";
                                    }
                                }
                            }
                            mkt.Items.Add(item);
                        }
                    }
                    snap.Market = mkt;
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"Market: {ex.Message}"); }

        // 18. Tag Arena Bazaar Live Purchase History (exact cooldowns!)
        try
        {
            if (off.UserWrapper_Arena3x3 > 0 && off.Arena3x3Wrapper_Data > 0 && off.UserArena3x3Data_BoughtItems > 0)
            {
                ulong tWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Arena3x3);
                ulong tData = tWrap >= 0x10000 ? mem.ReadUInt64(tWrap + off.Arena3x3Wrapper_Data) : 0;
                if (tData >= 0x10000)
                {
                    foreach (ulong bPtr in mem.ReadListPointers(mem.ReadUInt64(tData + off.UserArena3x3Data_BoughtItems), 64))
                    {
                        int iid = off.UserArena3x3ShopItemData_ItemId > 0 ? mem.ReadInt32(bPtr + off.UserArena3x3ShopItemData_ItemId) : 0;
                        int cnt = off.UserArena3x3ShopItemData_PurchasesCount > 0 ? mem.ReadInt32(bPtr + off.UserArena3x3ShopItemData_PurchasesCount) : 0;
                        DateTime? lastDt = null;
                        if (off.UserArena3x3ShopItemData_LastPurchaseTime > 0)
                        {
                            long ticks = mem.ReadInt64(bPtr + off.UserArena3x3ShopItemData_LastPurchaseTime) & 0x3FFFFFFFFFFFFFFFL;
                            if (ticks > 0 && ticks <= DateTime.MaxValue.Ticks)
                            {
                                try { lastDt = new DateTime(ticks, DateTimeKind.Utc); } catch { }
                            }
                        }
                        if (iid > 0)
                            snap.BazaarPurchases.Add(new LiveBazaarPurchase { ItemId = iid, PurchasesCount = cnt, LastPurchaseUtc = lastDt });
                    }
                }
            }
        }
        catch { }

        // 19. Live Sparring Pit Slots (Academy.TrainingCamp — empty slots, active champs, max-level alerts!)
        try
        {
            if (off.UserWrapper_Academy > 0 && off.AcademyWrapper_TrainingCamp > 0 && off.TrainingCampWrapper_TrainingCampData > 0 && off.UserTrainingCampData_Slots > 0)
            {
                ulong acWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Academy);
                ulong tcWrap = acWrap >= 0x10000 ? mem.ReadUInt64(acWrap + off.AcademyWrapper_TrainingCamp) : 0;
                ulong tcData = tcWrap >= 0x10000 ? mem.ReadUInt64(tcWrap + off.TrainingCampWrapper_TrainingCampData) : 0;
                if (tcData >= 0x10000)
                {
                    var heroMapById = snap.Heroes.ToDictionary(h => h.Id);
                    DateTime nowUtc = DateTime.UtcNow;
                    foreach (ulong sPtr in mem.ReadListPointers(mem.ReadUInt64(tcData + off.UserTrainingCampData_Slots), 10))
                    {
                        int idx = off.TrainingCampSlotInfo_Index > 0 ? mem.ReadInt32(sPtr + off.TrainingCampSlotInfo_Index) : 0;
                        int lvl = off.TrainingCampSlotInfo_Level > 0 ? mem.ReadInt32(sPtr + off.TrainingCampSlotInfo_Level) : 0;
                        int hid = off.TrainingCampSlotInfo_HeroId > 0 ? mem.ReadInt32(sPtr + off.TrainingCampSlotInfo_HeroId) : 0;
                        bool autoUp = off.TrainingCampSlotInfo_IsAutoLevelUp > 0 && mem.ReadBool(sPtr + off.TrainingCampSlotInfo_IsAutoLevelUp);
                        DateTime? startDt = null;
                        double hrs = 0;
                        if (off.TrainingCampSlotInfo_TrainingStartTime > 0 && mem.ReadBool(sPtr + off.TrainingCampSlotInfo_TrainingStartTime))
                        {
                            long ticks = mem.ReadInt64(sPtr + off.TrainingCampSlotInfo_TrainingStartTime + 8) & 0x3FFFFFFFFFFFFFFFL;
                            if (ticks > 0 && ticks <= DateTime.MaxValue.Ticks)
                            {
                                try { startDt = new DateTime(ticks, DateTimeKind.Utc); hrs = Math.Max(0, Math.Round((nowUtc - startDt.Value).TotalHours, 1)); } catch { }
                            }
                        }
                        heroMapById.TryGetValue(hid, out var hObj);
                        int xpPerHr = 0;
                        int? minsToNext = null;
                        bool readyToLevel = false;
                        DateTime? nextLvlUtc = null;

                        if (lvl > 0 && hObj != null && hObj.Grade > 0 && hObj.Level < hObj.Grade * 10)
                        {
                            // Exact XP/hr from StaticTrainingCampData (with Raid's published Lv1/2/3 fallback rates)
                            if (staticPitXpBySlotAndGrade.TryGetValue(lvl, out var byGrade) && byGrade.TryGetValue(hObj.Grade, out int staticRate) && staticRate > 0)
                                xpPerHr = staticRate;
                            else
                                xpPerHr = (lvl switch { 1 => 2000, 2 => 2500, _ => 3000 }) + Math.Max(1, hObj.Grade) * 500;

                            if (off.TrainingCampSlotInfo_EffectBonusPower > 0 && mem.ReadBool(sPtr + off.TrainingCampSlotInfo_EffectBonusPower))
                            {
                                double bonus = mem.ReadDouble(sPtr + off.TrainingCampSlotInfo_EffectBonusPower + 8);
                                if (bonus > 0 && bonus < 5.0) xpPerHr = (int)Math.Round(xpPerHr * (1.0 + bonus));
                            }

                            // Look up exact XP required for current level -> next level from StaticHeroData.HeroExperienceByKey
                            int xpRequired = 0;
                            if (staticHeroExpByKey.TryGetValue(hObj.Grade * 100 + hObj.Level, out int k1) && k1 > 0) xpRequired = k1;
                            else if (staticHeroExpByKey.TryGetValue(hObj.Grade * 1000 + hObj.Level, out int k2) && k2 > 0) xpRequired = k2;
                            else if (staticHeroExpByKey.TryGetValue(hObj.Level, out int k3) && k3 > 0) xpRequired = k3;

                            if (xpRequired > 0 && xpPerHr > 0 && startDt.HasValue)
                            {
                                double elapsedHrs = Math.Max(0, (nowUtc - startDt.Value).TotalHours);
                                double earned = hObj.Experience + elapsedHrs * xpPerHr;
                                double remXp = Math.Max(0, xpRequired - earned);
                                int mins = (int)Math.Ceiling((remXp / xpPerHr) * 60.0);
                                minsToNext = Math.Max(0, mins);
                                readyToLevel = minsToNext == 0;
                                nextLvlUtc = nowUtc.AddMinutes(minsToNext.Value);
                            }
                        }

                        snap.SparringPitSlots.Add(new LiveSparringPitSlot
                        {
                            Index = idx,
                            Level = lvl,
                            HeroId = hid,
                            HeroName = hObj?.Name ?? "",
                            HeroGrade = hObj?.Grade ?? 0,
                            HeroLevel = hObj?.Level ?? 0,
                            HeroRarity = hObj?.Rarity ?? 0,
                            IsAutoLevelUp = autoUp,
                            TrainingStartUtc = startDt,
                            HoursInSlot = hrs,
                            MinutesToNextLevel = minsToNext,
                            ReadyToLevelUp = readyToLevel,
                            XpPerHour = xpPerHr,
                            NextLevelUtc = nextLvlUtc,
                        });
                    }
                    if (snap.SparringPitSlots.Count > 0)
                    {
                        snap.Village ??= new LiveVillageData();
                        snap.Village.SparringPitLevel = Math.Max(snap.Village.SparringPitLevel, snap.SparringPitSlots.Max(sl => sl.Level));
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"SparringPit: {ex.Message}"); }

        // 20. Live Faction Guardians (Academy.AcademyData.Guardians -> filled pairs 0..5 per Faction & Rarity)
        try
        {
            if (off.UserWrapper_Academy > 0 && off.AcademyWrapper_AcademyData > 0 && off.UserAcademyData_Guardians > 0
                && off.UserAcademyGuardiansData_SlotsByFraction > 0 && off.AcademyGuardiansRaritySlots_SlotsByRarity > 0)
            {
                ulong acWrap = mem.ReadUInt64(userWrapper + off.UserWrapper_Academy);
                ulong acData = acWrap >= 0x10000 ? mem.ReadUInt64(acWrap + off.AcademyWrapper_AcademyData) : 0;
                ulong gData = acData >= 0x10000 ? mem.ReadUInt64(acData + off.UserAcademyData_Guardians) : 0;
                if (gData >= 0x10000)
                {
                    var byFrac = mem.ReadDictionaryIntPointer(mem.ReadUInt64(gData + off.UserAcademyGuardiansData_SlotsByFraction), 32);
                    foreach (var (fracId, rarSlotsPtr) in byFrac)
                    {
                        if (fracId <= 0 || rarSlotsPtr < 0x10000) continue;
                        var byRar = mem.ReadDictionaryIntPointer(mem.ReadUInt64(rarSlotsPtr + off.AcademyGuardiansRaritySlots_SlotsByRarity), 16);
                        var rarCounts = new Dictionary<int, int>();
                        foreach (var (rarId, listPtr) in byRar)
                        {
                            if (rarId <= 0 || listPtr < 0x10000) continue;
                            int filled = 0;
                            foreach (ulong slotPtr in mem.ReadListPointers(listPtr, 10))
                            {
                                bool consumed = off.AcademyGuardiansSlot_Consumed > 0
                                    && mem.ReadBool(slotPtr + off.AcademyGuardiansSlot_Consumed)
                                    && mem.ReadBool(slotPtr + off.AcademyGuardiansSlot_Consumed + 1);
                                bool hasPair = off.AcademyGuardiansSlot_FirstHero > 0 && off.AcademyGuardiansSlot_SecondHero > 0
                                    && mem.ReadBool(slotPtr + off.AcademyGuardiansSlot_FirstHero)
                                    && mem.ReadBool(slotPtr + off.AcademyGuardiansSlot_SecondHero);
                                if (consumed || hasPair) filled++;
                            }
                            if (filled > 0) rarCounts[rarId] = Math.Min(5, filled);
                        }
                        if (rarCounts.Count > 0) snap.FactionGuardians[fracId] = rarCounts;
                    }
                }
            }
        }
        catch (Exception ex) { snap.Warnings.Add($"FactionGuardians: {ex.Message}"); }

        return snap;
    }
}
