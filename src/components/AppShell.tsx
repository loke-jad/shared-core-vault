"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Me = { name: string; email: string; role: string };

const LINKS = [
  ["/", "Vault"],
  ["/search", "Search"],
  ["/personal", "My notes"],
  ["/inbox", "Inbox"],
  ["/settings", "Settings"],
  ["/docs", "API docs"],
  ["/flow-builder", "Flow Builder"],
  ["/runs", "Runs"],
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState("system");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Me>("/me")
      .then(setMe)
      .catch((err: Error) => setError(err.message));
    api<{ theme?: string }>("/prefs")
      .then((prefs) => {
        const next = prefs.theme || "system";
        setTheme(next);
        applyTheme(next);
      })
      .catch(() => applyTheme("system"));
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onPrefs = () => {
      api<{ theme?: string }>("/prefs")
        .then((prefs) => {
          const next = prefs.theme || "system";
          setTheme(next);
          applyTheme(next);
        })
        .catch(() => undefined);
    };
    window.addEventListener("vault-prefs", onPrefs);
    return () => window.removeEventListener("vault-prefs", onPrefs);
  }, []);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          Shared Core Vault
          <span>Read the core. Keep a private overlay.</span>
        </div>
        <nav className="nav stack">
          {LINKS.map(([href, label]) =>
            href === "/flow-builder" ? (
              <a key={href} href={href} className={pathname === href ? "active" : ""} onClick={() => setOpen(false)}>
                {label}
              </a>
            ) : (
              <Link key={href} href={href} className={pathname === href ? "active" : ""} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ),
          )}
          {me?.role === "admin" || me?.role === "reviewer" ? (
            <Link href="/admin" className={pathname.startsWith("/admin") ? "active" : ""} onClick={() => setOpen(false)}>
              Control panel
            </Link>
          ) : null}
        </nav>
        <div className="muted" style={{ marginTop: "auto", color: "#c9b8a0", fontSize: "0.85rem" }}>
          {me ? `${me.name} · ${me.role}` : error || "Signing in…"}
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button className="btn mobile-toggle" onClick={() => setOpen((v) => !v)}>
            Menu
          </button>
          <div className="muted">Merged vault · core + your overlay</div>
          <div className="row">
            <Link className="btn" href="/search">
              Search
            </Link>
            <button className="btn" onClick={() => { window.location.href = "/api/v1/export"; }}>
              Export ZIP
            </button>
          </div>
        </div>
        {error && !me ? <div className="card">{error}. Open this app while signed in to Grok Bot.</div> : children}
      </div>
    </div>
  );
}

function applyTheme(theme: string) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
