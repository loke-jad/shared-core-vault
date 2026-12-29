"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function ReleasesPage() {
  const [data, setData] = useState<{ current: string; disk: string[]; imported: { version: string }[] } | null>(null);
  const [diff, setDiff] = useState("");
  const [impact, setImpact] = useState("");
  const [version, setVersion] = useState("v1");

  async function load() {
    setData(await api("/admin/releases"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  return (
    <div className="stack">
      <h1>Core releases</h1>
      <p className="muted">Current release: {data?.current}</p>
      <div className="card stack">
        {(data?.disk || []).map((v) => (
          <div key={v} className="row">
            <strong>{v}</strong>
            <button className="btn" onClick={() => setVersion(v)}>Select</button>
          </div>
        ))}
      </div>
      <div className="row">
        <button className="btn" onClick={async () => setDiff(JSON.stringify(await api(`/admin/releases/${version}/diff`), null, 2))}>
          Diff against current
        </button>
        <button className="btn" onClick={async () => setImpact(JSON.stringify(await api(`/admin/releases/${version}/impact`), null, 2))}>
          Annotation impact
        </button>
        <button className="btn primary" onClick={async () => { await api(`/admin/releases/${version}/publish`, { method: "POST" }); await load(); }}>
          Publish / rollback
        </button>
      </div>
      {diff ? <pre className="card" style={{ whiteSpace: "pre-wrap" }}>{diff}</pre> : null}
      {impact ? <pre className="card" style={{ whiteSpace: "pre-wrap" }}>{impact}</pre> : null}
    </div>
  );
}
