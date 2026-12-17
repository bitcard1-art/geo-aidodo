/* geo.aidodo.kr — 좌측 테마 레일: 모바일 ☰ 서랍 · 스크롤 위치에 따른 활성 메뉴. 2026-12-17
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
  function sync() {
    toggles.forEach(function (b) { b.setAttribute("aria-expanded", isOpen() ? "true" : "false"); });
    if (veil) veil.hidden = !isOpen();
  }
  function openRail() {
    body.classList.add("rail-open");
    sync();
    var first = rail.querySelector('.rail-a[aria-current="true"]') || rail.querySelector(".rail-a");
    if (first && window.innerWidth < 1120) { try { first.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeRail() { body.classList.remove("rail-open"); sync(); }

  toggles.forEach(function (b) { b.addEventListener("click", function () { isOpen() ? closeRail() : openRail(); }); });
  closers.forEach(function (b) { b.addEventListener("click", closeRail); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) closeRail(); });
  /* 서랍에서 메뉴를 누르면 닫는다 — 같은 페이지 안 앵커도 포함 */
  rail.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (a && window.innerWidth < 1120) closeRail();
  });
  var mq = window.matchMedia("(min-width:1120px)");
  var onChange = function () { if (mq.matches) closeRail(); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange);
  sync();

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
