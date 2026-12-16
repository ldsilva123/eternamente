"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Flower2, Plus } from "lucide-react";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

type C = { id: string; body: string; created_at: string; memorial_id: string };
type M = {
  id: string;
  name: string;
  photo_url?: string;
  birth_date: string;
  death_date: string;
  slug: string;
};

export default function Feed() {
  const [items, setItems] = useState<(C & { m?: M })[]>([]);
  const [ms, setMs] = useState<M[]>([]);
  useEffect(() => {
    const sb = createClient();
    sb.from("memorials")
      .select("id,name,slug,photo_url,birth_date,death_date")
      .limit(60)
      .then(async ({ data: mem }) => {
        const list = (mem as M[]) || [];
        setMs(list.slice(0, 6));
        const { data: c } = await sb
          .from("comments")
          .select("id,body,created_at,memorial_id")
          .eq("is_approved", true)
          .order("created_at", { ascending: false })
          .limit(20);
        setItems(
          ((c as C[]) || []).map((x) => ({
            ...x,
            m: list.find((l) => l.id === x.memorial_id),
          })),
        );
      });
  }, []);
  return (
    <AppShell>
      <h1 className="title">The family journal</h1>
      <p className="sub">Stories shared by friends and family.</p>
      <div className="row" style={{ margin: "22px 0", flexWrap: "wrap" }}>
        <Link href="/flores" className="btn gold">
          <Flower2 size={17} /> Leave flowers
        </Link>
        <Link href="/memoriais/novo" className="btn ghost">
          <Plus size={17} /> New memorial
        </Link>
      </div>
      <div className="stack">
        {items.map((i) => (
          <div key={i.id} className="card">
            {i.m && (
              <Link
                href={`/memorial/${i.m.slug}`}
                className="serif"
                style={{ fontSize: 18, color: "var(--accent)" }}
              >
                {i.m.name}
              </Link>
            )}
            <p style={{ marginTop: 6 }}>{i.body}</p>
          </div>
        ))}
        {items.length === 0 &&
          ms.map((m) => (
            <Link
              key={m.id}
              href={`/memorial/${m.slug}`}
              className="card mcard row"
            >
              <div className="avatar">
                {m.photo_url ? <img src={m.photo_url} alt="" /> : m.name[0]}
              </div>
              <strong>{m.name}</strong>
            </Link>
          ))}
      </div>
    </AppShell>
  );
}
