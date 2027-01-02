// Universal Cold-Start & Per-Champion Regression Suite for Raid F2P Decision Engine
// Run with: gjs -m /home/tehdad/raid-f2p-decision-engine/tests/universal_regression.mjs

import {
  buildDailyPlan,
  applyAutomaticRollovers,
  recordActiveLoginDay,
  computeTrueSpeed,
  simulateWhatIfBuild,
  buildAutoFilledRoadmap
} from "file:///home/tehdad/raid-f2p-decision-engine/public/js/engine/rulesEngine.js";
import { CHIMERA_DIFFICULTIES, BANK_CATALOG, SACRED_FUSION_FLOOR, formatTagLabel } from "file:///home/tehdad/raid-f2p-decision-engine/public/js/engine/constants.js";
import { optimizeSingleChampion, optimizeTeamJoint, getChampionGlobalBonuses } from "file:///home/tehdad/raid-f2p-decision-engine/public/js/engine/gearOptimizer.js";
import { evaluateArenaAdvisor } from "file:///home/tehdad/raid-f2p-decision-engine/public/js/engine/arenaAdvisor.js";

function assert(cond, msg) {
  if (!cond) throw new Error("FAIL: " + msg);
}

const FIXED_NOW = new Date("2026-12-29T18:00:00Z");

// =========================================================================
// TEST 1: Cold-Start Day-1 Account (0 locked queues, unknown manual banks)
// =========================================================================
const starterDb = {
  meta: { profile_name: "Fresh Day-1 Account", is_seed_data: true },
  settings: { available_minutes: 60, fusion_floors: { silver_min_m: 25, gems_min: 1500, sr_min_pts: 3500 } },
  account_snapshot: {
    account_level: 14, energy_curr: 85, energy_cap: 84, silver_m: 0.4, gems: 820,
    shards_sacred: 0, shards_void: 0, shards_ancient: 2, shards_mystery: 35
  },
  roster_champions: [],
  build_candidates: [
    { champ_id: "1", name: "Kael", rarity: "Rare", role: "Attack", faction: "Dark Elves", rank: 4, level: 40, equipped_gear_count: 6, books_total: 11, books_invested: 4, books_left: 7, cooldown_books_left: 1, kit_tags: ["aoe_nuke", "poison"], multipliers: ["4.65*ATK"] },
    { champ_id: "2", name: "Warmaiden", rarity: "Rare", role: "Attack", faction: "Barbarians", rank: 3, level: 30, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["aoe_dec_def", "dec_def"], multipliers: ["3.4*ATK"] },
    { champ_id: "3", name: "Jizoh", rarity: "Epic", role: "Defense", faction: "Lizardmen", rank: 4, level: 1, equipped_gear_count: 0, books_total: 12, books_invested: 0, books_left: 12, cooldown_books_left: 3, kit_tags: ["shield", "provoke"], multipliers: ["3.0*DEF"] }
  ],
  calendar_events: [],
  progression_blockers: []
};

const starterPlan = buildDailyPlan(starterDb, FIXED_NOW);
assert(starterPlan.accountStage.isStarter === true, "Cold-start Lvl 14 detected as starter");
assert(starterPlan.teamComposer.activeGate.gate === 1, "Cold-start lands on Gate 1");
assert(starterPlan.buildPriorities.topPick.name === "Kael", `Day-1 top build must be Kael, got ${starterPlan.buildPriorities.topPick?.name}`);
assert(starterPlan.bookRoi.tomesKnown === false, "Unentered tomes must be reported as unknown (tomesKnown=false)");
assert(starterPlan.buildPriorities.topPick.scoreBreakdownText.includes("Role Gap"), "Score breakdown text populated");

// =========================================================================
// TEST 2: Mid-Game Per-Champion Scoring, What-If, Book ROI, Breadth & Audit
// =========================================================================
const midDb = {
  meta: { profile_name: "Mid-Game Universal Test" },
  settings: { available_minutes: 90, fusion_floors: { silver_min_m: 25, gems_min: 1500, sr_min_pts: 3500 } },
  account_snapshot: {
    account_level: 59, energy_curr: 70, energy_cap: 129, silver_m: 15, gems: 1600,
    books_epic: 2, books_leg: 0, tomes_synced_live: true,
    stage20_dungeons: { dragon: true, spider: true, fire_knight: true, ice_golem: true },
    progression_profile: { cb_keys_per_day: "2-key UNM + 1-key NM" }
  },
  roster_champions: [
    { champ_id: "10", name: "Dorothy Gale", rarity: "Legendary", role: "Support", faction: "Banner Lords", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 12, books_invested: 12, books_left: 0, cooldown_books_left: 0, kit_tags: ["revive", "heal", "shield"] },
    { champ_id: "11", name: "Thor Faehammer", rarity: "Legendary", role: "Attack", faction: "Barbarians", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 10, books_invested: 5, books_left: 5, cooldown_books_left: 2, kit_tags: ["aoe_nuke", "dec_spd"] },
    { champ_id: "12", name: "Geomancer", rarity: "Epic", role: "Attack", faction: "Dwarves", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 11, books_invested: 11, books_left: 0, cooldown_books_left: 0, kit_tags: ["hp_burn", "weaken", "tm_control"] },
    { champ_id: "13", name: "Demytha", rarity: "Epic", role: "Support", faction: "Dwarves", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 10, books_invested: 6, books_left: 4, cooldown_books_left: 1, kit_tags: ["block_damage", "buff_extend", "heal"] },
    { champ_id: "14", name: "Warcaster", rarity: "Epic", role: "Support", faction: "Banner Lords", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 8, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["block_damage"] },
    { champ_id: "15", name: "Fayne", rarity: "Epic", role: "Attack", faction: "Skinwalkers", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 14, books_invested: 14, books_left: 0, cooldown_books_left: 0, kit_tags: ["poison", "dec_def", "weaken", "dec_atk"] }
  ],
  build_candidates: [
    { champ_id: "72", name: "Rector Drath", rarity: "Epic", role: "Support", faction: "Knight Revenant", rank: 5, level: 50, equipped_gear_count: 8, books_total: 10, books_invested: 8, books_left: 2, cooldown_books_left: 1, kit_tags: ["revive", "veil", "heal", "dec_atk", "aoe_nuke"], multipliers: ["3.0*ATK"] },
    { champ_id: "90", name: "Stonebound Thisbe", rarity: "Epic", role: "Support", faction: "Dwarves", rank: 4, level: 40, equipped_gear_count: 0, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["block_buffs", "hex", "dec_atk"], multipliers: ["2.9*ATK"] },
    { champ_id: "91", name: "Malkith Bloodflock", rarity: "Epic", role: "Support", faction: "Undead Hordes", rank: 4, level: 1, equipped_gear_count: 0, books_total: 12, books_invested: 0, books_left: 12, cooldown_books_left: 3, kit_tags: ["revive", "shield", "buff_extend", "aoe_nuke"], multipliers: ["4.5*ATK"] },
    { champ_id: "92", name: "Uugo", rarity: "Epic", role: "Support", faction: "Ogryn Tribes", rank: 4, level: 40, equipped_gear_count: 0, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["block_buffs", "aoe_dec_def", "leech", "cleanse", "heal"], multipliers: ["2.8*ATK"] },
    { champ_id: "93", name: "Coldheart", rarity: "Rare", role: "Attack", faction: "Dark Elves", rank: 4, level: 40, equipped_gear_count: 0, books_total: 11, books_invested: 11, books_left: 0, cooldown_books_left: 0, kit_tags: ["enemy_max_hp", "tm_control", "block_heal"], multipliers: ["0.1*TRG_HP"] },
    { champ_id: "94", name: "ZeroTagTester", rarity: "Epic", role: "Support", faction: "Orcs", rank: 4, level: 1, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: [] }
  ],
  calendar_events: [],
  progression_blockers: []
};

const midPlan = buildDailyPlan(midDb, FIXED_NOW);
const rector = midPlan.buildPriorities.candidates.find(c => c.name === "Rector Drath");
const malkith = midPlan.buildPriorities.candidates.find(c => c.name === "Malkith Bloodflock");
const thisbe = midPlan.buildPriorities.candidates.find(c => c.name === "Stonebound Thisbe");
const uugo = midPlan.buildPriorities.candidates.find(c => c.name === "Uugo");
assert(rector.score > malkith.score + 20, `Rector (${rector.score}) must crush Malkith (${malkith.score})`);
assert(thisbe.score > malkith.score, `Thisbe (${thisbe.score}) must beat Malkith (${malkith.score})`);
assert(uugo.score > malkith.score, `Uugo (${uugo.score}) must beat Malkith (${malkith.score})`);
assert(!rector.kitLabels.includes("AoE Nuke"), "Support Rector must NOT carry AoE Nuke");
assert(rector.kitLabels.includes("Veil") && rector.kitLabels.includes("Heal"), "Rector carries Veil & Heal");

// What-If Simulator: Stonebound Thisbe vs Malkith (Thisbe plugs Hydra Block Buffs + Hex!)
const sim = simulateWhatIfBuild(midDb, "Stonebound Thisbe", "Malkith Bloodflock", midDb.account_snapshot, midPlan.accountStage, midPlan.liveDynamics);
assert(sim.simA.hydraDelta >= 1, `Thisbe must add Hydra heads, got delta=${sim.simA.hydraDelta}`);
assert(sim.verdict.includes("Stonebound Thisbe"), `What-If verdict should pick Thisbe: ${sim.verdict}`);

// Live Book ROI: Demytha (1 CD book left + UNM enabler!) should be #1
assert(midPlan.bookRoi.tomesKnown === true, "Live synced tomes known");
assert(midPlan.bookRoi.targets[0].name === "Demytha", `Top Book ROI should be Demytha (1 CD), got ${midPlan.bookRoi.targets[0]?.name}`);

// Speed-Tune True Speed Calculator: Demytha (102 base, 274 disp, 2 Speed sets, 1 Perc set, Lore of Steel, 0% aura)
const ts = computeTrueSpeed(102, 274, 2, 1, 0, true, 0);
assert(ts.trueSpeed >= 273.5 && ts.trueSpeed <= 275.0, `Unexpected Demytha true speed: ${ts.trueSpeed}`);
const tsAura = computeTrueSpeed(102, 255, 2, 1, 0, true, 19);
assert(tsAura.trueSpeed >= 273.5 && tsAura.trueSpeed <= 275.5, `19% Deacon aura should bring 255 disp to ~274.4 true speed, got ${tsAura.trueSpeed}`);

// Roster Breadth & Tag Audit & Auto-Fill Roadmap
assert(midPlan.rosterBreadth.factionRows.length === 15, "All 15 factions audited in Breadth planner");
assert(midPlan.tagAudit.missingCount === 1, `Tag Audit must flag exactly 1 zero-tag champ (ZeroTagTester), got ${midPlan.tagAudit.missingCount}`);
const autoRm = buildAutoFilledRoadmap(midPlan);
assert(autoRm.nextSix.length >= 3 && autoRm.bookTargets.length >= 2, "Auto-Fill Roadmap generates Next 6* & Book ROI queue");

