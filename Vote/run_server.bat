@echo off
chcp 65001 >nul
title Vote Station Server Launcher
setlocal

echo ==========================================
echo    Vote Station - Realtime Server
echo ==========================================
echo.

:: Check for Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python이 설치되어 있지 않습니다.
    echo https://www.python.org 에서 설치 후 다시 시도해주세요.
    pause
    exit /b
)

:: Install Dependencies
echo [1/3] 필수 라이브러리 체크 및 설치 중...
python -m pip install flask flask-cors >nul 2>&1
echo [OK] 라이브러리 준비 완료.

:: Get Local IP Address
echo [2/3] 접속 주소 생성 중...
set "MY_IP=localhost"
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0 ^| findstr 0.0.0.0') do (
    set "MY_IP=%%a"
    goto :found_ip
)
:found_ip

echo.
echo ==========================================
echo    서버가 곧 가동됩니다!
echo.
echo    접속 URL (반 전원 공유): http://%MY_IP%:5000
echo    현재 컴퓨터용 URL: http://localhost:5000
echo.
echo    *종료하려면 이 창을 닫으세요.
echo ==========================================
echo.

:: Start Server
echo [3/3] 서버 엔진 가동...
python server.py

pause
