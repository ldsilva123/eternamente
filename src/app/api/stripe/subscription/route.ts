import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  if (
    process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true" ||
    (process.env.VERCEL_ENV === "production" &&
      !process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_"))
  )
    return NextResponse.json(
      { error: "Payments are not available yet." },
      { status: 503 },
    );
  try {
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
    );
    const {
      data: { user },
    } = await db.auth.getUser(
      req.headers.get("authorization")?.replace(/^Bearer /, ""),
    );
    if (!user)
      return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const base = process.env.NEXT_PUBLIC_URL || req.nextUrl.origin;
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      metadata: { user_id: user.id },
      subscription_data: { metadata: { user_id: user.id } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: 290,
            recurring: { interval: "month" },
            product_data: { name: "LV Forever — Premium memorial" },
          },
        },
      ],
      success_url: `${base}/memoriais?subscribed=1`,
      cancel_url: `${base}/subscription`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Subscription failed" },
      { status: 500 },
    );
  }
}
