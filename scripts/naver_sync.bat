@echo off
rem Collect asking prices from Naver on this PC (Naver blocks Railway's cloud IP) and push them to Railway.
setlocal
cd /d "%~dp0.."
if exist ".venv\Scripts\python.exe" (
  set "PY=.venv\Scripts\python.exe"
) else (
  set "PY=..\..\..\.venv\Scripts\python.exe"
)
if not exist "logs" mkdir "logs"
"%PY%" -m server.naver_offers --all --push https://naverlandindex-production.up.railway.app >> "logs\naver_sync.log" 2>&1
