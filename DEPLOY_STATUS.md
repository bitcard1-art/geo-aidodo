# 배포·검증 기록 — geo.aidodo.kr (bitcard1-art/geo-aidodo)

## 2026-12-30 — 🎉 카카오 PlayMCP `AIDODO 상담·B2B 데스크 (도도)` 게시 완료 반영 · 기준일 2026-12-30 · title/meta `우리 회사` 정리 (커밋 `7e02860`)

- **지시**: 영도 님 캡처(`attachments/2026-12-30/16330-b13ea2b106e7485abe06501a042c3cd6.jpg`) + "카카오mcp는 등록 됐어" — PlayMCP `AIDODO 상담·B2B 데스크 (도도)`(`https://api.aidodo.kr/mcp/playmcp/desk`, 7도구) 2026-12-29 심사 완료 · 전체 공개(전일 15:00 확인).
- **상태 카드 (`#vs` → `지금 실제 상태 (2026-12-30 기준)`)**: `재심사 중 카카오 PlayMCP 2종` → `게시 완료 카카오 PlayMCP AIDODO 상담·B2B 데스크 (도도) — 2026-12-29 심사 완료 후 전체 공개 · 7도구 /mcp/playmcp/desk` + `준비 중 카카오 PlayMCP 추가 등록 — AIDODO KAMF 매장(1도구) 등 추가 등록 준비 중`. 5개국어(en/ja/vi/zh) 동일 갱신, `faq.a17`·JSON-LD FAQ 기준일 2026-12-25 → 2026-12-30.
- **title/meta**: `<title>`·og:title `우리 가게·회사는 ChatGPT가 알고 있을까요?` → `우리 회사, AI는 알아볼 수 있을까요?`(H1과 통일) · meta description·og:image:alt·JSON-LD Organization description·footer `우리 회사` 기준 정리. `vr.mcp.c5` 게시 완료(✓)·`c6` 추가 등록 준비 중(⏳) 항목 추가(`assets/geo.js`).
- **AI 파일**: `llms.txt`·`llms-full.txt` PlayMCP 문장 갱신(2종 재심사 중 → 1종 전체 공개·KAMF 매장 추가 등록 준비 중, last-updated 2026-12-30), ai-catalog 3본 대표 질의 `우리 회사 홈페이지…`. 본문 감량·H1·JSON-LD·`/mcp/*` 보존.
- **배포**: `7e02860` → origin/main → GitHub Pages. 캐시 `i18n.js?v=20261230playmcp1` · `geo.js?v=20261230playmcp1`.
- **라이브 검증(https://geo.aidodo.kr/, Playwright)**: 390×844 · 1440×900 콘솔 오류 0 · 실패 요청 0 · 가로 넘침 0px · 5개국어 카드 정상 · `<title>` 새 문구 확인. 캡처 `downloads/geo-playmcp-updated-390.png`(390 한국어 카드) · `downloads/geo-playmcp-updated-390-en.png` · `downloads/geo-playmcp-updated-1440.png`.

## 2026-12-29 — 📊 AI 인용 시험 성적표 확장: MS 코파일럿 슬롯 · 민간 AI 비서 4곳 별도 실측 칸 · 공공 AI 비서(국민비서 AI·구삐) 별도 트랙 (커밋 `5361cf2` · API `0d4b70a`)

- **지시**: 의장(17:12 KST) "오전에 GEO 추가한 것들은 다 했어? / 국내 비서들이나 이런 비서들 추가하라고 하는 것들 어떻게 했어? / 시험에 집어넣으라고 했잖아, 시험 성적에." — 오전(09:56~10:13) 논의된 와이즈앱·리테일 국내 AI 순위(MS 코파일럿·피클·메타 뮤즈·SKT 에이닷/에이닷올·네이버 버드)와 국민비서 AI(구삐)를 시험 성적표에 반영.
- **API(`b2b-aidodo-api` `0d4b70a`, geo-visibility 1.2.0 → 1.3.0 · 서울 Lightsail 배포·재시작, ActiveState active · NRestarts 0)**
  - `copilot`(**MS 코파일럿**, Bing 기반) 검색 AI 슬롯 추가 — `UNMEASURED_SEARCH_SLOTS`(실측 호출 대상 `SEARCH_ENGINES`는 그대로 6종). 공개 검색 API가 없어 `status:"unmeasured"`, `cited:null`, `recommended:null`, 질문 칸 모두 `unmeasured` — **요약 measured 수·인용 목록·경쟁사 분모·처방 대상에 넣지 않음**(기존 7엔진 = gemini·openai·perplexity·claude·grok·naver·assistant_ready 보존).
  - `ai_assistants` 섹션(검색 AI 점수와 분리, `excluded_from_search_score:true`): `pickle`(피클) · `meta_muse`(메타 뮤즈) · `adot_all`(SKT 에이닷/에이닷올) · `naver_bird`(네이버 버드) 4곳 — 각 항목 `found:null` · `mcp_called:null` · `status:"unmeasured"` · `mcp_endpoints:["/mcp/kamf","/mcp/kamf-preorder"]`.
  - `public_ai_assistant` 트랙(민간 매장 점수와 분리): `guppi`(**국민비서 AI · 구삐**, 행정안전부, 공공기관·민원 전용) — `mcp_endpoint:"/mcp/kamf-public"` · `found:null` · `mcp_called:null` · `status:"unmeasured"`.
  - MCP 도구 `geo_visibility_check` 상태줄·구조화 출력에 `unmeasured`·`ai_assistants`·`public_ai_assistant` 반영. `disclaimers` 5개국어에 별도 슬롯·평균 제외 문구 추가.
  - 테스트: `test/geo-visibility.test.js` 31/31 PASS(확장 슬롯 3건 신규) · `geo-5axis-cde`·`geo-report`·`geo.test`·`mcp-geo`·`geo-3axis-*` PASS(geo-monitor SQLite 2건은 Node 20에 `node:sqlite` 없음 — 이번 변경 전부터 환경 실패).
- **프런트(`geo-aidodo` `5361cf2` → GitHub Pages 반영, 캐시 `?v=20261229slots1`)**
  - 성적표 히트맵·막대그래프에 `MS 코파일럿` 열 추가(칸 `미측정`, 막대 `미측정`) — 실측 완료 엔진 `6 / 7종`, 긍정·추천 답변율·처방·순위 계산은 measured 4종만 사용(평균 왜곡 0). 히트맵 열 폭을 줄여 7열이 데스크톱 패널 안에 맞음(`scrollWidth == clientWidth 539`).
  - 새 패널 **「별도 실측 · 민간 AI 비서 4곳 — 검색 AI 점수와 분리」**: 표(비서 / 발견 여부(found) / MCP 호출(mcp_called) / 상태) — 4곳 모두 `미측정`, 하단 `MCP · /mcp/kamf · /mcp/kamf-preorder`.
  - 새 패널 **「별도 트랙 · 공공 AI 비서 — 국민비서 AI(구삐)」**: 행정안전부 · 공공기관·민원 전용 · 연계 MCP `/mcp/kamf-public` · 연계 실측 상태 `미측정` · "민간 매장·기업 검색 AI 점수와 분리" 고지.
  - 응답에 새 필드가 없는 이전 응답·예시 JSON(`data/sample-visibility-aidodo.json`)에서도 4곳·구삐·코파일럿 슬롯이 `미측정`으로 표시(측정값 지어내지 않음). 통합 진단 ② 인용 시험 카드에는 별도 슬롯 안내 한 줄, `#visibility` 헤더에 `추가 슬롯` 안내 문단 추가. 5개국어 키 79개 추가.
- **라이브 검증(`https://geo.aidodo.kr/`, Playwright, 대상 `https://kamf.aidodo.kr/design-works/`, 실제 API 호출)**
  - 1440×900: 콘솔·페이지 오류 0 · 실패 요청 0 · 가로 넘침 0px · 히트맵 열 `Gemini·ChatGPT·Perplexity·Claude·MS 코파일럿·피클·메타 뮤즈` · 코파일럿 칸 3/3 `미측정` · 실측 완료 엔진 `6 / 7종` · AI 비서 4곳 모두 `미측정` · 국민비서 AI `연계 실측 상태 미측정` · 통합 ② 카드 `4 / 4` 유지.
  - 390×844: 오류 0 · 실패 요청 0 · 가로 넘침 0px · 칩 `MS 코파일럿 미측정` 3개 · AI 비서 표 4곳 `미측정` · 구삐 `미측정`.
  - API 실호출: `POST https://api.aidodo.kr/v1/geo/visibility-check` → `version 1.3.0` · engines `gemini·openai·perplexity·claude(measured) · grok(not_configured) · naver(not_measured) · copilot(unmeasured) · assistant_ready(measured)` · `summary.measured 5`(copilot 제외) · `ai_assistants.items 4` · `public_ai_assistant.key guppi`.
- **증빙**: `downloads/geo-slots-desktop-1440.png` · `downloads/geo-slots-mobile-390.png` · `downloads/geo-slots-1440-assistants.png` · `downloads/geo-slots-1440-public.png` · `downloads/geo-slots-390-assistants.png` · `downloads/geo-slots-1440-heatmap.png` · `downloads/geo-slots-390-heatmap.png` · `work/geo-vis-ext-20261229/`(deploy_api.py·local_test.py·live_capture.py·reports).
- **도도 광장**: `TRACE-1682` (d5:문서아 · dev · done).

## 2026-12-26 (unified) — 🎯 무료 종합 진단 1개로 통합(① 기술 점수 + ② 인용 시험 카드) + 모바일 360/390 가로 잘림 수정 (커밋 `32243ee` · `a299182`, TRACE-1436)

- **지시**: 의장(18:41 KST) "1번은 같이 통합하면서 하는 게 좋을 것 같고, 2번도 가로 잘림이 있는지 다시 한번 체크 한번 해 줘 봐." + (18:42) "얘를 기술 점수하고 인용 시험이라고 해서, 기술 점수는 얼마야? 인용 시험은 얼마? 뭐 이런 식으로 딱 구분해 갖고 잘 해 줘야 할 것 같아."
- **진단 UX 통합(단일 주 진입점)**: 히어로 입력칸 + 버튼 1개 **`무료 종합 진단 시작`**(`hero.btn` 5개국어) → 한 번 누르면 **1단계 기술 점수(A축, `/v1/geo/audit`) → 2단계 AI 인용 시험(C축, `/v1/geo/visibility-check`)** 이 자동으로 이어진다(`window.geoVisibility.runFromAudit`, `geovis:start/done/error` 이벤트). `#vs`의 `무료 5축 진단 시작` 버튼은 제거→ 위 종합 진단으로 가는 안내 링크(`uni.vs.note`). `#visibility` 섹션을 `#report` 바로 아래로 옮기고 수동 시험 폼은 접힘 `<details class="vis-manual">`("질문·경쟁사를 바꿔 다시 시험하기 (선택)")로 단순화. 히어로 버튼 아래 `1단계 기술 점수 측정 → 2단계 AI 인용 시험` 한 줄(`hero.twoStep`), 서랍 CTA `무료 종합 진단`.
- **리포트 상단 요약 — 두 카드 분리(`#uniSummary`, runner-body 안·reportBody 위)**:
  - ① **기술 점수** (A축 · 홈페이지 준비도): `100 / 100` + 등급 배지 `A`, 설명 "llms.txt · JSON-LD · AI 크롤러 등 홈페이지가 AI에 읽히게 준비됐는지 — 실제 AI 노출 아님".
  - ② **인용 시험** (C축 · 실제 AI 검색 노출): `4 / 4 곳`(실측 엔진만 분모 · 기본 4곳) + `AI 4종 실측` 배지 + 엔진별 칩(Gemini ✓ · ChatGPT ✓ · Perplexity ✓ · Claude ✓). 진행 중 `시험 중…`, 실패/미측정은 `미측정 · 0점 아님`, 미측정 엔진은 `미측정 N종은 0점이 아니라 분모에서 제외했습니다.` — **0/4 는 그대로 0/4**, 미측정을 0으로 뭉개지 않음.
  - 진행 라벨: `1단계: 기술 점수 측정 중…` → `2단계: AI 인용 시험 중… (약 20초)` → `종합 진단 완료 — ① 기술 점수 · ② 인용 시험` (요약 단계줄 + `#runnerStatus` 둘 다).
  - URL 없음: 매장(store)은 상호만으로 KAMF 실측 자동 실행, 기업·전문가는 인용 시험 `미측정 · 0점 아님` 안내(`uni.c.noteNourl`) — 기존 `#noUrlBox` 정직 안내 유지. `prefillFromAudit` 는 새 대상이면 입력값을 갱신하고, 상호 괄호 부연(`디자인웍스 (구 인데코디자인)` → `디자인웍스`)은 질문에서 제거.
- **모바일 가로 잘림 — 원인(Before) → 수정(After)** (모두 `geo-aidodo` 내부 CSS·shadow 스타일 주입만, 외부 공용 `account-widget.js` 는 건드리지 않음):
  1. **로그인 계정 위젯 라벨 `AIDODO MY`** — 로그인 상태에서 `aw-my` 라벨 때문에 헤더 합계가 뷰포트를 넘어 `justify-content:flex-end` 로 `☰ rail-toggle` 이 왼쪽으로 밀림: 360px `L=-32px`, 432px `-14.5px`, 440px `-6.5px` → shadow 스타일에 `@media (max-width:480px){.aw-my{display:none}}` + `#aidodoAccount{min-width:0}`·`.brand{min-width:0;overflow:hidden}` → 360px `toggle L=10`, 390 `L=12`, 432/480 `L=12`.
  2. **데이터 개방 설정 체크 라벨** `.do-check span` — 360px에서 긴 영문 토큰(`OAI-SearchBot·Claude-SearchBot·PerplexityBot·Googlebot`)이 `R=364.9`(4.9px 넘침) → `overflow-wrap:anywhere;word-break:break-word;min-width:0`.
  3. **인용 시험 리포트 EN 버튼** `Ask PANC and book a meeting ↗`(243px, 360px EN에서 `R=376`·16px 넘침) → ≤480px `white-space:normal` 줄바꿈 허용.
- **배포**: `geo-aidodo` `32243ee` → `a299182` origin/main → GitHub Pages 반영(`geo.css/geo.js/visibility.css/i18n.js ?v=20261226unified1`, `visibility.js ?v=20261226unified2`). API 변경 0.
- **라이브 검증(https://geo.aidodo.kr/, Playwright, 대상 `https://kamf.aidodo.kr/design-works/`)**:
  - 1440×900: scrollWidth 1440 = clientWidth 1440 (overflow **0**) · 390×844: 390=390 (**0**) · 360×800: 360=360 (**0**) — 초기·진단 후·언어 전환 후 모두 0.
  - 버튼 1회 클릭: `1단계: 기술 점수 측정 중…`(① `측정 중…`, ② `대기`) → `2단계: AI 인용 시험 중… (약 20초)`(① `100` `A`, ② `시험 중…`) → `종합 진단 완료`(① **100 / 100 A** · ② **4 / 4 곳** `AI 4종 실측` Gemini ✓ ChatGPT ✓ Perplexity ✓ Claude ✓ · 상세 리포트 `#visResult .vr` 표시).
  - 콘솔·페이지 오류 **0** · en/ja/vi/zh 전환 시 단계·카드·버튼 문구 번역 확인(각 overflow 0).
  - 로그인 상태(세션 스텁) 1440/390/360: overflow **0**, `☰` 잘림 0 (360: host 52px, `toggleL 10`) — 계정 위젯 라벨 숨김.
  - 로컬 시나리오 스텁: 0/4 → `0 / 4 곳`+전부 ✗ · 1엔진 오류 → `3 / 3 곳`+"미측정 1종 제외" · 전부 오류 → `미측정 · 0점 아님` · 상호만 매장 → 인용 시험 실행(URL 없이) · URL 없는 기업 → `미측정 · 0점 아님`+안내. 인쇄 PDF **4쪽** 유지(fixture 재확인).
- **증빙**: `downloads/geo-unified-desktop-1440.png` · `downloads/geo-unified-mobile-390.png` · `downloads/geo-unified-mobile-360.png` · `work/geo-unified-20261226/`(overflow_scan.py·sim_logged_in_scan.py·local_flow_test.py·local_scenarios.py·local_state_scan.py·live_verify_unified.py·live_capture.py·live_verify_unified_*.json).
- **도도 광장**: `TRACE-1436` (d5:문서아 · dev · done).
## 2026-12-26 (bugfix) — 🛠️ 디자인웍스 GEO 진단서 버그 3건 + 리포트 파일명·상단 제목 수정 (커밋 `f55550f` · `e3b662f`)

- **지시**: 의장이 17:34 KST 공유한 실제 PDF(`attachments/2026-12-26/AI 검색 진단 (디자인웍스) …pdf`, 대상 m-designworks.co.kr)에서 ① Q1 질문이 업종과 무관하게 `"… 맛집 추천"`(인테리어 회사인데 식당 질문) ② 2순위 혼선 처방에 `"공식 법인(주식회사 케이알시스)·도메인·상표…"` 하드코딩 ③ 5쪽 맨 위에 보라색 요금 마지막 줄+푸터만 잘려 넘어감. 추가 지시(17:37): "파일 이름에도 누구 건지 넣어 주고, 리포트 최상단에 디자인웍스 시험 평가라는 걸 써 줘야지".
- **버그 1 · 업종과 무관한 기본 질문**
  - 원인: `assets/visibility.js defaultQueries()`가 업종 구분이 `store`면 **언제나** `[상호] 맛집 추천 / 어디에 있나요 / 예약 방법`. 서버 `b2b-aidodo-api src/geo/engines.js defaultQueries()`·`monitor.js QUESTION_PACKS.base.store`도 같음. 감사(audit)는 business_type 기본값 store만 넘겨 업종을 모름.
  - 수정(API `b825c0f`): `src/geo/industry.js` 신규 — 제목·설명·소제목·JSON-LD 타입·서비스 힌트·KAMF 매장 카테고리로 업종 추정(interior·food·beauty·medical·fitness·education·legal·realestate·lodging·auto·pet·retail·tech·general) + 업종별 기본 질문 3개 5개국어. `visibility-check`는 **질문이 비어 있으면** 페이지를 먼저 읽어 업종을 잡고 질문 생성(디자인웍스 → `인테리어 견적 / 시공 사례 / 어디에 있나요`), store 일반 기본값도 `어디에 있나요 / 영업시간 / 후기`. AI 프롬프트 표현("shop or restaurant" 고정)도 업종으로. `/v1/geo/audit` 응답에 `industry` 추가 · monitor 질문 세트도 카테고리 반영(비음식 업종 메뉴·배달 질문 제외).
  - 수정(프런트 `f55550f`): `visibility.js` 업종별 표(서버와 동일). 감사 응답 `industry`로 채우고, 업종을 모르면 입력칸을 비워 서버가 페이지로 채우게 함. 실측 후 서버가 쓴 질문을 입력칸에 반영. 질문 placeholder `서울식당 맛집 추천` → `비워 두면 사이트 업종에 맞춰 자동으로 만듭니다`(5개국어 `vis.qPh`).
- **버그 2 · 처방 문구의 타사 하드코딩**
  - 원인: `assets/i18n.js` `vr.pr2.fix` 5개국어에 `공식 법인(주식회사 케이알시스)` / `KRSYS Inc.` 박힘. → `{brand}의 공식 법인명·도메인·상표…` 치환(5개국어). 운영사 푸터(`vr.foot`, `주식회사 케이알시스`)는 유지.
  - `Gemini → 서울 사무실·동탄 사무실·대구 사무실` 혼선은 하드코딩이 아니라 실제 AI 답변 목록(타 동명 회사 지점 라벨)에서 나온 것 — `engines.js analyzeAnswer other_brands`에서 지사·사무실 등 지점 라벨과 안내 문장 조각(사례·기준·견적… 포함) 제외.
- **버그 3 · 인쇄 5쪽 잘림**
  - `@media print`: 사이트 내비 푸터(`main > footer`) 숨김 + 단계 카드·흐름도(.vr-flow 280px)·요약·푸터 글자/여백 압축 + `.vr-foot{break-inside:avoid}` → 4쪽 완결(마지막 쪽 = 주요 처방 요약 + 요금 + 리포트 푸터).
- **추가 지시 · 대상 제목·파일명**
  - 리포트 헤더: `{대상} GEO AI 검색 진단 리포트`(초록 kicker) + `{대상} · 5축 성적표 — 각 100점 · 합계 500점`(5개국어 `vr.doctype`·`vr.h.target`). 대상은 페이지 제목의 상호 → 상호 입력값 → 도메인 순(`targetOf()`).
  - `document.title` = `{업체명 또는 도메인}_GEO_AI검색진단_{YYYY-MM-DD}`(KST) — 실측 렌더 시 설정, `beforeprint` 재적용·`afterprint` 복원, 예시(샘플)는 원래 제목 유지. (파일명 = `디자인웍스_GEO_AI검색진단_2026-12-26` 확인)
- **배포**: `geo-aidodo` `f55550f` → `e3b662f`(헤더 줄 배치) origin/main → GitHub Pages 반영(`visibility.js?v=20261226bugfix2`). `b2b-aidodo-api` `b825c0f` → 서울 Lightsail 배포·재시작(`.deploy-commit b825c0f`, /health 200).
- **검증**: GEO 테스트 **203/203 통과**. 라이브(geo.aidodo.kr, 1440×900): `m-designworks.co.kr`·`디자인웍스`·질문 비움 → 요청 `queries: []` → 서버가 `디자인웍스 인테리어 견적 / 디자인웍스 시공 사례 / 디자인웍스 어디에 있나요` 생성(industry `interior`, KAMF 카테고리 `인테리어 디자인업`). 리포트 본문 `맛집` **0건** · 처방·요약 `케이알시스` **0건**(운영사 푸터 1줄만) · `서울/동탄/대구 사무실·지사` **0건**. `document.title` = `디자인웍스_GEO_AI검색진단_2026-12-26`(beforeprint 동일 → afterprint 원래 제목 복원). 헤더 = `디자인웍스 GEO AI 검색 진단 리포트` / `디자인웍스 · 5축 성적표 — 각 100점 · 합계 500점`. 인쇄 PDF **4쪽**(before 5쪽, 마지막 쪽 = 요약+요금+푸터). en 전환 시 `디자인웍스 GEO AI search diagnosis report` / `디자인웍스 · Five-axis scorecard — 100 points each · 500 total`. 콘솔 오류 0 · 가로 넘침 0px.
- **증빙**: `downloads/geo-bugfix-visibility-1440.png`(리포트 상단 1440) · `downloads/geo-bugfix-after.pdf`(라이브 인쇄 4쪽) · `work/geo-bugfix-20261226/`(print_check.py·flow_check.py·live_verify.py·deploy_api.py).
- **도도 광장**: `TRACE-1432`(d5:문서아 · dev · done).
- **참고**: API 전체 테스트 2,496건 중 11건(db stats·edc-suite·out-call·product-catalog MCP 해시 등)은 이번 변경 전 HEAD에서도 동일하게 실패(GEO 무관). m-designworks.co.kr은 SSL 불일치·JS 챌린지로 본문을 못 읽어 업종을 KAMF 매장 카테고리에서 잡음.

## 2026-12-26 — 🎨 실측 리포트를 입력 바로 아래로 · 자동 스크롤 · 대상 제목/URL 표시 · URL 미입력 안내 (커밋 `ee224cc`)

- **지시**: 의장 "바로 밑에 실측 리포트가 나와야 하는데 … 점수에서 끝나지 않고, AI 안에서 예약·견적까지 실행합니다가 있으니까 어디에서 리포트가 나오고 돌아가는지 모르겠어 … UI 변경하고 리포트 나오게" + "디자인웍스 건지 알려 줘야지 … 디자인웍스 GEO 실측을 시작합니다"
- **섹션 순서(전→후)**: `#diagnose` → (`#vs` 홍보·비교) → `#report` → `#visibility` … ⇒ `#diagnose` → **`#report`**(실측 진행 6단계 · 실측 리포트 · 5축 성적표 · 수정 액션) → **`#vs`** → `#visibility` …
- **진단 시작 즉시 자동 스크롤**: `runAudit()` 시작 시 `#report` 섹션으로 `scrollIntoView({behavior:"smooth", block:"start"})` — 실측로 클릭 직후 `scrollY 0 → 853`, `reportTop 79.9px`.
- **대상 제목·배지·서브타이틀(5개국어)**: 진행 중 `{대상} GEO 실측을 시작합니다...` · 완료 `{대상} 실측 리포트 · GEO 자산 자동 생성` · 주소 미입력 `{대상} — 홈페이지 주소(URL) 확인이 필요합니다` + 배지(실측 진행 중/실측 완료/URL 확인 필요) + `대상 URL … · 실측 YYYY-MM-DD HH:MM · N.N초`.
- **URL 미입력 안내 `#noUrlBox`**: 결과 상단에 "홈페이지 주소(URL)가 없어 아직 실제 측정을 못 했어요" + 그 자리 URL 입력 재실측(`#noUrlForm`) + 시·도/시·군·구 → `KAMF 매장 찾기`(`#areaBox` 이동) → 매장 클릭 1번으로 해당 URL 실측. URL 없을 때 500점 총점은 `0/500` 대신 `—`, 판정은 "A~D 4축 미측정(0점 아님)".
- **파일**: `index.html` · `assets/geo.js` · `assets/geo.css` · `assets/i18n.js`(5개국어 신규 키) — 캐시 `?v=20261226layout1`. GitHub Pages: `ee224cc` built.
- **라이브 검증(https://geo.aidodo.kr/, Playwright)**: `https://kamf.aidodo.kr/design-works/` → 제목 "디자인웍스 (구 인데코디자인) 실측 리포트 · GEO 자산 자동 생성" · 배지 실측 완료 · "대상 URL https://kamf.aidodo.kr/design-works/ · 실측 2026-12-26 16:57 · 6.3초". A 100 A · B 50 · C 미측정 · D 미측정 · E 0 → 합계 150/500(측정 3축, 미측정 2축 제외). 리포트 바로 아래 `#vs`(경계 5349.58 = 5349.58) · 히어로 끝 = 리포트 시작(79.86). 5개국어 전환 확인 · 콘솔 오류 0 · 실패 요청 0 · 390px 넘침 0px. 이름만(`서울식당`) → "서울식당 — 홈페이지 주소(URL) 확인이 필요합니다" · `#noUrlBox`·지역 선택 노출 · 총점 `—`.
- **스크린샷**: `downloads/geo-ui-after-1440.png`(입력칸~리포트 제목) · `downloads/geo-ui-after-390.png` · `downloads/geo-ui-after-1440-report.png`
- **도도 광장**: `TRACE-1350` (`d5:문서아` GEO 본부장 · division d5 · kind dev · status done)

## 2026-12-24 — 💰 GEO 요금 라인업(단독 정가 월 99,000원) · 구독 명분 · 월간 PDF 성적표 견본 (커밋 `0285d83`)

- **지시**: 의장(2026-12-24 12:08) "GEO 쪽은 지금 이 내용까지 포함해 갖고 업데이트를, 사이트에 업데이트를 잘 시켜 줘. 가격이나 이런 부분도 다 보강하고." — 정본 `work/agents/shared/geo-product-pricing-plan-20261224.md` · 월간 성적표 견본 `downloads/geo-monthly-report-sample-p1/p2.png`·`.pdf`.
- **요금 섹션 `#plans` (5카드, 모두 부가세 별도)**: ① 무료 진단 0원(1회 웹 진단 · 19항목 + 검색 AI 인용 시험성적표 1회 질문 3개 + AI 비서 준비도 2종 별도) ② GEO 1회 정비 199,000원(1회 · 정적 GEO 페이지 세팅 + AI Q&A 5문답 + 30일 뒤 재측정 1회) ③ **GEO 모니터링 스탠다드 월 99,000원**(단독 정가 · 질문 20개 × 검색 AI 6종 × 주 1회 자동 재측정(월 4회) · 경쟁사 5곳 · 변동·오정보 알림 · 월간 재점검 + 개선 3건 · 월간 PDF 성적표 — `hot`) ④ **GEO 모니터링 베이직 — 캄프(KAMF) 포함 추가 0원**(캄프 월 29,000원~ · 단독 스탠다드(월 99,000원·질문 20개·경쟁사 5곳)의 매장용 범위 — 질문 10개 × 검색 AI 6종 · 경쟁사 3곳 · 주 1회 · 월간 리포트 · 단독 판매 없음) ⑤ GEO 프로 월 290,000원(준비 중 · 2027 상반기 · 질문 60개 × 검색 AI 8종 · API/MCP · 브리프 4편).
- **구독 명분 블록 `#planWhy`**: "AI 인용 반감기 중간값 4.5주 — 한 번 세팅으로는 유지되지 않습니다" + 월 회전율 40~60% · 28일 뒤 유지 URL 10.6% + 매달 반복 산출물 5종(주 1회 재측정 · 변동·오정보 알림 · 경쟁사 점유율 · 월간 재점검+개선 3건 · 월간 PDF) + 주간·월간 리듬 한 줄.
- **포함 범위 비교표** `.pc-table`(10행 × 베이직/스탠다드/프로, 모바일 27% 행 라벨 · 가로 넘침 0). 하단 고지: 부가세 별도 · 노출·순위 미보장 · 미측정은 비율 제외 · 검색 AI 6종 정의(ChatGPT·Gemini·Perplexity·Claude·Grok·네이버 AI 브리핑, 4종 실측 + 2종 연결 중) · **피클·메타 뮤즈는 AI 비서 준비도 별도 지표**.
- **월간 PDF 성적표 견본 `#monthly-report`**: 구성 요약 6칸(① 핵심 KPI 4칸 ② AI별 실측/미측정 분리 표 ③ AI 비서 준비도 별도 박스 ④ 4주 추세 차트 ⑤ 오정보 감지 ⑥ 이번 달 개선 제안 3건) + 1쪽/2쪽 미리보기 카드 → 클릭 시 라이트박스(`#mrLightbox`, 1쪽/2쪽 탭 전환 · Esc·바깥 클릭 닫기) + `견본 PDF 내려받기`(`assets/geo-monthly-report-sample.pdf`). 이미지 `assets/geo-monthly-report-sample-p1/p2.webp`(PNG 149KB→76KB · 165KB→88KB, 910×1287).
- **FAQ**: q9(요금·무료 범위) 새 라인업으로 교체 + q12~q16 추가(무료 vs 유료 · 왜 매달 · 캄프 0원 · 검색 AI 6종과 AI 비서 준비도 · 월간 성적표 구성) — 화면 16문항 + JSON-LD `FAQPage` 동일. JSON-LD `Service.offers` 5개(0·199,000·99,000·0·290,000)로 갱신.
- **용어·문구 통일**: `plans.lead`·`plans.leadShort`·`plans.note`·`plans.terms.pay`·`vr.price`·`cta.p`·`cta.vis.p`·푸터 공식 한 줄(OFF note 5개국어, 화면+스크립트 2곳)에서 "별도 GEO 유료 구독 없음/판매하지 않음" 제거 → 새 라인업으로. `llms.txt`·`llms-full.txt` 요금표·FAQ·운영 법인·English 절 동일 갱신 + 월간 성적표 견본 링크.
- **5개국어**: `assets/i18n.js` 끝 블록(141키 × ko·en·ja·vi·zh = 705문자열) — 비한국어 한글 잔존 0. 캐시 `geo.css?v=20261224pricing1` · `i18n.js?v=20261224pricing1`.
- **검증(라이브 https://geo.aidodo.kr/)**: 1440×900 · 390×844 · 360×740 × ko + 390 × en·ja·vi·zh — 가로 넘침 **0px**, 콘솔·페이지 오류 **0건**, 실패 요청 **0건**, 카드 5(hot 1) · 표 10행 · 성적표 구성 6 · 이미지 910×1287 로드 · 라이트박스 열기/탭 전환/닫기 정상, FAQ 16, 금지어(`1위·1등·최고·무조건·제휴`) 0건(부정형 `보장하지 않습니다`만), `276명` 유지 · `100명 체제` 0건 · 내부 원가·마진·수수료(`30%`·`55.8%`·`14,050원`) 0건. 공식 감사 `scripts/geo-audit.mjs --model both`: monitor **100 A** · audit **100 A**(감점 0). `b2b-aidodo-api` 수정 0.
- **스크린샷**: `downloads/geo-updated-1440-top.png` · `geo-updated-390-pricing.png` · `geo-updated-390-report.png` · `geo-updated-1440-pricing.png` · `geo-updated-1440-report.png` · `geo-updated-390-top.png` · `geo-updated-390-lightbox.png`
- **남은 일**: 주 1회 자동 재측정 스케줄러 · 이력 DB · 변동·오정보 알림 · 월간 PDF 생성기 · 단독 99,000원 결제·해지 경로 · 네이버 AI 브리핑 연결은 API 쪽 작업(이번 범위 밖, 사이트에는 상담 접수·"예정·연결 중"으로 정직 표기).

## 2026-12-24 — 🧹 판크 AI 명함 옛 인원 표기 정리 (`100명 체제` → `276명 체제`, 커밋 `107e512`)

- **지시**: 의장 "geo.aidodo.kr의 100명 체제 문구 … 바로 정리해 주세요."
- **변경(전→후)**: `index.html` `.sales-dir` `AIDODO 판크 AI 명함 100명 체제(의장 포함 · AI 직원 99명 · 전문 영업 39명)` → `AIDODO 판크 AI 명함 276명 체제(의장 포함 · AI 직원 275명 · 50개국)` · `assets/i18n.js` `psales.dir` 5개국어(ko·en·ja·vi·zh) 동일 교체(`i18n.js?v=20261224org`) · `llms.txt` PANC 절 제목·본문·English `100명 / 99 AI staff` → `276명(의장 1+AI 직원 275명·50개국)` · `scripts/panc-monitor.mjs` 주석.
- **검증(라이브)**: `https://geo.aidodo.kr/` HTTP 200 · `100명 체제`/`AI 직원 99명` **0건** · 5개국어 `?lang=en/ja/vi/zh` 렌더 276 반영·구표기 0 · `llms.txt` `100명` 0건. 1440·390 콘솔 오류 0 · 가로 넘침 0px.

## 2026-12-23 — ✨ UI 단순화 + 하단 캄프식 정리 (GEO·MCP 무손상)

- **지시**: 의장 "Geo도 정리해줘" — kamf `1382232`·pro `f4d5d7b`·showcase `d1165c1`·trade `a720202`·b2b `bf959fa` 동일 기준.
- **첫 화면 흐름(사람 눈엔 핵심만)**: 히어로 무료 AI 진단 → 실측 리포트 → `#visibility`(4 AI · 2 비서) → `#plans` 요금 카드 → `#connect` → `#faq`(11문항 전부 기본 접힘).
- **하단 기본 접힘 `#aiDevInfo`(AI·개발자용 안내 보기)** 로 이동(문구·데이터 삭제 0): 장문 히어로/가시성/요금 리드, vis 루틴·면책, agents 안내, 담당 찾기(agent-finder), `#data-openness`, `#g2`, `#why`, `#panc-pickle`(3줄 가이드·판크 카드·전문 영업 7명), 요금 안내·MCP 데이터 통로, 이전 푸터(f-grid·f-bottom)·`aidodo-official`. 접힘 안 해시 링크는 해당 details 를 먼저 여는 스크립트 추가.
- **하단 푸터(캄프 스타일)**: 링크 행 `AIDODO GEO` + 무료 가이드·cs 창구·이용약관(aidodo.kr/terms.html)·개인정보처리방침(aidodo.kr/privacy.html) → 접힘 1 `AI·개발자용 안내 보기`(llms.txt·llms-full·robots·sitemap·ai-catalog·MCP·2차 에이전트·276명 조직도) → 접힘 2 `AIDODO 패밀리 사이트 보기`(13카드) → 법정 사업자 고지 2줄 + `© 2026 주식회사 케이알시스 · KRSYS Inc.`. `<main>` 이 `<footer>` 를 감싸도록 변경. 새 푸터 CSS 는 홈(`footer.site.site-slim`)에만 적용(하위 페이지 영향 0).
- **5개국어**: 새 키 29개(짧은 리드 3 · 푸터/법인/패밀리 26) ko/en/ja/vi/zh + `data-i18n-aria` 처리(geo.js).
- **캐시**: geo.css?v=20261223clean1 · i18n.js?v=20261223clean1 · geo.js?v=20261223clean1 (sw.js 없음).
- **실측 Before → After**: 페이지 높이 390 **16,799→6,572px** · 1440 **9,855→4,471px** · 푸터 390 1,111→426px · 1440 581→319px. 가로 넘침 0 · 콘솔 오류 0 · 실패 요청 0(라이브 390·360·1440). 라이브 QA 103/103. GEO 공식 API `geo_audit_site` **100 A → 100 A**, `scripts/geo-audit.mjs` monitor/audit **100/100 → 100/100**, 19항목 엔진 본문 추출 89.4%→95.1%. MCP `/mcp/public` 9도구·`/mcp` 46도구 스키마 해시 동일.
- **파일**: `index.html` · `assets/geo.css` · `assets/geo.js` · `assets/i18n.js`
- **스크린샷**: `downloads/geo-clean-390-top.png` · `geo-clean-390-bottom.png` · `geo-clean-1440-top.png` · `geo-clean-1440-bottom.png`
- **증빙**: `downloads/geo-geo-before.json` · `geo-geo-after.json` · `geo-geo-script-before.json` · `geo-geo-script-after.json` · `geo-geo-engine-before.json` · `geo-geo-engine-after.json` · `geo-mcp-hash-before.txt` · `geo-mcp-hash-after.txt`
- **커밋**: `a802220`

## 2026-12-19 (foot1) — 🦶 공용 푸터 정리(운영 법인 + GEO 한 줄 · 5개국어)

- 공용 푸터(aidodo-official)의 전 플랫폼 요금표 벽·실증·브랜드 구분 문단 제거 → 운영 법인 + GEO 한 줄 안내(ko/en/ja/vi/zh), 모바일 잘림 방지 스타일.

## 2026-12-18 — 🔧 성적표 패널 2 부제 `{t}` 치환 누락 수정 · AIDODO 실측 샘플 재측정(07:45 UTC) · 5개국어 라이브 검수

- **버그**: `assets/visibility.js` 676행 패널 2(엔진별 긍정·추천 인용률 · AI 비서 준비도) 부제가 `t("vr.p2.note")`만 호출해 `{t}`가 그대로 노출됨 → `t("vr.p2.note").replace("{t}", String(m.assistTotal || 6))` 로 수정. 이제 렌더 결과 "…실행 준비 6항목 중 통과한 비율입니다."(실측 `assistant_ready.score.total`=6, 없으면 6).
- **전수 점검**: `assets/visibility.js`·`assets/geo.js`·`index.html(data-i18n)`의 `{...}` 플레이스홀더 키 전수 스캔. `t()` 직접 호출에 플레이스홀더가 남은 곳은 `vr.p2.note` 1건(이번 수정)과 `vis.summary`(이미 `.replace` 3종 처리)뿐. 나머지 `vr.ex.*`·`vr.sub`·`vr.target`·`vr.v.*`·`vr.k2.note`·`vr.p3.note`·`vr.pr*`·`vr.cell.rank` 등은 모두 `tf()` 경유(변수 누락 0), `geo.js`의 `pick.*`·`summary.*`·`verify.line`·`found.count` 등은 `.replace` 처리 확인. 5개국어 렌더 결과 `{...}` 잔여 0.
- **실측 샘플 갱신**: `data/sample-visibility-aidodo.json` ← 2026-12-18T07:45:59Z 라이브 응답(`POST https://api.aidodo.kr/v1/geo/visibility-check`, aidodo.kr·AIDODO·company·질문 3종, `downloads/geo-vis-live-response-20261218-3.json`). 요약: measured 5 · cited 5 · recommended gemini·openai·claude·assistant_ready · needs_patch perplexity · assistant_ready 6/6. (직전 샘플 04:30Z와 머리숫자는 같고 답변 원문·출처·llms 절 수는 갱신.)
- **라이브 검증(Playwright · https://geo.aidodo.kr/?lang=…#report → 예시 버튼 클릭 · 1440×900 / 390×844 × KO·EN·JA·VI·ZH)**: 패널 2 부제 모두 `6`으로 표시(`{t}` 0건), `{...}` 잔여 0, 가로 넘침 **0px**, 콘솔·페이지 오류 **0건**. 히트맵 6열×3행, KPI `실측 6/6종 · 긍정·추천 50%(6/12) · 최고 Claude 1위 · 준비도 6/6(100%)`, 막대 6줄 `피클 6/6 100%`·`메타 뮤즈 6/6 100%`. #report 섹션(실측 리포트·GEO 자산)도 1440·390 정상·넘침 0.
- **스크린샷**: `downloads/geo-vis-tfix-live-1440-ko-report.png` · `geo-vis-tfix-live-1440-ko-panel2.png` · `geo-vis-tfix-live-1440-en-report.png` · `geo-vis-tfix-live-1440-en-panel2.png` · `geo-vis-tfix-live-390-ko-report.png` · `geo-vis-tfix-live-390-ko-panel2.png` · `geo-vis-tfix-live-390-en-report.png` · `geo-vis-tfix-live-390-en-panel2.png` · `geo-vis-tfix-1440-ko-report-top.png` · `geo-vis-tfix-1440-ko-panel2.png` · `geo-vis-tfix-1440-en-panel2.png` · `geo-vis-tfix-390-ko-report-top.png` · `geo-vis-tfix-390-ko-panel2.png` · `geo-vis-tfix-390-en-panel2.png` · `geo-vis-tfix-1440-ko-report-anchor.png` · `geo-vis-tfix-390-ko-report-anchor.png`
- **파일**: `assets/visibility.js`(676행) · `data/sample-visibility-aidodo.json` · `index.html`(`visibility.js?v=20261218n`)
- **커밋**: `47af730` fix(geo): 패널 2 부제 {t} 치환 누락 수정 · AIDODO 실측 샘플 재측정(07:45 UTC)
- **남은 일**: AIDODO 2단계 보강이 끝나면 `visibility-check` 재측정으로 샘플을 다시 갱신한다. 측정값은 호출마다 답이 달라질 수 있다.

## 2026-12-18 — 📊 AIDODO 실측 리포트 예시 원클릭 버튼 (`#visibility`) — 정적 샘플 JSON 즉시 렌더

- **지시**: `#66883` "Aidodo 리포트는 바로 볼 수 있게 AI 인용 시험 자동 처방 밑에든 어디든 배치해서 그냥 클릭하면 한 번에 볼 수 있게끔 예시 형태로 제시를 해 줘. 그리고 나머지는 그 사람들이 실제 눌러 봐 갖고 하든지."
- **버튼**: `#visForm .vis-actions` 의 `실측하기` 옆에 보조 CTA `📊 AIDODO 실측 리포트 예시 바로 보기`(`#visSampleBtn`, `vis.sampleBtn`, 5개국어) — 연한 강조색 테두리로 눈에 띄게.
- **정적 샘플**: `data/sample-visibility-aidodo.json` = 2026-12-18 04:30 UTC 라이브 실측 AIDODO 응답(`downloads/geo-vis-live-response-20261218-2.json`, 45.9KB) 그대로 보관. 페이지 로드 때 `loadSample()` 로 미리 받아 두고, 클릭하면 API 호출 없이 바로 렌더한다.
- **클릭 동작**: 입력칸에 `https://aidodo.kr/` · `AIDODO` · `기업`(`company`) · 질문 3개(`AIDODO 어떤 회사인가요`·`AIDODO 서비스와 견적`·`AIDODO 후기`)를 채우고 → 6종 시험성적표(히트맵 6열×3행) · KPI 4 · 막대 · AI 비서 준비도 · 처방 · 3단계 흐름도 SVG · 4단계 예시 · `📄 리포트 인쇄 / PDF 저장` 전체를 렌더 → sticky 헤더 높이만큼 빼고 `#visSteps` 로 스크롤. 상단 `#visSampleNote` 안내 줄 "예시 리포트(2026-12-18 실측 기준) · 내 사이트는 위 입력란에서 바로 측정하세요"(5개국어)를 표시하고, 실제 재측정을 돌리면 자동으로 숨긴다. 인쇄/PDF에서는 안내 줄을 숨긴다.
- **라이브 검증(Playwright · https://geo.aidodo.kr/#visibility · 1440×900 / 390×844)**: 버튼 1회 클릭 → 인페이지 렌더 124ms(1440)·169ms(390), `visibility-check` API 호출 **0건** · 클릭 후 샘플 JSON 추가 요청 **0건**(사전 로드). 히트맵 6열(`Gemini·ChatGPT·Perplexity·Claude·피클·메타 뮤즈`·18칸) · SVG 흐름도(440×457 / 276×287·텍스트 11개) · 예시 4단계 · `📄 리포트 인쇄 / PDF 저장` 노출, 입력칸·업종 칩(`company`) 채움 확인, 안내 줄 헤더 아래 노출(1440 top 77 > 헤더 65 · 390 top 71 > 헤더 59). 가로 넘침 **0px**, 콘솔·페이지 오류 **0건**. EN 전환 시 안내 줄·버튼 영문 확인.
- **파일**: `index.html` · `assets/visibility.js` · `assets/visibility.css` · `assets/i18n.js` · `data/sample-visibility-aidodo.json`. 캐시 버스팅 `visibility.css?v=20261218q` · `visibility.js?v=20261218m` · `i18n.js?v=20261218l`.
- **스크린샷**: `downloads/geo-sample-btn-1440.png` · `downloads/geo-sample-btn-390.png`(필수) · `geo-sample-btn-before-1440.png` · `geo-sample-btn-before-390.png` · `geo-sample-btn-1440-panels.png` · `geo-sample-btn-1440-en.png` · `geo-sample-btn-1440-example.png` · `geo-sample-btn-390-example.png`
- **커밋**: `76ed61e` feat(geo): AIDODO 실측 리포트 예시 원클릭 버튼 · `136d120` fix(geo): sticky 헤더 오프셋 보정

## 2026-12-18 — 📊 시험성적표 엔진 6종 교체(검색 AI 4 + 피클·메타 뮤즈) · 3단계 흐름도 SVG·명분·예시 · 4단계 캄프 무료·기본 CS·역할 구분 · 확정 요금표

- **지시**: `#66595` 시험 성적표에서 그록(Grok)·네이버 AI를 빼고 피클·메타 뮤즈를 넣기 / `#66664`·`#66673`·`#66712`·`#66693` 3단계 명분·예시(그림 포함), 4단계 캄프 무료 등 정확한 정책 / `#66751` GEO 확정 요금표.
- **엔진 6종 = 검색 AI 4종(Gemini·ChatGPT·Perplexity·Claude) + AI 비서 2종(피클·메타 뮤즈)**: `assistant_ready` 실측(`score {passed,total}` · `checks` 6항목)을 피클·메타 뮤즈 2열로 계산한다. KPI `실측 완료 엔진`은 **6 / 6종**(검색 AI 4 + AI 비서 2). Grok·네이버 AI 는 히트맵·막대·개별 카드·하단 요약에서 제외(`render()` 필터). 질문 단위 호출 실패(`error`/`skipped`)는 `미측정`이 아니라 **`시간 초과`**(slate)로 구분 표시.
- **히트맵(패널 1)·막대(패널 2)**: 질문 3행 ↔ `assistant_ready.checks` 매핑 — Q1 ↔ `llms_business`+`llms_full`(통과: `파싱 완료`), Q2 ↔ `llms_price`+`llms_contact`, Q3 ↔ `jsonld_action`+`action_endpoint`(통과: `실행 가능`). 2/2 초록, 핵심 항목만 통과 파랑 `정보 확인`, 핵심 미통과 주황 `보완 필요`(예: `PotentialAction` 없는 사이트 → Q3 `보완 필요`). 막대는 피클·메타 뮤즈 각각 `Math.round(passed/total*100)%`(5/6=83%, 6/6=100%) 보라색 실측 막대 + `5/6` 병기. 범례는 `검색 AI 4종`·`AI 비서 2종` 두 줄.
- **3단계(판크×피클) — 명분·예시·SVG 흐름도**: 카드에 `왜 필요한가`(추천 1위여도 밤·주말·해외 시차에 응대·견적·일정을 못 잡으면 이탈 → 24시간 즉시 응대→사전 조율→미팅·예약 확정) + **인라인 SVG 흐름도**(viewBox `0 0 360 374` — `밤 11시·고객/바이어 AI → 단가·납기·일정 문의 → 판크(PANC) AI 명함 → 조건·후보 시간 전달 → 피클(Pickle) AI 비서 → 아침 보고 → 대표님/담당자`) + `예시`(밤 11시 MOQ·예상 단가·다음 주 화요일 미팅 문의 → 판크 즉시 답변·사전 질문 → 피클 일정 조율 → 아침 확정 대기). 390px 에서도 SVG 가 276px 폭으로 비례 축소, 인쇄 PDF에서도 선명.
- **4단계(매출 연결) — 캄프 무료·기본 CS·역할 구분**: `무료·기본 조건` — 캄프(KAMF) 매장·기업 기본 등록·기본 목록(디렉토리) 노출 무료 + GEO 16항목 기본 실측 진단(geo.aidodo.kr) 무료 · 기본 AI 응대(CS)는 첫 3개월 무료(결제·청구 없음) 후 정식 유지 시 월 29,000원부터(VAT 별도). `대상별 연결` — 소상공인 매장 → 캄프(kamf.aidodo.kr) AI 매니저(기본 등록·목록 무료 + 매장 응대·예약 첫 3개월 무료) · 기업(중소기업) → cs.aidodo.kr · 도도/KR-OFFICE(기업 CS·영업·결재, 첫 3개월 무료 시범) · 공공기관 → 퍼블릭.
- **확정 요금표 반영**: 무료(AI 6종 인용 시험성적표 + 16항목 기본 실측 진단, 0원) / AI 인용 추적·자동 처방 구독(일반 월 99,000원 · AIDODO 회원 상시 월 79,000원 · 첫 달 프로모션 69,000원, VAT 별도) — `#plans` 카드 2장(`geo.js PLANS` + `price-promo` 줄), `plans.h2/lead`, JSON-LD `offers` 2개, `llms.txt`·`llms-full.txt` 요금표, 리포트 하단 `vr.price` 안내. 기존 29,900/290,000 임시 요금 문구 제거.
- **5개국어**: KO·EN·JA·VI·ZH — 새 라벨(`vr.eng.pickle/muse`·`vr.cell.parsed/ready/info/fix/timeout`·`vr.legend.*`·`vr.compose`·`vr.price`·`vr.ex.why/eg/free/who`·`vr.ex.s3.why/eg`·`vr.ex.s4.free/who`·`vr.flow.*` 12키) + `vis.h2/lead/run/status.running`(데스크톱·모바일) + `plans.*` + `plan.free/expert.f`. 키 누락 0.
- **파일**: `assets/visibility.js`(REPORT_ENGINES·ASSIST_ROWS·assistCell·reportCols·step3FlowSvg·vr.price·timeout 셀·render 필터) · `assets/visibility.css`(assist 색·범례 2줄·flow SVG·step-why/eg/free·vr-price·인쇄 break-inside) · `assets/i18n.js` · `assets/geo.js`(PLANS 2개·promo) · `assets/geo.css`(.price-promo) · `index.html`(JSON-LD offers 2 · 요금 h2/lead · 캐시 `visibility.css?v=20261218o`·`visibility.js?v=20261218k`·`i18n.js?v=20261218k`·`geo.js?v=20261218b`·`geo.css?v=20261218b`) · `llms.txt` · `llms-full.txt`.
- **라이브 검증(Playwright · https://geo.aidodo.kr/ · 실제 API 호출, `https://aidodo.kr/` AIDODO · 기업 질문 3종)**:
  - 1440×900 KO·EN / 390×844 KO: 가로 넘침 **0px**, 콘솔·페이지 오류 **0건**. 히트맵 6열 `Gemini·ChatGPT·Perplexity·Claude·피클·메타 뮤즈` · 18칸, `키 대기`/`미측정` 0(`bad []`), KPI `6 / 6종`, 막대 6줄 `피클 6/6 100%`·`메타 뮤즈 6/6 100%`, 개별 카드 `gemini·openai·perplexity·claude·assistant_ready`(Grok·네이버 없음). 390 은 칩 18개, 예시 SVG 276×287(비례).
  - 변형 매핑(로컬 fixture): 5/6(`jsonld_action` 미통과) → Q3 `보완 필요` · 부분(3/6) → Q1·Q2·Q3 `정보 확인`.
  - 인쇄/PDF: `downloads/geo-vis-report-print-v2.pdf` **A4 4쪽** — 3단계 카드 중간 잘림 없음(`.vr-steps li break-inside:avoid`), SVG 흐름도 벡터 선명, 4단계 무료·대상별 연결, 하단 요금 안내 포함.
  - 스크린샷: `downloads/geo-vis-report-v2-1440.png` · `geo-vis-report-v2-example-1440.png` · `geo-vis-report-v2-1440-top.png` · `geo-vis-report-v2-example-1440-en.png` · `geo-vis-report-v2-390.png` · `geo-vis-report-v2-390-example.png` · `geo-vis-report-v2-390-flow.png` · `geo-vis-report-v2-390-step4.png` · `geo-vis-report-print-v2.png`
  - 관측: 라이브 실측 중 검색 AI 질문 1건이 타임아웃되면 해당 칸이 `시간 초과`로 표시된다(전 회차 12/12 실측 시 없음). `api.aidodo.kr/v1/account/session?probe=1` 이 한 차례 502(일시적)를 반환해 계정 위젯 콘솔 오류가 1건 찍혔고, 재시도에서는 0건.
- **커밋**: `3c4ae91` feat(성적표 엔진 6종 교체·3단계 흐름도 SVG·4단계 캄프 정책) · `14f2a6e` feat(3단계 명분·예시, 4단계 역할 구분, 확정 요금표·llms) · `056b197` polish(인쇄 PDF 4쪽 정리)

## 2026-12-18 — 📊 고객 제공용 「AI 검색 시험성적 & 방향제시 리포트」 — KPI 4카드 · 인용 히트맵 · 엔진별 막대 · AI 비서 준비도 · 우선순위 처방 + 전체 프로세스 실전 예시 + 인쇄/PDF(A4)

- **무엇**: 사용자가 확정한 시안(`downloads/aidodo-geo-vis-dashboard-2026-12-18.png`, `work/_make_geo_chart.py`)대로 `#visibility` 실측 결과 최상단과 인쇄/PDF 리포트에 고객 제공용 대시보드를 붙였다. 백엔드(`work/b2b-aidodo-api`)는 건드리지 않고 `POST /v1/geo/visibility-check` 응답(`engines[].queries`/`checks`/`other_brands`, `input.queries`·`business_type`, `at`)만으로 프론트에서 계산한다.
- **① KPI 4카드**: 실측 완료 엔진(`measured`/검색 6종, 키 미연결·미측정 제외) · 긍정·추천 답변율(`recommended`/측정된 문항 수) · 최고 성과 엔진(추천률 → 1위 횟수 → 최고 순위, 순위가 있으면 `Claude 1위`처럼 표기) · AI 비서 실행 준비도(`checks` 통과/6).
- **② 패널 1 히트맵**: 행=입력 질문 1~3, 열=응답 순서의 검색 AI 6종. 셀 상태는 `추천 · N위`(에메랄드) · `언급`(블루) · `미확인/부정`(앰버) · `미인용`(레드) · `키 대기 / 미측정`(그레이). ≤560px에서는 가로 스크롤 대신 **질문별 칩 목록**으로 같은 상태를 모두 보여 준다.
- **③ 패널 2 막대**: 엔진별 추천률(측정 문항 기준) — 순수 HTML/CSS(외부 차트 CDN 없음), 0/25/50/75/100% 축, `키 대기`·`미측정`은 회색 라벨.
- **④ 패널 3 준비도**: `assistant_ready.checks` 6항목 통과(초록)/보완 필요(빨강) + 근거 문구.
- **⑤ 패널 4 처방(우선순위 1~4, 실측에서 자동 도출)**: ① 추천률 최저 엔진(예: Perplexity 0%) → llms.txt 정의문·FAQPage ② **우리가 추천되지 않은 답변**에 올라온 타사 이름(`other_brands`, 예: Gemini → 아정당 인테리어·정부 아이돌봄서비스·아키스케치) → 공식 법인·도메인·상표 명시 ③ 미통과 항목(예: `JSON-LD 액션`) → SearchAction·ReserveAction·ContactAction ④ 강점 유지 엔진 + AIDODO 실행 연결(판크 명함 · KAMF · PRO · B2B, 업종에 맞는 곳 강조). 값이 없으면 `혼선 없음`·`전항목 통과`로 표시하고 수치를 지어내지 않는다.
- **⑥ 전체 프로세스 실전 예시(사용자 추가 지시 반영)**: 성적표 → 처방 → 판크×피클 조율 → 매출 연결 4단계를 **이번 진단의 브랜드·업종 기준 문장**으로. 1단계는 실제 질문·가장 약한 엔진·미확인 건수를, 2단계는 llms.txt/FAQPage/PotentialAction 패치, 3단계는 판크 24시간 1차 응대 + 피클 재측정·일정 조율(결제·계약 승인은 사람), 4단계는 업종별 실행(`store`→KAMF 매장 예약 / `expert`→PRO 전문가 매칭 / `company`→B2B·도도 오피스 견적)로 이어진다. 단계마다 `입력 → AI 응답 → 접수 결과` 세 줄.
- **⑦ 인쇄/PDF**: 결과 상단·하단 `[📄 리포트 인쇄 / PDF 저장]`(두 곳) → `window.print()`. `@media print`에서 내비게이션·레일·드로어·입력 폼·버튼·푸터·AI 상담 위젯(`body > div`/`iframe`/`dialog` 전부)을 숨기고 본문 `MAIN`만 남겨, A4 세로 3쪽(1쪽 헤더+KPI+히트맵+막대, 2쪽 준비도+처방, 3쪽 실전 예시+주요 처방·실행 연결 요약+출처)으로 끊긴다. 카드가 페이지 중간에서 잘리지 않도록 `break-inside:avoid`.
- **⑧ 업종 칩**: `#visibility` 폼에 `매장·소상공인 / 기업 / 전문가` 칩 추가 — `business_type`과 질문 기본값·실전 예시·강조 실행 채널이 함께 바뀐다(진단에서 넘어오면 자동 동기화).
- **⑨ 5개국어**: KO·EN·JA·VI·ZH — 리포트·KPI·패널·범례·처방·예시 문장·인쇄 안내 전부(문구는 `assets/i18n.js` 의 `VIS_REPORT_DEC18` 블록).
- **파일**: `assets/visibility.js`(metricsOf·cellOf·prescriptions·exampleHtml·reportHtml·bindReport·업종 칩) · `assets/visibility.css`(.vr-* 리포트 322줄 · 인쇄 규칙 · 모바일 칩) · `assets/i18n.js`(VIS_REPORT_DEC18 — 5개 언어 약 100키) · `index.html`(업종 칩 · 버전 `?v=20261218f`).
- **라이브 검증(Playwright 1440×900 KO·EN, 390×844 KO, `https://aidodo.kr/` + AIDODO + 기업 질문 3종, 실제 API 호출)**: 실측 4/6종(키 대기 Grok · 미측정 네이버 제외) · 긍정·추천 67%(8/12) · 최고 성과 Claude 1위 · 준비도 6/6 — 히트맵 18칸 · 막대 6줄 · 준비도 6항목 · 처방 4행 · 예시 4단계 · 인쇄 버튼 2개 렌더 확인. 가로 넘침 **0px**(1440·390), 콘솔·페이지 오류 **0건**(KO·EN·390 모두). 인쇄 모드에서 보이는 `body` 자식은 `MAIN`만, `position:fixed` 노출 요소 0(상담 위젯 숨김), 리포트 블록 7개(헤더·KPI·4패널·예시·요약).
- **무손상**: 같은 주소 1차 진단 **100/100 A · 19항목 전부 통과**(배포 전후 동일) · 콘솔 오류 0. `scripts/geo-audit.mjs`는 이 환경에 node가 없어 실행하지 못했고, 대신 사이트의 실제 진단(같은 규칙)을 배포 전/후로 두 번 재서 점수·항목이 같은 것을 확인했다. 4단계 카드·자산 생성·판크×피클·요금·신청 동선은 변경 없음.
- 스크린샷: `downloads/geo-vis-report-live-1440.png` · `geo-vis-report-live-1440-top.png` · `geo-vis-report-live-1440-panels.png` · `geo-vis-report-live-1440-ex.png` · `geo-vis-report-live-1440-en.png` · `geo-vis-report-live-390.png` · `geo-vis-report-live-390-top.png` · `geo-vis-report-live-390-panels.png` · `geo-vis-report-print.png` · `geo-vis-report-print.pdf`(3쪽) · `geo-vis-report-390-print.png` · `geo-vis-report-390-print.pdf`
- **커밋**: `e131e1b` feat(geo): 고객 제공용 시험성적표·방향제시 리포트 · `8b9517d` polish(지표 일치·0% 막대) · `2b56c3c` feat(업종 칩) · `ddfa28b` polish(모바일 칩 목록) · `bb8e000` polish(EN·VI 셀 라벨 축약) · `130d433` polish(KPI '최고 순위 엔진' 순위 우선 → 강점 유지 엔진과 일치) · `61ba9b1` polish(칸 폭·글자 크기 조정, EN `Unclear`·`No data`) · `6ec7836` docs(배포·검증 기록)
- **남은 일/한계**: ① 측정은 호출마다 답이 달라 같은 브랜드도 회차별 수치가 바뀐다(예: 준비도 5/6 ↔ 6/6, 추천률 50~67%). 관측 중 `aidodo.kr` 쪽 llms.txt가 29KB→32.7KB로 커지고 JSON-LD 액션(`ContactAction`)이 잡히기 시작해 준비도가 6/6으로 바뀌었다(다른 저장소 쪽 변경). ② Grok 키·네이버 측정 경로가 없어 6종 중 2종은 회색으로 남는다. ③ 인쇄는 A4 3쪽 레이아웃이며 브라우저의 머리글/바닥글 옵션은 사용자가 끄는 것이 좋다. ④ 처방 2순위의 `other_brands`는 엔진이 답변에 올린 이름 그대로라 업종 용어가 섞일 수 있다 — 부정·미확인 답변만 세도록 걸렀다.

## 2026-12-18 — 🤖 AI 검색 대응 보강: 19항목 진단 · 데이터 개방 설정 · MCP 데이터 통로 초안 · 주 1회 20문항 루틴

- **무엇**: 사용자가 전달·승인한 「AI 검색 대응 (2026-12-18)」을 `b2b-aidodo-api`(API v1.3.0 · geo-audit 1.2.0 · geo-visibility 1.1.0 · geo-data-openness 1.0.0 · geo-mcp-pricing 1.0.0)와 geo.aidodo.kr에 반영했다.
- **① GEO 진단 19항목(16→19)**: `body_extract` AI 본문 추출 품질(6) — 광고·내비게이션·헤더·푸터를 걷어낸 본문 비율·잡음·링크·문단·문장 길이 / `jsonld_consistency` JSON-LD 정합성(4) — name·telephone·address·url·email 을 페이지와 대조 / `semantic_terms` 의미 색인 표현(5) — 동의어·전문용어 병기(`국밥(pork soup)`·`alternateName`·`keywords`). 기존 항목 배점 조정으로 합계 100 유지. `facts.extraction`·`facts.semantic`·`facts.jsonld_consistency` 노출, 폴백 처방에 `low_extract_quality`·`no_semantic_terms`·`jsonld_mismatch` 추가(5개 언어).
- **① 미인용 AI 처방·루틴**: `#visibility` 의 미인용 AI 패치(llms.txt 절·홈페이지 Q&A)에 본문 추출 지침·동의어 병기 지침을 넣었고(실측값 없으면 `[확인 필요]`), `#visibility` 4단계 아래에 **주 1회 · 20문항 × ChatGPT·Perplexity·Gemini·네이버** 루틴 안내를 붙였다. API `routine:true` 는 20문항까지 받고 응답 `routine` 에 geo-citation-weekly-20 메타를 싣는다.
- **② 데이터 개방 설정 (`#data-openness`, 레일 링크)**: 고객이 자기 명함·매장 데이터를 AI 크롤러·비서(MCP)·디렉토리에 어디까지 열어줄지 선택. 기본값은 **공개 정보(상호·소개·업종·영업시간·위치·홈페이지) 열림** / **비공개 보호 항목(개인 연락처·내부 단가·내부 메모·매출·방문자 수·계약 문서) 닫힘**으로 분리 표시. 미리보기·복사는 로그인 없이, 저장은 통합 로그인·관리자 키(401 이면 안내). 산출물은 llms.txt 절·robots.txt·에이전트 정책 JSON(`aidodo:data-openness/1`)이며 비공개 항목을 직접 켜면 경고(`protected_field_opened`)로 드러낸다.
- **③ MCP 데이터 통로 요금 초안 (`#plans` 안 `#mcp-data-channel`)**: 판크 공개 명함·KAMF 매장 데이터를 MCP로 외부 AI에 건네는 통로 — 파일럿 월 100건 무료 · 표준 1,000건당 6,900원($4.9) · 볼륨 월 10,000건 이상 1,000건당 4,900원($3.5) · 엔터프라이즈 별도 협의. 참고 사례 Exa 1,000건당 $4~7 · Parallel $1~5. 초안 표기·보장/무제한 표현 없음·데이터 개방 설정 우선·청구 근거 MCP 1콜=1조회.
- **파일**: `index.html`(hero 19 · 레일 · 루틴 문구 · `#data-openness` · `#mcp-data-channel` · FAQ q6/q7 + JSON-LD FAQ 갱신 · 스크립트 버전 20261218a) · `assets/openness.js`(신규) · `assets/visibility.css`(.vis-routine·.do-*·.dc-* 추가) · `assets/i18n.js`(5개국어 overrides — faq·plan·do.*·dc.*·vis.routine) · `assets/g2/i18n2.js`(19항목) · `llms.txt`·`llms-full.txt`(19항목 표·데이터 개방·MCP 통로·루틴·새 API).
- **라이브 API 검증**: `GET /v1/geo/health` → version 1.3.0 · visibility 1.1.0 · dataOpenness 1.0.0 · mcpDataChannel draft · `GET /v1/geo/catalog`(19항목·new_items 3·routine weekly 20 [openai, perplexity, gemini, naver]·steps 4) · `GET /v1/geo/mcp-pricing`(draft, tiers pilot 0/standard 6900/$4.9/volume 4900/$3.5, Exa 4–7·Parallel 1–5) · `GET /v1/geo/data-openness/schema`(공개 6·비공개 5 기본값) · `POST /v1/geo/data-openness/preview`(protected_opened 경고·robots Disallow·agent_policy) · `POST /v1/geo/audit`(https://geo.aidodo.kr → **100/100 A · 19항목**, body_extract 6/6 main_ratio 0.863, semantic_terms 5/5 신호 9개, jsonld_consistency 4/4 name·telephone·url·email 일치) · MCP `tools/call aidodo_list_services` → `mcp_data_channel` draft 실림.
- **라이브 화면 검증(`var-openness-qa.py`, Playwright 1440×900 KO · 390×844 EN)**: 가로 넘침 **0px**(결과 렌더 후 포함), KO/EN 양방향, 미리보기 → status·요약·경고·탭 3종(llms.txt 절·robots.txt·에이전트 정책 JSON) 정상, 로그인 없는 저장 시도 → 401 안내 문구 `저장하려면 AIDODO 통합 로그인이 필요합니다.` / EN `Sign in with your AIDODO member account to save.` 표시. 콘솔 오류는 의도한 401 1건 외 0.
- 스크린샷: `downloads/geo-openness-1440-ko.png` · `geo-openness-390-en.png` · `geo-mcp-channel-1440-ko.png` · `geo-mcp-channel-390-en.png`
- **커밋**: `1f2e47c` feat(geo): AI 검색 대응 보강 — 19항목 진단·데이터 개방 설정 UI·MCP 데이터 통로 요금 초안·주 1회 20문항 루틴 (b2b-aidodo-api: `ffcef2e` · `ba6f791` +82 전화번호 정합성 수정)
- **남은 일**: Supabase 표 `geo_data_openness`(`schema_geo_data_openness.sql`)는 아직 미적용 — SQL Editor에서 실행하기 전까지 저장은 메모리 폴백(재배포 시 사라짐). 데이터 개방 설정 저장 UI는 통합 로그인 세션 쿠키가 있어야 저장된다(미리보기·복사는 로그인 없이).

## 2026-12-17 — 💎 요금표 4구간 개편 · AIDODO 통합회원 20% 할인가 병기

- **무엇**: 요금 카드 5개(무료·29,900·59,000·290,000·별도 협의)를 사용자 확정 기준 **4구간**으로 바꿨다. ①**무료 기술 진단 0원**(16항목 기술 구조화 실측 1회 · AI 비서(피클·메타 뮤즈) 준비도 점검 · 유료 구독 맛보기 안내) ②**기술 유지 구독 월 29,900원**(llms.txt·JSON-LD·robots.txt 등 기술 구조화 유지 · 변경 사항 업데이트 관리 · 월 1회 재진단 리포트) ③**AI 인용 추적·자동 처방 월 99,000원**(검색 AI Gemini·ChatGPT·Perplexity·Claude 등 정기 인용 실측 · 경쟁사 비교 추적 · 미인용 AI 맞춤 처방 패치 · 판크×피클 사전 조율·실행 연결) ④**기업 구축·턴키 / MCP 월 290,000원~ 또는 맞춤 견적**(기술 유지·인용 추적 전체 포함 · 다중 도메인 · MCP/API 연동 · 전담 구축·운영).
- **회원 할인 표기**: 유료 카드마다 정가 아래 `통합회원 20%↓ 23,900원 / 79,000원` 알약+굵은 금액 줄을 넣고, 기업 카드는 `통합회원 · 20% 할인 적용 가능`(맞춤 견적은 20% 계산 대상이 아니므로 숫자를 만들지 않음)으로 표기. 요금 리드에도 “AIDODO 통합회원은 정가에서 20% 할인된 금액으로 안내합니다”를 명시.
- **정직 표기 유지**: “AI 인용·노출 순위는 보장하지 않으며 실제 인용 여부는 각 AI가 판단합니다”, “점수는 노출 순위가 아니라 기술 항목 점검 결과”, “이 화면에서는 결제가 일어나지 않습니다(상담 접수만)” 문구 그대로. 새 보장·순위·완전 무인 자동결제 표현 없음.
- **파일**: `assets/geo.js`(PLANS 4개 — free·store·expert·basic + `member`·`from` 필드, 카드 렌더에 할인가 줄·`~`·맞춤 견적 줄, 신청 메시지에 플랜명 앞머리) · `assets/i18n.js`(KO·EN·JA·VI·ZH 5개국어 — `plans.h2`·`plans.lead` 새 기준, `plans.memberTag`·`memberTagShort`·`discount`·`quote` 신규, `plan.*.k` 단계 라벨, 4개 플랜 이름·항목) · `assets/geo.css`(.plans 4열/2열/1열, `.price-mem` 할인가 줄, 카드 CTA 하단 정렬) · `index.html`(JSON-LD `offers` 4개 — 회원 할인가·맞춤 견적을 description에 포함, 요금 h2·리드 정적 문구) · `llms.txt`·`llms-full.txt`(요금표에 “통합회원 20% 할인” 열 추가).
- **신청 동선 무손상**: 플랜 id는 API 카탈로그(`free·store·expert·basic`)를 그대로 써서 `POST /v1/geo/lead` 검증을 통과한다(4개 id 모두 `fields:{consent}` 만 반환 = 플랜 유효, 리드 미생성으로 확인). 관리자 문의 원장에는 메시지 앞에 새 플랜명이 붙어 어느 상품인지 바로 보인다.
- **무손상**: `#visibility` 4단계(`.vis-flow li` 4) · `☰` 접힘형 드로어(열기/메뉴 클릭 닫힘 · 앵커 상단 80px) · 헤더 `🥒 피클 연동` · `#panc-pickle` · 상담 다이얼로그 4개 플랜명 · 결제·해지·환불 약관 그대로.
- **점수**: 16항목 1차 진단 **100/100 A**(title 60자 · JSON-LD · hreflang · 미통과 0) · 12항목 2차 모니터링 **100/100 A**(geo-agent/2.0, 브라우저 엔진 실측). 로컬(`127.0.0.1:8141`)도 **100/100**.
- **검증**: 로컬(`work/_geo_plans_qa.py`)·라이브(`work/_geo_plans_live_qa.py`) — 1440×900 KO · 390×844 EN 모두 가로 넘침 **0px**(기본·드로어 후·언어 전환 후), 콘솔·페이지 오류 **0건**(라이브), 카드 4·할인가 23,900/79,000/적용 가능 표시, 5개국어 문구 누락(키 노출) 0. 16항목 감사는 `work/_geo_plans_audit.py`(geo-audit.mjs 규칙 파이썬 이식, 이 환경에 node 없음).
- 스크린샷: `downloads/geo-plans-1440-ko.png` · `geo-plans-390-en.png`(뷰포트) · `geo-plans-1440-ko-section.png` · `geo-plans-390-en-section.png`(섹션 전체)
- **커밋**: `033d7f5` feat(geo): 요금표 4구간 개편 · `2cb9ee9` polish(geo): 기업 턴키 카드 회원 할인 표기 정리
- **남은 일**: `GET /v1/geo/plans`(b2b-aidodo-api `GEO_PLANS`)는 아직 옛 5플랜 이름·금액(29,900·59,000·290,000·별도 협의)을 돌려준다. 리드 검증이 이 카탈로그를 쓰므로 id는 그대로 두었고, 새 이름·금액·회원 할인가로 맞추려면 API 쪽 수정이 필요하다(다른 저장소 — 이번 작업에서 건드리지 않음).

## 2026-12-17 — 🔎 AI별 실제 인용 시험 · 자동 처방 (`#visibility`, 4단계)

- **무엇**: 진단 리포트 바로 아래에 `#visibility` 섹션을 붙였다. 같은 질문 세트로 **검색 AI 6종(Gemini·ChatGPT·Perplexity·Claude·Grok·네이버)** 에 실제로 물어 답변에 상호·도메인이 나오는지 세고, **AI 비서(피클·메타 뮤즈) 준비도**를 모델 없이(llms.txt·llms-full.txt·JSON-LD 액션·예약·문의 폼·API·MCP) 실측한다. 4단계 흐름: ① AI별 실측 카드 → ② 미인용 AI 맞춤 처방(`llms.txt` 절·`JSON-LD` FAQ·홈페이지 Q&A, 복사 버튼) → ③ 판크(문서아 본부장)×피클 사전 조율·미팅 → ④ KAMF/PRO/B2B 실행 연결.
- **정직 표시**: 서버 키가 없는 AI는 `키 연결 대기`, 네이버는 `미측정`, 호출 실패는 `호출 실패`로 그대로 보이고 **인용률 분모에서 제외**한다(더미 수치 없음). 이름이 나와도 '확인되지 않습니다' 같은 부정 문맥이면 `이름만 나옴 · 추천 아님`으로 구분한다.
- **경쟁사 비교**: 입력한 경쟁사 최대 3곳과 같은 질문으로 `브랜드 / 인용률 / 인용한 AI` 표를 그린다.
- **API**: `POST https://api.aidodo.kr/v1/geo/visibility-check` (geo-visibility 1.0.0 · API v1.2.0). 응답에 엔진별 답변 원문·출처 URL·질문별 결과가 남는다.
- **파일**: `index.html`(`#visibility` 섹션·레일 「03 AI 인용 시험」) · `assets/visibility.css` · `assets/visibility.js` · `assets/i18n.js`(KO·EN·JA·VI·ZH 5개 언어, `vis.*` + `rail.visibility`) · `assets/geo.js`(진단 결과를 `geoaudit` 이벤트로 넘겨 폼 자동 채움) · `llms.txt`·`llms-full.txt`(새 API·MCP v1.7.0 반영).
- **무손상**: `geo-audit` 재측정 **monitor 100/100 · audit 100/100**(title 60자·JSON-LD·hreflang 유지), 전 화면 `☰` 접힘형 드로어·헤더 `🥒 피클 연동`·`#panc-pickle`·요금표(`#plans`) 그대로.
- **로컬 검증(`127.0.0.1:8131`, `work/geo-aidodo/var-vis-qa.py`)**: 1440×900 · 390×844 × KO/EN — 가로 넘침 **0px**(기본·드로어 후·실행 후·언어 전환 후 모두), 드로어 「AI 인용 시험」 클릭 시 섹션 이동·드로어 닫힘, 실행 후 엔진 카드 7 · 패치 6 · 비서 체크 6 · 경쟁사 3행 · 복사 버튼 6 정상, KO↔EN 양방향 재렌더(상태 문구 포함) 확인. 콘솔 오류 0(로컬 오리진 `api.aidodo.kr` CORS 프로브 1건은 로컬 한정).
- **라이브 검증(`https://geo.aidodo.kr`, `var-vis-live.py`·`var-vis-final.py`)**: 1440×900 KO · 390×844 EN — 가로 넘침 **0px**(기본·드로어 후·실행 후), 콘솔·페이지 오류 **0건**, 드로어 「03 AI 인용 시험」 클릭 시 섹션 상단 80px 이동. 실제 API 호출 31.5초(4개 AI × 질문 3개): 배지 `Gemini·ChatGPT·Claude = 이름만 나옴 · 추천 아님`, `Perplexity = 답변에 언급`, `Grok = 키 연결 대기`, `네이버 = 미측정`, `피클·메타 뮤즈 = AI 비서 실행 가능 5/6`, 처방 패치 **9건**(Gemini·ChatGPT·Claude 각 3종). 태그는 `Gemini / ChatGPT / Claude`로 표시.
- **API 라이브**: `GET /v1/geo/health` → `version 1.2.0 · visibility 1.0.0 · gemini/openai/perplexity/claude configured:true · grok/naver false`. 4개 검색 AI 실측 확인 — Gemini `gemini-2.5-flash`, ChatGPT `gpt-4o-mini`, Perplexity `perplexity/sonar`(Agent API `/v1/responses`, 옛 `/v1/sonar`는 403), Claude `claude-haiku-5-5`(`/v1/models`로 은퇴 모델 대체). MCP `tools/list` 라이브 **29개**, `geo_visibility_check` 포함.
- 스크린샷: `downloads/geo-visibility-top-1440-ko.png` · `geo-visibility-1440-en.png` · `geo-visibility-390-ko.png` · `geo-visibility-390-en.png` · `geo-visibility-cards-390.png` · `geo-visibility-patch-390.png` · `geo-visibility-live-1440-ko-top.png` · `geo-visibility-live-1440-ko-cards.png` · `geo-visibility-live-1440-ko-handoff.png` · `geo-visibility-live-390-en-cards.png` · `geo-visibility-final-1440-ko.png` · `geo-visibility-final-390-en.png`

## 2026-12-17 — 🎨 geo.aidodo.kr 판크(문서아 본부장) + 🥒 피클 연동 · 3줄 이용 가이드

- **헤더 🥒 버튼**: `☰ · 로고 · 🥒 피클 연동 · 🌐 KO · 통합 계정 · 무료 진단` 한 줄. 데스크톱은 「피클 연동 Pickle」 알약, 모바일(≤560px)은 로고·☰·버튼·언어를 한 단계 줄여 **390px에서도 라벨까지 보이고 가로 넘침 0px**. ≤374px에서는 🥒 아이콘만(aria-label·title 유지). `body.has-rail .brand{margin-right:auto}` 구조는 그대로 두고 `.site-header .pickle-btn{margin-left:auto}`로 오른쪽 묶음의 첫 칸에 붙였다.
- **`#panc-pickle` 섹션(요금 ↔ 다음 단계 사이)**: ①판크 AI 명함에게 먼저 묻기 ②내 피클에 위임 키·도도 MCP 연결 ③중요한 최종 결정만 내 승인 — 3줄 가이드 + **문서아 본부장(GEO AI검색·플랫폼 기술 본부 · 23년 차) 판크 카드**(`https://panc.krsys.net/c/cmxofc2na00c3ds6zbgyaaogp`, 사진 `assets/munseoa-panc.webp` 400×400) + **내 AI 비서(피클) 카드**(연결 버튼·MCP 주소·키로 할 수 있는 일/없는 일) + 「피클이 없어도 웹 폼·진단 버튼으로 바로 이용」 안내. 드로어 「왜 GEO·요금」 묶음에 `판크 · 피클 3줄 가이드`(`#panc-pickle`) 링크 추가.
- **시트(`assets/geo-pickle.js`)**: cloud·pay와 같은 규격. SSO면 `dt_` 위임 토큰을 조용히 미리 발급(`scopes:["*"]`·`unlimited:true`·`approval_channel:"geo.aidodo.kr"`) → 큰 버튼 하나로 **연결 한 줄 복사**(legacyCopy 폴백) → 접이식 고급에서 재발급·폐기·**연동 테스트(읽기 전용, `POST /v1/delegation/verify`, `b2b:rfq` 도입 문의 범위 판정)**. 금액·계약·게시 권한은 발급 단계에서 서버가 거부(finance·contract). 시트 문구는 **KO·EN·VI·JA·ZH 5개국어**(`L5`, kamf 순서)이고 연결 한 줄도 5개 언어로 나간다.
- **5개국어 페이지 문구**: `assets/i18n.js`에 `pp.*` 24개 + `rail.pancpk` 키를 KO·EN·JA·VI·ZH 사전에 추가(총 25키 × 5언어). 사진 alt는 `data-i18n-alt`(geo.js `applyLang`에 처리 3줄 추가)로 언어 전환 시 함께 바뀐다. 마크업이 있는 문장은 `data-i18n-html`(굵게·판크 링크·MCP 코드), 텍스트 문장은 `data-i18n` — 텍스트 키에는 `&`를 그대로 쓴다(대문자 변환 시 `&AMP;`로 보이던 문제 수정).
- **무손상**: 전 화면 `☰` 접힘형 드로어·4개 테마 메뉴·진단 폼·6개 에이전트·요금 카드 5·상담 다이얼로그·FAQ 5 그대로. `scripts/geo-audit.mjs` 재측정 **monitor 100/100 · audit 100/100**(title 60자·JSON-LD·hreflang·감점 0).
- **로컬 검증(`127.0.0.1:8131`, `work/_geo_panc_pickle_qa.py`)**: 1440×900 · 390×844 × KO/EN — 가로 넘침 0px(상단·섹션·시트·드로어 메뉴 클릭 후·언어 전환 5회 모두), 시트 열기/닫기 3경로(✕·베일·ESC) 전부 성공, `body overflow` 잠금·해제 정상, 드로어 열림/메뉴 클릭 닫힘·`#panc-pickle` 이동, 콘솔/페이지 에러 0(로컬 오리진 `api.aidodo.kr` CORS 프로브만 — 라이브 0).
- **회원 상태 렌더(`work/_geo_pickle_member_qa.py`)**: SSO 스텁 + localStorage 키로 ①회원·키 없음(큰 복사 버튼·고급 접이식) ②회원·키 있음(`● 연결 준비 완료`, 연결 한 줄에 `dt_` 삽입, 재발급·폐기·연동 테스트 버튼, 예시 3개) 확인. 발급·검증 실호출은 라이브에서 확인.
- 스크린샷: `downloads/geo-panc-pickle-1440.png` · `geo-panc-pickle-1440-en.png` · `geo-panc-pickle-390.png` · `geo-pickle-sheet-1440.png` · `geo-pickle-sheet-390.png` · `geo-pickle-sheet-1440-ja/vi/zh.png` · `geo-pickle-sheet-member-1440.png` · `geo-pickle-sheet-advanced-1440.png` · `geo-pickle-pill-390.png`

## 2026-12-17 — 🎨 전 화면 ☰ 접힘형 통일 (좌측 레일 기본 접힘 + 드로어)

- **무엇**: 데스크톱에서 1120px 이상 고정 노출되던 좌측 레일(`#geoRail`, 264px)을 **모든 화면 폭에서 기본 접힘(collapsed)** 으로 바꿨다. 본문은 `padding-left:0`으로 전체 폭을 쓰고, 헤더 좌측 상단 **☰ 버튼**을 누르면 좌측에서 테마별 드로어(300px, `min(300px,86vw)`)가 열린다. 헤더에는 ☰ · 로고 · 🌐 KO · 통합 계정 · 무료 진단이 남는다(데스크톱에서 숨기던 헤더 로고 복원).
- **동작(전 화면 공통)**: `assets/rail.js` — ☰ 열기/닫기, 베일(바깥) 클릭·✕·ESC 닫기, 메뉴(앵커) 클릭 시 자동 닫힘, `aria-expanded` 동기화, 스크롤 활성 메뉴(`aria-current`) 유지. 1120px 기준 `matchMedia` 자동 닫힘·폭 조건 분기를 삭제해 데스크톱과 모바일이 같은 코드 경로를 쓴다.
- **CSS**: `assets/geo.css` 끝 레일 블록에서 `@media (min-width:1120px){body.has-rail{padding-left:264px} …}` 를 제거하고, 드로어 규칙(왼쪽 -320px → `body.rail-open`에서 0, `visibility`, 그림자, `body.rail-open{overflow:hidden}`)을 미디어쿼리 밖으로 올렸다. `≤1119px`에는 헤더 패딩(14px)만 남긴다. `<noscript>`는 레일·베일·☰만 숨기고 상단 메뉴·로고를 되살린다(자바스크립트 없이도 메뉴 사용 가능).
- **무손상 확인**: 4개 테마군 메뉴(진단·자동 점검 / 왜 GEO·요금 / AIDODO 플랫폼 / 계정·문의), 5개국어 번역(KO·EN·JA·VI·ZH), 진단 폼·업종 칩·2차 미니 통계·요금 카드 5·상담 다이얼로그·FAQ 5 그대로. `scripts/geo-audit.mjs` 재측정 **monitor 100/100 · audit 100/100**(감점 0).
- **로컬 검증(`127.0.0.1:8125`, `work/_geo_drawer_qa.py`)**: 1440×900 · 390×844 × KO/EN — 기본 상태 레일 왼쪽 -320px·`body padding-left 0px`·본문 1440/1120 폭, ☰ 클릭 후 드로어 left 0·폭 300·베일 표시·`aria-expanded=true`, 닫기 4경로(베일·✕·ESC·메뉴 클릭) 전부 성공, 메뉴 클릭 시 앵커 상단 80px·활성 메뉴 이동·오버플로 해제, **가로 넘침 0px**(열림/닫힘/언어 전환 모두), 페이지 에러 0·콘솔 에러 0(로컬 오리진 CORS 프로브 1건은 로컬 한정, 라이브 0).
- **폭 스윕(`work/_geo_rail_sweep.py`)**: 320·360·390·430·600·768·1024·1119·1120·1280·1440·1920 × KO/EN 24회 — 가로 넘침 0px·헤더 마지막 요소가 뷰포트 안·브랜드 표시·레일 -320px 유지, 오류 0.
- 스크린샷: `downloads/geo-drawer-1440.png`(기본 접힘) · `geo-drawer-1440-drawer.png`(드로어 열림) · `geo-drawer-390.png` · `geo-drawer-390-drawer.png` · `geo-drawer-1440-en-drawer.png` · `geo-drawer-768.png` · `geo-drawer-1024.png` · `geo-drawer-1920.png`

## 2026-12-17 — 🎨 좌측 테마별 사이드메뉴(264px 레일) · 모바일 ☰ 서랍

- **무엇**: `aidodo.kr`·`b2b.aidodo.kr`·`bpo.aidodo.kr`와 같은 **좌측 고정 레일(264px) + 모바일 서랍**을 geo 홈에 넣었다. 상단 메뉴 9개(`#nav`)는 레일로 옮기고 헤더에는 **🌐 KO · 통합 계정 · 무료 진단**만 남겼다(데스크톱에서는 레일 상단 브랜드가 로고를 맡으므로 헤더 로고는 숨김).
- **테마 그룹(실제 섹션·앵커만)**: ①**진단 · 자동 점검** — 무료 진단(`#diagnose`) · 실측 리포트(`#report`) · 2차 에이전트 4종(`#g2`) · 에이전트 콘솔(`/agents/`) · 업종 트렌드(`/trends/`) ②**왜 GEO · 요금** — 왜 GEO인가(`#why`) · 요금·구독(`#plans`) · 다음 단계·연결(`#connect`) · 자주 묻는 질문(`#faq`) ③**AIDODO 플랫폼** — 진단·클라우드(AXC·Cloud·GEO) / 매장·기록(KAMF·PRO·Showcase) / 거래·위탁(B2B·BPO·Pay) 3줄 ④**계정 · 문의** — 통합 회원(SSO)·대표 허브·통합 고객센터(CS)·판크 명함. 레일 하단 고정 CTA는 「무료 AI 진단 → geo.aidodo.kr」.
- **동작**: `assets/rail.js` — ☰ 열기/닫기, 바깥(베일)·✕·ESC 닫기, 링크 클릭 시 자동 닫힘, 1120px 이상으로 커지면 자동 닫힘, 스크롤 위치에 따른 **활성 메뉴(aria-current)** 표시(활성 항목은 레일 안에서만 스크롤 정렬). CSS는 `assets/geo.css` 끝에 추가(레일·서랍·헤더 정리).
- **다국어**: 레일 라벨은 `data-i18n`으로 **KO·EN·JA·VI·ZH 5개 언어** 키 21개(`railh.*`·`rail.*`·`railp.*`)를 `assets/i18n.js`에 추가 — 언어를 바꾸면 레일도 즉시 바뀐다.
- **기존 기능·점수 무손상**: 상단 메뉴는 DOM에 그대로 두고 CSS로만 숨겼으며(스크립트 없이도 `<noscript>`에서 복구) 진단 폼·업종 칩·6개 에이전트·요금 카드 5·상담 다이얼로그·FAQ 5·2차 미니 통계·푸터 링크 10/14 전부 그대로 동작. `scripts/geo-audit.mjs` 재측정 **monitor 100/100 · audit 100/100**(title 60자·JSON-LD·hreflang 등 16항목 유지).
- **중복 링크 정리**: 헤더 `.acct-fallback`에 `data-aidodo-fallback`을 달아, 계정 위젯이 뜨면 정적 「내 계정」 링크가 사라지게 했다(위젯이 막히면 링크는 그대로 남는다) — 가족 사이트 헤더와 같은 방식.
- **로컬 검증(127.0.0.1:8125)**: 1440×900 · 390×844 × KO/EN — 레일 264px 고정·`body padding-left 264px`·헤더 292→1412, 메뉴 클릭 시 앵커 상단 80px·활성 메뉴 이동(01 → 요금·구독 → 자주 묻는 질문), 서랍 열림/클릭 닫힘/ESC 닫힘·베일, **가로 넘침 0px**, 페이지 에러 0. 폭 스윕 320~1920 × KO/EN 24회 **전부 넘침 0px·오류 0**. (로컬에서만 `api.aidodo.kr` CORS 프로브 콘솔 1건 — 로컬 오리진 때문이며 라이브에서는 0건.)
- 스크린샷: `downloads/geo-rail-ko-1440.png` · `geo-rail-ko-390-drawer.png` · `geo-rail-en-1440.png`

## 2026-12-17 — ♻️ 재귀 개선 3단계: GEO AI 인용 자가 최적화 루프 (`scripts/geo_self_improve.py`)

- **무엇**: 2차 모니터링이 '측정'에서 끝나던 것을 **진단 → 처방 → 패치 → 재측정 → 기록** 고리로 바꿨다.
  - `scripts/geo-audit.mjs` — 임의 주소를 **12항목(2차 모니터링)** 과 **16항목(홈 1차 진단과 같은 규칙)** 두 자로 동시에 잰다. 로컬 스테이징(`127.0.0.1`)도 그대로 잴 수 있다.
  - `scripts/geo_self_improve.py` — 감점 항목만 골라(`status=pass` 인데 `got<max` 인 **숨은 감점** 포함) 패치를 만들고, 사이트 사본을 띄워 **패치 하나씩 단독 적용 → 재측정 → 이득 없거나 다른 항목을 깎으면 되돌림**. 결과는 `GEO_IMPROVE_LOG.md`.
  - 안전장치: FactGuard(사이트 원문에 없는 문장·수치·최상급·'100% 보장'은 거부) · `--dry-run`(기본) · `--selftest`(모의 감점 7종 + 거짓 패치 5종 + 원본 무변경 검증) · 쓰기는 이 저장소 안에서만.
- **실측으로 잡은 실제 감점(원인 진단)**: 2026-12-17 커밋 `db9a0a3`(점수명 'AI 검색 기술 준비도(Technical Readiness)' 반영)에서 `<title>` 이 56자 → **82자**가 되어 70자 초과 → `meta` 10점 → 9점, **사이트 100 → 99**. 2차 리포트에는 `미통과 항목 —` 로만 보여 원인이 드러나지 않던 건(숨은 감점)이다.
- **처방·검증·배포**: 제목에서 `(Technical Readiness)` 만 지워 **60자**로 축약(새 문구를 쓰지 않고 지우기만 함) → 스테이징 재측정 **99 → 100**(12항목) 확인 후 라이브 반영. 같은 영문 표기는 description·OG·JSON-LD·본문·FAQ 에 그대로 남아 있다.
- **자체 검증(`--selftest`, 7케이스)**: llms-full.txt 삭제 93→100 · FAQPage 삭제 81→100 · hreflang 삭제 91→100 · OG 삭제 96→100 · sitemap 삭제 91→100 · robots 삭제 87→100 · 제목 82자 99→100 — 전부 무결 기준선 회복. 거짓 패치 5종(가짜 요금·최상급·100% 보장·없는 수치·출처 없는 문장) 전부 차단, 원문 문장은 통과, dry-run 원본 무변경.
- **다른 사이트에도 같은 루프가 도는지(읽기 전용 스테이징 검증)**: `pro.aidodo.kr` 사본에 돌려 **86→100**(12항목)·**84→100**(16항목). 적용 패치 3종 — ①페이지의 실제 접이식 FAQ(`details/summary`) 원문으로 FAQPage JSON-LD(2문항) ②llms.txt 전문+페이지 발췌로 llms-full.txt ③기존 JSON-LD에 Organization 블록(조직 엔티티가 없어 4/10이던 항목). pro 저장소에는 **쓰지 않았다**(다른 저장소는 읽기 전용 원칙). 실행 기록: `GEO_IMPROVE_LOG.md`.
- **입력 경로 2종**: ①`--from-snapshot` 2차 모니터링 JSON(10곳 처방서) ②`--audit-json` `POST /v1/geo/audit` 응답(홈 1차 진단 결과). 라이브 API로 geo 100/100·pro 90/100 실측 확인 후 입력으로 사용.
- **되돌림 검증**: 이득이 없는 패치는 스테이징에서 자동 되돌림(selftest 케이스).
- **남은 일(제안)**: 패밀리 다른 9곳은 이 엔진이 고치지 않는다(읽기 전용). 처방서는 `.qa/selfimprove/proposals/<host>/PRESCRIPTION.md`. 2차 리포트(`/agents/`)가 `status=pass` 인데 `got<max` 인 **숨은 감점**을 표시하지 않는 문제는 별도 수정 후보.

## 2026-12-17 — 점수·상품명을 'AI 검색 기술 준비도(Technical Readiness)'로, 요금 결제·해지·환불 조건 (커밋 `db9a0a3`)

- **지적사항**: 점수·상품명이 측정 범위(기술 항목)보다 큼 / 유료 구독의 결제·해지·환불 흐름 미완성.
- **변경**:
  - 점수명: AI 인식 점수 → **AI 검색 기술 준비도(Technical Readiness)**. 히어로·레이더·리포트·FAQ·요약·title/meta/JSON-LD·llms·5개국어(i18n.js) 전부. "실제 AI 검색 노출 순위가 아니라 llms.txt·JSON-LD·robots.txt·메타 등 기술 항목 점검" 문구를 히어로·요금 리드·FAQ·JSON-LD에 명시. 기존 '노출 비보장' 고지 유지.
  - 상품명: 무료 진단 → **무료 기술 진단**, 소상공인/전문가/기업 GEO → **소상공인·전문가 기술 구독**, **기업 기술 구독 Basic**, Enterprise → **Enterprise 기술 구독**. 2차 에이전트 제목 "AI 검색 기술 정합성 스코어보드", "AI 인용 기술 준비도".
  - 요금표 아래 **결제·해지·환불 조건 박스** 신설(5개국어): 결제 방법(이 화면은 상담 접수만, 온라인 자동결제 아님, 담당자 회신으로 범위·계약 확정 후 세금계산서·계좌이체) · 해지(월 단위, 다음 결제일부터 종료, 위약금 없음) · 환불(개시 전 전액, 개시 후 제공 기간 공제, 회사 귀책 전액). 요금 h2 "진단은 무료, 기술 점검 구독은 상담 후 계약", 버튼 "상담 신청", 신청 다이얼로그 "GEO 플랜 상담 신청"으로 실제 흐름(리드 접수)과 일치.
- **라이브 검증(2026-12-17 06:30 UTC)**: `/`·`/agents/` × 1440×900·390×844 = 4회 + `?lang=en` 2회 — 전부 200 · 콘솔 에러 0 · 가로 넘침 0px. 신규 문구·조건 박스 노출 확인. (ko 외 ja·zh 1440/390 넘침 0, vi 1440은 기존 헤더 nav 넘침이 86→71px로 줄었으나 미해결.)
- 스크린샷: `downloads/axc_geo_20261217/geo-home-plans-terms-1440.png` · `-390.png` · `geo-home-hero-full-1440.png` · `geo-home-hero-full-390.png` · `geo-agents-1440.png` · `geo-agents-390.png`

## 2026-12-16 — 4번: 업종별 AI 인용·질문 트렌드 수집기 + 라이브 대시보드 (`243ed9e`·`853b385`)

- **화면**: https://geo.aidodo.kr/trends/ · **데이터**: https://geo.aidodo.kr/data/industry-trends.json
- **수집기**: `scripts/industry-trends.mjs` (Node 22, 의존성 0). 5개 업종 — ①K-뷰티·화장품 OEM/수출 ②나트랑·다낭 관광/마사지/한식당(KAMF) ③반도체·정밀가공·소재 B2B ④AI 고객센터·아웃소싱(BPO) ⑤공공기관 무인수납기·AX.
- **소스(전부 실호출)**: Google 자동완성(ko)·DuckDuckGo 자동완성(kr) → 질문/검색 수요 · Daum 통합검색 상위(m.search.daum.net, 질의당 2페이지) → 인용 도메인·제목 · Gemini 2.5 Flash(`GEMINI_API_KEY`) → AI 실제 답변·추천 브랜드·AI 예상 질문 · OpenStreetMap Nominatim → 나트랑 실재 매장. 브랜드 도메인은 HTTP 응답, 상호는 Daum 재검색으로 교차 확인.
- **실측값(2026-12-16 14:44Z 실행, 소요 178초)**: 질문 70(업종당 14) · 인용 도메인 24(업종 1~12) · AI 추천 브랜드 13곳(4/5 업종, 도메인 응답 확인 5 · 403 차단 1) · 브랜드 결합 질의 노출 1/10 · 우리 도메인 상위 인용 0, 케이알시스 블로그(krsys.tistory.com) 1(무인수납기 업종 4회 노출).
- **실측 교훈**: 대표 검색 질의의 상위는 대부분 `blog.naver.com`(K-뷰티 18회·나트랑 36회·반도체 22회·BPO 24회) — 후기·비교 콘텐츠가 AI 인용의 1차 경쟁자다. 나트랑은 AI가 상호(제이스파·아나스파·고향식당·서울식당)만 답하고 도메인을 주지 않아 KAMF 등록 정보(주소·전화·영업시간)가 그 자리를 채울 수 있다.
- **정직성 처리**: 측정하지 못한 칸은 `미실측`으로 표시하고 추정값을 넣지 않는다. Gemini 무료 크레딧 소진(HTTP 402)으로 5번째 업종 AI 응답은 미실측 — 스크립트가 이전 성공분이 있으면 그대로 이어받고(`carried_from`), 없으면 비워 둔다.
- **라이브 검증(2026-12-16 23:36 KST)**: `/trends/` 200 · 1440×900·390×844 **가로 넘침 0px(문서 scrollWidth = innerWidth)** · 탭 5개 전환 시 콘솔 오류 0 · JSON/질문 CSV/인용 CSV 다운로드 정상(7,886B·5,404B, UTF-8 BOM) · 홈 내비 `업종 트렌드` 연결·sitemap·llms.txt 반영.
- 스크린샷: `work/geo-trends-shots/` (1440 상단·탭2, 390 전체, kiosk 미실측 카드).

## 2026-12-15 — 운영 담당·문의 창구를 문서아 본부장으로 (커밋 `dceeff2`)

- **담당**: 문서아 · **GEO AI검색·플랫폼 기술 본부장 (23년 차)** · 판크 명함 https://panc.krsys.net/c/cmxofc2na00c3ds6zbgyaaogp · godori@aidodo.kr
- **교체 범위**: 문의 메일 `ydlee@krsys.net` → `godori@aidodo.kr`(index·agents·i18n.js 5개국어 오류 문구·llms), 푸터 운영 주체 「운영: 주식회사 케이알시스 · GEO AI검색·플랫폼 기술 본부 (본부장 문서아 · 23년 차)」 + 「판크 명함 — 문서아 본부장 ↗」 링크(홈·agents, KO/EN/JA/VI/ZH 사전 키 `foot.desc`·`foot.panc`·`g2.foot.*` 동기), llms.txt 문의·llms-full.txt operator.
- **유지**: 법적 사업자 표기, JSON-LD founder(이영도) — 사이트 정체성 정보.
- **라이브 검증(2026-12-15)**: `/`·`/agents/` × 1440×900·390×844 = **4회 로드 전부 200 · 콘솔 에러 0 · 페이지 가로 넘침 0px**, 본부장 이름·판크 링크 노출. 다국어 라이브 확인: `?lang=ja`·`?lang=zh` 푸터 「運営：KRSYS Inc. · GEO AI検索・プラットフォーム技術本部（本部長：Moon Seo-a、23年目）」 · 「运营：…（本部长 Moon Seo-a，23年）」 정상. `ydlee@krsys.net` 잔존 0건.

## 2026-12-14 — 상호명 후보 선택 진단 · 모바일 잘림·점수 가독성 (`53f3ec9`)

대표님 지시: "검색에서 한글·영어 등 홈페이지 주소를 안 치더라도 나올 수 있게, 중복이 있으면 여러 개를 표시해 고를 수 있게" · "1차·2차 에이전트 점수가 다 똑같던데".

### 1) 상호명만으로 찾고, 여럿이면 골라서 진단

- `POST /v1/geo/audit` 응답의 `directory_matches`(KAMF 매장)·`registry.companies.matches`(기업 DB)·`resolution`(공식 도메인 목록)을 한 목록으로 합쳐 **2곳 이상이면 바로 진단을 끝내지 않고** 리포트 자리에 후보 카드를 먼저 편다.
  - 제목: 「🔍 일치하는 매장·기업 N곳 발견 — 진단할 곳을 선택해 주세요」 (5개국어).
  - 카드: 상호·(동)·주소/지역·업종·도메인, **홈페이지 연결/없음·KAMF 등록·사장님 동의** 배지, **[이곳 진단하기]** 버튼.
  - 실측: `강남구 스타벅스` → 5곳(포이·대치·청담·삼성·도곡역), `테크` → 기업 3곳(티에이치테크·엔에스테크·에이스테크).
- 버튼을 누르면 그 대상만 재조회한다 — 홈페이지가 있으면 **그 주소로 16항목 실측**, 없으면 **시·군·구 + 상호**로 다시 찾아 **KAMF 준비도 7항목**. 목록은 남기고 선택 카드를 강조하며 리포트로 스크롤한다.
  - 실측: `스타벅스 대치` 선택 → KAMF 준비도 **35/100 D**(매장 정보·디렉토리 ✓, 동의·홈페이지·메뉴·영업시간·예약 ×). `엔에스테크` 선택 → ns-techlaser.com 16항목 **52/100 C**.
- 상호만으로 못 찾으면(`mode=name`, 후보 0) **지역 고르기 카드**가 뜬다 — `data/kamf-regions.json`(16개 시·도 256개 시·군·구, KAMF manifest에서 생성)에서 고르면 `시·군·구 + 상호`로 재검색. 실측: `스타벅스` → 서울특별시 강남구 → 후보 5곳.
- 신규 문구 27키(`pick.*`·`area.*`) 5개국어, 캐시 무효화 `v=20261214d`.

### 2) 모바일 잘림 — 원인과 수정

- 스크린샷(13681)의 좌우 잘림은 **글자가 커진 상태(휴대폰 글자 크기/확대)에서 긴 토큰이 줄바꿈되지 않아** 생긴 가로 넘침이었다. 실측: 글자 1.4배에서 첫 화면 581px·`/agents/` 1034px(뷰포트 360px).
- 히어로·섹션 머리·FAQ·후보 카드의 `p`/`summary`에 `overflow-wrap:anywhere;word-break:break-word`를 적용하고, 스코어보드·미니 띠의 고정 px 열을 `minmax(0,…)`로 바꿔 **320/360/390 모두 가로 넘침 0px**(글자 1.4배에서도 0).
- `html{overflow-x:clip}`은 sticky 헤더(`.site-header`·`.g2-tabs`)를 깨뜨려 되돌렸다 — 레이아웃 자체를 고쳐 클리핑에 기대지 않는다(검증: 스크롤 후 헤더 top=0, 탭 top=56).

### 3) 점수 가독성 — "다 똑같아 보이던" 문제

- 첫 화면 미니 띠: 점수를 10.5px 회색 → **14px(400px 이하 13px) 굵게 + 등급색**(A 초록·B 청록·C 주황·D 빨강), 막대 7px. 실측 100·86·78·90·79·100·86·86·86·100이 한눈에 갈린다.
- `/agents/` 스코어보드: 점수 17px → **23px(모바일 22px) 등급색**, `«/100»`은 모바일에서 숨겨 `100`이 두 줄로 쪼개지던 문제 제거. KPI 4칸은 390px에서 1열→**2열**로 줄여 스크롤 길이를 절반 가까이 줄였다.
- 첫 화면 미니 띠에 **「1차 진단 = 내 사업 1곳 16항목 정밀 · 2차 에이전트 = 패밀리 10곳 매일 감시·보수」** 한 줄 범례(5개국어) 추가 — “1차·2차 내용이 뭐냐”는 질문을 화면에서도 답한다.

### 4) 검증 (Playwright · 라이브 https://geo.aidodo.kr)

| 항목 | 1440 | 390 | 360 | 320 |
|---|---|---|---|---|
| 가로 넘침 | 0px | 0px | 0px | 0px |
| 글자 1.4배 넘침 | 0px(헤더 제외) | 0px | 0px | 0px |
| 콘솔 에러(로드) | 0 | 0 | 0 | 0 |

- 상호 검색 → 후보 5곳 → 2번째 선택 → 리포트 35/100 D: 라이브 통과(실 API·CORS 실제 환경).
- 지역 고르기: 시·도 17옵션(선택 안내 포함) → 강남구 → 후보 5곳: 라이브 통과.
- 5개국어(ko·en·ja·vi·zh): 후보 제목·버튼·배지·지역 카드·미니 범례 모두 번역, 390에서 넘침 0.
- 스크린샷: `work/geo-shots/geo-pick-live-390.png`·`geo-pick-live-report-390.png`·`geo-pick-live-1440.png`·`geo-area-live-390.png`·`geo-index-g2-live-390.png`·`geo-agents-table-live-390.png`

### 5) 남은 일

- 시·군·구 이름이 여러 시·도에 있는 경우(중구·동구 등) API `detectArea`가 이름만 보고 첫 지역을 고른다 — 지역 코드를 받는 API 파라미터가 필요(별도 저장소 `b2b-aidodo-api`).
- 상호만으로는 전국 318만 곳을 한 번에 훑지 않는다(지역 선택 필요). 전국 이름 색인을 만들면 이 한 단계를 없앨 수 있다.

## 2026-12-14 — GEO 2차 4종 에이전트 · 자동 점검 (`/agents/`)

1차 진단(16항목·6 에이전트)은 **한 번의 측정**입니다. 2차는 AIDODO 패밀리 **10개 사이트를 같은 12항목으로 계속 감시**하고, 생성기와 개선 패치를 그 자리에서 내놓습니다.

### 1) 4종 에이전트

| 에이전트 | 화면 | 하는 일 |
|---|---|---|
| AGENT 01 인용 모니터링 | `/agents/#monitor` | 10곳 robots.txt·AI 크롤러·sitemap.xml·llms.txt·llms-full.txt·JSON-LD(문법 포함)·FAQPage·제목/설명/OG·canonical·hreflang·연락처·html lang → 12항목 100점, 항목별 근거 |
| AGENT 02 JSON-LD 생성·검증 | `/agents/#jsonld` | 매장(LocalBusiness 12업종)·기업(Organization)·전문가(Person+Service)·서비스(Service+Offer) · 전화 공개 동의·예약 API·리뷰 평점 금지 규칙 검사, 오류 0·`[확인 필요]` 0 판정, 복사·내려받기 |
| AGENT 03 llms.txt 생성 | `/agents/#llms` | 소개·서비스·위치·FAQ·링크·위임 안내·생성 고지 **7절**을 **5개 언어**로 생성, 절·바이트·`[확인 필요]` 수 표시 |
| AGENT 04 개선 제안 | `/agents/#fix` | 빠진 FAQ·요금·위임 안내·다국어 태그·robots 규칙·sitemap·canonical·연락처·깨진 JSON-LD를 **복사 가능한 패치**로 |

- 엔진: `assets/g2/core.js` — **브라우저와 Node가 같은 코드**를 씁니다(UMD). 점수는 실측값으로만 계산하며, 읽지 못한 값은 0, 확인되지 않은 값은 `[확인 필요]`입니다.
- 화면: `agents/index.html` + `assets/g2/agents.js` + `assets/g2/agents.css` + `assets/g2/i18n2.js`(5개국어 175키). 저장된 점검 결과(`data/geo-monitor.json`)를 즉시 그려 주고, **[지금 라이브 재실측]** 은 방문자 브라우저에서 10곳을 직접 다시 읽습니다(모든 패밀리 사이트가 `access-control-allow-origin: *`).
- 첫 화면: `#g2` 섹션(10곳 미니 스코어보드, `assets/g2/home.js`)과 내비 `2차 에이전트` 링크. `llms.txt`·`llms-full.txt`(9절)·`sitemap.xml`(6 URL, /agents/ 포함) 갱신.

### 2) 자동 점검 (자동 배포)

- `scripts/geo-monitor.mjs` → 10곳 실측 → `data/geo-monitor.json`(약 80KB, 사이트별 12항목·근거·개선 패치) + 사람이 읽는 `reports/geo-monitor-latest.md`(점수표·공통 미통과·사이트별 제안·점수 규칙).
- `scripts/geo-monitor.workflow.yml` = GitHub Actions 워크플로 사본(매일 21:00 UTC = **06:00 KST**, `workflow_dispatch` 포함). **이 저장소에 연결된 GitHub App 에 `workflows` 권한이 없어 푸시가 거절**되었습니다(`refusing to allow a GitHub App to create or update workflow`). 권한이 생기면 `.github/workflows/geo-monitor.yml` 로 복사해 커밋하면 그때부터 매일 자동 실행·자동 커밋·Pages 재배포가 됩니다.
- 그때까지의 대체 경로: 워크스페이스 예약 작업(`scheduled-actions/geo-2차-인용-모니터링/`)이 같은 스크립트를 돌려 `data/geo-monitor.json` 을 커밋합니다.

### 3) 라이브 10곳 실측 (배포 후 · 2026-12-14 04:51 UTC)

| 사이트 | 정합성 | 등급 | AI 인용 준비도 | 미통과 항목 | 개선 제안 |
|---|---|---|---|---|---|
| `aidodo.kr` | 100 | A | 100% | — | 0 |
| `pro.aidodo.kr` | 86 | B | 72% | llms_full, faq | 3 |
| `b2b.aidodo.kr` | 78 | C | 72% | llms_full, faq, hreflang | 4 |
| `bpo.aidodo.kr` | 90 | A | 88% | llms_full, hreflang | 4 |
| `kamf.aidodo.kr` | 79 | C | 58% | llms_full, jsonld, faq | 4 |
| `cs.aidodo.kr` | 100 | A | 100% | — | 0 |
| `cloud.aidodo.kr` | 86 | B | 88% | llms_full, hreflang | 3 |
| `pay.aidodo.kr` | 86 | B | 88% | llms_full, hreflang | 4 |
| `showcase.aidodo.kr` | 86 | B | 72% | llms_full, faq | 4 |
| `geo.aidodo.kr` | 100 | A | 100% | — | 0 |

- 평균 **89/100 B** · 항목 통과 **104/120 (87%)** · AI 인용 준비도 평균 **84%** · 개선 제안 **26건**
- 최하점 `b2b.aidodo.kr` 78 C(FAQPage·hreflang 없음, robots AI 규칙 미명시) · 최고점 `aidodo.kr`·`cs.aidodo.kr`·`geo.aidodo.kr` 100 A
- 실제로 잡힌 결함: **`kamf.aidodo.kr` JSON-LD 문법 오류** — `itemListElement` 배열 마지막 쉼표(`,]`) 때문에 AI 크롤러가 홈의 구조화 데이터 전체를 읽지 못합니다(수정 전 79 C · 인용 58%). KAMF 저장소 수정 필요(이 저장소 범위 밖).
- `llms-full.txt` 7곳 없음 · `FAQPage` 4곳 없음 · `hreflang` 4곳 없음 · `sitemap.xml` URL 3개 미만 1곳(`geo` → 이번에 6개로 확장).

### 4) 검증 (Playwright · 라이브 https://geo.aidodo.kr/·/agents/)

| 항목 | 1440×900 | 390×844 | 320×640 |
|---|---|---|---|
| 가로 넘침 | 0px | 0px | 0px |
| 콘솔 에러(로드) | 0 | 0 | 0 |
| 헤더 요소 겹침 | 없음 | 없음 | 없음 |

- `/agents/` 스코어보드 10행 · KPI 4장 · 개선 제안 26장 · 4탭 전환 시 넘침 0.
- **[지금 라이브 재실측]**: 10곳 32초 실측 → 평균 89/100, 행 10, 제안 26 → 콘솔에 사이트별 **404 네트워크 로그**(예: 없는 `/llms-full.txt`)가 남습니다. 이는 측정 결과 자체이며 페이지 오류가 아닙니다(로드 시에는 0).
- 5개국어(ko·en·ja·vi·zh): `html lang`·히어로·탭·스코어보드·점검 시각 문구가 각 언어로 출력, 넘침 0.
- JSON-LD 생성기: 자사 `geo` 프리셋 → `Service`+`WebSite`+`Offer` 생성, 오류 0·`[확인 필요]` 1(`price`) → **게시 보류** 표시(설계대로). 전화 공개 동의 미체크 시 `telephone` 경고.
- llms.txt 생성기: `geo` 프리셋 → 7절 생성, `[확인 필요]` 개수·바이트 표시.
- 스크린샷: `work/geo-shots/geo2-live/` (`home-1440|390.png`, `home-g2-1440|390.png`, `agents-1440|390.png`, `agents-jsonld|llms|fix-*.png`, `agents-live-1440.png`, `agents-lang-*-1440.png`).

### 5) 커밋

- `7ed2147` feat(geo): GEO 2차 4종 에이전트 — 인용 모니터링·JSON-LD 생성·llms.txt 생성·개선 제안 (/agents/)
- `16dfe71` docs(geo): 배포·검증 기록 + 배포 후 10곳 재실측(geo 97→100 A, KAMF JSON-LD 문법 오류 확인)
- `417ef8c` feat(geo): `reports/geo-monitor-latest.md` 자동 생성·문서 링크
- `55ab963` chore(geo): 캐시 무효화 쿼리 `v=20261214c` — 배포 직후 10분 CDN 캐시(`max-age=600`) 때문에 이전 `core.js` 가 로드되던 것을 확인하고 올림(영업시간 범위 확장이 라이브에서 동작함을 재확인)

### 6) 남은 일

- GitHub App `workflows` 권한 → `.github/workflows/geo-monitor.yml` 커밋(매일 자동 점검 가동).
- `kamf.aidodo.kr` JSON-LD 쉼표 수정(별도 저장소) · `b2b/bpo/pay` robots.txt 에 AI 크롤러 명시 규칙 추가.
- `llms-full.txt`·`FAQPage`·`hreflang` 미비 7/4/4곳은 AGENT 04 패치를 각 저장소에 적용.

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
