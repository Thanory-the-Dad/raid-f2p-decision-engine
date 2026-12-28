Building a daily decision-engine program is one of the best ways to permanently solve *Raid* resource burnout, because it removes daily guesswork and turns your account into a rule-driven system. Below is a practical blueprint covering: (1) how to architect the program around *Raid*'s real data constraints, (2) a day-by-day and weekend-triage priority blueprint, (3) an immediate fix for your Doom Tower Hard Floor 50 Scarab King bottleneck, and (4) the exact rule for spending resources on progression outside of events.

### **1\. Blueprint for Your "Raid Daily Advisor" Program**

To recommend what you should do each day, your program needs three inputs—**Account State**, **Schedule/Calendar**, and **Available Playtime**—feeding a lightweight priority rules engine.

#### **Layer A: Data Ingestion (What You Can Automate vs. Hardcode)**

> * **Account Inventory & Roster (PC):** Plarium does not offer an official public API. On Windows PCs, community developers read local game state using **Raid Toolkit (raid-toolkit-sdk)**, which provides a local Web API and dumps account JSON files (champions, artifacts, resources) to AppData\\Local\\RaidToolkit\\Data\\accounts\\....  
  * *ToS Caution:* Plarium does not officially endorse any third-party tools. Passive, read-only local data tools (like Raid Toolkit or HellHades Extractor) have historically been tolerated, whereas anything that automates Arena, alters game speed, or injects clicks risks bans; Plarium also previously objected to tools directly reading hidden mercy counters from game memory. If you want **zero ToS risk**, make your app accept manual/CSV inputs (just your shard counts, silver, gems, and current progression blockers) rather than attaching to Raid.exe.  
> * **Deterministic Weekly Schedules (Hardcode in UTC):** You can code *Raid*'s fixed weekly timers with 100% accuracy using UTC reset (00:00 UTC, which is 6:00 PM CST):  
  * **Potion Keeps & Iron Twins Affinity:** Spirit (Mon/Thu), Force (Tue/Fri), Magic (Wed/Sat), **Void (Sunday only — Iron Twins Double Rewards & Void Keep)**, plus Arcane Keep daily.  
  * **Recurring Cadences:** 2x Shard weekends (\~every 2 weeks, 6-week cycle per shard type), biweekly CvC, and 30-day Doom Tower rotations.  
> * **Live Event & Fusion Calendars:** Plarium publishes no official future-event API. Instead, build a simple JSON importer that ingests community fusion calendars—sites like raid-calendar.com already support JSON export/import—or a small config file you update once every two weeks from HellHades or rsltools.fr.

#### **Layer B: The Program's Daily Decision Engine**

Instead of tracking every reward in the game, structure your program as a **state machine** that picks one operating mode each morning based on your inputs:  
INPUTS:

> * account\_bank: {sacreds, voids, ancients, mysteries, silver, gems, inbox\_energy}  
> * active\_events: \[{name, type, utc\_start, utc\_end, target\_points}\]  
> * blockers: {unm\_cb\_solved, stage20\_dungeons, dt\_hard\_floor, dt\_days\_left}  
> * day\_context: {utc\_day\_of\_week, playtime\_minutes}

MODE SELECTION:

> 1. IF playtime\_minutes \<= 25 (e.g., busy weekend): \-\> Output: WEEKEND\_TRIAGE\_CHECKLIST (Tier 1 only)  
> 2. ELSE IF fusion\_committed \== True AND overlapping\_event\_active: \-\> Output: FUSION\_EXECUTION\_PLAN (exact Stage 20 overlap runs)  
> 3. ELSE: \-\> Output: OFF\_SEASON\_BUILD\_PLAN (ranked natural-energy waterfall)

Your program can then calculate a **Readiness Delta** every morning (e.g., Sacreds: 4/7 \[-3\], Silver: 18M/25M \[-7M\], Gems: 900/1,500 \[-600\]) so you can tell at a glance whether you are in **Rebuild Mode** or **Fusion Ready**.

### **2\. Daily Priority Blueprint (Off-Season Days & Busy Weekends)**

