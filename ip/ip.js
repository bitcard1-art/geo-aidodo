/* geo.aidodo.kr/ip/ — 좌측 ☰ 서랍 (기본 접힘, ☰·베일·✕·ESC 로 열고 닫기). 외부 라이브러리 없음. 2026-12-24 */
(function () {
  "use strict";
  var body = document.body;
  var drawer = document.getElementById("ipDrawer");
  var veil = document.getElementById("ipVeil");
  if (!drawer) return;

  function isOpen() { return body.classList.contains("drawer-open"); }
  function sync() {
    var open = isOpen();
    var btns = document.querySelectorAll("[data-drawer-open]");
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-expanded", open ? "true" : "false");
    if (veil) veil.hidden = !open;
  }
  function open() { body.classList.add("drawer-open"); sync(); }
  function close() { body.classList.remove("drawer-open"); sync(); }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("[data-drawer-close]")) { close(); return; }
    if (t.closest("[data-drawer-open]")) { isOpen() ? close() : open(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) close();
  });
  sync();
})();
