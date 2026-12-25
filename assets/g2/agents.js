/* geo.aidodo.kr /agents/ — GEO 2차 에이전트 화면 (모니터링·JSON-LD·llms.txt·개선 제안). 외부 라이브러리 없음. */
(function () {
  "use strict";
  var C = window.GEOCore;
  var LANGS = ["ko", "en", "ja", "vi", "zh"];
  var state = {
    lang: "ko", tab: "monitor", snapshot: null, live: null, meta: null,
    running: false, open: {}, sev: "", fxSite: "", jl: null, lms: null
  };

  function $(id) { return document.getElementById(id); }
  function t(key) { return window.geoT ? window.geoT(state.lang, key) : key; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function siteName(s) {
    if (!s || !s.name) return (s && s.host) || "";
    return s.name[state.lang] || s.name.ko || s.name.en || s.host;
  }
  function when(iso) {
    if (!iso) return "—";
    try {
      var d = new Date(iso);
      var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    } catch (e) { return iso; }
  }
  function gradeName(g) { return C ? C.tx(state.lang, "g." + g) : g; }
  function itemLabel(key) { return C ? C.tx(state.lang, "item." + key) : key; }
  function itemDetail(it) { return state.lang === "ko" ? it.detail_ko : it.detail_en || it.detail_ko; }
  function current() { return state.live || state.snapshot; }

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
    var list = document.querySelectorAll("[data-i18n]");
    Array.prototype.forEach.call(list, function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v) el.textContent = v;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-html]"), function (el) {
      var v = t(el.getAttribute("data-i18n-html"));
      if (v) el.innerHTML = v;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-ph]"), function (el) {
      var v = t(el.getAttribute("data-i18n-ph"));
      if (v) el.setAttribute("placeholder", v);
    });
    if ($("langSelect")) $("langSelect").value = state.lang;
    renderAll();
  }
  var langSelect = $("langSelect");
  if (langSelect) {
    langSelect.addEventListener("change", function () {
      applyLang(langSelect.value);
      try {
        var u = new URL(location.href);
        if (langSelect.value === "ko") u.searchParams.delete("lang");
        else u.searchParams.set("lang", langSelect.value);
        history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
      } catch (e) {}
    });
  }

  /* ── 메뉴 ── */
  var menuBtn = $("menuBtn"), nav = $("nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ── 탭 ── */
  function showTab(tab, push) {
    if (["monitor", "jsonld", "llms", "fix"].indexOf(tab) < 0) tab = "monitor";
    state.tab = tab;
    Array.prototype.forEach.call(document.querySelectorAll(".g2-tab"), function (b) {
      b.setAttribute("aria-selected", String(b.getAttribute("data-tab") === tab));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-panel]"), function (p) {
      p.hidden = p.getAttribute("data-panel") !== tab;
    });
    if (push !== false) {
      try { history.replaceState(null, "", "#" + tab); } catch (e) {}
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll(".g2-tab"), function (b) {
    b.addEventListener("click", function () { showTab(b.getAttribute("data-tab")); });
  });

  /* ── 공통: 복사·내려받기 ── */
  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = t("g2.res.copied");
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        done();
      } catch (e) { alert(t("g2.res.copyfail")); }
    }
  }
  function download(text, filename) {
    try {
      var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 900);
    } catch (e) {}
  }

  /* ── ① 모니터링 ── */
  function renderStats() {
    var list = current();
    var src = state.meta;
    if (!list || !list.length) {
      if ($("statAt")) $("statAt").textContent = t("g2.mon.src.none");
      return;
    }
    var sum = C.summarize(list);
    if ($("statSites")) $("statSites").textContent = String(sum.sites);
    if ($("statAvg")) $("statAvg").innerHTML = sum.avg_score + "<small>/100</small>";
    if ($("statPass")) $("statPass").textContent = sum.pass_rate + "%";
    if ($("statFix")) $("statFix").textContent = String(sum.findings);
    if ($("statAt")) {
      var at = src && src.at ? src.at : (list[0] && list[0].monitored_at);
      $("statAt").textContent = (src && src.live ? t("g2.mon.src.live") : t("g2.mon.src.snapshot")).replace("{t}", when(at));
    }
    if ($("monSrc")) {
      var at2 = src && src.at ? src.at : (list[0] && list[0].monitored_at);
      $("monSrc").textContent = (src && src.live ? t("g2.mon.src.live") : t("g2.mon.src.snapshot")).replace("{t}", when(at2));
    }
  }

  function dots(items) {
    return '<div class="g2-dots" aria-hidden="true">' + items.map(function (i) {
      return '<span class="g2-dot ' + (i.status === "pass" ? "ok" : i.status === "partial" ? "part" : "bad") + '" title="' + esc(itemLabel(i.key) + " · " + itemDetail(i)) + '"></span>';
    }).join("") + "</div>";
  }

  function renderMonitor() {
    renderStats();
    var list = current();
    var box = $("monTable");
    if (!box) return;
    if (!list || !list.length) {
      box.innerHTML = '<p class="note">' + esc(t("g2.mon.src.loading")) + "</p>";
      if ($("monSum")) $("monSum").innerHTML = "";
      return;
    }
    var sum = C.summarize(list);
    if ($("monSum")) {
      $("monSum").innerHTML =
        '<div class="g2-kpi"><b>' + sum.avg_score + '</b><span>' + esc(t("g2.stat.avg")) + '</span><em>' + esc(gradeName(sum.avg_grade)) + '</em></div>' +
        '<div class="g2-kpi"><b>' + sum.pass_rate + '%</b><span>' + esc(t("g2.stat.pass")) + '</span><em>' + sum.passed + "/" + sum.checks + '</em></div>' +
        '<div class="g2-kpi"><b>' + sum.citation_avg + '%</b><span>' + (state.lang === "ko" ? "기술 항목 득점률(노출 아님)" : "Technical item rate (not exposure)") + '</span><em>5 checks</em></div>' +
        '<div class="g2-kpi wide"><span>' + esc(t("g2.mon.common")) + '</span><p>' + (sum.common_fails.slice(0, 4).map(function (c) {
          return '<span class="chip bad">' + esc(itemLabel(c.key)) + " " + c.count + "</span>";
        }).join("") || '<span class="chip ok">—</span>') + "</p></div>";
    }

    box.innerHTML = list.map(function (s) {
      var open = !!state.open[s.key];
      var grade = s.grade || "E";
      return '<div class="g2-row' + (open ? " open" : "") + '">' +
        '<button class="g2-row-head" type="button" data-site="' + esc(s.key) + '" aria-expanded="' + open + '">' +
          '<span class="g2-site"><b>' + esc(siteName(s)) + '</b><small>' + esc(s.host) + "</small></span>" +
          '<span class="g2-score"><b class="sc-' + esc(grade) + '">' + (s.score == null ? "—" : s.score) + "</b><small>/100</small></span>" +
          '<span class="g2-grade g-' + esc(grade) + '">' + esc(grade) + " · " + esc(gradeName(grade)) + "</span>" +
          '<span class="g2-cite"><b>' + (s.citation == null ? "—" : s.citation + "%") + "</b><small>" + (state.lang === "ko" ? "기술 항목 득점률(노출 아님)" : "Tech items (not exposure)") + "</small></span>" +
          dots(s.items || []) +
          '<span class="g2-fixcount">' + ((s.findings || []).length) + " " + esc(t("g2.mon.fix")) + "</span>" +
          '<span class="g2-caret" aria-hidden="true">' + (open ? "▾" : "▸") + "</span>" +
        "</button>" +
        (open ? '<div class="g2-row-body"><p class="g2-body-k">' + esc(t("g2.mon.detail")) + '</p><ul class="tick">' +
          (s.items || []).map(function (i) {
            var mark = i.status === "pass" ? "✓" : i.status === "partial" ? "!" : "×";
            return '<li class="' + (i.status === "pass" ? "pass" : i.status === "partial" ? "partial" : "fail") + '"><span class="ic">' + mark + "</span><span><b>" +
              esc(itemLabel(i.key)) + " <small>(" + i.got + "/" + i.weight + ")</small></b><small>" + esc(itemDetail(i)) + "</small></span></li>";
          }).join("") + "</ul>" +
          ((s.findings || []).length ? '<p class="g2-body-k">' + esc(t("g2.tab.fix")) + '</p><div class="g2-body-tags">' +
            s.findings.map(function (f) {
              return '<button type="button" class="g2-tag sev-' + esc(f.severity) + '" data-gofix="' + esc(s.key) + ':' + esc(f.id) + '">' + esc(state.lang === "ko" ? f.title_ko : (f.title_en || f.title_ko)) + "</button>";
            }).join("") + "</div>" : "") +
          "</div>" : "") +
        "</div>";
    }).join("");

    Array.prototype.forEach.call(box.querySelectorAll("[data-site]"), function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-site");
        state.open[k] = !state.open[k];
        renderMonitor();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-gofix]"), function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-gofix").split(":");
        state.fxSite = parts[0];
        state.sev = "";
        showTab("fix");
        if ($("fxSite")) $("fxSite").value = parts[0];
        renderFixes(parts[1]);
        document.getElementById("fxList").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function loadSnapshot() {
    if ($("monSrc")) $("monSrc").textContent = t("g2.mon.src.loading");
    return fetch("../data/geo-monitor.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) {
        state.snapshot = data.sites || [];
        state.meta = { at: data.generated_at, live: false, summary: data.summary };
        renderAll();
        seedDemo();
        return data;
      })
      .catch(function () {
        state.snapshot = state.snapshot || [];
        state.meta = { at: null, live: false };
        renderAll();
      });
  }

  function runLive() {
    if (state.running) return;
    state.running = true;
    var btn = $("liveBtn");
    if (btn) { btn.disabled = true; btn.textContent = t("g2.mon.running").replace("{d}", "0").replace("{n}", "10"); }
    if ($("monSrc")) $("monSrc").textContent = t("g2.mon.running").replace("{d}", "0").replace("{n}", "10");
    C.monitorAll(C.SITES, {
      concurrency: 3, timeout: 15000,
      onProgress: function (d, n) {
        if (btn) btn.textContent = t("g2.mon.running").replace("{d}", d).replace("{n}", n);
        if ($("monSrc")) $("monSrc").textContent = t("g2.mon.running").replace("{d}", d).replace("{n}", n);
      }
    }).then(function (list) {
      state.live = list;
      state.meta = { at: new Date().toISOString(), live: true };
      renderAll();
    }).catch(function () {
      if ($("monSrc")) $("monSrc").textContent = t("g2.mon.src.none");
    }).then(function () {
      state.running = false;
      if (btn) { btn.disabled = false; btn.textContent = t("g2.mon.refresh"); }
    });
  }

  if ($("liveBtn")) $("liveBtn").addEventListener("click", runLive);
  if ($("snapBtn")) $("snapBtn").addEventListener("click", function () {
    state.live = null;
    state.meta = state.meta ? { at: state.meta.at, live: false } : null;
    if (state.snapshot) renderAll(); else loadSnapshot();
  });
  if ($("jsonBtn")) $("jsonBtn").addEventListener("click", function () {
    var list = current();
    if (!list) return;
    download(JSON.stringify({ generated_at: new Date().toISOString(), generated_by: C.VERSION, sites: list }, null, 1), "geo-monitor.json");
  });

  /* ── 사전 채우기 ── */
  function fillPresets() {
    var list = current();
    if (!list || !list.length) return;
    ["jlPreset", "lmPreset", "fxSite"].forEach(function (id) {
      var sel = $(id);
      if (!sel) return;
      var first = sel.options[0];
      var keep = sel.value;
      sel.innerHTML = "";
      sel.appendChild(first);
      list.forEach(function (s) {
        var o = document.createElement("option");
        o.value = s.key;
        o.textContent = siteName(s) + " · " + s.host;
        sel.appendChild(o);
      });
      sel.value = keep || "";
    });
  }

  function siteByKey(key) {
    var list = current() || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }

  /* ── ② JSON-LD ── */
  function faqParse(value) {
    return String(value || "").split(/\r?\n/).map(function (line) {
      if (!line.trim()) return null;
      var parts = line.split("|||");
      if (parts.length < 2) return null;
      return { q: parts[0].trim(), a: parts.slice(1).join("|").trim() };
    }).filter(Boolean);
  }

  function fieldLabel(field) {
    var k = t("g2.fld." + field);
    return k || field;
  }

  function jlSpec() {
    return {
      type: $("jlType").value,
      lang: state.lang,
      storeType: $("jlStoreType").value,
      name: $("jlName").value,
      url: $("jlUrl").value,
      description: $("jlDesc").value,
      address: { street: $("jlStreet").value, locality: $("jlLocality").value, region: $("jlRegion").value, country: $("jlCountry").value || "KR" },
      telephone: $("jlTel").value,
      consentContact: $("jlConsent").checked,
      priceRange: $("jlPriceRange").value,
      hours: $("jlHours").value,
      acceptsReservations: Boolean($("jlReserve").value),
      bookingConfirmed: Boolean($("jlReserve").value),
      jobTitle: $("jlJobTitle").value,
      knowsAbout: $("jlKnows").value,
      org: $("jlOrg").value,
      areaServed: $("jlArea").value,
      serviceName: $("jlServiceName").value,
      price: $("jlPrice").value,
      faq: faqParse($("jlFaq").value)
    };
  }

  function syncFormVisibility() {
    var type = $("jlType") ? $("jlType").value : "store";
    Array.prototype.forEach.call(document.querySelectorAll("[data-only]"), function (el) {
      var allowed = el.getAttribute("data-only").split(" ");
      el.hidden = allowed.indexOf(type) < 0;
    });
  }

  function renderJsonLd() {
    if (!$("jlCode") || !C) return;
    var spec = jlSpec();
    var res = C.buildJsonLd(spec);
    state.jl = res;
    var v = $("jlVerdict");
    if (v) {
      v.className = "g2-verdict " + (res.publishable ? "ok" : "hold");
      v.innerHTML = "<b>" + esc(res.publishable ? t("g2.res.ready") : t("g2.res.hold")) + "</b>" +
        '<span class="g2-vchips">' +
        '<span class="chip ' + (res.errors.length ? "bad" : "ok") + '">' + esc(t("g2.res.errors").replace("{n}", res.errors.length)) + "</span>" +
        '<span class="chip ' + (res.warnings.length ? "partial" : "ok") + '">' + esc(t("g2.res.warn").replace("{n}", res.warnings.length)) + "</span>" +
        '<span class="chip ' + (res.to_confirm ? "bad" : "ok") + '">' + esc(t("g2.res.confirm").replace("{n}", res.to_confirm)) + "</span>" +
        '<span class="chip">' + esc(t("g2.res.bytes").replace("{n}", res.bytes)) + "</span>" +
        "</span>" +
        (res.publishable ? "" : '<em class="g2-vwhy">' + esc(t("g2.res.holdWhy")) + "</em>");
    }
    var checks = $("jlChecks");
    if (checks) {
      var rows = [];
      res.errors.forEach(function (e) {
        rows.push('<li class="fail"><span class="ic">×</span><span><b>' + esc(fieldLabel(e.field)) + "</b><small>" + esc(e.message) + "</small></span></li>");
      });
      res.warnings.forEach(function (w) {
        rows.push('<li class="partial"><span class="ic">!</span><span><b>' + esc(fieldLabel(w.field)) + "</b><small>" + esc(w.message) + "</small></span></li>");
      });
      res.checks.forEach(function (c) {
        var mark = c.status === "pass" ? "✓" : c.status === "warn" ? "!" : c.status === "skip" ? "–" : "×";
        var cls = c.status === "pass" ? "pass" : c.status === "warn" ? "partial" : c.status === "skip" ? "skip" : "fail";
        var ck = t("g2.chk." + c.key);
        rows.push('<li class="' + cls + '"><span class="ic">' + mark + "</span><span><b>" + esc(ck || c.key) + "</b><small>" + esc(c.detail) + "</small></span></li>");
      });
      checks.innerHTML = rows.join("");
    }
    $("jlCode").textContent = res.text;
    if ($("jlNote")) $("jlNote").textContent = res.publishable ? "" : t("g2.res.holdWhy");
  }

  if ($("jlForm")) {
    $("jlForm").addEventListener("input", renderJsonLd);
    $("jlForm").addEventListener("change", function () { syncFormVisibility(); renderJsonLd(); });
    if ($("jlPreset")) {
      $("jlPreset").addEventListener("change", function () {
        var s = siteByKey($("jlPreset").value);
        if (!s) return;
        var f = s.facts || {};
        $("jlName").value = (s.name && (s.name.ko || s.name.en)) || s.host;
        $("jlUrl").value = s.url || "https://" + s.host + "/";
        $("jlDesc").value = (f.description || "").slice(0, 300);
        $("jlType").value = s.type === "geo" ? "service" : "company";
        if (s.type === "geo" && !$("jlServiceName").value) $("jlServiceName").value = "GEO 실측 진단";
        if (!$("jlOrg").value) $("jlOrg").value = "KRSYS Inc. (주식회사 케이알시스)";
        syncFormVisibility();
        renderJsonLd();
      });
    }
    if ($("jlCopy")) $("jlCopy").addEventListener("click", function () { if (state.jl) copyText(state.jl.text, $("jlCopy")); });
    if ($("jlDownload")) $("jlDownload").addEventListener("click", function () { if (state.jl) download(state.jl.text, "jsonld-" + (($("jlName").value || "site").replace(/[^\w가-힣-]+/g, "-")) + ".json"); });
  }

  /* ── ③ llms.txt ── */
  function lmSpec() {
    return {
      lang: $("lmLang").value,
      name: $("lmName").value,
      url: $("lmUrl").value,
      tagline: $("lmTagline").value,
      oneLine: $("lmOneLine").value,
      services: $("lmServices").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean),
      address: $("lmAddress").value,
      hours: $("lmHours").value,
      telephone: $("lmTel").value,
      email: $("lmEmail").value,
      priceNote: $("lmPriceNote").value,
      faq: faqParse($("lmFaq").value),
      updated: new Date().toISOString().slice(0, 10)
    };
  }

  function renderLlms() {
    if (!$("lmCode") || !C) return;
    var res = C.buildLlms(lmSpec());
    state.lms = res;
    var v = $("lmVerdict");
    if (v) {
      v.className = "g2-verdict " + (res.publishable ? "ok" : "hold");
      v.innerHTML = "<b>" + esc(res.publishable ? t("g2.res.ready") : t("g2.res.hold")) + "</b>" +
        '<span class="g2-vchips">' +
        '<span class="chip">' + esc(t("g2.lm.sections").replace("{n}", res.sections)) + "</span>" +
        '<span class="chip">' + esc(t("g2.res.bytes").replace("{n}", res.bytes)) + "</span>" +
        '<span class="chip ' + (res.to_confirm ? "bad" : "ok") + '">' + esc(t("g2.res.confirm").replace("{n}", res.to_confirm)) + "</span>" +
        "</span>";
    }
    var checks = $("lmChecks");
    if (checks) {
      checks.innerHTML = res.checks.map(function (c) {
        var mark = c.status === "pass" ? "✓" : c.status === "partial" ? "!" : "×";
        var cls = c.status === "pass" ? "pass" : c.status === "partial" ? "partial" : "fail";
        return '<li class="' + cls + '"><span class="ic">' + mark + "</span><span><b>" + esc(t("g2.llms." + c.key)) + "</b><small>" + esc(c.detail) + "</small></span></li>";
      }).join("");
    }
    var cur = $("lmCurrent");
    if (cur) {
      var s = siteByKey($("lmPreset").value);
      if (s && s.files && s.files.llms) {
        var f = s.files.llms;
        cur.hidden = false;
        cur.textContent = f.status === 200
          ? t("g2.lm.current").replace("{n}", f.bytes).replace("{c}", f.sections).replace("{s}", "HTTP 200")
          : t("g2.lm.currentNone").replace("{s}", f.status || "-");
      } else { cur.hidden = true; cur.textContent = ""; }
    }
    $("lmCode").textContent = res.content;
    if ($("lmNote")) $("lmNote").textContent = res.publishable ? "" : t("g2.res.holdWhy");
  }

  if ($("lmForm")) {
    $("lmForm").addEventListener("input", renderLlms);
    $("lmForm").addEventListener("change", renderLlms);
    if ($("lmPreset")) {
      $("lmPreset").addEventListener("change", function () {
        var s = siteByKey($("lmPreset").value);
        if (!s) { renderLlms(); return; }
        var f = s.facts || {};
        $("lmName").value = (s.name && (s.name.ko || s.name.en)) || s.host;
        $("lmUrl").value = s.url || "https://" + s.host + "/";
        $("lmTagline").value = (f.title || "").split(" — ")[0].slice(0, 120);
        $("lmOneLine").value = (f.description || "").slice(0, 200);
        if ($("lmLang").value !== state.lang && LANGS.indexOf(state.lang) >= 0) $("lmLang").value = state.lang;
        renderLlms();
      });
    }
    if ($("lmCopy")) $("lmCopy").addEventListener("click", function () { if (state.lms) copyText(state.lms.content, $("lmCopy")); });
    if ($("lmDownload")) $("lmDownload").addEventListener("click", function () { if (state.lms) download(state.lms.content, "llms.txt"); });
  }

  /* ── ④ 개선 제안 ── */
  function renderFixes(focusId) {
    var box = $("fxList");
    if (!box || !C) return;
    var list = current() || [];
    var rows = [];
    list.forEach(function (s) {
      if (state.fxSite && state.fxSite !== s.key) return;
      (s.findings || []).forEach(function (f) {
        if (state.sev && f.severity !== state.sev) return;
        rows.push({ s: s, f: f });
      });
    });
    var countHigh = rows.filter(function (r) { return r.f.severity === "high"; }).length;
    if (!rows.length) {
      box.innerHTML = '<p class="panel note">' + esc(t("g2.fx.empty")) + "</p>";
      return;
    }
    box.innerHTML = rows.map(function (r, idx) {
      var f = r.f;
      var id = r.s.key + ":" + f.id;
      var open = !!state.open["fix:" + id] || (focusId && f.id === focusId && state.fxSite === r.s.key);
      var title = state.lang === "ko" ? f.title_ko : (f.title_en || f.title_ko);
      var why = state.lang === "ko" ? f.why_ko : (f.why_en || f.why_ko);
      var patch = f.patch || null;
      return '<article class="g2-fix sev-' + esc(f.severity) + '" id="fix-' + esc(id.replace(/[^\w-]/g, "-")) + '">' +
        '<div class="g2-fix-head">' +
          '<span class="g2-sevtag sev-' + esc(f.severity) + '">' + esc(t("g2.fx." + f.severity)) + "</span>" +
          "<span class=\"g2-fix-site\">" + esc(siteName(r.s)) + " · " + esc(r.s.host) + "</span>" +
        "</div>" +
        "<h3>" + esc(title) + "</h3>" +
        '<p class="g2-fix-why"><b>' + esc(t("g2.fx.why")) + "</b> " + esc(why) + "</p>" +
        (patch ? '<p class="g2-fix-file"><b>' + esc(t("g2.fx.file")) + "</b> <code>" + esc(patch.file) + "</code></p>"
          : '<p class="g2-fix-file">' + esc(t("g2.res.holdWhy")) + "</p>") +
        (patch ? '<div class="gen-actions">' +
          '<button class="btn btn-ghost btn-sm" type="button" data-toggle="' + esc(id) + '">' + esc(open ? t("g2.fx.hide") : t("g2.fx.show")) + "</button>" +
          '<button class="btn btn-dark btn-sm" type="button" data-copy="' + esc(id) + '">' + esc(t("g2.fx.copy")) + "</button>" +
          "</div>" : "") +
        (patch && open ? '<pre class="code">' + esc(patch.code) + "</pre>" : "") +
        "</article>";
    }).join("");

    Array.prototype.forEach.call(box.querySelectorAll("[data-toggle]"), function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-toggle");
        state.open["fix:" + id] = !state.open["fix:" + id];
        renderFixes();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-copy]"), function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-copy");
        var hit = rows.filter(function (r) { return r.s.key + ":" + r.f.id === id; })[0];
        if (hit && hit.f.patch) copyText(hit.f.patch.code, b);
      });
    });
    if (typeof countHigh === "number" && $("fxCount")) $("fxCount").textContent = String(rows.length);
  }

  if ($("fxSite")) $("fxSite").addEventListener("change", function () { state.fxSite = $("fxSite").value; renderFixes(); });
  Array.prototype.forEach.call(document.querySelectorAll(".g2-sev-btn"), function (b) {
    b.addEventListener("click", function () {
      state.sev = b.getAttribute("data-sev");
      Array.prototype.forEach.call(document.querySelectorAll(".g2-sev-btn"), function (x) {
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderFixes();
    });
  });

  /* ── 전체 렌더 ── */
  function renderAll() {
    fillPresets();
    renderMonitor();
    syncFormVisibility();
    renderJsonLd();
    renderLlms();
    renderFixes();
  }

  /* ── 첫 화면 예시: 자사 geo 사이트 값으로 채워 둡니다 ── */
  function seedDemo() {
    if (state.seeded) return;
    var has = siteByKey("geo");
    if (!has) return;
    state.seeded = true;
    if ($("jlPreset") && !$("jlName").value) {
      $("jlPreset").value = "geo";
      $("jlPreset").dispatchEvent(new Event("change"));
    }
    if ($("lmPreset") && !$("lmName").value) {
      $("lmPreset").value = "geo";
      $("lmPreset").dispatchEvent(new Event("change"));
    }
  }

  /* ── 시작 ── */
  applyLang(langFromUrl());
  showTab((location.hash || "").replace("#", "") || "monitor", false);
  loadSnapshot();
})();
