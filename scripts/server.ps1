param(
    [int]$Port = 8765,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$PublicDir   = Join-Path $ProjectRoot "public"
$DataDir     = Join-Path $ProjectRoot "data"
$DbPath      = Join-Path $DataDir "db.json"
$BackupPath  = Join-Path $DataDir "db.backup.json"
$SeedPath    = Join-Path $DataDir "seed_db.json"
$YamlPath    = Join-Path $DataDir "active_events.yaml"
$McpHelper   = Join-Path $PSScriptRoot "mcp-sync.ps1"
if (Test-Path $McpHelper) { . $McpHelper }

if (-not (Test-Path $DataDir)) {
    New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
}
if (-not (Test-Path $DbPath) -and (Test-Path $SeedPath)) {
    Copy-Item -Path $SeedPath -Destination $DbPath -Force
}

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".mjs"  = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".yaml" = "text/yaml; charset=utf-8"
    ".yml"  = "text/yaml; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".ico"  = "image/x-icon"
}

function Send-JsonResponse {
    param($Response, [int]$StatusCode, $Object)
    $json = $Object | ConvertTo-Json -Depth 12 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $Response.StatusCode = $StatusCode
    $Response.ContentType = "application/json; charset=utf-8"
    $Response.Headers.Add("Cache-Control", "no-store")
    $Response.ContentLength64 = $bytes.Length
    $Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Response.OutputStream.Close()
}

function Send-TextResponse {
    param($Response, [int]$StatusCode, [string]$Text, [string]$ContentType = "text/plain; charset=utf-8")
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Text)
    $Response.StatusCode = $StatusCode
    $Response.ContentType = $ContentType
    $Response.Headers.Add("Cache-Control", "no-store")
    $Response.ContentLength64 = $bytes.Length
    $Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Response.OutputStream.Close()
}

function Read-RequestBody {
    param($Request)
    $reader = New-Object System.IO.StreamReader($Request.InputStream, [System.Text.Encoding]::UTF8)
    try {
        return $reader.ReadToEnd()
    } finally {
        $reader.Dispose()
    }
}

function Find-LocalSyncSources {
    $detected = @()

    # 1. Documented Raid Toolkit local dump directory (%LOCALAPPDATA%\RaidToolkit\Data\accounts)
    $rtkPath = Join-Path $env:LOCALAPPDATA "RaidToolkit\Data\accounts"
    if (Test-Path $rtkPath) {
        $files = Get-ChildItem -Path $rtkPath -Filter "*.json" -Recurse -ErrorAction SilentlyContinue |
                 Sort-Object LastWriteTime -Descending | Select-Object -First 5
        $detected += @{
            source = "raid_toolkit"
            label  = "Raid Toolkit Local JSON Dump"
            path   = $rtkPath
            found  = $true
            files  = @($files | ForEach-Object { @{ name = $_.Name; full_path = $_.FullName; modified_utc = $_.LastWriteTimeUtc.ToString("o"); size_kb = [math]::Round($_.Length / 1024, 1) } })
        }
    } else {
        $detected += @{
            source = "raid_toolkit"
            label  = "Raid Toolkit Local JSON Dump"
            path   = $rtkPath
            found  = $false
            files  = @()
        }
    }

    # 2. Check user-saved export paths in db.json (RSL Helper / RSLTools export folders)
    if (Test-Path $DbPath) {
        try {
            $dbObj = Get-Content -Path $DbPath -Raw -Encoding UTF8 | ConvertFrom-Json
            $rslDir = $dbObj.settings.sync_paths.rsl_export_dir
            if ($rslDir -and (Test-Path $rslDir)) {
                $rslFiles = Get-ChildItem -Path $rslDir -ErrorAction SilentlyContinue |
                            Where-Object { $_.Extension -in @(".csv", ".json") } |
                            Sort-Object LastWriteTime -Descending | Select-Object -First 10
                $detected += @{
                    source = "rsl_export_dir"
                    label  = "Configured RSL Helper / RSLTools Export Folder"
                    path   = $rslDir
                    found  = $true
                    files  = @($rslFiles | ForEach-Object { @{ name = $_.Name; full_path = $_.FullName; modified_utc = $_.LastWriteTimeUtc.ToString("o"); size_kb = [math]::Round($_.Length / 1024, 1) } })
                }
            }
        } catch {}
    }

    return $detected
}

function Import-LocalExportFile {
    param([string]$FilePath)
    if (-not $FilePath -or -not (Test-Path $FilePath -PathType Leaf)) {
        return @{ ok = $false; error = "File not found: $FilePath" }
    }
    $ext = [System.IO.Path]::GetExtension($FilePath).ToLowerInvariant()
    if ($ext -notin @(".json", ".csv", ".yaml", ".yml")) {
        return @{ ok = $false; error = "Only .json, .csv, .yaml, and .yml export files are supported." }
    }
    $raw = Get-Content -Path $FilePath -Raw -Encoding UTF8
    return @{
        ok           = $true
        name         = [System.IO.Path]::GetFileName($FilePath)
        extension    = $ext
        modified_utc = (Get-Item $FilePath).LastWriteTimeUtc.ToString("o")
        content      = $raw
    }
}

