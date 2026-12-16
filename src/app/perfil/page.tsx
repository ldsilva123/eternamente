"use client";
import Portrait from "@/components/Portrait";
import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

export default function Perfil() {
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        setEmail(data.user?.email ?? null);
        setName((data.user?.user_metadata as any)?.full_name || "");
        setLoaded(true);
      });
  }, []);
  async function out() {
    await createClient().auth.signOut();
    window.location.href = "/";
  }
  return (
    <AppShell>
      <h1 className="title">Profile</h1>
      {loaded && !email && (
        <div className="card" style={{ marginTop: 24, maxWidth: 420 }}>
          <p className="sub" style={{ marginBottom: 14 }}>
            You are not signed in.
          </p>
          <Link href="/auth" className="btn">
            Sign in
          </Link>
        </div>
      )}
      {email && (
        <div className="card row" style={{ marginTop: 24, maxWidth: 480 }}>
          <Portrait profile person={{ id: "", name: name || email }} />
          <div style={{ flex: 1 }}>
            <strong>{name || "Your account"}</strong>
            <p className="sub">{email}</p>
          </div>
          <button className="btn ghost" onClick={out}>
            Sign out
          </button>
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        <Link href="/notificacoes" className="btn ghost">
          Updates
        </Link>
        <Link href="/agencias" className="btn ghost">
          Agencies
        </Link>
        <Link href="/subscription" className="btn gold">
          Premium
        </Link>
      </div>
    </AppShell>
  );
}
