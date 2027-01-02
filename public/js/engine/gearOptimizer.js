// =========================================================================
// RAID F2P LOCAL GEAR OPTIMIZER — CHAMPION & JOINT WHOLE-TEAM SOLVER
// 100% Read-Only • Affinity Great Hall + Live Arena Area Bonuses + Faction Guardians
// Unlike greedy top-down optimizers (Champ 1 -> Champ 2 -> leftovers),
// optimizeTeamJoint() solves ALL champions simultaneously + runs cross-champion
// piece swaps to maximize total team capability and floor satisfaction.
// =========================================================================

export const ARTIFACT_SLOTS = [
  { id: 5, key: "weapon", label: "Weapon", short: "Wpn", isAccessory: false },
  { id: 1, key: "helmet", label: "Helmet", short: "Hlm", isAccessory: false },
  { id: 6, key: "shield", label: "Shield", short: "Shd", isAccessory: false },
  { id: 3, key: "gloves", label: "Gloves", short: "Glv", isAccessory: false },
  { id: 2, key: "chest", label: "Chestplate", short: "Chs", isAccessory: false },
  { id: 4, key: "boots", label: "Boots", short: "Bts", isAccessory: false },
  { id: 7, key: "ring", label: "Ring", short: "Rng", isAccessory: true },
  { id: 8, key: "amulet", label: "Amulet", short: "Amu", isAccessory: true },
  { id: 9, key: "banner", label: "Banner", short: "Bnr", isAccessory: true }
];

export const SLOT_BY_ID = Object.fromEntries(ARTIFACT_SLOTS.map(s => [s.id, s]));

export const STAT_ID_LABELS = {
  1: "HP", 2: "ATK", 3: "DEF", 4: "SPD", 5: "RES", 6: "ACC", 7: "C.RATE", 8: "C.DMG"
};

export const AREA_OPTIONS = [
  { id: "", label: "Global / Arena (Affinity Great Hall Only)" },
  { id: "Demon Lord", label: "Demon Lord (Clan Boss)" },
  { id: "Hydra", label: "Hydra" },
  { id: "Dragon", label: "Dragon's Lair" },
  { id: "Spider", label: "Spider's Den" },
  { id: "Fire Knight", label: "Fire Knight's Castle" },
  { id: "Ice Golem", label: "Ice Golem's Peak" },
  { id: "Doom Tower", label: "Doom Tower" },
  { id: "Faction Wars", label: "Faction Wars" },
  { id: "Cursed City", label: "Cursed City" },
  { id: "Iron Twins", label: "Iron Twins Fortress" },
  { id: "Sand Devil", label: "Sand Devil's Necropolis" },
  { id: "Phantom Shogun", label: "Phantom Shogun's Grove" },
  { id: "Siege", label: "Siege" }
];

// Exact Raid ArtifactSetKindId catalog (classic 2pc/4pc + modern variable 1pc-9pc sets)
// lore: true means Lore of Steel mastery multiplies stat bonuses by 1.15x
// speedTuneUnsafe: true flags extra-turn / random cooldown / TM-proc sets that break Clan Boss speed tunes
export const SET_CATALOG = {
  1:  { name: "Life", req: 2, lore: true, bonuses: { hpPct: 15 } },
  2:  { name: "Offense", req: 2, lore: true, bonuses: { atkPct: 15 } },
  3:  { name: "Defense", req: 2, lore: true, bonuses: { defPct: 15 } },
  4:  { name: "Speed", req: 2, lore: true, bonuses: { spdPct: 12 } },
  5:  { name: "Critical Rate", req: 2, lore: true, bonuses: { cr: 12 } },
  6:  { name: "Crit Damage", req: 2, lore: true, bonuses: { cd: 20 } },
  7:  { name: "Accuracy", req: 2, lore: true, bonuses: { acc: 40 } },
  8:  { name: "Resistance", req: 2, lore: true, bonuses: { res: 40 } },
  9:  { name: "Lifesteal", req: 4, bonuses: {} },
  10: { name: "Fury", req: 4, bonuses: {} },
  11: { name: "Daze", req: 4, bonuses: {} },
  12: { name: "Cursed", req: 4, bonuses: {} },
  13: { name: "Frost", req: 4, bonuses: {} },
  14: { name: "Frenzy", req: 4, speedTuneUnsafe: true, bonuses: {} },
  15: { name: "Regeneration", req: 4, bonuses: {} },
  16: { name: "Immunity", req: 4, bonuses: {} },
  17: { name: "Shield", req: 4, bonuses: {} },
  18: { name: "Relentless", req: 4, speedTuneUnsafe: true, bonuses: {} },
  19: { name: "Savage", req: 4, bonuses: { ignDef: 25 } },
  20: { name: "Destroy", req: 4, bonuses: {} },
  21: { name: "Stun", req: 4, bonuses: {} },
  22: { name: "Toxic", req: 4, bonuses: {} },
  23: { name: "Taunting", req: 4, bonuses: {} },
  24: { name: "Retaliation", req: 4, bonuses: {} },
  25: { name: "Avenging", req: 4, bonuses: {} },
  26: { name: "Stalwart", req: 4, bonuses: {} },
  27: { name: "Reflex", req: 4, speedTuneUnsafe: true, bonuses: {} },
  28: { name: "Curing", req: 4, bonuses: {} },
  29: { name: "Cruel", req: 2, lore: true, bonuses: { atkPct: 15, ignDef: 5 } },
  30: { name: "Immortal", req: 2, lore: true, bonuses: { hpPct: 15 } },
  31: { name: "Divine Offense", req: 2, lore: true, bonuses: { atkPct: 15 } },
  32: { name: "Divine Crit Rate", req: 2, lore: true, bonuses: { cr: 12 } },
  33: { name: "Divine Life", req: 2, lore: true, bonuses: { hpPct: 15 } },
  34: { name: "Divine Speed", req: 2, lore: true, bonuses: { spdPct: 12 } },
  35: { name: "Swift Parry", req: 4, lore: true, bonuses: { spdPct: 18, cd: 30 } },
  36: { name: "Deflection", req: 4, lore: true, bonuses: { hpPct: 20, defPct: 20 } },
  37: { name: "Resilience", req: 2, lore: true, bonuses: { hpPct: 10, defPct: 10 } },
  38: { name: "Perception", req: 2, lore: true, bonuses: { acc: 40, spdPct: 5 } },
  39: { name: "Fatal", req: 2, lore: true, bonuses: { atkPct: 15, cr: 5 } },
  40: { name: "Untouchable", req: 4, lore: true, bonuses: { res: 40 } },
  41: { name: "Affinitybreaker", req: 4, lore: true, bonuses: { cd: 30 } },
  42: { name: "Frostbite", req: 2, lore: true, bonuses: {} },
  43: { name: "Bloodthirst", req: 4, lore: true, bonuses: { cr: 12 } },
  44: { name: "Guardian", req: 4, bonuses: {} },
  45: { name: "Fortitude", req: 2, lore: true, bonuses: { res: 40, defPct: 10 } },
  46: { name: "Lethal", req: 4, lore: true, bonuses: { cr: 10, ignDef: 25 } },
  47: { name: "Protection", variable: true, steps: { 1: { res: 20 }, 2: { hpPct: 15 }, 3: { spdPct: 12 }, 4: {}, 5: { spdPct: 12 }, 6: {}, 7: { hpPct: 15 }, 8: { spdPct: 12 }, 9: {} } },
  48: { name: "Stoneskin", variable: true, steps: { 1: { hpPct: 8 }, 2: { res: 40 }, 3: { defPct: 15 }, 4: {}, 5: { defPct: 15 }, 6: {} } },
  49: { name: "Instinct", req: 4, lore: true, bonuses: { spdPct: 12, ignDef: 20 } },
  50: { name: "Bolster", req: 4, bonuses: { hpPct: 10 } },
  51: { name: "Defiant", req: 2, lore: true, bonuses: { defPct: 10 } },
  52: { name: "Righteous", req: 2, lore: true, bonuses: { spdPct: 10, res: 40 } },
  53: { name: "Impulse", req: 2, lore: true, speedTuneUnsafe: true, bonuses: { spdPct: 12 } },
  54: { name: "Zeal", req: 2, lore: true, bonuses: { cd: 20 } },
  55: { name: "Supersonic", variable: true, speedTuneUnsafe: true, steps: { 1: { res: 20 }, 2: { hpPct: 10 }, 3: { spdPct: 10 }, 4: {}, 5: { spdPct: 10 }, 6: {}, 7: { spdPct: 10 }, 8: {}, 9: {} } },
  56: { name: "Merciless", variable: true, speedTuneUnsafe: true, steps: { 1: { atkPct: 10 }, 2: { cd: 15 }, 3: { spdPct: 5 }, 4: {}, 5: { atkPct: 15 }, 6: { ignDef: 35 }, 7: { cd: 15 }, 8: { spdPct: 5 }, 9: {} } },
  57: { name: "Righteous", req: 2, lore: true, bonuses: { spdPct: 10, res: 40 } },
  58: { name: "Supersonic", variable: true, speedTuneUnsafe: true, steps: { 1: { res: 20 }, 2: { hpPct: 10 }, 3: { spdPct: 10 }, 4: {}, 5: { spdPct: 10 }, 6: {}, 7: { spdPct: 10 }, 8: {}, 9: {} } },
  59: { name: "Slayer", variable: true, steps: { 1: { cr: 5 }, 2: { spdPct: 5 }, 3: { cd: 15 }, 4: { ignDef: 15 }, 5: { cr: 10 }, 6: { ignDef: 15 }, 7: { cd: 15 }, 8: { spdPct: 10 }, 9: {} } },
  60: { name: "Slayer", variable: true, steps: { 1: { cr: 5 }, 2: { spdPct: 5 }, 3: { cd: 15 }, 4: { ignDef: 15 }, 5: { cr: 10 }, 6: { ignDef: 15 }, 7: { cd: 15 }, 8: { spdPct: 10 }, 9: {} } },
  61: { name: "Feral", variable: true, steps: { 1: { acc: 40 }, 2: { spdPct: 5 }, 3: { acc: 40 }, 4: {}, 5: { spdPct: 10 }, 6: {}, 7: { acc: 40 }, 8: { spdPct: 10 }, 9: {} } },
  62: { name: "Pinpoint", variable: true, steps: { 1: { acc: 20 }, 2: { spdPct: 10 }, 3: { acc: 20 }, 4: {}, 5: { spdPct: 10 }, 6: {}, 7: { acc: 20 }, 8: { spdPct: 10 }, 9: {} } },
  63: { name: "Savage/Relic", req: 4, bonuses: { ignDef: 25 } },
  64: { name: "Rebirth", variable: true, steps: { 1: { res: 20 }, 2: { spdPct: 5 }, 3: { res: 30 }, 4: {}, 5: { spdPct: 10 } } },
  65: { name: "Chronophage", variable: true, steps: { 1: { hpPct: 10 }, 2: { res: 30 }, 3: { spdPct: 10 }, 4: {} } },
  66: { name: "On Guard", variable: true, steps: { 1: { hpPct: 10 }, 2: { res: 30 }, 3: { spdPct: 10 }, 4: {} } },
  1000: { name: "Refresh", req: 1, speedTuneUnsafe: true, bonuses: {} },
  1001: { name: "Cleansing", req: 1, bonuses: {} },
  1002: { name: "Bloodshield", req: 1, bonuses: {} },
  1003: { name: "Reaction", req: 1, bonuses: {} },
  1004: { name: "Revenge", req: 1, bonuses: {} }
};

