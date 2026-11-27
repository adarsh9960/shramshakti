/* Shramshakti Enterprises — site behaviour (no dependencies) */
(function () {
  "use strict";

  /* ======================================================================
     EDIT ME: contact + social configuration used by the floating buttons.
     Leave instagram / facebook empty and that button stays hidden.
     ====================================================================== */
  var CONFIG = {
    phone: "7208022622",
    whatsapp: "917208022622",
    email: "info@theshramshakti.com",
    instagram: "https://www.instagram.com/shramshakti",                        // e.g. "https://www.instagram.com/yourhandle"
    facebook: "https://www.facebook.com/shramshakti01",                         // e.g. "https://www.facebook.com/yourpage"
    autoOpenDelay: 12000,                 // ms before the enquiry form pops up
    autoOpenCooldownDays: 7               // silence after a dismissal, in days
  };

  /* ------------------------------------------- boot skeleton + image loading */
  var boot = document.getElementById("boot");
  if (boot) {
    var hideBoot = function () {
      if (boot.classList.contains("is-done")) return;
      boot.classList.add("is-done");
      window.setTimeout(function () {
        if (boot.parentNode) boot.parentNode.removeChild(boot);
      }, 320);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { window.setTimeout(hideBoot, 50); });
    } else {
      window.setTimeout(hideBoot, 50);
    }
    window.addEventListener("load", hideBoot, { once: true });
    window.setTimeout(hideBoot, 1400);   // never let it outstay its welcome
  }

  Array.prototype.forEach.call(document.querySelectorAll("img"), function (img) {
    var shell = img.closest(".split__media");
    var reveal = function () {
      img.classList.add("is-loaded");
      if (shell) shell.classList.add("is-loaded");
    };
    if (img.complete && img.naturalWidth) { reveal(); return; }
    img.addEventListener("load", reveal, { once: true });
    img.addEventListener("error", reveal, { once: true });
  });

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LEAD_KEY = "ss-lead-submitted";
  var DISMISS_KEY = "ss-lead-dismissed";

  /* ------------------------------------------------------------- header */
  var header = document.querySelector(".site-header");

  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------------------------------------------------------- mobile nav */
  var toggle = document.querySelector(".menu-toggle");
  var panel = document.querySelector(".mobile-panel");

  function closePanel() {
    if (!panel || !toggle) return;
    panel.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  if (toggle && panel) {
    toggle.addEventListener("click", function () {
      var open = panel.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    });

    panel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closePanel);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closePanel();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 940) closePanel();
    });
  }

  /* ----------------------------------------------------- reveal on scroll */
  /* Blocks that slide up one by one. Anything already carrying .reveal keeps it;
     the rest are tagged here and given a stagger delay inside their own row. */
  var RISE_GROUPS = [
    ".hero__copy > *",
    ".hero__visual",
    ".benefits__grid",
    ".section-head",
    ".card-grid > *",
    ".sector-grid > *",
    ".steps > *",
    ".testimonial-grid > *",
    ".stats > *",
    ".split > *",
    ".panel-card",
    ".form-card",
    ".table-wrap",
    ".faq details",
    ".footer-main > *"
  ];

  var groupCounts = new Map();

  RISE_GROUPS.forEach(function (selector) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (node) {
      if (node.dataset.rise === "1") return;
      node.dataset.rise = "1";
      node.classList.add("reveal");

      var parent = node.parentElement || document.body;
      var index = groupCounts.get(parent) || 0;
      groupCounts.set(parent, index + 1);
      node.style.setProperty("--rise-delay", Math.min(index * 0.09, 0.45).toFixed(2) + "s");
    });
  });

  var revealItems = document.querySelectorAll(".reveal");

  if (!reduceMotion && "IntersectionObserver" in window && revealItems.length) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealItems.forEach(function (item) { revealObserver.observe(item); });
  } else {
    revealItems.forEach(function (item) { item.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------- tracking */
  function track(name, params) {
    if (typeof window.ssTrack === "function") {
      window.ssTrack(name, params || {});
    }
  }

  /* ------------------------------------------------------------- storage */
  function readStore(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStore(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }
  function hasSubmitted() {
    return readStore(LEAD_KEY) === "1";
  }
  function dismissedRecently() {
    var raw = readStore(DISMISS_KEY);
    if (!raw) return false;
    var age = (Date.now() - Number(raw)) / 86400000;
    return !isNaN(age) && age < CONFIG.autoOpenCooldownDays;
  }

  /* -------------------------------------------------------------- social */
  var insta = document.querySelector('[data-social="instagram"]');
  if (insta) {
    if (CONFIG.instagram) insta.setAttribute("href", CONFIG.instagram);
    else console.info("[site] Instagram floater points at instagram.com — set CONFIG.instagram in script.js to your profile URL.");
  }
  var fbLink = document.querySelector('[data-social="facebook"]');
  if (fbLink) {
    if (CONFIG.facebook) fbLink.setAttribute("href", CONFIG.facebook);
    else fbLink.hidden = true;
  }

  document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
    link.addEventListener("click", function () { track("click_call", { link_text: link.innerText.trim() }); });
  });
  document.querySelectorAll('a[href^="mailto:"], a[href*="wa.me"]').forEach(function (link) {
    link.addEventListener("click", function () { track("click_contact", { link_url: link.getAttribute("href") }); });
  });

  /* ---------------------------------------------------------------- modal */
  var modal = document.getElementById("enquiry-modal");
  var lastFocus = null;
  var autoTimer = null;

  function focusables() {
    if (!modal) return [];
    return Array.prototype.slice.call(
      modal.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null; });
  }

  function openModal(source) {
    if (!modal || modal.classList.contains("is-open")) return;
    lastFocus = document.activeElement;
    modal.classList.add("is-open");
    modal.removeAttribute("hidden");
    document.body.classList.add("modal-open");
    if (autoTimer) { window.clearTimeout(autoTimer); autoTimer = null; }
    var first = modal.querySelector("input, select, textarea");
    window.setTimeout(function () { if (first) first.focus(); }, 90);
    track("form_modal_open", { source: source || "unknown" });
  }

  function closeModal(reason) {
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("hidden", "");
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (reason === "dismiss") writeStore(DISMISS_KEY, String(Date.now()));
    track("form_modal_close", { reason: reason || "user" });
  }

  if (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target.closest("[data-close-form]")) closeModal("dismiss");
    });

    document.addEventListener("keydown", function (event) {
      if (!modal.classList.contains("is-open")) return;
      if (event.key === "Escape") { closeModal("dismiss"); return; }
      if (event.key !== "Tab") return;
      var items = focusables();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    });

    document.querySelectorAll("[data-open-form]").forEach(function (button) {
      button.addEventListener("click", function () { openModal(button.getAttribute("data-source") || "button"); });
    });

    /* #form (hash) or ?form (query) opens the form straight away */
    var wantsForm = window.location.hash === "#form" ||
      new URLSearchParams(window.location.search).has("form");
    if (wantsForm) {
      window.setTimeout(function () { openModal("url"); }, 400);
    } else if (!hasSubmitted() && !dismissedRecently()) {
      autoTimer = window.setTimeout(function () { openModal("auto"); }, CONFIG.autoOpenDelay);
      var exitArmed = true;
      document.addEventListener("mouseout", function (event) {
        if (!exitArmed || event.relatedTarget || event.clientY > 8) return;
        exitArmed = false;
        openModal("exit-intent");
      });
    }

    /* any later link to #form (including in-page links) opens the form too */
    window.addEventListener("hashchange", function () {
      if (window.location.hash === "#form") openModal("url");
    });
  }

  /* ---------------------------------------- form.js owns submission to Sheets */
  document.addEventListener("ss:lead-submitted", function () {
    writeStore(LEAD_KEY, "1");
    if (modal && modal.classList.contains("is-open")) {
      window.setTimeout(function () { closeModal("submitted"); }, 1400);
    }
  });

  /* ------------------------------------------------------------ misc bits */
  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  /* ------------------------------------------------ review ticker (one at a time) */
  var ticker = document.querySelector("[data-ticker]");
  if (ticker) {
    var track = ticker.querySelector(".tst-ticker__track");
    var cards = Array.prototype.slice.call(track.children);
    var index = 0, step = 0, timer = null, paused = false;

    cards.forEach(function (card) { card.classList.remove("reveal", "is-in"); });

    var measure = function () {
      var tallest = 0;
      cards.forEach(function (card) { tallest = Math.max(tallest, card.offsetHeight); });
      if (!tallest) return;
      ticker.style.setProperty("--tst-h", tallest + "px");
      var styles = window.getComputedStyle(track);
      var gap = parseFloat(styles.rowGap || styles.gap) || 0;
      step = tallest + gap;
      track.style.transition = "none";
      track.style.transform = "translate3d(0," + (-index * step) + "px,0)";
      void track.offsetHeight;
      track.style.transition = "";
    };

    cards.forEach(function (card) {                       // clones keep the loop seamless
      var clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      Array.prototype.forEach.call(clone.querySelectorAll("a, button, img"), function (el) {
        if (el.tagName !== "IMG") el.tabIndex = -1;
        if (el.tagName === "IMG") el.alt = "";
      });
      track.appendChild(clone);
    });

    var dotsBox = document.querySelector("[data-ticker-dots]");
    var dots = [];

    var markDots = function (active) {
      dots.forEach(function (dot, i) {
        dot.setAttribute("aria-selected", String(i === active));
        dot.tabIndex = i === active ? 0 : -1;
      });
    };

    var advance = function () {
      index += 1;
      track.style.transform = "translate3d(0," + (-index * step) + "px,0)";
      markDots(index % cards.length);
    };

    var jumpTo = function (target) {
      index = target;
      track.style.transform = "translate3d(0," + (-index * step) + "px,0)";
      markDots(index);
    };

    if (dotsBox) {
      dotsBox.setAttribute("role", "tablist");
      dotsBox.setAttribute("aria-label", "Choose a review");
      cards.forEach(function (card, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "tst-ticker__dot";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", "Review " + (i + 1) + " of " + cards.length);
        dot.addEventListener("click", function () { jumpTo(i); });
        dotsBox.appendChild(dot);
        dots.push(dot);
      });
      markDots(0);
    }

    track.addEventListener("transitionend", function (event) {
      if (event.propertyName !== "transform" || index < cards.length) return;
      track.style.transition = "none";                    // snap back, invisible to the eye
      index = 0;
      markDots(0);
      track.style.transform = "translate3d(0,0,0)";
      void track.offsetHeight;
      track.style.transition = "";
    });

    var startTicker = function () {
      if (reduceMotion || timer) return;
      ticker.classList.add("is-ready");
      timer = window.setInterval(function () {
        if (!paused && !document.hidden) advance();
      }, 4200);
    };
    var stopTicker = function () {
      if (!timer) return;
      window.clearInterval(timer);
      timer = null;
    };

    measure();
    window.addEventListener("load", measure);
    window.addEventListener("resize", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.setTimeout(measure, 800);

    ticker.addEventListener("mouseenter", function () { paused = true; });
    ticker.addEventListener("mouseleave", function () { paused = false; });
    ticker.addEventListener("focusin", function () { paused = true; });
    ticker.addEventListener("focusout", function () { paused = false; });

    var sync = function () {
      var box = ticker.getBoundingClientRect();
      if (box.bottom > 80 && box.top < window.innerHeight - 80) startTicker();
      else stopTicker();
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
  }

  /* the quick-inquiry tab would sit on top of footer links — park it there */
  var siteFooter = document.querySelector(".site-footer");
  if (siteFooter && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        document.body.classList.toggle("at-footer", entry.isIntersecting);
      });
    }, { threshold: 0.08 }).observe(siteFooter);
  }

  /* ------------------------------------------- never leave content unrevealed */
  var revealPast = function () {
    var limit = window.scrollY + window.innerHeight * 1.06;
    Array.prototype.forEach.call(document.querySelectorAll(".reveal:not(.is-in)"), function (el) {
      if (el.getBoundingClientRect().top + window.scrollY < limit) el.classList.add("is-in");
    });
  };
  window.addEventListener("load", revealPast);
  window.addEventListener("hashchange", function () { window.setTimeout(revealPast, 450); });
  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest('a[href*="#"]') : null;
    if (link) window.setTimeout(revealPast, 650);
  });

  var faqItems = document.querySelectorAll(".faq details");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
      track("faq_open", { question: item.querySelector("summary").innerText.trim().slice(0, 80) });
    });
  });
})();
