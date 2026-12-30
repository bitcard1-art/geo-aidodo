/* geo.aidodo.kr — 진단 실행·리포트 렌더·자산 생성·신청. 외부 라이브러리 없음. */
(function () {
  "use strict";

  var API = String(window.AIDODO_GEO_API || window.AIDODO_API_BASE || "https://api.aidodo.kr").replace(/\/+$/, "");
  var LANGS = ["ko", "en", "ja", "vi", "zh"];
  var state = {
    lang: "ko", type: "company", last: null, generated: null, file: "llms_txt", busy: false,
    candidates: [], candidateQuery: "", picked: null, areas: null, sampleShown: false,
    rhead: { mode: "idle", target: "", url: "", at: null, elapsed: null }
  };

  function $(id) { return document.getElementById(id); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return window.geoT ? window.geoT(state.lang, key) : key; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ── 2026-12-26 — 실측 대상(업체명·도메인·URL) 판별 · 리포트 제목/배지/대상 URL 표시 ── */
  function isUrlLike(s) {
    var v = String(s || "").trim();
    return /^https?:\/\//i.test(v) || /^[a-z0-9-]+(\.[a-z0-9-]+)+([\/?#]|$)/i.test(v);
  }
  function urlFromQuery(q) {
    var v = String(q || "").trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    if (isUrlLike(v)) return "https://" + v;
    return "";
  }
  function targetFromQuery(q) {
    var v = String(q || "").trim();
    if (!v) return "";
    if (isUrlLike(v)) {
      try {
        var u = new URL(urlFromQuery(v));
        var path = u.pathname.replace(/\/+$/, "");
        var host = u.hostname.replace(/^www\./, "");
        return (host + path).slice(0, 80) || v;
      } catch (e) { return v; }
    }
    return v;
  }
  function fmtLocalTime(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    function p(n) { return n < 10 ? "0" + n : String(n); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function isNoUrlResult(data) {
    if (!data) return false;
    if (data.mode === "name") return true;
    if (!data.site || !data.site.checked) return true;
    return false;
  }
  function paintReportHeading() {
    var titleEl = $("reportTitle");
    if (!titleEl) return;
    var box = $("reportTarget");
    var badge = $("reportBadge");
    var line = $("reportTargetLine");
    var h = state.rhead || { mode: "idle" };
    function tt(key) { return window.geoT ? window.geoT(state.lang, key) : key; }
    if (!h.mode || h.mode === "idle") {
      titleEl.textContent = tt("report.h2");
      if (box) box.hidden = true;
      return;
    }
    var key = h.mode === "running" ? "report.h2.running" : h.mode === "nourl" ? "report.h2.nourl" : "report.h2.done";
    titleEl.textContent = tt(key).replace("{target}", h.target || "");
    if (box) box.hidden = false;
    if (badge) {
      badge.textContent = tt("rt.badge." + h.mode);
      badge.className = "rt-badge" + (h.mode === "running" ? " run" : h.mode === "nourl" ? " nourl" : "");
    }
    if (line) {
      var txt = "";
      if (h.mode === "done") {
        var sec = (h.elapsed === null || h.elapsed === undefined || isNaN(Number(h.elapsed))) ? "—" : (Math.round(Number(h.elapsed) / 100) / 10).toFixed(1);
        txt = tt("rt.line.done").replace("{url}", h.url || "—").replace("{time}", fmtLocalTime(h.at)).replace("{sec}", sec);
      } else if (h.mode === "running") {
        txt = h.url ? tt("rt.line.running").replace("{url}", h.url) : tt("rt.line.input").replace("{name}", h.target || "");
      } else {
        txt = tt("rt.line.nourl").replace("{name}", h.target || "");
      }
      line.textContent = txt;
    }
  }
  function setReportHeading(mode, info) {
    info = info || {};
    state.rhead = {
      mode: mode || "idle",
      target: info.target || "",
      url: info.url || "",
      at: info.at || null,
      elapsed: (info.elapsed === null || info.elapsed === undefined) ? null : info.elapsed
    };
    paintReportHeading();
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
    qsa("[data-i18n-alt]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-alt"));
      if (v) el.setAttribute("alt", v);
    });
    qsa("[data-i18n-aria]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n-aria"));
      if (v) el.setAttribute("aria-label", v);
    });
    if (langSelect) langSelect.value = state.lang;
    /* 하단 공식 정보 — 영문 화면에서는 한국어 조각을 숨기고 이미 있는 English 조각만 보여 준다(2026-12-19) */
    qsa(".aidodo-official [data-ko-part]").forEach(function (el) { el.hidden = state.lang === "en"; });
    syncAccountLinks();
    if (state.candidates.length >= 2) renderPicker(state.candidates, state.candidateQuery, state.picked);
    renderNextSteps(state.last ? state.last.next_steps : null, state.last ? state.last.input.business_type : state.type);
    if (state.last && !(state.rhead && state.rhead.mode === "running")) renderReport(state.last);
    paintReportHeading();
    paintUni();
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

  /* ── 2026-12-26 — 종합 진단: ① 기술 점수(A축) + ② 인용 시험(C축) 두 카드 ──
     상단 [무료 종합 진단 시작] 한 번으로 1단계 기술 점수 → 2단계 AI 인용 시험을 이어서 실행하고
     리포트 맨 위에 두 결과를 분리해 보여 준다. 미측정은 0점으로 뭉개지 않는다. */
  var uni = { active: false, step: null, a: null, c: null, t0: null, timer: null };
  var UNI_ENGINES = ["gemini", "openai", "perplexity", "claude"];
  var UNI_ENG_SHORT = { gemini: "Gemini", openai: "ChatGPT", perplexity: "Perplexity", claude: "Claude" };

  /* 2026-12-30 — 2단계 AI 인용 시험은 실제 30~40초 걸린다. "시험 중…"이 멈춘 것처럼 보이지 않게 1초마다 경과 초를 센다. */
  function uniStopTimer() { if (uni.timer) { clearInterval(uni.timer); uni.timer = null; } }
  function uniElapsedSec() { return uni.t0 ? Math.max(0, Math.floor((Date.now() - uni.t0) / 1000)) : 0; }
  function uniElapsedText() {
    var tmpl = t("uni.elapsed");
    return String(tmpl).replace(/\{n\}/g, String(uniElapsedSec()));
  }
  function uniReset() { uniStopTimer(); uni.active = true; uni.step = null; uni.a = null; uni.c = null; uni.t0 = null; }
  function uniHide() {
    uni.active = false;
    var box = $("uniSummary");
    if (box) box.hidden = true;
  }

  /* 인용 시험 응답(engine 별 cited) → ② 카드 값. 실제 실측 엔진만 분모(최대 4). 미측정은 0점 아님. */
  function summarizeCitation(data) {
    var engines = (data && data.engines) || [];
    var byKey = {};
    engines.forEach(function (e) { if (e && e.engine) byKey[e.engine] = e; });
    var rows = UNI_ENGINES.map(function (k) {
      var e = byKey[k] || {};
      return { key: k, label: UNI_ENG_SHORT[k], status: e.status || "not_measured", cited: e.cited === true };
    });
    var measured = rows.filter(function (r) { return r.status === "measured"; });
    if (!measured.length) return { state: "unmeasured", noteKey: "uni.c.noteError", rows: rows };
    var cited = measured.filter(function (r) { return r.cited; });
    return {
      state: "measured",
      cited: cited.length,
      denom: measured.length,
      excluded: UNI_ENGINES.length - measured.length,
      rows: rows
    };
  }

  function paintUni() {
    var box = $("uniSummary");
    if (!box) return;
    if (!uni.active) { box.hidden = true; return; }
    box.hidden = false;

    var stepEl = $("uniStep"), stepTx = $("uniStepText");
    var testing = Boolean(uni.active && uni.c && uni.c.state === "testing" && uni.step === "uni.step2");
    if (!testing) { uniStopTimer(); uni.t0 = null; }
    else if (!uni.t0) { uni.t0 = Date.now(); }
    if (stepEl) stepEl.classList.toggle("run", uni.step === "uni.step1" || uni.step === "uni.step2");
    if (stepTx) stepTx.innerHTML = uni.step ? (esc(t(uni.step)) + (testing ? ' · <span style="white-space:nowrap">' + esc(uniElapsedText()) + "</span>" : "")) : "";
    if (testing && !uni.timer) {
      uni.timer = setInterval(function () {
        if (!uni.active || !uni.c || uni.c.state !== "testing" || uni.step !== "uni.step2") { uniStopTimer(); return; }
        paintUni();
      }, 1000);
    }

    /* ① 기술 점수 (A축) */
    var A = uni.a || { state: "wait" };
    var cardA = $("uniCardA"), aVal = $("uniAValue"), aUnit = $("uniAUnit"), aGrade = $("uniAGrade"), aNote = $("uniANote");
    if (cardA) cardA.className = "uni-card uni-a " + (A.state === "measured" ? "is-ok" : A.state === "measuring" ? "is-wait is-test" : "is-un");
    if (aVal) aVal.textContent = A.state === "measured" ? String(A.value) : A.state === "measuring" ? t("uni.a.measuring") : t("uni.unmeasured");
    if (aUnit) aUnit.hidden = A.state !== "measured";
    if (aGrade) {
      aGrade.hidden = !(A.state === "measured" && A.grade);
      aGrade.textContent = A.state === "measured" && A.grade ? String(A.grade) : "";
    }
    if (aNote) {
      var an = A.state === "unmeasured" ? t("uni.a.noteUnmeasured") : "";
      aNote.hidden = !an;
      aNote.textContent = an;
    }

    /* ② 인용 시험 (C축) */
    var C = uni.c || { state: "wait" };
    var cardC = $("uniCardC"), cVal = $("uniCValue"), cUnit = $("uniCUnit"), cState = $("uniCState"), cChips = $("uniCChips"), cNote = $("uniCNote"), cDetail = $("uniCDetail");
    if (cardC) cardC.className = "uni-card uni-c " + (C.state === "measured" ? "is-ok" : C.state === "testing" ? "is-test" : C.state === "unmeasured" ? "is-un" : "is-wait");
    if (cVal) {
      cVal.textContent = C.state === "measured"
        ? String(C.cited) + " / " + String(C.denom)
        : C.state === "testing" ? t("uni.c.testing") + " (" + uniElapsedText() + ")"
        : C.state === "unmeasured" ? t("uni.c.unmeasured")
        : t("uni.c.wait");
    }
    if (cUnit) { cUnit.hidden = C.state !== "measured"; cUnit.textContent = t("uni.c.unit"); }
    if (cState) {
      if (C.state === "measured") { cState.hidden = false; cState.textContent = t("uni.c.measuredTag").replace("{n}", String(C.denom)); }
      else { cState.hidden = true; cState.textContent = ""; }
    }
    if (cChips) {
      if (C.state === "measured" && C.rows) {
        cChips.hidden = false;
        cChips.innerHTML = C.rows.map(function (r) {
          if (r.status === "measured") {
            return '<li class="' + (r.cited ? "ok" : "no") + '">' + esc(r.label) + " " + (r.cited ? "✓" : "✗") + "</li>";
          }
          return '<li class="wait">' + esc(r.label) + " · " + esc(t("uni.c.rowUnmeasured")) + "</li>";
        }).join("");
      } else {
        cChips.hidden = true;
        cChips.innerHTML = "";
      }
    }
    if (cNote) {
      var note = "";
      if (C.state === "unmeasured" && C.noteKey) note = t(C.noteKey);
      else if (C.state === "measured" && C.excluded > 0) note = t("uni.c.excludedNote").replace("{n}", String(C.excluded));
      cNote.hidden = !note;
      cNote.textContent = note;
    }
    if (cDetail) cDetail.hidden = C.state !== "measured";
  }

  /* 진단(1단계)이 끝난 뒤 2단계 AI 인용 시험을 자동으로 이어서 실행한다.
     URL 이 없으면: 매장(store)은 상호만으로 KAMF 실측 가능 → 실행, 기업·전문가는 URL 이 필요하니 정직하게 미측정. */
  function uniChainAfterAudit(data) {
    if (!uni.active) return;
    var noUrl = isNoUrlResult(data);
    var brand = String((data && data.name) || "").trim() || String((data.input && data.input.url_or_name) || "").trim();
    var type = (data.input && data.input.business_type) || state.type;
    var hasUrl = !noUrl && Boolean((data.site && (data.site.final_url || data.site.url)) || urlFromQuery(data.input && data.input.url_or_name));
    var canRun = Boolean(window.geoVisibility && window.geoVisibility.runFromAudit) && brand.length >= 2 && (hasUrl || type === "store");
    if (!canRun) {
      uni.c = { state: "unmeasured", noteKey: hasUrl ? "uni.c.noteError" : "uni.c.noteNourl" };
      uni.step = hasUrl ? "uni.done" : "uni.donePartial";
      paintUni();
      return;
    }
    uni.step = "uni.step2";
    uni.c = { state: "testing" };
    paintUni();
    if (runnerStatus) runnerStatus.textContent = t("uni.step2") + " · " + brand;
    try {
      window.geoVisibility.runFromAudit(data);
    } catch (e) {
      uni.c = { state: "unmeasured", noteKey: "uni.c.noteError" };
      uni.step = "uni.done";
      paintUni();
    }
  }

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

  async function runAudit(value, opts) {
    opts = opts || {};
    if (state.busy) return;
    var q = String(value || "").trim();
    if (q.length < 2) { showError(t("err.input")); return; }
    var businessType = opts.type || state.type;
    var picked = opts.picked || null;
    state.busy = true;
    clearError();
    setGeoSampleUI(false);
    if (!picked) { hidePicker(); hideAreaBox(); state.candidates = []; state.picked = null; }
    runBtn.disabled = true;
    runBtn.textContent = "…";
    waiting.textContent = (picked ? t("pick.runTitle").replace("{name}", picked.name) : t("runner.running")) + "…";
    waiting.style.display = picked && state.candidates.length >= 2 ? "none" : "block";
    if (picked) markPicked(picked.key);
    if (!picked) reportBody.style.display = "none";
    var nbStart = $("noUrlBox");
    if (nbStart) nbStart.hidden = true;
    /* 1단계: 기술 점수 측정 시작 — 요약 카드도 진행 상태로 */
    uniReset();
    uni.step = "uni.step1";
    uni.a = { state: "measuring" };
    uni.c = { state: "wait" };
    paintUni();
    runnerStatus.textContent = t("uni.step1") + " · " + (picked ? picked.name : q);
    animateAgents();
    /* 2026-12-26 — 진단 시작 즉시 대상 제목을 띄우고 실측 진행·리포트 영역으로 자동 스크롤 */
    setReportHeading("running", {
      target: picked ? (picked.name || targetFromQuery(q)) : targetFromQuery(q),
      url: picked ? (picked.website || "") : urlFromQuery(q)
    });
    scrollToDiagTop();

    try {
      var res = await fetch(API + "/v1/geo/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url_or_name: q, business_type: businessType, lang: state.lang })
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok) {
        applyAgentStates([]);
        resetAgents();
        uniHide();
        waiting.style.display = "block";
        waiting.textContent = t("report.waiting");
        runnerStatus.textContent = t("runner.failed");
        setReportHeading("idle");
        showError(res.status === 429 ? t("err.ratelimit") : (data && data.error === "url_or_name_required" ? t("err.input") : t("err.network")));
        return;
      }
      state.last = data;
      state.picked = picked;
      // AI별 인용 시험(#visibility) 폼이 진단 결과의 주소·상호를 이어받는다.
      try { document.dispatchEvent(new CustomEvent("geoaudit", { detail: data })); } catch (e) {}
      applyAgentStates(data.agents);
      runnerStatus.textContent = t("runner.done") + " · " + (data.elapsed_ms || 0) + "ms";

      /* ① 기술 점수(A축) 카드 — 실측값만. 주소 없음·미측정은 0점 아님 */
      var axA = (data.axes && data.axes.axis_a_technical) || null;
      var aNum = axA && typeof axA.value === "number" ? axA.value : (data.score && typeof data.score.value === "number" ? data.score.value : null);
      var aGr = axA && axA.grade ? axA.grade : (data.score && data.score.grade ? data.score.grade : "");
      var aOk = aNum !== null && !(axA && axA.measured === false) && !isNoUrlResult(data);
      uni.a = aOk ? { state: "measured", value: aNum, grade: aGr } : { state: "unmeasured" };
      uni.step = "uni.step2";
      paintUni();

      if (picked) {
        // 후보를 고른 경우 — 목록은 그대로 두고 그 대상의 리포트를 펼친다.
        waiting.style.display = "none";
        hideAreaBox();
        renderReport(data);
        scrollToReport();
        uniChainAfterAudit(data);
        return;
      }

      var list = buildCandidates(data);
      state.candidates = list;
      state.candidateQuery = q;

      if (list.length >= 2) {
        // 2곳 이상이면 바로 한 곳으로 끝내지 않고 고르게 한다.
        uniHide();
        hideAreaBox();
        waiting.style.display = "none";
        reportBody.style.display = "none";
        renderPicker(list, q, null);
        runnerStatus.textContent = t("pick.status").replace("{n}", String(list.length));
      } else {
        hidePicker();
        waiting.style.display = "none";
        renderReport(data);
        /* URL이 없어 실제 페이지를 측정 못 한 경우: 결과 상단 안내 + 그 자리에서 URL·지역 재검색 */
        if (isNoUrlResult(data)) showAreaBox(q);
        else hideAreaBox();
        uniChainAfterAudit(data);
      }
    } catch (e) {
      resetAgents();
      uniHide();
      waiting.style.display = "block";
      waiting.textContent = t("report.waiting");
      runnerStatus.textContent = t("runner.failed");
      setReportHeading("idle");
      showError(t("err.network"));
    } finally {
      state.busy = false;
      runBtn.disabled = false;
      runBtn.textContent = t("hero.btn");
    }
  }

  /* ── 상호명 검색: 후보 목록 만들기 ──
     기업(공식 도메인 목록·기업 DB) + KAMF 디렉토리 매장을 한 목록으로 모은다.
     같은 이름·주소는 한 번만. 홈페이지가 확인된 기업만 URL을 싣는다. */
  function buildCandidates(data) {
    var out = [];
    var seen = {};
    function add(c) {
      var name = String(c.name || "").trim();
      if (!name) return;
      var key = (name + "|" + (c.address || c.area || "") + "|" + (c.website || "")).toLowerCase();
      if (seen[key]) return;
      seen[key] = 1;
      c.key = out.length;
      c.name = name;
      out.push(c);
    }
    var res = data.resolution || null;
    if (res && res.matched && res.kind === "company" && res.website) {
      add({ kind: "company", name: res.name || res.website, website: res.website, category: res.industry, area: res.region, source: res.source });
    }
    var reg = data.registry || {};
    var companies = (reg.companies && reg.companies.matches) || [];
    companies.forEach(function (c) {
      add({
        kind: "company",
        name: c.company_name,
        website: c.website && /^https?:\/\//i.test(c.website) ? c.website : null,
        category: c.industry,
        area: c.region,
        source: reg.companies && reg.companies.source
      });
    });
    (data.directory_matches || []).forEach(function (s) {
      add({
        kind: "store",
        name: s.store_name,
        branch: s.branch || null,
        address: s.address || null,
        area: s.area || null,
        dong: s.dong || null,
        category: s.category || null,
        website: s.website || null,
        kamf_url: s.kamf_url || null,
        registered: Boolean(s.kamf_registered),
        consent: s.consent || null,
        source: s.source || null
      });
    });
    return out;
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return String(url || ""); }
  }

  function pickCard(c, selected) {
    var isStore = c.kind === "store";
    var stateBadges = "";
    if (isStore) {
      stateBadges += c.website
        ? '<span class="badge ok">' + esc(t("pick.siteYes")) + "</span>"
        : '<span class="badge no">' + esc(t("pick.siteNo")) + "</span>";
      if (c.registered) stateBadges += '<span class="badge ok">' + esc(t("found.kamf")) + "</span>";
      var consent = c.consent || {};
      stateBadges += consent.registered
        ? '<span class="badge ok">' + esc(t("found.consentYes")) + "</span>"
        : consent.checked === false
          ? '<span class="badge unknown">' + esc(t("found.consentUnknown")) + "</span>"
          : '<span class="badge unknown">' + esc(t("found.consentNo")) + "</span>";
    } else {
      stateBadges += c.website
        ? '<span class="badge ok">' + esc(t("pick.siteYes")) + "</span>"
        : '<span class="badge unknown">' + esc(t("pick.siteUnknown")) + "</span>";
    }

    var rows = "";
    if (c.address) rows += '<p class="pick-row"><span>' + esc(t("pick.address")) + "</span><span>" + esc(c.address) + "</span></p>";
    if (!c.address && c.area) rows += '<p class="pick-row"><span>' + esc(t("pick.area")) + "</span><span>" + esc(c.area) + "</span></p>";
    if (c.category) rows += '<p class="pick-row"><span>' + esc(t("pick.category")) + "</span><span>" + esc(c.category) + "</span></p>";
    if (c.website) {
      rows += '<p class="pick-row"><span>' + esc(t("pick.domain")) + '</span><span><a href="' + esc(c.website) + '" target="_blank" rel="noopener">' + esc(hostOf(c.website)) + "</a></span></p>";
    } else if (c.kamf_url) {
      rows += '<p class="pick-row"><span>' + esc(t("pick.domain")) + '</span><span>' + esc(t("pick.noDomain")) + "</span></p>";
    }

    var note = !isStore || c.website ? "" : '<p class="pick-note">' + esc(t("pick.noSiteNote")) + "</p>";
    var btnLabel = selected ? t("pick.btnOn") : t("pick.btn");
    return '<article class="pick-card" data-key="' + c.key + '"' + (selected ? ' data-on="1"' : "") + ">" +
      '<div class="pick-top"><span class="pick-badge' + (isStore ? "" : " company") + '">' + esc(isStore ? t("pick.store") : t("pick.company")) + "</span>" +
      (c.dong ? '<span class="pick-dong">' + esc(c.dong) + "</span>" : "") + "</div>" +
      '<p class="pick-name">' + esc(c.name) + "</p>" + rows +
      '<div class="pick-state">' + stateBadges + "</div>" + note +
      '<button class="btn ' + (selected ? "btn-dark" : "btn-primary") + ' btn-sm pick-btn" type="button" data-pick="' + c.key + '">' + esc(btnLabel) + "</button>" +
      "</article>";
  }

  function renderPicker(list, query, selected) {
    var box = $("pickBox");
    if (!box) return;
    var title = $("pickTitle");
    var sub = $("pickSub");
    if (title) title.textContent = t("pick.title").replace("{n}", String(list.length));
    if (sub) {
      var area = (list[0] && list[0].area) || "";
      sub.textContent = t("pick.sub").replace("{q}", query || "").replace("{area}", area);
    }
    var grid = $("pickGrid");
    if (grid) {
      grid.innerHTML = list.map(function (c) { return pickCard(c, Boolean(selected && selected.key === c.key)); }).join("");
      qsa("[data-pick]", grid).forEach(function (b) {
        b.addEventListener("click", function () { pickCandidate(Number(b.getAttribute("data-pick"))); });
      });
    }
    var more = $("pickMore");
    if (more) {
      more.hidden = false;
      more.textContent = t("pick.more");
    }
    box.hidden = false;
  }

  function hidePicker() {
    var box = $("pickBox");
    if (!box) return;
    box.hidden = true;
    var grid = $("pickGrid");
    if (grid) grid.innerHTML = "";
    var more = $("pickMore");
    if (more) { more.hidden = true; more.textContent = ""; }
  }

  function markPicked(key) {
    var list = state.candidates || [];
    var sel = list.filter(function (c) { return c.key === key; })[0] || null;
    if (list.length >= 2) {
      renderPicker(list, state.candidateQuery, sel);
      return;
    }
    qsa("#pickGrid .pick-card").forEach(function (el) {
      el.setAttribute("data-on", String(Number(el.getAttribute("data-key")) === key));
    });
  }

  function scrollIntoTop(el) {
    if (!el) return;
    try { el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    catch (e) { window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80)); }
  }
  function scrollToReport() { scrollIntoTop(reportBody); }
  function scrollToDiagTop() { scrollIntoTop($("report")); }

  /* 후보를 API 검색어로 — 홈페이지가 있으면 그 주소, 없으면 '시·군·구 + 상호'.
     API 는 지역 이름(시·군·구·도시)이 들어 있을 때 그 지역 파일만 읽으므로, 시·도는 빼고 시·군·구만 붙인다. */
  function targetQuery(c) {
    if (c.website) return c.website;
    var area = String(c.area || "").trim();
    var token = area ? area.split(/\s+/).pop() : "";
    return ((token || "") + " " + c.name).trim();
  }

  function pickCandidate(key) {
    var c = (state.candidates || []).filter(function (x) { return x.key === key; })[0];
    if (!c || state.busy) return;
    runAudit(targetQuery(c), { type: c.kind === "store" ? "store" : "company", picked: c });
  }

  /* ── 이름만으로 못 찾았을 때: 지역(시·군·구) 고르기 ── */
  var areaBox = $("areaBox");
  var areaSido = $("areaSido");
  var areaSigungu = $("areaSigungu");
  var areaBtn = $("areaBtn");
  var areaNote = $("areaNote");

  function loadAreas() {
    if (state.areas) return Promise.resolve(state.areas);
    return fetch("data/kamf-regions.json", { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
      .then(function (d) { state.areas = d; return d; });
  }

  function fillAreaSelects() {
    var d = state.areas;
    if (!d || !areaSido) return;
    areaSido.innerHTML = '<option value="">' + esc(t("area.pickSido")) + "</option>" +
      (d.sido || []).map(function (s) { return '<option value="' + esc(s.name) + '">' + esc(s.name) + "</option>"; }).join("");
    areaSigungu.innerHTML = '<option value="">' + esc(t("area.pickSigungu")) + "</option>";
  }

  function fillSigungu() {
    var d = state.areas;
    if (!d || !areaSido || !areaSigungu) return;
    var sido = d.sido.filter(function (s) { return s.name === areaSido.value; })[0];
    areaSigungu.innerHTML = '<option value="">' + esc(t("area.pickSigungu")) + "</option>" +
      ((sido && sido.sigungu) || []).map(function (u) { return '<option value="' + esc(u.name) + '">' + esc(u.name) + "</option>"; }).join("");
  }

  function showAreaBox(q) {
    if (!areaBox) return;
    areaBox.hidden = false;
    if (areaNote) areaNote.textContent = "";
    loadAreas().then(function () { fillAreaSelects(); }).catch(function () {
      if (areaNote) areaNote.textContent = t("area.fail");
    });
  }

  function hideAreaBox() {
    if (areaBox) areaBox.hidden = true;
  }

  if (areaSido) areaSido.addEventListener("change", fillSigungu);
  if (areaBtn) {
    areaBtn.addEventListener("click", function () {
      var last = state.last;
      var name = ((last && last.mode === "name" && last.input && last.input.url_or_name) || ($("q") && $("q").value) || "").trim();
      var sg = areaSigungu && areaSigungu.value;
      if (!sg) {
        if (areaNote) areaNote.textContent = t("area.need");
        return;
      }
      if (name.length < 2) { showError(t("err.input")); return; }
      if (areaNote) areaNote.textContent = "";
      runAudit(sg + " " + name, { type: state.type });
    });
  }

  function gradeText(g) {
    if (!g) return "—";
    var map = { A: "A · 우수", B: "B · 양호", C: "C · 보통", D: "D · 미흡", E: "E · 취약" };
    var en = { A: "A · strong", B: "B · good", C: "C · fair", D: "D · weak", E: "E · poor" };
    return state.lang === "ko" ? map[g] : en[g];
  }

  /* ── 5축 패널 — A 기술 준비도(노출 아님) · B 관측 · C 실제 AI 노출·인용·SoV · D 신뢰·정확도·경쟁사 갭 · E 실행·전환 ── */
  function renderAxes(data) {
    var panel = $("axesPanel");
    var list = $("axesList");
    if (!panel || !list) return;
    var axes = data.axes || null;
    if (!axes) { panel.hidden = true; return; }
    panel.hidden = false;
    var ko = state.lang === "ko";
    var A = axes.axis_a_technical || {};
    var B = axes.axis_b_observed || {};
    var C = axes.axis_c_visibility || {};
    var D = axes.axis_d_trust || axes.axis_d_trust_action || {};
    var E = axes.axis_e_execution || {};

    function pct(v) { return (typeof v === "number") ? String(Math.round(v * 1000) / 10) + "%" : "—"; }
    function valHtml(ax) {
      if (!ax.measured) return '<span class="pending">' + esc(t("axes.pending")) + '</span>';
      var partial = ax.status === "partial" ? ' <em>' + esc(t("axes.partial")) + '</em>' : '';
      return esc(String(ax.value)) + "<small>/100</small>" + (ax.grade ? " · " + esc(String(ax.grade)) : "") + partial;
    }
    function card(letter, cls, nameKey, ax, bodyHtml, note) {
      return '<li class="axis-card ' + cls + (ax.measured ? " measured" : " pending") + '">' +
        '<div class="axis-head">' +
          '<span class="axis-k">' + letter + '</span>' +
          '<span class="axis-name">' + esc(t(nameKey)) + '</span>' +
          '<span class="axis-val">' + valHtml(ax) + '</span>' +
        '</div>' +
        (bodyHtml ? '<div class="axis-body">' + bodyHtml + '</div>' : '') +
        (note ? '<p class="axis-note">' + esc(note) + '</p>' : '') +
        '</li>';
    }

    var out = [];
    out.push(card("A", "ax-a", "axes.a.name", A, "", ko ? A.note_ko : A.note_en));

    var c = B.components || null;
    var bBody = "";
    if (c) {
      var b = c.beacon_referral || {};
      var g = c.gsc || {};
      var bg = c.bing || {};
      var lg = c.server_logs || {};
      var chips = [];
      var slot = function (k, ok, text) {
        chips.push('<span class="axis-slot ' + (ok ? "ok" : "pending") + '"><b>' + esc(k) + "</b> " + esc(text) + "</span>");
      };
      slot(t("axes.b.beacon"), Boolean(b.measured),
        b.measured
          ? (ko ? "AI " + (b.ai_referrals || 0) + " · direct " + (b.direct || 0) + " · 검색 " + (b.search_referrals || 0) + " (" + (b.window_days || 14) + "일)"
                : "AI " + (b.ai_referrals || 0) + " · direct " + (b.direct || 0) + " · search " + (b.search_referrals || 0) + " (" + (b.window_days || 14) + "d)")
          : t("axes.b.pending"));
      slot(t("axes.b.gsc"), Boolean(g.measured),
        g.measured
          ? (ko ? "노출 " + (g.impressions || 0) + " · 클릭 " + (g.clicks || 0)
                : (g.impressions || 0) + " impressions · " + (g.clicks || 0) + " clicks")
          : t("axes.awaitOauth") + (g.ownership_verified ? (ko ? " · 소유확인 ✓" : " · verified ✓") : ""));
      slot(t("axes.b.bing"), Boolean(bg.measured),
        bg.measured
          ? (ko ? "인용 " + (bg.total_citations || 0) + "건" : (bg.total_citations || 0) + " citations")
          : t("axes.awaitCsv") + (bg.ownership_verified ? (ko ? " · 소유확인 ✓" : " · verified ✓") : ""));
      slot(t("axes.b.logs"), Boolean(lg.measured),
        lg.measured
          ? (ko ? "AI 봇 요청 " + (lg.ai_bot_hits || 0) + "건" : (lg.ai_bot_hits || 0) + " AI-bot requests")
          : (lg.status === "unavailable_gh_pages" ? (ko ? "GitHub Pages · " + t("axes.b.excluded") : "GitHub Pages · excluded") : t("axes.b.pending")));
      bBody = chips.join("");
      if (B.denominator && B.measured) {
        bBody += '<p class="axis-weight">' + esc(t("axes.weight").replace("{m}", String(B.denominator.measured_max || 0))) + " · " + esc((B.denominator.measured_keys || []).join("·")) + "</p>";
      }
    }
    out.push(card("B", "ax-b", "axes.b.name", B, bBody, ko ? B.note_ko : B.note_en));

    // C — 실제 AI 노출·인용·SoV
    var cBody = "";
    if (C.measured) {
      var cDen = C.denominator || {};
      cBody += '<span class="axis-slot ok"><b>' + esc(t("axes.c.mention")) + "</b> " + esc(pct(C.mention_rate)) + "</span>";
      cBody += '<span class="axis-slot ' + ((C.citation_rate || 0) > 0 ? "ok" : "pending") + '"><b>' + esc(t("axes.c.citation")) + "</b> " + esc(pct(C.citation_rate)) + "</span>";
      cBody += '<span class="axis-slot ok"><b>' + esc(t("axes.c.sov")) + "</b> " + esc(pct(C.sov)) + "</span>";
      cBody += '<span class="axis-slot"><b>' + esc(t("axes.c.valid")) + "</b> " + esc(String(cDen.valid_answers || 0)) + "</span>";
      if (C.question_count) cBody += '<span class="axis-slot"><b>' + esc(t("axes.c.questions")) + "</b> " + esc(String(C.question_count)) + "</span>";
      if (C.competitors && C.competitors.length) cBody += '<span class="axis-slot"><b>' + esc(t("axes.c.competitors")) + "</b> " + esc(C.competitors.join("·")) + "</span>";
      if (C.latest_snapshot_at) cBody += '<p class="axis-weight">' + esc(t("axes.c.snapshot")) + " " + esc(String(C.latest_snapshot_at).replace("T", " ").slice(0, 16)) + " UTC</p>";
    }
    out.push(card("C", "ax-c", "axes.c.name", C, cBody, (ko ? C.note_ko : C.note_en) || t("axes.c.note")));

    // D — 신뢰·정확도·경쟁사 갭
    var dBody = "";
    if (D.measured) {
      var s = D.sentiment || {};
      dBody += '<span class="axis-slot ok"><b>' + esc(t("axes.d.sentiment")) + "</b> " + esc(t("axes.d.recommended")) + " " + esc(String(s.recommended || 0)) + " · " + esc(t("axes.d.neutral")) + " " + esc(String(s.neutral || 0)) + " · " + esc(t("axes.d.negative")) + " " + esc(String(s.negative || 0)) + "</span>";
      dBody += '<span class="axis-slot ' + ((D.misinformation_count || 0) === 0 ? "ok" : "pending") + '"><b>' + esc(t("axes.d.misinfo")) + "</b> " + esc(String(D.misinformation_count || 0)) + " · " + esc(t("axes.d.accuracy")) + " " + esc(pct(D.accuracy_rate)) + "</span>";
      var gap = D.competitor_gap || {};
      dBody += '<span class="axis-slot' + ((gap.competitor_only_answers || 0) === 0 ? " ok" : "") + '"><b>' + esc(t("axes.d.gapAnswers")) + "</b> " + esc(String(gap.competitor_only_answers || 0)) + " · " + esc(t("axes.d.gapSources")) + " " + esc(String((gap.competitor_only_sources || []).length)) + "</span>";
    }
    out.push(card("D", "ax-d", "axes.d.name", D, dBody, (ko ? D.note_ko : D.note_en) || t("axes.d.note")));

    // E — 실행·전환 (예약·견적 실 DB + 오정보 정정 큐)
    var eBody = "";
    if (E.measured) {
      eBody += '<span class="axis-slot ' + ((E.real_count || 0) > 0 ? "ok" : "pending") + '"><b>' + esc(t("axes.e.real")) + "</b> " + esc(String(E.real_count || 0)) + " · " + esc(t("axes.e.test")) + " " + esc(String(E.test_count || 0)) + "</span>";
      var dk = (E.components && E.components.delegation_actions) || {};
      var bk = dk.by_kind || {};
      eBody += '<span class="axis-slot"><b>' + esc(t("axes.e.quotes")) + "</b> " + esc(String((bk.kamf_quote || {}).real_count || 0)) + " · " + esc(t("axes.e.bookings")) + " " + esc(String((bk.kamf_book || {}).real_count || 0)) + "</span>";
      var cq = (E.components && E.components.correction_queue) || {};
      eBody += '<span class="axis-slot' + ((cq.detected || 0) === 0 ? " ok" : "") + '"><b>' + esc(t("axes.e.detected")) + "</b> " + esc(String(cq.detected || 0)) + " · " + esc(t("axes.e.awaiting")) + " " + esc(String(cq.awaiting_approval || 0)) + " · " + esc(t("axes.e.applied")) + " " + esc(String(cq.applied || 0)) + "</span>";
      if (E.status === "active_no_real_orders") eBody += '<span class="axis-slot pending"><b>' + esc(t("axes.e.noReal")) + "</b></span>";
      else if (E.status === "active") eBody += '<span class="axis-slot ok"><b>' + esc(t("axes.e.active")) + "</b></span>";
    }
    out.push(card("E", "ax-e", "axes.e.name", E, eBody, (ko ? E.note_ko : E.note_en) || t("axes.e.note")));

    list.innerHTML = out.join("");
  }

  /* ── 값어치 리포트 (2026-12-25) — 500점 성적표·한 줄 판정 · 경쟁사 대비 빠진 것 · 10분 실행 처방 Top 3 · MCP 실행 체크 ── */
  var vrSnippets = [];
  function vrAxisRows(data) {
    var ax = (data && data.axes) || null;
    if (!ax) return null;
    return [
      { key: "a", cls: "ax-a", letter: "A", ax: ax.axis_a_technical || {} },
      { key: "b", cls: "ax-b", letter: "B", ax: ax.axis_b_observed || {} },
      { key: "c", cls: "ax-c", letter: "C", ax: ax.axis_c_visibility || {} },
      { key: "d", cls: "ax-d", letter: "D", ax: ax.axis_d_trust || ax.axis_d_trust_action || {} },
      { key: "e", cls: "ax-e", letter: "E", ax: ax.axis_e_execution || {} }
    ];
  }
  function vrCleanPhone(list) {
    var arr = list || [];
    for (var i = 0; i < arr.length; i++) {
      var s = String(arr[i] || "").trim();
      if (/^0\d{1,2}-\d{3,4}-\d{4}$/.test(s)) return s;
    }
    return arr.length ? String(arr[0] || "").trim() : "";
  }
  function vrKindFor(p) {
    var s = String((p && p.issue) || "") + " " + String((p && p.action) || "");
    if (/kamf|캄프|동의|로그인|등록|디렉토리|디렉터리|consent|sign.?up|register|directory/i.test(s)) return "canon";
    if (/연락처|전화|번호|주소|이메일|표기|통일|contact|phone|address|email/i.test(s)) return "contact";
    if (/가격|요금|구독|범위|상품|메뉴|가격표|price|pricing|plan|scope|menu/i.test(s)) return "price";
    if (/faq|질문|답변|question|answer/i.test(s)) return "faq";
    return "faq";
  }
  function vrSnippet(kind, data, name, issueText) {
    var facts = data.facts || {};
    var contacts = facts.contacts || {};
    var na = t("vr.act.na");
    var phone = vrCleanPhone(contacts.phones) || na;
    var email = (contacts.emails || [])[0] || na;
    var addr = contacts.address_hint || na;
    var url = (data.site && (data.site.final_url || data.site.url)) || (data.input && data.input.url_or_name) || na;
    var contact = vrCleanPhone(contacts.phones) || (contacts.emails || [])[0] || na;
    if (kind === "canon") return t("vr.act.canon").replace(/\{name\}/g, name).replace(/\{contact\}/g, contact).replace(/\{url\}/g, url);
    if (kind === "contact") return t("vr.act.contact").replace(/\{phone\}/g, phone).replace(/\{email\}/g, email).replace(/\{addr\}/g, addr);
    if (kind === "price") return t("vr.act.price");
    var qs = (data.ai && data.ai.questions) || [];
    var q = qs[0] || {};
    if (qs.length > 1) {
      var words = String(issueText || "").split(/[^0-9A-Za-z가-힣]+/).filter(function (w) { return w.length >= 2; });
      var best = null, bestSc = 0;
      qs.forEach(function (item) {
        var sc = 0;
        words.forEach(function (w) { if (String(item.question || "").indexOf(w) >= 0) sc++; });
        if (sc > bestSc) { bestSc = sc; best = item; }
      });
      if (best) q = best;
    }
    if (q.question) return t("vr.act.faq").replace(/\{q\}/g, q.question).replace(/\{a\}/g, q.draft || na);
    return t("vr.act.faq").replace(/\{q\}/g, "[" + na + "]").replace(/\{a\}/g, "[" + na + "]");
  }
  function renderValueReport(data) {
    var host = $("valueReport");
    if (!host) return;
    var rows = vrAxisRows(data);
    if (!rows) { host.hidden = true; return; }
    host.hidden = false;
    var measured = rows.filter(function (r) { return r.ax.measured && typeof r.ax.value === "number"; });
    var unmeasured = rows.length - measured.length;
    var total = measured.reduce(function (s, r) { return s + r.ax.value; }, 0);
    var noUrlScore = isNoUrlResult(data);

    var elTotal = $("vrTotal");
    if (elTotal) elTotal.textContent = (!noUrlScore && measured.length) ? String(total) : "—";
    var elMeas = $("vrMeasured");
    if (elMeas) elMeas.textContent = noUrlScore ? t("vr.meas.nourl") : t("vr.meas").replace("{n}", String(measured.length)).replace("{m}", String(unmeasured));

    var bars = $("vrBars");
    if (bars) {
      bars.innerHTML = rows.map(function (r) {
        var ok = r.ax.measured && typeof r.ax.value === "number";
        var v = ok ? Math.max(0, Math.min(100, Math.round(r.ax.value))) : null;
        return '<li class="vr-bar">' +
          '<span class="k ' + r.cls + '">' + r.letter + '</span>' +
          '<span class="t"><b>' + esc(t("axes." + r.key + ".name")) + '</b>' +
          '<span class="track"><span class="fill" style="width:' + (v === null ? 0 : v) + '%"></span></span></span>' +
          '<span class="v">' + (v === null ? esc(t("axes.pending")) : esc(String(v)) + '<small>/100</small>') + '</span>' +
          '</li>';
      }).join("");
    }

    /* 한 줄 판정 — 실제 5축 값에서만 계산한다(지어내지 않음) */
    var vEl = $("vrVerdict");
    if (vEl) {
      var strong = null, weaks = [];
      measured.forEach(function (r) {
        if (r.ax.value >= 70 && (!strong || r.ax.value > strong.ax.value)) strong = r;
        if (r.ax.value < 70) weaks.push(r);
      });
      weaks.sort(function (a, b) { return a.ax.value - b.ax.value; });
      function lbl(r) { return t("vr.v." + r.key).replace("{v}", String(Math.round(r.ax.value))); }
      var txt;
      if (noUrlScore) txt = t("vr.v.nourl");
      else if (!measured.length) txt = t("vr.v.none");
      else if (!weaks.length) txt = t("vr.v.good");
      else if (strong) txt = t("vr.v.strongWeak").replace("{strong}", lbl(strong)).replace("{weak}", weaks.slice(0, 2).map(lbl).join(" · "));
      else txt = t("vr.v.low").replace("{weak}", weaks.slice(0, 2).map(lbl).join(" · "));
      vEl.textContent = txt;
    }

    /* 경쟁사 대비 빠진 것 — 자동 점검된 사실만 표시, 나머지는 '직접 확인' */
    var gapList = $("vrGapList");
    if (gapList) {
      var tech = data.tech || {};
      var facts = data.facts || {};
      var jl = tech.jsonld || {};
      var types = facts.jsonld_types || jl.types || [];
      var hasOffer = types.indexOf("Offer") >= 0;
      var hasFaq = Boolean(jl.has_faq);
      var sameAs = (facts.semantic && facts.semantic.same_as_count) || 0;
      var Dg = ((data.axes || {}).axis_d_trust || (data.axes || {}).axis_d_trust_action) || {};
      var cg = Dg.competitor_gap || null;
      var compK = (cg && typeof cg.competitor_only_answers === "number") ? cg.competitor_only_answers : null;
      var compS = (cg && cg.competitor_only_sources) ? cg.competitor_only_sources.length : null;
      var Eg = (data.axes || {}).axis_e_execution || {};
      var dag = (data.execution && data.execution.delegation_actions) || {};
      var realC = (typeof Eg.real_count === "number") ? Eg.real_count : (dag.real_count || 0);
      var testC = (typeof Eg.test_count === "number") ? Eg.test_count : (dag.test_count || 0);
      var yes = t("vr.gap.yes"), no = t("vr.gap.no");
      function gi(cls, label, detail) {
        var stTxt = cls === "ok" ? t("vr.gap.st.ok") : cls === "miss" ? t("vr.gap.st.miss") : t("vr.gap.st.check");
        return '<li class="vr-gap-item ' + cls + '"><span class="st">' + esc(stTxt) + '</span><div><b>' + esc(label) + '</b><p>' + esc(detail) + '</p></div></li>';
      }
      var gh = [];
      gh.push(gi("check", t("vr.gap.i1"), t("vr.gap.d1")));
      gh.push(gi(hasOffer ? "ok" : "miss", t("vr.gap.i2"), t("vr.gap.d2").replace("{s}", hasOffer ? yes : no)));
      gh.push(gi(hasFaq ? "ok" : "miss", t("vr.gap.i3"), t("vr.gap.d3").replace("{s}", hasFaq ? yes : no)));
      var d4 = (compK === null)
        ? t("vr.gap.d4no")
        : t("vr.gap.d4").replace("{n}", String(sameAs)).replace("{k}", String(compK)).replace("{s}", String(compS === null ? 0 : compS));
      var c4 = (sameAs > 0 && (compK === null || compK === 0)) ? "ok" : (sameAs === 0 ? "miss" : "check");
      gh.push(gi(c4, t("vr.gap.i4"), d4));
      var d5 = realC > 0
        ? t("vr.gap.d5ok").replace("{r}", String(realC)).replace("{t}", String(testC))
        : t("vr.gap.d5no").replace("{t}", String(testC));
      gh.push(gi(realC > 0 ? "ok" : "miss", t("vr.gap.i5"), d5));
      gapList.innerHTML = gh.join("");
    }

    /* 10분 실행 처방 카드 Top 3 — ai.prescription 에서 3개 + 복붙 예시 템플릿 */
    var actBox = $("vrActions");
    if (actBox) {
      vrSnippets = [];
      var nm = data.name || (data.input && data.input.url_or_name) || "";
      var list = ((data.ai && data.ai.prescription) || []).slice(0, 3);
      if (!list.length) {
        actBox.innerHTML = '<p class="vr-sub">' + esc(t("vr.act.empty")) + '</p>';
      } else {
        actBox.innerHTML = list.map(function (p, i) {
          var kind = vrKindFor(p);
          var mins = (kind === "canon" || kind === "contact") ? 5 : 10;
          var sn = vrSnippet(kind, data, nm, (p.issue || "") + " " + (p.action || ""));
          vrSnippets.push(sn);
          return '<article class="vr-act">' +
            '<div class="top"><span class="pri">' + (i + 1) + '</span>' +
            '<span class="eta">' + esc(t("vr.act.eta").replace("{m}", String(mins))) + '</span></div>' +
            '<h4>' + esc(p.issue || "") + '</h4>' +
            '<p><b>' + esc(t("vr.act.todo")) + '</b> ' + esc(p.action || "") + '</p>' +
            (p.expected ? '<p class="exp">' + esc(p.expected) + '</p>' : '') +
            '<div class="vr-snip-h"><span>' + esc(t("vr.act.snip")) + ' · ' + esc(t("vr.act.sn." + kind)) + '</span>' +
            '<button type="button" class="vr-copy" data-vr-copy="' + i + '">' + esc(t("vr.act.copy")) + '</button></div>' +
            '<pre class="vr-snip">' + esc(sn) + '</pre>' +
            '</article>';
        }).join("");
      }
    }

    /* E축 실행 체크 — 실 DB 실고객 수 + 지금 켜져 있는 MCP 연결 */
    var mcpList = $("vrMcpList");
    if (mcpList) {
      var Em = (data.axes || {}).axis_e_execution || {};
      var dam = (data.execution && data.execution.delegation_actions) || {};
      var rc = (typeof Em.real_count === "number") ? Em.real_count : (dam.real_count || 0);
      var tc = (typeof Em.test_count === "number") ? Em.test_count : (dam.test_count || 0);
      var it = [];
      it.push('<li class="' + (rc > 0 ? "ok" : "no") + '">' + esc((rc > 0 ? t("vr.mcp.e1") : t("vr.mcp.e1none")).replace("{r}", String(rc)).replace("{t}", String(tc))) + '</li>');
      it.push('<li class="ok">' + esc(t("vr.mcp.c1")) + '</li>');
      it.push('<li class="ok">' + esc(t("vr.mcp.c2")) + '</li>');
      it.push('<li class="ok">' + esc(t("vr.mcp.c3")) + '</li>');
      it.push('<li class="wait">' + esc(t("vr.mcp.c4")) + '</li>');
      it.push('<li class="ok">' + esc(t("vr.mcp.c5")) + '</li>');
      it.push('<li class="wait">' + esc(t("vr.mcp.c6")) + '</li>');
      mcpList.innerHTML = it.join("");
    }
  }
  document.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest(".vr-copy") : null;
    if (!el) return;
    var idx = Number(el.getAttribute("data-vr-copy"));
    var text = vrSnippets[idx] || "";
    if (!text) return;
    function done() { el.textContent = t("vr.act.copied"); setTimeout(function () { el.textContent = t("vr.act.copy"); }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { alert(t("vr.act.copyfail")); });
    } else {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        document.execCommand("copy"); ta.remove(); done();
      } catch (e) { alert(t("vr.act.copyfail")); }
    }
  });

  function renderReport(data) {
    reportBody.style.display = "block";
    /* 2026-12-26 — 제목·배지·대상 URL: 완료 / 주소 미입력 안내 */
    var noUrl = isNoUrlResult(data);
    var nb = $("noUrlBox");
    if (nb) nb.hidden = !noUrl;
    if (noUrl) {
      setReportHeading("nourl", { target: data.name || (data.input && data.input.url_or_name) || "" });
    } else {
      var surl = (data.site && (data.site.final_url || data.site.url)) || urlFromQuery(data.input && data.input.url_or_name) || "";
      setReportHeading("done", {
        target: data.name || targetFromQuery(data.input && data.input.url_or_name) || surl,
        url: surl,
        at: data.at,
        elapsed: data.elapsed_ms
      });
    }
    var score = data.score || {};
    var value = score.value;
    var readiness = data.kamf_readiness || data.company_ai || null;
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
          var pass = item.status === "pass";
          out.push('<span class="chip ' + (pass ? "ok" : "bad") + '">' + esc(t("readiness.item." + item.key)) + (pass ? " ✓" : " ×") + "</span>");
        });
      } else {
        if (tech.robots) chip("robots.txt", tech.robots.status === "ok");
        if (tech.sitemap) chip("sitemap", tech.sitemap.status === "ok", tech.sitemap.url_count ? tech.sitemap.url_count + " URL" : "");
        if (tech.llms) chip("llms.txt", tech.llms.status === "ok");
        if (tech.llms_full) chip("llms-full", tech.llms_full.status === "ok");
        if (tech.ai_crawlers) {
          var c = tech.ai_crawlers;
          var sb = tech.search_bots || c;
          var names = ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "Googlebot"];
          var allowed = names.filter(function (b) { return sb[b] && sb[b].allowed; }).length;
          chip(state.lang === "ko" ? "검색·인용 봇" : "Search bots", allowed === 4, allowed + "/4");
        }
        if (data.index_gate && data.index_gate.blocked) {
          out.push('<span class="chip bad">' + (state.lang === "ko" ? "색인 차단 " : "Index block ") + esc((data.index_gate.directives || []).join("·")) + " (-" + esc(String(data.index_gate.penalty || 0)) + ")</span>");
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
      else if (data.index_gate && data.index_gate.blocked) msg = (state.lang === "ko" ? data.index_gate.detail_ko : data.index_gate.detail_en) || "";
      warn.textContent = msg;
      warn.style.display = msg ? "block" : "none";
    }

    // 5축 패널 — A 기술 · B 관측 · C 실제 AI 노출·인용·SoV · D 신뢰·정확도·경쟁사 갭 · E 실행·전환
    renderAxes(data);
    // 값어치 리포트 — 500점 성적표 · 한 줄 판정 · 경쟁사 대비 빠진 것 · 10분 실행 처방 Top 3 · MCP 실행 체크 (2026-12-25)
    renderValueReport(data);

    // 후보 목록을 보여 주는 중에는 같은 내용을 두 번 그리지 않는다(목록이 곧 후보 카드).
    if ((state.candidates || []).length >= 2) {
      var foundBox = $("foundBox");
      if (foundBox) { foundBox.innerHTML = ""; foundBox.hidden = true; }
    } else {
      renderResolution(data);
    }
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
        (dirs.length > 6 ? '<span class="found-more">' + esc(t("found.count").replace("{n}", String(dirs.length))) + "</span>" : "") +
        '</div><div class="found-grid">';
      html += dirs.slice(0, 6).map(function (s) {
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
    var r = data.kamf_readiness || data.company_ai;
    var company = Boolean(data.company_ai && !data.kamf_readiness);
    if (!panel) return;
    if (!r || !(r.items || []).length) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    var title = panel.querySelector("h3 span[data-i18n]");
    if (title) {
      var tk = company ? "companyAi.title" : "readiness.title";
      if (title.getAttribute("data-i18n") !== tk) {
        var tv = t(tk);
        title.setAttribute("data-i18n", tk);
        if (tv && tv !== tk) title.textContent = tv;
      }
    }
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
    var note = $("readinessNote");
    if (note) {
      var nk = company
        ? (r.scenario === "ai_center_open" ? "companyAi.noteOpen" : "companyAi.note")
        : (r.scenario === "ai_page_open" ? "readiness.noteOpen" : "readiness.note");
      if (note.getAttribute("data-i18n") !== nk) {
        var nv = t(nk);
        note.setAttribute("data-i18n", nk);
        if (nv && nv !== nk) note.textContent = nv;
      }
    }
    var up = $("readinessUpgrade");
    if (up) {
      var u = r.upgrade;
      var msg = u && u.available && u.message ? (u.message[state.lang] || u.message.en || u.message.ko || "") : "";
      up.hidden = !msg;
      up.textContent = msg ? "⬆ " + msg : "";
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

  /* ── aidodo.kr GEO 진단 예시 — 정적 JSON(data/sample-geo-audit-aidodo.json)을 API 호출 없이 바로 렌더한다. ── */
  var GEO_SAMPLE_URL = "data/sample-geo-audit-aidodo.json?v=20261218c";
  var geoSampleData = null, geoPromise = null;
  function loadGeoSample() {
    if (geoSampleData) return Promise.resolve(geoSampleData);
    if (!geoPromise) {
      geoPromise = fetch(GEO_SAMPLE_URL, { cache: "force-cache" })
        .then(function (r) { if (!r.ok) throw new Error("sample " + r.status); return r.json(); })
        .then(function (d) { geoSampleData = d; return d; })
        .catch(function (e) { geoPromise = null; throw e; });
    }
    return geoPromise;
  }
  function setGeoSampleUI(on) {
    state.sampleShown = Boolean(on);
    var note = $("geoSampleNote");
    if (note) note.hidden = !on;
    var cmp = $("geoCompare");
    if (cmp) cmp.hidden = !on;
  }
  function syncTypeChip(type) {
    qsa(".type-chip").forEach(function (c) {
      c.setAttribute("aria-pressed", String(c.getAttribute("data-type") === type));
    });
  }
  function scrollToGeoSample() {
    var target = $("geoSampleNote");
    if (!target) return;
    var head = document.querySelector(".site-header") || document.querySelector("header");
    var off = head ? Math.max(0, head.getBoundingClientRect().height) : 0;
    var y = target.getBoundingClientRect().top + window.scrollY - off - 12;
    try { window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); }
    catch (e) { if (target.scrollIntoView) target.scrollIntoView({ block: "start" }); }
  }
  /* 2026-12-30 — 종합 예시는 ①기술 점수 + ②인용 시험 두 카드(uniSummary)가 먼저 보이게 그 자리로 내린다. */
  function scrollToUniSummary() {
    var target = $("uniSummary");
    if (!target || target.hidden) { scrollToGeoSample(); return; }
    var head = document.querySelector(".site-header") || document.querySelector("header");
    var off = head ? Math.max(0, head.getBoundingClientRect().height) : 0;
    var y = target.getBoundingClientRect().top + window.scrollY - off - 12;
    try { window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); }
    catch (e) { if (target.scrollIntoView) target.scrollIntoView({ block: "start" }); }
  }
  /* 예시 JSON(2026-12-18)에는 axes 가 없어, 클릭 시 /v1/geo/axes 실측(B~E)과 audit score(A)를 합쳐 5축 성적표를 보여 준다. */
  var sampleAxesPromise = null;
  function attachSampleAxes(data) {
    if (!sampleAxesPromise) {
      var su = (data.input && data.input.url_or_name) || "https://geo.aidodo.kr/";
      sampleAxesPromise = fetch(API + "/v1/geo/axes?url=" + encodeURIComponent(su))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return (j && j.axes) || null; })
        .catch(function () { sampleAxesPromise = null; return null; });
    }
    return sampleAxesPromise.then(function (ax) {
      if (!ax) return data;
      var out = {};
      Object.keys(ax).forEach(function (k) { out[k] = ax[k]; });
      out.axis_a_technical = {
        key: "axis_a_technical", measured: Boolean(data.score && typeof data.score.value === "number"),
        value: data.score ? data.score.value : null, max: 100, grade: data.score ? data.score.grade : "",
        note_ko: "온페이지 기술 항목만 실측한 점수입니다. 실제 AI 검색 노출·순위·인용이 아닙니다.",
        note_en: "Measured from on-page technical items only — not actual AI search exposure, ranking or citation."
      };
      data.axes = out;
      return data;
    });
  }
  var geoSampleBtn = $("geoSampleBtn");
  /* 2026-12-30 — 종합 리포트 예시: 기술 점수(audit 예시) + AI 인용 시험 성적·처방(visibility 예시)을 한 번에 펼친다. */
  var GEO_SAMPLE_VIS_URL = "data/sample-visibility-aidodo.json?v=20261218b";
  var geoSampleVisPromise = null;
  function loadGeoSampleVis() {
    if (!geoSampleVisPromise) {
      geoSampleVisPromise = fetch(GEO_SAMPLE_VIS_URL, { cache: "force-cache" })
        .then(function (r) { if (!r.ok) throw new Error("sample " + r.status); return r.json(); })
        .catch(function (e) { geoSampleVisPromise = null; throw e; });
    }
    return geoSampleVisPromise;
  }
  async function showGeoSample(ev) {
    if (ev) ev.preventDefault();
    if (state.busy) return;
    if (geoSampleBtn) geoSampleBtn.disabled = true;
    try {
      var data = await loadGeoSample();
      if (!data.axes) { try { await attachSampleAxes(data); } catch (e) {} }
      uniHide();
      var input = data.input || {};
      state.type = input.business_type || "company";
      syncTypeChip(state.type);
      if ($("q")) $("q").value = input.url_or_name || "https://aidodo.kr/";
      clearError();
      hidePicker(); hideAreaBox();
      state.candidates = []; state.picked = null; state.candidateQuery = "";
      state.last = data;
      if (waiting) waiting.style.display = "none";
      clearTimers();
      applyAgentStates(data.agents);
      if (runnerStatus) runnerStatus.textContent = t("geo.sampleStatus") + " · " + (data.elapsed_ms || 0) + "ms";
      renderReport(data);
      setGeoSampleUI(true);
      if (reportBody) reportBody.style.display = "block";
      try { document.dispatchEvent(new CustomEvent("geoaudit", { detail: data })); } catch (e) {}
      /* ② AI 인용 시험 성적 + 맞춤 처방 — visibility 예시를 소리 없이 같은 화면에 펼친다 */
      var vis = null;
      try { vis = await loadGeoSampleVis(); } catch (e) {}
      var visShown = false;
      if (vis && window.geoVisibility && typeof window.geoVisibility.showSample === "function") {
        try { await window.geoVisibility.showSample(null, { silent: true, noScroll: true }); visShown = true; } catch (e) {}
      }
      if (visShown && vis) {
        uniReset();
        uni.step = "uni.done";
        var axA = (data.axes && data.axes.axis_a_technical) || null;
        var aNum = axA && typeof axA.value === "number" ? axA.value : (data.score && typeof data.score.value === "number" ? data.score.value : null);
        var aGr = axA && axA.grade ? axA.grade : (data.score && data.score.grade ? data.score.grade : "");
        uni.a = aNum !== null ? { state: "measured", value: aNum, grade: aGr } : { state: "unmeasured" };
        uni.c = summarizeCitation(vis);
        paintUni();
      } else {
        uniHide();
      }
      if (visShown) scrollToUniSummary(); else scrollToGeoSample();
    } catch (e) {
      showError(t("geo.sampleErr"));
    } finally {
      if (geoSampleBtn) geoSampleBtn.disabled = false;
    }
  }
  if (geoSampleBtn) geoSampleBtn.addEventListener("click", showGeoSample);
  loadGeoSample().catch(function () {}); /* 미리 받아 둔 뒤 클릭하면 즉시 렌더 */

  /* ── 통합 계정 링크 — account/?site=geo&next=<복귀주소>&lang=<현재언어> (2026-12-19) ──
     정적 링크·위젯 섀도 DOM 의 「로그인」 링크를 모두 같은 패턴으로 맞춘다. */
  function accountUrl() {
    var here = location.origin + location.pathname;
    return "https://cloud.aidodo.kr/account/?site=geo&next=" + encodeURIComponent(here) +
      "&lang=" + encodeURIComponent(state.lang || "ko");
  }
  function syncAccountLinks() {
    var url = accountUrl();
    qsa('a[href*="cloud.aidodo.kr/account/"]').forEach(function (a) {
      if (a.getAttribute("href") !== url) a.setAttribute("href", url);
    });
    var host = document.getElementById("aidodoAccount");
    if (host && host.shadowRoot) {
      var wa = host.shadowRoot.querySelector("a.aw-btn");
      if (wa && wa.getAttribute("href") !== url) wa.setAttribute("href", url);
    }
  }
  (function watchAccountWidget() {
    function hook(host) {
      if (!host || !host.shadowRoot || host.shadowRoot.__geoAcctWatch) return;
      try {
        host.shadowRoot.__geoAcctWatch = new MutationObserver(function () { syncAccountLinks(); });
        host.shadowRoot.__geoAcctWatch.observe(host.shadowRoot, { childList: true, subtree: true });
      } catch (e) {}
      syncAccountLinks();
    }
    document.addEventListener("aidodo:account", function () { setTimeout(syncAccountLinks, 0); });
    hook(document.getElementById("aidodoAccount"));
    if (!document.getElementById("aidodoAccount") || !document.getElementById("aidodoAccount").shadowRoot) {
      var n = 0, t = setInterval(function () {
        var h = document.getElementById("aidodoAccount");
        if (h && h.shadowRoot) { hook(h); clearInterval(t); }
        else if (++n > 100) clearInterval(t);
      }, 100);
    }
  })();

  /* ── URL 미입력 안내에서 그 자리 재실측 (2026-12-26) ── */
  var noUrlForm = $("noUrlForm");
  if (noUrlForm) {
    noUrlForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var inp = $("noUrlInput");
      var v = (inp && inp.value || "").trim();
      var ne = $("noUrlErr");
      if (v.length < 2) {
        if (ne) ne.textContent = t("nourl.err");
        return;
      }
      if (ne) ne.textContent = "";
      if ($("q")) $("q").value = v;
      runAudit(v, { type: state.type });
    });
  }

  /* ── 2단계 AI 인용 시험(visibility.js) 결과 이벤트 → ② 인용 시험 카드 갱신 ── */
  document.addEventListener("geovis:start", function () {
    if (!uni.active) return;
    uni.step = "uni.step2";
    uni.c = { state: "testing" };
    paintUni();
  });
  document.addEventListener("geovis:done", function (ev) {
    if (!uni.active) return;
    uni.c = summarizeCitation(ev.detail);
    uni.step = "uni.done";
    paintUni();
    if (runnerStatus) runnerStatus.textContent = t("uni.done");
  });
  document.addEventListener("geovis:error", function () {
    if (!uni.active) return;
    uni.c = { state: "unmeasured", noteKey: "uni.c.noteError" };
    uni.step = "uni.done";
    paintUni();
  });
  document.addEventListener("geovis:sample", function () { uniHide(); });

  /* ── 시작 ── */
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      runAudit($("q").value);
    });
  }
  paintReportHeading();
  qsa("[data-i18n]").forEach(function (el) { if (!el.textContent.trim()) el.textContent = t(el.getAttribute("data-i18n")); });
  applyLang(langFromUrl());
})();
