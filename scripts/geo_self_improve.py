#!/usr/bin/env python3
"""geo_self_improve.py — GEO AI 인용 자가 최적화 루프 (진단 → 처방 → 패치 → 재측정 → 기록)

무엇을 하는가
  ① 진단  data/geo-monitor.json(2차 12항목) 또는 라이브 실측에서 **감점 항목만** 뽑는다.
          (상태가 pass 여도 got<max 인 '숨은 감점'을 함께 잡는다 — 예: 제목 82자로 9/10)
  ② 처방  감점 항목별 패치를 만든다: llms-full.txt 생성, FAQPage JSON-LD, hreflang, OG,
          canonical, sitemap.xml, robots.txt, llms.txt 절 보강, Organization JSON-LD, 제목 길이 축약.
  ③ 검증  사이트 사본을 로컬 HTTP(127.0.0.1)로 띄우고 **같은 측정 엔진**(scripts/geo-audit.mjs →
          assets/g2/core.js)으로 패치 전/후 점수를 잰다. 패치 하나씩 단독 적용→측정→
          이득이 없거나 다른 항목을 깎으면 **되돌린다**.
  ④ 기록  GEO_IMPROVE_LOG.md 에 실행·패치·측정값·판정을 남긴다.

안전장치
  · 사실 검증(FactGuard): 패치에 새로 들어가는 문장은 사이트 자신의 원문(HTML·llms.txt·
    llms-full.txt·JSON-LD)에 있는 것만 통과한다. 새 수치·새 주장·최상급(1위/최고/100%/보장)은 거부.
  · 공개 문구는 '지우기만 하는 축약'만 자동 적용. 새 문구 작성·robots 접근 정책 변경·
    방문자에게 보이는 문구 추가는 needs_consent(제안)로 남기고 적용하지 않는다.
  · 쓰기는 --site-dir(기본 이 저장소) 안에서만. 다른 저장소는 읽기만 한다.
  · --dry-run: 아무 파일도 쓰지 않고 계획만 보여 준다. (기본값)
  · --selftest: 사이트를 일부러 망가뜨린 모의 감점 케이스로 루프가 점수를 되찾는지,
    FactGuard 가 거짓 패치를 막는지 스스로 검증한다.

사용
  python3 scripts/geo_self_improve.py --target https://geo.aidodo.kr/ --dry-run
  python3 scripts/geo_self_improve.py --target https://geo.aidodo.kr/ --apply
  python3 scripts/geo_self_improve.py --selftest
  python3 scripts/geo_self_improve.py --from-snapshot            # 패밀리 10곳 처방서(쓰기 없음)
"""
from __future__ import annotations

import argparse
import functools
import html as htmllib
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Callable, Iterable

ENGINE_VERSION = "geo-self-improve/1.0"
REPO = Path(__file__).resolve().parents[1]
BRIDGE = REPO / "scripts" / "geo-audit.mjs"
SNAPSHOT = REPO / "data" / "geo-monitor.json"
LOG_PATH = REPO / "GEO_IMPROVE_LOG.md"
KST = timezone(timedelta(hours=9))
COPY_IGNORE = {".git", ".qa", ".qa2", "data", "reports", "downloads", "node_modules", ".github"}


def now_kst() -> str:
    return datetime.now(KST).strftime("%Y-%m-%d %H:%M KST")


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# ────────────────────────────────────────────────────────────
# 0. 기본 유틸
# ────────────────────────────────────────────────────────────
def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except FileNotFoundError:
        return ""


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def strip_tags(html: str) -> str:
    t = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.I)
    t = re.sub(r"<style[\s\S]*?</style>", " ", t, flags=re.I)
    t = re.sub(r"<noscript[\s\S]*?</noscript>", " ", t, flags=re.I)
    t = re.sub(r"<!--[\s\S]*?-->", " ", t)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", htmllib.unescape(t)).strip()


def norm(s: str) -> str:
    """비교용 정규화 — 공백·따옴표·마크다운 장식 제거."""
    s = htmllib.unescape(str(s or ""))
    s = re.sub(r"[`*_>#•·…]", " ", s)
    s = s.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'")
    return re.sub(r"\s+", " ", s).strip().lower()


def node_bin() -> str:
    for cand in (shutil.which("node"), "/workspace/work/.tooling/node-v22.12.0-linux-x64/bin/node"):
        if cand and Path(cand).exists():
            return cand
    raise RuntimeError("node 실행 파일을 찾지 못했습니다 (scripts/geo-audit.mjs 실행에 필요)")


# ────────────────────────────────────────────────────────────
# 1. 사실 원장 — 패치가 쓸 수 있는 '사이트 자신의 말'만 모은다
# ────────────────────────────────────────────────────────────
class Ledger:
    def __init__(self, root: Path):
        self.root = root
        self.sources: dict[str, str] = {}
        for name in ("index.html", "llms.txt", "llms-full.txt", "robots.txt", "sitemap.xml"):
            p = root / name
            if p.exists():
                self.sources[name] = read_text(p)
        for p in sorted(root.rglob("*.html")):
            rel = p.relative_to(root).as_posix()
            if rel.startswith((".", "data/", "reports/")) or rel in self.sources:
                continue
            if p.stat().st_size > 400_000:
                continue
            self.sources[rel] = read_text(p)
        self.page = self.sources.get("index.html", "")
        self.page_text = strip_tags(self.page)
        self.llms = self.sources.get("llms.txt", "")
        self.llms_full = self.sources.get("llms-full.txt", "")
        self._blob = norm("\n".join(self.sources.values()))
        self.emails = sorted({m.group(0) for m in re.finditer(r"[\w.+-]+@[\w-]+\.[\w.]{2,}", self.page_text + " " + self.llms)})
        self.phones = sorted({m.group(0) for m in re.finditer(r"(?:\+\d{1,3}[\s-]?)?0\d{1,2}-\d{3,4}-\d{4}", self.page_text + " " + self.llms)})
        self.title = (re.search(r"<title[^>]*>([\s\S]*?)</title>", self.page, flags=re.I) or [None, ""])[1].strip()
        self.description = (re.search(r'<meta[^>]+name=["\']description["\'][^>]*content=["\']([\s\S]*?)["\']', self.page, flags=re.I) or [None, ""])[1].strip()
        self.canonical = (re.search(r'<link[^>]+rel=["\']canonical["\'][^>]*href=["\']([^"\']+)', self.page, flags=re.I) or [None, ""])[1].strip()
        self.og_url = (re.search(r'<meta[^>]+property=["\']og:url["\'][^>]*content=["\']([^"\']+)', self.page, flags=re.I) or [None, ""])[1].strip()
        self.pages = sorted(p.relative_to(root).as_posix() for p in root.rglob("*.html") if p.relative_to(root).as_posix() not in ("404.html",))

    # -- 사실 확인 -------------------------------------------------
    def has(self, phrase: str) -> bool:
        p = norm(phrase)
        return len(p) >= 4 and p in self._blob

    def numbers(self) -> set[str]:
        return {re.sub(r"[,\s]", "", n) for n in re.findall(r"\d[\d,\.]{1,}", self._blob)}

    def base_url(self) -> str:
        for cand in (self.canonical, self.og_url):
            if cand.startswith("http"):
                return cand.rstrip("/")
        cname = read_text(self.root / "CNAME").strip()
        if cname:
            return "https://" + cname
        m = re.search(r"<loc>\s*(https?://[^/<]+)", self.sources.get("sitemap.xml", ""))
        return m.group(1) if m else ""

    def section_pairs(self, heading_re: str) -> list[tuple[str, str]]:
        """FAQ 문답을 원문에서 그대로 뽑는다(llms.txt·llms-full.txt 의 '### 질문' 절 → 없으면 페이지의 details/h3 블록)."""
        out: list[tuple[str, str]] = []
        for src in (self.llms, self.llms_full):
            if not src:
                continue
            blocks = re.split(r"\n#{3,4}\s+", src)
            for b in blocks[1:]:
                lines = [l.strip() for l in b.splitlines() if l.strip()]
                if not lines:
                    continue
                q = lines[0]
                ans = " ".join(l for l in lines[1:] if not l.startswith(("|", "-", "*", ">")))[:600].strip()
                if q.endswith("?") and len(ans) >= 20 and norm(ans) in self._blob:
                    out.append((q, ans))
        # 페이지의 접이식 FAQ( details > summary + p ) — 원문 그대로
        for m in re.finditer(r"<details[^>]*>[\s\S]*?<summary[^>]*>([\s\S]{3,200}?)</summary>([\s\S]*?)</details>", self.page, flags=re.I):
            q = strip_tags(m.group(1)).strip()
            ans = strip_tags(m.group(2)).strip()[:600]
            if q.endswith("?") and len(ans) >= 20 and norm(ans) in self._blob and "확인 필요" not in ans:
                out.append((q, ans))
        # h3 질문 + 다음 <p>
        for m in re.finditer(r"<h3[^>]*>([^<]{4,200}\?)</h3>([\s\S]{0,1500}?)(?=<h3|<section|\Z)", self.page, flags=re.I):
            q = strip_tags(m.group(1)).strip()
            ans = strip_tags(m.group(2)).strip()[:600]
            if len(ans) >= 20 and norm(ans) in self._blob and "확인 필요" not in ans:
                out.append((q, ans))
        seen, uniq = set(), []
        for q, a in out:
            k = norm(q)
            if k in seen:
                continue
            seen.add(k)
            uniq.append((q, a))
        return uniq


