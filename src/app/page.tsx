"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Vault = {
  version: string;
  core: { id: string; title: string; group: string; status: string }[];
  personal: { id: string; title: string }[];
  annotations: { id: string; target: string; review: string }[];
  bundles?: { name: string; path: string }[];
};

export default function HomePage() {
  const [vault, setVault] = useState<Vault | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Vault>("/vault").then(setVault).catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <div className="card">{error}</div>;
  if (!vault) return <div className="card">Loading the vault…</div>;

  const groups = [...new Set(vault.core.map((n) => n.group))];
  const flagged = vault.annotations.filter((a) => a.review !== "unchanged");

  return (
    <div className="stack">
      <div>
        <h1>Core playbooks</h1>
        <p className="muted">
          Release {vault.version}. Core notes stay read-only. Your notes and annotations travel with you when the core
          updates.
        </p>
      </div>
      {flagged.length ? (
        <div className="card">
          <strong>{flagged.length} annotation{flagged.length === 1 ? "" : "s"} need review</strong>
          <p className="muted">A core update changed or removed the note they sit on.</p>
        </div>
      ) : null}
      {groups.map((group) => (
        <section key={group} className="card stack">
          <h2 style={{ margin: 0 }}>{labelFor(group)}</h2>
          {vault.core
            .filter((n) => n.group === group)
            .map((note) => (
              <div key={note.id} className="row" style={{ justifyContent: "space-between" }}>
                <Link href={`/n/${note.id}`}>{note.title}</Link>
                <span className={`badge ${note.status === "published" ? "" : "warn"}`}>{note.status}</span>
              </div>
            ))}
        </section>
      ))}
      {vault.bundles?.length ? (
        <section className="card stack">
          <h2 style={{ margin: 0 }}>Flow bundles</h2>
          <p className="muted">Multi-flow Flow Builder sets. Download one and open it in Flow Builder.</p>
          {vault.bundles.map((bundle) => (
            <div key={bundle.name} className="row">
              <a href={`/api/v1/bundles/${bundle.name}`}>{bundle.name}</a>
              <a className="btn" href={`/flow-builder?src=${encodeURIComponent(`/api/v1/bundles/${bundle.name}`)}`}>
                Open in Flow Builder
              </a>
            </div>
          ))}
        </section>
      ) : null}
      <section className="card stack">
        <h2 style={{ margin: 0 }}>Your overlay</h2>
        {vault.personal.length === 0 ? <p className="muted">No personal notes yet.</p> : null}
        {vault.personal.map((note) => (
          <Link key={note.id} href={`/p/${note.id}`}>
            {note.title}
          </Link>
        ))}
        <Link className="btn primary" href="/personal">
          Write a note
        </Link>
      </section>
    </div>
  );
}

function labelFor(group: string) {
  return (
    {
      operational: "Operations",
      "apps-and-infra": "Apps and Infrastructure",
      "real-life-us": "Real-Life US",
      creative: "Creative Work",
      knowledge: "Knowledge Management",
      "heutagogy-v2": "Heutagogy v2",
      "pte-optimization": "PTE Optimization",
      design: "Design",
      language: "Language",
      code: "Code",
      privacy: "Privacy",
    }[group] || group
  );
}
