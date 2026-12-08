@echo off
title F.O.C.U.S. RR PLANNER
cd /d "%~dp0"

echo.
echo ========================================
echo   F.O.C.U.S. RR PLANNER  (port 8142)
echo   Jachbit 2026
echo ========================================
echo.

if not exist "docs\index.html" (
    echo  Building the page ^(first run only^)...
    call npm install --no-audit --no-fund
    call npm run build
    echo.
)

echo  Serving http://localhost:8142  - no server code, no credentials.
echo  After changing src\, run:  npm run build
echo  Press Ctrl+C to stop.
echo.
start /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8142"
python -m http.server 8142 --directory docs
pause
