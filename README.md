# 전화 예약 자동화 프로젝트 | 하윤택

김캐디 매장 예약 확인 업무를 자동화한 과정을 소개하는 인터랙티브 포트폴리오입니다. 모의 전화 체험, 도입 과정, 비용 절감 계산기와 발표 모드를 제공합니다. 실제 전화 발신이나 예약 처리는 이루어지지 않습니다.

## Cloudflare Pages

GitHub 저장소를 연결하고 아래 설정으로 배포합니다.

| 항목 | 설정 |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `exit 0` |
| Build output directory | `dist` |
| Root directory | 기본값 (저장소 루트) |

별도의 패키지 설치나 환경 변수 설정이 필요하지 않습니다.

## 로컬 확인

저장소 루트에서 `python3 -m http.server 8000 --directory dist`를 실행한 뒤 브라우저로 http://localhost:8000 을 엽니다. 음성 안내는 브라우저와 기기의 한국어 음성 지원 여부에 따라 다릅니다.

## 라이선스

- [Pretendard](dist/pretendard-license.txt)
- [Lucide](dist/lucide-license.txt)
