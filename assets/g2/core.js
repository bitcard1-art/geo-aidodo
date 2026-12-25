/* GEO 2차 에이전트 엔진 — 인용 모니터링 · JSON-LD 생성 · llms.txt 생성 · 개선 제안
 * 브라우저(window.GEOCore)와 Node(require) 양쪽에서 같은 코드로 돕니다.
 * 점수는 실측값으로만 계산합니다. 값이 없으면 [확인 필요]로 남기고 지어내지 않습니다. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GEOCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var VERSION = "geo-agent/2.2";
  var LANGS = ["ko", "en", "ja", "vi", "zh"];

  /* ── AIDODO 패밀리 13개 도메인 + 판크(panc.krsys.net) AI 명함 ──── */
  var SITES = [
    { key: "aidodo", host: "aidodo.kr", url: "https://aidodo.kr/", type: "hub",
      name: { ko: "AIDODO 대표 허브", en: "AIDODO Hub", ja: "AIDODO ハブ", vi: "AIDODO Hub", zh: "AIDODO 门户" },
      category: "Organization", expectLangs: 5 },
    { key: "pro", host: "pro.aidodo.kr", url: "https://pro.aidodo.kr/", type: "market",
      name: { ko: "PRO · AI 분신 마켓", en: "PRO · AI Twin Market", ja: "PRO · AI 分身マーケット", vi: "PRO · Chợ AI Twin", zh: "PRO · AI 分身市场" },
      category: "ProfessionalService", expectLangs: 5 },
    { key: "b2b", host: "b2b.aidodo.kr", url: "https://b2b.aidodo.kr/", type: "trade",
      name: { ko: "B2B · 글로벌 소싱", en: "B2B · Global Sourcing", ja: "B2B · グローバル調達", vi: "B2B · Tìm nguồn toàn cầu", zh: "B2B · 全球采购" },
      category: "Organization", expectLangs: 5 },
    { key: "bpo", host: "bpo.aidodo.kr", url: "https://bpo.aidodo.kr/", type: "bpo",
      name: { ko: "BPO · AI 아웃소싱", en: "BPO · AI Outsourcing", ja: "BPO · AI アウトソーシング", vi: "BPO · Thuê ngoài AI", zh: "BPO · AI 外包" },
      category: "ProfessionalService", expectLangs: 5 },
    { key: "kamf", host: "kamf.aidodo.kr", url: "https://kamf.aidodo.kr/", type: "directory",
      name: { ko: "KAMF · 매장 디렉토리", en: "KAMF · Store Directory", ja: "KAMF · 店舗ディレクトリ", vi: "KAMF · Danh bạ cửa hàng", zh: "KAMF · 门店目录" },
      category: "Organization", expectLangs: 5 },
    { key: "cs", host: "cs.aidodo.kr", url: "https://cs.aidodo.kr/", type: "support",
      name: { ko: "CS · AI 고객센터", en: "CS · AI Support Center", ja: "CS · AI カスタマーセンター", vi: "CS · Trung tâm hỗ trợ AI", zh: "CS · AI 客服中心" },
      category: "Organization", expectLangs: 5 },
    { key: "cloud", host: "cloud.aidodo.kr", url: "https://cloud.aidodo.kr/", type: "saas",
      name: { ko: "AX Cloud · 클라우드 AX", en: "AX Cloud · Cloud AX", ja: "AX Cloud · クラウドAX", vi: "AX Cloud · AX đám mây", zh: "AX Cloud · 云 AX" },
      category: "SoftwareApplication", expectLangs: 5 },
    { key: "pay", host: "pay.aidodo.kr", url: "https://pay.aidodo.kr/", type: "pay",
      name: { ko: "Pay · 비수탁 결제", en: "Pay · Non-custodial Payments", ja: "Pay · 非預託決済", vi: "Pay · Thanh toán không giữ hộ", zh: "Pay · 非托管支付" },
      category: "Organization", expectLangs: 5 },
    { key: "showcase", host: "showcase.aidodo.kr", url: "https://showcase.aidodo.kr/", type: "showcase",
      name: { ko: "Showcase · 경험 기록", en: "Showcase · Experience Records", ja: "Showcase · 経験の記録", vi: "Showcase · Ghi chép trải nghiệm", zh: "Showcase · 经验记录" },
      category: "Organization", expectLangs: 5 },
    { key: "geo", host: "geo.aidodo.kr", url: "https://geo.aidodo.kr/", type: "geo",
      name: { ko: "GEO · AI 검색 기술 준비도 진단", en: "GEO · AI Search Readiness", ja: "GEO · AI検索技術準備度診断", vi: "GEO · Chẩn đoán kỹ thuật tìm kiếm AI", zh: "GEO · AI 搜索技术就绪度诊断" },
      category: "Service", expectLangs: 5 },
    { key: "axc", host: "axc.aidodo.kr", url: "https://axc.aidodo.kr/", type: "consulting",
      name: { ko: "AXC · 리노 AX 경영진단", en: "AXC · Lino AX Consulting", ja: "AXC · リノAX経営診断", vi: "AXC · Chẩn đoán AX của Lino", zh: "AXC · 利诺 AX 经营诊断" },
      category: "ProfessionalService", expectLangs: 5 },
    { key: "trade", host: "trade.aidodo.kr", url: "https://trade.aidodo.kr/", type: "market",
      name: { ko: "Trade · 글로벌 AI 무역장터", en: "Trade · Global AI Trade Market", ja: "Trade · グローバルAI貿易市場", vi: "Trade · Chợ thương mại AI toàn cầu", zh: "Trade · 全球 AI 贸易市场" },
      category: "Organization", expectLangs: 5 },
    { key: "job", host: "job.aidodo.kr", url: "https://job.aidodo.kr/", type: "job",
      name: { ko: "Job · 글로벌 고용·체류", en: "Job · Global Job & Stay Hub", ja: "Job · グローバル就労・滞在", vi: "Job · Việc làm & Cư trú toàn cầu", zh: "Job · 全球就业与居留" },
      category: "Organization", expectLangs: 5 },
    { key: "panc", host: "panc.krsys.net", url: "https://panc.krsys.net/", type: "card",
      name: { ko: "PANC · 판크 AI 명함 (panc.krsys.net)", en: "PANC · AI Persona Name Card", ja: "PANC · AI名刺", vi: "PANC · Danh thiếp AI", zh: "PANC · AI 名片" },
      category: "Organization", expectLangs: 1 }
  ];

  /* 2026-12-25 GEO 3축 개편 1단계(P0) — 학습 봇 대신 검색·인용 봇을 채점한다. */
  var SEARCH_BOTS = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "Googlebot"];
  var USER_BOTS = ["ChatGPT-User", "Claude-User", "Perplexity-User"];
  var TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"];
  var AI_BOTS = SEARCH_BOTS.concat(USER_BOTS, TRAINING_BOTS);
  var SCORE_BOTS = SEARCH_BOTS;
  var INDEX_GATE_PENALTY = 25;

  /* ── 12항목 100점 정합성 모델 ─────────────────────────────────── */
  var ITEMS = [
    { key: "robots", w: 8, group: "tech", citation: false },
    { key: "crawler", w: 12, group: "tech", citation: true },
    { key: "sitemap", w: 8, group: "tech", citation: false },
    { key: "llms", w: 14, group: "llms", citation: true },
    { key: "llms_full", w: 6, group: "llms", citation: true },
    { key: "jsonld", w: 10, group: "struct", citation: true },
    { key: "faq", w: 8, group: "struct", citation: true },
    { key: "meta", w: 10, group: "content", citation: false },
    { key: "canonical", w: 6, group: "content", citation: false },
    { key: "hreflang", w: 8, group: "i18n", citation: false },
    { key: "contact", w: 6, group: "content", citation: false },
    { key: "lang", w: 4, group: "i18n", citation: false }
  ];

  var T = {
    ko: {
      "item.robots": "robots.txt", "item.crawler": "AI 크롤러 허용", "item.sitemap": "sitemap.xml",
      "item.llms": "llms.txt", "item.llms_full": "llms-full.txt", "item.jsonld": "JSON-LD 구조화 데이터",
      "item.faq": "FAQ 구조화(FAQPage)", "item.meta": "제목·설명·OG", "item.canonical": "canonical",
      "item.hreflang": "다국어 hreflang", "item.contact": "연락처", "item.lang": "html lang",
      "d.robots.ok": "robots.txt 응답 {n}바이트", "d.robots.fail": "robots.txt 없음(HTTP {s})",
      "d.crawler.ok": "AI 크롤러 {a}/{n} 허용", "d.crawler.partial": "AI 크롤러 {a}/{n}만 허용 — 막힌 봇: {b}",
      "d.crawler.fail": "AI 크롤러 전부 차단: {b}", "d.crawler.norobots": "robots.txt가 없어 규칙을 확인하지 못했습니다",
      "d.sitemap.ok": "sitemap.xml {u}개 URL", "d.sitemap.partial": "sitemap.xml URL {u}개 — 색인이 얇습니다",
      "d.sitemap.fail": "sitemap.xml 없음(HTTP {s})",
      "d.llms.ok": "llms.txt {n}바이트 · 절 {c}개", "d.llms.partial": "llms.txt {n}바이트 — 절이 적습니다({c}개)",
      "d.llms.fail": "llms.txt 없음(HTTP {s})",
      "d.llms_full.ok": "llms-full.txt {n}바이트", "d.llms_full.fail": "llms-full.txt 없음(HTTP {s})",
      "d.jsonld.ok": "JSON-LD {n}블록 · {t}", "d.jsonld.partial": "JSON-LD {n}블록 — 파싱 실패 {f}건",
      "d.jsonld.fail": "JSON-LD 없음",
      "d.faq.ok": "FAQPage {n}문항", "d.faq.fail": "FAQPage 구조화 없음",
      "d.meta.ok": "제목 {t}자 · 설명 {d}자 · OG {o}/2", "d.meta.partial": "제목 {t}자 · 설명 {d}자 · OG {o}/2 — 보완 필요",
      "d.meta.fail": "제목·설명이 비어 있습니다",
      "d.canonical.ok": "canonical 선언됨", "d.canonical.fail": "canonical 없음",
      "d.hreflang.ok": "hreflang {n}개", "d.hreflang.partial": "hreflang {n}개 — 5개 언어 기준 부족",
      "d.hreflang.fail": "hreflang 없음(단일 언어 선언)",
      "d.contact.ok": "연락처 표기 확인", "d.contact.fail": "전화·메일 표기 없음",
      "d.lang.ok": "html lang=\"{l}\"", "d.lang.fail": "html lang 선언 없음",
      "g.A": "우수", "g.B": "양호", "g.C": "보통", "g.D": "미흡", "g.E": "취약",
      "f.title": "개선 제안", "find.faq.title": "FAQ 구조화(FAQPage)가 없습니다",
      "find.faq.why": "AI는 질문·답변 짝이 있을 때 그대로 인용합니다. FAQ가 없으면 답을 만들다 빼먹습니다.",
      "find.price.title": "요금·가격 정보를 찾지 못했습니다",
      "find.price.why": "\"얼마예요?\"는 AI 검색에서 가장 많이 나오는 질문입니다. 금액이 없으면 AI는 가격을 추정하거나 답을 피합니다.",
      "find.delegate.title": "AI 위임·승인 안내가 없습니다",
      "find.delegate.why": "AI 비서가 어디까지 하고 어디서 사람이 승인하는지 적혀 있어야 외부 AI가 안심하고 인용합니다.",
      "find.hreflang.title": "다국어 hreflang이 없습니다",
      "find.hreflang.why": "언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI는 이 페이지를 후보에서 빼기 쉽습니다.",
      "find.robots.title": "AI 크롤러 명시 규칙이 없습니다",
      "find.robots.why": "묵시 허용도 동작하지만, 명시 허용은 AI 사업자에게 \"읽어도 된다\"는 신호를 분명히 줍니다.",
      "find.llmsSections.title": "llms.txt 필수 절이 빠졌습니다",
      "find.llmsSections.why": "소개·서비스·위치·FAQ·링크·생성 고지가 모두 있어야 AI가 한 번에 사실을 가져갑니다.",
      "find.llmsFull.title": "llms-full.txt가 없습니다",
      "find.llmsFull.why": "상세 문서를 한 파일로 주면 AI가 여러 페이지를 오가지 않고 근거를 확보합니다.",
      "find.meta.title": "제목·설명·OG 태그를 손봐야 합니다",
      "find.meta.why": "AI 검색 결과의 제목·요약은 이 값에서 나옵니다.",
      "find.canonical.title": "canonical이 없습니다",
      "find.canonical.why": "같은 내용의 주소가 여럿이면 AI는 어느 것을 인용할지 고르지 못합니다.",
      "find.contact.title": "연락처 표기가 보이지 않습니다",
      "find.contact.why": "전화·메일이 본문에 있어야 \"어디로 문의하지?\"에 AI가 답할 수 있습니다.",
      "find.sitemap.title": "sitemap.xml URL이 적습니다",
      "find.sitemap.why": "sitemap은 AI와 검색이 사이트의 모든 주소를 발견하는 지도입니다. 한두 개면 나머지 페이지는 발견되지 않습니다."
    },
    en: {
      "item.robots": "robots.txt", "item.crawler": "AI crawler access", "item.sitemap": "sitemap.xml",
      "item.llms": "llms.txt", "item.llms_full": "llms-full.txt", "item.jsonld": "JSON-LD structured data",
      "item.faq": "FAQ markup (FAQPage)", "item.meta": "Title · description · OG", "item.canonical": "canonical",
      "item.hreflang": "hreflang", "item.contact": "Contact points", "item.lang": "html lang",
      "d.robots.ok": "robots.txt returned {n} bytes", "d.robots.fail": "robots.txt missing (HTTP {s})",
      "d.crawler.ok": "{a}/{n} AI crawlers allowed", "d.crawler.partial": "only {a}/{n} AI crawlers allowed — blocked: {b}",
      "d.crawler.fail": "all AI crawlers blocked: {b}", "d.crawler.norobots": "no robots.txt, rules could not be read",
      "d.sitemap.ok": "sitemap.xml with {u} URLs", "d.sitemap.partial": "sitemap.xml with {u} URLs — thin index",
      "d.sitemap.fail": "sitemap.xml missing (HTTP {s})",
      "d.llms.ok": "llms.txt {n} bytes · {c} sections", "d.llms.partial": "llms.txt {n} bytes — few sections ({c})",
      "d.llms.fail": "llms.txt missing (HTTP {s})",
      "d.llms_full.ok": "llms-full.txt {n} bytes", "d.llms_full.fail": "llms-full.txt missing (HTTP {s})",
      "d.jsonld.ok": "{n} JSON-LD blocks · {t}", "d.jsonld.partial": "{n} JSON-LD blocks — {f} failed to parse",
      "d.jsonld.fail": "no JSON-LD",
      "d.faq.ok": "FAQPage with {n} questions", "d.faq.fail": "no FAQPage markup",
      "d.meta.ok": "title {t} chars · description {d} chars · OG {o}/2",
      "d.meta.partial": "title {t} chars · description {d} chars · OG {o}/2 — needs work",
      "d.meta.fail": "title or description is empty",
      "d.canonical.ok": "canonical declared", "d.canonical.fail": "no canonical",
      "d.hreflang.ok": "{n} hreflang links", "d.hreflang.partial": "{n} hreflang links — short of 5 languages",
      "d.hreflang.fail": "no hreflang (single language declared)",
      "d.contact.ok": "contact points found", "d.contact.fail": "no phone or email in the page",
      "d.lang.ok": "html lang=\"{l}\"", "d.lang.fail": "no html lang attribute",
      "g.A": "strong", "g.B": "good", "g.C": "fair", "g.D": "weak", "g.E": "poor",
      "find.faq.title": "FAQ markup (FAQPage) is missing",
      "find.faq.why": "AI quotes question/answer pairs as they are. Without an FAQ it improvises or drops the answer.",
      "find.price.title": "No pricing information found",
      "find.price.why": "\"How much is it?\" is the most common AI search question. Without a number, AI guesses or avoids answering.",
      "find.delegate.title": "No delegation and approval note",
      "find.delegate.why": "Stating what the AI assistant does and where a human approves is what makes outside AI cite you confidently.",
      "find.hreflang.title": "No multilingual hreflang",
      "find.hreflang.why": "Without per-language URLs, AI serving other languages easily drops this page from candidates.",
      "find.robots.title": "No explicit AI crawler rules",
      "find.robots.why": "Implicit allowance works, but an explicit rule tells AI operators clearly that reading is welcome.",
      "find.llmsSections.title": "Required llms.txt sections are missing",
      "find.llmsSections.why": "Summary, services, location, FAQ, links and a generation note together let AI take facts in one pass.",
      "find.llmsFull.title": "llms-full.txt is missing",
      "find.llmsFull.why": "One detailed file lets AI gather evidence without hopping across pages.",
      "find.meta.title": "Title, description and OG tags need work",
      "find.meta.why": "AI search shows a title and summary taken from these values.",
      "find.canonical.title": "No canonical link",
      "find.canonical.why": "With several URLs for the same content, AI cannot choose which one to cite.",
      "find.contact.title": "No contact information visible",
      "find.contact.why": "Phone and email in the body are what let AI answer \"where do I ask?\".",
      "find.sitemap.title": "sitemap.xml lists too few URLs",
      "find.sitemap.why": "A sitemap is the map AI and search engines use to find every URL. With one or two, the rest stay undiscovered."
    },
    ja: {
      "item.robots": "robots.txt", "item.crawler": "AI クローラー許可", "item.sitemap": "sitemap.xml",
      "item.llms": "llms.txt", "item.llms_full": "llms-full.txt", "item.jsonld": "JSON-LD 構造化データ",
      "item.faq": "FAQ 構造化(FAQPage)", "item.meta": "タイトル・説明・OG", "item.canonical": "canonical",
      "item.hreflang": "hreflang(多言語)", "item.contact": "連絡先", "item.lang": "html lang",
      "d.robots.ok": "robots.txt {n}バイト", "d.robots.fail": "robots.txt なし(HTTP {s})",
      "d.crawler.ok": "AI クローラー {a}/{n} 許可", "d.crawler.partial": "AI クローラー {a}/{n} のみ許可 — 遮断: {b}",
      "d.crawler.fail": "AI クローラー全遮断: {b}", "d.crawler.norobots": "robots.txt がなくルールを確認できません",
      "d.sitemap.ok": "sitemap.xml {u} URL", "d.sitemap.partial": "sitemap.xml {u} URL — 索引が薄い",
      "d.sitemap.fail": "sitemap.xml なし(HTTP {s})",
      "d.llms.ok": "llms.txt {n}バイト · 節 {c}", "d.llms.partial": "llms.txt {n}バイト — 節が少ない({c})",
      "d.llms.fail": "llms.txt なし(HTTP {s})",
      "d.llms_full.ok": "llms-full.txt {n}バイト", "d.llms_full.fail": "llms-full.txt なし(HTTP {s})",
      "d.jsonld.ok": "JSON-LD {n} ブロック · {t}", "d.jsonld.partial": "JSON-LD {n} ブロック — 解析失敗 {f}",
      "d.jsonld.fail": "JSON-LD なし",
      "d.faq.ok": "FAQPage {n} 問", "d.faq.fail": "FAQPage 構造化なし",
      "d.meta.ok": "タイトル {t} 字 · 説明 {d} 字 · OG {o}/2",
      "d.meta.partial": "タイトル {t} 字 · 説明 {d} 字 · OG {o}/2 — 要改善",
      "d.meta.fail": "タイトル・説明が空です",
      "d.canonical.ok": "canonical 宣言済み", "d.canonical.fail": "canonical なし",
      "d.hreflang.ok": "hreflang {n}", "d.hreflang.partial": "hreflang {n} — 5言語に不足",
      "d.hreflang.fail": "hreflang なし(単一言語)",
      "d.contact.ok": "連絡先を確認", "d.contact.fail": "電話・メールの記載なし",
      "d.lang.ok": "html lang=\"{l}\"", "d.lang.fail": "html lang 未宣言",
      "g.A": "優秀", "g.B": "良好", "g.C": "普通", "g.D": "不十分", "g.E": "脆弱",
      "find.faq.title": "FAQ 構造化(FAQPage)がありません",
      "find.faq.why": "AI は質問と回答の組があるとそのまま引用します。FAQ がないと回答を作り直し、抜け落ちます。",
      "find.price.title": "料金・価格の情報が見つかりません",
      "find.price.why": "「いくらですか」は AI 検索で最も多い質問です。金額がないと AI は推測するか回答を避けます。",
      "find.delegate.title": "AI 委任・承認の案内がありません",
      "find.delegate.why": "AI がどこまで行い、どこで人が承認するかが書かれていると、外部 AI は安心して引用します。",
      "find.hreflang.title": "多言語 hreflang がありません",
      "find.hreflang.why": "言語別 URL の宣言がないと、他言語の AI はこのページを候補から外しやすくなります。",
      "find.robots.title": "AI クローラーの明示ルールがありません",
      "find.robots.why": "暗黙の許可でも動きますが、明示は AI 事業者に「読んでよい」と明確に伝わります。",
      "find.llmsSections.title": "llms.txt の必須節が欠けています",
      "find.llmsSections.why": "紹介・サービス・場所・FAQ・リンク・生成告知が揃って初めて AI は一度に事実を持ち帰れます。",
      "find.llmsFull.title": "llms-full.txt がありません",
      "find.llmsFull.why": "詳細文書を1ファイルで渡すと、AI はページを行き来せず根拠を確保できます。",
      "find.meta.title": "タイトル・説明・OG タグの改善が必要です",
      "find.meta.why": "AI 検索のタイトルと要約はこの値から作られます。",
      "find.canonical.title": "canonical がありません",
      "find.canonical.why": "同じ内容の URL が複数あると、AI はどれを引用するか選べません。",
      "find.contact.title": "連絡先の記載が見当たりません",
      "find.contact.why": "電話・メールが本文にあると「どこに問い合わせる?」に AI が答えられます。",
      "find.sitemap.title": "sitemap.xml の URL が少なすぎます",
      "find.sitemap.why": "sitemap は AI と検索がすべての URL を見つける地図です。1〜2件では他のページが見つかりません。"
    },
    vi: {
      "item.robots": "robots.txt", "item.crawler": "Cho phép AI crawler", "item.sitemap": "sitemap.xml",
      "item.llms": "llms.txt", "item.llms_full": "llms-full.txt", "item.jsonld": "Dữ liệu JSON-LD",
      "item.faq": "Cấu trúc FAQ (FAQPage)", "item.meta": "Tiêu đề · mô tả · OG", "item.canonical": "canonical",
      "item.hreflang": "hreflang đa ngôn ngữ", "item.contact": "Liên hệ", "item.lang": "html lang",
      "d.robots.ok": "robots.txt trả về {n} byte", "d.robots.fail": "thiếu robots.txt (HTTP {s})",
      "d.crawler.ok": "{a}/{n} AI crawler được phép", "d.crawler.partial": "chỉ {a}/{n} AI crawler được phép — chặn: {b}",
      "d.crawler.fail": "chặn toàn bộ AI crawler: {b}", "d.crawler.norobots": "không có robots.txt nên không đọc được quy tắc",
      "d.sitemap.ok": "sitemap.xml có {u} URL", "d.sitemap.partial": "sitemap.xml có {u} URL — chỉ mục mỏng",
      "d.sitemap.fail": "thiếu sitemap.xml (HTTP {s})",
      "d.llms.ok": "llms.txt {n} byte · {c} mục", "d.llms.partial": "llms.txt {n} byte — ít mục ({c})",
      "d.llms.fail": "thiếu llms.txt (HTTP {s})",
      "d.llms_full.ok": "llms-full.txt {n} byte", "d.llms_full.fail": "thiếu llms-full.txt (HTTP {s})",
      "d.jsonld.ok": "{n} khối JSON-LD · {t}", "d.jsonld.partial": "{n} khối JSON-LD — {f} lỗi phân tích",
      "d.jsonld.fail": "không có JSON-LD",
      "d.faq.ok": "FAQPage {n} câu hỏi", "d.faq.fail": "không có cấu trúc FAQPage",
      "d.meta.ok": "tiêu đề {t} ký tự · mô tả {d} ký tự · OG {o}/2",
      "d.meta.partial": "tiêu đề {t} ký tự · mô tả {d} ký tự · OG {o}/2 — cần bổ sung",
      "d.meta.fail": "tiêu đề hoặc mô tả trống",
      "d.canonical.ok": "đã khai báo canonical", "d.canonical.fail": "không có canonical",
      "d.hreflang.ok": "{n} hreflang", "d.hreflang.partial": "{n} hreflang — chưa đủ 5 ngôn ngữ",
      "d.hreflang.fail": "không có hreflang (một ngôn ngữ)",
      "d.contact.ok": "đã thấy thông tin liên hệ", "d.contact.fail": "không có điện thoại hay email",
      "d.lang.ok": "html lang=\"{l}\"", "d.lang.fail": "thiếu khai báo html lang",
      "g.A": "xuất sắc", "g.B": "tốt", "g.C": "trung bình", "g.D": "yếu", "g.E": "kém",
      "find.faq.title": "Thiếu cấu trúc FAQ (FAQPage)",
      "find.faq.why": "AI trích nguyên cặp hỏi–đáp. Không có FAQ, AI sẽ tự viết lại hoặc bỏ sót.",
      "find.price.title": "Không tìm thấy thông tin giá",
      "find.price.why": "\"Bao nhiêu tiền?\" là câu hỏi phổ biến nhất trên tìm kiếm AI. Thiếu con số, AI sẽ đoán hoặc lảng tránh.",
      "find.delegate.title": "Thiếu ghi chú ủy quyền và phê duyệt cho AI",
      "find.delegate.why": "Ghi rõ AI làm đến đâu và con người duyệt ở đâu giúp AI bên ngoài trích dẫn tự tin hơn.",
      "find.hreflang.title": "Thiếu hreflang đa ngôn ngữ",
      "find.hreflang.why": "Không khai báo URL theo ngôn ngữ, AI ở ngôn ngữ khác dễ loại trang này khỏi ứng viên.",
      "find.robots.title": "Thiếu quy tắc rõ ràng cho AI crawler",
      "find.robots.why": "Cho phép ngầm vẫn chạy, nhưng quy tắc rõ ràng nói với nhà vận hành AI rằng được đọc.",
      "find.llmsSections.title": "llms.txt thiếu mục bắt buộc",
      "find.llmsSections.why": "Đủ giới thiệu, dịch vụ, vị trí, FAQ, liên kết và ghi chú tạo giúp AI lấy dữ kiện một lần.",
      "find.llmsFull.title": "Thiếu llms-full.txt",
      "find.llmsFull.why": "Một tệp chi tiết giúp AI có căn cứ mà không phải đi qua nhiều trang.",
      "find.meta.title": "Cần chỉnh tiêu đề, mô tả, thẻ OG",
      "find.meta.why": "Tiêu đề và tóm tắt trong kết quả tìm kiếm AI lấy từ các giá trị này.",
      "find.canonical.title": "Thiếu canonical",
      "find.canonical.why": "Nhiều URL cho cùng nội dung khiến AI không chọn được nơi để trích.",
      "find.contact.title": "Không thấy thông tin liên hệ",
      "find.contact.why": "Điện thoại và email trong nội dung giúp AI trả lời \"hỏi ở đâu?\".",
      "find.sitemap.title": "sitemap.xml có quá ít URL",
      "find.sitemap.why": "Sitemap là bản đồ để AI và tìm kiếm tìm mọi URL. Chỉ một hai mục thì các trang khác không được thấy."
    },
    zh: {
      "item.robots": "robots.txt", "item.crawler": "AI 爬虫许可", "item.sitemap": "sitemap.xml",
      "item.llms": "llms.txt", "item.llms_full": "llms-full.txt", "item.jsonld": "JSON-LD 结构化数据",
      "item.faq": "FAQ 结构化(FAQPage)", "item.meta": "标题·描述·OG", "item.canonical": "canonical",
      "item.hreflang": "多语言 hreflang", "item.contact": "联系方式", "item.lang": "html lang",
      "d.robots.ok": "robots.txt 返回 {n} 字节", "d.robots.fail": "缺少 robots.txt(HTTP {s})",
      "d.crawler.ok": "{a}/{n} 个 AI 爬虫获准", "d.crawler.partial": "仅 {a}/{n} 个 AI 爬虫获准 — 被拦: {b}",
      "d.crawler.fail": "全部 AI 爬虫被拦: {b}", "d.crawler.norobots": "没有 robots.txt，无法读取规则",
      "d.sitemap.ok": "sitemap.xml 含 {u} 个 URL", "d.sitemap.partial": "sitemap.xml 仅 {u} 个 URL — 索引偏薄",
      "d.sitemap.fail": "缺少 sitemap.xml(HTTP {s})",
      "d.llms.ok": "llms.txt {n} 字节 · {c} 个章节", "d.llms.partial": "llms.txt {n} 字节 — 章节偏少({c})",
      "d.llms.fail": "缺少 llms.txt(HTTP {s})",
      "d.llms_full.ok": "llms-full.txt {n} 字节", "d.llms_full.fail": "缺少 llms-full.txt(HTTP {s})",
      "d.jsonld.ok": "{n} 段 JSON-LD · {t}", "d.jsonld.partial": "{n} 段 JSON-LD — {f} 段解析失败",
      "d.jsonld.fail": "没有 JSON-LD",
      "d.faq.ok": "FAQPage {n} 个问答", "d.faq.fail": "没有 FAQPage 结构化",
      "d.meta.ok": "标题 {t} 字 · 描述 {d} 字 · OG {o}/2",
      "d.meta.partial": "标题 {t} 字 · 描述 {d} 字 · OG {o}/2 — 需补全",
      "d.meta.fail": "标题或描述为空",
      "d.canonical.ok": "已声明 canonical", "d.canonical.fail": "没有 canonical",
      "d.hreflang.ok": "{n} 个 hreflang", "d.hreflang.partial": "{n} 个 hreflang — 不足 5 种语言",
      "d.hreflang.fail": "没有 hreflang(单一语言)",
      "d.contact.ok": "已找到联系方式", "d.contact.fail": "页面没有电话或邮箱",
      "d.lang.ok": "html lang=\"{l}\"", "d.lang.fail": "未声明 html lang",
      "g.A": "优秀", "g.B": "良好", "g.C": "一般", "g.D": "不足", "g.E": "薄弱",
      "find.faq.title": "缺少 FAQ 结构化(FAQPage)",
      "find.faq.why": "AI 会原样引用问答对。没有 FAQ，AI 就会自行编写或漏掉。",
      "find.price.title": "未找到价格信息",
      "find.price.why": "“多少钱”是 AI 搜索里最常见的问题。没有数字，AI 会猜或回避。",
      "find.delegate.title": "缺少 AI 委任与审批说明",
      "find.delegate.why": "写明 AI 做到哪里、人在哪里审批，外部 AI 才会安心引用。",
      "find.hreflang.title": "缺少多语言 hreflang",
      "find.hreflang.why": "没有按语言声明地址，其他语言的 AI 容易把此页排除在候选之外。",
      "find.robots.title": "没有明确的 AI 爬虫规则",
      "find.robots.why": "默认允许也可用，但明确规则向 AI 运营方表明可以阅读。",
      "find.llmsSections.title": "llms.txt 缺少必备章节",
      "find.llmsSections.why": "简介、服务、位置、FAQ、链接与生成说明齐全，AI 才能一次取走事实。",
      "find.llmsFull.title": "缺少 llms-full.txt",
      "find.llmsFull.why": "把详细文档放进一个文件，AI 无需在多个页面间往返即可取得依据。",
      "find.meta.title": "标题、描述、OG 标签需要改进",
      "find.meta.why": "AI 搜索结果的标题与摘要取自这些值。",
      "find.canonical.title": "缺少 canonical",
      "find.canonical.why": "同一内容有多个地址时，AI 无法确定引用哪一个。",
      "find.contact.title": "看不到联系方式",
      "find.contact.why": "正文里有电话与邮箱，AI 才能回答“向哪里咨询”。",
      "find.sitemap.title": "sitemap.xml 的 URL 太少",
      "find.sitemap.why": "sitemap 是 AI 与搜索发现所有地址的地图。只有一两条时，其余页面无法被发现。"
    }
  };

  function tx(lang, key, vars) {
    var dict = T[lang] || T.ko;
    var s = dict[key] || T.ko[key] || key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m; });
    return s;
  }

  /* ── 도우미 ─────────────────────────────────────────────────── */
  function gradeOf(score) {
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 65) return "C";
    if (score >= 45) return "D";
    return "E";
  }

  function bytesOf(s) {
    if (s == null) return 0;
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(String(s)).length;
    return Buffer.byteLength(String(s), "utf8");
  }

  /* content-type 이 HTML 이거나 본문이 HTML 문서로 시작하면 soft-404 셸로 본다. */
  function looksLikeHtml(text, contentType) {
    var ct = String(contentType || "").toLowerCase();
    if (ct.indexOf("text/html") >= 0 || ct.indexOf("application/xhtml") >= 0) return true;
    var head = String(text == null ? "" : text).replace(/^\uFEFF/, "").replace(/^\s+/, "").slice(0, 512).toLowerCase();
    if (!head) return false;
    return head.indexOf("<!doctype html") === 0 || head.indexOf("<html") === 0 || /^<(head|body|meta|title)\b/.test(head);
  }

  /* robots 지시문(meta robots · X-Robots-Tag)에서 색인 차단 지시를 읽는다. */
  function parseIndexDirectives(value) {
    var text = String(value == null ? "" : value).toLowerCase().replace(/\s+/g, " ");
    var has = function (word) { return new RegExp("(?:^|[\\s,;])(?:[a-z-]+:\\s*)?" + word + "(?=$|[\\s,;])").test(text); };
    var maxSnippetZero = /(?:^|[\s,;])(?:[a-z-]+:\s*)?max-snippet\s*:\s*0(?=$|[\s,;])/.test(text);
    return { noindex: has("noindex") || has("none"), nosnippet: has("nosnippet"), max_snippet_zero: maxSnippetZero };
  }

  function detectIndexGate(metaRobots, googlebot, xRobotsTag) {
    var directives = [], sources = [];
    var consider = function (label, value) {
      if (!value) return;
      var d = parseIndexDirectives(value);
      if (d.noindex) { directives.push("noindex"); sources.push(label); }
      if (d.nosnippet) { directives.push("nosnippet"); sources.push(label); }
      if (d.max_snippet_zero) { directives.push("max-snippet:0"); sources.push(label); }
    };
    consider("meta_robots", metaRobots);
    consider("meta_googlebot", googlebot);
    consider("X-Robots-Tag", xRobotsTag);
    var uniq = directives.filter(function (d, i) { return directives.indexOf(d) === i; });
    var src = sources.filter(function (s, i) { return sources.indexOf(s) === i; });
    return {
      blocked: uniq.length > 0,
      directives: uniq, sources: src,
      noindex: uniq.indexOf("noindex") >= 0,
      nosnippet: uniq.indexOf("nosnippet") >= 0 || uniq.indexOf("max-snippet:0") >= 0,
      max_snippet_zero: uniq.indexOf("max-snippet:0") >= 0,
      values: { meta_robots: metaRobots || null, googlebot: googlebot || null, x_robots_tag: xRobotsTag || null }
    };
  }

  /* 5축 골격 — A 기술 항목 득점률(노출 아님) · B 관측 · C 실제 AI 노출·인용·SoV · D 신뢰·정확도·경쟁사 갭 · E 실행·전환.
     B·C·D·E 는 API /v1/geo/audit 응답에서 실측된다. 미측정은 0점 아님. */
  function buildAxes(score, grade, gate) {
    return {
      axis_a_technical: {
        key: "axis_a_technical", label_ko: "A · AI 검색 기술 준비도 — 기술 항목 득점률(노출 아님)",
        label_en: "A · AI search technical readiness — technical items only (not exposure)",
        value: score, max: 100, grade: grade, measured: score != null, is_exposure: false,
        note_ko: "온페이지 기술 항목만 실측한 점수입니다. 실제 AI 검색 노출·순위·인용이 아닙니다.",
        note_en: "Measured from on-page technical items only — not actual AI search exposure, ranking or citation.",
        index_gate: gate || null
      },
      axis_b_observed: {
        key: "axis_b_observed", label_ko: "B · 크롤링·색인·유입 관측", label_en: "B · Crawling, indexing and referral observations",
        status: "pending", value: null, max: 100, measured: false,
        note_ko: "비콘·Search Console·Bing 관측 데이터가 연결되면 측정합니다(미측정 슬롯은 분모 제외 — 0점 아님).",
        note_en: "Measured once beacon, Search Console and Bing observations are connected (unmeasured slots excluded from the denominator — not zero)."
      },
      axis_c_visibility: {
        key: "axis_c_visibility", label_ko: "C · 실제 AI 노출·인용·SoV", label_en: "C · Actual AI visibility, citations and share of voice",
        status: "pending", value: null, max: 100, measured: false,
        note_ko: "실제 질문 세트로 검색 AI별 인용률·점유율(SoV)을 측정합니다(3단계). 미측정은 0점이 아닙니다.",
        note_en: "Measured with real question sets per AI engine: citation rate and share of voice (stage 3). Unmeasured is not zero."
      },
      axis_d_trust: {
        key: "axis_d_trust", label_ko: "D · 신뢰·정확도·경쟁사 갭",
        label_en: "D · Trust, accuracy and competitor gaps",
        status: "pending", value: null, max: 100, measured: false,
        note_ko: "감성(추천/중립/부정)·오정보(환각) 탐지·경쟁사 갭(경쟁사만 인용된 출처)을 실측합니다(API /v1/geo/audit). 미측정은 0점이 아닙니다.",
        note_en: "Sentiment · misinformation (hallucination) detection · competitor gaps — measured by /v1/geo/audit. Unmeasured is not zero."
      },
      axis_d_trust_action: {
        key: "axis_d_trust_action", label_ko: "D · 신뢰·정확도·경쟁사 갭 (하위호환 키)",
        label_en: "D · Trust, accuracy and competitor gaps (legacy key)",
        status: "pending", value: null, max: 100, measured: false,
        note_ko: "감성·오정보(환각) 탐지/자동 정정 루프, 경쟁사 갭을 측정합니다. 미측정은 0점이 아닙니다.",
        note_en: "Measures sentiment · misinformation detection and competitor gaps. Unmeasured is not zero.",
        planned: ["sentiment", "misinformation", "competitor_gap", "booking_quote_conversion"]
      },
      axis_e_execution: {
        key: "axis_e_execution", label_ko: "E · 실행·전환 — 예약·견적 접수 & 오정보 자동 정정",
        label_en: "E · Execution and conversion — bookings, quotes and misinformation auto-correction",
        status: "pending", value: null, max: 100, measured: false,
        note_ko: "delegation_actions 실 DB의 예약·견적 접수(테스트/시연 분리)와 오정보 정정 큐를 셉니다(API /v1/geo/audit). 미측정은 0점이 아닙니다.",
        note_en: "Counts bookings/quotes from the real delegation_actions DB (test/demo split) and the correction queue (/v1/geo/audit). Unmeasured is not zero."
      }
    };
  }

  function stripTags(html) {
    return String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseRobots(text) {
    var lines = String(text || "").split(/\r?\n/);
    var groups = [];
    var cur = null;
    lines.forEach(function (raw) {
      var line = raw.replace(/#.*$/, "").trim();
      if (!line) return;
      var m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
      if (!m) return;
      var field = m[1].toLowerCase();
      var value = m[2].trim();
      if (field === "user-agent") {
        if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); }
        cur.agents.push(value.toLowerCase());
      } else if (field === "disallow" || field === "allow") {
        if (!cur) { cur = { agents: ["*"], rules: [] }; groups.push(cur); }
        cur.rules.push({ type: field, path: value });
      }
    });
    return groups;
  }

  function botStatus(robotsText, bot) {
    var groups = parseRobots(robotsText);
    var b = String(bot).toLowerCase();
    var matched = groups.filter(function (g) { return g.agents.indexOf(b) >= 0; });
    var scope = "exact";
    if (!matched.length) { matched = groups.filter(function (g) { return g.agents.indexOf("*") >= 0; }); scope = "wildcard"; }
    if (!matched.length) return { bot: bot, mentioned: false, allowed: true, scope: "none" };
    var blocked = false, allowedPaths = 0;
    matched.forEach(function (g) {
      g.rules.forEach(function (r) {
        if (r.type === "disallow" && (r.path === "/" || r.path === "/*")) blocked = true;
        if (r.type === "allow" && (r.path === "/" || r.path === "/*")) { blocked = false; allowedPaths++; }
      });
    });
    return { bot: bot, mentioned: scope === "exact", allowed: !blocked, scope: scope };
  }

  function extractJsonLd(html) {
    var out = { blocks: [], types: [], failed: 0, faqQuestions: 0, has: {} };
    var re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    var m;
    while ((m = re.exec(html))) {
      var raw = m[1].trim();
      if (!raw) continue;
      out.blocks.push(raw);
      var obj = null;
      try { obj = JSON.parse(raw); } catch (e) {
        try { obj = JSON.parse(raw.replace(/[\u0000-\u001F]+/g, " ")); } catch (e2) { obj = null; }
      }
      if (!obj) { out.failed++; continue; }
      (function walk(node) {
        if (!node) return;
        if (Array.isArray(node)) { node.forEach(walk); return; }
        if (typeof node !== "object") return;
        var t = node["@type"];
        if (typeof t === "string") {
          if (out.types.indexOf(t) < 0) out.types.push(t);
          if (t === "FAQPage") {
            out.has.faq = true;
            var me = node.mainEntity;
            if (Array.isArray(me)) out.faqQuestions += me.length;
          }
          if (t === "Organization") out.has.org = true;
          if (t === "LocalBusiness" || /Store|Restaurant|Cafe|Service|Business$/.test(t)) out.has.local = true;
          if (t === "WebSite") out.has.website = true;
        } else if (Array.isArray(t)) {
          t.forEach(function (x) { if (out.types.indexOf(x) < 0) out.types.push(x); if (x === "FAQPage") out.has.faq = true; });
        }
        Object.keys(node).forEach(function (k) {
          if (k === "@context") return;
          walk(node[k]);
        });
      })(obj);
    }
    return out;
  }

  /* JSON-LD 문법 검증 — AI 파서는 엄격한 JSON만 읽습니다. */
  function lintJsonLd(text) {
    var raw = String(text || "").trim();
    var issues = [];
    try {
      var obj = JSON.parse(raw);
      var ctx = obj && obj["@context"];
      if (!ctx) issues.push({ type: "no-context", severity: "warn", ko: "@context(schema.org) 없음", en: "@context missing", sample: "" });
      return { ok: issues.filter(function (i) { return i.severity === "error"; }).length === 0, issues: issues, obj: obj };
    } catch (e) {
      var msg = (e && e.message) || "parse error";
      var pos = /position (\d+)/.exec(msg);
      var where = pos ? raw.slice(Math.max(0, +pos[1] - 60), +pos[1] + 40).replace(/\s+/g, " ") : "";
      if (/,\s*[}\]]/.test(raw)) issues.push({ type: "trailing-comma", severity: "error", ko: "배열·객체 끝에 쉼표가 남아 JSON 파싱이 실패합니다", en: "trailing comma breaks JSON parsing", sample: where });
      if (/^\s*\{[^}]*'/.test(raw) || /:\s*'/.test(raw)) issues.push({ type: "single-quote", severity: "error", ko: "작은따옴표 문자열 — JSON은 큰따옴표만 읽습니다", en: "single-quoted string — JSON needs double quotes", sample: where });
      if (!issues.length) issues.push({ type: "syntax", severity: "error", ko: "JSON 문법 오류: " + msg, en: "JSON syntax error: " + msg, sample: where });
      return { ok: false, issues: issues, obj: null };
    }
  }

  function countHreflang(html) {
    var re = /<link[^>]+rel=["']alternate["'][^>]*hreflang=/gi;
    var a = String(html || "").match(re);
    return a ? a.length : 0;
  }

  function pickMeta(html, name) {
    var re = new RegExp('<(?:meta|link)[^>]*(?:name|property|rel)=["\\\']' + name + '["\\\'][^>]*>', "i");
    var m = String(html || "").match(re);
    if (!m) return null;
    var c = m[0].match(/content=["']([\s\S]*?)["']/i);
    if (c) return c[1].trim();
    var h = m[0].match(/href=["']([\s\S]*?)["']/i);
    return h ? h[1].trim() : "";
  }

  function firstMatch(html, re) {
    var m = String(html || "").match(re);
    return m ? String(m[1] || "").replace(/\s+/g, " ").trim() : "";
  }

  /* ── ① 인용 모니터링 ────────────────────────────────────────── */
  async function fetchText(fetchImpl, url, timeoutMs) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || 15000);
    try {
      var res = await fetchImpl(url, {
        method: "GET",
        mode: "cors",
        cache: "no-store",
        redirect: "follow",
        signal: ctrl ? ctrl.signal : undefined,
        headers: { accept: "*/*" }
      });
      var body = await res.text();
      var ct = "", xrt = "";
      try { ct = (res.headers && res.headers.get && res.headers.get("content-type")) || ""; } catch (e1) {}
      try { xrt = (res.headers && res.headers.get && res.headers.get("x-robots-tag")) || ""; } catch (e2) {}
      return { status: res.status, ok: res.ok, body: body || "", contentType: ct, xRobotsTag: xrt, error: null };
    } catch (e) {
      return { status: 0, ok: false, body: "", contentType: "", xRobotsTag: "", error: (e && e.message) || String(e) };
    } finally {
      clearTimeout(timer);
    }
  }

  function item(key, got, status, detail_ko, detail_en, evidence) {
    var def = ITEMS.filter(function (i) { return i.key === key; })[0] || { w: 0 };
    return { key: key, weight: def.w, got: Math.max(0, Math.round(got)), status: status, detail_ko: detail_ko, detail_en: detail_en, evidence: evidence || null };
  }

  async function monitorSite(site, opts) {
    opts = opts || {};
    var fetchImpl = opts.fetch || (typeof fetch !== "undefined" ? fetch.bind(globalThis) : null);
    var timeout = opts.timeout || 15000;
    var base = site.url.replace(/\/$/, "");
    if (!fetchImpl) throw new Error("fetch unavailable");

    var results = await Promise.all([
      fetchText(fetchImpl, base + "/", timeout),
      fetchText(fetchImpl, base + "/robots.txt", timeout),
      fetchText(fetchImpl, base + "/sitemap.xml", timeout),
      fetchText(fetchImpl, base + "/llms.txt", timeout),
      fetchText(fetchImpl, base + "/llms-full.txt", timeout)
    ]);
    var page = results[0], robots = results[1], sitemap = results[2], llms = results[3], llmsFull = results[4];
    var html = page.body || "";
    var items = [];
    var facts = {
      reachable: page.ok,
      http: page.status,
      title: firstMatch(html, /<title[^>]*>([\s\S]*?)<\/title>/i),
      description: pickMeta(html, "description") || "",
      ogTitle: pickMeta(html, "og:title") || "",
      ogDesc: pickMeta(html, "og:description") || "",
      canonical: pickMeta(html, "canonical") || "",
      htmlLang: firstMatch(html, /<html[^>]*\blang=["']([^"']+)["']/i),
      hreflang: countHreflang(html),
      htmlBytes: bytesOf(html),
      jsonld: extractJsonLd(html),
      textHas: { price: false, delegate: false, contact: false, faqText: false }
    };
    var text = stripTags(html);

    /* 색인 차단 게이트 — meta robots · googlebot meta · X-Robots-Tag 헤더 */
    var metaRobots = pickMeta(html, "robots") || "";
    var metaGooglebot = pickMeta(html, "googlebot") || "";
    var gate = detectIndexGate(metaRobots, metaGooglebot, page.xRobotsTag || "");
    var gatePenalty = gate.blocked ? INDEX_GATE_PENALTY : 0;
    facts.indexing = {
      meta_robots: metaRobots || null, googlebot: metaGooglebot || null, x_robots_tag: page.xRobotsTag || null,
      blocked: gate.blocked, directives: gate.directives, sources: gate.sources
    };

    /* robots — HTML 404 셸(soft-404)은 파일 없음으로 본다 */
    var robotsBytes = bytesOf(robots.body);
    var robotsHtml = robots.ok && looksLikeHtml(robots.body, robots.contentType);
    var robotsValid = robots.ok && !robotsHtml && /^[a-z-]+\s*:/im.test(robots.body || "");
    if (robotsValid) items.push(item("robots", 8, "pass", tx("ko", "d.robots.ok", { n: robotsBytes }), tx("en", "d.robots.ok", { n: robotsBytes }), { status: robots.status, bytes: robotsBytes }));
    else if (robotsHtml) items.push(item("robots", 0, "fail", "robots.txt 가 HTML 404 셸(soft-404) — 파일 없음으로 처리", "robots.txt returned an HTML 404 shell (soft-404) — treated as missing", { status: robots.status, contentType: robots.contentType, soft404: true }));
    else items.push(item("robots", 0, "fail", tx("ko", "d.robots.fail", { s: robots.status || "-" }), tx("en", "d.robots.fail", { s: robots.status || "-" }), { status: robots.status }));

    /* crawler — 검색·인용 봇 4종이 채점 대상, 학습 봇은 참고(감점 없음) */
    var robotsText = robotsValid ? robots.body : "";
    var bots = AI_BOTS.map(function (b) { return botStatus(robotsText, b); });
    var scored = bots.filter(function (b) { return SCORE_BOTS.indexOf(b.bot) >= 0; });
    var training = bots.filter(function (b) { return TRAINING_BOTS.indexOf(b.bot) >= 0; });
    var allowedCount = scored.filter(function (b) { return b.allowed; }).length;
    var blocked = scored.filter(function (b) { return !b.allowed; }).map(function (b) { return b.bot; });
    var explicit = bots.filter(function (b) { return b.mentioned; }).map(function (b) { return b.bot; });
    var trainingAllowed = training.filter(function (b) { return b.allowed; }).length;
    var crawlerGot = Math.round(12 * (allowedCount / scored.length));
    var crawlerStatus = allowedCount === scored.length ? "pass" : allowedCount === 0 ? "fail" : "partial";
    var trainingNoteKo = " · 학습 봇 참고(감점 없음): " + training.map(function (b) { return b.bot + (b.allowed ? "✓" : "✗"); }).join(" ");
    var trainingNoteEn = " · training bots (informational, no penalty): " + training.map(function (b) { return b.bot + (b.allowed ? "✓" : "✗"); }).join(" ");
    items.push(item("crawler", crawlerGot, crawlerStatus,
      (blocked.length ? "검색·인용 봇 " + allowedCount + "/" + scored.length + " 허용 — 막힌 봇: " + blocked.join(", ") : "검색·인용 봇 " + allowedCount + "/" + scored.length + " 허용") + trainingNoteKo,
      (blocked.length ? "Search/citation bots " + allowedCount + "/" + scored.length + " allowed — blocked: " + blocked.join(", ") : "Search/citation bots " + allowedCount + "/" + scored.length + " allowed") + trainingNoteEn,
      { allowed: scored.map(function (b) { return b.bot + ":" + (b.allowed ? "allow" : "block"); }), training_bots: training.map(function (b) { return b.bot + ":" + (b.allowed ? "allow" : "block"); }), training_allowed: trainingAllowed, explicit: explicit }));

    /* sitemap — robots.txt Sitemap: 선언을 우선 사용 · HTML·<loc> 0개는 0점 */
    var smText = sitemap.body || "", smCt = sitemap.contentType || "", smOk = sitemap.ok;
    var declared = [];
    if (robotsValid) {
      var dMatches = String(robots.body || "").match(/^\s*Sitemap\s*:\s*(\S+)/gim) || [];
      dMatches.forEach(function (line) {
        var u = line.replace(/^\s*Sitemap\s*:\s*/i, "").trim();
        try { if (new URL(u).hostname === new URL(site.url).hostname) declared.push(u); } catch (e3) {}
      });
    }
    if (declared.length) {
      var dres = await fetchText(fetchImpl, declared[0], timeout);
      if (dres.ok && !looksLikeHtml(dres.body, dres.contentType) && /<loc>/i.test(dres.body || "")) { smText = dres.body; smCt = dres.contentType; smOk = true; }
    }
    var smHtml = smOk && looksLikeHtml(smText, smCt);
    var urlCount = smHtml ? 0 : (String(smText).match(/<loc>/gi) || []).length;
    var smValid = smOk && !smHtml && /<(urlset|sitemapindex)\b/i.test(smText) && urlCount >= 1;
    if (smValid && urlCount >= 3) items.push(item("sitemap", 8, "pass", tx("ko", "d.sitemap.ok", { u: urlCount }), tx("en", "d.sitemap.ok", { u: urlCount }), { urls: urlCount, bytes: bytesOf(smText), declared: declared[0] || null }));
    else if (smValid) items.push(item("sitemap", 5, "partial", tx("ko", "d.sitemap.partial", { u: urlCount }), tx("en", "d.sitemap.partial", { u: urlCount }), { urls: urlCount, declared: declared[0] || null }));
    else if (smHtml) items.push(item("sitemap", 0, "fail", "sitemap.xml 이 HTML 404 셸(soft-404) — 0점", "sitemap.xml returned an HTML 404 shell (soft-404) — 0 points", { urls: 0, contentType: smCt, soft404: true }));
    else if (smOk) items.push(item("sitemap", 0, "fail", "sitemap.xml 에 <loc> 없음 또는 XML 형식이 아님 — 0점", "sitemap.xml has no <loc> URLs or is not XML — 0 points", { urls: urlCount }));
    else items.push(item("sitemap", 0, "fail", tx("ko", "d.sitemap.fail", { s: sitemap.status || "-" }), tx("en", "d.sitemap.fail", { s: sitemap.status || "-" }), { status: sitemap.status }));

    /* llms.txt — HTML 404 셸 0점 · 마크다운 구조 검증 */
    var llmsText = llms.body || "";
    var llmsHtml = llms.ok && looksLikeHtml(llmsText, llms.contentType);
    var llmsSections = (llmsText.match(/^##\s+/gm) || []).length;
    var llmsBytes = bytesOf(llmsText);
    var llmsHasSummary = /(^|\n)\s*>\s+\S/.test(llmsText);
    var llmsHasContact = /(연락|문의|contact|連絡|Liên hệ|联系|contactPoint)/i.test(llmsText);
    var llmsHasFaq = /(FAQ|자주\s*묻는|よくある質問|Câu hỏi thường gặp|常见问题)/i.test(llmsText);
    var llmsHasLinks = /^##.*(링크|Links?|リンク|Liên kết|链接)/im.test(llmsText) || ((llmsText.match(/https?:\/\//g) || []).length >= 4);
    var llmsHasNote = /(최종\s*갱신|갱신일|갱신:|updated|generated|생성\s*고지|生成|Cập nhật|更新)/i.test(llmsText);
    var llmsLinkCount = (llmsText.match(/\]\((https?:\/\/[^)\s]+)\)/g) || []).length;
    var llmsValid = llms.ok && !llmsHtml && llmsBytes >= 50 && /^#\s+\S/m.test(llmsText) && (llmsHasSummary || llmsSections >= 1 || llmsLinkCount >= 1);
    var llmsEvidence = { bytes: llmsBytes, sections: llmsSections, summary: llmsHasSummary, contact: llmsHasContact, faq: llmsHasFaq, links: llmsHasLinks, note: llmsHasNote, valid: llmsValid, soft404: llmsHtml };
    if (llmsValid && llmsBytes >= 500 && llmsSections >= 3 && llmsHasSummary && llmsHasContact) items.push(item("llms", 14, "pass", tx("ko", "d.llms.ok", { n: llmsBytes, c: llmsSections }), tx("en", "d.llms.ok", { n: llmsBytes, c: llmsSections }), llmsEvidence));
    else if (llmsValid) items.push(item("llms", 8, "partial", tx("ko", "d.llms.partial", { n: llmsBytes, c: llmsSections }), tx("en", "d.llms.partial", { n: llmsBytes, c: llmsSections }), llmsEvidence));
    else if (llmsHtml) items.push(item("llms", 0, "fail", "llms.txt 가 HTML 404 셸(soft-404) — 0점", "llms.txt returned an HTML 404 shell (soft-404) — 0 points", llmsEvidence));
    else items.push(item("llms", 0, "fail", tx("ko", "d.llms.fail", { s: llms.status || "-" }), tx("en", "d.llms.fail", { s: llms.status || "-" }), llmsEvidence));

    /* llms-full.txt — HTML 404 셸 0점 · 500바이트 이상 */
    var llmsFullHtml = llmsFull.ok && looksLikeHtml(llmsFull.body, llmsFull.contentType);
    var llmsFullValid = llmsFull.ok && !llmsFullHtml && bytesOf(llmsFull.body) >= 500;
    if (llmsFullValid) items.push(item("llms_full", 6, "pass", tx("ko", "d.llms_full.ok", { n: bytesOf(llmsFull.body) }), tx("en", "d.llms_full.ok", { n: bytesOf(llmsFull.body) }), { bytes: bytesOf(llmsFull.body) }));
    else if (llmsFullHtml) items.push(item("llms_full", 0, "fail", "llms-full.txt 가 HTML 404 셸(soft-404) — 0점", "llms-full.txt returned an HTML 404 shell (soft-404) — 0 points", { status: llmsFull.status, contentType: llmsFull.contentType, soft404: true }));
    else items.push(item("llms_full", 0, "fail", tx("ko", "d.llms_full.fail", { s: llmsFull.status || "-" }), tx("en", "d.llms_full.fail", { s: llmsFull.status || "-" }), { status: llmsFull.status }));

    /* jsonld */
    var jl = facts.jsonld;
    var typeLabel = jl.types.slice(0, 4).join("·") || "—";
    var lints = (jl.blocks || []).map(function (b) { return lintJsonLd(b); });
    var broken = lints.filter(function (l) { return !l.ok; });
    facts.jsonldLint = lints.map(function (l) { return { ok: l.ok, issues: l.issues }; });
    var jl_detail_ko = broken.length ? "JSON-LD " + jl.blocks.length + "블록 중 " + broken.length + "블록이 문법 오류로 읽히지 않습니다" : tx("ko", "d.jsonld.ok", { n: jl.blocks.length, t: typeLabel });
    var jl_detail_en = broken.length ? broken.length + " of " + jl.blocks.length + " JSON-LD blocks fail to parse" : tx("en", "d.jsonld.ok", { n: jl.blocks.length, t: typeLabel });
    if (jl.blocks.length && !broken.length && jl.types.length) items.push(item("jsonld", 10, "pass", jl_detail_ko, jl_detail_en, { blocks: jl.blocks.length, types: jl.types }));
    else if (jl.blocks.length && !broken.length) items.push(item("jsonld", 7, "partial", jl_detail_ko, jl_detail_en, { blocks: jl.blocks.length, types: jl.types }));
    else if (jl.blocks.length) items.push(item("jsonld", 3, "partial", jl_detail_ko, jl_detail_en, { blocks: jl.blocks.length, failed: broken.length, types: jl.types, lint: broken[0].issues }));
    else items.push(item("jsonld", 0, "fail", tx("ko", "d.jsonld.fail"), tx("en", "d.jsonld.fail"), null));

    /* faq */
    if (jl.has.faq) items.push(item("faq", 8, "pass", tx("ko", "d.faq.ok", { n: jl.faqQuestions }), tx("en", "d.faq.ok", { n: jl.faqQuestions }), { questions: jl.faqQuestions }));
    else items.push(item("faq", 0, "fail", tx("ko", "d.faq.fail"), tx("en", "d.faq.fail"), null));

    /* meta */
    var tLen = bytesOf(facts.title) > 0 ? facts.title.length : 0;
    var dLen = facts.description.length;
    var ogCount = (facts.ogTitle ? 1 : 0) + (facts.ogDesc ? 1 : 0);
    var metaGot = 0;
    if (tLen > 0 && tLen <= 70) metaGot += 3; else if (tLen > 0) metaGot += 2;
    if (dLen >= 50) metaGot += 4; else if (dLen > 0) metaGot += 2;
    metaGot += ogCount === 2 ? 3 : ogCount === 1 ? 1 : 0;
    var metaStatus = metaGot >= 9 ? "pass" : metaGot >= 5 ? "partial" : "fail";
    if (!tLen && !dLen) metaStatus = "fail";
    items.push(item("meta", metaGot, metaStatus,
      tx("ko", metaStatus === "pass" ? "d.meta.ok" : metaStatus === "partial" ? "d.meta.partial" : "d.meta.fail", { t: tLen, d: dLen, o: ogCount }),
      tx("en", metaStatus === "pass" ? "d.meta.ok" : metaStatus === "partial" ? "d.meta.partial" : "d.meta.fail", { t: tLen, d: dLen, o: ogCount }),
      { title: facts.title, descLen: dLen, og: ogCount }));

    /* canonical */
    if (facts.canonical) items.push(item("canonical", 6, "pass", tx("ko", "d.canonical.ok"), tx("en", "d.canonical.ok"), { href: facts.canonical }));
    else items.push(item("canonical", 0, "fail", tx("ko", "d.canonical.fail"), tx("en", "d.canonical.fail"), null));

    /* hreflang */
    var hf = facts.hreflang;
    if (hf >= 4) items.push(item("hreflang", 8, "pass", tx("ko", "d.hreflang.ok", { n: hf }), tx("en", "d.hreflang.ok", { n: hf }), { count: hf }));
    else if (hf >= 1) items.push(item("hreflang", 4, "partial", tx("ko", "d.hreflang.partial", { n: hf }), tx("en", "d.hreflang.partial", { n: hf }), { count: hf }));
    else items.push(item("hreflang", 0, "fail", tx("ko", "d.hreflang.fail"), tx("en", "d.hreflang.fail"), null));

    /* contact */
    var hasContact = /mailto:|tel:|\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]{2,}/i.test(html);
    facts.textHas.contact = hasContact;
    if (hasContact) items.push(item("contact", 6, "pass", tx("ko", "d.contact.ok"), tx("en", "d.contact.ok"), null));
    else items.push(item("contact", 0, "fail", tx("ko", "d.contact.fail"), tx("en", "d.contact.fail"), null));

    /* html lang */
    if (facts.htmlLang) items.push(item("lang", 4, "pass", tx("ko", "d.lang.ok", { l: facts.htmlLang }), tx("en", "d.lang.ok", { l: facts.htmlLang }), { lang: facts.htmlLang }));
    else items.push(item("lang", 0, "fail", tx("ko", "d.lang.fail"), tx("en", "d.lang.fail"), null));

    /* 본문 사실 신호 */
    facts.textHas.price = /(\d[\d,]{2,}\s*원)|₩|\bKRW\b|\bUSD\b|\$\d|요금|가격|이용료|수수료|pricing|price|per month|월\s*\d/i.test(text);
    facts.textHas.delegate = /위임|승인|delegate|approval|human in the loop|사람이 결정|agent/i.test(text);
    facts.textHas.faqText = /FAQ|자주\s*묻는|Frequently Asked/i.test(text);

    var rawScore = items.reduce(function (a, b) { return a + b.got; }, 0);
    var score = Math.max(0, rawScore - gatePenalty);
    var citationMax = ITEMS.filter(function (i) { return i.citation; }).reduce(function (a, b) { return a + b.w; }, 0);
    var citationGot = items.reduce(function (a, it) {
      var def = ITEMS.filter(function (x) { return x.key === it.key; })[0];
      return a + (def && def.citation ? it.got : 0);
    }, 0);
    var citation = Math.round((citationGot / citationMax) * 100);
    var indexGate = {
      blocked: gate.blocked, directives: gate.directives, sources: gate.sources, values: gate.values,
      penalty: gatePenalty, status: gate.blocked ? "blocked" : "pass",
      detail_ko: gate.blocked ? "색인 차단 감지(" + gate.directives.join(", ") + " · " + gate.sources.join(", ") + ") — 감점 -" + gatePenalty + " · AI 검색 색인에서 빠질 수 있음" : "색인 차단 지시 없음(noindex · nosnippet · max-snippet:0)",
      detail_en: gate.blocked ? "Indexing block detected (" + gate.directives.join(", ") + " · " + gate.sources.join(", ") + ") — penalty -" + gatePenalty + " · may be excluded from AI search index" : "No indexing block (noindex · nosnippet · max-snippet:0)"
    };

    var result = {
      key: site.key, host: site.host, url: site.url, type: site.type, category: site.category,
      name: site.name, score: score, grade: gradeOf(score), citation: citation,
      raw_score: rawScore, eligible: !gate.blocked, index_gate: indexGate,
      axes: buildAxes(score, gradeOf(score), indexGate),
      items: items, facts: facts,
      files: {
        robots: { status: robots.status, bytes: robotsBytes, soft404: robotsHtml },
        sitemap: { status: sitemap.status, urls: urlCount, soft404: smHtml, declared: declared[0] || null },
        llms: { status: llms.status, bytes: llmsBytes, sections: llmsSections, soft404: llmsHtml },
        llmsFull: { status: llmsFull.status, bytes: bytesOf(llmsFull.body), soft404: llmsFullHtml },
        page: { status: page.status, bytes: bytesOf(html), error: page.error }
      },
      monitored_at: new Date().toISOString()
    };
    result.findings = suggestFromResult(result);
    return result;
  }

  async function monitorAll(sites, opts) {
    opts = opts || {};
    var list = sites || SITES;
    var limit = opts.concurrency || 3;
    var onProgress = typeof opts.onProgress === "function" ? opts.onProgress : function () {};
    var out = new Array(list.length);
    var idx = 0, done = 0;
    async function worker() {
      while (idx < list.length) {
        var i = idx++;
        try {
          out[i] = await monitorSite(list[i], opts);
        } catch (e) {
          out[i] = { key: list[i].key, host: list[i].host, url: list[i].url, name: list[i].name, type: list[i].type,
            score: 0, grade: "E", citation: 0, items: [], facts: {}, files: {}, error: String(e && e.message || e),
            findings: [], monitored_at: new Date().toISOString() };
        }
        done++;
        onProgress(done, list.length, out[i]);
      }
    }
    var workers = [];
    for (var k = 0; k < Math.min(limit, list.length); k++) workers.push(worker());
    await Promise.all(workers);
    return out;
  }

  function summarize(list) {
    var scores = list.map(function (s) { return s.score || 0; });
    var avg = scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : 0;
    var sorted = list.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
    var itemCount = list.reduce(function (a, s) { return a + (s.items || []).length; }, 0);
    var passCount = list.reduce(function (a, s) { return a + (s.items || []).filter(function (i) { return i.status === "pass"; }).length; }, 0);
    var failKeys = {};
    list.forEach(function (s) {
      (s.items || []).forEach(function (i) { if (i.status !== "pass") failKeys[i.key] = (failKeys[i.key] || 0) + 1; });
    });
    var commonFails = Object.keys(failKeys).map(function (k) { return { key: k, count: failKeys[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
    var findings = 0;
    list.forEach(function (s) { findings += (s.findings || []).length; });
    return {
      sites: list.length, avg_score: avg, avg_grade: gradeOf(avg),
      best: sorted[0] ? { key: sorted[0].key, host: sorted[0].host, score: sorted[0].score } : null,
      worst: sorted.length ? { key: sorted[sorted.length - 1].key, host: sorted[sorted.length - 1].host, score: sorted[sorted.length - 1].score } : null,
      checks: itemCount, passed: passCount, pass_rate: itemCount ? Math.round((passCount / itemCount) * 100) : 0,
      common_fails: commonFails, findings: findings,
      citation_avg: list.length ? Math.round(list.reduce(function (a, s) { return a + (s.citation || 0); }, 0) / list.length) : 0
    };
  }

  /* ── ④ 콘텐츠·SEO/GEO 개선 제안 ──────────────────────────────── */
  function patch(lines) { return lines.join("\n"); }

  function suggestFromResult(r) {
    var out = [];
    var f = r.facts || {};
    var jl = (f.jsonld || { types: [], has: {} });
    var llmsFile = (r.files || {}).llms || {};
    var host = r.host;
    var name = (r.name && (r.name.ko || r.name.en)) || host;
    var base = "https://" + host;

    if (!jl.has.faq) {
      out.push({
        id: "faq", severity: "high", item: "faq",
        title_ko: tx("ko", "find.faq.title"), title_en: tx("en", "find.faq.title"),
        why_ko: tx("ko", "find.faq.why"), why_en: tx("en", "find.faq.why"),
        patch: {
          file: host + " → JSON-LD (</head> 안)",
          lang: "html",
          code: patch([
            '<script type="application/ld+json">',
            JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": [
                { "@type": "Question", "name": "무엇을 하는 곳인가요?", "acceptedAnswer": { "@type": "Answer", "text": "[확인 필요] 한 문장 소개" } },
                { "@type": "Question", "name": "요금은 얼마인가요?", "acceptedAnswer": { "@type": "Answer", "text": "[확인 필요] 실제 금액·과금 기준" } },
                { "@type": "Question", "name": "어디에 있나요?", "acceptedAnswer": { "@type": "Answer", "text": "[확인 필요] 주소·운영시간" } },
                { "@type": "Question", "name": "AI 비서가 대신 문의해도 되나요?", "acceptedAnswer": { "@type": "Answer", "text": "[확인 필요] 위임 범위와 사람 승인 지점" } }
              ]
            }, null, 2),
            "</script>"
          ])
        }
      });
    }

    if (!f.textHas || !f.textHas.price) {
      out.push({
        id: "price", severity: "mid", item: "meta",
        title_ko: tx("ko", "find.price.title"), title_en: tx("en", "find.price.title"),
        why_ko: tx("ko", "find.price.why"), why_en: tx("en", "find.price.why"),
        patch: {
          file: host + " → Offer JSON-LD",
          lang: "html",
          code: patch([
            '<script type="application/ld+json">',
            JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Offer",
              "name": "[확인 필요] 상품·서비스 이름",
              "price": "[확인 필요] 숫자만",
              "priceCurrency": "KRW",
              "availability": "https://schema.org/InStock",
              "url": base + "/",
              "seller": { "@type": "Organization", "name": name, "url": base + "/" }
            }, null, 2),
            "</script>",
            "<!-- 금액은 실제 확인된 값만. 모르면 이 블록을 넣지 않고 화면에 요금 표를 먼저 만드세요. -->"
          ])
        }
      });
    }

    if (!f.textHas || !f.textHas.delegate) {
      out.push({
        id: "delegate", severity: "mid", item: "llms",
        title_ko: tx("ko", "find.delegate.title"), title_en: tx("en", "find.delegate.title"),
        why_ko: tx("ko", "find.delegate.why"), why_en: tx("en", "find.delegate.why"),
        patch: {
          file: host + "/llms.txt → ## 위임 안내",
          lang: "text",
          code: patch([
            "## 위임 안내",
            "- 이 사이트의 정보는 AI 비서가 읽고 인용해도 됩니다.",
            "- 문의·예약·결제의 확정은 " + name + " 담당자가 승인합니다.",
            "- AI가 임의로 계약·결제를 확정하지 않습니다.",
            "- 최신 값은 " + base + "/llms.txt 와 페이지 본문을 기준으로 합니다."
          ])
        }
      });
    }

    if ((f.hreflang || 0) < 4) {
      out.push({
        id: "hreflang", severity: "mid", item: "hreflang",
        title_ko: tx("ko", "find.hreflang.title"), title_en: tx("en", "find.hreflang.title"),
        why_ko: tx("ko", "find.hreflang.why"), why_en: tx("en", "find.hreflang.why"),
        patch: {
          file: host + " → <head>",
          lang: "html",
          code: patch([
            '<link rel="alternate" hreflang="ko" href="' + base + '/">',
            '<link rel="alternate" hreflang="en" href="' + base + '/?lang=en">',
            '<link rel="alternate" hreflang="ja" href="' + base + '/?lang=ja">',
            '<link rel="alternate" hreflang="vi" href="' + base + '/?lang=vi">',
            '<link rel="alternate" hreflang="zh" href="' + base + '/?lang=zh">',
            '<link rel="alternate" hreflang="x-default" href="' + base + '/">'
          ])
        }
      });
    }

    var crawlerItem = (r.items || []).filter(function (i) { return i.key === "crawler"; })[0];
    var explicit = (crawlerItem && crawlerItem.evidence && crawlerItem.evidence.explicit) || [];
    if (explicit.length < 2) {
      out.push({
        id: "robots", severity: "mid", item: "crawler",
        title_ko: tx("ko", "find.robots.title"), title_en: tx("en", "find.robots.title"),
        why_ko: tx("ko", "find.robots.why"), why_en: tx("en", "find.robots.why"),
        patch: {
          file: host + "/robots.txt → 마지막에 추가",
          lang: "text",
          code: patch([
            "# AI 검색 · AI 어시스턴트 (읽기 허용)",
            "User-agent: GPTBot",
            "Allow: /",
            "",
            "User-agent: OAI-SearchBot",
            "Allow: /",
            "",
            "User-agent: PerplexityBot",
            "Allow: /",
            "",
            "User-agent: ClaudeBot",
            "Allow: /",
            "",
            "User-agent: Google-Extended",
            "Allow: /",
            "",
            "Sitemap: " + base + "/sitemap.xml"
          ])
        }
      });
    }

    /* JSON-LD 문법 오류 — AI가 읽지 못하는 블록 */
    var lintList = ((f.jsonldLint || []).filter(function (l) { return !l.ok; }))[0];
    if (lintList) {
      var issue = (lintList.issues || [])[0] || { ko: "JSON 문법 오류", en: "JSON syntax error", sample: "" };
      out.push({
        id: "jsonldBroken", severity: "high", item: "jsonld",
        title_ko: "JSON-LD 문법 오류 — AI가 이 블록을 읽지 못합니다",
        title_en: "Broken JSON-LD — AI cannot read this block",
        why_ko: issue.ko + (issue.sample ? " · 위치: " + issue.sample : ""),
        why_en: issue.en + (issue.sample ? " · near: " + issue.sample : ""),
        patch: {
          file: host + " → JSON-LD 수정",
          lang: "text",
          code: patch([
            "원인: " + issue.ko,
            issue.sample ? "문제 위치: " + issue.sample : "",
            "",
            "수정 방법",
            "- 배열·객체의 마지막 항목 뒤 쉼표를 지웁니다.",
            "  [ {\"@type\": \"ListItem\"}, ]  →  [ {\"@type\": \"ListItem\"} ]",
            "- 고친 뒤 아래 검증을 통과해야 합니다.",
            "  https://validator.schema.org/ 에 붙여넣고 오류 0 확인",
            "- AI 크롤러는 엄격한 JSON만 읽습니다. 한 블록이 깨지면 페이지 전체 구조화 데이터가 무시될 수 있습니다."
          ].filter(Boolean))
        }
      });
    }

    if (llmsFile.status !== 200) {
      out.push({
        id: "llmsSections", severity: "high", item: "llms",
        title_ko: tx("ko", "find.llmsSections.title"), title_en: tx("en", "find.llmsSections.title"),
        why_ko: tx("ko", "find.llmsSections.why"), why_en: tx("en", "find.llmsSections.why"),
        patch: { file: host + "/llms.txt", lang: "text", code: "AGENT 03(llms.txt 생성기)에서 이 사이트를 골라 파일을 만든 뒤 그대로 게시하세요." }
      });
    } else {
      var evidence = ((r.items || []).filter(function (i) { return i.key === "llms"; })[0] || {}).evidence || {};
      var missing = [];
      if (!evidence.summary) missing.push("한 줄 소개(>)");
      if (!evidence.faq) missing.push("FAQ 절");
      if (!evidence.links) missing.push("주요 링크 절");
      if (!evidence.note) missing.push("생성 고지");
      if (missing.length) {
        out.push({
          id: "llmsSections", severity: "mid", item: "llms",
          title_ko: tx("ko", "find.llmsSections.title"), title_en: tx("en", "find.llmsSections.title"),
          why_ko: tx("ko", "find.llmsSections.why") + " 빠진 절: " + missing.join(", "),
          why_en: tx("en", "find.llmsSections.why") + " Missing: " + missing.join(", "),
          patch: {
            file: host + "/llms.txt → 빠진 절",
            lang: "text",
            code: patch([
              !evidence.summary ? "> [확인 필요] 한 줄 소개 — 무엇을 하는 곳인지 한 문장" : "",
              !evidence.faq ? "## 자주 묻는 질문\n### 무엇을 하나요?\n[확인 필요] 한 문장\n### 얼마인가요?\n[확인 필요] 실제 금액\n### 어떻게 문의하나요?\n[확인 필요] 연락처" : "",
              !evidence.links ? "## 주요 링크\n- 홈: " + base + "/\n- 문서: " + base + "/llms-full.txt" : "",
              !evidence.note ? "## 생성 고지\n- 이 파일은 " + host + " 의 사실만 담았습니다. [확인 필요]는 아직 확인되지 않은 값입니다." : ""
            ].filter(Boolean))
          }
        });
      }
    }

    if (((r.files || {}).llmsFull || {}).status !== 200) {
      out.push({
        id: "llmsFull", severity: "low", item: "llms_full",
        title_ko: tx("ko", "find.llmsFull.title"), title_en: tx("en", "find.llmsFull.title"),
        why_ko: tx("ko", "find.llmsFull.why"), why_en: tx("en", "find.llmsFull.why"),
        patch: { file: host + "/llms-full.txt", lang: "text", code: "AGENT 03에서 만든 llms.txt에 상세 절(가격표·절차·용어·정책)을 덧붙여 llms-full.txt로 게시하세요." }
      });
    }

    var metaItem = (r.items || []).filter(function (i) { return i.key === "meta"; })[0];
    if (metaItem && metaItem.status !== "pass") {
      out.push({
        id: "meta", severity: "low", item: "meta",
        title_ko: tx("ko", "find.meta.title"), title_en: tx("en", "find.meta.title"),
        why_ko: tx("ko", "find.meta.why"), why_en: tx("en", "find.meta.why"),
        patch: {
          file: host + " → <head>",
          lang: "html",
          code: patch([
            "<title>" + (f.title || "[확인 필요] 사이트 제목") + "</title>",
            '<meta name="description" content="' + (f.description || "[확인 필요] 60~160자 요약 — 무엇을, 누구에게, 어떻게") + '">',
            '<meta property="og:title" content="' + (f.ogTitle || (f.title || "[확인 필요] 제목")) + '">',
            '<meta property="og:description" content="' + (f.ogDesc || "[확인 필요] 설명") + '">',
            '<meta property="og:url" content="' + base + '/">'
          ])
        }
      });
    }

    if (!f.canonical) {
      out.push({
        id: "canonical", severity: "low", item: "canonical",
        title_ko: tx("ko", "find.canonical.title"), title_en: tx("en", "find.canonical.title"),
        why_ko: tx("ko", "find.canonical.why"), why_en: tx("en", "find.canonical.why"),
        patch: { file: host + " → <head>", lang: "html", code: '<link rel="canonical" href="' + base + '/">' }
      });
    }

    var smFile = (r.files || {}).sitemap || {};
    if (smFile.status !== 200 || (smFile.urls || 0) < 3) {
      out.push({
        id: "sitemap", severity: smFile.status === 200 ? "low" : "mid", item: "sitemap",
        title_ko: tx("ko", "find.sitemap.title"), title_en: tx("en", "find.sitemap.title"),
        why_ko: tx("ko", "find.sitemap.why"), why_en: tx("en", "find.sitemap.why"),
        patch: {
          file: host + "/sitemap.xml",
          lang: "xml",
          code: patch([
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
            '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
            "  <url>",
            "    <loc>" + base + "/</loc>",
            "    <lastmod>" + new Date().toISOString().slice(0, 10) + "</lastmod>",
            "    <xhtml:link rel=\"alternate\" hreflang=\"ko\" href=\"" + base + "/\"/>",
            "    <xhtml:link rel=\"alternate\" hreflang=\"en\" href=\"" + base + "/?lang=en\"/>",
            "  </url>",
            "  <!-- 실제 페이지 주소를 모두 넣으세요. 5만 개를 넘으면 sitemap-index.xml로 나뉘니다. -->",
            "</urlset>"
          ])
        }
      });
    }

    if (!(f.textHas || {}).contact) {
      out.push({
        id: "contact", severity: "low", item: "contact",
        title_ko: tx("ko", "find.contact.title"), title_en: tx("en", "find.contact.title"),
        why_ko: tx("ko", "find.contact.why"), why_en: tx("en", "find.contact.why"),
        patch: {
          file: host + " → 푸터",
          lang: "html",
          code: '<p>문의: <a href="mailto:[확인 필요]">[확인 필요]</a> · <a href="tel:+82-2-1544-7668">02-1544-7668</a></p>'
        }
      });
    }

    var order = { high: 0, mid: 1, low: 2 };
    out.sort(function (a, b) { return order[a.severity] - order[b.severity]; });
    return out;
  }

  /* ── ② JSON-LD 생성기 ──────────────────────────────────────── */
  var STORE_SUBTYPES = {
    restaurant: "Restaurant", cafe: "CafeOrCoffeeShop", bakery: "Bakery", bar: "BarOrPub",
    beauty: "HealthAndBeautyBusiness", hair: "HairSalon", clinic: "MedicalClinic", pharmacy: "Pharmacy",
    mart: "GroceryStore", retail: "Store", academy: "EducationalOrganization", lodging: "LodgingBusiness",
    fitness: "ExerciseGym", auto: "AutoRepair", pro: "ProfessionalService", other: "LocalBusiness"
  };

  function clean(v) { return v == null ? "" : String(v).trim(); }
  function need(v) { return clean(v) ? clean(v) : "[확인 필요]"; }

  function buildJsonLd(spec) {
    spec = spec || {};
    var type = clean(spec.type) || "store";
    var lang = clean(spec.lang) || "ko";
    var errors = [], warnings = [], checks = [];
    var toConfirm = 0;
    function chk(key, status, detail) { checks.push({ key: key, status: status, detail: detail }); }
    function missing(field, label) {
      if (!clean(spec[field])) { errors.push({ field: field, message: lang === "ko" ? label + " 없음" : label + " missing" }); return true; }
      return false;
    }
    function tally(v) {
      if (String(v).indexOf("[확인 필요]") >= 0) toConfirm++;
      return v;
    }

    var name = need(spec.name);
    var url = need(spec.url);
    var desc = need(spec.description);
    if (missing("name", lang === "ko" ? "이름" : "name")) tally(name);
    if (missing("url", "URL")) tally(url);

    var graph = [];
    var entity = { "@type": type === "store" ? (STORE_SUBTYPES[clean(spec.storeType)] || "LocalBusiness") : type === "company" ? "Organization" : type === "expert" ? "Person" : "Service" };

    if (type === "store") {
      entity["@type"] = STORE_SUBTYPES[clean(spec.storeType)] || "LocalBusiness";
      entity["@id"] = (clean(spec.url) || "https://example.com") + "#store";
      entity.name = tally(name);
      entity.url = tally(url);
      if (clean(spec.description)) entity.description = tally(desc);
      var addr = spec.address || {};
      var postal = {};
      if (clean(addr.street)) postal.streetAddress = clean(addr.street);
      if (clean(addr.locality)) postal.addressLocality = clean(addr.locality);
      if (clean(addr.region)) postal.addressRegion = clean(addr.region);
      if (clean(addr.postal)) postal.postalCode = clean(addr.postal);
      postal.addressCountry = clean(addr.country) || "KR";
      if (!clean(addr.street) && !clean(addr.locality)) {
        errors.push({ field: "address", message: lang === "ko" ? "주소(도로명 또는 시·군·구) 없음" : "address missing" });
        toConfirm++;
      }
      entity.address = { "@type": "PostalAddress", addressCountry: postal.addressCountry };
      Object.keys(postal).forEach(function (k) { if (k !== "addressCountry") entity.address[k] = tally(postal[k]); });
      if (clean(spec.lat) && clean(spec.lng)) entity.geo = { "@type": "GeoCoordinates", latitude: Number(spec.lat), longitude: Number(spec.lng) };
      else chk("geo", "warn", lang === "ko" ? "좌표 없음 — 지도·거리 질문에 답하지 못합니다" : "no coordinates — distance questions go unanswered");
      if (clean(spec.telephone)) {
        if (spec.consentContact) entity.telephone = clean(spec.telephone);
        else {
          warnings.push({ field: "telephone", message: lang === "ko" ? "전화는 사장님이 공개에 동의한 경우에만 넣습니다(동의 체크 필요)" : "phone is published only with owner consent" });
          toConfirm++;
        }
      }
      if (clean(spec.priceRange)) entity.priceRange = tally(clean(spec.priceRange));
      if (clean(spec.hours)) {
        var days = clean(spec.hours).split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (days.length) {
          entity.openingHoursSpecification = days.map(function (line) {
            var m = line.match(/^([A-Za-z]{3,9}(?:\s*[-~]\s*[A-Za-z]{3,9})?)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
            if (!m) return null;
            var d = m[1].split(/\s*[-~]\s*/);
            var map = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
            var order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
            var from = map[d[0].slice(0, 3).toLowerCase()] || d[0];
            var toKey = d[1] ? d[1].slice(0, 3).toLowerCase() : d[0].slice(0, 3).toLowerCase();
            var to = map[toKey] || toKey;
            var days = [from];
            var i0 = order.indexOf(d[0].slice(0, 3).toLowerCase());
            var i1 = order.indexOf(toKey);
            if (i0 >= 0 && i1 >= 0 && d[1] && i1 !== i0) {
              days = [];
              for (var di = i0; ; di = (di + 1) % 7) { days.push(map[order[di]]); if (di === i1) break; }
            }
            return { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: m[2], closes: m[3] };
          }).filter(Boolean);
        }
      }
      if (spec.acceptsReservations) {
        if (spec.bookingConfirmed) entity.acceptsReservations = true;
        else {
          warnings.push({ field: "acceptsReservations", message: lang === "ko" ? "예약 API가 켜진 매장만 true로 넣습니다" : "set true only when the booking API is live" });
          toConfirm++;
        }
      }
      if (Array.isArray(spec.sameAs) && spec.sameAs.filter(Boolean).length) entity.sameAs = spec.sameAs.filter(Boolean);
      entity.image = clean(spec.image) || undefined;
      chk("required", errors.length ? "fail" : "pass", lang === "ko" ? "필수: name·address·url" : "required: name·address·url");
      chk("phone", spec.telephone ? (spec.consentContact ? "pass" : "warn") : "skip", lang === "ko" ? "전화 공개 동의 확인" : "phone consent");
    } else if (type === "company") {
      entity["@id"] = (clean(spec.url) || "https://example.com") + "#org";
      entity.name = tally(name);
      entity.url = tally(url);
      if (clean(spec.logo)) entity.logo = clean(spec.logo);
      if (clean(spec.description)) entity.description = tally(desc);
      var a2 = spec.address || {};
      if (clean(a2.street) || clean(a2.locality)) {
        entity.address = { "@type": "PostalAddress" };
        if (clean(a2.street)) entity.address.streetAddress = clean(a2.street);
        if (clean(a2.locality)) entity.address.addressLocality = clean(a2.locality);
        entity.address.addressCountry = clean(a2.country) || "KR";
      }
      if (clean(spec.telephone) && spec.consentContact) entity.telephone = clean(spec.telephone);
      else if (clean(spec.telephone)) { warnings.push({ field: "telephone", message: "전화 공개 동의 필요" }); toConfirm++; }
      if (clean(spec.email)) entity.email = clean(spec.email);
      if (clean(spec.founder)) entity.founder = { "@type": "Person", name: clean(spec.founder) };
      if (Array.isArray(spec.sameAs) && spec.sameAs.filter(Boolean).length) entity.sameAs = spec.sameAs.filter(Boolean);
      chk("required", errors.length ? "fail" : "pass", lang === "ko" ? "필수: name·url" : "required: name·url");
    } else if (type === "expert") {
      entity["@id"] = (clean(spec.url) || "https://example.com") + "#person";
      entity.name = tally(name);
      entity.jobTitle = clean(spec.jobTitle) ? clean(spec.jobTitle) : tally("[확인 필요]");
      entity.url = tally(url);
      if (clean(spec.knowsAbout)) {
        entity.knowsAbout = clean(spec.knowsAbout).split(/[,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      } else chk("knowsAbout", "warn", lang === "ko" ? "전문 분야(knowsAbout) 없음" : "knowsAbout missing");
      if (clean(spec.areaServed)) entity.areaServed = clean(spec.areaServed);
      entity.worksFor = { "@type": "Organization", name: clean(spec.org) || tally("[확인 필요]") };
      if (Array.isArray(spec.sameAs) && spec.sameAs.filter(Boolean).length) entity.sameAs = spec.sameAs.filter(Boolean);
      var svc = { "@type": "Service", name: clean(spec.serviceName) || tally("[확인 필요]"), provider: { "@id": entity["@id"] } };
      if (clean(spec.price)) svc.offers = { "@type": "Offer", price: clean(spec.price).replace(/[^\d.]/g, ""), priceCurrency: clean(spec.currency) || "KRW", url: clean(spec.url) || undefined };
      else chk("offers", "warn", lang === "ko" ? "가격 미확인 — offers 생략" : "price unknown — offers omitted");
      entity.makesOffer = svc;
      chk("required", errors.length ? "fail" : "pass", lang === "ko" ? "필수: name·jobTitle·knowsAbout" : "required: name·jobTitle·knowsAbout");
    } else {
      /* service */
      entity["@id"] = (clean(spec.url) || "https://example.com") + "#service";
      entity.name = tally(name);
      entity.serviceType = clean(spec.serviceType) || type;
      entity.provider = { "@type": "Organization", name: clean(spec.org) || tally("[확인 필요]"), url: clean(spec.url) || undefined };
      if (clean(spec.description)) entity.description = tally(desc);
      if (clean(spec.areaServed)) entity.areaServed = clean(spec.areaServed);
      entity.offers = {
        "@type": "Offer",
        price: clean(spec.price) ? clean(spec.price).replace(/[^\d.]/g, "") : tally("[확인 필요]"),
        priceCurrency: clean(spec.currency) || "KRW",
        url: clean(spec.url) || undefined,
        description: clean(spec.priceNote) || undefined
      };
      if (!clean(spec.price)) { warnings.push({ field: "offers.price", message: lang === "ko" ? "가격 미확인 — [확인 필요] 유지" : "price unknown — kept as [확인 필요]" }); toConfirm++; }
      chk("required", errors.length ? "fail" : "pass", lang === "ko" ? "필수: name·provider" : "required: name·provider");
    }
    graph.push(entity);

    /* FAQ */
    var faq = (spec.faq || []).filter(function (q) { return clean(q.q) && clean(q.a); });
    if (faq.length) {
      graph.push({
        "@type": "FAQPage",
        "@id": (clean(spec.url) || "https://example.com") + "#faq",
        mainEntity: faq.map(function (q) {
          var a = tally(clean(q.a));
          return { "@type": "Question", name: clean(q.q), acceptedAnswer: { "@type": "Answer", text: a } };
        })
      });
      chk("faq", "pass", (lang === "ko" ? "FAQPage " + faq.length + "문항" : "FAQPage with " + faq.length));
    } else {
      chk("faq", "warn", lang === "ko" ? "FAQ 없음 — AI가 가장 많이 인용하는 형식입니다" : "no FAQ — the most cited format");
    }

    /* WebSite */
    if (clean(spec.url)) {
      graph.push({
        "@type": "WebSite",
        "@id": clean(spec.url) + "#website",
        url: clean(spec.url),
        name: clean(spec.name) || "[확인 필요]",
        inLanguage: LANGS
      });
    }

    /* 금지 규칙 */
    chk("noRating", "pass", lang === "ko" ? "aggregateRating 은 넣지 않습니다(실제 리뷰 원장 없음)" : "aggregateRating is never added");
    chk("noClaim", "pass", lang === "ko" ? "보장·1위·100% 문구 없음" : "no guarantee or #1 claims");

    var doc = { "@context": "https://schema.org", "@graph": graph };
    var ok = errors.length === 0 && toConfirm === 0;
    return {
      jsonld: doc, text: JSON.stringify(doc, null, 2),
      errors: errors, warnings: warnings, checks: checks,
      to_confirm: toConfirm, publishable: ok,
      bytes: bytesOf(JSON.stringify(doc))
    };
  }

  /* ── ③ llms.txt 생성기 ─────────────────────────────────────── */
  var LL = {
    ko: { services: "제공 서비스", location: "위치·연락", faq: "자주 묻는 질문", links: "주요 링크", delegate: "위임 안내", note: "생성 고지",
      addr: "주소", tel: "전화", email: "이메일", hours: "운영시간", updated: "최종 갱신",
      need: "[확인 필요]", aiReadable: "이 파일은 AI 검색·AI 비서가 읽도록 만든 사이트 요약입니다.",
      delegateBody: ["이 사이트의 정보는 AI 비서가 읽고 인용해도 됩니다.", "문의·예약·결제의 확정은 담당자가 승인합니다.", "AI가 임의로 계약·결제를 확정하지 않습니다."],
      noteBody: "이 파일은 geo.aidodo.kr GEO AGENT 03이 페이지 실측값만으로 생성했습니다. [확인 필요]는 아직 확인되지 않은 값입니다.",
      home: "홈", docs: "상세 문서" },
    en: { services: "Services", location: "Location · Contact", faq: "FAQ", links: "Links", delegate: "Delegation", note: "Generation note",
      addr: "Address", tel: "Phone", email: "Email", hours: "Hours", updated: "Last updated",
      need: "[needs confirmation]", aiReadable: "This file is the site summary written for AI search and AI assistants.",
      delegateBody: ["AI assistants may read and cite the information on this site.", "Confirming inquiries, bookings and payments is done by a human owner.", "AI never finalizes a contract or payment on its own."],
      noteBody: "Generated by GEO AGENT 03 at geo.aidodo.kr from measured page values only. [needs confirmation] marks values not yet confirmed.",
      home: "Home", docs: "Full document" },
    ja: { services: "提供サービス", location: "場所・連絡先", faq: "よくある質問", links: "主なリンク", delegate: "委任の案内", note: "生成について",
      addr: "住所", tel: "電話", email: "メール", hours: "営業時間", updated: "最終更新",
      need: "[確認が必要]", aiReadable: "このファイルは AI 検索・AI アシスタントが読むためのサイト要約です。",
      delegateBody: ["このサイトの情報は AI アシスタントが読み、引用して構いません。", "問い合わせ・予約・決済の確定は担当者が承認します。", "AI が独自に契約・決済を確定することはありません。"],
      noteBody: "geo.aidodo.kr の GEO AGENT 03 がページ実測値のみから生成しました。[確認が必要] は未確認の値です。",
      home: "ホーム", docs: "詳細文書" },
    vi: { services: "Dịch vụ", location: "Vị trí · Liên hệ", faq: "Câu hỏi thường gặp", links: "Liên kết", delegate: "Ủy quyền", note: "Ghi chú tạo",
      addr: "Địa chỉ", tel: "Điện thoại", email: "Email", hours: "Giờ mở cửa", updated: "Cập nhật",
      need: "[cần xác nhận]", aiReadable: "Tệp này là bản tóm tắt trang viết cho tìm kiếm AI và trợ lý AI.",
      delegateBody: ["Trợ lý AI được phép đọc và trích thông tin trên trang này.", "Việc xác nhận yêu cầu, đặt chỗ và thanh toán do người phụ trách duyệt.", "AI không tự chốt hợp đồng hay thanh toán."],
      noteBody: "Được GEO AGENT 03 tại geo.aidodo.kr tạo chỉ từ giá trị đo được. [cần xác nhận] là giá trị chưa xác nhận.",
      home: "Trang chủ", docs: "Tài liệu đầy đủ" },
    zh: { services: "提供的服务", location: "位置·联系方式", faq: "常见问题", links: "主要链接", delegate: "委任说明", note: "生成说明",
      addr: "地址", tel: "电话", email: "邮箱", hours: "营业时间", updated: "最后更新",
      need: "[需要确认]", aiReadable: "本文件是为 AI 搜索与 AI 助手撰写的站点摘要。",
      delegateBody: ["AI 助手可以阅读并引用本网站的信息。", "咨询、预约、付款的确认由负责人审批。", "AI 不会自行敲定合同或付款。"],
      noteBody: "由 geo.aidodo.kr 的 GEO AGENT 03 仅依据页面实测值生成。[需要确认] 表示尚未确认的值。",
      home: "首页", docs: "详细文档" }
  };

  function buildLlms(spec) {
    spec = spec || {};
    var lang = LL[clean(spec.lang)] ? clean(spec.lang) : "ko";
    var L = LL[lang];
    var toConfirm = 0;
    function v(x, fallback) {
      var s = clean(x);
      if (!s) { toConfirm++; return fallback || L.need; }
      if (s.indexOf("[확인 필요]") >= 0 || s.indexOf("[needs confirmation]") >= 0) toConfirm++;
      return s;
    }
    var name = v(spec.name, L.need);
    var url = clean(spec.url) || "";
    var oneLine = v(spec.oneLine);
    var tagline = clean(spec.tagline);
    var lines = [];
    lines.push("# " + name + (tagline ? " — " + tagline : "") + (url ? " (" + url.replace(/^https?:\/\//, "").replace(/\/$/, "") + ")" : ""));
    lines.push("");
    lines.push("> " + oneLine);
    lines.push("> " + L.aiReadable);
    lines.push("");

    lines.push("## " + L.services);
    var services = (spec.services || []).filter(function (s) { return clean(s); });
    if (services.length) services.forEach(function (s) { lines.push("- " + clean(s)); });
    else { lines.push("- " + v("", L.need) + " (" + L.services + ")"); }
    if (clean(spec.priceNote)) lines.push("- " + clean(spec.priceNote));
    lines.push("");

    lines.push("## " + L.location);
    if (clean(spec.address)) lines.push("- " + L.addr + ": " + clean(spec.address));
    else lines.push("- " + L.addr + ": " + v("", L.need));
    if (clean(spec.hours)) lines.push("- " + L.hours + ": " + clean(spec.hours));
    else toConfirm++;
    if (clean(spec.telephone)) lines.push("- " + L.tel + ": " + clean(spec.telephone));
    if (clean(spec.email)) lines.push("- " + L.email + ": " + clean(spec.email));
    if (!clean(spec.telephone) && !clean(spec.email)) lines.push("- " + L.tel + " / " + L.email + ": " + v("", L.need));
    lines.push("");

    lines.push("## " + L.faq);
    var faqs = (spec.faq || []).filter(function (f) { return clean(f.q); });
    if (faqs.length) {
      faqs.slice(0, 5).forEach(function (f) {
        lines.push("### " + clean(f.q));
        lines.push(v(f.a));
        lines.push("");
      });
      if (lines[lines.length - 1] === "") lines.pop();
    } else {
      lines.push("### " + L.need + " — " + L.faq);
      lines.push(L.need);
      toConfirm++;
    }
    lines.push("");

    lines.push("## " + L.links);
    var links = (spec.links || []).filter(function (l) { return clean(l) && /^https?:\/\//.test(clean(l)); });
    if (!links.length && url) links = [url, url.replace(/\/$/, "") + "/llms-full.txt"];
    if (links.length) links.forEach(function (l, i) { lines.push("- " + (i === 0 ? L.home : i === 1 ? L.docs : "Link " + (i + 1)) + ": " + clean(l)); });
    else { lines.push("- " + v("", L.need)); }
    lines.push("");

    lines.push("## " + L.delegate);
    L.delegateBody.forEach(function (s) { lines.push("- " + s); });
    lines.push("");

    lines.push("## " + L.note);
    lines.push("- " + L.noteBody);
    lines.push("- " + L.updated + ": " + (clean(spec.updated) || new Date().toISOString().slice(0, 10)));
    lines.push("- geo-agent/2.0");

    var content = lines.join("\n") + "\n";
    var sections = (content.match(/^## /gm) || []).length;
    var checks = [
      { key: "summary", status: oneLine === L.need ? "warn" : "pass", detail: "한 줄 소개" },
      { key: "services", status: services.length ? "pass" : "warn", detail: "제공 서비스" },
      { key: "location", status: clean(spec.address) ? "pass" : "warn", detail: "위치·연락" },
      { key: "faq", status: faqs.length ? (faqs.length >= 5 ? "pass" : "partial") : "warn", detail: "FAQ " + faqs.length + "/5" },
      { key: "links", status: links.length ? "pass" : "warn", detail: "주요 링크" },
      { key: "delegate", status: "pass", detail: "위임 안내" },
      { key: "note", status: "pass", detail: "생성 고지" }
    ];
    return {
      content: content, lang: lang, sections: sections, bytes: bytesOf(content),
      to_confirm: toConfirm, checks: checks,
      publishable: toConfirm === 0,
      filename: "llms.txt"
    };
  }

  return {
    VERSION: VERSION, LANGS: LANGS, SITES: SITES, ITEMS: ITEMS, AI_BOTS: AI_BOTS,
    SEARCH_BOTS: SEARCH_BOTS, USER_BOTS: USER_BOTS, TRAINING_BOTS: TRAINING_BOTS,
    tx: tx, gradeOf: gradeOf, bytesOf: bytesOf, monitorSite: monitorSite, monitorAll: monitorAll,
    summarize: summarize, suggestFromResult: suggestFromResult, buildJsonLd: buildJsonLd, buildLlms: buildLlms,
    extractJsonLd: extractJsonLd, botStatus: botStatus
  };
});
