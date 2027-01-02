// =========================================================================
// READ-ONLY CLASSIC & TAG TEAM ARENA MATCHUP ADVISOR
// Strictly uses public Arena defense info visible on the Raid Arena screen
// (Champion names, affinities, ranks, awakenings, power & public Speed Auras).
// Zero hidden-stat snooping • Zero combat automation.
// =========================================================================

const KNOWN_PVP_THREATS = [
  { pat: /ultimate deathknight/i, tag: "UDK Tank", counter: "Use AoE Nukers (UDK intercepts single-target hits) or Heal Reduction / Block Buffs" },
  { pat: /sun wukong/i, tag: "Self-Revive", counter: "Bring Block Revive or nuke teammates first (Wukong revives every 3 turns with full TM)" },
  { pat: /armanz|fabian/i, tag: "TM Strip / Sheep", counter: "Outspeed with higher Speed Aura + Booster or run High-RES Cleanser / Stoneskin" },
  { pat: /arbiter|lyssandra|siphi|shuzen|eostrid|prince kymar/i, tag: "Fast Speed Race", counter: "Check Speed Aura — only race if your booster beats their aura + speed, or run Go-2nd tank" },
  { pat: /duchess lilitu|pythion|elva|marichka|rector drath/i, tag: "Revive / Veil Stall", counter: "Bring Buff Strip + Block Buffs / Block Active Skills / Block Revive" },
  { pat: /hephraak|leorius|skullcrown|siegfrund|rotos|taras|harima|narses|thor/i, tag: "Heavy Nuker", counter: "Win the speed race or protect with Shield / Ally Protect / Unkillable / Stoneskin" },
  { pat: /valkyrie|mithrala|krixia|mikage/i, tag: "Counter / High RES", counter: "Bring Buff Strip / Ignore DEF nuke (avoid feeding Valkyrie TM with unnecessary buffs)" }
];

function affinityAdvantage(attackerAff, defenderAff) {
  const a = String(attackerAff || "");
  const d = String(defenderAff || "");
  if (!a || !d || a === "Void" || d === "Void" || a === d) return 0;
  if ((a === "Magic" && d === "Spirit") || (a === "Spirit" && d === "Force") || (a === "Force" && d === "Magic")) return 1; // Strong!
  return -1; // Weak (35% glance!)
}

function getTags(c) {
  return new Set([...(c?.kit_tags || []), ...(c?.role_tags || [])].map(t => String(t).toLowerCase()));
}

function estimateDefenseDifficulty(team, userFastestSpd, userAvgTeamPower) {
  const defs = team?.defenders || [];
  const pwr = Number(team?.combat_power || 0);
  if (defs.length === 0) return { tier: "FREE FARM", cls: "pass", score: 10, threats: [], counters: ["Empty defense — free medals!"] };

  const leader = defs.find(d => d.is_leader) || defs[0];
  const spdAura = Number(leader?.speed_aura_pct || 0);
  const avgLvl = defs.reduce((s, d) => s + Number(d.level || 0), 0) / defs.length;
  const maxAwake = defs.reduce((m, d) => Math.max(m, Number(d.awakening || 0)), 0);
  const maxEmpower = defs.reduce((m, d) => Math.max(m, Number(d.empower || 0)), 0);

  const threats = [];
  const counters = [];
  for (const d of defs) {
    for (const rule of KNOWN_PVP_THREATS) {
      if (rule.pat.test(d.name)) {
        if (!threats.includes(rule.tag)) threats.push(rule.tag);
        if (!counters.includes(rule.counter)) counters.push(rule.counter);
      }
    }
  }
  if (spdAura >= 24 && !threats.includes(`${spdAura}% SPD Aura`)) threats.unshift(`${spdAura}% SPD Aura`);
  if (maxEmpower > 0) threats.push(`+${maxEmpower} Empowered`);
  if (maxAwake >= 5) threats.push(`${maxAwake}★ Blessing`);

  // Free farm detection (1-2 champs, food defense, or super-low power)
  if (defs.length <= 2 || avgLvl < 50 || (pwr > 0 && pwr < 55000)) {
    return {
      tier: "FREE FARM ✓",
      cls: "pass",
      score: 12,
      spdAura,
      leaderName: leader?.name || "",
      threats: defs.length === 1 ? ["1-Man Farm Defense"] : threats,
      counters: ["Grab easy medals immediately — fast nuke squad clears in seconds!"]
    };
  }

  let diffScore = 40;
  if (pwr > 0 && userAvgTeamPower > 0) {
    const ratio = pwr / Math.max(40000, userAvgTeamPower);
    diffScore += Math.round((ratio - 1) * 35);
  } else if (pwr > 0) {
    diffScore += Math.round((pwr - 120000) / 5000);
  }
  if (spdAura >= 28) diffScore += 18;
  else if (spdAura >= 19) diffScore += 8;
  diffScore += threats.length * 6 + maxEmpower * 5 + (maxAwake >= 5 ? 6 : 0);
  if (userFastestSpd >= 260 && spdAura < 24) diffScore -= 12;

  diffScore = Math.max(15, Math.min(100, diffScore));
  const tier = diffScore <= 42 ? "FAVORABLE ✓" : diffScore <= 66 ? "CONTESTED" : "DANGER / SKIP";
  const cls = diffScore <= 42 ? "pass" : diffScore <= 66 ? "warn" : "fail";
  return {
    tier,
    cls,
    score: diffScore,
    spdAura,
    leaderName: leader?.name || "",
    threats,
    counters: counters.slice(0, 3)
  };
}

