# Antigravity Handoff Context — Raid F2P Daily Decision Engine

> **Instructions for Future Sessions:** Read this file first to pick up seamlessly. All design docs, web UI, Linux Mint server code, and the standalone `.NET 8` Windows `.exe` project live inside this repository (`raid-f2p-decision-engine`), cleanly separated from the `raid-toolkit-sdk` fork.

---

## 0. Current Architecture Update (Dec 28, 2026 — Standalone `.exe` + Direct Raid 12.x Live Sync)

- **Standalone All-in-One Windows App (`native/Raid.F2P.DecisionEngine/`):**
  - Compiles to a single self-contained **`RaidF2PDecisionEngine.exe`** (~31 MB) via `.github/workflows/build-windows.yml`.
  - Embeds `public/**/*`, `data/seed_db.json`, and `data/active_events.yaml` directly from the repo root (single source of truth), runs a local HTTP server on `http://127.0.0.1:8765/`, auto-opens the browser, and stores local state in `%LOCALAPPDATA%\RaidF2PDecisionEngine\`.
  - **Built-in Read-Only Raid `12.00.0+` (Unity 6 / IL2CPP v39) Live Memory Sync (`native/Raid.F2P.LiveSync/`):**
    - Uses `OpenProcess(PROCESS_VM_READ | PROCESS_QUERY_INFORMATION)` ONLY — zero DLL injection, zero Gestal/RSLTools/HellHades dependency!
    - Extracts Account/Power/Resources, all 12 Key types, Shards, Potions (all 5 keeps), Affinity Brews + XP Barrels, Chickens + Feasts, Skill Tomes, Live Inbox & Expiration Watch, Full Champion Roster + Masteries + Books + Maxed Food Pipeline, Bloodshield accessories, Broadmaw/Relickeeper Champ Chase Fusion Rares, Live Quests, and Doom Tower stage/Secret Rooms.
    - Supports optional `--linux-push <url> --token <token>` (or `sync_config.json`) to mirror live updates straight to the 24/7 Linux Mint server (`http://192.168.0.12:8765/api/sync/push`).
- **Clean Repo Split:**
  - `raid-f2p-decision-engine` (this repo): Standalone Decision Engine + lightweight MIT `Il2CppToolkit.Metadata` (v31–v39) + `Raid.F2P.LiveSync` + `RaidF2PDecisionEngine.exe` + Linux Mint server.
  - `raid-toolkit-sdk` (separate fork): Pure community-ready Raid 12+ / Unity 6 / `.NET 8` Raid Toolkit SDK fork.

---

## 1. Original Project Goal & Earlier History (Historical Context)

Justin is building a personal **Raid: Shadow Legends F2P Daily Decision Engine** (starting with the strategic decision & temporal layer that HellHades Optimizer and Gestal GG do not provide, with maximum automation and zero Alt+Tabbing on a single monitor).

