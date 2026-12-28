# Read-only Sync Bridge for Gestal (Local Files + Headless MCP) and Optional RSLTools HTTP MCP
# Runs cleanly 100% on Gestal alone — RSLTools is completely optional (only used if open for live Quests/Events).

function Get-McpSecrets {
    param([string]$DataDir)
    $secPath = Join-Path $DataDir "mcp_secrets.local.json"
    if (Test-Path $secPath) {
        return Get-Content -Path $secPath -Raw -Encoding UTF8 | ConvertFrom-Json
    }
    return $null
}

function Parse-McpSseJson {
    param([string]$RawText)
    if (-not $RawText) { return $null }
    $lines = $RawText -split "`r?`n"
    foreach ($line in $lines) {
        if ($line.StartsWith("data:")) {
            $jsonPart = $line.Substring(5).Trim()
            if ($jsonPart) { return ($jsonPart | ConvertFrom-Json) }
        }
    }
    try { return ($RawText | ConvertFrom-Json) } catch { return $null }
}

function Extract-McpToolPayload {
    param($RpcObj)
    if (-not $RpcObj -or -not $RpcObj.result -or -not $RpcObj.result.content) { return $null }
    $txt = $RpcObj.result.content[0].text
    if (-not $txt) { return $null }
    try { return ($txt | ConvertFrom-Json) } catch { return $txt }
}

function Sync-FromRslToolsMcp {
    param($Secrets)
    if (-not $Secrets -or -not $Secrets.rsltools_url -or -not $Secrets.rsltools_token) {
        return @{ ok = $false; optional = $true; error = "RSLTools not configured" }
    }

    $uri = $Secrets.rsltools_url
    $headers = @{
        "Authorization" = "Bearer $($Secrets.rsltools_token)"
        "Content-Type"  = "application/json"
        "Accept"        = "application/json, text/event-stream"
    }

    try {
        $initBody = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"raid-f2p-engine","version":"1.0"}}}'
        $initResp = Invoke-WebRequest -Uri $uri -Method Post -Headers $headers -Body $initBody -UseBasicParsing -TimeoutSec 2
        $sid = $initResp.Headers["Mcp-Session-Id"]
        if ($sid) { $headers["Mcp-Session-Id"] = $sid }
    } catch {
        return @{ ok = $false; optional = $true; error = "RSLTools closed (skipped)" }
    }

    $callId = 2
    $callTool = {
        param([string]$ToolName, $ToolArgs)
        $script:callId++
        $body = @{ jsonrpc="2.0"; id=$script:callId; method="tools/call"; params=@{ name=$ToolName; arguments=$ToolArgs } } | ConvertTo-Json -Depth 6 -Compress
        $resp = Invoke-WebRequest -Uri $uri -Method Post -Headers $headers -Body $body -UseBasicParsing -TimeoutSec 6
        $rpc = Parse-McpSseJson $resp.Content
        return Extract-McpToolPayload $rpc
    }

    $resNames = @(
        "energy", "silver", "gems",
        "doom_tower_gold_keys", "doom_tower_silver_keys",
        "alliance_boss_key", "alliance_hydra_keys", "alliance_chimera_keys",
        "tokens", "arena_3x3_tokens", "auto_battle_tickets",
        "magisteel", "corehammer", "mythical_dust", "alliance_coin"
    )
    $resources = @{}
    foreach ($rn in $resNames) {
        try {
            $rObj = & $callTool "count_resources" @{ resource = $rn }
            if ($null -ne $rObj -and $null -ne $rObj.amount) {
                $resources[$rn] = $rObj.amount
            }
        } catch {}
    }

    $quests = $null
    try { $quests = & $callTool "summarize_quests" @{} } catch {}

    $clan = $null
    try { $clan = & $callTool "summarize_clan_progress" @{} } catch {}

    $events = $null
    try { $events = & $callTool "list_game_events" @{ status = "all"; limit = 20 } } catch {}

    return @{
        ok         = $true
        synced_utc = [DateTime]::UtcNow.ToString("o")
        resources  = $resources
        quests     = $quests
        clan       = $clan
        events     = $events
    }
}