// =========================================================================
// TEST 3: Dec 29 QA Audit Sign-Off Regressions (P0-1..4, P1-1..7, P2-1..4)
// =========================================================================
const qaDb = {
  meta: { profile_name: "ThanoryTheDad QA Audit", is_seed_data: false },
  settings: { available_minutes: 90, fusion_floors: { silver_min_m: 25, gems_min: 1500, sr_min_pts: 3500 } },
  account_snapshot: {
    account_level: 59, energy_curr: 37, energy_cap: 129, silver_m: 6.09, gems: 1693,
    shards_sacred: 0, shards_void: 1, shards_ancient: 9, shards_primal: 2, shards_mystery: 612,
    books_epic: 1, books_leg: 0, tomes_synced_live: true,
    dt_gold_keys_today: 10, dt_silver_keys_today: 0,
    dt_norm_floor: 120, dt_hard_floor: 50,
    // P1-2: Unconfigured stage20_dungeons (null / blank) must evaluate UNKNOWN, not 0/4 FAIL!
    stage20_dungeons: { dragon: null, spider: null, fire_knight: null, ice_golem: null },
    progression_profile: { cb_keys_per_day: "2-key UNM + 1-key NM", faction_wars_stars: null }
  },
  live_clan_progress: {
    demon_lord: [
      { difficulty: "Ultra-Nightmare", damage_m: 85.64, top_chest_m: 70.27, top_chest_hit: true },
      { difficulty: "Nightmare", damage_m: 45.2, top_chest_m: 39.2, top_chest_hit: true }
    ],
    hydra: [{ difficulty: "Hard", damage_m: 23.76, top_chest_m: 20.4, top_chest_hit: true }],
    chimera: [{ difficulty: "Normal", damage_m: 9.6, top_chest_m: 9.75, top_chest_hit: false }]
  },
  live_quests: {
    daily_completed: 8, daily_total: 8,
    advanced_completed: 11, advanced_total: 11,
    pending_rewards: {}, remaining_rewards: {}
  },
  roster_champions: [
    { champ_id: "1", name: "Kael", rarity: "Rare", role: "Attack", faction: "Dark Elves", affinity: "Magic", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 11, books_invested: 11, books_left: 0, cooldown_books_left: 0, kit_tags: ["aoe_nuke", "poison"] },
    { champ_id: "2", name: "Thor Faehammer", rarity: "Legendary", role: "Attack", faction: "Barbarians", affinity: "Magic", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 10, books_invested: 6, books_left: 4, cooldown_books_left: 2, a2_cd_left: 1, a3_cd_left: 1, skill_cd_details: ["A2: 1 CD", "A3: 1 CD"], kit_tags: ["aoe_nuke", "dec_spd"] },
    { champ_id: "3", name: "Geomancer", rarity: "Epic", role: "Attack", faction: "Dwarves", affinity: "Force", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 11, books_invested: 11, books_left: 0, cooldown_books_left: 0, kit_tags: ["hp_burn", "weaken", "tm_control"] },
    { champ_id: "4", name: "Deacon Armstrong", rarity: "Epic", role: "Support", faction: "Sacred Order", affinity: "Spirit", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 13, books_invested: 13, books_left: 0, cooldown_books_left: 0, kit_tags: ["tm_boost", "aoe_dec_def", "leech"] },
    { champ_id: "5", name: "Demytha", rarity: "Epic", role: "Support", faction: "Dwarves", affinity: "Void", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 10, books_invested: 5, books_left: 5, cooldown_books_left: 1, a3_cd_left: 1, skill_cd_details: ["A3: 1 CD"], kit_tags: ["block_damage", "buff_extend", "heal"] },
    { champ_id: "6", name: "Warcaster", rarity: "Epic", role: "Support", faction: "Banner Lords", affinity: "Void", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 3, a2_cd_left: 1, a3_cd_left: 2, skill_cd_details: ["A2: 1 CD", "A3: 2 CD"], kit_tags: ["block_damage", "block_buffs"] },
    { champ_id: "7", name: "Dorothy Gale", rarity: "Legendary", role: "Support", faction: "Banner Lords", affinity: "Spirit", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 12, books_invested: 12, books_left: 0, cooldown_books_left: 0, kit_tags: ["revive", "heal", "shield"] },
    { champ_id: "8", name: "Fayne", rarity: "Epic", role: "Attack", faction: "Skinwalkers", affinity: "Spirit", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 14, books_invested: 14, books_left: 0, cooldown_books_left: 0, kit_tags: ["poison", "dec_def", "weaken", "dec_atk"] },
    { champ_id: "9", name: "Miscreated Monster", rarity: "Epic", role: "HP", faction: "Knight Revenant", affinity: "Magic", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 12, books_invested: 12, books_left: 0, cooldown_books_left: 0, kit_tags: ["shield", "ally_prot"] },
    { champ_id: "10", name: "Pelops the Victor", rarity: "Legendary", role: "HP", faction: "High Elves", affinity: "Spirit", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 10, books_invested: 10, books_left: 0, cooldown_books_left: 0, kit_tags: ["provoke", "dec_atk"] },
    { champ_id: "11", name: "Mavara the Web Diviner", rarity: "Legendary", role: "Support", faction: "Dark Elves", affinity: "Magic", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 12, books_invested: 12, books_left: 0, cooldown_books_left: 0, kit_tags: ["cleanse", "heal"] },
    { champ_id: "12", name: "Fahrakin the Fat", rarity: "Epic", role: "Attack", faction: "Barbarians", affinity: "Spirit", rank: 6, level: 60, masteries_done: true, equipped_gear_count: 9, books_total: 12, books_invested: 12, books_left: 0, cooldown_books_left: 0, kit_tags: ["ally_atk", "hp_burn", "poison", "dec_def"] },
    { champ_id: "13", name: "Valeria", rarity: "Legendary", role: "Attack", faction: "Sacred Order", affinity: "Force", rank: 6, level: 60, masteries_done: false, equipped_gear_count: 9, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["aoe_nuke"] },
    { champ_id: "14", name: "Deephook Nagis", rarity: "Legendary", role: "Defense", faction: "Ogryn Tribes", affinity: "Void", rank: 6, level: 60, masteries_done: false, equipped_gear_count: 9, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["provoke"] },
    { champ_id: "15", name: "Admiral Blacktusk", rarity: "Legendary", role: "Defense", faction: "Dwarves", affinity: "Spirit", rank: 6, level: 60, masteries_done: false, equipped_gear_count: 9, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["dec_atk"] }
  ],
  build_candidates: [
    // P0-1 Target-scoped fixtures: self/single effects must NOT use team-wide tags!
    { champ_id: "201", name: "Ripperfist", rarity: "Rare", role: "Attack", faction: "Ogryn Tribes", rank: 3, level: 1, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 1, kit_tags: ["self_cd_reset"] },
    { champ_id: "202", name: "Fellhound", rarity: "Rare", role: "Defense", faction: "Demonspawn", rank: 3, level: 1, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 1, kit_tags: ["single_block_damage"] },
    { champ_id: "203", name: "Dhukk the Pierced", rarity: "Epic", role: "Defense", faction: "Orcs", rank: 4, level: 1, equipped_gear_count: 0, books_total: 12, books_invested: 0, books_left: 12, cooldown_books_left: 2, kit_tags: ["aoe_dec_def", "dec_atk", "provoke", "self_unkillable"] },
    { champ_id: "204", name: "Dirandil", rarity: "Epic", role: "Attack", faction: "High Elves", rank: 4, level: 1, equipped_gear_count: 0, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["self_veil"] },
    { champ_id: "205", name: "Bushi", rarity: "Epic", role: "Attack", faction: "Shadowkin", rank: 4, level: 1, equipped_gear_count: 0, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["self_revive"] },
    { champ_id: "206", name: "Rector Drath", rarity: "Epic", role: "Support", faction: "Knight Revenant", rank: 5, level: 50, equipped_gear_count: 8, books_total: 12, books_invested: 1, books_left: 11, cooldown_books_left: 3, kit_tags: ["revive", "veil", "heal", "dec_atk", "revive_tm_fill"] },
    { champ_id: "207", name: "Stonebound Thisbe", rarity: "Epic", role: "Support", faction: "Dwarves", rank: 4, level: 40, equipped_gear_count: 0, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["block_buffs", "hex", "dec_atk"] },
    { champ_id: "208", name: "Tagoar", rarity: "Epic", role: "Support", faction: "Orcs", rank: 5, level: 50, equipped_gear_count: 2, books_total: 11, books_invested: 0, books_left: 11, cooldown_books_left: 2, kit_tags: ["revive", "heal", "shield", "inc_spd"] },
    { champ_id: "209", name: "Pain Keeper", rarity: "Rare", role: "HP", faction: "Dark Elves", rank: 3, level: 1, equipped_gear_count: 0, books_total: 14, books_invested: 0, books_left: 14, cooldown_books_left: 3, kit_tags: ["cd_reset", "heal"] },
    { champ_id: "210", name: "Renegade", rarity: "Rare", role: "Support", faction: "Knight Revenant", rank: 3, level: 1, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["cd_reset"] },
    { champ_id: "211", name: "Jizoh", rarity: "Epic", role: "Defense", faction: "Lizardmen", rank: 4, level: 40, equipped_gear_count: 0, books_total: 12, books_invested: 0, books_left: 12, cooldown_books_left: 1, kit_tags: ["shield", "provoke"] },
    { champ_id: "212", name: "Mausoleum Mage", rarity: "Epic", role: "Support", faction: "Undead Hordes", rank: 4, level: 1, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["block_debuffs", "cleanse", "heal"] },
    { champ_id: "213", name: "Magnarr", rarity: "Epic", role: "HP", faction: "Demonspawn", rank: 4, level: 1, equipped_gear_count: 0, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 2, kit_tags: ["aoe_nuke"] }
  ],
  calendar_events: [
    { id: "cvc-146", name: "CvC Tournament (Personal Rewards)", category: "CVC_PR", start_utc: "2026-12-29T09:00:00Z", end_utc: "2026-12-31T09:00:00Z" }
  ],
  progression_blockers: []
};

const qaPlan = buildDailyPlan(qaDb, FIXED_NOW);

// P0-1: Target-scoped self/single tags do NOT leak team roles
const byQaName = (n) => qaPlan.tagAudit.rows.find(r => r.name === n);
assert(!byQaName("Ripperfist").tags.includes("cd_reset"), "P0-1: Ripperfist must not have team cd_reset");
assert(!byQaName("Fellhound").tags.includes("block_damage"), "P0-1: Fellhound must not have team block_damage");
assert(!byQaName("Dhukk the Pierced").tags.includes("unkillable"), "P0-1: Dhukk must not have team unkillable");
assert(!byQaName("Dirandil").tags.includes("veil"), "P0-1: Dirandil must not have team veil");
assert(!byQaName("Bushi").tags.includes("revive"), "P0-1: Bushi must not have team revive");
assert(!byQaName("Rector Drath").tags.includes("tm_boost"), "P0-1: Rector Drath must not have team tm_boost");
assert(byQaName("Mausoleum Mage").tags.includes("block_debuffs"), "P0-1: Mausoleum Mage carries block_debuffs");
assert(byQaName("Magnarr").tags.includes("aoe_nuke"), "P0-1: Magnarr carries aoe_nuke");

