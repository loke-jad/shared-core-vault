"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function HousekeepingPage() {
  const [report, setReport] = useState<unknown>(null);
  const [history, setHistory] = useState<unknown>(null);

  const [error, setError] = useState("");

  async function run(kind: string) {
    try {
      setError("");
      setReport(await api("/admin/housekeeping", { method: "POST", body: JSON.stringify({ kind }) }));
      setHistory(await api("/admin/housekeeping"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Housekeeping failed");
    }
  }

  useEffect(() => {
    api("/admin/housekeeping").then(setHistory).catch(() => undefined);
  }, []);

  return (
    <div className="stack">
      <h1>Housekeeping</h1>
      {error ? <div className="card">{error}</div> : null}
      <div className="row">
        {["all", "frontmatter", "links", "duplicates", "stale", "tags", "moc", "flows"].map((kind) => (
          <button key={kind} className="btn" onClick={() => run(kind)}>
            {kind}
          </button>
        ))}
      </div>
      {report ? <pre className="card" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(report, null, 2)}</pre> : null}
      <h2>Recent reports</h2>
      <pre className="card" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(history, null, 2)}</pre>
    </div>
  );
}
