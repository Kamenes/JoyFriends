@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Joy Friends needs Node.js 20 or newer.
  echo Install it from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)

if not exist ".env.local" (
  copy /y ".env.example" ".env.local" >nul
  echo Created .env.local. Add your iFlytek MaaS API key to enable real AI Friends chat.
  start "" notepad ".env.local"
  pause
)

start "Joy Friends Server" /b node server.mjs
powershell -NoProfile -Command "Start-Sleep -Milliseconds 800"
start "" "http://127.0.0.1:4888/"

echo Joy Friends is running at http://127.0.0.1:4888/
echo Keep this window open. Press Control-C to stop.
pause >nul
endlocal
