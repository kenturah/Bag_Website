# Project notes for Claude

Static online store (no framework, no build step) for a ladies' bags, accessories and home appliances business in Abuja, Nigeria.

## Brand
- Working name "Eriola" (final name still undecided), trading name of DDT Erioluwa Production. Look: quiet luxury.
- Palette, all defined in `css/tokens.css`:
  - Wine `#5A1626` (buttons, announcement bar, Signature band)
  - Espresso `#1E1A17` (text, footer)
  - Antique gold `#B8965A` (thin lines and icons only, never body text)
  - Cream `#F7F1E8` page background, Sand `#E9D9C6` panels, cards white
  - Leaf `#1F7A4D` (in stock, WhatsApp, success only)
- Fonts: Cormorant Garamond (headings, wordmark) and Jost (body), loaded from Google Fonts.
- Icons are fine-line inline SVG (1.2 to 1.5 stroke), never emoji. Motion is gentle and switches off under prefers-reduced-motion.
- The body is always light. The footer is dark. Do not add a dark mode without asking.
- Do not use product photos showing a famous designer's emblem (bag4, bag22, bag29, bag35, bag40 are hidden for this reason).

## Rules
- Prices are in Naira (₦), written as plain numbers in `js/products.js`. Delivery is not included in prices.
- Checkout: Paystack (`card`), pay on delivery (`cod`, Abuja/FCT only) or bank transfer (`transfer`). Card details are only ever typed into Paystack's own window. With `paystackPublicKey` empty, Paystack runs as a clearly labelled demo. An order is marked paid only by `supabase/functions/paystack-webhook`, never by the browser.
- Delivery fees are not fixed: they are always confirmed on WhatsApp.
- Never hardcode the business name. Use `CONFIG.brandName` in JavaScript and the `data-brand` attribute in HTML. The name is still undecided.
- Scripts share one global scope (see the shop load order below). Use plain script tags, not ES modules.
- CSS load order is `tokens.css`, `base.css`, `components.css`. Later rules in `components.css` override earlier ones.
- Product photos live in `images/products/<bags|appliances>/<id>.webp`.

## Backend (Supabase)
- Supabase holds products, orders and logins. Setup SQL is in `supabase/`. Guest checkout stays allowed; accounts are optional.
- Only the Project URL and the *publishable* key may appear in site code (`js/config.js`). Never the secret or service_role key.
- Orders are created only through the `place_order` database function (it checks prices and stock on the server). Never insert orders from the browser, and never send prices from the browser.
- `js/db.js` loads the live product list. If the database is unreachable it falls back to the list in `js/products.js`, and checkout falls back to the original WhatsApp-only flow.
- Owner dashboard: `admin/index.html` with `js/admin.js` and `css/admin.css`: Overview, Orders (each order opens a tracker panel with steps, quick status button, edits, history notes and WhatsApp update) and Products (stock − / + saves at once). Permissions are enforced by database rules (`staff` table), not by the page.
- Any text that came from the database must go through `esc()` before it is put into HTML.
- Script load order on the shop: `vendor/supabase.js`, `config.js`, `products.js`, `db.js`, `cart.js`, `checkout.js`, `main.js`.
- Customer tracking: `track.html` + `js/track.js`, using the `track_order` database function (order number + phone number must match). `supabase/update-2026-12.sql` adds photos, payment method and state to its answer; the page works without them too. Notes the owner adds to an order's history are shown to the customer.
- Owner alerts: dashboard polling (`js/admin.js`) plus `notify_new_order` in the database (Telegram and/or Resend email, configured in `private.settings` via `supabase/alerts-setup.sql`). Alert failures must never block an order.
- Not built yet: buyer accounts and "My orders", spending history, protection against fake/spam orders.

## Open items
- Placeholder WhatsApp number and bank details in `js/config.js` must be replaced.
- Business is not registered yet and not VAT-registered. The pages in `pages/` are drafts with highlighted blanks.
- Paystack: add the public key in `js/config.js`, deploy `paystack-webhook` and set PAYSTACK_SECRET_KEY as a Supabase secret.
- Founder photo and story (index.html founder section, pages/about.html).
