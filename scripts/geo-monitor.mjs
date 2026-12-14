#!/usr bin/env node
/* GEO 2차 인용 모니터링 — 10개 AIDODO 패밀리 사이트를 실측해 data/geo-monitor.json 을 다시 씁니다.
 * GitHub Actions(.github/workflows/geo-monitor.yml)가 매일 이 스크립트를 돌리고 결과를 커밋합니다.
 * 사용: node scripts/geo-monitor.mjs [--out data/geo-monitor.json] [--only aidodo,pro] [--quiet]
 */
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const core = require(resolve(here, "../assets/g2/core.js"));

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
}
const outPath = resolve(here, "..", arg("--out", "data/geo-monitor.json"));
const only = arg("--only", "").split(",").map((s) => s.trim()).filter(Boolean);
const quiet = argv.includes("--quiet");

const sites = only.length ? core.SITES.filter((s) => only.includes(s.key)) : core.SITES;

const started = Date.now();
const results = await core.monitorAll(sites, {
  concurrency: 3,
  timeout: 20000,
  fetch: globalThis.fetch,
  onProgress: (done, total, site) => {
    if (!quiet) console.error(`[${done}/${total}] ${site.host} → ${site.score}/100 ${site.grade}`);
  }
});

/* 스냅샷에는 화면에 필요한 값만 남깁니다(HTML 원문 제외). */
const trimmed = results.map((r) => ({
  key: r.key, host: r.host, url: r.url, type: r.type, name: r.name,
  score: r.score, grade: r.grade, citation: r.citation,
  items: (r.items || []).map((i) => ({
    key: i.key, weight: i.weight, got: i.got, status: i.status,
    detail_ko: i.detail_ko, detail_en: i.detail_en, evidence: i.evidence
  })),
  facts: r.facts
    ? {
        reachable: r.facts.reachable, http: r.facts.http, title: r.facts.title,
        description: r.facts.description, canonical: r.facts.canonical, htmlLang: r.facts.htmlLang,
        hreflang: r.facts.hreflang, htmlBytes: r.facts.htmlBytes,
        jsonld: { blocks: (r.facts.jsonld || {}).blocks?.length ?? 0, types: (r.facts.jsonld || {}).types || [], faqQuestions: (r.facts.jsonld || {}).faqQuestions ?? 0 },
        textHas: r.facts.textHas
      }
    : null,
  files: r.files,
  findings: (r.findings || []).map((f) => ({ id: f.id, severity: f.severity, item: f.item, title_ko: f.title_ko, title_en: f.title_en, why_ko: f.why_ko, why_en: f.why_en, patch: f.patch || null })),
  monitored_at: r.monitored_at,
  error: r.error || null
}));

const summary = core.summarize(trimmed);
const snapshot = {
  generated_at: new Date().toISOString(),
  generated_by: core.VERSION,
  source: "scripts/geo-monitor.mjs (GitHub Actions cron · 매일 06:00 KST)",
  model: "12항목 100점 · AI 인용 준비도 6항목",
  elapsed_ms: Date.now() - started,
  summary,
  sites: trimmed
};

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(snapshot, null, 1) + "\n", "utf8");

if (!quiet) {
  console.log(`✅ ${trimmed.length}곳 · 평균 ${summary.avg_score}/100 ${summary.avg_grade} · 통과 ${summary.passed}/${summary.checks} (${summary.pass_rate}%) · AI 인용 준비도 ${summary.citation_avg}%`);
  trimmed.forEach((s) => console.log(`  ${s.host.padEnd(20)} ${String(s.score).padStart(3)} ${s.grade}  인용 ${String(s.citation).padStart(3)}%  제안 ${s.findings.length}건`));
  if (summary.common_fails.length) {
    console.log("  공통 미통과: " + summary.common_fails.slice(0, 5).map((c) => `${c.key}(${c.count})`).join(", "));
  }
  console.log(`→ ${outPath}`);
}
