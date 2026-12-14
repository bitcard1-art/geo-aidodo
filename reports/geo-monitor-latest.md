# AIDODO 패밀리 10곳 GEO 정합성 리포트 (2차 인용 모니터링)

- 점검 시각: **2026-12-14 04:53 UTC** · 생성: `geo-agent/2.0` · 10곳 × 12항목
- 평균 **89/100 B** · 항목 통과 **104/120 (87%)** · AI 인용 준비도 평균 **84%** · 개선 제안 **26건**

| 사이트 | 정합성 | 등급 | AI 인용 준비도 | 미통과 항목 | 제안 |
|---|---|---|---|---|---|
| `aidodo.kr` | 100 | A | 100% | — | 0 |
| `pro.aidodo.kr` | 86 | B | 72% | llms-full.txt(0/6), FAQ 구조화(FAQPage)(0/8) | 3 |
| `b2b.aidodo.kr` | 78 | C | 72% | llms-full.txt(0/6), FAQ 구조화(FAQPage)(0/8), 다국어 hreflang(0/8) | 4 |
| `bpo.aidodo.kr` | 90 | A | 88% | llms-full.txt(0/6), 다국어 hreflang(4/8) | 4 |
| `kamf.aidodo.kr` | 79 | C | 58% | llms-full.txt(0/6), JSON-LD 구조화 데이터(3/10), FAQ 구조화(FAQPage)(0/8) | 4 |
| `cs.aidodo.kr` | 100 | A | 100% | — | 0 |
| `cloud.aidodo.kr` | 86 | B | 88% | llms-full.txt(0/6), 다국어 hreflang(0/8) | 3 |
| `pay.aidodo.kr` | 86 | B | 88% | llms-full.txt(0/6), 다국어 hreflang(0/8) | 4 |
| `showcase.aidodo.kr` | 86 | B | 72% | llms-full.txt(0/6), FAQ 구조화(FAQPage)(0/8) | 4 |
| `geo.aidodo.kr` | 100 | A | 100% | — | 0 |

## 공통 미통과

- llms-full.txt — 7곳
- FAQ 구조화(FAQPage) — 4곳
- 다국어 hreflang — 4곳
- JSON-LD 구조화 데이터 — 1곳

## 개선 제안 (심각도순)

### pro.aidodo.kr · 86/100 B
- **HIGH** FAQ 구조화(FAQPage)가 없습니다
  - AI는 질문·답변 짝이 있을 때 그대로 인용합니다. FAQ가 없으면 답을 만들다 빼먹습니다.
  - 적용: `pro.aidodo.kr → JSON-LD (</head> 안)`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: 생성 고지
  - 적용: `pro.aidodo.kr/llms.txt → 빠진 절`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `pro.aidodo.kr/llms-full.txt`

### b2b.aidodo.kr · 78/100 C
- **HIGH** FAQ 구조화(FAQPage)가 없습니다
  - AI는 질문·답변 짝이 있을 때 그대로 인용합니다. FAQ가 없으면 답을 만들다 빼먹습니다.
  - 적용: `b2b.aidodo.kr → JSON-LD (</head> 안)`
- **MID** 다국어 hreflang이 없습니다
  - 언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.
  - 적용: `b2b.aidodo.kr → <head>`
- **MID** AI 크롤러 명시 규칙이 없습니다
  - 묵시 허용도 동작하지만, 명시 허용은 AI 사업자에게 "읽어도 된다"는 신호를 분명히 줍니다.
  - 적용: `b2b.aidodo.kr/robots.txt → 마지막에 추가`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `b2b.aidodo.kr/llms-full.txt`

### bpo.aidodo.kr · 90/100 A
- **MID** 다국어 hreflang이 없습니다
  - 언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.
  - 적용: `bpo.aidodo.kr → <head>`
- **MID** AI 크롤러 명시 규칙이 없습니다
  - 묵시 허용도 동작하지만, 명시 허용은 AI 사업자에게 "읽어도 된다"는 신호를 분명히 줍니다.
  - 적용: `bpo.aidodo.kr/robots.txt → 마지막에 추가`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: 생성 고지
  - 적용: `bpo.aidodo.kr/llms.txt → 빠진 절`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `bpo.aidodo.kr/llms-full.txt`

### kamf.aidodo.kr · 79/100 C
- **HIGH** FAQ 구조화(FAQPage)가 없습니다
  - AI는 질문·답변 짝이 있을 때 그대로 인용합니다. FAQ가 없으면 답을 만들다 빼먹습니다.
  - 적용: `kamf.aidodo.kr → JSON-LD (</head> 안)`
- **HIGH** JSON-LD 문법 오류 — AI가 이 블록을 읽지 못합니다
  - 배열·객체 끝에 쉼표가 남아 JSON 파싱이 실패합니다
  - 적용: `kamf.aidodo.kr → JSON-LD 수정`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: FAQ 절, 생성 고지
  - 적용: `kamf.aidodo.kr/llms.txt → 빠진 절`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `kamf.aidodo.kr/llms-full.txt`

### cloud.aidodo.kr · 86/100 B
- **MID** 다국어 hreflang이 없습니다
  - 언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.
  - 적용: `cloud.aidodo.kr → <head>`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: FAQ 절, 생성 고지
  - 적용: `cloud.aidodo.kr/llms.txt → 빠진 절`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `cloud.aidodo.kr/llms-full.txt`

### pay.aidodo.kr · 86/100 B
- **MID** 다국어 hreflang이 없습니다
  - 언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.
  - 적용: `pay.aidodo.kr → <head>`
- **MID** AI 크롤러 명시 규칙이 없습니다
  - 묵시 허용도 동작하지만, 명시 허용은 AI 사업자에게 "읽어도 된다"는 신호를 분명히 줍니다.
  - 적용: `pay.aidodo.kr/robots.txt → 마지막에 추가`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: FAQ 절, 생성 고지
  - 적용: `pay.aidodo.kr/llms.txt → 빠진 절`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `pay.aidodo.kr/llms-full.txt`

### showcase.aidodo.kr · 86/100 B
- **HIGH** FAQ 구조화(FAQPage)가 없습니다
  - AI는 질문·답변 짝이 있을 때 그대로 인용합니다. FAQ가 없으면 답을 만들다 빼먹습니다.
  - 적용: `showcase.aidodo.kr → JSON-LD (</head> 안)`
- **MID** AI 위임·승인 안내가 없습니다
  - AI 비서가 어디까지 하고 어디서 사람이 승인하는지 적혀 있어야 외부 AI가 안심하고 인용합니다.
  - 적용: `showcase.aidodo.kr/llms.txt → ## 위임 안내`
- **MID** llms.txt 필수 절이 빠졌습니다
  - 소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다. 빠진 절: FAQ 절
  - 적용: `showcase.aidodo.kr/llms.txt → 빠진 절`
- **LOW** llms-full.txt가 없습니다
  - 상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.
  - 적용: `showcase.aidodo.kr/llms-full.txt`

## 점수 규칙 (12항목 100점)

| 항목 | 배점 | AI 인용 준비도 반영 |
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

