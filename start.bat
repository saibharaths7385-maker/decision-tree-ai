@echo off
cd /d "%~dp0"
where git >nul || goto fail
if not exist ".venv\Scripts\python.exe" python -m venv .venv || goto fail
".venv\Scripts\python.exe" -c "import flask, waitress" 2>nul || ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto fail
".venv\Scripts\python.exe" app.py %*
if errorlevel 1 goto fail
exit /b 0
:fail
echo Check Python 3.12, Git and your first-install connection.
pause
exit /b 1
