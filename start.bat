@echo off
cd /d "%~dp0"
where git >nul 2>nul || (echo Install Git for Windows and reopen the terminal. & exit /b 1)
if not exist .venv\Scripts\python.exe call setup.bat
if errorlevel 1 exit /b 1
.venv\Scripts\python.exe app.py %*
if errorlevel 1 pause