Once you are skipping a fusion—like today, Saturday, December 26—you must still drain your active energy below the 130 cap so you do not forfeit 480 free passive regeneration energy per day. The key is spending **expiring daily energy** on things that never conflict with future fusions, while locking away your **hoardable reserves** (Inbox energy pots, gems, shards, silver, brews, and 5★/6★ rank-ups).

#### **Off-Season Natural Energy Waterfall (After Quests & Keys)**

When quests and zero-energy keys are done, tell your program to route leftover daily energy in this exact order:

| Priority | Where to Spend Daily Natural Energy | Why This Beats Alternatives on Dead Days |
| :---- | :---- | :---- |
| 1 | **Sunday Void Iron Twins (6 Free Keys)** | Double Soul Coin/Essence rewards only occur on Sundays UTC (skip the 150-gem key refill unless your gem bank is well above 2,000). |
| 2 | **Minotaur Stage 15 (Masteries \+ Passive XP)** | **Best default dead-day farm.** There are never Minotaur events or tournaments, so farming scrolls off-season wastes zero future event efficiency while earning \~1M silver and leveling champs toward 60\. |
| 3 | **Potion Keeps (Especially Sunday Void Keep)** | Only until you hold a fusion potion buffer (e.g., \~80–160 Lesser, \~100–144 Greater, \~12–24 Superior per affinity). |
| 4 | **Prep Food in Brutal 12-3 (Hold the Rank-Ups)** | Level 2★/3★ food for silver and Mystery Shards, and keep all 5 **Sparring Pit** slots filled with 4★ food—but **hold 4★→5★ and 5★→6★ upgrades and brews** for Champion Training or CvC. |
| 5 | **Spider 20 (Silver) or Dragon 20 / Sand Devil** | Only if you have no priority champs needing masteries and your silver bank is below 25M. |

