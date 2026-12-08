@echo off
title F.O.C.U.S. RR PLANNER - Backup
cd /d "%~dp0"

set TS=%date:~10,4%%date:~4,2%%date:~7,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TS=%TS: =0%

if not exist "backups" mkdir backups

echo.
echo ========================================
echo   F.O.C.U.S. RR PLANNER - Backup
echo   Timestamp: %TS%
echo ========================================
echo.

if not exist "backups\src_%TS%" mkdir "backups\src_%TS%"
xcopy "src" "backups\src_%TS%\" /E /I /Q /Y >nul && echo   [OK] src  (folder)
copy "scripts\verify_engine.ts"  "backups\verify_engine_%TS%.ts"   >nul && echo   [OK] scripts\verify_engine.ts
copy "package.json"              "backups\package_%TS%.json"        >nul && echo   [OK] package.json
copy "vite.config.ts"            "backups\vite_config_%TS%.ts"      >nul && echo   [OK] vite.config.ts
copy "index.html"                "backups\index_%TS%.html"          >nul && echo   [OK] index.html
copy "start.bat"                 "backups\start_%TS%.bat"           >nul && echo   [OK] start.bat
copy "README.md"                 "backups\README_%TS%.md"           >nul && echo   [OK] README.md
copy "CLAUDE.md"                 "backups\CLAUDE_%TS%.md"           >nul && echo   [OK] CLAUDE.md
copy "guide\generate_cheatsheet.py" "backups\generate_cheatsheet_%TS%.py" >nul && echo   [OK] guide\generate_cheatsheet.py

echo.
echo   Backup complete -- saved to backups\
echo.
pause
