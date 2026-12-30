// Six-Stage Deterministic Priority Rules Engine + Five-Gate Progression Override Evaluator
// Implements Sections 2.3, 3.1-3.5, 4.1-4.2, and 5.1-5.4 of Raid F2P Decision Engine Design

import {
  GEM_EQ,
  SACRED_FUSION_FLOOR,
  formatTagLabel,
  SUMMON_RUSH_POINTS,
  CHAMP_CHASE_EV,
  POTION_TARGETS,
  DT_HARD_ROT1_MILESTONES,
  DT_SECRET_ROOMS,
  DOOM_TOWER_BOSS_SPECS,
  DOOM_TOWER_BOSS_SCHEDULE,
  BORGOTH_CHAMPS,
  REPEATABLE_CC_FUSIONS,
  MERCY_TABLE,
  DAY_1_TO_90_PHASES,
  TYPICAL_EVENT_CADENCE,
  MODE_UNLOCK_ROADMAP,
  DAY_1_TO_90_BENCHMARKS,
  THREE_MAJOR_EARLY_WALLS,
  CHAMPION_META_BOOSTS,
  UNM_STAT_FLOORS,
  UNM_TEMPLATES,
  HYDRA_DIFFICULTIES,
  HYDRA_SIX_HEADS,
  HYDRA_POST_REBALANCE_RULES,
  CHIMERA_DIFFICULTIES,
  CHIMERA_FORMS,
  CHIMERA_ENDGAME_RULES,
  LIVE_ARENA_BONUS_PRIORITY,
  UNM_SPEED_TUNE_SPECS,
  ALL_FACTIONS,
  toHellHadesSlug
} from "./constants.js";
import { computeUtcSchedule, formatDuration } from "./utcSchedule.js";

export function evaluateRepeatableCcFusions(account, liveCcFusions = null) {
  const pb = account.portal_bank || {};
  const live = liveCcFusions || null;
  const goldBars = Number(account.tta_gold_bars ?? 0);

  const bmMeta = REPEATABLE_CC_FUSIONS.broadmaw;
  const rkMeta = REPEATABLE_CC_FUSIONS.relickeeper;

  const mergeIngs = (metaList, liveList) => metaList.map(m => {
    const found = (liveList || []).find(x => String(x.name || "").toLowerCase() === m.name.toLowerCase());
    return {
      ...m,
      owned: found ? Number(found.owned || 0) : null,
      prepped: found ? Number(found.prepped || 0) : null
    };
  });

  const bmIngredients = mergeIngs(bmMeta.ingredients, live?.broadmaw_ingredients);
  const rkIngredients = mergeIngs(rkMeta.ingredients, live?.relickeeper_ingredients);
  const justSubs = mergeIngs(rkMeta.justiciarSubs, live?.justiciar_sub_ings);

  const bmReady = Math.max(Number(pb.broadmaw_ready || 0), Number(live?.broadmaw_sets_ready || 0));
  const bmOwned = Math.max(bmReady, Number(live?.broadmaw_sets_owned || 0));
  const rkReady = Math.max(Number(pb.relickeeper_ready || 0), Number(live?.relickeeper_sets_ready || 0));
  const rkOwned = Math.max(rkReady, Number(live?.relickeeper_sets_owned || 0));
  const justCraftable = Number(live?.justiciar_craftable || 0);

  const readyPoints = bmReady * bmMeta.ccPoints + rkReady * rkMeta.ccPoints;
  const potentialPoints = bmOwned * bmMeta.ccPoints + rkOwned * rkMeta.ccPoints + justCraftable * 50;

  const missingBm = bmIngredients.filter(i => i.owned === 0).map(i => i.name);
  const missingRk = rkIngredients.filter(i => i.owned === 0 && !(i.name === "Justiciar" && justCraftable > 0)).map(i => i.name);

  let bazaarAdvice = "Farm Tag Arena daily to build Gold Bars for weekly 300 Energy + Huntress/Bloodhorn fragments.";
  if (goldBars >= 1400) {
    bazaarAdvice = `You have ${goldBars.toLocaleString()} TTA Gold Bars! After reserving 1,000 for weekly 300 Energy, buy Huntress / Bloodhorn fragments in Bazaar to stockpile free 350-pt Broadmaw fusions.`;
  } else if (goldBars >= 1000) {
    bazaarAdvice = `You have ${goldBars.toLocaleString()} TTA Gold Bars — save 1,000 for weekly 300 Energy first, then put surplus bars into Huntress & Bloodhorn fragments.`;
  }

  return {
    synced: Boolean(live),
    syncedUtc: live?.synced_utc || null,
    totalRaresScanned: Number(live?.total_rares_scanned || 0),
    broadmaw: {
      ...bmMeta,
      ingredients: bmIngredients,
      setsReady: bmReady,
      setsOwned: bmOwned,
      missing: missingBm
    },
    relickeeper: {
      ...rkMeta,
      ingredients: rkIngredients,
      justiciarSubs: justSubs,
      justiciarCraftable: justCraftable,
      setsReady: rkReady,
      setsOwned: rkOwned,
      missing: missingRk
    },
    readyPoints,
    potentialPoints,
    goldBars,
    bazaarAdvice
  };
}

export function evaluateFusionReadiness(account, settings, liveCcFusions = null) {
  const floors = settings.fusion_floors;
  const srPoints =
    (account.shards_sacred || 0) * SUMMON_RUSH_POINTS.sacred +
    (account.shards_primal || 0) * SUMMON_RUSH_POINTS.primal +
    (account.shards_void || 0) * SUMMON_RUSH_POINTS.void +
    (account.shards_ancient || 0) * SUMMON_RUSH_POINTS.ancient +
    (account.shards_mystery || 0) * SUMMON_RUSH_POINTS.mystery;

  const sacredOnlySr = (account.shards_sacred || 0) * SUMMON_RUSH_POINTS.sacred;

  const pb = account.portal_bank || {};
  const liveBmReady = Number(liveCcFusions?.broadmaw_sets_ready || 0);
  const liveRkReady = Number(liveCcFusions?.relickeeper_sets_ready || 0);
  const effectiveBroadmaw = Math.max(Number(pb.broadmaw_ready || 0), liveBmReady);
  const effectiveRelickeeper = Math.max(Number(pb.relickeeper_ready || 0), liveRkReady);
  const effectivePrismCrystals = Math.max(Number(pb.prism_crystals_banked || 0), Number(account.prism_crystals || 0));
  const portalCcPoints =
    (pb.leg_affinity || 0) * CHAMP_CHASE_EV.portal.leg_affinity +
    (pb.leg_void || 0) * CHAMP_CHASE_EV.portal.leg_void +
    (pb.epic_affinity || 0) * CHAMP_CHASE_EV.portal.epic_affinity +
    (pb.epic_void || 0) * CHAMP_CHASE_EV.portal.epic_void +
    effectiveBroadmaw * CHAMP_CHASE_EV.portal.broadmaw +
    effectiveRelickeeper * CHAMP_CHASE_EV.portal.relickeeper +
    effectivePrismCrystals * CHAMP_CHASE_EV.portal.prism_crystal_avg;

  // Estimate Champion Chase using Ancients + Voids + Mysteries on 2x + Portal Bank (keeping Sacreds for SR)
  const ccShardEv2x = Math.round(
    (account.shards_ancient || 0) * CHAMP_CHASE_EV.twoX.ancient +
    (account.shards_void || 0) * CHAMP_CHASE_EV.twoX.void +
    (account.shards_mystery || 0) * CHAMP_CHASE_EV.twoX.mystery
  );
  const ccShardEv1x = Math.round(
    (account.shards_ancient || 0) * CHAMP_CHASE_EV.normal.ancient +
    (account.shards_void || 0) * CHAMP_CHASE_EV.normal.void +
    (account.shards_mystery || 0) * CHAMP_CHASE_EV.normal.mystery
  );
  const ccTotal2x = portalCcPoints + ccShardEv2x;

  const stage20 = account.stage20_dungeons || {};
  const profDng = account.progression_profile?.dungeons || {};
  const dngKeys = ["dragon", "spider", "fire_knight", "ice_golem"];
  const hasAnyProfDng = dngKeys.some(k => Boolean(String(profDng[k] || "").trim()));
  const stage20Explicit = dngKeys.some(k => stage20[k] === true) || Boolean(account.stage20_configured) || hasAnyProfDng;
  const stage20Count = dngKeys.filter(k => Boolean(stage20[k]) || /(?:^|[^\d])(?:2[0-9]|hard)/i.test(String(profDng[k] || ""))).length;
  const stage20Unknown = !stage20Explicit;

  // Check potion buffer deficits
  const potionDeficits = [];
  for (const [keep, target] of Object.entries(POTION_TARGETS)) {
    const have = (account.potions && account.potions[keep]) || { lesser: 0, greater: 0, superior: 0 };
    const missing = {
      lesser: Math.max(0, target.lesser - (have.lesser || 0)),
      greater: Math.max(0, target.greater - (have.greater || 0)),
      superior: Math.max(0, target.superior - (have.superior || 0))
    };
    if (missing.lesser > 0 || missing.greater > 0 || missing.superior > 0) {
      potionDeficits.push({ keep, have, target, missing });
    }
  }

  const checks = [
    {
      id: "summon_rush",
      label: "Summon Rush Bank",
      current: srPoints,
      min: floors.summon_rush_min,
      comfort: floors.summon_rush_epic_stretch,
      unit: "pts",
      delta: srPoints - floors.summon_rush_min,
      passed: srPoints >= floors.summon_rush_min,
      comfortable: srPoints >= floors.summon_rush_epic_stretch,
      detail: `${account.shards_sacred} Sacreds (${sacredOnlySr} pts) + ${account.shards_primal || 0} Primals + ${account.shards_void} Voids + ${account.shards_ancient} Ancients + ${account.shards_mystery} Mysteries`
    },
    {
      id: "sacreds_core",
      label: "Sacred Shards (Core SR)",
      current: account.shards_sacred || 0,
      min: SACRED_FUSION_FLOOR,
      comfort: SACRED_FUSION_FLOOR + 2,
      unit: "Sacreds",
      delta: (account.shards_sacred || 0) - SACRED_FUSION_FLOOR,
      passed: (account.shards_sacred || 0) >= SACRED_FUSION_FLOOR,
      comfortable: (account.shards_sacred || 0) >= SACRED_FUSION_FLOOR + 2,
      detail: `${SACRED_FUSION_FLOOR} Sacreds (3,500 SR pts) clears standard Summon Rush cleanly without draining Voids/Mysteries.`
    },
    {
      id: "champ_chase",
      label: "Champion Chase Bank (2x + Portal)",
      current: ccTotal2x,
      min: floors.champ_chase_min,
      comfort: 3800,
      unit: "pts",
      delta: ccTotal2x - floors.champ_chase_min,
      passed: ccTotal2x >= floors.champ_chase_min,
      comfortable: ccTotal2x >= 3800,
      detail: `Portal Bank: ${portalCcPoints} guaranteed pts + ${ccShardEv2x} EV (2x) / ${ccShardEv1x} EV (1x) from Ancients/Voids/Mysteries`
    },
    {
      id: "silver",
      label: "Liquid Silver",
      current: account.silver_m || 0,
      min: floors.silver_min_m,
      comfort: floors.silver_comfort_m,
      unit: "M",
      delta: Number(((account.silver_m || 0) - floors.silver_min_m).toFixed(1)),
      passed: (account.silver_m || 0) >= floors.silver_min_m,
      comfortable: (account.silver_m || 0) >= floors.silver_comfort_m,
      detail: "3x Gear Enhancement (4,775 pts each) costs 30–45M net with +4/+8 junk cleansing."
    },
    {
      id: "gems",
      label: "Liquid Gems (Energy Bank)",
      current: account.gems || 0,
      min: floors.gems_min,
      comfort: floors.gems_comfort,
      unit: "Gems",
      delta: (account.gems || 0) - floors.gems_min,
      passed: (account.gems || 0) >= floors.gems_min,
      comfortable: (account.gems || 0) >= floors.gems_comfort,
      detail: `+ ${account.inbox_refills || 0} Inbox Refills (${(account.inbox_refills || 0) * (account.energy_cap || 130)} E banked).`
    },
    {
      id: "mysteries",
      label: "Mystery Shard Flex Reserve",
      current: account.shards_mystery || 0,
      min: floors.mysteries_min,
      comfort: floors.mysteries_comfort,
      unit: "Shards",
      delta: (account.shards_mystery || 0) - floors.mysteries_min,
      passed: (account.shards_mystery || 0) >= floors.mysteries_min,
      comfortable: (account.shards_mystery || 0) >= floors.mysteries_comfort,
      detail: "1,000 Mysteries = 1,000 SR pts (2 Sacreds) + food fuel."
    },
    {
      id: "stage20",
      label: "Stage 20 Normal Dungeons",
      current: stage20Unknown ? null : stage20Count,
      min: 4,
      comfort: 4,
      unit: "/ 4",
      delta: stage20Unknown ? null : stage20Count - 4,
      passed: stage20Unknown ? true : stage20Count >= 4,
      unknown: stage20Unknown,
      comfortable: !stage20Unknown && stage20Count >= 4,
      detail: stage20Unknown
        ? "UNKNOWN (not configured yet) — enter your Dungeon stages in Profile & Sync or Setup Wizard to audit Stage 20 readiness."
        : "Stage 20 peaks Dungeon Tourney (1.113 PPE) & ties Stage 16 on Gear Hunters (0.76 PPE) — prefer Stage 20 over Hard 3 / FK 21 in Rebuild Mode."
    },
    ...(account.potions_synced_live || account.manual_bank_verified?.potions ? [{
      id: "potions_and_craft",
      label: "Traditional Fusion Potions + 2.2M Craft Fee",
      current: 5 - potionDeficits.length,
      min: 5,
      comfort: 5,
      unit: "/ 5 keeps",
      delta: -potionDeficits.length,
      passed: potionDeficits.length === 0,
      comfortable: potionDeficits.length === 0,
      detail: potionDeficits.length === 0
        ? "All 5 Potion Keeps at fusion buffer (+ reserve ~2.2M silver for fusion crafting fees)."
        : `Short in: ${potionDeficits.map(d => d.keep.charAt(0).toUpperCase() + d.keep.slice(1)).join(", ")} Keep(s). Traditional fusions also cost ~2.2M silver in crafting fees.`
    }] : [])
  ];

  const failedChecks = checks.filter(c => !c.passed);
  const coreReady =
    checks.find(c => c.id === "summon_rush").passed &&
    checks.find(c => c.id === "silver").passed &&
    checks.find(c => c.id === "gems").passed &&
    checks.find(c => c.id === "stage20").passed;

  const hoardLock = failedChecks.length > 0;
  let verdict = "FUSION READY (GO)";
  let verdictClass = "pass";
  if (!coreReady) {
    verdict = "REBUILD MODE (NO-GO — SKIP FUSION)";
    verdictClass = "fail";
  } else if (failedChecks.length > 0) {
    verdict = "TIGHT / CONDITIONAL GO";
    verdictClass = "warn";
  }

  return {
    srPoints,
    sacredOnlySr,
    portalCcPoints,
    ccShardEv2x,
    ccShardEv1x,
    ccTotal2x,
    checks,
    failedChecks,
    potionDeficits,
    hoardLock,
    coreReady,
    verdict,
    verdictClass
  };
}

export function normalizeEventEntry(ev) {
  if (!ev) return ev;
  const rawName = String(ev.name || "").replace(/\b(\d{2}-\d{2})-Stalwart\b/gi, "$1-2026").trim();
  const low = rawName.toLowerCase();
  let category = String(ev.category || "EVENT").toUpperCase();
  let displayName = rawName;

  if (low.includes("get artifacts") || low.includes("gear hunters") || low.includes("dungeon divers")) {
    category = "GEAR_HUNTERS";
    if (low.startsWith("get artifacts")) displayName = `Gear Hunters Event (${rawName})`;
  } else if (low.includes("upgrade artifacts") || low.includes("gear enhancement") || low.includes("artifact enhancement")) {
    category = "GEAR_ENHANCE";
    if (low.startsWith("upgrade artifacts")) displayName = `Gear Enhancement Event (${rawName})`;
  } else if (/\bta\s+(dragon|spider|fire knight|ice golem)\b/i.test(low)
    || ((low.includes("dragon") || low.includes("spider") || low.includes("fire knight") || low.includes("ice golem"))
      && (low.includes("tournament") || low.includes("turn attack") || low.includes("attack")))) {
    category = "DT_TOURNEY";
    if (/^\s*ta\s+/i.test(rawName)) displayName = `Turn Attack — ${rawName}`;
  } else if (low.includes("soul chase") || low.includes("soul rush") || low.includes("soulstone")) {
    category = "SOUL_EVENT";
  } else if (low.includes("champion training") || low.includes("hero training")) {
    category = "CHAMP_TRAIN";
  } else if (low.includes("champion chase")) {
    category = "CHAMP_CHASE";
  } else if (low.includes("summon rush")) {
    category = "SUMMON_RUSH";
  } else if (low.includes("sand devil") || low.includes("phantom shogun") || low.includes("gear ascension")) {
    category = "ASCENSION_TOURNEY";
  }

  return { ...ev, category, name: displayName, raw_name: rawName };
}

function extractDungeonFromEventName(name) {
  const low = String(name || "").toLowerCase();
  if (low.includes("dragon")) return { key: "dragon", label: "Dragon" };
  if (low.includes("spider")) return { key: "spider", label: "Spider" };
  if (low.includes("fire knight")) return { key: "fire_knight", label: "Fire Knight" };
  if (low.includes("ice golem")) return { key: "ice_golem", label: "Ice Golem" };
  return { key: "dragon", label: "Dungeon" };
}

export function detectEventOverlaps(events, now, utc = null, settings = null, readiness = null, account = null) {
  const nowMs = now.getTime();
  const in48hMs = nowMs + 48 * 3600 * 1000;

  const active = [];
  const upcoming48h = [];
  const future = [];

  for (const rawEv of events || []) {
    const ev = normalizeEventEntry(rawEv);
    const startMs = new Date(ev.start_utc).getTime();
    const endMs = new Date(ev.end_utc).getTime();
    if (isNaN(startMs) || isNaN(endMs)) continue;
    const enriched = {
      ...ev,
      startMs,
      endMs,
      msLeft: endMs - nowMs,
      msUntilStart: startMs - nowMs
    };
    if (nowMs >= startMs && nowMs <= endMs) {
      active.push(enriched);
    } else if (startMs > nowMs && startMs <= in48hMs) {
      upcoming48h.push(enriched);
    } else if (startMs > in48hMs) {
      future.push(enriched);
    }
  }

  const recommendations = [];
  const activeDt = active.filter(e => e.category === "DT_TOURNEY");
  const activeGh = active.filter(e => e.category === "GEAR_HUNTERS");
  const upcomingGh = upcoming48h.filter(e => e.category === "GEAR_HUNTERS");
  const activeCt = active.filter(e => e.category === "CHAMP_TRAIN");
  const activeGe = active.filter(e => e.category === "GEAR_ENHANCE");
  const activeCc = active.filter(e => e.category === "CHAMP_CHASE");
  const upcomingCc = upcoming48h.filter(e => e.category === "CHAMP_CHASE");
  const activeSoul = active.filter(e => e.category === "SOUL_EVENT");
  const activeCvcPrRaw = active.filter(e => e.category === "CVC_PR");
  const activeCvcNonPrRaw = active.filter(e => e.category === "CVC_NONPR");
  const upcomingCvcPr = upcoming48h.filter(e => e.category === "CVC_PR");

  // Reconcile active CvC with live Raid detection / UTC CvC cycle when active
  const cvcLiveClock = utc?.cvc || null;
  let activeCvcPr = activeCvcPrRaw;
  let activeCvcNonPr = activeCvcNonPrRaw;
  if (cvcLiveClock?.isActive) {
    if (cvcLiveClock.isPr === false) {
      activeCvcPr = [];
      if (activeCvcNonPr.length === 0) {
        activeCvcNonPr = activeCvcPrRaw.length > 0
          ? activeCvcPrRaw.map(e => ({ ...e, category: "CVC_NONPR", name: "Clan vs. Clan (No Personal Rewards)" }))
          : [{ name: "Clan vs. Clan (No Personal Rewards)", category: "CVC_NONPR", end_utc: cvcLiveClock.endUtc, msLeft: Math.max(0, new Date(cvcLiveClock.endUtc).getTime() - nowMs) }];
      }
    } else if (cvcLiveClock.isPr === true && cvcLiveClock.detectedLive) {
      activeCvcNonPr = [];
      if (activeCvcPr.length === 0) {
        activeCvcPr = activeCvcNonPrRaw.length > 0
          ? activeCvcNonPrRaw.map(e => ({ ...e, category: "CVC_PR", name: "Clan vs. Clan (Personal Rewards)" }))
          : [{ name: "Clan vs. Clan (Personal Rewards)", category: "CVC_PR", end_utc: cvcLiveClock.endUtc, msLeft: Math.max(0, new Date(cvcLiveClock.endUtc).getTime() - nowMs) }];
      }
    }
  }

  const activeCvcEndUtc = cvcLiveClock?.isActive
    ? String(cvcLiveClock.endUtc || activeCvcPr[0]?.end_utc || activeCvcNonPr[0]?.end_utc || "")
    : String(activeCvcPr[0]?.end_utc || activeCvcNonPr[0]?.end_utc || "");
  const activeCvcCycleKey = activeCvcEndUtc ? activeCvcEndUtc.slice(0, 10) : "";
  const savedCvcMinKey = String(settings?.cvc_min_reached_end_utc || "").slice(0, 10);
  const manualCvcMinReached = Boolean(activeCvcCycleKey && savedCvcMinKey && savedCvcMinKey === activeCvcCycleKey);
  const cvcClanMinPts = Number(settings?.cvc_clan_min_pts ?? 50000);
  const liveCvcPts = (account?.live_cvc_points !== undefined && account?.live_cvc_points !== null && !isNaN(Number(account.live_cvc_points)))
    ? Number(account.live_cvc_points)
    : null;
  const autoCvcMinReached = Boolean(liveCvcPts !== null && cvcClanMinPts > 0 && liveCvcPts >= cvcClanMinPts);
  const cvcMinReached = autoCvcMinReached || manualCvcMinReached;

  // 1. Dungeon Tourney + Gear Hunters overlap or HOLD check
  let doubleDip = null;
  for (const dt of activeDt) {
    const overlappingGh = activeGh.find(gh => gh.endMs > nowMs);
    if (overlappingGh) {
      const remDt = Math.max(0, (dt.target_pts || 2250) - (dt.current_pts || 0));
      const remGh = Math.max(0, (overlappingGh.target_pts || 3700) - (overlappingGh.current_pts || 0));
      const s20EnergyDt = Math.ceil(remDt / 1.113);
      const s20RunsDt = Math.ceil(s20EnergyDt / 16);
      const dng = extractDungeonFromEventName(dt.name);
      const isTurnAttack = /turn attack/i.test(dt.name);
      if (!doubleDip) {
        doubleDip = {
          tourneyName: dt.name,
          gearHuntersName: overlappingGh.name,
          dungeonKey: dng.key,
          dungeonLabel: dng.label,
          isTurnAttack,
          msLeft: Math.min(dt.msLeft, overlappingGh.msLeft)
        };
      }
      recommendations.push({
        type: "DOUBLE_DIP_LIVE",
        severity: "pass",
        title: `DOUBLE-DIP ACTIVE: ${dt.name} + ${overlappingGh.name}`,
        detail: isTurnAttack
          ? `Both ${dt.name} and ${overlappingGh.name} are live! Pause Minotaur 15 (drops 0 gear) and farm ${dng.label} Stage 20 Normal (or your fastest Hard/Rule clear) so every Energy spent credits BOTH events (Energy Sink below updated automatically).`
          : `Farm ${dng.label} Normal Stage 20 now (1.113 DT PPE & 0.76 GH PPE). Remaining DT target (${remDt} pts) = ~${s20EnergyDt.toLocaleString()} E (${s20RunsDt} runs), also crediting ~${Math.round(s20EnergyDt * 0.76).toLocaleString()} GH pts (GH rem: ${remGh}).`
      });
    } else {
      const soonGh = upcomingGh.find(gh => gh.startMs < dt.endMs);
      if (soonGh) {
        recommendations.push({
          type: "HOLD_FOR_OVERLAP",
          severity: "warn",
          title: `HOLD DUNGEON RUNS: Wait for ${soonGh.name}`,
          detail: `${dt.name} is live, but ${soonGh.name} opens in ${formatDuration(soonGh.msUntilStart)} before the tournament ends. Waiting saves ~2,022 Energy (~622 Gems)!`
        });
      }
    }
  }

  // 1b. Standalone Gear Hunters (no overlapping Dungeon Tournament detected)
  if (!doubleDip && activeGh.length > 0) {
    const ghTitles = activeGh.map(e => `${e.name} (ends in ${formatDuration(e.msLeft)})`).join(" • ");
    recommendations.push({
      type: "SOLO_GEAR_HUNTERS",
      severity: "info",
      title: "Gear Hunters Active (Solo — No Overlapping Dungeon Tourney)",
      detail: `${ghTitles}. Minotaur 15 drops 0 gear, so keep Minotaur 15 as your #1 off-season Energy sink unless you want Gear Hunters milestones (if chasing milestones, run Stage 20 Normal Dungeons at 0.76 PPE instead).`
    });
  }

  // 2. Active CT + GE zero-penalty window (reconcile Silver Hoard-Lock so zero contradiction!)
  if (activeCt.length > 0 || activeGe.length > 0) {
    const titles = [...activeCt, ...activeGe].map(e => `${e.name} (ends in ${formatDuration(e.msLeft)})`);
    const silverOnly = activeGe.length > 0 && activeCt.length === 0;
    const silverM = Number(account?.silver_m ?? 999);
    const silverHoardLock = Boolean(readiness?.hoardLock && silverM < 25);
    if (silverOnly && silverHoardLock) {
      recommendations.push({
        type: "ZERO_PENALTY_WINDOW",
        severity: "warn",
        title: `Gear Enhancement Active — SILVER HOARD-LOCK (${silverM.toFixed(1)}M / 25M)`,
        detail: `${titles.join(" • ")}. Rebuild Mode protects Silver below 25M: limit rolls to daily quest minimums (+4/+8 cleanses) and skip chasing full +16 Gear Enhancement milestones until 25M Silver is restored. (0 Energy needed.)`
      });
    } else {
      recommendations.push({
        type: "ZERO_PENALTY_WINDOW",
        severity: "info",
        title: silverOnly
          ? "Gear Enhancement Window Active (Silver Event — 0 Energy)"
          : "Zero-Penalty Progression Window Active",
        detail: silverOnly
          ? `${titles.join(" • ")}. Uses Silver only (0 Energy) — roll approved keeper gear to +12/+16 for free milestones while your Energy continues to flow into your #1 sink below.`
          : `${titles.join(" • ")}. Any approved progression rank-up${silverHoardLock ? " (hold big +16 Silver rolls while below 25M Silver floor!)" : " or gear roll"} executed before close avoids the 30% off-event penalty and grabs free milestones.`
      });
    }
  }

  // 2b. Soul Chase / Soul Rush notice
  if (activeSoul.length > 0) {
    const sTitles = activeSoul.map(e => `${e.name} (ends in ${formatDuration(e.msLeft)})`).join(" • ");
    recommendations.push({
      type: "SOUL_EVENT_LIVE",
      severity: "info",
      title: `Soul Event Live: ${activeSoul[0].name}`,
      detail: `${sTitles}. Only pull Mortal/Immortal Soulstones here if you can hit a guaranteed milestone — otherwise hold for a 2× Awakening Boost or Deck of Fate.`
    });
  }

  // 3. Champ Chase + Champ Training overlap
  if (activeCt.length > 0 && activeCc.length > 0) {
    recommendations.push({
      type: "TRIPLE_DIP_CC_CT",
      severity: "pass",
      title: "Fuse Epics & Claim Portal Champs NOW",
      detail: "Champion Chase + Champion Training overlap is active — fusing Epics / claiming Portal champs grants Chase points and leveling them grants Training points."
    });
  } else if (activeCt.length > 0 && upcomingCc.length > 0) {
    recommendations.push({
      type: "HOLD_FUSES",
      severity: "warn",
      title: `HOLD Epic Fuses for ${upcomingCc[0].name}`,
      detail: `Champion Chase opens in ${formatDuration(upcomingCc[0].msUntilStart)}. Hold Broadmaw/Relickeeper/fusion Epic fuses until Chase starts for 250–350 free pts each.`
    });
  }

  // 4. CvC Personal Rewards vs Non-PR (Standard) guidance + Automated & Manual Clan Min Reached support
  const cvcPtsTag = liveCvcPts !== null
    ? ` • Live: ${liveCvcPts.toLocaleString()}${cvcClanMinPts > 0 ? ` / ${cvcClanMinPts.toLocaleString()}` : ""} pts`
    : "";
  if (activeCvcPr.length > 0) {
    if (cvcMinReached) {
      recommendations.push({
        type: "LIVE_CVC_COMPLETE",
        severity: "pass",
        canToggleCvcMin: !autoCvcMinReached,
        title: `PR CvC Personal Target Complete ✓${autoCvcMinReached ? " (AUTO)" : ""} (Ends in ${formatDuration(activeCvcPr[0].msLeft)}${cvcPtsTag})`,
        detail: autoCvcMinReached
          ? `Automatically verified via live Raid CvC points (${liveCvcPts.toLocaleString()} ≥ ${cvcClanMinPts.toLocaleString()} min) ✓ Hold remaining Skill Tomes & Forge dumps for the next Personal Rewards CvC.`
          : "Marked complete for this CvC cycle ✓ Hold remaining Skill Tomes, Forge crafts & big point dumps for the next Personal Rewards CvC."
      });
    } else {
      recommendations.push({
        type: "LIVE_PR_CVC",
        severity: "pass",
        canToggleCvcMin: true,
        title: `PR CvC LIVE NOW: ${activeCvcPr[0].name} (Ends in ${formatDuration(activeCvcPr[0].msLeft)}${cvcPtsTag})`,
        detail: "Personal Rewards CvC is active! Check clan win probability (>=70%) first — if winning, deploy Legendary Tomes (3,000 pts), Epic Tomes (1,000 pts), Forge crafts, Great Hall & Spider 20 runs now; if losing, hold books for the next PR CvC."
      });
    }
  } else if (activeCvcNonPr.length > 0) {
    if (cvcMinReached) {
      recommendations.push({
        type: "LIVE_CVC_COMPLETE",
        severity: "pass",
        canToggleCvcMin: !autoCvcMinReached,
        title: `Non-PR CvC Clan Minimum Reached ✓${autoCvcMinReached ? " (AUTO)" : ""} (Ends in ${formatDuration(activeCvcNonPr[0].msLeft)}${cvcPtsTag})`,
        detail: autoCvcMinReached
          ? `Automatically verified via live Raid CvC points (${liveCvcPts.toLocaleString()} ≥ ${cvcClanMinPts.toLocaleString()} min) ✓ Ignore CvC points for the rest of this Non-PR cycle and keep saving Tomes & Forge crafts for PR CvC.`
          : "Clan minimum complete for this Non-PR CvC cycle ✓ Ignore CvC points for the rest of the cycle and keep saving Tomes, Glyphs & Forge crafts for the next Personal Rewards CvC."
      });
    } else {
      recommendations.push({
        type: "LIVE_NONPR_CVC",
        severity: "info",
        canToggleCvcMin: true,
        title: `Non-PR CvC LIVE (Standard — Ends in ${formatDuration(activeCvcNonPr[0].msLeft)}${cvcPtsTag})`,
        detail: "No Personal Rewards this cycle — hit your clan minimum through natural daily play only. HOLD Legendary/Epic Skill Tomes, Glyphs, Relic Crafts & Forge dumps for the next Personal Rewards CvC!"
      });
    }
  } else if (upcomingCvcPr.length > 0) {
    recommendations.push({
      type: "HOLD_FOR_PR_CVC",
      severity: "warn",
      title: `HOLD Books, Glyphs, Forge & Relic Crafts for ${upcomingCvcPr[0].name}`,
      detail: `Personal Rewards CvC begins in ${formatDuration(upcomingCvcPr[0].msUntilStart)}. Save Legendary Tomes (3,000 pts), Epic Tomes (1,000 pts), Glyphs, and Forge crafts.`
    });
  }

  return {
    active,
    upcoming48h,
    future,
    hasDoubleDip: Boolean(doubleDip),
    doubleDip,
    hasActiveGH: activeGh.length > 0,
    hasActiveDT: activeDt.length > 0,
    hasActiveCT: activeCt.length > 0,
    hasActiveGE: activeGe.length > 0,
    hasActiveFusion: active.some(e => e.category === "FUSION"),
    hasActiveCvcPr: activeCvcPr.length > 0,
    hasActiveCvcNonPr: activeCvcNonPr.length > 0,
    activeCvcEndUtc: activeCvcCycleKey || activeCvcEndUtc,
    cvcMinReached,
    autoCvcMinReached,
    manualCvcMinReached,
    liveCvcPts,
    cvcClanMinPts,
    recommendations
  };
}

export function computeLiveEnergy(account, now) {
  const cap = Number(account.energy_cap || 130);
  const base = Number(account.energy_curr || 0);
  const snapMs = account.snapshot_utc ? new Date(account.snapshot_utc).getTime() : NaN;
  const elapsedMin = !isNaN(snapMs) ? Math.max(0, (now.getTime() - snapMs) / 60000) : 0;

  // Raid regenerates 1 Energy every 3 minutes (20 E/hr) ONLY while below cap
  let liveEnergy = base;
  let gained = 0;
  if (base < cap && elapsedMin > 0) {
    gained = Math.floor(elapsedMin / 3);
    liveEnergy = Math.min(cap, base + gained);
    gained = liveEnergy - base;
  }

  const isOvercapped = liveEnergy >= cap;
  const energyToCap = Math.max(0, cap - liveEnergy);
  const minutesToCap = energyToCap * 3; // 3 min per energy

  return {
    base,
    cap,
    liveEnergy,
    gained,
    isOvercapped,
    minutesToCap,
    timeToCapText: isOvercapped ? "CAPPED NOW" : formatDuration(minutesToCap * 60000)
  };
}

export function recordActiveLoginDay(db, now = new Date()) {
  if (!db?.settings) return false;
  const curDay = Number(db.settings.account_day || 0);
  if (curDay <= 0) return false;
  const todayUtc = now.toISOString().slice(0, 10);
  const lastUtc = String(db.settings.account_day_last_utc || "");
  if (!lastUtc) {
    db.settings.account_day_last_utc = todayUtc;
    return true;
  }
  if (todayUtc > lastUtc) {
    db.settings.account_day = curDay + 1;
    db.settings.account_day_last_utc = todayUtc;
    return true;
  }
  return false;
}

export function applyAutomaticRollovers(db, now, opts = {}) {
  let mutated = false;
  const acc = db.account_snapshot;
  const todayUtc = now.toISOString().slice(0, 10);

  // 0. Auto-count Login Day # upward (+1 per UTC day with observed Raid sync or user activity)
  const sawActivityToday = Boolean(
    opts?.userActive
    || (acc?.snapshot_utc && String(acc.snapshot_utc).slice(0, 10) === todayUtc && !db?.meta?.is_seed_data)
    || (db?.daily_task_state?.date_utc === todayUtc && (db.daily_task_state.completed_ids || []).length > 0)
  );
  if (sawActivityToday && recordActiveLoginDay(db, now)) {
    mutated = true;
  }

  // 1. Daily 00:00 UTC rollover -> refill DT Gold/Silver Keys to 10/10 & reset daily task state
  if (acc.last_rollover_date_utc && acc.last_rollover_date_utc < todayUtc) {
    acc.dt_gold_keys_today = 10;
    acc.dt_silver_keys_today = 10;
    acc.last_rollover_date_utc = todayUtc;
    db.daily_task_state = {
      date_utc: todayUtc,
      completed_ids: [],
      blocked_ids: [],
      rerolled_ids: [],
      adv_quest_reroll_used: false
    };
    mutated = true;
  } else if (!acc.last_rollover_date_utc) {
    acc.last_rollover_date_utc = todayUtc;
  }

  // 2. Weekly Hydra Reset (Wednesday 13:00 UTC)
  const lastWedReset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 13, 0, 0));
  const daysSinceWed = (now.getUTCDay() - 3 + 7) % 7;
  lastWedReset.setUTCDate(lastWedReset.getUTCDate() - daysSinceWed);
  if (lastWedReset.getTime() > now.getTime()) lastWedReset.setUTCDate(lastWedReset.getUTCDate() - 7);
  const wedKey = lastWedReset.toISOString().slice(0, 10);
  if (acc.last_hydra_rollover_utc && acc.last_hydra_rollover_utc < wedKey) {
    acc.hydra_keys_remaining = 3;
    acc.last_hydra_rollover_utc = wedKey;
    mutated = true;
  } else if (!acc.last_hydra_rollover_utc) {
    acc.last_hydra_rollover_utc = wedKey;
  }

  // 3. Weekly Chimera Reopen (Friday 11:30 UTC)
  const lastFriOpen = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 11, 30, 0));
  const daysSinceFri = (now.getUTCDay() - 5 + 7) % 7;
  lastFriOpen.setUTCDate(lastFriOpen.getUTCDate() - daysSinceFri);
  if (lastFriOpen.getTime() > now.getTime()) lastFriOpen.setUTCDate(lastFriOpen.getUTCDate() - 7);
  const friKey = lastFriOpen.toISOString().slice(0, 10);
  if (acc.last_chimera_rollover_utc && acc.last_chimera_rollover_utc < friKey) {
    acc.chimera_keys_remaining = 2;
    acc.last_chimera_rollover_utc = friKey;
    mutated = true;
  } else if (!acc.last_chimera_rollover_utc) {
    acc.last_chimera_rollover_utc = friKey;
  }

  return mutated;
}

export function getUnlockedModes(accountLevel = 60) {
  const lvl = Number(accountLevel || 1);
  return {
    classicArena: lvl >= 6,
    factionWars: lvl >= 10,
    sparringPit: lvl >= 15,
    chimera: lvl >= 33,
    tagArena: lvl >= 35,
    abyssDevourer: lvl >= 37,
    sandDevil: lvl >= 38,
    doomTower: lvl >= 40,
    ironTwins: lvl >= 42,
    hydra: lvl >= 45,
    liveArena: lvl >= 50,
    cursedCity: lvl >= 52,
    grimForest: lvl >= 55,
    provingGrounds: lvl >= 60
  };
}

export function detectAccountStage(account, roster = [], settings = {}, liveVillage = null) {
  const override = settings?.account_stage_override || "auto";
  const level = Number(account?.account_level || 1);
  const sixStars = (roster || []).filter(c => Number(c.rank || 0) >= 6).length;
  const stage20 = account?.stage20_dungeons || {};
  const profDng = account?.progression_profile?.dungeons || {};
  const dngKeys = ["dragon", "spider", "fire_knight", "ice_golem"];
  const stage20Known = dngKeys.some(k => stage20[k] === true) || Boolean(account?.stage20_configured) || dngKeys.some(k => Boolean(String(profDng[k] || "").trim()));
  const stage20Count = dngKeys.filter(k => Boolean(stage20[k]) || /(?:^|[^\d])(?:2[0-9]|hard)/i.test(String(profDng[k] || ""))).length;
  const dtHard = Number(account?.dt_hard_floor || 0);
  const ghTotal = Number(liveVillage?.great_hall_total || 0);

  // Multi-axis stage detection: Late/Endgame requires Account Level 60+ (max 130 Energy cap) + deep roster/GH!
  let detectedId = "mid";
  if (level < 40 || (sixStars === 0 && level < 55)) {
    detectedId = "starter";
  } else if (sixStars < 5 || level < 55) {
    detectedId = "early";
  } else if (level >= 60 && ((dtHard >= 50 && sixStars >= 15 && (ghTotal >= 60 || sixStars >= 22)) || (stage20Count >= 4 && sixStars >= 22))) {
    detectedId = "endgame";
  } else {
    detectedId = "mid";
  }

  const id = override !== "auto" && ["starter", "early", "mid", "endgame"].includes(override) ? override : detectedId;
  const meta = {
    starter: {
      id: "starter",
      label: "Day-1 Starter",
      badgeClass: "pass",
      headline: "Focus 100% on your first 6★ Campaign Farmer (Lvl 60 in Brutal 12-3) & first 800 Gems for Masteries",
      summary: "Skip Fusions, Hydra, Iron Twins, and high dungeons for now. One Level 60 starter with Warmaster/Giant Slayer + Lifesteal gear unlocks the entire early game.",
      milestones: [
        "Take your Starter (e.g., Kael/Wukong/Alice) to 6★ Level 60 before building any other 5★s",
        "Save your first 800 Gems to buy full Masteries on your Starter (best 800 Gems you'll ever spend)",
        "Unlock all 12 Market slots + upgrade Gem Mine to Level 3",
        "Follow Arbiter Progress Missions & spend Clan Boss keys daily on Easy/Normal",
        "Save Ancient/Void/Sacred shards for 2× weekends — NEVER feed Epic or Void Rare champions"
      ]
    },
    early: {
      id: "early",
      label: "Early Climb",
      badgeClass: "info",
      headline: "Build your core 5-man 6★ team for Minotaur 15, Dragon 20 & Nightmare Clan Boss",
      summary: "Hold shards for 2× events, skip Fusions until Stage 20 Dungeons are reliable, and save 40-Gem energy refills until Account Level 60 (130 Energy cap).",
      milestones: [
        "Finish a 5-champion 6★ core with full Masteries (farm Minotaur 15 instead of spending 800 Gems)",
        "Climb Dragon 13 → 16 → 20 for 5★/6★ Speed & Lifesteal gear",
        "Push Brutal → Nightmare Clan Boss (top chest daily)",
        "Reach Account Level 60 for max 130 Energy Cap before spending Gems on refills"
      ]
    },
    mid: {
      id: "mid",
      label: "Mid-Game",
      badgeClass: "gold",
      headline: "Lock Stage 20 Dungeons, push UNM Clan Boss & hoard for F2P Fusions",
      summary: "Maintain Fusion floors (25M Silver, 3,500 Summon Rush, 1,500+ Gems), double-dip Dungeon Tournament + Gear Hunters on Stage 20, and clear Normal Doom Tower.",
      milestones: [
        "Unlock Ultra-Nightmare Clan Boss top chest (biggest Sacred & Legendary Tome faucet)",
        "Keep 25M Silver & 6+ Sacreds ready for S-tier Fusions",
        "Farm Minotaur 15 & Potion Buffers with expiring off-season natural energy"
      ]
    },
    endgame: {
      id: "endgame",
      label: "Late / Endgame",
      badgeClass: "void",
      headline: "Optimize UNM 1-Key, Doom Tower Hard, Hydra, Chimera, Iron Twins & Hard Dungeons",
      summary: "Full strategic engine active: Speed-Tune Drift Guard, Stage 20 vs. Hard Dungeon toggle, Secret Rooms Portal Bank, and Progression Wall Escalation.",
      milestones: [
        "Protect locked Demon Lord / Arena speed tunes across gear swaps",
        "Clear Doom Tower Hard rotations & Secret Rooms for free Champ Chase Portal Bank",
        "Run Sunday Void Iron Twins, weekly Hydra/Chimera, and Cursed City"
      ]
    }
  }[id];

  return {
    ...meta,
    detectedId,
    override,
    level,
    sixStars,
    isStarter: id === "starter",
    isEarly: id === "early",
    unlockedModes: getUnlockedModes(level)
  };
}

export function computeEnergyWaterfall(account, utcState, mode, overlapState, roster, now = new Date(), dungeonMode = null, accountStage = null) {
  const live = computeLiveEnergy(account, now);
  const cap = live.cap;
  const curr = live.liveEnergy;
  const isOvercapped = live.isOvercapped;
  const hoursToSleep = 8; // Standard 8-hour horizon before capping
  const projectedRegen = Math.min(cap, hoursToSleep * 20);
  const expiringEnergy = Math.max(0, curr + projectedRegen - cap);

  const minoQueue = (roster || []).filter(c =>
    c.rank >= 6 && !c.masteries_done || (c.role_tags || []).includes("minotaur_queue")
  );

  // Day-1 Starter Waterfall (clean, zero endgame jargon!)
  if (accountStage?.isStarter) {
    const starterWaterfall = [
      {
        priority: 1,
        title: "Campaign Stage 12-3 (Normal → Hard → Brutal) — Build Your First 6★!",
        activeToday: true,
        status: "TOP PRIORITY",
        energyCost: "All natural energy (<cap)",
        reason: "Stage 12-3 gives the best XP + Silver (Shields sell highest). Focus 100% on taking your Starter to 6★ Level 60 before leveling side champs."
      },
      {
        priority: 2,
        title: `Ascension Potion Keep (${utcState.todayAffinity.keepOpen}) — Starter Only`,
        activeToday: false,
        status: "As Needed for Starter",
        energyCost: "Only what Starter needs",
        reason: "Farm just enough potions to ascend your Starter to 6★ (unlocks Banner & Amulet slots). Don't over-farm low keep stages."
      },
      {
        priority: 3,
        title: "Arbiter Progress Missions (Free Gems, Energy & Shards)",
        activeToday: false,
        status: "Follow Mission Tracker",
        energyCost: "Low energy",
        reason: "Progress Missions pay back huge Energy, Silver, Gems, and Shards early on — always check your next mission before burning energy."
      },
      {
        priority: 4,
        title: "Campaign Stage 9 (Warmaiden) / Stage 6 (Speed Boots)",
        activeToday: false,
        status: "Optional Early Upgrade",
        energyCost: "Surplus energy",
        reason: "Farming a free Warmaiden (AoE Decrease DEF) + Speed main-stat boots in Campaign gives a massive early Arena & Dungeon boost."
      }
    ];
    return {
      curr,
      cap,
      isOvercapped,
      isNearCap: live.isNearCap,
      nearCapThreshold: live.nearCapThreshold,
      gainedSinceSnapshot: live.gainedSinceSnapshot,
      timeToCapText: live.timeToCapText,
      expiringEnergy,
      overcapLossGemsPerDay: Math.round(480 * GEM_EQ.GEMS_PER_ENERGY),
      minoQueue,
      voidDeficit: false,
      todayKeepDeficit: false,
      waterfall: starterWaterfall,
      topActiveStep: starterWaterfall[0],
      recommendedDrain: {
        stage: "Campaign 12-3 (First 6★ Food)",
        energyPerRun: 8,
        suggestedRuns: Math.max(0, Math.ceil(Math.max(0, curr - Math.max(0, cap - 15)) / 8)),
        targetDropEnergy: Math.max(0, cap - 15),
        note: "Farm highest 12-3 difficulty your Starter can solo with 3 food champs"
      }
    };
  }

  const unlocked = accountStage?.unlockedModes || getUnlockedModes(account.account_level || 60);

  const potionsEntered = Boolean(account.potions_synced_live || account.manual_bank_verified?.potions);
  const voidPotion = account.potions?.void || { lesser: 0, greater: 0, superior: 0 };
  const voidDeficit = potionsEntered && (
    voidPotion.lesser < POTION_TARGETS.void.lesser ||
    voidPotion.greater < POTION_TARGETS.void.greater ||
    voidPotion.superior < POTION_TARGETS.void.superior
  );

  const todayKeepKey = utcState.todayAffinity.affinity.toLowerCase();
  const todayKeepHave = account.potions?.[todayKeepKey] || { lesser: 0, greater: 0, superior: 0 };
  const todayKeepTarget = POTION_TARGETS[todayKeepKey] || { lesser: 160, greater: 144, superior: 24 };
  const todayKeepDeficit = potionsEntered && (
    todayKeepHave.lesser < todayKeepTarget.lesser ||
    todayKeepHave.greater < todayKeepTarget.greater ||
    todayKeepHave.superior < todayKeepTarget.superior
  );

  const hasDoubleDip = Boolean(overlapState?.hasDoubleDip && overlapState?.doubleDip);
  const dd = overlapState?.doubleDip || null;

  const waterfall = [
    ...(unlocked.ironTwins ? [{
      priority: 1,
      id: "iron_twins",
      title: "Sunday Void Iron Twins (6 Free Keys)",
      activeToday: utcState.isSundayVoid,
      status: utcState.isSundayVoid ? "DO TODAY (2x REWARDS)" : "Inactive (Sunday Only)",
      energyCost: utcState.isSundayVoid ? "120 E (6 keys)" : "0 E",
      reason: "Double/boosted Soul Coins & Essence occur ONLY on Sundays UTC. Skip 150-gem refill unless Gems > 2,000."
    }] : []),
    ...(hasDoubleDip ? [{
      priority: 2,
      id: "double_dip",
      title: `DOUBLE-DIP: ${dd.dungeonLabel} Stage 20 (${dd.tourneyName} + Gear Hunters)`,
      activeToday: true,
      status: `ACTIVE OVERLAP (Ends in ${formatDuration(dd.msLeft)})`,
      energyCost: "All expiring natural energy (<cap)",
      reason: `Pause Minotaur 15 (drops 0 gear)! Every ${dd.dungeonLabel} run double-dips ${dd.tourneyName} + ${dd.gearHuntersName} simultaneously${dd.isTurnAttack ? " (check Turn Attack rules/restrictions!)" : " (Stage 20 Normal = 1.113 DT PPE & 0.76 GH PPE)"}.`
    }] : []),
    {
      priority: hasDoubleDip ? 3 : 2,
      id: "minotaur",
      title: "Minotaur Stage 15 (Masteries + Passive XP + ~1M Silver)",
      activeToday: !hasDoubleDip && minoQueue.length > 0,
      status: hasDoubleDip
        ? "PAUSED FOR DOUBLE-DIP"
        : (minoQueue.length > 0 ? `PRIMARY SINK (${minoQueue.length} champs queued)` : "Queue Clear"),
      energyCost: "All leftover natural regen (<130 cap)",
      reason: minoQueue.length > 0
        ? `Zero-conflict farm (never has events/tournaments${overlapState?.hasActiveGE ? "; Gear Enhancement uses Silver only, so 0 conflict" : ""}). Next up: ${minoQueue.slice(0, 3).map(c => c.name).join(", ")}. Completes 1 champ every ~3 days for 0 Gems.`
        : "All priority 6★ champions have masteries — flow down to next tier."
    },
    {
      priority: hasDoubleDip ? 4 : 3,
      id: "potion_keep",
      title: `Potion Keep Buffer (${utcState.todayAffinity.keepOpen})`,
      activeToday: !hasDoubleDip && todayKeepDeficit,
      status: !potionsEntered
        ? "ENTER COUNTS IN BANK TAB"
        : (todayKeepDeficit ? (utcState.isSundayVoid ? "URGENT — VOID KEEP ONLY OPENS SUNDAY" : "Top-Off Needed") : "Buffer Full"),
      energyCost: todayKeepDeficit ? "Until target met" : "0 E",
      reason: !potionsEntered
        ? `Potions haven't been synced yet — launch Raid & click Sync Now (or enter your ${utcState.todayAffinity.affinity} & Arcane potion counts in Bank) so this tracks accurately.`
        : (todayKeepDeficit
            ? `${utcState.todayAffinity.affinity} Keep: ${todayKeepHave.lesser}/${todayKeepTarget.lesser} Lesser, ${todayKeepHave.greater}/${todayKeepTarget.greater} Greater, ${todayKeepHave.superior}/${todayKeepTarget.superior} Superior.`
            : `${utcState.todayAffinity.affinity} potion buffer is fusion-ready.`)
    },
    {
      priority: hasDoubleDip ? 5 : 4,
      id: "food_prep",
      title: "Brutal 12-3 Food Pre-Leveling (HOLD Rank-Ups & Brews!)",
      activeToday: !hasDoubleDip,
      status: overlapState.hasActiveCT ? "LIVE CT — Freebie Rank-Ups OK" : "Pre-Level Only (HOLD 4★/5★/6★ Ranks)",
      energyCost: "Surplus natural energy",
      reason: "Level 2★->20 & 3★->30 and keep all 5 Sparring Pit slots loaded with 4★ food. Hold rank-ups & brews for Champion Training / CvC."
    },
    {
      priority: hasDoubleDip ? 6 : 5,
      id: "dungeons",
      title: (account.silver_m || 0) < 25
        ? "Spider 20 (Silver Recovery — Below 25M Floor)"
        : (dungeonMode?.preferStage20
            ? "Normal Stage 20 Dungeons (Peak Event PPE — Stage 20 Mode)"
            : "Hard Dungeons / Sand Devil (Mythical Gear Hunt Mode)"),
      activeToday: !hasDoubleDip && minoQueue.length === 0 && !todayKeepDeficit,
      status: (account.silver_m || 0) < 25
        ? "Silver Rebuild"
        : (dungeonMode?.preferStage20 ? "Stage 20 PPE Active" : "Hard Mythical Active"),
      energyCost: "Only if upper tiers satisfied",
      reason: (account.silver_m || 0) < 25
        ? "Spider 20 Super Raids average ~100k silver / 32 E (~3,125 silver/E). Never crack Inbox refills or Gems off-season."
        : (dungeonMode?.reason || "Normal Stage 20 yields ~0.76 GH PPE vs ~0.68 on Hard 3 / FK 21.")
    }
  ];

  const topActiveStep = waterfall.find(w => w.activeToday) || waterfall.find(w => w.id === "food_prep") || waterfall[waterfall.length - 1];
  const stageMeta = (() => {
    if (topActiveStep.id === "iron_twins") return { stage: "Void Iron Twins 15", cost: 20, maxRuns: 6, note: "6 free keys today (2× Sunday rewards)" };
    if (topActiveStep.id === "double_dip") return { stage: `${dd.dungeonLabel} Stage 20 (Double-Dip)`, cost: 16, maxRuns: 999, note: `Credits ${dd.tourneyName} + ${dd.gearHuntersName}` };
    if (topActiveStep.id === "minotaur") return { stage: `Minotaur 15 (${minoQueue[0]?.name || "Queue"})`, cost: 14, maxRuns: 999, note: "Auto-stop when scrolls max" };
    if (topActiveStep.id === "potion_keep") return { stage: `${utcState.todayAffinity.affinity} Potion Keep 20`, cost: 16, maxRuns: 999, note: "Stop once potion buffer target is met" };
    if (topActiveStep.id === "food_prep") return { stage: "Brutal 12-3 (Food Prep)", cost: 8, maxRuns: 999, note: "2× XP • pre-level 2★/3★ food, hold rank-ups" };
    return { stage: (account.silver_m || 0) < 25 ? "Spider 20" : "Dragon 20", cost: 16, maxRuns: 999, note: "Super Raids = 32 E/run" };
  })();

  const runsNow = Math.min(stageMeta.maxRuns, Math.floor(curr / stageMeta.cost));
  const energyUsedNow = runsNow * stageMeta.cost;
  const leftoverNow = Math.max(0, curr - energyUsedNow);
  const fullBarRuns = Math.min(stageMeta.maxRuns, Math.floor(cap / stageMeta.cost));
  const nearCapThreshold = Math.max(1, cap - 14);
  const isNearCap = curr >= nearCapThreshold;

  const runPlan = {
    priority: topActiveStep.priority,
    stage: stageMeta.stage,
    costPerRun: stageMeta.cost,
    runsNow,
    energyUsedNow,
    leftoverNow,
    fullBarRuns,
    nearCapThreshold,
    isNearCap,
    summaryText: runsNow > 0
      ? `Run ${runsNow}× ${stageMeta.stage} (${energyUsedNow} E, leaves ${leftoverNow} E)`
      : `Low energy (${curr}/${cap} E) — wait for ${stageMeta.cost - curr} E (${(stageMeta.cost - curr) * 3}m) for next ${stageMeta.stage} run (full bar = ${fullBarRuns}×)`,
    shortHudText: runsNow > 0
      ? `Run ${runsNow}× ${stageMeta.stage} (${energyUsedNow}E)`
      : `Next run in ${(stageMeta.cost - curr) * 3}m (full bar: ${fullBarRuns}× ${stageMeta.stage})`,
    note: stageMeta.note
  };

  return {
    curr,
    base: live.base,
    gainedSinceSnapshot: live.gained,
    cap,
    isOvercapped,
    isNearCap,
    nearCapThreshold,
    minutesToCap: live.minutesToCap,
    timeToCapText: live.timeToCapText,
    expiringEnergy,
    overcapLossGemsPerDay: Math.round((480 * GEM_EQ.GEMS_PER_ENERGY)),
    voidDeficit,
    minoQueue,
    waterfall,
    runPlan
  };
}

export function parseChampionStats(notes) {
  const txt = String(notes || "");
  const get = (label) => {
    const m = txt.match(new RegExp(`\\b${label}\\s+(\\d+(?:\\.\\d+)?)`, "i"));
    return m ? Number(m[1]) : null;
  };
  return {
    spd: get("SPD"),
    hp: get("HP"),
    def: get("DEF"),
    res: get("RES"),
    acc: get("ACC")
  };
}

function normFactionName(s) {
  return String(s || "").toLowerCase().replace(/\bknights\b/g, "knight").trim();
}

function champMatchesRoomFilter(champ, filter) {
  if (!filter) return false;
  const tagsLower = (champ.role_tags || []).map(t => String(t).toLowerCase());
  const roleLower = String(champ.role || "").toLowerCase();
  const factionLower = normFactionName(champ.faction);
  if (filter.rarity && String(champ.rarity || "").toLowerCase() !== filter.rarity.toLowerCase()) return false;
  if (filter.affinity && String(champ.affinity || "").toLowerCase() !== filter.affinity.toLowerCase()) return false;
  if (filter.type && roleLower !== filter.type.toLowerCase() && !tagsLower.includes(filter.type.toLowerCase())) return false;
  if (filter.faction) {
    const targetFac = normFactionName(filter.faction);
    if (factionLower !== targetFac && !tagsLower.some(t => normFactionName(t) === targetFac)) return false;
  }
  return true;
}

function computeRoomEligibility(room, roster, isHard) {
  if (!room.filter) {
    return { supported: false, countTotal: 0, count60: 0, status: "UNKNOWN", badgeClass: "muted", badgeText: "Manual", champions: [] };
  }
  const matches = (roster || [])
    .filter(c => champMatchesRoomFilter(c, room.filter))
    .sort((a, b) => (b.rank || 0) - (a.rank || 0) || (b.level || 0) - (a.level || 0) || (Number(b.masteries_done) - Number(a.masteries_done)));

  const countTotal = matches.length;
  const count60 = matches.filter(c => (c.rank || 0) >= 6).length;

  let status = "BLOCKED";
  let badgeClass = "fail";
  let badgeText = `${countTotal}/5 BLOCKED`;
  if (isHard) {
    if (countTotal >= 5 && count60 >= 4) {
      status = "READY";
      badgeClass = "pass";
      badgeText = `${countTotal}/5 READY (${count60}×6★)`;
    } else if (countTotal >= 5) {
      status = "THIN";
      badgeClass = "warn";
      badgeText = `${countTotal}/5 (${count60}×6★)`;
    } else if (countTotal >= 2) {
      status = "PARTIAL";
      badgeClass = "warn";
      badgeText = `${countTotal}/5 PARTIAL`;
    }
  } else {
    if (countTotal >= 5) {
      status = "READY";
      badgeClass = "pass";
      badgeText = `${countTotal}/5 READY`;
    } else if (countTotal >= 2) {
      status = "PARTIAL";
      badgeClass = "warn";
      badgeText = `${countTotal}/5 PARTIAL`;
    }
  }

  return {
    supported: true,
    countTotal,
    count60,
    status,
    badgeClass,
    badgeText,
    champions: matches.slice(0, 8).map(c => ({
      name: c.name,
      rank: c.rank || 5,
      level: c.level || 50,
      masteries_done: Boolean(c.masteries_done),
      affinity: c.affinity || ""
    }))
  };
}

export function computeDoomTowerSummary(account, roster = [], liveFragmentBank = null) {
  const rot = account.dt_rotation || 1;
  const rotDef = DT_SECRET_ROOMS[rot] || DT_SECRET_ROOMS[1];
  const normFloor = Number(account.dt_norm_floor ?? 0);
  const hardFloor = Number(account.dt_hard_floor ?? 0);
  const srState = account.doom_tower_secret_rooms || { normal_cleared: [], hard_cleared: [] };
  const normClearedSet = new Set(srState.normal_cleared || []);
  const hardClearedSet = new Set(srState.hard_cleared || []);

  // Auto-detect Doom Tower Normal/Hard Secret Room fragment champion from Live Fragment Bank when blank
  const normSrPool = ["archmage hellmut", "akoth the seared", "rian the conjurer", "dark kael", "thea the tomb angel", "taya"];
  const hardSrPool = ["urost the soulcage", "gomlok skyhide", "vasal of the seal", "ba satha", "cromax moonblood", "varl the destroyer"];
  const fragList = Array.isArray(liveFragmentBank) ? liveFragmentBank : [];
  const findLiveSrChamp = (pool) => {
    for (const nm of pool) {
      const hit = fragList.find(f => String(f.name || "").toLowerCase().includes(nm) && Number(f.fragments || 0) > 0 && Number(f.fragments || 0) < 100);
      if (hit) return { name: hit.name, fragments: Number(hit.fragments || 0) };
    }
    return null;
  };
  const liveNormSr = findLiveSrChamp(normSrPool);
  const liveHardSr = findLiveSrChamp(hardSrPool);
  const resolvedNormChamp = srState.normal_champ || (liveNormSr ? `${liveNormSr.name} (${liveNormSr.fragments}/100 live)` : "");
  const resolvedHardChamp = srState.hard_champ || (liveHardSr ? `${liveHardSr.name} (${liveHardSr.fragments}/100 live)` : "");

  const normalRooms = rotDef.normal.map(r => ({
    ...r,
    unlocked: normFloor >= r.unlockFloor,
    cleared: normClearedSet.has(r.id),
    eligibility: computeRoomEligibility(r, roster, false)
  }));
  const hardRooms = rotDef.hard.map(r => ({
    ...r,
    unlocked: hardFloor >= r.unlockFloor,
    cleared: hardClearedSet.has(r.id),
    eligibility: computeRoomEligibility(r, roster, true)
  }));

  const normUnlocked = normalRooms.filter(r => r.unlocked).length;
  const normCleared = normalRooms.filter(r => r.cleared).length;
  const normRemainingUnlocked = normalRooms.filter(r => r.unlocked && !r.cleared).length;
  const normReadyNow = normalRooms.filter(r => r.unlocked && !r.cleared && r.eligibility.status === "READY").length;

  const hardUnlocked = hardRooms.filter(r => r.unlocked).length;
  const hardCleared = hardRooms.filter(r => r.cleared).length;
  const hardRemainingUnlocked = hardRooms.filter(r => r.unlocked && !r.cleared).length;
  const hardReadyNow = hardRooms.filter(r => r.unlocked && !r.cleared && (r.eligibility.status === "READY" || r.eligibility.status === "THIN")).length;

  return {
    rotation: rot,
    rotationName: rotDef.name,
    syncedLive: Boolean(account.dt_synced_live),
    normFloor,
    hardFloor,
    normComplete: normFloor >= 120,
    normalRooms,
    hardRooms,
    normUnlocked,
    normCleared,
    normRemainingUnlocked,
    normReadyNow,
    normFragsThisCycle: normCleared * 3,
    hardUnlocked,
    hardCleared,
    hardRemainingUnlocked,
    hardReadyNow,
    hardFragsThisCycle: hardCleared * 3,
    liveNormSr,
    liveHardSr,
    resolvedNormChamp,
    resolvedHardChamp,
    totalRemainingUnlocked: normRemainingUnlocked + hardRemainingUnlocked,
    normalFragChamp: srState.normal_frag_champ || "Normal Secret Room Epic",
    normalFrags: Number(srState.normal_frags || 0),
    hardFragChamp: srState.hard_frag_champ || "Hard Secret Room Legendary",
    hardFrags: Number(srState.hard_frags || 0)
  };
}

export function evaluateShopsAndMarket(db, account, accountStage, readiness, now = new Date()) {
  const norm = (s) => String(s || "").trim().toLowerCase();
  const isEarly = Boolean(accountStage?.isStarter || accountStage?.isEarly);
  const hoardLock = Boolean(readiness?.hoardLock);
  const silverM = Number(account.silver_m || 0);
  const mysteries = Number(account.shards_mystery || 0);
  const food2Max = Number(account.food_2_max || 0);
  const ownedNames = new Set([...(db.roster_champions || []), ...(db.build_candidates || [])].map(c => norm(c.name)));
  const fragMap = new Map((db.live_fragment_bank || []).map(f => [norm(f.name), Number(f.count || 0)]));

  // 1. Live Marketplace (MagicShop) Grader — Gear + Champions + Shards
  const mktRaw = db.live_market || null;
  const sTierSets = new Set(["Speed", "Savage", "Regeneration", "Lifesteal", "Immunity", "Reflex", "Relentless", "Stun", "Shield", "Perception", "Divine Speed"]);
  const aTierSets = new Set(["Accuracy", "Resistance", "Crit Damage", "Crit Rate", "Destroy", "Cruel", "Immortal", "Stalwart", "Toxic", "Provoke"]);
  const flatPrimaries = new Set(["HP (flat)", "ATK (flat)", "DEF (flat)"]);
  const goodSubstats = new Set(["SPD", "CR%", "CD%", "ACC", "RES", "HP%", "DEF%"]);

  const gradeMarketItem = (it) => {
    if (it.bought) {
      return { ...it, grade: "DONE", potential: "Already Purchased", action: "BOUGHT ✓", badgeClass: "muted", mustBuy: false, reason: "Already purchased in this Market refresh." };
    }
    if (it.kind === "ancient_shard") {
      return {
        ...it,
        grade: "S+",
        potential: "1 of 5 Monthly Cheap Ancients",
        action: "BUY NOW ✓",
        badgeClass: "pass",
        mustBuy: true,
        reason: "200k Silver for an Ancient Shard is the single best Silver-to-Shard deal in Raid (5/month cap) — ALWAYS buy!"
      };
    }
    if (it.kind === "mystery_shard") {
      const needMyst = mysteries < 1500 || isEarly;
      return {
        ...it,
        grade: needMyst ? "A" : "B",
        potential: "Cheap Summon Rush / Food Bank",
        action: needMyst ? "BUY ✓" : "OPTIONAL",
        badgeClass: needMyst ? "pass" : "info",
        mustBuy: false,
        reason: needMyst
          ? `Only 5,000 Silver — you have ${mysteries.toLocaleString()}/1,500 Mystery Shards banked; always grab cheap Mysteries!`
          : "5,000 Silver each — good filler for Summon Rush/Champ Training food whenever convenient."
      };
    }
    if (it.kind === "uncommon_hero" || it.kind === "common_hero") {
      const hn = norm(it.hero_name);
      if (hn === "armiger" && !ownedNames.has("armiger")) {
        return {
          ...it,
          grade: "S",
          potential: "Top F2P Spider / FK / Scarab TM Controller",
          action: "BUY ARMIGER ✓",
          badgeClass: "pass",
          mustBuy: true,
          reason: "You don't own Armiger yet — S-tier Uncommon Turn Meter controller + Enemy MAX HP nuker for Spider, FK & Borgoth!"
        };
      }
      if (hn === "armiger" && isEarly) {
        return {
          ...it,
          grade: "A",
          potential: "Free Skill Book for Armiger",
          action: "BUY (BOOK) ✓",
          badgeClass: "pass",
          mustBuy: false,
          reason: "Cheaper than Skill Tomes — use duplicate Armigers to max his A2/A1."
        };
      }
      if ((hn === "shieldguard" || hn === "outlaw monk") && isEarly && !ownedNames.has(hn)) {
        return {
          ...it,
          grade: "A",
          potential: "Strong Early F2P Utility",
          action: "BUY (EARLY) ✓",
          badgeClass: "info",
          mustBuy: false,
          reason: hn === "shieldguard" ? "Budget early Campaign/Minotaur carry." : "Budget early Clan Boss Poisoner until Kael/Frozen Banshee."
        };
      }
      const needFood = (it.kind === "uncommon_hero") && (mysteries < 500 || (food2Max < 12 && !hoardLock));
      return {
        ...it,
        grade: needFood ? "B" : "SKIP",
        potential: it.kind === "uncommon_hero" ? "2★ Rank-Up Food" : "1★ Feeder",
        action: needFood ? "BUY FOOD" : "SKIP",
        badgeClass: needFood ? "info" : "muted",
        mustBuy: false,
        reason: needFood
          ? `Low Mystery/2★ food stock (${mysteries} Mysteries, ${food2Max} maxed 2★) — buying 2★ Uncommons (~39k–45k) saves Campaign energy.`
          : `Skip — you have ${mysteries.toLocaleString()} Mystery Shards & ${hoardLock ? "Hoard-Lock is active" : "plenty of food"}; save Silver.`
      };
    }

    // Gear piece grading (Rank + Rarity + Set + Primary + Substats + Account Stage + Silver Floor)
    const rank = Number(it.gear_rank || 0);
    const rar = Number(it.gear_rarity || 0); // 1=Common, 2=Uncommon, 3=Rare, 4=Epic, 5=Leg
    const slot = String(it.gear_slot || "");
    const set = String(it.gear_set || "");
    const prim = String(it.primary_stat || "");
    const subs = Array.isArray(it.substats) ? it.substats : [];
    const bottomSlot = slot === "Gloves" || slot === "Chest" || slot === "Boots";

    // Hard-skip low rank or flat-stat bottom pieces!
    if (rank <= 4 && !isEarly) {
      return { ...it, grade: "SKIP", potential: "Outgrown (≤4★)", action: "SKIP", badgeClass: "muted", mustBuy: false, reason: `${rank}★ gear is outgrown once farming Stage 13+ Dungeons — never spend Silver on ≤4★ Market gear.` };
    }
    if (bottomSlot && flatPrimaries.has(prim)) {
      return { ...it, grade: "SKIP", potential: "Dead Primary Stat", action: "SKIP", badgeClass: "fail", mustBuy: false, reason: `Flat ${prim} primary on ${slot} is an instant sell — always skip.` };
    }

    let score = 0;
    if (rank >= 6) score += 32;
    else if (rank === 5) score += 20;
    else score += 6;

    if (rar >= 5) score += 22;
    else if (rar === 4) score += 16;
    else if (rar === 3) score += 9;
    else score += 2;

    if (sTierSets.has(set)) score += 16;
    else if (aTierSets.has(set)) score += 10;
    else score += 3;

    const isSpdBoots = slot === "Boots" && prim === "SPD";
    const isTopGloves = slot === "Gloves" && (prim === "CR%" || prim === "CD%" || prim === "HP%" || prim === "DEF%");
    const isTopChest = slot === "Chest" && (prim === "HP%" || prim === "DEF%" || prim === "ACC" || prim === "RES" || prim === "ATK%");
    if (isSpdBoots) score += 22;
    else if (isTopGloves || isTopChest) score += 12;

    const hasSpdSub = subs.includes("SPD");
    const goodSubCnt = subs.filter(s => goodSubstats.has(s)).length;
    if (hasSpdSub) score += 12;
    score += goodSubCnt * 5;

    let grade = "C", potential = "Filler Piece", action = "SKIP", badgeClass = "muted", mustBuy = false;
    if (score >= 82 || (rank >= 6 && isSpdBoots && sTierSets.has(set))) {
      grade = "S";
      potential = rar >= 4 ? "S+ Endgame Potential (Triple/Quad Roll Target)" : "S-Tier Account Staple";
      action = silverM >= 1.5 ? "BUY (S-TIER!) ✓" : "BUY IF AFFORDABLE";
      badgeClass = "pass";
      mustBuy = rank >= 6 && (isSpdBoots || (rar >= 4 && hasSpdSub && sTierSets.has(set)));
    } else if (score >= 66) {
      grade = "A";
      potential = hasSpdSub ? "A-Tier (S-Tier Potential on Double/Triple SPD Roll!)" : "A-Tier Solid Upgrade";
      if (isEarly || (!hoardLock && silverM >= 25)) {
        action = "BUY (A-TIER)";
        badgeClass = "gold";
      } else {
        action = "HOLD (SILVER < 25M)";
        badgeClass = "warn";
      }
    } else if (score >= 50) {
      grade = "B";
      potential = "B-Tier Transitional Piece";
      action = isEarly && rank >= 5 && isSpdBoots ? "BUY (EARLY SPD BOOTS)" : "SKIP";
      badgeClass = isEarly && rank >= 5 && isSpdBoots ? "info" : "muted";
    } else {
      grade = "SKIP";
      potential = "Low Synergy / Overpriced";
      action = "SKIP";
      badgeClass = "muted";
    }

    const reason = `${rank}★ ${set} ${slot} (${prim}${subs.length ? ` • Subs: ${subs.join(", ")}` : ""}) — ${potential}.${hoardLock && grade === "A" ? " Silver is below 25M Hoard-Lock floor, so reserve Silver for S-Tier pieces & Ancient Shards." : ""}`;
    return { ...it, grade, potential, action, badgeClass, mustBuy, reason };
  };

  const marketItems = (mktRaw?.items || []).map(gradeMarketItem);
  const ancientsBought = Number(mktRaw?.ancients_bought_this_month ?? 0);
  const nextRefreshMs = mktRaw?.next_free_refresh_utc ? (new Date(mktRaw.next_free_refresh_utc).getTime() - now.getTime()) : null;
  const refreshReady = nextRefreshMs !== null && nextRefreshMs <= 0;

  // 2. Tag Arena Bazaar Advisor (Drexthar 24h, Weekly 300E & Ancient)
  const goldBars = Number(account.tta_gold_bars ?? 0);
  const drexFrags = fragMap.get("drexthar bloodtwin") || 0;
  const ownsDrex = ownedNames.has("drexthar bloodtwin") || drexFrags >= 100;
  const bazaarItems = [
    {
      name: "Drexthar Bloodtwin Fragment (Daily • 24h CD)",
      cost: "360 Gold Bars",
      status: ownsDrex ? "OWNED / 100 ✓" : (goldBars >= 360 ? "BUY DAILY ✓" : `NEED ${360 - goldBars} BARS`),
      badgeClass: ownsDrex ? "pass" : (goldBars >= 360 ? "pass" : "warn"),
      note: ownsDrex ? "Drexthar complete — redirect all Gold Bars to Weekly Energy & Shards!" : `Live Fragments: ${drexFrags}/100. Never miss the 24h daily buy until 100/100 (S-tier Doom Tower / Hydra Burner!).`
    },
    {
      name: "300 Energy (Weekly • 7d CD)",
      cost: "1,000 Gold Bars",
      status: goldBars >= (ownsDrex ? 1000 : 1360) ? "BUY WEEKLY ✓" : "SAVE FOR DREX FIRST",
      badgeClass: goldBars >= (ownsDrex ? 1000 : 1360) ? "pass" : "info",
      note: ownsDrex ? "Best weekly Gold Bar Energy ROI — buy every week!" : "Keep 360 Gold Bars reserved for tomorrow's Drexthar fragment before buying 300 Energy."
    },
    {
      name: "Ancient Shard (Weekly • 7d CD)",
      cost: "1,200 Gold Bars",
      status: goldBars >= (ownsDrex ? 2200 : 2560) ? "BUY WEEKLY ✓" : "HOLD BARS",
      badgeClass: goldBars >= (ownsDrex ? 2200 : 2560) ? "gold" : "muted",
      note: "Grab after securing Drexthar daily + 300 Energy weekly."
    }
  ];

  // 3. Clan Shop Advisor (Clan Gold Budget)
  const clanGold = Number(account.alliance_coin ?? 0);
  const yannicaFrags = fragMap.get("yannica") || 0;
  const yakarlFrags = fragMap.get("yakarl the scourge") || 0;
  const ownsYakarl = ownedNames.has("yakarl the scourge") || yakarlFrags >= 100;
  const ownsYannica = ownedNames.has("yannica") || yannicaFrags >= 100;
  const clanShopItems = [
    {
      name: "1,000 Energy (Bi-Weekly Rotation • #1 Priority)",
      cost: "1,000 Clan Gold",
      status: clanGold >= 1000 ? "AFFORDABLE ✓" : `BANK ${1000 - clanGold} MORE`,
      badgeClass: clanGold >= 1000 ? "pass" : "warn",
      note: "ALWAYS keep ≥1,000 Clan Gold banked for Tuesday 08:00 UTC Energy weeks — highest Energy ROI in the game!"
    },
    {
      name: "Yakarl the Scourge Fragments (Weekly)",
      cost: "450 Clan Gold / 5 Frags",
      status: ownsYakarl ? "COMPLETE ✓" : (clanGold >= 1450 ? "BUY ABOVE RESERVE ✓" : "HOLD FOR 1K ENERGY"),
      badgeClass: ownsYakarl ? "pass" : (clanGold >= 1450 ? "gold" : "info"),
      note: `Live Fragments: ${yakarlFrags}/100. Free 500-pt Champ Chase Void Lego + S-tier Fire Knight Hard / Dark Fae Freeze carry!`
    },
    {
      name: "Yannica Fragments (Weekly)",
      cost: "500 Clan Gold / 5 Frags",
      status: ownsYannica ? "COMPLETE ✓" : (clanGold >= 1500 ? "BUY ABOVE RESERVE ✓" : "HOLD FOR 1K ENERGY"),
      badgeClass: ownsYannica ? "pass" : (clanGold >= 1500 ? "info" : "muted"),
      note: `Live Fragments: ${yannicaFrags}/100. Free 500-pt Champ Chase Portal Bank Legendary.`
    },
    {
      name: "Revenge Accessories / Void Shard / Relic Mats",
      cost: "Surplus Clan Gold",
      status: clanGold >= 2000 ? "SURPLUS OK" : "HOLD RESERVE",
      badgeClass: clanGold >= 2000 ? "info" : "muted",
      note: "Only spend above your 1,000 Clan Gold Energy reserve."
    }
  ];

  return {
    market: {
      synced: Boolean(mktRaw),
      slotCount: Number(mktRaw?.slot_count || 0),
      ancientsBought,
      ancientsLeft: Math.max(0, 5 - ancientsBought),
      refreshReady,
      nextRefreshText: nextRefreshMs === null ? "Open Market in Raid to sync" : (refreshReady ? "FREE REFRESH READY — Open Market in Raid!" : `Next free refresh in ${formatDuration(nextRefreshMs)}`),
      items: marketItems,
      mustBuyNow: marketItems.filter(i => i.mustBuy && !i.bought)
    },
    bazaar: {
      goldBars,
      drexFrags,
      ownsDrex,
      items: bazaarItems
    },
    clanShop: {
      clanGold,
      yannicaFrags,
      yakarlFrags,
      items: clanShopItems
    }
  };
}

export function evaluateSparringPitAdvisor(db, account, buildPriorities, accountStage) {
  const norm = (s) => String(s || "").trim().toLowerCase();
  const pitRaw = db.live_sparring_pit || null;
  const slots = Array.isArray(pitRaw?.slots) ? pitRaw.slots : [];
  const inPitIds = new Set(slots.filter(s => s.hero_id > 0).map(s => Number(s.hero_id)));
  const inPitNames = new Set(slots.filter(s => s.hero_name).map(s => norm(s.hero_name)));

  const emptySlots = slots.filter(s => s.is_empty);
  const maxedSlots = slots.filter(s => s.at_max_level);
  const readySlots = slots.filter(s => !s.is_empty && !s.at_max_level && Boolean(s.ready_to_level_up));
  const attentionSlots = emptySlots.length + maxedSlots.length + readySlots.length;
  const attentionSummary = [
    emptySlots.length > 0 ? `${emptySlots.length} empty slot${emptySlots.length > 1 ? "s" : ""}` : "",
    maxedSlots.length > 0 ? `${maxedSlots.length} maxed champ${maxedSlots.length > 1 ? "s" : ""} (${maxedSlots.map(s => s.hero_name).join(", ")}) waiting to swap` : "",
    readySlots.length > 0 ? `${readySlots.length} slot${readySlots.length > 1 ? "s" : ""} ready to click Level Up (${readySlots.map(s => s.hero_name).join(", ")})` : ""
  ].filter(Boolean).join(" & ");

  const rkIngs = new Set(["warmaiden", "diabolist", "spirithost", "justiciar"]);
  const bmIngs = new Set(["huntress", "bloodhorn", "arbalester", "rockbeast"]);
  const topBuildRank = new Map();
  (buildPriorities?.candidates || []).slice(0, 12).forEach((c, idx) => topBuildRank.set(norm(c.name), idx + 1));

  const recs = [];
  const seenKey = new Set();

  // Combine live unleveled pit candidates + unmaxed build candidates + unmaxed roster champs
  const rawPool = [
    ...(db.sparring_pit_candidates || []),
    ...(db.build_candidates || []).map(c => ({ ...c, is_food: false, max_level: Number(c.rank || 0) * 10 })),
    ...(db.roster_champions || []).map(c => ({ ...c, is_food: false, max_level: Number(c.rank || 0) * 10 }))
  ];

  for (const c of rawPool) {
    const cid = Number(c.champ_id || 0);
    const rank = Number(c.rank || 0);
    const lvl = Number(c.level || 0);
    const maxLvl = Number(c.max_level || rank * 10);
    if (rank < 3 || lvl >= maxLvl) continue;
    if (cid > 0 && inPitIds.has(cid)) continue;
    const dedupKey = cid > 0 ? `id:${cid}` : `${norm(c.name)}:${rank}:${lvl}`;
    if (seenKey.has(dedupKey)) continue;
    seenKey.add(dedupKey);

    const nm = norm(c.name);
    const bpRank = topBuildRank.get(nm) || 0;
    const isFood = Boolean(c.is_food);

    let priority = 0;
    let tier = "Optional";
    let badgeClass = "muted";
    let why = "";

    if (isFood && rank === 4) {
      priority = 100 - Math.min(35, lvl); // prefer lower-level 4* food for longest hands-free XP run!
      if (rkIngs.has(nm)) { priority += 15; tier = "#1 FUSION 4★ FOOD"; badgeClass = "pass"; why = "Relickeeper 4★ ingredient (Lvl 1→40 saves ~352 Energy + adds 250 Champ Chase pts!)"; }
      else { tier = "#1 4★ FOOD (PEAK ROI)"; badgeClass = "pass"; why = "Peak F2P Sparring Pit ROI: leveling 4★ food Lvl 1→40 saves ~352 Energy (~415–595 E/wk across 5 slots)!"; }
    } else if (!isFood && bpRank > 0 && bpRank <= 8 && rank >= 4 && rank <= 5) {
      priority = 92 - bpRank * 2;
      tier = `#2 BUILD QUEUE (#${bpRank})`;
      badgeClass = "gold";
      why = `Top #${bpRank} account build priority — passively level to ${maxLvl} with zero Energy before ranking up!`;
    } else if (!isFood && rank === 6 && lvl < 50) {
      priority = 78;
      tier = "#2 NEW 6★ CARRY";
      badgeClass = "info";
      why = "Fresh 6★ carry — soak free passive XP (or run Minotaur 15 if still needing scrolls).";
    } else if (bmIngs.has(nm) && rank === 3) {
      priority = 74;
      tier = "#3 BROADMAW 3★ ING";
      badgeClass = "pass";
      why = "Broadmaw 3★ ingredient — Lvl 30 prepares a free 350-pt Champ Chase Void Epic fuse!";
    } else if (isFood && rank === 3) {
      priority = 62 - Math.min(25, lvl);
      tier = "#3 3★ FOOD";
      badgeClass = "info";
      why = "Solid passive 3★ food prep when no unleveled 4★ food is waiting.";
    } else if (!isFood && rank >= 5) {
      priority = 52;
      tier = "VAULT / FW PROJECT";
      badgeClass = "muted";
      why = `Unmaxed ${rank}★ champion (${lvl}/${maxLvl}) — free passive XP if no 4★ food is available.`;
    } else {
      continue;
    }

    recs.push({
      champ_id: cid,
      name: c.name,
      rarity: c.rarity || "Rare",
      rank,
      level: lvl,
      maxLevel: maxLvl,
      levelsLeft: maxLvl - lvl,
      inVault: Boolean(c.in_vault),
      vaultType: c.vault_type || (c.in_vault ? "Vault" : "Roster"),
      isFood,
      priority,
      tier,
      badgeClass,
      why
    });
  }

  recs.sort((a, b) => b.priority - a.priority || a.level - b.level);

  return {
    synced: Boolean(pitRaw),
    unlockedSlots: Number(pitRaw?.unlocked_slots || slots.filter(s => s.level > 0).length || 0),
    slots,
    emptySlots: emptySlots.length,
    maxedSlots: maxedSlots.length,
    attentionSlots,
    attentionSummary,
    nextRecommendations: recs.slice(0, 10),
    ruleTip: "F2P Sparring Pit Rule: Stock all 5 Lv1 slots with 4★ food (Lvl 1→40) for peak Energy savings (~415–595 E/wk), or your next Build Priority 5★ carry. Swap out maxed champs immediately!"
  };
}

export function evaluateSoulEconomy(db, account, utc) {
  const mortalStones = Number(account.soulstone_mortal || 0);
  const immortalStones = Number(account.soulstone_immortal || 0);
  const eternalStones = Number(account.soulstone_eternal || 0);
  const mortalCoins = Number(account.soul_coins_mortal || 0);
  const immortalCoins = Number(account.soul_coins_immortal || 0);
  const eternalCoins = Number(account.soul_coins_eternal || 0);
  const immortalEssence = Number(account.essence_immortal || 0);
  const eternalEssence = Number(account.essence_eternal || 0);

  // Exact in-game Soul Merchant conversion rates
  const mortalBuyableStones = Math.floor(mortalCoins / 1000);
  const mortalCoinsRemainder = mortalCoins % 1000;
  const effectiveMortalStones = mortalStones + mortalBuyableStones;

  const immortalConvertibleEssence = Math.floor(immortalCoins / 50);
  const immortalBuyableStones = Math.floor(immortalCoins / 1000);
  const reachableImmortalEssence = immortalEssence + immortalConvertibleEssence;

  const eternalConvertibleEssence = Math.floor(eternalCoins / 250);
  const eternalBuyableStones = Math.floor(eternalCoins / 1000);
  const reachableEternalEssence = eternalEssence + eternalConvertibleEssence;

  // Map owned champions & Wishlist to score live Soul Merchant offers
  const norm = (s) => String(s || "").trim().toLowerCase();
  const ownedMap = new Map();
  for (const c of [...(db.roster_champions || []), ...(db.build_candidates || [])]) {
    const k = norm(c.name);
    if (!k) continue;
    const prev = ownedMap.get(k);
    if (!prev || Number(c.rank || 0) > Number(prev.rank || 0)) ownedMap.set(k, c);
  }
  const wishlist = new Set((db.live_soul_merchant?.wishlist || []).map(norm));

  const offers = (db.live_soul_merchant?.offers || []).map(o => {
    const k = norm(o.name);
    const owned = ownedMap.get(k) || null;
    const isCore = Boolean(owned && Number(owned.rank || 0) >= 6);
    const onWishlist = Boolean(o.on_wishlist || wishlist.has(k));
    const isEternal = o.currency === "eternal_essence";
    const curEss = isEternal ? eternalEssence : immortalEssence;
    const reachEss = isEternal ? reachableEternalEssence : reachableImmortalEssence;
    const coinRate = isEternal ? 250 : 50;
    const curCoins = isEternal ? eternalCoins : immortalCoins;
    const currencyLabel = isEternal ? "Eternal Essence" : "Immortal Essence";
    const price = Number(o.price || 0);
    const shortfall = Math.max(0, price - reachEss);
    const extraEssNeeded = Math.max(0, price - curEss);
    const coinsToConvert = extraEssNeeded * coinRate;

    let action = "SKIP";
    let badgeClass = "muted";
    let advice = "Not a built core or wishlist target — save Essence & Coins.";

    if (o.bought) {
      action = "BOUGHT ✓";
      badgeClass = "pass";
      advice = "Already purchased in this 6-hour Soul Merchant refresh.";
    } else if (isCore || onWishlist || (owned && Number(owned.rank || 0) >= 5)) {
      if (price > 0 && curEss >= price) {
        action = "BUY SOUL NOW ✓";
        badgeClass = "pass";
        advice = `You already have ${curEss}/${price} ${currencyLabel}! Buying a guaranteed ${o.grade}★ Blessing for ${o.name} ALWAYS beats random Soulstone RNG.`;
      } else if (price > 0 && reachEss >= price) {
        action = "CONVERT COINS & BUY!";
        badgeClass = "pass";
        advice = `Convert ${coinsToConvert.toLocaleString()} ${isEternal ? "Eternal" : "Immortal"} Coins → +${extraEssNeeded} ${currencyLabel} and buy ${o.name} (${o.grade}★) NOW! Targeted Essence for a core carry beats holding for a random Soulstone.`;
      } else {
        action = `HOLD (SHORT ${shortfall} ESSENCE)`;
        badgeClass = "warn";
        advice = `Even converting all ${curCoins.toLocaleString()} ${isEternal ? "Eternal" : "Immortal"} Coins (+${Math.floor(curCoins / coinRate)} Essence) only reaches ${reachEss}/${price} ${currencyLabel} (short ${shortfall}). DO NOT pre-convert coins — hold them liquid until a wishlist soul is actually reachable!`;
      }
    }

    return {
      ...o,
      ownedRank: owned ? Number(owned.rank || 0) : 0,
      isCore,
      onWishlist,
      currencyLabel,
      shortfall,
      coinsToConvert,
      canBuyNow: !o.bought && (isCore || onWishlist) && price > 0 && reachEss >= price,
      action,
      badgeClass,
      advice
    };
  });

  const buyNowOffers = offers.filter(o => o.canBuyNow);
  const shortOffers = offers.filter(o => !o.bought && (o.isCore || o.onWishlist) && o.shortfall > 0);

  // Where to earn more Soul Coins right now
  const itKeys = Number(account.iron_twins_keys ?? 0);
  const earnSources = [];
  if (itKeys > 0) {
    earnSources.push(utc?.isSundayVoid
      ? `Iron Twins VOID SUNDAY (${itKeys}/6 keys — DOUBLE Soul Coins & Essence right now!)`
      : `Iron Twins (${itKeys}/6 free keys today — ${utc?.todayAffinity?.affinity || "Daily"} Keep)`);
  }
  if (Number(account.hydra_keys_remaining ?? 0) > 0) earnSources.push("Hydra Clash chests (Mortal/Immortal Soulstones & Coins)");
  earnSources.push("Soul Chase / Deck of Fate / Tournament milestone rewards");

  const mortalVerdict = mortalBuyableStones > 0
    ? {
        badge: `+${mortalBuyableStones} BUYABLE NOW`,
        badgeClass: "pass",
        text: `Mortal Soul Coins are ONLY for Mortal Soulstones (1,000 each). Your ${mortalCoins.toLocaleString()} coins = +${mortalBuyableStones} Mortal Soulstone${mortalBuyableStones === 1 ? "" : "s"} (${effectiveMortalStones} total available, ${mortalCoinsRemainder} coins left). Safe to convert anytime — hold the Soulstones for 2× Soul / Deck of Fate!`
      }
    : {
        badge: `${1000 - mortalCoinsRemainder} TO NEXT STONE`,
        badgeClass: "muted",
        text: `Mortal Soul Coins are strictly for Mortal Soulstones (1,000 each). Need ${1000 - mortalCoinsRemainder} more coins for +1 Mortal Soulstone.`
      };

  const immortalVerdict = buyNowOffers.some(o => o.currency === "immortal_essence")
    ? {
        badge: "CONVERT FOR MERCHANT SOUL!",
        badgeClass: "pass",
        text: `A Wishlist/Core soul is IN REACH right now! Targeted Immortal Essence (50 coins each) for a core carry beats holding for a random 1,000-coin Immortal Soulstone.`
      }
    : shortOffers.some(o => o.currency === "immortal_essence")
      ? {
          badge: "HOLD COINS (SHORT OF TARGET)",
          badgeClass: "warn",
          text: `${shortOffers.find(o => o.currency === "immortal_essence").name} is in the Merchant, but ${immortalEssence} owned + ${immortalConvertibleEssence} convertible (${immortalCoins} coins ÷ 50) = ${reachableImmortalEssence} Essence — still short! Hold coins liquid; never pre-convert when short.`
        }
      : {
          badge: "HOLD FOR ESSENCE PRIORITY",
          badgeClass: "info",
          text: `You have ${immortalCoins.toLocaleString()} Immortal Coins (= up to +${immortalConvertibleEssence} Essence at 50/ea, or ${immortalBuyableStones} Soulstone at 1,000/ea). Rule: keep coins liquid so you can grab a Core/Wishlist 1★–4★ Soul the instant it hits the Merchant (guaranteed carry Blessing > random Soulstone!).`
        };

  return {
    mortalStones,
    immortalStones,
    eternalStones,
    mortalCoins,
    immortalCoins,
    eternalCoins,
    immortalEssence,
    eternalEssence,
    mortalBuyableStones,
    mortalCoinsRemainder,
    effectiveMortalStones,
    immortalConvertibleEssence,
    immortalBuyableStones,
    reachableImmortalEssence,
    eternalConvertibleEssence,
    eternalBuyableStones,
    reachableEternalEssence,
    wishlist: db.live_soul_merchant?.wishlist || [],
    offers,
    buyNowOffers,
    shortOffers,
    earnSources,
    mortalVerdict,
    immortalVerdict,
    syncedMerchant: Boolean(db.live_soul_merchant)
  };
}

export function evaluateGrimForestDecks(db, account) {
  const norm = (s) => String(s || "").trim().toLowerCase();
  const abyssLocked = new Set((db.live_endgame?.abyss_locked_champions || []).map(norm));

  const poolMap = new Map();
  for (const c of [...(db.roster_champions || []), ...(db.build_candidates || [])]) {
    const k = norm(c.name);
    if (!k) continue;
    const prev = poolMap.get(k);
    if (!prev || Number(c.rank || 0) > Number(prev.rank || 0) || (Number(c.rank || 0) === Number(prev.rank || 0) && Number(c.level || 0) > Number(prev.level || 0))) {
      poolMap.set(k, c);
    }
  }
  const pool = [...poolMap.values()];
  const getTags = (c) => new Set([
    ...(Array.isArray(c.kit_tags) ? c.kit_tags : []),
    ...(Array.isArray(c.role_tags) ? c.role_tags : [])
  ].map(t => String(t || "").toLowerCase()));

  const buildFlags = (c) => {
    const flags = [];
    const rank = Number(c.rank || 0);
    const maxSlots = Number(c.max_gear_slots || (Number(c.ascension || 0) >= 6 ? 9 : Number(c.ascension || 0) >= 5 ? 8 : rank >= 4 ? 7 : 6));
    const eq = Number(c.equipped_gear_count || 0);
    const cdLeft = Number(c.cooldown_books_left ?? 0);
    if (rank < 6) flags.push({ label: `Needs 6★ (${rank}★)`, cls: "warn", kind: "rank" });
    if (rank >= 6 && !c.masteries_done) flags.push({ label: "Needs Mino 15", cls: "info", kind: "mino" });
    if (cdLeft > 0) flags.push({ label: `Needs Books (${cdLeft} CD)`, cls: "gold", kind: "books" });
    if (eq > 0 && eq < maxSlots) flags.push({ label: `Swapped (${eq}/${maxSlots})`, cls: "muted", kind: "gear" });
    else if (eq === 0 && c.in_vault) flags.push({ label: "Needs Gear (Vault)", cls: "muted", kind: "gear" });
    if (abyssLocked.has(norm(c.name))) flags.push({ label: "Abyss Locked", cls: "void", kind: "abyss" });
    if (flags.filter(f => f.kind !== "abyss").length === 0) flags.push({ label: "READY ✓", cls: "pass", kind: "ready" });
    return flags;
  };

  const draftDeck = (slots, preferBuiltWeight) => {
    const used = new Set();
    const members = [];
    for (const sl of slots) {
      let best = null, bestScore = -1e9, bestMatched = 0;
      for (const c of pool) {
        const k = norm(c.name);
        if (used.has(k)) continue;
        const tg = getTags(c);
        const rank = Number(c.rank || 0);
        const role = String(c.role || "").toLowerCase();
        const meta = CHAMPION_META_BOOSTS[k]?.boost || 0;
        let s = (rank >= 6 ? preferBuiltWeight : rank === 5 ? Math.round(preferBuiltWeight * 0.45) : 4);
        if (c.masteries_done) s += 7;
        if (c.is_fully_equipped || Number(c.equipped_gear_count || 0) >= 6) s += 6;
        if (Number(c.awakening || 0) > 0) s += Math.min(8, Number(c.awakening) * 2);
        s += Math.round(meta * 0.35);
        let matched = 0;
        for (const t of (sl.tags || [])) {
          if (tg.has(t)) { s += 20; matched++; }
        }
        if (sl.dpsOnly && (role === "attack" || tg.has("aoe_nuke") || tg.has("hp_burn") || tg.has("poison") || tg.has("enemy_max_hp"))) s += 8;
        if (matched === 0) s -= 28;
        if (s > bestScore) { bestScore = s; best = c; bestMatched = matched; }
      }
      if (best) {
        used.add(norm(best.name));
        const isFiller = bestMatched === 0;
        members.push({
          name: best.name,
          rank: Number(best.rank || 0),
          level: Number(best.level || 0),
          rarity: best.rarity || "Epic",
          inVault: Boolean(best.in_vault),
          isFiller,
          roleLabel: isFiller ? `Slot Unfilled (Need ${sl.role}) — Best Available Filler` : sl.role,
          flags: buildFlags(best)
        });
      }
    }
    const readyCount = members.filter(m => m.flags.some(f => f.kind === "ready")).length;
    return { members, readyCount, total: members.length };
  };

  const normalSlots = [
    { role: "Speed Lead / TM Booster", tags: ["tm_boost", "inc_spd", "dec_spd"] },
    { role: "AoE Decrease DEF", tags: ["aoe_dec_def", "dec_def", "weaken"] },
    { role: "Primary Wave Nuker #1", tags: ["aoe_nuke"], dpsOnly: true },
    { role: "Primary Wave Nuker #2", tags: ["aoe_nuke", "enemy_max_hp"], dpsOnly: true },
    { role: "Boss Killer (HP Burn)", tags: ["hp_burn", "aoe_hp_burn", "weaken"], dpsOnly: true },
    { role: "Boss Killer (Poison / Max HP)", tags: ["poison", "enemy_max_hp", "dec_atk"], dpsOnly: true },
    { role: "Primary Reviver / Healer", tags: ["revive", "heal", "veil"] },
    { role: "AoE Cleanser / Block Debuffs", tags: ["cleanse", "block_debuffs", "heal"] },
    { role: "Block Buffs / Strip", tags: ["block_buffs", "buff_strip", "hex"] },
    { role: "Shield / Ally Protect Sustain", tags: ["shield", "ally_prot", "heal"] },
    { role: "Crowd Control (Stun/Provoke)", tags: ["crowd_control", "provoke", "fear"] },
    { role: "Flex DPS / Leech / Utility", tags: ["leech", "ally_attack", "dec_atk", "aoe_nuke"] }
  ];

  const hardSlots = [
    { role: "Hard Speed Lead / TM Control", tags: ["tm_boost", "inc_spd", "tm_control"] },
    { role: "Hard Reviver #1 (Anchor)", tags: ["revive", "veil", "heal"] },
    { role: "Hard Reviver #2 / Backup", tags: ["revive", "heal", "shield"] },
    { role: "AoE Cleanse + Block Debuffs", tags: ["cleanse", "block_debuffs", "heal"] },
    { role: "Block Damage / Unkillable", tags: ["block_damage", "unkillable", "buff_extend"] },
    { role: "Hard Crowd Control #1 (Stun/Freeze)", tags: ["crowd_control", "provoke", "fear"] },
    { role: "Hard Crowd Control #2 (Provoke/Hex)", tags: ["provoke", "hex", "crowd_control"] },
    { role: "AoE Block Buffs / Strip", tags: ["block_buffs", "buff_strip", "dec_atk"] },
    { role: "Decrease ATK + Ally Protect", tags: ["dec_atk", "ally_prot", "shield"] },
    { role: "AoE Dec DEF + Weaken", tags: ["aoe_dec_def", "dec_def", "weaken"] },
    { role: "Hard Boss HP Burn Carry", tags: ["hp_burn", "aoe_hp_burn"], dpsOnly: true },
    { role: "Hard Boss Enemy MAX HP / Poison", tags: ["enemy_max_hp", "poison"], dpsOnly: true },
    { role: "Hard Wave Nuker #1", tags: ["aoe_nuke"], dpsOnly: true },
    { role: "Hard Wave Nuker #2 / Detonator", tags: ["aoe_nuke", "detonate", "ally_attack"], dpsOnly: true },
    { role: "Leech / Heal / Sustain Flex", tags: ["leech", "heal", "shield", "cleanse"] }
  ];

  return {
    distortedEnergy: Number(account.distorted_energy ?? 0),
    normalLevel: Number(db.live_endgame?.grim_forest_normal_level || 0),
    hardLevel: Number(db.live_endgame?.grim_forest_hard_level || 0),
    abyssLocked: db.live_endgame?.abyss_locked_champions || [],
    normalDeck: {
      title: "Grim Forest — Normal Deck (12 Champions)",
      subtitle: "Fast-clear deck balancing AoE nukes, Dec DEF, Boss Burn/Poison & clean sustain for daily 30 Distorted Energy runs.",
      ...draftDeck(normalSlots, 26)
    },
    hardDeck: {
      title: "Grim Forest — Hard Deck (15 Champions)",
      subtitle: "Endgame control + double-revive + Block Buffs/Cleanse deck built to survive Hard waves & high-RES bosses.",
      ...draftDeck(hardSlots, 18)
    }
  };
}

export function evaluateDoomTowerNextBosses(db, account, dt) {
  const rot = Number(dt?.rotation || account?.dt_rotation || 1);
  const schedule = DOOM_TOWER_BOSS_SCHEDULE[rot] || DOOM_TOWER_BOSS_SCHEDULE[1];
  const normFloor = Number(dt?.normFloor ?? account?.dt_norm_floor ?? 0);
  const hardFloor = Number(dt?.hardFloor ?? account?.dt_hard_floor ?? 0);
  const ceilingActive = Boolean(dt?.ceilingActive);

  // Deduplicated pool of built roster + vault candidates
  const norm = (s) => String(s || "").trim().toLowerCase();
  const poolMap = new Map();
  for (const c of [...(db.roster_champions || []), ...(db.build_candidates || [])]) {
    const k = norm(c.name);
    if (!k) continue;
    const prev = poolMap.get(k);
    if (!prev || Number(c.rank || 0) > Number(prev.rank || 0) || (Number(c.rank || 0) === Number(prev.rank || 0) && Number(c.level || 0) > Number(prev.level || 0))) {
      poolMap.set(k, c);
    }
  }
  const pool = [...poolMap.values()];

  const getTags = (c) => new Set([
    ...(Array.isArray(c.kit_tags) ? c.kit_tags : []),
    ...(Array.isArray(c.role_tags) ? c.role_tags : [])
  ].map(t => String(t || "").toLowerCase()));

  const memberFlags = (c, bossId) => {
    const flags = [];
    const rank = Number(c.rank || 0);
    const cdLeft = Number(c.cooldown_books_left ?? 0);
    const booksLeft = Number(c.books_left ?? 0);
    const gear = Number(c.equipped_gear_count ?? 0);
    if (rank < 6) flags.push({ label: `Needs 6★ (${rank}★)`, cls: "warn", kind: "rank" });
    if (rank >= 6 && !c.masteries_done) flags.push({ label: "Needs Mino 15", cls: "info", kind: "mino" });
    if (cdLeft > 0) flags.push({ label: `Needs Books (${cdLeft} CD)`, cls: "gold", kind: "books" });
    else if (booksLeft > 0 && rank >= 5 && Number(c.books_total || 0) > 0 && Number(c.booked_pct || 0) < 50) {
      flags.push({ label: `Needs Books (${booksLeft})`, cls: "gold", kind: "books" });
    }
    if (gear > 0 && gear < 6) flags.push({ label: `Needs Gear (${gear}/9)`, cls: "muted", kind: "gear" });
    else if (gear === 0 && c.in_vault) flags.push({ label: "Needs Gear (Vault)", cls: "muted", kind: "gear" });
    if (bossId === "scarab_king" && c.has_bloodshield) flags.push({ label: "Bloodshield ✓", cls: "pass", kind: "bloodshield" });
    if (flags.filter(f => f.kind !== "bloodshield").length === 0) flags.push({ label: "READY ✓", cls: "pass", kind: "ready" });
    return flags;
  };

  const buildTeamsForBoss = (bossSpec) => {
    const pickLineup = (preferBuiltWeight, softExclude = new Set(), softPenalty = 0) => {
      const chosen = [];
      const used = new Set();
      for (const slot of bossSpec.slots || []) {
        let best = null;
        let bestScore = -1e9;
        let bestMatched = 0;
        for (const c of pool) {
          const k = norm(c.name);
          if (used.has(k)) continue;
          const tg = getTags(c);
          const rank = Number(c.rank || 0);
          const role = String(c.role || "").toLowerCase();
          const meta = CHAMPION_META_BOOSTS[k]?.boost || 0;
          const knownBorg = bossSpec.id === "scarab_king" ? BORGOTH_CHAMPS[k] : null;

          let s = (rank >= 6 ? preferBuiltWeight : rank === 5 ? Math.round(preferBuiltWeight * 0.45) : 4);
          if (c.masteries_done) s += 7;
          if (Number(c.equipped_gear_count || 0) >= 6) s += 6;
          if (Number(c.awakening || 0) > 0) s += Math.min(8, Number(c.awakening) * 2);
          s += Math.round(meta * 0.35);

          let matched = 0;
          for (const t of (slot.tags || [])) {
            if (tg.has(t)) { s += 20; matched++; }
          }
          if (slot.borgothRole && knownBorg && knownBorg.roles.includes(slot.borgothRole)) {
            s += 28;
            matched++;
          }
          if (bossSpec.id === "scarab_king" && c.has_bloodshield) s += 16;
          if (slot.dpsOnly && (role === "attack" || tg.has("hp_burn") || tg.has("poison") || tg.has("enemy_max_hp") || tg.has("aoe_nuke"))) s += 8;
          if (matched === 0) s -= 26;
          if (softExclude.has(k)) s -= softPenalty;

          if (s > bestScore) { bestScore = s; best = c; bestMatched = matched; }
        }
        if (best) {
          used.add(norm(best.name));
          const isFiller = bestMatched === 0;
          chosen.push({
            name: best.name,
            rarity: best.rarity || "Epic",
            affinity: best.affinity || "",
            rank: Number(best.rank || 0),
            level: Number(best.level || 0),
            inVault: Boolean(best.in_vault),
            isFiller,
            roleLabel: isFiller ? `Slot Unfilled (Need ${slot.role}) — Best Available Filler` : slot.role,
            flags: memberFlags(best, bossSpec.id)
          });
        }
      }
      const needsRank = chosen.filter(m => m.flags.some(f => f.kind === "rank")).length;
      const needsMino = chosen.filter(m => m.flags.some(f => f.kind === "mino")).length;
      const needsBooks = chosen.filter(m => m.flags.some(f => f.kind === "books")).length;
      const readyCount = chosen.filter(m => m.flags.some(f => f.kind === "ready")).length;
      return {
        members: chosen,
        readyCount,
        needsRank,
        needsMino,
        needsBooks,
        verdict: readyCount === chosen.length && chosen.length > 0
          ? "ALL READY ✓"
          : [
              needsRank ? `${needsRank} need 6★` : "",
              needsBooks ? `${needsBooks} need Books` : "",
              needsMino ? `${needsMino} need Mino 15` : ""
            ].filter(Boolean).join(" • ") || "Gear/Tune Check"
      };
    };

    const t1 = pickLineup(26);
    const t1Set = new Set(t1.members.map(m => norm(m.name)));
    const t2 = pickLineup(12, t1Set, 18);
    return [
      { id: `${bossSpec.id}-1`, title: "Team #1: Best Built Core", subtitle: "Prioritizes your ready 6★ mastered champions that counter this boss's mechanic.", ...t1 },
      { id: `${bossSpec.id}-2`, title: "Team #2: Specialist / Vault Upgrade Option", subtitle: "Highlights strong counter picks (including 5★/4★ vault options) if Team #1 hits a wall.", ...t2 }
    ];
  };

  // Next uncleared boss floor (every 10th floor: F10..F120)
  const nextNormFloor = normFloor >= 120 ? null : Math.min(120, Math.floor(normFloor / 10) * 10 + 10);
  // If ceiling is marked on a boss floor (e.g. F50), treat that floor itself as the current Hard Boss wall
  const nextHardFloor = hardFloor >= 120
    ? null
    : (ceilingActive && hardFloor > 0 && hardFloor % 10 === 0)
      ? hardFloor
      : Math.min(120, Math.floor(hardFloor / 10) * 10 + 10);

  // Cache teams per bossId so repeated bosses (e.g., F30/F50/F100 Scarab) compute once
  const teamCache = new Map();
  const getBossBundle = (floor, bossId) => {
    const spec = DOOM_TOWER_BOSS_SPECS[bossId] || DOOM_TOWER_BOSS_SPECS.scarab_king;
    if (!teamCache.has(spec.id)) teamCache.set(spec.id, buildTeamsForBoss(spec));
    return {
      floor,
      bossId: spec.id,
      boss: spec,
      teams: teamCache.get(spec.id),
      clearedNormal: normFloor >= floor,
      clearedHard: hardFloor >= floor && !(ceilingActive && floor === hardFloor),
      isNextNormal: floor === nextNormFloor,
      isNextHard: floor === nextHardFloor
    };
  };

  const fullSchedule = schedule.map(s => getBossBundle(s.floor, s.bossId));
  const nextNormal = nextNormFloor ? fullSchedule.find(b => b.floor === nextNormFloor) || null : null;
  const nextHard = nextHardFloor ? fullSchedule.find(b => b.floor === nextHardFloor) || null : null;

  return {
    rotation: rot,
    rotationName: dt?.rotationName || `Rotation ${rot}`,
    syncedLive: Boolean(account?.dt_synced_live),
    normFloor,
    hardFloor,
    nextNormal,
    nextHard,
    schedule: fullSchedule
  };
}

export function buildBorgothRecommendations(roster = [], liveAssets = null, blocker = null) {
  const assets = liveAssets || { bloodshield_pieces: 0, has_golden_elixir: false, lifedrain_relics: [] };
  const lifedrainEntries = (assets.lifedrain_relics || []).map(s => String(s));

  // Detect champion name currently holding a Lifedrain relic (e.g. "Thunderbolt Spear on Thor Faehammer")
  const lifedrainCarrierMap = new Map();
  for (const entry of lifedrainEntries) {
    const m = entry.match(/\bon\s+(.+)$/i);
    if (m) lifedrainCarrierMap.set(m[1].trim().toLowerCase(), entry);
  }

  const enriched = (roster || []).map(c => {
    const key = String(c.name || "").trim().toLowerCase();
    const known = BORGOTH_CHAMPS[key] || null;
    const stats = parseChampionStats(c.notes);
    const lifedrainRelic = lifedrainCarrierMap.get(key) || null;
    const roles = new Set(known ? known.roles : []);
    if (lifedrainRelic) roles.add("destroy_hp");
    if (c.has_bloodshield) roles.add("bloodshield_holder");
    if ((stats.res || 0) >= 270) roles.add("res_anchor");
    if ((stats.hp || 0) >= 60000 && (c.rank || 0) >= 6) roles.add("tank_anchor");

    const affinityVsForce =
      c.affinity === "Spirit" ? "STRONG" :
      c.affinity === "Magic" ? "WEAK" :
      "NEUTRAL";

    return {
      ...c,
      stats,
      roles: [...roles],
      kit: known ? known.kit : (lifedrainRelic ? `Equipped with ${lifedrainRelic} (destroys Boss MAX HP)` : "Synced roster candidate"),
      priority: (known ? known.priority : 50) + ((c.rank || 0) >= 6 ? 20 : 0) + (c.masteries_done ? 8 : 0) + (affinityVsForce === "STRONG" ? 6 : 0) + (lifedrainRelic ? 14 : 0),
      lifedrainRelic,
      affinityVsForce
    };
  });

  const pickBest = (role, excludeNames = new Set(), prefer60 = true) => {
    const candidates = enriched
      .filter(c => c.roles.includes(role) && !excludeNames.has(c.name.toLowerCase()))
      .sort((a, b) => {
        if (prefer60 && ((b.rank || 0) >= 6) !== ((a.rank || 0) >= 6)) return (b.rank || 0) - (a.rank || 0);
        return b.priority - a.priority;
      });
    return candidates[0] || null;
  };

  const evaluateMember = (c, roleLabel, relicTip = "", useResAura = false) => {
    const spdTarget = 210;
    const resTarget = useResAura ? 245 : 300;
    const accTarget = 250;
    const needsAcc = c.roles.some(r => ["dr_bypass", "tm_control", "debuff"].includes(r));
    const gaps = [];
    if (c.stats.spd !== null) {
      if (c.stats.spd >= spdTarget) gaps.push({ label: `SPD ${c.stats.spd}`, ok: true });
      else gaps.push({ label: `SPD ${c.stats.spd} (need ${spdTarget}+)`, ok: false });
    }
    if (needsAcc && c.stats.acc !== null) {
      if (c.stats.acc >= accTarget) gaps.push({ label: `ACC ${c.stats.acc}`, ok: true });
      else gaps.push({ label: `ACC ${c.stats.acc} (need ${accTarget}+)`, ok: false });
    }
    if (c.stats.res !== null && (c.roles.includes("res_anchor") || c.roles.includes("sustain") || c.roles.includes("tank_anchor") || c.roles.includes("shielder"))) {
      if (c.stats.res >= resTarget) gaps.push({ label: `RES ${c.stats.res}`, ok: true });
      else gaps.push({ label: `RES ${c.stats.res} (target ${resTarget}+)`, ok: false });
    }
    if (c.has_bloodshield) gaps.unshift({ label: "Bloodshield", ok: true });
    if (c.lifedrainRelic) gaps.unshift({ label: "Lifedrain", ok: true });
    if (!c.masteries_done) gaps.push({ label: "Needs Mino 15", ok: false });
    if ((c.rank || 0) < 6) gaps.push({ label: `${c.rank}★ Lvl ${c.level}`, ok: false });

    return {
      name: c.name,
      rank: c.rank,
      level: c.level,
      affinity: c.affinity,
      affinityVsForce: c.affinityVsForce,
      roleLabel,
      kit: c.kit,
      stats: c.stats,
      has_bloodshield: Boolean(c.has_bloodshield),
      masteries_done: Boolean(c.masteries_done),
      relicTip,
      gaps
    };
  };

  const blueprints = [];

  // BLUEPRINT 1: Zero-Silver Shield + Buff-Extend + DR-Bypass Squad
  {
    const used = new Set();
    const members = [];
    const lead = pickBest("speed_lead", used, true) || pickBest("tm_control", used, true);
    if (lead) { used.add(lead.name.toLowerCase()); members.push(evaluateMember(lead, "Lead / TM Control", "Fastest turn 1 — boosts shielder before Boss acts")); }
    const shielder = pickBest("shielder", used, true);
    if (shielder) { used.add(shielder.name.toLowerCase()); members.push(evaluateMember(shielder, "Core AoE Shielder", assets.bloodshield_pieces > 0 ? "Equip Bloodshield piece (if faction matches) or Shield/Immortal gear" : "Tune to act right after Lead (210+ SPD)")); }
    const extender = pickBest("buff_extender", used, true);
    if (extender) { used.add(extender.name.toLowerCase()); members.push(evaluateMember(extender, "Shield Extender + Heal", "Extends AoE Shield for 100% uptime so Boss never counter-provokes")); }
    const drBypass = pickBest("dr_bypass", used, true);
    if (drBypass) { used.add(drBypass.name.toLowerCase()); members.push(evaluateMember(drBypass, "Burn / Poison Carry", "Bypasses Borgoth's 90% direct-damage reduction")); }
    const fifth = pickBest("destroy_hp", used, true) || pickBest("dr_bypass", used, true) || pickBest("revive", used, true) || pickBest("tank_anchor", used, true);
    if (fifth) {
      used.add(fifth.name.toLowerCase());
      const tip = fifth.lifedrainRelic
        ? `Keep ${fifth.lifedrainRelic} equipped — strips 30% Boss MAX HP with 0 Destroy gear!`
        : "Secondary DR-bypass / sustain slot";
      members.push(evaluateMember(fifth, fifth.lifedrainRelic ? "Lifedrain MAX HP Stripper" : "Flex Damage / Revive", tip));
    }

    if (members.length >= 3) {
      // Live Speed-Gap Detector: check if fast champs or shielder outrun Shield Extender (e.g. Demytha 138 vs MM 214 / Deacon 247)
      const speedGapWarnings = [];
      const spdList = members.filter(m => m.stats && m.stats.spd !== null);
      const fastest = spdList.length ? spdList.reduce((a, b) => (b.stats.spd > a.stats.spd ? b : a)) : null;
      const shM = members.find(m => m.roleLabel.includes("Shielder"));
      const exM = members.find(m => m.roleLabel.includes("Extender"));
      if (exM && exM.stats?.spd !== null && fastest && fastest.stats.spd - exM.stats.spd >= 30) {
        speedGapWarnings.push(
          `SPEED GAP DETECTED: ${fastest.name} (${fastest.stats.spd} SPD)${shM && shM.stats?.spd ? ` & ${shM.name} (${shM.stats.spd} SPD)` : ""} outrun Shield Extender ${exM.name} (${exM.stats.spd} SPD) by +${fastest.stats.spd - exM.stats.spd} SPD! Faster champs drop their shield early and trigger Borgoth's Provoke counterattack — bring ${exM.name} within ~10–15 SPD of ${shM ? shM.name : "your shielder"} or use Bloodshield.`
        );
      }
      if (shM && shM.stats?.spd !== null && fastest && fastest.name !== shM.name && fastest.stats.spd - shM.stats.spd >= 20 && !fastest.has_bloodshield) {
        speedGapWarnings.push(
          `TURN-ORDER GAP: ${fastest.name} (${fastest.stats.spd} SPD) acts ahead of ${shM.name} (${shM.stats.spd} SPD) without Bloodshield — if ${fastest.name} hits Borgoth before shields go up, Borgoth counter-provokes!`
        );
      }

      blueprints.push({
        id: "shield-dr-bypass",
        title: "Blueprint A: Shield-Lock + DR-Bypass Squad (Best Immediate Tier-0 Clear)",
        badge: speedGapWarnings.length > 0 ? "SPEED GAP FLAGGED" : "RECOMMENDED FIRST",
        badgeClass: speedGapWarnings.length > 0 ? "warn" : "pass",
        costTier: "Tier 0 (0 Silver via Free Gear Removal + Saved Presets)",
        summary: "Keeps an active Shield up across every hit (stopping Borgoth's Provoke counterattacks) while HP Burn / Poisons / Lifedrain shred the boss through his 90% damage reduction.",
        members,
        speedGapWarnings,
        turnPlan: [
          "Save your current Clan Boss / Hydra / Arena in-game gear presets before swapping.",
          "Speed tune Lead -> AoE Shielder -> Buff Extender so every champion hits Borgoth while shielded (keep Extender within ~15 SPD of Shielder!).",
          "In Team AI Setup, prioritize AoE Shield + Buff Extension on Turn 1 of Boss (Wave 3) and save cooldowns at the end of Wave 2.",
          "If Geomancer is in the squad, place HP Burn right after Boss takes a turn or keep shields topped so passive reflect melts him."
        ]
      });
    }
  }

  // BLUEPRINT 2: Lifedrain Stripper + High-RES Revive Anchor (Handles Buff Strips)
  {
    const used = new Set();
    const members = [];
    const resAura = pickBest("res_aura", used, false);
    const useResAura = Boolean(resAura);
    if (resAura) { used.add(resAura.name.toLowerCase()); members.push(evaluateMember(resAura, "RES Lead (+55 RES Aura)", "Cuts Hard F50 RES requirement from 300 down to 245!", true)); }
    const highRes = pickBest("res_anchor", used, true);
    if (highRes) { used.add(highRes.name.toLowerCase()); members.push(evaluateMember(highRes, "High-RES Anchor", "Already resists Borgoth Provoke & buff strips", useResAura)); }
    const reviver = pickBest("revive", used, true) || pickBest("sustain", used, true);
    if (reviver) { used.add(reviver.name.toLowerCase()); members.push(evaluateMember(reviver, "Tanky Reviver / Healer", assets.has_golden_elixir ? "Strong Golden Elixir candidate if kept alive as last stand" : "Stabilizes after buff strips", useResAura)); }
    const lifedrainHolder = enriched.find(c => c.lifedrainRelic && !used.has(c.name.toLowerCase()));
    if (lifedrainHolder) { used.add(lifedrainHolder.name.toLowerCase()); members.push(evaluateMember(lifedrainHolder, "Lifedrain MAX HP Breaker", `Detected live: ${lifedrainHolder.lifedrainRelic}`, useResAura)); }
    const shielder = pickBest("shielder", used, true);
    if (shielder && members.length < 5) { used.add(shielder.name.toLowerCase()); members.push(evaluateMember(shielder, "AoE Shielder", "Prevents counterattacks during MAX HP strip phase", useResAura)); }
    const drBypass = pickBest("dr_bypass", used, true);
    if (drBypass && members.length < 5) { used.add(drBypass.name.toLowerCase()); members.push(evaluateMember(drBypass, "Burn / Poison Closer", "Finishes boss even if waves drag out", useResAura)); }

    if (members.length >= 3) {
      blueprints.push({
        id: "res-lifedrain-anchor",
        title: "Blueprint B: High-RES Sustain + Lifedrain MAX-HP Breaker",
        badge: lifedrainHolder ? "USES LIVE LIFEDRAIN RELIC" : "HIGH-RES CONTROL",
        badgeClass: "info",
        costTier: "Tier 0 (0 Silver — Free Gear Swap)",
        summary: useResAura
          ? "Uses Rector Drath's +55 RES Aura + your highest-RES supports so Borgoth cannot strip shields or provoke-lock your team while Lifedrain breaks his 30% MAX HP shell."
          : "Stacks high-RES anchors with your Lifedrain relic holder so Borgoth cannot provoke-lock your revivers while his MAX HP shield is broken.",
        members,
        turnPlan: [
          "Give your highest-RES reviver/support ~300+ RES (or 245+ with Rector Drath lead) so they never get Provoked.",
          lifedrainHolder
            ? `Let ${lifedrainHolder.name} (${lifedrainHolder.lifedrainRelic}) chip down 30% Boss MAX HP first — once the purple bar is broken, all direct hits deal 10× damage.`
            : "Move your Lifedrain gemstone onto a multi-hit Lvl 60 carry with Free Relic/Gear swaps if needed.",
          "Even if a 5★ Rector Drath dies in Wave 3, her +55 RES Aura remains active for the entire fight!"
        ]
      });
    }
  }

  // BLUEPRINT 3: Golden Elixir + Bloodshield Anchor / Solo Cheese
  {
    const soloists = enriched
      .filter(c => c.roles.includes("solo_poison") || c.roles.includes("solo_tank"))
      .sort((a, b) => b.priority - a.priority);
    const tankAnchors = enriched
      .filter(c => (c.rank || 0) >= 6 && (c.roles.includes("tank_anchor") || c.roles.includes("res_anchor")))
      .sort((a, b) => ((b.stats.hp || 0) + (b.stats.def || 0) * 8) - ((a.stats.hp || 0) + (a.stats.def || 0) * 8));

    const anchorList = (soloists.length > 0 ? soloists : tankAnchors).slice(0, 3).map(c =>
      evaluateMember(
        c,
        soloists.length > 0 ? "Premier Soloer" : `${c.affinityVsForce === "STRONG" ? "Spirit " : ""}Tank Anchor`,
        assets.has_golden_elixir
          ? "Pair Golden Elixir + Regen/Immortal (+ Bloodshield ring if faction matches)"
          : "Regen + Immortal + Bloodshield Ring",
        false
      )
    );

    blueprints.push({
      id: "golden-elixir-cheese",
      title: "Blueprint C: Golden Elixir + Bloodshield Duo/Solo Cheese (Lowest Gear Friction)",
      badge: assets.has_golden_elixir ? "GOLDEN ELIXIR OWNED" : "RELIC FALLBACK",
      badgeClass: assets.has_golden_elixir ? "gold" : "muted",
      costTier: "Tier 0 (Re-gear 1–2 champs only, 0 Silver)",
      summary: assets.has_golden_elixir
        ? "Your account ALREADY owns Golden Elixir + 1 Bloodshield piece! Slotting Golden Elixir onto a 60k+ HP, 3k+ DEF, 300+ RES Regen/Immortal tank lets them out-heal Borgoth F50 while Poison/Burn/Warmaster finishes the boss."
        : "Put Regeneration + Immortal + Bloodshield on one high-HP/high-RES champion (ideally Spirit affinity) so they cannot be provoke-locked.",
      members: anchorList,
      turnPlan: [
        "Move your owned Golden Elixir onto your tankiest Spirit/High-RES anchor (60k+ HP, 3,000+ DEF, 300+ RES, 210+ SPD) in Regeneration + Immortal gear (Level 12+ pieces only = 0 Silver).",
        "Check which faction your 1 owned Bloodshield accessory belongs to — if it matches a Lvl 60 anchor or poisoner, equip it so Borgoth never counterattacks them.",
        "Pair the Golden Elixir anchor with 1 Poison/Burn/Lifedrain partner (e.g., Fayne, Geomancer, or Thor) — even if the partner dies midway, the anchor finishes off Borgoth safely!"
      ]
    });
  }

  return {
    assets,
    rosterCount: roster.length,
    level60Count: roster.filter(c => (c.rank || 0) >= 6).length,
    blueprints
  };
}

export function evaluateProgressionBlocker(blocker, account, settings, overlapState, now) {
  const cycleEnd = new Date(blocker.cycle_end_utc);
  const nowMs = now.getTime();
  const msLeft = Math.max(0, cycleEnd.getTime() - nowMs);

  // Gold Keys are strictly capped at 10/day and NEVER roll over — unused keys vanish at 00:00 UTC!
  const goldKeysCap = 10;
  const goldKeysToday = Math.min(goldKeysCap, Math.max(0, Number(account.dt_gold_keys_today ?? 10)));
  const silverKeysToday = Math.min(10, Math.max(0, Number(account.dt_silver_keys_today ?? 10)));

  // Count full daily 00:00 UTC resets remaining strictly before cycle_end_utc
  const nextMidnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  const fullDaysAfterToday = Math.max(0, Math.floor((cycleEnd.getTime() - nextMidnight.getTime()) / 86400000));
  const keysAfterToday = fullDaysAfterToday * goldKeysCap; // Future 10/day refills (non-stacking)
  const keysIncludingToday = keysAfterToday + goldKeysToday;

  const floorsRemaining = Math.max(0, (blocker.target_floor || 120) - (blocker.current_floor || 50) + 1);
  const daysNeeded = Math.ceil(floorsRemaining / goldKeysCap);
  const keyBuffer = keysAfterToday - floorsRemaining;
  const spareDaysIncludingToday = Math.floor((keysIncludingToday - floorsRemaining) / goldKeysCap);

  // Compute exact cutoff dates for DT Hard Rotation 1 milestones
  const cutoffs = [
    { floor: 120, reward: "Sacred Shard #2 (F120)", keysNeeded: 71 },
    { floor: 110, reward: "Sacred Shard #1 (F110)", keysNeeded: 61 },
    { floor: 100, reward: "Legendary Tome #2 (F100)", keysNeeded: 51 },
    { floor: 90,  reward: "Void Shard #2 (F90)", keysNeeded: 41 },
    { floor: 80,  reward: "Legendary Tome #1 (F80)", keysNeeded: 31 }
  ].map(m => {
    const neededDays = Math.ceil(m.keysNeeded / 10);
    const cutoffDate = new Date(cycleEnd.getTime() - neededDays * 86400000);
    const reachable = keysIncludingToday >= m.keysNeeded;
    const reachableAfterToday = keysAfterToday >= m.keysNeeded;
    return {
      ...m,
      cutoffUtc: cutoffDate.toISOString().slice(0, 10),
      reachable,
      reachableAfterToday,
      status: reachableAfterToday ? "REACHABLE" : (reachable ? "TODAY ONLY" : "LOCKED OUT")
    };
  });

  // Compute unlocked value based on realistic_reachable_floor
  const reachFloor = blocker.realistic_reachable_floor || 120;
  const milestoneVal = DT_HARD_ROT1_MILESTONES
    .filter(m => m.floor >= (blocker.current_floor || 50) && m.floor <= reachFloor)
    .reduce((acc, m) => acc + m.gemEq, 0);
  const nonBossFloors = Math.max(0, reachFloor - (blocker.current_floor || 50));
  const nonBossBonus = Math.round((nonBossFloors / 70) * 500);
  const singleCycleUnlockedGemEq = milestoneVal + nonBossBonus;
  const annualUnlockedGemEq = singleCycleUnlockedGemEq * (blocker.rotations_per_year || 4);

  // DT Normal fallback value (synced with account.dt_norm_floor)
  const dtNormFloor = account.dt_norm_floor || 0;
  const dtNormComplete = dtNormFloor >= 120 || Boolean(blocker.dt_normal_complete);
  const dtNormRemaining = dtNormComplete ? 0 : Math.max(0, 120 - dtNormFloor);
  const dtNormalFallbackGemEq = dtNormRemaining > 0 ? Math.round((dtNormRemaining / 120) * 1140) : 0;

  // Evaluate Tier 0–5 Escalation Matrix
  const ctLive = overlapState.hasActiveCT;
  const geLive = overlapState.hasActiveGE;
  const floorsCfg = settings.fusion_floors;
  const silverOk = (spendM) => (account.silver_m || 0) - spendM >= floorsCfg.silver_min_m;
  const gemsOk = (spendG) => (account.gems || 0) - spendG >= floorsCfg.gems_min;
  const canStillReachF120 = keysIncludingToday >= floorsRemaining;
  const canReachAfter3d = keysAfterToday - 30 >= floorsRemaining;

  const tiers = [
    {
      id: "TIER_0",
      name: "Tier 0: Permanent Free Gear Removal + Existing 60s + Relics/Bloodshield + Saved Presets",
      directCost: 0,
      forgonePenalty: 0,
      silverSpendM: 0,
      gemSpend: 0,
      floorGatePass: true,
      timeGatePass: true,
      verdict: "ALWAYS PASS",
      verdictClass: "pass",
      note: "0 Silver, 0 Gems, 0 Forgone Points. Execute immediately before spending anything."
    },
    {
      id: "TIER_1",
      name: "Tier 1: Natural Daily Regen Minotaur 15 (~2,050 E over 3d on existing 60)",
      directCost: 0,
      forgonePenalty: 0,
      silverSpendM: 0,
      gemSpend: 0,
      floorGatePass: true,
      timeGatePass: canReachAfter3d,
      verdict: canReachAfter3d ? "PASS" : "PASS (F120 CUTOFF CAVEAT)",
      verdictClass: canReachAfter3d ? "pass" : "warn",
      note: canReachAfter3d
        ? "Zero gem/fusion cost with time to spare."
        : "Zero gem/fusion cost, but 3 days of regen misses F120 Sacred cutoff; use for F50-100 or next rotation."
    },
    {
      id: "TIER_2",
      name: "Tier 2: Targeted Silver Roll (~5M Silver to +12/+16 key Regen/Destroy pieces)",
      directCost: Math.round(5 * GEM_EQ.GEMS_PER_MILLION_SILVER), // 492
      forgonePenalty: geLive ? 0 : Math.round(5 * GEM_EQ.GEMS_PER_MILLION_SILVER * 0.3), // 0 if live GE, else 148
      silverSpendM: 5,
      gemSpend: 0,
      floorGatePass: silverOk(5),
      timeGatePass: canStillReachF120 || reachFloor < 120,
      note: geLive
        ? "Live Gear Enhancement window removes the 148 gem-eq off-event penalty! Double-dip before close."
        : "Off-event: incurs ~148 gem-eq forgone Gear Enhancement penalty."
    },
    {
      id: "TIER_3",
      name: "Tier 3: Emergency Gem Refills for Minotaur 15 (~640 Gems instant scrolls)",
      directCost: 640,
      forgonePenalty: 0,
      silverSpendM: 0,
      gemSpend: 640,
      floorGatePass: gemsOk(640),
      timeGatePass: canStillReachF120,
      note: "Only if Tier 0/2 failed, Warmaster/RES masteries are the sole delta, and Gems remain >= 1,500."
    },
    {
      id: "TIER_4",
      name: "Tier 4: Full 6★ Build (~4,500 E Food/Lvl/Mino + 5M Silver, 0 Books)",
      directCost: 1877,
      forgonePenalty: (ctLive && geLive) ? 0 : (ctLive || geLive ? 280 : 560),
      silverSpendM: 5,
      gemSpend: 900,
      floorGatePass: silverOk(5) && gemsOk(900),
      timeGatePass: canStillReachF120,
      note: (ctLive && geLive)
        ? "Live Champion Training + Gear Enhancement eliminates 560 gem-eq forgone penalty!"
        : "Heavy off-event penalty (~560 gem-eq). Fails unless unlocking F110–120 or multi-rotation clears."
    },
    {
      id: "TIER_5",
      name: "Tier 5: Full 6★ Build + 10 Epic or 5 Legendary Skill Tomes Off-Event",
      directCost: 1877,
      forgonePenalty: 1000,
      silverSpendM: 5,
      gemSpend: 900,
      floorGatePass: silverOk(5) && gemsOk(900),
      timeGatePass: canStillReachF120,
      note: "HOLD BOOKS for Personal Rewards CvC (10k–15k pts) or CT Tournament unless 1 cooldown is the sole F110-120 blocker."
    }
  ].map(t => {
    const effectiveCost = t.directCost + t.forgonePenalty;
    const payback1Rot = effectiveCost === 0 ? Infinity : Number((singleCycleUnlockedGemEq / effectiveCost).toFixed(2));
    const paybackAnnual = effectiveCost === 0 ? Infinity : Number((annualUnlockedGemEq / effectiveCost).toFixed(2));

    let verdict = t.verdict;
    let verdictClass = t.verdictClass;
    if (!verdict) {
      if (!blocker.gates?.gate1_zero_cost_exhausted && t.id !== "TIER_0") {
        verdict = "LOCKED (FINISH TIER 0 FIRST)";
        verdictClass = "warn";
      } else if (!t.floorGatePass) {
        verdict = "FAIL (BREACHES FUSION FLOOR)";
        verdictClass = "fail";
      } else if (!t.timeGatePass) {
        verdict = "FAIL (GOLD KEY CUTOFF MISSED)";
        verdictClass = "fail";
      } else if (t.id === "TIER_5") {
        verdict = payback1Rot >= 1.5 ? "HOLD BOOKS FOR PR CvC" : "FAIL (HOLD BOOKS)";
        verdictClass = "fail";
      } else if (payback1Rot >= 1.5) {
        verdict = "PASS";
        verdictClass = "pass";
      } else if (payback1Rot >= 1.0 && paybackAnnual >= 3.0) {
        verdict = "CONDITIONAL PASS (MULTI-ROT)";
        verdictClass = "warn";
      } else {
        verdict = "FAIL (PAYBACK < 1.5x)";
        verdictClass = "fail";
      }
    }
    return {
      ...t,
      effectiveCost,
      payback1Rot,
      paybackAnnual,
      verdict,
      verdictClass
    };
  });

  // Evaluate Five Gates for selected tier
  const selected = tiers.find(t => t.id === (blocker.selected_tier || "TIER_0")) || tiers[0];
  const fiveGates = [
    {
      gate: 1,
      name: "Zero-Cost Exhaustion Gate",
      passed: selected.id === "TIER_0" || Boolean(blocker.gates?.gate1_zero_cost_exhausted),
      detail: "Free Gear Removal + Saved Presets + Bloodshield / Golden Elixir / Lifedrain + Solo check tested first."
    },
    {
      gate: 2,
      name: "Fusion Safety Floor Gate",
      passed: selected.floorGatePass,
      detail: `Post-spend Silver >= ${floorsCfg.silver_min_m}M (curr ${account.silver_m}M) & Gems >= ${floorsCfg.gems_min} (curr ${account.gems}).`
    },
    {
      gate: 3,
      name: "Recurring Unlock Gate",
      passed: Boolean(blocker.is_recurring_faucet),
      detail: "Unlocks recurring monthly/daily economic faucet (UNM CB, DT Hard rotations, Stage 20, Hydra/Chimera)."
    },
    {
      gate: 4,
      name: "Payback Ratio (NPV >= 1.5x) Gate",
      passed: selected.payback1Rot >= 1.5 || (selected.payback1Rot >= 1.0 && selected.paybackAnnual >= 3.0),
      detail: `1-Cycle Payback: ${selected.payback1Rot === Infinity ? "∞" : selected.payback1Rot + "x"} (${singleCycleUnlockedGemEq.toLocaleString()} gem-eq / ${selected.effectiveCost.toLocaleString()} eff cost).`
    },
    {
      gate: 5,
      name: "Time-Window Feasibility Gate",
      passed: selected.timeGatePass,
      detail: `Today: ${goldKeysToday}/10 Gold Keys + ${fullDaysAfterToday} future daily resets (10/day max, no rollover) = ${keysIncludingToday} max climbable floors vs ${floorsRemaining} Hard floors left.`
    }
  ];

  const allGatesPass = fiveGates.every(g => g.passed);

  return {
    msLeft,
    daysLeftText: formatDuration(msLeft),
    goldKeysCap,
    goldKeysToday,
    silverKeysToday,
    fullDaysAfterToday,
    keysAfterToday,
    keysIncludingToday,
    spareDaysIncludingToday,
    floorsRemaining,
    daysNeeded,
    keyBuffer,
    cutoffs,
    singleCycleUnlockedGemEq,
    annualUnlockedGemEq,
    dtNormRemaining,
    dtNormalFallbackGemEq,
    tiers,
    selectedTier: selected,
    fiveGates,
    allGatesPass,
    zeroKeyLeakAdvice: !dtNormComplete && dtNormRemaining > 0
      ? `Gold Keys cap at 10/day (no rollover)! Failing Hard F50 costs 0 Gold Keys — dump today's ${goldKeysToday}/10 Gold Keys into DT Normal Background Auto-Climb (${dtNormRemaining} floors left, ~${dtNormalFallbackGemEq} gem-eq).`
      : `Gold Keys cap at 10/day (no rollover) & DT Normal is 120/120 complete — unused keys vanish at 00:00 UTC! Today: ${goldKeysToday}/10 keys left + ${fullDaysAfterToday} future resets × 10/day = ${keysIncludingToday} max climbable floors vs ${floorsRemaining} Hard floors left (${spareDaysIncludingToday >= 0 ? spareDaysIncludingToday + " spare day(s)" : "behind pace"}). Note: Secret Rooms cost 0 Gold Keys!`
  };
}

export function evaluateSpeedTuneGuard(roster = [], speedLocks = [], bookQueue = [], accountWalls = []) {
  const alerts = [];
  const rows = (speedLocks || []).map(lock => {
    const ch = (roster || []).find(c => String(c.name || "").trim().toLowerCase() === String(lock.name || "").trim().toLowerCase());
    const stats = ch ? parseChampionStats(ch.notes) : { spd: null };
    const currentSpd = stats.spd;
    const expectedSpd = Number(lock.locked_spd);
    const tol = Number(lock.tolerance ?? 0);
    const drifted = currentSpd !== null && Math.abs(currentSpd - expectedSpd) > tol;
    if (drifted) {
      alerts.push({
        severity: "fail",
        title: `SPEED-TUNE / CORE DRIFT: ${lock.name} (SPD ${expectedSpd} → ${currentSpd})`,
        detail: `${lock.team} lock broken (${currentSpd - expectedSpd > 0 ? "+" : ""}${currentSpd - expectedSpd} SPD). Restore your saved gear preset — or click "Lock New" in Roster if this upgrade was intentional.`
      });
    }
    return {
      ...lock,
      currentSpd,
      delta: currentSpd !== null ? currentSpd - expectedSpd : null,
      drifted
    };
  });

  // Pending UNM/Iron Twins Block Damage book gate — unified with live A3 cooldown readiness (same truth as UNM Template!)
  const demythaBk = (bookQueue || []).find(b => /demytha/i.test(b.champion || ""));
  const warcasterBk = (bookQueue || []).find(b => /warcaster/i.test(b.champion || ""));
  const demythaLive = (roster || []).find(c => /demytha/i.test(c.name || ""));
  const warcasterLive = (roster || []).find(c => /warcaster/i.test(c.name || ""));
  const isChampA3Ready = (live, bk) => {
    if (live && Number(live.books_total || 0) > 0) {
      if (live.a3_cd_left !== undefined && live.a3_cd_left !== null) return Number(live.a3_cd_left) === 0;
      return Number(live.cooldown_books_left || 0) === 0;
    }
    return Boolean(bk?.done);
  };
  const demythaReady = isChampA3Ready(demythaLive, demythaBk);
  const warcasterReady = isChampA3Ready(warcasterLive, warcasterBk);
  const hasBlockDamageQueue = Boolean(demythaBk || warcasterBk || (demythaLive && warcasterLive));
  const pendingBlockDamageBooks = Boolean(hasBlockDamageQueue && (!demythaReady || !warcasterReady));
  const blockDamageGateNote = !hasBlockDamageQueue
    ? null
    : (pendingBlockDamageBooks
        ? `HOLD Demytha/Warcaster UNM & Iron Twins speed re-gear until cooldown books land (${demythaReady ? "Demytha CD Ready ✓" : "Demytha A3 pending"} • ${warcasterReady ? "Warcaster CD Ready ✓" : "Warcaster A3 pending"}).`
        : "Demytha & Warcaster cooldown books complete (CD Ready ✓) — ready to lock UNM 1-key & Iron Twins 13–15 Block Damage speeds!");

  // Borgoth Hard F50 shield-outrun speed gap detector
  const borgothWall = (accountWalls || []).find(w => /borgoth/i.test(w.name || ""));
  const borgothSpeedGap = Boolean(borgothWall && borgothWall.status !== "SOLVED");
  const borgothSpeedGapNote = borgothSpeedGap
    ? "Borgoth Shield-Outrun Gap: Miscreated Monster (214 SPD) & faster DPS (Deacon 247, Thor 211, Fayne 210) outrun Demytha (138 SPD) shield extension → Provoke counterattacks."
    : null;

  return {
    rows,
    alerts,
    hasDrift: alerts.length > 0,
    pendingBlockDamageBooks,
    blockDamageGateNote,
    borgothSpeedGap,
    borgothSpeedGapNote
  };
}

export function evaluateRoadmapReadiness(account, roster = [], bookQueue = [], missionHolds = []) {
  const fiveStarFood = Number(account.food_5_ready || 0);
  const fiveStarChickens = Number(account.chickens_5 || 0);
  const fiveStarTotal = fiveStarFood + fiveStarChickens;
  const fourStarFood = Number(account.food_4_max || 0);
  const fourStarChickens = Number(account.chickens_4 || 0);
  const fourStarTotal = fourStarFood + fourStarChickens;
  const readyForSixStar = fiveStarTotal >= 5;

  const epicTomes = Number(account.books_epic || 0);
  const legTomes = Number(account.books_leg || 0);
  const nextEpicBook = (bookQueue || []).find(b => b.tier === "Epic" && !b.done) || null;
  const nextLegBook = (bookQueue || []).find(b => b.tier === "Legendary" && !b.done) || null;

  const demytha = (roster || []).find(c => /demytha/i.test(c.name || ""));
  const demythaAscension = demytha?.ascension ?? null;

  return {
    fiveStarFood,
    fiveStarChickens,
    fiveStarTotal,
    fiveStarTarget: 5,
    fiveStarPct: Math.min(100, Math.round((fiveStarTotal / 5) * 100)),
    fourStarFood,
    fourStarChickens,
    fourStarTotal,
    readyForSixStar,
    epicTomes,
    legTomes,
    nextEpicBook,
    nextLegBook,
    canBookNextEpic: Boolean(nextEpicBook && epicTomes >= 1),
    canBookNextLeg: Boolean(nextLegBook && legTomes >= 1),
    demythaAscension,
    activeMissionHolds: (missionHolds || []).filter(m => m.active)
  };
}

export function evaluateDungeonEfficiencyMode(operatingMode, readiness, account, settings) {
  const configured = settings?.dungeon_efficiency_mode || "auto";
  const silverM = Number(account.silver_m || 0);
  let preferStage20 = true;
  let activeLabel = "Normal Stage 20 (Peak PPE)";
  let reason = "Normal Stage 20 yields ~1.113 DT PPE & ~0.76 GH PPE (+11% more event points/energy than Dragon Hard 3 / FK 21).";

  if (configured === "stage20") {
    preferStage20 = true;
    activeLabel = "FORCED: Normal Stage 20 (Peak PPE)";
    reason = "Manual override active — strictly farming Normal Stage 20 for maximum Dungeon Tourney & Gear Hunters PPE.";
  } else if (configured === "hard") {
    preferStage20 = false;
    activeLabel = "FORCED: Hard Dungeons (Mythical Hunt)";
    reason = "Manual override active — farming Hard Dungeons (~0.68 GH PPE) to hunt Mythical/6★ gear at slightly lower event PPE.";
  } else {
    // Auto mode: prefer Normal 20 whenever Rebuild Mode, Fusion Execution, or Silver < 25M is active
    const tightEconomy = Boolean(readiness?.hoardLock || operatingMode === "FUSION_EXECUTION" || silverM < 25);
    preferStage20 = tightEconomy;
    activeLabel = tightEconomy
      ? "AUTO → Normal Stage 20 (Rebuild / Fusion PPE)"
      : "AUTO → Hard Dungeons OK (Economy Healthy)";
    reason = tightEconomy
      ? "Auto-selected Normal Stage 20 (~0.76 GH PPE vs ~0.68 Hard) because Rebuild Mode / tight Silver or Fusion Execution is active."
      : "All F2P floors are comfortable off-season — Hard Dungeons are safe for Mythical gear progression.";
  }

  return { configured, preferStage20, activeLabel, reason };
}

export function evaluateSilverForecast(account, settings) {
  const currentM = Number(account.silver_m || 0);
  const floorM = Number(settings?.fusion_floors?.silver_min_m || 25);
  const comfortM = Number(settings?.fusion_floors?.silver_comfort_m || 45);
  const backlogPieces = Math.max(0, Number(account.gear_backlog_12_15 || 0));
  const backlogPts = backlogPieces * 135; // Avg ~135 GE pts taking a 5*/6* +12..+15 piece to +16
  const backlogSilverSavedM = Number((Math.min(backlogPieces, 35) * 0.16).toFixed(1));
  const netCostPerGeM = Number(Math.max(8, 12 - Math.min(4, backlogSilverSavedM)).toFixed(1)); // ~10-12M net w/ +4/+8 cleanse & +12/+15 backlog (~20M raw)
  const fusionCraftFeeM = 2.2;

  // Traditional Fusion Potion Gate check (4 fusion Epics + 1 Legendary + 2.2M crafting fee)
  const potionsEntered = Boolean(account.potions_synced_live || account.manual_bank_verified?.potions);
  const missingKeeps = [];
  for (const [keep, target] of Object.entries(POTION_TARGETS)) {
    const have = account.potions?.[keep] || { lesser: 0, greater: 0, superior: 0 };
    if (have.lesser < target.lesser || have.greater < target.greater || have.superior < target.superior) {
      missingKeeps.push(keep.charAt(0).toUpperCase() + keep.slice(1));
    }
  }
  const potionsFusionReady = potionsEntered && missingKeeps.length === 0;

  const scenarios = [1, 2, 3].map(geCount => {
    const costM = geCount === 3 ? Number((geCount * netCostPerGeM + fusionCraftFeeM).toFixed(1)) : Number((geCount * netCostPerGeM).toFixed(1));
    const postSilverM = Number((currentM - costM).toFixed(2));
    const deficitToFloorM = Number(Math.max(0, floorM - currentM).toFixed(2));
    const deficitToCoverM = Number(Math.max(0, costM - currentM).toFixed(2));
    const spider20Energy = Math.ceil(deficitToCoverM * GEM_EQ.ENERGY_PER_MILLION_SILVER);
    const spider20Runs = Math.ceil(spider20Energy / 16);
    return {
      geCount,
      label: geCount === 1
        ? `1× Standalone GE (~${netCostPerGeM}M net w/ +8/+12 cleanse)`
        : geCount === 2
          ? "2× Mid-Fusion GE Events"
          : "Full Fusion (3× GE + 2.2M Craft Fee)",
      costM,
      postSilverM,
      canAffordNow: currentM >= costM,
      staysAboveFloor: postSilverM >= floorM,
      deficitToCoverM,
      deficitToFloorM,
      spider20Energy,
      spider20Runs
    };
  });
  const toFloorM = Number(Math.max(0, floorM - currentM).toFixed(2));
  const spider20ToFloorEnergy = Math.ceil(toFloorM * GEM_EQ.ENERGY_PER_MILLION_SILVER);
  const spider20ToFloorRuns = Math.ceil(spider20ToFloorEnergy / 16);
  const brews = Number(account.brews_total || 0);
  // Optimal CT brew efficiency: ~18-24 pts per brew on 3★-5★ food (1-2 / 3-4 / 5-6 brews)
  const brewCtPtsMin = Math.round(brews * 18);
  const brewCtPtsMax = Math.round(brews * 24);
  return {
    currentM,
    floorM,
    comfortM,
    toFloorM,
    spider20ToFloorEnergy,
    spider20ToFloorRuns,
    brews,
    brewCtPtsMin,
    brewCtPtsMax,
    backlogPieces,
    backlogSyncedLive: Boolean(account.gear_backlog_synced_live),
    backlogPts,
    backlogSilverSavedM,
    netCostPerGeM,
    fusionCraftFeeM,
    potionsEntered,
    potionsFusionReady,
    missingKeeps,
    verdict: currentM >= comfortM ? "COMFORTABLE" : currentM >= floorM ? "FUSION SAFE" : "HOLD ROLLS — REBUILD SILVER",
    verdictClass: currentM >= comfortM ? "pass" : currentM >= floorM ? "info" : "fail",
    scenarios
  };
}

export function evaluateMercyPullPlanner(account, utc, readiness) {
  const twoX = utc?.twoX || {};
  const next2xType = twoX.shardType || "";
  const next2xCountdown = twoX.countdownText || "";
  const plans = [
    {
      shard: "Sacred",
      owned: Number(account.shards_sacred || 0),
      mercy: Number(account.mercy_sac_leg || 0),
      trigger: 12,
      nearAt: 12,
      srPts: Number(account.shards_sacred || 0) * 500,
      isNext2x: next2xType === "Sacred",
      rule: "Primary Fusion Summon Rush currency (500 pts). Hold at 12+ mercy for 1+1 Extra Legendary."
    },
    {
      shard: "Void",
      owned: Number(account.shards_void || 0),
      mercy: Number(account.mercy_void_leg || 0),
      trigger: 200,
      nearAt: 170,
      srPts: Number(account.shards_void || 0) * 120,
      isNext2x: next2xType === "Void",
      rule: "Never pull on 1×. Save for 2× Void or Fusion Champ Chase (109 EV/shard on 2×)."
    },
    {
      shard: "Ancient",
      owned: Number(account.shards_ancient || 0),
      mercy: Number(account.mercy_anc_leg || 0),
      trigger: 200,
      nearAt: 170,
      srPts: Number(account.shards_ancient || 0) * 20,
      isNext2x: next2xType === "Ancient",
      rule: "Hold for 2× Ancient / Champ Chase; if mercy >= 170, strictly hold for 1+1 Extra Legendary."
    },
    {
      shard: "Primal",
      owned: Number(account.shards_primal || 0),
      mercy: Number(account.mercy_pri_myth || 0),
      trigger: 200,
      nearAt: 170,
      srPts: Number(account.shards_primal || 0) * 200,
      isNext2x: false,
      rule: "Strictly hold for 2× Mythical Primal weekends (never pull on 1× or Lego-only 2×)."
    }
  ].map(p => {
    const pullsToMercy = Math.max(0, p.trigger - p.mercy);
    let action = "HOARD (REBUILD MODE)";
    let badgeClass = "warn";
    // Late-2026 Exact Finite-Bankroll 1+1 Extra Legendary Switchover Gates
    const ancient1Plus1Ready = p.shard === "Ancient" && p.mercy >= 160 && p.owned >= 60 && (p.mercy + p.owned >= 210);
    const sacredSurplus = Math.max(0, p.owned - 7);
    const sacred1Plus1Ready = p.shard === "Sacred" && p.mercy >= 10 && sacredSurplus >= 10;

    if (ancient1Plus1Ready) {
      action = "1+1 EXTRA LEGO READY! (100% hit • 4.93% Lego/shard — halt on 1st Lego!)";
      badgeClass = "pass";
    } else if (sacred1Plus1Ready) {
      action = `1+1 EXTRA LEGO READY! (${sacredSurplus} surplus above 7-Sacred floor — halt on 1st Lego!)`;
      badgeClass = "pass";
    } else if (p.mercy >= p.nearAt) {
      action = p.shard === "Void" ? "NEAR MERCY — HOLD FOR 2× / S-TIER VOID" : "NEAR MERCY — HOLD FOR 1+1 EXTRA LEGO!";
      badgeClass = "gold";
    } else if (p.shard === "Primal") {
      action = "HOLD FOR 2× MYTHICAL ONLY (Skip Epic/Leg-only 2× baits)";
      badgeClass = "void";
    } else if (p.shard === "Sacred") {
      action = p.owned < SACRED_FUSION_FLOOR ? `HOARD TO ${SACRED_FUSION_FLOOR}+ (${Math.max(0, SACRED_FUSION_FLOOR - p.owned)} needed for 3,500 SR Fusion floor)` : "READY FOR FUSION SUMMON RUSH (500 pts/shard)";
      badgeClass = p.owned >= SACRED_FUSION_FLOOR ? "pass" : "warn";
    } else if (!readiness.hoardLock && p.isNext2x && p.owned >= 10) {
      action = `2× ${p.shard.toUpperCase()} UPCOMING (${next2xCountdown || "soon"})`;
      badgeClass = "pass";
    } else {
      action = `HOLD FOR 2× ${p.shard.toUpperCase()} / FUSION CHASE`;
      badgeClass = "muted";
    }
    return { ...p, pullsToMercy, action, badgeClass };
  });

  return {
    nextTwoXLabel: next2xType ? `Next 2×: ${next2xType} (${next2xCountdown || ""})` : "Check 2× Calendar",
    plans
  };
}

export function evaluateAccountJourney(account, roster = [], utc = {}, readiness = {}, accountStage = {}, settings = {}) {
  const manualDay = Number(settings?.account_day || 0);
  const level = Number(account?.account_level || 1);
  const sixStars = (roster || []).filter(c => Number(c.rank || 0) >= 6).length;
  const masteriedSix = (roster || []).filter(c => Number(c.rank || 0) >= 6 && c.masteries_done).length;
  const stage20 = account?.stage20_dungeons || {};
  const profDng = account?.progression_profile?.dungeons || {};
  const dngKeys = ["dragon", "spider", "fire_knight", "ice_golem"];
  const stage20Known = dngKeys.some(k => stage20[k] === true) || Boolean(account?.stage20_configured) || dngKeys.some(k => Boolean(String(profDng[k] || "").trim()));
  const stage20Count = dngKeys.filter(k => Boolean(stage20[k]) || /(?:^|[^\d])(?:2[0-9]|hard)/i.test(String(profDng[k] || ""))).length;

  // Estimate day if user hasn't entered their exact Login Day #
  const estimatedDay = manualDay > 0
    ? manualDay
    : (accountStage.id === "starter" ? Math.max(1, Math.min(10, Math.round(level / 3)))
      : accountStage.id === "early" ? Math.max(12, Math.min(30, 10 + sixStars * 4))
      : accountStage.id === "mid" ? Math.max(35, Math.min(60, 30 + sixStars * 3))
      : 75);

  // Auto-checked live milestone tracker from Day 1 to Day 90
  const milestones = [
    { id: "m-first-6", day: "Day 5–10", label: "First 6★ Campaign Farmer (Brutal 12-3)", done: sixStars >= 1, progress: `${sixStars}/1 6★` },
    { id: "m-starter-mast", day: "Day 7–14", label: "First Champion Full Masteries (800 Gems)", done: masteriedSix >= 1, progress: `${masteriedSix}/1 masteried` },
    { id: "m-core-5", day: "Day 25–45", label: "Core 5-Man 6★ Team (Mino 15 Unlocked)", done: sixStars >= 5, progress: `${Math.min(5, sixStars)}/5 6★` },
    { id: "m-lvl-60", day: "Day 45–60", label: "Account Level 60 (Max 130 Energy Cap)", done: level >= 60, progress: `Lvl ${level}/60` },
    { id: "m-stage-20", day: "Day 45–75", label: "All 4 Stage 20 Normal Dungeons on Auto", done: stage20Known && stage20Count >= 4, unknown: !stage20Known, progress: stage20Known ? `${stage20Count}/4 dungeons` : "Unknown (Not Set)" },
    { id: "m-fusion-ready", day: "Day 60–90", label: "First F2P Fusion Readiness Floors Met", done: Boolean(readiness?.allFloorsPass), progress: readiness?.allFloorsPass ? "READY!" : `${(readiness?.checks || []).filter(c => c.passed).length}/${(readiness?.checks || []).length} floors` }
  ];
  const nextMilestone = milestones.find(m => !m.done) || milestones[milestones.length - 1];

  // Next Login Champion milestone based on Day #
  const loginRewards = [
    { day: 7, name: "Day 7 Free 4★/5★ Lifesteal Gear Set", tip: "Put straight onto your Starter for Brutal 12-3 & Clan Boss!" },
    { day: 30, name: "Day 30 High Khatun (Free Speed Lead)", tip: "Instant Arena & Dungeon Speed Aura + Turn Meter boost." },
    { day: 60, name: "Day 60 Yaga the Insatiable", tip: "Skip investing books/6★ — Kael or Frozen Banshee is much stronger!" },
    { day: 90, name: "Day 90 Dark Elhain (Ice Golem / Freeze Counter)", tip: "Strong niche counter for Ice Golem & Tormin/freeze waves." },
    { day: 180, name: "Day 180 Scyl of the Drakes (Account-Changing Reviver!)", tip: "S-tier Legendary reviver/stunner — carry for Doom Tower & Dungeons." }
  ];
  const nextLoginReward = loginRewards.find(r => r.day > estimatedDay) || null;

  // Stage-aware upcoming Event Cadence forecast (what to look forward to + exact action!)
  const isEarlyPullStage = accountStage.isStarter || accountStage.isEarly;
  const twoX = utc?.twoX || {};
  const cvc = utc?.cvc || {};
  const upcomingCadence = [
    {
      label: `${twoX.isActive ? "LIVE NOW: " : "Next "}2× ${twoX.shardType || "Shard"} Summon Weekend`,
      when: twoX.countdownText || "Every 2nd Friday",
      badge: isEarlyPullStage ? "PULL ON 2×" : (readiness?.hoardLock ? "HOLD FOR FUSION" : "EVALUATE"),
      badgeClass: isEarlyPullStage ? "pass" : (readiness?.hoardLock ? "warn" : "info"),
      advice: isEarlyPullStage
        ? `Early-game rule (Days 1–45): Save all ${twoX.shardType || ""} shards until this 2× goes live, then pull to build your core Epic/Legendary roster!`
        : (readiness?.hoardLock
            ? "Hoard-Lock active: hold shards for your next committed Fusion Summon Rush / Champ Chase unless sitting above floors."
            : "Floors healthy — safe to pull if overlapping Champ Chase or hunting key roster upgrades.")
    },
    {
      label: `${cvc.isActive ? "LIVE NOW: " : "Next "}CvC (${cvc.isPr ? "Personal Rewards!" : "Standard"})`,
      when: cvc.countdownText || "Bi-weekly Tuesday",
      badge: cvc.isPr ? (cvc.isActive ? "LIVE PR CvC — CHECK WIN%" : "HOLD BOOKS & FORGE!") : "LOW-SPEND CvC",
      badgeClass: cvc.isPr ? (cvc.isActive ? "pass" : "gold") : "muted",
      advice: cvc.isPr
        ? (cvc.isActive
            ? "PR CvC IS LIVE RIGHT NOW — verify your clan's win probability is ≥70% before spending Skill Books (3k Leg / 1k Epic), Forge crafts, Great Hall & Mino finishes! (Zero shard pulls.)"
            : "Personal Rewards CvC gives huge bonus Energy, Shards & Bloodshield rings — hold Skill Books, Forge crafts, Great Hall & Mino finish until PR CvC opens!")
        : "Standard CvC (no personal rewards) — hit clan minimum with natural daily play only; save big Book & Forge dumps for Personal Rewards CvC in 2 weeks."
    },
    ...(nextLoginReward ? [{
      label: `Upcoming Login Milestone: ${nextLoginReward.name}`,
      when: `In ~${Math.max(1, nextLoginReward.day - estimatedDay)} days (Day ${nextLoginReward.day})`,
      badge: "FREE REWARD",
      badgeClass: "void",
      advice: nextLoginReward.tip
    }] : []),
    {
      label: "Monthly F2P Fusion Window",
      when: "1 major fusion / month (~14–16 days)",
      badge: isEarlyPullStage ? "SKIP FOR NOW" : (readiness?.allFloorsPass ? "READY TO GO!" : "HOARD & PREP"),
      badgeClass: isEarlyPullStage ? "muted" : (readiness?.allFloorsPass ? "pass" : "warn"),
      advice: isEarlyPullStage
        ? "Skip full fusions until Days 60–90 (Stage 20 Dungeons + 25M Silver + 6+ Sacreds). Just grab easy freebie milestones naturally!"
        : (readiness?.allFloorsPass
            ? "All F2P fusion floors passed! Watch the next monthly fusion champion kit before committing Day 1."
            : `Keep rebuilding before committing (${(readiness?.failedChecks || []).map(f => f.label).slice(0, 3).join(", ") || "check Fusion Audit"}).`)
    }
  ];

  const hasHardDungeon = dngKeys.some(k => /hard/i.test(String(profDng[k] || "")));
  const phase1Done = sixStars >= 1 && masteriedSix >= 1;
  const phase2Done = phase1Done && sixStars >= 5 && level >= 45;
  const phase3Done = phase2Done && ((stage20Known && stage20Count >= 4) || hasHardDungeon) && (level >= 60 || sixStars >= 10);
  const phase4Done = phase3Done && Boolean(readiness?.allFloorsPass);

  const enrichedPhases = DAY_1_TO_90_PHASES.map(ph => {
    let completed = false;
    let completionNote = "";
    if (ph.id === "phase-1") {
      completed = phase1Done;
      completionNote = completed ? `Auto-verified: ${sixStars}× 6★ built & ${masteriedSix} mastered` : `${sixStars}/1 6★ • ${masteriedSix}/1 mastered`;
    } else if (ph.id === "phase-2") {
      completed = phase2Done;
      completionNote = completed ? `Auto-verified: ${sixStars}× 6★ core & Lvl ${level}` : `${Math.min(5, sixStars)}/5 6★ • Lvl ${level}/45`;
    } else if (ph.id === "phase-3") {
      completed = phase3Done;
      completionNote = completed
        ? `Auto-verified: ${hasHardDungeon ? "Hard Dungeons unlocked" : `${stage20Count}/4 Stage 20`} • ${sixStars}× 6★`
        : `${stage20Known ? `${stage20Count}/4 Stage 20` : "Dungeons syncing"} • Lvl ${level}/60`;
    } else if (ph.id === "phase-4") {
      completed = phase4Done;
      completionNote = completed ? "Auto-verified: All Fusion Readiness floors passed ✓" : `${(readiness?.checks || []).filter(c => c.passed).length}/${(readiness?.checks || []).length} Fusion floors met`;
    }
    return { ...ph, completed, completionNote };
  });

  const activePhase = enrichedPhases.find(p => !p.completed) || enrichedPhases[enrichedPhases.length - 1];

  return {
    manualDay,
    estimatedDay,
    dayIsEstimated: manualDay <= 0,
    activePhase,
    phases: enrichedPhases,
    phasesCompleted: enrichedPhases.filter(p => p.completed).length,
    cadenceGuide: TYPICAL_EVENT_CADENCE,
    unlockRoadmap: MODE_UNLOCK_ROADMAP,
    benchmarks: DAY_1_TO_90_BENCHMARKS,
    majorWalls: THREE_MAJOR_EARLY_WALLS,
    milestones,
    milestonesDone: milestones.filter(m => m.done).length,
    nextMilestone,
    nextLoginReward,
    upcomingCadence
  };
}

export function evaluateMasterGatesAndBestTeams(db, account, accountStage, liveDynamics) {
  const roster = Array.isArray(db.roster_champions) ? db.roster_champions : [];
  const candidates = Array.isArray(db.build_candidates) ? db.build_candidates : [];

  // Build unified full-box index (Built 6*s + Vault/Unbuilt Candidates), preferring roster record on collision
  const fullBoxMap = new Map();
  for (const c of [...roster, ...candidates]) {
    if (!c || !c.name) continue;
    const key = String(c.champ_id || `${c.name}_${c.rank || 0}_${c.level || 0}`);
    const existing = fullBoxMap.get(key);
    if (!existing || (Number(c.rank || 0) > Number(existing.rank || 0))) {
      fullBoxMap.set(key, c);
    }
  }
  const fullBox = [...fullBoxMap.values()];
  const builtSix = fullBox.filter(c => Number(c.rank || 0) >= 6);
  const unbuilt = fullBox.filter(c => Number(c.rank || 0) < 6);

  const normName = (n) => String(n || "").trim().toLowerCase();
  const hasChampionByName = (pattern) => fullBox.some(c => normName(c.name).includes(pattern));
  const getTags = (c) => new Set([...(c.kit_tags || []), ...(c.role_tags || [])]);
  const getEquippedCount = (c) => Number(c.equipped_gear_count || 0);

  const ownsMithrala = hasChampionByName("mithrala");
  const ownsEmbrys = hasChampionByName("embrys");
  const ownsWixwell = hasChampionByName("wixwell");

  const cb = liveDynamics?.clanBoss || {};
  const unmBest = Number(cb.unm?.best_1key_m || 0);
  const unmDmgToday = Number(cb.unm?.damage_m || 0);
  const nmBest = Number(cb.nm?.best_1key_m || 0);
  const cbText = String(account.progression_profile?.cb_keys_per_day || account.cb_tier || "").toLowerCase();
  const hasUnm2Key = Boolean(cb.unmLocked || unmBest >= 35.15 || unmDmgToday >= 70.273 || /unm/.test(cbText));
  const hasUnm1Key = Boolean(unmBest >= 70.273 || /1[- ]?key\s+unm/.test(cbText));
  const hasNm1Key = Boolean(cb.nmLocked || nmBest >= 39.166 || /1[- ]?key\s+nm|nm\s+1[- ]?key/.test(cbText));
  const dragon20Done = Boolean(account.stage20_dungeons?.dragon || /20|hard/i.test(String(account.progression_profile?.dungeons?.dragon || "")));

  const hydraList = Array.isArray(cb.hydra) ? cb.hydra : [];
  const hydraHardBest = Number((hydraList.find(h => /hard/i.test(h.difficulty || "")) || {}).best_1key_m || 0);
  const hydraBrutalBest = Number((hydraList.find(h => /brutal/i.test(h.difficulty || "")) || {}).best_1key_m || 0);
  const hydraHardCleared = Boolean(hydraHardBest >= 20.4 || /hard|brutal|nm/i.test(String(account.progression_profile?.hydra_status || "")));

  const chimeraList = Array.isArray(cb.chimera) ? cb.chimera : [];
  const chimeraHardObj = chimeraList.find(c => /hard/i.test(c.difficulty || "")) || null;
  const chimeraBrutalObj = chimeraList.find(c => /brutal/i.test(c.difficulty || "")) || null;
  const chimeraUnmObj = chimeraList.find(c => /ultra|unm/i.test(c.difficulty || "")) || null;
  const chimeraHardCleared = Boolean(
    chimeraHardObj?.top_chest_unlocked
    || Number(chimeraHardObj?.damage_m || 0) >= 20.5
    || Number(chimeraHardObj?.best_1key_m || 0) >= 20.5
    || /hard|brutal|nm|unm/i.test(String(account.progression_profile?.chimera_status || ""))
  );
  const chimeraBrutalBest = Math.max(Number(chimeraBrutalObj?.damage_m || 0), Number(chimeraBrutalObj?.best_1key_m || 0));
  const chimeraUnmBest = Math.max(Number(chimeraUnmObj?.damage_m || 0), Number(chimeraUnmObj?.best_1key_m || 0));
  const chimeraBrutalCleared = Boolean(
    chimeraBrutalObj?.top_chest_unlocked
    || chimeraBrutalBest >= 36.0
    || /brutal|nm|unm/i.test(String(account.progression_profile?.chimera_status || ""))
  );

  const gate1Done = builtSix.length >= 5 && (dragon20Done || hasUnm2Key || builtSix.length >= 10);
  const gate2Done = hasUnm2Key && hasNm1Key;
  const gate3Done = ownsMithrala && (ownsEmbrys || chimeraBrutalCleared);
  const gate4Done = hydraHardCleared && (hydraBrutalBest >= 29.4);
  const gate5Done = ownsEmbrys && chimeraUnmBest >= 112.5;

  // -------------------------------------------------------------------------
  // 1. 5-GATE MASTER ROSTER-EVALUATION WATERFALL (strictly 1 ACTIVE bottleneck!)
  // -------------------------------------------------------------------------
  const rawGates = [
    {
      gate: 1,
      title: "Gate 1: Campaign 12-3 & Dragon 20 Core (5× 6★)",
      done: gate1Done,
      doneLabel: "COMPLETE ✓",
      summary: `${builtSix.length}× 6★ built (${builtSix.filter(c => c.masteries_done).length} masteried) • ${dragon20Done ? "Dragon 20 Cleared ✓" : (gate1Done ? "Core 5+ Established ✓" : "Build Core 5 + Dragon 20")}`,
      goal: "Build 6★ Campaign Farmer + Core 5 (Dec ATK, AoE Dec DEF, Burn/Poison, Ally Protect/Shield, Revive/Speed) to farm Dragon 20."
    },
    {
      gate: 2,
      title: "Gate 2: Daily 2× UNM Transcendent + 2× NM Ultimate",
      done: gate2Done,
      doneLabel: hasUnm1Key ? "1-KEY MASTERED ✓" : "2-KEY LOCKED ✓",
      summary: hasUnm1Key
        ? `UNM 1-Key Mastered (PB ${unmBest ? unmBest + "M" : "70.3M+"}) • 100% Sacred/Leggo Tome faucet active!`
        : hasUnm2Key
          ? `UNM 2-Key + NM 1-Key locked (${unmBest ? `PB ${unmBest}M` : "active"}) — 100% of Sacreds & Leggo Tomes captured!`
          : "Highest F2P priority: unlock daily 2× UNM (~11.86 Sacreds & ~10.16 Leggo Tomes/mo).",
      goal: "Lock 2-key UNM (70.273M) + 1-key NM (39.166M). Use Free Gear Removal for ONE-TIME full-auto 70.273M+ run to unlock UNM Quick Battle."
    },
    {
      gate: 3,
      title: "Gate 3: Mithrala, Embrys (Chimera Brutal 36M) & Abyss Talents",
      done: gate3Done,
      doneLabel: "COMPLETE ✓",
      summary: `Mithrala: ${ownsMithrala ? "Owned ✓" : "Farming Hydra"} • Embrys: ${ownsEmbrys ? "Owned ✓" : (chimeraBrutalCleared ? "Brutal 36M+ Active ✓" : "Push Chimera Brutal 36.0M")} • Abyss 3k/wk`,
      goal: "Pre-Mithrala: spread Hydra keys for 4–6 doubled chests/wk. Chimera: rush 2× Brutal Master Chest (36.0M+) for guaranteed Embrys frags. Spend all 3 weekly Abyss keys for Bitter Eyes."
    },
    {
      gate: 4,
      title: "Gate 4: Hydra 35M Clash Floor & 3-Key Graduation Cascade",
      done: gate4Done,
      doneLabel: "COMPLETE ✓",
      summary: `Hydra Team 1 Target: 1-Key Hard (20.4M × 2× = 40.8M Clash${hydraHardCleared ? " ✓" : ""}) → Brutal (29.4M) → NM (36.6M)`,
      goal: "Funnel your 6 best Hydra champs into Team 1 first (never spread thin!) to clear 35M Clash floor + unlock Hard Quick Battle, then cascade displaced champs down to Teams 2 & 3."
    },
    {
      gate: 5,
      title: "Gate 5: Endgame Double-UNM Chimera Trials & Pure Mythical Relics",
      done: gate5Done,
      doneLabel: "ENDGAME ACTIVE ✓",
      summary: ownsEmbrys ? "Embrys owned — pivot BOTH weekly keys to UNM Trials for Mythical Ocular Masses + Basalt!" : "Unlocks after Embrys + Chimera UNM (305 SPD / 475 ACC / 550 RES).",
      goal: "Run BOTH keys on UNM targeting only Trial chains with Mythical Ocular Masses & 3★/4★ Basalt (skip lethal Savage Evolution filler trials); craft PURE 4-slot Mythical materials (Patch 11.90 mercy)."
    }
  ];
  let assignedActive = false;
  const gates = rawGates.map(g => {
    let status = "UPCOMING";
    if (g.done) {
      status = g.doneLabel;
    } else if (!assignedActive) {
      status = "ACTIVE FOCUS";
      assignedActive = true;
    }
    return { ...g, status };
  });
  const activeGate = gates.find(g => !g.done) || gates[gates.length - 1];

  // Track Milestone / Team Unlock bonuses to feed straight back into evaluateChampionBuildPriorities!
  const champUnlockMap = new Map();
  const addUnlock = (name, mode, label, bonusPts) => {
    const k = normName(name);
    if (!k) return;
    const list = champUnlockMap.get(k) || [];
    if (!list.some(x => x.mode === mode && x.label === label)) {
      list.push({ mode, label, bonusPts });
      champUnlockMap.set(k, list);
    }
  };

  // -------------------------------------------------------------------------
  // 2. UNM DEMON LORD BEST TEAM COMPOSER (Scans all 9 proven templates!)
  // -------------------------------------------------------------------------
  const findBestMatches = (names, kitFallback = [], minCount = 1, usedIds = new Set()) => {
    const matches = fullBox.filter(c => {
      const idKey = String(c.champ_id || c.name);
      if (usedIds.has(idKey)) return false;
      const cn = normName(c.name);
      if (names.some(nm => cn === nm || cn.includes(nm))) return true;
      if (kitFallback.length > 0) {
        const tg = getTags(c);
        return kitFallback.some(k => tg.has(k));
      }
      return false;
    }).sort((a, b) => {
      // Exact name match preferred over kit fallback, then 6*, then books done, then geared!
      const aExact = names.some(nm => normName(a.name) === nm || normName(a.name).includes(nm)) ? 1 : 0;
      const bExact = names.some(nm => normName(b.name) === nm || normName(b.name).includes(nm)) ? 1 : 0;
      if (bExact !== aExact) return bExact - aExact;
      if ((b.rank || 0) !== (a.rank || 0)) return (b.rank || 0) - (a.rank || 0);
      const aCd = Number(a.cooldown_books_left || 0);
      const bCd = Number(b.cooldown_books_left || 0);
      if (aCd !== bCd) return aCd - bCd;
      return getEquippedCount(b) - getEquippedCount(a);
    });
    const picked = matches.slice(0, minCount);
    for (const p of picked) usedIds.add(String(p.champ_id || p.name));
    return picked;
  };

  const cbDpsScore = (c) => {
    const cn = normName(c.name);
    const tg = getTags(c);
    let s = (Number(c.rank || 0) >= 6 ? 35 : Number(c.rank || 0) * 4);
    if (c.masteries_done) s += 10;
    s += Math.min(9, getEquippedCount(c));
    if (["geomancer", "fayne", "fahrakin the fat", "ninja", "anax", "turvold", "dracomorph", "jintoro", "gnut", "whisper", "thor faehammer", "kael", "frozen banshee", "venomage", "pelops the victor", "mavara the web diviner", "dorothy gale"].some(x => cn.includes(x))) s += 26;
    if (tg.has("poison") || tg.has("hp_burn") || tg.has("aoe_hp_burn")) s += 12;
    if (tg.has("dec_def") || tg.has("aoe_dec_def") || tg.has("weaken")) s += 10;
    if (tg.has("ally_attack")) s += 12;
    if (tg.has("cleanse") || tg.has("block_debuffs")) s += 8;
    if (Number(c.awakening || 0) >= 1) s += Math.min(6, Number(c.awakening) * 2);
    return s;
  };

  const templateMatches = UNM_TEMPLATES.map(tpl => {
    const usedIds = new Set();
    let reqTotal = 0;
    let reqOwned = 0;
    let unbuiltEnablers = 0;
    let unbookedEnablers = 0;
    const slotResults = [];
    const missingRoles = [];

    for (const req of tpl.requiredSlots) {
      reqTotal += req.minCount;
      const picked = findBestMatches(req.names, req.kitFallback || [], req.minCount, usedIds);
      reqOwned += picked.length;
      if (picked.length < req.minCount) {
        missingRoles.push(`${req.role} (need ${req.minCount - picked.length} more: ${req.names.slice(0, 3).map(n => n.replace(/\b\w/g, m => m.toUpperCase())).join(" / ")})`);
      }
      for (const p of picked) {
        const isBuilt = Number(p.rank || 0) >= 6;
        const cdLeft = Number(p.cooldown_books_left || 0);
        if (!isBuilt) unbuiltEnablers++;
        if (cdLeft > 0) unbookedEnablers++;
        slotResults.push({
          role: req.role,
          name: p.name,
          rank: Number(p.rank || 0),
          level: Number(p.level || 0),
          rarity: p.rarity || "",
          cdBooksLeft: cdLeft,
          booksLeft: Number(p.books_left || 0),
          equippedGear: getEquippedCount(p),
          masteriesDone: Boolean(p.masteries_done),
          isEnabler: true
        });
      }
    }

    // Fill DPS / Cleanse flex slots from user's strongest remaining champions
    const dpsPool = fullBox
      .filter(c => !usedIds.has(String(c.champ_id || c.name)))
      .sort((a, b) => cbDpsScore(b) - cbDpsScore(a))
      .slice(0, tpl.dpsSlots);

    const lineup = [
      ...slotResults,
      ...dpsPool.map(p => ({
        role: getTags(p).has("cleanse") || getTags(p).has("block_debuffs") ? "DPS / Affinity Cleanse" : "DPS / Debuffer",
        name: p.name,
        rank: Number(p.rank || 0),
        level: Number(p.level || 0),
        rarity: p.rarity || "",
        cdBooksLeft: Number(p.cooldown_books_left || 0),
        booksLeft: Number(p.books_left || 0),
        equippedGear: getEquippedCount(p),
        masteriesDone: Boolean(p.masteries_done),
        isEnabler: false
      }))
    ];

    const complete = reqOwned >= reqTotal;
    const oneAway = !complete && (reqTotal - reqOwned === 1);
    let status = "MISSING PIECES";
    let statusClass = "muted";
    if (complete && unbuiltEnablers === 0 && unbookedEnablers === 0) {
      status = "OWNED & READY ✓";
      statusClass = "pass";
    } else if (complete) {
      status = unbookedEnablers > 0 ? "OWNED — NEEDS COOLDOWN BOOKS" : "OWNED — NEEDS 6★ BUILD";
      statusClass = "gold";
    } else if (oneAway) {
      status = "1 PIECE AWAY";
      statusClass = "info";
    }

    // Preference score: owned Unkillable/Block Damage/Wixwell beats generic killable
    const isUnkOrWix = tpl.id !== "double-ally-protect";
    const rankScore = (complete ? 100 : (oneAway ? 45 : 0))
      + (isUnkOrWix && complete ? 25 : 0)
      + (tpl.id === "wixwell-shield" && complete ? 20 : 0)
      + (tpl.qbReady ? 5 : 0)
      - unbuiltEnablers * 8
      - unbookedEnablers * 6;

    // Feed Milestone Unlock back to unbuilt/unbooked enablers of owned UNM templates
    if (complete && isUnkOrWix && !hasUnm1Key) {
      for (const m of slotResults) {
        if (m.rank < 6 || m.cdBooksLeft > 0) {
          addUnlock(m.name, "UNM", `UNM Enabler (${tpl.name})`, 16);
        }
      }
    }

    return {
      ...tpl,
      reqOwned,
      reqTotal,
      complete,
      oneAway,
      unbuiltEnablers,
      unbookedEnablers,
      status,
      statusClass,
      missingRoles,
      lineup,
      rankScore
    };
  }).sort((a, b) => b.rankScore - a.rankScore);

  const ownedTemplates = templateMatches.filter(t => t.complete);
  const nearTemplates = templateMatches.filter(t => t.oneAway).slice(0, 2);
  const bestUnmTemplate = ownedTemplates[0] || templateMatches[0];
  const qbUnlockOpportunity = Boolean(!hasUnm1Key && (unmBest >= 48 || hasUnm2Key));

  const demonLord = {
    hasUnm2Key,
    hasUnm1Key,
    hasNm1Key,
    unmBest,
    nmBest,
    ownsWixwell,
    qbUnlockOpportunity,
    qbAdvice: hasUnm1Key
      ? "UNM 1-Key & Quick Battle already unlocked — collect your 2× UNM + 2× NM chests in 10 seconds daily!"
      : qbUnlockOpportunity
        ? `ONE-TIME QUICK BATTLE TRICK: You already secure 2-key UNM + 1-key NM (100% of Sacreds & Leggo Tomes!). Don't waste Leggo Tomes forcing daily 1-key for Hard loot — instead, once ${bestUnmTemplate?.name || "your tune"} books land, use Permanent Free Gear Removal for ONE full-auto 70.273M+ run (zero manual turns!) to unlock UNM Quick Battle forever.`
        : "Focus 100% of Clan Boss books & gear on reaching daily 2-key UNM + 1-key NM (~11.86 Sacreds + ~10.16 Leggo Tomes/month).",
    economyRule: UNM_STAT_FLOORS.economyRule,
    statFloors: UNM_STAT_FLOORS,
    tuneTraps: UNM_STAT_FLOORS.tuneTraps,
    bestTemplate: bestUnmTemplate,
    ownedTemplates,
    nearTemplates
  };

  // -------------------------------------------------------------------------
  // 3. HYDRA BEST TEAM COMPOSER & 6-HEAD AUDIT (Post-Rebalance Rules)
  // -------------------------------------------------------------------------
  const hydraPhase = !ownsMithrala
    ? {
        id: "pre_mithrala",
        label: "Phase 1 (Pre-Mithrala): Spread Keys + Build Team 1 to Hard 20.4M",
        badgeClass: "gold",
        detail: "Mithrala is NOT in your box yet — prioritize 4–6 doubled Hydra chests/week (never overkill Normal past 6.66M!) while funneling your 6 strongest Hydra champs into Team 1 toward 1-Key Hard (20.4M = 40.8M Clash pts > 35M floor)."
      }
    : (!hydraHardCleared
        ? {
            id: "hard_funnel",
            label: "Phase 2 (Post-Mithrala): Funnel Best 6 into Team 1 → 1-Key Hard (20.4M / 40.8M Clash)",
            badgeClass: "info",
            detail: "Funnel your 6 best Hydra champions into Team 1 first — NEVER spread thin across 3 weak teams! 1-Key Hard (20.4M × 2× = 40.8M Clash) clears the 35M Clash minimum and unlocks Hard Quick Battle."
          }
        : {
            id: "brutal_nm_cascade",
            label: "Phase 3 (Graduation Cascade): Push Team 1 Brutal (29.4M) / NM (36.6M) → Cascade to Teams 2 & 3",
            badgeClass: "pass",
            detail: "Graduate Team 1 up to Brutal (88.2M Clash) and Nightmare (146.4M Clash), cascading displaced champions down into Teams 2 & 3 for 6 top chests/week toward the 1.2B Personal Milestone."
          });

  const champCoversHead = (c, headDef) => {
    const cn = normName(c.name);
    if (headDef.names.some(nm => cn === nm || cn.includes(nm))) return true;
    const tg = getTags(c);
    return headDef.tags.some(t => tg.has(t));
  };

  const isDpsChamp = (c) => {
    const role = String(c.role || "").toLowerCase();
    const tg = getTags(c);
    const cn = normName(c.name);
    if (["thor faehammer", "gnut", "ninja", "geomancer", "husk", "royal guard", "whisper", "artak", "pelops the victor", "kael", "fayne", "fahrakin the fat", "sun wukong", "michinaki", "acrizia", "trunda"].some(x => cn.includes(x))) return true;
    return role === "attack" || tg.has("enemy_max_hp") || tg.has("aoe_nuke") || tg.has("aoe_hp_burn") || tg.has("hp_burn");
  };

  const hydraChampScore = (c, uncoveredHeadIds, currentTeamTags = new Set()) => {
    const tg = getTags(c);
    const cn = normName(c.name);
    let s = (Number(c.rank || 0) >= 6 ? 25 : 0) + (c.masteries_done ? 6 : 0) + Math.min(6, Math.floor(getEquippedCount(c) * 0.7));
    for (const h of HYDRA_SIX_HEADS) {
      if (!uncoveredHeadIds.has(h.id)) continue;
      const reqAll = Array.isArray(h.requiredAllTags) ? h.requiredAllTags : [];
      if (reqAll.length > 0) {
        const missingReq = reqAll.filter(t => !currentTeamTags.has(t));
        const coversMissing = missingReq.filter(t => tg.has(t)).length;
        if (coversMissing > 0) s += (h.critical ? 28 : 20) * coversMissing;
      } else if (champCoversHead(c, h)) {
        s += h.critical ? 24 : 16;
      }
    }
    if (tg.has("revive")) s += 14;
    if (tg.has("block_buffs")) s += 16;
    if (tg.has("hex")) s += 14;
    if (tg.has("provoke")) s += 14;
    if (tg.has("inc_spd") || tg.has("tm_boost")) s += 10;
    if (tg.has("aoe_dec_def") || tg.has("weaken")) s += 8;
    const meta = CHAMPION_META_BOOSTS[cn];
    if (meta && (meta.areas || []).some(a => /hydra/i.test(a))) s += 12;
    return s;
  };

  // Greedy 6-champ composer on BUILT 6*s (enforcing >= 2 DPS rule & full requiredAllTags coverage for Mischief!)
  const hydraTeam1 = [];
  const hydraUsedIds = new Set();
  const hydraUncovered = new Set(HYDRA_SIX_HEADS.map(h => h.id));
  const hydraTeamTags = new Set();
  const markHydraPicked = (champ) => {
    for (const t of getTags(champ)) hydraTeamTags.add(t);
    for (const h of HYDRA_SIX_HEADS) {
      const reqAll = Array.isArray(h.requiredAllTags) ? h.requiredAllTags : [];
      if (reqAll.length > 0) {
        if (reqAll.every(t => hydraTeamTags.has(t))) hydraUncovered.delete(h.id);
      } else if (champCoversHead(champ, h)) {
        hydraUncovered.delete(h.id);
      }
    }
  };

  // First reserve top 2 built DPS so we NEVER violate Post-Rebalance Digestion HP rule!
  const builtHydraDps = [...builtSix]
    .filter(isDpsChamp)
    .sort((a, b) => hydraChampScore(b, hydraUncovered, hydraTeamTags) - hydraChampScore(a, hydraUncovered, hydraTeamTags));

  for (const dps of builtHydraDps.slice(0, 2)) {
    hydraUsedIds.add(String(dps.champ_id || dps.name));
    const coveredHeads = HYDRA_SIX_HEADS.filter(h => champCoversHead(dps, h)).map(h => h.head.replace("Head of ", ""));
    markHydraPicked(dps);
    hydraTeam1.push({
      name: dps.name,
      role: "Primary Hydra DPS",
      rank: Number(dps.rank || 6),
      level: Number(dps.level || 60),
      rarity: dps.rarity || "",
      equippedGear: getEquippedCount(dps),
      masteriesDone: Boolean(dps.masteries_done),
      coveredHeads
    });
  }

  // Fill remaining slots (up to 6 total) prioritizing missing Head counters (including missing Hex on Mischief!) + Revive/Speed
  while (hydraTeam1.length < 6) {
    const next = builtSix
      .filter(c => !hydraUsedIds.has(String(c.champ_id || c.name)))
      .sort((a, b) => hydraChampScore(b, hydraUncovered, hydraTeamTags) - hydraChampScore(a, hydraUncovered, hydraTeamTags))[0];
    if (!next) break;
    hydraUsedIds.add(String(next.champ_id || next.name));
    const coveredHeads = HYDRA_SIX_HEADS.filter(h => champCoversHead(next, h)).map(h => h.head.replace("Head of ", ""));
    markHydraPicked(next);
    const tg = getTags(next);
    const roleLbl = tg.has("revive") ? "Reviver / Sustain"
      : tg.has("provoke") ? "Decay Provoker"
      : (tg.has("block_buffs") || tg.has("hex")) ? "Block Buffs / Hex"
      : (tg.has("cleanse") || tg.has("veil")) ? "Cleanse / Torment Control"
      : (tg.has("aoe_dec_def") || tg.has("inc_spd")) ? "Speed / Debuffer"
      : "Support / Flex";
    hydraTeam1.push({
      name: next.name,
      role: roleLbl,
      rank: Number(next.rank || 6),
      level: Number(next.level || 60),
      rarity: next.rarity || "",
      equippedGear: getEquippedCount(next),
      masteriesDone: Boolean(next.masteries_done),
      coveredHeads
    });
  }

  // Evaluate 6-Head Audit at assembled 6-champ Team 1 level (enforce requiredAllTags like Mischief: block_buffs AND hex!)
  const team1Origs = hydraTeam1.map(m => builtSix.find(c => normName(c.name) === normName(m.name))).filter(Boolean);
  const team1AllTags = new Set(team1Origs.flatMap(c => [...getTags(c)]));
  const hydraHeadAudit = HYDRA_SIX_HEADS.map(h => {
    const coverers = hydraTeam1.filter(m => {
      const orig = builtSix.find(c => normName(c.name) === normName(m.name));
      return orig && champCoversHead(orig, h);
    });
    const reqAll = Array.isArray(h.requiredAllTags) ? h.requiredAllTags : [];
    const missingRequiredTags = reqAll.filter(t => !team1AllTags.has(t));
    const covered = reqAll.length > 0 ? missingRequiredTags.length === 0 : coverers.length > 0;
    const partial = !covered && coverers.length > 0;
    return {
      ...h,
      covered,
      partial,
      missingRequiredTags,
      coveredBy: coverers.map(x => x.name)
    };
  });
  const missingHydraHeads = hydraHeadAudit.filter(h => !h.covered);

  // Find Top 3 Unbuilt Vault Upgrades that directly fix missing Hydra Heads (or missing requiredAllTags like Hex on Mischief!)
  const hydraVaultUpgrades = unbuilt.map(c => {
    const tg = getTags(c);
    const fixesHeads = missingHydraHeads.filter(h => {
      if (Array.isArray(h.missingRequiredTags) && h.missingRequiredTags.length > 0) {
        return h.missingRequiredTags.some(t => tg.has(t));
      }
      return champCoversHead(c, h);
    });
    const coversAllHeads = HYDRA_SIX_HEADS.filter(h => champCoversHead(c, h));
    const cn = normName(c.name);
    const meta = CHAMPION_META_BOOSTS[cn];
    const isHydraMeta = Boolean(meta && (meta.areas || []).some(a => /hydra/i.test(a)));
    const score = fixesHeads.length * 28
      + (tg.has("block_buffs") ? 18 : 0)
      + (tg.has("hex") ? 15 : 0)
      + (tg.has("provoke") ? 16 : 0)
      + (tg.has("revive") ? 16 : 0)
      + (tg.has("veil") ? 12 : 0)
      + (isHydraMeta ? 15 : 0)
      + Math.min(8, getEquippedCount(c))
      - (Number(c.cooldown_books_left || 0) >= 4 && c.rarity === "Legendary" ? 10 : 0);
    return {
      name: c.name,
      rank: Number(c.rank || 4),
      level: Number(c.level || 1),
      rarity: c.rarity || "",
      equippedGear: getEquippedCount(c),
      cdBooksLeft: Number(c.cooldown_books_left || 0),
      fixesHeads: fixesHeads.map(h => `${h.head.replace("Head of ", "")} (${h.missingRequiredTags?.length ? "adds " + h.missingRequiredTags.join("+") : h.counterLabel})`),
      allHeads: coversAllHeads.map(h => h.head.replace("Head of ", "")),
      score
    };
  })
  .filter(x => x.fixesHeads.length > 0 || x.score >= 38)
  .sort((a, b) => b.score - a.score)
  .slice(0, 4);

  for (const upg of hydraVaultUpgrades.slice(0, 3)) {
    const tagTxt = upg.fixesHeads.length > 0
      ? `Hydra Team 1: ${upg.fixesHeads.slice(0, 2).join(" + ")}`
      : `Hydra Team 1 Upgrade (${upg.allHeads.slice(0, 2).join("/")})`;
    addUnlock(upg.name, "Hydra", tagTxt, upg.fixesHeads.length > 0 ? 15 : 9);
  }

  const hydra = {
    ownsMithrala,
    phase: hydraPhase,
    difficulties: HYDRA_DIFFICULTIES,
    rules: HYDRA_POST_REBALANCE_RULES,
    team1: hydraTeam1,
    headAudit: hydraHeadAudit,
    headsCoveredCount: hydraHeadAudit.filter(h => h.covered).length,
    missingHeads: missingHydraHeads,
    vaultUpgrades: hydraVaultUpgrades
  };

  // -------------------------------------------------------------------------
  // 4. CHIMERA BEST TEAM COMPOSER & 4-FORM / TRIALS AUDIT
  // -------------------------------------------------------------------------
  const chimeraPhase = !ownsEmbrys
    ? (!chimeraBrutalCleared
        ? {
            id: "rush_brutal_36m",
            label: chimeraHardCleared
              ? "Phase 1 (Pre-Embrys): Hard 20.5M Locked ✓ → Push 2-Key Brutal Master (36.0M / ~18M per Key)"
              : "Phase 1 (Pre-Embrys): 100% Chest Damage → Push 2-Key Hard (20.5M) & Brutal Master (36.0M+)",
            badgeClass: "gold",
            detail: "Chimera has NO champion lockout across your 2 weekly keys (unlike Hydra!) — reuse your single best 5-champ team on BOTH keys! Aim for ~18M/key to 2-key Brutal Master Chest (36.0M+ = guaranteed Embrys frags) using Dec DEF, Weaken, Dec ATK, Block Buffs, Cleanse & Burn/Poison."
          }
        : {
            id: "brutal_nm_embrys",
            label: "Phase 2 (Embrys Farm): Lock Brutal (36M+) / NM Weekly + Safe Trial Chains",
            badgeClass: "info",
            detail: "No champion lockout — reuse your top 5-champ squad across both keys to secure Brutal (36M+) or NM (84M+) for steady Embrys fragments. Layer in low-risk Trial chains, but stop before lethal Savage Evolution cliffs (7+, 13+, 22+)."
          })
    : {
        id: "double_unm_trials",
        label: "Phase 3 (Post-Embrys Endgame): 100% Double-UNM Chimera Trials + Pure Mythical Relics",
        badgeClass: "pass",
        detail: "Embrys is unlocked! Reuse your strongest UNM team on BOTH weekly keys targeting ONLY Trial chains with Mythical Ocular Masses (up to 25/key) & 3★/4★ Basalt. Craft ONLY pure 4-slot Mythical materials (Patch 11.90 mercy)!"
      };

  const champCoversChimeraForm = (c, formDef) => {
    const tg = getTags(c);
    const cn = normName(c.name);
    if (formDef.id === "ram" && ["lydia the deathsiren", "ma'shalled", "mashalled", "tuhanarak", "elva autumnborn", "pythion", "mithrala lifebane"].some(x => cn.includes(x))) return true;
    return formDef.tags.some(t => tg.has(t));
  };

  const chimeraChampScore = (c, uncoveredFormIds) => {
    const tg = getTags(c);
    const cn = normName(c.name);
    let s = (Number(c.rank || 0) >= 6 ? 25 : 0) + (c.masteries_done ? 6 : 0) + Math.min(6, Math.floor(getEquippedCount(c) * 0.7));
    for (const f of CHIMERA_FORMS) {
      if (uncoveredFormIds.has(f.id) && champCoversChimeraForm(c, f)) s += 18;
    }
    if (tg.has("dec_def") || tg.has("aoe_dec_def")) s += 12;
    if (tg.has("weaken")) s += 12;
    if (tg.has("dec_atk")) s += 14;
    if (tg.has("block_buffs")) s += 14;
    if (tg.has("cleanse") || tg.has("block_debuffs")) s += 14;
    if (tg.has("revive")) s += 12;
    if (tg.has("hp_burn") || tg.has("aoe_hp_burn") || tg.has("poison")) s += 12;
    if (["fayne", "gnut", "ninja", "geomancer", "lydia the deathsiren", "elva autumnborn", "mithrala lifebane", "pelops the victor", "mavara the web diviner", "dorothy gale", "thor faehammer", "kael", "rector drath", "tagoar", "stonebound thisbe"].some(x => cn.includes(x))) s += 14;
    return s;
  };

  const chimeraTeam = [];
  const chimeraUsedIds = new Set();
  const chimeraUncovered = new Set(CHIMERA_FORMS.map(f => f.id));

  while (chimeraTeam.length < 5) {
    const next = builtSix
      .filter(c => !chimeraUsedIds.has(String(c.champ_id || c.name)))
      .sort((a, b) => chimeraChampScore(b, chimeraUncovered) - chimeraChampScore(a, chimeraUncovered))[0];
    if (!next) break;
    chimeraUsedIds.add(String(next.champ_id || next.name));
    const formsCovered = CHIMERA_FORMS.filter(f => champCoversChimeraForm(next, f)).map(f => f.form.replace(" Form", ""));
    for (const f of CHIMERA_FORMS) if (champCoversChimeraForm(next, f)) chimeraUncovered.delete(f.id);
    const tg = getTags(next);
    const roleLbl = tg.has("revive") ? "Revive / Viper Safety"
      : (tg.has("cleanse") || tg.has("block_debuffs")) ? "Cleanse / Ram-Viper"
      : (tg.has("dec_def") || tg.has("weaken")) ? "Debuffer + Boss DPS"
      : (tg.has("hp_burn") || tg.has("poison") || isDpsChamp(next)) ? "Primary Boss DPS"
      : "Mitigation / Buffs";
    chimeraTeam.push({
      name: next.name,
      role: roleLbl,
      rank: Number(next.rank || 6),
      level: Number(next.level || 60),
      rarity: next.rarity || "",
      equippedGear: getEquippedCount(next),
      masteriesDone: Boolean(next.masteries_done),
      formsCovered
    });
  }

  const chimeraFormAudit = CHIMERA_FORMS.map(f => {
    const coverers = chimeraTeam.filter(m => {
      const orig = builtSix.find(c => normName(c.name) === normName(m.name));
      return orig && champCoversChimeraForm(orig, f);
    });
    return {
      ...f,
      covered: coverers.length > 0,
      coveredBy: coverers.map(x => x.name)
    };
  });
  const missingChimeraForms = chimeraFormAudit.filter(f => !f.covered);

  const chimeraVaultUpgrades = unbuilt.map(c => {
    const fixesForms = missingChimeraForms.filter(f => champCoversChimeraForm(c, f));
    const tg = getTags(c);
    const score = fixesForms.length * 24
      + (tg.has("revive") ? 14 : 0)
      + (tg.has("block_buffs") ? 14 : 0)
      + (tg.has("cleanse") || tg.has("block_debuffs") ? 14 : 0)
      + (tg.has("dec_atk") ? 12 : 0)
      + (tg.has("weaken") ? 10 : 0)
      + Math.min(8, getEquippedCount(c));
    return {
      name: c.name,
      rank: Number(c.rank || 4),
      level: Number(c.level || 1),
      rarity: c.rarity || "",
      equippedGear: getEquippedCount(c),
      cdBooksLeft: Number(c.cooldown_books_left || 0),
      fixesForms: fixesForms.map(f => `${f.form.replace(" Form", "")} (${f.counterLabel})`),
      score
    };
  })
  .filter(x => x.fixesForms.length > 0 || x.score >= 34)
  .sort((a, b) => b.score - a.score)
  .slice(0, 3);

  for (const upg of chimeraVaultUpgrades.slice(0, 2)) {
    if (upg.fixesForms.length > 0) {
      addUnlock(upg.name, "Chimera", `Chimera: ${upg.fixesForms[0].split("(")[0].trim()}`, 10);
    }
  }

  const chimera = {
    ownsEmbrys,
    chimeraBrutalCleared,
    chimeraBrutalBest,
    phase: chimeraPhase,
    difficulties: CHIMERA_DIFFICULTIES,
    endgameRules: CHIMERA_ENDGAME_RULES,
    team: chimeraTeam,
    formAudit: chimeraFormAudit,
    formsCoveredCount: chimeraFormAudit.filter(f => f.covered).length,
    missingForms: missingChimeraForms,
    vaultUpgrades: chimeraVaultUpgrades
  };

  return {
    gates,
    activeGate,
    ownsMithrala,
    ownsEmbrys,
    demonLord,
    hydra,
    chimera,
    liveArenaBonusPriority: LIVE_ARENA_BONUS_PRIORITY,
    champUnlockMap
  };
}

export function evaluateChampionBuildPriorities(db, account, accountStage, liveDynamics, doomTower, teamComposer = null) {
  const roster = Array.isArray(db.roster_champions) ? db.roster_champions : [];
  const rawCandidates = Array.isArray(db.build_candidates) && db.build_candidates.length > 0
    ? db.build_candidates
    : roster.filter(c => Number(c.rank || 0) < 6);
  const overrides = db.build_priority_overrides || {};

  const sixStars = roster.filter(c => Number(c.rank || 0) >= 6);
  const hasKitOnSixStar = (tagList) => {
    const wanted = Array.isArray(tagList) ? tagList : [tagList];
    return sixStars.filter(c => {
      const tags = new Set([...(c.kit_tags || []), ...(c.role_tags || [])]);
      return wanted.some(w => tags.has(w));
    }).length;
  };

  // 1. Diagnose live account gaps from Stage + Live Clan Boss + 6* kit coverage + Walls
  const cb = liveDynamics?.clanBoss || {};
  const needUnmUnlock = !accountStage.isStarter && !accountStage.isEarly && (!cb.unmLocked && (!cb.unm || (cb.unm.best_1key_m || 0) < 55));
  const needHydraCore = !accountStage.isStarter && Boolean(accountStage.unlockedModes?.hydra);
  const activeWalls = (db.account_walls || []).filter(w => w.status !== "SOLVED");
  const hasBorgothWall = activeWalls.some(w => /borgoth|scarab/i.test(w.wall || "")) || (db.progression_blockers || []).some(b => /borgoth|scarab/i.test(b.stage_name || "") && b.status !== "SOLVED");
  const hasIronTwinsWall = activeWalls.some(w => /iron twins/i.test(w.wall || ""));
  const hasLiveArenaWall = activeWalls.some(w => /live arena/i.test(w.wall || ""));

  const coverage = {
    revive: hasKitOnSixStar("revive"),
    veil: hasKitOnSixStar("veil"),
    heal: hasKitOnSixStar("heal"),
    blockDamageOrUnk: hasKitOnSixStar(["block_damage", "unkillable"]),
    blockBuffs: hasKitOnSixStar("block_buffs"),
    hex: hasKitOnSixStar("hex"),
    provoke: hasKitOnSixStar("provoke"),
    aoeDecDef: hasKitOnSixStar("aoe_dec_def"),
    decAtk: hasKitOnSixStar("dec_atk"),
    hpBurn: hasKitOnSixStar(["aoe_hp_burn", "hp_burn"]),
    cleanse: hasKitOnSixStar("cleanse"),
    shield: hasKitOnSixStar("shield"),
    allyProtect: hasKitOnSixStar("ally_protect"),
    tmBoost: hasKitOnSixStar(["tm_boost", "inc_spd"]),
    aoeNuke: hasKitOnSixStar("aoe_nuke"),
    enemyMaxHp: hasKitOnSixStar("enemy_max_hp")
  };

  const accountGaps = [];
  if (accountStage.isStarter) {
    if (sixStars.length === 0) accountGaps.push({ id: "starter_farmer", label: "First 6★ Campaign 12-3 Farmer", tags: ["aoe_nuke", "poison"], weight: 32 });
    if (coverage.aoeDecDef === 0) accountGaps.push({ id: "aoe_dec_def", label: "AoE Decrease DEF", tags: ["aoe_dec_def"], weight: 22 });
    if (coverage.revive === 0) accountGaps.push({ id: "revive", label: "Reviver / Sustain Support", tags: ["revive", "heal"], weight: 18 });
    if (coverage.tmBoost === 0) accountGaps.push({ id: "speed", label: "Speed / Turn Meter Boost", tags: ["tm_boost", "inc_spd"], weight: 14 });
  } else if (accountStage.isEarly) {
    if (coverage.decAtk === 0) accountGaps.push({ id: "dec_atk", label: "Clan Boss Decrease ATK", tags: ["dec_atk"], weight: 22 });
    if (coverage.revive === 0) accountGaps.push({ id: "revive", label: "Team Reviver (Dragon 20 / Waves)", tags: ["revive"], weight: 22 });
    if (coverage.allyProtect === 0 && coverage.shield === 0) accountGaps.push({ id: "mitigation", label: "Ally Protect / Shield (Clan Boss)", tags: ["ally_protect", "shield"], weight: 20 });
    if (coverage.aoeDecDef === 0) accountGaps.push({ id: "aoe_dec_def", label: "AoE Decrease DEF", tags: ["aoe_dec_def"], weight: 18 });
    if (coverage.hpBurn === 0) accountGaps.push({ id: "burn", label: "HP Burn / Poison Boss DPS", tags: ["aoe_hp_burn", "hp_burn", "poison"], weight: 16 });
  } else {
    if (coverage.revive < 2) accountGaps.push({ id: "revive", label: "Dedicated Reviver / Veil & Heal Support (Hydra, Tag, Live Arena)", tags: ["revive", "veil"], weight: coverage.revive === 0 ? 34 : 22 });
    if (needHydraCore && coverage.veil === 0) accountGaps.push({ id: "hydra_veil", label: "Hydra Perfect Veil / Torment Counter", tags: ["veil"], weight: 14 });
    // NEVER include buff_extend here, AND suppress champion-build gap when 6* Block Damage / Unkillable core is already built!
    if ((needUnmUnlock || hasIronTwinsWall) && coverage.blockDamageOrUnk === 0) accountGaps.push({ id: "block_dmg", label: "Block Damage / Unkillable / CD Reset (UNM 1-Key & Iron Twins 15)", tags: ["block_damage", "unkillable", "cd_reset"], weight: 26 });
    if (needHydraCore && coverage.blockBuffs === 0) accountGaps.push({ id: "block_buffs", label: "Hydra Block Buffs", tags: ["block_buffs"], weight: 22 });
    if (needHydraCore && coverage.hex === 0) accountGaps.push({ id: "hex", label: "Hydra Hex Damage Amp", tags: ["hex"], weight: 20 });
    if (needHydraCore && coverage.provoke === 0) accountGaps.push({ id: "provoke", label: "Hydra Head of Decay Provoker", tags: ["provoke"], weight: 18 });
    if (needHydraCore && coverage.cleanse < 2) accountGaps.push({ id: "cleanse", label: "Team Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs"], weight: 14 });
    if (hasBorgothWall) accountGaps.push({ id: "borgoth", label: "Scarab/Borgoth Shield or RES Support", tags: ["shield", "revive", "cleanse"], weight: 10 });
    if (hasLiveArenaWall && coverage.revive < 2) accountGaps.push({ id: "live_arena_revive", label: "Live Arena Revive / Speed Depth", tags: ["revive", "tm_boost", "skill_lockout"], weight: 10 });
  }

  // Secret Rooms that still need more built champions (Faction / Affinity / Rarity)
  const blockedSrRooms = [...(doomTower?.normRooms || []), ...(doomTower?.hardRooms || [])]
    .filter(r => !r.cleared && r.eligibility?.supported && r.eligibility.status !== "READY");

  const booksByRarity = {
    Rare: Number(account.books_rare || 0),
    Epic: Number(account.books_epic || 0),
    Legendary: Number(account.books_leg || 0),
    Mythical: Number(account.books_myth || 0)
  };

  // Helper: parse peak multiplier quality (LOWEST weight: 0–3 pts max, ONLY for Attackers or Enemy MAX HP!)
  function evaluateMultiplierStrength(mults, role) {
    if (!Array.isArray(mults) || mults.length === 0) return { score: 0, label: "" };
    const isDpsRole = String(role || "").toLowerCase() === "attack";
    let bestScore = 0;
    let bestLabel = "";
    for (const raw of mults) {
      const f = String(raw || "");
      if (/TRG_HP/i.test(f)) {
        return { score: 3, label: `Enemy MAX HP (${f})` };
      }
      const mAtk = f.match(/([0-9]+(?:\.[0-9]+)?)\s*\*\s*ATK/i);
      if (mAtk) {
        const coeff = Number(mAtk[1]);
        const s = isDpsRole ? (coeff >= 4.5 ? 3 : coeff >= 3.8 ? 2 : coeff >= 3.2 ? 1 : 0) : 0;
        if (s > bestScore || (!bestLabel && isDpsRole && coeff >= 3.8)) { bestScore = Math.max(bestScore, s); bestLabel = `${coeff}×ATK`; }
      }
      const mDef = f.match(/([0-9]+(?:\.[0-9]+)?)\s*\*\s*DEF/i);
      if (mDef) {
        const coeff = Number(mDef[1]);
        const s = isDpsRole ? (coeff >= 4.0 ? 3 : coeff >= 3.3 ? 2 : 0) : 0;
        if (s > bestScore) { bestScore = s; bestLabel = `${coeff}×DEF`; }
      }
      const mHp = f.match(/([0-9]+(?:\.[0-9]+)?)\s*\*\s*HP/i);
      if (mHp) {
        const coeff = Number(mHp[1]);
        const s = isDpsRole ? (coeff >= 0.25 ? 3 : coeff >= 0.2 ? 2 : 0) : 0;
        if (s > bestScore) { bestScore = s; bestLabel = `${coeff}×HP`; }
      }
    }
    return { score: bestScore, label: bestLabel };
  }

  // Locked 6* queue from account_roadmap.next_6_star (ALWAYS overrides raw algorithmic score!)
  const lockedSixStarQueue = Array.isArray(db.account_roadmap?.next_6_star) ? db.account_roadmap.next_6_star : [];
  const getLockedQueueRank = (champName) => {
    const low = String(champName || "").trim().toLowerCase();
    if (!low) return 999;
    for (let i = 0; i < lockedSixStarQueue.length; i++) {
      const entry = String(lockedSixStarQueue[i] || "").trim().toLowerCase();
      if (!entry) continue;
      if (entry === low || entry.includes(low) || low.includes(entry.split("(")[0].trim())) {
        return i + 1;
      }
    }
    return 999;
  };

  // Check active locked book queue (e.g. Demytha A3 1-tome, Thor, Warcaster)
  const activeBookQueue = (db.book_roi_queue || []).filter(b => !b.done);
  const findLockedBookTarget = (champName) => {
    const low = String(champName || "").trim().toLowerCase();
    return activeBookQueue.find(b => {
      const bn = String(b.champion || "").trim().toLowerCase();
      return bn && (bn === low || bn.includes(low) || low.includes(bn));
    }) || null;
  };

  const KIT_LABELS = {
    revive: "Revive", heal: "Heal", veil: "Veil", block_damage: "Block Damage", unkillable: "Unkillable",
    block_buffs: "Block Buffs", hex: "Hex", provoke: "Provoke", cleanse: "Cleanse",
    block_debuffs: "Block Debuffs", aoe_dec_def: "AoE Dec DEF", dec_atk: "Dec ATK",
    aoe_hp_burn: "AoE HP Burn", hp_burn: "HP Burn", poison: "Poison",
    shield: "Shield", shield_growth: "Shield Growth", ally_protect: "Ally Protect", tm_boost: "TM Boost",
    inc_spd: "Inc SPD", dec_spd: "Dec SPD", tm_control: "TM Control",
    ally_attack: "Ally Attack", cd_reset: "CD Reset", buff_extend: "Buff Extend",
    buff_strip: "Strip Buffs", enemy_max_hp: "Enemy MAX HP", fear: "Fear",
    skill_lockout: "Skill Lockout", weaken: "Weaken", leech: "Leech", aoe_nuke: "AoE Nuke",
    reflect_dmg: "Reflect", destroy_hp: "Destroy HP", extra_turn: "Extra Turn",
    inc_atk: "Inc ATK", inc_def: "Inc DEF", inc_acc: "Inc ACC", dec_acc: "Dec ACC",
    block_heal: "Block Heal", detonate: "Detonate", strengthen: "Strengthen"
  };

  const scored = rawCandidates.map(c => {
    const key = String(c.name || "").trim().toLowerCase();
    const ov = overrides[key] || {};
    const meta = CHAMPION_META_BOOSTS[key] || null;
    const rawTags = [...(c.kit_tags || []), ...(c.role_tags || [])];
    // Guard against stale cached "aoe_nuke" on non-Attack/non-MAX-HP champions
    const isAttackRole = String(c.role || "").toLowerCase() === "attack";
    const tags = new Set(rawTags.filter(t => t !== "aoe_nuke" || isAttackRole || rawTags.includes("enemy_max_hp")));
    const rarity = c.rarity || "Epic";
    const rank = Number(c.rank || 4);
    const level = Number(c.level || 1);
    const awakening = Number(c.awakening || 0);
    const empower = Number(c.empower || 0);
    const booksTotal = Number(c.books_total || 0);
    const booksInvested = Number(c.books_invested || 0);
    const booksLeft = c.books_left !== undefined ? Number(c.books_left) : Math.max(0, booksTotal - booksInvested);
    const cdBooksLeft = Number(c.cooldown_books_left || 0);
    const tomesOwned = booksByRarity[rarity] ?? 0;
    const lockedQueueRank = getLockedQueueRank(c.name);
    const lockedBook = findLockedBookTarget(c.name);

    // 1. Account Role Gap Fit — HIGHEST WEIGHT (up to 40 pts: Revive, Block Damage, Cleanse, Hydra)
    let gapScore = 0;
    const solvedGaps = [];
    for (const g of accountGaps) {
      if (g.tags.some(t => tags.has(t))) {
        gapScore += g.weight;
        solvedGaps.push(g.label);
      }
    }
    gapScore = Math.min(40, gapScore);

    // 2. Milestone / Activity Team Unlock — SECOND HIGHEST (up to 18 pts: UNM Template, Hydra Head, Chimera Form)
    const teamUnlocks = teamComposer?.champUnlockMap?.get(key) || [];
    const milestoneScore = Math.min(18, teamUnlocks.reduce((sum, u) => sum + Number(u.bonusPts || 0), 0));

    // 3. Book Cooldown Breakpoints — THIRD (up to +20 pts; penalizes heavy book sinks down to -10!)
    let bookScore = 5;
    let bookStatus = "Standard";
    let bookBadgeClass = "muted";
    if (booksTotal > 0 && booksLeft === 0) {
      bookScore = 20; bookStatus = "Fully Booked ✓"; bookBadgeClass = "pass";
    } else if (booksTotal > 0 && cdBooksLeft === 0) {
      bookScore = 18; bookStatus = "0 CD Books Needed ✓"; bookBadgeClass = "pass";
    } else if (booksTotal > 0 && cdBooksLeft === 1) {
      bookScore = tomesOwned >= 1 ? 18 : 15;
      bookStatus = `1-Tome CD Breakpoint! (${booksLeft} total)`;
      bookBadgeClass = "pass";
    } else if (booksTotal > 0 && tomesOwned >= booksLeft) {
      bookScore = 14; bookStatus = `Bookable Now (${booksLeft} ${rarity[0]})`; bookBadgeClass = "pass";
    } else if (rarity === "Rare") {
      bookScore = 11; bookStatus = `Cheap Rare (${booksLeft || "?"} R)`; bookBadgeClass = "info";
    } else if (rarity === "Epic") {
      if (booksLeft >= 11 && cdBooksLeft >= 3 && tomesOwned < 4) {
        bookScore = 1; bookStatus = `Book-Heavy (${booksLeft} E • ${cdBooksLeft} CD)`; bookBadgeClass = "warn";
      } else {
        bookScore = cdBooksLeft <= 2 ? 9 : 4;
        bookStatus = booksTotal > 0 ? `Needs ${booksLeft} Epic (${cdBooksLeft} CD)` : "Epic Tomes";
        bookBadgeClass = "info";
      }
    } else if (rarity === "Legendary" || rarity === "Mythical") {
      if (tomesOwned < Math.min(6, booksLeft || 10)) {
        bookScore = (booksLeft >= 10 || cdBooksLeft >= 3) ? -10 : -5;
        bookStatus = `Book-Gated (${booksLeft || "10+"} ${rarity[0]} • Have ${tomesOwned})`;
        bookBadgeClass = "warn";
      } else {
        bookScore = cdBooksLeft <= 2 ? 10 : 5;
        bookStatus = `Needs ${booksLeft || "?"} ${rarity[0]} (${cdBooksLeft} CD)`;
        bookBadgeClass = "gold";
      }
    }

    // 4. Gear Already Owned (live equipped_gear_count!) + Investment + Souls + Kit/Meta (up to 19 pts)
    const equippedGear = Number(c.equipped_gear_count || 0);
    const gearOwnedScore = equippedGear >= 8 ? 6 : equippedGear >= 6 ? 5 : equippedGear >= 4 ? 3 : equippedGear >= 2 ? 1 : 0;
    const utilityTags = ["revive", "heal", "veil", "block_damage", "unkillable", "block_buffs", "hex", "provoke", "cleanse", "block_debuffs", "aoe_dec_def", "dec_atk", "ally_attack", "cd_reset", "buff_extend", "enemy_max_hp", "aoe_hp_burn", "ally_protect", "tm_boost", "tm_control", "fear"];
    const kitHits = utilityTags.filter(t => tags.has(t));
    const customHh = Number(ov.hh_rating || 0);
    const effHh = customHh > 0 ? customHh : (meta?.hh || 0);
    const metaPts = customHh > 0
      ? Math.round(Math.max(0, (customHh - 2.5) * 5))
      : (meta ? Math.round(meta.boost * 0.65) : 0);
    const kitScore = Math.min(13, kitHits.length + metaPts);
    const soulScore = Math.min(4, awakening + empower);
    let investScore = (rank === 5 && level >= 50) ? 2 : (rank === 5 ? 1 : 0);
    const srMatches = blockedSrRooms.filter(r => {
      const cond = String(r.condition || "").toLowerCase();
      return (c.faction && cond.includes(String(c.faction).toLowerCase())) ||
             (c.rarity && cond.includes(`${String(c.rarity).toLowerCase()} champions`));
    }).length;
    if (srMatches > 0) investScore += Math.min(2, srMatches);
    const gearAndKitScore = Math.min(19, gearOwnedScore + Math.round(kitScore * 0.7) + soulScore + investScore);

    // 5. Skill Multipliers — LOWEST WEIGHT (0–3 pts max, Attack/Enemy MAX HP only!)
    const multEval = evaluateMultiplierStrength(c.multipliers || [], c.role);

    const totalScore = Math.max(0, Math.min(100, Math.round(gapScore + milestoneScore + bookScore + gearAndKitScore + multEval.score)));
    const bookDisplayScore = Math.max(0, bookScore);
    const bookPenaltyNote = bookScore < 0 ? ` (Book-Gated ${bookScore})` : "";
    const scoreBreakdownText = `Role Gap ${gapScore}/40 • Team Unlock ${milestoneScore}/18 • Books ${bookDisplayScore}/20${bookPenaltyNote} • Gear+Kit ${gearAndKitScore}/19 • Mult ${multEval.score}/3`;
    const tieBreakNote = ov.pinned
      ? "Tie-break: Pinned #1 by user"
      : (lockedQueueRank < 999
          ? `Tie-break: Locked 6★ Queue #${lockedQueueRank} (overrides raw score)`
          : `Tie-break order: Score (${totalScore}) → Rank (${rank}★) → Level (${level})`);
    const readableKit = [...tags].map(t => KIT_LABELS[t]).filter(Boolean).slice(0, 6);
    const whyParts = [];
    if (lockedQueueRank < 999) whyParts.push(`Locked 6★ Queue #${lockedQueueRank}`);
    if (lockedBook) whyParts.push(`Book Queue: ${lockedBook.breakpoint} (${lockedBook.spent || 0}/${lockedBook.needed})`);
    if (teamUnlocks.length > 0) whyParts.push(`Unlocks ${teamUnlocks.map(u => u.label).slice(0, 2).join(" • ")}`);
    if (ov.note) whyParts.push(ov.note);
    else if (meta?.note) whyParts.push(meta.note);
    if (solvedGaps.length > 0) whyParts.push(`Fills: ${solvedGaps.slice(0, 2).join(" + ")}`);
    if (equippedGear >= 6) whyParts.push(`${equippedGear}/9 Geared`);
    if (awakening >= 3) whyParts.push(`${awakening}★ Soul`);
    if (srMatches > 0) whyParts.push(`Helps ${srMatches} Secret Room${srMatches > 1 ? "s" : ""}`);

    return {
      champ_id: c.champ_id,
      name: c.name,
      rarity,
      affinity: c.affinity || "",
      role: c.role || "",
      faction: c.faction || "",
      rank,
      level,
      awakening,
      empower,
      equipped_gear_count: equippedGear,
      in_vault: Boolean(c.in_vault),
      vault_type: c.vault_type || (c.in_vault ? "Vault" : "Roster"),
      books_invested: booksInvested,
      books_total: booksTotal,
      books_left: booksLeft,
      cooldown_books_left: cdBooksLeft,
      bookStatus,
      bookBadgeClass,
      kitLabels: readableKit,
      teamUnlocks: teamUnlocks.map(u => u.label),
      bestMultiplier: multEval.label,
      hhRating: effHh || null,
      hhIsCustom: customHh > 0,
      hhUrl: `https://hellhades.com/raid/champions/${toHellHadesSlug(c.name)}/`,
      areas: meta?.areas || [],
      solvedGaps,
      why: whyParts.join(" • ") || (readableKit.length ? `Kit: ${readableKit.join(", ")}` : "Solid roster depth candidate"),
      score: totalScore,
      scoreBreakdownText,
      tieBreakNote,
      breakdown: { gapScore, milestoneScore, bookScore, gearOwnedScore, gearAndKitScore, multScore: multEval.score },
      lockedQueueRank: lockedQueueRank < 999 ? lockedQueueRank : null,
      pinned: Boolean(ov.pinned),
      ignored: Boolean(ov.ignored)
    };
  });

  const active = scored
    .filter(c => !c.ignored)
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const aLock = a.lockedQueueRank ?? 999;
      const bLock = b.lockedQueueRank ?? 999;
      if (aLock !== bLock) return aLock - bLock;
      if (b.score !== a.score) return b.score - a.score;
      if (b.rank !== a.rank) return b.rank - a.rank;
      return b.level - a.level;
    });
  const ignored = scored.filter(c => c.ignored).sort((a, b) => b.score - a.score);

  const food5Pool = Number(account.food_5_ready || 0) + Number(account.chickens_5 || 0);
  const readySixStars = Math.floor(food5Pool / 5);

  return {
    scannedCount: rawCandidates.length,
    sixStarCount: sixStars.length,
    coverage,
    accountGaps,
    lockedSixStarQueue,
    food5Pool,
    readySixStars,
    food5Shortfall: food5Pool % 5 === 0 && food5Pool > 0 ? 0 : (5 - (food5Pool % 5)),
    topPick: active[0] || null,
    candidates: active,
    ignored
  };
}

export function computeTrueSpeed(baseSpd, displayedSpd, speedSets = 0, perceptionSets = 0, impulseSets = 0, loreOfSteel = false, auraPct = 0) {
  const base = Math.max(1, Number(baseSpd || 100));
  const disp = Math.max(base, Number(displayedSpd || base));
  const losMult = loreOfSteel ? 1.15 : 1.0;
  const setFrac = (Number(speedSets || 0) * 0.12 + Number(perceptionSets || 0) * 0.05 + Number(impulseSets || 0) * 0.12) * losMult;
  const exactSetBonus = base * setFrac;
  const displayedSetBonus = Math.round(exactSetBonus);
  const auraBonus = base * (Number(auraPct || 0) / 100);
  // True Speed replaces Raid's rounded integer set bonus with exact decimal set bonus + speed aura
  const trueSpeed = disp - displayedSetBonus + exactSetBonus + auraBonus;
  return {
    trueSpeed: Number(trueSpeed.toFixed(2)),
    auraBonus: Number(auraBonus.toFixed(2)),
    exactSetBonus: Number(exactSetBonus.toFixed(2)),
    roundingDrift: Number((exactSetBonus - displayedSetBonus).toFixed(2))
  };
}

export function simulateWhatIfBuild(db, nameA, nameB, account, accountStage, liveDynamics) {
  const findCand = (nm) => {
    const low = String(nm || "").trim().toLowerCase();
    return (db.build_candidates || []).find(c => String(c.name || "").trim().toLowerCase() === low)
        || (db.roster_champions || []).find(c => String(c.name || "").trim().toLowerCase() === low && Number(c.rank || 0) < 6)
        || null;
  };
  const candA = findCand(nameA);
  const candB = findCand(nameB);
  const baseline = evaluateMasterGatesAndBestTeams(db, account, accountStage, liveDynamics);

  const runSim = (cand) => {
    if (!cand) return null;
    const simDb = {
      ...db,
      roster_champions: [
        ...(db.roster_champions || []).filter(c => String(c.name || "").toLowerCase() !== String(cand.name || "").toLowerCase()),
        { ...cand, rank: 6, level: 60, masteries_done: true, cooldown_books_left: 0, books_left: 0 }
      ],
      build_candidates: (db.build_candidates || []).filter(c => String(c.name || "").toLowerCase() !== String(cand.name || "").toLowerCase())
    };
    const after = evaluateMasterGatesAndBestTeams(simDb, account, accountStage, liveDynamics);
    const hydraDelta = after.hydra.headsCoveredCount - baseline.hydra.headsCoveredCount;
    const newHydraHeads = after.hydra.headAudit
      .filter((h, i) => h.covered && !baseline.hydra.headAudit[i]?.covered)
      .map(h => h.head.replace("Head of ", ""));
    const chimeraDelta = after.chimera.formsCoveredCount - baseline.chimera.formsCoveredCount;
    const newChimeraForms = after.chimera.formAudit
      .filter((f, i) => f.covered && !baseline.chimera.formAudit[i]?.covered)
      .map(f => f.form.replace(" Form", ""));
    const unmBefore = baseline.demonLord.bestTemplate;
    const unmAfter = after.demonLord.bestTemplate;
    const unmImpact = unmAfter && unmBefore && (unmAfter.status !== unmBefore.status || unmAfter.id !== unmBefore.id)
      ? `${unmAfter.name}: ${unmBefore.status} → ${unmAfter.status}`
      : (unmAfter?.lineup?.some(m => m.isEnabler && String(m.name).toLowerCase() === String(cand.name).toLowerCase())
          ? `Upgrades enabler in ${unmAfter.name}`
          : "No direct UNM template change");
    const unmKeyShift = baseline.demonLord.hasUnm1Key
      ? "UNM 1-Key QB already locked"
      : (/READY|Upgrades/.test(unmImpact)
          ? "Moves toward 1-Key UNM / Permanent Quick Battle (70.273M+)"
          : (baseline.demonLord.hasUnm2Key ? "Keeps 2-Key UNM + 1-Key NM (100% Sacred/Leggo capture)" : "Indirect CB progression"));
    const hydraChestShift = hydraDelta > 0
      ? `Plugs ${newHydraHeads.join(" + ")} → accelerates Team 1 Hard (20.4M = 40.8M Clash) / Brutal (29.4M = 88.2M Clash)`
      : (after.hydra.team1.some(m => String(m.name).toLowerCase() === String(cand.name).toLowerCase())
          ? "Improves Team 1 stability / turn throughput toward next Clash multiplier"
          : "Depth for Teams 2–3 (no Team 1 head shift)");
    const chimeraChestShift = chimeraDelta > 0
      ? `Covers ${newChimeraForms.join(" + ")} → ${baseline.chimera.ownsEmbrys ? "supports Double-UNM Trials (Mythical Ocular Masses)" : "pushes toward Brutal 36.0M Embrys breakpoint"}`
      : (baseline.chimera.ownsEmbrys ? "Minor UNM Trial flexibility" : "No immediate Brutal 36.0M shift");
    const impactPts = (hydraDelta * 25) + (chimeraDelta * 15) + (/READY|Upgrades/.test(unmImpact) ? 28 : 0)
      + Math.min(8, Number(cand.equipped_gear_count || 0))
      - Math.min(12, Number(cand.cooldown_books_left || 0) * 3);
    return {
      name: cand.name,
      rarity: cand.rarity || "Epic",
      rank: Number(cand.rank || 4),
      level: Number(cand.level || 1),
      equippedGear: Number(cand.equipped_gear_count || 0),
      cdBooksLeft: Number(cand.cooldown_books_left || 0),
      booksLeft: Number(cand.books_left || 0),
      hydraBefore: baseline.hydra.headsCoveredCount,
      hydraAfter: after.hydra.headsCoveredCount,
      hydraDelta,
      newHydraHeads,
      chimeraBefore: baseline.chimera.formsCoveredCount,
      chimeraAfter: after.chimera.formsCoveredCount,
      chimeraDelta,
      newChimeraForms,
      unmImpact,
      unmKeyShift,
      hydraChestShift,
      chimeraChestShift,
      impactPts
    };
  };

  const simA = runSim(candA);
  const simB = runSim(candB);
  let verdict = "Select two unbuilt champions to compare their exact 6★ account impact.";
  if (simA && simB) {
    if (simA.impactPts > simB.impactPts) {
      verdict = `Build ${simA.name} FIRST — higher immediate Gate/Team impact (Hydra ${simA.hydraBefore}→${simA.hydraAfter}/6, Chimera ${simA.chimeraBefore}→${simA.chimeraAfter}/4, ${simA.cdBooksLeft} CD books left).`;
    } else if (simB.impactPts > simA.impactPts) {
      verdict = `Build ${simB.name} FIRST — higher immediate Gate/Team impact (Hydra ${simB.hydraBefore}→${simB.hydraAfter}/6, Chimera ${simB.chimeraBefore}→${simB.chimeraAfter}/4, ${simB.cdBooksLeft} CD books left).`;
    } else {
      verdict = `Tie on immediate team delta — break tie by Build Advisor score, lower cooldown book cost, or already-equipped gear (${simA.name} ${simA.equippedGear}/9 vs ${simB.name} ${simB.equippedGear}/9).`;
    }
  }
  return { baseline, simA, simB, verdict };
}

export function evaluateActivityTop3Teams(db, account, teamComposer) {
  // Unified full-box candidate pool (built 6*s + vault 5*/4*/3* Rare+ specialists, deduplicated by best copy)
  const poolMap = new Map();
  for (const c of [...(db.roster_champions || []), ...(db.build_candidates || [])]) {
    if (!c || !c.name) continue;
    if (!["Rare", "Epic", "Legendary", "Mythical"].includes(c.rarity)) continue;
    const key = String(c.name).trim().toLowerCase();
    const prev = poolMap.get(key);
    const scoreCopy = (x) => Number(x.rank || 0) * 100 + Number(x.level || 0) + (x.kit_tags?.length || 0) * 2;
    if (!prev || scoreCopy(c) > scoreCopy(prev)) poolMap.set(key, c);
  }
  const fullPool = [...poolMap.values()];

  const getTags = (c) => new Set((c.kit_tags || []).map(t => String(t).toLowerCase()));
  const norm = (s) => String(s || "").trim().toLowerCase();
  const isDps = (c) => {
    const tg = getTags(c);
    return tg.has("aoe_nuke") || tg.has("hp_burn") || tg.has("poison") || tg.has("enemy_max_hp") || String(c.role || "").toLowerCase() === "attack";
  };

  const buildMemberCard = (c, roleLabel, matchedTags = []) => {
    const rank = Number(c.rank || 0);
    const level = Number(c.level || 1);
    const awk = Number(c.awakening || 0);
    const cdLeft = Number(c.cooldown_books_left || 0);
    const booksLeft = Number(c.books_left || 0);
    const gear = Number(c.equipped_gear_count || 0);
    const masteriesDone = Boolean(c.masteries_done);
    const skillDetails = Array.isArray(c.skill_cd_details) ? c.skill_cd_details : [];

    const flags = [];
    if (rank < 6) flags.push({ label: `Needs 6★ (${rank}★ L${level})`, cls: "gold", kind: "rank" });
    else if (!masteriesDone) flags.push({ label: "Needs Mino 15", cls: "info", kind: "mino" });

    if (cdLeft > 0) {
      const cdTxt = skillDetails.length > 0 ? skillDetails.join(", ") : `${cdLeft} CD`;
      flags.push({ label: `Needs Books (${cdTxt})`, cls: "warn", kind: "books" });
    } else if (booksLeft > 0 && rank < 6) {
      flags.push({ label: `${booksLeft} Books Left`, cls: "muted", kind: "books_opt" });
    }

    if (gear === 0) flags.push({ label: "Ungeared (0/9)", cls: "muted", kind: "gear" });
    else if (gear < 6) flags.push({ label: `Needs Gear (${gear}/9)`, cls: "muted", kind: "gear" });

    if (flags.length === 0) flags.push({ label: "READY ✓", cls: "pass", kind: "ready" });

    return {
      name: c.name,
      rarity: c.rarity || "Epic",
      affinity: c.affinity || "",
      role: c.role || "",
      roleLabel,
      rank,
      level,
      awakening: awk,
      equippedGear: gear,
      masteriesDone,
      cdBooksLeft: cdLeft,
      matchedTags: matchedTags.slice(0, 3),
      flags,
      isReady: flags.length === 1 && flags[0].kind === "ready"
    };
  };

  const summarizeTeam = (id, title, subtitle, strategyTag, members, notes = "") => {
    let needs6 = 0, needsMino = 0, needsBooksChamps = 0, totalCdBooks = 0, needsGear = 0;
    for (const m of members) {
      if (m.flags.some(f => f.kind === "rank")) needs6++;
      if (m.flags.some(f => f.kind === "mino")) needsMino++;
      if (m.flags.some(f => f.kind === "books")) { needsBooksChamps++; totalCdBooks += m.cdBooksLeft; }
      if (m.flags.some(f => f.kind === "gear")) needsGear++;
    }
    const gaps = [];
    if (needs6 > 0) gaps.push(`${needs6}× Needs 6★`);
    if (needsBooksChamps > 0) gaps.push(`${totalCdBooks} CD Books (${needsBooksChamps} champ${needsBooksChamps > 1 ? "s" : ""})`);
    if (needsMino > 0) gaps.push(`${needsMino}× Mino 15`);
    if (needsGear > 0) gaps.push(`${needsGear}× Gear`);
    const readyNow = gaps.length === 0 && members.length >= 4;
    return {
      id,
      title,
      subtitle,
      strategyTag,
      readyNow,
      readinessBadge: readyNow ? "READY NOW ✓" : gaps.join(" • "),
      readinessClass: readyNow ? "pass" : (needs6 === 0 && needsBooksChamps === 0 ? "info" : "gold"),
      members,
      notes
    };
  };

  // Generic greedy slot-matcher over fullPool (supports strict exclusions for Hydra 3-team & alternate-team diversity!)
  const pickTeam = (slots, excludeNames = new Set(), opts = {}) => {
    const used = new Set([...excludeNames]);
    const picked = [];
    const preferBuiltWeight = opts.preferBuiltWeight ?? 18;
    const minBuiltBias = opts.allowVaultSpecialists !== false;
    const preferHighAwakening = Boolean(opts.preferHighAwakening);
    const softExclude = opts.softExclude || new Set();

    for (const slot of slots) {
      const wantTags = (slot.tags || []).map(t => t.toLowerCase());
      const wantNames = new Set((slot.names || []).map(norm));
      let best = null;
      let bestScore = -9999;
      let bestMatched = [];

      for (const c of fullPool) {
        const cn = norm(c.name);
        if (used.has(cn)) continue;
        const tg = getTags(c);
        const matched = wantTags.filter(t => tg.has(t));
        const nameHit = wantNames.has(cn);
        if (slot.requireMatch && !nameHit && matched.length === 0) continue;

        let sc = 0;
        if (nameHit) sc += 55;
        sc += matched.length * (slot.tagWeight || 22);
        if (slot.bonusTags) {
          for (const bt of slot.bonusTags) if (tg.has(bt)) sc += 8;
        }
        if (slot.avoidTags) {
          for (const at of slot.avoidTags) if (tg.has(at)) sc -= 18;
        }
        if (slot.dpsOnly && !isDps(c)) sc -= 35;

        const rank = Number(c.rank || 0);
        if (rank >= 6) sc += preferBuiltWeight;
        else if (rank === 5) sc += minBuiltBias ? Math.round(preferBuiltWeight * 0.55) : 4;
        else if (rank === 4) sc += minBuiltBias ? Math.round(preferBuiltWeight * 0.25) : -4;
        else sc -= 6;

        if (c.masteries_done) sc += 5;
        if (Number(c.equipped_gear_count || 0) >= 6) sc += 5;
        if (Number(c.cooldown_books_left || 0) === 0 && Number(c.books_total || 0) > 0) sc += 4;
        if (c.rarity === "Mythical") sc += 8;
        else if (c.rarity === "Legendary") sc += 6;
        else if (c.rarity === "Epic") sc += 3;
        if (preferHighAwakening) sc += Number(c.awakening || 0) * 10;
        else sc += Math.min(6, Number(c.awakening || 0) * 2);

        if (softExclude.has(cn)) sc -= (opts.softPenalty || 26);

        if (sc > bestScore) {
          bestScore = sc;
          best = c;
          bestMatched = matched;
        }
      }

      if (best) {
        used.add(norm(best.name));
        const matchedName = wantNames.has(norm(best.name));
        const isFiller = bestMatched.length === 0 && !matchedName;
        const card = buildMemberCard(best, isFiller ? `Slot Unfilled (Need ${slot.role}) — Best Available Filler` : slot.role, bestMatched);
        card.isFiller = isFiller;
        picked.push(card);
      }
    }
    return picked;
  };

  const toNameSet = (members) => new Set(members.map(m => norm(m.name)));

  // =========================================================================
  // A. CLAN BOSSES (3)
  // =========================================================================
  // 1. Demon Lord (UNM / NM)
  const dlTeams = [];
  const ownedUnm = (teamComposer?.demonLord?.ownedTemplates || []).find(t => t.id !== "double-ally-protect");
  if (ownedUnm && (ownedUnm.lineup || []).length > 0) {
    const fixedNames = new Set();
    const members = [];
    for (const m of ownedUnm.lineup) {
      const orig = fullPool.find(c => norm(c.name) === norm(m.name));
      if (orig) {
        fixedNames.add(norm(orig.name));
        members.push(buildMemberCard(orig, m.role || "UNM Enabler", ["block_damage"]));
      }
    }
    const dpsNeeded = Math.max(0, 5 - members.length);
    if (dpsNeeded > 0) {
      const extraSlots = Array.from({ length: dpsNeeded }, (_, i) => ({
        role: i === 0 ? "Primary CB DPS / Debuffer" : "Secondary CB DPS",
        tags: ["hp_burn", "poison", "weaken", "dec_def", "ally_atk", "aoe_nuke"],
        dpsOnly: true
      }));
      members.push(...pickTeam(extraSlots, fixedNames));
    }
    dlTeams.push(summarizeTeam(
      "dl-1",
      `Team #1: ${ownedUnm.name} (1-Key UNM Ceiling)`,
      ownedUnm.speedSummary || "Block Damage / Unkillable core — book key A3 cooldowns before locking speed tune.",
      ownedUnm.tier || "1–2 Key UNM",
      members,
      ownedUnm.bookRule || ""
    ));
  } else {
    const t1 = pickTeam([
      { role: "Unkillable / Block Damage", tags: ["block_damage", "unkillable", "ally_prot"] },
      { role: "Decrease ATK + Debuffs", tags: ["dec_atk", "dec_def", "weaken"] },
      { role: "Poison / HP Burn Carry", tags: ["hp_burn", "poison", "ally_atk"], dpsOnly: true },
      { role: "Primary DPS / Debuffer", tags: ["poison", "weaken", "dec_def", "aoe_nuke"], dpsOnly: true },
      { role: "Cleanse / Block Debuffs / Heal", tags: ["cleanse", "block_debuffs", "heal", "leech", "revive"] }
    ]);
    dlTeams.push(summarizeTeam("dl-1", "Team #1: Best Overall UNM/NM Core", "Highest combined survival + poison/burn + debuff density from your box.", "Top UNM/NM", t1));
  }

  const dl2 = pickTeam([
    { role: "Survival / Revive / Shield", tags: ["revive", "shield", "ally_prot", "heal"] },
    { role: "Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs", "heal"] },
    { role: "Ally Attack / Burn / Poison", tags: ["ally_atk", "hp_burn", "poison"], dpsOnly: true },
    { role: "Dec DEF / Weaken / Poison", tags: ["dec_def", "weaken", "poison", "dec_atk"], dpsOnly: true },
    { role: "Primary Nuker / Poisoner", tags: ["hp_burn", "poison", "aoe_nuke"], dpsOnly: true }
  ], new Set(), { preferBuiltWeight: 26, softExclude: new Set(["demytha", "warcaster", "maneater", "helicath"]) });
  const dl2CdLeft = dl2.reduce((s, m) => s + Number(m.cdBooksLeft || 0), 0);
  dlTeams.push(summarizeTeam(
    "dl-2",
    "Team #2: Proven Killable Core (No Speed-Tune Lock)",
    dl2CdLeft === 0
      ? "Zero-book-gate traditional squad — maximizes immediate NM 1-key & UNM 2-key damage right now."
      : `No speed-tune lock required — runs immediately while remaining cooldown books (${dl2CdLeft} CD) finish.`,
    "Killable UNM/NM",
    dl2
  ));

  const dl3 = pickTeam([
    { role: "Speed / TM / Leech Lead", tags: ["tm_boost", "leech", "inc_spd", "aoe_dec_def"] },
    { role: "HP Burn Reflect / Carry", tags: ["hp_burn", "weaken"], names: ["geomancer"] },
    { role: "Ally Protect / Shield", tags: ["ally_prot", "shield", "dec_atk"] },
    { role: "Poison / Debuff Extender", tags: ["poison", "buff_extend", "dec_def"], dpsOnly: true },
    { role: "Heal / Revive Anchor", tags: ["revive", "heal", "cleanse", "veil"] }
  ], new Set(), { softExclude: toNameSet(dl2), softPenalty: 18 });
  dlTeams.push(summarizeTeam("dl-3", "Team #3: Leech / Reflect / Speed Variant", "Alternative affinity-friendly lineup using Leech + HP Burn / Ally Protect.", "Affinity Alt", dl3));

  // 2. Hydra — STRICTLY NON-OVERLAPPING 3 TEAMS (Respects Raid's 1-Use-Per-Week Lock & Hex+Block Buffs Mischief coverage!)
  const hydraSlots = [
    { role: "Primary Hydra DPS", tags: ["hp_burn", "aoe_nuke", "enemy_max_hp", "dec_spd"], dpsOnly: true },
    { role: "Mischief: Hex / Secondary DPS", tags: ["hex", "aoe_nuke", "hp_burn", "enemy_max_hp"], tagWeight: 28 },
    { role: "Decay Provoker", tags: ["provoke", "dec_atk"] },
    { role: "Mischief: Block Buffs", tags: ["block_buffs", "buff_strip"], tagWeight: 28 },
    { role: "Torment: Cleanse / Veil", tags: ["cleanse", "veil", "block_debuffs"] },
    { role: "Reviver / Speed / Sustain", tags: ["revive", "heal", "inc_spd", "shield"] }
  ];
  const hy1 = pickTeam(hydraSlots, new Set(), { preferBuiltWeight: 26 });
  const hyUsed1 = toNameSet(hy1);
  const hy2 = pickTeam(hydraSlots, hyUsed1, { preferBuiltWeight: 14, allowVaultSpecialists: true });
  const hyUsed12 = new Set([...hyUsed1, ...toNameSet(hy2)]);
  const hy3 = pickTeam(hydraSlots, hyUsed12, { preferBuiltWeight: 12, allowVaultSpecialists: true });

  const hydraTeams = [
    summarizeTeam("hy-1", "Team #1 (Core 6 — Hard / Brutal Top Chest)", "Your strongest 6 champions funneled into Team 1 for top chest & Clash multiplier.", "Team 1 (Hard/Brutal)", hy1),
    summarizeTeam("hy-2", "Team #2 (Zero Overlap — Normal Top Chest 6.66M+)", "Next-best 6 completely separate champions (including 5★/4★ vault upgrades!) to turn Key #2 into an easy Normal top chest.", "Team 2 (Normal Top)", hy2),
    summarizeTeam("hy-3", "Team #3 (Zero Overlap — 18-Champ Depth Path)", "Third distinct 6-champ lineup showing your full 3-key weekly Hydra roster roadmap.", "Team 3 (Normal Bonus)", hy3)
  ];

  // 3. Chimera (3 Potential Teams)
  const ch1 = pickTeam([
    { role: "Primary DPS (Burn / Poison / Max HP)", tags: ["hp_burn", "poison", "enemy_max_hp", "aoe_nuke"], dpsOnly: true },
    { role: "Dec DEF + Weaken + Dec ATK", tags: ["dec_def", "weaken", "dec_atk", "poison"], dpsOnly: true },
    { role: "Ultimate: Block Buffs + Buffs", tags: ["block_buffs", "inc_spd", "shield"] },
    { role: "Viper/Ram: Cleanse + Block Debuffs", tags: ["cleanse", "block_debuffs", "heal"] },
    { role: "Lion: Revive / Sustain Anchor", tags: ["revive", "heal", "leech", "shield"] }
  ], new Set(), { preferBuiltWeight: 24 });
  const ch2 = pickTeam([
    { role: "Trial Debuffer (Dec SPD / Fear / Hex)", tags: ["dec_spd", "fear", "hex", "aoe_nuke"] },
    { role: "HP Burn / Poison Specialist", tags: ["hp_burn", "poison", "weaken"], dpsOnly: true },
    { role: "Block Buffs / Strip", tags: ["block_buffs", "buff_strip", "dec_atk"] },
    { role: "Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs", "veil"] },
    { role: "Leech / Ally Protect / Heal", tags: ["leech", "ally_prot", "heal", "revive"] }
  ], new Set(), { softExclude: toNameSet(ch1), softPenalty: 20 });
  const ch3 = pickTeam([
    { role: "Tanky Reviver #1", tags: ["revive", "veil", "heal"] },
    { role: "Shield / Ally Protect Tank", tags: ["shield", "ally_prot", "heal"] },
    { role: "Cleanse / Heal Support", tags: ["cleanse", "heal", "block_debuffs"] },
    { role: "HP Burn Carry", tags: ["hp_burn", "weaken"], dpsOnly: true },
    { role: "Poison / Dec ATK Carry", tags: ["poison", "dec_atk", "dec_def"], dpsOnly: true }
  ], new Set(), { softExclude: toNameSet(ch1), softPenalty: 16 });
  const chimeraTeams = [
    summarizeTeam("ch-1", "Team #1: Primary 2-Key Core (NO Champion Lockout — Reuse on Both Keys!)", "Unlike Hydra, Chimera does NOT lock out champions — run this exact 5-champ core on BOTH weekly keys to easily 2-key Hard (20.5M) or Brutal (36.0M = ~18M/key).", "2-Key Core", ch1),
    summarizeTeam("ch-2", "Team #2: Weekly Trial & Form-Mechanic Variant", "Optional swap when pushing Trial chains (Dec SPD, Hex, Block Buffs, Cleanse) for Mythical Ocular Masses.", "Trial Variant", ch2),
    summarizeTeam("ch-3", "Team #3: High-Sustain Next-Tier Auto Variant", "Heavier heal/revive survival lineup for pushing into Brutal/NM once your damage core holds up.", "Safe Auto", ch3)
  ];

  // =========================================================================
  // B. CORE DUNGEONS (7) — Top 3 Potential Teams Each
  // =========================================================================
  const build3Dungeon = (prefix, specs) => {
    const out = [];
    const seen1 = new Set();
    specs.forEach((sp, idx) => {
      const m = pickTeam(sp.slots, new Set(), {
        preferBuiltWeight: idx === 0 ? 22 : 16,
        preferHighAwakening: Boolean(sp.preferHighAwakening),
        softExclude: idx === 0 ? new Set() : seen1,
        softPenalty: idx === 1 ? 20 : 28
      });
      if (idx === 0) m.forEach(x => seen1.add(norm(x.name)));
      out.push(summarizeTeam(`${prefix}-${idx + 1}`, sp.title, sp.subtitle, sp.tag, m));
    });
    return out;
  };

  const dungeonActivities = {
    dragon: {
      id: "dragon", category: "dungeon", label: "Dragon's Lair",
      currentStage: account.progression_profile?.dungeons?.dragon || (account.stage20_dungeons?.dragon ? "Stage 20+" : "Not synced yet"),
      teams: build3Dungeon("drg", [
        { title: "Team #1: Fastest Stage 20 / Hard Wave + Poison Clear", subtitle: "AoE Decrease DEF + Wave Nuker + Poison/Burn shreds the Dragon cleanly.", tag: "Speed Farm",
          slots: [
            { role: "AoE Dec DEF / TM Boost", tags: ["aoe_dec_def", "tm_boost", "dec_def"] },
            { role: "Primary Wave Nuker", tags: ["aoe_nuke", "dec_spd"], dpsOnly: true },
            { role: "Dragon Poison / Burn Melter", tags: ["poison", "hp_burn"], dpsOnly: true },
            { role: "Secondary DPS / Ally Attack", tags: ["ally_atk", "poison", "aoe_nuke", "weaken"], dpsOnly: true },
            { role: "Reviver / Cleanse Safety Net", tags: ["revive", "cleanse", "heal", "shield"] }
          ] },
        { title: "Team #2: 100% Safe Auto / High-Sustain Core", subtitle: "Double sustain + Poisons for zero-wipe overnight Stage 20 / Hard runs.", tag: "100% Safe",
          slots: [
            { role: "Reviver / Veil / Heal", tags: ["revive", "veil", "heal"] },
            { role: "Cleanse / Shield / Ally Prot", tags: ["cleanse", "shield", "ally_prot"] },
            { role: "Poison Carry", tags: ["poison", "dec_atk"], dpsOnly: true },
            { role: "HP Burn / Debuffer", tags: ["hp_burn", "dec_def", "weaken"], dpsOnly: true },
            { role: "Wave Control / Speed", tags: ["inc_spd", "tm_boost", "provoke", "stun"] }
          ] },
        { title: "Team #3: Compact Carry Core (Food-Training Friendly)", subtitle: "Core 3-champ engine that can carry 1–2 food champions on Stage 20 during Champ Training.", tag: "Food Carry",
          slots: [
            { role: "Solo/Duo Poisoner Carry", tags: ["poison", "hp_burn", "heal"], dpsOnly: true },
            { role: "Tanky Reviver / Healer", tags: ["revive", "heal", "shield"] },
            { role: "Wave Nuker / Control", tags: ["aoe_nuke", "aoe_dec_def"], dpsOnly: true },
            { role: "Optional Flex Support", tags: ["cleanse", "inc_spd", "tm_boost"] },
            { role: "Optional Flex DPS", tags: ["hp_burn", "poison", "aoe_nuke"], dpsOnly: true }
          ] }
      ])
    },
    spider: {
      id: "spider", category: "dungeon", label: "Spider's Den",
      currentStage: account.progression_profile?.dungeons?.spider || (account.stage20_dungeons?.spider ? "Stage 20+" : "Not synced yet"),
      teams: build3Dungeon("spd", [
        { title: "Team #1: HP Burn + Turn Meter Control (Stage 20 / Hard)", subtitle: "HP Burn on spiderlings + Turn Meter drops prevent the Queen from ever healing.", tag: "HP Burn + TM",
          slots: [
            { role: "AoE HP Burn / Burn Carry", tags: ["hp_burn"] },
            { role: "Turn Meter Controller #1", tags: ["tm_control", "enemy_max_hp"] },
            { role: "Turn Meter / Dec SPD / Reset", tags: ["tm_control", "cd_reset", "dec_spd", "tm_boost"] },
            { role: "AoE Shield / Spiderling Control", tags: ["shield", "stun", "freeze", "provoke"] },
            { role: "Dec DEF / Weaken / Nuke", tags: ["aoe_dec_def", "weaken", "aoe_nuke"] }
          ] },
        { title: "Team #2: Fast Nuke / Enemy MAX HP Burst", subtitle: "AoE Dec DEF + Weaken + Enemy MAX HP / AoE Nukers for quick Spider 20 Silver farming.", tag: "Speed Silver",
          slots: [
            { role: "AoE Dec DEF + Weaken", tags: ["aoe_dec_def", "weaken", "dec_def"] },
            { role: "MAX HP / Heavy Nuker #1", tags: ["enemy_max_hp", "aoe_nuke"], dpsOnly: true },
            { role: "MAX HP / Heavy Nuker #2", tags: ["enemy_max_hp", "aoe_nuke", "hp_burn"], dpsOnly: true },
            { role: "TM Drop / Reset", tags: ["tm_control", "cd_reset", "tm_boost"] },
            { role: "Shield / Revive Safety", tags: ["shield", "revive", "heal"] }
          ] },
        { title: "Team #3: High-Sustain Shield + Burn Tank", subtitle: "Zero-wipe safe auto team when pushing higher Spider stages.", tag: "Safe Auto",
          slots: [
            { role: "AoE Shield Anchor", tags: ["shield", "ally_prot"] },
            { role: "Reviver / Cleanse", tags: ["revive", "cleanse", "heal"] },
            { role: "HP Burn / Reflect", tags: ["hp_burn", "weaken"], names: ["geomancer"] },
            { role: "TM Control / Dec SPD", tags: ["tm_control", "dec_spd", "tm_boost"] },
            { role: "Spiderling Nuke / Control", tags: ["aoe_nuke", "provoke", "freeze"] }
          ] }
      ])
    },
    fire_knight: {
      id: "fire_knight", category: "dungeon", label: "Fire Knight's Castle",
      currentStage: account.progression_profile?.dungeons?.fire_knight || (account.stage20_dungeons?.fire_knight ? "Stage 20+" : "Not synced yet"),
      teams: build3Dungeon("fk", [
        { title: "Team #1: Ally Attack + Turn Meter Lock (Stage 20 Standard)", subtitle: "Ally Attack cracks the 10-hit shield instantly; TM drop + Dec SPD locks Fire Knight at 0 TM.", tag: "Ally Atk + TM",
          slots: [
            { role: "Ally Attack Shield-Breaker", tags: ["ally_atk"] },
            { role: "Turn Meter Controller #1", tags: ["tm_control", "enemy_max_hp"] },
            { role: "Decrease SPD + Wave Clear", tags: ["dec_spd", "aoe_nuke"] },
            { role: "AoE Dec DEF + TM Boost", tags: ["aoe_dec_def", "tm_boost", "leech"] },
            { role: "Revive / Heal / Extra TM", tags: ["revive", "heal", "tm_control", "freeze"] }
          ] },
        { title: "Team #2: Multi-Hit + Freeze / Dec SPD Control (Hard-Ready Base)", subtitle: "Leans on Freeze, Dec SPD, and multi-hitters to break shields without relying solely on Ally Attack.", tag: "Freeze / Control",
          slots: [
            { role: "Freeze / Dec SPD Controller", tags: ["freeze", "dec_spd", "tm_control"] },
            { role: "Multi-Hit / TM Dropper", tags: ["tm_control", "weaken", "dec_def"] },
            { role: "Wave Clear Nuker", tags: ["aoe_nuke", "dec_spd"], dpsOnly: true },
            { role: "Speed / TM Booster", tags: ["tm_boost", "inc_spd", "aoe_dec_def"] },
            { role: "Revive / Shield Safety", tags: ["revive", "shield", "heal"] }
          ] },
        { title: "Team #3: Safe High-Sustain Shield-Breaker", subtitle: "Double sustain + Heal Reduction / Burn for reliable clears while building faster FK specialists.", tag: "Safe Auto",
          slots: [
            { role: "Reviver / Sustain #1", tags: ["revive", "heal", "veil"] },
            { role: "Heal / Cleanse / Shield", tags: ["heal", "cleanse", "shield", "inc_spd"] },
            { role: "Ally Attack / Multi-Hit", tags: ["ally_atk", "tm_control", "block_heal"] },
            { role: "Dec DEF / Weaken", tags: ["dec_def", "weaken", "poison"] },
            { role: "Boss DPS / Burn", tags: ["hp_burn", "enemy_max_hp", "aoe_nuke"], dpsOnly: true }
          ] }
      ])
    },
    ice_golem: {
      id: "ice_golem", category: "dungeon", label: "Ice Golem's Peak",
      currentStage: account.progression_profile?.dungeons?.ice_golem || (account.stage20_dungeons?.ice_golem ? "Stage 20+" : "Not synced yet"),
      teams: build3Dungeon("ig", [
        { title: "Team #1: Poison / HP Burn Safe Core (Skips Frigid Vengeance!)", subtitle: "Poisons & HP Burn tick the Ice Golem past HP thresholds WITHOUT triggering lethal counterattacks!", tag: "Zero-Wipe Burn/Poison",
          slots: [
            { role: "Poison Carry", tags: ["poison"] },
            { role: "HP Burn Carry", tags: ["hp_burn"] },
            { role: "Decrease ATK (Cuts Boss Nuke)", tags: ["dec_atk", "shield"] },
            { role: "Reviver / Veil / Heal", tags: ["revive", "veil", "heal"] },
            { role: "Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs", "shield"] }
          ] },
        { title: "Team #2: Double-Revive + Shield Wall (Hard Progression)", subtitle: "Maximum survival cushion to absorb Frigid Vengeance hits on higher Ice Golem stages.", tag: "Hard Wall",
          slots: [
            { role: "Primary Reviver", tags: ["revive", "heal"] },
            { role: "Secondary Reviver / Shield", tags: ["revive", "shield", "ally_prot"] },
            { role: "Decrease ATK + Debuffs", tags: ["dec_atk", "dec_def", "weaken"] },
            { role: "Burn / Poison Melter", tags: ["hp_burn", "poison"], dpsOnly: true },
            { role: "Wave Clearer", tags: ["aoe_nuke", "aoe_dec_def"], dpsOnly: true }
          ] },
        { title: "Team #3: Fast Wave Clear + Sustain Core", subtitle: "Speeds up Waves 1–2 with an AoE nuker while keeping a reviver ready for the boss.", tag: "Fast Stage 20",
          slots: [
            { role: "Fast Wave Nuker", tags: ["aoe_nuke"], dpsOnly: true },
            { role: "AoE Dec DEF / TM Boost", tags: ["aoe_dec_def", "tm_boost"] },
            { role: "Revive / Heal Safety", tags: ["revive", "heal", "cleanse"] },
            { role: "Poison / Burn Boss Finisher", tags: ["poison", "hp_burn"], dpsOnly: true },
            { role: "Shield / Dec ATK", tags: ["shield", "dec_atk", "ally_prot"] }
          ] }
      ])
    },
    iron_twins: {
      id: "iron_twins", category: "dungeon", label: "Iron Twins Fortress",
      currentStage: account.progression_profile?.dungeons?.iron_twins || "Not synced yet",
      teams: build3Dungeon("it", [
        { title: "Team #1: Block Damage Stage 15 Unlock (Ignores <40% Unkillable Bypass!)", subtitle: "Iron Twins ignores Unkillable under 40% HP — Block Damage (Demytha + Warcaster + CD Reset) + Geomancer + Dec SPD locks Stage 15 on all affinities!", tag: "Stage 15 Unlock",
          slots: [
            { role: "Block Damage Anchor #1", tags: ["block_damage"], names: ["demytha", "helicath", "roshcard the tower"] },
            { role: "Block Damage Anchor #2", tags: ["block_damage", "buff_extend"], names: ["warcaster", "demytha", "alaz"] },
            { role: "CD Reset / Speed Support", tags: ["cd_reset", "inc_spd", "tm_boost"], names: ["pain keeper", "renegade", "kymar", "yumeko"] },
            { role: "HP Burn Reflect Boss Melter", tags: ["hp_burn", "weaken"], names: ["geomancer"] },
            { role: "Decrease SPD (Stops Turn Stacking)", tags: ["dec_spd", "dec_atk", "cleanse"], names: ["kurzad deepheart", "stag knight", "thor faehammer"] }
          ] },
        { title: "Team #2: Traditional Geo + Dec SPD + High-Sustain", subtitle: "No speed-tune required — strong for Stages 11–14 while booking your Block Damage core.", tag: "Traditional Auto",
          slots: [
            { role: "Geomancer / HP Burn Carry", tags: ["hp_burn"], names: ["geomancer"] },
            { role: "Decrease SPD", tags: ["dec_spd"] },
            { role: "Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs", "heal"] },
            { role: "Reviver / High-RES Sustain", tags: ["revive", "heal", "veil"] },
            { role: "Shield / Dec ATK / Ally Prot", tags: ["shield", "dec_atk", "ally_prot"] }
          ] },
        { title: "Team #3: Double-Sustain + Burn/Poison Endurance", subtitle: "Slow-and-steady backup team for off-affinity days when Geo or Dec SPD struggles.", tag: "Endurance",
          slots: [
            { role: "Reviver #1", tags: ["revive", "heal"] },
            { role: "Reviver / Shield #2", tags: ["revive", "shield", "inc_spd"] },
            { role: "Decrease ATK + Debuffs", tags: ["dec_atk", "dec_spd"] },
            { role: "HP Burn / Poison #1", tags: ["hp_burn", "poison"], dpsOnly: true },
            { role: "Cleanse / Heal", tags: ["cleanse", "heal", "leech"] }
          ] }
      ])
    },
    sand_devil: {
      id: "sand_devil", category: "dungeon", label: "Sand Devil's Necropolis",
      currentStage: account.progression_profile?.dungeons?.sand_devil || "Not synced yet",
      teams: build3Dungeon("sd", [
        { title: "Team #1: Revive + HP Burn / Max HP Core (Post-Feast Recovery)", subtitle: "Survives Al-Naemeh's Feast of Souls nuke with Revive/Shield, then burns him while asleep.", tag: "Best Core",
          slots: [
            { role: "Tanky Reviver Anchor", tags: ["revive", "heal"], names: ["godseeker aniri", "dorothy gale", "rector drath", "tagoar"] },
            { role: "HP Burn / Enemy MAX HP", tags: ["hp_burn", "enemy_max_hp"], dpsOnly: true },
            { role: "Decrease SPD / Dec ATK", tags: ["dec_spd", "dec_atk"] },
            { role: "Sleep / Cleanse / Block Debuffs", tags: ["sleep", "cleanse", "block_debuffs", "heal"] },
            { role: "Shield / Secondary Sustain", tags: ["shield", "revive", "heal", "veil"] }
          ] },
        { title: "Team #2: Double-Revive + Poison/Burn Grind", subtitle: "Safer progression lineup for Stages 15–20 without Godseeker Aniri.", tag: "Safe Progression",
          slots: [
            { role: "Reviver #1", tags: ["revive", "heal"] },
            { role: "Reviver #2 (Veil / Speed)", tags: ["revive", "veil", "inc_spd"] },
            { role: "HP Burn / Poison #1", tags: ["hp_burn", "poison"], dpsOnly: true },
            { role: "Decrease ATK + Weaken", tags: ["dec_atk", "weaken", "dec_def"] },
            { role: "Shield / Heal Support", tags: ["shield", "heal", "cleanse"] }
          ] },
        { title: "Team #3: Speed-Burst / Block Damage Variant", subtitle: "Uses Block Damage + High DPS to bypass early Sand Devil nuke cycles.", tag: "BD Variant",
          slots: [
            { role: "Block Damage / Unkillable", tags: ["block_damage", "unkillable"] },
            { role: "Cleanse / Heal", tags: ["cleanse", "heal"] },
            { role: "HP Burn Carry", tags: ["hp_burn", "weaken"], dpsOnly: true },
            { role: "Primary DPS / Max HP", tags: ["enemy_max_hp", "aoe_nuke", "poison"], dpsOnly: true },
            { role: "Revive Backup", tags: ["revive", "shield"] }
          ] }
      ])
    },
    phantom_shogun: {
      id: "phantom_shogun", category: "dungeon", label: "Phantom Shogun's Grove",
      currentStage: account.progression_profile?.dungeons?.phantom_shogun || "Not synced yet",
      teams: build3Dungeon("ps", [
        { title: "Team #1: High-Awakening Soul + Cleanse Core", subtitle: "Higher total Awakening ★ keeps the Shade Counter low; Cleanse clears Enfeeble before nukes.", tag: "Soul + Cleanse", preferHighAwakening: true,
          slots: [
            { role: "Team Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs"] },
            { role: "Reviver / Heal Support", tags: ["revive", "heal", "veil"] },
            { role: "Enfeeble-Safe Burn / Poison", tags: ["hp_burn", "poison"] },
            { role: "High-Soul DPS / Debuffer", tags: ["aoe_nuke", "dec_def", "weaken", "enemy_max_hp"], dpsOnly: true },
            { role: "High-Soul Support / Shield", tags: ["shield", "inc_spd", "tm_boost", "heal"] }
          ] },
        { title: "Team #2: Max-Blessing ★ Shade-Lock Squad", subtitle: "Prioritizes your highest-awakened champions to suppress Shade Counter stacks effortlessly.", tag: "Max Souls ★", preferHighAwakening: true,
          slots: [
            { role: "High-Soul Anchor #1", tags: ["revive", "heal", "cleanse", "shield"] },
            { role: "High-Soul Anchor #2", tags: ["cleanse", "heal", "dec_atk", "shield"] },
            { role: "High-Soul Carry #1", tags: ["hp_burn", "poison", "aoe_nuke"], dpsOnly: true },
            { role: "High-Soul Carry #2", tags: ["poison", "weaken", "dec_def", "aoe_nuke"], dpsOnly: true },
            { role: "High-Soul Flex", tags: ["tm_boost", "inc_spd", "ally_atk", "dec_spd"] }
          ] },
        { title: "Team #3: Enfeeble-Proof Poison/Burn Sustain", subtitle: "Poisons & HP Burn still land damage reliably around Enfeeble while double-sustain holds the line.", tag: "Safe Auto",
          slots: [
            { role: "Cleanse / Heal #1", tags: ["cleanse", "heal"] },
            { role: "Reviver #2", tags: ["revive", "veil", "heal"] },
            { role: "HP Burn Carry", tags: ["hp_burn"], dpsOnly: true },
            { role: "Poison Carry", tags: ["poison", "dec_atk"], dpsOnly: true },
            { role: "Shield / Ally Protect", tags: ["shield", "ally_prot", "inc_spd"] }
          ] }
      ])
    }
  };

  return {
    activities: {
      demon_lord: { id: "demon_lord", category: "clan_boss", label: "Demon Lord", currentStage: account.progression_profile?.cb_keys_per_day || "UNM / NM", teams: dlTeams },
      hydra: { id: "hydra", category: "clan_boss", label: "Hydra (3 Non-Overlapping)", currentStage: account.progression_profile?.hydra_status || "Weekly 3-Team", teams: hydraTeams },
      chimera: { id: "chimera", category: "clan_boss", label: "Chimera", currentStage: account.progression_profile?.chimera_status || "Weekly Trials", teams: chimeraTeams },
      ...dungeonActivities
    }
  };
}

export function evaluateLiveBookRoi(db, account, buildPriorities, teamComposer) {
  const tomesByRarity = {
    Rare: Number(account.books_rare ?? 0),
    Epic: Number(account.books_epic ?? 0),
    Legendary: Number(account.books_leg ?? 0),
    Mythical: Number(account.books_myth ?? 0)
  };
  const tomesKnown = Boolean(account.tomes_synced_live || account.manual_bank_verified?.tomes);

  // Detect pinned/pending Speed-Tune Guard & active book_roi_queue champions (e.g. Demytha, Warcaster!)
  const pendingBookQueueMap = new Map();
  for (const b of (db.book_roi_queue || [])) {
    if (!b || b.done || !b.champion) continue;
    pendingBookQueueMap.set(String(b.champion).trim().toLowerCase(), b);
  }
  const ownedUnmEnablers = new Set();
  for (const tpl of (teamComposer?.demonLord?.ownedTemplates || [])) {
    if (tpl.id === "double-ally-protect") continue;
    for (const m of (tpl.lineup || [])) {
      if (m.isEnabler && m.cdBooksLeft > 0) ownedUnmEnablers.add(String(m.name).trim().toLowerCase());
    }
  }

  const poolMap = new Map();
  for (const c of [...(db.roster_champions || []), ...(db.build_candidates || []).slice(0, 40)]) {
    if (!c || !c.name) continue;
    if (!["Epic", "Legendary", "Mythical"].includes(c.rarity)) continue;
    const key = String(c.name).trim().toLowerCase();
    const existing = poolMap.get(key);
    if (!existing || Number(c.rank || 0) > Number(existing.rank || 0)) poolMap.set(key, c);
  }

  const bpMap = new Map((buildPriorities?.candidates || []).map(c => [String(c.name).trim().toLowerCase(), c]));
  const rows = [];
  for (const c of poolMap.values()) {
    const key = String(c.name).trim().toLowerCase();
    const queueEntry = pendingBookQueueMap.get(key) || null;
    const isSpeedTunePending = Boolean(queueEntry || ownedUnmEnablers.has(key));

    const booksTotal = Number(c.books_total || 0);
    const booksLeft = c.books_left !== undefined ? Number(c.books_left) : Math.max(0, booksTotal - Number(c.books_invested || 0));
    const cdLeft = Number(c.cooldown_books_left || 0);
    const a2Cd = Number(c.a2_cd_left || 0);
    const a3Cd = Number(c.a3_cd_left || 0);
    const skillDetails = Array.isArray(c.skill_cd_details) ? c.skill_cd_details : [];

    // Keep Speed-Tune / Book Queue pending champs even if booksTotal wasn't synced yet!
    if (booksTotal > 0 && booksLeft === 0 && !queueEntry) continue;
    if (booksTotal === 0 && !isSpeedTunePending) continue;

    const effectiveCdLeft = cdLeft > 0 ? cdLeft : (queueEntry ? Math.max(1, Number(queueEntry.needed || 1) - Number(queueEntry.spent || 0)) : 0);
    const unlocks = teamComposer?.champUnlockMap?.get(key) || [];
    const bpInfo = bpMap.get(key);
    const rank = Number(c.rank || 0);
    const isBuilt = rank >= 6;
    const isFiveStar = rank === 5;
    const isUnbuiltVault = rank <= 4 && !unlocks.length && !isSpeedTunePending;
    const owned = tomesByRarity[c.rarity] ?? 0;

    // Cooldown-only ROI score: built 6*s + Speed-Tune pending enablers dominate; unbuilt 4* vault champs are penalized!
    let roi = 0;
    if (effectiveCdLeft === 0) roi = 12;
    else if (effectiveCdLeft === 1) roi = 56;
    else if (effectiveCdLeft === 2) roi = 46;
    else if (effectiveCdLeft === 3) roi = 36;
    else roi = 24;

    if (isSpeedTunePending) roi += 35;
    if (isBuilt) roi += 24;
    else if (isFiveStar) roi += 10;
    else if (isUnbuiltVault) roi -= 32; // Suppress unbuilt 4* vault champs like Jizoh!

    if (unlocks.length > 0) roi += 18;
    if (bpInfo && bpInfo.score >= 55) roi += 12;
    else if (bpInfo && bpInfo.score >= 40) roi += 6;
    if (c.rarity === "Epic") roi += 5;

    const eligibleToBookNow = isSpeedTunePending || isBuilt || unlocks.length > 0 || (bpInfo && bpInfo.score >= 40);
    const cdDisplay = skillDetails.length > 0
      ? skillDetails.join(" • ")
      : (queueEntry ? queueEntry.breakpoint : `${effectiveCdLeft} CD`);

    let action = "";
    let badgeClass = "info";
    if (effectiveCdLeft === 0) {
      action = "STOP BOOKING — All Cooldown Breakpoints Hit ✓";
      badgeClass = "muted";
    } else if (!eligibleToBookNow) {
      action = `HOLD TOMES (Unbuilt ${rank}★ Vault — Build or Unlock Role First)`;
      badgeClass = "muted";
    } else if (!tomesKnown) {
      action = `Target ${effectiveCdLeft} CD Tome${effectiveCdLeft > 1 ? "s" : ""} (Sync/Enter Tomes)`;
      badgeClass = "info";
    } else if (owned >= effectiveCdLeft) {
      action = `BOOK TO COOLDOWN NOW (${effectiveCdLeft} CD / ${booksLeft || effectiveCdLeft} tot • Have ${owned})`;
      badgeClass = "pass";
    } else if (owned >= 1) {
      action = `PARTIAL PROGRESS (${effectiveCdLeft} CD needed • Have ${owned} — Wait for PR CvC or UNM unlock)`;
      badgeClass = "gold";
    } else {
      action = `SAVE FOR COOLDOWN (${effectiveCdLeft} CD needed • Have 0)`;
      badgeClass = "info";
    }

    rows.push({
      name: c.name,
      rarity: c.rarity,
      rank,
      level: Number(c.level || 0),
      booksTotal,
      booksLeft: booksLeft || effectiveCdLeft,
      cdLeft: effectiveCdLeft,
      a2CdLeft: a2Cd,
      a3CdLeft: a3Cd,
      cdDisplay,
      isSpeedTunePending,
      tomesOwned: tomesKnown ? owned : null,
      unlocks: [
        ...(queueEntry ? [`Queue: ${queueEntry.breakpoint}`] : []),
        ...unlocks.map(u => u.label)
      ],
      action,
      badgeClass,
      roi: Math.max(0, Math.min(100, roi))
    });
  }

  // Always pin Speed-Tune Guard / Book Queue pending champions BEFORE slicing!
  rows.sort((a, b) => {
    if (a.isSpeedTunePending !== b.isSpeedTunePending) return a.isSpeedTunePending ? -1 : 1;
    if (b.roi !== a.roi) return b.roi - a.roi;
    return a.cdLeft - b.cdLeft;
  });
  return {
    tomesKnown,
    tomesByRarity,
    targets: rows.slice(0, 15)
  };
}

export function evaluateRosterBreadth(db, teamComposer = null) {
  const all = [...(db.roster_champions || []), ...(db.build_candidates || [])];
  const dedup = new Map();
  for (const c of all) {
    if (!c || !c.name) continue;
    const id = String(c.champ_id || `${c.name}_${c.rank}_${c.level}`);
    if (!dedup.has(id)) dedup.set(id, c);
  }
  const champs = [...dedup.values()];
  const sixStars = champs.filter(c => Number(c.rank || 0) >= 6);
  const hasTag = (c, list) => {
    const s = new Set([...(c.kit_tags || []), ...(c.role_tags || [])]);
    return list.some(t => s.has(t));
  };

  // Hydra 18-champ (3 teams) breadth
  const hydraRoles = [
    { label: "Revivers (3 teams)", count: sixStars.filter(c => hasTag(c, ["revive"])).length, target: 3 },
    { label: "Block Buffs (3 teams)", count: sixStars.filter(c => hasTag(c, ["block_buffs"])).length, target: 3 },
    { label: "Decay Provokers (3 teams)", count: sixStars.filter(c => hasTag(c, ["provoke"])).length, target: 3 },
    { label: "Hex Amplifiers (3 teams)", count: sixStars.filter(c => hasTag(c, ["hex"])).length, target: 3 },
    { label: "Cleansers / Veil (3 teams)", count: sixStars.filter(c => hasTag(c, ["cleanse", "veil", "block_debuffs"])).length, target: 3 },
    { label: "Primary DPS (2/team = 6)", count: sixStars.filter(c => String(c.role || "").toLowerCase() === "attack" || hasTag(c, ["enemy_max_hp", "aoe_hp_burn", "hp_burn"])).length, target: 6 }
  ];

  // Tag Team Arena 12-champ (3 teams) breadth
  const tagRoles = [
    { label: "Speed / TM Boosters", count: sixStars.filter(c => hasTag(c, ["tm_boost", "inc_spd"])).length, target: 3 },
    { label: "Revivers / Tank Anchors", count: sixStars.filter(c => hasTag(c, ["revive", "shield", "ally_protect"])).length, target: 3 },
    { label: "Crowd Control / Strip / Lockout", count: sixStars.filter(c => hasTag(c, ["crowd_control", "buff_strip", "skill_lockout", "fear"])).length, target: 3 },
    { label: "AoE Nukers / Closers", count: sixStars.filter(c => String(c.role || "").toLowerCase() === "attack" || hasTag(c, ["aoe_nuke"])).length, target: 3 }
  ];

  // Faction Wars (all 15 factions)
  const factionRows = ALL_FACTIONS.map(fac => {
    const fNorm = normFactionName(fac);
    const matches = champs.filter(c =>
      normFactionName(c.faction) === fNorm ||
      (c.role_tags || []).some(t => normFactionName(t) === fNorm)
    );
    const c6 = matches.filter(c => Number(c.rank || 0) >= 6).length;
    const c5 = matches.filter(c => Number(c.rank || 0) === 5 && Number(c.level || 0) >= 50).length;
    const status = c6 >= 3 ? "CRYPT READY" : (c6 + c5 >= 3 ? "IN PROGRESS" : "THIN");
    const badgeClass = c6 >= 3 ? "pass" : (c6 + c5 >= 3 ? "gold" : "muted");
    return { faction: fac, sixStars: c6, fiveStars: c5, totalUsable: c6 + c5, status, badgeClass };
  });

  return {
    totalSixStars: sixStars.length,
    hydraReadyPct: Math.min(100, Math.round((sixStars.length / 18) * 100)),
    tagReadyPct: Math.min(100, Math.round((sixStars.length / 12) * 100)),
    ownsMithrala: Boolean(teamComposer?.ownsMithrala),
    hydraPhase: teamComposer?.hydra?.phase || null,
    hydraRoles,
    tagRoles,
    factionRows,
    factionsReady: factionRows.filter(f => f.status === "CRYPT READY").length
  };
}

// Affinity-Aware & Condition-Restricted Event Team Builder (e.g. Dragon Turn Attack — Epics Only + Stage 20 Magic!)
const DUNGEON_STAGE_AFFINITIES = {
  dragon: [
    { id: "s20", label: "Stage 20 Normal", affinity: "Magic", isDefault: true, note: "Best Fusion/Event PPE (1.113 DT PPE) — Magic boss (Spirit = Strong, Force = Weak!)" },
    { id: "s16", label: "Stage 16 Normal", affinity: "Void", note: "Void boss (0 weak hits for any affinity)" },
    { id: "s24", label: "Stage 24 Normal", affinity: "Spirit", note: "Spirit boss (Force = Strong, Magic = Weak)" },
    { id: "s25", label: "Stage 25 Normal", affinity: "Magic", note: "Magic boss (Spirit = Strong, Force = Weak)" },
    { id: "h1",  label: "Hard Stage 1", affinity: "Spirit", note: "Hard 1 Spirit boss (Force = Strong, Magic = Weak)" },
    { id: "h5",  label: "Hard Stage 5", affinity: "Spirit", note: "Hard 5 Spirit boss (Force = Strong, Magic = Weak)" },
    { id: "h10", label: "Hard Stage 10", affinity: "Force", note: "Hard 10 Force boss (Magic = Strong, Spirit = Weak)" }
  ],
  spider: [
    { id: "s20", label: "Stage 20 Normal", affinity: "Spirit", isDefault: true, note: "Best Spider PPE — Spirit boss (Force = Strong, Magic = Weak!)" },
    { id: "s10", label: "Stage 10 Normal (Anomaly)", affinity: "Magic", note: "Spider Tourney PPE anomaly — Magic boss (Spirit = Strong)" },
    { id: "s24", label: "Stage 24 Normal", affinity: "Magic", note: "Magic boss (Spirit = Strong, Force = Weak)" },
    { id: "s25", label: "Stage 25 Normal", affinity: "Force", note: "Force boss (Magic = Strong, Spirit = Weak)" },
    { id: "h1",  label: "Hard Stage 1", affinity: "Magic", note: "Hard 1 Magic boss (Spirit = Strong)" },
    { id: "h10", label: "Hard Stage 10", affinity: "Void", note: "Hard 10 Void boss (neutral)" }
  ],
  fire_knight: [
    { id: "s20", label: "Stage 20 Normal", affinity: "Force", isDefault: true, note: "Best FK PPE — Force boss (Magic = Strong, Spirit = Weak!)" },
    { id: "s16", label: "Stage 16 Normal", affinity: "Spirit", note: "Spirit boss (Force = Strong, Magic = Weak)" },
    { id: "s24", label: "Stage 24 Normal", affinity: "Spirit", note: "Spirit boss (Force = Strong, Magic = Weak)" },
    { id: "s25", label: "Stage 25 Normal", affinity: "Magic", note: "Magic boss (Spirit = Strong, Force = Weak)" },
    { id: "h1",  label: "Hard Stage 1", affinity: "Force", note: "Hard 1 Force boss (Magic = Strong, Freeze drops shield)" }
  ],
  ice_golem: [
    { id: "s20", label: "Stage 20 Normal", affinity: "Void", isDefault: true, note: "Best IG PPE — Void boss (0 weak hits for any affinity!)" },
    { id: "s16", label: "Stage 16 Normal", affinity: "Force", note: "Force boss (Magic = Strong, Spirit = Weak)" },
    { id: "s24", label: "Stage 24 Normal", affinity: "Magic", note: "Magic boss (Spirit = Strong, Force = Weak)" },
    { id: "s25", label: "Stage 25 Normal", affinity: "Spirit", note: "Spirit boss (Force = Strong, Magic = Weak)" },
    { id: "h1",  label: "Hard Stage 1", affinity: "Force", note: "Hard 1 Force boss (Magic = Strong)" }
  ]
};

function getAffinityMatchup(champAffinity, bossAffinity) {
  const c = String(champAffinity || "").toLowerCase();
  const b = String(bossAffinity || "").toLowerCase();
  if (!c || !b || c === "void" || b === "void" || c === b) {
    return { status: "NEUTRAL", badge: "Neutral", cls: "muted", scoreDelta: 6, note: "0% weak-hit risk" };
  }
  // Raid triangle: Magic > Spirit > Force > Magic (Strong = champ beats boss)
  const strong = (c === "spirit" && b === "magic") || (c === "force" && b === "spirit") || (c === "magic" && b === "force");
  if (strong) {
    return { status: "STRONG", badge: "Strong ✓", cls: "pass", scoreDelta: 18, note: "+15% Crit Rate, +30% Damage, 0% weak hits" };
  }
  return { status: "WEAK", badge: "Weak (35% glance)", cls: "fail", scoreDelta: -22, note: "-15% Crit Rate & 35% weak-hit chance (debuffs can glance!)" };
}

export function evaluateEventRestrictedTeams(db, activeEvents = [], stageOverrides = {}) {
  const poolMap = new Map();
  for (const c of [...(db.roster_champions || []), ...(db.build_candidates || [])]) {
    if (!c || !c.name) continue;
    const k = String(c.name).trim().toLowerCase();
    const prev = poolMap.get(k);
    const sc = Number(c.rank || 0) * 1000 + Number(c.level || 0) * 10 + Number(c.equipped_gear_count || 0);
    const psc = prev ? (Number(prev.rank || 0) * 1000 + Number(prev.level || 0) * 10 + Number(prev.equipped_gear_count || 0)) : -1;
    if (!prev || sc > psc) poolMap.set(k, c);
  }
  const fullBox = [...poolMap.values()];
  const getTags = (c) => new Set([...(c.kit_tags || []), ...(c.role_tags || [])].map(t => String(t).toLowerCase()));

  const results = [];
  for (const ev of (activeEvents || [])) {
    const nm = String(ev.name || "");
    const low = nm.toLowerCase();
    if (ev.category !== "DT_TOURNEY" && !/\bcondition\s*:/i.test(nm) && !/turn attack/i.test(nm)) continue;

    const dng = extractDungeonFromEventName(nm);
    const stageList = DUNGEON_STAGE_AFFINITIES[dng.key];
    if (!stageList) continue;

    const isTurnAttack = /turn attack|\bta\s+/i.test(nm);
    const restrictions = [];
    let reqRarity = null;
    let reqAffinity = null;
    let reqRole = null;
    let reqFaction = null;

    if (/\bepics?\b/i.test(nm)) { reqRarity = "Epic"; restrictions.push("Epics Only"); }
    else if (/\brares?\b/i.test(nm)) { reqRarity = "Rare"; restrictions.push("Rares Only"); }
    else if (/\blegendar(?:y|ies)\b/i.test(nm)) { reqRarity = "Legendary"; restrictions.push("Legendaries Only"); }

    const affMatch = nm.match(/\b(magic|force|spirit|void)\s+(?:only|champs?|champions?)\b/i);
    if (affMatch) { reqAffinity = affMatch[1][0].toUpperCase() + affMatch[1].slice(1).toLowerCase(); restrictions.push(`${reqAffinity} Only`); }

    const roleMatch = nm.match(/\b(attack|defense|hp|support)\s+(?:only|champs?|champions?)\b/i);
    if (roleMatch) { reqRole = roleMatch[1]; restrictions.push(`${reqRole} Only`); }

    const knownFactions = [
      "Banner Lords", "High Elves", "Sacred Order", "Barbarians", "Ogryn Tribes", "Lizardmen",
      "Skinwalkers", "Orcs", "Demonspawn", "Undead Hordes", "Dark Elves", "Knight Revenant",
      "Dwarves", "Shadowkin", "Sylvan Watchers", "Argonites"
    ];
    for (const fac of knownFactions) {
      if (low.includes(fac.toLowerCase())) { reqFaction = fac; restrictions.push(`${fac} Only`); break; }
    }

    // Only build a special event team card if this tournament has a restriction OR is a Turn Attack speed-clear event!
    if (restrictions.length === 0 && !isTurnAttack) continue;

    const evKey = `${dng.key}::${ev.event_id || nm.slice(0, 24)}`;
    const chosenStageId = stageOverrides?.[evKey] || "s20";
    const stageSpec = stageList.find(s => s.id === chosenStageId) || stageList[0];

    const eligible = fullBox.filter(c => {
      if (reqRarity && String(c.rarity || "").toLowerCase() !== reqRarity.toLowerCase()) return false;
      if (reqAffinity && String(c.affinity || "").toLowerCase() !== reqAffinity.toLowerCase()) return false;
      if (reqRole && String(c.role || "").toLowerCase() !== reqRole.toLowerCase()) return false;
      if (reqFaction && !normFactionName(c.faction).includes(normFactionName(reqFaction))) return false;
      return true;
    });

    const slotsByDungeon = {
      dragon: [
        { role: "AoE Dec DEF + Speed / TM", tags: ["aoe_dec_def", "dec_def", "tm_boost", "inc_spd"] },
        { role: "Boss Killer (Poison / Burn / Max HP)", tags: ["poison", "hp_burn", "aoe_hp_burn", "enemy_max_hp"], dpsOnly: true },
        { role: isTurnAttack ? "Fast Wave Nuker #1" : "Primary Wave Nuker", tags: ["aoe_nuke", "enemy_max_hp", "ally_attack"], dpsOnly: true },
        { role: isTurnAttack ? "Burst DPS / Ally Attack / Debuffer" : "Secondary DPS / Poison", tags: ["ally_attack", "poison", "weaken", "aoe_nuke", "hp_burn"], dpsOnly: true },
        { role: "Reviver / Cleanse / Sustain Anchor", tags: ["revive", "cleanse", "block_debuffs", "heal", "shield"] }
      ],
      spider: [
        { role: "AoE HP Burn / Max HP", tags: ["aoe_hp_burn", "hp_burn", "enemy_max_hp"] },
        { role: "AoE Dec DEF / Weaken", tags: ["aoe_dec_def", "weaken", "hex"] },
        { role: "Turn Meter Control", tags: ["tm_control", "dec_spd", "tm_boost"] },
        { role: "Secondary Nuke / Burn / Reset", tags: ["enemy_max_hp", "cd_reset", "aoe_nuke", "hp_burn"] },
        { role: "Shield / Revive / Tank", tags: ["shield", "revive", "block_damage", "heal"] }
      ],
      fire_knight: [
        { role: "Multi-Hit / Ally Attack (Shield)", tags: ["ally_attack", "counterattack", "reflect_dmg", "dec_spd"] },
        { role: "Turn Meter Drop + Dec SPD", tags: ["tm_control", "dec_spd", "tm_boost"] },
        { role: "AoE Dec DEF / Wave Clear", tags: ["aoe_dec_def", "aoe_nuke", "weaken"] },
        { role: "Boss DPS / Heal Reduction", tags: ["enemy_max_hp", "poison", "aoe_nuke", "weaken"] },
        { role: "Revive / Cleanse / Sustain", tags: ["revive", "heal", "cleanse", "shield"] }
      ],
      ice_golem: [
        { role: "Poison / HP Burn (Safe Boss Kills)", tags: ["poison", "aoe_hp_burn", "hp_burn"] },
        { role: "Block Revive / Wave Clear", tags: ["block_revive", "aoe_nuke", "aoe_dec_def"] },
        { role: "Decrease ATK + Debuffs", tags: ["dec_atk", "aoe_dec_def", "weaken"] },
        { role: "Cleanse / Block Debuffs", tags: ["cleanse", "block_debuffs", "heal"] },
        { role: "Reviver / Shield Anchor", tags: ["revive", "shield", "ally_prot", "heal"] }
      ]
    };

    const slots = slotsByDungeon[dng.key] || slotsByDungeon.dragon;
    const used = new Set();
    const members = [];

    for (const sl of slots) {
      let best = null;
      let bestScore = -9999;
      let bestMatched = [];
      let bestAff = null;

      for (const c of eligible) {
        const cn = String(c.name).trim().toLowerCase();
        if (used.has(cn)) continue;
        const tg = getTags(c);
        const matched = (sl.tags || []).filter(t => tg.has(t));
        const aff = getAffinityMatchup(c.affinity, stageSpec.affinity);

        let sc = 0;
        sc += matched.length * 24;
        if (matched.length === 0) sc -= 24;
        if (sl.dpsOnly && !(String(c.role || "").toLowerCase() === "attack" || tg.has("aoe_nuke") || tg.has("poison") || tg.has("hp_burn") || tg.has("enemy_max_hp"))) sc -= 20;

        // Affinity weighting: pure healers/revivers aren't punished as hard for weak affinity since heals/revives don't glance!
        const isSupportOnly = (tg.has("revive") || tg.has("heal") || tg.has("cleanse") || tg.has("block_damage")) && !sl.dpsOnly && !matched.some(t => ["aoe_dec_def", "dec_def", "poison", "hp_burn", "weaken"].includes(t));
        sc += (aff.status === "WEAK" && isSupportOnly) ? -4 : aff.scoreDelta;

        const rank = Number(c.rank || 0);
        if (rank >= 6) sc += 28;
        else if (rank === 5) sc += 12;
        else if (rank === 4) sc += 3;
        else sc -= 8;

        if (c.masteries_done) sc += 7;
        if (Number(c.equipped_gear_count || 0) >= 6) sc += 6;
        if (isTurnAttack && (tg.has("aoe_dec_def") || tg.has("aoe_nuke") || tg.has("ally_attack") || tg.has("poison") || tg.has("enemy_max_hp"))) sc += 6;
        if (Number(c.awakening || 0) > 0) sc += Math.min(6, Number(c.awakening) * 2);

        if (sc > bestScore) {
          bestScore = sc;
          best = c;
          bestMatched = matched;
          bestAff = aff;
        }
      }

      if (best) {
        used.add(String(best.name).trim().toLowerCase());
        const rank = Number(best.rank || 0);
        const gear = Number(best.equipped_gear_count || 0);
        const maxSlots = Number(best.max_gear_slots || (Number(best.ascension || 0) >= 6 ? 9 : Number(best.ascension || 0) >= 5 ? 8 : rank >= 4 ? 7 : 6));
        const flags = [];
        if (rank < 6) flags.push({ label: `${rank}★ L${best.level || 1}`, cls: "warn" });
        else if (!best.masteries_done) flags.push({ label: "Needs Mino 15", cls: "info" });
        if (gear < maxSlots) flags.push({ label: `${gear}/${maxSlots} Gear`, cls: "muted" });
        if (flags.length === 0) flags.push({ label: "READY ✓", cls: "pass" });

        const isFiller = bestMatched.length === 0;
        members.push({
          name: best.name,
          rarity: best.rarity,
          affinity: best.affinity || "",
          rank,
          level: Number(best.level || 1),
          roleLabel: isFiller ? `Slot Unfilled (Need ${sl.role}) — Best Eligible Filler` : sl.role,
          isFiller,
          matchedTags: bestMatched.map(formatTagLabel),
          affinityMatch: bestAff,
          flags
        });
      }
    }

    const strongCount = members.filter(m => m.affinityMatch?.status === "STRONG").length;
    const weakCount = members.filter(m => m.affinityMatch?.status === "WEAK").length;
    results.push({
      eventKey: evKey,
      eventName: nm,
      dungeonKey: dng.key,
      dungeonLabel: dng.label,
      isTurnAttack,
      restrictions,
      restrictionLabel: restrictions.length > 0 ? restrictions.join(" • ") : "Open Roster (Fastest Turn Count)",
      stageSpec,
      stageOptions: stageList,
      eligibleCount: eligible.length,
      eligibleSixStars: eligible.filter(c => Number(c.rank || 0) >= 6).length,
      strongCount,
      weakCount,
      affinityAdvice: weakCount === 0
        ? `Zero weak-affinity debuffers against ${stageSpec.label} (${stageSpec.affinity}) ✓ (${strongCount} Strong affinity!).`
        : `${weakCount} weak-affinity champ${weakCount > 1 ? "s" : ""} included due to roster depth — watch for 35% weak hits against ${stageSpec.label} (${stageSpec.affinity}), or switch to a neutral/favorable stage above!`,
      members
    });
  }
  return results;
}

export function evaluateTagAudit(db) {
  const all = [...(db.roster_champions || []), ...(db.build_candidates || [])];
  const byName = new Map();
  const scoreCopy = (c) =>
    Number(c.rank || 0) * 10000
    + Number(c.level || 0) * 100
    + Number(c.equipped_gear_count || 0) * 10
    + (c.kit_tags?.length || 0);
  for (const c of all) {
    if (!c || !c.name) continue;
    const k = String(c.name).trim().toLowerCase();
    const prev = byName.get(k);
    if (!prev || scoreCopy(c) > scoreCopy(prev)) byName.set(k, c);
  }
  const rows = [...byName.values()]
    .filter(c => ["Rare", "Epic", "Legendary", "Mythical"].includes(c.rarity))
    .map(c => {
      const tags = Array.isArray(c.kit_tags) ? c.kit_tags : [];
      const rank = Number(c.rank || 0);
      const asc = Number(c.ascension || 0);
      const maxGearSlots = Number(c.max_gear_slots || (asc >= 6 ? 9 : asc >= 5 ? 8 : rank >= 4 ? 7 : 6));
      return {
        name: c.name,
        rarity: c.rarity,
        role: c.role || "Unknown",
        rank,
        tagCount: tags.length,
        tags,
        multCount: (c.multipliers || []).length,
        multipliers: Array.isArray(c.multipliers) ? c.multipliers : [],
        rawSkillEffects: Array.isArray(c.raw_skill_effects) ? c.raw_skill_effects : [],
        equippedGear: Number(c.equipped_gear_count || 0),
        maxGearSlots,
        missingTags: tags.length === 0
      };
    })
    .sort((a, b) => Number(b.missingTags) - Number(a.missingTags) || b.rank - a.rank || a.name.localeCompare(b.name));

  const missingCount = rows.filter(r => r.missingTags).length;
  return {
    totalAudited: rows.length,
    withTags: rows.length - missingCount,
    missingCount,
    coveragePct: rows.length > 0 ? Math.round(((rows.length - missingCount) / rows.length) * 100) : 0,
    rows
  };
}

export function buildAutoFilledRoadmap(plan) {
  const nextSix = (plan.buildPriorities?.candidates || []).slice(0, 5).map(c => c.name);
  const minoOrder = (plan.energy?.minoQueue || []).slice(0, 5).map(c => c.name);
  const bookTargets = (plan.bookRoi?.targets || [])
    .filter(t => t.cdLeft > 0)
    .slice(0, 5)
    .map(t => ({
      champion: t.name,
      tier: t.rarity,
      breakpoint: `${t.cdLeft} Cooldown Tome${t.cdLeft > 1 ? "s" : ""} (${t.booksLeft} total)`,
      needed: t.cdLeft,
      spent: 0,
      done: false,
      reason: t.unlocks?.length ? t.unlocks.join(" • ") : `High ROI cooldown breakpoint (${t.rank}★)`
    }));
  return { nextSix, minoOrder, bookTargets };
}

export function evaluateLiveBossAndQuestDynamics(db, account, energy, utc, liveCbKeys, unlocked) {
  const cp = db.live_clan_progress || null;
  const lq = db.live_quests || null;
  const pending = lq?.pending_rewards || {};
  const remaining = lq?.remaining_rewards || {};

  const dlList = Array.isArray(cp?.demon_lord) ? cp.demon_lord : [];
  const hyList = Array.isArray(cp?.hydra) ? cp.hydra : [];
  // Normalize Chimera Top Chest thresholds strictly against CHIMERA_DIFFICULTIES in constants.js!
  const chList = (Array.isArray(cp?.chimera) ? cp.chimera : []).map(c => {
    const diffLow = String(c.difficulty || "").toLowerCase();
    const spec = CHIMERA_DIFFICULTIES.find(d => d.label.toLowerCase() === diffLow || (d.id === "unm" && diffLow.includes("ultra")));
    if (!spec) return c;
    const dmgM = Number(c.damage_m ?? ((c.damage || 0) / 1e6));
    const topUnlocked = dmgM >= spec.topChestM;
    return {
      ...c,
      top_threshold_m: spec.topChestM,
      top_chest_unlocked: topUnlocked,
      damage_to_top_m: Number(Math.max(0, spec.topChestM - dmgM).toFixed(2))
    };
  });

  const unm = dlList.find(b => b.difficulty_id === 5) || null;
  const nm = dlList.find(b => b.difficulty_id === 4) || null;
  const brutal = dlList.find(b => b.difficulty_id === 3) || null;

  const cbKeys = Number(liveCbKeys?.keys ?? account.cb_keys_remaining ?? 0);
  const keysRegenBeforeReset = Math.floor((utc.msToCbReset || 0) / (6 * 3600 * 1000));
  const naturalKeysLeftToday = cbKeys + keysRegenBeforeReset;

  const unmLocked = Boolean(unm?.top_chest_unlocked);
  const nmLocked = Boolean(nm?.top_chest_unlocked);
  const brutalLocked = Boolean(brutal?.top_chest_unlocked);
  const bothTopLocked = unmLocked && nmLocked;
  const hasLiveDl = dlList.length > 0;
  const canDoUnm = Boolean(unm && (unm.best_1key_m >= 18 || unm.damage > 0));

  const unmInProgressGap = Boolean(unm && unm.damage > 0 && !unmLocked);
  const nmInProgressGap = Boolean(nm && nm.damage > 0 && !nmLocked);

  const questCbKeyPending = Number(pending.cb_keys || 0) > 0;
  const questCbKeyRemaining = Number(remaining.cb_keys || 0) > 0;
  const questCbKeyAvailable = questCbKeyPending || questCbKeyRemaining;

  // Determine if an extra CB key (Advanced Quest or 100 Gems) is needed to rescue a top chest before CB reset
  const needsExtraCbKey = Boolean(
    hasLiveDl &&
    (unmInProgressGap || nmInProgressGap) &&
    naturalKeysLeftToday === 0
  );
  const rescueTarget = unmInProgressGap ? unm : (nmInProgressGap ? nm : null);
  const rescueShortfallM = rescueTarget ? Number(rescueTarget.damage_to_top_m || 0) : 0;
  const gemKeyPositiveEv = Boolean(
    needsExtraCbKey &&
    !questCbKeyAvailable &&
    unmInProgressGap &&
    rescueShortfallM > 0 &&
    rescueShortfallM <= Math.max(25, Number(unm?.best_1key_m || 35))
  );

  const nextKeyIn = liveCbKeys?.waitDuration || (liveCbKeys?.nextInText || "6h").replace(/^next in\s+/i, "");

  // Determine dynamic Demon Lord recommendation
  let dlMode = "standard"; // standard | hit_nm | finish_unm | finish_nm | rescue_key | spare_brutal | waiting_key | all_done
  let dlSummary = "";
  if (hasLiveDl) {
    if (bothTopLocked && cbKeys === 0) {
      dlMode = "all_done";
      dlSummary = `UNM (${unm.damage_m}M ✓) & NM (${nm.damage_m}M ✓) top chests locked today${brutalLocked ? ` • Brutal (${brutal.damage_m}M ✓)` : ""}!`;
    } else if (bothTopLocked && cbKeys >= 1) {
      dlMode = "spare_brutal";
      dlSummary = `UNM ✓ & NM ✓ top chests locked! You have ${cbKeys} spare key${cbKeys > 1 ? "s" : ""} — hit Brutal${brutal?.damage_m ? ` (${brutal.damage_m}M/${brutal.top_threshold_m}M)` : ""} for a bonus 3rd chest or complete CB-with-Rare quest.`;
    } else if (needsExtraCbKey && rescueTarget) {
      dlMode = "rescue_key";
      dlSummary = `${rescueTarget.difficulty} is at ${rescueTarget.damage_m}M / ${rescueTarget.top_threshold_m}M (${rescueShortfallM}M short of ${rescueTarget.difficulty === "Ultra-Nightmare" ? "Transcendent" : "Ultimate"} top chest) with 0 natural keys left before reset!`;
    } else if (cbKeys === 0) {
      dlMode = "waiting_key";
      if (unmLocked && !nmLocked) {
        dlSummary = `UNM Transcendent locked (${unm.damage_m}M ✓)! Next key in ${nextKeyIn} → 1-key Nightmare (${nm?.affinity || "Void"}${nm?.boss_downed ? " • 2× Downed" : ""}) for Ultimate top chest.`;
      } else if (unmInProgressGap) {
        dlSummary = `0 keys right now (next in ${nextKeyIn}). UNM at ${unm.damage_m}M / ${unm.top_threshold_m}M (${unm.damage_to_top_m}M left for Transcendent).`;
      } else if (nmInProgressGap) {
        dlSummary = `0 keys right now (next in ${nextKeyIn}). NM at ${nm.damage_m}M / ${nm.top_threshold_m}M (${nm.damage_to_top_m}M left for Ultimate).`;
      } else {
        dlSummary = `0 Demon Lord keys right now — next key regenerates in ${nextKeyIn}.`;
      }
    } else if (unmInProgressGap) {
      dlMode = "finish_unm";
      dlSummary = `UNM in progress: ${unm.damage_m}M / ${unm.top_threshold_m}M (${unm.damage_to_top_m}M left for Transcendent • ${unm.affinity} affinity${unm.boss_downed ? " • Clan Downed 2×!" : ""}).`;
    } else if (nmInProgressGap) {
      dlMode = "finish_nm";
      dlSummary = `NM in progress: ${nm.damage_m}M / ${nm.top_threshold_m}M (${nm.damage_to_top_m}M left for Ultimate • ${nm.affinity} affinity${nm.boss_downed ? " • Clan Downed 2×!" : ""}).`;
    } else if (unmLocked && !nmLocked) {
      dlMode = "hit_nm";
      dlSummary = `UNM Transcendent locked (${unm.damage_m}M ✓)! Spend ${cbKeys} key${cbKeys > 1 ? "s" : ""} on Nightmare (${nm?.affinity || "Void"}${nm?.boss_downed ? " • 2× Downed" : ""}) for Ultimate top chest.`;
    } else if (canDoUnm && !unmLocked) {
      dlSummary = `UNM 0/${unm.top_threshold_m}M (${unm.affinity}${unm.boss_downed ? " • 2× Downed" : ""}) • NM ${nm ? `${nm.damage_m}/${nm.top_threshold_m}M` : "—"} • ${cbKeys} key${cbKeys === 1 ? "" : "s"} ready.`;
    } else if (nm && !nmLocked) {
      dlSummary = `NM ${nm.damage_m}/${nm.top_threshold_m}M (${nm.affinity}${nm.boss_downed ? " • 2× Downed" : ""}) • ${cbKeys} key${cbKeys === 1 ? "" : "s"} ready.`;
    }
  } else if (cbKeys === 0 && (account.cb_keys_float !== undefined || account.cb_keys_remaining === 0)) {
    dlMode = "waiting_key";
    dlSummary = `0 Demon Lord keys right now — next key regenerates in ${nextKeyIn}.`;
  }

  // Hydra & Chimera weekly top chest counts
  const hydraTopChests = hyList.filter(h => h.top_chest_unlocked).length;
  const hydraActiveTiers = hyList.filter(h => h.damage > 0);
  const hydraHighestTopChest = hyList
    .filter(h => h.top_chest_unlocked)
    .sort((a, b) => Number(b.difficulty_id || 0) - Number(a.difficulty_id || 0))[0] || null;
  const hydraCoreLocked = Boolean(hydraHighestTopChest);
  const chimeraTopChests = chList.filter(c => c.top_chest_unlocked).length;
  const chimeraActiveTiers = chList.filter(c => c.damage > 0);
  const chimeraHighestTopChest = chList
    .filter(c => c.top_chest_unlocked)
    .sort((a, b) => Number(b.difficulty_id || 0) - Number(a.difficulty_id || 0))[0] || null;
  const chimeraInProgressTier = chList
    .filter(c => c.damage > 0 && !c.top_chest_unlocked)
    .sort((a, b) => Number(b.difficulty_id || 0) - Number(a.difficulty_id || 0))[0] || null;

  // Quest-reward dynamic triggers
  const pendingEnergyEq = Number(pending.total_energy_eq || 0);
  const pendingFwKeys = Number(pending.fw_keys || 0);
  const remainingFwKeys = Number(remaining.fw_keys || 0);
  const pendingDtSilver = Number(pending.dt_silver_keys || 0);
  const remainingDtSilver = Number(remaining.dt_silver_keys || 0);
  const pendingArenaRefills = Number(pending.arena_refills || 0);
  const pendingTtaRefills = Number(pending.tta_refills || 0);

  const fwKeysLive = account.fw_keys_total !== undefined && account.fw_keys_total !== null ? Number(account.fw_keys_total) : null;
  const fwOpenCrypts = Array.isArray(account.fw_open_crypts) ? account.fw_open_crypts : [];
  const dtSilverLive = account.dt_silver_keys_today !== undefined && account.dt_silver_keys_today !== null ? Number(account.dt_silver_keys_today) : null;
  const arenaTokensLive = Number(account.arena_tokens ?? 0);
  const ttaTokensLive = Number(account.tta_tokens ?? 0);

  const nearDailyReset = utc.msToDailyReset <= 2 * 3600 * 1000;
  const wouldOvercapEnergy = pendingEnergyEq > 0 && (energy.curr + pendingEnergyEq > energy.cap);
  const holdEnergyQuestClaim = wouldOvercapEnergy && !nearDailyReset;
  const urgentEnergyQuestClaim = pendingEnergyEq > 0 && nearDailyReset;
  const safeDrainTargetForQuest = Math.max(0, energy.cap - pendingEnergyEq);

  const arenaOverflowRisk = pendingArenaRefills > 0 && arenaTokensLive >= 8;
  const ttaOverflowRisk = pendingTtaRefills > 0 && ttaTokensLive >= 8;

  const dynamicAlerts = [];
  const priorityShifts = [];

  if (cp && Number(cp.unclaimed_dl_chests || 0) > 0) {
    dynamicAlerts.push({
      severity: "gold",
      title: `COLLECT ${cp.unclaimed_dl_chests} UNCLAIMED DEMON LORD CHEST${cp.unclaimed_dl_chests > 1 ? "S" : ""}`,
      detail: "Yesterday's Clan Boss rewards are waiting to be collected in the Clan Boss screen (Shards, Skill Tomes & Immortal/Cruel gear)."
    });
  }

  if (dlMode === "rescue_key" && rescueTarget) {
    if (questCbKeyAvailable) {
      dynamicAlerts.push({
        severity: "fail",
        title: `RESCUE ${rescueTarget.difficulty.toUpperCase()} TOP CHEST — ${questCbKeyPending ? "CLAIM" : "FINISH"} ADVANCED QUEST +1 CB KEY!`,
        detail: `${dlSummary} You have a FREE +1 Clan Boss Key ${questCbKeyPending ? "ready to claim" : "available"} in Advanced Quests today — elevated to #1 Priority!`
      });
      priorityShifts.push(`Advanced Quests promoted to PRIORITY (unlocks free +1 CB Key to finish ${rescueTarget.difficulty} top chest).`);
    } else if (gemKeyPositiveEv) {
      dynamicAlerts.push({
        severity: "warn",
        title: `100-GEM CB KEY POSITIVE EV — LOCK UNM TRANSCENDENT (${rescueShortfallM}M SHORT)`,
        detail: `${dlSummary} Spending 100 Gems for 1 extra key secures 2× UNM Transcendent top chests (Sacred/Void/Leg Tome pool > 100 Gems EV).`
      });
      priorityShifts.push(`UNM Top Chest rescue alert active (${rescueShortfallM}M needed).`);
    }
  } else if (dlMode === "spare_brutal") {
    priorityShifts.push(`Demon Lord UNM & NM top chests locked ✓ — spare key routed to Brutal (bonus 3rd chest).`);
  } else if (dlMode === "all_done") {
    priorityShifts.push(`Demon Lord UNM & NM top chests locked ✓ — de-prioritized for today.`);
  }

  if (holdEnergyQuestClaim) {
    dynamicAlerts.push({
      severity: "info",
      title: `HOLD CLAIMING +${pendingEnergyEq}E QUEST REWARD (WOULD OVERCAP ${energy.curr} → ${energy.curr + pendingEnergyEq}/${energy.cap})`,
      detail: `Drain your active Energy below ${safeDrainTargetForQuest} E first (Mino 15 / 12-3), THEN claim the completed quest reward so 20 E/hr free regen never pauses.`
    });
    priorityShifts.push(`Energy Quest Hold: drain to ≤${safeDrainTargetForQuest} E before claiming +${pendingEnergyEq} E reward.`);
  } else if (urgentEnergyQuestClaim) {
    dynamicAlerts.push({
      severity: "fail",
      title: `CLAIM +${pendingEnergyEq}E QUEST REWARD BEFORE 00:00 UTC RESET!`,
      detail: `Daily reset is under 2 hours away — claim your completed Energy quest rewards now even if it briefly overcaps.`
    });
  }

  if (pendingFwKeys > 0) {
    priorityShifts.push(`+${pendingFwKeys} Bonus Faction Wars Keys ready to claim in Quests — spend before 00:00 UTC!`);
  } else if (fwKeysLive !== null && fwKeysLive > 0) {
    priorityShifts.push(`${fwKeysLive} live Faction Wars Crypt keys unspent across ${fwOpenCrypts.length} open crypt${fwOpenCrypts.length === 1 ? "" : "s"}.`);
  }

  if (pendingDtSilver > 0 && unlocked.doomTower) {
    priorityShifts.push(`+${pendingDtSilver} Bonus Doom Tower Silver Keys ready to claim in Quests — spend before 00:00 UTC!`);
  }

  if (arenaOverflowRisk) {
    dynamicAlerts.push({
      severity: "info",
      title: `SPEND CLASSIC ARENA TOKENS (${arenaTokensLive}/10) BEFORE CLAIMING QUEST REFILL`,
      detail: "You have an unclaimed Arena Refill in Quests — burn a few tokens first so you don't waste overflow refill tokens."
    });
  }
  if (ttaOverflowRisk) {
    dynamicAlerts.push({
      severity: "info",
      title: `SPEND TAG ARENA TOKENS (${ttaTokensLive}/10) BEFORE CLAIMING QUEST REFILL`,
      detail: "You have an unclaimed Tag Arena Refill in Quests — burn tokens first before claiming."
    });
  }

  return {
    clanBoss: {
      synced: hasLiveDl || hyList.length > 0 || chList.length > 0,
      clanName: cp?.clan_name || "",
      unclaimedDlChests: Number(cp?.unclaimed_dl_chests || 0),
      demonLord: dlList,
      hydra: hyList,
      chimera: chList,
      unm,
      nm,
      brutal,
      unmLocked,
      nmLocked,
      bothTopLocked,
      dlMode,
      dlSummary,
      needsExtraCbKey,
      rescueTarget,
      rescueShortfallM,
      gemKeyPositiveEv,
      hydraTopChests,
      hydraCoreLocked,
      hydraHighestTopChest,
      hydraActiveTiers,
      chimeraTopChests,
      chimeraHighestTopChest,
      chimeraInProgressTier,
      chimeraActiveTiers
    },
    questDynamics: {
      pendingEnergyEq,
      pendingCbKeys: Number(pending.cb_keys || 0),
      remainingCbKeys: Number(remaining.cb_keys || 0),
      questCbKeyAvailable,
      questCbKeyPending,
      pendingFwKeys,
      remainingFwKeys,
      pendingDtSilver,
      remainingDtSilver,
      pendingArenaRefills,
      pendingTtaRefills,
      fwKeysLive,
      fwOpenCrypts,
      dtSilverLive,
      holdEnergyQuestClaim,
      urgentEnergyQuestClaim,
      safeDrainTargetForQuest,
      arenaOverflowRisk,
      ttaOverflowRisk,
      escalateAdvQuestForCb: Boolean(needsExtraCbKey && questCbKeyAvailable)
    },
    dynamicAlerts,
    priorityShifts
  };
}

export function buildDailyPlan(db, nowInput = null) {
  const now = nowInput || (db.settings?.simulated_utc ? new Date(db.settings.simulated_utc) : new Date());
  const account = db.account_snapshot;
  const settings = db.settings;

  const utc = computeUtcSchedule(now, settings, account);
  const accountStage = detectAccountStage(account, db.roster_champions || [], settings, db.live_village || null);
  const unlocked = accountStage.unlockedModes;
  const ccFusions = evaluateRepeatableCcFusions(account, db.live_cc_fusions);
  const readiness = evaluateFusionReadiness(account, settings, db.live_cc_fusions);
  const mergedEvents = (() => {
    const base = Array.isArray(db.calendar_events) ? db.calendar_events.map(normalizeEventEntry) : [];
    const seen = new Set(base.map(e => `${String(e.category || "").toUpperCase()}::${String(e.raw_name || e.name || "").toLowerCase()}`));
    for (const rawLe of (db.live_global_events || [])) {
      const le = normalizeEventEntry({ ...rawLe, source: rawLe.source || "live_raid" });
      const k = `${String(le.category || "").toUpperCase()}::${String(le.raw_name || le.name || "").toLowerCase()}`;
      if (!seen.has(k)) { base.push(le); seen.add(k); }
    }
    return base;
  })();
  const overlaps = detectEventOverlaps(mergedEvents, now, utc, settings, readiness, account);
  const availMinutes = Number(settings.available_minutes || 90);

  // Determine Operating Mode (Stage 2)
  let operatingMode = "OFF_SEASON_BUILD";
  let modeLabel = "OFF-SEASON BUILD & REBUILD MODE";
  let modeDescription = "Drain natural daily energy below cap on zero-conflict sinks while protecting hoardable reserves.";
  if (accountStage.isStarter) {
    operatingMode = "STARTER_CAMPAIGN";
    modeLabel = "DAY-1 STARTER MODE (FIRST 6★ FOCUS)";
    modeDescription = accountStage.headline;
  } else if (availMinutes <= 25) {
    operatingMode = "WEEKEND_TRIAGE";
    modeLabel = "WEEKEND TRIAGE MODE (15–25 MIN)";
    modeDescription = "Protect Demon Lord, Monthly Sacred streak, DT Gold Keys & Sunday Void IT. Drop low-ROI chores guilt-free.";
  } else if (account.fusion_committed && overlaps.hasActiveFusion) {
    operatingMode = "FUSION_EXECUTION";
    modeLabel = "FUSION EXECUTION MODE";
    modeDescription = "Execute strictly during double-dip overlap windows on Stage 20 Normal; stop the instant milestone is claimed.";
  } else if (accountStage.isEarly) {
    operatingMode = "EARLY_CLIMB";
    modeLabel = "EARLY CLIMB (DUNGEONS & CB)";
    modeDescription = "Focus on 5× 6★ core, Minotaur 15, Dragon 20 & Nightmare Clan Boss — skip Fusions until Stage 20 is reliable.";
  } else if (readiness.hoardLock) {
    operatingMode = "REBUILD_HOARD_LOCK";
    modeLabel = "REBUILD MODE (HOARD-LOCK ACTIVE)";
    modeDescription = `One or more Fusion Readiness Floors are below minimum (${readiness.failedChecks.map(f => f.label).join(", ")}). Spend ZERO shards, gems, inbox refills, or off-event silver.`;
  }

  const dungeonMode = evaluateDungeonEfficiencyMode(operatingMode, readiness, account, settings);
  const energy = computeEnergyWaterfall(account, utc, operatingMode, overlaps, db.roster_champions, now, dungeonMode, accountStage);
  const doomTower = computeDoomTowerSummary(account, db.roster_champions, db.live_fragment_bank);
  const liveCbKeys = (() => {
    const rawFloat = account.cb_keys_float;
    const snapMs = account.snapshot_utc ? new Date(account.snapshot_utc).getTime() : NaN;
    if (rawFloat === undefined || rawFloat === null || isNaN(Number(rawFloat))) {
      return { keys: Number(account.cb_keys_remaining ?? 0), nextInText: "", waitDuration: "", minsToCap: null };
    }
    const elapsedHrs = !isNaN(snapMs) ? Math.max(0, (now.getTime() - snapMs) / 3600000) : 0;
    const est = Math.min(2, Number(rawFloat) + elapsedHrs / 6);
    const keys = Math.floor(est);
    const minsToCap = Math.max(0, Math.round((2 - est) * 360));
    if (keys >= 2) return { keys: 2, nextInText: "FULL", waitDuration: "FULL", minsToCap: 0 };
    const msToNext = Math.max(0, (1 - (est - keys)) * 6 * 3600000);
    const dur = formatDuration(msToNext);
    return { keys, nextInText: `next in ${dur}`, waitDuration: dur, minsToCap };
  })();
  const blockerReports = (db.progression_blockers || []).map(b => ({
    blocker: b,
    eval: evaluateProgressionBlocker(b, account, settings, overlaps, now)
  }));
  const borgothPlan = buildBorgothRecommendations(db.roster_champions, db.live_borgoth_assets, blockerReports[0]?.blocker);
  const speedGuard = evaluateSpeedTuneGuard(db.roster_champions, db.speed_locks || [], db.book_roi_queue || [], db.account_walls || []);
  const roadmapReadiness = evaluateRoadmapReadiness(account, db.roster_champions || [], db.book_roi_queue || [], db.mission_holds || []);
  const silverForecast = evaluateSilverForecast(account, settings);
  const pullPlanner = evaluateMercyPullPlanner(account, utc, readiness);
  const journey = evaluateAccountJourney(account, db.roster_champions || [], utc, readiness, accountStage, settings);
  const liveDynamics = evaluateLiveBossAndQuestDynamics(db, account, energy, utc, liveCbKeys, unlocked);
  const teamComposer = evaluateMasterGatesAndBestTeams(db, account, accountStage, liveDynamics);
  const activityTop3 = evaluateActivityTop3Teams(db, account, teamComposer);
  const dtBossSuggestions = evaluateDoomTowerNextBosses(db, account, doomTower);
  const soulEconomy = evaluateSoulEconomy(db, account, utc);
  const grimForestDecks = evaluateGrimForestDecks(db, account);
  const buildPriorities = evaluateChampionBuildPriorities(db, account, accountStage, liveDynamics, doomTower, teamComposer);
  const shopsAdvisor = evaluateShopsAndMarket(db, account, accountStage, readiness, now);
  const sparringPitAdvisor = evaluateSparringPitAdvisor(db, account, buildPriorities, accountStage);
  const eventRestrictedTeams = evaluateEventRestrictedTeams(db, overlaps.active || [], settings?.event_stage_overrides || {});
  const bookRoi = evaluateLiveBookRoi(db, account, buildPriorities, teamComposer);
  const rosterBreadth = evaluateRosterBreadth(db, teamComposer);
  const tagAudit = evaluateTagAudit(db);

  // Dedicated Bastion Sweep evaluator — surfaces a standalone Command Center card ONLY when action is needed!
  const bastionItems = [];
  if (db.live_village && Number(db.live_village.gem_mine_level || 0) > 0) {
    const gmCap = db.live_village.gem_mine_level >= 3 ? 15 : db.live_village.gem_mine_level === 2 ? 10 : 5;
    const gmProd = Number(db.live_village.produced_gems || 0);
    if (gmProd >= 5) {
      bastionItems.push({
        id: "gem_mine",
        icon: "💎",
        label: gmProd >= gmCap ? `Gem Mine FULL (${gmProd}/${gmCap} Gems — Production Paused!)` : `Collect Gem Mine (${gmProd}/${gmCap} Gems ready)`,
        severity: gmProd >= gmCap ? "warn" : "pass",
        action: "Tap the Gem Mine in Bastion to collect your Gems."
      });
    }
  }
  if ((shopsAdvisor.market?.mustBuyNow || []).length > 0) {
    for (const mBuy of shopsAdvisor.market.mustBuyNow.slice(0, 3)) {
      bastionItems.push({
        id: `market_buy_${mBuy.label}`,
        icon: "🛒",
        label: `Marketplace Must-Buy: ${mBuy.label} (${(mBuy.silver_price || 0).toLocaleString()} Silver)`,
        severity: "pass",
        action: mBuy.reason
      });
    }
  } else if (shopsAdvisor.market?.refreshReady && shopsAdvisor.market.ancientsLeft > 0) {
    bastionItems.push({
      id: "market_refresh",
      icon: "🔄",
      label: `Marketplace Free Refresh Ready (${shopsAdvisor.market.ancientsLeft}/5 Monthly Ancients Left)`,
      severity: "info",
      action: "Open the Marketplace in Raid to trigger the hourly refresh and check for Ancient/Mystery Shards."
    });
  }
  if (sparringPitAdvisor.attentionSlots > 0) {
    const topRec = sparringPitAdvisor.nextRecommendations[0];
    bastionItems.push({
      id: "sparring_pit",
      icon: "⚔️",
      label: `Sparring Pit: ${sparringPitAdvisor.attentionSlots} Slot${sparringPitAdvisor.attentionSlots > 1 ? "s" : ""} Need Action`,
      severity: "warn",
      action: `${sparringPitAdvisor.attentionSummary}${topRec ? ` Place ${topRec.name} (${topRec.rank}★ Lvl ${topRec.level}/${topRec.maxLevel}) next.` : ""}`
    });
  }
  if ((soulEconomy.buyNowOffers || []).length > 0) {
    for (const offer of soulEconomy.buyNowOffers.slice(0, 2)) {
      bastionItems.push({
        id: `soul_buy_${offer.name}`,
        icon: "✨",
        label: `Soul Merchant Buyable Now: ${offer.name} (${offer.grade}★ — ${offer.price} ${offer.currencyLabel})`,
        severity: "pass",
        action: offer.advice
      });
    }
  }
  if (db.live_arenas?.classic_unclaimed_chest) {
    bastionItems.push({
      id: "arena_chest",
      icon: "🏆",
      label: "Claim Weekly Classic Arena Chest",
      severity: "gold",
      action: `Collect your ${db.live_arenas.classic_league || "Arena"} weekly chest in the Arena screen.`
    });
  }
  const hasLiveBastionTelemetry = Boolean(db.live_village || db.live_market || db.live_sparring_pit);

  // Bastion Sweep vs. Energy Cap Countdown — tells you WHICH resources cap/trigger BEFORE Energy caps
  // and gives a unified action bundle to run when draining Energy against cap!
  const energyMinsToCap = energy.isOvercapped ? 0 : Math.max(0, Number(energy.minutesToCap || 0));
  const capTimeline = [];

  if (db.live_village && Number(db.live_village.gem_mine_level || 0) > 0) {
    const gmLv = Number(db.live_village.gem_mine_level);
    const gmCap = gmLv >= 3 ? 15 : gmLv === 2 ? 10 : 5;
    const gmProd = Number(db.live_village.produced_gems || 0);
    const minsPerGem = gmLv >= 3 ? 96 : gmLv === 2 ? 144 : 288; // Lv3: 15 gems/24h = 96m/gem
    const minsToFull = Math.max(0, Math.round((gmCap - gmProd) * minsPerGem));
    capTimeline.push({
      id: "gem_mine",
      icon: "💎",
      label: `Gem Mine (${gmProd}/${gmCap} Gems)`,
      minsUntilCap: minsToFull,
      timeText: minsToFull === 0 ? "CAPPED NOW!" : formatDuration(minsToFull * 60000),
      beforeEnergyCap: minsToFull <= energyMinsToCap,
      action: minsToFull === 0 ? "Collect Gem Mine immediately (production paused!)" : "Collect Gem Mine gems before they hit 15/15 cap"
    });
  }

  if (shopsAdvisor.market?.synced && shopsAdvisor.market.ancientsLeft > 0) {
    const nextRefMs = db.live_market?.next_free_refresh_utc
      ? Math.max(0, new Date(db.live_market.next_free_refresh_utc).getTime() - now.getTime())
      : (shopsAdvisor.market.refreshReady ? 0 : null);
    if (nextRefMs !== null) {
      const minsToRef = Math.round(nextRefMs / 60000);
      capTimeline.push({
        id: "market_refresh",
        icon: "🛒",
        label: `Marketplace Refresh (${shopsAdvisor.market.ancientsLeft}/5 Ancients left)`,
        minsUntilCap: minsToRef,
        timeText: minsToRef === 0 ? "READY NOW!" : formatDuration(nextRefMs),
        beforeEnergyCap: minsToRef <= energyMinsToCap,
        action: "Open Marketplace to trigger free hourly refresh & grab Ancient/Mystery Shards"
      });
    }
  }

  if (sparringPitAdvisor.synced) {
    if (sparringPitAdvisor.attentionSlots > 0) {
      capTimeline.push({
        id: "sparring_pit",
        icon: "⚔️",
        label: `Sparring Pit (${sparringPitAdvisor.attentionSlots} ready/empty/maxed)`,
        minsUntilCap: 0,
        timeText: "ACTION NOW!",
        beforeEnergyCap: true,
        action: sparringPitAdvisor.attentionSummary || "Click Level Up or swap maxed/empty Sparring Pit slots"
      });
    } else if (sparringPitAdvisor.slots.length > 0) {
      // Use exact live next_level_utc / minutes_to_next_level computed from Hero.Experience + TrainingCamp XP/hr (zero fake "CHECK NOW"!)
      const activePitTimers = sparringPitAdvisor.slots
        .filter(s => s.level > 0 && !s.is_empty && !s.at_max_level)
        .map(s => {
          let minsLeft = null;
          if (s.next_level_utc) {
            const ms = new Date(s.next_level_utc).getTime() - now.getTime();
            if (!isNaN(ms)) minsLeft = Math.max(0, Math.ceil(ms / 60000));
          } else if (s.minutes_to_next_level !== undefined && s.minutes_to_next_level !== null) {
            minsLeft = Math.max(0, Number(s.minutes_to_next_level));
          }
          return { slot: s, minsLeft };
        })
        .filter(x => x.minsLeft !== null);

      if (activePitTimers.length > 0) {
        activePitTimers.sort((a, b) => a.minsLeft - b.minsLeft);
        const soonest = activePitTimers[0];
        capTimeline.push({
          id: "sparring_pit_check",
          icon: "⚔️",
          label: `Sparring Pit Next Level-Up (${soonest.slot.hero_name || `Slot #${soonest.slot.index + 1}`})`,
          minsUntilCap: soonest.minsLeft,
          timeText: soonest.minsLeft === 0 ? "READY TO LEVEL UP!" : formatDuration(soonest.minsLeft * 60000),
          beforeEnergyCap: soonest.minsLeft <= energyMinsToCap,
          action: soonest.minsLeft === 0
            ? `Tap ${soonest.slot.hero_name || "Sparring Pit"} to advance level so passive XP keeps ticking!`
            : `Next Sparring Pit level-up ready in ${formatDuration(soonest.minsLeft * 60000)} — tap to resume XP.`
        });
      }
    }
  }

  if (liveCbKeys?.minsToCap !== null && liveCbKeys?.minsToCap !== undefined && !liveDynamics.clanBoss.bothTopLocked) {
    capTimeline.push({
      id: "cb_keys",
      icon: "🐉",
      label: `Demon Lord CB Keys (${liveCbKeys.keys}/2)`,
      minsUntilCap: liveCbKeys.minsToCap,
      timeText: liveCbKeys.minsToCap === 0 ? "CAPPED (2/2)!" : formatDuration(liveCbKeys.minsToCap * 60000),
      beforeEnergyCap: liveCbKeys.minsToCap <= energyMinsToCap,
      action: "Spend a Demon Lord key so 6h key regen never stalls at 2/2"
    });
  }

  if (account.arena_tokens !== undefined && account.arena_tokens !== null) {
    const arTok = Number(account.arena_tokens || 0);
    const minsToArenaCap = Math.max(0, (10 - arTok) * 60);
    capTimeline.push({
      id: "classic_arena",
      icon: "🛡️",
      label: `Classic Arena Tokens (${arTok}/10)`,
      minsUntilCap: minsToArenaCap,
      timeText: minsToArenaCap === 0 ? "CAPPED (10/10)!" : formatDuration(minsToArenaCap * 60000),
      beforeEnergyCap: minsToArenaCap <= energyMinsToCap,
      action: "Burn 2–3 quick Classic Arena tokens to keep 1/hr regen & Great Hall medals flowing"
    });
  }

  const minsToDailyReset = Math.max(0, Math.round((utc.msToDailyReset || 0) / 60000));
  const hasUnspentDailyKeys =
    (unlocked.doomTower && !account.dt_gold_ceiling?.active && Number(account.dt_gold_keys_today || 0) > 0)
    || (unlocked.doomTower && Number(account.dt_silver_keys_today || 0) > 0)
    || (unlocked.factionWars && Number(account.fw_keys_total || 0) > 0)
    || (unlocked.ironTwins && Number(account.iron_twins_keys || 0) > 0);
  if (hasUnspentDailyKeys) {
    capTimeline.push({
      id: "daily_reset",
      icon: "⏰",
      label: "Daily 00:00 UTC Key Reset",
      minsUntilCap: minsToDailyReset,
      timeText: formatDuration(utc.msToDailyReset),
      beforeEnergyCap: minsToDailyReset <= energyMinsToCap,
      action: "Spend remaining daily keys (DT / FW / Iron Twins) before 00:00 UTC vanish"
    });
  }

  capTimeline.sort((a, b) => a.minsUntilCap - b.minsUntilCap);
  const capsBeforeEnergy = capTimeline.filter(x => x.beforeEnergyCap);
  const soonestBeforeEnergy = capsBeforeEnergy[0] || null;
  const energyCapBundle = [
    `Drain Energy into ${energy.runPlan?.stage || "your #1 Energy Sink"} (${energy.isOvercapped ? "OVERCAP NOW!" : `caps in ${energy.timeToCapText}`})`,
    ...capsBeforeEnergy.slice(0, 4).map(x => `${x.label} (${x.timeText}) — ${x.action}`)
  ];

  const bastionSweep = {
    synced: hasLiveBastionTelemetry,
    needsAction: bastionItems.length > 0 || capsBeforeEnergy.length > 0,
    count: bastionItems.length,
    items: bastionItems,
    energyMinsToCap,
    energyCapText: energy.isOvercapped ? "OVERCAP NOW!" : energy.timeToCapText,
    capTimeline,
    capsBeforeEnergy,
    soonestBeforeEnergy,
    energyCapBundle
  };

  // Critical Alerts (Stage 1 Time-Decay + Trap Guards + Speed-Tune Drift + Arbiter Mission Holds + Live Boss, Village, Soul Merchant & Quest Dynamics)
  const criticalAlerts = [...speedGuard.alerts, ...liveDynamics.dynamicAlerts];

  // Live Gem Mine Full alert (15/15 max on Lv3, 10 on Lv2, 5 on Lv1)
  if (db.live_village && Number(db.live_village.gem_mine_level || 0) > 0) {
    const gmCap = db.live_village.gem_mine_level >= 3 ? 15 : db.live_village.gem_mine_level === 2 ? 10 : 5;
    const gmProd = Number(db.live_village.produced_gems || 0);
    if (gmProd >= gmCap) {
      criticalAlerts.push({
        severity: "warn",
        title: `COLLECT GEM MINE (${gmProd}/${gmCap} GEMS FULL — PRODUCTION PAUSED!)`,
        detail: "Your Gem Mine is completely full and not generating new Gems. Tap the Gem Mine in Bastion to collect immediately!"
      });
    }
  }

  // Live Classic Arena weekly chest ready
  if (db.live_arenas?.classic_unclaimed_chest) {
    criticalAlerts.push({
      severity: "gold",
      title: "CLAIM WEEKLY CLASSIC ARENA CHEST",
      detail: `Your weekly ${db.live_arenas.classic_league || "Arena"} chest is waiting to be collected in the Arena screen.`
    });
  }

  // Live Soul Merchant — Wishlist/Core Soul Buyable NOW!
  for (const offer of (soulEconomy.buyNowOffers || []).slice(0, 2)) {
    criticalAlerts.push({
      severity: "pass",
      title: `SOUL MERCHANT: BUY ${offer.name} (${offer.grade}★) — ${offer.price} ${offer.currencyLabel}!`,
      detail: offer.advice
    });
  }

  // Live Marketplace — Ancient Shard or S-Tier Unicorn Gear on shelf!
  for (const mBuy of (shopsAdvisor.market?.mustBuyNow || []).slice(0, 2)) {
    criticalAlerts.push({
      severity: "pass",
      title: `MARKETPLACE: BUY ${mBuy.label} (${(mBuy.silver_price || 0).toLocaleString()} Silver)!`,
      detail: mBuy.reason
    });
  }

  // Live Sparring Pit — Idle / Empty / Max-Level Slot Alert!
  if (sparringPitAdvisor.attentionSlots > 0) {
    const topRec = sparringPitAdvisor.nextRecommendations[0];
    criticalAlerts.push({
      severity: "warn",
      title: `SPARRING PIT: ${sparringPitAdvisor.attentionSlots} SLOT${sparringPitAdvisor.attentionSlots > 1 ? "S" : ""} EMPTY OR MAXED!`,
      detail: `${sparringPitAdvisor.attentionSummary}${topRec ? ` Next best to place: ${topRec.name} (${topRec.rank}★ Lvl ${topRec.level}/${topRec.maxLevel} — ${topRec.why}).` : ""}`
    });
  }

  // Auto-detected Progress Mission Holds (Arbiter / Ramantu / Marius non-retroactive traps)
  const isRawMissionKey = (s) => !s || /^\d+\s+quest\s+(?:description|name)$/i.test(String(s).trim());
  for (const m of (db.live_missions || [])) {
    if (m.completed) continue;
    const cleanName = isRawMissionKey(m.name) ? "" : String(m.name).trim();
    const cleanDesc = isRawMissionKey(m.description) ? "" : String(m.description).trim();
    const label = cleanName || cleanDesc;
    if (!label) continue;
    const txt = `${cleanName} ${cleanDesc}`;
    if (/ascend.*(?:6|six)|great hall.*(?:level|lvl)\s*(?:7|8|9|10)|fuse\s+(?:relickeeper|justiciar|rhazin)/i.test(txt)) {
      let col = Number(m.collected || 0);
      let req = Number(m.required || 0);
      const ghMatch = txt.match(/great hall.*(?:level|lvl)\s*(\d+)/i);
      if (ghMatch && req === 0) {
        req = Number(ghMatch[1]);
        col = Number(db.live_village?.great_hall_max_stat || 0);
      }
      const progTxt = req > 0 ? ` (${col}/${req})` : "";
      criticalAlerts.push({
        severity: "info",
        title: `LIVE PROGRESS MISSION HOLD: ${label}`,
        detail: `${cleanDesc && cleanDesc !== cleanName ? `${cleanDesc}${progTxt}` : `${label}${progTxt}`} — avoid wasting this non-retroactive upgrade until this mission is active/complete!`
      });
    }
  }

  for (const mh of (db.mission_holds || [])) {
    if (!mh.active) continue;
    criticalAlerts.push({
      severity: "info",
      title: `ARBITER / MISSION HOLD: ${mh.title}`,
      detail: mh.detail
    });
  }

  const cleanQ = (raw) => String(raw || "")
    .replace(/\s*(?:of|\/)\s*\{\d+(?::[^}]+)?\}/gi, "")
    .replace(/\{\d+(?::[^}]+)?\}\s*/g, "")
    .replace(/\((?:type|quantity|grade|level|rank|count|rarity|affinity|stage|boss)\)/gi, "")
    .replace(/\bto\s+(?:grade|level)\s*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (db.live_quests && Array.isArray(db.live_quests.groups)) {
    const dailyQ = db.live_quests.groups.find(g => g.group === "daily");
    if (dailyQ && dailyQ.readyToClaim > 0) {
      criticalAlerts.push({
        severity: "warn",
        title: `LIVE QUEST READY TO CLAIM (${dailyQ.readyToClaim} unclaimed daily reward${dailyQ.readyToClaim > 1 ? "s" : ""})`,
        detail: `Collect in-game before 00:00 UTC: ${(dailyQ.readyToClaimQuests || []).map(cleanQ).join(", ")}. (${dailyQ.completed}/${dailyQ.total} done, ${dailyQ.remaining} remaining: ${(dailyQ.remainingQuests || []).map(cleanQ).join(", ") || "none"}).`
      });
    }
    const advQ = db.live_quests.groups.find(g => g.group === "advanced");
    if (advQ && advQ.readyToClaim > 0) {
      criticalAlerts.push({
        severity: "warn",
        title: `ADVANCED QUEST REWARD READY TO CLAIM (${advQ.readyToClaim} unclaimed)`,
        detail: `Collect in-game before 00:00 UTC: ${(advQ.readyToClaimQuests || []).map(cleanQ).join(", ")}. (${advQ.completed}/${advQ.total} done).`
      });
    }
  }
  if (accountStage.isStarter && (account.gems || 0) >= 800 && accountStage.sixStars <= 1) {
    criticalAlerts.push({
      severity: "pass",
      title: `STARTER MILESTONE: ${(account.gems || 0).toLocaleString()} Gems Ready — Buy Full Masteries on Your Starter!`,
      detail: "Buying your FIRST champion's full Masteries for 800 Gems (Warmaster/Giant Slayer) dramatically accelerates Campaign 12-3, Clan Boss, and Dragon. After your first 1–2 champs, farm Minotaur 15 instead."
    });
  }
  if (!accountStage.isStarter && ((account.account_level || 60) < 60 || (account.energy_cap || 130) < 130)) {
    criticalAlerts.push({
      severity: "info",
      title: `ACCOUNT LEVEL ${account.account_level || "<60"} (${account.energy_cap || 128} ENERGY CAP)`,
      detail: "Avoid spending 40-gem energy refills until Level 60 (130 cap) so you get full 130 E value per refill."
    });
  }

  const dtCeil = account.dt_gold_ceiling;
  const dtCycleEndUtc = account.dt_cycle_end_utc || blockerReports[0]?.blocker?.cycle_end_utc || null;
  const dtCeilUntil = dtCeil?.until_utc || dtCycleEndUtc;
  const dtCeilExpired = dtCeilUntil ? (now.getTime() >= new Date(dtCeilUntil).getTime()) : false;
  const dtCeilSurpassed = Boolean(dtCeil?.floor && doomTower.hardFloor > Number(dtCeil.floor));
  const dtCeilRotChanged = Boolean(dtCeil?.rotation && Number(dtCeil.rotation) !== Number(doomTower.rotation));
  const dtCeilingActive = Boolean(dtCeil?.active && !dtCeilExpired && !dtCeilSurpassed && !dtCeilRotChanged);
  doomTower.ceilingActive = dtCeilingActive;
  doomTower.ceilingUntilUtc = dtCeilUntil;
  doomTower.ceilingFloor = dtCeil?.floor || doomTower.hardFloor;

  if (utc.msToDailyReset <= 2 * 3600 * 1000) {
    const dqLive = db.live_quests?.groups?.find(g => g.group === "daily");
    const aqLive = db.live_quests?.groups?.find(g => g.group === "advanced");
    const questsAllClaimed = Boolean(
      dqLive && aqLive &&
      Number(dqLive.readyToClaim || 0) === 0 && Number(dqLive.remaining || 0) === 0 &&
      Number(aqLive.readyToClaim || 0) === 0 && Number(aqLive.remaining || 0) === 0
    );
    const goldKeysLeft = Number(account.dt_gold_keys_today ?? 0);
    const goldKeysActionable = unlocked.doomTower && goldKeysLeft > 0 && !dtCeilingActive;
    if (!questsAllClaimed || goldKeysActionable) {
      const parts = [];
      if (!questsAllClaimed) parts.push("claim any completed Daily/Advanced Quest rewards");
      if (goldKeysActionable) parts.push(`spend remaining ${goldKeysLeft}/10 Doom Tower Gold Keys`);
      criticalAlerts.push({
        severity: "fail",
        title: `DAILY RESET IN ${formatDuration(utc.msToDailyReset)} (00:00 UTC)`,
        detail: `${parts.join(" and ").replace(/^./, c => c.toUpperCase())} before they vanish at 00:00 UTC!`
      });
    }
  }
  if (energy.isOvercapped) {
    criticalAlerts.push({
      severity: "fail",
      title: `ENERGY OVERCAPPED (${energy.curr}/${energy.cap}) — Passive Regen Stopped!`,
      detail: accountStage.isStarter
        ? `Sitting over ${energy.cap} stops free energy regen (20 E/hr). Run Campaign 12-3 to level food for your first 6★!`
        : `Sitting over ${energy.cap} forfeits 20 Energy/hr (~480 E/day = ${energy.overcapLossGemsPerDay} Gems/day). Drain active bar immediately via Mino 15 or Super Raids.`
    });
  }
  if (utc.isSundayVoid && unlocked.ironTwins) {
    criticalAlerts.push({
      severity: "warn",
      title: "SUNDAY VOID DAY — Void Iron Twins (2x Rewards) & Void Keep ONLY Open Today!",
      detail: `Run all 6 free Void Iron Twins keys. ${energy.voidDeficit ? "Your Void Potion buffer is below target — farm Void Keep with expiring natural energy today!" : "Void Potion buffer looks healthy."}`
    });
  }
  const aqCap = settings.adv_quest_cap || 275;
  if (!accountStage.isStarter && (account.adv_quest_cumulative || 0) >= aqCap - 10) {
    criticalAlerts.push({
      severity: "warn",
      title: `ADVANCED QUEST RESET TRAP ALERT (${account.adv_quest_cumulative}/${aqCap})`,
      detail: `Any completions above ${aqCap} are PERMANENTLY ERASED when the Legendary Tome bar resets! Claim the final milestone immediately upon hitting ${aqCap} before turning in extra quests.`
    });
  }
  const hydraSixStars = (db.roster_champions || []).filter(c => Number(c.rank || 0) >= 6).length;
  const hydraRosterCeilingHit = Boolean(liveDynamics.clanBoss.hydraCoreLocked && hydraSixStars < 18);
  if (unlocked.hydra && utc.dow === 2 && (account.hydra_keys_remaining || 0) > 0) {
    if (hydraRosterCeilingHit) {
      const topH = liveDynamics.clanBoss.hydraHighestTopChest;
      criticalAlerts.push({
        severity: "info",
        title: `HYDRA ${String(topH?.difficulty || "CORE").toUpperCase()} TOP CHEST LOCKED ✓ (${account.hydra_keys_remaining} Optional Leftover Key${account.hydra_keys_remaining > 1 ? "s" : ""})`,
        detail: `Your core 6 already cleared ${topH?.difficulty || "Hydra"} (${topH?.damage_m}M ✓${topH?.boss_downed ? " • Clan Downed 2×" : ""}) and are locked out for this week. With ${hydraSixStars}/18 6★s built, you can toss a quick auto B-team at Normal (1.66M+ grabs bonus Mithrala frags) or safely skip / hold 1 key for Advanced Quest.`
      });
    } else {
      criticalAlerts.push({
        severity: "warn",
        title: `HYDRA FINAL SAFE DAY (${account.hydra_keys_remaining} keys left)`,
        detail: "Hydra resets Wednesday 08:00–13:00 UTC. Spend remaining keys today."
      });
    }
  }
  if (unlocked.chimera && utc.chimera.urgent && (account.chimera_keys_remaining || 0) > 0) {
    criticalAlerts.push({
      severity: "warn",
      title: `CHIMERA CLOSING SOON (${account.chimera_keys_remaining} keys left)`,
      detail: utc.chimera.countdownText
    });
  }
  for (const br of blockerReports) {
    if (br.blocker.status === "WAIT" || br.blocker.status === "SOLVED") continue;
    const f120 = br.eval.cutoffs.find(c => c.floor === 120);
    if (f120 && f120.reachable) {
      criticalAlerts.push({
        severity: "info",
        title: `BLOCKER CUTOFF: ${br.blocker.stage_name}`,
        detail: `Clear on or before ${f120.cutoffUtc} UTC to preserve F120 Sacred Shard #2. ${br.eval.zeroKeyLeakAdvice}`
      });
    }
  }

  // Build Candidate Daily Tasks (Starter-adapted + Level-Gated Stage 1 + Stage 5 Knapsack)
  const completedSet = new Set(db.daily_task_state?.date_utc === utc.dateUtc ? (db.daily_task_state.completed_ids || []) : []);
  const rawTasks = accountStage.isStarter ? [
    {
      id: "task-starter-campaign",
      title: `Campaign 12-3 Food Farm — Build Your First 6★ (${energy.curr}/${energy.cap} E)`,
      tier: "A_CORE",
      estMinutes: 10,
      gemEqValue: 260,
      resetLabel: "20 E/hr continuous regen",
      reason: "Every spare point of energy goes into taking your Starter to 6★ Level 60 (farm highest 12-3 stage your Starter can solo with 3 food champs)."
    },
    {
      id: "task-starter-missions",
      title: "Advance Arbiter Progress Missions (Free Shards, Energy & Gems)",
      tier: "A_CORE",
      estMinutes: 8,
      gemEqValue: 210,
      resetLabel: "Always active",
      reason: "Arbiter Missions hand out huge early rewards and guide you step-by-step into Dungeons & Arena."
    },
    {
      id: "task-daily-7",
      title: "7 Daily Quests (Free Energy, Silver & Monthly Sacred Streak)",
      tier: "A_CORE",
      estMinutes: 5,
      gemEqValue: 185,
      resetLabel: `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: "Protects your 30-day Monthly Sacred + Void Shard streak + daily free Energy refill."
    },
    {
      id: "task-demon-lord",
      title: "Clan Boss Keys (Easy / Normal Demon Lord)",
      tier: "A_CORE",
      estMinutes: 4,
      gemEqValue: 190,
      resetLabel: `Resets in ${formatDuration(utc.msToCbReset)}`,
      reason: "Join any active starter Clan and spend your regenerating keys daily for free Shards, Books & Cruel/Immortal gear."
    },
    {
      id: "task-starter-arena",
      title: "Classic Arena Tokens (Start Great Hall ACC Bonus)",
      tier: "B_WEEKEND",
      estMinutes: 6,
      gemEqValue: 95,
      resetLabel: "Refills hourly",
      reason: "Fight easy 1-man defenses to earn medals for your Great Hall (prioritize Accuracy on your Starter's affinity!)."
    },
    {
      id: "task-bastion-sweep",
      title: "Bastion Sweep: Market Shards, Free Shop Pack & Gem Mine",
      tier: "B_WEEKEND",
      estMinutes: 2,
      gemEqValue: 65,
      resetLabel: "Market refreshes hourly",
      reason: "Buy every Mystery Shard & up to 5 Ancient Shards/month from the Market. Unlock Gem Mine Lv 3 after Starter's 800-Gem Masteries."
    }
  ] : [
    {
      id: "task-demon-lord",
      title: (() => {
        const cb = liveDynamics.clanBoss;
        const waitTxt = liveCbKeys?.waitDuration || (liveCbKeys?.nextInText || "6h").replace(/^next in\s+/i, "");
        if (cb.dlMode === "all_done") return "Demon Lord Top Chests LOCKED Today ✓ (UNM & NM Done)";
        if (cb.dlMode === "waiting_key") {
          if (cb.unmLocked && !cb.nmLocked) return `Demon Lord: UNM ✓ — Wait ${waitTxt} for Nightmare Key`;
          if (cb.unm && cb.unm.damage > 0 && !cb.unmLocked) return `Demon Lord: Wait ${waitTxt} to Finish UNM (${cb.unm.damage_to_top_m}M left)`;
          if (cb.nm && cb.nm.damage > 0 && !cb.nmLocked) return `Demon Lord: Wait ${waitTxt} to Finish NM (${cb.nm.damage_to_top_m}M left)`;
          return `Demon Lord: 0 Keys (Next Key in ${waitTxt})`;
        }
        if (!cb.synced) return `Demon Lord Clan Boss (${account.cb_tier || "UNM + NM"} Quick Battles)`;
        if (cb.dlMode === "spare_brutal") return `Demon Lord Bonus Key: Hit Brutal (${liveCbKeys.keys} spare key • UNM & NM ✓)`;
        if (cb.dlMode === "rescue_key" && cb.rescueTarget) return `URGENT: Finish ${cb.rescueTarget.difficulty} Top Chest (${cb.rescueShortfallM}M short!)`;
        if (cb.dlMode === "hit_nm") return `Hit Nightmare Demon Lord (UNM ✓ • ${liveCbKeys.keys} key${liveCbKeys.keys === 1 ? "" : "s"} ready${cb.nm ? ` • ${cb.nm.affinity}` : ""})`;
        if (cb.dlMode === "finish_unm" && cb.unm) return `Finish UNM Demon Lord (${cb.unm.damage_m}M/${cb.unm.top_threshold_m}M • ${cb.unm.affinity})`;
        if (cb.dlMode === "finish_nm" && cb.nm) return `Finish NM Demon Lord (${cb.nm.damage_m}M/${cb.nm.top_threshold_m}M • ${cb.nm.affinity})`;
        return `Demon Lord Clan Boss (${liveCbKeys.keys} key${liveCbKeys.keys === 1 ? "" : "s"} • ${cb.unm ? `UNM ${cb.unm.affinity}` : account.cb_tier || "UNM + NM"})`;
      })(),
      waiting: liveDynamics.clanBoss.dlMode === "waiting_key",
      tier: (liveDynamics.clanBoss.dlMode === "all_done" || liveDynamics.clanBoss.dlMode === "waiting_key") ? "C_FULL" : (liveDynamics.clanBoss.dlMode === "spare_brutal" ? "B_WEEKEND" : "A_CORE"),
      estMinutes: (liveDynamics.clanBoss.dlMode === "all_done" || liveDynamics.clanBoss.dlMode === "waiting_key") ? 0 : 2,
      gemEqValue: liveDynamics.clanBoss.dlMode === "all_done" ? 10 : (liveDynamics.clanBoss.dlMode === "waiting_key" ? 20 : (liveDynamics.clanBoss.dlMode === "spare_brutal" ? 115 : 520)),
      resetLabel: liveDynamics.clanBoss.dlMode === "all_done"
        ? "Top chests secured ✓"
        : (liveDynamics.clanBoss.dlMode === "waiting_key" ? `Next key in ${liveCbKeys?.waitDuration || (liveCbKeys?.nextInText || "6h").replace(/^next in\s+/i, "")}` : `Resets in ${formatDuration(utc.msToCbReset)}`),
      reason: liveDynamics.clanBoss.dlSummary || "Highest shard & tome return per minute in the game (~11.86 Sacreds & ~12.76 Voids/mo)."
    },
    {
      id: "task-daily-7",
      title: (() => {
        const dq = db.live_quests?.groups?.find(g => g.group === "daily");
        if (!dq) return "7 Basic Daily Quests (Fast Sequence)";
        if (dq.total > 0 && dq.completed >= dq.total && Number(dq.readyToClaim || 0) === 0) {
          return `Daily Quests Complete Today ✓ (${dq.completed}/${dq.total})`;
        }
        return `Daily Quests (${dq.completed}/${dq.total} done${dq.readyToClaim > 0 ? ` • ${dq.readyToClaim} CLAIM NOW` : ""})`;
      })(),
      tier: (() => {
        const dq = db.live_quests?.groups?.find(g => g.group === "daily");
        return (dq && dq.total > 0 && dq.completed >= dq.total && Number(dq.readyToClaim || 0) === 0) ? "C_FULL" : "A_CORE";
      })(),
      estMinutes: (() => {
        const dq = db.live_quests?.groups?.find(g => g.group === "daily");
        return (dq && dq.total > 0 && dq.completed >= dq.total && Number(dq.readyToClaim || 0) === 0) ? 0 : 5;
      })(),
      gemEqValue: (() => {
        const dq = db.live_quests?.groups?.find(g => g.group === "daily");
        return (dq && dq.total > 0 && dq.completed >= dq.total && Number(dq.readyToClaim || 0) === 0) ? 5 : 185;
      })(),
      resetLabel: `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: (() => {
        const dq = db.live_quests?.groups?.find(g => g.group === "daily");
        if (!dq) return "Protects 30-day Monthly Sacred + Void streak + 10 Gems + 130 E Arena refill.";
        if (dq.total > 0 && dq.completed >= dq.total && Number(dq.readyToClaim || 0) === 0) {
          return "All daily quests completed and claimed for today ✓";
        }
        const rem = (dq.remainingQuests || []).map(cleanQ).filter(Boolean).join(", ") || "All complete!";
        const claim = (dq.readyToClaimQuests || []).map(cleanQ).filter(Boolean).join(", ");
        return `Remaining: ${rem}.${claim ? ` Ready to claim: ${claim}.` : ""}`;
      })()
    },
    ...(!hasLiveBastionTelemetry ? [{
      id: "task-bastion-sweep",
      title: "Bastion Sweep: Gem Mine, Free Shop Pack, Market Shards & Sparring Pit",
      tier: "A_CORE",
      estMinutes: 2,
      gemEqValue: 65,
      resetLabel: "Daily + Market hourly",
      reason: "Collect 15 Gems/day (Lvl 3 Mine), sweep all 5 monthly Market Ancients & Mystery Shards, click Sparring Pit slots."
    }] : []),
    ...(unlocked.doomTower ? [{
      id: "task-dt-gold-keys",
      title: dtCeilingActive
        ? `Doom Tower Gold Keys Paused ✓ (At Hard F${doomTower.hardFloor} Ceiling Until Reset)`
        : (blockerReports.length > 0
            ? (doomTower.normComplete
                ? `Doom Tower Hard F${doomTower.hardFloor} Attempt (DT Normal 120/120 Done — Push Hard Before Cutoff!)`
                : "Doom Tower Background Auto-Climb (10 Gold Keys — Use Normal Fallback if Stuck!)")
            : (doomTower.normComplete
                ? `Doom Tower Hard F${doomTower.hardFloor} Climb (10 Gold Keys • Normal 120/120 Done)`
                : "Doom Tower Background Auto-Climb (10 Gold Keys)")),
      optional: dtCeilingActive,
      customBadgeText: dtCeilingActive ? "AT CEILING ✓" : null,
      tier: dtCeilingActive ? "C_FULL" : "A_CORE",
      estMinutes: dtCeilingActive ? 0 : 2,
      gemEqValue: dtCeilingActive ? 5 : 150,
      resetLabel: dtCeilingActive
        ? `Paused until ${(dtCeilUntil || "rotation reset").slice(0, 10)} UTC`
        : `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: dtCeilingActive
        ? `Marked at progression ceiling on Hard F${doomTower.hardFloor} — Gold Keys paused until Doom Tower resets${dtCeilUntil ? ` (${dtCeilUntil.slice(0, 10)} UTC)` : ""} or you climb past F${doomTower.hardFloor}. Silver Keys & Secret Rooms stay active.`
        : (doomTower.normComplete
            ? `DT Normal is 120/120 complete, so Gold Keys advance Hard F${doomTower.hardFloor}–F120 (failed attempts cost 0 keys — or click "Mark Ceiling" if stuck until rotation reset).`
            : "Zero-energy passive climb. Failing a floor costs 0 keys; dump unused keys into Normal so zero keys vanish.")
    }] : []),
    ...(unlocked.doomTower && doomTower.totalRemainingUnlocked > 0 ? [{
      id: "task-dt-secret-rooms",
      title: `Doom Tower Secret Rooms (0 Gold Keys — ${doomTower.normRemainingUnlocked} Normal & ${doomTower.hardRemainingUnlocked} Hard unlocked left)`,
      tier: "B_WEEKEND",
      estMinutes: 8,
      gemEqValue: 95,
      resetLabel: `Rotation ends ${(account.dt_cycle_end_utc || "").slice(0, 10)} UTC`,
      reason: `Normal SR: ${doomTower.normCleared}/12 done (${doomTower.normFragsThisCycle}/36 frags). Hard SR unlocked: ${doomTower.hardCleared}/${doomTower.hardUnlocked}. Zero Gold Keys used — feeds Free Champion Chase Portal Bank!`
    }] : []),
    (() => {
      const energyNeedsDrain = energy.isOvercapped || energy.isNearCap || energy.curr >= Math.round(energy.cap * 0.75);
      const sinkLabel = energy.runPlan?.stage || (energy.minoQueue.length > 0 ? `Minotaur 15: ${energy.minoQueue[0].name}` : "Brutal 12-3 / Spider 20");
      return {
        id: "task-drain-energy",
        title: energy.isOvercapped
          ? `URGENT: Drain Active Energy Below ${energy.cap} Cap (${sinkLabel})`
          : (energyNeedsDrain
              ? `Drain Natural Energy (${energy.curr}/${energy.cap} E → ${sinkLabel})`
              : `Energy Regenerating Safely (${energy.curr}/${energy.cap} E — Caps in ${energy.timeToCapText} ✓)`),
        waiting: !energyNeedsDrain,
        tier: energyNeedsDrain ? "A_CORE" : "C_FULL",
        estMinutes: energyNeedsDrain ? 2 : 0,
        gemEqValue: energy.isOvercapped ? 240 : (energyNeedsDrain ? 148 : 15),
        resetLabel: energyNeedsDrain ? `Caps in ${energy.timeToCapText}` : `Safe • Caps in ${energy.timeToCapText}`,
        reason: energyNeedsDrain
          ? `Energy is ${energy.isOvercapped ? "overcapped" : "approaching cap"} (${energy.curr}/${energy.cap} E) — run ${sinkLabel} so 20 E/hr passive regen keeps ticking (~148 Gems/day value).`
          : `Below 75% cap — free 20 E/hr regen is running cleanly with zero waste. When ready to spend, route to ${sinkLabel}.`
      };
    })(),
    ...(unlocked.ironTwins && utc.isSundayVoid ? [{
      id: "task-sunday-void-it",
      title: "SUNDAY ONLY: 6 Free Void Iron Twins Keys (Double Rewards) + Void Keep Check",
      tier: "A_CORE",
      estMinutes: 5,
      gemEqValue: 220,
      resetLabel: `Ends in ${formatDuration(utc.msToDailyReset)}`,
      reason: "Void Iron Twins pays double/boosted Soul Essence ONLY on Sundays UTC. Void Keep also ONLY opens Sundays."
    }] : []),
    ...(unlocked.factionWars ? [{
      id: "task-fw-super",
      title: (() => {
        const qd = liveDynamics.questDynamics;
        if (qd.fwKeysLive === null && qd.pendingFwKeys === 0) return "Faction Wars Crypts (3x Super Raids = 12 Keys)";
        if ((qd.fwKeysLive || 0) === 0 && qd.pendingFwKeys === 0 && qd.remainingFwKeys === 0) return "Faction Wars Complete Today ✓ (0 Keys Left)";
        const cryptNote = qd.fwOpenCrypts.length > 0 ? ` (${qd.fwOpenCrypts.map(c => `${c.name} ${c.keys}`).join(", ")})` : "";
        const bonusNote = qd.pendingFwKeys > 0 ? ` + ${qd.pendingFwKeys} Quest Bonus!` : "";
        return `Faction Wars Crypts: ${qd.fwKeysLive || 0} Keys Left${bonusNote}${cryptNote}`;
      })(),
      tier: (() => {
        const qd = liveDynamics.questDynamics;
        if (qd.fwKeysLive === 0 && qd.pendingFwKeys === 0 && qd.remainingFwKeys === 0) return "C_FULL";
        if (qd.pendingFwKeys > 0 || (qd.fwKeysLive || 0) >= 18) return "A_CORE";
        return "B_WEEKEND";
      })(),
      estMinutes: (liveDynamics.questDynamics.fwKeysLive === 0 && liveDynamics.questDynamics.pendingFwKeys === 0) ? 1 : 4,
      gemEqValue: (() => {
        const qd = liveDynamics.questDynamics;
        if (qd.fwKeysLive === 0 && qd.pendingFwKeys === 0 && qd.remainingFwKeys === 0) return 5;
        return qd.pendingFwKeys > 0 ? 120 : 85;
      })(),
      resetLabel: `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: (() => {
        const qd = liveDynamics.questDynamics;
        if (qd.pendingFwKeys > 0) return `Claim +${qd.pendingFwKeys} bonus FW Crypt Keys from Advanced Quests and spend before 00:00 UTC for Forge mats & Glyphs!`;
        if (qd.fwKeysLive === 0 && qd.remainingFwKeys > 0) return `All natural FW keys spent — finishing today's FW Advanced Quest unlocks +${qd.remainingFwKeys} bonus keys.`;
        if (qd.fwKeysLive === 0) return "All open Faction Wars crypt keys spent for today ✓";
        return "Maintains maxed Forge material buffer for Perception/Resilience silver generation during fusions + Glyphs for PR CvC.";
      })()
    }] : []),
    ...(unlocked.doomTower ? [{
      id: "task-dt-silver-keys",
      title: (() => {
        const qd = liveDynamics.questDynamics;
        if (qd.dtSilverLive === null && qd.pendingDtSilver === 0) return "Doom Tower 10 Silver Keys (Auto Highest Cleared Boss)";
        if ((qd.dtSilverLive || 0) === 0 && qd.pendingDtSilver === 0 && qd.remainingDtSilver === 0) return "Doom Tower Silver Keys Complete Today ✓ (0 Left)";
        const bonus = qd.pendingDtSilver > 0 ? ` + ${qd.pendingDtSilver} Ready in Quests!` : "";
        return `Doom Tower Silver Keys (${qd.dtSilverLive ?? 0} Live${bonus})`;
      })(),
      tier: (liveDynamics.questDynamics.dtSilverLive === 0 && liveDynamics.questDynamics.pendingDtSilver === 0 && liveDynamics.questDynamics.remainingDtSilver === 0) ? "C_FULL" : "B_WEEKEND",
      estMinutes: (liveDynamics.questDynamics.dtSilverLive === 0 && liveDynamics.questDynamics.pendingDtSilver === 0) ? 1 : 3,
      gemEqValue: (liveDynamics.questDynamics.dtSilverLive === 0 && liveDynamics.questDynamics.pendingDtSilver === 0 && liveDynamics.questDynamics.remainingDtSilver === 0) ? 5 : (liveDynamics.questDynamics.pendingDtSilver > 0 ? 95 : 70),
      resetLabel: `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: liveDynamics.questDynamics.pendingDtSilver > 0
        ? `Claim +${liveDynamics.questDynamics.pendingDtSilver} bonus Silver Keys from Advanced Quests and auto-farm cleared DT Boss before 00:00 UTC!`
        : "Farms Lethal / Guardian / Untouchable Forge materials and satisfies Silver Key Advanced Quest."
    }] : []),
    ...(utc.dow === 2 ? [{
      id: "task-clan-quests",
      title: "Tuesday Clan Quests & Clan Shop Check (1,000 Energy / Void / Relics)",
      tier: "B_WEEKEND",
      estMinutes: 2,
      gemEqValue: 140,
      resetLabel: "Refreshed Tue 08:00 UTC",
      reason: "Grab 3 clean Clan Quests early and check Clan Shop for 1,000 Energy."
    }] : []),
    ...(unlocked.grimForest ? [{
      id: "task-grim-forest",
      title: `Grim Forest: Spend ${account.distorted_energy ?? 30} Distorted Energy (Zero Standard Energy Cost!)`,
      tier: "A_CORE",
      estMinutes: 5,
      gemEqValue: 175,
      resetLabel: `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: "30 Distorted Energy/day (Lvl 55+) prints Mercurial gear, Mythical Relic frags, Soulstones & Anaxia frags — far more accessible than Cursed City!"
    }] : []),
    ...(unlocked.abyssDevourer ? [{
      id: "task-abyss-devourer",
      title: (Number(account.abyss_keys ?? 2) === 0)
        ? "Weekly Abyss Devourer Complete ✓ (0/3 keys left)"
        : `Weekly Abyss Devourer Co-Op (${account.abyss_keys ?? 2}/3 keys — Update 12.00)`,
      tier: Number(account.abyss_keys ?? 2) === 0 ? "C_FULL" : "B_WEEKEND",
      estMinutes: Number(account.abyss_keys ?? 2) === 0 ? 0 : 5,
      gemEqValue: Number(account.abyss_keys ?? 2) === 0 ? 10 : 110,
      resetLabel: "Weekly (28-day champ lock)",
      reason: Number(account.abyss_keys ?? 2) === 0
        ? "All 3 weekly Abyss Devourer keys spent ✓"
        : "Spend 3 free weekly keys (Lvl 37+) for Bitter Eyes (Faction Talent Pins) & Devourer Relics. Note: used champions lock for the 28-day cycle."
    }] : []),
    ...(unlocked.hydra ? [{
      id: "task-hydra",
      title: (() => {
        const cb = liveDynamics.clanBoss;
        const hKeys = Number(account.hydra_keys_remaining || 0);
        const topH = cb.hydraHighestTopChest;
        if (hKeys === 0) return `Hydra Weekly Complete ✓${topH ? ` (${topH.difficulty} ${topH.damage_m}M)` : " (0/3 keys left)"}`;
        if (hydraRosterCeilingHit && topH) {
          return `Hydra ${topH.difficulty} ✓ (${topH.damage_m}M${topH.boss_downed ? " • 2×" : ""}) — ${hKeys} Optional Leftover Key${hKeys > 1 ? "s" : ""}`;
        }
        return `Hydra Weekly Clan Boss (${hKeys}/3 keys${cb.hydraTopChests > 0 ? ` • ${cb.hydraTopChests} top chest ✓` : ""})`;
      })(),
      optional: hydraRosterCeilingHit,
      tier: (Number(account.hydra_keys_remaining || 0) === 0 || hydraRosterCeilingHit) ? "C_FULL" : "B_WEEKEND",
      estMinutes: (Number(account.hydra_keys_remaining || 0) === 0 || hydraRosterCeilingHit) ? 0 : 6,
      gemEqValue: Number(account.hydra_keys_remaining || 0) === 0 ? 10 : (hydraRosterCeilingHit ? 25 : 165),
      resetLabel: hydraRosterCeilingHit ? "Core chest locked ✓ (Wed 13:00 UTC)" : "Resets Wed 13:00 UTC",
      reason: (() => {
        const hKeys = Number(account.hydra_keys_remaining || 0);
        const topH = liveDynamics.clanBoss.hydraHighestTopChest;
        if (hKeys === 0) return "All 3 weekly Hydra keys spent ✓";
        if (hydraRosterCeilingHit) {
          return `Your core 6 already locked ${topH?.difficulty || "Hydra"} top chest (${topH?.damage_m}M ✓${topH?.boss_downed ? ", Clan Downed 2×" : ""}) and can't be reused this week. With ${hydraSixStars}/18 6★s built, throw a quick auto B-team at Normal (1.66M+ for bonus Mithrala frags), save 1 key for Advanced Quest, or safely skip.`;
        }
        return "Run Team 1 on your highest top-chest difficulty first; hold 1 key late-week if needed for Advanced Quest.";
      })()
    }] : []),
    ...(unlocked.chimera ? [{
      id: "task-chimera",
      title: (() => {
        const cb = liveDynamics.clanBoss;
        const cKeys = Number(account.chimera_keys_remaining || 0);
        const topC = cb.chimeraHighestTopChest;
        const progC = cb.chimeraInProgressTier;
        if (cKeys === 0) {
          const keyTag = topC?.keys_spent ? `${topC.keys_spent}-Key ` : "";
          return `Chimera Weekly Complete ✓${topC ? ` (${keyTag}${topC.difficulty} ${topC.damage_m}M)` : " (0/2 keys left)"}`;
        }
        if (!utc.chimera.isOpen) return `Chimera Closed (${cKeys}/2 keys • ${utc.chimera.countdownText})`;
        if (progC) return `Chimera Weekly (${cKeys}/2 keys • ${progC.difficulty} ${progC.damage_m}/${progC.top_threshold_m}M — Reuse Team!)`;
        if (topC) return `Chimera Weekly (${cKeys}/2 key left • ${topC.difficulty} ${topC.damage_m}M ✓ — Push Next Tier!)`;
        return `Chimera Weekly Clan Boss (${cKeys}/2 keys • No Champ Lockout)`;
      })(),
      waiting: !utc.chimera.isOpen && Number(account.chimera_keys_remaining || 0) > 0,
      tier: (Number(account.chimera_keys_remaining || 0) === 0 || !utc.chimera.isOpen) ? "C_FULL" : "B_WEEKEND",
      estMinutes: (Number(account.chimera_keys_remaining || 0) === 0 || !utc.chimera.isOpen) ? 0 : 4,
      gemEqValue: Number(account.chimera_keys_remaining || 0) === 0 ? 10 : (!utc.chimera.isOpen ? 15 : 155),
      resetLabel: utc.chimera.countdownText,
      reason: (() => {
        const cb = liveDynamics.clanBoss;
        const cKeys = Number(account.chimera_keys_remaining || 0);
        const topC = cb.chimeraHighestTopChest;
        const progC = cb.chimeraInProgressTier;
        if (cKeys === 0) {
          return topC
            ? `All weekly Chimera keys spent ✓ (${topC.difficulty} Top Chest locked at ${topC.damage_m}M${topC.keys_spent ? ` in ${topC.keys_spent} key${topC.keys_spent === 1 ? "" : "s"}` : ""}).`
            : "All weekly Chimera keys spent ✓";
        }
        if (!utc.chimera.isOpen) return "Chimera is between weekly cycles — keys wait until Friday 11:30 UTC.";
        if (progC) {
          return `Chimera has NO champion lockout — reuse your exact same 5-champ team on Key #2 (+${progC.damage_to_top_m}M needed) to lock ${progC.difficulty} Top Chest (${progC.top_threshold_m}M)!`;
        }
        if (topC) {
          return `${topC.difficulty} Top Chest is already locked (${topC.damage_m}M ✓) and Chimera has NO champion lockout — reuse your best 5-champ team on your remaining key to test the next difficulty (Brutal 36.0M Embrys target) or grab Trials!`;
        }
        return "Zero-energy Quick Battle — Chimera has NO champion lockout, so you can reuse your single best 5-champ team on BOTH weekly keys to 2-key Hard (20.5M) or Brutal (36.0M)! Save 1 key late-week if needed for Advanced Quest.";
      })()
    }] : []),
    {
      id: "task-adv-quests-fast",
      title: (() => {
        const qd = liveDynamics.questDynamics;
        const aq = db.live_quests?.groups?.find(g => g.group === "advanced");
        if (qd.escalateAdvQuestForCb) {
          return `PRIORITY: ${qd.questCbKeyPending ? "Claim" : "Finish"} Advanced Quest +1 CB Key (Rescues ${liveDynamics.clanBoss.rescueTarget?.difficulty || "CB"} Top Chest!)`;
        }
        if (!aq) return "Fast Advanced Quests + 1/Day Free Reroll (Enforce 40-Gem Abort Rule)";
        if (aq.total > 0 && aq.completed >= aq.total && Number(aq.readyToClaim || 0) === 0) {
          return `Advanced Quests Complete Today ✓ (${aq.completed}/${aq.total})`;
        }
        return `Advanced Quests (${aq.completed}/${aq.total} done${aq.readyToClaim > 0 ? ` • ${aq.readyToClaim} CLAIM NOW` : ""})`;
      })(),
      tier: (() => {
        const aq = db.live_quests?.groups?.find(g => g.group === "advanced");
        if (liveDynamics.questDynamics.escalateAdvQuestForCb) return "A_CORE";
        if (aq && aq.total > 0 && aq.completed >= aq.total && Number(aq.readyToClaim || 0) === 0) return "C_FULL";
        return "B_WEEKEND";
      })(),
      estMinutes: (() => {
        const aq = db.live_quests?.groups?.find(g => g.group === "advanced");
        return (aq && aq.total > 0 && aq.completed >= aq.total && Number(aq.readyToClaim || 0) === 0) ? 0 : 8;
      })(),
      gemEqValue: liveDynamics.questDynamics.escalateAdvQuestForCb ? 480 : 85,
      resetLabel: `Resets in ${formatDuration(utc.msToDailyReset)}`,
      reason: (() => {
        const qd = liveDynamics.questDynamics;
        const aq = db.live_quests?.groups?.find(g => g.group === "advanced");
        if (qd.escalateAdvQuestForCb) {
          return `${liveDynamics.clanBoss.dlSummary} Completing/claiming the +1 CB Key Advanced Quest saves 100 Gems and secures your top chest!`;
        }
        if (!aq) return "Collect easy individual rewards (5 Gems, 50 E) & 130 E completion bonus. Abort cleanly at 9/10 if final quest costs >40 Gems.";
        if (aq.total > 0 && aq.completed >= aq.total && Number(aq.readyToClaim || 0) === 0) {
          return "All advanced quests completed and claimed for today ✓";
        }
        const rem = (aq.remainingQuests || []).slice(0, 5).map(cleanQ).filter(Boolean).join(", ") || "All complete!";
        const more = (aq.remainingQuests || []).length > 5 ? ` (+${aq.remainingQuests.length - 5} more)` : "";
        const claim = (aq.readyToClaimQuests || []).map(cleanQ).filter(Boolean).join(", ");
        const rewardHints = [
          qd.pendingEnergyEq > 0 ? `+${qd.pendingEnergyEq}E ready` : "",
          qd.pendingFwKeys > 0 ? `+${qd.pendingFwKeys} FW keys ready` : "",
          qd.pendingDtSilver > 0 ? `+${qd.pendingDtSilver} DT Silver ready` : "",
          qd.pendingCbKeys > 0 ? `+${qd.pendingCbKeys} CB key ready` : ""
        ].filter(Boolean).join(", ");
        return `Remaining: ${rem}${more}.${claim ? ` Ready to claim: ${claim}.` : ""}${rewardHints ? ` Rewards queued: ${rewardHints}.` : ""} Enforce 40-Gem abort rule.`;
      })()
    },
    ...(unlocked.liveArena ? [{
      id: "task-live-arena",
      title: "Live Arena (~3 Quick Wins/Day for Primal Quartz Chest)",
      tier: "C_FULL",
      estMinutes: 15,
      gemEqValue: 95,
      resetLabel: utc.liveArena.countdownText,
      reason: "35 wins/chest nets ~3–4 Primal Shards/month. Skip guilt-free on busy weekends."
    }] : []),
    ...(unlocked.tagArena ? [{
      id: "task-tta-bazaar",
      title: "Tag Team Arena & Bazaar (Daily Drexthar Frag + Weekly 300 Energy & 1 Ancient)",
      tier: "C_FULL",
      estMinutes: 10,
      gemEqValue: 65,
      resetLabel: "Daily Drexthar (24h) • Weekly Mon 06:00 UTC",
      reason: "Buy 1 Drexthar Bloodtwin fragment daily (24h timer) + weekly 300 Energy (1,000 Bars, ~40% better Gem ROI than Ancients) & 1 Ancient (1,200 Bars)."
    }] : []),
    ...(unlocked.cursedCity ? [{
      id: "task-cursed-city-grim",
      title: "Cursed City (Sintranos) & Grim Forest (Park Energy Tiles for Fusions!)",
      tier: "C_FULL",
      estMinutes: 25,
      gemEqValue: 75,
      resetLabel: "Monthly cycle",
      reason: "Leave stage-clear energy tiles unclaimed off-season as an on-demand fusion battery. First item dropped in Weekend Triage."
    }] : [])
  ];
  const isNearDailyReset = utc.msToDailyReset <= 3 * 3600 * 1000;
  const isNearCbReset = utc.msToCbReset <= 3 * 3600 * 1000;
  const dailyQGroup = db.live_quests?.groups?.find(g => g.group === "daily");
  const advQGroup = db.live_quests?.groups?.find(g => g.group === "advanced");
  const dailyAllDone = Boolean(dailyQGroup && dailyQGroup.total > 0 && dailyQGroup.completed >= dailyQGroup.total && Number(dailyQGroup.readyToClaim || 0) === 0);
  const advAllDone = Boolean(advQGroup && advQGroup.total > 0 && advQGroup.completed >= advQGroup.total && Number(advQGroup.readyToClaim || 0) === 0);
  const candidateTasks = rawTasks.map(t => {
    // Reserve PRIORITY strictly for actively expiring or blocking items (eliminate priority inflation!)
    let isUrgentPriority = false;
    let badgeText = t.tier === "A_CORE" ? "CORE DAILY" : t.tier === "B_WEEKEND" ? "HIGH VALUE" : "OPTIONAL";
    let badgeClass = t.tier === "A_CORE" ? "info" : "muted";

    if (t.id === "task-drain-energy" && energy.isOvercapped) {
      isUrgentPriority = true; badgeText = "BLOCKING (OVERCAP)"; badgeClass = "fail";
    } else if (t.id === "task-drain-energy" && energy.isNearCap) {
      isUrgentPriority = true; badgeText = "NEAR CAP"; badgeClass = "warn";
    } else if (t.id === "task-sunday-void-it") {
      isUrgentPriority = true; badgeText = "EXPIRING (SUN ONLY)"; badgeClass = "gold";
    } else if (t.id === "task-demon-lord" && (liveDynamics.clanBoss.dlMode === "rescue_key" || (isNearCbReset && !liveDynamics.clanBoss.bothTopLocked))) {
      isUrgentPriority = true; badgeText = "PRIORITY (CB RESET)"; badgeClass = "fail";
    } else if (t.id === "task-adv-quests-fast" && liveDynamics.questDynamics.escalateAdvQuestForCb) {
      isUrgentPriority = true; badgeText = "PRIORITY (CB KEY)"; badgeClass = "fail";
    } else if (t.id === "task-daily-7" && !dailyAllDone && ((dailyQGroup && dailyQGroup.readyToClaim > 0) || isNearDailyReset)) {
      isUrgentPriority = true; badgeText = dailyQGroup?.readyToClaim > 0 ? "CLAIM NOW" : "EXPIRING SOON"; badgeClass = "gold";
    } else if (t.id === "task-fw-super" && liveDynamics.questDynamics.pendingFwKeys > 0 && isNearDailyReset) {
      isUrgentPriority = true; badgeText = "EXPIRING KEYS"; badgeClass = "gold";
    } else if (t.id === "task-dt-gold-keys" && !dtCeilingActive && isNearDailyReset && Number(account.dt_gold_keys_today ?? 10) > 0) {
      isUrgentPriority = true; badgeText = "EXPIRING KEYS"; badgeClass = "gold";
    }

    const autoCompleted = Boolean(
      (t.id === "task-demon-lord" && liveDynamics.clanBoss.dlMode === "all_done") ||
      (t.id === "task-daily-7" && dailyAllDone) ||
      (t.id === "task-adv-quests-fast" && advAllDone) ||
      (t.id === "task-fw-super" && liveDynamics.questDynamics.fwKeysLive === 0 && liveDynamics.questDynamics.pendingFwKeys === 0 && liveDynamics.questDynamics.remainingFwKeys === 0) ||
      (t.id === "task-dt-silver-keys" && liveDynamics.questDynamics.dtSilverLive === 0 && liveDynamics.questDynamics.pendingDtSilver === 0 && liveDynamics.questDynamics.remainingDtSilver === 0) ||
      (t.id === "task-grim-forest" && account.distorted_energy === 0) ||
      (t.id === "task-abyss-devourer" && account.abyss_keys === 0) ||
      (t.id === "task-hydra" && Number(account.hydra_keys_remaining || 0) === 0) ||
      (t.id === "task-chimera" && Number(account.chimera_keys_remaining || 0) === 0)
    );

    const isWaiting = Boolean(t.waiting);
    const isOptional = Boolean(t.optional);
    if (isWaiting) {
      isUrgentPriority = false;
      badgeText = t.resetLabel ? t.resetLabel.toUpperCase() : "WAITING";
      badgeClass = "muted";
    } else if (isOptional && !autoCompleted) {
      isUrgentPriority = false;
      badgeText = t.customBadgeText || "CORE ✓ • OPTIONAL";
      badgeClass = "pass";
    }

    return {
      ...t,
      estMinutes: (autoCompleted || isWaiting || isOptional) ? 0 : t.estMinutes,
      isUrgentPriority: (autoCompleted || isWaiting || isOptional) ? false : isUrgentPriority,
      badgeText: autoCompleted ? "DONE ✓" : badgeText,
      badgeClass: autoCompleted ? "pass" : badgeClass,
      gemEqPerMin: Number((t.gemEqValue / Math.max(1, t.estMinutes)).toFixed(1)),
      completed: autoCompleted || completedSet.has(t.id)
    };
  });

  // Stage 5: Time-Budget Knapsack sorted by urgent expiring/blocking first, then tier priority, then Gem-Eq / min
  const tierRank = { A_CORE: 1, B_WEEKEND: 2, C_FULL: 3 };
  const sortedTasks = [...candidateTasks].sort((a, b) => {
    if (a.isUrgentPriority !== b.isUrgentPriority) return a.isUrgentPriority ? -1 : 1;
    if (tierRank[a.tier] !== tierRank[b.tier]) return tierRank[a.tier] - tierRank[b.tier];
    return b.gemEqPerMin - a.gemEqPerMin;
  });

  const selectedTasks = [];
  const deferredTasks = [];
  let usedMinutes = 0;

  for (const task of sortedTasks) {
    if (usedMinutes + task.estMinutes <= availMinutes) {
      selectedTasks.push(task);
      usedMinutes += task.estMinutes;
    } else {
      deferredTasks.push(task);
    }
  }

  // Determine single crisp "DO THIS RIGHT NOW" action for One-Screen Sidekick HUD (skip completed, waiting-for-key, and optional leftover-key tasks!)
  const firstUnfinished = selectedTasks.find(t => !t.completed && !t.waiting && !t.optional);
  let nextBestAction = {
    label: "ALL DAILY PRIORITIES COMPLETE",
    detail: "Burn any spare natural energy below 130 cap in Minotaur 15 or Brutal 12-3 food prep.",
    urgency: "pass"
  };
  if (energy.isOvercapped) {
    nextBestAction = {
      label: `DRAIN ENERGY NOW (${energy.curr}/${energy.cap} E)`,
      detail: utc.isSundayVoid
        ? "Run Sunday Void Iron Twins (6 keys) or Void Keep immediately so 20 E/hr regen resumes."
        : (energy.minoQueue.length > 0
            ? `Launch Minotaur 15 Super Raids (${energy.minoQueue[0].name}) to resume 20 E/hr regen.`
            : "Run Super Raids to drop below 130 cap and resume passive regen."),
      urgency: "fail"
    };
  } else if (firstUnfinished) {
    nextBestAction = {
      label: firstUnfinished.title,
      detail: `${firstUnfinished.estMinutes}m • ${firstUnfinished.resetLabel} — ${firstUnfinished.reason}`,
      urgency: firstUnfinished.tier === "A_CORE" ? "gold" : "info"
    };
  }

  return {
    nowIso: now.toISOString(),
    utc,
    accountStage,
    operatingMode,
    modeLabel,
    modeDescription,
    availMinutes,
    usedMinutes,
    readiness,
    ccFusions,
    overlaps,
    energy,
    liveCbKeys,
    doomTower,
    dtBossSuggestions,
    soulEconomy,
    grimForestDecks,
    shopsAdvisor,
    sparringPitAdvisor,
    eventRestrictedTeams,
    bastionSweep,
    blockerReports,
    borgothPlan,
    speedGuard,
    roadmapReadiness,
    dungeonMode,
    silverForecast,
    pullPlanner,
    journey,
    liveDynamics,
    teamComposer,
    activityTop3,
    buildPriorities,
    bookRoi,
    rosterBreadth,
    tagAudit,
    criticalAlerts,
    selectedTasks,
    deferredTasks,
    allTasks: sortedTasks,
    nextBestAction
  };
}
