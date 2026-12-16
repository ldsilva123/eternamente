import Link from "next/link";
import { Leaf, Flower2, Share2, Search, Sparkles } from "lucide-react";
import Scene from "@/components/Scene";

export default function Home() {
  return (
    <>
      <nav className="topnav">
        <Link href="/" className="row" style={{ fontWeight: 600 }}>
          <span
            className="avatar"
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: "var(--accent)",
              color: "#fff",
            }}
          >
            <Leaf size={16} />
          </span>
          LV Forever
        </Link>
        <div className="row">
          <Link href="/explorar" className="btn ghost">
            Search
          </Link>
          <Link href="/auth" className="btn">
            Sign in
          </Link>
        </div>
      </nav>

      <section className="hero fade">
        <span className="pill">A quiet place to remember</span>
        <h1 style={{ marginTop: 20 }}>
          Love, kept{" "}
          <span
            className="serif"
            style={{ color: "var(--accent)", fontStyle: "italic" }}
          >
            forever
          </span>
          .
        </h1>
        <p>
          Create a peaceful memorial for someone you love. Share memories, leave
          flowers, and keep their story close.
        </p>
        <div className="cta">
          <Link href="/auth?mode=register" className="btn">
            Create a memorial
          </Link>
          <Link href="/flores" className="btn ghost">
            <Flower2 size={17} /> Leave flowers
          </Link>
        </div>
        <Scene />
      </section>

      <section className="section">
        <h2>Everything, softly.</h2>
        <div className="cols">
          {[
            {
              Icon: Sparkles,
              t: "Beautiful memorials",
              d: "A calm, private page for photos, stories and tributes.",
            },
            {
              Icon: Flower2,
              t: "Flowers & candles",
              d: "Leave a gesture of love, from €0.99, with a personal message.",
            },
            {
              Icon: Share2,
              t: "Share with family",
              d: "WhatsApp, Facebook, X, email or Instagram in one tap.",
            },
            {
              Icon: Search,
              t: "Find anyone",
              d: "Search memorials by name and visit them any time.",
            },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="card">
              <Icon size={26} color="var(--accent)" strokeWidth={1.6} />
              <h3 style={{ margin: "14px 0 6px", fontSize: 19 }}>{t}</h3>
              <p className="sub">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <h2 style={{ marginBottom: 10 }}>
            Keep memories alive for €2.90/month.
          </h2>
          <p className="sub" style={{ marginBottom: 24 }}>
            Unlimited memories, photos and a lasting home for their story.
          </p>
          <Link href="/subscription" className="btn gold">
            Start now
          </Link>
        </div>
      </section>
      <footer
        className="sub"
        style={{ textAlign: "center", padding: "20px 0 50px", fontSize: 13 }}
      >
        © LV Forever
      </footer>
    </>
  );
}
