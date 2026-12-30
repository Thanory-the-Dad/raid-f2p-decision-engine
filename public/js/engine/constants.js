// Core F2P Resource Economy Constants & Verified 2026 Benchmarks
// Grounded in Raid F2P Decision Engine Design & Non-Spender Resource Management Playbook

export const GEM_EQ = {
  ENERGY_PER_REFILL: 130,
  GEMS_PER_REFILL: 40,
  GEMS_PER_ENERGY: 40 / 130,          // 0.3077 Gems / Energy
  ENERGY_PER_MILLION_SILVER: 320,      // Spider 20 Super Raid ~100k silver / 32E -> 3,125 silver/E
  GEMS_PER_MILLION_SILVER: (320 * 40) / 130, // ~98.46 Gems / 1M Silver
  ANCIENT_SHARD: 81.8,                 // 900 / 11 shop rate
  VOID_SHARD: 220,                     // ~2.7x Ancient scarcity
  SACRED_SHARD: 800,                   // Conservative F2P floor (500 SR pts)
  PRIMAL_SHARD: 320,                   // Conservative F2P estimate
  LEG_TOME: 650,                       // Conservative vs 770-1,077 gem CT cost
  EPIC_TOME: 150,
  CHICKEN_5: 400,                      // ~1,300 E saved in Brutal 12-3
  OFF_EVENT_PENALTY_RATE: 0.30         // Conservative 30% forgone event penalty
};

export const SACRED_FUSION_FLOOR = 7; // 7 Sacreds × 500 = 3,500 Summon Rush floor

const TAG_LABEL_OVERRIDES = {
  block_damage: "Block Damage",
  unkillable: "Unkillable",
  block_debuffs: "Block Debuffs",
  block_buffs: "Block Buffs",
  aoe_dec_def: "AoE Dec DEF",
  dec_def: "Dec DEF",
  dec_atk: "Dec ATK",
  dec_spd: "Dec SPD",
  inc_spd: "Inc SPD",
  inc_acc: "Inc ACC",
  inc_res: "Inc RES",
  inc_def: "Inc DEF",
  inc_atk: "Inc ATK",
  tm_boost: "TM Boost",
  tm_control: "TM Control",
  cd_reset: "CD Reset",
  buff_extend: "Buff Extend",
  buff_strip: "Buff Strip",
  ally_attack: "Ally Attack",
  ally_atk: "Ally Attack",
  ally_protect: "Ally Protect",
  ally_prot: "Ally Protect",
  aoe_hp_burn: "AoE HP Burn",
  hp_burn: "HP Burn",
  aoe_nuke: "AoE Nuke",
  enemy_max_hp: "Enemy MAX HP",
  crowd_control: "Crowd Control",
  skill_lockout: "Skill Lockout",
  destroy_hp: "Destroy MAX HP",
  revive_tm_fill: "Revive TM Fill",
  self_unkillable: "Self Unkillable",
  self_block_damage: "Self Block Damage",
  single_block_damage: "Single-Target Block Damage",
  self_revive: "Self Revive",
  self_cd_reset: "Self CD Reset",
  self_veil: "Self Veil",
  self_heal: "Self Heal",
  single_block_buffs: "Single-Target Block Buffs"
};

export function formatTagLabel(tag) {
  const raw = String(tag || "").trim();
  if (!raw) return "";
  if (raw.includes("+")) return raw.split("+").map(p => formatTagLabel(p)).join(" + ");
  const key = raw.toLowerCase();
  if (TAG_LABEL_OVERRIDES[key]) return TAG_LABEL_OVERRIDES[key];
  return raw.replace(/_/g, " ").replace(/\b\w/g, m => m.toUpperCase());
}

export const SUMMON_RUSH_POINTS = {
  sacred: 500,
  primal: 200,
  void: 120,
  ancient: 20,
  mystery: 1
};

export const CHAMP_CHASE_EV = {
  // Expected Champion Chase points per shard from published drop rates
  // Ancient/Void: 1x (91.5% R=10, 8% E=250, 0.5% L=500) -> ~31.65 (Void higher: R=50, E=350, L=650 -> ~77.0)
  // Sacred: 1x (94% E=250, 6% L=500 -> 265), 2x (88% E=250, 12% L=500 -> 280)
  // Mystery: 1.4% Rare(10), rest 1 -> ~1.126
  normal: {
    ancient: 31.7,
    void: 77.0,
    sacred: 265.0,
    primal: 58.0,
    mystery: 1.126
  },
  twoX: {
    ancient: 54.1,
    void: 109.0,
    sacred: 280.0,
    primal: 102.0,
    mystery: 1.126
  },
  portal: {
    leg_affinity: 500,
    leg_void: 650,
    epic_affinity: 250,
    epic_void: 350,
    broadmaw: 350,
    relickeeper: 250,
    prism_crystal_avg: 300
  }
};

export const MERCY_TABLE = [
  {
    id: "anc_epic",
    label: "Ancient — Epic",
    field: "mercy_anc_epic",
    baseRate: 8,
    twoXRate: 16,
    trigger: 20,
    bonusPerShard: 2,
    guaranteed1x: 66,
    guaranteed2x: 62,
    alertAt: 18,
    rule: "Tracked independently from Legendary mercy."
  },
  {
    id: "anc_leg",
    label: "Ancient — Legendary",
    field: "mercy_anc_leg",
    baseRate: 0.5,
    twoXRate: 1.0,
    trigger: 200,
    bonusPerShard: 5,
    guaranteed1x: 220,
    guaranteed2x: 220,
    alertAt: 170,
    rule: "Hold near mercy (170+) for 1+1 Extra Legendary events."
  },
  {
    id: "void_epic",
    label: "Void — Epic",
    field: "mercy_void_epic",
    baseRate: 8,
    twoXRate: 16,
    trigger: 20,
    bonusPerShard: 2,
    guaranteed1x: 66,
    guaranteed2x: 62,
    alertAt: 18,
    rule: "Tracked independently from Void Legendary mercy."
  },
  {
    id: "void_leg",
    label: "Void — Legendary",
    field: "mercy_void_leg",
    baseRate: 0.5,
    twoXRate: 1.0,
    trigger: 200,
    bonusPerShard: 5,
    guaranteed1x: 220,
    guaranteed2x: 220,
    alertAt: 170,
    rule: "Hold near mercy (170+) for 2x Void or S-tier Void Progressive (smaller pool ~25% at 30x)."
  },
  {
    id: "sac_leg",
    label: "Sacred — Legendary",
    field: "mercy_sac_leg",
    baseRate: 6,
    twoXRate: 12,
    trigger: 12,
    bonusPerShard: 2,
    guaranteed1x: 59,
    guaranteed2x: 56,
    alertAt: 12,
    rule: "Primary Summon Rush currency (500 pts). Hold at 12+ for 1+1 Sacred between fusions."
  },
  {
    id: "pri_leg",
    label: "Primal — Legendary",
    field: "mercy_pri_leg",
    baseRate: 1,
    twoXRate: 2,
    trigger: 75,
    bonusPerShard: 1,
    guaranteed1x: 174,
    guaranteed2x: 173,
    alertAt: 65,
    rule: "Pulling a Primal Legendary does NOT reset your Primal Mythical mercy."
  },
  {
    id: "pri_myth",
    label: "Primal — Mythical",
    field: "mercy_pri_myth",
    baseRate: 0.5,
    twoXRate: 1.0,
    trigger: 200,
    bonusPerShard: 10,
    guaranteed1x: 210,
    guaranteed2x: 210,
    alertAt: 170,
    rule: "Strictly hold for 2x Mythical Primal weekends (verify Mythical rate is boosted). Note: Ayumilove lists +10%/shard (210 cap); early HH guides noted +1%/shard."
  }
];

export const DUNGEON_STAGES = [
  {
    stage: "Spider 10 Normal (Anomaly)",
    energy: 10,
    dtPPE: 1.013,
    ghPPE: 0.62,
    note: "Spider Tournament ONLY anomaly: ~80% 5* accessories (2nd highest Spider Tourney PPE after Stage 20). Weak for Gear Hunters (~60% Uncommon)."
  },
  {
    stage: "Normal Stage 16",
    energy: 14,
    dtPPE: 0.97,
    ghPPE: 0.765,
    note: "Strict early-game floor: eliminates Mystery Shards & Brews; ties Stage 20 on Gear Hunters PPE."
  },
  {
    stage: "Normal Stage 20",
    energy: 16,
    dtPPE: 1.113,
    ghPPE: 0.76,
    recommended: true,
    note: "Default F2P Fusion Standard: best overall PPE, 5-6* gear only (~27% 6*), supports solo+food."
  },
  {
    stage: "Normal Stage 24",
    energy: 18,
    dtPPE: 1.00,
    ghPPE: 0.71,
    note: "Only if needing better gear than Stage 20 while unable to clear Hard."
  },
  {
    stage: "Normal Stage 25",
    energy: 20,
    dtPPE: 0.92,
    ghPPE: 0.64,
    avoid: true,
    note: "Avoid for fusions: worst Gear Hunters efficiency (+913 E more per event vs Stage 20)."
  },
  {
    stage: "Hard Stage 10",
    energy: 20,
    dtPPE: 0.947,
    ghPPE: 0.675,
    note: "Surplus energy only (+13-18% energy surcharge): Mythical gear, Marius missions, 400 CvC pts/run, Turn Attack."
  }
];

export const CHAMP_TRAINING_BREAKPOINTS = [
  { rank: "1★ / 2★ Food", brews: "0 Brews (preserve)", brutal12_3: "0–1 Run", targetLvl: "Lvl 1 (or 6)", note: "Brewing 1★–2★ drains brews & silver unsustainably." },
  { rank: "3★ Food", brews: "1–2 Brews", brutal12_3: "2–3 Runs (2 runs 12-6 -> Lvl 10)", targetLvl: "Lvl 10–15", note: "Best points-per-brew before XP curve steepens." },
  { rank: "4★ Food", brews: "3–4 Brews", brutal12_3: "7 Runs", targetLvl: "Lvl 18–21", note: "1st brew = 24 pts, 2nd = 15, 3rd = 12, 4th = 9; 5th+ falls to 6 pts." },
  { rank: "5★ Food", brews: "5–6 Brews + 1 Common", brutal12_3: "12–13 Runs + 1 Common", targetLvl: "Lvl 23–25", note: "Yields ~132–144 bonus pts per 5★ food (~660–720 extra pts per 6★)." }
];

export const POTION_TARGETS = {
  arcane: { lesser: 80, greater: 108, superior: 12 },
  magic:  { lesser: 160, greater: 144, superior: 24 },
  spirit: { lesser: 160, greater: 144, superior: 24 },
  force:  { lesser: 160, greater: 144, superior: 24 },
  void:   { lesser: 160, greater: 144, superior: 24 }
};