function Sync-FromGestalMcp {
    param($Secrets)
    if (-not $Secrets -or -not $Secrets.gestal_exe -or -not (Test-Path $Secrets.gestal_exe)) {
        return @{ ok = $false; error = "Gestal.Engine.Host.exe not found" }
    }

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $Secrets.gestal_exe
    $psi.Arguments = "--mcp"
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true

    $proc = [System.Diagnostics.Process]::Start($psi)
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"raid-f2p-engine","version":"1.0"}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","method":"notifications/initialized"}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_account","arguments":{}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_mercy","arguments":{}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"list_champions","arguments":{"min_level":50,"limit":200}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"list_gear","arguments":{"set":"Bloodshield","limit":200}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"list_relics","arguments":{"limit":100}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"list_champions","arguments":{"min_level":20,"limit":200}}}')
    $proc.StandardInput.WriteLine('{"jsonrpc":"2.0","id":8,"method":"tools/call","params":{"name":"list_champions","arguments":{"rarity":"Rare","limit":200}}}')
    $proc.StandardInput.Flush()
    $proc.StandardInput.Close()

    $outTask = $proc.StandardOutput.ReadToEndAsync()
    if (-not $proc.WaitForExit(14000)) {
        try { $proc.Kill() } catch {}
        return @{ ok = $false; error = "Gestal MCP timed out" }
    }

    $results = @{}
    foreach ($line in ($outTask.Result -split "`r?`n")) {
        if (-not $line.Trim()) { continue }
        try {
            $rpc = $line | ConvertFrom-Json
            if ($rpc.id -ge 2) {
                $results[[int]$rpc.id] = Extract-McpToolPayload $rpc
            }
        } catch {}
    }

    return @{
        ok          = $true
        synced_utc  = [DateTime]::UtcNow.ToString("o")
        account     = $results[2]
        mercy       = $results[3]
        champions   = $results[4]
        bloodshield = $results[5]
        relics      = $results[6]
        foodChamps  = $results[7]
        rareChamps  = $results[8]
    }
}

function Read-GestalLocalVault {
    param([string]$AccountId = "")
    $gestalRoot = Join-Path $env:LOCALAPPDATA "Gestal"
    $baseDir = Join-Path $gestalRoot "accounts"
    if (-not (Test-Path $baseDir)) { return $null }

    $accDir = $null
    if ($AccountId -and (Test-Path (Join-Path $baseDir $AccountId))) {
        $accDir = Join-Path $baseDir $AccountId
    } else {
        # Try active.json first so multi-account Gestal always picks the active account
        $activeFile = Join-Path $gestalRoot "active.json"
        if (Test-Path $activeFile) {
            try {
                $aj = Get-Content $activeFile -Raw -Encoding UTF8 | ConvertFrom-Json
                $candId = if ($aj.accountId) { $aj.accountId } elseif ($aj.activeAccountId) { $aj.activeAccountId } elseif ($aj.id) { $aj.id } else { $null }
                if ($candId -and (Test-Path (Join-Path $baseDir $candId))) {
                    $accDir = Join-Path $baseDir $candId
                }
            } catch {}
        }
        if (-not $accDir) {
            # Pick account folder with the most recently updated currency.json
            $best = Get-ChildItem $baseDir -Directory -ErrorAction SilentlyContinue |
                ForEach-Object {
                    $cf = Join-Path $_.FullName "currency.json"
                    if (Test-Path $cf) { [PSCustomObject]@{ Dir = $_.FullName; Mtime = (Get-Item $cf).LastWriteTimeUtc } }
                } | Sort-Object Mtime -Descending | Select-Object -First 1
            if ($best) { $accDir = $best.Dir }
        }
    }
    if (-not $accDir) { return $null }

    $out = @{ ok = $false; accountDir = $accDir }
    $currPath = Join-Path $accDir "currency.json"
    if (Test-Path $currPath) {
        try {
            $cj = Get-Content $currPath -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($cj -and $cj.payload) {
                $out["currency"] = $cj.payload
                $out["ok"] = $true
            }
        } catch {}
    }

    $shardPath = Join-Path $accDir "shard-tracker.json"
    if (Test-Path $shardPath) {
        try {
            $sj = Get-Content $shardPath -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($sj -and $sj.payload) {
                $out["shards"] = $sj.payload
                $out["ok"] = $true
            }
        } catch {}
    }

    $metaPath = Join-Path $accDir "metadata.json"
    if (Test-Path $metaPath) {
        try {
            $mj = Get-Content $metaPath -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($mj -and $mj.payload) { $out["meta"] = $mj.payload }
        } catch {}
    }
    return $out
}

