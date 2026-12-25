#!/usr bin/env node
/* GEO 2차 인용 모니터링 — AIDODO 13개 도메인 + 판크(panc.krsys.net)를 실측해 data/geo-monitor.json 을 다시 씁니다.
 * GitHub Actions(.github/workflows/geo-monitor.yml)가 매일 이 스크립트를 돌리고 결과를 커밋합니다.
 * 사용: node scripts/geo-monitor.mjs [--out data/geo-monitor.json] [--only aidodo,pro] [--quiet]
 * PANC 연계 점검(발견 파일 4종·상호 연결·외부 AI 실제 인용)은 scripts/panc-monitor.mjs 가 맡습니다.
 */
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { monitorPanc } from "./panc-monitor.mjs";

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
  raw_score: r.raw_score, eligible: r.eligible, index_gate: r.index_gate || null, axes: r.axes || null,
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

/* PANC 연계(발견 파일 4종·상호 연결·외부 AI 실제 인용) — 실패해도 본 스냅샷은 막지 않습니다. */
let pancMonitor = null;
try {
  pancMonitor = await monitorPanc({ snapshotPath: outPath, skipVisibility: argv.includes("--no-visibility") });
} catch (e) {
  pancMonitor = { generated_at: new Date().toISOString(), ok: false, error: String((e && e.message) || e), checks: [{ key: "panc_monitor", status: "warn", detail_ko: "PANC 연계 점검 실행 오류: " + String((e && e.message) || e) }] };
}
const snapshot = {
  generated_at: new Date().toISOString(),
  generated_by: core.VERSION,
  source: "scripts/geo-monitor.mjs (GitHub Actions cron · 매일 06:00 KST)",
  model: "12항목 100점 · 기술 항목 득점률 6항목(노출 아님)",
  elapsed_ms: Date.now() - started,
  summary,
  sites: trimmed,
  panc_monitor: pancMonitor
};

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(snapshot, null, 1) + "\n", "utf8");

/* 같은 내용을 사람이 읽는 리포트로도 남깁니다(reports/geo-monitor-latest.md). */
const mdPath = resolve(here, "..", arg("--md", "reports/geo-monitor-latest.md"));
const md = [];
md.push("# AIDODO 패밀리 13개 도메인 + 판크(panc.krsys.net) GEO 정합성 리포트 (2차 인용 모니터링)");
md.push("");
md.push(`- 점검 시각: **${snapshot.generated_at.replace("T", " ").slice(0, 16)} UTC** · 생성: \`${core.VERSION}\` · ${trimmed.length}곳 × 12항목`);
md.push(`- 평균 **${summary.avg_score}/100 ${summary.avg_grade}** · 항목 통과 **${summary.passed}/${summary.checks} (${summary.pass_rate}%)** · 기술 항목 득점률(노출 아님) 평균 **${summary.citation_avg}%** · 개선 제안 **${summary.findings}건**`);
md.push(`- 5축: **A 기술 항목 득점률(노출 아님)** = 위 점수 · **B 크롤링·색인·유입 관측** · **C 실제 AI 노출·인용·SoV** · **D 신뢰·정확도·경쟁사 갭** · **E 실행·전환** (B·C·D·E 실측은 API /v1/geo/audit · 미측정은 0점이 아니라 null)`);
md.push("");
md.push("| 사이트 | 기술 정합성(A) | 등급 | 기술 항목 득점률(노출 아님) | 미통과 항목 | 제안 | 색인 차단 |");
md.push("|---|---|---|---|---|---|---|");
for (const s of trimmed) {
  const fails = s.items.filter((i) => i.status !== "pass").map((i) => `${core.tx("ko", "item." + i.key)}(${i.got}/${i.weight})`);
  md.push(`| \`${s.host}\` | ${s.score} | ${s.grade} | ${s.citation}% | ${fails.join(", ") || "—"} | ${s.findings.length} | ${s.index_gate && s.index_gate.blocked ? s.index_gate.directives.join(", ") : "—"} |`);
}
md.push("");
md.push("## 공통 미통과");
md.push("");
for (const c of summary.common_fails) md.push(`- ${core.tx("ko", "item." + c.key)} — ${c.count}곳`);
md.push("");
md.push("## 개선 제안 (심각도순)");
md.push("");
for (const s of trimmed) {
  if (!s.findings.length) continue;
  md.push(`### ${s.host} · ${s.score}/100 ${s.grade}`);
  for (const f of s.findings) {
    md.push(`- **${f.severity.toUpperCase()}** ${f.title_ko}`);
    if (f.why_ko) md.push(`  - ${f.why_ko}`);
    if (f.patch && f.patch.file) md.push(`  - 적용: \`${f.patch.file}\``);
  }
  md.push("");
}
md.push("## PANC(판크) × AIDODO MCP 연계 점검");
md.push("");
if (pancMonitor) {
  for (const c of pancMonitor.checks || []) md.push(`- **${String(c.status).toUpperCase()}** ${c.key} — ${c.detail_ko}`);
  const v = pancMonitor.visibility;
  if (v && v.ok && v.engines) {
    md.push("");
    md.push("| 엔진 | 상태 | 인용 | 추천 | 발췌 |");
    md.push("|---|---|---|---|---|");
    for (const e of v.engines) md.push(`| ${e.engine} | ${e.status} | ${e.cited ? "○" : "—"} | ${e.recommended ? "○" : "—"} | ${String(e.excerpt || "").replace(/\|/g, " ").slice(0, 120)} |`);
  }
}
md.push("");
md.push("## 점수 규칙 (12항목 100점)");
md.push("");
md.push("| 항목 | 배점 | 기술 항목 득점률 반영 |");
md.push("|---|---|---|");
for (const i of core.ITEMS) md.push(`| ${core.tx("ko", "item." + i.key)} | ${i.w} | ${i.citation ? "○" : "—"} |`);
md.push("");
mkdirSync(dirname(mdPath), { recursive: true });
writeFileSync(mdPath, md.join("\n") + "\n", "utf8");

if (!quiet) {
  console.log(`✅ ${trimmed.length}곳 · 평균 ${summary.avg_score}/100 ${summary.avg_grade} · 통과 ${summary.passed}/${summary.checks} (${summary.pass_rate}%) · 기술 항목 득점률(노출 아님) ${summary.citation_avg}%`);
  trimmed.forEach((s) => console.log(`  ${s.host.padEnd(20)} ${String(s.score).padStart(3)} ${s.grade}  득점률 ${String(s.citation).padStart(3)}%  제안 ${s.findings.length}건${s.index_gate && s.index_gate.blocked ? "  [색인 차단: " + s.index_gate.directives.join(",") + "]" : ""}`));
  if (summary.common_fails.length) {
    console.log("  공통 미통과: " + summary.common_fails.slice(0, 5).map((c) => `${c.key}(${c.count})`).join(", "));
  }
  console.log(`→ ${outPath}`);
  console.log(`→ ${mdPath}`);
  if (pancMonitor) {
    for (const c of pancMonitor.checks || []) console.log(`  [PANC ${String(c.status).toUpperCase()}] ${c.key} — ${c.detail_ko}`);
  }
}