export const BANK_CATALOG = {
  currencies: [
    { key: "gems", label: "Gems", source: "live_direct", min: 1500, target: 2000, unit: "", why: "Fusion energy bank (avoid 40-gem refills until Lvl 60 / 130 cap)" },
    { key: "silver_m", label: "Liquid Silver", source: "live_direct", min: 25, target: 45, unit: "M", why: "Covers 3× Gear Enhancement events during a fusion" },
    { key: "auto_battle_tickets", label: "Multi-Battle Attempts", source: "live_direct", min: 50, target: 200, unit: "", why: "Background Minotaur 15 / Dungeon Tournament runs" },
    { key: "inbox_refills", label: "Inbox Energy Refills", source: "manual", section: "inbox", min: 5, target: 15, unit: " pots", why: "Banked full-bar energy refills in Inbox (syncs live from Raid, or enter manually)" }
  ],
  shards: [
    { key: "shards_sacred", label: "Sacred Shards", source: "live_direct", min: SACRED_FUSION_FLOOR, target: 9, unit: "", why: "Core Summon Rush currency (500 SR pts each — 7 Sacreds = 3,500 SR floor)" },
    { key: "shards_void", label: "Void Shards", source: "live_direct", min: 15, target: 30, unit: "", why: "Hold for 2× Void or Fusion Champ Chase (120 SR pts)" },
    { key: "shards_ancient", label: "Ancient Shards", source: "live_direct", min: 40, target: 80, unit: "", why: "Hold for 2× Ancient or 1+1 near mercy (20 SR pts)" },
    { key: "shards_primal", label: "Primal Shards", source: "live_direct", min: 5, target: 15, unit: "", why: "Hold strictly for 2× Mythical Primal weekends (200 SR pts)" },
    { key: "shards_mystery", label: "Mystery Shards", source: "hybrid_mysteries", section: "mysteries", min: 1000, target: 1500, unit: "", why: "Flex Summon Rush points (1 pt each) + food fuel" },
    { key: "remnant_fragments", label: "Remnant Summon Fragments", source: "live_direct_opt", min: 100, target: 100, unit: "/100", why: "100 fragments = 1 Cursed City Remnant Summon (save for Champ Chase!)" },
    { key: "prism_crystals", label: "Prism Crystals (Summon Pool)", source: "live_direct_opt", min: 0, target: 40, unit: "", why: "Summon Pool currency (~35–40 per pull; unused crystals auto-pull when pool ends)" }
  ],
  upgradeVault: [
    { key: "books_myth", label: "Mythical Skill Tomes", source: "manual", section: "tomes", min: 2, target: 6, unit: "", why: "Hold for Personal Rewards CvC or core Mythicals" },
    { key: "books_leg", label: "Legendary Skill Tomes", source: "manual", section: "tomes", min: 10, target: 18, unit: "", why: "1 full Legendary = ~10–14 books (3,000 PR CvC pts each)" },
    { key: "books_epic", label: "Epic Skill Tomes", source: "manual", section: "tomes", min: 12, target: 24, unit: "", why: "1 full Epic = ~10–14 books (1,000 PR CvC pts each)" },
    { key: "books_rare", label: "Rare Skill Tomes", source: "manual", section: "tomes", min: 20, target: 40, unit: "", why: "Secret Room / Faction Wars Rares" },
    { key: "chickens_5", label: "5★ Chickens", source: "manual", section: "brews_chickens", min: 5, target: 10, unit: "", why: "5× 5★ Chickens = 1 instant 6★ during Champion Training" },
    { key: "chickens_4", label: "4★ Chickens", source: "manual", section: "brews_chickens", min: 12, target: 25, unit: "", why: "Builds 5★ food rapidly during Champion Training" },
    { key: "chickens_3", label: "3★ Chickens", source: "manual", section: "brews_chickens", min: 20, target: 40, unit: "", why: "Level 3★ food to 10–15 before ranking up for CT points" },
    { key: "brews_total", label: "XP Brews (All Affinities)", source: "manual", section: "brews_chickens", min: 250, target: 500, unit: "", why: "Food leveling fuel during Champion Training events" }
  ],
  foodPipeline: [
    { key: "food_2_max", label: "Maxed 2★ Food (Lvl 20)", source: "hybrid_direct", section: "food", min: 12, target: 24, unit: "", why: "Ready to rank up to 3★ food (needs 2× 2★ fodder each)" },
    { key: "food_3_max", label: "Maxed 3★ Food (Lvl 30)", source: "hybrid_direct", section: "food", min: 8, target: 15, unit: "", why: "Ready to rank up to 4★ food during Champion Training (needs 3× 3★ fodder)" },
    { key: "food_4_max", label: "Maxed 4★ Food (Lvl 40)", source: "hybrid_direct", section: "food", min: 5, target: 10, unit: "", why: "Ready to rank up to 5★ food — keep all 5 Sparring Pit slots running 4★s!" },
    { key: "food_5_ready", label: "5★ Food Champs Ready", source: "hybrid_direct", section: "food", min: 5, target: 10, unit: "", why: "Combine with 5★ Chickens (5 total = 1 instant 6★; level to 23–25 before feeding in CT)" }
  ],
  keys: [
    { key: "cb_keys_remaining", label: "Demon Lord CB Keys", source: "live_direct", min: 0, target: 2, unit: "/2", spendDown: true, why: "Regenerates 1 every 6h — spend daily for UNM+NM double chests" },
    { key: "hydra_keys_remaining", label: "Hydra Keys (Weekly)", source: "live_direct", min: 0, target: 3, unit: "/3", spendDown: true, why: "Resets Wednesday 13:00 UTC — save 1 late-week for Adv Quest" },
    { key: "chimera_keys_remaining", label: "Chimera Keys (Weekly)", source: "live_direct", min: 0, target: 2, unit: "/2", spendDown: true, why: "Opens Friday 11:30 UTC — supports Quick Battle" },
    { key: "dt_gold_keys_today", label: "Doom Tower Gold Keys", source: "live_direct", min: 0, target: 10, unit: "/10", spendDown: true, why: "Strictly 10/day max (no rollover; vanish at 00:00 UTC)" },
    { key: "dt_silver_keys_today", label: "Doom Tower Silver Keys", source: "live_direct", min: 0, target: 10, unit: "/10", spendDown: true, why: "Strictly 10/day max (farm cleared Hard Boss / Lethal mats)" },
    { key: "fw_keys_total", label: "Faction Wars Crypt Keys (Today)", source: "live_direct_opt", min: 0, target: 18, unit: "/18", spendDown: true, why: "Live unspent keys across today's open crypts (includes +6 Adv Quest bonus)" },
    { key: "iron_twins_keys", label: "Fortress (Iron Twins) Keys", source: "live_direct_opt", min: 0, target: 6, unit: "/6", spendDown: true, why: "6 free keys daily — NEVER miss Sunday Void 2× rewards!" },
    { key: "cursed_city_keys", label: "Cursed City Keys", source: "live_direct_opt", min: 0, target: 8, unit: "/8", spendDown: true, why: "Daily Sintranos keys — park stage-clear Energy tiles for fusions!" },
    { key: "distorted_energy", label: "Distorted Energy (Grim Forest)", source: "live_direct_opt", min: 0, target: 30, unit: "/30", spendDown: true, why: "Grim Forest exploration energy (safe Weekend Triage skip)" },
    { key: "abyss_keys", label: "Abyss Keys (Grim Forest)", source: "live_direct_opt", min: 0, target: 3, unit: "/3", spendDown: true, why: "Grim Forest boss keys (3 max)" },
    { key: "arena_tokens", label: "Classic Arena Tokens", source: "live_direct_opt", min: 0, target: 10, unit: "/10", spendDown: true, why: "Stay in Gold V for weekly chests & Great Hall medals" },
    { key: "tta_tokens", label: "Tag Arena Tokens", source: "live_direct_opt", min: 0, target: 10, unit: "/10", spendDown: true, why: "Funds weekly 300 Energy & biweekly Void Shard in Bazaar" },
    { key: "live_arena_tokens", label: "Live Arena Tokens", source: "live_direct_opt", min: 0, target: 5, unit: "/5", spendDown: true, why: "35 wins/chest = ~3–4 Primal Shards/month" }
  ],
  soulsAndAscension: [
    { key: "soulstone_mortal", label: "Mortal Soulstones", source: "live_direct_opt", min: 30, target: 80, unit: "", why: "Hold for 2× Soulstone or Soul Chase / Deck of Fate events" },
    { key: "soulstone_immortal", label: "Immortal Soulstones", source: "live_direct_opt", min: 5, target: 15, unit: "", why: "High Soul Chase & Deck of Fate point value — never pull off-event" },
    { key: "soulstone_eternal", label: "Eternal Soulstones", source: "live_direct_opt", min: 1, target: 3, unit: "", why: "Massive event currency (hold strictly for 2× / guaranteed Deck events)" },
    { key: "prism_jewels", label: "Prism Jewels (Soul Pool)", source: "live_direct_opt", min: 0, target: 40, unit: "", why: "Soul Summon Pool currency (Altar of Souls limited pool)" },
    { key: "soul_coins_mortal", label: "Mortal Soul Coins", source: "live_direct_opt", min: 1000, target: 5000, unit: "", why: "1,000 coins = 1 Mortal Soulstone in Soul Merchant" },
    { key: "soul_coins_immortal", label: "Immortal Soul Coins", source: "live_direct_opt", min: 1000, target: 3000, unit: "", why: "1,000 coins = 1 Immortal Soulstone or Soul Essence" },
    { key: "soul_coins_eternal", label: "Eternal Soul Coins", source: "live_direct_opt", min: 1000, target: 2000, unit: "", why: "Save for Eternal Soulstones or 5★–6★ Split Souls in Merchant" },
    { key: "essence_immortal", label: "Immortal Soul Essence", source: "live_direct_opt", min: 40, target: 100, unit: "", why: "Buy 1★–4★ Split Souls for key Clan Boss / Hydra / Arena champs" },
    { key: "essence_eternal", label: "Eternal Soul Essence", source: "live_direct_opt", min: 100, target: 300, unit: "", why: "Buy 5★–6★ Split Souls (huge Brimstone / Crushing Rend spike)" },
    { key: "oil_lesser", label: "Sand Devil Lesser Oil", source: "live_direct_opt", min: 200, target: 500, unit: "", why: "Gear Ascension (save for Gear Ascension Tournaments)" },
    { key: "oil_greater", label: "Sand Devil Greater Oil", source: "live_direct_opt", min: 50, target: 150, unit: "", why: "Mid-tier Artifact Ascension" },
    { key: "oil_superior", label: "Sand Devil Superior Oil", source: "live_direct_opt", min: 20, target: 60, unit: "", why: "Rank 6 Artifact Ascension" },
    { key: "extract_lesser", label: "Shogun Lesser Extract", source: "live_direct_opt", min: 200, target: 500, unit: "", why: "Accessory Ascension (Rings/Amulets/Banners)" },
    { key: "extract_greater", label: "Shogun Greater Extract", source: "live_direct_opt", min: 50, target: 150, unit: "", why: "Mid-tier Accessory Ascension" },
    { key: "extract_superior", label: "Shogun Superior Extract", source: "live_direct_opt", min: 20, target: 60, unit: "", why: "Max-tier Accessory Ascension" }
  ],
  forgeAndClan: [
    { key: "magisteel", label: "Magisteel", source: "live_direct_opt", min: 1000, target: 5000, unit: "", why: "Craft Perception/Resilience during PR CvC & silver crunches" },
    { key: "mythical_dust", label: "Mythical Dust / Chaos Powder", source: "live_direct_opt", min: 50, target: 200, unit: "", why: "Rerolling top-tier Ascended gear bonuses" },
    { key: "alliance_coin", label: "Clan Gold", source: "live_direct_opt", min: 1000, target: 3000, unit: "", why: "Buy weekly 1,000 Energy, Void Shards & Relic mats on Tuesday" },
    { key: "tta_gold_bars", label: "Tag Arena Gold Bars", source: "live_direct_opt", min: 1200, target: 4000, unit: "", why: "Buy weekly 300 Energy (1,000 bars) & biweekly Void Shard / Ancient" },
    { key: "arena_medals_gold", label: "Classic Arena Gold Medals", source: "live_direct_opt", min: 400, target: 1000, unit: "", why: "Upgrade Great Hall ACC / RES / C.DMG nodes (massive account-wide stats!)" },
    { key: "corehammer", label: "Corehammers", source: "live_direct_opt", min: 10, target: 30, unit: "", why: "High-tier Forge crafting & PR CvC points (syncs live from Raid)" }
  ]
};

export const ADVANCED_QUEST_PLAYBOOK = [
  {
    id: "aq-live-arena",
    quest: "Win 1 Live Arena Battle",
    bypass: "Queue during open 4h UTC windows (00-04, 06-10, 12-16, 18-22 UTC). Matchmaking trends ~50% and serves bots after losses; Friendly Battles count for participation quests.",
    rerollPriority: "#1 Reroll Target on busy days or conflicting schedules",
    estMinutes: 6
  },
  {
    id: "aq-silver-keys",
    quest: "Use 5 Silver Keys in Doom Tower",
    bypass: "Only victories consume Silver Keys. If blocked on Hard bosses, drop to DT Normal Floor 10 and Super-Raid 5 times effortlessly.",
    rerollPriority: "Never reroll (<2 min solve)",
    estMinutes: 2
  },
  {
    id: "aq-cb-rare",
    quest: "Fight Demon Lord with a Rare",
    bypass: "Never break UNM/NM speed tunes. After top chests are secured, spend 4th daily key on Easy/Normal Clan Boss with one Level 1 Rare.",
    rerollPriority: "Reroll only if all 4 keys are needed for UNM+NM",
    estMinutes: 2
  },
  {
    id: "aq-fw-rare",
    quest: "Beat FW Stage w/ Rare / Use 12 Crypt Keys",
    bypass: "Clear Stage 1 of any open crypt with 1 carry + 1 Level 1 Rare (1 key). 'Use 12 Crypt Keys' even counts defeats.",
    rerollPriority: "Never reroll (1 min solve)",
    estMinutes: 2
  },
  {
    id: "aq-autosell-trap",
    quest: "Win 3 Artifacts / Sell 5 Artifacts",
    bypass: "WARNING: Multi-Battle Auto-Sell does NOT count! Toggle Auto-Sell OFF for 3 quick dungeon runs, then manually sell 5 junk pieces.",
    rerollPriority: "Never reroll — just pause Auto-Sell",
    estMinutes: 2
  },
  {
    id: "aq-tta-affinity",
    quest: "Tag Team Arena (Single / 4 Affinities)",
    bypass: "You only need to FIGHT, not win. Slot throwaway champs matching the affinity condition into Round 1 of a 3v3 match.",
    rerollPriority: "Never reroll (30s solve)",
    estMinutes: 1
  },
  {
    id: "aq-sd-hydra-chimera",
    quest: "Sand Devil / Shogun 15+ (3 Wins) or Hydra/Chimera Key",
    bypass: "Save 1 Hydra & 1 Chimera key until late week specifically for this slot; Chimera supports Quick Battle. SD/Shogun 15 costs ~48-60E (net positive vs 130E completion bonus).",
    rerollPriority: "#2 Reroll Target if unable to clear Stage 15 or holding Clash keys",
    estMinutes: 6
  }
];

export const DT_HARD_ROT1_MILESTONES = [
  { floor: 50,  label: "F50 Borgoth — Epic Skill Tome",        gemEq: 150, type: "epic_tome" },
  { floor: 60,  label: "F60 Agreth — Void Shard",              gemEq: 220, type: "void" },
  { floor: 70,  label: "F70 Ethlen — Epic Skill Tome",         gemEq: 150, type: "epic_tome" },
  { floor: 80,  label: "F80 Gryphon — Legendary Skill Tome",   gemEq: 650, type: "leg_tome" },
  { floor: 90,  label: "F90 Nether Spider — Void Shard",       gemEq: 220, type: "void" },
  { floor: 100, label: "F100 Borgoth — Legendary Skill Tome",  gemEq: 650, type: "leg_tome" },
  { floor: 110, label: "F110 Eternal — Sacred Shard #1",       gemEq: 800, type: "sacred" },
  { floor: 119, label: "F119 Wave — 5★ Chicken",               gemEq: 400, type: "chicken5" },
  { floor: 120, label: "F120 Sorath — Sacred Shard #2",        gemEq: 800, type: "sacred" }
];

