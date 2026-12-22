# Day 14 V0.2.5 최종 릴리스 안내

## Windows 실행

Node.js 22.13 이상을 설치하고 프로젝트 폴더에서 실행합니다.

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
node --test
npm.cmd run check:multiplayer
npm.cmd start
```

브라우저에서 http://127.0.0.1:8080/ 에 접속합니다. 온라인 1:1은 두 창에서 방 생성, 참가, 준비, 시작 순서로 확인합니다. 계정은 테스트용 비밀번호를 사용합니다. 서버 종료는 Ctrl+C입니다.

## 배포 파일 만들기

```powershell
npm.cmd run build:release
```

release 폴더에 버전 ZIP과 SHA-256 파일이 생성됩니다. ZIP에는 소스, 잠금 파일, 테스트, 문서가 들어갑니다. 데이터베이스, 환경 파일, node_modules는 포함하지 않습니다. 동일한 소스에서 생성한 ZIP은 동일한 바이트를 갖습니다.

ZIP을 새 폴더에 풀고 위 실행 절차를 따릅니다. 배포 전 SHA-256을 확인하려면 `Get-FileHash .\release\BOMBLINK_V0.2.5.zip -Algorithm SHA256`을 실행합니다.

## 배포 범위

현재 서버는 기본적으로 로컬에만 바인딩됩니다. 인터넷 공개 운영에는 HTTPS/WSS, 호스팅, 계정 보안 및 운영 검증이 추가로 필요합니다. 기존 정적 공개 사이트에는 온라인 서버 기능이 자동 반영되지 않습니다. 8인 단일 경기와 재접속은 지원하지 않습니다.
