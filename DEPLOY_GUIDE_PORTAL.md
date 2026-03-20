# 🚀 DoohPortal V2 Cloud Deployment Guide

`DoohPortal`을 오라클 클라우드 우분투 서버에 배포하는 최종 가이드입니다.

## 1. 파일 업로드
`d:\AntiGravity\DoohPortal` 폴더 전체를 서버의 `~/DoohPortal` 위치로 업로드해 주세요. (FileZilla 권장)

## 2. 서버 초기 세팅 (최초 1회)
SSH로 서버에 접속한 후 아래 명령어를 실행하여 환경을 구축합니다.
```bash
cd ~/DoohPortal
chmod +x setup_portal.sh
./setup_portal.sh
```

## 3. PM2로 포털 실행
서버가 꺼져도 계속 돌아가도록 봇으로 등록합니다.
```bash
# 봇 시작
pm2 start DoohPortalServer.py --name "dooh-portal" --interpreter python3

# 설정 저장 (재부팅 시 자동 시작)
pm2 save
```

## 4. 오라클 클라우드 방화벽 개방 (중요)
OCI 웹 콘솔에서 아래 포트를 열어주세요.
*   **Protocol**: `TCP`
*   **Port**: `5000`
*   **Source**: `0.0.0.0/0`

## 5. 접속 확인
브라우저에서 아래 주소로 접속합니다.
👉 **http://138.2.122.110:5000**

---
이제 진정한 통합 워크스페이스가 가동됩니다! 🦾💪🚀