// Rotation 1 (Frost Spider / Sorath) Secret Rooms — 0 Gold Keys required!
// Each Rotation 1 room includes structured filter rules for live roster eligibility badges.
export const DT_SECRET_ROOMS = {
  1: {
    name: "Rotation 1: Frost Spider (Sorath)",
    normal: [
      { id: "n1",  room: 1,  unlockFloor: 14,  condition: "Rare Champions Only", filter: { rarity: "Rare" } },
      { id: "n2",  room: 2,  unlockFloor: 24,  condition: "Banner Lords Faction Only", filter: { faction: "Banner Lords" } },
      { id: "n3",  room: 3,  unlockFloor: 34,  condition: "Attack Champions Only", filter: { type: "attack" } },
      { id: "n4",  room: 4,  unlockFloor: 44,  condition: "Magic Affinity Champions Only", filter: { affinity: "Magic" } },
      { id: "n5",  room: 5,  unlockFloor: 54,  condition: "Epic Champions Only", filter: { rarity: "Epic" } },
      { id: "n6",  room: 6,  unlockFloor: 64,  condition: "Spirit Affinity Champions Only", filter: { affinity: "Spirit" } },
      { id: "n7",  room: 7,  unlockFloor: 74,  condition: "Skinwalkers Faction Only", filter: { faction: "Skinwalkers" } },
      { id: "n8",  room: 8,  unlockFloor: 84,  condition: "HP Champions Only", filter: { type: "hp" } },
      { id: "n9",  room: 9,  unlockFloor: 94,  condition: "Dwarves Faction Only", filter: { faction: "Dwarves" } },
      { id: "n10", room: 10, unlockFloor: 104, condition: "Force Affinity Champions Only", filter: { affinity: "Force" } },
      { id: "n11", room: 11, unlockFloor: 114, condition: "Sacred Order Faction Only", filter: { faction: "Sacred Order" } },
      { id: "n12", room: 12, unlockFloor: 119, condition: "Void Affinity Champions Only", filter: { affinity: "Void" } }
    ],
    hard: [
      { id: "h1",  room: 1,  unlockFloor: 14,  condition: "Epic Champions Only", filter: { rarity: "Epic" } },
      { id: "h2",  room: 2,  unlockFloor: 24,  condition: "Dark Elves Faction Only", filter: { faction: "Dark Elves" } },
      { id: "h3",  room: 3,  unlockFloor: 34,  condition: "Defense Champions Only", filter: { type: "defense" } },
      { id: "h4",  room: 4,  unlockFloor: 44,  condition: "Epic Lizardmen Champions Only", filter: { rarity: "Epic", faction: "Lizardmen" } },
      { id: "h5",  room: 5,  unlockFloor: 54,  condition: "Rare Attack Champions Only", filter: { rarity: "Rare", type: "attack" } },
      { id: "h6",  room: 6,  unlockFloor: 64,  condition: "Support Champions Only", filter: { type: "support" } },
      { id: "h7",  room: 7,  unlockFloor: 74,  condition: "High Elves Faction Only", filter: { faction: "High Elves" } },
      { id: "h8",  room: 8,  unlockFloor: 84,  condition: "Epic Spirit Affinity Champions Only", filter: { rarity: "Epic", affinity: "Spirit" } },
      { id: "h9",  room: 9,  unlockFloor: 94,  condition: "Demonspawn Faction Only", filter: { faction: "Demonspawn" } },
      { id: "h10", room: 10, unlockFloor: 104, condition: "HP Champions Only", filter: { type: "hp" } },
      { id: "h11", room: 11, unlockFloor: 114, condition: "Epic Undead Hordes Champions Only", filter: { rarity: "Epic", faction: "Undead Hordes" } },
      { id: "h12", room: 12, unlockFloor: 119, condition: "Void Champions Only", filter: { affinity: "Void" } }
    ]
  },
  2: {
    name: "Rotation 2: Eternal Dragon (Iragoth)",
    normal: Array.from({ length: 12 }, (_, i) => ({ id: `n${i + 1}`, room: i + 1, unlockFloor: i === 11 ? 119 : (i + 1) * 10 + 4, condition: `Normal Secret Room ${i + 1}` })),
    hard:   Array.from({ length: 12 }, (_, i) => ({ id: `h${i + 1}`, room: i + 1, unlockFloor: i === 11 ? 119 : (i + 1) * 10 + 4, condition: `Hard Secret Room ${i + 1}` }))
  },
  3: {
    name: "Rotation 3: Dark Fae (Astranyx)",
    normal: Array.from({ length: 12 }, (_, i) => ({ id: `n${i + 1}`, room: i + 1, unlockFloor: i === 11 ? 119 : (i + 1) * 10 + 4, condition: `Normal Secret Room ${i + 1}` })),
    hard:   Array.from({ length: 12 }, (_, i) => ({ id: `h${i + 1}`, room: i + 1, unlockFloor: i === 11 ? 119 : (i + 1) * 10 + 4, condition: `Hard Secret Room ${i + 1}` }))
  }
};

// All 8 Doom Tower Boss mechanics & roster team-builder blueprints
export const DOOM_TOWER_BOSS_SPECS = {
  magma_dragon: {
    id: "magma_dragon",
    name: "Kuldath the Magma Dragon",
    shortName: "Magma Dragon",
    mechanic: "Massive AoE damage + Hex/Burn threat; immune to Stun/Freeze/Sleep/TM drop — MUST be controlled with Provoke!",
    keyCounter: "Provoke lock (100% uptime) + Decrease ATK + HP Burn / Poison / Hex DPS + Cleanse/Heal.",
    avoid: "Turn Meter drop champions (immune) and squishy glass cannons without Decrease ATK.",
    slots: [
      { role: "Provoke Lock Tank", tags: ["provoke", "ally_prot", "shield"] },
      { role: "Decrease ATK + Debuffer", tags: ["dec_atk", "dec_def", "weaken"] },
      { role: "Primary Boss DPS (Burn/Poison)", tags: ["hp_burn", "poison", "enemy_max_hp", "aoe_nuke"], dpsOnly: true },
      { role: "Cleanse / Block Debuffs / Heal", tags: ["cleanse", "block_debuffs", "heal"] },
      { role: "Revive / Sustain / Secondary DPS", tags: ["revive", "heal", "leech", "hp_burn"] }
    ]
  },
  nether_spider: {
    id: "nether_spider",
    name: "Agreth the Nether Spider",
    shortName: "Nether Spider",
    mechanic: "Spiderlings counterattack EVERY AoE hit and heal Agreth + flood your team with Poisons.",
    keyCounter: "Fast AoE Cleanse + Heal + HP Burn / Single-Target nukes (or AoE one-shot/Freeze spiderlings + Heal Reduction).",
    avoid: "Weak multi-hit AoEs that fail to kill spiderlings — they trigger non-stop counterattack heals!",
    slots: [
      { role: "AoE Cleanser (Critical!)", tags: ["cleanse", "block_debuffs", "heal"] },
      { role: "Secondary Cleanse / Revive / Heal", tags: ["revive", "heal", "cleanse", "veil"] },
      { role: "HP Burn Carry (Safe AoE Burn)", tags: ["hp_burn", "weaken", "enemy_max_hp"], dpsOnly: true },
      { role: "Single-Target / Max HP Boss DPS", tags: ["enemy_max_hp", "poison", "dec_def"], dpsOnly: true },
      { role: "Sustain / Shield / Heal Reduction", tags: ["shield", "ally_prot", "heal", "block_buffs"] }
    ]
  },
  scarab_king: {
    id: "scarab_king",
    name: "Borgoth the Scarab King",
    shortName: "Scarab King (Borgoth)",
    mechanic: "90% direct-damage reduction until Shield/MAX HP is destroyed; counterattacks & Provokes anyone attacking WITHOUT a Shield!",
    keyCounter: "100% Shield uptime (AoE Shielder + Buff Extender or Bloodshield rings) + Destroy MAX HP / Poisons / HP Burn + TM Drop.",
    avoid: "Fast champs outrunning your Shielder without Bloodshield rings — they trigger infinite counter-provokes!",
    slots: [
      { role: "AoE Shielder (Core!)", tags: ["shield", "ally_prot"], borgothRole: "shielder" },
      { role: "Buff Extender / Sustain", tags: ["buff_extend", "heal", "cleanse", "block_damage"], borgothRole: "buff_extender" },
      { role: "DR Bypass (Poison / HP Burn)", tags: ["hp_burn", "poison"], dpsOnly: true, borgothRole: "dr_bypass" },
      { role: "TM Control / Destroy MAX HP", tags: ["tm_drop", "dec_spd", "enemy_max_hp", "tm_boost"], borgothRole: "tm_control" },
      { role: "High-RES Reviver / Sustain Anchor", tags: ["revive", "veil", "heal", "cleanse"], borgothRole: "sustain" }
    ]
  },
  frost_spider: {
    id: "frost_spider",
    name: "Sorath the Frost Spider",
    shortName: "Frost Spider (Sorath)",
    mechanic: "Revives endlessly UNLESS killed while under HP Burn or by a Block Revive hit; high RES without HP Burn active.",
    keyCounter: "Reliable HP Burn (required!) + Cleanse/Block Debuffs for Freeze + Revive/Sustain.",
    avoid: "Bringing zero HP Burn or Block Revive — Sorath will revive forever at 50% HP.",
    slots: [
      { role: "HP Burn Specialist (Mandatory!)", tags: ["hp_burn"], dpsOnly: true },
      { role: "Backup HP Burn / Debuffer", tags: ["hp_burn", "dec_def", "weaken", "dec_atk"] },
      { role: "Cleanse / Block Debuffs (Freeze)", tags: ["cleanse", "block_debuffs", "heal"] },
      { role: "Reviver / Sustain Support", tags: ["revive", "veil", "heal", "shield"] },
      { role: "Wave Control / Secondary DPS", tags: ["aoe_nuke", "poison", "stun", "enemy_max_hp"] }
    ]
  },
  celestial_griffin: {
    id: "celestial_griffin",
    name: "Grythion the Celestial Griffin",
    shortName: "Celestial Griffin",
    mechanic: "Strips all buffs every few turns, transfers debuffs back onto your team, and punishes TM boosts/drops.",
    keyCounter: "Raw Tanky DPS + Passive/Active Healers + Decrease ATK/DEF timed AFTER strip (avoid spamming buffs before strip!).",
    avoid: "Turn Meter manipulation (triggers boss counter-scaling) and buff-heavy glass cannons.",
    slots: [
      { role: "Tanky Boss DPS #1", tags: ["enemy_max_hp", "hp_burn", "aoe_nuke", "dec_def"], dpsOnly: true },
      { role: "Tanky Boss DPS #2 / Poison", tags: ["poison", "weaken", "aoe_nuke", "hp_burn"], dpsOnly: true },
      { role: "Decrease ATK / Sustain Tank", tags: ["dec_atk", "ally_prot", "leech", "heal"] },
      { role: "Cleanse / Pure Healer", tags: ["cleanse", "heal", "veil"] },
      { role: "Reviver / Anchor", tags: ["revive", "heal", "shield"] }
    ]
  },
  eternal_dragon: {
    id: "eternal_dragon",
    name: "Iragoth the Eternal Dragon",
    shortName: "Eternal Dragon",
    mechanic: "Puts ALL skills on max cooldown and strips buffs; spawns Eternal Priest that boosts boss if left unchecked.",
    keyCounter: "Strong A1 DPS/Healers + High RES Cleanser/Reviver + Block Active Skills / Decrease ATK + Kill Priest fast.",
    avoid: "Champions who rely exclusively on long-cooldown A2/A3 skills with zero RES.",
    slots: [
      { role: "Strong A1 DPS / Burn Carry", tags: ["hp_burn", "poison", "aoe_nuke"], dpsOnly: true },
      { role: "Secondary DPS / Dec DEF", tags: ["dec_def", "weaken", "enemy_max_hp", "aoe_nuke"], dpsOnly: true },
      { role: "Decrease ATK / Block Skills", tags: ["dec_atk", "block_buffs", "provoke"] },
      { role: "High-RES Cleanser / Healer", tags: ["cleanse", "heal", "block_debuffs"] },
      { role: "High-RES Reviver / Sustain", tags: ["revive", "veil", "heal", "shield"] }
    ]
  },
  bommal: {
    id: "bommal",
    name: "Bommal the Dreadhorn",
    shortName: "Bommal the Dreadhorn",
    mechanic: "Spawns Dreadbombs on TM drops & buff strips; Freeze cuts Dreadbomb damage in half! High RES or Solo Regen counters.",
    keyCounter: "Freeze / Decrease ACC / High-RES Healers & Revivers (or Burangiri/Lady Annabelle/Samar solo) + zero TM drops.",
    avoid: "Turn Meter drop champions (spawns extra Dreadbombs!) and removing Bommal's buffs carelessly.",
    slots: [
      { role: "Reviver / Heavy Healer #1", tags: ["revive", "heal", "veil"] },
      { role: "Block Damage / Sustain Anchor", tags: ["block_damage", "unkillable", "heal", "cleanse"] },
      { role: "Ally Protect / Shield / Freeze", tags: ["ally_prot", "shield", "freeze", "dec_atk"] },
      { role: "Passive / Burn Boss DPS", tags: ["hp_burn", "poison", "weaken"], dpsOnly: true },
      { role: "Cleanse / Backup Heal / DPS", tags: ["cleanse", "heal", "revive", "enemy_max_hp"] }
    ]
  },
  dark_fae: {
    id: "dark_fae",
    name: "Astranyx the Dark Fae",
    shortName: "Dark Fae (Astranyx)",
    mechanic: "Clones your ENTIRE team at start of Boss wave — treat it like an Arena speed nuke into boss Turn Meter lock!",
    keyCounter: "Fast Speed Lead + TM Boost → AoE Dec DEF → AoE Nuke (wipe all 5 clones Turn 1!) → TM Lock Boss (Alure/Armiger/Deacon).",
    avoid: "Unkillable/Stoneskin tanks or super-tanky revivers that your own nuker can't one-shot as clones!",
    slots: [
      { role: "Fast Speed Lead / TM Booster", tags: ["tm_boost", "inc_spd", "dec_spd"] },
      { role: "AoE Decrease DEF / Control", tags: ["aoe_dec_def", "dec_def", "stun", "fear"] },
      { role: "Primary AoE Clone-Wipe Nuker", tags: ["aoe_nuke"], dpsOnly: true },
      { role: "Boss Turn Meter Lock (Alure/Armiger)", tags: ["tm_drop", "dec_spd", "enemy_max_hp"] },
      { role: "Secondary Nuke / TM Drop", tags: ["tm_drop", "aoe_nuke", "weaken", "enemy_max_hp"], dpsOnly: true }
    ]
  }
};

