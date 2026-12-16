import { createClient } from "@supabase/supabase-js";
import { createHmac } from "node:crypto";
export async function POST(req: Request) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url)
    return Response.json({ error: "Service unavailable" }, { status: 503 });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const input = await req.json().catch(() => null);
  if (
    !input ||
    ![input.a, input.b, input.ar, input.br].every(
      (x) => typeof x === "string" && x.length <= 40,
    )
  )
    return Response.json({ error: "Invalid request" }, { status: 400 });
  const { a, b, ar, br } = input;
  const db = createClient(url, key, { auth: { persistSession: false } });
  const fp = createHmac("sha256", key)
    .update(
      req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "unknown",
    )
    .digest("hex");
  const { data: pid, error } = await db.rpc("lv_propose", { a, b, ar, br, fp });
  if (error)
    return Response.json(
      {
        error:
          error.code === "23505"
            ? "This family link is already awaiting review."
            : error.message === "Limit reached"
              ? "Too many requests. Please try later."
              : "Could not submit. Check both memorials and their relationship.",
      },
      { status: 400 },
    );
  const token = process.env.RESEND_API_KEY;
  if (token) {
    const { data: votes } = await db
      .from("lv_family_votes")
      .select("reviewer")
      .eq("proposal", pid)
      .is("emailed", null);
    await Promise.allSettled(
      (votes || []).map(async (v) => {
        const {
          data: { user },
        } = await db.auth.admin.getUserById(v.reviewer);
        if (!user?.email_confirmed_at || !user.email) return;
        const result = await fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(6000),
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
            "Idempotency-Key": pid + "-" + v.reviewer,
          },
          body: JSON.stringify({
            from: "LV Forever <familia@lv-forever.com>",
            to: [user.email],
            subject: "LV Forever · Pedido de ligação familiar",
            text: "Foi proposta uma ligação familiar num memorial que geres. Para consultar os dois perfis e aceitar ou recusar o pedido, entra com a tua conta em https://lv-forever.com/familia . Abrir o endereço não aprova a ligação.",
          }),
        });
        if (result.ok)
          await db
            .from("lv_family_votes")
            .update({ emailed: new Date().toISOString() })
            .eq("proposal", pid)
            .eq("reviewer", v.reviewer);
      }),
    );
  }
  return Response.json({ ok: true });
}
