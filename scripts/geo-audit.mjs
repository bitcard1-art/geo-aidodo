#!/usr/bin/env node
/* geo-audit.mjs — 임의의 한 주소를 두 가지 점수 모델로 실측하는 브리지.
 *
 *   ① monitor (2차 인용 모니터링 · 12항목 100점)  — assets/g2/core.js 의 같은 엔진을 그대로 씁니다.
 *   ② audit   (1차 기술 진단 · 16항목 100점)      — geo.aidodo.kr 홈 진단(POST /v1/geo/audit)의 공개 규칙
 *                                                  (llms.txt 「## AI 검색 기술 준비도 점수는 어떻게 계산되나요」)을
 *                                                  이 저장소 안에서 같은 값으로 계산합니다. 외부 호출 없음.
 *
 * 자체 점검 루프(scripts/geo_self_improve.py)가 패치 전/후를 같은 자로 재기 위해 씁니다.
 * 로컬 스테이징(http://127.0.0.1:PORT/)도 그대로 잴 수 있습니다.
 *
 * 사용:
 *   node scripts/geo-audit.mjs --url https://geo.aidodo.kr/ --model both --out /tmp/a.json
 *   node scripts/geo-audit.mjs --url http://127.0.0.1:8099/ --model both --quiet
 * 종료 코드: 0 정상 · 2 대상에 닿지 못함
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const core = require(resolve(here, "../assets/g2/core.js"));

const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
};
const url = arg("--url", "");
const model = arg("--model", "both");
const outPath = arg("--out", "");
const timeout = Number(arg("--timeout", "20000"));
const quiet = argv.includes("--quiet");
if (!url) {
  console.error("usage: node scripts/geo-audit.mjs --url <url> [--model monitor|audit|both] [--out file] [--timeout ms] [--quiet]");
  process.exit(1);
}

/* ── ① 12항목 모니터링 모델: core.js 그대로 ─────────────────────── */
async function runMonitor() {
  const u = new URL(url);
  const site = {
    key: "target", host: u.host, url, type: "custom",
    name: { ko: "진단 대상", en: "Audit target" }, category: "Organization", expectLangs: 5
  };
  const r = await core.monitorSite(site, { fetch: globalThis.fetch, timeout });
  return {
    model: "monitor", version: core.VERSION, score: r.score, max: 100, grade: r.grade, citation: r.citation,
    raw_score: r.raw_score, eligible: r.eligible, index_gate: r.index_gate || null, axes: r.axes || null,
    items: (r.items || []).map((i) => ({
      key: i.key, label: core.tx("ko", "item." + i.key), got: i.got, max: i.weight, status: i.status, detail: i.detail_ko
    })),
    findings: (r.findings || []).map((f) => ({ id: f.id, severity: f.severity, item: f.item, title: f.title_ko })),
    error: r.error || null
  };
}