// Exact Boss schedule by Rotation (1, 2, 3) across Floors 10–120
export const DOOM_TOWER_BOSS_SCHEDULE = {
  1: [
    { floor: 10,  bossId: "magma_dragon" },
    { floor: 20,  bossId: "nether_spider" },
    { floor: 30,  bossId: "scarab_king" },
    { floor: 40,  bossId: "frost_spider" },
    { floor: 50,  bossId: "scarab_king" },
    { floor: 60,  bossId: "nether_spider" },
    { floor: 70,  bossId: "frost_spider" },
    { floor: 80,  bossId: "magma_dragon" },
    { floor: 90,  bossId: "nether_spider" },
    { floor: 100, bossId: "scarab_king" },
    { floor: 110, bossId: "magma_dragon" },
    { floor: 120, bossId: "frost_spider" }
  ],
  2: [
    { floor: 10,  bossId: "magma_dragon" },
    { floor: 20,  bossId: "nether_spider" },
    { floor: 30,  bossId: "celestial_griffin" },
    { floor: 40,  bossId: "eternal_dragon" },
    { floor: 50,  bossId: "nether_spider" },
    { floor: 60,  bossId: "magma_dragon" },
    { floor: 70,  bossId: "celestial_griffin" },
    { floor: 80,  bossId: "eternal_dragon" },
    { floor: 90,  bossId: "celestial_griffin" },
    { floor: 100, bossId: "magma_dragon" },
    { floor: 110, bossId: "nether_spider" },
    { floor: 120, bossId: "eternal_dragon" }
  ],
  3: [
    { floor: 10,  bossId: "bommal" },
    { floor: 20,  bossId: "scarab_king" },
    { floor: 30,  bossId: "celestial_griffin" },
    { floor: 40,  bossId: "dark_fae" },
    { floor: 50,  bossId: "bommal" },
    { floor: 60,  bossId: "scarab_king" },
    { floor: 70,  bossId: "celestial_griffin" },
    { floor: 80,  bossId: "dark_fae" },
    { floor: 90,  bossId: "bommal" },
    { floor: 100, bossId: "scarab_king" },
    { floor: 110, bossId: "celestial_griffin" },
    { floor: 120, bossId: "dark_fae" }
  ]
};

// Known Borgoth (Scarab King) specialist roles for roster-backed team building
export const BORGOTH_CHAMPS = {
  "miscreated monster": { roles: ["shielder"], kit: "Huge 3-turn AoE Shield (A2) + Ally Protect + Continuous Heal", priority: 100 },
  "valkyrie":           { roles: ["shielder"], kit: "Massive DEF-based AoE Shield + Counterattack", priority: 100 },
  "melga steelgirdle":  { roles: ["shielder", "revive"], kit: "AoE Shield + Continuous Heal + Revive", priority: 95 },
  "lodric falconheart": { roles: ["shielder"], kit: "2-turn cooldown AoE Shield (100% uptime)", priority: 95 },
  "metalshaper":        { roles: ["shielder"], kit: "2-turn cooldown AoE Shield (100% uptime)", priority: 92 },
  "tagoar":             { roles: ["shielder", "revive"], kit: "AoE Shield + Increase SPD + Heal + Full Revive", priority: 88 },
  "demytha":            { roles: ["buff_extender", "sustain"], kit: "Extends Shields by +1 turn (A2) + Continuous Heal + Block Damage", priority: 98 },
  "geomancer":          { roles: ["dr_bypass", "tm_control"], kit: "HP Burn + Passive Reflect bypasses Borgoth 90% DR + Turn Meter steal (A3)", priority: 100 },
  "fayne":              { roles: ["dr_bypass", "debuff"], kit: "Spirit (Strong vs Force) • Poisons bypass 90% DR + Dec ATK/DEF + Weaken", priority: 94 },
  "fahrakin the fat":   { roles: ["dr_bypass"], kit: "Spirit (Strong vs Force) • HP Burn + Poisons + Ally Attack (only when shielded!)", priority: 86 },
  "kael":               { roles: ["dr_bypass"], kit: "Poisons bypass 90% direct-damage reduction", priority: 72 },
  "erinyes":            { roles: ["dr_bypass"], kit: "Poisons + Debuff Extension (5★ Lvl 50 backup)", priority: 60 },
  "deacon armstrong":   { roles: ["tm_control", "speed_lead"], kit: "Spirit • 19% SPD Aura + AoE TM Boost/Drop + Leech + Dec DEF", priority: 98 },
  "high khatun":        { roles: ["tm_control", "speed_lead"], kit: "Spirit • 19% SPD Aura + Decrease SPD + TM Control", priority: 80 },
  "alure":              { roles: ["tm_control"], kit: "A1 3-hit 75% Turn Meter Lock", priority: 100 },
  "armiger":            { roles: ["tm_control", "destroy_hp"], kit: "A1 30% TM drop + Enemy MAX HP A2 (Destroy set classic)", priority: 94 },
  "coldheart":          { roles: ["tm_control", "destroy_hp"], kit: "100% TM deplete + Enemy MAX HP nuke", priority: 96 },
  "dorothy gale":       { roles: ["sustain", "revive", "tank_anchor"], kit: "Spirit • Massive HP/DEF anchor + Revive + Heal + Support", priority: 95 },
  "mavara the web diviner": { roles: ["sustain", "res_anchor"], kit: "High-RES support anchor (resists Borgoth Provoke/Buff Strip)", priority: 92 },
  "pelops the victor":  { roles: ["tank_anchor"], kit: "Spirit (Strong vs Force) • High-HP tank anchor for Golden Elixir/Bloodshield", priority: 90 },
  "valeria":            { roles: ["sustain", "tank_anchor"], kit: "Fast, high-RES/ACC Legendary Support anchor", priority: 88 },
  "rector drath":       { roles: ["res_aura", "revive", "sustain"], kit: "+55 RES Aura in all battles (cuts RES target from 300 to 245!) + Veil + Heal + Revive", priority: 96 },
  "warcaster":          { roles: ["sustain"], kit: "Block Damage protection", priority: 70 },
  "mithrala lifebane":  { roles: ["solo_poison", "shielder", "sustain"], kit: "Premier Scarab Soloer (A1 Poison + Self-Shield + High RES via ACC)", priority: 100 },
  "vergis":             { roles: ["solo_tank"], kit: "Premier Scarab Soloer (Self-Shield + Passive Heal in Destroy set)", priority: 100 },
  "urost the soulcage": { roles: ["solo_poison"], kit: "Premier Scarab Soloer (Passive Poisons when hit)", priority: 100 },
  "orn":                { roles: ["solo_poison"], kit: "Regen/Immortal Poison Soloer", priority: 98 },
  "venomage":           { roles: ["solo_poison", "dr_bypass"], kit: "Poisons + Heal Reduction + Passive Damage Mitigation", priority: 96 },
  "toragi the frog":    { roles: ["solo_poison", "shielder"], kit: "Shield + Passive Poisons when hit", priority: 95 },
  "thor faehammer":     { roles: ["destroy_hp", "nuker"], kit: "High multi-hit damage dealer (ideal carrier for Lifedrain gemstone to shred Boss MAX HP)", priority: 92 }
};

export const REPEATABLE_CC_FUSIONS = {
  broadmaw: {
    name: "Broadmaw",
    affinity: "Void",
    ccPoints: 350,
    reqLabel: "4× 3★ Lvl 30 Ascended Rares",
    efficiencyNote: "BEST F2P Champ Chase farm: +100 more pts than Relickeeper AND cheaper (3★ Lvl 30 vs 4★ Lvl 40)!",
    ingredients: [
      { name: "Huntress",   source: "TTA Bazaar (Gold Bars) / Void Shards" },
      { name: "Bloodhorn",  source: "TTA Bazaar (Gold Bars) / Void Shards" },
      { name: "Arbalester", source: "Uncommon Sub-Fusion (+50 CC pts) / Void Shards" },
      { name: "Rockbeast",  source: "Uncommon Sub-Fusion (+50 CC pts) / Void Shards" }
    ]
  },
  relickeeper: {
    name: "Relickeeper",
    affinity: "Force",
    ccPoints: 250,
    reqLabel: "4× 4★ Lvl 40 Ascended Rares",
    efficiencyNote: "100% Campaign-farmable (Ch 4, 6, 8, 9, 11, 12). Fusing Justiciar during Champ Chase adds +50 bonus pts (300 total)!",
    ingredients: [
      { name: "Justiciar",  source: "Sub-Fusion (Executioner/Templar/Sorceress/Heiress) = +50 CC pts" },
      { name: "Warmaiden",  source: "Campaign Ch. 9 (Deadlands)" },
      { name: "Diabolist",  source: "Campaign Ch. 12 (Brimstone Path — drops while farming 12-3!)" },
      { name: "Spirithost", source: "Campaign Ch. 4 (Durham Forest)" }
    ],
    justiciarSubs: [
      { name: "Executioner", source: "Campaign Ch. 11 (Hallowed Halls)" },
      { name: "Templar",     source: "Campaign Ch. 8 (Valdemar Strait)" },
      { name: "Sorceress",   source: "Campaign Ch. 9 (Deadlands)" },
      { name: "Heiress",     source: "Campaign Ch. 6 (Palace of Aravia)" }
    ]
  }
};

export const GEM_HIERARCHY = [
  { step: 1, title: "First 800 Gems → Carry #1 Full Masteries (Mandatory)", detail: "Cheaper than refills below Cap 108.5; unlocks Warmaster/Giant Slayer immediately for Clan Boss & Brutal 12-3." },
  { step: 2, title: "Optional 2nd 800 Gems → Carry #2 ONLY if Cap < 110 or No Mino 15", detail: "Once 2 carries clear Minotaur 15 & Cap ≥ 110, permanently disable 800-Gem buyouts (Mino 15 averages 667 Gems + 1.15M Silver + 40–80% of Lvl 1→60 XP!)." },
  { step: 3, title: "Next 1,500 Gems → Gem Mine Level 3 (100% Liquid Currency)", detail: "Breaks even at Day 100, then prints 450 liquid Gems/month for Fusion Energy bursts with 1 daily click." },
  { step: 4, title: "Next 1,200 Gems → Sparring Pit Slots 2–5 to Level 1 ONLY", detail: "Stock exclusively with 4★ food (~415–595 E/wk saved). HARD-BAN Level 2 (350g) & Level 3 (400g) upgrades during Days 1–90 (220–251 day break-even!)." },
  { step: 5, title: "Surplus Gems (Target 1,500–2,500+) → Fusion Energy Refills ONLY (Lvl 60+)", detail: "Never buy 900-gem 11-Ancient packs or Silver packs (lone exception: emergency 11 Ancients rescuing an already-committed Fusion Champ Chase)." }
];

export const MODE_UNLOCK_ROADMAP = [
  { level: 6,  mode: "Classic Arena & Great Hall", output: "Medals (GH Lv 10 for Arbiter), Weekly Gems/Shards", priority: "CRITICAL — Set 1-man defense Mon, farm 1-man defs to Gold V; 100% into ONE Affinity ACC." },
  { level: 15, mode: "Guardian Ring (Sparring Pit)", output: "Passive 4★ food XP (Slot 1 free)", priority: "HIGH — Keep 4★ food cycling; unlock Slots 2–5 to Lv 1 ONLY after Gem Mine." },
  { level: 33, mode: "Chimera Clan Boss (2 keys/wk)", output: "Clan Gold, Ocular Masses (Relics), Embrys Mythical frags", priority: "HIGH — Zero Energy cost; 1-key Easy/Normal early to boost Clan Shop income." },
  { level: 35, mode: "Tag Team Arena (3v3) & Bazaar", output: "Gold Bars (Drexthar daily, 300 E/wk, 1 Ancient/wk)", priority: "HIGH — Buy 1 Drexthar frag daily (24h timer) + weekly 300 E & 1 Ancient." },
  { level: 37, mode: "Abyss Devourer & Talent Tree (v12.00)", output: "Bitter Eyes (Faction Talent Pins), Devourer Relics", priority: "MODERATE — Spend 3 weekly keys on Easy (note: champs lock per 28-day cycle)." },
  { level: 38, mode: "Sand Devil & Phantom Shogun", output: "Oils, Extracts, Chaos Dust", priority: "LOW (Skip Pre-Day 90) — Energy trap early; ascend only top 6★ pieces during events." },
  { level: 40, mode: "Doom Tower (120 Floors / 30d)", output: "2 Voids, 2 Epic Tomes (Normal), Gems, Secret Room frags", priority: "HIGH — Zero Energy; spend 10 Gold + 10 Silver keys daily (Background Auto-Climb)." },
  { level: 42, mode: "Altar of Souls & Iron Twins", output: "Soul Coins & Essence (Brimstone / Cruelty blessings)", priority: "MODERATE — Prioritize Sunday Void IT (2× rates) at highest safe stage." },
  { level: 45, mode: "Hydra (3 keys/wk) & Clan Siege", output: "Stoneskin/Protection, Mortal Soulstones, Mithrala frags", priority: "HIGH — Zero Energy; grab Normal Hydra chest early for weekly Mithrala frags." },
  { level: 50, mode: "Live Arena & Area Bonuses", output: "Demon Lord/DT SPD & Ignore DEF crests, 1–4 Primals + 1 Leg Tome/mo", priority: "SELECTIVE — Note: Tournament brackets also step up at Level 50." },
  { level: 52, mode: "Cursed City (Sintranos)", output: "Supersonic/Merciless gear, Energy, Remnants, Soulstones", priority: "MODERATE — Clear easy Cobblemarket/Normal stages for free Energy; ignore walls." },
  { level: 55, mode: "Grim Forest (30 Distorted E/day)", output: "Mercurial gear, Mythical Relic frags, Anaxia frags", priority: "VERY HIGH — Zero standard Energy cost; far more accessible than Cursed City!" },
  { level: 60, mode: "Max 130 Energy Cap & Proving Grounds", output: "Full 130 E per 40-Gem refill (3.25 E/Gem)", priority: "MILESTONE — Unlocks peak Gem-to-Energy efficiency for Fusions & Mino 15." }
];

