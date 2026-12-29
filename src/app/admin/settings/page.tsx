"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<Record<string, unknown>>("/admin/settings")
      .then((data) => {
        setSettings(data);
        setText(JSON.stringify(data, null, 2));
      })
      .catch((err: Error) => setMessage(err.message));
  }, []);

  return (
    <div className="stack">
      <h1>Server settings</h1>
      <p className="muted">Instance branding, registration mode, default prefs, quotas, feature flags, and search.</p>
      {message ? <div className="card">{message}</div> : null}
      <textarea style={{ minHeight: 360, fontFamily: "ui-monospace, monospace" }} value={text} onChange={(e) => setText(e.target.value)} />
      <button
        className="btn primary"
        onClick={async () => {
          const parsed = JSON.parse(text);
          const saved = await api("/admin/settings", { method: "PUT", body: JSON.stringify(parsed) });
          setSettings(saved as Record<string, unknown>);
          setMessage("Saved");
        }}
      >
        Save settings
      </button>
      {settings ? null : <p>Loading…</p>}
    </div>
  );
}
