/* geo.aidodo.kr — 데이터 개방 설정 (#data-openness).
   · 고객(매장·명함 소유자)이 자기 데이터를 AI 크롤러·에이전트(MCP)에 어디까지 열어줄지 고른다.
   · 기본값: 공개 정보(상호·소개·업종·영업시간·위치·홈페이지) 열림 / 비공개 보호 항목(개인 연락처·내부 단가·내부 메모·매출·계약 문서) 닫힘.
   · POST /v1/geo/data-openness/preview 로 llms.txt 절·robots.txt·에이전트 정책 JSON 을 받아 보여 준다(로그인 없음).
   · 저장(POST /v1/geo/data-openness)은 통합 로그인 또는 관리자 키가 있어야 한다(401 이면 안내). */
(function () {
  "use strict";

  var API = String(window.AIDODO_GEO_API || window.AIDODO_API_BASE || "https://api.aidodo.kr").replace(/\/+$/, "");
  var FIELD_IDS = [
    "business_name", "intro", "category", "hours", "location", "website",
    "personal_contact", "internal_price", "internal_notes", "revenue_metrics", "contract_documents",
  ];
  var state = { lang: "ko", busy: false, last: null, tab: "llms", statusKey: null, statusBad: false };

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
  function setStatus(key, bad) {
    state.statusKey = key || null;
    state.statusBad = Boolean(bad);
    var box = $("doStatus");
    if (!box) return;
    box.className = "vis-status" + (bad ? " bad" : "");
    box.textContent = key ? t(key) : "";
  }

  function collect() {
    var audiences = {
      search_crawlers: Boolean($("doAudSearch") && $("doAudSearch").checked),
      ai_assistants: Boolean($("doAudAssist") && $("doAudAssist").checked),
      directory: Boolean($("doAudDir") && $("doAudDir").checked),
    };
    var fields = {};
    FIELD_IDS.forEach(function (id) {
      var el = document.querySelector('[data-do-field="' + id + '"]');
      if (el) fields[id] = Boolean(el.checked);
    });
    return {
      subject_type: ($("doType") && $("doType").value) || "store",
      subject_key: ($("doKey") && $("doKey").value.trim()) || "preview",
      audiences: audiences,
      fields: fields,
      save: true,
      lang: state.lang,
    };
  }

  function outputFor(data, tab) {
    var out = (data && data.outputs) || {};
    if (tab === "robots") return out.robots_txt || "";
    if (tab === "agent") return JSON.stringify(out.agent_policy || {}, null, 2);
    var llms = out.llms_txt_section || {};
    return state.lang === "ko" ? llms.ko || "" : llms.en || llms.ko || "";
  }

  function renderResult(data) {
    var box = $("doResult");
    if (!box) return;
    state.last = data;
    var policy = data.policy || {};
    var out = data.outputs || {};
    var ko = state.lang === "ko";
    var html = [];
    html.push('<div class="do-result">');
    html.push('<p class="do-summary">' + esc(ko ? out.summary_ko : out.summary_en || out.summary_ko) + "</p>");
    if (data.policy && data.policy.subject_key && data.policy.subject_key !== "preview") {
      html.push('<p class="do-subject">' + esc(policy.subject_type) + " · " + esc(policy.subject_key) + "</p>");
    }
    (policy.warnings || []).forEach(function (w) {
      html.push('<p class="do-warn">' + esc(ko ? w.ko : w.en) + "</p>");
    });
    html.push('<div class="do-tabs" role="tablist">');
    [
      ["llms", t("do.tab.llms")],
      ["robots", t("do.tab.robots")],
      ["agent", t("do.tab.agent")],
    ].forEach(function (pair) {
      html.push(
        '<button class="gen-tab' + (state.tab === pair[0] ? " on" : "") + '" type="button" role="tab" aria-selected="' +
          (state.tab === pair[0] ? "true" : "false") + '" data-do-tab="' + pair[0] + '">' + esc(pair[1]) + "</button>",
      );
    });
    html.push("</div>");
    html.push('<pre class="code" id="doCode" tabindex="0">' + esc(outputFor(data, state.tab)) + "</pre>");
    html.push('<div class="vis-actions">');
    html.push('<button class="btn btn-ghost btn-sm" type="button" id="doCopy">' + esc(t("do.copy")) + "</button>");
    html.push('<button class="btn btn-primary btn-sm" type="button" id="doSave">' + esc(t("do.save")) + "</button>");
    html.push('<span class="vis-hint" id="doSaveNote" data-i18n="do.savehint">' + esc(t("do.savehint")) + "</span>");
    html.push("</div>");
    html.push("</div>");
    box.innerHTML = html.join("");
    box.hidden = false;

    qsa("[data-do-tab]", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.tab = btn.getAttribute("data-do-tab");
        renderResult(Object.assign({}, data));
      });
    });
    var copyBtn = $("doCopy");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var text = outputFor(state.last || data, state.tab);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = t("do.copied");
            setTimeout(function () { copyBtn.textContent = t("do.copy"); }, 1500);
          });
        }
      });
    }
    var saveBtn = $("doSave");
    if (saveBtn) saveBtn.addEventListener("click", save);
  }

  async function save() {
    if (state.busy) return;
    state.busy = true;
    var payload = collect();
    var note = $("doSaveNote");
    try {
      var res = await fetch(API + "/v1/geo/data-openness", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      var data = await res.json().catch(function () { return null; });
      if (res.status === 401) {
        setStatus("do.savefail", true);
        return;
      }
      if (!res.ok || !data || !data.ok) {
        setStatus("do.status.error", true);
        return;
      }
      setStatus("do.saved", false);
      if (note) note.textContent = t("do.saved");
      renderResult(data);
    } catch (e) {
      setStatus("do.status.error", true);
    } finally {
      state.busy = false;
    }
  }

  async function run(ev) {
    if (ev) ev.preventDefault();
    if (state.busy) return;
    state.busy = true;
    var btn = $("doRun");
    if (btn) btn.disabled = true;
    setStatus("do.status.loading", false);
    try {
      var res = await fetch(API + "/v1/geo/data-openness/preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(collect()),
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok || !data || !data.ok) {
        setStatus(res.status === 429 ? "do.status.ratelimit" : "do.status.error", true);
        return;
      }
      setStatus("do.status.done", false);
      renderResult(data);
      var target = $("doResult");
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      setStatus("do.status.error", true);
    } finally {
      state.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = t("do.run"); }
    }
  }

  function init() {
    state.lang = langFromUrl();
    var form = $("doForm");
    if (!form) return;
    form.addEventListener("submit", run);
    var lang = $("langSelect");
    if (lang) {
      lang.addEventListener("change", function () {
        state.lang = lang.value;
        setStatus(state.statusKey, state.statusBad);
        if (state.last) renderResult(state.last);
      });
    }
    document.addEventListener("geoaudit", function (ev) {
      var d = ev.detail;
      if (!d) return;
      var name = d.name || (d.input && d.input.url_or_name) || "";
      if (name && $("doKey") && !$("doKey").value.trim()) $("doKey").value = String(name).slice(0, 60);
      if ($("doType") && d.input && d.input.business_type) {
        var bt = d.input.business_type;
        if (bt === "store" || bt === "card" || bt === "company") $("doType").value = bt === "expert" ? "card" : bt;
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