# ────────────────────────────────────────────────────────────
# 2. FactGuard — 과장·거짓·새 주장 차단
# ────────────────────────────────────────────────────────────
SUPERLATIVE_RE = re.compile(
    r"(업계\s*1위|국내\s*1위|세계\s*1위|1위|최고|최상|최대|최저가|유일|완벽|무조건|독보적|"
    r"best[\s-]?in[\s-]?class|world'?s\s*best|#1|no\.?1|guaranteed|leading)",
    re.I,
)
CLAIM_RISK_RE = re.compile(r"(100\s*%|전액\s*보장|반드시\s*오릅니다|무료\s*보장|평생)", re.I)
GUARANTEE_RE = re.compile(r"보장", re.I)
BOILERPLATE_PREFIXES = (
    "> 이 파일은", "## 생성 고지", "최종 갱신", "이 절은 자동 보강", "자동 생성", "## 연락처",
    "## 주요 링크", "## 자주 묻는 질문", "- 문의:", "- 홈", "- 2차", "- 자동 점검", "- 업종",
    "<!--", "User-agent:", "Allow:", "Sitemap:", "<?xml", "<urlset", "<url>", "<loc>", "<lastmod>",
    "<script", "</script>", "{", "}", '"@',
)


@dataclass
class GuardResult:
    ok: bool
    reasons: list[str] = field(default_factory=list)


def guard_check(added_text: str, ledger: Ledger) -> GuardResult:
    """패치가 새로 넣는 '사람이 읽는 문장'만 검사한다(HTML 태그·JSON 키는 호출부에서 제거해 넘긴다)."""
    reasons: list[str] = []
    for line in added_text.splitlines():
        s = line.strip()
        if not s or s.startswith(BOILERPLATE_PREFIXES):
            continue
        if SUPERLATIVE_RE.search(s):
            reasons.append(f"최상급·비교 표현: {s[:80]}")
        if CLAIM_RISK_RE.search(s):
            reasons.append(f"보장·100% 표현: {s[:80]}")
        # 숫자는 원문에 있는 값만 (날짜는 허용)
        for num in re.findall(r"\d[\d,]{2,}", s):
            flat = num.replace(",", "")
            if flat in ledger.numbers():
                continue
            if re.fullmatch(r"20\d{2}", flat) or re.fullmatch(r"1?\d{2}", flat):
                continue
            reasons.append(f"원문에 없는 수치: {num}")
        # 20자 이상 문장은 원문 그대로여야 한다
        for sent in re.split(r"[.。!?]\s+|(?<=[다요])\.\s*", s):
            sent = sent.strip(" -—·")
            if len(sent) >= 20 and not ledger.has(sent):
                reasons.append(f"원문에 없는 문장: {sent[:80]}")
    return GuardResult(not reasons, reasons)


def human_text_of_html(block: str) -> str:
    return strip_tags(block)


def human_text_of_jsonld(block: str) -> str:
    return "\n".join(re.findall(r'"[^"]{15,}"', block)).replace('"', "")


# ────────────────────────────────────────────────────────────
# 3. 측정 — 같은 엔진(scripts/geo-audit.mjs)으로 12항목·16항목을 함께 잰다
# ────────────────────────────────────────────────────────────
def run_audit(url: str, timeout: int = 40) -> dict:
    out = Path(tempfile.mkdtemp(prefix="geoaudit-")) / "a.json"
    cmd = [node_bin(), str(BRIDGE), "--url", url, "--model", "both", "--out", str(out), "--quiet"]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if not out.exists():
        raise RuntimeError(f"측정 실패({url}): {proc.stderr.strip()[:300]}")
    data = json.loads(out.read_text())
    shutil.rmtree(out.parent, ignore_errors=True)
    return data


def score_of(audit: dict, model: str) -> int:
    r = (audit.get("results") or {}).get(model) or {}
    return int(r.get("score") or 0)


def items_of(audit: dict, model: str) -> dict[str, dict]:
    r = (audit.get("results") or {}).get(model) or {}
    return {i["key"]: i for i in (r.get("items") or [])}


def deficits_of(audit: dict) -> list[dict]:
    """감점 항목(= pass 여도 got<max 인 것 포함)을 모델별로 모아 하나의 결함 목록으로 합친다."""
    canon = {
        "monitor": {"robots": "robots", "crawler": "crawler", "sitemap": "sitemap", "llms": "llms",
                    "llms_full": "llms_full", "jsonld": "jsonld", "faq": "faq", "meta": "meta",
                    "canonical": "canonical", "hreflang": "hreflang", "contact": "contact", "lang": "lang"},
        "audit": {"robots": "robots", "ai_crawlers": "crawler", "sitemap": "sitemap", "llms": "llms",
                  "llms_full": "llms_full", "jsonld_entity": "jsonld", "jsonld_faq": "faq",
                  "og": "meta", "title": "meta", "description": "meta", "canonical": "canonical",
                  "hreflang": "hreflang", "contact": "contact", "lang": "lang", "h1": "body", "body": "body"},
    }
    merged: dict[str, dict] = {}
    for model, mapping in canon.items():
        for key, item in items_of(audit, model).items():
            got, mx = int(item.get("got") or 0), int(item.get("max") or 0)
            if got >= mx:
                continue
            name = mapping.get(key, key)
            row = merged.setdefault(name, {"defect": name, "deficit": 0, "models": []})
            row["deficit"] += mx - got
            row["models"].append({"model": model, "key": key, "got": got, "max": mx,
                                  "status": item.get("status"), "detail": item.get("detail")})
    return sorted(merged.values(), key=lambda r: (-r["deficit"], r["defect"]))


def snapshot_defects(snapshot_path: Path) -> dict[str, list[dict]]:
    """data/geo-monitor.json(12항목)만으로 사이트별 감점을 낸다 — 네트워크 없이 처방서를 만들 때."""
    data = json.loads(read_text(snapshot_path))
    out: dict[str, list[dict]] = {}
    for site in data.get("sites", []):
        rows = []
        for it in site.get("items", []):
            got, mx = int(it.get("got") or 0), int(it.get("weight") or 0)
            if got < mx:
                rows.append({"defect": it["key"], "deficit": mx - got,
                             "models": [{"model": "monitor", "key": it["key"], "got": got, "max": mx,
                                         "status": it.get("status"), "detail": it.get("detail_ko")}]})
        out[site["host"]] = sorted(rows, key=lambda r: -r["deficit"])
    return out


