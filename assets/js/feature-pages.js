(function () {
  "use strict";
  var sc = document.getElementById("featIconScroll");
  var ar = document.getElementById("featIconArrow");
  if (sc && ar) {
    var updateArrow = function () {
      var atEnd = (sc.scrollLeft + sc.clientWidth) >= (sc.scrollWidth - 12);
      var noScroll = sc.scrollWidth <= sc.clientWidth + 12;
      ar.hidden = atEnd || noScroll;
    };
    ar.addEventListener("click", function () {
      sc.scrollBy({ left: Math.max(220, sc.clientWidth * 0.72), behavior: "smooth" });
      setTimeout(updateArrow, 380);
    });
    sc.addEventListener("scroll", updateArrow, { passive: true });
    window.addEventListener("resize", updateArrow);
    setTimeout(updateArrow, 200);
    setTimeout(updateArrow, 900);
  }

  function applyFeatureChrome() {
    var I = window.KASP && window.KASP.i18n;
    var en = !!(I && I.lang === "en");
    if (document.body.classList.contains("f-standalone-page")) {
      var C = (window.KASP && window.KASP.CONFIG) || { whatsapp: "917568567131", name: "Kaali Astro Spiritual Sadhna Peeth" };
      // WhatsApp message sent to Gurudev stays in Hindi for consistency
      var msg = "ॐ काली, मुझे " + C.name + " में परामर्श बुक करना है।";
      if (en) msg += " (Language: English)";
      var href = "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg);
      var sticky = document.getElementById("stickyWa");
      if (sticky) sticky.href = href;
      var fl = document.getElementById("waFloat");
      if (fl) {
        fl.href = href;
        fl.textContent = I ? I.t("waFloat") : fl.textContent;
        fl.setAttribute("aria-label", I ? I.t("waFloat") : "WhatsApp");
      }
      document.querySelectorAll("[data-phone]").forEach(function (n) {
        n.textContent = "+91 " + C.whatsapp.replace(/\D/g, "").slice(-10);
      });
    }
    if (window.KASP && window.KASP.i18n) window.KASP.i18n.localizeLinks();
  }

  window.addEventListener("kasp:lang", applyFeatureChrome);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyFeatureChrome);
  else applyFeatureChrome();
})();
