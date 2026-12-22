// PAYSTACK WEBHOOK: the only place an order is marked as paid.
//
// Paystack calls this address after every successful payment. The function checks that the
// message really comes from Paystack (signature made with your secret key), that the amount
// paid covers the order, and only then sets the order's payment status to "paid".
//
// Set up (once Paystack has given you keys):
//   1. Install the Supabase CLI, then in this project folder run:
//        supabase functions deploy paystack-webhook --no-verify-jwt
//   2. Add your Paystack SECRET key to the function (never to the website):
//        supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx   (later sk_live_xxx)
//   3. In the Paystack dashboard > Settings > API Keys & Webhooks, set the Webhook URL to:
//        https://<your-project>.supabase.co/functions/v1/paystack-webhook
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to the function by Supabase
// automatically. They stay on the server.

import { createClient } from "npm:@supabase/supabase-js@2";

const encoder = new TextEncoder();

async function hmacSha512Hex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return new Response("Not configured", { status: 500 });

  const body = await req.text();
  const signature = req.headers.get("x-paystack-signature") ?? "";
  const expected = await hmacSha512Hex(secret, body);
  if (!sameText(signature, expected)) return new Response("Bad signature", { status: 401 });

  let event: any;
  try { event = JSON.parse(body); } catch { return new Response("Bad body", { status: 400 }); }

  // Only successful charges change anything. Everything else is acknowledged and ignored.
  if (event?.event !== "charge.success") return new Response("ok");

  const data = event.data ?? {};
  const orderNumber = String(data.metadata?.order_number ?? "").trim();
  const paidKobo = Number(data.amount ?? 0);
  if (!orderNumber || data.currency !== "NGN") return new Response("ok");

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const { data: order, error } = await db
    .from("orders")
    .select("id, subtotal, payment_status")
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (error || !order) return new Response("ok");
  if (order.payment_status === "paid") return new Response("ok"); // Paystack can send the same event twice

  // The customer pays the items total online; delivery is settled separately.
  if (paidKobo < order.subtotal * 100) {
    await db.from("order_events").insert({
      order_id: order.id, status: "payment_check",
      note: `Payment received, the shop is checking it. Ref ${data.reference}`,
    });
    return new Response("ok");
  }

  await db.from("orders").update({ payment_status: "paid" }).eq("id", order.id);
  await db.from("order_events").insert({
    order_id: order.id, status: "paid",
    note: `Paid with Paystack. Ref ${data.reference}`,
  });
  return new Response("ok");
});
