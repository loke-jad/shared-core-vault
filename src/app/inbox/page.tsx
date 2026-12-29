"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Item = { id: string; kind: string; status: string; payload: Record<string, unknown>; review_note: string };

export default function InboxPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ items: Item[] }>("/staging");
    setItems(data.items);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="stack">
      <h1>Staging inbox</h1>
      <p className="muted">Agent proposals land here. Promote them to publish into your overlay.</p>
      {error ? <div className="card">{error}</div> : null}
      {items.map((item) => (
        <article key={item.id} className="card stack">
          <div className="row">
            <strong>{item.kind}</strong>
            <span className="badge">{item.status}</span>
          </div>
          <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(item.payload, null, 2)}</pre>
          {item.status === "staged" ? (
            <div className="row">
              <button className="btn primary" onClick={async () => { await api(`/staging/${item.id}/review`, { method: "POST", body: JSON.stringify({ decision: "promote" }) }); await load(); }}>
                Promote
              </button>
              <button className="btn" onClick={async () => { await api(`/staging/${item.id}/review`, { method: "POST", body: JSON.stringify({ decision: "revise", note: "Please revise" }) }); await load(); }}>
                Revise
              </button>
              <button className="btn danger" onClick={async () => { await api(`/staging/${item.id}/review`, { method: "POST", body: JSON.stringify({ decision: "reject" }) }); await load(); }}>
                Reject
              </button>
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}
