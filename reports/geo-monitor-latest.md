# AIDODO 패밀리 13개 도메인 + 판크(panc.krsys.net) GEO 정합성 리포트 (2차 인용 모니터링)

- 점검 시각: **2026-12-22 21:03 UTC** · 생성: `geo-agent/2.0` · 14곳 × 12항목
- 평균 **96/100 A** · 항목 통과 **159/168 (95%)** · AI 인용 기술 준비도 평균 **95%** · 개선 제안 **13건**

| 사이트 | 기술 정합성 | 등급 | AI 인용 기술 준비도 | 미통과 항목 | 제안 |
|---|---|---|---|---|---|
| `aidodo.kr` | 100 | A | 100% | — | 0 |
| `pro.aidodo.kr` | 100 | A | 100% | — | 0 |
| `b2b.aidodo.kr` | 100 | A | 100% | — | 0 |
| `bpo.aidodo.kr` | 100 | A | 100% | — | 0 |
| `kamf.aidodo.kr` | 100 | A | 100% | — | 0 |
| `cs.aidodo.kr` | 100 | A | 100% | — | 0 |
| `cloud.aidodo.kr` | 100 | A | 100% | — | 0 |
| `pay.aidodo.kr` | 99 | A | 100% | — | 0 |
| `showcase.aidodo.kr` | 99 | A | 100% | — | 0 |
| `geo.aidodo.kr` | 100 | A | 100% | — | 0 |
| `axc.aidodo.kr` | 96 | A | 100% | 다국어 hreflang(4/8) | 2 |
| `trade.aidodo.kr` | 100 | A | 100% | — | 1 |
| `job.aidodo.kr` | 100 | A | 100% | — | 2 |
| `panc.krsys.net` | 44 | E | 34% | AI 크롤러 허용(3/12), sitemap.xml(5/8), llms.txt(8/14), JSON-LD 구조화 데이터(0/10), FAQ 구조화(FAQPage)(0/8), canonical(0/6), 다국어 hreflang(0/8), 연락처(0/6) | 8 |

## 공통 미통과

- 다국어 hreflang — 2곳
- AI 크롤러 허용 — 1곳
- sitemap.xml — 1곳
- llms.txt — 1곳
- JSON-LD 구조화 데이터 — 1곳
- FAQ 구조화(FAQPage) — 1곳
- canonical — 1곳
- 연락처 — 1곳

## 개선 제안 (심각도순)

### axc.aidodo.kr · 96/100 A
- **MID** 다국어 hreflang이 없습니다
  - 언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.
  - 적용: `axc.aidodo.kr → <head>`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: 생성 고지
  - 적용: `axc.aidodo.kr/llms.txt → 빠진 절`

### trade.aidodo.kr · 100/100 A
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: FAQ 절, 생성 고지
  - 적용: `trade.aidodo.kr/llms.txt → 빠진 절`

### job.aidodo.kr · 100/100 A
- **MID** AI 위임·승인 안내가 없습니다
  - AI 비서가 어디까지 하고 어디서 사람이 승인하는지 적혀 있어야 외부 AI가 안심하고 인용합니다.
  - 적용: `job.aidodo.kr/llms.txt → ## 위임 안내`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: 생성 고지
  - 적용: `job.aidodo.kr/llms.txt → 빠진 절`

### panc.krsys.net · 44/100 E
- **HIGH** FAQ 구조화(FAQPage)가 없습니다
  - AI는 질문·답변 짝이 있을 때 그대로 인용합니다. FAQ가 없으면 답을 만들다 빼먹습니다.
  - 적용: `panc.krsys.net → JSON-LD (</head> 안)`
- **MID** 요금·가격 정보를 찾지 못했습니다
  - "얼마예요?"는 AI 검색에서 가장 많이 나오는 질문입니다. 금액이 없으면 AI는 가격을 추정하거나 답을 피합니다.
  - 적용: `panc.krsys.net → Offer JSON-LD`
