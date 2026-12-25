@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist .venv\Scripts\python.exe call setup.bat
if errorlevel 1 exit /b 1
.venv\Scripts\python.exe -m unittest -v || exit /b 1
.venv\Scripts\python.exe tools\check_release.py || exit /b 1
echo Verification finished. Check the test output for skipped cases.
