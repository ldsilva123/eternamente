"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function Novo() {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [died, setDied] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!data.user)
          window.location.href = "/auth?mode=register&next=/memoriais/novo";
        else setReady(true);
      });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const sb = createClient();
    if (!born || !died || born > died) {
      setError("Check both dates.");
      setBusy(false);
      return;
    }
    const slug = slugify(name) + "-" + Math.random().toString(36).slice(2, 6);
    let { error: err } = await sb.from("memorials").insert({
      name,
      slug,
      birth_date: born || null,
      death_date: died || null,
      bio: bio || null,
    });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    window.location.href = `/memorial/${slug}`;
  }

  if (!ready)
    return (
      <AppShell>
        <p className="sub">Loading…</p>
      </AppShell>
    );
  return (
    <AppShell>
      <h1 className="title">New memorial</h1>
      <p className="sub">Tell us about the person you want to remember.</p>
      <form
        onSubmit={submit}
        className="card stack"
        style={{ marginTop: 24, maxWidth: 560 }}
      >
        <input
          className="input"
          placeholder="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <div className="row">
          <input
            className="input"
            type="date"
            required
            value={born}
            onChange={(e) => setBorn(e.target.value)}
            aria-label="Born"
          />
          <input
            className="input"
            type="date"
            required
            value={died}
            onChange={(e) => setDied(e.target.value)}
            aria-label="Passed away"
          />
        </div>
        <textarea
          className="input"
          placeholder="A few words about their life…"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
        <button className="btn" disabled={busy}>
          {busy ? "Creating…" : "Create memorial"}
        </button>
        {error && <p className="err">{error}</p>}
      </form>
    </AppShell>
  );
}
