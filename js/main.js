"use strict";
/* MAIN: menu, categories, product grid, product details, sheets and start-up. Load this file last. */

var PAGE_SIZE = 12;          // products shown before "Show more"
var shownCount = PAGE_SIZE;

// What each category is called on the website. The database names stay the same.
var CAT_LABEL = { All: "All", Appliances: "Home", New: "New in", Deals: "Deals", Signature: "Signature" };
function catLabel(c) { return CAT_LABEL[c] || c; }

var ICON = {
  truck: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
  card: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
  bank: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 10l8-6 8 6"/><path d="M6 10v9h12v-9M10 14v5M14 14v5"/></svg>',
  pin: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  box: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.2-3.8 4-5.7 7.5-5.7s6.3 1.9 7.5 5.7"/></svg>',
  chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/></svg>',
  shield: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tick: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  bag: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8.5h14l-1.2 12H6.2z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/></svg>'
};

function isSignature(p) { return p.price >= (CONFIG.signatureMinPrice || Infinity); }

// The filter list is built from the products that exist, so a new category shows up by itself
// and an empty one never shows.
function tabList() {
  var preferred = ["Bags", "Accessories", "Appliances", "Men"];
  var cats = [];
  PRODUCTS.forEach(function (p) { if (cats.indexOf(p.category) === -1) cats.push(p.category); });
  cats.sort(function (a, b) {
    var ia = preferred.indexOf(a), ib = preferred.indexOf(b);
    if (ia === -1) ia = 99; if (ib === -1) ib = 99;
    return ia !== ib ? ia - ib : a.localeCompare(b);
  });
  var extra = [];
  if (PRODUCTS.some(function (p) { return p.tag === "new"; })) extra.push("New");
  if (PRODUCTS.some(function (p) { return p.tag === "deal"; })) extra.push("Deals");
  if (PRODUCTS.some(isSignature)) extra.push("Signature");
  return ["All"].concat(cats, extra);
}

function matchesCategory(p) {
  if (state.category === "All") return true;
  if (state.category === "New") return p.tag === "new";
  if (state.category === "Deals") return p.tag === "deal";
  if (state.category === "Signature") return isSignature(p);
  return p.category === state.category;
}

function filtered() {
  var q = state.query.toLowerCase();
  return PRODUCTS.filter(function (p) {
    return matchesCategory(p) && (!q || p.name.toLowerCase().indexOf(q) !== -1 || String(p.category).toLowerCase().indexOf(q) !== -1);
  });
}

function scrollToShop() {
  var el = document.getElementById("shop");
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function goCategory(cat) {
  state.category = cat;
  state.query = "";
  shownCount = PAGE_SIZE;
  document.getElementById("searchInput").value = "";
  closeMenu();
  renderTabs();
  renderProducts();
  scrollToShop();
}
window.goCategory = goCategory;

function goSearch(q) {
  state.category = "All";
  state.query = q;
  shownCount = PAGE_SIZE;
  closeMenu();
  renderTabs();
  renderProducts();
  scrollToShop();
}

function renderTabs() {
  var tabs = tabList();
  var tabsEl = document.getElementById("tabsInner");
  tabsEl.innerHTML = tabs.map(function (t) {
    var on = state.category === t && !state.query;
    return '<button class="tab' + (on ? " active" : "") + '" data-tab="' + esc(t) + '" aria-pressed="' + on + '">' + esc(catLabel(t)) + "</button>";
  }).join("");
  tabsEl.querySelectorAll(".tab").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.category = btn.getAttribute("data-tab");
      state.query = "";
      shownCount = PAGE_SIZE;
      renderTabs();
      renderProducts();
    });
  });

  // Main menu (computer), phone menu and footer use the same list, without "All".
  var navItems = tabs.filter(function (t) { return t !== "All"; });
  function navHtml() {
    return navItems.map(function (t) {
      return '<button data-nav="' + esc(t) + '"' + (t === "Signature" ? ' class="sig"' : (state.category === t ? ' class="active"' : "")) + ">" + esc(catLabel(t)) + "</button>";
    }).join("");
  }
  ["mainNav", "menuNav", "footerShop"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = navHtml();
    el.querySelectorAll("[data-nav]").forEach(function (b) {
      b.addEventListener("click", function () { goCategory(b.getAttribute("data-nav")); });
    });
  });
}

function stockInfo(p) {
  var left = available(p);
  if (p.stock <= 0) return { cls: "out", text: "Sold out", left: 0 };
  if (left <= 0) return { cls: "low", text: "All in your bag", left: 0 };
  if (left <= 3) return { cls: "low", text: "Only " + left + " left", left: left };
  return { cls: "", text: "In stock", left: left };
}

