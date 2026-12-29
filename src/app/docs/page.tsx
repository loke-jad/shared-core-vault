"use client";

import { useEffect, useState } from "react";

export default function DocsPage() {
  const [spec, setSpec] = useState<{ paths?: Record<string, Record<string, { summary?: string }>>; info?: { title?: string; description?: string } } | null>(null);
  const [tryPath, setTryPath] = useState("/vault");
  const [result, setResult] = useState("");

  useEffect(() => {
    fetch("/api/openapi.json")
      .then((r) => r.json())
      .then(setSpec)
      .catch(() => undefined);
  }, []);

  return (
    <div className="stack">
      <h1>API documentation</h1>
      <p className="muted">{spec?.info?.description}</p>
      <div className="card stack">
        <h2 style={{ margin: 0 }}>Try a GET</h2>
        <input value={tryPath} onChange={(e) => setTryPath(e.target.value)} />
        <button
          className="btn primary"
          onClick={async () => {
            const response = await fetch(`/api/v1${tryPath}`);
            setResult(await response.text());
          }}
        >
          Send
        </button>
        {result ? <pre style={{ whiteSpace: "pre-wrap" }}>{result.slice(0, 4000)}</pre> : null}
      </div>
      <div className="card stack">
        <h2 style={{ margin: 0 }}>MCP</h2>
        <p>
          POST JSON-RPC to <code>/api/mcp</code> with <code>Authorization: Bearer scv_…</code>. Start with{" "}
          <code>initialize</code>, then <code>tools/list</code> and <code>tools/call</code>.
        </p>
      </div>
      <div className="stack">
        {Object.entries(spec?.paths || {}).map(([path, methods]) => (
          <div key={path} className="card">
            <strong>{path}</strong>
            {Object.entries(methods).map(([method, op]) => (
              <div key={method} className="muted">
                {method.toUpperCase()} · {op.summary}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