// Pick the best 4-champion counter team from the user's roster for a specific defending squad
function buildCounterSquad(rosterPool, defendingTeam, excludeNames = new Set()) {
  const defs = defendingTeam?.defenders || [];
  const available = rosterPool.filter(c => !excludeNames.has(c.name.toLowerCase()));
  const used = new Set();

  const teamAffScore = (champ) => {
    if (defs.length === 0) return 0;
    let sum = 0;
    for (const d of defs) sum += affinityAdvantage(champ.affinity, d.affinity);
    return sum / defs.length; // -1..+1
  };

  const wantBlockRevive = defs.some(d => /wukong|duchess|pythion|arbiter|siphi|elva|rector|gorgorab/i.test(d.name));
  const wantStripOrBlock = defs.some(d => /udk|deathknight|valkyrie|duchess|pythion|mithrala|stoneskin/i.test(d.name));

  const pickBest = (roleLabel, scorer) => {
    let best = null;
    let bestSc = -9999;
    for (const c of available) {
      const k = c.name.toLowerCase();
      if (used.has(k)) continue;
      const sc = scorer(c);
      if (sc > bestSc) { bestSc = sc; best = c; }
    }
    if (!best) return null;
    used.add(best.name.toLowerCase());
    return {
      roleLabel,
      name: best.name,
      affinity: best.affinity,
      rank: best.rank,
      speed: Math.round(best.current_stats?.speed || best.base_speed || 0),
      affEdge: teamAffScore(best)
    };
  };

  // Slot 1: Speed Lead / TM Booster
  const s1 = pickBest("Speed Lead / Booster", (c) => {
    const t = getTags(c);
    const spd = Number(c.current_stats?.speed || c.base_speed || 0);
    return (t.has("tm_boost") ? 55 : 0) + (c.has_aura ? 22 : 0) + spd * 0.35 + (Number(c.rank || 0) >= 6 ? 20 : 0);
  });

  // Slot 2: Strip / AoE Dec DEF / Control Debuffer
  const s2 = pickBest(wantStripOrBlock ? "Strip / Block Buffs / Dec DEF" : "AoE Dec DEF / Control", (c) => {
    const t = getTags(c);
    const aff = teamAffScore(c);
    return (t.has("aoe_dec_def") ? 45 : t.has("dec_def") ? 20 : 0)
      + (wantStripOrBlock && (t.has("strip") || t.has("block_buffs")) ? 35 : 0)
      + (t.has("stun") || t.has("freeze") || t.has("provoke") || t.has("tm_control") ? 18 : 0)
      + aff * 22 + Number(c.rank || 0) * 6 + Number(c.current_stats?.speed || 0) * 0.15;
  });

  // Slot 3: Primary Strong-Affinity Nuker
  const s3 = pickBest("Primary Nuker", (c) => {
    const t = getTags(c);
    const aff = teamAffScore(c);
    const isAtk = String(c.role || "").toLowerCase() === "attack";
    return (t.has("aoe_nuke") ? 55 : isAtk ? 25 : 0)
      + (wantBlockRevive && t.has("block_revive") ? 25 : 0)
      + aff * 32 + (Number(c.rank || 0) >= 6 ? 30 : 0)
      + Number(c.current_stats?.crit_dmg || 50) * 0.15;
  });

  // Slot 4: Secondary Nuke / Reviver / Cleanse / Block Revive Flex
  const s4 = pickBest(wantBlockRevive ? "Block Revive / Finisher / Support" : "Flex Finisher / Reviver", (c) => {
    const t = getTags(c);
    const aff = teamAffScore(c);
    return (wantBlockRevive && t.has("block_revive") ? 45 : 0)
      + (t.has("revive") || t.has("cleanse") || t.has("block_debuffs") || t.has("aoe_nuke") || t.has("ally_attack") ? 30 : 0)
      + aff * 16 + (Number(c.rank || 0) >= 6 ? 25 : 0);
  });

  return [s1, s2, s3, s4].filter(Boolean);
}

