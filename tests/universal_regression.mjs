// Universal Cold-Start & Per-Champion Regression Suite for Raid F2P Decision Engine
// Run with: gjs -m /home/tehdad/raid-f2p-decision-engine/tests/universal_regression.mjs

import {
  buildDailyPlan,
  computeTrueSpeed,
  simulateWhatIfBuild,
  buildAutoFilledRoadmap
} from "file:///home/tehdad/raid-f2p-decision-engine/public/js/engine/rulesEngine.js";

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

print("ALL UNIVERSAL COLD-START & PER-CHAMPION REGRESSION TESTS PASSED!");
print(`  Day-1 Starter #1: ${starterPlan.buildPriorities.topPick.name} (${starterPlan.buildPriorities.topPick.score})`);
print(`  Mid-Game Scoring: Rector(${rector.score}) | Uugo(${uugo.score}) | Thisbe(${thisbe.score}) >> Malkith(${malkith.score})`);
print(`  Live Book ROI #1: ${midPlan.bookRoi.targets[0].name} (${midPlan.bookRoi.targets[0].cdLeft} CD left)`);
print(`  What-If Verdict : ${sim.verdict}`);
print(`  True Speed Check: Base 102 + 255 disp + 19% Aura = ${tsAura.trueSpeed}`);
