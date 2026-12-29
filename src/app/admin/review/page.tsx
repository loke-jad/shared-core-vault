"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function ReviewPage() {
  const [data, setData] = useState<{ notes: { id: string; title: string; status: string }[]; staging: { id: string; kind: string }[] } | null>(null);

  async function load() {
    setData(await api("/admin/review"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  return (
    <div className="stack">
      <h1>Content review</h1>
      <p className="muted">Core playbooks ship as staged until an operator promotes them.</p>
      {(data?.notes || []).map((note) => (
        <div key={note.id} className="card row" style={{ justifyContent: "space-between" }}>
          <span>
            {note.title} · <span className="badge">{note.status}</span>
          </span>
          <button
            className="btn primary"
            onClick={async () => {
              await api(`/admin/review/${note.id}`, { method: "POST", body: JSON.stringify({ status: note.status === "published" ? "staged" : "published" }) });
              await load();
            }}
          >
            {note.status === "published" ? "Return to staged" : "Promote to published"}
          </button>
        </div>
      ))}
      <h2>Agent staging</h2>
      {(data?.staging || []).map((item) => (
        <div key={item.id} className="card">{item.kind} · {item.id}</div>
      ))}
    </div>
  );
}
