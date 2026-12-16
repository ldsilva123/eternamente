"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
type Update = { id: number; body: string; created_at: string; seen: boolean };
export default function Updates() {
  const [rows, setRows] = useState<Update[]>([]);
  const [status, setStatus] = useState("Loading…");
  useEffect(() => {
    let active = true;
    async function refresh() {
      const db = createClient();
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user) {
        setRows([]);
        return setStatus("Sign in to see updates.");
      }
      const { data, error } = await db
        .from("notifications")
        .select("id,body,created_at,seen")
        .eq("recipient", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (active) {
        setRows(data || []);
        setStatus(
          error
            ? "Updates unavailable."
            : data.length
              ? ""
              : "All quiet for now.",
        );
      }
    }
    const run = () => refresh().catch(() => setStatus("Updates unavailable."));
    run();
    const timer = setInterval(run, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  async function read(id: number) {
    const { error } = await createClient()
      .from("notifications")
      .update({ seen: true })
      .eq("id", id);
    if (!error)
      setRows((old) =>
        old.map((r) => (r.id === id ? { ...r, seen: true } : r)),
      );
    else setStatus("Could not mark as read.");
  }
  return (
    <AppShell>
      <h1 className="title">Updates</h1>
      <p className="sub">{status}</p>
      {rows.map((r) => (
        <article key={r.id} className="card" style={{ marginBottom: 12 }}>
          <strong>{r.body}</strong>
          <p className="sub">{new Date(r.created_at).toLocaleString()}</p>
          {!r.seen && (
            <button className="btn ghost" onClick={() => read(r.id)}>
              Mark as read
            </button>
          )}
        </article>
      ))}
    </AppShell>
  );
}