function Find-NewestExportFile {
    param([string]$SinceIso)
    $sinceDt = [DateTime]::MinValue
    if ($SinceIso) {
        try { $sinceDt = [DateTime]::Parse($SinceIso).ToUniversalTime() } catch {}
    }

    $candidates = @()

    # 1. Raid Toolkit documented local dump folder
    $rtkPath = Join-Path $env:LOCALAPPDATA "RaidToolkit\Data\accounts"
    if (Test-Path $rtkPath) {
        $rtkFiles = Get-ChildItem -Path $rtkPath -Filter "*.json" -Recurse -ErrorAction SilentlyContinue
        if ($rtkFiles) { $candidates += $rtkFiles }
    }

    # 2. User-configured RSL Helper / RSLTools export folder
    if (Test-Path $DbPath) {
        try {
            $dbObj = Get-Content -Path $DbPath -Raw -Encoding UTF8 | ConvertFrom-Json
            $rslDir = $dbObj.settings.sync_paths.rsl_export_dir
            if ($rslDir -and (Test-Path $rslDir -PathType Container)) {
                $rslFiles = Get-ChildItem -Path $rslDir -ErrorAction SilentlyContinue |
                            Where-Object { -not $_.PSIsContainer -and ($_.Extension -in @(".json", ".csv")) }
                if ($rslFiles) { $candidates += $rslFiles }
            }
        } catch {}
    }

    if ($candidates.Count -eq 0) {
        return @{ ok = $true; changed = $false; watched_count = 0 }
    }

    $newest = $candidates | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
    if ($newest.LastWriteTimeUtc -gt $sinceDt.AddSeconds(1)) {
        $raw = Get-Content -Path $newest.FullName -Raw -Encoding UTF8
        return @{
            ok            = $true
            changed       = $true
            watched_count = $candidates.Count
            file          = @{
                name         = $newest.Name
                full_path    = $newest.FullName
                extension    = $newest.Extension.ToLowerInvariant()
                modified_utc = $newest.LastWriteTimeUtc.ToString("o")
                content      = $raw
            }
        }
    }

    return @{
        ok            = $true
        changed       = $false
        watched_count = $candidates.Count
        latest_utc    = $newest.LastWriteTimeUtc.ToString("o")
    }
}

$Prefix = "http://127.0.0.1:$Port/"
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)