function Apply-GestalLocalVault {
    param($db, $acc, $vault, [ref]$summary)
    if (-not $vault -or -not $vault.ok) { return }

    if ($vault.currency) {
        $cp = $vault.currency
        $rv = $cp.rawValues
        $getRv = {
            param([string]$k)
            if ($rv -and ($rv.PSObject.Properties.Name -contains $k) -and $null -ne $rv.$k) {
                return [int][math]::Floor([double]$rv.$k)
            }
            return 0
        }

        # Core live resources (so Gestal alone works every 60s even with RSLTools closed/uninstalled!)
        if ($null -ne $cp.accountLevel)      { $acc.account_level = [int]$cp.accountLevel }
        if ($null -ne $cp.energyCap)         { $acc.energy_cap = [int]$cp.energyCap }
        if ($null -ne $cp.energy)            { $acc.energy_curr = [int][math]::Floor($cp.energy) }
        if ($null -ne $cp.silver)            { $acc.silver_m = [math]::Round(($cp.silver / 1000000.0), 2) }
        if ($null -ne $cp.gems)              { $acc.gems = [int]$cp.gems }
        if ($null -ne $cp.autoBattleTickets) { $acc | Add-Member -NotePropertyName "auto_battle_tickets" -NotePropertyValue ([int]$cp.autoBattleTickets) -Force }
        if ($null -ne $cp.tokens)            { $acc | Add-Member -NotePropertyName "arena_tokens" -NotePropertyValue ([int]$cp.tokens) -Force }
        if ($null -ne $cp.arena3X3Tokens)    { $acc | Add-Member -NotePropertyName "tta_tokens" -NotePropertyValue ([int]$cp.arena3X3Tokens) -Force }
        if ($null -ne $cp.liveArenaTokens)   { $acc | Add-Member -NotePropertyName "live_arena_tokens" -NotePropertyValue ([int]$cp.liveArenaTokens) -Force }
        if ($null -ne $cp.arena3X3ShopCurrency) { $acc | Add-Member -NotePropertyName "tta_gold_bars" -NotePropertyValue ([int]$cp.arena3X3ShopCurrency) -Force }
        if ($null -ne $cp.mythicalDust)      { $acc | Add-Member -NotePropertyName "mythical_dust" -NotePropertyValue ([int]$cp.mythicalDust) -Force }
        if ($null -ne $cp.allianceCoin)      { $acc | Add-Member -NotePropertyName "alliance_coin" -NotePropertyValue ([int]$cp.allianceCoin) -Force }
        if ($null -ne $cp.accountPower)      { $acc | Add-Member -NotePropertyName "account_power" -NotePropertyValue ([int]$cp.accountPower) -Force }

        if ($vault.meta -and $vault.meta.displayName -and $acc.account_level) {
            $db.meta.profile_name = "$($vault.meta.displayName) (Lvl $($acc.account_level))"
        }

        if ($rv) {
            # Exact Raid ResourceTypeId mappings verified against live in-game key drawer:
            # 300=Demon Lord CB Keys (fractional 6h regen), 700=DT Gold, 701=DT Silver,
            # 1000=Hydra, 1050=Chimera, 1101=Fortress/Iron Twins, 1301=Cursed City,
            # 10000=Distorted Energy (Grim Forest), 8=Abyss Keys (Grim Forest)
            $acc.cb_keys_remaining      = [math]::Max(0, (& $getRv "300"))
            if ($rv -and ($rv.PSObject.Properties.Name -contains "300") -and $null -ne $rv."300") {
                $acc | Add-Member -NotePropertyName "cb_keys_float" -NotePropertyValue ([double]$rv."300") -Force
            }
            $acc.dt_gold_keys_today     = [math]::Min(10, [math]::Max(0, (& $getRv "700")))
            $acc.dt_silver_keys_today   = [math]::Min(10, [math]::Max(0, (& $getRv "701")))
            $acc.hydra_keys_remaining   = [math]::Min(3,  [math]::Max(0, (& $getRv "1000")))
            $acc.chimera_keys_remaining = [math]::Min(2,  [math]::Max(0, (& $getRv "1050")))
            $acc | Add-Member -NotePropertyName "arena_medals_gold"   -NotePropertyValue (& $getRv "203") -Force
            $acc | Add-Member -NotePropertyName "magisteel"           -NotePropertyValue (& $getRv "601") -Force
            $acc | Add-Member -NotePropertyName "iron_twins_keys"     -NotePropertyValue (& $getRv "1101") -Force
            $acc | Add-Member -NotePropertyName "cursed_city_keys"    -NotePropertyValue (& $getRv "1301") -Force
            $acc | Add-Member -NotePropertyName "distorted_energy"    -NotePropertyValue (& $getRv "10000") -Force
            $acc | Add-Member -NotePropertyName "abyss_keys"          -NotePropertyValue (& $getRv "8") -Force
            $acc | Add-Member -NotePropertyName "soul_coins_mortal"   -NotePropertyValue (& $getRv "1111") -Force
            $acc | Add-Member -NotePropertyName "soul_coins_immortal" -NotePropertyValue (& $getRv "1112") -Force
            $acc | Add-Member -NotePropertyName "soul_coins_eternal"  -NotePropertyValue (& $getRv "1113") -Force
            $acc | Add-Member -NotePropertyName "essence_immortal"    -NotePropertyValue (& $getRv "1121") -Force
            $acc | Add-Member -NotePropertyName "essence_eternal"     -NotePropertyValue (& $getRv "1122") -Force
            $acc | Add-Member -NotePropertyName "oil_lesser"          -NotePropertyValue (& $getRv "7001") -Force
            $acc | Add-Member -NotePropertyName "oil_greater"         -NotePropertyValue (& $getRv "7002") -Force
            $acc | Add-Member -NotePropertyName "oil_superior"        -NotePropertyValue (& $getRv "7003") -Force
            $acc | Add-Member -NotePropertyName "extract_lesser"      -NotePropertyValue (& $getRv "7011") -Force
            $acc | Add-Member -NotePropertyName "extract_greater"     -NotePropertyValue (& $getRv "7012") -Force
            $acc | Add-Member -NotePropertyName "extract_superior"    -NotePropertyValue (& $getRv "7013") -Force
            $acc | Add-Member -NotePropertyName "potions" -NotePropertyValue @{
                arcane = @{ lesser = (& $getRv "101"); greater = (& $getRv "102"); superior = (& $getRv "103") }
                magic  = @{ lesser = (& $getRv "111"); greater = (& $getRv "112"); superior = (& $getRv "113") }
                force  = @{ lesser = (& $getRv "121"); greater = (& $getRv "122"); superior = (& $getRv "123") }
                spirit = @{ lesser = (& $getRv "131"); greater = (& $getRv "132"); superior = (& $getRv "133") }
                void   = @{ lesser = (& $getRv "141"); greater = (& $getRv "142"); superior = (& $getRv "143") }
            } -Force
            $acc | Add-Member -NotePropertyName "potions_synced_live" -NotePropertyValue $true -Force
        }
        if ($cp.soulstoneCounts) {
            $sc = $cp.soulstoneCounts
            $acc | Add-Member -NotePropertyName "soulstone_mortal"   -NotePropertyValue ([int]($sc."12001")) -Force
            $acc | Add-Member -NotePropertyName "soulstone_immortal" -NotePropertyValue ([int]($sc."12002")) -Force
            $acc | Add-Member -NotePropertyName "soulstone_eternal"  -NotePropertyValue ([int]($sc."12003")) -Force
        }
        $summary.Value += "Gestal Currencies/Keys/Potions/Soulstones"
    }

    if ($vault.shards) {
        $sp = $vault.shards
        if ($sp.inventory) {
            $sMap = @{ 1 = 0; 3 = 0; 5 = 0; 6 = 0; 7 = 0; 1000 = 0 }
            foreach ($item in $sp.inventory) {
                $sMap[[int]$item.source] = [int]$item.count
            }
            $acc.shards_mystery = $sMap[1]
            $acc.shards_ancient = $sMap[3]
            $acc.shards_sacred  = $sMap[5]
            $acc.shards_void    = $sMap[6]
            $acc.shards_primal  = $sMap[7]
            $acc | Add-Member -NotePropertyName "mysteries_synced_live" -NotePropertyValue $true -Force
            $acc | Add-Member -NotePropertyName "remnant_fragments"     -NotePropertyValue $sMap[1000] -Force
        }
        if ($sp.counters) {
            foreach ($c in $sp.counters) {
                $src = [int]$c.source; $rar = [int]$c.targetRarity; $val = [int]$c.currentValue
                if ($src -eq 3 -and $rar -eq 4) { $acc.mercy_anc_epic  = $val }
                if ($src -eq 3 -and $rar -eq 5) { $acc.mercy_anc_leg   = $val }
                if ($src -eq 6 -and $rar -eq 4) { $acc.mercy_void_epic = $val }
                if ($src -eq 6 -and $rar -eq 5) { $acc.mercy_void_leg  = $val }
                if ($src -eq 5 -and $rar -eq 5) { $acc.mercy_sac_leg   = $val }
                if ($src -eq 7 -and $rar -eq 5) { $acc.mercy_pri_leg   = $val }
                if ($src -eq 7 -and $rar -eq 6) { $acc.mercy_pri_myth  = $val }
            }
        }
        if ($sp.championFragments) {
            $readyFrags = @($sp.championFragments | Where-Object { [int]$_.owned -ge [int]$_.requiredAmount }).Count
            $acc | Add-Member -NotePropertyName "fragments_ready_count" -NotePropertyValue $readyFrags -Force
        }
        $summary.Value += "Shards & Mercy (Myst:$($acc.shards_mystery))"
    }
}

