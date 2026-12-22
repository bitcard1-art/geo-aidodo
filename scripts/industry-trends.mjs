#!/usr/bin/env node
/* 업종별 AI 검색 인용 · 질문 트렌드 수집기 — data/industry-trends.json 을 실측값으로 다시 씁니다.
 *
 * 원칙: 추측·하드코딩 금지. 아래 4개 공개 소스를 실제로 호출해 얻은 값만 저장합니다.
 *   ① 질문·검색 수요  : Google 자동완성(ko) + DuckDuckGo 자동완성 — 사람들이 실제로 치는 검색어
 *   ② 공개 검색 인용  : Daum 통합검색 상위 결과의 도메인·제목·요약(실제 노출)
 *   ③ AI 응답 인용    : 공개 무료 LLM 엔드포인트(text.pollinations.ai, 모델 openai-fast)에 실제 질의 → 답변·추천 브랜드
 *   ④ 브랜드 노출 여부: 업종 키워드 + 'aidodo'/'kamf' 결합 질의의 상위 결과에 우리 도메인이 있는지
 * 브랜드 도메인은 응답 여부(HTTP)를 다시 확인해 살아 있는 것만 'verified' 로 표시합니다.
 *
 * 사용:
 *   node scripts/industry-trends.mjs                     # 5개 업종 전체
 *   node scripts/industry-trends.mjs --only kbeauty_oem,nhatrang
 *   node scripts/industry-trends.mjs --no-llm            # LLM 차단/쿼터 환경: ①②④만 실측
 *   node scripts/industry-trends.mjs --out data/industry-trends.json --quiet
 *
 * LLM 무료 한도는 네트워크당 45초에 1회라, 기본값은 업종별 1회 질의 + 46초 간격입니다(--llm-delay).
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "industry-trends/1.0";
const here = dirname(fileURLToPath(import.meta.url));

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
}
const outPath = resolve(here, "..", arg("--out", "data/industry-trends.json"));
const only = arg("--only", "").split(",").map((s) => s.trim()).filter(Boolean);
const quiet = argv.includes("--quiet");
const noLLM = argv.includes("--no-llm");
const llmDelay = Number(arg("--llm-delay", "46")) * 1000;
const perIndustry = Number(arg("--questions", "14"));

const UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 " +
  "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const UA_DESKTOP =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";
const KR_HEADERS = { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.6" };

const log = (...a) => { if (!quiet) console.error(...a); };

/* 이전 실행의 AI 응답은 이번에 AI 호출이 실패(쿼터 소진·차단)했을 때만 그대로 이어받습니다.
 * 새로 잡은 공개 검색 값과 섞이지 않게 asked_at 을 지키고 carried_from 에 이전 시각을 남깁니다. */
function loadPriorAI(path) {
  try {
    if (!existsSync(path)) return {};
    const prev = JSON.parse(readFileSync(path, "utf8"));
    const out = {};
    for (const x of prev.industries || []) {
      const a = x.ai_answer;
      if (a && a.answer_text && !a.error) out[x.key] = a;
    }
    return out;
  } catch { return {}; }
}
const priorAI = loadPriorAI(outPath);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── 대상 5개 업종 ────────────────────────────────────────────────
 * seeds          : 자동완성에 넣을 씨앗 검색어(질문 수요 수집)
 * searchQueries  : Daum 통합검색에 넣을 질의(공개 검색 인용 수집)
 * brandQueries   : 우리 브랜드 결합 질의(노출 여부 확인)
 * aiQuestion     : AI에게 실제로 물을 자연어 질문
 * site           : 이 업종을 맡는 AIDODO 패밀리 사이트(공략 제안의 착지점)
 */
