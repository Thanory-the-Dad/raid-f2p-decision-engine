@echo off
title Raid F2P Windows -> Linux Mint Live Push Agent
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\push-to-linux.ps1"
pause
