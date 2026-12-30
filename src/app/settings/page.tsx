"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Prefs = {
  theme: string;
  defaultView: string;
  digest: string;
  hiddenCollections: string[];
  agentWrites?: string;
};

type Token = { id: string; name: string; prefix: string; scopes: string[]; revoked_at: string | null; expires_at: string | null };

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [tokenName, setTokenName] = useState("Agent token");
  const [scopes, setScopes] = useState("read:core,read:overlay,write:overlay,run:flows");
  const [expiresAt, setExpiresAt] = useState("");
  const [fresh, setFresh] = useState("");
  const [collections, setCollections] = useState<string[]>([]);
  const [webhook, setWebhook] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [p, t, vault] = await Promise.all([
      api<Prefs>("/prefs"),
      api<{ items: Token[] }>("/tokens"),
      api<{ collections: string[] }>("/vault"),
    ]);
    setPrefs(p);
    setTokens(t.items);
    setCollections(vault.collections);
  }

  useEffect(() => {
    load().catch((err: Error) => setMessage(err.message));
  }, []);

  if (!prefs) return <div className="card">Loading settings…</div>;

  return (
    <div className="stack">
      <h1>Settings and preferences</h1>
      {message ? <div className="card">{message}</div> : null}
      <section className="card stack">
        <h2 style={{ margin: 0 }}>Appearance and reading</h2>
        <label>
          Theme
          <select value={prefs.theme} onChange={(e) => setPrefs({ ...prefs, theme: e.target.value })}>
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label>
          Default view
          <select value={prefs.defaultView} onChange={(e) => setPrefs({ ...prefs, defaultView: e.target.value })}>
            <option value="home">Vault home</option>
            <option value="search">Search</option>
            <option value="personal">My notes</option>
          </select>
        </label>
        <label>
          Digest
          <select value={prefs.digest} onChange={(e) => setPrefs({ ...prefs, digest: e.target.value })}>
            <option value="off">Off</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </label>
        <div>
          <div>Hide collections</div>
          {collections.map((c) => (
            <label key={c} className="check-row">
              <input
                type="checkbox"
                checked={prefs.hiddenCollections?.includes(c)}
                onChange={(e) => {
                  const next = new Set(prefs.hiddenCollections || []);
                  if (e.target.checked) next.add(c);
                  else next.delete(c);
                  setPrefs({ ...prefs, hiddenCollections: [...next] });
                }}
              />
              {c}
            </label>
          ))}
        </div>
        <label>
          Agent permissions
          <select value={prefs.agentWrites || "staging"} onChange={(e) => setPrefs({ ...prefs, agentWrites: e.target.value })}>
            <option value="read">Read only</option>
            <option value="staging">Write to staging</option>
          </select>
        </label>
        <button
          className="btn primary"
          onClick={async () => {
            await api("/prefs", { method: "PUT", body: JSON.stringify(prefs) });
            const dark = prefs.theme === "dark" || (prefs.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
            document.documentElement.dataset.theme = dark ? "dark" : "light";
            window.dispatchEvent(new Event("vault-prefs"));
            setMessage("Preferences saved");
          }}
        >
          Save preferences
        </button>
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>API tokens</h2>
        <input value={tokenName} onChange={(e) => setTokenName(e.target.value)} />
        <input value={scopes} onChange={(e) => setScopes(e.target.value)} placeholder="read:core,read:overlay,write:overlay,run:flows" />
        <label>
          Expires at
          <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
        </label>
        <p className="muted">Desktop tokens can use read:core, read:overlay, write:overlay, and run:flows. Grok Bot sign-in stays the web login. Agent writes still go to the Inbox.</p>
        <button
          className="btn primary"
          onClick={async () => {
            const created = await api<{ token: string }>("/tokens", {
              method: "POST",
              body: JSON.stringify({
                name: tokenName,
                scopes: scopes.split(",").map((s) => s.trim()),
                expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
              }),
            });
            setFresh(created.token);
            await load();
          }}
        >
          Create token
        </button>
        {fresh ? <p>Copy this token now: <code>{fresh}</code></p> : null}
        {tokens.map((token) => (
          <div key={token.id} className="row" style={{ justifyContent: "space-between" }}>
            <span>
              {token.name} · {token.prefix} · {token.scopes.join(", ")} {token.expires_at ? `· expires ${token.expires_at}` : ""} {token.revoked_at ? "(revoked)" : ""}
            </span>
            {!token.revoked_at ? (
              <button className="btn" onClick={async () => { await api(`/tokens/${token.id}`, { method: "DELETE" }); await load(); }}>
                Revoke
              </button>
            ) : null}
          </div>
        ))}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>Webhooks</h2>
        <input value={webhook} onChange={(e) => setWebhook(e.target.value)} placeholder="https://example.com/hooks/vault" />
        <button className="btn" onClick={async () => { await api("/webhooks", { method: "POST", body: JSON.stringify({ url: webhook, events: ["note.changed"] }) }); setMessage("Webhook saved"); }}>
          Add webhook
        </button>
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>Data</h2>
        <button className="btn" onClick={() => { window.location.href = "/api/v1/export"; }}>Export Obsidian ZIP</button>
        <button
          className="btn danger"
          onClick={async () => {
            if (!confirm("Delete your overlay, tokens, and preferences?")) return;
            await api("/account", { method: "DELETE" });
            setMessage("Account overlay deleted");
          }}
        >
          Delete my overlay
        </button>
      </section>
    </div>
  );
}