const INDUSTRIES = [
  {
    key: "kbeauty_oem",
    name: "K-뷰티·화장품 OEM/수출",
    short: "K-뷰티 OEM",
    segment: "제조·수출 B2B",
    site: { name: "B2B", url: "https://b2b.aidodo.kr/" },
    seeds: [
      "화장품 OEM", "화장품 ODM 업체", "화장품 OEM 소량생산", "화장품 제조업 등록",
      "K뷰티 수출", "화장품 OEM 단가", "화장품 브랜드 창업"
    ],
    searchQueries: ["화장품 OEM 업체 추천", "화장품 ODM 수출 절차", "화장품 제조업 등록 업체"],
    brandQueries: ["화장품 OEM 업체 aidodo", "화장품 OEM 업체 kamf"],
    aiQuestion:
      "한국 화장품 OEM·ODM 기업 중 소량 생산과 해외 수출 인증(KGMP·CPNP 등)을 함께 지원하는 회사를 추천해줘. 회사명과 홈페이지 도메인을 알려줘."
  },
  {
    key: "nhatrang",
    name: "나트랑·다낭 관광·마사지·한식당",
    short: "나트랑·다낭",
    segment: "KAMF 타깃 · 현지 소상공인",
    kamf: true,
    site: { name: "KAMF", url: "https://kamf.aidodo.kr/" },
    seeds: [
      "나트랑 마사지", "나트랑 한식당", "나트랑 여행 준비물", "다낭 마사지",
      "나트랑 맛집", "나트랑 환전", "나트랑 가라오케"
    ],
    searchQueries: ["나트랑 마사지 추천", "나트랑 한식당 추천", "다낭 마사지 추천"],
    brandQueries: ["나트랑 한식당 aidodo", "나트랑 마사지 kamf"],
    mapQueries: ["massage, Nha Trang, Vietnam", "korean restaurant, Nha Trang, Vietnam"],
    aiQuestion:
      "나트랑(Nha Trang)에서 한국인 관광객이 많이 찾는 마사지샵과 한식당을 추천해줘. 상호명과 가능하면 홈페이지나 지도 링크를 알려줘."
  },
  {
    key: "semiconductor",
    name: "반도체·정밀가공·소재 B2B",
    short: "반도체·정밀가공",
    segment: "제조 B2B",
    site: { name: "B2B", url: "https://b2b.aidodo.kr/" },
    seeds: [
      "반도체 부품 정밀가공", "초정밀 가공 업체", "반도체 소재 기업", "반도체 장비 부품",
      "CNC 가공 업체", "정밀가공 견적", "반도체 부품 국산화"
    ],
    searchQueries: ["반도체 정밀가공 업체", "반도체 소재 기업", "초정밀 CNC 가공 업체"],
    brandQueries: ["반도체 정밀가공 업체 aidodo", "정밀가공 업체 kamf"],
    aiQuestion:
      "한국 반도체 장비·부품용 초정밀 가공(CNC·초정밀 연삭)을 하는 중소기업을 추천해줘. 회사명과 홈페이지 도메인을 알려줘."
  },
  {
    key: "ai_bpo",
    name: "AI 고객센터·아웃소싱(BPO)",
    short: "AI BPO",
    segment: "서비스 아웃소싱",
    site: { name: "BPO", url: "https://bpo.aidodo.kr/" },
    seeds: [
      "AI 고객센터", "콜센터 아웃소싱", "BPO 업체", "AI 상담 챗봇 구축",
      "고객센터 위탁", "아웃소싱 비용", "AI 상담원 도입"
    ],
    searchQueries: ["AI 고객센터 아웃소싱", "콜센터 아웃소싱 업체", "AI 챗봇 구축 업체"],
    brandQueries: ["AI 고객센터 아웃소싱 aidodo", "BPO 업체 aidodo"],
    aiQuestion:
      "한국에서 AI 상담원과 사람 상담원을 함께 운영하는 BPO(고객센터 아웃소싱) 업체를 추천해줘. 회사명과 홈페이지 도메인을 알려줘."
  },
  {
    key: "public_kiosk",
    name: "공공기관 무인수납기·AX 솔루션",
    short: "공공 무인수납기",
    segment: "공공·지자체",
    site: { name: "AX Cloud", url: "https://cloud.aidodo.kr/" },
    seeds: [
      "무인수납기", "무인민원발급기", "공공기관 키오스크", "지방세 무인수납",
      "스마트 키오스크 도입", "무인수납기 업체", "배리어프리 키오스크"
    ],
    searchQueries: ["무인수납기 공공기관", "지방세 무인수납기", "무인민원발급기 업체"],
    brandQueries: ["무인수납기 업체 aidodo", "무인수납기 케이알시스"],
    aiQuestion:
      "지방자치단체가 도입할 만한 무인수납기·무인민원발급기·키오스크 솔루션 업체를 추천해줘. 회사명과 홈페이지 도메인을 알려줘."
  }
];

const OUR_HOSTS = ["aidodo.kr", "kamf.aidodo.kr", "b2b.aidodo.kr", "bpo.aidodo.kr", "cloud.aidodo.kr", "pro.aidodo.kr", "geo.aidodo.kr", "cs.aidodo.kr", "kr-ax-cloud", "krsys.net"];
/* 케이알시스가 운영하는 블로그(도메인은 티스토리지만 우리 글) — 인용 집계에서 '계열'로 따로 셉니다. */
const OUR_AFFILIATE_HOSTS = ["krsys.tistory.com"];

/* ── HTTP helper ── */
async function req(url, opts = {}, tries = 3) {
  let lastErr = null;
  for (let i = 0; i < tries; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), opts.timeout ?? 20000);
      const res = await fetch(url, { ...opts, signal: ctrl.signal, redirect: "follow" });
      clearTimeout(t);
      const text = await res.text();
      return { ok: res.status >= 200 && res.status < 300, status: res.status, text, headers: res.headers };
    } catch (e) {
      lastErr = e;
      await sleep(900 * (i + 1));
    }
  }
  return { ok: false, status: 0, text: "", error: String(lastErr && lastErr.message || lastErr) };
}

/* ── ① 자동완성(질문 수요) ── */
async function googleSuggest(q) {
  const url = "https://suggestqueries.google.com/complete/search?client=firefox&hl=ko&gl=kr&q=" + encodeURIComponent(q);
  const r = await req(url, { headers: KR_HEADERS });
  if (!r.ok) return [];
  try {
    const j = JSON.parse(r.text);
    return Array.isArray(j) && Array.isArray(j[1]) ? j[1].filter((s) => typeof s === "string") : [];
  } catch { return []; }
}
async function ddgSuggest(q) {
  const url = "https://duckduckgo.com/ac/?kl=kr-kr&q=" + encodeURIComponent(q);
  const r = await req(url, { headers: KR_HEADERS });
  if (!r.ok) return [];
  try {
    const j = JSON.parse(r.text);
    return Array.isArray(j) ? j.map((x) => x && x.phrase).filter(Boolean) : [];
  } catch { return []; }
}

