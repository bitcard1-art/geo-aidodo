#!/usr/bin/env node
/* IndexNow 제출기 — geo.aidodo.kr GitHub Pages 배포 후 변경된 URL 만 제출한다.
 *
 *   node scripts/indexnow-submit.mjs --changed-from <sha> --changed-to <sha>   # push diff 기준(워크플로 기본)
 *   node scripts/indexnow-submit.mjs --all                                     # sitemap.xml 전체(수동 실행)
 *   node scripts/indexnow-submit.mjs --urls https://geo.aidodo.kr/ip/          # 지정 URL
 *   ... --dry-run 을 붙이면 제출 없이 대상만 출력
 *
 * 원칙
 *  - 키 파일은 저장소 루트 `<key>.txt` (내용 = key). 제출 전에 라이브 https://geo.aidodo.kr/<key>.txt 가
 *    200 + 내용 일치인지 확인하고, 아니면 제출하지 않고 실패(exit 1)한다.
 *  - IndexNow 요청 하나에는 같은 host URL 만, 최대 10,000개.
 *  - 404.html · google 소유확인 파일 · 키 파일 · sitemap 등 HTML 이 아닌 파일은 보내지 않는다.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const HOST = "geo.aidodo.kr";
const SITE = `https://${HOST}`;
const KEY = "e1422a6322592ea64b51493ad63b3b82";
const KEY_FILE = resolve(ROOT, `${KEY}.txt`);
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10_000;

const argv = process.argv.slice(2);
const arg = (name, def = "") => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
};
const dryRun = argv.includes("--dry-run");
const all = argv.includes("--all");
const fromSha = arg("--changed-from");
const toSha = arg("--changed-to");
const urlsArg = arg("--urls");

function fail(msg) {
  console.error(`[indexnow] FAIL: ${msg}`);
  process.exit(1);
}

/* ① 저장소 키 파일 검증 — 파일 이름이 key 이고 내용(trim)이 key 와 같아야 한다. */
let localKey = "";
try {
  localKey = readFileSync(KEY_FILE, "utf8").trim();
} catch {
  fail(`키 파일이 없습니다: ${KEY}.txt`);
}
if (localKey !== KEY) fail(`키 파일 내용이 키와 다릅니다: ${JSON.stringify(localKey.slice(0, 40))}`);

/* ② 라이브 키 파일 검증 — https://geo.aidodo.kr/<key>.txt 가 200 + 내용 일치. */
async function checkLiveKey() {
  const url = `${SITE}/${KEY}.txt`;
  const res = await fetch(url, { headers: { "user-agent": "AIDODO-IndexNow/1.0 (+https://aidodo.kr)" } });
  const body = (await res.text()).trim();
  if (res.status !== 200) fail(`라이브 키 파일 ${url} → HTTP ${res.status}`);
  if (body !== KEY) fail(`라이브 키 파일 내용 불일치 ${url} → ${JSON.stringify(body.slice(0, 40))}`);
  console.log(`[indexnow] 키 파일 확인 OK · ${url} (200 · 내용 일치)`);
}

/* ③ 변경 파일 → URL */
function fileToUrl(file) {
  const f = String(file || "").replace(/^\.\//, "");
  if (!/\.html?$/i.test(f)) return null;
  const base = f.split("/").pop().toLowerCase();
  if (base === "404.html" || /^google[a-f0-9]+\.html$/.test(base)) return null;
  if (f.toLowerCase() === "index.html") return `${SITE}/`;
  if (/\/index\.html?$/i.test(f)) return `${SITE}/${f.replace(/\/index\.html?$/i, "")}/`;
  return `${SITE}/${f}`;
}

function changedUrls() {
  let range = null;
  if (fromSha && toSha && /^[0-9a-f]{7,40}$/i.test(fromSha) && !/^0+$/.test(fromSha) && fromSha !== toSha) {
    range = `${fromSha}..${toSha}`;
  } else if (toSha && /^[0-9a-f]{7,40}$/i.test(toSha)) {
    range = `${toSha}~1..${toSha}`;
  }
  if (!range) return [];
  let out = "";
  try {
    out = execFileSync("git", ["diff", "--name-only", "--diff-filter=AM", range], { cwd: ROOT, encoding: "utf8" });
  } catch (err) {
    console.error(`[indexnow] git diff 실패(${range}): ${err.message}`);
    return [];
  }
  const urls = new Set();
  for (const line of out.split(/\r?\n/)) {
    const u = fileToUrl(line.trim());
    if (u) urls.add(u);
  }
  return [...urls];
}

function sitemapUrls() {
  const xml = readFileSync(resolve(ROOT, "sitemap.xml"), "utf8");
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].trim());
  return locs.filter((u) => {
    try {
      return new URL(u).hostname === HOST;
    } catch {
      return false;
    }
  });
}

async function submit(urls) {
  const list = urls.slice(0, MAX_URLS);
  const payload = { host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: list };
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8", "user-agent": "AIDODO-IndexNow/1.0 (+https://aidodo.kr)" },
    body: JSON.stringify(payload),
  });
  const text = (await res.text()).slice(0, 300);
  if (res.status !== 200 && res.status !== 202) fail(`IndexNow 응답 HTTP ${res.status} ${text}`);
  console.log(`[indexnow] 제출 OK · ${list.length} URL → HTTP ${res.status}`);
  for (const u of list.slice(0, 20)) console.log(`  - ${u}`);
  if (list.length > 20) console.log(`  … 외 ${list.length - 20}건`);
  return res.status;
}

async function main() {
  if (argv.includes("--check")) {
    console.log(`[indexnow] 로컬 키 파일 OK · ${KEY}.txt (내용 일치)`);
    await checkLiveKey();
    return;
  }
  let urls;
  if (urlsArg) urls = urlsArg.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  else if (all) urls = sitemapUrls();
  else urls = changedUrls();

  urls = [...new Set(urls)];
  console.log(`[indexnow] 대상 ${urls.length}개 URL (${all ? "sitemap 전체" : urlsArg ? "지정" : "push 변경분"})`);
  if (!urls.length) {
    console.log("[indexnow] 변경된 HTML URL 이 없어 제출하지 않습니다.");
    return;
  }
  if (dryRun) {
    for (const u of urls.slice(0, 30)) console.log(`  - ${u}`);
    return;
  }
  await checkLiveKey();
  await submit(urls);
}

main().catch((err) => fail(err?.message || String(err)));