*(Today's Specific Timing Note: Because it is Saturday evening before the 00:00 UTC Sunday reset, Void Keep and Double-Reward Void Iron Twins unlock right at reset. Also, even if you are skipping the Jaxios Zale fusion itself, a Champion Training Event and Gear Enhancement Event are live through December 28—so if you rank up or gear a single progression champion this weekend, you can still pick up early milestone freebies without spending extra reserves.)*

#### **The 15-Minute Weekend Triage Blueprint**

When weekends are packed, encode a **Weekend Mode** in your tool that drops low-value chores guilt-free so you protect your irreplaceable shard clocks:

> * **Tier 1 — Never Skip (\~10 min):**  
  1. **Demon Lord Clan Boss (UNM \+ NM):** Highest shard and book return per minute in the game.  
  2. **The 7 Basic Daily Quests (\~3 min):** Protects your 30-day Monthly Quest clock for the guaranteed **Sacred \+ Void Shard**. Fast sequence: buy 3 Mystery Shards from Market \-\> summon 3 \-\> run 5 Classic Arena fights (losses still count!) \-\> burn 50 energy on Easy Campaign Boss 3x (or 7 runs) \-\> click 4 cheap \+0 artifact upgrade attempts \-\> feed 3 commons in the Tavern.  
  3. **Collect Gem Mine, Free Shop Pack & Click Sparring Pit**.  
  4. **Sunday Only:** 6 free Void Iron Twins keys.  
> * **Tier 2 — Quick Background Auto (\~5–10 min passive):** 5\. Drain energy below 130 via Super Raids (Minotaur 15 or Stage 20 Dungeon) so overnight regen stays active. 6\. Run **Doom Tower Background Auto-Climb** (on Normal if stuck on Hard!) and burn 10 Silver Keys on auto.  
> * **Tier 3 — Skip Guilt-Free on Busy Weekends:** Live Arena, Tag Team Arena grind, manual Cursed City stages, and blocked Advanced Quests.

#### **Handling Advanced Quests Beyond Your Account**

Missing one Advanced Quest only costs that day's 130-energy completion bonus—it **never** breaks your Daily/Monthly Sacred Shard streak. Still, three quick tricks clear most of the notorious blockers:

> * **Hydra / Chimera Quest:** Save 1 Hydra key and 1 Chimera key until the end of the week specifically in case the "hard" Advanced Quest slot rolls them.  
> * **Live Arena Quest:** The requirement is to *finish* (not win) a match, and **Live Arena Friendly Battles** (challenging a friend or alt account) satisfy participation quests in seconds.  
> * **Cursed City Quest:** You can re-clear any easy Normal stage you have already beaten.  
> * **Truly Impossible Quest:** Collect the individual rewards from the other Advanced Quests (5 Gems, 50 Energy, etc.) and walk away—never spend gems forcing a 130-energy refill.

### **3\. Immediate Fix: Doom Tower Hard Floor 50 Scarab King (Borgoth)**

First, stop the immediate daily resource leak: **Doom Tower Normal and Hard share the same 10 daily Gold Keys and 10 daily Silver Keys**. Whenever you hit a wall on Hard Floor 50, **never let those 10 Gold Keys expire**—switch immediately to **Doom Tower Normal** with Background Auto-Climb. Clearing Normal yields **2–3 Void Shards per rotation** (Floors 70, 90, and 120), plus chickens, gems, and energy, while your 10 daily Silver Keys should farm your highest cleared Hard boss for Forge materials.  
Second, before building a new champion for Hard Floor 50 Scarab King, leverage **Permanent Free Gear Removal** to test a zero-cost clear with your existing level 60s:

> * **Core Mechanics:** Borgoth takes 90% reduced damage until you destroy his MAX HP, counterattacks with Provoke whenever hit by a champion without a \[Shield\] buff, and steals buffs from unshielded targets.  
> * **Zero-Build Solo / Cheese Options to Test First:**  
  * Equip a poisoner or tanky level-60 champion (such as **Mithrala** on A1-only, **Orn**, **Toragi**, or **Vergis**) in **Regeneration \+ Immortal** (or **Destroy \+ Immortal**) plus a **Bloodshield Ring** (from CvC) with \~250–300 Resistance. Putting a Resistance aura lead like Rector Drath in front lowers the gear requirement further.  
  * If you own a **Golden Elixir** relic, placing it on a single strong-affinity tanky champion can solo Scarab with minimal gear requirements.

### **4\. The Golden Rule: When to Spend Resources on Progression Outside of Events**

This is the exact logic to hardcode into your program's **Progression Override Gate**. You only break the "wait for events" hoarding rule to spend food, brews, silver, or books on a progression champion if **all three gates pass**:

> 1. **Gate 1 — Free Gear Swap Failed:** You already tested Permanent Free Gear Removal on existing 60s and confirmed a new champion build is genuinely required.  
> 2. **Gate 2 — Recurring Income Payback (\\text{Unlocked Yield} \> \\text{Forgone Event Value}):** Building the champion must immediately unlock a **recurring, time-gated reward stream** rather than a one-time milestone or minor speed-up.  
   * **Approve Override:** Unlocking daily UNM/NM Demon Lord top chests, unlocking Stage 20 Normal dungeons before a fusion, or breaking a Doom Tower Hard boss wall *when enough days remain in the 30-day rotation* to claim the major boss rewards behind it (Floors 51–120 hold **2 Sacred Shards**, Void Shards, and Legendary Tomes). In the current Frost Spider rotation (where Borgoth sits at Floors 30, 50, and 100 and the rotation runs roughly December 6 to January 5), roughly 9–10 days (\~90–100 Gold Keys) remain—enough to reach Hard 120 *only* if your roster can handle Floors 51–120 after Borgoth. If you would immediately stall again at Floor 60 (Nether Spider) or only have 3–4 days left, **deny the override**, spend your Gold Keys clearing Doom Tower Normal this cycle, and wait for the next Champion Training/CvC to build your counter.  
   * **Deny Override (Always Wait for Events):** Arena upgrades, Faction Wars polish, trimming 30 seconds off a dungeon run, or \+16 gear rolls that do not unlock a ticking reward timer.  
> 3. **Gate 3 — Zero-Conflict Execution:** Even when an override is approved, avoid spending Gems, Inbox refills, or Brews recklessly. Rank the champion up during an active Champion Training / CvC window (like the current Dec 24–28 Champion Training Event), then put them straight into **Minotaur Stage 15** using your expiring daily natural energy so they earn full masteries and climb from Level 1 to 60 simultaneously without touching your fusion reserves.

Would you like me to do a more in-depth research instead and propose a research plan?