try {
    $Listener.Start()
} catch {
    Write-Error "Failed to start HTTP listener on $Prefix. Port may already be in use. Error: $_"
    exit 1
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Raid F2P Decision Engine — Local Server Running" -ForegroundColor Green
Write-Host "  URL:  $Prefix" -ForegroundColor Yellow
Write-Host "  Data: $DbPath" -ForegroundColor Gray
Write-Host "  Mode: Tier 0 (Zero-ToS-Risk Local Web App + File Sync)" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

if (-not $NoBrowser) {
    Start-Process $Prefix
}

try {
    while ($Listener.IsListening) {
        $Context = $Listener.GetContext()
        $Request = $Context.Request
        $Response = $Context.Response
        $Method = $Request.HttpMethod
        $Path = $Request.Url.AbsolutePath

        try {
            if ($Path -eq "/api/health" -and $Method -eq "GET") {
                Send-JsonResponse $Response 200 @{
                    status      = "ok"
                    server_utc  = [DateTime]::UtcNow.ToString("o")
                    db_path     = $DbPath
                    tier        = "Tier 0 (Read-Only File Sync & Rules Engine)"
                }
                continue
            }

            if ($Path -eq "/api/state" -and $Method -eq "GET") {
                if (-not (Test-Path $DbPath)) {
                    Copy-Item -Path $SeedPath -Destination $DbPath -Force
                }
                $rawJson = Get-Content -Path $DbPath -Raw -Encoding UTF8
                Send-TextResponse $Response 200 $rawJson "application/json; charset=utf-8"
                continue
            }

            if ($Path -eq "/api/state" -and $Method -eq "POST") {
                $body = Read-RequestBody $Request
                # Validate JSON before persisting
                $null = $body | ConvertFrom-Json
                if (Test-Path $DbPath) {
                    Copy-Item -Path $DbPath -Destination $BackupPath -Force
                }
                $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
                [System.IO.File]::WriteAllText($DbPath, $body, $utf8NoBom)
                Send-JsonResponse $Response 200 @{ ok = $true; saved_utc = [DateTime]::UtcNow.ToString("o") }
                continue
            }

            if ($Path -eq "/api/reset-seed" -and $Method -eq "POST") {
                if (Test-Path $DbPath) {
                    Copy-Item -Path $DbPath -Destination $BackupPath -Force
                }
                Copy-Item -Path $SeedPath -Destination $DbPath -Force
                $rawJson = Get-Content -Path $DbPath -Raw -Encoding UTF8
                Send-TextResponse $Response 200 $rawJson "application/json; charset=utf-8"
                continue
            }

            if ($Path -eq "/api/events-yaml" -and $Method -eq "GET") {
                $yamlText = if (Test-Path $YamlPath) { Get-Content -Path $YamlPath -Raw -Encoding UTF8 } else { "events: []`n" }
                Send-TextResponse $Response 200 $yamlText "text/yaml; charset=utf-8"
                continue
            }

            if ($Path -eq "/api/events-yaml" -and $Method -eq "POST") {
                $body = Read-RequestBody $Request
                $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
                [System.IO.File]::WriteAllText($YamlPath, $body, $utf8NoBom)
                Send-JsonResponse $Response 200 @{ ok = $true; saved_utc = [DateTime]::UtcNow.ToString("o") }
                continue
            }

            if ($Path -eq "/api/sync/detect" -and $Method -eq "GET") {
                $sources = Find-LocalSyncSources
                Send-JsonResponse $Response 200 @{ ok = $true; sources = $sources }
                continue
            }

            if ($Path -eq "/api/sync/auto-poll" -and $Method -eq "GET") {
                $since = $Request.QueryString["since"]
                $pollResult = Find-NewestExportFile -SinceIso $since
                Send-JsonResponse $Response 200 $pollResult
                continue
            }

            if ($Path -eq "/api/sync/mcp" -and $Method -eq "POST") {
                $rawBody = Read-RequestBody $Request
                $reqObj = if ($rawBody) { $rawBody | ConvertFrom-Json } else { @{ source = "all" } }
                $src = if ($reqObj.source) { $reqObj.source } else { "all" }
                $mcpRes = Invoke-LiveMcpSync -DataDir $DataDir -DbPath $DbPath -BackupPath $BackupPath -Source $src
                Send-JsonResponse $Response 200 $mcpRes
                continue
            }

            if ($Path -eq "/api/sync/mcp-status" -and $Method -eq "GET") {
                $sec = Get-McpSecrets -DataDir $DataDir
                Send-JsonResponse $Response 200 @{
                    ok                  = $true
                    rsltools_configured = ($null -ne $sec -and [bool]$sec.rsltools_url -and [bool]$sec.rsltools_token)
                    gestal_configured   = ($null -ne $sec -and [bool]$sec.gestal_exe -and (Test-Path $sec.gestal_exe))
                }
                continue
            }

            if ($Path -eq "/api/sync/read-file" -and $Method -eq "POST") {
                $body = Read-RequestBody $Request | ConvertFrom-Json
                $result = Import-LocalExportFile -FilePath $body.path
                $code = if ($result.ok) { 200 } else { 400 }
                Send-JsonResponse $Response $code $result
                continue
            }

            if ($Path -eq "/api/sync/list-folder" -and $Method -eq "POST") {
                $body = Read-RequestBody $Request | ConvertFrom-Json
                $folder = $body.folder
                if (-not $folder -or -not (Test-Path $folder -PathType Container)) {
                    Send-JsonResponse $Response 400 @{ ok = $false; error = "Directory not found: $folder" }
                    continue
                }
                $files = Get-ChildItem -Path $folder -ErrorAction SilentlyContinue |
                         Where-Object { -not $_.PSIsContainer -and ($_.Extension -in @(".json", ".csv", ".yaml", ".yml")) } |
                         Sort-Object LastWriteTime -Descending | Select-Object -First 25
                Send-JsonResponse $Response 200 @{
                    ok    = $true
                    files = @($files | ForEach-Object {
                        @{
                            name         = $_.Name
                            full_path    = $_.FullName
                            extension    = $_.Extension.ToLowerInvariant()
                            modified_utc = $_.LastWriteTimeUtc.ToString("o")
                            size_kb      = [math]::Round($_.Length / 1024, 1)
                        }
                    })
                }
                continue
            }

            # Static file serving from public/
            $RelPath = if ($Path -eq "/") { "index.html" } else { $Path.TrimStart("/").Replace("/", "\") }
            if ($RelPath.Contains("..")) {
                Send-TextResponse $Response 403 "Forbidden"
                continue
            }
            $FullPath = Join-Path $PublicDir $RelPath
            if (Test-Path $FullPath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
                $mime = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
                $bytes = [System.IO.File]::ReadAllBytes($FullPath)
                $Response.StatusCode = 200
                $Response.ContentType = $mime
                $Response.Headers.Add("Cache-Control", "no-store")
                $Response.ContentLength64 = $bytes.Length
                $Response.OutputStream.Write($bytes, 0, $bytes.Length)
                $Response.OutputStream.Close()
            } else {
                Send-TextResponse $Response 404 "Not Found: $Path"
            }
        } catch {
            try {
                Send-JsonResponse $Response 500 @{ ok = $false; error = $_.Exception.Message }
            } catch {}
        }
    }
} finally {
    $Listener.Stop()
    $Listener.Close()
}
