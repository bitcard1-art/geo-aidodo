/* geo.aidodo.kr/trends — data/industry-trends.json 을 읽어 화면을 그립니다.
 * 값은 전부 JSON 에서 오고, 화면은 textContent 로만 씁니다(주입 방지). 측정값이 없으면 '미실측'으로 표시합니다. */
(function () {
  "use strict";

  var DATA = null;
  var SRC = "../data/industry-trends.json";

  function el(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k.indexOf("on") === 0 && typeof v === "function") n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? "" : String(v));
      });
    }
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function fmtTime(iso) {
    if (!iso) return "—";
    try {
      var d = new Date(iso);
      var f = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
      return f.format(d) + " (KST)";
    } catch (e) { return iso; }
  }
  function fmtShort(iso) {
    if (!iso) return "—";
    try {
      var d = new Date(iso);
      var f = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
      return f.format(d);
    } catch (e) { return iso; }
  }

  function stat(v, label, warn) {
    return el("div", { class: "stat" + (warn ? " warn" : "") }, [el("b", { text: v }), el("span", { text: label })]);
  }

  function renderStats(d) {
    var s = d.summary || {};
    var host = document.getElementById("stats");
    clear(host);
    host.appendChild(stat(s.industries || 0, "업종 (실측)"));
    host.appendChild(stat(s.questions || 0, "실검색 질문 (자동완성)"));
    host.appendChild(stat(s.cited_domains || 0, "공개 검색 인용 도메인"));
    host.appendChild(stat(s.ai_brands || 0, "AI 추천 브랜드 (" + (s.industries - (s.ai_errors || 0)) + "/" + s.industries + " 업종 실측)"));
    host.appendChild(stat((s.brand_query_hits || 0) + "/" + (s.brand_queries || 0), "우리 브랜드 노출 (결합 질의 " + (s.brand_queries || 0) + "건)", (s.brand_query_hits || 0) === 0));
  }

  function aiReason(a) {
    var reason = String(a.error || "");
    if (/402|quota|크레딧|RESOURCE_EXHAUSTED/i.test(reason)) return "AI 무료 크레딧이 소진되어 이번에는 재지 못했습니다. 다음 실행에서 자동으로 다시 시도하며, 그때까지 이 칸은 비워 둡니다.";
    if (reason) return "AI 호출이 실패했습니다(원인은 수집 로그에 기록). 추정값으로 채우지 않습니다.";
    return "이번 수집에서 AI 질의를 실행하지 않았습니다.";
  }

  function intentTag(q) {
    return el("span", { class: "tag i-" + (q.intent || "info"), text: q.intent_label || "" });
  }

  function questionCard(x) {
    var list = el("div", { class: "qlist" });
    (x.questions || []).forEach(function (q, i) {
      list.appendChild(el("div", { class: "qrow" }, [
        el("span", { class: "n", text: String(i + 1) }),
        el("span", { class: "t", text: q.text }),
        el("span", { class: "tags" }, [
          q.hits > 1 ? el("span", { class: "tag", text: q.hits + "개 검색어" }) : null,
          intentTag(q)
        ])
      ]));
    });
    return el("div", { class: "card" }, [
      el("h3", {}, [el("span", { text: "① 사람들이 실제로 치는 질문" }), el("span", { class: "pill gray", text: (x.questions || []).length + "개" })]),
      el("p", { class: "cap", text: "Google·DuckDuckGo 자동완성에 기초 검색어를 넣어 받은 실제 입력어입니다. ‘N개 검색어’는 서로 다른 기초 검색어에서 같은 질문이 나온 횟수입니다." }),
      list
    ]);
  }

  function aiQuestionCard(x) {
    var a = x.ai_answer || {};
    var items = (a.questions || []).map(function (t) { return el("li", { text: t }); });
    var body = items.length
      ? el("ul", { class: "aiq" }, items)
      : el("div", { class: "empt" }, [el("b", { text: "미실측" }), document.createTextNode(items.length ? "" : aiReason(a))]);
    return el("div", { class: "card" }, [
      el("h3", {}, [el("span", { text: "AI가 예상하는 질문" }), el("span", { class: "pill gray", text: items.length ? items.length + "개" : "미실측" })]),
      el("p", { class: "cap", text: items.length ? "AI(" + (a.model || "—") + ")에 업종 질문을 넣었을 때 함께 제시한 예상 질문입니다. 자동완성과 겹치면 수요가 두 곳에서 확인된 것입니다." : "AI 응답을 받지 못한 업종입니다." }),
      body
    ]);
  }

  function citeCard(x) {
    var rows = (x.cited_sites || []).map(function (s) {
      return el("tr", { class: s.our || s.affiliate ? "our" : "" }, [
        el("td", { class: "h", text: s.host + (s.our ? " · 우리" : (s.affiliate ? " · 계열" : "")) }),
        el("td", { text: s.name && s.name !== s.host ? s.name : (s.sample_title || "—") }),
        el("td", {}, [el("span", { class: "hits", text: String(s.hits) })]),
        el("td", { text: String(s.best_rank) })
      ]);
    });
    if (!rows.length) rows.push(el("tr", {}, [el("td", { colspan: "4", text: "이 업종은 상위 결과를 받지 못했습니다." })]));

    var det = el("details", { class: "res-details", open: (x.cited_sites || []).length <= 2 }, [
      el("summary", { text: "검색어별 대표 결과 " + (x.searchQueriesCount || (x.top_results || []).length) + "개 질의 보기" })
    ]);
    (x.top_results || []).forEach(function (q) {
      var ul = el("ul");
      (q.items || []).forEach(function (it) {
        ul.appendChild(el("li", {}, [el("b", { text: it.host + " " }), document.createTextNode((it.title || "").slice(0, 110))]));
      });
      det.appendChild(el("div", { class: "res-q" }, [el("p", { class: "q", text: q.query }), ul]));
    });

    return el("div", { class: "card span2" }, [
      el("h3", {}, [el("span", { text: "② 공개 검색에서 실제로 인용되는 도메인" }), el("span", { class: "pill", text: (x.cited_sites || []).length + "개 도메인" })]),
      el("p", { class: "cap", text: "Daum 통합검색 상위 결과를 질의별로 모아 도메인별로 센 값입니다. 노출 횟수가 많을수록 그 업종 질문에서 반복 인용되는 곳입니다." }),
      el("div", { class: "table-wrap" }, [
        el("table", { class: "cite" }, [
          el("thead", {}, [el("tr", {}, [el("th", { text: "도메인" }), el("th", { text: "대표 제목" }), el("th", { text: "노출" }), el("th", { text: "최고" })])]),
          el("tbody", {}, rows)
        ])
      ]),
      det
    ]);
  }

  function statePill(b) {
    var st = b.domain_state || (b.domain_verified ? "ok" : "no_domain");
    if (st === "ok") return el("span", { class: "pill", text: "도메인 응답 " + b.domain_http });
    if (st === "blocked") return el("span", { class: "pill gray", text: "도메인 응답 " + b.domain_http + " (차단)" });
    if (st === "no_domain") return el("span", { class: "pill gray", text: "도메인 미제시" });
    return el("span", { class: "pill gray", text: "도메인 확인 실패" });
  }

  function aiCard(x) {
    var a = x.ai_answer || {};
    var has = !!(a.answer_text || (a.brands || []).length);
    var head = el("h3", {}, [
      el("span", { text: "③ AI 응답이 실제로 추천한 브랜드" }),
      el("span", { class: "pill " + (has ? "" : "bad"), text: has ? (a.brands || []).length + "곳" : "미실측" })
    ]);
    var cap = el("p", { class: "cap", text: has
      ? "모델: " + (a.model || "—") + " · 질의 시각 " + fmtShort(a.asked_at) + " · 질문: " + (a.question || "") + (a.note ? " · " + a.note : "")
      : "AI 응답을 받지 못했습니다." });

    var body;
    if (!has) {
      var why = aiReason(a);
      body = el("div", { class: "empt" }, [
        el("b", { text: "미실측 — 값을 지어내지 않습니다" }),
        document.createTextNode(why),
        el("br"),
        document.createTextNode("대신 ②의 공개 검색 인용 도메인은 이 업종도 실측되어 있습니다.")
      ]);
    } else {
      var bl = el("div", { class: "bcards" });
      (a.brands || []).forEach(function (b) {
        bl.appendChild(el("div", { class: "bcard" }, [
          el("div", { class: "b1" }, [
            el("span", { class: "nm", text: b.name }),
            b.domain ? el("span", { class: "dm", text: b.domain }) : null,
            statePill(b),
            b.verified_in_search ? el("span", { class: "pill gold", text: "공개 검색 " + b.search_results + "건" }) : el("span", { class: "pill gray", text: "공개 검색 0건" })
          ]),
          b.note ? el("p", { class: "nt", text: b.note }) : null
        ]));
      });
      body = el("div", {}, [
        el("div", { class: "ans" }, [el("span", { class: "who", text: "AI 답변 원문" }), document.createTextNode(a.answer_text)]),
        bl
      ]);
    }
    return el("div", { class: "card span2" }, [head, cap, body]);
  }

  function presenceCard(x) {
    var p = x.brand_presence || { queries: [], hits: 0, checked: 0 };
    var chips = (p.queries || []).map(function (q) {
      var label = q.hit ? "노출" : (q.results === 0 ? "결과 없음" : "미노출");
      return el("div", { class: "p" }, [el("b", { text: q.query }), document.createTextNode(" — " + label + (q.results ? " (상위 " + q.results + "건 중 " + (q.our || []).length + "건 우리)" : "") )]);
    });
    return el("div", { class: "card" }, [
      el("h3", {}, [el("span", { text: "우리 브랜드 노출" }), el("span", { class: "pill " + (p.hits ? "" : "bad"), text: p.hits + "/" + p.checked })]),
      el("p", { class: "cap", text: "업종 키워드에 ‘aidodo’·‘kamf’·‘케이알시스’를 붙여 실제로 검색한 결과입니다. 결과 0건은 그 조합으로 잡히는 우리 페이지가 없다는 뜻입니다." }),
      el("div", { class: "pres" }, chips)
    ]);
  }

  function kwCard(x) {
    var chips = (x.target_keywords || []).map(function (k) {
      return el("span", { class: "kwchip" }, [document.createTextNode(k.keyword), el("small", { text: k.from + (k.hits ? " " + k.hits : "") })]);
    });
    return el("div", { class: "card" }, [
      el("h3", {}, [el("span", { text: "공략 키워드" }), el("span", { class: "pill gray", text: (x.target_keywords || []).length + "개" })]),
      el("p", { class: "cap", text: "자동완성에서 반복 등장한 추천·비용·조건형 질의와 AI가 제안한 키워드입니다. 이 문장 그대로를 우리 페이지 제목·H1·FAQ로 쓰는 것이 1차 작업입니다." }),
      el("div", { class: "kw" }, chips)
    ]);
  }

  function strategyCard(x) {
    var st = el("div", { class: "stg" });
    (x.strategy || []).forEach(function (s) {
      st.appendChild(el("div", { class: "s" }, [
        el("h4", { text: s.title }),
        el("p", { text: s.body }),
        s.evidence ? el("span", { class: "ev", text: s.evidence }) : null
      ]));
    });
    return el("div", { class: "card span2" }, [
      el("h3", { text: "공략 제안 (실측값에서만 만든 문장)" }),
      st
    ]);
  }

  function placesCard(x) {
    var groups = (x.map_places || []).filter(function (g) { return (g.items || []).length; });
    if (!groups.length) return null;
    var wrap = el("div");
    groups.forEach(function (g) {
      var pg = el("div", { class: "places" });
      g.items.forEach(function (p) {
        pg.appendChild(el("div", { class: "place" }, [el("b", { text: p.name }), el("span", { text: (p.address || "") + (p.type ? " · " + p.type : "") })]));
      });
      wrap.appendChild(el("p", { class: "res-q" }, [el("p", { class: "q", text: g.query + " · " + g.count + "곳" })]));
      wrap.appendChild(pg);
    });
    return el("div", { class: "card span2" }, [
      el("h3", {}, [el("span", { text: "지역 실재 매장 (공개 지도 실측)" }), el("span", { class: "pill gray", text: "OpenStreetMap" })]),
      el("p", { class: "cap", text: "KAMF 가입 대상이 되는 나트랑 현지 매장을 공개 지도 데이터로 확인한 목록입니다. 검색 인용 순위가 아니라 실재 확인용입니다." }),
      wrap
    ]);
  }

  function panel(x, idx) {
    var head = el("div", { class: "p-head" }, [
      el("div", {}, [
        el("h2", { text: x.name }),
        el("p", { class: "p-sub", text: x.segment + " · 착지 사이트 " + x.site.name + " (" + x.site.url + ")" })
      ]),
      el("div", {}, [
        x.kamf_target ? el("span", { class: "pill gold", text: "KAMF 타깃" }) : null,
        " ",
        el("span", { class: "pill gray", text: "수집 " + fmtShort(x.collected_at) })
      ])
    ]);
    var grid = el("div", { class: "grid2" }, [
      questionCard(x),
      aiQuestionCard(x),
      citeCard(x),
      aiCard(x),
      presenceCard(x),
      kwCard(x),
      strategyCard(x)
    ]);
    var pl = placesCard(x);
    if (pl) grid.appendChild(pl);
    return el("div", { class: "panel" + (idx === 0 ? " on" : ""), id: "p-" + x.key, role: "tabpanel", "aria-labelledby": "t-" + x.key }, [head, grid]);
  }

  function renderTabs(d) {
    var tabs = document.getElementById("tabs");
    var panels = document.getElementById("panels");
    clear(tabs); clear(panels);
    (d.industries || []).forEach(function (x, i) {
      var b = el("button", {
        id: "t-" + x.key, role: "tab", type: "button",
        "aria-selected": i === 0 ? "true" : "false", "aria-controls": "p-" + x.key,
        text: x.short || x.name,
        onclick: function () {
          Array.prototype.forEach.call(tabs.children, function (c) { c.setAttribute("aria-selected", c === b ? "true" : "false"); });
          Array.prototype.forEach.call(panels.children, function (p, j) { p.className = "panel" + (j === i ? " on" : ""); });
          b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
        }
      });
      tabs.appendChild(b);
      panels.appendChild(panel(x, i));
    });
  }

  function renderOverview(d) {
    var tb = document.getElementById("cmpBody");
    clear(tb);
    (d.industries || []).forEach(function (x) {
      var p = x.brand_presence || {};
      var aiN = (x.ai_answer && x.ai_answer.brands) ? x.ai_answer.brands.length : 0;
      tb.appendChild(el("tr", {}, [
        el("td", { class: "nm", text: x.name }),
        el("td", { text: String((x.questions || []).length) }),
        el("td", { text: String((x.cited_sites || []).length) }),
        el("td", { text: aiN ? aiN + "곳" : "미실측" }),
        el("td", { text: (p.hits || 0) + "/" + (p.checked || 0) }),
        el("td", {}, [el("a", { href: x.site.url, target: "_blank", rel: "noopener", text: x.site.url.replace("https://", "") })])
      ]));
    });
  }

  function renderMethod(d) {
    var m = d.method || {};
    var sl = document.getElementById("srcList");
    clear(sl);
    (m.sources || []).forEach(function (s) {
      sl.appendChild(el("li", {}, [el("b", { text: s.name + " — " }), document.createTextNode(s.gives + " "), el("code", { text: s.endpoint })]));
    });
    var cl = document.getElementById("caveatList");
    clear(cl);
    (m.caveats || []).forEach(function (c) { cl.appendChild(el("li", { text: c })); });
    document.getElementById("runInfo").textContent =
      "generated_at " + (d.generated_at || "—") + " · " + (d.generated_by || "") + " · 소요 " + Math.round((d.elapsed_ms || 0) / 1000) + "초 · " + (m.note || "");
    document.getElementById("stamp").textContent = "수집 " + fmtTime(d.generated_at);
    document.getElementById("srcCount").textContent = "출처 " + ((m.sources || []).length) + "개";
    document.getElementById("dlJson").setAttribute("href", SRC + "?t=" + Date.now());
  }

  function csv(rows) {
    return "\ufeff" + rows.map(function (r) {
      return r.map(function (c) {
        var s = String(c === null || c === undefined ? "" : c).replace(/"/g, '""');
        return /[",\n]/.test(s) ? '"' + s + '"' : s;
      }).join(",");
    }).join("\r\n");
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
  }
  function bindDownloads() {
    document.getElementById("dlQ").addEventListener("click", function () {
      if (!DATA) return;
      var rows = [["업종", "질문", "같은질문_검색어수", "최고순위", "출처", "의도"]];
      (DATA.industries || []).forEach(function (x) {
        (x.questions || []).forEach(function (q) {
          rows.push([x.name, q.text, q.hits, q.best_rank, (q.sources || []).join("/"), q.intent_label]);
        });
      });
      download("industry-questions-" + (DATA.generated_at || "").slice(0, 10) + ".csv", csv(rows));
    });
    document.getElementById("dlCite").addEventListener("click", function () {
      if (!DATA) return;
      var rows = [["업종", "도메인", "대표제목", "노출횟수", "등장질의수", "최고순위", "우리도메인"]];
      (DATA.industries || []).forEach(function (x) {
        (x.cited_sites || []).forEach(function (s) {
          rows.push([x.name, s.host, s.sample_title, s.hits, s.queries, s.best_rank, s.our ? "Y" : (s.affiliate ? "계열" : "")]);
        });
      });
      download("industry-citations-" + (DATA.generated_at || "").slice(0, 10) + ".csv", csv(rows));
    });
  }

  function fail(msg) {
    var host = document.getElementById("panels");
    clear(host);
    host.appendChild(el("div", { class: "empt", style: "margin:18px 0" }, [
      el("b", { text: "데이터를 불러오지 못했습니다" }),
      document.createTextNode(msg + " — 잠시 뒤 새로고침하거나 ../data/industry-trends.json 을 직접 열어 보세요.")
    ]));
  }

  function boot() {
    fetch(SRC + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        DATA = d;
        renderStats(d);
        renderTabs(d);
        renderOverview(d);
        renderMethod(d);
        bindDownloads();
      })
      .catch(function (e) { fail(String(e && e.message || e)); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