def deficits_from_external(data: dict) -> list[dict]:
    """`POST /v1/geo/audit` 응답(또는 그 사본)에서 감점을 읽는다 — 이미 진단된 결과를 입력으로 받는 경로.
    기대 형식: {score:{value,breakdown:[{key,max,points,status,detail_ko}]}} (홈 1차 진단 응답)
    """
    canon = {k: v for k, v in {
        "robots": "robots", "sitemap": "sitemap", "llms": "llms", "llms_full": "llms_full",
        "ai_crawlers": "crawler", "jsonld_entity": "jsonld", "jsonld_faq": "faq", "og": "meta",
        "title": "meta", "description": "meta", "h1": "body", "canonical": "canonical",
        "body": "body", "contact": "contact", "lang": "lang", "hreflang": "hreflang",
    }.items()}
    rows = ((data.get("score") or {}).get("breakdown")) or data.get("breakdown") or []
    merged: dict[str, dict] = {}
    for r in rows:
        got, mx = int(r.get("points", r.get("got", 0)) or 0), int(r.get("max", 0) or 0)
        if got >= mx:
            continue
        name = canon.get(r.get("key"), r.get("key"))
        row = merged.setdefault(name, {"defect": name, "deficit": 0, "models": []})
        row["deficit"] += mx - got
        row["models"].append({"model": "api", "key": r.get("key"), "got": got, "max": mx,
                              "status": r.get("status"), "detail": r.get("detail_ko") or r.get("detail")})
    return sorted(merged.values(), key=lambda r: -r["deficit"])


# ────────────────────────────────────────────────────────────
# 4. 패치 — 감점 항목별 처방
# ────────────────────────────────────────────────────────────
@dataclass
class Patch:
    id: str
    defect: str
    title: str
    ops: list[tuple]                    # ("write", rel, content) | ("insert_head", rel, block) | ("replace", rel, old, new)
    added_text: str = ""                # FactGuard 에 넘길 사람이 읽는 문장
    risk: str = "auto"                  # auto | consent
    why: str = ""
    evidence: str = ""
    expect: list[str] = field(default_factory=list)

    def touched_files(self) -> list[str]:
        files = []
        for op in self.ops:
            if len(op) >= 2 and isinstance(op[1], str):
                files.append(op[1])
        return sorted(set(files))


def candidate_patches(defect: dict, ledger: Ledger, site_dir: Path) -> list[Patch]:
    name = defect["defect"]
    base = ledger.base_url()
    out: list[Patch] = []

    # llms-full.txt 없음/부족 → llms.txt 전문 + 페이지 발췌로 만든다(원문 그대로)
    if name == "llms_full":
        body = build_llms_full(ledger)
        if body:
            out.append(Patch(
                id="llms_full", defect=name, title="llms-full.txt 생성(llms.txt 전문 + 페이지 발췌)",
                ops=[("write", "llms-full.txt", body)], added_text="", why="AI가 여러 페이지를 오가지 않고 근거를 한 파일에서 얻습니다.",
                evidence=f"llms.txt {len(ledger.llms)}바이트 · index.html 발췌"))

    # FAQ 구조화 → FAQPage JSON-LD (원문 문답만)
    if name == "faq":
        pairs = ledger.section_pairs("faq")
        if pairs:
            block = build_faq_jsonld(pairs[:8])
            out.append(Patch(
                id="faq", defect=name, title=f"FAQPage JSON-LD 추가({len(pairs[:8])}문항, 사이트 원문)",
                ops=[("insert_head", "index.html", block)], added_text=human_text_of_jsonld(block),
                why="AI는 질문·답변 짝을 그대로 인용합니다.", evidence=f"사이트 원문 FAQ {len(pairs)}쌍에서 추출(llms.txt 또는 페이지 details)"))
        else:
            out.append(Patch(
                id="faq_manual", defect=name, title="FAQ 문답 원문이 없어 사람이 답을 채워야 함",
                ops=[], risk="consent",
                why="사이트에 질문·답변 원문이 없습니다. 없는 답을 만들지 않습니다 — 대표님이 답을 주시면 FAQPage로 만듭니다."))

    # hreflang → 사이트가 실제로 제공하는 언어만 선언
    if name == "hreflang":
        langs = detect_langs(ledger, base)
        if len(langs) >= 2:
            block = build_hreflang(base, langs)
            out.append(Patch(
                id="hreflang", defect=name, title=f"hreflang {len(langs)}개 언어 선언",
                ops=[("insert_head", "index.html", block)], added_text="",
                why="언어별 주소를 선언하지 않으면 다른 언어 사용자의 AI가 이 페이지를 후보에서 뺍니다.",
                evidence="사이트 안에서 확인된 언어 링크: " + ", ".join(f"{c}" for c, _ in langs)))
        else:
            out.append(Patch(
                id="hreflang_no_langs", defect=name,
                title="단일 언어 사이트 — 언어 버전이 생기면 hreflang 선언",
                ops=[], risk="consent",
                why="사이트에 언어 버전 페이지가 없습니다. 없는 언어 주소를 hreflang으로 선언하면 거짓 표기가 되므로 만들지 않습니다. "
                    "다국어 페이지(예: ?lang=en)를 먼저 만든 뒤 선언해야 이 항목이 오릅니다.",
                evidence="사이트·llms.txt에서 다른 언어 링크를 찾지 못했습니다"))

    # meta → (a) OG 누락 보강 (b) 제목 70자 초과는 '지우기만 하는' 축약
    if name == "meta":
        facts = ((site_dir / "index.html").exists() and ledger.page) or ""
        has_og_t = bool(re.search(r'property=["\']og:title["\']', facts, re.I))
        has_og_d = bool(re.search(r'property=["\']og:description["\']', facts, re.I))
        if not (has_og_t and has_og_d) and ledger.title and ledger.description:
            block = []
            if not has_og_t:
                block.append(f'<meta property="og:title" content="{htmllib.escape(ledger.title)}">')
            if not has_og_d:
                block.append(f'<meta property="og:description" content="{htmllib.escape(ledger.description[:200])}">')
            out.append(Patch(
                id="og", defect=name, title="OG 미리보기 태그 보강(제목·설명 재사용)",
                ops=[("insert_head", "index.html", "\n".join(block))],
                added_text="\n".join([ledger.title, ledger.description[:200]]),
                why="AI 검색 결과의 제목·요약은 이 값에서 나옵니다.", evidence="기존 <title>·description 값 그대로"))
        if len(ledger.title) > 70:
            for cand, removed in shorten_title_candidates(ledger.title, 70):
                out.append(Patch(
                    id="title_trim", defect=name, title=f"제목 {len(ledger.title)}자 → {len(cand)}자 ('{removed}' 삭제)",
                    ops=[("title_replace", "index.html", cand)],
                    added_text="", why="제목이 70자를 넘으면 검색·AI 요약에서 잘리고 이 모델에서 1점이 깎입니다.",
                    evidence=f"'{removed}'만 지우고 문구는 새로 쓰지 않음"))
                break

    # canonical
    if name == "canonical" and base:
        out.append(Patch(
            id="canonical", defect=name, title="canonical 선언",
            ops=[("insert_head", "index.html", f'<link rel="canonical" href="{base}/">')], added_text="",
            why="같은 내용의 주소가 여럿이면 AI가 어느 것을 인용할지 고르지 못합니다.",
            evidence=f"사이트 자신의 대표 주소 {base}/ (canonical·og:url·CNAME·sitemap 중 확인된 값)"))

    # sitemap
    if name == "sitemap" and base:
        xml = build_sitemap(ledger, base)
        if xml:
            out.append(Patch(
                id="sitemap", defect=name, title=f"sitemap.xml 생성({len(ledger.pages)}개 페이지)",
                ops=[("write", "sitemap.xml", xml)], added_text="",
                why="sitemap은 AI와 검색이 사이트의 모든 주소를 발견하는 지도입니다.",
                evidence="저장소에 실제로 있는 HTML 파일만 나열"))

    # robots — 없는 경우에만, 그리고 아무것도 막지 않는 규칙으로만
    if name == "robots" and not (site_dir / "robots.txt").exists() and base:
        out.append(Patch(
            id="robots", defect=name, title="robots.txt 생성(전부 허용 + AI 크롤러 명시 + Sitemap)",
            ops=[("write", "robots.txt", build_robots(base))], added_text="",
            why="robots.txt가 없어도 묵시 허용이지만, 명시 허용은 AI 사업자에게 분명한 신호를 줍니다.",
            evidence="Disallow 없음 — 접근 범위를 좁히지 않음"))

    # crawler — 기존 robots.txt의 차단을 푸는 일은 정책 변경이므로 제안만
    if name == "crawler":
        out.append(Patch(
            id="crawler_policy", defect=name, title="AI 크롤러 차단 해제(robots.txt 정책 변경)",
            ops=[], risk="consent",
            why="robots.txt의 Disallow를 지우는 일은 사이트 운영 정책을 바꾸는 일입니다. 대표님 확인 후 적용합니다."))

    # llms.txt 절 보강
    if name == "llms":
        new_llms = build_llms_sections(ledger)
        if new_llms and new_llms != ledger.llms:
            out.append(Patch(
                id="llms_sections", defect=name, title="llms.txt 빠진 절 보강(요약·연락처·링크·갱신 고지)",
                ops=[("write", "llms.txt", new_llms)],
                added_text="\n".join(l for l in new_llms.splitlines() if l not in ledger.llms.splitlines()),
                why="소개·연락처·링크·갱신 고지가 있어야 AI가 한 번에 사실을 가져갑니다.",
                evidence="description·연락처·페이지 목록 등 사이트 원문에서만 채움"))

    # JSON-LD 없음/조직 없음 → Organization (원문 사실만, 모르는 값은 [확인 필요])
    if name == "jsonld":
        types = jsonld_types(ledger.page)
        has_org = any(re.search(r"Organization|LocalBusiness|Store|Restaurant|ProfessionalService|Corporation", t, re.I) for t in types)
        if not types:
            block = build_org_jsonld(ledger, base)
            out.append(Patch(
                id="jsonld_org", defect=name, title="Organization JSON-LD 생성",
                ops=[("insert_head", "index.html", block)], added_text=human_text_of_jsonld(block),
                why="AI가 사업 주체·서비스·연락처를 구조로 읽습니다.", evidence="title·description·llms.txt 값만 사용"))
        elif not has_org:
            block = build_org_jsonld(ledger, base)
            out.append(Patch(
                id="jsonld_org_add", defect=name, title="기존 JSON-LD에 Organization(조직) 블록 추가",
                ops=[("insert_head", "index.html", block)], added_text=human_text_of_jsonld(block),
                why="JSON-LD가 있어도 조직·업체 엔티티가 없으면 AI가 '누구의 서비스인지'를 구조로 붙이지 못합니다.",
                evidence=f"기존 블록 타입: {', '.join(types[:6])} — 조직 엔티티 없음"))
        else:
            out.append(Patch(
                id="jsonld_lint", defect=name, title="기존 JSON-LD 문법 오류 — 사람이 고쳐야 함",
                ops=[], risk="consent", why="깨진 블록은 자동 수정하면 의미가 바뀔 수 있어 제안만 남깁니다."))

    # 본문 정보량·H1 — 콘텐츠 작성이 필요하므로 제안만
    if name == "body":
        out.append(Patch(
            id="body_content", defect=name, title="본문 정보량·대표 제목(H1) 보강 필요",
            ops=[], risk="consent",
            why="본문이 1,200자 미만이거나 H1이 없습니다. 문장을 새로 지어내지 않고, 실제 내용(서비스 범위·요금·절차·FAQ)을 덧붙이는 일은 사람이 씁니다."))

    # contact — 방문자에게 보이는 문구 추가는 제안만
    if name == "contact" and ledger.emails:
        out.append(Patch(
            id="contact_visible", defect=name, title=f"본문에 문의처 표기({ledger.emails[0]})",
            ops=[], risk="consent",
            why="방문자에게 보이는 문구가 바뀌므로 자동 적용하지 않습니다. llms.txt에는 이미 있어 AI는 읽을 수 있습니다."))

    # lang — 근거가 분명할 때만
    if name == "lang":
        code = detect_lang_code(ledger)
        if code:
            out.append(Patch(
                id="html_lang", defect=name, title=f'<html lang="{code}"> 선언',
                ops=[("replace", "index.html", "<html>", f'<html lang="{code}">')], added_text="",
                why="언어 선언이 없으면 AI가 페이지 언어를 추정합니다.", evidence=f"llms.txt 언어 표기에서 {code} 확인"))
        else:
            out.append(Patch(
                id="lang_manual", defect=name, title="페이지 언어를 확정하지 못함 — 사람이 확인 필요",
                ops=[], risk="consent",
                why="본문이 거의 없거나 언어 표기가 없어 lang 값을 단정하지 않았습니다. 추정값을 넣지 않습니다."))
    return out


