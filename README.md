# Raid F2P Daily Decision Engine

An all-in-one personal strategic advisor and live resource dashboard for **Raid: Shadow Legends** (Raid `12.00.0+` / Unity 6 / IL2CPP v39).

Double-click a single Windows `.exe` — **no Gestal, no RSLTools, no HellHades extractor, no Python, and no `.NET` install required** — and get live read-only account syncing directly from `Raid.exe` alongside a 6-stage deterministic F2P priority engine.

---

## Quick Start (Windows — Standalone `.exe`)

1. Download **`RaidF2P-DecisionEngine-win-x64.zip`** from the latest GitHub Actions build or Releases page and extract it anywhere.
2. Open **Raid: Shadow Legends** and load into the Bastion.
3. Double-click **`RaidF2PDecisionEngine.exe`**.
4. Your default browser automatically opens **`http://127.0.0.1:8765/`** (and compact HUD mode is available at **`http://127.0.0.1:8765/?hud=1`**).

### What Happens Automatically
- Uses a **100% read-only external memory reader** (`OpenProcess(PROCESS_VM_READ)` — **zero DLL injection**, zero game writes, zero automation/macros).
- Dynamically inspects `GameAssembly.dll` PE exports and `global-metadata.dat` (Unity 6 / IL2CPP v31–v39) at startup so it stays resilient across minor patches.
- Syncs every **60 seconds** (or instantly via the **Sync Now** button) directly from live Raid memory:
  - **Core & Keys:** Account level/power, Energy, Silver, Gems, Multi-Battles, Classic/Tag/Live Arena tokens & medals, Demon Lord, Hydra, Chimera, Iron Twins, Doom Tower Gold/Silver, Cursed City, Grim Forest Distorted Energy, and Abyss Keys.
  - **Shards & Potions:** Mystery, Ancient, Void, Sacred, Primal shards, ready Fragment summons, and all 5 Potion Keeps (Magic, Force, Spirit, Void, Arcane — Lesser/Greater/Superior).
  - **Black Market (Tavern & Books):** Affinity XP Brews (Magic/Force/Spirit/Void), XP Barrels, 2★–5★ Chickens, Feasts, and Rare/Epic/Legendary/Mythical Skill Tomes.
  - **Live Inbox & Expiration Watch:** Total inbox items, stored Energy Refills, and upcoming expiring items sorted by hours remaining.
  - **Roster & Progression:** Full champion scan (including vaults), 6★ Minotaur mastery queue, invested books, maxed 2★/3★/4★/5★ food pipeline, Bloodshield accessory count, Broadmaw & Relickeeper Champion Chase repeatable fusion rare scan, live periodic/advanced quests, and Doom Tower stage & Secret Room status.
- Persists your local state and resource history safely in `%LOCALAPPDATA%\RaidF2PDecisionEngine\`.

---

## Optional: 24/7 Linux Server & Dual-Screen Mirroring

Want your dashboard up 24/7 on a second monitor, tablet, or phone (e.g., on a Linux Mint host)?

1. Run the lightweight Python + SQLite server on Linux (`linux-server/server.py`, or install as a `systemd --user` service via `linux-server/install-mint.sh` — see [LINUX-MINT-MIGRATION.md](LINUX-MINT-MIGRATION.md)).
2. Mirror live snapshots from your Windows standalone `.exe` directly to your Linux server:
   ```powershell
   .\RaidF2PDecisionEngine.exe --linux-push http://<LINUX-IP>:8765/api/sync/push --token <YOUR-TOKEN>
   ```
   Or save `%LOCALAPPDATA%\RaidF2PDecisionEngine\sync_config.json` once so double-clicking `RaidF2PDecisionEngine.exe` mirrors automatically every time:
   ```json
   {
     "linux_push_url": "http://<LINUX-IP>:8765/api/sync/push",
     "linux_push_token": "<YOUR-TOKEN>"
   }
   ```
   *(A headless CLI-only pusher, `Raid.F2P.LiveSync.exe`, is also built alongside the standalone app if you only want background pushing to Linux without a local Windows UI.)*

---

## Core Modules

- **Command Center (`public/js/engine/rulesEngine.js`)** — Six-stage deterministic priority engine:
  1. Irreversible Time-Decay Guard (UTC daily reset, Demon Lord, Sunday Void Iron Twins, Hydra/Chimera, 275 Adv Quest trap)
  2. Account Mode & Hoard-Lock Gate (Off-Season Build / Rebuild Hoard-Lock / Fusion Execution / Weekend Triage)
  3. Event Overlap (Double-Dip) Scheduler
  4. Surplus Expiring Energy Waterfall (Sunday Void IT → Minotaur 15 Queue → Potion Buffers → Brutal 12-3 Food → Spider 20)
  5. Time-Budget Knapsack (`Gem-Eq / min`)
  6. Five-Gate Progression Override Evaluator
- **Unified Resource Bank & Target Inventory** — Every resource, shard, potion, food pipeline count, brew, chicken, tome, and inbox refill in one filterable view with live goal status and expiration alerts.
- **Fusion Readiness Audit, Champ Chase Fusion Prep & Mercy Tracker** — Day-1 Go/No-Go audit against F2P floors, live Broadmaw (350 pts) / Relickeeper (250 pts) vault rare tracker, and 7-counter shard mercy tracker.
- **Progression Override & Doom Tower Helper** — Live Borgoth Hard F50 team recommender, Secret Room eligibility matrix, and Gold Key burn-down tracker.
- **AI Handoff Snapshot (`/api/ai-snapshot`)** — One-click Markdown snapshot ready to paste into external strategy chats.

---

## Project Layout

```text
raid-f2p-decision-engine/
├── public/                        # Web UI & deterministic JS rules engine (single source of truth)
├── data/                          # Seed defaults & active_events.yaml (live db.json is gitignored)
├── linux-server/                  # Optional 24/7 Linux Python + SQLite server & systemd installer
├── native/
│   ├── RaidF2PDecisionEngine.sln  # Standalone .NET 8 solution (zero external SDK dependency)
│   ├── Il2CppToolkit/             # Vendored MIT IL2CPP v31–v39 metadata reader
│   ├── Raid.F2P.LiveSync/         # Read-only Unity 6 / Raid 12.x memory reader & CLI pusher
│   └── Raid.F2P.DecisionEngine/   # All-in-one Windows .exe (embeds public/ + local server + LiveSync)
├── docs/                          # Design documents & resource management playbooks
└── .github/workflows/             # Automated Windows x64 single-file .exe CI builds
```

## Building From Source (.NET 8 SDK)

```bash
dotnet build native/RaidF2PDecisionEngine.sln -c Release
dotnet publish native/Raid.F2P.DecisionEngine/Raid.F2P.DecisionEngine.csproj -c Release -r win-x64 -p:SelfContained=true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:PublishTrimmed=false
```

## Disclaimer & License

- This project is a **read-only** personal companion tool and performs **no** DLL injection, memory writing, packet modification, or gameplay automation. Using any external memory-reading companion tool with *Raid: Shadow Legends* is at your own discretion.
- Licensed under the [MIT License](LICENSE). See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for open-source attributions.