export function getSetName(setId) {
  return SET_CATALOG[Number(setId)]?.name || (Number(setId) > 0 ? `Set #${setId}` : "None");
}

// Exact Raid Level-16 Primary Stat lookup by Rank (4*, 5*, 6*) for "+16 Projection"
function getProjectedLvl16Primary(slotId, rank, statId, isPct, curVal) {
  const r = Math.max(1, Math.min(6, Number(rank || 5)));
  if (r < 4) return curVal;
  // Flat Weapon/Helmet/Shield primaries
  if (slotId === 5 && statId === 2 && !isPct) return r === 6 ? 265 : r === 5 ? 225 : 160;
  if (slotId === 1 && statId === 1 && !isPct) return r === 6 ? 4080 : r === 5 ? 3480 : 2520;
  if (slotId === 6 && statId === 3 && !isPct) return r === 6 ? 265 : r === 5 ? 225 : 160;
  // Boots Speed
  if (slotId === 4 && statId === 4 && !isPct) return r === 6 ? 45 : r === 5 ? 40 : 35;
  // Gloves/Chest/Boots % HP/ATK/DEF
  if ((slotId === 2 || slotId === 3 || slotId === 4) && isPct && (statId === 1 || statId === 2 || statId === 3)) {
    return r === 6 ? 60 : r === 5 ? 50 : 40;
  }
  // Gloves C.RATE / C.DMG
  if (slotId === 3 && statId === 7) return r === 6 ? 60 : r === 5 ? 50 : 40;
  if (slotId === 3 && statId === 8) return r === 6 ? 80 : r === 5 ? 65 : 50;
  // Chest / Banner ACC / RES
  if ((slotId === 2 || slotId === 9) && (statId === 5 || statId === 6)) return r === 6 ? 96 : r === 5 ? 78 : 60;
  // Ring / Banner flat HP/ATK/DEF
  if ((slotId === 7 || slotId === 9) && !isPct) {
    if (statId === 1) return r === 6 ? 4080 : r === 5 ? 3480 : 2520;
    if (statId === 2 || statId === 3) return r === 6 ? 265 : r === 5 ? 225 : 160;
  }
  // Amulet C.DMG / ACC / RES / HP / ATK / DEF
  if (slotId === 8) {
    if (statId === 8) return r === 6 ? 40 : r === 5 ? 33 : 25;
    if (statId === 5 || statId === 6) return r === 6 ? 48 : r === 5 ? 39 : 30;
    if (statId === 1) return r === 6 ? 4080 : r === 5 ? 3480 : 2520;
    if (statId === 2 || statId === 3) return r === 6 ? 265 : r === 5 ? 225 : 160;
  }
  return curVal;
}

// Precompute fast flat/pct stat vectors on every artifact for microsecond scoring!
export function preprocessArtifacts(rawArtifacts, { project16 = false } = {}) {
  const list = [];
  for (const a of (rawArtifacts || [])) {
    if (!a || !a.id || !a.slot || !a.p) continue;
    const item = {
      id: Number(a.id),
      slot: Number(a.slot),
      set: Number(a.set || 0),
      rank: Number(a.rank || 0),
      rar: Number(a.rar || 0),
      lvl: Number(a.lvl || 0),
      frac: Number(a.frac || 0),
      hero: Number(a.hero || 0),
      rawPrimary: a.p,
      rawSubstats: Array.isArray(a.s) ? a.s : [],
      rawAscend: a.a || null,
      hp: 0, hpPct: 0,
      atk: 0, atkPct: 0,
      def: 0, defPct: 0,
      spd: 0, acc: 0, res: 0, cr: 0, cd: 0
    };

    const addStat = (statId, val, isPct) => {
      const v = Number(val || 0);
      if (!v) return;
      switch (Number(statId)) {
        case 1: if (isPct) item.hpPct += v; else item.hp += v; break;
        case 2: if (isPct) item.atkPct += v; else item.atk += v; break;
        case 3: if (isPct) item.defPct += v; else item.def += v; break;
        case 4: if (!isPct) item.spd += v; break;
        case 5: item.res += v; break;
        case 6: item.acc += v; break;
        case 7: item.cr += v; break;
        case 8: item.cd += v; break;
      }
    };

    const pStat = Number(a.p[0]);
    const pIsPct = Boolean(a.p[2]);
    let pVal = Number(a.p[1] || 0);
    if (project16 && item.lvl < 16) {
      const proj = getProjectedLvl16Primary(item.slot, item.rank, pStat, pIsPct, pVal);
      if (proj > pVal) {
        pVal = proj;
        item.projected16 = true;
      }
    }
    item.primaryLabel = `${STAT_ID_LABELS[pStat] || "?"} ${pIsPct ? `${Math.round(pVal)}%` : Math.round(pVal)}`;
    addStat(pStat, pVal, pIsPct);

    for (const sb of item.rawSubstats) {
      if (!Array.isArray(sb) || sb.length < 3) continue;
      addStat(sb[0], Number(sb[1] || 0) + Number(sb[3] || 0), Boolean(sb[2]));
    }
    if (Array.isArray(item.rawAscend) && item.rawAscend.length >= 3) {
      addStat(item.rawAscend[0], item.rawAscend[1], Boolean(item.rawAscend[2]));
    }
    list.push(item);
  }
  return list;
}

