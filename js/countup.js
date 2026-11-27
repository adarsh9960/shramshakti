/* ==========================================================================
   Count-up numbers
   Any number inside a stat, hero card, franchise card or table figure counts up
   when it scrolls into view: 2s delay, then 2–4s depending on how big it is.
   The markup keeps the final value, so the page is correct without JS.
   ========================================================================== */
(function () {
  "use strict";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var DELAY = 2000;                  /* ms before the count starts */
  var SELECTOR = [
    ".stat b",
    ".hero__card strong",
    ".hero__trust span",
    "table.data td b",
    "table.data tfoot td",
    "[data-countup]"
  ].join(",");

  function durationFor(target) {
    if (target < 100) return 2000;
    if (target < 10000) return 2600;
    if (target < 100000) return 3200;
    return 3600;                     /* big figures: 3.6s */
  }

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function formatValue(n, reference) {
    var decimals = reference.indexOf(".") > -1 ? (reference.split(".")[1] || "").length : 0;
    var grouped = reference.indexOf(",") > -1;
    if (grouped) {
      return Number(n).toLocaleString("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    }
    return decimals ? n.toFixed(decimals) : String(Math.round(n));
  }

  /* find the first text node that contains a digit, so icons inside the element survive */
  function textNodeWithNumber(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var node = el.childNodes[i];
      if (node.nodeType === 3 && /\d/.test(node.nodeValue)) return node;
    }
    return null;
  }

  function prepare(el) {
    var node = textNodeWithNumber(el);
    if (!node) return null;

    var text = node.nodeValue;
    var match = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/.exec(text);
    if (!match) return null;

    var prefix = match[1];
    var literal = match[2];
    var rest = match[3];
    var target = parseFloat(literal.replace(/,/g, ""));

    if (!isFinite(target) || target <= 0) return null;
    /* skip ranges written with decimals, e.g. ₹1.5–2L */
    if (literal.indexOf(".") > -1 && /^\s*[–-]\s*\d/.test(rest)) return null;

    return {
      node: node,
      original: text,
      prefix: prefix,
      rest: rest,
      literal: literal,
      target: target,
      duration: durationFor(target)
    };
  }

  function run(item) {
    var start = performance.now();
    var from = 0;

    function frame(now) {
      var progress = Math.min((now - start) / item.duration, 1);
      var value = from + (item.target - from) * easeOut(progress);
      item.node.nodeValue = item.prefix + formatValue(value, item.literal) + item.rest;
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        item.node.nodeValue = item.original;   /* snap to the exact published figure */
      }
    }
    requestAnimationFrame(frame);
  }

  function startAll() {
    var elements = document.querySelectorAll(SELECTOR);
    var pending = [];

    Array.prototype.forEach.call(elements, function (el) {
      var item = prepare(el);
      if (!item) return;
      pending.push({ el: el, item: item, done: false });
    });

    if (!pending.length) return;

    if (!("IntersectionObserver" in window)) {
      pending.forEach(function (p) { run(p.item); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        pending.forEach(function (p) {
          if (p.el === entry.target && !p.done) {
            p.done = true;
            observer.unobserve(p.el);
            p.item.node.nodeValue = p.item.prefix + formatValue(0, p.item.literal) + p.item.rest;
            window.setTimeout(function () { run(p.item); }, DELAY);
          }
        });
      });
    }, { threshold: 0.35 });

    pending.forEach(function (p) { observer.observe(p.el); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAll);
  } else {
    startAll();
  }
})();