// Build 3 distinct non-overlapping Tag Team Arena (3v3) offense squads & solve the best 3v3 pairing!
function solveTag3v3Matchup(rosterPool, opponentTeams) {
  const used = new Set();
  const mySquads = [];
  const labels = ["Your Offense Squad A (Fastest Nuke)", "Your Offense Squad B (Secondary Nuke/Debuff)", "Your Offense Squad C (Bruiser / Flex)"];
  for (let i = 0; i < 3; i++) {
    const sq = buildCounterSquad(rosterPool, opponentTeams[i] || { defenders: [] }, used);
    sq.forEach(m => used.add(m.name.toLowerCase()));
    const avgSpd = sq.length > 0 ? Math.round(sq.reduce((s, m) => s + m.speed, 0) / sq.length) : 0;
    mySquads.push({ idx: i, label: labels[i], members: sq, avgSpd });
  }

  // Score every (My Squad i vs Enemy Defense j) pairing by affinity advantage + squad strength vs defense difficulty
  const pairScore = (sq, defTeam, defEval) => {
    const defs = defTeam?.defenders || [];
    if (defs.length === 0) return 95;
    let affSum = 0;
    for (const m of sq.members) {
      for (const d of defs) affSum += affinityAdvantage(m.affinity, d.affinity);
    }
    const affNorm = sq.members.length > 0 ? (affSum / (sq.members.length * defs.length)) : 0;
    const baseWin = Math.max(5, Math.min(95, (100 - defEval.score) + (sq.idx === 0 ? 12 : sq.idx === 1 ? 4 : -6) + Math.round(affNorm * 18)));
    return baseWin;
  };

  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  let bestPerm = [0, 1, 2];
  let bestObj = -9999;
  let bestRows = [];

  for (const p of perms) {
    const rows = p.map((sqIdx, defIdx) => {
      const defTeam = opponentTeams[defIdx] || { defenders: [] };
      const winPct = pairScore(mySquads[sqIdx], defTeam, defTeam._eval || { score: 50 });
      return { defIdx, sq: mySquads[sqIdx], winPct };
    });
    // Tag 3v3 needs 2 out of 3 wins! Strongly prioritize securing 2 high-confidence wins (>=55%)!
    const likelyWins = rows.filter(r => r.winPct >= 55).length;
    const obj = likelyWins * 200 + rows.reduce((s, r) => s + r.winPct, 0);
    if (obj > bestObj) {
      bestObj = obj;
      bestPerm = p;
      bestRows = rows;
    }
  }

  const projWins = bestRows.filter(r => r.winPct >= 55).length;
  return {
    projectedResult: projWins >= 2 ? `PROJECTED ${projWins}-${3 - projWins} WIN ✓` : `TOUGH MATCHUP (${projWins}-${3 - projWins})`,
    resultClass: projWins >= 2 ? "pass" : projWins === 1 ? "warn" : "fail",
    pairings: bestRows
  };
}

export function evaluateArenaAdvisor(db) {
  const arenas = db?.live_arenas || {};
  const roster = [...(db?.roster_champions || [])]
    .filter(c => Number(c.rank || 0) >= 5)
    .sort((a, b) => Number(b.rank || 0) * 100 + Number(b.level || 0) - (Number(a.rank || 0) * 100 + Number(a.level || 0)));

  const userFastestSpd = roster.reduce((m, c) => Math.max(m, Number(c.current_stats?.speed || c.base_speed || 0)), 0);
  // Rough user 4-champ team power estimate from top 4 synced 6* champs
  const userEstPower = Math.max(80000, Math.round(Number(db?.account_snapshot?.account_power || 1000000) * 0.085));

  const classicRaw = Array.isArray(arenas.classic_opponents) ? arenas.classic_opponents : [];
  const classicList = classicRaw.map((opp, idx) => {
    const team = opp.teams?.[0] || { combat_power: opp.total_power || 0, defenders: [] };
    const evalInfo = estimateDefenseDifficulty(team, userFastestSpd, userEstPower);
    const counterSquad = buildCounterSquad(roster, team);
    return {
      index: idx + 1,
      name: opp.name,
      points: Number(opp.points || 0),
      status: opp.status || "open",
      power: Number(team.combat_power || opp.total_power || 0),
      defenders: team.defenders || [],
      eval: evalInfo,
      counterSquad
    };
  });

  const tagRaw = Array.isArray(arenas.tag_opponents) ? arenas.tag_opponents : [];
  const tagList = tagRaw.map((opp, idx) => {
    const teams = (opp.teams || []).slice(0, 3).map((t, ti) => {
      const ev = estimateDefenseDifficulty(t, userFastestSpd, userEstPower);
      return { round: ti + 1, combat_power: Number(t.combat_power || 0), defenders: t.defenders || [], _eval: ev };
    });
    const avgScore = teams.length > 0 ? Math.round(teams.reduce((s, t) => s + t._eval.score, 0) / teams.length) : 50;
    const pairing = solveTag3v3Matchup(roster, teams);
    return {
      index: idx + 1,
      name: opp.name,
      points: Number(opp.points || 0),
      status: opp.status || "open",
      totalPower: Number(opp.total_power || teams.reduce((s, t) => s + t.combat_power, 0)),
      teams,
      avgDifficulty: avgScore,
      pairing
    };
  });

  return {
    classicLeague: arenas.classic_league || "",
    classicPoints: Number(arenas.classic_points || 0),
    tagLeague: arenas.tag_league || "",
    tagPoints: Number(arenas.tag_points || 0),
    userFastestSpd: Math.round(userFastestSpd),
    classicOpponents: classicList,
    tagOpponents: tagList,
    easyClassicCount: classicList.filter(o => o.status === "open" && o.eval.cls === "pass").length,
    winnableTagCount: tagList.filter(o => o.status === "open" && o.pairing.resultClass === "pass").length
  };
}