// P0-2: Owned 6* Demytha + Warcaster suppresses block_dmg build gap; Rares don't beat Thisbe/Tagoar
assert(!qaPlan.buildPriorities.accountGaps.some(g => g.id === "block_dmg"), "P0-2: Owned 6* Block Damage core must suppress block_dmg build gap");
const qaThisbe = qaPlan.buildPriorities.candidates.find(c => c.name === "Stonebound Thisbe");
const qaPainKeeper = qaPlan.buildPriorities.candidates.find(c => c.name === "Pain Keeper");
const qaRipperfist = qaPlan.buildPriorities.candidates.find(c => c.name === "Ripperfist");
assert(qaThisbe.score > qaPainKeeper.score, `P0-2: Thisbe (${qaThisbe.score}) must beat 3* Pain Keeper (${qaPainKeeper.score}) when Block Damage core is owned`);
assert(qaThisbe.score > qaRipperfist.score, `P0-2: Thisbe (${qaThisbe.score}) must beat Ripperfist (${qaRipperfist.score})`);

// P0-3: Doom Tower Faction & Type Secret Rooms match Kael/Thor/Geomancer/Deacon
const normRooms = qaPlan.doomTower.normalRooms;
const hardRooms = qaPlan.doomTower.hardRooms;
const srAttack = normRooms.find(r => r.filter?.type === "attack");
const srDwarves = normRooms.find(r => r.filter?.faction === "Dwarves");
const srSacredOrder = normRooms.find(r => r.filter?.faction === "Sacred Order");
const srDarkElves = hardRooms.find(r => r.filter?.faction === "Dark Elves");
const srNames = (r) => (r?.eligibility?.champions || []).map(c => c.name);
assert(srAttack && srNames(srAttack).includes("Kael") && srNames(srAttack).includes("Thor Faehammer") && srNames(srAttack).includes("Geomancer"), "P0-3: Attack Secret Room must match Kael, Thor, and Geomancer");
assert(srDwarves && srNames(srDwarves).includes("Geomancer") && srNames(srDwarves).includes("Demytha"), "P0-3: Dwarves Secret Room must match Geomancer & Demytha");
assert(srSacredOrder && srNames(srSacredOrder).includes("Deacon Armstrong"), "P0-3: Sacred Order Secret Room must match Deacon Armstrong");
assert(srDarkElves && srNames(srDarkElves).includes("Kael"), "P0-3: Dark Elves Secret Room must match Kael");

// P0-4: Jizoh 4* must NOT trigger BOOK TO COOLDOWN NOW; Demytha pending pinned in Book ROI
const jizohRoi = qaPlan.bookRoi.targets.find(t => t.name === "Jizoh");
const demythaRoi = qaPlan.bookRoi.targets.find(t => t.name === "Demytha");
assert(demythaRoi && qaPlan.bookRoi.targets[0].name === "Demytha", `P0-4: Pending Demytha must be pinned #1 in Book ROI, got ${qaPlan.bookRoi.targets[0]?.name}`);
assert(!jizohRoi || !jizohRoi.action.includes("BOOK TO COOLDOWN NOW"), `P0-4: Unbuilt 4* Jizoh must never recommend BOOK TO COOLDOWN NOW, got ${jizohRoi?.action}`);

// P1-1: Warcaster alone (block_buffs, 0 hex) must NOT satisfy Hydra Head of Mischief (6/6)
const mischief = qaPlan.teamComposer.hydra.headAudit.find(h => h.id === "mischief");
assert(mischief && !mischief.covered && mischief.partial === true, `P1-1: Warcaster alone must mark Mischief PARTIAL (missing hex), got covered=${mischief?.covered}, partial=${mischief?.partial}`);
assert(qaPlan.teamComposer.hydra.headsCoveredCount < 6, `P1-1: Hydra must NOT claim 6/6 without Hex, got ${qaPlan.teamComposer.hydra.headsCoveredCount}/6`);

// P1-2: Cold-start blank Stage 20 dungeons evaluate UNKNOWN, not 0/4 FAIL
const s20Check = qaPlan.readiness.checks.find(c => c.id === "stage20");
assert(s20Check && s20Check.unknown === true && s20Check.current === null, "P1-2: Blank stage20_dungeons must evaluate unknown=true, current=null (NOT 0/4 FAIL)");
assert(qaPlan.journey.milestones.find(m => m.id === "dungeons_20" || m.label.includes("Stage 20"))?.unknown === true, "P1-2: Playbook Stage 20 milestone must be UNKNOWN");

// P1-5: What-If Simulator projects UNM/Hydra/Chimera chest/key shifts
const qaSim = simulateWhatIfBuild(qaDb, "Stonebound Thisbe", "Rector Drath", qaDb.account_snapshot, qaPlan.accountStage, qaPlan.liveDynamics);
assert(qaSim.simA.hydraDelta >= 1, `P1-5/P1-1: Adding Stonebound Thisbe must flip Mischief from partial to covered (+1 head), got ${qaSim.simA.hydraDelta}`);
assert(Boolean(qaSim.simA.unmKeyShift) && Boolean(qaSim.simA.hydraChestShift) && Boolean(qaSim.simA.chimeraChestShift), "P1-5: What-If must return projected UNM key shift, Hydra Clash tier & Chimera chest shift");

// P1-6: Chimera Top Chest floors match constants (Normal 9.75M, Hard 20.5M, Brutal 36.0M)
const chFloor = (id) => CHIMERA_DIFFICULTIES.find(d => d.id === id)?.topChestM;
assert(chFloor("normal") === 9.75 && chFloor("hard") === 20.5 && chFloor("brutal") === 36.0, "P1-6: Chimera difficulty floors must be 9.75 / 20.5 / 36.0");

// P1-7: Breadth Hydra Phase & Tag booster count (Rector Drath revive_tm_fill excluded)
assert(qaPlan.rosterBreadth.ownsMithrala === false && qaPlan.rosterBreadth.hydraPhase.id === "pre_mithrala", "P1-7: Pre-Mithrala routing active when Mithrala not owned");
const tagBoosters = qaPlan.rosterBreadth.tagRoles.find(r => r.label.includes("TM Boosters"));
assert(tagBoosters && tagBoosters.count === 1, `P1-7: Only Deacon (team tm_boost) should count in Tag TM Boosters (not Rector revive_tm_fill), got ${tagBoosters?.count}`);

// P2-1: 0 Left DT Silver Keys auto-checks and consumes 0m; Daily Reset alert does NOT nag when 8/8 & 11/11 done
const dtSilverTask = (qaPlan.allTasks || qaPlan.selectedTasks || []).find(t => t.id === "t-dt-silver" || String(t.title || "").includes("Doom Tower Silver"));
assert(dtSilverTask && dtSilverTask.completed === true && dtSilverTask.estMinutes === 0, `P2-1: 0 Left DT Silver Keys must auto-complete with 0m, got completed=${dtSilverTask?.completed}, est=${dtSilverTask?.estMinutes}`);
assert(!qaPlan.criticalAlerts.some(a => a.title.includes("DAILY RESET") && String(a.detail || "").includes("Claim all Daily")), "P2-1: Must not nag to claim Daily/Advanced quests when 8/8 & 11/11 already completed");

// P2-3: Active PR CvC copy reflects live state (does NOT say 'until Tuesday!')
const cvcRec = (qaPlan.overlaps?.recommendations || []).find(r => r.type === "LIVE_PR_CVC" || String(r.title || "").includes("PR CvC") || String(r.title || "").includes("CvC"));
assert(cvcRec && !String(cvcRec.detail || "").includes("until Tuesday"), `P2-3: Active PR CvC rec must use live CvC copy, got: ${cvcRec?.detail}`);

// P2-4: Gate 1 COMPLETE when 15x 6* owned; strictly ONE gate marked ACTIVE FOCUS
const g1 = qaPlan.teamComposer.gates.find(g => g.gate === 1);
const activeGates = qaPlan.teamComposer.gates.filter(g => g.status === "ACTIVE FOCUS");
assert(g1 && g1.done === true && g1.status === "COMPLETE ✓", `P2-4: Gate 1 must be COMPLETE ✓, got ${g1?.status}`);
assert(activeGates.length === 1, `P2-4: Strictly 1 gate should be ACTIVE FOCUS, got ${activeGates.length}`);

// Demon Lord 0-key waiting logic: when UNM is already locked and 0 keys remain (regen in 2h 18m),
// DO THIS RIGHT NOW must NOT recommend Demon Lord, and the task must indicate UNM ✓ -> wait for NM key!
const cbWaitDb = JSON.parse(JSON.stringify(qaDb));
cbWaitDb.account_snapshot.cb_keys_remaining = 0;
cbWaitDb.account_snapshot.cb_keys_float = 0.62;
cbWaitDb.account_snapshot.snapshot_utc = FIXED_NOW.toISOString();
cbWaitDb.live_clan_progress.demon_lord = [
  { difficulty_id: 5, difficulty: "Ultra-Nightmare", damage: 85640000, damage_m: 85.64, top_threshold_m: 70.27, top_chest_unlocked: true, affinity: "Force", boss_downed: true },
  { difficulty_id: 4, difficulty: "Nightmare", damage: 0, damage_m: 0, top_threshold_m: 39.24, top_chest_unlocked: false, affinity: "Void", boss_downed: true }
];
const cbWaitPlan = buildDailyPlan(cbWaitDb, FIXED_NOW);
const dlWaitTask = cbWaitPlan.allTasks.find(t => t.id === "task-demon-lord");
assert(cbWaitPlan.liveDynamics.clanBoss.dlMode === "waiting_key", `Expected dlMode=waiting_key when 0 keys left, got ${cbWaitPlan.liveDynamics.clanBoss.dlMode}`);
assert(dlWaitTask && dlWaitTask.waiting === true && dlWaitTask.title.includes("UNM ✓") && dlWaitTask.title.includes("Nightmare"), `Expected UNM ✓ + Nightmare wait title, got ${dlWaitTask?.title}`);
assert(!cbWaitPlan.nextBestAction.label.includes("Demon Lord"), `DO THIS RIGHT NOW must not show Demon Lord while waiting on key regen, got: ${cbWaitPlan.nextBestAction.label}`);

// Hydra Hard top chest locked + <18 6*s: leftover keys become optional B-team (0m, not urgent Tuesday warn, not Do-Now!)
cbWaitDb.account_snapshot.hydra_keys_remaining = 2;
cbWaitDb.live_clan_progress.hydra = [
  { difficulty_id: 1, difficulty: "Hard", damage: 23760000, damage_m: 23.76, top_threshold_m: 20.4, top_chest_unlocked: true, boss_downed: true }
];
const hydraDonePlan = buildDailyPlan(cbWaitDb, FIXED_NOW);
const hydraTask = hydraDonePlan.allTasks.find(t => t.id === "task-hydra");
assert(hydraTask && hydraTask.optional === true && hydraTask.estMinutes === 0 && hydraTask.title.includes("Hard ✓"), `Expected Hydra Hard ✓ optional leftover task, got ${hydraTask?.title}`);
assert(!hydraDonePlan.criticalAlerts.some(a => a.severity === "warn" && a.title.includes("HYDRA FINAL SAFE DAY")), "Must not fire urgent Tuesday Hydra warning once Hard top chest is locked and <18 6*s built");