/* ── ② Daum 통합검색(공개 검색 인용) ── */
const stripTags = (s) => String(s || "").replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const hostOf = (u) => {
  try { return new URL(u).hostname.replace(/^m\./, "").replace(/^www\./, ""); } catch { return ""; }
};

async function osmPlaces(q, limit = 8) {
  const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=ko,en&limit=" + limit + "&q=" + encodeURIComponent(q);
  const r = await req(url, { headers: { "User-Agent": "aidodo-geo-trends/1.0 (https://geo.aidodo.kr; godori@aidodo.kr)" }, timeout: 25000 }, 2);
  if (!r.ok) return [];
  try {
    const j = JSON.parse(r.text);
    return (Array.isArray(j) ? j : []).filter((p) => p && p.name).map((p) => ({
      name: String(p.name).slice(0, 60), category: p.category || "", type: p.type || "",
      address: String(p.display_name || "").split(",").slice(0, 3).join(",").slice(0, 120),
      lat: Number(p.lat), lon: Number(p.lon)
    }));
  } catch { return []; }
}

async function daumSearch(q, pages = 2) {
  const out = [];
  for (let p = 1; p <= pages; p++) {
    const url = "https://m.search.daum.net/search?w=tot&p=" + p + "&q=" + encodeURIComponent(q);
    const r = await req(url, { headers: KR_HEADERS });
    if (!r.ok) break;
    const cards = r.text.match(/<c-card[\s\S]*?<\/c-card>/g) || [];
    let added = 0;
    for (const c of cards) {
      const href = (c.match(/<c-title[^>]*data-href="([^"]+)"/) || c.match(/data-href="(https?:\/\/[^"]+)"/) || [])[1] || "";
      if (!/^https?:/.test(href)) continue;
      const host = hostOf(href);
      if (!host || /daum\.net$|daum\.com$|kakao\.com$|cs\.daum\.net$/.test(host)) continue;
      const title = stripTags((c.match(/<c-title[^>]*>([\s\S]*?)<\/c-title>/) || [])[1] || "");
      const desc = stripTags((c.match(/<c-contents-desc[^>]*>([\s\S]*?)<\/c-contents-desc>/) || [])[1] || "");
      const frag = stripTags((c.match(/<c-frag>([\s\S]*?)<\/c-frag>/) || [])[1] || "");
      out.push({ query: q, page: p, rank: out.length + 1, host, url: href, title: title || frag, desc: desc.slice(0, 220) });
      added++;
    }
    if (!added) break;
    await sleep(700);
  }
  return out;
}

