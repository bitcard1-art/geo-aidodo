/* geo.aidodo.kr — 진단 실행·리포트 렌더·자산 생성·신청. 외부 라이브러리 없음. */
(function () {
  "use strict";

  var API = String(window.AIDODO_GEO_API || window.AIDODO_API_BASE || "https://api.aidodo.kr").replace(/\/+$/, "");
  var LANGS = ["ko", "en", "ja", "vi", "zh"];
  var state = { lang: "ko", type: "store", last: null, generated: null, file: "llms_txt", busy: false };

  function $(id) { return document.getElementById(id); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return window.geoT ? window.geoT(state.lang, key) : key; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ── 언어 ── */
  function langFromUrl() {
    try {
      var p = new URLSearchParams(location.search).get("lang");
      if (p && LANGS.indexOf(p) >= 0) return p;
      var saved = localStorage.getItem("geo_lang");
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    return "ko";
  }

  function applyLang(lang) {
    state.lang = LANGS.indexOf(lang) >= 0 ? lang : "ko";
    document.documentElement.lang = state.lang;
    try { localStorage.setItem("geo_lang", state.lang); } catch (e) {}
    qsa("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v) el.textContent = v;
    });
    qsa("[data-i18n-html]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-html"));
      if (v) el.innerHTML = v;
    });
    qsa("[data-i18n-ph]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-ph"));
      if (v) el.setAttribute("placeholder", v);
    });
    qsa(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === state.lang));
    });
    if (langSelect) langSelect.value = state.lang;
    renderPlans();
    renderNextSteps(state.last ? state.last.next_steps : null, state.last ? state.last.input.business_type : state.type);
    if (state.last) renderReport(state.last);
  }

  /* ── 메뉴 ── */
  var menuBtn = $("menuBtn");
  var nav = $("nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    qsa("a", nav).forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  var langSelect = $("langSelect");
  function switchLang(lang) {
    applyLang(lang);
    try {
      var u = new URL(location.href);
      if (lang === "ko") u.searchParams.delete("lang");
      else u.searchParams.set("lang", lang);
      history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
    } catch (e) {}
  }
  if (langSelect) {
    langSelect.addEventListener("change", function () { switchLang(langSelect.value); });
  }

  qsa(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      var lang = b.getAttribute("data-lang");
      applyLang(lang);
      try {
        var u = new URL(location.href);
        if (lang === "ko") u.searchParams.delete("lang");
        else u.searchParams.set("lang", lang);
        history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
      } catch (e) {}
    });
  });

  /* ── 업종 칩 ── */
  qsa(".type-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.type = chip.getAttribute("data-type");
      qsa(".type-chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
    });
  });

  /* ── 에이전트 상태 ── */
  var AGENT_ORDER = ["tech", "extract", "questions", "content", "verify", "i18n"];
  var timers = [];

  function clearTimers() {
    timers.forEach(function (id) { clearTimeout(id); });
    timers = [];
  }

  function setAgent(id, st) {
    var el = qs('.agent[data-agent="' + id + '"]');
    if (!el) return;
    el.setAttribute("data-state", st);
    var label = el.querySelector(".agent-state");
    if (label) label.textContent = t("state." + st) || st;
  }

  function resetAgents() {
    AGENT_ORDER.forEach(function (id) { setAgent(id, "idle"); });
  }

  function animateAgents() {
    resetAgents();
    AGENT_ORDER.forEach(function (id, i) {
      timers.push(setTimeout(function () { setAgent(id, "run"); }, 120 + i * 620));
    });
  }

  function applyAgentStates(agents) {
    clearTimers();
    (agents || []).forEach(function (a) {
      setAgent(a.id, a.status === "ok" ? "ok" : a.status === "partial" ? "partial" : a.status === "skipped" ? "skipped" : "failed");
    });
  }

  /* ── 진단 ── */
  var form = $("diagForm");
  var runBtn = $("runBtn");
  var errBox = $("err");
  var waiting = $("waiting");
  var reportBody = $("reportBody");
  var runnerStatus = $("runnerStatus");

  function showError(msg) {
    if (!errBox) return;
    errBox.textContent = msg;
    errBox.classList.add("show");
  }
  function clearError() {
    if (!errBox) return;
    errBox.textContent = "";
    errBox.classList.remove("show");
  }

  async function runAudit(value) {
    if (state.busy) return;
    var q = String(value || "").trim();
    if (q.length < 2) { showError(t("err.input")); return; }
    state.busy = true;
    clearError();
    runBtn.disabled = true;
    runBtn.textContent = "…";
    waiting.textContent = t("runner.running") + "…";
    waiting.style.display = "block";
    reportBody.style.display = "none";
    runnerStatus.textContent = t("runner.running") + " · " + q;
    animateAgents();

    try {
      var res = await fetch(API + "/v1/geo/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url_or_name: q, business_type: state.type, lang: state.lang })
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok) {
        applyAgentStates([]);
        resetAgents();
        waiting.style.display = "block";
        waiting.textContent = t("report.waiting");
        runnerStatus.textContent = t("runner.failed");
        showError(res.status === 429 ? t("err.ratelimit") : (data && data.error === "url_or_name_required" ? t("err.input") : t("err.network")));
        return;
      }
      state.last = data;
      applyAgentStates(data.agents);
      waiting.style.display = "none";
      runnerStatus.textContent = t("runner.done") + " · " + (data.elapsed_ms || 0) + "ms";
      renderReport(data);
    } catch (e) {
      resetAgents();
      waiting.style.display = "block";
      waiting.textContent = t("report.waiting");
      runnerStatus.textContent = t("runner.failed");
      showError(t("err.network"));
    } finally {
      state.busy = false;
      runBtn.disabled = false;
      runBtn.textContent = t("hero.btn");
    }
  }

  function gradeText(g) {
    if (!g) return "—";
    var map = { A: "A · 우수", B: "B · 양호", C: "C · 보통", D: "D · 미흡", E: "E · 취약" };
    var en = { A: "A · strong", B: "B · good", C: "C · fair", D: "D · weak", E: "E · poor" };
    return state.lang === "ko" ? map[g] : en[g];
  }

  function renderReport(data) {
    reportBody.style.display = "block";
    var score = data.score || {};
    var value = score.value;
    var readiness = data.kamf_readiness || null;
    var grade = $("grade");
    var scoreVal = $("scoreVal");
    var ring = $("ring");

    if (value === null || value === undefined) {
      if (readiness) {
        scoreVal.textContent = String(readiness.value);
        if (ring) ring.style.background = "conic-gradient(var(--accent) " + Math.round(readiness.value * 3.6) + "deg,#E8EDF3 0deg)";
        if (grade) {
          grade.textContent = t("readiness.grade").replace("{v}", String(readiness.value)).replace("{g}", String(readiness.grade || ""));
          grade.className = "grade" + (readiness.value < 50 ? " low" : "");
        }
      } else {
        scoreVal.textContent = "—";
        if (ring) ring.style.background = "conic-gradient(#E8EDF3 0deg,#E8EDF3 360deg)";
        if (grade) { grade.textContent = t("warn.noscore"); grade.className = "grade low"; }
      }
    } else {
      scoreVal.textContent = String(value);
      if (ring) ring.style.background = "conic-gradient(var(--accent) " + Math.round(value * 3.6) + "deg,#E8EDF3 0deg)";
      if (grade) {
        grade.textContent = gradeText(score.grade);
        grade.className = "grade" + (value < 50 ? " low" : "");
      }
    }

    // 요약 줄
    var name = data.name || data.input.url_or_name;
    var summary = $("summaryLine");
    if (summary) {
      if (value === null || value === undefined) {
        summary.innerHTML = readiness
          ? esc(t("summary.kamf").replace("{name}", name).replace("{v}", String(readiness.value)).replace("{g}", String(readiness.grade || "")))
          : esc(t("summary.nourl").replace("{name}", name));
      } else {
        summary.innerHTML = esc(t("summary.score").replace("{name}", name).replace("{v}", String(value)).replace("{g}", String(score.grade || "")));
      }
    }

    // 칩 — 핵심 파일·크롤러 / KAMF 준비도
    var chips = $("scoreChips");
    if (chips) {
      var out = [];
      var tech = data.tech || {};
      function chip(label, ok, extra) {
        out.push('<span class="chip ' + (ok ? "ok" : "bad") + '">' + esc(label) + (extra ? " " + esc(extra) : "") + "</span>");
      }
      if (readiness && (value === null || value === undefined) && (data.directory_matches || []).length) {
        (readiness.items || []).forEach(function (item) {
          out.push('<span class="chip ' + (item.status === "pass" ? "ok" : "bad") + '">' + esc(t("readiness.item." + item.key)) + " " + esc(item.status === "pass" ? t("readiness.pass") : t("readiness.missing")) + "</span>");
        });
      } else {
        if (tech.robots) chip("robots.txt", tech.robots.status === "ok");
        if (tech.sitemap) chip("sitemap", tech.sitemap.status === "ok", tech.sitemap.url_count ? tech.sitemap.url_count + " URL" : "");
        if (tech.llms) chip("llms.txt", tech.llms.status === "ok");
        if (tech.llms_full) chip("llms-full", tech.llms_full.status === "ok");
        if (tech.ai_crawlers) {
          var c = tech.ai_crawlers;
          var allowed = ["GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended"].filter(function (b) { return c[b] && c[b].allowed; }).length;
          chip("AI crawler", allowed === 4, allowed + "/4");
        }
        if (tech.jsonld) chip("JSON-LD", Boolean(tech.jsonld.has_organization), (tech.jsonld.types || []).slice(0, 2).join("·"));
      }
      chips.innerHTML = out.join("");
    }

    // 검증 줄
    var verify = $("verifyLine");
    if (verify) {
      var v = (data.ai && data.ai.verify) || { fields: 0, flagged: [] };
      verify.textContent = t("verify.line").replace("{n}", String(v.fields || 0)).replace("{m}", String((v.flagged || []).length));
    }

    // 경고
    var warn = $("warnbox");
    if (warn) {
      var msg = "";
      if (data.mode === "name" && !(data.directory_matches || []).length) msg = t("warn.name");
      else if (data.site && data.site.checked && !data.site.reachable) msg = t("warn.unreachable");
      warn.textContent = msg;
      warn.style.display = msg ? "block" : "none";
    }

    renderResolution(data);
    renderReadiness(data);

    // 기술 16항목
    var techList = $("techList");
    if (techList) {
      var rows = (score.breakdown || []).map(function (b) {
        var st = b.status === "pass" ? "pass" : b.status === "partial" ? "partial" : "fail";
        var mark = st === "pass" ? "✓" : st === "partial" ? "!" : "×";
        var detail = state.lang === "ko" ? b.detail_ko : b.detail_en;
        var label = (b.label || {})[state.lang] || (b.label || {}).ko || b.key;
        return '<li class="' + st + '"><span class="ic">' + mark + "</span><span><b>" + esc(label) + "</b> <small>" + esc(detail || "") + "</small></span></li>";
      });
      techList.innerHTML = rows.join("");
    }

    // AI 이해·빠진 정보
    var und = $("aiUnderstanding");
    if (und) und.textContent = (data.ai && data.ai.understanding) || "";
    var missing = $("missingList");
    if (missing) {
      missing.innerHTML = ((data.ai && data.ai.missing_info) || []).map(function (m) {
        return '<li class="partial"><span class="ic">!</span><span>' + esc(m) + "</span></li>";
      }).join("");
    }

    // 질문
    var ql = $("qList");
    if (ql) {
      ql.innerHTML = ((data.ai && data.ai.questions) || []).map(function (q) {
        return "<li><b>" + esc(q.question) + "</b><span>" + esc(q.draft || "—") + "</span></li>";
      }).join("");
    }

    // 처방
    var pr = $("prList");
    if (pr) {
      pr.innerHTML = ((data.ai && data.ai.prescription) || []).map(function (p) {
        return "<li><b>" + esc(p.issue || "") + "</b><span>" + esc(p.action || "") + (p.expected ? " · " + esc(p.expected) : "") + "</span></li>";
      }).join("");
    }

    // 다음 단계
    renderNextSteps(data.next_steps, (data.input && data.input.business_type) || state.type);

    // 레이더
    var rs = $("radarScore");
    if (rs) rs.innerHTML = (value === null || value === undefined ? "—" : String(value)) + "<small>/100</small>";
    var r1 = $("radar1"), r2 = $("radar2"), r3 = $("radar3");
    if (tech) {
      if (r1) { r1.textContent = tech.robots && tech.robots.status === "ok" ? "✓" : "×"; r1.className = tech.robots && tech.robots.status === "ok" ? "ok" : "no"; }
      if (r2) { var f = (tech.llms && tech.llms.status === "ok" ? 1 : 0) + (tech.jsonld && tech.jsonld.has_organization ? 1 : 0); r2.textContent = f === 2 ? "✓" : f === 1 ? "1/2" : "×"; r2.className = f === 2 ? "ok" : "no"; }
    }
    if (r3) { var n = ((data.ai && data.ai.questions) || []).length; r3.textContent = n ? n + "/5" : "×"; r3.className = n ? "ok" : "no"; }

    // 생성기 초기화
    state.generated = null;
    var genBody = $("genBody");
    if (genBody) genBody.hidden = true;
  }

  /* ── 이름 진단: 찾은 공식 홈페이지 · KAMF 매장 카드 ── */
  function renderResolution(data) {
    var box = $("foundBox");
    if (!box) return;
    var res = data.resolution || null;
    var dirs = data.directory_matches || [];
    var html = "";

    if (res && res.matched && res.website) {
      var src = res.source || "";
      html += '<div class="found-card db">' +
        '<p class="found-k">' + esc(t("found.dbTitle")) + "</p>" +
        '<p class="found-main"><a href="' + esc(res.website) + '" target="_blank" rel="noopener">' + esc(res.website) + "</a></p>" +
        '<p class="found-sub">' + esc(src) + (res.name ? " · " + esc(res.name) : "") + "</p>" +
        "</div>";
    }

    if (dirs.length) {
      var area = (data.registry && data.registry.directory && data.registry.directory.area) || "";
      html += '<div class="found-head"><p class="found-k">' + esc(t("found.storeTitle")) + "</p>" +
        (area ? '<span class="found-sub">' + esc(area) + "</span>" : "") +
        (dirs.length > 1 ? '<span class="found-more">' + esc(t("found.count").replace("{n}", String(dirs.length))) + "</span>" : "") +
        '</div><div class="found-grid">';
      html += dirs.slice(0, 3).map(function (s) {
        var consent = s.consent || {};
        var consentBadge = consent.registered
          ? '<span class="badge ok">' + esc(t("found.consentYes")) + "</span>"
          : consent.checked === false
            ? '<span class="badge unknown">' + esc(t("found.consentUnknown")) + "</span>"
            : '<span class="badge no">' + esc(t("found.consentNo")) + "</span>";
        var siteBadge = s.website
          ? '<span class="badge ok">' + esc(t("found.siteYes")) + "</span>"
          : '<span class="badge no">' + esc(t("found.siteNo")) + "</span>";
        var rows = "";
        if (s.address) rows += '<p class="found-row"><span>' + esc(t("found.address")) + "</span><span>" + esc(s.address) + "</span></p>";
        if (s.category) rows += '<p class="found-row"><span>' + esc(t("found.category")) + "</span><span>" + esc(s.category) + "</span></p>";
        if (s.dong || s.area) rows += '<p class="found-row"><span>' + esc(t("found.region")) + "</span><span>" + esc([s.dong, s.area].filter(Boolean).join(" · ")) + "</span></p>";
        return '<article class="found-card store">' +
          '<p class="found-name">' + esc(s.store_name || "") + '<span class="badge ok">' + esc(t("found.kamf")) + "</span></p>" +
          rows +
          '<div class="found-tags">' + consentBadge + siteBadge + "</div>" +
          (s.kamf_url ? '<a class="found-link" href="' + esc(s.kamf_url) + '" target="_blank" rel="noopener">' + esc(t("found.open")) + "</a>" : "") +
          "</article>";
      }).join("");
      html += "</div>";
    }

    if (!html && res && res.matched === false) {
      var note = state.lang === "ko" ? res.directory_note_ko || res.message_ko : res.directory_note_en || res.message_en;
      html += '<div class="found-card none"><p class="found-k">' + esc(t("found.noneTitle")) + "</p>" +
        (note ? '<p class="found-sub">' + esc(note) + "</p>" : "") + "</div>";
    }

    box.innerHTML = html;
    box.hidden = !html;
  }

  function renderReadiness(data) {
    var panel = $("readinessPanel");
    var r = data.kamf_readiness;
    if (!panel) return;
    if (!r || !(r.items || []).length) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    var score = $("readinessScore");
    if (score) score.innerHTML = esc(String(r.value)) + "<small>/100 · " + esc(String(r.grade || "")) + "</small>";
    var list = $("readinessList");
    if (list) {
      list.innerHTML = (r.items || []).map(function (item) {
        var pass = item.status === "pass";
        var detail = state.lang === "ko" ? item.detail_ko : item.detail_en;
        return '<li class="' + (pass ? "pass" : "fail") + '"><span class="ic">' + (pass ? "✓" : "×") + "</span><span><b>" +
          esc(t("readiness.item." + item.key)) + "</b><small>" + esc(detail || "") + "</small></span></li>";
      }).join("");
    }
  }

  /* ── 다음 단계 ── */
  function renderNextSteps(steps, type) {
    var box = $("nextSteps");
    if (!box) return;
    var list = steps && steps.length ? steps : [];
    if (!list.length) {
      box.innerHTML = '<p class="note">' + esc(t("connect.empty")) + "</p>";
      return;
    }
    box.innerHTML = list.slice(0, 3).map(function (s, i) {
      var label = state.lang === "ko" ? s.label_ko : s.label_en;
      var host = String(s.url || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
      return '<div class="fcard"><p class="k">0' + (i + 1) + " · " + esc(s.platform.toUpperCase()) + "</p><h3>" + esc(label) +
        '</h3><p class="note">' + esc(host) + '</p><a href="' + esc(s.url) + '">' + esc(host) + " →</a></div>";
    }).join("");
  }

  /* ── 자산 생성 ── */
  var genBtn = $("genBtn");
  if (genBtn) {
    genBtn.addEventListener("click", async function () {
      if (!state.last) { alert(t("gen.need")); return; }
      var d = state.last;
      genBtn.disabled = true;
      genBtn.textContent = "…";
      try {
        var res = await fetch(API + "/v1/geo/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            url: (d.site && d.site.final_url) || null,
            business_name: d.name || d.input.url_or_name,
            summary: (d.facts && d.facts.description) || ((d.ai && d.ai.understanding) || "").slice(0, 400),
            category: (d.facts && d.facts.service_hints && d.facts.service_hints[0]) || "",
            lang: state.lang
          })
        });
        var data = await res.json().catch(function () { return null; });
        if (!res.ok || !data || !data.files) { alert(t("err.network")); return; }
        state.generated = data;
        state.file = "llms_txt";
        qsa(".gen-tab").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-file") === state.file)); });
        $("genBody").hidden = false;
        $("genCode").textContent = data.files[state.file].content;
        var note = $("genNote");
        if (note) note.textContent = (data.notes && data.notes[0]) || "";
      } catch (e) {
        alert(t("err.network"));
      } finally {
        genBtn.disabled = false;
        genBtn.textContent = t("gen.btn");
      }
    });
  }

  qsa(".gen-tab").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!state.generated) return;
      state.file = b.getAttribute("data-file");
      qsa(".gen-tab").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      $("genCode").textContent = state.generated.files[state.file].content;
    });
  });

  var copyBtn = $("copyBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async function () {
      if (!state.generated) return;
      var text = state.generated.files[state.file].content;
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = t("gen.copied");
        setTimeout(function () { copyBtn.textContent = t("gen.copy"); }, 1800);
      } catch (e) {
        alert(t("gen.copyfail"));
      }
    });
  }

  var downloadBtn = $("downloadBtn");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      if (!state.generated) return;
      var file = state.generated.files[state.file];
      var blob = new Blob([file.content], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    });
  }

  /* ── 요금 ── */
  var PLANS = [
    { id: "free", price: 0, period: "once", hot: false },
    { id: "store", price: 29900, period: "month", hot: true },
    { id: "expert", price: 59000, period: "month", hot: false },
    { id: "basic", price: 290000, period: "month", hot: false },
    { id: "enterprise", price: null, period: "consult", hot: false }
  ];

  function won(n) {
    if (n === 0) return state.lang === "ko" ? "0원" : "Free";
    var s = n.toLocaleString("en-US");
    return state.lang === "ko" ? s + "원" : "KRW " + s;
  }

  function renderPlans() {
    var grid = $("plansGrid");
    if (!grid) return;
    grid.innerHTML = PLANS.map(function (p) {
      var name = t("plan." + p.id + ".name");
      var features = t("plan." + p.id + ".f") || [];
      if (typeof features === "string") features = [features];
      var periodKey = p.period === "month" ? "plans.month" : p.period === "once" ? "plans.once" : "plans.consult";
      var priceLine = p.price === null ? t("plans.consult") : won(p.price);
      var period = p.period === "once" ? " · " + t("plans.once") : p.price !== null ? " / " + t(periodKey) : "";
      return '<article class="plan' + (p.hot ? " hot" : "") + '">' +
        '<p class="plan-k">' + esc(p.id.toUpperCase()) + "</p>" +
        "<h3>" + esc(name) + "</h3>" +
        '<p class="price">' + esc(priceLine) + "<small>" + esc(period) + "</small></p>" +
        "<ul>" + features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
        '<button class="btn ' + (p.hot ? "btn-primary" : "btn-ghost") + '" type="button" data-apply="' + p.id + '">' + esc(t("plans.apply")) + "</button>" +
        "</article>";
    }).join("");
    qsa("[data-apply]", grid).forEach(function (b) {
      b.addEventListener("click", function () { openApply(b.getAttribute("data-apply")); });
    });
  }

  /* ── 신청 ── */
  var dialog = $("applyDialog");
  function openApply(planId) {
    if (!dialog) return;
    $("fPlan").value = planId;
    $("applyPlanName").textContent = t("plan." + planId + ".name");
    var msg = $("applyMsg");
    msg.className = "apply-msg";
    msg.textContent = "";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  var closeBtn = $("applyClose");
  if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });

  var applyForm = $("applyForm");
  if (applyForm) {
    applyForm.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var msg = $("applyMsg");
      var company = $("fCompany").value.trim();
      var email = $("fEmail").value.trim();
      var consent = $("fConsent").checked;
      if (!company || !email || !consent) {
        msg.className = "apply-msg bad";
        msg.textContent = t("apply.required");
        return;
      }
      var btn = $("applySubmit");
      btn.disabled = true;
      btn.textContent = t("apply.sending");
      try {
        var res = await fetch(API + "/v1/geo/lead", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            plan: $("fPlan").value,
            company: company,
            name: $("fName").value.trim(),
            email: email,
            phone: $("fPhone").value.trim(),
            message: $("fMsg").value.trim(),
            lang: state.lang,
            consent: true
          })
        });
        if (!res.ok) throw new Error("bad");
        msg.className = "apply-msg ok";
        msg.textContent = t("apply.ok");
        applyForm.reset();
        $("fPlan").value = "";
      } catch (e) {
        msg.className = "apply-msg bad";
        msg.textContent = t("apply.bad");
      } finally {
        btn.disabled = false;
        btn.textContent = t("apply.submit");
      }
    });
  }

  /* ── 시작 ── */
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      runAudit($("q").value);
    });
  }
  qsa("[data-i18n]").forEach(function (el) { if (!el.textContent.trim()) el.textContent = t(el.getAttribute("data-i18n")); });
  applyLang(langFromUrl());
})();
