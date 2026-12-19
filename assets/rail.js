/* geo.aidodo.kr — 좌측 테마 레일: 전 화면 공통 ☰ 서랍(기본 접힘) · 스크롤 위치에 따른 활성 메뉴. 2026-12-17
   aidodo.kr · b2b.aidodo.kr · bpo.aidodo.kr 와 같은 동작. 외부 라이브러리 없음. */
(function () {
  "use strict";
  var body = document.body;
  var rail = document.getElementById("geoRail");
  if (!rail) return;
  if (body.className.indexOf("has-rail") < 0) body.className = (body.className + " has-rail").trim();

  var toggles = [].slice.call(document.querySelectorAll("[data-rail-open]"));
  var closers = [].slice.call(document.querySelectorAll("[data-rail-close]"));
  var veil = document.getElementById("geoRailVeil");

  function isOpen() { return body.classList.contains("rail-open"); }
  /* 서랍이 열린 동안에는 오른쪽 아래 「AI 상담」 플로팅 버튼이 레일 메뉴를 가리지 않게 잠시 숨긴다(2026-12-19) */
  function csHost() { return document.querySelector("[data-aidodo-cs]"); }
  function syncCs() {
    var h = csHost();
    if (h) h.style.visibility = isOpen() ? "hidden" : "";
  }
  function sync() {
    toggles.forEach(function (b) { b.setAttribute("aria-expanded", isOpen() ? "true" : "false"); });
    if (veil) veil.hidden = !isOpen();
    syncCs();
  }
  function openRail() {
    body.classList.add("rail-open");
    sync();
    var first = rail.querySelector('.rail-a[aria-current="true"]') || rail.querySelector(".rail-a");
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeRail() { body.classList.remove("rail-open"); sync(); }

  toggles.forEach(function (b) { b.addEventListener("click", function () { isOpen() ? closeRail() : openRail(); }); });
  closers.forEach(function (b) { b.addEventListener("click", closeRail); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) closeRail(); });
  /* 서랍에서 메뉴를 누르면 닫는다 — 같은 페이지 안 앵커도 포함 */
  rail.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (a) closeRail();
  });
  sync();

  /* 모바일에서 AI 상담 버튼을 동그랗게 줄여(라벨 숨김) 본문·CTA 가림을 줄인다 — cs 위젯 섀도 DOM 에 스타일만 주입 */
  function compactCsFab() {
    var h = csHost();
    if (!h || !h.shadowRoot) return false;
    if (!h.shadowRoot.querySelector("style[data-geo-cs-compact]")) {
      var st = document.createElement("style");
      st.setAttribute("data-geo-cs-compact", "");
      st.textContent = "@media (max-width:560px){" +
        ".wrap{right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));}" +
        ".fab{padding:0;width:46px;height:46px;min-height:46px;justify-content:center;gap:0;border-radius:50%;}" +
        ".fab .fab-txt{display:none;}" +
        "}";
      h.shadowRoot.appendChild(st);
    }
    return true;
  }
  if (!compactCsFab()) {
    var csN = 0, csT = setInterval(function () {
      if (compactCsFab() || ++csN > 100) clearInterval(csT);
    }, 100);
  }

  /* ---------- 스크롤 활성 메뉴 ---------- */
  var items = [].slice.call(rail.querySelectorAll("a[data-rail-spy]")).map(function (a) {
    var id = (a.getAttribute("href") || "").replace(/^#/, "");
    var el = id ? document.getElementById(id) : null;
    return el ? { a: a, el: el } : null;
  }).filter(Boolean).sort(function (x, y) {
    return x.el.getBoundingClientRect().top - y.el.getBoundingClientRect().top;
  });
  if (!items.length) return;

  var ticking = false;
  var lastActive = null;
  function paint() {
    ticking = false;
    var y = window.scrollY + 120, cur = null;
    items.forEach(function (it) {
      if (it.el.getBoundingClientRect().top + window.scrollY <= y) cur = it;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = items[items.length - 1];
    items.forEach(function (it) {
      if (it === cur) it.a.setAttribute("aria-current", "true");
      else it.a.removeAttribute("aria-current");
    });
    /* 활성 메뉴가 바뀌면 레일 안에서만 보이도록 맞춘다(서랍이 닫혀 있으면 건너뜀) */
    if (cur && cur !== lastActive && window.getComputedStyle(rail).visibility !== "hidden") {
      try { cur.a.scrollIntoView({ block: "nearest" }); } catch (e) {}
    }
    lastActive = cur;
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  paint();
  window.addEventListener("load", paint);
  /* 언어를 바꾸면 글자 길이가 달라져 섹션 위치가 조금 움직인다 */
  var sel = document.getElementById("langSelect");
  if (sel) sel.addEventListener("change", function () { setTimeout(paint, 120); });
})();