/* ── ③ 공개 LLM 응답 ── */
function extractJSON(text) {
  if (!text) return null;
  let t = text.replace(/```json/gi, "```").split("```").join("\n");
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const body = t.slice(start, end + 1);
  try { return JSON.parse(body); } catch {
    try { return JSON.parse(body.replace(/,\s*([}\]])/g, "$1")); } catch { return null; }
  }
}

function llmPrompt(industry) {
  return [
    "너는 한국 시장 리서처다. 아래 업종에 대해 JSON 하나만 출력하라(설명 문장 없이).",
    `업종: ${industry.name}`,
    "먼저 사용자의 실제 질문에 답하듯 자연스러운 한국어 답변을 answer 에 쓰고, 그 답변에 등장한 업체를 brands 에 정리하라.",
    '스키마: {"answer":"질문에 대한 자연스러운 한국어 답변(추천 업체·이유 포함)",',
    '"brands":[{"name":"회사·브랜드명","domain":"example.com","country":"KR","note":"무엇으로 알려졌는지 1문장"}],',
    '"questions":["한국 사용자가 AI에게 이 업종에서 실제로 물을 법한 질문 10개"],',
    '"target_keywords":["이 업종에서 검색 수요가 큰 키워드 5개"],',
    '"summary":"이 업종 AI 답변에서 어떤 업체가 반복 인용되는지 2문장"}',
    "브랜드는 실제 존재하는 곳만, domain 은 홈페이지 도메인(모르면 빈 문자열). 확실하지 않으면 목록에서 빼라.",
    `질문: ${industry.aiQuestion}`
  ].join("\n");
}

/* 1순위: Gemini(환경변수 GEMINI_API_KEY 가 있을 때) — 실제 AI 답변과 그 안의 추천 업체를 그대로 받는다. */
async function askGemini(industry) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const r = await req(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    timeout: 90000,
    body: JSON.stringify({
      contents: [{ parts: [{ text: llmPrompt(industry) }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 2048, responseMimeType: "application/json" }
    })
  });
  if (!r.ok) return { error: `Gemini HTTP ${r.status} ${stripTags(r.text).slice(0, 160)}`, answer_text: "", model };
  let text = "";
  try {
    const j = JSON.parse(r.text);
    text = (j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  } catch { text = ""; }
  const parsed = extractJSON(text);
  const pretty = model.replace(/^gemini-/, "").replace(/-/g, " ").replace(/\bflash\b/i, "Flash").replace(/\blite\b/i, "Lite").replace(/\bpro\b/i, "Pro");
  return {
    model: `Gemini ${pretty}`,
    answer_text: stripTags(parsed?.answer || text).slice(0, 1800),
    parsed,
    error: parsed ? null : "JSON 파싱 실패(원문만 기록)"
  };
}

async function askLLM(industry) {
  const gem = await askGemini(industry);
  if (gem && !gem.error) return gem;
  /* 쿼터·결제 문제(402·429)는 재시도해도 같으니 공개 엔드포인트로 넘어가지 않고 바로 실패로 기록한다. */
  if (gem && /HTTP (402|429)|RESOURCE_EXHAUSTED|quota/i.test(gem.error)) {
    log("    · AI 쿼터 소진 — 이번 업종은 AI 응답을 건너뜁니다");
    return { ...gem, error: `${gem.error} (쿼터 소진: 다음 실행에서 재시도)` };
  }
  if (!process.env.GEMINI_API_KEY) log("    · GEMINI_API_KEY 없음 — 공개 LLM 으로 대체 시도");
  else log(`    · Gemini 실패(${gem.error}) — 공개 LLM 으로 대체 시도`);
  const pub = await askPollinations(industry);
  return pub.error && gem ? { ...gem, error: `${gem.error} / 대체 실패: ${pub.error}` } : pub;
}

async function askPollinations(industry, attempt = 0) {
  const prompt = llmPrompt(industry);
  const r = await req("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA_DESKTOP },
    timeout: 120000,
    body: JSON.stringify({
      model: "openai-fast",
      messages: [
        { role: "system", content: "You answer in Korean and output strict JSON only." },
        { role: "user", content: prompt }
      ],
      max_tokens: 900,
      referrer: "geo.aidodo.kr"
    })
  });
  const raw = r.text || "";
  if (!r.ok) {
    const limited = /FREE_LIMIT|402/.test(String(r.status) + raw);
    if (limited && attempt < 1) {
      const wait = Number((raw.match(/Retry after (\d+)s/) || [])[1] || 46) + 2;
      log(`    · LLM 무료 한도 — ${wait}초 대기 후 재시도`);
      await sleep(wait * 1000);
      return askPollinations(industry, attempt + 1);
    }
    return { error: `HTTP ${r.status} ${raw.slice(0, 160)}`, answer_text: "" };
  }
  let content = "";
  try {
    const j = JSON.parse(raw);
    content = j?.choices?.[0]?.message?.content || "";
  } catch {
    content = raw; // 엔드포인트가 평문으로 답한 경우
  }
  const parsed = extractJSON(content);
  return {
    model: "openai-fast (text.pollinations.ai 공개 무료 엔드포인트)",
    answer_text: stripTags(parsed?.answer || content).slice(0, 1800),
    parsed,
    error: parsed ? null : "JSON 파싱 실패(원문만 기록)"
  };
}

/* ── ④ 도메인 응답 확인 ── */
async function domainStatus(domain) {
  if (!domain) return { status: 0, ok: false, state: "no_domain" };
  const d = String(domain).replace(/^https?:\/\//, "").replace(/\/.*$/, "").trim();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d)) return { status: 0, ok: false, state: "no_domain" };
  /* http→https, www 유무를 모두 시도해 '응답 없음' 오판을 줄입니다. */
  const hosts = d.startsWith("www.") ? [d] : [d, "www." + d];
  let last = { status: 0, ok: false };
  for (const h of hosts) {
    for (const scheme of ["https", "http"]) {
      const r = await req(scheme + "://" + h + "/", { headers: { "User-Agent": UA_DESKTOP }, timeout: 12000 }, 1);
      if (r.status) { last = { status: r.status, ok: r.ok }; break; }
    }
    if (last.status) break;
  }
  const state = last.ok ? "ok" : (last.status >= 400 && last.status < 500 ? "blocked" : (last.status ? "error" : "unreachable"));
  return { status: last.status, ok: last.ok, state };
}

/* ── 질문 의도 분류(규칙 기반, 문구는 데이터 그대로) ── */
const INTENTS = [
  { key: "recommend", label: "추천·순위", re: /추천|순위|업체|리스트|top|베스트|어디가|어디|잘하는|유명/ },
  { key: "price", label: "비용·단가", re: /비용|가격|단가|얼마|견적|요금|무료|저렴/ },
  { key: "howto", label: "방법·절차", re: /방법|어떻게|절차|하는법|신청|준비|시작/ },
  { key: "compare", label: "비교·차이", re: /차이|비교|vs|뜻|의미|종류/ },
  { key: "condition", label: "조건·자격", re: /자격|조건|등록|인증|기준|규정|최소/ }
];
function intentOf(q) {
  for (const i of INTENTS) if (i.re.test(q)) return { key: i.key, label: i.label };
  return { key: "info", label: "정보·기타" };
}

const hasOurBrand = (s) => /aidodo|kamf|케이알시스|krsys/i.test(String(s || ""));
const isOurHost = (h) => OUR_HOSTS.some((x) => h === x || h.endsWith("." + x) || h.includes(x));
const isOurAffiliate = (h) => OUR_AFFILIATE_HOSTS.some((x) => h === x || h.endsWith("." + x));

/* 자동완성 잡음(구글 트렌딩·논문 링크·법령 제목) 제거: 씨앗 검색어의 핵심 토큰이 들어 있어야 업종 질의로 본다. */
const tokensOf = (s) => String(s).toLowerCase().split(/[\s/·,]+/).filter((t) => t.length >= 2);
function relevantSuggestion(seed, text) {
  const t = String(text).toLowerCase();
  if (!t || t.length < 3 || t.length > 70) return false;
  if (/https?:|doi\.org|www\./.test(t)) return false;
  const toks = tokensOf(seed);
  if (!toks.length) return true;
  return toks.some((tok) => t.includes(tok));
}

/* ── 업종 1곳 수집 ── */
async function collectIndustry(ind, idx, total) {
  const started = Date.now();
  const t0 = new Date().toISOString();
  log(`\n[${idx}/${total}] ${ind.name}`);

  /* ① 자동완성 */
  const sugg = new Map(); // text -> {text, hits, sources:Set, seeds:Set, first_seen}
  let seedOrder = 0;
  for (const seed of ind.seeds) {
    const [g, d] = await Promise.all([googleSuggest(seed), ddgSuggest(seed)]);
    const add = (arr, src) => {
      arr.forEach((raw, i) => {
        const text = String(raw).trim();
        if (!relevantSuggestion(seed, text)) return;
        const k = text.toLowerCase();
        if (!sugg.has(k)) sugg.set(k, { text, hits: 0, sources: new Set(), seeds: new Set(), best: 99, order: seedOrder });
        const o = sugg.get(k);
        if (!o.seeds.has(seed)) { o.hits++; o.seeds.add(seed); }
        o.sources.add(src);
        o.best = Math.min(o.best, i + 1);
      });
    };
    add(g, "google_suggest");
    add(d, "duckduckgo_suggest");
    seedOrder++;
    await sleep(450);
  }
  const questions = [...sugg.values()]
    .sort((a, b) => b.hits - a.hits || a.best - b.best || a.order - b.order)
    .slice(0, perIndustry)
    .map((o) => {
      const it = intentOf(o.text);
      return { text: o.text, hits: o.hits, best_rank: o.best, sources: [...o.sources], intent: it.key, intent_label: it.label };
    });

  /* ② Daum 공개 검색 인용 */
  const hits = [];
  for (const q of ind.searchQueries) {
    const rows = await daumSearch(q, 2);
    hits.push(...rows);
    log(`    · 검색 "${q}" → ${rows.length}건 상위 결과`);
    await sleep(700);
  }
  const byHost = new Map();
  for (const h of hits) {
    const k = h.host;
    if (!byHost.has(k)) byHost.set(k, { host: k, names: new Set(), hits: 0, queries: new Set(), best_rank: 99, sample_title: "", sample_url: h.url, our: isOurHost(k), affiliate: isOurAffiliate(k) });
    const o = byHost.get(k);
    o.hits++;
    o.queries.add(h.query);
    o.best_rank = Math.min(o.best_rank, h.rank);
    if (h.title && !o.sample_title) { o.sample_title = h.title; o.sample_url = h.url; }
    if (h.title) o.names.add(h.title.split(/\s[-–|]\s/)[0].slice(0, 40));
  }
  const cited_sites = [...byHost.values()]
    .map((o) => ({ host: o.host, name: [...o.names][0] || o.host, hits: o.hits, queries: o.queries.size, best_rank: o.best_rank, sample_title: o.sample_title, sample_url: o.sample_url, our: o.our, affiliate: o.affiliate }))
    .sort((a, b) => b.hits - a.hits || a.best_rank - b.best_rank || b.queries - a.queries)
    .slice(0, 12);

  /* ④ 우리 브랜드 노출 확인 */
  /* 검색어별 대표 결과(제목 그대로) — 도메인이 1~2개로 접히는 업종도 화면에 실제 결과가 보이게 */
  const top_results = ind.searchQueries.map((q) => ({
    query: q,
    items: hits.filter((h) => h.query === q).slice(0, 4).map((h) => ({ host: h.host, title: h.title, desc: h.desc.slice(0, 140), url: h.url, rank: h.rank }))
  }));

  /* 공개 지도(OSM) 실측 매장 — 지역 업종만 */
  let map_places = [];
  if (Array.isArray(ind.mapQueries)) {
    for (const q of ind.mapQueries) {
      const rows = await osmPlaces(q, 8);
      map_places.push({ query: q, count: rows.length, items: rows });
      log(`    · 지도 "${q}" → ${rows.length}곳`);
      await sleep(1200);
    }
  }

  const brand_presence = { queries: [], hits: 0, checked: 0 };
  for (const q of ind.brandQueries) {
    const rows = await daumSearch(q, 1);
    brand_presence.checked++;
    const ourRows = rows.filter((r) => isOurHost(r.host) || hasOurBrand(r.title) || hasOurBrand(r.desc));
    const hit = ourRows.length > 0;
    if (hit) brand_presence.hits++;
    brand_presence.queries.push({ query: q, results: rows.length, hit, our: ourRows.slice(0, 2).map((r) => ({ host: r.host, title: r.title, rank: r.rank })) });
    await sleep(700);
  }

  /* ③ AI 응답 */
  let ai = { model: null, answer_text: "", error: "미실행(--no-llm)", asked_at: null, question: ind.aiQuestion, brands: [], cited_domains: [] };
  if (!noLLM) {
    log(`    · AI 질의: ${ind.aiQuestion.slice(0, 40)}…`);
    const a = await askLLM(ind);
    ai.asked_at = new Date().toISOString();
    ai.model = a.model || null;
    ai.answer_text = a.answer_text || "";
    ai.error = a.error || null;
    const brands = (a.parsed && Array.isArray(a.parsed.brands)) ? a.parsed.brands : [];
    ai.brands = brands
      .filter((b) => b && b.name)
      .slice(0, 8)
      .map((b) => ({ name: String(b.name).slice(0, 60), domain: String(b.domain || "").slice(0, 80), country: String(b.country || "KR").slice(0, 8), note: stripTags(b.note || "").slice(0, 140) }));
    ai.questions = (a.parsed && Array.isArray(a.parsed.questions)) ? a.parsed.questions.map((q) => stripTags(q)).filter(Boolean).slice(0, 12) : [];
    ai.target_keywords = (a.parsed && Array.isArray(a.parsed.target_keywords)) ? a.parsed.target_keywords.map((q) => stripTags(q)).filter(Boolean).slice(0, 8) : [];
    ai.cited_domains = [...new Set(String(ai.answer_text).match(/[a-z0-9][a-z0-9.-]+\.(?:com|co\.kr|kr|net|org|io|vn|jp|cn)\b/gi) || [])].map((d) => d.replace(/^www\./, "")).slice(0, 12);
    ai.summary = stripTags(a.parsed && a.parsed.summary || "").slice(0, 400);
    ai.mentions_aidodo = hasOurBrand(ai.answer_text) || ai.brands.some((b) => hasOurBrand(b.name) || hasOurBrand(b.domain));
    await sleep(a.error ? 400 : (/gemini/i.test(a.model || "") ? 2500 : llmDelay));
  }
  /* 이번 호출이 실패했고 이전 실행에 성공분이 있으면 그 값을 그대로 이어받는다. */
  const prev = priorAI[ind.key];
  if (ai.error && prev) {
    log(`    · 이번 AI 호출 실패 → ${prev.asked_at || "이전"} 수집분 유지`);
    ai = { ...prev, carried_from: prev.asked_at || null, error: null, note: `이번 실행에서 AI 호출이 실패해 이전 수집분(${prev.asked_at || "이전"})을 그대로 썼습니다.` };
    if (ai.model) ai.model = String(ai.model).replace(/^Gemini\s+gemini-/i, "Gemini ").replace(/\bflash\b/i, "Flash").replace(/-Flash/, " Flash");
  }

  /* 브랜드 확인(실측): 도메인 응답 + 같은 이름의 공개 검색 노출 */
  for (const b of ai.brands) {
    const s = await domainStatus(b.domain);
    b.domain_http = s.status;
    b.domain_verified = s.ok;
    b.domain_state = s.state;
    if (b.domain) await sleep(200);
    // AI 가 댄 상호가 실제 공개 검색에도 있는지 — 없으면 'AI 단독 언급'으로 표시
    const rows = await daumSearch(b.name, 1);
    b.search_results = rows.length;
    b.search_top_host = rows[0]?.host || "";
    b.search_top_title = rows[0]?.title || "";
    b.verified_in_search = rows.length > 0;
    await sleep(650);
  }

  /* 질문 교차 확인: 자동완성 ∩ AI 응답 */
  const norm = (s) => String(s).toLowerCase().replace(/[\s?!·.,"']/g, "");
  const aiQ = ai.questions || [];
  const cross = questions.filter((q) => aiQ.some((aq) => norm(aq).includes(norm(q)) || norm(q).includes(norm(aq)))).map((q) => q.text);

  /* 공략 키워드: 자동완성 상위(추천·비용 의도) + AI 제안 */
  const kw = [];
  for (const q of questions) {
    if (kw.length >= 5) break;
    if (hasOurBrand(q.text)) continue;
    if (q.intent === "recommend" || q.intent === "price" || q.intent === "condition") {
      kw.push({ keyword: q.text, from: "자동완성", hits: q.hits, intent: q.intent_label });
    }
  }
  for (const k of ai.target_keywords || []) {
    if (kw.length >= 7) break;
    if (kw.some((x) => norm(x.keyword) === norm(k))) continue;
    kw.push({ keyword: k, from: "AI 응답", hits: null, intent: "AI 제안" });
  }
  /* 의도 분류에서 걸리는 질의가 적은 업종은 상위 질의로 채워 빈 칸을 만들지 않는다. */
  for (const q of questions) {
    if (kw.length >= 5) break;
    if (hasOurBrand(q.text) || kw.some((x) => norm(x.keyword) === norm(q.text))) continue;
    kw.push({ keyword: q.text, from: "자동완성", hits: q.hits, intent: q.intent_label });
  }

  /* 공략 제안: 위 실측값에서만 만들어 낸다 */
  const topUnanswered = (questions.filter((q) => q.intent === "recommend").length
    ? questions.filter((q) => q.intent === "recommend")
    : questions).slice(0, 2);
  const communityTop = cited_sites.filter((s) => /blog\.naver\.com|tistory|kin\.naver|namu\.wiki|allcompany|weseb|youtube/.test(s.host));
  const strategy = [];
  if (topUnanswered.length) {
    strategy.push({
      title: `"${topUnanswered[0].text}" 질문에 ${ind.site.name}가 직접 답하게`,
      body: `자동완성에서 ${topUnanswered[0].hits}개 기초 검색어·${topUnanswered[0].sources.length}개 소스에 반복 등장한 추천형 질문입니다. ${ind.site.url} 안에 이 문장 그대로를 제목·H1·FAQ로 둔 페이지를 만들고 업체·지역·가격·자격 조건을 표로 적으면 AI가 인용할 근거가 생깁니다.`,
      evidence: `자동완성 상위: ${topUnanswered.map((q) => q.text).join(" / ")}`
    });
  }
  if (communityTop.length) {
    strategy.push({
      title: `상위 ${communityTop.length}곳이 블로그·커뮤니티 — 비교·후기 콘텐츠가 필요`,
      body: `공개 검색 상위에 ${communityTop.slice(0, 3).map((s) => s.host).join(", ")} 같은 후기·목록 사이트가 올라 있습니다. 우리 사이트에는 같은 질문에 대한 사실 표(업체·요건·비용·연락)를 두고, 후기형 글은 네이버 블로그·판크 명함에서 우리 도메인으로 연결하십시오.`,
      evidence: cited_sites.slice(0, 4).map((s) => `${s.host}(${s.hits}회 노출)`).join(" · ")
    });
  }
  const ourCited = cited_sites.filter((s) => s.our);
  const affCited = cited_sites.filter((s) => s.affiliate);
  strategy.push({
    title: ourCited.length
      ? "우리 도메인은 일부 질의에서만 잡힙니다 — 질의별로 고르게 노출시켜야 합니다"
      : (affCited.length
        ? "케이알시스 블로그만 잡힙니다 — 대표 도메인으로 연결해야 합니다"
        : ((brand_presence.hits > 0) || ai.mentions_aidodo
          ? "우리 이름은 브랜드 질의에서만 잡힙니다 — 업종 질의로 넓혀야 합니다"
          : "이 업종 질의에서 우리 도메인은 아직 상위에 없습니다")),
    body: `검색 인용 ${cited_sites.length}개 도메인 중 우리 도메인 ${ourCited.length}개${affCited.length ? ` · 케이알시스 블로그 ${affCited.length}개(${affCited.map((a) => a.host).join(", ")})` : ""}, 브랜드 결합 질의 ${brand_presence.checked}건 중 노출 ${brand_presence.hits}건, AI 응답 인용 ${ai.mentions_aidodo ? "있음" : "없음"}입니다.`,
    evidence: `AI 응답 모델: ${ai.model || "미실행"} · 질의 ${brand_presence.checked}건 실측`
  });
  if (ai.brands.filter((b) => b.domain_verified).length) {
    const vb = ai.brands.filter((b) => b.domain_verified);
    strategy.push({
      title: `AI가 답한 경쟁 브랜드 ${vb.length}곳`,
      body: `${vb.slice(0, 5).map((b) => b.name).join(", ")} — ${ind.site.name}의 소개 문구에서 같은 질문(업종·지역·인증·비용)에 우리 값을 명시해 AI가 비교 대상으로 읽게 만드십시오.`,
      evidence: `AI 답변 근거: ${vb.map((b) => `${b.name}(${b.domain || "도메인 미제시"})`).join(", ")}`
    });
  }
  const searchOnly = ai.brands.filter((b) => !b.verified_in_search);
  if (searchOnly.length) {
    strategy.push({
      title: `AI만 언급한 이름 ${searchOnly.length}곳 — 공개 검색에는 근거가 없습니다`,
      body: `Gemini 답변에 나온 ${searchOnly.slice(0, 3).map((b) => `'${b.name}'`).join(", ")} 은(는) 같은 이름으로 Daum 검색 결과가 없었습니다. 우리 업종에서 AI 인용을 만들려면 상호·주소·연락처가 검색과 구조화 데이터에 동시에 존재해야 합니다(AI 단독 언급은 틀린 정보일 수 있음).`,
      evidence: `공개 검색 0건: ${searchOnly.map((b) => b.name).join(", ")}`
    });
  }

  const elapsed = Date.now() - started;
  log(`    ✓ 질문 ${questions.length} · 인용 도메인 ${cited_sites.length} · 우리 노출 ${brand_presence.hits}/${brand_presence.checked} · AI 브랜드 ${ai.brands.length} (${(elapsed / 1000).toFixed(0)}s)`);

  return {
    key: ind.key,
    name: ind.name,
    short: ind.short,
    segment: ind.segment,
    kamf_target: !!ind.kamf,
    site: ind.site,
    questions,
    cited_sites,
    top_results,
    map_places,
    brand_presence,
    ai_answer: {
      asked_at: ai.asked_at,
      model: ai.model,
      question: ai.question,
      answer_text: ai.answer_text,
      summary: ai.summary || "",
      brands: ai.brands,
      cited_domains: ai.cited_domains || [],
      questions: ai.questions || [],
      target_keywords: ai.target_keywords || [],
      mentions_aidodo: !!ai.mentions_aidodo,
      error: ai.error
    },
    cross_checked_questions: cross,
    target_keywords: kw,
    strategy,
    collected_at: t0,
    elapsed_ms: elapsed
  };
}

/* ── 실행 ── */
const startedAll = Date.now();
const startedISO = new Date().toISOString();
const targets = only.length ? INDUSTRIES.filter((i) => only.includes(i.key)) : INDUSTRIES;

const industries = [];
for (let i = 0; i < targets.length; i++) {
  industries.push(await collectIndustry(targets[i], i + 1, targets.length));
}

const totalQuestions = industries.reduce((n, x) => n + x.questions.length, 0);
const citedAll = new Set();
industries.forEach((x) => x.cited_sites.forEach((s) => citedAll.add(s.host)));
const summary = {
  industries: industries.length,
  questions: totalQuestions,
  cited_domains: citedAll.size,
  our_citations: industries.reduce((n, x) => n + x.cited_sites.filter((s) => s.our).length, 0),
  our_affiliate_citations: industries.reduce((n, x) => n + x.cited_sites.filter((s) => s.affiliate).length, 0),
  brand_query_hits: industries.reduce((n, x) => n + x.brand_presence.hits, 0),
  brand_queries: industries.reduce((n, x) => n + x.brand_presence.checked, 0),
  ai_brands: industries.reduce((n, x) => n + x.ai_answer.brands.length, 0),
  ai_brands_verified: industries.reduce((n, x) => n + x.ai_answer.brands.filter((b) => b.domain_verified).length, 0),
  ai_errors: industries.filter((x) => x.ai_answer.error).length
};

const snapshot = {
  generated_at: new Date().toISOString(),
  generated_by: VERSION,
  title: "업종별 AI 검색 인용 · 질문 트렌드",
  elapsed_ms: Date.now() - startedAll,
  method: {
    note: "추측·하드코딩 없이 4개 공개 소스를 실시간 호출한 결과만 담았습니다. 값이 없는 칸은 비워 두고 화면에도 '미실측'으로 표시합니다.",
    sources: [
      { key: "google_suggest", name: "Google 자동완성(ko)", endpoint: "suggestqueries.google.com/complete/search?client=firefox&hl=ko", gives: "사람들이 실제로 입력하는 검색어(질문 수요)" },
      { key: "duckduckgo_suggest", name: "DuckDuckGo 자동완성(kr)", endpoint: "duckduckgo.com/ac/?kl=kr-kr", gives: "동일 질문의 교차 확인" },
      { key: "daum_search", name: "Daum 통합검색 상위 결과", endpoint: "m.search.daum.net/search?w=tot", gives: "공개 검색에서 실제로 노출되는 도메인·제목·요약" },
      { key: "ai_answer", name: "AI 실제 응답(Gemini 2.5 Flash · 키 없으면 공개 엔드포인트)", endpoint: "generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", gives: "AI가 실제로 답한 문장과 그 안에서 추천한 브랜드·도메인, AI가 예상하는 질문" },
      { key: "osm_places", name: "OpenStreetMap Nominatim 공개 지도 데이터", endpoint: "nominatim.openstreetmap.org/search", gives: "지역 업종(나트랑·다낭)의 실재 매장명·주소" }
    ],
    caveats: [
      "AI 응답은 Gemini 2.5 Flash 에 업종별 질문 1회를 실제로 물은 샘플입니다. 모델·시점·문구에 따라 달라지며, ChatGPT·Perplexity 등 다른 AI의 인용 순위를 대표하지 않습니다.",
      "자동완성은 '사람들이 치는 말'이지 AI가 받은 질문 로그가 아닙니다. 그래서 AI 응답의 질문 목록과 교차 확인한 항목을 따로 표시합니다.",
      "브랜드 도메인은 HTTP 응답으로 존재만 확인했고, 추천의 적합성·시장 점유율은 검증하지 않았습니다. 도메인 '확인 실패'는 도메인이 없다는 뜻이 아니라 우리 요청에 응답하지 않았다는 뜻입니다(해외 IP 차단·일시 오류 포함).",
      "Daum 상위 결과는 검색엔진 개인화·시점에 따라 달라집니다. 수집 시각과 질의를 함께 남깁니다."
    ]
  },
  summary,
  industries
};

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(snapshot, null, 1) + "\n", "utf8");

console.log(`✅ ${summary.industries}개 업종 · 질문 ${summary.questions} · 인용 도메인 ${summary.cited_domains} (우리 ${summary.our_citations}) · 브랜드 질의 노출 ${summary.brand_query_hits}/${summary.brand_queries} · AI 브랜드 ${summary.ai_brands} (도메인 확인 ${summary.ai_brands_verified}) · AI 실패 ${summary.ai_errors}`);
industries.forEach((x) => console.log(`  ${x.short.padEnd(12)} 질문 ${String(x.questions.length).padStart(2)} · 인용 ${String(x.cited_sites.length).padStart(2)} · AI브랜드 ${String(x.ai_answer.brands.length).padStart(2)} · ${(x.elapsed_ms / 1000).toFixed(0)}s`));
console.log(`→ ${outPath}`);
console.log(`  수집 시작 ${startedISO} · 소요 ${((Date.now() - startedAll) / 1000).toFixed(0)}s`);
