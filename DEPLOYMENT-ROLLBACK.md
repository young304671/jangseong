# 휴무일 기능 배포와 복구

운영 대상은 `young304671/jangseong`의 `main`, Vercel `jangseong` 프로젝트와 `https://www.jangseongcar.com`입니다. 기존 Vercel 환경변수는 수정하지 않습니다. DB 마이그레이션이나 Apps Script 배포 단계도 없습니다.

이번 기능 반영 직전 확인한 정상 버전:

- Git commit: `78db34b8dfdf9f3cc5976cb0aa27e2ec256f9002`
- Deployment: `dpl_9v1NZv87qyMCEUuDwy4iX495E1gy`
- 배포 URL: `https://jangseong-mtu6z0cbx-young304671-1556.vercel.app`
- Project: `prj_FD5hO1nU55xqfdwnZChxvhylRt1m`
- Team: `team_Nctrha1eFrbGW958dnuPlGZA`

배포 전 최신 `main`과 통합하고 빌드 후 `npm test`를 실행합니다. 기존 Google 저장기, 웹훅 adapter, 개인정보 정책, 접수 ID 검증과 행 포맷은 운영 버전과 동일한지 확인합니다. 예약/알림의 실제 외부 쓰기는 메모리 대역으로 검증합니다.

배포가 `READY`가 아니거나 배포 후 배너·달력·예약 API·기존 콘텐츠 검증에 실제 결함이 있으면 추가 배포를 중단하고 위 정상 deployment로 Vercel Instant Rollback을 요청합니다. rollback 대상은 프로젝트와 deployment ID가 일치하는지 확인해야 합니다. 사용자에게 복구 결과를 보고하고, 필요하면 휴무일 커밋만 Git revert합니다. DB나 Apps Script를 되돌리는 작업은 필요하지 않습니다.

배포 후 확인 명령:

```powershell
node scripts/check-production-holidays.cjs https://www.jangseongcar.com
```

이 명령은 유효한 예약을 전송하지 않습니다. 예약 API는 GET과 필수 항목이 없는 빈 JSON의 400 거절만 확인합니다. 관리자 메뉴는 실제 로그인 없이 브라우저 내 session 대역으로 배포된 UI를 검사합니다. 실제 관리자 로그인 후 쓰기 작업, 고객 예약 저장 및 이메일 발송은 실행하지 않습니다.

즉시 복구는 운영 도메인 연결을 이전 배포로 돌리며, Vercel 자동 도메인 할당이 일시 중지될 수 있습니다. 이후 정상 릴리스를 다시 진행할 때 대상 배포를 명시적으로 promote하고 운영 도메인을 확인합니다.
