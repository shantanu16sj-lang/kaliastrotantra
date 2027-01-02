/* ==========================================================================
   Kaali Astro Spiritual Sadhna Peeth — Application logic
   Hash routing · राशिफल · मूलांक · मंत्र जाप · साधना · Booking + WhatsApp + UPI
   Common UPI ID, auto amount per service, offline QR — कोई API/gateway नहीं
   ========================================================================== */
(function () {
  "use strict";

  const C = window.KASP.CONFIG;
  const SERVICES = window.KASP.SERVICES;
  const SLOTS = window.KASP.SLOTS;
  const BOOKED_PATTERNS = window.KASP.BOOKED_PATTERNS;
  const DHARA = window.KASP.DHARA;
  const RASHIS = window.KASP.RASHIS;
  const HORO = window.KASP.HORO;
  const TOPICS = window.KASP.TOPICS || [];
  const TOPIC_BY_KEY = {};
  TOPICS.forEach((t) => { TOPIC_BY_KEY[t.key] = t; });
  const NUM_MEANING = window.KASP.NUM_MEANING;
  const PLACES = window.KASP.PLACES;
  const SHEETS = window.KASP.Sheets || { configured: () => false, logTraffic: () => false, logBooking: () => false, logAction: () => false, logShivir: () => false, logPayment: () => false };

  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => Array.from((root || document).querySelectorAll(s));
  const isEn = () => !!(window.KASP.i18n && window.KASP.i18n.lang === "en");
  const t = (key) => (window.KASP.i18n ? window.KASP.i18n.t(key) : key);
  const svcDispName = (s) => (isEn() ? (s.nameEn || s.name) : (s.nameHi || s.name));
  const RASHI_WESTERN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  function updateFormPrice() {
    const fp = $("#formPrice");
    if (fp) fp.textContent = inr(SERVICES[selectedService].price);
  }

  const VIEW_HOME_HASH = "#top";
  const HASH_TO_VIEW = {
    top: "home",
    parichay: "home",
    rashifal: "rashifal",
    seva: "paramaarsh",
    mulank: "mulank",
    japa: "japa",
    sadhna: "sadhna",
    shivir: "sadhna",
    jhalak: "sadhna",
    reviews: "home",
    "daily-icon-row": "home"
  };
  const VIEW_TITLES = {
    home: "",
    paramaarsh: "परामर्श सेवाएँ",
    rashifal: "रोज़ का राशिफल",
    mulank: "मूलांक कैलकुलेटर",
    japa: "मंत्र जप",
    sadhna: "साधना, शिविर व झलकियाँ"
  };
  let lastNumCalc = null;
  let refreshReviewsFn = null;
  let refreshShivirStaticFn = null;

  let currentView = "home";
  let selectedService = 0;
  let selectedRashi = 0;
  let selectedTab = 0;
  let selectedDateIdx = 0;
  let selectedSlot = "";
  let bookingMessage = "";
  let lastBooking = null;
  let lastViewBeforeBooking = "home";
  let activeTopic = null;
  let topicSavedY = 0;
  let bookingSavedY = 0;
  let homeLastScrollY = 0;
  let navMode = "push";        // "push" (naya page) | "traverse" (Back/Forward)
  let pushPending = null;
  let lastPushEcho = null;
  let pendingPushY = null;
  let traverseScrollY = null;
  let ignoreHashChange = false;
  let curIdx = 0;
  let baseIdx = 0;
  let curEntryId = null;
  const entryScroll = {};
  const HIST_BASE_KEY = "kaspHistBaseIdx";
  let lastMainView = { view: "home", hash: "#top", y: 0 };

  /* ---------- Platform tracking (URL tag → referrer → stored session source) ---------- */
  const params = new URLSearchParams(window.location.search);
  const rawSrc = (params.get("src") || params.get("utm_source") || "direct").toLowerCase();
  const PLATFORM = SHEETS.portalInfo ? SHEETS.portalInfo().portal : "Direct";
  /* Test mode: ?testwa=919876543210 → सारा WhatsApp/Call ट्रैफ़िक अपने test number पर */
  const testWaParam = (params.get("testwa") || "").replace(/\D/g, "");
  const testWa = /^\d{10,15}$/.test(testWaParam) ? testWaParam : C.whatsapp;
  const waBase = "https://wa.me/" + testWa;
  const upiReady = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(C.UPI.id || "");

  /* Common UPI ID + selected plan ka amount auto-fill (koi API nahi) */
  function upiUri(service, ref) {
    const note = (ref ? ref + " | " : "") + "Consultancy Dakshina";
    return "upi://pay?" + [
      "pa=" + encodeURIComponent(C.UPI.id),
      "pn=" + encodeURIComponent(C.UPI.payeeName),
      "am=" + Number(service.price),
      "cu=INR",
      "tn=" + encodeURIComponent(note)
    ].join("&");
  }
  const upiTimers = new Map();
  function isTouchUpi() {
    return window.matchMedia("(max-width: 680px), (pointer: coarse)").matches;
  }
  function clearUpiTimer(box) {
    const id = upiTimers.get(box);
    if (id) { clearInterval(id); upiTimers.delete(box); }
  }
  function resetUpiQr(box, qr, btn, service, ref) {
    clearUpiTimer(box);
    box.classList.remove("qr-open", "qr-expired");
    const uri = upiUri(service, ref);
    box.dataset.qrUri = uri;
    const timer = box.querySelector(".upi-qr-timer");
    if (timer) { timer.hidden = true; timer.classList.remove("expired"); timer.textContent = ""; }
    if (isTouchUpi()) {
      if (qr) qr.innerHTML = "";
      if (btn) { btn.textContent = t("qrGenerate"); btn.setAttribute("aria-expanded", "false"); }
    } else {
      if (qr) {
        try { qr.innerHTML = window.KASP.makeQrSvg ? window.KASP.makeQrSvg(uri, 184) : ""; }
        catch (e) { qr.innerHTML = ""; }
      }
      if (btn) { btn.textContent = t("qrGenerate"); btn.setAttribute("aria-expanded", "true"); }
    }
  }
  function renderUpi(boxSel, btnSel, qrSel, amountSel, service, ref) {
    if (!upiReady) return;
    const box = $(boxSel);
    box.hidden = false;
    $(btnSel).href = upiUri(service, ref);
    $(amountSel).textContent = inr(service.price);
    resetUpiQr(box, $(qrSel), box.querySelector(".btn-qr-toggle"), service, ref);
  }
  function copyText(text, successMsg) {
    const done = () => showToast(successMsg);
    const fallback = () => {
      const ta = el("textarea", "", text);
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      try { document.execCommand("copy"); done(); }
      catch (err) { showToast(t("toastCopyFail")); }
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  const waLink = (text) => {
    const base = text ? waBase + "?text=" + encodeURIComponent(text) : waBase;
    const tag = rawSrc !== "direct" ? rawSrc : PLATFORM !== "Direct" ? PLATFORM.toLowerCase() : "";
    return tag ? base + (text ? "&" : "?") + "utm_source=" + encodeURIComponent(tag) : base;
  };

  /* ---------- Toast ---------- */
  let toastTimer;
  const toastEl = $("#toast");
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3600);
  }

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$(".reveal");
  let observer = null;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -20px 0px" });
  }
  function observeReveals() {
    revealEls.forEach((node) => {
      if (!node.classList.contains("in")) {
        if (observer) observer.observe(node);
        else node.classList.add("in");
      }
    });
  }

  /* ========================================================================
     ROUTER
     ======================================================================== */
  function makeUid() {
    return "k" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function applyHistoryState(extra) {
    const st = Object.assign({}, window.history.state || {}, extra || {});
    if (!st.kid) st.kid = makeUid();
    try { window.history.replaceState(st, "", window.location.href); } catch (e) {}
    curEntryId = st.kid;
    return st;
  }

  function initHistoryTracking() {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    let savedBase = null;
    try { savedBase = window.sessionStorage.getItem(HIST_BASE_KEY); } catch (e) {}
    const st = window.history.state || {};
    curIdx = typeof st.idx === "number" ? st.idx : 0;
    if (savedBase !== null) baseIdx = Number(savedBase) || 0;
    else {
      baseIdx = curIdx;
      try { window.sessionStorage.setItem(HIST_BASE_KEY, String(baseIdx)); } catch (e) {}
    }
    applyHistoryState({ idx: curIdx, kid: st.kid || makeUid() });

    let ticking = false;
    const onScrollSave = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        saveCurrentScroll();
      });
    };
    window.addEventListener("scroll", onScrollSave, { passive: true });
    const tp = $("#topicPage");
    if (tp) tp.addEventListener("scroll", onScrollSave, { passive: true });

    window.addEventListener("popstate", (e) => {
      const hNow = window.location.hash;
      const st2 = e.state || {};
      if ((pushPending && hNow === pushPending.targetHash) ||
          (lastPushEcho && Date.now() < lastPushEcho.until && hNow === lastPushEcho.hash)) {
        return; // yeh humare apne location.hash change ka echo hai
      }
      if (!e.state || !e.state.kid) {
        return; // plain anchor ya unmanaged hash change — hashchange handler push ki tarah sambhalega
      }
      curIdx = typeof st2.idx === "number" ? st2.idx : curIdx;
      curEntryId = st2.kid || makeUid();
      traverseScrollY = typeof st2.scrollY === "number" ? st2.scrollY : (entryScroll[curEntryId] != null ? entryScroll[curEntryId] : 0);
      navMode = "traverse";
      ignoreHashChange = true;
      handleHash(false);
      setTimeout(() => { ignoreHashChange = false; }, 120);
    });
  }

  function canGoBackInternal() {
    return curIdx > baseIdx;
  }

  function saveCurrentScroll() {
    if (!$("#bookingPage").hidden || document.body.classList.contains("bk-lock")) return;
    let y = window.scrollY || window.pageYOffset || 0;
    if (activeTopic) {
      const tp = $("#topicPage");
      y = tp ? tp.scrollTop : 0;
    } else if (currentView === "home") {
      homeLastScrollY = y;
    }
    if (curEntryId) entryScroll[curEntryId] = y;
    const st = window.history.state;
    if (st && st.kid === curEntryId && typeof y === "number") {
      try { window.history.replaceState(Object.assign({}, st, { scrollY: y }), "", window.location.href); } catch (e) {}
    }
  }

  function setHash(hash) {
    if (!hash) hash = VIEW_HOME_HASH;
    saveCurrentScroll();
    if (window.location.hash === hash) {
      // Same hash — user ne link dobara dabaya: top ya section par le jao
      handleHash(false);
      return;
    }
    // Pichla hash / view / scroll save karo (topic Back fallback ke liye)
    const prevHash = window.location.hash || VIEW_HOME_HASH;
    const prevKey = prevHash.replace(/^#/, "");
    if (!TOPIC_BY_KEY[prevKey] && prevHash !== "#booking") {
      lastMainView = { view: currentView, hash: prevHash, y: window.scrollY || 0 };
    }
    const p = { targetHash: hash, id: makeUid(), idx: curIdx + 1 };
    pushPending = p;
    navMode = "push";
    window.location.hash = hash;
    setTimeout(() => completePush(p), 0);
  }

  function completePush(p) {
    if (!p || p.handled) return;
    p.handled = true;
    if (pushPending === p) pushPending = null;
    lastPushEcho = { hash: p.targetHash, until: Date.now() + 300 };
    curIdx = p.idx;
    applyHistoryState({ kid: p.id, idx: curIdx, scrollY: 0 });
    handleHash(false);
  }

  function applyWindowScroll(y) {
    const top = Math.max(0, Number(y) || 0);
    const run = () => { if ($("#bookingPage").hidden && !activeTopic) window.scrollTo({ top, behavior: "auto" }); };
    run();
    requestAnimationFrame(run);
    setTimeout(run, 120);
  }

  function hideTopic() {
    activeTopic = null;
    const tp = $("#topicPage");
    if (tp) tp.hidden = true;
    document.body.classList.remove("topic-open");
  }

  function renderTopic(topic) {
    const page = $("#topicPage");
    if (!page) return;
    const loc = (isEn() && topic.en) ? topic.en : topic;
    const body = loc.body.map((p) => "<p>" + p + "</p>").join("");
    const chips = loc.features.map((f) =>
      '<div class="topic-chip"><span aria-hidden="true">' + f[0] + '</span><b>' + f[1] + '</b></div>'
    ).join("");
    const bgSrc = topic.image && topic.image.indexOf("assets/") === 0 ? "/" + topic.image : topic.image;
    page.innerHTML =
      '<img class="topic-bg" src="' + bgSrc + '" alt="" aria-hidden="true" decoding="async">' +
      '<div class="topic-inner">' +
        '<div class="topic-top"><button class="topic-back" type="button" data-topic-back>' + t("topicBack") + '</button>' +
        '<div class="topic-top-right"><div class="lang-switch" role="group" aria-label="Language / भाषा">' +
          '<button type="button" data-lang="hi"' + (isEn() ? "" : ' class="active"') + '>हिन्दी</button>' +
          '<button type="button" data-lang="en"' + (isEn() ? ' class="active"' : "") + '>English</button>' +
        '</div>' +
        '<img class="topic-logo" src="/assets/images/site-emblem.png" alt="Kaali Astro Spiritual Sadhna Peeth"></div></div>' +
        '<div class="topic-head">' +
          '<p class="topic-eyebrow">✦ ' + topic.icon + ' ✦</p>' +
          '<h1 class="topic-title">' + loc.title + '</h1>' +
          '<p class="topic-tagline">' + loc.tagline + '</p>' +
          '<div class="topic-divider" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="topic-card">' + body + '</div>' +
        '<button class="btn btn-gold topic-book" type="button" data-topic-book>' + topic.icon + ' ' + t("topicBook") + '</button>' +
        '<p class="topic-note">' + t("topicNote") + '</p>' +
        '<div class="topic-features">' + chips + '</div>' +
      '</div>';
    const back = page.querySelector("[data-topic-back]");
    if (back) back.addEventListener("click", () => {
      if (canGoBackInternal()) { window.history.back(); return; }
      const y = topicSavedY, v = lastMainView.view || "home";
      closeTopic();
      showView(v, { instant: true, y });
      applyHistoryState({ kid: makeUid(), idx: curIdx, scrollY: y });
      window.history.replaceState(Object.assign({}, window.history.state, { scrollY: y }), "", lastMainView.hash || VIEW_HOME_HASH);
    });
    const book = page.querySelector("[data-topic-book]");
    if (book) book.addEventListener("click", () => {
      closeTopic();
      openBooking(topic.serviceIdx != null ? topic.serviceIdx : 0);
    });
  }

  function showTopic(key, opts) {
    opts = typeof opts === "boolean" ? { fromHistory: opts } : (opts || {});
    const topic = TOPIC_BY_KEY[key];
    if (!topic) return false;
    if (!opts.fromHistory) {
      topicSavedY = lastMainView.y != null ? lastMainView.y : (window.scrollY || window.pageYOffset || 0);
    }
    activeTopic = key;
    renderTopic(topic);
    const page = $("#topicPage");
    if (page) {
      page.hidden = false;
      page.scrollTop = typeof opts.pageScroll === "number" ? opts.pageScroll : 0;
    }
    document.body.classList.add("topic-open");
    return true;
  }

  function closeTopic() {
    hideTopic();
  }

  function showView(view, opts) {
    opts = opts || {};
    hideTopic();
    currentView = VIEW_TITLES[view] ? view : "home";
    $$("[data-view]").forEach((node) => {
      node.hidden = node.getAttribute("data-view") !== currentView;
    });
    const isHome = currentView === "home";
    $$("[data-view-bar]").forEach((bar) => bar.hidden = isHome);
    $$("[data-view-title]").forEach((n) => n.textContent = isHome ? "" : t("view_" + currentView));

    observeReveals();
    if (typeof opts.y === "number") {
      applyWindowScroll(opts.y);
    } else if (opts.scrollTo) {
      requestAnimationFrame(() => {
        const target = document.getElementById(opts.scrollTo);
        if (target) target.scrollIntoView({ behavior: opts.instant ? "auto" : "smooth", block: "start" });
      });
    } else if (!opts.noScroll) {
      window.scrollTo({ top: 0, behavior: opts.instant ? "auto" : "smooth" });
    }
  }

  function handleHash(initial) {
    const mode = initial ? "init" : navMode;
    navMode = "push";
    const hash = window.location.hash || VIEW_HOME_HASH;
    const key = hash.replace(/^#/, "");

    if (hash === "#booking") {
      const svcParam = params.get("service");
      if (svcParam !== null && $("#inService")) {
        const svcIdx = Math.max(0, Math.min(SERVICES.length - 1, Number(svcParam) || 0));
        $("#inService").value = String(svcIdx);
        $("#inService").dispatchEvent(new Event("change"));
      }
      if ($("#bookingPage").hidden) openBooking(null, true);
      return;
    }

    const isTopicHash = !!TOPIC_BY_KEY[key];
    if (key && !isTopicHash && !(key in HASH_TO_VIEW)) {
      // Unknown anchor (#main jaise) — browser ka native scroll chalne do
      hideTopic();
      return;
    }
    const targetView = isTopicHash ? currentView : (HASH_TO_VIEW[key] || "home");
    const isAnchor = ["parichay", "shivir", "jhalak", "reviews", "daily-icon-row"].includes(key);
    let targetY = null;
    if (mode === "traverse") {
      targetY = traverseScrollY != null ? traverseScrollY : (entryScroll[curEntryId] != null ? entryScroll[curEntryId] : 0);
      traverseScrollY = null;
    } else if (mode === "init") {
      targetY = isAnchor ? null : 0;
    } else if (pendingPushY != null) {
      targetY = pendingPushY;
      pendingPushY = null;
    }

    if ($("#bookingPage").hidden === false) closeBooking(true);

    if (isTopicHash) {
      const pageY = (mode === "traverse" && targetY != null) ? targetY : 0;
      showTopic(key, { fromHistory: mode === "traverse" || mode === "init", pageScroll: pageY });
      return;
    }

    const scrollTo = (targetY == null && isAnchor) ? key : null;
    showView(targetView, { scrollTo, instant: true, y: targetY });
  }

  /* ========================================================================
     SERVICES
     ======================================================================== */
  function renderServices() {
    const grid = $("#servicesGrid");
    grid.innerHTML = "";
    SERVICES.forEach((svc, i) => {
      const card = el("button", "svc" + (i === selectedService ? " selected" : ""));
      card.type = "button";
      card.setAttribute("aria-pressed", i === selectedService ? "true" : "false");
      const icon = el("span", "icon", svc.icon);
      icon.setAttribute("aria-hidden", "true");
      card.append(icon, el("h3", "", svcDispName(svc)), el("p", "", isEn() && svc.descEn ? svc.descEn : svc.desc));
      const row = el("div", "price-row");
      row.append(el("span", "price", inr(svc.price)));
      row.append(el("span", "pick", i === selectedService ? t("svcSelected") : t("svcTap")));
      card.append(row);
      card.addEventListener("click", () => {
        selectedService = i;
        renderServices();
        openBooking(i);
      });
      grid.append(card);
    });
    $("#selName").textContent = svcDispName(SERVICES[selectedService]);
    $("#selPrice").textContent = inr(SERVICES[selectedService].price);
  }

  /* ========================================================================
     DAILY HOROSCOPE
     ======================================================================== */
  function hashInt(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }
  function ddmmyyyy(d) {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return dd + "-" + mm + "-" + d.getFullYear();
  }
  function fmtDate(d) {
    return ddmmyyyy(d);
  }
  function renderRashi() {
    const now = new Date();
    const seed = now.getFullYear() + "-" + (now.getMonth() + 1) + "-" + now.getDate();
    $("#rashiDate").textContent = t("todayDot") + fmtDate(now);

    const grid = $("#rashiGrid");
    grid.innerHTML = "";
    RASHIS.forEach((r, i) => {
      const b = el("button", "rashi-btn" + (i === selectedRashi ? " active" : ""));
      b.type = "button";
      b.setAttribute("aria-pressed", i === selectedRashi ? "true" : "false");
      const sym = el("span", "sym", r.sym);
      sym.setAttribute("aria-hidden", "true");
      b.append(sym, el("b", "", isEn() ? (r.shortEn || r.nameEn) : r.name));
      b.addEventListener("click", () => { selectedRashi = i; renderRashi(); });
      grid.append(b);
    });

    const r = RASHIS[selectedRashi];
    const H = (isEn() && window.KASP.HORO_EN) ? window.KASP.HORO_EN : HORO;
    const pickPair = (hiArr, locArr) => {
      const idx = hashInt(seed + "|" + selectedRashi + "|" + hiArr.length) % hiArr.length;
      return (isEn() && locArr) ? locArr[idx] : hiArr[idx];
    };
    const rashiToken = isEn() ? (RASHI_WESTERN[selectedRashi] || r.nameEn) : r.name;
    const grahToken = isEn() ? r.grahEn : r.grah;
    const tatvaToken = isEn() ? r.tatvaEn : r.tatva;
    const fill = (txt) => txt.replace(/\{rashi\}/g, rashiToken).replace(/\{grah\}/g, grahToken).replace(/\{tatva\}/g, tatvaToken);
    const luckyNum = (hashInt(seed + "|" + selectedRashi + "|num") % 9) + 1;

    const detail = $("#rashiDetail");
    detail.innerHTML = "";
    const head = el("div", "rashi-head");
    const big = el("span", "big-sym", r.sym);
    big.setAttribute("aria-hidden", "true");
    const h = el("div");
    h.append(
      el("h3", "display", isEn() ? r.nameEn : r.name + " राशि"),
      el("p", "", t("lordLabel") + (isEn() ? r.grahEn : r.grah) + " · " + t("tatvaLabel") + (isEn() ? r.tatvaEn : r.tatva))
    );
    head.append(big, h);
    detail.append(head);
    detail.append(el("p", "rashi-main", fill(pickPair(HORO.open, H.open))));

    const cols = el("div", "rashi-cols");
    [[t("colKarya"), HORO.karya, H.karya], [t("colSambandh"), HORO.sambandh, H.sambandh], [t("colSwasthya"), HORO.swasthya, H.swasthya], [t("colSavdhani"), HORO.savdhani, H.savdhani]].forEach(([label, hiArr, locArr]) => {
      const box = el("div", "rashi-col");
      box.append(el("b", "", label), el("span", "", fill(pickPair(hiArr, locArr))));
      cols.append(box);
    });
    detail.append(cols);

    const lucky = el("div", "rashi-lucky");
    [[t("luckyNum"), String(luckyNum)], [t("luckyColor"), pickPair(HORO.rang, H.rang)], [t("luckyTime"), pickPair(HORO.samay, H.samay)]].forEach(([k, v]) => {
      const chip = el("span");
      chip.append(document.createTextNode(k + ": "), el("b", "", v));
      lucky.append(chip);
    });
    detail.append(lucky);

    const upay = el("div", "rashi-upay");
    upay.append(el("b", "", t("rashiUpay")), document.createTextNode(fill(pickPair(HORO.upay, H.upay))));
    detail.append(upay);

    const cta = el("div", "rashi-cta");
    const btn = el("button", "btn btn-gold", t("rashiCta"));
    btn.type = "button";
    btn.addEventListener("click", () => openBooking(0));
    cta.append(btn);
    detail.append(cta);
  }

  /* ========================================================================
     MULANK / BHAGYANK
     ======================================================================== */
  function digitSum(n, keepMasters) {
    let sum = String(n).replace(/\D/g, "").split("").reduce((a, c) => a + Number(c), 0);
    while (sum > 9) {
      if (keepMasters && (sum === 11 || sum === 22)) return sum;
      sum = String(sum).split("").reduce((a, c) => a + Number(c), 0);
    }
    return sum;
  }
  function numBox(title, num, sublabel) {
    const table = (isEn() && window.KASP.NUM_MEANING_EN) ? window.KASP.NUM_MEANING_EN : NUM_MEANING;
    const info = table[num] || table[digitSum(num, false)] || NUM_MEANING[num];
    const box = el("div", "num-box");
    box.append(el("div", "n-circle", String(num)), el("h3", "", title), el("p", "grah", sublabel + " · " + info.grah));
    const desc = el("p", "", info.text + " ");
    desc.append(el("b", "", t("shaktiLabel")), document.createTextNode(info.shakti + " "));
    desc.append(el("b", "", t("savdhaniLabel")), document.createTextNode(info.savdhani));
    box.append(desc);
    return box;
  }
  function paintNumResult(scroll) {
    if (!lastNumCalc) return;
    const { mulank, bhagyank } = lastNumCalc;
    const res = $("#numResult");
    res.innerHTML = "";
    res.append(numBox(t("mMulankTitle"), mulank, t("mNature")), numBox(t("mBhagyaTitle"), bhagyank, t("mPath")));
    res.classList.add("show");
    $("#numCta").classList.add("show");
    if (scroll) res.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function initMulank() {
    $("#numForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = $("#inNumDob").value;
      const field = $("#f-numdob");
      if (!val) { field.classList.add("invalid"); return; }
      field.classList.remove("invalid");
      const [y, m, d] = val.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      if (date > new Date() || y < 1900) { field.classList.add("invalid"); return; }
      lastNumCalc = { mulank: digitSum(d, false) || 1, bhagyank: digitSum(val, true) || 1 };
      paintNumResult(true);
    });
    $("#inNumDob").addEventListener("input", () => $("#f-numdob").classList.remove("invalid"));
  }

  /* ========================================================================
     SADHNA TABS
     ======================================================================== */
  function renderTabs() {
    const tabs = $("#tabs");
    tabs.innerHTML = "";
    DHARA.forEach((d, i) => {
      const b = el("button", "tab" + (i === selectedTab ? " active" : ""), isEn() && d.nameEn ? d.nameEn : d.name);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === selectedTab ? "true" : "false");
      b.addEventListener("click", () => { selectedTab = i; renderTabs(); });
      tabs.append(b);
    });
    const d = DHARA[selectedTab];
    const panel = $("#tabPanel");
    panel.innerHTML = "";
    const name = isEn() && d.nameEn ? d.nameEn : d.name;
    const text = isEn() && d.textEn ? d.textEn : d.text;
    panel.append(el("h3", "display", name), el("p", "shloka", "“" + d.shloka + "”"));
    if (isEn() && d.roman) panel.append(el("p", "fine-note", d.roman));
    panel.append(el("p", "", text));
    const btn = el("button", "btn btn-gold", t("dharaBookBtn"));
    btn.type = "button";
    btn.style.marginTop = "16px";
    btn.addEventListener("click", () => openBooking(null));
    panel.append(btn);
  }

  /* ========================================================================
     JAPA COUNTER
     ======================================================================== */
  function initJapa() {
    const CIRC = 2 * Math.PI * 102;
    const prog = $("#japaProg");
    prog.style.strokeDasharray = CIRC.toFixed(2);
    const key = "kasp_japa_count";
    let count = 0;
    try { count = Math.max(0, parseInt(localStorage.getItem(key) || "0", 10) || 0); } catch (e) {}

    function paint(celebrate) {
      const inMala = count % 108;
      const ratio = count > 0 && inMala === 0 ? 1 : inMala / 108;
      prog.style.strokeDashoffset = (CIRC * (1 - ratio)).toFixed(2);
      $("#japaCount").textContent = String(inMala === 0 && count > 0 ? 108 : inMala);
      $("#japaMala").textContent = String(Math.floor(count / 108));
      if (celebrate && count > 0 && inMala === 0) {
        $("#japaDone").textContent = t("japaMalaComplete").replace("{n}", String(Math.floor(count / 108)));
      } else if (!count) {
        $("#japaDone").textContent = "";
      }
    }
    $("#japaBtn").addEventListener("click", () => {
      count += 1;
      try { localStorage.setItem(key, String(count)); } catch (e) {}
      paint(true);
      if (count % 108 === 0) showToast(t("japaToastMala").replace("{n}", String(Math.floor(count / 108))));
    });
    $("#japaReset").addEventListener("click", () => {
      count = 0;
      try { localStorage.removeItem(key); } catch (e) {}
      paint(false);
      $("#japaDone").textContent = t("japaResetDone");
      showToast(t("japaToastReset"));
    });
    paint(false);
  }

  /* ========================================================================
     BOOKING PAGE
     ======================================================================== */
  const bookingPage = $("#bookingPage");
  const summary = $("#summary");
  const form = $("#bookingForm");

  function daysFromNow(offset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
  }
  function dateKey(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function prettyDate(d) {
    return ddmmyyyy(d);
  }
  function bookedForDay(idx) {
    return BOOKED_PATTERNS[idx % BOOKED_PATTERNS.length];
  }

  function renderDates() {
    const row = $("#dateRow");
    row.innerHTML = "";
    for (let i = 0; i < 7; i++) {
      const d = daysFromNow(i + 1);
      const booked = bookedForDay(i);
      const b = el("button", "date-chip" + (i === selectedDateIdx ? " active" : ""));
      b.type = "button";
      b.setAttribute("aria-pressed", i === selectedDateIdx ? "true" : "false");
      b.append(el("span", "", ddmmyyyy(d)));
      b.append(el("small", "", booked.length + " " + t("bkBooked")));
      b.addEventListener("click", () => {
        selectedDateIdx = i;
        selectedSlot = "";
        renderDates();
        renderSlots();
        $("#f-date").classList.remove("invalid");
        $("#f-slot").classList.remove("invalid");
      });
      row.append(b);
    }
  }

  function renderSlots() {
    const d = daysFromNow(selectedDateIdx + 1);
    const booked = bookedForDay(selectedDateIdx);
    $("#slotDateLabel").textContent = prettyDate(d) + " · " + (isEn() ? "10 AM – 12 PM, 5 – 8 PM" : C.consultationHours);
    const grid = $("#slotGrid");
    grid.innerHTML = "";
    let lastGroup = "", lastGroupEn = "", wrap = null;
    SLOTS.forEach((s) => {
      if (s.group !== lastGroup) {
        lastGroup = s.group;
        lastGroupEn = s.groupEn || s.group;
        grid.append(el("p", "slot-group-label", isEn() ? lastGroupEn : lastGroup));
        wrap = el("div", "slot-grid");
        grid.append(wrap);
      }
      const isBooked = booked.includes(s.t);
      const b = el("button", "slot" + (selectedSlot === s.t ? " selected" : ""));
      b.type = "button";
      b.disabled = isBooked;
      b.setAttribute("aria-pressed", selectedSlot === s.t ? "true" : "false");
      b.append(document.createTextNode(isEn() && s.labelEn ? s.labelEn : s.label));
      if (isBooked) b.append(el("small", "", t("alreadyBooked")));
      b.addEventListener("click", () => {
        selectedSlot = s.t;
        $("#f-slot").classList.remove("invalid");
        renderSlots();
      });
      wrap.append(b);
    });
    const avail = SLOTS.length - booked.length;
    $("#slotNote").innerHTML = isEn()
      ? ("<b>" + avail + " slots</b> available on this day · Remaining slots already booked · Final confirmation on WhatsApp.")
      : ("इस दिन <b>" + avail + " समय</b> उपलब्ध हैं · शेष पहले से बुक · अंतिम पुष्टि WhatsApp पर होगी।");
  }

  function initPlaceAutocomplete() {
    const input = $("#inPlace");
    const list = $("#placeSuggest");
    let matches = [];
    let active = -1;
    function close() {
      list.classList.remove("show");
      input.setAttribute("aria-expanded", "false");
      active = -1;
    }
    function choose(item) {
      input.value = item[0] + ", " + item[1];
      close();
    }
    function update() {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) { close(); return; }
      matches = PLACES.filter((p) => p[0].toLowerCase().includes(q) || p[2].includes(q)).slice(0, 8);
      list.innerHTML = "";
      active = -1;
      if (!matches.length) { close(); return; }
      matches.forEach((p, i) => {
        const li = el("li");
        li.setAttribute("role", "option");
        li.append(document.createTextNode(p[0] + " (" + p[2] + ")"), el("small", "", p[1]));
        li.addEventListener("mousedown", (e) => { e.preventDefault(); choose(p); });
        list.append(li);
      });
      list.classList.add("show");
      input.setAttribute("aria-expanded", "true");
    }
    function highlight() {
      $$("li", list).forEach((li, i) => li.classList.toggle("active", i === active));
    }
    input.addEventListener("input", update);
    input.addEventListener("keydown", (e) => {
      if (!list.classList.contains("show")) return;
      if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % matches.length; highlight(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + matches.length) % matches.length; highlight(); }
      else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(matches[active]); }
      else if (e.key === "Escape") close();
    });
    input.addEventListener("blur", () => setTimeout(close, 120));
  }

  function initServiceSelect() {
    const sel = $("#inService");
    SERVICES.forEach((s, i) => {
      const opt = el("option", "", s.icon + "  " + svcDispName(s) + " — " + inr(s.price));
      opt.value = String(i);
      sel.append(opt);
    });
    sel.addEventListener("change", () => {
      selectedService = Number(sel.value) || 0;
      updateFormPrice();
      renderServices();
      renderUpi("#upiFormBox", "#upiFormBtn", "#upiFormQr", "#upiFormAmount", SERVICES[selectedService], null);
      $("#f-service").classList.remove("invalid");
    });
  }

  function makeRef() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    const arr = new Uint32Array(6);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr);
    else for (let i = 0; i < 6; i++) arr[i] = Math.floor(Math.random() * 100000);
    for (let i = 0; i < 6; i++) out += chars[arr[i] % chars.length];
    return "KASP-" + out;
  }

  function normalizePhone(v) {
    const digits = v.replace(/\D/g, "");
    return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  }

  function openBooking(serviceIdx, fromHash) {
    lastViewBeforeBooking = currentView;
    bookingSavedY = activeTopic ? topicSavedY : (window.scrollY || window.pageYOffset || 0);
    if (!activeTopic && (window.location.hash || VIEW_HOME_HASH) !== "#booking" && !TOPIC_BY_KEY[(window.location.hash || "").slice(1)]) {
      lastMainView = { view: currentView, hash: window.location.hash || VIEW_HOME_HASH, y: bookingSavedY };
    }
    if (serviceIdx != null && serviceIdx >= 0) {
      selectedService = serviceIdx;
      $("#inService").value = String(serviceIdx);
      updateFormPrice();
      renderServices();
    } else {
      $("#inService").value = String(selectedService);
      updateFormPrice();
    }
    summary.classList.remove("show");
    form.hidden = false;
    form.reset();
    $("#inService").value = String(selectedService);
    updateFormPrice();
    $("#inService").dispatchEvent(new Event("change", { bubbles: true }));
    renderUpi("#upiFormBox", "#upiFormBtn", "#upiFormQr", "#upiFormAmount", SERVICES[selectedService], null);
    $$(".field.invalid").forEach((f) => f.classList.remove("invalid"));
    selectedDateIdx = 0;
    selectedSlot = "";
    renderDates();
    renderSlots();
    bookingPage.hidden = false;
    document.body.classList.add("booking-open");
    bookingPage.scrollTo({ top: 0, behavior: "auto" });
    if (!fromHash) setHash("#booking");
    setTimeout(() => $("#inName").focus(), 80);
  }

  function closeBooking(fromHash) {
    bookingPage.hidden = true;
    document.body.classList.remove("booking-open");
    if (fromHash) return; // hash routing (handleHash) aage view aur scroll restore karega
    if (window.location.hash === "#booking" && canGoBackInternal()) {
      window.history.back(); // pichla history entry hi hai — duplicate #hash entries bhi nahi banengi
      return;
    }

    const ret = lastMainView || { view: lastViewBeforeBooking || "home", hash: VIEW_HOME_HASH, y: bookingSavedY };
    const targetHash = ret.hash && ret.hash !== "#booking" ? ret.hash : VIEW_HOME_HASH;
    const targetView = ret.view || lastViewBeforeBooking || "home";
    const y = typeof ret.y === "number" ? ret.y : bookingSavedY;
    showView(targetView, { instant: true, y });
    applyHistoryState({ kid: makeUid(), idx: curIdx, scrollY: y });
    window.history.replaceState(Object.assign({}, window.history.state, { scrollY: y }), "", targetHash);
    applyWindowScroll(y);
  }

  function buildMessage(data) {
    const lines = [
      "🙌 परामर्श Booking — " + C.name,
      "संदर्भ: " + data.ref,
      "",
      "नाम: " + data.name,
      "WhatsApp: +91 " + data.phone,
      "जन्म तिथि: " + prettyDate(new Date(data.dob + "T12:00:00"))
    ];
    if (data.tob) lines.push("जन्म समय: " + data.tob);
    if (data.place) lines.push("जन्म स्थान: " + data.place);
    lines.push("सेवा: " + data.service.name, "तय दक्षिणा: " + inr(data.service.price), "तिथि: " + data.dateLabel, "समय: " + data.slotLabel);
    if (data.problem) lines.push("समस्या: " + data.problem.slice(0, 320));
    if (upiReady) lines.push("UPI दक्षिणा: " + inr(data.service.price) + " → " + C.UPI.id);
    if (PLATFORM !== "Direct") lines.push("स्रोत: " + PLATFORM);
    if (isEn()) lines.push("भाषा: English");
    lines.push("", "कृपया इस booking की पुष्टि और दक्षिणा की जानकारी भेजें।");
    return lines.join("\n");
  }

  function initBooking() {
    initServiceSelect();
    $("#inService").value = "0";
    initPlaceAutocomplete();
    renderDates();
    renderSlots();
    $$("[data-upi-id]").forEach((n) => { n.textContent = C.UPI.id; });
    renderUpi("#upiFormBox", "#upiFormBtn", "#upiFormQr", "#upiFormAmount", SERVICES[selectedService], null);
    $("#copyUpiForm").addEventListener("click", () => copyText(C.UPI.id, t("toastUpiCopied")));
    $("#copyUpiSummary").addEventListener("click", () => copyText(C.UPI.id, t("toastUpiCopied")));
    const bindQrToggle = (btnSel, boxSel, qrSel) => {
      const btn = $(btnSel), box = $(boxSel), qr = $(qrSel);
      let timerEl = box.querySelector(".upi-qr-timer");
      if (!timerEl) {
        timerEl = el("div", "upi-qr-timer");
        timerEl.setAttribute("aria-live", "polite");
        timerEl.hidden = true;
        qr.parentNode.insertBefore(timerEl, qr);
      }
      btn.addEventListener("click", () => {
        if (!isTouchUpi()) return;
        clearUpiTimer(box);
        const uri = box.dataset.qrUri || upiUri(SERVICES[selectedService], null);
        try { qr.innerHTML = window.KASP.makeQrSvg ? window.KASP.makeQrSvg(uri, 184) : ""; }
        catch (e) { qr.innerHTML = ""; }
        if (!qr.innerHTML) { showToast(t("qrFail")); return; }

        box.classList.remove("qr-expired");
        box.classList.add("qr-open");
        timerEl.classList.remove("expired");
        timerEl.hidden = false;
        let left = 120;
        const paint = () => {
          timerEl.innerHTML = isEn()
            ? ("⏱ QR expires in <b>" + left + "s</b> · please scan within 2 minutes")
            : ("⏱ QR <b>" + left + " सेकंड</b> में expire होगा · इसे 2 मिनट के भीतर scan करें");
        };
        paint();
        btn.textContent = t("qrAgain");
        btn.setAttribute("aria-expanded", "true");

        const id = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            clearInterval(id);
            upiTimers.delete(box);
            box.classList.remove("qr-open");
            box.classList.add("qr-expired");
            qr.innerHTML = "";
            timerEl.classList.add("expired");
            timerEl.textContent = t("qrExpired");
            btn.textContent = t("qrNew");
            btn.setAttribute("aria-expanded", "false");
            return;
          }
          paint();
        }, 1000);
        upiTimers.set(box, id);
      });
    };
    bindQrToggle("#qrToggleForm", "#upiFormBox", "#upiFormQr");
    bindQrToggle("#qrToggleSummary", "#upiSummaryBox", "#upiSummaryQr");

    ["#inName", "#inPhone", "#inEmail", "#inDob", "#inService"].forEach((sel) => {
      if ($(sel)) $(sel).addEventListener("input", () => {
        const wrap = $(sel).closest(".field");
        if (wrap) wrap.classList.remove("invalid");
        else if (sel === "#inService") { const fs = $("#f-service"); if (fs) fs.classList.remove("invalid"); }
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#inName").value.trim();
      const phone = normalizePhone($("#inPhone").value);
      const email = $("#inEmail") ? $("#inEmail").value.trim() : "";
      const dob = $("#inDob").value;
      const tob = $("#inTob").value;
      const place = $("#inPlace").value.trim();
      const service = SERVICES[Number($("#inService").value) || 0];
      const problem = $("#inProblem").value.trim();

      let ok = true;
      const bad = (sel) => { const n = $(sel); if (n) n.closest(".field").classList.add("invalid"); ok = false; };
      $$(".field.invalid").forEach((f) => f.classList.remove("invalid"));
      if (name.length < 2) bad("#inName");
      if (!/^[6-9]\d{9}$/.test(phone)) bad("#inPhone");
      if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.includes(".."))) bad("#inEmail");
      if (!dob || new Date(dob + "T12:00:00") > new Date()) bad("#inDob");
      if (!selectedSlot) bad("#f-slot");
      if (!ok) {
        showToast(t("toastInvalidFields"));
        const first = $(".field.invalid", form);
        if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      const d = daysFromNow(selectedDateIdx + 1);
      const slot = SLOTS.find((s) => s.t === selectedSlot);
      const ref = makeRef();
      const dateLabel = prettyDate(d);
      const slotLabel = slot.label;
      bookingMessage = buildMessage({
        ref, name, phone, dob, tob, place, service, problem,
        dateLabel, slotLabel
      });
      lastBooking = { ref, name, phone, service: service.name, amount: service.price, date: dateLabel, slot: slotLabel };

      /* Auto-save to Google Sheets (URL set होने पर; WhatsApp flow पर कोई असर नहीं) */
      const track = SHEETS.portalInfo ? SHEETS.portalInfo() : { src: "", utmSource: "", utmMedium: "", utmCampaign: "", referrer: "" };
      SHEETS.logBooking({
        ref, name, phone, email, dob, tob, place,
        service: service.name, amount: service.price,
        date: dateLabel, slot: slotLabel, problem: problem.slice(0, 500),
        portal: PLATFORM, src: track.src, utmSource: track.utmSource,
        utmMedium: track.utmMedium, utmCampaign: track.utmCampaign,
        referrer: track.referrer
      });
      if (SHEETS.logTraffic) SHEETS.logTraffic("booking", { ref, service: service.name, amount: service.price });

      $("#payDeclare").hidden = false;
      $("#payDeclareNote").hidden = true;
      $("#inUtr").value = "";
      $("#inPayShot").value = "";
      $("#f-utr").classList.remove("invalid");
      $("#f-payShot").classList.remove("invalid");
      const prevBox0 = $("#payShotPreview");
      prevBox0.hidden = true;
      prevBox0.innerHTML = "";
      $("#summaryRef").textContent = t("refPrefix") + ref;
      $("#summaryText").textContent = bookingMessage;
      $("#payAmount").textContent = inr(service.price);
      renderUpi("#upiSummaryBox", "#upiSummaryBtn", "#upiSummaryQr", "#upiSummaryAmount", service, ref);
      $("#waBtn").href = waLink(bookingMessage);
      $("#shareBtn").hidden = !(navigator.share);
      form.hidden = true;
      summary.classList.add("show");
      summary.scrollIntoView({ behavior: "smooth", block: "start" });
      showToast(t("toastBookingReady"));
    });

    $("#copyBtn").addEventListener("click", () => {
      copyText(bookingMessage, t("toastBookingCopied"));
    });

    $("#shareBtn").addEventListener("click", async () => {
      try {
        await navigator.share({ title: C.name + " — Booking", text: bookingMessage });
      } catch (err) { /* user cancelled */ }
    });

    $("#payToggleBtn").addEventListener("click", () => {
      const box = $("#payDeclare");
      box.hidden = !box.hidden;
      if (!box.hidden) $("#inUtr").focus();
    });

    let shotPreviewUrl = "";
    const clearShotPreview = () => {
      if (shotPreviewUrl) { try { URL.revokeObjectURL(shotPreviewUrl); } catch (e) {} shotPreviewUrl = ""; }
      const box = $("#payShotPreview");
      box.hidden = true;
      box.innerHTML = "";
    };
    $("#inUtr").addEventListener("input", () => $("#f-utr").classList.remove("invalid"));
    $("#inPayShot").addEventListener("change", () => {
      const file = $("#inPayShot").files && $("#inPayShot").files[0];
      $("#f-payShot").classList.remove("invalid");
      clearShotPreview();
      if (!file) return;
      const box = $("#payShotPreview");
      box.hidden = false;
      try {
        shotPreviewUrl = URL.createObjectURL(file);
        const img = el("img");
        img.src = shotPreviewUrl;
        img.alt = "Payment screenshot";
        box.append(img, el("span", "", t("shotSelected") + " (" + Math.max(1, Math.round(file.size / 1024)) + " KB)"));
      } catch (e) {
        box.textContent = t("shotSelected");
      }
    });

    function fileToUploadPayload(file) {
      const readRaw = () => new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => {
          const s = String(r.result || "");
          resolve({ data: s.indexOf(",") > -1 ? s.split(",")[1] : s, mime: file.type || "image/jpeg" });
        };
        r.onerror = () => resolve(null);
        r.readAsDataURL(file);
      });
      return new Promise((resolve) => {
        if (!file || !window.HTMLCanvasElement) { readRaw().then(resolve); return; }
        let url = "";
        try { url = URL.createObjectURL(file); } catch (e) { readRaw().then(resolve); return; }
        const img = new Image();
        const cleanup = () => { try { URL.revokeObjectURL(url); } catch (e) {} };
        img.onload = () => {
          cleanup();
          try {
            const drawJpeg = (maxDim, q) => {
              const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
              const w = Math.max(1, Math.round(img.width * scale));
              const h = Math.max(1, Math.round(img.height * scale));
              const cv = document.createElement("canvas");
              cv.width = w; cv.height = h;
              cv.getContext("2d").drawImage(img, 0, 0, w, h);
              return cv.toDataURL("image/jpeg", q).split(",")[1];
            };
            let b64 = drawJpeg(1200, 0.82);
            if (b64.length > 1200000) b64 = drawJpeg(960, 0.68);
            if (!b64 || b64.length > 2500000) { readRaw().then(resolve); return; }
            resolve({ data: b64, mime: "image/jpeg" });
          } catch (e) { readRaw().then(resolve); }
        };
        img.onerror = () => { cleanup(); readRaw().then(resolve); };
        img.src = url;
      });
    }

    function buildPaymentMessage(utr, shotUrl) {
      const lines = [
        "🙏 जय माँ काली — दक्षिणा भुगतान की जानकारी",
        "संदर्भ: " + lastBooking.ref,
        "नाम: " + lastBooking.name,
        "WhatsApp: +91 " + lastBooking.phone,
        "सेवा: " + lastBooking.service,
        "तिथि: " + lastBooking.date + " · समय: " + lastBooking.slot,
        "दक्षिणा: " + inr(lastBooking.amount) + " (UPI: " + C.UPI.id + ")",
        "UPI UTR / Ref: " + utr
      ];
      if (shotUrl) {
        lines.push("📸 Payment Screenshot: " + shotUrl);
        lines.push("", "कृपया UTR और screenshot verify करके booking confirm करें। धन्यवाद।");
      } else {
        lines.push("", "Payment screenshot नीचे / साथ में भेज रहा हूँ — कृपया verify करके booking confirm करें। धन्यवाद।");
      }
      return lines.join("\n");
    }

    let payUploading = false;
    $("#payDeclare").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (payUploading) return;
      if (!lastBooking) { showToast(t("firstBooking")); return; }
      const note = $("#payDeclareNote");
      const payBtn = $("#paySubmitBtn");
      const openLink = $("#payWaOpenLink");
      const utr = $("#inUtr").value.trim().replace(/\s+/g, "");
      const file = $("#inPayShot").files && $("#inPayShot").files[0];
      const utrOk = /^[A-Za-z0-9]{6,40}$/.test(utr);
      const fileOk = !!file && (/^image\//.test(file.type || "") || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(file.name || ""));
      $("#f-utr").classList.toggle("invalid", !utrOk);
      $("#f-payShot").classList.toggle("invalid", !fileOk);
      if (!utrOk || !fileOk) {
        note.textContent = t("utrReqNote");
        note.hidden = false;
        (!utrOk ? $("#inUtr") : $("#inPayShot")).focus();
        showToast(t("utrReqToast"));
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        $("#f-payShot").classList.add("invalid");
        note.textContent = t("shotSizeNote");
        note.hidden = false;
        return;
      }

      payUploading = true;
      const btnLabel = payBtn ? payBtn.textContent : "";
      if (payBtn) { payBtn.disabled = true; payBtn.textContent = t("uploadingBtn"); }
      note.textContent = t("uploadingNote");
      note.hidden = false;

      const payload = await fileToUploadPayload(file);
      let up = null;
      if (payload && payload.data && SHEETS.uploadScreenshot) {
        up = await SHEETS.uploadScreenshot({
          ref: lastBooking.ref, name: lastBooking.name, phone: lastBooking.phone,
          data: payload.data, mime: payload.mime
        });
      }
      payUploading = false;
      if (payBtn) { payBtn.disabled = false; payBtn.textContent = btnLabel; }

      if (up && up.ok && up.url) {
        const message = buildPaymentMessage(utr, up.url);
        const waUrl = "https://wa.me/" + testWa + "?text=" + encodeURIComponent(message);
        SHEETS.logPayment({
          ref: lastBooking.ref, name: lastBooking.name, phone: lastBooking.phone,
          amount: lastBooking.amount, upiId: C.UPI.id, utr,
          screenshot: up.url, paymentType: "Consultancy Dakshina"
        });
        if (openLink) { openLink.href = waUrl; openLink.hidden = false; }
        note.textContent = isEn()
          ? ("✓ Screenshot saved to Google Drive and Sheet. Opening WhatsApp chat with the Peeth's number (+91 " + testWa.slice(-10) + ") — just tap Send. If WhatsApp doesn't open, tap the button below.")
          : ("✓ Screenshot Google Drive और Sheet में save हो गया। अब पीठ के नंबर (+91 " + testWa.slice(-10) + ") की WhatsApp chat खुल रही है — बस Send दबाइए। (WhatsApp खुद न खुले तो नीचे दिया बटन दबाइए।)");
        note.hidden = false;
        showToast(t("toastWaOpening"));
        window.location.href = waUrl;
        return;
      }

      // Fallback: Drive upload नहीं हो पाया तो भी सीधे पीठ के नंबर की WhatsApp chat खोले
      const message = buildPaymentMessage(utr, "");
      const waUrl = "https://wa.me/" + testWa + "?text=" + encodeURIComponent(message);
      SHEETS.logPayment({
        ref: lastBooking.ref, name: lastBooking.name, phone: lastBooking.phone,
        amount: lastBooking.amount, upiId: C.UPI.id, utr,
        screenshot: "Manual WhatsApp attach", paymentType: "Consultancy Dakshina"
      });
      if (openLink) { openLink.href = waUrl; openLink.hidden = false; }
      note.textContent = isEn()
        ? ("Opening WhatsApp chat with the Peeth's number (+91 " + testWa.slice(-10) + ") — UTR is attached; please also attach the screenshot in the chat and tap Send.")
        : ("WhatsApp पीठ के नंबर (+91 " + testWa.slice(-10) + ") की chat खुल रही है — UTR लगा हुआ है, कृपया screenshot भी चैट में attach करके Send दबाइए।");
      note.hidden = false;
      showToast(t("toastDirectWa"));
      window.location.href = waUrl;
    });

    $("#editBtn").addEventListener("click", () => {
      summary.classList.remove("show");
      form.hidden = false;
      bookingPage.scrollTo({ top: 0, behavior: "smooth" });
      $("#inName").focus();
    });

    $("#bookingBack").addEventListener("click", () => closeBooking(false));
    $$('[data-open-booking]').forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      openBooking(null, false);
    }));
  }

  /* ========================================================================
     REVIEWS / ANUBHAV (genuine email check + local moderation + Sheets)
     ======================================================================== */
    function initReviews() {
    const list = $("#reviewList");
    const form = $("#reviewForm");
    if (!list || !form) return;
    const REVIEWS = (window.KASP && window.KASP.REVIEWS) || [];
    const LS_KEY = "kasp_reviews_v1";
    let selectedRating = 0;

    function loadLocal() {
      try { const v = JSON.parse(localStorage.getItem(LS_KEY) || "[]"); return Array.isArray(v) ? v : []; }
      catch (e) { return []; }
    }
    function saveLocal(arr) { try { localStorage.setItem(LS_KEY, JSON.stringify(arr.slice(0, 30))); } catch (e) {} }
    function escapeHtml(s) {
      return String(s || "").replace(/[&<>"']/g, (m) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[m]));
    }
    function stars(n) { const r = Math.max(1, Math.min(5, Number(n) || 5)); return "★".repeat(r) + "☆".repeat(5 - r); }
    function validEmail(v) {
      const email = String(v || "").trim().toLowerCase();
      if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) return false;
      if (email.includes("..")) return false;
      const parts = email.split("@");
      const local = parts[0], domain = parts[1];
      if (!local || !domain || local.length > 64 || domain.length > 190) return false;
      const badDomains = ["test.com","example.com","mailinator.com","tempmail.com","guerrillamail.com","10minutemail.com","yopmail.com","fake.com","dummy.com","email.com","sample.com","abc.com"];
      if (badDomains.includes(domain)) return false;
      const labels = domain.split(".");
      if (labels.some((p) => !p || p.length > 63 || /^-|-$/u.test(p))) return false;
      const tld = labels[labels.length - 1];
      if (tld.length < 2) return false;
      return true;
    }

    async function domainHasMail(domain) {
      // Best-effort DNS check (browser): confirms domain exists / has MX. null = unknown (network/CORS), don't block.
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 2600) : null;
        const res = await fetch("https://dns.google/resolve?name=" + encodeURIComponent(domain) + "&type=MX", {
          signal: ctrl ? ctrl.signal : undefined,
          headers: { "accept": "application/dns-json" }
        });
        if (timer) clearTimeout(timer);
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.Status === 3) return false; // NXDOMAIN
        if (data && Array.isArray(data.Answer) && data.Answer.some((a) => a.type === 15 && a.data)) return true;
        // No MX record: try A/AAAA as fallback (some domains receive mail via A)
        const ctrl2 = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer2 = ctrl2 ? setTimeout(() => ctrl2.abort(), 2600) : null;
        const res2 = await fetch("https://dns.google/resolve?name=" + encodeURIComponent(domain) + "&type=A", {
          signal: ctrl2 ? ctrl2.signal : undefined,
          headers: { "accept": "application/dns-json" }
        });
        if (timer2) clearTimeout(timer2);
        if (!res2.ok) return null;
        const d2 = await res2.json();
        if (d2 && d2.Status === 3) return false;
        if (d2 && Array.isArray(d2.Answer) && d2.Answer.length) return true;
        return null;
      } catch (e) { return null; }
    }
    function paintStars() {
      $$(".star-btn", form).forEach((b) => {
        const on = Number(b.dataset.star) <= selectedRating;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function render() {
      const local = loadLocal().filter((r) => r && r.approved);
      const items = local.concat(REVIEWS).slice(0, 12);
      list.innerHTML = "";
      if (!items.length) { list.innerHTML = '<p class="review-empty">' + t("reviewEmpty") + '</p>'; return; }
      items.forEach((r) => {
        const card = document.createElement("article");
        card.className = "review-card";
        const rText = (isEn() && r.textEn) ? r.textEn : r.text;
        const rPlace = (isEn() && r.placeEn) ? r.placeEn : (r.place || t("india"));
        const rName = (isEn() && r.nameEn) ? r.nameEn : r.name;
        card.innerHTML = '<div class="review-stars" aria-label="' + Number(r.rating || 5) + (isEn() ? ' out of 5 stars">' : ' में से 5 स्टार">') + stars(r.rating) + '</div>'
          + '<p class="review-text">' + escapeHtml(rText) + '</p>'
          + '<div class="review-meta"><b>' + escapeHtml(rName) + '</b><span>· ' + escapeHtml(rPlace) + '</span>'
          + (r.verified ? '<span class="review-badge">✓ Verified</span>' : '') + '</div>';
        list.append(card);
      });
    }
    refreshReviewsFn = render;

    $$(".star-btn", form).forEach((b) => {
      b.addEventListener("click", () => { selectedRating = Number(b.dataset.star || 0); paintStars(); b.closest(".field").classList.remove("invalid"); });
    });
    const validPhone = (v) => {
      const d = String(v || "").replace(/\D/g, "");
      return d.length === 10 || (d.length === 12 && d.startsWith("91")) || (d.length === 13 && d.startsWith("091"));
    };

    /* Details भरी पर Submit नहीं किया — तब भी विवरण Sheets (Actions tab) में पहुँचे */
    let reviewSubmitted = false;
    let lastDraftSig = "";
    let draftTimer = null;
    function draftSnapshot() {
      return {
        name: ($("#rName").value || "").trim(),
        phone: ($("#rPhone").value || "").trim(),
        email: ($("#rEmail").value || "").trim(),
        text: ($("#rMsg").value || "").trim(),
        rating: selectedRating || 0
      };
    }
    function hasDraftProgress(d) {
      return d.name.length >= 2 || d.phone.replace(/\D/g, "").length >= 6 || d.text.length >= 3 || d.email.includes("@");
    }
    function sendDraft(reason) {
      if (reviewSubmitted || form.hidden) return;
      const d = draftSnapshot();
      if (!hasDraftProgress(d)) return;
      const sig = JSON.stringify(d);
      if (sig === lastDraftSig) return;
      lastDraftSig = sig;
      const note = [
        "Status: भरा गया पर Submit नहीं किया (" + reason + ")",
        "नाम: " + (d.name || "-"),
        "मोबाइल: " + (d.phone || "-"),
        "Email: " + (d.email || "-"),
        "Rating: " + (d.rating || 0) + "/5",
        "अनुभव: " + (d.text || "-").slice(0, 500)
      ].join(" | ");
      if (SHEETS && SHEETS.logAction) {
        SHEETS.logAction({ ref: "", actor: "Review Draft (" + (d.phone || d.name || "Website") + ")", action: "अधूरा Review — Submit नहीं हुआ", note: note });
      }
    }
    function scheduleDraft(ms) {
      if (reviewSubmitted) return;
      if (draftTimer) clearTimeout(draftTimer);
      draftTimer = setTimeout(() => sendDraft("auto-save"), ms);
    }

    ["#rName", "#rPhone", "#rEmail", "#rMsg"].forEach((sel) => {
      $(sel).addEventListener("input", () => {
        $(sel).closest(".field").classList.remove("invalid");
        scheduleDraft(3500);
      });
      $(sel).addEventListener("blur", () => scheduleDraft(600));
    });
    $$(".star-btn", form).forEach((b) => {
      b.addEventListener("click", () => scheduleDraft(2500));
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) sendDraft("पेज छोड़ा / tab बदला");
    });
    window.addEventListener("pagehide", () => sendDraft("पेज बंद किया"));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("#rName").value.trim();
      const phone = $("#rPhone").value.trim();
      const email = $("#rEmail").value.trim().toLowerCase();
      const text = $("#rMsg").value.trim();
      let ok = true;
      const bad = (id) => { $(id).closest(".field").classList.add("invalid"); ok = false; };
      $$(".field.invalid", form).forEach((f) => f.classList.remove("invalid"));
      if (name.length < 2) bad("#f-rname");
      if (!validPhone(phone)) bad("#f-rphone");
      if (email && !validEmail(email)) bad("#f-remail");
      if (!selectedRating) bad("#f-rrating");
      if (text.length < 10 || text.length > 500) bad("#f-rmsg");
      if (!ok) { showToast(t("revToastInvalid")); return; }

      const submitBtn = form.querySelector('button[type="submit"]');
      const oldBtnText = submitBtn ? submitBtn.textContent : "";
      let domainCheck = "not-given";

      if (email) {
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = t("revVerifying"); }
        const domain = email.split("@")[1] || "";
        const domainOk = await domainHasMail(domain);
        if (domainOk === false) {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldBtnText; }
          bad("#f-remail");
          showToast(t("revBadDomain"));
          return;
        }
        domainCheck = domainOk === true ? "mx-ok" : "unknown";
      }

      reviewSubmitted = true;
      if (draftTimer) { clearTimeout(draftTimer); draftTimer = null; }

      const rec = {
        ref: "REV-" + makeRef().slice(5),
        name: name, phone: phone, email: email, rating: selectedRating, text: text,
        place: "", date: new Date().toISOString().slice(0, 10),
        approved: false, verified: false,
        emailDomainCheck: domainCheck
      };
      const local = loadLocal();
      local.unshift(rec);
      saveLocal(local);

      if (SHEETS && SHEETS.logReview) SHEETS.logReview(rec);
      /* मोबाइल नंबर के साथ पूरा विवरण Actions tab में भी — Sheets में तुरंत पहुँचे बिना Apps Script redeploy */
      if (SHEETS && SHEETS.logAction) {
        SHEETS.logAction({
          ref: rec.ref, actor: "Review (" + name + ")", action: "Review Submitted",
          note: "मोबाइल: " + phone + " | Email: " + (email || "-") + " | Rating: " + selectedRating + "/5 | अनुभव: " + text
        });
      }
      const track = SHEETS.portalInfo ? SHEETS.portalInfo() : { portal: "Direct", src: "", utmSource: "", referrer: "" };
      if (SHEETS.logTraffic) SHEETS.logTraffic("review", { ref: rec.ref, portal: track.portal || PLATFORM, src: track.src, utmSource: track.utmSource, referrer: track.referrer });

      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldBtnText; }
      form.hidden = true;
      $("#reviewDone").hidden = false;
      showToast(t("revToastDone"));
    });

    $("#reviewAgain").addEventListener("click", () => {
      form.reset(); selectedRating = 0; paintStars();
      reviewSubmitted = false; lastDraftSig = ""; draftTimer = null;
      $$(".field.invalid", form).forEach((f) => f.classList.remove("invalid"));
      form.hidden = false; $("#reviewDone").hidden = true;
    });
    render();
  }
  /* ========================================================================
     SHIVIR REGISTRATION (auto-save to Google Sheets)
     ======================================================================== */
  function initShivir() {
    const form = $("#shivirForm");
    if (!form) return;
    const cfg = C.SHIVIR || {};
    const done = $("#shivirDone");
    const ig = $("#shivirIg");
    const statusEl = $("#shivirRegStatus");
    const fee = Number(cfg.fee) || 541;
    const regStartMs = new Date(cfg.regStartIso || "2027-01-02T00:00:00+05:30").getTime();
    const regEndMs = new Date(cfg.regEndIso || "2027-01-10T10:00:00+05:30").getTime();
    const eventEndMs = new Date((cfg.eventEndDate || "2027-01-13") + "T23:59:59+05:30").getTime();
    let doneVisible = false;

    const SE = window.KASP.SHIVIR_EN || {};
    function paintShivirStatic() {
      $("#shivirHeading").textContent = isEn() ? (SE.heading || "Ganpati Sadhana — Spiritual Camp") : t("shHeadingDisplay");
      $("#shivirIntro").textContent = isEn() ? (SE.intro || "") : t("shIntroDisplay");
      $("#shDateView").value = isEn() ? (SE.eventDateText || t("shDateViewDisplay")) : t("shDateViewDisplay");
      const upiBtn = $("#shivirUpiBtn");
      if (upiBtn) upiBtn.textContent = t("payWithUpi") + " " + inr(fee);
      refresh();
    }
    refreshShivirStaticFn = paintShivirStatic;

    $("#shDate").value = cfg.defaultDate || "2027-01-11";
    $("#shBatch").value = cfg.batchText || "पूरे 3 दिन (11–13 जनवरी 2027)";
    $("#shFee").value = String(fee);

    const upiBtn = $("#shivirUpiBtn");
    if (upiBtn && upiReady) {
      upiBtn.href = upiUri({ name: (cfg.name || "Shivir") + " Dakshina", price: fee }, null);
    }

    function regState(nowMs) {
      if (nowMs < regStartMs) return { state: "before", open: false, label: t("shStatusBefore") };
      if (nowMs <= regEndMs) return { state: "open", open: true, label: t("shStatusOpen") };
      if (nowMs <= eventEndMs) return { state: "closed_reg", open: false, label: t("shStatusClosed") };
      return { state: "over", open: false, label: t("shStatusOver") };
    }

    function countdownText(diffMs) {
      const totalSec = Math.max(0, Math.floor(diffMs / 1000));
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      return t("shCountdown") + (isEn() ? (d + "d " + h + "h " + m + "m " + s + "s") : (d + " दिन " + h + " घंटे " + m + " मिनट " + s + " सेकंड"));
    }

    function refresh() {
      const nowMs = Date.now();
      const st = regState(nowMs);
      statusEl.classList.toggle("is-open", st.open);
      statusEl.classList.toggle("is-closed", !st.open);
      statusEl.innerHTML = st.label + (st.open ? "<small>" + countdownText(regEndMs - nowMs) + "</small>" : "");
      if (doneVisible) {
        done.hidden = false;
        form.hidden = true;
      } else {
        done.hidden = true;
        form.hidden = !st.open;
      }
      ig.hidden = doneVisible;
    }

    ["#shName", "#shPhone", "#shEmail"].forEach((sel) => {
      $(sel).addEventListener("input", () => $(sel).closest(".field").classList.remove("invalid"));
    });

    refresh();
    setInterval(refresh, 1000);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!regState(Date.now()).open) {
        refresh();
        showToast(t("shToastOver"));
        return;
      }
      const name = $("#shName").value.trim();
      const phone = normalizePhone($("#shPhone").value);
      const email = $("#shEmail").value.trim();
      const city = $("#shCity").value.trim();
      const arrivalDate = cfg.defaultDate || "2027-01-11";
      const arrivalTime = cfg.batchText || "पूरे 3 दिन (11–13 जनवरी 2027)";
      const amount = fee;
      const utr = $("#shUtr").value.trim();
      let ok = true;
      const bad = (sel) => { $(sel).closest(".field").classList.add("invalid"); ok = false; };
      $$(".field.invalid", form).forEach((f) => f.classList.remove("invalid"));
      if (name.length < 2) bad("#f-shName");
      if (!/^[6-9]\d{9}$/.test(phone)) bad("#f-shPhone");
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.includes("..")) bad("#f-shEmail");
      if (!ok) { showToast(t("shToastInvalid")); return; }

      const ref = "SHV-" + makeRef().slice(5);
      const shivir = (cfg.name || "Ganpati Sadhna");
      const track = SHEETS.portalInfo ? SHEETS.portalInfo() : { src: "", utmSource: "", utmMedium: "", utmCampaign: "", referrer: "" };
      SHEETS.logShivir({
        ref, name, phone, email, city, shivir, arrivalDate, arrivalTime,
        amount, utr, portal: PLATFORM, src: track.src,
        utmSource: track.utmSource, referrer: track.referrer
      });
      if (amount > 0 || utr) {
        SHEETS.logPayment({
          ref, name, phone, amount, utr, upiId: C.UPI.id,
          paymentType: "Shivir Registration"
        });
      }
      if (SHEETS.logTraffic) SHEETS.logTraffic("shivir_register", { ref, shivir, amount });

      const lines = [
        "🪔 " + shivir + " — शिविर पंजीकरण",
        "संदर्भ: " + ref,
        "नाम: " + name,
        "WhatsApp: +91 " + phone
      ];
      if (city) lines.push("शहर: " + city);
      lines.push("शिविर: " + shivir + " (3 दिन का शिविर)", "तिथि: " + (cfg.eventDateText || "11 से 13 जनवरी 2027"));
      lines.push("दक्षिणा: " + inr(amount) + " → UPI " + C.UPI.id);
      if (utr) lines.push("UPI UTR / Ref: " + utr);
      if (PLATFORM !== "Direct") lines.push("स्रोत: " + PLATFORM);
      lines.push("", "कृपया पंजीकरण की पुष्टि और शिविर की जानकारी भेजें।");
      $("#shivirWaBtn").href = waLink(lines.join("\n"));
      doneVisible = true;
      refresh();
      done.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast(t("shToastDone"));
    });

    $("#shivirAgain").addEventListener("click", () => {
      form.reset();
      $("#shDate").value = cfg.defaultDate || "2027-01-11";
      $("#shBatch").value = cfg.batchText || "पूरे 3 दिन (11–13 जनवरी 2027)";
      $("#shFee").value = String(fee);
      $$(".field.invalid", form).forEach((f) => f.classList.remove("invalid"));
      doneVisible = false;
      paintShivirStatic();
      refresh();
      if (!form.hidden) $("#shName").focus();
    });
    paintShivirStatic();
  }

  /* ========================================================================
     GLOBAL NAVIGATION BINDINGS
     ======================================================================== */
  function initNavigation() {
    initHistoryTracking();

    let lastOpenViewTap = { view: "", t: 0 };
    $$("[data-open-view]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const view = b.getAttribute("data-open-view");
      const now = Date.now();
      if (lastOpenViewTap.view === view && now - lastOpenViewTap.t < 700) return;
      lastOpenViewTap = { view: view, t: now };
      const map = { home: "#top", paramaarsh: "#seva", rashifal: "#rashifal", mulank: "#mulank", japa: "#japa", sadhna: "#sadhna" };
      const scrollTo = b.getAttribute("data-scroll-to") || null;
      const hash = scrollTo ? "#" + scrollTo : (map[view] || VIEW_HOME_HASH);
      setHash(hash);
    }));

    $$("[data-nav-anchor]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      const id = a.getAttribute("data-nav-anchor");
      setHash("#" + id);
    }));

    $$("[data-topic]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const key = b.getAttribute("data-topic");
      if (!TOPIC_BY_KEY[key]) return;
      setHash("#" + key);
    }));

    $$("[data-nav-home]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      if (!$("#bookingPage").hidden) closeBooking(true);
      pendingPushY = 0;
      setHash(VIEW_HOME_HASH);
    }));

    $$("[data-back-home]").forEach((b) => b.addEventListener("click", () => {
      pendingPushY = homeLastScrollY;
      setHash(VIEW_HOME_HASH);
    }));

    window.addEventListener("hashchange", () => {
      if (ignoreHashChange) return;
      if (pushPending) { completePush(pushPending); return; }
      if (lastPushEcho && Date.now() < lastPushEcho.until && window.location.hash === lastPushEcho.hash) return;
      const p = { targetHash: window.location.hash, id: makeUid(), idx: curIdx + 1, handled: false };
      completePush(p);
    });
  }

  /* ========================================================================
     BOOT
     ======================================================================== */
  /* Mobile reliable sticky offsets — header/sticky bar height kabhi bhi wrap ho
     sake to view-bar aur body padding dynamic ro se adjust hote hain */
  function syncChromeHeights() {
    const header = $(".site-header"), sticky = $("#stickyBar");
    if (header) document.documentElement.style.setProperty("--header-h", Math.ceil(header.getBoundingClientRect().height) + "px");
    if (sticky) document.documentElement.style.setProperty("--sticky-h", Math.ceil(sticky.getBoundingClientRect().height) + "px");
  }
  syncChromeHeights();
  window.addEventListener("resize", syncChromeHeights, { passive: true });
  window.addEventListener("orientationchange", syncChromeHeights, { passive: true });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(syncChromeHeights);
    if ($(".site-header")) ro.observe($(".site-header"));
    if ($("#stickyBar")) ro.observe($("#stickyBar"));
  }

  /* Language switch — re-render dynamic lists only; preserve form inputs & japa count */
  window.addEventListener("kasp:lang", () => {
    renderServices();
    renderRashi();
    renderTabs();
    renderDates();
    renderSlots();
    const sel = $("#inService");
    if (sel) {
      const cur = sel.value || String(selectedService);
      sel.innerHTML = "";
      SERVICES.forEach((s, i) => {
        const opt = el("option", "", s.icon + "  " + svcDispName(s) + " — " + inr(s.price));
        opt.value = String(i);
        sel.append(opt);
      });
      sel.value = cur;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (activeTopic && TOPIC_BY_KEY[activeTopic]) {
      const tp = $("#topicPage");
      const y = tp ? tp.scrollTop : 0;
      renderTopic(TOPIC_BY_KEY[activeTopic]);
      if (tp) tp.scrollTop = y;
    }
    $$("[data-view-title]").forEach((n) => { n.textContent = currentView === "home" ? "" : t("view_" + currentView); });
    if (lastNumCalc) paintNumResult(false);
    if (refreshReviewsFn) refreshReviewsFn();
    if (refreshShivirStaticFn) refreshShivirStaticFn();
    if (lastBooking && $("#summaryRef")) $("#summaryRef").textContent = t("refPrefix") + lastBooking.ref;
  });

  renderServices();
  renderRashi();
  renderTabs();
  initMulank();
  initJapa();
  initBooking();
  initReviews();
  initShivir();
  initNavigation();
  handleHash(true);
  observeReveals();

  // WhatsApp floating / sticky links with source greeting
  const greeting = "ॐ काली, मुझे " + C.name + " में परामर्श बुक करना है।";
  $("#stickyWa").href = waLink(greeting);
  $("#waFloat").href = waLink(greeting);
  const telLink = $('.sticky-bar a[href^="tel:"]');
  if (telLink) telLink.href = "tel:+" + testWa;
  const phoneDisplay = testWa === C.whatsapp ? C.phoneDisplay : "+" + testWa;
  $$("[data-phone]").forEach((node) => { node.textContent = phoneDisplay; });
  if (testWa !== C.whatsapp) {
    console.info("[KASP] WhatsApp test mode → +" + testWa);
    showToast("Test mode · WhatsApp विवरण +" + testWa + " पर जाएगा");
  }
})();
