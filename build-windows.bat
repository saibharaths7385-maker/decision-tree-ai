@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where git >nul 2>nul || (echo Install Git for Windows first. & exit /b 1)
where py >nul 2>nul || (echo Install Python 3.12 with its launcher. & exit /b 1)
py -3.12 -m venv .venv-build || exit /b 1
.venv-build\Scripts\python.exe -m pip install -r requirements-build.txt || exit /b 1
.venv-build\Scripts\python.exe tools\build_release.py || exit /b 1
echo See dist for the verified package and checksum.
