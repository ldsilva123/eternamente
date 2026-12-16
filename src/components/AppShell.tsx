"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Leaf,
  Home,
  Search,
  Heart,
  Flower2,
  User,
  Bell,
} from "lucide-react";

const NAV = [
  { href: "/feed", label: "Home", Icon: Home },
  { href: "/explorar", label: "Search", Icon: Search },
  { href: "/memoriais", label: "Memorials", Icon: Heart },
  { href: "/flores", label: "Flowers", Icon: Flower2 },
  { href: "/notificacoes", label: "Updates", Icon: Bell },
  { href: "/agencias", label: "Agencies", Icon: Building2 },
  { href: "/perfil", label: "Profile", Icon: User },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname() || "";
  const active = (h: string) => path === h || path.startsWith(h + "/");
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/feed" className="brand">
          <span className="dot">
            <Leaf size={17} />
          </span>{" "}
          LV Forever
        </Link>
        {NAV.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={`nav-item ${active(href) ? "active" : ""}`}
          >
            <Icon size={19} strokeWidth={1.8} /> {label}
          </Link>
        ))}
      </aside>
      <main className="main fade">{children}</main>
      <nav className="tabbar">
        {NAV.filter((n) => n.href !== "/notificacoes" && n.href !== "/agencias").map(
          ({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={active(href) ? "active" : ""}
            >
              <Icon size={22} strokeWidth={1.8} /> {label}
            </Link>
          ),
        )}
      </nav>
    </div>
  );
}
