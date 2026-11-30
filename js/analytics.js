/* ==========================================================================
   Shramshakti Enterprises — analytics loader
   1. Paste your IDs below (only fill the ones you use).
   2. Nothing loads until the visitor accepts analytics cookies.
   Events fired by script.js: generate_lead, click_call, click_contact, faq_open
   ========================================================================== */
window.SHRAMSHAKTI_TRACKING = {
  // GA4 (G-PJMKQPWKJE) is loaded by the GTM container below, so ga4 stays
  // empty here - filling it would send a second pageview per visit.
  ga4: "",
  // GTM and the Meta Pixel are now inline in <head> on every page (see
  // tools/site_layout.py HEAD_TAGS) so Google's tag checker finds them on a
  // cold fetch. Leave these empty - injecting them again would double-fire.
  gtm: "",
  gtmExtra: [],
  metaPixel: "",
  googleAds: "",
  requireConsent: true, // set false if you do not want the cookie banner
  consentDays: 180
};

(function () {
  "use strict";

  var config = window.SHRAMSHAKTI_TRACKING || {};
  var STORAGE_KEY = "ss-analytics-consent";
  var state = { loaded: false, queue: [] };
  var banner;

  /* ---------------------------------------------------------- storage */
  function readConsent() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.value !== "granted") return null;
      var age = (Date.now() - parsed.at) / 86400000;
      if (age > (config.consentDays || 180)) return null;
      return "granted";
    } catch (error) {
      return null;
    }
  }

  function writeConsent(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ value: value, at: Date.now() }));
    } catch (error) { /* private mode: ignore */ }
  }

  function clearConsent() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (error) { /* ignore */ }
  }

  /* ------------------------------------------------------------ loaders */
  function loadGtm(id) {
    if (!id) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
    document.head.appendChild(script);
  }

  // A page can host more than one container. The first one owns the
  // dataLayer bootstrap above; the rest just get their script injected.
  function loadGtmContainers(primary, extra) {
    loadGtm(primary);
    (extra || []).forEach(function (id) {
      if (!id || id === primary) return;
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
      document.head.appendChild(script);
    });
  }

  function loadGa4(id, adsId) {
    if (!id && !adsId) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());

    var first = id || adsId;
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(first);
    document.head.appendChild(script);

    var base = { anonymize_ip: true, transport_type: "beacon" };
    if (id) window.gtag("config", id, base);
    if (adsId) window.gtag("config", adsId, base);
  }

  function loadMetaPixel(id) {
    if (!id) return;
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

    window.fbq("init", id);
    window.fbq("track", "PageView");
  }

  function loadTags() {
    if (state.loaded) return;
    state.loaded = true;
    loadGtmContainers(config.gtm, config.gtmExtra);
    loadGa4(config.ga4, config.googleAds);
    loadMetaPixel(config.metaPixel);
    state.queue.forEach(function (call) { dispatch(call[0], call[1]); });
    state.queue = [];
  }

  /* ------------------------------------------------------------- events */
  var META_STANDARD = {
    generate_lead: "Lead",
    click_call: "Contact",
    click_contact: "Contact",
    quote_request: "Lead"
  };

  function dispatch(name, params) {
    params = params || {};
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, params));
    if (typeof window.gtag === "function") window.gtag("event", name, params);
    if (typeof window.fbq === "function") {
      var standard = META_STANDARD[name];
      if (standard) window.fbq("track", standard, params);
      else window.fbq("trackCustom", name, params);
    }
  }

  window.ssTrack = function (name, params) {
    if (!name) return;
    if (!state.loaded) {
      state.queue.push([name, params]);
      return;
    }
    dispatch(name, params);
  };

  /* -------------------------------------------------------------- banner */
  function buildBanner() {
    var bar = document.createElement("div");
    bar.className = "cookie-bar";
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Cookie preferences");
    bar.innerHTML =
      '<p>We use cookies to see which pages help visitors and to measure our ads. ' +
      'You can accept or decline. <a href="privacy-policy.html">Read our privacy policy</a>.</p>' +
      '<div class="cookie-bar__actions">' +
      '<button type="button" class="btn btn--ghost-light" data-consent="denied">Decline</button>' +
      '<button type="button" class="btn btn--primary" data-consent="granted">Accept</button>' +
      "</div>";
    document.body.appendChild(bar);

    bar.addEventListener("click", function (event) {
      var button = event.target.closest("[data-consent]");
      if (!button) return;
      var value = button.getAttribute("data-consent");
      writeConsent(value);
      bar.classList.remove("is-visible");
      document.body.classList.remove("has-cookie");
      if (value === "granted") loadTags();
    });

    return bar;
  }

  function showBanner() {
    banner = banner || buildBanner();
    banner.classList.add("is-visible");
    document.body.classList.add("has-cookie");
  }

  /* ------------------------------------------------------------ bootstrap */
  function init() {
    var consent = readConsent();

    if (!config.requireConsent) {
      loadTags();
    } else if (consent === "granted") {
      loadTags();
    } else {
      showBanner();
    }

    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-consent-settings]");
      if (!link) return;
      event.preventDefault();
      clearConsent();
      showBanner();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