function renderProducts() {
  var grid = document.getElementById("productGrid");
  var list = filtered();
  var title = state.query ? "Results for \u201c" + state.query + "\u201d" : (state.category === "All" ? "The collection" : catLabel(state.category));
  document.getElementById("shopTitle").textContent = title;
  var moreBtn = document.getElementById("moreBtn");

  if (list.length === 0) {
    grid.innerHTML = '<div class="empty-state"><h3>Nothing here yet</h3><p>' +
      (state.query ? "Try another word, or ask us on WhatsApp: we may have it in store." : "New pieces are on the way. Ask us on WhatsApp about what is coming.") + "</p></div>";
    moreBtn.hidden = true;
    return;
  }

  var visible = list.slice(0, shownCount);
  grid.innerHTML = visible.map(function (p) {
    var s = stockInfo(p);
    var badge = p.stock <= 0 ? '<span class="card-badge">Sold out</span>'
      : p.tag === "deal" ? '<span class="card-badge deal">Deal</span>'
      : p.tag === "new" ? '<span class="card-badge">New</span>' : "";
    return (
      '<article class="card' + (p.stock <= 0 ? " soldout" : "") + '" data-id="' + esc(p.id) + '">' +
        '<div class="card-media">' + badge + mediaFor(p) +
          '<button class="fab-add" data-id="' + esc(p.id) + '" aria-label="Add ' + esc(p.name) + ' to bag"' + (s.left <= 0 ? " disabled" : "") + ">" +
            ICON.plus + '<span class="lbl">Add to bag</span></button>' +
        "</div>" +
        '<div class="card-info">' +
          '<button class="name" data-open="' + esc(p.id) + '" style="text-align:left">' + esc(p.name) + "</button>" +
          '<div class="price-row"><span class="price">' + money(p.price) + "</span>" +
            (p.was ? '<span class="was">' + money(p.was) + "</span>" : "") + "</div>" +
          '<div class="stock-line ' + s.cls + '">' + s.text + "</div>" +
        "</div>" +
      "</article>"
    );
  }).join("");

  moreBtn.hidden = list.length <= shownCount;
  moreBtn.textContent = "Show more (" + (list.length - shownCount) + ")";

  grid.querySelectorAll(".card").forEach(function (cardEl) {
    cardEl.addEventListener("click", function (ev) {
      if (ev.target.closest(".fab-add")) return;
      openProductDetail(cardEl.getAttribute("data-id"));
    });
  });
  grid.querySelectorAll(".fab-add:not([disabled])").forEach(function (btn) {
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation(); // do not also open the product details
      var id = btn.getAttribute("data-id");
      addToCart(id);
      btn.classList.add("added");
      btn.innerHTML = ICON.tick + '<span class="lbl">Added</span>';
      var p = PRODUCTS.filter(function (x) { return x.id === id; })[0];
      showToast((p ? p.name : "Item") + " added to your bag");
      setTimeout(renderProducts, 900);
    });
  });
}

// Category tiles: each tile only shows when it has products.
var CAT_TILES = [
  { label: "Bags", sub: "Totes, shoulder and top-handle", img: "images/products/bags/bag14.webp", go: "Bags" },
  { label: "Clutches", sub: "For evenings and occasions", img: "images/products/bags/bag12.webp", q: "clutch" },
  { label: "Bag sets", sub: "Two and three-piece sets", img: "images/products/bags/bag6.webp", q: "set" },
  { label: "For the home", sub: "Kitchen and home", img: "images/products/appliances/app12.webp", go: "Appliances" },
  { label: "Accessories", sub: "The finishing touch", go: "Accessories" },
  { label: "Men", sub: "Bags and pieces for him", go: "Men" }
];

function renderCategories() {
  var el = document.getElementById("catGrid");
  var tiles = CAT_TILES.map(function (t) {
    var items = PRODUCTS.filter(function (p) {
      return t.go ? p.category === t.go : p.name.toLowerCase().indexOf(t.q) !== -1;
    });
    if (!items.length) return null;
    var withImg = items.filter(function (p) { return p.img; })[0];
    return { t: t, img: t.img || (withImg && withImg.img), count: items.length };
  }).filter(function (x) { return x && x.img; }).slice(0, 4);

  el.innerHTML = tiles.map(function (x) {
    return '<button class="cat-tile reveal" ' + (x.t.go ? 'data-go="' + esc(x.t.go) + '"' : 'data-q="' + esc(x.t.q) + '"') + ">" +
      '<img src="' + esc(x.img) + '" alt="" loading="lazy" width="400" height="500">' +
      "<span>" + esc(x.t.label) + "<small>" + esc(x.t.sub) + "</small></span></button>";
  }).join("");
  el.querySelectorAll("[data-go]").forEach(function (b) { b.addEventListener("click", function () { goCategory(b.getAttribute("data-go")); }); });
  el.querySelectorAll("[data-q]").forEach(function (b) { b.addEventListener("click", function () { goSearch(b.getAttribute("data-q")); }); });
  watchReveals(el);
}

