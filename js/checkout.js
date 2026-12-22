"use strict";
/* CHECKOUT: collects delivery details, saves the order in the database, then guides payment.
   Used only when the live database is connected (see db.js). Otherwise main.js keeps the
   WhatsApp ordering flow.

   Payment methods (the database names are in brackets):
   - Paystack (card): card, bank transfer or USSD in Paystack's own secure window.
     With no paystackPublicKey in config.js this runs as a DEMO and no money is taken.
     The order is only marked paid by the server (supabase/functions/paystack-webhook),
     never by this page.
   - Pay on delivery (cod): Abuja (FCT) only.
   - Bank transfer (transfer): account details, then the receipt on WhatsApp. */

var CUSTOMER_KEY = "tn_customer";
var PAY_LABEL = { card: "Paystack", cod: "pay on delivery", transfer: "bank transfer" };
var ABUJA = "FCT (Abuja)";
var NG_STATES = [ABUJA, "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River",
  "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"];

function loadCustomer() {
  try { return JSON.parse(localStorage.getItem(CUSTOMER_KEY)) || {}; } catch (e) { return {}; }
}
function saveCustomer(c) {
  try {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: c.name, phone: c.phone, email: c.email, address: c.address, state: c.state }));
  } catch (e) { /* ignore */ }
}

function coField(label, name, type, value, optional, auto, cls) {
  var input = type === "textarea"
    ? '<textarea id="co_' + name + '" name="' + name + '" autocomplete="' + (auto || "off") + '">' + esc(value || "") + "</textarea>"
    : '<input id="co_' + name + '" name="' + name + '" type="' + type + '" value="' + esc(value || "") + '" autocomplete="' + (auto || "off") + '">';
  return '<div class="field ' + (cls || "") + '"><label for="co_' + name + '">' + label + (optional ? ' <span class="opt">(optional)</span>' : "") + "</label>" + input + "</div>";
}

function methodHtml(value, title, text, checked) {
  return '<label class="method" data-method="' + value + '"><input type="radio" name="method" value="' + value + '"' + (checked ? " checked" : "") + ">" +
    "<span><b>" + title + "</b><span>" + text + "</span></span></label>";
}

function checkoutFormHtml(method) {
  var c = loadCustomer();
  var stateOptions = '<option value="">Choose your state</option>' + NG_STATES.map(function (s) {
    return "<option" + (c.state === s ? " selected" : "") + ">" + esc(s) + "</option>";
  }).join("");
  var demo = !CONFIG.paystackPublicKey;
  return (
    '<form id="checkoutForm" class="co-form" novalidate>' +
      coField("Full name", "name", "text", c.name, false, "name") +
      coField("Phone (WhatsApp)", "phone", "tel", c.phone, false, "tel") +
      coField("Email, for your receipt", "email", "email", c.email, true, "email", "full") +
      '<div class="field"><label for="co_state">State</label><select id="co_state" name="state" autocomplete="address-level1">' + stateOptions + "</select></div>" +
      coField("Area or city", "city", "text", "", false, "address-level2") +
      coField("Street address and a landmark", "address", "textarea", c.address, false, "street-address", "full") +
      coField("Note for us", "note", "text", "", true, "off", "full") +
      '<fieldset class="field full" style="border:0;padding:0;margin:6px 0 0"><legend class="co-legend" style="margin-bottom:8px">How would you like to pay?</legend><div class="methods">' +
        methodHtml("card", "Pay now with Paystack" + (demo ? " (demo)" : ""), "Card, bank transfer or USSD. Instant confirmation.", method === "card") +
        methodHtml("cod", "Pay on delivery", "Abuja only. Pay the rider by transfer or cash.", method === "cod") +
        methodHtml("transfer", "Bank transfer", "We show our account, you send the receipt on WhatsApp.", method === "transfer") +
      "</div></fieldset>" +
      '<div class="summary-box full">' +
        '<div class="bank-row"><span class="k">Items total</span><span class="v">' + money(cartTotal()) + "</span></div>" +
        '<div class="bank-row"><span class="k">Delivery</span><span class="v" style="font-size:14px">Confirmed on WhatsApp</span></div>' +
      "</div>" +
      '<div class="form-error full" id="coError" role="alert"></div>' +
      '<button type="submit" class="sheet-cta primary full" id="coSubmit" style="margin-top:0">Place order</button>' +
    "</form>"
  );
}

function readCheckoutForm() {
  var f = document.getElementById("checkoutForm");
  function v(n) { return (f.elements[n].value || "").trim(); }
  var checked = f.querySelector('input[name="method"]:checked');
  var city = v("city");
  return {
    name: v("name"), phone: v("phone"), email: v("email"), state: v("state"),
    address: (v("address") + (city ? ", " + city : "")), note: v("note"),
    method: checked ? checked.value : ""
  };
}