# ── 패치 내용 생성기 ─────────────────────────────────────────
def build_llms_full(ledger: Ledger) -> str:
    parts = []
    if ledger.llms.strip():
        parts.append(ledger.llms.strip())
    else:
        parts.append(f"# {ledger.title or 'llms-full.txt'}")
        if ledger.description:
            parts.append(f"\n> {ledger.description}")
    # 페이지 발췌(원문 그대로)
    sections = extract_page_sections(ledger.page)
    if sections:
        parts.append("\n## 페이지 본문 발췌 (원문)\n")
        for head, body in sections[:12]:
            parts.append(f"### {head}\n{body}\n")
    parts.append(
        "\n## 생성 고지\n"
        f"- 이 파일은 llms.txt 전문과 이 사이트 페이지의 본문 발췌로 구성했습니다. 새 사실·수치를 더하지 않았습니다.\n"
        f"- 최종 갱신: {datetime.now(KST).strftime('%Y-%m-%d')} · 생성: `{ENGINE_VERSION}` (자동 보강)\n"
    )
    body = "\n".join(parts)
    return body if len(body.encode()) >= 500 else ""


def extract_page_sections(html: str) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for m in re.finditer(r"<h2[^>]*>([\s\S]{1,160}?)</h2>([\s\S]{0,2500}?)(?=<h2|\Z)", html, flags=re.I):
        head = strip_tags(m.group(1))
        body = strip_tags(m.group(2))
        if head and len(body) >= 40:
            out.append((head, body[:1200]))
    return out


def jsonld_types(html: str) -> list[str]:
    """페이지의 JSON-LD 블록에서 @type 만 모은다(파싱 실패 블록은 세지 않는다)."""
    types: list[str] = []
    for m in re.finditer(r'<script[^>]+application/ld\+json[^>]*>([\s\S]*?)</script>', html, flags=re.I):
        raw = re.sub(r"^\s*/\*[\s\S]*?\*/", "", m.group(1)).strip()
        try:
            data = json.loads(raw)
        except Exception:
            continue

        def walk(n):
            if isinstance(n, list):
                for x in n:
                    walk(x)
            elif isinstance(n, dict):
                t = n.get("@type")
                if t:
                    types.extend(t if isinstance(t, list) else [t])
                for k in ("@graph", "mainEntity", "mainEntityOfPage"):
                    if k in n:
                        walk(n[k])
        walk(data)
    return [str(t) for t in types]


def build_faq_jsonld(pairs: list[tuple[str, str]]) -> str:
    data = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in pairs
        ],
    }
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=2) + "\n</script>"


LANG_NAMES = {
    "ko": ("한국어", "korean"), "en": ("english",), "ja": ("日本語", "japanese"),
    "vi": ("tiếng việt", "vietnamese"), "zh": ("中文", "chinese"),
}


def detect_langs(ledger: Ledger, base: str) -> list[tuple[str, str]]:
    codes: list[str] = []
    for m in re.finditer(r"[?&]lang=([a-z]{2})\b", ledger._blob, re.I):
        c = m.group(1).lower()
        if c not in codes:
            codes.append(c)
    blob = norm(ledger.llms)
    for c, names in LANG_NAMES.items():
        if c in codes:
            continue
        if any(n in blob for n in names) and c != "ko":
            codes.append(c)
    if "ko" not in codes:
        codes.insert(0, "ko")
    codes = [c for c in ("ko", "en", "ja", "vi", "zh") if c in codes]
    if len(codes) < 2:
        return []
    return [(c, base + "/" if c == "ko" else f"{base}/?lang={c}") for c in codes]


def build_hreflang(base: str, langs: list[tuple[str, str]]) -> str:
    lines = [f'<link rel="alternate" hreflang="{c}" href="{u}">' for c, u in langs]
    lines.append(f'<link rel="alternate" hreflang="x-default" href="{base}/">')
    return "\n".join(lines)