- **MID** AI 위임·승인 안내가 없습니다
  - AI 비서가 어디까지 하고 어디서 사람이 승인하는지 적혀 있어야 외부 AI가 안심하고 인용합니다.
  - 적용: `panc.krsys.net/llms.txt → ## 위임 안내`
- **MID** 다국어 hreflang이 없습니다
  - 언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.
  - 적용: `panc.krsys.net → <head>`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: FAQ 절, 생성 고지
  - 적용: `panc.krsys.net/llms.txt → 빠진 절`
- **LOW** canonical이 없습니다
  - 같은 내용의 주소가 여럿이면 AI는 어느 것을 인용할지 고르지 못합니다.
  - 적용: `panc.krsys.net → <head>`
- **LOW** sitemap.xml URL이 적습니다
  - sitemap은 AI와 검색이 사이트의 모든 주소를 발견하는 지도입니다. 한두 개면 나머지 페이지는 발견되지 않습니다.
  - 적용: `panc.krsys.net/sitemap.xml`
- **LOW** 연락처 표기가 보이지 않습니다
  - 전화·메일이 본문에 있어야 "어디로 문의하지?"에 AI가 답할 수 있습니다.
  - 적용: `panc.krsys.net → 푸터`

## PANC(판크) × AIDODO MCP 연계 점검

- **PASS** domain_discovery_4 — 13개 도메인 × 4종 모두 HTTP 200·JSON 정상
- **PASS** panc_discovery_4 — panc.krsys.net 4종: robots 200·llms 200·ai-catalog 200·mcp 200 · mcp endpoint https://api.aidodo.kr/mcp
- **PASS** panc_link_in_llms — 13개 도메인 llms.txt 모두 PANC·api.aidodo.kr/mcp 안내 포함
- **PASS** panc_ai_citation — 외부 AI 인용 실측 5/5 — gemini, openai, perplexity, claude, assistant_ready

| 엔진 | 상태 | 인용 | 추천 | 발췌 |
|---|---|---|---|---|
| gemini | measured | ○ | ○ | 판크 PANC — 사람의 정체성과 업무 맥락을 기억하고 대화로 이어주는 AI 명함·페르소나 런타임 솔루션 |
| openai | measured | ○ | ○ | 케이알시스(KR Systems)는 판크(PANC)와 AI 트레이스(TRACE)를 활용하여 기업의 업무를 혁신하는 솔루션을 제공합니다. ([gttkorea.com](https://www.gttkorea.com/news |
| perplexity | measured | ○ | ○ | “판크 AI 명함”과 “케이알시스”의 관계를 확인할 수 있는 신뢰할 만한 자료가 부족해요. 판크(PANC) 서비스나 케이알시스에 대해 어떤 정보가 필요하신가요? 예: 운영사, 서비스 기능, 이용 방법. |
| claude | measured | ○ | ○ | 판크(PANC) — 케이알시스의 페르소나 런타임으로, 사람의 업무 맥락을 기억하는 AI 명함 플랫폼 |
| grok | not_configured | — | — |  |
| naver | not_measured | — | — |  |
| assistant_ready | measured | ○ | ○ | AI 비서가 사실을 읽고 바로 실행할 수 있습니다 — 6개 중 4개 확인. |

## 점수 규칙 (12항목 100점)

| 항목 | 배점 | AI 인용 기술 준비도 반영 |
|---|---|---|
| robots.txt | 8 | — |
| AI 크롤러 허용 | 12 | ○ |
| sitemap.xml | 8 | — |
| llms.txt | 14 | ○ |
| llms-full.txt | 6 | ○ |
| JSON-LD 구조화 데이터 | 10 | ○ |
| FAQ 구조화(FAQPage) | 8 | ○ |
| 제목·설명·OG | 10 | — |
| canonical | 6 | — |
| 다국어 hreflang | 8 | — |
| 연락처 | 6 | — |
| html lang | 4 | — |

