"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

export default function Agency() {
  const [status, setStatus] = useState("Loading…");
  const [agency, setAgency] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<
    { name: string; slug: string; created_at: string }[]
  >([]);
  useEffect(() => {
    async function load() {
      const db = createClient();
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user) return setStatus("Sign in with your agency account.");
      const { data, error } = await db
        .from("agencies")
        .select("name")
        .eq("owner_id", user.id)
        .maybeSingle();
      if (error || !data)
        return setStatus(
          error
            ? "Agency service unavailable."
            : "Contact LV Forever to activate your agency account.",
        );
      const result = await db
        .from("memorials")
        .select("name,slug,created_at")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false });
      if (result.error) return setStatus("Cannot load memorials.");
      setAgency(data.name);
      setRows(result.data);
      setStatus("");
    }
    load().catch(() => setStatus("Agency service unavailable."));
  }, []);
  return (
    <AppShell>
      <h1 className="title">{agency || "Funeral agencies"}</h1>
      {status ? (
        <p className="sub">
          {status} <Link href="/auth">Sign in</Link>
        </p>
      ) : (
        <>
          <p className="sub">
            {rows.length} memorials ·{" "}
            {
              rows.filter(
                (r) => Date.parse(r.created_at) > Date.now() - 2592000000,
              ).length
            }{" "}
            created in the last 30 days
          </p>
          <div className="card">
            <Link className="btn" href="/memoriais/novo">
              Create memorial
            </Link>
            <input
              className="input"
              style={{ marginTop: 16 }}
              placeholder="Search by name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="grid">
            {rows
              .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
              .map((r) => (
                <Link
                  className="card"
                  key={r.slug}
                  href={"/memorial/" + r.slug}
                >
                  <strong>{r.name}</strong>
                  <p className="sub">
                    {new Date(r.created_at).toLocaleDateString()} · Open and
                    share →
                  </p>
                </Link>
              ))}
          </div>
        </>
      )}
    </AppShell>
  );
}
