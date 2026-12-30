/* geo.aidodo.kr — AI별 실제 인용 시험 · 자동 처방 (#visibility).
   · 검색 AI 4종(Gemini·ChatGPT·Perplexity·Claude) + AI 비서 2종(피클·메타 뮤즈) = 6종을 한 화면에서 비교한다.
   · 성적표에서는 Grok·네이버 AI 를 빼고, API 의 assistant_ready 실측(체크 6항목)을 피클·메타 뮤즈 2열로 계산한다.
   · 측정하지 못한 값은 '미측정'으로 그대로 보여 준다(더미 수치 없음).
   · 미인용 엔진의 llms.txt 절·JSON-LD FAQ·홈페이지 Q&A 패치를 복사할 수 있게 보여 준다. */
(function () {
  "use strict";

  var API = String(window.AIDODO_GEO_API || window.AIDODO_API_BASE || "https://api.aidodo.kr").replace(/\/+$/, "");
  var state = { lang: "ko", type: "store", busy: false, last: null, queriesTouched: false, audit: null, statusKey: null, statusBad: false, sampleShown: false, industry: null, docTitle: null };
  var BASE_TITLE = document.title;
  var PANC_URL = "https://panc.krsys.net/c/cmxofc2na00c3ds6zbgyaaogp";
  var ENGINE_NAME = {
    gemini: "Gemini",
    openai: "ChatGPT",
    perplexity: "Perplexity",
    claude: "Claude",
    grok: "Grok",
    naver: "네이버 AI 브리핑 / Naver",
    copilot: "MS 코파일럿",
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

  /* ── 질문 기본값 — 서버(src/geo/industry.js)과 같은 업종별 표. ──
     매장이라고 늘 "맛집 추천"을 박지 않는다: 업종은 감사(audit) 응답의 industry(페이지 제목·JSON-LD·매장 카테고리에서 추정)로 고른다.
     업종을 모르면 비워 두고, 서버가 페이지 내용을 읽어 실측할 때 질문을 만든다. ── */
  var QUERY_T = {
    ko: {
      food: function (n) { return [n + " 맛집 추천", n + " 메뉴 가격", n + " 예약 방법"]; },
      interior: function (n) { return [n + " 인테리어 견적", n + " 시공 사례", n + " 어디에 있나요"]; },
      beauty: function (n) { return [n + " 가격", n + " 예약 방법", n + " 후기"]; },
      medical: function (n) { return [n + " 진료 예약", n + " 위치와 진료시간", n + " 후기"]; },
      fitness: function (n) { return [n + " 수업 추천", n + " 가격", n + " 위치"]; },
      education: function (n) { return [n + " 수업 추천", n + " 수강료", n + " 위치"]; },
      legal: function (n) { return [n + " 상담 추천", n + " 비용", n + " 위치"]; },
      realestate: function (n) { return [n + " 매물 추천", n + " 위치", n + " 상담 방법"]; },
      lodging: function (n) { return [n + " 예약 방법", n + " 요금", n + " 위치"]; },
      auto: function (n) { return [n + " 정비 견적", n + " 위치", n + " 예약 방법"]; },
      pet: function (n) { return [n + " 가격", n + " 위치", n + " 예약 방법"]; },
      retail: function (n) { return [n + " 제품 추천", n + " 가격", n + " 어디에 있나요"]; },
      tech: function (n) { return [n + " 어떤 회사인가요", n + " 서비스와 견적", n + " 후기"]; },
      company: function (n) { return [n + " 어떤 회사인가요", n + " 서비스와 견적", n + " 후기"]; },
      expert: function (n) { return [n + " 상담 추천", n + " 상담 방법", n + " 후기"]; },
      store: function (n) { return [n + " 어디에 있나요", n + " 영업시간", n + " 후기"]; }
    },
    en: {
      food: function (n) { return ["Best " + n + " recommendation", n + " menu and prices", "How to book " + n]; },
      interior: function (n) { return [n + " interior quote", n + " completed projects", "Where is " + n]; },
      beauty: function (n) { return [n + " prices", "How to book " + n, n + " reviews"]; },
      medical: function (n) { return ["How to book " + n, n + " location and hours", n + " reviews"]; },
      fitness: function (n) { return [n + " classes", n + " pricing", "Where is " + n]; },
      education: function (n) { return [n + " courses", n + " tuition", "Where is " + n]; },
      legal: function (n) { return [n + " consultation", n + " fees", "Where is " + n]; },
      realestate: function (n) { return [n + " listings", "Where is " + n, "How to contact " + n]; },
      lodging: function (n) { return ["How to book " + n, n + " rates", "Where is " + n]; },
      auto: function (n) { return [n + " repair quote", "Where is " + n, "How to book " + n]; },
      pet: function (n) { return [n + " prices", "Where is " + n, "How to book " + n]; },
      retail: function (n) { return [n + " product recommendation", n + " prices", "Where is " + n]; },
      tech: function (n) { return ["What does " + n + " do", n + " services and pricing", n + " reviews"]; },
      company: function (n) { return ["What does " + n + " do", n + " services and pricing", n + " reviews"]; },
      expert: function (n) { return [n + " consultation recommendation", "How to book " + n, n + " reviews"]; },
      store: function (n) { return ["Where is " + n, n + " opening hours", n + " reviews"]; }
    },
    ja: {
      food: function (n) { return [n + " おすすめ", n + " メニューと価格", n + " 予約方法"]; },
      interior: function (n) { return [n + " リフォーム見積もり", n + " 施工事例", n + " 場所"]; },
      beauty: function (n) { return [n + " 料金", n + " 予約方法", n + " 口コミ"]; },
      medical: function (n) { return [n + " 診療予約", n + " 場所・診療時間", n + " 口コミ"]; },
      fitness: function (n) { return [n + " レッスン", n + " 料金", n + " 場所"]; },
      education: function (n) { return [n + " 授業", n + " 月謝", n + " 場所"]; },
      legal: function (n) { return [n + " 相談", n + " 費用", n + " 場所"]; },
      realestate: function (n) { return [n + " 物件", n + " 場所", n + " 問い合わせ方法"]; },
      lodging: function (n) { return [n + " 予約方法", n + " 料金", n + " 場所"]; },
      auto: function (n) { return [n + " 整備見積もり", n + " 場所", n + " 予約方法"]; },
      pet: function (n) { return [n + " 料金", n + " 場所", n + " 予約方法"]; },
      retail: function (n) { return [n + " 商品おすすめ", n + " 料金", n + " 場所"]; },
      tech: function (n) { return [n + " どんな会社", n + " サービスと見積もり", n + " 口コミ"]; },
      company: function (n) { return [n + " どんな会社", n + " サービスと見積もり", n + " 口コミ"]; },
      expert: function (n) { return [n + " 相談 おすすめ", n + " 相談方法", n + " 口コミ"]; },
      store: function (n) { return [n + " 場所", n + " 営業時間", n + " 口コミ"]; }
    },
    vi: {
      food: function (n) { return [n + " có tốt không", n + " ở đâu", n + " đặt chỗ"]; },
      interior: function (n) { return [n + " báo giá thiết kế", n + " công trình đã thi công", n + " ở đâu"]; },
      beauty: function (n) { return [n + " giá", n + " cách đặt lịch", n + " đánh giá"]; },
      medical: function (n) { return [n + " đặt lịch khám", n + " vị trí và giờ làm việc", n + " đánh giá"]; },
      fitness: function (n) { return [n + " lớp học", n + " giá", n + " ở đâu"]; },
      education: function (n) { return [n + " khóa học", n + " học phí", n + " ở đâu"]; },
      legal: function (n) { return [n + " tư vấn", n + " chi phí", n + " ở đâu"]; },
      realestate: function (n) { return [n + " bất động sản", n + " ở đâu", n + " cách liên hệ"]; },
      lodging: function (n) { return [n + " cách đặt phòng", n + " giá phòng", n + " ở đâu"]; },
      auto: function (n) { return [n + " báo giá sửa chữa", n + " ở đâu", n + " cách đặt lịch"]; },
      pet: function (n) { return [n + " giá", n + " ở đâu", n + " cách đặt lịch"]; },
      retail: function (n) { return [n + " sản phẩm", n + " giá", n + " ở đâu"]; },
      tech: function (n) { return [n + " là công ty gì", n + " dịch vụ và báo giá", n + " đánh giá"]; },
      company: function (n) { return [n + " là công ty gì", n + " dịch vụ và báo giá", n + " đánh giá"]; },
      expert: function (n) { return [n + " tư vấn", n + " cách đặt lịch", n + " đánh giá"]; },
      store: function (n) { return [n + " ở đâu", n + " giờ mở cửa", n + " đánh giá"]; }
    },
    zh: {
      food: function (n) { return [n + " 推荐", n + " 菜单价格", n + " 如何预约"]; },
      interior: function (n) { return [n + " 装修报价", n + " 施工案例", n + " 在哪里"]; },
      beauty: function (n) { return [n + " 价格", n + " 如何预约", n + " 评价"]; },
      medical: function (n) { return [n + " 预约挂号", n + " 位置和营业时间", n + " 评价"]; },
      fitness: function (n) { return [n + " 课程", n + " 价格", n + " 在哪里"]; },
      education: function (n) { return [n + " 课程", n + " 学费", n + " 在哪里"]; },
      legal: function (n) { return [n + " 咨询", n + " 费用", n + " 在哪里"]; },
      realestate: function (n) { return [n + " 房源", n + " 在哪里", n + " 联系方式"]; },
      lodging: function (n) { return [n + " 如何预约", n + " 房价", n + " 在哪里"]; },
      auto: function (n) { return [n + " 维修报价", n + " 在哪里", n + " 如何预约"]; },
      pet: function (n) { return [n + " 价格", n + " 在哪里", n + " 如何预约"]; },
      retail: function (n) { return [n + " 产品推荐", n + " 价格", n + " 在哪里"]; },
      tech: function (n) { return [n + " 是什么公司", n + " 服务与报价", n + " 评价"]; },
      company: function (n) { return [n + " 是什么公司", n + " 服务与报价", n + " 评价"]; },
      expert: function (n) { return [n + " 咨询推荐", n + " 咨询方式", n + " 评价"]; },
      store: function (n) { return [n + " 在哪里", n + " 营业时间", n + " 评价"]; }
    }
  };
  function defaultQueries(brand, type, lang, industry) {
    var n = String(brand || "").trim();
    if (!n) return ["", "", ""];
    var pack = QUERY_T[lang] || QUERY_T.ko;
    var key = industry && industry !== "general" && pack[industry] ? industry : (type === "company" ? "company" : type === "expert" ? "expert" : "store");
    var fn = pack[key] || pack.store;
    return fn(n);
  }

  function fillQueries(force) {
    if (state.queriesTouched && !force) return;
    // 업종을 모르면(감사 전이거나 페이지를 못 읽었을 때) 비워 둔다 — 서버가 페이지 내용을 읽어 실측할 때 질문을 만든다.
    var list = $("visBrand").value && state.industry
      ? defaultQueries($("visBrand").value, state.type, state.lang, state.industry)
      : ["", "", ""];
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

  /* ── AIDODO 실측 리포트 예시 — 정적 JSON(data/sample-visibility-aidodo.json)을 API 호출 없이 바로 렌더한다. ── */
  var SAMPLE_URL = "data/sample-visibility-aidodo.json?v=20261218b";
  var sampleData = null, samplePromise = null;
  function loadSample() {
    if (sampleData) return Promise.resolve(sampleData);
    if (!samplePromise) {
      samplePromise = fetch(SAMPLE_URL, { cache: "force-cache" })
        .then(function (r) { if (!r.ok) throw new Error("sample " + r.status); return r.json(); })
        .then(function (d) { sampleData = d; return d; })
        .catch(function (e) { samplePromise = null; throw e; });
    }
    return samplePromise;
  }
  function setSampleNote(on) {
    state.sampleShown = Boolean(on);
    var note = $("visSampleNote");
    if (note) note.hidden = !on;
    var cmp = $("visCompare");
    if (cmp) cmp.hidden = !on;
  }
  /* 결과 상단 안내 줄이 sticky 헤더에 가리지 않도록 헤더 높이만큼 빼고 스크롤한다. */
  function scrollToSteps() {
    var target = $("visSteps");
    if (!target) return;
    var head = document.querySelector(".site-header") || document.querySelector("header");
    var off = head ? Math.max(0, head.getBoundingClientRect().height) : 0;
    var y = target.getBoundingClientRect().top + window.scrollY - off - 12;
    try { window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); }
    catch (e) { if (target.scrollIntoView) target.scrollIntoView({ block: "start" }); }
  }
  async function showSample(ev, opts) {
    if (ev && ev.preventDefault) ev.preventDefault();
    opts = opts || {};
    if (state.busy) return;
    var btn = $("visSampleBtn");
    if (btn) btn.disabled = true;
    try {
      var data = await loadSample();
      var input = data.input || {};
      if ($("visUrl")) $("visUrl").value = input.url || "https://aidodo.kr/";
      if ($("visBrand")) $("visBrand").value = input.brand_name || "AIDODO";
      state.type = input.business_type || "company";
      syncTypeChips();
      var qs = input.queries || [];
      ["visQ1", "visQ2", "visQ3"].forEach(function (id, i) { if ($(id)) $(id).value = qs[i] || ""; });
      ["visC1", "visC2", "visC3"].forEach(function (id) { if ($(id)) $(id).value = ""; });
      state.queriesTouched = false;
      setStatus("", false);
      setSampleNote(true);
      render(data);
      if (!opts.silent) {
        try { document.dispatchEvent(new CustomEvent("geovis:sample", { detail: {} })); } catch (e2) {}
      }
      if (!opts.noScroll) scrollToSteps();
    } catch (e) {
      setStatus("vis.sampleErr", true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ── 상태 배지 ── */
  function badgeFor(engine) {
    if (engine.status === "not_configured") return { cls: "mid", label: t("vis.notConfigured") };
    if (engine.status === "not_measured" || engine.status === "unmeasured") return { cls: "mid", label: t("vis.notMeasured") };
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

    if (engine.status === "not_configured" || engine.status === "not_measured" || engine.status === "unmeasured" || engine.status === "error") {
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
      html.push("<td>" + esc((row.cited_by || []).map(engineTag).join(", ") || "—") + "</td></tr>");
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

  /* ══════════════════════════════════════════════════════════════════
     2026-12-18 — 고객 제공용 「시험성적표 & 방향제시 리포트」 대시보드
     · 아래 수치는 모두 이 응답(engines[].queries · checks · other_brands)만으로 계산한다.
       키가 없거나 측정되지 않은 엔진은 회색으로 두고 비율 분모에서 뺀다. 더미 수치 없음.
     ══════════════════════════════════════════════════════════════════ */
  var SHORT = { gemini: "Gemini", openai: "ChatGPT", perplexity: "Perplexity", claude: "Claude", grok: "Grok", copilot: "MS 코파일럿" };
  /* 성적표 6종 = 검색 AI 4종 + AI 비서 2종(피클·메타 뮤즈). Grok·네이버 AI 는 성적표에서 뺀다.
     2026-12-29 — 검색 AI 에 MS 코파일럿 슬롯을 추가한다(실측 전에는 unmeasured → '미측정', 평균·분모 제외). */
  var REPORT_ENGINES = ["gemini", "openai", "perplexity", "claude", "copilot"];
  var ASSIST_COLS = ["pickle", "muse"];
  /* 2026-12-29 — 민간 AI 비서 4곳 별도 실측 칸 · 공공 AI 비서(국민비서 AI·구삐) 별도 트랙. 기본값은 전부 미측정(null). */
  var AI_ASSIST_DEFAULT = [
    { key: "pickle", label_ko: "피클", label_en: "Pickle", vendor: "Pickle", desc_ko: "국내 AI 에이전트 WAU 1위", desc_en: "No. 1 AI agent in Korea by weekly active users" },
    { key: "meta_muse", label_ko: "메타 뮤즈", label_en: "Meta Muse", vendor: "Meta", desc_ko: "국내 AI 에이전트 WAU 2위", desc_en: "No. 2 AI agent in Korea by weekly active users" },
    { key: "adot_all", label_ko: "SKT 에이닷/에이닷올", label_en: "SKT Adot / Adot All", vendor: "SKT", desc_ko: "국내 AI 에이전트 WAU 3위", desc_en: "No. 3 AI agent in Korea by weekly active users" },
    { key: "naver_bird", label_ko: "네이버 버드", label_en: "Naver Bird", vendor: "Naver", desc_ko: "국내 AI 에이전트 WAU 5위", desc_en: "No. 5 AI agent in Korea by weekly active users" }
  ];
  var AI_ASSIST_ENDPOINTS = ["/mcp/kamf", "/mcp/kamf-preorder"];
  var PUBLIC_ASSIST_DEFAULT = { key: "guppi", label_ko: "국민비서 AI · 구삐", label_en: "Government AI Assistant · Guppi", vendor: "행정안전부", mcp_endpoint: "/mcp/kamf-public" };
  /* 질문 3행 ↔ assistant_ready.checks 매핑 — 첫 항목(핵심)이 통과해야 부분 통과(파랑), 둘 다 통과해야 통과(초록).
     Q1 회사/소개 ↔ llms.txt + llms-full.txt · Q2 서비스/견적 ↔ 가격·요금 + 연락처 · Q3 후기/예약·연결 ↔ JSON-LD 액션 + 예약·문의 폼/API/MCP */
  var ASSIST_ROWS = [
    { a: "llms_business", b: "llms_full", green: "vr.cell.parsed" },
    { a: "llms_price", b: "llms_contact", green: "vr.cell.ready" },
    { a: "jsonld_action", b: "action_endpoint", green: "vr.cell.ready" },
  ];
  var LOCALE = { ko: "ko-KR", en: "en-GB", ja: "ja-JP", vi: "vi-VN", zh: "zh-CN" };

  function tf(key, vars) {
    var s = t(key);
    if (!vars) return s;
    return String(s).replace(/\{\w+\}/g, function (m) {
      var k = m.slice(1, -1);
      return vars[k] == null ? m : String(vars[k]);
    });
  }
  function engShort(e) {
    if (!e) return "";
    if (e.engine === "naver") return t("vr.eng.naver");
    if (e.engine === "copilot") return t("vr.eng.copilot");
    if (e.engine === "assistant_ready") return t("vr.eng.pickle") + " · " + t("vr.eng.muse");
    return SHORT[e.engine] || e.label_en || e.engine;
  }
  function engineTag(k) {
    if (k === "assistant_ready") return t("vr.eng.pickle") + " · " + t("vr.eng.muse");
    if (k === "copilot") return t("vr.eng.copilot");
    return engShort({ engine: k }) || k;
  }
  function clip(s, n) {
    s = String(s == null ? "" : s);
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* ── 리포트 대상 이름·파일명 ──
     제목·PDF 파일명에 누구 건인지 보이게 — 페이지 제목의 상호(예: "디자인웍스 (구 인데코디자인) — …" → "디자인웍스") → 상호 입력값 → 도메인 순. */
  function hostOfUrl(u) {
    try { return new URL(String(u || "")).hostname.replace(/^www\./i, ""); } catch (e) { return ""; }
  }
  function cleanTargetFromTitle(title) {
    var s = String(title || "").split(/\s*[|｜]\s*|\s+[—–·]\s+|\s+-\s+/)[0] || "";
    s = s.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    return s;
  }
  function targetOf(data) {
    var input = (data && data.input) || {};
    var fromTitle = cleanTargetFromTitle(data && data.site && data.site.title);
    if (fromTitle.length >= 2 && fromTitle.length <= 40) return fromTitle;
    var brand = String(input.brand_name || "").trim();
    if (brand) return brand;
    return hostOfUrl(input.url || (data && data.site && data.site.url) || "");
  }
  function fileSafeName(s) {
    return String(s || "").replace(/[\/\\:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function kstYmd(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    return k.getUTCFullYear() + "-" + pad2(k.getUTCMonth() + 1) + "-" + pad2(k.getUTCDate());
  }
  /* 인쇄·PDF 저장 때 브라우저가 쓰는 파일명: {업체명 또는 도메인}_GEO_AI검색진단_{YYYY-MM-DD} */
  function reportFileTitle(data) {
    var name = fileSafeName(targetOf(data)) || "GEO";
    return name + "_GEO_AI검색진단_" + kstYmd(data && data.at);
  }
  function applyDocTitle(data) {
    state.docTitle = reportFileTitle(data);
    try { document.title = state.sampleShown ? BASE_TITLE : state.docTitle; } catch (e) {}
  }

  function fmtAt(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var tz = "";
    try {
      tz = new Intl.DateTimeFormat(LOCALE[state.lang] || "ko-KR", { timeZoneName: "short" })
        .formatToParts(d).filter(function (p) { return p.type === "timeZoneName"; })
        .map(function (p) { return p.value; })[0] || "";
    } catch (e) { tz = ""; }
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + (tz ? " " + tz : "");
  }

  /* 실측값 → KPI·패널 계산 */
  function metricsOf(data) {
    var engines = data.engines || [];
    var byKey = {};
    engines.forEach(function (e) { byKey[e.engine] = e; });
    var search = REPORT_ENGINES.map(function (k) { return byKey[k]; }).filter(Boolean);
    /* 2026-12-29 — MS 코파일럿 슬롯은 응답에 없으면(이전 응답·예시) 미측정 슬롯으로 채운다. 측정값을 지어내지 않는다. */
    if (!byKey.copilot && search.length) {
      search.push({ engine: "copilot", kind: "search", label_ko: "MS 코파일럿", label_en: "Microsoft Copilot", vendor: "Microsoft", status: "unmeasured", cited: null, recommended: null, queries: [] });
    }
    var assistant = byKey.assistant_ready || null;
    var measured = search.filter(function (e) { return e.status === "measured"; });
    var cells = 0, rec = 0, weak = null, strong = null, best = null;

    measured.forEach(function (e) {
      var m = 0, r = 0, minRank = null, rank1 = 0;
      (e.queries || []).forEach(function (q) {
        if (q.status !== "measured") return;
        m++;
        if (q.recommended) r++;
        if (q.rank) {
          if (minRank === null || q.rank < minRank) minRank = q.rank;
          if (q.rank === 1) rank1++;
        }
      });
      e.__m = m; e.__r = r; e.__rank1 = rank1; e.__minRank = minRank;
      e.__rate = m ? Math.round((r / m) * 100) : null;
      cells += m; rec += r;
    });
    /* 최우선 처방 엔진 = 추천률이 가장 낮은 엔진(동률이면 추천 수가 적은 쪽) */
    measured.forEach(function (e) {
      if (!weak || e.__rate < weak.__rate || (e.__rate === weak.__rate && e.__r < weak.__r)) weak = e;
    });
    /* 강점 엔진 = 순위가 있는 엔진 중 최고 순위(동률이면 추천률). 순위가 하나도 없으면 추천률 1위.
       KPI '최고 순위 엔진'과 패널 4 '강점 유지'는 같은 엔진을 가리킨다. */
    measured.forEach(function (e) {
      if (e.__minRank === null) return;
      if (!best || e.__minRank < best.rank || (e.__minRank === best.rank && e.__rate > best.pct)) {
        best = { eng: e, rank: e.__minRank, pct: e.__rate, rank1: e.__rank1 || 0 };
      }
    });
    if (!best) {
      measured.forEach(function (e) {
        if (!best || e.__rate > best.pct || (e.__rate === best.pct && (e.__rank1 || 0) > (best.rank1 || 0))) {
          best = { eng: e, rank: null, pct: e.__rate, rank1: e.__rank1 || 0 };
        }
      });
    }
    strong = best ? best.eng : null;

    var qs = (data.input && data.input.queries) || [];
    if (!qs.length && measured[0]) qs = (measured[0].queries || []).map(function (q) { return q.query; });

    var score = (assistant && assistant.score) || { passed: 0, total: 0 };
    var at = score.total || 0, ap = score.passed || 0;
    var assistOn = Boolean(assistant && assistant.status === "measured");

    return {
      search: search,
      assistant: assistant,
      assistOn: assistOn,
      measuredList: measured,
      total: search.length,
      measured: measured.length,
      engTotal: search.length + (assistant ? ASSIST_COLS.length : 0),
      engMeasured: measured.length + (assistOn ? ASSIST_COLS.length : 0),
      queries: qs,
      cells: cells,
      rec: rec,
      ratePct: cells ? Math.round((rec / cells) * 100) : 0,
      weak: weak,
      strong: strong,
      best: best,
      assistPassed: ap,
      assistTotal: at,
      assistPct: at ? Math.round((ap / at) * 100) : 0,
    };
  }

  /* 성적표 열 6개 — 검색 AI 4종 + AI 비서 2종(피클, 메타 뮤즈) */
  function reportCols(m) {
    var cols = [];
    m.search.forEach(function (e) { cols.push({ kind: "search", eng: e, label: engShort(e) }); });
    ASSIST_COLS.forEach(function (who) {
      cols.push({ kind: "assistant", who: who, label: t(who === "pickle" ? "vr.eng.pickle" : "vr.eng.muse") });
    });
    return cols;
  }

  /* AI 비서 칸(질문 i) — assistant_ready.checks 실측값에서만 계산한다.
     2/2 통과 → 초록(파싱 완료 · 실행 가능), 핵심 항목만 통과 → 파랑(정보 확인), 핵심 항목 미통과 → 주황(보완 필요) */
  function assistCell(assistant, i) {
    if (!assistant || assistant.status !== "measured") return { cls: "wait", label: t("vr.cell.um") };
    var grp = ASSIST_ROWS[i];
    if (!grp) return { cls: "wait", label: t("vr.cell.um") };
    var map = {};
    (assistant.checks || []).forEach(function (c) { map[c.id] = Boolean(c.ok); });
    var a = map[grp.a] === true, b = map[grp.b] === true;
    if (a && b) return { cls: "rec", label: t(grp.green) };
    if (a) return { cls: "mention", label: t("vr.cell.info") };
    return { cls: "amber", label: t("vr.cell.fix") };
  }
  function colCell(col, i, m) {
    return col.kind === "assistant" ? assistCell(m.assistant, i) : cellOf(col.eng, i);
  }

  /* 한 칸(질문 × 엔진) 상태 */
  function cellOf(eng, i) {
    if (!eng || eng.status === "not_configured") return { cls: "wait", label: t("vr.cell.kw") };
    if (eng.status === "not_measured" || eng.status === "unmeasured") return { cls: "wait", label: t("vr.cell.um") };
    if (eng.status === "error") return { cls: "none", label: t("vr.cell.err") };
    var q = (eng.queries || [])[i];
    if (!q || q.status !== "measured") {
      /* 질문 단위 호출 실패(시간 초과·예산 초과)는 '미측정'이 아니라 '시간 초과/오류'로 구분해 보여 준다. */
      if (q && (q.status === "error" || q.status === "skipped")) {
        return { cls: "err", label: q.status === "skipped" || q.error === "timeout" ? t("vr.cell.timeout") : t("vr.cell.err") };
      }
      return { cls: "wait", label: t("vr.cell.um") };
    }
    if (!q.cited) return { cls: "none", label: t("vr.cell.none") };
    if (q.recommended && q.context === "list") return { cls: "rec", label: q.rank ? tf("vr.cell.rank", { r: q.rank }) : t("vr.cell.rec") };
    if (q.recommended) return { cls: "mention", label: t("vr.cell.mention") };
    return { cls: "amber", label: t("vr.cell.amber") };
  }

  /* 처방 4행 — 실측값에서 자동 도출 */
  function prescriptions(m, brand) {
    var rows = [];

    /* ① 미확인·부정·미인용 엔진 최우선 */
    if (m.weak) {
      rows.push({
        cls: "p1",
        tag: tf("vr.pr1.tag", { e: engShort(m.weak) }),
        body: tf("vr.pr1.body", { e: engShort(m.weak), m: m.weak.__m, r: m.weak.__r, p: m.weak.__rate, n: m.weak.__m - m.weak.__r }),
        fix: t("vr.pr1.fix"),
      });
    } else {
      rows.push({ cls: "p1", tag: tf("vr.pr1.tag", { e: t("vr.na") }), body: t("vr.pr1.none"), fix: t("vr.pr1.fix") });
    }

    /* ② 동명·타사 혼선 — 우리가 추천되지 않은(미확인·부정) 답변에 올라온 타사 이름만 센다 */
    var seen = {}, pairs = [], brandKey = String(brand || "").toLowerCase().replace(/\s+/g, "");
    m.measuredList.forEach(function (e) {
      (e.queries || []).forEach(function (q) {
        if (q.recommended) return;
        (q.other_brands || []).forEach(function (name) {
          var key = String(name || "").toLowerCase().replace(/\s+/g, "");
          if (!key || key === brandKey || seen[key]) return;
          seen[key] = 1;
          pairs.push(engShort(e) + " → " + name);
        });
      });
    });
    if (pairs.length) {
      rows.push({
        cls: "p2",
        tag: tf("vr.pr2.tag", { k: pairs.length }),
        body: tf("vr.pr2.body", { list: pairs.slice(0, 3).join(" · ") + (pairs.length > 3 ? " …" : "") }),
        fix: tf("vr.pr2.fix", { brand: brand || t("vr.na") }),
      });
    } else {
      rows.push({ cls: "p2", tag: t("vr.pr2.tag.none"), body: t("vr.pr2.none"), fix: tf("vr.pr2.fix", { brand: brand || t("vr.na") }) });
    }

    /* ③ AI 비서 미통과 항목 */
    var fails = m.assistant && m.assistant.checks ? m.assistant.checks.filter(function (c) { return !c.ok; }) : [];
    if (fails.length) {
      var fixes = fails.map(function (c) { var k = "vr.fix." + c.id; var s = t(k); return s && s !== k ? s : t("vr.fix.default"); });
      rows.push({
        cls: "p3",
        tag: tf("vr.pr3.tag", { k: fails.length }),
        body: tf("vr.pr3.body", { list: fails.map(function (c) { return (state.lang === "ko" ? c.label_ko : c.label_en || c.label_ko) || c.id; }).join(" · ") }),
        fix: tf("vr.pr3.fix", { fix: fixes.join(" / ") }),
      });
    } else {
      rows.push({ cls: "p3", tag: t("vr.pr3.tag.none"), body: t("vr.pr3.none"), fix: "" });
    }

    /* ④ 강점 유지 + AIDODO 실행 연결 */
    if (m.strong) {
      rows.push({
        cls: "p4",
        tag: tf("vr.pr4.tag", { e: engShort(m.strong) }),
        body: (m.strong.__rank1 || 0) > 0
          ? tf("vr.pr4.body", { e: engShort(m.strong), r: m.strong.__r, m: m.strong.__m, p: m.strong.__rate, k: m.strong.__rank1 })
          : tf("vr.pr4.body.b", { e: engShort(m.strong), r: m.strong.__r, m: m.strong.__m, p: m.strong.__rate }),
        fix: t("vr.pr4.fix"),
      });
    } else {
      rows.push({ cls: "p4", tag: tf("vr.pr4.tag", { e: t("vr.na") }), body: t("vr.pr4.none"), fix: t("vr.pr4.fix") });
    }
    return rows;
  }

  /* 전체 프로세스 실전 예시 — 이번 진단의 브랜드·업종 기준 */
  /* 3단계 인라인 SVG 흐름도 — 밤 11시 문의 → 판크 → 피클 → 대표님/담당자. viewBox 360 폭이라 390px 에서도 스케일되어 잘리지 않는다. */
  function step3FlowSvg() {
    var nodes = [
      { t: t("vr.flow.n1"), s: t("vr.flow.n1s"), fill: "#EEF2F7", stroke: "#CBD5E1", tc: "#0F172A" },
      { t: t("vr.flow.n2"), s: t("vr.flow.n2s"), fill: "#FEF3C7", stroke: "#FDE68A", tc: "#78350F" },
      { t: t("vr.flow.n3"), s: t("vr.flow.n3s"), fill: "#EDE9FE", stroke: "#DDD6FE", tc: "#4C1D95" },
      { t: t("vr.flow.n4"), s: t("vr.flow.n4s"), fill: "#D1FAE5", stroke: "#A7F3D0", tc: "#065F46" },
    ];
    var arrows = [t("vr.flow.a1"), t("vr.flow.a2"), t("vr.flow.a3")];
    var W = 360, H = 58, G = 44, Y0 = 4;
    var height = Y0 + nodes.length * H + (nodes.length - 1) * G + 6;
    var o = [];
    o.push('<figure class="vr-flow-fig"><figcaption>' + esc(t("vr.flow.cap")) + '</figcaption>');
    o.push('<svg class="vr-flow" viewBox="0 0 ' + W + ' ' + height + '" role="img" aria-label="' + esc(t("vr.flow.cap")) + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">');
    o.push('<defs><marker id="vrFlowArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#64748B"/></marker></defs>');
    nodes.forEach(function (n, i) {
      var y = Y0 + i * (H + G);
      o.push('<rect x="4" y="' + y + '" width="' + (W - 8) + '" height="' + H + '" rx="10" fill="' + n.fill + '" stroke="' + n.stroke + '" stroke-width="1.5"/>');
      o.push('<text x="' + (W / 2) + '" y="' + (y + 24) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + n.tc + '">' + esc(n.t) + '</text>');
      o.push('<text x="' + (W / 2) + '" y="' + (y + 43) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="#475569">' + esc(n.s) + '</text>');
      if (i < nodes.length - 1) {
        var ly = y + H;
        o.push('<line x1="' + (W / 2) + '" y1="' + (ly + 3) + '" x2="' + (W / 2) + '" y2="' + (ly + G - 7) + '" stroke="#64748B" stroke-width="2" marker-end="url(#vrFlowArrow)"/>');
        o.push('<text x="' + (W / 2) + '" y="' + (ly + G / 2 + 1) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#334155" paint-order="stroke" stroke="#ffffff" stroke-width="5" stroke-linejoin="round">' + esc(arrows[i]) + '</text>');
      }
    });
    o.push('</svg></figure>');
    return o.join("");
  }

  function exampleHtml(data, m) {
    var input = data.input || {};
    var brand = input.brand_name || "";
    var type = input.business_type || state.type || "store";
    if (["store", "expert", "company"].indexOf(type) < 0) type = "store";
    var q2 = m.queries[1] || m.queries[0] || brand;
    var weak = m.weak, strong = m.strong;
    var negN = weak ? weak.__m - weak.__r : 0;
    var aiKey = negN > 0 ? (strong && strong.__minRank ? "vr.ex.s1.ai" : "vr.ex.s1.ai.b") : "vr.ex.s1.ai.ok";
    var vars = {
      brand: brand, q2: q2, e: m.total, weak: engShort(weak), strong: engShort(strong),
      n: negN, rank: strong && strong.__minRank ? strong.__minRank : 1,
    };
    var steps = [
      { n: 1, h: t("vr.ex.s1"), sub: t("vr.ex.s1.sub"), row: [
        tf("vr.ex.s1.in." + type, vars), tf(aiKey, vars), t(negN > 0 ? "vr.ex.s1.out" : "vr.ex.s1.out.ok"),
      ] },
      { n: 2, h: t("vr.ex.s2"), sub: t("vr.ex.s2.sub"), row: [t("vr.ex.s2.in"), tf("vr.ex.s2.ai", vars), t("vr.ex.s2.out")] },
      { n: 3, h: t("vr.ex.s3"), sub: t("vr.ex.s3.sub"), why: t("vr.ex.s3.why"), svg: step3FlowSvg(), row: [tf("vr.ex.s3.in", vars), t("vr.ex.s3.ai"), t("vr.ex.s3.out")], eg: t("vr.ex.s3.eg") },
      { n: 4, h: t("vr.ex.s4"), sub: t("vr.ex.s4.sub." + type), row: [tf("vr.ex.s4.in." + type, vars), tf("vr.ex.s4.ai." + type, vars), tf("vr.ex.s4.out." + type, vars)], extras: [ { k: "vr.ex.free", v: t("vr.ex.s4.free") }, { k: "vr.ex.who", v: t("vr.ex.s4.who") } ] },
    ];
    var labels = [t("vr.ex.in"), t("vr.ex.ai"), t("vr.ex.out")];
    var o = [];
    o.push('<section class="vr-ex" aria-labelledby="vrExTitle">');
    o.push('<div class="vr-ex-head"><h4 id="vrExTitle">' + esc(t("vr.ex.k")) + '</h4>');
    o.push('<p class="vr-ex-sub">' + esc(t("vr.ex.h")) + '</p></div>');
    o.push('<p class="vr-ex-lead">' + esc(tf("vr.ex.lead", { brand: brand })) + '</p>');
    o.push('<ol class="vr-steps">');
    steps.forEach(function (s) {
      o.push('<li><div class="vr-step-h"><span class="n">' + s.n + '</span><div><b>' + esc(s.h) + '</b><small>' + esc(s.sub) + '</small></div></div>');
      o.push('<div class="vr-step-b">');
      if (s.why) o.push('<p class="vr-step-why"><span class="k">' + esc(t("vr.ex.why")) + '</span>' + esc(s.why) + '</p>');
      if (s.svg) o.push(s.svg);
      s.row.forEach(function (txt, i) {
        o.push('<p><span class="k">' + esc(labels[i]) + '</span>' + esc(txt) + '</p>');
      });
      if (s.eg) o.push('<p class="vr-step-eg"><span class="k">' + esc(t("vr.ex.eg")) + '</span>' + esc(s.eg) + '</p>');
      (s.extras || []).forEach(function (x) {
        o.push('<p class="vr-step-free"><span class="k">' + esc(t(x.k)) + '</span>' + esc(x.v) + '</p>');
      });
      o.push('</div></li>');
    });
    o.push('</ol>');
    o.push('<p class="vr-ex-note">' + esc(t("vr.ex.note")) + '</p>');
    o.push('</section>');
    return o.join("");
  }

  /* ── 2026-12-29 — 민간 AI 비서 4곳 별도 실측 칸 · 공공 AI 비서(국민비서 AI·구삐) 별도 트랙 ──
     검색 AI 인용 점수 평균과 섞지 않는다. API 응답에 없거나(이전 응답·예시) 측정 전이면 전부 미측정(null)으로 보여 준다. */
  function _tri(v) { return v === true ? true : v === false ? false : null; }
  function aiAssistantsOf(data) {
    var src = data && data.ai_assistants && Array.isArray(data.ai_assistants.items) ? data.ai_assistants.items : [];
    var byKey = {};
    src.forEach(function (it) { if (it && it.key) byKey[it.key] = it; });
    return AI_ASSIST_DEFAULT.map(function (d) {
      var it = byKey[d.key] || {};
      var ko = state.lang === "ko";
      return {
        key: d.key,
        label: ko ? (it.label_ko || d.label_ko) : (it.label_en || d.label_en || it.label_ko || d.label_ko),
        desc: ko ? (it.desc_ko || d.desc_ko || "") : (it.desc_en || d.desc_en || ""),
        endpoints: Array.isArray(it.mcp_endpoints) && it.mcp_endpoints.length ? it.mcp_endpoints : AI_ASSIST_ENDPOINTS,
        found: _tri(it.found),
        mcp_called: _tri(it.mcp_called),
        status: it.status || "unmeasured"
      };
    });
  }
  function publicAssistantOf(data) {
    var p = (data && data.public_ai_assistant) || {};
    var ko = state.lang === "ko";
    var d = PUBLIC_ASSIST_DEFAULT;
    return {
      key: p.key || d.key,
      label: ko ? (p.label_ko || d.label_ko) : (p.label_en || d.label_en),
      vendor: p.vendor || d.vendor,
      desc: ko ? (p.desc_ko || "") : (p.desc_en || ""),
      endpoint: p.mcp_endpoint || d.mcp_endpoint,
      found: _tri(p.found),
      mcp_called: _tri(p.mcp_called),
      status: p.status || "unmeasured"
    };
  }
  function triText(v) {
    if (v === true) return t("vr.aa.yes");
    if (v === false) return t("vr.aa.no");
    return t("vr.aa.unmeasured");
  }
  function triCls(v) { return v === true ? "y" : v === false ? "n" : "um"; }
  function assistantsHtml(data) {
    var items = aiAssistantsOf(data);
    var pub = publicAssistantOf(data);
    var o = [];
    o.push('<section class="vr-panel vr-aa" aria-labelledby="vrAaTitle">');
    o.push('<h4 id="vrAaTitle"><span class="vr-tagsep">' + esc(t("vr.aa.tag")) + '</span>' + esc(t("vr.aa.h")) + '</h4>');
    o.push('<p class="vr-note">' + esc(t("vr.aa.note")) + '</p>');
    o.push('<div class="vr-aa-wrap"><table class="vr-aa-tbl"><thead><tr>' +
      '<th scope="col">' + esc(t("vr.aa.col.who")) + '</th>' +
      '<th scope="col">' + esc(t("vr.aa.col.found")) + '</th>' +
      '<th scope="col">' + esc(t("vr.aa.col.mcp")) + '</th>' +
      '<th scope="col">' + esc(t("vr.aa.col.status")) + '</th></tr></thead><tbody>');
    items.forEach(function (it) {
      var stTxt = it.status === "measured" ? t("vr.aa.st.measured") : t("vr.aa.unmeasured");
      o.push('<tr data-ai="' + esc(it.key) + '"><th scope="row">' + esc(it.label) + (it.desc ? '<small>' + esc(it.desc) + '</small>' : '') + '</th>');
      o.push('<td class="' + triCls(it.found) + '" data-field="found" data-label="' + esc(t("vr.aa.col.foundS")) + '">' + esc(triText(it.found)) + '</td>');
      o.push('<td class="' + triCls(it.mcp_called) + '" data-field="mcp_called" data-label="' + esc(t("vr.aa.col.mcpS")) + '">' + esc(triText(it.mcp_called)) + '</td>');
      o.push('<td class="' + (it.status === "measured" ? "y" : "um") + '" data-field="status" data-label="' + esc(t("vr.aa.col.statusS")) + '">' + esc(stTxt) + '</td></tr>');
    });
    o.push('</tbody></table></div>');
    o.push('<p class="vr-aa-why">' + esc(t("vr.aa.why")) + '</p>');
    o.push('<p class="vr-meta">MCP · ' + esc(items[0].endpoints.join(" · ")) + '</p>');
    o.push('</section>');

    o.push('<section class="vr-panel vr-pub" aria-labelledby="vrPubTitle">');
    o.push('<h4 id="vrPubTitle"><span class="vr-tagsep">' + esc(t("vr.pub.tag")) + '</span>' + esc(t("vr.pub.h")) + '</h4>');
    o.push('<p class="vr-note">' + esc(t("vr.pub.note")) + '</p>');
    o.push('<ul class="vr-pub-list">');
    o.push('<li><span class="k">' + esc(pub.label) + '</span><em>' + esc(pub.vendor) + (pub.desc ? ' · ' + esc(pub.desc) : '') + '</em></li>');
    o.push('<li><span class="k">' + esc(t("vr.pub.endpoint")) + '</span><b>' + esc(pub.endpoint) + '</b></li>');
    o.push('<li><span class="k">' + esc(t("vr.pub.status")) + '</span><b class="' + (pub.status === "measured" ? "y" : "um") + '" data-field="status">' + esc(pub.status === "measured" ? t("vr.aa.st.measured") : t("vr.aa.unmeasured")) + '</b></li>');
    o.push('</ul>');
    o.push('<p class="vr-meta">' + esc(t("vr.pub.sep")) + '</p>');
    o.push('</section>');
    return o.join("");
  }

  function reportHtml(data, m) {
    var input = data.input || {};
    var brand = input.brand_name || "";
    var url = input.url || (data.site && data.site.url) || "";
    var at = fmtAt(data.at);
    var type = input.business_type || state.type || "store";
    var target = targetOf(data) || brand || hostOfUrl(url);
    var o = [];

    o.push('<section class="vr" aria-labelledby="vrTitle">');

    /* ── 헤더 ── */
    o.push('<header class="vr-head"><div class="vr-head-top"><span class="vr-brand"><b>AIDODO GEO</b><i>geo.aidodo.kr</i></span></div>');
    o.push('<p class="vr-doctype">' + esc(tf("vr.doctype", { target: target })) + '</p>');
    o.push('<h3 id="vrTitle">' + esc(tf("vr.h.target", { target: target })) + '</h3>');
    o.push('<p class="vr-sub">' + esc(tf("vr.sub", { at: at, q: m.queries.length, e: m.total, a: m.assistTotal })) + '</p>');
    o.push('<p class="vr-target">' + esc(tf("vr.target", { brand: brand, url: url })) + '</p>');
    o.push('<div class="vr-tools"><button type="button" class="btn btn-primary btn-sm" data-vis-print>' + esc(t("vr.print")) + '</button></div>');
    o.push('<p class="vr-hint">' + esc(t("vr.printHint")) + '</p></header>');

    /* ── KPI 4카드 ── */
    var k3 = t("vr.na");
    if (m.best) {
      k3 = m.best.rank
        ? tf("vr.v.rank", { e: engShort(m.best.eng), r: m.best.rank })
        : tf("vr.v.rate.engine", { e: engShort(m.best.eng), p: m.best.pct });
    }
    o.push('<div class="vr-kpis">');
    o.push('<div class="vr-kpi k1"><span class="k">' + esc(t("vr.k1")) + '</span><b>' + esc(tf("vr.v.engines", { m: m.engMeasured, t: m.engTotal })) + '</b><i>' + esc(t("vr.k1.note")) + '</i></div>');
    o.push('<div class="vr-kpi k2"><span class="k">' + esc(t("vr.k2")) + '</span><b>' + esc(tf("vr.v.rate", { p: m.ratePct, r: m.rec, m: m.cells })) + '</b><i>' + esc(tf("vr.k2.note", { n: m.cells })) + '</i></div>');
    o.push('<div class="vr-kpi k3"><span class="k">' + esc(t("vr.k3")) + '</span><b>' + esc(k3) + '</b><i>' + esc(t("vr.k3.note")) + '</i></div>');
    o.push('<div class="vr-kpi k4"><span class="k">' + esc(t("vr.k4")) + '</span><b>' + esc(m.assistTotal ? tf("vr.v.assist", { p: m.assistPassed, t: m.assistTotal, pct: m.assistPct }) : t("vr.na")) + '</b><i>' + esc(t("vr.k4.note")) + '</i></div>');
    o.push('</div>');

    o.push('<div class="vr-grid">');

    /* ── 패널 1 · 히트맵 ── */
    /* ── 패널 1 · 히트맵 — 열 6개: 검색 AI 4종 + AI 비서 2종(피클·메타 뮤즈) ── */
    var cols = reportCols(m);
    o.push('<section class="vr-panel p1"><h4>' + esc(t("vr.p1")) + '</h4><p class="vr-note">' + esc(t("vr.p1.note")) + '</p>');
    o.push('<div class="vr-heat-wrap"><div class="vr-heat" style="--cols:' + cols.length + '">');
    o.push('<div class="vr-hc head corner" aria-hidden="true"></div>');
    cols.forEach(function (c) { o.push('<div class="vr-hc head' + (c.kind === "assistant" ? " assist" : "") + '" data-col="' + esc(c.kind === "assistant" ? c.who : c.eng.engine) + '">' + esc(c.label) + '</div>'); });
    m.queries.forEach(function (q, i) {
      o.push('<div class="vr-hc rowlab" title="' + esc(q) + '"><span>Q' + (i + 1) + '</span>' + esc(clip(q, 34)) + '</div>');
      cols.forEach(function (c) {
        var cell = colCell(c, i, m);
        o.push('<div class="vr-hc val ' + cell.cls + (c.kind === "assistant" ? " assist" : "") + '" data-col="' + esc(c.kind === "assistant" ? c.who : c.eng.engine) + '">' + esc(cell.label) + '</div>');
      });
    });
    o.push('</div></div>');
    /* 좁은 화면(≤560px)에서는 가로 스크롤 대신 질문별 칩 목록으로 같은 내용을 보여 준다 */
    o.push('<ul class="vr-hm">');
    m.queries.forEach(function (q, i) {
      o.push('<li><b>Q' + (i + 1) + ' · ' + esc(clip(q, 40)) + '</b><span class="chips">');
      cols.forEach(function (c) {
        var cell = colCell(c, i, m);
        o.push('<span class="c ' + cell.cls + '">' + esc(c.label) + ' <i>' + esc(cell.label) + '</i></span>');
      });
      o.push('</span></li>');
    });
    o.push('</ul>');
    o.push('<div class="vr-legends">');
    o.push('<ul class="vr-legend"><li class="lg-t">' + esc(t("vr.legend.search")) + '</li><li><i class="rec"></i>' + esc(t("vr.legend.rec")) + '</li><li><i class="mention"></i>' + esc(t("vr.legend.mention")) + '</li><li><i class="amber"></i>' + esc(t("vr.legend.amber")) + '</li><li><i class="none"></i>' + esc(t("vr.legend.none")) + '</li></ul>');
    o.push('<ul class="vr-legend"><li class="lg-t">' + esc(t("vr.legend.assist")) + '</li><li><i class="rec"></i>' + esc(t("vr.legend.ready")) + '</li><li><i class="mention"></i>' + esc(t("vr.legend.info")) + '</li><li><i class="amber"></i>' + esc(t("vr.legend.fix")) + '</li></ul>');
    o.push('</div>');
    o.push('</section>');

    /* ── 패널 2 · 가로 막대그래프 ── */
    o.push('<section class="vr-panel p2"><h4>' + esc(t("vr.p2")) + '</h4><p class="vr-note">' + esc(t("vr.p2.note").replace("{t}", String(m.assistTotal || 6))) + '</p><div class="vr-bars">');
    m.search.forEach(function (e) {
      var v = e.__rate;
      var cls = v === null || v === undefined ? "wait" : v >= 80 ? "hi" : v >= 50 ? "mid" : v > 0 ? "low" : "zero";
      var label = v === null || v === undefined
        ? (e.status === "not_configured" ? t("vr.cell.kw") : e.status === "error" ? t("vr.cell.err") : t("vr.cell.um"))
        : v + "%";
      o.push('<div class="vr-bar-row"><span class="eng">' + esc(engShort(e)) + '</span><span class="track"><i class="' + cls + '" style="width:' + (v || 0) + '%"></i></span><b class="val' + (v === null || v === undefined ? " dim" : "") + '">' + esc(label) + '</b></div>');
    });
    /* AI 비서 2종(피클·메타 뮤즈) — assistant_ready.score 통과/전체 비율을 같은 실측 막대로 표시 */
    var aOk = m.assistOn && m.assistTotal > 0;
    var aPct = aOk ? m.assistPct : 0;
    ASSIST_COLS.forEach(function (who) {
      var label = t(who === "pickle" ? "vr.eng.pickle" : "vr.eng.muse");
      var ratio = aOk ? m.assistPassed + "/" + m.assistTotal : "";
      var valTxt = aOk ? aPct + "%" : "—";
      o.push('<div class="vr-bar-row assist" data-assist="' + who + '"><span class="eng">' + esc(label) + (ratio ? '<em>' + esc(ratio) + '</em>' : '') + '</span><span class="track"><i class="' + (aOk ? "assist" : "wait") + '" style="width:' + aPct + '%"></i></span><b class="val' + (aOk ? "" : " dim") + '"' + (ratio ? ' title="' + esc(label + " " + ratio + " = " + aPct + "%") + '"' : '') + '>' + esc(valTxt) + '</b></div>');
    });
    o.push('<div class="vr-axis"><span></span><span class="ticks"><i>0%</i><i>25%</i><i>50%</i><i>75%</i><i>100%</i></span><span></span></div>');
    o.push('</div></section>');

    /* ── 패널 3 · AI 비서 준비도 ── */
    o.push('<section class="vr-panel p3"><h4>' + esc(t("vr.p3")) + '</h4><p class="vr-note">' + esc(tf("vr.p3.note", { p: m.assistPassed, t: m.assistTotal })) + '</p>');
    if (m.assistant && m.assistant.checks) {
      o.push('<ul class="vr-checks2">');
      m.assistant.checks.forEach(function (c) {
        var label = (state.lang === "ko" ? c.label_ko : c.label_en || c.label_ko) || c.id;
        var ev = (state.lang === "ko" ? c.evidence : c.evidence_en || c.evidence) || "";
        o.push('<li class="' + (c.ok ? "pass" : "fail") + '"><span class="ic" aria-hidden="true">' + (c.ok ? "✓" : "!") + '</span><span class="l">' + esc(label) + (ev ? '<em>' + esc(ev) + '</em>' : '') + '</span><b class="tag">' + esc(c.ok ? t("vr.pass") : t("vr.fail")) + '</b></li>');
      });
      o.push('</ul>');
    } else {
      o.push('<p class="vr-empty">' + esc(t("vr.na")) + '</p>');
    }
    o.push('</section>');

    /* ── 패널 4 · 처방 & 실행 연결 ── */
    var rows = prescriptions(m, brand);
    o.push('<section class="vr-panel p4"><h4>' + esc(t("vr.p4")) + '</h4><p class="vr-note">' + esc(t("vr.p4.note")) + '</p><div class="vr-fix-list">');
    rows.forEach(function (r) {
      o.push('<div class="vr-fix-row"><span class="pill ' + r.cls + '">' + esc(r.tag) + '</span><div class="body"><p class="t">' + esc(r.body) + '</p>' + (r.fix ? '<p class="f">' + esc(r.fix) + '</p>' : '') + '</div></div>');
    });
    o.push('</div>');
    o.push('<div class="vr-exec"><div class="vr-exec-head"><b>' + esc(t("vr.exec.k")) + '</b><span>' + esc(t("vr.exec.flow")) + '</span></div><ul class="vr-exec-links">');
    var prim = type === "store" ? "kamf" : type === "expert" ? "pro" : "b2b";
    [
      { k: "panc", url: PANC_URL },
      { k: "kamf", url: "https://kamf.aidodo.kr/?mode=owner" },
      { k: "pro", url: "https://pro.aidodo.kr/" },
      { k: "b2b", url: "https://b2b.aidodo.kr/" },
    ].forEach(function (l) {
      o.push('<li' + (l.k === prim ? ' class="on"' : '') + '><a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(t("vr.exec." + l.k)) + ' ↗</a></li>');
    });
    o.push('</ul></div>');
    o.push('</section>');

    /* ── 2026-12-29 · AI 비서 4곳 별도 실측 칸 + 공공 AI 비서(국민비서 AI·구삐) 별도 트랙 ── */
    o.push(assistantsHtml(data));

    o.push('</div>'); /* /vr-grid */

    /* ── 전체 프로세스 실전 예시 ── */
    o.push(exampleHtml(data, m));

    /* ── 인쇄 전용 · 주요 처방 요약 ── */
    o.push('<section class="vr-sum vr-printonly"><h4>' + esc(t("vr.sum.h")) + '</h4><ol>');
    rows.forEach(function (r) {
      o.push('<li><b>' + esc(r.tag) + '</b> ' + esc(r.body) + (r.fix ? ' <span class="f">' + esc(r.fix) + '</span>' : '') + '</li>');
    });
    o.push('<li><b>' + esc(t("vr.exec.k")) + '</b> ' + esc(t("vr.exec.flow")) + ' · <span class="f">' + esc(t("vr.exec.panc")) + ' · ' + esc(t("vr.exec.kamf")) + ' · ' + esc(t("vr.exec.pro")) + ' · ' + esc(t("vr.exec.b2b")) + '</span></li>');
    o.push('</ol></section>');

    /* ── 하단 버튼 · 캄프 무료 시작 CTA · 출처 ── */
    o.push('<div class="vr-foot"><div class="vr-tools bottom"><button type="button" class="btn btn-ghost btn-sm" data-vis-print>' + esc(t("vr.print")) + '</button></div>');
    o.push('<div class="vr-foot-cta"><p class="vr-cta-h">' + esc(t("cta.vis.h")) + '</p><p class="vr-cta-p">' + esc(t("cta.vis.p")) + '</p>');
    o.push('<a class="btn btn-primary btn-sm" href="https://kamf.aidodo.kr/?mode=owner" target="_blank" rel="noopener noreferrer">' + esc(t("cta.btn")) + ' ↗</a></div>');
    o.push('<p class="vr-price">' + esc(t("vr.price")) + '</p>');
    o.push('<p class="vr-foot-line">' + esc(t("vr.foot")) + '</p>');
    o.push('<p class="vr-foot-disc">' + esc(t("vr.disc")) + '</p></div>');
    o.push('</section>');
    return o.join("");
  }

  function bindReport() {
    qsa("#visResult [data-vis-print]").forEach(function (btn) {
      btn.addEventListener("click", function () { window.print(); });
    });
  }

  /* ── 렌더 ── */
  function kamfBlockHtml(k, isCompany) {
    if (!k) return "";
    var ko = state.lang === "ko";
    var titleKey = isCompany ? "vis.company.title" : "vis.kamf.title";
    var nomatchKey = isCompany ? "vis.company.nomatched" : "vis.kamf.nomatched";
    var h = ['<div class="vis-block"><h3><span class="n">K</span>' + esc(t(titleKey)) + "</h3>"];
    if (!k.matched) {
      h.push('<p class="sub">' + esc(t(nomatchKey)) + "</p></div>");
      return h.join("");
    }
    var stKey = isCompany
      ? (k.consent_state === "active" ? "vis.company.active" : k.consent_state === "verified_pending" ? "vis.company.pending" : "vis.company.none")
      : (k.consent_state === "active" ? "vis.kamf.active" : k.consent_state === "verified_pending" ? "vis.kamf.pending" : "vis.kamf.none");
    h.push('<p class="sub"><b>' + esc(t(stKey)) + "</b>" + (k.store && k.store.address ? " · " + esc(k.store.address) : "") + "</p>");
    var r = k.readiness;
    if (r) {
      h.push('<p class="sub"><b>' + esc(tf("vis.kamf.readiness", { v: String(r.value), g: String(r.grade || "") })) + "</b></p>");
      h.push('<ul class="tick">' + (r.items || []).map(function (it) {
        var pass = it.status === "pass";
        var lk = "readiness.item." + it.key;
        var label = t(lk);
        var detail = ko ? it.detail_ko : it.detail_en;
        return '<li class="' + (pass ? "pass" : "fail") + '"><span class="ic">' + (pass ? "✓" : "×") + "</span><span><b>" + esc(label !== lk ? label : it.key) + "</b><small>" + esc(detail || "") + "</small></span></li>";
      }).join("") + "</ul>");
      if (k.upgrade && k.upgrade.available && k.upgrade.message) {
        var msg = k.upgrade.message[state.lang] || k.upgrade.message.en || k.upgrade.message.ko || "";
        if (msg) h.push('<p class="sub" style="font-weight:700">⬆ ' + esc(msg) + "</p>");
      }
    } else {
      h.push('<p class="sub">' + esc(ko ? k.note_ko : k.note_en) + "</p>");
    }
    h.push("</div>");
    return h.join("");
  }

  function render(data) {
    state.last = data;
    applyDocTitle(data);
    var engines = data.engines || [];
    /* 성적표 6종 = 검색 AI 4종 + AI 비서 2종. Grok·네이버 AI 는 화면에서 뺀다. */
    var shown = engines.filter(function (e) { return e.engine !== "grok" && e.engine !== "naver"; });
    var html = [];
    if (data.kamf) html.push(kamfBlockHtml(data.kamf, false));
    else if (data.company_ai) html.push(kamfBlockHtml(data.company_ai, true));
    html.push(reportHtml(data, metricsOf(data)));

    /* 하단 요약 수치도 보여 주는 엔진 기준으로 다시 센다 — AI 비서(assistant_ready)는 피클·메타 뮤즈 2종으로 센다. */
    var sm = 0, sc = 0, su = 0, wait = [];
    shown.forEach(function (e) {
      var n = e.engine === "assistant_ready" ? 2 : 1;
      if (e.status === "measured") {
        sm += n;
        if (e.cited) sc += n; else su += n;
      } else if (e.status === "not_measured" || e.status === "unmeasured") {
        wait.push(engShort(e) + " — " + t("vis.wait.measure"));
      } else if (e.status === "error") {
        wait.push(engShort(e) + " (" + (e.error || "") + ") — " + t("vis.wait.error"));
      } else {
        wait.push(engShort(e) + " — " + t("vis.wait.key"));
      }
    });

    html.push('<p class="sub">' + esc(t("vis.summary").replace("{m}", String(sm)).replace("{c}", String(sc)).replace("{u}", String(su))) + "</p>");
    html.push('<p class="sub">' + esc(t("vr.compose")) + "</p>");
    if (wait.length) html.push('<p class="sub">' + esc(wait.join(" · ")) + "</p>");

    html.push('<div class="vis-block"><h3><span class="n">1</span>' + esc(t("vis.step1")) + "</h3>");
    html.push('<p class="sub">' + esc(t("vis.step1.sub")) + "</p>");
    html.push('<div class="vis-cards">');
    shown.forEach(function (e) { html.push(engineCard(e)); });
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
    bindReport();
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
  async function run(ev, opts) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (state.busy) return;
    opts = opts || {};
    var url = ($("visUrl") || {}).value ? $("visUrl").value.trim() : "";
    var brand = ($("visBrand") || {}).value ? $("visBrand").value.trim() : "";
    /* 매장(store)은 홈페이지 없이 상호만으로도 KAMF 매장(무료 시작·개통)을 실측한다. */
    if ((state.type !== "store" && url.length < 3) || brand.length < 2) {
      setStatus("vis.status.input", true);
      try { document.dispatchEvent(new CustomEvent("geovis:error", { detail: { reason: "input" } })); } catch (e) {}
      return;
    }
    var queries = ["visQ1", "visQ2", "visQ3"].map(function (id) { return ($(id) || {}).value || ""; }).filter(function (v) { return v.trim().length >= 2; });
    var competitors = ["visC1", "visC2", "visC3"].map(function (id) { return ($(id) || {}).value || ""; }).filter(function (v) { return v.trim().length >= 2; });

    state.busy = true;
    var btn = $("visRun");
    if (btn) { btn.disabled = true; btn.textContent = t("vis.running"); }
    setStatus("vis.status.running", false);
    /* 2026-12-26 — 종합 진단 2단계 시작 알림(geo.js ② 인용 시험 카드가 '시험 중…' 으로) */
    try { document.dispatchEvent(new CustomEvent("geovis:start", { detail: { brand: brand, url: url } })); } catch (e) {}

    try {
      var payload = { brandName: brand, queries: queries, competitors: competitors, business_type: state.type, lang: state.lang };
      if (url) payload.url = url;
      var res = await fetch(API + "/v1/geo/visibility-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok) {
        setStatus(res.status === 429 ? "vis.status.ratelimit" : "vis.status.error", true);
        try { document.dispatchEvent(new CustomEvent("geovis:error", { detail: { status: res.status } })); } catch (e2) {}
        return;
      }
      setStatus("vis.status.done", false);
      setSampleNote(false);
      // 서버가 정한 업종·질문을 화면에도 반영 — 질문을 비워 보냈을 때 서버가 페이지 내용으로 만든 질문을 보여 준다.
      if (data && data.input) {
        if (data.input.industry) state.industry = data.input.industry;
        var usedQ = data.input.queries || [];
        ["visQ1", "visQ2", "visQ3"].forEach(function (id, i) {
          if ($(id) && usedQ[i] != null) $(id).value = usedQ[i];
        });
      }
      render(data);
      /* 종합 진단 2단계 완료 알림 — ② 인용 시험 카드에 실제 실측 값(N / M 곳)을 채운다 */
      try { document.dispatchEvent(new CustomEvent("geovis:done", { detail: data })); } catch (e3) {}
      if (!opts.noScroll) scrollToSteps();
    } catch (e) {
      setStatus("vis.status.error", true);
      try { document.dispatchEvent(new CustomEvent("geovis:error", { detail: { reason: "network" } })); } catch (e2) {}
    } finally {
      state.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = t("vis.run"); }
    }
  }

  /* 종합 진단(1단계 감사)에서 이어받아 2단계 AI 인용 시험을 바로 실행한다(2026-12-26). */
  function runFromAudit(data) {
    prefillFromAudit(data);
    var brand = $("visBrand") ? $("visBrand").value.trim() : "";
    if (brand.length < 2) {
      try { document.dispatchEvent(new CustomEvent("geovis:error", { detail: { reason: "no_brand" } })); } catch (e) {}
      return Promise.resolve(null);
    }
    return run(null);
  }

  function prefillFromAudit(data) {
    if (!data) return;
    state.audit = data;
    state.type = (data.input && data.input.business_type) || state.type;
    state.industry = data.industry || null;
    syncTypeChips();
    var url = (data.site && (data.site.final_url || data.site.url)) || (data.input && data.input.url) || "";
    var rawBrand = data.name || (data.input && data.input.url_or_name) || "";
    /* "디자인웍스 (구 인데코디자인)" → "디자인웍스" — 괄호 부연은 질문 키워드에서 뺀다 */
    var brand = String(rawBrand).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim() || String(rawBrand).trim();
    /* 새 진단 대상으로 바꼈으면 인용 시험 입력값·질문도 그 대상으로 맞춘다 */
    var changed = false;
    if ($("visUrl") && String($("visUrl").value).trim() !== String(url || "")) { $("visUrl").value = url || ""; changed = true; }
    if (brand && $("visBrand") && String($("visBrand").value).trim() !== brand) { $("visBrand").value = brand; changed = true; }
    if (changed) state.queriesTouched = false;
    if (!$("visBrand") || !$("visBrand").value.trim()) return;
    fillQueries(false);
  }

  function syncTypeChips() {
    qsa("[data-vis-type]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-vis-type") === state.type ? "true" : "false");
    });
  }

  /* ── 시작 ── */
  function init() {
    state.lang = langFromUrl();
    BASE_TITLE = document.title;
    var form = $("visForm");
    if (!form) return;
    form.addEventListener("submit", run);
    // 인쇄 직전에 파일명용 문서 제목을 걸고, 인쇄가 끝나면 원래 제목으로 돌린다. (Ctrl+P 도 같이)
    window.addEventListener("beforeprint", function () {
      if (state.last && !state.sampleShown && state.docTitle) {
        try { document.title = state.docTitle; } catch (e) {}
      }
    });
    window.addEventListener("afterprint", function () {
      try { if (BASE_TITLE) document.title = BASE_TITLE; } catch (e) {}
    });
    qsa("[data-vis-type]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.type = b.getAttribute("data-vis-type") || "store";
        syncTypeChips();
        if (!state.queriesTouched) fillQueries(true);
      });
    });
    syncTypeChips();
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
    var sampleBtn = $("visSampleBtn");
    if (sampleBtn) sampleBtn.addEventListener("click", showSample);
    loadSample().catch(function () {}); /* 미리 받아 둔 뒤 클릭하면 즉시 렌더 */
    document.addEventListener("geoaudit", function (ev) { prefillFromAudit(ev.detail); });
    if (window.geoLastAudit) prefillFromAudit(window.geoLastAudit);
  }

  /* 종합 진단(1단계 기술 감사) → 2단계 AI 인용 시험 자동 연계 창구 (2026-12-26) */
  window.geoVisibility = { runFromAudit: runFromAudit, run: run, prefillFromAudit: prefillFromAudit, showSample: showSample };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
