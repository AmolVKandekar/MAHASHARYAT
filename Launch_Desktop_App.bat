@echo off
title MAHASHARYAT — Desktop App Launcher
cd /d "%~dp0"

echo [MAHASHARYAT] Checking offline build...
if not exist "dist\index.html" (
  echo Building production bundle...
  call npm run build
)

echo [MAHASHARYAT] Starting local offline game server on port 4173...
start /B "" cmd /c "npx vite preview --host 127.0.0.1 --port 4173 --strictPort >nul 2>&1"

timeout /t 2 /nobreak >nul

set "URL=http://127.0.0.1:4173/"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=%URL% --window-size=1366,780 --autoplay-policy=no-user-gesture-required
  goto :eof
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=%URL% --window-size=1366,780 --autoplay-policy=no-user-gesture-required
  goto :eof
)
start "" %URL%
