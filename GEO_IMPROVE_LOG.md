# GEO AI 인용 자가 최적화 로그

`geo_self_improve.py` 가 남기는 실행 기록. 각 실행은 ①감점 진단 ②패치 생성 ③스테이징 재측정 ④적용/되돌림 판정 순서로 진행하며, 점수는 `scripts/geo-audit.mjs`(2차 12항목 + 1차 16항목)로 실측한다.

| 시각 | 대상 | 모드 | 12항목 | 16항목 | 적용 | 제안 | 되돌림 |
|---|---|---|---|---|---|---|---|
| 2026-12-17 18:53 KST | `https://geo.aidodo.kr/` | apply | 99 → **100** | 100 → **100** | 1 | 0 | 0 |
| 2026-12-17 18:57 KST | `https://pro.aidodo.kr/` | dry-run | 86 → **100** | 84 → **100** | 3 | 0 | 0 |
---
## 2026-12-17 18:53 KST · https://geo.aidodo.kr/ (apply)

- 기준선: monitor **99**/100 · audit **100**/100
- 종료: monitor **100**/100 · audit **100**/100 · 엔진 `geo-self-improve/1.0`
- 감점 진단:
  - `meta` −1점 (monitor:meta 9/10)
- 1주기: 패치 1개 적용 → monitor 100 · audit 100
- 적용:
  - ✓ `title_trim` 제목 82자 → 60자 ('(Technical Readiness)' 삭제) — monitor +1 / audit +0 (index.html)
- 라이브: monitor 99 · audit 100

---
## 2026-12-17 18:57 KST · https://pro.aidodo.kr/ (dry-run)

- 기준선: monitor **86**/100 · audit **84**/100
- 종료: monitor **100**/100 · audit **100**/100 · 엔진 `geo-self-improve/1.0`
- 감점 진단:
  - `faq` −14점 (monitor:faq 0/8; audit:jsonld_faq 0/6)
  - `llms_full` −10점 (monitor:llms_full 0/6; audit:llms_full 0/4)
  - `jsonld` −6점 (audit:jsonld_entity 4/10)
- 1주기: 패치 3개 적용 → monitor 100 · audit 100
- 적용:
  - ✓ `faq` FAQPage JSON-LD 추가(2문항, 사이트 원문) — monitor +8 / audit +6 (index.html)
  - ✓ `llms_full` llms-full.txt 생성(llms.txt 전문 + 페이지 발췌) — monitor +6 / audit +4 (llms-full.txt)
  - ✓ `jsonld_org_add` 기존 JSON-LD에 Organization(조직) 블록 추가 — monitor +0 / audit +6 (index.html)