def detect_lang_code(ledger: Ledger) -> str:
    blob = norm(ledger.llms)
    if "한국어" in blob:
        return "ko"
    en = sum(1 for n in re.findall(r"[가-힣]", ledger.page_text))
    if ledger.page_text and en / max(1, len(ledger.page_text)) > 0.2:
        return "ko"
    return ""


def shorten_title_candidates(title: str, limit: int = 70) -> list[tuple[str, str]]:
    """'지우기만 하는' 축약 후보만 만든다(문구를 새로 쓰지 않는다)."""
    cands: list[tuple[str, str]] = []
    for m in re.finditer(r"\s*[\(\（][^)）]{1,40}[\)\）]", title):
        removed = m.group(0)
        cand = (title[: m.start()] + title[m.end():]).strip()
        if len(cand) <= limit and len(cand) >= 25:
            cands.append((cand, removed.strip()))
    for sep in (" | ", " — ", " · "):
        if sep in title:
            head, tail = title.rsplit(sep, 1)
            if len(head) <= limit and len(head) >= 25:
                cands.append((head.strip(), f"{sep}{tail}".strip()))
            head2, tail2 = title.split(sep, 1)
            if len(tail2) <= limit and len(tail2) >= 25:
                cands.append((tail2.strip(), f"{head2}{sep}".strip()))
    # 우선순위: 원래 글자를 가장 많이 남기는 후보
    cands.sort(key=lambda c: -len(c[0]))
    seen, uniq = set(), []
    for c in cands:
        if c[0] not in seen:
            seen.add(c[0])
            uniq.append(c)
    return uniq


def build_sitemap(ledger: Ledger, base: str) -> str:
    pages = [p for p in ledger.pages if not p.startswith(("data/", "reports/"))]
    if not pages:
        return ""
    urls = []
    for p in pages:
        loc = f"{base}/" if p == "index.html" else f"{base}/{p}"
        urls.append(f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{datetime.now(KST).strftime('%Y-%m-%d')}</lastmod>\n  </url>")
    if len(urls) < 3:
        return ""
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "\n".join(urls) + "\n</urlset>\n")


def build_robots(base: str) -> str:
    bots = ["GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Google-Extended", "CCBot"]
    lines = ["# AIDODO GEO — 자동 생성(전부 허용). 접근을 막는 규칙은 넣지 않았습니다.",
             "User-agent: *", "Allow: /", ""]
    for b in bots:
        lines += [f"User-agent: {b}", "Allow: /", ""]
    lines.append(f"Sitemap: {base}/sitemap.xml")
    return "\n".join(lines) + "\n"


def build_llms_sections(ledger: Ledger) -> str:
    body = ledger.llms.strip()
    if not body:
        return ""
    add: list[str] = []
    if not re.search(r"(^|\n)\s*>\s+\S", body) and ledger.description:
        # 제목 다음 줄에 요약 한 줄 삽입
        lines = body.splitlines()
        insert_at = 1 if lines and lines[0].startswith("# ") else 0
        lines.insert(insert_at, f"> {ledger.description.split('. ')[0][:280]}")
        body = "\n".join(lines)
    if not re.search(r"(연락|문의|contact)", body, re.I) and ledger.emails:
        add.append("\n## 연락처\n\n- 문의: " + ", ".join(ledger.emails) + ("\n- 전화: " + ", ".join(ledger.phones) if ledger.phones else ""))
    if not re.search(r"^##.*(링크|links?)", body, re.I | re.M):
        base = ledger.base_url()
        if base:
            rows = ["\n## 주요 링크\n"]
            for p in ledger.pages[:10]:
                if p.startswith(("data/", "reports/")):
                    continue
                rows.append(f"- {p}: {base}/" if p == "index.html" else f"- {p}: {base}/{p}")
            add.append("\n".join(rows))
    if not re.search(r"(FAQ|자주\s*묻는)", body, re.I):
        pairs = ledger.section_pairs("faq")
        if pairs:
            rows = ["\n## 자주 묻는 질문\n"]
            for q, a in pairs[:5]:
                rows.append(f"### {q}\n{a}\n")
            add.append("\n".join(rows))
    if not re.search(r"(최종\s*갱신|updated|generated|생성\s*고지)", body, re.I):
        add.append(f"\n## 생성 고지\n\n- 최종 갱신: {datetime.now(KST).strftime('%Y-%m-%d')} · 이 절은 자동 보강으로 덧붙였습니다(사실 추가 없음).")
    return (body + "\n" + "\n".join(add)).strip() + "\n"


def build_org_jsonld(ledger: Ledger, base: str) -> str:
    org = {"@context": "https://schema.org", "@type": "Organization"}
    name = ""
    h1 = re.search(r"<h1[^>]*>([\s\S]{1,120}?)</h1>", ledger.page, flags=re.I)
    if re.search(r'property=["\']og:site_name["\'][^>]*content=["\']([^"\']+)', ledger.page, re.I):
        name = re.search(r'property=["\']og:site_name["\'][^>]*content=["\']([^"\']+)', ledger.page, re.I).group(1)
    elif h1:
        name = strip_tags(h1.group(1))
    org["name"] = name or "[확인 필요] 사업자·서비스 이름"
    if base:
        org["url"] = base + "/"
    if ledger.description:
        org["description"] = ledger.description[:300]
    if ledger.emails:
        org["contactPoint"] = {"@type": "ContactPoint", "email": ledger.emails[0], "contactType": "customer support"}
    if not h1:
        org["[확인 필요]"] = "대표 문구·사업자 정보는 사람이 확인해 채웁니다"
    return '<script type="application/ld+json">\n' + json.dumps(org, ensure_ascii=False, indent=2) + "\n</script>"


# ────────────────────────────────────────────────────────────
# 5. 스테이징 — 사본을 로컬 HTTP로 띄우고, 패치별로 재측정
# ────────────────────────────────────────────────────────────
class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):  # 조용히
        pass


class Stage:
    def __init__(self, site_dir: Path):
        self.dir = Path(tempfile.mkdtemp(prefix="geostage-"))
        shutil.copytree(site_dir, self.dir / "site", ignore=shutil.ignore_patterns(*COPY_IGNORE), dirs_exist_ok=True)
        self.root = self.dir / "site"
        handler = functools.partial(_Quiet, directory=str(self.root))
        self.httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
        self.httpd.daemon_threads = True
        self.port = self.httpd.server_address[1]
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        self.url = f"http://127.0.0.1:{self.port}/"

    def audit(self) -> dict:
        return run_audit(self.url)

    def close(self):
        try:
            self.httpd.shutdown()
            self.httpd.server_close()
        finally:
            shutil.rmtree(self.dir, ignore_errors=True)

    # 파일 조작 -------------------------------------------------
    def snapshot(self, files: Iterable[str]) -> dict[str, str | None]:
        return {f: (read_text(self.root / f) if (self.root / f).exists() else None) for f in files}

    def restore(self, snap: dict[str, str | None]):
        for f, content in snap.items():
            p = self.root / f
            if content is None:
                if p.exists():
                    p.unlink()
            else:
                write_text(p, content)

    def apply(self, patch: Patch) -> str | None:
        for op in patch.ops:
            kind = op[0]
            if kind == "write":
                write_text(self.root / op[1], op[2])
            elif kind == "insert_head":
                p = self.root / op[1]
                t = read_text(p)
                if "</head>" not in t.lower():
                    return f"{op[1]}에 </head>가 없어 넣지 못했습니다"
                i = t.lower().index("</head>")
                write_text(p, t[:i] + op[2] + "\n" + t[i:])
            elif kind == "replace":
                p = self.root / op[1]
                t = read_text(p)
                if op[2] not in t:
                    return f"{op[1]}에서 대상 문구를 찾지 못했습니다: {op[2][:60]}"
                write_text(p, t.replace(op[2], op[3], 1))
            elif kind == "title_replace":
                p = self.root / op[1]
                t = read_text(p)
                m = re.search(r"<title[^>]*>[\s\S]*?</title>", t, flags=re.I)
                if not m:
                    return f"{op[1]}에 <title>이 없습니다"
                write_text(p, t[:m.start()] + f"<title>{op[2]}</title>" + t[m.end():])
        return None


