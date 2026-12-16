"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Check } from "lucide-react";
import AppShell from "@/components/AppShell";

export default function Subscription() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true);
    setErr("");
    try {
      const {
        data: { session },
      } = await createClient().auth.getSession();
      if (!session) {
        window.location.href = "/auth?next=/subscription";
        return;
      }
      const r = await fetch("/api/stripe/subscription", {
        method: "POST",
        headers: { Authorization: "Bearer " + session.access_token },
      });
      const d = await r.json();
      if (d.url) window.location.href = d.url;
      else setErr(d.error || "Something went wrong");
    } catch {
      setErr("Network error");
    }
    setBusy(false);
  }
  return (
    <AppShell>
      <h1 className="title">Premium</h1>
      <p className="sub">A lasting home for their story.</p>
      <div className="card" style={{ maxWidth: 420, marginTop: 24 }}>
        <div className="serif" style={{ fontSize: 44 }}>
          €2.90
          <span className="sub" style={{ fontSize: 16 }}>
            {" "}
            / month
          </span>
        </div>
        <div className="stack" style={{ margin: "20px 0" }}>
          {[
            "Unlimited memories and photos",
            "Priority memorial page",
            "Cancel any time",
          ].map((t) => (
            <div key={t} className="row">
              <Check size={18} color="var(--accent)" /> {t}
            </div>
          ))}
        </div>
        <button
          className="btn"
          onClick={go}
          disabled={busy || process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true"}
          style={{ width: "100%" }}
        >
          {process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true"
            ? "Payments coming soon"
            : busy
              ? "Redirecting…"
              : "Subscribe"}
        </button>
        {err && <p className="err">{err}</p>}
      </div>
    </AppShell>
  );
}
