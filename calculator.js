/* Shramshakti Enterprises — franchise income calculator (no dependencies) */
(function () {
  "use strict";

  var form = document.getElementById("calcForm");
  if (!form) return;

  var SAMPLE = { parcels: 300, rate: 18, days: 30, salaries: 60000, incentives: 20000, fuel: 10000, other: 0 };
  var money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  var MAX = { parcels: 1000, rate: 500, days: 31 };

  var fields = {
    parcels: document.getElementById("parcels"),
    rate: document.getElementById("rate"),
    days: document.getElementById("days"),
    salaries: document.getElementById("salaries"),
    incentives: document.getElementById("incentives"),
    fuel: document.getElementById("fuel"),
    other: document.getElementById("other")
  };

  var out = {
    parcels: document.getElementById("parcelsOut"),
    rate: document.getElementById("rateOut"),
    revenue: document.getElementById("outRevenue"),
    expenses: document.getElementById("outExpenses"),
    profit: document.getElementById("outProfit"),
    perParcel: document.getElementById("outPerParcel"),
    year: document.getElementById("outYear"),
    margin: document.getElementById("outMargin"),
    status: document.getElementById("outStatus"),
    bar: document.getElementById("calcBar"),
    barProfit: document.getElementById("barProfit"),
    barExpenses: document.getElementById("barExpenses"),
    card: document.querySelector(".calc-result")
  };

  function read(name) {
    var value = parseFloat(fields[name].value);
    if (isNaN(value) || value < 0) value = 0;
    return Math.min(value, MAX[name] || value);
  }

  function inr(value) {
    var sign = value < 0 ? "−" : "";
    return sign + "₹" + money.format(Math.round(Math.abs(value)));
  }

  function paint() {
    var parcels = Math.max(read("parcels"), 1);
    var rate = read("rate");
    var days = Math.max(read("days"), 1);
    var expenses = read("salaries") + read("incentives") + read("fuel") + read("other");

    var parcelsMonth = parcels * days;
    var revenue = parcelsMonth * rate;
    var profit = revenue - expenses;
    var perParcel = parcelsMonth > 0 ? profit / parcelsMonth : 0;
    var share = revenue > 0 ? Math.max(0, Math.min(100, (profit / revenue) * 100)) : 0;

    out.parcels.textContent = money.format(parcels);
    out.rate.textContent = "₹" + money.format(rate);
    out.revenue.textContent = inr(revenue);
    out.expenses.textContent = inr(expenses);
    out.profit.textContent = inr(profit);
    out.perParcel.textContent = inr(perParcel);
    out.year.textContent = inr(profit * 12);
    out.margin.textContent = revenue > 0 ? Math.round(share) + "% of revenue" : "Add a volume to see a margin";

    out.barProfit.style.width = share.toFixed(1) + "%";
    out.barExpenses.style.width = (100 - share).toFixed(1) + "%";
    out.bar.setAttribute("aria-label",
      "Profit " + Math.round(share) + " percent of revenue, expenses " + Math.round(100 - share) + " percent");

    var untouched = ["parcels", "rate", "days", "salaries", "incentives", "fuel", "other"].every(function (name) {
      return read(name) === SAMPLE[name];
    });

    out.status.textContent = profit < 0 ? "Loss at this volume" : untouched ? "Sample plan" : "Your numbers";
    out.status.classList.toggle("is-loss", profit < 0);
    out.card.classList.toggle("is-loss", profit < 0);
  }

  form.addEventListener("input", paint);
  form.addEventListener("submit", function (event) { event.preventDefault(); paint(); });
  form.addEventListener("reset", function () {
    window.setTimeout(function () {
      Object.keys(SAMPLE).forEach(function (name) {
        if (fields[name]) fields[name].value = SAMPLE[name];
      });
      paint();
    }, 0);
  });

  paint();
})();
