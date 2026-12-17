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

  /* ── 렌더 ── */
  function render(data) {
    state.last = data;
    var engines = data.engines || [];
    var summary = data.summary || {};
    var html = [];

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
    var url = (data.site && (data.site.final_url || data.site.url)) || (data.input && data.input.url) || "";
    var brand = data.name || (data.input && data.input.url_or_name) || "";
    if (url && $("visUrl") && !$("visUrl").value.trim()) $("visUrl").value = url;
    if (brand && $("visBrand") && !$("visBrand").value.trim()) $("visBrand").value = brand;
    if (!$("visBrand") || !$("visBrand").value.trim()) return;
    fillQueries(false);
  }

  /* ── 시작 ── */
  function init() {
    state.lang = langFromUrl();
    var form = $("visForm");
    if (!form) return;
    form.addEventListener("submit", run);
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
