"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Flower2, Share2, Heart, Plus, ImagePlus } from "lucide-react";
import AppShell from "@/components/AppShell";
import ShareSheet from "@/components/ShareSheet";
import { createClient } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

type Mem = {
  id: string;
  name: string;
  slug: string;
  bio?: string | null;
  birth_date?: string | null;
  death_date?: string | null;
};
type Comment = { id: string; body: string; created_at: string };

const FAMILY: Record<string, { name: string; slug: string; rel: string }[]> = {
  "maria-helena-sousa": [
    { name: "José Sousa", slug: "jose-sousa", rel: "Husband" },
    { name: "Pedro Sousa", slug: "pedro-sousa", rel: "Son" },
    { name: "Ana Sousa", slug: "ana-sousa", rel: "Daughter" },
  ],
};
const TABS = ["Memories", "Gallery", "Flowers", "Family"] as const;
const BUCKET = "memorial-photos";

export default function MemorialPage() {
  const params = useParams();
  const slug = Array.isArray(params?.slug)
    ? params.slug[0]
    : (params?.slug as string);
  const [m, setM] = useState<Mem | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Memories");
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [following, setFollowing] = useState(false);
  const [share, setShare] = useState(false);
  const [paid, setPaid] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [upErr, setUpErr] = useState("");
  const [extra, setExtra] = useState<{ name: string; rel: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [fn, setFn] = useState("");
  const [fr, setFr] = useState("");

  const loadPhotos = useCallback(async (s: string) => {
    const sb = createClient();
    const { data } = await sb.storage.from(BUCKET).list(s, { limit: 60 });
    const paths=(data||[]).filter(f=>!f.name.startsWith(".")).map(f=>s+"/"+f.name);
    if(!paths.length){setPhotos([]);return}
    const signed=await sb.storage.from(BUCKET).createSignedUrls(paths,3600)
    setPhotos((signed.data||[]).flatMap(f=>f.signedUrl?[f.signedUrl]:[]))
  }, []);

  useEffect(() => {
    if (!slug) return;
    const sb = createClient();
    sb.from("memorials")
      .select("*")
      .eq("slug", slug)
      .single()
      .then(async ({ data }) => {
        if (!data) {
          setState("missing");
          return;
        }
        setM(data as Mem);
        setState("ok");
        const { data: c } = await sb
          .from("comments")
          .select("id,body,created_at")
          .eq("memorial_id", data.id)
          .eq("is_approved", true)
          .order("created_at", { ascending: false });
        setComments((c as Comment[]) || []);
        loadPhotos(slug);
      });
    try {
      setFollowing(localStorage.getItem("follow:" + slug) === "1");
      setExtra(JSON.parse(localStorage.getItem("family:" + slug) || "[]"));
    } catch {}
    setPaid(
      new URLSearchParams(window.location.search).get("payment") === "success",
    );
  }, [slug, loadPhotos]);

  async function addMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!m || !text.trim()) return;
    const { data } = await createClient()
      .from("comments")
      .insert({ memorial_id: m.id, body: text.trim(), is_approved: true })
      .select("id,body,created_at")
      .single();
    if (data) setComments((c) => [data as Comment, ...c]);
    setText("");
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !m) return;
    setUpErr("");
    if (
      !["image/jpeg", "image/webp", "image/png"].includes(f.type) ||
      f.size > 5242880
    )
      return setUpErr("Choose a JPEG, PNG or WebP up to 5 MB.");
    const path = `${m.slug}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await createClient().storage.from(BUCKET).upload(path, f);
    if (error) setUpErr(error.message);
    else loadPhotos(m.slug);
  }
  function toggleFollow() {
    const v = !following;
    setFollowing(v);
    try {
      localStorage.setItem("follow:" + slug, v ? "1" : "0");
    } catch {}
  }
  function addFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!fn.trim()) return;
    const next = [...extra, { name: fn.trim(), rel: fr.trim() || "Family" }];
    setExtra(next);
    setFn("");
    setFr("");
    setAdding(false);
    try {
      localStorage.setItem("family:" + slug, JSON.stringify(next));
    } catch {}
  }

  if (state === "loading")
    return (
      <AppShell>
        <p className="sub">Loading…</p>
      </AppShell>
    );
  if (state === "missing" || !m)
    return (
      <AppShell>
        <h1 className="title">Memorial not found</h1>
        <p className="sub" style={{ marginTop: 8 }}>
          Try searching by name.
        </p>
        <Link href="/explorar" className="btn" style={{ marginTop: 20 }}>
          Search
        </Link>
      </AppShell>
    );

  const years = [m.birth_date, m.death_date].map((d) =>
    d ? new Date(d).getFullYear() : null,
  );
  const fam = FAMILY[m.slug] || [];

  return (
    <AppShell>
      {paid && (
        <div className="banner">
          Thank you — your gesture of love has been received. 🤍
        </div>
      )}
      <div
        className="card"
        style={{ textAlign: "center", padding: "44px 24px" }}
      >
        <div
          className="avatar"
          style={{ width: 96, height: 96, fontSize: 36, margin: "0 auto 18px" }}
        >
          {m.name[0]}
        </div>
        <h1 className="serif" style={{ fontSize: 36 }}>
          {m.name}
        </h1>
        {(years[0] || years[1]) && (
          <p className="sub">
            {years[0] ?? "…"} – {years[1] ?? "…"}
          </p>
        )}
        {m.bio && (
          <p
            style={{
              maxWidth: 520,
              margin: "16px auto 0",
              color: "var(--muted)",
            }}
            className="serif"
          >
            {m.bio}
          </p>
        )}
        <div
          className="row"
          style={{ justifyContent: "center", marginTop: 26, flexWrap: "wrap" }}
        >
          <Link href={`/flores?memorial=${m.slug}`} className="btn gold">
            <Flower2 size={17} /> Leave flowers
          </Link>
          <button
            className={`btn ${following ? "" : "ghost"}`}
            onClick={toggleFollow}
          >
            <Heart size={17} fill={following ? "#fff" : "none"} />{" "}
            {following ? "Following" : "Follow"}
          </button>
          <button className="btn ghost" onClick={() => setShare(true)}>
            <Share2 size={17} /> Share
          </button>
        </div>
      </div>

      <div style={{ textAlign: "center", margin: "26px 0" }}>
        <div className="seg">
          {TABS.map((t) => (
            <button
              key={t}
              className={tab === t ? "on" : ""}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "Memories" && (
        <div className="stack">
          <form onSubmit={addMemory} className="card stack">
            <textarea
              className="input"
              placeholder="Share a memory…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="btn" style={{ alignSelf: "flex-end" }}>
              <Plus size={16} /> Add memory
            </button>
          </form>
          {comments.map((c) => (
            <div key={c.id} className="card fade">
              <p>{c.body}</p>
              <p className="sub" style={{ fontSize: 12 }}>
                {new Date(c.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="sub" style={{ textAlign: "center" }}>
              Be the first to share a memory.
            </p>
          )}
        </div>
      )}

      {tab === "Gallery" && (
        <div>
          <label className="btn ghost" style={{ cursor: "pointer" }}>
            <ImagePlus size={17} /> Add photo
            <input type="file" accept="image/*" hidden onChange={upload} />
          </label>
          {upErr && <p className="err">Upload unavailable: {upErr}</p>}
          <div
            className="grid"
            style={{
              gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            }}
          >
            {photos.map((u) => (
              <img
                key={u}
                src={u}
                alt=""
                style={{
                  width: "100%",
                  aspectRatio: "1",
                  objectFit: "cover",
                  borderRadius: 18,
                }}
              />
            ))}
          </div>
          {photos.length === 0 && (
            <p className="sub" style={{ marginTop: 20 }}>
              No photos yet.
            </p>
          )}
        </div>
      )}

      {tab === "Flowers" && (
        <div className="card" style={{ textAlign: "center" }}>
          <Flower2 size={34} color="var(--gold)" strokeWidth={1.5} />
          <h3 style={{ margin: "12px 0 6px" }}>
            Leave flowers for {m.name.split(" ")[0]}
          </h3>
          <p className="sub" style={{ marginBottom: 18 }}>
            Roses, bouquets, candles and more — from €0.99.
          </p>
          <Link href={`/flores?memorial=${m.slug}`} className="btn gold">
            Choose flowers
          </Link>
        </div>
      )}

      {tab === "Family" && (
        <div className="stack">
          {fam.map((f) => (
            <Link
              key={f.slug}
              href={`/memorial/${f.slug}`}
              className="card mcard row"
            >
              <div className="avatar">{f.name[0]}</div>
              <div>
                <strong>{f.name}</strong>
                <p className="sub" style={{ fontSize: 14 }}>
                  {f.rel}
                </p>
              </div>
            </Link>
          ))}
          {extra.map((f, i) => (
            <div key={i} className="card row">
              <div className="avatar">{f.name[0]}</div>
              <div>
                <strong>{f.name}</strong>
                <p className="sub" style={{ fontSize: 14 }}>
                  {f.rel}
                </p>
              </div>
            </div>
          ))}
          {adding ? (
            <form onSubmit={addFamily} className="card stack">
              <input
                className="input"
                placeholder="Name"
                value={fn}
                onChange={(e) => setFn(e.target.value)}
                required
              />
              <input
                className="input"
                placeholder="Relationship (e.g. Sister)"
                value={fr}
                onChange={(e) => setFr(e.target.value)}
              />
              <button className="btn">Add</button>
            </form>
          ) : (
            <button className="btn ghost" onClick={() => setAdding(true)}>
              <Plus size={16} /> Add family member
            </button>
          )}
        </div>
      )}

      {share && <ShareSheet name={m.name} onClose={() => setShare(false)} />}
    </AppShell>
  );
}
