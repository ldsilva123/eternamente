"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
type Update = {
  link?: string;
  id: string;
  body: string;
  created_at: string;
  is_read: boolean;
};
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
        .select("id,body,link,created_at,is_read")
        .eq("user_id", user.id)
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
  async function read(id: string) {
    const { error } = await createClient()
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);
    if (!error)
      setRows((old) =>
        old.map((r) => (r.id === id ? { ...r, is_read: true } : r)),
      );
    else setStatus("Could not mark as read.");
  }
  return (
    <AppShell>
      <h1 className="title">Updates</h1>
      <a className="btn ghost" href="/family">
        Review family requests
      </a>
      <p className="sub">{status}</p>
      {rows.map((r) => (
        <article key={r.id} className="card" style={{ marginBottom: 12 }}>
          <strong>{r.body}</strong>
          {(r.link?.startsWith("/memorial/") || r.link === "/familia" || r.link === "/family") && (
            <a className="btn ghost" href={r.link}>
              Review
            </a>
          )}
          <p className="sub">{new Date(r.created_at).toLocaleString()}</p>
          {!r.is_read && (
            <button className="btn ghost" onClick={() => read(r.id)}>
              Mark as read
            </button>
          )}
        </article>
      ))}
    </AppShell>
  );
}