function Infer-EventCategory {
    param([string]$Title, [string]$RawCat)
    $t = ($Title + "").ToLowerInvariant()
    if ($t -match "gear hunter|dungeon diver") { return "GEAR_HUNTERS" }
    if ($t -match "dragon|spider|fire knight|ice golem") { return "DT_TOURNEY" }
    if ($t -match "champion training") { return "CHAMP_TRAIN" }
    if ($t -match "gear enhancement|artifact") { return "GEAR_ENHANCE" }
    if ($t -match "summon rush") { return "SUMMON_RUSH" }
    if ($t -match "champion chase") { return "CHAMP_CHASE" }
    if ($t -match "arena") { return "ARENA_TOURNEY" }
    if ($t -match "ascension|sand devil|shogun") { return "ASCENSION_TOURNEY" }
    if ($t -match "soul") { return "SOUL_CHASE" }
    if ($t -match "clan vs|cvc") { return "CVC_PR" }
    if ($t -match "2x") { return "BOOST_2X" }
    if ($t -match "titan") { return "TITAN" }
    return "EVENT_OTHER"
}

function Invoke-LiveMcpSync {
    param(
        [string]$DataDir,
        [string]$DbPath,
        [string]$BackupPath,
        [string]$Source = "all"   # "fast" | "rsltools" | "gestal" | "all"
    )
    $secrets = Get-McpSecrets -DataDir $DataDir
    $db = Get-Content -Path $DbPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $acc = $db.account_snapshot
    $summary = @()
    $errors = @()

    $gestalResult = $null
    $rslResult = $null
    $accId = ""

    # 1. Full Gestal Headless MCP (Roster, Gear Stats, Masteries, Food, Relics, Bloodshield) on "all" or "gestal"
    if ($Source -eq "gestal" -or $Source -eq "all") {
        $gestalResult = Sync-FromGestalMcp -Secrets $secrets
        if (-not $gestalResult.ok) {
            $errors += $gestalResult.error
        }
    }

    if ($gestalResult -and $gestalResult.ok) {
        $ga = $gestalResult.account
        if ($ga) {
            if ($ga.account -and $ga.account.id) { $accId = [string]$ga.account.id }
            if ($ga.account -and $ga.account.name) {
                $db.meta.profile_name = "$($ga.account.name) (Lvl $($ga.level))"
            }
            if ($ga.level) { $acc.account_level = [int]$ga.level }
            if ($ga.resources) {
                if ($null -ne $ga.resources.energyCap) { $acc.energy_cap = [int]$ga.resources.energyCap }
                if ($null -ne $ga.resources.energy)    { $acc.energy_curr = [int][math]::Floor($ga.resources.energy) }
                if ($null -ne $ga.resources.silver)    { $acc.silver_m = [math]::Round(($ga.resources.silver / 1000000.0), 2) }
                if ($null -ne $ga.resources.gems)      { $acc.gems = [int]$ga.resources.gems }
            }
            $summary += "Gestal Account ($($ga.account.name) Lvl $($ga.level))"
        }

        $gm = $gestalResult.mercy
        if ($gm -and $gm.shards) {
            foreach ($s in $gm.shards) {
                $owned = if ($null -ne $s.owned) { [int]$s.owned } else { 0 }
                switch ($s.shard) {
                    "Ancient" {
                        $acc.shards_ancient = $owned
                        foreach ($m in $s.mercy) {
                            if ($m.rarity -eq "Epic")      { $acc.mercy_anc_epic = [int]$m.counter }
                            if ($m.rarity -eq "Legendary") { $acc.mercy_anc_leg  = [int]$m.counter }
                        }
                    }
                    "Void" {
                        $acc.shards_void = $owned
                        foreach ($m in $s.mercy) {
                            if ($m.rarity -eq "Epic")      { $acc.mercy_void_epic = [int]$m.counter }
                            if ($m.rarity -eq "Legendary") { $acc.mercy_void_leg  = [int]$m.counter }
                        }
                    }
                    "Sacred" {
                        $acc.shards_sacred = $owned
                        foreach ($m in $s.mercy) {
                            if ($m.rarity -eq "Legendary") { $acc.mercy_sac_leg = [int]$m.counter }
                        }
                    }
                    "Primal" {
                        $acc.shards_primal = $owned
                        foreach ($m in $s.mercy) {
                            if ($m.rarity -eq "Legendary") { $acc.mercy_pri_leg  = [int]$m.counter }
                            if ($m.rarity -eq "Mythical")  { $acc.mercy_pri_myth = [int]$m.counter }
                        }
                    }
                }
            }
        }

        # Bloodshield wearers map
        $bsWearers = @{}
        $bsCount = 0
        if ($gestalResult.bloodshield -and $gestalResult.bloodshield.gear) {
            $bsCount = $gestalResult.bloodshield.gear.Count
            foreach ($g in $gestalResult.bloodshield.gear) {
                if ($g.wornBy -and $g.wornBy.name) { $bsWearers[$g.wornBy.name] = $true }
            }
        }

        # Relics Borgoth check (Golden Elixir / Lifedrain)
        $hasGoldenElixir = $false
        $lifedrainWearers = @()
        $relicTotal = 0
        if ($gestalResult.relics -and $gestalResult.relics.relics) {
            $relicTotal = $gestalResult.relics.found
            foreach ($rel in $gestalResult.relics.relics) {
                if ($rel.name -match "Golden Elixir") { $hasGoldenElixir = $true }
                if ($rel.gemstones) {
                    foreach ($gem in $rel.gemstones) {
                        if ($gem -match "Lifedrain") {
                            $who = if ($rel.wornBy -and $rel.wornBy.name) { "$($rel.name) on $($rel.wornBy.name)" } else { $rel.name }
                            $lifedrainWearers += $who
                        }
                    }
                }
            }
        }
        $db | Add-Member -NotePropertyName "live_borgoth_assets" -NotePropertyValue @{
            bloodshield_pieces = $bsCount
            has_golden_elixir  = $hasGoldenElixir
            lifedrain_relics   = $lifedrainWearers
            total_relics       = $relicTotal
            synced_utc         = $gestalResult.synced_utc
        } -Force

        # Real 50-60 Roster
        if ($gestalResult.champions -and $gestalResult.champions.champions) {
            $newRoster = @()
            foreach ($c in $gestalResult.champions.champions) {
                $mastDone = ($c.masteries -eq "full")
                $bookedPct = if ($c.skillUpgrades -eq "full") { 100 } elseif ($c.skillUpgrades -eq "partial") { 50 } else { 0 }
                $tags = @()
                if ($c.stars -ge 6 -and -not $mastDone) { $tags += "minotaur_queue" }
                if ($c.role) { $tags += $c.role.ToLowerInvariant() }
                if ($c.faction) { $tags += $c.faction }
                $hasBs = $bsWearers.ContainsKey($c.name)
                $statNote = if ($c.stats) { "SPD $($c.stats.SPD) • HP $($c.stats.HP) • DEF $($c.stats.DEF) • RES $($c.stats.RES) • ACC $($c.stats.ACC)" } else { "" }

                $newRoster += [PSCustomObject]@{
                    champ_id        = "g-$($c.id)"
                    name            = $c.name
                    rarity          = $c.rarity
                    affinity        = $c.affinity
                    rank            = [int]$c.stars
                    level           = [int]$c.level
                    ascension       = [int]$c.ascension
                    masteries_done  = $mastDone
                    booked_pct      = $bookedPct
                    has_bloodshield = $hasBs
                    role_tags       = $tags
                    locked_core     = ($c.stars -eq 6 -and $c.gear -eq "full")
                    notes           = $statNote
                }
            }
            if ($newRoster.Count -gt 0) {
                $db.roster_champions = $newRoster
                $summary += "$($newRoster.Count) Champions (Lvl 50+)"
            }
        }

        # Maxed 2*, 3*, 4* & 5* Food Pipeline count
        if ($gestalResult.foodChamps -and $gestalResult.foodChamps.champions) {
            $f2 = 0; $f3 = 0; $f4 = 0; $f5 = 0
            foreach ($fc in $gestalResult.foodChamps.champions) {
                $st = [int]$fc.stars; $lv = [int]$fc.level; $rar = ($fc.rarity + ""); $isFullGear = ($fc.gear -eq "full")
                if ($st -eq 2 -and $lv -eq 20) { $f2++ }
                elseif ($st -eq 3 -and $lv -eq 30 -and -not $isFullGear -and $rar -in @("Common","Uncommon","Rare")) { $f3++ }
                elseif ($st -eq 4 -and $lv -eq 40 -and -not $isFullGear -and $rar -in @("Common","Uncommon","Rare")) { $f4++ }
                elseif ($st -eq 5 -and -not $isFullGear -and $rar -in @("Common","Uncommon")) { $f5++ }
            }
            $acc | Add-Member -NotePropertyName "food_2_max"       -NotePropertyValue $f2 -Force
            $acc | Add-Member -NotePropertyName "food_3_max"       -NotePropertyValue $f3 -Force
            $acc | Add-Member -NotePropertyName "food_4_max"       -NotePropertyValue $f4 -Force
            $acc | Add-Member -NotePropertyName "food_5_ready"     -NotePropertyValue $f5 -Force
            $acc | Add-Member -NotePropertyName "food_synced_live" -NotePropertyValue $true -Force
            $summary += "Food ($f2/$f3/$f4/$f5)"
        }

        # Repeatable Champ Chase Fusion Ingredient Scanner (Broadmaw 350 pts & Relickeeper 250 pts)
        if ($gestalResult.rareChamps -and $gestalResult.rareChamps.champions) {
            $rareList = $gestalResult.rareChamps.champions
            $countIng = {
                param([string]$TargetName, [int]$MinStars, [int]$MinLvl, [int]$MinAsc)
                $owned = 0; $prepped = 0
                foreach ($rc in $rareList) {
                    if ((($rc.name + "").Trim().ToLowerInvariant()) -eq $TargetName.ToLowerInvariant()) {
                        $owned++
                        if ([int]$rc.stars -ge $MinStars -and [int]$rc.level -ge $MinLvl -and [int]$rc.ascension -ge $MinAsc) {
                            $prepped++
                        }
                    }
                }
                return @{ name = $TargetName; owned = $owned; prepped = $prepped }
            }

            $bmIngs = @(
                (& $countIng "Huntress"   3 30 3),
                (& $countIng "Bloodhorn"  3 30 3),
                (& $countIng "Arbalester" 3 30 3),
                (& $countIng "Rockbeast"  3 30 3)
            )
            $justSubs = @(
                (& $countIng "Executioner" 3 30 3),
                (& $countIng "Templar"     3 30 3),
                (& $countIng "Sorceress"   3 30 3),
                (& $countIng "Heiress"     3 30 3)
            )
            $rkIngs = @(
                (& $countIng "Justiciar"  4 40 4),
                (& $countIng "Warmaiden"  4 40 4),
                (& $countIng "Diabolist"  4 40 4),
                (& $countIng "Spirithost" 4 40 4)
            )

            $bmOwned = ($bmIngs | ForEach-Object { $_.owned } | Measure-Object -Minimum).Minimum
            $bmReady = ($bmIngs | ForEach-Object { $_.prepped } | Measure-Object -Minimum).Minimum
            $justCraftOwned = ($justSubs | ForEach-Object { $_.owned } | Measure-Object -Minimum).Minimum
            $justCraftReady = ($justSubs | ForEach-Object { $_.prepped } | Measure-Object -Minimum).Minimum
            $rkOwned = (@(($rkIngs[0].owned + $justCraftOwned), $rkIngs[1].owned, $rkIngs[2].owned, $rkIngs[3].owned) | Measure-Object -Minimum).Minimum
            $rkReady = ($rkIngs | ForEach-Object { $_.prepped } | Measure-Object -Minimum).Minimum

            $db | Add-Member -NotePropertyName "live_cc_fusions" -NotePropertyValue @{
                synced_utc              = $gestalResult.synced_utc
                total_rares_scanned     = $rareList.Count
                broadmaw_ingredients    = $bmIngs
                broadmaw_sets_owned     = [int]$bmOwned
                broadmaw_sets_ready     = [int]$bmReady
                justiciar_sub_ings      = $justSubs
                justiciar_craftable     = [int]$justCraftOwned
                justiciar_craft_ready   = [int]$justCraftReady
                relickeeper_ingredients = $rkIngs
                relickeeper_sets_owned  = [int]$rkOwned
                relickeeper_sets_ready  = [int]$rkReady
            } -Force
            $summary += "CC Fusions (BM:${bmReady}/${bmOwned}, RK:${rkReady}/${rkOwned})"
        }
    }

    # 2. Always read Gestal local vault files (currency.json + shard-tracker.json) — instant (<20ms) and works 100% WITHOUT RSLTools!
    $vault = Read-GestalLocalVault -AccountId $accId
    Apply-GestalLocalVault -db $db -acc $acc -vault $vault -summary ([ref]$summary)

    # 3. Optional RSLTools HTTP MCP (if open, overlays ultra-live Energy/Keys + Live Quests + Live Events; silently skipped if closed/uninstalled)
    if ($Source -ne "gestal") {
        $rslResult = Sync-FromRslToolsMcp -Secrets $secrets
        if ($rslResult -and $rslResult.ok) {
            $res = $rslResult.resources
            if ($null -ne $res["energy"])                  { $acc.energy_curr = [int][math]::Floor($res["energy"]) }
            if ($null -ne $res["silver"])                  { $acc.silver_m = [math]::Round(($res["silver"] / 1000000.0), 2) }
            if ($null -ne $res["gems"])                    { $acc.gems = [int]$res["gems"] }
            if ($null -ne $res["doom_tower_gold_keys"])    { $acc.dt_gold_keys_today = [math]::Min(10, [math]::Max(0, [int]$res["doom_tower_gold_keys"])) }
            if ($null -ne $res["doom_tower_silver_keys"])  { $acc.dt_silver_keys_today = [math]::Min(10, [math]::Max(0, [int]$res["doom_tower_silver_keys"])) }
            if ($null -ne $res["alliance_boss_key"])       { $acc.cb_keys_remaining = [int]$res["alliance_boss_key"] }
            if ($null -ne $res["alliance_hydra_keys"])     { $acc.hydra_keys_remaining = [int]$res["alliance_hydra_keys"] }
            if ($null -ne $res["alliance_chimera_keys"])   { $acc.chimera_keys_remaining = [int]$res["alliance_chimera_keys"] }
            if ($null -ne $res["auto_battle_tickets"])     { $acc | Add-Member -NotePropertyName "auto_battle_tickets" -NotePropertyValue ([int]$res["auto_battle_tickets"]) -Force }
            if ($null -ne $res["tokens"])                  { $acc | Add-Member -NotePropertyName "arena_tokens" -NotePropertyValue ([int]$res["tokens"]) -Force }
            if ($null -ne $res["arena_3x3_tokens"])        { $acc | Add-Member -NotePropertyName "tta_tokens" -NotePropertyValue ([int]$res["arena_3x3_tokens"]) -Force }
            if ($null -ne $res["magisteel"])               { $acc | Add-Member -NotePropertyName "magisteel" -NotePropertyValue ([int]$res["magisteel"]) -Force }
            if ($null -ne $res["corehammer"])              { $acc | Add-Member -NotePropertyName "corehammer" -NotePropertyValue ([int]$res["corehammer"]) -Force }
            if ($null -ne $res["mythical_dust"])           { $acc | Add-Member -NotePropertyName "mythical_dust" -NotePropertyValue ([int]$res["mythical_dust"]) -Force }
            if ($null -ne $res["alliance_coin"])           { $acc | Add-Member -NotePropertyName "alliance_coin" -NotePropertyValue ([int]$res["alliance_coin"]) -Force }

            if ($rslResult.quests) {
                $db | Add-Member -NotePropertyName "live_quests" -NotePropertyValue $rslResult.quests -Force
                $summary += "RSLTools Quests"
            }
            if ($rslResult.clan) {
                $db | Add-Member -NotePropertyName "live_clan_progress" -NotePropertyValue $rslResult.clan -Force
            }
            if ($rslResult.events -and $rslResult.events.events) {
                $liveEvents = @()
                foreach ($ev in $rslResult.events.events) {
                    if ($ev.status -eq "REWARDING") { continue }
                    $startIso = [DateTimeOffset]::FromUnixTimeMilliseconds([long]$ev.startsAtEpochMs).UtcDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ")
                    $endIso   = [DateTimeOffset]::FromUnixTimeMilliseconds([long]$ev.endsAtEpochMs).UtcDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ")
                    $liveEvents += [PSCustomObject]@{
                        event_id     = "rsl-$($ev.id)"
                        name         = $ev.title
                        category     = Infer-EventCategory -Title $ev.title -RawCat $ev.category
                        start_utc    = $startIso
                        end_utc      = $endIso
                        target_pts   = 0
                        current_pts  = 0
                        parent_id    = $null
                        priority_tag = $ev.status
                        reward_label = "Live from RSLTools ($($ev.status) • ends in $($ev.endsInHours)h)"
                    }
                }
                if ($liveEvents.Count -gt 0) {
                    $db.calendar_events = $liveEvents
                    $summary += "$($liveEvents.Count) Events"
                }
            }
        }
    }

    if ($summary.Count -gt 0) {
        $nowIso = [DateTime]::UtcNow.ToString("o")
        $acc.snapshot_utc = $nowIso
        $db.meta.is_seed_data = $false
        $db.meta.last_updated_utc = $nowIso
        $db.meta.last_sync_source = "Gestal Live (" + ($summary -join " + ") + ")"

        if (Test-Path $DbPath) { Copy-Item -Path $DbPath -Destination $BackupPath -Force }
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        $jsonOut = $db | ConvertTo-Json -Depth 12
        [System.IO.File]::WriteAllText($DbPath, $jsonOut, $utf8NoBom)
    }

    return @{
        ok      = ($summary.Count -gt 0)
        summary = $summary
        errors  = $errors
        db      = $db
    }
}
