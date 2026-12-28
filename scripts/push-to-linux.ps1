param(
    [int]$IntervalSeconds = 60,
    [int]$GestalEveryNLoops = 5,   # Refresh Shards/Mercy/Gear/Roster from Gestal Headless every ~5 min
    [int]$CommandPollSeconds = 2   # Check Linux Mint every 2s for 1-click "Sync Now" button presses
)

$ErrorActionPreference = "Continue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$DataDir     = Join-Path $ProjectRoot "data"
$DbPath      = Join-Path $DataDir "db.json"
$BackupPath  = Join-Path $DataDir "db.backup.json"
$McpHelper   = Join-Path $PSScriptRoot "mcp-sync.ps1"

. $McpHelper

$sec = Get-McpSecrets -DataDir $DataDir
if (-not $sec -or -not $sec.linux_server_url) {
    Write-Host ""
    Write-Host "ERROR: Please set 'linux_server_url' (and optional 'linux_sync_token') in:" -ForegroundColor Red
    Write-Host "  $DataDir\mcp_secrets.local.json" -ForegroundColor Yellow
    Write-Host 'Example: "linux_server_url": "http://192.168.0.12:8765"' -ForegroundColor Gray
    Write-Host ""
    exit 1
}

$baseUrl = $sec.linux_server_url.TrimEnd("/")
$targetUrl = "$baseUrl/api/sync/push"
$pollUrl   = "$baseUrl/api/sync/poll-command"
$pushHeaders = @{ "Content-Type" = "application/json" }
$authHeaders = @{}
if ($sec.linux_sync_token) {
    $pushHeaders["Authorization"] = "Bearer $($sec.linux_sync_token)"
    $authHeaders["Authorization"] = "Bearer $($sec.linux_sync_token)"
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Raid F2P Windows -> Linux Mint Live Push Agent (v2.1)" -ForegroundColor Green
Write-Host "  Target:   $targetUrl" -ForegroundColor Yellow
Write-Host "  Auto:     Every ${IntervalSeconds}s (Gestal Vault + optional RSLTools) / every ${GestalEveryNLoops}m (Full Roster)" -ForegroundColor Gray
Write-Host "  On-Demand: Listens every ${CommandPollSeconds}s for browser 'Sync Now' button!" -ForegroundColor Cyan
Write-Host "  Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host "============================================================" -ForegroundColor Cyan

$lastHandledForceId = 0
try {
    $initCmd = Invoke-RestMethod -Uri $pollUrl -Method Get -Headers $authHeaders -TimeoutSec 4
    if ($initCmd -and $null -ne $initCmd.force_sync_id) {
        $lastHandledForceId = [int]$initCmd.force_sync_id
    }
} catch {}

$loop = 0
$pendingForceId = 0

while ($true) {
    $isForced = ($pendingForceId -gt 0)
    $source = if ($isForced -or ($loop % $GestalEveryNLoops -eq 0)) { "all" } else { "fast" }
    if (-not $isForced) { $loop++ }

    try {
        $syncRes = Invoke-LiveMcpSync -DataDir $DataDir -DbPath $DbPath -BackupPath $BackupPath -Source $source
        if ($syncRes.ok) {
            $payloadObj = @{
                source_label = if ($isForced) { "Windows Push Agent (Manual Sync All)" } else { "Windows Push Agent ($source)" }
                db           = $syncRes.db
            }
            if ($isForced) { $payloadObj["force_sync_id"] = $pendingForceId }
            $payload = $payloadObj | ConvertTo-Json -Depth 12 -Compress
            $resp = Invoke-RestMethod -Uri $targetUrl -Method Post -Headers $pushHeaders -Body $payload -TimeoutSec 10
            $ts = [DateTime]::Now.ToString("HH:mm:ss")
            if ($isForced) {
                Write-Host "[$ts] [1-CLICK SYNC] Pushed (all): $($syncRes.summary -join ', ')" -ForegroundColor Cyan
            } else {
                Write-Host "[$ts] Pushed ($source): $($syncRes.summary -join ', ')" -ForegroundColor Green
            }
        } else {
            $ts = [DateTime]::Now.ToString("HH:mm:ss")
            Write-Host "[$ts] Waiting for RSLTools/Gestal: $($syncRes.errors -join ' | ')" -ForegroundColor DarkYellow
        }
    } catch {
        $ts = [DateTime]::Now.ToString("HH:mm:ss")
        Write-Host "[$ts] Push failed: $($_.Exception.Message)" -ForegroundColor Red
    }

    $pendingForceId = 0
    $elapsed = 0
    while ($elapsed -lt $IntervalSeconds) {
        Start-Sleep -Seconds $CommandPollSeconds
        $elapsed += $CommandPollSeconds
        try {
            $cmd = Invoke-RestMethod -Uri $pollUrl -Method Get -Headers $authHeaders -TimeoutSec 4
            if ($cmd -and $cmd.ok -and ([int]$cmd.force_sync_id -gt $lastHandledForceId)) {
                $pendingForceId = [int]$cmd.force_sync_id
                $lastHandledForceId = $pendingForceId
                $ts = [DateTime]::Now.ToString("HH:mm:ss")
                Write-Host "[$ts] Sync Now button pressed in browser -> syncing RSLTools + Gestal..." -ForegroundColor Yellow
                break
            }
        } catch {}
    }
}
