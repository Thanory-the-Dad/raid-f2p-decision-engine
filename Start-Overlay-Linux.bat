@echo off
title Raid F2P Always-On-Top Overlay (Linux Mint Host — Alt+R)
powershell -NoProfile -WindowStyle Minimized -ExecutionPolicy Bypass -Command "$s = Get-Content '%~dp0data\mcp_secrets.local.json' -Raw | ConvertFrom-Json; if (-not $s.linux_server_url) { Write-Host 'Set linux_server_url in data\mcp_secrets.local.json first!'; pause; exit 1 }; $url = $s.linux_server_url.TrimEnd('/') + '/?hud=1'; & '%~dp0scripts\overlay.ps1' -Url $url"
