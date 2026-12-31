/* ==========================================================================
   Kaali Astro Spiritual Sadhna Peeth — Google Sheets / Apps Script bridge
   Appointments, Actions, Shivir Registrations, Payments, Traffic auto-save.
   CONFIG.SHEETS.url खाली होने पर कुछ भी नहीं भेजा जाता (और site सामान्य चलती है)।
   ========================================================================== */
(function () {
  "use strict";

  const K = (window.KASP = window.KASP || {});
  const C = K.CONFIG;

  const PORTALS = {
    insta: "Instagram", instagram: "Instagram", ig: "Instagram",
    yt: "YouTube", youtube: "YouTube",
    fb: "Facebook", facebook: "Facebook", m: "Facebook",
    wa: "WhatsApp", whatsapp: "WhatsApp",
    google: "Google", g: "Google", search: "Google"
  };

  function portalFromText(text) {
    if (!text) return "";
    const s = String(text).toLowerCase();
    for (const key in PORTALS) {
      if (s === key || s.includes(key)) return PORTALS[key];
    }
    return "";
  }

  function portalFromReferrer(ref) {
    if (!ref) return "";
    try {
      const host = new URL(ref).hostname.toLowerCase();
      if (host.includes("instagram")) return "Instagram";
      if (host.includes("youtube") || host.includes("youtu.be")) return "YouTube";
      if (host.includes("facebook") || host.includes("fb.com") || host.includes("m.me")) return "Facebook";
      if (host.includes("whatsapp") || host.includes("wa.me")) return "WhatsApp";
      if (host.includes("google")) return "Google";
      return "Referral: " + host.replace(/^www\./, "");
    } catch (e) { return ""; }
  }

  function portalInfo() {
    const p = new URLSearchParams(window.location.search);
    const src = p.get("src") || p.get("utm_source") || "";
    const ref = document.referrer || "";
    let portal = portalFromText(src) || portalFromReferrer(ref);
    if (!portal) {
      try { portal = sessionStorage.getItem("kasp_portal") || ""; } catch (e) {}
    }
    if (!portal) portal = "Direct";
    return {
      portal,
      src,
      utmSource: p.get("utm_source") || "",
      utmMedium: p.get("utm_medium") || "",
      utmCampaign: p.get("utm_campaign") || "",
      referrer: ref
    };
  }

  function sessionId() {
    let sid = "";
    try { sid = sessionStorage.getItem("kasp_sid") || ""; } catch (e) {}
    if (!sid) {
      const arr = new Uint32Array(4);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr);
      else for (let i = 0; i < 4; i++) arr[i] = Math.floor(Math.random() * 1e9);
      sid = "S" + Date.now().toString(36) + "-" + Array.from(arr, (n) => n.toString(36)).join("").slice(0, 10);
      try { sessionStorage.setItem("kasp_sid", sid); } catch (e) {}
    }
    try { sessionStorage.setItem("kasp_portal", portal); } catch (e) {}
    return sid;
  }

  const portal = portalInfo().portal;

  function configured() {
    return /^https:\/\/script\.googleusercontent\.com\/macros\/s\/.+\/exec$/i
      .test((C.SHEETS && C.SHEETS.url || "").trim()) ||
      /^https:\/\/script\.google\.com\/.+\/exec$/i.test((C.SHEETS && C.SHEETS.url || "").trim());
  }

  /* no-cors + text/plain: Apps Script Web App redirect के साथ browser me reliably चलता है */
  function send(type, payload) {
    if (!configured()) return false;
    const data = Object.assign({}, payload || {}, {
      type,
      token: (C.SHEETS && C.SHEETS.token) || "",
      sid: sessionId(),
      ts: new Date().toISOString(),
      portal
    });
    try {
      fetch(C.SHEETS.url.trim(), {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(data),
        keepalive: true
      }).catch(() => {});
      return true;
    } catch (e) { return false; }
  }

  function device() {
    return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "Mobile" : "Desktop";
  }

  K.Sheets = {
    configured,
    portalInfo,
    sessionId,
    send,
    logTraffic(event, extra) {
      const info = portalInfo();
      return send("traffic", Object.assign({
        event: event || "pageview",
        landing: location.pathname + location.hash,
        device: device(),
        viewport: window.innerWidth + "x" + window.innerHeight,
        src: info.src,
        utmSource: info.utmSource,
        utmMedium: info.utmMedium,
        utmCampaign: info.utmCampaign,
        referrer: info.referrer
      }, extra || {}));
    },
    logBooking(rec) {
      const sent = send("booking", rec);
      if (sent) send("action", {
        ref: rec.ref,
        actor: "Website",
        action: "Booking Submitted",
        note: rec.service + " · " + rec.date + " " + rec.slot
      });
      return sent;
    },
    logAction(rec) { return send("action", rec); },
    logShivir(rec) {
      const sent = send("shivir", rec);
      if (sent) send("action", {
        ref: rec.ref || "",
        actor: "Website",
        action: "Shivir Registered",
        note: rec.shivir + " · Arrival " + rec.arrivalDate
      });
      return sent;
    },
        logPayment(rec) {
      const sent = send("payment", rec);
      if (sent) send("action", {
        ref: rec.ref || "",
        actor: "Devotee",
        action: "Payment Declared",
        note: inrSafe(rec.amount) + " · UTR " + (rec.utr || "-") + (rec.screenshot ? " · Screenshot Drive" : "")
      });
      return sent;
    },
    /* Payment screenshot ko Apps Script (Google Drive) par upload karta hai — base64 JSON */
    async uploadScreenshot(rec) {
      if (!configured()) return { ok: false, error: "not_configured" };
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 30000) : null;
        const res = await fetch(C.SHEETS.url.trim(), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(Object.assign({}, rec || {}, {
            type: "screenshotUpload",
            token: (C.SHEETS && C.SHEETS.token) || "",
            sid: sessionId(),
            ts: new Date().toISOString(),
            portal: portal
          })),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (timer) clearTimeout(timer);
        const text = await res.text();
        const json = JSON.parse(text);
        return json && json.ok ? json : { ok: false, error: (json && json.error) || "upload_failed" };
      } catch (e) {
        return { ok: false, error: String((e && e.message) || e || "upload_error") };
      }
    },
    logReview(rec) {
      return send("review", rec);
    }  };

  function inrSafe(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }

  /* Session me ek baar pageview traffic event */
  function initTraffic() {
    let done = false;
    try { done = sessionStorage.getItem("kasp_traffic_sent") === "1"; } catch (e) {}
    if (done) return;
    if (K.Sheets.logTraffic("pageview")) {
      try { sessionStorage.setItem("kasp_traffic_sent", "1"); } catch (e) {}
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initTraffic);
  else initTraffic();
})();