export const DAY_1_TO_90_BENCHMARKS = [
  { checkpoint: "Day 7",  casual: "Lv 25–32 • 0–1×6★ • Easy/Normal CB • Bronze II–III", active: "Lv 35–42 • 1–2×6★ (800g Masteries) • Brutal 12-3 • Hard/Brutal CB • Dragon 13–16 • Silver II–Gold I", speedrun: "Lv 40–45 • 2–3×6★ • Dragon 20 Day 6–15 • 4-key NM by D15 • Gold IV–V" },
  { checkpoint: "Day 30", casual: "Lv 42–48 • 2–3×6★ • Hard/Brutal CB • Dragon 12–14 • Silver I–III", active: "Lv 48–54 • 4–6×6★ (Mino 15 team) • 2–3k Brutal→4k NM CB • Dragon 16–20 • Gold IV–V (1-man def)", speedrun: "Lv 52–56 • 6×6★ • 4-key NM CB • Dragon 22 / FK 20 • Gold V • DT Norm 120" },
  { checkpoint: "Day 60", casual: "Lv 50–56 • 4–6×6★ • Brutal 2–3k • Dragon 16–18 • DT Norm 40–60 • 0 Fusions", active: "Lv 56–60 • 7–9×6★ • 2-key NM (or early UNM) • Dragon 20 / Spider 14–20 • Gold V (GH 6–8) • Grim Forest • 1st Fusion window", speedrun: "Lv 60+ • 8–10×6★ • 3–4k UNM + NM • All Stage 20+ • 1st Fusion done" },
  { checkpoint: "Day 90", casual: "Lv 56–60 • 6–8×6★ • Brutal/NM CB • Dragon 18–20 / Spider 12–16 • 0 Fusions", active: "Lv 60–65 (130 Cap) • 10–12×6★ • 3–4k UNM (or 1–2k NM→UNM) • All Stage 20 Auto • Gold V (GH 9–10) • Arbiter near/done • 1–2 Fusions", speedrun: "Lv 65–72 • 12–16×6★ • 2–3k UNM + 1k NM • Dragon Hard 6–9 • Arbiter D73–74 • 2 Fusions" }
];

export const THREE_MAJOR_EARLY_WALLS = [
  {
    title: "1. Classic Arena & Great Hall Level 10 Wall (4,275 Gold Medals)",
    detail: "Arbiter Part 4 Mission 49 requires ONE Affinity Bonus at Level 10 (1,069 wins in Gold IV/V; Silver medals cannot pay Lv 7–10!). Set a 1-man defense every Monday, refresh every 15m to farm 1-man defenses straight to Gold V (max 10 def losses/day), and funnel 100% of medals into ONE Affinity's Accuracy (36–43 days at 25–30 wins/day)."
  },
  {
    title: "2. Arbiter Non-Retroactive Part 4 Ascension Traps (Missions 39, 41, 43, 45)",
    detail: "Ascending a Spirit, Magic, Force, and Void champion to 6★ Ascension does NOT count retroactively! Once past Part 3 Mission 60, park ONE queued 6★ champion of each affinity at 5★ Ascension (especially a Void like Bellower, Coldheart, Demytha, Tuhanarak, or Reliquary Tender) until its exact mission unlocks."
  },
  {
    title: "3. Legendary Skill Tome Bottleneck (Cooldown-Stop Partial Booking)",
    detail: "Pre-UNM accounts earn only ~1–2 Legendary Tomes/month (vs ~8–12/mo post-UNM + Live Arena + DT Hard). Book S-tier Epics first (Tagoar, Venomage, Uugo, Rector, Geomancer, Demytha), STOP spending Legendary Tomes the instant key cooldown/debuff nodes land, and spend during winnable PR CvC or CT Tournaments!"
  }
];

export const DAY_1_TO_90_PHASES = [
  {
    id: "phase-1",
    dayRange: "Days 0–10",
    minDay: 1,
    maxDay: 10,
    stageId: "starter",
    title: "Phase 1: Irreversible Setup, Permanent Free Gear Removal & First 6★",
    headline: "Creator Link + 72h New-Player Code (block general codes first!) → Carry #1 to 6★ + 800-Gem Masteries",
    achieves: [
      "Day 0–3 Pre-Flight: Use Creator Link (1 Lego + 3 Epics: Mavara/Narma/Tholin) + redeem ONE 72-hr New-Player Code FIRST (e.g. Pelops SUPERVICTORY or Tuhanarak DESERTQUEEN — 24h global cooldown blocks general codes!)",
      "Pick Kael for Apprentice Pass, then branch Carry #1: push AoE promo farmer (Tholin/Bellower) to 6★ first if owned, otherwise push Kael to 6★ Lvl 60 before taking anyone else past Lvl 40",
      "Spend first 800 Gems on Carry #1 Full Masteries (cheaper than refills below Cap 108.5; unlocks Warmaster/Giant Slayer)",
      "Leverage Permanent Free Gear Removal (Update 10.60.5): build 5–6 strong presets and swap gear for 0 Silver across Campaign, CB & Arena!",
      "Set a 1-man Classic Arena defense & refresh every 15m to climb straight toward Gold V; join a Clan killing Easy/Normal CB daily (2× chests!)"
    ],
    cadenceRule: "IGNORE monthly Fusions, Titan Events, and 10×/Progressive traps (4.78% conditional odds!). Pull Ancient/Void shards ONLY on a 2× weekend to build your early core; claim 1 general promo code/day starting Day 2.",
    lookForwardTo: "Day 7 Lifesteal/Apprentice rewards, Brutal 12-3 solo farming, your first 2× Shard Weekend, and unlocking Chimera at Level 33!"
  },
  {
    id: "phase-2",
    dayRange: "Days 11–30",
    minDay: 11,
    maxDay: 30,
    stageId: "early",
    title: "Phase 2: 5-Man CB Core, Mino 15, Chimera (Lv 33), Abyss (Lv 37) & Gold V",
    headline: "Build 4–6× 6★ CB/Dragon core, max Gem Mine Lv 3, unlock Mino 15 & hit Brutal → 4-Key NM CB",
    achieves: [
      "Build 4–6× 6★ champions covering Dec ATK, AoE Dec DEF, Leech/Lifesteal, Poison/HP Burn & Revive/Ally Protect",
      "Max Gem Mine Lv 3 (1,500 Gems → 450 liquid Gems/mo), then unlock Sparring Pit Slots 2–5 to Level 1 ONLY (hard-ban Lv 2/3!)",
      "Unlock Minotaur 15 (once Cap ≥ 110 & 2 carries clear, stop 800-Gem buyouts — Mino 15 averages 667 Gems + 1.15M Silver + Lvl 1→60 XP!)",
      "Activate Energy-free modes as they unlock: Chimera (Lvl 33), Tag Bazaar Drexthar daily + 300 E/wk (Lvl 35), Abyss Devourer 3 weekly keys (Lvl 37)",
      "Push Dragon 16–20, climb to 2–3 key Brutal / 4-key Nightmare CB (in a clan killing daily!), and sustain Gold IV–V Arena (100% into ONE GH ACC stat)"
    ],
    cadenceRule: "Ride 2× Ancient/Void weekends to round out core Epics; hold Sacreds if Fusion-viable. Skip Non-PR CvC; push PR CvC ONLY if clan win chance ≥70% (zero shard pulls). Still SKIP monthly Fusions & Decks of Fate!",
    lookForwardTo: "Day 30 High Khatun (free Speed Lead), Doom Tower (Lvl 40), Altar of Souls & Sunday Void Iron Twins (Lvl 42), and Hydra Normal (Lvl 45)!"
  },
  {
    id: "phase-3",
    dayRange: "Days 31–60",
    minDay: 31,
    maxDay: 60,
    stageId: "mid",
    title: "Phase 3: Stage 20 Auto, Grim Forest (Lv 55), NM CB & Pre-Fusion Hoard",
    headline: "Lock Dragon 20, push 2-Key NM → UNM CB, unlock Grim Forest (Lv 55) & reach Lvl 60 (130 Cap)",
    achieves: [
      "Grow to 7–9× 6★ (all mastered via Mino 15); lock Dragon 20 Auto & Spider 14–20 (note: Spider 10 Normal anomaly = 1.013 Spider Tourney PPE!)",
      "Reach 2-key Nightmare CB (or early 4-key UNM w/ Ally Protect or Unkillable/Block Damage override!) in a clan killing daily",
      "Run all zero-Energy modes: Doom Tower Normal (F80–120), Hydra Normal (weekly Mithrala frags), Cursed City Cobblemarket (Lv 52), & Grim Forest 30 Distorted E/day (Lv 55 — huge gear/relic value!)",
      "Reach Account Level 60 (max 130 Energy Cap) + park ONE 6★ champ per affinity at 5★ Ascension for Arbiter Part 4 Missions 39/41/43/45!",
      "Pre-level keeper Artifacts (never Accessories!) to +11/+15 via daily quests & hold 4★/5★ rank-ups + Inbox Energy refills for your first Fusion"
    ],
    cadenceRule: "Switch to full Fusion Hoard discipline: save Sacreds for Summon Rush (500 pts), Ancients/Voids for 2× Champ Chase, open Mortal Soulstones on monthly 2× Awakening (for Brimstone/Cruelty), and HOARD Immortal/Eternal Soulstones!",
    lookForwardTo: "Account Level 60 (130 Cap), Grim Forest Normal clear, Arbiter Part 4 final stretch, and your FIRST F2P Fusion window!"
  },
  {
    id: "phase-4",
    dayRange: "Days 61–90+",
    minDay: 61,
    maxDay: 999,
    stageId: "endgame",
    title: "Phase 4: UNM Clan Boss Flywheel, Arbiter Unlock & Monthly F2P Fusions",
    headline: "Daily 2× UNM Transcendent Chests (~11.7 Sacreds/mo w/ NM), Stage 20 Auto, Arbiter & 1–2 Fusions Done",
    achieves: [
      "Lock 3–4 key UNM (pivoting to 2-key UNM + 1-key NM = ~11.7 Sacreds, ~12.7 Voids & ~10+ Leg Tomes/month from double chests!)",
      "100% Auto Stage 20 across all 4 core Dungeons (Dragon, Spider, Fire Knight, Ice Golem) + start Dragon Hard / Doom Tower Hard",
      "Complete 1–2 Monthly Fusions passing all 6 Pre-Flight Gates (3,500 SR + 3,000 CC or 5,650 SR II Epic shortcut, 20–25M Silver, 1,500–2,500 Gems, Potions)",
      "Hit Great Hall Lv 10 on 1st Accuracy stat in Gold V & unlock Arbiter (target Days 75–105)",
      "Clear Doom Tower Normal 120/120 + Secret Rooms, Grim Forest Normal Leshun, Hydra Normal top chest, and claim Day 90 Dark Elhain"
    ],
    cadenceRule: "Only pull 1+1 Extra Legendary at exact finite-bankroll mercy gates (Ancients: mercy ≥160 & 60+ shards; Sacreds: mercy ≥10 & 10+ surplus above 7-Sacred fusion floor). Hard-skip standalone Progressive, Non-PR CvC dumps & pre-hoard Decks of Fate.",
    lookForwardTo: "Self-sustaining monthly Fusions, 1–2 key UNM + NM daily flywheel, Arbiter Arena boost, and Doom Tower Hard rotations!"
  }
];

export const TYPICAL_EVENT_CADENCE = [
  {
    name: "2× Summon Boost (Ancient → Void → Sacred)",
    cadence: "Every 2nd Friday (~6-week cycle per shard)",
    pattern: "2–4 days; occasional disruption on Black Friday / Anniversary",
    starterAdvice: "COMMIT Ancients & Voids (Days 1–60) to build core Epics; hold Sacreds once Fusion-viable.",
    midEndAdvice: "CONDITIONAL — Pull Ancients/Voids when overlapping Fusion Champ Chase; reserve Sacreds for Summon Rush (500 pts)."
  },
  {
    name: "1+1 Extra Legendary (Mercy Switchover)",
    cadence: "Irregular (~every 1–3 months, 24–48h)",
    pattern: "Bonus Lego on 1st Lego pull only; Epic odds stay 1×",
    starterAdvice: "HARD SKIP — Bankroll too small; Epic rate stays 1×.",
    midEndAdvice: "COMMIT ONLY AT MERCY GATE: Ancient mercy ≥160 & 60+ shards (100% hit = 4.93% Lego/shard) OR Sacred mercy ≥10 & 10+ surplus above 7-Sacred floor. Halt on 1st Lego!"
  },
  {
    name: "Monthly Champion Fusion (Classic / Fragment / Hybrid)",
    cadence: "~1× per month (11–17 days; 14–16 sub-events)",
    pattern: "Late-2026 Split Summon Rush (SR I + SR II ~5,650 pts optional Epic skips 4 events!)",
    starterAdvice: "SKIP Days 1–45 (exception: Day 45–60 with 1-time Sacreds & S-tier CB carry).",
    midEndAdvice: "COMMIT if all 6 Pre-Flight Gates pass (3,500 SR + 3,000 CC, Stage 16/20, 20–25M Silver, 1,500+ Gems, Potions). Double-dip Stage 20 overlaps!"
  },
  {
    name: "Clan vs. Clan (CvC) — Non-PR vs. PR",
    cadence: "Every 2 weeks (Tue–Wed); alternates PR every 4 weeks",
    pattern: "Personal Rewards pay out ONLY if your clan wins!",
    starterAdvice: "SKIP Non-PR; Soft-commit PR only if clan winning (Books, Forge, GH — ZERO shard pulls).",
    midEndAdvice: "SKIP Non-PR; COMMIT PR ONLY if clan win prob ≥70% (Leg Tome 3k, Epic 1k, 6★ Forge, FW 20–21, Spider 20)."
  },
  {
    name: "Awakening Boost (2× Soulstones) & 2× Primal",
    cadence: "Awakening: ~Monthly • 2× Primal: ~3–6 months",
    pattern: "Only pull Primals on confirmed 2× MYTHICAL (skip Epic/Leg-only baits!)",
    starterAdvice: "Open MORTAL Soulstones on 2× for early Brimstone/Cruelty; HOARD Immortals, Eternals & Primals.",
    midEndAdvice: "Open Mortals on 2×; HOARD Immortals (~58) & Eternals (~13) for Guaranteed Champ Deck of Fate; Primals on 2× Mythical ONLY."
  },
  {
    name: "Progressive Chance, Titan, Deck of Fate & Hero's Path",
    cadence: "Frequent fillers (Progressive weekly; DoF/Path every 3–4 mos)",
    pattern: "Progressive = 4.78% conditional Non-Void (1× base rate!). DoF/Path = 20–25 Sacreds or 43k+ E",
    starterAdvice: "HARD SKIP — Classic resource traps. Claim only free daily Titan points.",
    midEndAdvice: "HARD SKIP Progressive & DoF/Path unless 3+ months pre-hoarded for an S-tier Guaranteed Champ; partial freebie Titan milestones only."
  }
];

