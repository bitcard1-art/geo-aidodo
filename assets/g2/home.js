/* geo.aidodo.kr 첫 화면 — GEO 2차 에이전트 요약 띠(data/geo-monitor.json 자동 점검 결과). */
(function () {
  "use strict";
  var box = document.getElementById("g2Mini");
  if (!box || !window.GEOCore) return;
  var C = window.GEOCore;
  var data = null;

  function lang() {
    try {
      var p = new URLSearchParams(location.search).get("lang");
      if (p && C.LANGS.indexOf(p) >= 0) return p;
      var s = localStorage.getItem("geo_lang");
      if (s && C.LANGS.indexOf(s) >= 0) return s;
    } catch (e) {}
    return document.documentElement.lang || "ko";
  }
  function t(key) { return window.geoT ? window.geoT(lang(), key) : key; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function when(iso) {
    if (!iso) return "—";
    try {
      var d = new Date(iso);
      var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    } catch (e) { return iso; }
  }

  function render() {
    if (!data) return;
    var list = data.sites || [];
    var sum = data.summary || C.summarize(list);
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    set("g2Avg", sum.avg_score + "/100");
    set("g2Pass", sum.pass_rate + "%");
    set("g2Fix", String(sum.findings));
    var at = document.getElementById("g2At");
    if (at) {
      var l = lang();
      at.textContent = l === "ko"
        ? "자동 점검 " + when(data.generated_at) + " · GitHub Actions가 매일 06:00(KST)에 다시 읽습니다"
        : "Auto scan " + when(data.generated_at) + " · GitHub Actions re-reads at 06:00 KST daily";
    }
    var bars = document.getElementById("g2Bars");
    if (bars) {
      bars.innerHTML = list.map(function (s) {
        var w = Math.max(4, Math.round(s.score));
        var cls = s.score >= 90 ? "a" : s.score >= 80 ? "b" : s.score >= 65 ? "c" : "d";
        return '<span class="g2-bar-row" title="' + esc(s.host + " · " + s.score + "/100") + '">' +
          '<em>' + esc(s.host.replace(".aidodo.kr", "").replace("aidodo.kr", "hub")) + "</em>" +
          '<span class="g2-bar-track"><span class="g2-bar-fill ' + cls + '" style="width:' + w + '%"></span></span>' +
          '<b class="' + cls + '">' + s.score + "</b></span>";
      }).join("");
    }
  }

  fetch("data/geo-monitor.json?t=" + Date.now(), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
    .then(function (d) { data = d; render(); })
    .catch(function () {
      var at = document.getElementById("g2At");
      if (at) at.textContent = "점검 결과를 불러오지 못했습니다. agents/ 에서 라이브 실측을 실행하세요.";
    });

  var sel = document.getElementById("langSelect");
  if (sel) sel.addEventListener("change", function () { setTimeout(render, 60); });
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-apply], .lang-pick') : null;
    if (a) setTimeout(render, 80);
  });
})();
