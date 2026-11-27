/* ==========================================================================
   Lead forms → Google Sheets
   1. Deploy google-apps-script/code.gs as a Web App (see README).
   2. Paste the /exec URL below. Until it is filled, forms fall back to WhatsApp.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ config */
  var SHEET_ENDPOINT = window.SHEET_ENDPOINT || "https://script.google.com/macros/s/AKfycbykDOiRtuQnxf5SVHaHkO3DpA0Z0I-X2R55fF8jFYV7MvKSx-DM7GlZW39Zujnkt3n2/exec";   // e.g. "https://script.google.com/macros/s/AKfy.../exec"
  var FALLBACK_WHATSAPP = "917208022622";
  var PHONE = "7208022622";
  var EMAIL = "info@theshramshakti.com";
  var LEAD_KEY = "ss-lead-submitted";

  /* ------------------------------------------------------------------ utils */
  function digits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function utmString() {
    try {
      var p = new URLSearchParams(window.location.search);
      var parts = ["utm_source", "utm_medium", "utm_campaign"].map(function (k) {
        return p.get(k) ? k.replace("utm_", "") + "=" + p.get(k) : "";
      }).filter(Boolean);
      return parts.join("&");
    } catch (e) { return ""; }
  }

  function setStatus(form, message, kind) {
    var box = form.querySelector(".form-status");
    if (!box) return;
    box.innerHTML = message;
    box.className = "form-status is-visible form-status--" + (kind || "ok");
  }

  function fieldError(form, name, message) {
    var field = form.querySelector('[name="' + name + '"]');
    if (field) {
      field.setAttribute("aria-invalid", "true");
      field.focus();
    }
    setStatus(form, message, "err");
  }

  function clearErrors(form) {
    form.querySelectorAll("[aria-invalid]").forEach(function (el) {
      el.removeAttribute("aria-invalid");
    });
  }

  /* --------------------------------------------------------------- validation */
  function validate(form) {
    clearErrors(form);
    var get = function (n) {
      var el = form.querySelector('[name="' + n + '"]');
      return el ? String(el.value || "").trim() : "";
    };

    if (get("_hp")) return { ok: false, silent: true };          // honeypot tripped

    var data = {
      name: get("name"),
      email: get("email"),
      contact: get("contact"),
      service: get("service"),
      opportunity: get("opportunity"),
      pincode: get("pincode"),
      state: get("state")
    };

    if (data.name.length < 2) return { ok: false, field: "name", message: "Please enter your full name." };
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(data.email)) return { ok: false, field: "email", message: "Please enter a valid email address." };
    if (digits(data.contact).length < 10) return { ok: false, field: "contact", message: "Please enter a 10-digit mobile number." };
    if (!data.service) return { ok: false, field: "service", message: "Please choose the service you need." };
    if (data.opportunity.length < 2) return { ok: false, field: "opportunity", message: "Tell us the opportunity, for example \u201cFranchisee\u201d." };
    if (!/^\d{6}$/.test(data.pincode)) return { ok: false, field: "pincode", message: "Pincode must be 6 digits." };
    if (data.state.length < 2) return { ok: false, field: "state", message: "Please enter your state." };

    data.contact = digits(data.contact).slice(-10);
    return { ok: true, data: data };
  }

  /* ------------------------------------------------------------ transport */
  function sendToSheet(payload) {
    /* text/plain keeps this a "simple" request, so Apps Script needs no CORS preflight */
    return fetch(SHEET_ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
  }

  /**
   * Apps Script cannot answer a CORS POST, so the POST result is unreadable in the browser.
   * The script answers JSONP instead: /exec?check=1&contact=…&callback=cb
   * Returns the parsed payload, or null when the deployment does not speak JSONP.
   */
  function jsonpGet(query, timeoutMs) {
    return new Promise(function (resolve) {
      if (!SHEET_ENDPOINT) return resolve(null);
      var cb = "ssLead" + Date.now() + Math.floor(Math.random() * 1000);
      var script = document.createElement("script");
      var settled = false;
      var timer = setTimeout(function () { finish(null); }, timeoutMs || 5000);

      window[cb] = function (data) { finish(data || null); };

      function finish(data) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        resolve(data);
      }

      script.onerror = function () { finish(null); };
      script.src = SHEET_ENDPOINT + (SHEET_ENDPOINT.indexOf("?") === -1 ? "?" : "&") +
        query + "&callback=" + cb + "&_=" + Date.now();
      document.body.appendChild(script);
    });
  }

  /* is the endpoint reachable at all? (opaque request, only tells us network/host state) */
  function isReachable() {
    return fetch(SHEET_ENDPOINT, { method: "GET", mode: "no-cors", cache: "no-store" })
      .then(function () { return true; })
      .catch(function () { return false; });
  }

  /**
   * Confirm the row landed. Some deployments are older than code.gs and answer plain JSON
   * instead of JSONP; in that case the callback never fires and we report "sent" rather than
   * claiming a save we cannot prove.
   */
  function confirmWrite(payload, baselineRows) {
    var waits = [0, 1500, 3000, 4500];   /* retries, in ms */
    var attempt = 0;

    function tryOnce() {
      var query = "check=1&contact=" + encodeURIComponent(payload.contact);
      if (typeof baselineRows === "number") query += "&since=" + baselineRows;

      return jsonpGet(query, 5000).then(function (data) {
        if (data && data.ok) {
          var grew = typeof baselineRows === "number" && typeof data.rows === "number" &&
                     data.rows > baselineRows;
          if (data.found === true || grew) return "confirmed";
          if (!data.callbackUnsupported && attempt < waits.length - 1) {
            attempt += 1;
            return delay(waits[attempt]).then(tryOnce);
          }
          return "unconfirmed";
        }
        /* no JSONP answer at all */
        if (attempt < 1) {
          attempt += 1;
          return delay(1000).then(tryOnce);
        }
        return "no-jsonp";
      });
    }

    if (!SHEET_ENDPOINT) return Promise.resolve("unconfirmed");
    return tryOnce();
  }

  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function whatsappFallback(data, form) {
    var lines = [
      "New enquiry from the website",
      "",
      "Name: " + data.name,
      "Email: " + data.email,
      "Mobile: " + data.contact,
      "Service: " + (form.querySelector('[name="service"] option:checked') || {}).text || data.service,
      "Opportunity: " + data.opportunity,
      "Pincode: " + data.pincode,
      "State: " + data.state
    ];
    window.open("https://wa.me/" + FALLBACK_WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")),
                "_blank", "noopener");
  }

  /* --------------------------------------------------------------- submit */
  var forms = document.querySelectorAll("form[data-enquiry-form]");

  forms.forEach(function (form) {
    var button = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var result = validate(form);
      if (!result.ok) {
        if (!result.silent) {
          if (result.field) fieldError(form, result.field, result.message);
          else setStatus(form, result.message || "Please check the form.", "err");
        }
        return;
      }

      var data = result.data;
      var payload = {
        name: data.name,
        email: data.email,
        contact: data.contact,
        service: data.service,
        opportunity: data.opportunity,
        pincode: data.pincode,
        state: data.state,
        page: window.location.pathname || "/",
        source: form.getAttribute("data-location") || "website",
        utm: utmString(),
        submitted_at: new Date().toISOString()
      };

      var originalLabel = button ? button.innerHTML : "";
      if (button) { button.disabled = true; button.textContent = "Sending…"; }

      function done() {
        if (button) { button.disabled = false; button.innerHTML = originalLabel; }
        try { localStorage.setItem(LEAD_KEY, "1"); } catch (e) { /* private mode */ }

        if (typeof window.ssTrack === "function") {
          window.ssTrack("generate_lead", {
            form_id: form.id || "enquiry",
            form_location: payload.source,
            service_interest: payload.service
          });
        }
        document.dispatchEvent(new CustomEvent("ss:lead-submitted", { detail: payload }));
      }

      if (!SHEET_ENDPOINT) {
        whatsappFallback(data, form);
        setStatus(form,
          "WhatsApp is opening with your details. If it did not open, call <a href=\"tel:+91" + PHONE + "\">" +
          PHONE + "</a> or email <a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>.", "ok");
        form.reset();
        done();
        return;
      }

      var baselineRows = null;
      var firstName = payload.name.split(" ")[0];
      var waBackup = "https://wa.me/" + FALLBACK_WHATSAPP + "?text=" +
        encodeURIComponent("Hi, my website form did not confirm. Name: " + data.name + ", Mobile: " + data.contact);

      jsonpGet("check=0", 3500)
        .then(function (probe) {
          if (probe && typeof probe.rows === "number") baselineRows = probe.rows;
          return sendToSheet(payload).then(function () { return probe; });
        })
        .then(function (probe) {
          /* endpoint speaks JSONP → we can prove the row landed */
          if (probe) return confirmWrite(payload, baselineRows);
          /* older deployment: no proof available, just check the host answered */
          return isReachable().then(function (alive) { return alive ? "sent" : "failed"; });
        })
        .then(function (result) {
          if (button) { button.disabled = false; button.innerHTML = originalLabel; }

          if (result === "confirmed") {
            setStatus(form,
              "Thanks " + firstName + " — your enquiry is saved and in our list. " +
              "We call back within one working day. Need it faster? <a href=\"tel:+91" + PHONE + "\">" +
              PHONE + "</a>.", "ok");
            form.reset();
            done();
            return;
          }

          if (result === "sent") {
            /* posted, but this deployment cannot prove it (older code.gs without JSONP) */
            console.warn(
              "[lead-form] Enquiry was posted, but the Apps Script deployment cannot confirm it.\n" +
              "It is running an older code.gs. Paste the current google-apps-script/code.gs and deploy\n" +
              "a NEW VERSION: Deploy → Manage deployments → edit → Version: New version → Deploy."
            );
            setStatus(form,
              "Thanks " + firstName + " — your enquiry has been sent. We call back within one working day. " +
              "If you do not hear from us, call <a href=\"tel:+91" + PHONE + "\">" + PHONE + "</a>.", "ok");
            form.reset();
            done();
            return;
          }

          if (result === "unconfirmed") {
            setStatus(form,
              "We sent your enquiry but could not confirm it was saved. Please call <a href=\"tel:+91" +
              PHONE + "\">" + PHONE + "</a> or <a href=\"" + waBackup + "\" target=\"_blank\" " +
              "rel=\"noopener\">send it on WhatsApp</a> — nothing is lost.", "err");
            return;
          }

          setStatus(form,
            "We could not reach our server. Please call <a href=\"tel:+91" + PHONE + "\">" + PHONE +
            "</a> or <a href=\"" + waBackup + "\" target=\"_blank\" rel=\"noopener\">send it on WhatsApp</a>.",
            "err");
        })
        .catch(function () {
          setStatus(form,
            "We could not reach the server. Call <a href=\"tel:+91" + PHONE + "\">" + PHONE + "</a> or " +
            "<a href=\"https://wa.me/" + FALLBACK_WHATSAPP + "?text=" +
            encodeURIComponent("Hi, I tried the website form. Name: " + data.name + ", Mobile: " + data.contact) +
            "\" target=\"_blank\" rel=\"noopener\">send it on WhatsApp</a>.", "err");
          if (button) { button.disabled = false; button.innerHTML = originalLabel; }
        });
    });
  });
})();
