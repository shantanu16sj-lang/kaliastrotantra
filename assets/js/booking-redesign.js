/* Appointment page redesign — single clean pass, works with app.js form logic */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var SERVICES = [
    { icon: "☸", bg: "linear-gradient(145deg,#ff9a3c,#e65100)", name: "कुंडली विश्लेषण", fee: "₹1300", line: "ग्रह, दशा और दोष से राजयोग का मार्ग" },
    { icon: "🔱", bg: "linear-gradient(145deg,#9b59d0,#5e1a8a)", name: "तंत्र परामर्श", fee: "₹1700", line: "माँ काली साधना व तंत्र उपाय का मार्गदर्शन" },
    { icon: "🪔", bg: "linear-gradient(145deg,#ff6fa5,#c2185b)", name: "Spiritual Counselling", fee: "₹2100", line: "मानसिक तनाव व जीवन उलझन में शांति का मार्ग" },
    { icon: "☸🔱", bg: "linear-gradient(145deg,#42a5f5,#0d47a1)", name: "तंत्र + कुंडली", fee: "₹2300", line: "कुंडली देखकर तंत्र उपाय सहित पूरा मार्ग" },
    { icon: "👁", bg: "linear-gradient(145deg,#283593,#0a1030)", name: "Paranormal परामर्श", fee: "₹2700", line: "अज्ञात भय व नकारात्मक ऊर्जा पर परामर्श" },
    { icon: "🪷", bg: "linear-gradient(145deg,#43c465,#146b32)", name: "आध्यात्मिक परामर्श", fee: "₹501", line: "साधना व आध्यात्मिक प्रश्नों का सरल मार्ग" }
  ];

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function wrapOf(node) {
    if (!node) return null;
    return node.closest(".field") || node.parentElement;
  }

  function setLabel(id, text) {
    var i = $(id);
    if (!i) return;
    var w = wrapOf(i);
    var l = w ? w.querySelector("label") : null;
    if (l) l.textContent = text;
  }

  function section(num, title, extra) {
    var s = el("section", "bk-sec" + (extra ? " " + extra : ""));
    s.appendChild(el("h3", "", "<span class='bk-num'>" + num + "</span> " + title));
    return s;
  }

  function matchService(opt) {
    var t = (opt.textContent + " " + opt.value).replace(/,/g, "");
    var fees = ["1300", "1700", "2100", "2300", "2700", "501"];
    for (var i = 0; i < fees.length; i++) if (t.indexOf(fees[i]) > -1) return SERVICES[i];
    return null;
  }

  function optHtml(s) {
    return "<span class='bk-ico' style='background:" + s.bg + "'>" + s.icon + "</span>" +
      "<span class='bk-opt-main'><span class='bk-opt-name'>" + s.name + "</span>" +
      "<span class='bk-opt-line'>" + s.line + "</span></span>" +
      "<span class='bk-opt-fee'>" + s.fee + "</span>";
  }

  function buildDropdown(sel, host) {
    var dd = el("div", "bk-dd");
    var btn = el("button", "bk-dd-btn");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    var list = el("div", "bk-dd-list");
    list.hidden = true;
    var items = [];
    Array.prototype.forEach.call(sel.options, function (opt) {
      var s = matchService(opt);
      if (!s) return;
      items.push({ opt: opt, s: s });
      var b = el("button", "bk-dd-opt", optHtml(s));
      b.type = "button";
      b.addEventListener("click", function () {
        sel.value = opt.value;
        sel.dispatchEvent(new Event("input", { bubbles: true }));
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        list.hidden = true;
        btn.setAttribute("aria-expanded", "false");
        render();
      });
      list.appendChild(b);
    });
    function render() {
      var cur = items[0];
      items.forEach(function (it, i) {
        var on = it.opt.value === sel.value;
        if (list.children[i]) list.children[i].classList.toggle("bk-sel", on);
        if (on) cur = it;
      });
      if (cur) btn.innerHTML = optHtml(cur.s) + "<span class='bk-chev'>▾</span>";
    }
    btn.addEventListener("click", function () {
      list.hidden = !list.hidden;
      btn.setAttribute("aria-expanded", String(!list.hidden));
    });
    sel.addEventListener("change", render);
    dd.appendChild(btn);
    dd.appendChild(list);
    host.appendChild(dd);
    render();
  }

  function lockInit(page) {
    var savedY = null;
    function apply() {
      if (!page.hidden) {
        if (savedY === null) savedY = window.scrollY || 0;
        document.documentElement.classList.add("bk-lock");
        document.body.classList.add("bk-lock");
        document.body.style.top = (-savedY) + "px";
      } else {
        document.documentElement.classList.remove("bk-lock");
        document.body.classList.remove("bk-lock");
        document.body.style.top = "";
        if (savedY !== null) {
          window.scrollTo(0, savedY);
          savedY = null;
        }
      }
    }
    new MutationObserver(apply).observe(page, { attributes: true, attributeFilter: ["hidden"] });
    apply();
  }

  function init() {
    var page = $("bookingPage");
    if (!page || page.dataset.bkDone) return;
    var form = $("bookingForm") || page.querySelector("form");
    if (!form) return;
    page.dataset.bkDone = "1";

    var wrap = el("div", "bk-wrap");
    wrap.appendChild(el("div", "bk-head", "<div class='bk-om'>ॐ काली</div><div class='bk-title'>परामर्श Appointment</div><div class='bk-sub'>Kaali Astro Spiritual Sadhna Peeth</div>"));

    var s1 = section(1, "आपकी जानकारी"), s2 = section(2, "परामर्श चुनिए"),
        s3 = section(3, "आपकी समस्या"), s4 = section(4, "तिथि चुनिए"),
        s5 = section(5, "समय चुनिए"), s6 = section(6, "Payment — दक्षिणा", "bk-pay");

    ["inName", "inPhone", "inDob", "inTob", "inPlace"].forEach(function (id) {
      var w = wrapOf($(id));
      if (w) { w.style.display = ""; s1.appendChild(w); }
    });
    setLabel("inName", "पूरा नाम *");
    setLabel("inPhone", "WhatsApp नंबर *");
    setLabel("inDob", "जन्म तिथि *");
    setLabel("inTob", "जन्म समय");
    setLabel("inPlace", "जन्म स्थान");

    var sel = $("inService");
    if (sel) {
      var sw = wrapOf(sel);
      if (sw) sw.style.display = "none";
      s2.appendChild(sel);
      sel.classList.add("bk-service-select");
      buildDropdown(sel, s2);
    }

    var pw = wrapOf($("inProblem"));
    if (pw) { pw.style.display = ""; s3.appendChild(pw); }
    setLabel("inProblem", "अपनी समस्या लिखिए");

    var dg = $("dateRow") || $("dateGrid");
    if (dg) {
      var dw = dg.parentElement;
      s4.appendChild(dg);
      if (dw && dw.classList.contains("field")) {
        var dl = dw.querySelector("label");
        if (dl) dl.style.display = "none";
        dw.style.background = "transparent";
        dw.style.border = "0";
        dw.style.padding = "0";
        dw.appendChild(dg);
        s4.appendChild(dw);
      }
    }
    var sg = $("slotGrid");
    if (sg) s5.appendChild(sg);

    var upi = $("upiFormBox") || page.querySelector(".upi-box");
    if (upi) s6.appendChild(upi);
    var utr = $("inUtr");
    if (utr) {
      var uw = utr.closest(".field") || utr.parentElement;
      s6.appendChild(uw);
    }

    [s1, s2, s3, s4, s5, s6].forEach(function (s) { wrap.appendChild(s); });

    var book = form.querySelector("button[type='submit'], .submit-btn") || $("bookNowBtn");
    if (book) {
      book.textContent = "Book Now";
      book.id = "bookNowBtn";
      wrap.appendChild(book);
    }
    var note = page.querySelector(".booking-disclaimer, .booking-note");
    if (note) { note.style.display = "block"; wrap.appendChild(note); }

    // Hide leftover fieldsets / head inside the form, keep .bk-wrap as the visible form body
    form.insertBefore(wrap, form.firstChild);
    Array.prototype.forEach.call(form.children, function (c) {
      if (c !== wrap) c.style.display = "none";
    });
    var head = page.querySelector(".booking-head");
    if (head) head.style.display = "none";

    // Make back button clearly visible at the top of booking page
    var back = $("bookingBack");
    if (back && back.parentElement && !back.parentElement.classList.contains("bk-top")) {
      var topBar = el("div", "bk-top");
      back.parentElement.insertBefore(topBar, back);
      topBar.appendChild(back);
      page.querySelector(".booking-wrap").insertBefore(topBar, wrap.parentElement);
      back.classList.add("gold-back-pill");
    }

    lockInit(page);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
