@echo off
rem Launch the Naver asking-price crawler desktop window without a console.
setlocal
cd /d "%~dp0.."
set "PYW="
if exist ".venv\Scripts\pythonw.exe" set "PYW=.venv\Scripts\pythonw.exe"
if not defined PYW if exist "..\..\..\.venv\Scripts\pythonw.exe" set "PYW=..\..\..\.venv\Scripts\pythonw.exe"
if not defined PYW (
  echo .venv 를 찾지 못했습니다. 먼저 프로젝트 루트에서 Python 가상환경을 만들어 주세요.
  pause
  exit /b 1
)
start "" "%PYW%" "naver_crawler.py"