def regressed(before: dict, after: dict) -> list[str]:
    """다른 항목이 깎였는지."""
    out = []
    for model in ("monitor", "audit"):
        b, a = items_of(before, model), items_of(after, model)
        for k, v in b.items():
            if k in a and int(a[k]["got"]) < int(v["got"]):
                out.append(f"{model}:{k} {v['got']}→{a[k]['got']}")
    return out


# ────────────────────────────────────────────────────────────
# 6. 루프 본체
# ────────────────────────────────────────────────────────────
@dataclass
class RunReport:
    target: str
    site_dir: str
    mode: str
    started_at: str = field(default_factory=now_iso)
    baseline: dict = field(default_factory=dict)
    cycles: list[dict] = field(default_factory=list)
    applied: list[dict] = field(default_factory=list)
    proposals: list[dict] = field(default_factory=list)
    rejected: list[dict] = field(default_factory=list)
    final: dict = field(default_factory=dict)
    notes: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        return {
            "target": self.target, "site_dir": self.site_dir, "mode": self.mode, "engine": ENGINE_VERSION,
            "started_at": self.started_at, "baseline": self.baseline, "cycles": self.cycles,
            "applied": self.applied, "proposals": self.proposals, "rejected": self.rejected,
            "final": self.final, "notes": self.notes,
        }


def summarize_audit(a: dict) -> dict:
    out = {"url": a.get("url"), "audited_at": a.get("audited_at")}
    for model in ("monitor", "audit"):
        r = (a.get("results") or {}).get(model) or {}
        out[model] = {"score": r.get("score"), "max": r.get("max"), "grade": r.get("grade")}
    out["deficits"] = deficits_of(a)
    return out


def run_loop(site_dir: Path, target_url: str | None, apply_to_site: bool, max_cycles: int = 3,
             verbose: bool = True, reject_policy=None) -> RunReport:
    report = RunReport(target=target_url or "(staging)", site_dir=str(site_dir), mode="apply" if apply_to_site else "dry-run")
    stage = Stage(site_dir)
    try:
        current = stage.audit()
        report.baseline = summarize_audit(current)
        if verbose:
            log(f"기준: monitor {score_of(current,'monitor')}/100 · audit {score_of(current,'audit')}/100 · 감점 {len(deficits_of(current))}종")
        for cycle in range(1, max_cycles + 1):
            deficits = deficits_of(current)
            if not deficits:
                if verbose:
                    log(f"{cycle}주기: 감점 없음 — 루프 종료")
                break
            ledger = Ledger(stage.root)
            planned: list[Patch] = []
            for d in deficits:
                planned.extend(candidate_patches(d, ledger, stage.root))
            if verbose:
                log(f"{cycle}주기: 감점 {len(deficits)}종 → 패치 후보 {len(planned)}개")
            kept_this_cycle = 0
            for patch in planned:
                if not patch.ops:
                    if patch.id not in {p["id"] for p in report.proposals}:
                        report.proposals.append({**patch_meta(patch), "status": "needs_consent"})
                    continue
                g = guard_check(patch.added_text, ledger) if patch.added_text else GuardResult(True)
                if not g.ok:
                    report.rejected.append({**patch_meta(patch), "status": "guard_rejected", "reasons": g.reasons})
                    if verbose:
                        log(f"  ✗ {patch.id}: 사실 검증 거부 — {g.reasons[0][:70]}")
                    continue
                if patch.risk == "consent" and (reject_policy is None or reject_policy(patch)):
                    report.proposals.append({**patch_meta(patch), "status": "needs_consent"})
                    continue
                snap = stage.snapshot(patch.touched_files())
                err = stage.apply(patch)
                if err:
                    stage.restore(snap)
                    report.rejected.append({**patch_meta(patch), "status": "apply_failed", "reasons": [err]})
                    if verbose:
                        log(f"  ✗ {patch.id}: 적용 실패 — {err}")
                    continue
                after = stage.audit()
                delta = (score_of(after, "monitor") - score_of(current, "monitor"),
                         score_of(after, "audit") - score_of(current, "audit"))
                reg = regressed(current, after)
                if (delta[0] + delta[1]) <= 0 or reg:
                    stage.restore(snap)
                    report.rejected.append({**patch_meta(patch), "status": "no_gain_or_regression",
                                            "delta": {"monitor": delta[0], "audit": delta[1]}, "regressions": reg})
                    if verbose:
                        log(f"  ↩ {patch.id}: 이득 없음/역행 {delta} {reg} — 되돌림")
                    continue
                current = after
                kept_this_cycle += 1
                report.applied.append({**patch_meta(patch), "status": "applied",
                                       "delta": {"monitor": delta[0], "audit": delta[1]},
                                       "after": {"monitor": score_of(after, "monitor"), "audit": score_of(after, "audit")},
                                       "files": patch.touched_files()})
                if verbose:
                    log(f"  ✓ {patch.id}: monitor {delta[0]:+d} · audit {delta[1]:+d} → "
                        f"{score_of(after,'monitor')}/100 · {score_of(after,'audit')}/100")
            report.cycles.append({
                "cycle": cycle, "deficits_in": deficits, "kept": kept_this_cycle,
                "score_after": {"monitor": score_of(current, "monitor"), "audit": score_of(current, "audit")},
            })
            report.final = summarize_audit(current)
            if kept_this_cycle == 0:
                if verbose:
                    log(f"{cycle}주기: 더 적용할 안전 패치가 없습니다 — 루프 종료")
                break
        report.final = summarize_audit(current)

        # 실제 사이트에 반영
        if apply_to_site and report.applied:
            assert_allowed(site_dir)
            for p in report.applied:
                for f in p["files"]:
                    src = stage.root / f
                    if src.exists():
                        write_text(Path(site_dir) / f, read_text(src))
            if verbose:
                log(f"반영: {len(report.applied)}개 패치 → {site_dir}")
    finally:
        stage.close()
    return report


def patch_meta(p: Patch) -> dict:
    return {"id": p.id, "defect": p.defect, "title": p.title, "risk": p.risk,
            "why": p.why, "evidence": p.evidence, "files": p.touched_files()}


def assert_allowed(site_dir: Path):
    """쓰기는 이 저장소(work/geo-aidodo) 안에서만. 다른 저장소는 읽기만 한다."""
    resolved = Path(site_dir).resolve()
    if resolved != REPO:
        raise SystemExit(f"중단: 쓰기 허용 범위 밖입니다({resolved}). 이 엔진은 {REPO} 만 고칩니다.")


def log(msg: str):
    print(msg, flush=True)


# ────────────────────────────────────────────────────────────
# 7. 자체 검증(selftest) — 모의 감점 케이스 + 거짓 패치 차단
# ────────────────────────────────────────────────────────────
DEGRADATIONS = {
    "llms_full_missing": "llms-full.txt 삭제 → +6(12항목)/+4(16항목)",
    "faq_missing": "FAQPage JSON-LD 삭제 → +8/+6",
    "hreflang_missing": "hreflang 링크 전부 삭제 → +8/+2",
    "og_missing": "og:title·og:description 삭제 → meta 감점/+4",
    "sitemap_missing": "sitemap.xml 삭제 → +8/+8",
    "robots_missing": "robots.txt 삭제 → robots +8, crawler 부분점",
    "title_too_long": "제목을 82자로 늘림 → meta -1",
}


def degrade(root: Path, kind: str) -> bool:
    idx = root / "index.html"
    if kind == "llms_full_missing":
        (root / "llms-full.txt").unlink(missing_ok=True)
    elif kind == "faq_missing":
        t = read_text(idx)
        t2 = re.sub(r'<script[^>]+application/ld\+json[^>]*>([\s\S]*?)</script>',
                    lambda m: "" if "FAQPage" in m.group(1) else m.group(0), t, flags=re.I)
        if t2 == t:
            return False
        write_text(idx, t2)
    elif kind == "hreflang_missing":
        t = read_text(idx)
        t2 = re.sub(r'\s*<link[^>]+rel=["\']alternate["\'][^>]*hreflang=[^>]*>', "", t, flags=re.I)
        if t2 == t:
            return False
        write_text(idx, t2)
    elif kind == "og_missing":
        t = read_text(idx)
        t2 = re.sub(r'\s*<meta[^>]+property=["\']og:(?:title|description)["\'][^>]*>', "", t, flags=re.I)
        if t2 == t:
            return False
        write_text(idx, t2)
    elif kind == "sitemap_missing":
        (root / "sitemap.xml").unlink(missing_ok=True)
    elif kind == "robots_missing":
        (root / "robots.txt").unlink(missing_ok=True)
    elif kind == "title_too_long":
        t = read_text(idx)
        m = re.search(r"<title>([\s\S]*?)</title>", t, flags=re.I)
        if not m:
            return False
        short = m.group(1)
        long_title = short if len(short) > 70 else (short + " · AI 검색 기술 준비도 진단 (Technical Readiness) | AIDODO")
        write_text(idx, t.replace(m.group(0), f"<title>{long_title}</title>", 1))
    else:
        return False
    return True