export function toHellHadesSlug(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Curated F2P / Meta Reference Boosts (supplements live Raid kit + multiplier scanning!)
export const CHAMPION_META_BOOSTS = {
  "rector drath": { hh: 4.5, boost: 16, areas: ["Hydra", "Doom Tower", "Tag/Siege", "FW"], note: "Top F2P Reviver + Perfect Veil + Heal + Dec ATK — huge Hydra & sustain upgrade." },
  "tagoar": { hh: 4.5, boost: 15, areas: ["Hydra", "Dungeons", "Doom Tower", "FW"], note: "Premier Epic AoE Reviver + Shield + Increase SPD + Heal — carries everywhere." },
  "stonebound thisbe": { hh: 4.5, boost: 15, areas: ["Hydra", "Chimera", "Doom Tower"], note: "Hydra specialist: Hex + Block Buffs + Dec ATK + damage amp." },
  "demytha": { hh: 5.0, boost: 18, areas: ["UNM Clan Boss", "Iron Twins"], note: "Account-defining Block Damage + Buff Extend — unlocks 1-key UNM & Iron Twins 15 (book A3/A2!)." },
  "warcaster": { hh: 4.0, boost: 14, areas: ["UNM Clan Boss", "Iron Twins"], note: "Block Damage partner for Demytha/Unkillable UNM & Iron Twins 13-15 (book A3)." },
  "pain keeper": { hh: 4.5, boost: 14, areas: ["UNM Clan Boss", "Iron Twins"], note: "Cooldown reduction + heal — unlocks Budget Unkillable & Iron Twins Block Damage tunes." },
  "renegade": { hh: 4.0, boost: 11, areas: ["Speed Dungeons", "Spider", "Doom Tower"], note: "2-turn AoE Cooldown Reset — enables fast speed farms (often works at 5★)." },
  "kurzad deepheart": { hh: 4.0, boost: 11, areas: ["Iron Twins", "Hydra"], note: "Decrease SPD + Increase ACC Void Rare — ideal Iron Twins 15 Block Damage partner." },
  "geomancer": { hh: 5.0, boost: 18, areas: ["Clan Boss", "Iron Twins", "Hydra", "Borgoth"], note: "S-tier passive HP Burn reflect carry for Clan Boss, Iron Twins 15, Hydra & Borgoth." },
  "deacon armstrong": { hh: 4.5, boost: 16, areas: ["Arena", "Clan Boss", "Dungeons"], note: "19% Speed Lead + TM Boost + AoE 60% Dec DEF + Leech — everywhere carry." },
  "uugo": { hh: 4.5, boost: 16, areas: ["Hydra", "Dungeons", "Arena"], note: "S-tier Hydra Epic: AoE Block Buffs + 60% Dec DEF + Leech + Cleanse/Heal." },
  "seeker": { hh: 4.5, boost: 15, areas: ["UNM Clan Boss", "Hydra", "Arena"], note: "2:1 Myth-Heir UNM Clan Boss enabler + Provoke + TM Boost." },
  "maneater": { hh: 5.0, boost: 18, areas: ["UNM Clan Boss"], note: "Unlocks Unkillable UNM Clan Boss immediately (pair with Pain Keeper or 2nd Maneater)." },
  "helicath": { hh: 5.0, boost: 18, areas: ["UNM Clan Boss", "Iron Twins", "Arena"], note: "1-champ UNM Block Damage + massive Shield — easiest UNM unlock in the game." },
  "wixwell": { hh: 5.0, boost: 18, areas: ["UNM Clan Boss", "Hydra"], note: "Infinite Shield growth + Provoke + Intercept — trivializes 1-key UNM & Hydra." },
  "gnut": { hh: 5.0, boost: 18, areas: ["Spider Hard", "FK Hard", "Hydra", "Chimera", "DT"], note: "Triple-hit Enemy MAX HP nuker — best PvE boss killer in Raid." },
  "coldheart": { hh: 4.5, boost: 15, areas: ["Fire Knight", "Spider", "Phantom Shogun", "DT"], note: "Heartseeker (Enemy MAX HP + 100% TM drop) + 4-hit A1 — staple Rare boss killer." },
  "armiger": { hh: 4.0, boost: 11, areas: ["Spider", "Fire Knight", "Scarab/Borgoth"], note: "Uncommon TM lock + Enemy MAX HP A2 — cheap Scarab & Spider control." },
  "alure": { hh: 4.5, boost: 14, areas: ["Fire Knight", "Dark Fae", "Doom Tower"], note: "Triple-hit 75% TM reduction A1 — completely locks down Fire Knight & Dark Fae." },
  "shamael": { hh: 4.5, boost: 16, areas: ["Hydra"], note: "Hard-counters Hydra Head of Torment Fear + massive TM boost to leader." },
  "inquisitor shamael": { hh: 4.5, boost: 16, areas: ["Hydra"], note: "Hard-counters Hydra Head of Torment Fear + massive TM boost to leader." },
  "godseeker aniri": { hh: 5.0, boost: 17, areas: ["Sand Devil 25", "Hydra", "Clan Boss"], note: "Enables Sand Devil 25 duo + elite Reviver/Buff Extender everywhere." },
  "stag knight": { hh: 4.5, boost: 15, areas: ["Dungeons", "Doom Tower", "Hydra"], note: "AoE 60% Dec DEF + 50% Dec ATK + Dec SPD A1 — top progression debuffer." },
  "dhukk the pierced": { hh: 4.0, boost: 12, areas: ["Dungeons", "Hydra", "FW"], note: "AoE Dec DEF + Dec ATK + Provoke — great Orc progression & Hydra backup." },
  "toragi the frog": { hh: 4.5, boost: 15, areas: ["Clan Boss", "Scarab", "Dungeons"], note: "Ally Protect + Shield + Poisons + Dec ATK — elite traditional Clan Boss tank." },
  "miscreated monster": { hh: 4.5, boost: 14, areas: ["Spider", "Borgoth/Scarab", "Waves"], note: "Huge AoE Shield + Stuns + Ally Protect — carries Spider & Scarab King." },
  "fahrakin the fat": { hh: 4.5, boost: 15, areas: ["Clan Boss", "Fire Knight", "Arena"], note: "Ally Attack + HP Burn + Poisons + Dec DEF — huge Clan Boss & FK DPS spike." },
  "fayne": { hh: 4.0, boost: 13, areas: ["UNM Clan Boss", "Chimera"], note: "Dec DEF + Weaken + Dec ATK + Poisons — premier Unkillable/Block Damage DPS." },
  "frozen banshee": { hh: 4.0, boost: 12, areas: ["Clan Boss", "Dragon"], note: "Top Rare Poisoner + Poison Sensitivity for early/mid Clan Boss & Dragon 20." },
  "apothecary": { hh: 4.0, boost: 12, areas: ["Early Climb", "Fire Knight", "FW"], note: "Speed Boost + Heal + 3-hit A1 — S-tier early-game Rare support." },
  "warmaiden": { hh: 3.5, boost: 10, areas: ["Starter", "Arena", "Dungeons"], note: "Farmable Campaign Stage 9 AoE 60% Dec DEF — best Day-1 starter #2 champ." },
  "kael": { hh: 4.0, boost: 13, areas: ["Starter 12-3", "Early CB", "Dragon"], note: "Best Day-1 Starter: 12-3 Campaign farmer + Clan Boss/Dragon poisons." },
  "sun wukong": { hh: 5.0, boost: 17, areas: ["Arena", "Hydra", "Doom Tower"], note: "Self-reviving nuker + AoE Strip/Block Buffs + 28% Arena Speed Lead." },
  "artak": { hh: 5.0, boost: 17, areas: ["Spider Hard", "Hydra", "Ice Golem", "Waves"], note: "AoE HP Burn + Burn Activation + Dec ATK — solos Spider & carries Hydra." },
  "ninja": { hh: 5.0, boost: 17, areas: ["Clan Boss", "Sand Devil", "Hydra", "Chimera"], note: "HP Burn Activation + escalating boss damage — top PvE boss nuker." },
  "thor faehammer": { hh: 5.0, boost: 17, areas: ["Hydra", "Arena", "Dungeons", "Doom Tower"], note: "Top-tier AoE nuker with huge multipliers and Decrease SPD." },
  "scyl of the drakes": { hh: 4.5, boost: 15, areas: ["Doom Tower", "Dungeons", "FW"], note: "Day-180 login: Passive AoE heal + Revive + AoE Stun — carries DT waves." },
  "visix the unbound": { hh: 4.5, boost: 14, areas: ["Hydra", "Doom Tower", "Fire Knight"], note: "Day-270 login: AoE Provoke + Dec SPD + Ally Protect — top Hydra provoker." },
  "drexthar bloodtwin": { hh: 4.5, boost: 14, areas: ["Doom Tower", "Spider", "Hydra"], note: "Bazaar Legendary: Passive HP Burn + 70 ACC Aura — melts Frost Spider & DT bosses." },
  "mithrala lifebane": { hh: 5.0, boost: 18, areas: ["Hydra", "Arena", "Doom Tower", "Chimera"], note: "Hydra Fragment Lego: Cleanse + Shield + Strengthen + AoE Hex + massive RES." },
  "arbiter": { hh: 5.0, boost: 18, areas: ["Arena", "Hydra", "Dungeons"], note: "30% Arena Speed Lead + TM Boost + AoE Revive — core account milestone." },
  "duchess lilitu": { hh: 5.0, boost: 18, areas: ["Everywhere"], note: "Best AoE Reviver + Perfect Veil + Block Debuffs + AoE damage mitigation." },
  "pythion": { hh: 5.0, boost: 18, areas: ["Hydra", "Arena", "Doom Tower"], note: "Full Cleanse + Block Debuffs + AoE Revive + passive mitigation." },
  "elva autumnborn": { hh: 5.0, boost: 18, areas: ["Clan Boss", "Hydra", "Arena", "Chimera"], note: "19% All-Battles Speed Lead + Cleanse + Block Debuffs + Revive + Veil." },
  "husk": { hh: 4.5, boost: 14, areas: ["Hydra", "Doom Tower"], note: "AoE Enemy MAX HP + Provoke A1 — premier Hydra Epic." },
  "royal guard": { hh: 4.5, boost: 14, areas: ["Hydra", "Spider", "Dragon", "DT"], note: "AoE Enemy MAX HP nuker + Dec SPD + Dec DEF." },
  "akemtum": { hh: 4.5, boost: 15, areas: ["Spider Hard", "Hydra", "Doom Tower"], note: "Hex + Poison spread — unlocks fast Spider Hard 10 clears." },
  "mordecai": { hh: 4.5, boost: 14, areas: ["Spider", "Hydra"], note: "Un-weak-hittable AoE HP Burn — unlocks Spider 20–25 & Hydra burn." },
  "whisper": { hh: 4.5, boost: 14, areas: ["Hydra", "Chimera", "Clan Boss"], note: "Extra-turn Ignore DEF single-target boss destroyer (huge w/ Relentless)." },
  "magnarr": { hh: 4.0, boost: 12, areas: ["Arena", "Tag Arena", "FW"], note: "Hard-hitting HP AoE nuker — great Tag Arena & Demonspawn DPS." },
  "morag bronzelock": { hh: 4.0, boost: 12, areas: ["Fire Knight", "Clan Boss", "FW"], note: "Ally Attack + Strengthen + Counterattack — strong Fire Knight & Dwarves carry." },
  "matriarch zarguna": { hh: 3.5, boost: 8, areas: ["Hydra", "Orcs FW"], note: "Niche Orc support — park behind Rector Drath, Tagoar & Thisbe." },
  "alice the wanderer": { hh: 4.5, boost: 15, areas: ["Starter", "Arena", "Waves"], note: "Strong login nuker with skill lockout — excels as early farmer & Arena DPS." },
  "lady mikage": { hh: 5.0, boost: 19, areas: ["Hydra", "Chimera", "Fire Knight Hard", "Arena"], note: "S-tier Mythical fusion: Ally Attack + Buff Extend + Strip + Stun." },
  "armanz the magnificent": { hh: 5.0, boost: 19, areas: ["Arena", "Doom Tower", "Cursed City"], note: "Strongest crowd-control + TM steal champion in Raid." }
};

// =========================================================================
// 5-GATE MASTER ROSTER WATERFALL & PROVEN ACTIVITY TEAM COMPOSERS
// Grounded in Raid Champion Build Priority Guide (Doc 5) + Muse Framework
// =========================================================================

export const UNM_STAT_FLOORS = {
  unm: { spd: 190, acc: 250, res: 225, topChestM: 70.273, label: "UNM Transcendent (70.273M)" },
  nm:  { spd: 170, acc: 195, res: 170, topChestM: 39.166, label: "NM Ultimate (39.166M)" },
  killable: { def: 3500, hp: 42500 },
  wixwell:  { def: 4000, note: "1× standard Shield set (NOT Bolster!) + 4pc Reflex on Wixwell" },
  economyRule: "2-Key UNM + 1-Key NM (+ 1-Key Brutal) captures 100% of Sacred Shards (~11.86/mo) & Legendary Tomes (~10.16/mo). Brutal/Hard drop 0% Sacreds & 0% Leggo Tomes — never burn Legendary Tomes forcing daily 1-key UNM for Hard loot! Instead, use Permanent Free Gear Removal for a ONE-TIME full-auto 70.273M+ run to permanently unlock UNM Quick Battle.",
  tuneTraps: [
    "NEVER equip Relentless, Reflex, Impulse, or Merciless on speed-tuned Block Damage / Unkillable enablers.",
    "NEVER take Arcane Celerity, Rapid Response, Cycle of Magic, Timely Intervention, or Cycle of Revenge on tuners.",
    "NO Lasting Gifts mastery on Demytha (desyncs buffs); NO Counterattack accessories/masteries on Pain Keeper.",
    "Check Emic Trunkheart & Helicath A2 cooldowns before booking — over-booking breaks specific tunes.",
    "NEVER upgrade Demon Lord Area Bonus SPD mid-tune — breaks True Speeds!"
  ]
};

export const UNM_TEMPLATES = [
  {
    id: "wixwell-shield",
    name: "Budget Wixwell Shield Growth",
    tier: "1-Key UNM (Full Auto / QB Ready!)",
    gearDifficulty: "Low (4,000+ DEF + 1 Shield set, NOT Bolster)",
    qbReady: true,
    requiredSlots: [
      { role: "Shield Growth Anchor", names: ["wixwell"], minCount: 1 },
      { role: "3-Turn Buff Extenders (×2)", names: ["valerie", "hellborn sprite", "anchorite", "godseeker aniri", "sandlashed survivor", "demytha", "demetra", "brogni", "corvis the corruptor", "krisk the ageless", "lady mikage"], kitFallback: ["buff_extend"], minCount: 2 }
    ],
    dpsSlots: 2,
    speedSummary: "Wixwell ~205–220 SPD (4pc Reflex) • Extenders ~185–210 SPD • 1 Shield set (NOT Bolster) + 1–2 DPS (Geomancer / Poison / Burn).",
    bookRule: "Book Wixwell A2/A3 & both Buff Extenders' 3-turn extension cooldowns first.",
    expectedOutput: "1-Key UNM (75M–200M+ Full Auto) — Easiest F2P UNM Quick Battle unlock!"
  },
  {
    id: "dem-warcaster",
    name: "Dem-Warcaster Block Damage",
    tier: "1–2 Key UNM (Affinity-Friendly w/ Cleanse)",
    gearDifficulty: "Moderate (Demytha 274–290 SPD, Warcaster 245–265 SPD)",
    qbReady: true,
    requiredSlots: [
      { role: "Block Damage + Extend", names: ["demytha"], minCount: 1 },
      { role: "Block Damage Partner", names: ["warcaster", "roshcard the tower", "sir nicholas", "helicath", "alzgard"], minCount: 1 }
    ],
    dpsSlots: 3,
    speedSummary: "Demytha 274–290 SPD • Warcaster 245–265 SPD • 3 DPS/Cleanse (e.g. Fayne/Geomancer/Fahrakin/Thor + Block Debuffs/Cleanser for Spirit).",
    bookRule: "Demytha A3 (1-tome cooldown!) + A2 (3t) & Warcaster A3 (4t) MUST be booked before locking speeds. Skip Demytha A1!",
    expectedOutput: "Comfortable 2-Key UNM → 1-Key UNM (70M+) once DPS gear/blessings scale. Also unlocks Iron Twins 13–15!"
  },
  {
    id: "myth-heir-fu",
    name: "Myth-Heir / Myth-Fu (2:1 or 3:1)",
    tier: "1-Key UNM (Full Auto / Affinity-Friendly)",
    gearDifficulty: "Moderate–High (Demytha 274–290 SPD, Seeker 185)",
    qbReady: true,
    requiredSlots: [
      { role: "Block Damage", names: ["demytha"], minCount: 1 },
      { role: "Cleanse + Inc SPD", names: ["heiress"], minCount: 1 },
      { role: "TM Booster (2:1)", names: ["seeker"], minCount: 1 },
      { role: "SPD Aura Lead", names: ["deacon armstrong", "fu-shan", "elva autumnborn", "high khatun"], minCount: 1 }
    ],
    dpsSlots: 1,
    speedSummary: "Demytha 274–290 • Heiress 245–263 • Deacon/Fu-Shan 185–195 • Seeker 169–185 • 1 DPS (Fayne / Anax / Ninja / Turvold) 156–168.",
    bookRule: "Demytha A3/A2, Seeker A2, Deacon A2/A3 & Heiress A2 must be booked for 3-turn/2-turn cycles.",
    expectedOutput: "True 1-Key UNM (75M–115M+ Full Auto on all affinities when Force DPS protects Heiress on Spirit)."
  },
  {
    id: "budget-myth-heir",
    name: "Budget Myth-Heir (2× Pain Keeper)",
    tier: "1–2 Key UNM",
    gearDifficulty: "Low–Moderate (Rare-friendly)",
    qbReady: true,
    requiredSlots: [
      { role: "Block Damage", names: ["demytha"], minCount: 1 },
      { role: "Cleanse + Inc SPD", names: ["heiress"], minCount: 1 },
      { role: "CD Reduction (×2)", names: ["pain keeper"], minCount: 2 }
    ],
    dpsSlots: 1,
    speedSummary: "Demytha ~288 • Heiress ~261 • Pain Keeper #1 ~242 • Pain Keeper #2 ~238 • 1 DPS ~220 (NO Counterattack on Pain Keepers!).",
    bookRule: "Book Demytha A3 + both Pain Keepers' A3 cooldowns.",
    expectedOutput: "Reliable 2-Key UNM → 1-Key UNM with Toxic sets on Pain Keepers + strong DPS."
  },
  {
    id: "slow-hellcat",
    name: "Slow Hellcat (Helicath Solo BD)",
    tier: "1–2 Key UNM",
    gearDifficulty: "Very Low (Helicath 246–248, DPS 173–178!)",
    qbReady: true,
    requiredSlots: [
      { role: "Solo Block Damage + Shield", names: ["helicath"], minCount: 1 },
      { role: "3-Turn Block Debuffs / Cleanse", names: ["doompriest", "tuhanarak", "brogni", "sepulcher sentinel", "tatura rimehide", "elva autumnborn", "pythion", "cardiel", "demytha"], kitFallback: ["block_debuffs", "cleanse"], minCount: 1 }
    ],
    dpsSlots: 3,
    speedSummary: "Helicath 246–248 • Block Debuffs/Doompriest 186 • 3 DPS 173–178 (easiest speed floor in Raid!).",
    bookRule: "Book Helicath A3 to 4-turn cooldown (STOP before A2 hits 3-turn if tuning requires 4t A2!).",
    expectedOutput: "1–2 Key UNM across all affinities with low gear pressure."
  },
  {
    id: "heart-myth-eater",
    name: "Heart Eater / MythEater",
    tier: "1–2 Key UNM",
    gearDifficulty: "Low–Moderate",
    qbReady: true,
    requiredSlots: [
      { role: "Unkillable Anchor #1", names: ["maneater"], minCount: 1 },
      { role: "Unkillable / BD Partner #2", names: ["emic trunkheart", "demytha"], minCount: 1 }
    ],
    dpsSlots: 3,
    speedSummary: "Maneater ~286–288 (or 248 w/ Emic) • Demytha/Emic ~171–246 • 3 DPS 160–205.",
    bookRule: "Book Maneater A3 & partner A3 cooldowns (check Emic A2 before fully booking).",
    expectedOutput: "Easy 2-Key → 1-Key UNM with 3 full DPS slots."
  },
  {
    id: "bateater",
    name: "Bateater (2:1 Double Maneater)",
    tier: "1-Key UNM (Classic)",
    gearDifficulty: "Moderate (ME 265 / 240, Seeker 248)",
    qbReady: true,
    requiredSlots: [
      { role: "Double Maneater (×2)", names: ["maneater"], minCount: 2 },
      { role: "TM Booster", names: ["seeker"], minCount: 1 },
      { role: "CD Reduction", names: ["pain keeper"], minCount: 1 }
    ],
    dpsSlots: 1,
    speedSummary: "Fast ME 265 • Seeker 248 • Slow ME 240 • Pain Keeper 240 • 1 DPS 220 (NO CA on Pain Keeper).",
    bookRule: "Book both Maneaters A3, Seeker A2 & Pain Keeper A3.",
    expectedOutput: "Consistent 1-Key UNM (75M–95M+) on all affinities & difficulties."
  },
  {
    id: "budget-maneater",
    name: "Budget Maneater (Stun Target)",
    tier: "2-Key UNM",
    gearDifficulty: "Low (ME 240–241, PK 218–222)",
    qbReady: false,
    requiredSlots: [
      { role: "Unkillable", names: ["maneater"], minCount: 1 },
      { role: "CD Reduction", names: ["pain keeper"], minCount: 1 }
    ],
    dpsSlots: 3,
    speedSummary: "Maneater 240–241 • Pain Keeper 218–222 • 2 DPS 175–178 • Slow Boi Stun Target 111–118 (highest HP, lowest DEF).",
    bookRule: "Book Maneater A3 & Pain Keeper A3 cooldowns. Requires 2–3 manual setup turns (no Quick Battle until 1-key auto).",
    expectedOutput: "Reliable 2-Key UNM + 1-Key NM (100% Sacred/Leggo Tome capture!)."
  },
  {
    id: "double-ally-protect",
    name: "Traditional Killable / Double Ally Protect",
    tier: "2–3 Key UNM (1-Key NM)",
    gearDifficulty: "Moderate (≥3,500 DEF, ≥42.5k HP, 250 ACC)",
    qbReady: true,
    requiredSlots: [
      { role: "Ally Protect / Heavy Mitigation", names: ["toragi the frog", "skullcrusher", "kyoku", "tyrant ixilimor", "jareg", "visix the unbound", "rearguard sergeant", "miscreated monster", "sandlashed survivor", "pelops the victor", "dorothy gale"], kitFallback: ["ally_protect", "shield"], minCount: 1 },
      { role: "50% Decrease ATK", names: ["toragi the frog", "sepulcher sentinel", "jareg", "venomage", "tayrel", "fayne", "mavara the web diviner", "rector drath"], kitFallback: ["dec_atk"], minCount: 1 }
    ],
    dpsSlots: 3,
    speedSummary: "191–209 SPD band (1:1) • ≥3,500 DEF & ≥42.5k–45k HP • 250 ACC on debuffers • Leech/Lifesteal + Warmaster/Giant Slayer.",
    bookRule: "Book 3-turn Ally Protect & 100% uptime Decrease ATK first.",
    expectedOutput: "1-Key NM + 2-Key UNM (matches your proven Mavara / Dorothy / Pelops / Kael / Fahrakin core!)."
  }
];

export const HYDRA_DIFFICULTIES = [
  { id: "normal",    label: "Normal",    topChestM: 6.66,  clashMult: 1, clashAtTopM: 6.66,  note: "Pre-Mithrala farm floor (never overkill past 6.66M before Mithrala!)" },
  { id: "hard",      label: "Hard",      topChestM: 20.4,  clashMult: 2, clashAtTopM: 40.8,  note: "KEY GATE 4 TARGET: 1-Key Hard = 40.8M Clash pts (clears 35M Hydra Clash floor + Hard QB!)" },
  { id: "brutal",    label: "Brutal",    topChestM: 29.4,  clashMult: 3, clashAtTopM: 88.2,  note: "Graduate Team 1 here after Hard is locked (88.2M Clash pts/key)" },
  { id: "nightmare", label: "Nightmare", topChestM: 36.6,  clashMult: 4, clashAtTopM: 146.4, note: "Endgame Team 1 ceiling (146.4M Clash pts/key toward 1.2B Personal Milestone)" }
];

export const HYDRA_SIX_HEADS = [
  { id: "decay",     head: "Head of Decay",     threat: "Cleanses all Hydra debuffs + 100% Life Barrier", counterLabel: "Provoke",                tags: ["provoke"],                         names: ["visix the unbound", "wixwell", "husk", "bivald of the thorn", "krisk the ageless", "dhukk the pierced", "seeker", "maulie tankard", "archmage hellmut", "harima", "ukko"], critical: true },
  { id: "mischief",  head: "Head of Mischief",  threat: "Steals & spreads buffs + 75% AoE redirect",      counterLabel: "Block Buffs + Hex",      tags: ["block_buffs", "hex"], requiredAllTags: ["block_buffs", "hex"], names: ["uugo", "stonebound thisbe", "mithrala lifebane", "sun wukong", "mighty ukko", "michinaki", "akemtum", "archbishop pinthroy", "deliana"], critical: true },
  { id: "blight",    head: "Head of Blight",    threat: "Poison Cloud blocks non-burn crits",             counterLabel: "Block Buffs / AoE Burn", tags: ["block_buffs", "aoe_hp_burn", "hp_burn"], names: ["uugo", "stonebound thisbe", "artak", "mordecai", "drexthar bloodtwin", "geomancer", "ninja", "fahrakin the fat", "sun wukong"], critical: true },
  { id: "torment",   head: "Head of Torment",   threat: "True Fear counterattack when hit",               counterLabel: "Perfect Veil / Shamael / Cleanse", tags: ["veil", "cleanse", "block_debuffs"], names: ["inquisitor shamael", "shamael", "rector drath", "duchess lilitu", "elva autumnborn", "pythion", "mithrala lifebane", "tatura rimehide", "mavara the web diviner"], critical: true },
  { id: "wrath",     head: "Head of Wrath",     threat: "Massive Vengeance AoE nuke at 15 hits",          counterLabel: "50% Dec ATK + Revive",   tags: ["dec_atk", "revive"],               names: ["rector drath", "tagoar", "duchess lilitu", "pythion", "elva autumnborn", "dorothy gale", "stag knight", "stonebound thisbe", "artak", "visix the unbound"], critical: true },
  { id: "suffering", head: "Head of Suffering", threat: "Reflects dmg + Shields/Ally Protect",            counterLabel: "Dec SPD + Dual DPS",     tags: ["dec_spd", "aoe_dec_def", "enemy_max_hp", "aoe_nuke"], names: ["thor faehammer", "gnut", "husk", "royal guard", "stag knight", "visix the unbound", "deacon armstrong", "ninja", "whisper", "pelops the victor"], critical: false }
];

export const HYDRA_POST_REBALANCE_RULES = [
  "1,000-turn hard cap & 2× Neck HP damage cap — build steady multi-DPS throughput, not stalled infinite loops.",
  "Taunt NO LONGER blocks Devour, and Digestion HP scales steeply — NEVER run a single-DPS team (always bring 2 DPS!).",
  "Regrown heads gain 100% DR Serpent's Will — save AoE nukes until shields/DR drop or lean on HP Burn / Hex / Ignore DEF.",
  "Pre-Mithrala: Spread 3 keys for 4–6 doubled chests/wk (never overkill Normal). Post-Mithrala: Funnel best 6 into Team 1 → 1-Key Hard (20.4M = 40.8M Clash) → Brutal → NM!"
];

export const CHIMERA_DIFFICULTIES = [
  { id: "easy",      label: "Easy",            topChestM: 4.15,  spd: 150, acc: 150, res: 100, embrysBreakpoint: false, note: "Early Clan Gold + starter Relic mats (unlocks Lvl 33)" },
  { id: "normal",    label: "Normal",          topChestM: 9.75,  spd: 175, acc: 200, res: 150, embrysBreakpoint: false, note: "Early progression chest" },
  { id: "hard",      label: "Hard",            topChestM: 20.5,  spd: 210, acc: 260, res: 250, embrysBreakpoint: false, note: "Stepping stone before Brutal Embrys farm" },
  { id: "brutal",    label: "Brutal",          topChestM: 36.0,  spd: 245, acc: 330, res: 350, embrysBreakpoint: true,  note: "GATE 3 EMBRYS BREAKPOINT: 2× Brutal Master Chest (36.0M+) = deterministic 1–2 Embrys frags/chest!" },
  { id: "nightmare", label: "Nightmare",       topChestM: 84.0,  spd: 275, acc: 400, res: 450, embrysBreakpoint: false, note: "Strong Mythical/Leggo Relic mats pre-UNM" },
  { id: "unm",       label: "Ultra-Nightmare", topChestM: 112.5, spd: 305, acc: 475, res: 550, embrysBreakpoint: false, note: "GATE 5 ENDGAME: Run BOTH weekly keys on UNM purely for Trial chains with Mythical Ocular Masses (up to 25/key) + 3★/4★ Basalt!" }
];

export const CHIMERA_FORMS = [
  { id: "ultimate", form: "Ultimate Form", mechanic: "-10% dmg per unbuffed champ; gains Savage Evolution every 3 Trials!", counterLabel: "50% Dec ATK + Block Buffs + Team Buffs", tags: ["dec_atk", "block_buffs", "inc_spd", "shield"] },
  { id: "ram",      form: "Ram Form",      mechanic: "Duel targets LOWEST C.DMG champ; A2 AoE Stuns low-RES squads.",       counterLabel: "Fear / True Fear A1 (lowest C.DMG) + RES / Block Debuffs", tags: ["block_debuffs", "cleanse", "fear", "revive"] },
  { id: "lion",     form: "Lion Form",     mechanic: "Hunter's Gaze targets HIGHEST DEF champ (5× Reflect / Pain Link!).",  counterLabel: "High-HP Tank (NOT Reviver!) + Leech / Heal / Reflect", tags: ["leech", "heal", "shield", "ally_protect"] },
  { id: "viper",    form: "Viper Form",    mechanic: "100% Heal Reduction + Necrosis punishes deaths; vulnerable to Block Active Skills.", counterLabel: "Cleanse + Shield + Revive / Block Active Skills", tags: ["cleanse", "shield", "revive", "skill_lockout"] }
];

export const CHIMERA_ENDGAME_RULES = [
  "Savage Evolution Cliffs: Every 3 Trials empowers Ultimate Form (7–9 ignores 25% DEF • 13–15 ignores Ally Protect • 22–24 ignores Shields • 25–27 ignores 100% DEF!). Skip lethal filler trials — target only chains holding Mythical Ocular Masses & Basalt!",
  "Patch 11.90 Relic Mercy Rule: ALWAYS craft pure 4-slot Mythical materials (100/craft → 20% base, guaranteed Mythical at 18th craft / 1,700 mats; guaranteed group Relic at 8th / 700 mats). Mixing even ONE lower-rarity slot voids BOTH mercy counters!"
];

export const LIVE_ARENA_BONUS_PRIORITY = [
  { order: 1, area: "Hydra", focus: "Ignore DEF → RES → ACC → SPD to Lv 6, then Ignore DEF to Lv 10", why: "Highest recurring Mythical/Stoneskin/Protection & 1.2B Clash milestone ROI." },
  { order: 2, area: "Faction Wars Hard", focus: "Cheap Grade 1 Bronze/Silver Crests (SPD / ACC / Ignore DEF)", why: "Unlocks 6★ Glyphs & Mythical Relic materials for minimal crest cost." },
  { order: 3, area: "Cursed City (Sintranos)", focus: "ACC / RES / SPD on tough Hard Soulcross stages", why: "Unlocks Merciless/Supersonic gear, Remnants & Mythical Relic mats. Tip: hold reserve crests once Hydra/FW Hard targets finish in case Chimera Area Bonuses expand." },
  { order: 4, area: "Demon Lord (WARNING!)", focus: "ACC only if needed — NEVER upgrade SPD mid-tune!", why: "Demon Lord SPD upgrades permanently alter True Speeds and break Unkillable/Block Damage tunes (and UNM only has 1,520 DEF!)." }
];

// Exact Slot-by-Slot True Speed Floors for Interactive Speed-Tune Calculator
export const UNM_SPEED_TUNE_SPECS = {
  "wixwell-shield": {
    name: "Budget Wixwell Shield Growth",
    auraAllowed: true,
    slots: [
      { slot: "Wixwell (4pc Reflex)", minSpd: 205, maxSpd: 225, note: "4,000+ DEF; 4pc Reflex accelerates Shield growth" },
      { slot: "Buff Extender #1 (Shield Set)", minSpd: 195, maxSpd: 215, note: "Standard Shield set (NOT Bolster!) — 3t cooldown" },
      { slot: "Buff Extender #2", minSpd: 190, maxSpd: 210, note: "3-turn cooldown Buff Extension" },
      { slot: "DPS #1 (Geomancer / Burn)", minSpd: 185, maxSpd: 205, note: "250+ ACC; Warmaster/Giant Slayer" },
      { slot: "DPS #2 / Support", minSpd: 175, maxSpd: 200, note: "Extra buffs help Wixwell scale shield faster!" }
    ]
  },
  "dem-warcaster": {
    name: "Dem-Warcaster Block Damage",
    auraAllowed: false,
    slots: [
      { slot: "Demytha (A3 & A2 Booked)", minSpd: 274, maxSpd: 290, note: "NO Lasting Gifts, NO Arcane Celerity / Reflex / Relentless" },
      { slot: "Warcaster (A3 Booked)", minSpd: 245, maxSpd: 265, note: "4-turn A3 Block Damage" },
      { slot: "DPS #1 / Cleanse (Spirit)", minSpd: 185, maxSpd: 195, note: "Block Debuffs or Cleanser for Spirit affinity" },
      { slot: "DPS #2", minSpd: 173, maxSpd: 179, note: "250+ ACC if placing Dec DEF / Weaken / Poisons" },
      { slot: "DPS #3", minSpd: 171, maxSpd: 177, note: "Pure damage (Fayne / Fahrakin / Geomancer / Thor)" }
    ]
  },
  "myth-heir-fu": {
    name: "Myth-Heir / Myth-Fu (2:1 / 3:1)",
    auraAllowed: true,
    slots: [
      { slot: "Demytha", minSpd: 274, maxSpd: 290, note: "3:1 speed anchor; NO Lasting Gifts!" },
      { slot: "Heiress", minSpd: 245, maxSpd: 263, note: "Must be faster than Force DPS on Spirit; Toxic set ideal" },
      { slot: "Deacon / Fu-Shan (Lead)", minSpd: 185, maxSpd: 195, note: "19%/24% SPD Aura adjusts gear speeds down!" },
      { slot: "Seeker", minSpd: 169, maxSpd: 185, note: "A2 TM Boost booked; NO TM masteries" },
      { slot: "DPS (Force on Spirit)", minSpd: 156, maxSpd: 168, note: "Must be Force affinity on Spirit CB so Heiress never takes stun" }
    ]
  },
  "budget-myth-heir": {
    name: "Budget Myth-Heir (2× Pain Keeper)",
    auraAllowed: false,
    slots: [
      { slot: "Demytha", minSpd: 286, maxSpd: 292, note: "Book A3/A2; NO Lasting Gifts" },
      { slot: "Heiress", minSpd: 259, maxSpd: 264, note: "Book A2" },
      { slot: "Pain Keeper #1", minSpd: 240, maxSpd: 244, note: "NO Counterattack masteries/accessories!" },
      { slot: "Pain Keeper #2", minSpd: 236, maxSpd: 240, note: "NO Counterattack masteries/accessories!" },
      { slot: "DPS", minSpd: 218, maxSpd: 223, note: "250+ ACC if debuffing" }
    ]
  },
  "slow-hellcat": {
    name: "Slow Hellcat (Helicath Solo BD)",
    auraAllowed: false,
    slots: [
      { slot: "Helicath", minSpd: 246, maxSpd: 248, note: "A3 booked to 4t (check A2 before booking!)" },
      { slot: "Block Debuffs / Doompriest", minSpd: 186, maxSpd: 188, note: "Cleanses Stun & Spirit Dec SPD every cycle" },
      { slot: "DPS #1", minSpd: 175, maxSpd: 178, note: "1:1 ratio — ultra low gear requirement" },
      { slot: "DPS #2", minSpd: 174, maxSpd: 177, note: "250+ ACC if debuffing" },
      { slot: "DPS #3", minSpd: 173, maxSpd: 176, note: "Pure damage" }
    ]
  },
  "heart-myth-eater": {
    name: "Heart Eater / MythEater",
    auraAllowed: false,
    slots: [
      { slot: "Maneater", minSpd: 286, maxSpd: 289, note: "A3 booked; 248 SPD in Emic Heart Eater variant" },
      { slot: "Demytha / Emic", minSpd: 171, maxSpd: 246, note: "Demytha ~171 (MythEater) or Emic ~246 (Heart Eater)" },
      { slot: "DPS #1", minSpd: 178, maxSpd: 205, note: "250+ ACC if debuffing" },
      { slot: "DPS #2", minSpd: 168, maxSpd: 178, note: "No TM boost masteries" },
      { slot: "DPS #3", minSpd: 159, maxSpd: 168, note: "No TM boost masteries" }
    ]
  },
  "bateater": {
    name: "Bateater (2:1 Double Maneater)",
    auraAllowed: false,
    slots: [
      { slot: "Fast Maneater", minSpd: 265, maxSpd: 268, note: "A3 booked" },
      { slot: "Seeker", minSpd: 248, maxSpd: 251, note: "A2 booked" },
      { slot: "Slow Maneater", minSpd: 240, maxSpd: 242, note: "A3 booked" },
      { slot: "Pain Keeper", minSpd: 240, maxSpd: 241, note: "NO Counterattack!" },
      { slot: "DPS", minSpd: 218, maxSpd: 222, note: "Must be slower than Pain Keeper" }
    ]
  },
  "budget-maneater": {
    name: "Budget Maneater (Stun Target)",
    auraAllowed: false,
    slots: [
      { slot: "Maneater", minSpd: 240, maxSpd: 241, note: "A3 booked" },
      { slot: "Pain Keeper", minSpd: 218, maxSpd: 222, note: "A3 booked; NO Counterattack!" },
      { slot: "DPS #1", minSpd: 175, maxSpd: 178, note: "Higher DEF than Stun Target" },
      { slot: "DPS #2", minSpd: 175, maxSpd: 178, note: "Higher DEF than Stun Target" },
      { slot: "Slow Boi Stun Target", minSpd: 111, maxSpd: 118, note: "Highest HP, lowest DEF; NO Lifesteal/Heal" }
    ]
  },
  "double-ally-protect": {
    name: "Traditional Killable (1:1 UNM)",
    auraAllowed: true,
    slots: [
      { slot: "Cleanser / Block Debuffs", minSpd: 191, maxSpd: 209, note: "Fastest on team so Stun/Dec SPD clears immediately" },
      { slot: "Ally Protector #1 / Mitigation", minSpd: 191, maxSpd: 205, note: "≥3,500 DEF & ≥42.5k HP" },
      { slot: "50% Decrease ATK", minSpd: 191, maxSpd: 205, note: "250+ ACC on UNM (195+ on NM)" },
      { slot: "DPS #1 (Burn / Poison)", minSpd: 191, maxSpd: 202, note: "Warmaster / Giant Slayer + Leech/Lifesteal" },
      { slot: "DPS #2 / Ally Attack", minSpd: 191, maxSpd: 200, note: "1:1 sync above UNM 190 SPD boss" }
    ]
  }
};

export const ALL_FACTIONS = [
  "Banner Lords", "High Elves", "Sacred Order", "Barbarians",
  "Ogryn Tribes", "Lizardmen", "Skinwalkers", "Orcs",
  "Demonspawn", "Undead Hordes", "Dark Elves", "Knights Revenant",
  "Dwarves", "Shadowkin", "Sylvan Watchers"
];
