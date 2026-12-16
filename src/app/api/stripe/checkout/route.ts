import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const PRODUCTS: Record<string, { name: string; cents: number }> = {
  rosa: { name: "Rose", cents: 99 },
  girassol: { name: "Sunflower", cents: 149 },
  ramalhete: { name: "Bouquet", cents: 299 },
  vela: { name: "Candle", cents: 99 },
  surpresa: { name: "Surprise", cents: 199 },
  coroa: { name: "Wreath", cents: 499 },
};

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
    const { productId, message, memorialSlug } = await req.json();
    const p = PRODUCTS[productId];
    if (!p)
      return NextResponse.json({ error: "Unknown product" }, { status: 400 });
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const base = process.env.NEXT_PUBLIC_URL || req.nextUrl.origin;
    const back = memorialSlug ? `/memorial/${memorialSlug}` : "/flores";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: p.cents,
            product_data: { name: p.name },
          },
        },
      ],
      metadata: {
        productId,
        message: String(message || "").slice(0, 400),
        memorialSlug: memorialSlug || "",
      },
      success_url: `${base}${back}?payment=success`,
      cancel_url: `${base}/flores${memorialSlug ? `?memorial=${memorialSlug}` : ""}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Checkout failed" },
      { status: 500 },
    );
  }
}