/* ── ② 16항목 기술 진단 모델 (홈 진단과 같은 규칙) ───────────────── */
// 2026-12-25 P0 — 검색·인용 봇 중심 채점 · soft-404 거부 · 색인 차단 게이트 · 등급 A≥90 · 3축 골격
const SEARCH_BOTS = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "Googlebot"];
const TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"];
const AI_CRAWLERS = SEARCH_BOTS;
const INDEX_GATE_PENALTY = 25;
function looksLikeHtml(body, contentType) {
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("text/html") || ct.includes("application/xhtml")) return true;
  const head = String(body ?? "").replace(/^\uFEFF/, "").trimStart().slice(0, 512).toLowerCase();
  if (!head) return false;
  return head.startsWith("<!doctype html") || head.startsWith("<html") || /^<(head|body|meta|title)\b/.test(head);
}
function parseIndexDirectives(value) {
  const text = String(value ?? "").toLowerCase().replace(/\s+/g, " ");
  const has = (word) => new RegExp(`(?:^|[\\s,;])(?:[a-z-]+:\\s*)?${word}(?=$|[\\s,;])`).test(text);
  const maxSnippetZero = /(?:^|[\s,;])(?:[a-z-]+:\s*)?max-snippet\s*:\s*0(?=$|[\s,;])/.test(text);
  return { noindex: has("noindex") || has("none"), nosnippet: has("nosnippet"), max_snippet_zero: maxSnippetZero };
}
function detectIndexGate({ meta_robots = "", googlebot = "", x_robots_tag = "" } = {}) {
  const directives = [], sources = [];
  const consider = (label, value) => {
    if (!value) return;
    const d = parseIndexDirectives(value);
    if (d.noindex) { directives.push("noindex"); sources.push(label); }
    if (d.nosnippet) { directives.push("nosnippet"); sources.push(label); }
    if (d.max_snippet_zero) { directives.push("max-snippet:0"); sources.push(label); }
  };
  consider("meta_robots", meta_robots); consider("meta_googlebot", googlebot); consider("X-Robots-Tag", x_robots_tag);
  const uniq = [...new Set(directives)]; const src = [...new Set(sources)];
  return { blocked: uniq.length > 0, directives: uniq, sources: src, noindex: uniq.includes("noindex"), nosnippet: uniq.includes("nosnippet") || uniq.includes("max-snippet:0"), max_snippet_zero: uniq.includes("max-snippet:0") };
}
function buildAxes(score, grade, gate) {
  return {
    axis_a_technical: { key: "axis_a_technical", label_ko: "A · AI 검색 기술 준비도 — 기술 항목 득점률(노출 아님)", value: score, max: 100, grade, measured: true, is_exposure: false, index_gate: gate || null },
    axis_b_observed: { key: "axis_b_observed", label_ko: "B · 크롤링·색인·유입 관측", status: "pending", value: null, max: 100, measured: false, note_ko: "비콘·Search Console·Bing 관측 스냅샷은 API /v1/geo/audit 응답에서 실측됩니다(미측정은 0점 아님)." },
    axis_c_visibility: { key: "axis_c_visibility", label_ko: "C · 실제 AI 노출·인용·SoV", status: "pending", value: null, max: 100, measured: false },
    axis_d_trust: { key: "axis_d_trust", label_ko: "D · 신뢰·정확도·경쟁사 갭", status: "pending", value: null, max: 100, measured: false },
    axis_d_trust_action: { key: "axis_d_trust_action", label_ko: "D · 신뢰·정확도·경쟁사 갭 (하위호환 키)", status: "pending", value: null, max: 100, measured: false, planned: ["sentiment", "misinformation", "competitor_gap", "booking_quote_conversion"] },
    axis_e_execution: { key: "axis_e_execution", label_ko: "E · 실행·전환 — 예약·견적 접수 & 오정보 자동 정정", status: "pending", value: null, max: 100, measured: false }
  };
}
const AUDIT_ITEMS = [
  { key: "robots", max: 8 }, { key: "sitemap", max: 8 }, { key: "llms", max: 12 }, { key: "llms_full", max: 4 },
  { key: "ai_crawlers", max: 16 }, { key: "jsonld_entity", max: 10 }, { key: "jsonld_faq", max: 6 },
  { key: "og", max: 4 }, { key: "title", max: 6 }, { key: "description", max: 6 }, { key: "h1", max: 4 },
  { key: "canonical", max: 2 }, { key: "body", max: 6 }, { key: "contact", max: 4 }, { key: "lang", max: 2 },
  { key: "hreflang", max: 2 }
];
const AUDIT_LABELS = {
  robots: "robots.txt", sitemap: "sitemap.xml", llms: "llms.txt", llms_full: "llms-full.txt",
  ai_crawlers: "검색·인용 봇 허용", jsonld_entity: "구조화 데이터(조직·업체)", jsonld_faq: "구조화 데이터(FAQ)",
  og: "공유 미리보기(OG)", title: "페이지 제목", description: "메타 설명", h1: "대표 제목(H1)",
  canonical: "대표 URL(canonical)", body: "본문 정보량", contact: "연락처·주소", lang: "언어 선언", hreflang: "다국어 연결(hreflang)"
};

