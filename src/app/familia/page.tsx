"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
type R = {
  request_id: string;
  first_name: string;
  second_name: string;
  first_role: string;
  second_role: string;
  first_slug: string;
  second_slug: string;
  waiting: boolean;
};
export default function Reviews() {
  const [items, set] = useState<R[]>([]),
    [loading, load] = useState(true),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [rev, refresh] = useState(0);
  useEffect(() => {
    async function get() {
      const db = createClient();
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user) {
        location.replace("/auth?next=/familia");
        return;
      }
      const { data, error } = await db.rpc("lv_inbox");
      if (error) note("Could not load requests. Please refresh.");
      set(data || []);
      load(false);
    }
    get().catch(() => note("Connection unavailable."));
  }, [rev]);
  async function decide(pid: string, accept: boolean) {
    wait(true);
    try {
      const { data, error } = await createClient().rpc("lv_decide", {
        pid,
        accept,
      });
      note(error ? "This request is no longer available." : data);
      refresh((v) => v + 1);
    } finally {
      wait(false);
    }
  }
  return (
    <AppShell>
      <h1 className="title">Family requests</h1>
      <p className="sub">
        A link appears on both memorials once all owners approve.
      </p>
      <p role="status">{msg}</p>
      {!loading && !items.length && !msg && (
        <p className="card">No pending requests.</p>
      )}
      {items.map((r) => (
        <article
          key={r.request_id}
          className="card stack"
          style={{ marginTop: 18 }}
        >
          <Link className="serif" href={"/memorial/" + r.first_slug}>
            {r.first_name} · {r.first_role}
          </Link>
          <Link className="serif" href={"/memorial/" + r.second_slug}>
            {r.second_name} · {r.second_role}
          </Link>
          <div className="row">
            {r.waiting ? (
              <span>Awaiting the other owner</span>
            ) : (
              <button
                className="btn"
                disabled={busy}
                onClick={() => decide(r.request_id, true)}
              >
                Approve
              </button>
            )}
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => decide(r.request_id, false)}
            >
              Decline
            </button>
          </div>
        </article>
      ))}
    </AppShell>
  );
}