### Source Design Documents (Google Docs + Local Mirrors in `docs/source-docs/`)
1. **[Raid F2P Decision Engine Design](https://docs.google.com/document/d/1nBYB1eBo15wK8tiFB7U-it86gjiGXPdSrcKWwAfSod8/edit?usp=drivesdk)** (`docs/source-docs/doc1_decision_engine.md`)
2. **[Raid F2P Resource Management](https://docs.google.com/document/d/1jEkZmync6JL_bSaCJq2lmU9MuNR20RVqTR-M_CzvV3E/edit?usp=drivesdk)** (`docs/source-docs/doc2_resource_mgmt.md`)
3. **[With that in mind I want to create a program that ...](https://docs.google.com/document/d/1IXG2pmlgXb4upjYIe3PD5R4UeMxWFoPm0c1GNKXKE9U/edit?usp=drivesdk)** (`docs/source-docs/doc3_program_prompt.md`)

### Agreed System Architecture (Decoupled Linux Host + Lightweight Windows Client)
- **Why no custom `Raid.exe` memory reader / Raid Toolkit fork:** We deliberately stay strictly **Tier 0** (no `ReadProcessMemory`, no IL2CPP reverse-engineering, no maintaining a stale Raid Toolkit fork across patches).
- **Live Data Ingestion via Official Read-Only MCP Bridges (Zero 60-Second Manual Check-In!):**
  - **RSLTools Desktop HTTP MCP** (`http://127.0.0.1:4621/mcp`, Bearer auth, 26 read-only tools) runs on the Windows gaming laptop and provides live:
    - `count_resources`: `energy`, `silver`, `gems`, `doom_tower_gold_keys`, `doom_tower_silver_keys`, `alliance_boss_key`, `alliance_hydra_keys`, `alliance_chimera_keys`, `tokens`, `arena_3x3_tokens`, `auto_battle_tickets`, `magisteel`, `corehammer`, `mythical_dust`, `alliance_coin`.
    - `summarize_quests`: Live Daily/Weekly/Monthly quest counts, `remainingQuests`, `readyToClaimQuests`, and playtime rewards.
    - `summarize_clan_progress`: Live Demon Lord CB, Hydra, and Chimera attempts left, refresh timers, best damage per difficulty.
    - `list_game_events`: Live active & upcoming in-game events with exact `startsAtEpochMs` / `endsAtEpochMs` / `endsInHours` (eliminates manual `active_events.yaml` maintenance!).
    - Also available for future features: `optimize_champion`, `preview_sell_filter`, `summarize_battles`, `rank_battle_heroes`, `find_champions_by_effect`.
  - **Gestal Headless MCP** (`Gestal.Engine.Host.exe --mcp`, stdio JSON-RPC 2.0, 7 read-only tools — runs headlessly in <1s WITHOUT opening the heavy Gestal Electron GUI):
    - `get_account`: Account name, level, `energyCap`, resources, Great Hall levels.
    - `get_mercy`: Owned Shards (`Ancient`, `Void`, `Sacred`, `Primal`, `Remnant`) + all summon & relic mercy counters.
    - `list_champions` (up to 200/page): Full Lvl 50–60 roster with stats, masteries (`full`/`none`), skill books, faction, role.
    - `list_gear`: Full gear inventory (used to detect **Bloodshield** pieces).
    - `list_relics`: Owned relics & gemstones (used to auto-detect **Golden Elixir** and **Lifedrain**).
- **Windows Laptop ↔ Linux Mint Split:**
  - **Linux Mint Box** hosts `linux-server/server.py` (Python 3 stdlib, port `8765`, systemd service `raid-f2p-engine`) 24/7 for laptop, phone, and tablet access.
  - **Windows Laptop** runs Raid + lightweight **RSLTools Desktop** + `Start-Linux-PushAgent.bat` (`scripts/push-to-linux.ps1`, pushes RSLTools MCP every 60s + Gestal Headless MCP every 15 min to `POST /api/sync/push` on Linux Mint) + `Start-Overlay-Linux.bat` (Always-On-Top `Alt+R` frameless 400px Sidekick HUD pointing at `http://<MINT_IP>:8765/?hud=1`).

---

## 2. User Account State & Key Domain Rules Established

- **Real Live Account (synced in `data/db.json`):** **`ThanoryTheDad` — Account Level 58 (`128` Energy Cap)**
  - Remember Module 2 rule: below Level 60 (`130` cap), warn against spending 40-gem refills until Level 60.
  - Live snapshot as of Dec 27, 2026: `~53 / 128 E`, `3.22M Silver`, `1,357 Gems`, `0 Sacred (1/12 mercy)`, `1 Void (37/200)`, `8 Ancient (7/200)`, `2 Primal (8/200)`, `26` Lvl 50–60 champions (`4` Level 60s in Minotaur 15 queue: `Valeria`, `Demytha`, `Admiral Blacktusk`, `Deephook Nagis`).
- **Doom Tower Rules Verified with Justin:**
  - **Normal Doom Tower is `120/120` complete** (except side / Secret Rooms). Do NOT advise dumping Gold Keys into DT Normal!
  - **Gold Keys & Silver Keys strictly stay at a maximum of `10/day` with NO rollover** — unused keys vanish permanently at `00:00 UTC`. Never display future daily refills as if keys stack above 10!
  - **Secret Rooms (Normal 1–12 & Hard 1–12)** cost **0 Gold Keys** and earn Champion Fragments (`3/room`, `36/cycle`) for the Free Champion Chase Portal Bank. Rotation 1 (Frost Spider) conditions are coded in `public/js/engine/constants.js`.
  - **Active Blocker: Doom Tower Hard Floor 50 (Borgoth the Scarab King, Rotation 1 Frost Spider, ends `2027-01-05T00:00:00Z`).**
    - Gestal Headless MCP auto-detected real Tier-0 assets on `ThanoryTheDad`: **`Golden Elixir` OWNED**, **`Lifedrain` (`Thunderbolt Spear` on `Thor Faehammer`)**, and **`1` Bloodshield piece**!

---

## 3. Codebase Map (Everything Already Built & Verified)

| Path | Purpose |
| :--- | :--- |
| `public/index.html` | 7-tab SPA shell + topbar (`Sync Live MCP`, `Sidekick HUD`, `Pop Out Rail`, `20m Weekend`, Playtime slider) |
| `public/css/styles.css` | Dark obsidian theme + `.hud-mode` 400px companion rail styles |
| `public/js/app.js` | Full 7-view UI (`Command Center`, `Fusion Audit & Mercy`, `Doom Tower & Blockers`, `UTC Clocks & Events`, `Roster & Minotaur Queue`, `Playbook & Calculators`, `Profile, Sync & Check-In`) + 4-tab Sidekick HUD (`Queue`, `Keys`, `SR`, `Sync`) + 60s MCP auto-refresh + 30s passive regen/rollover tick |
| `public/js/store.js` | Dual-mode persistence (`/api/state` + `localStorage` fallback + `/api/sync/mcp` + `/api/sync/auto-poll`) |
| `public/js/engine/constants.js` | F2P gem-equivalents, Summon Rush/Champ Chase EV, Mercy table, Dungeon PPE stages, Training breakpoints, Advanced Quest playbook, Rotation 1 Secret Rooms (Normal & Hard 1–12), Gem hierarchy |
| `public/js/engine/utcSchedule.js` | 100% deterministic UTC timers (Daily 00:00, Demon Lord 10:00, Live Arena 4h windows, Soul Merchant 6h, Sunday Void Keep/2x IT, Clan Shop Tue 08:00, Hydra, Chimera, Bi-weekly CvC, 2x Summon 6-week cycle) |
| `public/js/engine/rulesEngine.js` | Six-Stage Deterministic Priority Rules Engine, passive `20 E/hr` auto-regen, automatic daily/weekly UTC rollovers, Five-Gate Progression Override Evaluator, Gold Key 10/day non-rollover math, `nextBestAction` HUD selector |
| `public/js/engine/importers.js` | CSV/JSON/YAML parsers (HellHades Tier-List CSV, Raid Toolkit JSON, RSL Helper/RSLTools CSV/JSON, `active_events.yaml`, `raid-calendar.com` JSON) |
| `linux-server/server.py` | **Zero-dependency Python 3 stdlib Linux server** (`0.0.0.0:8765`, `/api/state`, `/api/sync/push` w/ Bearer auth, atomic backups) |
| `linux-server/install-mint.sh` | One-command Linux Mint systemd service installer (`raid-f2p-engine.service`) |
| `scripts/server.ps1` | Windows local dev server (PowerShell/.NET `HttpListener`) |
| `scripts/mcp-sync.ps1` | Live MCP client for RSLTools HTTP MCP + Gestal Headless Stdio MCP |
| `scripts/push-to-linux.ps1` | Windows → Linux Mint 60s live push agent (`Start-Linux-PushAgent.bat`) |
| `scripts/overlay.ps1` | Native Windows Always-On-Top `Alt+R` frameless overlay (`Start-Overlay-AltR.bat` / `Start-Overlay-Linux.bat`) |
| `data/db.json` | Current live persisted database for `ThanoryTheDad` (keep when copying to Linux Mint!) |
| `data/mcp_secrets.local.json` | **WINDOWS-ONLY local secrets** (RSLTools token, Gestal exe path, Linux server URL & push token — do NOT commit or share!) |
| `LINUX-MINT-MIGRATION.md` | Quick migration runbook |

---

## 4. Immediate Next Steps on Linux Mint

1. Run `bash linux-server/install-mint.sh` on Linux Mint and confirm `http://<MINT_IP>:8765/api/health` responds with `host_os: "linux"`.
2. Add `"linux_server_url"` and `"linux_sync_token"` to `data/mcp_secrets.local.json` on the Windows laptop, then start `Start-Linux-PushAgent.bat` and `Start-Overlay-Linux.bat`.
3. Verify live updates pushed from Windows appear immediately on Linux Mint (`http://<MINT_IP>:8765/?hud=1`) and on phone/tablet.
4. Optional next enhancements Justin expressed interest in:
   - Migrate `data/db.json` storage to SQLite (`sqlite3` in Python stdlib) for richer historical trend charts (Gems/Silver/Shards over time).
   - Add live **Borgoth Hard Floor 50 team recommender** using `ThanoryTheDad`'s real synced roster + `Golden Elixir` + `Lifedrain` + `Bloodshield` (can even call RSLTools `optimize_champion` via the Windows push bridge!).
   - Add live **Secret Room team-eligibility badges** computed directly from synced champion factions/rarities/affinities.
