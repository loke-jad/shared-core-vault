"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function AuditPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api<{ items: Record<string, unknown>[] }>("/admin/audit").then((d) => setItems(d.items)).catch(() => undefined);
  }, []);

  return (
    <div className="stack">
      <h1>Audit log</h1>
      {items.map((item) => (
        <div key={String(item.id)} className="card">
          <strong>{String(item.action)}</strong>
          <div className="muted">{String(item.created_at)} · {String(item.target || "")}</div>
          {item.revert_payload ? (
            <button className="btn" onClick={async () => { await api(`/audit/${item.id}/revert`, { method: "POST" }); }}>
              Revert
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
