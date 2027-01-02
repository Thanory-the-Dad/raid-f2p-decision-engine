// Main SPA Controller & View Renderer for Raid F2P Daily Decision Engine

import { DataStore } from "./store.js";
import {
  MERCY_TABLE,
  DUNGEON_STAGES,
  CHAMP_TRAINING_BREAKPOINTS,
  ADVANCED_QUEST_PLAYBOOK,
  GEM_HIERARCHY,
  POTION_TARGETS,
  BANK_CATALOG,
  GEM_EQ,
  SUMMON_RUSH_POINTS,
  UNM_SPEED_TUNE_SPECS,
  formatTagLabel
} from "./engine/constants.js";
import {
  buildDailyPlan,
  applyAutomaticRollovers,
  recordActiveLoginDay,
  computeTrueSpeed,
  simulateWhatIfBuild,
  buildAutoFilledRoadmap
} from "./engine/rulesEngine.js";
import { formatDuration } from "./engine/utcSchedule.js";
import {
  parseRosterCsv,
  parseAccountDumpJson,
  parseEventsInput,
  eventsToYaml
} from "./engine/importers.js";
import {
  AREA_OPTIONS,
  SET_CATALOG,
  STAT_ID_LABELS,
  optimizeSingleChampion,
  optimizeTeamJoint,
  buildGearPresets,
  getChampionGlobalBonuses
} from "./engine/gearOptimizer.js";
import { evaluateArenaAdvisor } from "./engine/arenaAdvisor.js";

const store = new DataStore();
let activeTab = "dashboard";
let activeBlockerIdx = 0;
let dtBossPreviewFloor = null;
let hudMode = new URLSearchParams(window.location.search).get("hud") === "1";
let hudSubTab = "queue"; // "queue" | "keys" | "sr" | "sync"
let autoSyncState = { watchedCount: 0, lastMtimeUtc: "", lastFileName: "", enabled: true };
let mcpStatus = { direct_raid_configured: false, lastLiveUtc: "", syncing: false };
let historyRange = "7d";
let historyData = null;
let selectedBorgothBp = 0;
let bankFilter = "all"; // "all" | "attention" | "goal" | "manual"
let capAlertEnabled = localStorage.getItem("raid_f2p_cap_alert_v1") !== "0";
let capAlertFired = false;
let rosterFilter = "all";
let rosterSearch = "";
let tagAuditSearch = "";
let tagAuditFilter = "all";
let lastRenderedTab = "";
let lastRenderedHud = false;
let teamComposerTab = "top3"; // "top3" | "unm" | "hydra" | "chimera" | "whatif" | "bookroi" | "breadth" | "bonuses" | "tagaudit"
let top3ActivityKey = "hydra"; // "demon_lord" | "hydra" | "chimera" | "dragon" | "spider" | "fire_knight" | "ice_golem" | "iron_twins" | "sand_devil" | "phantom_shogun"
let whatIfChampA = "";
let whatIfChampB = "";
let tuneCalcTemplate = "";
let tuneCalcState = { baseSpd: 102, dispSpd: 274, speedSets: 2, percSets: 1, impSets: 0, los: true, auraPct: 0 };
let showOnboardingWizard = false;
let dungeonCalcDtPts = 2250;
let dungeonCalcGhPts = 3700;
let detectedSources = null;
let folderFiles = [];
let savedAccounts = [];
let showAllTabs = false;
let desktopState = { desktop_app: false, main_topmost: false, hud_topmost: false, hud_docked_to_raid: false, hud_open: false, start_with_windows: false, current_version: "", current_build: 0 };
let updateState = { checked: false, checking: false, installing: false, dismissed: false, update_available: false, current_version: "", current_build: 0, latest_version: "", latest_build: 0, download_url: "", release_url: "", error: "" };
let gearOptState = {
  mode: "team", // "team" | "single"
  targetArea: "Hydra",
  poolMode: "all", // "all" | "unequipped" | "unlocked"
  minRank: 5,
  minLevel: 0,
  project16: false,
  assume60: false,
  auraSpdPct: 0,
  enemyDef: 2400,
  keepEquippedBias: 35,
  single: { champKey: "", goal: "damage", minSpd: "", maxSpd: "", minAcc: "", minRes: "", minCr: "100", minHp: "", minDef: "", requiredSetId: "", forbidTuneUnsafe: false },
  teamRows: [],
  result: null
};
let arenaSubTab = "classic"; // "classic" | "tag"
let gearWatchState = { enabled: false, timer: null };
let smartEquipState = { status: null, pollTimer: null };

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 3200);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  document.body.removeChild(ta);
  return ok;
}

function buildAiSnapshotMarkdown(plan) {
  const db = store.db;
  const acc = db.account_snapshot || {};
  const prof = acc.progression_profile || {};
  const hhUrl = prof.hh_shared_url || "https://raidoptimiser.hellhades.com/shared/oMQEVnlfAI";
  const roster = db.roster_champions || [];
  const sixStars = roster.filter(c => (c.rank || 0) >= 6);
  const fiveStars = roster.filter(c => (c.rank || 0) === 5);
  const dt = plan.doomTower;
  const blk = plan.blockerReports?.[0];
  const bp0 = plan.borgothPlan?.blueprints?.[0];
  const assets = db.live_borgoth_assets || {};
  const activeEvs = (plan.overlaps?.active || []).map(e => `${e.name} (ends ${String(e.end_utc || "").slice(5, 16).replace("T", " ")} UTC)`);
  const upEvs = (plan.overlaps?.upcoming48h || []).map(e => `${e.name} (starts ${String(e.start_utc || "").slice(5, 16).replace("T", " ")} UTC)`);
  const total5Food = Number(acc.chickens_5 || 0) + Number(acc.food_5_ready || 0);

  const lines = [
    `# Raid: Shadow Legends — Live F2P Account Snapshot`,
    `- **Account:** ${db.meta?.profile_name || "ThanoryTheDad"} | **Level:** ${acc.account_level || "?"} | **Snapshot UTC:** ${plan.nowIso.slice(0, 19)}Z`,
    `- **HellHades Shared Profile:** ${hhUrl}`,
    `- **Operating Mode:** ${plan.modeLabel} | **Fusion Verdict:** ${plan.readiness.verdict}`,
    ``,
    `## Resources & Currencies`,
    `- **Energy:** ${plan.energy.curr} / ${plan.energy.cap} (caps in ${plan.energy.timeToCapText}) | **Inbox Refills:** ${acc.inbox_refills || 0}`,
    `- **Gems:** ${Number(acc.gems || 0).toLocaleString()} (floor 1,500) | **Silver:** ${acc.silver_m}M (floor 25M)`,
    `- **Extras:** Multi-Battles: ${acc.auto_battle_tickets ?? "?"} | Magisteel: ${acc.magisteel ?? "?"} | Corehammers: ${acc.corehammer ?? "?"} | Mythical Dust: ${acc.mythical_dust ?? "?"} | Clan Gold: ${acc.alliance_coin ?? "?"}`,
    ``,
    `## Shards, Mercy & Fusion Bank`,
    `- **Owned Shards:** ${acc.shards_sacred || 0} Sacred | ${acc.shards_primal || 0} Primal | ${acc.shards_void || 0} Void | ${acc.shards_ancient || 0} Ancient | ${acc.shards_mystery || 0} Mystery | Remnants: ${acc.remnant_fragments ?? 0}/100 | Prism Crystals: ${acc.prism_crystals ?? 0}`,
    `- **Summon Rush Bank:** ${plan.readiness.srPoints.toLocaleString()} / 3,500 pts | **Champ Chase (2x EV + Portal):** ${plan.readiness.ccTotal2x.toLocaleString()} / 3,000 pts`,
    `- **Mercy Counters:** Ancient Lego ${acc.mercy_anc_leg || 0}/200 | Void Lego ${acc.mercy_void_leg || 0}/200 | Sacred Lego ${acc.mercy_sac_leg || 0}/12 | Primal Lego ${acc.mercy_pri_leg || 0}/75 | Primal Myth ${acc.mercy_pri_myth || 0}/200`,
    ``,
    `## Food Pipeline, Chickens, Brews & Tomes`,
    `- **Maxed Food:** ${acc.food_2_max || 0}× 2★(20) | ${acc.food_3_max || 0}× 3★(30) | ${acc.food_4_max || 0}× 4★(40) | ${acc.food_5_ready || 0}× 5★ Food`,
    `- **Chickens:** ${acc.chickens_5 || 0}× 5★ | ${acc.chickens_4 || 0}× 4★ | ${acc.chickens_3 || 0}× 3★ (**Instant 6★ ready:** ${Math.floor(total5Food / 5)}, total 5★ pool: ${total5Food})`,
    `- **XP Brews:** ${acc.brews_total || 0} | **Tomes:** ${acc.books_myth || 0} Myth / ${acc.books_leg || 0} Leg / ${acc.books_epic || 0} Epic / ${acc.books_rare || 0} Rare`,
    ``,
    `## Daily / Weekly Keys & Active Events`,
    `- **Keys:** Demon Lord CB: ${acc.cb_keys_remaining ?? "?"} | Hydra: ${acc.hydra_keys_remaining ?? "?"}/3 | Chimera: ${acc.chimera_keys_remaining ?? "?"}/2 | DT Gold: ${acc.dt_gold_keys_today ?? "?"}/10 | DT Silver: ${acc.dt_silver_keys_today ?? "?"}/10`,
    `- **Active Events:** ${activeEvs.length ? activeEvs.join("; ") : "None"}`,
    `- **Upcoming 48h Events:** ${upEvs.length ? upEvs.join("; ") : "None"}`,
    ``,
    `## Doom Tower, Secret Rooms & Active Blocker`,
    `- **Doom Tower (${dt.rotationName}):** Normal ${dt.normFloor}/120 (SR ${dt.normCleared}/12 cleared, ${dt.normReadyNow} ready now) | Hard F${dt.hardFloor}/120 (SR ${dt.hardCleared}/${dt.hardUnlocked} unlocked, ${dt.hardReadyNow} ready/viable)`,
    `- **Active Blocker:** ${blk ? `${blk.blocker.stage_name} (Cycle ends ${String(blk.blocker.cycle_end_utc || "").slice(0, 10)} UTC, ${blk.eval.daysLeftText} left)` : "None"}`,
    `- **Detected Scarab Relics/Gear:** Golden Elixir: ${assets.has_golden_elixir ? "OWNED" : "No"} | Lifedrain: ${(assets.lifedrain_relics || []).join(", ") || "None"} | Bloodshield pieces: ${assets.bloodshield_pieces || 0}`,
    ...(bp0 ? [`- **Top Recommended F50 Squad:** ${bp0.members.map(m => `${m.name} (${m.roleLabel})`).join(", ")}`] : []),
    ``,
    `## Minotaur 15 Queue & Synced Roster (${roster.length} Lvl 50+ Champs: ${sixStars.length}× 6★, ${fiveStars.length}× 5★)`,
    `- **Minotaur 15 Queue (${plan.energy.minoQueue.length}):** ${plan.energy.minoQueue.map(c => c.name).join(", ") || "Clear"}`,
    `### 6★ Champions`,
    ...sixStars.map(c => `- **${c.name}** (${c.rarity} ${c.affinity}, Lvl ${c.level}, Mast: ${c.masteries_done ? "Done" : "Mino"}, Booked: ${c.booked_pct}%${c.has_bloodshield ? ", Bloodshield" : ""}) — ${c.notes || ""}`),
    `### 5★ Level 50 Champions`,
    ...fiveStars.map(c => `- **${c.name}** (${c.rarity} ${c.affinity}, 5★ Lvl ${c.level}) — ${c.notes || ""}`)
  ];

  if (prof.account_notes) {
    lines.push("", `## Account Notes`, prof.account_notes);
  }
  return lines.join("\n");
}

function getEffectiveNow() {
  const sim = store.db?.settings?.simulated_utc;
  return sim ? new Date(sim) : new Date();
}

function formatLocalTime(dateOrIso, withSeconds = false) {
  try {
    const d = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
    if (isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      ...(withSeconds ? { second: "2-digit" } : {}),
      timeZoneName: "short"
    }).format(d);
  } catch {
    return "";
  }
}

function formatSyncBadge(iso, sourceLabel = "") {
  if (!iso) return `<span class="sync-stamp">${sourceLabel ? `${esc(sourceLabel)}: ` : ""}Not synced</span>`;
  const loc = formatLocalTime(iso, false);
  const utcShort = String(iso).slice(11, 16) + " UTC";
  const prefix = sourceLabel ? `${sourceLabel} • ` : "Synced ";
  return `<span class="sync-stamp" title="Last synced: ${esc(iso)}">${esc(prefix)}${esc(loc ? `${loc} (${utcShort})` : utcShort)}</span>`;
}

function cleanQuestTextClient(raw, req) {
  if (!raw) return "";
  let s = String(raw).trim();
  if (req > 0) {
    s = s.replace(/\{0(?::[^}]+)?\}\s*(?:of|\/)\s*\{1(?::[^}]+)?\}/gi, String(req));
    s = s.replace(/\{0(?::[^}]+)?\}/g, String(req));
  }
  s = s.replace(/\s*(?:of|\/)\s*\{\d+(?::[^}]+)?\}/gi, "")
       .replace(/\{\d+(?::[^}]+)?\}\s*/g, "")
       .replace(/\((?:type|quantity|grade|level|rank|count|rarity|affinity|stage|boss)\)/gi, "")
       .replace(/\bto\s+(?:grade|level)\s*$/i, "")
       .replace(/\s{2,}/g, " ")
       .trim();
  return s;
}

function updateTopClock() {
  const now = getEffectiveNow();
  const isSim = Boolean(store.db?.settings?.simulated_utc);
  const utcStr = now.toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const locStr = formatLocalTime(now, false);
  const topClock = $("#utc-clock");
  if (topClock) topClock.textContent = (isSim ? "[SIM] " : "") + utcStr + (locStr ? ` • ${locStr} (Local)` : "");
  const hudClock = $("#hud-utc-clock");
  if (hudClock) hudClock.textContent = utcStr.slice(11, 19) + " UTC" + (locStr ? ` • ${locStr}` : "");
}

function playEnergyPingChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.3);
    });
  } catch {}
}

function checkNearCapEnergyAlert(plan) {
  const en = plan.energy;
  if (!en) return;
  if (en.isOvercapped) {
    document.title = `⚡ ${en.curr}/${en.cap} OVERCAP! — Raid F2P`;
  } else if (en.isNearCap) {
    document.title = `⚡ ${en.curr}/${en.cap} Drain Soon — Raid F2P`;
  } else {
    document.title = "Raid F2P Daily Decision Engine";
  }

  if (en.curr < en.nearCapThreshold) {
    capAlertFired = false;
    const toastEl = $("#toast");
    if (toastEl && toastEl.classList.contains("show") && /Energy at \d+\/\d+/.test(toastEl.textContent || "")) {
      toastEl.classList.remove("show");
    }
    return;
  }
  if (capAlertEnabled && en.isNearCap && !capAlertFired) {
    capAlertFired = true;
    playEnergyPingChime();
    const msg = `⚡ Energy at ${en.curr}/${en.cap}! ${en.runPlan?.summaryText || "Drain energy soon."}`;
    showToast(msg);
    if ("Notification" in window && Notification.permission === "granted") {
      try { new Notification("Raid F2P — Energy Near Cap!", { body: en.runPlan?.summaryText || msg }); } catch {}
    }
  }
}

function render(opts = {}) {
  if (!store.db) return;
  const now = getEffectiveNow();
  const plan = buildDailyPlan(store.db, now);
  updateTopClock();
  checkNearCapEnergyAlert(plan);

  document.body.classList.toggle("hud-mode", hudMode);

  $("#profile-label").textContent = store.db.meta?.profile_name || "Raid F2P Account";
  const stagePill = $("#stage-pill");
  if (stagePill && plan.accountStage) {
    stagePill.className = `badge ${plan.accountStage.badgeClass}`;
    stagePill.textContent = `${plan.accountStage.label} • Lvl ${plan.accountStage.level}`;
  }
  const acctSel = $("#sel-account-switch");
  if (acctSel) {
    if (savedAccounts.length > 1) {
      acctSel.style.display = "inline-block";
      acctSel.innerHTML = savedAccounts.map(a =>
        `<option value="${esc(a.id)}" ${a.active ? "selected" : ""}>${esc(a.name)} (Lvl ${a.level})</option>`
      ).join("");
    } else {
      acctSel.style.display = "none";
    }
  }
  // Adapt nav tabs cleanly so Day-1 Starters aren't overwhelmed by endgame tabs
  const stageOrder = { starter: 0, early: 1, mid: 2, endgame: 3 };
  const curRank = stageOrder[plan.accountStage?.id || "mid"] ?? 2;
  let hiddenCount = 0;
  document.querySelectorAll(".nav-tab[data-min-stage]").forEach(btn => {
    const req = stageOrder[btn.dataset.minStage] ?? 0;
    const shouldHide = !showAllTabs && curRank < req;
    btn.classList.toggle("tab-hidden", shouldHide);
    if (shouldHide) hiddenCount++;
  });
  const toggleAllBtn = $("#btn-toggle-all-tabs");
  if (toggleAllBtn) {
    toggleAllBtn.style.display = (hiddenCount > 0 || showAllTabs) && curRank < 2 ? "inline-flex" : "none";
    toggleAllBtn.textContent = showAllTabs ? "− Hide Endgame Tabs" : `+ Show All Tabs (${hiddenCount})`;
  }

  const badge = $("#storage-badge");
  if (store.mode === "local_server") {
    badge.className = "badge pass";
    badge.textContent = mcpStatus.direct_raid_configured
      ? "LIVE • Direct Raid"
      : (autoSyncState.watchedCount > 0 ? `Auto-Sync Active (${autoSyncState.watchedCount} files)` : "Local Mirror Server");
  } else {
    badge.className = "badge warn";
    badge.textContent = "Browser LocalStorage";
  }

  const slider = $("#playtime-slider");
  slider.value = plan.availMinutes;
  $("#playtime-value").textContent = `${plan.availMinutes}m`;

  const pinTopBtn = $("#btn-pin-top");
  if (pinTopBtn) {
    pinTopBtn.style.display = desktopState.desktop_app ? "inline-flex" : "none";
    pinTopBtn.classList.toggle("btn-primary", Boolean(desktopState.main_topmost));
    pinTopBtn.textContent = desktopState.main_topmost ? "Pinned on Top ✓" : "Pin on Top";
  }

  const root = $("#app-root");
  const sameView = (lastRenderedTab === activeTab && lastRenderedHud === hudMode);
  // Keep global nav active underline 100% in sync with activeTab on every render (fixes underline lag!)
  document.querySelectorAll(".nav-tab[data-tab]").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === activeTab);
  });
  const activeEl = document.activeElement;
  const isEditingControl = Boolean(
    sameView && activeEl && root.contains(activeEl)
    && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT")
  );
  // Never replace #app-root during a passive background refresh while a dropdown or text input is active!
  if (opts?.background && isEditingControl) {
    return;
  }

  const prevWinX = window.scrollX;
  const prevWinY = window.scrollY;
  const scrollMap = new Map();
  const detailsByKey = new Map();
  const detailsBySummary = new Map();
  const detailsByIdx = [];
  const activeFocus = (isEditingControl && activeEl.id)
    ? { id: activeEl.id, start: activeEl.selectionStart ?? null, end: activeEl.selectionEnd ?? null }
    : null;
  const normSummary = (el) => (el.querySelector(":scope > summary")?.textContent || "")
    .replace(/\s+/g, " ")
    .replace(/\d+(?:[.,:]\d+)*/g, "#")
    .trim()
    .slice(0, 80);
  const getDetailsKey = (el, idx) => {
    if (el.id) return `id:${el.id}`;
    if (el.dataset.drawerId) return `dr:${el.dataset.drawerId}`;
    return `d:${idx}::${normSummary(el)}`;
  };
  if (sameView) {
    root.querySelectorAll(".table-wrap").forEach((el, idx) => {
      const key = el.dataset.scrollId || `tw-${idx}`;
      if (el.scrollTop > 0 || el.scrollLeft > 0) {
        scrollMap.set(key, { top: el.scrollTop, left: el.scrollLeft });
      }
    });
    root.querySelectorAll("details").forEach((el, idx) => {
      const isOpen = Boolean(el.open);
      detailsByIdx.push(isOpen);
      const key = getDetailsKey(el, idx);
      detailsByKey.set(key, isOpen);
      const sum = normSummary(el);
      if (sum && !detailsBySummary.has(sum)) {
        detailsBySummary.set(sum, isOpen);
      }
    });
  }

  const updateBannerHtml = (!hudMode && desktopState.desktop_app && updateState.update_available && !updateState.dismissed) ? `
    <div class="alert pass" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-color:var(--accent-gold);background:rgba(254,92,0,0.12);">
      <div>
        <div class="alert-title" style="color:var(--accent-gold);">New Build Available: ${esc(updateState.latest_version || `Build #${updateState.latest_build}`)} (You're on Build #${updateState.current_build || "?"})</div>
        <div class="alert-body">A newer Windows Desktop build was pushed to GitHub. Click Install Update to download and upgrade automatically — your saved data stays intact.</div>
      </div>
      <div class="flex-row" style="gap:6px;flex-shrink:0;">
        <button class="btn btn-primary btn-sm" data-install-update ${updateState.installing ? "disabled" : ""}>${updateState.installing ? "Downloading Installer..." : "Install Update Now"}</button>
        ${updateState.release_url ? `<a class="btn btn-sm" href="${esc(updateState.release_url)}" target="_blank" rel="noopener">Release Notes</a>` : ""}
        <button class="btn btn-xs" id="btn-dismiss-update" title="Hide banner for this session">Later</button>
      </div>
    </div>
  ` : "";

  if (hudMode) {
    root.innerHTML = renderSidekickHud(plan);
  } else if (activeTab === "dashboard") root.innerHTML = updateBannerHtml + renderDashboard(plan);
  else if (activeTab === "bank") root.innerHTML = updateBannerHtml + renderBank(plan);
  else if (activeTab === "readiness") root.innerHTML = updateBannerHtml + renderReadiness(plan);
  else if (activeTab === "blockers") root.innerHTML = updateBannerHtml + renderBlockers(plan);
  else if (activeTab === "schedule") root.innerHTML = updateBannerHtml + renderSchedule(plan);
  else if (activeTab === "roster") root.innerHTML = updateBannerHtml + renderRoster(plan);
  else if (activeTab === "gear") root.innerHTML = updateBannerHtml + renderGearOptimizer(plan);
  else if (activeTab === "playbook") root.innerHTML = updateBannerHtml + renderPlaybook(plan);
  else if (activeTab === "sync") root.innerHTML = updateBannerHtml + renderSyncHub(plan);

  bindViewEvents(plan);
  lastRenderedTab = activeTab;
  lastRenderedHud = hudMode;

  if (sameView) {
    if (detailsByIdx.length > 0) {
      const nextDetails = root.querySelectorAll("details");
      const sameCount = nextDetails.length === detailsByIdx.length;
      nextDetails.forEach((el, idx) => {
        const key = getDetailsKey(el, idx);
        const sum = normSummary(el);
        if (detailsByKey.has(key)) {
          el.open = detailsByKey.get(key);
        } else if (sum && detailsBySummary.has(sum)) {
          el.open = detailsBySummary.get(sum);
        } else if (sameCount) {
          el.open = detailsByIdx[idx];
        }
      });
    }
    if (scrollMap.size > 0) {
      root.querySelectorAll(".table-wrap").forEach((el, idx) => {
        const key = el.dataset.scrollId || `tw-${idx}`;
        const saved = scrollMap.get(key);
        if (saved) {
          el.scrollTop = saved.top;
          el.scrollLeft = saved.left;
        }
      });
    }
    window.scrollTo(prevWinX, prevWinY);
    if (activeFocus) {
      const restored = document.getElementById(activeFocus.id);
      if (restored) {
        restored.focus({ preventScroll: true });
        if (activeFocus.start !== null && typeof restored.setSelectionRange === "function") {
          try { restored.setSelectionRange(activeFocus.start, activeFocus.end ?? activeFocus.start); } catch {}
        }
      }
    }
  }
}

// =========================================================================
// ONE-SCREEN SIDEKICK HUD (360-420px Companion Rail Beside Raid)
// =========================================================================
function renderSidekickHud(plan) {
  const acc = store.db.account_snapshot;
  const en = plan.energy;
  const enPct = Math.min(100, Math.round((en.curr / Math.max(1, en.cap)) * 100));
  const dt = plan.doomTower;
  const ev = plan.blockerReports[0]?.eval;
  const openTasks = plan.selectedTasks.filter(t => !t.completed);
  const doneTasks = plan.selectedTasks.filter(t => t.completed);

  let subBody = "";
  if (hudSubTab === "queue") {
    subBody = `
      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:6px;">
          <strong style="font-size:12px;">Remaining Today (${openTasks.length}/${plan.selectedTasks.length})</strong>
          <span class="badge ${plan.availMinutes <= 25 ? "void" : "muted"}">${plan.usedMinutes}/${plan.availMinutes}m</span>
        </div>
        ${openTasks.length === 0
          ? `<div class="alert pass" style="padding:8px;"><div class="alert-title">All queued tasks done!</div><div class="alert-body">Spend leftover natural regen on Mino 15 or Brutal 12-3.</div></div>`
          : openTasks.map(t => `
              <label class="hud-task" style="cursor:pointer;">
                <input type="checkbox" data-toggle-task="${esc(t.id)}" />
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;line-height:1.25;">${esc(t.title)}</div>
                  <div class="muted-text" style="font-size:10px;margin-top:2px;">
                    ${t.estMinutes}m • ${esc(t.resetLabel)}
                  </div>
                </div>
              </label>
            `).join("")}

        ${doneTasks.length > 0 ? `
          <details style="margin-top:6px;">
            <summary class="muted-text" style="cursor:pointer;font-size:11px;">Completed (${doneTasks.length})</summary>
            <div style="margin-top:5px;">
              ${doneTasks.map(t => `
                <label class="hud-task done" style="cursor:pointer;">
                  <input type="checkbox" data-toggle-task="${esc(t.id)}" checked />
                  <div style="flex:1;text-decoration:line-through;">${esc(t.title)}</div>
                </label>
              `).join("")}
            </div>
          </details>
        ` : ""}
      </div>

      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:5px;">
          <strong style="font-size:11px;color:var(--text-secondary);">1-Click Daily Claim Credits (No Typing)</strong>
          <span class="mono" style="font-size:11px;color:var(--accent-gold);">${acc.gems} Gems • ${acc.silver_m}M Ag</span>
        </div>
        <div class="hud-quick-btns">
          <button class="btn btn-xs" data-quick-delta="gems" data-val="10">+10G Daily</button>
          <button class="btn btn-xs" data-quick-delta="gems" data-val="15">+15G Mine</button>
          <button class="btn btn-xs" data-quick-delta="shards_sacred" data-val="1">+1 Sacred</button>
          <button class="btn btn-xs" data-quick-delta="shards_void" data-val="1">+1 Void</button>
          <button class="btn btn-xs" data-quick-delta="shards_ancient" data-val="1">+1 Ancient</button>
        </div>
      </div>
    `;
  } else if (hudSubTab === "keys") {
    subBody = `
      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:6px;">
          <strong style="font-size:12px;">Keys &amp; Live Clocks (Auto-Resets at UTC)</strong>
          <span class="badge ${plan.utc.liveArena.isOpen ? "pass" : "muted"}">LA: ${plan.utc.liveArena.isOpen ? "OPEN" : "CLOSED"}</span>
        </div>
        <div class="hud-keys-grid">
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">Demon Lord CB</div><strong class="mono">${plan.liveCbKeys?.keys ?? acc.cb_keys_remaining ?? 0}/2</strong></div>
            <span class="muted-text" style="font-size:10px;">${esc(plan.liveCbKeys?.nextInText || "6h/key")}</span>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">Iron Twins</div><strong class="mono">${acc.iron_twins_keys ?? 6}/6</strong></div>
            <span class="muted-text" style="font-size:10px;">${plan.utc.isSundayVoid ? "2× SUN" : "Daily"}</span>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">DT Gold (Max 10)</div><strong class="mono">${Math.min(10, acc.dt_gold_keys_today ?? 10)}/10</strong></div>
            <button class="btn btn-xs" data-quick-delta="dt_gold_keys_today" data-val="-1">-1</button>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">DT Silver (Max 10)</div><strong class="mono">${Math.min(10, acc.dt_silver_keys_today ?? 10)}/10</strong></div>
            <button class="btn btn-xs" data-quick-delta="dt_silver_keys_today" data-val="-1">-1</button>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">Hydra (Wed Reset)</div><strong class="mono">${acc.hydra_keys_remaining || 0}/3</strong></div>
            <button class="btn btn-xs" data-quick-delta="hydra_keys_remaining" data-val="-1">-1</button>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">Chimera (Fri Open)</div><strong class="mono">${acc.chimera_keys_remaining || 0}/2</strong></div>
            <button class="btn btn-xs" data-quick-delta="chimera_keys_remaining" data-val="-1">-1</button>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">Cursed City</div><strong class="mono">${acc.cursed_city_keys ?? "—"}/8</strong></div>
            <span class="muted-text" style="font-size:10px;">Daily</span>
          </div>
          <div class="hud-key-pill">
            <div><div class="muted-text" style="font-size:10px;">Grim Forest</div><strong class="mono">${acc.distorted_energy ?? "—"}/30 • ${acc.abyss_keys ?? "—"}/3</strong></div>
            <span class="muted-text" style="font-size:10px;">Abyss</span>
          </div>
        </div>
        <div style="margin-top:8px;font-size:11px;" class="muted-text">
          Daily Reset: <strong class="mono" style="color:var(--accent-gold);">${esc(plan.utc.timers[0].countdown)}</strong> •
          Demon Lord: <strong class="mono" style="color:var(--text-primary);">${esc(plan.utc.timers[1].countdown)}</strong>
        </div>
        <div style="margin-top:4px;font-size:11px;" class="muted-text">
          Today's Keep: <strong style="color:${plan.utc.isSundayVoid ? "var(--accent-void)" : "var(--text-primary)"};">${esc(plan.utc.todayAffinity.keepOpen)}</strong>
        </div>
      </div>

      ${ev ? `
        <div class="hud-card">
          <strong style="font-size:12px;">Borgoth Hard F50 Cutoff &amp; Top Team</strong>
          <div class="muted-text" style="font-size:11px;margin-top:3px;">${esc(ev.zeroKeyLeakAdvice)}</div>
          ${plan.borgothPlan?.blueprints?.[0] ? `
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid var(--border);font-size:11px;">
              <strong style="color:var(--status-pass);">Tier-0 Lineup:</strong>
              ${plan.borgothPlan.blueprints[0].members.map(m => esc(m.name)).join(" • ")}
            </div>
          ` : ""}
        </div>
      ` : ""}
    `;
  } else if (hudSubTab === "sr") {
    subBody = `
      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:6px;">
          <strong style="font-size:12px;">Normal SR (${dt.normCleared}/12) • ${dt.normReadyNow} Ready Now</strong>
          <span class="badge gold">${dt.normFragsThisCycle}/36 frags</span>
        </div>
        ${dt.normalRooms.map(r => `
          <label class="hud-task ${r.cleared ? "done" : ""}" style="cursor:pointer;padding:5px 7px;">
            <input type="checkbox" data-sr-toggle="normal" data-sr-id="${r.id}" ${r.cleared ? "checked" : ""} />
            <div style="flex:1;min-width:0;">
              <div class="flex-between">
                <span><strong>SR ${r.room}</strong> <span class="muted-text">(F${r.unlockFloor})</span></span>
                ${r.eligibility?.supported ? `<span class="badge ${r.eligibility.badgeClass}" style="font-size:9px;padding:1px 5px;">${esc(r.eligibility.badgeText)}</span>` : ""}
              </div>
              <div class="muted-text" style="font-size:10px;">${esc(r.condition)}</div>
            </div>
          </label>
        `).join("")}
      </div>
      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:6px;">
          <strong style="font-size:12px;">Hard SR Unlocked (${dt.hardCleared}/${dt.hardUnlocked})</strong>
          <span class="badge void">F${dt.hardFloor}/120</span>
        </div>
        ${dt.hardRooms.filter(r => r.unlocked).map(r => `
          <label class="hud-task ${r.cleared ? "done" : ""}" style="cursor:pointer;padding:5px 7px;">
            <input type="checkbox" data-sr-toggle="hard" data-sr-id="${r.id}" ${r.cleared ? "checked" : ""} />
            <div style="flex:1;min-width:0;">
              <div class="flex-between">
                <span><strong>SR ${r.room}</strong> <span class="muted-text">(F${r.unlockFloor})</span></span>
                ${r.eligibility?.supported ? `<span class="badge ${r.eligibility.badgeClass}" style="font-size:9px;padding:1px 5px;">${esc(r.eligibility.badgeText)}</span>` : ""}
              </div>
              <div class="muted-text" style="font-size:10px;">${esc(r.condition)}</div>
            </div>
          </label>
        `).join("")}
      </div>
    `;
  } else if (hudSubTab === "gear") {
    const cl = store.db.settings?.active_gear_checklist || null;
    const liveChamp = cl ? [...(store.db.roster_champions || []), ...(store.db.build_candidates || [])].find(c => Number(c.champ_id || 0) === Number(cl.heroId || 0)) : null;
    const eqSet = new Set((liveChamp?.equipped_artifact_ids || []).map(Number));
    const items = (cl?.pieces || []).map(p => ({ ...p, verified: eqSet.has(Number(p.id)) }));
    const verCnt = items.filter(x => x.verified).length;
    const remaining = items.filter(x => !x.verified);
    subBody = !cl ? `
      <div class="hud-card">
        <strong style="font-size:12px;">Live Fitting Room Checkoff</strong>
        <div class="muted-text" style="font-size:11px;margin-top:5px;">
          Run the <strong>Gear</strong> optimizer in the main window and click <strong>Pin to Live Checkoff</strong> on any champion to get an instant slot-by-slot Fitting Room checklist right here beside Raid!
        </div>
      </div>
    ` : `
      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:5px;">
          <strong style="font-size:12px;">${esc(cl.heroName)} (${verCnt}/${items.length} ✓)</strong>
          <div class="flex-row" style="gap:4px;">
            <button class="btn btn-xs ${gearWatchState.enabled ? "btn-primary" : ""}" id="btn-gear-watch-toggle">${gearWatchState.enabled ? "Live 3s: ON" : "Watch 3s"}</button>
            <button class="btn btn-xs" id="btn-gear-checklist-clear" title="Clear checklist">×</button>
          </div>
        </div>
        ${remaining.length > 0 && desktopState.desktop_app ? `
          <div class="flex-row" style="gap:5px;margin-bottom:6px;">
            <button class="btn btn-xs btn-primary" data-smart-equip="checklist:0" ${smartEquipState.status?.running ? "disabled" : ""} style="flex:1;" title="Open ${esc(cl.heroName)}'s Artifacts screen in Raid first, then click for hands-off Smart Filter Equip (ESC = Instant Stop)">⚡ Smart Equip in Raid</button>
            ${smartEquipState.status?.running ? `<button class="btn btn-xs" id="btn-smart-equip-abort" style="background:var(--status-fail);color:#fff;">🛑 STOP</button>` : ""}
          </div>
        ` : ""}
        ${smartEquipState.status && smartEquipState.status.phase && smartEquipState.status.phase !== "idle" ? `
          <div class="muted-text mono" style="font-size:10px;margin-bottom:5px;color:${smartEquipState.status.running ? "var(--accent-gold)" : smartEquipState.status.phase === "completed" ? "var(--status-pass)" : "var(--status-fail)"};">
            ${esc(smartEquipState.status.message)}
          </div>
        ` : ""}
        <div class="progress-track" style="margin-bottom:7px;">
          <div class="progress-fill ${verCnt === items.length ? "pass" : "gold"}" style="width:${items.length ? Math.round((verCnt / items.length) * 100) : 0}%"></div>
        </div>
        ${verCnt === items.length ? `
          <div class="alert pass" style="padding:7px;margin-bottom:6px;">
            <div class="alert-title" style="font-size:11.5px;">All ${items.length}/${items.length} Pieces Verified!</div>
            <div class="alert-body" style="font-size:10.5px;">Hit <strong>Equip</strong> in Raid's Fitting Room and save as a <strong>Global Gear Preset</strong> so you can re-equip in 1 click forever!</div>
          </div>
        ` : `
          <div style="display:grid;gap:5px;">
            ${remaining.map(p => `
              <div style="padding:6px 7px;background:var(--bg-root);border:1px solid var(--accent-gold);border-radius:5px;font-size:11px;">
                <div class="flex-between">
                  <strong>${esc(p.slotLabel)} • ${esc(p.setName)}</strong>
                  <span class="mono" style="font-size:10px;">${p.rank}★ +${p.lvl}</span>
                </div>
                <div style="font-size:10.5px;color:var(--accent-gold);margin-top:2px;">${esc(p.primaryLabel)} • ${esc(p.locatorText)}</div>
              </div>
            `).join("")}
          </div>
        `}
        ${verCnt > 0 && remaining.length > 0 ? `
          <details style="margin-top:6px;">
            <summary class="muted-text" style="cursor:pointer;font-size:10.5px;">Verified Equipped (${verCnt})</summary>
            <div style="margin-top:4px;display:grid;gap:3px;">
              ${items.filter(x => x.verified).map(p => `<div class="muted-text" style="font-size:10.5px;text-decoration:line-through;">✓ ${esc(p.slotLabel)}: ${esc(p.setName)} (${esc(p.primaryLabel)})</div>`).join("")}
            </div>
          </details>
        ` : ""}
      </div>
    `;
  } else {
    const dq = store.db.live_quests?.groups?.find(g => g.group === "daily");
    const aq = store.db.live_quests?.groups?.find(g => g.group === "advanced");
    const wq = store.db.live_quests?.groups?.find(g => g.group === "weekly");
    const mq = store.db.live_quests?.groups?.find(g => g.group === "monthly");
    subBody = `
      <div class="hud-card">
        <div class="flex-between" style="margin-bottom:6px;">
          <strong style="font-size:12px;">Direct Raid Live Sync</strong>
          <span class="badge ${mcpStatus.direct_raid_configured ? "pass" : "muted"}">
            ${mcpStatus.direct_raid_configured ? "Direct Raid Live (60s)" : "Standby"}
          </span>
        </div>
        <div class="muted-text" style="font-size:11px;margin-bottom:8px;">
          Reads Energy, Silver, Gems, Shards, Potions, Brews, Chickens, Tomes, Keys, Quests, Roster &amp; Relics directly from Raid (read-only) every 60s.
          ${mcpStatus.lastLiveUtc ? `<br/>Last live sync: <strong class="mono">${mcpStatus.lastLiveUtc.slice(11, 19)} UTC</strong>` : ""}
        </div>
        <div class="flex-row">
          <button class="btn btn-sm btn-primary" id="btn-hud-mcp-all">Sync Raid Now</button>
        </div>
      </div>

      ${(dq || aq || wq || mq) ? `
        <div class="hud-card">
          <strong style="font-size:12px;">Live Quests (${esc(store.db.live_quests?.source || "Live Raid")})</strong>
          <div style="margin-top:6px;font-size:11px;display:grid;gap:4px;">
            ${dq ? `<div class="flex-between"><span>Daily Quests</span><strong class="mono">${dq.completed}/${dq.total} ${dq.readyToClaim > 0 ? `(${dq.readyToClaim} CLAIM!)` : ""}</strong></div>` : ""}
            ${aq ? `<div class="flex-between"><span>Advanced Quests</span><strong class="mono">${aq.completed}/${aq.total} ${aq.readyToClaim > 0 ? `(${aq.readyToClaim} CLAIM!)` : ""}</strong></div>` : ""}
            ${wq ? `<div class="flex-between"><span>Weekly Quests</span><strong class="mono">${wq.completed}/${wq.total}</strong></div>` : ""}
            ${mq ? `<div class="flex-between"><span>Monthly Quests</span><strong class="mono">${mq.completed}/${mq.total}</strong></div>` : ""}
          </div>
        </div>
      ` : ""}

      <div class="hud-card">
        <strong style="font-size:12px;">Fusion Readiness Snapshot</strong>
        <div style="margin-top:6px;font-size:11px;display:grid;gap:4px;">
          <div class="flex-between"><span>Summon Rush</span><strong class="mono">${plan.readiness.srPoints.toLocaleString()} / 3,500</strong></div>
          <div class="flex-between"><span>Sacreds / Voids / Anc</span><strong class="mono">${acc.shards_sacred} / ${acc.shards_void} / ${acc.shards_ancient}</strong></div>
          <div class="flex-between"><span>Silver</span><strong class="mono">${acc.silver_m}M / 25M</strong></div>
          <div class="flex-between"><span>Gems</span><strong class="mono">${acc.gems.toLocaleString()} / 1,500</strong></div>
        </div>
      </div>
    `;
  }

  return `
    <div class="hud-header">
      <div class="flex-row" style="gap:6px;">
        <span class="sync-dot ${mcpStatus.direct_raid_configured || autoSyncState.watchedCount > 0 ? "" : "idle"}" title="Direct Raid Live Sync Active"></span>
        <strong class="mono" id="hud-utc-clock" style="font-size:12px;color:var(--accent-gold);">${plan.utc.nowUtcIso.slice(11, 19)} UTC</strong>
      </div>
      <div class="flex-row" style="gap:4px;">
        ${desktopState.desktop_app ? `<button class="btn btn-xs ${desktopState.hud_docked_to_raid ? "btn-primary" : ""}" id="btn-hud-dock-raid" title="Auto-size &amp; snap Raid cleanly beside the Pop-Out Rail (resizing Rail resizes Raid too!)">${desktopState.hud_docked_to_raid ? "Docked ✓" : "Dock w/ Raid"}</button>` : ""}
        ${desktopState.desktop_app ? `<button class="btn btn-xs ${desktopState.hud_topmost ? "btn-primary" : ""}" id="btn-hud-pin-top" title="Toggle Always on Top for the Pop-Out Rail window">${desktopState.hud_topmost ? "Pinned ✓" : "Pin"}</button>` : ""}
        <button class="btn btn-xs" id="btn-hud-mcp-quick" ${mcpStatus.syncing ? "disabled" : ""} title="Trigger full live Raid sync">${mcpStatus.syncing ? "Syncing..." : "Sync"}</button>
        <button class="btn btn-xs" id="btn-hud-weekend" title="Toggle 20m Weekend / 90m Standard">${plan.availMinutes <= 25 ? "90m" : "20m"}</button>
      </div>
    </div>

    <div class="hud-hero ${plan.nextBestAction.urgency}">
      <div class="kpi-label" style="font-size:10px;">DO THIS RIGHT NOW • ${esc(plan.utc.dayName)}</div>
      <div style="font-weight:800;font-size:13px;margin:2px 0;">${esc(plan.nextBestAction.label)}</div>
      <div class="muted-text" style="font-size:11px;color:var(--text-secondary);">${esc(plan.nextBestAction.detail)}</div>
    </div>

    <div class="hud-card">
      <div class="flex-between">
        <span style="font-size:11px;font-weight:700;color:var(--text-secondary);">AUTO-REGEN ENERGY (20/hr)</span>
        <strong class="mono" style="font-size:13px;color:${en.isOvercapped ? "var(--status-fail)" : "var(--status-pass)"};">${en.curr} / ${en.cap} E</strong>
      </div>
      <div class="progress-track" style="margin:5px 0;">
        <div class="progress-fill ${en.isOvercapped ? "fail" : enPct > 85 ? "warn" : "pass"}" style="width:${enPct}%"></div>
      </div>
      <div class="flex-between muted-text" style="font-size:10px;">
        <span>${en.gainedSinceSnapshot > 0 ? `+${en.gainedSinceSnapshot} E auto-regened` : "Live estimate"}</span>
        <span>${en.isOvercapped ? "OVERCAPPED — DRAIN NOW!" : `Caps in ${en.timeToCapText}`}</span>
      </div>
      ${en.runPlan ? `
        <div style="margin-top:6px;padding:5px 7px;border-radius:5px;background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.3);font-size:11px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="color:var(--status-pass);">${esc(en.runPlan.shortHudText)}</strong>
          <button class="btn btn-xs" data-toggle-cap-alert title="Alert when energy nears cap (${en.nearCapThreshold}/${en.cap})">${capAlertEnabled ? "🔔 On" : "🔕 Off"}</button>
        </div>
      ` : ""}
      <div class="hud-quick-btns">
        <button class="btn btn-xs" data-energy-delta="-14">-14 Mino</button>
        <button class="btn btn-xs" data-energy-delta="-16">-16 S20</button>
        <button class="btn btn-xs" data-energy-delta="-32">-32 Super</button>
        <button class="btn btn-xs" data-energy-set="0">Set 0</button>
        <button class="btn btn-xs" data-energy-delta="130">+130</button>
      </div>
    </div>

    <div class="hud-subnav">
      <button class="hud-subtab ${hudSubTab === "queue" ? "active" : ""}" data-hud-sub="queue">Queue (${openTasks.length})</button>
      <button class="hud-subtab ${hudSubTab === "keys" ? "active" : ""}" data-hud-sub="keys">Keys</button>
      <button class="hud-subtab ${hudSubTab === "gear" ? "active" : ""}" data-hud-sub="gear">Gear${store.db.settings?.active_gear_checklist ? " •" : ""}</button>
      <button class="hud-subtab ${hudSubTab === "sr" ? "active" : ""}" data-hud-sub="sr">SR (${dt.normCleared}/12)</button>
      <button class="hud-subtab ${hudSubTab === "sync" ? "active" : ""}" data-hud-sub="sync">Sync</button>
    </div>

    ${subBody}
  `;
}

// =========================================================================
// VIEW 1: COMMAND CENTER (TODAY'S PLAN)
// =========================================================================
function renderDashboard(plan) {
  const stage = plan.accountStage || { id: "mid", label: "Mid-Game", badgeClass: "gold", isStarter: false, level: 60, sixStars: 0, milestones: [] };
  const modeClass =
    plan.operatingMode === "FUSION_EXECUTION" || plan.operatingMode === "STARTER_CAMPAIGN" ? "pass" :
    plan.operatingMode === "WEEKEND_TRIAGE" ? "void" :
    plan.operatingMode === "REBUILD_HOARD_LOCK" ? "warn" : "info";

  // Keep above-the-fold calm: show at most 1 urgent (fail/warn) alert directly; tuck everything else in a drawer!
  const sevRank = { fail: 0, warn: 1, pass: 2, info: 3 };
  const sortedAlerts = [...plan.criticalAlerts].sort((a, b) => (sevRank[a.severity] ?? 3) - (sevRank[b.severity] ?? 3));
  const urgentOnly = sortedAlerts.filter(a => a.severity === "fail" || a.severity === "warn");
  const topAlerts = urgentOnly.slice(0, 1);
  const topAlertSet = new Set(topAlerts);
  const extraAlerts = sortedAlerts.filter(a => !topAlertSet.has(a));
  const alertsHtml = (topAlerts.length > 0 ? `
    <div class="alerts-stack" style="margin-bottom:10px;">
      ${topAlerts.map(a => `
        <div class="alert ${a.severity}">
          <div class="alert-title">${esc(a.title)}</div>
          <div class="alert-body">${esc(a.detail)}</div>
        </div>
      `).join("")}
    </div>` : "") + (extraAlerts.length > 0 ? `
    <details class="clean-drawer" style="margin-bottom:10px;">
      <summary><span>Additional Advisories &amp; Guardrails</span><span class="badge muted">${extraAlerts.length} more</span></summary>
      <div class="alerts-stack" style="margin-bottom:0;">
        ${extraAlerts.map(a => `
          <div class="alert ${a.severity}">
            <div class="alert-title">${esc(a.title)}</div>
            <div class="alert-body">${esc(a.detail)}</div>
          </div>
        `).join("")}
      </div>
    </details>` : "");

  const hasConfiguredEvents = (Array.isArray(store.db.calendar_events) && store.db.calendar_events.length > 0) || (Array.isArray(store.db.live_global_events) && store.db.live_global_events.length > 0);
  const overlapHtml = plan.overlaps.recommendations.length > 0
    ? plan.overlaps.recommendations.map(r => `
        <div class="alert ${r.severity}" style="margin-bottom:8px;">
          <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
            <div class="alert-title">${esc(r.title)}</div>
            ${r.canToggleCvcMin ? (plan.overlaps.autoCvcMinReached
              ? `<span class="badge pass" style="font-size:10px;">AUTO VERIFIED ✓</span>`
              : `<button class="btn btn-xs ${plan.overlaps.cvcMinReached ? "" : "btn-primary"}" data-toggle-cvc-min>
                  ${plan.overlaps.cvcMinReached ? "Undo Clan Min" : "Mark Clan Min Reached ✓"}
                </button>`
            ) : ""}
          </div>
          <div class="alert-body">${esc(r.detail)}</div>
        </div>
      `).join("")
    : (hasConfiguredEvents
        ? `<div class="muted-text">Nothing needed — no active double-dip overlaps in the next 48h ✓ (follow Energy Waterfall).</div>`
        : `<div class="muted-text">Not configured — add events in <strong>Events</strong> tab or sync live Raid to track Double-Dip overlaps.</div>`);

  const completedCount = plan.selectedTasks.filter(t => t.completed).length;
  const orderedTasks = [
    ...plan.selectedTasks.filter(t => !t.completed && !t.waiting && !t.optional),
    ...plan.selectedTasks.filter(t => !t.completed && (t.waiting || t.optional)),
    ...plan.selectedTasks.filter(t => t.completed)
  ];
  const topThreeTasks = orderedTasks.slice(0, 3);
  const extraTasks = orderedTasks.slice(3);
  const topActiveWf = plan.energy.waterfall.find(w => w.activeToday);
  const nba = plan.nextBestAction;
  const mainSyncIso = store.db.account_snapshot?.snapshot_utc || store.db.meta?.last_updated_utc || null;

  const renderTaskRow = (t) => `
    <div class="task-item ${t.completed ? "done" : ""}">
      <input type="checkbox" data-toggle-task="${esc(t.id)}" ${t.completed ? "checked" : ""} />
      <div class="task-body">
        <div class="task-title">${esc(t.title)}</div>
        <div class="task-meta">
          <span class="badge ${t.badgeClass || (t.tier === "A_CORE" ? "info" : "muted")}">
            ${esc(t.badgeText || (t.tier === "A_CORE" ? "CORE DAILY" : t.tier === "B_WEEKEND" ? "HIGH VALUE" : "OPTIONAL"))}
          </span>
          <span class="badge muted mono">${t.estMinutes}m</span>
          <span class="muted-text">${esc(t.resetLabel)}</span>
          ${t.id === "task-dt-gold-keys" ? `
            <button class="btn btn-xs ${plan.doomTower?.ceilingActive ? "" : "btn-sm"}" data-toggle-dt-ceiling style="padding:2px 7px;font-size:10.5px;">
              ${plan.doomTower?.ceilingActive ? "Resume DT Climbing" : "At Ceiling Until Reset"}
            </button>
          ` : ""}
        </div>
        <div class="task-reason">${esc(t.reason)}</div>
      </div>
    </div>
  `;

  const isColdStart = Boolean(store.db.meta?.is_seed_data || showOnboardingWizard);
  const clanDowns = store.db.account_snapshot?.clan_downs || { unm: false, nm: false, brutal: false };
  const onboardingHtml = isColdStart ? `
    <div class="card" style="border-color:var(--accent-gold);margin-bottom:14px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Quick Account Setup Wizard (Universal Cold-Start)</h2>
          <p class="card-subtitle">Configure your account in 30 seconds — zero assumed queues, adapts to any roster from Day 1 to Endgame</p>
        </div>
        <button class="btn btn-xs" id="btn-dismiss-onboarding">Dismiss</button>
      </div>
      <div class="grid-3" style="gap:10px;margin-bottom:10px;">
        <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:12.5px;">
          <strong>1. Sync or Import Roster</strong>
          <div class="muted-text" style="margin:4px 0 8px;">With Raid open, click Live Sync — or import a HellHades CSV / backup JSON.</div>
          <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" id="btn-onboard-sync">Sync Live Raid</button>
            <button class="btn btn-sm" data-goto-tab="sync">Import CSV/JSON</button>
          </div>
        </div>
        <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:12.5px;">
          <strong>2. Clan Daily Kills (2× Chests)</strong>
          <div class="muted-text" style="margin:4px 0 6px;">Does your clan kill these bosses daily?</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <label><input type="checkbox" id="chk-clan-unm" ${clanDowns.unm ? "checked" : ""} /> UNM</label>
            <label><input type="checkbox" id="chk-clan-nm" ${clanDowns.nm ? "checked" : ""} /> NM</label>
            <label><input type="checkbox" id="chk-clan-brutal" ${clanDowns.brutal ? "checked" : ""} /> Brutal</label>
          </div>
        </div>
        <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:12.5px;">
          <strong>3. Daily Playtime &amp; Auto-Roadmap</strong>
          <div class="muted-text" style="margin:4px 0 8px;">Set your normal budget and auto-fill build &amp; book queues from your live box.</div>
          <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
            <select id="sel-onboard-minutes" style="font-size:12px;padding:3px 6px;">
              <option value="20" ${plan.availMinutes <= 25 ? "selected" : ""}>20m (Triage)</option>
              <option value="60" ${plan.availMinutes > 25 && plan.availMinutes <= 70 ? "selected" : ""}>60m (Standard)</option>
              <option value="90" ${plan.availMinutes > 70 ? "selected" : ""}>90m+ (Full)</option>
            </select>
            <button class="btn btn-sm btn-primary" id="btn-onboard-save">Save &amp; Auto-Fill</button>
          </div>
        </div>
      </div>
    </div>
  ` : "";

  return `
    ${onboardingHtml}
    <div class="focus-hero urgency-${esc(nba.urgency || "gold")}" style="padding:14px 18px;margin-bottom:12px;">
      <div>
        <div class="focus-hero-eyebrow">Do Now • ${esc(stage.label)} (Lvl ${stage.level} • ${stage.sixStars}× 6★)</div>
        <h2 class="focus-hero-title">${esc(nba.label)}</h2>
        <p class="focus-hero-detail">${esc(nba.detail)}</p>
      </div>
      <div class="flex-row" style="gap:8px;flex-wrap:wrap;align-items:center;">
        <span class="badge ${modeClass}">${esc(plan.modeLabel)}</span>
        <select id="sel-account-stage" style="font-size:11.5px;padding:3px 7px;" title="Account progression stage">
          <option value="auto" ${(stage.override || "auto") === "auto" ? "selected" : ""}>Stage: Auto (${esc(stage.detectedId || stage.id)})</option>
          <option value="starter" ${stage.override === "starter" ? "selected" : ""}>Day-1 Starter</option>
          <option value="early" ${stage.override === "early" ? "selected" : ""}>Early Climb</option>
          <option value="mid" ${stage.override === "mid" ? "selected" : ""}>Mid-Game</option>
          <option value="endgame" ${stage.override === "endgame" ? "selected" : ""}>Late / Endgame</option>
        </select>
      </div>
    </div>

    ${alertsHtml}

    <div class="grid-3" style="gap:10px;margin-bottom:12px;">
      <div class="kpi-card" style="padding:10px 13px;">
        <div class="flex-between">
          <div class="kpi-label">Live Energy (20 E/hr)</div>
          <div class="flex-row" style="gap:4px;">
            <button class="btn btn-xs" data-toggle-cap-alert title="Chime + alert when Energy reaches ${plan.energy.nearCapThreshold}/${plan.energy.cap}">${capAlertEnabled ? "🔔 Cap: ON" : "🔕 Cap: OFF"}</button>
            <button class="btn btn-xs" id="btn-test-cap-ping" title="Test the near-cap chime">Test</button>
          </div>
        </div>
        <div class="kpi-value num" style="font-size:20px;color:${plan.energy.isOvercapped ? "var(--status-fail)" : plan.energy.isNearCap ? "var(--status-warn)" : "var(--status-pass)"}">
          ${plan.energy.curr} / ${plan.energy.cap} E
        </div>
        <div class="kpi-foot">
          ${plan.energy.isOvercapped
            ? `OVERCAPPED! Losing 20 E/hr (~${plan.energy.overcapLossGemsPerDay} Gems/day)`
            : `Caps in ${plan.energy.timeToCapText}`}
        </div>
        <div class="hud-quick-btns" style="margin-top:5px;">
          <button class="btn btn-xs" data-energy-delta="-8">-8</button>
          <button class="btn btn-xs" data-energy-delta="-14">-14</button>
          <button class="btn btn-xs" data-energy-delta="-16">-16</button>
          <button class="btn btn-xs" data-energy-set="0">0</button>
          <button class="btn btn-xs" data-energy-delta="${plan.energy.cap || 130}">+${plan.energy.cap || 130}</button>
        </div>
      </div>

      ${stage.isStarter ? `
      <div class="kpi-card" style="padding:10px 13px;">
        <div class="kpi-label">Starter Mastery &amp; 6★ Goal</div>
        <div class="kpi-value num" style="font-size:20px;color:${(store.db.account_snapshot.gems || 0) >= 800 ? "var(--status-pass)" : "var(--accent-gold)"}">
          ${(store.db.account_snapshot.gems || 0).toLocaleString()} / 800 Gems
        </div>
        <div class="kpi-foot">
          ${(store.db.account_snapshot.gems || 0) >= 800 ? "Ready for Starter Masteries!" : "Save first 800 Gems for Starter Masteries"} • 6★: <strong>${stage.sixStars}</strong>
        </div>
      </div>
      ` : `
      <div class="kpi-card" style="padding:10px 13px;">
        <div class="flex-between">
          <div class="kpi-label">Fusion Readiness Gate</div>
          <span class="badge ${plan.readiness.verdictClass}" style="font-size:10px;">${esc(plan.readiness.verdict)}</span>
        </div>
        <div class="kpi-foot" style="margin-top:7px;font-size:12.5px;color:var(--text-primary);">
          SR <strong class="mono" style="color:${plan.readiness.srPoints >= 3500 ? "var(--status-pass)" : "var(--status-warn)"};">${plan.readiness.srPoints.toLocaleString()}</strong>/3,500 •
          Silver <strong class="mono" style="color:${(store.db.account_snapshot.silver_m || 0) >= 25 ? "var(--status-pass)" : "var(--status-fail)"};">${store.db.account_snapshot.silver_m}M</strong>/25M •
          Gems <strong class="mono" style="color:${(store.db.account_snapshot.gems || 0) >= 1500 ? "var(--status-pass)" : "var(--status-warn)"};">${store.db.account_snapshot.gems.toLocaleString()}</strong>/1,500
        </div>
        <div class="kpi-foot" style="margin-top:3px;">${esc(plan.modeDescription)}</div>
      </div>
      `}

      <div class="kpi-card" style="padding:10px 13px;">
        <div class="flex-between">
          <div class="kpi-label">Today's UTC (${esc(plan.utc.dayName)})</div>
          ${formatSyncBadge(mainSyncIso)}
        </div>
        <div class="kpi-value" style="font-size:16px;margin-top:4px;color:${plan.utc.isSundayVoid ? "var(--accent-void)" : "var(--accent-gold)"}">
          ${esc(plan.utc.todayAffinity.keepOpen)}
        </div>
        <div class="kpi-foot">${stage.isStarter ? "Farm only potions your Starter needs" : esc(plan.utc.todayAffinity.itNote)}</div>
      </div>
    </div>

    <div class="grid-main section-gap">
      <div>
        ${plan.bastionSweep?.needsAction ? `
        <div class="card" style="margin-bottom:12px;border-color:rgba(254,92,0,0.45);">
          <div class="card-header">
            <div>
              <h2 class="card-title">Bastion Sweep &amp; Energy Cap Countdown (${plan.bastionSweep.capsBeforeEnergy?.length || 0} Before Cap • ${plan.bastionSweep.count} Action${plan.bastionSweep.count === 1 ? "" : "s"})</h2>
              <p class="card-subtitle">Tracks which Bastion resources cap or trigger <strong>before Energy caps (${esc(plan.bastionSweep.energyCapText)})</strong> — hidden when nothing needs attention</p>
            </div>
            <button class="btn btn-xs" data-goto-tab="bank">Open Bank &amp; Shops →</button>
          </div>

          ${(plan.bastionSweep.capTimeline || []).length > 0 ? `
            <div style="padding:8px 10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);margin-bottom:${plan.bastionSweep.items.length > 0 ? "10px" : "0"};">
              <div class="flex-between" style="margin-bottom:6px;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:12px;">Timer vs. Energy Cap (${esc(plan.bastionSweep.energyCapText)})</strong>
                <span class="badge ${plan.bastionSweep.capsBeforeEnergy.length > 0 ? "warn" : "pass"}" style="font-size:10px;">
                  ${plan.bastionSweep.capsBeforeEnergy.length > 0 ? `${plan.bastionSweep.capsBeforeEnergy.length} HIT BEFORE ENERGY CAPS` : "NOTHING CAPS BEFORE ENERGY ✓"}
                </span>
              </div>
              <div style="display:grid;gap:4px;font-size:12px;">
                ${plan.bastionSweep.capTimeline.slice(0, 6).map(row => `
                  <div class="flex-between" style="gap:8px;padding:4px 7px;border-radius:5px;background:${row.beforeEnergyCap ? "rgba(254,92,0,0.10)" : "transparent"};border:1px solid ${row.beforeEnergyCap ? "rgba(254,92,0,0.35)" : "var(--border)"};">
                    <span>${esc(row.icon)} <strong>${esc(row.label)}</strong></span>
                    <span class="flex-row" style="gap:6px;flex-shrink:0;">
                      <span class="mono" style="color:${row.beforeEnergyCap ? "var(--accent-gold)" : "var(--text-secondary)"};">${esc(row.timeText)}</span>
                      <span class="badge ${row.minsUntilCap === 0 ? "fail" : row.beforeEnergyCap ? "warn" : "muted"}" style="font-size:9.5px;">${row.minsUntilCap === 0 ? "NOW" : row.beforeEnergyCap ? "BEFORE ENERGY" : "AFTER ENERGY"}</span>
                    </span>
                  </div>
                `).join("")}
              </div>
              ${(plan.bastionSweep.energyCapBundle || []).length > 1 ? `
                <div style="margin-top:8px;padding-top:7px;border-top:1px solid var(--border);font-size:11.5px;">
                  <strong style="color:var(--accent-gold);">When Draining Against Energy Cap, Bundle These Actions:</strong>
                  <ul style="margin:4px 0 0 16px;padding:0;line-height:1.45;">
                    ${plan.bastionSweep.energyCapBundle.map(step => `<li>${esc(step)}</li>`).join("")}
                  </ul>
                </div>
              ` : ""}
            </div>
          ` : ""}

          ${plan.bastionSweep.items.length > 0 ? `
          <div style="display:grid;gap:7px;">
            ${plan.bastionSweep.items.map(b => `
              <div class="alert ${b.severity}" style="margin:0;padding:8px 11px;">
                <div class="alert-title">${esc(b.icon)} ${esc(b.label)}</div>
                <div class="alert-body">${esc(b.action)}</div>
              </div>
            `).join("")}
          </div>
          ` : ""}
        </div>
        ` : ""}

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Do Now — Top 3 Priorities (${completedCount}/${plan.selectedTasks.length} Done • ${plan.usedMinutes}m / ${plan.availMinutes}m)</h2>
              <p class="card-subtitle">Only expiring/blocking items wear PRIORITY badges • Completed tasks shuffle to the bottom</p>
            </div>
            <div class="flex-row" style="gap:6px;">
              ${formatSyncBadge(mainSyncIso)}
              <button class="btn btn-sm" data-preset-min="20">20m</button>
              <button class="btn btn-sm" data-preset-min="90">90m</button>
            </div>
          </div>

          ${topThreeTasks.map(renderTaskRow).join("")}

          ${extraTasks.length > 0 ? `
            <details class="clean-drawer" style="margin-top:10px;margin-bottom:0;">
              <summary><span>More Daily Tasks in Today's Budget</span><span class="badge info">+${extraTasks.length} more</span></summary>
              <div style="margin-top:6px;">
                ${extraTasks.map(renderTaskRow).join("")}
              </div>
            </details>
          ` : ""}

          ${plan.deferredTasks.length > 0 ? `
            <details class="clean-drawer" style="margin-top:10px;margin-bottom:0;">
              <summary><span>Safe to Skip Guilt-Free Today (Outside ${plan.availMinutes}m Budget)</span><span class="badge void">${plan.deferredTasks.length} deferred</span></summary>
              ${plan.deferredTasks.map(t => `
                <div class="task-item" style="opacity:0.78;background:var(--bg-root);">
                  <div class="task-body">
                    <div class="flex-between">
                      <span style="font-weight:600;font-size:13px;">${esc(t.title)}</span>
                      <span class="muted-text mono">${t.estMinutes}m</span>
                    </div>
                    <div class="muted-text">${esc(t.reason)}</div>
                  </div>
                </div>
              `).join("")}
            </details>
          ` : ""}
        </div>

        ${(() => {
          const cb = plan.liveDynamics?.clanBoss;
          if (!cb || !cb.synced) return "";
          const dlToShow = (cb.demonLord || []).filter(b => b.damage > 0 || b.best_1key_m >= 5 || b.difficulty_id >= 4).slice(0, 4);
          const hyToShow = (cb.hydra || []).filter(b => b.damage > 0 || b.best_1key_m > 0);
          const chToShow = (cb.chimera || []).filter(b => b.damage > 0 || b.best_1key_m > 0);
          const hdrBadgeCls = cb.unclaimedDlChests > 0 ? "gold" : (cb.bothTopLocked ? "pass" : cb.needsExtraCbKey ? "fail" : "info");
          const hdrBadgeTxt = cb.unclaimedDlChests > 0
            ? `${cb.unclaimedDlChests} UNCLAIMED CHEST${cb.unclaimedDlChests > 1 ? "S" : ""}`
            : (cb.bothTopLocked ? "UNM & NM LOCKED ✓" : cb.needsExtraCbKey ? "KEY RESCUE NEEDED" : "LIVE • CLAN BOSSES");
          const autoOpenCb = Boolean(cb.unclaimedDlChests > 0 || cb.needsExtraCbKey);
          return `
            <details class="clean-drawer section-gap" ${autoOpenCb ? "open" : ""} style="margin-bottom:0;">
              <summary>
                <span>Live Clan Boss Chests${cb.clanName ? ` — ${esc(cb.clanName)}` : ""}</span>
                <span class="flex-row" style="gap:6px;">
                  ${formatSyncBadge(store.db.live_clan_progress?.synced_utc)}
                  <span class="badge ${hdrBadgeCls}">${esc(hdrBadgeTxt)}</span>
                </span>
              </summary>
              <div class="muted-text" style="font-size:12px;margin-bottom:10px;">${esc(cb.dlSummary || "Live Demon Lord, Hydra & Chimera chest progress")}</div>

              ${dlToShow.length > 0 ? `
                <div style="display:grid;gap:8px;margin-bottom:${(hyToShow.length || chToShow.length) ? "12px" : "0"};">
                  ${dlToShow.map(b => {
                    const pct = b.top_threshold_m > 0 ? Math.min(100, Math.round((b.damage_m / b.top_threshold_m) * 100)) : 0;
                    const cls = b.top_chest_unlocked ? "pass" : (b.damage > 0 ? "gold" : "muted");
                    const affCls = b.affinity === "Void" ? "void" : b.affinity === "Spirit" ? "pass" : b.affinity === "Force" ? "fail" : "info";
                    return `
                      <div style="padding:9px 11px;background:var(--bg-root);border:1px solid ${b.top_chest_unlocked ? "rgba(52,211,153,0.45)" : b.damage > 0 ? "rgba(245,185,66,0.45)" : "var(--border)"};border-radius:var(--radius-sm);">
                        <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
                          <div class="flex-row" style="gap:6px;">
                            <strong style="font-size:13px;">Demon Lord • ${esc(b.difficulty)}</strong>
                            <span class="badge ${affCls}" style="font-size:10px;">${esc(b.affinity)}</span>
                            ${b.boss_downed ? `<span class="badge pass" style="font-size:10px;">2× DOWNED</span>` : ""}
                          </div>
                          <div class="flex-row" style="gap:6px;">
                            <span class="mono" style="font-size:12px;"><strong>${b.damage_m}M</strong> / ${b.top_threshold_m}M</span>
                            <span class="badge ${cls}" style="font-size:10px;">
                              ${b.top_chest_unlocked ? `${esc(b.chest_unlocked)} ✓` : b.damage > 0 ? `${esc(b.chest_unlocked)} (${b.damage_to_top_m}M to Top)` : "0 Keys Today"}
                            </span>
                          </div>
                        </div>
                        <div class="progress-track" style="margin:6px 0 4px;">
                          <div class="progress-fill ${cls === "muted" ? "info" : cls}" style="width:${pct}%"></div>
                        </div>
                        <div class="flex-between muted-text" style="font-size:11px;">
                          <span>Keys spent today: <strong class="mono">${b.keys_spent}</strong></span>
                          <span>${b.best_1key_m > 0 ? `1-Key PB: <strong class="mono">${b.best_1key_m}M</strong>` : ""}</span>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>
              ` : ""}

              ${(hyToShow.length > 0 || chToShow.length > 0) ? `
                <div class="grid-2" style="gap:8px;">
                  ${hyToShow.length > 0 ? `
                    <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                      <div class="flex-between" style="margin-bottom:5px;">
                        <strong style="font-size:12px;">Hydra (This Week)</strong>
                        <span class="badge ${cb.hydraTopChests > 0 ? "pass" : "muted"} mono" style="font-size:10px;">${store.db.account_snapshot?.hydra_keys_remaining ?? 0} keys left</span>
                      </div>
                      ${hyToShow.map(h => `
                        <div class="flex-between" style="font-size:11.5px;padding:2px 0;">
                          <span>${esc(h.difficulty)}${h.boss_downed ? " (2×)" : ""}</span>
                          <span class="mono" style="color:${h.top_chest_unlocked ? "var(--status-pass)" : "var(--text-secondary)"};">
                            ${h.damage_m}M / ${h.top_threshold_m}M ${h.top_chest_unlocked ? "✓" : ""}
                          </span>
                        </div>
                      `).join("")}
                    </div>
                  ` : ""}
                  ${chToShow.length > 0 ? `
                    <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                      <div class="flex-between" style="margin-bottom:5px;">
                        <strong style="font-size:12px;">Chimera (This Week)</strong>
                        <span class="badge ${cb.chimeraTopChests > 0 ? "pass" : "muted"} mono" style="font-size:10px;">${store.db.account_snapshot?.chimera_keys_remaining ?? 0} keys left</span>
                      </div>
                      ${chToShow.map(c => `
                        <div class="flex-between" style="font-size:11.5px;padding:2px 0;">
                          <span>${esc(c.difficulty)}${c.boss_downed ? " (2×)" : ""}</span>
                          <span class="mono" style="color:${c.top_chest_unlocked ? "var(--status-pass)" : "var(--text-secondary)"};">
                            ${c.damage_m}M / ${c.top_threshold_m}M ${c.top_chest_unlocked ? "✓" : ""}
                          </span>
                        </div>
                      `).join("")}
                    </div>
                  ` : ""}
                </div>
              ` : ""}
            </details>
          `;
        })()}

        ${(() => {
          const lq = store.db.live_quests;
          const qd = plan.liveDynamics?.questDynamics || {};
          const groups = Array.isArray(lq?.groups) ? lq.groups : [];
          if (!groups.length) return "";
          const totalClaimable = groups.reduce((s, g) => s + Number(g.readyToClaim || 0), 0);
          const allClaimNames = groups.flatMap(g => (g.readyToClaimQuests || []).map(n => `${g.group.toUpperCase()}: ${cleanQuestTextClient(n, 0)}`));
          const dailyAdvRem = groups
            .filter(g => g.group === "daily" || g.group === "advanced")
            .reduce((s, g) => s + Number(g.remaining || 0) + Number(g.readyToClaim || 0), 0);
          const advCum = lq.adv_cumulative || store.db.account_snapshot?.adv_quest_cumulative || 0;
          const aqCap = store.db.settings?.adv_quest_cap || 275;
          const queuedPills = [
            qd.pendingEnergyEq > 0 ? (qd.holdEnergyQuestClaim ? `HOLD +${qd.pendingEnergyEq}E (drain ≤${qd.safeDrainTargetForQuest}E first)` : `+${qd.pendingEnergyEq}E ready`) : "",
            qd.pendingCbKeys > 0 ? `+${qd.pendingCbKeys} CB Key ready` : "",
            qd.pendingFwKeys > 0 ? `+${qd.pendingFwKeys} FW Keys ready` : "",
            qd.pendingDtSilver > 0 ? `+${qd.pendingDtSilver} DT Silver Keys ready` : ""
          ].filter(Boolean);
          return `
            <details class="clean-drawer section-gap" ${totalClaimable > 0 ? "open" : ""} style="margin-bottom:0;">
              <summary>
                <span>Live In-Game Quests (${dailyAdvRem} daily/adv active${advCum > 0 ? ` • Adv ${advCum}/${aqCap}` : ""})</span>
                <span class="flex-row" style="gap:6px;">
                  ${formatSyncBadge(lq.synced_utc)}
                  <span class="badge ${totalClaimable > 0 ? "gold" : "pass"}">${totalClaimable > 0 ? `${totalClaimable} CLAIM NOW` : "LIVE"}</span>
                </span>
              </summary>

              ${totalClaimable > 0 ? `
                <div class="alert ${qd.holdEnergyQuestClaim ? "info" : "warn"}" style="margin-bottom:10px;">
                  <div class="alert-title">${qd.holdEnergyQuestClaim ? `Completed Quests Ready — Hold Energy Claim Until ≤${qd.safeDrainTargetForQuest} E` : `Collect ${totalClaimable} Completed Quest Reward${totalClaimable > 1 ? "s" : ""} Before 00:00 UTC`}</div>
                  <div class="alert-body">${esc(allClaimNames.join(" • "))}${queuedPills.length ? `<div style="margin-top:4px;font-weight:600;">Queued Rewards: ${esc(queuedPills.join(" • "))}</div>` : ""}</div>
                </div>
              ` : ""}

              <div class="grid-4" style="gap:8px;margin-bottom:10px;">
                ${groups.map(g => {
                  const pct = g.total > 0 ? Math.min(100, Math.round((g.completed / g.total) * 100)) : 0;
                  const allDone = g.total > 0 && g.completed >= g.total && !g.readyToClaim;
                  const fillCls = g.readyToClaim > 0 ? "gold" : (allDone ? "pass" : "info");
                  return `
                    <div style="padding:10px;background:var(--bg-root);border:1px solid ${g.readyToClaim > 0 ? "var(--accent-gold)" : "var(--border)"};border-radius:var(--radius-sm);">
                      <div class="flex-between" style="gap:4px;">
                        <strong style="font-size:12px;text-transform:capitalize;">${esc(g.group)}</strong>
                        <span class="badge ${g.readyToClaim > 0 ? "gold" : allDone ? "pass" : "muted"} mono" style="font-size:10px;">
                          ${g.completed}/${g.total}
                        </span>
                      </div>
                      <div class="progress-track" style="margin:6px 0 4px;">
                        <div class="progress-fill ${fillCls}" style="width:${pct}%"></div>
                      </div>
                      <div class="muted-text" style="font-size:10.5px;">
                        ${g.readyToClaim > 0 ? `<strong style="color:var(--accent-gold);">${g.readyToClaim} ready to claim!</strong>` : allDone ? "All complete ✓" : `${g.remaining} remaining`}
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>

              <details class="clean-drawer" style="margin-bottom:0;">
                <summary><span>Quest Breakdown (Remaining &amp; Unclaimed Rewards)</span><span class="badge muted">${groups.reduce((s, g) => s + Number(g.remaining || 0), 0)} remaining</span></summary>
                <div style="display:grid;gap:10px;margin-top:8px;">
                  ${groups.map(g => {
                    const qList = Array.isArray(g.quests) && g.quests.length > 0
                      ? g.quests
                      : [
                          ...(g.readyToClaimQuests || []).map(n => ({ name: n, status: "ready_to_claim" })),
                          ...(g.remainingQuests || []).map(n => ({ name: n, status: "in_progress" }))
                        ];
                    const activeOnly = qList.filter(q => q.status !== "claimed");
                    return `
                      <div>
                        <div class="flex-between" style="margin-bottom:4px;">
                          <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.4px;color:var(--text-secondary);">${esc(g.label || g.group)} (${g.completed}/${g.total})</strong>
                        </div>
                        ${activeOnly.length === 0
                          ? `<div class="muted-text" style="font-size:12px;padding-left:6px;">Nothing needed — all ${esc(g.group)} quests claimed ✓</div>`
                          : activeOnly.map(q => {
                              const rwLabels = q.rewards?.labels || q.reward_labels || [];
                              const reqCnt = Number(q.count_required || 0);
                              const colCnt = Number(q.count_collected || 0);
                              const cleanNm = cleanQuestTextClient(q.name, reqCnt);
                              const cleanDs = cleanQuestTextClient(q.description, reqCnt);
                              const progBadge = reqCnt > 0 && q.status !== "ready_to_claim" ? `<span class="badge muted mono" style="font-size:10px;">${colCnt}/${reqCnt}</span>` : "";
                              return `
                              <div class="flex-between" style="padding:5px 8px;margin-bottom:4px;background:var(--bg-root);border:1px solid ${q.status === "ready_to_claim" ? "rgba(245,185,66,0.5)" : "var(--border)"};border-radius:6px;font-size:12.5px;gap:8px;">
                                <span>${esc(cleanNm)}${cleanDs && cleanDs !== cleanNm ? ` <span class="muted-text" style="font-size:11px;">— ${esc(cleanDs)}</span>` : ""}</span>
                                <div class="flex-row" style="gap:5px;flex-shrink:0;">
                                  ${progBadge}
                                  ${rwLabels.length ? `<span class="badge info" style="font-size:10px;">${esc(rwLabels.join(", "))}</span>` : ""}
                                  <span class="badge ${q.status === "ready_to_claim" ? "gold" : "muted"}" style="font-size:10px;">${q.status === "ready_to_claim" ? "CLAIM NOW" : "IN PROGRESS"}</span>
                                </div>
                              </div>
                            `;
                            }).join("")}
                      </div>
                    `;
                  }).join("")}
                </div>
              </details>
            </details>
          `;
        })()}
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;">
        ${stage.isStarter ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Day-1 Starter Golden Rules</h2>
              <p class="card-subtitle">Follow these 5 steps to rocket through early game without wasting rare resources</p>
            </div>
          </div>
          <ul class="starter-list">
            ${(stage.milestones || []).map((m, i) => `<li><span class="starter-num">${i + 1}</span><span>${esc(m)}</span></li>`).join("")}
          </ul>
        </div>
        ` : `
        <details class="clean-drawer" ${plan.overlaps.recommendations.length > 0 ? "open" : ""} style="margin-bottom:0;">
          <summary>
            <span>Event Overlap &amp; Double-Dip Radar</span>
            <span class="badge ${plan.overlaps.recommendations.length > 0 ? "gold" : "muted"}">
              ${plan.overlaps.recommendations.length > 0 ? `${plan.overlaps.recommendations.length} active` : (hasConfiguredEvents ? "None active" : "Not configured")}
            </span>
          </summary>
          <div style="margin-top:6px;">
            ${overlapHtml}
            ${(plan.eventRestrictedTeams || []).length > 0 ? `
              <div class="alert info" style="margin-top:8px;margin-bottom:4px;padding:8px 11px;">
                <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
                  <div class="alert-title" style="font-size:12.5px;">Event Team Builder Ready: ${esc(plan.eventRestrictedTeams[0].dungeonLabel)} (${esc(plan.eventRestrictedTeams[0].restrictionLabel)})</div>
                  <button class="btn btn-xs btn-primary" data-goto-tab="schedule">View Compliant Team →</button>
                </div>
                <div class="alert-body" style="font-size:11.5px;">
                  ${esc(plan.eventRestrictedTeams[0].stageSpec.label)} (${esc(plan.eventRestrictedTeams[0].stageSpec.affinity)}):
                  <strong>${esc(plan.eventRestrictedTeams[0].members.map(m => m.name).join(", "))}</strong>
                </div>
              </div>
            ` : ""}
            <button class="btn btn-sm" data-goto-tab="schedule" style="margin-top:8px;">Edit Events</button>
          </div>
        </details>
        `}

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Where to Spend Expiring Energy</h2>
              <p class="card-subtitle">Active #1 sink right now — lower fallback sinks tucked below</p>
            </div>
            ${formatSyncBadge(mainSyncIso)}
          </div>
          ${topActiveWf ? `
            <div class="waterfall-step active" style="border-color:var(--status-pass);background:rgba(52,211,153,0.08);margin-bottom:10px;">
              <div class="wf-num" style="background:var(--status-pass);color:#0b0e14;border-color:var(--status-pass);">${topActiveWf.priority}</div>
              <div style="flex:1;">
                <div class="flex-between" style="gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:13.5px;">${esc(topActiveWf.title)}</strong>
                  <span class="badge pass">DO THIS NOW</span>
                </div>
                <div class="muted-text" style="margin-top:3px;">${esc(topActiveWf.reason)}</div>
                ${plan.energy.runPlan ? `
                  <div style="margin-top:6px;padding:6px 9px;border-radius:6px;background:var(--bg-root);border:1px solid rgba(52,211,153,0.4);font-size:12px;">
                    <strong style="color:var(--status-pass);">Suggested Run Plan:</strong> ${esc(plan.energy.runPlan.summaryText)}
                    <span class="muted-text"> • ${esc(plan.energy.runPlan.note)}</span>
                  </div>
                ` : ""}
              </div>
            </div>
          ` : ""}
          <details class="clean-drawer" style="margin-bottom:0;">
            <summary><span>Full Energy Waterfall (${plan.energy.waterfall.length} tiers)</span><span class="badge muted">Fallback order</span></summary>
            ${plan.energy.waterfall.map(w => `
              <div class="waterfall-step ${topActiveWf && topActiveWf.priority === w.priority ? "active" : ""}">
                <div class="wf-num">${w.priority}</div>
                <div style="flex:1;">
                  <div class="flex-between" style="gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">${esc(w.title)}</strong>
                    <span class="badge ${w.activeToday ? "info" : "muted"}">${esc(w.status)}</span>
                  </div>
                  <div class="muted-text" style="margin-top:2px;">${esc(w.reason)}</div>
                </div>
              </div>
            `).join("")}
          </details>
        </div>

        ${plan.journey?.upcomingCadence?.length ? `
          <details class="clean-drawer" style="margin-bottom:0;">
            <summary><span>What to Look Forward To (Event Cadence • Day ${plan.journey.dayIsEstimated ? "~" : ""}${plan.journey.estimatedDay})</span><span class="badge info">${plan.journey.upcomingCadence.length} items</span></summary>
            <div style="display:grid;gap:8px;">
              ${plan.journey.upcomingCadence.map(item => `
                <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                  <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">${esc(item.label)}</strong>
                    <span class="badge ${item.badgeClass}" style="font-size:10px;">${esc(item.badge)}</span>
                  </div>
                  <div class="muted-text" style="font-size:11.5px;margin-top:2px;">${esc(item.when)} — ${esc(item.advice)}</div>
                </div>
              `).join("")}
              <button class="btn btn-sm" data-goto-tab="playbook" style="justify-self:start;">Open Day 1–90 Guide →</button>
            </div>
          </details>
        ` : ""}

        ${(store.db.live_village || store.db.live_arenas || store.db.live_relics || (store.db.live_missions || []).length > 0) ? `
          <details class="clean-drawer" style="margin-bottom:0;">
            <summary>
              <span>Live Bastion Telemetry (Gem Mine, Great Hall, Arenas, Relics &amp; Missions)</span>
              <span class="badge pass">LIVE • Direct Raid</span>
            </summary>
            <div class="grid-2" style="gap:10px;margin-top:8px;font-size:12px;">
              ${store.db.live_village ? (() => {
                const pitSlotsMax = (store.db.live_sparring_pit?.slots || []).reduce((mx, sl) => Math.max(mx, Number(sl.level || 0)), 0);
                const effPitLv = Math.max(Number(store.db.live_village.sparring_pit_level || 0), pitSlotsMax);
                return `
                <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                  <div class="flex-between"><strong>Gem Mine &amp; Great Hall</strong><span class="badge ${store.db.live_village.produced_gems >= 15 ? "warn" : "pass"}" style="font-size:10px;">Mine Lv ${store.db.live_village.gem_mine_level || 0} • ${store.db.live_village.produced_gems || 0}/15 Gems</span></div>
                  <div class="muted-text" style="margin-top:4px;">Great Hall Total: <strong>Lv ${store.db.live_village.great_hall_total || 0}</strong> (Highest Stat: <strong>${store.db.live_village.great_hall_max_stat || 0}/10</strong>) • Sparring Pit: <strong>Lv ${effPitLv}</strong></div>
                </div>
                `;
              })() : ""}
              ${store.db.live_arenas ? `
                <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                  <div class="flex-between"><strong>Live Arena Tiers</strong>${store.db.live_arenas.classic_unclaimed_chest ? `<span class="badge gold" style="font-size:10px;">CHEST READY</span>` : `<span class="badge info" style="font-size:10px;">Synced</span>`}</div>
                  <div class="muted-text" style="margin-top:4px;">Classic: <strong>${esc(store.db.live_arenas.classic_league || "—")}</strong> (${store.db.live_arenas.classic_points || 0} pts) • Tag 3v3: <strong>${esc(store.db.live_arenas.tag_league || "—")}</strong> • Live: <strong>${esc(store.db.live_arenas.live_tier || "—")}</strong> (${store.db.live_arenas.live_points || 0} pts)</div>
                </div>
              ` : ""}
              ${store.db.live_relics ? (() => {
                const rarRank = (r) => {
                  const n = Number(r.rarity_num || 0);
                  if (n > 0) return n;
                  const s = String(r.rarity || "").toLowerCase();
                  return s === "mythical" ? 6 : s === "legendary" ? 5 : s === "epic" ? 4 : s === "rare" ? 3 : s === "uncommon" ? 2 : 1;
                };
                const sortedRelics = [...(store.db.live_relics.items || [])].sort((a, b) =>
                  rarRank(b) - rarRank(a) || Number(b.level || 0) - Number(a.level || 0) || Number(b.rank || 0) - Number(a.rank || 0)
                );
                const fmtRelic = (r) => {
                  const rCls = rarRank(r) >= 6 ? "fail" : rarRank(r) === 5 ? "gold" : rarRank(r) === 4 ? "void" : "info";
                  return `<span class="badge ${rCls}" style="font-size:9px;padding:1px 4px;">${esc(r.rarity || "Relic")}</span> <strong>${esc(r.name)}</strong>${r.level ? ` Lv ${r.level}` : ""}${r.equipped_hero ? ` <span class="muted-text">(${esc(r.equipped_hero)})</span>` : ""}`;
                };
                return `
                <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                  <div class="flex-between"><strong>Relics Vault (${store.db.live_relics.total_count || sortedRelics.length} Owned)</strong><span class="badge void" style="font-size:10px;">Pity: ${store.db.live_relics.pity_counter || 0}</span></div>
                  <div style="margin-top:5px;display:grid;gap:3px;font-size:11.5px;">
                    ${sortedRelics.slice(0, 5).map(r => `<div>${fmtRelic(r)}</div>`).join("") || "<span class='muted-text'>None synced</span>"}
                  </div>
                  ${sortedRelics.length > 5 ? `
                    <details style="margin-top:5px;">
                      <summary class="muted-text" style="cursor:pointer;font-size:11px;">Show all ${sortedRelics.length} Relics</summary>
                      <div style="margin-top:4px;display:grid;gap:3px;font-size:11px;max-height:220px;overflow-y:auto;">
                        ${sortedRelics.slice(5).map(r => `<div>${fmtRelic(r)}</div>`).join("")}
                      </div>
                    </details>
                  ` : ""}
                </div>
                `;
              })() : ""}
              ${(store.db.live_missions || []).length > 0 ? (() => {
                const ghMax = Number(store.db.live_village?.great_hall_max_stat || 0);
                const cleanMissions = store.db.live_missions
                  .map(m => {
                    const nm = (!m.name || /^\d+\s+quest\s+/i.test(m.name)) ? "" : m.name;
                    const ds = (!m.description || /^\d+\s+quest\s+/i.test(m.description)) ? "" : m.description;
                    const lbl = nm || ds;
                    let col = Number(m.collected || 0);
                    let req = Number(m.required || 0);
                    const ghM = lbl.match(/great hall.*(?:level|lvl)\s*(\d+)/i);
                    if (ghM && req === 0) { req = Number(ghM[1]); col = ghMax; }
                    return { lbl, col, req };
                  })
                  .filter(m => m.lbl);
                return `
                <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                  <div class="flex-between"><strong>Active Progress Missions (${cleanMissions.length})</strong><span class="badge info" style="font-size:10px;">Arbiter / Ramantu / Marius</span></div>
                  <div class="muted-text" style="margin-top:4px;">${cleanMissions.slice(0, 3).map(m => `• ${esc(m.lbl)}${m.req > 0 ? ` (${m.col}/${m.req})` : ""}`).join("<br/>")}</div>
                </div>
                `;
              })() : ""}
            </div>
          </details>
        ` : ""}

        ${!stage.isStarter && stage.unlockedModes?.doomTower && plan.blockerReports.length > 0 ? `
          <details class="clean-drawer" style="margin-bottom:0;">
            <summary><span>Doom Tower &amp; Active Blocker (Normal ${plan.doomTower.normFloor}/120 • Hard F${plan.doomTower.hardFloor})</span><span class="badge void">${esc(plan.blockerReports[0].eval.selectedTier.id)}</span></summary>
            <div class="alert info" style="margin-bottom:8px;">
              <div class="alert-title">${esc(plan.blockerReports[0].blocker.stage_name)} — ${esc(plan.blockerReports[0].eval.selectedTier.id)}</div>
              <div class="alert-body">${esc(plan.blockerReports[0].eval.zeroKeyLeakAdvice)}</div>
            </div>
            <button class="btn btn-primary btn-sm" data-goto-tab="blockers">Open Blockers Tab</button>
          </details>
        ` : ""}
      </div>
    </div>
  `;
}

function renderTrendChartSvg(rows, field, opts) {
  const { label, unit, color, floorVal, floorLabel } = opts;
  const pts = (rows || [])
    .map(r => ({ t: r.recorded_utc, v: r[field] }))
    .filter(p => p.v !== null && p.v !== undefined && !isNaN(Number(p.v)));

  if (pts.length === 0) {
    return `
      <div class="trend-card">
        <div class="flex-between"><strong style="font-size:13px;">${esc(label)}</strong><span class="badge muted">No points yet</span></div>
        <div class="muted-text" style="padding:26px 0;text-align:center;">Waiting for live Windows pushes to record history...</div>
      </div>
    `;
  }

  const values = pts.map(p => Number(p.v));
  const firstVal = values[0];
  const lastVal = values[values.length - 1];
  const delta = Number((lastVal - firstVal).toFixed(2));
  const maxBase = Math.max(...values, floorVal || 0);
  const minBase = Math.min(...values, floorVal !== null && floorVal !== undefined ? Math.min(...values) : 0);
  const pad = Math.max(1, (maxBase - minBase) * 0.14);
  const yMin = Math.max(0, minBase - pad);
  const yMax = maxBase + pad;

  const W = 320;
  const H = 100;
  const xFor = (i) => pts.length === 1 ? W / 2 : 8 + (i / (pts.length - 1)) * (W - 16);
  const yFor = (v) => H - 8 - ((v - yMin) / Math.max(0.001, yMax - yMin)) * (H - 18);

  const coords = pts.map((p, i) => `${xFor(i).toFixed(1)},${yFor(Number(p.v)).toFixed(1)}`);
  const linePath = pts.length > 1 ? `M ${coords.join(" L ")}` : "";
  const areaPath = pts.length > 1
    ? `M ${xFor(0).toFixed(1)},${H - 8} L ${coords.join(" L ")} L ${xFor(pts.length - 1).toFixed(1)},${H - 8} Z`
    : "";
  const floorY = floorVal !== null && floorVal !== undefined ? yFor(floorVal) : null;
  const gradId = `grad-${field}-${Math.random().toString(36).slice(2, 7)}`;

  const deltaCls = delta > 0 ? "pass" : delta < 0 ? "fail" : "muted";
  const deltaStr = `${delta > 0 ? "+" : ""}${delta.toLocaleString()}${unit}`;
  const fmtTime = (iso) => String(iso || "").slice(5, 16).replace("T", " ");

  return `
    <div class="trend-card">
      <div class="flex-between">
        <div>
          <strong style="font-size:13px;">${esc(label)}</strong>
          <div class="muted-text" style="font-size:11px;">Latest: <strong class="mono" style="color:var(--text-primary);">${lastVal.toLocaleString()}${esc(unit)}</strong></div>
        </div>
        <span class="badge ${deltaCls} mono">${esc(deltaStr)}</span>
      </div>

      <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} trend chart">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.32" />
            <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${floorY !== null && floorY >= 4 && floorY <= H - 4 ? `
          <line x1="6" y1="${floorY.toFixed(1)}" x2="${W - 6}" y2="${floorY.toFixed(1)}" stroke="#fbbf24" stroke-width="1" stroke-dasharray="4 3" opacity="0.7" />
          <text x="${W - 8}" y="${Math.max(11, floorY - 3).toFixed(1)}" fill="#fbbf24" font-size="9" text-anchor="end" font-family="monospace">${esc(floorLabel || "")}</text>
        ` : ""}
        ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ""}
        ${linePath ? `<path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : ""}
        ${pts.map((p, i) => `
          <circle cx="${xFor(i).toFixed(1)}" cy="${yFor(Number(p.v)).toFixed(1)}" r="${i === pts.length - 1 ? 3.5 : 2.3}" fill="${color}" stroke="#0b0e14" stroke-width="1">
            <title>${esc(fmtTime(p.t))} UTC — ${Number(p.v).toLocaleString()}${esc(unit)}</title>
          </circle>
        `).join("")}
      </svg>

      <div class="trend-footer mono">
        <span>${esc(fmtTime(pts[0].t))}</span>
        <span>Min ${Math.min(...values).toLocaleString()} • Max ${Math.max(...values).toLocaleString()}</span>
        <span>${esc(fmtTime(pts[pts.length - 1].t))}</span>
      </div>
    </div>
  `;
}

function renderResourceTrendsCard(plan) {
  const rows = historyData?.rows || [];
  const totalRows = historyData?.total_rows || rows.length;
  const storageTag = historyData?.storage === "sqlite" ? `SQLite (${totalRows} snapshots)` : "Local History";
  const cap = store.db.account_snapshot?.energy_cap || 130;

  return `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Resource History &amp; Rebuild Trend Charts</h2>
          <p class="card-subtitle">Automatically recorded by Linux Mint SQLite on every significant resource change or 15-minute live push • <strong>${esc(storageTag)}</strong></p>
        </div>
        <div class="flex-row">
          ${["24h", "7d", "30d", "all"].map(rk => `
            <button class="btn btn-sm ${historyRange === rk ? "btn-primary" : ""}" data-history-range="${rk}">
              ${rk === "all" ? "All Time" : rk.toUpperCase()}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="trend-grid">
        ${renderTrendChartSvg(rows, "gems", { label: "Liquid Gems", unit: " G", color: "#f5b942", floorVal: 1500, floorLabel: "1,500 Floor" })}
        ${renderTrendChartSvg(rows, "silver_m", { label: "Liquid Silver", unit: "M", color: "#60a5fa", floorVal: 25, floorLabel: "25M Floor" })}
        ${renderTrendChartSvg(rows, "sr_points", { label: "Summon Rush Bank", unit: " pts", color: "#b37bff", floorVal: 3500, floorLabel: "3,500 SR Min" })}
        ${renderTrendChartSvg(rows, "energy_curr", { label: "Active Energy", unit: " E", color: "#34d399", floorVal: cap, floorLabel: `${cap} Cap` })}
      </div>
    </div>
  `;
}

function renderRepeatableCcFusionsCard(plan) {
  const cf = plan.ccFusions;
  if (!cf) return "";
  const bm = cf.broadmaw;
  const rk = cf.relickeeper;

  const renderIngRow = (ing) => {
    const hasLive = ing.owned !== null;
    const cls = !hasLive ? "muted" : (ing.prepped > 0 ? "pass" : ing.owned > 0 ? "warn" : "fail");
    const status = !hasLive
      ? "Update mcp-sync.ps1"
      : (ing.prepped > 0 ? `${ing.owned} owned (${ing.prepped} ready)` : ing.owned > 0 ? `${ing.owned} owned (level/ascend)` : "0 owned");
    return `
      <div class="flex-between" style="padding:5px 0;border-bottom:1px solid rgba(38,50,72,0.5);font-size:12px;">
        <div>
          <strong>${esc(ing.name)}</strong>
          <div class="muted-text" style="font-size:10px;">${esc(ing.source)}</div>
        </div>
        <span class="badge ${cls}" style="font-size:10px;">${esc(status)}</span>
      </div>
    `;
  };

  return `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Repeatable Champ Chase Fusion Prep (Broadmaw 350 pts &amp; Relickeeper 250 pts)</h2>
          <p class="card-subtitle">
            ${cf.synced
              ? `Live Rare vault scan (${cf.totalRaresScanned} Rares checked) • Ready to Fuse Now: <strong class="mono" style="color:var(--status-pass);">${cf.readyPoints.toLocaleString()} pts</strong> • Potential w/ Pre-Leveling: <strong class="mono" style="color:var(--accent-gold);">${cf.potentialPoints.toLocaleString()} pts</strong>`
              : "Pre-level &amp; ascend ingredients off-season, then click Fuse ONLY during Champion Chase! Update mcp-sync.ps1 to auto-scan all Rares in your vault."}
          </p>
        </div>
        <span class="badge ${cf.synced ? "pass" : "muted"}">${cf.synced ? "LIVE • DIRECT RAID" : "AWAITING SYNC UPDATE"}</span>
      </div>

      <div class="alert info" style="margin-bottom:12px;">
        <div class="alert-title">Tag Arena Bazaar Tip (Gold Bars: ${cf.goldBars.toLocaleString()})</div>
        <div class="alert-body">${esc(cf.bazaarAdvice)}</div>
      </div>

      <div class="grid-2">
        <div style="background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;">
          <div class="flex-between" style="margin-bottom:6px;">
            <div>
              <strong style="font-size:14px;">Broadmaw (Void Epic — +350 CC pts)</strong>
              <div class="muted-text" style="font-size:11px;">${esc(bm.reqLabel)} • ${esc(bm.efficiencyNote)}</div>
            </div>
            <span class="badge ${bm.setsReady > 0 ? "pass" : bm.setsOwned > 0 ? "gold" : "muted"}">
              ${bm.setsReady} ready / ${bm.setsOwned} owned
            </span>
          </div>
          ${bm.ingredients.map(renderIngRow).join("")}
        </div>

        <div style="background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;">
          <div class="flex-between" style="margin-bottom:6px;">
            <div>
              <strong style="font-size:14px;">Relickeeper (Force Epic — +250 CC pts)</strong>
              <div class="muted-text" style="font-size:11px;">${esc(rk.reqLabel)} • ${esc(rk.efficiencyNote)}</div>
            </div>
            <span class="badge ${rk.setsReady > 0 ? "pass" : rk.setsOwned > 0 ? "gold" : "muted"}">
              ${rk.setsReady} ready / ${rk.setsOwned} owned
            </span>
          </div>
          ${rk.ingredients.map(renderIngRow).join("")}
          <details style="margin-top:8px;">
            <summary class="muted-text" style="cursor:pointer;font-size:11px;">Justiciar Sub-Fusion Ingredients (${rk.justiciarCraftable} craftable for +50 bonus CC pts)</summary>
            <div style="margin-top:4px;">
              ${rk.justiciarSubs.map(renderIngRow).join("")}
            </div>
          </details>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// VIEW 1B: UNIFIED RESOURCE BANK & TARGET INVENTORY
// =========================================================================
function renderBank(plan) {
  const acc = store.db.account_snapshot;
  const verified = acc.manual_bank_verified || {};
  const pb = acc.portal_bank || {};

  const isDirectLive = Boolean(acc.brews_synced_live || acc.tomes_synced_live || acc.inbox_synced_live);
  const isItemLiveDirect = (item) => {
    if (item.section === "tomes" && acc.tomes_synced_live) return true;
    if (item.section === "inbox" && acc.inbox_synced_live) return true;
    if (item.section === "brews_chickens" && acc.brews_synced_live) return true;
    return false;
  };

  const renderSourceBadge = (item, rawVal) => {
    if (isItemLiveDirect(item)) return `<span class="badge pass" style="font-size:10px;">LIVE • Direct Raid</span>`;
    if (item.source === "live_direct") return `<span class="badge pass" style="font-size:10px;">LIVE • Direct Raid</span>`;
    if (item.source === "live_direct_opt") {
      return (rawVal !== undefined && rawVal !== null)
        ? `<span class="badge pass" style="font-size:10px;">LIVE • Direct Raid</span>`
        : `<span class="badge muted" style="font-size:10px;">SYNC OPTIONAL</span>`;
    }
    if (item.source === "hybrid_direct") {
      if (acc.food_synced_live) return `<span class="badge pass" style="font-size:10px;">LIVE • Direct Raid</span>`;
      return verified[item.section]
        ? `<span class="badge info" style="font-size:10px;">MANUAL</span>`
        : `<span class="badge warn" style="font-size:10px;">ENTER / SYNC</span>`;
    }
    if (item.source === "hybrid_mysteries") {
      if (acc.mysteries_synced_live) return `<span class="badge pass" style="font-size:10px;">LIVE • Direct Raid</span>`;
      return verified[item.section]
        ? `<span class="badge info" style="font-size:10px;">MANUAL</span>`
        : `<span class="badge warn" style="font-size:10px;">ENTER / SYNC</span>`;
    }
    const isVer = Boolean(verified[item.section] || (item.section === "brews_chickens" && verified.vault));
    return isVer
      ? `<span class="badge info" style="font-size:10px;">MANUAL (SAVED)</span>`
      : `<span class="badge warn" style="font-size:10px;">ENTER REAL #</span>`;
  };

  const renderBankSection = (title, subtitle, items) => {
    const visibleItems = items.filter(item => {
      const rawVal = acc[item.key];
      const isLiveHybrid = isItemLiveDirect(item) || (item.source === "hybrid_direct" && Boolean(acc.food_synced_live)) || (item.source === "hybrid_mysteries" && Boolean(acc.mysteries_synced_live));
      const isManual = !isLiveHybrid && (item.source === "manual" || item.source === "hybrid_direct" || item.source === "hybrid_mysteries");
      const isUnsetOpt = item.source === "live_direct_opt" && (rawVal === undefined || rawVal === null);
      const val = isUnsetOpt ? 0 : Number(rawVal ?? 0);
      const isUnverifiedManual = isManual && !(verified[item.section] || (item.section === "brews_chickens" && verified.vault));
      if (bankFilter === "manual") return isManual;
      if (bankFilter === "goal") return !isUnsetOpt && !isUnverifiedManual && item.target > 0 && val >= item.target;
      if (bankFilter === "attention") return isUnverifiedManual || (!isUnsetOpt && item.min > 0 && val < item.min);
      return true;
    });
    if (visibleItems.length === 0) return "";

    return `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">${esc(title)}</h2>
          <p class="card-subtitle">${esc(subtitle)}</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Resource</th>
              <th>Source</th>
              <th>You Have</th>
              <th>Min Floor</th>
              <th>Goal Target</th>
              <th>Gap vs Goal</th>
              <th>Progress</th>
            </tr>
          </thead>
          <tbody>
            ${visibleItems.map(item => {
              const rawVal = acc[item.key];
              const isLiveHybrid = isItemLiveDirect(item) || (item.source === "hybrid_direct" && Boolean(acc.food_synced_live)) || (item.source === "hybrid_mysteries" && Boolean(acc.mysteries_synced_live));
              const isManual = !isLiveHybrid && (item.source === "manual" || item.source === "hybrid_direct" || item.source === "hybrid_mysteries");
              const isUnsetOpt = item.source === "live_direct_opt" && (rawVal === undefined || rawVal === null);
              const val = isUnsetOpt ? 0 : (item.key === "cb_keys_remaining" && plan.liveCbKeys ? plan.liveCbKeys.keys : Number(rawVal ?? 0));
              const isUnverifiedManual = isManual && !(verified[item.section] || (item.section === "brews_chickens" && verified.vault));
              const isSpendDown = Boolean(item.spendDown);
              const pct = isSpendDown
                ? (item.target > 0 ? Math.min(100, Math.max(0, Math.round(((item.target - val) / item.target) * 100))) : 100)
                : (item.target > 0 ? Math.min(100, Math.round((val / item.target) * 100)) : 100);
              const deltaGoal = Number((val - item.target).toFixed(2));
              const cls = isUnsetOpt || isUnverifiedManual
                ? "muted"
                : isSpendDown
                  ? (val === 0 ? "pass" : (val >= item.target ? "fail" : "gold"))
                  : (val >= item.target ? "pass" : val >= item.min ? "info" : "fail");
              const extraNote = (item.key === "cb_keys_remaining" && plan.liveCbKeys?.nextInText)
                ? ` (${plan.liveCbKeys.nextInText})`
                : (item.key === "brews_total" && acc.brews_synced_live)
                  ? ` (M:${acc.brews_magic || 0} F:${acc.brews_force || 0} S:${acc.brews_spirit || 0} V:${acc.brews_void || 0}${acc.xp_barrels ? ` • ${acc.xp_barrels} Barrel` : ""})`
                  : (item.key === "chickens_5" && acc.feasts)
                    ? ` (+${acc.feasts} Feast)`
                    : "";
              const gapColor = isUnsetOpt || isUnverifiedManual
                ? "var(--text-muted)"
                : isSpendDown
                  ? (val === 0 ? "var(--status-pass)" : (val >= item.target ? "var(--status-fail)" : "var(--status-warn)"))
                  : (deltaGoal >= 0 ? "var(--status-pass)" : "var(--status-warn)");
              const gapText = isUnsetOpt
                ? "Optional"
                : isUnverifiedManual
                  ? "Enter count"
                  : isSpendDown
                    ? (val === 0 ? "All spent ✓" : (val >= item.target ? `FULL — Spend ${val.toLocaleString()} left!` : `Spend ${val.toLocaleString()} left`))
                    : (deltaGoal >= 0 ? `+${deltaGoal.toLocaleString()}${item.unit}` : `Need ${Math.abs(deltaGoal).toLocaleString()}${item.unit}`);
              return `
                <tr>
                  <td>
                    <strong>${esc(item.label)}</strong>
                    <div class="muted-text" style="font-size:11px;">${esc(item.why)}</div>
                  </td>
                  <td>${renderSourceBadge(item, rawVal)}</td>
                  <td class="num">
                    ${isManual
                      ? `<input type="number" min="0" step="${item.key === "silver_m" ? "0.1" : "1"}" class="bank-input" data-bank-field="${esc(item.key)}" data-bank-section="${esc(item.section || "vault")}" value="${val}" />`
                      : (isUnsetOpt
                          ? `<span class="muted-text">—</span>`
                          : `<strong>${val.toLocaleString()}${esc(item.unit)}</strong><span class="muted-text" style="font-size:10px;">${esc(extraNote)}</span>`)}
                  </td>
                  <td class="num muted-text">${isSpendDown ? `Max ${item.target.toLocaleString()}` : `${item.min.toLocaleString()}${esc(item.unit)}`}</td>
                  <td class="num"><strong>${isSpendDown ? "0 left" : `${item.target.toLocaleString()}${esc(item.unit)}`}</strong></td>
                  <td class="num" style="color:${gapColor}">
                    ${esc(gapText)}
                  </td>
                  <td style="min-width:110px;">
                    <div class="progress-track"><div class="progress-fill ${cls === "info" ? "gold" : cls}" style="width:${isUnsetOpt ? 0 : pct}%"></div></div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
  };

  const potionsVerified = Boolean(acc.potions_synced_live || verified.potions);
  const allBankItems = [
    ...BANK_CATALOG.currencies,
    ...BANK_CATALOG.shards,
    ...BANK_CATALOG.foodPipeline,
    ...BANK_CATALOG.upgradeVault,
    ...BANK_CATALOG.soulsAndAscension,
    ...BANK_CATALOG.forgeAndClan
  ];
  const atGoalCount = allBankItems.filter(it => {
    if (it.source === "manual" && !isItemLiveDirect(it) && !(verified[it.section] || (it.section === "brews_chickens" && verified.vault))) return false;
    if (it.source === "hybrid_direct" && !acc.food_synced_live && !verified[it.section]) return false;
    if (it.source === "hybrid_mysteries" && !acc.mysteries_synced_live && !verified[it.section]) return false;
    if (it.source === "live_direct_opt" && acc[it.key] == null) return false;
    return Number(acc[it.key] ?? 0) >= it.target;
  }).length;
  const atFloorCount = allBankItems.filter(it => {
    if (it.source === "manual" && !isItemLiveDirect(it) && !(verified[it.section] || (it.section === "brews_chickens" && verified.vault))) return false;
    if (it.source === "hybrid_direct" && !acc.food_synced_live && !verified[it.section]) return false;
    if (it.source === "hybrid_mysteries" && !acc.mysteries_synced_live && !verified[it.section]) return false;
    if (it.source === "live_direct_opt" && acc[it.key] == null) return false;
    return it.min > 0 && Number(acc[it.key] ?? 0) >= it.min;
  }).length;
  const floorEligibleCount = allBankItems.filter(it => it.min > 0).length;
  const unverifiedSections = [
    ...(!acc.potions_synced_live && !verified.potions ? ["Potions"] : []),
    ...(!acc.tomes_synced_live && !verified.tomes ? ["Skill Tomes"] : []),
    ...(!acc.inbox_synced_live && !verified.inbox ? ["Inbox Refills"] : []),
    ...(!acc.brews_synced_live && !(verified.brews_chickens || verified.vault) ? ["Brews & Chickens"] : []),
    ...(!acc.portal_bank_synced_live && !verified.portal_bank ? ["Portal Bank"] : [])
  ];
  const unverifiedCount = unverifiedSections.length;

  const total5StarFoodPool = Number(acc.chickens_5 || 0) + Number(acc.food_5_ready || 0);
  const ready6StarsNow = Math.floor(total5StarFoodPool / 5);
  const rem5StarNeed = total5StarFoodPool % 5 === 0 ? 0 : (5 - (total5StarFoodPool % 5));
  const foodSummaryNote = `Instant 6★ Ready Now: ${ready6StarsNow} (${total5StarFoodPool} total 5★ food + 5★ chickens${rem5StarNeed > 0 ? `, need ${rem5StarNeed} more for next 6★` : ""}) • Maxed Pipeline: ${Number(acc.food_4_max || 0)}× 4★(40), ${Number(acc.food_3_max || 0)}× 3★(30), ${Number(acc.food_2_max || 0)}× 2★(20)`;

  const showPotionsCard = bankFilter === "all" || bankFilter === "attention" || bankFilter === "goal" || (bankFilter === "manual" && !acc.potions_synced_live);
  const showPortalCard = bankFilter === "all" || bankFilter === "manual" || (bankFilter === "attention" && !verified.portal_bank);

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Complete F2P Resource Bank &amp; Target Goals</h2>
          <p class="card-subtitle">Powered by <strong>Direct Raid Live Sync</strong> — Brews, Chickens, Skill Tomes, Inbox Refills, Potions, Shards, Food &amp; Keys sync directly from Raid (read-only)!</p>
        </div>
        <div class="flex-row" style="gap:6px;">
          ${formatSyncBadge(acc.snapshot_utc || store.db.meta?.last_updated_utc)}
          <button class="btn btn-sm" id="btn-bank-sync-now" ${mcpStatus.syncing ? "disabled" : ""}>${mcpStatus.syncing ? "Syncing..." : "Sync Live Resources"}</button>
          <button class="btn btn-primary" id="btn-save-bank-all">Save Manual Bank Counts</button>
        </div>
      </div>

      <div class="flex-row" style="margin-bottom:12px;">
        <span class="muted-text" style="font-size:12px;">Filter:</span>
        <button class="btn btn-sm ${bankFilter === "all" ? "btn-primary" : ""}" data-bank-filter="all">All Resources</button>
        <button class="btn btn-sm ${bankFilter === "attention" ? "btn-primary" : ""}" data-bank-filter="attention">Below Min / Unentered</button>
        <button class="btn btn-sm ${bankFilter === "goal" ? "btn-primary" : ""}" data-bank-filter="goal">At Goal ✓</button>
        <button class="btn btn-sm ${bankFilter === "manual" ? "btn-primary" : ""}" data-bank-filter="manual">Manual Items Only</button>
      </div>

      ${unverifiedCount > 0 ? `
        <div class="alert info" style="margin-bottom:12px;">
          <div class="alert-title">Only ${unverifiedCount} section(s) not yet synced or entered: ${esc(unverifiedSections.join(", "))}</div>
          <div class="alert-body">Launch Raid and click <strong>Sync Live Resources</strong> above, or click <strong>Manual Items Only</strong> to enter counts manually (such as Portal Bank).</div>
        </div>
      ` : ""}

      <div class="grid-4">
        <div class="kpi-card">
          <div class="kpi-label">Live Energy &amp; Power</div>
          <div class="kpi-value num" style="color:${plan.energy.isOvercapped ? "var(--status-fail)" : "var(--status-pass)"}">${plan.energy.curr} / ${plan.energy.cap} E</div>
          <div class="kpi-foot">${plan.energy.isOvercapped ? "Drain below cap!" : `Caps in ${plan.energy.timeToCapText}`}${acc.account_power ? ` • ${(acc.account_power / 1000000).toFixed(2)}M Power` : ""}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Summon Rush Bank</div>
          <div class="kpi-value num">${plan.readiness.srPoints.toLocaleString()} <span style="font-size:12px;color:var(--text-muted);">/ 3,500</span></div>
          <div class="kpi-foot">${acc.shards_sacred}S • ${acc.shards_primal || 0}P • ${acc.shards_void}V • ${acc.shards_ancient}A • ${acc.shards_mystery || 0}M</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Liquid Silver / Gems</div>
          <div class="kpi-value num">${acc.silver_m}M <span style="font-size:13px;color:var(--accent-gold);">• ${Number(acc.gems || 0).toLocaleString()} G</span></div>
          <div class="kpi-foot">Floors: 25M Silver • 1,500 Gems</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Floors Met / Goals Met</div>
          <div class="kpi-value num">${atFloorCount}/${floorEligibleCount} <span style="font-size:13px;color:var(--accent-gold);">• ${atGoalCount}/${allBankItems.length}</span></div>
          <div class="kpi-foot" title="${allBankItems.length - floorEligibleCount} pool items (Prism Crystals/Jewels) have 0 minimum floor">Min Floors (${floorEligibleCount} w/ floor) • Comfort Goals (${allBankItems.length}) • ${acc.potions_synced_live ? "Potions LIVE" : (potionsVerified ? "Potions verified" : "Potions unset")}</div>
        </div>
      </div>
    </div>

    ${renderBankSection("Core Currencies & Energy", "Synced live directly from Raid (Gems, Silver, Multi-Battles & Inbox Energy Refills)", BANK_CATALOG.currencies)}
    ${renderBankSection("Summoning Shards, Remnants & Prisms", "All 5 shard types + Remnant Summon Fragments (100/summon) + Prism Crystals synced live from Raid", BANK_CATALOG.shards)}

    ${showPotionsCard ? `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Ascension Potions Bank (All 5 Keeps)</h2>
          <p class="card-subtitle">Fusion-ready buffer = enough potions to ascend 4 fusion Epics + 1 Legendary immediately (<strong>Void Keep ONLY opens Sundays</strong>)</p>
        </div>
        <span class="badge ${acc.potions_synced_live ? "pass" : potionsVerified ? "pass" : "warn"}">${acc.potions_synced_live ? "LIVE • DIRECT RAID" : potionsVerified ? "USER VERIFIED" : "NOT ENTERED YET"}</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Keep</th>
              <th>Lesser (Have / Want)</th>
              <th>Greater (Have / Want)</th>
              <th>Superior (Have / Want)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${Object.entries(POTION_TARGETS).map(([k, t]) => {
              const have = (acc.potions && acc.potions[k]) || { lesser: 0, greater: 0, superior: 0 };
              const ok = potionsVerified && have.lesser >= t.lesser && have.greater >= t.greater && have.superior >= t.superior;
              if (bankFilter === "goal" && !ok) return "";
              if (bankFilter === "attention" && ok) return "";
              const statusBadge = !potionsVerified
                ? `<span class="badge warn">ENTER REAL #</span>`
                : (ok ? `<span class="badge pass">AT GOAL</span>` : `<span class="badge ${k === "void" ? "fail" : "warn"}">NEED MORE</span>`);
              const cell = (tier, target) => acc.potions_synced_live
                ? `<strong style="color:${(have[tier] || 0) >= target ? "var(--status-pass)" : "var(--status-warn)"};">${have[tier] || 0}</strong> <span class="muted-text">/ ${target}</span>`
                : `<input type="number" min="0" class="bank-potion-input" data-bank-potion-keep="${k}" data-bank-potion-tier="${tier}" value="${have[tier] || 0}" /> <span class="muted-text">/ ${target}</span>`;
              return `
                <tr class="${k === "void" ? "highlight-row" : ""}">
                  <td><strong style="text-transform:capitalize;">${k} Keep</strong>${k === "void" ? ` <span class="badge void" style="font-size:9px;">SUN ONLY</span>` : ""}</td>
                  <td class="num">${cell("lesser", t.lesser)}</td>
                  <td class="num">${cell("greater", t.greater)}</td>
                  <td class="num">${cell("superior", t.superior)}</td>
                  <td>${statusBadge}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
    ` : ""}

    ${acc.inbox_synced_live ? `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Live Inbox &amp; Expiration Watch (${Number(acc.inbox_total_items || 0)} Items)</h2>
          <p class="card-subtitle">Synced directly from Raid 12.x memory — Energy Refills: <strong>${Number(acc.inbox_refills || 0)}</strong></p>
        </div>
        <span class="badge pass">LIVE • DIRECT RAID</span>
      </div>
      ${Array.isArray(acc.inbox_expiring_soon) && acc.inbox_expiring_soon.length > 0 ? `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Expires In</th><th>Status</th></tr></thead>
            <tbody>
              ${acc.inbox_expiring_soon.slice(0, 10).map(it => {
                const hrs = Number(it.hours_remaining || 0);
                const cls = hrs <= 24 ? "fail" : hrs <= 72 ? "warn" : "info";
                const timeTxt = hrs < 48 ? `${hrs.toFixed(1)}h` : `${(hrs / 24).toFixed(1)}d`;
                return `<tr><td><strong>${esc(it.label || it.kind)}</strong></td><td class="num">${it.amount || 1}</td><td class="num mono">${timeTxt}</td><td><span class="badge ${cls}">${hrs <= 24 ? "CLAIM TODAY" : hrs <= 72 ? "EXPIRING SOON" : "SAFE"}</span></td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      ` : `<div class="muted-text" style="font-size:12px;">Nothing needed — 0 inbox items expiring within the next 10 days ✓</div>`}
    </div>
    ` : ""}

    ${renderBankSection("Food Available & Rank-Up Pipeline (Maxed 2★, 3★, 4★ & 5★ Food)", foodSummaryNote, BANK_CATALOG.foodPipeline)}
    ${renderBankSection("Skill Tomes, Chickens & Brews (Champion Upgrade Vault)", acc.brews_synced_live ? "Synced live directly from Raid 12.x BlackMarket — hold Skill Tomes for Personal Rewards CvC (3,000 pts / Leg, 1,000 pts / Epic)" : "Manual counts — hold Skill Tomes for Personal Rewards CvC (3,000 pts / Leg, 1,000 pts / Epic)", BANK_CATALOG.upgradeVault)}

    ${showPortalCard ? `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Free Champion Chase "Portal Bank" (Unclaimed Fragment &amp; Fusion Champs)</h2>
          <p class="card-subtitle">Guaranteed 0-shard Champion Chase points waiting in your Portal: <strong class="mono" style="color:var(--status-pass);">${plan.readiness.portalCcPoints.toLocaleString()} pts</strong> (Goal: 1,500+ pts)</p>
        </div>
        <span class="badge ${acc.portal_bank_synced_live ? "pass" : verified.portal_bank ? "info" : "warn"}">${acc.portal_bank_synced_live ? "LIVE • DIRECT RAID" : verified.portal_bank ? "MANUAL (SAVED)" : "ENTER REAL #"}</span>
      </div>
      <div class="form-grid">
        <div class="field"><label>Affinity Frag Legos (500 pts)</label><input type="number" min="0" data-bank-pb="leg_affinity" value="${pb.leg_affinity || 0}" /></div>
        <div class="field"><label>Void Frag Legos (650 pts)</label><input type="number" min="0" data-bank-pb="leg_void" value="${pb.leg_void || 0}" /></div>
        <div class="field"><label>Affinity Frag Epics (250 pts)</label><input type="number" min="0" data-bank-pb="epic_affinity" value="${pb.epic_affinity || 0}" /></div>
        <div class="field"><label>Void Frag Epics (350 pts)</label><input type="number" min="0" data-bank-pb="epic_void" value="${pb.epic_void || 0}" /></div>
        <div class="field"><label>Broadmaw Ready (350 pts)</label><input type="number" min="0" data-bank-pb="broadmaw_ready" value="${pb.broadmaw_ready || 0}" /></div>
        <div class="field"><label>Relickeeper Ready (250 pts)</label><input type="number" min="0" data-bank-pb="relickeeper_ready" value="${pb.relickeeper_ready || 0}" /></div>
        <div class="field"><label>Prism Crystals Banked (~300 pts)</label><input type="number" min="0" data-bank-pb="prism_crystals_banked" value="${Math.max(Number(pb.prism_crystals_banked || 0), Number(acc.prism_crystals || 0))}" /></div>
      </div>
      ${Array.isArray(store.db.live_fragment_bank) && store.db.live_fragment_bank.length > 0 ? `
        <details class="clean-drawer" style="margin-top:12px;margin-bottom:0;">
          <summary><span>Live Champion Fragment Bank (${store.db.live_fragment_bank.filter(f => f.ready).length} Ready to Summon • ${store.db.live_fragment_bank.length} Total Tracked)</span><span class="badge pass">LIVE • Direct Raid</span></summary>
          <div class="grid-3" style="gap:6px;margin-top:8px;">
            ${store.db.live_fragment_bank.slice(0, 24).map(f => `
              <div class="flex-between" style="padding:6px 8px;background:var(--bg-root);border:1px solid ${f.ready ? "rgba(52,211,153,0.45)" : "var(--border)"};border-radius:6px;font-size:11.5px;">
                <div><strong>${esc(f.name)}</strong><div class="muted-text" style="font-size:10px;">${esc(f.rarity)} • ${esc(f.affinity)}</div></div>
                <span class="badge ${f.ready ? "pass" : "muted"} mono" style="font-size:10px;">${f.count}/100${f.ready ? " ✓" : ""}</span>
              </div>
            `).join("")}
          </div>
        </details>
      ` : ""}
    </div>
    ${renderRepeatableCcFusionsCard(plan)}
    ` : ""}

    ${renderBankSection("Daily & Weekly Keys", "All 13 keys & tokens synced live from Raid — empty (0 left) is GREEN ✓, full/unspent keys highlight in orange/red so you spend them before reset", BANK_CATALOG.keys)}
    ${plan.soulEconomy ? (() => {
      const se = plan.soulEconomy;
      return `
      <div class="card section-gap">
        <div class="card-header">
          <div>
            <h2 class="card-title">Altar of Souls — Soul Merchant &amp; Coin Spending Advisor</h2>
            <p class="card-subtitle">Converts Mortal/Immortal/Eternal Coins into real buying power &amp; evaluates live 6-hour Soul Merchant offers (Targeted Core Soul Essence &gt; Random Soulstone!)</p>
          </div>
          <span class="badge ${se.syncedMerchant ? "pass" : "info"}">${se.syncedMerchant ? "LIVE SOUL MERCHANT ✓" : "LIVE COINS & ESSENCE"}</span>
        </div>

        <div class="grid-3" style="gap:10px;margin-bottom:12px;">
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <div class="flex-between"><strong>Mortal Coins → Stones</strong><span class="badge ${se.mortalVerdict.badgeClass}" style="font-size:10px;">${esc(se.mortalVerdict.badge)}</span></div>
            <div class="mono" style="font-size:16px;font-weight:800;margin:4px 0;">${se.mortalStones} owned + ${se.mortalBuyableStones} buyable = <span style="color:var(--status-pass);">${se.effectiveMortalStones}</span> <span class="muted-text" style="font-size:11px;font-weight:500;">(${se.mortalCoins.toLocaleString()} coins)</span></div>
            <div class="muted-text" style="font-size:11px;">${esc(se.mortalVerdict.text)}</div>
          </div>
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <div class="flex-between"><strong>Immortal Coins (50→Ess / 1k→Stone)</strong><span class="badge ${se.immortalVerdict.badgeClass}" style="font-size:10px;">${esc(se.immortalVerdict.badge)}</span></div>
            <div class="mono" style="font-size:16px;font-weight:800;margin:4px 0;">${se.immortalEssence} Ess + ${se.immortalConvertibleEssence} conv = <span style="color:var(--accent-gold);">${se.reachableImmortalEssence} Reachable</span></div>
            <div class="muted-text" style="font-size:11px;">${esc(se.immortalVerdict.text)}</div>
          </div>
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <div class="flex-between"><strong>Eternal Coins &amp; Where to Earn More</strong><span class="badge void" style="font-size:10px;">${se.reachableEternalEssence} Eternal Ess</span></div>
            <div class="mono" style="font-size:14px;font-weight:700;margin:4px 0;">${se.eternalEssence} Ess + ${se.eternalConvertibleEssence} conv (${se.eternalCoins.toLocaleString()} coins)</div>
            <div class="muted-text" style="font-size:11px;"><strong>Earn more today:</strong> ${se.earnSources.map(esc).join(" • ")}</div>
          </div>
        </div>

        ${se.offers.length > 0 ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Soul Merchant Offer</th><th>Stars</th><th>Price</th><th>Status</th><th>Decision</th></tr></thead>
              <tbody>
                ${se.offers.map(o => `
                  <tr class="${o.canBuyNow ? "highlight-row" : ""}">
                    <td><strong>${esc(o.name)}</strong> ${o.onWishlist ? `<span class="badge gold" style="font-size:9.5px;">WISHLIST</span>` : ""} ${o.isCore ? `<span class="badge pass" style="font-size:9.5px;">6★ CORE</span>` : o.ownedRank > 0 ? `<span class="badge info" style="font-size:9.5px;">Owned ${o.ownedRank}★</span>` : ""}</td>
                    <td class="num mono">${o.grade}★ ${o.perfect ? "Perfect" : "Split"}</td>
                    <td class="num mono">${o.price} ${esc(o.currencyLabel)}</td>
                    <td><span class="badge ${o.badgeClass}" style="font-size:10px;">${esc(o.action)}</span></td>
                    <td class="muted-text" style="font-size:11.5px;">${esc(o.advice)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<div class="muted-text" style="font-size:11.5px;">Open the Altar of Souls in Raid once per session to sync the live 6-hour Soul Merchant shelf &amp; your Wishlist${se.wishlist.length > 0 ? ` (Wishlist synced: ${se.wishlist.map(esc).join(", ")})` : ""}.</div>`}
      </div>
      `;
    })() : ""}
    ${plan.shopsAdvisor ? (() => {
      const sh = plan.shopsAdvisor;
      const m = sh.market;
      return `
      <div class="card section-gap">
        <div class="card-header">
          <div>
            <h2 class="card-title">Live Shops Hub — Marketplace Gear &amp; Champ Grader, Tag Bazaar &amp; Clan Shop</h2>
            <p class="card-subtitle">Inventory-aware buy/skip grading — Marketplace refreshes when opened after the 1h timer (${esc(m.nextRefreshText)})</p>
          </div>
          <div class="flex-row" style="gap:6px;">
            <span class="badge ${m.ancientsBought >= 5 ? "pass" : "gold"}">Market Ancients: ${m.ancientsBought}/5 mo</span>
            ${m.slotCount > 0 ? `<span class="badge ${m.slotCount >= 12 ? "pass" : "warn"}">Slots: ${m.slotCount}/12</span>` : ""}
          </div>
        </div>

        ${m.items.length > 0 ? `
          <div class="table-wrap" style="margin-bottom:12px;">
            <table>
              <thead><tr><th>Marketplace Item</th><th>Grade &amp; Potential</th><th>Price</th><th>Decision</th><th>Why (Inventory-Aware)</th></tr></thead>
              <tbody>
                ${m.items.map(it => `
                  <tr class="${it.mustBuy ? "highlight-row" : ""}">
                    <td>
                      <strong>${esc(it.label || it.kind)}</strong>
                      ${it.primary_stat ? `<div class="muted-text" style="font-size:10.5px;">Primary: <strong>${esc(it.primary_stat)}</strong>${(it.substats || []).length ? ` • Subs: ${esc(it.substats.join(", "))}` : ""}</div>` : ""}
                    </td>
                    <td>
                      <span class="badge ${it.grade === "S+" || it.grade === "S" ? "pass" : it.grade === "A" ? "gold" : it.grade === "B" ? "info" : "muted"} mono" style="font-size:10px;">${esc(it.grade)}</span>
                      <div class="muted-text" style="font-size:10.5px;">${esc(it.potential)}</div>
                    </td>
                    <td class="num mono">${(it.silver_price || 0).toLocaleString()}</td>
                    <td><span class="badge ${it.badgeClass}" style="font-size:10px;">${esc(it.action)}</span></td>
                    <td class="muted-text" style="font-size:11px;">${esc(it.reason)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<div class="muted-text" style="font-size:11.5px;margin-bottom:12px;">Open the Marketplace in Raid once after the 1h timer expires to populate &amp; grade every gear piece, champion, and shard on the live shelf.</div>`}

        <div class="grid-2" style="gap:10px;">
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <div class="flex-between" style="margin-bottom:6px;">
              <strong>Tag Arena Bazaar</strong>
              <span class="badge gold mono">${sh.bazaar.goldBars.toLocaleString()} Gold Bars</span>
            </div>
            <div style="display:grid;gap:6px;">
              ${sh.bazaar.items.map(b => `
                <div style="padding:6px 8px;border:1px solid var(--border);border-radius:5px;font-size:11.5px;">
                  <div class="flex-between" style="gap:6px;">
                    <strong>${esc(b.name)}</strong>
                    <span class="badge ${b.badgeClass}" style="font-size:9.5px;">${esc(b.status)}</span>
                  </div>
                  <div class="muted-text" style="font-size:10.5px;margin-top:2px;">${esc(b.cost)} — ${esc(b.note)}</div>
                </div>
              `).join("")}
            </div>
          </div>

          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <div class="flex-between" style="margin-bottom:6px;">
              <strong>Clan Shop (Weekly Tue 08:00 UTC)</strong>
              <span class="badge void mono">${sh.clanShop.clanGold.toLocaleString()} Clan Gold</span>
            </div>
            <div style="display:grid;gap:6px;">
              ${sh.clanShop.items.map(c => `
                <div style="padding:6px 8px;border:1px solid var(--border);border-radius:5px;font-size:11.5px;">
                  <div class="flex-between" style="gap:6px;">
                    <strong>${esc(c.name)}</strong>
                    <span class="badge ${c.badgeClass}" style="font-size:9.5px;">${esc(c.status)}</span>
                  </div>
                  <div class="muted-text" style="font-size:10.5px;margin-top:2px;">${esc(c.cost)} — ${esc(c.note)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
      `;
    })() : ""}
    ${renderBankSection("Soulstones, Soul Essence, Oils & Extracts", "Synced live from Raid — hold Soulstones, Prism Jewels & Oils for 2× / Soul Chase / Gear Ascension events", BANK_CATALOG.soulsAndAscension)}
    ${renderBankSection("Forge, Clan & Arena Materials", "Synced live from Raid (Magisteel, Corehammers, Mythical Dust, Clan Gold, Tag Arena Gold Bars, Classic Arena Gold Medals)", BANK_CATALOG.forgeAndClan)}

    <div class="flex-between section-gap">
      <span class="muted-text">Tip: Currencies, Shards, Tomes, Brews, Chickens, Potions &amp; Inbox Refills sync live from Raid — click <strong>Save Manual Bank Counts</strong> if you adjust Portal Bank or custom overrides.</span>
      <button class="btn btn-primary" id="btn-save-bank-bottom">Save Manual Bank Counts</button>
    </div>
  `;
}

// =========================================================================
// VIEW 2: FUSION READINESS AUDIT & MERCY TRACKER
// =========================================================================
function renderReadiness(plan) {
  const acc = store.db.account_snapshot;
  const pb = acc.portal_bank || {};
  const r = plan.readiness;

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Day-1 Fusion Readiness Gatekeeper (Go / No-Go Audit)</h2>
          <p class="card-subtitle">Never start a fusion gambling on Clan Boss RNG — finishing 8/16 rares yields zero copies while wiping reserves.</p>
        </div>
        <div class="flex-row">
          <label class="flex-row" style="font-size:12px;cursor:pointer;">
            <input type="checkbox" id="chk-fusion-committed" ${acc.fusion_committed ? "checked" : ""} />
            Committed to Current Fusion
          </label>
          <span class="badge ${r.verdictClass}" style="font-size:12px;padding:5px 12px;">${esc(r.verdict)}</span>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Resource Category</th>
              <th>Current Bank</th>
              <th>Minimum Viable</th>
              <th>Comfortable Target</th>
              <th>Delta vs Min</th>
              <th>Progress</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${r.checks.map(c => {
              if (c.unknown) {
                return `
                <tr>
                  <td>
                    <strong>${esc(c.label)}</strong>
                    <div class="muted-text">${esc(c.detail)}</div>
                  </td>
                  <td class="num muted-text"><strong>Unknown</strong></td>
                  <td class="num">${c.min.toLocaleString()} ${esc(c.unit)}</td>
                  <td class="num">${c.comfort.toLocaleString()} ${esc(c.unit)}</td>
                  <td class="num muted-text">—</td>
                  <td style="min-width:120px;">
                    <div class="progress-track"><div class="progress-fill muted" style="width:0%"></div></div>
                  </td>
                  <td><span class="badge muted">UNKNOWN (NOT SET)</span></td>
                </tr>
              `;
              }
              const pct = Math.min(100, Math.round((c.current / Math.max(1, c.min)) * 100));
              const cls = c.comfortable ? "pass" : c.passed ? "info" : "fail";
              return `
                <tr>
                  <td>
                    <strong>${esc(c.label)}</strong>
                    <div class="muted-text">${esc(c.detail)}</div>
                  </td>
                  <td class="num"><strong>${c.current.toLocaleString()} ${esc(c.unit)}</strong></td>
                  <td class="num">${c.min.toLocaleString()} ${esc(c.unit)}</td>
                  <td class="num">${c.comfort.toLocaleString()} ${esc(c.unit)}</td>
                  <td class="num" style="color:${c.delta >= 0 ? "var(--status-pass)" : "var(--status-fail)"}">
                    ${c.delta >= 0 ? "+" : ""}${c.delta.toLocaleString()}${c.unit === "M" ? "M" : ""}
                  </td>
                  <td style="min-width:120px;">
                    <div class="progress-track"><div class="progress-fill ${cls}" style="width:${pct}%"></div></div>
                  </td>
                  <td><span class="badge ${cls}">${c.comfortable ? "COMFORTABLE" : c.passed ? "PASS (TIGHT)" : "BELOW FLOOR"}</span></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    ${renderResourceTrendsCard(plan)}

    <div class="grid-2 section-gap">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Silver Burn &amp; +12/+15 Gear Backlog Forecast (vs. ${plan.silverForecast.floorM}M Floor)</h2>
            <p class="card-subtitle">Current: <strong class="mono">${plan.silverForecast.currentM}M</strong> • Need <strong class="mono">${plan.silverForecast.toFloorM}M</strong> (${plan.silverForecast.spider20ToFloorRuns.toLocaleString()} Spider 20 runs / ${plan.silverForecast.spider20ToFloorEnergy.toLocaleString()} E) to reach 25M floor</p>
          </div>
          <span class="badge ${plan.silverForecast.verdictClass}">${esc(plan.silverForecast.verdict)}</span>
        </div>
        <div class="flex-between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:8px 10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:12px;">
          <div class="flex-row" style="gap:8px;">
            <strong>+12/+15 5★–6★ Gear Backlog:</strong>
            <input type="number" id="inp-gear-backlog" min="0" max="1500" value="${plan.silverForecast.backlogPieces}" style="width:74px;padding:3px 6px;" />
            <span class="badge ${plan.silverForecast.backlogSyncedLive ? "pass" : "muted"}" style="font-size:10px;">${plan.silverForecast.backlogSyncedLive ? "LIVE • Direct Raid" : "MANUAL"}</span>
            <span class="muted-text">≈ <strong class="mono">${plan.silverForecast.backlogPts.toLocaleString()} GE pts</strong> (saves ~${plan.silverForecast.backlogSilverSavedM}M)</span>
          </div>
          <div class="flex-row" style="gap:6px;">
            <strong>Traditional Fusion Gate:</strong>
            <span class="badge ${plan.silverForecast.potionsFusionReady ? "pass" : "warn"}" style="font-size:10px;">
              ${plan.silverForecast.potionsFusionReady ? "POTIONS READY (+2.2M FEE)" : `POTIONS SHORT: ${esc(plan.silverForecast.missingKeeps.join(", ") || "Verify Bank")}`}
            </span>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Gear Enhancement Plan</th><th>Est. Net Burn</th><th>After Event</th><th>Status / Spider 20 Need</th></tr></thead>
            <tbody>
              ${plan.silverForecast.scenarios.map(s => `
                <tr>
                  <td><strong>${esc(s.label)}</strong></td>
                  <td class="num">~${s.costM}M</td>
                  <td class="num" style="color:${s.postSilverM >= plan.silverForecast.floorM ? "var(--status-pass)" : s.postSilverM >= 0 ? "var(--status-warn)" : "var(--status-fail)"}">${s.postSilverM}M</td>
                  <td>
                    ${s.staysAboveFloor
                      ? `<span class="badge pass">SAFE ABOVE FLOOR</span>`
                      : s.canAffordNow
                        ? `<span class="badge warn">BREACHES 25M FLOOR</span>`
                        : `<span class="badge fail">SHORT ${s.deficitToCoverM}M (${s.spider20Runs} S20 runs)</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          <div class="flex-between" style="flex-wrap:wrap;gap:8px;margin-top:8px;font-size:11px;">
            <div class="muted-text">
              <strong>Brew Efficiency (${plan.silverForecast.brews} Brews):</strong> 1–2 (3★) / 3–4 (4★) / 5–6 (5★) yields ~<strong class="mono">${plan.silverForecast.brewCtPtsMin.toLocaleString()}–${plan.silverForecast.brewCtPtsMax.toLocaleString()}</strong> CT pts.
            </div>
            <div class="flex-row" style="gap:6px;">
              <strong style="font-size:11px;">Dungeon Mode:</strong>
              <select id="sel-dungeon-mode" style="font-size:11px;padding:2px 6px;">
                <option value="auto" ${(plan.dungeonMode?.configured || "auto") === "auto" ? "selected" : ""}>Auto (Stage 20 in Rebuild/Fusion)</option>
                <option value="stage20" ${plan.dungeonMode?.configured === "stage20" ? "selected" : ""}>Force Normal Stage 20 (0.76 PPE)</option>
                <option value="hard" ${plan.dungeonMode?.configured === "hard" ? "selected" : ""}>Force Hard Dungeons (~0.68 PPE)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Mercy + 2× / 1+1 Extra Legendary Pull Planner</h2>
            <p class="card-subtitle">${esc(plan.pullPlanner.nextTwoXLabel)} • Combines live shard inventory, mercy distance &amp; hoard rules</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Shard</th><th>Owned</th><th>Mercy</th><th>Recommended Action</th></tr></thead>
            <tbody>
              ${plan.pullPlanner.plans.map(p => `
                <tr>
                  <td><strong>${esc(p.shard)}</strong></td>
                  <td class="num"><strong>${p.owned}</strong></td>
                  <td class="num">${p.mercy}/${p.trigger}</td>
                  <td><span class="badge ${p.badgeClass}">${esc(p.action)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="grid-2 section-gap">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Free Champion Chase "Portal Bank"</h2>
            <p class="card-subtitle">Guaranteed zero-shard CC points banked in Portal &amp; Vault: <strong class="mono" style="color:var(--status-pass);">${r.portalCcPoints.toLocaleString()} pts</strong></p>
          </div>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Affinity Fragment Legos (500 pts)</label>
            <input type="number" min="0" data-pb-field="leg_affinity" value="${pb.leg_affinity || 0}" />
          </div>
          <div class="field">
            <label>Void Fragment Legos (650 pts)</label>
            <input type="number" min="0" data-pb-field="leg_void" value="${pb.leg_void || 0}" />
          </div>
          <div class="field">
            <label>Affinity Fragment Epics (250 pts)</label>
            <input type="number" min="0" data-pb-field="epic_affinity" value="${pb.epic_affinity || 0}" />
          </div>
          <div class="field">
            <label>Void Fragment Epics (350 pts)</label>
            <input type="number" min="0" data-pb-field="epic_void" value="${pb.epic_void || 0}" />
          </div>
          <div class="field">
            <label>Broadmaw Ready to Fuse (350 pts)</label>
            <input type="number" min="0" data-pb-field="broadmaw_ready" value="${pb.broadmaw_ready || 0}" />
          </div>
          <div class="field">
            <label>Relickeeper Ready to Fuse (250 pts)</label>
            <input type="number" min="0" data-pb-field="relickeeper_ready" value="${pb.relickeeper_ready || 0}" />
          </div>
          <div class="field">
            <label>Auto-Pulled Prism Crystals (~300 pts)</label>
            <input type="number" min="0" data-pb-field="prism_crystals_banked" value="${Math.max(Number(pb.prism_crystals_banked || 0), Number(acc.prism_crystals || 0))}" />
          </div>
        </div>
        <div class="muted-text" style="margin-top:10px;">
          Tip: Let expiring Prism Crystals auto-summon and DO NOT open the Summon Pool tab until Champion Chase opens!
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Fusion Potion Buffer Audit</h2>
            <p class="card-subtitle">${(acc.potions_synced_live || acc.manual_bank_verified?.potions) ? "Void Keep ONLY opens Sundays — maintain permanent buffers off-season" : "Not entered yet — open Resource Bank tab to enter your real potion counts"}</p>
          </div>
          <button class="btn btn-sm" data-goto-tab="bank">Edit in Bank</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Keep</th><th>Lesser</th><th>Greater</th><th>Superior</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${Object.entries(POTION_TARGETS).map(([k, t]) => {
                const have = (acc.potions && acc.potions[k]) || { lesser: 0, greater: 0, superior: 0 };
                const entered = Boolean(acc.potions_synced_live || acc.manual_bank_verified?.potions);
                const ok = entered && have.lesser >= t.lesser && have.greater >= t.greater && have.superior >= t.superior;
                return `
                  <tr class="${k === "void" && !ok && entered ? "highlight-row" : ""}">
                    <td><strong style="text-transform:capitalize;">${k}</strong></td>
                    <td class="num">${entered ? have.lesser : "—"} / ${t.lesser}</td>
                    <td class="num">${entered ? have.greater : "—"} / ${t.greater}</td>
                    <td class="num">${entered ? have.superior : "—"} / ${t.superior}</td>
                    <td><span class="badge ${!entered ? "muted" : ok ? "pass" : (k === "void" ? "fail" : "warn")}">${!entered ? "NOT ENTERED" : ok ? "READY" : "FARM OFF-SEASON"}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    ${renderRepeatableCcFusionsCard(plan)}

    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Hidden Shard Mercy Tracker &amp; Progressive Chance Reality Check <span class="badge info" style="font-size:10px;margin-left:6px;">MANUAL ENTRY</span></h2>
          <p class="card-subtitle">Raid does not expose mercy pull counters in memory — track your pulls manually using the +1 / +10 buttons below after summoning.</p>
        </div>
        <span class="badge warn">30x Progressive in ~300 Lego pool = only ~9–10% conditional (~1% / Sacred)</span>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Shard &amp; Rarity</th>
              <th>Pulls Since Hit</th>
              <th>Mercy Trigger</th>
              <th>Current 1x / 2x Odds</th>
              <th>Quick Log</th>
              <th>F2P Deployment Rule</th>
            </tr>
          </thead>
          <tbody>
            ${MERCY_TABLE.map(m => {
              const count = acc[m.field] || 0;
              const over = Math.max(0, count - m.trigger);
              const bonus = over * m.bonusPerShard;
              const curr1x = Math.min(100, Number((m.baseRate + bonus).toFixed(2)));
              const curr2x = Math.min(100, Number((m.twoXRate + bonus).toFixed(2)));
              const pct = Math.min(100, Math.round((count / m.guaranteed1x) * 100));
              const inMercy = count >= m.trigger;
              const nearMercy = count >= m.alertAt;
              return `
                <tr class="${nearMercy ? "highlight-row" : ""}">
                  <td><strong>${esc(m.label)}</strong></td>
                  <td class="num" style="min-width:140px;">
                    <strong>${count}</strong> / ${m.guaranteed1x}
                    <div class="progress-track" style="margin-top:4px;">
                      <div class="progress-fill ${inMercy ? "gold" : nearMercy ? "warn" : "void"}" style="width:${pct}%"></div>
                    </div>
                  </td>
                  <td class="num">${m.trigger} (+${m.bonusPerShard}%/pull)</td>
                  <td class="num">
                    <span class="badge ${inMercy ? "gold" : "muted"}">${curr1x}% / ${curr2x}%</span>
                  </td>
                  <td>
                    <div class="flex-row">
                      <button class="btn btn-sm" data-mercy-add="${m.field}" data-delta="1">+1</button>
                      <button class="btn btn-sm" data-mercy-add="${m.field}" data-delta="10">+10</button>
                      <button class="btn btn-sm btn-danger" data-mercy-reset="${m.field}">Reset</button>
                    </div>
                  </td>
                  <td class="muted-text">${esc(m.rule)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// =========================================================================
// VIEW 3: DOOM TOWER SECRET ROOMS & PROGRESSION OVERRIDE EVALUATOR
// =========================================================================
function renderBlockers(plan) {
  const dt = plan.doomTower;
  const dtBoss = plan.dtBossSuggestions;
  const acc = store.db.account_snapshot;
  const reports = plan.blockerReports || [];
  if (activeBlockerIdx >= reports.length) activeBlockerIdx = 0;
  const report = reports[activeBlockerIdx];

  const renderBossTeamBlock = (bundle, headingLabel, badgeText, badgeCls) => {
    if (!bundle) return "";
    const b = bundle.boss;
    return `
      <div style="background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;">
        <div class="flex-between" style="gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <div>
            <span class="badge ${badgeCls}" style="font-size:10px;margin-right:6px;">${esc(badgeText)}</span>
            <strong style="font-size:14px;">${esc(headingLabel)}: F${bundle.floor} — ${esc(b.name)}</strong>
          </div>
        </div>
        <div class="muted-text" style="font-size:11.5px;margin-bottom:4px;"><strong>Mechanic:</strong> ${esc(b.mechanic)}</div>
        <div style="font-size:11.5px;color:var(--status-pass);margin-bottom:4px;"><strong>Counter Plan:</strong> ${esc(b.keyCounter)}</div>
        <div class="muted-text" style="font-size:11px;margin-bottom:10px;"><strong>Avoid:</strong> ${esc(b.avoid)}</div>
        <div style="display:grid;gap:8px;">
          ${(bundle.teams || []).map(tm => `
            <div style="border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px 10px;background:rgba(255,255,255,0.015);">
              <div class="flex-between" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                <div>
                  <strong style="font-size:12.5px;">${esc(tm.title)}</strong>
                  <div class="muted-text" style="font-size:11px;">${esc(tm.subtitle)}</div>
                </div>
                <span class="badge ${tm.readyCount === tm.members.length && tm.members.length > 0 ? "pass" : "warn"}" style="font-size:10px;">${esc(tm.verdict)}</span>
              </div>
              <div style="display:grid;gap:4px;">
                ${tm.members.length === 0
                  ? `<div class="muted-text" style="font-size:11.5px;">Sync your live Raid roster to generate personalized boss teams.</div>`
                  : tm.members.map(m => `
                    <div class="flex-between" style="gap:6px;flex-wrap:wrap;padding:4px 6px;border-radius:4px;background:rgba(255,255,255,0.025);font-size:11.5px;">
                      <div>
                        <strong>${esc(m.name)}</strong>
                        <span class="muted-text"> (${m.rank}★ L${m.level}${m.inVault ? " • Vault" : ""}) — ${esc(m.roleLabel)}</span>
                      </div>
                      <div class="flex-row" style="gap:4px;">
                        ${(m.flags || []).map(f => `<span class="badge ${f.cls}" style="font-size:9.5px;padding:1px 5px;">${esc(f.label)}</span>`).join("")}
                      </div>
                    </div>
                  `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  };

  const previewBundle = dtBossPreviewFloor
    ? (dtBoss?.schedule || []).find(s => s.floor === dtBossPreviewFloor) || null
    : null;

  const nextBossesCard = dtBoss ? `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Next Available Doom Tower Bosses &amp; Suggested Teams (${esc(dt.rotationName)})</h2>
          <p class="card-subtitle">Built dynamically from your synced roster + vaults with readiness flags — click any floor F10–F120 below to preview upcoming bosses</p>
        </div>
        <div class="flex-row" style="gap:6px;">
          ${dtBoss.nextNormal ? `<span class="badge info">Next Normal: F${dtBoss.nextNormal.floor} ${esc(dtBoss.nextNormal.boss.shortName)}</span>` : `<span class="badge pass">Normal 120/120 Cleared ✓</span>`}
          ${dtBoss.nextHard ? `<span class="badge void">Next Hard: F${dtBoss.nextHard.floor} ${esc(dtBoss.nextHard.boss.shortName)}</span>` : `<span class="badge pass">Hard 120/120 Cleared ✓</span>`}
        </div>
      </div>

      <div class="flex-row" style="gap:5px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="btn btn-xs ${!dtBossPreviewFloor ? "btn-primary" : ""}" data-dt-boss-floor="">Next Active Bosses</button>
        ${(dtBoss.schedule || []).map(s => {
          const isSel = dtBossPreviewFloor === s.floor;
          const marker = s.isNextHard ? " ★H" : (s.isNextNormal ? " ★N" : "");
          return `<button class="btn btn-xs ${isSel ? "btn-primary" : ""}" data-dt-boss-floor="${s.floor}" title="F${s.floor}: ${esc(s.boss.name)}">F${s.floor} ${esc(s.boss.shortName.split(" ")[0])}${marker}</button>`;
        }).join("")}
      </div>

      ${previewBundle
        ? renderBossTeamBlock(previewBundle, "Rotation Boss Preview", `F${previewBundle.floor} Preview`, "gold")
        : `<div class="${dtBoss.nextNormal && dtBoss.nextHard ? "grid-2" : ""}" style="gap:12px;">
            ${dtBoss.nextHard ? renderBossTeamBlock(dtBoss.nextHard, "Next Hard Boss", dt.ceilingActive ? `HARD WALL F${dtBoss.nextHard.floor}` : "NEXT HARD BOSS", "void") : ""}
            ${dtBoss.nextNormal ? renderBossTeamBlock(dtBoss.nextNormal, "Next Normal Boss", "NEXT NORMAL BOSS", "info") : ""}
            ${(!dtBoss.nextHard && !dtBoss.nextNormal) ? `<div class="alert pass"><div class="alert-title">Both Normal (120/120) and Hard (120/120) Cleared ✓</div><div class="alert-body">Click any floor F10–F120 above to inspect Silver Key boss-farm lineups.</div></div>` : ""}
          </div>`
      }
    </div>
  ` : "";

  const secretRoomsCard = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Doom Tower Progress &amp; Secret Rooms Tracker (${esc(dt.rotationName)})</h2>
          <p class="card-subtitle">${dt.syncedLive ? `<span class="badge pass" style="font-size:10px;margin-right:6px;">LIVE • Direct Raid</span>Rotation, Normal/Hard Floors, Keys &amp; Secret Rooms sync automatically from Raid 12.x!` : "Secret Rooms cost <strong>0 Gold Keys</strong> and earn Champion Fragments (3/room) for your Free Champion Chase Portal Bank."}</p>
        </div>
        <div class="flex-row">
          <span class="badge ${dt.normComplete ? "pass" : "info"}">Normal: ${dt.normFloor}/120</span>
          <span class="badge gold">Normal SR: ${dt.normCleared}/12 (${dt.normFragsThisCycle}/36 frags)</span>
          <span class="badge void">Hard: F${dt.hardFloor}/120 • SR: ${dt.hardCleared}/${dt.hardUnlocked} unlocked</span>
        </div>
      </div>

      <div class="form-grid" style="margin-bottom:14px;">
        <div class="field">
          <label>DT Rotation</label>
          <select id="sel-dt-rotation">
            <option value="1" ${dt.rotation === 1 ? "selected" : ""}>Rotation 1: Frost Spider (Sorath)</option>
            <option value="2" ${dt.rotation === 2 ? "selected" : ""}>Rotation 2: Eternal Dragon (Iragoth)</option>
            <option value="3" ${dt.rotation === 3 ? "selected" : ""}>Rotation 3: Dark Fae (Astranyx)</option>
          </select>
        </div>
        <div class="field">
          <label>Normal Floor Cleared (0–120)</label>
          <input type="number" id="inp-dt-norm-floor" min="0" max="120" value="${dt.normFloor}" />
        </div>
        <div class="field">
          <label>Hard Current Floor (0–120)</label>
          <input type="number" id="inp-dt-hard-floor" min="0" max="120" value="${dt.hardFloor}" />
        </div>
        <div class="field">
          <label>Today's Gold / Silver Keys (Max 10/day)</label>
          <div class="flex-row" style="flex-wrap:nowrap;gap:6px;">
            <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--accent-gold);">Gold
              <input type="number" id="inp-dt-gold-today" min="0" max="10" style="width:56px;" value="${Math.min(10, Math.max(0, acc.dt_gold_keys_today ?? 10))}" title="Gold Keys today (max 10, no rollover)" />
            </label>
            <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--text-secondary);">Silver
              <input type="number" id="inp-dt-silver-today" min="0" max="10" style="width:56px;" value="${Math.min(10, Math.max(0, acc.dt_silver_keys_today ?? 10))}" title="Silver Keys today (max 10, no rollover)" />
            </label>
          </div>
        </div>
        <div class="field">
          <label>Normal SR Champ &amp; Frags (/100)</label>
          <div class="flex-row" style="flex-wrap:nowrap;">
            <input type="text" id="inp-sr-norm-champ" value="${esc(dt.normalFragChamp && dt.normalFragChamp !== "Normal Secret Room Epic" ? dt.normalFragChamp : (dt.liveNormSr?.name || ""))}" placeholder="e.g. Archmage Hellmut" />
            <input type="number" id="inp-sr-norm-frags" min="0" max="100" value="${Number(dt.normalFrags || dt.liveNormSr?.fragments || 0)}" style="width:72px;" />
          </div>
        </div>
        <div class="field">
          <label>Hard SR Champ &amp; Frags (/100)</label>
          <div class="flex-row" style="flex-wrap:nowrap;">
            <input type="text" id="inp-sr-hard-champ" value="${esc(dt.hardFragChamp && dt.hardFragChamp !== "Hard Secret Room Legendary" ? dt.hardFragChamp : (dt.liveHardSr?.name || ""))}" placeholder="e.g. Urost the Soulcage" />
            <input type="number" id="inp-sr-hard-frags" min="0" max="100" value="${Number(dt.hardFrags || dt.liveHardSr?.fragments || 0)}" style="width:72px;" />
          </div>
        </div>
        <div class="field" style="display:flex;align-items:flex-end;">
          <button class="btn btn-primary" id="btn-save-dt-meta" style="width:100%;">Save DT Progress</button>
        </div>
      </div>

      <div class="alert ${dt.ceilingActive ? "pass" : "info"}" style="margin-bottom:14px;">
        <div class="flex-between" style="gap:10px;flex-wrap:wrap;">
          <div>
            <div class="alert-title">${dt.ceilingActive ? `Hard F${dt.hardFloor} Progression Ceiling Active ✓ (Gold Keys Paused Until Rotation Reset)` : "Stuck on a Hard Boss with Normal 120/120 Cleared?"}</div>
            <div class="alert-body">${dt.ceilingActive
              ? `Gold Keys are paused from your daily Top 3 and Daily Reset alerts until Doom Tower resets (${esc((dt.ceilingUntilUtc || "next rotation").slice(0, 10))} UTC) or you climb past F${dt.hardFloor}. Silver Keys &amp; Secret Rooms stay active.`
              : "Mark your current floor as your rotation ceiling so unspendable Gold Keys stop showing up in your Top 3 until Doom Tower resets (automatically resumes on rotation reset or if you beat the floor!)."}</div>
          </div>
          <button class="btn btn-sm ${dt.ceilingActive ? "" : "btn-primary"}" data-toggle-dt-ceiling>
            ${dt.ceilingActive ? "Resume Climbing" : `Mark F${dt.hardFloor} Ceiling Until Reset`}
          </button>
        </div>
      </div>

      <div class="grid-2">
        <div style="background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;">
          <div class="flex-between" style="margin-bottom:8px;">
            <div>
              <strong>Normal Secret Rooms (${dt.normCleared} / 12 Cleared)</strong>
              <div class="muted-text">${dt.normUnlocked}/12 unlocked • <strong style="color:var(--status-pass);">${dt.normReadyNow} ready to clear now</strong> (from synced roster)</div>
            </div>
            <div class="flex-row">
              <button class="btn btn-sm" data-sr-bulk="normal" data-sr-action="all">Check All</button>
              <button class="btn btn-sm" data-sr-bulk="normal" data-sr-action="none">Reset</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
            ${dt.normalRooms.map(r => {
              const el = r.eligibility;
              const champList = (el?.champions || []).slice(0, 5).map(c => `${c.name} (${c.rank}★)`).join(", ");
              return `
              <label class="task-item ${r.cleared ? "done" : ""}" style="margin:0;padding:7px 9px;cursor:pointer;${!r.unlocked ? "opacity:0.45;" : ""}">
                <input type="checkbox" data-sr-toggle="normal" data-sr-id="${r.id}" ${r.cleared ? "checked" : ""} />
                <div class="task-body">
                  <div class="flex-between">
                    <span style="font-weight:700;font-size:12px;">SR ${r.room} (F${r.unlockFloor})</span>
                    <div class="flex-row" style="gap:4px;">
                      ${el?.supported ? `<span class="badge ${el.badgeClass}" style="font-size:9px;padding:1px 5px;" title="${esc(champList || "No Lvl 50+ champions match")}">${esc(el.badgeText)}</span>` : ""}
                      <span class="badge ${r.cleared ? "pass" : r.unlocked ? "gold" : "muted"}" style="font-size:9px;padding:1px 5px;">
                        ${r.cleared ? "DONE" : r.unlocked ? "OPEN" : "LOCKED"}
                      </span>
                    </div>
                  </div>
                  <div class="muted-text" style="font-size:11px;">${esc(r.condition)}</div>
                  ${el?.supported ? `<div class="sr-elig-champs">${champList ? `<strong>Roster:</strong> ${esc(champList)}${el.countTotal > 5 ? ` +${el.countTotal - 5} more` : ""}` : "<em>0 synced Lvl 50+ champs match</em>"}</div>` : ""}
                </div>
              </label>
            `;
            }).join("")}
          </div>
        </div>

        <div style="background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;">
          <div class="flex-between" style="margin-bottom:8px;">
            <div>
              <strong>Hard Secret Rooms (${dt.hardCleared} / 12 Cleared)</strong>
              <div class="muted-text">${dt.hardUnlocked}/12 unlocked (up to F${dt.hardFloor}) • <strong style="color:var(--status-pass);">${dt.hardReadyNow} ready/viable now</strong></div>
            </div>
            <div class="flex-row">
              <button class="btn btn-sm" data-sr-bulk="hard" data-sr-action="unlocked">Check Unlocked</button>
              <button class="btn btn-sm" data-sr-bulk="hard" data-sr-action="none">Reset</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
            ${dt.hardRooms.map(r => {
              const el = r.eligibility;
              const champList = (el?.champions || []).slice(0, 5).map(c => `${c.name} (${c.rank}★)`).join(", ");
              return `
              <label class="task-item ${r.cleared ? "done" : ""}" style="margin:0;padding:7px 9px;cursor:pointer;${!r.unlocked ? "opacity:0.45;" : ""}">
                <input type="checkbox" data-sr-toggle="hard" data-sr-id="${r.id}" ${r.cleared ? "checked" : ""} />
                <div class="task-body">
                  <div class="flex-between">
                    <span style="font-weight:700;font-size:12px;">SR ${r.room} (F${r.unlockFloor})</span>
                    <div class="flex-row" style="gap:4px;">
                      ${el?.supported ? `<span class="badge ${el.badgeClass}" style="font-size:9px;padding:1px 5px;" title="${esc(champList || "No Lvl 50+ champions match")}">${esc(el.badgeText)}</span>` : ""}
                      <span class="badge ${r.cleared ? "pass" : r.unlocked ? "void" : "muted"}" style="font-size:9px;padding:1px 5px;">
                        ${r.cleared ? "DONE" : r.unlocked ? "OPEN" : `F${r.unlockFloor}+`}
                      </span>
                    </div>
                  </div>
                  <div class="muted-text" style="font-size:11px;">${esc(r.condition)}</div>
                  ${el?.supported ? `<div class="sr-elig-champs">${champList ? `<strong>Roster:</strong> ${esc(champList)}${el.countTotal > 5 ? ` +${el.countTotal - 5} more` : ""}` : "<em>0 synced Lvl 50+ champs match</em>"}</div>` : ""}
                </div>
              </label>
            `;
            }).join("")}
          </div>
        </div>
      </div>
    </div>
  `;

  const wallTrackerCard = `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Account Progression Wall Tracker (Attempts, Teams &amp; Missing Pieces)</h2>
          <p class="card-subtitle">Track any boss or dungeon wall — marking a wall <strong>WAIT</strong> silences urgent alerts while you build depth</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Wall / Content</th>
              <th>Status</th>
              <th>Current / Test Team</th>
              <th>Missing Stat / Piece</th>
              <th>Attempts</th>
            </tr>
          </thead>
          <tbody>
            ${(store.db.account_walls || []).length === 0 ? `<tr><td colspan="5" class="muted-text">No walls logged yet — add any boss or dungeon bottleneck below!</td></tr>` : ""}
            ${(store.db.account_walls || []).map((w, idx) => `
              <tr>
                <td><strong>${esc(w.name)}</strong><div class="muted-text" style="font-size:11px;">${esc(w.notes || "")}</div></td>
                <td>
                  <button class="btn btn-sm" data-wall-status="${idx}">
                    <span class="badge ${w.status === "SOLVED" ? "pass" : w.status === "WAIT" ? "muted" : "warn"}">${esc(w.status)}</span>
                  </button>
                </td>
                <td style="font-size:12px;">${esc(w.team)}</td>
                <td style="font-size:12px;color:var(--text-secondary);">${esc(w.missing)}</td>
                <td class="num">
                  <div class="flex-row" style="gap:4px;">
                    <strong>${w.attempts || 0}</strong>
                    <button class="btn btn-xs" data-wall-attempt="${idx}">+1</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <div class="form-grid" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
        <div class="field"><label>New Wall / Content</label><input type="text" id="inp-wall-name" placeholder="e.g. Dragon 20 / Hydra Normal / DT Boss" /></div>
        <div class="field"><label>Current / Test Team</label><input type="text" id="inp-wall-team" placeholder="e.g. Starter, Warmaiden, Apothecary..." /></div>
        <div class="field"><label>Missing Stat / Unlock</label><input type="text" id="inp-wall-missing" placeholder="e.g. Need 200 ACC or Lifesteal gear" /></div>
        <div class="field" style="display:flex;align-items:flex-end;">
          <button class="btn btn-sm btn-primary" id="btn-add-wall" style="width:100%;">+ Log Wall</button>
        </div>
      </div>
    </div>
  `;

  if (!report) return secretRoomsCard + nextBossesCard + wallTrackerCard;
  const b = report.blocker;
  const ev = report.eval;
  const bpData = plan.borgothPlan;
  const bps = bpData?.blueprints || [];
  if (selectedBorgothBp >= bps.length) selectedBorgothBp = 0;
  const activeBp = bps[selectedBorgothBp];

  const directSyncLocal = bpData?.assets?.synced_utc
    ? new Date(bpData.assets.synced_utc).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "Unknown";

  const borgothRecommenderCard = bpData && bps.length > 0 ? `
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Live Borgoth Hard F50 Team Recommender (${bpData.rosterCount} Synced Champs • ${bpData.level60Count}×6★)</h2>
          <p class="card-subtitle">Gear &amp; stats last synced directly from Raid at <strong>${esc(directSyncLocal)}</strong> (auto-refreshes every 60s, or click <strong>Sync Now</strong> anytime)</p>
        </div>
        <div class="flex-row">
          <button class="btn btn-primary btn-sm" id="btn-borgoth-sync-now" ${mcpStatus.syncing ? "disabled" : ""}>${mcpStatus.syncing ? "Syncing..." : "Sync Gear & Stats Now"}</button>
          <span class="badge ${bpData.assets.has_golden_elixir ? "gold" : "muted"}">Golden Elixir: ${bpData.assets.has_golden_elixir ? "OWNED" : "No"}</span>
          <span class="badge ${(bpData.assets.lifedrain_relics || []).length > 0 ? "pass" : "muted"}">Lifedrain: ${(bpData.assets.lifedrain_relics || []).length > 0 ? esc(bpData.assets.lifedrain_relics[0]) : "None"}</span>
          <span class="badge ${(bpData.assets.bloodshield_pieces || 0) > 0 ? "info" : "muted"}">Bloodshield: ${bpData.assets.bloodshield_pieces || 0} pc</span>
        </div>
      </div>

      <div class="flex-row" style="margin-bottom:12px;">
        ${bps.map((bp, idx) => `
          <button class="btn btn-sm ${idx === selectedBorgothBp ? "btn-primary" : ""}" data-select-bp="${idx}">
            ${esc(bp.title.split(":")[0])} — ${esc(bp.badge)}
          </button>
        `).join("")}
      </div>

      ${activeBp ? `
        <div class="blueprint-card ${selectedBorgothBp === 0 ? "recommended" : ""}">
          <div class="flex-between" style="margin-bottom:6px;">
            <div>
              <strong style="font-size:14px;">${esc(activeBp.title)}</strong>
              <div class="muted-text" style="margin-top:2px;">${esc(activeBp.summary)}</div>
            </div>
            <span class="badge ${activeBp.badgeClass}">${esc(activeBp.costTier)}</span>
          </div>

          ${(activeBp.speedGapWarnings || []).map(w => `
            <div class="alert fail" style="margin:8px 0;">
              <div class="alert-title">Speed-Gap Detector Alert</div>
              <div class="alert-body">${esc(w)}</div>
            </div>
          `).join("")}

          <div class="member-grid">
            ${activeBp.members.map(m => `
              <div class="member-card">
                <div class="flex-between">
                  <strong style="font-size:13px;">${esc(m.name)}</strong>
                  <span class="badge ${m.affinityVsForce === "STRONG" ? "pass" : m.affinityVsForce === "WEAK" ? "warn" : "muted"}" style="font-size:10px;padding:1px 6px;">
                    ${esc(m.affinity)} ${m.affinityVsForce === "STRONG" ? "▲" : m.affinityVsForce === "WEAK" ? "▼" : ""}
                  </span>
                </div>
                <div style="font-size:11px;color:var(--accent-gold);font-weight:700;">${esc(m.roleLabel)} • ${m.rank}★ Lvl ${m.level}</div>
                ${m.stats && m.stats.spd !== null ? `<div class="mono muted-text" style="font-size:10px;">SPD ${m.stats.spd} • HP ${Number(m.stats.hp || 0).toLocaleString()} • DEF ${Number(m.stats.def || 0).toLocaleString()} • RES ${m.stats.res ?? "-"} • ACC ${m.stats.acc ?? "-"}</div>` : ""}
                <div class="muted-text" style="font-size:11px;">${esc(m.kit)}</div>
                ${m.relicTip ? `<div style="font-size:11px;color:var(--status-info);">Tip: ${esc(m.relicTip)}</div>` : ""}
                <div class="flex-row" style="gap:4px;margin-top:3px;">
                  ${m.gaps.map(g => `<span class="stat-chip ${g.ok ? "ok" : "gap"}">${g.ok ? "✓ " : "△ "}${esc(g.label)}</span>`).join("")}
                </div>
              </div>
            `).join("")}
          </div>

          <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);">
            <strong style="font-size:12px;color:var(--text-secondary);">Step-by-Step Execution Checklist:</strong>
            <ol style="margin:6px 0 0;padding-left:18px;font-size:12px;color:var(--text-secondary);">
              ${activeBp.turnPlan.map(step => `<li style="margin-bottom:3px;">${esc(step)}</li>`).join("")}
            </ol>
          </div>
        </div>
      ` : ""}
    </div>
  ` : "";

  return `
    ${secretRoomsCard}
    ${nextBossesCard}
    ${wallTrackerCard}
    ${borgothRecommenderCard}

    ${reports.length > 1 ? `
      <div class="flex-row section-gap">
        ${reports.map((rep, idx) => `
          <button class="btn btn-sm ${idx === activeBlockerIdx ? "btn-primary" : ""}" data-switch-blocker="${idx}">
            ${esc(rep.blocker.mode)}: ${esc(rep.blocker.stage_name)}
          </button>
        `).join("")}
      </div>
    ` : ""}

    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Progression Blocker Evaluator: ${esc(b.stage_name)}</h2>
          <p class="card-subtitle">Affinity: ${esc(b.affinity || "N/A")} • Cycle ends ${esc((b.cycle_end_utc || "").slice(0, 10))} UTC (${esc(ev.daysLeftText)} left)</p>
        </div>
        <span class="badge ${ev.allGatesPass ? "pass" : "warn"}" style="font-size:12px;padding:5px 12px;">
          ${ev.allGatesPass ? "ALL 5 GATES PASS — AUTHORIZED" : "GATE BLOCKED — EXHAUST TIER 0 FIRST"}
        </span>
      </div>

      <div class="alert ${dt.normComplete ? "fail" : "warn"}" style="margin-bottom:14px;">
        <div class="alert-title">${dt.normComplete ? "DT Normal Complete (120/120) — Gold Keys Cannot Divert to Normal" : "Zero-Gold-Key-Leak Protocol"}</div>
        <div class="alert-body">${esc(ev.zeroKeyLeakAdvice)}</div>
      </div>

      <div class="grid-4">
        <div class="kpi-card">
          <div class="kpi-label">Today's Gold Keys (Max 10 — No Rollover)</div>
          <div class="kpi-value num">${ev.goldKeysToday} / 10 <span style="font-size:12px;color:var(--text-muted);">(${ev.keysIncludingToday} max climbable)</span></div>
          <div class="kpi-foot">+ ${ev.fullDaysAfterToday} future resets × 10/day vs ${ev.floorsRemaining} Hard floors left (F${b.current_floor}–F${b.target_floor})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Unlocked Value (1 Cycle)</div>
          <div class="kpi-value num" style="color:var(--status-pass);">${ev.singleCycleUnlockedGemEq.toLocaleString()} gem-eq</div>
          <div class="kpi-foot">Annual (${b.rotations_per_year || 4} Rotations): ${ev.annualUnlockedGemEq.toLocaleString()} gem-eq</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Realistic Reachable Floor</div>
          <div style="margin-top:6px;">
            <select id="sel-reachable-floor">
              <option value="50" ${b.realistic_reachable_floor === 50 ? "selected" : ""}>F50 Only (Stall at F60 Agreth — 150 gem-eq)</option>
              <option value="99" ${b.realistic_reachable_floor === 99 ? "selected" : ""}>F50–F99 (Stall at F100 Borgoth — 1,730 gem-eq)</option>
              <option value="120" ${b.realistic_reachable_floor === 120 ? "selected" : ""}>F50–F120 Full Clear (4,540 gem-eq incl. 2 Sacreds)</option>
            </select>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Live Event Tailwind</div>
          <div style="margin:6px 0;">
            <span class="badge ${plan.overlaps.hasActiveGE ? "pass" : "muted"}">GE: ${plan.overlaps.hasActiveGE ? "LIVE (0% Penalty)" : "OFF"}</span>
            <span class="badge ${plan.overlaps.hasActiveCT ? "pass" : "muted"}">CT: ${plan.overlaps.hasActiveCT ? "LIVE (0% Penalty)" : "OFF"}</span>
          </div>
          <div class="kpi-foot">Active CT/GE cancels off-event forgone penalty!</div>
        </div>
      </div>
    </div>

    <div class="grid-2 section-gap">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Step-by-Step Tier 0 Workflow (0 Silver — Gate 1)</h2>
            <p class="card-subtitle">Complete all zero-cost checks using Permanent Free Gear Removal + Saved Gear Presets</p>
          </div>
        </div>

        <div class="task-item">
          <input type="checkbox" data-gate-chk="gear_preset_saved" ${b.gates?.gear_preset_saved ? "checked" : ""} />
          <div class="task-body">
            <div class="task-title">1. Save Current Clan Boss / Hydra / Arena Gear Presets (Free)</div>
            <div class="task-reason">Save in-game presets before swapping gear so every core team restores cleanly in 1 click.</div>
          </div>
        </div>
        <div class="task-item">
          <input type="checkbox" data-gate-chk="hh_solo_checked" ${b.gates?.hh_solo_checked ? "checked" : ""} />
          <div class="task-body">
            <div class="task-title">2. Query HellHades Team Suggestions ("Solo Only" + "6★ Ascended")</div>
            <div class="task-reason">Check existing 6★ soloers: Mithrala (A1-only), Orn, Toragi, Venomage, Vergis, Urost, Teodor.</div>
          </div>
        </div>
        <div class="task-item">
          <input type="checkbox" data-gate-chk="bloodshield_relics_checked" ${b.gates?.bloodshield_relics_checked ? "checked" : ""} />
          <div class="task-body">
            <div class="task-title">3. Equip Bloodshield Ring + Golden Elixir / Lifedrain Gemstone (Min Gear Lvl 12)</div>
            <div class="task-reason">
              Set Include Equipped = ON, Min Level = 12 (0 silver spent). Targets: ${esc(b.benchmarks?.spd || "")}, ${esc(b.benchmarks?.res || "")}, ${esc(b.benchmarks?.ehp || "")}.
              ${store.db.live_borgoth_assets ? `<br/><strong style="color:var(--status-pass);">Live Detected Assets:</strong> Bloodshield pieces: <strong>${store.db.live_borgoth_assets.bloodshield_pieces}</strong> • Golden Elixir: <strong>${store.db.live_borgoth_assets.has_golden_elixir ? "OWNED" : "No"}</strong> • Lifedrain: <strong>${(store.db.live_borgoth_assets.lifedrain_relics || []).join(", ") || "None"}</strong>` : ""}
            </div>
          </div>
        </div>
        <div class="task-item">
          <input type="checkbox" data-gate-chk="gate1_zero_cost_exhausted" ${b.gates?.gate1_zero_cost_exhausted ? "checked" : ""} />
          <div class="task-body">
            <div class="task-title">4. Confirm Zero-Cost Attempts Exhausted (Unlocks Tiers 2–5 Evaluation)</div>
            <div class="task-reason">Check only after confirming existing 6★ swaps fell short. Remember: failed attempts cost 0 Gold Keys!</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Five-Gate Verdict &amp; Hard Gold Key Cutoffs</h2>
            <p class="card-subtitle">Selected Spend Tier: <strong>${esc(ev.selectedTier.id)}</strong></p>
          </div>
          <label class="flex-row" style="font-size:12px;">
            <input type="checkbox" id="chk-dt-norm-done" ${dt.normComplete ? "checked" : ""} />
            DT Normal 120/120 Done
          </label>
        </div>

        ${ev.fiveGates.map(g => `
          <div class="gate-row">
            <div>
              <strong>Gate ${g.gate}: ${esc(g.name)}</strong>
              <div class="muted-text">${esc(g.detail)}</div>
            </div>
            <span class="badge ${g.passed ? "pass" : "fail"}">${g.passed ? "PASS" : "FAIL"}</span>
          </div>
        `).join("")}

        <div style="margin-top:14px;">
          <strong style="font-size:12px;color:var(--text-secondary);">Rotation 1 Hard Floor Cutoffs (from Floor ${b.current_floor || 50}):</strong>
          <div class="table-wrap" style="margin-top:6px;">
            <table>
              <thead><tr><th>Milestone</th><th>Keys Needed</th><th>Last Clear Date (UTC)</th><th>Status</th></tr></thead>
              <tbody>
                ${ev.cutoffs.map(c => `
                  <tr>
                    <td>${esc(c.reward)}</td>
                    <td class="num">${c.keysNeeded}</td>
                    <td class="num">${esc(c.cutoffUtc)}</td>
                    <td><span class="badge ${c.status === "REACHABLE" ? "pass" : c.status === "TODAY ONLY" ? "warn" : "fail"}">${esc(c.status)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Tier 0–5 Escalation Payback Matrix (Click a Row to Evaluate)</h2>
          <p class="card-subtitle">Conservative F2P Gem-Equivalents: 130 E = 40 Gems • 1M Silver = 98.5 Gems • Sacred = 800 • Void = 220 • Leg Tome = 650 • 5★ Chicken = 400</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Spend Tier</th>
              <th>Direct Cost</th>
              <th>Forgone Penalty</th>
              <th>Effective Cost</th>
              <th>1-Cycle Payback</th>
              <th>Annual Payback</th>
              <th>Five-Gate Verdict</th>
            </tr>
          </thead>
          <tbody>
            ${ev.tiers.map(t => `
              <tr class="${t.id === ev.selectedTier.id ? "highlight-row" : ""}" style="cursor:pointer;" data-select-tier="${t.id}">
                <td>
                  <strong>${esc(t.name)}</strong>
                  <div class="muted-text">${esc(t.note)}</div>
                </td>
                <td class="num">${t.directCost.toLocaleString()}</td>
                <td class="num">${t.forgonePenalty.toLocaleString()}</td>
                <td class="num"><strong>${t.effectiveCost.toLocaleString()}</strong></td>
                <td class="num"><strong>${t.payback1Rot === Infinity ? "∞" : t.payback1Rot + "x"}</strong></td>
                <td class="num">${t.paybackAnnual === Infinity ? "∞" : t.paybackAnnual + "x"}</td>
                <td><span class="badge ${t.verdictClass}">${esc(t.verdict)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Log Another Progression Blocker</h2>
          <p class="card-subtitle">Track additional bottlenecks (e.g., Hydra Brutal, Iron Twins 15, Fire Knight Hard, Secret Room wall)</p>
        </div>
      </div>
      <div class="form-grid">
        <div class="field"><label>Game Mode</label><input type="text" id="new-blk-mode" placeholder="e.g. Hydra / Sand Devil / DT SR" /></div>
        <div class="field"><label>Blocker Stage / Boss</label><input type="text" id="new-blk-stage" placeholder="e.g. Iron Twins Void Stage 15" /></div>
        <div class="field"><label>Cycle End UTC (Optional)</label><input type="text" id="new-blk-end" value="${esc(acc.dt_cycle_end_utc || "2027-01-05T00:00:00Z")}" /></div>
        <div class="field"><label>Notes / Missing Piece</label><input type="text" id="new-blk-notes" placeholder="e.g. Need Geomancer booked or higher RES" /></div>
        <div class="field" style="display:flex;align-items:flex-end;">
          <button class="btn btn-primary" id="btn-add-blocker" style="width:100%;">+ Add Blocker</button>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// VIEW 4: UTC CLOCKS & DYNAMIC EVENTS
// =========================================================================
function renderSchedule(plan) {
  const simVal = store.db.settings?.simulated_utc || "";
  const yamlStr = eventsToYaml(store.db.calendar_events);
  const evCatBadge = (cat) => {
    const c = String(cat || "EVENT").toUpperCase();
    if (c === "DT_TOURNEY") return { txt: "DUNGEON TOURNEY", cls: "gold" };
    if (c === "GEAR_HUNTERS") return { txt: "GEAR HUNTERS", cls: "pass" };
    if (c === "GEAR_ENHANCE") return { txt: "GEAR ENHANCEMENT", cls: "info" };
    if (c === "SOUL_EVENT") return { txt: "SOUL EVENT", cls: "void" };
    if (c === "CHAMP_TRAIN") return { txt: "CHAMP TRAINING", cls: "pass" };
    if (c === "CHAMP_CHASE") return { txt: "CHAMP CHASE", cls: "gold" };
    if (c === "SUMMON_RUSH") return { txt: "SUMMON RUSH", cls: "fail" };
    if (c === "CVC_PR") return { txt: "PR CvC", cls: "pass" };
    if (c === "CVC_NONPR") return { txt: "NON-PR CvC", cls: "muted" };
    if (c === "ASCENSION_TOURNEY") return { txt: "ASCENSION", cls: "info" };
    if (c === "ARENA_TOURNEY") return { txt: "ARENA", cls: "muted" };
    return { txt: c.replace(/_/g, " "), cls: "muted" };
  };
  const activeEvs = plan.overlaps?.active || [];
  const upcomingEvs = [...(plan.overlaps?.upcoming48h || []), ...(plan.overlaps?.future || [])];

  return `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Active &amp; Upcoming Rotating Events &amp; Tournaments</h2>
          <p class="card-subtitle">Live in-game Raid events &amp; tournaments merged with your custom YAML schedule — feeds the Double-Dip Radar &amp; Energy Sink automatically</p>
        </div>
        <div class="flex-row" style="gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="badge ${activeEvs.length > 0 ? "pass" : "muted"}">${activeEvs.length} Active Now</span>
          <span class="badge ${upcomingEvs.length > 0 ? "info" : "muted"}">${upcomingEvs.length} Upcoming</span>
          ${(plan.overlaps?.hasActiveCvcPr || plan.overlaps?.hasActiveCvcNonPr) ? `
            ${plan.overlaps.liveCvcPts !== null ? `
              <span class="badge ${plan.overlaps.autoCvcMinReached ? "pass" : "info"} mono" title="Synced directly from live Raid CvC personal score">
                CvC: ${Number(plan.overlaps.liveCvcPts).toLocaleString()} pts
              </span>
            ` : ""}
            <label class="flex-row muted-text" style="gap:4px;font-size:11.5px;">
              <span>Clan Min:</span>
              <input type="number" id="inp-cvc-clan-min" min="0" step="5000" value="${Number(plan.overlaps.cvcClanMinPts ?? 50000)}" style="width:94px;padding:3px 6px;font-size:12px;" title="Auto-completes CvC focus once your live CvC personal points reach this target" />
            </label>
            ${plan.overlaps.autoCvcMinReached ? `
              <span class="badge pass">CvC Clan Min ✓ (AUTO)</span>
            ` : `
              <button class="btn btn-xs ${plan.overlaps.cvcMinReached ? "" : "btn-primary"}" data-toggle-cvc-min>
                ${plan.overlaps.cvcMinReached ? "CvC Clan Min ✓ (Undo)" : "Mark CvC Clan Min Reached ✓"}
              </button>
            `}
          ` : ""}
        </div>
      </div>

      ${activeEvs.length > 0 ? `
        <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--status-pass);margin-bottom:6px;">Live Right Now</div>
        <div class="grid-2" style="gap:8px;margin-bottom:${upcomingEvs.length > 0 ? "14px" : "0"};">
          ${activeEvs.map(ev => {
            const b = evCatBadge(ev.category);
            return `
              <div style="padding:10px 12px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
                <div class="flex-between" style="gap:8px;align-items:flex-start;">
                  <strong style="font-size:13px;min-width:0;flex:1;">${esc(ev.name)}</strong>
                  <div class="flex-row" style="gap:4px;flex-shrink:0;white-space:nowrap;">
                    <span class="badge ${b.cls}" style="font-size:10px;">${esc(b.txt)}</span>
                    ${ev.source === "live_raid" ? `<span class="badge pass" style="font-size:9.5px;">LIVE</span>` : ""}
                  </div>
                </div>
                <div class="flex-between muted-text" style="font-size:11.5px;margin-top:5px;">
                  <span>Ends in <strong style="color:var(--accent-gold);">${esc(formatDuration(ev.msLeft))}</strong></span>
                  <span class="mono">${esc(String(ev.end_utc || "").slice(0, 16).replace("T", " "))} UTC</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : `<div class="muted-text" style="margin-bottom:${upcomingEvs.length > 0 ? "10px" : "0"};">No active rotating events synced yet — launch Raid &amp; click <strong>Sync Now</strong> (or paste upcoming events in the YAML editor below).</div>`}

      ${upcomingEvs.length > 0 ? `
        <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--text-secondary);margin-bottom:6px;">Upcoming Events &amp; Tournaments</div>
        <div class="grid-2" style="gap:8px;">
          ${upcomingEvs.slice(0, 8).map(ev => {
            const b = evCatBadge(ev.category);
            return `
              <div style="padding:9px 11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);opacity:0.9;">
                <div class="flex-between" style="gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:12.5px;">${esc(ev.name)}</strong>
                  <span class="badge ${b.cls}" style="font-size:10px;">${esc(b.txt)}</span>
                </div>
                <div class="flex-between muted-text" style="font-size:11.5px;margin-top:4px;">
                  <span>Starts in <strong>${esc(formatDuration(ev.msUntilStart))}</strong></span>
                  <span class="mono">${esc(String(ev.start_utc || "").slice(0, 16).replace("T", " "))} UTC</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}
    </div>

    ${(plan.eventRestrictedTeams || []).length > 0 ? `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Event-Restricted &amp; Affinity-Aware Team Suggestions</h2>
            <p class="card-subtitle">Automatically filters your live roster by active tournament restrictions (e.g., Epics Only) and weights Strong vs. Weak affinity against the selected dungeon stage</p>
          </div>
          <span class="badge pass">${plan.eventRestrictedTeams.length} Live Tournament${plan.eventRestrictedTeams.length > 1 ? "s" : ""}</span>
        </div>
        <div style="display:grid;gap:14px;">
          ${plan.eventRestrictedTeams.map(et => `
            <div style="padding:12px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
              <div class="flex-between" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <div>
                  <strong style="font-size:13.5px;">${esc(et.eventName)}</strong>
                  <div class="flex-row" style="gap:5px;flex-wrap:wrap;margin-top:4px;">
                    <span class="badge gold" style="font-size:10px;">${esc(et.dungeonLabel)}</span>
                    <span class="badge void" style="font-size:10px;">${esc(et.restrictionLabel)}</span>
                    <span class="badge info" style="font-size:10px;">${et.eligibleSixStars}×6★ / ${et.eligibleCount} Eligible Champs</span>
                  </div>
                </div>
                <label class="flex-row muted-text" style="gap:6px;font-size:11.5px;">
                  <span>Target Stage:</span>
                  <select data-event-stage-select="${esc(et.eventKey)}" style="width:210px;padding:4px 8px;font-size:12px;">
                    ${(et.stageOptions || []).map(st => `
                      <option value="${esc(st.id)}" ${st.id === et.stageSpec.id ? "selected" : ""}>${esc(st.label)} (${esc(st.affinity)})</option>
                    `).join("")}
                  </select>
                </label>
              </div>
              <div class="alert ${et.weakCount === 0 ? "pass" : "warn"}" style="margin-bottom:10px;padding:7px 10px;">
                <div class="alert-body" style="font-size:12px;">${esc(et.affinityAdvice)}</div>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Slot Role</th>
                      <th>Champion</th>
                      <th>Affinity vs ${esc(et.stageSpec.affinity)}</th>
                      <th>Matched Kit</th>
                      <th>Readiness</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(et.members || []).map(m => {
                      const affBadgeCls = m.affinityMatch?.status === "STRONG" ? "pass" : m.affinityMatch?.status === "WEAK" ? "fail" : "muted";
                      return `
                        <tr>
                          <td style="font-size:12px;"><strong>${esc(m.roleLabel)}</strong></td>
                          <td>
                            <strong>${esc(m.name)}</strong>
                            <span class="muted-text" style="font-size:11px;">(${esc(m.rarity)} ${m.rank}★ L${m.level})</span>
                          </td>
                          <td>
                            <span class="badge ${affBadgeCls}" style="font-size:10px;">
                              ${esc(m.affinity || "—")} • ${esc(m.affinityMatch?.label || "Neutral")}
                            </span>
                          </td>
                          <td style="font-size:11.5px;">
                            ${(m.matchedTags || []).length > 0
                              ? m.matchedTags.map(t => `<span class="badge info" style="font-size:10px;margin:1px;">${esc(t)}</span>`).join("")
                              : `<span class="muted-text">Best eligible filler</span>`}
                          </td>
                          <td>
                            ${(m.flags || []).map(f => `<span class="badge ${f.cls}" style="font-size:10px;margin:1px;">${esc(f.label)}</span>`).join("")}
                          </td>
                        </tr>
                      `;
                    }).join("")}
                    ${(et.members || []).length === 0 ? `<tr><td colspan="5" class="muted-text">No eligible champions found for ${esc(et.restrictionLabel)} in your synced roster.</td></tr>` : ""}
                  </tbody>
                </table>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    ` : ""}

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Deterministic UTC Reset &amp; Deadline Engine</h2>
          <p class="card-subtitle">100% locally computed from UTC — zero external API dependency</p>
        </div>
        <div class="flex-row">
          <span class="muted-text">Preview / Time-Travel UTC:</span>
          <input type="text" id="inp-sim-utc" style="width:265px;" placeholder="YYYY-MM-DDTHH:MM:SSZ (blank=live)" value="${esc(simVal)}" />
          <button class="btn btn-sm" id="btn-apply-sim">Apply</button>
          <button class="btn btn-sm" id="btn-sim-dec26">Dec 26 23:40Z</button>
          <button class="btn btn-sm" id="btn-sim-live">Live Clock</button>
        </div>
      </div>

      <div class="grid-3">
        ${plan.utc.timers.map(t => `
          <div class="kpi-card" style="border-color:${t.urgent ? "rgba(245,185,66,0.55)" : "var(--border)"}">
            <div class="flex-between" style="gap:6px;">
              <span class="kpi-label">${esc(t.name)}</span>
              <span class="flex-row" style="gap:4px;">
                ${t.detectedLive ? `<span class="badge pass" style="font-size:9.5px;">LIVE</span>` : ""}
                ${t.urgent ? `<span class="badge gold">ACTIVE / URGENT</span>` : ""}
              </span>
            </div>
            <div class="kpi-value num" style="font-size:17px;color:${t.urgent ? "var(--accent-gold)" : "var(--text-primary)"}">${esc(t.countdown)}</div>
            <div class="muted-text">${esc(t.schedule)}</div>
            <div class="kpi-foot" style="margin-top:4px;">${esc(t.note)}</div>
            ${t.id === "cvc_cycle" ? `<div style="margin-top:6px;"><button class="btn btn-xs" id="btn-flip-cvc-pr" title="Flip Personal Rewards vs. Standard CvC cycle if Plarium shifts the schedule">Flip PR ↔ Non-PR</button></div>` : ""}
          </div>
        `).join("")}
      </div>
    </div>

    <div class="grid-2 section-gap">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">7-Day Weekly UTC Cadence</h2>
            <p class="card-subtitle">Today (${esc(plan.utc.dayName)} UTC) is highlighted</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Day</th><th>Keep &amp; Iron Twins</th><th>Resets &amp; Strategic Focus</th></tr></thead>
            <tbody>
              ${plan.utc.weeklyCadence.map(d => `
                <tr class="${d.dow === plan.utc.dow ? "highlight-row" : ""}">
                  <td><strong>${esc(d.day)}</strong></td>
                  <td><span class="badge ${d.dow === 0 ? "void" : "muted"}">${esc(d.keep)}</span></td>
                  <td>
                    <div style="font-size:12px;">${esc(d.resets)}</div>
                    <div class="muted-text">${esc(d.focus)}</div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Custom Events &amp; Manual Overrides (YAML / JSON)</h2>
            <p class="card-subtitle">Live Raid events &amp; tournaments sync automatically above — paste extra future Fusion events here only if you want manual overrides</p>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-save-events">Parse &amp; Save Events</button>
        </div>
        <textarea class="code-area" id="txt-events-editor">${esc(yamlStr)}</textarea>
        <div class="muted-text" style="margin-top:8px;">
          Active now: <strong>${plan.overlaps.active.length}</strong> • Upcoming 48h: <strong>${plan.overlaps.upcoming48h.length}</strong> • Future: <strong>${plan.overlaps.future.length}</strong>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// VIEW 5: ROSTER & MINOTAUR QUEUE
// =========================================================================
function renderRoster(plan) {
  const all = store.db.roster_champions || [];
  const filtered = all.filter(c => {
    if (rosterSearch && !c.name.toLowerCase().includes(rosterSearch.toLowerCase())) return false;
    if (rosterFilter === "mino") return (c.rank >= 6 && !c.masteries_done) || (c.role_tags || []).includes("minotaur_queue");
    if (rosterFilter === "scarab") return (c.role_tags || []).some(t => t.includes("scarab") || t === "destroy_hp" || t === "shield");
    if (rosterFilter === "bloodshield") return Boolean(c.has_bloodshield);
    return true;
  });

  const roadmap = store.db.account_roadmap || null;
  const bookQueue = store.db.book_roi_queue || [];
  const lockedTeams = store.db.locked_teams || [];
  const sg = plan.speedGuard;
  const rm = plan.roadmapReadiness || {};
  const bp = plan.buildPriorities || { candidates: [], ignored: [], accountGaps: [], scannedCount: 0 };
  const tc = plan.teamComposer || null;

  const renderCandidateRow = (c, idx, isIgnored = false) => {
    const scoreCls = c.score >= 72 ? "pass" : c.score >= 52 ? "gold" : c.score >= 35 ? "info" : "muted";
    const rarityCls = c.rarity === "Legendary" ? "gold" : c.rarity === "Mythical" ? "fail" : c.rarity === "Epic" ? "void" : "info";
    return `
      <tr class="${!isIgnored && (c.pinned || c.lockedQueueRank === 1 || idx === 0) ? "highlight-row" : ""}">
        <td class="num" style="white-space:nowrap;">
          ${c.pinned ? `<span class="badge gold" style="font-size:10px;margin-right:4px;">PIN</span>` : c.lockedQueueRank ? `<span class="badge gold" style="font-size:10px;margin-right:4px;">LOCKED #${c.lockedQueueRank}</span>` : `<span class="muted-text mono">#${idx + 1}</span> `}
          <span class="badge ${scoreCls} mono">${c.score}</span>
        </td>
        <td>
          <div>
            <strong>${esc(c.name)}</strong>
            ${c.awakening > 0 ? `<span class="badge fail" style="font-size:10px;margin-left:4px;">${c.awakening}★ Soul</span>` : ""}
            ${c.empower > 0 ? `<span class="badge void" style="font-size:10px;margin-left:4px;">+${c.empower}</span>` : ""}
            ${(c.equipped_gear_count || 0) >= 4 ? `<span class="badge pass" style="font-size:9.5px;margin-left:4px;" title="Live equipped artifacts/accessories">${c.equipped_gear_count}/9 Geared</span>` : ""}
          </div>
          <div class="muted-text" style="font-size:11px;">
            <span class="badge ${rarityCls}" style="font-size:9.5px;padding:1px 5px;">${esc(c.rarity)}</span>
            ${c.affinity ? ` ${esc(c.affinity)}` : ""}${c.role ? ` ${esc(c.role)}` : ""} • ${c.rank}★ Lvl ${c.level} • ${esc(c.vault_type)}${c.faction ? ` • ${esc(c.faction)}` : ""}
          </div>
        </td>
        <td>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">
            ${(c.teamUnlocks || []).slice(0, 2).map(u => `<span class="badge gold" style="font-size:10px;">★ ${esc(u)}</span>`).join("")}
            ${(c.kitLabels || []).map(k => `<span class="badge info" style="font-size:10px;">${esc(k)}</span>`).join("")}
            ${c.bestMultiplier ? `<span class="badge muted mono" style="font-size:10px;" title="Live DPS multiplier from Raid">${esc(c.bestMultiplier)}</span>` : ""}
            ${(!c.kitLabels?.length && !c.bestMultiplier && !c.teamUnlocks?.length) ? `<span class="muted-text" style="font-size:11px;">Not synced yet</span>` : ""}
          </div>
        </td>
        <td>
          <span class="badge ${c.bookBadgeClass}" style="font-size:10px;">${esc(c.bookStatus)}</span>
          ${c.hhRating ? `<div class="muted-text mono" style="font-size:10.5px;margin-top:2px;">HH: ${c.hhRating}★${c.hhIsCustom ? " (saved)" : ""}</div>` : ""}
        </td>
        <td style="font-size:12px;min-width:220px;">
          <details style="cursor:pointer;">
            <summary style="list-style:none;color:var(--text-primary);">
              <span>${esc(c.why.length > 90 ? c.why.slice(0, 88) + "…" : c.why)}</span>
              <span class="muted-text" style="font-size:10.5px;margin-left:4px;">▾ Score</span>
            </summary>
            <div style="margin-top:6px;padding:6px 8px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:11.5px;line-height:1.45;">
              <div><strong>Breakdown:</strong> <span class="mono">${esc(c.scoreBreakdownText || "")}</span></div>
              <div class="muted-text" style="margin-top:2px;">${esc(c.tieBreakNote || "")}</div>
              <div style="margin-top:3px;">${esc(c.why)}</div>
            </div>
          </details>
        </td>
        <td style="white-space:nowrap;">
          <div class="flex-row" style="gap:4px;">
            <a class="btn btn-xs" href="${esc(c.hhUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;" title="Open HellHades profile for ${esc(c.name)}">HH ↗</a>
            ${!isIgnored ? `<button class="btn btn-xs ${c.pinned ? "btn-primary" : ""}" data-bp-pin="${esc(c.name)}" title="Pin to #1">${c.pinned ? "Pinned" : "Pin"}</button>` : ""}
            <button class="btn btn-xs" data-bp-hh="${esc(c.name)}" data-bp-hh-cur="${c.hhRating || ""}" title="Save HellHades star rating (1–5)">★ HH</button>
            <button class="btn btn-xs" data-bp-ignore="${esc(c.name)}" title="${isIgnored ? "Restore to list" : "Hide from build list"}">${isIgnored ? "Restore" : "Hide"}</button>
          </div>
        </td>
      </tr>
    `;
  };

  const buildAdvisorHtml = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Smart "Who to Build Next" Advisor (${bp.scannedCount} Unbuilt Candidates Scanned)</h2>
          <p class="card-subtitle">Weights: <strong>Role Gaps &gt; Milestone / Team Unlock &gt; Book Cooldown Breakpoints &gt; Gear Owned &gt; Multipliers (DPS only)</strong> • Locked 6★ Queue overrides score</p>
        </div>
        <div class="flex-row" style="gap:6px;">
          ${formatSyncBadge(store.db.account_snapshot?.snapshot_utc || store.db.meta?.last_updated_utc)}
          <span class="badge ${bp.readySixStars > 0 ? "pass" : "info"}">${bp.readySixStars > 0 ? `READY TO 6★ NOW (${bp.readySixStars}×)` : `5★ Food: ${bp.food5Pool}/5`}</span>
          <span class="badge muted">${bp.sixStarCount}× 6★ Built</span>
        </div>
      </div>

      ${bp.accountGaps.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px;padding:8px 10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:12px;">
          <strong style="color:var(--text-secondary);">Detected Account Gaps:</strong>
          ${bp.accountGaps.map(g => `<span class="badge warn" style="font-size:10.5px;">${esc(g.label)}</span>`).join("")}
        </div>
      ` : ""}

      ${bp.topPick ? `
        <div class="alert pass" style="margin-bottom:12px;">
          <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
            <div>
              <div class="alert-title">#1 Recommended Next Build: ${esc(bp.topPick.name)} (Score ${bp.topPick.score}/100 • ${bp.topPick.rank}★ Lvl ${bp.topPick.level} ${esc(bp.topPick.rarity)})</div>
              <div class="alert-body">${esc(bp.topPick.why)}${bp.topPick.bestMultiplier ? ` • Peak Multiplier: ${esc(bp.topPick.bestMultiplier)}` : ""} • Books: ${esc(bp.topPick.bookStatus)}</div>
            </div>
            <a class="btn btn-sm btn-primary" href="${esc(bp.topPick.hhUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">View on HellHades ↗</a>
          </div>
        </div>
      ` : `<div class="muted-text" style="margin-bottom:10px;">Run live sync with Raid open to automatically scan your Master &amp; Reserve Vaults for build candidates.</div>`}

      ${bp.candidates.length > 0 ? `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rank / Score</th>
                <th>Champion &amp; Location</th>
                <th>Live Kit &amp; Multipliers</th>
                <th>Books / HH</th>
                <th>Why Build Next</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${bp.candidates.slice(0, 15).map((c, idx) => renderCandidateRow(c, idx, false)).join("")}
            </tbody>
          </table>
        </div>

        ${bp.candidates.length > 15 ? `
          <details class="clean-drawer" style="margin-top:10px;margin-bottom:0;">
            <summary><span>Show All ${bp.candidates.length - 15} Remaining Candidates</span><span class="badge muted">+${bp.candidates.length - 15}</span></summary>
            <div class="table-wrap" style="margin-top:8px;">
              <table>
                <thead><tr><th>Rank</th><th>Champion</th><th>Live Kit</th><th>Books</th><th>Why</th><th>Actions</th></tr></thead>
                <tbody>
                  ${bp.candidates.slice(15).map((c, idx) => renderCandidateRow(c, idx + 15, false)).join("")}
                </tbody>
              </table>
            </div>
          </details>
        ` : ""}
      ` : ""}

      ${bp.ignored.length > 0 ? `
        <details class="clean-drawer" style="margin-top:10px;margin-bottom:0;">
          <summary><span>Hidden / Vault-Parked Champions (${bp.ignored.length})</span><span class="badge muted">${bp.ignored.length} hidden</span></summary>
          <div class="table-wrap" style="margin-top:8px;">
            <table>
              <thead><tr><th>Score</th><th>Champion</th><th>Live Kit</th><th>Books</th><th>Why</th><th>Actions</th></tr></thead>
              <tbody>
                ${bp.ignored.map((c, idx) => renderCandidateRow(c, idx, true)).join("")}
              </tbody>
            </table>
          </div>
        </details>
      ` : ""}
    </div>
  `;

  const roadmapAndBooksHtml = (roadmap || bookQueue.length > 0 || lockedTeams.length > 0) ? `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Book ROI Breakpoint Tracker (Cooldowns First!)</h2>
            <p class="card-subtitle">Book ONE champ at a time • Spend in PR CvC (3,000 pts/Leg, 1,000 pts/Epic) unless unlocking UNM CB/IT</p>
          </div>
          <div class="flex-row" style="gap:6px;">
            <span class="badge ${rm.canBookNextEpic ? "pass" : "void"}">Epic Tomes: ${store.db.account_snapshot?.tomes_synced_live || store.db.account_snapshot?.manual_bank_verified?.tomes ? (rm.epicTomes ?? 0) : "Unknown"}</span>
            <span class="badge ${rm.canBookNextLeg ? "pass" : "gold"}">Leg Tomes: ${store.db.account_snapshot?.tomes_synced_live || store.db.account_snapshot?.manual_bank_verified?.tomes ? (rm.legTomes ?? 0) : "Unknown"}</span>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Champion</th><th>Tier</th><th>Target Breakpoint</th><th>Progress</th><th>Action</th></tr></thead>
            <tbody>
              ${bookQueue.map((bk, idx) => {
                const isNextEpic = rm.nextEpicBook && rm.nextEpicBook.champion === bk.champion;
                const isNextLeg = rm.nextLegBook && rm.nextLegBook.champion === bk.champion;
                const remNeeded = Math.max(1, Number(bk.needed || 1) - Number(bk.spent || 0));
                const ownedTierTomes = bk.tier === "Legendary" ? (rm.legTomes ?? 0) : (rm.epicTomes ?? 0);
                const fullTomesReady = !bk.done && (isNextEpic || isNextLeg) && ownedTierTomes >= remNeeded;
                const partialTomesOnHand = !bk.done && (isNextEpic || isNextLeg) && ownedTierTomes >= 1 && ownedTierTomes < remNeeded;
                return `
                <tr class="${bk.done ? "" : (fullTomesReady || idx === 0 ? "highlight-row" : "")}">
                  <td>
                    <strong>${esc(bk.champion)}</strong>
                    ${fullTomesReady ? `<span class="badge pass" style="font-size:10px;margin-left:4px;">READY TO BOOK (${ownedTierTomes}/${remNeeded})</span>` : partialTomesOnHand ? `<span class="badge gold" style="font-size:10px;margin-left:4px;">HAVE ${ownedTierTomes}/${remNeeded}</span>` : ""}
                    <div class="muted-text" style="font-size:11px;">${esc(bk.reason)}</div>
                  </td>
                  <td><span class="badge ${bk.tier === "Legendary" ? "gold" : "void"}">${esc(bk.tier)}</span></td>
                  <td style="font-size:12px;">${esc(bk.breakpoint)}</td>
                  <td class="num">${bk.done ? `<span class="badge pass">DONE</span>` : `<strong>${bk.spent || 0} / ${bk.needed}</strong>`}</td>
                  <td>
                    <div class="flex-row" style="gap:4px;">
                      <button class="btn btn-xs" data-book-inc="${idx}">+1</button>
                      <button class="btn btn-xs" data-book-done="${idx}">${bk.done ? "Undo" : "Done"}</button>
                      <button class="btn btn-xs" data-book-del="${idx}" title="Remove">×</button>
                    </div>
                  </td>
                </tr>
              `;
              }).join("")}
              ${bookQueue.length === 0 ? `<tr><td colspan="5" class="muted-text">No book targets yet — add your #1 Epic or Legendary cooldown target below!</td></tr>` : ""}
            </tbody>
          </table>
        </div>
        <details class="clean-drawer" style="margin-top:10px;margin-bottom:0;">
          <summary>+ Add Book Priority Target</summary>
          <div class="form-grid">
            <div class="field"><label>Champion</label><input type="text" id="inp-book-champ" placeholder="e.g. Kael / Demytha" /></div>
            <div class="field"><label>Tier</label><select id="sel-book-tier"><option value="Epic">Epic</option><option value="Legendary">Legendary</option><option value="Rare">Rare</option></select></div>
            <div class="field"><label>Target Breakpoint</label><input type="text" id="inp-book-bp" placeholder="e.g. A3 cooldown" /></div>
            <div class="field"><label>Tomes Needed</label><input type="number" id="inp-book-need" min="1" value="3" /></div>
            <div class="field" style="display:flex;align-items:flex-end;"><button class="btn btn-sm btn-primary" id="btn-add-book" style="width:100%;">Add Target</button></div>
          </div>
        </details>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Speed-Tune &amp; Core-Lock Guard</h2>
            <p class="card-subtitle">Protects Demon Lord &amp; Arena speeds — plus Block Damage book gate &amp; Borgoth shield-gap check</p>
          </div>
          <span class="badge ${(sg?.rows || []).length === 0 ? "muted" : (sg?.hasDrift ? "fail" : "pass")}">
            ${(sg?.rows || []).length === 0 ? "NOT CONFIGURED" : (sg?.hasDrift ? "DRIFT DETECTED!" : "ALL LOCKS INTACT")}
          </span>
        </div>
        ${sg?.blockDamageGateNote ? `
          <div class="alert ${sg.pendingBlockDamageBooks ? "warn" : "pass"}" style="margin-bottom:8px;padding:7px 10px;">
            <div class="alert-title">${sg.pendingBlockDamageBooks ? "Pending Block Damage Tune Lock" : "Block Damage Tune Unlocked"}</div>
            <div class="alert-body">${esc(sg.blockDamageGateNote)}</div>
          </div>
        ` : ""}
        ${sg?.borgothSpeedGapNote ? `
          <div class="alert info" style="margin-bottom:8px;padding:7px 10px;">
            <div class="alert-title">Borgoth Hard F50 Speed-Gap Detector</div>
            <div class="alert-body">${esc(sg.borgothSpeedGapNote)}</div>
          </div>
        ` : ""}
        ${(sg?.rows || []).length === 0
          ? `<div class="muted-text" style="font-size:12px;">Not configured — no speed locks saved yet. Add speed locks once your UNM Block Damage or Arena speed tune is finalized.</div>`
          : `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Locked Champion</th><th>Team</th><th>Locked SPD</th><th>Live SPD</th><th>Status</th></tr></thead>
            <tbody>
              ${(sg?.rows || []).map((r, idx) => `
                <tr class="${r.drifted ? "highlight-row" : ""}">
                  <td><strong>${esc(r.name)}</strong></td>
                  <td class="muted-text" style="font-size:11px;">${esc(r.team)}</td>
                  <td class="num">${r.locked_spd}</td>
                  <td class="num"><strong>${r.currentSpd ?? "—"}</strong></td>
                  <td>
                    ${r.drifted
                      ? `<button class="btn btn-xs btn-danger" data-relock-spd="${idx}">DRIFT (${r.delta > 0 ? "+" : ""}${r.delta}) • Lock New</button>`
                      : `<span class="badge pass">OK</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`}
      </div>
    </div>

    ${roadmap ? `
    <div class="grid-2 section-gap">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Account Roadmap, 6★ Readiness &amp; Arbiter Guard</h2>
            <p class="card-subtitle">Next 6★, Masteries (1 at a time), Great Hall, Area Bonus &amp; Progress Mission holds</p>
          </div>
          <div class="flex-row" style="gap:6px;">
            <button class="btn btn-xs" id="btn-autofill-roadmap" title="Populate Next 6★, Mino Order &amp; Book Queue from live detected roster">Auto-Fill from Roster</button>
            <span class="badge ${rm.readyForSixStar ? "pass" : "info"}">${rm.readyForSixStar ? "READY TO 6★ NOW" : `5★ Food: ${rm.fiveStarTotal ?? 0}/5`}</span>
          </div>
        </div>
        <div style="margin-bottom:10px;padding:8px 10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
          <div class="flex-between" style="font-size:12px;margin-bottom:4px;">
            <span><strong>Next 6★ Food Readiness</strong> (${rm.fiveStarFood ?? 0} food + ${rm.fiveStarChickens ?? 0} chickens = <strong>${rm.fiveStarTotal ?? 0}/5</strong> 5★)</span>
            <span class="muted-text">4★ Ready: <strong>${rm.fourStarTotal ?? 0}</strong> (${rm.fourStarFood ?? 0} max + ${rm.fourStarChickens ?? 0} chickens)</span>
          </div>
          <div class="progress-track" style="height:8px;">
            <div class="progress-fill ${rm.readyForSixStar ? "pass" : "info"}" style="width:${rm.fiveStarPct ?? 0}%"></div>
          </div>
        </div>
        <div style="display:grid;gap:8px;font-size:12px;">
          <div><strong>Next 6★ Order:</strong> ${esc((roadmap.next_6_star || []).join(" → "))}</div>
          <div><strong>Minotaur Order (1 at a time):</strong> ${(() => {
            const doneSet = new Set((store.db.roster_champions || []).filter(c => c.masteries_done).map(c => String(c.name || "").trim().toLowerCase()));
            const liveQueue = (roadmap.mastery_order || []).filter(nm => !doneSet.has(String(nm || "").trim().toLowerCase()));
            const fallbackQueue = (plan.energy?.minoQueue || []).map(c => c.name);
            const finalQueue = liveQueue.length > 0 ? liveQueue : fallbackQueue;
            return esc(finalQueue.length > 0 ? finalQueue.join(" → ") : "All queued 6★ champions mastered ✓");
          })()}</div>
          <div><strong>Great Hall Goal:</strong> ${esc(roadmap.great_hall_goal || "")}</div>
          <div><strong>Live Arena Area Bonus:</strong> ${esc(/demon lord/i.test(roadmap.area_bonus_goal || "") ? "Hydra (Ignore DEF/RES/ACC/SPD) → FW Hard Grade 1 → Cursed City (NEVER Demon Lord SPD mid-tune! See Area Bonuses tab)" : (roadmap.area_bonus_goal || "Hydra → FW Hard → Cursed City"))}</div>
          <div><strong>Roster Lock Rules:</strong> ${esc(roadmap.roster_rules || "")}</div>
          ${(store.db.mission_holds || []).map((m, mIdx) => `
            <div class="alert ${m.active ? "warn" : "pass"}" style="margin:2px 0;padding:7px 10px;">
              <div class="flex-between">
                <div class="alert-title">
                  ${m.active ? "Mission Hold Active" : "Mission Cleared"}: ${esc(m.title)}
                  ${/demytha/i.test(m.title) && rm.demythaAscension !== null ? `<span class="badge void" style="font-size:10px;margin-left:6px;">Live: ${rm.demythaAscension}★ Ascended</span>` : ""}
                </div>
                <button class="btn btn-xs" data-toggle-mission="${mIdx}">${m.active ? "Mark Cleared" : "Re-Enable Hold"}</button>
              </div>
              <div class="alert-body">${esc(m.detail)}</div>
            </div>
          `).join("")}
          ${(roadmap.gear_priority || []).length > 0 ? `<div><strong>Gear Priority (1–16):</strong> <span class="muted-text">${esc(roadmap.gear_priority.join(" → "))}</span></div>` : ""}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Locked Core Teams (Do Not Break)</h2>
            <p class="card-subtitle">Track your proven Clan Boss, Dungeon, Hydra &amp; Arena teams so you never accidentally strip key builds</p>
          </div>
          <span class="badge ${lockedTeams.length === 0 ? "muted" : "pass"}">${lockedTeams.length === 0 ? "NOT CONFIGURED" : `${lockedTeams.length} LOCKED`}</span>
        </div>
        <div style="display:grid;gap:6px;font-size:12.5px;">
          ${lockedTeams.length === 0 ? `<div class="muted-text">Not configured — add your Demon Lord, Hydra, or Arena core teams below.</div>` : ""}
          ${lockedTeams.map((t, tIdx) => `
            <div class="flex-between" style="padding:7px 10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;gap:8px;">
              <div>
                <strong>${esc(t.mode)}:</strong> <span style="color:var(--text-secondary);">${esc(t.lineup)}</span>
                ${t.note ? `<div class="muted-text" style="font-size:11px;">${esc(t.note)}</div>` : ""}
              </div>
              <button class="btn btn-xs" data-team-del="${tIdx}" title="Remove team">×</button>
            </div>
          `).join("")}
        </div>
        <details class="clean-drawer" style="margin-top:10px;margin-bottom:0;">
          <summary>+ Add Locked Team</summary>
          <div class="form-grid">
            <div class="field"><label>Mode</label><input type="text" id="inp-team-mode" placeholder="e.g. Demon Lord CB" /></div>
            <div class="field"><label>Champions</label><input type="text" id="inp-team-lineup" placeholder="e.g. Kael, Warmaiden, Apothecary..." /></div>
            <div class="field"><label>Note (Optional)</label><input type="text" id="inp-team-note" placeholder="e.g. Do not change SPD" /></div>
            <div class="field" style="display:flex;align-items:flex-end;"><button class="btn btn-sm btn-primary" id="btn-add-team" style="width:100%;">Add Team</button></div>
          </div>
        </details>
      </div>
    </div>
    ` : ""}
  ` : "";

  const teamComposerHtml = tc ? (() => {
    const dl = tc.demonLord;
    const hy = tc.hydra;
    const ch = tc.chimera;

    let bodyHtml = "";
    if (teamComposerTab === "top3") {
      const acts = plan.activityTop3?.activities || {};
      const cbActs = Object.values(acts).filter(a => a.category === "clan_boss");
      const dngActs = Object.values(acts).filter(a => a.category === "dungeon");
      const activeAct = acts[top3ActivityKey] || acts.hydra || acts.demon_lord;
      bodyHtml = `
        <div style="margin-bottom:10px;padding:10px 12px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:7px;">
            <span class="muted-text" style="font-size:11px;font-weight:700;text-transform:uppercase;min-width:86px;">Clan Bosses:</span>
            ${cbActs.map(a => `
              <button class="btn btn-xs ${top3ActivityKey === a.id ? "btn-primary" : ""}" data-top3-act="${esc(a.id)}">${esc(a.label)}</button>
            `).join("")}
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
            <span class="muted-text" style="font-size:11px;font-weight:700;text-transform:uppercase;min-width:86px;">Dungeons:</span>
            ${dngActs.map(a => `
              <button class="btn btn-xs ${top3ActivityKey === a.id ? "btn-primary" : ""}" data-top3-act="${esc(a.id)}">${esc(a.label)}</button>
            `).join("")}
          </div>
        </div>

        ${activeAct ? `
          <div class="flex-between" style="margin-bottom:8px;">
            <div>
              <strong style="font-size:14px;">${esc(activeAct.label)} — Top 3 Potential Teams (Full Roster + Vaults)</strong>
              <div class="muted-text" style="font-size:12px;">Current progress: <strong>${esc(activeAct.currentStage)}</strong> • Includes 5★/4★ vault upgrades with exact <strong>Needs 6★</strong>, <strong>Needs Books</strong>, <strong>Needs Mino 15</strong> &amp; <strong>Gear</strong> flags</div>
            </div>
            ${activeAct.id === "hydra" ? `<span class="badge pass">Zero Overlap Across All 3 Teams ✓</span>` : ""}
          </div>

          <div style="display:grid;gap:10px;">
            ${(activeAct.teams || []).map(tm => `
              <div class="blueprint-card ${tm.readyNow ? "recommended" : ""}" style="margin-bottom:0;padding:12px 14px;">
                <div class="flex-between" style="gap:8px;margin-bottom:6px;">
                  <div>
                    <strong style="font-size:13.5px;">${esc(tm.title)}</strong>
                    <span class="badge info" style="font-size:10px;margin-left:6px;">${esc(tm.strategyTag)}</span>
                    <div class="muted-text" style="font-size:12px;margin-top:2px;">${esc(tm.subtitle)}</div>
                  </div>
                  <span class="badge ${tm.readinessClass}" style="font-size:10.5px;">${esc(tm.readinessBadge)}</span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:7px;margin-top:8px;">
                  ${(tm.members || []).map(m => `
                    <div style="padding:8px 9px;background:var(--bg-elevated);border:1px solid ${m.isReady ? "rgba(52,211,153,0.4)" : "var(--border)"};border-radius:6px;">
                      <div class="flex-between" style="gap:4px;">
                        <strong style="font-size:12.5px;">${esc(m.name)}</strong>
                        <span class="muted-text mono" style="font-size:10.5px;">${m.rank}★ L${m.level}${m.awakening > 0 ? ` • ${m.awakening}★S` : ""}</span>
                      </div>
                      <div style="font-size:11px;color:var(--accent-gold);font-weight:700;margin-top:2px;">${esc(m.roleLabel)}</div>
                      <div class="flex-row" style="gap:4px;margin-top:5px;flex-wrap:wrap;">
                        ${(m.flags || []).map(fl => `<span class="badge ${fl.cls}" style="font-size:9.5px;padding:1px 6px;">${esc(fl.label)}</span>`).join("")}
                      </div>
                    </div>
                  `).join("")}
                </div>
                ${tm.notes ? `<div class="muted-text" style="font-size:11.5px;margin-top:7px;"><strong>Note:</strong> ${esc(tm.notes)}</div>` : ""}
              </div>
            `).join("")}
          </div>
        ` : ""}
      `;
    } else if (teamComposerTab === "unm") {
      const topTpl = dl.bestTemplate;
      bodyHtml = `
        <div class="alert ${dl.hasUnm1Key ? "pass" : dl.qbUnlockOpportunity ? "info" : "warn"}" style="margin-bottom:10px;">
          <div class="alert-title">${dl.hasUnm1Key ? "UNM 1-Key & Quick Battle Unlocked ✓" : dl.qbUnlockOpportunity ? "UNM 2-Key + NM 1-Key Economy Rule & One-Time Quick Battle Trick" : "Gate 2 Focus: Unlock Daily 2× UNM + 2× NM"}</div>
          <div class="alert-body">${esc(dl.qbAdvice)}</div>
        </div>

        ${topTpl ? `
          <div style="padding:12px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);margin-bottom:10px;">
            <div class="flex-between" style="flex-wrap:wrap;gap:8px;margin-bottom:8px;">
              <div>
                <strong style="font-size:14px;">Top Matched UNM Template: ${esc(topTpl.name)}</strong>
                <div class="muted-text" style="font-size:11.5px;">${esc(topTpl.tier)} • Gear: ${esc(topTpl.gearDifficulty)}</div>
              </div>
              <span class="badge ${topTpl.statusClass}">${esc(topTpl.status)}</span>
            </div>
            <div style="font-size:12px;margin-bottom:8px;color:var(--text-secondary);">
              <strong>Speed Tune Target:</strong> ${esc(topTpl.speedSummary)}<br/>
              <strong>Book Rule:</strong> ${esc(topTpl.bookRule)}
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Slot / Role</th><th>Champion</th><th>Status</th><th>Cooldown Books</th><th>Equipped Gear</th></tr></thead>
                <tbody>
                  ${(topTpl.lineup || []).map(m => `
                    <tr class="${m.isEnabler ? "highlight-row" : ""}">
                      <td><strong>${esc(m.role)}</strong></td>
                      <td><strong>${esc(m.name)}</strong> <span class="muted-text" style="font-size:11px;">(${esc(m.rarity)})</span></td>
                      <td><span class="badge ${m.rank >= 6 ? "pass" : "warn"}" style="font-size:10px;">${m.rank}★ Lvl ${m.level}${m.rank >= 6 && !m.masteriesDone ? " • Mino" : ""}</span></td>
                      <td><span class="badge ${m.cdBooksLeft === 0 ? "pass" : "warn"}" style="font-size:10px;">${m.cdBooksLeft === 0 ? "CD Ready ✓" : `${m.cdBooksLeft} CD Left (${m.booksLeft} tot)`}</span></td>
                      <td class="num"><span class="badge ${m.equippedGear >= 6 ? "pass" : "muted"}" style="font-size:10px;">${m.equippedGear}/9</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : ""}

        <details class="clean-drawer" style="margin-bottom:8px;">
          <summary><span>All Owned &amp; 1-Piece-Away UNM Templates (${dl.ownedTemplates.length} owned • ${dl.nearTemplates.length} near)</span><span class="badge info">9 Proven Comps Scanned</span></summary>
          <div style="display:grid;gap:8px;margin-top:8px;">
            ${[...dl.ownedTemplates, ...dl.nearTemplates].map(t => `
              <div style="padding:8px 10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:12px;">
                <div class="flex-between" style="flex-wrap:wrap;gap:6px;">
                  <strong>${esc(t.name)}</strong>
                  <span class="badge ${t.statusClass}" style="font-size:10px;">${esc(t.status)}</span>
                </div>
                <div class="muted-text" style="margin-top:3px;">${esc(t.expectedOutput)}</div>
                ${t.missingRoles?.length ? `<div style="color:var(--status-warn);margin-top:3px;"><strong>Missing:</strong> ${esc(t.missingRoles.join(" • "))}</div>` : ""}
              </div>
            `).join("")}
          </div>
        </details>

        <details class="clean-drawer" style="margin-bottom:8px;">
          <summary><span>Interactive Speed-Tune True Speed Calculator (9 UNM Templates)</span><span class="badge pass">DeadwoodJedi Formula</span></summary>
          ${(() => {
            const activeTplId = tuneCalcTemplate || topTpl?.id || "dem-warcaster";
            const spec = UNM_SPEED_TUNE_SPECS[activeTplId] || UNM_SPEED_TUNE_SPECS["dem-warcaster"];
            const calc = computeTrueSpeed(tuneCalcState.baseSpd, tuneCalcState.dispSpd, tuneCalcState.speedSets, tuneCalcState.percSets, tuneCalcState.impSets, tuneCalcState.los, tuneCalcState.auraPct);
            const firstSlot = spec.slots[0];
            const passSlot = spec.slots.find(sl => calc.trueSpeed >= sl.minSpd && calc.trueSpeed <= sl.maxSpd);
            return `
              <div style="display:grid;gap:10px;margin-top:8px;font-size:12px;">
                <div class="flex-row" style="gap:8px;flex-wrap:wrap;align-items:center;">
                  <label><strong>Template:</strong></label>
                  <select id="sel-tune-tpl" style="font-size:12px;">
                    ${Object.entries(UNM_SPEED_TUNE_SPECS).map(([id, sp]) => `<option value="${id}" ${id === activeTplId ? "selected" : ""}>${esc(sp.name)}</option>`).join("")}
                  </select>
                  <span class="badge ${spec.auraAllowed ? "info" : "warn"}">${spec.auraAllowed ? "SPD Aura Compatible" : "No SPD Aura (Standard)"}</span>
                </div>
                <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px;">
                  <div class="field"><label>Base SPD</label><input type="number" id="inp-ts-base" value="${tuneCalcState.baseSpd}" min="70" max="140" /></div>
                  <div class="field"><label>Total Disp SPD</label><input type="number" id="inp-ts-disp" value="${tuneCalcState.dispSpd}" min="80" max="420" /></div>
                  <div class="field"><label>Speed Sets (12%)</label><input type="number" id="inp-ts-spd" value="${tuneCalcState.speedSets}" min="0" max="3" /></div>
                  <div class="field"><label>Perc Sets (5%)</label><input type="number" id="inp-ts-perc" value="${tuneCalcState.percSets}" min="0" max="3" /></div>
                  <div class="field"><label>SPD Aura %</label><input type="number" id="inp-ts-aura" value="${tuneCalcState.auraPct}" min="0" max="33" /></div>
                  <div class="field" style="display:flex;align-items:flex-end;padding-bottom:6px;">
                    <label style="cursor:pointer;"><input type="checkbox" id="chk-ts-los" ${tuneCalcState.los ? "checked" : ""} /> Lore of Steel</label>
                  </div>
                </div>
                <div class="alert ${passSlot ? "pass" : "warn"}" style="margin:0;padding:8px 10px;">
                  <div class="alert-title">True Speed: <span class="mono">${calc.trueSpeed}</span> (Aura +${calc.auraBonus} • Rounding drift ${calc.roundingDrift >= 0 ? "+" : ""}${calc.roundingDrift})</div>
                  <div class="alert-body">${passSlot ? `Matches slot: <strong>${esc(passSlot.slot)}</strong> (${passSlot.minSpd}–${passSlot.maxSpd} SPD ✓)` : `Outside exact bands for ${esc(spec.name)} — target ${firstSlot.minSpd}–${firstSlot.maxSpd} for ${esc(firstSlot.slot)} (or check slots below).`}</div>
                </div>
                <div class="table-wrap">
                  <table>
                    <thead><tr><th>Template Slot</th><th>True Speed Band</th><th>Tune Notes</th></tr></thead>
                    <tbody>
                      ${spec.slots.map(sl => `
                        <tr class="${calc.trueSpeed >= sl.minSpd && calc.trueSpeed <= sl.maxSpd ? "highlight-row" : ""}">
                          <td><strong>${esc(sl.slot)}</strong></td>
                          <td class="num mono"><strong>${sl.minSpd}–${sl.maxSpd}</strong></td>
                          <td class="muted-text">${esc(sl.note)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              </div>
            `;
          })()}
        </details>

        <details class="clean-drawer" style="margin-bottom:0;">
          <summary><span>UNM Stat Floors &amp; DeadwoodJedi Speed-Tune Traps (Never Equip!)</span><span class="badge warn">Guardrails</span></summary>
          <div style="font-size:12px;display:grid;gap:6px;margin-top:8px;">
            <div><strong>Boss Stat Floors:</strong> UNM 190 SPD / 250 ACC (70.273M) • NM 170 SPD / 195 ACC (39.166M) • Killable ≥3,500 DEF &amp; ≥42.5k HP • Wixwell ≥4,000 DEF + 1 Shield set (NOT Bolster).</div>
            <ul class="starter-list" style="margin-top:4px;">
              ${(dl.tuneTraps || []).map((tr, i) => `<li><span class="starter-num">${i + 1}</span><span>${esc(tr)}</span></li>`).join("")}
            </ul>
          </div>
        </details>
      `;
    } else if (teamComposerTab === "hydra") {
      bodyHtml = `
        <div class="alert ${hy.phase.badgeClass === "pass" ? "pass" : hy.phase.badgeClass === "gold" ? "warn" : "info"}" style="margin-bottom:10px;">
          <div class="alert-title">${esc(hy.phase.label)}</div>
          <div class="alert-body">${esc(hy.phase.detail)}</div>
        </div>

        <div class="grid-3" style="gap:8px;margin-bottom:12px;">
          ${(hy.headAudit || []).map(h => `
            <div style="padding:8px 10px;background:var(--bg-root);border:1px solid ${h.covered ? "rgba(52,211,153,0.45)" : "rgba(251,191,36,0.55)"};border-radius:6px;font-size:11.5px;">
              <div class="flex-between" style="gap:4px;">
                <strong>${esc(h.head)}</strong>
                <span class="badge ${h.covered ? "pass" : h.partial ? "gold" : "warn"}" style="font-size:9.5px;">${h.covered ? "COVERED ✓" : h.partial ? "PARTIAL" : "GAP"}</span>
              </div>
              <div class="muted-text" style="font-size:10.5px;margin-top:2px;">Need: <strong>${esc(h.counterLabel)}</strong></div>
              <div style="font-size:10.5px;margin-top:3px;color:${h.covered ? "var(--status-pass)" : "var(--status-warn)"};">
                ${h.covered ? esc(h.coveredBy.slice(0, 2).join(", ")) : (h.missingRequiredTags?.length ? `Missing: ${esc(h.missingRequiredTags.map(formatTagLabel).join(" + "))}${h.coveredBy.length ? ` (have ${esc(h.coveredBy[0])})` : ""}` : "Missing in Built 6★ Team 1")}
              </div>
            </div>
          `).join("")}
        </div>

        <div class="grid-2" style="gap:12px;margin-bottom:10px;">
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
            <div class="flex-between" style="margin-bottom:6px;">
              <strong style="font-size:13px;">Best Built 6★ Hydra Team 1 (${hy.team1.length}/6 • ≥2 DPS)</strong>
              <span class="badge ${hy.headsCoveredCount >= 5 ? "pass" : "gold"}" style="font-size:10px;">${hy.headsCoveredCount}/6 Heads Covered</span>
            </div>
            ${hy.team1.map(m => `
              <div class="flex-between" style="padding:5px 0;border-bottom:1px solid rgba(38,50,72,0.5);font-size:12px;gap:6px;">
                <div>
                  <strong>${esc(m.name)}</strong> <span class="muted-text" style="font-size:11px;">• ${esc(m.role)}</span>
                  ${m.coveredHeads?.length ? `<div class="muted-text" style="font-size:10.5px;">Counters: ${esc(m.coveredHeads.join(", "))}</div>` : ""}
                </div>
                <span class="badge ${m.equippedGear >= 6 ? "pass" : "muted"}" style="font-size:10px;">${m.equippedGear}/9</span>
              </div>
            `).join("")}
          </div>

          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
            <div class="flex-between" style="margin-bottom:6px;">
              <strong style="font-size:13px;">Top Unbuilt Vault Upgrades for Team 1</strong>
              <span class="badge info" style="font-size:10px;">Auto-Boosted in Advisor</span>
            </div>
            ${hy.vaultUpgrades.length === 0
              ? `<div class="muted-text" style="font-size:12px;">Nothing needed — built 6★s already cover your available Hydra counters ✓</div>`
              : hy.vaultUpgrades.map(u => `
                <div style="padding:6px 0;border-bottom:1px solid rgba(38,50,72,0.5);font-size:12px;">
                  <div class="flex-between" style="gap:6px;">
                    <strong>${esc(u.name)}</strong>
                    <span class="badge gold" style="font-size:10px;">${u.rank}★ Lvl ${u.level} • ${u.equippedGear}/9</span>
                  </div>
                  <div style="color:var(--status-pass);font-size:11px;margin-top:2px;">
                    ${u.fixesHeads.length ? `Fixes Gap: ${esc(u.fixesHeads.join(" • "))}` : `Covers: ${esc(u.allHeads.join(", "))}`}
                  </div>
                </div>
              `).join("")}
          </div>
        </div>

        <details class="clean-drawer" style="margin-bottom:0;">
          <summary><span>Hydra Clash Multipliers (Hard 20.4M = 40.8M Clash!) &amp; Post-Rebalance Rules</span><span class="badge muted">Late-2026 Rules</span></summary>
          <div style="display:grid;gap:8px;margin-top:8px;font-size:12px;">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Difficulty</th><th>Top Chest</th><th>Clash Mult</th><th>Clash Pts at Top</th><th>Target Role</th></tr></thead>
                <tbody>
                  ${(hy.difficulties || []).map(d => `
                    <tr class="${d.id === "hard" ? "highlight-row" : ""}">
                      <td><strong>${esc(d.label)}</strong></td>
                      <td class="num">${d.topChestM}M</td>
                      <td class="num">${d.clashMult}×</td>
                      <td class="num"><strong>${d.clashAtTopM}M</strong></td>
                      <td class="muted-text">${esc(d.note)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <ul class="starter-list">
              ${(hy.rules || []).map((r, i) => `<li><span class="starter-num">${i + 1}</span><span>${esc(r)}</span></li>`).join("")}
            </ul>
          </div>
        </details>
      `;
    } else if (teamComposerTab === "chimera") {
      bodyHtml = `
        <div class="alert ${ch.phase.badgeClass === "pass" ? "pass" : ch.phase.badgeClass === "gold" ? "warn" : "info"}" style="margin-bottom:10px;">
          <div class="alert-title">${esc(ch.phase.label)}</div>
          <div class="alert-body">${esc(ch.phase.detail)}</div>
        </div>

        <div class="grid-2" style="gap:8px;margin-bottom:12px;">
          ${(ch.formAudit || []).map(f => `
            <div style="padding:8px 10px;background:var(--bg-root);border:1px solid ${f.covered ? "rgba(52,211,153,0.45)" : "rgba(251,191,36,0.55)"};border-radius:6px;font-size:11.5px;">
              <div class="flex-between" style="gap:4px;">
                <strong>${esc(f.form)}</strong>
                <span class="badge ${f.covered ? "pass" : "warn"}" style="font-size:9.5px;">${f.covered ? "COVERED ✓" : "GAP"}</span>
              </div>
              <div class="muted-text" style="font-size:10.5px;margin-top:2px;">${esc(f.mechanic)}</div>
              <div style="font-size:10.5px;margin-top:3px;color:${f.covered ? "var(--status-pass)" : "var(--status-warn)"};">
                ${f.covered ? `Covered by: ${esc(f.coveredBy.slice(0, 2).join(", "))}` : `Need: ${esc(f.counterLabel)}`}
              </div>
            </div>
          `).join("")}
        </div>

        <div class="grid-2" style="gap:12px;margin-bottom:10px;">
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
            <div class="flex-between" style="margin-bottom:6px;">
              <strong style="font-size:13px;">Best Built 6★ Chimera 5-Man Team</strong>
              <span class="badge ${ch.formsCoveredCount >= 3 ? "pass" : "gold"}" style="font-size:10px;">${ch.formsCoveredCount}/4 Forms Covered</span>
            </div>
            ${ch.team.map(m => `
              <div class="flex-between" style="padding:5px 0;border-bottom:1px solid rgba(38,50,72,0.5);font-size:12px;gap:6px;">
                <div>
                  <strong>${esc(m.name)}</strong> <span class="muted-text" style="font-size:11px;">• ${esc(m.role)}</span>
                  ${m.formsCovered?.length ? `<div class="muted-text" style="font-size:10.5px;">Forms: ${esc(m.formsCovered.join(", "))}</div>` : ""}
                </div>
                <span class="badge ${m.equippedGear >= 6 ? "pass" : "muted"}" style="font-size:10px;">${m.equippedGear}/9</span>
              </div>
            `).join("")}
          </div>

          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
            <div class="flex-between" style="margin-bottom:6px;">
              <strong style="font-size:13px;">Top Unbuilt Chimera Upgrades</strong>
              <span class="badge info" style="font-size:10px;">Embrys / Trials</span>
            </div>
            ${ch.vaultUpgrades.length === 0
              ? `<div class="muted-text" style="font-size:12px;">Built 6★ squad already covers your core Chimera forms ✓</div>`
              : ch.vaultUpgrades.map(u => `
                <div style="padding:6px 0;border-bottom:1px solid rgba(38,50,72,0.5);font-size:12px;">
                  <div class="flex-between" style="gap:6px;">
                    <strong>${esc(u.name)}</strong>
                    <span class="badge gold" style="font-size:10px;">${u.rank}★ Lvl ${u.level} • ${u.equippedGear}/9</span>
                  </div>
                  <div style="color:var(--status-pass);font-size:11px;margin-top:2px;">
                    ${u.fixesForms.length ? esc(u.fixesForms.join(" • ")) : "Strong Chimera kit upgrade"}
                  </div>
                </div>
              `).join("")}
          </div>
        </div>

        <details class="clean-drawer" style="margin-bottom:0;">
          <summary><span>Chimera Difficulty Floors (Brutal 36.0M Embrys!), Savage Evolution Cliffs &amp; Patch 11.90 Relic Mercy</span><span class="badge void">Reference</span></summary>
          <div style="display:grid;gap:8px;margin-top:8px;font-size:12px;">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Difficulty</th><th>Top Chest</th><th>Boss SPD / ACC / RES</th><th>Strategic Role</th></tr></thead>
                <tbody>
                  ${(ch.difficulties || []).map(d => `
                    <tr class="${d.embrysBreakpoint || d.id === "unm" ? "highlight-row" : ""}">
                      <td><strong>${esc(d.label)}</strong></td>
                      <td class="num"><strong>${d.topChestM}M</strong></td>
                      <td class="num mono">${d.spd} / ${d.acc} / ${d.res}</td>
                      <td class="muted-text">${esc(d.note)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            ${(ch.endgameRules || []).map(r => `<div class="alert warn" style="margin:0;padding:7px 10px;"><div class="alert-body">${esc(r)}</div></div>`).join("")}
          </div>
        </details>
      `;
    } else if (teamComposerTab === "whatif") {
      const cands = bp.candidates || [];
      const defA = whatIfChampA || cands[0]?.name || "";
      const defB = whatIfChampB || cands[1]?.name || "";
      const sim = simulateWhatIfBuild(store.db, defA, defB, store.db.account_snapshot, plan.accountStage, plan.liveDynamics);
      const renderSimCol = (s, label) => s ? `
        <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:12.5px;">
          <div class="flex-between" style="margin-bottom:6px;">
            <strong>${esc(label)}: ${esc(s.name)}</strong>
            <span class="badge info">${esc(s.rarity)} • ${s.rank}★ Lvl ${s.level}</span>
          </div>
          <div style="display:grid;gap:5px;">
            <div><strong>Hydra Team 1:</strong> ${s.hydraBefore}/6 → <strong style="color:${s.hydraDelta > 0 ? "var(--status-pass)" : "var(--text-primary)"};">${s.hydraAfter}/6 Heads</strong> ${s.newHydraHeads.length ? `(+${esc(s.newHydraHeads.join(", "))})` : "(no new head)"}</div>
            <div class="muted-text" style="font-size:11.5px;">↳ ${esc(s.hydraChestShift || "")}</div>
            <div><strong>Chimera 4-Form:</strong> ${s.chimeraBefore}/4 → <strong style="color:${s.chimeraDelta > 0 ? "var(--status-pass)" : "var(--text-primary)"};">${s.chimeraAfter}/4 Forms</strong> ${s.newChimeraForms.length ? `(+${esc(s.newChimeraForms.join(", "))})` : "(no new form)"}</div>
            <div class="muted-text" style="font-size:11.5px;">↳ ${esc(s.chimeraChestShift || "")}</div>
            <div><strong>UNM Template &amp; Keys:</strong> ${esc(s.unmImpact)}</div>
            <div class="muted-text" style="font-size:11.5px;">↳ ${esc(s.unmKeyShift || "")}</div>
            <div><strong>Book Cost:</strong> ${s.cdBooksLeft} CD Tomes left (${s.booksLeft} total) • <strong>Equipped Gear:</strong> ${s.equippedGear}/9</div>
          </div>
        </div>
      ` : `<div class="muted-text">Select a champion to simulate.</div>`;
      bodyHtml = `
        <div class="flex-row" style="gap:10px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">
          <label><strong>Build A:</strong></label>
          <select id="sel-whatif-a" style="font-size:12.5px;">
            ${cands.slice(0, 35).map(c => `<option value="${esc(c.name)}" ${c.name === defA ? "selected" : ""}>${esc(c.name)} (Score ${c.score})</option>`).join("")}
          </select>
          <span class="muted-text">vs.</span>
          <label><strong>Build B:</strong></label>
          <select id="sel-whatif-b" style="font-size:12.5px;">
            ${cands.slice(0, 35).map(c => `<option value="${esc(c.name)}" ${c.name === defB ? "selected" : ""}>${esc(c.name)} (Score ${c.score})</option>`).join("")}
          </select>
        </div>
        <div class="alert pass" style="margin-bottom:10px;">
          <div class="alert-title">What-If Simulation Verdict</div>
          <div class="alert-body">${esc(sim.verdict)}</div>
        </div>
        <div class="grid-2" style="gap:10px;">
          ${renderSimCol(sim.simA, "Option A")}
          ${renderSimCol(sim.simB, "Option B")}
        </div>
      `;
    } else if (teamComposerTab === "bookroi") {
      const broi = plan.bookRoi || { tomesKnown: false, targets: [] };
      bodyHtml = `
        <div class="alert info" style="margin-bottom:10px;">
          <div class="alert-title">Live Book ROI Scanner — Cooldown Breakpoints Only!</div>
          <div class="alert-body">Ranks every unbooked Epic &amp; Legendary strictly by <strong>Cooldown Tomes remaining</strong> and UNM/Hydra unlock value. Stop booking the moment key cooldowns land! ${broi.tomesKnown ? `(Owned: ${broi.tomesByRarity.Epic} Epic • ${broi.tomesByRarity.Legendary} Leg • ${broi.tomesByRarity.Mythical} Myth)` : "(Owned Tomes: Unknown — sync live Raid or enter counts in Resource Bank)"}</div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Champion</th><th>CD Books Left</th><th>Total Left</th><th>Recommended Action</th><th>Queue</th></tr></thead>
            <tbody>
              ${(broi.targets || []).map(t => `
                <tr class="${t.cdLeft === 1 ? "highlight-row" : ""}">
                  <td>
                    <strong>${esc(t.name)}</strong> <span class="badge ${t.rarity === "Legendary" ? "gold" : "void"}" style="font-size:9.5px;">${esc(t.rarity)}</span>
                    <div class="muted-text" style="font-size:11px;">${t.rank}★ Lvl ${t.level}${t.unlocks.length ? ` • ${esc(t.unlocks.join(", "))}` : ""}</div>
                  </td>
                  <td class="num"><span class="badge ${t.cdLeft === 0 ? "muted" : t.cdLeft === 1 ? "pass" : "gold"} mono">${esc(t.cdDisplay || `${t.cdLeft} CD`)}</span></td>
                  <td class="num mono">${t.booksLeft}/${t.booksTotal}</td>
                  <td><span class="badge ${t.badgeClass}" style="font-size:10px;">${esc(t.action)}</span></td>
                  <td style="white-space:nowrap;"><button class="btn btn-xs" style="white-space:nowrap;" data-roi-add-book="${esc(t.name)}" data-roi-tier="${esc(t.rarity)}" data-roi-cd="${t.cdLeft}" data-roi-tot="${t.booksLeft}">+ Queue</button></td>
                </tr>
              `).join("")}
              ${(broi.targets || []).length === 0 ? `<tr><td colspan="5" class="muted-text">No unbooked Epic/Legendary champions with synced skill data yet — run Live Sync with Raid open.</td></tr>` : ""}
            </tbody>
          </table>
        </div>
      `;
    } else if (teamComposerTab === "breadth") {
      const br = plan.rosterBreadth || { hydraRoles: [], tagRoles: [], factionRows: [] };
      const renderRoleBars = (list) => list.map(r => {
        const pct = Math.min(100, Math.round((r.count / Math.max(1, r.target)) * 100));
        return `
          <div style="margin-bottom:6px;">
            <div class="flex-between" style="font-size:12px;"><span>${esc(r.label)}</span><strong class="mono">${r.count}/${r.target}</strong></div>
            <div class="progress-track" style="height:6px;margin-top:2px;"><div class="progress-fill ${r.count >= r.target ? "pass" : "gold"}" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join("");
      bodyHtml = `
        ${br.hydraPhase ? `
          <div class="alert ${br.ownsMithrala ? "pass" : "info"}" style="margin-bottom:10px;padding:8px 12px;">
            <div class="alert-title">${br.ownsMithrala ? "Mithrala Owned ✓ — Post-Mithrala Graduation Cascade" : "Pre-Mithrala Routing — Spread Keys for 4–6 Doubled Chests"} (${esc(br.hydraPhase.label)})</div>
            <div class="alert-body">${esc(br.hydraPhase.detail)}</div>
          </div>
        ` : ""}
        <div class="grid-2" style="gap:10px;margin-bottom:10px;">
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
            <div class="flex-between" style="margin-bottom:8px;">
              <strong style="font-size:13px;">Hydra 3-Team Breadth (Target: 18× 6★)</strong>
              <span class="badge ${br.totalSixStars >= 18 ? "pass" : "gold"}">${br.totalSixStars}/18 built</span>
            </div>
            ${renderRoleBars(br.hydraRoles)}
          </div>
          <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;">
            <div class="flex-between" style="margin-bottom:8px;">
              <strong style="font-size:13px;">Tag Arena 3-Team Breadth (Target: 12× 6★)</strong>
              <span class="badge ${br.totalSixStars >= 12 ? "pass" : "info"}">${br.totalSixStars}/12 built</span>
            </div>
            ${renderRoleBars(br.tagRoles)}
          </div>
        </div>
        <details class="clean-drawer" style="margin-bottom:0;" open>
          <summary><span>Faction Wars Breadth Across All 15 Factions (${br.factionsReady}/15 Crypt-Ready)</span><span class="badge info">Live Roster</span></summary>
          <div class="grid-3" style="gap:6px;margin-top:8px;">
            ${(br.factionRows || []).map(f => `
              <div class="flex-between" style="padding:6px 8px;background:var(--bg-root);border:1px solid var(--border);border-radius:6px;font-size:11.5px;">
                <div><strong>${esc(f.faction)}</strong><div class="muted-text" style="font-size:10.5px;">${f.sixStars}×6★ • ${f.fiveStars}×5★(50)</div></div>
                <span class="badge ${f.badgeClass}" style="font-size:9.5px;">${esc(f.status)}</span>
              </div>
            `).join("")}
          </div>
        </details>
      `;
    } else if (teamComposerTab === "tagaudit") {
      const ta = plan.tagAudit || { totalAudited: 0, withTags: 0, missingCount: 0, coveragePct: 0, rows: [] };
      const q = tagAuditSearch.trim().toLowerCase();
      const filteredRows = (ta.rows || []).filter(r => {
        if (q && !r.name.toLowerCase().includes(q) && !r.role.toLowerCase().includes(q) && !(r.tags || []).some(t => t.toLowerCase().includes(q))) {
          return false;
        }
        if (tagAuditFilter === "missing") return r.missingTags;
        if (tagAuditFilter === "self_scoped") return (r.tags || []).some(t => /^(self_|single_|revive_tm_fill)/.test(t));
        if (tagAuditFilter !== "all") return (r.tags || []).includes(tagAuditFilter);
        return true;
      });
      bodyHtml = `
        <div class="alert ${ta.missingCount === 0 ? "pass" : "warn"}" style="margin-bottom:10px;">
          <div class="alert-title">Live Kit Tag Audit Workbench: ${ta.withTags}/${ta.totalAudited} Rare+ Champions Tagged (${ta.coveragePct}%)</div>
          <div class="alert-body">${ta.missingCount === 0 ? "100% of synced Rare+ champions have verified target-scoped live kit tags ✓" : `${ta.missingCount} champion(s) currently show 0 tags — click Sync Now (All) with Raid open to refresh with the latest Raid 12.0 target-scoped extractor.`}</div>
        </div>
        <div class="flex-between" style="margin-bottom:8px;gap:8px;flex-wrap:wrap;">
          <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
            <input type="text" id="inp-ta-search" placeholder="Search champion, role, or tag..." value="${esc(tagAuditSearch)}" style="width:230px;" />
            <select id="sel-ta-filter" style="width:210px;">
              <option value="all" ${tagAuditFilter === "all" ? "selected" : ""}>All Rare+ Champions (${ta.totalAudited})</option>
              <option value="missing" ${tagAuditFilter === "missing" ? "selected" : ""}>0 Tags Only (${ta.missingCount})</option>
              <option value="self_scoped" ${tagAuditFilter === "self_scoped" ? "selected" : ""}>Self / Single-Target Scoped Tags</option>
              <option value="block_damage" ${tagAuditFilter === "block_damage" ? "selected" : ""}>Tag: block_damage (Team)</option>
              <option value="unkillable" ${tagAuditFilter === "unkillable" ? "selected" : ""}>Tag: unkillable (Team)</option>
              <option value="revive" ${tagAuditFilter === "revive" ? "selected" : ""}>Tag: revive (Ally)</option>
              <option value="veil" ${tagAuditFilter === "veil" ? "selected" : ""}>Tag: veil (Team/Ally)</option>
              <option value="heal" ${tagAuditFilter === "heal" ? "selected" : ""}>Tag: heal (Team/Ally)</option>
              <option value="tm_boost" ${tagAuditFilter === "tm_boost" ? "selected" : ""}>Tag: tm_boost (Team)</option>
              <option value="cd_reset" ${tagAuditFilter === "cd_reset" ? "selected" : ""}>Tag: cd_reset (Team)</option>
              <option value="block_buffs" ${tagAuditFilter === "block_buffs" ? "selected" : ""}>Tag: block_buffs</option>
              <option value="block_debuffs" ${tagAuditFilter === "block_debuffs" ? "selected" : ""}>Tag: block_debuffs</option>
              <option value="hex" ${tagAuditFilter === "hex" ? "selected" : ""}>Tag: hex</option>
              <option value="provoke" ${tagAuditFilter === "provoke" ? "selected" : ""}>Tag: provoke</option>
              <option value="aoe_nuke" ${tagAuditFilter === "aoe_nuke" ? "selected" : ""}>Tag: aoe_nuke</option>
            </select>
          </div>
          <span class="muted-text mono">Showing ${filteredRows.length} of ${ta.totalAudited} Rare+ champions (no truncation • scroll-safe across 10s syncs)</span>
        </div>
        <div class="table-wrap" data-scroll-id="tag-audit-table" style="max-height:460px;overflow-y:auto;">
          <table>
            <thead><tr><th>Champion</th><th>Role</th><th>Gear</th><th>Extracted Target-Scoped Kit Tags &amp; Raw Skills</th></tr></thead>
            <tbody>
              ${filteredRows.map(r => `
                <tr class="${r.missingTags ? "highlight-row" : ""}">
                  <td><strong>${esc(r.name)}</strong> <span class="muted-text" style="font-size:11.5px;">(${esc(r.rarity)} ${r.rank}★)</span></td>
                  <td style="font-size:12px;">${esc(r.role)}</td>
                  <td class="num mono" style="font-size:12px;">${r.equippedGear}/${r.maxGearSlots || 9}${(r.maxGearSlots || 9) < 9 ? ` <span class="muted-text" style="font-size:10px;">(${r.equippedGear}/9)</span>` : ""}</td>
                  <td>
                    <div>
                      ${r.tags.length > 0
                        ? r.tags.map(t => `<span class="badge ${/^(self_|single_|revive_tm_fill)/.test(t) ? "muted" : "info"}" style="font-size:10px;margin:1px;">${esc(formatTagLabel(t))}</span>`).join("")
                        : `<span class="badge warn" style="font-size:10px;">0 TAGS — RE-SYNC</span>`}
                    </div>
                    ${(r.rawSkillEffects?.length || r.multipliers?.length) ? `
                      <details style="margin-top:4px;font-size:11.5px;">
                        <summary class="muted-text" style="cursor:pointer;">Inspect raw skills (${r.rawSkillEffects?.length || 0} effects${r.multipliers?.length ? ` • ${r.multipliers.length} mults` : ""})</summary>
                        <div style="margin-top:4px;padding:6px 8px;background:var(--bg-root);border:1px solid var(--border);border-radius:4px;font-family:var(--font-mono);font-size:11px;line-height:1.45;">
                          ${r.multipliers?.length ? `<div><strong>Mults:</strong> ${esc(r.multipliers.join(" | "))}</div>` : ""}
                          ${r.rawSkillEffects?.length ? `<div><strong>Raw Effects:</strong> ${esc(r.rawSkillEffects.join(" • "))}</div>` : ""}
                        </div>
                      </details>
                    ` : ""}
                  </td>
                </tr>
              `).join("")}
              ${filteredRows.length === 0 ? `<tr><td colspan="4" class="muted-text">No champions match your search/tag filter.</td></tr>` : ""}
            </tbody>
          </table>
        </div>
      `;
    } else if (teamComposerTab === "sparringpit") {
      const sp = plan.sparringPitAdvisor || { slots: [], nextRecommendations: [], unlockedSlots: 0, attentionSlots: 0 };
      bodyHtml = `
        <div class="alert ${sp.attentionSlots > 0 ? "warn" : "pass"}" style="margin-bottom:10px;">
          <div class="alert-title">Live Sparring Pit Optimizer (${sp.unlockedSlots}/5 Slots Unlocked${sp.attentionSlots > 0 ? ` • ${sp.attentionSlots} NEED ATTENTION!` : " • All Active Slots Training ✓"})</div>
          <div class="alert-body">${esc(sp.attentionSummary || sp.ruleTip)}</div>
        </div>

        ${sp.slots.length > 0 ? `
          <div class="grid-5" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-bottom:12px;">
            ${sp.slots.map(sl => {
              const locked = Number(sl.level || 0) <= 0;
              const nowMs = new Date(plan.utc?.nowIso || Date.now()).getTime();
              let minsToNext = null;
              if (!locked && !sl.is_empty && !sl.at_max_level) {
                if (sl.ready_to_level_up) minsToNext = 0;
                else if (sl.next_level_utc) {
                  const targetMs = new Date(sl.next_level_utc).getTime();
                  if (!isNaN(targetMs)) minsToNext = Math.max(0, Math.round((targetMs - nowMs) / 60000));
                } else if (sl.minutes_to_next_level != null && !isNaN(Number(sl.minutes_to_next_level))) {
                  minsToNext = Math.max(0, Math.round(Number(sl.minutes_to_next_level)));
                }
              }
              const isReadyNow = !locked && !sl.is_empty && !sl.at_max_level && (sl.ready_to_level_up || minsToNext === 0);
              const needsClick = sl.is_empty || sl.at_max_level || isReadyNow;
              const statusCls = locked ? "muted" : (needsClick ? "warn" : "pass");
              const statusTxt = locked ? "LOCKED"
                : sl.is_empty ? "EMPTY!"
                : sl.at_max_level ? "MAXED — SWAP!"
                : isReadyNow ? "READY TO LEVEL UP!"
                : (minsToNext != null ? `Next Lvl: ${formatDuration(minsToNext * 60000)}` : `TRAINING (${sl.hours_in_slot}h)`);
              return `
                <div style="padding:9px 10px;background:var(--bg-root);border:1px solid ${needsClick ? "var(--accent-gold)" : "var(--border)"};border-radius:var(--radius-sm);font-size:11.5px;">
                  <div class="flex-between" style="gap:4px;">
                    <strong>Slot #${sl.index + 1}</strong>
                    <span class="badge ${statusCls}" style="font-size:9px;">${statusTxt}</span>
                  </div>
                  <div style="margin-top:5px;font-weight:700;">${locked ? "Slot Locked" : sl.is_empty ? "No champion placed" : esc(sl.hero_name || `Hero #${sl.hero_id}`)}</div>
                  <div class="muted-text" style="font-size:10.5px;">${locked ? "Unlock to Lv1 after Gem Mine Lv3" : sl.is_empty ? "Drop #1 pick below in!" : `${sl.hero_grade}★ Lvl ${sl.hero_level}/${sl.max_level} • Pit Lv ${sl.level}${sl.xp_per_hour ? ` • ${Number(sl.xp_per_hour).toLocaleString()} XP/h` : ""}`}</div>
                </div>
              `;
            }).join("")}
          </div>
        ` : ""}

        <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
          <div class="flex-between" style="margin-bottom:8px;">
            <strong style="font-size:13px;">Recommended Champions to Place in Sparring Pit Next</strong>
            <span class="badge info" style="font-size:10px;">4★ Food &gt; Build Queue &gt; 3★ Fusion Food</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Priority</th><th>Champion</th><th>Current Lvl</th><th>Location</th><th>Why Next?</th></tr></thead>
              <tbody>
                ${(sp.nextRecommendations || []).map(r => `
                  <tr>
                    <td><span class="badge ${r.badgeClass}" style="font-size:10px;">${esc(r.tier)}</span></td>
                    <td><strong>${esc(r.name)}</strong> <span class="muted-text">(${esc(r.rarity)})</span></td>
                    <td class="num mono">${r.rank}★ Lvl ${r.level}/${r.maxLevel}</td>
                    <td class="muted-text" style="font-size:11px;">${esc(r.vaultType)}</td>
                    <td class="muted-text" style="font-size:11.5px;">${esc(r.why)}</td>
                  </tr>
                `).join("")}
                ${(sp.nextRecommendations || []).length === 0 ? `<tr><td colspan="5" class="muted-text">Sync live Raid roster to rank unleveled 4★ food &amp; build-queue champions for your Sparring Pit!</td></tr>` : ""}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (teamComposerTab === "grimforest") {
      const gf = plan.grimForestDecks || { normalDeck: { members: [] }, hardDeck: { members: [] }, abyssLocked: [] };
      const renderDeck = (deck, cls) => `
        <div style="padding:11px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
          <div class="flex-between" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <div>
              <strong style="font-size:13.5px;">${esc(deck.title)}</strong>
              <div class="muted-text" style="font-size:11px;">${esc(deck.subtitle)}</div>
            </div>
            <span class="badge ${cls}" style="font-size:10px;">${deck.readyCount}/${deck.total} Ready ✓</span>
          </div>
          <div style="display:grid;gap:4px;">
            ${(deck.members || []).map((m, idx) => `
              <div class="flex-between" style="gap:6px;flex-wrap:wrap;padding:5px 7px;border-radius:4px;background:rgba(255,255,255,0.025);font-size:11.5px;">
                <div>
                  <span class="muted-text mono">#${idx + 1}</span>
                  <strong>${esc(m.name)}</strong>
                  <span class="muted-text"> (${m.rank}★ L${m.level}${m.inVault ? " • Vault" : ""}) — ${esc(m.roleLabel)}</span>
                </div>
                <div class="flex-row" style="gap:4px;">
                  ${(m.flags || []).map(f => `<span class="badge ${f.cls}" style="font-size:9.5px;padding:1px 5px;">${esc(f.label)}</span>`).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
      bodyHtml = `
        <div class="alert info" style="margin-bottom:10px;">
          <div class="alert-title">Grim Forest Decks (Normal &amp; Hard) &amp; Abyss Devourer 28-Day Lockout Watch</div>
          <div class="alert-body">
            Distorted Energy: <strong>${gf.distortedEnergy}/30</strong>${gf.normalLevel > 0 ? ` • Live Normal Lvl <strong>${gf.normalLevel}</strong>` : ""}${gf.hardLevel > 0 ? ` • Live Hard Lvl <strong>${gf.hardLevel}</strong>` : ""}.
            ${gf.abyssLocked.length > 0 ? `<br/><strong>Abyss Devourer Locked (28d):</strong> ${gf.abyssLocked.map(n => `<span class="badge void" style="font-size:9.5px;margin-right:3px;">${esc(n)}</span>`).join("")}` : " No champions currently locked in Abyss Devourer."}
          </div>
        </div>
        <div class="grid-2" style="gap:12px;">
          ${renderDeck(gf.normalDeck, "pass")}
          ${renderDeck(gf.hardDeck, "void")}
        </div>
      `;
    } else if (teamComposerTab === "bonuses") {
      const lv = store.db.live_village || null;
      const ghEntries = lv?.great_hall ? Object.entries(lv.great_hall) : [];
      const abEntries = lv?.area_bonuses ? Object.entries(lv.area_bonuses) : [];
      bodyHtml = `
        ${(ghEntries.length > 0 || abEntries.length > 0) ? `
          <div class="grid-2" style="gap:10px;margin-bottom:10px;">
            <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:12px;">
              <div class="flex-between" style="margin-bottom:6px;"><strong>Live Great Hall (Total Lv ${lv.great_hall_total || 0})</strong><span class="badge pass" style="font-size:10px;">Max Stat: ${lv.great_hall_max_stat || 0}/10</span></div>
              ${ghEntries.map(([aff, stats]) => `<div style="margin-bottom:3px;"><strong>${esc(aff)}:</strong> <span class="muted-text">${Object.entries(stats).map(([k, v]) => `${esc(k)} ${v}`).join(" • ")}</span></div>`).join("") || `<div class="muted-text">No Great Hall levels yet</div>`}
            </div>
            <div style="padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:12px;">
              <div class="flex-between" style="margin-bottom:6px;"><strong>Live Arena Area Bonuses (Synced)</strong><span class="badge pass" style="font-size:10px;">LIVE • Direct Raid</span></div>
              ${abEntries.map(([loc, stats]) => `<div style="margin-bottom:3px;"><strong>${esc(loc)}:</strong> <span class="muted-text">${Object.entries(stats).map(([k, v]) => `${esc(k)} +${v}`).join(" • ")}</span></div>`).join("") || `<div class="muted-text">No Area Bonuses spent yet</div>`}
            </div>
          </div>
        ` : ""}
        <div class="alert info" style="margin-bottom:10px;">
          <div class="alert-title">Live Arena Area Bonus Routing (F2P Priority Order)</div>
          <div class="alert-body">Prioritize Hydra first (Ignore DEF, RES, ACC, SPD), then cheap Grade-1 FW Hard crests, then Cursed City — NEVER upgrade Demon Lord SPD mid-tune!</div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Area</th><th>Recommended Crests</th><th>Why</th></tr></thead>
            <tbody>
              ${(tc.liveArenaBonusPriority || []).map(row => `
                <tr class="${row.order === 1 ? "highlight-row" : ""}">
                  <td class="num"><span class="badge ${row.order === 4 ? "fail" : row.order === 1 ? "pass" : "info"}">#${row.order}</span></td>
                  <td><strong>${esc(row.area)}</strong></td>
                  <td style="font-size:12px;">${esc(row.focus)}</td>
                  <td class="muted-text" style="font-size:12px;">${esc(row.why)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (teamComposerTab === "arena") {
      const ar = evaluateArenaAdvisor(store.db);
      const affPill = (aff) => {
        const cls = aff === "Void" ? "void" : aff === "Spirit" ? "pass" : aff === "Force" ? "fail" : "info";
        return `<span class="badge ${cls}" style="font-size:9.5px;">${esc(aff || "?")}</span>`;
      };
      const renderDefRow = (d) => `
        <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 6px;border-radius:4px;background:rgba(255,255,255,0.04);border:1px solid ${d.is_leader ? "var(--accent-gold)" : "var(--border)"};font-size:11px;">
          ${d.is_leader ? `<span title="Leader" style="color:var(--accent-gold);">★</span>` : ""}
          <strong>${esc(d.name)}</strong>
          ${affPill(d.affinity)}
          <span class="muted-text mono" style="font-size:10px;">${d.rank}★ L${d.level}${d.awakening > 0 ? ` • ${d.awakening}★Soul` : ""}${d.empower > 0 ? ` +${d.empower}` : ""}</span>
          ${d.is_leader && d.speed_aura_pct > 0 ? `<span class="badge gold" style="font-size:9px;">${d.speed_aura_pct}% SPD</span>` : ""}
        </span>
      `;
      bodyHtml = `
        <div class="alert info" style="margin-bottom:10px;">
          <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
            <div class="alert-title">Live Classic &amp; Tag Team Arena Matchup Scanner (100% Read-Only • Public Roster Only)</div>
            <div class="flex-row" style="gap:6px;">
              <button class="btn btn-xs ${arenaSubTab === "classic" ? "btn-primary" : ""}" data-arena-sub="classic">Classic Arena (${ar.classicOpponents.length}${ar.easyClassicCount > 0 ? ` • ${ar.easyClassicCount} Easy!` : ""})</button>
              <button class="btn btn-xs ${arenaSubTab === "tag" ? "btn-primary" : ""}" data-arena-sub="tag">Tag Team 3v3 (${ar.tagOpponents.length}${ar.winnableTagCount > 0 ? ` • ${ar.winnableTagCount} Winnable` : ""})</button>
            </div>
          </div>
          <div class="alert-body">
            Reads only public Arena defense info visible on screen (names, affinities, ranks, awakenings, power &amp; public Speed Auras) to spot free farm wins, warn about PvP traps, and suggest counter-teams from your roster (your fastest synced champ: <strong>${ar.userFastestSpd} SPD</strong>). Zero combat automation.
          </div>
        </div>

        ${arenaSubTab === "classic" ? (ar.classicOpponents.length > 0 ? `
          <div style="display:grid;gap:9px;">
            ${ar.classicOpponents.map(opp => `
              <div style="padding:10px 12px;background:var(--bg-root);border:1px solid ${opp.status === "victory" ? "rgba(52,211,153,0.3)" : opp.eval.cls === "pass" ? "rgba(52,211,153,0.5)" : "var(--border)"};border-radius:var(--radius-sm);opacity:${opp.status === "victory" ? "0.62" : "1"};">
                <div class="flex-between" style="gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                  <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">#${opp.index} ${esc(opp.name)}</strong>
                    <span class="badge muted mono" style="font-size:10px;">${opp.power > 0 ? `${Math.round(opp.power / 1000)}k Power` : "Power N/A"}</span>
                    ${opp.status === "victory" ? `<span class="badge pass" style="font-size:10px;">DEFEATED ✓</span>` : `<span class="badge ${opp.eval.cls}" style="font-size:10px;">${esc(opp.eval.tier)}</span>`}
                    ${(opp.eval.threats || []).map(t => `<span class="badge warn" style="font-size:9.5px;">${esc(t)}</span>`).join("")}
                  </div>
                </div>
                <div class="flex-row" style="gap:5px;flex-wrap:wrap;margin-bottom:7px;">
                  ${opp.defenders.map(renderDefRow).join("")}
                </div>
                ${(opp.eval.counters || []).length > 0 ? `<div class="muted-text" style="font-size:11.5px;margin-bottom:6px;"><strong>Tactics:</strong> ${esc(opp.eval.counters.join(" • "))}</div>` : ""}
                ${opp.counterSquad.length > 0 ? `
                  <div style="font-size:11.5px;padding-top:6px;border-top:1px solid var(--border);">
                    <strong style="color:var(--status-pass);">Suggested Counter Squad:</strong>
                    ${opp.counterSquad.map(m => `<span class="badge info" style="font-size:10px;margin:1px 2px;">${esc(m.name)} (${esc(m.affinity)} • ${m.speed} SPD)</span>`).join("")}
                  </div>
                ` : ""}
              </div>
            `).join("")}
          </div>
        ` : `<div class="muted-text">No Classic Arena opponents synced yet — open the <strong>Classic Arena</strong> opponent list in Raid and click <strong>Sync Now</strong>!</div>`) : (ar.tagOpponents.length > 0 ? `
          <div style="display:grid;gap:12px;">
            ${ar.tagOpponents.map(opp => `
              <div style="padding:11px 12px;background:var(--bg-root);border:1px solid ${opp.pairing.resultClass === "pass" ? "rgba(52,211,153,0.45)" : "var(--border)"};border-radius:var(--radius-sm);opacity:${opp.status === "victory" ? "0.62" : "1"};">
                <div class="flex-between" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:13.5px;">#${opp.index} ${esc(opp.name)}</strong>
                    <span class="badge muted mono" style="font-size:10px;">${opp.totalPower > 0 ? `${Math.round(opp.totalPower / 1000)}k Total` : ""}</span>
                    ${opp.status === "victory" ? `<span class="badge pass" style="font-size:10px;">DEFEATED ✓</span>` : `<span class="badge ${opp.pairing.resultClass}" style="font-size:10px;">${esc(opp.pairing.projectedResult)}</span>`}
                  </div>
                </div>
                <div style="display:grid;gap:6px;">
                  ${opp.teams.map((tm, ti) => {
                    const matchRow = opp.pairing.pairings.find(p => p.defIdx === ti);
                    return `
                      <div style="padding:7px 9px;background:rgba(255,255,255,0.025);border:1px solid var(--border);border-radius:5px;">
                        <div class="flex-between" style="gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                          <span style="font-size:11.5px;"><strong>Defense ${ti + 1}</strong> <span class="muted-text mono">(${tm.combat_power > 0 ? `${Math.round(tm.combat_power / 1000)}k` : "—"})</span></span>
                          ${matchRow ? `<span class="badge ${matchRow.winPct >= 55 ? "pass" : "warn"}" style="font-size:9.5px;">Assign ${esc(matchRow.sq.label.split("(")[0].trim())} (~${matchRow.winPct}% est)</span>` : ""}
                        </div>
                        <div class="flex-row" style="gap:4px;flex-wrap:wrap;margin-bottom:4px;">
                          ${tm.defenders.map(renderDefRow).join("")}
                        </div>
                        ${matchRow?.sq?.members?.length ? `
                          <div class="muted-text" style="font-size:11px;">
                            <strong style="color:var(--status-pass);">Your Squad:</strong> ${esc(matchRow.sq.members.map(m => `${m.name} (${m.affinity})`).join(", "))}
                          </div>
                        ` : ""}
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        ` : `<div class="muted-text">No Tag Team Arena (3v3) opponents synced yet — open the <strong>Tag Team Arena</strong> opponent list in Raid and click <strong>Sync Now</strong>!</div>`)}
      `;
    }

    const arenaPreview = evaluateArenaAdvisor(store.db);
    const arenaEasyTot = arenaPreview.easyClassicCount + arenaPreview.winnableTagCount;

    return `
      <div class="card section-gap">
        <div class="card-header">
          <div>
            <h2 class="card-title">Best Activity Teams &amp; Universal Planning Suite</h2>
            <p class="card-subtitle">Current Focus: <strong>${esc(tc.activeGate?.title || "")}</strong> — Top 3 Teams, Arena PvP Scanner, Grim Forest Decks, UNM, Hydra, Chimera, What-If, Book ROI &amp; Area Bonuses</p>
          </div>
          <div class="flex-row" style="gap:5px;flex-wrap:wrap;">
            <button class="btn btn-sm ${teamComposerTab === "top3" ? "btn-primary" : ""}" data-team-tab="top3">Top 3 Teams</button>
            <button class="btn btn-sm ${teamComposerTab === "arena" ? "btn-primary" : ""}" data-team-tab="arena">Arena PvP${arenaEasyTot > 0 ? ` (${arenaEasyTot} ✓)` : ""}</button>
            <button class="btn btn-sm ${teamComposerTab === "grimforest" ? "btn-primary" : ""}" data-team-tab="grimforest">Grim Forest Decks</button>
            <button class="btn btn-sm ${teamComposerTab === "sparringpit" ? "btn-primary" : ""}" data-team-tab="sparringpit">Sparring Pit${plan.sparringPitAdvisor?.attentionSlots ? ` (${plan.sparringPitAdvisor.attentionSlots}!)` : ""}</button>
            <button class="btn btn-sm ${teamComposerTab === "unm" ? "btn-primary" : ""}" data-team-tab="unm">UNM &amp; Tune Calc</button>
            <button class="btn btn-sm ${teamComposerTab === "hydra" ? "btn-primary" : ""}" data-team-tab="hydra">Hydra (${hy.headsCoveredCount}/6)</button>
            <button class="btn btn-sm ${teamComposerTab === "chimera" ? "btn-primary" : ""}" data-team-tab="chimera">Chimera (${ch.formsCoveredCount}/4)</button>
            <button class="btn btn-sm ${teamComposerTab === "whatif" ? "btn-primary" : ""}" data-team-tab="whatif">What-If (X vs Y)</button>
            <button class="btn btn-sm ${teamComposerTab === "bookroi" ? "btn-primary" : ""}" data-team-tab="bookroi">Book ROI</button>
            <button class="btn btn-sm ${teamComposerTab === "breadth" ? "btn-primary" : ""}" data-team-tab="breadth">Breadth (18/12/FW)</button>
            <button class="btn btn-sm ${teamComposerTab === "bonuses" ? "btn-primary" : ""}" data-team-tab="bonuses">Area Bonuses</button>
            <button class="btn btn-sm ${teamComposerTab === "tagaudit" ? "btn-primary" : ""}" data-team-tab="tagaudit">Tag Audit</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px;margin-bottom:12px;">
          ${(tc.gates || []).map(g => {
            const isAct = tc.activeGate && tc.activeGate.gate === g.gate;
            return `
              <div style="padding:7px 9px;background:var(--bg-root);border:1px solid ${g.done ? "rgba(52,211,153,0.45)" : isAct ? "var(--accent-gold)" : "var(--border)"};border-radius:6px;font-size:11px;">
                <div class="flex-between" style="gap:4px;">
                  <strong>Gate ${g.gate}</strong>
                  <span class="badge ${g.done ? "pass" : isAct ? "gold" : "muted"}" style="font-size:9px;">${esc(g.status)}</span>
                </div>
                <div style="font-weight:600;margin-top:3px;color:${g.done ? "var(--status-pass)" : "var(--text-primary)"};">${esc(g.title.replace(/^Gate \d+:\s*/, ""))}</div>
                <div class="muted-text" style="font-size:10px;margin-top:2px;">${esc(g.summary)}</div>
              </div>
            `;
          }).join("")}
        </div>

        ${bodyHtml}
      </div>
    `;
  })() : "";

  return `
    ${buildAdvisorHtml}
    ${teamComposerHtml}
    ${roadmapAndBooksHtml ? `<div class="section-gap">${roadmapAndBooksHtml}</div>` : ""}
    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Strategic Champion Roster &amp; Minotaur 15 Queue (${all.length} Champions)</h2>
          <p class="card-subtitle">Feeds Minotaur off-season farming (${plan.energy.minoQueue.length} needing scrolls) and Scarab/Boss blocker checks</p>
        </div>
        <div class="flex-row">
          <input type="text" id="inp-roster-search" placeholder="Search champion..." value="${esc(rosterSearch)}" style="width:180px;" />
          <select id="sel-roster-filter" style="width:170px;">
            <option value="all" ${rosterFilter === "all" ? "selected" : ""}>All Champions</option>
            <option value="mino" ${rosterFilter === "mino" ? "selected" : ""}>Minotaur 15 Queue</option>
            <option value="scarab" ${rosterFilter === "scarab" ? "selected" : ""}>Scarab Candidates</option>
            <option value="bloodshield" ${rosterFilter === "bloodshield" ? "selected" : ""}>Has Bloodshield</option>
          </select>
          <button class="btn btn-primary btn-sm" data-goto-tab="sync">Import HellHades CSV</button>
          ${store.db.account_snapshot?.progression_profile?.hh_shared_url ? `<a class="btn btn-sm" href="${esc(store.db.account_snapshot.progression_profile.hh_shared_url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Open HH Shared Profile ↗</a>` : ""}
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Champion</th>
              <th>Rarity / Affinity</th>
              <th>Rank / Lvl</th>
              <th>Gear &amp; Live Stats (Current vs. Last Full)</th>
              <th>Masteries</th>
              <th>Bloodshield</th>
              <th>Role Tags &amp; Notes</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(c => {
              const maxSlots = Number(c.max_gear_slots || (Number(c.ascension || 0) >= 6 ? 9 : Number(c.ascension || 0) >= 5 ? 8 : Number(c.rank || 0) >= 4 ? 7 : 6));
              const eqCnt = Number(c.equipped_gear_count || 0);
              const isFull = eqCnt >= maxSlots;
              const cs = c.current_stats || null;
              const lf = c.last_full_stats || null;
              const fmtStats = (st) => st ? `SPD ${st.speed || 0} • ACC ${st.acc || 0} • RES ${st.res || 0}${st.crit_rate ? ` • CR ${st.crit_rate}%` : ""}` : "";
              return `
              <tr>
                <td>
                  <strong>${esc(c.name)}</strong> ${c.locked_core ? `<span class="badge gold">CORE</span>` : ""}
                  ${c.awakening > 0 ? `<span class="badge fail" style="font-size:9.5px;margin-left:3px;">${c.awakening}★</span>` : ""}
                  <a href="https://hellhades.com/raid/champions/${esc(String(c.name || "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""))}/" target="_blank" rel="noopener noreferrer" class="muted-text" style="font-size:10.5px;margin-left:5px;text-decoration:none;" title="View ${esc(c.name)} on HellHades">HH ↗</a>
                </td>
                <td>
                  <span class="badge ${c.rarity === "Legendary" ? "gold" : c.rarity === "Mythical" ? "fail" : c.rarity === "Epic" ? "void" : "info"}">${esc(c.rarity)}</span>
                  <span class="badge muted">${esc(c.affinity)}</span>
                </td>
                <td class="num">${c.rank}★ Lvl ${c.level}</td>
                <td style="font-size:11px;min-width:195px;">
                  <div>
                    <span class="badge ${isFull ? "pass" : eqCnt > 0 ? "warn" : "muted"}" style="font-size:9.5px;">${eqCnt}/${maxSlots} ${isFull ? "FULL ✓" : "SWAPPED"}</span>
                    ${cs ? `<span class="mono" style="margin-left:4px;">${esc(fmtStats(cs))}</span>` : ""}
                  </div>
                  ${Array.isArray(c.equipped_sets) && c.equipped_sets.length > 0 ? `<div class="muted-text" style="font-size:10px;">Sets: ${esc(c.equipped_sets.join(", "))}</div>` : ""}
                  ${!isFull && lf ? `<div style="font-size:10px;color:var(--accent-gold);margin-top:2px;"><strong>Last Full (${lf.max_slots || maxSlots}/${lf.max_slots || maxSlots}):</strong> <span class="mono">${esc(fmtStats(lf))}</span>${Array.isArray(lf.sets) && lf.sets.length ? ` (${esc(lf.sets.join(", "))})` : ""}</div>` : ""}
                </td>
                <td>
                  <button class="btn btn-sm" data-toggle-champ-field="${esc(c.champ_id)}" data-field="masteries_done">
                    ${c.masteries_done ? "✅ Done" : "⏳ Needs Mino 15"}
                  </button>
                </td>
                <td>
                  <button class="btn btn-sm" data-toggle-champ-field="${esc(c.champ_id)}" data-field="has_bloodshield">
                    ${c.has_bloodshield ? "🛡️ Yes" : "— No"}
                  </button>
                </td>
                <td>
                  <div class="flex-row" style="margin-bottom:3px;">
                    ${(c.role_tags || []).map(t => `<span class="badge muted">${esc(formatTagLabel(t))}</span>`).join("")}
                  </div>
                  <div class="muted-text">${esc(c.notes)}</div>
                </td>
                <td><button class="btn btn-sm btn-danger" data-delete-champ="${esc(c.champ_id)}">Remove</button></td>
              </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card section-gap">
      <div class="card-header">
        <h2 class="card-title">Add Champion Manually</h2>
      </div>
      <div class="form-grid">
        <div class="field"><label>Champion Name</label><input type="text" id="new-champ-name" placeholder="e.g., Urost the Soulcage" /></div>
        <div class="field"><label>Rarity</label>
          <select id="new-champ-rarity"><option>Legendary</option><option selected>Epic</option><option>Rare</option><option>Mythical</option><option>Uncommon</option></select>
        </div>
        <div class="field"><label>Affinity</label>
          <select id="new-champ-affinity"><option>Spirit</option><option>Force</option><option>Magic</option><option>Void</option></select>
        </div>
        <div class="field"><label>Rank (1-6)</label><input type="number" id="new-champ-rank" min="1" max="6" value="6" /></div>
        <div class="field"><label>Role Tags (comma separated)</label><input type="text" id="new-champ-tags" placeholder="scarab_solo, minotaur_queue" /></div>
        <div class="field" style="display:flex;align-items:flex-end;">
          <button class="btn btn-primary" id="btn-add-champ" style="width:100%;">+ Add Champion</button>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// VIEW 5B: LOCAL GEAR OPTIMIZER (CHAMPION & JOINT WHOLE-TEAM SOLVER)
// =========================================================================
function getAllGearPoolChamps() {
  const map = new Map();
  for (const c of [...(store.db.roster_champions || []), ...(store.db.build_candidates || [])]) {
    if (!c?.name) continue;
    const key = c.champ_id ? `id:${c.champ_id}` : c.name.trim().toLowerCase();
    const prev = map.get(key);
    const score = Number(c.rank || 0) * 1000 + Number(c.level || 0) * 10 + Number(c.equipped_gear_count || 0);
    const pScore = prev ? (Number(prev.rank || 0) * 1000 + Number(prev.level || 0) * 10 + Number(prev.equipped_gear_count || 0)) : -1;
    if (!prev || score > pScore) map.set(key, { ...c, _optKey: key });
  }
  return [...map.values()].sort((a, b) =>
    Number(b.rank || 0) - Number(a.rank || 0)
    || Number(b.level || 0) - Number(a.level || 0)
    || String(a.name).localeCompare(String(b.name))
  );
}

function renderGearOptimizer(plan) {
  const allChamps = getAllGearPoolChamps();
  const champByKey = new Map(allChamps.map(c => [c._optKey, c]));
  const liveArts = Array.isArray(store.db.live_artifacts) ? store.db.live_artifacts : [];
  const vil = store.db.live_village || {};
  const gh = vil.great_hall || {};
  const areaBonuses = vil.area_bonuses || {};
  const fg = store.db.live_faction_guardians || {};
  const presets = buildGearPresets(store.db, plan);

  // Auto-seed initial team rows & single champ pick on first visit
  if (gearOptState.teamRows.length === 0 && allChamps.length > 0) {
    const defPreset = presets[0];
    if (defPreset && defPreset.members.length >= 2) {
      gearOptState.targetArea = defPreset.targetArea || "Hydra";
      gearOptState.enemyDef = defPreset.enemyDef || 2400;
      gearOptState.teamRows = defPreset.members.map(m => ({
        champKey: m.champ.champ_id ? `id:${m.champ.champ_id}` : m.champ.name.trim().toLowerCase(),
        goal: m.goal || "balanced",
        minSpd: m.constraints?.minSpd ? String(m.constraints.minSpd) : "",
        maxSpd: m.constraints?.maxSpd ? String(m.constraints.maxSpd) : "",
        minAcc: m.constraints?.minAcc ? String(m.constraints.minAcc) : "",
        minRes: m.constraints?.minRes ? String(m.constraints.minRes) : "",
        minCr: m.constraints?.minCr ? String(m.constraints.minCr) : "",
        weight: String(m.weight || 1.0),
        forbidTuneUnsafe: Boolean(m.constraints?.forbidTuneUnsafe)
      }));
    } else {
      gearOptState.teamRows = allChamps.slice(0, Math.min(5, allChamps.length)).map(c => ({
        champKey: c._optKey,
        goal: String(c.role || "").toLowerCase() === "attack" ? "damage" : "balanced",
        minSpd: "180", maxSpd: "", minAcc: "", minRes: "", minCr: String(c.role || "").toLowerCase() === "attack" ? "100" : "",
        weight: "1.0", forbidTuneUnsafe: false
      }));
    }
  }
  if (!gearOptState.single.champKey && allChamps.length > 0) {
    gearOptState.single.champKey = allChamps[0]._optKey;
  }

  const selAreaBonus = gearOptState.targetArea ? (areaBonuses[gearOptState.targetArea] || {}) : {};
  const areaBonusPills = Object.entries(selAreaBonus)
    .filter(([, lv]) => Number(lv) > 0)
    .map(([st, lv]) => {
      const n = Number(lv);
      const txt = st === "SPD" ? `+${n * 2} SPD`
        : (st === "ACC" || st === "RES") ? `+${n * 8} ${st}`
        : st === "CDMG" ? `+${n * 3}% C.DMG`
        : `+${n * 2}% ${st}`;
      return `<span class="badge pass" style="font-size:10px;">${esc(txt)} (Lv${n})</span>`;
    }).join("");

  const fgCount = Object.values(fg).reduce((acc, rMap) => acc + Object.values(rMap || {}).reduce((s, v) => s + Number(v || 0), 0), 0);
  const champOptionsHtml = (selectedKey) => allChamps.map(c => `
    <option value="${esc(c._optKey)}" ${c._optKey === selectedKey ? "selected" : ""}>${esc(c.name)} (${esc(c.rarity)} ${c.rank}★ L${c.level} • ${esc(c.affinity)})</option>
  `).join("");

  const fmtSubstats = (subs) => (subs || []).map(sb => {
    const lbl = STAT_ID_LABELS[sb[0]] || "?";
    const tot = Math.round((Number(sb[1] || 0) + Number(sb[3] || 0)) * 10) / 10;
    const gTxt = Number(sb[3] || 0) > 0 ? ` (+${Math.round(sb[3] * 10) / 10}g)` : "";
    return `${lbl} ${tot}${sb[2] ? "%" : ""}${gTxt}`;
  }).join(" • ");

  const renderEquipTable = (b) => `
    <div class="table-wrap" style="margin-top:8px;">
      <table>
        <thead>
          <tr><th>Slot</th><th>Set</th><th>Rank/Lvl</th><th>Main Stat</th><th>Substats (Incl. Glyphs)</th><th>Fastest Raid Locator</th></tr>
        </thead>
        <tbody>
          ${(b.orderedPieces || []).map(p => `
            <tr>
              <td><strong>${esc(p.slotLabel)}</strong></td>
              <td><span class="badge info" style="font-size:10px;">${esc(p.setName)}</span></td>
              <td class="mono" style="font-size:11.5px;">${p.rank}★ +${p.lvl}${p.projected16 ? ` <span class="badge gold" style="font-size:9px;">→+16</span>` : ""}</td>
              <td class="mono" style="font-size:11.5px;"><strong>${esc(p.primaryLabel)}</strong></td>
              <td class="muted-text" style="font-size:11px;">${esc(fmtSubstats(p.rawSubstats))}</td>
              <td>
                <span class="badge ${p.alreadyOnChamp ? "pass" : p.locatorMode === "swap_champ" ? "warn" : p.locatorMode === "inv_top" ? "info" : "muted"}" style="font-size:10px;">
                  ${esc(p.locatorText || (p.alreadyOnChamp ? "Already Equipped ✓" : p.ownerName))}
                </span>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  const renderStatStrip = (b) => {
    const st = b.stats;
    const gb = b.globals || {};
    const ghTxt = gb.ghBonus ? `GH (${b.champ.affinity}): +${gb.ghBonus.acc} ACC, +${gb.ghBonus.res} RES, +${gb.ghBonus.cd}% CD, +${gb.ghBonus.hpPct}% HP/+${gb.ghBonus.atkPct}% ATK/+${gb.ghBonus.defPct}% DEF` : "";
    const arTxt = gearOptState.targetArea && gb.areaBonus
      ? ` • Area (${gearOptState.targetArea}): +${gb.areaBonus.spd} SPD, +${gb.areaBonus.acc} ACC, +${gb.areaBonus.ignDef}% IgnDEF`
      : "";
    const fgTxt = gb.fgTier > 0 ? ` • Faction Guard Tier ${gb.fgTier}` : "";
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(82px,1fr));gap:6px;margin-top:8px;">
        <div class="stat-pill"><span class="muted-text">HP</span><strong class="mono">${st.hp.toLocaleString()}</strong></div>
        <div class="stat-pill"><span class="muted-text">ATK</span><strong class="mono">${st.atk.toLocaleString()}</strong></div>
        <div class="stat-pill"><span class="muted-text">DEF</span><strong class="mono">${st.def.toLocaleString()}</strong></div>
        <div class="stat-pill"><span class="muted-text">SPD</span><strong class="mono" style="color:var(--accent-gold);">${st.spd} <span class="muted-text" style="font-size:9.5px;">(${st.trueSpd})</span></strong></div>
        <div class="stat-pill"><span class="muted-text">C.RATE</span><strong class="mono">${st.cr}%</strong></div>
        <div class="stat-pill"><span class="muted-text">C.DMG</span><strong class="mono">${st.cd}%</strong></div>
        <div class="stat-pill"><span class="muted-text">ACC</span><strong class="mono">${st.acc}</strong></div>
        <div class="stat-pill"><span class="muted-text">RES</span><strong class="mono">${st.res}</strong></div>
        <div class="stat-pill"><span class="muted-text">IgnDEF</span><strong class="mono">${st.ignDef}%</strong></div>
        <div class="stat-pill"><span class="muted-text">Eff.DMG</span><strong class="mono" style="color:var(--status-pass);">${st.effDmg.toLocaleString()}</strong></div>
        <div class="stat-pill"><span class="muted-text">EHP</span><strong class="mono">${Math.round(st.ehp / 1000)}k</strong></div>
      </div>
      <div class="muted-text" style="font-size:11px;margin-top:6px;">
        ${esc(ghTxt + arTxt + fgTxt)}
      </div>
    `;
  };

  let resultsHtml = "";
  const res = gearOptState.result;
  if (res && res.mode === "team_joint" && res.ok) {
    const js = res.jointSummary;
    const gs = res.greedySummary;
    const beatGreedy = res.floorsGained > 0 || res.pctGain > 0;
    resultsHtml = `
      <div class="card section-gap" style="border-color:${beatGreedy ? "var(--status-pass)" : "var(--border)"};">
        <div class="card-header">
          <div>
            <h2 class="card-title">Whole-Team Joint Optimization Result (${res.teamBuilds.length} Champions • ${res.elapsedMs}ms)</h2>
            <p class="card-subtitle">Evaluated all ${res.teamBuilds.length} champions simultaneously + ran cross-champion piece swaps &amp; bank transfers across ${res.totalArtifactsScanned.toLocaleString()} live artifacts</p>
          </div>
          <span class="badge ${js.allMetCount === js.totalChamps ? "pass" : "warn"}">${js.allMetCount}/${js.totalChamps} All Floors Met</span>
        </div>

        <div class="alert ${beatGreedy ? "pass" : "info"}" style="margin-bottom:12px;">
          <div class="alert-title">
            Whole-Team Joint Solver vs. Top-Down Greedy Checklist:
            ${res.floorsGained > 0 ? `+${res.floorsGained} Extra Champion Floor${res.floorsGained > 1 ? "s" : ""} Unlocked!` : ""}
            ${res.pctGain > 0 ? ` +${res.pctGain}% Higher Total Team Capability` : " Matched Optimal Top-Down Allocation"}
          </div>
          <div class="alert-body">
            <strong>Whole-Team Joint:</strong> ${js.allMetCount}/${js.totalChamps} floors met • Team Perf ${Math.round(js.weightedNormSum)} (Weakest link: ${Math.round(js.minNorm)}%)
            &nbsp;|&nbsp;
            <strong>Top-Down Greedy:</strong> ${gs.allMetCount}/${gs.totalChamps} floors met • Team Perf ${Math.round(gs.weightedNormSum)} (Weakest link: ${Math.round(gs.minNorm)}%)
            ${res.tradeNotes.length > 0 ? `
              <ul style="margin:6px 0 0 18px;padding:0;line-height:1.45;">
                ${res.tradeNotes.map(n => `<li>${esc(n)}</li>`).join("")}
              </ul>
            ` : ""}
          </div>
        </div>

        <div style="display:grid;gap:12px;">
          ${res.teamBuilds.map((b, idx) => !b ? "" : `
            <div style="padding:12px;background:var(--bg-root);border:1px solid ${b.eval.allMet ? "rgba(52,211,153,0.45)" : "var(--accent-gold)"};border-radius:var(--radius-sm);">
              <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
                <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:14px;">#${idx + 1} ${esc(b.champ.name)}</strong>
                  <span class="badge muted" style="font-size:10px;">${esc(b.champ.affinity)} • ${esc(b.champ.faction)} • ${esc(b.scalingStat)}-Scaler</span>
                  <span class="badge ${b.eval.allMet ? "pass" : "warn"}" style="font-size:10px;">
                    ${b.eval.allMet ? "ALL FLOORS MET ✓" : b.eval.checks.filter(x => !x.ok).map(x => x.text).join(" • ")}
                  </span>
                  ${(b.stats.activeSets || []).map(s => `<span class="badge info" style="font-size:10px;">${esc(s)}</span>`).join("")}
                </div>
                <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                  <span class="badge ${b.swapsNeeded === 0 ? "pass" : "gold"}" style="font-size:10px;">${b.swapsNeeded} Piece Swap${b.swapsNeeded === 1 ? "" : "s"} Needed</span>
                  ${b.champ.champ_id && b.swapsNeeded > 0 ? `
                    <button class="btn btn-xs btn-primary" data-smart-equip="team:${idx}" ${smartEquipState.status?.running ? "disabled" : ""} title="Open ${esc(b.champ.name)}'s Artifacts screen in Raid (Fullscreen or Docked), then click — uses Raid's Filter panel + Hide Set Filters + live memory verification (ESC = Instant Stop)">
                      ⚡ Smart Equip in Raid
                    </button>
                    <button class="btn btn-xs" data-gear-checklist="team:${idx}" title="Pin this build to the Pop-Out Rail Gear tab">
                      ✓ Pin to Rail
                    </button>
                  ` : ""}
                </div>
              </div>
              ${renderStatStrip(b)}
              <details style="margin-top:8px;" ${idx === 0 ? "open" : ""}>
                <summary class="muted-text" style="cursor:pointer;font-size:12px;font-weight:600;">Piece-by-Piece Equip Sheet (${b.orderedPieces.length} slots • click to expand/collapse)</summary>
                ${renderEquipTable(b)}
              </details>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  } else if (res && res.mode === "single" && res.ok) {
    resultsHtml = `
      <div class="card section-gap">
        <div class="card-header">
          <div>
            <h2 class="card-title">Top ${res.builds.length} Builds for ${esc(res.champion.name)} (${res.elapsedMs}ms)</h2>
            <p class="card-subtitle">Scanned ${res.totalArtifactsScanned.toLocaleString()} live artifacts • ${esc(res.scalingStat)}-Scaling • Area: ${esc(res.targetArea || "Global")}</p>
          </div>
        </div>
        <div style="display:grid;gap:12px;">
          ${res.builds.map((b, idx) => `
            <div style="padding:12px;background:var(--bg-root);border:1px solid ${idx === 0 && b.eval.allMet ? "rgba(52,211,153,0.5)" : "var(--border)"};border-radius:var(--radius-sm);">
              <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
                <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:14px;">Build #${idx + 1}</strong>
                  <span class="badge ${b.eval.allMet ? "pass" : "warn"}" style="font-size:10px;">
                    ${b.eval.allMet ? "ALL FLOORS MET ✓" : b.eval.checks.filter(x => !x.ok).map(x => x.text).join(" • ")}
                  </span>
                  ${(b.stats.activeSets || []).map(s => `<span class="badge info" style="font-size:10px;">${esc(s)}</span>`).join("")}
                </div>
                <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                  <span class="badge ${b.swapsNeeded === 0 ? "pass" : "gold"}" style="font-size:10px;">${b.swapsNeeded} Swap${b.swapsNeeded === 1 ? "" : "s"} Needed</span>
                  ${b.champ.champ_id && b.swapsNeeded > 0 ? `
                    <button class="btn btn-xs btn-primary" data-smart-equip="single:${idx}" ${smartEquipState.status?.running ? "disabled" : ""} title="Open ${esc(b.champ.name)}'s Artifacts screen in Raid (Fullscreen or Docked), then click — uses Raid's Filter panel + Hide Set Filters + live memory verification (ESC = Instant Stop)">
                      ⚡ Smart Equip in Raid
                    </button>
                    <button class="btn btn-xs" data-gear-checklist="single:${idx}" title="Pin this build to the Pop-Out Rail Gear tab">
                      ✓ Pin to Rail
                    </button>
                  ` : ""}
                </div>
              </div>
              ${renderStatStrip(b)}
              <details style="margin-top:8px;" ${idx === 0 ? "open" : ""}>
                <summary class="muted-text" style="cursor:pointer;font-size:12px;font-weight:600;">Piece-by-Piece Equip Sheet (${b.orderedPieces.length} slots)</summary>
                ${renderEquipTable(b)}
              </details>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  const reqSetOptions = [
    { id: "", name: "Any Set (Best Stats)" },
    { id: 19, name: "Savage (4pc • 25% IgnDEF)" },
    { id: 46, name: "Lethal (4pc • 10% CR + 25% IgnDEF)" },
    { id: 56, name: "Merciless (4pc+)" },
    { id: 9, name: "Lifesteal (4pc)" },
    { id: 15, name: "Regeneration (4pc)" },
    { id: 48, name: "Stoneskin (4pc)" },
    { id: 47, name: "Protection (4pc)" },
    { id: 18, name: "Relentless (4pc)" },
    { id: 27, name: "Reflex (4pc)" },
    { id: 21, name: "Stun (4pc)" },
    { id: 4, name: "Speed (2pc)" },
    { id: 38, name: "Perception (2pc)" }
  ];

  return `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Local Gear Optimizer — Champion &amp; Joint Whole-Team Solver</h2>
          <p class="card-subtitle">100% read-only local optimizer • Automatically layers your live Affinity Great Hall, Live Arena Area Bonuses &amp; Faction Guardians</p>
        </div>
        <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
          <span class="badge ${liveArts.length > 0 ? "pass" : "warn"} mono">${liveArts.length.toLocaleString()} Live Artifacts</span>
          <span class="badge info mono">Great Hall: ${vil.great_hall_total || 0}</span>
          <span class="badge muted mono">Faction Guardians: ${fgCount} Pairs</span>
        </div>
      </div>

      ${liveArts.length === 0 ? `
        <div class="alert warn" style="margin-bottom:12px;">
          <div class="alert-title">Sync Live Raid Once to Load Your Full Artifact &amp; Accessory Catalog</div>
          <div class="alert-body">Your account has not synced the full artifact inventory yet. Launch Raid and click <strong>Sync Now</strong> in the top bar — this automatically loads all 1,000+ artifacts, accessories, glyphs, ascensions, base HP/ATK/DEF, and Faction Guardians into the local solver.</div>
        </div>
      ` : ""}

      ${smartEquipState.status && smartEquipState.status.phase && smartEquipState.status.phase !== "idle" ? `
        <div class="alert ${smartEquipState.status.running ? "warn" : smartEquipState.status.phase === "completed" ? "pass" : "fail"}" style="margin-bottom:12px;">
          <div class="flex-between" style="gap:8px;flex-wrap:wrap;">
            <div class="alert-title">
              Smart Filter Equip (${esc(smartEquipState.status.heroName || "Champion")}): ${smartEquipState.status.completedSlots}/${smartEquipState.status.totalSlots} Verified — ${esc(smartEquipState.status.message)}
            </div>
            ${smartEquipState.status.running ? `<button class="btn btn-sm" id="btn-smart-equip-abort" style="background:var(--status-fail);color:#fff;border-color:var(--status-fail);">🛑 STOP (ESC)</button>` : ""}
          </div>
          ${(smartEquipState.status.log || []).length > 0 ? `
            <div class="mono muted-text" style="font-size:11px;margin-top:6px;max-height:115px;overflow-y:auto;line-height:1.45;">
              ${smartEquipState.status.log.slice(-8).map(l => `<div>${esc(l)}</div>`).join("")}
            </div>
          ` : ""}
        </div>
      ` : ""}

      ${(() => {
        const cl = store.db.settings?.active_gear_checklist || null;
        if (!cl) return "";
        const liveCh = [...(store.db.roster_champions || []), ...(store.db.build_candidates || [])].find(c => Number(c.champ_id || 0) === Number(cl.heroId || 0));
        const eqSet = new Set((liveCh?.equipped_artifact_ids || []).map(Number));
        const items = (cl.pieces || []).map(p => ({ ...p, verified: eqSet.has(Number(p.id)) }));
        const verCnt = items.filter(x => x.verified).length;
        const rem = items.filter(x => !x.verified);
        return `
          <div class="alert ${verCnt === items.length ? "pass" : "info"}" style="margin-bottom:12px;border-color:${verCnt === items.length ? "var(--status-pass)" : "var(--accent-gold)"};">
            <div class="flex-between" style="gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <div class="alert-title">Live Fitting Room Checkoff: ${esc(cl.heroName)} (${verCnt}/${items.length} Verified Equipped ✓)</div>
              <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
                <button class="btn btn-xs ${gearWatchState.enabled ? "btn-primary" : ""}" id="btn-gear-watch-toggle">${gearWatchState.enabled ? "Live Watch 3s: ON ✓" : "Start Live Watch (3s)"}</button>
                <button class="btn btn-xs" id="btn-gear-checklist-popout">Open in Pop-Out Rail</button>
                <button class="btn btn-xs" id="btn-gear-checklist-clear">Clear</button>
              </div>
            </div>
            <div class="alert-body">
              ${verCnt === items.length
                ? `<strong>All ${items.length}/${items.length} pieces verified in live Raid memory!</strong> Hit <strong>Equip</strong> in Raid's Fitting Room and save a <strong>Global Gear Preset</strong> so you can re-equip this build in 1 click forever.`
                : `Open <strong>${esc(cl.heroName)}</strong> in Raid's Fitting Room — remaining swaps auto-check green as you equip them:<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px;margin-top:7px;">${rem.map(p => `<div style="padding:6px 8px;background:var(--bg-root);border:1px solid var(--border);border-radius:5px;font-size:11.5px;"><strong>${esc(p.slotLabel)}</strong> • ${esc(p.setName)} (${p.rank}★ +${p.lvl}, ${esc(p.primaryLabel)})<div style="color:var(--accent-gold);font-size:11px;">${esc(p.locatorText)}</div></div>`).join("")}</div>`}
            </div>
          </div>
        `;
      })()}

      <div class="flex-between" style="gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <div class="flex-row" style="gap:6px;">
          <button class="btn ${gearOptState.mode === "team" ? "btn-primary" : ""}" data-gear-mode="team">Whole-Team Joint Optimizer (Recommended)</button>
          <button class="btn ${gearOptState.mode === "single" ? "btn-primary" : ""}" data-gear-mode="single">Single Champion Optimizer</button>
        </div>
        <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
          ${areaBonusPills || `<span class="muted-text" style="font-size:11.5px;">No Live Arena Area Bonuses unlocked for ${esc(gearOptState.targetArea || "Global")} yet (Affinity Great Hall still applied ✓)</span>`}
        </div>
      </div>

      <div class="form-grid" style="margin-bottom:12px;padding:10px;background:var(--bg-root);border:1px solid var(--border);border-radius:var(--radius-sm);">
        <div class="field">
          <label>Target Activity / Area Bonuses</label>
          <select id="gear-target-area">
            ${AREA_OPTIONS.map(a => `<option value="${esc(a.id)}" ${a.id === gearOptState.targetArea ? "selected" : ""}>${esc(a.label)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Gear Pool Scope</label>
          <select id="gear-pool-mode">
            <option value="all" ${gearOptState.poolMode === "all" ? "selected" : ""}>Full Account Pool (Free Gear Removal)</option>
            <option value="unequipped" ${gearOptState.poolMode === "unequipped" ? "selected" : ""}>Unequipped Inventory Only</option>
          </select>
        </div>
        <div class="field">
          <label>Min Star Rank</label>
          <select id="gear-min-rank">
            <option value="4" ${gearOptState.minRank === 4 ? "selected" : ""}>4★ and up</option>
            <option value="5" ${gearOptState.minRank === 5 ? "selected" : ""}>5★ and up</option>
            <option value="6" ${gearOptState.minRank === 6 ? "selected" : ""}>6★ Only</option>
          </select>
        </div>
        <div class="field">
          <label>Min Upgrade Level</label>
          <select id="gear-min-level">
            <option value="0" ${gearOptState.minLevel === 0 ? "selected" : ""}>+0 (All Gear)</option>
            <option value="8" ${gearOptState.minLevel === 8 ? "selected" : ""}>+8 and up</option>
            <option value="12" ${gearOptState.minLevel === 12 ? "selected" : ""}>+12 and up</option>
            <option value="16" ${gearOptState.minLevel === 16 ? "selected" : ""}>+16 Only</option>
          </select>
        </div>
        <div class="field">
          <label>Team Speed Aura (%)</label>
          <input type="number" id="gear-aura-spd" min="0" max="40" value="${Number(gearOptState.auraSpdPct || 0)}" placeholder="0, 19, 24..." />
        </div>
        <div class="field">
          <label>Keep Current Gear (Minimal Swaps): <strong id="gear-keep-bias-val" class="mono">${gearOptState.keepEquippedBias}%</strong></label>
          <input type="range" id="gear-keep-bias" min="0" max="100" step="5" value="${Number(gearOptState.keepEquippedBias || 0)}" title="0% = Full Rebuild (Max Stats) • 35% = Smart Minimal Swaps • 100% = Bare Minimum Swaps (still hits all hard floors!)" />
        </div>
        <div class="field" style="display:flex;flex-direction:column;justify-content:center;gap:5px;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin:0;"><input type="checkbox" id="gear-project16" ${gearOptState.project16 ? "checked" : ""} /> Project +16 Main Stats</label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin:0;"><input type="checkbox" id="gear-assume60" ${gearOptState.assume60 ? "checked" : ""} /> Assume 6★ Lvl 60 Stats</label>
        </div>
      </div>

      ${gearOptState.mode === "team" ? `
        <div class="flex-between" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div class="flex-row" style="gap:6px;flex-wrap:wrap;">
            <span class="muted-text" style="font-size:12px;">1-Click Team Presets:</span>
            ${presets.map(pr => `<button class="btn btn-xs" data-gear-preset="${esc(pr.id)}">${esc(pr.label)}</button>`).join("")}
          </div>
          ${gearOptState.teamRows.length < 6 ? `<button class="btn btn-xs" id="btn-gear-add-row">+ Add Champion (${gearOptState.teamRows.length}/6)</button>` : ""}
        </div>

        <div class="table-wrap" style="margin-bottom:12px;">
          <table>
            <thead>
              <tr>
                <th>Champion</th>
                <th>Goal</th>
                <th style="width:74px;">Min SPD</th>
                <th style="width:74px;">Max SPD</th>
                <th style="width:74px;">Min ACC</th>
                <th style="width:74px;">Min RES</th>
                <th style="width:74px;">Min CR%</th>
                <th style="width:76px;">Weight</th>
                <th title="Forbid Relentless, Reflex, Impulse, Merciless 4pc+">Tune Safe</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${gearOptState.teamRows.map((r, idx) => `
                <tr data-gear-row="${idx}">
                  <td><select class="gear-row-champ" style="min-width:190px;">${champOptionsHtml(r.champKey)}</select></td>
                  <td>
                    <select class="gear-row-goal" style="width:120px;">
                      <option value="damage" ${r.goal === "damage" ? "selected" : ""}>Max Damage</option>
                      <option value="survivability" ${r.goal === "survivability" ? "selected" : ""}>Max EHP / Tank</option>
                      <option value="speed" ${r.goal === "speed" ? "selected" : ""}>Max Speed</option>
                      <option value="debuffer" ${r.goal === "debuffer" ? "selected" : ""}>Debuffer</option>
                      <option value="balanced" ${r.goal === "balanced" ? "selected" : ""}>Balanced</option>
                    </select>
                  </td>
                  <td><input type="number" class="gear-row-minspd" value="${esc(r.minSpd)}" placeholder="—" style="width:68px;" /></td>
                  <td><input type="number" class="gear-row-maxspd" value="${esc(r.maxSpd)}" placeholder="—" style="width:68px;" /></td>
                  <td><input type="number" class="gear-row-minacc" value="${esc(r.minAcc)}" placeholder="—" style="width:68px;" /></td>
                  <td><input type="number" class="gear-row-minres" value="${esc(r.minRes)}" placeholder="—" style="width:68px;" /></td>
                  <td><input type="number" class="gear-row-mincr" value="${esc(r.minCr)}" placeholder="—" style="width:68px;" /></td>
                  <td>
                    <select class="gear-row-weight" style="width:70px;">
                      <option value="0.7" ${r.weight === "0.7" ? "selected" : ""}>0.7×</option>
                      <option value="1.0" ${r.weight === "1.0" ? "selected" : ""}>1.0×</option>
                      <option value="1.3" ${r.weight === "1.3" ? "selected" : ""}>1.3×</option>
                      <option value="1.6" ${r.weight === "1.6" ? "selected" : ""}>1.6×</option>
                    </select>
                  </td>
                  <td style="text-align:center;"><input type="checkbox" class="gear-row-tunesafe" ${r.forbidTuneUnsafe ? "checked" : ""} /></td>
                  <td>${gearOptState.teamRows.length > 2 ? `<button class="btn btn-xs" data-gear-del-row="${idx}" title="Remove">×</button>` : ""}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>

        <div class="flex-between" style="gap:10px;flex-wrap:wrap;">
          <div class="muted-text" style="font-size:12px;">
            <strong>How Whole-Team Joint differs from Top-Down:</strong> Instead of Champ #1 hoarding multi-stat pieces that Champ #4 needs, the solver optimizes all ${gearOptState.teamRows.length} builds together, lifts the weakest link, and executes cross-champion piece swaps &amp; bank transfers!
          </div>
          <button class="btn btn-primary" id="btn-run-gear-team" ${liveArts.length === 0 ? "disabled" : ""}>⚡ Optimize Whole Team Jointly</button>
        </div>
      ` : `
        <div class="form-grid" style="margin-bottom:12px;">
          <div class="field"><label>Champion</label><select id="gear-s-champ">${champOptionsHtml(gearOptState.single.champKey)}</select></div>
          <div class="field">
            <label>Optimization Goal</label>
            <select id="gear-s-goal">
              <option value="damage" ${gearOptState.single.goal === "damage" ? "selected" : ""}>Max Effective Damage</option>
              <option value="survivability" ${gearOptState.single.goal === "survivability" ? "selected" : ""}>Max Survivability (EHP)</option>
              <option value="speed" ${gearOptState.single.goal === "speed" ? "selected" : ""}>Max Speed</option>
              <option value="debuffer" ${gearOptState.single.goal === "debuffer" ? "selected" : ""}>Debuffer (SPD + ACC + EHP)</option>
              <option value="balanced" ${gearOptState.single.goal === "balanced" ? "selected" : ""}>Balanced All-Rounder</option>
            </select>
          </div>
          <div class="field"><label>Required Set</label><select id="gear-s-set">${reqSetOptions.map(o => `<option value="${o.id}" ${String(gearOptState.single.requiredSetId) === String(o.id) ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select></div>
          <div class="field"><label>Min SPD</label><input type="number" id="gear-s-minspd" value="${esc(gearOptState.single.minSpd)}" placeholder="e.g. 200" /></div>
          <div class="field"><label>Max SPD</label><input type="number" id="gear-s-maxspd" value="${esc(gearOptState.single.maxSpd)}" placeholder="optional" /></div>
          <div class="field"><label>Min ACC</label><input type="number" id="gear-s-minacc" value="${esc(gearOptState.single.minAcc)}" placeholder="e.g. 250" /></div>
          <div class="field"><label>Min RES</label><input type="number" id="gear-s-minres" value="${esc(gearOptState.single.minRes)}" placeholder="optional" /></div>
          <div class="field"><label>Min C.RATE %</label><input type="number" id="gear-s-mincr" value="${esc(gearOptState.single.minCr)}" placeholder="e.g. 100" /></div>
          <div class="field"><label>Min HP</label><input type="number" id="gear-s-minhp" value="${esc(gearOptState.single.minHp)}" placeholder="optional" /></div>
          <div class="field"><label>Min DEF</label><input type="number" id="gear-s-mindef" value="${esc(gearOptState.single.minDef)}" placeholder="optional" /></div>
          <div class="field" style="display:flex;align-items:flex-end;">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="gear-s-tunesafe" ${gearOptState.single.forbidTuneUnsafe ? "checked" : ""} /> No Extra-Turn / CD-Proc Sets</label>
          </div>
          <div class="field" style="display:flex;align-items:flex-end;">
            <button class="btn btn-primary" id="btn-run-gear-single" style="width:100%;" ${liveArts.length === 0 ? "disabled" : ""}>⚡ Find Top 5 Builds</button>
          </div>
        </div>
      `}
    </div>

    ${resultsHtml}
  `;
}

// =========================================================================
// VIEW 6: PLAYBOOK & CALCULATORS
// =========================================================================
function renderPlaybook(plan) {
  const acc = store.db.account_snapshot;
  const aqCap = store.db.settings?.adv_quest_cap || 275;
  const aqPct = Math.min(100, Math.round(((acc.adv_quest_cumulative || 0) / aqCap) * 100));

  const j = plan.journey;

  return `
    ${j ? `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Day 1–90 F2P Progression Roadmap &amp; Event Cadence</h2>
          <p class="card-subtitle">What an F2P account can achieve from Day 1 to First Fusion + how to ride Raid's recurring event schedule without falling into traps</p>
        </div>
        <div class="flex-row" style="gap:8px;flex-wrap:wrap;">
          <label for="inp-account-day" class="muted-text" style="font-size:12px;">My Login Day #:</label>
          <input type="number" id="inp-account-day" min="0" max="999" value="${j.manualDay || ""}" placeholder="Auto (~${j.estimatedDay})" style="width:92px;padding:3px 7px;" title="${j.manualDay > 0 ? `Auto-counts +1 each UTC day with Raid sync or app activity${store.db.settings?.account_day_last_utc ? ` (last counted: ${store.db.settings.account_day_last_utc} UTC)` : ""}` : "Enter your Raid Login Reward day — auto-counts +1 on each active day"}" />
          ${j.manualDay > 0 ? `<span class="badge info" style="font-size:10px;" title="Automatically increments by +1 on every UTC day where Raid sync or dashboard activity is seen">Auto +1/active day</span>` : ""}
          <span class="badge ${j.milestonesDone >= 6 ? "pass" : "gold"}">${j.milestonesDone} / ${j.milestones.length} Milestones</span>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:14px;">
        ${j.milestones.map(m => `
          <div style="padding:9px 11px;background:var(--bg-root);border:1px solid ${m.done ? "rgba(52,211,153,0.45)" : m.unknown ? "var(--border)" : (j.nextMilestone?.id === m.id ? "var(--accent-gold)" : "var(--border)")};border-radius:var(--radius-sm);">
            <div class="flex-between" style="gap:6px;">
              <span class="badge ${m.done ? "pass" : m.unknown ? "muted" : j.nextMilestone?.id === m.id ? "gold" : "muted"}" style="font-size:10px;">${m.done ? "✓ DONE" : m.unknown ? "UNKNOWN" : esc(m.day)}</span>
              <span class="mono muted-text" style="font-size:11px;">${esc(m.progress)}</span>
            </div>
            <div style="font-weight:700;font-size:12.5px;margin-top:5px;color:${m.done ? "var(--status-pass)" : "var(--text-primary)"};">${esc(m.label)}</div>
          </div>
        `).join("")}
      </div>

      <div class="muted-text" style="font-size:12px;margin-bottom:10px;">
        <strong>Auto-tracked from your live account:</strong> Completed phases below are checked off automatically based on your 6★ roster, masteries, account level &amp; dungeon clears — this roadmap is a visual guide and does not override your live Command Center priorities (your stage is already auto-detected!).
      </div>

      <div style="display:grid;gap:8px;margin-bottom:14px;">
        ${j.phases.map(ph => {
          const isCurrent = ph.id === j.activePhase?.id && !ph.completed;
          const isDone = Boolean(ph.completed);
          return `
          <details class="clean-drawer" ${isCurrent ? "open" : ""} style="margin-bottom:0;${isDone ? "border-color:rgba(52,211,153,0.45);" : isCurrent ? "border-color:var(--accent-gold);" : ""}">
            <summary>
              <span class="flex-row" style="gap:8px;flex-wrap:wrap;">
                <span class="badge ${isDone ? "pass" : isCurrent ? "gold" : "muted"}">${isDone ? "✓ " : ""}${esc(ph.dayRange)}</span>
                <strong style="color:${isDone ? "var(--status-pass)" : "var(--text-primary)"};">${esc(ph.title)}</strong>
                ${isDone ? `<span class="badge pass" style="font-size:10px;">✓ COMPLETED</span>` : ""}
                ${isCurrent ? `<span class="badge gold" style="font-size:10px;">YOUR CURRENT PHASE</span>` : ""}
                ${ph.completionNote ? `<span class="muted-text" style="font-size:11px;">(${esc(ph.completionNote)})</span>` : ""}
              </span>
            </summary>
            <div style="display:grid;gap:10px;font-size:13px;">
              <div style="color:var(--accent-gold);font-weight:700;">${esc(ph.headline)}</div>
              <div>
                <strong>What You Can Achieve:</strong>
                <ul class="starter-list" style="margin-top:6px;">
                  ${ph.achieves.map((a, idx) => `<li><span class="starter-num" style="${isDone ? "background:var(--status-pass);color:#0b0e14;" : ""}">${isDone ? "✓" : idx + 1}</span><span style="${isDone ? "opacity:0.85;" : ""}">${esc(a)}</span></li>`).join("")}
                </ul>
              </div>
              <div class="alert info" style="margin:0;padding:8px 12px;">
                <div class="alert-title">Event Cadence Rule (${esc(ph.dayRange)})</div>
                <div class="alert-body">${esc(ph.cadenceRule)}</div>
              </div>
              <div class="muted-text" style="font-size:12.5px;"><strong>Look Forward To:</strong> ${esc(ph.lookForwardTo)}</div>
            </div>
          </details>
        `;
        }).join("")}
      </div>

      <details class="clean-drawer" style="margin-bottom:8px;">
        <summary><span>Typical Raid Event Cadence Cheat Sheet (2× Rotation, 1+1 Mercy, PR CvC, Split SR &amp; Traps)</span><span class="badge info">Late 2026 Meta</span></summary>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event Cycle</th>
                <th>Typical Timing</th>
                <th>Days 1–60 (Pre-UNM)</th>
                <th>Days 61–90+ (UNM-Ready)</th>
              </tr>
            </thead>
            <tbody>
              ${j.cadenceGuide.map(c => `
                <tr>
                  <td><strong>${esc(c.name)}</strong><div class="muted-text" style="font-size:11px;">${esc(c.pattern)}</div></td>
                  <td style="font-size:12px;">${esc(c.cadence)}</td>
                  <td style="font-size:12px;color:var(--text-secondary);">${esc(c.starterAdvice)}</td>
                  <td style="font-size:12px;color:var(--text-secondary);">${esc(c.midEndAdvice)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </details>

      <details class="clean-drawer" style="margin-bottom:8px;">
        <summary><span>Mode Unlock Roadmap (Account Levels 6 → 60, Incl. Chimera 33, Abyss 37 &amp; Grim Forest 55)</span><span class="badge pass">Lvl ${acc.account_level || 1}</span></summary>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lvl</th><th>Status</th><th>Mode / System</th><th>Primary F2P Output</th><th>Days 1–90 Engine Priority</th></tr></thead>
            <tbody>
              ${(j.unlockRoadmap || []).map(u => {
                const isOpen = (acc.account_level || 1) >= u.level;
                return `
                  <tr class="${!isOpen && (acc.account_level || 1) + 5 >= u.level ? "highlight-row" : ""}">
                    <td class="num"><strong>${u.level}</strong></td>
                    <td><span class="badge ${isOpen ? "pass" : "muted"}" style="font-size:10px;">${isOpen ? "UNLOCKED" : "UPCOMING"}</span></td>
                    <td><strong>${esc(u.mode)}</strong></td>
                    <td style="font-size:12px;">${esc(u.output)}</td>
                    <td style="font-size:12px;color:var(--text-secondary);">${esc(u.priority)}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </details>

      <details class="clean-drawer" style="margin-bottom:8px;">
        <summary><span>Realistic Day 7 / 30 / 60 / 90 Benchmarks (Casual vs. Engine-Guided Active vs. Speedrun)</span><span class="badge gold">Late 2026</span></summary>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Checkpoint</th><th>Average Casual (~62% E)</th><th>Engine-Guided Active (~85–88% E)</th><th>Creator Speedrun Ceiling</th></tr></thead>
            <tbody>
              ${(j.benchmarks || []).map(b => `
                <tr>
                  <td><strong>${esc(b.checkpoint)}</strong></td>
                  <td style="font-size:12px;color:var(--text-secondary);">${esc(b.casual)}</td>
                  <td style="font-size:12px;color:var(--status-pass);">${esc(b.active)}</td>
                  <td style="font-size:12px;color:var(--text-muted);">${esc(b.speedrun)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </details>

      <details class="clean-drawer" style="margin-bottom:0;">
        <summary><span>Countermeasures for the 3 Major Day 1–90 Walls (Arena GH10, Arbiter Traps &amp; Leg Tomes)</span><span class="badge warn">Guardrails</span></summary>
        <div style="display:grid;gap:8px;">
          ${(j.majorWalls || []).map(w => `
            <div class="alert warn" style="margin:0;padding:8px 12px;">
              <div class="alert-title">${esc(w.title)}</div>
              <div class="alert-body">${esc(w.detail)}</div>
            </div>
          `).join("")}
        </div>
      </details>
    </div>
    ` : ""}

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Advanced Quest Triage &amp; Reset Trap Guard (40-Gem Abort Rule)</h2>
          <p class="card-subtitle">Update 12.00 gives 1 free refresh/day. If final quest costs &gt;40 Gems (full-bar refill) after refresh, abort cleanly at 9/10.</p>
        </div>
        <div class="flex-row">
          <label class="flex-row" style="font-size:12px;">
            <input type="checkbox" id="chk-adv-reroll" ${store.db.daily_task_state?.adv_quest_reroll_used ? "checked" : ""} />
            Today's Free Reroll Used
          </label>
          <span class="badge ${(acc.adv_quest_cumulative || 0) >= aqCap - 10 ? "warn" : "pass"}">
            Cumulative: ${acc.adv_quest_cumulative || 0} / ${aqCap}
          </span>
          <button class="btn btn-sm" id="btn-aq-inc">+10 Today</button>
          <button class="btn btn-sm" id="btn-aq-reset">Claimed Tome (Reset 0)</button>
        </div>
      </div>

      <div class="progress-track" style="height:11px;margin-bottom:14px;">
        <div class="progress-fill ${(acc.adv_quest_cumulative || 0) >= aqCap - 10 ? "warn" : "pass"}" style="width:${aqPct}%"></div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Blocked Advanced Quest</th><th>Zero-Friction Practical Bypass</th><th>Reroll / Abort Rule</th></tr></thead>
          <tbody>
            ${ADVANCED_QUEST_PLAYBOOK.map(q => `
              <tr>
                <td><strong>${esc(q.quest)}</strong></td>
                <td style="font-size:12px;color:var(--text-secondary);">${esc(q.bypass)}</td>
                <td><span class="badge ${q.rerollPriority.startsWith("#") ? "warn" : "muted"}">${esc(q.rerollPriority)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card section-gap">
      <div class="card-header">
        <div>
          <h2 class="card-title">Interactive Dungeon Stage Energy &amp; Gem Efficiency Comparator</h2>
          <p class="card-subtitle">Enter remaining event points to see exact runs, energy, and gem-refill cost across stages</p>
        </div>
        <div class="flex-row" style="flex-wrap:wrap;gap:8px;">
          <select id="sel-dungeon-mode-pb" style="font-size:12px;">
            <option value="auto" ${(plan.dungeonMode?.configured || "auto") === "auto" ? "selected" : ""}>Mode: Auto (Stage 20 in Rebuild)</option>
            <option value="stage20" ${plan.dungeonMode?.configured === "stage20" ? "selected" : ""}>Mode: Force Stage 20 (Peak PPE)</option>
            <option value="hard" ${plan.dungeonMode?.configured === "hard" ? "selected" : ""}>Mode: Force Hard (Mythical Hunt)</option>
          </select>
          <span class="muted-text">DT Target Pts:</span>
          <input type="number" id="inp-calc-dt" value="${dungeonCalcDtPts}" style="width:90px;" />
          <span class="muted-text">GH Target Pts:</span>
          <input type="number" id="inp-calc-gh" value="${dungeonCalcGhPts}" style="width:90px;" />
        </div>
      </div>
      <div class="alert ${plan.dungeonMode?.preferStage20 ? "pass" : "info"}" style="margin-bottom:10px;padding:7px 10px;">
        <div class="alert-title">${esc(plan.dungeonMode?.activeLabel || "Normal Stage 20")}</div>
        <div class="alert-body">${esc(plan.dungeonMode?.reason || "")}</div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Stage</th>
              <th>E / Run</th>
              <th>DT PPE</th>
              <th>DT Energy (Runs)</th>
              <th>GH PPE</th>
              <th>GH Energy (Runs)</th>
              <th>GH Gem-Eq</th>
              <th>F2P Guidance</th>
            </tr>
          </thead>
          <tbody>
            ${DUNGEON_STAGES.map(s => {
              const dtE = Math.ceil(dungeonCalcDtPts / s.dtPPE);
              const dtRuns = Math.ceil(dtE / s.energy);
              const ghE = Math.ceil(dungeonCalcGhPts / s.ghPPE);
              const ghRuns = Math.ceil(ghE / s.energy);
              const ghGems = Math.round(ghE * GEM_EQ.GEMS_PER_ENERGY);
              return `
                <tr class="${s.recommended ? "highlight-row" : ""}">
                  <td>
                    <strong>${esc(s.stage)}</strong>
                    ${s.recommended ? `<span class="badge pass">F2P STANDARD</span>` : ""}
                    ${s.avoid ? `<span class="badge fail">AVOID</span>` : ""}
                  </td>
                  <td class="num">${s.energy}</td>
                  <td class="num">${s.dtPPE}</td>
                  <td class="num">${dtE.toLocaleString()} E (${dtRuns})</td>
                  <td class="num">${s.ghPPE}</td>
                  <td class="num"><strong>${ghE.toLocaleString()} E</strong> (${ghRuns})</td>
                  <td class="num">${ghGems.toLocaleString()} Gems</td>
                  <td class="muted-text">${esc(s.note)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2 section-gap">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Champion Training Food-Leveling Breakpoints</h2>
            <p class="card-subtitle">Never feed Level 1 Rank 3–5 food! Reminder: Skill Books count in CT Tournaments &amp; CvC, NOT CT Events.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Food Rank</th><th>Recommended Brews</th><th>Brutal 12-3 (2x XP)</th><th>Target Lvl</th></tr></thead>
            <tbody>
              ${CHAMP_TRAINING_BREAKPOINTS.map(b => `
                <tr>
                  <td><strong>${esc(b.rank)}</strong></td>
                  <td>${esc(b.brews)}</td>
                  <td>${esc(b.brutal12_3)}</td>
                  <td class="num">${esc(b.targetLvl)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Strict F2P Gem Allocation Hierarchy</h2>
            <p class="card-subtitle">Never buy Silver packs or routine 900-gem 11-Ancient packs (900 Gems = 2,925 E = 60.1% of Gear Hunters!)</p>
          </div>
        </div>
        ${GEM_HIERARCHY.map(g => {
          const pitSlots = store.db.live_sparring_pit?.slots || [];
          const pitLv3Owned = /sparring pit/i.test(g.title) && pitSlots.length >= 5 && pitSlots.every(s => Number(s.level || 0) >= 3);
          return `
          <div class="waterfall-step">
            <div class="wf-num">${g.step}</div>
            <div>
              <strong style="font-size:13px;">${esc(g.title)} ${pitLv3Owned ? `<span class="badge pass" style="font-size:10px;margin-left:4px;">Already Unlocked (5/5 Lv 3 ✓)</span>` : ""}</strong>
              <div class="muted-text">${pitLv3Owned ? "Your account already owns all 5 Sparring Pit slots at Level 3 — keep them stocked with 4★ food 24/7 for maximum passive XP!" : esc(g.detail)}</div>
            </div>
          </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

// =========================================================================
// VIEW 7: LIVE SYNC HUB & 60-SECOND CHECK-IN
// =========================================================================
function renderSyncHub(plan) {
  const acc = store.db.account_snapshot;
  const syncPaths = store.db.settings?.sync_paths || {};
  const prof = acc.progression_profile || {};
  const dng = prof.dungeons || {};

  const renderProgSelect = (attrHtml, currentVal, options, liveAutoHint = "") => {
    const cur = String(currentVal || "").replace(/^Live:\s*/i, "").trim();
    const hasExact = cur && options.some(o => o === cur);
    const defaultLabel = liveAutoHint ? `Auto-Sync (${liveAutoHint})` : "Not Set / Auto-Sync";
    return `
      <select ${attrHtml}>
        <option value="" ${!cur ? "selected" : ""}>${esc(defaultLabel)}</option>
        ${cur && !hasExact ? `<option value="${esc(cur)}" selected>Live: ${esc(cur)}</option>` : ""}
        ${options.map(o => `<option value="${esc(o)}" ${cur === o ? "selected" : ""}>${esc(o)}</option>`).join("")}
      </select>
    `;
  };
  const dngStageOpts = [
    "Under Stage 13", "Stage 13–15", "Stage 16–19", "Stage 20 Normal",
    "Stage 21–24 Normal", "Stage 25 Normal", "Hard 1–5", "Hard 6–9", "Hard 10"
  ];
  const cbOpts = [
    "Easy / Normal", "Hard / Brutal", "2–3 Key Nightmare (NM)", "1-Key Nightmare (NM)",
    "3–4 Key UNM", "2-Key UNM + 1-Key NM", "1-Key UNM + 1-Key NM", "1-Key UNM + NM + Brutal (Quick Battle)"
  ];
  const itOpts = [
    "Not Unlocked / Under Stage 10", "Stage 10–12", "Stage 13–14", "Stage 15 (Void Only)", "Stage 15 (All Affinities)"
  ];
  const sdPsOpts = [
    "Not Started / Under Stage 10", "Stage 10–14", "Stage 15", "Stage 16–24", "Stage 25"
  ];
  const hydraOpts = [
    "Not Started", "Normal (1st–Mid Chest)", "Normal Top Chest (6.66M+)",
    "Hard Top Chest (20.4M+) + Normal", "Brutal Top Chest (29.4M+) + Hard + Normal", "Nightmare (36.6M+) + Brutal + Hard"
  ];
  const chimeraOpts = [
    "Not Started", "Easy / Normal", "Normal Top Chest (9.75M+)",
    "Hard Top Chest (20.5M+, 2-Key)", "Hard Top Chest (20.5M+, 1-Key)",
    "Brutal Top Chest (36.0M+, 2-Key)", "Brutal Top Chest (36.0M+, 1-Key)",
    "Nightmare (84.0M+)", "Ultra-Nightmare (112.5M+ / Trials)"
  ];
  const ccOpts = [
    "Not Unlocked (Under Lvl 52)", "Normal Early (<30 Stages)", "Normal Mid (30–60 Stages)",
    "Normal Cleared (Amius Down)", "Hard Progressing", "Hard Cleared (Amius Down)"
  ];
  const gfOpts = [
    "Not Started / Skip", "Normal Progressing", "Normal Cleared", "Hard Progressing", "Hard Cleared"
  ];
  const arenaOpts = [
    "Bronze I–IV", "Silver I–IV", "Gold I", "Gold II", "Gold III", "Gold IV", "Gold V", "Platinum"
  ];

  return `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Settings &amp; Direct Raid Live Sync (100% Standalone &amp; Read-Only)</h2>
          <p class="card-subtitle">Reads your live Raid: Shadow Legends session directly — Energy, Silver, Gems, Shards, Potions, Brews, Chickens, Skill Tomes, Keys, Quests, Boss Damage, Artifacts, Relics &amp; Roster with zero third-party tools required.</p>
        </div>
        <div class="flex-row">
          <span class="badge ${mcpStatus.direct_raid_configured ? "pass" : "muted"}">${mcpStatus.direct_raid_configured ? "DIRECT SYNC READY ✓" : "STANDBY"}</span>
          <button class="btn btn-primary" id="btn-sync-mcp-all">Sync Raid Now</button>
        </div>
      </div>
      ${mcpStatus.last_sync_note ? `<div class="muted-text" style="font-size:12px;"><strong>Latest Status:</strong> ${esc(mcpStatus.last_sync_note)}</div>` : ""}
    </div>

    ${desktopState.desktop_app ? `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Desktop App, Window Behavior &amp; Auto-Updates</h2>
          <p class="card-subtitle">Closing the window minimizes quietly to your Windows System Tray • Current build: <strong class="mono">${esc(desktopState.current_version || `Build #${desktopState.current_build || "?"}`)}</strong></p>
        </div>
        <div class="flex-row" style="gap:6px;">
          <button class="btn btn-sm" id="btn-check-update" ${updateState.checking ? "disabled" : ""}>${updateState.checking ? "Checking..." : "Check for Updates"}</button>
          ${updateState.update_available ? `<button class="btn btn-primary btn-sm" data-install-update ${updateState.installing ? "disabled" : ""}>${updateState.installing ? "Downloading..." : `Install ${esc(updateState.latest_version || `Build #${updateState.latest_build}`)}`}</button>` : ""}
          <span class="badge pass">Native Desktop App ✓</span>
        </div>
      </div>
      ${updateState.checked ? `
        <div class="muted-text" style="font-size:12px;margin-bottom:10px;">
          ${updateState.update_available
            ? `<strong style="color:var(--accent-gold);">Update ready:</strong> ${esc(updateState.latest_version || `Build #${updateState.latest_build}`)} is available on GitHub (your installed build: #${updateState.current_build || desktopState.current_build || "?"}).`
            : updateState.error
              ? `Update check note: ${esc(updateState.error)}`
              : `<strong style="color:var(--status-pass);">Up to date ✓</strong> (Installed: ${esc(updateState.current_version || desktopState.current_version || `Build #${desktopState.current_build || "?"}`)}).`}
        </div>
      ` : ""}
      <div class="grid-3" style="gap:10px;">
        <label class="gate-row" style="cursor:pointer;">
          <div>
            <strong>Dashboard Always on Top</strong>
            <div class="muted-text">Keep main window above other apps</div>
          </div>
          <input type="checkbox" id="chk-desk-main-top" ${desktopState.main_topmost ? "checked" : ""} />
        </label>
        <label class="gate-row" style="cursor:pointer;">
          <div>
            <strong>Pop-Out Rail Always on Top</strong>
            <div class="muted-text">Keep slim rail pinned beside Raid</div>
          </div>
          <input type="checkbox" id="chk-desk-hud-top" ${desktopState.hud_topmost ? "checked" : ""} />
        </label>
        <label class="gate-row" style="cursor:pointer;">
          <div>
            <strong>Start with Windows</strong>
            <div class="muted-text">Auto-launch quietly in System Tray</div>
          </div>
          <input type="checkbox" id="chk-desk-autostart" ${desktopState.start_with_windows ? "checked" : ""} />
        </label>
      </div>
    </div>
    ` : ""}

    <details class="clean-drawer" style="margin-bottom:16px;">
      <summary>
        <span>Advanced: Mobile / Linux Network Mirror (Optional)</span>
        <span class="badge ${store.db.settings?.linux_push_url ? (mcpStatus.last_mirror_utc ? "pass" : "info") : "muted"}">
          ${store.db.settings?.linux_push_url ? (mcpStatus.last_mirror_utc ? "MIRROR ACTIVE ✓" : "CONFIGURED") : "OPTIONAL"}
        </span>
      </summary>
      <p class="muted-text" style="margin:0 0 10px;">Optional: mirror live Windows Raid snapshots to a second local PC (such as a Linux Mint box) for phone viewing over Wi-Fi or Tailscale.</p>
      <div class="form-grid" style="grid-template-columns:2fr 2fr auto;gap:10px;align-items:end;">
        <div class="field">
          <label>Mirror Server URL</label>
          <input type="text" id="inp-mirror-url" value="${esc(store.db.settings?.linux_push_url || "")}" placeholder="http://192.168.0.12:8765" />
        </div>
        <div class="field">
          <label>Sync Token</label>
          <input type="password" id="inp-mirror-token" value="${esc(store.db.settings?.linux_push_token || "")}" placeholder="Optional bearer token" />
        </div>
        <div class="field">
          <button class="btn btn-primary" id="btn-save-mirror" style="width:100%;">Save &amp; Mirror Now</button>
        </div>
      </div>
      ${mcpStatus.last_mirror_note ? `<div class="muted-text" style="font-size:12px;margin-top:8px;"><strong>Status:</strong> ${esc(mcpStatus.last_mirror_note)}</div>` : ""}
    </details>

    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Profile Backup, Transfer &amp; Direct Live Sync</h2>
          <p class="card-subtitle">Export your strategy profile (.json) to back up or transfer between PCs, or import a saved profile anytime</p>
        </div>
        <div class="flex-row" style="gap:8px;">
          <button class="btn btn-sm btn-primary" id="btn-open-onboarding">Run Setup Wizard</button>
          <button class="btn btn-sm" id="btn-export-profile-json">Download Backup (.json)</button>
          <label class="btn btn-sm" style="cursor:pointer;">
            Import Profile (.json)
            <input type="file" id="inp-import-profile-json" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Account Progression &amp; Context Profile (Relay Your Full State)</h2>
          <p class="card-subtitle">Standardized dropdowns saved to <code>data/db.json</code> — auto-filled when Raid syncs live, and feeds dungeon readiness, Clan Boss &amp; Doom Tower logic cleanly</p>
        </div>
        <button class="btn btn-primary" id="btn-save-profile">Save Progression Profile</button>
      </div>
      ${(() => {
        const cbL = plan.liveDynamics?.clanBoss;
        const dlHint = cbL?.unm?.damage_m > 0 ? `UNM ${cbL.unm.damage_m}M` : (cbL?.nm?.damage_m > 0 ? `NM ${cbL.nm.damage_m}M` : "");
        const hyHint = cbL?.hydraHighestTopChest ? `${cbL.hydraHighestTopChest.difficulty} ${cbL.hydraHighestTopChest.damage_m}M` : "";
        const chHint = cbL?.chimeraHighestTopChest ? `${cbL.chimeraHighestTopChest.difficulty} ${cbL.chimeraHighestTopChest.damage_m}M` : "";
        return `
      <div class="form-grid">
        <div class="field"><label>Demon Lord Clan Boss</label>${renderProgSelect('data-prof-field="cb_keys_per_day"', prof.cb_keys_per_day, cbOpts, dlHint)}</div>
        <div class="field"><label>Dragon Stage</label>${renderProgSelect('data-dng-field="dragon"', dng.dragon, dngStageOpts)}</div>
        <div class="field"><label>Spider Stage</label>${renderProgSelect('data-dng-field="spider"', dng.spider, dngStageOpts)}</div>
        <div class="field"><label>Fire Knight Stage</label>${renderProgSelect('data-dng-field="fire_knight"', dng.fire_knight, dngStageOpts)}</div>
        <div class="field"><label>Ice Golem Stage</label>${renderProgSelect('data-dng-field="ice_golem"', dng.ice_golem, dngStageOpts)}</div>
        <div class="field"><label>Iron Twins Stage</label>${renderProgSelect('data-dng-field="iron_twins"', dng.iron_twins, itOpts)}</div>
        <div class="field"><label>Sand Devil Stage</label>${renderProgSelect('data-dng-field="sand_devil"', dng.sand_devil, sdPsOpts)}</div>
        <div class="field"><label>Phantom Shogun Stage</label>${renderProgSelect('data-dng-field="phantom_shogun"', dng.phantom_shogun, sdPsOpts)}</div>
        <div class="field"><label>Hydra Progress</label>${renderProgSelect('data-prof-field="hydra_status"', prof.hydra_status, hydraOpts, hyHint)}</div>
        <div class="field"><label>Chimera Progress</label>${renderProgSelect('data-prof-field="chimera_status"', prof.chimera_status, chimeraOpts, chHint)}</div>
        <div class="field"><label>Faction Wars Stars (/945)</label><input type="number" min="0" max="945" data-prof-field="faction_wars_stars" value="${prof.faction_wars_stars ? prof.faction_wars_stars : ""}" placeholder="Auto-synced (0–945)" /></div>
        <div class="field"><label>Cursed City (Sintranos)</label>${renderProgSelect('data-prof-field="cursed_city_status"', prof.cursed_city_status, ccOpts)}</div>
        <div class="field"><label>Grim Forest Status</label>${renderProgSelect('data-prof-field="grim_forest_status"', prof.grim_forest_status, gfOpts)}</div>
        <div class="field"><label>Classic Arena Tier</label>${renderProgSelect('id="inp-arena-tier"', acc.arena_tier || "", arenaOpts)}</div>
        <div class="field" style="grid-column:span 2;"><label>HellHades Shared Profile URL (Optional)</label><input type="text" data-prof-field="hh_shared_url" value="${esc(prof.hh_shared_url || "")}" placeholder="https://raidoptimiser.hellhades.com/shared/..." /></div>
      </div>
      <div class="flex-row" style="margin-top:10px;">
        <button class="btn btn-sm" id="btn-profile-copy-ai">Copy AI Snapshot (Markdown)</button>
        ${prof.hh_shared_url ? `<a class="btn btn-sm" href="${esc(prof.hh_shared_url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Open HellHades Shared Profile ↗</a>` : ""}
        <a class="btn btn-sm" href="/api/ai-snapshot" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">View Raw AI Snapshot ↗</a>
      </div>
        `;
      })()}
      <div class="field" style="margin-top:12px;">
        <label>Account Context, Goals &amp; Custom Notes</label>
        <textarea id="txt-account-notes" style="min-height:70px;" placeholder="Write any specific account state, team tunes, Secret Room bottlenecks, or fusion plans...">${esc(prof.account_notes || "")}</textarea>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">60-Second Daily Resource &amp; State Check-In</h2>
            <p class="card-subtitle">Updates Readiness Deltas, Hoard-Lock, Energy Overcap, and Snapshot History</p>
          </div>
          <button class="btn btn-primary" id="btn-save-checkin">Save Daily Snapshot</button>
        </div>

        <div class="form-grid">
          <div class="field"><label>Active Energy</label><input type="number" data-acc-field="energy_curr" value="${acc.energy_curr}" /></div>
          <div class="field"><label>Energy Cap</label><input type="number" data-acc-field="energy_cap" value="${acc.energy_cap}" /></div>
          <div class="field"><label>Inbox Refill Pots</label><input type="number" data-acc-field="inbox_refills" value="${acc.inbox_refills}" /></div>
          <div class="field"><label>Gems</label><input type="number" data-acc-field="gems" value="${acc.gems}" /></div>
          <div class="field"><label>Silver (Millions, e.g. 19.5)</label><input type="number" step="0.1" data-acc-field="silver_m" value="${acc.silver_m}" /></div>
          <div class="field"><label>Sacred Shards</label><input type="number" data-acc-field="shards_sacred" value="${acc.shards_sacred}" /></div>
          <div class="field"><label>Primal Shards</label><input type="number" data-acc-field="shards_primal" value="${acc.shards_primal}" /></div>
          <div class="field"><label>Void Shards</label><input type="number" data-acc-field="shards_void" value="${acc.shards_void}" /></div>
          <div class="field"><label>Ancient Shards</label><input type="number" data-acc-field="shards_ancient" value="${acc.shards_ancient}" /></div>
          <div class="field"><label>Mystery Shards</label><input type="number" data-acc-field="shards_mystery" value="${acc.shards_mystery}" /></div>
          <div class="field"><label>DT Normal Floor (0-120)</label><input type="number" min="0" max="120" data-acc-field="dt_norm_floor" value="${acc.dt_norm_floor}" /></div>
          <div class="field"><label>DT Hard Floor (0-120)</label><input type="number" min="0" max="120" data-acc-field="dt_hard_floor" value="${acc.dt_hard_floor}" /></div>
          <div class="field"><label>DT Gold Keys Today (0-10 max)</label><input type="number" min="0" max="10" data-acc-field="dt_gold_keys_today" value="${Math.min(10, Math.max(0, acc.dt_gold_keys_today ?? 10))}" /></div>
          <div class="field"><label>DT Silver Keys Today (0-10 max)</label><input type="number" min="0" max="10" data-acc-field="dt_silver_keys_today" value="${Math.min(10, Math.max(0, acc.dt_silver_keys_today ?? 10))}" /></div>
          <div class="field"><label>Hydra Keys Left (0-3)</label><input type="number" min="0" max="3" data-acc-field="hydra_keys_remaining" value="${acc.hydra_keys_remaining}" /></div>
          <div class="field"><label>Chimera Keys Left (0-2)</label><input type="number" min="0" max="2" data-acc-field="chimera_keys_remaining" value="${acc.chimera_keys_remaining}" /></div>
          <div class="field"><label>Adv Quest Bar (0-275)</label><input type="number" min="0" max="275" data-acc-field="adv_quest_cumulative" value="${acc.adv_quest_cumulative}" /></div>
          <div class="field"><label>XP Brews Total</label><input type="number" data-acc-field="brews_total" value="${acc.brews_total}" /></div>
        </div>

        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
          <strong style="font-size:12px;color:var(--text-secondary);">Void Potion Quick-Check (Sunday Keep):</strong>
          <div class="form-grid" style="margin-top:6px;">
            <div class="field"><label>Void Lesser</label><input type="number" data-void-pot="lesser" value="${acc.potions?.void?.lesser || 0}" /></div>
            <div class="field"><label>Void Greater</label><input type="number" data-void-pot="greater" value="${acc.potions?.void?.greater || 0}" /></div>
            <div class="field"><label>Void Superior</label><input type="number" data-void-pot="superior" value="${acc.potions?.void?.superior || 0}" /></div>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">File &amp; Paste Importer (JSON Backup / HellHades CSV / Events)</h2>
              <p class="card-subtitle">Drop or paste a Full DB Backup JSON, HellHades Champion CSV, or Calendar Events YAML/JSON</p>
            </div>
            <input type="file" id="inp-file-upload" accept=".csv,.json,.yaml,.yml,.txt" style="width:auto;" />
          </div>
          <textarea class="code-area" id="txt-paste-import" style="min-height:110px;" placeholder="Paste HellHades Champion CSV (Name,Rarity,Affinity,Rank,Level) or Account JSON backup here..."></textarea>
          <div class="flex-between" style="margin-top:8px;">
            <div class="flex-row">
              <button class="btn btn-primary btn-sm" id="btn-import-roster-paste">Import as Roster CSV</button>
              <button class="btn btn-sm" id="btn-import-json-paste">Import as Account JSON</button>
            </div>
            <div class="flex-row">
              <button class="btn btn-sm" id="btn-export-db">Export Full JSON Backup</button>
              <button class="btn btn-sm btn-danger" id="btn-reset-seed">Reset Sample Profile</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// EVENT BINDING
// =========================================================================
function bindViewEvents(plan) {
  // Sidekick HUD controls & 1-click zero-typing micro-actions
  const btnHudPinTop = $("#btn-hud-pin-top");
  if (btnHudPinTop) {
    btnHudPinTop.addEventListener("click", async () => {
      const next = !desktopState.hud_topmost;
      const res = await store.setDesktopTopMost("hud", next);
      if (res?.state) desktopState = res.state;
      else desktopState.hud_topmost = next;
      render();
      showToast(next ? "Pop-Out Rail pinned Always on Top" : "Pop-Out Rail Always on Top turned off");
    });
  }
  const btnHudDockRaid = $("#btn-hud-dock-raid");
  if (btnHudDockRaid) {
    btnHudDockRaid.addEventListener("click", async () => {
      const next = !desktopState.hud_docked_to_raid;
      const res = await store.setDesktopDockRaid(next);
      if (res?.state) desktopState = res.state;
      else desktopState.hud_docked_to_raid = next;
      render();
      showToast(res?.message || (next ? "Docked cleanly beside Raid!" : "Undocked from Raid."));
    });
  }
  const chkDeskMainTop = $("#chk-desk-main-top");
  if (chkDeskMainTop) {
    chkDeskMainTop.addEventListener("change", async () => {
      const res = await store.setDesktopTopMost("main", chkDeskMainTop.checked);
      if (res?.state) desktopState = res.state;
      else desktopState.main_topmost = chkDeskMainTop.checked;
      render();
      showToast(chkDeskMainTop.checked ? "Dashboard pinned Always on Top" : "Dashboard Always on Top turned off");
    });
  }
  const chkDeskHudTop = $("#chk-desk-hud-top");
  if (chkDeskHudTop) {
    chkDeskHudTop.addEventListener("change", async () => {
      const res = await store.setDesktopTopMost("hud", chkDeskHudTop.checked);
      if (res?.state) desktopState = res.state;
      else desktopState.hud_topmost = chkDeskHudTop.checked;
      render();
      showToast(chkDeskHudTop.checked ? "Pop-Out Rail pinned Always on Top" : "Pop-Out Rail Always on Top turned off");
    });
  }
  const chkDeskAuto = $("#chk-desk-autostart");
  if (chkDeskAuto) {
    chkDeskAuto.addEventListener("change", async () => {
      const res = await store.setDesktopAutostart(chkDeskAuto.checked);
      if (res?.state) desktopState = res.state;
      else desktopState.start_with_windows = chkDeskAuto.checked;
      render();
      showToast(chkDeskAuto.checked ? "Will auto-start quietly in Windows System Tray" : "Removed from Windows Startup");
    });
  }

  const btnHudWeekend = $("#btn-hud-weekend");
  if (btnHudWeekend) {
    btnHudWeekend.addEventListener("click", async () => {
      store.db.settings.available_minutes = plan.availMinutes <= 25 ? 90 : 20;
      await store.save(store.db);
      render();
    });
  }
  const btnHudPollNow = $("#btn-hud-poll-now");
  if (btnHudPollNow) {
    btnHudPollNow.addEventListener("click", () => runAutoSyncPoll(true));
  }
  const btnHudMcpAll = $("#btn-hud-mcp-all");
  if (btnHudMcpAll) btnHudMcpAll.addEventListener("click", () => triggerLiveMcpSync("direct", true));
  const btnHudMcpQuick = $("#btn-hud-mcp-quick");
  if (btnHudMcpQuick) btnHudMcpQuick.addEventListener("click", () => triggerLiveMcpSync("direct", true));
  const btnBorgothSync = $("#btn-borgoth-sync-now");
  if (btnBorgothSync) btnBorgothSync.addEventListener("click", () => triggerLiveMcpSync("direct", true));

  // Near-Cap Energy Alert Toggle & Test Ping
  document.querySelectorAll("[data-toggle-cap-alert]").forEach(btn => {
    btn.addEventListener("click", async () => {
      capAlertEnabled = !capAlertEnabled;
      try { localStorage.setItem("raid_f2p_cap_alert_v1", capAlertEnabled ? "1" : "0"); } catch {}
      if (capAlertEnabled && "Notification" in window && Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch {}
      }
      render();
      showToast(capAlertEnabled ? "Near-Cap Energy Alert enabled (pings at 115+ E)" : "Near-Cap Energy Alert muted on this device");
    });
  });
  const btnTestPing = $("#btn-test-cap-ping");
  if (btnTestPing) {
    btnTestPing.addEventListener("click", () => {
      playEnergyPingChime();
      showToast(`Test ping! Alert triggers automatically at ${plan.energy.nearCapThreshold}/${plan.energy.cap} E.`);
    });
  }
  const btnBankSync = $("#btn-bank-sync-now");
  if (btnBankSync) btnBankSync.addEventListener("click", () => triggerLiveMcpSync("all", true));
  document.querySelectorAll("[data-bank-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      bankFilter = btn.dataset.bankFilter;
      render();
    });
  });
  const btnProfileCopyAi = $("#btn-profile-copy-ai");
  if (btnProfileCopyAi) {
    btnProfileCopyAi.addEventListener("click", async () => {
      const ok = await copyTextToClipboard(buildAiSnapshotMarkdown(plan));
      showToast(ok ? "Copied live AI Snapshot (with HH link) — ready to paste into any AI assistant!" : "Copy failed — try View Raw AI Snapshot instead.");
    });
  }

  const saveBankAll = async () => {
    const acc = store.db.account_snapshot;
    acc.manual_bank_verified = acc.manual_bank_verified || {};
    document.querySelectorAll("[data-bank-field]").forEach(inp => {
      const f = inp.dataset.bankField;
      const sec = inp.dataset.bankSection;
      acc[f] = Math.max(0, Number(inp.value) || 0);
      if (sec) acc.manual_bank_verified[sec] = true;
    });
    acc.potions = acc.potions || {};
    let touchedPotions = false;
    document.querySelectorAll("[data-bank-potion-keep]").forEach(inp => {
      const keep = inp.dataset.bankPotionKeep;
      const tier = inp.dataset.bankPotionTier;
      acc.potions[keep] = acc.potions[keep] || { lesser: 0, greater: 0, superior: 0 };
      acc.potions[keep][tier] = Math.max(0, Number(inp.value) || 0);
      touchedPotions = true;
    });
    if (touchedPotions) acc.manual_bank_verified.potions = true;

    acc.portal_bank = acc.portal_bank || {};
    let touchedPb = false;
    document.querySelectorAll("[data-bank-pb]").forEach(inp => {
      acc.portal_bank[inp.dataset.bankPb] = Math.max(0, Number(inp.value) || 0);
      touchedPb = true;
    });
    if (touchedPb) acc.manual_bank_verified.portal_bank = true;

    await store.save(store.db);
    render();
    showToast("Saved Resource Bank counts! All Fusion Audit & Energy Waterfall advice updated.");
  };
  const btnSaveBankAll = $("#btn-save-bank-all");
  if (btnSaveBankAll) btnSaveBankAll.addEventListener("click", saveBankAll);
  const btnSaveBankBottom = $("#btn-save-bank-bottom");
  if (btnSaveBankBottom) btnSaveBankBottom.addEventListener("click", saveBankAll);
  const btnSyncAll = $("#btn-sync-mcp-all");
  if (btnSyncAll) btnSyncAll.addEventListener("click", () => triggerLiveMcpSync("direct", true));
  document.querySelectorAll("[data-hud-sub]").forEach(btn => {
    btn.addEventListener("click", () => { hudSubTab = btn.dataset.hudSub; render(); });
  });

  document.querySelectorAll("[data-toggle-cvc-min]").forEach(btn => {
    btn.addEventListener("click", async () => {
      store.db.settings = store.db.settings || {};
      const endKey = String(plan.overlaps?.activeCvcEndUtc || plan.utc?.cvc?.endUtc || new Date().toISOString()).slice(0, 10);
      if (!endKey) return;
      const nowReached = !plan.overlaps?.cvcMinReached;
      store.db.settings.cvc_min_reached_end_utc = nowReached ? endKey : "";
      await store.save(store.db);
      autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || autoSyncState.lastMtimeUtc;
      render();
      showToast(nowReached ? "Marked CvC Clan Minimum Reached ✓ — stays locked for this entire CvC cycle!" : "Cleared CvC Clan Minimum flag.");
    });
  });

  const inpCvcMin = $("#inp-cvc-clan-min");
  if (inpCvcMin) {
    inpCvcMin.addEventListener("change", async () => {
      const val = Math.max(0, Math.round(Number(inpCvcMin.value) || 0));
      store.db.settings = store.db.settings || {};
      store.db.settings.cvc_clan_min_pts = val;
      await store.save(store.db);
      autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || autoSyncState.lastMtimeUtc;
      render();
      showToast(`Saved CvC Clan Minimum target: ${val.toLocaleString()} pts (auto-verified from live CvC score).`);
    });
  }

  document.querySelectorAll("[data-event-stage-select]").forEach(sel => {
    sel.addEventListener("change", async () => {
      const evKey = sel.dataset.eventStageSelect;
      if (!evKey) return;
      store.db.settings = store.db.settings || {};
      store.db.settings.event_stage_overrides = store.db.settings.event_stage_overrides || {};
      store.db.settings.event_stage_overrides[evKey] = sel.value;
      await store.save(store.db);
      autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || autoSyncState.lastMtimeUtc;
      render();
      showToast(`Updated event team affinity for ${sel.options[sel.selectedIndex]?.text || sel.value}.`);
    });
  });

  const btnCheckUpdate = $("#btn-check-update");
  if (btnCheckUpdate) {
    btnCheckUpdate.addEventListener("click", () => runDesktopUpdateCheck(true));
  }
  const btnDismissUpdate = $("#btn-dismiss-update");
  if (btnDismissUpdate) {
    btnDismissUpdate.addEventListener("click", () => {
      updateState.dismissed = true;
      render();
    });
  }
  document.querySelectorAll("[data-install-update]").forEach(btn => {
    btn.addEventListener("click", async () => {
      if (updateState.installing) return;
      updateState.installing = true;
      render();
      showToast("Downloading latest installer from GitHub...");
      const res = await store.installDesktopUpdate(updateState.download_url || "");
      if (res?.ok) {
        showToast("Installer launched! The app will close cleanly and relaunch on the new build.");
      } else {
        updateState.installing = false;
        render();
        showToast(`Update failed: ${res?.error || "Could not launch installer"}`);
      }
    });
  });

  document.querySelectorAll("[data-toggle-dt-ceiling]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const acc = store.db.account_snapshot;
      const isNowActive = Boolean(plan.doomTower?.ceilingActive);
      if (isNowActive) {
        acc.dt_gold_ceiling = { active: false };
        await store.save(store.db);
        render();
        showToast("Doom Tower Gold Key climbing resumed!");
      } else {
        const untilUtc = acc.dt_cycle_end_utc || store.db.progression_blockers?.[0]?.cycle_end_utc || new Date(Date.now() + 28 * 86400000).toISOString();
        acc.dt_gold_ceiling = {
          active: true,
          floor: plan.doomTower?.hardFloor || Number(acc.dt_hard_floor || 50),
          rotation: plan.doomTower?.rotation || Number(acc.dt_rotation || 1),
          set_utc: new Date().toISOString(),
          until_utc: untilUtc
        };
        await store.save(store.db);
        render();
        showToast(`Marked Doom Tower Hard F${acc.dt_gold_ceiling.floor} ceiling until reset (${untilUtc.slice(0, 10)} UTC) — Gold Keys paused!`);
      }
    });
  });

  // 1-Click Energy Adjustments (re-anchors live regen clock to now)
  document.querySelectorAll("[data-energy-delta]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const delta = Number(btn.dataset.energyDelta) || 0;
      store.db.account_snapshot.energy_curr = Math.max(0, plan.energy.curr + delta);
      store.db.account_snapshot.snapshot_utc = getEffectiveNow().toISOString();
      await store.save(store.db);
      render();
    });
  });
  document.querySelectorAll("[data-energy-set]").forEach(btn => {
    btn.addEventListener("click", async () => {
      store.db.account_snapshot.energy_curr = Math.max(0, Number(btn.dataset.energySet) || 0);
      store.db.account_snapshot.snapshot_utc = getEffectiveNow().toISOString();
      await store.save(store.db);
      render();
    });
  });

  // 1-Click Keys / Gems / Shards Micro-Deltas (zero typing!)
  document.querySelectorAll("[data-quick-delta]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const field = btn.dataset.quickDelta;
      const val = Number(btn.dataset.val) || 0;
      const curr = Number(store.db.account_snapshot[field] ?? 0);
      let next = Math.max(0, curr + val);
      if (field === "dt_gold_keys_today" || field === "dt_silver_keys_today") next = Math.min(10, next);
      if (field === "hydra_keys_remaining") next = Math.min(3, next);
      if (field === "chimera_keys_remaining") next = Math.min(2, next);
      store.db.account_snapshot[field] = next;
      await store.save(store.db);
      render();
      showToast(`Updated ${field.replace(/_/g, " ")} -> ${next}`);
    });
  });

  // Navigation jump buttons inside views
  document.querySelectorAll("[data-goto-tab]").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.gotoTab));
  });

  // Quick playtime presets
  document.querySelectorAll("[data-preset-min]").forEach(btn => {
    btn.addEventListener("click", async () => {
      store.db.settings.available_minutes = Number(btn.dataset.presetMin);
      await store.save(store.db);
      render();
      showToast(`Playtime budget set to ${btn.dataset.presetMin} minutes`);
    });
  });

  // Daily task checkboxes
  document.querySelectorAll("[data-toggle-task]").forEach(chk => {
    chk.addEventListener("change", async () => {
      const id = chk.dataset.toggleTask;
      const dateUtc = plan.utc.dateUtc;
      if (!store.db.daily_task_state || store.db.daily_task_state.date_utc !== dateUtc) {
        store.db.daily_task_state = { date_utc: dateUtc, completed_ids: [], blocked_ids: [], rerolled_ids: [], adv_quest_reroll_used: false };
      }
      const set = new Set(store.db.daily_task_state.completed_ids || []);
      if (chk.checked) set.add(id); else set.delete(id);
      store.db.daily_task_state.completed_ids = [...set];
      if (chk.checked) recordActiveLoginDay(store.db, getEffectiveNow());
      await store.save(store.db);
      render();
    });
  });

  // Readiness: fusion committed toggle & portal bank inputs
  const chkFusion = $("#chk-fusion-committed");
  if (chkFusion) {
    chkFusion.addEventListener("change", async () => {
      store.db.account_snapshot.fusion_committed = chkFusion.checked;
      await store.save(store.db);
      render();
      showToast(chkFusion.checked ? "Switched to Fusion Execution Mode" : "Switched to Off-Season / Rebuild Mode");
    });
  }
  document.querySelectorAll("[data-pb-field]").forEach(inp => {
    inp.addEventListener("change", async () => {
      store.db.account_snapshot.portal_bank = store.db.account_snapshot.portal_bank || {};
      store.db.account_snapshot.portal_bank[inp.dataset.pbField] = Math.max(0, Number(inp.value) || 0);
      await store.save(store.db);
      render();
    });
  });

  // Mercy quick log
  document.querySelectorAll("[data-mercy-add]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const f = btn.dataset.mercyAdd;
      const d = Number(btn.dataset.delta);
      store.db.account_snapshot[f] = (store.db.account_snapshot[f] || 0) + d;
      await store.save(store.db);
      render();
    });
  });
  document.querySelectorAll("[data-mercy-reset]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const f = btn.dataset.mercyReset;
      store.db.account_snapshot[f] = 0;
      await store.save(store.db);
      render();
      showToast(`Reset ${f} mercy counter to 0`);
    });
  });

  // Resource History range buttons
  document.querySelectorAll("[data-history-range]").forEach(btn => {
    btn.addEventListener("click", async () => {
      historyRange = btn.dataset.historyRange;
      historyData = await store.getHistory(historyRange);
      render();
    });
  });

  // Borgoth Blueprint switcher
  document.querySelectorAll("[data-select-bp]").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedBorgothBp = Number(btn.dataset.selectBp) || 0;
      render();
    });
  });

  // Wall Tracker controls (Status cycle & +1 Attempt)
  document.querySelectorAll("[data-wall-status]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.wallStatus);
      const w = store.db.account_walls?.[idx];
      if (!w) return;
      const next = w.status === "ACTIVE" ? "WAIT" : w.status === "WAIT" ? "SOLVED" : "ACTIVE";
      w.status = next;
      if (w.blocker_id) {
        const blk = (store.db.progression_blockers || []).find(b => b.blocker_id === w.blocker_id);
        if (blk) blk.status = next;
      }
      await store.save(store.db);
      render();
      showToast(`${w.name} marked ${next}`);
    });
  });
  document.querySelectorAll("[data-wall-attempt]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.wallAttempt);
      const w = store.db.account_walls?.[idx];
      if (!w) return;
      w.attempts = (Number(w.attempts) || 0) + 1;
      await store.save(store.db);
      render();
    });
  });

  // Book ROI Tracker & Speed-Tune Re-Lock controls
  document.querySelectorAll("[data-book-inc]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const b = store.db.book_roi_queue?.[Number(btn.dataset.bookInc)];
      if (!b) return;
      b.spent = (Number(b.spent) || 0) + 1;
      if (b.spent >= Number(b.needed || 1)) b.done = true;
      await store.save(store.db);
      render();
    });
  });
  document.querySelectorAll("[data-book-done]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const b = store.db.book_roi_queue?.[Number(btn.dataset.bookDone)];
      if (!b) return;
      b.done = !b.done;
      await store.save(store.db);
      render();
    });
  });
  document.querySelectorAll("[data-relock-spd]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.relockSpd);
      const lock = store.db.speed_locks?.[idx];
      const row = plan.speedGuard?.rows?.[idx];
      if (!lock || !row || row.currentSpd === null) return;
      lock.locked_spd = row.currentSpd;
      await store.save(store.db);
      render();
      showToast(`Locked ${lock.name} new baseline SPD = ${row.currentSpd}`);
    });
  });

  // Arbiter / Progress Mission Hold toggle
  document.querySelectorAll("[data-toggle-mission]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const m = store.db.mission_holds?.[Number(btn.dataset.toggleMission)];
      if (!m) return;
      m.active = !m.active;
      await store.save(store.db);
      render();
      showToast(m.active ? `Re-enabled hold: ${m.title}` : `Cleared mission hold: ${m.title}`);
    });
  });

  // Log New Progression Wall
  const btnAddWall = $("#btn-add-wall");
  if (btnAddWall) {
    btnAddWall.addEventListener("click", async () => {
      const name = ($("#inp-wall-name")?.value || "").trim();
      if (!name) { showToast("Enter a wall/content name first."); return; }
      store.db.account_walls = store.db.account_walls || [];
      store.db.account_walls.push({
        name,
        status: "ACTIVE",
        attempts: 0,
        team: ($("#inp-wall-team")?.value || "").trim() || "TBD",
        missing: ($("#inp-wall-missing")?.value || "").trim() || "Testing needed",
        notes: ""
      });
      await store.save(store.db);
      render();
      showToast(`Added progression wall: ${name}`);
    });
  }

  // +12/+15 Gear Backlog manual adjustment
  const inpGearBacklog = $("#inp-gear-backlog");
  if (inpGearBacklog) {
    inpGearBacklog.addEventListener("change", async () => {
      store.db.account_snapshot.gear_backlog_12_15 = Math.max(0, Number(inpGearBacklog.value) || 0);
      store.db.account_snapshot.gear_backlog_synced_live = false;
      await store.save(store.db);
      render();
      showToast(`Updated +12/+15 gear backlog to ${store.db.account_snapshot.gear_backlog_12_15} pieces`);
    });
  }

  // Stage 20 vs. Hard Dungeon Efficiency Mode Toggle
  ["#sel-dungeon-mode", "#sel-dungeon-mode-pb"].forEach(selId => {
    const el = $(selId);
    if (!el) return;
    el.addEventListener("change", async () => {
      store.db.settings = store.db.settings || {};
      store.db.settings.dungeon_efficiency_mode = el.value;
      await store.save(store.db);
      render();
      showToast(`Dungeon efficiency mode set to: ${el.value.toUpperCase()}`);
    });
  });

  // Account Stage Selector (Auto / Day-1 Starter / Early / Mid / Endgame)
  const selStage = $("#sel-account-stage");
  if (selStage) {
    selStage.addEventListener("change", async () => {
      store.db.settings = store.db.settings || {};
      store.db.settings.account_stage_override = selStage.value;
      await store.save(store.db);
      render();
      showToast(`Account stage set to: ${selStage.value === "auto" ? "Auto-Detect" : selStage.value.toUpperCase()}`);
    });
  }

  // Optional Login Day # for Day 1-90 Journey tracker (auto-counts +1 per active UTC day)
  const inpAccountDay = $("#inp-account-day");
  if (inpAccountDay) {
    inpAccountDay.addEventListener("change", async () => {
      store.db.settings = store.db.settings || {};
      const val = Math.max(0, Math.min(999, Number(inpAccountDay.value) || 0));
      store.db.settings.account_day = val;
      store.db.settings.account_day_last_utc = val > 0 ? getEffectiveNow().toISOString().slice(0, 10) : null;
      await store.save(store.db);
      render();
      showToast(val > 0 ? `Updated Login Day to Day ${val} (will auto-count +1 each active day)` : "Reset Login Day to Auto-Estimate");
    });
  }

  // Self-editable Book ROI queue & Locked Teams
  const btnAddBook = $("#btn-add-book");
  if (btnAddBook) {
    btnAddBook.addEventListener("click", async () => {
      const champion = ($("#inp-book-champ")?.value || "").trim();
      if (!champion) { showToast("Enter a champion name first."); return; }
      store.db.book_roi_queue = store.db.book_roi_queue || [];
      store.db.book_roi_queue.push({
        champion,
        tier: $("#sel-book-tier")?.value || "Epic",
        breakpoint: ($("#inp-book-bp")?.value || "").trim() || "Key cooldowns",
        spent: 0,
        needed: Math.max(1, Number($("#inp-book-need")?.value) || 3),
        done: false,
        reason: "Added manually"
      });
      await store.save(store.db);
      render();
      showToast(`Added ${champion} to Book ROI queue`);
    });
  }
  document.querySelectorAll("[data-book-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.bookDel);
      store.db.book_roi_queue?.splice(idx, 1);
      await store.save(store.db);
      render();
    });
  });

  const btnAddTeam = $("#btn-add-team");
  if (btnAddTeam) {
    btnAddTeam.addEventListener("click", async () => {
      const mode = ($("#inp-team-mode")?.value || "").trim();
      const lineup = ($("#inp-team-lineup")?.value || "").trim();
      if (!mode || !lineup) { showToast("Enter both Mode and Champions."); return; }
      store.db.locked_teams = store.db.locked_teams || [];
      store.db.locked_teams.push({
        mode,
        lineup,
        note: ($("#inp-team-note")?.value || "").trim()
      });
      await store.save(store.db);
      render();
      showToast(`Locked team saved: ${mode}`);
    });
  }
  document.querySelectorAll("[data-team-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.teamDel);
      store.db.locked_teams?.splice(idx, 1);
      await store.save(store.db);
      render();
    });
  });

  // Profile Backup Export / Import JSON
  const btnExpProfile = $("#btn-export-profile-json");
  if (btnExpProfile) {
    btnExpProfile.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(store.db, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      const slug = (store.db.meta?.profile_name || "raid-profile").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      a.download = `${slug}-backup.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("Downloaded profile backup JSON!");
    });
  }
  const inpImpProfile = $("#inp-import-profile-json");
  if (inpImpProfile) {
    inpImpProfile.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== "object" || !parsed.account_snapshot) {
          throw new Error("File is not a valid Raid F2P Decision Engine profile JSON.");
        }
        await store.save(parsed);
        render();
        showToast(`Imported profile: ${parsed.meta?.profile_name || file.name}`);
      } catch (err) {
        showToast(`Import failed: ${err.message}`);
      }
    });
  }

  // Doom Tower Boss Floor preview pills
  document.querySelectorAll("[data-dt-boss-floor]").forEach(btn => {
    btn.addEventListener("click", () => {
      const val = Number(btn.dataset.dtBossFloor || 0);
      dtBossPreviewFloor = val > 0 ? val : null;
      render();
    });
  });

  // Doom Tower Progress & Secret Rooms controls
  const btnSaveDtMeta = $("#btn-save-dt-meta");
  if (btnSaveDtMeta) {
    btnSaveDtMeta.addEventListener("click", async () => {
      const acc = store.db.account_snapshot;
      acc.dt_rotation = Number($("#sel-dt-rotation").value) || 1;
      acc.dt_norm_floor = Math.min(120, Math.max(0, Number($("#inp-dt-norm-floor").value) || 0));
      acc.dt_hard_floor = Math.min(120, Math.max(0, Number($("#inp-dt-hard-floor").value) || 0));
      acc.dt_gold_keys_today = Math.min(10, Math.max(0, Number($("#inp-dt-gold-today").value) || 0));
      acc.dt_silver_keys_today = Math.min(10, Math.max(0, Number($("#inp-dt-silver-today").value) || 0));
      acc.doom_tower_secret_rooms = acc.doom_tower_secret_rooms || { normal_cleared: [], hard_cleared: [] };
      acc.doom_tower_secret_rooms.normal_frag_champ = $("#inp-sr-norm-champ").value.trim();
      acc.doom_tower_secret_rooms.normal_frags = Math.min(100, Math.max(0, Number($("#inp-sr-norm-frags").value) || 0));
      acc.doom_tower_secret_rooms.hard_frag_champ = $("#inp-sr-hard-champ").value.trim();
      acc.doom_tower_secret_rooms.hard_frags = Math.min(100, Math.max(0, Number($("#inp-sr-hard-frags").value) || 0));
      if (store.db.progression_blockers?.[0]) {
        store.db.progression_blockers[0].dt_normal_complete = acc.dt_norm_floor >= 120;
        store.db.progression_blockers[0].current_floor = acc.dt_hard_floor;
      }
      await store.save(store.db);
      render();
      showToast("Saved Doom Tower floor & Secret Room fragment progress!");
    });
  }

  document.querySelectorAll("[data-sr-toggle]").forEach(chk => {
    chk.addEventListener("change", async () => {
      const diff = chk.dataset.srToggle; // "normal" | "hard"
      const id = chk.dataset.srId;
      const acc = store.db.account_snapshot;
      acc.doom_tower_secret_rooms = acc.doom_tower_secret_rooms || { normal_cleared: [], hard_cleared: [] };
      const key = diff === "normal" ? "normal_cleared" : "hard_cleared";
      const set = new Set(acc.doom_tower_secret_rooms[key] || []);
      if (chk.checked) set.add(id); else set.delete(id);
      acc.doom_tower_secret_rooms[key] = [...set];
      await store.save(store.db);
      render();
    });
  });

  document.querySelectorAll("[data-sr-bulk]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const diff = btn.dataset.srBulk;
      const action = btn.dataset.srAction;
      const acc = store.db.account_snapshot;
      acc.doom_tower_secret_rooms = acc.doom_tower_secret_rooms || { normal_cleared: [], hard_cleared: [] };
      const key = diff === "normal" ? "normal_cleared" : "hard_cleared";
      if (action === "none") {
        acc.doom_tower_secret_rooms[key] = [];
      } else if (action === "all") {
        acc.doom_tower_secret_rooms[key] = plan.doomTower.normalRooms.map(r => r.id);
      } else if (action === "unlocked") {
        const list = diff === "normal" ? plan.doomTower.normalRooms : plan.doomTower.hardRooms;
        acc.doom_tower_secret_rooms[key] = list.filter(r => r.unlocked).map(r => r.id);
      }
      await store.save(store.db);
      render();
    });
  });

  document.querySelectorAll("[data-switch-blocker]").forEach(btn => {
    btn.addEventListener("click", () => {
      activeBlockerIdx = Number(btn.dataset.switchBlocker) || 0;
      render();
    });
  });

  const btnAddBlocker = $("#btn-add-blocker");
  if (btnAddBlocker) {
    btnAddBlocker.addEventListener("click", async () => {
      const mode = $("#new-blk-mode").value.trim() || "Custom Mode";
      const stage = $("#new-blk-stage").value.trim();
      if (!stage) return showToast("Enter a blocker stage or boss name");
      store.db.progression_blockers.push({
        blocker_id: "blk-" + Date.now().toString().slice(-5),
        mode,
        stage_name: stage,
        affinity: "Mixed",
        daily_keys_at_risk: 10,
        cycle_end_utc: $("#new-blk-end").value.trim() || "2027-01-05T00:00:00Z",
        current_floor: 50,
        target_floor: 120,
        realistic_reachable_floor: 120,
        dt_normal_complete: (store.db.account_snapshot.dt_norm_floor || 0) >= 120,
        is_recurring_faucet: true,
        rotations_per_year: 4,
        gates: { gate1_zero_cost_exhausted: false, gear_preset_saved: false, hh_solo_checked: false, bloodshield_relics_checked: false },
        selected_tier: "TIER_0",
        benchmarks: { spd: "Verify in HH Stages Tool", res: "Verify", acc: "Verify", ehp: "Verify" },
        notes: $("#new-blk-notes").value.trim()
      });
      activeBlockerIdx = store.db.progression_blockers.length - 1;
      await store.save(store.db);
      render();
      showToast(`Added blocker: ${stage}`);
    });
  }

  // Blocker controls
  const activeBlk = store.db.progression_blockers?.[activeBlockerIdx];
  const selReach = $("#sel-reachable-floor");
  if (selReach && activeBlk) {
    selReach.addEventListener("change", async () => {
      activeBlk.realistic_reachable_floor = Number(selReach.value);
      await store.save(store.db);
      render();
    });
  }
  const chkDtNorm = $("#chk-dt-norm-done");
  if (chkDtNorm && activeBlk) {
    chkDtNorm.addEventListener("change", async () => {
      activeBlk.dt_normal_complete = chkDtNorm.checked;
      store.db.account_snapshot.dt_norm_floor = chkDtNorm.checked ? 120 : 0;
      await store.save(store.db);
      render();
    });
  }
  document.querySelectorAll("[data-gate-chk]").forEach(chk => {
    chk.addEventListener("change", async () => {
      if (!activeBlk) return;
      activeBlk.gates = activeBlk.gates || {};
      activeBlk.gates[chk.dataset.gateChk] = chk.checked;
      await store.save(store.db);
      render();
    });
  });
  document.querySelectorAll("[data-select-tier]").forEach(row => {
    row.addEventListener("click", async () => {
      if (!activeBlk) return;
      activeBlk.selected_tier = row.dataset.selectTier;
      await store.save(store.db);
      render();
    });
  });

  // Schedule & Events editor
  const btnApplySim = $("#btn-apply-sim");
  if (btnApplySim) {
    btnApplySim.addEventListener("click", async () => {
      const val = $("#inp-sim-utc").value.trim();
      if (val && isNaN(new Date(val).getTime())) {
        showToast("Invalid ISO UTC date. Example: 2026-12-26T23:40:00Z");
        return;
      }
      store.db.settings.simulated_utc = val || null;
      await store.save(store.db);
      render();
      showToast(val ? `Simulated UTC set to ${val}` : "Switched to live UTC clock");
    });
  }
  const btnSim26 = $("#btn-sim-dec26");
  if (btnSim26) {
    btnSim26.addEventListener("click", async () => {
      store.db.settings.simulated_utc = "2026-12-26T23:40:00Z";
      await store.save(store.db);
      render();
      showToast("Previewing Dec 26, 2026 23:40 UTC case study");
    });
  }
  const btnSimLive = $("#btn-sim-live");
  if (btnSimLive) {
    btnSimLive.addEventListener("click", async () => {
      store.db.settings.simulated_utc = null;
      await store.save(store.db);
      render();
      showToast("Switched to live system UTC clock");
    });
  }
  const btnFlipCvcPr = $("#btn-flip-cvc-pr");
  if (btnFlipCvcPr) {
    btnFlipCvcPr.addEventListener("click", async () => {
      store.db.settings = store.db.settings || {};
      const now = getEffectiveNow();
      const nextIsPr = !Boolean(plan.utc?.cvc?.isPr);
      // Flip anchor parity so current/upcoming cycle immediately switches PR <-> Non-PR
      const curAnchorIsPr = store.db.settings.cvc_anchor_is_pr === true;
      store.db.settings.cvc_anchor_is_pr = !curAnchorIsPr;
      delete store.db.settings.live_cvc_is_pr;
      delete store.db.settings.live_cvc_detected_utc;
      // Align any currently active CvC calendar event too
      const nowMs = now.getTime();
      for (const ev of store.db.calendar_events || []) {
        if (ev.category !== "CVC_PR" && ev.category !== "CVC_NONPR") continue;
        const st = new Date(ev.start_utc).getTime();
        const en = new Date(ev.end_utc).getTime();
        if (!isNaN(st) && !isNaN(en) && nowMs >= st && nowMs <= en) {
          ev.category = nextIsPr ? "CVC_PR" : "CVC_NONPR";
          ev.name = nextIsPr ? "Clan vs. Clan (Personal Rewards)" : "Clan vs. Clan (No Personal Rewards)";
          ev.priority_tag = nextIsPr ? "HOLD_BOOKS_GLYPHS_FORGE" : "NATURAL_PLAY_ONLY";
        }
      }
      await store.save(store.db);
      render();
      showToast(`CvC switched to ${nextIsPr ? "Personal Rewards CvC" : "Non-PR CvC (Standard)"}`);
    });
  }
  const btnSaveEvents = $("#btn-save-events");
  if (btnSaveEvents) {
    btnSaveEvents.addEventListener("click", async () => {
      try {
        const raw = $("#txt-events-editor").value;
        const parsed = parseEventsInput(raw);
        store.db.calendar_events = parsed;
        await store.save(store.db);
        await store.saveEventsYaml(eventsToYaml(parsed));
        render();
        showToast(`Saved ${parsed.length} calendar events!`);
      } catch (err) {
        showToast(`Parse error: ${err.message}`);
      }
    });
  }

  // Roster controls
  const inpSearch = $("#inp-roster-search");
  if (inpSearch) {
    inpSearch.addEventListener("input", () => { rosterSearch = inpSearch.value; render(); });
  }
  const selFilter = $("#sel-roster-filter");
  if (selFilter) {
    selFilter.addEventListener("change", () => { rosterFilter = selFilter.value; render(); });
  }
  // Best Activity Team Composer sub-tab switcher + What-If + Tune Calc + Book ROI + Onboarding Wizard
  document.querySelectorAll("[data-team-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      teamComposerTab = btn.dataset.teamTab || "unm";
      render();
    });
  });
  const selWiA = $("#sel-whatif-a");
  const selWiB = $("#sel-whatif-b");
  if (selWiA) selWiA.addEventListener("change", () => { whatIfChampA = selWiA.value; render(); });
  if (selWiB) selWiB.addEventListener("change", () => { whatIfChampB = selWiB.value; render(); });

  const selTuneTpl = $("#sel-tune-tpl");
  if (selTuneTpl) selTuneTpl.addEventListener("change", () => { tuneCalcTemplate = selTuneTpl.value; render(); });
  const bindTuneInput = (sel, key, isBool = false) => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("change", () => {
      tuneCalcState[key] = isBool ? Boolean(el.checked) : Number(el.value || 0);
      render();
    });
  };
  bindTuneInput("#inp-ts-base", "baseSpd");
  bindTuneInput("#inp-ts-disp", "dispSpd");
  bindTuneInput("#inp-ts-spd", "speedSets");
  bindTuneInput("#inp-ts-perc", "percSets");
  bindTuneInput("#inp-ts-aura", "auraPct");
  bindTuneInput("#chk-ts-los", "los", true);

  document.querySelectorAll("[data-top3-act]").forEach(btn => {
    btn.addEventListener("click", () => {
      top3ActivityKey = btn.dataset.top3Act;
      render();
    });
  });

  const inpTaSearch = $("#inp-ta-search");
  if (inpTaSearch) {
    inpTaSearch.addEventListener("input", () => {
      tagAuditSearch = inpTaSearch.value;
      render();
    });
  }
  const selTaFilter = $("#sel-ta-filter");
  if (selTaFilter) {
    selTaFilter.addEventListener("change", () => {
      tagAuditFilter = selTaFilter.value;
      render();
    });
  }

  document.querySelectorAll("[data-roi-add-book]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const champ = btn.dataset.roiAddBook;
      const tier = btn.dataset.roiTier || "Epic";
      const cd = Number(btn.dataset.roiCd || 1);
      const tot = Number(btn.dataset.roiTot || cd);
      store.db.book_roi_queue = store.db.book_roi_queue || [];
      if (!store.db.book_roi_queue.some(b => String(b.champion || "").toLowerCase() === String(champ).toLowerCase())) {
        store.db.book_roi_queue.push({
          champion: champ, tier, breakpoint: `${cd} Cooldown Tome${cd > 1 ? "s" : ""} (${tot} tot)`,
          needed: Math.max(1, cd), spent: 0, done: false, reason: "Added from Live Book ROI scanner"
        });
        await store.save(store.db);
        render();
        showToast(`Added ${champ} (${cd} CD tomes) to Book ROI Queue!`);
      } else {
        showToast(`${champ} is already in your Book Queue.`);
      }
    });
  });

  const btnAutoFillRoadmap = $("#btn-autofill-roadmap");
  if (btnAutoFillRoadmap) {
    btnAutoFillRoadmap.addEventListener("click", async () => {
      const auto = buildAutoFilledRoadmap(plan);
      store.db.account_roadmap = store.db.account_roadmap || {};
      if (auto.nextSix.length) store.db.account_roadmap.next_6_star = auto.nextSix;
      if (auto.minoOrder.length) store.db.account_roadmap.mastery_order = auto.minoOrder;
      if (auto.bookTargets.length) store.db.book_roi_queue = auto.bookTargets;
      await store.save(store.db);
      render();
      showToast(`Auto-filled Roadmap (${auto.nextSix.length} 6★, ${auto.bookTargets.length} Book ROI targets)!`);
    });
  }

  const btnOpenOnboard = $("#btn-open-onboarding");
  if (btnOpenOnboard) btnOpenOnboard.addEventListener("click", () => { showOnboardingWizard = true; switchTab("dashboard"); });
  const btnDismissOnboard = $("#btn-dismiss-onboarding");
  if (btnDismissOnboard) {
    btnDismissOnboard.addEventListener("click", async () => {
      showOnboardingWizard = false;
      store.db.meta = store.db.meta || {};
      store.db.meta.onboarding_completed = true;
      await store.save(store.db);
      render();
    });
  }
  const btnOnboardSync = $("#btn-onboard-sync");
  if (btnOnboardSync) btnOnboardSync.addEventListener("click", () => triggerLiveMcpSync("all", true));
  const btnOnboardSave = $("#btn-onboard-save");
  if (btnOnboardSave) {
    btnOnboardSave.addEventListener("click", async () => {
      store.db.account_snapshot = store.db.account_snapshot || {};
      store.db.account_snapshot.clan_downs = {
        unm: Boolean($("#chk-clan-unm")?.checked),
        nm: Boolean($("#chk-clan-nm")?.checked),
        brutal: Boolean($("#chk-clan-brutal")?.checked)
      };
      const mins = Number($("#sel-onboard-minutes")?.value || 60);
      store.db.settings = store.db.settings || {};
      store.db.settings.available_minutes = mins;
      const auto = buildAutoFilledRoadmap(plan);
      store.db.account_roadmap = store.db.account_roadmap || {};
      if (auto.nextSix.length) store.db.account_roadmap.next_6_star = auto.nextSix;
      if (auto.minoOrder.length) store.db.account_roadmap.mastery_order = auto.minoOrder;
      if (auto.bookTargets.length && (!store.db.book_roi_queue || store.db.book_roi_queue.length === 0)) {
        store.db.book_roi_queue = auto.bookTargets;
      }
      store.db.meta = store.db.meta || {};
      store.db.meta.onboarding_completed = true;
      showOnboardingWizard = false;
      await store.save(store.db);
      render();
      showToast("Account setup saved & Roadmap auto-filled from your roster!");
    });
  }

  // Build-Next Advisor interactive controls (Pin / Hide / Custom HellHades Rating)
  document.querySelectorAll("[data-bp-pin]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const name = btn.dataset.bpPin;
      const key = String(name || "").trim().toLowerCase();
      store.db.build_priority_overrides = store.db.build_priority_overrides || {};
      const cur = store.db.build_priority_overrides[key] || {};
      store.db.build_priority_overrides[key] = { ...cur, pinned: !cur.pinned, ignored: false };
      await store.save(store.db);
      render();
      showToast(`${name} ${!cur.pinned ? "pinned to #1 Build Priority" : "unpinned"}`);
    });
  });
  document.querySelectorAll("[data-bp-ignore]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const name = btn.dataset.bpIgnore;
      const key = String(name || "").trim().toLowerCase();
      store.db.build_priority_overrides = store.db.build_priority_overrides || {};
      const cur = store.db.build_priority_overrides[key] || {};
      store.db.build_priority_overrides[key] = { ...cur, ignored: !cur.ignored, pinned: false };
      await store.save(store.db);
      render();
      showToast(`${name} ${!cur.ignored ? "hidden from build queue" : "restored to build queue"}`);
    });
  });
  document.querySelectorAll("[data-bp-hh]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const name = btn.dataset.bpHh;
      const curVal = btn.dataset.bpHhCur || "";
      const input = window.prompt(`Enter HellHades overall star rating for ${name} (1.0 to 5.0, or blank to clear):`, curVal);
      if (input === null) return;
      const key = String(name || "").trim().toLowerCase();
      store.db.build_priority_overrides = store.db.build_priority_overrides || {};
      const cur = store.db.build_priority_overrides[key] || {};
      const parsed = input.trim() === "" ? null : Math.max(1, Math.min(5, Number(input)));
      if (input.trim() !== "" && isNaN(parsed)) return showToast("Enter a number from 1.0 to 5.0");
      store.db.build_priority_overrides[key] = { ...cur, hh_rating: parsed };
      await store.save(store.db);
      render();
      showToast(parsed ? `Saved HellHades rating ${parsed}★ for ${name}` : `Cleared custom rating for ${name}`);
    });
  });

  document.querySelectorAll("[data-toggle-champ-field]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const c = store.db.roster_champions.find(x => x.champ_id === btn.dataset.toggleChampField);
      if (!c) return;
      const f = btn.dataset.field;
      c[f] = !c[f];
      if (f === "masteries_done") {
        c.role_tags = (c.role_tags || []).filter(t => t !== "minotaur_queue");
        if (!c[f] && (c.rank || 0) >= 6) c.role_tags.unshift("minotaur_queue");
      }
      store.db.roster_overrides = store.db.roster_overrides || {};
      const ovKey = String(c.name || "").trim().toLowerCase();
      store.db.roster_overrides[ovKey] = {
        ...(store.db.roster_overrides[ovKey] || {}),
        [f]: Boolean(c[f])
      };
      await store.save(store.db);
      render();
      showToast(`Saved ${c.name} (${f === "masteries_done" ? (c[f] ? "Masteries Done" : "In Minotaur Queue") : (c[f] ? "Bloodshield On" : "Bloodshield Off")}) — locked across syncs`);
    });
  });
  document.querySelectorAll("[data-delete-champ]").forEach(btn => {
    btn.addEventListener("click", async () => {
      store.db.roster_champions = store.db.roster_champions.filter(x => x.champ_id !== btn.dataset.deleteChamp);
      await store.save(store.db);
      render();
    });
  });
  const btnAddChamp = $("#btn-add-champ");
  if (btnAddChamp) {
    btnAddChamp.addEventListener("click", async () => {
      const name = $("#new-champ-name").value.trim();
      if (!name) return showToast("Enter a champion name");
      const tags = $("#new-champ-tags").value.split(",").map(s => s.trim()).filter(Boolean);
      const rank = Number($("#new-champ-rank").value) || 6;
      store.db.roster_champions.push({
        champ_id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4),
        name,
        rarity: $("#new-champ-rarity").value,
        affinity: $("#new-champ-affinity").value,
        rank,
        level: rank * 10,
        ascension: rank,
        masteries_done: false,
        booked_pct: 0,
        has_bloodshield: false,
        role_tags: tags.length ? tags : ["minotaur_queue"],
        locked_core: false,
        notes: "Added manually"
      });
      await store.save(store.db);
      render();
      showToast(`Added ${name} to roster`);
    });
  }

  // Playbook & Calculators
  const chkReroll = $("#chk-adv-reroll");
  if (chkReroll) {
    chkReroll.addEventListener("change", async () => {
      store.db.daily_task_state = store.db.daily_task_state || { date_utc: plan.utc.dateUtc, completed_ids: [] };
      store.db.daily_task_state.adv_quest_reroll_used = chkReroll.checked;
      await store.save(store.db);
      render();
    });
  }
  const btnAqInc = $("#btn-aq-inc");
  if (btnAqInc) {
    btnAqInc.addEventListener("click", async () => {
      store.db.account_snapshot.adv_quest_cumulative = Math.min(275, (store.db.account_snapshot.adv_quest_cumulative || 0) + 10);
      await store.save(store.db);
      render();
    });
  }
  const btnAqReset = $("#btn-aq-reset");
  if (btnAqReset) {
    btnAqReset.addEventListener("click", async () => {
      store.db.account_snapshot.adv_quest_cumulative = 0;
      await store.save(store.db);
      render();
      showToast("Advanced Quest cumulative counter reset to 0");
    });
  }
  const inpDt = $("#inp-calc-dt");
  const inpGh = $("#inp-calc-gh");
  if (inpDt && inpGh) {
    inpDt.addEventListener("change", () => { dungeonCalcDtPts = Math.max(100, Number(inpDt.value) || 2250); render(); });
    inpGh.addEventListener("change", () => { dungeonCalcGhPts = Math.max(100, Number(inpGh.value) || 3700); render(); });
  }

  const btnSaveMirror = $("#btn-save-mirror");
  if (btnSaveMirror) {
    btnSaveMirror.addEventListener("click", async () => {
      const url = ($("#inp-mirror-url")?.value || "").trim();
      const tok = ($("#inp-mirror-token")?.value || "").trim();
      store.db.settings = store.db.settings || {};
      store.db.settings.linux_push_url = url;
      store.db.settings.linux_push_token = tok;
      await store.save(store.db);
      if (!url) {
        render();
        return showToast("Cleared Linux Mint mirror URL.");
      }
      showToast("Testing mirror push to Linux Mint...");
      try {
        const res = await fetch("/api/sync/mirror-now", { method: "POST" });
        const data = await res.json();
        mcpStatus = { ...mcpStatus, ...(await store.getMcpStatus()) };
        render();
        showToast(data.ok ? `Mirrored to Linux Mint! (${data.message})` : `Mirror failed: ${data.message || "Check Mint server & token"}`);
      } catch (err) {
        showToast(`Mirror error: ${err.message}`);
      }
    });
  }

  // Progression Profile Save
  const btnSaveProfile = $("#btn-save-profile");
  if (btnSaveProfile) {
    btnSaveProfile.addEventListener("click", async () => {
      const acc = store.db.account_snapshot;
      acc.progression_profile = acc.progression_profile || { dungeons: {} };
      acc.progression_profile.dungeons = acc.progression_profile.dungeons || {};
      document.querySelectorAll("[data-prof-field]").forEach(inp => {
        const key = inp.dataset.profField;
        const raw = inp.value.trim();
        acc.progression_profile[key] = inp.type === "number" ? (raw === "" ? null : (Number(raw) || 0)) : raw;
      });
      document.querySelectorAll("[data-dng-field]").forEach(inp => {
        acc.progression_profile.dungeons[inp.dataset.dngField] = inp.value.trim();
      });
      const anyDngSet = Object.values(acc.progression_profile.dungeons).some(v => Boolean(v));
      if (anyDngSet) {
        acc.stage20_configured = true;
        acc.stage20_dungeons = {
          dragon: /(?:^|[^\d])(?:2[0-9]|hard)/i.test(acc.progression_profile.dungeons.dragon || ""),
          spider: /(?:^|[^\d])(?:2[0-9]|hard)/i.test(acc.progression_profile.dungeons.spider || ""),
          fire_knight: /(?:^|[^\d])(?:2[0-9]|hard)/i.test(acc.progression_profile.dungeons.fire_knight || ""),
          ice_golem: /(?:^|[^\d])(?:2[0-9]|hard)/i.test(acc.progression_profile.dungeons.ice_golem || "")
        };
      }
      acc.arena_tier = $("#inp-arena-tier").value.trim() || acc.arena_tier;
      acc.progression_profile.account_notes = $("#txt-account-notes").value.trim();
      if (store.db.meta.is_seed_data || !store.db.meta.profile_name) {
        store.db.meta.profile_name = "My Raid F2P Account";
      }
      store.db.meta.is_seed_data = false;
      await store.save(store.db);
      render();
      showToast("Saved Account Progression & Context Profile!");
    });
  }

  // Sync Hub & 60s Check-In
  const btnSaveCheckin = $("#btn-save-checkin");
  if (btnSaveCheckin) {
    btnSaveCheckin.addEventListener("click", async () => {
      const acc = store.db.account_snapshot;
      document.querySelectorAll("[data-acc-field]").forEach(inp => {
        let val = Number(inp.value) || 0;
        if (inp.dataset.accField === "dt_gold_keys_today" || inp.dataset.accField === "dt_silver_keys_today") {
          val = Math.min(10, Math.max(0, val));
        }
        acc[inp.dataset.accField] = val;
      });
      acc.potions = acc.potions || {};
      acc.potions.void = acc.potions.void || { lesser: 0, greater: 0, superior: 0 };
      document.querySelectorAll("[data-void-pot]").forEach(inp => {
        acc.potions.void[inp.dataset.voidPot] = Math.max(0, Number(inp.value) || 0);
      });
      acc.snapshot_utc = new Date().toISOString();
      store.db.meta.is_seed_data = false;
      store.db.meta.profile_name = "My Raid F2P Account";
      store.db.meta.last_sync_source = "60s Manual Check-In";
      store.db.snapshot_history = store.db.snapshot_history || [];
      store.db.snapshot_history.push({
        snapshot_utc: acc.snapshot_utc,
        gems: acc.gems,
        silver_m: acc.silver_m,
        shards_sacred: acc.shards_sacred,
        shards_void: acc.shards_void,
        shards_ancient: acc.shards_ancient,
        sr_points:
          acc.shards_sacred * SUMMON_RUSH_POINTS.sacred +
          acc.shards_primal * SUMMON_RUSH_POINTS.primal +
          acc.shards_void * SUMMON_RUSH_POINTS.void +
          acc.shards_ancient * SUMMON_RUSH_POINTS.ancient +
          acc.shards_mystery * SUMMON_RUSH_POINTS.mystery
      });
      await store.save(store.db);
      render();
      showToast("Daily snapshot saved & Readiness Deltas updated!");
    });
  }

  const btnScan = $("#btn-scan-local");
  if (btnScan) {
    btnScan.addEventListener("click", async () => {
      const res = await store.detectLocalSyncSources();
      if (res.offline) {
        showToast("Launch via Start-RaidAdvisor.bat to scan local disk export folders.");
        return;
      }
      detectedSources = res.sources || [];
      render();
      showToast("Scanned local Raid Toolkit / RSL export paths.");
    });
  }

  const btnListFolder = $("#btn-list-folder");
  if (btnListFolder) {
    btnListFolder.addEventListener("click", async () => {
      const folder = $("#inp-rsl-folder").value.trim();
      store.db.settings.sync_paths = store.db.settings.sync_paths || {};
      store.db.settings.sync_paths.rsl_export_dir = folder;
      await store.save(store.db);
      const res = await store.listLocalFolder(folder);
      if (!res.ok) return showToast(res.error || "Could not read folder");
      folderFiles = res.files || [];
      render();
      showToast(`Found ${folderFiles.length} CSV/JSON files in folder`);
    });
  }

  document.querySelectorAll("[data-import-local-file]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const filePath = btn.dataset.importLocalFile;
      const res = await store.readLocalFile(filePath);
      if (!res.ok) return showToast(res.error || "Failed to read file");
      await ingestImportedContent(res.name, res.extension, res.content);
    });
  });

  const inpUpload = $("#inp-file-upload");
  if (inpUpload) {
    inpUpload.addEventListener("change", async () => {
      const file = inpUpload.files?.[0];
      if (!file) return;
      const text = await file.text();
      const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
      await ingestImportedContent(file.name, ext, text);
    });
  }

  const btnImportRosterPaste = $("#btn-import-roster-paste");
  if (btnImportRosterPaste) {
    btnImportRosterPaste.addEventListener("click", async () => {
      const text = $("#txt-paste-import").value.trim();
      if (!text) return showToast("Paste CSV or champion list first");
      await ingestImportedContent("pasted-roster.csv", ".csv", text);
    });
  }

  const btnImportJsonPaste = $("#btn-import-json-paste");
  if (btnImportJsonPaste) {
    btnImportJsonPaste.addEventListener("click", async () => {
      const text = $("#txt-paste-import").value.trim();
      if (!text) return showToast("Paste JSON dump first");
      await ingestImportedContent("pasted-dump.json", ".json", text);
    });
  }

  const btnExportDb = $("#btn-export-db");
  if (btnExportDb) {
    btnExportDb.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(store.db, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `raid-f2p-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Exported full JSON database backup");
    });
  }

  const btnResetSeed = $("#btn-reset-seed");
  if (btnResetSeed) {
    btnResetSeed.addEventListener("click", async () => {
      await store.resetToSeed();
      render();
      showToast("Reset to Dec 2026 seed dataset");
    });
  }

  // ---- Gear Optimizer Listeners ----
  const syncGearGlobalControls = () => {
    const areaEl = $("#gear-target-area");
    if (areaEl) gearOptState.targetArea = areaEl.value;
    const poolEl = $("#gear-pool-mode");
    if (poolEl) gearOptState.poolMode = poolEl.value;
    const rankEl = $("#gear-min-rank");
    if (rankEl) gearOptState.minRank = Number(rankEl.value) || 4;
    const lvlEl = $("#gear-min-level");
    if (lvlEl) gearOptState.minLevel = Number(lvlEl.value) || 0;
    const auraEl = $("#gear-aura-spd");
    if (auraEl) gearOptState.auraSpdPct = Number(auraEl.value) || 0;
    const keepEl = $("#gear-keep-bias");
    if (keepEl) gearOptState.keepEquippedBias = Number(keepEl.value) || 0;
    const p16El = $("#gear-project16");
    if (p16El) gearOptState.project16 = Boolean(p16El.checked);
    const a60El = $("#gear-assume60");
    if (a60El) gearOptState.assume60 = Boolean(a60El.checked);
  };
  const syncGearTeamRowsFromDom = () => {
    const rows = document.querySelectorAll("tr[data-gear-row]");
    if (rows.length === 0) return;
    gearOptState.teamRows = [...rows].map(tr => ({
      champKey: tr.querySelector(".gear-row-champ")?.value || "",
      goal: tr.querySelector(".gear-row-goal")?.value || "balanced",
      minSpd: tr.querySelector(".gear-row-minspd")?.value || "",
      maxSpd: tr.querySelector(".gear-row-maxspd")?.value || "",
      minAcc: tr.querySelector(".gear-row-minacc")?.value || "",
      minRes: tr.querySelector(".gear-row-minres")?.value || "",
      minCr: tr.querySelector(".gear-row-mincr")?.value || "",
      weight: tr.querySelector(".gear-row-weight")?.value || "1.0",
      forbidTuneUnsafe: Boolean(tr.querySelector(".gear-row-tunesafe")?.checked)
    }));
  };
  const syncGearSingleFromDom = () => {
    if (!$("#gear-s-champ")) return;
    gearOptState.single = {
      champKey: $("#gear-s-champ").value || "",
      goal: $("#gear-s-goal")?.value || "damage",
      requiredSetId: $("#gear-s-set")?.value || "",
      minSpd: $("#gear-s-minspd")?.value || "",
      maxSpd: $("#gear-s-maxspd")?.value || "",
      minAcc: $("#gear-s-minacc")?.value || "",
      minRes: $("#gear-s-minres")?.value || "",
      minCr: $("#gear-s-mincr")?.value || "",
      minHp: $("#gear-s-minhp")?.value || "",
      minDef: $("#gear-s-mindef")?.value || "",
      forbidTuneUnsafe: Boolean($("#gear-s-tunesafe")?.checked)
    };
  };

  document.querySelectorAll("[data-gear-mode]").forEach(btn => {
    btn.addEventListener("click", () => {
      syncGearGlobalControls();
      syncGearTeamRowsFromDom();
      syncGearSingleFromDom();
      gearOptState.mode = btn.dataset.gearMode;
      gearOptState.result = null;
      render();
    });
  });

  const gearAreaSel = $("#gear-target-area");
  if (gearAreaSel) {
    gearAreaSel.addEventListener("change", () => {
      syncGearGlobalControls();
      syncGearTeamRowsFromDom();
      syncGearSingleFromDom();
      render();
    });
  }

  document.querySelectorAll("[data-gear-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      syncGearGlobalControls();
      const presets = buildGearPresets(store.db, plan);
      const pr = presets.find(p => p.id === btn.dataset.gearPreset);
      if (!pr) return;
      gearOptState.targetArea = pr.targetArea || "";
      gearOptState.enemyDef = pr.enemyDef || 2400;
      gearOptState.teamRows = pr.members.map(m => ({
        champKey: m.champ.champ_id ? `id:${m.champ.champ_id}` : m.champ.name.trim().toLowerCase(),
        goal: m.goal || "balanced",
        minSpd: m.constraints?.minSpd ? String(m.constraints.minSpd) : "",
        maxSpd: m.constraints?.maxSpd ? String(m.constraints.maxSpd) : "",
        minAcc: m.constraints?.minAcc ? String(m.constraints.minAcc) : "",
        minRes: m.constraints?.minRes ? String(m.constraints.minRes) : "",
        minCr: m.constraints?.minCr ? String(m.constraints.minCr) : "",
        weight: String(m.weight || 1.0),
        forbidTuneUnsafe: Boolean(m.constraints?.forbidTuneUnsafe)
      }));
      gearOptState.result = null;
      render();
      showToast(`Loaded preset: ${pr.label}`);
    });
  });

  const btnAddGearRow = $("#btn-gear-add-row");
  if (btnAddGearRow) {
    btnAddGearRow.addEventListener("click", () => {
      syncGearGlobalControls();
      syncGearTeamRowsFromDom();
      const all = getAllGearPoolChamps();
      const used = new Set(gearOptState.teamRows.map(r => r.champKey));
      const next = all.find(c => !used.has(c._optKey)) || all[0];
      if (next && gearOptState.teamRows.length < 6) {
        gearOptState.teamRows.push({
          champKey: next._optKey, goal: "balanced", minSpd: "180", maxSpd: "", minAcc: "", minRes: "", minCr: "", weight: "1.0", forbidTuneUnsafe: false
        });
        render();
      }
    });
  }

  document.querySelectorAll("[data-gear-del-row]").forEach(btn => {
    btn.addEventListener("click", () => {
      syncGearGlobalControls();
      syncGearTeamRowsFromDom();
      const idx = Number(btn.dataset.gearDelRow);
      if (gearOptState.teamRows.length > 2) {
        gearOptState.teamRows.splice(idx, 1);
        render();
      }
    });
  });

  const btnRunGearTeam = $("#btn-run-gear-team");
  if (btnRunGearTeam) {
    btnRunGearTeam.addEventListener("click", () => {
      syncGearGlobalControls();
      syncGearTeamRowsFromDom();
      const all = getAllGearPoolChamps();
      const byKey = new Map(all.map(c => [c._optKey, c]));
      const specs = gearOptState.teamRows.map(r => ({
        champ: byKey.get(r.champKey),
        goal: r.goal,
        weight: Number(r.weight) || 1.0,
        constraints: {
          minSpd: r.minSpd ? Number(r.minSpd) : 0,
          maxSpd: r.maxSpd ? Number(r.maxSpd) : 0,
          minAcc: r.minAcc ? Number(r.minAcc) : 0,
          minRes: r.minRes ? Number(r.minRes) : 0,
          minCr: r.minCr ? Number(r.minCr) : 0,
          forbidTuneUnsafe: Boolean(r.forbidTuneUnsafe)
        }
      })).filter(s => s.champ);
      if (specs.length === 0) return showToast("Pick at least 1 champion first.");
      gearOptState.result = optimizeTeamJoint(store.db, specs, {
        targetArea: gearOptState.targetArea,
        poolMode: gearOptState.poolMode,
        minRank: gearOptState.minRank,
        minLevel: gearOptState.minLevel,
        project16: gearOptState.project16,
        assume60: gearOptState.assume60,
        auraSpdPct: gearOptState.auraSpdPct,
        enemyDef: gearOptState.enemyDef,
        keepEquippedBias: gearOptState.keepEquippedBias
      });
      render();
      const js = gearOptState.result?.jointSummary;
      if (js) showToast(`Whole-Team Joint Solve complete in ${gearOptState.result.elapsedMs}ms — ${js.allMetCount}/${js.totalChamps} floors met!`);
    });
  }

  const btnRunGearSingle = $("#btn-run-gear-single");
  if (btnRunGearSingle) {
    btnRunGearSingle.addEventListener("click", () => {
      syncGearGlobalControls();
      syncGearSingleFromDom();
      const all = getAllGearPoolChamps();
      const champ = all.find(c => c._optKey === gearOptState.single.champKey);
      if (!champ) return showToast("Select a champion first.");
      const s = gearOptState.single;
      gearOptState.result = optimizeSingleChampion(store.db, {
        champ,
        goal: s.goal,
        constraints: {
          minSpd: s.minSpd ? Number(s.minSpd) : 0,
          maxSpd: s.maxSpd ? Number(s.maxSpd) : 0,
          minAcc: s.minAcc ? Number(s.minAcc) : 0,
          minRes: s.minRes ? Number(s.minRes) : 0,
          minCr: s.minCr ? Number(s.minCr) : 0,
          minHp: s.minHp ? Number(s.minHp) : 0,
          minDef: s.minDef ? Number(s.minDef) : 0,
          requiredSetId: s.requiredSetId ? Number(s.requiredSetId) : 0,
          forbidTuneUnsafe: Boolean(s.forbidTuneUnsafe)
        }
      }, {
        targetArea: gearOptState.targetArea,
        poolMode: gearOptState.poolMode,
        minRank: gearOptState.minRank,
        minLevel: gearOptState.minLevel,
        project16: gearOptState.project16,
        assume60: gearOptState.assume60,
        auraSpdPct: gearOptState.auraSpdPct,
        enemyDef: gearOptState.enemyDef,
        keepEquippedBias: gearOptState.keepEquippedBias
      });
      render();
      showToast(`Found top ${gearOptState.result.builds.length} builds for ${champ.name} in ${gearOptState.result.elapsedMs}ms!`);
    });
  }

  // ---- Arena PvP Sub-Tab & Live Fitting Room Checkoff Listeners ----
  document.querySelectorAll("[data-arena-sub]").forEach(btn => {
    btn.addEventListener("click", () => {
      arenaSubTab = btn.dataset.arenaSub;
      render();
    });
  });

  const keepSlider = $("#gear-keep-bias");
  if (keepSlider) {
    keepSlider.addEventListener("input", () => {
      gearOptState.keepEquippedBias = Number(keepSlider.value) || 0;
      const lbl = $("#gear-keep-bias-val");
      if (lbl) lbl.textContent = `${gearOptState.keepEquippedBias}%`;
    });
  }

  document.querySelectorAll("[data-gear-checklist]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const [mode, idxStr] = String(btn.dataset.gearChecklist || "").split(":");
      const idx = Number(idxStr);
      const b = mode === "team" ? gearOptState.result?.teamBuilds?.[idx] : gearOptState.result?.builds?.[idx];
      if (!b || !b.champ?.champ_id) return showToast("Missing champion ID — click Sync Now first.");
      store.db.settings = store.db.settings || {};
      store.db.settings.active_gear_checklist = {
        heroId: Number(b.champ.champ_id),
        heroName: b.champ.name,
        targetArea: gearOptState.targetArea || "",
        pinnedUtc: new Date().toISOString(),
        pieces: (b.orderedPieces || []).map(p => ({
          id: p.id,
          slot: p.slot,
          slotLabel: p.slotLabel,
          setName: p.setName,
          rank: p.rank,
          rar: p.rar,
          lvl: p.lvl,
          primaryStat: Number(p.rawPrimary?.[0] || 0),
          primaryIsPct: Boolean(p.rawPrimary?.[2]),
          equippedOnOther: Boolean(p.hero > 0 && !p.alreadyOnChamp),
          primaryLabel: p.primaryLabel,
          locatorText: p.locatorText || p.ownerName
        }))
      };
      await store.save(store.db);
      autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || autoSyncState.lastMtimeUtc;
      render();
      showToast(`Pinned ${b.champ.name} to Live Fitting Room Checkoff! Open Pop-Out Rail → Gear tab to verify swaps live.`);
    });
  });

  const btnWatchToggle = $("#btn-gear-watch-toggle");
  if (btnWatchToggle) {
    btnWatchToggle.addEventListener("click", () => {
      gearWatchState.enabled = !gearWatchState.enabled;
      if (gearWatchState.timer) { clearInterval(gearWatchState.timer); gearWatchState.timer = null; }
      if (gearWatchState.enabled) {
        triggerLiveMcpSync("direct", false);
        gearWatchState.timer = setInterval(() => {
          if (!store.db?.settings?.active_gear_checklist) {
            gearWatchState.enabled = false;
            clearInterval(gearWatchState.timer);
            gearWatchState.timer = null;
            return;
          }
          triggerLiveMcpSync("direct", false);
        }, 3000);
        showToast("Live Read-Only Watch enabled (checks Raid every 3s as you equip in Fitting Room).");
      } else {
        showToast("Live Watch paused.");
      }
      render();
    });
  }

  const btnClClear = $("#btn-gear-checklist-clear");
  if (btnClClear) {
    btnClClear.addEventListener("click", async () => {
      if (gearWatchState.timer) { clearInterval(gearWatchState.timer); gearWatchState.timer = null; }
      gearWatchState.enabled = false;
      if (store.db.settings) delete store.db.settings.active_gear_checklist;
      await store.save(store.db);
      autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || autoSyncState.lastMtimeUtc;
      render();
      showToast("Cleared Live Fitting Room Checkoff.");
    });
  }

  const btnClPopout = $("#btn-gear-checklist-popout");
  if (btnClPopout) {
    btnClPopout.addEventListener("click", async () => {
      if (desktopState.desktop_app) {
        await store.openDesktopHud();
        return;
      }
      const left = Math.max(0, (window.screen?.availWidth || 1920) - 410);
      window.open(
        `${window.location.origin}/?hud=1`,
        "RaidF2PPopOutRail",
        `width=400,height=920,left=${left},top=20,menubar=no,toolbar=no,location=no,status=no`
      );
    });
  }

  const startSmartEquipPoll = () => {
    if (smartEquipState.pollTimer) clearInterval(smartEquipState.pollTimer);
    smartEquipState.pollTimer = setInterval(async () => {
      const r = await store.getSmartGearEquipStatus();
      if (r?.status) {
        smartEquipState.status = r.status;
        render({ background: true });
        if (!r.status.running) {
          clearInterval(smartEquipState.pollTimer);
          smartEquipState.pollTimer = null;
          triggerLiveMcpSync("direct", false);
        }
      }
    }, 850);
  };

  document.querySelectorAll("[data-smart-equip]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const [mode, idxStr] = String(btn.dataset.smartEquip || "").split(":");
      const idx = Number(idxStr);
      let heroId = 0, heroName = "", pieces = [];
      if (mode === "checklist") {
        const cl = store.db.settings?.active_gear_checklist;
        if (!cl) return showToast("No pinned build checklist.");
        heroId = Number(cl.heroId || 0);
        heroName = cl.heroName || "";
        pieces = (cl.pieces || []).map(p => ({
          Slot: p.slot,
          ArtifactId: p.id,
          SlotLabel: p.slotLabel,
          SetName: p.setName,
          Rank: Number(p.rank || 5),
          Rarity: Number(p.rar || 4),
          Level: Number(p.lvl || 0),
          PrimaryStat: Number(p.primaryStat || 0),
          PrimaryIsPct: Boolean(p.primaryIsPct),
          EquippedOnOther: Boolean(p.equippedOnOther)
        }));
      } else {
        const b = mode === "team" ? gearOptState.result?.teamBuilds?.[idx] : gearOptState.result?.builds?.[idx];
        if (!b || !b.champ?.champ_id) return showToast("Missing champion ID — click Sync Now first.");
        heroId = Number(b.champ.champ_id);
        heroName = b.champ.name;
        pieces = (b.orderedPieces || []).map(p => ({
          Slot: p.slot,
          ArtifactId: p.id,
          SlotLabel: p.slotLabel,
          SetName: p.setName,
          Rank: Number(p.rank || 5),
          Rarity: Number(p.rar || 4),
          Level: Number(p.lvl || 0),
          PrimaryStat: Number(p.rawPrimary?.[0] || 0),
          PrimaryIsPct: Boolean(p.rawPrimary?.[2]),
          EquippedOnOther: Boolean(p.hero > 0 && !p.alreadyOnChamp)
        }));
      }
      if (!heroId || pieces.length === 0) return showToast("Nothing to equip.");
      const res = await store.startSmartGearEquip({ HeroId: heroId, HeroName: heroName, Pieces: pieces });
      if (res?.status) smartEquipState.status = res.status;
      render();
      showToast(res?.message || (res?.ok ? "Smart Filter Equip started!" : "Could not start Smart Equip."));
      if (res?.ok) startSmartEquipPoll();
    });
  });

  const btnSmartAbort = $("#btn-smart-equip-abort");
  if (btnSmartAbort) {
    btnSmartAbort.addEventListener("click", async () => {
      const r = await store.abortSmartGearEquip();
      if (r?.status) smartEquipState.status = r.status;
      if (smartEquipState.pollTimer) { clearInterval(smartEquipState.pollTimer); smartEquipState.pollTimer = null; }
      render();
      showToast("Smart Gear Equip stopped immediately.");
    });
  }
}

async function ingestImportedContent(fileName, ext, text) {
  try {
    if (ext === ".yaml" || ext === ".yml") {
      const evs = parseEventsInput(text);
      store.db.calendar_events = evs;
      await store.save(store.db);
      render();
      showToast(`Imported ${evs.length} events from ${fileName}`);
      return;
    }

    if (ext === ".csv" || ext === ".txt") {
      const champs = parseRosterCsv(text);
      if (champs.length === 0) return showToast("No champions found in CSV.");
      mergeChampions(champs);
      store.db.meta.last_sync_source = `CSV Import (${fileName})`;
      await store.save(store.db);
      render();
      showToast(`Merged ${champs.length} champions from ${fileName}!`);
      return;
    }

    if (ext === ".json") {
      const raw = JSON.parse(text);
      // Full backup restore
      if (raw.schema_version && raw.account_snapshot && raw.calendar_events) {
        await store.save(raw);
        render();
        showToast(`Restored full database backup from ${fileName}`);
        return;
      }
      // raid-calendar.com or event schedule JSON
      if (Array.isArray(raw.events) || Array.isArray(raw.tournaments) || (Array.isArray(raw) && raw[0]?.start_utc)) {
        const evs = parseEventsInput(text);
        store.db.calendar_events = evs;
        await store.save(store.db);
        render();
        showToast(`Imported ${evs.length} calendar events from ${fileName}`);
        return;
      }
      // Local Account Dump JSON
      const { patch, importedChamps, summary } = parseAccountDumpJson(text);
      Object.assign(store.db.account_snapshot, patch);
      if (importedChamps.length > 0) mergeChampions(importedChamps);
      store.db.meta.is_seed_data = false;
      store.db.meta.last_sync_source = `Local JSON Sync (${fileName})`;
      await store.save(store.db);
      render();
      showToast(`Synced ${fileName}: ${summary.join(", ") || "updated"}`);
    }
  } catch (err) {
    showToast(`Import failed: ${err.message}`);
  }
}

function mergeChampions(incoming) {
  const map = new Map((store.db.roster_champions || []).map(c => [c.name.toLowerCase(), c]));
  for (const c of incoming) {
    const key = c.name.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      map.set(key, {
        ...existing,
        rank: Math.max(existing.rank || 0, c.rank || 0),
        level: Math.max(existing.level || 0, c.level || 0),
        masteries_done: existing.masteries_done || c.masteries_done,
        rarity: c.rarity || existing.rarity,
        affinity: c.affinity || existing.affinity
      });
    } else {
      map.set(key, c);
    }
  }
  store.db.roster_champions = [...map.values()];
}

function switchTab(tabId) {
  if (!tabId) return;
  activeTab = tabId;
  document.querySelectorAll(".nav-tab[data-tab]").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  render();
}

async function init() {
  document.querySelectorAll(".nav-tab[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  $("#playtime-slider").addEventListener("input", (e) => {
    $("#playtime-value").textContent = `${e.target.value}m`;
  });
  $("#playtime-slider").addEventListener("change", async (e) => {
    store.db.settings.available_minutes = Number(e.target.value);
    await store.save(store.db);
    render();
  });

  $("#btn-weekend-preset").addEventListener("click", async () => {
    store.db.settings.available_minutes = 20;
    await store.save(store.db);
    switchTab("dashboard");
    showToast("Weekend Triage Mode activated (20-minute budget)");
  });

  $("#btn-quick-checkin")?.addEventListener("click", () => switchTab("sync"));

  const btnSyncMcpTop = $("#btn-sync-mcp-now");
  if (btnSyncMcpTop) {
    btnSyncMcpTop.addEventListener("click", () => triggerLiveMcpSync("all", true));
  }

  const btnCopyAiTop = $("#btn-copy-ai-snapshot");
  if (btnCopyAiTop) {
    btnCopyAiTop.addEventListener("click", async () => {
      if (!store.db) return;
      const plan = buildDailyPlan(store.db, getEffectiveNow());
      const ok = await copyTextToClipboard(buildAiSnapshotMarkdown(plan));
      showToast(ok ? "Copied live AI Snapshot (with HH link) — ready to paste into any AI assistant!" : "Copy failed — open /api/ai-snapshot to copy manually.");
    });
  }

  const btnPopout = $("#btn-popout-hud");
  if (btnPopout) {
    btnPopout.addEventListener("click", async () => {
      if (desktopState.desktop_app) {
        await store.openDesktopHud();
        return;
      }
      const left = Math.max(0, (window.screen?.availWidth || 1920) - 410);
      window.open(
        `${window.location.origin}/?hud=1`,
        "RaidF2PPopOutRail",
        `width=400,height=920,left=${left},top=20,menubar=no,toolbar=no,location=no,status=no`
      );
    });
  }

  const btnPinTop = $("#btn-pin-top");
  if (btnPinTop) {
    btnPinTop.addEventListener("click", async () => {
      const next = !desktopState.main_topmost;
      const res = await store.setDesktopTopMost("main", next);
      if (res?.state) desktopState = res.state;
      else desktopState.main_topmost = next;
      render();
      showToast(next ? "Window pinned Always on Top" : "Always on Top turned off");
    });
  }

  const toggleAllTabsBtn = $("#btn-toggle-all-tabs");
  if (toggleAllTabsBtn) {
    toggleAllTabsBtn.addEventListener("click", () => {
      showAllTabs = !showAllTabs;
      render();
    });
  }

  const acctSwitchEl = $("#sel-account-switch");
  if (acctSwitchEl) {
    acctSwitchEl.addEventListener("change", async () => {
      const res = await store.switchAccount(acctSwitchEl.value);
      if (res?.ok) {
        savedAccounts = res.accounts || savedAccounts;
        historyData = await store.getHistory(historyRange);
        render();
        showToast(`Switched profile to ${store.db.meta?.profile_name || acctSwitchEl.value}`);
      }
    });
  }

  await store.load();
  // Never overwrite disk with stale seed rollover if we are still waiting on the first live sync
  if (!store.db?.meta?.is_seed_data && applyAutomaticRollovers(store.db, getEffectiveNow())) {
    await store.save(store.db);
  }
  autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || "";
  mcpStatus = { ...mcpStatus, ...(await store.getMcpStatus()) };
  desktopState = { ...desktopState, ...(await store.getDesktopState()) };
  const acctInfo = await store.getAccounts();
  if (acctInfo?.ok && Array.isArray(acctInfo.accounts)) savedAccounts = acctInfo.accounts;
  historyData = await store.getHistory(historyRange);
  render();

  // If running standalone and still showing seed template, immediately trigger a live sync check
  if (mcpStatus.direct_raid_configured && store.db?.meta?.is_seed_data) {
    triggerLiveMcpSync("direct", false);
  }
  // Quietly check GitHub Releases for a newer Windows build 4s after launch
  if (desktopState.desktop_app) {
    setTimeout(() => runDesktopUpdateCheck(false), 4000);
  }

  // Passive auto-poll every 10s for background live sync updates
  setInterval(updateTopClock, 1000);
  // Refresh live passive energy regen & automatic UTC daily/weekly rollovers every 30 seconds
  setInterval(async () => {
    if (!store.db) return;
    if (applyAutomaticRollovers(store.db, getEffectiveNow())) {
      await store.save(store.db);
      showToast("Automatic UTC rollover applied (keys & daily tasks refreshed)");
    }
    render({ background: true });
  }, 30000);

  // Background auto-sync watcher every 10 seconds
  runAutoSyncPoll(false);
  setInterval(() => runAutoSyncPoll(false), 10000);
}

async function runDesktopUpdateCheck(announce = false) {
  if (!desktopState.desktop_app || updateState.checking) return;
  updateState.checking = true;
  if (announce) render();
  try {
    const res = await store.checkDesktopUpdate();
    updateState = {
      ...updateState,
      ...res,
      checked: true,
      checking: false,
      dismissed: announce ? false : updateState.dismissed
    };
    if (res?.update_available) {
      showToast(`Update available: ${res.latest_version || `Build #${res.latest_build}`}! Click Install Update to upgrade.`);
    } else if (announce) {
      showToast(res?.error ? `Update check: ${res.error}` : `You're up to date (${res?.current_version || `Build #${res?.current_build || "?"}`}) ✓`);
    }
  } catch (err) {
    updateState.checking = false;
    updateState.checked = true;
    updateState.error = err?.message || "Check failed";
    if (announce) showToast(`Update check failed: ${updateState.error}`);
  }
  render({ background: !announce });
}

async function triggerLiveMcpSync(source = "direct", announce = true) {
  if (store.mode !== "local_server" || mcpStatus.syncing) return;
  mcpStatus.syncing = true;
  const topBtn = $("#btn-sync-mcp-now");
  if (topBtn) { topBtn.disabled = true; topBtn.textContent = "Syncing..."; }
  render({ background: !announce });
  if (announce) showToast("Reading live Raid game state...");
  try {
    const res = await store.syncLiveMcp(source);
    if (res.ok) {
      mcpStatus.lastLiveUtc = new Date().toISOString();
      autoSyncState.lastMtimeUtc = store.db?.meta?.last_updated_utc || autoSyncState.lastMtimeUtc;
      historyData = await store.getHistory(historyRange);
      if (announce) showToast(`${(res.summary || ["Synced!"]).join(", ")}`);
    } else if (announce) {
      showToast(`Sync note: ${(res.errors || [res.error]).filter(Boolean).join(" | ")}`);
    }
  } catch (err) {
    if (announce) showToast(`Live sync error: ${err.message}`);
  } finally {
    mcpStatus.syncing = false;
    if (topBtn) { topBtn.disabled = false; topBtn.textContent = "Sync Now"; }
    render({ background: !announce });
  }
}

async function runAutoSyncPoll(manualTrigger = false) {
  if (store.mode !== "local_server") return;
  try {
    const res = await store.pollAutoSync(autoSyncState.lastMtimeUtc);
    if (!res || !res.ok) return;
    const prevCount = autoSyncState.watchedCount;
    autoSyncState.watchedCount = res.watched_count || 0;
    if (res.changed && res.db) {
      store.db = res.db;
      autoSyncState.lastMtimeUtc = res.last_updated_utc || store.db?.meta?.last_updated_utc || "";
      mcpStatus.lastLiveUtc = new Date().toISOString();
      historyData = await store.getHistory(historyRange);
      render({ background: !manualTrigger });
      if (manualTrigger) showToast("Loaded fresh live push from Windows!");
    } else if (res.changed && res.file) {
      autoSyncState.lastMtimeUtc = res.file.modified_utc;
      autoSyncState.lastFileName = res.file.name;
      await ingestImportedContent(res.file.name, res.file.extension, res.file.content);
      showToast(`Auto-Synced fresh export: ${res.file.name}`);
    } else if (manualTrigger) {
      showToast(autoSyncState.watchedCount > 0 ? "Already up to date with latest live sync." : "No Raid Toolkit / RSL export folder detected yet.");
    } else if (prevCount !== autoSyncState.watchedCount) {
      render({ background: !manualTrigger });
    }
  } catch {}
}

init().catch(err => {
  $("#app-root").innerHTML = `<div class="alert fail"><div class="alert-title">Startup Error</div><div class="alert-body">${esc(err.message)}</div></div>`;
});