function validateCheckout(c) {
  if (c.name.length < 2) return "Please enter your full name.";
  if (c.phone.replace(/\D/g, "").length < 10) return "Please enter a valid phone number, for example 0801 234 5678.";
  if (c.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) return "That email address does not look right.";
  if (!c.state) return "Please choose your state.";
  if (c.address.length < 6) return "Please enter your full delivery address.";
  if (!c.method) return "Please choose how you would like to pay.";
  if (c.method === "cod" && c.state !== ABUJA) return "Pay on delivery is only available within Abuja. Please choose Paystack or bank transfer.";
  if (c.method === "card" && !c.email) return "Paystack needs an email address to send your receipt.";
  return "";
}

// Keeps the button text and the pay-on-delivery option in step with the form.
function syncCheckoutForm() {
  var f = document.getElementById("checkoutForm");
  var st = f.elements.state.value;
  var cod = f.querySelector('.method[data-method="cod"]');
  var codInput = cod.querySelector("input");
  var abuja = !st || st === ABUJA;
  cod.classList.toggle("disabled", !abuja);
  codInput.disabled = !abuja;
  if (!abuja && codInput.checked) { codInput.checked = false; f.querySelector('input[value="card"]').checked = true; }
  var checked = f.querySelector('input[name="method"]:checked');
  var m = checked ? checked.value : "";
  document.getElementById("coSubmit").textContent =
    m === "card" ? "Continue to payment · " + money(cartTotal()) :
    m === "cod" ? "Place order, pay on delivery" :
    m === "transfer" ? "Place order and see bank details" : "Place order";
}

function orderMessage(order, entries, c, paymentLine) {
  var lines = ["Hello " + CONFIG.brandName + ", I just placed order " + order.number + ":"];
  entries.forEach(function (e) { lines.push("• " + e.name + " x" + e.qty + " — " + money(e.price * e.qty)); });
  lines.push("", "Items total: " + money(order.total), "Payment: " + paymentLine, "",
    "Name: " + c.name, "Phone: " + c.phone,
    "Delivery address: " + c.address + (c.state ? ", " + c.state : ""), "",
    "Please confirm my delivery fee.");
  return lines.join("\n");
}

function friendlyOrderError(msg) {
  if (/failed to fetch|network|load failed|timeout/i.test(msg)) {
    return "We could not reach the shop just now. Check your internet connection and try again.";
  }
  return msg;
}

function startCheckout(method) {
  if (cartCount() === 0) return;
  closeCart();
  openSheet("Checkout", checkoutFormHtml(method));
  var form = document.getElementById("checkoutForm");
  var errEl = document.getElementById("coError");
  var btn = document.getElementById("coSubmit");
  form.addEventListener("change", syncCheckoutForm);
  syncCheckoutForm();

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var c = readCheckoutForm();
    var problem = validateCheckout(c);
    if (problem) { errEl.textContent = problem; return; }
    errEl.textContent = "";
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Saving your order…";
    var entries = cartEntries().map(function (e) { return { name: e.product.name, qty: e.qty, price: e.product.price }; });

    // The order is saved first; the server works out the real total from its own prices.
    placeOrderRemote(c, c.method).then(function (order) {
      saveCustomer(c);
      try { localStorage.setItem("tn_last_order", order.number); } catch (e) { /* ignore */ }
      state.cart = {};
      persistCart();
      renderCart();
      refreshProducts().then(function () { drawAll(); });
      if (c.method === "card") payWithPaystack(order, entries, c);
      else showOrderPlaced(c.method, order, entries, c);
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = label;
      errEl.textContent = friendlyOrderError(e.message || "Something went wrong.");
      // The stock may have changed while the shopper was browsing.
      refreshProducts().then(function () { drawAll(); });
    });
  });
}

// ---------- Paystack ----------
function loadPaystack() {
  if (window.PaystackPop) return Promise.resolve();
  return new Promise(function (resolve, reject) {
    var s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.onload = resolve;
    s.onerror = function () { reject(new Error("Paystack could not load. Check your connection and try again.")); };
    document.head.appendChild(s);
  });
}

function payWithPaystack(order, entries, c) {
  if (!CONFIG.paystackPublicKey) { showDemoPaystack(order, entries, c); return; }
  openSheet("Payment", '<p style="text-align:center;padding:30px 0">Opening Paystack…</p>');
  loadPaystack().then(function () {
    var handler = window.PaystackPop.setup({
      key: CONFIG.paystackPublicKey,
      email: c.email,
      amount: Math.round(order.total * 100), // in kobo, from the server's total
      currency: "NGN",
      ref: order.number + "-" + Date.now(),
      metadata: { order_number: order.number, phone: c.phone,
        custom_fields: [{ display_name: "Order", variable_name: "order_number", value: order.number }] },
      callback: function () { showOrderPlaced("card-paid", order, entries, c); },
      onClose: function () { showOrderPlaced("card-unpaid", order, entries, c); }
    });
    handler.openIframe();
  }).catch(function (e) {
    showOrderPlaced("card-unpaid", order, entries, c, e.message);
  });
}

