/* ==========================================================================
   Kaali Astro — Bilingual engine (Hindi default, English under /en/ or ?lang=en)
   - Single HTML source per page (no duplicated HTML files)
   - Preserves form inputs, japa count and SPA hash router state
   - Canonical, hreflang, <html lang>, meta & internal links stay in sync
   ========================================================================== */
(function () {
  "use strict";
  window.KASP = window.KASP || {};
  const DICT = window.KASP_DICT || { hi: {}, en: {} };
  const FEATURE_EN = window.KASP_FEATURE_EN || {};
  const ORIGIN = "https://www.kalisadhnapeeth.com";
  const LS_KEY = "kasp_lang";

  function detectPageKey() {
    if (document.getElementById("pgInside")) return "panchang";
    if (document.getElementById("uInside")) return "upay";
    if (document.getElementById("qInside")) return "vichar";
    if (document.getElementById("msInside")) return "man-samasya";
    if (document.getElementById("jInside")) return "mantra-jap";
    const p = location.pathname.toLowerCase();
    if (p.indexOf("dosh-rajyog") > -1) return "dosh-rajyog";
    if (p.indexOf("panchang") > -1) return "panchang";
    if (p.indexOf("upay") > -1) return "upay";
    if (p.indexOf("vichar") > -1) return "vichar";
    if (p.indexOf("man-samasya") > -1) return "man-samasya";
    if (p.indexOf("mantra-jap") > -1) return "mantra-jap";
    return "index";
  }

  const PAGE_KEY = detectPageKey();
  const FEATURE_STEMS = ["panchang", "upay", "vichar", "dosh-rajyog", "man-samasya", "mantra-jap"];

  function initialLang() {
    const path = location.pathname || "";
    if (/^\/en(\/|$)/i.test(path)) return "en";
    try {
      const q = new URLSearchParams(location.search).get("lang");
      if (q === "en" || q === "hi") return q;
    } catch (e) {}
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved === "en" || saved === "hi") return saved;
    } catch (e) {}
    return "hi";
  }

  let lang = initialLang();

  function t(key) {
    const table = DICT[lang] || {};
    if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    if (DICT.hi && Object.prototype.hasOwnProperty.call(DICT.hi, key)) return DICT.hi[key];
    return key;
  }

  function fmt(key, vars) {
    let s = t(key);
    Object.keys(vars || {}).forEach((k) => {
      s = s.split("{" + k + "}").join(String(vars[k]));
    });
    return s;
  }

  /* Clean /en/ URLs are used on production, vercel.app previews or when loaded from /en/.
     Sticky for the whole page session so toggling hi -> en keeps URL style consistent. */
  const IS_HOST_CLEAN = location.protocol !== "file:" && (
    /(^|\.)vercel\.app$/i.test(location.hostname || "") ||
    /(^|\.)kalisadhnapeeth\.com$/i.test(location.hostname || "") ||
    window.KASP_FORCE_CLEAN_URLS === true
  );
  const CLEAN_MODE = location.protocol !== "file:" && (
    IS_HOST_CLEAN || /^\/en(\/|$)/i.test(location.pathname || "")
  );
  function isCleanMode() {
    return CLEAN_MODE || IS_HOST_CLEAN;
  }

  function cleanUrlPath(l, pageKey) {
    if (pageKey === "index") return l === "en" ? "/en/" : "/";
    return l === "en" ? "/en/" + pageKey + ".html" : "/" + pageKey + ".html";
  }

  function seoUrl(l) {
    return ORIGIN + cleanUrlPath(l, PAGE_KEY);
  }

  function buildInPageHref(targetLang) {
    const u = new URL(location.href);
    const hash = u.hash || "";
    const q = new URLSearchParams(u.search);
    q.delete("lang");
    if (isCleanMode()) {
      const basePath = cleanUrlPath(targetLang, PAGE_KEY);
      const qs = q.toString();
      return basePath + (qs ? "?" + qs : "") + hash;
    }
    if (targetLang === "en") q.set("lang", "en");
    const file = PAGE_KEY === "index" ? (location.pathname.endsWith("index.html") ? "index.html" : "") : PAGE_KEY + ".html";
    const qs = q.toString();
    return (file || location.pathname) + (qs ? "?" + qs : "") + hash;
  }

  function applyStatic(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    scope.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    scope.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
    });
    scope.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
    scope.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      el.setAttribute("alt", t(el.getAttribute("data-i18n-alt")));
    });
    // Re-apply active state on all language buttons (including topic overlay ones)
    document.querySelectorAll(".lang-switch button[data-lang]").forEach((b) => {
      const on = b.getAttribute("data-lang") === lang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function setMetaAttr(selector, attr, val) {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, val);
  }

  function ensureHreflang(relLang, href) {
    let link = document.querySelector('link[rel="alternate"][hreflang="' + relLang + '"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "alternate";
      link.setAttribute("hreflang", relLang);
      document.head.appendChild(link);
    }
    link.href = href;
  }

  function applyMeta() {
    document.documentElement.setAttribute("lang", lang);
    document.title = t("meta_" + PAGE_KEY + "_title");
    const desc = t("meta_" + PAGE_KEY + "_desc");
    setMetaAttr('meta[name="description"]', "content", desc);
    setMetaAttr('meta[property="og:title"]', "content", document.title);
    setMetaAttr('meta[property="og:description"]', "content", desc);
    setMetaAttr('meta[name="twitter:title"]', "content", document.title);
    setMetaAttr('meta[name="twitter:description"]', "content", desc);
    const pageUrl = seoUrl(lang);
    setMetaAttr('meta[property="og:url"]', "content", pageUrl);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;
    ensureHreflang("hi", seoUrl("hi"));
    ensureHreflang("en", seoUrl("en"));
    ensureHreflang("x-default", seoUrl("hi"));
  }

  function localizeLinks() {
    document.querySelectorAll("a[href]").forEach((a) => {
      if (a.dataset.langManaged === "0") return; // explicit opt-out
      const raw = a.getAttribute("href") || "";
      if (!raw || raw[0] === "#" || /^(https?:|tel:|mailto:|upi:|javascript:)/i.test(raw)) return;
      let u;
      try { u = new URL(raw, location.href); } catch (e) { return; }
      if (u.origin !== location.origin && location.protocol !== "file:") return;
      let base = (u.pathname || "").split("/").pop();
      if (!base || base === "index.html") {
        if (u.pathname.indexOf("panchang.html") > -1) base = "panchang.html";
        else if (u.pathname.indexOf("upay.html") > -1) base = "upay.html";
        else if (u.pathname.indexOf("vichar.html") > -1) base = "vichar.html";
        else if (u.pathname.indexOf("dosh-rajyog.html") > -1) base = "dosh-rajyog.html";
        else if (u.pathname.indexOf("man-samasya.html") > -1) base = "man-samasya.html";
        else if (u.pathname.indexOf("mantra-jap.html") > -1) base = "mantra-jap.html";
      }
      const isIndex = base === "index.html" || base === "" || u.pathname.endsWith("/en") || u.pathname.endsWith("/en/");
      const stem = isIndex ? "index" : base.replace(/\.html$/, "");
      if (!isIndex && FEATURE_STEMS.indexOf(stem) === -1) return;

      const q = new URLSearchParams(u.search);
      q.delete("lang");
      const hash = u.hash || "";
      if (isCleanMode()) {
        const p = cleanUrlPath(lang, isIndex ? "index" : stem);
        const qs = q.toString();
        // On index page itself keep links relative where app.js intercepts them, else clean path
        a.setAttribute("href", p + (qs ? "?" + qs : "") + hash);
      } else {
        if (lang === "en") q.set("lang", "en");
        const rel = isIndex ? "index.html" : stem + ".html";
        const qs = q.toString();
        a.setAttribute("href", rel + (qs ? "?" + qs : "") + hash);
      }
    });
  }

  function injectSwitcher() {
    const header = document.querySelector(".site-header.hd-final") || document.querySelector(".site-header");
    if (header && !header.querySelector(".hd-topbar")) {
      const bar = document.createElement("div");
      bar.className = "hd-topbar";
      bar.innerHTML =
        '<span class="hd-topbar-note">ॐ काली आनंदम्</span>' +
        '<div class="lang-switch" role="group" aria-label="Language / भाषा">' +
          '<button type="button" data-lang="hi">हिन्दी</button>' +
          '<button type="button" data-lang="en">English</button>' +
        "</div>";
      header.insertBefore(bar, header.firstChild);
    }
    // Sticky offsets may need a refresh after topbar injection
    window.dispatchEvent(new Event("resize"));
  }

  function restorePhones() {
    // Preserve test-mode phone if app.js already filled data-phone elsewhere
    let phoneText = null;
    const existing = document.querySelector("[data-phone]");
    if (existing && existing.textContent.trim()) phoneText = existing.textContent.trim();
    document.querySelectorAll("[data-phone]").forEach((n) => {
      if (phoneText) n.textContent = phoneText;
    });
  }

  function applyAll() {
    applyStatic(document);
    applyMeta();
    localizeLinks();
    restorePhones();
  }

  function setLang(targetLang, opts) {
    targetLang = targetLang === "en" ? "en" : "hi";
    const opts2 = opts || {};
    lang = targetLang;
    api.lang = lang;
    try { localStorage.setItem(LS_KEY, lang); } catch (e) {}

    if (!opts2.skipUrl) {
      try {
        window.history.replaceState(window.history.state || null, "", buildInPageHref(lang));
      } catch (e) {}
    }

    applyAll();
    if (window.KASP) {
      try { window.dispatchEvent(new CustomEvent("kasp:lang", { detail: { lang: lang } })); } catch (e) {}
    }
  }

  const api = {
    lang: lang,
    pageKey: PAGE_KEY,
    isEn: function () { return lang === "en"; },
    t: t,
    fmt: fmt,
    feature: function (key) { return FEATURE_EN[key]; },
    apply: applyAll,
    applyStatic: applyStatic,
    localizeLinks: localizeLinks,
    setLang: setLang,
    seoUrl: seoUrl
  };
  window.KASP.i18n = api;
  // Global helper alias for inline scripts
  window.KASP.t = t;

  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".lang-switch button[data-lang]");
    if (!btn) return;
    e.preventDefault();
    setLang(btn.getAttribute("data-lang"));
  });

  function boot() {
    injectSwitcher();
    // If saved preference differs from URL path language on clean host, sync clean URL in place
    setLang(lang, { skipUrl: false });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
