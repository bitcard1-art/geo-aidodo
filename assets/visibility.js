/* geo.aidodo.kr — AI별 실제 인용 시험 · 자동 처방 (#visibility).
   · 검색 AI 6종(Gemini·ChatGPT·Perplexity·Claude·Grok·네이버) + AI 비서(피클·메타 뮤즈) 준비도를 한 화면에서 비교한다.
   · 키가 없거나 측정할 수 없는 엔진은 '키 연결 대기'·'미측정'으로 그대로 보여 준다(더미 수치 없음).
   · 미인용 엔진의 llms.txt 절·JSON-LD FAQ·홈페이지 Q&A 패치를 복사할 수 있게 보여 준다. */
(function () {
  "use strict";

  var API = String(window.AIDODO_GEO_API || window.AIDODO_API_BASE || "https://api.aidodo.kr").replace(/\/+$/, "");
  var state = { lang: "ko", type: "store", busy: false, last: null, queriesTouched: false, audit: null, statusKey: null, statusBad: false };
  var PANC_URL = "https://panc.krsys.net/c/cmxofc2na00c3ds6zbgyaaogp";
  var ENGINE_NAME = {
    gemini: "Gemini",
    openai: "ChatGPT",
    perplexity: "Perplexity",
    claude: "Claude",
    grok: "Grok",
    naver: "네이버 AI 브리핑 / Naver",
    assistant_ready: "피클 · 메타 뮤즈 / Pickle · Meta Muse",
  };

  function $(id) { return document.getElementById(id); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return window.geoT ? window.geoT(state.lang, key) : key; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function langFromUrl() {
    var m = String(location.search || "").match(/[?&]lang=([a-z]{2})/i);
    var v = m ? m[1].toLowerCase() : "";
    if (v && ["ko", "en", "ja", "vi", "zh"].indexOf(v) >= 0) return v;
    try { return localStorage.getItem("geo.lang") || "ko"; } catch (e) { return "ko"; }
  }

  /* ── 질문 기본값 — 상호·업종으로 3개. 직접 고친 뒤에는 덮어쓰지 않는다. ── */
  function defaultQueries(brand, type, lang) {
    var n = String(brand || "").trim();
    if (!n) return ["", "", ""];
    if (lang === "ko") {
      if (type === "company") return [n + " 어떤 회사인가요", n + " 서비스와 견적", n + " 후기"];
      if (type === "expert") return [n + " 상담 추천", n + " 예약 방법", n + " 후기"];
      return [n + " 맛집 추천", n + " 어디에 있나요", n + " 예약 방법"];
    }
    if (lang === "ja") return [n + " おすすめ", n + " 場所", n + " 予約方法"];
    if (lang === "vi") return [n + " có tốt không", n + " ở đâu", n + " đặt chỗ"];
    if (lang === "zh") return [n + " 推荐", n + " 在哪里", n + " 如何预约"];
    if (type === "company") return ["What does " + n + " do", n + " services and pricing", n + " reviews"];
    return ["Best " + n + " recommendation", "Where is " + n, "How to book " + n];
  }

  function fillQueries(force) {
    if (state.queriesTouched && !force) return;
    var list = defaultQueries($("visBrand").value, state.type, state.lang);
    ["visQ1", "visQ2", "visQ3"].forEach(function (id, i) {
      var el = $(id);
      if (el) el.value = list[i] || "";
    });
  }

  function setStatus(key, bad) {
    state.statusKey = key || null;
    state.statusBad = Boolean(bad);
    var box = $("visStatus");
    if (!box) return;
    box.className = "vis-status" + (bad ? " bad" : "");
    box.textContent = key ? t(key) : "";
  }

  /* ── 상태 배지 ── */
  function badgeFor(engine) {
    if (engine.status === "not_configured") return { cls: "mid", label: t("vis.notConfigured") };
    if (engine.status === "not_measured") return { cls: "mid", label: t("vis.notMeasured") };
    if (engine.status === "error") return { cls: "bad", label: t("vis.failed") };
    if (engine.engine === "assistant_ready") {
      var s = engine.score || { passed: 0, total: 6 };
      return engine.cited
        ? { cls: "ok", label: t("vis.assistant.ready") + " " + s.passed + "/" + s.total }
        : { cls: "mid", label: t("vis.assistant.short") + " " + s.passed + "/" + s.total };
    }
    if (!engine.cited) return { cls: "none", label: t("vis.notCited") };
    if (engine.context === "negative") return { cls: "mid", label: t("vis.negative") };
    if (engine.rank) return { cls: "ok", label: t("vis.cited") + " · " + engine.rank };
    return { cls: "ok", label: t("vis.mentioned") };
  }

  function engineCard(engine) {
    var b = badgeFor(engine);
    var method = state.lang === "ko" ? engine.method_ko : engine.method_en;
    var html = [];
    html.push('<article class="vis-card' + (engine.engine === "assistant_ready" ? " assistant wide" : "") + '" data-engine="' + esc(engine.engine) + '">');
    html.push('<div class="vis-card-head"><div><b>' + esc(engine.label_ko && state.lang === "ko" ? engine.label_ko : engine.label_en) + "</b>");
    html.push("<small>" + esc(engine.vendor || "") + (method ? " · " + esc(method) : "") + "</small></div>");
    html.push('<span class="vis-badge ' + b.cls + '">' + esc(b.label) + "</span></div>");

    if (engine.status === "not_configured" || engine.status === "not_measured" || engine.status === "error") {
      html.push('<p class="vis-meta">' + esc(state.lang === "ko" ? engine.note_ko || "" : engine.note_en || "") + "</p>");
      if (engine.error) html.push('<p class="vis-meta">' + esc(engine.error) + "</p>");
      html.push("</article>");
      return html.join("");
    }

    if (engine.engine === "assistant_ready") {
      html.push('<p class="vis-ex">' + esc(engine.excerpt || "") + "</p>");
      html.push('<ul class="vis-checks">');
      (engine.checks || []).forEach(function (c) {
        html.push(
          '<li class="' + (c.ok ? "pass" : "fail") + '"><span class="ic" aria-hidden="true">' + (c.ok ? "✓" : "✕") + "</span><span>" +
            esc(state.lang === "ko" ? c.label_ko : c.label_en) + "<em>" + esc((state.lang === "ko" ? c.evidence : c.evidence_en || c.evidence) || "") + "</em></span></li>",
        );
      });
      html.push("</ul>");
      html.push("</article>");
      return html.join("");
    }

    if (engine.excerpt) html.push('<p class="vis-ex">' + esc(engine.excerpt) + "</p>");
    if (engine.other_brands && engine.other_brands.length) {
      html.push('<p class="vis-meta">' + esc(t("vis.otherBrands")) + ": " + esc(engine.other_brands.join(" · ")) + "</p>");
    }
    if (engine.sources && engine.sources.length) {
      var seenSrc = {};
      var links = [];
      engine.sources.forEach(function (s) {
        var key = String(s.url || "").toLowerCase();
        if (!key || seenSrc[key]) return;
        seenSrc[key] = 1;
        links.push(s);
      });
      if (links.length) {
        html.push('<div class="vis-links" aria-label="sources">');
        links.slice(0, 3).forEach(function (s) {
          html.push('<a href="' + esc(s.url) + '" target="_blank" rel="noopener nofollow">' + esc(s.title || s.url) + "</a>");
        });
        html.push("</div>");
      }
    }
    var answered = (engine.queries || []).filter(function (q) { return q.status === "measured"; });
    if (answered.length) {
      html.push("<details><summary>" + esc(t("vis.answers")) + " (" + answered.length + ")</summary><div class=\"vis-qa\">");
      answered.forEach(function (q) {
        var qb = q.cited ? (q.recommended ? t("vis.cited") : t("vis.negative")) : t("vis.notCited");
        html.push('<div><p class="qq">' + esc(q.query) + " — " + esc(qb) + "</p>");
        html.push('<div class="aa">' + esc(q.answer || q.excerpt || "") + "</div></div>");
      });
      html.push("</div></details>");
    }
    html.push("</article>");
    return html.join("");
  }

  /* ── 경쟁사 비교 ── */
  function competitionTable(comp) {
    if (!comp || !comp.rows || comp.rows.length < 2) return "";
    var html = ['<table class="vis-table"><thead><tr><th>' + esc(t("vis.comp.name")) + "</th><th>" + esc(t("vis.comp.rate")) + "</th><th>" + esc(t("vis.comp.by")) + "</th></tr></thead><tbody>"];
    comp.rows.forEach(function (row) {
      var pct = row.measured_count ? Math.round((row.cited_count / row.measured_count) * 100) : 0;
      html.push('<tr class="' + (row.is_brand ? "ours" : "") + '"><td>' + esc(row.name) + (row.is_brand ? " (" + esc(t("vis.comp.ours")) + ")" : "") + "</td>");
      html.push('<td><div class="vis-bar-wrap"><span class="track"><i style="width:' + pct + '%"></i></span><b>' + row.cited_count + "/" + row.measured_count + "</b></div></td>");
      html.push("<td>" + esc((row.cited_by || []).join(", ") || "—") + "</td></tr>");
    });
    html.push("</tbody></table>");
    return html.join("");
  }

  /* ── 패치 ── */
  function patchesHtml(patches) {
    if (!patches || !patches.length) return '<p class="vis-empty">' + esc(t("vis.patch.none")) + "</p>";
    var html = ['<div class="vis-patches">'];
    patches.forEach(function (p, i) {
      var kindKey = p.kind === "llms_txt" ? "vis.patch.kind.llms" : p.kind === "jsonld_faq" ? "vis.patch.kind.jsonld" : "vis.patch.kind.qa";
      html.push('<article class="vis-patch"><div class="vis-patch-head">');
      html.push('<span class="vis-tag">' + esc(ENGINE_NAME[p.engine] || p.engine) + '</span><span class="vis-tag kind">' + esc(t(kindKey)) + "</span>");
      html.push("<h4>" + esc(state.lang === "ko" ? p.title_ko : p.title_en) + "</h4></div>");
      html.push("<p>" + esc(state.lang === "ko" ? p.why_ko : p.why_en) + "</p>");
      html.push('<pre tabindex="0">' + esc(p.content) + "</pre>");
      html.push('<button class="btn btn-ghost btn-sm copy" type="button" data-copy="' + i + '">' + esc(t("vis.patch.copy")) + "</button>");
      html.push("<span class=\"vis-copied\" data-copied=\"" + i + "\" hidden>" + esc(t("vis.patch.copied")) + "</span>");
      html.push("</article>");
    });
    html.push("</div>");
    return html.join("");
  }

  function handoffHtml(handoff, data) {
    if (!handoff) return "";
    var ko = state.lang === "ko";
    var html = [];
    html.push('<div class="vis-handoff">');
    html.push('<div class="vis-panc"><img src="assets/munseoa-panc.webp" width="84" height="84" loading="lazy" decoding="async" alt="' + esc(ko ? "문서아 — GEO AI검색·플랫폼 기술 본부장" : "Munseoa — Head of GEO AI Search & Platform Technology") + '">');
    html.push('<div class="body"><span class="k">PANC × Pickle</span>');
    html.push('<span class="name">' + esc(ko ? handoff.panc.name_ko : handoff.panc.name_en) + " " + esc(ko ? "본부장" : "") + "</span>");
    html.push('<span class="role">' + esc(ko ? handoff.panc.title_ko : handoff.panc.title_en) + "</span>");
    html.push('<p class="ask">' + esc(ko ? handoff.panc.ask_ko : handoff.panc.ask_en) + "</p>");
    html.push('<a class="btn btn-dark btn-sm go" href="' + esc(handoff.panc.url) + '" target="_blank" rel="noopener noreferrer">' + esc(ko ? "판크에 바로 질문·미팅 ↗" : "Ask PANC and book a meeting ↗") + "</a>");
    html.push("</div></div>");
    html.push('<div class="vis-pickle"><span class="h">🥒 ' + esc(ko ? handoff.pickle.label_ko : handoff.pickle.label_en) + "</span>");
    html.push('<span class="mcp">MCP · ' + esc(handoff.pickle.mcp) + "</span>");
    html.push("<ul>");
    (ko ? handoff.pickle.can_ko : handoff.pickle.can_en).forEach(function (c) { html.push("<li>· " + esc(c) + "</li>"); });
    (ko ? handoff.pickle.cannot_ko : handoff.pickle.cannot_en).forEach(function (c) { html.push('<li class="no">✕ ' + esc(c) + "</li>"); });
    html.push("</ul>");
    html.push('<div class="vis-actions"><button class="btn btn-primary btn-sm" type="button" data-pickle-open aria-haspopup="dialog" aria-controls="pickleModal">' + esc(t("vis.handoff.pickleBtn")) + "</button></div>");
    html.push('<p class="vis-hint">' + esc(ko ? handoff.pickle.note_ko : handoff.pickle.note_en) + "</p>");
    html.push("</div></div>");

    html.push('<ol class="vis-seq">');
    (handoff.sequence || []).forEach(function (s) {
      html.push('<li><span class="n">' + s.step + "</span><div><h4>" + esc(ko ? s.title_ko : s.title_en) + "</h4><p>" + esc(ko ? s.body_ko : s.body_en) + '</p><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.url) + "</a></div></li>");
    });
    html.push("</ol>");

    var exec = handoff.execution || {};
    var primary = exec.primary || {};
    html.push('<div class="vis-exec"><div class="main"><span class="lbl">' + esc(t("vis.exec.primary")) + "</span>");
    html.push('<p style="font-weight:800;color:var(--navy);margin-top:4px">' + esc(ko ? primary.label_ko : primary.label_en) + "</p>");
    html.push('<p>' + esc(ko ? primary.action_ko : primary.action_en) + "</p>");
    html.push('<a class="btn btn-primary btn-sm big" href="' + esc(primary.url) + '" target="_blank" rel="noopener noreferrer">' + esc(primary.url) + "</a>");
    if (primary.mcp_tool) html.push('<p class="vis-meta">MCP · ' + esc(primary.mcp_tool) + "</p>");
    html.push("</div>");
    html.push('<div class="opts"><span class="lbl" style="font-size:11px;font-weight:850;color:var(--accent);letter-spacing:.03em">' + esc(t("vis.exec.options")) + "</span><ul>");
    (exec.options || []).forEach(function (o) {
      html.push('<li><a href="' + esc(o.url) + '" target="_blank" rel="noopener noreferrer">' + esc(ko ? o.label_ko : o.label_en) + " ↗</a></li>");
    });
    html.push("</ul></div></div>");
    return html.join("");
  }

  /* ══════════════════════════════════════════════════════════════════
     2026-12-18 — 고객 제공용 「시험성적표 & 방향제시 리포트」 대시보드
     · 아래 수치는 모두 이 응답(engines[].queries · checks · other_brands)만으로 계산한다.
       키가 없거나 측정되지 않은 엔진은 회색으로 두고 비율 분모에서 뺀다. 더미 수치 없음.
     ══════════════════════════════════════════════════════════════════ */
  var SHORT = { gemini: "Gemini", openai: "ChatGPT", perplexity: "Perplexity", claude: "Claude", grok: "Grok" };
  var LOCALE = { ko: "ko-KR", en: "en-GB", ja: "ja-JP", vi: "vi-VN", zh: "zh-CN" };

  function tf(key, vars) {
    var s = t(key);
    if (!vars) return s;
    return String(s).replace(/\{\w+\}/g, function (m) {
      var k = m.slice(1, -1);
      return vars[k] == null ? m : String(vars[k]);
    });
  }
  function engShort(e) {
    if (!e) return "";
    if (e.engine === "naver") return t("vr.eng.naver");
    return SHORT[e.engine] || e.label_en || e.engine;
  }
  function clip(s, n) {
    s = String(s == null ? "" : s);
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmtAt(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var tz = "";
    try {
      tz = new Intl.DateTimeFormat(LOCALE[state.lang] || "ko-KR", { timeZoneName: "short" })
        .formatToParts(d).filter(function (p) { return p.type === "timeZoneName"; })
        .map(function (p) { return p.value; })[0] || "";
    } catch (e) { tz = ""; }
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + (tz ? " " + tz : "");
  }

  /* 실측값 → KPI·패널 계산 */
  function metricsOf(data) {
    var engines = data.engines || [];
    var search = engines.filter(function (e) { return e.engine !== "assistant_ready"; });
    var assistant = engines.filter(function (e) { return e.engine === "assistant_ready"; })[0] || null;
    var measured = search.filter(function (e) { return e.status === "measured"; });
    var cells = 0, rec = 0, weak = null, strong = null, best = null;

    measured.forEach(function (e) {
      var m = 0, r = 0, minRank = null, rank1 = 0;
      (e.queries || []).forEach(function (q) {
        if (q.status !== "measured") return;
        m++;
        if (q.recommended) r++;
        if (q.rank) {
          if (minRank === null || q.rank < minRank) minRank = q.rank;
          if (q.rank === 1) rank1++;
        }
      });
      e.__m = m; e.__r = r; e.__rank1 = rank1; e.__minRank = minRank;
      e.__rate = m ? Math.round((r / m) * 100) : null;
      cells += m; rec += r;
    });
    /* 최우선 처방 엔진 = 추천률이 가장 낮은 엔진(동률이면 추천 수가 적은 쪽) */
    measured.forEach(function (e) {
      if (!weak || e.__rate < weak.__rate || (e.__rate === weak.__rate && e.__r < weak.__r)) weak = e;
    });
    /* 강점 엔진 = 추천률 → 1위 횟수 → 최고 순위 순. KPI의 '최고 순위 엔진'과 같은 엔진을 가리킨다. */
    measured.forEach(function (e) {
      if (!strong) { strong = e; return; }
      if (e.__rate !== strong.__rate) { if (e.__rate > strong.__rate) strong = e; return; }
      if ((e.__rank1 || 0) !== (strong.__rank1 || 0)) { if ((e.__rank1 || 0) > (strong.__rank1 || 0)) strong = e; return; }
      var a = e.__minRank === null ? 999 : e.__minRank, b2 = strong.__minRank === null ? 999 : strong.__minRank;
      if (a < b2) strong = e;
    });
    /* KPI '최고 성과 엔진'과 패널 4 '강점 유지'는 같은 엔진을 가리킨다(추천률 → 1위 횟수 → 최고 순위). */
    if (strong) best = { eng: strong, rank: strong.__minRank, pct: strong.__rate, rank1: strong.__rank1 || 0 };

    var qs = (data.input && data.input.queries) || [];
    if (!qs.length && measured[0]) qs = (measured[0].queries || []).map(function (q) { return q.query; });

    var score = (assistant && assistant.score) || { passed: 0, total: 0 };
    var at = score.total || 0, ap = score.passed || 0;

    return {
      search: search,
      assistant: assistant,
      measuredList: measured,
      total: search.length,
      measured: measured.length,
      queries: qs,
      cells: cells,
      rec: rec,
      ratePct: cells ? Math.round((rec / cells) * 100) : 0,
      weak: weak,
      strong: strong,
      best: best,
      assistPassed: ap,
      assistTotal: at,
      assistPct: at ? Math.round((ap / at) * 100) : 0,
    };
  }

  /* 한 칸(질문 × 엔진) 상태 */
  function cellOf(eng, i) {
    if (!eng || eng.status === "not_configured") return { cls: "wait", label: t("vr.cell.kw") };
    if (eng.status === "not_measured") return { cls: "wait", label: t("vr.cell.um") };
    if (eng.status === "error") return { cls: "none", label: t("vr.cell.err") };
    var q = (eng.queries || [])[i];
    if (!q || q.status !== "measured") return { cls: "wait", label: t("vr.cell.um") };
    if (!q.cited) return { cls: "none", label: t("vr.cell.none") };
    if (q.recommended && q.context === "list") return { cls: "rec", label: q.rank ? tf("vr.cell.rank", { r: q.rank }) : t("vr.cell.rec") };
    if (q.recommended) return { cls: "mention", label: t("vr.cell.mention") };
    return { cls: "amber", label: t("vr.cell.amber") };
  }

  /* 처방 4행 — 실측값에서 자동 도출 */
  function prescriptions(m, brand) {
    var rows = [];

    /* ① 미확인·부정·미인용 엔진 최우선 */
    if (m.weak) {
      rows.push({
        cls: "p1",
        tag: tf("vr.pr1.tag", { e: engShort(m.weak) }),
        body: tf("vr.pr1.body", { e: engShort(m.weak), m: m.weak.__m, r: m.weak.__r, p: m.weak.__rate, n: m.weak.__m - m.weak.__r }),
        fix: t("vr.pr1.fix"),
      });
    } else {
      rows.push({ cls: "p1", tag: tf("vr.pr1.tag", { e: t("vr.na") }), body: t("vr.pr1.none"), fix: t("vr.pr1.fix") });
    }

    /* ② 동명·타사 혼선 — 우리가 추천되지 않은(미확인·부정) 답변에 올라온 타사 이름만 센다 */
    var seen = {}, pairs = [], brandKey = String(brand || "").toLowerCase().replace(/\s+/g, "");
    m.measuredList.forEach(function (e) {
      (e.queries || []).forEach(function (q) {
        if (q.recommended) return;
        (q.other_brands || []).forEach(function (name) {
          var key = String(name || "").toLowerCase().replace(/\s+/g, "");
          if (!key || key === brandKey || seen[key]) return;
          seen[key] = 1;
          pairs.push(engShort(e) + " → " + name);
        });
      });
    });
    if (pairs.length) {
      rows.push({
        cls: "p2",
        tag: tf("vr.pr2.tag", { k: pairs.length }),
        body: tf("vr.pr2.body", { list: pairs.slice(0, 3).join(" · ") + (pairs.length > 3 ? " …" : "") }),
        fix: t("vr.pr2.fix"),
      });
    } else {
      rows.push({ cls: "p2", tag: t("vr.pr2.tag.none"), body: t("vr.pr2.none"), fix: t("vr.pr2.fix") });
    }

    /* ③ AI 비서 미통과 항목 */
    var fails = m.assistant && m.assistant.checks ? m.assistant.checks.filter(function (c) { return !c.ok; }) : [];
    if (fails.length) {
      var fixes = fails.map(function (c) { var k = "vr.fix." + c.id; var s = t(k); return s && s !== k ? s : t("vr.fix.default"); });
      rows.push({
        cls: "p3",
        tag: tf("vr.pr3.tag", { k: fails.length }),
        body: tf("vr.pr3.body", { list: fails.map(function (c) { return (state.lang === "ko" ? c.label_ko : c.label_en || c.label_ko) || c.id; }).join(" · ") }),
        fix: tf("vr.pr3.fix", { fix: fixes.join(" / ") }),
      });
    } else {
      rows.push({ cls: "p3", tag: t("vr.pr3.tag.none"), body: t("vr.pr3.none"), fix: "" });
    }

    /* ④ 강점 유지 + AIDODO 실행 연결 */
    if (m.strong) {
      rows.push({
        cls: "p4",
        tag: tf("vr.pr4.tag", { e: engShort(m.strong) }),
        body: (m.strong.__rank1 || 0) > 0
          ? tf("vr.pr4.body", { e: engShort(m.strong), r: m.strong.__r, m: m.strong.__m, p: m.strong.__rate, k: m.strong.__rank1 })
          : tf("vr.pr4.body.b", { e: engShort(m.strong), r: m.strong.__r, m: m.strong.__m, p: m.strong.__rate }),
        fix: t("vr.pr4.fix"),
      });
    } else {
      rows.push({ cls: "p4", tag: tf("vr.pr4.tag", { e: t("vr.na") }), body: t("vr.pr4.none"), fix: t("vr.pr4.fix") });
    }
    return rows;
  }

  /* 전체 프로세스 실전 예시 — 이번 진단의 브랜드·업종 기준 */
  function exampleHtml(data, m) {
    var input = data.input || {};
    var brand = input.brand_name || "";
    var type = input.business_type || state.type || "store";
    if (["store", "expert", "company"].indexOf(type) < 0) type = "store";
    var q2 = m.queries[1] || m.queries[0] || brand;
    var weak = m.weak, strong = m.strong;
    var negN = weak ? weak.__m - weak.__r : 0;
    var aiKey = negN > 0 ? (strong && strong.__minRank ? "vr.ex.s1.ai" : "vr.ex.s1.ai.b") : "vr.ex.s1.ai.ok";
    var vars = {
      brand: brand, q2: q2, e: m.total, weak: engShort(weak), strong: engShort(strong),
      n: negN, rank: strong && strong.__minRank ? strong.__minRank : 1,
    };
    var steps = [
      { n: 1, h: t("vr.ex.s1"), sub: t("vr.ex.s1.sub"), row: [
        tf("vr.ex.s1.in." + type, vars), tf(aiKey, vars), t(negN > 0 ? "vr.ex.s1.out" : "vr.ex.s1.out.ok"),
      ] },
      { n: 2, h: t("vr.ex.s2"), sub: t("vr.ex.s2.sub"), row: [t("vr.ex.s2.in"), tf("vr.ex.s2.ai", vars), t("vr.ex.s2.out")] },
      { n: 3, h: t("vr.ex.s3"), sub: t("vr.ex.s3.sub"), row: [tf("vr.ex.s3.in", vars), t("vr.ex.s3.ai"), t("vr.ex.s3.out")] },
      { n: 4, h: t("vr.ex.s4"), sub: t("vr.ex.s4.sub." + type), row: [tf("vr.ex.s4.in." + type, vars), tf("vr.ex.s4.ai." + type, vars), tf("vr.ex.s4.out." + type, vars)] },
    ];
    var labels = [t("vr.ex.in"), t("vr.ex.ai"), t("vr.ex.out")];
    var o = [];
    o.push('<section class="vr-ex" aria-labelledby="vrExTitle">');
    o.push('<div class="vr-ex-head"><h4 id="vrExTitle">' + esc(t("vr.ex.k")) + '</h4>');
    o.push('<p class="vr-ex-sub">' + esc(t("vr.ex.h")) + '</p></div>');
    o.push('<p class="vr-ex-lead">' + esc(tf("vr.ex.lead", { brand: brand })) + '</p>');
    o.push('<ol class="vr-steps">');
    steps.forEach(function (s) {
      o.push('<li><div class="vr-step-h"><span class="n">' + s.n + '</span><div><b>' + esc(s.h) + '</b><small>' + esc(s.sub) + '</small></div></div>');
      o.push('<div class="vr-step-b">');
      s.row.forEach(function (txt, i) {
        o.push('<p><span class="k">' + esc(labels[i]) + '</span>' + esc(txt) + '</p>');
      });
      o.push('</div></li>');
    });
    o.push('</ol>');
    o.push('<p class="vr-ex-note">' + esc(t("vr.ex.note")) + '</p>');
    o.push('</section>');
    return o.join("");
  }

  function reportHtml(data, m) {
    var input = data.input || {};
    var brand = input.brand_name || "";
    var url = input.url || (data.site && data.site.url) || "";
    var at = fmtAt(data.at);
    var type = input.business_type || state.type || "store";
    var o = [];

    o.push('<section class="vr" aria-labelledby="vrTitle">');

    /* ── 헤더 ── */
    o.push('<header class="vr-head"><div class="vr-head-top"><span class="vr-brand"><b>AIDODO GEO</b><i>geo.aidodo.kr</i></span></div>');
    o.push('<h3 id="vrTitle">' + esc(t("vr.h")) + '</h3>');
    o.push('<p class="vr-sub">' + esc(tf("vr.sub", { at: at, q: m.queries.length, e: m.total, a: m.assistTotal })) + '</p>');
    o.push('<p class="vr-target">' + esc(tf("vr.target", { brand: brand, url: url })) + '</p>');
    o.push('<div class="vr-tools"><button type="button" class="btn btn-primary btn-sm" data-vis-print>' + esc(t("vr.print")) + '</button></div>');
    o.push('<p class="vr-hint">' + esc(t("vr.printHint")) + '</p></header>');

    /* ── KPI 4카드 ── */
    var k3 = t("vr.na");
    if (m.best) {
      k3 = m.best.rank
        ? tf("vr.v.rank", { e: engShort(m.best.eng), r: m.best.rank })
        : tf("vr.v.rate.engine", { e: engShort(m.best.eng), p: m.best.pct });
    }
    o.push('<div class="vr-kpis">');
    o.push('<div class="vr-kpi k1"><span class="k">' + esc(t("vr.k1")) + '</span><b>' + esc(tf("vr.v.engines", { m: m.measured, t: m.total })) + '</b><i>' + esc(t("vr.k1.note")) + '</i></div>');
    o.push('<div class="vr-kpi k2"><span class="k">' + esc(t("vr.k2")) + '</span><b>' + esc(tf("vr.v.rate", { p: m.ratePct, r: m.rec, m: m.cells })) + '</b><i>' + esc(tf("vr.k2.note", { n: m.cells })) + '</i></div>');
    o.push('<div class="vr-kpi k3"><span class="k">' + esc(t("vr.k3")) + '</span><b>' + esc(k3) + '</b><i>' + esc(t("vr.k3.note")) + '</i></div>');
    o.push('<div class="vr-kpi k4"><span class="k">' + esc(t("vr.k4")) + '</span><b>' + esc(m.assistTotal ? tf("vr.v.assist", { p: m.assistPassed, t: m.assistTotal, pct: m.assistPct }) : t("vr.na")) + '</b><i>' + esc(t("vr.k4.note")) + '</i></div>');
    o.push('</div>');

    o.push('<div class="vr-grid">');

    /* ── 패널 1 · 히트맵 ── */
    o.push('<section class="vr-panel p1"><h4>' + esc(t("vr.p1")) + '</h4><p class="vr-note">' + esc(t("vr.p1.note")) + '</p>');
    o.push('<div class="vr-heat-wrap"><div class="vr-heat" style="--cols:' + m.search.length + '">');
    o.push('<div class="vr-hc head corner" aria-hidden="true"></div>');
    m.search.forEach(function (e) { o.push('<div class="vr-hc head">' + esc(engShort(e)) + '</div>'); });
    m.queries.forEach(function (q, i) {
      o.push('<div class="vr-hc rowlab" title="' + esc(q) + '"><span>Q' + (i + 1) + '</span>' + esc(clip(q, 34)) + '</div>');
      m.search.forEach(function (e) {
        var c = cellOf(e, i);
        o.push('<div class="vr-hc val ' + c.cls + '">' + esc(c.label) + '</div>');
      });
    });
    o.push('</div></div>');
    /* 좁은 화면(≤560px)에서는 가로 스크롤 대신 질문별 칩 목록으로 같은 내용을 보여 준다 */
    o.push('<ul class="vr-hm">');
    m.queries.forEach(function (q, i) {
      o.push('<li><b>Q' + (i + 1) + ' · ' + esc(clip(q, 40)) + '</b><span class="chips">');
      m.search.forEach(function (e) {
        var c = cellOf(e, i);
        o.push('<span class="c ' + c.cls + '">' + esc(engShort(e)) + ' <i>' + esc(c.label) + '</i></span>');
      });
      o.push('</span></li>');
    });
    o.push('</ul>');
    o.push('<ul class="vr-legend"><li><i class="rec"></i>' + esc(t("vr.legend.rec")) + '</li><li><i class="mention"></i>' + esc(t("vr.legend.mention")) + '</li><li><i class="amber"></i>' + esc(t("vr.legend.amber")) + '</li><li><i class="none"></i>' + esc(t("vr.legend.none")) + '</li><li><i class="wait"></i>' + esc(t("vr.legend.wait")) + '</li></ul>');
    o.push('</section>');

    /* ── 패널 2 · 가로 막대그래프 ── */
    o.push('<section class="vr-panel p2"><h4>' + esc(t("vr.p2")) + '</h4><p class="vr-note">' + esc(t("vr.p2.note")) + '</p><div class="vr-bars">');
    m.search.forEach(function (e) {
      var v = e.__rate;
      var cls = v === null || v === undefined ? "wait" : v >= 80 ? "hi" : v >= 50 ? "mid" : v > 0 ? "low" : "zero";
      var label = v === null || v === undefined
        ? (e.status === "not_configured" ? t("vr.cell.kw") : e.status === "error" ? t("vr.cell.err") : t("vr.cell.um"))
        : v + "%";
      o.push('<div class="vr-bar-row"><span class="eng">' + esc(engShort(e)) + '</span><span class="track"><i class="' + cls + '" style="width:' + (v || 0) + '%"></i></span><b class="val' + (v === null || v === undefined ? " dim" : "") + '">' + esc(label) + '</b></div>');
    });
    o.push('<div class="vr-axis"><span></span><span class="ticks"><i>0%</i><i>25%</i><i>50%</i><i>75%</i><i>100%</i></span><span></span></div>');
    o.push('</div></section>');

    /* ── 패널 3 · AI 비서 준비도 ── */
    o.push('<section class="vr-panel p3"><h4>' + esc(t("vr.p3")) + '</h4><p class="vr-note">' + esc(tf("vr.p3.note", { p: m.assistPassed, t: m.assistTotal })) + '</p>');
    if (m.assistant && m.assistant.checks) {
      o.push('<ul class="vr-checks2">');
      m.assistant.checks.forEach(function (c) {
        var label = (state.lang === "ko" ? c.label_ko : c.label_en || c.label_ko) || c.id;
        var ev = (state.lang === "ko" ? c.evidence : c.evidence_en || c.evidence) || "";
        o.push('<li class="' + (c.ok ? "pass" : "fail") + '"><span class="ic" aria-hidden="true">' + (c.ok ? "✓" : "!") + '</span><span class="l">' + esc(label) + (ev ? '<em>' + esc(ev) + '</em>' : '') + '</span><b class="tag">' + esc(c.ok ? t("vr.pass") : t("vr.fail")) + '</b></li>');
      });
      o.push('</ul>');
    } else {
      o.push('<p class="vr-empty">' + esc(t("vr.na")) + '</p>');
    }
    o.push('</section>');

    /* ── 패널 4 · 처방 & 실행 연결 ── */
    var rows = prescriptions(m, brand);
    o.push('<section class="vr-panel p4"><h4>' + esc(t("vr.p4")) + '</h4><p class="vr-note">' + esc(t("vr.p4.note")) + '</p><div class="vr-fix-list">');
    rows.forEach(function (r) {
      o.push('<div class="vr-fix-row"><span class="pill ' + r.cls + '">' + esc(r.tag) + '</span><div class="body"><p class="t">' + esc(r.body) + '</p>' + (r.fix ? '<p class="f">' + esc(r.fix) + '</p>' : '') + '</div></div>');
    });
    o.push('</div>');
    o.push('<div class="vr-exec"><div class="vr-exec-head"><b>' + esc(t("vr.exec.k")) + '</b><span>' + esc(t("vr.exec.flow")) + '</span></div><ul class="vr-exec-links">');
    var prim = type === "store" ? "kamf" : type === "expert" ? "pro" : "b2b";
    [
      { k: "panc", url: PANC_URL },
      { k: "kamf", url: "https://kamf.aidodo.kr/" },
      { k: "pro", url: "https://pro.aidodo.kr/" },
      { k: "b2b", url: "https://b2b.aidodo.kr/" },
    ].forEach(function (l) {
      o.push('<li' + (l.k === prim ? ' class="on"' : '') + '><a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(t("vr.exec." + l.k)) + ' ↗</a></li>');
    });
    o.push('</ul></div>');
    o.push('</section>');

    o.push('</div>'); /* /vr-grid */

    /* ── 전체 프로세스 실전 예시 ── */
    o.push(exampleHtml(data, m));

    /* ── 인쇄 전용 · 주요 처방 요약 ── */
    o.push('<section class="vr-sum vr-printonly"><h4>' + esc(t("vr.sum.h")) + '</h4><ol>');
    rows.forEach(function (r) {
      o.push('<li><b>' + esc(r.tag) + '</b> ' + esc(r.body) + (r.fix ? ' <span class="f">' + esc(r.fix) + '</span>' : '') + '</li>');
    });
    o.push('<li><b>' + esc(t("vr.exec.k")) + '</b> ' + esc(t("vr.exec.flow")) + ' · <span class="f">' + esc(t("vr.exec.panc")) + ' · ' + esc(t("vr.exec.kamf")) + ' · ' + esc(t("vr.exec.pro")) + ' · ' + esc(t("vr.exec.b2b")) + '</span></li>');
    o.push('</ol></section>');

    /* ── 하단 버튼 · 출처 ── */
    o.push('<div class="vr-foot"><div class="vr-tools bottom"><button type="button" class="btn btn-ghost btn-sm" data-vis-print>' + esc(t("vr.print")) + '</button></div>');
    o.push('<p class="vr-foot-line">' + esc(t("vr.foot")) + '</p>');
    o.push('<p class="vr-foot-disc">' + esc(t("vr.disc")) + '</p></div>');
    o.push('</section>');
    return o.join("");
  }

  function bindReport() {
    qsa("#visResult [data-vis-print]").forEach(function (btn) {
      btn.addEventListener("click", function () { window.print(); });
    });
  }

  /* ── 렌더 ── */
  function render(data) {
    state.last = data;
    var engines = data.engines || [];
    var summary = data.summary || {};
    var html = [];
    html.push(reportHtml(data, metricsOf(data)));

    var wait = [];
    if (summary.not_configured && summary.not_configured.length) wait.push(summary.not_configured.join(" · ") + " — " + t("vis.wait.key"));
    if (summary.not_measured && summary.not_measured.length) wait.push(summary.not_measured.join(" · ") + " — " + t("vis.wait.measure"));
    if (summary.errors && summary.errors.length) wait.push(summary.errors.map(function (e) { return e.engine + " (" + e.error + ")"; }).join(" · ") + " — " + t("vis.wait.error"));

    html.push('<p class="sub">' + esc(t("vis.summary").replace("{m}", String(summary.measured || 0)).replace("{c}", String((summary.cited || []).length)).replace("{u}", String((summary.uncited || []).length))) + "</p>");
    if (wait.length) html.push('<p class="sub">' + esc(wait.join(" · ")) + "</p>");

    html.push('<div class="vis-block"><h3><span class="n">1</span>' + esc(t("vis.step1")) + "</h3>");
    html.push('<p class="sub">' + esc(t("vis.step1.sub")) + "</p>");
    html.push('<div class="vis-cards">');
    engines.forEach(function (e) { html.push(engineCard(e)); });
    html.push("</div>");
    html.push(competitionTable(data.competition));
    html.push("</div>");

    html.push('<div class="vis-block"><h3><span class="n">2</span>' + esc(t("vis.step2")) + "</h3>");
    html.push('<p class="sub">' + esc(t("vis.step2.sub")) + "</p>");
    html.push(patchesHtml(data.patches));
    html.push("</div>");

    html.push('<div class="vis-block"><h3><span class="n">3</span>' + esc(t("vis.step3")) + "</h3>");
    html.push('<p class="sub">' + esc(t("vis.step3.sub")) + "</p>");
    html.push(handoffHtml(data.handoff, data));
    html.push("</div>");

    var box = $("visResult");
    if (box) box.innerHTML = html.join("");
    var steps = $("visSteps");
    if (steps) steps.hidden = false;
    bindCopy();
    bindReport();
  }

  function bindCopy() {
    qsa("#visResult [data-copy]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var i = Number(btn.getAttribute("data-copy"));
        var text = state.last && state.last.patches && state.last.patches[i] ? state.last.patches[i].content : "";
        if (!text) return;
        var ok = false;
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch (e) {
          ok = legacyCopy(text);
        }
        if (ok) {
          var tag = document.querySelector('#visResult [data-copied="' + i + '"]');
          if (tag) {
            tag.hidden = false;
            setTimeout(function () { tag.hidden = true; }, 1800);
          }
        }
      });
    });
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  /* ── 실행 ── */
  async function run(ev) {
    if (ev) ev.preventDefault();
    if (state.busy) return;
    var url = ($("visUrl") || {}).value ? $("visUrl").value.trim() : "";
    var brand = ($("visBrand") || {}).value ? $("visBrand").value.trim() : "";
    if (url.length < 3 || brand.length < 2) {
      setStatus("vis.status.input", true);
      return;
    }
    var queries = ["visQ1", "visQ2", "visQ3"].map(function (id) { return ($(id) || {}).value || ""; }).filter(function (v) { return v.trim().length >= 2; });
    var competitors = ["visC1", "visC2", "visC3"].map(function (id) { return ($(id) || {}).value || ""; }).filter(function (v) { return v.trim().length >= 2; });

    state.busy = true;
    var btn = $("visRun");
    if (btn) { btn.disabled = true; btn.textContent = t("vis.running"); }
    setStatus("vis.status.running", false);

    try {
      var res = await fetch(API + "/v1/geo/visibility-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url, brandName: brand, queries: queries, competitors: competitors, business_type: state.type, lang: state.lang }),
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok) {
        setStatus(res.status === 429 ? "vis.status.ratelimit" : "vis.status.error", true);
        return;
      }
      setStatus("vis.status.done", false);
      render(data);
      var target = $("visSteps");
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      setStatus("vis.status.error", true);
    } finally {
      state.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = t("vis.run"); }
    }
  }

  function prefillFromAudit(data) {
    if (!data) return;
    state.audit = data;
    state.type = (data.input && data.input.business_type) || state.type;
    syncTypeChips();
    var url = (data.site && (data.site.final_url || data.site.url)) || (data.input && data.input.url) || "";
    var brand = data.name || (data.input && data.input.url_or_name) || "";
    if (url && $("visUrl") && !$("visUrl").value.trim()) $("visUrl").value = url;
    if (brand && $("visBrand") && !$("visBrand").value.trim()) $("visBrand").value = brand;
    if (!$("visBrand") || !$("visBrand").value.trim()) return;
    fillQueries(false);
  }

  function syncTypeChips() {
    qsa("[data-vis-type]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-vis-type") === state.type ? "true" : "false");
    });
  }

  /* ── 시작 ── */
  function init() {
    state.lang = langFromUrl();
    var form = $("visForm");
    if (!form) return;
    form.addEventListener("submit", run);
    qsa("[data-vis-type]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.type = b.getAttribute("data-vis-type") || "store";
        syncTypeChips();
        if (!state.queriesTouched) fillQueries(true);
      });
    });
    syncTypeChips();
    ["visBrand"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { fillQueries(false); });
    });
    ["visQ1", "visQ2", "visQ3"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { state.queriesTouched = true; });
    });
    var lang = $("langSelect");
    if (lang) {
      lang.addEventListener("change", function () {
        state.lang = lang.value;
        setStatus(state.statusKey, state.statusBad);
        if (state.last) render(state.last);
        else if ($("visBrand") && $("visBrand").value.trim() && !state.queriesTouched) fillQueries(true);
      });
    }
    document.addEventListener("geoaudit", function (ev) { prefillFromAudit(ev.detail); });
    if (window.geoLastAudit) prefillFromAudit(window.geoLastAudit);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