// Doom Tower Gold Key Ceiling until reset: removes DT Gold Keys from Do-Now & Daily Reset alert, auto-resets if climbed past floor!
const dtCeilDb = JSON.parse(JSON.stringify(cbWaitDb));
dtCeilDb.account_snapshot.dt_gold_keys_today = 10;
dtCeilDb.account_snapshot.dt_norm_floor = 120;
dtCeilDb.account_snapshot.dt_hard_floor = 50;
dtCeilDb.account_snapshot.dt_cycle_end_utc = "2027-01-05T00:00:00Z";
dtCeilDb.account_snapshot.dt_gold_ceiling = { active: true, floor: 50, rotation: 1, until_utc: "2027-01-05T00:00:00Z" };
const dtCeilPlan = buildDailyPlan(dtCeilDb, new Date("2026-12-29T23:00:00Z"));
const dtGoldTask = dtCeilPlan.allTasks.find(t => t.id === "task-dt-gold-keys");
assert(dtCeilPlan.doomTower.ceilingActive === true, "DT ceiling must be active at Hard F50 before reset");
assert(dtGoldTask && dtGoldTask.optional === true && dtGoldTask.estMinutes === 0 && dtGoldTask.badgeText === "AT CEILING ✓", `DT Gold Keys must be paused AT CEILING ✓, got ${dtGoldTask?.badgeText}`);
assert(!dtCeilPlan.nextBestAction.label.includes("Doom Tower"), `Do-Now must not recommend paused DT Gold Keys, got ${dtCeilPlan.nextBestAction.label}`);
assert(!dtCeilPlan.criticalAlerts.some(a => a.title.includes("DAILY RESET") && a.detail.includes("Doom Tower Gold Keys")), "Daily Reset alert must not nag about paused DT Gold Keys");
// Auto-resume when rotation resets (2027-01-06)
const dtAfterReset = buildDailyPlan(dtCeilDb, new Date("2027-01-06T12:00:00Z"));
assert(dtAfterReset.doomTower.ceilingActive === false, "DT ceiling must auto-expire once Doom Tower resets!");

// Top 3 Potential Teams across all 3 Clan Bosses & 7 Dungeons (with Needs 6* / Needs Mino 15 / Needs Books flags & non-overlapping Hydra!)
const actTop3 = qaPlan.activityTop3.activities;
assert(Object.keys(actTop3).length === 10, `Expected 10 activities (3 CB + 7 Dungeons), got ${Object.keys(actTop3).length}`);
for (const [k, a] of Object.entries(actTop3)) {
  assert(a.teams.length === 3, `Activity ${k} must have 3 potential teams`);
}
// Hydra 3 teams must have ZERO champion overlap across Teams 1, 2, and 3!
const hyAllNames = actTop3.hydra.teams.flatMap(t => t.members.map(m => m.name));
assert(new Set(hyAllNames).size === hyAllNames.length, "Hydra Top 3 teams must have ZERO overlapping champions!");
// Iron Twins Team #1 must include Demytha/Warcaster with Needs Books flags!
const itTeam1 = actTop3.iron_twins.teams[0];
const itDemytha = itTeam1.members.find(m => m.name === "Demytha");
assert(itDemytha && itDemytha.flags.some(f => f.kind === "books"), "Iron Twins Team #1 Demytha must carry Needs Books flag");
// Unmastered 6*s (e.g. Valeria/Nagis/Blacktusk) carry Needs Mino 15 flag when selected
const anyMinoFlag = Object.values(actTop3).flatMap(a => a.teams).flatMap(t => t.members).some(m => m.flags.some(f => f.kind === "mino"));
assert(anyMinoFlag, "Unmastered 6* champions in Top 3 teams must display Needs Mino 15 flag");

// =========================================================================
// TEST 13: CvC PR vs. Non-PR Detection (Anchor + Live Raid Override)
// =========================================================================
const nonPrDec29Plan = buildDailyPlan({
  ...qaDb,
  settings: { ...qaDb.settings, cvc_anchor_tuesday_utc: "2026-12-29T09:00:00Z", cvc_anchor_is_pr: false },
  calendar_events: [{
    event_id: "cvc-nonpr-dec29",
    name: "Clan vs. Clan (No Personal Rewards)",
    category: "CVC_NONPR",
    start_utc: "2026-12-29T09:00:00Z",
    end_utc: "2026-12-31T09:00:00Z"
  }]
}, new Date("2026-12-29T18:00:00Z"));
assert(nonPrDec29Plan.utc.cvc.isActive === true && nonPrDec29Plan.utc.cvc.isPr === false, "Dec 29 2026 CvC must evaluate as active Non-PR CvC");
assert(nonPrDec29Plan.overlaps.hasActiveCvcNonPr === true && nonPrDec29Plan.overlaps.hasActiveCvcPr === false, "Non-PR CvC must not trigger PR CvC spend advice");
assert(nonPrDec29Plan.overlaps.recommendations.some(r => r.type === "LIVE_NONPR_CVC"), "Non-PR CvC must emit LIVE_NONPR_CVC hold-books advisory");

const prJan12Plan = buildDailyPlan({
  ...qaDb,
  settings: { ...qaDb.settings, cvc_anchor_tuesday_utc: "2026-12-29T09:00:00Z", cvc_anchor_is_pr: false },
  calendar_events: []
}, new Date("2027-01-12T18:00:00Z"));
assert(prJan12Plan.utc.cvc.isActive === true && prJan12Plan.utc.cvc.isPr === true, "Jan 12 2027 CvC must alternate to Personal Rewards CvC");

// Live Raid memory (live_cvc_active=true, live_cvc_is_pr=false) overrides stale saved anchor=true & stale CVC_PR event
const liveOverridePlan = buildDailyPlan({
  ...qaDb,
  settings: { ...qaDb.settings, cvc_anchor_tuesday_utc: "2026-12-29T09:00:00Z", cvc_anchor_is_pr: true },
  account_snapshot: { ...qaDb.account_snapshot, live_cvc_active: true, live_cvc_is_pr: false },
  calendar_events: [{
    event_id: "cvc-pr-dec29",
    name: "Clan vs. Clan (Personal Rewards)",
    category: "CVC_PR",
    start_utc: "2026-12-29T09:00:00Z",
    end_utc: "2026-12-31T09:00:00Z"
  }]
}, new Date("2026-12-29T18:00:00Z"));
assert(liveOverridePlan.utc.cvc.isPr === false && liveOverridePlan.utc.cvc.detectedLive === true, "Live Raid CvC PR=false must override stale anchor");
assert(liveOverridePlan.overlaps.hasActiveCvcPr === false && liveOverridePlan.overlaps.hasActiveCvcNonPr === true, "Live Raid CvC PR=false must override stale CVC_PR calendar event");

// =========================================================================
// TEST 14: Login Day Auto-Count Upward strictly on Active UTC Days
// =========================================================================
const loginDb = {
  meta: { is_seed_data: false },
  settings: { account_day: 68, account_day_last_utc: "2026-12-29" },
  account_snapshot: { snapshot_utc: "2026-12-29T15:00:00Z", dt_gold_keys_today: 10, dt_silver_keys_today: 10 },
  daily_task_state: { date_utc: "2026-12-29", completed_ids: [] }
};
// Same UTC day activity does not double-count
assert(recordActiveLoginDay(loginDb, new Date("2026-12-29T22:00:00Z")) === false && loginDb.settings.account_day === 68, "Same UTC day must stay Day 68");
// Next day with NO activity (app left idle in tray, old snapshot_utc) must NOT increment
applyAutomaticRollovers(loginDb, new Date("2026-12-30T08:00:00Z"));
assert(loginDb.settings.account_day === 68, "Idle tray rollover without activity must NOT inflate Login Day");
// Next day WITH live Raid sync snapshot_utc increments +1 -> Day 69
loginDb.account_snapshot.snapshot_utc = "2026-12-30T14:00:00Z";
applyAutomaticRollovers(loginDb, new Date("2026-12-30T14:05:00Z"));
assert(loginDb.settings.account_day === 69 && loginDb.settings.account_day_last_utc === "2026-12-30", "Active UTC day must increment Login Day to 69");
// Skipping 3 offline days and logging in Jan 3 increments strictly by +1 -> Day 70 (NOT +4)
assert(recordActiveLoginDay(loginDb, new Date("2027-01-03T12:00:00Z")) === true, "New active day after gap must return true");
assert(loginDb.settings.account_day === 70 && loginDb.settings.account_day_last_utc === "2027-01-03", "Skipped offline days must only increment +1 on next active login day");

// =========================================================================
// TEST 15: Chimera No-Lockout 2-Key Recognition (In-Progress & Complete)
// =========================================================================
const chProgPlan = buildDailyPlan({
  ...qaDb,
  account_snapshot: { ...qaDb.account_snapshot, chimera_keys_remaining: 1 },
  live_clan_progress: {
    ...(qaDb.live_clan_progress || {}),
    chimera: [{ difficulty_id: 3, difficulty: "Hard", damage: 11_400_000, damage_m: 11.4, keys_spent: 1, top_threshold_m: 20.5, top_chest_unlocked: false, damage_to_top_m: 9.1 }]
  }
}, new Date("2026-12-29T18:00:00Z"));
const chProgTask = chProgPlan.allTasks.find(t => t.id === "task-chimera");
assert(chProgTask && /Reuse Team/i.test(chProgTask.title) && /NO champion lockout/i.test(chProgTask.reason), "Chimera 1-key in-progress Hard must guide player to reuse same team on Key #2");

const chDonePlan = buildDailyPlan({
  ...qaDb,
  account_snapshot: { ...qaDb.account_snapshot, chimera_keys_remaining: 0 },
  live_clan_progress: {
    ...(qaDb.live_clan_progress || {}),
    chimera: [{ difficulty_id: 3, difficulty: "Hard", damage: 22_100_000, damage_m: 22.1, keys_spent: 2, top_threshold_m: 20.5, top_chest_unlocked: true, damage_to_top_m: 0 }]
  }
}, new Date("2026-12-29T18:00:00Z"));
const chDoneTask = chDonePlan.allTasks.find(t => t.id === "task-chimera");
assert(chDoneTask && /2-Key Hard 22\.1M/i.test(chDoneTask.title) && chDoneTask.estMinutes === 0, "Chimera 2-key Hard max chest (0 keys left) must show 2-Key Complete ✓ and 0m");
assert(/Hard 20\.5M Locked/i.test(chDonePlan.teamComposer.chimera.phase.label), "Chimera Phase 1 must recognize 2-key Hard clear and point to 2-Key Brutal (~18M/key)");

