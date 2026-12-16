"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function Auth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "register")
      setMode("register");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const sb = createClient();
    const em = email.trim().toLowerCase();
    if (mode === "register") {
      const { error: err } = await sb.auth.signUp({
        email: em,
        password,
        options: { data: { full_name: name } },
      });
      if (err) {
        setError(err.message);
        setBusy(false);
        return;
      }
    }
    const { error: err2 } = await sb.auth.signInWithPassword({
      email: em,
      password,
    });
    if (err2) {
      setError(err2.message);
      setBusy(false);
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next");
    window.location.href =
      next && /^\/[a-zA-Z0-9_/-]*$/.test(next)
        ? next
        : mode === "register"
          ? "/memoriais/novo"
          : "/feed";
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 20,
      }}
    >
      <div
        className="card fade"
        style={{ width: "min(420px, 100%)", padding: 36 }}
      >
        <Link
          href="/"
          className="row"
          style={{ justifyContent: "center", marginBottom: 20 }}
        >
          <span
            className="avatar"
            style={{
              width: 44,
              height: 44,
              borderRadius: 13,
              background: "var(--accent)",
              color: "#fff",
            }}
          >
            <Leaf size={22} />
          </span>
        </Link>
        <h1 className="title" style={{ fontSize: 26, textAlign: "center" }}>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <div style={{ textAlign: "center", margin: "18px 0 22px" }}>
          <div className="seg">
            <button
              type="button"
              className={mode === "login" ? "on" : ""}
              onClick={() => setMode("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === "register" ? "on" : ""}
              onClick={() => setMode("register")}
            >
              Create account
            </button>
          </div>
        </div>
        <form onSubmit={submit} className="stack">
          {mode === "register" && (
            <input
              className="input"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            className="input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder="Password (min. 6 characters)"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button className="btn" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
          {error && <p className="err">{error}</p>}
        </form>
      </div>
    </div>
  );
}
