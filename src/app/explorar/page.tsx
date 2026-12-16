"use client";
import Portrait from "@/components/Portrait";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

type M = {
  id: string;
  name: string;
  created_by?: string;
  photo_url?: string;
  birth_date: string;
  death_date: string;
  slug: string;
};

export default function Explorar() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<M[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      let query = createClient()
        .from("memorials")
        .select("id,name,slug,created_by,photo_url,birth_date,death_date")
        .limit(40);
      if (q.trim()) query = query.ilike("name", `%${q.trim()}%`);
      const { data } = await query;
      setList((data as M[]) || []);
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <AppShell>
      <h1 className="title">Search</h1>
      <p className="sub">Find a memorial by name.</p>
      <div style={{ position: "relative", marginTop: 22, maxWidth: 520 }}>
        <Search
          size={18}
          style={{
            position: "absolute",
            left: 16,
            top: 15,
            color: "var(--muted)",
          }}
        />
        <input
          className="input"
          style={{ paddingLeft: 44 }}
          placeholder="Search memorials…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="grid">
        {list.map((m) => (
          <article key={m.id} className="card mcard linked">
            <Portrait person={m} caption />
            <Link href={`/memorial/${m.slug}`}>
              <h3 className="serif" style={{ marginTop: 14, fontSize: 20 }}>
                {m.name}
              </h3>
              <span className="sub">
                {m.birth_date.slice(0, 4)} – {m.death_date.slice(0, 4)}
              </span>
              <p className="sub" style={{ fontSize: 14 }}>
                View memorial
              </p>
            </Link>
          </article>
        ))}
      </div>
      {!loading && list.length === 0 && (
        <p className="sub" style={{ marginTop: 30 }}>
          No memorials found.
        </p>
      )}
    </AppShell>
  );
}