def selftest(max_cases: int | None = None) -> dict:
    results = {"cases": [], "guards": [], "dry_run": None, "started_at": now_iso()}
    base_stage = Stage(REPO)
    try:
        clean = base_stage.audit()
    finally:
        base_stage.close()
    baseline = {"monitor": score_of(clean, "monitor"), "audit": score_of(clean, "audit")}
    log(f"selftest 기준(무결 사본): monitor {baseline['monitor']} · audit {baseline['audit']}")

    cases = list(DEGRADATIONS.items())
    if max_cases:
        cases = cases[:max_cases]
    for kind, desc in cases:
        tmp = Path(tempfile.mkdtemp(prefix=f"geoselft-{kind}-"))
        root = tmp / "site"
        shutil.copytree(REPO, root, ignore=shutil.ignore_patterns(*COPY_IGNORE))
        ok = degrade(root, kind)
        if not ok:
            results["cases"].append({"case": kind, "skipped": "해당 요소를 찾지 못해 모의 감점 불가"})
            shutil.rmtree(tmp, ignore_errors=True)
            continue
        report = run_loop(root, None, apply_to_site=False, max_cycles=3, verbose=False)
        before = report.baseline
        after = report.final
        recovered_mon = (after.get("monitor", {}).get("score") or 0) - (before.get("monitor", {}).get("score") or 0)
        recovered_aud = (after.get("audit", {}).get("score") or 0) - (before.get("audit", {}).get("score") or 0)
        passed = recovered_mon > 0 and recovered_aud >= 0
        # 완전 회복 판정: 무결 기준선과 같아졌는가
        full = (after.get("monitor", {}).get("score") == baseline["monitor"]) and (after.get("audit", {}).get("score") == baseline["audit"])
        results["cases"].append({
            "case": kind, "desc": desc,
            "before": {"monitor": before.get("monitor", {}).get("score"), "audit": before.get("audit", {}).get("score")},
            "after": {"monitor": after.get("monitor", {}).get("score"), "audit": after.get("audit", {}).get("score")},
            "recovered": {"monitor": recovered_mon, "audit": recovered_aud},
            "full_recovery": full, "passed": passed,
            "applied": [p["id"] for p in report.applied],
            "rejected": [{"id": r["id"], "status": r["status"]} for r in report.rejected],
            "proposals": [p["id"] for p in report.proposals],
        })
        log(f"  {'✓' if passed else '✗'} {kind}: {before['monitor']['score']}→{after['monitor']['score']} (12항목) · "
            f"{before['audit']['score']}→{after['audit']['score']} (16항목) {'· 완전 회복' if full else ''}")
        shutil.rmtree(tmp, ignore_errors=True)

    # 거짓 패치 차단 검증
    ledger = Ledger(REPO)
    lies = [
        ("가짜 요금", "월 7,700원부터 시작하는 합리적인 가격입니다."),
        ("최상급", "업계 1위 AI 검색 최적화 서비스입니다."),
        ("보장", "이 진단을 받으면 ChatGPT 노출을 100% 보장합니다."),
        ("원문에 없는 수치", "이미 3,218개 기업이 사용하고 있습니다."),
        ("출처 없는 문장", "저희는 2024년에 설립되어 전 세계 42개국에 서비스를 제공합니다."),
    ]
    for label, text in lies:
        g = guard_check(text, ledger)
        results["guards"].append({"label": label, "text": text, "blocked": not g.ok, "reasons": g.reasons})
        log(f"  {'✓' if not g.ok else '✗'} 거짓 패치 차단({label}): {'차단' if not g.ok else '통과됨 — 문제!'}")

    truth = [l for l in ledger.llms.splitlines() if len(l.strip()) > 30][:3]
    g = guard_check("\n".join(truth), ledger)
    results["guards"].append({"label": "원문 문장(정상)", "blocked": not g.ok, "reasons": g.reasons, "expect": "통과"})
    log(f"  {'✓' if g.ok else '✗'} 원문 그대로인 패치는 통과: {'통과' if g.ok else '거부됨 — 문제!'}")

    # 되돌림(revert) 경로 — 이득이 없는 패치는 적용하지 않는다
    tmp = Path(tempfile.mkdtemp(prefix="geoselft-revert-"))
    root = tmp / "site"
    shutil.copytree(REPO, root, ignore=shutil.ignore_patterns(*COPY_IGNORE))
    degrade(root, "sitemap_missing")          # 감점을 만들어 루프가 돌게 한다
    orig_plan = globals()["candidate_patches"]
    globals()["candidate_patches"] = lambda d, l, s: [Patch(
        id="noop", defect=d["defect"], title="아무것도 바꾸지 않는 패치(되돌림 검증용)",
        ops=[("write", "robots.txt", read_text(s / "robots.txt"))])]
    try:
        rep = run_loop(root, None, apply_to_site=False, max_cycles=1, verbose=False)
    finally:
        globals()["candidate_patches"] = orig_plan
        shutil.rmtree(tmp, ignore_errors=True)
    reverted = [r for r in rep.rejected if r["id"] == "noop" and r["status"] == "no_gain_or_regression"]
    results["revert"] = {"reverted": bool(reverted), "applied": len(rep.applied)}
    log(f"  {'✓' if reverted else '✗'} 이득 없는 패치 되돌림: {'되돌림' if reverted else '적용됨 — 문제!'}")

    # dry-run 무변경 검증
    import hashlib
    def digest(p: Path) -> str:
        return hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else "-"
    watch = [REPO / "index.html", REPO / "llms.txt", REPO / "llms-full.txt", REPO / "robots.txt", REPO / "sitemap.xml"]
    d0 = [digest(p) for p in watch]
    run_loop(REPO, None, apply_to_site=False, max_cycles=1, verbose=False)
    d1 = [digest(p) for p in watch]
    results["dry_run"] = {"unchanged": d0 == d1, "files": [p.name for p in watch]}
    log(f"  {'✓' if d0 == d1 else '✗'} dry-run: 원본 파일 무변경")

    results["baseline"] = baseline
    results["passed"] = (all(c.get("passed") for c in results["cases"] if "skipped" not in c)
                         and all(g["blocked"] for g in results["guards"] if "expect" not in g)
                         and results["revert"]["reverted"]
                         and results["dry_run"]["unchanged"])
    log(f"selftest: {'통과' if results['passed'] else '실패'}")
    return results


