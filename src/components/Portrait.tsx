"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createPortal } from "react-dom";
type Person = {
  id: string;
  name: string;
  photo_url?: string | null;
  created_by?: string | null;
};
type Account = { id: string; photo?: string; allowed?: string[] };
const Session = createContext<Account>({ id: "" });
export function PortraitSession({ children }: { children: React.ReactNode }) {
  const [account, set] = useState<Account>({ id: "" });
  useEffect(() => {
    const db = createClient();
    const { data } = db.auth.onAuthStateChange((_, s) =>
      set({ id: s?.user.id || "", photo: s?.user.user_metadata?.lv_portrait }),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  const [rights, setRights] = useState<{ uid: string; ids: string[] }>();
  useEffect(() => {
    if (!account.id) return;
    let active = true;
    createClient()
      .from("lv_portrait_editors")
      .select("memorial_id")
      .eq("editor", account.id)
      .then(({ data }) => {
        if (active)
          setRights({
            uid: account.id,
            ids: (data || []).map((r) => r.memorial_id),
          });
      });
    return () => {
      active = false;
    };
  }, [account.id]);
  return (
    <Session.Provider
      value={{
        ...account,
        allowed: rights?.uid === account.id ? rights?.ids : [],
      }}
    >
      {children}
    </Session.Provider>
  );
}
export default function Portrait({
  person,
  profile = false,
  large = false,
  caption = false,
}: {
  person: Person;
  profile?: boolean;
  large?: boolean;
  caption?: boolean;
}) {
  const account = useContext(Session);
  const id = profile ? account.id : person.id;
  const delegated =
    !profile && !person.created_by && account.allowed?.includes(id);
  const isOwner =
    !!account.id && (profile || delegated || account.id === person.created_by);
  const path = (profile ? "user/" : "memorial/") + id + ".jpg";
  const original = profile ? account.photo : person.photo_url;
  const [saved, save] = useState<{ path: string; url: string }>();
  const [source, show] = useState("");
  const [open, toggle] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [photo, select] = useState<HTMLImageElement>();
  const [zoom, z] = useState(1),
    [x, h] = useState(50),
    [y, v] = useState(50);
  const canvas = useRef<HTMLCanvasElement>(null),
    file = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const url = saved?.path === path ? saved.url : original;
  useEffect(() => {
    let alive = true;
    show("");
    if (!url) return;
    if (url !== "portrait:" + path) {
      if (/^(https?:\/\/|data:image\/|\/)/.test(url)) show(url);
      return;
    }
    async function fetchPhoto() {
      const { data } = await createClient()
        .storage.from("lv-portraits")
        .download(path);
      if (data && alive) {
        object = URL.createObjectURL(data);
        show(object);
      }
    }
    let object = "";
    fetchPhoto().catch(() => {});
    return () => {
      alive = false;
      if (object) URL.revokeObjectURL(object);
    };
  }, [url, path, saved]);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  useEffect(() => {
    if (!photo || !canvas.current) return;
    const size = Math.min(photo.width, photo.height) / zoom;
    canvas.current
      .getContext("2d")
      ?.drawImage(
        photo,
        ((photo.width - size) * x) / 100,
        ((photo.height - size) * y) / 100,
        size,
        size,
        0,
        0,
        512,
        512,
      );
  }, [photo, zoom, x, y]);
  async function choose(f?: File) {
    if (!f) return;
    fail("");
    select(undefined);
    if (
      !/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type) ||
      f.size > 20 * 1024 * 1024
    ) {
      fail("Choose a photo up to 20 MB.");
      return;
    }
    const src = URL.createObjectURL(f);
    wait(true);
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      z(1);
      h(50);
      v(50);
      select(img);
    } catch {
      fail("Cannot open this file. Try JPEG, PNG or WebP.");
    } finally {
      URL.revokeObjectURL(src);
      wait(false);
    }
  }
  async function submit() {
    if (!canEdit || busy || !photo || !canvas.current) return;
    wait(true);
    fail("");
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.current!.toBlob(resolve, "image/jpeg", 0.88),
      );
      if (!blob) throw Error();
      const db = createClient();
      const { error } = await db.storage
        .from("lv-portraits")
        .upload(path, blob, {
          upsert: true,
          contentType: "image/jpeg",
          cacheControl: "0",
        });
      if (error) throw error;
      const marker = "portrait:" + path;
      if (original !== marker) {
        if (profile) {
          const { error } = await db.auth.updateUser({
            data: { lv_portrait: marker },
          });
          if (error) throw error;
        } else if (!person.created_by) {
          const { error } = await db.rpc("lv_set_portrait", { target: id });
          if (error) throw error;
        } else {
          const { error } = await db
            .from("memorials")
            .update({ photo_url: marker })
            .eq("id", id)
            .eq("created_by", account.id)
            .select("id")
            .single();
          if (error) throw error;
        }
      }
      save({ path, url: marker });
      toggle(false);
      select(undefined);
    } catch {
      fail("Unable to save. Check your connection and account permissions.");
    } finally {
      wait(false);
    }
  }
  const face = (
    <span className="avatar">
      {source ? (
        <img src={source} alt="" onError={() => show("")} />
      ) : (
        person.name.trim()[0]?.toUpperCase()
      )}
    </span>
  );
  const label = url ? "Change photo" : "Add photo";
  const [notice, notify] = useState("");
  const [checking, check] = useState(false);
  const [verified, allow] = useState("");
  const canEdit =
    isOwner ||
    (!profile &&
      !person.created_by &&
      !!account.id &&
      verified === account.id + ":" + id);
  async function edit() {
    if (checking) return;
    fail("");
    select(undefined);
    notify("");
    if (canEdit) {
      toggle(true);
      return;
    }
    check(true);
    try {
      const db = createClient();
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user) {
        notify("signin");
        return;
      }
      if (!profile && !person.created_by) {
        const { data, error } = await db
          .from("lv_portrait_editors")
          .select("memorial_id")
          .eq("editor", user.id)
          .eq("memorial_id", id)
          .maybeSingle();
        if (error) {
          notify("Não foi possível verificar o acesso. Tenta novamente.");
          return;
        }
        if (data) {
          allow(user.id + ":" + id);
          toggle(true);
          return;
        }
      }
      if (profile || user.id === person.created_by) {
        toggle(true);
        return;
      }
      notify("Esta conta não tem autorização para editar este retrato.");
    } catch {
      notify("Não foi possível verificar a sessão. Tenta novamente.");
    } finally {
      check(false);
    }
  }
  return (
    <div className={"portrait" + (large ? " portraitLarge" : "")}>
      <button
        className="photoButton"
        type="button"
        aria-label={label + " · " + person.name}
        title={label}
        onClick={edit}
        disabled={checking}
      >
        {face}
        <span className="camera">
          <Camera size={17} />
        </span>
      </button>
      {(large || caption) && (
        <button
          type="button"
          className="editPhoto"
          onClick={edit}
          disabled={checking}
        >
          {checking ? "A verificar…" : "Editar fotografia"}
        </button>
      )}
      {notice &&
        createPortal(
          <dialog
            className="photoModal"
            aria-label="Editar fotografia"
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            onCancel={() => notify("")}
          >
            <h2>{person.name}</h2>
            <p>
              {notice === "signin"
                ? "Inicia sessão no LV Forever com a conta que tem acesso a este retrato."
                : notice}
            </p>
            <div className="row">
              <button className="btn ghost" onClick={() => notify("")}>
                Fechar
              </button>
              <a
                className="btn"
                href={"/auth?next=" + encodeURIComponent(location.pathname)}
              >
                {notice === "signin" ? "Iniciar sessão" : "Mudar de conta"}
              </a>
            </div>
          </dialog>,
          document.body,
        )}
      {open &&
        canEdit &&
        createPortal(
          <dialog
            className="photoModal"
            ref={dialog}
            onCancel={(e) => {
              e.preventDefault();
              if (!busy) toggle(false);
            }}
            aria-label={label}
          >
            <span className="overline">{label}</span>
            <h2>{person.name}</h2>
            {photo ? (
              <>
                <canvas ref={canvas} width="512" height="512" />
                {[
                  ["Zoom", zoom, z],
                  ["Horizontal", x, h],
                  ["Vertical", y, v],
                ].map(([label, value, set], i) => (
                  <label key={i}>
                    {String(label)}
                    <input
                      type="range"
                      min={i ? 0 : 1}
                      max={i ? 100 : 4}
                      step={i ? 1 : 0.01}
                      value={Number(value)}
                      onChange={(e) => (set as typeof z)(+e.target.value)}
                    />
                  </label>
                ))}
              </>
            ) : (
              face
            )}
            <input
              type="file"
              hidden
              ref={file}
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              {photo ? "Choose another photo" : "Choose photo"}
            </button>
            <p className="sub">
              {profile
                ? "Only visible to you."
                : "Visible to everyone who can view this memorial."}
            </p>
            {error && (
              <p role="alert" className="err">
                {error}
              </p>
            )}
            <div className="row">
              <button
                className="btn ghost"
                disabled={busy}
                onClick={() => toggle(false)}
              >
                Cancel
              </button>
              <button
                className="btn"
                disabled={!photo || busy}
                onClick={submit}
              >
                {busy ? "Please wait…" : "Save photo"}
              </button>
            </div>
          </dialog>,
          document.body,
        )}
    </div>
  );
}
