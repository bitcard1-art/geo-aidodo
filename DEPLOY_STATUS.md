# 배포·검증 기록 — geo.aidodo.kr (bitcard1-art/geo-aidodo)

## 2026-12-13 — AIDODO GEO 허브 개설 (9번째 사이트)

- **저장소**: `bitcard1-art/geo-aidodo` (public) · GitHub Pages `main` / root · CNAME `geo.aidodo.kr` · 인증서 **approved**.
- **도메인**: `geo.aidodo.kr` CNAME → `bitcard1-art.github.io` (DNS 기존 등록분 확인 — Cloudflare DoH CNAME 조회로 실측). HTTPS 200.
- **페이지 구성**(단일 페이지 · 5개국어):
  1. 히어로 + 무료 AI 검색 진단기(주소/상호 + 업종 칩 3종) — 6개 에이전트 진행 표시
  2. 실측 리포트 — 점수 링(conic)·등급·16항목 체크표·AI가 이해한 것·빠진 정보·예상 질문 5+초안·개선 처방·근거 검증 줄
  3. GEO 자산 자동 생성 — llms.txt / JSON-LD / AI FAQ 탭, 복사·다운로드
  4. 왜 GEO(3카드) · 요금 5플랜(무료·29,900·59,000·290,000·별도) · 다음 단계(업종별 3카드) · 생태계 10링크 · FAQ 5 · 푸터
  5. JSON-LD: Organization · WebSite · Service(offers 5) · FAQPage(5) — 페이지 본문과 같은 내용
- **자체 GEO 파일**: `robots.txt`(AI 크롤러 10종 명시 허용 + Sitemap) · `sitemap.xml`(hreflang 6) · `llms.txt` · `llms-full.txt`(8절·점수표·API·MCP).
- **언어**: `?lang=ko|en|ja|vi|zh` + 헤더 토글(≤560px에서는 select). 문구는 `assets/i18n.js`(5개 언어), 리포트·자산은 API가 요청 언어로 생성.
- **계정**: `cloud.aidodo.kr/assets/account-widget.js` 위젯(`data-site="geo"`), 430px 이하 라벨 유지 보정 포함.
- **신청 동선**: 플랜 카드 → 신청 다이얼로그(상호·이름·이메일·전화·요청·동의) → `POST /v1/geo/lead` → AIDODO 문의 원장/관리자 영업 보드. **이 화면에서 결제 없음·메일 자동 발송 없음.**

### 검증 (Playwright · https://geo.aidodo.kr/)

| 항목 | 1440×900 | 1024×768 | 390×844 | 320×640 |
|---|---|---|---|---|
| 가로 넘침 | 0px | 0px | 0px | 0px |
| 콘솔 에러 | 0 | 0 | 0 | 0 |
| 플랜 카드 | 5 | 5 | 5 | 5 |
| 에이전트 칸 | 6 | 6 | 6 | 6 |

- **5개국어**: ko·en·ja·vi·zh 각각 `html lang`·h1·플랜 5·에이전트 6 확인, 넘침 0·에러 0.
- **실제 진단(데스크톱)**: `https://geo.aidodo.kr` → **100/100 A**, 16항목 전부 통과, 질문 5·처방 3, 에이전트 tech·extract·questions·content·verify·i18n 모두 `ok`, 콘솔 에러 0.
- **자산 생성**: llms.txt 1,343바이트 · JSON-LD(Organization + FAQPage) · AI FAQ 탭 전환 확인.
- **취약 사례**: `https://www.krsys.net` → **80/100 B** (JSON-LD FAQ·H1·본문·연락처 감점, 사유 표시) · `https://kamf.aidodo.kr` → **84/100 B** · `https://showcase.aidodo.kr` → **90/100 A**.
- **상호만 입력**(`서울식당`) → 점수 `—`, 경고 "실제 주소가 입력되지 않아 실측 점수는 없습니다" 표시, 질문 5·처방 3.
- **신청 다이얼로그**: 플랜 `store` → 다이얼로그 open · 플랜명 "소상공인 GEO" 확인(제출은 하지 않음).
- **모바일 진단**: 390px에서 `kamf.aidodo.kr` 진단 → 84/100, 문서 폭 390 = 뷰포트 390(넘침 0).

### 커밋

- `bbe8f27` feat(geo): geo.aidodo.kr — AI 검색 실측 진단 허브 (5개국어·6개 에이전트·llms.txt/JSON-LD 생성·요금·신청)
- `4cec009` fix(geo): 좁은 화면 헤더 — 560px 이하 언어 선택·계정 접기, 가로 넘침 제거
- `8dee6e0` fix(geo): 헤더 계정 링크 중복 제거 — 드로어에서만 표시
- `7ef9f8f` polish(geo): 실측 체크 항목 — 항목명과 상세를 두 줄로 나눠 읽기 쉽게

### 대표 허브 연결 (aidodo.kr)

- `index.html` 목적별 카드 **9번**(AIDODO GEO), 플랫폼 지도 카드 **9번**(라이브), Organization `sameAs`, ItemList position 9, 푸터 바로가기 링크.
- `assets/i18n.js` 5개국어: `purpose.c9.*` · `plat.n9` · `plat.p9.*` · `purpose.lead`(아홉 곳) · `plat.eyebrow`(아홉 개의 문) · `nav.platforms`(플랫폼 9).
- 검증: aidodo.kr 1440/390 — 목적 카드 9·플랫폼 카드 9·geo 링크 4·넘침 0·콘솔 에러 0, EN 문구("All nine share one AIDODO account") 확인.

### 남은 일

- MCP Registry 항목(`kr.aidodo/aidodo-mcp`)은 v1.0.0으로 게시되어 있다 — v1.1.0 설명·툴 목록 갱신은 별도 절차(사용자 승인 필요).
- GEO 2차 에이전트 4종(② 주제 분석·⑧ 인용 모니터링·⑨ 콘텐츠 개선·⑩ 전환 분석)은 데이터가 쌓인 뒤.
- 구독 결제(29,900원~)는 AIDODO Pay 연동 전까지 접수만 받는다.