// =========================================================================
// TEST 16: Doom Tower Live Rotation & Next Available Boss Team Suggestions
// =========================================================================
const dtBossPlan = buildDailyPlan({
  ...qaDb,
  account_snapshot: {
    ...qaDb.account_snapshot,
    dt_synced_live: true,
    dt_rotation: 1,
    dt_norm_floor: 120,
    dt_hard_floor: 49
  }
}, new Date("2026-12-29T18:00:00Z"));
assert(dtBossPlan.doomTower.syncedLive === true, "Doom Tower must reflect live sync state");
assert(dtBossPlan.dtBossSuggestions.nextNormal === null, "Normal 120/120 cleared must have no next Normal boss");
assert(dtBossPlan.dtBossSuggestions.nextHard && dtBossPlan.dtBossSuggestions.nextHard.floor === 50, "Hard floor 49 cleared must point to F50 as Next Hard Boss");
assert(dtBossPlan.dtBossSuggestions.nextHard.bossId === "scarab_king", "Rot 1 F50 must be Borgoth the Scarab King");
assert(dtBossPlan.dtBossSuggestions.nextHard.teams.length === 2 && dtBossPlan.dtBossSuggestions.nextHard.teams[0].members.length === 5, "Next Hard Boss must provide 2 roster-backed 5-champ teams");
assert(dtBossPlan.dtBossSuggestions.schedule.length === 12, "Full rotation boss schedule must cover all 12 boss floors (F10..F120)");