// Compute exact global bonuses (Affinity Great Hall + Live Arena Area Bonuses + Faction Guardians + Aura)
export function getChampionGlobalBonuses(db, champ, targetArea = "", opts = {}) {
  const gh = db?.live_village?.great_hall?.[champ?.affinity] || {};
  const area = targetArea ? (db?.live_village?.area_bonuses?.[targetArea] || {}) : {};
  const fgTier = Number(db?.live_faction_guardians?.[champ?.faction]?.[champ?.rarity] || 0);

  // Great Hall Affinity Bonuses (0..10): HP/ATK/DEF +2%/lv, CDMG +2.5%/lv, ACC/RES +8/lv
  const ghBonus = {
    hpPct: (Number(gh.HP || 0)) * 2,
    atkPct: (Number(gh.ATK || 0)) * 2,
    defPct: (Number(gh.DEF || 0)) * 2,
    cd: (Number(gh.CDMG || 0)) * 2.5,
    res: (Number(gh.RES || 0)) * 8,
    acc: (Number(gh.ACC || 0)) * 8
  };

  // Live Arena Area Bonuses (0..10): HP/ATK/DEF/IgnDEF +2%/lv, SPD +2/lv, CDMG +3%/lv, ACC/RES +8/lv
  const areaBonus = {
    hpPct: (Number(area.HP || 0)) * 2,
    atkPct: (Number(area.ATK || 0)) * 2,
    defPct: (Number(area.DEF || 0)) * 2,
    ignDef: (Number(area.IgnDEF || 0)) * 2,
    spd: (Number(area.SPD || 0)) * 2,
    cd: (Number(area.CDMG || 0)) * 3,
    res: (Number(area.RES || 0)) * 8,
    acc: (Number(area.ACC || 0)) * 8
  };

  // Faction Guardians (Tiers 1..5 cumulative by rarity)
  const rar = String(champ?.rarity || "");
  const fgAccRes = rar === "Legendary" ? 30 : rar === "Epic" ? 15 : rar === "Rare" ? 7 : 0;
  const fgSpd = rar === "Legendary" ? 10 : rar === "Epic" ? 6 : rar === "Rare" ? 3 : 0;
  const fgBonus = {
    hpPct: fgTier >= 1 ? 10 : 0,
    atkPct: fgTier >= 2 ? 10 : 0,
    acc: fgTier >= 3 ? fgAccRes : 0,
    res: fgTier >= 3 ? fgAccRes : 0,
    defPct: fgTier >= 4 ? 10 : 0,
    spd: fgTier >= 5 ? fgSpd : 0
  };

  // Mastery passive stat detection (Lore of Steel = 500221, Eagle-Eye = 500641, Keen Strike = 500122, etc.)
  const mIds = new Set((champ?.mastery_ids || []).map(Number));
  const hasLoreOfSteel = opts.loreOfSteel !== undefined ? Boolean(opts.loreOfSteel) : mIds.has(500221);

  return {
    ghBonus,
    areaBonus,
    fgBonus,
    fgTier,
    hasLoreOfSteel,
    auraSpdPct: Number(opts.auraSpdPct || 0),
    auraAtkPct: Number(opts.auraAtkPct || 0),
    auraDefPct: Number(opts.auraDefPct || 0),
    auraHpPct: Number(opts.auraHpPct || 0),
    auraAcc: Number(opts.auraAcc || 0),
    auraRes: Number(opts.auraRes || 0)
  };
}

// Detect champion's primary damage scaling stat from live skill multipliers or role
export function detectScalingStat(champ) {
  const mults = (champ?.multipliers || []).join(" ").toUpperCase();
  const defHits = (mults.match(/\*\s*DEF\b/g) || []).length;
  const hpHits = (mults.match(/\*\s*HP\b/g) || []).length;
  const atkHits = (mults.match(/\*\s*ATK\b/g) || []).length;
  if (defHits > atkHits && defHits >= hpHits) return "DEF";
  if (hpHits > atkHits && hpHits > defHits) return "HP";
  if (atkHits > 0) return "ATK";
  const role = String(champ?.role || "").toLowerCase();
  if (role === "defense") return "DEF";
  if (role === "hp") return "HP";
  return "ATK";
}

// Resolve champion base stats (supports live current OR projected 6* Lvl 60!)
export function getChampionBaseStats(champ, { assume60 = false } = {}) {
  const bs = champ?.base_stats || {};
  const use60 = Boolean(assume60) && Number(bs.hp60 || 0) > 0;
  const hp = Number(use60 ? bs.hp60 : bs.hp) || 16500;
  const atk = Number(use60 ? bs.atk60 : bs.atk) || 1200;
  const def = Number(use60 ? bs.def60 : bs.def) || 1100;
  const spd = Number(bs.spd || champ?.base_speed || 100);
  const acc = Number(bs.acc ?? 0);
  const res = Number(bs.res ?? 30);
  const cr = Number(bs.cr ?? 15);
  const cd = Number(bs.cd ?? 50);
  return { hp, atk, def, spd, acc, res, cr, cd };
}

// Evaluate exact set bonuses from an array of equipped artifacts
export function evaluateSetBonuses(pieces, hasLoreOfSteel = false) {
  const counts = {};
  for (const p of pieces) {
    if (p && p.set > 0) counts[p.set] = (counts[p.set] || 0) + 1;
  }
  const out = { hpPct: 0, atkPct: 0, defPct: 0, spdPct: 0, acc: 0, res: 0, cr: 0, cd: 0, ignDef: 0, activeSets: [], setCounts: counts, hasSpeedTuneUnsafe: false };
  const loreMult = hasLoreOfSteel ? 1.15 : 1.0;

  for (const [sidStr, cnt] of Object.entries(counts)) {
    const sid = Number(sidStr);
    const meta = SET_CATALOG[sid];
    if (!meta) continue;
    if (meta.variable && meta.steps) {
      if (cnt >= 1) out.activeSets.push(`${meta.name} (${cnt}pc)`);
      if (meta.speedTuneUnsafe && cnt >= 4) out.hasSpeedTuneUnsafe = true;
      for (let k = 1; k <= cnt; k++) {
        const st = meta.steps[k];
        if (!st) continue;
        if (st.hpPct) out.hpPct += st.hpPct;
        if (st.atkPct) out.atkPct += st.atkPct;
        if (st.defPct) out.defPct += st.defPct;
        if (st.spdPct) out.spdPct += st.spdPct;
        if (st.acc) out.acc += st.acc;
        if (st.res) out.res += st.res;
        if (st.cr) out.cr += st.cr;
        if (st.cd) out.cd += st.cd;
        if (st.ignDef) out.ignDef += st.ignDef;
      }
    } else if (meta.req && cnt >= meta.req) {
      const mult = Math.floor(cnt / meta.req);
      out.activeSets.push(mult > 1 ? `${meta.name} ×${mult}` : meta.name);
      if (meta.speedTuneUnsafe) out.hasSpeedTuneUnsafe = true;
      const lm = meta.lore ? loreMult : 1.0;
      const b = meta.bonuses || {};
      if (b.hpPct) out.hpPct += b.hpPct * mult * lm;
      if (b.atkPct) out.atkPct += b.atkPct * mult * lm;
      if (b.defPct) out.defPct += b.defPct * mult * lm;
      if (b.spdPct) out.spdPct += b.spdPct * mult * lm;
      if (b.acc) out.acc += b.acc * mult * lm;
      if (b.res) out.res += b.res * mult * lm;
      if (b.cr) out.cr += b.cr * mult * lm;
      if (b.cd) out.cd += b.cd * mult * lm;
      if (b.ignDef) out.ignDef += b.ignDef * mult;
    }
  }
  return out;
}

// Compute exact final champion stats & combat metrics from Base + Global Bonuses + Gear Pieces
export function evaluateBuildStats(base, globals, pieces, scalingStat = "ATK", enemyDef = 3500) {
  let gHp = 0, gHpPct = 0, gAtk = 0, gAtkPct = 0, gDef = 0, gDefPct = 0;
  let gSpd = 0, gAcc = 0, gRes = 0, gCr = 0, gCd = 0;
  for (const p of pieces) {
    if (!p) continue;
    gHp += p.hp; gHpPct += p.hpPct;
    gAtk += p.atk; gAtkPct += p.atkPct;
    gDef += p.def; gDefPct += p.defPct;
    gSpd += p.spd; gAcc += p.acc; gRes += p.res;
    gCr += p.cr; gCd += p.cd;
  }

  const sets = evaluateSetBonuses(pieces, globals.hasLoreOfSteel);
  const { ghBonus, areaBonus, fgBonus } = globals;

  const totalHpPct = gHpPct + sets.hpPct + ghBonus.hpPct + areaBonus.hpPct + fgBonus.hpPct + globals.auraHpPct;
  const totalAtkPct = gAtkPct + sets.atkPct + ghBonus.atkPct + areaBonus.atkPct + fgBonus.atkPct + globals.auraAtkPct;
  const totalDefPct = gDefPct + sets.defPct + ghBonus.defPct + areaBonus.defPct + fgBonus.defPct + globals.auraDefPct;
  const totalSpdPct = sets.spdPct + globals.auraSpdPct;

  const hp = Math.round(base.hp * (1 + totalHpPct / 100) + gHp);
  const atk = Math.round(base.atk * (1 + totalAtkPct / 100) + gAtk);
  const def = Math.round(base.def * (1 + totalDefPct / 100) + gDef);
  const trueSpd = Number((base.spd * (1 + totalSpdPct / 100) + gSpd + areaBonus.spd + fgBonus.spd).toFixed(2));
  const spd = Math.round(trueSpd);
  const cr = Math.round(base.cr + gCr + sets.cr);
  const cd = Math.round(base.cd + gCd + sets.cd + ghBonus.cd + areaBonus.cd);
  const acc = Math.round(base.acc + gAcc + sets.acc + ghBonus.acc + areaBonus.acc + fgBonus.acc + globals.auraAcc);
  const res = Math.round(base.res + gRes + sets.res + ghBonus.res + areaBonus.res + fgBonus.res + globals.auraRes);
  const ignDef = Math.min(100, Math.round(sets.ignDef + areaBonus.ignDef));

  // Effective Damage (incorporating Primary Scaling Stat, Crit Rate/Damage expectation, and Ignore DEF vs Enemy DEF!)
  const mainStat = scalingStat === "DEF" ? def : scalingStat === "HP" ? (hp / 10) : atk;
  const effCr = Math.min(100, Math.max(0, cr)) / 100;
  const critMult = 1 + effCr * (cd / 100);
  const effEnemyDef = Math.max(0, enemyDef * (1 - ignDef / 100));
  const dmgReduction = effEnemyDef / (effEnemyDef + 600);
  const dmgFactor = 1 - dmgReduction * 0.85; // Raid mitigation curve asymptotes ~85% DR
  const effDmg = Math.round(mainStat * critMult * dmgFactor);

  // Effective HP (Raid durability formula)
  const ownDr = (def / (def + 600)) * 0.85;
  const ehp = Math.round(hp / Math.max(0.15, 1 - ownDr));

  return {
    hp, atk, def, spd, trueSpd, cr, cd, acc, res, ignDef,
    effDmg, ehp, scalingStat,
    activeSets: sets.activeSets,
    setCounts: sets.setCounts,
    hasSpeedTuneUnsafe: sets.hasSpeedTuneUnsafe
  };
}

