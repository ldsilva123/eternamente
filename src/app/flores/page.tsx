"use client";
import { useEffect, useState } from "react";
import { Flower2, Flame, Gift } from "lucide-react";
import AppShell from "@/components/AppShell";

const ITEMS = [
  { id: "rosa", name: "Rose", cents: 99, Icon: Flower2 },
  { id: "girassol", name: "Sunflower", cents: 149, Icon: Flower2 },
  { id: "ramalhete", name: "Bouquet", cents: 299, Icon: Flower2 },
  { id: "vela", name: "Candle", cents: 99, Icon: Flame },
  { id: "surpresa", name: "Surprise", cents: 199, Icon: Gift },
  { id: "coroa", name: "Wreath", cents: 499, Icon: Flower2 },
];

export default function Flores() {
  const [sel, setSel] = useState("rosa");
  const [msg, setMsg] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get("memorial") || "");
  }, []);

  async function pay() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: sel,
          message: msg,
          memorialSlug: slug,
        }),
      });
      const d = await r.json();
      if (d.url) window.location.href = d.url;
      else setErr(d.error || "Something went wrong");
    } catch {
      setErr("Network error");
    }
    setBusy(false);
  }
  const cur = ITEMS.find((i) => i.id === sel)!;

  return (
    <AppShell>
      <h1 className="title">Flowers</h1>
      <p className="sub">
        {slug ? `For ${slug.replace(/-/g, " ")}` : "Leave a gesture of love."}
      </p>
      <div className="shopgrid">
        {ITEMS.map(({ id, name, cents, Icon }) => (
          <button
            key={id}
            className={`shop ${sel === id ? "on" : ""}`}
            onClick={() => setSel(id)}
          >
            <Icon size={34} strokeWidth={1.4} color="var(--gold)" />
            <div style={{ marginTop: 10, fontWeight: 600 }}>{name}</div>
            <div className="sub">€{(cents / 100).toFixed(2)}</div>
          </button>
        ))}
      </div>
      <div className="card stack" style={{ maxWidth: 560 }}>
        <textarea
          className="input"
          placeholder="Add a personal message (optional)"
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
        />
        <button
          className="btn gold"
          onClick={pay}
          disabled={busy || process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true"}
        >
          {process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true"
            ? "Payments coming soon"
            : busy
              ? "Redirecting…"
              : `Pay €${(cur.cents / 100).toFixed(2)}`}
        </button>
        {err && <p className="err">{err}</p>}
      </div>
    </AppShell>
  );
}