// DEMO: a stand-in for the Paystack window so the whole flow can be tried before the
// business account is approved. Nothing is charged and the order is NOT marked as paid.
function showDemoPaystack(order, entries, c) {
  openSheet("Payment (demo)", (
    '<p class="demo-note"><b>Demo mode.</b> This is a stand-in for the Paystack window. No money is taken. Add your Paystack public key in <code>js/config.js</code> to take real payments.</p>' +
    '<div class="ps-demo">' +
      '<div class="ps-demo-head"><span>Paystack</span><span>' + esc(c.email) + "</span></div>" +
      '<div class="ps-demo-body">' +
        '<div style="display:flex;justify-content:space-between"><span class="k">Pay ' + esc(CONFIG.brandName) + '</span><b>' + money(order.total) + "</b></div>" +
        "<button type=\"button\" disabled>Card</button><button type=\"button\" disabled>Bank transfer</button><button type=\"button\" disabled>USSD</button>" +
        '<button type="button" class="ps-demo-pay" id="psDemoPay">Pay ' + money(order.total) + " (demo)</button>" +
        '<button type="button" id="psDemoCancel" style="text-align:center">Cancel</button>' +
      "</div>" +
    "</div>"
  ));
  document.getElementById("psDemoPay").addEventListener("click", function () { showOrderPlaced("card-paid", order, entries, c, "", true); });
  document.getElementById("psDemoCancel").addEventListener("click", function () { showOrderPlaced("card-unpaid", order, entries, c); });
}

function showOrderPlaced(method, order, entries, c, problem, demo) {
  var tick = '<div class="tick"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></div>';
  var heading = method === "card-paid" ? (demo ? "Demo payment complete" : "Thank you, payment received") : "Your order is placed";
  var html =
    '<div class="order-done">' + tick + '<div class="order-no">' + esc(order.number) + "</div>" +
    "<p><b>" + heading + ".</b> Keep this order number: you will need it to track your order.</p></div>" +
    '<div class="bank-box"><div class="bank-row"><span class="k">Items total</span><span class="v">' + money(order.total) + "</span></div>" +
    '<div class="bank-row"><span class="k">Delivery</span><span class="v" style="font-size:14px">Confirmed on WhatsApp</span></div></div>';

  if (method === "transfer") {
    html +=
      "<p>Transfer the items total to the account below, then send us the receipt so we can confirm and start packing.</p>" +
      bankBoxHtml() +
      '<a class="sheet-cta wa" href="' + esc(waLink(orderMessage(order, entries, c, "bank transfer. I have sent the money, here is my receipt."))) + '" target="_blank" rel="noopener">I have sent it, tell the shop</a>';
  } else if (method === "card-paid") {
    html +=
      (demo ? '<p class="demo-note">Demo: no money was taken and the order stays unpaid.</p>' : "") +
      "<p>Your payment is being confirmed. Message us so we can confirm your delivery fee and time.</p>" +
      '<a class="sheet-cta wa" href="' + esc(waLink(orderMessage(order, entries, c, "paid online with Paystack"))) + '" target="_blank" rel="noopener">Confirm delivery on WhatsApp</a>';
  } else if (method === "card-unpaid") {
    html +=
      "<p>" + (problem ? esc(problem) + " " : "") + "Your order is saved but not paid yet. You can try Paystack again, or pay by bank transfer instead.</p>" +
      '<button class="sheet-cta primary" id="retryPayBtn">Try Paystack again</button>' +
      '<a class="sheet-cta wa" href="' + esc(waLink(orderMessage(order, entries, c, "I could not finish paying online. Please help."))) + '" target="_blank" rel="noopener">Get help on WhatsApp</a>';
  } else {
    html +=
      "<p>You will pay when your order arrives. Tap below and we will confirm your delivery fee and time on WhatsApp.</p>" +
      '<a class="sheet-cta wa" href="' + esc(waLink(orderMessage(order, entries, c, "pay on delivery (Abuja)"))) + '" target="_blank" rel="noopener">Confirm on WhatsApp</a>';
  }

  html += '<a class="track-link" href="track.html?order=' + encodeURIComponent(order.number) + '">Track this order</a>';
  openSheet("Order placed", html);
  wireCopyButton();
  var retry = document.getElementById("retryPayBtn");
  if (retry) retry.addEventListener("click", function () { payWithPaystack(order, entries, c); });
}
