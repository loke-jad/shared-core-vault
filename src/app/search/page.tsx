"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Hit = { id: string; layer: string; title: string; snippet: string };

function SearchInner() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [hits, setHits] = useState<Hit[]>([]);
  const [mode, setMode] = useState("");

  async function run(query: string) {
    const data = await api<{ mode: string; results: Hit[] }>(`/search?q=${encodeURIComponent(query)}`);
    setHits(data.results);
    setMode(data.mode);
  }

  useEffect(() => {
    if (q) run(q).catch(() => undefined);
    // Run the initial query from the URL once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stack">
      <h1>Search</h1>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          run(q).catch(() => undefined);
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search core and your notes" />
        <button className="btn primary">Search</button>
      </form>
      {mode ? <p className="muted">Ranking: {mode}</p> : null}
      {hits.map((hit) => (
        <Link key={`${hit.layer}-${hit.id}`} href={hit.layer === "core" ? `/n/${hit.id}` : hit.layer === "personal" ? `/p/${hit.id}` : "/"} className="card">
          <div className="row">
            <strong>{hit.title}</strong>
            <span className="badge">{hit.layer}</span>
          </div>
          <p className="muted">{hit.snippet}</p>
        </Link>
      ))}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="card">Loading search…</div>}>
      <SearchInner />
    </Suspense>
  );
}
