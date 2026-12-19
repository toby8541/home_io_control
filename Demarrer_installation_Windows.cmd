@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" scripts\install_io_gui.py
  if errorlevel 1 pause
  exit /b
)
where py >nul 2>nul
if not errorlevel 1 (
  py -3 scripts\install_io_gui.py
  if errorlevel 1 pause
  exit /b
)
where python >nul 2>nul
if errorlevel 1 (
  echo Python 3.12 avec Tkinter est requis. Voir docs\fr\demarrer-rc21.md
  pause
  exit /b 1
)
python scripts\install_io_gui.py
if errorlevel 1 pause
