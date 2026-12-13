# 배포·검증 기록 — geo.aidodo.kr (bitcard1-art/geo-aidodo)

## 2026-12-13 — 모바일 왼쪽 여백·에이전트 번호 정비 · 언어 드롭다운 통일 · 대표 전화 표기

- **모바일 여백(원인)**: `.hero-grid`가 `padding:66px 0 60px`로 `.container`의 가로 패딩을 덮어써 히어로 제목·리드·진단 폼이 화면 왼쪽 끝(0px)에 붙어 있었다. `padding-top`/`padding-bottom`만 쓰도록 고쳐 컨테이너 여백을 살렸고, ≤640px 컨테이너 20px·≤380px 18px, 러너 헤더/본문·에이전트 칸 패딩도 넉넉히 올렸다.
- **에이전트 번호**: 6개 실동작 에이전트를 `⑥③①④⑤⑦` 대신 **STEP 01~06**(실행 순서)으로 표시. 리포트 패널 표기도 `01`(기술)·`02·03`(AI 이해·빠진 정보)·`03`(질문)·`04·05`(처방)로 맞춤. 에이전트 줄 아래에 "주제 분석·인용 모니터링·콘텐츠 개선·전환 분석은 데이터가 쌓인 뒤 별도 단계" 한 줄(5개국어)을 병기해 번호가 빠진 것처럼 보이지 않게 했다. `llms.txt`·`llms-full.txt`도 STEP 표기로 통일.
- **언어 선택**: 데스크톱의 나열형 `KO EN JA VI ZH` 버튼을 없애고, 지구본 + 현재 언어 + 화살표 드롭다운(`.lang-pick`/`select#langSelect`) 하나로 데스크톱·모바일 통일.
- **연락처**: 푸터에 대표 전화 `02-1544-7668`(`tel:+82215447668`)을 이메일·홈페이지와 함께 표시.
- **KAMF 수치**: FAQ(화면·JSON-LD·5개국어)와 `llms.txt`/`llms-full.txt`의 디렉토리 안내를 **국내외 3,184,227곳 · 해외 95개 도시**(약 318만 곳)로 통일. 기존 `llms.txt`의 "해외 46개 도시" 표기 수정.
- 캐시 무효화: `?v=20261213c`(geo.css·i18n.js·geo.js).

### 검증 (Playwright · https://geo.aidodo.kr/ · 커밋 `92d6f6f`)

| 항목 | 1440×900 | 390×844 | 320×640 |
|---|---|---|---|
| 가로 넘침 | 0px | 0px | 0px |
| 콘솔 에러 | 0 | 0 | 0 |
| 헤더 요소 겹침 | 없음 | 없음 | 없음 |
| 히어로/본문 왼쪽 여백 | 24px(컨테이너) | 20px | 18px |
| 에이전트 번호 | STEP 01~06 | STEP 01~06 | STEP 01~06 |

- 실진단(라이브 API): `케이알시스` → **80/100 B** · 16항목 · 질문 5 · 처방 2~3 · 에이전트 6/6 완료 · 에러 0.
- 매장: `서울식당` → KAMF 카드 1 · 준비도 **35/100 D** · 7항목 · 좌우 41px 여백 · 넘침 0 · 에러 0.
- 언어 드롭다운: `EN` 선택 → `html lang=en`, h1·안내 문구 영어, `?lang=en` 반영(ko 복귀 시 쿼리 제거).
- 헤더 폭 1280/1120/1024/1001/760/560/430/360 전부 겹침 0 · 넘침 0.
- 5개국어(ko·en·ja·vi·zh) 390px: 언어 드롭다운 값·에이전트 안내 문구·FAQ KAMF 수치 모두 해당 언어로 출력, 넘침·에러 0.
- 스크린샷: `work/geo-shots/live-final/` (`home-1440|390(-top).png`, `audit-1440|390(-agents|-runner|-top).png`, `lang-en-390.png`, `store-390.png`, `audit-320.png`).

## 2026-12-13 — 상호명만 넣어도 공식 홈페이지·KAMF 매장 자동 매칭 (GEO API v1.1.0)

배포: `b2b-aidodo-api` Render 재배포(자동) → `/v1/geo/health` **version 1.1.0** 확인 · GitHub Pages `a3e4885`.