function renderHeroCard() {
  var p = PRODUCTS.filter(function (x) { return x.id === "bag13"; })[0];
  var card = document.getElementById("heroCard");
  if (!p) { card.hidden = true; return; }
  document.getElementById("heroCardPrice").textContent = money(p.price) + (p.stock > 0 ? "" : " · sold out");
}

function openProductDetail(id) {
  var p = PRODUCTS.filter(function (pr) { return pr.id === id; })[0];
  if (!p) return;
  var s = stockInfo(p);

  function bodyHtml(qty) {
    return (
      '<div class="pd">' +
        '<div class="pd-media">' + mediaFor(p) + "</div>" +
        '<div class="pd-info">' +
          '<span class="pd-cat">' + esc(catLabel(p.category)) + (isSignature(p) ? " · Signature" : "") + "</span>" +
          '<h2 class="pd-name">' + esc(p.name) + "</h2>" +
          '<div class="pd-price-row"><span class="price">' + money(p.price) + "</span>" +
            (p.was ? '<span class="was">' + money(p.was) + "</span>" : "") +
            '<span class="pd-stock ' + s.cls + '">' + s.text + "</span></div>" +
          '<p class="pd-desc">' + esc(describe(p)) + "</p>" +
          (s.left <= 0 ? "" : (
            '<div class="pd-buy">' +
              '<div class="pd-qty-row">' +
                '<button class="qty-btn" id="pdDec" aria-label="One less"' + (qty <= 1 ? " disabled" : "") + ">−</button>" +
                '<span class="qty-val" id="pdQtyVal" aria-live="polite">' + qty + "</span>" +
                '<button class="qty-btn" id="pdInc" aria-label="One more"' + (qty >= s.left ? " disabled" : "") + ">+</button>" +
              "</div>" +
              '<button class="sheet-cta primary" id="pdAddBtn">' + ICON.bag + "Add to bag · " + money(p.price * qty) + "</button>" +
            "</div>"
          )) +
          '<a class="pd-ask" href="' + esc(waLink("Hi " + CONFIG.brandName + ", I'd like to ask about the " + p.name + ".")) + '" target="_blank" rel="noopener">' + ICON.chat + "Ask about this on WhatsApp</a>" +
          '<div class="pd-facts">' +
            "<div>" + ICON.truck + "<p style=\"margin:0\"><b>Delivered from Abuja</b><span>To every state. We confirm the delivery fee with you on WhatsApp.</span></p></div>" +
            "<div>" + ICON.card + "<p style=\"margin:0\"><b>Pay your way</b><span>Paystack, bank transfer, or on delivery within Abuja.</span></p></div>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function wire(qty) {
    var dec = document.getElementById("pdDec");
    var inc = document.getElementById("pdInc");
    var addBtn = document.getElementById("pdAddBtn");
    if (dec) dec.addEventListener("click", function () { renderBody(Math.max(1, qty - 1)); });
    if (inc) inc.addEventListener("click", function () { renderBody(Math.min(s.left, qty + 1)); });
    if (addBtn) addBtn.addEventListener("click", function () {
      addQtyToCart(p.id, qty);
      closeSheet();
      openCart();
    });
  }
  function renderBody(qty) {
    document.getElementById("infoSheetBody").innerHTML = bodyHtml(qty);
    wire(qty);
  }

  openSheet(catLabel(p.category), bodyHtml(1), true);
  wire(1);
}

// ---------- Sheets, drawers and menu ----------
var lastFocus = null;

function setOpen(el, open) {
  el.classList.toggle("open", open);
  el.setAttribute("aria-hidden", open ? "false" : "true");
}

function anyOpen() {
  return ["cartDrawer", "infoSheet", "menuDrawer"].some(function (id) { return document.getElementById(id).classList.contains("open"); });
}

function syncOverlay() {
  var open = anyOpen();
  document.getElementById("overlay").classList.toggle("open", open);
  document.body.style.overflow = open ? "hidden" : "";
  if (!open && lastFocus) { try { lastFocus.focus(); } catch (e) {} lastFocus = null; }
}

function openSheet(title, html, wide) {
  if (!anyOpen()) lastFocus = document.activeElement;
  var sheet = document.getElementById("infoSheet");
  document.getElementById("infoSheetTitle").textContent = title;
  document.getElementById("infoSheetBody").innerHTML = html;
  document.getElementById("infoSheetBody").scrollTop = 0;
  sheet.classList.toggle("wide", !!wide);
  setOpen(document.getElementById("cartDrawer"), false);
  setOpen(document.getElementById("menuDrawer"), false);
  setOpen(sheet, true);
  syncOverlay();
  setTimeout(function () { document.getElementById("infoSheetCloseBtn").focus(); }, 50);
}

function closeSheet() { setOpen(document.getElementById("infoSheet"), false); syncOverlay(); }

function openMenu() {
  lastFocus = document.activeElement;
  setOpen(document.getElementById("menuDrawer"), true);
  document.getElementById("menuBtn").setAttribute("aria-expanded", "true");
  syncOverlay();
  setTimeout(function () { document.getElementById("menuCloseBtn").focus(); }, 50);
}

function closeMenu() {
  var m = document.getElementById("menuDrawer");
  if (!m.classList.contains("open")) return;
  setOpen(m, false);
  document.getElementById("menuBtn").setAttribute("aria-expanded", "false");
  syncOverlay();
}

function closeAll() {
  closeCart();
  closeSheet();
  closeMenu();
}

var toastTimer = null;
function showToast(text) {
  var t = document.getElementById("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
}

function openAccountSheet() {
  openSheet("Help", (
    '<div class="account-row">' + ICON.user + "<span>No account needed. You order as a guest and we keep you updated on WhatsApp.</span></div>" +
    '<div class="account-row">' + ICON.box + '<span>Already ordered? <a href="track.html" style="text-decoration:underline">Track your order</a> with your order number and phone number.</span></div>' +
    '<div class="account-row">' + ICON.pin + "<span>We are in " + esc(CONFIG.address) + " and deliver to every state. Pay on delivery is available within Abuja.</span></div>" +
    '<a class="sheet-cta wa" href="' + esc(waLink("Hi " + CONFIG.brandName + ", I need help with an order.")) + '" target="_blank" rel="noopener">' + ICON.chat + "Chat with us on WhatsApp</a>"
  ));
}

function openPaySheet() {
  openSheet("Ways to pay", (
    '<div class="account-row">' + ICON.card + "<span><b>Paystack</b><br>Pay by card, bank transfer or USSD on Paystack's secure page. We never see your card details.</span></div>" +
    '<div class="account-row">' + ICON.truck + "<span><b>Pay on delivery</b><br>Within Abuja, pay the rider by transfer or cash when your order arrives.</span></div>" +
    '<div class="account-row">' + ICON.bank + "<span><b>Bank transfer</b><br>Transfer to our business account, then send the receipt on WhatsApp.</span></div>" +
    '<p style="margin-top:16px">Delivery fees depend on your location and the rider, so we confirm the fee with you on WhatsApp before it is paid.</p>'
  ));
}

// ---------- Scroll reveal ----------
var revealObserver = null;
function watchReveals(root) {
  var items = (root || document).querySelectorAll(".reveal:not(.in)");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("in"); }); return; }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  }
  items.forEach(function (el) { revealObserver.observe(el); });
}

