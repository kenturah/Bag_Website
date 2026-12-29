"use strict";
/* TRACK: lets a customer see their order status using the order number and the phone number
   they ordered with. No account needed. The database function `track_order` only answers when
   both match, and it returns only what the customer should see. */
(function () {
  var STEPS = [["placed", "Order placed"], ["confirmed", "Confirmed"], ["packed", "Packed"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"]];
  var STATUS_TEXT = {
    placed: "We have your order and will confirm it shortly.",
    confirmed: "Your order is confirmed.",
    packed: "Your order is packed and ready for dispatch.",
    out_for_delivery: "Your order is on its way to you.",
    delivered: "Your order has been delivered. Thank you!",
    cancelled: "This order was cancelled."
  };
  var PAY_TEXT = { unpaid: "Not paid yet", paid: "Paid", refunded: "Refunded" };

  var form = document.getElementById("trackForm");
  var out = document.getElementById("trackResult");
  var errEl = document.getElementById("trError");
  var btn = document.getElementById("trBtn");
  var sbc = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function money(n) { return "₦" + Number(n || 0).toLocaleString("en-NG"); }
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return ""; }
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function label(key) { var m = STEPS.filter(function (s) { return s[0] === key; })[0]; return m ? m[1] : ({ cancelled: "Cancelled", paid: "Payment received", payment_check: "Payment being checked" }[key] || key); }
  function waHelp(no) {
    var text = "Hello " + CONFIG.brandName + ", I am asking about my order " + no + ".";
    return "https://wa.me/" + String(CONFIG.whatsappNumber).replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
  }

  var IC = {
    placed: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    confirmed: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    packed: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5"/></svg>',
    out_for_delivery: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    delivered: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/></svg>',
    done: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/></svg>',
    phone: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    refresh: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>'
  };
  var METHOD = { card: "Paystack", cod: "Pay on delivery", transfer: "Bank transfer", whatsapp: "WhatsApp" };
  function imgUrl(u) { return !u ? "" : /^https?:\/\//i.test(u) ? u : u.replace(/^\/+/, ""); }

  function render(o) {
    var cancelled = o.status === "cancelled";
    var idx = STEPS.map(function (s) { return s[0]; }).indexOf(o.status);
    var steps = cancelled
      ? '<div class="tr-cancel">This order was cancelled. If you did not expect this, message us on WhatsApp.</div>'
      : '<ol class="tr-steps">' + STEPS.map(function (s, i) {
          var cls = i < idx ? "done" : i === idx ? "now" : "";
          return '<li class="' + cls + '"' + (cls === "now" ? ' aria-current="step"' : "") + '><span class="dot">' + (i < idx ? IC.done : IC[s[0]]) + "</span><span>" + esc(s[1]) + "</span></li>";
        }).join("") + "</ol>";

    var link = safeUrl(o.tracking_link);
    var rider = (o.rider_name || o.rider_phone || link) ? (
      '<div class="tr-rider"><div class="tr-rider-ic">' + IC.out_for_delivery + "</div><div>" +
        "<b>" + (o.rider_name ? "Your rider: " + esc(o.rider_name) : "Your delivery") + "</b>" +
        (o.rider_phone ? '<a href="tel:' + esc(o.rider_phone) + '">' + IC.phone + esc(o.rider_phone) + "</a>" : "") +
      "</div>" + (link ? '<a class="tr-btn small" href="' + esc(link) + '" target="_blank" rel="noopener">Live tracking</a>' : "") + "</div>"
    ) : "";

    var items = (o.items || []).map(function (i) {
      var src = imgUrl(i.image_url);
      return '<li><span class="tr-thumb">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : "") + "</span>" +
        "<span>" + esc(i.name) + "<small>Qty " + esc(i.quantity) + "</small></span><b>" + money(i.unit_price * i.quantity) + "</b></li>";
    }).join("");
    var fee = o.delivery_fee > 0 ? money(o.delivery_fee) : "Confirmed on WhatsApp";
    var total = o.delivery_fee > 0 ? money(o.total) : money(o.subtotal);

    var events = (o.events || []).slice().reverse().map(function (e) {
      var name = e.status === "placed" && e.note === "Order received" ? "Order placed" : label(e.status);
      return "<li><b>" + esc(name) + "</b>" + (e.note && e.note !== "Order received" ? "<p>" + esc(e.note) + "</p>" : "") + "<small>" + esc(fmtDate(e.at)) + "</small></li>";
    }).join("");

    document.getElementById("trIntro").hidden = true;
    form.classList.add("compact");
    out.innerHTML =
      '<div class="tr-result">' +
        '<div class="tr-main">' +
          '<section class="tr-card tr-status">' +
            '<div class="tr-head"><div><span class="tr-eyebrow">Order</span><div class="tr-no">' + esc(o.order_number) + '</div><div class="tr-date">Placed ' + esc(fmtDate(o.created_at)) + "</div></div>" +
            '<span class="tr-chip st-' + esc(o.status) + '">' + esc(label(o.status)) + "</span></div>" +
            '<p class="tr-msg">' + esc(STATUS_TEXT[o.status] || "") + "</p>" + steps +
            (o.tracking_note ? '<div class="tr-note"><span class="tr-eyebrow">Message from us</span><p>' + esc(o.tracking_note) + "</p></div>" : "") +
            rider +
          "</section>" +
          (events ? '<section class="tr-card"><h2>History</h2><ul class="tr-events">' + events + "</ul></section>" : "") +
        "</div>" +
        '<aside class="tr-side">' +
          '<section class="tr-card tr-sum"><h2>Your order</h2><ul class="tr-items">' + items + "</ul>" +
            '<div class="tr-lines"><div><span>Items</span><span>' + money(o.subtotal) + "</span></div>" +
            "<div><span>Delivery" + (o.state ? " to " + esc(o.state === "FCT (Abuja)" ? "Abuja" : o.state) : "") + "</span><span>" + esc(fee) + "</span></div>" +
            '<div class="tr-total"><span>Total</span><span>' + esc(total) + (o.delivery_fee > 0 ? "" : "<small>+ delivery</small>") + "</span></div></div>" +
            '<div class="tr-paid ' + (o.payment_status === "paid" ? "ok" : "") + '"><span>' + esc(PAY_TEXT[o.payment_status] || o.payment_status) + "</span>" +
            (o.payment_method ? "<small>" + esc(METHOD[o.payment_method] || o.payment_method) + "</small>" : "") + "</div>" +
          "</section>" +
          '<section class="tr-card tr-helpcard"><h2>Need help?</h2><p>Message us with your order number and a real person will reply.</p>' +
            '<a class="tr-btn wa" href="' + esc(waHelp(o.order_number)) + '" target="_blank" rel="noopener">' + IC.chat + "Ask about this order</a>" +
            '<button type="button" class="tr-btn ghost" id="trRefresh">' + IC.refresh + "Refresh</button></section>" +
        "</aside>" +
      "</div>";
    var r = document.getElementById("trRefresh");
    if (r) r.addEventListener("click", function () { lookup(); });
  }

  function lookup() {
    var order = form.elements.order.value.trim();
    var phone = form.elements.phone.value.trim();
    errEl.textContent = "";
    if (!order) { errEl.textContent = "Please enter your order number, for example ORD-1001."; return; }
    if (phone.replace(/\D/g, "").length < 10) { errEl.textContent = "Please enter the phone number you used to order."; return; }
    btn.disabled = true; btn.textContent = "Looking…";
    Promise.resolve().then(function () {
      return sbc.rpc("track_order", { p_order_number: order, p_phone: phone });
    }).then(function (res) {
      btn.disabled = false; btn.textContent = "Track order";
      if (res.error) throw new Error(res.error.message || "Lookup failed.");
      if (!res.data) {
        out.innerHTML = ""; document.getElementById("trIntro").hidden = false; form.classList.remove("compact");
        errEl.innerHTML = "We could not find an order with that number and phone number. Check both and try again, or <a href=\"" + esc(waHelp(order.toUpperCase())) + '" target="_blank" rel="noopener">ask us on WhatsApp</a>.';
        return;
      }
      try { localStorage.setItem("tn_last_order", res.data.order_number); } catch (e) { /* ignore */ }
      render(res.data);
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = "Track order";
      errEl.textContent = /failed to fetch|network|load failed/i.test(e.message || "")
        ? "We could not reach the shop just now. Check your internet connection and try again."
        : "Something went wrong. Please try again in a moment.";
    });
  }

  /* ---- start ---- */
  document.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = CONFIG.brandName; });
  document.title = "Track your order | " + CONFIG.brandName;

  if (!window.supabase || !CONFIG.supabaseUrl || !CONFIG.supabaseKey) {
    form.style.display = "none";
    out.innerHTML = '<div class="tr-card"><p>Order tracking is not available right now. Please <a href="' + esc(waHelp("")) + '" target="_blank" rel="noopener">ask us on WhatsApp</a> for an update.</p></div>';
    return;
  }
  sbc = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);

  var params = new URLSearchParams(location.search);
  var last = "", saved = {};
  try { last = localStorage.getItem("tn_last_order") || ""; } catch (e) { /* ignore */ }
  try { saved = JSON.parse(localStorage.getItem("tn_customer")) || {}; } catch (e) { saved = {}; }
  var fromLink = (params.get("order") || "").toUpperCase();
  form.elements.order.value = fromLink || last;
  form.elements.phone.value = saved.phone || "";
  form.addEventListener("submit", function (ev) { ev.preventDefault(); lookup(); });
  // Arrived from "Track this order" on this device: show it straight away.
  if (fromLink && saved.phone) lookup();
})();
