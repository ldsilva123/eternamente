"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

type M = {
  id: string;
  name: string;
  photo_url?: string;
  birth_date: string;
  death_date: string;
  slug: string;
};

export default function Memoriais() {
  const [list, setList] = useState<M[]>([]);
  useEffect(() => {
    createClient()
      .from("memorials")
      .select("id,name,slug,photo_url,birth_date,death_date")
      .order("created_at", { ascending: false })
      .limit(60)
      .then(({ data }) => setList((data as M[]) || []));
  }, []);
  return (
    <AppShell>
      <div
        className="row"
        style={{ justifyContent: "space-between", flexWrap: "wrap" }}
      >
        <div>
          <h1 className="title">Memorials</h1>
          <p className="sub">Explore life stories and follow family links.</p>
        </div>
        <Link href="/memoriais/novo" className="btn">
          <Plus size={17} /> New memorial
        </Link>
      </div>
      <div className="grid">
        {list.map((m) => (
          <Link key={m.id} href={`/memorial/${m.slug}`} className="card mcard">
            <div className="avatar">
              {m.photo_url ? <img src={m.photo_url} alt="" /> : m.name[0]}
            </div>
            <h3 className="serif" style={{ marginTop: 14, fontSize: 20 }}>
              {m.name}
            </h3>
            <span className="sub">
              {m.birth_date.slice(0, 4)} – {m.death_date.slice(0, 4)}
            </span>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
