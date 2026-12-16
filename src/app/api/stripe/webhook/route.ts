import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  const admin = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !key || !admin || !url)
    return new Response("Configuration missing", { status: 503 });
  const stripe = new Stripe(key);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      secret,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  const db = createClient(url, admin, { auth: { persistSession: false } });
  let record;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const s = event.data.object;
      if (
        s.mode !== "payment" ||
        s.payment_status !== "paid" ||
        !s.metadata?.productId
      )
        return new Response("Ignored");
      record = {
        id: s.id,
        slug: s.metadata.memorialSlug,
        product: s.metadata.productId,
        message: s.metadata.message,
        amount: s.amount_total,
      };
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      if (!sub.metadata.user_id) return new Response("Ignored");
      record = {
        id: event.id,
        subscription_id: sub.id,
        recipient: sub.metadata.user_id,
        state: sub.status,
      };
      break;
    }
    default:
      return new Response("Ignored");
  }
  const { error } = await db
    .from("stripe_events")
    .upsert(
      { ...record, event_time: event.created },
      { onConflict: "id", ignoreDuplicates: true },
    );
  return error ? new Response("Retry", { status: 500 }) : new Response("OK");
}
