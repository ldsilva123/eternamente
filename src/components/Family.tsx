"use client";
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
type Request = {
  source_id: string;
  target_id: string;
  source_role: string;
  target_role: string;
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
    [pending, setPending] = useState<Request[]>([]);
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
      const [p, c, r] = await Promise.all([
        db
          .from("memorials")
          .select("id,name,slug,created_by,photo_url,birth_date")
          .neq("id", m.id)
          .order("name"),
        db
          .from("memorial_connections")
          .select("from_memorial_id,relation,created_by")
          .eq("to_memorial_id", m.id),
        user
          ? db
              .from("family_requests")
              .select("*")
              .or("source_id.eq." + m.id + ",target_id.eq." + m.id)
          : { data: [], error: null },
      ]);
      if (!alive) return;
      if (c.error || p.error || r.error) throw Error();
      setMe(user?.id || "");
      setPeople(p.data || []);
      setPairs(c.data || []);
      setPending(r.data || []);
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
      p.created_by &&
      !pairs.some((c) => c.from_memorial_id === p.id) &&
      !pending.some((r) => [r.target_id, r.source_id].includes(p.id)) &&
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
                  <Link
                    href={"/memorial/" + p.slug + "?family=1"}
                    className="row"
                  >
                    <div className="avatar">
                      {p.photo_url ? (
                        <img src={p.photo_url} alt="" />
                      ) : (
                        p.name[0]
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <small className="overline">{c.relation}</small>
                      <h3>{p.name}</h3>
                    </div>
                    <ArrowUpRight size={18} />
                  </Link>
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
      {owner &&
        pending.map((r) => {
          const incoming = r.target_id === m.id,
            b = incoming ? r.source_id : r.target_id;
          return (
            <div className="card stack" key={b}>
              <p>
                {incoming ? "Request from" : "Waiting for"} {find(b)?.name} ·{" "}
                {incoming ? r.source_role : r.target_role}
              </p>
              <p>
                {m.name} · {incoming ? r.target_role : r.source_role}
              </p>
              <div className="row">
                {incoming && (
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => act("accept", b)}
                  >
                    Accept
                  </button>
                )}
                <button
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => act(incoming ? "decline" : "cancel", b)}
                >
                  {incoming ? "Decline" : "Cancel"}
                </button>
              </div>
            </div>
          );
        })}
      {owner ? (
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            act("link", id);
          }}
        >
          <h3>Connect a memorial</h3>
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
            <option value="">Select a memorial with an owner</option>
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
            {find(id)?.created_by === me
              ? "Link both memorials"
              : "Request family link"}
          </button>
        </form>
      ) : (
        <p className="sub">Only the memorial owner can add a family link.</p>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}