- **기업**: `sales_accounts`(61곳) `website` + 자사·플랫폼 도메인 목록에서 공식 URL 을 찾아 **자동으로 mode `url` 실측**하고 `resolution.message_ko` = "DB에서 공식 홈페이지(…)를 찾아 실측 진단했습니다."를 함께 돌려준다.
- **매장**: `kamf.aidodo.kr` 공개 디렉토리(256개 시·군·구·해외 81개 도시)를 이름으로 조회해 `directory_matches`(상호·주소·업종·지역·동·좌표·KAMF 링크·동의 여부·홈페이지 유무)를 반환. 홈페이지가 없는 매장은 `kamf_readiness` 7항목(매장 정보 20·디렉토리 15·동의 20·홈페이지 15·메뉴 10·영업시간 10·예약 10)으로 리포트.
- **UI**: `#foundBox`(공식 홈페이지 배너 / KAMF 매장 카드) + `#readinessPanel`(준비도 체크리스트). 점수 링이 비어 있던 자리에 KAMF 준비도를 표시. 5개국어 문구(`found.*`·`readiness.*`·`summary.kamf`), 히어로·FAQ a4 문구 갱신.
- **총매장 수**: `KAMF_TOTAL_DIRECTORY_STORES` 2967607 → **3148550** (국내 2,753,778 + 해외 394,772). `/v1/kamf/stats` 라이브 확인.

### 검증 (Playwright · https://geo.aidodo.kr/)

| 입력 | 1440×900 | 390×844 | 320×640 | 결과 |
|---|---|---|---|---|
| `케이알시스` (기업) | 카드 1 | 카드 1 | 카드 1 | 공식 URL 배너 `https://www.krsys.net/` · **80/100 B** · 넘침 0 · 에러 0 |
| `서울식당` (매장) | 카드 1 + 준비도 | 카드 1 + 준비도 | 카드 1 + 준비도 | `전북특별자치도 익산시 동서로33길 76` · 음식/주점 · 미동의 · **준비도 35/100 D** · 넘침 0 · 에러 0 |
| `익산 카페` (지역+이름) | 카드 5 | 카드 5 | 카드 5 | 첫 카드 `카페봄`(동서로41길 44) · 준비도 표시 · 넘침 0 · 에러 0 |
| `https://www.krsys.net` (URL) | — | — | — | mode `url` · 80/100 · `resolution` 없음(입력 그대로 실측) |
| 5개국어 `서울식당` (en·ja·vi·zh, 390px) | — | 카드 1 | — | 카드·요약 문구 각 언어로 출력 · 넘침 0 · 에러 0 |

- 스크린샷: `work/geo-shots/live-name/` (`krsys-*-found.png` · `seoul-*-found.png` · `seoul-*-readiness.png` · `iksan-*-found.png` · 전체 페이지 `*-ko-390.png` 등).
- API 직접 확인: `POST /v1/geo/audit {"url_or_name":"서울식당"}` → `directory_matches[0].address` = 전북특별자치도 익산시 동서로33길 76, `kamf_readiness.value` 35, `ai.understanding` = "KAMF 매장 디렉토리에 등록된 매장…(사장님 동의: 미동의)".

### 커밋

- `a3e4885` polish(geo): 매장 매칭 카드 최대 6곳
- `b99cb32` feat(geo): 상호만 입력해도 기업 DB·KAMF 디렉토리에서 공식 홈페이지·매장 카드·준비도 리포트 (5개국어)
- API: `40fb21c` feat(geo): 상호만으로 공식 홈페이지·KAMF 매장 자동 매칭 — DB 도메인·디렉토리 조회, 매장 준비도, 총매장 3148550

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

## 2026-12-13 — AI 고객센터 임베드 챗봇 (cs.aidodo.kr)

- `index.html` 끝에 한 줄: `<script src="https://cs.aidodo.kr/widget.js" data-site="geo" defer></script>` — 우측 하단 「AI 상담」 → GEO 상담 AI(11) 인사 → 상담 접수·전체 화면(`https://cs.aidodo.kr/?site=geo`).
- 라이브 검증(Playwright 1440×900 · 390×844): 위젯 노출·전담 에이전트 인사말·콘솔 에러 0·페이지 오류 0·가로 넘침 0px(`scrollWidth == innerWidth`).
- 스크린샷: `work/cs-aidodo/.qa/embed8/geo-*.png`
