@echo off
title Raid F2P Always-On-Top Overlay (Alt+R)
echo Launching Always-On-Top Raid F2P Sidekick Overlay...
echo Press Alt+R anytime inside Raid (Borderless/Windowed) to show/hide!
powershell -NoProfile -WindowStyle Minimized -ExecutionPolicy Bypass -File "%~dp0scripts\overlay.ps1"
