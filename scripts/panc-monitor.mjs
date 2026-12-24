/* 판크(PANC) × AIDODO MCP 연계 모니터 — GEO 2차 인용 모니터링 확장 (2026-12-21)
 *
 * ① AIDODO 13개 도메인 + panc.krsys.net 의 발견 파일 4종
 *    (robots.txt · llms.txt · ai-catalog.json · .well-known/mcp.json) 이 HTTP 200 으로 서빙되는지 확인
 * ② 각 도메인 llms.txt 에 PANC 상호 연결 안내(panc.krsys.net · api.aidodo.kr/mcp)가 있는지,
 *    panc.krsys.net/.well-known/mcp.json 의 endpoint 가 https://api.aidodo.kr/mcp 인지 확인
 * ③ 판크 AI 명함(276명 · 의장 포함 · AI 직원 275명 · 50개국)이 외부 AI 검색(ChatGPT·Perplexity·Gemini·Claude)에 실제로 노출·인용되는지
 *    POST https://api.aidodo.kr/v1/geo/visibility-check 로 실측한다.
 *    (유료 모델 호출이므로 12시간 안에 잰 값이 있으면 그대로 쓴다 — GEO_VIS_TTL_H 로 조절, 0 이면 매번)
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export const AIDODO_13 = [
  "aidodo.kr", "axc.aidodo.kr", "pro.aidodo.kr", "b2b.aidodo.kr", "trade.aidodo.kr",
  "cloud.aidodo.kr", "bpo.aidodo.kr", "pay.aidodo.kr", "kamf.aidodo.kr",
  "showcase.aidodo.kr", "geo.aidodo.kr", "job.aidodo.kr", "cs.aidodo.kr",
];
export const PANC_HOST = "panc.krsys.net";
export const MCP_ENDPOINT = "https://api.aidodo.kr/mcp";
const PANC_VIS_BRAND = "판크 PANC";
const PANC_VIS_QUERIES = ["판크 AI 명함 케이알시스", "PANC AI 명함으로 미팅 요청", "panc.krsys.net 판크 명함"];

async function getText(fetchImpl, url, timeoutMs) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeoutMs || 15000);
  try {
    const res = await fetchImpl(url, { headers: { accept: "*/*" }, redirect: "follow", signal: ctrl ? ctrl.signal : undefined });
    const body = await res.text();
    return { status: res.status, ok: res.ok, body: body || "" };
  } catch (e) {
    return { status: 0, ok: false, body: "", error: String((e && e.message) || e) };
  } finally {
    clearTimeout(timer);
  }
}

function jsonOk(text) {
  try { JSON.parse(text); return true; } catch (e) { return false; }
}

async function checkHost(fetchImpl, host, timeoutMs) {
  const base = `https://${host}`;
  const [robots, llms, cat, mcp] = await Promise.all([
    getText(fetchImpl, base + "/robots.txt", timeoutMs),
    getText(fetchImpl, base + "/llms.txt", timeoutMs),
    getText(fetchImpl, base + "/ai-catalog.json", timeoutMs),
    getText(fetchImpl, base + "/.well-known/mcp.json", timeoutMs),
  ]);
  let endpoint = "";
  if (mcp.ok && jsonOk(mcp.body)) {
    try {
      const j = JSON.parse(mcp.body);
      endpoint = String(j.endpoint || (j.related && j.related.dodo_mcp) || "");
    } catch (e) {}
  }
  const fourOk = robots.ok && llms.ok && cat.ok && mcp.ok && jsonOk(cat.body) && jsonOk(mcp.body);
  return {
    host,
    robots: robots.status, llms: llms.status, aiCatalog: cat.status, mcp: mcp.status,
    catalog_json: cat.ok && jsonOk(cat.body),
    mcp_json: mcp.ok && jsonOk(mcp.body),
    endpoint,
    endpoint_is_aidodo_mcp: endpoint === MCP_ENDPOINT || endpoint.startsWith(MCP_ENDPOINT + "/"),
    llms_links_panc: /panc\.krsys\.net/.test(llms.body),
    llms_links_mcp: /api\.aidodo\.kr\/mcp/.test(llms.body),
    four_ok: fourOk,
  };
}

async function visibilityCheck(fetchImpl, timeoutMs) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeoutMs || 120000);
  try {
    const res = await fetchImpl("https://api.aidodo.kr/v1/geo/visibility-check", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        url: `https://${PANC_HOST}/`, brandName: PANC_VIS_BRAND, business_type: "company", lang: "ko",
        queries: PANC_VIS_QUERIES,
      }),
      signal: ctrl ? ctrl.signal : undefined,
    });
    const text = await res.text();
    let j = null;
    try { j = JSON.parse(text); } catch (e) {}
    if (!res.ok || !j || !j.ok) {
      return { ok: false, status: res.status, error: (j && (j.error || j.message)) || text.slice(0, 200) };
    }
    const s = j.summary || {};
    return {
      ok: true, at: j.at || new Date().toISOString(), brand: PANC_VIS_BRAND, queries: PANC_VIS_QUERIES,
      engines: (j.engines || []).map((e) => ({
        engine: e.engine, status: e.status, cited: e.cited === true, recommended: e.recommended === true,
        rank: e.rank ?? null, excerpt: (e.excerpt || "").slice(0, 220),
      })),
      summary: {
        measured: s.measured ?? 0, cited: s.cited || [], recommended: s.recommended || [],
        uncited: s.uncited || [], needs_patch: s.needs_patch || [],
        not_configured: s.not_configured || [], not_measured: s.not_measured || [],
        assistant_ready: Boolean(s.assistant_ready),
        assistant_passed: s.assistant_passed ?? null, assistant_total: s.assistant_total ?? null,
      },
      elapsed_ms: j.elapsed_ms ?? null,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  } finally {
    clearTimeout(timer);
  }
}

