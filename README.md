# Raid F2P Daily Decision Engine

An all-in-one standalone Windows desktop app and strategic advisor for **Raid: Shadow Legends** (Raid `12.00.0+` / Unity 6 / IL2CPP v39).

Install with a single 1-click Windows installer — **no third-party extractors, no Python, no `.NET` install, no terminal window, and no browser tabs required** — and get live read-only account syncing directly from `Raid.exe` alongside a deterministic F2P priority engine.

---

## Quick Start (Windows — 1-Click Installer)

1. Download **`RaidF2PDecisionEngine-Setup.exe`** from the latest GitHub Actions build or Releases page.
2. Run the installer (per-user install, no Admin prompt required) and launch from your Desktop or Start Menu.
3. Open **Raid: Shadow Legends** and load into the Bastion.

### Desktop Experience
- **Native Dark-Mode Windows App (WebView2):** Opens directly in its own desktop window with custom transparent shield icon, matching dark title bar, and remembered window size/monitor.
- **System Tray Icon:** Closing the window (`X`) minimizes quietly to the Windows System Tray while keeping live Raid sync running. Right-click the tray icon for **Open Dashboard**, **Open Sidekick HUD**, **Sync Now**, **Always on Top** toggles, **Start with Windows**, or **Quit**.
- **Independent Always-on-Top Toggles:** Pin the main window or the popped-out **Sidekick HUD** rail independently on any monitor.
- **100% Read-Only Live Sync:** Uses `OpenProcess(PROCESS_VM_READ)` only — zero DLL injection, zero game writes, and zero automation/macros. Syncs every 60 seconds (or via **Sync Now**):
  - **Core & Keys:** Account level/power, Energy, Silver, Gems, Multi-Battles, Classic/Tag/Live Arena tokens & medals, Demon Lord, Hydra, Chimera, Iron Twins, Doom Tower Gold/Silver, Cursed City, Grim Forest Distorted Energy, and Abyss Keys.
  - **Shards, Souls & Potions:** Mystery, Ancient, Void, Sacred, Primal shards, Remnant Fragments, Prism Crystals, Soulstones, Oils/Extracts, and all 5 Potion Keeps.
  - **Tavern, Books & Inbox:** Affinity XP Brews, XP Barrels, 2★–5★ Chickens, Feasts, Skill Tomes, and live Inbox Energy Refill expiration tracking.
  - **Roster & Progression:** Full champion scan (including vaults) with target-scoped kit tags, per-skill cooldown deltas, Minotaur 15 mastery queue, maxed 2★–5★ food pipeline, Bloodshield & Relic detection, Broadmaw/Relickeeper Champion Chase rare bank, live Quests, and Clan Boss / Hydra / Chimera damage tracking.
- Persists your local data safely in `%LOCALAPPDATA%\RaidF2PDecisionEngine\`.

---

## Core Modules

- **Command Center (`public/js/engine/rulesEngine.js`)** — Deterministic priority engine covering UTC decay timers, account mode / Hoard-Lock, event double-dip overlaps, expiring energy waterfall, time-budget knapsack, and active progression gates.
- **Resource Bank** — Unified target tracker reporting both **Min Floors Met** and **Comfort Goals Met**, live expiration alerts, and full potion/food/tome tracking.
- **Fusion Audit & Mercy Tracker** — Day-1 Go/No-Go audit against F2P floors, Broadmaw/Relickeeper repeatable Champ Chase bank, and mercy counters.
- **Roster & Priorities** — Universal Build-Next Advisor, 5-Gate Waterfall, UNM & DeadwoodJedi True-Speed Calculator, Hydra 6-Head & Chimera 4-Form Composers, What-If (X vs Y) Simulator, Live Book ROI, 18/12/FW Breadth Planner, Area Bonuses, and live Kit-Tag Audit Workbench.
- **Doom Tower & Blockers** — Rotation Secret Room roster eligibility matrix, Borgoth Hard F50 team recommender, and Gold Key burn-down tracker.
- **Playbook & Calculators** — Day 1–90 F2P roadmap, late-2026 event cadence guide, Stage 20 vs. Hard efficiency calculator, and Champion Training breakpoints.

---

## Project Layout

```text
raid-f2p-decision-engine/
├── public/                        # Desktop UI & deterministic JS rules engine
├── data/                          # Seed defaults & active_events.yaml (live data is gitignored)
├── tests/                         # Automated cold-start & QA regression suite
├── linux-server/                  # Optional local Python + SQLite mirror server
├── native/
│   ├── RaidF2PDecisionEngine.sln  # Standalone .NET 8 solution
│   ├── Il2CppToolkit/             # Vendored MIT IL2CPP v31–v39 metadata reader
│   ├── Raid.F2P.LiveSync/         # Read-only Unity 6 / Raid 12.x memory reader
│   ├── Raid.F2P.DecisionEngine/   # Windows WebView2 + System Tray desktop app
│   └── installer/                 # Inno Setup 6 per-user Windows installer script
└── .github/workflows/             # Automated Windows x64 installer CI builds
```

## Building From Source (.NET 8 SDK)

```bash
dotnet build native/Raid.F2P.DecisionEngine/Raid.F2P.DecisionEngine.csproj -c Release -f net8.0-windows
dotnet publish native/Raid.F2P.DecisionEngine/Raid.F2P.DecisionEngine.csproj -c Release -f net8.0-windows -r win-x64 -p:SelfContained=true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:PublishTrimmed=false
```

## Disclaimer & License

- This project is a **read-only** personal companion tool and performs **no** DLL injection, memory writing, packet modification, or gameplay automation. Using any external memory-reading companion tool with *Raid: Shadow Legends* is at your own discretion.
- Licensed under the [MIT License](LICENSE). See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for open-source attributions.
