@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installer Node.js 22 ou plus recent.
  pause
  exit /b 1
)
echo Simulation Home IO Control - aucun appareil reel connecte.
echo Ouvrir http://127.0.0.1:8765 dans votre navigateur.
echo Appuyer sur Ctrl+C pour arreter le simulateur.
node tests\browser\mock-esphome.mjs
if errorlevel 1 pause
