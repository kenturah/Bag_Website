"use strict";
/* CART: cart state (saved in the browser), totals, cart drawer and WhatsApp order messages. */
var state = { category: "All", query: "", cart: {} };

try {
    var saved = localStorage.getItem("totenest_cart");
    if (saved) state.cart = JSON.parse(saved);
  } catch (e) { /* start empty */ }

function money(n) { return "₦" + n.toLocaleString("en-NG"); }

function available(p) {
    return p.stock - (state.cart[p.id] || 0);
  }

function addToCart(id) {
    var product = PRODUCTS.filter(function (p) { return p.id === id; })[0];
    if (!product || available(product) <= 0) return;
    state.cart[id] = (state.cart[id] || 0) + 1;
    persistCart();
    renderCart();
  }

function addQtyToCart(id, qty) {
    var product = PRODUCTS.filter(function (p) { return p.id === id; })[0];
    if (!product) return;
    var current = state.cart[id] || 0;
    var max = product.stock;
    var next = current + qty;
    if (next > max) next = max;
    if (next <= 0) delete state.cart[id]; else state.cart[id] = next;
    persistCart();
    renderCart();
    renderProducts();
  }

function setQty(id, qty) {
    var product = PRODUCTS.filter(function (p) { return p.id === id; })[0];
    var max = product ? product.stock : Infinity;
    if (qty > max) qty = max;
    if (qty <= 0) delete state.cart[id]; else state.cart[id] = qty;
    persistCart();
    renderCart();
    renderProducts();
  }

function persistCart() {
    try { localStorage.setItem("totenest_cart", JSON.stringify(state.cart)); } catch (e) {}
  }

function cartEntries() {
    return Object.keys(state.cart).map(function (id) {
      var product = PRODUCTS.filter(function (p) { return p.id === id; })[0];
      return product ? { product: product, qty: state.cart[id] } : null;
    }).filter(Boolean);
  }

function cartTotal() { return cartEntries().reduce(function (s, e) { return s + e.product.price * e.qty; }, 0); }

function cartCount() { return cartEntries().reduce(function (s, e) { return s + e.qty; }, 0); }

function renderCart() {
    var count = cartCount();
    var badge = document.getElementById("cartBadge");
    var before = badge.textContent;
    badge.hidden = count === 0;
    badge.textContent = count;
    if (count > 0 && String(count) !== before) { badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump"); }
    document.getElementById("cartTotal").textContent = money(cartTotal());

    var itemsEl = document.getElementById("drawerItems");
    var entries = cartEntries();
    document.getElementById("drawerFoot").hidden = entries.length === 0;
    if (entries.length === 0) {
      itemsEl.innerHTML = '<div class="empty-state" style="padding:48px 0;"><h3>Your bag is empty</h3><p>Tap "Add to bag" on any piece to start.</p></div>';
      return;
    }
    itemsEl.innerHTML = entries.map(function (e) {
      var atMax = e.qty >= e.product.stock;
      return (
        '<div class="drawer-item" data-id="' + esc(e.product.id) + '">' +
          '<div class="thumb">' + mediaFor(e.product) + "</div>" +
          '<div class="info">' +
            '<div class="name">' + esc(e.product.name) + "</div>" +
            '<div class="unit">' + money(e.product.price) + " each" + (atMax ? " · all we have" : "") + "</div>" +
            '<div class="qty-row">' +
              '<button class="qty-btn" data-action="dec" aria-label="One less">−</button>' +
              '<span class="qty-val">' + e.qty + "</span>" +
              '<button class="qty-btn" data-action="inc" aria-label="One more"' + (atMax ? " disabled" : "") + '>+</button>' +
              '<button class="remove-link" data-action="remove">Remove</button>' +
            "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");
    itemsEl.querySelectorAll(".drawer-item").forEach(function (row) {
      var id = row.getAttribute("data-id");
      var current = state.cart[id];
      row.querySelector('[data-action="inc"]').addEventListener("click", function () { setQty(id, current + 1); });
      row.querySelector('[data-action="dec"]').addEventListener("click", function () { setQty(id, current - 1); });
      row.querySelector('[data-action="remove"]').addEventListener("click", function () { setQty(id, 0); });
    });
  }

function openCart() {
    if (!anyOpen()) lastFocus = document.activeElement;
    setOpen(document.getElementById("infoSheet"), false);
    setOpen(document.getElementById("menuDrawer"), false);
    setOpen(document.getElementById("productModal"), false);
    setOpen(document.getElementById("cartDrawer"), true);
    syncOverlay();
    setTimeout(function () { document.getElementById("drawerCloseBtn").focus(); }, 50);
  }

function closeCart() {
    setOpen(document.getElementById("cartDrawer"), false);
    syncOverlay();
  }

// The business bank account, with a copy button. Used by the bag and the checkout.
function bankBoxHtml() {
    return '<div class="bank-box">' +
      '<div class="bank-row"><span><span class="k">Account name</span><br><span class="v">' + esc(CONFIG.bank.accountName) + "</span></span></div>" +
      '<div class="bank-row"><span><span class="k">Account number</span><br><span class="v">' + esc(CONFIG.bank.accountNumber) + '</span></span><button class="copy-btn" id="copyAcctBtn">Copy</button></div>' +
      '<div class="bank-row"><span><span class="k">Bank</span><br><span class="v">' + esc(CONFIG.bank.bankName) + "</span></span></div>" +
    "</div>";
  }

function wireCopyButton() {
    var copyBtn = document.getElementById("copyAcctBtn");
    if (!copyBtn) return;
    copyBtn.addEventListener("click", function () {
      try {
        navigator.clipboard.writeText(CONFIG.bank.accountNumber);
        copyBtn.textContent = "Copied";
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1400);
      } catch (e) { /* clipboard unavailable */ }
    });
  }

function waLink(text) {
    return "https://wa.me/" + CONFIG.whatsappNumber + (text ? "?text=" + encodeURIComponent(text) : "");
  }

function orderLines(note) {
    var lines = ["Hello " + CONFIG.brandName + ", I'd like to order:"];
    cartEntries().forEach(function (e) {
      lines.push("• " + e.product.name + " x" + e.qty + " — " + money(e.product.price * e.qty));
    });
    lines.push("", "Items total: " + money(cartTotal()), "Delivery: please confirm the fee");
    if (note) lines.push("", note);
    lines.push("", "Name: ", "Delivery address: ", "State: ");
    return lines.join("\n");
  }