// =========================================================================
// TEST 17: Soul Merchant & Coin Advisor (Justin's exact 5,400 Mortal / 691 Immortal / Thor 1* scenario)
// =========================================================================
const soulShortPlan = buildDailyPlan({
  ...qaDb,
  account_snapshot: {
    ...qaDb.account_snapshot,
    soulstone_mortal: 4,
    soul_coins_mortal: 5400,
    soul_coins_immortal: 691,
    essence_immortal: 3,
    iron_twins_keys: 6
  },
  live_soul_merchant: {
    wishlist: ["Thor Faehammer"],
    offers: [{ name: "Thor Faehammer", grade: 1, rarity: "Legendary", perfect: true, bought: false, currency: "immortal_essence", price: 20, on_wishlist: true }]
  }
}, new Date("2026-12-29T18:00:00Z"));
assert(soulShortPlan.soulEconomy.mortalBuyableStones === 5 && soulShortPlan.soulEconomy.effectiveMortalStones === 9, "5,400 Mortal Coins must add +5 buyable Mortal Soulstones (4+5=9)");
assert(soulShortPlan.soulEconomy.immortalConvertibleEssence === 13 && soulShortPlan.soulEconomy.reachableImmortalEssence === 16, "691 Immortal Coins + 3 Essence must equal 16 reachable Essence");
assert(soulShortPlan.soulEconomy.offers[0].canBuyNow === false && /HOLD \(SHORT 4/i.test(soulShortPlan.soulEconomy.offers[0].action), "Thor 1* (20 Ess) when reachable=16 must say HOLD (SHORT 4 ESSENCE)");

const soulBuyPlan = buildDailyPlan({
  ...qaDb,
  account_snapshot: { ...qaDb.account_snapshot, soul_coins_immortal: 691, essence_immortal: 8 },
  live_soul_merchant: {
    wishlist: ["Thor Faehammer"],
    offers: [{ name: "Thor Faehammer", grade: 1, rarity: "Legendary", perfect: true, bought: false, currency: "immortal_essence", price: 20, on_wishlist: true }]
  }
}, new Date("2026-12-29T18:00:00Z"));
assert(soulBuyPlan.soulEconomy.offers[0].canBuyNow === true && /CONVERT COINS & BUY/i.test(soulBuyPlan.soulEconomy.offers[0].action), "Thor 1* (20 Ess) when reachable=21 must recommend CONVERT COINS & BUY!");
assert(soulBuyPlan.criticalAlerts.some(a => /SOUL MERCHANT: BUY Thor/i.test(a.title)), "Buyable wishlist soul must raise critical alert");

// =========================================================================
// TEST 18: Grim Forest Normal/Hard Decks + Gem Mine / Arena / Mission Live Alerts
// =========================================================================
const megaLivePlan = buildDailyPlan({
  ...qaDb,
  live_village: { gem_mine_level: 3, produced_gems: 15, great_hall_total: 42, great_hall_max_stat: 8 },
  live_arenas: { classic_league: "Gold III", classic_unclaimed_chest: true },
  live_missions: [{ id: 1, name: "Ascend a Void Champion to Level 6", description: "Ascend 1 Void champ to 6*", collected: 0, required: 1, completed: false }],
  live_endgame: { cursed_city_stages_cleared: 42, grim_forest_normal_level: 26, grim_forest_hard_level: 0, abyss_locked_champions: ["Kael"] }
}, new Date("2026-12-29T18:00:00Z"));
assert(megaLivePlan.grimForestDecks.normalDeck.members.length === 12, "Grim Forest Normal Deck must suggest 12 champions");
assert(megaLivePlan.grimForestDecks.hardDeck.members.length === 15, "Grim Forest Hard Deck must suggest 15 champions");
assert(megaLivePlan.criticalAlerts.some(a => /COLLECT GEM MINE/i.test(a.title)), "15/15 Gem Mine must raise alert");
assert(megaLivePlan.criticalAlerts.some(a => /CLAIM WEEKLY CLASSIC ARENA CHEST/i.test(a.title)), "Unclaimed Arena chest must raise alert");
assert(megaLivePlan.criticalAlerts.some(a => /LIVE PROGRESS MISSION HOLD/i.test(a.title)), "Non-retroactive 6* ascension mission must raise hold alert");

// =========================================================================
// TEST 19: Marketplace Gear Grader, Champ Buy Advisor, Bazaar & Clan Shop
// =========================================================================
const shopsPlan = buildDailyPlan({
  ...qaDb,
  account_snapshot: { ...qaDb.account_snapshot, silver_m: 6.0, shards_mystery: 800, tta_gold_bars: 1500, alliance_coin: 1600 },
  live_fragment_bank: [{ name: "Drexthar Bloodtwin", count: 48, ready: false }, { name: "Yakarl the Scourge", count: 35, ready: false }],
  live_market: {
    slot_count: 12,
    ancients_bought_this_month: 2,
    next_free_refresh_utc: "2026-12-29T17:30:00Z",
    items: [
      { id: 1, kind: "ancient_shard", silver_price: 200000, bought: false, label: "Ancient Shard" },
      { id: 2, kind: "artifact", silver_price: 650000, bought: false, label: "6★ Epic Speed Boots", gear_rank: 6, gear_rarity: 4, gear_slot: "Boots", gear_set: "Speed", primary_stat: "SPD", substats: ["CR%", "ACC", "HP%"] },
      { id: 3, kind: "artifact", silver_price: 420000, bought: false, label: "5★ Rare Speed Chest", gear_rank: 5, gear_rarity: 3, gear_slot: "Chest", gear_set: "Speed", primary_stat: "DEF (flat)", substats: ["SPD", "CR%"] },
      { id: 4, kind: "uncommon_hero", silver_price: 44000, bought: false, label: "Armiger (Uncommon 2★)", hero_name: "Armiger" }
    ]
  }
}, new Date("2026-12-29T18:00:00Z"));
assert(shopsPlan.shopsAdvisor.market.ancientsLeft === 3 && shopsPlan.shopsAdvisor.market.refreshReady === true, "Market must track 3/5 monthly Ancients remaining & refresh ready");
assert(shopsPlan.shopsAdvisor.market.items[0].grade === "S+" && shopsPlan.shopsAdvisor.market.items[0].mustBuy === true, "Market Ancient Shard must grade S+ Must Buy");
assert(shopsPlan.shopsAdvisor.market.items[1].grade === "S" && shopsPlan.shopsAdvisor.market.items[1].mustBuy === true, "6* Epic Speed Boots (SPD primary) must grade S-Tier Must Buy");
assert(shopsPlan.shopsAdvisor.market.items[2].grade === "SKIP", "Flat DEF primary Chest must grade SKIP");
assert(shopsPlan.shopsAdvisor.market.items[3].grade === "S" && /ARMIGER/i.test(shopsPlan.shopsAdvisor.market.items[3].action), "Unowned Armiger in Market must grade S Buy");

// =========================================================================
// TEST 20: Live Sparring Pit Slot Alerts & Next-Champion Recommendations
// =========================================================================
const pitPlan = buildDailyPlan({
  ...qaDb,
  live_sparring_pit: {
    unlocked_slots: 5,
    slots: [
      { index: 0, level: 1, hero_id: 100, hero_name: "Incubus", hero_grade: 4, hero_level: 40, max_level: 40, is_empty: false, at_max_level: true, hours_in_slot: 14.2 },
      { index: 1, level: 1, hero_id: 0, hero_name: "", hero_grade: 0, hero_level: 0, max_level: 0, is_empty: true, at_max_level: false, hours_in_slot: 0 }
    ]
  },
  sparring_pit_candidates: [
    { champ_id: 201, name: "Warmaiden", rarity: "Rare", rank: 4, level: 1, max_level: 40, is_food: true, in_vault: false, vault_type: "Roster" },
    { champ_id: 202, name: "Incubus", rarity: "Uncommon", rank: 4, level: 1, max_level: 40, is_food: true, in_vault: false, vault_type: "Roster" },
    { champ_id: 203, name: "Huntress", rarity: "Rare", rank: 3, level: 1, max_level: 30, is_food: true, in_vault: true, vault_type: "Master Vault" }
  ]
}, new Date("2026-12-29T18:00:00Z"));
assert(pitPlan.sparringPitAdvisor.attentionSlots === 2, "Sparring Pit must flag both 1 empty slot and 1 maxed slot");
assert(pitPlan.sparringPitAdvisor.nextRecommendations[0].name === "Warmaiden", "4* Relickeeper ingredient (Warmaiden Lvl 1/40) must rank #1 for Sparring Pit");
assert(pitPlan.criticalAlerts.some(a => /SPARRING PIT: 2 SLOTS EMPTY OR MAXED/i.test(a.title)), "Idle/maxed Sparring Pit slots must raise alert");

// =========================================================================
// TEST 21: Build #22 Polish — Safe Energy, Auto-Done Quests, Bastion Sweep,
//          Double-Dip vs Energy Sink, CvC Clan Min, Spend-Down Keys & Playbook
// =========================================================================
const b22Now = new Date("2026-12-30T18:45:00Z");
const b22Db = {
  ...qaDb,
  account_snapshot: {
    ...qaDb.account_snapshot,
    energy_curr: 30,
    energy_cap: 129,
    snapshot_utc: b22Now.toISOString(),
    progression_profile: {
      ...(qaDb.account_snapshot.progression_profile || {}),
      dungeons: { dragon: "Hard 1", spider: "Stage 20 Normal", fire_knight: "Stage 20 Normal", ice_golem: "Stage 20 Normal" }
    }
  },
  live_quests: {
    groups: [
      { group: "daily", completed: 8, total: 8, readyToClaim: 0, remaining: 0, remainingQuests: [], readyToClaimQuests: [] },
      { group: "advanced", completed: 11, total: 11, readyToClaim: 0, remaining: 0, remainingQuests: [], readyToClaimQuests: [] }
    ]
  },
  live_village: { gem_mine_level: 3, produced_gems: 12, great_hall_total: 40, great_hall_max_stat: 6, sparring_pit_level: 1 },
  live_global_events: [
    { name: "Get Artifacts (3d), 30-12-2026", category: "GEAR_ENHANCE", start_utc: "2026-12-30T08:00:00Z", end_utc: "2027-01-02T09:00:00Z", source: "live_raid" },
    { name: "Upgrade Artifacts (3d), 29-12-2026", category: "GEAR_ENHANCE", start_utc: "2026-12-29T08:00:00Z", end_utc: "2027-01-01T08:00:00Z", source: "live_raid" },
    { name: "Dragon Turn Attack", category: "EVENT", start_utc: "2026-12-30T08:00:00Z", end_utc: "2027-01-01T12:00:00Z", source: "live_raid" }
  ],
  settings: {
    ...qaDb.settings,
    cvc_min_reached_end_utc: "2026-12-31T08:48:00Z"
  }
};
const b22Plan = buildDailyPlan(b22Db, b22Now);
const drainTask = b22Plan.allTasks.find(t => t.id === "task-drain-energy");
const dailyTask = b22Plan.allTasks.find(t => t.id === "task-daily-7");
const advTask = b22Plan.allTasks.find(t => t.id === "task-adv-quests-fast");
assert(drainTask && drainTask.waiting === true && drainTask.estMinutes === 0, "30/129 E must NOT be active Do-Now Drain Energy");
assert(!/Drain Natural Energy/i.test(b22Plan.nextBestAction.label), "Do Now must NOT say Drain Natural Energy at 30/129 E");
assert(dailyTask && dailyTask.completed === true && dailyTask.estMinutes === 0, "Daily Quests 8/8 with 0 unclaimed must auto-complete");
assert(advTask && advTask.completed === true && advTask.estMinutes === 0, "Advanced Quests 11/11 with 0 unclaimed must auto-complete");
assert(b22Plan.bastionSweep && b22Plan.bastionSweep.needsAction === true && b22Plan.bastionSweep.items.some(i => i.id === "gem_mine"), "Bastion Sweep card must surface Gem Mine 12/15");
assert(!b22Plan.allTasks.some(t => t.id === "task-bastion-sweep"), "Generic task-bastion-sweep must be removed when live Bastion telemetry is active");
assert(b22Plan.overlaps.hasDoubleDip === true && b22Plan.overlaps.doubleDip.dungeonLabel === "Dragon", "Dragon Turn Attack + Get Artifacts (Gear Hunters) must trigger Double-Dip!");
assert(b22Plan.energy.waterfall.find(w => w.activeToday)?.id === "double_dip", "Active Double-Dip must promote Dragon Stage 20 above Minotaur 15 as #1 Energy Sink!");
assert(b22Plan.journey.phases.find(p => p.id === "phase-1")?.completed === true && b22Plan.journey.phases.find(p => p.id === "phase-2")?.completed === true, "Playbook Phases 1 & 2 must auto-mark COMPLETED for endgame roster");
assert(BANK_CATALOG.keys.every(k => k.spendDown === true), "All BANK_CATALOG.keys must have spendDown: true for reversed key colors");

const b22CleanBastion = buildDailyPlan({ ...b22Db, live_village: { gem_mine_level: 3, produced_gems: 1 }, live_arenas: { classic_unclaimed_chest: false }, live_market: null, live_sparring_pit: null, account_snapshot: { ...b22Db.account_snapshot, arena_tokens: 0, cb_keys_float: 0.1, dt_gold_keys_today: 0, dt_silver_keys_today: 0, fw_keys_total: 0, iron_twins_keys: 0 } }, b22Now);
assert(b22CleanBastion.bastionSweep.items.length === 0, "Bastion Sweep immediate action list must be empty when clean");

// =========================================================================
// TEST 22: v1.2.23 QA Handoff Regression Checklist & Bastion vs Energy Cap Timer
// =========================================================================
const b23Now = new Date("2026-12-30T19:00:00Z");
const b23Db = {
  ...qaDb,
  account_snapshot: {
    ...qaDb.account_snapshot,
    account_level: 59,
    energy_curr: 52,
    energy_cap: 129,
    silver_m: 7.57,
    shards_sacred: 0,
    prism_crystals: 5,
    cb_keys_float: 1.4,
    arena_tokens: 8,
    snapshot_utc: b23Now.toISOString(),
    portal_bank: { leg_affinity: 0, leg_void: 0, epic_affinity: 0, epic_void: 0, broadmaw_ready: 0, relickeeper_ready: 0, prism_crystals_banked: 0 }
  },
  live_village: { gem_mine_level: 3, produced_gems: 14, great_hall_total: 37, great_hall_max_stat: 6, sparring_pit_level: 3 },
  live_fragment_bank: [{ name: "Archmage Hellmut", rarity: "Epic", affinity: "Magic", count: 3, fragments: 3, ready: false }],
  live_global_events: [
    { name: "TA Dragon (2d) + Condition: Epics + 40 ST, 30-12-2026", category: "EVENT", start_utc: "2026-12-30T08:00:00Z", end_utc: "2027-01-01T12:00:00Z", source: "live_raid" },
    { name: "Get Artifacts (3d), 30-12-2026", category: "GEAR_ENHANCE", start_utc: "2026-12-30T08:00:00Z", end_utc: "2027-01-02T09:00:00Z", source: "live_raid" },
    { name: "Upgrade Artifacts (3d), 29-12-2026", category: "GEAR_ENHANCE", start_utc: "2026-12-29T08:00:00Z", end_utc: "2027-01-01T08:00:00Z", source: "live_raid" }
  ],
  live_missions: [
    { id: 310237, name: "Upgrade a bonus in a Great hall to level 7", description: "310237 quest description", collected: 0, required: 0, completed: false }
  ],
  book_roi_queue: [
    { champion: "Demytha", tier: "Epic", needed: 1, spent: 0, done: false },
    { champion: "Warcaster", tier: "Epic", needed: 2, spent: 0, done: false }
  ],
  roster_champions: [
    ...(qaDb.roster_champions || []).map(c =>
      /demytha/i.test(c.name) ? { ...c, books_total: 15, books_invested: 14, books_left: 1, cooldown_books_left: 0, a3_cd_left: 0 }
      : /warcaster/i.test(c.name) ? { ...c, books_total: 10, books_invested: 0, books_left: 10, cooldown_books_left: 3, a3_cd_left: 2 }
      : c
    )
  ]
};
const b23Plan = buildDailyPlan(b23Db, b23Now);
// P0-1: TA Dragon + Get Artifacts triggers Double-Dip
assert(b23Plan.overlaps.hasDoubleDip === true && b23Plan.overlaps.doubleDip.dungeonLabel === "Dragon", "P0-1: TA Dragon + Gear Hunters must trigger Dragon Double-Dip");
// P0-6: Demytha live a3_cd_left === 0 agrees with UNM Template (CD Ready ✓)
assert(/Demytha CD Ready/i.test(b23Plan.speedGuard.blockDamageGateNote || "") && /Warcaster A3 pending/i.test(b23Plan.speedGuard.blockDamageGateNote || ""), "P0-6: Speed-Tune Guard must reflect Demytha CD Ready ✓ and Warcaster A3 pending");
// P0-7: Sacred floor unified at 7 across Gatekeeper & Mercy Planner
const b23SacredCheck = b23Plan.readiness.checks.find(c => c.id === "sacreds_core");
const b23SacredMercy = b23Plan.pullPlanner.plans.find(p => p.shard === "Sacred");
assert(SACRED_FUSION_FLOOR === 7 && b23SacredCheck?.min === 7 && /HOARD TO 7\+/i.test(b23SacredMercy?.action || ""), "P0-7: Sacred floor must be unified at 7 across Gatekeeper & Mercy Planner");
// P0-8: Level 59 / GH 37 must NOT auto-tag as Late/Endgame
assert(b23Plan.accountStage.detectedId === "mid", `P0-8: Level 59 / GH 37 must detect as mid, got ${b23Plan.accountStage.detectedId}`);
// P0-9: Silver Hoard-Lock reconciles Gear Enhancement
assert(b23Plan.overlaps.recommendations.some(r => /SILVER HOARD-LOCK/i.test(r.title)), "P0-9: Gear Enhancement must show Silver Hoard-Lock framing when below 25M");
// P1-3: Zero raw '310237 quest description' leak + Great Hall 6/7 progress
assert(!b23Plan.criticalAlerts.some(a => /310237 quest description/i.test(a.detail || a.title)), "P1-3: Raw mission description key must never leak");
assert(b23Plan.criticalAlerts.some(a => /6\/7/.test(a.detail || "")), "P1-3: Great Hall level 7 mission must reflect live 6/7 progress");
// P1-5: Prism Crystals (5) feed Portal Bank points automatically
assert(b23Plan.readiness.portalCcPoints > 0, "P1-5: Synced Prism Crystals must feed Portal Bank CC points");
// P1-7: Doom Tower Normal SR auto-populates Archmage Hellmut (3/100)
assert(b23Plan.doomTower.liveNormSr?.name === "Archmage Hellmut" && b23Plan.doomTower.liveNormSr?.fragments === 3, "P1-7: Doom Tower must auto-detect Archmage Hellmut 3/100 from live fragment bank");
// P2-1: Zero 'next in next in' duplication
assert(!b23Plan.allTasks.some(t => /next in\s+next in/i.test(`${t.title} ${t.resetLabel} ${t.reason}`)), "P2-1: Must never double 'next in next in'");
// P2-3: Tag formatter converts snake_case cleanly
assert(formatTagLabel("block_buffs+hex") === "Block Buffs + Hex" && formatTagLabel("revive_tm_fill") === "Revive TM Fill", "P2-3: formatTagLabel must humanize snake_case tags");
// Feature #1: Bastion Sweep vs Energy Cap Countdown detects Gem Mine (14/15 = 96m) & Arena (8/10 = 120m) capping BEFORE Energy (52/129 = 231m)!
assert(b23Plan.bastionSweep.capsBeforeEnergy.some(x => x.id === "gem_mine"), "Bastion Cap Timer must flag Gem Mine (14/15, caps in 96m) before Energy (231m)");
assert(b23Plan.bastionSweep.capsBeforeEnergy.some(x => x.id === "classic_arena"), "Bastion Cap Timer must flag Classic Arena (8/10, caps in 120m) before Energy (231m)");

// =========================================================================
// TEST 23: Build #24 (v1.2.24) — Stalwart Date Cleanup, Auto CvC Clan Min,
//          Event-Restricted Affinity Teams (Dragon 20 Epics), & Exact Sparring Pit Timer
// =========================================================================
const b24Now = new Date("2026-12-30T22:00:00Z");
const b24Db = {
  ...b23Db,
  settings: {
    ...(b23Db.settings || {}),
    cvc_clan_min_pts: 50000,
    cvc_min_reached_end_utc: ""
  },
  account_snapshot: {
    ...b23Db.account_snapshot,
    live_cvc_points: 54000,
    energy_curr: 40,
    energy_cap: 129
  },
  live_global_events: [
    { name: "Upgrade Artifacts (3d), 29-12-Stalwart", category: "GEAR_ENHANCE", start_utc: "2026-12-29T08:00:00Z", end_utc: "2027-01-01T08:00:00Z", source: "live_raid" },
    { name: "CvC#146, 29-12-Stalwart", category: "CVC_NONPR", start_utc: "2026-12-29T09:00:00Z", end_utc: "2026-12-31T09:00:00.0000000Z", source: "live_raid" },
    { name: "Turn Attack — TA Dragon (2d) + Condition: Epics + 40 ST, 30-12-Stalwart", category: "DT_TOURNEY", start_utc: "2026-12-29T11:00:00Z", end_utc: "2026-12-31T11:00:00Z", source: "live_raid" },
    { name: "Soul Chase Tournament", category: "SOUL_EVENT", start_utc: "2026-12-28T09:00:00Z", end_utc: "2026-12-31T09:00:00Z", source: "live_raid" }
  ],
  live_sparring_pit: {
    unlocked_slots: 5,
    slots: [
      { index: 0, level: 2, hero_id: 1, hero_name: "Food A", hero_grade: 4, hero_level: 32, max_level: 40, is_empty: false, at_max_level: false, hours_in_slot: 19.6, minutes_to_next_level: 155, ready_to_level_up: false, xp_per_hour: 3400, next_level_utc: new Date(b24Now.getTime() + 155 * 60000).toISOString() },
      { index: 1, level: 1, hero_id: 2, hero_name: "Food B", hero_grade: 4, hero_level: 28, max_level: 40, is_empty: false, at_max_level: false, hours_in_slot: 22.1, minutes_to_next_level: 210, ready_to_level_up: false, xp_per_hour: 2600, next_level_utc: new Date(b24Now.getTime() + 210 * 60000).toISOString() }
    ]
  },
  roster_champions: [
    ...(b23Db.roster_champions || []),
    { name: "Deacon Armstrong", rarity: "Epic", affinity: "Spirit", role: "Support", rank: 6, level: 60, ascension: 6, equipped_gear_count: 9, masteries_done: true, kit_tags: ["aoe_dec_def", "tm_boost", "leech"] },
    { name: "Venomage", rarity: "Epic", affinity: "Magic", role: "Support", rank: 6, level: 60, ascension: 6, equipped_gear_count: 9, masteries_done: true, kit_tags: ["poison", "dec_def", "dec_atk"] },
    { name: "Fayne", rarity: "Epic", affinity: "Spirit", role: "Attack", rank: 6, level: 60, ascension: 6, equipped_gear_count: 9, masteries_done: true, kit_tags: ["poison", "dec_def", "weaken"] },
    { name: "Geomancer", rarity: "Epic", affinity: "Force", role: "Attack", rank: 6, level: 60, ascension: 6, equipped_gear_count: 9, masteries_done: true, kit_tags: ["hp_burn", "tm_control"] },
    { name: "Thor Faehammer", rarity: "Legendary", affinity: "Magic", role: "Attack", rank: 6, level: 60, ascension: 6, equipped_gear_count: 9, masteries_done: true, kit_tags: ["aoe_nuke"] }
  ]
};
const b24Plan = buildDailyPlan(b24Db, b24Now);

// 1. Stalwart date bug cleaned on all cached events + Soul Chase present
assert(b24Plan.overlaps.active.every(e => !/-Stalwart/i.test(e.name)), "B24-1: Cached '-Stalwart' year bug must be auto-repaired to '-2026'");
assert(b24Plan.overlaps.active.some(e => /Soul Chase Tournament/i.test(e.name) && e.category === "SOUL_EVENT"), "B24-1: Soul Chase Tournament must appear in active events");

// 2. Automated CvC Clan Min + Manual YYYY-MM-DD persistence across fractional ISO strings
assert(b24Plan.overlaps.autoCvcMinReached === true && b24Plan.overlaps.cvcMinReached === true, "B24-2: Live CvC 54,000 >= 50,000 min must auto-mark CvC Clan Min Reached");
const b24ManualDb = {
  ...b24Db,
  account_snapshot: { ...b24Db.account_snapshot, live_cvc_points: 12000 },
  settings: { ...b24Db.settings, cvc_min_reached_end_utc: "2026-12-31" }
};
const b24ManualPlan = buildDailyPlan(b24ManualDb, b24Now);
assert(b24ManualPlan.overlaps.autoCvcMinReached === false && b24ManualPlan.overlaps.cvcMinReached === true, "B24-2: Manual CvC toggle saved as YYYY-MM-DD must persist despite .0000000Z live endUtc");

// 3. Event-Restricted & Affinity-Aware Team Suggestions (Dragon 20 Magic Epics Only)
assert((b24Plan.eventRestrictedTeams || []).length === 1, "B24-3: Must generate restricted team card for TA Dragon Epics Only");
const dragonTeam = b24Plan.eventRestrictedTeams[0];
assert(dragonTeam.stageSpec.id === "s20" && dragonTeam.stageSpec.affinity === "Magic", "B24-3: Dragon default stage must be Stage 20 Normal (Magic)");
assert(dragonTeam.members.length === 5 && dragonTeam.members.every(m => m.rarity === "Epic"), "B24-3: Epics-only Dragon team must contain strictly 5 Epics (zero Legendaries/Rares)");
const deaconPick = dragonTeam.members.find(m => /Deacon|Fayne|Rector|Uugo/i.test(m.name) && m.affinity === "Spirit");
assert(deaconPick && deaconPick.affinityMatch?.status === "STRONG", "B24-3: Spirit Epics must be marked STRONG against Magic Stage 20 Dragon");
// Switching stage to Stage 24 (Spirit) flips Force to STRONG
const b24S24Db = {
  ...b24Db,
  settings: { ...b24Db.settings, event_stage_overrides: { [dragonTeam.eventKey]: "s24" } }
};
const b24S24Team = buildDailyPlan(b24S24Db, b24Now).eventRestrictedTeams[0];
assert(b24S24Team.stageSpec.id === "s24" && b24S24Team.stageSpec.affinity === "Spirit", "B24-3: Stage override must switch Dragon to Stage 24 (Spirit)");
const geoOnS24 = b24S24Team.members.find(m => m.affinity === "Force");
assert(!geoOnS24 || geoOnS24.affinityMatch?.status === "STRONG", "B24-3: Force Epics must be STRONG on Stage 24 (Spirit)");

// 4. Exact Sparring Pit Countdown (never fake CHECK NOW when >2h remain!)
const pitTimerRow = b24Plan.bastionSweep.capTimeline.find(x => x.id === "sparring_pit_check");
assert(b24Plan.sparringPitAdvisor.attentionSlots === 0, "B24-4: Sparring Pit with >2h left on all slots must have 0 attentionSlots");
assert(pitTimerRow && pitTimerRow.minsUntilCap >= 150 && !/CHECK NOW/i.test(pitTimerRow.timeText), `B24-4: Sparring Pit timer must show ~2h 35m (got ${pitTimerRow?.timeText})`);

// =========================================================================
// TEST 24: Build #25 (v1.2.25) — Local Gear Optimizer:
//          Affinity Great Hall + Area Bonuses + Faction Guardians +
//          Joint Whole-Team Solver Strictly Beating Top-Down Greedy!
// =========================================================================
const gearChamp1 = {
  champ_id: 501, name: "Demytha", rarity: "Epic", affinity: "Void", faction: "Dwarves", faction_id: 16, role: "Support",
  rank: 6, level: 60, max_gear_slots: 9,
  base_stats: { hp: 18500, atk: 900, def: 1250, hp60: 18500, atk60: 900, def60: 1250, spd: 102, acc: 0, res: 30, cr: 15, cd: 50 }
};
const gearChamp2 = {
  champ_id: 502, name: "Fayne", rarity: "Epic", affinity: "Spirit", faction: "Skinwalkers", faction_id: 7, role: "Attack",
  rank: 6, level: 60, max_gear_slots: 9,
  base_stats: { hp: 13800, atk: 1480, def: 860, hp60: 13800, atk60: 1480, def60: 860, spd: 98, acc: 0, res: 30, cr: 15, cd: 50 }
};
const gearTestDb = {
  roster_champions: [gearChamp1, gearChamp2],
  build_candidates: [],
  live_village: {
    great_hall_total: 40,
    great_hall: {
      Void: { DEF: 5, RES: 4 },
      Spirit: { ACC: 5, ATK: 4, CDMG: 4 } // Spirit GH Lv5 ACC = +40 ACC!
    },
    area_bonuses: {
      Hydra: { SPD: 5, ACC: 4, IgnDEF: 5 } // Hydra Area = +10 SPD, +32 ACC, +10% IgnDEF!
    }
  },
  live_faction_guardians: {
    Dwarves: { Epic: 5 }, // Tier 5 Epic = +6 SPD, +15 ACC/RES, +10% HP/ATK/DEF!
    Skinwalkers: { Epic: 3 } // Tier 3 Epic = +15 ACC/RES, +10% HP/ATK
  },
  live_artifacts: [
    // Contested Boots: Boot 101 has 45 SPD + 35 ACC + 18% DEF (Greedy Champ 1 wants it for 18% DEF even though she needs 0 ACC!)
    //                  Boot 102 has 45 SPD + 5% DEF + 0 ACC (Perfect for Champ 1 so Champ 2 can hit her 155 ACC floor!)
    { id: 101, slot: 4, set: 4, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [4, 45, 0], s: [[6, 35, 0, 0], [1, 18, 1, 0], [3, 18, 1, 0]], a: null },
    { id: 102, slot: 4, set: 4, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [4, 45, 0], s: [[2, 4, 1, 0]], a: null },
    // Weapons (Speed set to pair with boots)
    { id: 103, slot: 5, set: 4, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [2, 265, 0], s: [[4, 18, 0, 0], [3, 12, 1, 0]], a: null },
    { id: 104, slot: 5, set: 4, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [2, 265, 0], s: [[4, 18, 0, 0], [7, 15, 1, 0]], a: null },
    // Helmets
    { id: 105, slot: 1, set: 1, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [1, 4080, 0], s: [[4, 14, 0, 0], [3, 12, 1, 0]], a: null },
    { id: 106, slot: 1, set: 1, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [1, 4080, 0], s: [[4, 14, 0, 0], [6, 15, 0, 0]], a: null },
    // Shields
    { id: 107, slot: 6, set: 1, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [3, 265, 0], s: [[4, 12, 0, 0], [1, 12, 1, 0]], a: null },
    { id: 108, slot: 6, set: 1, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [3, 265, 0], s: [[4, 12, 0, 0], [6, 15, 0, 0]], a: null },
    // Gloves & Chests
    { id: 109, slot: 3, set: 3, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [3, 60, 1], s: [[4, 10, 0, 0]], a: null },
    { id: 110, slot: 3, set: 3, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [7, 60, 1], s: [[4, 10, 0, 0]], a: null },
    { id: 111, slot: 2, set: 3, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [3, 60, 1], s: [[4, 10, 0, 0]], a: null },
    { id: 112, slot: 2, set: 3, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [2, 60, 1], s: [[4, 10, 0, 0], [6, 15, 0, 0]], a: null },
    // Wrong-faction Elf ring (frac 2) must NEVER equip on Dwarves (16) or Skinwalkers (7)!
    { id: 113, slot: 7, set: 0, rank: 6, rar: 5, lvl: 16, frac: 2, hero: 0, p: [3, 265, 0], s: [[3, 25, 1, 0]], a: null },
    // Dwarf ring (frac 16)
    { id: 114, slot: 7, set: 0, rank: 6, rar: 5, lvl: 16, frac: 16, hero: 0, p: [3, 265, 0], s: [[3, 12, 1, 0]], a: null }
  ]
};

// Verify Affinity Great Hall + Hydra Area Bonus + Faction Guardian math
const gbFayne = getChampionGlobalBonuses(gearTestDb, gearChamp2, "Hydra");
assert(gbFayne.ghBonus.acc === 40 && gbFayne.areaBonus.acc === 32 && gbFayne.areaBonus.spd === 10 && gbFayne.fgBonus.acc === 15,
  "B25-1: Must combine Great Hall (+40 ACC), Hydra Area (+32 ACC, +10 SPD), and Faction Guardians (+15 ACC)");

// Verify Joint Whole-Team Solver beats Top-Down Greedy!
// Fayne base/global ACC = 40(GH) + 32(Area) + 15(FG) = 87. With non-boot gear (+45 ACC) = 132.
// Only Boot 101 (+35 ACC -> 167 ACC) lets Fayne pass minAcc: 160!
const jointRes = optimizeTeamJoint(gearTestDb, [
  { champ: gearChamp1, goal: "survivability", weight: 1.0, constraints: { minSpd: 215 } },
  { champ: gearChamp2, goal: "debuffer", weight: 1.0, constraints: { minSpd: 210, minAcc: 160 } }
], { targetArea: "Hydra", minRank: 5, minLevel: 0, project16: false, assume60: true });

assert(jointRes.ok && jointRes.greedySummary.allMetCount === 1, `B25-2: Top-Down Greedy should miss Fayne's ACC floor (got ${jointRes.greedySummary.allMetCount}/2)`);
assert(jointRes.jointSummary.allMetCount === 2 && jointRes.floorsGained === 1, `B25-2: Joint Whole-Team Solver must unlock 2/2 floors via cross-team trade (got ${jointRes.jointSummary.allMetCount}/2)`);
// Verify ZERO duplicate artifacts across team + ZERO wrong-faction rings equipped!
const usedAcrossTeam = new Set();
for (const b of jointRes.teamBuilds) {
  for (const p of b.orderedPieces) {
    assert(!usedAcrossTeam.has(p.id), `B25-3: Duplicate artifact #${p.id} assigned to two teammates!`);
    usedAcrossTeam.add(p.id);
    assert(p.id !== 113, "B25-4: High Elves Ring (frac 2) must NEVER be equipped on Dwarves or Skinwalkers!");
  }
}
// Verify Single Champion Optimizer respects Hydra Area Bonus & returns valid builds
const singleRes = optimizeSingleChampion(gearTestDb, { champ: gearChamp2, goal: "debuffer", constraints: { minAcc: 160 } }, { targetArea: "Hydra", minRank: 5 });
assert(singleRes.ok && singleRes.builds.length >= 1 && singleRes.builds[0].stats.acc >= 160, "B25-5: Single Champion Optimizer must meet 160 ACC with Hydra Area Bonus");

// =========================================================================
// TEST 25: Build #26 (v1.2.26) — Read-Only Classic & Tag Team Arena Scanner
// =========================================================================
const arenaTestDb = {
  ...b24Db,
  live_arenas: {
    classic_league: "Gold V",
    classic_points: 3420,
    tag_league: "Silver II",
    tag_points: 1180,
    classic_opponents: [
      {
        name: "EasyFarmPlayer", points: 3390, status: "open", total_power: 28000,
        teams: [{ combat_power: 28000, defenders: [{ name: "Arbiter", rarity: "Legendary", affinity: "Void", role: "Support", rank: 6, level: 60, awakening: 1, empower: 0, power: 28000, is_leader: true, speed_aura_pct: 30, speed_aura_scope: "Arena" }] }]
      },
      {
        name: "StallBoss99", points: 3510, status: "open", total_power: 295000,
        teams: [{
          combat_power: 295000,
          defenders: [
            { name: "Arbiter", rarity: "Legendary", affinity: "Void", role: "Support", rank: 6, level: 60, awakening: 5, empower: 2, power: 75000, is_leader: true, speed_aura_pct: 30, speed_aura_scope: "Arena" },
            { name: "Sun Wukong", rarity: "Legendary", affinity: "Spirit", role: "Attack", rank: 6, level: 60, awakening: 4, empower: 0, power: 72000, is_leader: false, speed_aura_pct: 28, speed_aura_scope: "Arena" },
            { name: "Ultimate Deathknight", rarity: "Legendary", affinity: "Force", role: "Defense", rank: 6, level: 60, awakening: 5, empower: 1, power: 78000, is_leader: false, speed_aura_pct: 0, speed_aura_scope: "" },
            { name: "Duchess Lilitu", rarity: "Legendary", affinity: "Spirit", role: "Support", rank: 6, level: 60, awakening: 3, empower: 0, power: 70000, is_leader: false, speed_aura_pct: 0, speed_aura_scope: "" }
          ]
        }]
      }
    ],
    tag_opponents: [
      {
        name: "TagRival77", points: 1195, status: "open", total_power: 320000,
        teams: [
          { combat_power: 30000, defenders: [{ name: "Kael", rarity: "Rare", affinity: "Magic", role: "Attack", rank: 6, level: 60, awakening: 0, empower: 0, power: 30000, is_leader: true, speed_aura_pct: 0, speed_aura_scope: "" }] },
          { combat_power: 42000, defenders: [{ name: "Warmaiden", rarity: "Rare", affinity: "Force", role: "Attack", rank: 5, level: 50, awakening: 0, empower: 0, power: 42000, is_leader: true, speed_aura_pct: 0, speed_aura_scope: "" }] },
          { combat_power: 248000, defenders: [
            { name: "Arbiter", rarity: "Legendary", affinity: "Void", role: "Support", rank: 6, level: 60, awakening: 5, empower: 2, power: 65000, is_leader: true, speed_aura_pct: 30, speed_aura_scope: "Arena" },
            { name: "Armanz the Magnificent", rarity: "Legendary", affinity: "Magic", role: "Support", rank: 6, level: 60, awakening: 4, empower: 0, power: 61000, is_leader: false, speed_aura_pct: 28, speed_aura_scope: "Arena" },
            { name: "Sun Wukong", rarity: "Legendary", affinity: "Spirit", role: "Attack", rank: 6, level: 60, awakening: 4, empower: 0, power: 62000, is_leader: false, speed_aura_pct: 0, speed_aura_scope: "" },
            { name: "Pythion", rarity: "Legendary", affinity: "Force", role: "Support", rank: 6, level: 60, awakening: 3, empower: 0, power: 60000, is_leader: false, speed_aura_pct: 0, speed_aura_scope: "" }
          ] }
        ]
      }
    ]
  }
};
const arenaEval = evaluateArenaAdvisor(arenaTestDb);
assert(arenaEval.classicOpponents.length === 2 && arenaEval.classicOpponents[0].eval.tier.includes("FREE FARM"), "B26-1: 1-man Classic Arena defense must be flagged FREE FARM ✓");
assert(arenaEval.classicOpponents[1].eval.threats.some(t => /Self-Revive|UDK Tank|30% SPD Aura/.test(t)), "B26-2: Must flag Wukong/UDK/Arbiter 30% SPD Aura threats on public defense");
assert(arenaEval.classicOpponents[1].counterSquad.length === 4, "B26-3: Must recommend 4-champ counter squad from synced roster");
assert(arenaEval.tagOpponents.length === 1 && /WIN/i.test(arenaEval.tagOpponents[0].pairing.projectedResult), "B26-4: Tag 3v3 solver must project 2-1 WIN against 2 weak + 1 strong defense");

// =========================================================================
// TEST 26: Build #27 (v1.2.27) — Minimal-Swap Bias & Fastest Raid Piece Locator
// =========================================================================
const minSwapDb = {
  ...gearTestDb,
  live_artifacts: [
    ...gearTestDb.live_artifacts.filter(a => a.id !== 101).map(a => a.id === 102 ? { ...a, hero: 501 } : a), // Boot 102 already equipped on Demytha (501)
    { id: 120, slot: 4, set: 4, rank: 6, rar: 5, lvl: 16, frac: 0, hero: 0, p: [4, 45, 0], s: [[3, 6, 1, 0]], a: null } // Slightly better by 6% DEF unequipped boot
  ]
};
const fullRebuild = optimizeSingleChampion(minSwapDb, { champ: gearChamp1, goal: "survivability", constraints: { minSpd: 215 } }, { targetArea: "Hydra", minRank: 5, keepEquippedBias: 0 });
const minSwap = optimizeSingleChampion(minSwapDb, { champ: gearChamp1, goal: "survivability", constraints: { minSpd: 215 } }, { targetArea: "Hydra", minRank: 5, keepEquippedBias: 100 });
assert(minSwap.builds[0].swapsNeeded < fullRebuild.builds[0].swapsNeeded, `B27-1: Minimal-Swap bias must keep equipped piece instead of churning for tiny gains (got ${minSwap.builds[0].swapsNeeded} vs ${fullRebuild.builds[0].swapsNeeded})`);
assert(minSwap.builds[0].eval.allMet === true, "B27-2: Minimal-Swap bias must still satisfy all hard floors");
const locSample = fullRebuild.builds[0].orderedPieces.find(p => !p.alreadyOnChamp);
assert(locSample && /Inventory:|Swap from|Filter/.test(locSample.locatorText || ""), `B27-3: Must generate Fastest Raid Locator (got ${locSample?.locatorText})`);

print("ALL UNIVERSAL COLD-START & JAN 2 v1.2.27 READ-ONLY GEAR + ARENA REGRESSION TESTS PASSED!");
print(`  Day-1 Starter #1: ${starterPlan.buildPriorities.topPick.name} (${starterPlan.buildPriorities.topPick.score})`);
print(`  Mid-Game Scoring: Rector(${rector.score}) | Uugo(${uugo.score}) | Thisbe(${thisbe.score}) >> Malkith(${malkith.score})`);
print(`  Live Book ROI #1: ${qaPlan.bookRoi.targets[0].name} (${qaPlan.bookRoi.targets[0].cdDisplay})`);
print(`  Hydra Mischief  : covered=${mischief.covered}, partial=${mischief.partial} -> +Thisbe delta=+${qaSim.simA.hydraDelta}`);
print(`  5-Gate Waterfall: Gate 1=${g1.status} | Active Focus=Gate ${activeGates[0].gate}`);
print(`  True Speed Check: Base 102 + 255 disp + 19% Aura = ${tsAura.trueSpeed}`);
print(`  Dragon 20 Epics : ${dragonTeam.members.map(m => `${m.name} [${m.affinity}/${m.affinityMatch?.status}]`).join(", ")}`);
print(`  Sparring Pit Min: ${pitTimerRow.timeText} (${pitTimerRow.minsUntilCap}m)`);
print(`  Whole-Team Gear : Joint ${jointRes.jointSummary.allMetCount}/2 floors vs Greedy ${jointRes.greedySummary.allMetCount}/2 (${jointRes.elapsedMs}ms)`);
print(`  Minimal Swaps   : Bias 100%=${minSwap.builds[0].swapsNeeded} swaps vs Bias 0%=${fullRebuild.builds[0].swapsNeeded} swaps | Locator="${locSample.locatorText}"`);
print(`  Arena Scanner   : Classic Easy=${arenaEval.easyClassicCount}/2 | Tag 3v3=${arenaEval.tagOpponents[0].pairing.projectedResult}`);