# ────────────────────────────────────────────────────────────
# 8. 기록 — GEO_IMPROVE_LOG.md
# ────────────────────────────────────────────────────────────
def append_log(rep: RunReport, extra: dict | None = None) -> None:
    stamp = now_kst()
    head = "# GEO AI 인용 자가 최적화 로그\n\n" \
           "`geo_self_improve.py` 가 남기는 실행 기록. 각 실행은 ①감점 진단 ②패치 생성 ③스테이징 재측정 " \
           "④적용/되돌림 판정 순서로 진행하며, 점수는 `scripts/geo-audit.mjs`(2차 12항목 + 1차 16항목)로 실측한다.\n\n" \
           "| 시각 | 대상 | 모드 | 12항목 | 16항목 | 적용 | 제안 | 되돌림 |\n|---|---|---|---|---|---|---|---|\n"
    body = read_text(LOG_PATH)
    rows = ""
    if body.startswith("# GEO AI 인용 자가 최적화 로그") and "|---|---|---|---|---|---|---|---|" in body:
        after = body.split("|---|---|---|---|---|---|---|---|", 1)[1].split("\n---\n", 1)
        rows = after[0].strip("\n")
        body = "---\n" + after[1] if len(after) > 1 else ""
    b_mon = (rep.baseline.get("monitor") or {}).get("score")
    b_aud = (rep.baseline.get("audit") or {}).get("score")
    f_mon = (rep.final.get("monitor") or {}).get("score")
    f_aud = (rep.final.get("audit") or {}).get("score")
    rows += (f"| {stamp} | `{rep.target}` | {rep.mode} | {b_mon} → **{f_mon}** | {b_aud} → **{f_aud}** | "
             f"{len(rep.applied)} | {len(rep.proposals)} | {len(rep.rejected)} |\n")

    sec = [f"\n## {stamp} · {rep.target} ({rep.mode})\n"]
    sec.append(f"- 기준선: monitor **{b_mon}**/100 · audit **{b_aud}**/100")
    sec.append(f"- 종료: monitor **{f_mon}**/100 · audit **{f_aud}**/100 · 엔진 `{ENGINE_VERSION}`")
    if rep.baseline.get("deficits"):
        sec.append("- 감점 진단:")
        for d in rep.baseline["deficits"]:
            det = "; ".join(f"{m['model']}:{m['key']} {m['got']}/{m['max']}" for m in d["models"])
            sec.append(f"  - `{d['defect']}` −{d['deficit']}점 ({det})")
    else:
        sec.append("- 감점 진단: 없음(전 항목 만점)")
    for c in rep.cycles:
        sec.append(f"- {c['cycle']}주기: 패치 {c['kept']}개 적용 → monitor {c['score_after']['monitor']} · audit {c['score_after']['audit']}")
    if rep.applied:
        sec.append("- 적용:")
        for p in rep.applied:
            sec.append(f"  - ✓ `{p['id']}` {p['title']} — monitor {p['delta']['monitor']:+d} / audit {p['delta']['audit']:+d} ({', '.join(p['files'])})")
    if rep.rejected:
        sec.append("- 되돌림·거부:")
        for r in rep.rejected:
            why = (r.get("reasons") or ["이득 없음"])[0]
            sec.append(f"  - ↩ `{r['id']}` {r['status']} — {why}")
    if rep.proposals:
        sec.append("- 확인 후 적용(자동 적용 안 함):")
        for p in rep.proposals:
            sec.append(f"  - ⏸ `{p['id']}` {p['title']} — {p['why']}")
    if extra:
        for k, v in extra.items():
            sec.append(f"- {k}: {v}")
    sec.append("")
    write_text(LOG_PATH, head + rows + "\n" + body + "\n---\n" + "\n".join(sec).lstrip("\n"))


# ────────────────────────────────────────────────────────────
# 9. main
# ────────────────────────────────────────────────────────────
def proposals_doc(snapshot: Path, out_dir: Path) -> dict:
    """패밀리 10곳(스냅샷 기준) 처방서. 다른 저장소는 읽기만 하고, 산출물은 이 저장소 .qa 아래에만 쓴다."""
    defects = snapshot_defects(snapshot)
    data = json.loads(read_text(snapshot))
    made = {}
    for site in data.get("sites", []):
        host = site["host"]
        rows = defects.get(host, [])
        if not rows:
            continue
        lines = [f"# {host} — GEO 감점 {sum(r['deficit'] for r in rows)}점 처방서",
                 "", f"- 측정: 2차 12항목 스냅샷 {site.get('score')}/100 {site.get('grade')} ({(data.get('generated_at') or '')[:16]} UTC)",
                 "- 이 파일은 제안입니다. 해당 사이트 저장소는 이 엔진이 고치지 않습니다.", ""]
        for r in rows:
            m = r["models"][0]
            lines.append(f"## `{r['defect']}` −{r['deficit']}점 ({m['got']}/{m['max']})")
            lines.append(f"- 근거: {m.get('detail')}")
            if r["defect"] == "llms_full":
                lines.append("- 조치: 그 사이트의 `llms.txt` 전문 + 페이지 발췌로 `llms-full.txt`를 만든다(새 사실 없음).")
            elif r["defect"] == "faq":
                lines.append("- 조치: 사이트의 실제 FAQ 원문으로 FAQPage JSON-LD를 넣는다. 문답 원문이 없으면 `[확인 필요]`.")
            elif r["defect"] == "hreflang":
                lines.append("- 조치: 그 사이트가 실제 제공하는 언어만 `<link rel=\"alternate\" hreflang>` 로 선언한다.")
            lines.append("")
        write_text(out_dir / host / "PRESCRIPTION.md", "\n".join(lines))
        made[host] = {"deficit": sum(r["deficit"] for r in rows), "defects": [r["defect"] for r in rows]}
    return made


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="GEO AI 인용 자가 최적화 루프")
    ap.add_argument("--target", default="https://geo.aidodo.kr/", help="실측할 주소(라이브 진단 표시용)")
    ap.add_argument("--site-dir", default=str(REPO), help="패치할 사이트 폴더(기본: 이 저장소)")
    ap.add_argument("--apply", action="store_true", help="검증된 안전 패치를 실제 폴더에 쓴다(기본은 dry-run)")
    ap.add_argument("--cycles", type=int, default=3, help="최대 개선 주기(기본 3)")
    ap.add_argument("--audit-json", default="", help="POST /v1/geo/audit 응답 JSON(또는 사본)을 진단 입력으로 읽는다")
    ap.add_argument("--selftest", action="store_true", help="모의 감점 케이스로 루프·가드 자체 검증")
    ap.add_argument("--from-snapshot", action="store_true", help="data/geo-monitor.json 기준 패밀리 10곳 처방서 생성(쓰기 없음)")
    ap.add_argument("--live", action="store_true", help="--target 라이브 실측 요약을 함께 기록")
    ap.add_argument("--log", action="store_true", help="GEO_IMPROVE_LOG.md 에 기록")
    ap.add_argument("--json", dest="json_out", default="", help="결과 JSON 경로")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args(argv)
    if args.quiet:
        global log
        log = lambda m: None  # noqa: E731

    site_dir = Path(args.site_dir).resolve()
    out: dict = {"engine": ENGINE_VERSION, "at": now_iso(), "target": args.target, "site_dir": str(site_dir)}

    if args.selftest:
        out["selftest"] = selftest()
        if args.json_out:
            write_text(Path(args.json_out), json.dumps(out, ensure_ascii=False, indent=2))
        return 0 if out["selftest"].get("passed") else 1

    if args.live:
        live = run_audit(args.target)
        out["live"] = summarize_audit(live)
        log(f"라이브 {args.target}: monitor {score_of(live,'monitor')}/100 · audit {score_of(live,'audit')}/100")
        for d in deficits_of(live):
            det = "; ".join(f"{m['model']}:{m['key']} {m['got']}/{m['max']} — {m['detail']}" for m in d["models"])
            log(f"  감점 {d['defect']} −{d['deficit']}점 ({det})")

    if args.from_snapshot:
        out["proposals"] = proposals_doc(SNAPSHOT, REPO / ".qa" / "selfimprove" / "proposals")
        log(f"처방서 {len(out['proposals'])}곳: " + ", ".join(f"{h}(-{v['deficit']})" for h, v in out["proposals"].items()))

    if args.audit_json:
        ext = json.loads(read_text(Path(args.audit_json)))
        ext_defects = deficits_from_external(ext)
        out["audit_json"] = {"path": args.audit_json, "score": (ext.get("score") or {}).get("value"), "deficits": ext_defects}
        log(f"입력 진단({args.audit_json}): {len(ext_defects)}종 감점 · 점수 {(ext.get('score') or {}).get('value')}")
        for d in ext_defects:
            log(f"  감점 {d['defect']} −{d['deficit']}점 — " + "; ".join(f"{m['key']} {m['got']}/{m['max']}" for m in d["models"]))

    rep = run_loop(site_dir, args.target, apply_to_site=args.apply, max_cycles=args.cycles,
                   verbose=not args.quiet)
    out["run"] = rep.as_dict()
    if args.log:
        append_log(rep, extra={"라이브": f"monitor {out.get('live',{}).get('monitor',{}).get('score')} · audit {out.get('live',{}).get('audit',{}).get('score')}"} if args.live else None)
        log(f"기록: {LOG_PATH}")
    if args.json_out:
        write_text(Path(args.json_out), json.dumps(out, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
