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
    items: (r.items || []).map((i) => ({
      key: i.key, label: core.tx("ko", "item." + i.key), got: i.got, max: i.weight, status: i.status, detail: i.detail_ko
    })),
    findings: (r.findings || []).map((f) => ({ id: f.id, severity: f.severity, item: f.item, title: f.title_ko })),
    error: r.error || null
  };
}

/* ── ② 16항목 기술 진단 모델 (홈 진단과 같은 규칙) ───────────────── */
const AI_CRAWLERS = ["GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended"];
const AUDIT_ITEMS = [
  { key: "robots", max: 8 }, { key: "sitemap", max: 8 }, { key: "llms", max: 12 }, { key: "llms_full", max: 4 },
  { key: "ai_crawlers", max: 16 }, { key: "jsonld_entity", max: 10 }, { key: "jsonld_faq", max: 6 },
  { key: "og", max: 4 }, { key: "title", max: 6 }, { key: "description", max: 6 }, { key: "h1", max: 4 },
  { key: "canonical", max: 2 }, { key: "body", max: 6 }, { key: "contact", max: 4 }, { key: "lang", max: 2 },
  { key: "hreflang", max: 2 }
];
const AUDIT_LABELS = {
  robots: "robots.txt", sitemap: "sitemap.xml", llms: "llms.txt", llms_full: "llms-full.txt",
  ai_crawlers: "AI 크롤러 허용", jsonld_entity: "구조화 데이터(조직·업체)", jsonld_faq: "구조화 데이터(FAQ)",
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
    return { status: res.status, ok: res.ok, body };
  } catch (e) {
    return { status: 0, ok: false, body: "", error: String(e?.message || e) };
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
  const allowedCount = robots.ok ? AI_CRAWLERS.filter((b) => crawlerAllowed(groups, b).allowed).length : 0;
  const urlCount = (sitemap.body.match(/<loc>\s*[^<]+\s*<\/loc>/gi) || []).length;
  const llmsOk = llms.ok && llms.body.trim().length > 0;
  const llmsFullOk = llmsFull.ok && llmsFull.body.trim().length > 0;

  const rows = [
    ["robots", robots.ok ? "pass" : "fail", robots.ok ? 8 : 0, robots.ok ? "robots.txt 있음" : "robots.txt 없음(HTTP " + (robots.status || "-") + ")"],
    ["sitemap", sitemap.ok && urlCount > 0 ? "pass" : "fail", sitemap.ok && urlCount > 0 ? 8 : 0, sitemap.ok ? `sitemap ${urlCount}개 URL` : "sitemap.xml 없음"],
    ["llms", llmsOk ? "pass" : "fail", llmsOk ? 12 : 0, llmsOk ? `llms.txt 있음 (${llms.body.length}바이트)` : "llms.txt 없음"],
    ["llms_full", llmsFullOk ? "pass" : "fail", llmsFullOk ? 4 : 0, llmsFullOk ? `llms-full.txt 있음 (${llmsFull.body.length}바이트)` : "llms-full.txt 없음"],
    ["ai_crawlers", allowedCount === 4 ? "pass" : allowedCount === 0 ? "fail" : "partial", Math.round((allowedCount / 4) * 16), `${allowedCount}/4 허용`],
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
  const value = items.reduce((a, b) => a + b.got, 0);
  const grade = value >= 85 ? "A" : value >= 70 ? "B" : value >= 50 ? "C" : value >= 30 ? "D" : "E";
  return {
    model: "audit", version: "geo-audit/1.0", score: value, max: 100, grade, items,
    facts: {
      title, description_len: description.length, og: [ogTitle ? 1 : 0, ogDesc ? 1 : 0], canonical: canonicalHref,
      lang, hreflang: hreflangs, h1: h1Count, char_count: text.length, emails, phones,
      jsonld: { blocks: jl.blocks, types: [...new Set(jl.types)], has_organization: hasOrg, has_faq: hasFaq },
      files: { page: page.status, robots: robots.status, sitemap: sitemap.status, llms: llms.status, llms_full: llmsFull.status, sitemap_urls: urlCount }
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
