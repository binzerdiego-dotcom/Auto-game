@echo off
rem Startet Glanzinsel mit allen Spielen. Dieses Fenster offen lassen, solange du spielst.
title Glanzinsel
cd /d "%~dp0"
start "" http://127.0.0.1:8765/
python -m http.server 8765 --bind 127.0.0.1
if errorlevel 1 pause
