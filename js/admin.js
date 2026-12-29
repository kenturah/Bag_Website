"use strict";
/* OWNER DASHBOARD: sign in, then see the day at a glance, track and update orders, and manage
   products, stock and photos. Only people listed in the database `staff` table can use it.
   All permissions are enforced by the database, not by this page. */
(function () {
  var STATUSES = [["placed", "New"], ["confirmed", "Confirmed"], ["packed", "Packed"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
  var FLOW = ["placed", "confirmed", "packed", "out_for_delivery", "delivered"];
  var NEXT_LABEL = { placed: "Confirm order", confirmed: "Mark as packed", packed: "Send out for delivery", out_for_delivery: "Mark as delivered" };
  var PAY = [["unpaid", "Unpaid"], ["paid", "Paid"], ["refunded", "Refunded"]];
  var METHODS = { transfer: "Bank transfer", cod: "Pay on delivery", card: "Paystack", whatsapp: "WhatsApp" };
  var DEFAULT_CATS = ["Bags", "Accessories", "Appliances", "Men"];
  var CAT_NAME = { Appliances: "Home" };
  var LOW_STOCK = 2;

  var I = {
    grid: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    box: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/></svg>',
    bag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8.5h14l-1.2 12H6.2z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    truck: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    home: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/></svg>',
    pack: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5"/></svg>',
    receipt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    chat: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/></svg>',
    phone: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    bell: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    out: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/></svg>',
    shop: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 9h16l-1 11H5zM4 9l2-5h12l2 5"/></svg>',
    refresh: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>'
  };
  var STEP_ICON = { placed: I.receipt, confirmed: I.check, packed: I.pack, out_for_delivery: I.truck, delivered: I.home };

  var app = document.getElementById("app");
  var sbc = null, products = [], orders = [], tab = "overview";
  var search = "", catFilter = "all", ordFilter = "all", ordSearch = "";
  var panelId = null;
  var POLL_MS = window.ADMIN_POLL_MS || 30000;
  var pollTimer = null, sinceTs = null, unseen = 0, baseTitle = document.title;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function money(n) { return "₦" + Number(n || 0).toLocaleString("en-NG"); }
  function label(list, key) { var m = list.filter(function (x) { return x[0] === key; })[0]; return m ? m[1] : key; }
  function catName(c) { return CAT_NAME[c] || c; }
  function imgSrc(u) { return !u ? "" : (/^(https?:)?\/\//.test(u) || u.charAt(0) === "/") ? u : "../" + u; }
  function errMsg(e) { return e && e.message ? e.message : "Something went wrong."; }
  function toast(msg, bad) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.className = "show" + (bad ? " bad" : "");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.className = ""; }, 3400);
  }
  function parseWhole(v) {
    var s = String(v == null ? "" : v).replace(/[,\s₦]/g, "");
    return /^\d+$/.test(s) ? parseInt(s, 10) : NaN;
  }
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return iso || ""; }
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!(s >= 0)) return fmtDate(iso);
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    if (s < 86400 * 7) return Math.floor(s / 86400) + " d ago";
    return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
  }
  function intlPhone(p) {
    var d = String(p || "").replace(/\D/g, "");
    if (d.indexOf("234") === 0) return d;
    if (d.charAt(0) === "0") return "234" + d.slice(1);
    return d;
  }
  function chip(status) { return '<span class="chip st-' + esc(status) + '">' + esc(label(STATUSES, status)) + "</span>"; }
  function payPill(o) { return '<span class="pay pay-' + esc(o.payment_status) + '">' + esc(label(PAY, o.payment_status)) + "</span>"; }
  function itemCount(o) { return (o.order_items || []).reduce(function (n, i) { return n + i.quantity; }, 0); }
  function findOrder(id) { return orders.filter(function (o) { return o.id === id; })[0]; }

  /* ---------------- sign in ---------------- */
  function brandBlock() {
    return '<div class="login-brand"><span class="login-name">' + esc(CONFIG.brandName) + "</span><span>Owner dashboard</span></div>";
  }
  function notice(title, text) {
    app.innerHTML = '<div class="login-wrap"><div class="login">' + brandBlock() + "<h1>" + esc(title) + "</h1><p>" + esc(text) + "</p></div></div>";
  }

  function showLogin(msg) {
    app.innerHTML =
      '<div class="login-wrap"><div class="login">' + brandBlock() + "<h1>Welcome back</h1><p>Sign in to manage orders and products.</p>" +
      '<form id="loginForm"><label>Email<input name="email" type="email" autocomplete="username" required></label>' +
      '<label>Password<input name="password" type="password" autocomplete="current-password" required></label>' +
      '<div class="err" id="loginErr" role="alert">' + esc(msg || "") + "</div>" +
      '<button class="btn primary big" type="submit" id="loginBtn">Sign in</button></form>' +
      '<a class="login-back" href="../index.html">Back to the shop</a></div></div>';
    document.getElementById("loginForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = ev.target, btn = document.getElementById("loginBtn"), err = document.getElementById("loginErr");
      btn.disabled = true; btn.textContent = "Signing in…"; err.textContent = "";
      sbc.auth.signInWithPassword({ email: f.elements.email.value.trim(), password: f.elements.password.value })
        .then(function (r) {
          if (r.error) throw r.error;
          return checkOwner(r.data.user);
        })
        .catch(function (e) {
          btn.disabled = false; btn.textContent = "Sign in";
          err.textContent = /invalid login/i.test(errMsg(e)) ? "That email or password is not right."
            : /failed to fetch|network/i.test(errMsg(e)) ? "Could not reach the database. Check your connection, and that the Supabase project is not paused." : errMsg(e);
        });
    });
  }

  function checkOwner(user) {
    return sbc.rpc("is_owner").then(function (r) {
      if (r.error) {
        notice("Could not check your access", "The database did not answer the owner check. Make sure schema.sql was run in Supabase. (" + errMsg(r.error) + ")");
        return;
      }
      if (r.data === true) showApp(user); else showDenied(user && user.email);
    });
  }

  function showDenied(email) {
    app.innerHTML =
      '<div class="login-wrap"><div class="login">' + brandBlock() + "<h1>Not an owner account</h1><p>" + esc(email || "This account") +
      " is signed in but is not listed as an owner. Run make-owner.sql in Supabase with this email, or sign in with the owner account.</p>" +
      '<button class="btn" id="outBtn">Sign out</button></div></div>';
    document.getElementById("outBtn").addEventListener("click", signOut);
  }

  function signOut() { stopAlerts(); sbc.auth.signOut().then(function () { showLogin(); }); }

  /* ---------------- live new-order alerts (while this page is open) ---------------- */
  function beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var c = beep.ctx || (beep.ctx = new Ctx()), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + 0.25);
    } catch (e) { /* sound not available */ }
  }
  function updateBadge() {
    document.querySelectorAll('[data-tab="orders"] .navcount').forEach(function (b) {
      b.textContent = unseen || ""; b.hidden = !unseen;
    });
    document.title = unseen ? "(" + unseen + ") New order · " + baseTitle : baseTitle;
  }
  function announce(list) {
    unseen += list.length; updateBadge();
    var msg = list.length === 1
      ? "New order " + list[0].order_number + " from " + list[0].customer_name + " · " + money(list[0].total)
      : list.length + " new orders";
    toast(msg); beep();
    try { if (window.Notification && Notification.permission === "granted") new Notification("New order", { body: msg }); } catch (e) { /* ignore */ }
    if (!panelId) loadOrders().then(renderView);
  }
  function checkNew() {
    if (!sinceTs) { initAlerts(); return; }
    sbc.from("orders").select("id, order_number, customer_name, total, created_at").gt("created_at", sinceTs)
      .order("created_at", { ascending: true }).limit(20).then(function (r) {
        if (r.error || !r.data || !r.data.length) return;
        sinceTs = r.data[r.data.length - 1].created_at;
        announce(r.data);
      });
  }
  function initAlerts() {
    return sbc.from("orders").select("created_at").order("created_at", { ascending: false }).limit(1).then(function (r) {
      if (r.error) return; // try again on the next tick
      sinceTs = r.data && r.data[0] ? r.data[0].created_at : "1970-01-01T00:00:00Z";
    });
  }
  function startAlerts() { stopAlerts(); initAlerts(); pollTimer = setInterval(checkNew, POLL_MS); }
  function stopAlerts() { if (pollTimer) clearInterval(pollTimer); pollTimer = null; sinceTs = null; unseen = 0; updateBadge(); }

  /* ---------------- shell ---------------- */
  function navBtn(t, icon, text) {
    return '<button data-tab="' + t + '">' + icon + "<span>" + text + "</span>" + (t === "orders" ? '<b class="navcount" hidden></b>' : "") + "</button>";
  }

  function showApp(user) {
    app.innerHTML =
      '<div class="shell">' +
        '<aside class="side">' +
          '<div class="side-brand"><span class="side-name">' + esc(CONFIG.brandName) + "</span><small>Owner dashboard</small></div>" +
          '<nav class="side-nav" aria-label="Dashboard">' + navBtn("overview", I.grid, "Overview") + navBtn("orders", I.box, "Orders") + navBtn("products", I.bag, "Products") + "</nav>" +
          '<div class="side-foot">' +
            '<a class="side-link" href="../index.html" target="_blank" rel="noopener">' + I.shop + "<span>View the shop</span></a>" +
            (window.Notification && Notification.permission === "default" ? '<button class="side-link" id="alertBtn">' + I.bell + "<span>Turn on alerts</span></button>" : "") +
            '<button class="side-link" id="outBtn">' + I.out + "<span>Sign out</span></button>" +
            '<p class="side-user">' + esc(user && user.email || "") + "</p>" +
          "</div>" +
        "</aside>" +
        '<main class="main" id="view"></main>' +
      "</div>" +
      '<div class="panel-back" id="panelBack"></div><aside class="panel" id="panel" role="dialog" aria-modal="true" aria-labelledby="panelTitle" aria-hidden="true"></aside>';
    document.getElementById("outBtn").addEventListener("click", signOut);
    var alertBtn = document.getElementById("alertBtn");
    if (alertBtn) alertBtn.addEventListener("click", function () {
      Notification.requestPermission().then(function () { alertBtn.remove(); beep(); });
    });
    document.querySelectorAll(".side-nav button").forEach(function (b) {
      b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); });
    });
    var view = document.getElementById("view");
    view.addEventListener("click", onViewClick);
    view.addEventListener("change", onViewChange);
    view.addEventListener("input", onViewInput);
    document.getElementById("panelBack").addEventListener("click", closePanel);
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") { closePanel(); var m = document.getElementById("modalBack"); if (m) m.remove(); } });
    startAlerts();
    setTab(tab);
  }

  function setTab(t) {
    tab = t;
    if (t === "orders") { unseen = 0; updateBadge(); }
    document.querySelectorAll(".side-nav button").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-tab") === t); });
    document.getElementById("view").innerHTML = '<p class="ad-loading">Loading…</p>';
    var need = t === "products" ? loadProducts() : t === "orders" ? loadOrders() : Promise.all([loadOrders(), loadProducts()]);
    need.then(renderView);
  }

  function renderView() {
    if (tab === "overview") renderOverview();
    else if (tab === "orders") renderOrders();
    else renderProducts();
  }

  function pageHead(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + title + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (actions ? '<div class="page-actions">' + actions + "</div>" : "") + "</div>";
  }

  /* ---------------- overview ---------------- */
  function renderOverview() {
    var view = document.getElementById("view");
    if (!view || tab !== "overview") return;
    var now = new Date(), startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var weekAgo = Date.now() - 7 * 86400000;
    var live = orders.filter(function (o) { return o.status !== "cancelled"; });
    var today = live.filter(function (o) { return new Date(o.created_at).getTime() >= startToday; });
    var week = live.filter(function (o) { return new Date(o.created_at).getTime() >= weekAgo; });
    var newOnes = live.filter(function (o) { return o.status === "placed"; });
    var toDeliver = live.filter(function (o) { return ["confirmed", "packed", "out_for_delivery"].indexOf(o.status) !== -1; });
    var unpaid = live.filter(function (o) { return o.payment_status === "unpaid"; });
    var low = products.filter(function (p) { return p.active && p.stock <= LOW_STOCK; }).sort(function (a, b) { return a.stock - b.stock; });
    var sum = function (list) { return list.reduce(function (n, o) { return n + (o.subtotal || 0); }, 0); };
    var hello = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";

    var kpi = function (n, t, sub, go) {
      return '<button class="kpi" data-act="go" data-go="' + go + '"><b>' + n + "</b><span>" + t + "</span>" + (sub ? "<small>" + sub + "</small>" : "") + "</button>";
    };
    view.innerHTML =
      pageHead(hello, "Here is the shop today.", '<button class="btn" data-act="refresh">' + I.refresh + "Refresh</button>") +
      '<div class="kpis">' +
        kpi(newOnes.length, "New orders", "Waiting to be confirmed", "placed") +
        kpi(toDeliver.length, "To deliver", "Confirmed, packed or on the way", "active") +
        kpi(unpaid.length, "Unpaid", money(sum(unpaid)) + " in items", "unpaid") +
        kpi(money(sum(week)), "Sales this week", week.length + " order" + (week.length === 1 ? "" : "s") + " · " + today.length + " today", "all") +
      "</div>" +
      '<div class="ov-grid">' +
        '<section class="card"><div class="card-head"><h2>Latest orders</h2><button class="link" data-act="go" data-go="all">See all</button></div>' +
          (orders.length ? '<div class="olist">' + orders.slice(0, 6).map(orderRow).join("") + "</div>" : '<p class="empty">No orders yet. New orders appear here with a sound while this page is open.</p>') +
        "</section>" +
        '<section class="card"><div class="card-head"><h2>Running low</h2><button class="link" data-act="go-products">Products</button></div>' +
          (low.length ? '<ul class="lowlist">' + low.slice(0, 8).map(function (p) {
            return '<li><span class="lthumb">' + (p.image_url ? '<img src="' + esc(imgSrc(p.image_url)) + '" alt="">' : "") + "</span><span>" + esc(p.name) +
              '</span><b class="' + (p.stock === 0 ? "zero" : "") + '">' + (p.stock === 0 ? "Sold out" : p.stock + " left") + "</b></li>";
          }).join("") + "</ul>" : '<p class="empty">Everything has more than ' + LOW_STOCK + " in stock.</p>") +
        "</section>" +
      "</div>";
  }

  /* ---------------- orders list ---------------- */
  function orderRow(o) {
    return '<button class="orow" data-act="open" data-id="' + esc(o.id) + '">' +
      '<span class="orow-no">' + esc(o.order_number) + "<small>" + esc(ago(o.created_at)) + "</small></span>" +
      '<span class="orow-who">' + esc(o.customer_name) + "<small>" + itemCount(o) + " item" + (itemCount(o) === 1 ? "" : "s") + (o.state ? " · " + esc(o.state) : "") + "</small></span>" +
      '<span class="orow-money">' + money(o.total) + "<small>" + esc(METHODS[o.payment_method] || o.payment_method) + "</small></span>" +
      '<span class="orow-tags">' + chip(o.status) + payPill(o) + "</span>" +
      "</button>";
  }

  function orderMatches(o) {
    var f = ordFilter;
    if (f === "active" && ["confirmed", "packed", "out_for_delivery"].indexOf(o.status) === -1) return false;
    if (f === "unpaid" && (o.payment_status !== "unpaid" || o.status === "cancelled")) return false;
    if (["all", "active", "unpaid"].indexOf(f) === -1 && o.status !== f) return false;
    var q = ordSearch.toLowerCase();
    return !q || (o.order_number + " " + o.customer_name + " " + o.phone).toLowerCase().indexOf(q) !== -1;
  }

  function renderOrders() {
    var view = document.getElementById("view");
    if (!view || tab !== "orders") return;
    var count = function (f) { var keep = ordFilter, s = ordSearch; ordFilter = f; ordSearch = ""; var n = orders.filter(orderMatches).length; ordFilter = keep; ordSearch = s; return n; };
    var filters = [["all", "All"], ["placed", "New"], ["active", "To deliver"], ["unpaid", "Unpaid"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
    view.innerHTML =
      pageHead("Orders", "Tap an order to track it, update it and message the customer.", '<button class="btn" data-act="refresh">' + I.refresh + "Refresh</button>") +
      '<div class="toolbar"><label class="searchbox">' + I.search + '<input type="search" placeholder="Order number, name or phone" data-act="osearch" value="' + esc(ordSearch) + '" aria-label="Search orders"></label></div>' +
      '<div class="chips" role="toolbar" aria-label="Filter orders">' + filters.map(function (f) {
        return '<button class="fchip' + (ordFilter === f[0] ? " on" : "") + '" data-act="ofilter" data-f="' + f[0] + '">' + f[1] + " <b>" + count(f[0]) + "</b></button>";
      }).join("") + "</div>" +
      '<div class="card"><div class="olist" id="olist">' + orderListHtml() + "</div></div>";
  }
  function orderListHtml() {
    var list = orders.filter(orderMatches);
    return list.length ? list.map(orderRow).join("") : '<p class="empty">No orders here.</p>';
  }

  /* ---------------- one order: the owner's tracker ---------------- */
  function openPanel(id) {
    var o = findOrder(id);
    if (!o) return;
    panelId = id;
    var panel = document.getElementById("panel");
    panel.innerHTML = panelHtml(o, null);
    panel.classList.add("open"); panel.setAttribute("aria-hidden", "false");
    document.getElementById("panelBack").classList.add("open");
    document.body.style.overflow = "hidden";
    wirePanel(o);
    loadEvents(o);
    setTimeout(function () { var c = document.getElementById("panelClose"); if (c) c.focus(); }, 60);
  }

  function closePanel() {
    var panel = document.getElementById("panel");
    if (!panel || !panel.classList.contains("open")) return;
    panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true");
    document.getElementById("panelBack").classList.remove("open");
    document.body.style.overflow = "";
    panelId = null;
    renderView();
  }

  function stepperHtml(status) {
    if (status === "cancelled") return '<div class="cancelled-note">This order was cancelled. Its items went back into stock.</div>';
    var idx = FLOW.indexOf(status);
    return '<ol class="stepper">' + FLOW.map(function (s, i) {
      var cls = i < idx ? "done" : i === idx ? "now" : "";
      return '<li class="' + cls + '"><span class="st-ic">' + (i < idx ? I.check : STEP_ICON[s]) + "</span><span>" + esc(label(STATUSES, s)) + "</span></li>";
    }).join("") + "</ol>";
  }

  function eventsHtml(events) {
    if (!events) return '<p class="empty small">Loading history…</p>';
    if (!events.length) return '<p class="empty small">No history yet.</p>';
    return '<ul class="timeline">' + events.slice().reverse().map(function (e) {
      var name = label(STATUSES, e.status);
      if (e.status === "paid") name = "Payment received"; else if (e.status === "payment_check") name = "Payment to check";
      return "<li><b>" + esc(e.status === "placed" && e.note === "Order received" ? "Order placed" : name) + "</b>" +
        (e.note && e.note !== "Order received" ? "<p>" + esc(e.note) + "</p>" : "") + "<small>" + esc(fmtDate(e.created_at)) + "</small></li>";
    }).join("") + "</ul>";
  }

  function panelHtml(o, events) {
    var cancelled = o.status === "cancelled";
    var next = FLOW[FLOW.indexOf(o.status) + 1];
    var items = (o.order_items || []).map(function (i) {
      var p = products.filter(function (x) { return x.id === i.product_id; })[0];
      return '<li><span class="lthumb">' + (p && p.image_url ? '<img src="' + esc(imgSrc(p.image_url)) + '" alt="">' : "") + "</span>" +
        "<span>" + esc(i.name) + "<small>" + money(i.unit_price) + " × " + esc(i.quantity) + "</small></span><b>" + money(i.unit_price * i.quantity) + "</b></li>";
    }).join("");
    var sel = function (field, list, cur, disabled) {
      return '<select data-f="' + field + '"' + (disabled ? " disabled" : "") + ">" +
        list.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === cur ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select>";
    };
    var txt = function (field, v, ph, type) { return '<input data-f="' + field + '" type="' + (type || "text") + '" value="' + esc(v || "") + '" placeholder="' + esc(ph || "") + '">'; };

    return (
      '<div class="panel-head"><div><h2 id="panelTitle">' + esc(o.order_number) + "</h2><p>" + esc(fmtDate(o.created_at)) + "</p></div>" +
        '<div class="panel-tags">' + chip(o.status) + payPill(o) + "</div>" +
        '<button class="icon-x" id="panelClose" aria-label="Close">' + I.close + "</button></div>" +
      '<div class="panel-body">' +
        stepperHtml(o.status) +
        (!cancelled && next ? '<button class="btn primary big wide" data-p="advance" data-next="' + next + '">' + I.check + esc(NEXT_LABEL[o.status]) + "</button>" : "") +
        (o.status === "delivered" ? '<p class="done-note">Delivered. Nice work.</p>' : "") +

        '<div class="pgrid">' +
          '<section class="pcard"><h3>Customer</h3><p class="cust">' + esc(o.customer_name) + "</p>" +
            '<p class="muted">' + esc(o.address) + (o.state ? ", " + esc(o.state) : "") + "</p>" +
            (o.email ? '<p class="muted">' + esc(o.email) + "</p>" : "") +
            (o.note ? '<p class="cnote"><b>Their note:</b> ' + esc(o.note) + "</p>" : "") +
            '<div class="row-btns"><a class="btn" href="tel:' + esc(o.phone) + '">' + I.phone + esc(o.phone) + "</a>" +
            '<a class="btn wa" target="_blank" rel="noopener" id="waBtn" href="#">' + I.chat + "WhatsApp update</a></div></section>" +
          '<section class="pcard"><h3>Items</h3><ul class="pitems">' + items + "</ul>" +
            '<div class="sums"><div><span>Items</span><span>' + money(o.subtotal) + "</span></div>" +
            "<div><span>Delivery</span><span>" + (o.delivery_fee > 0 ? money(o.delivery_fee) : "Not set") + "</span></div>" +
            '<div class="tot"><span>Total</span><span>' + money(o.total) + "</span></div>" +
            '<div><span>Payment</span><span>' + esc(METHODS[o.payment_method] || o.payment_method) + "</span></div></div></section>" +
        "</div>" +

        '<section class="pcard"><h3>Update this order</h3><div class="oedit" id="oedit">' +
          "<label>Status" + sel("status", STATUSES, o.status, cancelled) + "</label>" +
          "<label>Payment" + sel("payment_status", PAY, o.payment_status, false) + "</label>" +
          '<label>Delivery fee (₦)<input data-f="delivery_fee" inputmode="numeric" value="' + esc(o.delivery_fee) + '"></label>' +
          "<label>Rider name" + txt("rider_name", o.rider_name) + "</label>" +
          "<label>Rider phone" + txt("rider_phone", o.rider_phone, "", "tel") + "</label>" +
          "<label>Tracking link" + txt("tracking_link", o.tracking_link, "https://", "url") + "</label>" +
          '<label class="wide">Message to the customer <span class="opt">(shown on their tracking page)</span>' + txt("tracking_note", o.tracking_note, "e.g. Your rider will call before arriving") + "</label>" +
        "</div>" +
        '<button class="btn primary" data-p="save">Save changes</button></section>' +

        '<section class="pcard"><h3>History</h3>' +
          '<form class="addnote" id="noteForm"><input name="note" placeholder="Add a note to the history (the customer can see it)" maxlength="300" aria-label="Add a note"><button class="btn" type="submit">Add</button></form>' +
          '<div id="events">' + eventsHtml(events) + "</div></section>" +
      "</div>"
    );
  }

  function wirePanel(o) {
    var panel = document.getElementById("panel");
    document.getElementById("panelClose").addEventListener("click", closePanel);
    document.getElementById("waBtn").href = "https://wa.me/" + intlPhone(o.phone) + "?text=" + encodeURIComponent(waText(o));
    panel.querySelectorAll("[data-p]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-p");
        if (a === "save") saveOrder(o.id, b);
        else if (a === "advance") quickStatus(o.id, b.getAttribute("data-next"), b);
      });
    });
    document.getElementById("noteForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var input = ev.target.elements.note, note = input.value.trim();
      if (!note) return;
      var btn = ev.target.querySelector("button"); btn.disabled = true;
      sbc.from("order_events").insert({ order_id: o.id, status: o.status, note: note }).then(function (r) {
        btn.disabled = false;
        if (r.error) { toast(errMsg(r.error), true); return; }
        input.value = ""; toast("Note added"); loadEvents(o);
      });
    });
  }

  function loadEvents(o) {
    sbc.from("order_events").select("*").eq("order_id", o.id).order("created_at", { ascending: true }).then(function (r) {
      var box = document.getElementById("events");
      if (!box || panelId !== o.id) return;
      box.innerHTML = r.error ? '<p class="empty small">Could not load the history.</p>' : eventsHtml(r.data || []);
    });
  }

  function refreshPanel(id) {
    return loadOrders().then(function () {
      var o = findOrder(id);
      if (!o || panelId !== id) return;
      document.getElementById("panel").innerHTML = panelHtml(o, null);
      wirePanel(o); loadEvents(o);
    });
  }

  function quickStatus(id, next, btn) {
    btn.disabled = true;
    sbc.from("orders").update({ status: next }).eq("id", id).select().then(function (r) {
      btn.disabled = false;
      if (r.error || !r.data || r.data.length === 0) { toast(r.error ? errMsg(r.error) : "Nothing was saved. Are you signed in as the owner?", true); return; }
      toast("Marked as " + label(STATUSES, next).toLowerCase() + ". Send the customer a WhatsApp update.");
      refreshPanel(id);
    });
  }

  // The customer-facing tracking page, but only when this dashboard is on the real website (not on your own computer).
  function trackUrl(no) {
    try {
      var h = location.hostname;
      if (!h || h === "localhost" || h === "127.0.0.1") return "";
      return new URL("../track.html?order=" + encodeURIComponent(no), location.href).href;
    } catch (e) { return ""; }
  }

  function waText(o) {
    var t = "Hello " + o.customer_name + ", this is " + CONFIG.brandName + " about your order " + o.order_number + ". Status: " + label(STATUSES, o.status) + ".";
    if (o.delivery_fee > 0) t += " Delivery fee: " + money(o.delivery_fee) + ". Total: " + money(o.total) + ".";
    if (o.status === "out_for_delivery") {
      if (o.rider_name || o.rider_phone) t += " Your rider: " + [o.rider_name, o.rider_phone].filter(Boolean).join(", ") + ".";
      if (o.tracking_link) t += " Track here: " + o.tracking_link;
    }
    if (o.tracking_note) t += " " + o.tracking_note;
    var tu = trackUrl(o.order_number);
    if (tu) t += " Follow your order here, using your phone number: " + tu;
    return t;
  }

  function saveOrder(id, btn) {
    var box = document.getElementById("oedit");
    var o = findOrder(id);
    if (!box || !o) return;
    function val(f) { return box.querySelector('[data-f="' + f + '"]').value.trim(); }
    var fee = parseWhole(val("delivery_fee"));
    if (isNaN(fee)) { toast("Delivery fee must be a whole number of Naira.", true); return; }
    var link = val("tracking_link");
    if (link && !/^https?:\/\//i.test(link)) { toast("The tracking link must start with http:// or https://", true); return; }
    var patch = {
      status: val("status"), payment_status: val("payment_status"), delivery_fee: fee,
      rider_name: val("rider_name") || null, rider_phone: val("rider_phone") || null,
      tracking_link: link || null, tracking_note: val("tracking_note") || null
    };
    if (patch.status === "cancelled" && o.status !== "cancelled" &&
        !confirm("Cancel this order? The items go back into stock, and a cancelled order cannot be reopened.")) return;
    btn.disabled = true; btn.textContent = "Saving…";
    sbc.from("orders").update(patch).eq("id", id).select().then(function (r) {
      btn.disabled = false; btn.textContent = "Save changes";
      if (r.error || !r.data || r.data.length === 0) { toast(r.error ? errMsg(r.error) : "Nothing was saved. Are you signed in as the owner?", true); return; }
      toast("Order saved");
      refreshPanel(id);
    });
  }

  /* ---------------- products ---------------- */
  function loadProducts() {
    return sbc.from("products").select("*").order("created_at", { ascending: false }).limit(1000).then(function (r) {
      if (r.error) { toast(errMsg(r.error), true); return; }
      products = (r.data || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    });
  }

  function loadOrders() {
    return sbc.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(200).then(function (r) {
      if (r.error) { toast(errMsg(r.error), true); return; }
      orders = r.data || [];
    });
  }

  function productCard(p) {
    var low = p.active && p.stock <= LOW_STOCK;
    return (
      '<article class="pcard prod' + (p.active ? "" : " off") + '" data-id="' + esc(p.id) + '">' +
        '<div class="prod-img">' + (p.image_url ? '<img src="' + esc(imgSrc(p.image_url)) + '" alt="" loading="lazy">' : "") +
          '<div class="prod-tags">' + (p.tag ? '<span class="tag ' + esc(p.tag) + '">' + (p.tag === "new" ? "New" : "Deal") + "</span>" : "") +
          (p.active ? "" : '<span class="tag hid">Hidden</span>') + "</div></div>" +
        '<div class="prod-info"><b>' + esc(p.name) + "</b><span>" + esc(catName(p.category)) + " · " + money(p.price) + (p.was ? ' <s>' + money(p.was) + "</s>" : "") + "</span></div>" +
        '<div class="prod-foot"><div class="stepper-in' + (low ? " low" : "") + '" title="Stock">' +
          '<button data-act="stockdec" data-id="' + esc(p.id) + '" aria-label="One less in stock">−</button>' +
          '<input type="number" min="0" step="1" value="' + esc(p.stock) + '" data-act="stock" data-id="' + esc(p.id) + '" aria-label="Stock for ' + esc(p.name) + '">' +
          '<button data-act="stockinc" data-id="' + esc(p.id) + '" aria-label="One more in stock">+</button></div>' +
          '<button class="btn small" data-act="edit" data-id="' + esc(p.id) + '">Edit</button></div>' +
      "</article>"
    );
  }

  function productListHtml() {
    var q = search.toLowerCase();
    var list = products.filter(function (p) {
      if (catFilter === "low" && !(p.active && p.stock <= LOW_STOCK)) return false;
      if (catFilter === "hidden" && p.active) return false;
      if (["all", "low", "hidden"].indexOf(catFilter) === -1 && p.category !== catFilter) return false;
      return !q || (p.name + " " + p.category).toLowerCase().indexOf(q) !== -1;
    });
    var c = document.getElementById("pcount");
    if (c) c.textContent = list.length + " of " + products.length;
    return list.length ? list.map(productCard).join("") : '<p class="empty">No products match.</p>';
  }

  function renderProducts() {
    var view = document.getElementById("view");
    if (!view || tab !== "products") return;
    var cats = [];
    products.forEach(function (p) { if (cats.indexOf(p.category) === -1) cats.push(p.category); });
    var filters = [["all", "All"]].concat(cats.map(function (c) { return [c, catName(c)]; }), [["low", "Running low"], ["hidden", "Hidden"]]);
    view.innerHTML =
      pageHead("Products", "Change stock with − and +, it saves straight away. Edit to change prices, photos and details.",
        '<button class="btn primary" data-act="add">' + I.plus + "Add product</button>") +
      '<div class="toolbar"><label class="searchbox">' + I.search + '<input type="search" placeholder="Search products" data-act="search" value="' + esc(search) + '" aria-label="Search products"></label><span class="count" id="pcount"></span></div>' +
      '<div class="chips">' + filters.map(function (f) {
        return '<button class="fchip' + (catFilter === f[0] ? " on" : "") + '" data-act="pfilter" data-f="' + esc(f[0]) + '">' + esc(f[1]) + "</button>";
      }).join("") + "</div>" +
      '<div class="prods" id="plist"></div>';
    document.getElementById("plist").innerHTML = productListHtml();
  }

  function saveStock(id, n, input) {
    var p = products.filter(function (x) { return x.id === id; })[0];
    if (isNaN(n) || n < 0) { toast("Stock must be a whole number, 0 or more.", true); if (input && p) input.value = p.stock; return; }
    sbc.from("products").update({ stock: n }).eq("id", id).select().then(function (r) {
      if (r.error || !r.data || r.data.length === 0) { toast(r.error ? errMsg(r.error) : "Could not save. Are you signed in as the owner?", true); if (input && p) input.value = p.stock; return; }
      if (p) p.stock = n;
      var card = document.querySelector('.prod[data-id="' + id.replace(/"/g, "") + '"]');
      if (card && p) card.outerHTML = productCard(p);
      toast("Stock saved: " + n);
    });
  }

  function slug(s) {
    var t = String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28);
    return (t || "item") + "-" + Date.now().toString(36).slice(-4);
  }

  function catOptions(cur) {
    var cats = DEFAULT_CATS.slice();
    products.forEach(function (p) { if (cats.indexOf(p.category) === -1) cats.push(p.category); });
    if (cur && cats.indexOf(cur) === -1) cats.push(cur);
    return cats.map(function (c) { return '<option value="' + esc(c) + '"' + (c === cur ? " selected" : "") + ">" + esc(catName(c)) + "</option>"; }).join("");
  }

  function openProductForm(p) {
    var isNew = !p; p = p || { name: "", category: "Bags", price: "", was: "", tag: "", stock: 1, description: "", active: true, image_url: "" };
    var back = document.createElement("div");
    back.className = "modal-back"; back.id = "modalBack";
    back.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="pformTitle"><div class="modal-head"><h2 id="pformTitle">' + (isNew ? "Add a product" : "Edit product") + "</h2>" +
      '<button class="icon-x" id="pclose" aria-label="Close">' + I.close + "</button></div>" +
      '<form id="pform" novalidate><div class="pform-grid">' +
      '<div class="photo"><label class="photo-drop" for="pphoto">' + (p.image_url ? '<img id="pprev" src="' + esc(imgSrc(p.image_url)) + '" alt="">' : '<span id="pprev">' + I.plus + "Add a photo</span>") + "</label>" +
      '<input type="file" id="pphoto" name="photo" accept="image/*" class="sr-only"><p class="hint">Square photos look best. Any size: it is shrunk for you.</p></div>' +
      "<div>" +
      '<label>Name<input name="name" value="' + esc(p.name) + '" required></label>' +
      '<div class="row2"><label>Category<select name="category">' + catOptions(p.category) + "</select></label>" +
      '<label>Label<select name="tag"><option value="">None</option><option value="new"' + (p.tag === "new" ? " selected" : "") + '>New</option><option value="deal"' + (p.tag === "deal" ? " selected" : "") + ">Deal</option></select></label></div>" +
      '<div class="row3"><label>Price (₦)<input name="price" inputmode="numeric" value="' + esc(p.price) + '"></label>' +
      '<label>Old price <span class="opt">(deals)</span><input name="was" inputmode="numeric" value="' + esc(p.was || "") + '"></label>' +
      '<label>Stock<input name="stock" inputmode="numeric" value="' + esc(p.stock) + '"></label></div>' +
      '<label>Description <span class="opt">(shown on the product)</span><textarea name="description" rows="3">' + esc(p.description || "") + "</textarea></label>" +
      '<label class="check"><input type="checkbox" name="active"' + (p.active ? " checked" : "") + "> Show in the shop</label>" +
      "</div></div>" +
      '<div class="err" id="perr" role="alert"></div><div class="actions">' +
      (isNew ? "" : '<button type="button" class="btn danger" id="pdel">Delete</button>') +
      '<span class="spacer"></span><button type="button" class="btn" id="pcancel">Cancel</button><button type="submit" class="btn primary" id="psave">' + (isNew ? "Add product" : "Save") + "</button></div></form></div>";
    document.body.appendChild(back);
    var form = document.getElementById("pform");
    function close() { back.remove(); }
    document.getElementById("pcancel").addEventListener("click", close);
    document.getElementById("pclose").addEventListener("click", close);
    back.addEventListener("click", function (ev) { if (ev.target === back) close(); });
    form.elements.name.focus();
    form.elements.photo.addEventListener("change", function () {
      var f = form.elements.photo.files[0];
      if (f) document.getElementById("pprev").outerHTML = '<img id="pprev" src="' + URL.createObjectURL(f) + '" alt="">';
    });
    if (!isNew) document.getElementById("pdel").addEventListener("click", function () {
      if (!confirm('Delete "' + p.name + '" for good? Orders already placed keep their record. (To just hide it, untick "Show in the shop" instead.)')) return;
      sbc.from("products").delete().eq("id", p.id).select().then(function (r) {
        if (r.error || !r.data || r.data.length === 0) { toast(r.error ? errMsg(r.error) : "Could not delete.", true); return; }
        close(); toast("Deleted"); loadProducts().then(renderProducts);
      });
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var err = document.getElementById("perr"), btn = document.getElementById("psave");
      var f = form.elements;
      var name = f.name.value.trim(), category = f.category.value.trim();
      var price = parseWhole(f.price.value), stock = parseWhole(f.stock.value);
      var wasRaw = f.was.value.trim(), was = wasRaw === "" ? null : parseWhole(wasRaw);
      if (!name) { err.textContent = "Please enter a name."; return; }
      if (isNaN(price)) { err.textContent = "Price must be a whole number of Naira, without commas or ₦."; return; }
      if (isNaN(stock)) { err.textContent = "Stock must be a whole number, 0 or more."; return; }
      if (was !== null && isNaN(was)) { err.textContent = "Old price must be a whole number, or left empty."; return; }
      err.textContent = ""; btn.disabled = true; btn.textContent = "Saving…";
      var id = isNew ? slug(name) : p.id;
      var row = { name: name, category: category, price: price, was: was, tag: f.tag.value || null, stock: stock, description: f.description.value.trim() || null, active: f.active.checked };
      var file = f.photo.files[0];
      var step = file ? uploadPhoto(file, id).then(function (url) { row.image_url = url; }) : Promise.resolve();
      step.then(function () {
        var q = isNew ? sbc.from("products").insert(Object.assign({ id: id }, row)) : sbc.from("products").update(row).eq("id", id);
        return q.select();
      }).then(function (r) {
        if (r.error) throw r.error;
        if (!r.data || r.data.length === 0) throw new Error("Nothing was saved. Are you signed in as the owner?");
        close(); toast(isNew ? "Product added" : "Saved"); return loadProducts().then(renderProducts);
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = isNew ? "Add product" : "Save"; err.textContent = errMsg(e);
      });
    });
  }

  // Shrinks a phone photo to at most 900px wide and saves it as a small WebP (or JPEG if WebP is unavailable).
  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        try {
          var scale = Math.min(1, 900 / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (blob) resolve(blob);
            else c.toBlob(function (jpg) { jpg ? resolve(jpg) : reject(new Error("Could not prepare the photo.")); }, "image/jpeg", 0.85);
          }, "image/webp", 0.85);
        } catch (e) { reject(new Error("Could not prepare the photo.")); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("That file is not a photo we can read.")); };
      img.src = url;
    });
  }

  function uploadPhoto(file, id) {
    return shrinkImage(file).then(function (blob) {
      var ext = blob.type === "image/jpeg" ? "jpg" : "webp";
      var path = "products/" + id + "-" + Date.now() + "." + ext;
      return sbc.storage.from("product-images").upload(path, blob, { contentType: blob.type || "image/webp" }).then(function (r) {
        if (r.error) throw new Error("Photo upload failed: " + errMsg(r.error));
        return sbc.storage.from("product-images").getPublicUrl(path).data.publicUrl;
      });
    });
  }

  /* ---------------- events ---------------- */
  function onViewClick(ev) {
    var el = ev.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act"), id = el.getAttribute("data-id");
    if (act === "add") openProductForm(null);
    else if (act === "edit") openProductForm(products.filter(function (p) { return p.id === id; })[0]);
    else if (act === "open") openPanel(id);
    else if (act === "refresh") setTab(tab);
    else if (act === "go") { ordFilter = el.getAttribute("data-go"); ordSearch = ""; setTab("orders"); }
    else if (act === "go-products") { catFilter = "low"; setTab("products"); }
    else if (act === "ofilter") { ordFilter = el.getAttribute("data-f"); renderOrders(); }
    else if (act === "pfilter") { catFilter = el.getAttribute("data-f"); renderProducts(); }
    else if (act === "stockinc" || act === "stockdec") {
      var p = products.filter(function (x) { return x.id === id; })[0];
      if (p) saveStock(id, Math.max(0, p.stock + (act === "stockinc" ? 1 : -1)));
    }
  }
  function onViewChange(ev) {
    var el = ev.target, act = el.getAttribute && el.getAttribute("data-act");
    if (act === "stock") saveStock(el.getAttribute("data-id"), parseWhole(el.value), el);
  }
  function onViewInput(ev) {
    var el = ev.target, act = el.getAttribute && el.getAttribute("data-act");
    if (act === "search") { search = el.value.trim(); document.getElementById("plist").innerHTML = productListHtml(); }
    else if (act === "osearch") { ordSearch = el.value.trim(); document.getElementById("olist").innerHTML = orderListHtml(); }
  }

  /* ---------------- start ---------------- */
  if (typeof CONFIG === "undefined") {
    notice("Settings file did not load", "js/config.js could not be found. Check that the file exists in the js folder, then reload this page.");
    return;
  }
  if (!window.supabase) {
    notice("Database library did not load", "js/vendor/supabase.js could not be found. Check that the js/vendor folder is in your project, then reload this page.");
    return;
  }
  if (!CONFIG.supabaseUrl || !CONFIG.supabaseKey) {
    notice("Database keys missing", "Your js/config.js has no supabaseUrl or supabaseKey lines. Add them (see README), then reload this page.");
    return;
  }
  document.title = "Owner dashboard | " + CONFIG.brandName; baseTitle = document.title;
  sbc = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
  sbc.auth.getSession().then(function (r) {
    var s = r.data && r.data.session;
    if (s) checkOwner(s.user); else showLogin();
  }).catch(function () { showLogin(); });
})();
