"use strict";
/* Used by the pages/ folder and track.html: fills in the business name, links and year from config.js. */
document.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = CONFIG.brandName; });
document.querySelectorAll("[data-legal]").forEach(function (el) { el.textContent = CONFIG.legalName; });
document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
document.querySelectorAll("[data-wa]").forEach(function (el) {
  el.href = "https://wa.me/" + String(CONFIG.whatsappNumber).replace(/\D/g, "") + "?text=" + encodeURIComponent("Hi " + CONFIG.brandName + ", I have a question.");
});
if (document.title.indexOf(CONFIG.brandName) === -1) document.title = document.title + " | " + CONFIG.brandName;
