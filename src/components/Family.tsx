"use client";
import Portrait from "@/components/Portrait";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ArrowUpRight } from "lucide-react";
type Person = {
  id: string;
  name: string;
  slug: string;
  created_by: string | null;
  photo_url?: string;
  birth_date: string;
};
type Pair = {
  from_memorial_id: string;
  relation: string;
  created_by: string | null;
};
const parents = ["mother", "father", "parent"],
  kids = ["son", "daughter", "child"],
  partners = ["husband", "wife", "partner"],
  siblings = ["sister", "brother", "sibling"];
const groups = [
  parents,
  partners,
  siblings,
  kids,
  ["grandparent"],
  ["grandchild"],
  ["cousin"],
];
const roles = groups.flat();
function inverse(r: string) {
  return [
    kids,
    partners,
    siblings,
    parents,
    ["grandchild"],
    ["grandparent"],
    ["cousin"],
  ][groups.findIndex((g) => g.includes(r))];
}
export default function Family({
  m,
}: {
  m: { id: string; name: string; slug: string; created_by?: string };
}) {
  const [people, setPeople] = useState<Person[]>([]),
    [pairs, setPairs] = useState<Pair[]>([]),
    [sent, mark] = useState<string[]>([]);
  const [me, setMe] = useState(""),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [rev, reload] = useState(0);
  const [q, search] = useState(""),
    [id, pick] = useState(""),
    [role, setRole] = useState("mother"),
    [own, setOwn] = useState("child");
  const [local, setLocal] = useState<{ name: string; rel: string }[]>([]);
  useEffect(() => {
    let alive = true;
    async function read() {
      const db = createClient();
      const {
        data: { user },
      } = await db.auth.getUser();
      const [p, c] = await Promise.all([
        db
          .from("memorials")
          .select("id,name,slug,created_by,photo_url,birth_date")
          .eq("is_public", true)
          .neq("id", m.id)
          .order("name"),
        db
          .from("memorial_connections")
          .select("from_memorial_id,relation,created_by")
          .eq("to_memorial_id", m.id),
      ]);
      if (!alive) return;
      if (c.error || p.error) throw Error();
      setMe(user?.id || "");
      setPeople(p.data || []);
      setPairs(c.data || []);

      try {
        setLocal(JSON.parse(localStorage.getItem("family:" + m.slug) || "[]"));
      } catch {}
    }
    read().catch(() => note("Unable to load family links. Please refresh."));
    return () => {
      alive = false;
    };
  }, [m.id, m.slug, rev]);
  const find = (key: string) => people.find((p) => p.id === key);
  const owner = !!me && m.created_by === me;
  async function act(action: string, b: string) {
    if (busy) return;
    wait(true);
    try {
      if (action === "link") {
        const response = await fetch("/api/family", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ a: m.id, b, ar: own, br: role }),
        });
        const result = await response.json();
        if (!response.ok) {
          note(result.error || "Unable to submit.");
          return;
        }
        mark((prev) => [...prev, b]);
        pick("");
        search("");
        note("Request submitted. The family link will appear after approval.");
        return;
      }
      const { error, data } = await createClient().rpc("lv_family", {
        a: m.id,
        b,
        action,
        ar: own,
        br: role,
      });
      if (error) throw Error();
      note(data);
      pick("");
      search("");
      reload((v) => v + 1);
    } catch {
      note("Could not save this link. Check the relationship and try again.");
    } finally {
      wait(false);
    }
  }
  const options = people.filter(
    (p) =>
      !sent.includes(p.id) &&
      !pairs.some((c) => c.from_memorial_id === p.id) &&
      p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <section className="family stack">
      <header>
        <span className="overline">Family album</span>
        <h2>{m.name}’s family</h2>
      </header>
      {groups.map((g) => {
        const list = pairs.filter(
          (c) => g.includes(c.relation) && find(c.from_memorial_id),
        );
        return list.length ? (
          <div key={g[0]} className="kin">
            {list.map((c) => {
              const p = find(c.from_memorial_id)!;
              return (
                <article className="card" key={p.id}>
                  <div className="row">
                    <Portrait person={p} />
                    <Link
                      href={"/memorial/" + p.slug + "?family=1"}
                      className="row"
                      style={{ flex: 1 }}
                    >
                      <div style={{ flex: 1 }}>
                        <small className="overline">{c.relation}</small>
                        <h3>{p.name}</h3>
                      </div>
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                  {owner && c.created_by && (
                    <button
                      className="plain"
                      disabled={busy}
                      onClick={() =>
                        confirm("Remove this link from both memorials?") &&
                        act("unlink", p.id)
                      }
                    >
                      Remove link
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : null;
      })}
      {!pairs.length && <p>No family links yet.</p>}
      {local.map((f, i) => (
        <p key={i}>
          {f.name} · {f.rel} · Saved on this device only
        </p>
      ))}
      {me && (
        <Link className="btn ghost" href="/familia">
          Review family requests
        </Link>
      )}
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          act("link", id);
        }}
      >
        <h3>Suggest a family link</h3>
        <p className="sub">
          Anyone can suggest a link. It stays private until the memorial owners
          approve it.
        </p>
        <input
          className="input"
          placeholder="Search by name"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            pick("");
          }}
        />
        <select
          required
          className="input"
          aria-label="Memorial"
          value={id}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">Select a memorial</option>
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.birth_date.slice(0, 4)}
            </option>
          ))}
        </select>
        <label>
          {find(id)?.name || "This person"} is {m.name}’s
          <select
            className="input"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setOwn(inverse(e.target.value)[0]);
            }}
          >
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          {m.name} is their
          <select
            className="input"
            value={own}
            onChange={(e) => setOwn(e.target.value)}
          >
            {inverse(role).map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <button className="btn" disabled={busy || !id}>
          {busy ? "Sending…" : "Request family link"}
        </button>
      </form>
      <p role="status">{msg}</p>
    </section>
  );
}
