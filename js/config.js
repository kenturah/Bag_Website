"use strict";
/* SITE SETTINGS. Everything you must fill in before launch lives in this file. */
var CONFIG = {
  // Working name. Change it here and the whole site, every page and every
  // WhatsApp message changes with it.
  brandName: "Eriola",
  legalName: "DDT Erioluwa Production", // the CAC-registered company, shown in the footer
  tagline: "Classy bags, timeless style",

  // TODO: the real business WhatsApp number: digits only, with country code (e.g. 2348012345678).
  whatsappNumber: "2348075566140",

  // TODO: the real business bank account. It must match the registered business name.
  bank: {
    accountName: "DDT Erioluwa Production",
    accountNumber: "0614777687",
    bankName: "Guaranty Trust Bank"
  },

  // Shop details shown in the footer and on the pages.
  address: "Aco Estate, Abuja, FCT",
  openingHours: "Monday to Saturday, 9am to 6pm",
  instagram: "",   // e.g. "https://instagram.com/yourshop". Leave "" to hide the icon.
  tiktok: "",
  facebook: "",

  // PAYSTACK (online payment: card, bank transfer, USSD).
  // Leave "" to run the checkout in DEMO mode: the whole flow works, but no money is taken.
  // Paste your TEST public key (starts with pk_test_) to try real Paystack test payments,
  // then your LIVE public key (pk_live_) once Paystack has approved the business.
  // Only the PUBLIC key goes here. The SECRET key never goes in the website.
  paystackPublicKey: "",

  // Shown on each product. TODO: confirm these with the riders and courier.
  deliveryTimes: { abuja: "1 to 2 days", other: "3 to 5 days" },

  // Items at or above this price appear in the "Signature" collection.
  signatureMinPrice: 25000,

  // Old card payment link (Paystack/Flutterwave payment page). Only used if paystackPublicKey is "".
  cardPaymentLink: "",

  // Supabase (the shop database). The publishable key is safe to keep here.
  // NEVER put the secret key or the service_role key in this file.
  supabaseUrl: "https://qmqynfjxcaadreffdxza.supabase.co",
  supabaseKey: "sb_publishable_JmaDD-mIK6c8wwC4QD152Q_J5SzQS4A"
};