// ---------- Wiring ----------
document.getElementById("menuBtn").addEventListener("click", openMenu);
document.getElementById("menuCloseBtn").addEventListener("click", closeMenu);

document.getElementById("searchToggle").addEventListener("click", function () {
  var row = document.getElementById("searchRow");
  var open = row.classList.toggle("open");
  this.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) setTimeout(function () { document.getElementById("searchInput").focus(); }, 150);
});

document.getElementById("searchForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  goSearch(document.getElementById("searchInput").value.trim());
});

document.getElementById("moreBtn").addEventListener("click", function () {
  shownCount += PAGE_SIZE;
  renderProducts();
});

document.getElementById("drawerCloseBtn").addEventListener("click", closeCart);
document.getElementById("infoSheetCloseBtn").addEventListener("click", closeSheet);
document.getElementById("overlay").addEventListener("click", closeAll);
document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeAll(); });

document.getElementById("cartOpenBtn").addEventListener("click", function () { lastFocus = this; openCart(); });
document.getElementById("accountBtn").addEventListener("click", openAccountSheet);
document.getElementById("footerPayLink").addEventListener("click", openPaySheet);
document.getElementById("heroCard").addEventListener("click", function () { openProductDetail("bag13"); });

document.querySelectorAll("[data-go]").forEach(function (b) {
  b.addEventListener("click", function (ev) { ev.preventDefault(); goCategory(b.getAttribute("data-go")); });
});

