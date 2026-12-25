@echo off
cd /d "%~dp0"
where git >nul 2>nul || (echo Install Git for Windows and reopen the terminal. & exit /b 1)
where py >nul 2>nul || (echo Install the Python 3.12 launcher. & exit /b 1)
py -3.12 -m venv .venv || exit /b 1
.venv\Scripts\python.exe -m pip install -r requirements.txt || exit /b 1
echo Run start.bat to launch DecisionTrace.