function decodeEntities(s) {
  return String(s ?? "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}
function stripTags(html) {
  return decodeEntities(
    String(html ?? "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " ")
  ).replace(/\s+/g, " ").trim();
}
function attrsOf(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>`=]+))/g;
  let m;
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  return out;
}
function parseRobotsGroups(txt) {
  const groups = [];
  let cur = null, lastAgent = false;
  for (const raw of String(txt ?? "").split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const field = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (field === "user-agent") {
      if (!cur || !lastAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(value.toLowerCase()); lastAgent = true; continue;
    }
    lastAgent = false;
    if ((field === "allow" || field === "disallow") && cur) cur.rules.push({ type: field, path: value });
  }
  return groups;
}
function crawlerAllowed(groups, bot, path = "/") {
  const wanted = bot.toLowerCase();
  const botGroups = groups.filter((g) => g.agents.includes(wanted));
  const starGroups = groups.filter((g) => g.agents.includes("*"));
  const use = botGroups.length ? botGroups : starGroups;
  if (!use.length) return { allowed: true, rule: "none" };
  let best = null, bestLen = -1;
  for (const g of use) for (const r of g.rules) {
    const p = r.path.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    if (!r.path || !new RegExp("^" + p).test(path)) continue;
    const len = r.path.replace(/[*$]/g, "").length;
    if (len > bestLen || (len === bestLen && r.type === "allow")) { best = r; bestLen = len; }
  }
  return best ? { allowed: best.type === "allow", rule: `${best.type}: ${best.path}` } : { allowed: true, rule: "none" };
}
function jsonLdFromHtml(html) {
  const blocks = [];
  const re = /<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) blocks.push(m[1]);
  const parsed = [], types = [];
  for (const raw of blocks) {
    try {
      const v = JSON.parse(raw.replace(/^\s*\/\*[\s\S]*?\*\//, "").trim());
      parsed.push(v);
      const walk = (n) => {
        if (!n || typeof n !== "object") return;
        if (Array.isArray(n)) return n.forEach(walk);
        if (n["@type"]) types.push(...(Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]]));
        if (n["@graph"]) walk(n["@graph"]);
        if (n.mainEntity) walk(n.mainEntity);
      };
      walk(v);
    } catch { /* 문법 오류 블록은 types에 넣지 않는다 */ }
  }
  return { blocks: blocks.length, parsed, types: types.map(String) };
}

async function get(path, base) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(base + path, { redirect: "follow", cache: "no-store", signal: ctrl.signal, headers: { accept: "*/*" } });
    const body = await res.text();
    return { status: res.status, ok: res.ok, body, contentType: res.headers?.get?.("content-type") || "", xRobotsTag: res.headers?.get?.("x-robots-tag") || "" };
  } catch (e) {
    return { status: 0, ok: false, body: "", contentType: "", xRobotsTag: "", error: String(e?.message || e) };
  } finally { clearTimeout(t); }
}

async function runAudit() {
  const base = url.replace(/\/$/, "");
  const [page, robots, sitemap, llms, llmsFull] = await Promise.all([
    get("/", base), get("/robots.txt", base), get("/sitemap.xml", base), get("/llms.txt", base), get("/llms-full.txt", base)
  ]);
  const html = page.body || "";
  const text = stripTags(html);
  const headEnd = html.search(/<\/head>/i);
  const head = headEnd > 0 ? html.slice(0, headEnd) : html;

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || "";
  const metaOf = (name) => {
    const re = new RegExp(`<meta[^>]+(?:name|property)\\s*=\\s*["']${name}["'][^>]*>`, "i");
    const m = head.match(re);
    return m ? (attrsOf(m[0]).content || "") : "";
  };
  const description = metaOf("description");
  const ogTitle = metaOf("og:title"), ogDesc = metaOf("og:description");
  const canonical = (head.match(/<link[^>]+rel\s*=\s*["']canonical["'][^>]*>/i) || [""])[0];
  const canonicalHref = canonical ? attrsOf(canonical).href || "" : "";
  const lang = (html.match(/<html[^>]*\blang\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
  const hreflangs = [...head.matchAll(/<link[^>]+rel\s*=\s*["']alternate["'][^>]*>/gi)]
    .map((m) => attrsOf(m[0])).filter((a) => a.hreflang).map((a) => a.hreflang);
  const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
  const jl = jsonLdFromHtml(html);
  const hasOrg = jl.types.some((t) => /Organization|LocalBusiness|Store|Restaurant|MedicalBusiness|ProfessionalService|Corporation/i.test(t));
  const hasFaq = jl.types.some((t) => /FAQPage/i.test(t));

  const emails = [...new Set((text.match(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g) || []).map((s) => s.replace(/[.,;]$/, "")))];
  const phones = [...new Set((text.match(/(?:\+?\d{1,3}[\s-]?)?0\d{1,2}[\s-]?\d{3,4}[\s-]?\d{4}|tel:[+\d\s-]{6,}/g) || []).map((s) => s.trim()))];

  const groups = parseRobotsGroups(robots.body);
  const robotsHtml = robots.ok && looksLikeHtml(robots.body, robots.contentType);
  const robotsValid = robots.ok && !robotsHtml && /^[a-z-]+\s*:/im.test(robots.body || "");
  const useGroups = robotsValid ? groups : [];
  const allowedCount = robots.ok ? SEARCH_BOTS.filter((b) => crawlerAllowed(useGroups, b).allowed).length : 0;
  const trainingAllowed = TRAINING_BOTS.filter((b) => crawlerAllowed(useGroups, b).allowed).length;

  /* sitemap — robots.txt Sitemap: 선언 우선 · HTML·<loc> 0개는 0점 */
  let smBody = sitemap.body, smCt = sitemap.contentType, smOk = sitemap.ok, smStatus = sitemap.status;
  const decl = robotsValid
    ? (robots.body.match(/^\s*Sitemap\s*:\s*(\S+)/gim) || []).map((s) => s.replace(/^\s*Sitemap\s*:\s*/i, "").trim()).find((u) => {
        try { return new URL(u).hostname === new URL(url).hostname; } catch { return false; }
      })
    : null;
  if (decl) {
    const d = await get(decl, "");
    if (d.ok && !looksLikeHtml(d.body, d.contentType) && /<loc>/i.test(d.body || "")) { smBody = d.body; smCt = d.contentType; smOk = true; smStatus = d.status; }
  }
  const smHtml = smOk && looksLikeHtml(smBody, smCt);
  const urlCount = smHtml ? 0 : (String(smBody).match(/<loc>\s*[^<]+\s*<\/loc>/gi) || []).length;
  const smValid = smOk && !smHtml && /<(urlset|sitemapindex)\b/i.test(smBody) && urlCount >= 1;

  /* llms.txt · llms-full.txt — HTML 404 셸 0점 · 마크다운 구조/크기 검증 · UTF-8 바이트 */
  const llmsHtml = llms.ok && looksLikeHtml(llms.body, llms.contentType);
  const llmsBytes = Buffer.byteLength(llms.body || "", "utf8");
  const llmsSections = (llms.body.match(/^##\s+/gm) || []).length;
  const llmsLinks = (llms.body.match(/\]\((https?:\/\/[^)\s]+)\)/g) || []).length;
  const llmsSummary = /(^|\n)\s*>\s+\S/.test(llms.body);
  const llmsValid = llms.ok && !llmsHtml && llmsBytes >= 50 && /^#\s+\S/m.test(llms.body) && (llmsSummary || llmsSections >= 1 || llmsLinks >= 1);
  const llmsFullHtml = llmsFull.ok && looksLikeHtml(llmsFull.body, llmsFull.contentType);
  const llmsFullBytes = Buffer.byteLength(llmsFull.body || "", "utf8");
  const llmsFullValid = llmsFull.ok && !llmsFullHtml && llmsFullBytes >= 500;

  /* 색인 차단 게이트 — meta robots · googlebot meta · X-Robots-Tag */
  const gate = detectIndexGate({ meta_robots: metaOf("robots"), googlebot: metaOf("googlebot"), x_robots_tag: page.xRobotsTag });
  const gatePenalty = gate.blocked ? INDEX_GATE_PENALTY : 0;

  const rows = [
    ["robots", robotsValid ? "pass" : "fail", robotsValid ? 8 : 0, robotsValid ? "robots.txt 있음" : robotsHtml ? "robots.txt 가 HTML 404 셸(soft-404) — 파일 없음으로 처리" : "robots.txt 없음(HTTP " + (robots.status || "-") + ")"],
    ["sitemap", smValid ? "pass" : "fail", smValid ? 8 : 0, smValid ? `sitemap ${urlCount}개 URL` : smHtml ? "sitemap.xml 이 HTML 404 셸(soft-404) — 0점" : smOk ? "sitemap.xml 에 <loc> 없음 또는 XML 아님 — 0점" : "sitemap.xml 없음"],
    ["llms", llmsValid ? "pass" : "fail", llmsValid ? 12 : 0, llmsValid ? `llms.txt 있음 (${llmsBytes}바이트)` : llmsHtml ? "llms.txt 가 HTML 404 셸(soft-404) — 0점" : "llms.txt 없음"],
    ["llms_full", llmsFullValid ? "pass" : "fail", llmsFullValid ? 4 : 0, llmsFullValid ? `llms-full.txt 있음 (${llmsFullBytes}바이트)` : llmsFullHtml ? "llms-full.txt 가 HTML 404 셸(soft-404) — 0점" : "llms-full.txt 없음"],
    ["ai_crawlers", allowedCount === 4 ? "pass" : allowedCount === 0 ? "fail" : "partial", robots.ok ? Math.round((allowedCount / 4) * 16) : 0, `검색·인용 봇 ${allowedCount}/4 허용 (${SEARCH_BOTS.map((b) => `${b}${crawlerAllowed(useGroups, b).allowed ? "✓" : "✗"}`).join(" ")}) · 학습 봇 참고(감점 없음) ${trainingAllowed}/4`],
    ["jsonld_entity", hasOrg ? "pass" : "fail", hasOrg ? 10 : jl.blocks > 0 ? 4 : 0, hasOrg ? "조직·업체 구조화 있음" : jl.blocks > 0 ? "JSON-LD는 있으나 조직·업체 없음" : "JSON-LD 없음"],
    ["jsonld_faq", hasFaq ? "pass" : "fail", hasFaq ? 6 : 0, hasFaq ? "FAQPage 있음" : "FAQ 구조화 없음"],
    ["og", ogTitle && ogDesc ? "pass" : "fail", ogTitle && ogDesc ? 4 : 0, `og:title ${ogTitle ? "○" : "✗"} · og:description ${ogDesc ? "○" : "✗"}`],
    ["title", title ? "pass" : "fail", title ? 6 : 0, title ? `제목 ${title.length}자` : "제목 없음"],
    ["description", description ? "pass" : "fail", description ? 6 : 0, description ? `설명 ${description.length}자` : "메타 설명 없음"],
    ["h1", h1Count >= 1 ? "pass" : "fail", h1Count >= 1 ? 4 : 0, `H1 ${h1Count}개`],
    ["canonical", canonicalHref ? "pass" : "fail", canonicalHref ? 2 : 0, canonicalHref ? "canonical 있음" : "canonical 없음"],
    ["body", text.length >= 1200 ? "pass" : text.length >= 400 ? "partial" : "fail", text.length >= 1200 ? 6 : text.length >= 400 ? 3 : 0, `본문 ${text.length}자`],
    ["contact", emails.length || phones.length ? "pass" : "fail", emails.length || phones.length ? 4 : 0, emails.length || phones.length ? `연락처 ${emails.length + phones.length}개` : "연락처 없음"],
    ["lang", lang ? "pass" : "fail", lang ? 2 : 0, lang ? `lang="${lang}"` : "html lang 없음"],
    ["hreflang", hreflangs.length ? "pass" : "fail", hreflangs.length ? 2 : 0, hreflangs.length ? `hreflang ${hreflangs.length}개` : "hreflang 없음"]
  ];
  const items = rows.map(([key, status, got, detail]) => ({ key, label: AUDIT_LABELS[key], got, max: AUDIT_ITEMS.find((i) => i.key === key).max, status, detail }));
  const rawValue = items.reduce((a, b) => a + b.got, 0);
  const value = Math.max(0, rawValue - gatePenalty);
  const grade = value >= 90 ? "A" : value >= 80 ? "B" : value >= 65 ? "C" : value >= 45 ? "D" : "E";
  const indexGate = { ...gate, penalty: gatePenalty, status: gate.blocked ? "blocked" : "pass", values: { meta_robots: metaOf("robots") || null, googlebot: metaOf("googlebot") || null, x_robots_tag: page.xRobotsTag || null } };
  return {
    model: "audit", version: "geo-audit/2.0", score: value, max: 100, grade,
    raw_score: rawValue, eligible: !gate.blocked, index_gate: indexGate,
    axes: buildAxes(value, grade, indexGate),
    items,
    facts: {
      title, description_len: description.length, og: [ogTitle ? 1 : 0, ogDesc ? 1 : 0], canonical: canonicalHref,
      lang, hreflang: hreflangs, h1: h1Count, char_count: text.length, emails, phones,
      jsonld: { blocks: jl.blocks, types: [...new Set(jl.types)], has_organization: hasOrg, has_faq: hasFaq },
      files: { page: page.status, robots: robots.status, sitemap: smStatus, llms: llms.status, llms_full: llmsFull.status, sitemap_urls: urlCount, robots_soft404: robotsHtml, sitemap_soft404: smHtml, llms_soft404: llmsHtml, llms_full_soft404: llmsFullHtml, declared_sitemap: decl || null },
      indexing: { meta_robots: metaOf("robots") || null, googlebot: metaOf("googlebot") || null, x_robots_tag: page.xRobotsTag || null, blocked: gate.blocked, directives: gate.directives, sources: gate.sources }
    },
    error: page.ok ? null : `page HTTP ${page.status || "-"}`
  };
}

const result = { url, audited_at: new Date().toISOString(), results: {} };
if (model === "monitor" || model === "both") result.results.monitor = await runMonitor();
if (model === "audit" || model === "both") result.results.audit = await runAudit();

const errs = Object.values(result.results).filter((r) => r && r.error);
const json = JSON.stringify(result, null, 2);
if (outPath) writeFileSync(outPath, json + "\n", "utf8");
if (!quiet) {
  for (const [k, r] of Object.entries(result.results)) {
    if (!r) continue;
    const fails = r.items.filter((i) => i.status !== "pass").map((i) => `${i.key}(${i.got}/${i.max})`).join(", ") || "—";
    console.log(`${k.padEnd(8)} ${String(r.score).padStart(3)}/${r.max} ${r.grade}   미통과: ${fails}`);
  }
  if (!outPath) console.log(json);
} else if (!outPath) {
  console.log(json);
}
process.exit(errs.length === 2 ? 2 : 0);