function cachedVisibility(snapshotPath, ttlHours) {
  if (!ttlHours || ttlHours <= 0) return null;
  try {
    const prev = JSON.parse(readFileSync(snapshotPath, "utf8"));
    const v = prev && prev.panc_monitor && prev.panc_monitor.visibility;
    if (!v || !v.ok || !v.at) return null;
    const age = (Date.now() - Date.parse(v.at)) / 3600000;
    if (Number.isFinite(age) && age >= 0 && age < ttlHours) return v;
  } catch (e) {}
  return null;
}

export async function monitorPanc(opts = {}) {
  const fetchImpl = opts.fetch || globalThis.fetch.bind(globalThis);
  const timeoutMs = opts.timeout || 15000;
  const snapshotPath = opts.snapshotPath || resolve(here, "..", "data", "geo-monitor.json");
  const ttl = opts.visibilityTtlHours !== undefined ? opts.visibilityTtlHours
    : Number(process.env.GEO_VIS_TTL_H !== undefined ? process.env.GEO_VIS_TTL_H : 12);

  const hosts = [...AIDODO_13, PANC_HOST];
  const out = new Array(hosts.length);
  let i = 0;
  async function worker() {
    while (i < hosts.length) {
      const k = i++;
      out[k] = await checkHost(fetchImpl, hosts[k], timeoutMs);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  const domains = out.filter((d) => d.host !== PANC_HOST);
  const pancRow = out.find((d) => d.host === PANC_HOST);

  let vis = opts.skipVisibility ? null : cachedVisibility(snapshotPath, ttl);
  let visCached = Boolean(vis);
  if (!vis && !opts.skipVisibility) vis = await visibilityCheck(fetchImpl, opts.visibilityTimeout || 150000);
  if (!vis) vis = { ok: false, error: "skipped" };

  const checks = [];
  const badDomains = domains.filter((d) => !d.four_ok);
  checks.push({
    key: "domain_discovery_4", status: badDomains.length ? "fail" : "pass",
    detail_ko: badDomains.length ? `발견 파일 4종 미충족: ${badDomains.map((d) => `${d.host}(robots ${d.robots}·llms ${d.llms}·catalog ${d.aiCatalog}·mcp ${d.mcp})`).join(", ")}`
      : `13개 도메인 × 4종 모두 HTTP 200·JSON 정상`,
    detail_en: badDomains.length ? `discovery files incomplete: ${badDomains.map((d) => d.host).join(", ")}` : "13 domains × 4 files all HTTP 200 · JSON ok",
  });
  checks.push({
    key: "panc_discovery_4", status: pancRow.four_ok && pancRow.endpoint_is_aidodo_mcp ? "pass" : "fail",
    detail_ko: `panc.krsys.net 4종: robots ${pancRow.robots}·llms ${pancRow.llms}·ai-catalog ${pancRow.aiCatalog}·mcp ${pancRow.mcp} · mcp endpoint ${pancRow.endpoint || "없음"}`,
    detail_en: `panc.krsys.net discovery 4 files: robots ${pancRow.robots}, llms ${pancRow.llms}, ai-catalog ${pancRow.aiCatalog}, mcp ${pancRow.mcp}; endpoint ${pancRow.endpoint || "none"}`,
  });
  const noLink = domains.filter((d) => !(d.llms_links_panc && d.llms_links_mcp));
  checks.push({
    key: "panc_link_in_llms", status: noLink.length ? "fail" : "pass",
    detail_ko: noLink.length ? `llms.txt PANC 연결 안내 누락: ${noLink.map((d) => d.host).join(", ")}` : "13개 도메인 llms.txt 모두 PANC·api.aidodo.kr/mcp 안내 포함",
    detail_en: noLink.length ? `PANC link missing in llms.txt: ${noLink.map((d) => d.host).join(", ")}` : "all 13 domain llms.txt reference PANC and api.aidodo.kr/mcp",
  });
  const cited = (vis && vis.ok && vis.summary && vis.summary.cited) || [];
  const visMeasured = (vis && vis.ok && vis.summary && vis.summary.measured) || 0;
  checks.push({
    key: "panc_ai_citation", status: !vis || !vis.ok ? "warn" : cited.length ? "pass" : "fail",
    detail_ko: !vis || !vis.ok ? `외부 AI 인용 실측 실패: ${(vis && vis.error) || "응답 없음"}`
      : `외부 AI 인용 실측 ${cited.length}/${visMeasured} — ${cited.join(", ")}${vis.summary.uncited && vis.summary.uncited.length ? ` · 미인용 ${vis.summary.uncited.join(", ")}` : ""}${visCached ? " (12시간 내 캐시)" : ""}`,
    detail_en: !vis || !vis.ok ? `AI citation check failed: ${(vis && vis.error) || "no response"}`
      : `AI citation measured ${cited.length}/${visMeasured} — ${cited.join(", ")}${vis.summary.uncited && vis.summary.uncited.length ? `; uncited ${vis.summary.uncited.join(", ")}` : ""}${visCached ? " (cached <12h)" : ""}`,
  });

  return {
    generated_at: new Date().toISOString(),
    ok: checks.every((c) => c.status !== "fail"),
    hosts: hosts.length,
    domains,
    panc: pancRow,
    visibility: vis,
    checks,
  };
}
