@echo off
title Raid F2P Daily Decision Engine
echo Starting Raid F2P Daily Decision Engine on http://127.0.0.1:8765 ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\server.ps1"
pause
