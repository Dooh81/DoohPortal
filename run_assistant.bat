@echo off
title Dooh Portal Master Loader
echo [1/2] Launching Dooh Portal Master Server...
start /b python "%~dp0DoohPortalServer.py"
echo.
echo [2/2] Connecting to http://localhost:5000...
timeout /t 3 /nobreak > nul
start http://localhost:5000
echo.
echo ========================================
echo Dooh Portal is ACTIVE!
echo All tools (Lot, Random, Vote, TeamMatching)
echo are now integrated and running.
echo ========================================
pause