// Payment buttons in the bag. With the live database they go to the full checkout;
// without it, the shop falls back to ordering on WhatsApp.
document.getElementById("payCardBtn").addEventListener("click", function () {
  if (cartCount() === 0) return;
  if (sb && dbOnline) { startCheckout("card"); return; }
  closeCart();
  openSheet("Pay online", (
    "<p>Online payment is not available at the moment. You can still order on WhatsApp and pay by transfer, or on delivery within Abuja.</p>" +
    '<a class="sheet-cta wa" href="' + esc(waLink(orderLines("Payment: I'd like to pay online, please share how."))) + '" target="_blank" rel="noopener">' + ICON.chat + "Order on WhatsApp</a>"
  ));
});

document.getElementById("payWaBtn").addEventListener("click", function () {
  if (cartCount() === 0) return;
  if (sb && dbOnline) { startCheckout("cod"); return; }
  window.open(waLink(orderLines("Payment: on delivery (Abuja)")), "_blank");
  closeCart();
});

document.getElementById("payTransferBtn").addEventListener("click", function () {
  if (cartCount() === 0) return;
  if (sb && dbOnline) { startCheckout("transfer"); return; }
  closeCart();
  openSheet("Bank transfer", (
    "<p>Transfer <strong>" + money(cartTotal()) + "</strong> to the account below, then send us the receipt on WhatsApp so we can confirm and start packing.</p>" +
    bankBoxHtml() +
    '<a class="sheet-cta wa" href="' + esc(waLink(orderLines("Payment: bank transfer. I have sent the money, here is my receipt."))) + '" target="_blank" rel="noopener">' + ICON.chat + "I have sent it, tell the shop</a>"
  ));
  wireCopyButton();
});

// ---------- Fill in names, links and contact details from config.js ----------
document.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = CONFIG.brandName; });
document.title = CONFIG.brandName + " | Handbags, accessories and home pieces from Abuja";
document.getElementById("legalName").textContent = CONFIG.legalName;
document.getElementById("footerAddress").textContent = CONFIG.address;
document.getElementById("footerHours").textContent = CONFIG.openingHours;
document.getElementById("footerYear").textContent = new Date().getFullYear();
document.getElementById("waFloat").href = waLink("Hi " + CONFIG.brandName + ", I'd like to ask about a product.");
document.getElementById("footerWaLink").href = waLink("Hi " + CONFIG.brandName + ", I have a question.");
document.getElementById("menuWaLink").href = waLink("Hi " + CONFIG.brandName + ", I have a question.");
document.getElementById("joinWaLink").href = waLink("Hi " + CONFIG.brandName + ", please add me to your new arrivals list.");
(function socials() {
  var s = [
    ["instagram", "Instagram", '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".6" fill="currentColor"/>'],
    ["tiktok", "TikTok", '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.5 2.5 2.2 4 5 4.2"/>'],
    ["facebook", "Facebook", '<path d="M14.5 8H16V5h-2a4 4 0 0 0-4 4v2H8v3h2v6h3v-6h2.5l.5-3h-3V9.2a1.2 1.2 0 0 1 1.2-1.2z"/>']
  ];
  document.getElementById("socials").innerHTML = s.filter(function (x) { return CONFIG[x[0]]; }).map(function (x) {
    return '<a href="' + esc(CONFIG[x[0]]) + '" target="_blank" rel="noopener" aria-label="' + x[1] + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">' + x[2] + "</svg></a>";
  }).join("") + '<a href="' + esc(waLink("")) + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + ICON.chat + "</a>";
})();

// ---------- Start-up ----------
// Links from other pages can open a category or search: index.html?cat=Bags or ?q=clutch
(function readUrl() {
  var params = new URLSearchParams(location.search);
  if (params.get("cat")) state.category = params.get("cat");
  if (params.get("q")) state.query = params.get("q");
})();

function drawAll() {
  if (tabList().indexOf(state.category) === -1) state.category = "All";
  renderTabs();
  renderCategories();
  renderProducts();
  renderHeroCard();
  renderCart();
}

// Show products at once: the list saved from the last visit, or the built-in list.
// Then fetch the live list in the background and redraw only if it changed.
if (sb) loadProductCache();
drawAll();
watchReveals();
if (location.search) setTimeout(scrollToShop, 300);
if (sb) {
  var shownBefore = JSON.stringify(PRODUCTS);
  refreshProducts().then(function (live) {
    if (live && JSON.stringify(PRODUCTS) !== shownBefore) drawAll();
  });
}
