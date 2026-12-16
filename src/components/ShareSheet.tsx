"use client";
import { useState } from "react";
import {
  MessageCircle,
  Globe as Facebook,
  AtSign as Twitter,
  Mail,
  Camera as Instagram,
  Link2,
  X,
} from "lucide-react";

export default function ShareSheet({
  name,
  onClose,
}: {
  name: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const text = `In loving memory of ${name}`;
  const e = encodeURIComponent;
  const links = [
    {
      label: "WhatsApp",
      Icon: MessageCircle,
      href: `https://wa.me/?text=${e(text + " " + url)}`,
    },
    {
      label: "Facebook",
      Icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`,
    },
    {
      label: "X",
      Icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${e(text)}&url=${e(url)}`,
    },
    {
      label: "Email",
      Icon: Mail,
      href: `mailto:?subject=${e(text)}&body=${e(url)}`,
    },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h3 style={{ fontSize: 20 }}>Share this memorial</h3>
          <button
            className="btn ghost"
            style={{ padding: 8 }}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="share-grid">
          {links.map(({ label, Icon, href }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer">
              <Icon size={22} />
              {label}
            </a>
          ))}
          <button onClick={copy}>
            <Instagram size={22} />
            Instagram
          </button>
          <button onClick={copy}>
            <Link2 size={22} />
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
        <p className="sub" style={{ fontSize: 13 }}>
          For Instagram, copy the link and paste it in your story or bio.
        </p>
      </div>
    </div>
  );
}