// Evaluate constraint satisfaction & normalized performance score (0..100+ scale) for a champion build
export function scoreChampionBuild(stats, spec) {
  const c = spec.constraints || {};
  let missedFloors = 0;
  let missPenalty = 0;
  const checks = [];

  const checkMin = (key, actual, minVal, scale) => {
    if (minVal == null || minVal === "" || Number(minVal) <= 0) return;
    const req = Number(minVal);
    if (actual < req) {
      missedFloors++;
      const frac = (req - actual) / Math.max(1, scale || req);
      missPenalty += 600 + frac * 1800;
      checks.push({ key, ok: false, text: `${key} ${actual} < ${req}` });
    } else {
      checks.push({ key, ok: true, text: `${key} ${actual} ≥ ${req}` });
    }
  };
  const checkMax = (key, actual, maxVal, scale) => {
    if (maxVal == null || maxVal === "" || Number(maxVal) <= 0) return;
    const req = Number(maxVal);
    if (actual > req) {
      missedFloors++;
      const frac = (actual - req) / Math.max(1, scale || req);
      missPenalty += 600 + frac * 1800;
      checks.push({ key, ok: false, text: `${key} ${actual} > ${req}` });
    } else {
      checks.push({ key, ok: true, text: `${key} ${actual} ≤ ${req}` });
    }
  };

  checkMin("SPD", stats.spd, c.minSpd, 40);
  checkMax("SPD", stats.spd, c.maxSpd, 40);
  checkMin("ACC", stats.acc, c.minAcc, 60);
  checkMin("RES", stats.res, c.minRes, 60);
  checkMin("CR", stats.cr, c.minCr, 25);
  checkMin("HP", stats.hp, c.minHp, 10000);
  checkMin("DEF", stats.def, c.minDef, 1000);
  checkMin("ATK", stats.atk, c.minAtk, 1000);

  if (c.forbidTuneUnsafe && stats.hasSpeedTuneUnsafe) {
    missedFloors++;
    missPenalty += 2500;
    checks.push({ key: "Sets", ok: false, text: "Forbidden extra-turn/CD-proc set" });
  }
  if (c.requiredSetId && Number(c.requiredSetId) > 0) {
    const reqSid = Number(c.requiredSetId);
    const meta = SET_CATALOG[reqSid];
    const reqCnt = meta?.variable ? 4 : (meta?.req || 2);
    if ((stats.setCounts[reqSid] || 0) < reqCnt) {
      missedFloors++;
      missPenalty += 2200;
      checks.push({ key: "Set", ok: false, text: `Missing ${meta?.name || `Set #${reqSid}`}` });
    }
  }

  // Raw performance metric by chosen objective
  const goal = spec.goal || "balanced";
  let rawPerf = 0;
  if (goal === "damage") {
    rawPerf = stats.effDmg + stats.spd * 8 + stats.ehp * 0.004;
  } else if (goal === "survivability") {
    rawPerf = stats.ehp / 40 + stats.spd * 12 + stats.res * 4 + stats.acc * 1.5;
  } else if (goal === "speed") {
    rawPerf = stats.trueSpd * 35 + stats.acc * 2.5 + stats.res * 2 + stats.ehp * 0.004;
  } else if (goal === "debuffer") {
    rawPerf = stats.spd * 18 + Math.min(450, stats.acc) * 8 + stats.ehp / 85 + stats.effDmg * 0.15;
  } else {
    rawPerf = stats.effDmg * 0.55 + stats.ehp / 75 + stats.spd * 14 + Math.min(350, stats.acc) * 2.5;
  }

  const allMet = missedFloors === 0;
  const totalScore = (allMet ? 10000 : -missPenalty) + rawPerf;

  return { allMet, missedFloors, missPenalty, rawPerf, totalScore, checks };
}

// Smart per-slot piece pruning: preserves top candidates across ALL relevant axes + top sets
function selectSlotCandidates(poolForSlot, spec, scalingStat, limit = 16) {
  if (poolForSlot.length <= limit) return poolForSlot;
  const c = spec.constraints || {};
  const goal = spec.goal || "balanced";
  const picked = new Map();
  const addTop = (scorer, count) => {
    const sorted = [...poolForSlot].sort((a, b) => scorer(b) - scorer(a));
    for (let i = 0; i < Math.min(count, sorted.length); i++) {
      picked.set(sorted[i].id, sorted[i]);
    }
  };

  // Weighted composite scorer tailored to this champion's exact goal & constraints
  const wSpd = (c.minSpd || goal === "speed" || goal === "debuffer") ? 14 : 6;
  const wAcc = (c.minAcc || goal === "debuffer") ? 4.5 : 0.4;
  const wRes = c.minRes ? 4.5 : (goal === "survivability" ? 1.5 : 0.2);
  const wCr = (c.minCr || goal === "damage") ? 7 : 0.6;
  const wCd = goal === "damage" ? 3.5 : 0.4;
  const wMain = goal === "damage" ? 4.5 : 1.5;
  const wTank = (goal === "survivability" || c.minHp || c.minDef) ? 3.5 : 1.0;

  const pieceUtility = (a) => {
    let sc = a.spd * wSpd + a.acc * wAcc + a.res * wRes + a.cr * wCr + a.cd * wCd;
    if (scalingStat === "ATK") sc += (a.atkPct * 3 + a.atk * 0.03) * wMain;
    else if (scalingStat === "DEF") sc += (a.defPct * 3 + a.def * 0.03) * wMain;
    else sc += (a.hpPct * 3 + a.hp * 0.002) * wMain;
    sc += (a.hpPct * 1.4 + a.defPct * 1.4 + a.hp * 0.001 + a.def * 0.015) * wTank;
    const sm = SET_CATALOG[a.set];
    if (sm && (!c.forbidTuneUnsafe || !sm.speedTuneUnsafe)) {
      if (c.requiredSetId && Number(c.requiredSetId) === a.set) sc += 250;
      if (goal === "damage" && (a.set === 19 || a.set === 46 || a.set === 56 || a.set === 59 || a.set === 60 || a.set === 29 || a.set === 49)) sc += 65;
      if ((c.minSpd || goal === "speed") && (a.set === 4 || a.set === 34 || a.set === 38 || a.set === 53 || a.set === 52 || a.set === 57 || a.set === 62)) sc += 50;
      if ((c.minAcc || goal === "debuffer") && (a.set === 38 || a.set === 7 || a.set === 61 || a.set === 62)) sc += 45;
      if (goal === "survivability" && (a.set === 15 || a.set === 47 || a.set === 48 || a.set === 30 || a.set === 50)) sc += 45;
    }
    if (c.forbidTuneUnsafe && sm?.speedTuneUnsafe) sc -= 400;
    return sc;
  };

  addTop(pieceUtility, Math.ceil(limit * 0.55));
  if (c.minSpd || goal === "speed") addTop(a => a.spd * 10 + (a.set === 4 || a.set === 34 || a.set === 38 ? 25 : 0), 4);
  if (c.minAcc || goal === "debuffer") addTop(a => a.acc * 5 + a.spd * 4, 4);
  if (c.minRes) addTop(a => a.res * 5 + a.spd * 3, 3);
  if (c.minCr || goal === "damage") addTop(a => a.cr * 6 + a.cd * 2.5 + (a.set === 19 || a.set === 46 || a.set === 56 ? 35 : 0), 4);
  if (c.requiredSetId) addTop(a => (a.set === Number(c.requiredSetId) ? 1000 : 0) + pieceUtility(a), 5);

  return [...picked.values()].slice(0, limit);
}

// Generate top diverse candidate builds for a single champion using Set-Aware Beam Search
export function generateChampionCandidates(db, allArtifacts, spec, opts = {}) {
  const champ = spec.champ;
  const targetArea = opts.targetArea || "";
  const assume60 = Boolean(opts.assume60);
  const base = getChampionBaseStats(champ, { assume60 });
  const globals = getChampionGlobalBonuses(db, champ, targetArea, {
    loreOfSteel: spec.loreOfSteel,
    auraSpdPct: opts.auraSpdPct,
    auraAtkPct: opts.auraAtkPct,
    auraDefPct: opts.auraDefPct,
    auraHpPct: opts.auraHpPct,
    auraAcc: opts.auraAcc,
    auraRes: opts.auraRes
  });
  const scalingStat = spec.scalingStat || detectScalingStat(champ);
  const maxSlots = assume60 ? 9 : Number(champ.max_gear_slots || 9);

  // Determine which slots this champion can equip (6 artifacts + 0..3 accessories by ascension)
  const activeSlotIds = [4, 2, 3, 5, 1, 6]; // Search Boots -> Chest -> Gloves -> Weapon -> Helmet -> Shield first!
  if (maxSlots >= 7) activeSlotIds.push(7);
  if (maxSlots >= 8) activeSlotIds.push(8);
  if (maxSlots >= 9) activeSlotIds.push(9);

  const c = spec.constraints || {};
  const minRank = Number(opts.minRank || 4);
  const minLevel = Number(opts.minLevel || 0);
  const excludedHeroIds = new Set((opts.excludedHeroIds || []).map(Number));
  const excludedArtifactIds = new Set((opts.excludedArtifactIds || []).map(Number));
  const poolMode = opts.poolMode || "all"; // "unequipped" | "unlocked" | "all"
  const selfHeroId = Number(champ.champ_id || 0);
  const champFracId = Number(champ.faction_id || 0);

  const slotPools = {};
  for (const sid of activeSlotIds) {
    const isAcc = SLOT_BY_ID[sid]?.isAccessory;
    const eligible = allArtifacts.filter(a => {
      if (a.slot !== sid) return false;
      if (excludedArtifactIds.has(a.id)) return false;
      if (a.rank < minRank || a.lvl < minLevel) return false;
      if (c.forbidTuneUnsafe && SET_CATALOG[a.set]?.speedTuneUnsafe) return false;
      if (isAcc && champFracId > 0 && a.frac > 0 && a.frac !== champFracId) return false;
      if (poolMode === "unequipped" && a.hero > 0 && a.hero !== selfHeroId) return false;
      if (poolMode === "unlocked" && a.hero > 0 && a.hero !== selfHeroId && excludedHeroIds.has(a.hero)) return false;
      return true;
    });
    const pruned = selectSlotCandidates(eligible, spec, scalingStat, opts.perSlotLimit || 15);
    // Always preserve champion's currently equipped piece in this slot so Minimal-Swap mode can keep it!
    if (selfHeroId > 0) {
      const curEq = eligible.find(a => a.hero === selfHeroId);
      if (curEq && !pruned.some(p => p.id === curEq.id)) pruned.unshift(curEq);
    }
    // Allow null (empty slot) only if 0 eligible items exist for this slot
    slotPools[sid] = pruned.length > 0 ? pruned : [null];
  }

  // Precompute max possible contribution of remaining slots for fast feasibility pruning
  const remMaxSpd = new Array(activeSlotIds.length + 1).fill(0);
  const remMaxAcc = new Array(activeSlotIds.length + 1).fill(0);
  const remMaxRes = new Array(activeSlotIds.length + 1).fill(0);
  const remMaxCr = new Array(activeSlotIds.length + 1).fill(0);
  for (let i = activeSlotIds.length - 1; i >= 0; i--) {
    const pool = slotPools[activeSlotIds[i]];
    let ms = 0, ma = 0, mr = 0, mc = 0;
    for (const p of pool) {
      if (!p) continue;
      if (p.spd > ms) ms = p.spd;
      if (p.acc > ma) ma = p.acc;
      if (p.res > mr) mr = p.res;
      if (p.cr > mc) mc = p.cr;
    }
    remMaxSpd[i] = remMaxSpd[i + 1] + ms;
    remMaxAcc[i] = remMaxAcc[i + 1] + ma;
    remMaxRes[i] = remMaxRes[i + 1] + mr;
    remMaxCr[i] = remMaxCr[i + 1] + mc;
  }

  const beamWidth = opts.beamWidth || 160;
  let beam = [{ pieces: [], partialScore: 0 }];

  for (let si = 0; si < activeSlotIds.length; si++) {
    const sid = activeSlotIds[si];
    const pool = slotPools[sid];
    const nextBeam = [];
    // Conservative headroom for set bonuses (+36% SPD, +120 ACC, +120 RES, +36% CR)
    const spdHeadroom = remMaxSpd[si + 1] + base.spd * 0.38;
    const accHeadroom = remMaxAcc[si + 1] + 120;
    const resHeadroom = remMaxRes[si + 1] + 120;
    const crHeadroom = remMaxCr[si + 1] + 36;

    for (const state of beam) {
      for (const piece of pool) {
        const nextPieces = piece ? [...state.pieces, piece] : state.pieces;
        const st = evaluateBuildStats(base, globals, nextPieces, scalingStat, opts.enemyDef || 3500);
        const sc = scoreChampionBuild(st, spec);

        // Soft upper-bound penalty if a hard floor is now mathematically unreachable
        let prunePen = 0;
        if (c.minSpd && st.spd + spdHeadroom < Number(c.minSpd)) prunePen += 4000;
        if (c.maxSpd && st.spd > Number(c.maxSpd) + 2) prunePen += 4000;
        if (c.minAcc && st.acc + accHeadroom < Number(c.minAcc)) prunePen += 3500;
        if (c.minRes && st.res + resHeadroom < Number(c.minRes)) prunePen += 3500;
        if (c.minCr && st.cr + crHeadroom < Number(c.minCr)) prunePen += 3500;

        // Gentle Minimal-Swap preference (never overrides hard floors!)
        const keepBias = Math.max(0, Math.min(100, Number(opts.keepEquippedBias || 0)));
        const keptBonus = (keepBias > 0 && selfHeroId > 0)
          ? nextPieces.filter(p => p.hero === selfHeroId).length * (keepBias / 100) * 280
          : 0;

        nextBeam.push({
          pieces: nextPieces,
          stats: st,
          eval: sc,
          rankScore: sc.totalScore + keptBonus - prunePen
        });
      }
    }

    nextBeam.sort((a, b) => b.rankScore - a.rankScore);

    // Diversity preservation: prevent identical boots+chest+gloves cores from crowding out alternatives!
    const kept = [];
    const sigCounts = new Map();
    const maxPerSig = si < 3 ? 18 : 6;
    for (const cand of nextBeam) {
      if (kept.length >= beamWidth) break;
      const sig = cand.pieces.slice(0, 3).map(p => p.id).join("-");
      const cnt = sigCounts.get(sig) || 0;
      if (cnt >= maxPerSig && nextBeam.length > beamWidth) continue;
      sigCounts.set(sig, cnt + 1);
      kept.push(cand);
    }
    beam = kept;
  }

  // Final diverse top-M builds for either Single-Champ display or Joint Whole-Team solving
  const maxReturn = opts.maxCandidates || 50;
  const finalBuilds = [];
  const seenKey = new Set();
  for (const b of beam) {
    const key = b.pieces.map(p => p.id).sort((x, y) => x - y).join(",");
    if (seenKey.has(key)) continue;
    seenKey.add(key);
    finalBuilds.push({
      champ,
      spec,
      base,
      globals,
      scalingStat,
      pieces: b.pieces,
      pieceIds: new Set(b.pieces.map(p => p.id)),
      stats: b.stats,
      eval: b.eval
    });
    if (finalBuilds.length >= maxReturn) break;
  }

  return { candidates: finalBuilds, slotPools, base, globals, scalingStat };
}

// Compute the shortest, fastest Raid in-game locator for any artifact piece (0-filter top rank, 1-filter, or direct swap)
export function computePieceLocator(p, allArts, champ, ownerMap) {
  const slotLabel = SLOT_BY_ID[p.slot]?.label || `Slot ${p.slot}`;
  const setName = getSetName(p.set);
  const selfHeroId = Number(champ?.champ_id || 0);
  if (p.hero > 0 && p.hero === selfHeroId) {
    return { shortText: "Already Equipped ✓", mode: "equipped" };
  }
  if (p.hero > 0) {
    const owner = ownerMap.get(p.hero) || `Champ #${p.hero}`;
    return { shortText: `Swap from ${owner} (${slotLabel})`, mode: "swap_champ" };
  }
  // Unequipped inventory piece — compute exact position under Raid's Rank -> Level -> Rarity sort!
  const isAcc = SLOT_BY_ID[p.slot]?.isAccessory;
  const champFrac = Number(champ?.faction_id || 0);
  const raidSort = (a, b) => (b.rank - a.rank) || (b.lvl - a.lvl) || (b.rar - a.rar) || (a.id - b.id);
  const invSlot = allArts
    .filter(a => a.hero === 0 && a.slot === p.slot && (!isAcc || champFrac <= 0 || a.frac === 0 || a.frac === champFrac))
    .sort(raidSort);
  const overallIdx = invSlot.findIndex(a => a.id === p.id) + 1;
  if (overallIdx > 0 && overallIdx <= 6) {
    return { shortText: `Inventory: #${overallIdx} in ${slotLabel} (Rank/Lvl sort — no filter!)`, mode: "inv_top" };
  }

  const pStat = Number(p.rawPrimary?.[0] || 0);
  const pPct = Number(p.rawPrimary?.[2] || 0);
  const primName = `${STAT_ID_LABELS[pStat] || ""}${pPct ? "%" : ""}`;

  const bySet = p.set > 0 ? invSlot.filter(a => a.set === p.set) : [];
  const byPrim = invSlot.filter(a => Number(a.rawPrimary?.[0] || 0) === pStat && Number(a.rawPrimary?.[2] || 0) === pPct);
  const byBoth = p.set > 0 ? bySet.filter(a => Number(a.rawPrimary?.[0] || 0) === pStat && Number(a.rawPrimary?.[2] || 0) === pPct) : byPrim;

  const setIdx = bySet.findIndex(a => a.id === p.id) + 1;
  const primIdx = byPrim.findIndex(a => a.id === p.id) + 1;
  const bothIdx = byBoth.findIndex(a => a.id === p.id) + 1;

  if (setIdx > 0 && bySet.length <= 6) {
    return { shortText: `1-Filter: Set ${setName} → #${setIdx} of ${bySet.length} (${p.rank}★ +${p.lvl})`, mode: "inv_filter" };
  }
  if (primIdx > 0 && byPrim.length <= 6) {
    return { shortText: `1-Filter: Main ${primName} → #${primIdx} of ${byPrim.length} (${p.rank}★ +${p.lvl})`, mode: "inv_filter" };
  }
  if (bothIdx > 0 && p.set > 0) {
    return { shortText: `Filter: ${setName} + ${primName} → #${bothIdx} of ${byBoth.length} (${p.rank}★ +${p.lvl})`, mode: "inv_filter" };
  }
  return { shortText: `Inventory: #${Math.max(1, overallIdx)} of ${invSlot.length} in ${slotLabel} (${p.rank}★ +${p.lvl})`, mode: "inv_filter" };
}

// Single-Champion Optimizer entry point
export function optimizeSingleChampion(db, spec, opts = {}) {
  const t0 = Date.now();
  const allArts = preprocessArtifacts(db?.live_artifacts || [], { project16: Boolean(opts.project16) });
  const res = generateChampionCandidates(db, allArts, spec, {
    ...opts,
    beamWidth: 220,
    perSlotLimit: 18,
    maxCandidates: 5
  });
  const ownerMap = new Map();
  for (const ch of [...(db?.roster_champions || []), ...(db?.build_candidates || [])]) {
    if (ch?.champ_id) ownerMap.set(Number(ch.champ_id), ch.name);
  }
  const builds = res.candidates.map(b => {
    const orderedPieces = ARTIFACT_SLOTS
      .map(sl => b.pieces.find(p => p.slot === sl.id))
      .filter(Boolean)
      .map(p => {
        const loc = computePieceLocator(p, allArts, b.champ, ownerMap);
        return {
          ...p,
          slotLabel: SLOT_BY_ID[p.slot]?.label || `Slot ${p.slot}`,
          setName: getSetName(p.set),
          ownerName: p.hero > 0 ? (ownerMap.get(p.hero) || `Champ #${p.hero}`) : "Inventory (Unequipped)",
          alreadyOnChamp: p.hero > 0 && p.hero === Number(b.champ.champ_id || 0),
          locatorText: loc.shortText,
          locatorMode: loc.mode
        };
      });
    return { ...b, orderedPieces, swapsNeeded: orderedPieces.filter(p => !p.alreadyOnChamp).length };
  });
  return {
    ok: true,
    mode: "single",
    elapsedMs: Date.now() - t0,
    totalArtifactsScanned: allArts.length,
    targetArea: opts.targetArea || "",
    champion: spec.champ,
    base: res.base,
    globals: res.globals,
    scalingStat: res.scalingStat,
    builds
  };
}

// =========================================================================
// JOINT WHOLE-TEAM OPTIMIZER (Simultaneous Assignment + Cross-Champion Swaps)
// Solves the entire 2-6 champion team AS A WHOLE and compares against greedy top-down!
// =========================================================================
export function optimizeTeamJoint(db, teamSpecs, opts = {}) {
  const t0 = Date.now();
  const allArts = preprocessArtifacts(db?.live_artifacts || [], { project16: Boolean(opts.project16) });
  const validSpecs = (teamSpecs || []).filter(s => s && s.champ);
  if (validSpecs.length === 0) return { ok: false, error: "Select at least 1 champion." };

  const enemyDef = Number(opts.enemyDef || 3500);
  const perChampData = validSpecs.map((spec, idx) => {
    const gen = generateChampionCandidates(db, allArts, spec, {
      ...opts,
      enemyDef,
      beamWidth: 160,
      perSlotLimit: 14,
      maxCandidates: 48
    });
    // Reference scale for normalized performance (0..100) so Support EHP & Nuker Damage weigh fairly!
    const topPerf = Math.max(1, gen.candidates[0]?.eval?.rawPerf || 1);
    return { idx, spec, weight: Number(spec.weight || 1.0), topPerf, ...gen };
  });

  // Helper: evaluate Whole-Team Capability Objective for an array of builds (indexed by teamSpecs order)
  const keepBias = Math.max(0, Math.min(100, Number(opts.keepEquippedBias || 0)));
  const evaluateWholeTeam = (buildsByIdx) => {
    let allMetCount = 0;
    let totalMissPen = 0;
    let weightedNormSum = 0;
    let minNorm = 999;
    let totalKept = 0;

    for (let i = 0; i < buildsByIdx.length; i++) {
      const b = buildsByIdx[i];
      const meta = perChampData[i];
      if (!b) {
        totalMissPen += 5000;
        minNorm = 0;
        continue;
      }
      if (b.eval.allMet) allMetCount++;
      else totalMissPen += b.eval.missPenalty;
      const norm = Math.max(0, Math.min(120, (b.eval.rawPerf / meta.topPerf) * 100));
      weightedNormSum += norm * meta.weight;
      if (norm < minNorm) minNorm = norm;
      const cid = Number(meta.spec.champ?.champ_id || 0);
      if (cid > 0) totalKept += b.pieces.filter(p => p && p.hero === cid).length;
    }
    if (minNorm === 999) minNorm = 0;
    // Keep-Equipped bonus is scaled gently so it NEVER beats meeting a hard floor (+10,000),
    // but avoids pointless 1-2% churn when keepEquippedBias > 0!
    const keepBonus = (keepBias / 100) * totalKept * 3.5;
    const teamScore = allMetCount * 10000 - totalMissPen + weightedNormSum + 25 * minNorm + keepBonus;
    return { teamScore, allMetCount, totalChamps: buildsByIdx.length, totalMissPen, weightedNormSum, minNorm, totalKept };
  };

  // --- BASELINE: Top-Down Greedy Sequential (Champ 1 -> Champ 2 -> ... -> Champ N) ---
  const greedyUsed = new Set();
  const greedyBuilds = [];
  for (let i = 0; i < validSpecs.length; i++) {
    const g = generateChampionCandidates(db, allArts, validSpecs[i], {
      ...opts,
      enemyDef,
      excludedArtifactIds: [...greedyUsed],
      beamWidth: 120,
      perSlotLimit: 14,
      maxCandidates: 1
    });
    const pick = g.candidates[0] || null;
    greedyBuilds.push(pick);
    if (pick) pick.pieces.forEach(p => greedyUsed.add(p.id));
  }
  const greedySummary = evaluateWholeTeam(greedyBuilds);

  // --- STAGE A: Joint Conflict-Free Search (Most-Constrained-First Branch & Bound) ---
  const searchOrder = [...perChampData].sort((a, b) => {
    const aTight = (a.spec.constraints?.minSpd ? 2 : 0) + (a.spec.constraints?.maxSpd ? 3 : 0)
      + (a.spec.constraints?.minAcc ? 2 : 0) + (a.spec.constraints?.minCr ? 2 : 0) + (a.spec.constraints?.requiredSetId ? 3 : 0);
    const bTight = (b.spec.constraints?.minSpd ? 2 : 0) + (b.spec.constraints?.maxSpd ? 3 : 0)
      + (b.spec.constraints?.minAcc ? 2 : 0) + (b.spec.constraints?.minCr ? 2 : 0) + (b.spec.constraints?.requiredSetId ? 3 : 0);
    if (bTight !== aTight) return bTight - aTight;
    return a.candidates.length - b.candidates.length;
  });

  // Upper-bound table for fast branch-and-bound pruning
  const remMaxWeight = new Array(searchOrder.length + 1).fill(0);
  for (let k = searchOrder.length - 1; k >= 0; k--) {
    remMaxWeight[k] = remMaxWeight[k + 1] + 10000 + searchOrder[k].weight * 105;
  }

  let bestJointBuilds = [...greedyBuilds];
  let bestJointEval = greedySummary;
  const curBuilds = new Array(validSpecs.length).fill(null);
  const usedPieces = new Set();
  let nodesVisited = 0;
  const MAX_NODES = 35000;

  function dfs(depth, partialScore) {
    if (nodesVisited >= MAX_NODES) return;
    nodesVisited++;
    if (depth === searchOrder.length) {
      const ev = evaluateWholeTeam(curBuilds);
      if (ev.teamScore > bestJointEval.teamScore) {
        bestJointEval = ev;
        bestJointBuilds = [...curBuilds];
      }
      return;
    }

    // Optimistic upper bound pruning
    if (partialScore + remMaxWeight[depth] + 2500 <= bestJointEval.teamScore) return;

    const entry = searchOrder[depth];
    const cands = entry.candidates;
    let tried = 0;
    for (let ci = 0; ci < cands.length; ci++) {
      const cand = cands[ci];
      let conflict = false;
      for (const p of cand.pieces) {
        if (usedPieces.has(p.id)) { conflict = true; break; }
      }
      if (conflict) continue;

      for (const p of cand.pieces) usedPieces.add(p.id);
      curBuilds[entry.idx] = cand;
      const contrib = (cand.eval.allMet ? 10000 : -cand.eval.missPenalty) + Math.min(105, (cand.eval.rawPerf / entry.topPerf) * 100) * entry.weight;
      dfs(depth + 1, partialScore + contrib);
      curBuilds[entry.idx] = null;
      for (const p of cand.pieces) usedPieces.delete(p.id);

      tried++;
      if (tried >= (depth < 2 ? 18 : depth < 4 ? 12 : 8)) break;
    }
  }

  dfs(0, 0);

  // --- STAGE B: Piece-Level Cross-Champion Swap & Bank-Substitution Polish ---
  // Clone builds so we can swap individual artifacts between teammates or pull unused pieces from bank!
  const buildFromPieces = (meta, pieces) => {
    const clean = pieces.filter(Boolean);
    const stats = evaluateBuildStats(meta.base, meta.globals, clean, meta.scalingStat, enemyDef);
    const ev = scoreChampionBuild(stats, meta.spec);
    return {
      champ: meta.spec.champ,
      spec: meta.spec,
      base: meta.base,
      globals: meta.globals,
      scalingStat: meta.scalingStat,
      pieces: clean,
      pieceIds: new Set(clean.map(p => p.id)),
      stats,
      eval: ev
    };
  };

  let working = bestJointBuilds.map((b, i) => b ? buildFromPieces(perChampData[i], b.pieces) : null);
  let workingEval = evaluateWholeTeam(working);
  const tradeNotes = [];

  const getSlotPiece = (build, slotId) => build?.pieces?.find(p => p.slot === slotId) || null;
  const replaceSlotPiece = (build, slotId, newPiece) => {
    const arr = (build?.pieces || []).filter(p => p.slot !== slotId);
    if (newPiece) arr.push(newPiece);
    return arr;
  };
  const pieceAllowedForChamp = (meta, piece) => {
    if (!piece) return true;
    const isAcc = SLOT_BY_ID[piece.slot]?.isAccessory;
    const fId = Number(meta.spec.champ.faction_id || 0);
    if (isAcc && fId > 0 && piece.frac > 0 && piece.frac !== fId) return false;
    if (meta.spec.constraints?.forbidTuneUnsafe && SET_CATALOG[piece.set]?.speedTuneUnsafe) return false;
    return true;
  };

  for (let pass = 0; pass < 3; pass++) {
    let improved = false;

    // 1. Direct Teammate-to-Teammate Piece Swaps (A <-> B on same slot!)
    for (let i = 0; i < working.length; i++) {
      for (let j = i + 1; j < working.length; j++) {
        if (!working[i] || !working[j]) continue;
        for (const sl of ARTIFACT_SLOTS) {
          const pi = getSlotPiece(working[i], sl.id);
          const pj = getSlotPiece(working[j], sl.id);
          if (!pi && !pj) continue;
          if ((pi?.id || 0) === (pj?.id || 0)) continue;
          if (!pieceAllowedForChamp(perChampData[i], pj) || !pieceAllowedForChamp(perChampData[j], pi)) continue;

          const nextI = buildFromPieces(perChampData[i], replaceSlotPiece(working[i], sl.id, pj));
          const nextJ = buildFromPieces(perChampData[j], replaceSlotPiece(working[j], sl.id, pi));
          const trial = [...working];
          trial[i] = nextI;
          trial[j] = nextJ;
          const trialEval = evaluateWholeTeam(trial);

          if (trialEval.teamScore > workingEval.teamScore + 0.5) {
            const deltaFloors = trialEval.allMetCount - workingEval.allMetCount;
            working = trial;
            workingEval = trialEval;
            improved = true;
            tradeNotes.push(
              `Swapped ${sl.label} between ${perChampData[i].spec.champ.name} ↔ ${perChampData[j].spec.champ.name}`
              + (deltaFloors > 0 ? ` (+${deltaFloors} team floor unlocked!)` : ` (+${Math.round(trialEval.weightedNormSum - bestJointEval.weightedNormSum)} team score)`)
            );
          }
        }
      }
    }

    // 2. Bank-Assisted Transfers (Move piece(i, s) -> j, give i a free bank piece! Unlocks floors when direct swap fails)
    const usedForTransfer = new Set();
    working.forEach(b => b?.pieces?.forEach(p => usedForTransfer.add(p.id)));
    for (let i = 0; i < working.length; i++) {
      if (!working[i]) continue;
      for (const sl of ARTIFACT_SLOTS) {
        const pi = getSlotPiece(working[i], sl.id);
        if (!pi) continue;
        // Find top 3 free bank replacements for donor i in this slot
        const bankSubs = (perChampData[i].slotPools[sl.id] || [])
          .filter(p => p && p.id !== pi.id && !usedForTransfer.has(p.id))
          .slice(0, 4);
        if (bankSubs.length === 0) continue;

        for (let j = 0; j < working.length; j++) {
          if (i === j || !working[j]) continue;
          if (!pieceAllowedForChamp(perChampData[j], pi)) continue;
          const pjOld = getSlotPiece(working[j], sl.id);
          const nextJ = buildFromPieces(perChampData[j], replaceSlotPiece(working[j], sl.id, pi));
          for (const bankP of bankSubs) {
            if (!pieceAllowedForChamp(perChampData[i], bankP)) continue;
            const nextI = buildFromPieces(perChampData[i], replaceSlotPiece(working[i], sl.id, bankP));
            const trial = [...working];
            trial[i] = nextI;
            trial[j] = nextJ;
            const trialEval = evaluateWholeTeam(trial);
            if (trialEval.teamScore > workingEval.teamScore + 0.5) {
              const deltaFloors = trialEval.allMetCount - workingEval.allMetCount;
              if (pjOld) usedForTransfer.delete(pjOld.id);
              usedForTransfer.add(bankP.id);
              working = trial;
              workingEval = trialEval;
              improved = true;
              tradeNotes.push(
                `Transferred ${sl.label} from ${perChampData[i].spec.champ.name} → ${perChampData[j].spec.champ.name} (refilled ${perChampData[i].spec.champ.name} from bank`
                + (deltaFloors > 0 ? `, +${deltaFloors} team floor unlocked!)` : `)`)
              );
              break;
            }
          }
          if (getSlotPiece(working[i], sl.id)?.id !== pi.id) break;
        }
      }
    }

    // 3. Single-Champion Bank Upgrade (try any uncontested piece in that champion's pruned slot pool)
    const currentlyUsed = new Set();
    working.forEach(b => b?.pieces?.forEach(p => currentlyUsed.add(p.id)));
    for (let i = 0; i < working.length; i++) {
      if (!working[i]) continue;
      for (const sl of ARTIFACT_SLOTS) {
        const pool = perChampData[i].slotPools[sl.id] || [];
        const curP = getSlotPiece(working[i], sl.id);
        for (const candP of pool) {
          if (!candP || candP.id === curP?.id || currentlyUsed.has(candP.id)) continue;
          const nextI = buildFromPieces(perChampData[i], replaceSlotPiece(working[i], sl.id, candP));
          const trial = [...working];
          trial[i] = nextI;
          const trialEval = evaluateWholeTeam(trial);
          if (trialEval.teamScore > workingEval.teamScore + 0.5) {
            if (curP) currentlyUsed.delete(curP.id);
            currentlyUsed.add(candP.id);
            working = trial;
            workingEval = trialEval;
            improved = true;
          }
        }
      }
    }

    if (!improved) break;
  }

  // Compute exact Whole-Team vs Top-Down Greedy comparison
  const pctGain = greedySummary.weightedNormSum > 0
    ? Number((((workingEval.weightedNormSum - greedySummary.weightedNormSum) / greedySummary.weightedNormSum) * 100).toFixed(1))
    : 0;
  const floorsGained = workingEval.allMetCount - greedySummary.allMetCount;

  // Map hero_id -> hero name so every artifact piece shows who currently wears it!
  const ownerMap = new Map();
  for (const ch of [...(db?.roster_champions || []), ...(db?.build_candidates || [])]) {
    if (ch?.champ_id) ownerMap.set(Number(ch.champ_id), ch.name);
  }
  const annotatePieces = (b) => {
    if (!b) return null;
    const ordered = ARTIFACT_SLOTS
      .map(sl => b.pieces.find(p => p.slot === sl.id))
      .filter(Boolean)
      .map(p => {
        const loc = computePieceLocator(p, allArts, b.champ, ownerMap);
        return {
          ...p,
          slotLabel: SLOT_BY_ID[p.slot]?.label || `Slot ${p.slot}`,
          setName: getSetName(p.set),
          ownerName: p.hero > 0 ? (ownerMap.get(p.hero) || `Champ #${p.hero}`) : "Inventory (Unequipped)",
          alreadyOnChamp: p.hero > 0 && p.hero === Number(b.champ.champ_id || 0),
          locatorText: loc.shortText,
          locatorMode: loc.mode
        };
      });
    const swapsNeeded = ordered.filter(p => !p.alreadyOnChamp).length;
    return { ...b, orderedPieces: ordered, swapsNeeded };
  };

  return {
    ok: true,
    mode: "team_joint",
    elapsedMs: Date.now() - t0,
    totalArtifactsScanned: allArts.length,
    targetArea: opts.targetArea || "",
    jointSummary: workingEval,
    greedySummary,
    floorsGained,
    pctGain,
    tradeNotes: tradeNotes.slice(0, 8),
    teamBuilds: working.map(annotatePieces),
    greedyBuilds: greedyBuilds.map(annotatePieces)
  };
}

// Smart 1-Click Team Presets for fast setup (auto-picks from live roster!)
export function buildGearPresets(db, plan) {
  const roster = [...(db?.roster_champions || []), ...(db?.build_candidates || [])];
  const byName = new Map();
  for (const c of roster) {
    if (!c?.name) continue;
    const k = c.name.trim().toLowerCase();
    const prev = byName.get(k);
    if (!prev || Number(c.rank || 0) > Number(prev.rank || 0)) byName.set(k, c);
  }
  const findBest = (patterns) => {
    for (const pat of patterns) {
      for (const c of byName.values()) {
        if (pat.test(c.name)) return c;
      }
    }
    return null;
  };
  const topSix = [...byName.values()]
    .filter(c => Number(c.rank || 0) >= 5)
    .sort((a, b) => Number(b.rank || 0) * 100 + Number(b.level || 0) - (Number(a.rank || 0) * 100 + Number(a.level || 0)));

  const presets = [];

  // Preset 1: UNM Clan Boss (Block Damage / Speed-Tune Core if owned, else top CB squad)
  const demytha = findBest([/^demytha$/i]);
  const warcaster = findBest([/^warcaster$/i]);
  const deacon = findBest([/^deacon/i]);
  const fahrakin = findBest([/^fahrakin/i]);
  const fayne = findBest([/^fayne$/i]);
  const geo = findBest([/^geomancer$/i]);
  if (demytha && warcaster) {
    const members = [
      { champ: demytha, goal: "speed", weight: 1.3, constraints: { minSpd: 245, maxSpd: 276, forbidTuneUnsafe: true } },
      { champ: warcaster, goal: "survivability", weight: 1.2, constraints: { minSpd: 240, maxSpd: 266, forbidTuneUnsafe: true } },
      deacon ? { champ: deacon, goal: "debuffer", weight: 1.1, constraints: { minSpd: 185, maxSpd: 205, minAcc: 250, forbidTuneUnsafe: true } } : null,
      (fayne || geo) ? { champ: fayne || geo, goal: "damage", weight: 1.2, constraints: { minSpd: 171, maxSpd: 189, minAcc: 250, minCr: 100, forbidTuneUnsafe: true } } : null,
      (fahrakin || topSix[0]) ? { champ: fahrakin || topSix[0], goal: "damage", weight: 1.1, constraints: { minSpd: 171, maxSpd: 189, minAcc: 250, minCr: 100, forbidTuneUnsafe: true } } : null
    ].filter(Boolean);
    presets.push({
      id: "unm_block_dmg",
      label: "UNM Demon Lord — Block Damage Core (5 Champs)",
      targetArea: "Demon Lord",
      enemyDef: 1520,
      members
    });
  }

  // Preset 2: Hydra Team 1 (from live Team Composer if available!)
  const hydraMems = (plan?.teamComposer?.hydra?.teams?.[0]?.members || [])
    .map(m => byName.get(String(m.name || "").trim().toLowerCase()))
    .filter(Boolean)
    .slice(0, 6);
  if (hydraMems.length >= 4) {
    presets.push({
      id: "hydra_t1",
      label: `Hydra Team 1 (${hydraMems.length} Champs • Area: Hydra)`,
      targetArea: "Hydra",
      enemyDef: 2400,
      members: hydraMems.map(c => {
        const isDps = String(c.role || "").toLowerCase() === "attack" || (c.kit_tags || []).includes("aoe_nuke") || (c.kit_tags || []).includes("hp_burn");
        const needsAcc = (c.kit_tags || []).some(t => ["provoke", "block_buffs", "hex", "hp_burn", "aoe_hp_burn", "aoe_dec_def", "dec_spd", "dec_atk"].includes(t));
        return {
          champ: c,
          goal: isDps ? "damage" : (needsAcc ? "debuffer" : "survivability"),
          weight: isDps ? 1.2 : 1.0,
          constraints: {
            minSpd: isDps ? 190 : 210,
            minAcc: needsAcc ? 250 : 0,
            minCr: isDps ? 100 : 0
          }
        };
      })
    });
  }

  // Preset 3: Dragon 20 / Event Tournament Team (from live restricted team if active, else top 5!)
  const evTeam = (plan?.eventRestrictedTeams?.[0]?.members || [])
    .map(m => byName.get(String(m.name || "").trim().toLowerCase()))
    .filter(Boolean);
  if (evTeam.length >= 3) {
    const dngArea = plan.eventRestrictedTeams[0].dungeonKey === "dragon" ? "Dragon"
      : plan.eventRestrictedTeams[0].dungeonKey === "spider" ? "Spider"
      : plan.eventRestrictedTeams[0].dungeonKey === "fire_knight" ? "Fire Knight"
      : "Ice Golem";
    presets.push({
      id: "live_event_team",
      label: `Live Event Team: ${plan.eventRestrictedTeams[0].dungeonLabel} (${plan.eventRestrictedTeams[0].restrictionLabel})`,
      targetArea: dngArea,
      enemyDef: 2200,
      members: evTeam.map(c => {
        const isDps = String(c.role || "").toLowerCase() === "attack" || (c.kit_tags || []).includes("aoe_nuke") || (c.kit_tags || []).includes("poison");
        const needsAcc = (c.kit_tags || []).some(t => ["poison", "hp_burn", "aoe_dec_def", "dec_def", "weaken", "tm_control"].includes(t));
        return {
          champ: c,
          goal: isDps ? "damage" : (needsAcc ? "debuffer" : "survivability"),
          weight: 1.0,
          constraints: { minSpd: 185, minAcc: needsAcc ? 220 : 0, minCr: isDps ? 100 : 0 }
        };
      })
    });
  }

  return presets;
}
